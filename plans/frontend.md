# Frontend plan

When relevant, map the user journey and loading, empty, error and success states. Include keyboard navigation, narrow screens and a reproducible interaction demo.

## First-release screens to build

The current Spotlight page ends at the coach profile. The following flows are planned dependencies for the [backend milestones](backend.md).

- **Coach submission (BE10–BE11).** Choose one game and submit a profile. Show review status and allow corrections after staff feedback.
- **Staff review (BE10).** Open a pending submission, review the submitted version and approve it or return it with feedback.
- **Player requests (BE7–BE9).** Choose a time in the player’s time zone and request it. Show pending status, a way to choose another time after a decline, and checkout after acceptance. Show confirmation after payment verification.
- **Coach requests (BE7).** Review incoming times, accept or decline and refresh on scheduling conflicts. Distinguish accepted sessions awaiting payment from paid bookings.

Verify each flow with keyboard navigation and on a phone. Reload the page between transitions to verify the server owns the status.
