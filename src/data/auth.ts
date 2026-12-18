import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const url =
  import.meta.env.VITE_SUPABASE_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:54321" : undefined);
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase =
  url && key
    ? createClient<Database>(url, key, { auth: { detectSessionInUrl: false } })
    : null;
