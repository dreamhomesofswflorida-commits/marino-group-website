-- Marino Group - upgrade 6: automatic new-listing and price-drop alerts for buyers
-- Run once in Supabase > SQL Editor, then deploy the Edge Function "listing-alerts" (portal/listing-alerts.ts).

create table if not exists listing_feed (
  id text primary key,
  data jsonb not null,
  price numeric,
  prev_price numeric,
  first_seen timestamptz default now(),
  last_seen timestamptz default now(),
  price_cut_at timestamptz,
  active boolean default true
);
alter table listing_feed enable row level security;
create policy "agents read feed" on listing_feed for select to authenticated using (is_agent());

create table if not exists alert_sent (
  id bigserial primary key,
  who text not null,          -- ss:<saved search id> | lead:<lead id> | fav:<email>
  listing_id text not null,
  event text not null,        -- new | cut:<price>
  created_at timestamptz default now()
);
create index if not exists alert_sent_who on alert_sent (who, listing_id, event);
alter table alert_sent enable row level security;
create policy "agents read alerts" on alert_sent for select to authenticated using (is_agent());

grant execute on function queue_mail(text, uuid, text, text, text) to service_role;

-- Daily at 8:20 AM New York (after the 6:17 AM listings refresh)
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'mg-listing-alerts';
select cron.schedule('mg-listing-alerts', '20 13 * * *', $$
  select net.http_post(
    url := 'https://ssbnylpqoxnzwxhsmomc.supabase.co/functions/v1/listing-alerts',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzYm55bHBxb3huend4aHNtb21jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzYyMTUsImV4cCI6MjExMTQxMjIxNX0.qFqwkKv7lpcNrm7_VzhBbGcNkafxh0PymWhCtAJjYh0"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 120000)
$$);
select jobname, schedule from cron.job order by jobname;
