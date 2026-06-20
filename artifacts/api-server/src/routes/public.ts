import { Router, type IRouter, type Request, type Response } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { trackingLimiter } from "../middlewares/rateLimiter";

const router: IRouter = Router();

function serializePublicProduct(p: Record<string, unknown>, profile?: Record<string, unknown> | null) {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    price: Number(p.price),
    currency: p.currency,
    imageUrl: p.image_url,
    slug: p.slug,
    category: p.category,
    aiCaption: p.ai_caption,
    vendorName: profile?.store_name ?? profile?.full_name ?? null,
    vendorWhatsapp: profile?.whatsapp_number ?? null,
    storeSlug: profile?.store_slug ?? null,
    viewCount: p.view_count,
    whatsappClickCount: p.whatsapp_click_count,
  };
}

router.get("/public/store/:storeSlug", async (req: Request, res: Response) => {
  const storeSlug = String(req.params.storeSlug);

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("store_slug", storeSlug)
    .single();

  if (!profile) { res.status(404).json({ error: "Store not found" }); return; }

  const { data: products } = await supabaseAdmin
    .from("products")
    .select("id")
    .eq("vendor_id", profile.user_id)
    .eq("is_active", true)
    .eq("is_archived", false);

  res.json({
    storeName: profile.store_name ?? profile.full_name ?? profile.store_slug,
    storeSlug: profile.store_slug,
    whatsappNumber: profile.whatsapp_number,
    avatarUrl: profile.avatar_url,
    productCount: (products ?? []).length,
  });
});

router.get("/public/store/:storeSlug/products", async (req: Request, res: Response) => {
  const storeSlug = String(req.params.storeSlug);

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("store_slug", storeSlug)
    .single();

  if (!profile) { res.status(404).json({ error: "Store not found" }); return; }

  const { data: products } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("vendor_id", profile.user_id)
    .eq("is_active", true)
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  res.json((products ?? []).map((p) => serializePublicProduct(p, profile)));
});

router.get("/public/product/:slug", async (req: Request, res: Response) => {
  const slug = String(req.params.slug);

  const { data: product } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("is_archived", false)
    .single();

  if (!product) { res.status(404).json({ error: "Not found" }); return; }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("user_id", product.vendor_id)
    .single();

  res.json(serializePublicProduct(product, profile));
});

router.post("/public/product/:slug/track-view", trackingLimiter, async (req: Request, res: Response) => {
  const slug = String(req.params.slug);

  const { data: product } = await supabaseAdmin
    .from("products")
    .select("id, view_count")
    .eq("slug", slug)
    .single();

  if (!product) { res.json({ success: false }); return; }

  const visitorIp =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ??
    req.socket.remoteAddress ??
    null;

  await Promise.all([
    supabaseAdmin.from("product_views").insert({ product_id: product.id, viewer_ip: visitorIp }),
    supabaseAdmin.from("products").update({ view_count: (product.view_count ?? 0) + 1 }).eq("id", product.id),
  ]);

  res.json({ success: true });
});

router.post("/public/product/:slug/track-whatsapp", trackingLimiter, async (req: Request, res: Response) => {
  const slug = String(req.params.slug);

  const { data: product } = await supabaseAdmin
    .from("products")
    .select("id, whatsapp_click_count")
    .eq("slug", slug)
    .single();

  if (!product) { res.json({ success: false }); return; }

  await Promise.all([
    supabaseAdmin.from("whatsapp_clicks").insert({ product_id: product.id }),
    supabaseAdmin.from("products").update({ whatsapp_click_count: (product.whatsapp_click_count ?? 0) + 1 }).eq("id", product.id),
  ]);

  res.json({ success: true });
});

router.get("/public/check-slug", async (req: Request, res: Response) => {
  const slug = String(req.query.slug ?? "").trim().toLowerCase();
  if (!slug || slug.length < 2) {
    res.json({ available: false, slug });
    return;
  }
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("store_slug", slug)
    .maybeSingle();
  res.json({ available: !data, slug });
});

export default router;
