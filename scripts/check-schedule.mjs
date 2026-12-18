import { checkCheckout } from "./check-checkout.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function checkSchedule({
  client,
  sql,
  otherCoach,
  reviewer,
  api,
  staff,
  live,
  listing,
}) {
  const player = client(),
    guest = client();
  const email = `player-${randomUUID()}@example.com`;
  const ok = async (result) => {
    const { data, error } = await result;
    assert.ifError(error);
    return data;
  };
  const denied = async (result) => assert.ok((await result).error);
  const times = () =>
    ok(
      guest
        .rpc("available_sessions")
        .eq("listing_id", listing)
        .order("starts_at"),
    );
  const request = (who, slot) => who.rpc("request_session", { slot });
  const respond = (who, id, accept = true) =>
    who.rpc("respond_session", { request: id, accept });
  const mine = (who) => ok(who.rpc("my_requests"));
  const remove = (slot) => api.rpc("withdraw_session", { slot });
  const start = Date.now() + 72 * 3600000;
  const add = (minutes) =>
    api.rpc("add_session", {
      start_time: new Date(start + minutes * 60000).toISOString(),
    });
  try {
    await ok(player.auth.signUp({ email, password: randomUUID() }));
    await denied(add(-5000));
    await denied(
      player.rpc("add_session", { start_time: new Date(start).toISOString() }),
    );
    const a = await ok(add(0)),
      b = await ok(add(30)),
      c = await ok(add(60));
    await denied(add(0));
    assert.equal(Date.parse((await live()).next_at), start);
    assert.deepEqual(
      (await times()).map((s) => s.slot_id),
      [a, b, c],
    );
    await denied(request(guest, a));
    await denied(request(api, a));
    const near = await ok(add(-4310));
    const soon = await ok(request(player, near));
    const checkCap = async () => {
      const row = (await mine(player)).find((r) => r.request_id === soon);
      assert.equal(Date.parse(row.deadline), Date.parse(row.starts_at));
      assert.equal(
        Date.parse(row.ends_at) - Date.parse(row.starts_at),
        3600000,
      );
    };
    await checkCap();
    await ok(respond(api, soon));
    await checkCap();
    sql(
      `update private.session_requests set deadline=now()-interval '1 second' where id='${soon}';`,
    );
    await ok(remove(near));
    const first = await ok(request(player, a));
    await denied(request(player, a));
    assert.deepEqual(await mine(staff), []);
    await denied(respond(staff, first));
    sql(`update private.account_roles set role='coach',coach_id='${otherCoach}' where user_id='${reviewer}';
      insert into private.listings(coach_id,published,game,rank,levels,specialties,approach,region_code,hourly_rate_minor)
      values ('${otherCoach}',true,'Valorant','Gold','{Gold}','{Aim training}','Practice','NA',2500);`);
    await denied(respond(staff, first));
    await denied(staff.rpc("withdraw_session", { slot: a }));
    assert.deepEqual(await mine(staff), []);
    sql(
      `update private.account_roles set role='staff',coach_id=null where user_id='${reviewer}';`,
    );
    const second = await ok(request(staff, a));
    const overlap = await ok(request(player, b));
    const adjacent = await ok(request(staff, c));
    assert.equal((await times()).length, 3);
    const pending = (await mine(player)).find((r) => r.request_id === first);
    assert.ok(
      Math.abs(Date.parse(pending.deadline) - Date.now() - 86400000) < 60000,
    );
    const race = await Promise.all([respond(api, first), respond(api, second)]);
    assert.equal(
      race.filter((r) => !r.error).length,
      1,
      JSON.stringify(race.map((r) => r.error?.message)),
    );
    const held = (await mine(api)).find((r) => r.status === "awaiting_payment");
    assert.ok(
      Math.abs(Date.parse(held.deadline) - Date.now() - 900000) < 60000,
    );
    await denied(respond(api, overlap));
    await denied(request(player, b));
    await denied(remove(a));
    assert.deepEqual(
      (await times()).map((s) => s.slot_id),
      [c],
    );
    await ok(respond(api, adjacent));
    assert.equal((await live()).next_at, null);
    sql(
      `update private.session_requests set deadline=now()-interval '1 second' where id='${held.request_id}';`,
    );
    assert.equal(
      (await mine(api)).find((r) => r.request_id === held.request_id).status,
      "expired",
    );
    assert.deepEqual(
      (await times()).map((s) => s.slot_id),
      [a],
    );
    const again = await ok(request(player, a));
    await ok(respond(api, again, false));
    await denied(respond(api, again));
    const timeout = await ok(request(staff, a));
    sql(
      `update private.session_requests set deadline=now()-interval '1 second' where id='${timeout}';`,
    );
    await denied(respond(api, timeout));
    const final = await ok(request(player, a));
    await ok(remove(a));
    await denied(respond(api, final));
    await denied(request(staff, a));
    assert.equal((await live()).next_at, null);
    assert.equal(
      (await mine(player)).find((r) => r.request_id === final).status,
      "declined",
    );
    await checkCheckout({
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
    });
    console.log(
      "Session privacy, competing holds, adjacency, withdrawal and expiry passed.",
    );
  } finally {
    sql(`delete from private.listings where coach_id='${otherCoach}';
    delete from auth.users where email='${email}';`);
  }
}
