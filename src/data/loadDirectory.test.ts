import { vi, expect, test } from "vitest";
import {
  requestDirectory,
  parseDirectory,
  loadDirectory,
} from "./loadDirectory";
import { coaches } from "./directory";
import { matches, regions, type Coach } from "./coaches";

const row = {
  id: 1,
  coach_id: "00000000-0000-4000-8000-000000000001",
  name: "Legend",
  display_order: 0,
  game: "Valorant",
  region_code: "NA",
  zone: "America/New_York",
  hourly_rate_minor: 2500,
  currency: "USD",
  levels: ["Gold"],
  specialties: ["Aim training"],
  rank: "Radiant",
  review: null,
  next_at: "2026-12-15T20:00:00+00:00",
  approach: "Review a match",
  portrait_url: null,
  is_demo: true,
};
test("converts timestamps and cents while preserving unknown and empty reviews", () => {
  expect(parseDirectory([row])[0]).toMatchObject({
    hourlyRate: 25,
    next: new Date("2026-12-15T20:00Z"),
    review: null,
  });
  expect(
    parseDirectory([
      { ...row, next_at: null, review: { stars: 0, count: 0 } },
    ])[0],
  ).toMatchObject({ next: null, review: { count: 0 } });
  expect(parseDirectory([])).toEqual([]);
});
test("rejects invalid or ambiguous listings", () => {
  for (const invalid of [
    { next_at: "tomorrow" },
    { zone: "unknown" },
    { levels: ["SSL"] },
    { game: "unknown" },
    { currency: "EUR" },
    { hourly_rate_minor: "25" },
  ]) {
    expect(() => parseDirectory([{ ...row, ...invalid }])).toThrow();
  }
  expect(() => parseDirectory([row, row])).toThrow();
});
// Approved demo edits survive reseeding. Use the last approved revision as
// independent evidence for editable fields, even if a newer edit is pending.
async function expectedDirectory() {
  const { execFileSync } = await import("node:child_process");
  const output = execFileSync(
    "docker",
    [
      "exec",
      "supabase_db_gaming_coaching_app",
      "psql",
      "-XqAt",
      "-U",
      "postgres",
      "-c",
      `
  select coalesce(json_agg(changes),'[]') from (
    select distinct on (l.id) l.id, r.name,r.game,r.rank,r.levels,r.specialties,r.approach,
      r.zone,r.region_code,r.hourly_rate_minor
    from private.listing_revisions r join private.listings l using(coach_id)
    where r.status='approved'
    order by l.id,r.reviewed_at desc
  ) changes`,
    ],
    { encoding: "utf8" },
  );
  const revisions: (Pick<
    Coach,
    | "id"
    | "name"
    | "game"
    | "rank"
    | "levels"
    | "specialties"
    | "approach"
    | "zone"
  > & { region_code: string; hourly_rate_minor: number })[] =
    JSON.parse(output);
  return coaches.map((coach) => {
    const approved = revisions.find((row) => row.id === coach.id);
    if (!approved) return coach;
    const { region_code, hourly_rate_minor, ...fields } = approved;
    const region = regions
      .find((label) => label.startsWith(region_code + " - "))
      ?.split(" - ")[1];
    if (!region) throw Error("Unknown approved region");
    return { ...coach, ...fields, region, hourlyRate: hourly_rate_minor / 100 };
  });
}

test.runIf(process.env.RANKUP_LOCAL_TEST === "1")(
  "local REST directory matches fixtures and denies anonymous writes",
  async () => {
    const expected = await expectedDirectory();
    const directory = await loadDirectory(AbortSignal.timeout(5000));
    expect(directory.map((c) => c.id)).toEqual(coaches.map((c) => c.id));
    const responseTimes = await fetch(
      "http://127.0.0.1:54321/rest/v1/rpc/available_sessions?order=starts_at.asc",
    );
    expect(responseTimes.ok).toBe(true);
    const slots: { listing_id: number; starts_at: string }[] =
      await responseTimes.json();
    for (const [index, coach] of expected.entries()) {
      const { next, ...fields } = coach;
      expect(directory[index]).toMatchObject({ ...fields, demo: true });
      const earliest = slots.find((s) => s.listing_id === coach.id);
      expect(directory[index]?.next).toEqual(
        earliest ? new Date(earliest.starts_at) : null,
      );
    }
    const query = {
      game: "Valorant",
      goal: "Aim training",
      rank: "Gold",
      region: "Europe",
      zone: "UTC",
    } as const;
    expect(matches(directory, query).map((c) => c.id)).toEqual(
      matches(expected, query).map((c) => c.id),
    );
    const url = "http://127.0.0.1:54321/rest/v1/public_listings";
    const response = await fetch(url + "?id=eq.-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Denied" }),
    });
    if (response.status === 500) {
      // PostgREST passes through PostgreSQL's non-updatable join view error.
      expect(await response.json()).toMatchObject({ code: "55000" });
    } else {
      expect([401, 403, 405]).toContain(response.status);
    }
  },
);

test.each(["success", "failure"])(
  "ignores a late %s after retry",
  async (result) => {
    const response = (name: string) =>
      new Response(JSON.stringify([{ ...row, name }]), {
        headers: { "Content-Range": "0-0/1" },
      });
    let finish!: (value: Response) => void;
    // Simulate a transport that completes despite cancellation.
    const delayed = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(delayed)
      .mockResolvedValueOnce(response("Current"));
    vi.stubGlobal("fetch", fetchMock);
    const success = vi.fn();
    const failure = vi.fn();
    try {
      const cancel = requestDirectory(success, failure);
      cancel();
      expect(fetchMock.mock.calls[0]?.[1].signal.aborted).toBe(true);
      requestDirectory(success, failure);
      await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
      finish(
        result === "success"
          ? response("Old")
          : new Response(null, { status: 500 }),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(success).toHaveBeenCalledTimes(1);
      expect(success.mock.calls[0]?.[0][0].name).toBe("Current");
      expect(failure).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  },
);
