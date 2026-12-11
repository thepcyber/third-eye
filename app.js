// จับยามสามตา (Third-Eye Divination)

const DIRS = [null,
  { n:1, name:'ทักษิณ', desc:'ทิศใต้',               vx:0,       vy:1 },
  { n:2, name:'อาคเนย์', desc:'ทิศตะวันออกเฉียงใต้', vx:.7071,   vy:.7071 },
  { n:3, name:'บูรพา',  desc:'ทิศตะวันออก',          vx:1,       vy:0 },
  { n:4, name:'อีสาน',  desc:'ทิศตะวันออกเฉียงเหนือ', vx:.7071,   vy:-.7071 },
  { n:5, name:'อุดร',   desc:'ทิศเหนือ',             vx:0,       vy:-1 },
  { n:6, name:'พายัพ',  desc:'ทิศตะวันตกเฉียงเหนือ',  vx:-.7071,  vy:-.7071 },
  { n:7, name:'ประจิม', desc:'ทิศตะวันตก',           vx:-1,      vy:0 },
  { n:8, name:'หรดี',   desc:'ทิศตะวันตกเฉียงใต้',    vx:-.7071,  vy:.7071 }
];

// ไม้ขีดทับกัน: ไม้ที่ 1 (ล่างสุด) หายากที่สุด ... ไม้ที่ 4 (บนสุด) ง่ายที่สุด
// key = pos % 4
const AXIS = {
  1: { stick:1, score:4, label:'ยากมาก', axis:'แนวเหนือ–ใต้ (ไม้ที่ 1)' },
  3: { stick:2, score:3, label:'ยาก',     axis:'แนวตะวันออก–ตะวันตก (ไม้ที่ 2)' },
  0: { stick:3, score:2, label:'ปานกลาง', axis:'แนวอีสาน–หรดี (ไม้ที่ 3)' },
  2: { stick:4, score:1, label:'ง่าย',    axis:'แนวพายัพ–อาคเนย์ (ไม้ที่ 4)' }
};
const OVERALL = ['', 'หาง่ายมาก', 'หาง่าย', 'ปานกลาง', 'หายาก', 'หายากมาก'];

const LOST_SET = new Set([3, 6, 9, 12, 15]);
const WEEKDAYS = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];

const $ = id => document.getElementById(id);

/* ---------- ข้างขึ้น/ข้างแรม ----------
   ใช้ดวงจันทร์เฉลี่ย (Meeus) ดูติถีตอนรุ่งเช้า 06:00 น. เวลาไทย
   ตรวจกับ 15 ก.พ. 2567 = ขึ้น 6 ค่ำ และ 11 ธ.ค. 2569 = ขึ้น 2 ค่ำ */
const SYNODIC = 29.530588861;
const EPOCH_NEW_MOON = 2451550.09766;

function lunarInfo(y, m, d) {
  const jd = Date.UTC(y, m, d, 6 - 7, 0, 0) / 86400000 + 2440587.5;
  const age = (((jd - EPOCH_NEW_MOON) % SYNODIC) + SYNODIC) % SYNODIC;
  const tithi = Math.min(30, Math.floor(age / (SYNODIC / 30)) + 1); // 1..30
  return {
    waxing: tithi <= 15,
    n: tithi <= 15 ? tithi : tithi - 15,
    frac: age / SYNODIC
  };
}

/* ---------- สูตรยามสามตา ---------- */
function divine(n) {
  const pos = ((n - 1) % 8) + 1;              // เลขทิศ 1-8 (วนรอบ)
  const opp = ((pos + 3) % 8) + 1;            // ทิศตรงข้าม
  const round = n > 8 ? 2 : 1;
  const lost = LOST_SET.has(n);
  const ax = AXIS[pos % 4];
  const score = Math.min(5, ax.score + (round - 1));
  return { n, pos, opp, round, lost, ax, score };
}

/* ---------- วาดดวงจันทร์ ---------- */
function moonSVG(frac) {
  // frac 0..1 (0 = เดือนดับ, .5 = เต็มดวง)
  const r = 21, c = 23;
  const illum = (1 - Math.cos(2 * Math.PI * frac)) / 2;
  const waxing = frac < .5;
  const k = Math.cos(2 * Math.PI * frac);        // 1 → -1
  const rx = Math.abs(k) * r;
  const dark = '#0c141a', light = '#efe8d8';
  // ส่วนสว่างอยู่ด้านขวาเมื่อข้างขึ้น
  const sweepOuter = waxing ? 1 : 0;
  const sweepInner = (waxing ? k > 0 : k < 0) ? 0 : 1;
  const path = `M ${c} ${c - r} A ${r} ${r} 0 0 ${sweepOuter} ${c} ${c + r} A ${rx} ${r} 0 0 ${sweepInner} ${c} ${c - r} Z`;
  return `<svg viewBox="0 0 46 46"><circle cx="${c}" cy="${c}" r="${r}" fill="${dark}" stroke="#2e4452"/>` +
         `<path d="${path}" fill="${light}"/></svg>`;
}

/* ---------- ไม้ขีด 4 ก้านวางทับกัน ---------- */
function sticksSVG(activeStick) {
  // ไม้ที่ 4 อยู่บนสุด วาดเรียงจากบนลงล่าง: 4,3,2,1
  const order = [4, 3, 2, 1];
  let s = '<svg viewBox="0 0 92 78">';
  order.forEach((st, i) => {
    const y = 6 + i * 18;
    const on = st === activeStick;
    const fill = on ? '#e9a93f' : '#3a5565';
    s += `<rect x="4" y="${y}" width="78" height="9" rx="4.5" fill="${fill}"/>`;
    s += `<circle cx="78" cy="${y + 4.5}" r="6" fill="${on ? '#e0603f' : '#546e7d'}"/>`;
  });
  return s + '</svg>';
}

/* ---------- แผนผังทิศ ---------- */
function compassSVG(r) {
  const R = 88;
  let s = '';
  s += `<circle cx="0" cy="0" r="${R}" fill="none" stroke="#2e4452" stroke-dasharray="2 4"/>`;
  // เส้นเชื่อมทิศหลัก-ทิศรอง
  const a = DIRS[r.pos], b = DIRS[r.opp];
  s += `<line x1="${a.vx * R}" y1="${a.vy * R}" x2="${b.vx * R}" y2="${b.vy * R}" stroke="${r.lost ? '#e0603f' : '#4fb8a5'}" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/>`;
  for (let i = 1; i <= 8; i++) {
    const d = DIRS[i];
    const x = d.vx * R, y = d.vy * R;
    const isMain = i === r.pos, isSec = i === r.opp;
    const fill = isMain ? '#e9a93f' : isSec ? '#4fb8a5' : '#1c2d39';
    const stroke = isMain ? '#e9a93f' : isSec ? '#4fb8a5' : '#2e4452';
    const txt = (isMain || isSec) ? '#13202a' : '#9db0ba';
    s += `<circle cx="${x}" cy="${y}" r="15" fill="${fill}" stroke="${stroke}"/>`;
    s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${txt}">${i}</text>`;
    // ชื่อทิศ วางด้านนอกวงกลม
    const lx = d.vx * (R + 0) , ly = d.vy * R;
    let tx = lx, ty = ly, anchor = 'middle';
    if (d.vx > 0.5) { tx = lx + 20; anchor = 'start'; }
    else if (d.vx < -0.5) { tx = lx - 20; anchor = 'end'; }
    else { ty = ly + (d.vy > 0 ? 29 : -21); }
    if (Math.abs(d.vx) > .5 && Math.abs(d.vy) > .5) { ty = ly + 4; }
    else if (Math.abs(d.vx) > .5) { ty = ly + 4; }
    const nameFill = isMain ? '#e9a93f' : isSec ? '#4fb8a5' : '#9db0ba';
    s += `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="11.5" font-weight="${(isMain||isSec)?700:400}" fill="${nameFill}">${d.name}</text>`;
  }
  s += `<text x="0" y="5" text-anchor="middle" font-size="16" font-weight="700" fill="#efe8d8">ทิศ</text>`;
  return s;
}

/* ---------- ตาราง 1-15 ---------- */
function buildTable(cur) {
  let num = '', res = '';
  for (let i = 1; i <= 15; i++) {
    const lost = LOST_SET.has(i);
    const cls = (lost ? 'lost ' : '') + (i === cur ? 'cur' : '');
    num += `<div class="${cls}">${i}</div>`;
    res += `<div class="${cls}">${lost ? 'หาย' : 'ไม่หาย'}</div>`;
  }
  $('tblNum').innerHTML = num;
  $('tblRes').innerHTML = res;
}

/* ---------- แสดงผล ---------- */
function thaiDateText(dt) {
  return `วัน${WEEKDAYS[dt.getDay()]}ที่ ${dt.getDate()} ${MONTHS[dt.getMonth()]} พ.ศ. ${dt.getFullYear() + 543}`;
}

function parseInputDate(v) {
  const [y, m, d] = v.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toInputValue(dt) {
  const p = n => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}

function render() {
  const dt = parseInputDate($('dateInput').value);
  const info = lunarInfo(dt.getFullYear(), dt.getMonth(), dt.getDate());

  let waxing = info.waxing, n = info.n;
  const mp = $('manPhase').value;
  if (mp) { waxing = mp === 'up'; n = Number($('manNum').value); }

  $('thaiDate').textContent = thaiDateText(dt);
  $('lunar').textContent = `${waxing ? 'ข้างขึ้น' : 'ข้างแรม'} ${n} ค่ำ`;
  $('moon').innerHTML = moonSVG(mp ? (waxing ? (n / 30) : (0.5 + n / 30)) : info.frac);

  const r = divine(n);
  const main = DIRS[r.pos], sec = DIRS[r.opp];

  const v = $('verdict');
  v.classList.toggle('lost', r.lost);
  $('verdictWord').textContent = r.lost ? 'หาย' : 'ไม่หาย';
  $('verdictNote').textContent = r.lost
    ? `เลข ${n} ตรงกับช่อง "หาย" คือ ตามหาไม่เจอ`
    : `เลข ${n} ตรงกับช่อง "ไม่หาย" คือ ตามหาเจอ`;

  $('mainName').textContent = main.name;
  $('mainDesc').textContent = main.desc;
  $('secName').textContent = sec.name;
  $('secDesc').textContent = sec.desc;

  $('sticks').innerHTML = sticksSVG(r.ax.stick);
  if (r.lost) {
    $('levelTitle').textContent = 'ตามหาไม่เจอ';
    $('levelDetail').textContent = `ทิศที่ของน่าจะไปอยู่ คือ ${r.ax.axis} ${r.round === 2 ? 'และไปไกลกว่ารอบแรก' : ''}`;
  } else {
    $('levelTitle').textContent = `${OVERALL[r.score]} (ระดับ ${r.score}/5)`;
    $('levelDetail').textContent =
      `แนวทิศ${r.ax.label} · ${r.ax.axis} ` +
      (r.round === 1 ? '· นับรอบแรก ไม่ไกลจากบ้านหรือจุดที่หาย'
                     : '· นับวนรอบที่ 2 หาเจอแต่ยากกว่า ไปไกลกว่าเดิม');
  }

  $('compass').innerHTML = compassSVG(r);
  buildTable(n);
}

function init() {
  const sel = $('manNum');
  for (let i = 1; i <= 15; i++) sel.insertAdjacentHTML('beforeend', `<option value="${i}">${i}</option>`);
  $('dateInput').value = toInputValue(new Date());
  $('dateInput').addEventListener('input', () => { if ($('dateInput').value) render(); });
  $('manPhase').addEventListener('change', render);
  $('manNum').addEventListener('change', render);
  $('todayBtn').addEventListener('click', () => {
    $('dateInput').value = toInputValue(new Date());
    $('manPhase').value = '';
    render();
  });
  render();
}
init();
