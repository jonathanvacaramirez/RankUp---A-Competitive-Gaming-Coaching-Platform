-- Run against a local development database only. All changes roll back.
begin;
update private.listings set published = false where id = 1;
update private.listings set hourly_rate_minor = 3100 where id = 4;
do $$
begin
  insert into private.listings (coach_id, game, rank, levels, specialties, approach, region_code, hourly_rate_minor)
  select coach_id, game, rank, levels, specialties, approach, region_code, hourly_rate_minor
  from private.listings where id = 4;
  raise exception 'Second listing allowed';
exception when unique_violation then null;
end $$;

set local role anon;
do $$
begin
  if has_table_privilege('anon', 'public.public_listings', 'INSERT, UPDATE, DELETE')
    or has_table_privilege('anon', 'private.coaches', 'INSERT, UPDATE, DELETE')
    or has_table_privilege('anon', 'private.listings', 'INSERT, UPDATE, DELETE')
  then raise exception 'Anonymous role has write privileges'; end if;
  if (select count(*) from public.public_listings) <> 7
    or exists(select from private.listings where id = 1)
    or exists(select from private.coaches where name = 'Legend')
    or not exists(select from public.public_listings where id = 4 and hourly_rate_minor = 3100)
  then raise exception 'Publication filter or rate update failed'; end if;
  begin
    update private.listings set published = true where id = 1;
    raise exception 'Anonymous update allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
