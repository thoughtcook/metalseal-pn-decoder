# Supabase setup for decode counters

## What this enables

Each decoder page (`parker`, `htms`, `technetics`, `garlock`, `trelleborg`) shows a shared global counter of successful part-number decodes. Counts come from existing rows in `public.decoder_queries` (written by `POST /api/save-query.js`).

## One-step production setup

1. Open the Supabase SQL Editor for project `kjykztufxokekrmxxoia`.
2. Run [`migrations/001_get_decode_count.sql`](./migrations/001_get_decode_count.sql) in full.
3. Deploy the site as usual (no new Vercel environment variables).

## APIs

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/save-query.js?brand=parker` | Return `{ count }` for a brand |
| `POST` | `/api/save-query.js` | Insert a successful decode; response may include `{ count }` |

## Graceful degradation

If the RPC has not been applied yet (and table SELECT is blocked by RLS), `GET /api/save-query.js?brand=…` returns `count: null` and the UI hides the counter without breaking decoding. Successful decodes still attempt to insert into `decoder_queries`.
