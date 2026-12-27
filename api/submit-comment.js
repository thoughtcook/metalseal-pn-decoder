const { createClient } = require('@supabase/supabase-js');

function createSupabase() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variable');
  }
  return createClient(url, anonKey);
}

// Verify reCAPTCHA
async function verifyRecaptcha(token) {
  const secretKey = process.env.RECAPTCHA_SECRET_KEY;
  if (!secretKey) {
    console.error('RECAPTCHA_SECRET_KEY environment variable is not configured');
    return false;
  }
  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `secret=${encodeURIComponent(secretKey)}&response=${encodeURIComponent(token)}`
    });
    
    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('reCAPTCHA verification error:', error);
    return false;
  }
}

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
      name,
      email,
      company_name,
      content,
      rating,
      parent_id,
      recaptcha_token
    } = req.body;

    // Validate required fields
    if (!name || !content || !recaptcha_token) {
      return res.status(400).json({ error: 'Missing required fields: name, content, and recaptcha_token' });
    }

    // Validate rating if provided
    if (rating !== undefined && rating !== null) {
      const ratingNum = parseInt(rating);
      if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5' });
      }
    }

    // Verify reCAPTCHA
    const isHuman = await verifyRecaptcha(recaptcha_token);
    if (!isHuman) {
      return res.status(400).json({ error: 'reCAPTCHA verification failed' });
    }

    // Initialize Supabase client
    const supabase = createSupabase();

    // Get client IP and user agent
    const ip_address = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress || null;
    const user_agent = req.headers['user-agent'] || null;

    // Insert comment
    const { data, error } = await supabase
      .from('comments')
      .insert([
        {
          name: name.trim(),
          email: email ? email.trim() : null,
          company_name: company_name ? company_name.trim() : null,
          content: content.trim(),
          rating: rating ? parseInt(rating) : null,
          parent_id: parent_id ? parseInt(parent_id) : null,
          ip_address: ip_address ? ip_address.split(',')[0].trim() : null,
          user_agent: user_agent,
          status: 'approved' // Immediately approved as per requirements
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('Error saving comment:', error);
      return res.status(500).json({ error: 'Failed to save comment' });
    }

    // Return success
    return res.status(200).json({
      success: true,
      message: 'Comment submitted successfully',
      comment: data
    });

  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};




