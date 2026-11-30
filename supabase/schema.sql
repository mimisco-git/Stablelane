-- Stablelane database schema
-- Run this in the Supabase SQL editor to set up the workspace.
-- Run this in the Supabase SQL editor.

create extension if not exists pgcrypto;

create table if not exists public.invoice_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled invoice',
  client_name text not null default 'Unnamed client',
  client_email text not null default '',
  amount numeric(18,2),
  currency text not null default 'USDC',
  payment_mode text not null default 'Milestone escrow',
  due_date date,
  reference text,
  description text,
  milestones jsonb not null default '[]'::jsonb,
  splits jsonb not null default '[]'::jsonb,
  status text not null default 'Draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.invoice_drafts enable row level security;

drop policy if exists "Users can view their own invoice drafts" on public.invoice_drafts;
create policy "Users can view their own invoice drafts"
on public.invoice_drafts
for select
using (auth.uid() = owner_id);

drop policy if exists "Users can insert their own invoice drafts" on public.invoice_drafts;
create policy "Users can insert their own invoice drafts"
on public.invoice_drafts
for insert
with check (auth.uid() = owner_id);

drop policy if exists "Users can update their own invoice drafts" on public.invoice_drafts;
create policy "Users can update their own invoice drafts"
on public.invoice_drafts
for update
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

drop policy if exists "Users can delete their own invoice drafts" on public.invoice_drafts;
create policy "Users can delete their own invoice drafts"
on public.invoice_drafts
for delete
using (auth.uid() = owner_id);

create or replace function public.set_invoice_drafts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_invoice_drafts_updated_at on public.invoice_drafts;
create trigger trg_invoice_drafts_updated_at
before update on public.invoice_drafts
for each row
execute function public.set_invoice_drafts_updated_at();


create table if not exists public.workspace_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_name text not null,
  role_type text not null default 'Freelancer',
  default_currency text not null default 'USDC',
  wallet_address text,
  created_at timestamptz not null default now()
);

alter table public.workspace_profiles enable row level security;

drop policy if exists "workspace_profiles_select_own" on public.workspace_profiles;
create policy "workspace_profiles_select_own"
on public.workspace_profiles
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "workspace_profiles_insert_own" on public.workspace_profiles;
create policy "workspace_profiles_insert_own"
on public.workspace_profiles
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "workspace_profiles_update_own" on public.workspace_profiles;
create policy "workspace_profiles_update_own"
on public.workspace_profiles
for update
to authenticated
using (auth.uid() = user_id);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_name text not null,
  client_name text not null,
  client_email text not null,
  client_wallet text,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;

drop policy if exists "clients_select_authenticated" on public.clients;
create policy "clients_select_authenticated"
on public.clients
for select
to authenticated
using (true);

drop policy if exists "clients_insert_authenticated" on public.clients;
create policy "clients_insert_authenticated"
on public.clients
for insert
to authenticated
with check (true);


alter table public.invoice_drafts
  add column if not exists client_id uuid,
  add column if not exists workspace_name text;


drop policy if exists "clients_delete_authenticated" on public.clients;
create policy "clients_delete_authenticated"
on public.clients
for delete
to authenticated
using (true);


alter table public.invoice_drafts
  add column if not exists escrow_status text not null default 'draft',
  add column if not exists escrow_address text,
  add column if not exists funding_tx_hash text,
  add column if not exists release_tx_hash text;


create table if not exists public.invoice_history_logs (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  detail text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

alter table public.invoice_history_logs enable row level security;

drop policy if exists "invoice_history_select_own" on public.invoice_history_logs;
create policy "invoice_history_select_own"
on public.invoice_history_logs
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "invoice_history_insert_own" on public.invoice_history_logs;
create policy "invoice_history_insert_own"
on public.invoice_history_logs
for insert
to authenticated
with check (auth.uid() = owner_id);


create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  member_name text not null,
  member_email text not null,
  role text not null default 'Operator',
  created_at timestamptz not null default now()
);

alter table public.workspace_members enable row level security;

drop policy if exists "workspace_members_select_own" on public.workspace_members;
create policy "workspace_members_select_own"
on public.workspace_members
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "workspace_members_insert_own" on public.workspace_members;
create policy "workspace_members_insert_own"
on public.workspace_members
for insert
to authenticated
with check (auth.uid() = owner_id);

drop policy if exists "workspace_members_delete_own" on public.workspace_members;
create policy "workspace_members_delete_own"
on public.workspace_members
for delete
to authenticated
using (auth.uid() = owner_id);


create table if not exists public.release_approval_requests (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  approver_email text not null,
  approver_role text not null default 'Operator',
  status text not null default 'Pending',
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

alter table public.release_approval_requests enable row level security;

drop policy if exists "release_approvals_select_own" on public.release_approval_requests;
create policy "release_approvals_select_own"
on public.release_approval_requests
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "release_approvals_insert_own" on public.release_approval_requests;
create policy "release_approvals_insert_own"
on public.release_approval_requests
for insert
to authenticated
with check (auth.uid() = owner_id);

drop policy if exists "release_approvals_update_own" on public.release_approval_requests;
create policy "release_approvals_update_own"
on public.release_approval_requests
for update
to authenticated
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);


create table if not exists public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  invite_email text not null,
  invite_role text not null default 'Operator',
  status text not null default 'Pending',
  invite_note text,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

alter table public.workspace_invitations enable row level security;

drop policy if exists "workspace_invitations_select_own" on public.workspace_invitations;
create policy "workspace_invitations_select_own"
on public.workspace_invitations
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "workspace_invitations_insert_own" on public.workspace_invitations;
create policy "workspace_invitations_insert_own"
on public.workspace_invitations
for insert
to authenticated
with check (auth.uid() = owner_id);

drop policy if exists "workspace_invitations_update_own" on public.workspace_invitations;
create policy "workspace_invitations_update_own"
on public.workspace_invitations
for update
to authenticated
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);


drop policy if exists "workspace_invitations_select_invited" on public.workspace_invitations;
create policy "workspace_invitations_select_invited"
on public.workspace_invitations
for select
to authenticated
using (lower(invite_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "workspace_invitations_update_invited" on public.workspace_invitations;
create policy "workspace_invitations_update_invited"
on public.workspace_invitations
for update
to authenticated
using (lower(invite_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
with check (lower(invite_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "workspace_members_select_member_email" on public.workspace_members;
create policy "workspace_members_select_member_email"
on public.workspace_members
for select
to authenticated
using (
  lower(member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or auth.uid() = owner_id
);

drop policy if exists "release_approvals_select_assigned" on public.release_approval_requests;
create policy "release_approvals_select_assigned"
on public.release_approval_requests
for select
to authenticated
using (
  auth.uid() = owner_id
  or lower(approver_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

drop policy if exists "release_approvals_update_assigned" on public.release_approval_requests;
create policy "release_approvals_update_assigned"
on public.release_approval_requests
for update
to authenticated
using (
  lower(approver_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or auth.uid() = owner_id
)
with check (
  lower(approver_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or auth.uid() = owner_id
);


create table if not exists public.workspace_audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workspace_name text not null,
  event_type text not null,
  title text not null,
  detail text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

alter table public.workspace_audit_events enable row level security;

drop policy if exists "workspace_audit_events_select_own" on public.workspace_audit_events;
create policy "workspace_audit_events_select_own"
on public.workspace_audit_events
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "workspace_audit_events_insert_own" on public.workspace_audit_events;
create policy "workspace_audit_events_insert_own"
on public.workspace_audit_events
for insert
to authenticated
with check (auth.uid() = owner_id);


create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workspace_name text not null,
  email_approvals boolean not null default true,
  email_invitations boolean not null default true,
  email_releases boolean not null default true,
  in_app_activity boolean not null default true,
  weekly_summary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

drop policy if exists "notification_preferences_select_own" on public.notification_preferences;
create policy "notification_preferences_select_own"
on public.notification_preferences
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "notification_preferences_insert_own" on public.notification_preferences;
create policy "notification_preferences_insert_own"
on public.notification_preferences
for insert
to authenticated
with check (auth.uid() = owner_id);

drop policy if exists "notification_preferences_update_own" on public.notification_preferences;
create policy "notification_preferences_update_own"
on public.notification_preferences
for update
to authenticated
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create or replace function public.set_notification_preferences_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_notification_preferences_updated_at on public.notification_preferences;
create trigger trg_notification_preferences_updated_at
before update on public.notification_preferences
for each row
execute function public.set_notification_preferences_updated_at();


create table if not exists public.settlement_ledger (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workspace_name text not null,
  invoice_id uuid,
  entry_type text not null default 'manual',
  amount numeric(18,2),
  currency text not null default 'USDC',
  tx_hash text,
  target_address text,
  note text,
  created_at timestamptz not null default now()
);

alter table public.settlement_ledger enable row level security;

drop policy if exists "settlement_ledger_select_own" on public.settlement_ledger;
create policy "settlement_ledger_select_own"
on public.settlement_ledger
for select
to authenticated
using (auth.uid() = owner_id);

drop policy if exists "settlement_ledger_insert_own" on public.settlement_ledger;
create policy "settlement_ledger_insert_own"
on public.settlement_ledger
for insert
to authenticated
with check (auth.uid() = owner_id);


alter table public.workspace_profiles
  add column if not exists linked_wallet_address text,
  add column if not exists linked_auth_methods jsonb not null default '[]'::jsonb;

create index if not exists idx_workspace_profiles_user_id on public.workspace_profiles(user_id);


alter table public.workspace_profiles
  add column if not exists linked_wallet_verified_at timestamptz;

-- Security fixes: owner-scoped clients and read-only public invoice access.
-- Same content as supabase/migrations/20261130_security_fixes.sql.

-- Stablelane security fixes (2026-11-30)
-- Run this once in the Supabase SQL editor on any database that already ran schema.sql.
-- It is safe to run more than once.
--
-- What it fixes:
--   1. invoice_drafts was readable and writable by anyone holding the public anon key.
--      Public pages now go through two read-only functions that return one invoice
--      (or one client's invoices) with a limited set of fields.
--      Escrow status is now written only by the server after checking the chain.
--   2. clients had no owner, and any signed-in user could read, add or delete every row.
--      Rows now belong to the user who created them.

-- ── 1. Remove the open invoice policies ─────────────────────────────────────────
drop policy if exists "Public can view invoices by id" on public.invoice_drafts;
drop policy if exists "Public can update escrow status" on public.invoice_drafts;

-- Columns the app already reads and writes but schema.sql never declared.
alter table public.invoice_drafts
  add column if not exists freelancer_wallet text;
alter table public.workspace_profiles
  add column if not exists contact_email text;

-- ── 2. Give clients an owner and scope every policy to it ───────────────────────
alter table public.clients
  add column if not exists owner_id uuid references auth.users(id) on delete cascade;

alter table public.clients
  alter column owner_id set default auth.uid();

-- Backfill: assign each existing client to the user whose workspace has the same name,
-- but only where exactly one workspace has that name. Anything ambiguous stays
-- unowned (invisible to everyone) so it is never handed to the wrong user.
update public.clients c
set owner_id = wp.user_id
from public.workspace_profiles wp
where c.owner_id is null
  and wp.workspace_name = c.workspace_name
  and (select count(*) from public.workspace_profiles w2
       where w2.workspace_name = c.workspace_name) = 1;

create index if not exists idx_clients_owner_id on public.clients(owner_id);

drop policy if exists "clients_select_authenticated" on public.clients;
drop policy if exists "clients_insert_authenticated" on public.clients;
drop policy if exists "clients_update_authenticated" on public.clients;
drop policy if exists "clients_delete_authenticated" on public.clients;
drop policy if exists "clients_select_own" on public.clients;
drop policy if exists "clients_insert_own" on public.clients;
drop policy if exists "clients_update_own" on public.clients;
drop policy if exists "clients_delete_own" on public.clients;

create policy "clients_select_own" on public.clients
for select to authenticated using (auth.uid() = owner_id);

create policy "clients_insert_own" on public.clients
for insert to authenticated with check (auth.uid() = owner_id);

create policy "clients_update_own" on public.clients
for update to authenticated
using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "clients_delete_own" on public.clients
for delete to authenticated using (auth.uid() = owner_id);

-- ── 3. Read-only public access for the payment, status and client portal pages ─
-- The fields a client may see. Leaves out owner_id, splits (collaborator wallets)
-- and anything else internal.
create or replace function public.public_invoice_fields(d public.invoice_drafts)
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'id', d.id,
    'title', d.title,
    'workspace_name', d.workspace_name,
    'client_name', d.client_name,
    'client_email', d.client_email,
    'amount', d.amount,
    'currency', d.currency,
    'payment_mode', d.payment_mode,
    'due_date', d.due_date,
    'reference', d.reference,
    'description', d.description,
    'milestones', d.milestones,
    'status', d.status,
    'escrow_status', d.escrow_status,
    'escrow_address', d.escrow_address,
    'funding_tx_hash', d.funding_tx_hash,
    'release_tx_hash', d.release_tx_hash,
    'freelancer_wallet', d.freelancer_wallet,
    'created_at', d.created_at
  );
$$;

create or replace function public.get_public_invoice(p_invoice_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select public.public_invoice_fields(d)
  from public.invoice_drafts d
  where d.id = p_invoice_id;
$$;

create or replace function public.get_client_portal(p_client_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'client', jsonb_build_object(
      'id', c.id,
      'client_name', c.client_name,
      'client_email', c.client_email,
      'client_wallet', c.client_wallet,
      'notes', null
    ),
    'invoices', coalesce((
      select jsonb_agg(public.public_invoice_fields(d) order by d.created_at desc)
      from public.invoice_drafts d
      where d.client_id = c.id and d.owner_id = c.owner_id
        and coalesce(d.status, 'Draft') <> 'Draft'
    ), '[]'::jsonb)
  )
  from public.clients c
  where c.id = p_client_id and c.owner_id is not null;
$$;

revoke all on function public.public_invoice_fields(public.invoice_drafts) from public, anon, authenticated;
revoke all on function public.get_public_invoice(uuid) from public;
revoke all on function public.get_client_portal(uuid) from public;
grant execute on function public.get_public_invoice(uuid) to anon, authenticated;
grant execute on function public.get_client_portal(uuid) to anon, authenticated;

-- ── Milestone concerns (also in migrations/20261201_milestone_concerns.sql) ──
create table if not exists public.milestone_concerns (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoice_drafts(id) on delete cascade,
  milestone_index integer not null check (milestone_index between 0 and 99),
  message text not null check (char_length(message) between 10 and 2000),
  reply_email text check (reply_email is null or char_length(reply_email) <= 254),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_milestone_concerns_invoice on public.milestone_concerns (invoice_id, created_at desc);

alter table public.milestone_concerns enable row level security;

drop policy if exists "Owners read concerns on their invoices" on public.milestone_concerns;
create policy "Owners read concerns on their invoices" on public.milestone_concerns
  for select to authenticated
  using (exists (select 1 from public.invoice_drafts d where d.id = invoice_id and d.owner_id = auth.uid()));

drop policy if exists "Owners resolve concerns on their invoices" on public.milestone_concerns;
create policy "Owners resolve concerns on their invoices" on public.milestone_concerns
  for update to authenticated
  using (exists (select 1 from public.invoice_drafts d where d.id = invoice_id and d.owner_id = auth.uid()))
  with check (exists (select 1 from public.invoice_drafts d where d.id = invoice_id and d.owner_id = auth.uid()));

-- Owners may only change resolved_at; everything the client wrote stays as written.
revoke update on public.milestone_concerns from authenticated;
grant update (resolved_at) on public.milestone_concerns to authenticated;
grant select on public.milestone_concerns to authenticated;
revoke all on public.milestone_concerns from anon;
