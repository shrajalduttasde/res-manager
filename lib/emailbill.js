// Designed bill, shared by the emails (server), the bill page and the settings preview (browser).
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EmailBill = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(+n) ? 0 : 2, maximumFractionDigits: 2 });
  const DEF = { restaurant_name: 'Cafetra', tagline: '', address: '', contact_phone: '', contact_email: '', gstin: '', gst_percent: 5, email_from_name: '',
    email_subject: 'Your bill from {restaurant} ({bill_no})', email_greeting: 'Hi {name},', email_message: "Thanks for visiting us. Hope you liked the food. Here's your bill.", footer_note: 'Please allow us to serve you again.',
    thanks_subject: 'Thanks for visiting {restaurant}', thanks_message: 'Thank you for stopping by. We wish we could have served you this time, and we hope to welcome you back soon.' };
  const C = { brown: '#5b1a08', brown2: '#7d2c10', orange: '#f4800a', soft: '#fdeedd', cream: '#fdf6ee', line: '#eadfd3', mut: '#7a6558', ink: '#2b1409', bg: '#f6ede2', grn: '#2e8b4f' };
  const fill = (t, v) => String(t == null ? '' : t).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  const when = d => { try { return new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(d); } };
  const FONT = "font-family:Arial,Helvetica,sans-serif;";

  function ctx(d) {
    const c = Object.assign({}, DEF, d.cfg), b = d.bill, g = d.guest || {};
    return { c, b, g, v: { name: g.name || 'there', first_name: String(g.name || 'there').trim().split(/\s+/)[0], restaurant: c.restaurant_name, table: b.table, bill_no: b.no || '', total: money(b.total), date: when(b.date) } };
  }
  const label = t => `<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:${C.mut}">${t}</div>`;
  const meta = (l, val) => `<td valign="top" width="50%" style="padding:12px 16px">${label(l)}<div style="font-size:15px;font-weight:bold;color:${C.ink};margin-top:3px">${val}</div></td>`;

  function card(d, o) {
    o = o || {};
    const { c, b, g, v } = ctx(d), W = o.width || 600, pct = Number(c.gst_percent) || 0, tax = Number(b.gst) || 0;
    const logo = d.site
      ? `<img src="${esc(d.site)}/img/logo.png" width="140" alt="${esc(c.restaurant_name)}" style="display:block;margin:0 auto;border:0;max-width:140px;height:auto">`
      : `<div style="font:bold 32px Georgia,serif;color:${C.brown}">${esc(c.restaurant_name)}</div>`;
    const who = [g.name, g.phone, g.email].filter(Boolean);
    const others = (d.others || []).filter(Boolean);
    const billedTo = who.length ? `<tr><td style="padding:6px 28px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:12px"><tr><td style="padding:14px 16px">${label('Billed to')}
      ${g.name ? `<div style="font-size:16px;font-weight:bold;color:${C.ink};margin-top:4px">${esc(g.name)}</div>` : ''}${g.phone ? `<div style="font-size:14px;color:${C.ink};margin-top:3px">${esc(g.phone)}</div>` : ''}${g.email ? `<div style="font-size:14px;color:${C.ink};margin-top:3px">${esc(g.email)}</div>` : ''}
      ${others.length ? `<div style="font-size:12px;color:${C.mut};margin-top:8px">Also at this table: ${esc(others.join(', '))}</div>` : ''}</td></tr></table></td></tr>` : '';
    const rows = (b.items || []).map((i, k) => `<tr style="background:${k % 2 ? C.cream : '#ffffff'}"><td style="padding:10px 12px;font-size:14px;color:${C.ink}">${esc(i.name)}</td><td align="center" style="padding:10px 6px;font-size:14px;color:${C.mut}">${i.qty}</td><td align="right" style="padding:10px 6px;font-size:14px;color:${C.mut}">${money(i.price)}</td><td align="right" style="padding:10px 12px;font-size:14px;font-weight:bold;color:${C.ink}">${money(i.qty * i.price)}</td></tr>`).join('');
    const line = (l, val) => `<tr><td style="padding:4px 0;font-size:14px;color:${C.mut}">${l}</td><td align="right" style="padding:4px 0;font-size:14px;color:${C.ink}">${val}</td></tr>`;
    const foot = [c.address && esc(c.address), (c.contact_phone || c.contact_email) && esc([c.contact_phone, c.contact_email].filter(Boolean).join('  |  ')), c.gstin && 'GSTIN: ' + esc(c.gstin)].filter(Boolean).map(x => `<div style="margin-top:3px">${x}</div>`).join('');
    return `<table role="presentation" width="${W}" cellpadding="0" cellspacing="0" style="${FONT}width:100%;max-width:${W}px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;color:${C.ink}">
<tr><td style="background:${C.brown};height:6px;font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="background:${C.orange};height:3px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td align="center" style="background:${C.cream};padding:26px 24px 20px">${logo}${c.tagline ? `<div style="font-size:13px;color:${C.mut};margin-top:10px">${esc(c.tagline)}</div>` : ''}</td></tr>
<tr><td style="padding:26px 28px 4px"><div style="font-size:15px;color:${C.mut}">${esc(fill(c.email_greeting, v))}</div><div style="font:bold 22px/1.3 Georgia,'Times New Roman',serif;color:${C.brown};margin-top:6px">${esc(fill(c.email_message, v))}</div></td></tr>
<tr><td style="padding:16px 28px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream};border-radius:12px"><tr>${meta('Bill no', esc(b.no || '-'))}${meta('Date', esc(when(b.date)))}</tr><tr>${meta('Table', esc(b.table))}${meta('Paid by', esc(String(b.mode || 'cash').toUpperCase()))}</tr></table></td></tr>
${billedTo}
<tr><td style="padding:14px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr style="background:${C.brown}"><td style="padding:10px 12px;font-size:12px;font-weight:bold;color:${C.cream};border-radius:10px 0 0 0">ITEM</td><td align="center" style="padding:10px 6px;font-size:12px;font-weight:bold;color:${C.cream}">QTY</td><td align="right" style="padding:10px 6px;font-size:12px;font-weight:bold;color:${C.cream}">RATE</td><td align="right" style="padding:10px 12px;font-size:12px;font-weight:bold;color:${C.cream};border-radius:0 10px 0 0">AMOUNT</td></tr>${rows}</table></td></tr>
<tr><td style="padding:12px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${line('Subtotal', money(b.sub))}${(b.discounts || []).filter(x => Number(x.amount) > 0).map(x => line(esc(x.label), '-' + money(x.amount))).join('')}${pct > 0 ? line('CGST ' + pct / 2 + '%', money(tax / 2)) + line('SGST ' + pct / 2 + '%', money(tax / 2)) : ''}${Number(b.tip) > 0 ? line('Tip', money(b.tip)) : ''}
<tr><td colspan="2" style="padding-top:10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.brown};border-radius:12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="color:${C.cream};padding:15px 16px;font-size:16px;font-weight:bold">Total</td><td align="right" style="color:#ffffff;padding:15px 16px;font-size:20px;font-weight:bold">${money(b.total)}</td></tr></table></td></tr></table></td></tr></table></td></tr>
${o.button && d.link ? `<tr><td align="center" style="padding:26px 28px 6px"><a href="${esc(d.link)}" style="display:inline-block;background:${C.orange};color:#ffffff;padding:14px 30px;border-radius:12px;font-size:15px;font-weight:bold;text-decoration:none">View or download your bill</a></td></tr>` : ''}
<tr><td align="center" style="padding:24px 28px 26px;font:italic 16px Georgia,serif;color:${C.brown}">${esc(fill(c.footer_note, v))}</td></tr>
<tr><td align="center" style="background:${C.cream};padding:18px 28px;font-size:12px;line-height:1.5;color:${C.mut}"><div style="font-weight:bold;color:${C.brown}">${esc(c.restaurant_name)}</div>${foot}<div style="margin-top:10px;font-size:11px">This is a computer-generated bill and needs no signature.</div></td></tr></table>`;
  }

  function render(d) {
    const { c, b, g, v } = ctx(d), subject = fill(c.email_subject, v);
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head><body style="margin:0;padding:0;background:${C.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(fill(c.email_message, v))}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">${card(d, { width: 600, button: true })}</td></tr></table></body></html>`;
    const pct = Number(c.gst_percent) || 0, tax = Number(b.gst) || 0;
    const text = [fill(c.email_greeting, v), fill(c.email_message, v), '', 'Bill no: ' + (b.no || '-'), 'Date: ' + when(b.date), 'Table: ' + b.table, 'Paid by: ' + String(b.mode || 'cash').toUpperCase(),
      '', 'Billed to: ' + [g.name, g.phone, g.email].filter(Boolean).join(' | '), '', ...(b.items || []).map(i => `${i.qty} x ${i.name}  ${money(i.qty * i.price)}`), '', 'Subtotal: ' + money(b.sub),
      ...(b.discounts || []).filter(x => Number(x.amount) > 0).map(x => x.label + ': -' + money(x.amount)),
      ...(pct > 0 ? [`CGST ${pct / 2}%: ${money(tax / 2)}`, `SGST ${pct / 2}%: ${money(tax / 2)}`] : []), ...(Number(b.tip) > 0 ? ['Tip: ' + money(b.tip)] : []), 'Total: ' + money(b.total), '', d.link ? 'View or download your bill: ' + d.link : '', fill(c.footer_note, v), c.restaurant_name, c.address, c.gstin ? 'GSTIN: ' + c.gstin : ''].filter(x => x !== undefined && x !== null).join('\n');
    return { subject, html, text };
  }
  const page = d => card(d, { width: 720, button: false });
  // A short thank-you for a table that left without ordering (no bill is made for it).
  function renderThanks(d) {
    const c = Object.assign({}, DEF, d.cfg), g = d.guest || {};
    const v = { name: g.name || 'there', first_name: String(g.name || 'there').trim().split(/\s+/)[0], restaurant: c.restaurant_name };
    const subject = fill(c.thanks_subject, v), msg = fill(c.thanks_message, v);
    const logo = d.site
      ? `<img src="${esc(d.site)}/img/logo.png" width="140" alt="${esc(c.restaurant_name)}" style="display:block;margin:0 auto;border:0;max-width:140px;height:auto">`
      : `<div style="font:bold 32px Georgia,serif;color:${C.brown}">${esc(c.restaurant_name)}</div>`;
    const foot = [c.address && esc(c.address), (c.contact_phone || c.contact_email) && esc([c.contact_phone, c.contact_email].filter(Boolean).join('  |  '))].filter(Boolean).map(x => `<div style="margin-top:3px">${x}</div>`).join('');
    const card = `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="${FONT}width:100%;max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;color:${C.ink}">
<tr><td style="background:${C.brown};height:6px;font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="background:${C.orange};height:3px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td align="center" style="background:${C.cream};padding:26px 24px 20px">${logo}${c.tagline ? `<div style="font-size:13px;color:${C.mut};margin-top:10px">${esc(c.tagline)}</div>` : ''}</td></tr>
<tr><td style="padding:28px 28px 8px"><div style="font-size:15px;color:${C.mut}">${esc(fill(c.email_greeting, v))}</div><div style="font:bold 24px/1.3 Georgia,'Times New Roman',serif;color:${C.brown};margin-top:8px">Thanks for visiting ${esc(c.restaurant_name)}.</div><div style="font-size:16px;line-height:1.6;color:${C.ink};margin-top:14px">${esc(msg)}</div></td></tr>
<tr><td align="center" style="padding:24px 28px 28px;font:italic 16px Georgia,serif;color:${C.brown}">${esc(fill(c.footer_note, v))}</td></tr>
<tr><td align="center" style="background:${C.cream};padding:18px 28px;font-size:12px;line-height:1.5;color:${C.mut}"><div style="font-weight:bold;color:${C.brown}">${esc(c.restaurant_name)}</div>${foot}</td></tr></table>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head><body style="margin:0;padding:0;background:${C.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(msg)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">${card}</td></tr></table></body></html>`;
    const text = [fill(c.email_greeting, v), '', 'Thanks for visiting ' + c.restaurant_name + '.', msg, '', fill(c.footer_note, v), c.restaurant_name, c.address].filter(x => x !== undefined && x !== null).join('\n');
    return { subject, html, text };
  }

  // The email for a reward code (repeat visits or a game prize).
  function renderReward(d) {
    const c = Object.assign({}, DEF, d.cfg), g = d.guest || {}, r = d.reward || {};
    const v = { name: g.name || 'there', first_name: String(g.name || 'there').trim().split(/\s+/)[0], restaurant: c.restaurant_name };
    const game = r.event === 'game', label = r.label || '';
    const until = r.expires_at ? new Date(r.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '';
    const subject = game ? `You won a prize at ${c.restaurant_name}: ${label}` : `A thank-you from ${c.restaurant_name}: ${label}`;
    const head = game ? 'You topped the leaderboard!' : 'Thank you for coming back!';
    const intro = game ? `Your result: ${r.detail || 'top score'}. Here is your prize.` : `This was your ${String(r.detail || 'visit').replace(/ visit$/, '')} visit and we are glad to see you again. Here is a small thank-you.`;
    const terms = [`${label} on your bill`, until && `Valid until ${until}`, Number(r.min_bill) > 0 && `Works on a bill of ${money(r.min_bill)} or more`, Number(r.max_discount) > 0 && r.kind === 'percent' && `Up to ${money(r.max_discount)} off`, 'One use only, with the phone number you gave us', 'Type the code in the Promo code box on your bill page'].filter(Boolean);
    const logo = d.site
      ? `<img src="${esc(d.site)}/img/logo.png" width="140" alt="${esc(c.restaurant_name)}" style="display:block;margin:0 auto;border:0;max-width:140px;height:auto">`
      : `<div style="font:bold 32px Georgia,serif;color:${C.brown}">${esc(c.restaurant_name)}</div>`;
    const foot = [c.address && esc(c.address), (c.contact_phone || c.contact_email) && esc([c.contact_phone, c.contact_email].filter(Boolean).join('  |  '))].filter(Boolean).map(x => `<div style="margin-top:3px">${x}</div>`).join('');
    const card = `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="${FONT}width:100%;max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;color:${C.ink}">
<tr><td style="background:${C.brown};height:6px;font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="background:${C.orange};height:3px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td align="center" style="background:${C.cream};padding:26px 24px 20px">${logo}${c.tagline ? `<div style="font-size:13px;color:${C.mut};margin-top:10px">${esc(c.tagline)}</div>` : ''}</td></tr>
<tr><td style="padding:28px 28px 8px"><div style="font-size:15px;color:${C.mut}">${esc(fill(c.email_greeting, v))}</div><div style="font:bold 24px/1.3 Georgia,'Times New Roman',serif;color:${C.brown};margin-top:8px">${esc(head)}</div><div style="font-size:16px;line-height:1.6;color:${C.ink};margin-top:14px">${esc(intro)}</div></td></tr>
<tr><td align="center" style="padding:14px 28px"><div style="display:inline-block;border:2px dashed ${C.orange};border-radius:14px;padding:14px 26px;background:${C.cream}"><div style="font-size:12px;letter-spacing:1px;color:${C.mut};text-transform:uppercase">Your code</div><div style="font:bold 30px 'Courier New',monospace;letter-spacing:3px;color:${C.brown};margin-top:4px">${esc(r.code)}</div><div style="font-weight:bold;color:${C.orange};margin-top:4px">${esc(label)}</div></div></td></tr>
<tr><td style="padding:6px 28px 6px"><ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.7;color:${C.ink}">${terms.map(t => `<li>${esc(t)}</li>`).join('')}</ul></td></tr>
<tr><td align="center" style="padding:22px 28px 28px;font:italic 16px Georgia,serif;color:${C.brown}">${esc(fill(c.footer_note, v))}</td></tr>
<tr><td align="center" style="background:${C.cream};padding:18px 28px;font-size:12px;line-height:1.5;color:${C.mut}"><div style="font-weight:bold;color:${C.brown}">${esc(c.restaurant_name)}</div>${foot}</td></tr></table>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head><body style="margin:0;padding:0;background:${C.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(label + ' with code ' + r.code)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">${card}</td></tr></table></body></html>`;
    const text = [fill(c.email_greeting, v), '', head, intro, '', 'Your code: ' + r.code, ...terms.map(t => '- ' + t), '', fill(c.footer_note, v), c.restaurant_name, c.address].filter(x => x !== undefined && x !== null).join('\n');
    return { subject, html, text };
  }
  return { render, renderThanks, renderReward, page, card, DEF, money, esc, fill };
});
