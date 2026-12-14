# TypeScript development guide

[Project home](../../README.md) · [Why RankUp uses strict TypeScript](../decisions/0001-use-typescript.md)

Use `.tsx` for files containing JSX and `.ts` for other TypeScript files. Reuse the shared `Coach` interface for component props. Let TypeScript infer values from the typed array and check for missing values before using them.

## Working on the app

Run `npm ci` on a fresh checkout. Use `npm run dev` to start Vite. Vite transpiles TypeScript during development, so run the compiler separately for feedback about types.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Checks the app, tests, and Vite configuration without writing JavaScript. |
| `npm run typecheck -- --watch` | Rechecks types as you edit. |
| `npm test` | Runs the unique ID test and one rendering test per coach. |
| `npm run build` | Checks types first, then bundles the app into `dist/` only if the check passes. |

Run `npm test && npm run build` before shipping. The existing `release` script builds and opens a preview. It includes the type check through the build. Tests remain a separate step.

## Migration notes

- **[Coach data](../../src/data/coaches.ts)** moved from JavaScript to TypeScript. The exported `Coach` interface requires numeric IDs and hourly rates, plus string names, games, and ranks. The fields and array are read-only so TypeScript flags accidental edits. The game catalog now supplies game-specific ranks and goals.
- **[CoachListingCard](../../src/components/CoachListingCard.tsx)** requires a `coach` prop that matches `Coach`. The type-only import disappears from the browser bundle. **[App](../../src/App.tsx)** renders the sorted matches. TypeScript infers the type of each coach in the map from the array, so there is no second field definition to maintain.
- **[index.html](../../index.html)** loads **[main.tsx](../../src/main.tsx)**. The entry point imports App without a file extension and checks for the mount element before calling React. A missing element now produces a specific error instead of passing null to React.
- **[Tests](../../src/coaches.test.tsx)** retain the unique ID check because numeric IDs can still repeat. The card test uses `test.each` to check every coach's name, game, rank, and formatted price. This removes the assumption that the first array entry always exists.
- **[Vite config](../../vite.config.ts)** moved to TypeScript with the same React plugin settings. **[package.json](../../package.json)** and the lockfile add TypeScript and the React, React DOM, and Node type packages as development dependencies. The runtime dependencies and CSS are unchanged.

## Compiler choices

[tsconfig.json](../../tsconfig.json) enables strict checking. `noUncheckedIndexedAccess` makes array lookups potentially undefined. `exactOptionalPropertyTypes` distinguishes an omitted optional field from one explicitly set to undefined. The compiler also flags unused locals, unused parameters, and switch cases that fall through.

The configuration uses ES2022, browser APIs, ES modules, bundler resolution, and React's JSX transform. Vite client types cover imports such as CSS. Node types support the tooling. Isolated modules and explicit type-only imports keep files compatible with Vite's per-file transformation. Vite handles output while TypeScript checks types.

## Adding a coach

Add a record to [the sample directory](../../src/data/directory.ts) using the [Coach interface](../../src/data/coaches.ts). Use a unique numeric ID, a numeric hourly rate, and an IANA time zone. Use a null review for unavailable data and a zero count for a new coach. A null next session indicates no upcoming availability.

TypeScript checks local data at compile time. Read-only types do not freeze objects at runtime. If listings later come from an API, validate incoming data before using it as `Coach[]`. Rules such as positive prices or valid ranks for each game also need explicit checks.
