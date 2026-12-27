-- v16: live deal tracker. Hidden from customers and agents until settings.tracker_live = '1' (Jorge turns it on in the portal).
insert into settings(key,value) values ('tracker_live','0') on conflict (key) do nothing;
create or replace function tracker_on() returns boolean language sql stable security definer set search_path = public as $f$
  select coalesce((select value from settings where key='tracker_live'),'0') = '1' $f$;
create or replace function set_tracker(p_on boolean) returns boolean language plpgsql security definer set search_path = public as $f$
begin
  if not is_admin() then raise exception 'Only the team lead can change this'; end if;
  update settings set value = case when p_on then '1' else '0' end where key='tracker_live'; return p_on;
end $f$;

-- Who we are waiting for, until when, and when the agent last checked.
create table if not exists deal_track (
  deal_id uuid primary key references deals(id) on delete cascade,
  waiting_on text check (waiting_on in ('seller','buyer','lender','title','hoa','inspector','appraiser','insurance','county','agent')),
  waiting_for text check (length(waiting_for) <= 140),
  waiting_until timestamptz,
  checked_at timestamptz,
  checked_by text,
  updated_at timestamptz not null default now()
);
alter table deal_track enable row level security;
create policy "agent track" on deal_track for all to authenticated
  using (is_admin() or (is_agent() and owns_deal(deal_id))) with check (is_admin() or (is_agent() and owns_deal(deal_id)));
create policy "customer track" on deal_track for select to authenticated
  using (tracker_on() and exists (select 1 from deals d where d.id = deal_id and lower(d.client_email) = my_email()));

-- Family links: the customer (or Jorge) makes and stops them.
create table if not exists track_links (
  token text primary key default replace(gen_random_uuid()::text,'-',''),
  deal_id uuid not null references deals(id) on delete cascade,
  name text not null check (length(name) between 1 and 40),
  created_by text not null default my_email(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '180 days'
);
create index if not exists track_links_deal on track_links(deal_id);
alter table track_links enable row level security;
create policy "admin links" on track_links for all to authenticated using (is_admin()) with check (is_admin());
create policy "customer links" on track_links for all to authenticated
  using (tracker_on() and exists (select 1 from deals d where d.id = deal_id and lower(d.client_email) = my_email()))
  with check (tracker_on() and exists (select 1 from deals d where d.id = deal_id and lower(d.client_email) = my_email()));
grant select, insert, update, delete on deal_track, track_links to authenticated;
revoke all on deal_track, track_links from anon;

create or replace function track_last(p_deal uuid) returns timestamptz language sql stable security definer set search_path = public as $f$
  select greatest(
    (select max(created_at) from listing_history where deal_id=p_deal),
    (select max(shared_at) from shared_reports where deal_id=p_deal),
    (select max(uploaded_at) from documents where deal_id=p_deal and client_visible),
    (select checked_at from deal_track where deal_id=p_deal)) $f$;
revoke execute on function track_last(uuid) from public, anon, authenticated;

-- What a family member sees. No price, documents, last names, emails, phones or notes.
create or replace function track_public(p_token text) returns jsonb language sql stable security definer set search_path = public as $f$
  select jsonb_build_object('side',d.side,'stage',d.stage,'first',split_part(trim(coalesce(d.client_name,'')),' ',1),
    'place', split_part(coalesce(case when d.stage in ('Lead','Showing / Listing Prep') then o.address end, d.address),',',1),
    'offer_live', o.id is not null, 'cash', coalesce(f.financing,'') ~* 'cash',
    'insp_done', exists(select 1 from milestones m where m.deal_id=d.id and m.done and m.name ~* 'inspection|due diligence'),
    'next_name', n.name, 'next_due', n.due_date, 'waiting_on', t.waiting_on, 'waiting_until', t.waiting_until,
    'closing_date', d.closing_date, 'last_at', track_last(d.id))
  from track_links l join deals d on d.id=l.deal_id left join deal_track t on t.deal_id=d.id
  left join lateral (select id,address from offers where deal_id=d.id and status in ('Received','Countered') order by received_at desc nulls last limit 1) o on true
  left join lateral (select financing from offers where deal_id=d.id order by (status='Accepted') desc, received_at desc nulls last limit 1) f on true
  left join lateral (select name,due_date from milestones where deal_id=d.id and not done and client_visible order by due_date nulls last, sort limit 1) n on true
  where l.token = p_token and l.expires_at > now() $f$;
grant execute on function track_public(text) to anon, authenticated;

-- Alert the agent (never the customer) when a customer is close to 24 hours without a check. Only when the tracker is live.
create or replace function queue_promise_alerts() returns int language plpgsql security definer set search_path = public as $f$
declare r record; n int := 0; et timestamp := now() at time zone 'America/New_York';
begin
  if not tracker_on() or extract(hour from et) not between 9 and 20 then return 0; end if;
  for r in select lower(d.agent_email) ag, count(*) c,
      string_agg('- ' || split_part(d.address,',',1) || coalesce(' (' || d.client_name || ')','') || ': ' ||
        coalesce(floor(extract(epoch from now()-track_last(d.id))/3600)::text || ' hours since the last check','no check yet'), E'\n') body
    from deals d where d.client_email is not null and d.stage <> 'Closed'
      and (d.stage in ('Under Contract','Inspection','Financing & Appraisal','Clear to Close')
        or exists (select 1 from offers o where o.deal_id=d.id and o.status in ('Received','Countered')))
      and coalesce(track_last(d.id),'epoch') < now() - interval '20 hours' and d.agent_email is not null
    group by 1 loop
    perform queue_mail('promise_' || to_char(et,'YYYYMMDDAM'), md5(r.ag)::uuid, r.ag,
      r.c || case when r.c=1 then ' customer needs' else ' customers need' end || ' a quick check today',
      'Our promise is a check every 24 hours. These are close:' || E'\n\n' || r.body || E'\n\nOpen Tracker in your portal, check with the other side, and tap one button:\nhttps://marinogroupswfl.com/portal/?agent=1');
    n := n + 1;
  end loop; return n;
end $f$;
revoke execute on function queue_promise_alerts() from public, anon, authenticated;
select cron.schedule('mg-promise-alerts','25 * * * *', $$select public.queue_promise_alerts()$$);
