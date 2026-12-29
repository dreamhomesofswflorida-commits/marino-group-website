-- Inspections and appraisals booked in ShowingTime go into the seller's portal (Dec 28, 2026).
-- Patches the live ingest_listing_activity: reads "ins":[{s:"2026-12-29 10:00", t:"inspection"|"appraisal", k:"Confirmed"|"Cancelled"}].
-- Records one portal line per appointment, moves the matching milestone date, and never stores who comes or access notes.
do $patch$
declare f text; mark text := '-- showings and feedback'; add text := $blk$-- inspections and appraisals
    declare lt timestamp; es boolean; ttl text; dtl text; nm text; mk text; wd text[]; mo text[];
    begin
      es := coalesce(d.language,'en') like 'es%';
      wd := array['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
      mo := array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      for x in select * from jsonb_array_elements(coalesce(o->'ins','[]')) loop
        lt := (x->>'s')::timestamp; ts := lt at time zone 'America/New_York';
        mk := case when x->>'t'='appraisal' then 'Appraisal%' else 'Buyer inspection%' end;
        if es then
          nm := case when x->>'t'='appraisal' then 'Tasación de la casa' else 'Inspección del comprador' end;
          ttl := nm || ': ' || wd[extract(dow from lt)::int+1] || ' ' || extract(day from lt)::int || ' de ' || mo[extract(month from lt)::int] || ' a las ' || to_char(lt,'FMHH12:MI AM');
          dtl := case when x->>'t'='appraisal' then 'El tasador del banco del comprador visitará su casa en esta fecha. Por favor deje libre el acceso a todas las áreas y asegure a sus mascotas. Le avisaremos aquí cuando haya noticias.'
            else 'La inspección puede tomar unas horas. Por favor deje la luz y el agua conectadas, libre el acceso al ático, al panel eléctrico, al calentador de agua y al aire acondicionado, y asegure a sus mascotas. Le avisaremos aquí cuando haya noticias.' end;
        else
          nm := case when x->>'t'='appraisal' then 'Home appraisal' else 'Buyer''s inspection' end;
          ttl := nm || ': ' || to_char(lt,'FMDay, FMMonth FMDD') || ' at ' || to_char(lt,'FMHH12:MI AM');
          dtl := case when x->>'t'='appraisal' then 'The appraiser for the buyer''s lender will visit your home at this time. Please leave every area easy to reach and secure any pets. We will write to you here when there is news.'
            else 'An inspection can take a few hours. Please leave the power and water on, keep the attic, electrical panel, water heater and air conditioner easy to reach, and secure any pets. We will write to you here when there is news.' end;
        end if;
        if x->>'k' = 'Cancelled' then
          -- only if the customer was told about it and has not been told it is off
          if exists (select 1 from listing_history where deal_id=d.id and title=ttl)
             and not exists (select 1 from listing_history where deal_id=d.id and title=(case when es then 'Cancelada: ' else 'Canceled: ' end) || ttl) then
            insert into listing_history(deal_id,happened_at,kind,title,detail) values (d.id, now(), 'update', (case when es then 'Cancelada: ' else 'Canceled: ' end) || ttl,
              case when es then 'Esta cita fue cancelada. Le avisaremos aquí si se programa una nueva.' else 'This appointment was canceled. We will write to you here if a new one is scheduled.' end);
            update milestones set due_date=null where deal_id=d.id and not done and name ilike mk and due_date=lt::date;
            changes := changes || to_jsonb(k || ': ' || (x->>'t') || ' ' || (x->>'s') || ' cancelled');
          end if;
        elsif ts > now() and not exists (select 1 from listing_history where deal_id=d.id and title=ttl) then
          insert into listing_history(deal_id,happened_at,kind,title,detail) values (d.id, now(), 'update', ttl, dtl);
          update milestones set due_date=lt::date where deal_id=d.id and not done and name ilike mk;
          changes := changes || to_jsonb(k || ': ' || (x->>'t') || ' scheduled ' || (x->>'s'));
        end if;
      end loop;
    end;
    $blk$;
begin
  f := pg_get_functiondef('public.ingest_listing_activity(text,jsonb)'::regprocedure);
  if position('-- inspections and appraisals' in f) > 0 then raise notice 'already patched'; return; end if;
  if (length(f)-length(replace(f,mark,'')))/length(mark) <> 1 then raise exception 'marker not found once'; end if;
  execute replace(f, mark, add || mark);
end $patch$;
