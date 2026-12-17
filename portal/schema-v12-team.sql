-- Marino Group - upgrade 12: every team member gets their own portal login and their own CRM.
-- Admin (Jorge) sees everything. Each agent sees only their own deals, leads assigned to them,
-- their own past-client homes, and everything under their own deals (timeline, tasks, documents,
-- showings, offers, checklist). Clients and lender/title partners are not affected.
-- Run once in Supabase > SQL Editor (after schema-v11-client-updates.sql).

alter table team_members add column if not exists role text not null default 'agent';
alter table team_members add column if not exists active boolean not null default true;
alter table leads add column if not exists agent_email text;

create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $f$
  select exists (select 1 from team_members where lower(email) = my_email() and role = 'admin' and active)
$f$;

create or replace function owns_deal(p_deal uuid) returns boolean language sql stable security definer set search_path = public as $f$
  select exists (select 1 from deals d where d.id = p_deal and lower(d.agent_email) = my_email())
$f$;

-- An agent only passes for their own records; admins and non-agents (clients, partners) are unaffected.
drop policy if exists "own deals only" on deals;
create policy "own deals only" on deals as restrictive for all to authenticated
  using (not is_agent() or is_admin() or lower(agent_email) = my_email())
  with check (not is_agent() or is_admin() or lower(agent_email) = my_email());
drop policy if exists "own leads only" on leads;
create policy "own leads only" on leads as restrictive for all to authenticated
  using (not is_agent() or is_admin() or lower(agent_email) = my_email());
drop policy if exists "own homes only" on homes;
create policy "own homes only" on homes as restrictive for all to authenticated
  using (not is_agent() or is_admin() or lower(agent_email) = my_email())
  with check (not is_agent() or is_admin() or lower(agent_email) = my_email());

do $$
declare t text;
begin
  foreach t in array array['milestones','tasks','documents','showings','offers','checklist'] loop
    execute format('drop policy if exists "own deal children" on %I', t);
    execute format('create policy "own deal children" on %I as restrictive for all to authenticated using (not is_agent() or is_admin() or owns_deal(deal_id)) with check (not is_agent() or is_admin() or owns_deal(deal_id))', t);
  end loop;
end $$;

-- Only the admin can add or change team members
drop policy if exists "admin manages team" on team_members;
create policy "admin manages team" on team_members for all to authenticated using (is_admin()) with check (is_admin());

-- Welcome email to each new team member
create or replace function on_team_member() returns trigger language plpgsql security definer set search_path = public as $f$
begin
  if tg_op = 'INSERT' or (new.active and not old.active) then
    perform queue_mail('team_welcome', null, new.email,
      'Your Marino Group agent portal is ready',
      'Hi ' || mg_first(new.full_name) || E',\n\nYou now have your own Marino Group agent portal: your own clients, deals, timelines, documents, showings and leads, in one place.\n\n' ||
      E'How to sign in:\n  1. Go to ' || cfg('site') || E'/portal/\n  2. Type this email address (' || new.email || E')\n  3. Open the sign-in link we email you. No password needed.\n\n' ||
      E'To add a client: click "New deal", pick a timeline template and type your client''s email. They get their own portal invite automatically, plus updates every time a step is done and a summary every Friday. You can also add the lender and title company to the deal.\n\n' ||
      'Your clients only see their own deal. You only see your own clients.');
  end if;
  return new;
end $f$;
drop trigger if exists t_team_member on team_members;
create trigger t_team_member after insert or update on team_members for each row execute function on_team_member();

-- Team members and clients are added privately in Supabase (not stored in this public file).
