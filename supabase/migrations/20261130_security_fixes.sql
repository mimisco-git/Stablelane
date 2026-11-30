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
