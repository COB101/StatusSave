import { Client } from "pg";

const DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD ?? "Ahunone!7!5";

const sql = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  full_name TEXT,
  phone TEXT,
  store_name TEXT,
  store_slug TEXT UNIQUE,
  whatsapp_number TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'NGN',
  image_url TEXT,
  slug TEXT NOT NULL UNIQUE,
  category TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ai_caption TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  whatsapp_click_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  viewer_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.whatsapp_clicks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  clicker_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_set_updated_at ON public.products;
CREATE TRIGGER products_set_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_clicks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid()::text = user_id);
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid()::text = user_id);
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid()::text = user_id);
DROP POLICY IF EXISTS "profiles_public_read_by_slug" ON public.profiles;
CREATE POLICY "profiles_public_read_by_slug" ON public.profiles FOR SELECT USING (store_slug IS NOT NULL);

DROP POLICY IF EXISTS "products_select_own" ON public.products;
CREATE POLICY "products_select_own" ON public.products FOR SELECT USING (auth.uid()::text = vendor_id);
DROP POLICY IF EXISTS "products_insert_own" ON public.products;
CREATE POLICY "products_insert_own" ON public.products FOR INSERT WITH CHECK (auth.uid()::text = vendor_id);
DROP POLICY IF EXISTS "products_update_own" ON public.products;
CREATE POLICY "products_update_own" ON public.products FOR UPDATE USING (auth.uid()::text = vendor_id);
DROP POLICY IF EXISTS "products_delete_own" ON public.products;
CREATE POLICY "products_delete_own" ON public.products FOR DELETE USING (auth.uid()::text = vendor_id);
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products FOR SELECT USING (is_active = TRUE AND is_archived = FALSE);

DROP POLICY IF EXISTS "product_views_insert" ON public.product_views;
CREATE POLICY "product_views_insert" ON public.product_views FOR INSERT WITH CHECK (TRUE);
DROP POLICY IF EXISTS "whatsapp_clicks_insert" ON public.whatsapp_clicks;
CREATE POLICY "whatsapp_clicks_insert" ON public.whatsapp_clicks FOR INSERT WITH CHECK (TRUE);

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_auth_upload" ON storage.objects;
CREATE POLICY "product_images_auth_upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'product-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "product_images_auth_delete" ON storage.objects;
CREATE POLICY "product_images_auth_delete" ON storage.objects FOR DELETE USING (bucket_id = 'product-images' AND auth.uid()::text = (storage.foldername(name))[1]);
`;

const CONNECTIONS = [
  { host: "aws-0-us-east-1.pooler.supabase.com", port: 5432, user: "postgres.owmxqlsnzvvifwscspau" },
  { host: "aws-0-us-east-1.pooler.supabase.com", port: 6543, user: "postgres.owmxqlsnzvvifwscspau" },
  { host: "db.owmxqlsnzvvifwscspau.supabase.co", port: 5432, user: "postgres" },
];

async function main() {
  let lastErr: unknown;
  for (const conn of CONNECTIONS) {
    const client = new Client({
      host: conn.host,
      port: conn.port,
      database: "postgres",
      user: conn.user,
      password: DB_PASSWORD,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 12000,
    });
    try {
      console.log(`Trying ${conn.host}:${conn.port} as ${conn.user}...`);
      await client.connect();
      console.log("Connected! Running migrations...");
      await client.query(sql);
      console.log("✅ All migrations complete.");
      await client.end();
      return;
    } catch (err) {
      lastErr = err;
      console.error(`  Failed: ${(err as Error).message}`);
      try { await client.end(); } catch {}
    }
  }
  console.error("❌ All connection attempts failed:", lastErr);
  process.exit(1);
}

main();
