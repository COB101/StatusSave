---
name: Express 5 params typing
description: req.params values in Express 5 type as string | string[], which breaks Drizzle eq() calls
---

In Express 5 with TypeScript, `req.params` values are typed as `string | string[]` (not just `string`). This causes a TS error when passed directly to Drizzle's `eq()` which expects `string | SQLWrapper`.

**Why:** Express 5 changed the params type to allow arrays. Drizzle doesn't accept string[].

**How to apply:** Always use `String(req.params.id)` (or whatever param name) before passing to Drizzle queries. Do this for every route param in every route file.

```ts
const id = String(req.params.id);
const [row] = await db.select().from(table).where(eq(table.id, id));
```
