---
name: StatusSave storage URL pattern
description: How object storage paths are stored and displayed in StatusSave
---

Object storage paths in StatusSave:
- The `objectPath` returned by `useRequestUploadUrl()` is stored directly in the DB as `imageUrl`
- The path may look like `/objects/some-uuid` or just `some-uuid`

**Display URL construction:**
```tsx
src={`/api/storage/objects/${objectPath.replace(/^\/objects\//, "")}`}
```

Strip any leading `/objects/` prefix before appending to the base URL.

**Why:** The objectStorage service returns paths with `/objects/` prefix, but the route handler at `/storage/objects/*path` strips that prefix via its wildcard. Double-including it causes 404s.
