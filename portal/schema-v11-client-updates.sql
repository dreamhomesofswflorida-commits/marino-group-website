-- Marino Group - upgrade 11: keep clients informed automatically (Mosaik-style).
-- Run once in Supabase > SQL Editor (after schema-v10-email-fix.sql).
--
-- What it adds:
--  1. Instant emails to the client when: a step on their timeline is done, a document is shared,
--     something needs their signature, the deal moves to a new stage, or (sellers) an offer arrives / changes.
--  2. Daily at 9:05 AM: reminders 3 days before each upcoming step, closing countdown (7 days, 1 day),
--     and every Friday a "Your deal this week" summary (done, coming up, what we need from you).
--  3. Past clients: insurance renewal reminder 30 days before, hurricane-season prep on June 1,
--     and a home-anniversary note with their home's value.
--  4. Lender / title partners: add their emails to a deal and they can sign in to the portal to see
--     that deal's dates and shared documents (never your private notes, tasks or offers), and get the weekly summary.

-- ---------- 0. Partner emails on each deal ----------
alter table deals add column if not exists partner_emails text[] default '{}';

create or replace function is_partner(p_deal uuid) returns boolean language sql stable security definer set search_path = public as $f$
  select exists (select 1 from deals d where d.id = p_deal and my_email() = any (select lower(x) from unnest(coalesce(d.partner_emails,'{}')) x))
$f$;

drop policy if exists "partner deals" on deals;
create policy "partner deals" on deals for select to authenticated using (is_partner(id));
drop policy if exists "partner milestones" on milestones;
create policy "partner milestones" on milestones for select to authenticated using (client_visible and is_partner(deal_id));
drop policy if exists "partner documents" on documents;
create policy "partner documents" on documents for select to authenticated using (client_visible and is_partner(deal_id));
drop policy if exists "partner checklist" on checklist;
create policy "partner checklist" on checklist for select to authenticated using (is_partner(deal_id));
drop policy if exists "partner files" on storage.objects;
create policy "partner files" on storage.objects for select to authenticated
  using (bucket_id = 'deal-docs' and exists (select 1 from documents doc where doc.path = storage.objects.name and doc.client_visible and is_partner(doc.deal_id)));

-- ---------- helpers ----------
create or replace function mg_first(n text) returns text language sql immutable as $f$
  select coalesce(nullif(split_part(trim(coalesce(n,'')),' ',1),''), 'there') $f$;

create or replace function mg_street(a text) returns text language sql immutable as $f$
  select split_part(coalesce(a,''), ',', 1) $f$;

create or replace function mg_date(d date) returns text language sql immutable as $f$
  select to_char(d, 'Dy, Mon FMDD') $f$;

-- next client-visible steps on a deal, as text lines
create or replace function mg_next_steps(p_deal uuid, p_n int default 3) returns text language sql stable set search_path = public as $f$
  select coalesce(string_agg('  - ' || name || coalesce(' (' || mg_date(due_date) || ')', ''), E'\n' order by due_date nulls last, sort), '')
  from (select * from milestones where deal_id = p_deal and client_visible and not done order by due_date nulls last, sort limit p_n) m
$f$;

-- ---------- 1. Instant updates ----------
create or replace function on_milestone_done() returns trigger language plpgsql security definer set search_path = public as $f$
declare d deals; nxt text;
begin
  if not new.client_visible or not new.done or old.done then return new; end if;
  select * into d from deals where id = new.deal_id;
  if d.client_email is null then return new; end if;
  nxt := mg_next_steps(d.id);
  perform queue_mail('ms_done', new.id, d.client_email,
    'Done: ' || new.name || ' - ' || mg_street(d.address),
    'Hi ' || mg_first(d.client_name) || E',\n\nGood news on ' || d.address || ': "' || new.name || '" is done.' ||
    case when nxt <> '' then E'\n\nWhat comes next:\n' || nxt else '' end ||
    E'\n\nFollow every step in your portal: ' || cfg('site') || '/portal/');
  return new;
end $f$;
drop trigger if exists t_milestone_done on milestones;
create trigger t_milestone_done after update on milestones for each row execute function on_milestone_done();

create or replace function on_document_shared() returns trigger language plpgsql security definer set search_path = public as $f$
declare d deals;
begin
  if not new.client_visible or (tg_op = 'UPDATE' and old.client_visible) then return new; end if;
  select * into d from deals where id = new.deal_id;
  if d.client_email is null then return new; end if;
  perform queue_mail('doc_shared', new.id, d.client_email,
    'New document for ' || mg_street(d.address) || ': ' || new.name,
    'Hi ' || mg_first(d.client_name) || E',\n\nI added "' || new.name || '" to your portal for ' || d.address ||
    E'.\n\nOpen it here: ' || cfg('site') || '/portal/');
  return new;
end $f$;
drop trigger if exists t_document_shared on documents;
create trigger t_document_shared after insert or update on documents for each row execute function on_document_shared();

create or replace function on_checklist_sign() returns trigger language plpgsql security definer set search_path = public as $f$
declare d deals;
begin
  if new.status <> 'Sent for signature' or new.who <> 'client' or (tg_op = 'UPDATE' and old.status = new.status) then return new; end if;
  select * into d from deals where id = new.deal_id;
  if d.client_email is null then return new; end if;
  perform queue_mail('sign_needed', new.id, d.client_email,
    'Please sign: ' || new.name || ' - ' || mg_street(d.address),
    'Hi ' || mg_first(d.client_name) || E',\n\n"' || new.name || '" for ' || d.address || ' is ready for your signature' ||
    coalesce(' (please sign by ' || mg_date(new.due_date) || ')', '') || '.' ||
    coalesce(E'\n\nSign here: ' || nullif(new.sign_url,''), E'\n\nYou will find it in your portal: ' || cfg('site') || '/portal/') ||
    E'\n\nQuestions? Call or text me at ' || coalesce(cfg('office_phone'),'(239) 776-2393') || '.');
  return new;
end $f$;
drop trigger if exists t_checklist_sign on checklist;
create trigger t_checklist_sign after insert or update on checklist for each row execute function on_checklist_sign();

create or replace function on_deal_stage() returns trigger language plpgsql security definer set search_path = public as $f$
declare nxt text;
begin
  if new.client_email is null or new.stage is not distinct from old.stage then return new; end if;
  nxt := mg_next_steps(new.id);
  perform queue_mail('stage_' || regexp_replace(lower(new.stage), '[^a-z0-9]+', '_', 'g'), new.id, new.client_email,
    case when new.stage ilike 'closed%' then 'Congratulations! ' || mg_street(new.address) || ' is closed'
         else mg_street(new.address) || ': now at "' || new.stage || '"' end,
    'Hi ' || mg_first(new.client_name) || E',\n\n' ||
    case when new.stage ilike 'closed%' then 'Congratulations, ' || new.address || ' is officially closed! Thank you for trusting Marino Group. Your documents stay in your portal, and I will keep you posted on your home''s value.'
         else 'Your deal for ' || new.address || ' just moved to the next stage: ' || new.stage || '.' ||
              case when nxt <> '' then E'\n\nWhat comes next:\n' || nxt else '' end end ||
    E'\n\nYour portal: ' || cfg('site') || '/portal/');
  return new;
end $f$;
drop trigger if exists t_deal_stage on deals;
create trigger t_deal_stage after update on deals for each row execute function on_deal_stage();

create or replace function on_offer() returns trigger language plpgsql security definer set search_path = public as $f$
declare d deals;
begin
  select * into d from deals where id = new.deal_id;
  if d.client_email is null or d.side <> 'seller' then return new; end if;
  if tg_op = 'INSERT' then
    perform queue_mail('offer_new', new.id, d.client_email,
      'New offer on ' || mg_street(d.address),
      'Hi ' || mg_first(d.client_name) || E',\n\nWe received an offer on ' || d.address ||
      coalesce(' for ' || to_char(new.price, 'FM$999,999,999'), '') || coalesce(' (' || new.financing || ')', '') ||
      E'.\n\nSee the details in your portal, and I will call you to go over it: ' || cfg('site') || '/portal/');
  elsif new.status is distinct from old.status then
    perform queue_mail('offer_' || lower(new.status), new.id, d.client_email,
      'Offer ' || lower(new.status) || ': ' || mg_street(d.address),
      'Hi ' || mg_first(d.client_name) || E',\n\nUpdate on the offer for ' || d.address ||
      coalesce(' (' || to_char(new.price, 'FM$999,999,999') || ')', '') || ': it is now ' || lower(new.status) ||
      E'.\n\nDetails in your portal: ' || cfg('site') || '/portal/');
  end if;
  return new;
end $f$;
drop trigger if exists t_offer on offers;
create trigger t_offer after insert or update on offers for each row execute function on_offer();


-- ---------- 1b. Portal invites: client and lender/title get a "your portal is ready" email ----------
create or replace function on_deal_invite() returns trigger language plpgsql security definer set search_path = public as $f$
declare who text;
begin
  if new.client_email is not null and (tg_op = 'INSERT' or old.client_email is distinct from new.client_email) then
    perform queue_mail('portal_invite', new.id, new.client_email,
      'Your Marino Group client portal: ' || mg_street(new.address),
      'Hi ' || mg_first(new.client_name) || E',\n\nYou can now follow everything about ' || new.address ||
      E' in your client portal: every step and date, documents, signatures' ||
      case when new.side = 'seller' then ', showings, feedback and offers' else '' end || E'.\n\n' ||
      E'How to sign in:\n  1. Go to ' || cfg('site') || E'/portal/\n  2. Type this email address (' || new.client_email || E')\n  3. Open the sign-in link we email you. No password needed.\n\n' ||
      'You will also get an email whenever something important happens, plus a short summary every Friday.');
  end if;
  foreach who in array coalesce(new.partner_emails, '{}') loop
    if tg_op = 'INSERT' or not (lower(who) = any (select lower(x) from unnest(coalesce(old.partner_emails,'{}')) x)) then
      perform queue_mail('partner_invite', new.id, lower(who),
        'Deal portal access: ' || mg_street(new.address),
        E'Hello,\n\nMarino Group added you to the deal for ' || new.address || E'. You can see its timeline, key dates and shared documents at ' ||
        cfg('site') || E'/portal/ (sign in with this email address; a one-time link is emailed to you). You will also receive a short status summary every Friday.');
    end if;
  end loop;
  return new;
end $f$;
drop trigger if exists t_deal_invite on deals;
create trigger t_deal_invite after insert or update on deals for each row execute function on_deal_invite();

-- ---------- 2 + 3. Daily reminders, Friday summaries, past clients ----------
create or replace function queue_client_updates() returns int language plpgsql security definer set search_path = public as $f$
declare d deals; m milestones; h homes; n int := 0; today date := (now() at time zone 'America/New_York')::date;
        done_txt text; next_txt text; todo_txt text; sign_txt text; body text; who text;
begin
  -- step reminders 3 days ahead
  for m in select ms.* from milestones ms join deals dd on dd.id = ms.deal_id
           where ms.client_visible and not ms.done and ms.due_date = today + 3 and dd.client_email is not null loop
    select * into d from deals where id = m.deal_id;
    perform queue_mail('ms_due3', m.id, d.client_email, 'Coming up ' || mg_date(m.due_date) || ': ' || m.name,
      'Hi ' || mg_first(d.client_name) || E',\n\nA quick heads-up for ' || d.address || ': "' || m.name || '" is scheduled for ' ||
      mg_date(m.due_date) || E'. I will take care of my part and let you know if anything is needed from you.\n\nYour portal: ' || cfg('site') || '/portal/');
    n := n + 1;
  end loop;

  for d in select * from deals where client_email is not null and closing_date is not null and stage not ilike 'closed%' and stage not ilike 'cancel%' loop
    -- closing countdown
    if d.closing_date - today in (7, 1) then
      perform queue_mail('closing_' || (d.closing_date - today), d.id, d.client_email,
        case when d.closing_date - today = 1 then 'Closing tomorrow: ' else 'One week to closing: ' end || mg_street(d.address),
        'Hi ' || mg_first(d.client_name) || E',\n\nClosing for ' || d.address || ' is ' ||
        case when d.closing_date - today = 1 then 'tomorrow' else 'one week away' end || ' (' || mg_date(d.closing_date) || ').' ||
        coalesce(E'\n\nStill open:\n' || nullif(mg_next_steps(d.id, 5), ''), '') ||
        E'\n\nBring a photo ID to closing. Never wire money based on an email alone: always call the title company at a number you already know to confirm wiring instructions.' ||
        E'\n\nYour portal: ' || cfg('site') || '/portal/');
      n := n + 1;
    end if;
  end loop;

  -- Friday weekly summary for every active deal (client + lender/title partners)
  if extract(isodow from today) = 5 then
    for d in select * from deals where client_email is not null and stage not ilike 'closed%' and stage not ilike 'cancel%' and stage not ilike 'lead%' loop
      select coalesce(string_agg('  - ' || name, E'\n'), '') into done_txt from milestones
        where deal_id = d.id and client_visible and done and due_date between today - 7 and today;
      select coalesce(string_agg('  - ' || name || coalesce(' (' || mg_date(due_date) || ')', ''), E'\n' order by due_date), '') into next_txt from milestones
        where deal_id = d.id and client_visible and not done and (due_date is null or due_date <= today + 14);
      select coalesce(string_agg('  - ' || title || coalesce(' (by ' || mg_date(due_date) || ')', ''), E'\n'), '') into todo_txt from tasks
        where deal_id = d.id and owner = 'client' and not done;
      select coalesce(string_agg('  - ' || name, E'\n'), '') into sign_txt from checklist
        where deal_id = d.id and who = 'client' and status = 'Sent for signature';
      body := 'Here is where ' || d.address || ' stands this week (stage: ' || d.stage || ')' ||
        coalesce(', closing ' || mg_date(d.closing_date), '') || '.' ||
        case when done_txt <> '' then E'\n\nDone this week:\n' || done_txt else '' end ||
        case when next_txt <> '' then E'\n\nComing up:\n' || next_txt else '' end ||
        case when sign_txt <> '' then E'\n\nWaiting for your signature:\n' || sign_txt else '' end ||
        case when todo_txt <> '' then E'\n\nWhat I need from you:\n' || todo_txt else '' end ||
        E'\n\nEverything is in your portal: ' || cfg('site') || '/portal/';
      perform queue_mail('weekly_' || to_char(today, 'IYYYIW'), d.id, d.client_email,
        'Your deal this week: ' || mg_street(d.address), 'Hi ' || mg_first(d.client_name) || E',\n\n' || body);
      n := n + 1;
      foreach who in array coalesce(d.partner_emails, '{}') loop
        perform queue_mail('weekly_' || to_char(today, 'IYYYIW'), d.id, lower(who),
          'Weekly status: ' || mg_street(d.address), E'Hello,\n\n' || replace(body, E'\n\nWhat I need from you:\n' || todo_txt, ''));
        n := n + 1;
      end loop;
    end loop;
  end if;

  -- past clients
  for h in select * from homes where client_email is not null loop
    if h.insurance_renewal is not null and h.insurance_renewal - today = 30 then
      perform queue_mail('ins_' || to_char(h.insurance_renewal, 'YYYY'), h.id, h.client_email,
        'Your home insurance renews ' || mg_date(h.insurance_renewal),
        'Hi ' || mg_first(h.client_name) || E',\n\nA friendly reminder: the insurance on ' || h.address || ' renews on ' || mg_date(h.insurance_renewal) ||
        E'. Now is a good time to compare quotes and check your wind mitigation and 4-point inspections, which can lower your premium.\n\nNeed a referral or your home''s value? Just reply.');
      n := n + 1;
    end if;
    if to_char(today, 'MM-DD') = '06-01' then
      perform queue_mail('hurricane_' || to_char(today, 'YYYY'), h.id, h.client_email,
        'Hurricane season starts today: quick checklist for ' || mg_street(h.address),
        'Hi ' || mg_first(h.client_name) || E',\n\nHurricane season runs June 1 to November 30. A short checklist for ' || h.address || E':\n' ||
        E'  - Check shutters or impact windows and garage door bracing\n  - Trim trees and clear gutters\n  - Photograph your home and belongings for insurance\n' ||
        E'  - Know your evacuation zone (Collier: colliercountyfl.gov, Lee: leegov.com)\n  - Keep policies and documents in a waterproof bag\n\nStay safe, and call me if you need anything.');
      n := n + 1;
    end if;
    if h.purchase_date is not null and to_char(h.purchase_date, 'MM-DD') = to_char(today, 'MM-DD') and h.purchase_date < today then
      perform queue_mail('anniv_' || to_char(today, 'YYYY'), h.id, h.client_email,
        'Happy home anniversary!',
        'Hi ' || mg_first(h.client_name) || E',\n\nHappy ' || (extract(year from today) - extract(year from h.purchase_date))::int ||
        '-year home anniversary at ' || h.address || '!' ||
        case when h.current_value is not null then E'\n\nYour home''s latest estimated value: ' || to_char(h.current_value, 'FM$999,999,999') ||
             coalesce(' (you bought at ' || to_char(h.purchase_price, 'FM$999,999,999') || ')', '') || '.' else '' end ||
        E'\n\nSee your homeowner dashboard: ' || cfg('site') || E'/portal/\n\nThank you for being part of the Marino Group family.');
      n := n + 1;
    end if;
  end loop;
  return n;
end $f$;

select cron.unschedule(jobid) from cron.job where jobname = 'mg-client-updates';
select cron.schedule('mg-client-updates', '5 14 * * *', $$select public.queue_client_updates()$$);
select jobname, schedule from cron.job order by jobname;
