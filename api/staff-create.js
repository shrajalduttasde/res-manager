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
    let created = false, reset = false;
    const mine = String(((await me.json().catch(() => ({}))).email) || '').toLowerCase();
    if (email === mine) return res.status(400).json({ error: 'this is your own login. Use a different email for the staff member' });
    if (b.password) {
      if (String(b.password).length < 8) return res.status(400).json({ error: 'the password must be at least 8 characters' });
      const r = await fetch(U + '/auth/v1/admin/users', { method: 'POST', headers: sh, body: JSON.stringify({ email, password: String(b.password), email_confirm: true }) });
      if (r.ok) created = true;
      else {
        const t = await r.json().catch(() => ({})), msg = JSON.stringify(t);
        if (!/already|registered|exists/i.test(msg)) return res.status(400).json({ error: 'could not create the login: ' + (t.msg || t.message || t.error_description || 'unknown error') });
        // The login already exists: set the password that was just typed
        let id = null;
        for (let page = 1; !id && page <= 20; page++) {
          const l = await fetch(U + '/auth/v1/admin/users?page=' + page + '&per_page=200', { headers: sh });
          if (!l.ok) break;
          const users = (await l.json()).users || [];
          const u = users.find(x => String(x.email || '').toLowerCase() === email);
          if (u) id = u.id;
          if (users.length < 200) break;
        }
        const up = id && await fetch(U + '/auth/v1/admin/users/' + id, { method: 'PUT', headers: sh, body: JSON.stringify({ password: String(b.password), email_confirm: true }) });
        if (!up || !up.ok) return res.status(400).json({ error: 'this email already has a login and its password could not be changed' });
        reset = true;
      }
    }
    const ins = await fetch(U + '/rest/v1/staff?on_conflict=email', { method: 'POST', headers: { ...sh, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ email, name, role: newRole, active: true }) });
    if (!ins.ok) return res.status(400).json({ error: 'could not save the staff member (run roles.sql first?)' });
    res.json({ ok: true, created, reset });
  } catch (e) { res.status(500).json({ error: 'The staff function crashed: ' + String((e && e.message) || e).slice(0, 120) }); }
};
