import { test, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { coaches } from "./data/directory";
import { CoachListingCard } from "./components/CoachListingCard";

test("Coaches have unique IDs", () => {
  const ids = coaches.map((c) => c.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test.each(coaches)("Coach card displays correct details for $name", (coach) => {
  const html = renderToStaticMarkup(<CoachListingCard coach={coach} />);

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
