-- StatusSave — Add preferred_currency to profiles
-- Run this in Supabase Dashboard → SQL Editor → New Query

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_currency TEXT NOT NULL DEFAULT 'NGN';

SELECT 'Migration complete ✅' AS result;
