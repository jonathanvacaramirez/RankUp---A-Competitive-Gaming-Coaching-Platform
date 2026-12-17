import { z } from "zod";
import { games, regions, type Coach, type Game } from "./coaches";
import type { Tables } from "./database.types";

const text = z.string().trim().min(1);
const regionNames = new Map(
  regions.map((label) => {
    const [code, name] = label.trim().split(" - ");
    return [code, name];
  }),
);

const listing = z.object({
  id: z.int().positive(),
  coach_id: z.uuid(),
  display_order: z.int(),
  name: text,
  approach: text,
  is_demo: z.boolean(),
  portrait_url: z.url({ protocol: /^https$/ }).nullable(),
  game: text.refine((value): value is Game => Object.hasOwn(games, value)),
  rank: text,
  levels: z.array(text).nonempty(),
  specialties: z.array(text).nonempty(),
  zone: text.refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }),
  region_code: text,
  hourly_rate_minor: z.int().positive(),
  currency: z.literal("USD"),
  review: z
    .union([
      z.object({ count: z.literal(0), stars: z.literal(0) }),
      z.object({ count: z.int().positive(), stars: z.number().min(1).max(5) }),
    ])
    .nullable(),
  next_at: z.iso.datetime({ offset: true }).nullable(),
}) satisfies z.ZodType<Tables<"public_listings">>;

export function parseDirectory(data: unknown): Coach[] {
  const ids = new Set<number>();
  return z
    .array(listing)
    .parse(data)
    .map((row) => {
      const region = regionNames.get(row.region_code);
      const game = games[row.game];
      if (
        !region ||
        ids.has(row.id) ||
        !game.ranks.includes(row.rank) ||
        !row.levels.every((level) => game.ranks.includes(level)) ||
        !row.specialties.every((goal) => game.goals.includes(goal))
      ) {
        throw new Error("Invalid coach catalog data");
      }
      ids.add(row.id);
      return {
        id: row.id,
        name: row.name,
        approach: row.approach,
        game: row.game,
        rank: row.rank,
        levels: row.levels,
        specialties: row.specialties,
        region,
        zone: row.zone,
        review: row.review,
        hourlyRate: row.hourly_rate_minor / 100,
        next: row.next_at ? new Date(row.next_at) : null,
        demo: row.is_demo,
        portrait: row.portrait_url,
      };
    });
}

export class InvalidDirectory extends Error {}

export async function loadDirectory(signal: AbortSignal) {
  const base =
    import.meta.env.VITE_SUPABASE_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:54321" : undefined);
  if (!base) throw new Error("Missing VITE_SUPABASE_URL");
  const url = new URL(
    "/rest/v1/public_listings?order=display_order.asc,id.asc",
    base,
  );
  const headers = new Headers({ Prefer: "count=exact" });
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (key) headers.set("apikey", key);
  const response = await fetch(url, { signal, headers, cache: "no-store" });
  if (!response.ok) throw new Error("Directory request failed");
  const raw = await response.text();
  let rows: Coach[];
  try {
    rows = parseDirectory(JSON.parse(raw));
  } catch {
    throw new InvalidDirectory("Invalid coach data");
  }
  const total = response.headers.get("content-range")?.split("/")[1];
  if (!total || Number(total) !== rows.length)
    throw new InvalidDirectory("Incomplete directory");
  return rows;
}

// React runs this cleanup before starting the next attempt.
export function requestDirectory(
  onSuccess: (rows: Coach[]) => void,
  onFailure: (error: unknown) => void,
) {
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
  void loadDirectory(signal).then(
    (rows) => {
      if (!controller.signal.aborted) onSuccess(rows);
    },
    (error: unknown) => {
      if (!controller.signal.aborted) onFailure(error);
    },
  );
  return () => controller.abort();
}
