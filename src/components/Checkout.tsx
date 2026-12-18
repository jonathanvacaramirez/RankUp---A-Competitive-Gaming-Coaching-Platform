import { useState } from "react";
import { z } from "zod";
import { supabase } from "../data/auth";

const quoteSchema = z.object({
  booking: z.uuid(),
  listing: z.number(),
  name: z.string(),
  game: z.string(),
  start: z.string(),
  minutes: z.number(),
  amount: z.number(),
  currency: z.literal("USD"),
  deadline: z.string(),
});
const reviewSchema = z.object({
  gateway: z.enum(["stripe", "simulator"]),
  quote: quoteSchema,
});
type Quote = z.infer<typeof quoteSchema>;

function money(q: Quote) {
  return q.currency + " " + (q.amount / 100).toFixed(2);
}

export function Receipt({
  snapshot,
  status,
  provider,
}: {
  snapshot: unknown;
  status: string;
  provider: string;
}) {
  const parsed = quoteSchema.safeParse(snapshot);
  if (!parsed.success) return null;
  const quote = parsed.data;
  const states: Record<string, string> = {
    paid: "Payment confirmed",
    failed: "Payment failed",
    refund_pending: "Full refund pending",
    refunded: "Fully refunded",
    expired: "Payment expired",
    open: "Payment pending",
  };
  return (
    <div className="receipt">
      <strong>
        {states[status]} · {money(quote)}
      </strong>
      <div>
        {quote.name} · {quote.game} · {quote.minutes} min
      </div>
      <small>
        {provider === "simulator" ? "Simulation" : "Stripe test mode"} · No real
        charge
      </small>
    </div>
  );
}

export function Checkout({
  booking,
  zone,
  refresh,
}: {
  booking: string;
  zone: string;
  refresh: () => void;
}) {
  const [review, setReview] = useState<z.infer<typeof reviewSchema>>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const q = review?.quote;
  async function act(action: "quote" | "pay" | "fail") {
    if (busy || !supabase) return;
    setBusy(true);
    setMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setMessage("Sign in again to check out.");
        return;
      }
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + data.session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          booking,
          agreed: action === "quote" ? undefined : q,
        }),
      });
      if (response.status === 409) {
        const result = await response.json();
        setReview(undefined);
        setMessage(
          result.changed
            ? "The listing changed. Review the new total before paying."
            : "Checkout is no longer available for this request.",
        );
        refresh();
        return;
      }
      if (!response.ok) throw Error();
      const result = await response.json();
      if (action === "quote") {
        setReview(reviewSchema.parse(result));
      } else if (result.url) {
        const url = new URL(result.url);
        if (url.origin !== "https://checkout.stripe.com") throw Error();
        location.assign(url.href);
      } else {
        setReview(undefined);
        refresh();
      }
    } catch {
      setMessage(
        "Checkout couldn’t connect. Refresh sessions to check the payment status before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="checkout">
      {q ? (
        <>
          <strong>
            {q.game} with {q.name}
          </strong>
          <div>
            {new Date(q.start).toLocaleString("en-US", {
              timeZone: zone,
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · {zone}
          </div>
          <div>
            {q.minutes} minutes · Total <strong>{money(q)}</strong>
          </div>
          <p>
            {review.gateway === "stripe"
              ? "Stripe test mode"
              : "Local simulation"}{" "}
            · No real charge
          </p>
          <button
            disabled={busy}
            className="primary"
            onClick={() => act("pay")}
          >
            {review.gateway === "stripe"
              ? "Continue to Stripe"
              : "Simulate payment"}{" "}
            · {money(q)}
          </button>
          {review.gateway === "simulator" && (
            <button disabled={busy} onClick={() => act("fail")}>
              Simulate failure and release time
            </button>
          )}
        </>
      ) : (
        <button disabled={busy} onClick={() => act("quote")}>
          {busy ? "Checking…" : "Review checkout"}
        </button>
      )}
      {message && <div role="alert">{message}</div>}
    </div>
  );
}
