const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://kjykztufxokekrmxxoia.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqeWt6dHVmeG9rZWtybXh4b2lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5MTY2MjcsImV4cCI6MjA4MDQ5MjYyN30.55eM1NUe73mWX7Hro_-Su0SVLngbHibUd4y-sb2jd0g';

module.exports = async (req, res) => {
  // Allow CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow POST requests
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

    // Validate decoder_type
    if (!['parker', 'htms'].includes(decoder_type)) {
      return res.status(400).json({ error: 'Invalid decoder_type. Must be "parker" or "htms"' });
    }

    // Initialize Supabase client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Get client IP and user agent
    const ip_address = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress || null;
    const user_agent = req.headers['user-agent'] || null;

    // Insert query record
    const { data, error } = await supabase
      .from('decoder_queries')
      .insert([
        {
          part_number: part_number.toUpperCase().trim(),
          decoder_type: decoder_type.toLowerCase(),
          language: language || 'en',
          ip_address: ip_address ? ip_address.split(',')[0].trim() : null, // Get first IP if multiple
          user_agent: user_agent,
          decoded_data: decoded_data || null
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('Error saving query:', error);
      // Don't fail the request if logging fails - just log the error
      return res.status(200).json({
        success: true,
        message: 'Query logged (with warnings)',
        warning: error.message
      });
    }

    // Return success
    return res.status(200).json({
      success: true,
      message: 'Query logged successfully',
      query_id: data.id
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




