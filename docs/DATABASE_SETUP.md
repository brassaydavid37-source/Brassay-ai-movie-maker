# BRASSAY database setup

The core schema migration is at:
`supabase/migrations/202612150001_brassay_core_database.sql`

## Apply it to the live Supabase project

1. Open the BRASSAY project in the Supabase dashboard.
2. Open **SQL Editor** and create a new query.
3. Copy the complete migration file from this repository and paste it into the SQL Editor.
4. Run it once. Confirm that the seven tables exist under **Table Editor**:
   - `profiles`
   - `movie_projects`
   - `production_jobs`
   - `media_assets`
   - `credit_wallets`
   - `credit_transactions`
   - `payment_orders`
5. In SQL Editor, promote the verified studio-owner account. Replace the email below with the exact email used for BRASSAY owner sign-in:

```sql
update public.profiles
set role = 'owner', updated_at = now()
where lower(email) = lower('YOUR_OWNER_EMAIL_HERE');
```

Check that exactly one row was updated. Do not expose or paste a service-role key into the browser.

## Security model

- Row Level Security is enabled on all seven tables.
- Customers can read only their own profile, projects, jobs, assets, wallet, credit history and payment orders.
- Customers can create/update/delete only their own movie projects.
- Customers cannot directly change wallet balances, credit transactions, production jobs or payment status.
- The `apply_credit_transaction` RPC is executable only by the Supabase `service_role`; it requires a unique idempotency key and rejects spending below zero.
- A new Supabase Auth user automatically receives a customer profile and a zero-credit wallet.

## Important remaining integrations

Applying this migration creates the live schema, but does not by itself connect every screen to it. The app still needs server-side project CRUD, trusted production-job updates, and a verified NardoPay payment callback before paid credits can safely be issued. A checkout redirect alone is not proof of payment. Configure private Supabase Storage buckets and owner/customer authorization before storing generated media.

Required Vercel environment variables must be set using the current Supabase project values. Keep the service-role key server-only; never prefix it with `NEXT_PUBLIC_`.
