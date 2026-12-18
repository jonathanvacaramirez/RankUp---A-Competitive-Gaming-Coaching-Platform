# RankUp backend plan

After verifying each step, update this plan and commit the step’s code, tests and documentation together.

The read-only directory runs on local Supabase through Docker. The schema, seed, public view and React loader are implemented. The directory checkpoint passed on December 17, 2026. Account access passed local verification on December 18, 2026. Step 3 passed local verification. Step 4 passed local verification. Step 5 passed local simulation and signed webhook fixture tests. A Stripe sandbox transaction remains unverified.

## What the page already does

- [App.tsx](../src/App.tsx) loads the complete directory once. Spotlight, saved listings and direct profile links all depend on that collection. Fetching only the selected game would break saved coaches from other games.
- [coaches.ts](../src/data/coaches.ts) owns the game catalog and matching. Keep this as the only scoring implementation for now. A local region adds three points, goal and level each add one. Player time zone controls formatting. Keep filters, selection, scrolling and guest bookmarks in the browser.
- [CoachListingCard.tsx](../src/components/CoachListingCard.tsx) expects a Date and uses a local portrait sheet keyed by ID. [directory.ts](../src/data/directory.ts) simulates future sessions relative to startup. The local database derives next_at from available sessions.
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

## Implementation order

1. **Directory (BE1–BE6, BE11) · Complete.** Catalog, public access, React integration and the verification checks above.
2. **Account access (BE12–BE13) · Complete locally.** Email signup, login, session restoration, refresh and sign-out use Supabase Auth. PostgreSQL exposes only the caller’s assignment. See [local setup and role grants](../supabase/README.md).
3. **Listing review (BE10–BE11) · Complete locally.** Use the account assignments to authorize coach and staff actions. Derive the submitting coach from the signed-in account. Store proposed revisions separately from public data. Staff approve a specific revision or return it for edits. Publish only the approved revision in a transaction. Reject stale approvals. Test ownership, self-approval attempts and concurrent submissions.
4. **Scheduling (BE7) · Complete locally.** Coaches manage 60-minute sessions in Account. Profiles and discovery share live inventory. Competing requests remain pending for up to 24 hours. Acceptance declines conflicts and holds the time for up to 15 minutes. Both deadlines stop at session start. PostgreSQL prevents overlapping holds and confirmed sessions. See [scheduling decisions](../docs/decisions.md) and [verification](../reports/verification.md).
5. **Checkout (BE8–BE9) · Implemented locally.** Verify the player owns the request and its state is awaiting payment within the deadline. Reject direct checkout attempts on pending, declined or expired requests. Snapshot the agreed listing and amount on the booking. Confirm only after verified payment. Associate payment attempts with an idempotency key and process provider events once by event ID. Automatically refund late success in full without displacing another booking. Test price tampering, duplicate events, failures, expiry and access from another player.

## Remaining verification

Use the [local setup](../supabase/README.md) to run a Stripe sandbox transaction with forwarded webhooks, including a late refund. See [verification](../reports/verification.md) and [open decisions](../reports/decisions-needed.md) before any production payment work.
