// Manager project: runs once a day (see vercel.json). Picks yesterday's game winners and emails every reward code that is waiting.
// Needs these settings in the manager project: SUPABASE_SERVICE_KEY and CRON_SECRET (any long random text).
// Vercel calls it with "Authorization: Bearer <CRON_SECRET>", so nobody else can start it.
const { sendRewards } = require('../lib/bill.js');
module.exports = async (req, res) => {
  try {
    const { SUPABASE_URL: U, SUPABASE_SERVICE_KEY: SK, CRON_SECRET: CS } = process.env;
    if (!CS || req.headers.authorization !== 'Bearer ' + CS) return res.status(401).json({ error: 'not allowed' });
    if (!U || !SK) return res.status(500).json({ error: 'SUPABASE_URL or SUPABASE_SERVICE_KEY is missing in the manager project settings' });
    const h = { apikey: SK, Authorization: 'Bearer ' + SK };
    const r = await fetch(U + '/rest/v1/rpc/award_game_prizes', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, h), body: '{}' });
    const awarded = r.ok ? await r.json() : null;
    const emails = await sendRewards(U, h, '');
    res.json({ awarded, emails, game_prizes_ok: r.ok });
  } catch (e) {
    res.status(500).json({ error: 'The rewards job crashed: ' + String((e && e.message) || e).slice(0, 120) });
  }
};
