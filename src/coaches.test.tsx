import { test, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { coaches } from "./data/directory";
import { CoachListingCard } from "./components/CoachListingCard";

test("Coaches have unique IDs", () => {
  const ids = coaches.map((c) => c.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test.each(coaches)("Coach card displays correct details for $name", (coach) => {
  const html = renderToStaticMarkup(<CoachListingCard coach={coach} />);

  expect(html).toContain(`View sessions for ${coach.name}`);
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).not.toContain("View profile");
  expect(html).toContain(coach.name);
  expect(html).toContain(coach.game);
  expect(html).toContain(coach.rank);
  expect(html).toContain(`$${coach.hourlyRate}/hr`);
});

import { matches, type Search } from "./data/coaches";

const query: Search = {
  game: "Valorant",
  rank: "Gold",
  goal: "Aim training",
  region: "Europe",
  zone: "Europe/Paris",
};

test("local coaches precede international matches, even for a stronger international fit", () => {
  const results = matches(coaches, query);
  expect(results.map((c) => c.name)).toEqual([
    "Echo",
    "Sagewood",
    "Legend",
    "Nova",
    "Vortex",
    "Kairo",
  ]);
});

test("goal and player rank change the order within the region", () => {
  const results = matches(coaches, {
    ...query,
    region: "North America",
    rank: "Immortal",
    goal: "Agent mastery",
  });
  expect(results[0]?.name).toBe("Vortex");
});

test("a region without listings still sees every coach for the game", () => {
  const results = matches(coaches, { ...query, region: "Africa" });
  expect(results).toHaveLength(
    coaches.filter((c) => c.game === query.game).length,
  );
  expect(matches([], query)).toEqual([]);
});

test.each([
  ["2026-03-08T06:30Z", "1:30 AM EST"],
  ["2026-03-08T07:30Z", "3:30 AM EDT"],
  ["2026-11-01T05:30Z", "1:30 AM EDT"],
  ["2026-11-01T06:30Z", "1:30 AM EST"],
])("displays the player’s local time across DST at %s", (instant, expected) => {
  const next = new Date(instant);
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 0, 1));
  try {
    const render = (zone: string) =>
      renderToStaticMarkup(
        <CoachListingCard
          coach={{ ...coaches[0]!, next }}
          search={{ ...query, zone }}
        />,
      );
    expect(render("America/New_York")).toContain(expected);
    expect(render("UTC")).toContain(`${next.getUTCHours()}:30 AM UTC`);
    expect(next.getTime()).toBe(Date.parse(instant));
  } finally {
    clock.mockRestore();
  }
});

test("calendar remains available with no future session", () => {
  const html = renderToStaticMarkup(
    <CoachListingCard coach={{ ...coaches[0]!, next: null }} />,
  );
  expect(html).toContain("No upcoming sessions");
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).not.toContain("disabled");
});
