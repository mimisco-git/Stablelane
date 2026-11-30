-- Milestone concerns: a client tells the freelancer something is wrong with a delivered milestone.
-- Rows are inserted only by the server route /api/invoices/[id]/concerns (service role), after it
-- checks on-chain that the milestone was requested. Freelancers read and resolve concerns on their
-- own invoices. Nobody else can read them. Safe to run more than once.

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
