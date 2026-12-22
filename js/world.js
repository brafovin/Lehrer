'use strict';
/* FLEW BY – Welt: Gelände, Flughäfen, Wälder, Hütten, Gestalten */
const World = (function () {
  const CELL = 8000;       // (alt) Raster der Flughäfen
  const CHUNK = 600;       // Größe einer Geländekachel
  const SEG = 16;          // Zellen pro Kachel (low poly)
  const RAD = 4;           // Sichtradius in Kacheln
  const LAKE = 8;          // Eisfläche
  const FLAT_IN = 650, FLAT_OUT = 1500;

  let scene = null;
  const chunks = new Map();
  const apGroups = new Map();
  const figures = [];

  /* ---------- Rauschen ---------- */
  function hash2(x, z, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((s | 0) + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash2(xi, zi, 1), b = hash2(xi + 1, zi, 1), c = hash2(xi, zi + 1, 1), d = hash2(xi + 1, zi + 1, 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z, o) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  function sstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  /* ---------- Küste, Orte besonderer Stimmung ---------- */
  const BORDER = 110000, SEA_H = 6, WATER_Y = 7.0;
  const MEGA = { x: -38000, z: -9000 };
  const PLAT_S = 2.2;
  const B = {
    forest: { x: 11500, z: -9500, r: 4300 },   // dichtes Waldgebiet
    fog: { x: -8500, z: 10500, r: 4400 },      // Nebelmoor
    spires: { x: -6500, z: -13500, r: 3400 },  // Zackengrat
    storm: { x: -38000, z: -9000, r: 7800 },   // Sturmmeer um die Megastruktur
    fog2: { x: 30000, z: 26000, r: 5200 },
    fog3: { x: 6000, z: -52000, r: 5600 },
    fog4: { x: 52000, z: -42000, r: 5400 },
    fog5: { x: -6000, z: 62000, r: 5800 },
    fog6: { x: 24000, z: 74000, r: 6200 },
    fog7: { x: 66000, z: 46000, r: 5600 },
    fog8: { x: 92000, z: 6000, r: 7000 },
    fog9: { x: 34000, z: -90000, r: 7000 },
    fog10: { x: 78000, z: 88000, r: 7500 },
    forest2: { x: 50000, z: 30000, r: 7200 },
    forest3: { x: 30000, z: -70000, r: 6400 },
    spires2: { x: 78000, z: -60000, r: 6800 }
  };
  // Inseln im Meer: eine große mit Ort und Flugplatz, daneben ein Felsen mit Leuchtturm
  const ISL = [{ x: 0, z: 30000, r: 3600, h: 130, main: true }, { x: 0, z: 0, r: 380, h: 30 }];
  function coastX(z) { return -15500 + 2300 * Math.sin(z / 5200 + 1) + 1500 * Math.sin(z / 1900) + (fbm(z * 0.00012 + 7, 3.3, 3) - 0.5) * 3500; }
  ISL[0].x = coastX(ISL[0].z) - 14500; ISL[1].x = ISL[0].x - 4300; ISL[1].z = ISL[0].z + 2900;
  function islandH(x, z) {
    let best = -1e9;
    for (const I of ISL) {
      const dx = x - I.x, dz = z - I.z; if (Math.abs(dx) > I.r * 1.3 || Math.abs(dz) > I.r * 1.3) continue;
      const d = Math.hypot(dx, dz) * (0.88 + 0.24 * vnoise(x * 0.0011 + I.r, z * 0.0011)), t = 1 - d / I.r;
      if (t <= 0) continue;
      const h = I.main ? -7 + 17 * sstep(0, 0.16, t) + I.h * sstep(0.12, 0.75, t) * (0.45 + 0.7 * fbm(x * 0.0008 + 5, z * 0.0008, 3))
        : -7 + 16 * sstep(0, 0.18, t) + I.h * sstep(0.2, 0.7, t) * (0.5 + 0.9 * fbm(x * 0.02, z * 0.02, 2));
      if (h > best) best = h;
    }
    return best;
  }
  const kmax = (pre, x, z) => { let v = 0; for (const k in B) if (k.indexOf(pre) === 0) { const r = regionK(B[k], x, z); if (r > v) v = r; } return v; };
  const forestK = (x, z) => kmax('forest', x, z), spireK = (x, z) => kmax('spires', x, z);
  function regionK(b, x, z) {
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) > b.r * 1.5 || Math.abs(dz) > b.r * 1.5) return 0;
    const d = Math.hypot(dx, dz) * (0.86 + 0.28 * vnoise(x * 0.0004 + b.x, z * 0.0004 + b.z));
    return 1 - sstep(b.r * 0.55, b.r, d);
  }
  function stormProfile(x, z) {
    const dx = x - B.storm.x, dz = z - B.storm.z;
    if (Math.abs(dx) > 8600 || Math.abs(dz) > 8600) return 0;
    const d = Math.hypot(dx, dz) * (0.94 + 0.12 * vnoise(x * 0.0006 + 3, z * 0.0006));
    return (1 - sstep(4600, 8000, d)) * sstep(2600, 4600, d);         // innen ruhig (Auge), nach außen abklingend
  }
  function biomeAt(x, z) {
    let fog = 0;
    for (const k in B) if (k.indexOf('fog') === 0) { const v = regionK(B[k], x, z); if (v > fog) fog = v; }
    return { forest: forestK(x, z), fog, spires: spireK(x, z), storm: stormProfile(x, z) };
  }
  function spireAdd(x, z) {
    const k = spireK(x, z);
    if (k <= 0.01) return 0;
    const S = 230, ci = Math.floor(x / S), cj = Math.floor(z / S);
    let add = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const gi = ci + di, gj = cj + dj;
      if (hash2(gi, gj, 203) > 0.62) continue;
      const px = (gi + hash2(gi, gj, 201)) * S, pz = (gj + hash2(gi, gj, 202)) * S;
      const R = 55 + hash2(gi, gj, 204) * 60, d = Math.hypot(x - px, z - pz);
      if (d < R) { const H = 140 + hash2(gi, gj, 205) * 640; add = Math.max(add, H * Math.pow(1 - d / R, 1.35)); }
    }
    return add * k;
  }

  function rawHeight(x, z, coarse) {
    const broad = fbm(x * 0.00016 + 11.3, z * 0.00016 - 7.1, 3);
    const m = sstep(0.42, 0.66, broad);
    const hills = fbm(x * 0.0008, z * 0.0008, 4) * 150 * (0.32 + 0.68 * sstep(0.3, 0.6, broad));   // Tiefland flacher, Gebirge zerklüftet
    const rg = 1 - Math.abs(2 * fbm(x * 0.00055 + 50, z * 0.00055 + 20, 4) - 1);
    const ridge = Math.pow(rg, 1.7) * 1050;
    let h = hills + m * ridge + 20 + (coarse ? 6 : fbm(x * 0.01, z * 0.01, 2) * 12);
    const lk = fbm(x * 0.0005 + 90, z * 0.0005 - 40, 3);
    if (lk < 0.37) h -= (0.37 - lk) * 700;
    const u = x - coastX(z);
    if (u < 0) { const sb = Math.max(-30, SEA_H + u * 0.05), ih = islandH(x, z); return ih > sb ? ih : sb; }   // Meeresgrund oder Insel
    if (h < LAKE) h = LAKE - 0.6 - Math.min(16, (LAKE - h) * 0.12);   // Seebecken: unter der Wasserlinie
    return LAKE + (h - LAKE) * sstep(0, 2300, u);            // flache Küste
  }
  function mapHeight(x, z) { const h = rawHeight(x, z, true); return h > LAKE + 1 ? h + spireAdd(x, z) : h; }
  function forestMask(x, z) { return fbm(x * 0.0016 + 300, z * 0.0016, 3); }

  /* ---------- Flughäfen: dichter Kern, weiter Ring, abgelegene Außenposten ---------- */
  // Größen: Graspiste, kleiner Platz, Regionalflughafen, großer Flughafen
  const SIZES = {
    strip: { len: 460, wid: 20, fi: 360, fo: 900 },
    small: { len: 720, wid: 32, fi: 500, fo: 1200 },
    medium: { len: 1000, wid: 56, fi: 650, fo: 1500 },
    large: { len: 1700, wid: 70, fi: 680, fo: 1600 }
  };
  const FO_MAX = 1960;
  // [Name, x, z, Größe, Mimik, Region] – Positionen sind Wunschorte, das Gelände entscheidet im Umkreis
  const PLAN = [
    ['Stillhaven', 2200, 2200, 'medium', null, 'home'],
    ['Greymoor International', 23000, -2800, 'large', null, 'core'],
    ['Ravenmere', 8300, 26400, 'medium', null, 'core'],
    ['Frostdale', -5400, -12600, 'small', null, 'core'],
    ['Ashfield', 47000, 12000, 'medium', 'maw', 'ring'],
    ['Wolfwatch', 33000, 41000, 'small', null, 'ring'],
    ['Hollowgrove', 4000, 52000, 'medium', null, 'ring'],
    ['Palebridge', 52000, -28000, 'large', null, 'ring'],
    ['Coldholm', 20000, -46000, 'small', null, 'ring'],
    ['Moonfall', -6000, -54000, 'medium', 'maw', 'ring'],
    ['Emptyridge', 74000, -6000, 'small', null, 'far'],
    ['Wintermoor', 68000, 40000, 'medium', null, 'far'],
    ['Darkstone', 44000, 72000, 'strip', null, 'far'],
    ['Snowmere', -4000, 86000, 'small', null, 'far'],
    ['Icehaven', 60000, -66000, 'strip', null, 'far'],
    ['Greyfall', 14000, -84000, 'medium', 'maw', 'far'],
    ['Last Light', 101000, 30000, 'strip', null, 'edge'],
    ['Nowhere Strip', 96000, -96000, 'strip', null, 'edge'],
    ['Hollow End', 88000, 98000, 'strip', null, 'edge'],
    ['Saint Kell', -2000, -101000, 'strip', null, 'edge'],
    ['North Cairn', 30000, 104000, 'strip', null, 'edge'],
    ['Gull Harbour', 0, 0, 'small', null, 'island']
  ];
  const AIRPORTS = [];
  let HOME = null;
  function slopeAt(x, z, r) { const h = rawHeight(x, z, true); let sd = 0; for (let k = 0; k < 8; k++) { const a = k * 0.785; sd += Math.abs(rawHeight(x + Math.cos(a) * r, z + Math.sin(a) * r, true) - h); } return sd / 8; }
  function planAirports() {
    PLAN.forEach((pl, n) => {
      const [name, px0, pz0, size, mimic, ring] = pl, S = SIZES[size];
      let px = px0, pz = pz0;
      if (ring === 'island') { const I = ISL[0]; px = I.x + 900; pz = I.z - 600; }
      const R = ring === 'island' ? 1300 : ring === 'home' ? 4500 : ring === 'core' ? 1800 : 3200, isl = ring === 'island';
      let best = null, bs = 1e12;
      for (let k = 0; k < 90; k++) {
        const a = hash2(n, k, 11) * 6.283, r = k === 0 ? 0 : Math.sqrt(hash2(n, k, 12)) * R;
        const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
        if (!isl && x - coastX(z) < S.fo + 600) continue;
        if (Math.abs(x) > BORDER - 2500 || Math.abs(z) > BORDER - 2500) continue;
        const h = rawHeight(x, z, true); if (h < LAKE + 6) continue;
        if (RIVER.ready && distToRiver(x, z) < S.fo + 500) continue;
        let clash = false; for (const o of AIRPORTS) if (Math.hypot(o.x - x, o.z - z) < 9000) clash = true; if (clash) continue;
        let lakeN = 0; for (let q = 0; q < 6; q++) { const aa = q * 1.047; if (rawHeight(x + Math.cos(aa) * S.fi, z + Math.sin(aa) * S.fi, true) < LAKE + 2) lakeN++; }
        if (lakeN > (isl ? 1 : 0)) continue;
        const sc = slopeAt(x, z, S.fi) * 3 + slopeAt(x, z, S.fo) + h * (ring === 'edge' ? 0.05 : ring === 'home' ? 1.2 : 0.4) + r * 0.004 + spireAdd(x, z) * 4;
        if (sc < bs) { bs = sc; best = { x, z, h }; }
      }
      if (!best) best = { x: px, z: pz, h: rawHeight(px, pz, true) };
      // Pistenrichtung: dort, wo das Gelände entlang der Bahn am ruhigsten ist
      let ang = 0, av = 1e12;
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI, c = Math.cos(a), sn = -Math.sin(a); let v = 0;
        for (let t = -1; t <= 1; t += 0.25) v += Math.abs(rawHeight(best.x + c * S.len * 0.6 * t, best.z + sn * S.len * 0.6 * t, true) - best.h);
        if (v < av) { av = v; ang = a; }
      }
      const ap = {
        id: n === 0 ? '0,0' : 'ap' + n, name, size, ring, len: S.len, wid: S.wid, fi: S.fi, fo: S.fo,
        mimic, gone: false, x: best.x, z: best.z, ang,
        h: Math.max(isl ? 16 : 22, Math.min(460, best.h)), island: isl
      };
      AIRPORTS.push(ap);
    });
    HOME = AIRPORTS[0];
  }
  // Abstand zur Bahnachse (lange Bahnen sind ein Stadion statt eines Kreises)
  function apDist(ap, x, z) {
    const dx = x - ap.x, dz = z - ap.z;
    if (ap.sea || !ap.len || ap.len <= 1000) return Math.hypot(dx, dz);
    const c = Math.cos(ap.ang), sn = Math.sin(ap.ang), half = ap.len / 2 - 500;
    let al = dx * c - dz * sn; const lt = dx * sn + dz * c;
    al = al > half ? al - half : al < -half ? al + half : 0;
    return Math.hypot(al, lt);
  }
  function airportInCell(i, j) { return i === 0 && j === 0 ? HOME : null; }
  const EXTRA = [];
  function initExtras() {
    EXTRA.push({ id: 'platform', name: 'Oil Platform', sea: true, heliOnly: true, shape: 'circle', x: PLATFORM.x + 38 * PLAT_S, z: PLATFORM.z - 22 * PLAT_S, r: 9.5 * PLAT_S, h: 40.4 * PLAT_S, ang: 0, mimic: null, gone: false });
    EXTRA.push({ id: 'seastrip', name: 'Arsenal Strip', sea: true, shape: 'rect', x: MEGA.x + 1500, z: MEGA.z - 200, len: 1600, wid: 80, h: 46, ang: 0, mimic: null, gone: false });
  }
  function deckAt(x, y, z) {
    for (const ap of EXTRA) {
      if (y < ap.h - 6) continue;
      const dx = x - ap.x, dz = z - ap.z;
      if (ap.shape === 'circle') { if (Math.hypot(dx, dz) < ap.r) return ap; }
      else {
        const c = Math.cos(ap.ang), sn = Math.sin(ap.ang), al = dx * c - dz * sn, lt = dx * sn + dz * c;
        if (Math.abs(al) < ap.len / 2 && Math.abs(lt) < ap.wid / 2 + 22) return ap;
      }
    }
    return null;
  }
  function airportsNear(x, z, range) {
    const out = [];
    for (const ap of EXTRA) if (Math.hypot(ap.x - x, ap.z - z) <= range) out.push(ap);
    for (const ap of AIRPORTS) { const dx = ap.x - x, dz = ap.z - z; if (dx * dx + dz * dz <= range * range) out.push(ap); }
    return out;
  }
  /* ---------- Fluss mit Staudamm, Steinbruch, stillgelegte Gleise ---------- */
  const RIVER = { pts: [], bed: [], w: [], wl: [], ready: false, dam: null, L: 0 };
  const RG = 1400, riverGrid = new Map();
  const Q = { x: 0, z: 0, r: 2000, h: 0, depth: 650, bench: 46, ang: 0, ready: false };
  const TRACK = { tiles: [], mapPts: [], ready: false };
  function genRiver() {
    // Von der Quelle zur Mündung entlang der tiefsten Täler (A*), Pässe werden zu Schluchten
    const mz = -9000, mouth = [coastX(mz) - 700, mz];
    const ctrl = routeAStar([76000, -31000], mouth, true).reverse().map((p) => ({ x: p[0], z: p[1] }));
    for (let it = 0; it < 3; it++) { const o = [ctrl[0]]; for (let i = 0; i < ctrl.length - 1; i++) { const p0 = ctrl[i], p1 = ctrl[i + 1]; o.push({ x: p0.x * 0.75 + p1.x * 0.25, z: p0.z * 0.75 + p1.z * 0.25 }, { x: p0.x * 0.25 + p1.x * 0.75, z: p0.z * 0.25 + p1.z * 0.75 }); } o.push(ctrl[ctrl.length - 1]); ctrl.length = 0; ctrl.push(...o); }
    // Catmull-Rom glätten, alle ~80 m ein Punkt, mit leichter Mäanderung
    const pts = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
      const n = Math.max(2, Math.round(Math.hypot(p2.x - p1.x, p2.z - p1.z) / 80));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        pts.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
      }
    }
    pts.push(ctrl[ctrl.length - 1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, m = Math.sin(i * 0.09) * 90 * Math.min(1, i / 30);
      pts[i].mx = -(b.z - a.z) / l * m; pts[i].mz = (b.x - a.x) / l * m;
    }
    for (const q of pts) if (q.mx !== undefined) { q.x += q.mx; q.z += q.mz; delete q.mx; delete q.mz; }
    // Wasserspiegel: an der Mündung Meereshöhe, flussaufwärts nie fallend, folgt dem tiefsten Gelände
    const m = pts.length, g = pts.map((q) => rawHeight(q.x, q.z, true)), wl0 = new Array(m);
    // von der Quelle abwärts nie steigend und stets unter dem Gelände: Schluchten statt Aquädukte
    for (let i = m - 1; i >= 0; i--) {
      const win = []; for (let k = Math.max(0, i - 20); k <= Math.min(m - 1, i + 20); k += 2) if (g[k] > LAKE + 3) win.push(g[k]);
      win.sort((p, q) => p - q); const lo = win.length ? win[Math.floor(win.length * 0.2)] : LAKE + 3;
      wl0[i] = Math.max(WATER_Y + 0.15, i === m - 1 ? lo - 5 : Math.min(wl0[i + 1], lo - 5));
    }
    for (let i = 0; i < 14; i++) wl0[i] = WATER_Y + 0.15;
    for (let i = 14; i < m; i++) wl0[i] = Math.max(wl0[i], wl0[i - 1]);
    // Staudamm: engste, tiefste Talstelle im mittleren Abschnitt
    let id = Math.round(m * 0.55), bsc = -1e9;
    for (let i = Math.round(m * 0.35); i < Math.round(m * 0.8); i++) {
      const a = pts[i - 1], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
      const sideL = rawHeight(pts[i].x + nx * 420, pts[i].z + nz * 420, true), sideR = rawHeight(pts[i].x - nx * 420, pts[i].z - nz * 420, true);
      const sc = Math.min(sideL, sideR) - wl0[i];
      if (sc > bsc) { bsc = sc; id = i; }
    }
    const DROP = 30, Hres = wl0[id] + DROP, wl = [], bed = [], w = [], res = [];
    for (let i = 0; i < m; i++) {
      const rsv = i > id && i - id < 95 && wl0[i] < Hres - 0.5;
      const lv = i > id ? Math.max(wl0[i], Hres) : wl0[i];
      const fade = rsv ? (1 - sstep(70, 95, i - id)) * (1 - sstep(Hres - 12, Hres, wl0[i])) : 0;
      const ww = 26 + 58 * (1 - i / m) + (124 + 130 * sstep(0, 14, i - id)) * fade;
      wl.push(lv); w.push(ww); res.push(rsv); bed.push(lv - 4.5 - 11.5 * fade);
    }
    RIVER.pts = pts; RIVER.bed = bed; RIVER.w = w; RIVER.wl = wl; RIVER.res = res; RIVER.id = id;
    const A = pts[id], Bp = pts[id + 1], sl = Math.hypot(Bp.x - A.x, Bp.z - A.z) || 1, fx = (Bp.x - A.x) / sl, fz = (Bp.z - A.z) / sl;
    const crest = Hres + 6;
    let half = 120; for (const sg of [-1, 1]) { let d = 60; while (d < 900 && rawHeight(A.x - fz * d * sg, A.z + fx * d * sg, true) < crest + 4) d += 20; half = Math.max(half, d); }
    RIVER.dam = { x: (A.x + Bp.x) / 2, z: (A.z + Bp.z) / 2, fx, fz, crest, base: wl0[id] - 6, len: Math.min(1600, half * 2 + 60), thick: 70, ang: Math.atan2(-fx, fz) };
    // Raster
    for (let i = 0; i < m - 1; i++) {
      const P0 = pts[i], P1 = pts[i + 1], l = Math.hypot(P1.x - P0.x, P1.z - P0.z), steps = Math.max(1, Math.ceil(l / (RG / 2)));
      for (let s2 = 0; s2 <= steps; s2++) {
        const x2 = P0.x + (P1.x - P0.x) * s2 / steps, z2 = P0.z + (P1.z - P0.z) * s2 / steps;
        for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
          const key = (Math.floor(x2 / RG) + ox + 200) * 1000 + (Math.floor(z2 / RG) + oz + 200);
          let lst = riverGrid.get(key); if (!lst) { lst = []; riverGrid.set(key, lst); }
          if (lst[lst.length - 1] !== i) lst.push(i);
        }
      }
    }
    RIVER.ready = true;
  }
  // Querprofil des Flusses: Rinne im Wasser, flach ansteigende Ufer, steilere Talflanken weiter außen
  function riverShape(h, x, z) {
    const rq = riverQuery(x, z); if (!rq) return h;
    const ll = rq.d - rq.w, wl = rq.wl;
    if (ll > 950) return h;
    if (ll <= 0) return wl - 0.5 - (wl - rq.bed - 0.5) * sstep(0, rq.w * 0.55, -ll);
    const e = Math.max(0, ll - 260), bank = wl + 0.7 + ll * 0.16 + e * e * 0.0035;
    if (h > bank) h = bank;
    const lev = wl + 0.7 + ll * 0.03 - Math.max(0, ll - 70) * 0.12;     // flache Uferkante, damit das Wasser nicht ausläuft
    if (h < lev) h = lev;
    const D = RIVER.dam;
    if (D) {
      const dx = x - D.x, dz = z - D.z, c = Math.cos(D.ang), sn = Math.sin(D.ang), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      if (Math.abs(lx) < D.len / 2 + 160 && Math.abs(lz) < 260 && Math.abs(lx) > rq.w * 0.6) {
        const ab = D.crest + 1 - Math.max(0, Math.abs(lz) - D.thick / 2) * 0.35 - Math.max(0, Math.abs(lx) - D.len / 2) * 0.35;
        if (h < ab) h = ab;   // Widerlager: der Damm schließt an die Talflanken an
      }
    }
    return h;
  }
  function riverQuery(x, z) {
    const lst = riverGrid.get((Math.floor(x / RG) + 200) * 1000 + (Math.floor(z / RG) + 200)); if (!lst) return null;
    let bd = 1e9, bi = -1, bt = 0;
    for (let k = 0; k < lst.length; k++) {
      const i = lst[k], A = RIVER.pts[i], B = RIVER.pts[i + 1], dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz || 1;
      let t = ((x - A.x) * dx + (z - A.z) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - (A.x + dx * t), z - (A.z + dz * t));
      if (d < bd) { bd = d; bi = i; bt = t; }
    }
    if (bi < 0) return null;
    return { d: bd, bed: RIVER.bed[bi] + (RIVER.bed[bi + 1] - RIVER.bed[bi]) * bt, w: RIVER.w[bi] + (RIVER.w[bi + 1] - RIVER.w[bi]) * bt, wl: RIVER.wl[bi] + (RIVER.wl[bi + 1] - RIVER.wl[bi]) * bt, i: bi, t: bt };
  }
  function distToRiver(x, z) { const q = riverQuery(x, z); return q ? q.d - q.w : 1e9; }
  // Steinbruch: elliptische Grube mit Abbaubänken; qe = Abstand in Einheiten des Grubenrands (1 = Rand)
  const QAX = 1.3, QAZ = 0.8;
  function qLocal(x, z) { const dx = x - Q.x, dz = z - Q.z, c = Math.cos(Q.ang), sn = Math.sin(Q.ang); return [dx * c - dz * sn, dx * sn + dz * c]; }
  function qe(x, z) { const [lx, lz] = qLocal(x, z); return Math.hypot(lx / (QAX * Q.r), lz / (QAZ * Q.r)); }
  function pickQuarry() {
    let best = null, bs = 1e12;
    for (let gx = 12000; gx <= 46000; gx += 2000) for (let gz = -30000; gz <= 8000; gz += 2000) {
      const dh = Math.hypot(gx - HOME.x, gz - HOME.z); if (dh < 13000 || dh > 42000) continue;
      if (gx - coastX(gz) < 9000) continue;
      let bad = false;
      for (const k in B) { const r = B[k]; if (Math.hypot(gx - r.x, gz - r.z) < r.r + 4000) bad = true; }
      if (bad) continue;
      const h = rawHeight(gx, gz, true); if (h < 140 || h > 480) continue;
      if (distToRiver(gx, gz) < 6500) continue;
      if (AIRPORTS.some((a) => Math.hypot(a.x - gx, a.z - gz) < 7500)) continue;
      let sd = 0; for (let k = 0; k < 12; k++) { const a = k * 0.5236; sd += Math.abs(rawHeight(gx + Math.cos(a) * 3800, gz + Math.sin(a) * 3800, true) - h); }
      const sc = sd + Math.abs(dh - 22000) * 0.004;
      if (sc < bs) { bs = sc; best = { x: gx, z: gz, h }; }
    }
    return best || { x: 30000, z: 14000, h: 480 };
  }
  // Bahn: A* über ein grobes Raster (meidet Höhen, Seen, Flughäfen), dann geglättet und mit Steigungsgrenze
  const TSTEP = 26, TG = 220, trackGrid = new Map();
  function routeAStar(a, b, river) {
    const C = river ? 300 : 250, pad = river ? 12000 : 9000;
    const x0 = Math.min(a[0], b[0]) - pad, z0 = Math.min(a[1], b[1]) - pad;
    const W = Math.ceil((Math.abs(a[0] - b[0]) + 2 * pad) / C) + 1, Hn = Math.ceil((Math.abs(a[1] - b[1]) + 2 * pad) / C) + 1, N = W * Hn;
    const hh = new Float32Array(N).fill(NaN), pen = new Float32Array(N).fill(NaN);
    const node = (x, z) => Math.max(0, Math.min(W - 1, Math.round((x - x0) / C))) + Math.max(0, Math.min(Hn - 1, Math.round((z - z0) / C))) * W;
    function info(k) {
      if (!isNaN(hh[k])) return;
      const x = x0 + (k % W) * C, z = z0 + Math.floor(k / W) * C;
      let h = rawHeight(x, z, true); h += h > LAKE + 1 ? spireAdd(x, z) : 0;
      let p = 0;
      if ((x - coastX(z) < 300 && !(river && Math.hypot(x - b[0], z - b[1]) < 1500)) || Math.abs(x) > BORDER - 600 || Math.abs(z) > BORDER - 600) p += 1e6;
      if (river) { hh[k] = h; pen[k] = p + Math.max(0, h) * 0.012 + (h < LAKE + 4 ? 5 : 0); return; }
      if (h < LAKE + 1) p += 9;                                         // Seen nur ungern queren
      if (RIVER.ready && distToRiver(x, z) < 60) p += 4;
      for (const ap of AIRPORTS) if (apDist(ap, x, z) < ap.fo + 250) p += 1e6;
      if (Q.ready && Math.abs(x - Q.x) < Q.r * 2.2 && Math.abs(z - Q.z) < Q.r * 2.2 && qe(x, z) < 1.12) p += 1e6;
      hh[k] = h; pen[k] = p;
    }
    const s0 = node(a[0], a[1]), t0 = node(b[0], b[1]);
    const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = [];
    const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const tx = t0 % W, tz = Math.floor(t0 / W);
    gs[s0] = 0; push(s0, 0);
    const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]];
    while (heap.length) {
      const [, k] = pop(); if (closed[k]) continue; closed[k] = 1; if (k === t0) break;
      info(k); const kx = k % W, kz = Math.floor(k / W);
      for (const [ox, oz] of D8) {
        const nx = kx + ox, nz = kz + oz; if (nx < 0 || nz < 0 || nx >= W || nz >= Hn) continue;
        const n = nx + nz * W; if (closed[n]) continue; info(n);
        const L = Math.hypot(ox, oz) * C, dh = Math.abs(hh[n] - hh[k]);
        const c = river ? L * (1 + pen[n]) : L * (1 + Math.max(0, hh[n] - 100) * 0.007 + pen[n]) + dh * 18 + Math.max(0, dh / L - 0.03) * L * 50;
        const g2 = gs[k] + c; if (g2 < gs[n]) { gs[n] = g2; from[n] = k; push(n, g2 + Math.hypot(nx - tx, nz - tz) * C); }
      }
    }
    const out = []; let k = t0; while (k >= 0) { out.push([x0 + (k % W) * C, z0 + Math.floor(k / W) * C]); k = from[k]; }
    out.reverse(); out[0] = a.slice(); out[out.length - 1] = b.slice();
    return out;
  }
  function genTrack() {
    const cz = HOME.z + 5200, st0 = [coastX(cz) + 700, cz];
    const QP = (() => { const lx = -1.2 * QAX * Q.r, c = Math.cos(Q.ang), sn = Math.sin(Q.ang); return [Q.x + lx * c, Q.z - lx * sn]; })();
    const PB = AIRPORTS.find((a) => a.name === 'Palebridge');
    const wp = [st0, [HOME.x + 600, HOME.z + 3600], QP, [PB.x - 2600, PB.z + 2400], [BORDER - 5000, PB.z - 6000]];
    TRACK.stations = [1, 2, 3].map((i) => ({ x: wp[i][0], z: wp[i][1] }));
    let raw = [];
    for (let i = 0; i < wp.length - 1; i++) { const r = routeAStar(wp[i], wp[i + 1]); if (i) r.shift(); raw = raw.concat(r); }
    // Ecken glätten (Chaikin), dann gleichmäßig in Kacheln teilen
    let P = raw;
    for (let it = 0; it < 5; it++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i], p1 = P[i + 1]; o.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25], [p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]); } o.push(P[P.length - 1]); P = o; }
    const pts = [P[0]]; let carry = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
      let d = TSTEP - carry;
      while (d <= L) { pts.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); d += TSTEP; }
      carry = L - (d - TSTEP);
    }
    const tiles = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      tiles.push({ x: p[0], z: p[1], yaw: Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])), y: 0, river: false, skip: false });
    }
    TRACK.mapPts = pts.filter((_, i) => i % 40 === 0);
    TRACK.tiles = tiles; TRACK.pts = pts; TRACK.ready = false;
  }
  function finishTrack() {
    const T = TRACK.tiles, n = T.length, g = new Float32Array(n), lb = new Float32Array(n).fill(-1e9);
    for (let i = 0; i < n; i++) {
      const t = T[i]; g[i] = heightAt(t.x, t.z);
      const rq = RIVER.ready ? riverQuery(t.x, t.z) : null;
      t.river = !!(rq && rq.d < rq.w + 40);
      if (t.river) lb[i] = rq.wl + 11;
      if (g[i] < LAKE + 0.5) lb[i] = Math.max(lb[i], LAKE + 7);
      t.skip = t.x - coastX(t.z) < 150;
      for (const st of TRACK.stations) if (Math.hypot(t.x - st.x, t.z - st.z) < 500) lb[i] = Math.max(lb[i], g[i] - 3);
    }
    const G = 0.03 * TSTEP;
    for (let i = 1; i < n; i++) lb[i] = Math.max(lb[i], lb[i - 1] - G);
    for (let i = n - 2; i >= 0; i--) lb[i] = Math.max(lb[i], lb[i + 1] - G);
    // Ziel: geglättetes Gelände, ergänzt um Mindesthöhen über Wasser
    const W = 10, y = new Float32Array(n), cs = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + g[i];
    // Ziel: eher unten bleiben (Tunnel durch Kuppen), über schmale Täler höchstens ~24 m Viadukt
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - W), b = Math.min(n, i + W + 1); let lo = 1e9; for (let k = a; k < b; k++) if (g[k] < lo) lo = g[k];
      y[i] = Math.max(Math.min((cs[b] - cs[a]) / (b - a), lo + 24), lb[i]);
    }
    for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + G);           // nur nach unten begrenzen: lieber Tunnel als Brücke
    for (let i = n - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + G);
    for (let i = 0; i < n; i++) y[i] = Math.max(y[i], lb[i]);
    // Einteilung: Tunnel, Brücke, Damm/Einschnitt
    const kind = new Array(n);
    for (let i = 0; i < n; i++) kind[i] = g[i] - y[i] > 30 ? 'tunnel' : y[i] - g[i] > 13 || T[i].river ? 'bridge' : 'grade';
    const runs = (k, minLen) => { for (let i = 0; i < n;) { if (kind[i] !== k) { i++; continue; } let j = i; while (j < n && kind[j] === k) j++; if (j - i < minLen) for (let q = i; q < j; q++) kind[q] = 'grade'; i = j; } };
    runs('tunnel', 6); runs('bridge', 3);
    TRACK.portals = [];
    for (let i = 0; i < n; i++) {
      const t = T[i]; t.y = y[i] + 0.45; t.g = g[i];
      t.bridge = kind[i] === 'bridge'; t.tunnel = kind[i] === 'tunnel';
      if (t.tunnel) t.skip = true;
      if (i > 0 && kind[i] === 'tunnel' && kind[i - 1] !== 'tunnel') TRACK.portals.push({ x: t.x, z: t.z, y: y[i], yaw: t.yaw });
      if (i > 0 && kind[i] !== 'tunnel' && kind[i - 1] === 'tunnel') TRACK.portals.push({ x: T[i - 1].x, z: T[i - 1].z, y: y[i - 1], yaw: t.yaw + Math.PI });
    }
    for (let i = 0; i < n; i++) {
      const t = T[i], m = T[Math.min(n - 1, i + 1)];
      t.pitch = Math.atan2(m.y - t.y, TSTEP) * 0.9;
      if (i > 0 && (t.bridge !== T[i - 1].bridge)) t.bridgeEdge = true;
    }
    // Raster für die Geländeanpassung entlang der Bahn
    for (let i = 0; i < n; i++) {
      const t = T[i]; if (t.tunnel || t.bridge || t.skip) continue;
      const ci = Math.floor(t.x / TG), cj = Math.floor(t.z / TG);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) { const key = (ci + ox) * 100003 + (cj + oz); let l = trackGrid.get(key); if (!l) { l = []; trackGrid.set(key, l); } l.push(i); }
    }
    TRACK.ready = true;
  }
  function trackQuery(x, z) {
    const l = trackGrid.get(Math.floor(x / TG) * 100003 + Math.floor(z / TG)); if (!l) return null;
    let bd = 1e9, bt = null;
    for (let k = 0; k < l.length; k++) { const t = TRACK.tiles[l[k]], dx = x - t.x, dz = z - t.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bt = t; } }
    return bt ? { d: Math.sqrt(bd), t: bt } : null;
  }
  function trackShape(h, x, z) {
    const q = trackQuery(x, z); if (!q || q.d > 90) return h;
    const base = q.t.y - 0.5, dd = Math.abs(h - base), r1 = 7, r2 = r1 + Math.max(18, dd * 1.7);
    if (q.d >= r2) return h;
    return base + (h - base) * sstep(r1, r2, q.d);
  }
  function heightWith(x, z, aps) {
    let h = rawHeight(x, z);
    if (h > LAKE + 1) h += spireAdd(x, z);
    if (RIVER.ready && x - coastX(z) > -200) h = riverShape(h, x, z);
    if (Q.ready && Math.abs(x - Q.x) < Q.r * 2.1 && Math.abs(z - Q.z) < Q.r * 2.1) {
      const e = qe(x, z);
      if (e < 1.5) {
        h += (Q.h - h) * (1 - sstep(1.08, 1.5, e));
        if (e < 1.0) {
          const raw = Q.depth * (1 - Math.pow(Math.min(1, Math.max(0, (e - 0.2) / 0.785)), 1.15)), st = raw / Q.bench, fl = Math.floor(st), fr = st - fl;
          h = Q.h - (fl + sstep(0.55, 1, fr)) * Q.bench;      // Bänke mit steiler Abbruchkante
        }
      }
    }
    if (TRACK.ready) h = trackShape(h, x, z);
    for (let k = 0; k < aps.length; k++) {
      const ap = aps[k];
      if (ap.mimic === 'illusion' || ap.sea) continue;
      const d = apDist(ap, x, z);
      if (d < ap.fo) {
        const s = 1 - sstep(ap.fi, ap.fo, d);
        h += (ap.h - h) * s;
      }
    }
    return h;
  }
  function heightAt(x, z) { return heightWith(x, z, airportsNear(x, z, FO_MAX + 10)); }
  // Höhe exakt so, wie das Low-Poly-Gelände gezeichnet ist (gleiche Dreiecke wie buildChunk) – für Kollisionen
  function meshHeight(x, z) {
    const st = CHUNK / SEG, gi = Math.floor(x / st), gj = Math.floor(z / st), ax = gi * st, az = gj * st, u = (x - ax) / st, v = (z - az) / st;
    const ci = Math.floor(gi / SEG), cj = Math.floor(gj / SEG), i = gi - ci * SEG, j = gj - cj * SEG;
    const ha = heightAt(ax, az), hb = heightAt(ax + st, az), hc = heightAt(ax, az + st), hd = heightAt(ax + st, az + st);
    if ((i + j) & 1) return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
    return u >= v ? ha + (hb - ha) * u + (hd - hb) * v : ha + (hc - ha) * v + (hd - hc) * u;
  }
  function nearestAirport(x, z, range, incl) {
    let best = null, bd = range || 1e9;
    for (const ap of airportsNear(x, z, Math.min(range || 12000, 12000) + 400)) {
      if (ap.mimic && !incl) continue;
      const d = apDist(ap, x, z);
      if (d < bd) { bd = d; best = ap; }
    }
    return best ? { ap: best, d: bd } : null;
  }

  /* ---------- Farben ---------- */
  function faceColor(avgH, ny, x, z, rnd, out) {
    let r, g, b;
    const v = 0.94 + rnd * 0.12;
    const fk = forestK(x, z), sk = spireK(x, z), cu = x - coastX(z);
    if (Q.ready && Math.abs(x - Q.x) < Q.r * 2 && Math.abs(z - Q.z) < Q.r * 2 && qe(x, z) < 1.1) { const qv = 0.92 + rnd * 0.16; out[0] = 0.5 * qv; out[1] = 0.48 * qv; out[2] = 0.46 * qv; if (ny < 0.6) { out[0] = 0.36 * qv; out[1] = 0.34 * qv; out[2] = 0.33 * qv; } return; }
    if (avgH < WATER_Y - 0.2) { out[0] = 0.12; out[1] = 0.3; out[2] = 0.38; return; }                 // Meeres- oder Seegrund (unter Wasser)
    if (RIVER.ready && cu > 0) { const rq = riverQuery(x, z); if (rq && rq.d - rq.w < 22 && avgH < rq.wl + 3.5) { const gv = 0.9 + rnd * 0.2; out[0] = 0.5 * gv; out[1] = 0.5 * gv; out[2] = 0.49 * gv; return; } }   // Kiesufer
    if (TRACK.ready && cu > 0) { const tq = trackQuery(x, z); if (tq && tq.d < 6.5) { out[0] = 0.4; out[1] = 0.38; out[2] = 0.36; return; } }
    if (cu < 170 && avgH < 14 && ny > 0.8) { out[0] = 0.93; out[1] = 0.97; out[2] = 0.98; return; }            // Brandung / Schaumkante
    if (avgH <= LAKE + 0.6 && ny > 0.97) {
      r = 0.6; g = 0.66; b = 0.72;                                                      // Eis
    }
    else if (ny < 0.6) { r = 0.31; g = 0.29; b = 0.3; if (sk > 0.3) { r = 0.21; g = 0.19; b = 0.21; } }
    else if (ny < 0.72) { r = 0.58; g = 0.56; b = 0.57; if (sk > 0.3) { r = 0.38; g = 0.36; b = 0.38; } }
    else if (cu < 650 && avgH < 60) { r = 0.82; g = 0.76; b = 0.62; }                     // Sandstrand (dunkel gegen Schnee)
    else if (sk > 0.35) { r = 0.48; g = 0.46; b = 0.48; }                               // Zackengrat
    else if (fk > 0.25) { r = 0.42 + (1 - fk) * 0.24; g = 0.5 + (1 - fk) * 0.17; b = 0.46 + (1 - fk) * 0.18; } // dichter Wald
    else if (avgH < 520 && forestMask(x, z) > 0.52) { r = 0.74; g = 0.74; b = 0.74; }
    else { r = 0.93; g = 0.91; b = 0.9; }
    out[0] = r * v; out[1] = g * v; out[2] = b * v;
  }

  /* ---------- Geometrien ---------- */
  function mergeColored(parts) {
    const pos = [], col = [];
    for (const p of parts) {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      g.applyMatrix4(p.matrix || new THREE.Matrix4());
      const a = g.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) {
        pos.push(a[i], a[i + 1], a[i + 2]);
        const c = p.colorFn ? p.colorFn(a[i + 1]) : p.color;
        col.push(c[0], c[1], c[2]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  }
  let pineGeo, pineMat, terrainMat, cabinGeo, cabinMat, glowMat, figGeo, figMat, eyeMat;
  function initShared() {
    const t = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
    pineGeo = mergeColored([
      { geo: new THREE.CylinderGeometry(0.9, 1.2, 5, 5), matrix: t(0, 2.5, 0), color: [0.22, 0.17, 0.14] },
      { geo: new THREE.ConeGeometry(8, 16, 6), matrix: t(0, 12, 0), color: [0.16, 0.25, 0.2] },
      { geo: new THREE.ConeGeometry(6, 13, 6), matrix: t(0, 20, 0), color: [0.76, 0.76, 0.76] },
      { geo: new THREE.ConeGeometry(3.6, 10, 6), matrix: t(0, 27, 0), color: [0.97, 0.95, 0.93] }
    ]);
    pineMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    cabinGeo = mergeColored([
      { geo: new THREE.BoxGeometry(14, 7, 10), matrix: t(0, 3.5, 0), color: [0.4, 0.26, 0.17] },
      { geo: new THREE.ConeGeometry(11, 6, 4), matrix: new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(0, 10, 0), color: [0.95, 0.93, 0.91] }
    ]);
    cabinMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    glowMat = new THREE.MeshBasicMaterial({ color: 0xffc87a, fog: false });
    figGeo = mergeColored([
      { geo: new THREE.BoxGeometry(1.4, 9, 1.0), matrix: t(0, 6, 0), color: [0.02, 0.02, 0.03] },
      { geo: new THREE.BoxGeometry(1.0, 1.6, 1.0), matrix: t(0, 11.6, 0), color: [0.02, 0.02, 0.03] },
      { geo: new THREE.BoxGeometry(0.4, 7, 0.4), matrix: t(-1.1, 5.5, 0), color: [0.02, 0.02, 0.03] },
      { geo: new THREE.BoxGeometry(0.4, 7, 0.4), matrix: t(1.1, 5.5, 0), color: [0.02, 0.02, 0.03] }
    ]);
    figMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  }

  /* ---------- Kacheln ---------- */
  function buildChunk(cx, cz) {
    const x0 = cx * CHUNK, z0 = cz * CHUNK, step = CHUNK / SEG, N = SEG + 1;
    const aps = airportsNear(x0 + CHUNK / 2, z0 + CHUNK / 2, CHUNK * 0.75 + FO_MAX);
    const H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = heightWith(x0 + i * step, z0 + j * step, aps);
    const pos = new Float32Array(SEG * SEG * 18), col = new Float32Array(SEG * SEG * 18);
    let p = 0;
    const c3 = [0, 0, 0];
    function tri(ax, ay, az, bx, by, bz, cx_, cy, cz_) {
      const ux = cx_ - ax, uy = cy - ay, uz = cz_ - az;
      const vx = bx - ax, vy = by - ay, vz = bz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      const avgH = (ay + by + cy) / 3;
      const mx = (ax + bx + cx_) / 3, mz = (az + bz + cz_) / 3;
      faceColor(avgH, ny / len, mx, mz, hash2(Math.floor(mx), Math.floor(mz), 9), c3);
      pos[p] = ax; pos[p + 1] = ay; pos[p + 2] = az; pos[p + 3] = bx; pos[p + 4] = by; pos[p + 5] = bz;
      pos[p + 6] = cx_; pos[p + 7] = cy; pos[p + 8] = cz_;
      for (let k = 0; k < 3; k++) { col[p + k * 3] = c3[0]; col[p + k * 3 + 1] = c3[1]; col[p + k * 3 + 2] = c3[2]; }
      p += 9;
    }
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
      const ax = x0 + i * step, az = z0 + j * step, bx = ax + step, cz_ = az + step;
      const ha = H[j * N + i], hb = H[j * N + i + 1], hc = H[(j + 1) * N + i], hd = H[(j + 1) * N + i + 1];
      // Diagonale wechseln für ein unruhigeres Gelände
      if ((i + j) & 1) {
        tri(ax, ha, az, ax, hc, cz_, bx, hb, az);
        tri(bx, hb, az, ax, hc, cz_, bx, hd, cz_);
      } else {
        tri(ax, ha, az, bx, hd, cz_, bx, hb, az);
        tri(ax, ha, az, ax, hc, cz_, bx, hd, cz_);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, terrainMat);
    scene.add(mesh);
    const chunk = { mesh, extras: [], instanced: null };

    // Kiefern
    const trees = [];
    const fkc = forestK(x0 + CHUNK / 2, z0 + CHUNK / 2), ntree = 34 + Math.floor(190 * fkc);
    for (let k = 0; k < ntree; k++) {
      const x = x0 + hash2(cx * 1000 + k, cz, 21) * CHUNK, z = z0 + hash2(cx, cz * 1000 + k, 22) * CHUNK;
      const fkx = fkc > 0.05 ? forestK(x, z) : 0;
      if (fkx < 0.12 && forestMask(x, z) < 0.5) continue;
      if (fkx >= 0.12 && hash2(cx * 1000 + k, cz, 25) > 0.25 + fkx * 0.75) continue;
      const h = heightWith(x, z, aps);
      if (h < LAKE + 2 || h > 540) continue;
      if (RIVER.ready && riverQuery(x, z) && distToRiver(x, z) < 60) continue;
      if (TRACK.ready) { const tq = trackQuery(x, z); if (tq && tq.d < 26) continue; }
      if (Q.ready && Math.abs(x - Q.x) < Q.r * 2.2 && Math.abs(z - Q.z) < Q.r * 2.2 && qe(x, z) < 1.25) continue;
      let ok = true;
      for (const ap of aps) if (ap.mimic !== 'illusion' && apDist(ap, x, z) < ap.fi + 120) { ok = false; break; }
      if (ok) trees.push([x, h, z, 0.8 + hash2(cx + k, cz, 23) * (0.9 + fkx * 1.0)]);
    }
    if (trees.length) {
      const im = new THREE.InstancedMesh(pineGeo, pineMat, trees.length);
      const d = new THREE.Object3D();
      trees.forEach((t, i) => {
        d.position.set(t[0], t[1] - 1, t[2]); d.rotation.set(0, hash2(i, cx, 24) * 6.28, 0); d.scale.setScalar(t[3]);
        d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      });
      im.frustumCulled = false;
      scene.add(im);
      chunk.instanced = im;
    }

    // Hütte mit warmem Licht
    if (hash2(cx, cz, 31) < 0.13) {
      const x = x0 + (0.2 + hash2(cx, cz, 32) * 0.6) * CHUNK, z = z0 + (0.2 + hash2(cx, cz, 33) * 0.6) * CHUNK;
      const h = heightWith(x, z, aps);
      let ok = h > LAKE + 2 && h < 420;
      for (const ap of aps) if (apDist(ap, x, z) < ap.fi + 200) ok = false;
      if (ok) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(cabinGeo, cabinMat));
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.4), glowMat);
        w.position.set(3, 4, 5.1); g.add(w);
        const w2 = w.clone(); w2.position.set(-3, 4, 5.1); g.add(w2);
        g.position.set(x, h - 0.5, z); g.rotation.y = hash2(cx, cz, 34) * 6.28;
        scene.add(g); chunk.extras.push(g);
      }
    }
    // Stehende Gestalt
    if (hash2(cx, cz, 41) < 0.06) {
      const x = x0 + hash2(cx, cz, 42) * CHUNK, z = z0 + hash2(cx, cz, 43) * CHUNK;
      const h = heightWith(x, z, aps);
      let ok = h > LAKE + 1 && h < 600;
      for (const ap of aps) if (apDist(ap, x, z) < ap.fi + 100) ok = false;
      if (ok) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(figGeo, figMat));
        const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.18, 0.1), eyeMat); e1.position.set(-0.28, 11.7, 0.55);
        const e2 = e1.clone(); e2.position.x = 0.28;
        g.add(e1, e2);
        g.scale.setScalar(1.6);
        g.position.set(x, h - 0.3, z);
        scene.add(g); chunk.extras.push(g); figures.push(g);
        g.userData.chunkKey = cx + ',' + cz;
      }
    }
    // Flugzeugwrack, halb im Schnee
    if (hash2(cx, cz, 61) < 0.04) {
      const x = x0 + (0.15 + hash2(cx, cz, 62) * 0.7) * CHUNK, z = z0 + (0.15 + hash2(cx, cz, 63) * 0.7) * CHUNK;
      const h = heightWith(x, z, aps);
      let ok = h > LAKE + 2 && h < 520;
      for (const ap of aps) if (ap.mimic !== 'illusion' && apDist(ap, x, z) < ap.fi + 150) ok = false;
      if (ok) {
        const w = Models.buildWreck(cx * 7919 + cz * 104729); w.position.set(x, h - 0.5, z); w.rotation.y = hash2(cx, cz, 64) * 6.28;
        scene.add(w); chunk.extras.push(w);
      }
    }
    // Kleine Ortschaft
    if (hash2(cx, cz, 51) < 0.045) {
      const vx = x0 + (0.3 + hash2(cx, cz, 52) * 0.4) * CHUNK, vz = z0 + (0.3 + hash2(cx, cz, 53) * 0.4) * CHUNK;
      const vh = heightWith(vx, vz, aps);
      let ok = vh > LAKE + 2 && vh < 380 && !(TRACK.ready && trackQuery(vx, vz) && trackQuery(vx, vz).d < 200) && distToRiver(vx, vz) > 200;
      for (const ap of aps) if (ap.mimic !== 'illusion' && apDist(ap, vx, vz) < ap.fi + 300) ok = false;
      if (ok) {
        const vg = new THREE.Group(), n = 5 + Math.floor(hash2(cx, cz, 54) * 5);
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.28 + hash2(cx, cz, 55 + i) * 0.6, r = 45 + hash2(cx, cz, 70 + i) * 90;
          const x = vx + Math.cos(a) * r, z = vz + Math.sin(a) * r, h = heightWith(x, z, aps);
          if (h < LAKE + 1) continue;
          const hg = new THREE.Group(); hg.add(new THREE.Mesh(cabinGeo, cabinMat));
          const w = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.4), glowMat); w.position.set(3, 4, 5.1); hg.add(w);
          const w2 = w.clone(); w2.position.set(-3, 4, 5.1); hg.add(w2);
          hg.scale.setScalar(0.8 + hash2(cx, cz, 90 + i) * 0.8); hg.position.set(x, h - 0.5, z); hg.rotation.y = -a + 1.57 + (hash2(cx, cz, 100 + i) - 0.5) * 0.5;
          vg.add(hg);
          const wg = Models.glowSprite(0xffb46a, 34); wg.position.set(x, h + 4, z); vg.add(wg);     // warmes Fensterlicht
        }
        const ch = new THREE.Group();
        ch.add(new THREE.Mesh(new THREE.BoxGeometry(16, 12, 24), new THREE.MeshLambertMaterial({ color: 0x57504a, flatShading: true })));
        const tw = new THREE.Mesh(new THREE.BoxGeometry(8, 28, 8), new THREE.MeshLambertMaterial({ color: 0x57504a, flatShading: true })); tw.position.set(0, 14, -10); ch.add(tw);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(7, 14, 4), new THREE.MeshLambertMaterial({ color: 0xe6edf3, flatShading: true })); sp.position.set(0, 35, -10); sp.rotation.y = Math.PI / 4; ch.add(sp);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(13, 7, 4), new THREE.MeshLambertMaterial({ color: 0xe6edf3, flatShading: true })); rf.position.set(0, 15.5, 2); rf.rotation.y = Math.PI / 4; ch.add(rf);
        const cw = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 0.4), glowMat); cw.position.set(0, 6, 12.2); ch.add(cw);
        ch.position.set(vx, vh - 0.5, vz); ch.rotation.y = hash2(cx, cz, 56) * 6.28; vg.add(ch);
        const gl = Models.glowSprite(0xffb870, 230); gl.position.set(vx, vh + 18, vz); vg.add(gl);
        scene.add(vg); chunk.extras.push(vg);
      }
    }
    return chunk;
  }
  function disposeChunk(key) {
    const c = chunks.get(key);
    if (!c) return;
    scene.remove(c.mesh); c.mesh.geometry.dispose();
    if (c.instanced) { scene.remove(c.instanced); c.instanced.dispose(); }
    for (const e of c.extras) {
      scene.remove(e);
      const i = figures.indexOf(e); if (i >= 0) figures.splice(i, 1);
    }
    chunks.delete(key);
  }

  // Nähe zum Steinbruch: 0 weit weg, 1 am Grubenrand (größere Sichtweite, damit die Grube wirkt)
  function quarryK(x, z) { if (!Q.ready) return 0; const d = Math.hypot(x - Q.x, z - Q.z); return 1 - sstep(5200, 8000, d); }
  function update(px, pz, t, force) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    const need = [], R0 = quarryK(px, pz) > 0.3 ? 7 : RAD;
    for (let dz = -R0; dz <= R0; dz++) for (let dx = -R0; dx <= R0; dx++) {
      if (dx * dx + dz * dz > (R0 + 0.6) * (R0 + 0.6)) continue;
      const key = (pcx + dx) + ',' + (pcz + dz);
      if (!chunks.has(key)) need.push([dx * dx + dz * dz, pcx + dx, pcz + dz, key]);
    }
    need.sort((a, b) => a[0] - b[0]);
    const budget = force ? 9999 : 2;
    for (let i = 0; i < need.length && i < budget; i++) chunks.set(need[i][3], buildChunk(need[i][1], need[i][2]));
    for (const key of Array.from(chunks.keys())) {
      const [cx, cz] = key.split(',').map(Number);
      if (Math.abs(cx - pcx) > R0 + 1 || Math.abs(cz - pcz) > R0 + 1) disposeChunk(key);
    }
    // Flughäfen
    const near = airportsNear(px, pz, 6000);
    const ids = new Set();
    for (const ap of near) {
      if (ap.gone || ap.sea) continue;
      ids.add(ap.id);
      if (!apGroups.has(ap.id)) { const g = Models.buildAirport(ap); scene.add(g); apGroups.set(ap.id, g); }
    }
    for (const [id, g] of Array.from(apGroups)) {
      if (!ids.has(id)) { scene.remove(g); apGroups.delete(id); }
      else g.userData.tick && g.userData.tick(t);
    }
    updateWater(px, pz, t);
    updateSeaShips(px, pz, t);
    updateFixed(px, pz, t);
    const dmd = RIVER.dam ? Math.hypot(px - RIVER.dam.x, pz - RIVER.dam.z) : 1e9;
    if (dmd < 9000 && !damGroup) { damGroup = Models.buildDam(RIVER.dam); scene.add(damGroup); } else if (dmd >= 9000 && damGroup) { scene.remove(damGroup); damGroup = null; }
    if (damGroup) damGroup.userData.tick(t);
    const qd = Math.hypot(px - Q.x, pz - Q.z);
    if (qd < 12000 && !quarryGroup) { quarryGroup = Models.buildQuarry(Q, heightAt); scene.add(quarryGroup); } else if (qd >= 12000 && quarryGroup) { scene.remove(quarryGroup); quarryGroup = null; }
    if (quarryGroup) quarryGroup.userData.tick(t);
    const pd = Math.hypot(px - PLATFORM.x, pz - PLATFORM.z);
    if (pd < 5200 && !platform) { platform = Models.buildPlatform(); platform.position.set(PLATFORM.x, 0, PLATFORM.z); platform.scale.setScalar(PLAT_S); scene.add(platform); }
    else if (pd >= 5200 && platform) { scene.remove(platform); platform = null; }
    if (platform) platform.userData.tick(t);
    const md = Math.hypot(px - MEGA.x, pz - MEGA.z);
    if (md < 9500 && !mega) { mega = Models.buildMegastructure(MEGA, EXTRA[1]); scene.add(mega); }
    else if (md >= 9500 && mega) { scene.remove(mega); mega = null; }
    if (mega) {
      mega.userData.tick(t);
      for (const sh of mega.userData.ships) {
        const w = waveAt(sh.x, sh.z, t), w2 = waveAt(sh.x + 30, sh.z, t), w3 = waveAt(sh.x, sh.z + 30, t);
        sh.mesh.position.y = WATER_Y + w * 0.9 - 1; sh.mesh.rotation.x = (w3 - w) * 0.02; sh.mesh.rotation.z = -(w2 - w) * 0.02;
      }
    }
    // Gestalten blicken zum Flugzeug
    for (const f of figures) {
      const dx = px - f.position.x, dz = pz - f.position.z;
      if (dx * dx + dz * dz < 2400 * 2400) f.rotation.y = Math.atan2(dx, dz);
    }
  }

  function mimicNear(x, z, range) {
    let best = null, bd = range;
    for (const ap of airportsNear(x, z, range)) {
      if (!ap.mimic || ap.gone || ap.dead) continue;
      const d = Math.hypot(ap.x - x, ap.z - z);
      if (d < bd) { bd = d; best = ap; }
    }
    return best ? { ap: best, d: bd } : null;
  }
  function airportGroup(id) { return apGroups.get(id); }

  let water = null, wBase = null, platform = null, mega = null, waveT = 0;
  const PLATFORM = { x: 0, z: 3000 };
  const WSEG = 44, WSIZE = 6400;
  function waveAt(x, z, t) {
    const s = stormProfile(x, z);
    let w = 0.35 * Math.sin(x * 0.012 + t * 0.8) + 0.25 * Math.sin(z * 0.017 - t * 1.1) + 0.18 * Math.sin((x + z) * 0.03 + t * 1.7);
    if (s > 0) w += s * (9 * Math.sin(x * 0.0045 + t * 0.9) + 6 * Math.sin(z * 0.006 - t * 1.2) + 3.5 * Math.sin((x * 0.7 + z) * 0.011 + t * 2.1));
    return w;
  }
  // Wasser: Meer (außer auf Inseln) und Seen; Flüsse zählen als Wasser, wenn ihr Spiegel über dem Grund liegt
  // Seewasser nur in echten Seebecken (nicht im Steinbruch oder in tiefen Einschnitten)
  function lakeWater(x, z) { return rawHeight(x, z, true) < LAKE + 2 && !(Q.ready && Math.abs(x - Q.x) < Q.r * 2.2 && Math.abs(z - Q.z) < Q.r * 2.2 && qe(x, z) < 1.3); }
  function waterAt(x, z) {
    if (x - coastX(z) < 0) return islandH(x, z) < WATER_Y - 0.2;
    if (lakeWater(x, z) && heightAt(x, z) < WATER_Y - 0.2) return true;
    if (RIVER.ready) { const rq = riverQuery(x, z); if (rq && rq.d < rq.w) return true; }
    return false;
  }
  function surfaceAt(x, z) {
    if (x - coastX(z) < 0) { const ih = islandH(x, z); if (ih < WATER_Y) return WATER_Y + waveAt(x, z, waveT); }
    const h = meshHeight(x, z);
    if (h < WATER_Y && lakeWater(x, z)) return WATER_Y + 0.3 * Math.sin(x * 0.012 + waveT * 0.8);
    if (RIVER.ready) { const rq = riverQuery(x, z); if (rq && rq.d < rq.w && rq.wl > h) return rq.wl; }
    return h;
  }
  function initWater() {
    const wg = new THREE.PlaneGeometry(WSIZE, WSIZE, WSEG, WSEG); wg.rotateX(-Math.PI / 2);
    wBase = wg.attributes.position.array.slice();
    wg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wBase.length), 3));
    water = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, specular: 0xb8dcf0, shininess: 80, flatShading: true }));
    water.frustumCulled = false; scene.add(water);
    PLATFORM.x = coastX(PLATFORM.z) - 3300;
    initExtras();
  }
  const WC0 = [0.23, 0.53, 0.66], WC1 = [0.07, 0.15, 0.2], wMask = new Map();
  // Die Wasserfläche wandert mit dem Spieler; abseits von Meer und Seen wird sie unter den Boden gezogen
  function wNeed(ix, iz, S) {
    const key = ix * 1048576 + iz; let v = wMask.get(key);
    if (v === undefined) { const x = ix * S, z = iz * S; v = x - coastX(z) < 500 || rawHeight(x, z, true) < LAKE + 26; if (Q.ready && v && qe(x, z) < 1.3) v = false; wMask.set(key, v); }
    return v;
  }
  function updateWater(px, pz, t) {
    waveT = t;
    const S = WSIZE / WSEG, ox = Math.round(px / S) * S, oz = Math.round(pz / S) * S;
    water.position.set(ox, 0, oz);
    const a = water.geometry.attributes.position.array, col = water.geometry.attributes.color.array;
    for (let i = 0; i < a.length; i += 3) {
      const wx = ox + wBase[i], wz = oz + wBase[i + 2], s = stormProfile(wx, wz), w = waveAt(wx, wz, t);
      a[i + 1] = wNeed(Math.round(wx / S), Math.round(wz / S), S) ? WATER_Y + w : -600;
      const f = Math.max(0, Math.min(1, (w - 3 - s * 4) / 7)) * s;
      col[i] = WC0[0] + (WC1[0] - WC0[0]) * s + (0.9 - WC1[0]) * f; col[i + 1] = WC0[1] + (WC1[1] - WC0[1]) * s + (0.95 - WC1[1]) * f; col[i + 2] = WC0[2] + (WC1[2] - WC0[2]) * s + (0.97 - WC1[2]) * f;
    }
    water.geometry.attributes.position.needsUpdate = true; water.geometry.attributes.color.needsUpdate = true;
  }
  const SEA_S = 2400, seaCache = new Map(), seaShips = new Map();
  function seaCell(i, j) {
    const key = i + ',' + j; if (seaCache.has(key)) return seaCache.get(key);
    let c = null;
    const r = hash2(i, j, 301), x = (i + 0.15 + 0.7 * hash2(i, j, 302)) * SEA_S, z = (j + 0.15 + 0.7 * hash2(i, j, 303)) * SEA_S;
    if (x - coastX(z) < -1100 && islandH(x, z) < -6.5 && Math.hypot(x - ISL[0].x, z - ISL[0].z) > ISL[0].r + 700 && Math.hypot(x - ISL[1].x, z - ISL[1].z) > 900 && Math.abs(x) < BORDER - 1500 && Math.abs(z) < BORDER - 1500 && Math.hypot(x - MEGA.x, z - MEGA.z) > 9500 && Math.hypot(x - PLATFORM.x, z - PLATFORM.z) > 800) {
      const ang = hash2(i, j, 304) * 6.283;
      if (r < 0.3) c = { kind: 'fish', x, z, ang, id: key };
      else if (r < 0.335) c = { kind: 'tanker', x, z, ang, id: key };
      else if (r < 0.375) c = { kind: 'container', x, z, ang, id: key, mimic: hash2(i, j, 305) < 0.45 };
    }
    seaCache.set(key, c); return c;
  }
  function updateSeaShips(px, pz, t) {
    const i0 = Math.floor((px - 4600) / SEA_S), i1 = Math.floor((px + 4600) / SEA_S), j0 = Math.floor((pz - 4600) / SEA_S), j1 = Math.floor((pz + 4600) / SEA_S);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c = seaCell(i, j); if (!c || c.dead || seaShips.has(c.id)) continue;
      if (Math.hypot(c.x - px, c.z - pz) > 4500) continue;
      const g = c.kind === 'fish' ? Models.buildFishingBoat() : c.kind === 'tanker' ? Models.buildTanker() : Models.buildContainerShip(c.mimic);
      g.rotation.y = c.ang; g.position.set(c.x, WATER_Y, c.z); scene.add(g); seaShips.set(c.id, { g, c });
    }
    for (const [id, o] of Array.from(seaShips)) {
      const d = Math.hypot(o.c.x - px, o.c.z - pz);
      if (d > 5600 || o.c.dead) { scene.remove(o.g); seaShips.delete(id); continue; }
      const w = waveAt(o.c.x, o.c.z, t), w2 = waveAt(o.c.x + 20, o.c.z, t), w3 = waveAt(o.c.x, o.c.z + 20, t);
      o.g.position.y = WATER_Y + w * 0.9 - 1; o.g.rotation.x = (w3 - w) * 0.03 * (o.c.kind === 'fish' ? 2.5 : 1); o.g.rotation.z = -(w2 - w) * 0.03 * (o.c.kind === 'fish' ? 2.5 : 1);
      if (o.g.userData.tick) o.g.userData.tick(t);
    }
  }
  function shipMimicNear(x, z, range) {
    for (const o of seaShips.values()) {
      if (!o.c.mimic || o.c.dead) continue;
      if (Math.hypot(o.c.x - x, o.c.z - z) < range) return { x: o.c.x, z: o.c.z, h: WATER_Y + 22, g: o.g, c: o.c };
    }
    return null;
  }
  function shipMimicsNear(x, z, range) {
    const out = [];
    for (const o of seaShips.values()) if (o.c.mimic && !o.c.dead && Math.hypot(o.c.x - x, o.c.z - z) < range) out.push({ x: o.c.x, z: o.c.z, h: WATER_Y + 22, g: o.g, c: o.c });
    return out;
  }
  function rainAt(x, z) {
    const d = Math.hypot(x - PLATFORM.x, z - PLATFORM.z);
    return Math.max(1 - sstep(1500, 4800, d), 0.6 * regionK(B.storm, x, z), stormProfile(x, z));
  }
  function platformHit(x, y, z) {
    if (damHit(x, y, z) || quarryHit(x, y, z)) return true;
    const lx = (x - PLATFORM.x) / PLAT_S, lz = (z - PLATFORM.z) / PLAT_S, ly = y / PLAT_S;
    if (Math.abs(lx) < 34 && Math.abs(lz) < 34 && ly < 62 && ly > -3) return true;
    if (Math.abs(lx) < 8 && lz > -2 && lz < 14 && ly < 125 && ly > -3) return true;
    const dx = x - MEGA.x, dz = z - MEGA.z;
    if (Math.abs(dx) < 800 && Math.abs(dz) < 800) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (Math.abs(dx - sx * Models.MEGA_OFF) < Models.MEGA_HALF + 6 && Math.abs(dz - sz * Models.MEGA_OFF) < Models.MEGA_HALF + 6 && y < 140 && y > -3) return true;
    }
    return false;
  }

  let damGroup = null, quarryGroup = null;
  /* ---------- Feste Orte: Hafenstädtchen auf der Insel, Leuchtturm ---------- */
  const LIGHTHOUSE = { x: 0, z: 0, h: 0 };
  const TOWNS = [];
  function planFixed() {
    const I = ISL[1]; let bx = I.x, bz = I.z, bh = -1e9;
    for (let k = 0; k < 40; k++) { const a = k * 2.4, r = (k % 5) * 40, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, h = islandH(x, z); if (h > bh) { bh = h; bx = x; bz = z; } }
    LIGHTHOUSE.x = bx; LIGHTHOUSE.z = bz; LIGHTHOUSE.h = bh;
    const ap = AIRPORTS.find((a) => a.island);
    // Ort auf der Inselseite gegenüber dem Flugplatz, zum Wasser hin
    const M = ISL[0], dx = M.x - ap.x, dz = M.z - ap.z, l = Math.hypot(dx, dz) || 1;
    TOWNS.push({ x: M.x + dx / l * 700, z: M.z + dz / l * 700, n: 26, harbour: true, seed: 7 });
  }
  let fixedG = new Map();
  function buildTown(T) {
    const g = new THREE.Group(), aps = airportsNear(T.x, T.z, 3000), rnd = (k) => hash2(T.seed, k, 777);
    const wallM = [0x5a4a3e, 0x6b5f55, 0x4c4f55, 0x7a6a5a].map((c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    const roofM = new THREE.MeshLambertMaterial({ color: 0xe6edf3, flatShading: true }), road = new THREE.MeshLambertMaterial({ color: 0x3d3c3b });
    const ang = rnd(1) * 6.28, c = Math.cos(ang), sn = Math.sin(ang);
    const W2 = (u, v) => [T.x + u * c + v * sn, T.z - u * sn + v * c];
    // Hauptstraße mit Häusern zu beiden Seiten
    for (let i = 0; i < T.n; i++) {
      const side = i % 2 ? 1 : -1, u = -260 + Math.floor(i / 2) * 42 + rnd(10 + i) * 10, v = side * (22 + rnd(30 + i) * 14) + (i % 4 > 1 ? side * 46 : 0);
      const [x, z] = W2(u, v), h = heightWith(x, z, aps); if (h < WATER_Y + 1.5) continue;
      const w = 9 + rnd(50 + i) * 7, d = 8 + rnd(60 + i) * 5, hh = 6 + rnd(70 + i) * 6;
      const hg = new THREE.Group();
      hg.add(new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wallM[i % 4])); hg.children[0].position.y = hh / 2;
      const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 5, 4), roofM); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.position.y = hh + 2.5; hg.add(rf);
      if (rnd(80 + i) < 0.8) { const win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.3), glowMat); win.position.set(w * 0.2, hh * 0.55, d / 2 + 0.1); hg.add(win); const w2 = win.clone(); w2.position.x = -w * 0.2; hg.add(w2); }
      if (rnd(90 + i) < 0.5) { const ch = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4, 1.4), wallM[(i + 1) % 4]); ch.position.set(w * 0.3, hh + 3.5, 0); hg.add(ch); }
      hg.position.set(x, h - 0.4, z); hg.rotation.y = ang + (side > 0 ? Math.PI : 0) + (rnd(100 + i) - 0.5) * 0.15; g.add(hg);
      if (i % 3 === 0) { const gl = Models.glowSprite(0xffb46a, 30); gl.position.set(x, h + 5, z); g.add(gl); }
    }
    // Straße und Laternen
    for (let u = -280; u <= 300; u += 20) { const [x, z] = W2(u, 0), h = heightWith(x, z, aps); if (h < WATER_Y + 1) continue; const r = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 9), road); r.position.set(x, h + 0.1, z); r.rotation.y = ang + Math.PI / 2; g.add(r); }
    for (let u = -260; u <= 280; u += 70) { const [x, z] = W2(u, 9), h = heightWith(x, z, aps); if (h < WATER_Y + 1) continue; const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), wallM[2]); p.position.set(x, h + 3.5, z); g.add(p); const l = Models.glowSprite(0xffd090, 16); l.position.set(x, h + 7.4, z); g.add(l); }
    // Kirche am Ende der Straße
    { const [x, z] = W2(-320, 0), h = heightWith(x, z, aps); const ch = new THREE.Group();
      ch.add(new THREE.Mesh(new THREE.BoxGeometry(16, 12, 26), wallM[1])); ch.children[0].position.y = 6;
      const tw = new THREE.Mesh(new THREE.BoxGeometry(8, 30, 8), wallM[1]); tw.position.set(0, 15, -12); ch.add(tw);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(6.5, 16, 4), roofM); sp.rotation.y = Math.PI / 4; sp.position.set(0, 38, -12); ch.add(sp);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(13, 7, 4), roofM); rf.rotation.y = Math.PI / 4; rf.scale.set(0.7, 1, 1.2); rf.position.y = 15.5; ch.add(rf);
      const cw = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 0.4), glowMat); cw.position.set(0, 6, 13.2); ch.add(cw);
      ch.position.set(x, h - 0.5, z); ch.rotation.y = ang + Math.PI / 2; g.add(ch); }
    // Hafen: Mole ins Wasser, Fischerboote
    if (T.harbour) {
      let best = null; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; for (let r = 200; r < 1400; r += 40) { const x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r; if (islandH(x, z) < WATER_Y - 3) { if (!best || r < best.r) best = { r, a, x, z }; break; } } }
      if (best) {
        const pier = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x4a3a2e, flatShading: true });
        for (let k = -6; k < 24; k++) { const d = best.r - 60 + k * 8, x = T.x + Math.cos(best.a) * d, z = T.z + Math.sin(best.a) * d; const b = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1, 10), wood); b.position.set(x, WATER_Y + 2.2, z); b.rotation.y = -best.a + Math.PI / 2; pier.add(b); if (k % 3 === 0) for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 0.8), wood); p.position.set(x + Math.sin(best.a) * 5 * sd, WATER_Y - 1.5, z - Math.cos(best.a) * 5 * sd); pier.add(p); } }
        const tip = best.r + 130, tx = T.x + Math.cos(best.a) * tip, tz = T.z + Math.sin(best.a) * tip;
        const lp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 0.6), wood); lp.position.set(tx, WATER_Y + 5, tz); pier.add(lp); const lg = Models.glowSprite(0xff5a3a, 24); lg.position.set(tx, WATER_Y + 8.5, tz); pier.add(lg);
        g.add(pier);
        for (let k = 0; k < 4; k++) { const b = Models.buildFishingBoat(), d = best.r + 20 + k * 30, sd = k % 2 ? 1 : -1; b.position.set(T.x + Math.cos(best.a) * d + Math.sin(best.a) * 16 * sd, WATER_Y - 1, T.z + Math.sin(best.a) * d - Math.cos(best.a) * 16 * sd); b.rotation.y = -best.a + (k % 2 ? 0.1 : -0.1); b.userData.bob = k; g.add(b); }
      }
    }
    const gl = Models.glowSprite(0xffb870, 320); gl.position.set(T.x, heightWith(T.x, T.z, aps) + 30, T.z); g.add(gl);
    return g;
  }
  function updateFixed(px, pz, t) {
    const items = [{ id: 'lh', x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, r: 9000, mk: () => { const g = Models.buildLighthouse(); g.position.set(LIGHTHOUSE.x, LIGHTHOUSE.h - 1, LIGHTHOUSE.z); return g; } }]
      .concat(TOWNS.map((T, i) => ({ id: 'town' + i, x: T.x, z: T.z, r: 6000, mk: () => buildTown(T) })));
    for (const it of items) {
      const d = Math.hypot(px - it.x, pz - it.z), g = fixedG.get(it.id);
      if (d < it.r && !g) { const ng = it.mk(); scene.add(ng); fixedG.set(it.id, ng); }
      else if (d >= it.r + 400 && g) { scene.remove(g); fixedG.delete(it.id); }
      else if (g && g.userData.tick) g.userData.tick(t);
    }
  }
  function buildRiverMesh() {
    const pts = RIVER.pts, m = pts.length, pos = [], idx = [];
    for (let i = 0; i < m; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const w = RIVER.w[i] + 7, y = RIVER.wl[i] + 0.15, nx = -tz, nz = tx;
      pos.push(pts[i].x + nx * w, y, pts[i].z + nz * w, pts[i].x - nx * w, y, pts[i].z - nz * w);
    }
    for (let i = 0; i < m - 1; i++) { const a = 2 * i, b = 2 * i + 1, c = 2 * i + 2, d = 2 * i + 3; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x3b84a4, specular: 0xb8dcf0, shininess: 80, flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    mesh.frustumCulled = false; scene.add(mesh);
  }
  // Planung ohne Grafik (läuft sofort beim Laden): Fluss, Flughäfen, Steinbruch, Bahn
  function plan() {
    genRiver(); planAirports(); planFixed();
    const q = pickQuarry(); Q.x = q.x; Q.z = q.z; Q.h = q.h; Q.ang = hash2(Math.floor(q.x), Math.floor(q.z), 55) * 3.14; Q.ready = true;
    // Anordnung im Steinbruch (lokale Achsen: lx entlang der langen Grubenachse)
    Q.lay = {
      exc: { lx: 160, lz: -60, ry: -Math.PI / 2, S: 2.4 },
      spr: { lx: -1650, lz: 380, ry: Math.PI * 0.55, S: 1.35 },
      crusher: { lx: -2950, lz: 700, S: 2.2 },
      silos: { lx: -3080, lz: 330, S: 1.6 },
      station: { lx: -3350, lz: -260 }
    };
    const W = (o) => { const c = Math.cos(Q.ang), sn = Math.sin(Q.ang); return [Q.x + o.lx * c + o.lz * sn, Q.z - o.lx * sn + o.lz * c]; };
    Q.W = W;
    genTrack(); finishTrack();
    for (const k of ['exc', 'spr']) { const o = Q.lay[k], [x, z] = W(o); o.y = heightAt(x, z); o.x = x; o.z = z; }
  }
  function initFeatures() {
    buildRiverMesh();
    const T = TRACK.tiles, wagons = [], signals = [];
    for (const f of [0.12, 0.27, 0.41, 0.58, 0.74, 0.9]) {
      let i = Math.floor(T.length * f); while (i < T.length - 2 && (T[i].skip || T[i].bridge)) i++;
      const t = T[i]; wagons.push({ x: t.x + Math.cos(t.yaw) * 7.5, y: t.y - 0.6, z: t.z - Math.sin(t.yaw) * 7.5, rx: 0.1, ry: t.yaw + (f * 7 % 1 - 0.5) * 0.5, rz: 0.35 + (f * 5 % 1) * 0.5 });
    }
    for (let i = 40; i < T.length; i += 74) { const t = T[i]; if (t.skip || t.bridge) continue; signals.push({ x: t.x + Math.cos(t.yaw) * 6, y: t.y, z: t.z - Math.sin(t.yaw) * 6, ry: t.yaw, rz: (i % 3 - 1) * 0.5, tilt: (hash2(i, 3, 9) - 0.5) * 0.4 }); }
    const stations = TRACK.stations.map((p) => {
      let bi = 0, bd = 1e12; T.forEach((t, i) => { const d = (t.x - p.x) ** 2 + (t.z - p.z) ** 2; if (d < bd && !t.skip && !t.bridge) { bd = d; bi = i; } });
      const t = T[bi]; return { x: t.x, y: t.y, z: t.z, yaw: t.yaw };
    });
    const tg = Models.buildTrack(T, { groundAt: heightAt, wagons, signals, portals: TRACK.portals, stations }); scene.add(tg);
  }
  function damHit(x, y, z) {
    const D = RIVER.dam; if (!D) return false;
    const dx = x - D.x, dz = z - D.z, c = Math.cos(D.ang), sn = Math.sin(D.ang), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    return Math.abs(lx) < D.len / 2 && Math.abs(lz) < D.thick / 2 + 12 && y < D.crest + 10 && y > D.base - 6;
  }
  function excHit(o, x, y, z) {
    const th = Q.ang + o.ry, c = Math.cos(th), sn = Math.sin(th), dx = x - o.x, dz = z - o.z, S = o.S;
    const ex = (dx * c - dz * sn) / S, ez = (dx * sn + dz * c) / S, ey = (y - o.y) / S;
    if (ey < -4 || ey > 116) return false;
    if (Math.abs(ex) < 36 && Math.abs(ez) < 46 && ey < 71) return true;                      // Raupen, Oberwagen, Maschinenhaus
    if (Math.abs(ex) < 8 && ez > -125 && ez < -20 && ey > 42 && ey < 72) return true;        // Ausleger
    if (Math.abs(ex) < 10 && ez > -192 && ez < -120 && ey > 16 && ey < 88) return true;      // Schaufelrad
    if (Math.abs(ex) < 15 && ez > 20 && ez < 135 && ey > 22 && ey < 56) return true;         // Gegengewicht
    if (ex > 8 && ex < 100 && ez > 18 && ez < 62 && ey > 26 && ey < 44) return true;         // Abwurfausleger
    if (Math.abs(ex) < 5 && Math.abs(ez - 4) < 5 && ey < 112) return true;                   // Pylon
    return false;
  }
  function quarryHit(x, y, z) {
    if (!Q.ready || !Q.lay.exc.x) return false; const dx = x - Q.x, dz = z - Q.z; if (dx * dx + dz * dz > 5200 * 5200) return false;
    if (y > Q.h + 200) return false;
    if (excHit(Q.lay.exc, x, y, z) || excHit(Q.lay.spr, x, y, z)) return true;
    const [lx, lz] = qLocal(x, z), L = Q.lay;
    if (Math.abs(lx - L.crusher.lx) < 80 && Math.abs(lz - L.crusher.lz) < 60 && y < Q.h + 190) return true;
    if (Math.abs(lx - (L.silos.lx + 40)) < 78 && Math.abs(lz - (L.silos.lz - 30)) < 158 && y < Q.h + 142) return true;
    return false;
  }
  function init(sc) {
    scene = sc;
    initShared(); initWater(); initFeatures();
  }

  plan();
  return { quarryK, init, update, RIVER, TRACK, Q, AIRPORTS, LIGHTHOUSE, TOWNS, ISL, apDist, waterAt, rainAt, seaCell, SEA_S, shipMimicNear, shipMimicsNear, stormProfile, PLATFORM, PLAT_S, MEGA, EXTRA, deckAt, waveAt, surfaceAt, platformHit, heightAt, meshHeight, mapHeight, biomeAt, coastX, BORDER, BIOMES: B, mimicNear, airportGroup, airportsNear, airportInCell, nearestAirport, hash2, fbm, CELL, CHUNK, FLAT_IN, LAKE, WATER_Y };
})();
