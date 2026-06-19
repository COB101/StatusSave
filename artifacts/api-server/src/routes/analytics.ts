import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "../middlewares/supabaseAuth";
import { supabaseAdmin } from "../lib/supabase";
import { GetAnalyticsSummaryQueryParams, GetTopProductsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

function getPeriodDate(period?: string): string | null {
  if (period === "7d") return new Date(Date.now() - 7 * 86400000).toISOString();
  if (period === "30d") return new Date(Date.now() - 30 * 86400000).toISOString();
  return null;
}

router.get("/analytics/summary", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);

  const qp = GetAnalyticsSummaryQueryParams.safeParse(req.query);
  const period = qp.success ? qp.data.period : undefined;
  const since = getPeriodDate(period);

  let query = supabaseAdmin.from("products").select("is_active, is_archived, view_count, whatsapp_click_count, created_at").eq("vendor_id", userId);
  if (since) query = query.gte("created_at", since);

  const { data: allProducts } = await supabaseAdmin.from("products").select("is_active, is_archived, view_count, whatsapp_click_count, created_at").eq("vendor_id", userId);
  const { data: relevant } = await query;

  const nonArchived = (allProducts ?? []).filter((p) => !p.is_archived);
  const totalProducts = nonArchived.length;
  const activeProducts = nonArchived.filter((p) => p.is_active).length;

  const totalViews = (relevant ?? []).reduce((sum, p) => sum + (p.view_count ?? 0), 0);
  const totalWhatsappClicks = (relevant ?? []).reduce((sum, p) => sum + (p.whatsapp_click_count ?? 0), 0);
  const conversionRate = totalViews > 0 ? Math.round((totalWhatsappClicks / totalViews) * 100 * 10) / 10 : 0;

  res.json({ totalProducts, activeProducts, totalViews, totalWhatsappClicks, conversionRate });
});

router.get("/analytics/top-products", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);

  const qp = GetTopProductsQueryParams.safeParse(req.query);
  const period = qp.success ? qp.data.period : undefined;
  const limit = (qp.success && qp.data.limit) ? qp.data.limit : 10;
  const since = getPeriodDate(period);

  let query = supabaseAdmin
    .from("products")
    .select("id, title, slug, image_url, view_count, whatsapp_click_count, created_at")
    .eq("vendor_id", userId)
    .eq("is_archived", false)
    .order("view_count", { ascending: false })
    .limit(limit);

  if (since) query = query.gte("created_at", since);

  const { data: products } = await query;

  res.json((products ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    imageUrl: p.image_url,
    viewCount: p.view_count ?? 0,
    whatsappClickCount: p.whatsapp_click_count ?? 0,
    conversionRate: (p.view_count ?? 0) > 0
      ? Math.round(((p.whatsapp_click_count ?? 0) / p.view_count) * 100 * 10) / 10
      : 0,
  })));
});

export default router;
