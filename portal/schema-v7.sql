-- Marino Group - upgrade 7: listing activity (views, saves, tour and OM requests) for seller reports
-- Run once in Supabase > SQL Editor.

create table if not exists listing_events (
  id bigserial primary key,
  listing_id text not null,
  event text not null check (event in ('view','save','tour','om','share','calc')),
  source text default 'Marino Homes',
  created_at timestamptz default now()
);
create index if not exists listing_events_idx on listing_events (listing_id, created_at);
alter table listing_events enable row level security;
drop policy if exists "anyone logs events" on listing_events;
create policy "anyone logs events" on listing_events for insert to anon, authenticated
  with check (length(listing_id) between 1 and 40 and created_at > now() - interval '1 minute');
drop policy if exists "agents read events" on listing_events;
create policy "agents read events" on listing_events for select to authenticated using (is_agent());

-- Per-listing totals for the last N days (agents only)
create or replace function listing_activity(p_days int default 30)
returns table(listing_id text, views bigint, saves bigint, tours bigint, oms bigint, shares bigint, views_7d bigint, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select e.listing_id,
    count(*) filter (where event='view'), count(*) filter (where event='save'),
    count(*) filter (where event='tour'), count(*) filter (where event='om'),
    count(*) filter (where event='share'),
    count(*) filter (where event='view' and created_at > now() - interval '7 days'),
    max(created_at)
  from listing_events e
  where created_at > now() - make_interval(days => p_days) and is_agent()
  group by e.listing_id order by 2 desc
$$;
grant execute on function listing_activity(int) to authenticated;
select 'ok';
