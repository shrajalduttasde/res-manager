// Builds the designed bill as a real PDF in the browser (no print dialog) and downloads it.
// Needs vendor/pdf-lib.min.js (MIT licence) loaded first. Amounts show as "Rs." because standard PDF fonts have no rupee sign.
(function (root, factory) { root.BillPdf = factory(root); })(typeof self !== 'undefined' ? self : this, function (root) {
  const DEF = { restaurant_name: 'Cafetra', tagline: '', address: '', contact_phone: '', contact_email: '', gstin: '', gst_percent: 5, email_message: "Thanks for visiting us. Hope you liked the food. Here's your bill.", footer_note: 'Please allow us to serve you again.' };
  const C = { brown: [.357, .102, .031], orange: [.957, .502, .039], cream: [.992, .965, .933], line: [.918, .875, .827], mut: [.478, .396, .345], ink: [.169, .078, .035], white: [1, 1, 1] };
  const T = s => String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  const rs = n => 'Rs. ' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(+n) ? 0 : 2, maximumFractionDigits: 2 });
  const when = d => { try { return new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(d); } };
  const fill = (t, v) => String(t == null ? '' : t).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

  async function make(d) {
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib, col = a => rgb(a[0], a[1], a[2]);
    const c = Object.assign({}, DEF, d.cfg), b = d.bill, pct = Number(c.gst_percent) || 0, tax = Number(b.gst) || 0;
    const guests = (d.guests && d.guests.length ? d.guests : d.guest ? [d.guest] : []).filter(g => g && (g.name || g.phone || g.email));
    const doc = await PDFDocument.create(); doc.setTitle('Bill ' + T(b.no || '')); doc.setAuthor(T(c.restaurant_name));
    const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold), TB = await doc.embedFont(StandardFonts.TimesRomanBold), TI = await doc.embedFont(StandardFonts.TimesRomanItalic);
    let logo = null; try { const r = await fetch(new URL('img/logo.png', root.location.href)); if (r.ok) logo = await doc.embedPng(await r.arrayBuffer()); } catch (e) {}
    const W = 595.28, H = 841.89, M = 40, CW = W - 2 * M; let page, y;
    const rect = (x, top, w, h, color) => page.drawRectangle({ x, y: H - top - h, width: w, height: h, color: col(color) });
    const rr = (x, top, w, h, r, o) => page.drawSvgPath(`M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`, Object.assign({ x, y: H - top }, o));
    const fillRR = (x, top, w, h, r, color) => rr(x, top, w, h, r, { color: col(color) });
    const text = (s, x, top, size, font, color) => page.drawText(T(s), { x, y: H - top - size * .85, size, font, color: col(color) });
    const rtext = (s, xr, top, size, font, color) => text(s, xr - font.widthOfTextAtSize(T(s), size), top, size, font, color);
    const ctext = (s, xc, top, size, font, color) => text(s, xc - font.widthOfTextAtSize(T(s), size) / 2, top, size, font, color);
    const wrap = (s, font, size, maxw) => { const out = []; let line = ''; T(s).split(/\s+/).forEach(w => { const t = line ? line + ' ' + w : w; if (font.widthOfTextAtSize(t, size) > maxw && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out; };
    const fit = (s, font, size, maxw) => { const t = T(s); if (font.widthOfTextAtSize(t, size) <= maxw) return t; let n = t.length; while (n > 1 && font.widthOfTextAtSize(t.slice(0, n).trimEnd() + '...', size) > maxw) n--; return t.slice(0, n).trimEnd() + '...'; };
    const newPage = () => { page = doc.addPage([W, H]); rect(0, 0, W, 8, C.brown); rect(0, 8, W, 4, C.orange); y = 36; };

    newPage(); rect(0, 12, W, 140, C.cream);
    if (logo) { const h = 92, w = h * logo.width / logo.height; page.drawImage(logo, { x: (W - w) / 2, y: H - 26 - h, width: w, height: h }); if (c.tagline) ctext(c.tagline, W / 2, 126, 9.5, F, C.mut); }
    else { ctext(c.restaurant_name, W / 2, 62, 28, TB, C.brown); if (c.tagline) ctext(c.tagline, W / 2, 106, 10, F, C.mut); }
    y = 176;
    const first = guests[0] || {}, v = { name: first.name || 'there', first_name: String(first.name || 'there').trim().split(/\s+/)[0], restaurant: c.restaurant_name, table: b.table, bill_no: b.no || '', total: rs(b.total), date: when(b.date) };
    wrap(fill(c.email_message, v), TB, 16, CW).forEach(l => { text(l, M, y, 16, TB, C.brown); y += 21; }); y += 12;

    fillRR(M, y, CW, 72, 10, C.cream);
    const meta = (label, val, x, top) => { text(label.toUpperCase(), x, top, 7.5, F, C.mut); text(val, x, top + 11, 11, FB, C.ink); };
    meta('Bill no', b.no || '-', M + 14, y + 9); meta('Date', when(b.date), M + 14 + CW / 2, y + 9); meta('Table', String(b.table), M + 14, y + 41); meta('Paid by', String(b.mode || 'cash').toUpperCase(), M + 14 + CW / 2, y + 41); y += 88;

    if (guests.length) {
      const shown = guests.slice(0, 4), h = 30 + shown.length * 30 + (guests.length > 4 ? 14 : 0);
      rr(M, y, CW, h, 10, { borderColor: col(C.line), borderWidth: 1 }); text('BILLED TO', M + 14, y + 10, 7.5, F, C.mut); let gy = y + 24;
      shown.forEach(g => { text(fit(g.name || '-', FB, 11, CW - 28), M + 14, gy, 11, FB, C.ink); text(fit([g.phone, g.email].filter(Boolean).join('   |   ') || '-', F, 9.5, CW - 28), M + 14, gy + 14, 9.5, F, C.mut); gy += 30; });
      if (guests.length > 4) text('+ ' + (guests.length - 4) + ' more at this table', M + 14, gy - 2, 8.5, F, C.mut); y += h + 16;
    }

    const colQ = M + CW * .58, colR = M + CW * .79, colA = M + CW - 12;
    const head = () => { fillRR(M, y, CW, 24, 8, C.brown); text('ITEM', M + 12, y + 8, 8.5, FB, C.cream); ctext('QTY', colQ, y + 8, 8.5, FB, C.cream); rtext('RATE', colR, y + 8, 8.5, FB, C.cream); rtext('AMOUNT', colA, y + 8, 8.5, FB, C.cream); y += 24; };
    head();
    (b.items || []).forEach((i, k) => {
      if (y + 24 > H - 150) { newPage(); head(); }
      if (k % 2) rect(M, y, CW, 24, C.cream);
      text(fit(i.name, F, 10, colQ - M - 50), M + 12, y + 7, 10, F, C.ink); ctext(String(i.qty), colQ, y + 7, 10, F, C.mut); rtext(rs(i.price), colR, y + 7, 10, F, C.mut); rtext(rs(i.qty * i.price), colA, y + 7, 10, FB, C.ink); y += 24;
    });
    if (y + 150 + 17 * ((b.discounts || []).length + (Number(b.tip) > 0 ? 1 : 0)) > H - 110) newPage();
    y += 12;
    const line = (l, val) => { text(l, M + 12, y, 10, F, C.mut); rtext(val, colA, y, 10, F, C.ink); y += 17; };
    line('Subtotal', rs(b.sub)); (b.discounts || []).filter(x => Number(x.amount) > 0).forEach(x => line(String(x.label), '-' + rs(x.amount))); if (pct > 0) { line('CGST ' + pct / 2 + '%', rs(tax / 2)); line('SGST ' + pct / 2 + '%', rs(tax / 2)); } if (Number(b.tip) > 0) line('Tip', rs(b.tip));
    y += 4; fillRR(M, y, CW, 38, 10, C.brown); text('Total', M + 16, y + 12, 13, FB, C.cream); rtext(rs(b.total), colA - 4, y + 10, 17, FB, C.white); y += 62;
    ctext(fill(c.footer_note, v), W / 2, y, 12, TI, C.brown);

    rect(0, H - 104, W, 104, C.cream); ctext(c.restaurant_name, W / 2, H - 90, 10.5, FB, C.brown); let fy = H - 75;
    [c.address, [c.contact_phone, c.contact_email].filter(Boolean).join('   |   '), c.gstin && 'GSTIN: ' + c.gstin].filter(Boolean).forEach(l => { wrap(l, F, 9, CW - 40).slice(0, 2).forEach(w => { ctext(w, W / 2, fy, 9, F, C.mut); fy += 12; }); });
    ctext('This is a computer-generated bill and needs no signature.', W / 2, H - 22, 8, F, C.mut);
    return doc.save();
  }
  async function download(d, name) {
    const bytes = await make(d), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); a.download = String(name || 'bill.pdf').replace(/[^\w.\-]+/g, '-');
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  return { make, download };
});
