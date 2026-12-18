-- v13: "Ask Marino" AI assistant
-- ai_log: rate limits per client / per visitor. documents.ai_summary: cached plain-English summaries.
-- ai_cron_secret: random value the weekly job sends so only the database can trigger seller updates.

create table if not exists ai_log (
  id bigserial primary key,
  created_at timestamptz default now(),
  who text not null,
  mode text not null
);
create index if not exists ai_log_who on ai_log (who, mode, created_at);
alter table ai_log enable row level security;   -- no policies: only the server function writes here

alter table documents add column if not exists ai_summary text;

insert into settings (key, value)
select 'ai_cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
where not exists (select 1 from settings where key = 'ai_cron_secret');

-- Mondays 9:10 AM New York: AI weekly note to each seller with an active listing
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'mg-ai-seller-week';
select cron.schedule('mg-ai-seller-week', '10 14 * * 1', $$
  select net.http_post(
    url := 'https://ssbnylpqoxnzwxhsmomc.supabase.co/functions/v1/marino-ai',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select value from settings where key = 'anon_key_for_cron'),
      'x-mg-cron', (select value from settings where key = 'ai_cron_secret')),
    body := '{"mode":"updates"}'::jsonb, timeout_milliseconds := 120000)
$$);

insert into settings (key, value) values ('anon_key_for_cron',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzYm55bHBxb3huend4aHNtb21jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzYyMTUsImV4cCI6MjExMTQxMjIxNX0.qFqwkKv7lpcNrm7_VzhBbGcNkafxh0PymWhCtAJjYh0')
on conflict (key) do nothing;

select jobname, schedule from cron.job order by jobname;
