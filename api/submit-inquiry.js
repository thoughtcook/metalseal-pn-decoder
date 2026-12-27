const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

function createSupabase() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variable');
  }
  return createClient(url, anonKey);
}

// Email configuration
// 支持两种方式：
// 1. SendGrid API (推荐，更可靠) - 设置 SENDGRID_API_KEY
// 2. SMTP (Gmail/SendGrid SMTP等) - 设置 SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS

const USE_SENDGRID_API = !!process.env.SENDGRID_API_KEY;

// SMTP配置 - 根据端口自动选择SSL或TLS
const getSMTPConfig = () => {
  const smtpPort = parseInt(process.env.SMTP_PORT || '587');
  const isSSL = smtpPort === 465; // 端口465使用SSL，端口587使用TLS
  
  return {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: smtpPort,
    secure: isSSL, // true for 465 (SSL), false for 587 (TLS)
    requireTLS: !isSSL, // 端口587需要TLS，端口465不需要（已使用SSL）
    tls: {
      rejectUnauthorized: false // 允许自签名证书（某些SMTP服务器需要）
    },
    connectionTimeout: 20000, // 20秒连接超时
    greetingTimeout: 20000, // 20秒问候超时
    socketTimeout: 20000, // 20秒socket超时
    auth: {
      user: process.env.SMTP_USER, // 需要设置环境变量
      pass: process.env.SMTP_PASS  // 需要设置环境变量
    },
    debug: true, // 启用调试模式
    logger: true // 启用日志
  };
};

const EMAIL_CONFIG = getSMTPConfig();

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

// Send email using SendGrid API (推荐方式)
async function sendEmailViaSendGrid(to, subject, html, fromEmail) {
  const sendgridApiKey = process.env.SENDGRID_API_KEY;
  if (!sendgridApiKey) {
    throw new Error('SENDGRID_API_KEY not configured');
  }

  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${sendgridApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{
        to: [{ email: to }],
        subject: subject
      }],
      from: {
        email: fromEmail || process.env.SENDGRID_FROM_EMAIL || 'noreply@metalseal-pn-decoder.com',
        name: 'MetalSeal Decoder'
      },
      content: [{
        type: 'text/html',
        value: html
      }]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`SendGrid API error: ${response.status} - ${errorText}`);
  }

  return true;
}

// Send email notification
async function sendEmails(inquiryData, parts) {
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

  // 方式1：使用SendGrid API（推荐）
  if (USE_SENDGRID_API) {
    console.log('Using SendGrid API to send emails');
    const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@metalseal-pn-decoder.com';
    
    try {
      await sendEmailViaSendGrid(
        'johnny@sonkit.cn',
        `New Inquiry from ${inquiryData.company_name}`,
        ownerEmailHtml,
        fromEmail
      );
      results.owner = true;
      console.log('Email sent to owner via SendGrid');
    } catch (error) {
      console.error('Error sending email to owner via SendGrid:', error);
      results.ownerError = error.message;
    }
    
    try {
      await sendEmailViaSendGrid(
        inquiryData.email,
        'Thank You for Your Inquiry - MetalSeal PN Decoder',
        userEmailHtml,
        fromEmail
      );
      results.user = true;
      console.log('Confirmation email sent to user via SendGrid');
    } catch (error) {
      console.error('Error sending confirmation email via SendGrid:', error);
      results.userError = error.message;
    }
    
    return results;
  }

  // 方式2：使用SMTP
  console.log('Using SMTP to send emails');
  
  // Skip email if SMTP not configured
  if (!EMAIL_CONFIG.auth.user || !EMAIL_CONFIG.auth.pass) {
    console.warn('SMTP not configured, skipping email sending');
    return { owner: false, user: false, error: 'SMTP not configured' };
  }

  // 验证SMTP配置
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = parseInt(process.env.SMTP_PORT || '587');
  const isSSL = smtpPort === 465;
  
  console.log(`Connecting to SMTP server: ${smtpHost}:${smtpPort} (${isSSL ? 'SSL' : 'TLS'})`);
  
  // 确保端口不是25（Vercel会阻止）
  if (smtpPort === 25) {
    console.error('Port 25 is blocked on Vercel. Please use port 587 (TLS) or 465 (SSL)');
    return { owner: false, user: false, error: 'SMTP port 25 is not allowed' };
  }

  // 创建transporter，使用动态配置
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: isSSL, // 端口465使用SSL，端口587使用TLS
    requireTLS: !isSSL, // 端口587需要TLS
    tls: {
      rejectUnauthorized: false // 允许自签名证书
    },
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 20000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    debug: true,
    logger: true
  });
  
  // 验证连接（跳过验证，直接发送，因为验证可能失败但发送可能成功）
  // try {
  //   await transporter.verify();
  //   console.log('SMTP server is ready to send emails');
  // } catch (error) {
  //   console.error('SMTP connection verification failed:', error);
  //   return { owner: false, user: false, error: error.message };
  // }
  
  const fromEmail = process.env.SMTP_USER;
  
  try {
    // Send to owner
    await transporter.sendMail({
      from: `"MetalSeal Decoder" <${fromEmail}>`,
      to: 'johnny@sonkit.cn',
      subject: `New Inquiry from ${inquiryData.company_name}`,
      html: ownerEmailHtml
    });
    results.owner = true;
    console.log('Email sent to owner successfully via SMTP');
  } catch (error) {
    console.error('Error sending email to owner via SMTP:', error);
    console.error('Error details:', {
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode,
      host: smtpHost,
      port: smtpPort,
      secure: isSSL
    });
    results.ownerError = error.message;
  }
  
  try {
    // Send confirmation to user
    await transporter.sendMail({
      from: `"MetalSeal Decoder" <${fromEmail}>`,
      to: inquiryData.email,
      subject: 'Thank You for Your Inquiry - MetalSeal PN Decoder',
      html: userEmailHtml
    });
    results.user = true;
    console.log('Confirmation email sent to user successfully via SMTP');
  } catch (error) {
    console.error('Error sending confirmation email via SMTP:', error);
    console.error('Error details:', {
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode,
      host: smtpHost,
      port: smtpPort,
      secure: isSSL
    });
    results.userError = error.message;
  }
  
  // 关闭连接
  try {
    transporter.close();
  } catch (error) {
    console.warn('Error closing transporter:', error);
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
    const supabase = createSupabase();
    
    // Get client IP and user agent
    const ip_address = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress || null;
    const user_agent = req.headers['user-agent'] || null;
    
    // Generate UUID client-side so INSERT does not need RETURNING/.select() under anon RLS
    const inquiryId = crypto.randomUUID();
    const { error: inquiryError } = await supabase
      .from('inquiries')
      .insert([
        {
          id: inquiryId,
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
      ]);
    
    if (inquiryError) {
      console.error('Inquiry insert error:', inquiryError);
      return res.status(500).json({ error: 'Failed to save inquiry' });
    }
    
    // Insert inquiry items (parts)
    const inquiryItems = parts.map(part => ({
      inquiry_id: inquiryId,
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
      inquiry_id: inquiryId,
      message: 'Inquiry submitted successfully',
      emails_sent: emailResults
    });
    
  } catch (error) {
    console.error('API error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};


