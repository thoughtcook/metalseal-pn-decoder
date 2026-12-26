-- Per-brand decode counters for MetalSeal PN Decoder
-- Source of truth: existing public.decoder_queries rows (one row per successful decode).
--
-- Why SECURITY DEFINER?
-- decoder_queries RLS currently allows anon INSERT but not SELECT (privacy: IP / UA).
-- This RPC exposes only an aggregate COUNT(*) for a decoder_type — no row data.
--
-- ONE-STEP SETUP (Johnny):
-- 1. Open Supabase SQL Editor for project kjykztufxokekrmxxoia
-- 2. Paste and run this entire file
-- 3. No new Vercel env vars required (API reuses the existing anon key already in /api/*)
--
-- After this migration, GET /api/save-query.js?brand=parker returns the real historical count.

CREATE OR REPLACE FUNCTION public.get_decode_count(p_decoder_type text)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::bigint
  FROM public.decoder_queries
  WHERE decoder_type = lower(trim(p_decoder_type));
$$;

COMMENT ON FUNCTION public.get_decode_count(text) IS
  'Returns aggregate successful-decode count for a brand/page slug without exposing query rows.';

REVOKE ALL ON FUNCTION public.get_decode_count(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_decode_count(text) TO anon, authenticated, service_role;

-- Ensure newer brands can be stored (API already validates; this relaxes any legacy check).
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'decoder_queries'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%decoder_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.decoder_queries DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.decoder_queries
  DROP CONSTRAINT IF EXISTS decoder_queries_decoder_type_check;

ALTER TABLE public.decoder_queries
  ADD CONSTRAINT decoder_queries_decoder_type_check
  CHECK (
    decoder_type = ANY (
      ARRAY[
        'parker'::text,
        'htms'::text,
        'technetics'::text,
        'garlock'::text,
        'trelleborg'::text
      ]
    )
  );
