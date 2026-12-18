import { useState } from "react";
import { supabase } from "../data/auth";
import { accounts } from "./accounts";
import "./accounts.css";

export default function AccountSwitcher({
  email,
  busy,
  onBusy,
}: {
  email: string | undefined;
  busy: boolean;
  onBusy: (value: boolean) => void;
}) {
  const [error, setError] = useState("");
  async function switchTo(name: string) {
    if (!supabase || busy) return;
    setError("");
    onBusy(true);
    try {
      const response = await fetch("/__test-account/" + name, {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) throw Error();
      const { token } = await response.json();
      const { error } = await supabase.auth.verifyOtp({
        token_hash: token,
        type: "magiclink",
      });
      if (error) throw error;
    } catch {
      setError(
        "Couldn’t switch accounts. Check the local test server and try again.",
      );
    } finally {
      onBusy(false);
    }
  }
  return (
    <fieldset className="testAccounts" disabled={busy}>
      <legend>Local test accounts</legend>
      <div>
        {Object.entries(accounts).map(([name, label]) => (
          <button
            type="button"
            key={name}
            aria-pressed={email === name + "@example.com"}
            disabled={email === name + "@example.com"}
            onClick={() => switchTo(name)}
          >
            {label}
          </button>
        ))}
      </div>
      <small>Switching accounts discards unsaved edits.</small>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
