-- Marino Group - upgrade 9: send every new website lead to Marino AI Voice.
-- Marino Voice can then call the lead within a minute, and text Jorge from its own number.
--
-- Run once in Supabase > SQL Editor. Nothing is sent until the address below is filled in:
--   update settings set value = 'https://YOUR-MARINO-VOICE-SERVER/leads' where key = 'voice_webhook';
--   update settings set value = 'a-long-random-secret' where key = 'voice_secret';
-- To pause it: update settings set value = '' where key = 'voice_webhook';

create extension if not exists pg_net;

insert into settings values ('voice_webhook', ''), ('voice_secret', '')
on conflict (key) do nothing;

create or replace function on_new_lead_voice() returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare url text := coalesce(cfg('voice_webhook'), '');
begin
  if url = '' or new.phone is null then return new; end if;
  perform net.http_post(
    url := url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Marino-Secret', coalesce(cfg('voice_secret'), '')),
    body := jsonb_build_object(
      'event', 'new_lead',
      'lead_id', new.id,
      'created_at', new.created_at,
      'lead_type', new.lead_type,          -- seller, buyer, homeowner, tour, renter, investor, preapproval
      'name', new.name,
      'phone', new.phone,
      'email', new.email,
      'language', coalesce(new.language, 'English'),
      'address', new.address,
      'timeline', new.timeline,
      'source', new.source,                -- e.g. marinogroupswfl.com/areas/victoria-park/ (letter)
      'consent_calls', coalesce((new.details->>'consent_calls')::boolean, false),
      'details', new.details,
      'agent_phone', cfg('office_phone'),
      'portal', cfg('site') || '/portal/'
    ));
  return new;
end $$;

drop trigger if exists t_new_lead_voice on leads;
create trigger t_new_lead_voice after insert on leads for each row execute function on_new_lead_voice();
