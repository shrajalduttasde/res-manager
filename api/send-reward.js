// Manager project: sends (or re-sends) reward-code emails. Needs the staff member's login token.
//   { id: 12 }   re-send one reward code
//   { all: true } send every reward code that is waiting
const { sendRewards } = require('../lib/bill.js');
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const { SUPABASE_URL: U, SUPABASE_KEY: K } = process.env;
    if (!U || !K) return res.status(500).json({ error: 'SUPABASE_URL or SUPABASE_KEY is missing in the manager project settings, or the project was not redeployed after adding them' });
    const h = { apikey: K, Authorization: req.headers.authorization || '' };
    const me = await fetch(U + '/auth/v1/user', { headers: h });
    if (!me.ok) return res.status(401).json({ error: 'not logged in (sign in again on the manager site)' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (body.id) {
      const id = parseInt(body.id, 10);
      if (!id) return res.status(400).json({ error: 'bad id' });
      // put it back to "pending" first, so a failed one can be tried again
      await fetch(`${U}/rest/v1/reward_codes?id=eq.${id}&email=not.is.null`, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, h), body: JSON.stringify({ email_status: 'pending', email_error: null }) });
      return res.json(await sendRewards(U, h, `id=eq.${id}`));
    }
    if (body.all) return res.json(await sendRewards(U, h, ''));
    res.status(400).json({ error: 'send { id } or { all: true }' });
  } catch (e) {
    res.status(500).json({ error: 'The reward email function crashed: ' + String((e && e.message) || e).slice(0, 120) });
  }
};
