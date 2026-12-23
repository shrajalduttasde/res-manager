// Shared by the payment and bill-sending functions. Prices are in rupees; GST is added on top of the menu price.
const EmailBill = require('./emailbill.js');
const get = async (U, h, p) => { const r = await fetch(U + '/rest/v1/' + p, { headers: h }); return r.ok ? r.json() : []; };
const COLS = 'restaurant_name,gstin,gst_percent,tagline,address,contact_phone,contact_email,email_from_name,email_subject,email_greeting,email_message,footer_note';

async function config(U, h) {
  let [c] = await get(U, h, 'settings?id=eq.1&select=' + COLS);
  if (!c) [c] = await get(U, h, 'settings?id=eq.1&select=restaurant_name,gstin,gst_percent'); // design.sql not run yet
  const clean = Object.fromEntries(Object.entries(c || {}).filter(([, v]) => v !== null && v !== ''));
  return Object.assign({}, EmailBill.DEF, clean);
}
// The bill is worked out once, in the database (session_bill): offers, promo code, manual discount, GST and tip.
async function totals(U, h, sid) {
  const orders = await get(U, h, `orders?session_id=eq.${sid}&status=neq.cancelled&select=items,total&order=created_at`);
  const cfg = await config(U, h);
  const r = await fetch(U + '/rest/v1/rpc/session_bill', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, h), body: JSON.stringify({ p_session: sid }) });
  const b = r.ok ? await r.json() : null;
  if (!b || b.total == null) throw new Error('could not work out the bill (run batch3.sql in Supabase)');
  return { orders, cfg, bill: b, sub: Number(b.sub), discount: Number(b.discount), discounts: b.discounts || [], taxable: Number(b.taxable), gst: Number(b.gst), tip: Number(b.tip), total: Number(b.total), totalP: Number(b.total_paise) };
}
const lines = orders => { const m = new Map(); orders.flatMap(o => o.items).forEach(i => { const nm = i.name + (i.opts && i.opts.length ? ' (' + i.opts.join(', ') + ')' : ''), k = nm + '|' + i.price, e = m.get(k) || { name: nm, price: i.price, qty: 0 }; e.qty += i.qty; m.set(k, e); }); return [...m.values()]; };

async function sendMail({ to, name, subject, html, text, fromName }) {
  const { BREVO_API_KEY: BK, RESEND_API_KEY: R, MAIL_FROM: F } = process.env;
  if (!(BK || R) || !F) return { ok: false, err: 'email is not set up' };
  const r = BK
    ? await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': BK, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ sender: { name: fromName, email: F }, to: [name ? { email: to, name } : { email: to }], subject, htmlContent: html, textContent: text }) })
    : await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + R, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: `${fromName} <${F}>`, to: [to], subject, html, text }) });
  return r.ok ? { ok: true } : { ok: false, err: (await r.text().catch(() => '')).slice(0, 160) };
}

async function sendBill(sid, h, opts = {}) {
  const { SUPABASE_URL: U, WHATSAPP_TOKEN: WT, WHATSAPP_PHONE_ID: WP, WHATSAPP_TEMPLATE: WTPL = 'restaurant_bill', WHATSAPP_LANG: WL = 'en', WHATSAPP_API_VERSION: WV = 'v25.0', MAIL_FROM_NAME: FN } = process.env;
  const out = { emails: 0, whatsapp: 0, notes: [] }, SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
  const [s] = await get(U, h, `sessions?id=eq.${sid}&select=*`);
  if (!s) { out.notes.push('table session not found'); return out; }
  const guests = await get(U, h, `guests?session_id=eq.${sid}&select=name,email,phone&order=joined_at`);
  const t = await totals(U, h, sid), cfg = t.cfg;
  if (t.totalP === 0) { // nothing was ordered: no bill, just a thank-you note
    const fromN = cfg.email_from_name || FN || cfg.restaurant_name, one = new Map(guests.filter(g => g.email).map(g => [g.email, g]));
    out.thanks = true;
    if (!one.size) out.notes.push('no guest gave an email');
    else if (!(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) || !process.env.MAIL_FROM) out.notes.push('email is not set up');
    else {
      let lastErr = '';
      for (const g of one.values()) {
        const m = EmailBill.renderThanks({ cfg, guest: g, site: SITE });
        const r = await sendMail({ to: g.email, name: g.name, subject: m.subject, html: m.html, text: m.text, fromName: fromN });
        if (r.ok) out.emails++; else lastErr = r.err;
      }
      if (!out.emails) out.notes.push('email was rejected' + (lastErr ? ': ' + lastErr : ''));
    }
    return out;
  }
  const done = s.status === 'closed' && s.bill, // a closed bill is read from what was saved when the table closed
    bill = { no: s.bill_no, date: s.closed_at || new Date().toISOString(), table: s.table_no, mode: s.pay_method, items: lines(t.orders),
      sub: done && s.subtotal != null ? Number(s.subtotal) : t.sub, discounts: done ? (s.bill.discounts || []) : t.discounts, gst: done && s.gst != null ? Number(s.gst) : t.gst,
      tip: done ? Number(s.tip || 0) : t.tip, total: s.total != null ? Number(s.total) : t.total };
  const money = EmailBill.money, fromName = cfg.email_from_name || FN || cfg.restaurant_name;

  const byEmail = new Map(guests.filter(g => g.email).map(g => [g.email, g]));
  if (!byEmail.size) out.notes.push('no guest gave an email');
  else if (!(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) || !process.env.MAIL_FROM) out.notes.push('email is not set up');
  else {
    let lastErr = '';
    for (const g of byEmail.values()) {
      const others = [...new Set(guests.filter(x => x.name && x.name !== g.name).map(x => x.name))];
      const q = '&n=' + encodeURIComponent(g.name || '') + '&p=' + encodeURIComponent(g.phone || '') + '&e=' + encodeURIComponent(g.email);
      const m = EmailBill.render({ cfg, bill, guest: g, others, site: SITE, link: SITE ? `${SITE}/invoice.html?s=${sid}${q}` : '' });
      const r = await sendMail({ to: g.email, name: g.name, subject: m.subject, html: m.html, text: m.text, fromName });
      if (r.ok) out.emails++; else lastErr = r.err;
    }
    if (!out.emails) out.notes.push('email was rejected' + (lastErr ? ': ' + lastErr : ''));
  }

  const phones = [...new Map(guests.filter(g => g.phone).map(g => [g.phone, g])).values()];
  if (opts.whatsapp === false) { /* email only */ } else if (WT && WP && phones.length) {
    const summary = bill.items.map(i => `${i.qty} x ${i.name}`).join(', ').slice(0, 600) || 'your order', mode = String(s.pay_method || 'cash').toUpperCase();
    for (const g of phones) {
      const params = [g.name, cfg.restaurant_name, String(s.table_no), summary, money(bill.total) + ' incl. GST', mode].map(x => ({ type: 'text', text: String(x).replace(/[\r\n\t]+/g, ' ') }));
      const body = { messaging_product: 'whatsapp', to: String(g.phone).replace(/\D/g, ''), type: 'template', template: { name: WTPL, language: { code: WL }, components: [{ type: 'body', parameters: params }] } };
      const r = await fetch(`https://graph.facebook.com/${WV}/${WP}/messages`, { method: 'POST', headers: { Authorization: 'Bearer ' + WT, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) out.whatsapp++;
    }
    if (!out.whatsapp) out.notes.push('WhatsApp was rejected (check token, number id and approved template)');
  } else if (!WT || !WP) out.notes.push('WhatsApp is not set up');
  try { const rw = await sendRewards(U, h, 'session_id=eq.' + sid, cfg); out.rewards = rw.sent; if (rw.failed) out.notes.push(rw.failed + ' reward email(s) were rejected'); } catch (e) { /* a reward problem must never hide the bill result */ }
  return out;
}

// A sample bill sent to the manager so the design can be checked without paying a table.
async function sendSample(to, h) {
  const { SUPABASE_URL: U, MAIL_FROM_NAME: FN } = process.env, SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
  const cfg = await config(U, h), sub = 520, gst = Math.round(sub * Number(cfg.gst_percent)) / 100;
  const bill = { no: 'CAF-SAMPLE-0001', date: new Date().toISOString(), table: 4, mode: 'upi', items: [{ name: 'Chicken tikka', qty: 1, price: 280 }, { name: 'Butter naan', qty: 4, price: 60 }], sub, gst, total: sub + gst };
  const m = EmailBill.render({ cfg, bill, guest: { name: 'Sample Guest', phone: '+91 98765 43210', email: to }, others: [], site: SITE, link: SITE ? `${SITE}/invoice.html` : '' });
  const r = await sendMail({ to, name: 'Sample Guest', subject: '[Sample] ' + m.subject, html: m.html, text: m.text, fromName: cfg.email_from_name || FN || cfg.restaurant_name });
  return { emails: r.ok ? 1 : 0, whatsapp: 0, notes: r.ok ? [] : ['email was rejected' + (r.err ? ': ' + r.err : '')] };
}

// Emails the reward codes that are waiting (repeat-visit and game prizes). filter: 'session_id=eq.<id>', 'id=eq.<n>' or ''.
// If email is not set up the codes stay "pending" and go out later.
const patch = (U, h, p, body) => fetch(U + '/rest/v1/' + p, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, h), body: JSON.stringify(body) });
async function sendRewards(U, h, filter, cfgIn) {
  const out = { sent: 0, failed: 0, notes: [] };
  const rows = await get(U, h, `reward_codes?email_status=eq.pending&email=not.is.null${filter ? '&' + filter : ''}&select=*&order=id&limit=50`);
  if (!rows.length) return out;
  if (!(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) || !process.env.MAIL_FROM) { out.notes.push('email is not set up'); return out; }
  const cfg = cfgIn || await config(U, h), SITE = (process.env.SITE_URL || '').replace(/\/$/, ''), fromN = cfg.email_from_name || process.env.MAIL_FROM_NAME || cfg.restaurant_name;
  for (const r of rows) {
    const [p] = r.promo_id ? await get(U, h, `promos?id=eq.${r.promo_id}&select=kind,value,min_bill,max_discount,ends_at`) : [];
    if (!p) { await patch(U, h, `reward_codes?id=eq.${r.id}`, { email_status: 'failed', email_error: 'the code was removed' }); out.failed++; continue; }
    const m = EmailBill.renderReward({ cfg, guest: { name: r.name, email: r.email }, site: SITE, reward: { event: r.event, code: r.code, detail: r.detail, label: p.kind === 'percent' ? Number(p.value) + '% off' : '₹' + Number(p.value) + ' off', kind: p.kind, min_bill: p.min_bill, max_discount: p.max_discount, expires_at: p.ends_at } });
    const x = await sendMail({ to: r.email, name: r.name, subject: m.subject, html: m.html, text: m.text, fromName: fromN });
    if (x.ok) { await patch(U, h, `reward_codes?id=eq.${r.id}`, { email_status: 'sent', sent_at: new Date().toISOString(), email_error: null }); out.sent++; }
    else { await patch(U, h, `reward_codes?id=eq.${r.id}`, { email_status: 'failed', email_error: String(x.err || 'email was rejected').slice(0, 160) }); out.failed++; }
  }
  return out;
}
module.exports = { sendBill, totals, sendSample, sendRewards };
