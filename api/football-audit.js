// Retired one-time audit. Never read credentials, cache or upstream here.
module.exports = function retiredFootballAudit(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(404).json({ok:false});
};
