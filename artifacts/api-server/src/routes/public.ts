import { Router, type IRouter, type Request, type Response } from "express";
import {
  db,
  productsTable,
  profilesTable,
  productViewsTable,
  whatsappClicksTable,
} from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const router: IRouter = Router();

function serializePublicProduct(
  p: typeof productsTable.$inferSelect,
  profile?: typeof profilesTable.$inferSelect | null
) {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    price: Number(p.price),
    currency: p.currency,
    imageUrl: p.imageUrl,
    slug: p.slug,
    category: p.category,
    aiCaption: p.aiCaption,
    vendorName: profile?.storeName ?? profile?.fullName ?? null,
    vendorWhatsapp: profile?.whatsappNumber ?? null,
    storeSlug: profile?.storeSlug ?? null,
    viewCount: p.viewCount,
    whatsappClickCount: p.whatsappClickCount,
  };
}

router.get("/public/store/:storeSlug", async (req: Request, res: Response) => {
  const storeSlug = String(req.params.storeSlug);
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.storeSlug, storeSlug));

  if (!profile) { res.status(404).json({ error: "Store not found" }); return; }

  const products = await db
    .select({ id: productsTable.id })
    .from(productsTable)
    .where(
      and(
        eq(productsTable.vendorId, profile.userId),
        eq(productsTable.isActive, true),
        eq(productsTable.isArchived, false)
      )
    );

  res.json({
    storeName: profile.storeName ?? profile.fullName ?? profile.storeSlug,
    storeSlug: profile.storeSlug,
    whatsappNumber: profile.whatsappNumber,
    avatarUrl: profile.avatarUrl,
    productCount: products.length,
  });
});

router.get("/public/store/:storeSlug/products", async (req: Request, res: Response) => {
  const storeSlug = String(req.params.storeSlug);
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.storeSlug, storeSlug));

  if (!profile) { res.status(404).json({ error: "Store not found" }); return; }

  const products = await db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.vendorId, profile.userId),
        eq(productsTable.isActive, true),
        eq(productsTable.isArchived, false)
      )
    )
    .orderBy(sql`${productsTable.createdAt} DESC`);

  res.json(products.map((p) => serializePublicProduct(p, profile)));
});

router.get("/public/product/:slug", async (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  const [product] = await db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.slug, slug),
        eq(productsTable.isActive, true),
        eq(productsTable.isArchived, false)
      )
    );

  if (!product) { res.status(404).json({ error: "Not found" }); return; }

  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, product.vendorId));

  res.json(serializePublicProduct(product, profile));
});

router.post("/public/product/:slug/track-view", async (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  const [product] = await db
    .select({ id: productsTable.id })
    .from(productsTable)
    .where(eq(productsTable.slug, slug));

  if (!product) { res.json({ success: false }); return; }

  const visitorIp =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ??
    req.socket.remoteAddress ??
    null;

  await Promise.all([
    db.insert(productViewsTable).values({ productId: product.id, visitorIp }),
    db
      .update(productsTable)
      .set({ viewCount: sql`${productsTable.viewCount} + 1` })
      .where(eq(productsTable.id, product.id)),
  ]);

  res.json({ success: true });
});

router.post("/public/product/:slug/track-whatsapp", async (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  const [product] = await db
    .select({ id: productsTable.id })
    .from(productsTable)
    .where(eq(productsTable.slug, slug));

  if (!product) { res.json({ success: false }); return; }

  await Promise.all([
    db.insert(whatsappClicksTable).values({ productId: product.id }),
    db
      .update(productsTable)
      .set({ whatsappClickCount: sql`${productsTable.whatsappClickCount} + 1` })
      .where(eq(productsTable.id, product.id)),
  ]);

  res.json({ success: true });
});

export default router;
