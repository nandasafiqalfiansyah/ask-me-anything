alter table certificates
  add column if not exists credential_id text;
