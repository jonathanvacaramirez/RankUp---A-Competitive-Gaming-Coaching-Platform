import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../data/auth";

import { CoachApplication } from "./CoachApplication";
import { Schedule } from "./Schedule";
import { ListingReview } from "./ListingReview";

const AccountSwitcher =
  import.meta.env.DEV && import.meta.env.VITE_TEST_ACCOUNTS === true
    ? lazy(() => import("../dev/AccountSwitcher"))
    : null;

export function Account({
  onPublish,
  zone,
}: {
  onPublish: () => void;
  zone: string;
}) {
  const [coachId, setCoachId] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [role, setRole] = useState("");
  const [roleOwner, setRoleOwner] = useState<string>();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const url = new URL(location.href);
    const result = url.searchParams.get("checkout");
    if (result !== "return" && result !== "cancel") return;
    url.searchParams.delete("checkout");
    history.replaceState(history.state, "", url);
    setOpen(true);
    dialog.current?.showModal();
    setMessage(
      result === "cancel"
        ? "Checkout closed. You can retry before the hold expires."
        : "Check your session requests for payment confirmation.",
    );
  }, [userId]);
  useEffect(() => {
    if (!supabase || !userId || !open) return;
    const controller = new AbortController();
    setRole("Checking access…");
    void supabase
      .from("my_account")
      .select("role,coach_id")
      .eq("user_id", userId)
      .abortSignal(controller.signal)
      .single()
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setRoleOwner(userId);
        setCoachId(data?.coach_id ?? null);
        setRole(data?.role ?? "Access unavailable. Reopen to retry.");
      });
    return () => controller.abort();
  }, [userId, open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const credentials = {
      email: String(fields.get("email")).trim(),
      password: String(fields.get("password")),
    };
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = register
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (error) {
        setMessage(
          register
            ? "Couldn’t create an account. Check your details or try signing in."
            : "Couldn’t sign in. Check your email and password and try again.",
        );
      } else {
        form.reset();
        if (data.session) dialog.current?.close();
        else {
          setRegister(false);
          setMessage("Check your email to confirm your account, then sign in.");
        }
      }
    } catch {
      setMessage("Connection failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      dialog.current?.close();
    } catch {
      setMessage("Couldn’t sign out. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = user ? "Account" : register ? "Create account" : "Sign in";
  return (
    <>
      <button
        className="accountTrigger"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {user ? "Account" : "Sign in"}
      </button>
      <dialog
        className="account"
        ref={dialog}
        aria-labelledby="account-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onClose={() => {
          setOpen(false);
          setMessage("");
          setRegister(false);
          setRole("");
        }}
      >
        <button
          className="close"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          Close
        </button>
        <h2 id="account-title">{title}</h2>
        {AccountSwitcher && open && (
          <Suspense fallback={<p>Loading test accounts…</p>}>
            <AccountSwitcher email={user?.email} busy={busy} onBusy={setBusy} />
          </Suspense>
        )}
        {!supabase ? (
          <p>Account access isn’t configured. You can still browse coaches.</p>
        ) : user ? (
          <>
            <p>{user.email}</p>
            <p className="accountRole">
              {roleOwner === user.id ? role : "Checking access…"}
            </p>
            {open && roleOwner === user.id && role === "player" && (
              <CoachApplication key={user.id} setBusy={setBusy} />
            )}
            {open && (
              <Schedule
                key={`schedule-${user.id}`}
                coach={roleOwner === user.id && role === "coach"}
                zone={zone}
                changed={onPublish}
              />
            )}
            {open &&
              roleOwner === user.id &&
              (role === "coach" || role === "staff") && (
                <ListingReview
                  key={`listing-${user.id}`}
                  role={role}
                  coachId={coachId}
                  onPublish={onPublish}
                />
              )}
            <button className="primary" disabled={busy} onClick={signOut}>
              Sign out
            </button>
          </>
        ) : (
          open && (
            <form onSubmit={submit}>
              <label>
                Email
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                />
              </label>
              <label>
                Password
                <input
                  required
                  name="password"
                  type="password"
                  minLength={register ? 8 : 1}
                  autoComplete={register ? "new-password" : "current-password"}
                />
              </label>
              {register && <small>Use at least 8 characters.</small>}
              <button className="primary" disabled={busy}>
                {busy ? "Please wait…" : title}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMessage("");
                  setRegister(!register);
                }}
              >
                {register ? "Already registered? Sign in" : "Create account"}
              </button>
            </form>
          )
        )}
        {message && <p role="status">{message}</p>}
      </dialog>
    </>
  );
}
