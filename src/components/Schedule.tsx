import { Checkout, Receipt } from "./Checkout";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../data/auth";
import type { Database } from "../data/database.types";

type API = Database["public"]["Functions"];
const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
function format(value: string, zone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function AvailableSessions({
  listing,
  zone,
}: {
  listing: number;
  zone: string;
}) {
  const [slots, setSlots] = useState<API["available_sessions"]["Returns"]>();
  const [loadError, setLoadError] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_, session) =>
      setSignedIn(!!session),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabase) return;
    const controller = new AbortController();
    void supabase
      .rpc("available_sessions")
      .eq("listing_id", listing)
      .order("starts_at")
      .abortSignal(controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setLoadError(!data);
        setSlots(data ?? undefined);
      });
    const timer = setInterval(() => retry((v) => v + 1), 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [listing, attempt]);
  async function request(slot: string) {
    if (!supabase || busy) return;
    setBusy(true);
    const { error } = await supabase.rpc("request_session", { slot });
    setBusy(false);
    if (!error) setSent((current) => [...current, slot]);
    setMessage(
      error
        ? "Couldn’t request this time. Check your requests in Account or choose another time."
        : "Request sent. Check Account for the coach’s decision and payment deadline.",
    );
    retry((v) => v + 1);
  }
  if (!supabase) return <p role="alert">Session access isn’t configured.</p>;
  return (
    <section className="schedule">
      <p>60 minutes · {zone.replaceAll("_", " ")}</p>
      {loadError ? (
        <div role="alert">
          Couldn’t load session times.
          <button
            onClick={() => {
              setLoadError(false);
              retry((v) => v + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : !slots ? (
        <p role="status">Loading session times…</p>
      ) : !slots.length ? (
        <p>No upcoming sessions. Check back later.</p>
      ) : (
        <>
          {!signedIn && <p>Sign in to request a time.</p>}
          {slots.map((s) => (
            <div className="sessionRow" key={s.slot_id}>
              <time dateTime={s.starts_at}>{format(s.starts_at, zone)}</time>
              {signedIn && (
                <button
                  disabled={busy || sent.includes(s.slot_id)}
                  aria-label={`${sent.includes(s.slot_id) ? "Requested" : "Request"} ${format(s.starts_at, zone)}`}
                  onClick={() => request(s.slot_id)}
                >
                  {sent.includes(s.slot_id) ? "Requested" : "Request"}
                </button>
              )}
            </div>
          ))}
        </>
      )}
      <div role="status">{message}</div>
    </section>
  );
}

export function Schedule({
  coach,
  zone,
  changed,
}: {
  coach: boolean;
  zone: string;
  changed: () => void;
}) {
  const [payments, setPayments] = useState<API["my_payments"]["Returns"]>([]);
  const [requests, setRequests] = useState<API["my_requests"]["Returns"]>([]);
  const [slots, setSlots] = useState<API["my_schedule"]["Returns"]>([]);
  const [attempt, reload] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    const c = new AbortController();
    const upcoming = coach
      ? supabase.rpc("my_schedule").order("starts_at").abortSignal(c.signal)
      : null;
    void Promise.all([
      supabase.rpc("my_requests").order("starts_at").abortSignal(c.signal),
      upcoming,
      supabase.rpc("my_payments").abortSignal(c.signal),
    ]).then(([r, s, history]) => {
      if (c.signal.aborted) return;
      setFailed(!!(r.error || s?.error || history.error));
      setPayments(history.data ?? []);
      setRequests(r.data ?? []);
      setSlots(s?.data ?? []);
    });
    const timer = setInterval(() => reload((n) => n + 1), 30000);
    return () => {
      c.abort();
      clearInterval(timer);
    };
  }, [coach, attempt]);
  async function update(
    action: PromiseLike<{ error: unknown }>,
    success: string,
  ) {
    if (busy) return;
    setBusy(true);
    const { error } = await action;
    setBusy(false);
    setMessage(
      error
        ? "Couldn’t update. Check your published listing and the latest schedule."
        : success,
    );
    reload((n) => n + 1);
    if (!error) changed();
  }
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = String(new FormData(e.currentTarget).get("start"));
    const time = new Date(input);
    if (
      !Number.isFinite(+time) ||
      +time <= Date.now() ||
      time.getHours() !== Number(input.slice(11, 13)) ||
      time.getMinutes() !== Number(input.slice(14, 16)) ||
      time.getDate() !== Number(input.slice(8, 10))
    ) {
      setMessage("Choose a valid future local time.");
      return;
    }
    void update(
      supabase!.rpc("add_session", { start_time: time.toISOString() }),
      "Time added.",
    );
  }
  return (
    <section className="schedule">
      <div className="sessionRow">
        <h3>Session requests</h3>
        <button onClick={() => reload((n) => n + 1)}>Refresh sessions</button>
      </div>
      <p>Times in {zone.replaceAll("_", " ")}</p>
      {failed ? (
        <p role="alert">Couldn’t load sessions. Refresh to try again.</p>
      ) : (
        !requests.length && <p>No requests yet.</p>
      )}
      {requests.map((r) => (
        <div className="request" key={r.request_id}>
          <strong>
            {r.as_coach ? "Incoming request" : r.coach_name} ·{" "}
            {r.request_id.slice(0, 8)}
          </strong>
          <div>{format(r.starts_at, zone)} · 60 min</div>
          <div>
            {r.status === "pending"
              ? "Response due " + format(r.deadline, zone)
              : r.status === "awaiting_payment"
                ? "Awaiting payment until " + format(r.deadline, zone)
                : r.status}
          </div>
          {!r.as_coach &&
            payments
              .filter((p) => p.booking === r.request_id)
              .map((p) => (
                <Receipt
                  key={p.booking}
                  snapshot={p.snapshot}
                  status={p.payment_status}
                  provider={p.provider}
                />
              ))}
          {!r.as_coach && r.status === "awaiting_payment" && (
            <Checkout
              booking={r.request_id}
              zone={zone}
              refresh={() => {
                reload((n) => n + 1);
                changed();
              }}
            />
          )}
          {r.as_coach && r.status === "pending" && (
            <div className="sessionRow">
              {[true, false].map((accept) => (
                <button
                  key={String(accept)}
                  disabled={busy}
                  onClick={() =>
                    update(
                      supabase!.rpc("respond_session", {
                        request: r.request_id,
                        accept,
                      }),
                      accept
                        ? "Accepted. Overlapping requests were declined."
                        : "Request declined.",
                    )
                  }
                >
                  {accept ? "Accept" : "Decline"}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      {coach && (
        <>
          <h3>Manage availability</h3>
          <p>
            Publish a listing first. Removing a time declines its pending
            requests. Accepting a request declines overlapping requests.
          </p>
          <form onSubmit={add}>
            <label>
              Start in {local.replaceAll("_", " ")}
              <input name="start" type="datetime-local" required />
            </label>
            <button className="primary" disabled={busy}>
              Add 60-minute session
            </button>
          </form>
          {slots.map((s) => (
            <div key={s.slot_id} className="sessionRow">
              {format(s.starts_at, zone)}
              {!requests.some(
                (r) =>
                  r.as_coach &&
                  r.starts_at === s.starts_at &&
                  ["awaiting_payment", "confirmed"].includes(r.status),
              ) && (
                <button
                  disabled={busy}
                  onClick={() =>
                    update(
                      supabase!.rpc("withdraw_session", { slot: s.slot_id }),
                      "Time removed.",
                    )
                  }
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </>
      )}
      <div role="status">{message}</div>
    </section>
  );
}
