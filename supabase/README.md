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

First startup downloads the containers and runs migrations and the development seed. Later starts reuse the local database. Use `npm run backend:stop` to stop it. Run migrations after pulling new database changes. To restore missing sample rows in a local development database, run `docker exec -i supabase_db_gaming_coaching_app psql -U postgres -v ON_ERROR_STOP=1 < supabase/seed.sql`. Existing rows keep their edits. Sample dates eventually expire.

Development reads [published listings](http://127.0.0.1:54321/rest/v1/public_listings?order=display_order.asc,id.asc) from the local REST gateway. This stack includes Auth and excludes Studio. Restart older stacks with backend:stop and backend:start before migrating. The integration checks expect the eight original sample rows. The publication checks roll back their changes. The concurrency test commits an unpublished listing for a temporary coach and deletes both records in cleanup.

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

Run the migration before testing. Coaches with published listings can add future 60-minute sessions in Account using device-local time. Players see sessions on profiles in the selected search zone. Signed-in players request a time and check Account for the response. The coach can accept or decline there. Open schedules and profile availability refresh every 30 seconds. Reload the directory to see changes made by other users.

The seed imports future demo timestamps into session_slots. The directory derives next_at from available_sessions. Never use the legacy timestamp for booking. Payment is not implemented. Holds expire after 15 minutes or at session start. Reads exclude elapsed holds immediately. Future payment writes must lock the schedule and check both status and deadline.
