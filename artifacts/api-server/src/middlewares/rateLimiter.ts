import { rateLimit } from "express-rate-limit";

/**
 * General API rate limit: 100 requests per 15 minutes per IP.
 * Applied globally to all /api routes.
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});

/**
 * Tracking rate limit: 10 requests per minute per IP.
 * Applied to track-view and track-whatsapp endpoints to prevent
 * analytics inflation.
 */
export const trackingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many tracking requests. Please slow down." },
});
