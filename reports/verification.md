# Coach discovery verification

December 14, 2026 · Local Vite and headless Chrome, macOS

| Criterion | Check | Observed |
|---|---|---|
| CD1 | Change region, zone and game in Chrome | Europe promoted Echo. Rocket League returned Velocity. |
| CD2 | npm test | 12 tests passed including local priority, skill fit, fallback, empty input and card rendering. |
| CD3 | Keyboard, history and bookmarks at 320, 390, 768, 1024 and 1440 px | Enter opened profiles, Escape restored link focus, bookmarks toggled and no page overflow was measured. Back returned to results. |
| CD3 | Block the first directory request and retry | Directory recovered. |
| CD1–3 | npm run build | Strict TypeScript and production bundling passed. |
| CD4 | Inspect the redesigned gallery at 1440 and 390 px and repeat CD3 at five widths | Two columns with a filter sidebar on desktop, one column on mobile. The five browser checks passed after mapping abbreviated region labels to directory values. |

Review caught a cross-game rank explanation in saved results. Match explanations now check the game. Data is illustrative. Checkout and live availability are outside discovery.

## CD5 · Spotlight

Production build and all 12 Vitest tests passed. Local Chrome checks at 320, 390, 768, 1024 and 1440px verified keyboard selection, profile return, removing the last saved coach, region-first results, game changes and page width. The mobile switcher scrolls independently to expose the active coach. Desktop and phone captures show the shortlist and detail view together.

## Backend planning

December 14, 2026 · Requirements review against the React prototype. npm test passed 12 tests and npm run typecheck passed. The checks below define future integration coverage.

| Criteria | Current evidence | Verification still required |
|---|---|---|
| BE1 | The page imports a local directory. | Read published data anonymously, deny draft reads and unauthorized writes, change a rate and fetch again. |
| BE2 | Eight fixtures with unique IDs render across three games. | Reapply the seed and compare mapped results to fixtures in order. |
| BE3 | Vitest covers region priority, fit, international fallback and empty data. | Repeat with database rows. Use a selectable region such as China for the no-local-match case. |
| BE4 | App.tsx uses savedCoaches and numeric hash links. | Open a saved coach from another game and unpublish the selected record during a refresh. |
| BE5 | Kairo has no sessions and zero reviews. Sagewood has unavailable reviews. | Round-trip both through JSON and verify local time formatting across daylight saving. |
| BE6 | The page exposes loading, error, retry and empty states. | Exercise malformed timestamps, interrupted requests, empty responses and a late retry. |
| BE7 | Sample session times are calculated at startup. | Race acceptance of overlapping requests and verify at most one succeeds. Reject a different coach’s response. |
| BE8 | The card shows a dollar rate per hour. | Deny checkout before acceptance, after refusal and for another player. Change the price during checkout and verify server calculation and reconfirmation. |
| BE9 | Paid booking is a product goal. | Replay payment events, simulate expiry and verify player isolation. |
| BE10 | Coach submission and staff review screens are pending. | Check draft visibility, unauthorized edits, rejection, resubmission, approval and stale revision handling. |
| BE11 | The eight examples each represent a single game per coach. | Race two listing inserts with different games for one coach and verify only one succeeds. |
