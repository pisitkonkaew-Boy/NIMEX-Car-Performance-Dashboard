/* NIMEX · ผลราย DC ครบทุกตัวชี้วัดในหน้าเดียว (A4 แนวตั้ง 1240×1754 → PNG ×2) · เรียงภาค → DC · ธีม NIMEX Design Kit
   ไฟล์เดียวกันทุกระบบ (ต้นแบบหน้าตา: NIMEX-Check-in-Performance-Dashboard/share.js) · ไม่แตะการคำนวณของระบบ รับเฉพาะค่าที่ระบบคิดไว้
   ต้องโหลด dcpage.js ก่อน (ใช้ NXDC.png)
   NXDA.ui(host, cfg)   cfg = {
     sys, word: 'ภาค'|'โซน', unitN: 'คัน', nLabel,
     kpis() → [{ id, l (ชื่อเต็ม), h ('บรรทัด1|บรรทัด2'), fmt(v), dm: 'pt'|'pct'|'abs', dfmt(|d|), dd (ทศนิยมของจุด), dir: 1|-1|0, pct, grade(v) }],
     sets: [{ id, l, en, kpis: [id ทั้งหมดของชุด], on: [id ที่ติ๊กตั้งต้น], main }]  ชุดละ 1 หน้า · ไม่ใส่ = ชุดเดียวทุกตัวชี้วัด (ใช้ main),
     groups() → [{ id: 'all', l }, { id, l, en }], defGroups() → [id ตามตัวกรองบนหน้า]   ไม่ใส่ = ไม่มีมิติกลุ่ม,
     gradeH ('เกรด|…' หรือ ''), gradeOf (id ตัวชี้วัดที่ให้เกรด · '' = เกรดรวมของแถว), cardGrade(T, allSelected, group) → { id: 'A' },
     regs() → [{ r, dcs: [{ id, name }] }], def() → [id ที่ตรงกับตัวกรองบนหน้า],
     data(Set id, inPrev(id, ภาค), group) → { regs: [{ r, v: {kpi: ค่า}, n, p: {kpi: ค่า}|null, gr, dcs: [{ id, name, v, n, p, gr }] }], T: { v, n, p, pn, gr }, label, prev, filt },
     foot() → คำอธิบายท้ายหน้า, assets() → Promise { logo, fontCss }, save(name, blob), stamp(), say(msg) }
   มิติที่เลือกได้: ระดับแถว (ภาค → DC / รายภาค / อันดับ DC) · กลุ่มข้อมูล (กลุ่มละ 1 หน้า) · คอลัมน์ตัวชี้วัด + ตัวหลัก (จำในเบราว์เซอร์) · ภาค/DC */
(function () {
  'use strict';
  var C = { navy: '#0a2a5e', navy2: '#16478f', gold: '#d4af37', good: '#1d57b8', goodL: '#8fb8ff', bad: '#d7000f', badL: '#ff8a90', mut: '#5a6987', line: '#e6ebf3', bg: '#f4f6fa', sub: '#c9d3e6', band: '#e9eef8' };
  var GC = { A: ['#0a2a5e', '#d4af37'], B: ['#1d57b8', '#ffffff'], C: ['#dce8fb', '#0a2a5e'], D: ['#f6e7b8', '#5c4700'], E: ['#f6d0c2', '#7a2e12'], F: ['#d7000f', '#ffffff'] };
  var W = 1240, H = 1754, X0 = 48, TW = W - 96, Y0 = 310, HH = 44, FOOT = H - 56, cx = null, MAXC = 10;
  var LV = { dc: ['ภาค → DC', 'DC'], reg: ['รายภาค', 'Region'], rank: ['อันดับ DC รวม', 'Rank'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tw(t, size, wt) { if (!cx) cx = document.createElement('canvas').getContext('2d'); cx.font = (wt || 400) + ' ' + size + 'px Prompt,sans-serif'; return cx.measureText(String(t)).width; }
  function fit(t, size, max, wt) { t = String(t == null ? '' : t); if (tw(t, size, wt) <= max) return t; while (t.length > 1 && tw(t + '…', size, wt) > max) t = t.slice(0, -1); return t + '…'; }
  function shrink(t, size, max, wt) { while (size > 9.5 && tw(t, size, wt) > max) size -= .5; return size; }
  function T(x, y, s, size, w, fill, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + (w || 400) + '" fill="' + fill + '" text-anchor="' + (a || 'start') + '">' + esc(s) + '</text>'; }
  function R(x, y, w, h, fill, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"/>'; }
  function ok(v) { return typeof v === 'number' && isFinite(v); }
  function val(k, v) { return ok(v) ? k.fmt(v) : '–'; }
  function diff(k, v, pv) { if (!ok(v) || !ok(pv)) return null; return k.dm === 'pct' ? (pv ? (v - pv) / Math.abs(pv) * 100 : null) : v - pv; }
  /* ผลต่างที่ปัดแล้วเป็น 0 = เท่าเดิม (สีเทา) */
  function dTxt(k, d, short) {
    if (d == null) return ''; var a = Math.abs(d), t = k.dm === 'abs' ? k.dfmt(a) : a.toFixed(k.dm === 'pt' && k.dd ? k.dd : 1);
    return (!+t.replace(/[^\d.]/g, '') ? '± ' : d > 0 ? '▲ ' : '▼ ') + t + (k.dm === 'pct' ? '%' : k.dm === 'pt' && !short ? ' จุด' : '');
  }
  function better(k, d) { if (d == null || !k.dir || dTxt(k, d).charAt(0) === '±') return 0; return (k.dir > 0 ? d > 0 : d < 0) ? 1 : -1; }
  function tone(b, dark) { return b > 0 ? (dark ? C.goodL : C.good) : b < 0 ? (dark ? C.badL : C.bad) : (dark ? C.sub : C.mut); }
  function regName(w, r) { return r.indexOf(w) === 0 || /^[(]|^ไม่|^ยังไม่/.test(r) ? r : w + (/^[A-Za-z]/.test(r) ? ' ' : '') + r; }
  /* ลำดับภาค/โซนเดียวกันทุกระบบ · ชื่ออื่นต่อท้ายตามลำดับเดิมของระบบ · ไม่ระบุภาคอยู่ท้ายสุด */
  var ORDER = ['BKK', 'กลาง', 'ตะวันออก', 'ตะวันตก', 'เหนือ', 'เหนือบน', 'เหนือกลาง', 'เหนือล่าง', 'อีสาน', 'อีสานบน', 'อีสานกลาง', 'อีสานล่าง', 'ใต้', 'ใต้บน', 'ใต้ล่าง'];
  function regSort(L) { var o = function (r) { var i = ORDER.indexOf(r.r); return i >= 0 ? i : /^[(]|^ไม่|^ยังไม่|^-/.test(r.r) ? 999 : 100; }; return L.map(function (r, i) { return [r, i]; }).sort(function (a, b) { return o(a[0]) - o(b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  function sortDcs(L, k) { return L.slice().sort(function (a, b) { var x = a.v[k.id], y = b.v[k.id]; if (!ok(x) || !ok(y)) return (ok(y) ? 1 : 0) - (ok(x) ? 1 : 0) || b.n - a.n; return (k.dir < 0 ? x - y : y - x) || b.n - a.n; }); }

  function columns(K, main, g) {   /* ตัวชี้วัดหลักอยู่หน้า ตามด้วยตัวที่เหลือ กว้างเท่ากัน · คอลัมน์เยอะ = ตัดแถบออก */
    var rest = K.filter(function (k) { return k !== main; }), bar = rest.length <= 7, x = { rk: 66, dc: 88, n: 346, bar: bar ? 366 : 0, main: bar ? 530 : 434 };
    x.gr = x.main + 40; x.d = g ? x.main + 156 : x.main + (bar ? 110 : 80);
    var a = x.d + 8, w = (W - 60 - a) / Math.max(1, rest.length);
    return { x: x, g: g, rest: rest.map(function (k, i) { return { k: k, x: a + w * (i + 1), w: w - 8 }; }) };
  }
  function cardTop(n) { return n > 8 ? 388 : 310; }
  function head2(x, t, anchor, max) { var p = String(t).split('|'); return p.length > 1 ? T(x, Y0 + 19, p[0], shrink(p[0], 12.5, max, 600), 600, C.gold, anchor) + T(x, Y0 + 35, p[1], shrink(p[1], 12.5, max, 600), 600, C.gold, anchor) : T(x, Y0 + 27, fit(p[0], 13, max, 600), 13, 600, C.gold, anchor); }

  function svg(cfg, X, K, main, o) {
    Y0 = cardTop(K.length + 1);
    var lv = o.lv, gOwn = !!main.grade, gCol = gOwn || (!!cfg.gradeH && (!cfg.gradeOf || K.some(function (k) { return k.id === cfg.gradeOf; }))), gOf = function (r) { return gOwn ? main.grade(r.v[main.id]) || '' : r.gr || ''; }, gMain = gOwn || cfg.gradeOf === main.id;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><style>' + (o.fontCss || '') + ' text{font-family:Prompt,sans-serif}</style>' +
      '<linearGradient id="dah" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + C.navy + '"/><stop offset="1" stop-color="#123d80"/></linearGradient>' +
      '<linearGradient id="dac" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="' + C.navy + '"/><stop offset="1" stop-color="' + C.navy2 + '"/></linearGradient></defs>' + R(0, 0, W, H, C.bg);
    /* หัว */
    s += R(0, 0, W, 168, 'url(#dah)') + R(0, 168, W, 6, C.gold) + R(48, 32, 112, 72, '#fff', 10) +
      (o.logo ? '<image href="' + o.logo + '" x="56" y="38" width="96" height="60" preserveAspectRatio="xMidYMid meet"/>' : T(104, 76, 'NIMEX', 20, 700, C.navy, 'middle'));
    s += T(184, 54, fit('ผลราย DC · ' + cfg.sys + ' · ' + (o.set || (o.full ? 'ครบทุกตัวชี้วัด' : K.length + ' ตัวชี้วัด')), 18, 530, 500), 18, 500, C.gold);
    s += '<rect x="' + (W - 508) + '" y="26" width="460" height="58" rx="12" fill="none" stroke="' + C.gold + '" stroke-width="2"/>' + T(W - 490, 62, 'ช่วงวันที่', 15, 500, C.sub) + T(W - 66, 63, X.label, shrink(X.label, 21, 350, 700), 700, C.gold, 'end');
    var ttl = (lv === 'reg' ? 'ผลราย' + cfg.word : lv === 'rank' ? 'อันดับ DC รวมทุก' + cfg.word : 'ผลราย DC เรียงตาม' + cfg.word) + (o.grp ? ' · ' + o.grp : '') + (o.np > 1 ? ' · หน้า ' + (o.page + 1) + '/' + o.np : '');
    s += T(184, 116, ttl, shrink(ttl, 36, 620, 700), 700, '#fff');
    s += T(184, 150, fit(X.regs.length + ' ' + cfg.word + ' · ' + o.ndc + ' DC · ' + (lv === 'dc' ? 'ใน' + cfg.word : '') + 'เรียง ' + main.l + (main.dir < 0 ? ' ต่ำ → สูง' : ' สูง → ต่ำ'), 16, 620), 16, 400, C.sub);
    s += T(W - 48, 116, fit(X.prev ? 'เทียบ ' + X.prev : 'ไม่มีช่วงก่อนหน้า', 16, 440), 16, 400, C.sub, 'end') + T(W - 48, 150, fit(X.filt || '', 14, 400), 14, 400, C.sub, 'end');
    /* การ์ดรวม */
    var N = { id: '_n', l: cfg.nLabel || 'จำนวน' + cfg.unitN, fmt: nf, dm: 'pct', dir: 0 }, cards = [N].concat(K), two = cards.length > 8, per = two ? Math.ceil(cards.length / 2) : cards.length, cw = (TW - (per - 1) * 10) / per, cg = cfg.cardGrade ? cfg.cardGrade(X.T, o.all, o.gid) || {} : {};
    cards.forEach(function (k, i) {
      var x = X0 + (i % per) * (cw + 10), y = 192 + Math.floor(i / per) * 92, h = two ? 84 : 96, v = i ? X.T.v[k.id] : X.T.n, pv = X.T.p ? (i ? X.T.p[k.id] : X.T.pn) : null, d = diff(k, v, pv), t = val(k, v), g = cg[k.id];
      s += R(x, y, cw, h, 'url(#dac)', 12) + R(x, y + h - 5, cw, 5, k === main ? C.gold : '#3d8bff') + T(x + 12, y + 26, k.l, shrink(k.l, 13.5, cw - (g ? 54 : 22), 500), 500, C.gold) +
        T(x + 12, y + (two ? 56 : 60), t, shrink(t, two ? 24 : 27, cw - 22, 700), 700, '#fff') + T(x + cw - 12, y + h - 14, d == null ? '' : dTxt(k, d), shrink(dTxt(k, d), 13, cw - 22, 600), 600, tone(better(k, d), 1), 'end');
      if (g) s += chip(x + cw - 24, y + 21, g, 19);
    });
    /* ตาราง */
    var L = o.rows, rh = o.rh, col = columns(K, main, gCol), x = col.x, tbH = HH + L.length * rh, fs = Math.max(11, Math.min(15, rh * 0.56)), bw = 78, mx = main.pct ? 100 : 0;
    L.forEach(function (it) { if (it.t === 'd' && ok(it.s.v[main.id])) mx = Math.max(mx, Math.abs(it.s.v[main.id])); });
    s += '<rect x="' + X0 + '" y="' + Y0 + '" width="' + TW + '" height="' + tbH + '" rx="12" fill="#fff" stroke="' + C.line + '"/><path d="M' + X0 + ' ' + (Y0 + HH) + 'V' + (Y0 + 12) + 'Q' + X0 + ' ' + Y0 + ' ' + (X0 + 12) + ' ' + Y0 + 'H' + (X0 + TW - 12) + 'Q' + (X0 + TW) + ' ' + Y0 + ' ' + (X0 + TW) + ' ' + (Y0 + 12) + 'V' + (Y0 + HH) + 'Z" fill="' + C.navy + '"/>';
    s += T(x.rk, Y0 + 27, '#', 13, 600, C.gold, 'middle') + T(x.dc, Y0 + 27, lv === 'reg' ? cfg.word : 'DC', 13, 600, C.gold) + T(x.n, Y0 + 27, cfg.unitN, 13, 600, C.gold, 'end') + head2(x.main, main.h || main.l, 'end', x.bar ? 160 : 82) + (col.g ? head2(x.gr, gOwn ? 'เกรด' : cfg.gradeH, 'middle', 62) : '') + T(x.d, Y0 + 27, 'เทียบ', 13, 600, C.gold, 'end');
    col.rest.forEach(function (c) { s += head2(c.x, c.k.h || c.k.l, 'end', c.w); });
    L.forEach(function (it, i) {
      var y = Y0 + HH + i * rh, ty = y + rh / 2 + fs * 0.36, r = it.s, reg = it.t === 'r', ink = C.navy, wt = reg ? 700 : 400, v = r.v[main.id], d = r.p ? diff(main, v, r.p[main.id]) : null, gr = gOf(r), dt = d == null ? '–' : dTxt(main, d, true);
      if (reg) s += R(X0 + 1, y, TW - 2, rh, C.band) + R(X0 + 1, y, 5, rh, C.gold) + T(x.dc - 22, ty, fit(regName(cfg.word, r.r) + ' · ' + r.dcs.length + ' DC' + (it.c ? ' (ต่อ)' : ''), fs, 232, 700), fs, 700, C.navy);
      else {
        var nm = lv === 'reg' ? regName(cfg.word, r.r) + ' · ' + r.dcs.length + ' DC' : r.name, rw = lv === 'rank' ? tw(it.r.r, fs - 2) + 10 : 0;
        s += T(x.rk, ty, String(it.k), fs - 1, 400, C.mut, 'middle') + T(x.dc, ty, fit(nm, fs, 222 - rw, 500), fs, 500, ink) + (rw ? T(312, ty, it.r.r, fs - 2, 400, C.mut, 'end') : '');
      }
      s += T(x.n, ty, nf(r.n), fs, wt, reg ? C.navy : C.mut, 'end');
      var bc = gr && gMain ? (gr === 'F' ? C.bad : gr === 'D' ? '#e08a2b' : gr === 'C' ? C.gold : C.good) : ok(v) && v < 0 ? C.bad : '#6d93d2';
      if (x.bar && (!reg || main.pct)) s += R(x.bar, y + rh / 2 - 4, bw, 8, C.line, 4) + (ok(v) && mx ? R(x.bar, y + rh / 2 - 4, (bw * Math.min(1, Math.abs(v) / mx)).toFixed(1), 8, bc, 4) : '');
      s += T(x.main, ty, val(main, v), fs, 700, ok(v) && v < 0 ? C.bad : ink, 'end');
      if (col.g) s += gr ? chip(x.gr, y + rh / 2, gr, Math.min(20, rh - 3)) : T(x.gr, ty, '–', fs, 400, C.mut, 'middle');
      s += T(x.d, ty, dt, fs - 1, 600, tone(better(main, d)), 'end');
      col.rest.forEach(function (c) { var q = r.v[c.k.id]; s += T(c.x, ty, val(c.k, q), fs, wt, ok(q) && q < 0 ? C.bad : ink, 'end'); });
      var nx = L[i + 1]; if (nx && !reg && nx.t !== 'r') s += '<line x1="' + (X0 + 8) + '" x2="' + (X0 + TW - 8) + '" y1="' + (y + rh) + '" y2="' + (y + rh) + '" stroke="' + C.line + '"/>';
    });
    if (o.last) {
      var yy = Y0 + tbH + 8, t2 = yy + 21, q = X.T, v2 = q.v[main.id], d2 = q.p ? diff(main, v2, q.p[main.id]) : null;
      s += R(X0, yy, TW, 32, C.navy, 10) + T(x.rk, t2, 'รวมทุก DC ที่เลือก', 14, 700, C.gold) + T(x.n, t2, nf(q.n), 14, 700, '#fff', 'end') + T(x.main, t2, val(main, v2), shrink(val(main, v2), 14, x.main - x.n - 12, 700), 700, '#fff', 'end') +
        (col.g && gOf(q) ? T(x.gr, t2, gOf(q), 14, 700, C.gold, 'middle') : '') + T(x.d, t2, d2 == null ? '–' : dTxt(main, d2, true), 13, 600, tone(better(main, d2), 1), 'end');
      col.rest.forEach(function (c) { var t = val(c.k, q.v[c.k.id]); s += T(c.x, t2, t, shrink(t, 14, c.w + 4, 700), 700, '#fff', 'end'); });
    }
    var foot = 'NIMEX Express · ' + (cfg.foot && cfg.foot(main) ? cfg.foot(main) + ' · ' : '') + 'เทียบ = ' + main.l + ' เทียบช่วงก่อน' + (main.dm === 'pt' ? ' (จุด)' : '') + ' · น้ำเงิน ดีขึ้น · แดง แย่ลง';
    s += R(48, FOOT, TW, 2, C.gold) + T(48, H - 24, foot, shrink(foot, 13, 930), 400, C.mut) + T(W - 48, H - 24, cfg.sys, 13, 600, C.navy, 'end');
    return { svg: s + '</svg>', W: W, H: H };
  }
  function nf(v) { return ok(v) ? Math.round(v).toLocaleString('en-US') : '–'; }
  function chip(x, yc, g, h) { var c = GC[g] || GC.F; return '<rect x="' + (x - 14) + '" y="' + (yc - h / 2) + '" width="28" height="' + h + '" rx="6" fill="' + c[0] + '"' + (g === 'A' ? ' stroke="' + C.gold + '" stroke-width=".8"' : '') + '/>' + T(x, yc + 4.4, g, 12.5, 700, c[1], 'middle'); }

  /* ช่วงก่อนนับ DC ที่เลือก + DC ที่ช่วงนี้ไม่มีข้อมูลแล้ว เมื่อเลือกครบทั้งภาค/ทั้งหมด → ยอดช่วงก่อนตรงกับหน้าเว็บ */
  function prevOf(cfg, sel) {
    var ids = {}, full = {}, all = true;
    cfg.regs().forEach(function (r) { var f = true; r.dcs.forEach(function (d) { ids[d.id] = 1; if (!sel.has(String(d.id))) f = all = false; }); full[r.r] = f; });
    return function (id, r) { return sel.has(String(id)) || (!ids[id] && (all || !!full[r])); };
  }
  function setsOf(cfg) { return cfg.sets || [{ id: '', l: '', en: '', main: cfg.main }]; }
  function kpisOf(cfg, set) { var K = cfg.kpis(); return set.kpis ? set.kpis.map(function (id) { return K.filter(function (k) { return k.id === id; })[0]; }).filter(Boolean) : K; }
  /* 1 งาน = กลุ่ม × ชุด × ระดับ · ≤ ~78 แถว = หน้าเดียว เกินนั้นแบ่งหน้าและทวนหัวภาค · เกิน 10 ตัวชี้วัด = แบ่งหน้าตามคอลัมน์ (ตัวหลักซ้ำทุกหน้า)
     opt = { sel: Set, all, levels: ['dc'], groups: ['all'], cols: { ชุด: [id] }, main: { ชุด: id } } → Promise { pages: [{ name, svg, W, H }], miss: [กลุ่มที่ไม่มีข้อมูล] } */
  function build(cfg, opt) {
    var G = cfg.groups ? cfg.groups() : [{ id: 'all', l: '' }], jobs = [], miss = [], inP = prevOf(cfg, opt.sel);
    G.filter(function (g) { return opt.groups.indexOf(g.id) >= 0; }).forEach(function (g) {
      var X = cfg.data(opt.sel, inP, g.id), nd = 0; X.regs = regSort(X.regs).filter(function (r) { return r.dcs.length; }); X.regs.forEach(function (r) { nd += r.dcs.length; });
      if (!nd) { miss.push(g.l); return; }
      setsOf(cfg).forEach(function (st) {
        var KA = kpisOf(cfg, st), want = opt.cols && opt.cols[st.id], K = want ? KA.filter(function (k) { return want.indexOf(k.id) >= 0; }) : KA; if (!K.length) return;
        var mid = (opt.main && opt.main[st.id]) || st.main, main = K.filter(function (k) { return k.id === mid; })[0] || K[0], rest = K.filter(function (k) { return k !== main; }), parts = [];
        do { var take = rest.splice(0, MAXC - 1); parts.push(K.filter(function (k) { return k === main || take.indexOf(k) >= 0; })); } while (rest.length);
        opt.levels.forEach(function (lv) { parts.forEach(function (KP, pi) { jobs.push({ g: g, X: X, st: st, K: KP, main: main, lv: lv, pi: pi, pn: parts.length, full: K.length === KA.length, nd: nd }); }); });
      });
    });
    if (!jobs.length) return Promise.reject(new Error('empty'));
    return cfg.assets().then(function (as) {
      var out = [];
      jobs.forEach(function (J) {
        var L = [], n = 0, X = J.X;
        if (J.lv === 'reg') sortDcs(X.regs, J.main).forEach(function (r) { L.push({ t: 'd', s: r, k: ++n, r: r }); });
        else if (J.lv === 'rank') { var own = new Map(), A = []; X.regs.forEach(function (r) { r.dcs.forEach(function (d) { own.set(d, r); A.push(d); }); }); sortDcs(A, J.main).forEach(function (d) { L.push({ t: 'd', s: d, k: ++n, r: own.get(d) }); }); }
        else X.regs.forEach(function (r) { L.push({ t: 'r', s: r }); sortDcs(r.dcs, J.main).forEach(function (d) { L.push({ t: 'd', s: d, k: ++n, r: r }); }); });
        var avail = FOOT - 12 - cardTop(J.K.length + 1) - HH - 40, rh = Math.min(J.lv === 'reg' ? 42 : 34, avail / L.length), P = [L];
        if (rh < 16) { rh = 20; var per = Math.floor(avail / rh); P = []; while (L.length) { var pg = L.splice(0, per); if (pg.length > 1 && L.length && pg[pg.length - 1].t === 'r') L.unshift(pg.pop()); if (J.lv === 'dc' && L.length && L[0].t === 'd') L.unshift({ t: 'r', s: L[0].r, c: 1 }); P.push(pg); } }
        P.forEach(function (rows, i) {
          var c = svg(cfg, X, J.K, J.main, { rows: rows, rh: rh, page: i, np: P.length, last: i === P.length - 1, logo: as.logo, fontCss: as.fontCss, ndc: J.nd, all: opt.all, lv: J.lv, gid: J.g.id, grp: J.g.id === 'all' ? '' : J.g.l, set: J.st.l, full: J.full });
          c.name = ['DC-A4', J.st.en, J.lv === 'dc' ? '' : LV[J.lv][1], J.g.id === 'all' ? '' : J.g.en, J.pn > 1 ? 'c' + (J.pi + 1) : '', P.length > 1 ? 'p' + (i + 1) : ''].filter(Boolean).join('-'); out.push(c);
        });
      });
      return { pages: out, miss: miss };
    });
  }
  function zipLib() { return window.JSZip ? Promise.resolve(window.JSZip) : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = function () { res(window.JSZip); }; s.onerror = function () { rej(new Error('lib')); }; document.head.appendChild(s); }); }

  /* กล่องเลือก · ภาค/DC และกลุ่ม: ยังไม่แตะ = ตามตัวกรองบนหน้า เลือกเองแล้วจำไว้จนปิดหน้าเว็บ · ระดับ/คอลัมน์/ตัวหลัก: จำในเบราว์เซอร์นี้ */
  var mem = { sel: null, all: false, grp: null };
  function load(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function ui(host, cfg) {
    var old = document.getElementById('nxda-box'); if (old) old.remove();
    if (!host) return null;
    var regs = regSort(cfg.regs()), ids = [].concat.apply([], regs.map(function (r) { return r.dcs.map(function (d) { return String(d.id); }); })), say = cfg.say || function () {}, LS = 'nimex-nxda:' + cfg.sys, sv = load(LS);
    var G = cfg.groups ? cfg.groups() : [], gid = G.map(function (g) { return g.id; }), sets = setsOf(cfg).map(function (s) { return { id: s.id, l: s.l, main: s.main, on: s.on, K: kpisOf(cfg, s) }; });
    var sel = new Set(mem.all ? ids : mem.sel ? Array.from(mem.sel).filter(function (i) { return ids.indexOf(i) >= 0; }) : cfg.def().map(String));
    var grp = G.length ? (mem.grp || (cfg.defGroups ? cfg.defGroups() : ['all'])).filter(function (g) { return gid.indexOf(g) >= 0; }) : ['all']; if (!grp.length) grp = ['all'];
    var lev = (Array.isArray(sv.lv) ? sv.lv : ['dc']).filter(function (l) { return LV[l]; }), cols = {}, main = {}; if (!lev.length) lev = ['dc'];
    /* เก็บเฉพาะตัวที่ "ไม่ติ๊ก" → ตัวชี้วัดที่เพิ่มภายหลังแสดงเอง */
    sets.forEach(function (s) { var off = (sv.off || {})[s.id]; cols[s.id] = s.K.map(function (k) { return k.id; }).filter(function (id) { return off ? off.indexOf(id) < 0 : !s.on || s.on.indexOf(id) >= 0; }); main[s.id] = (sv.main || {})[s.id] || s.main; });
    var box = document.createElement('div'), ctl = 'font:inherit;font-size:13.5px;min-height:40px;padding:8px 10px;border:1px solid var(--line,#c3cfe2);border-radius:10px;background:var(--panel,#fff);color:var(--ink,#0b1f3f);max-width:100%', btn = 'font:inherit;font-size:13.5px;font-weight:500;min-height:40px;padding:8px 14px;border-radius:999px;cursor:pointer;border:1px solid #0a2a5e;background:#e6eefb;color:#0a2a5e';
    var card = 'border:1px solid var(--line,#dbe3f0);border-radius:10px;padding:8px 10px;min-width:0', sm = 'cursor:pointer;font-size:13.5px;font-weight:500;min-height:26px', row = 'display:flex;gap:6px 16px;flex-wrap:wrap', hd = 'font-size:13.5px;font-weight:600', wd = function (t) { return t.replace(/ภาค/g, cfg.word); };
    var chk = function (a, v, on, t) { return '<label style="font-size:13.5px;cursor:pointer;display:inline-flex;gap:6px;align-items:center;min-height:30px"><input type="checkbox" ' + a + '="' + esc(v) + '"' + (on ? ' checked' : '') + '> ' + esc(t) + '</label>'; };
    box.id = 'nxda-box'; box.style.cssText = 'display:grid;gap:10px;border:1.5px solid #d4af37;border-radius:12px;padding:12px;margin-top:10px;min-width:0;text-align:left';
    box.innerHTML = '<b>ผลราย DC · A4 แนวตั้ง · รวมทุกตัวชี้วัด</b><div style="font-size:13px;line-height:1.6;opacity:.8">ช่วงวันที่และตัวกรองอื่นตามหน้า · กดส่งออกได้เลย หรือเลือกมิติก่อน</div>' +
      '<div><div style="' + hd + '">ระดับแถว</div><div style="' + row + '">' + Object.keys(LV).map(function (l) { return chk('data-l', l, lev.indexOf(l) >= 0, wd(LV[l][0])); }).join('') + '</div></div>' +
      (G.length > 1 ? '<div><div style="' + hd + '">กลุ่มข้อมูล (กลุ่มละ 1 ภาพ)</div><div style="' + row + '">' + G.map(function (g) { return chk('data-g', g.id, grp.indexOf(g.id) >= 0, g.l); }).join('') + '</div></div>' : '') +
      sets.map(function (s, i) { return '<details style="' + card + '"><summary style="' + sm + '">ตัวชี้วัด' + (s.l ? ' · ' + esc(s.l) : '') + ' <small data-kc="' + i + '"></small></summary><div style="display:grid;gap:2px 12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));margin-top:6px">' + s.K.map(function (k) { return chk('data-k="' + i + '" data-v', k.id, cols[s.id].indexOf(k.id) >= 0, k.l); }).join('') + '</div></details>' +
        '<label style="font-size:13.5px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">ตัวหลัก' + (s.l ? ' · ' + esc(s.l) : '') + ' (เรียง + เทียบ) <select data-m="' + i + '" style="' + ctl + '"></select></label>'; }).join('') +
      '<details style="' + card + '"><summary style="' + sm + '">' + cfg.word + ' / DC <small data-cnt role="status"></small></summary><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button type="button" data-a="all" style="' + btn + '">เลือกทั้งหมด</button><button type="button" data-a="none" style="' + btn + '">ล้าง</button><button type="button" data-a="page" style="' + btn + '">ตามตัวกรองบนหน้า</button></div>' +
      '<div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));align-items:start">' + regs.map(function (r, i) {
        return '<details style="' + card + '"><summary style="cursor:pointer;font-size:13.5px"><label style="cursor:pointer"><input type="checkbox" data-r="' + i + '"> ' + esc(regName(cfg.word, r.r)) + ' <small>(' + r.dcs.length + ' DC)</small></label></summary><div style="display:grid;gap:6px;max-height:220px;overflow:auto;margin-top:8px">' +
          r.dcs.map(function (d) { return '<label style="font-size:13px;cursor:pointer"><input type="checkbox" data-d="' + esc(d.id) + '"> ' + esc(d.name) + '</label>'; }).join('') + '</div></details>'; }).join('') + '</div></details>' +
      '<div style="display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center"><button type="button" data-a="go" style="' + btn + ';border-color:#b8901f;background:linear-gradient(180deg,#f0d57a,#d4af37);font-weight:600">ผลราย DC (PNG A4)</button><span data-pg style="font-size:13px" role="status"></span></div>';
    host.after(box);
    function keep() { mem.all = sel.size === ids.length; mem.sel = sel; }
    function store() { var off = {}; sets.forEach(function (s) { off[s.id] = s.K.map(function (k) { return k.id; }).filter(function (id) { return cols[s.id].indexOf(id) < 0; }); }); sv.off = off; sv.main = main; sv.lv = lev; try { localStorage.setItem(LS, JSON.stringify(sv)); } catch (e) {} }
    function imgs() { return lev.length * grp.length * sets.reduce(function (a, s) { var n = cols[s.id].length; return a + (n ? Math.max(1, Math.ceil((n - 1) / (MAXC - 1))) : 0); }, 0); }
    function sync() {
      regs.forEach(function (r, i) { var on = r.dcs.filter(function (d) { return sel.has(String(d.id)); }).length, c = box.querySelector('[data-r="' + i + '"]'); c.checked = on === r.dcs.length; c.indeterminate = on > 0 && on < r.dcs.length; });
      box.querySelectorAll('[data-d]').forEach(function (c) { c.checked = sel.has(c.dataset.d); }); box.querySelector('[data-cnt]').textContent = '· เลือก ' + sel.size + ' จาก ' + ids.length + ' DC';
      sets.forEach(function (s, i) {
        var C1 = cols[s.id], m = C1.indexOf(main[s.id]) >= 0 ? main[s.id] : C1.indexOf(s.main) >= 0 ? s.main : C1[0] || ''; box.querySelector('[data-kc="' + i + '"]').textContent = '· เลือก ' + C1.length + ' จาก ' + s.K.length;
        main[s.id] = m; var e = box.querySelector('[data-m="' + i + '"]'); e.disabled = !C1.length; e.innerHTML = s.K.filter(function (k) { return C1.indexOf(k.id) >= 0; }).map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === m ? ' selected' : '') + '>' + esc(k.l) + '</option>'; }).join('');
      });
      var n = imgs(); box.querySelector('[data-pg]').textContent = !sel.size ? 'เลือก DC อย่างน้อย 1 แห่ง' : !n ? 'เลือกระดับ กลุ่ม และตัวชี้วัดอย่างน้อย 1 อย่าง' : n === 1 ? 'ได้ 1 ภาพ' : 'ได้ ' + n + ' ภาพ (ZIP)';
      box.querySelector('[data-a="go"]').disabled = !n || !sel.size;
    }
    function tog(L, v, on, order) { var A = L.filter(function (x) { return x !== v; }); if (on) A.push(v); return order.filter(function (x) { return A.indexOf(x) >= 0; }); }
    sync();
    box.addEventListener('change', function (e) {
      var t = e.target, d = t.dataset; e.stopPropagation();
      if (d.m != null) { main[sets[+d.m].id] = t.value; store(); }
      else if (d.l != null) { lev = tog(lev, d.l, t.checked, Object.keys(LV)); if (lev.length) store(); }
      else if (d.g != null) { grp = tog(grp, d.g, t.checked, gid); mem.grp = grp.length ? grp : null; }
      else if (d.k != null) { var s = sets[+d.k]; cols[s.id] = tog(cols[s.id], d.v, t.checked, s.K.map(function (k) { return k.id; })); store(); }
      else if (d.r != null) { regs[+d.r].dcs.forEach(function (x) { t.checked ? sel.add(String(x.id)) : sel.delete(String(x.id)); }); keep(); }
      else if (d.d != null) { t.checked ? sel.add(d.d) : sel.delete(d.d); keep(); }
      sync();
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
      if (a === 'all') { sel = new Set(ids); keep(); sync(); } else if (a === 'none') { sel = new Set(); keep(); sync(); } else if (a === 'page') { sel = new Set(cfg.def().map(String)); mem.sel = null; mem.all = false; sync(); }
      else if (a === 'go') {
        if (!window.NXDC) return say('ส่งออกไม่ได้: โหลดไฟล์ dcpage.js ไม่สำเร็จ');
        b.disabled = true; say('กำลังสร้างผลราย DC…'); var st = cfg.stamp(), miss = [];
        Promise.resolve(document.fonts && document.fonts.ready).then(function () { return build(cfg, { sel: new Set(sel), all: sel.size === ids.length, levels: lev, groups: grp, cols: cols, main: main }); })
          .then(function (Q) { miss = Q.miss; return Q.pages.reduce(function (ch, c, i) { return ch.then(function (A) { if (Q.pages.length > 1) say('กำลังสร้างผลราย DC… ' + (i + 1) + '/' + Q.pages.length); return NXDC.png(c, 2).then(function (x) { A.push([st + '-' + c.name + '.png', x]); return A; }); }); }, Promise.resolve([])); })
          .then(function (B) { if (B.length === 1) return cfg.save(B[0][0], B[0][1]); return zipLib().then(function (Z) { var z = new Z(); B.forEach(function (x) { z.file(x[0], x[1]); }); return z.generateAsync({ type: 'blob' }); }).then(function (x) { return cfg.save(st + '-DC-A4.zip', x); }); })
          .then(function () { say('✓ ดาวน์โหลดผลราย DC (A4) แล้ว' + (miss.length ? ' · ไม่มีข้อมูล: ' + miss.join(', ') : '')); }).catch(function (er) { console.error(er); say(er && er.message === 'empty' ? 'ไม่มีข้อมูลของ DC ที่เลือกในช่วงนี้' : 'สร้างผลราย DC ไม่สำเร็จ'); }).then(function () { sync(); });
      }
    });
    return box;
  }
  window.NXDA = { ui: ui, build: build, V: 2 };
})();
