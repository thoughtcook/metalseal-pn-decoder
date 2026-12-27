const { createClient } = require('@supabase/supabase-js');

function createSupabase() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variable');
  }
  return createClient(url, anonKey);
}

module.exports = async (req, res) => {
  // Allow CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Initialize Supabase client
    const supabase = createSupabase();

    // Get total count
    const { count, error: countError } = await supabase
      .from('comments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'approved')
      .is('parent_id', null); // Only top-level comments

    if (countError) {
      console.error('Error counting comments:', countError);
    }

    // Get top-level comments (no parent_id) with pagination
    const { data: comments, error } = await supabase
      .from('comments')
      .select('*')
      .eq('status', 'approved')
      .is('parent_id', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limitNum - 1);

    if (error) {
      console.error('Error fetching comments:', error);
      return res.status(500).json({ error: 'Failed to fetch comments' });
    }

    // Get replies for each comment
    if (comments && comments.length > 0) {
      const commentIds = comments.map(c => c.id);
      
      const { data: replies, error: repliesError } = await supabase
        .from('comments')
        .select('*')
        .eq('status', 'approved')
        .in('parent_id', commentIds)
        .order('created_at', { ascending: true });

      if (!repliesError && replies) {
        // Group replies by parent_id
        const repliesMap = {};
        replies.forEach(reply => {
          if (!repliesMap[reply.parent_id]) {
            repliesMap[reply.parent_id] = [];
          }
          repliesMap[reply.parent_id].push(reply);
        });

        // Attach replies to comments
        comments.forEach(comment => {
          comment.replies = repliesMap[comment.id] || [];
        });
      }
    }

    // Mask email addresses (show only partial)
    const maskEmail = (email) => {
      if (!email) return null;
      const [local, domain] = email.split('@');
      if (!domain) return email;
      const maskedLocal = local.length > 2 
        ? local.substring(0, 2) + '***' 
        : '***';
      return `${maskedLocal}@${domain}`;
    };

    // Process comments to mask emails
    const processedComments = comments.map(comment => ({
      ...comment,
      email: maskEmail(comment.email),
      replies: comment.replies ? comment.replies.map(reply => ({
        ...reply,
        email: maskEmail(reply.email)
      })) : []
    }));

    // Return success
    return res.status(200).json({
      success: true,
      comments: processedComments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limitNum)
      }
    });

  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};




