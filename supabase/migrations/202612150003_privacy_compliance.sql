-- BRASSAY privacy controls: consent records and customer data requests.
-- Apply after the activity audit migration. Review retention periods with Sierra Leone counsel before launch.
create table if not exists public.privacy_consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  policy_version text not null,
  consent_type text not null check (consent_type in ('privacy_notice','terms_of_service','marketing')),
  accepted boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists privacy_consents_user_created_idx on public.privacy_consents(user_id, created_at desc);
alter table public.privacy_consents enable row level security;
drop policy if exists "Users read own privacy consents" on public.privacy_consents;
create policy "Users read own privacy consents" on public.privacy_consents for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.privacy_consents from anon, authenticated;
grant select on public.privacy_consents to authenticated;
grant insert, select on public.privacy_consents to service_role;
grant usage, select on sequence public.privacy_consents_id_seq to service_role;

create table if not exists public.privacy_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  request_type text not null check (request_type in ('access','correction','deletion')),
  details text,
  status text not null default 'received' check (status in ('received','in_review','fulfilled','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists privacy_requests_user_created_idx on public.privacy_requests(user_id, created_at desc);
create index if not exists privacy_requests_status_created_idx on public.privacy_requests(status, created_at desc);
alter table public.privacy_requests enable row level security;
drop policy if exists "Users read own privacy requests" on public.privacy_requests;
create policy "Users read own privacy requests" on public.privacy_requests for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Owners read all privacy requests" on public.privacy_requests;
create policy "Owners read all privacy requests" on public.privacy_requests for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role in ('owner','admin'))
);
revoke all on public.privacy_requests from anon, authenticated;
grant select on public.privacy_requests to authenticated;
grant insert, select, update on public.privacy_requests to service_role;
grant usage, select on sequence public.privacy_requests_id_seq to service_role;

-- Do not cascade-delete audit events when a customer account is removed. Existing activity_events
-- uses ON DELETE SET NULL so audit history can be retained without the user's identity.
