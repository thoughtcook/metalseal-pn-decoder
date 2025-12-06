const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

// Supabase configuration
const SUPABASE_URL = 'https://kjykztufxokekrmxxoia.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqeWt6dHVmeG9rZWtybXh4b2lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5MTY2MjcsImV4cCI6MjA4MDQ5MjYyN30.55eM1NUe73mWX7Hro_-Su0SVLngbHibUd4y-sb2jd0g';

// reCAPTCHA configuration
const RECAPTCHA_SECRET_KEY = '6LeU9iIsAAAAAFQTzcGj9WpzAXTMYkoD8aTI_Aol';

// Email configuration (需要配置SMTP服务器)
const EMAIL_CONFIG = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER, // 需要设置环境变量
    pass: process.env.SMTP_PASS  // 需要设置环境变量
  }
};

// Verify reCAPTCHA
async function verifyRecaptcha(token) {
  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `secret=${RECAPTCHA_SECRET_KEY}&response=${token}`
    });
    
    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('reCAPTCHA verification error:', error);
    return false;
  }
}

// Send email notification
async function sendEmails(inquiryData, parts) {
  // Skip email if SMTP not configured
  if (!EMAIL_CONFIG.auth.user || !EMAIL_CONFIG.auth.pass) {
    console.warn('SMTP not configured, skipping email sending');
    return { owner: false, user: false };
  }

  const transporter = nodemailer.createTransport(EMAIL_CONFIG);
  
  // Prepare parts list for email
  const partsList = parts.map(p => `${p.part_number} (Qty: ${p.quantity})`).join('\n');
  
  // Email to owner (johnny@sonkit.cn)
  const ownerEmailHtml = `
    <h2>New Inquiry Received</h2>
    <h3>Customer Information:</h3>
    <ul>
      <li><strong>Company:</strong> ${inquiryData.company_name}</li>
      <li><strong>Contact:</strong> ${inquiryData.contact_name}</li>
      ${inquiryData.contact_position ? `<li><strong>Position:</strong> ${inquiryData.contact_position}</li>` : ''}
      <li><strong>Email:</strong> ${inquiryData.email}</li>
      ${inquiryData.phone ? `<li><strong>Phone:</strong> ${inquiryData.phone}</li>` : ''}
    </ul>
    <h3>Requested Parts:</h3>
    <pre>${partsList}</pre>
    <p><strong>Decoder Type:</strong> ${inquiryData.decoder_type.toUpperCase()}</p>
    <p><strong>Language:</strong> ${inquiryData.language}</p>
    <hr>
    <p style="color: #666; font-size: 12px;">Sent from MetalSeal PN Decoder</p>
  `;
  
  // Email to user (confirmation)
  const userEmailHtml = `
    <h2>Thank You for Your Inquiry</h2>
    <p>Dear ${inquiryData.contact_name},</p>
    <p>We have received your inquiry for the following parts:</p>
    <pre>${partsList}</pre>
    <p>Our team will review your request and contact you shortly at ${inquiryData.email}.</p>
    <br>
    <p>Best regards,<br><strong>MetalSeal PN Decoder Team</strong></p>
    <hr>
    <p style="color: #666; font-size: 12px;">
      Powered by MetalSeal PN Decoder<br>
      For technical support, contact: johnny@sonkit.cn
    </p>
  `;
  
  const results = { owner: false, user: false };
  
  try {
    // Send to owner
    await transporter.sendMail({
      from: `"MetalSeal Decoder" <${EMAIL_CONFIG.auth.user}>`,
      to: 'johnny@sonkit.cn',
      subject: `New Inquiry from ${inquiryData.company_name}`,
      html: ownerEmailHtml
    });
    results.owner = true;
  } catch (error) {
    console.error('Error sending email to owner:', error);
  }
  
  try {
    // Send confirmation to user
    await transporter.sendMail({
      from: `"MetalSeal Decoder" <${EMAIL_CONFIG.auth.user}>`,
      to: inquiryData.email,
      subject: 'Thank You for Your Inquiry - MetalSeal PN Decoder',
      html: userEmailHtml
    });
    results.user = true;
  } catch (error) {
    console.error('Error sending confirmation email:', error);
  }
  
  return results;
}

module.exports = async (req, res) => {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  try {
    const {
      company_name,
      contact_name,
      contact_position,
      email,
      phone,
      decoder_type,
      parts,
      language,
      recaptcha_token
    } = req.body;
    
    // Validate required fields
    if (!company_name || !contact_name || !email || !parts || parts.length === 0 || !recaptcha_token) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Verify reCAPTCHA
    const isHuman = await verifyRecaptcha(recaptcha_token);
    if (!isHuman) {
      return res.status(400).json({ error: 'reCAPTCHA verification failed' });
    }
    
    // Initialize Supabase client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    
    // Get client IP and user agent
    const ip_address = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress || null;
    const user_agent = req.headers['user-agent'] || null;
    
    // Insert inquiry (main record)
    const { data: inquiry, error: inquiryError } = await supabase
      .from('inquiries')
      .insert([
        {
          company_name,
          contact_name,
          contact_position: contact_position || null,
          email,
          phone: phone || null,
          decoder_type: decoder_type || 'unknown',
          language: language || 'en',
          ip_address,
          user_agent,
          status: 'pending'
        }
      ])
      .select()
      .single();
    
    if (inquiryError) {
      console.error('Inquiry insert error:', inquiryError);
      return res.status(500).json({ error: 'Failed to save inquiry' });
    }
    
    // Insert inquiry items (parts)
    const inquiryItems = parts.map(part => ({
      inquiry_id: inquiry.id,
      part_number: part.part_number,
      quantity: part.quantity
    }));
    
    const { error: itemsError } = await supabase
      .from('inquiry_items')
      .insert(inquiryItems);
    
    if (itemsError) {
      console.error('Inquiry items insert error:', itemsError);
      // Continue even if items fail - we have the main inquiry
    }
    
    // Send emails
    const emailResults = await sendEmails({
      company_name,
      contact_name,
      contact_position,
      email,
      phone,
      decoder_type,
      language
    }, parts);
    
    // Return success
    res.status(200).json({
      success: true,
      inquiry_id: inquiry.id,
      message: 'Inquiry submitted successfully',
      emails_sent: emailResults
    });
    
  } catch (error) {
    console.error('API error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

