// Manager project: lets the OWNER add a staff login. Needs SUPABASE_SERVICE_KEY in the manager project's environment variables.
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const { SUPABASE_URL: U, SUPABASE_KEY: K, SUPABASE_SERVICE_KEY: SK } = process.env;
    if (!U || !K || !SK) return res.status(500).json({ error: 'SUPABASE_URL, SUPABASE_KEY and SUPABASE_SERVICE_KEY must be set in the manager project settings, then redeploy' });
    const auth = req.headers.authorization || '';
    const me = await fetch(U + '/auth/v1/user', { headers: { apikey: K, Authorization: auth } });
    if (!me.ok) return res.status(401).json({ error: 'not logged in (sign in again)' });
    const rr = await fetch(U + '/rest/v1/rpc/my_role', { method: 'POST', headers: { apikey: K, Authorization: auth, 'Content-Type': 'application/json' }, body: '{}' });
    const role = await rr.json().catch(() => null);
    if (role !== 'owner') return res.status(403).json({ error: 'only the owner can add staff' });
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim().slice(0, 60), newRole = b.role;
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'enter a valid email address' });
    if (!['owner', 'manager', 'cashier', 'kitchen', 'waiter'].includes(newRole)) return res.status(400).json({ error: 'choose a role' });
    const sh = { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json' };
    let created = false;
    if (b.password) {
      if (String(b.password).length < 8) return res.status(400).json({ error: 'the password must be at least 8 characters' });
      const r = await fetch(U + '/auth/v1/admin/users', { method: 'POST', headers: sh, body: JSON.stringify({ email, password: String(b.password), email_confirm: true }) });
      if (r.ok) created = true;
      else { const t = await r.json().catch(() => ({})), msg = JSON.stringify(t); if (!/already|registered|exists/i.test(msg)) return res.status(400).json({ error: 'could not create the login: ' + (t.msg || t.message || t.error_description || 'unknown error') }); }
    }
    const ins = await fetch(U + '/rest/v1/staff?on_conflict=email', { method: 'POST', headers: { ...sh, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ email, name, role: newRole, active: true }) });
    if (!ins.ok) { const t = await ins.text().catch(() => ''); return res.status(400).json({ error: 'could not save the staff member: ' + ins.status + ' ' + t.slice(0, 160) }); }
    res.json({ ok: true, created });
  } catch (e) { res.status(500).json({ error: 'The staff function crashed: ' + String((e && e.message) || e).slice(0, 120) }); }
};
