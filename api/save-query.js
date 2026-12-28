const {call}=require('../lib/sql');

const ALLOWED_TYPES = ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton', 'jetseal'];

async function fetchDecodeCount(supabase, brand) {
  if(!supabase)return {count:(await call('counts'))[brand]||0,source:'cloudsql',warning:null};
  let count = null;
  let source = 'rpc';

  const { data: rpcData, error: rpcError } = await supabase.rpc('get_decode_count', {
    p_decoder_type: brand
  });

  if (!rpcError && (typeof rpcData === 'number' || typeof rpcData === 'string')) {
    count = Math.max(0, Math.floor(Number(rpcData)));
    return { count, source, warning: null };
  }

  source = 'table';
  const { count: tableCount, error: tableError } = await supabase
    .from('decoder_queries')
    .select('*', { count: 'exact', head: true })
    .eq('decoder_type', brand);

  if (tableError) {
    return {
      count: null,
      source,
      warning: (rpcError && rpcError.message) || tableError.message || 'Count unavailable'
    };
  }

  return {
    count: typeof tableCount === 'number' ? tableCount : 0,
    source,
    warning: null
  };
}

/**
 * Bulk fetch all brand counts in parallel (same fallback as single-brand GET).
 * Used by homepage unified scoreboard via ?brand=all — no new Supabase migration required.
 */
async function fetchAllDecodeCounts(supabase, brands, fetchOne) {
  const list = Array.isArray(brands) && brands.length ? brands : ALLOWED_TYPES;
  const fetchFn = typeof fetchOne === 'function' ? fetchOne : fetchDecodeCount;
  if(!supabase && !fetchOne){
    const values=await call('counts');
    const counts=Object.fromEntries(list.map(k=>[k,values[k]||0]));
    return {counts,total:Object.values(counts).reduce((a,b)=>a+b,0),source:'cloudsql'};
  }
  const results = await Promise.all(list.map((brand) => fetchFn(supabase, brand)));

  const counts = {};
  let total = 0;
  let anyOk = false;
  const sources = {};
  const warnings = {};

  for (let i = 0; i < list.length; i++) {
    const brand = list[i];
    const result = results[i];
    const n = result && typeof result.count === 'number' ? result.count : null;
    counts[brand] = n;
    sources[brand] = result ? result.source : null;
    if (result && result.warning) warnings[brand] = result.warning;
    if (n !== null) {
      anyOk = true;
      total += n;
    }
  }

  // Prefer rpc if every successful brand came from rpc; otherwise mixed/table.
  const usedSources = Object.keys(sources)
    .filter((b) => counts[b] !== null)
    .map((b) => sources[b]);
  let source = 'mixed';
  if (usedSources.length && usedSources.every((s) => s === 'rpc')) source = 'rpc';
  else if (usedSources.length && usedSources.every((s) => s === 'table')) source = 'table';

  return {
    counts,
    total: anyOk ? total : null,
    source,
    warnings: Object.keys(warnings).length ? warnings : null
  };
}

async function handleGetCounts(req, res, deps) {
  const createClientFn = (deps && deps.createSupabase) || (()=>null);
  const fetchOne = (deps && deps.fetchDecodeCount) || fetchDecodeCount;
  const fetchAll = (deps && deps.fetchAllDecodeCounts) || fetchAllDecodeCounts;

  const brandRaw = (req.query && (req.query.brand || req.query.decoder_type)) || '';
  const brand = String(brandRaw).toLowerCase().trim();

  if (brand === 'all') {
    const supabase = createClientFn();
    const result = await fetchAll(supabase, ALLOWED_TYPES);
    if (result.total === null) {
      res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=30');
      return res.status(200).json({
        success: false,
        counts: result.counts,
        total: null,
        warning: 'Count unavailable',
        warnings: result.warnings
      });
    }

    res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=30');
    return res.status(200).json({
      success: true,
      counts: result.counts,
      total: result.total,
      source: result.source
    });
  }

  if (!ALLOWED_TYPES.includes(brand)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid brand. Must be one of: ' + ALLOWED_TYPES.join(', ') + ', or all'
    });
  }

  const supabase = createClientFn();
  const result = await fetchOne(supabase, brand);
  res.setHeader('Cache-Control', 'no-store');
  if (result.count === null) {
    return res.status(200).json({
      success: false,
      brand,
      count: null,
      warning: result.warning || 'Count unavailable'
    });
  }

  return res.status(200).json({
    success: true,
    brand,
    count: result.count,
    source: result.source
  });
}

module.exports = async (req, res) => {
  // Allow CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // GET: shared per-brand decode counter (aggregate of decoder_queries)
  // Also supports ?brand=all for the homepage unified scoreboard.
  if (req.method === 'GET') {
    try {
      return await handleGetCounts(req, res);
    } catch (error) {
      console.error('decode-count GET error:',error.code);
      return res.status(200).json({
        success: false,
        count: null,
        warning: 'Count unavailable'
      });
    }
  }

  // Only allow POST for inserts beyond GET
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    return await handlePostSave(req, res);
  } catch (error) {
    console.error('API error:',error.code);
    // Don't fail the request if logging fails
    return res.status(200).json({
      success: true,
      message: 'Query processed (logging failed)',
      warning: 'Logging unavailable'
    });
  }
};

/**
 * POST handler for logging a successful decode.
 * Inserts without .select()/.single() so anon RLS (INSERT-only) succeeds.
 */
async function handlePostSave(req, res, deps) {
  const createClientFn = (deps && deps.createSupabase) || (()=>null);
  const fetchOne = (deps && deps.fetchDecodeCount) || fetchDecodeCount;

  const {
    part_number,
    decoder_type,
    language,
    decoded_data
  } = req.body || {};

  if (!part_number || !decoder_type) {
    return res.status(400).json({ error: 'Missing required fields: part_number and decoder_type' });
  }

  const decoderTypeNorm = String(decoder_type).toLowerCase().trim();
  if (!ALLOWED_TYPES.includes(decoderTypeNorm)) {
    return res.status(400).json({
      error: 'Invalid decoder_type. Must be one of: ' + ALLOWED_TYPES.join(', ')
    });
  }

  const supabase = createClientFn();
  const ip_address = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || null;
  const user_agent = req.headers['user-agent'] || null;

  // IMPORTANT: do NOT chain .select()/.single() after insert.
  // decoder_queries RLS grants anon INSERT only (no SELECT). INSERT…RETURNING
  // would fail with Postgres 42501 even when the row was written.
  const partNumberNorm = String(part_number).toUpperCase().trim();
  if(!supabase){
    const count=await call('decode',{part_number:partNumberNorm,decoder_type:decoderTypeNorm,language:language||'en',
      ip_address:ip_address?String(ip_address).split(',')[0].trim():null,user_agent,decoded_data:decoded_data||null});
    return res.status(200).json({success:true,message:'Query logged successfully',part_number:partNumberNorm,count});
  }
  const { error } = await supabase
    .from('decoder_queries')
    .insert([
      {
        part_number: partNumberNorm,
        decoder_type: decoderTypeNorm,
        language: language || 'en',
        ip_address: ip_address ? String(ip_address).split(',')[0].trim() : null,
        user_agent: user_agent,
        decoded_data: decoded_data || null
      }
    ]);

  let count = null;
  try {
    const counted = await fetchOne(supabase, decoderTypeNorm);
    count = counted.count;
  } catch (countErr) {
    // Ignore — counter UI degrades gracefully without a count.
  }

  if (error) {
    console.error('Error saving query:', error);
    return res.status(200).json({
      success: true,
      message: 'Query logged (with warnings)',
      warning: error.message,
      part_number: partNumberNorm,
      count
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Query logged successfully',
    part_number: partNumberNorm,
    count
  });
}

// Testable helpers (Node unit tests mock supabase via these).
module.exports.ALLOWED_TYPES = ALLOWED_TYPES;
module.exports.fetchDecodeCount = fetchDecodeCount;
module.exports.fetchAllDecodeCounts = fetchAllDecodeCounts;
module.exports.handleGetCounts = handleGetCounts;
module.exports.handlePostSave = handlePostSave;
