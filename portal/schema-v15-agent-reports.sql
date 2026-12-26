-- v15: agent reports (open house, showing, buyer tour, weekly).
-- agent_reports: private to the agent who wrote it (and the admin). Visitor names and phones live only here.
-- shared_reports: the finished text an agent chose to share. Only that deal's customer, its agent and the admin can read it. No email is sent.
create table if not exists agent_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  agent_email text not null default my_email(),
  deal_id uuid references deals(id) on delete set null,
  address text not null default '',
  kind text not null check (kind in ('open_house','showing','buyer_tour','weekly','progress')),
  report_date date not null default current_date,
  visitors int check (visitors between 0 and 2000),
  data jsonb not null default '{}'::jsonb,
  report_text text not null default '',
  shared_at timestamptz
);
create index if not exists agent_reports_agent on agent_reports (agent_email, report_date desc);
alter table agent_reports enable row level security;
drop policy if exists "own reports" on agent_reports;
create policy "own reports" on agent_reports for all to authenticated
  using (is_admin() or (is_agent() and lower(agent_email) = my_email()))
  with check (is_admin() or (is_agent() and lower(agent_email) = my_email() and (deal_id is null or owns_deal(deal_id))));

create table if not exists shared_reports (
  id uuid primary key references agent_reports(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  kind text not null,
  report_date date not null,
  visitors int,
  body text not null check (length(body) between 1 and 6000),
  shared_at timestamptz not null default now()
);
create index if not exists shared_reports_deal on shared_reports (deal_id, report_date desc);
alter table shared_reports enable row level security;
drop policy if exists "agent shares" on shared_reports;
create policy "agent shares" on shared_reports for all to authenticated
  using (is_admin() or (is_agent() and owns_deal(deal_id)))
  with check (is_admin() or (is_agent() and owns_deal(deal_id)));
drop policy if exists "customer reads own reports" on shared_reports;
create policy "customer reads own reports" on shared_reports for select to authenticated
  using (exists (select 1 from deals d where d.id = deal_id and lower(d.client_email) = my_email()));
grant select, insert, update, delete on agent_reports, shared_reports to authenticated;
revoke all on agent_reports, shared_reports from anon;
