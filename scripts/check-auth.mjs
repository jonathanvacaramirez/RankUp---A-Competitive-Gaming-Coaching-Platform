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
const email = `test-${randomUUID()}@example.com`;
const password = randomUUID();
const coach = randomUUID();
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
  sql(
    `update private.account_roles set role='staff', coach_id=null where user_id='${id}';`,
  );
  await account("staff", id);
  sql(`delete from private.account_roles where user_id='${id}';`);
  await account("player", id);
  console.log("Auth, refresh, assignment isolation and revocation passed.");
} finally {
  sql(`delete from auth.users where email='${email}';
       delete from private.coaches where id='${coach}';`);
}
