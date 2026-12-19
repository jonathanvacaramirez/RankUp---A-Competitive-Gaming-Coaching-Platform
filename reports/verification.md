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

## 2026-12-14 · Local PostgreSQL directory

- BE1 and BE11. Local SQL checks passed for publication filtering, anonymous permissions and duplicate coach rejection. A joined-view PATCH returned HTTP 500 with PostgreSQL 55000. The test checks this specific refusal. Concurrent insert testing remains pending.
- BE2–BE3. Replayed seed, compared eight REST listings and checked Europe ordering. All three backend tests passed.
- BE4–BE6. Headless Chrome passed at 320, 390, 768, 1024 and 1440 pixels. Checked a profile outside the selected game, stale bookmarks, missing profile, network retry and a temporary $25 to $26 rate edit followed by restoration. Invalid row tests passed. Dedicated daylight-saving and delayed-response simulations remain pending.
- Standard Vitest suite passed 14 tests with one opt-in integration test run separately. Strict TypeScript and Vite build passed.

## 2026-12-17 · Directory verification complete

- BE5. Four card rendering cases passed across the New York spring gap and repeated fall hour, including UTC comparisons.
- BE6. The request cleanup used by React ignored both a stale result and a stale error after a successful retry. Tests simulate a fetch that ignores cancellation.
- BE11. Two local PostgreSQL sessions attempted Valorant and Rocket League listings for one temporary coach. The first verified the second was blocked before committing. The second hit listings_coach_id_key. Only Valorant remained before cleanup.
- `npm test` passed 20 tests with one integration test skipped. `npm run backend:test` passed the SQL checks, race and all five loader tests including local REST. `npm run build` passed strict TypeScript and Vite.
- These checks used the existing local database. No fresh database reset or browser rerun was performed.

## 2026-12-18 · Account access

- BE12. Headless Chrome registered a temporary user at 320px, restored the session after reload and signed out. Login and sign-out passed at 1440px. The local SDK test also refreshed a session.
- BE13. Local checks denied anonymous account reads and role edits, ignored a staff claim in signup metadata, hid another user's assignment and verified coach, staff and revoked access without a new login.
- The 20 standard tests, backend suite including five loader tests, and build passed. TypeScript still checks application code strictly. skipLibCheck bypasses declaration checks due to conflicting WebAuthn types in Supabase Auth and the DOM library.
- Local email confirmation was disabled. Hosted confirmation and delivery remain unverified. The implementation, review and verification skill files were absent, so review followed AGENTS.md directly.

## 2026-12-18 · Step 3 listing review

- Applied the migration to local Supabase and regenerated public database types. The backend suite passed, including two simultaneous submission attempts with one winner, unrelated coach isolation, invalid game rank, unauthorized edits, self-review after role change, feedback, resubmission, stale decisions and publication with stable listing ID. Pending edits preserved public data.
- Headless Chrome passed with a 320px coach window and 1440px staff window. Submitted, returned with feedback, edited, resubmitted and approved a temporary listing. Removed test accounts and listings.
- 20 standard tests passed. The backend suite ran the opt-in REST test. TypeScript and Vite builds passed. The configured local build warned about a 554 kB minified chunk. No deployment performed.
- Used AGENTS.md directly because the implementation, review and verification skills remain absent. Account role loading now depends on user ID to avoid clearing edits during token refresh. A timed refresh during editing was not simulated.

## 2026-12-18 · Step 4 scheduling

- Applied the scheduling migration locally and regenerated TypeScript types. The backend suite passed with temporary users and listings. It checked anonymous and unrelated coach denial, duplicate requests, simultaneous acceptance with one winner, overlapping and adjacent intervals, decline, withdrawal, response timeout and hold release. A session ten minutes away capped both deadlines at its start. Expiry tests advanced stored deadlines.
- Chrome passed at 320px for the coach and 1440px for the player. New York’s missing 02:30 time on March 14, 2027 was rejected. A 01:30 EST session was added, requested and accepted. The player saw the payment deadline.
- All 20 standard tests passed. The backend suite ran the opt-in REST check. TypeScript and Vite builds passed. The configured build warned about a 559 kB bundle. No deployment or database reset. The project workflow skill files remain absent, so review followed AGENTS.md.
- Limitations include device-local entry defaulting to the earlier instance of a repeated fall hour, directory refresh across browsers requiring a reload, and no checkout until Step 5.

## 2026-12-18 · Step 5 checkout

- Applied the local migration and regenerated types. npm run backend:test passed with temporary users. Tests covered unauthenticated access, ownership, pending, declined and expired requests, direct confirmation denial, altered prices, changed rates, retries, failed payment release and receipt isolation.
- Real Stripe SDK signature verification ran against locally signed fixtures. Mocked provider responses exercised session creation, invalid signatures, mismatched booking, currency, amount and session, duplicate events, failure notifications and full refund retry after expiry. The replacement booking stayed held.
- Headless Chrome completed simulated checkout at 320px. A change from USD 32 to USD 34.50 required another review. The player saw the receipt after reload and the coach saw only confirmation. All 20 standard tests passed plus the backend suite. The configured Vite build passed with a 563 kB chunk warning.
- No Stripe test credentials or CLI were configured. Hosted checkout, actual webhook delivery and provider refund settlement remain unverified. No live charges or deployment. The simulator server was stopped after verification. Review followed AGENTS.md directly because the implementation, review and verification skills were absent.

## 2026-12-18 · Issue #2 calendar and demo availability

- Before the fix all eight local coaches had zero available sessions. Seeding added 24 future slots. A second run added zero. Each directory time matched its coach’s earliest available slot. On temporary copies of the tables, a fresh seed produced three per coach. After aging 23 times, replay replenished those 23 while preserving the withdrawn slot. No database reset.
- Chrome at 320px and 1440px passed calendar opening with Enter, Escape with focus and scroll restoration, saved results, Back, Close, direct links across games, missing coach, New York and UTC formatting, error retry and empty results. No duplicate profile or horizontal overflow. A temporary signed-in player requested Kairo’s session and saw the pending request in Account.
- 21 standard tests and the local backend suite passed, including five loader tests. TypeScript and Vite passed. The configured build retained the existing bundle size warning. Reviewed directly against AGENTS.md because the three engineering skill files remain absent. No deployment.

## 2026-12-18 · Frontend Step 1 test identities

- Local startup created four marked test accounts. Restart verified four distinct identities without duplicates. Chrome at 320px and 1440px exercised switching, session persistence and sign-out. The ordinary dev surface omitted the controls. The test endpoint rejected GET, an unrelated origin and an unknown account.
- Switching from Coach to Staff exposed duplicate React keys that left old schedule controls visible. Distinct keys and identity checks fixed this. Reruns showed the correct controls and a Player request for Legend was visible only to the requesting player and coach. Left the request pending for manual testing. It expires under the normal scheduling policy.
- 21 unit tests, backend integration suite and configured build passed. The configured bundle retained the size warning. A bundle search found no switcher, login endpoint or fixture identifiers. No deployment. Implementation, review and verification skill files remain absent. Followed AGENTS.md directly.

## 2026-12-19 · Frontend Step 2 coach applications

- Applied the migration locally. Temporary accounts verified private reads, denied direct approval and anonymous access, coach submission denial, field validation, one winner for simultaneous submissions, version checks and resubmission. Player access and the public directory stayed unchanged.
- Chrome at 320px and 1440px checked Player and Applicant entry points and coach/staff separation. A temporary player tested invalid links, submission, reload, feedback, retained form values and resubmission. Feedback was simulated through SQL because staff application review is Step 3. Removed the temporary player. The demo Applicant remains available.
- The directory test initially failed on the pre-existing approved change from Legend to Him. It now reads the latest approved revisions for editable fields and uses original fixtures elsewhere. No user edits were reset. All 21 standard tests, backend checks and five loader tests passed. Configured TypeScript/Vite build passed with a 568 kB bundle warning.
- Workflow skills for implementation, review and verification were absent. Used AGENTS.md directly. No deployment.
