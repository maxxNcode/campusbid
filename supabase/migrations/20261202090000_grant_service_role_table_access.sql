-- Newer Supabase projects no longer grant tables in the public schema to the
-- API roles by default. On such a project service_role holds only REFERENCES,
-- TRIGGER and TRUNCATE, so the seed, the demo reset, the setup check and the
-- integration tests (which all use the service key) fail with "permission
-- denied". Older projects already had these grants, so this changes nothing
-- there.
--
-- Only service_role is granted here. It runs on the server side only (scripts
-- and tests, never in the browser) and bypasses row level security by design.
-- anon and authenticated keep exactly the privileges the earlier migrations
-- give them.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Tables and sequences added by later migrations get the same grant.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;
