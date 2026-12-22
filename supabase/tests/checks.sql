do $$ begin
  assert (select count(*) from events) = 21, '21 events';
  assert (select count(*) from performances) = 25, 'seeding twice adds no showings';
end $$;

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', now()),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', now()),
  ('00000000-0000-0000-0000-00000000000c', 'unconfirmed@example.com', null);

-- Person A saves an event, and cannot save one for person B.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into favourites (event_id) values ('knockers');
do $$ begin
  begin
    insert into favourites (user_id, event_id) values ('00000000-0000-0000-0000-00000000000b', 'knockers');
    assert false, 'saved for someone else';
  exception when insufficient_privilege then null; end;
  begin
    update events set title = 'x'; assert false, 'a visitor edited an event';
  exception when insufficient_privilege then null; end;
  begin
    perform claim_due_reminders(); assert false, 'a visitor read reminder emails';
  exception when insufficient_privilege then null; end;
end $$;

-- Person B sees none of A's favourites.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin assert (select count(*) from favourites) = 0, 'favourites are private'; end $$;

-- Signed-out visitors read the programme only.
reset role; set role anon; set request.jwt.claim.sub = '';
do $$ begin
  assert (select count(*) from events) = 21, 'the programme is public';
  begin
    perform 1 from favourites; assert false, 'signed-out visitor read favourites';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Reminders: due ones go once, to confirmed addresses, and never without a time.
insert into favourites (user_id, event_id) values
  ('00000000-0000-0000-0000-00000000000c', 'knockers'),
  ('00000000-0000-0000-0000-00000000000a', 'mohabbat-ke-shayar-bashir-badr');
insert into favourites (user_id, event_id, remind_minutes) values
  ('00000000-0000-0000-0000-00000000000b', 'knockers', 60);
delete from performances;  -- the real dates would make this depend on today
insert into performances (event_id, day, start_time)
  select 'knockers', t::date, t::time from (select (now() + interval '2 hours') at time zone 'Asia/Kolkata' as t) x;
set role service_role;
do $$ begin
  assert (select array_agg(email) from claim_due_reminders()) = array['a@example.com'], 'only A is due';
  assert (select count(*) from claim_due_reminders()) = 0, 'nothing is sent twice';
end $$;
reset role;
