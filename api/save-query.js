const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://kjykztufxokekrmxxoia.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqeWt6dHVmeG9rZWtybXh4b2lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5MTY2MjcsImV4cCI6MjA4MDQ5MjYyN30.55eM1NUe73mWX7Hro_-Su0SVLngbHibUd4y-sb2jd0g';

const ALLOWED_TYPES = ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton'];

function createSupabase() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

async function fetchDecodeCount(supabase, brand) {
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
  if (req.method === 'GET') {
    try {
      const brandRaw = (req.query && (req.query.brand || req.query.decoder_type)) || '';
      const brand = String(brandRaw).toLowerCase().trim();
      if (!ALLOWED_TYPES.includes(brand)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid brand. Must be one of: ' + ALLOWED_TYPES.join(', ')
        });
      }

      const supabase = createSupabase();
      const result = await fetchDecodeCount(supabase, brand);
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
    } catch (error) {
      console.error('decode-count GET error:', error);
      return res.status(200).json({
        success: false,
        count: null,
        warning: error.message || 'Count unavailable'
      });
    }
  }

  // Only allow POST for inserts beyond GET
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      part_number,
      decoder_type,
      language,
      decoded_data
    } = req.body;

    // Validate required fields
    if (!part_number || !decoder_type) {
      return res.status(400).json({ error: 'Missing required fields: part_number and decoder_type' });
    }

    // Validate decoder_type (page/brand slug)
    const decoderTypeNorm = String(decoder_type).toLowerCase().trim();
    if (!ALLOWED_TYPES.includes(decoderTypeNorm)) {
      return res.status(400).json({
        error: 'Invalid decoder_type. Must be one of: ' + ALLOWED_TYPES.join(', ')
      });
    }

    // Initialize Supabase client
    const supabase = createSupabase();

    // Get client IP and user agent
    const ip_address = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress || null;
    const user_agent = req.headers['user-agent'] || null;

    // Insert query record
    const { data, error } = await supabase
      .from('decoder_queries')
      .insert([
        {
          part_number: part_number.toUpperCase().trim(),
          decoder_type: decoderTypeNorm,
          language: language || 'en',
          ip_address: ip_address ? ip_address.split(',')[0].trim() : null, // Get first IP if multiple
          user_agent: user_agent,
          decoded_data: decoded_data || null
        }
      ])
      .select()
      .single();

    // Best-effort aggregate count for the shared UI counter (RPC may not be migrated yet).
    let count = null;
    try {
      const counted = await fetchDecodeCount(supabase, decoderTypeNorm);
      count = counted.count;
    } catch (countErr) {
      // Ignore — counter UI degrades gracefully without a count.
    }

    if (error) {
      console.error('Error saving query:', error);
      // Don't fail the request if logging fails - just log the error
      return res.status(200).json({
        success: true,
        message: 'Query logged (with warnings)',
        warning: error.message,
        count
      });
    }

    // Return success
    return res.status(200).json({
      success: true,
      message: 'Query logged successfully',
      query_id: data.id,
      count
    });

  } catch (error) {
    console.error('API error:', error);
    // Don't fail the request if logging fails
    return res.status(200).json({
      success: true,
      message: 'Query processed (logging failed)',
      warning: error.message
    });
  }
};
