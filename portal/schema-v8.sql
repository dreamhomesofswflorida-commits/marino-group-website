-- Marino Group - upgrade 8: instant TEXT alert to Jorge for every new lead.
-- Run once in Supabase > SQL Editor (after schema-v4.sql).
--
-- How it works: every new lead queues one short message to the "alert_sms" address below.
-- The send-outbox function delivers it like any other email, and your phone carrier turns
-- the email into a text message on (239) 776-2393.
--
-- STEP 1 - put your carrier's text address in the line marked CHANGE ME:
--   T-Mobile / Metro:  2397762393@tmomail.net
--   Verizon:           2397762393@vtext.com
--   AT&T / Cricket:    AT&T stopped email-to-text in 2025. Leave it as your email; the
--                      Gmail app notification will alert you instead.
-- STEP 2 - press Run.

insert into settings values ('alert_sms', '2397762393@tmomail.net')   -- CHANGE ME if not T-Mobile
on conflict (key) do update set value = excluded.value;

create or replace function on_new_lead_sms() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform queue_mail('lead_sms', new.id, cfg('alert_sms'),
    'NEW LEAD',
    upper(coalesce(new.lead_type,'lead')) || ': ' || new.name || ' ' || coalesce(new.phone, new.email, '') ||
    coalesce(' | ' || split_part(new.address, ',', 1), '') ||
    coalesce(' | ' || substring(new.source from '[^/]*/[^/ ]*'), ''));
  return new;
end $$;

drop trigger if exists t_new_lead_sms on leads;
create trigger t_new_lead_sms after insert on leads for each row execute function on_new_lead_sms();

-- Victoria Park and other neighborhood pages tag their leads in "source"; this view lets the
-- portal and reports count leads by where they came from (letters, website pages, QR codes).
create or replace view lead_sources with (security_invoker = true) as
  select coalesce(source,'website') as source, lead_type, count(*) as leads,
         count(*) filter (where created_at > now() - interval '30 days') as last_30_days
  from leads group by 1,2 order by 3 desc;
