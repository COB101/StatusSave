import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ANON_KEY = process.env.SUPABASE_ANON_KEY ?? "";

if (!SUPABASE_URL) throw new Error("Missing SUPABASE_URL");

export const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_KEY || ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export function supabaseForUser(token: string) {
  return createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const STORAGE_BUCKET = "product-images";
export const SUPABASE_URL_BASE = SUPABASE_URL;
