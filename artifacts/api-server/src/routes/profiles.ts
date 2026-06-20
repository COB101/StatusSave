import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "../middlewares/supabaseAuth";
import { supabaseAdmin } from "../lib/supabase";
import { UpdateMyProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/profiles/me", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);

  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error || !profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json({
    id: profile.id,
    userId: profile.user_id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone,
    storeName: profile.store_name,
    storeSlug: profile.store_slug,
    whatsappNumber: profile.whatsapp_number,
    avatarUrl: profile.avatar_url,
    preferredCurrency: profile.preferred_currency ?? "NGN",
    createdAt: profile.created_at,
  });
});

router.patch("/profiles/me", requireAuth(), async (req: Request, res: Response) => {
  const { userId, userEmail } = getAuth(req);

  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { fullName, phone, storeName, storeSlug, whatsappNumber, avatarUrl, preferredCurrency } = parsed.data;

  const { data: existing } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .single();

  let profile;

  if (!existing) {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .insert({
        user_id: userId,
        email: userEmail,
        full_name: fullName ?? null,
        phone: phone ?? null,
        store_name: storeName ?? null,
        store_slug: storeSlug ?? null,
        whatsapp_number: whatsappNumber ?? null,
        avatar_url: avatarUrl ?? null,
        preferred_currency: preferredCurrency ?? "NGN",
      })
      .select()
      .single();
    if (error) { res.status(500).json({ error: error.message }); return; }
    profile = data;
  } else {
    const updates: Record<string, unknown> = {};
    if (fullName !== undefined) updates.full_name = fullName;
    if (phone !== undefined) updates.phone = phone;
    if (storeName !== undefined) updates.store_name = storeName;
    if (storeSlug !== undefined) updates.store_slug = storeSlug;
    if (whatsappNumber !== undefined) updates.whatsapp_number = whatsappNumber;
    if (avatarUrl !== undefined) updates.avatar_url = avatarUrl;
    if (preferredCurrency !== undefined) updates.preferred_currency = preferredCurrency;

    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update(updates)
      .eq("user_id", userId)
      .select()
      .single();
    if (error) { res.status(500).json({ error: error.message }); return; }
    profile = data;
  }

  res.json({
    id: profile.id,
    userId: profile.user_id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone,
    storeName: profile.store_name,
    storeSlug: profile.store_slug,
    whatsappNumber: profile.whatsapp_number,
    avatarUrl: profile.avatar_url,
    createdAt: profile.created_at,
  });
});

export default router;
