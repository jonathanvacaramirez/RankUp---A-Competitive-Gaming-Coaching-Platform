import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const input = z
  .object({
    booking: z.uuid(),
    action: z.enum(["quote", "pay", "fail"]),
    agreed: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

function localAdmin() {
  const env = execFileSync(
    "node_modules/.bin/supabase",
    ["status", "-o", "env"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const key = env.match(/^SERVICE_ROLE_KEY="?([^"\n]+)/m)?.[1];
  if (!key) throw Error("Start local Supabase first");
  return createClient("http://127.0.0.1:54321", key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createPaymentServer({ stripe, signingSecret, origin }) {
  const admin = localAdmin();
  const gateway = stripe ? "stripe" : "simulator";
  async function rpc(name, params) {
    const { data, error } = await admin.rpc(name, params);
    if (error) throw Error(error.message);
    return data;
  }
  async function settle(event) {
    const state = await rpc("payment_event", { gateway, ...event });
    if (state !== "refund_pending" || event.outcome !== "paid") return state;
    const payment = event.payment_key;
    const refund = stripe
      ? await stripe.refunds.create(
          { payment_intent: payment, metadata: { rankup: "late" } },
          { idempotencyKey: "refund-" + payment },
        )
      : { id: "refund-" + payment, status: "succeeded" };
    if (!["pending", "succeeded"].includes(refund.status))
      throw Error("Refund requires attention");
    await rpc("record_refund", {
      payment_key: payment,
      refund_key: refund.id,
      complete: refund.status === "succeeded",
    });
    return refund.status === "succeeded" ? "refunded" : "refund_pending";
  }
  async function webhook(event) {
    if (event.livemode !== false) throw Error("Test events only");
    const obj = event.data.object;
    if (event.type === "refund.updated" && obj.metadata?.rankup === "late") {
      if (obj.status !== "succeeded") throw Error("Refund requires attention");
      await rpc("record_refund", {
        payment_key: obj.payment_intent,
        refund_key: obj.id,
        complete: true,
      });
      return;
    }
    if (!obj.metadata?.rankup_booking) return;
    let session = obj,
      outcome;
    switch (event.type) {
      case "checkout.session.completed":
        if (obj.payment_status !== "paid") return;
        outcome = "paid";
        break;
      case "checkout.session.expired":
        outcome = "expired";
        break;
      case "payment_intent.payment_failed": {
        const { data } = await stripe.checkout.sessions.list({
          payment_intent: obj.id,
          limit: 1,
        });
        session = data[0];
        if (!session || session.payment_intent !== obj.id)
          throw Error("Missing session");
        // A failure can arrive after a later successful card retry.
        if (session.payment_status === "paid") return;
        outcome = "failed";
        break;
      }
      default:
        return;
    }
    await settle({
      event_key: event.id,
      session_key: session.id,
      booking: session.metadata.rankup_booking,
      payment_key: session.payment_intent ?? "",
      amount_minor: session.amount_total,
      currency_code: session.currency.toUpperCase(),
      outcome,
    });
  }
  return createServer(async (req, res) => {
    function send(status, body = {}) {
      res.writeHead(status, {
        "content-type": "application/json",
        "cache-control": "no-store",
      });
      res.end(JSON.stringify(body));
    }
    try {
      if (req.method !== "POST") return send(405);
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 262144) return send(413);
        chunks.push(chunk);
      }
      const raw = Buffer.concat(chunks);
      if (req.url === "/api/payments/webhook" && stripe) {
        let event;
        try {
          event = stripe.webhooks.constructEvent(
            raw,
            req.headers["stripe-signature"],
            signingSecret,
          );
        } catch {
          return send(400);
        }
        await webhook(event);
        return send(200);
      }
      if (req.url !== "/api/payments/checkout") return send(404);
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      if (!token) return send(401);
      const {
        data: { user },
        error,
      } = await admin.auth.getUser(token);
      if (error || !user) return send(401);
      const parsed = input.safeParse(JSON.parse(raw.toString()));
      if (!parsed.success) return send(400);
      const { action, agreed, booking } = parsed.data;
      if ((action !== "quote" && !agreed) || (stripe && action === "fail"))
        return send(400);
      const { quote, attempt } = await rpc("checkout_order", {
        player: user.id,
        booking,
        gateway,
        agreed: action === "quote" ? null : agreed,
      });
      if (action === "quote") return send(200, { quote, gateway });
      if (!stripe) {
        const session_key = "sim-" + attempt;
        await rpc("bind_checkout", { attempt, session_key });
        const state = await settle({
          event_key: "event-" + attempt,
          session_key,
          booking,
          payment_key: "payment-" + attempt,
          amount_minor: quote.amount,
          currency_code: quote.currency,
          outcome: action === "fail" ? "failed" : "paid",
        });
        return send(200, { state });
      }
      const metadata = { rankup_booking: booking };
      const session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          adaptive_pricing: { enabled: false },
          payment_method_types: ["card"],
          metadata,
          payment_intent_data: { metadata },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: quote.currency.toLowerCase(),
                unit_amount: quote.amount,
                product_data: {
                  name: quote.game + " with " + quote.name,
                  description:
                    quote.minutes +
                    " min · " +
                    quote.start +
                    " · Hold ends " +
                    quote.deadline,
                },
              },
            },
          ],
          success_url: origin + "/?checkout=return",
          cancel_url: origin + "/?checkout=cancel",
        },
        { idempotencyKey: attempt },
      );
      if (session.livemode || !session.url) throw Error("Invalid test session");
      await rpc("bind_checkout", { attempt, session_key: session.id });
      send(200, { url: session.url });
    } catch (err) {
      if (err instanceof SyntaxError) return send(400);
      if (err.message === "Quote changed") return send(409, { changed: true });
      if (err.message === "Unavailable" && req.url === "/api/payments/checkout")
        return send(409);
      send(502);
    }
  });
}
