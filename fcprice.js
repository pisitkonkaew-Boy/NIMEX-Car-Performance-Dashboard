/* ราคาน้ำมันต่อลิตรจาก NIMEX Fleet Card (ราคาเฉลี่ยถ่วงตามลิตร เฉพาะรถบริษัทใน Car Performance)
   ช่วงราคา = วันที่ 1 ของเดือน และทุกวันจันทร์ (เหมือนเดิม) ใช้ไปจนถึงวันก่อนช่วงถัดไป
   ช่วงที่ Fleet Card ยังไม่มีข้อมูล → ใช้ราคาล่าสุดที่มี (ประมาณการ)
   โหลด Fleet Card ไม่ได้ → ใช้ราคาที่บันทึกไว้ ถ้าเป็น 0 ใช้ราคาก่อนหน้า (ประมาณการ) */
window.FC_API = window.FC_API || 'https://script.google.com/macros/s/AKfycbwwiH-2k3-jzpJngUtZMqmge79oBMLDKkEwULNQ_vwQVFxw6mFRKPFYTH0ULVYuluRn5A/exec';
window.FC_MIN_L = 200; /* ช่วงที่มีน้ำมันน้อยกว่านี้ (ลิตร) ถือว่ายังไม่มีข้อมูล */

function fcSegments(D) {
  const ms = [...new Set(D.rows.map(r => r[0]).concat(Object.keys(D.px || {})))].sort(), out = [];
  ms.forEach(m => {
    const y = +m.slice(0, 4) - 543, mo = +m.slice(5), n = new Date(Date.UTC(y, mo, 0)).getUTCDate(), st = [];
    for (let d = 1; d <= n; d++) if (d === 1 || new Date(Date.UTC(y, mo - 1, d)).getUTCDay() === 1) st.push(d);
    const old = {}; ((D.px || {})[m] || []).forEach(([d, v]) => { old[d] = +v || 0 });
    st.forEach((d, i) => out.push({ m, d, to: i + 1 < st.length ? st[i + 1] - 1 : n, old: old[d] || 0 }));
  });
  return out;
}

function fcApply(D, fc) {
  const norm = s => String(s).replace(/[-\s]/g, ''), plates = new Set(D.cars.map(c => norm(c[0]))), day = {};
  let last = '';
  if (fc && fc.fuel && fc.fuel.rows) fc.fuel.rows.forEach(r => {
    const l = +r[4], b = +r[5]; if (!(l > 0 && b > 0) || !plates.has(norm(r[2]))) return;
    const x = String(r[0]).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!x) return;
    const k = x[3] + '-' + x[2].padStart(2, '0') + '|' + (+x[1]), o = day[k] || (day[k] = [0, 0]); o[0] += l; o[1] += b;
    const s = x[3] + x[2].padStart(2, '0') + x[1].padStart(2, '0'); if (s > last) last = s;
  });
  const seg = fcSegments(D), src = {}, px = {};
  let prev = 0;
  seg.forEach(s => {
    let l = 0, b = 0; for (let d = s.d; d <= s.to; d++) { const o = day[s.m + '|' + d]; if (o) { l += o[0]; b += o[1] } }
    let v, how;
    if (l >= window.FC_MIN_L) { v = Math.round(b / l * 100) / 100; how = 'fc' }
    else if (fc && prev > 0) { v = prev; how = 'est' }
    else if (s.old > 0) { v = s.old; how = 'sheet' }
    else if (prev > 0) { v = prev; how = 'est' }
    else { v = 0; how = 'none' }
    if (v > 0) prev = v;
    (px[s.m] = px[s.m] || []).push([s.d, v]);
    src[s.m + '-' + s.d] = { how, l: Math.round(l), old: s.old };
  });
  D.px = px;
  window.PX_SRC = src;
  window.PX_FC = fc ? { ok: true, last: last ? (+last.slice(6)) + '/' + last.slice(4, 6) + '/' + last.slice(0, 4) : '' } : { ok: false };
  return D;
}

async function fcLoad(D) {
  let fc = null;
  try {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30000);
    const j = await (await fetch(window.FC_API, { signal: ac.signal })).json(); clearTimeout(t);
    if (j && j.ok && j.fuel && j.fuel.rows && j.fuel.rows.length) fc = j;
  } catch (e) { }
  return fcApply(D, fc);
}
