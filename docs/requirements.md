# Requirements

For each request, capture the user goal, constraints, exclusions and observable acceptance criteria. Give each criterion an ID and link it to a check in the verification report.

## Coach discovery

- CD1. Collect game, game-specific rank, goal, region and editable detected time zone.
- CD2. Show regional matches first, retain international options, explain fit and display comparable evidence and local session times.
- CD3. Open session times directly from the calendar on the coach card. Show the coach name and bookable times without a second profile. Restore focus and search context on close. Support small screens, keyboard access and missing data. Booking and checkout follow separately.
- CD4. Present the roster as an esports magazine with strong typographic contrast, monochrome portraits, cobalt actions and responsive filters.
- CD5. Show a selectable shortlist alongside one coach’s details. On phones, use a scrollable coach switcher and collapsible filters. Keep selection valid through searches and bookmark changes.

## Backend requirements

The first milestone replaces bundled profiles with persistent listings. The first product release also requires completed paid bookings. See the [backend plan](../plans/backend.md) and [verification matrix](../reports/verification.md#backend-planning).

### Directory milestone

| ID | Acceptance criterion |
|---|---|
| BE1 | An anonymous player can read published listings. Changing a published rate appears on the next fetch without rebuilding React. Drafts, private contact details and payout fields stay inaccessible. Anonymous writes fail. |
| BE2 | A fresh local database reproduces all eight sample listings across three games. Reapplying seed data preserves IDs and display order without duplicates. Keep fictional content confined to demo and test environments. |
| BE3 | Matching returns only the chosen game, includes other regions, ranks local coaches first, then rewards rank and goal fit equally. Equal scores preserve directory order. The existing Europe, Gold, aim training search puts Echo and Sagewood first. |
| BE4 | A saved ID and a direct link such as `#coach/2` resolve across game filters. Unpublishing removes the listing from results and saved counts. A missing link shows an unavailable state. A removed selection falls back to the first available result or an empty state. |
| BE5 | Dates represent unambiguous instants. Changing the player's time zone changes only presentation. Missing or expired availability shows no upcoming session. Zero reviews and missing review data remain distinguishable. |
| BE6 | A successful empty response, a failed request and invalid data produce distinct handling. Retrying preserves player choices. A delayed request cannot replace newer results. |

### Coach submissions

| ID | Acceptance criterion |
|---|---|
| BE10 | A coach can submit their own listing for staff review. Pending and rejected submissions stay private. Only staff can approve publication. Editing a submission cannot publish unreviewed content. |
| BE11 | Each coach can offer one game. Concurrent attempts to add a second listing for the same coach fail at the database boundary. |

### Paid booking milestone

| ID | Acceptance criterion |
|---|---|
| BE7 | A player can inspect actual session times from the calendar. The next time shown in discovery comes from the same inventory. A player requests a time. Only the assigned coach may accept or decline it. Accepted and confirmed sessions cannot overlap for that coach. |
| BE8 | Only the requesting player can start checkout for a coach-accepted, unexpired request. The server calculates the price from the listing and duration. The checkout shows the coach, time, duration, currency and total. A price change requires renewed agreement. |
| BE9 | Only a verified successful payment for the expected booking, amount and currency confirms the reservation. Retries and duplicate notifications create one confirmation. Failed or expired payments release the reservation. Players can retrieve only their own booking records. |

## Account access

- BE12. Guests can browse and keep local bookmarks. Players can register with email and password, sign in, restore and refresh a session, and sign out.
- BE13. New users are players. Only trusted database operations can grant coach or staff access. A coach account maps to one coach. Users can read only their own assignment and cannot change it through metadata or the API.

### Listing review acceptance (BE10–BE11)

A provisioned coach can submit a first listing, revise it and resubmit after feedback. Only that coach and assigned staff can access the proposal. Concurrent submissions based on the same version produce one winner. Staff can return a revision with feedback or publish it atomically. Old decisions and self-approval fail. Pending edits leave the prior public profile, listing ID and rate intact.

### Scheduling acceptance (BE7)

- A linked coach can add and withdraw future slots for a published listing. The calendar and directory read the same available inventory. Display absolute instants in the player's selected zone.
- A signed-in player requests a slot. Only participants see the request and only its coach can respond. Concurrent acceptance of overlapping sessions yields one hold. Adjacent sessions remain bookable.
- Show deadlines. Expired holds release inventory without requiring a browser action. Declined and expired requests cannot be accepted. Payment and confirmation remain Step 5.

### Checkout acceptance (BE8–BE9)

Only the player holding a valid accepted request can review the server quote and agree to its total. Snapshot the coach, listing, time, duration, currency and rate at agreement. Reject stale or altered quotes. Deduplicate retries and provider events. Confirm once after verified payment, release failed holds, and reconcile late success without replacing a newer reservation. Keep payment history private to the player.


### Issue #2 · Demo availability

The local seed supplies three future sessions per demo coach on a fresh database. Replaying on the same UTC date preserves existing and withdrawn slots without duplicates. Replaying after dates expire adds fresh times. The calendar remains accessible when no slots are available.

### Frontend Step 1 · Local role testing

An opt-in development server provisions four reusable local identities. Player and applicant initially have player access. Coach manages the existing Legend demo profile. Staff sees listing review. Switching changes the actual authenticated user and refreshes all account data without granting roles in React. Preserve existing unrelated accounts and assignments. Ordinary development and production builds exclude the switcher and login endpoint.

### Frontend Step 2 · Coach applications

Both standard players and the Applicant fixture can apply through Account. Collect a display name, game-specific rank, coaching experience, region, time zone, approach, USD hourly rate and optional HTTPS profile links. Only the applicant can read their current submission. Reject anonymous, coach and staff submissions and simultaneous duplicate applications. Show pending status and allow returned applications to be corrected and resubmitted with feedback. Preserve account roles and public listings throughout.
