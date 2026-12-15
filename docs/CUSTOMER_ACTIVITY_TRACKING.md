# BRASSAY customer activity tracking rollout

## What is connected in this code change

- An authenticated server endpoint verifies the Supabase session before writing activity.
- Actor identity is taken from the verified Supabase user, not from client input.
- The activity RPC writes through the service role; the service-role key is never sent to the browser.
- The owner-only endpoint checks the signed-in email against `BRASSAY_OWNER_EMAIL` before returning the latest 100 events.
- The owner page contains a Customer Activity Monitor.
- Current browser events recorded: successful owner sign-in, movie story/character planning request success, project import/export, and NardoPay checkout-link creation.

## Required Supabase setup

1. Apply the core database migration first: `supabase/migrations/202612150001_brassay_core_database.sql`.
2. Apply the activity migration second: `supabase/migrations/202612150002_activity_audit_log.sql`.
3. Confirm both migrations complete successfully in the Supabase SQL Editor.

## Required Vercel environment variables

Set these for Production (and Preview if testing there):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the existing anon-key fallback)
- `BRASSAY_OWNER_EMAIL`
- `SUPABASE_SERVICE_ROLE_KEY`

Important: `SUPABASE_SERVICE_ROLE_KEY` must be a server-only Vercel environment variable. Never prefix it with `NEXT_PUBLIC_`, never put it in client code, and never share it in chat or commit it to GitHub. Redeploy after changing environment variables.

## Current scope and limitations

This is the first connected activity feed, not yet a complete audit of every possible customer action. Production worker completion/failure, MP4 downloads, media upload/deletion, customer sign-up, failed sign-in, credit ledger changes, and verified payment webhooks must be instrumented at their trusted server-side success/failure points. The current NardoPay route only creates a checkout link; a redirect is not proof of payment, so it must not be logged as a successful payment or used to issue credits.

The customer UI should disclose activity logging in its privacy notice. Do not record passwords, access tokens, API keys, service-role keys, full payment details, raw request bodies, private story text, or media contents. Use data minimization and a clear retention policy.

## Verification checklist

- [ ] Both SQL migrations applied to the correct Supabase project.
- [ ] Server-only `SUPABASE_SERVICE_ROLE_KEY` set in Vercel.
- [ ] `BRASSAY_OWNER_EMAIL` matches the owner account.
- [ ] New deployment succeeds.
- [ ] Sign in as owner and confirm the Customer Activity Monitor loads.
- [ ] Generate a movie plan and confirm a `production.story_started` event appears.
- [ ] Export/import a project and confirm corresponding events appear.
- [ ] Sign in as a customer and confirm they cannot call the owner activity endpoint.
