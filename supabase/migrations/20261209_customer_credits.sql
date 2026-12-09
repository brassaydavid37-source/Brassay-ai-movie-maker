-- BRASSAY customer credit wallet and verified-payment ledger.
-- Run this once in Supabase SQL Editor before enabling customer checkout.

create table if not exists public.brassay_credit_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 250 check (balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brassay_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  reason text not null,
  reference_id text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.brassay_credit_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  credits integer not null check (credits > 0),
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  checkout_session_id text unique,
  transaction_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists brassay_credit_orders_user_created_idx
  on public.brassay_credit_orders(user_id, created_at desc);

alter table public.brassay_credit_wallets enable row level security;
alter table public.brassay_credit_ledger enable row level security;
alter table public.brassay_credit_orders enable row level security;

revoke all on public.brassay_credit_wallets, public.brassay_credit_ledger, public.brassay_credit_orders from anon, authenticated;
grant all on public.brassay_credit_wallets, public.brassay_credit_ledger, public.brassay_credit_orders to service_role;

-- No direct client writes or reads. All access is through authenticated server routes
-- using the Supabase service-role key. This prevents browser-side balance manipulation.

create or replace function public.brassay_grant_signup_credits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.brassay_credit_wallets(user_id, balance)
  values (new.id, 250)
  on conflict (user_id) do nothing;

  insert into public.brassay_credit_ledger(user_id, amount, reason, reference_id)
  values (new.id, 250, 'signup_bonus', 'signup:' || new.id::text)
  on conflict (reference_id) do nothing;

  return new;
end;
$$;

drop trigger if exists brassay_auth_user_signup_credits on auth.users;
create trigger brassay_auth_user_signup_credits
after insert on auth.users
for each row execute function public.brassay_grant_signup_credits();

create or replace function public.brassay_fulfill_credit_order(
  p_checkout_session_id text,
  p_transaction_id text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_credits integer;
begin
  if coalesce(p_checkout_session_id, '') = '' or coalesce(p_transaction_id, '') = '' then
    return false;
  end if;

  update public.brassay_credit_orders
  set status = 'paid',
      transaction_id = p_transaction_id,
      paid_at = now()
  where checkout_session_id = p_checkout_session_id
    and status = 'pending'
    and transaction_id is null
  returning user_id, credits into v_user_id, v_credits;

  if v_user_id is null then
    return exists (
      select 1 from public.brassay_credit_orders
      where checkout_session_id = p_checkout_session_id
        and status = 'paid'
        and transaction_id = p_transaction_id
    );
  end if;

  insert into public.brassay_credit_wallets(user_id, balance)
  values (v_user_id, 0)
  on conflict (user_id) do nothing;

  update public.brassay_credit_wallets
  set balance = balance + v_credits,
      updated_at = now()
  where user_id = v_user_id;

  insert into public.brassay_credit_ledger(user_id, amount, reason, reference_id)
  values (v_user_id, v_credits, 'nardopay_purchase', 'nardopay:' || p_transaction_id);

  return true;
end;
$$;

revoke all on function public.brassay_fulfill_credit_order(text, text) from public, anon, authenticated;
grant execute on function public.brassay_fulfill_credit_order(text, text) to service_role;
