/* ค่าซ่อมจากบิล B-Quik (กติกาที่ผู้ใช้ยืนยันในแชท Car Performance 2 ธ.ค. 2569)
   - DATA.rep = { rows: [[เดือน พ.ศ. 'YYYY-MM', ทะเบียน, ยอดรวม VAT, จำนวนบิล]], from, upto (YYYY-MM-DD ค.ศ.), synced }
   - เดือนที่บิลครบ (ช่วงข้อมูล B-Quik ครอบอย่างน้อย 90% ของวันในเดือน): ใช้ยอดบิลจริงของรถแต่ละคัน
       กระจายเฉลี่ยตามวันทำการ (จ.–ส.) ของเดือน และแบ่งตามสัดส่วนวันที่วิ่งในแต่ละ DC แบบเดียวกับค่าเช่า (ดู repAmt ใน calc)
   - เดือนที่บิลยังไม่ครบ หรือยังไม่มีข้อมูล B-Quik: ใช้อัตราเดิม 040 = 1, 042 = 1.5 บาท/กม.
   - ขั้นต่ำ 1,490 บาท/เดือน (ค่าน้ำมันเครื่อง) สำหรับคันที่มีเที่ยววิ่งในเดือนที่บิลครบ แต่ไม่มีบิล หรือยอดสุทธิไม่เกิน 0
   - ทะเบียนที่ไม่อยู่ในฐานรถไม่นำมาคำนวณ ผู้ดูแลเห็นรายการในหน้าตรวจสอบข้อมูล (DATA.repUnk) */
function repNorm(p) {
  if (!p) return '';
  let s = String(p).replace(/กรุงเทพมหานคร|กรุงเทพฯ|กทม\.?/g, '').replace(/[\s\-\/.]/g, '');
  const m = s.match(/(\d?)([ก-ฮ]{1,3})(\d{1,4})/);
  return m ? m[1] + m[2] + String(parseInt(m[3], 10)) : s;
}

const REP_CM = new Map(), REP_MIN = 1490;
/* ยอดบิลจริงทั้งเดือนของรถคันนี้ (เฉพาะเดือนที่บิลครบ) — calc คูณด้วย วันทำการในช่วง ÷ วันทำการทั้งเดือน */
function repAmt(m, pl) { return REP_CM.get(m + '|' + repNorm(pl)) || 0 }

function repSetup(D, rows, months, REPAIR) {
  const R = D.rep, info = { ok: false, months: {}, upto: '', from: '', synced: '', unk: [] };
  window.REP_INFO = info; REP_CM.clear();
  rows.forEach(r => { r.rr = REPAIR[r.car.ty] || 0 });
  if (!R || !R.rows || !R.rows.length) return info;
  info.ok = true; info.upto = R.upto || ''; info.from = R.from || ''; info.synced = R.synced || '';
  const iso = (m, d) => (+m.slice(0, 4) - 543) + '-' + m.slice(5) + '-' + String(d).padStart(2, '0');
  const last = m => new Date(Date.UTC(+m.slice(0, 4) - 543, +m.slice(5), 0)).getUTCDate();
  /* ช่วงบิลครอบ ≥ 90% ของวันในเดือน ถือว่าครบ (บิลวันสุดท้ายของเดือนมักมาในงวดถัดไป) */
  const DAY = 86400000, dt = s => Date.parse(s + 'T00:00:00Z');
  const cover = m => { if (!R.from || !R.upto) return 0; const a = Math.max(dt(iso(m, 1)), dt(R.from)), b = Math.min(dt(iso(m, last(m))), dt(R.upto)); return b < a ? 0 : ((b - a) / DAY + 1) / last(m) };
  const own = {}; (D.cars || []).forEach(c => { own[repNorm(c[0])] = 1 });
  const amt = {}, nb = {};
  R.rows.forEach(([m, p, a, n]) => { const q = repNorm(p); if (!own[q]) return; const k = String(m) + '|' + q; amt[k] = (amt[k] || 0) + (+a || 0); nb[k] = (nb[k] || 0) + (+n || 0) });
  months.forEach(m => {
    const I = info.months[m] = { how: cover(m) >= 0.9 ? 'bill' : 'fixed', cover: cover(m), bill: 0, bills: 0, cars: 0, est: 0, noKm: 0, basis: [] };
    Object.keys(amt).forEach(k => { if (k.slice(0, m.length + 1) !== m + '|') return; I.bill += amt[k]; I.bills += nb[k]; I.cars++; if (I.how === 'bill') REP_CM.set(k, amt[k]) });
  });
  rows.forEach(r => { if (info.months[r.c.m] && info.months[r.c.m].how === 'bill') r.rr = 0 });
  const ran = {}; rows.forEach(r => { if (r.trip) (ran[r.c.m] = ran[r.c.m] || new Set()).add(r.pl) });
  months.forEach(m => {
    const I = info.months[m]; I.minCars = 0; I.minAmt = 0;
    if (I.how === 'bill') {
      (ran[m] || new Set()).forEach(pl => { const k = m + '|' + repNorm(pl); if ((REP_CM.get(k) || 0) > 0) return; REP_CM.set(k, REP_MIN); I.minCars++; I.minAmt += REP_MIN });
      I.est = 0; REP_CM.forEach((a, k) => { if (k.slice(0, m.length + 1) === m + '|') I.est += a });
    } else I.est = rows.reduce((s, r) => s + (r.c.m === m ? r.km * r.rr : 0), 0);
  });
  info.unk = (D.repUnk || []).filter(r => r && r[1]);
  return info;
}
