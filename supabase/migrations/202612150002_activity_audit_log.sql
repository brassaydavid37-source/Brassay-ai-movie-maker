-- BRASSAY activity audit trail
create table if not exists public.activity_events (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_name text not null check (event_name ~ '^[a-z][a-z0-9_.-]{1,99}$'),
  category text not null check (category in ('auth','project','production','media','billing','credits','account','admin','security')),
  entity_type text,
  entity_id text,
  outcome text not null default 'success' check (outcome in ('success','failure','denied','pending')),
  source text not null default 'app' check (source in ('app','api','worker','webhook','admin','system')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_actor_created_idx
  on public.activity_events(actor_user_id, created_at desc);
create index if not exists activity_events_category_created_idx
  on public.activity_events(category, created_at desc);
create index if not exists activity_events_name_created_idx
  on public.activity_events(event_name, created_at desc);

alter table public.activity_events enable row level security;

drop policy if exists "Users read own activity" on public.activity_events;
create policy "Users read own activity"
  on public.activity_events for select to authenticated
  using (actor_user_id = (select auth.uid()));

drop policy if exists "Owners read all activity" on public.activity_events;
create policy "Owners read all activity"
  on public.activity_events for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('owner','admin')
    )
  );

-- No client insert/update/delete policies: only trusted server-side code may write.
revoke all on public.activity_events from anon, authenticated;
grant select on public.activity_events to authenticated;
grant usage, select on sequence public.activity_events_id_seq to service_role;
grant insert, select on public.activity_events to service_role;

-- Append-only writer. Only service_role can call it.
create or replace function public.log_activity(
  p_actor_user_id uuid,
  p_event_name text,
  p_category text,
  p_entity_type text default null,
  p_entity_id text default null,
  p_outcome text default 'success',
  p_source text default 'app',
  p_metadata jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  if p_event_name !~ '^[a-z][a-z0-9_.-]{1,99}$' then
    raise exception 'invalid event name';
  end if;
  if p_category not in ('auth','project','production','media','billing','credits','account','admin','security') then
    raise exception 'invalid activity category';
  end if;
  if p_outcome not in ('success','failure','denied','pending') then
    raise exception 'invalid outcome';
  end if;
  if p_source not in ('app','api','worker','webhook','admin','system') then
    raise exception 'invalid source';
  end if;

  -- Metadata must be a small, curated summary; never pass secrets or raw request bodies.
  if pg_column_size(coalesce(p_metadata, '{}'::jsonb)) > 4096 then
    raise exception 'activity metadata too large';
  end if;

  insert into public.activity_events(
    actor_user_id, event_name, category, entity_type, entity_id,
    outcome, source, metadata
  ) values (
    p_actor_user_id, p_event_name, p_category, p_entity_type, p_entity_id,
    p_outcome, p_source, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.log_activity(uuid,text,text,text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.log_activity(uuid,text,text,text,text,text,text,jsonb) to service_role;

-- Audit records are append-only: no UPDATE or DELETE policies are provided.
