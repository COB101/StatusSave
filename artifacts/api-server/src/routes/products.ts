import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "../middlewares/supabaseAuth";
import { db, productsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  ListProductsQueryParams,
} from "@workspace/api-zod";
import { generateTemplateCaption } from "../lib/captionTemplates";

const router: IRouter = Router();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .substring(0, 80);
}

async function generateUniqueSlug(base: string): Promise<string> {
  const baseSlug = slugify(base);
  let slug = baseSlug;
  let attempt = 0;
  while (true) {
    const [existing] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.slug, slug));
    if (!existing) return slug;
    attempt++;
    slug = `${baseSlug}-${attempt}`;
  }
}

function serializeProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    vendorId: p.vendorId,
    title: p.title,
    description: p.description,
    price: Number(p.price),
    currency: p.currency,
    imageUrl: p.imageUrl,
    slug: p.slug,
    category: p.category,
    isActive: p.isActive,
    isArchived: p.isArchived,
    aiCaption: p.aiCaption,
    viewCount: p.viewCount,
    whatsappClickCount: p.whatsappClickCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

router.get("/products", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const qp = ListProductsQueryParams.safeParse(req.query);
  const status = qp.success ? qp.data.status : undefined;
  const search = qp.success ? qp.data.search : undefined;

  const baseConditions = [eq(productsTable.vendorId, userId)];

  if (status === "active") {
    baseConditions.push(eq(productsTable.isArchived, false));
    baseConditions.push(eq(productsTable.isActive, true));
  } else if (status === "archived") {
    baseConditions.push(eq(productsTable.isArchived, true));
  } else {
    baseConditions.push(eq(productsTable.isArchived, false));
  }

  const products = await db
    .select()
    .from(productsTable)
    .where(and(...baseConditions))
    .orderBy(sql`${productsTable.createdAt} DESC`);

  const filtered = search
    ? products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()))
    : products;

  res.json(filtered.map(serializeProduct));
});

router.post("/products", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { title, description, price, currency, imageUrl, category, isActive } = parsed.data;
  const slug = await generateUniqueSlug(title);

  const [product] = await db
    .insert(productsTable)
    .values({
      vendorId: userId,
      title,
      description: description ?? null,
      price: String(price),
      currency: currency ?? "NGN",
      imageUrl: imageUrl ?? null,
      slug,
      category: category ?? null,
      isActive: isActive ?? true,
      isArchived: false,
    })
    .returning();

  res.status(201).json(serializeProduct(product));
});

router.get("/products/:id", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  const [product] = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)));

  if (!product) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeProduct(product));
});

router.patch("/products/:id", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { title, description, price, currency, imageUrl, category, isActive, aiCaption } = parsed.data;

  const [product] = await db
    .update(productsTable)
    .set({
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price: String(price) }),
      ...(currency !== undefined && { currency }),
      ...(imageUrl !== undefined && { imageUrl }),
      ...(category !== undefined && { category }),
      ...(isActive !== undefined && { isActive }),
      ...(aiCaption !== undefined && { aiCaption }),
    })
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)))
    .returning();

  if (!product) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeProduct(product));
});

router.delete("/products/:id", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  await db
    .delete(productsTable)
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)));

  res.json({ success: true });
});

router.post("/products/:id/duplicate", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  const [source] = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)));

  if (!source) { res.status(404).json({ error: "Not found" }); return; }

  const slug = await generateUniqueSlug(`${source.title}-copy`);
  const [copy] = await db
    .insert(productsTable)
    .values({
      vendorId: userId,
      title: `${source.title} (Copy)`,
      description: source.description,
      price: source.price,
      currency: source.currency,
      imageUrl: source.imageUrl,
      slug,
      category: source.category,
      isActive: false,
      isArchived: false,
      aiCaption: source.aiCaption,
    })
    .returning();

  res.status(201).json(serializeProduct(copy));
});

router.post("/products/:id/archive", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  const [product] = await db
    .update(productsTable)
    .set({ isArchived: true, isActive: false })
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)))
    .returning();

  if (!product) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeProduct(product));
});

router.post("/products/:id/restore", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  const [product] = await db
    .update(productsTable)
    .set({ isArchived: false, isActive: true })
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)))
    .returning();

  if (!product) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeProduct(product));
});

router.post("/products/:id/generate-caption", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = String(req.params.id);

  const [product] = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.id, id), eq(productsTable.vendorId, userId)));

  if (!product) { res.status(404).json({ error: "Not found" }); return; }

  const caption = generateTemplateCaption(product.title, Number(product.price), product.currency);

  await db
    .update(productsTable)
    .set({ aiCaption: caption })
    .where(eq(productsTable.id, product.id));

  res.json({ caption });
});

export default router;
