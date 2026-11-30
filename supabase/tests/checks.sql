\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.expect(ok boolean, label text) returns void language plpgsql as
$$ begin if not ok then raise exception 'FAIL: %', label; end if; raise notice 'ok: %', label; end $$;

-- ── Anonymous visitor (public anon key) ────────────────────────────────────
set role anon; select set_config('request.jwt.claim.sub', '', false);
select pg_temp.expect((select count(*) from public.invoice_drafts) = 0, 'anon cannot list invoices');
update public.invoice_drafts set amount = 1 where true;
select pg_temp.expect((public.get_public_invoice('a1a1a1a1-0000-0000-0000-000000000001') ->> 'title') = 'Alice site', 'anon reads one invoice via get_public_invoice');
select pg_temp.expect(not (public.get_public_invoice('a1a1a1a1-0000-0000-0000-000000000001') ? 'owner_id'), 'public invoice hides owner_id');
select pg_temp.expect(not (public.get_public_invoice('a1a1a1a1-0000-0000-0000-000000000001') ? 'splits'), 'public invoice hides splits');
select pg_temp.expect(public.get_public_invoice('00000000-0000-0000-0000-000000000000') is null, 'unknown invoice id returns null');
select pg_temp.expect((public.get_client_portal('11111111-0000-0000-0000-000000000001') -> 'client' ->> 'client_name') = 'Acme', 'anon reads client portal');
select pg_temp.expect(jsonb_array_length(public.get_client_portal('11111111-0000-0000-0000-000000000001') -> 'invoices') = 1, 'portal lists only that client''s sent invoices (no drafts)');
select pg_temp.expect(public.get_client_portal('33333333-0000-0000-0000-000000000003') is null, 'unowned (ambiguous) client portal is hidden');
select pg_temp.expect((select count(*) from public.clients) = 0, 'anon cannot list clients');
reset role;
select pg_temp.expect((select sum(amount) from public.invoice_drafts) = 1600, 'anon update changed nothing');

-- ── Alice, signed in ───────────────────────────────────────────────────────
set role authenticated; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
select pg_temp.expect((select count(*) from public.invoice_drafts) = 2 and not exists (select 1 from public.invoice_drafts where owner_id <> 'aaaaaaaa-0000-0000-0000-000000000001'), 'alice sees only her invoices');
select pg_temp.expect((select count(*) from public.clients) = 1, 'alice sees only her client');
select pg_temp.expect((select client_name from public.clients) = 'Acme', 'backfill gave Acme to alice');
update public.invoice_drafts set amount = 1 where id = 'b2b2b2b2-0000-0000-0000-000000000002';
delete from public.clients where id = '22222222-0000-0000-0000-000000000002';
insert into public.clients (workspace_name, client_name, client_email) values ('Alice Studio','NewCo','new@example.com');
select pg_temp.expect((select count(*) from public.clients) = 2, 'alice inserts a client without passing owner_id');
do $$ begin
  insert into public.clients (workspace_name, client_name, client_email, owner_id)
  values ('x','Spoof','s@example.com','bbbbbbbb-0000-0000-0000-000000000002');
  raise exception 'FAIL: alice inserted a client owned by bob';
exception when insufficient_privilege then raise notice 'ok: alice cannot insert a client owned by bob';
end $$;
do $$ begin
  perform public.public_invoice_fields(d) from public.invoice_drafts d;
  raise exception 'FAIL: helper function callable by authenticated';
exception when insufficient_privilege then raise notice 'ok: helper function not callable by API roles';
end $$;
reset role;
select pg_temp.expect((select amount from public.invoice_drafts where id = 'b2b2b2b2-0000-0000-0000-000000000002') = 900, 'alice could not edit bob''s invoice');
select pg_temp.expect((select count(*) from public.clients where id = '22222222-0000-0000-0000-000000000002') = 1, 'alice could not delete bob''s client');
select pg_temp.expect((select owner_id from public.clients where client_name = 'NewCo') = 'aaaaaaaa-0000-0000-0000-000000000001', 'new client defaulted to alice');
select pg_temp.expect((select owner_id from public.clients where id = '33333333-0000-0000-0000-000000000003') is null, 'ambiguous workspace name left unowned');

-- ── Server (service role) ──────────────────────────────────────────────────
set role service_role;
update public.invoice_drafts set escrow_status = 'funded', status = 'In escrow' where id = 'a1a1a1a1-0000-0000-0000-000000000001';
select pg_temp.expect((select escrow_status from public.invoice_drafts where id = 'a1a1a1a1-0000-0000-0000-000000000001') = 'funded', 'server can record funding');
update public.workspace_profiles set contact_email = 'alice@studio.test' where user_id = 'aaaaaaaa-0000-0000-0000-000000000001';
select pg_temp.expect(true, 'contact_email column exists and is writable');
reset role;

-- ── Milestone concerns ─────────────────────────────────────────────────────
reset role;
insert into public.milestone_concerns (invoice_id, milestone_index, message) values
  ('a1a1a1a1-0000-0000-0000-000000000001', 0, 'Logo files are missing the dark variant.'),
  ('b2b2b2b2-0000-0000-0000-000000000002', 0, 'The app crashes on launch for us.');
create or replace function pg_temp.denied(sql text) returns boolean language plpgsql as
$$ begin execute sql; return false; exception when insufficient_privilege then return true; end $$;

set role anon; select set_config('request.jwt.claim.sub', '', false);
select pg_temp.expect(pg_temp.denied('select count(*) from public.milestone_concerns'), 'anon cannot read concerns');
select pg_temp.expect(pg_temp.denied($q$insert into public.milestone_concerns (invoice_id, milestone_index, message) values ('a1a1a1a1-0000-0000-0000-000000000001', 0, 'spam spam spam')$q$), 'anon cannot write concerns');
reset role;

set role authenticated; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
select pg_temp.expect((select count(*) from public.milestone_concerns) = 1, 'alice sees only concerns on her invoices');
select pg_temp.expect(pg_temp.denied($q$insert into public.milestone_concerns (invoice_id, milestone_index, message) values ('a1a1a1a1-0000-0000-0000-000000000001', 0, 'self-written concern')$q$), 'signed-in users cannot insert concerns directly');
update public.milestone_concerns set resolved_at = now();
select pg_temp.expect(pg_temp.denied($q$update public.milestone_concerns set message = 'rewritten by owner'$q$), 'owner cannot rewrite the client''s message');
reset role;
select pg_temp.expect((select count(*) from public.milestone_concerns where resolved_at is not null) = 1, 'alice resolved hers, bob''s untouched');
