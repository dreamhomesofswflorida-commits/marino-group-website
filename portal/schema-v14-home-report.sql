-- Marino Group - upgrade 14: private interactive home report inside the portal (/portal/home/).
-- Visitors create a free portal; signed-in owners see recorded sales near THEIR home only. Nothing here is readable without signing in.
alter table homes add column if not exists source text;
alter table homes add column if not exists details jsonb;
alter table homes add column if not exists created_at timestamptz default now();

create or replace function clean_home(h jsonb) returns jsonb language sql immutable set search_path = public as $f$
  select jsonb_strip_nulls(jsonb_build_object(
    'address', left(upper(trim(h->>'address')),80), 'unit', nullif(left(upper(trim(h->>'unit')),12),''), 'city', left(upper(trim(h->>'city')),40),
    'zip', substring(h->>'zip' from '^\d{5}'), 'ptype', case when h->>'ptype' in ('Single family','Condo','Villa','Townhouse','Manufactured','Multifamily') then h->>'ptype' end,
    'sqft', case when h->>'sqft' ~ '^\d{3,5}$' then (h->>'sqft')::int end, 'year', case when h->>'year' ~ '^(19|20)\d\d$' then (h->>'year')::int end,
    'beds', case when h->>'beds' ~ '^\d{1,2}$' then (h->>'beds')::int end, 'baths', case when h->>'baths' ~ '^\d{1,2}(\.\d)?$' then (h->>'baths')::numeric end,
    'pool', case when h->>'pool' in ('true','false') then (h->>'pool')::boolean end, 'community', nullif(left(h->>'community',60),''),
    'lat', case when h->>'lat' ~ '^2[5-8]\.\d+$' then round((h->>'lat')::numeric,6) end, 'lon', case when h->>'lon' ~ '^-8[0-3]\.\d+$' then round((h->>'lon')::numeric,6) end))
$f$;

create or replace function home_label(h jsonb) returns text language sql immutable set search_path = public as $f$
  select initcap(h->>'address') || coalesce(' #' || (h->>'unit'),'') || ', ' || initcap(coalesce(h->>'city','')) || ', FL ' || coalesce(h->>'zip','')
$f$;

create or replace function home_signup(p_name text, p_email text, p_phone text, p_language text, p_home jsonb) returns text
language plpgsql security definer set search_path = public as $f$
declare v text := lower(trim(coalesce(p_email,''))); h jsonb := clean_home(p_home); ag text; lang text := case when p_language in ('English','Spanish','Russian') then p_language else 'English' end;
begin
  if v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v) > 120 then raise exception 'Enter a valid email'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(p_name) > 80 then raise exception 'Enter your name'; end if;
  if coalesce(h->>'address','') !~ '^\d' or h->>'zip' is null then raise exception 'Pick your home address from the list'; end if;
  -- already has a portal: just sign in; the home is added after they prove the email is theirs
  if exists (select 1 from team_members where lower(email) = v) or exists (select 1 from homes where lower(client_email) = v)
     or exists (select 1 from deals where lower(client_email) = v or v = any (select lower(x) from unnest(coalesce(partner_emails,'{}')) x)) then return 'ok'; end if;
  if (select count(*) from homes where source = 'self' and created_at > now() - interval '1 hour') >= 25 then raise exception 'Too many sign-ups right now. Please call (239) 776-2393.'; end if;
  select agent_email into ag from leads where lower(email) = v and lead_type in ('seller','homeowner') and created_at > now() - interval '60 days' order by created_at desc limit 1;
  if not found then
    insert into leads(name, email, phone, address, source, lead_type, language, sqft, year_built)
      values (trim(p_name), v, nullif(left(trim(coalesce(p_phone,'')),30),''), home_label(h), 'website home report portal', 'homeowner', lang, (h->>'sqft')::int, (h->>'year')::int) returning agent_email into ag;
  end if;
  if ag is null then select lower(email) into ag from team_members where active and role = 'admin' order by email limit 1; end if;
  insert into homes(client_name, client_email, address, agent_email, source, details) values (trim(p_name), v, home_label(h), ag, 'self', h);
  return 'ok';  -- same answer either way, so the form never reveals who has a portal
end $f$;

create or replace function add_my_home(p_home jsonb) returns uuid language plpgsql security definer set search_path = public as $f$
declare v text := my_email(); h jsonb := clean_home(p_home); r uuid; ag text; nm text;
begin
  if coalesce(v,'') = '' then raise exception 'Please sign in'; end if;
  if coalesce(h->>'address','') !~ '^\d' or h->>'zip' is null then raise exception 'Pick your home address from the list'; end if;
  select id into r from homes where lower(client_email) = v and (address = home_label(h) or (details->>'address' = h->>'address' and coalesce(details->>'unit','') = coalesce(h->>'unit','') and details->>'zip' = h->>'zip')) limit 1;
  if r is not null then return r; end if;
  if (select count(*) from homes where lower(client_email) = v) >= 6 then raise exception 'You can follow up to 6 homes. Call us to add more.'; end if;
  select lower(agent_email), client_name into ag, nm from deals where lower(client_email) = v order by created_at desc limit 1;
  if ag is null then select lower(agent_email), client_name into ag, nm from homes where lower(client_email) = v limit 1; end if;
  if ag is null then select lower(email) into ag from team_members where active and role = 'admin' order by email limit 1; end if;
  insert into homes(client_name, client_email, address, agent_email, source, details) values (nm, v, home_label(h), ag, 'self', h) returning id into r;
  return r;
end $f$;

create or replace function set_my_home(p_id uuid, p_home jsonb) returns void language plpgsql security definer set search_path = public as $f$
begin
  update homes set details = coalesce(details,'{}') || clean_home(p_home) where id = p_id and lower(client_email) = my_email();
  if not found then raise exception 'Not your home'; end if;
end $f$;

drop function if exists home_sales(uuid);
create function home_sales(p_id uuid) returns table(address text, unit text, city text, sold date, price int, sqft int, year int, beds int, baths numeric, pool boolean, water boolean, lat numeric, lon numeric, mi numeric)
language plpgsql stable security definer set search_path = public as $f$
#variable_conflict use_column
declare h homes; d jsonb; u text; la numeric; lo numeric; sf int; geo boolean;
begin
  select * into h from homes where id = p_id and (lower(client_email) = my_email() or is_admin() or (is_agent() and lower(agent_email) = my_email()));
  if h.id is null then return; end if;
  d := h.details; sf := (d->>'sqft')::int; la := (d->>'lat')::numeric; lo := (d->>'lon')::numeric;
  u := case d->>'ptype' when 'Single family' then 'sf' when 'Manufactured' then 'mobile' when 'Condo' then 'condo' when 'Villa' then 'condo' when 'Townhouse' then 'condo' end;
  if sf is null or u is null then return; end if;
  geo := la is not null and lo is not null and exists (select 1 from county_sales s where s.zip = d->>'zip' and s.lat is not null limit 1);
  return query
  with c as (
    select s.*, case when geo and s.lat is not null then round((69 * sqrt(power(s.lat - la, 2) + power((s.lon - lo) * cos(radians(la)), 2)))::numeric, 2) end m
    from county_sales s
    where s.use = u and s.sold > current_date - 365 and s.price > 20000 and s.qualified is not false and s.vacant is not true and (s.year is null or extract(year from s.sold) >= s.year)
      and case when geo then s.lat between la - 0.058 and la + 0.058 and s.lon between lo - 0.065 and lo + 0.065 else s.zip = d->>'zip' end
      and not (s.address = d->>'address' and coalesce(s.unit,'') = coalesce(d->>'unit',''))),
  z as (
    select c.*, coalesce(c.sqft, f.sqft, case when u = 'condo' then p.sqft else round(p.sqft / 1.2)::int end) sf2, coalesce(c.year, p.year, f.year) y2, coalesce(c.beds, f.beds) b2, coalesce(c.baths, f.baths_full) ba2
    from c left join lateral (select x.* from prop_parcels x where c.sqft is null and x.addr_key = c.address || '|' || coalesce(c.unit,'') || '|' || c.zip) p on true
           left join lateral (select x.* from prop_facts x where c.sqft is null and x.addr_key = c.address || '|' || coalesce(c.unit,'') || '|' || c.zip) f on true
    where c.sqft is null or c.sqft between sf * 0.75 and sf * 1.33)
  select z.address, z.unit, z.city, z.sold, z.price, z.sf2, z.y2, z.b2, z.ba2, z.pool, z.water, z.lat, z.lon, z.m
  from (select z.*, row_number() over (partition by coalesce(z.water, false) order by (z.address = d->>'address') desc, coalesce(z.m, 0) + abs(z.sf2 - sf)::numeric / sf * 2 + least(abs(coalesce(z.y2, 2000) - coalesce((d->>'year')::int, z.y2, 2000)), 40)::numeric / 20) rn
        from z where z.sf2 between sf * 0.75 and sf * 1.33 and z.price::numeric / z.sf2 between 40 and 5000) z where z.rn <= 40
  order by (z.address = d->>'address') desc, coalesce(z.m, 0) + abs(z.sf2 - sf)::numeric / sf * 2 + least(abs(coalesce(z.y2, 2000) - coalesce((d->>'year')::int, z.y2, 2000)), 40)::numeric / 20;
end $f$;

revoke all on function clean_home(jsonb), home_label(jsonb), add_my_home(jsonb), set_my_home(uuid,jsonb), home_sales(uuid), home_signup(text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function home_signup(text,text,text,text,jsonb) to anon, authenticated;
grant execute on function add_my_home(jsonb), set_my_home(uuid,jsonb), home_sales(uuid) to authenticated;

create index if not exists county_sales_geo on county_sales (use, lat, sold) where lat is not null;

-- Self sign-ups get the monthly homeowner email as a lead (it has an unsubscribe link), not the past-customer emails.
do $d$ declare f text; s text; begin
  foreach f in array array['queue_followups','queue_client_updates'] loop
    select pg_get_functiondef(oid) into s from pg_proc where proname = f and pronamespace = 'public'::regnamespace;
    if s not like '%source is distinct from ''self''%' then
      s := replace(s, 'select * from homes loop', 'select * from homes where source is distinct from ''self'' loop');
      s := replace(s, 'select * from homes where client_email is not null loop', 'select * from homes where client_email is not null and source is distinct from ''self'' loop');
      execute s;
    end if;
  end loop; end $d$;
select 'ok ' || (select string_agg(proname || ':' || (prosrc like '%distinct from ''self''%'), ' ') from pg_proc where proname in ('queue_followups','queue_client_updates'));
