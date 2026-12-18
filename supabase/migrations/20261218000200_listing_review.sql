create table private.listing_revisions (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references private.coaches(id) on delete cascade,
  author uuid not null,
  current_version boolean not null default true,
  status text not null default 'pending' check (status in ('pending','returned','approved','superseded')),
  submitted_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  feedback text,
  name text not null check (length(name) between 1 and 60),
  zone text not null,
  game text not null,
  rank text not null,
  levels text[] not null check (cardinality(levels) between 1 and 10),
  specialties text[] not null check (cardinality(specialties) between 1 and 4),
  approach text not null check (length(approach) between 1 and 1000),
  region_code text not null check (region_code in ('NA','EU','CN','JP','KR','SEA','SA','RU','APAC')),
  hourly_rate_minor integer not null check (hourly_rate_minor > 0)
);
create unique index one_current_revision on private.listing_revisions(coach_id) where current_version;
alter table private.listing_revisions enable row level security;
revoke all on private.listing_revisions from public, anon, authenticated;
grant select on private.listing_revisions to authenticated;
create policy read_revisions on private.listing_revisions for select to authenticated
using (exists (select from private.account_roles a where a.user_id = auth.uid()
  and (a.coach_id = listing_revisions.coach_id or (a.role = 'staff' and status = 'pending'))));

create view public.listing_review with (security_invoker = true) as
select id, coach_id, status, submitted_at, feedback, name, zone, game, rank,
       levels, specialties, approach, region_code, hourly_rate_minor
from private.listing_revisions where current_version;
revoke all on public.listing_review from public, anon, authenticated;
grant select on public.listing_review to authenticated;

create function public.submit_listing(
  previous_id text, display_name text, time_zone text, selected_game text,
  coach_rank text, taught_levels text[], goals text[], description text,
  region text, price_minor integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid;
  prior uuid;
  submitted uuid;
  ranks text[];
  allowed_goals text[];
begin
  select coach_id into owner_id from private.account_roles
    where user_id = auth.uid() and role = 'coach' for update;
  if owner_id is null then raise exception 'Coach access required'; end if;
  select id into prior from private.listing_revisions
    where coach_id = owner_id and current_version for update;
  if coalesce(prior::text, '') is distinct from previous_id then
    raise exception 'Listing changed. Reload and try again.';
  end if;

  case selected_game
    when 'Valorant' then
      ranks := '{Iron,Bronze,Silver,Gold,Platinum,Diamond,Ascendant,Immortal,Radiant}';
      allowed_goals := '{Aim training,Game sense,Positioning,Agent mastery}';
    when 'League of Legends' then
      ranks := '{Iron,Bronze,Silver,Gold,Platinum,Emerald,Diamond,Master,Grandmaster,Challenger}';
      allowed_goals := '{Laning,Map awareness,Team fighting,Wave control}';
    when 'Rocket League' then
      ranks := '{Bronze,Silver,Gold,Platinum,Diamond,Champion,Grand Champion,SSL}';
      allowed_goals := '{Aerials,Rotation,Ball control,Defense}';
    else raise exception 'Invalid game';
  end case;
  if not (coach_rank = any(ranks)) or array_ndims(taught_levels) <> 1
    or array_ndims(goals) <> 1 or not taught_levels <@ ranks or not goals <@ allowed_goals
    or time_zone !~ '^(UTC|(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)/.+)$'
    or not exists (select from pg_catalog.pg_timezone_names where name = time_zone)
    or display_name !~ '[^[:space:]]' or description !~ '[^[:space:]]'
  then raise exception 'Invalid listing fields'; end if;

  update private.listing_revisions set current_version = false,
    status = case when status = 'pending' then 'superseded' else status end
    where id = prior;
  insert into private.listing_revisions
    (coach_id,author,name,zone,game,rank,levels,specialties,approach,region_code,hourly_rate_minor)
  values (owner_id,auth.uid(),btrim(display_name),time_zone,selected_game,coach_rank,
          taught_levels,goals,btrim(description),region,price_minor)
  returning id into submitted;
  return submitted;
end $$;

create function public.review_listing(revision_id uuid, approve boolean, note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r private.listing_revisions;
begin
  perform 1 from private.account_roles where user_id = auth.uid() and role = 'staff' for share;
  if not found then raise exception 'Staff access required'; end if;
  select * into r from private.listing_revisions
    where id = revision_id and current_version and status = 'pending' for update;
  if not found then raise exception 'Revision no longer pending'; end if;
  if r.author = auth.uid() then raise exception 'Cannot review own submission'; end if;
  if approve is null or (not approve and (coalesce(note,'') !~ '[^[:space:]]' or length(note)>1000))
    then raise exception 'Return feedback required'; end if;
  if approve then
    update private.coaches set name = r.name, zone = r.zone where id = r.coach_id;
    insert into private.listings
      (coach_id,published,game,rank,levels,specialties,approach,region_code,hourly_rate_minor)
    values (r.coach_id,true,r.game,r.rank,r.levels,r.specialties,r.approach,r.region_code,r.hourly_rate_minor)
    on conflict (coach_id) do update set published = true, game = r.game,
      rank = r.rank, levels = r.levels, specialties = r.specialties,
      approach = r.approach, region_code = r.region_code, hourly_rate_minor = r.hourly_rate_minor;
  end if;
  update private.listing_revisions set status = case when approve then 'approved' else 'returned' end,
    reviewed_by = auth.uid(), reviewed_at = now(), feedback = case when not approve then btrim(note) end
    where id = r.id;
end $$;

revoke all on function public.submit_listing(text,text,text,text,text,text[],text[],text,text,integer),
  public.review_listing(uuid,boolean,text) from public, anon, authenticated;
grant execute on function public.submit_listing(text,text,text,text,text,text[],text[],text,text,integer),
  public.review_listing(uuid,boolean,text) to authenticated;
