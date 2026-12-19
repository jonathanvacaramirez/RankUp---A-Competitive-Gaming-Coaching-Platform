import { checkApplication } from "./check-application.mjs";
import { checkSchedule } from "./check-schedule.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const env = execFileSync(
  "node_modules/.bin/supabase",
  ["status", "-o", "env"],
  { encoding: "utf8" },
);
const key = env.match(/^PUBLISHABLE_KEY="?([^"\n]+)/m)?.[1];
assert.ok(key, "Missing local publishable key");
const client = () =>
  createClient("http://127.0.0.1:54321", key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const sql = (input) =>
  execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "supabase_db_gaming_coaching_app",
      "psql",
      "-U",
      "postgres",
      "-XqAt",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input, encoding: "utf8" },
  ).trim();
const staffEmail = `staff-${randomUUID()}@example.com`;
const email = `test-${randomUUID()}@example.com`;
const password = randomUUID();
const coach = randomUUID();
const otherCoach = randomUUID();
const api = client();
async function account(role, id, coach_id = null) {
  const { data, error } = await api.from("my_account").select();
  assert.ifError(error);
  assert.deepEqual(data, [{ role, user_id: id, coach_id }]);
}
try {
  assert.ok((await api.from("my_account").select()).error);
  const signup = await api.auth.signUp({
    email,
    password,
    options: { data: { role: "staff" } },
  });
  assert.ifError(signup.error);
  const id = signup.data.user.id;
  assert.match(id, /^[0-9a-f-]{36}$/);
  await account("player", id);
  assert.ok(
    (await api.from("my_account").update({ role: "staff" }).eq("user_id", id))
      .error,
  );
  assert.equal(
    sql(
      "select has_table_privilege('authenticated','private.account_roles','insert,update,delete')",
    ),
    "f",
  );
  assert.ifError((await api.auth.signOut({ scope: "local" })).error);
  assert.equal((await api.auth.getSession()).data.session, null);
  assert.ifError(
    (await api.auth.signInWithPassword({ email, password })).error,
  );
  assert.ifError((await api.auth.refreshSession()).error);
  sql(`insert into private.coaches(id,name,zone) values ('${coach}','Test','UTC');
       insert into private.account_roles values ('${id}','coach','${coach}');`);
  await account("coach", id, coach);
  assert.equal(
    sql(`begin;
    set local role authenticated;
    set local request.jwt.claim.sub = '${randomUUID()}';
    select count(*) from private.account_roles;
    rollback;`),
    "0",
  );
  const staff = client();
  const registration = await staff.auth.signUp({ email: staffEmail, password });
  assert.ifError(registration.error);
  const reviewer = registration.data.user.id;
  await checkApplication({
    applicant: staff,
    other: api,
    guest: client(),
    sql,
  });
  const proposal = {
    previous_id: "",
    display_name: "New coach",
    time_zone: "UTC",
    selected_game: "Valorant",
    coach_rank: "Radiant",
    taught_levels: ["Gold"],
    goals: ["Aim training"],
    description: "Practice",
    region: "EU",
    price_minor: 2500,
  };
  const submit = (fields = {}) =>
    api.rpc("submit_listing", { ...proposal, ...fields });
  const queue = async (user) => {
    const { data, error } = await user
      .from("listing_review")
      .select()
      .eq("coach_id", coach);
    assert.ifError(error);
    return data;
  };
  const decide = (who, revision_id, approve = true, note = "") =>
    who.rpc("review_listing", { revision_id, approve, note });
  const live = async () => {
    const { data, error } = await client()
      .from("public_listings")
      .select()
      .eq("coach_id", coach)
      .maybeSingle();
    assert.ifError(error);
    return data;
  };
  assert.ok((await client().from("listing_review").select()).error);
  assert.ok((await staff.rpc("submit_listing", proposal)).error);
  assert.ok((await submit({ coach_rank: "SSL" })).error);
  const race = await Promise.all([submit(), submit()]);
  assert.equal(
    race.filter((r) => !r.error).length,
    1,
    race.map((r) => r.error?.message).join(","),
  );
  const first = race.find((r) => !r.error).data;
  assert.equal(await live(), null);
  assert.deepEqual(await queue(staff), []);
  sql(`insert into private.coaches(id,name,zone) values ('${otherCoach}','Other','UTC');
       insert into private.account_roles values ('${reviewer}','coach','${otherCoach}');`);
  assert.deepEqual(await queue(staff), []);
  assert.ok(
    (await staff.rpc("submit_listing", { ...proposal, previous_id: first }))
      .error,
  );
  sql(`delete from private.account_roles where user_id='${reviewer}';`);
  assert.ok((await decide(api, first)).error);
  assert.ok(
    (
      await api
        .from("listing_review")
        .update({ status: "approved" })
        .eq("id", first)
    ).error,
  );
  sql(
    `update private.account_roles set role='staff',coach_id=null where user_id='${id}';`,
  );
  assert.ok((await decide(api, first)).error);
  sql(`update private.account_roles set role='coach',coach_id='${coach}' where user_id='${id}';
    insert into private.account_roles(user_id,role) values ('${reviewer}','staff');`);
  assert.equal((await queue(staff))[0].id, first);
  assert.ok((await decide(staff, first, false)).error);
  assert.ifError((await decide(staff, first, false, "Add details")).error);
  assert.equal((await queue(api))[0].feedback, "Add details");
  assert.equal(await live(), null);
  const revised = await submit({
    previous_id: first,
    description: "Practice together",
  });
  assert.ifError(revised.error);
  const latest = await submit({ previous_id: revised.data });
  assert.ifError(latest.error);
  assert.ok((await decide(staff, revised.data)).error);
  assert.ifError((await decide(staff, latest.data)).error);
  assert.ok((await decide(staff, latest.data)).error);
  const published = await live();
  assert.equal(published.name, "New coach");
  const edit = await submit({
    previous_id: latest.data,
    display_name: "Updated coach",
    price_minor: 3000,
  });
  assert.ifError(edit.error);
  assert.deepEqual(await live(), published);
  assert.ifError((await decide(staff, edit.data)).error);
  const updated = await live();
  assert.equal(updated.id, published.id);
  assert.equal(updated.hourly_rate_minor, 3000);
  assert.equal(updated.name, "Updated coach");
  await checkSchedule({
    client,
    sql,
    otherCoach,
    reviewer,
    api,
    staff,
    live,
    listing: published.id,
  });
  assert.deepEqual(await queue(staff), []);
  console.log(
    "Concurrent submissions, privacy, feedback, stale decisions and publication passed.",
  );
  sql(
    `update private.account_roles set role='staff', coach_id=null where user_id='${id}';`,
  );
  await account("staff", id);
  sql(`delete from private.account_roles where user_id='${id}';`);
  await account("player", id);
  console.log("Auth, refresh, assignment isolation and revocation passed.");
} finally {
  sql(`delete from auth.users where email in ('${email}','${staffEmail}');
       delete from private.listings where coach_id='${coach}';
       delete from private.coaches where id in ('${coach}','${otherCoach}');`);
}
