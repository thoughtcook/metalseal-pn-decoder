-- Add Eaton brand to decoder_queries decoder_type check constraint.
-- Run in Supabase SQL Editor after 001_get_decode_count.sql.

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
        'trelleborg'::text,
        'eaton'::text
      ]
    )
  );
