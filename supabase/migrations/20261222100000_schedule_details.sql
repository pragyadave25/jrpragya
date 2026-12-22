-- Details printed on the festival schedule, and guided walks as a type.
alter table public.events
  add column duration_minutes int check (duration_minutes > 0),
  add column language text,
  add column age_limit int check (age_limit > 0),
  alter column description drop not null,
  drop constraint events_type_check,
  add constraint events_type_check
    check (type in ('theatre', 'concert', 'dance', 'exhibition', 'workshop', 'talk', 'walk'));
