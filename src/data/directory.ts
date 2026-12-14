import { games, type Coach } from "./coaches";

// Sample sessions stay in the future when the demo starts.
function tomorrow(hourUTC: number, days = 1) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUTC, 0, 0, 0);
  return date;
}

const valorant = games.Valorant.ranks;
export const coaches: readonly Coach[] = [
  {
    id: 1,
    name: "Legend",
    game: "Valorant",
    rank: "Radiant",
    hourlyRate: 25,
    region: "North America",
    zone: "America/New_York",
    specialties: ["Aim training", "Game sense"],
    levels: valorant.slice(1, 6),
    review: { stars: 4.98, count: 124 },
    next: tomorrow(20),
    approach:
      "Bring a recording of your last ranked match. We’ll look at your first duels, spot where your crosshair drifts, and build a warm-up around those misses.",
  },
  {
    id: 4,
    name: "Nova",
    game: "Valorant",
    rank: "Immortal",
    hourlyRate: 30,
    region: "North America",
    zone: "America/Los_Angeles",
    specialties: ["Positioning", "Aim training"],
    levels: valorant.slice(2, 7),
    review: { stars: 4.95, count: 86 },
    next: tomorrow(23),
    approach:
      "We’ll walk through your favorite map together. Practice clearing one angle at a time and finding cover before taking the next duel.",
  },
  {
    id: 5,
    name: "Vortex",
    game: "Valorant",
    rank: "Radiant",
    hourlyRate: 40,
    region: "North America",
    zone: "America/Chicago",
    specialties: ["Game sense", "Agent mastery"],
    levels: valorant.slice(3),
    review: { stars: 4.97, count: 212 },
    next: tomorrow(18, 2),
    approach:
      "Pause a replay at key decisions and predict the next rotation. We’ll build a playbook for your main agent on two maps.",
  },
  {
    id: 6,
    name: "Echo",
    game: "Valorant",
    rank: "Immortal",
    hourlyRate: 22,
    region: "Europe",
    zone: "Europe/Berlin",
    specialties: ["Aim training", "Agent mastery"],
    levels: valorant.slice(0, 5),
    review: { stars: 4.89, count: 42 },
    next: tomorrow(15),
    approach:
      "We’ll practice movement and crosshair placement in a custom lobby before applying those habits in a match.",
  },
  {
    id: 7,
    name: "Kairo",
    game: "Valorant",
    rank: "Radiant",
    hourlyRate: 35,
    region: "Asia Pacific",
    zone: "Asia/Tokyo",
    specialties: ["Positioning", "Game sense"],
    levels: valorant.slice(4),
    review: { stars: 0, count: 0 },
    next: null,
    approach:
      "Review a defensive half with me and learn where to reposition after your first contact.",
  },
  {
    id: 8,
    name: "Sagewood",
    game: "Valorant",
    rank: "Ascendant",
    hourlyRate: 18,
    region: "Europe",
    zone: "Europe/London",
    specialties: ["Agent mastery", "Positioning"],
    levels: valorant.slice(0, 4),
    review: null,
    next: tomorrow(16),
    approach:
      "Learn one reliable setup per site, then practice adjusting it to your teammates’ choices.",
  },
  {
    id: 2,
    name: "Apex",
    game: "League of Legends",
    rank: "Challenger",
    hourlyRate: 30,
    region: "Europe",
    zone: "Europe/Paris",
    specialties: ["Laning", "Wave control"],
    levels: games["League of Legends"].ranks,
    review: { stars: 4.92, count: 59 },
    next: tomorrow(17),
    approach:
      "We’ll review your first ten minutes and practice trading around minion waves and recall timings.",
  },
  {
    id: 3,
    name: "Velocity",
    game: "Rocket League",
    rank: "SSL",
    hourlyRate: 20,
    region: "North America",
    zone: "America/Denver",
    specialties: ["Aerials", "Rotation"],
    levels: games["Rocket League"].ranks,
    review: { stars: 4.91, count: 34 },
    next: tomorrow(22),
    approach:
      "We’ll look at your boost usage, then use a training pack to practice takeoffs and recoveries.",
  },
];
