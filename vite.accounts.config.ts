import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { defineConfig, mergeConfig } from "vite";
import base from "./vite.config.ts";
import { accounts } from "./src/dev/accounts.ts";

const local = "http://127.0.0.1:54321";
const origin = "http://127.0.0.1:5174";
const legend = "00000000-0000-4000-8000-000000000001";
function sql(input: string) {
  return execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "supabase_db_gaming_coaching_app",
      "psql",
      "-XqAt",
      "-U",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input, encoding: "utf8" },
  ).trim();
}
async function provision() {
  const env = execFileSync(
    "node_modules/.bin/supabase",
    ["status", "-o", "env"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const key = env.match(/^SERVICE_ROLE_KEY="?([^"\n]+)/m)?.[1];
  if (!key) throw Error("Start local Supabase first.");
  const { admin } = createClient(local, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth;
  const ids = new Map<string, string>();
  if (
    sql(
      `select count(*) from private.coaches where id='${legend}' and is_demo`,
    ) !== "1"
  )
    throw Error("Seed the local Legend demo profile first.");
  for (const name of Object.keys(accounts)) {
    const email = name + "@example.com";
    let id = sql(
      `select case when raw_app_meta_data->>'rankup_fixture'='${name}' then id::text else 'conflict' end from auth.users where lower(email)='${email}'`,
    );
    if (id === "conflict")
      throw Error(
        "An existing account already uses " + email + ". No access granted.",
      );
    if (!id) {
      const { data, error } = await admin.createUser({
        email,
        password: randomUUID(),
        email_confirm: true,
        app_metadata: { rankup_fixture: name },
      });
      if (error) throw Error("Could not create " + email);
      id = data.user.id;
    }
    if (!/^[0-9a-f-]{36}$/.test(id)) throw Error("Unexpected fixture ID");
    ids.set(name, id);
  }
  sql(`begin;
 insert into private.account_roles(user_id,role,coach_id) values
 ('${ids.get("coach")}','coach','${legend}'), ('${ids.get("staff")}','staff',null)
 on conflict (user_id) do nothing;
 do $$ begin
 if not exists(select from private.account_roles where user_id='${ids.get("coach")}' and coach_id='${legend}' and role='coach')
 or not exists(select from private.account_roles where user_id='${ids.get("staff")}' and role='staff')
 then raise exception 'Conflicting fixture assignment'; end if;
 end $$;
 commit;`);
  return async (name: string) => {
    const id = ids.get(name);
    if (!id) return null;
    const email = name + "@example.com";
    const { data: user } = await admin.getUserById(id);
    if (
      user.user?.email !== email ||
      user.user.app_metadata.rankup_fixture !== name
    )
      return null;
    const { data, error } = await admin.generateLink({
      type: "magiclink",
      email,
    });
    if (error || data.user.id !== id) return null;
    return data.properties.hashed_token;
  };
}

export default defineConfig(
  mergeConfig(base, {
    cacheDir: "node_modules/.vite-accounts",
    server: { host: "127.0.0.1", port: 5174, strictPort: true, cors: false },
    define: { "import.meta.env.VITE_TEST_ACCOUNTS": true },
    plugins: [
      {
        name: "rankup-local-accounts",
        apply: "serve",
        async configureServer(server: import("vite").ViteDevServer) {
          const env = server.config.env;
          if (
            (env.VITE_SUPABASE_URL || local) !== local ||
            !env.VITE_SUPABASE_PUBLISHABLE_KEY
          )
            throw Error(
              "Configure local Supabase in .env.development.local first.",
            );
          const tokenFor = await provision();
          server.middlewares.use("/__test-account", async (req, res) => {
            res.setHeader("Cache-Control", "no-store");
            if (
              req.method !== "POST" ||
              req.headers.origin !== origin ||
              req.headers.host !== "127.0.0.1:5174" ||
              req.socket.remoteAddress !== "127.0.0.1"
            ) {
              res.writeHead(403).end();
              return;
            }
            try {
              const token = await tokenFor(req.url?.slice(1) ?? "");
              if (!token) {
                res.writeHead(404).end();
                return;
              }
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ token }));
            } catch {
              res.writeHead(503).end();
            }
          });
        },
      },
    ],
  }),
);
