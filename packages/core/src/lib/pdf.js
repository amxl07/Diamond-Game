// A minimal PDF writer (no library). Used for sample evidence in the demo seed and for printable exports.
export function pdfAscii(s) {
  return String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/₹/g, 'Rs ').replace(/·/g, '-').replace(/→/g, '->').replace(/[^\x20-\x7E]/g, '?');
}
export function makePdf(blocks) {
  const lines = [];
  const wrap = (txt, width) => { const out = []; String(txt).split(/\n/).forEach(par => { let cur = ''; par.split(/\s+/).forEach(w => { if ((cur + ' ' + w).trim().length > width) { if (cur) out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); out.push(cur); }); return out; };
  for (const b of blocks) {
    const t = pdfAscii(b.text || '');
    if (b.t === 'h') { wrap(t, 60).forEach(l => lines.push({ f: 'F2', s: 16, l })); lines.push({ gap: 6 }); }
    else if (b.t === 's') { lines.push({ gap: 8 }); wrap(t, 80).forEach(l => lines.push({ f: 'F2', s: 12, l })); }
    else if (b.t === 'b') wrap(t, 92).forEach(l => lines.push({ f: 'F2', s: 10, l }));
    else { wrap(t, 92).forEach(l => lines.push({ f: 'F1', s: 10, l })); lines.push({ gap: 3 }); }
  }
  const pages = []; let cur = [], y = 800;
  for (const ln of lines) { const h = ln.gap || ln.s + 4; if (y - h < 50) { pages.push(cur); cur = []; y = 800; } cur.push({ ln, y }); y -= h; }
  pages.push(cur);
  const esc = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const objs = []; objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'; objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
  const kids = []; let n = 5;
  pages.forEach((pg, i) => {
    const c = 'BT\n' + pg.filter(p => !p.ln.gap).map(p => `/${p.ln.f} ${p.ln.s} Tf 1 0 0 1 50 ${p.y} Tm (${esc(p.ln.l)}) Tj`).join('\n') + `\n/F1 8 Tf 1 0 0 1 50 30 Tm (Page ${i + 1} of ${pages.length}) Tj\nET`;
    const pid = n++, cid = n++; kids.push(pid + ' 0 R');
    objs[pid] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${cid} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`;
    objs[cid] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`;
  });
  objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n'; const offs = [];
  for (let i = 1; i < objs.length; i++) { offs[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const x = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  return out + `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
}
export const pdfBase64 = blocks => btoa(makePdf(blocks));
