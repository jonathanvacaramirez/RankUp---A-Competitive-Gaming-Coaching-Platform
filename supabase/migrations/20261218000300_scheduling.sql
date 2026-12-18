create extension if not exists btree_gist with schema extensions;

create table private.session_slots (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references private.listings(coach_id) on delete cascade,
  starts_at timestamptz not null check (isfinite(starts_at)),
  withdrawn boolean not null default false,
  unique (coach_id, starts_at)
);

create table private.session_requests (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references auth.users(id) on delete cascade,
  coach_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  status text not null default 'pending'
    check (status in ('pending','declined','awaiting_payment','confirmed','expired')),
  deadline timestamptz not null check (deadline <= starts_at),
  check (ends_at = starts_at + interval '60 minutes'),
  foreign key (coach_id, starts_at) references private.session_slots(coach_id, starts_at) on delete cascade,
  exclude using gist (coach_id with =, tstzrange(starts_at,ends_at,'[)') with &&)
    where (status in ('awaiting_payment','confirmed'))
);
create unique index one_player_request on private.session_requests(player_id, coach_id, starts_at)
  where status in ('pending','awaiting_payment','confirmed');
create index coach_requests on private.session_requests(coach_id,starts_at);

alter table private.session_slots enable row level security;
alter table private.session_requests enable row level security;
revoke all on private.session_slots, private.session_requests from public, anon, authenticated;

-- Backfill existing timestamps once. Fresh databases also populate slots in seed.sql.
insert into private.session_slots(coach_id, starts_at)
select coach_id,next_at from private.listings where next_at > now();

create function public.available_sessions()
returns table(slot_id uuid,listing_id integer,starts_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id,l.id,s.starts_at
  from private.session_slots s join private.listings l using (coach_id)
  where l.published and not s.withdrawn and s.starts_at > now()
    and not exists (
      select from private.session_requests r where r.coach_id = s.coach_id
        and (r.status='confirmed' or (r.status='awaiting_payment' and r.deadline > now()))
        and tstzrange(r.starts_at,r.ends_at,'[)') &&
            tstzrange(s.starts_at,s.starts_at + interval '60 minutes','[)')
    )
$$;

create or replace view public.public_listings with (security_invoker = true) as
select l.id, l.coach_id, l.display_order, c.name, c.zone, c.portrait_url, c.is_demo,
       l.game, l.rank, l.region_code, l.levels, l.specialties, l.approach,
       l.hourly_rate_minor, l.currency,
       case when l.review_count is not null then
         jsonb_build_object('count', l.review_count, 'stars', coalesce(l.stars, 0))
       end as review,
       (select min(s.starts_at) from public.available_sessions() s where s.listing_id=l.id) as next_at
from private.listings l join private.coaches c on c.id = l.coach_id
where l.published;

-- All writes take the same listing lock before inspecting inventory.
-- Reads honor deadlines immediately. Reap elapsed rows before enforcing indexes.
create function private.lock_schedule(owner_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform from private.listings where coach_id=owner_id and published for update;
  if not found then raise exception 'Published listing required'; end if;
  update private.session_requests set status='expired'
    where coach_id=owner_id and status in ('pending','awaiting_payment') and deadline <= clock_timestamp();
end $$;
revoke all on function private.lock_schedule(uuid) from public,anon,authenticated;

create or replace function public.add_session(start_time timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; result uuid;
begin
  select coach_id into owner_id from private.account_roles
    where user_id=auth.uid() and role='coach' for share;
  perform private.lock_schedule(owner_id);
  if start_time <= clock_timestamp() or start_time >= timestamptz '10000-01-01 00:00:00+00'
    then raise exception 'Choose a valid future time'; end if;
  insert into private.session_slots(coach_id,starts_at) values(owner_id,start_time)
    on conflict (coach_id,starts_at) do update set withdrawn=false
      where private.session_slots.withdrawn returning id into result;
  if result is null then raise exception 'Already scheduled'; end if;
  return result;
end $$;

create function public.withdraw_session(slot uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; t timestamptz;
begin
  select coach_id into owner_id from private.account_roles
    where user_id=auth.uid() and role='coach' for share;
  perform private.lock_schedule(owner_id);
  update private.session_slots set withdrawn=true
    where coach_id=owner_id and id=slot and not withdrawn and starts_at>clock_timestamp()
    returning starts_at into t;
  if t is null or exists(select from private.session_requests where coach_id=owner_id
    and starts_at=t and status in ('awaiting_payment','confirmed'))
    then raise exception 'Cannot withdraw this time'; end if;
  update private.session_requests set status='declined'
    where coach_id=owner_id and starts_at=t and status='pending';
end $$;

create function public.my_schedule()
returns table(slot_id uuid,starts_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id,s.starts_at from private.session_slots s join private.account_roles a using(coach_id)
  where a.user_id=auth.uid() and a.role='coach' and not s.withdrawn and s.starts_at>now()
$$;

create function public.my_requests()
returns table(request_id uuid, coach_name text, as_coach boolean, starts_at timestamptz,
  ends_at timestamptz, status text, deadline timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id,c.name,r.player_id<>auth.uid(),r.starts_at,r.ends_at,
    case when r.status in ('pending','awaiting_payment') and r.deadline<=now()
         then 'expired' else r.status end,r.deadline
  from private.session_requests r join private.coaches c on c.id=r.coach_id
  where r.player_id=auth.uid() or exists(select from private.account_roles a
    where a.user_id=auth.uid() and a.coach_id=r.coach_id and a.role='coach')
$$;

create function public.request_session(slot uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; t timestamptz; result uuid;
begin
  select coach_id into owner_id from private.session_slots where id=slot;
  perform private.lock_schedule(owner_id);
  if exists(select from private.account_roles where user_id=auth.uid() and coach_id=owner_id)
    then raise exception 'Cannot request your own session'; end if;
  select starts_at into t from public.available_sessions() where slot_id=slot;
  if t is null or t<=clock_timestamp() then raise exception 'Time unavailable'; end if;
  insert into private.session_requests(player_id,coach_id,starts_at,ends_at,deadline)
    values(auth.uid(),owner_id,t,t+interval '60 minutes',least(t,clock_timestamp()+interval '24 hours'))
    returning id into result;
  return result;
end $$;

create function public.respond_session(request uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; r private.session_requests;
begin
  select coach_id into owner_id from private.account_roles
    where user_id=auth.uid() and role='coach' for share;
  perform private.lock_schedule(owner_id);
  select * into r from private.session_requests where id=request and coach_id=owner_id
    and player_id<>auth.uid() and status='pending' and deadline>clock_timestamp() for update;
  if not found or accept is null then raise exception 'No pending request'; end if;
  if not accept then
    update private.session_requests set status='declined' where id=request;
    return;
  end if;
  if not exists (select from private.session_slots where coach_id=owner_id
      and starts_at=r.starts_at and not withdrawn) then raise exception 'Time withdrawn'; end if;
  update private.session_requests set status='awaiting_payment',
    deadline=least(r.starts_at,clock_timestamp()+interval '15 minutes') where id=request;
  update private.session_requests set status='declined'
    where coach_id=owner_id and status='pending' and starts_at<r.ends_at and ends_at>r.starts_at;
end $$;

revoke all on function public.available_sessions(), public.my_schedule(), public.my_requests(),
  public.add_session(timestamptz), public.withdraw_session(uuid), public.request_session(uuid),
  public.respond_session(uuid,boolean) from public,anon,authenticated;
grant execute on function public.available_sessions() to anon,authenticated;
grant execute on function public.my_schedule(), public.my_requests(), public.add_session(timestamptz),
  public.withdraw_session(uuid), public.request_session(uuid), public.respond_session(uuid,boolean)
  to authenticated;
