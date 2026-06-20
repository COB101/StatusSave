import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, getAuth } from "../middlewares/supabaseAuth";
import { supabaseAdmin, STORAGE_BUCKET, SUPABASE_URL_BASE } from "../lib/supabase";
import { RequestUploadUrlBody, RequestUploadUrlResponse } from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

/**
 * POST /storage/uploads/request-url
 * Returns a Supabase Storage signed upload URL for direct client upload.
 */
router.post("/storage/uploads/request-url", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  const parsed = RequestUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  const { fileName, contentType, fileSize } = parsed.data;

  const ALLOWED_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
    res.status(400).json({
      error: `Unsupported file type. Allowed types: ${ALLOWED_CONTENT_TYPES.join(", ")}`,
    });
    return;
  }

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
  if (fileSize > MAX_FILE_SIZE) {
    res.status(400).json({
      error: "File too large. Maximum allowed size is 10 MB.",
    });
    return;
  }

  const ext = fileName.split(".").pop() ?? "bin";
  const objectPath = `${userId}/${randomUUID()}.${ext}`;

  const { data, error } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    req.log.error({ err: error }, "Error creating signed upload URL");
    res.status(500).json({ error: "Failed to generate upload URL" });
    return;
  }

  res.json(
    RequestUploadUrlResponse.parse({
      uploadUrl: data.signedUrl,
      objectPath,
    }),
  );
});

/**
 * GET /storage/objects/*
 * Proxy-serve Supabase Storage objects (so the frontend doesn't need to know the Supabase URL).
 */
router.get("/storage/objects/*path", async (req: Request, res: Response) => {
  const raw = req.params.path;
  const objectPath = Array.isArray(raw) ? raw.join("/") : raw;

  const { data, error } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(objectPath, 3600);

  if (error || !data) {
    res.status(404).json({ error: "Object not found" });
    return;
  }

  const upstream = await fetch(data.signedUrl);
  if (!upstream.ok) {
    res.status(upstream.status).json({ error: "Object not found" });
    return;
  }

  const ct = upstream.headers.get("content-type") ?? "application/octet-stream";
  res.setHeader("Content-Type", ct);
  res.setHeader("Cache-Control", "public, max-age=3600");

  const buffer = await upstream.arrayBuffer();
  res.end(Buffer.from(buffer));
});

export default router;
