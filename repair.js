/* ค่าซ่อมจากบิล B-Quik (ทางเลือก ข. ที่ผู้ใช้เลือก 2 ธ.ค. 2569)
   - DATA.rep = { rows: [[เดือน พ.ศ. 'YYYY-MM', ทะเบียน(normPlate), ยอดรวม VAT, จำนวนบิล]], from, upto (YYYY-MM-DD ค.ศ.), synced }
   - เดือนที่บิลครบ (ช่วงข้อมูล B-Quik ครอบอย่างน้อย 90% ของวันในเดือน): ค่าซ่อมต่อ กม. ของรถ = ยอดบิลของรถในเดือน ÷ กม. ทั้งเดือนของรถ → กระจายตาม กม. ที่วิ่ง
   - เดือนที่บิลยังไม่ครบ: ประมาณการ = ยอดบิล ÷ กม. ของรถคันนั้นใน 3 เดือนล่าสุดที่บิลครบ
       รถไม่มี กม. ในช่วงนั้น → ค่าเฉลี่ยของชนิดรถ · ยังไม่มีเดือนที่บิลครบ → อัตราเดิม (040 = 1, 042 = 1.5 บาท/กม.)
   - ไม่มีข้อมูล B-Quik → อัตราเดิมทั้งหมด */
function repNorm(p) {
  if (!p) return '';
  let s = String(p).replace(/กรุงเทพมหานคร|กรุงเทพฯ|กทม\.?/g, '').replace(/[\s\-\/.]/g, '');
  const m = s.match(/(\d?)([ก-ฮ]{1,3})(\d{1,4})/);
  return m ? m[1] + m[2] + String(parseInt(m[3], 10)) : s;
}

function repSetup(D, rows, months, REPAIR) {
  const R = D.rep, info = { ok: false, months: {}, upto: '', from: '', synced: '' };
  window.REP_INFO = info;
  if (!R || !R.rows || !R.rows.length) { rows.forEach(r => { r.rr = REPAIR[r.car.ty] || 0 }); return info; }
  info.ok = true; info.upto = R.upto || ''; info.from = R.from || ''; info.synced = R.synced || '';
  const iso = (m, d) => (+m.slice(0, 4) - 543) + '-' + m.slice(5) + '-' + String(d).padStart(2, '0');
  const last = m => new Date(Date.UTC(+m.slice(0, 4) - 543, +m.slice(5), 0)).getUTCDate();
  /* ช่วงบิลครอบ ≥ 90% ของวันในเดือน ถือว่าครบ (บิลวันสุดท้ายของเดือนมักมาในงวดถัดไป) */
  const DAY = 86400000, dt = s => Date.parse(s + 'T00:00:00Z');
  const cover = m => { if (!R.from || !R.upto) return 0; const a = Math.max(dt(iso(m, 1)), dt(R.from)), b = Math.min(dt(iso(m, last(m))), dt(R.upto)); return b < a ? 0 : ((b - a) / DAY + 1) / last(m) };
  const full = m => cover(m) >= 0.9;
  const comp = months.filter(full);
  const key = (m, p) => m + '|' + p;
  const amt = {}, nb = {};
  R.rows.forEach(([m, p, a, n]) => { const k = key(String(m), repNorm(p)); amt[k] = (amt[k] || 0) + (+a || 0); nb[k] = (nb[k] || 0) + (+n || 0) });
  const plOf = {}, tyOf = {}; rows.forEach(r => { if (!plOf[r.pl]) { plOf[r.pl] = repNorm(r.pl); tyOf[r.pl] = r.car.ty } });
  const km = {}; rows.forEach(r => { const k = key(r.c.m, plOf[r.pl]); km[k] = (km[k] || 0) + r.km });
  const carList = Object.keys(plOf);
  /* months used for an estimate: the 3 latest complete months before m; none before → the nearest after */
  const basis = m => { const b = comp.filter(x => x < m).slice(-3); return b.length ? b : comp.filter(x => x > m).slice(0, 3) };
  const rate = {};
  months.forEach(m => {
    const I = info.months[m] = { how: full(m) ? 'bill' : (comp.length ? 'est' : 'fixed'), cover: cover(m), bill: 0, bills: 0, cars: 0, est: 0, noKm: 0, basis: [] };
    /* bill totals of company cars in this month (shown even when the month is still an estimate) */
    carList.forEach(pl => { const k = key(m, plOf[pl]); if (amt[k]) { I.bill += amt[k]; I.bills += nb[k] || 0; I.cars++ } });
    if (I.how === 'bill') {
      carList.forEach(pl => { const k = key(m, plOf[pl]), a = amt[k] || 0, d = km[k] || 0; rate[k] = d > 0 ? a / d : 0; if (a > 0 && !(d > 0)) I.noKm += a });
    } else if (I.how === 'est') {
      const B = I.basis = basis(m), tA = {}, tK = {};
      carList.forEach(pl => { B.forEach(x => { const k = key(x, plOf[pl]), t = tyOf[pl]; tA[t] = (tA[t] || 0) + (amt[k] || 0); tK[t] = (tK[t] || 0) + (km[k] || 0) }) });
      carList.forEach(pl => {
        let a = 0, d = 0; B.forEach(x => { const k = key(x, plOf[pl]); a += amt[k] || 0; d += km[k] || 0 });
        const t = tyOf[pl]; rate[key(m, plOf[pl])] = d > 0 ? a / d : (tK[t] > 0 ? tA[t] / tK[t] : REPAIR[t] || 0);
      });
    } else carList.forEach(pl => { rate[key(m, plOf[pl])] = REPAIR[tyOf[pl]] || 0 });
  });
  rows.forEach(r => { const v = rate[key(r.c.m, plOf[r.pl])]; r.rr = v >= 0 ? v : (REPAIR[r.car.ty] || 0) });
  months.forEach(m => { const I = info.months[m]; if (I.how !== 'bill') I.est = rows.reduce((s, r) => s + (r.c.m === m ? r.km * r.rr : 0), 0) });
  return info;
}
