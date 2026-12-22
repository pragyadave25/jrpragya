-- Jairangam: programme, schedule, saved events and email reminders.
-- All days and times are Jaipur time (Asia/Kolkata).

create table public.venues (
  id text primary key,
  name text not null,
  address text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180)
);

create table public.events (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  number int not null unique,
  title text not null,
  type text not null check (type in ('theatre', 'concert', 'dance', 'exhibition', 'workshop', 'talk')),
  credit text,
  description text not null,
  image text,                 -- path under /public, such as /images/knockers.jpg
  image_alt text,
  small_image boolean not null default false,
  note text
);

-- One row per showing, so an event can run on several days.
create table public.performances (
  id bigint generated always as identity primary key,
  event_id text not null references public.events on delete cascade,
  label text,                 -- only when it differs from the event's title
  day date not null,
  start_time time,            -- null until confirmed
  end_time time,
  venue_id text references public.venues on delete set null
);
create index on public.performances (event_id);
create index on public.performances (day);

create table public.favourites (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  event_id text not null references public.events on delete cascade,
  remind_minutes int default 180 check (remind_minutes in (60, 180, 1440)), -- null: no reminder
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

-- Which reminders have gone out, so nobody is emailed twice.
create table public.sent_reminders (
  user_id uuid not null references auth.users on delete cascade,
  performance_id bigint not null references public.performances on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (user_id, performance_id)
);

alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.performances enable row level security;
alter table public.favourites enable row level security;
alter table public.sent_reminders enable row level security; -- no policy: server only

create policy "Anyone can read venues" on public.venues for select using (true);
create policy "Anyone can read events" on public.events for select using (true);
create policy "Anyone can read performances" on public.performances for select using (true);
create policy "People manage their own favourites" on public.favourites for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.venues, public.events, public.performances, public.favourites, public.sent_reminders
  from anon, authenticated;
grant select on public.venues, public.events, public.performances to anon, authenticated;
grant select, insert, update, delete on public.favourites to authenticated;
grant all on all tables in schema public to service_role;

-- Marks every reminder that is now due as sent and returns them. Marking and
-- reading happen in one statement, so two runs at once cannot both send one.
create function public.claim_due_reminders()
returns table (user_id uuid, performance_id bigint, email text, event_id text, title text,
               day date, start_time time, venue text)
language sql security definer set search_path = '' as $$
  with due as (
    select f.user_id, p.id as performance_id, u.email::text as email, e.id as event_id,
           coalesce(p.label, e.title) as title, p.day, p.start_time, v.name as venue
    from public.favourites f
    join auth.users u on u.id = f.user_id
    join public.events e on e.id = f.event_id
    join public.performances p on p.event_id = e.id
    left join public.venues v on v.id = p.venue_id
    where f.remind_minutes is not null
      and p.start_time is not null
      and u.email is not null
      and u.email_confirmed_at is not null
      and now() >= (p.day + p.start_time) at time zone 'Asia/Kolkata' - make_interval(mins => f.remind_minutes)
      and now() < (p.day + p.start_time) at time zone 'Asia/Kolkata'
  ), claimed as (
    insert into public.sent_reminders (user_id, performance_id)
    select due.user_id, due.performance_id from due
    on conflict do nothing
    returning sent_reminders.user_id, sent_reminders.performance_id
  )
  select due.* from due join claimed using (user_id, performance_id);
$$;
revoke execute on function public.claim_due_reminders() from public, anon, authenticated;
grant execute on function public.claim_due_reminders() to service_role;
