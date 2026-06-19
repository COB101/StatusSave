---
name: StatusSave image URL pattern
description: Images stored as Supabase Storage objectPaths; use getImageUrl() helper for display URLs.
---

Images are stored as object paths like `userId/uuid.jpg` in the `product-images` Supabase Storage bucket (public bucket).

**Display URLs:** Use `getImageUrl(objectPath)` from `artifacts/statussave/src/lib/imageUrl.ts`. Builds `${VITE_SUPABASE_URL}/storage/v1/object/public/product-images/${clean}` — served directly from Supabase CDN.

**Upload flow:** Frontend calls `POST /api/storage/uploads/request-url` → gets a signed upload URL → `PUT` file directly to Supabase Storage → stores the returned `objectPath` in the product/profile record.

**Why:** Supabase CDN is faster and doesn't hit the Express server. The `/api/storage/objects/*` proxy route still exists as fallback.

**Gotcha:** `getImageUrl` strips any leading `/objects/` prefix from stored paths. Old pattern `\`/api/storage/objects/${p.replace(/^\/objects\//, "")}\`` is replaced everywhere with `getImageUrl(p)`.
