-- No row means player. Only database operators can grant elevated access.
create table private.account_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('coach', 'staff')),
  coach_id uuid unique references private.coaches(id),
  check ((role = 'coach') = (coach_id is not null))
);

alter table private.account_roles enable row level security;
revoke all on private.account_roles from public, anon, authenticated;
grant select on private.account_roles to authenticated;
create policy read_own_assignment on private.account_roles
  for select to authenticated using (user_id = (select auth.uid()));

create view public.my_account with (security_invoker = true) as
select u.id as user_id, coalesce(a.role, 'player') as role, a.coach_id
from (select auth.uid() as id) u
left join private.account_roles a on a.user_id = u.id
where u.id is not null;

revoke all on public.my_account from public, anon, authenticated;
grant select on public.my_account to authenticated;
