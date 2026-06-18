import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "../middlewares/supabaseAuth";
import { db, productsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { GetAnalyticsSummaryQueryParams, GetTopProductsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

function getPeriodDate(period?: string): Date | null {
  if (period === "7d") {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d;
  }
  if (period === "30d") {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d;
  }
  return null;
}

router.get("/analytics/summary", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const qp = GetAnalyticsSummaryQueryParams.safeParse(req.query);
  const period = qp.success ? qp.data.period : undefined;
  const since = getPeriodDate(period);

  const allProducts = await db.select({
    isActive: productsTable.isActive,
    isArchived: productsTable.isArchived,
    viewCount: productsTable.viewCount,
    whatsappClickCount: productsTable.whatsappClickCount,
    createdAt: productsTable.createdAt,
  }).from(productsTable).where(eq(productsTable.vendorId, userId));

  const relevant = since
    ? allProducts.filter((p) => p.createdAt >= since)
    : allProducts;

  const nonArchived = allProducts.filter((p) => !p.isArchived);
  const totalProducts = nonArchived.length;
  const activeProducts = nonArchived.filter((p) => p.isActive).length;

  const totalViews = relevant.reduce((sum, p) => sum + p.viewCount, 0);
  const totalWhatsappClicks = relevant.reduce((sum, p) => sum + p.whatsappClickCount, 0);
  const conversionRate = totalViews > 0 ? Math.round((totalWhatsappClicks / totalViews) * 100 * 10) / 10 : 0;

  res.json({ totalProducts, activeProducts, totalViews, totalWhatsappClicks, conversionRate });
});

router.get("/analytics/top-products", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const qp = GetTopProductsQueryParams.safeParse(req.query);
  const period = qp.success ? qp.data.period : undefined;
  const limit = (qp.success && qp.data.limit) ? qp.data.limit : 10;
  const since = getPeriodDate(period);

  const products = await db.select({
    id: productsTable.id,
    title: productsTable.title,
    slug: productsTable.slug,
    imageUrl: productsTable.imageUrl,
    viewCount: productsTable.viewCount,
    whatsappClickCount: productsTable.whatsappClickCount,
    createdAt: productsTable.createdAt,
  }).from(productsTable).where(
    and(eq(productsTable.vendorId, userId), eq(productsTable.isArchived, false))
  ).orderBy(sql`${productsTable.viewCount} DESC`).limit(limit);

  const filtered = since ? products.filter((p) => p.createdAt >= since) : products;

  res.json(filtered.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    imageUrl: p.imageUrl,
    viewCount: p.viewCount,
    whatsappClickCount: p.whatsappClickCount,
    conversionRate: p.viewCount > 0
      ? Math.round((p.whatsappClickCount / p.viewCount) * 100 * 10) / 10
      : 0,
  })));
});

export default router;
