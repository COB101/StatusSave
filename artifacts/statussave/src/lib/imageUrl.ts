const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const BUCKET = "product-images";

/**
 * Given a stored object path (e.g. "userId/uuid.jpg"), returns the public Supabase CDN URL.
 * Falls back to the API proxy if SUPABASE_URL is not set.
 */
export function getImageUrl(objectPath: string | null | undefined): string | undefined {
  if (!objectPath) return undefined;
  const clean = objectPath.replace(/^\/objects\//, "");
  if (SUPABASE_URL) {
    return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${clean}`;
  }
  return `/api/storage/objects/${clean}`;
}
