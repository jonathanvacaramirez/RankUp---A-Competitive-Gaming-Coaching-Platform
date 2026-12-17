export const games = {
  Valorant: {
    ranks: [
      "Iron",
      "Bronze",
      "Silver",
      "Gold",
      "Platinum",
      "Diamond",
      "Ascendant",
      "Immortal",
      "Radiant",
    ],
    goals: ["Aim training", "Game sense", "Positioning", "Agent mastery"],
  },
  "League of Legends": {
    ranks: [
      "Iron",
      "Bronze",
      "Silver",
      "Gold",
      "Platinum",
      "Emerald",
      "Diamond",
      "Master",
      "Grandmaster",
      "Challenger",
    ],
    goals: ["Laning", "Map awareness", "Team fighting", "Wave control"],
  },
  "Rocket League": {
    ranks: [
      "Bronze",
      "Silver",
      "Gold",
      "Platinum",
      "Diamond",
      "Champion",
      "Grand Champion",
      "SSL",
    ],
    goals: ["Aerials", "Rotation", "Ball control", "Defense"],
  },
};
export type Game = keyof typeof games;
export const regions = [
  "NA - North America",
  "CN - China",
  "JP - Japan",
  "KR - South Korea",
  "SEA - Southeast Asia",
  "EU - Europe",
  "SA - South America",
  "RU - Russia",
  "APAC - Asia Pacific",
];
export interface Search {
  game: Game;
  rank: string;
  goal: string;
  region: string;
  zone: string;
}

export interface Coach {
  readonly demo?: boolean;
  readonly portrait?: string | null;
  readonly id: number;
  readonly name: string;
  readonly game: Game;
  readonly rank: string;
  readonly hourlyRate: number;
  readonly region: string;
  readonly zone: string;
  readonly specialties: readonly string[];
  readonly levels: readonly string[];
  readonly review: { stars: number; count: number } | null;
  readonly next: Date | null;
  readonly approach: string;
}

export function reasons(coach: Coach, search: Search) {
  return [
    coach.specialties.includes(search.goal) && search.goal,
    coach.levels.includes(search.rank) && `Coaches ${search.rank} players`,
  ].filter(Boolean);
}

export function matches(directory: readonly Coach[], search: Search) {
  const score = (coach: Coach) =>
    (coach.region === search.region ? 3 : 0) + reasons(coach, search).length;
  return directory
    .filter((c) => c.game === search.game)
    .sort((a, b) => score(b) - score(a));
}
