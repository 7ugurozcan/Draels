// Fail closed until a durable shared quota/cache and private access gate exist.
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({error:'method_not_allowed'});
  }
  return res.status(503).json({
    mode:'mock', provider:'API-Football', connected:false,
    reason:'durable_quota_and_private_access_not_verified',
    upstreamRequests:0,
    limits:{initial:30,daily:100,perMinute:10},
    resetPolicy:'UTC midnight (provider reset not verified)'
  });
};
