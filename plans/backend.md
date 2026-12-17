# RankUp backend plan

The read-only directory runs on local Supabase through Docker. The schema, seed, public view and React loader are implemented. The directory checkpoint passed on December 17, 2026. Listing review is the next implementation milestone.

## What the page already does

- [App.tsx](../src/App.tsx) loads the complete directory once. Spotlight, saved listings and direct profile links all depend on that collection. Fetching only the selected game would break saved coaches from other games.
- [coaches.ts](../src/data/coaches.ts) owns the game catalog and matching. Keep this as the only scoring implementation for now. A local region adds three points, goal and level each add one. Player time zone controls formatting. Keep filters, selection, scrolling and guest bookmarks in the browser.
- [CoachListingCard.tsx](../src/components/CoachListingCard.tsx) expects a Date and uses a local portrait sheet keyed by ID. [directory.ts](../src/data/directory.ts) simulates future sessions relative to startup. The local database uses seeded timestamps until BE7 introduces bookable slots.
- [Matching tests](../src/coaches.test.tsx) provide the baseline. In particular, the expected tie order differs from numeric ID order.

## First read contract

Expose a public projection through Supabase REST. The request is `GET /rest/v1/public_listings?order=display_order.asc,id.asc`. The response is an ordered JSON array. Keep the current full-directory behavior for the small pilot. Before reaching the service row limit, use explicit paging and separate ID lookups for saved listings and deep links.

| Response fields | Rules for the TypeScript adapter |
|---|---|
| `id`, `coach_id`, `display_order` | Preserve the existing numeric listing ID. Use a distinct coach identifier for ownership and scheduling. Seed order is 1, 4, 5, 6, 7, 8, 2, 3. |
| `name`, `approach`, `portrait_url` | Public text and optional image. Keep demo portraits for known fixtures and provide a fallback for new profiles. |
| `game`, `rank`, `levels`, `specialties` | Validate the coach's own rank, taught ranks and goals against the selected game. Keep the game names compatible with the current Game union. |
| `region_code`, `zone` | Map a stable region code to a single UI label. Validate the coach's IANA time zone independently. |
| `hourly_rate_minor`, `currency` | Store integer minor units and explicit currency. For demo USD, 2500 maps to 25 in the current hourlyRate field. Format other currencies explicitly before enabling them. |
| `review` | Preserve null for unavailable, a count of zero for new coaches, and a positive count with a validated average for rated coaches. |
| `next_at` | Nullable ISO 8601 timestamp with UTC offset. Parse and validate once before passing a Date to React. |

Treat JSON as unknown until runtime validation succeeds. Generate database types from the migration and map public rows to the existing Coach contract in one loader. A 200 response with an empty array is a valid empty directory. Surface request errors and malformed responses with retry, record a diagnostic without private data, and avoid falling back to fictional listings. Reconcile stale saved IDs only after a successful complete read. Preserve existing guest bookmarks on the same directory and prevent assigning old fixture IDs to unrelated real people.

## Directory verification · December 17, 2026

- [x] BE5. Render both New York clock transitions and compare the same instants in UTC.
- [x] BE6. Ignore stale success and failure responses after a newer attempt succeeds.
- [x] BE11. Verify two PostgreSQL sessions contend for one coach across different games and only one listing commits.

Run `npm test` and `npm run backend:test` with local Supabase running. See the [verification report](../reports/verification.md).

## Implementation order · Steps 1–3 complete

1. **Catalog and identities (BE2–BE3).** Define region codes and game-specific values. Create coach profiles and listings with a unique constraint on coach_id (BE11), one required game per listing, positive rates, publication status and a stable sort key. Seed a clean local database twice and compare IDs, count and order.
2. **Public access (BE1).** Limit anonymous access to published fields. Enforce permissions on the underlying tables as well as the view. Test reading drafts, requesting private columns and writing with a browser credential. Keep privileged credentials server-side.
3. **React integration (BE3–BE6).** Use the validated REST loader. Run the existing matching tests against the mapped fixtures. Test direct links outside the current game, missing data, retry and out-of-order responses. Edit one rate and reload without rebuilding.
4. **Listing review (BE10–BE11).** Authenticate coaches and staff. Derive the submitting coach from the signed-in account. Store proposed revisions separately from public data. Staff approve a specific revision or return it for edits. Publish only the approved revision in a transaction. Reject stale approvals. Test ownership, self-approval attempts and concurrent submissions.
5. **Scheduling (BE7).** A player requests a published time. Store the player, coach, interval and pending status. Only that coach can move it to declined or awaiting payment. Recheck availability on acceptance and reject conflicts. The [hold policy](../reports/decisions-needed.md) is provisional. Use UTC instants and enforce non-overlap per coach in the database, including active holds. Race two players for the same interval and allow adjacent sessions. Test a daylight-saving transition.
6. **Checkout (BE8–BE9).** Verify the player owns the request and its state is awaiting payment within the deadline. Reject direct checkout attempts on pending, declined or expired requests. Snapshot the agreed listing and amount on the booking. Confirm only after verified payment. Associate payment attempts with an idempotency key and process provider events once by event ID. Reconcile late success after expiry without displacing another booking. Test price tampering, duplicate events, failures, expiry and access from another player.

The first development checkpoint covers a local database read through the browser with the same eight listings, passing matching tests and demonstrable publication controls. See [open decisions](../reports/decisions-needed.md) before implementing writes.
