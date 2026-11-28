-- Instant value: price per sq ft of similar homes sold in the last 12 months (aggregate only, no addresses)
create or replace function public.home_value(p_zip text, p_type text, p_sqft int, p_year int default null, p_comm text default null)
returns table(n int, p25 numeric, p50 numeric, p75 numeric, scope text)
language plpgsql stable security definer set search_path=public as $$
declare r record;
begin
  if p_sqft is null or p_sqft < 300 or p_type not in ('Single family','Condo','Villa','Townhouse','Manufactured') then return; end if;
  for r in
    select 'community' as sc, 1 as ord where p_comm is not null union all select 'zip', 2
  loop
    return query
      with c as (
        select f.last_price::numeric / f.sqft as ppsf from prop_facts f
        where f.zip = p_zip and f.last_price > 20000 and f.sqft > 300 and f.last_sold > current_date - 365
          and f.sqft between p_sqft * 0.75 and p_sqft * 1.33
          and (case when p_type in ('Villa','Townhouse') then f.ptype in ('Villa','Townhouse') else f.ptype = p_type end)
          and (p_year is null or f.year is null or f.year between p_year - 15 and p_year + 15)
          and (r.sc = 'zip' or f.community = p_comm))
      select count(*)::int, round(percentile_cont(.25) within group (order by ppsf)::numeric),
             round(percentile_cont(.5) within group (order by ppsf)::numeric), round(percentile_cont(.75) within group (order by ppsf)::numeric), r.sc
      from c having count(*) >= (case when r.sc='community' then 4 else 6 end);
    if found then return; end if;
  end loop;
end $$;
grant execute on function public.home_value(text,text,int,int,text) to anon;
select * from public.home_value('34109','Single family',1582,1978,'VICTORIA PARK');
