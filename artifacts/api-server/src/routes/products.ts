import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "../middlewares/supabaseAuth";
import { supabaseAdmin } from "../lib/supabase";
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
    const { data } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("slug", slug)
      .single();
    if (!data) return slug;
    attempt++;
    slug = `${baseSlug}-${attempt}`;
  }
}

function serialize(p: Record<string, unknown>) {
  return {
    id: p.id,
    vendorId: p.vendor_id,
    title: p.title,
    description: p.description,
    price: Number(p.price),
    currency: p.currency,
    imageUrl: p.image_url,
    slug: p.slug,
    category: p.category,
    isActive: p.is_active,
    isArchived: p.is_archived,
    aiCaption: p.ai_caption,
    viewCount: p.view_count,
    whatsappClickCount: p.whatsapp_click_count,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

router.get("/products", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);

  const qp = ListProductsQueryParams.safeParse(req.query);
  const status = qp.success ? qp.data.status : undefined;
  const search = qp.success ? qp.data.search : undefined;

  let query = supabaseAdmin.from("products").select("*").eq("vendor_id", userId);

  if (status === "active") {
    query = query.eq("is_archived", false).eq("is_active", true);
  } else if (status === "archived") {
    query = query.eq("is_archived", true);
  } else {
    query = query.eq("is_archived", false);
  }

  query = query.order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }

  const results = search
    ? (data ?? []).filter((p: Record<string, unknown>) => String(p.title).toLowerCase().includes(search.toLowerCase()))
    : (data ?? []);

  res.json(results.map(serialize));
});

router.post("/products", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);

  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { title, description, price, currency, imageUrl, category, isActive } = parsed.data;
  const slug = await generateUniqueSlug(title);

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      vendor_id: userId,
      title,
      description: description ?? null,
      price,
      currency: currency ?? "NGN",
      image_url: imageUrl ?? null,
      slug,
      category: category ?? null,
      is_active: isActive ?? true,
      is_archived: false,
    })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json(serialize(data));
});

router.get("/products/:id", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const { data, error } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("vendor_id", userId)
    .single();

  if (error || !data) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serialize(data));
});

router.patch("/products/:id", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { title, description, price, currency, imageUrl, category, isActive, aiCaption } = parsed.data;
  const updates: Record<string, unknown> = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (price !== undefined) updates.price = price;
  if (currency !== undefined) updates.currency = currency;
  if (imageUrl !== undefined) updates.image_url = imageUrl;
  if (category !== undefined) updates.category = category;
  if (isActive !== undefined) updates.is_active = isActive;
  if (aiCaption !== undefined) updates.ai_caption = aiCaption;

  const { data, error } = await supabaseAdmin
    .from("products")
    .update(updates)
    .eq("id", id)
    .eq("vendor_id", userId)
    .select()
    .single();

  if (error || !data) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serialize(data));
});

router.delete("/products/:id", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const { error } = await supabaseAdmin
    .from("products")
    .delete()
    .eq("id", id)
    .eq("vendor_id", userId);

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json({ success: true });
});

router.post("/products/:id/duplicate", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const { data: source, error: fetchErr } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("vendor_id", userId)
    .single();

  if (fetchErr || !source) { res.status(404).json({ error: "Not found" }); return; }

  const slug = await generateUniqueSlug(`${source.title}-copy`);
  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      vendor_id: userId,
      title: `${source.title} (Copy)`,
      description: source.description,
      price: source.price,
      currency: source.currency,
      image_url: source.image_url,
      slug,
      category: source.category,
      is_active: false,
      is_archived: false,
      ai_caption: source.ai_caption,
    })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json(serialize(data));
});

router.post("/products/:id/archive", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const { data, error } = await supabaseAdmin
    .from("products")
    .update({ is_archived: true, is_active: false })
    .eq("id", id)
    .eq("vendor_id", userId)
    .select()
    .single();

  if (error || !data) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serialize(data));
});

router.post("/products/:id/restore", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const { data, error } = await supabaseAdmin
    .from("products")
    .update({ is_archived: false, is_active: true })
    .eq("id", id)
    .eq("vendor_id", userId)
    .select()
    .single();

  if (error || !data) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serialize(data));
});

router.post("/products/:id/generate-caption", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const id = String(req.params.id);

  const { data: product, error } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("vendor_id", userId)
    .single();

  if (error || !product) { res.status(404).json({ error: "Not found" }); return; }

  const caption = generateTemplateCaption(product.title, Number(product.price), product.currency);

  await supabaseAdmin
    .from("products")
    .update({ ai_caption: caption })
    .eq("id", id);

  res.json({ caption });
});

export default router;
