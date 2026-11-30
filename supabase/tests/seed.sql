-- Two freelancers with one invoice and one client each; plus two workspaces sharing a name.
insert into auth.users values
  ('aaaaaaaa-0000-0000-0000-000000000001','alice@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000002','bob@example.com'),
  ('cccccccc-0000-0000-0000-000000000003','carol@example.com'),
  ('dddddddd-0000-0000-0000-000000000004','dan@example.com');
insert into public.workspace_profiles (user_id, workspace_name) values
  ('aaaaaaaa-0000-0000-0000-000000000001','Alice Studio'),
  ('bbbbbbbb-0000-0000-0000-000000000002','Bob Labs'),
  ('cccccccc-0000-0000-0000-000000000003','Twin Co'),
  ('dddddddd-0000-0000-0000-000000000004','Twin Co');
insert into public.clients (id, workspace_name, client_name, client_email) values
  ('11111111-0000-0000-0000-000000000001','Alice Studio','Acme','acme@example.com'),
  ('22222222-0000-0000-0000-000000000002','Bob Labs','Globex','globex@example.com'),
  ('33333333-0000-0000-0000-000000000003','Twin Co','Ambiguous','amb@example.com');
insert into public.invoice_drafts (id, owner_id, title, client_name, amount, client_id, splits, status) values
  ('a1a1a1a1-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Alice site','Acme',500,'11111111-0000-0000-0000-000000000001','[{"wallet":"0xsecret"}]','Sent'),
  ('a3a3a3a3-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','Alice draft','Acme',200,'11111111-0000-0000-0000-000000000001','[]','Draft'),
  ('b2b2b2b2-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002','Bob app','Globex',900,'22222222-0000-0000-0000-000000000002','[]','Sent');
