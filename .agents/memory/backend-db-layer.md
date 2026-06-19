---
name: StatusSave backend DB layer
description: All API routes use Supabase JS client (supabaseAdmin); Drizzle ORM and Replit Postgres are fully removed.
---

`artifacts/api-server/src/lib/supabase.ts` exports:
- `supabaseAdmin` — service-role client, bypasses RLS, used in all route handlers
- `supabaseForUser(token)` — anon-key client with user Bearer token header, for user-scoped ops
- `STORAGE_BUCKET = "product-images"`

**Why:** Direct Postgres connections to Supabase are blocked from Replit (see supabase-migration.md). Supabase JS REST API works fine over HTTPS.

**How to apply:** All new routes should import from `../lib/supabase` not `@workspace/db`. Use `supabaseAdmin.from("table").select/insert/update/delete`. Column names in Supabase are snake_case; serialize to camelCase in route response.
