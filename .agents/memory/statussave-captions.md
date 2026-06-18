---
name: StatusSave caption generation
description: Caption generator is template-based, not AI; OpenAI hook is wired but unused
---

The `POST /products/:id/generate-caption` route uses `generateTemplateCaption()` from `artifacts/api-server/src/lib/captionTemplates.ts`.

This generates Nigerian WhatsApp sales copy from a random template (5 variants). No OpenAI API call is made.

**Why:** User will connect OpenAI later. The template approach ships working captions now without requiring a key.

**How to upgrade:** Replace the `generateTemplateCaption()` call in `routes/products.ts` with an OpenAI chat completion using product title, price, description, and category as inputs. Gate it on `process.env.OPENAI_API_KEY` existing.
