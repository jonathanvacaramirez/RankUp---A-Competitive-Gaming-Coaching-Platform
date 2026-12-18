# Frontend plan

When relevant, map the user journey and loading, empty, error and success states. Include keyboard navigation, narrow screens and a reproducible interaction demo.

## [Issue #2](https://github.com/jonathanvacaramirez/RankUp---A-Competitive-Gaming-Coaching-Platform/issues/2) · Open session times from the calendar

Status — implemented and verified locally. The calendar opens session times directly. The old profile dialog duplicated the coach card and the previous seed left all eight coaches without future times. See the [verification report](../reports/verification.md).

### 1. Make test availability repeatable

- Update supabase/seed.sql to generate three 60-minute slots per demo coach on the next three UTC dates, using stable times. Insert directly into private.session_slots. Limit this to the eight demo fixtures and skip conflicts. Preserve withdrawn times, existing bookings and coach-created availability. Do not reset the database.
- Replace the Kairo null expectation in src/data/loadDirectory.test.ts with a check that each fixture’s next time matches the earliest available_sessions result. Keep an independent empty-inventory case.
- Verify a clean seed, same-day replay and replay with expired fixture timestamps. Expect three or more available times per coach on an untouched test database, no same-day duplicates and no changes to non-demo records.

### 2. Replace the profile dialog with session times

- In src/components/CoachListingCard.tsx remove View profile and the full-profile branch. Make the calendar icon and next-time text one visible button with a coach-specific accessible name, keyboard focus and a 44px minimum touch target. Keep the rate, save action and coaching details on the card. Keep the calendar operable when no times are available.
- In src/App.tsx reuse the native dialog, existing #coach/:id links and history handling. Render only a heading identifying the coach, Close and AvailableSessions. Never render a second card. Preserve missing-coach handling and restore focus, scroll, selection, filters and saved state on close.
- In src/components/Schedule.tsx show sorted times in the selected zone, with a compact request action or guest sign-in guidance. Distinguish loading, empty, failure with retry and request confirmation. Keep Account and checkout unchanged. Scope calendar and dialog styles in src/App.css.
- Align CD3 and BE7 wording in docs/requirements.md and update the profile instructions in supabase/README.md during implementation.

### 3. Verify and commit

Run npm test, npm run backend:test and npm run build. In Chrome at 320px and desktop, select Kairo, open the calendar with Enter, request a time and check Account. Repeat as a guest and from saved results. Check Escape, Close, Back, direct #coach/2 navigation, missing listings, time-zone changes, no availability and network retry. Confirm no profile content or horizontal overflow. Record evidence in reports/verification.md and commit the verified issue fix separately.

## First-release flows

These flows correspond to the [backend milestones](backend.md).

- **Coach submission (BE10–BE11).** Choose one game and submit a profile. Show review status and allow corrections after staff feedback.
- **Staff review (BE10).** Open a pending submission, review the submitted version and approve it or return it with feedback.
- **Player requests (BE7–BE9).** Choose a time in the player’s time zone and request it. Show pending status, a way to choose another time after a decline, and checkout after acceptance. Show confirmation after payment verification.
- **Coach requests (BE7).** Review incoming times, accept or decline and refresh on scheduling conflicts. Distinguish accepted sessions awaiting payment from paid bookings.

Verify each flow with keyboard navigation and on a phone. Reload the page between transitions to verify the server owns the status.
