-- Marino Group - upgrade 4: Marino Homes investors and homeowners
-- Adds lead types 'investor' (buy box) and 'homeowner' (track my home value), with their own
-- office alert, welcome email and follow-ups. Run once in Supabase > SQL Editor after schema-v3.sql.

alter table leads drop constraint if exists leads_lead_type_check;
alter table leads add constraint leads_lead_type_check
  check (lead_type in ('seller','buyer','tour','preapproval','renter','investor','homeowner'));

create or replace function on_new_lead() returns trigger language plpgsql security definer set search_path = public as $$
declare what text := case new.lead_type when 'seller' then 'home value report' when 'tour' then 'tour request'
  when 'preapproval' then 'pre-approval request' when 'renter' then 'rental inquiry'
  when 'investor' then 'INVESTOR buy box' when 'homeowner' then 'homeowner tracking their value' else 'home search' end;
begin
  perform queue_mail('lead_alert', new.id, cfg('office_email'),
    'New ' || what || ': ' || new.name || coalesce(' · ' || new.address, ''),
    'New ' || what || E' from ' || coalesce(new.source,'the website') || E'.\n\nName: ' || new.name || E'\nPhone: ' || coalesce(new.phone,'—') ||
    E'\nEmail: ' || coalesce(new.email,'—') || E'\nLanguage: ' || coalesce(new.language,'English') ||
    E'\nProperty: ' || coalesce(new.address,'—') || coalesce(E'\nType: ' || new.property_type,'') ||
    coalesce(E'\nBeds/baths/sq ft: ' || new.beds || ' / ' || new.baths || ' / ' || new.sqft,'') ||
    coalesce(E'\nCondition: ' || new.condition,'') || coalesce(E'\nTimeline: ' || new.timeline,'') ||
    coalesce(E'\nNotes: ' || new.reason,'') || coalesce(E'\nDetails: ' || new.details::text,'') ||
    E'\n\nOpen your portal: ' || cfg('site') || '/portal/');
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

create or replace function queue_followups() returns int language plpgsql security definer set search_path = public as $$
declare l leads; h homes; n int := 0; age int; day1 boolean := extract(day from now() at time zone 'America/New_York') = 1;
begin
  for l in select * from leads where email is not null and not unsubscribed and status in ('New','CMA sent','Not now') loop
    age := (current_date - (l.created_at at time zone 'America/New_York')::date);
    if l.lead_type = 'homeowner' then
      -- Homeowners: monthly value note on the 1st, for as long as they stay subscribed
      if day1 and age >= 7 then
        perform queue_mail('homeowner_' || to_char(now(),'YYYYMM'), l.id, l.email, 'Your home this month: ' || split_part(coalesce(l.address,'your home'), ',', 1),
          'Hi ' || split_part(l.name,' ',1) || E',\n\nHere is your monthly home check-in from Marino Group. See your updated value range, equity and this month''s Florida homeowner reminders: ' ||
          cfg('site') || E'/marino-homes/#home\n\nWant a precise value with this month''s nearby sales from a local agent? Just reply "update".' ||
          E'\n\nUnsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || l.token); n := n + 1;
      end if;
    elsif l.lead_type = 'investor' and age = 2 then
      perform queue_mail('followup_2', l.id, l.email, 'A quick question about your next investment',
        'Hi ' || split_part(l.name,' ',1) || E',\n\nTo send you the right deals first: are you ready to buy now, and do you have proof of funds or a pre-approval? Reply with a yes or no and your best phone number, and we will call you.' ||
        E'\n\nRun the numbers on any property: ' || cfg('site') || E'/marino-homes/#invest\n\nUnsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || l.token); n := n + 1;
    elsif l.lead_type = 'seller' and age = 3 then
      perform queue_mail('followup_3', l.id, l.email, 'Questions about your home value report?',
        'Hi ' || split_part(l.name,' ',1) || E',\n\nI wanted to make sure your report for ' || coalesce(l.address,'your home') ||
        E' answered your questions. If you made upgrades we should know about, reply and I will update the numbers.\n\nWould a 15-minute call this week help? Just reply with a good time.' ||
        E'\n\nUnsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || l.token); n := n + 1;
    elsif l.lead_type = 'seller' and age = 14 then
      perform queue_mail('followup_14', l.id, l.email, 'What sold near you this month',
        'Hi ' || split_part(l.name,' ',1) || E',\n\nHomes keep selling near ' || coalesce(l.address,'you') ||
        E'. If you would like an updated value with this month''s sales, reply "update" and I will send it.' ||
        E'\n\nUnsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || l.token); n := n + 1;
    elsif l.lead_type not in ('seller','investor') and age = 2 then
      perform queue_mail('followup_2', l.id, l.email, 'Still looking? Here is how we can help',
        'Hi ' || split_part(l.name,' ',1) || E',\n\nTell us what matters most (area, price, beds, timing) and we will send matching homes as soon as they list. ' ||
        E'You can also save homes and searches on our website: ' || cfg('site') || E'/homes/\n\nUnsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || l.token); n := n + 1;
    elsif age >= 30 and age % 30 = 0 and age <= 360 then
      perform queue_mail('followup_m' || age, l.id, l.email,
        case when l.lead_type = 'investor' then 'Your monthly Southwest Florida investor update' else 'Your monthly Southwest Florida market update' end,
        'Hi ' || split_part(l.name,' ',1) || E',\n\nA quick check-in from Marino Group. ' ||
        case when l.lead_type = 'investor' then 'If your buy box changed (area, price, property type), reply and we will update it. ' else '' end ||
        'Whenever you are ready to buy, sell or just want a fresh home value, reply to this email or call ' || cfg('office_phone') ||
        E'.\n\nFree home value report: ' || cfg('site') || E'/sell/\n\nUnsubscribe: ' || cfg('site') || '/unsubscribe/?t=' || l.token); n := n + 1;
    end if;
  end loop;
  -- Past clients: monthly home value note on the 1st
  if day1 then
    for h in select * from homes loop
      perform queue_mail('homeowner_' || to_char(now(),'YYYYMM'), h.id, h.client_email, 'Your home this month: ' || split_part(h.address, ',', 1),
        'Hi ' || coalesce(split_part(h.client_name,' ',1),'there') || E',\n\n' ||
        coalesce('Your latest estimated value is $' || to_char(h.current_value,'FM999,999,999') || ' (updated ' || to_char(h.value_updated,'Mon DD, YYYY') || E').\n\n','') ||
        E'See your home dashboard, equity and Florida home reminders: ' || cfg('site') || E'/portal/\n\nWant a fresh value? Just reply.'); n := n + 1;
    end loop;
  end if;
  return n;
end $$;
select 'ok';
