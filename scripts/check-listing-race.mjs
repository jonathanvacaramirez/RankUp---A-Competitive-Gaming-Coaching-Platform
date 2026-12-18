import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";

const args = [
  "exec",
  "-i",
  "supabase_db_gaming_coaching_app",
  "psql",
  "-XqAt",
  "-U",
  "postgres",
  "-v",
  "ON_ERROR_STOP=1",
];
const sql = (input) =>
  execFileSync("docker", args, { input, encoding: "utf8" }).trim();
const coach = randomUUID();
const insert = (game) => `
  insert into private.listings
    (coach_id, game, rank, levels, specialties, approach, region_code, hourly_rate_minor)
  values ('${coach}', '${game}', 'Gold', '{Gold}', '{Practice}', 'Test', 'NA', 100);
`;

sql(
  `insert into private.coaches (id, name, zone) values ('${coach}', 'Race test', 'UTC');`,
);
try {
  const first = spawn("docker", args, { stdio: ["pipe", "pipe", "inherit"] });
  const closed = once(first, "close");
  const lines = createInterface({ input: first.stdout });
  first.stdin.end(`
    begin;
    set local statement_timeout = '10s';
    ${insert("Valorant")}
    select 'ready';
    -- Commit only once the competing transaction is actually waiting on us.
    do $$
    begin
      while not exists (
        select from pg_stat_activity
        where application_name = '${coach}' and pg_backend_pid() = any(pg_blocking_pids(pid))
      ) loop
        perform pg_stat_clear_snapshot();
        perform pg_sleep(0.02);
      end loop;
    end $$;
    commit;
  `);
  for await (const line of lines) {
    assert.equal(line, "ready");
    sql(`
      set application_name = '${coach}';
      set statement_timeout = '15s';
      do $$
      declare violated text;
      begin
        ${insert("Rocket League")}
        raise exception 'Competing listing succeeded';
      exception when unique_violation then
        get stacked diagnostics violated = constraint_name;
        if violated <> 'listings_coach_id_key' then raise; end if;
      end $$;
    `);
  }
  assert.equal((await closed)[0], 0);
  assert.equal(
    sql(`select game from private.listings where coach_id = '${coach}';`),
    "Valorant",
  );
} finally {
  sql(`begin;
    delete from private.listings where coach_id = '${coach}';
    delete from private.coaches where id = '${coach}';
    commit;`);
}
console.log("Concurrent listing denied and race fixtures removed.");
