# RankUp local directory

Start Docker Desktop, run `npm ci` on a fresh checkout, then run these commands from the project root.

```sh
npm run backend:start
npm run backend:migrate
# Fresh checkout only. Keep existing local environment settings if already configured.
npx supabase status -o env | sed -n 's/^PUBLISHABLE_KEY=/VITE_SUPABASE_PUBLISHABLE_KEY=/p' > .env.development.local
npm run backend:test
npm run dev
```

First startup downloads the containers and runs migrations and the development seed. Later starts reuse the local database. Use `npm run backend:stop` to stop it. Run migrations after pulling new database changes. To restore missing sample rows in a local development database, run `docker exec -i supabase_db_gaming_coaching_app psql -U postgres -v ON_ERROR_STOP=1 < supabase/seed.sql`. Existing rows keep their edits. Replay the seed to refresh expired demo times.

Development reads [published listings](http://127.0.0.1:54321/rest/v1/public_listings?order=display_order.asc,id.asc) from the local REST gateway. This stack includes Auth and excludes Studio. Restart older stacks with backend:stop and backend:start before migrating. The integration checks expect the eight demo IDs and account for approved listing revisions. The publication checks roll back their changes. The concurrency test commits an unpublished listing for a temporary coach and deletes both records in cleanup.

For a local production preview, build with `VITE_SUPABASE_URL=http://127.0.0.1:54321 npm run build -- --mode development`, then run `npm run preview`. Hosted builds require their own VITE_SUPABASE_URL and the project's VITE_SUPABASE_PUBLISHABLE_KEY. Vite exposes both values to browsers. Keep private keys server-side. Apply migrations only to hosted environments and reserve IDs 1–8 for the demo.

The view reads published records through row-level policies. Keep private details in separate restricted tables. Generate types after schema changes with `npx supabase gen types typescript --local --schema public > src/data/database.types.ts`. The directory loader validates the full response and rejects truncated data before reconciling saved IDs.

## Account access

Select Sign in to register or log in. Local email confirmation is disabled. The SDK persists and refreshes the browser session. Sign out ends the current browser session. Saved coaches stay on this browser across accounts.

All signed-in users start as players. Run one of these statements as a database operator after replacing the placeholders with verified IDs. Coach access requires an existing profile. Removing the assignment restores player access.

```sql
insert into private.account_roles (user_id, role, coach_id)
values ('<auth-user-uuid>', 'coach', '<coach-uuid>');

insert into private.account_roles (user_id, role)
values ('<auth-user-uuid>', 'staff');

delete from private.account_roles where user_id = '<auth-user-uuid>';
```

The account dialog reads public.my_account on open. Future protected operations must enforce permissions in PostgreSQL. The local backend tests create and remove a temporary Auth user and coach.

## Listing review

After assigning the roles above to separate accounts, open Account as a coach. Submit a listing for review. Open Account as staff and choose Approve and publish or enter feedback and choose Return for edits. Refresh the queue for new submissions. Coaches can reopen Account to see feedback and submit changes. Closing the dialog discards unsent edits.

The listing_review view exposes the current proposal to its coach and pending proposals to staff. submit_listing expects an empty previous_id on first submission and the current revision ID thereafter. review_listing accepts only a pending revision ID. Keep the game catalog in the submission function aligned with src/data/coaches.ts.

## Scheduling

Run the migration before testing. Coaches with published listings can add future 60-minute sessions in Account using device-local time. Players open the calendar on a coach card to see sessions in the selected search zone. Signed-in players request a time and check Account for the response. The coach can accept or decline there. Open schedules and calendar availability refresh every 30 seconds. Reload the directory to see changes made by other users.

The seed adds a slot for each demo coach on each of the next three UTC dates. Replays skip existing slots, including withdrawn ones. The directory derives next_at from available_sessions. Never use the legacy timestamp for booking. Payment is not implemented. Holds expire after 15 minutes or at session start. Reads exclude elapsed holds immediately. Future payment writes must lock the schedule and check both status and deadline.

## Step 5 · Local checkout

After migrating, run `npm run payments` in a separate terminal alongside `npm run dev`. The payment process uses the local Supabase CLI, binds to 127.0.0.1:4242 and defaults to the simulator. Vite proxies /api/payments to it. Open Account as the player after a coach accepts a request. Choose Review checkout. Simulate payment confirms the session. Simulate failure releases the time. Neither charges money. A checkout stays on its original provider, so create a new request when switching modes.

### Stripe sandbox

1. Use the [Stripe CLI webhook instructions](https://docs.stripe.com/webhooks) to authenticate in test mode and run the following command in a separate terminal.

   ```sh
   stripe listen --events checkout.session.completed,checkout.session.expired,payment_intent.payment_failed,refund.updated --forward-to http://127.0.0.1:4242/api/payments/webhook
   ```

2. Create an ignored `.env.payments.local` in the project root. Set PAYMENT_MODE to stripe, STRIPE_SECRET_KEY to the sandbox secret key and STRIPE_WEBHOOK_SECRET to the signing secret from the listener. APP_URL defaults to http://localhost:5173. Set it to your actual local Vite origin if different. Keep credentials out of VITE_ variables, version control and logs.
3. Restart `npm run payments`. Request a new time, accept it as the coach and continue to Stripe as the player. Use [Stripe test payment methods](https://docs.stripe.com/testing). Confirm the receipt in Account after webhook delivery. Check duplicate delivery and a payment completed after the hold expires. Stripe Checkout can stay open beyond the app's deadline. Late success must refund the entire payment and leave the request expired.
4. To resume simulation, set PAYMENT_MODE to simulator and restart the payment process.

The server checks the [webhook signature](https://docs.stripe.com/webhooks/signature) over the raw body. It uses [idempotency keys](https://docs.stripe.com/api/idempotent_requests) for hosted sessions and [refunds](https://docs.stripe.com/api/refunds/create). If a refund request fails, redeliver the original signed event after resolving the error. Review unresolved refund_pending records in the sandbox. No live keys, payouts or production deployment are supported.

## Local test accounts

With local Supabase running and the development publishable key configured, run `npm run dev:accounts` and open [the test app](http://127.0.0.1:5174/). Use this exact address. The ordinary dev server can stay open separately. Choose **Sign in** or **Account**, then select a local test account. No password is required.

| Button | Email | What to check |
|---|---|---|
| Player | player@example.com | Request a time on Legend’s calendar, then check Account. |
| Applicant | applicant@example.com | Choose Become a coach to test an application with player access. |
| Coach · Legend | coach@example.com | Open Account to see incoming requests, accept or decline, manage availability and edit the listing. |
| Staff | staff@example.com | Review submitted listing revisions. The queue starts empty until a coach submits changes. |

Try Player → Coach → Player to follow one request. Use separate browser profiles for simultaneous views. Switching sessions discards unsaved edits. Saved coaches are shared within the browser. Changes persist in your local database, including approved listings.

Startup creates missing test identities and reuses marked accounts. Existing unmarked email addresses and conflicting coach assignments prevent setup. The server only accepts same-origin requests from the local machine. Anyone using this local test app can act as these accounts. Do not expose it through a tunnel. Stop it with Ctrl+C. The ordinary dev command and production build omit the switcher.

## Coach applications

Run `npm run backend:migrate` after pulling this step. In the local test app, open Sign in or Account, choose Applicant and select Become a coach. Regular players have the same option. Select a game and current rank, describe your experience and coaching approach, choose a region and time zone, and enter an hourly rate in USD. Optional HTTPS profile links go on separate lines.

Submission persists a private pending application. Reopen Account to check its status. A returned application displays feedback and lets the player edit and resubmit. Staff application review arrives in Step 3. Until then a submission remains pending. The existing staff listing queue only reviews edits from established coaches. Application tests use temporary accounts and simulate a return in the local database.
