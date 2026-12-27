-- 003_enable_rls_inquiries.sql
-- Lock down customer inquiry tables before making repository public:
--   - Enable RLS on public.inquiries and public.inquiry_items
--   - Allow INSERT-only for anon (api/submit-inquiry.js uses client-generated UUID, no RETURNING)
--   - Restrict SELECT/UPDATE/DELETE to service_role and revoke anon/authenticated SELECT

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiry_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert inquiries"
  ON public.inquiries
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow public insert inquiry_items"
  ON public.inquiry_items
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow service role full access inquiries"
  ON public.inquiries
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service role full access inquiry_items"
  ON public.inquiry_items
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

REVOKE SELECT, UPDATE, DELETE ON public.inquiries FROM anon, authenticated;
REVOKE SELECT, UPDATE, DELETE ON public.inquiry_items FROM anon, authenticated;
REVOKE SELECT, UPDATE, DELETE ON public.decoder_queries FROM anon, authenticated;
