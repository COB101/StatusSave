---
name: Supabase DB migration from Replit
description: Postgres connections to Supabase are blocked from Replit's sandbox; migration SQL must be run manually.
---

Replit's sandbox blocks outbound TCP on ports 5432 and 6543 (both session and transaction pooler). All three connection variants fail: `aws-0-us-east-1.pooler.supabase.com:5432`, `aws-0-us-east-1.pooler.supabase.com:6543`, and `db.<ref>.supabase.co:5432`.

**Why:** Replit sandboxes restrict outbound Postgres connections to external hosts.

**How to apply:** Keep a `supabase-migration.sql` at the project root. When schema changes are needed, update that file and instruct the user to run it in Supabase Dashboard → SQL Editor → New Query. Do not attempt to connect via `pg`, `psql`, or Drizzle migrate from within the Replit container.

The Supabase Management REST API (`api.supabase.com/v1/projects/.../database/query`) requires a personal access token (PAT), not the service_role JWT — so that path also requires user action.
