-- BRASSAY AI MOVIE MAKER: core database schema
-- Apply in Supabase SQL Editor. Safe to run once on a new project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'customer' check (role in ('customer','owner','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.movie_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled BRASSAY Movie',
  idea text not null default '',
  genre text not null default 'Action',
  visual_style text not null default 'hollywood',
  duration text not null default '30 minutes',
  mode text not null default 'movie',
  project_data jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','planning','queued','processing','completed','failed','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists movie_projects_user_updated_idx on public.movie_projects(user_id, updated_at desc);

create table if not exists public.production_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.movie_projects(id) on delete set null,
  job_type text not null check (job_type in ('story','image','video','voice','render','export')),
  status text not null default 'queued' check (status in ('queued','processing','completed','failed','cancelled')),
  progress integer not null default 0 check (progress between 0 and 100),
  input_data jsonb not null default '{}'::jsonb,
  output_data jsonb not null default '{}'::jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists production_jobs_user_created_idx on public.production_jobs(user_id, created_at desc);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.movie_projects(id) on delete set null,
  job_id uuid references public.production_jobs(id) on delete set null,
  storage_bucket text not null,
  storage_path text not null,
  media_type text not null check (media_type in ('image','audio','video','subtitle','project')),
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(storage_bucket, storage_path)
);
create index if not exists media_assets_user_project_idx on public.media_assets(user_id, project_id);

create table if not exists public.credit_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  transaction_type text not null check (transaction_type in ('purchase','usage','refund','adjustment')),
  reference text,
  idempotency_key text not null unique,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists credit_transactions_user_created_idx on public.credit_transactions(user_id, created_at desc);

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'nardopay',
  provider_reference text unique,
  checkout_url text,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null,
  credits bigint not null check (credits > 0),
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled','refunded')),
  provider_payload jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payment_orders_user_created_idx on public.payment_orders(user_id, created_at desc);

-- Keep timestamps current.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists movie_projects_set_updated_at on public.movie_projects;
create trigger movie_projects_set_updated_at before update on public.movie_projects
for each row execute function public.set_updated_at();
drop trigger if exists production_jobs_set_updated_at on public.production_jobs;
create trigger production_jobs_set_updated_at before update on public.production_jobs
for each row execute function public.set_updated_at();
drop trigger if exists credit_wallets_set_updated_at on public.credit_wallets;
create trigger credit_wallets_set_updated_at before update on public.credit_wallets
for each row execute function public.set_updated_at();
drop trigger if exists payment_orders_set_updated_at on public.payment_orders;
create trigger payment_orders_set_updated_at before update on public.payment_orders
for each row execute function public.set_updated_at();

-- Create a customer profile and zero-credit wallet for every new auth user.
create or replace function public.handle_new_brassay_user()
returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.profiles(id, email, display_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'name', ''), 'customer')
  on conflict (id) do update set email = excluded.email;

  insert into public.credit_wallets(user_id, balance)
  values (new.id, 0)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_brassay on auth.users;
create trigger on_auth_user_created_brassay
after insert on auth.users
for each row execute function public.handle_new_brassay_user();

-- Credit changes are performed only by trusted server-side service-role code.
-- Idempotency prevents duplicate payment callbacks from crediting twice.
create or replace function public.apply_credit_transaction(
  p_user_id uuid,
  p_amount bigint,
  p_transaction_type text,
  p_idempotency_key text,
  p_reference text default null,
  p_description text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns public.credit_transactions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx public.credit_transactions;
  v_balance bigint;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  if p_amount = 0 or p_idempotency_key is null or length(trim(p_idempotency_key)) = 0 then
    raise exception 'valid amount and idempotency key required';
  end if;
  if p_transaction_type not in ('purchase','usage','refund','adjustment') then
    raise exception 'invalid transaction type';
  end if;

  insert into public.credit_wallets(user_id, balance)
  values (p_user_id, 0)
  on conflict (user_id) do nothing;

  insert into public.credit_transactions(user_id, amount, transaction_type, reference, idempotency_key, description, metadata)
  values (p_user_id, p_amount, p_transaction_type, p_reference, p_idempotency_key, p_description, coalesce(p_metadata, '{}'::jsonb))
  on conflict (idempotency_key) do nothing
  returning * into v_tx;

  if v_tx.id is null then
    select * into v_tx from public.credit_transactions where idempotency_key = p_idempotency_key;
    return v_tx;
  end if;

  update public.credit_wallets
  set balance = balance + p_amount
  where user_id = p_user_id and balance + p_amount >= 0
  returning balance into v_balance;

  if v_balance is null then
    delete from public.credit_transactions where id = v_tx.id;
    raise exception 'insufficient credits or invalid wallet';
  end if;
  return v_tx;
end;
$$;

revoke all on function public.apply_credit_transaction(uuid,bigint,text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.apply_credit_transaction(uuid,bigint,text,text,text,text,jsonb) to service_role;

-- Enable RLS on every customer-data table.
alter table public.profiles enable row level security;
alter table public.movie_projects enable row level security;
alter table public.production_jobs enable row level security;
alter table public.media_assets enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.payment_orders enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));

drop policy if exists "Users manage own projects" on public.movie_projects;
create policy "Users read own projects" on public.movie_projects for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create own projects" on public.movie_projects for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own projects" on public.movie_projects for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own projects" on public.movie_projects for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users read own jobs" on public.production_jobs;
create policy "Users read own jobs" on public.production_jobs for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users read own assets" on public.media_assets;
create policy "Users read own assets" on public.media_assets for select to authenticated using (user_id = (select auth.uid()));
create policy "Users register own assets" on public.media_assets for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "Users read own wallet" on public.credit_wallets;
create policy "Users read own wallet" on public.credit_wallets for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users read own credit history" on public.credit_transactions;
create policy "Users read own credit history" on public.credit_transactions for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users read own payment orders" on public.payment_orders;
create policy "Users read own payment orders" on public.payment_orders for select to authenticated using (user_id = (select auth.uid()));

-- No client-side insert/update/delete policies for wallets, ledger, jobs or payments.
-- Supabase service_role bypasses RLS and must never be exposed in browser code.
