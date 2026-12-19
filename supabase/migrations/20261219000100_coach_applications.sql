create table private.coach_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references auth.users(id) on delete cascade,
  current_version boolean not null default true,
  submitted_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','returned','approved')),
  feedback text,
  name text not null check (length(name) between 1 and 60 and name ~ '[^[:space:]]'),
  game text not null,
  rank text not null,
  experience text not null check (length(experience) between 1 and 1500 and experience ~ '[^[:space:]]'),
  region_code text not null check (region_code in ('NA','EU','CN','JP','KR','SEA','SA','RU','APAC')),
  zone text not null,
  approach text not null check (length(approach) between 1 and 1000 and approach ~ '[^[:space:]]'),
  hourly_rate_minor integer not null check (hourly_rate_minor > 0),
  profile_links text[] not null check (cardinality(profile_links) <= 3),
  check (case game
    when 'Valorant' then rank = any('{Iron,Bronze,Silver,Gold,Platinum,Diamond,Ascendant,Immortal,Radiant}'::text[])
    when 'League of Legends' then rank = any('{Iron,Bronze,Silver,Gold,Platinum,Emerald,Diamond,Master,Grandmaster,Challenger}'::text[])
    when 'Rocket League' then rank = any('{Bronze,Silver,Gold,Platinum,Diamond,Champion,Grand Champion,SSL}'::text[])
    else false end)
);
create unique index one_current_application on private.coach_applications(applicant_id) where current_version;
alter table private.coach_applications enable row level security;
revoke all on private.coach_applications from public,anon,authenticated;
grant select on private.coach_applications to authenticated;
create policy read_own_application on private.coach_applications for select to authenticated
  using (applicant_id=(select auth.uid()) and current_version);

create view public.my_coach_application with (security_invoker=true) as
select id,submitted_at,status,feedback,name,game,rank,experience,region_code,zone,approach,
       hourly_rate_minor,profile_links
from private.coach_applications where current_version and applicant_id=auth.uid();
revoke all on public.my_coach_application from public,anon,authenticated;
grant select on public.my_coach_application to authenticated;

create function public.apply_to_coach(
  previous_id text, display_name text, selected_game text, player_rank text,
  background_text text, region text, time_zone text, description text,
  rate_minor integer, links text[]
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  applicant uuid := auth.uid();
  prior private.coach_applications;
  result uuid;
begin
  -- Serialize first submissions too, when no application exists to lock.
  perform from auth.users where id=applicant for update;
  if not found or exists(select from private.account_roles where user_id=applicant)
    then raise exception 'Player access required'; end if;
  select * into prior from private.coach_applications
    where applicant_id=applicant and current_version for update;
  if coalesce(prior.id::text,'') is distinct from previous_id
     or (prior.id is not null and prior.status <> 'returned')
    then raise exception 'Application already submitted or changed'; end if;
  if time_zone !~ '^(UTC|(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)/.+)$'
     or not exists(select from pg_catalog.pg_timezone_names where name=time_zone)
     or array_ndims(links)>1 or exists(
       select from unnest(links) link where link is null or length(link)>500
       or link !~ '^https://[a-zA-Z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$')
    then raise exception 'Invalid time zone or profile links'; end if;
  update private.coach_applications set current_version=false where id=prior.id;
  insert into private.coach_applications(applicant_id,name,game,rank,experience,
    region_code,zone,approach,hourly_rate_minor,profile_links)
  values(applicant,btrim(display_name),selected_game,player_rank,btrim(background_text),
    region,time_zone,btrim(description),rate_minor,links)
  returning id into result;
  return result;
end $$;
revoke all on function public.apply_to_coach(text,text,text,text,text,text,text,text,integer,text[])
  from public,anon,authenticated;
grant execute on function public.apply_to_coach(text,text,text,text,text,text,text,text,integer,text[])
  to authenticated;
