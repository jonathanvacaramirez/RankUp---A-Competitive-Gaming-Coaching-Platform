import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { createPaymentServer } from "../server/payments.mjs";

export async function checkCheckout({
  ok,
  player,
  staff,
  api,
  sql,
  listing,
  add,
  request,
  respond,
  times,
}) {
  const signingSecret = randomUUID();
  const stripe = new Stripe("sk_test_fixture");
  const sessions = new Map();
  let refundCalls = 0,
    lastKey;
  stripe.checkout.sessions.create = async (params, config) => {
    const key = config.idempotencyKey;
    const session = {
      id: "cs_test_" + key,
      url: "https://checkout.stripe.com/test/" + key,
      metadata: params.metadata,
      payment_intent: "pi_" + key,
      payment_status: "paid",
      amount_total: params.line_items[0].price_data.unit_amount,
      currency: "usd",
      livemode: false,
    };
    sessions.set(params.metadata.rankup_booking, session);
    return session;
  };
  stripe.refunds.create = async (params, config) => {
    assert.equal(params.amount, undefined);
    assert.equal(config.idempotencyKey, "refund-" + params.payment_intent);
    refundCalls++;
    if (refundCalls === 1) {
      lastKey = config.idempotencyKey;
      throw Error("temporary error");
    }
    assert.equal(config.idempotencyKey, lastKey);
    return { status: "succeeded", id: "re_" + randomUUID() };
  };
  const servers = [];
  async function start(gateway) {
    const server = createPaymentServer({
      stripe: gateway,
      signingSecret,
      origin: "http://localhost:5173",
    });
    servers.push(server);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return "http://127.0.0.1:" + server.address().port + "/api/payments/";
  }
  const history = async (who, id) =>
    (await ok(who.rpc("my_payments"))).find((row) => row.booking === id);
  const status = async (who, id) =>
    (await ok(who.rpc("my_requests"))).find((row) => row.request_id === id)
      ?.status;
  try {
    const sim = await start(null),
      test = await start(stripe);
    async function post(base, who, booking, action = "quote", agreed) {
      const token = (await who.auth.getSession()).data.session.access_token;
      const response = await fetch(base + "checkout", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ booking, action, agreed }),
      });
      return { status: response.status, ...(await response.json()) };
    }
    async function notify(
      session,
      eventId,
      valid = true,
      type = "checkout.session.completed",
    ) {
      const payload = JSON.stringify({
        id: eventId,
        type,
        livemode: false,
        data: { object: session },
      });
      const signature = stripe.webhooks.generateTestHeaderString({
        payload,
        secret: valid ? signingSecret : "invalid",
      });
      return (
        await fetch(test + "webhook", {
          method: "POST",
          headers: { "stripe-signature": signature },
          body: payload,
        })
      ).status;
    }
    const slot = await ok(add(180));
    const declined = await ok(request(player, slot));
    assert.equal((await post(sim, player, declined)).status, 409);
    await ok(respond(api, declined, false));
    assert.equal((await post(sim, player, declined)).status, 409);
    const book = async (who, s) => {
      const id = await ok(request(who, s));
      await ok(respond(api, id));
      return id;
    };
    const id = await book(player, slot);
    assert.equal((await post(sim, staff, id)).status, 409);
    const { quote } = await post(sim, player, id);
    assert.equal(quote.amount, 3000);
    assert.equal(quote.minutes, 60);
    assert.equal(
      (await post(sim, player, id, "pay", { ...quote, amount: 1 })).status,
      409,
    );
    sql(
      `update private.listings set hourly_rate_minor=3200 where id=${listing}`,
    );
    assert.equal((await post(sim, player, id, "pay", quote)).changed, true);
    const revised = (await post(sim, player, id)).quote;
    assert.equal(revised.amount, 3200);
    assert.equal(
      (await post(sim, player, id, "fail", revised)).state,
      "failed",
    );
    assert.ok((await times()).some((s) => s.slot_id === slot));
    const paid = await book(player, slot);
    const agreement = (await post(sim, player, paid)).quote;
    assert.equal(
      (await post(sim, player, paid, "pay", agreement)).state,
      "paid",
    );
    assert.equal(await status(player, paid), "confirmed");
    assert.equal(await history(staff, paid), undefined);
    assert.equal((await history(player, paid)).snapshot.amount, 3200);
    const attempt = async (booking) => {
      const q = (await post(test, player, booking)).quote;
      const first = await post(test, player, booking, "pay", q);
      assert.equal(first.status, 200);
      assert.equal(
        (await post(test, player, booking, "pay", q)).url,
        first.url,
      );
      return sessions.get(booking);
    };
    const valid = await book(player, await ok(add(240)));
    const session = await attempt(valid);
    const direct = await player.rpc("payment_event", {
      gateway: "stripe",
      event_key: randomUUID(),
      session_key: session.id,
      booking: valid,
      payment_key: session.payment_intent,
      amount_minor: session.amount_total,
      currency_code: "USD",
      outcome: "paid",
    });
    assert.equal(direct.error?.code, "42501");
    assert.equal(
      (await fetch(test + "checkout", { method: "POST" })).status,
      401,
    );
    const failedSlot = await ok(add(360));
    const failed = await book(player, failedSlot);
    const failedSession = await attempt(failed);
    stripe.checkout.sessions.list = async () => ({
      data: [{ ...failedSession, payment_status: "unpaid" }],
    });
    assert.equal(
      await notify(
        { id: failedSession.payment_intent, metadata: failedSession.metadata },
        randomUUID(),
        true,
        "payment_intent.payment_failed",
      ),
      200,
    );
    assert.equal((await history(player, failed)).payment_status, "failed");
    assert.ok((await times()).some((s) => s.slot_id === failedSlot));
    const event = randomUUID();
    assert.equal(await notify(session, event, false), 400);
    for (const changed of [
      { currency: "eur" },
      { amount_total: 1 },
      { id: "cs_wrong" },
      { metadata: { rankup_booking: paid } },
    ]) {
      assert.equal(await notify({ ...session, ...changed }, event), 502);
    }
    assert.equal(await status(player, valid), "awaiting_payment");
    assert.equal(await notify(session, event), 200);
    assert.equal(await notify(session, event), 200);
    assert.equal(await notify(session, randomUUID()), 200);
    assert.equal(await status(player, valid), "confirmed");
    assert.equal(
      sql(
        `select count(*) from private.payment_events where event_id='${event}'`,
      ),
      "1",
    );
    const lateSlot = await ok(add(300)),
      late = await book(player, lateSlot);
    const lateSession = await attempt(late);
    sql(
      `update private.session_requests set deadline=now()-interval '1 second' where id='${late}'`,
    );
    assert.equal((await post(test, player, late)).status, 409);
    const replacement = await book(staff, lateSlot);
    const lateEvent = randomUUID();
    assert.equal(await notify(lateSession, lateEvent), 502);
    assert.equal(
      (await history(player, late)).payment_status,
      "refund_pending",
    );
    assert.equal(await notify(lateSession, lateEvent), 200);
    assert.equal(await notify(lateSession, lateEvent), 200);
    assert.equal(refundCalls, 2);
    assert.equal((await history(player, late)).payment_status, "refunded");
    assert.equal(await status(staff, replacement), "awaiting_payment");
    assert.equal(await status(player, late), "expired");
    sql(
      `update private.listings set hourly_rate_minor=3000 where id=${listing}`,
    );
    console.log(
      "Checkout isolation, price changes, simulated payments, signed fixtures and refund retries passed.",
    );
  } finally {
    for (const server of servers) server.close();
  }
}
