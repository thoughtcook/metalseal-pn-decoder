const {call}=require('../lib/sql');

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
    const pageNum = Math.max(1,parseInt(page,10)||1);
    const limitNum = Math.min(100,Math.max(1,parseInt(limit,10)||10));
    const {total:count,comments:processedComments}=await call('comments',{offset:(pageNum-1)*limitNum,limit:limitNum});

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
    console.error('API error:',error.code);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
