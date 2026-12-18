create table private.checkouts (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references private.session_requests(id) on delete cascade,
  provider text not null check (provider in ('stripe','simulator')),
  quote jsonb not null,
  session_id text unique,
  payment_id text unique,
  state text not null default 'open'
    check (state in ('open','paid','failed','expired','refund_pending','refunded')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  refund_id text unique
);
create table private.payment_events (
  event_id text primary key,
  checkout_id uuid not null references private.checkouts(id) on delete cascade,
  outcome text not null,
  received_at timestamptz not null default now()
);
alter table private.checkouts enable row level security;
alter table private.payment_events enable row level security;
revoke all on private.checkouts, private.payment_events from public, anon, authenticated;

-- The server resolves the player from the bearer token. A null agreement only quotes.
create function public.checkout_order(player uuid, booking uuid, gateway text, agreed jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r private.session_requests;
  a private.checkouts;
  details jsonb;
  owner_id uuid;
begin
  select coach_id into owner_id from private.session_requests where id=booking and player_id=player;
  if owner_id is null then raise exception 'Unavailable'; end if;
  perform private.lock_schedule(owner_id);
  select * into r from private.session_requests where id=booking and player_id=player
    and status='awaiting_payment' and deadline>clock_timestamp() for update;
  if not found then raise exception 'Unavailable'; end if;
  select * into a from private.checkouts where request_id=booking;
  if found then
    if a.provider<>gateway or a.state<>'open' then raise exception 'Unavailable'; end if;
    details := a.quote;
  else
    select jsonb_build_object('booking',r.id,'listing',l.id,'name',c.name,'game',l.game,
      'start',r.starts_at,'minutes',extract(epoch from r.ends_at-r.starts_at)::int/60,
      'currency',l.currency,'amount',l.hourly_rate_minor,'deadline',r.deadline)
    into details from private.listings l join private.coaches c on c.id=l.coach_id
    where l.coach_id=owner_id and l.published;
  end if;
  if agreed is not null then
    if agreed is distinct from details then raise exception 'Quote changed'; end if;
    if a.id is null then
      insert into private.checkouts(request_id,provider,quote) values(booking,gateway,details)
        returning * into a;
    end if;
  end if;
  return jsonb_build_object('quote',details,'attempt',a.id);
end $$;

create function public.bind_checkout(attempt uuid, session_key text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.checkouts set session_id=session_key where id=attempt and state='open'
    and (session_id is null or session_id=session_key);
  if not found then raise exception 'Session mismatch'; end if;
end $$;

-- Hold the listing lock before request and checkout rows, as in scheduling.
create function public.payment_event(gateway text, event_key text, session_key text,
  booking uuid, payment_key text, amount_minor integer, currency_code text, outcome text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  a private.checkouts;
  r private.session_requests;
  owner_id uuid;
begin
  select coach_id into owner_id from private.session_requests where id=booking;
  perform from private.listings where coach_id=owner_id for update;
  select * into r from private.session_requests where id=booking for update;
  select * into a from private.checkouts where request_id=booking and provider=gateway
    and session_id=session_key for update;
  if not found or amount_minor is distinct from (a.quote->>'amount')::integer
    or currency_code is distinct from a.quote->>'currency'
    or outcome not in ('paid','failed','expired') or (outcome='paid' and nullif(payment_key,'') is null)
    then raise exception 'Payment mismatch'; end if;
  if a.payment_id is not null and a.payment_id is distinct from payment_key and outcome='paid'
    then raise exception 'Payment mismatch'; end if;
  insert into private.payment_events(event_id,checkout_id,outcome)
    values(event_key,a.id,outcome) on conflict do nothing;
  if not found then
    if not exists(select from private.payment_events e where e.event_id=event_key and e.checkout_id=a.id
      and e.outcome=payment_event.outcome) then raise exception 'Event mismatch'; end if;
    return a.state;
  end if;
  if a.state in ('paid','refund_pending','refunded') then return a.state; end if;
  if outcome='paid' and a.state='open' and r.status='awaiting_payment' and r.deadline>clock_timestamp() then
    update private.session_requests set status='confirmed' where id=booking;
    update private.checkouts set state='paid',confirmed_at=clock_timestamp(),payment_id=payment_key where id=a.id;
    return 'paid';
  end if;
  update private.session_requests set status='expired' where id=booking and status='awaiting_payment';
  if outcome='paid' then
    update private.checkouts set state='refund_pending',payment_id=payment_key where id=a.id;
    return 'refund_pending';
  end if;
  update private.checkouts set state=outcome where id=a.id and state='open';
  return outcome;
end $$;

create function public.record_refund(payment_key text, refund_key text, complete boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.checkouts set refund_id=refund_key,
    state=case when complete then 'refunded' else state end
    where payment_id=payment_key and state in ('refund_pending','refunded')
      and (refund_id is null or refund_id=refund_key);
  if not found then raise exception 'Unknown refund'; end if;
end $$;

create function public.my_payments()
returns table(booking uuid, provider text, payment_status text, snapshot jsonb)
language sql stable security definer set search_path = '' as $$
  select a.request_id,a.provider,
    case when a.state='open' and r.deadline<=now() then 'expired' else a.state end,a.quote
  from private.checkouts a join private.session_requests r on r.id=a.request_id
  where r.player_id=auth.uid() order by a.created_at desc
$$;

revoke all on function public.checkout_order(uuid,uuid,text,jsonb),public.bind_checkout(uuid,text),
  public.payment_event(text,text,text,uuid,text,integer,text,text),public.record_refund(text,text,boolean),
  public.my_payments() from public,anon,authenticated;
grant execute on function public.checkout_order(uuid,uuid,text,jsonb),public.bind_checkout(uuid,text),
  public.payment_event(text,text,text,uuid,text,integer,text,text),public.record_refund(text,text,boolean)
  to service_role;
grant execute on function public.my_payments() to authenticated;
