# StatusSave

A mobile-first SaaS for Nigerian WhatsApp/Instagram vendors to upload products, get permanent product pages, share to WhatsApp Status, and receive orders via WhatsApp.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Deployment

### Required environment variables (production)

Set these in the Replit Secrets panel before deploying:

| Variable | Value | Notes |
|----------|-------|-------|
| `ALLOWED_ORIGIN` | `https://<your-app>.replit.app` | The exact origin of your deployed frontend. Controls which domain the API accepts cross-origin requests from. **Required in production** — without it the API falls back to reflecting all origins (dev mode). |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` | Server-side Supabase URL |
| `SUPABASE_ANON_KEY` | `eyJ...` | Server-side anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | Server-side service role key |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Client-side Supabase URL |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` | Client-side anon key |
| `DATABASE_URL` | `postgresql://...` | Postgres connection string |
| `SESSION_SECRET` | random 32+ char string | Session signing secret |

### ALLOWED_ORIGIN setup

1. Deploy the app once to get your `.replit.app` domain (shown in the deployment panel)
2. Add `ALLOWED_ORIGIN` in Secrets: `https://<your-app>.replit.app`
3. If using a custom domain: set `ALLOWED_ORIGIN` to that domain instead (e.g. `https://statusave.com`)
4. Redeploy — the API server will log `ALLOWED_ORIGIN not set` on startup if it is missing

### Pre-deployment checklist

- [ ] Run `supabase-add-preferred-currency.sql` in Supabase SQL Editor (one-time migration)
- [ ] All 8 environment variables above are set in Replit Secrets
- [ ] `ALLOWED_ORIGIN` matches the exact deployed domain (no trailing slash)
- [ ] Supabase Auth → Email → "Confirm email" is enabled
- [ ] Supabase Storage bucket `product-images` exists with public-read policy

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite (`artifacts/statussave`, previewPath `/`)
- API: Express 5 (`artifacts/api-server`, previewPath `/api`)
- DB: PostgreSQL + Drizzle ORM
- Auth: Supabase Auth (`@supabase/supabase-js` both client and server)
- Storage: Replit Object Storage (`@google-cloud/storage`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API routes
- `lib/api-zod/src/generated/` — generated Zod schemas
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/db/src/schema/` — Drizzle ORM table definitions
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/statussave/src/pages/` — React page components
- `artifacts/statussave/src/pages/dashboard/` — authenticated vendor pages
- `artifacts/statussave/src/pages/store.tsx` — public storefront
- `artifacts/statussave/src/pages/product.tsx` — public product page

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Zod schemas + React Query hooks via Orval codegen. Run codegen after any spec change.
- **Supabase auth**: Bearer token on API calls. Frontend calls `supabase.auth.getSession()` and `setAuthTokenGetter` wires the token into every API request. Server middleware verifies the Bearer token via `supabase.auth.getUser(token)` and attaches `req.userId`.
- **Caption generator**: Template-based (no OpenAI) — generates Nigerian sales copy. AI integration can be added later via `OPENAI_API_KEY`.
- **Product slugs**: Auto-generated from title, de-duplicated with a numeric suffix. Slugs are permanent product page identifiers.
- **Express 5 params**: `req.params.id` types as `string | string[]` — always use `String(req.params.id)` before passing to Drizzle `eq()`.

## Product

- **Vendor dashboard**: Upload products, manage inventory, view analytics (views, WhatsApp clicks, conversion rate), generate sales captions
- **Public store**: `/store/:storeSlug` — shareable storefront for each vendor
- **Public product**: `/product/:slug` — permanent product page with WhatsApp order button, share feature, view tracking
- **Analytics**: Track product views and WhatsApp order taps; conversion rate = clicks / views

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing `lib/api-spec/openapi.yaml`, run `pnpm --filter @workspace/api-spec run codegen`
- After changing `lib/db/src/schema/`, run `pnpm run typecheck:libs` then `pnpm --filter @workspace/db run push`
- Supabase env vars needed: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (frontend), `SUPABASE_URL` + `SUPABASE_ANON_KEY` (backend)
- `RequestUploadUrlBody` has `{ fileName, contentType }` (no `size` field)
- Object storage images are served at `/api/storage/objects/<objectPath>` — strip any leading `/objects/` from the stored path before constructing the URL

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
