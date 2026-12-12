begin;
create role shopsted_runtime login nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create schema app;
revoke all on schema app from public, anon, authenticated;
grant usage on schema app to shopsted_runtime;
commit;
