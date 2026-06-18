import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, profilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateMyProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/profiles/me", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));
  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json({
    id: profile.id,
    userId: profile.userId,
    email: profile.email,
    fullName: profile.fullName,
    phone: profile.phone,
    storeName: profile.storeName,
    storeSlug: profile.storeSlug,
    whatsappNumber: profile.whatsappNumber,
    avatarUrl: profile.avatarUrl,
    createdAt: profile.createdAt.toISOString(),
  });
});

router.patch("/profiles/me", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { fullName, phone, storeName, storeSlug, whatsappNumber, avatarUrl } = parsed.data;

  let [profile] = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));

  if (!profile) {
    const userEmail = (req as any).auth?.sessionClaims?.email as string ?? "";
    const [created] = await db.insert(profilesTable).values({
      userId,
      email: userEmail,
      fullName: fullName ?? null,
      phone: phone ?? null,
      storeName: storeName ?? null,
      storeSlug: storeSlug ?? null,
      whatsappNumber: whatsappNumber ?? null,
      avatarUrl: avatarUrl ?? null,
    }).returning();
    profile = created;
  } else {
    const [updated] = await db.update(profilesTable)
      .set({
        ...(fullName !== undefined && { fullName }),
        ...(phone !== undefined && { phone }),
        ...(storeName !== undefined && { storeName }),
        ...(storeSlug !== undefined && { storeSlug }),
        ...(whatsappNumber !== undefined && { whatsappNumber }),
        ...(avatarUrl !== undefined && { avatarUrl }),
      })
      .where(eq(profilesTable.userId, userId))
      .returning();
    profile = updated;
  }

  res.json({
    id: profile.id,
    userId: profile.userId,
    email: profile.email,
    fullName: profile.fullName,
    phone: profile.phone,
    storeName: profile.storeName,
    storeSlug: profile.storeSlug,
    whatsappNumber: profile.whatsappNumber,
    avatarUrl: profile.avatarUrl,
    createdAt: profile.createdAt.toISOString(),
  });
});

export default router;
