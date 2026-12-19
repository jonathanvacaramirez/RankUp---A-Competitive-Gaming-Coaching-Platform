# Decision log

For each decision record the date, status, choice, alternatives, rationale and when to revisit.

## 2026-12-14 · Coach discovery

Accepted for the prototype. Filter by game, group by region preference and award one point each for teaching the selected rank and goal. Preserve directory order for ties. This keeps international coaches visible and exposes the reasons behind ordering. Revisit weights when player feedback is available.

## 2026-12-14 · First release

- Coaches submit their own listings for RankUp staff approval. Staff control publication. This requires an ownership check and a review queue.
- Each coach offers one game at launch. A unique coach ID on the listing enforces the limit. Revisit the constraint if multi-game coaching becomes a requirement.
- Players request a time. The coach accepts or declines before checkout. Acceptance allows payment and successful payment confirms the session. This gives coaches control over their schedules and requires players to track pending requests.

## 2026-12-14 · Directory backend

Use local Supabase PostgreSQL with an anonymous read-only REST view for the pilot. Keep the existing matching algorithm and load the complete published roster to support cross-game saved profiles. Revisit pagination before the REST row limit. Demo rates use USD cents and APAC retains its broad region label.

## 2026-12-18 · Account access

Use Supabase Auth for email and password sessions. Every authenticated user has player access. A private assignment adds coach or staff permissions. An operator links a coach to an existing profile or grants staff access. Keep assignments out of editable metadata and read them from PostgreSQL so revocation does not wait for token refresh. Guest bookmarks remain browser-local.

## 2026-12-18 · Listing review

Keep operator-provisioned coach access from Step 2. Store private revision history separately from the public directory. Serialize submissions per coach and compare the last seen revision. Publish profile and listing together, preserving the listing ID, reviews and availability. Coach onboarding starts with the linked profile. Public self-enrollment is outside this workflow.

## 2026-12-18 · Scheduling

The user chose 60-minute sessions, a 24-hour coach response deadline and a 15-minute payment hold on acceptance. Cap deadlines at session start. Accepting one request declines all overlapping pending requests for that coach. Withdrawing a time declines its pending requests. Accepted sessions cannot be withdrawn. Intervals include their start and exclude their end.

Store absolute instants. Coaches enter device-local time. Show sessions and deadlines in the selected search zone. Reads apply expiry immediately and the next schedule write persists expiry under the listing lock. Checkout must check the deadline independently.

## 2026-12-18 · Test checkout

The user selected Stripe test mode plus a local simulator and automatic full refunds for late payments. Run a separate loopback Node process. It validates the bearer token against local Supabase and keeps privileged database calls out of the browser. Use one attempt per accepted request. Lock the price when the player agrees to the latest server quote. All pilot sessions last one hour, so the USD total in cents equals the hourly rate.

Only the payment service can reconcile a verified event against the stored session, booking, amount and currency. A redirect cannot confirm a booking. A failed payment releases the slot. A payment arriving after release enters refund_pending. Retry the full refund with the same payment-specific idempotency key. Never reinstate that reservation.

## 2026-12-18 · Local test identities

Use a separate loopback-only Vite configuration for role testing. Provision marked local Supabase users with random passwords and sign in through one-time tokens. Keep the administrative client server-side and bind the endpoint to four verified fixture identities. Use the existing role checks and leave applicant access unchanged for the application workflow.

## 2026-12-19 · Coach applications

Applications belong to an authenticated player. Listing revisions belong to an established coach. Keep separate histories so an application never edits the test coach or grants access. Append a new version only after feedback, checking the returned version ID. Staff review and promotion follow in Step 3.
