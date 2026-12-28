const {call}=require('../lib/sql');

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

    const ip=req.headers['x-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress;
    const data=await call('comment',{name:name.trim(),email:email?.trim()||null,company_name:company_name?.trim()||null,
      content:content.trim(),rating:rating?parseInt(rating):null,parent_id:parent_id?parseInt(parent_id):null,
      ip_address:ip?String(ip).split(',')[0].trim():null,user_agent:req.headers['user-agent']||null});
    // Return success
    return res.status(200).json({
      success: true,
      message: 'Comment submitted successfully',
      comment: data
    });

  } catch (error) {
    console.error('API error:',error.code);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
