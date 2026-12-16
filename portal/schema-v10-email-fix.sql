-- Marino Group - upgrade 10: clean, readable lead emails.
-- Fixes the jumbled emails (special characters in the subject broke the email headers)
-- and gives the "new lead" alert a simple layout. Run once in Supabase > SQL Editor.

create or replace function mg_ascii(t text) returns text language sql immutable as $f$
  select replace(replace(replace(replace(replace(replace(replace(replace(coalesce(t,''),
    chr(183), '-'), chr(8212), '-'), chr(8211), '-'), chr(8217), ''''), chr(8216), ''''), chr(8220), '"'), chr(8221), '"'), chr(8230), '...') $f$;

create or replace function fmt_phone(p text) returns text language sql immutable as $f$
  select case when length(d) = 10 then '(' || substr(d,1,3) || ') ' || substr(d,4,3) || '-' || substr(d,7)
              when length(d) = 11 and d like '1%' then '(' || substr(d,2,3) || ') ' || substr(d,5,3) || '-' || substr(d,8)
              else p end
  from (select regexp_replace(coalesce(p,''), '\D', '', 'g') as d) x $f$;

create or replace function queue_mail(p_kind text, p_rel uuid, p_to text, p_subject text, p_body text) returns void
language plpgsql security definer set search_path = public as $f$
begin
  if coalesce(trim(p_to),'') = '' or p_to !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return; end if;
  insert into outbox(kind, related_id, to_email, subject, body)
  values (p_kind, p_rel, lower(trim(p_to)), left(mg_ascii(p_subject), 110), mg_ascii(p_body || E'\n\n-- \n' || cfg('signature')))
  on conflict do nothing;
end $f$;
revoke execute on function queue_mail(text,uuid,text,text,text) from public, anon, authenticated;

update settings set value = mg_ascii(value) where key = 'signature';

create or replace function on_new_lead() returns trigger language plpgsql security definer set search_path = public as $$
declare what text := case new.lead_type when 'seller' then 'home value report' when 'tour' then 'tour request'
  when 'preapproval' then 'pre-approval request' when 'renter' then 'rental inquiry'
  when 'investor' then 'INVESTOR buy box' when 'homeowner' then 'homeowner tracking their value' else 'home search' end;
begin
  perform queue_mail('lead_alert', new.id, cfg('office_email'),
    'New ' || what || ': ' || new.name || coalesce(' - ' || split_part(new.address, ',', 1), ''),
    upper('New ' || what) || E'\n' || repeat('-', 34) || E'\n\n' ||
    new.name || E'\n' ||
    coalesce('Phone:  ' || fmt_phone(new.phone) || E'\n', '') ||
    coalesce('Email:  ' || new.email || E'\n', '') ||
    case when coalesce(new.language,'English') <> 'English' then 'Speaks: ' || new.language || E'\n' else '' end ||
    coalesce(E'\nProperty:  ' || new.address, '') ||
    case when new.property_type is not null or new.beds is not null then
      E'\nHome:  ' || concat_ws(', ', new.property_type,
        case when new.beds is not null then new.beds::int || ' bed / ' || new.baths || ' bath' end,
        case when new.sqft is not null then to_char(new.sqft,'FM999,999') || ' sq ft' end,
        case when new.year_built is not null then 'built ' || new.year_built end) else '' end ||
    coalesce(E'\nCondition:  ' || new.condition, '') ||
    coalesce(E'\nTimeline:  ' || new.timeline, '') ||
    coalesce(E'\nTheir note:  ' || nullif(new.reason,''), '') ||
    E'\nCame from:  ' || coalesce(replace(new.source,'marinogroupswfl.com',''), 'website') ||
    E'\n\nNEXT STEP: call or text within 5 minutes.' ||
    coalesce(E'\nMap:  https://www.google.com/maps/search/?api=1&query=' || replace(new.address,' ','+'), '') ||
    E'\nLead inbox:  ' || cfg('site') || '/portal/');
  if new.email is not null then
    perform queue_mail('lead_welcome', new.id, new.email,
      case new.lead_type when 'seller' then 'Your home value report is on its way'
        when 'investor' then 'Your investor profile is set' when 'homeowner' then 'We''re tracking your home''s value'
        else 'Thanks for contacting Marino Group' end,
      'Hi ' || split_part(new.name,' ',1) || E',\n\n' ||
      case new.lead_type
        when 'seller' then 'Thank you for requesting a home value report for ' || coalesce(new.address,'your home') ||
          '. A local Marino Group agent is studying recent sales near you and will send your report within 24 hours.'
        when 'tour' then 'Thank you for your tour request. We will confirm a time with you shortly.'
        when 'preapproval' then 'Thank you for your pre-approval request. We will connect you with a trusted local lender and call you to talk about your plans.'
        when 'renter' then 'Thank you for your interest in ' || coalesce(new.address,'our rental') || '. We will contact you shortly about a showing and the application.'
        when 'investor' then 'Thank you for telling us what you invest in. When a property fits your buy box, on or off the MLS, a Marino Group agent will send it to you first, with the numbers. Run any deal yourself anytime: ' || cfg('site') || '/marino-homes/#invest'
        when 'homeowner' then 'Your home at ' || coalesce(new.address,'your address') || ' is now on our watch list. On the 1st of each month we will email you what similar homes nearby sold for, plus Florida homeowner reminders (homestead, hurricane season, insurance). Your dashboard: ' || cfg('site') || '/marino-homes/#home'
        else 'Thank you for reaching out. We will be in touch shortly.' end ||
      E'\n\nQuestions? Call or text ' || cfg('office_phone') || '.' ||
      E'\n\nNo longer interested? Unsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || new.token);
  end if;
  return new;
end $$;


-- Text alert: shorter and plain
create or replace function on_new_lead_sms() returns trigger language plpgsql security definer set search_path = public as $f$
begin
  perform queue_mail('lead_sms', new.id, cfg('alert_sms'), 'New lead',
    upper(coalesce(new.lead_type,'lead')) || ': ' || new.name || ' ' || coalesce(fmt_phone(new.phone), new.email, '') ||
    coalesce(' | ' || split_part(new.address, ',', 1), ''));
  return new;
end $f$;
