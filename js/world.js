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
  // Halbinseln: lange Landzungen, die weit ins Meer greifen [z, Länge, halbe Breite] (nicht an Flussmündung, Bahn, Insel)
  // negative Länge: ein Golf, der tief ins Land greift. Um Lantern Field, Fluss und Bahn (z -16 … +14 km) bleibt die Küste wie sie ist
  const PENIN = [[-100000, 24000, 7000], [-82000, -22000, 6500], [-62000, 38000, 7000], [-45000, -16000, 5000], [-30000, 18000, 4500], [30000, -14000, 6500], [52000, 30000, 6500], [72000, -20000, 6000], [92000, 40000, 8500]];
  function peninAt(z) { let m = 0; for (const [pz, L, w] of PENIN) { const d = Math.abs(z - pz) / w; if (d >= 1) continue;
      const tip = L * (0.85 + 0.15 * Math.sin(pz * 0.001)), f = Math.pow(1 - d * d, 0.5) * (0.88 + 0.12 * Math.sin(z / 900 + pz)) ; const v = tip * f; if (Math.abs(v) > Math.abs(m)) m = v; } return m; }
  function coastX(z) { return -15500 + sstep(15000, 30000, Math.abs(z + 1000)) * (6000 * Math.sin(z / 24000 + 0.7) + 4200 * Math.sin(z / 10500 + 2.1)) + 2300 * Math.sin(z / 5200 + 1) + 1500 * Math.sin(z / 1900) + (fbm(z * 0.00012 + 7, 3.3, 3) - 0.5) * 3500 - peninAt(z); }
  ISL[0].x = coastX(ISL[0].z) - 14500; ISL[1].x = ISL[0].x - 4300; ISL[1].z = ISL[0].z + 2900;
  // Buchten und Fjorde, die von der Küste ins Land greifen (nicht an Flussmündung und Bahnanfang)
  function bayAt(x, z) {
    const u = x - coastX(z); if (u < -60 || u > 4800) return 0;
    const n = fbm(z * 0.00042 + x * 0.00005 + 19.3, 4.1 + x * 0.00002, 3); let k = sstep(0.55, 0.68, n); if (k <= 0) return 0;
    k *= Math.min(sstep(3500, 5500, Math.abs(z + 9000)), sstep(2600, 4400, Math.abs(z - 7400)));
    return k * 4300 * (0.62 + 0.38 * fbm(x * 0.0011 + 4, z * 0.0011, 2));
  }
  function coastU(x, z) { const u = x - coastX(z); return u > 4800 ? u : u - bayAt(x, z); }
  // Inselwelt: dichte Schären vor der Küste, weiter draußen einzelne Inseln, ganz draußen kaum noch Land
  const ARCH_KEEP = () => [[PLATFORM_X(), PLATFORM.z, 3200], [ISL[0].x, ISL[0].z, ISL[0].r + 2600], [ISL[1].x, ISL[1].z, 1600], [MEGA.x, MEGA.z, 12500]];
  function archH(x, z) {
    const d = -coastU(x, z); if (d < -80) return -1e9;
    const th = d < 14000 ? 0.53 + 0.08 * d / 14000 : d < 50000 ? 0.61 + 0.06 * (d - 14000) / 36000 : 0.67 + 0.08 * sstep(50000, 90000, d);
    let n = fbm(x * 0.00034 + 71, z * 0.00034 - 13, 4) + (fbm(x * 0.0016, z * 0.0016 + 9, 2) - 0.5) * 0.08;
    for (const q of ARCH_KEEP()) { const dd = Math.hypot(x - q[0], z - q[1]); if (dd < q[2] + 1500) n -= 0.3 * (1 - sstep(q[2], q[2] + 1500, dd)); }
    const ed = Math.min(BORDER - Math.abs(x), BORDER - Math.abs(z)); if (ed < 4000) n -= 0.3 * (1 - sstep(1500, 4000, ed));
    const t = (n - th) / (1 - th); if (t <= -0.02) return -1e9;
    const peak = 18 + 170 * Math.pow(fbm(x * 0.00021 + 3, z * 0.00021, 2), 1.6);
    return -7 + 15.5 * sstep(-0.02, 0.05, t) + peak * sstep(0.04, 0.55, t) * (0.45 + 0.75 * fbm(x * 0.004 + 8, z * 0.004, 2));
  }
  function PLATFORM_X() { return coastX(PLATFORM.z) - 3300; }
  function islandH(x, z) {
    let best = archH(x, z);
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
    const u = coastU(x, z);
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
    ['Lastwell', -7600, 1800, 'small', null, 'core'],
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
        if (!isl && coastU(x, z) < S.fo + 600) continue;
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
  // Querwindbahn am eigenen Platz (Hangars.homeSite: Mitte 360/-40, um 0.8 gedreht, 720 × 40 m): Abstand außerhalb des Streifens
  const RW2 = { cx: 360, cz: -40, a: -0.8, hl: 378, hw: 34 };
  function rw2Out(ap, x, z) {
    if (!ap.own || !ap.site || !ap.site.rw2) return 1e9;
    const dx = x - ap.x, dz = z - ap.z, c = Math.cos(ap.ang), sn = Math.sin(ap.ang), lx = dx * c - dz * sn - RW2.cx, lz = dx * sn + dz * c - RW2.cz;
    const cr = Math.cos(RW2.a), sr = Math.sin(RW2.a), u = lx * cr - lz * sr, v = lx * sr + lz * cr;
    return Math.hypot(Math.max(0, Math.abs(u) - RW2.hl), Math.max(0, Math.abs(v) - RW2.hw));
  }
  // wie apDist, aber die Querwindbahn zählt mit zum flachen Platz
  function apDistX(ap, x, z) { const d = apDist(ap, x, z); if (!ap.own) return d; const o = rw2Out(ap, x, z); return o > 1e8 ? d : Math.min(d, ap.fi - 40 + o * (ap.fo - ap.fi + 40) / 320); }
  let OWN = null; function onRw2(x, z) { if (!OWN) OWN = AIRPORTS.find((a) => a.own) || null; return !!OWN && rw2Out(OWN, x, z) < 6; }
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
  const Q = { x: 0, z: 0, r: 4600, h: 0, depth: 950, bench: 72, ang: 0, ready: false };   // so groß wie ein Gebirge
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
    for (let gx = 14000; gx <= 70000; gx += 2000) for (let gz = -60000; gz <= 30000; gz += 2000) {
      const dh = Math.hypot(gx - HOME.x, gz - HOME.z); if (dh < 18000 || dh > 65000) continue;
      if (gx - coastX(gz) < 14000) continue;
      let bad = false;
      for (const k in B) { const r = B[k]; if (Math.hypot(gx - r.x, gz - r.z) < r.r + 7500) bad = true; }
      if (bad) continue;
      const h = rawHeight(gx, gz, true); if (h < 120 || h > 520) continue;
      if (distToRiver(gx, gz) < 10500) continue;
      if (AIRPORTS.some((a) => Math.hypot(a.x - gx, a.z - gz) < 11500)) continue;
      let sd = 0; for (let k = 0; k < 12; k++) { const a = k * 0.5236; sd += Math.abs(rawHeight(gx + Math.cos(a) * 8000, gz + Math.sin(a) * 8000, true) - h); }
      const sc = sd + Math.abs(dh - 30000) * 0.004;
      if (sc < bs) { bs = sc; best = { x: gx, z: gz, h }; }
    }
    return best || { x: 30000, z: 14000, h: 480 };
  }
  // Bahn: A* über ein grobes Raster (meidet Höhen, Seen, Flughäfen), dann geglättet und mit Steigungsgrenze
  const TSTEP = 26, TG = 220, trackGrid = new Map();
  function routeAStar(a, b, mode) {
    const river = mode === true || mode === 'river', road = mode === 'road', hwy = mode === 'hwy';
    const C = river ? 300 : road ? 110 : hwy ? 300 : 250, pad = river ? 12000 : road ? 1600 : hwy ? 5000 : 9000;
    const x0 = Math.min(a[0], b[0]) - pad, z0 = Math.min(a[1], b[1]) - pad;
    const W = Math.ceil((Math.abs(a[0] - b[0]) + 2 * pad) / C) + 1, Hn = Math.ceil((Math.abs(a[1] - b[1]) + 2 * pad) / C) + 1, N = W * Hn;
    const hh = new Float32Array(N).fill(NaN), pen = new Float32Array(N).fill(NaN);
    const node = (x, z) => Math.max(0, Math.min(W - 1, Math.round((x - x0) / C))) + Math.max(0, Math.min(Hn - 1, Math.round((z - z0) / C))) * W;
    function info(k) {
      if (!isNaN(hh[k])) return;
      const x = x0 + (k % W) * C, z = z0 + Math.floor(k / W) * C;
      let h = rawHeight(x, z, true); h += h > LAKE + 1 ? spireAdd(x, z) : 0;
      let p = 0;
      if ((coastU(x, z) < 300 && !(river && Math.hypot(x - b[0], z - b[1]) < 1500)) || Math.abs(x) > BORDER - 600 || Math.abs(z) > BORDER - 600) p += 1e6;
      if (river) { hh[k] = h; pen[k] = p + Math.max(0, h) * 0.012 + (h < LAKE + 4 ? 5 : 0); return; }
      if (h < LAKE + 1) p += 9;                                         // Seen nur ungern queren
      if (RIVER.ready && distToRiver(x, z) < 60) p += road ? 6 : hwy ? 3 : 4;
      if (road) { for (const ap of AIRPORTS) if (apDist(ap, x, z) < (ap.wid || 40) * 0.5 + 45) p += 1e6; }
      else for (const ap of AIRPORTS) if (apDist(ap, x, z) < (hwy ? ap.fi + 100 : ap.fo + 250)) p += 1e6;
      if ((road || hwy) && REFINERY.ready) { const [lx, lz] = refLocal(x, z); if (Math.abs(lx) < 380 && Math.abs(lz) < 280) p += 1e6; }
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
        const c = river ? L * (1 + pen[n]) : road ? L * (1 + pen[n]) + dh * 9 + Math.max(0, dh / L - 0.08) * L * 40
          : hwy ? L * (1 + Math.max(0, hh[n] - 120) * 0.006 + pen[n]) + dh * 14 + Math.max(0, dh / L - 0.05) * L * 50
          : L * (1 + Math.max(0, hh[n] - 100) * 0.007 + pen[n]) + dh * 18 + Math.max(0, dh / L - 0.03) * L * 50;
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
      t.skip = coastU(t.x, t.z) < 150;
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
    if (REFINERY.ready && Math.abs(x - REFINERY.x) < 700 && Math.abs(z - REFINERY.z) < 700) h = refShape(h, x, z);
    if (SITES.length) h = siteShape(h, x, z);
    if (BUNKER.ready && !BUNKER.off) h = bunkerShape(h, x, z);
    for (let k = 0; k < aps.length; k++) {
      const ap = aps[k];
      if (ap.mimic === 'illusion' || ap.sea) continue;
      const d = apDistX(ap, x, z);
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
  let faceRock = 0;
  const GROUND_U = { value: 0 };   // Nachtanteil (0 Tag … 1 Nacht): schwaches Restlicht auf Schnee
  const SNOW_U = { value: 0 };   // 1 = dunkler Fels, den das Tageslicht in Richtung Schnee aufhellt
  function faceColor(avgH, ny, x, z, rnd, out) {
    let r, g, b; faceRock = 0;
    const v = 0.94 + rnd * 0.12;
    const fk = forestK(x, z), sk = spireK(x, z), cu = coastU(x, z);
    if (Q.ready && Math.abs(x - Q.x) < Q.r * 2 && Math.abs(z - Q.z) < Q.r * 2 && qe(x, z) < 1.1) { const qv = 0.92 + rnd * 0.16; out[0] = 0.5 * qv; out[1] = 0.48 * qv; out[2] = 0.46 * qv; if (ny < 0.6) { out[0] = 0.36 * qv; out[1] = 0.34 * qv; out[2] = 0.33 * qv; } return; }
    if (avgH < WATER_Y - 0.2) { out[0] = 0.12; out[1] = 0.3; out[2] = 0.38; return; }                 // Meeres- oder Seegrund (unter Wasser)
    if (RIVER.ready && cu > 0) { const rq = riverQuery(x, z); if (rq && rq.d - rq.w < 22 && avgH < rq.wl + 3.5) { const gv = 0.9 + rnd * 0.2; out[0] = 0.5 * gv; out[1] = 0.5 * gv; out[2] = 0.49 * gv; return; } }   // Kiesufer
    if (TRACK.ready && cu > 0) { const tq = trackQuery(x, z); if (tq && tq.d < 6.5) { out[0] = 0.4; out[1] = 0.38; out[2] = 0.36; return; } }
    if (cu < 0 && avgH < 10.5 && ny > 0.55) { const sv = 0.9 + rnd * 0.15; if (avgH < 8.6) { out[0] = 0.93; out[1] = 0.97; out[2] = 0.98; } else { out[0] = 0.36 * sv; out[1] = 0.35 * sv; out[2] = 0.36 * sv; } return; }   // Inselufer: Schaum, dann dunkler Kies
    if (cu >= 0 && cu < 170 && avgH < 14 && ny > 0.8) { out[0] = 0.93; out[1] = 0.97; out[2] = 0.98; return; }            // Brandung / Schaumkante
    if (avgH <= LAKE + 0.6 && ny > 0.97) {
      r = 0.6; g = 0.66; b = 0.72;                                                      // Eis
    }
    else if (ny < 0.6) { if (rnd > 0.55 && ny > 0.4) { r = 0.86; g = 0.87; b = 0.9; } else { r = 0.31; g = 0.29; b = 0.3; faceRock = 1; if (sk > 0.3) { r = 0.21; g = 0.19; b = 0.21; faceRock = 0.85; } } }   // Schnee klebt auch in den Wänden
    else if (ny < 0.72) { if (rnd > 0.35) { r = 0.88; g = 0.89; b = 0.92; } else { r = 0.58; g = 0.56; b = 0.57; faceRock = 0.8; if (sk > 0.3) { r = 0.38; g = 0.36; b = 0.38; faceRock = 0.8; } } }
    else if (cu >= 0 && cu < 650 && avgH < 60) { r = 0.82; g = 0.76; b = 0.62; }                     // Sandstrand (dunkel gegen Schnee)
    else if (sk > 0.35) { r = 0.48; g = 0.46; b = 0.48; faceRock = 0.7; }                               // Zackengrat
    else if (fk > 0.25) { r = 0.62 + (1 - fk) * 0.24; g = 0.66 + (1 - fk) * 0.2; b = 0.66 + (1 - fk) * 0.22; } // dichter Wald (verschneiter Boden)
    else if (avgH < 520 && forestMask(x, z) > 0.52) { r = 0.84; g = 0.85; b = 0.87; }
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
    // Tagsüber liegt Schnee auf dem Fels: markierte Felsflächen werden zur Schneefarbe gezogen (nachts bleibt der Fels dunkel)
    terrainMat.onBeforeCompile = (sh) => {
      sh.uniforms.uSnow = SNOW_U; sh.uniforms.uGround = GROUND_U;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rock;\nvarying float vRock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = rock;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;\nuniform float uGround;\nvarying float vRock;\nfloat gSnowM;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat sw = uSnow * vRock * 0.8;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.86, 0.9), sw);\ngSnowM = max(smoothstep(0.5, 0.8, dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))), vRock * 0.85);')
        
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uSnow * 0.32;\ntotalEmissiveRadiance += vec3(0.07, 0.085, 0.13) * gSnowM * uGround;')   // nachts: Schnee bleibt schwach mondhell bläulich, Licht (Scheinwerfer) macht ihn weiß;   // Streulicht im Whiteout: Schatten auf Schnee bleiben hell
    };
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
    const pos = new Float32Array(SEG * SEG * 18), col = new Float32Array(SEG * SEG * 18), rk = new Float32Array(SEG * SEG * 6);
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
      for (let k = 0; k < 3; k++) { col[p + k * 3] = c3[0]; col[p + k * 3 + 1] = c3[1]; col[p + k * 3 + 2] = c3[2]; rk[p / 3 + k] = faceRock; }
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
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('rock', new THREE.BufferAttribute(rk, 1));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, terrainMat);
    scene.add(mesh);
    const chunk = { mesh, extras: [], instanced: null };

    // Kiefern
    const trees = [];
    const fkc = forestK(x0 + CHUNK / 2, z0 + CHUNK / 2), gh = groveHit(x0, z0), ntree = 34 + Math.floor(190 * fkc) + (gh ? 900 : 0);
    for (let k = 0; k < ntree; k++) {
      const x = x0 + hash2(cx * 1000 + k, cz, 21) * CHUNK, z = z0 + hash2(cx, cz * 1000 + k, 22) * CHUNK;
      const fkx = Math.max(fkc > 0.05 ? forestK(x, z) : 0, gh ? groveK(x, z) : 0);
      if (fkx < 0.12 && forestMask(x, z) < 0.5) continue;
      if (fkx >= 0.12 && hash2(cx * 1000 + k, cz, 25) > 0.25 + fkx * 0.75) continue;
      const h = heightWith(x, z, aps);
      if (h < LAKE + 2 || h > 540) continue;
      if (RIVER.ready && riverQuery(x, z) && distToRiver(x, z) < 60) continue;
      if (TRACK.ready) { const tq = trackQuery(x, z); if (tq && tq.d < 26) continue; }
      { const sq = segQuery(x, z); if (sq && sq.d < sq.w + 9) continue; }
      if (REFINERY.ready && Math.abs(x - REFINERY.x) < 800 && Math.abs(z - REFINERY.z) < 800) { const [lx, lz] = refLocal(x, z); if (Math.abs(lx) < 420 && Math.abs(lz) < 320) continue; }
      if (nearSettle(x, z) < 230) continue;
      if (SITES.length && siteClear(x, z) < 40) continue;
      if (bunkerKeep(x, z)) continue;
      if (Q.ready && Math.abs(x - Q.x) < Q.r * 2.2 && Math.abs(z - Q.z) < Q.r * 2.2 && qe(x, z) < 1.25) continue;
      let ok = true;
      for (const ap of aps) if (ap.mimic !== 'illusion' && apDistX(ap, x, z) < ap.fi + 120) { ok = false; break; }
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
    if (hash2(cx, cz, 31) < 0.06) {
      const x = x0 + (0.2 + hash2(cx, cz, 32) * 0.6) * CHUNK, z = z0 + (0.2 + hash2(cx, cz, 33) * 0.6) * CHUNK;
      const h = heightWith(x, z, aps);
      let ok = h > LAKE + 2 && h < 420;
      for (const ap of aps) if (apDistX(ap, x, z) < ap.fi + 200) ok = false;
      if (SITES.length && siteClear(x, z) < 300) ok = false;
      if (bunkerKeep(x, z, 200)) ok = false;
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
      let ok = h > LAKE + 1 && h < 600 && !bunkerKeep(x, z, 100);
      for (const ap of aps) if (apDistX(ap, x, z) < ap.fi + 100) ok = false;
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
      let ok = h > LAKE + 2 && h < 520 && !bunkerKeep(x, z, 100);
      for (const ap of aps) if (ap.mimic !== 'illusion' && apDistX(ap, x, z) < ap.fi + 150) ok = false;
      if (ok) {
        const w = Models.buildWreck(cx * 7919 + cz * 104729); w.position.set(x, h - 0.5, z); w.rotation.y = hash2(cx, cz, 64) * 6.28;
        scene.add(w); chunk.extras.push(w);
      }
    }
    // Verschüttete Autobahn
    { const hw = highwayChunk(cx, cz, aps); if (hw) { scene.add(hw); chunk.extras.push(hw); } }
    return chunk;
  }
  let trackG = null;
  // Geometrie entfernter Teile freigeben (sonst wächst der Grafikspeicher mit jedem Kilometer)
  function freeGeo(root) {
    root.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && o.geometry && o.geometry !== pineGeo && o.geometry !== cabinGeo && o.geometry !== figGeo) { o.geometry.dispose(); if (o.userData.ownTex) o.material.map.dispose(); } });
  }
  function disposeChunk(key) {
    const c = chunks.get(key);
    if (!c) return;
    scene.remove(c.mesh); c.mesh.geometry.dispose();
    if (c.instanced) { scene.remove(c.instanced); c.instanced.dispose(); }
    for (const e of c.extras) {
      scene.remove(e); freeGeo(e);
      const i = figures.indexOf(e); if (i >= 0) figures.splice(i, 1);
    }
    chunks.delete(key);
  }

  // Nähe zum Steinbruch: 0 weit weg, 1 am Grubenrand (größere Sichtweite, damit die Grube wirkt)
  function quarryK(x, z) { if (!Q.ready) return 0; const d = Math.hypot(x - Q.x, z - Q.z); return 1 - sstep(9000, 14000, d); }
  function update(px, pz, t, force) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    const need = [], R0 = quarryK(px, pz) > 0.3 ? 11 : RAD;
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
    updateSeaShips(px, pz, t); updateIce(px, pz, t);
    updateFixed(px, pz, t);
    if (trackG) { const tr = 5200 + quarryK(px, pz) * 5000; for (const im of trackG.userData.cells) im.visible = Math.abs(im.userData.cx - px) < tr && Math.abs(im.userData.cz - pz) < tr; }
    const dmd = RIVER.dam ? Math.hypot(px - RIVER.dam.x, pz - RIVER.dam.z) : 1e9;
    if (dmd < 9000 && !damGroup) { damGroup = Models.buildDam(RIVER.dam); scene.add(damGroup); } else if (dmd >= 9000 && damGroup) { scene.remove(damGroup); damGroup = null; }
    if (damGroup) damGroup.userData.tick(t);
    const qd = Math.hypot(px - Q.x, pz - Q.z);
    if (qd < 24000 && !quarryGroup) { quarryGroup = Models.buildQuarry(Q, heightAt); scene.add(quarryGroup); } else if (qd >= 24000 && quarryGroup) { scene.remove(quarryGroup); quarryGroup = null; }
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
  // Anlage neu bauen (z. B. nach einem Ausbau der eigenen Piste): sofort, damit Zeiger gleich wieder gültig sind
  function refreshTerrain(x, z, r) { for (const key of Array.from(chunks.keys())) { const [cx, cz] = key.split(',').map(Number); if (Math.hypot((cx + 0.5) * CHUNK - x, (cz + 0.5) * CHUNK - z) < r + CHUNK) disposeChunk(key); } update(x, z, 0, true); }
  function rebuildAirport(id) {
    const old = apGroups.get(id), ap = AIRPORTS.find((a) => a.id === id); if (!ap) return null;
    if (old) { scene.remove(old); old.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); apGroups.delete(id); }
    const g = Models.buildAirport(ap); scene.add(g); apGroups.set(id, g); return g;
  }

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
    if (coastU(x, z) < 0) return islandH(x, z) < WATER_Y - 0.2;
    if (lakeWater(x, z) && heightAt(x, z) < WATER_Y - 0.2) return true;
    if (RIVER.ready) { const rq = riverQuery(x, z); if (rq && rq.d < rq.w) return true; }
    return false;
  }
  function surfaceAt(x, z) {
    if (coastU(x, z) < 0) { const ih = islandH(x, z); if (ih < WATER_Y) return WATER_Y + waveAt(x, z, waveT); }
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
    if (v === undefined) { const x = ix * S, z = iz * S; v = coastU(x, z) < 500 || rawHeight(x, z, true) < LAKE + 26; if (Q.ready && v && qe(x, z) < 1.3) v = false; wMask.set(key, v); }
    return v;
  }
  function updateWater(px, pz, t) {
    waveT = t;
    const S = WSIZE / WSEG, ox = Math.round(px / S) * S, oz = Math.round(pz / S) * S;
    water.position.set(ox, 0, oz);
    const a = water.geometry.attributes.position.array, col = water.geometry.attributes.color.array;
    for (let i = 0; i < a.length; i += 3) {
      const wx = ox + wBase[i], wz = oz + wBase[i + 2], s = stormProfile(wx, wz), w = waveAt(wx, wz, t);
      a[i + 1] = wNeed(Math.round(wx / S), Math.round(wz / S), S) ? WATER_Y + w : -2500;   // tiefer als die Grubensohle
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
    if (coastU(x, z) < -1100 && islandH(x, z) < -6.5 && Math.hypot(x - ISL[0].x, z - ISL[0].z) > ISL[0].r + 700 && Math.hypot(x - ISL[1].x, z - ISL[1].z) > 900 && Math.abs(x) < BORDER - 1500 && Math.abs(z) < BORDER - 1500 && Math.hypot(x - MEGA.x, z - MEGA.z) > 9500 && Math.hypot(x - PLATFORM.x, z - PLATFORM.z) > 800 && POI.every((p) => Math.abs(p.x - x) > p.r + 400 || Math.abs(p.z - z) > p.r + 400)) {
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
  // Eisfelder: Packeis aus vielen flachen Schollen, in kalten Meeresstrichen zwischen den Inseln
  const ICE_S = 3200, iceCache = new Map(), iceOn = new Map(); let iceGeo = null, iceMat = null;
  function iceCell(i, j) {
    const key = i + ',' + j; if (iceCache.has(key)) return iceCache.get(key);
    const x = (i + 0.5) * ICE_S, z = (j + 0.5) * ICE_S, d = -coastU(x, z); let c = null;
    if (d > 4000 && Math.abs(x) < BORDER - 3000 && Math.abs(z) < BORDER - 3000 && Math.hypot(x - MEGA.x, z - MEGA.z) > 13000 && Math.hypot(x - PLATFORM_X(), z - PLATFORM.z) > 4000) {
      const n = fbm(i * 0.11 + 40, j * 0.11 - 20, 3) + 0.06 * Math.min(1, d / 40000);
      if (n > 0.7) c = { key, x, z, k: Math.min(1, (n - 0.7) / 0.07) };
    }
    iceCache.set(key, c); return c;
  }
  function iceBuild(c) {
    if (!iceGeo) { const g = new THREE.CylinderGeometry(1, 1, 1, 7); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const a = Math.atan2(pa.getZ(i), pa.getX(i)), r = Math.hypot(pa.getX(i), pa.getZ(i)); if (r > 0.01) { const f = 0.75 + 0.5 * (Math.sin(a * 3 + 1) * 0.5 + 0.5) * 0.6; pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); } } g.computeVertexNormals(); iceGeo = g;
      iceMat = new THREE.MeshLambertMaterial({ color: 0xdde8ee, flatShading: true }); }
    const N = Math.round(60 + c.k * 160), im = new THREE.InstancedMesh(iceGeo, iceMat, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), e = new THREE.Euler();
    const sd = (k) => hash2(Math.floor(c.x / 100) + k * 13, Math.floor(c.z / 100) - k * 7, 707); let n = 0;
    for (let k = 0; k < N * 3 && n < N; k++) {
      const a = sd(k) * 6.283, r = Math.sqrt(sd(k + 5000)) * ICE_S * 0.5, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (islandH(x, z) > WATER_Y - 3) continue;
      const big = sd(k + 9000) < 0.12, rad = big ? 40 + sd(k + 1) * 90 : 6 + sd(k + 2) * 26 * (0.6 + c.k);
      ps.set(x, WATER_Y + 0.25, z); e.set(0, sd(k + 3) * 6.283, 0); q.setFromEuler(e); sc.set(rad, big ? 2.2 : 0.9 + sd(k + 4) * 0.8, rad * (0.55 + sd(k + 6) * 0.45));
      m.compose(ps, q, sc); im.setMatrixAt(n++, m);
    }
    im.count = n; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; return im;
  }
  function updateIce(px, pz, t) {
    const R = 7000, i0 = Math.floor((px - R) / ICE_S), i1 = Math.floor((px + R) / ICE_S), j0 = Math.floor((pz - R) / ICE_S), j1 = Math.floor((pz + R) / ICE_S);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = iceCell(i, j); if (!c || iceOn.has(c.key)) continue; if (Math.hypot(c.x - px, c.z - pz) > R) continue; const g = iceBuild(c); scene.add(g); iceOn.set(c.key, { g, c }); }
    for (const [k, o] of Array.from(iceOn)) { if (Math.hypot(o.c.x - px, o.c.z - pz) > R + 2500) { scene.remove(o.g); o.g.dispose(); iceOn.delete(k); continue; } o.g.position.y = Math.sin(t * 0.4 + o.c.x * 0.001) * 0.12; }
  }
  function iceAt(x, z) { const c = iceCell(Math.floor(x / ICE_S), Math.floor(z / ICE_S)); return c ? c.k : 0; }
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
  function waterKind(x, z) { if (coastU(x, z) < 0) return 'sea'; if (RIVER.ready) { const rq = riverQuery(x, z); if (rq && rq.d < rq.w + 8) return 'river'; } return 'lake'; }
  function settleSolid(S, x, z, pad) {   // Häuser, Halle und Zelte eines Ortes als Hindernisse
    const L = S && S.lay; if (!L) return false; const p = pad || 0.4;
    const hit = (cx, cz, w, d, ry) => { const dx = x - cx, dz = z - cz, c = Math.cos(ry), s = Math.sin(ry), u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < w / 2 + p && Math.abs(v) < d / 2 + p; };
    for (const q of L.houses) if (hit(q[0], q[1], q[2], q[3], q[4])) return true;
    if (L.hall && hit(L.hall[0], L.hall[1], 14, 22, L.hall[2])) return true;
    return false;
  }
  function settleNear(x, z, r) { let b = null, bd = r; for (const S of SETTLE) { const d = Math.hypot(S.x - x, S.z - z); if (d < bd) { bd = d; b = S; } } return b; }
  // Was wurde getroffen? Liefert den Grund für den Absturz oder null
  function hitWhat(x, y, z) {
    if (damHit(x, y, z)) return 'dam';
    if (quarryHit(x, y, z)) return 'excavator';
    if (refineryHit(x, y, z)) return 'refinery';
    if (SITES.length) { const sh = siteHit(x, y, z); if (sh) return sh; }
    if (BUNKER.ready && bunkerHit(x, y, z)) return 'terrain';
    if (x - coastX(z) < -1000) { const p = poiHit(x, y, z); if (p) return p; }
    return platformHit(x, y, z) ? 'platform' : null;
  }
  function platformHit(x, y, z) {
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
  /* ---------- Grafik: Siedlungen, Straßen, Autobahn, Fundorte ---------- */
  let SM = null;
  function sMats() {
    if (SM) return SM;
    const L = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    SM = {
      walls: [0x5e4a3c, 0x6e5a4a, 0x4f5258, 0x7a5c48, 0x55483f, 0x6b6258].map(L), roof: L(0xe8eef3), snow: L(0xf2f5f8), wood: L(0x4a3a2e), dark: L(0x24262b),
      metal: L(0x6a6e74), rust: L(0x6a4030), orange: L(0xd8692a), red: L(0x9a2a22), road: new THREE.MeshLambertMaterial({ color: 0x8d9096, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      rut: new THREE.MeshLambertMaterial({ color: 0x6b6e75, flatShading: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      tent: L(0x8a6a3a), tent2: L(0x6a7a5a), ice: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), bone: L(0xd8d2c4),
      ghost: new THREE.MeshBasicMaterial({ color: 0x9fe8d8, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      smoke: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(200,200,205,0.9)'); g.addColorStop(1, 'rgba(200,200,205,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: 0x8e8e94, transparent: true, opacity: 0.4, depthWrite: false }); })()
    };
    return SM;
  }
  const bx = (w, h, d, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x || 0, y || 0, z || 0); if (ry) o.rotation.y = ry; return o; };
  // Statische, undurchsichtige Teile einer Gruppe pro Material zu einem Mesh verschmelzen: aus Hunderten Draw-Calls werden wenige
  function bakeStatic(g, skip) {
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), mt = new THREE.Matrix4(), by = new Map(), kill = [];
    g.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || o.material.transparent || o.material.vertexColors || o.userData.keep) return;
      for (let q = o; q && q !== g; q = q.parent) if (skip && skip.includes(q)) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, pos = geo.attributes.position.clone();
      pos.applyMatrix4(mt.multiplyMatrices(inv, o.matrixWorld));
      if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(pos.array); kill.push(o);
    });
    for (const o of kill) o.parent.remove(o);
    for (const [m, arrs] of by) {
      let n = 0; for (const a of arrs) n += a.length;
      const all = new Float32Array(n); let k = 0; for (const a of arrs) { all.set(a, k); k += a.length; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(all, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      g.add(new THREE.Mesh(geo, m));
    }
    // leere Hilfsgruppen entfernen
    const empty = []; g.traverse((o) => { if (o !== g && o.isGroup && !o.children.length) empty.push(o); }); for (const o of empty) o.parent && o.parent.remove(o);
    return g;
  }
  function smokeColumn(g, x, y, z, n) {
    const m = sMats(), puffs = [];
    n = Math.min(n || 4, 4);
    for (let i = 0; i < n; i++) { const sp = new THREE.Sprite(m.smoke.clone()); sp.position.set(x, y, z); sp.userData.p = i / n; sp.userData.detail = true; g.add(sp); puffs.push(sp); }
    const tick0 = g.userData.tick;
    g.userData.smoke = (g.userData.smoke || []).concat([{ puffs, x, y, z }]);
    if (!g.userData.smokeTick) {
      g.userData.smokeTick = true;
      g.userData.tick = (t) => {
        if (tick0) tick0(t);
        for (const s of g.userData.smoke) for (const p of s.puffs) { const k = (p.userData.p + t * 0.06) % 1; p.position.set(s.x + k * 9 + Math.sin(t + p.userData.p * 9) * 1.5, s.y + k * 34, s.z + k * 4); p.scale.setScalar(4 + k * 16); p.material.opacity = 0.38 * (1 - k) * Math.min(1, k * 6); }
      };
    }
  }
  function house(m, w, hh, d, wall, lit, rnd) {
    const hg = new THREE.Group();
    hg.add(bx(w, hh, d, wall, 0, hh / 2, 0));
    const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 5.5, 4), m.roof); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.position.y = hh + 2.7; hg.add(rf);
    hg.add(bx(w + 1.5, 1.6, 2.4, m.snow, 0, 0.8, d / 2 + 1.2));                       // Schneewehe vor der Tür
    hg.add(bx(1.8, 2.8, 0.3, m.dark, -w * 0.25, 1.4, d / 2 + 0.05));                 // Tür
    if (lit) { const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.6, 0.3), glowMat); win.position.set(w * 0.2, hh * 0.55, d / 2 + 0.08); hg.add(win); if (rnd > 0.4) { const w2 = win.clone(); w2.position.set(-w * 0.5 + 1.6, hh * 0.55, -d / 2 - 0.08); hg.add(w2); } }
    else { const win = bx(1.7, 1.6, 0.3, m.dark, w * 0.2, hh * 0.55, d / 2 + 0.06); hg.add(win); }
    const ch = bx(1.3, 4, 1.3, m.walls[2], w * 0.28, hh + 3.2, -d * 0.1); hg.add(ch); hg.userData.chim = [w * 0.28, hh + 5.4, -d * 0.1];
    if (rnd > 0.55) hg.add(bx(3.2, 1.8, 1.4, m.wood, w / 2 + 1, 0.9, 0));                // Holzstapel
    return hg;
  }
  function buildSettlement(S) {
    const m = sMats(), g = new THREE.Group(), rnd = (k) => hash2(S.seed, k, 515), aps = airportsNear(S.x, S.z, FO_MAX + 600);
    const H = (x, z) => heightWith(x, z, aps), ang = rnd(1) * 6.283, c = Math.cos(ang), sn = Math.sin(ang);
    const W2 = (u, v) => [S.x + u * c + v * sn, S.z - u * sn + v * c];
    const lights = [];
    if (S.kind === 'buried') {
      // Nur Dachfirste, Schornsteine und eine Kirchturmspitze schauen aus dem Schnee
      const n = 5 + Math.floor(rnd(2) * 6);
      for (let i = 0; i < n; i++) {
        const u = (rnd(10 + i) - 0.5) * 220, v = (rnd(20 + i) - 0.5) * 160, [x, z] = W2(u, v), h = H(x, z);
        const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 7, 4, 0, 6.283, 0, Math.PI / 2), m.snow); mound.scale.set(11 + rnd(30 + i) * 6, 3.5 + rnd(40 + i) * 2, 9 + rnd(50 + i) * 4); mound.position.set(x, h - 0.4, z); mound.rotation.y = ang + rnd(60 + i); g.add(mound);
        const ridge = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.4, 4), m.walls[(i + 2) % 6]); ridge.rotation.y = Math.PI / 4 + ang; ridge.scale.set(1.6, 1, 0.5); ridge.position.set(x, h + 3.6, z); g.add(ridge);
        g.add(bx(1.2, 2.6 + rnd(70 + i) * 1.5, 1.2, m.walls[2], x + 2.5, h + 4.5, z));
        if (S.survivors && i === 0) { lights.push([x + 2.5, h + 6.2, z]); smokeColumn(g, x + 2.5, h + 6, z, 6); const hole = bx(3.5, 0.5, 9, m.dark, x, h + 0.3, z + 6, ang); g.add(hole); }
      }
      const [x, z] = W2(60, -40), h = H(x, z);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(4.5, 13, 4), m.roof); sp.rotation.y = Math.PI / 4; sp.position.set(x, h + 8, z); g.add(sp);
      g.add(bx(6, 4, 6, m.walls[1], x, h + 1, z));
      for (let k = 0; k < 6; k++) { const [px, pz] = W2(-200 + k * 60, 95), ph = H(px, pz); const p = bx(0.5, 3.5, 0.5, m.wood, px, ph + 1.5, pz); p.rotation.z = (rnd(80 + k) - 0.5) * 0.5; g.add(p); }   // Strommasten, fast versunken
    } else if (S.kind === 'camp') {
      S.lay = { ang, n: 0, len: 30, houses: [], doors: [], lamps: [], hall: null, mast: null, W2, camp: true };
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + rnd(3), [x, z] = [S.x + Math.cos(a) * 18, S.z + Math.sin(a) * 18], h = H(x, z);
        const t = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5, 4), i % 2 ? m.tent : m.tent2); t.position.set(x, h + 2.4, z); t.rotation.y = a; t.scale.set(1, 1, 1.6); g.add(t); S.lay.houses.push([x, z, 6, 9, a, true]);
      }
      const h0 = H(S.x, S.z); g.add(bx(2.2, 0.6, 2.2, m.dark, S.x, h0 + 0.3, S.z)); lights.push([S.x, h0 + 2, S.z]); smokeColumn(g, S.x, h0 + 2, S.z, 5);
      const [vx, vz] = W2(30, 12), vh = H(vx, vz); const cat = new THREE.Group(); cat.add(bx(4, 2.2, 7, m.orange, 0, 2.4, 0), bx(3.4, 1.8, 3, m.dark, 0, 4.4, -1), bx(1.2, 1.4, 8, m.dark, -2, 0.7, 0), bx(1.2, 1.4, 8, m.dark, 2, 0.7, 0)); cat.position.set(vx, vh, vz); cat.rotation.y = ang; g.add(cat);
      const [ax, az] = W2(-24, 4), ah = H(ax, az); g.add(bx(0.3, 12, 0.3, m.metal, ax, ah + 6, az)); const bl = Models.glowSprite(0xff3a2a, 10); bl.position.set(ax, ah + 12.4, az); g.add(bl); g.userData.blink = bl;
    } else {
      const n = S.kind === 'village' ? 8 + Math.floor(rnd(2) * 6) : 3 + Math.floor(rnd(2) * 3);
      let smokes = 0;
      S.lay = { ang, n, len: n * 13 + 10, houses: [], doors: [], lamps: [], hall: null, mast: null, W2 };
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, u = -n * 13 + i * 26 + (rnd(10 + i) - 0.5) * 12, v = side * (20 + rnd(30 + i) * 22);
        const [x, z] = W2(u, v), h = H(x, z); if (h < LAKE + 1) continue;
        const lit = rnd(40 + i) < 0.75, hg = house(m, 9 + rnd(50 + i) * 6, 5.5 + rnd(60 + i) * 4, 8 + rnd(70 + i) * 4, m.walls[i % 6], lit, rnd(80 + i));
        hg.position.set(x, h - 0.4, z); hg.rotation.y = ang + (side > 0 ? Math.PI : 0) + (rnd(90 + i) - 0.5) * 0.25; g.add(hg);
        { const hw = 9 + rnd(50 + i) * 6, hd = 8 + rnd(70 + i) * 4, ry = hg.rotation.y; S.lay.houses.push([x, z, hw, hd, ry, lit]); S.lay.doors.push([x + Math.sin(ry) * (hd / 2 + 2.6), z + Math.cos(ry) * (hd / 2 + 2.6), ry, lit]); }
        if (lit && smokes < 3 && rnd(100 + i) < 0.6) { const ch = new THREE.Vector3(...hg.userData.chim).applyEuler(hg.rotation).add(hg.position); smokeColumn(g, ch.x, ch.y, ch.z, 5); smokes++; }
        if (lit && i % 3 === 0) lights.push([x, h + 5, z]);
      }
      // Gasse (geräumt) und Laternen
      for (let u = -n * 13 - 10; u <= n * 13 + 10; u += 14) { const [x, z] = W2(u, 0), h = meshHeight(x, z); const r = bx(15, 0.25, 6, m.road, x, h + 0.15, z, ang + Math.PI / 2); g.add(r); }
      for (let u = -n * 13; u <= n * 13; u += 48) { const [x, z] = W2(u, 6), h = H(x, z); S.lay.lamps.push([x, z, u]); g.add(bx(0.4, 6, 0.4, m.metal, x, h + 3, z)); const l = Models.glowSprite(0xffd090, 14); l.position.set(x, h + 6.3, z); l.userData.detail = true; g.add(l); }
      if (S.kind === 'village') {
        const [x, z] = W2(-n * 13 - 40, 0), h = H(x, z), hall = new THREE.Group();
        hall.add(bx(14, 9, 22, m.walls[1], 0, 4.5, 0));
        const rf = new THREE.Mesh(new THREE.ConeGeometry(12, 6, 4), m.roof); rf.rotation.y = Math.PI / 4; rf.scale.set(0.75, 1, 1.25); rf.position.y = 12; hall.add(rf);
        hall.add(bx(6, 22, 6, m.walls[1], 0, 11, -9)); const sp = new THREE.Mesh(new THREE.ConeGeometry(5, 12, 4), m.roof); sp.rotation.y = Math.PI / 4; sp.position.set(0, 28, -9); hall.add(sp);
        const cw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 0.3), glowMat); cw.position.set(0, 4.5, 11.1); hall.add(cw);
        hall.position.set(x, h - 0.4, z); hall.rotation.y = ang + Math.PI / 2; g.add(hall); S.lay.hall = [x, z, ang + Math.PI / 2];
        // Funkmast mit rotem Blinklicht: das einzige, was noch nach draußen spricht
        const [mx, mz] = W2(n * 13 + 30, -30), mh = H(mx, mz); S.lay.mast = [mx, mz]; g.add(bx(0.6, 26, 0.6, m.metal, mx, mh + 13, mz)); for (const k of [-1, 1]) { const st = bx(0.12, 28, 0.12, m.dark, mx + k * 5, mh + 12, mz); st.rotation.z = -k * 0.19; g.add(st); }
        const bl = Models.glowSprite(0xff3a2a, 12); bl.position.set(mx, mh + 26.5, mz); g.add(bl); g.userData.blink = bl;
      }
    }
    // Abwurfzone: oranges Kreuz und Feuertonnen
    if (S.kind !== 'buried' || S.survivors) {
      const d = S.dz, h = meshHeight(d.x, d.z);
      g.add(bx(26, 0.3, 4, m.orange, d.x, h + 0.25, d.z, ang), bx(4, 0.3, 26, m.orange, d.x, h + 0.25, d.z, ang));
      for (const [u, v] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) { const x = d.x + u * c + v * sn, z = d.z - u * sn + v * c, hh = meshHeight(x, z); g.add(bx(1.2, 1.8, 1.2, m.rust, x, hh + 0.9, z)); const f = Models.glowSprite(0xff8a3a, 9); f.position.set(x, hh + 2.6, z); f.userData.fire = true; f.userData.detail = true; g.add(f); }
    }
    for (const L of lights) { const gl = Models.glowSprite(0xffb46a, S.kind === 'village' ? 60 : 36); gl.position.set(L[0], L[1], L[2]); g.add(gl); }
    if (S.kind !== 'buried' || S.survivors) { const big = Models.glowSprite(0xffb870, S.kind === 'village' ? 260 : S.kind === 'buried' ? 70 : 150); big.position.set(S.x, H(S.x, S.z) + 22, S.z); g.add(big); }
    const t0 = g.userData.tick, det = []; g.traverse((o) => { if (o.userData.detail) det.push(o); });
    let near = true;
    g.userData.tick = (t, px, pz) => {
      const nr = px === undefined || Math.hypot(px - S.x, pz - S.z) < 2600;   // Rauch, Laternen und Feuertonnen nur aus der Nähe
      if (nr !== near) { near = nr; for (const o of det) o.visible = nr; }
      if (nr && t0) t0(t);
      if (g.userData.blink) g.userData.blink.visible = (t % 2.4) < 0.25;
    };
    return bakeStatic(g);
  }
  function buildRoad(R) {
    const m = sMats(), g = new THREE.Group(), P = R.pts, pos = [], idx = [], W = 3.4;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const nx = -tz, nz = tx;
      for (const sd of [1, -1]) { const x = P[i][0] + nx * W * sd, z = P[i][1] + nz * W * sd; pos.push(x, meshHeight(x, z) + 0.35, z); }
      if (i % 4 === 0) for (const sd of [1, -1]) { const x = P[i][0] + nx * (W + 2.2) * sd, z = P[i][1] + nz * (W + 2.2) * sd, h = meshHeight(x, z); const p = bx(0.18, 1.6, 0.18, m.dark, x, h + 0.8, z); g.add(p); const t = bx(0.2, 0.35, 0.2, m.orange, x, h + 1.7, z); g.add(t); }
    }
    for (let i = 0; i < P.length - 1; i++) { const a = 2 * i, b = 2 * i + 1, c2 = 2 * i + 2, d = 2 * i + 3; idx.push(a, c2, b, b, c2, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, m.road); mesh.frustumCulled = false; mesh.userData.keep = true; g.add(mesh);
    if (R.kind === 'sh') roadLamps(g, R, m);
    return bakeStatic(g);
  }
  // Laternen an Stillhavens Straßen in die Dörfer: alle 70 m, abwechselnd links und rechts, warmer Lichtkegel auf dem Schnee
  let LPM = null;
  function roadLamps(g, R, m) {
    if (!LPM) LPM = { head: new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), pool: new THREE.MeshBasicMaterial({ color: 0x4a3418, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), poolG: new THREE.CircleGeometry(7, 14).rotateX(-Math.PI / 2) };
    const P = R.pts, i0 = R.i0 || 0;
    for (let i = 1; i < P.length - 1; i++) { const gi = i0 + i; if (gi % 5) continue;
      const [lx, lz] = shL(P[i][0], P[i][1]); if (lz < 330 || (lz < 990 && Math.abs(lx + 250) < 40)) continue;   // Zaunstraße und Zufahrt haben schon Laternen
      if (settleNear(P[i][0], P[i][1], 120)) continue;   // im Dorf stehen eigene
      const a = P[i - 1], b = P[i + 1]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const sd = (gi / 5) % 2 ? 1 : -1, nx = -tz * sd, nz = tx * sd, x = P[i][0] + nx * 5.2, z = P[i][1] + nz * 5.2, h = meshHeight(x, z), ry = Math.atan2(nx, nz);
      g.add(bx(0.28, 7, 0.28, m.dark, x, h + 3.5, z)); g.add(bx(0.5, 0.6, 0.5, m.dark, x, h + 0.3, z));
      const arm = bx(0.14, 0.14, 1.9, m.dark, x - nx * 0.9, h + 7.05, z - nz * 0.9, ry); g.add(arm); g.add(bx(0.12, 0.5, 0.12, m.dark, x - nx * 0.35, h + 6.75, z - nz * 0.35, ry));
      const hx = x - nx * 1.75, hz = z - nz * 1.75; g.add(bx(0.7, 0.2, 0.45, m.dark, hx, h + 7.0, hz, ry)); g.add(bx(0.55, 0.1, 0.35, LPM.head, hx, h + 6.86, hz, ry)); g.add(bx(0.75, 0.12, 0.5, m.snow, hx, h + 7.16, hz, ry));
      const sp = Models.glowSprite(0xffd090, 9); sp.position.set(hx, h + 6.6, hz); sp.userData.detail = true; g.add(sp);
      const pool = new THREE.Mesh(LPM.poolG, LPM.pool); pool.position.set(hx, meshHeight(hx, hz) + 0.5, hz); pool.userData.keep = true; pool.renderOrder = 2; g.add(pool); }
  }
  // Verschüttete Autobahn: Leitpfosten, Laternen, eingeschneite Autos, Schilderbrücken – je Kachel zusammengeführt
  function highwayChunk(cx, cz, aps) {
    const parts = [], key = cx + ',' + cz, M4 = THREE.Matrix4;
    const put = (geo, x, y, z, ry, rz, col) => { const mt = new M4().makeRotationY(ry || 0); if (rz) mt.multiply(new M4().makeRotationZ(rz)); mt.setPosition(x, y, z); parts.push({ geo, matrix: mt, color: col }); };
    const lights = [];
    for (const Hw of HWYS) {
      const l = Hw.buckets.get(key); if (!l) continue;
      for (const i of l) {
        const p = Hw.pts[i], c = Math.cos(p.yaw), sn = Math.sin(p.yaw), rx = c, rz = -sn;   // rechts quer zur Fahrbahn
        const at = (s) => { const x = p.x + rx * s, z = p.z + rz * s; return [x, heightWith(x, z, aps), z]; };
        for (const s of [-10, 10]) { const [x, y, z] = at(s); put(new THREE.BoxGeometry(0.16, 1.0, 0.16), x, y + 0.4, z, p.yaw, 0, [0.12, 0.12, 0.13]); put(new THREE.BoxGeometry(0.18, 0.2, 0.18), x, y + 1.0, z, p.yaw, 0, [0.85, 0.42, 0.16]); }
        if (i % 2 === 0) { const [x, y, z] = at(0.5); put(new THREE.BoxGeometry(0.2, 0.45, 40), x, y + 0.15, z, p.yaw, 0, [0.45, 0.47, 0.5]); }   // Mittelleitplanke, fast begraben
        if (i % 4 === 0) {
          const [x, y, z] = at(12.5), tilt = (hash2(i, 5, 81) - 0.5) * (hash2(i, 6, 81) < 0.35 ? 0.9 : 0.12);
          put(new THREE.BoxGeometry(0.35, 11, 0.35), x, y + 5, z, p.yaw, tilt, [0.33, 0.34, 0.36]);
          put(new THREE.BoxGeometry(3.2, 0.3, 0.4), x - rx * 1.5, y + 10.4, z - rz * 1.5, p.yaw, 0, [0.33, 0.34, 0.36]);
        }
        const hc = hash2(i, Hw.name.length, 83);
        if (hc < 0.2) {   // Auto unter dem Schnee
          const s = (hash2(i, 7, 83) - 0.5) * 14, [x, y, z] = at(s), ry = p.yaw + (hash2(i, 8, 83) - 0.5) * 0.6, big = hc < 0.04;
          const cols = [[0.42, 0.16, 0.14], [0.2, 0.26, 0.36], [0.5, 0.48, 0.42], [0.22, 0.3, 0.24], [0.15, 0.15, 0.16]];
          const col = cols[Math.floor(hash2(i, 9, 83) * cols.length)];
          if (big) { put(new THREE.BoxGeometry(3, 3.2, 14), x, y + 0.9, z, ry, 0.08, [0.55, 0.55, 0.57]); put(new THREE.BoxGeometry(3.4, 1.2, 15), x, y + 0.1, z, ry, 0, [0.94, 0.95, 0.97]); put(new THREE.BoxGeometry(2.8, 2.6, 3), x + Math.sin(ry) * -8.6, y + 0.6, z + Math.cos(ry) * -8.6, ry, 0, col); }
          else { put(new THREE.BoxGeometry(1.8, 0.7, 3.8), x, y + 0.45, z, ry, 0, col); put(new THREE.BoxGeometry(1.6, 0.45, 2), x, y + 0.95, z, ry, 0, [0.08, 0.09, 0.1]); put(new THREE.BoxGeometry(1.7, 0.25, 2.1), x, y + 1.2, z, ry, 0, [0.94, 0.95, 0.97]); put(new THREE.BoxGeometry(2.8, 0.9, 5), x, y + 0.1, z, ry, 0, [0.93, 0.94, 0.96]); }
          if (hash2(i, 10, 83) < 0.12) lights.push([x + Math.sin(ry) * 2, y + 0.7, z + Math.cos(ry) * 2]);   // ein Rücklicht brennt noch
        }
        if (i % 110 === 55) {   // Schilderbrücke
          const [x1, y1, z1] = at(-13), [x2, y2, z2] = at(13), top = Math.max(y1, y2) + 8;
          put(new THREE.BoxGeometry(0.6, top - y1, 0.6), x1, (top + y1) / 2, z1, p.yaw, 0, [0.35, 0.36, 0.38]);
          put(new THREE.BoxGeometry(0.6, top - y2, 0.6), x2, (top + y2) / 2, z2, p.yaw, 0, [0.35, 0.36, 0.38]);
          put(new THREE.BoxGeometry(27, 0.6, 0.6), (x1 + x2) / 2, top, (z1 + z2) / 2, p.yaw + Math.PI / 2 - Math.PI / 2, 0, [0.35, 0.36, 0.38]);
          put(new THREE.BoxGeometry(9, 3.6, 0.25), (x1 + x2) / 2 + rx * 4, top - 1.6, (z1 + z2) / 2 + rz * 4, p.yaw, 0, [0.14, 0.33, 0.22]);
          put(new THREE.BoxGeometry(9.2, 0.5, 0.6), (x1 + x2) / 2 + rx * 4, top + 0.55, (z1 + z2) / 2 + rz * 4, p.yaw, 0, [0.95, 0.96, 0.98]);
        }
      }
    }
    if (!parts.length) return null;
    const g = new THREE.Group(), mesh = new THREE.Mesh(mergeColored(parts), cabinMat); g.add(mesh);
    for (const L of lights) { const s = Models.glowSprite(0xff2a1a, 6); s.position.set(L[0], L[1], L[2]); g.add(s); }
    return g;
  }
  /* ---------- Fundorte im Meer ---------- */
  function icebergGeo(p) {
    const r = p.r, ht = p.ht, seg = p.kind === 'shelf' ? 14 : 9;
    let geo;
    if (p.kind === 'shelf' || !p.pin) { geo = new THREE.CylinderGeometry(r * 0.94, r, ht * 1.6, seg, 2); geo.translate(0, ht * 0.2, 0); }
    else { geo = new THREE.IcosahedronGeometry(1, 1); geo.scale(r, ht * 1.25, r * 0.8); geo.translate(0, ht * 0.25, 0); }
    geo = geo.toNonIndexed();
    const a = geo.attributes.position.array, cl = [];
    const jit = (x, z, k) => hash2(Math.round(x * 3) + p.seed, Math.round(z * 3), k) - 0.5;
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2], rr = Math.hypot(x, z);
      if (rr > 1) { const f = 1 + jit(x, z, 1) * 0.28; a[i] = x * f; a[i + 2] = z * f; }
      if (y > ht * 0.5) a[i + 1] = y + jit(x, z, 2) * ht * (p.kind === 'shelf' ? 0.05 : 0.35);
      if (p.pin && p.kind === 'berg' && y > ht * 0.6 && jit(x, z, 5) > 0.15) a[i + 1] += ht * 0.7;   // Zacken
    }
    geo.computeVertexNormals();
    const n = geo.attributes.normal.array;
    for (let i = 0; i < a.length; i += 9) {
      const ny = (n[i + 1] + n[i + 4] + n[i + 7]) / 3, my = (a[i + 1] + a[i + 4] + a[i + 7]) / 3;
      let col = ny > 0.55 ? [1, 1, 1] : my < 2 ? [0.4, 0.72, 0.84] : [0.8 + ny * 0.15, 0.9 + ny * 0.08, 0.98];
      for (let k = 0; k < 3; k++) cl.push(col[0], col[1], col[2]);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    return geo;
  }
  function shipHull(L, Wd, Hh, m) {
    const g = new THREE.Group();
    g.add(bx(Wd, Hh, L * 0.8, m, 0, Hh / 2, 0));
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, Wd * 0.5, L * 0.2, 4, 1), m); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, Hh / Wd * 1.4); bow.position.set(0, Hh / 2, -L * 0.5); g.add(bow);
    return g;
  }
  function buildPOI(p) {
    const m = sMats(), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.ang;
    const W = WATER_Y;
    if (p.kind === 'berg' || p.kind === 'shelf') {
      g.add(new THREE.Mesh(icebergGeo(p), m.ice));
      if (p.kind === 'shelf') {
        const top = W + p.ht * 1.0;
        if (p.top === 'station') {
          for (let i = 0; i < 4; i++) { const hut = bx(14, 6, 9, i % 2 ? m.red : m.orange, -60 + i * 26, top + 3, (i % 2) * 18); g.add(hut); g.add(bx(14.5, 0.8, 9.5, m.snow, -60 + i * 26, top + 6.3, (i % 2) * 18)); }
          g.add(bx(0.5, 30, 0.5, m.metal, 50, top + 15, -10)); const dish = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 4, 0, 6.28, 0, 1.1), m.metal); dish.rotation.x = 1.9; dish.position.set(70, top + 5, 10); g.add(dish);
          const w = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 0.3), glowMat); w.position.set(-34, top + 3.5, 4.6); g.add(w); const gl = Models.glowSprite(0xffb46a, 40); gl.position.set(-34, top + 5, 8); g.add(gl);
          const bl = Models.glowSprite(0xff3a2a, 10); bl.position.set(50, top + 30.5, -10); g.add(bl); g.userData.blink = bl;
        } else if (p.top === 'whale') {
          for (let i = 0; i < 16; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(7 - Math.abs(i - 6) * 0.35, 0.5, 4, 10, Math.PI), m.bone); rib.position.set(0, top, -40 + i * 4.5); rib.rotation.y = Math.PI / 2; rib.rotation.z = 0; g.add(rib); }
          g.add(bx(1.2, 1.2, 80, m.bone, 0, top + 0.8, -6)); const sk = bx(9, 5, 14, m.bone, 0, top + 2.5, -52); g.add(sk);
        } else { const w = Models.buildWreck(p.seed); w.position.set(30, top, 20); w.scale.setScalar(1.3); g.add(w); }
      }
    } else if (p.kind === 'wreck' || p.kind === 'frozen' || p.kind === 'sub') {
      const sub = p.kind === 'sub', L = sub ? 90 : 110, hull = sub ? new THREE.Group() : shipHull(L, 18, 14, p.kind === 'frozen' ? m.walls[2] : m.rust);
      if (sub) { const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, L, 10), m.dark); c.rotation.x = Math.PI / 2; c.position.y = 1; hull.add(c); hull.add(bx(4, 9, 12, m.dark, 0, 7, -6), bx(0.4, 6, 0.4, m.metal, 0, 14, -8), bx(4.2, 0.4, 12.2, m.snow, 0, 11.7, -6)); }
      else {
        hull.add(bx(14, 10, 22, m.walls[3], 0, 19, 30), bx(14.2, 0.6, 22.2, m.snow, 0, 24.3, 30));
        for (let k = 0; k < 4; k++) hull.add(bx(0.3, 1.4, 2.2, m.dark, 7.1, 20, 22 + k * 5));
        const mast = bx(0.8, 24, 0.8, m.metal, 0, 26, -20); mast.rotation.z = p.kind === 'wreck' ? 0.5 : 0; hull.add(mast);
        hull.add(bx(17, 0.5, L * 0.78, m.snow, 0, 14.2, 0));
      }
      if (p.kind === 'wreck') { hull.rotation.set(0.12, 0, 0.3); hull.position.y = W - 9; }
      else if (sub) { hull.rotation.set(-0.05, 0, 0.06); hull.position.y = W - 3; }
      else { hull.position.y = W - 6; hull.rotation.z = 0.05; }
      g.add(hull);
      if (p.kind === 'frozen') for (let k = 0; k < 26; k++) { const a = hash2(k, p.seed, 3) * 6.283, r = 40 + hash2(k, p.seed, 4) * (p.r - 60), fl = new THREE.Mesh(new THREE.CylinderGeometry(14 + hash2(k, 1, p.seed) * 30, 16 + hash2(k, 2, p.seed) * 30, 2.4, 5 + (k % 3)), m.snow); fl.position.set(Math.cos(a) * r, W + 0.6, Math.sin(a) * r); fl.rotation.y = a; g.add(fl); }
    } else if (p.kind === 'ghost') {
      const s = new THREE.Group(); s.add(shipHull(70, 14, 9, m.ghost));
      for (const z of [-18, 4, 24]) { s.add(bx(0.6, 34, 0.6, m.ghost, 0, 26, z)); for (const y of [20, 32]) { const sail = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), m.ghost); sail.position.set(0, y, z + 0.5); s.add(sail); } }
      const lan = Models.glowSprite(0x9fe8d8, 30); lan.position.set(0, 14, 32); s.add(lan);
      s.position.y = W - 2; g.add(s); g.userData.ghost = s;
    } else if (p.kind === 'bell') {
      g.add(bx(9, 40, 9, m.walls[1], 0, W + 4, 0)); const sp = new THREE.Mesh(new THREE.ConeGeometry(7, 18, 4), m.roof); sp.rotation.y = Math.PI / 4; sp.position.set(0, W + 33, 0); g.add(sp);
      for (const [x, z] of [[4.6, 0], [-4.6, 0], [0, 4.6], [0, -4.6]]) g.add(bx(x ? 0.3 : 3, 5, x ? 3 : 0.3, m.dark, x, W + 20, z));
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.8, 2.4, 8), new THREE.MeshLambertMaterial({ color: 0x9a7a3a, flatShading: true })); bell.position.set(0, W + 19.5, 0); g.add(bell); g.userData.bell = bell;
      for (let k = 0; k < 5; k++) { const r = bx(8 + k * 2, 1.5, 3, m.walls[(k + 2) % 6], (hash2(k, 1, 7) - 0.5) * 80, W - 0.4, (hash2(k, 2, 7) - 0.5) * 80, hash2(k, 3, 7) * 3); g.add(r); }   // Dachkanten unter der Oberfläche
    } else if (p.kind === 'raft') {
      g.add(bx(6, 0.8, 4, m.wood, 0, W + 0.2, 0));
      for (const [x, z] of [[-2.4, -1.5], [2.4, -1.5], [-2.4, 1.5], [2.4, 1.5]]) { g.add(bx(0.2, 1.4, 0.2, m.wood, x, W + 1.2, z)); const l = Models.glowSprite(0xffc070, 7); l.position.set(x, W + 2.1, z); g.add(l); }
      g.userData.bob = true;
    } else if (p.kind === 'buoy') {
      const b = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 6), m.red); b.position.y = W + 1.6; g.add(b); g.add(bx(0.2, 2.5, 0.2, m.metal, 0, W + 5, 0));
      const l = Models.glowSprite(0x7ae0ff, 9); l.position.y = W + 6.6; g.add(l); g.userData.blink = l; g.userData.bob = true;
    }
    g.userData.tick = (t, px, pz) => {
      if (g.userData.blink) g.userData.blink.visible = ((t + p.seed % 5) % 3) < 0.3;
      if (g.userData.bob) { g.position.y = Math.sin(t * 0.9 + p.seed) * 0.5; g.rotation.z = Math.sin(t * 0.7 + p.seed) * 0.05; }
      if (g.userData.ghost) {   // zieht langsam einen Kreis, verblasst, wenn man ihm zu nahe kommt
        const s = g.userData.ghost, a = t * 0.012 + p.seed; s.position.x = Math.cos(a) * 300; s.position.z = Math.sin(a) * 300; s.rotation.y = -a;
        const wx = g.position.x + s.position.x, wz = g.position.z + s.position.z, d = Math.hypot(px - wx, pz - wz);
        m.ghost.opacity = 0.32 * Math.min(1, Math.max(0, (d - 450) / 900)) * (0.75 + 0.25 * Math.sin(t * 1.7));
        s.visible = m.ghost.opacity > 0.01;
      }
    };
    return bakeStatic(g, [g.userData.ghost, g.userData.bell].filter(Boolean));
  }
  // Was wurde getroffen? (für Kollision und Todesursache)
  function poiHit(x, y, z) {
    for (const p of POI) {
      if (Math.abs(x - p.x) > p.r + 160 || Math.abs(z - p.z) > p.r + 160) continue;
      const dx = x - p.x, dz = z - p.z, c = Math.cos(p.ang), sn = Math.sin(p.ang), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      if (p.kind === 'berg' || p.kind === 'shelf') {
        const top = WATER_Y + (p.kind === 'shelf' || !p.pin ? p.ht * 1.0 : p.ht * 1.4), d = Math.hypot(dx, dz);
        if (y > top + 2) continue;
        const rr = p.kind === 'shelf' || !p.pin ? p.r * 1.05 : p.r * (1 - Math.max(0, y - WATER_Y) / (p.ht * 1.5)) * 1.1;
        if (d < rr) return 'iceberg';
        if (p.kind === 'shelf' && p.top === 'station' && Math.abs(lx + 20) < 60 && Math.abs(lz - 9) < 18 && y < top + 7) return 'iceberg';
      } else if (p.kind === 'wreck' || p.kind === 'frozen') {
        if (Math.abs(lx) < 11 && Math.abs(lz) < 62 && y < WATER_Y + (p.kind === 'wreck' ? 22 : 30)) return 'wreck';
      } else if (p.kind === 'sub') { if (Math.abs(lx) < 6 && Math.abs(lz) < 46 && y < WATER_Y + 14) return 'wreck'; }
      else if (p.kind === 'bell') { if (Math.abs(lx) < 6 && Math.abs(lz) < 6 && y < WATER_Y + 42) return 'bell'; }
    }
    return null;
  }
  function refineryHit(x, y, z) {
    if (!REFINERY.ready || Math.abs(x - REFINERY.x) > 900 || Math.abs(z - REFINERY.z) > 900 || y > REFINERY.h + 130) return false;
    const [lx, lz] = refLocal(x, z), yy = y - REFINERY.h;
    return Models.refineryHit ? Models.refineryHit(lx, yy, lz) : false;
  }
  let FIXED = null;
  function fixedList() {
    if (FIXED) return FIXED;
    FIXED = [];
    SETTLE.forEach((S, i) => FIXED.push({ id: 'set' + i, x: S.x, z: S.z, r: S.kind === 'buried' && !S.survivors ? 4500 : 7500, mk: () => buildSettlement(S) }));
    // Straßen in kurzen Stücken: jedes baut in wenigen Millisekunden, so ruckelt das Nachladen nicht
    ROADS.forEach((Rd, i) => { for (let a = 0, k = 0; a < Rd.pts.length - 1; a += 90, k++) { const pts = Rd.pts.slice(a, Math.min(Rd.pts.length, a + 91)), mid = pts[pts.length >> 1], len = pts.length * 14; FIXED.push({ id: 'road' + i + '_' + k, x: mid[0], z: mid[1], r: 3200 + len / 2, mk: () => buildRoad({ pts, kind: Rd.kind, i0: a }) }); } });
    if (REFINERY.ready) FIXED.push({ id: 'refinery', x: REFINERY.x, z: REFINERY.z, r: 14000, mk: () => { const g = bakeStatic(Models.buildRefinery()); g.position.set(REFINERY.x, REFINERY.h, REFINERY.z); g.rotation.y = REFINERY.ang; return g; } });
    SITES.forEach((S) => FIXED.push({ id: S.id, x: S.x, z: S.z, r: 7000, mk: () => buildSite(S) }));
    if (BUNKER.ready) FIXED.push({ id: 'bunker', x: BUNKER.x, z: BUNKER.z, r: 7000, mk: () => buildBunker() });
    POI.forEach((P, i) => FIXED.push({ id: 'poi' + i, x: P.x, z: P.z, r: P.kind === 'berg' || P.kind === 'shelf' ? 6500 + P.r * 4 : P.kind === 'buoy' || P.kind === 'raft' ? 4000 : 6000, mk: () => buildPOI(P) }));
    return FIXED;
  }
  function updateFixed(px, pz, t) {
    const items = [{ id: 'lh', x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, r: 9000, mk: () => { const g = Models.buildLighthouse(); g.position.set(LIGHTHOUSE.x, LIGHTHOUSE.h - 1, LIGHTHOUSE.z); return g; } }]
      .concat(TOWNS.map((T, i) => ({ id: 'town' + i, x: T.x, z: T.z, r: 6000, mk: () => buildTown(T) })))
      .concat(fixedList());
    let n = 0;
    for (const it of items) {
      const d = Math.hypot(px - it.x, pz - it.z), g = fixedG.get(it.id);
      if (d < it.r && !g) { if (n++ > 0 && fixedG.size > 3) continue; const ng = it.mk(); scene.add(ng); fixedG.set(it.id, ng); }   // unterwegs höchstens eines pro Bild
      else if (d >= it.r + 400 && g) { scene.remove(g); freeGeo(g); fixedG.delete(it.id); }
      else if (g && g.userData.tick) g.userData.tick(t, px, pz);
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
  /* ---------- Siedlungen, Straßen, verschüttete Autobahnen, Raffinerie, Fundorte im Meer ---------- */
  const SETTLE = [], ROADS = [], HWYS = [], REFINERY = { x: 0, z: 0, h: 0, ang: 0, ready: false }, POI = [];
  const NAMES = ['Birchholm', 'Kettle Hollow', 'Lowmarsh', 'Saltmere', 'Tallowby', 'Wickham Rise', 'Quietwater', 'Fenwick', 'Ashby Cross', 'Hearthmoor', 'Elderwick', 'Lantern Row', 'Mossgate', 'Stonebridge', 'Little Harrow', 'Coldbrook', 'Windle', 'Thornby', 'Brindle', 'Candlewood', 'Oakshot', 'Greywater', 'Rookhill', 'Sallowfield', 'Kestrel End', 'Pennick', 'Hollin', 'Dunmere', 'Marrow Lane', 'Pike Hollow', 'Bellwether', 'Snowbury', 'Haverlow', 'Tamsin Green', 'Ivyford', 'Cobble End', 'Wrenfield', 'Old Kiln', 'Hatchet Bay', 'Merrow', 'Ember Hill', 'Ludd', 'Fallowmere', 'Copperbeck', 'Nettlecombe', 'Whistle Down', 'Hobb\'s Rest', 'Underlee', 'Gannet Row', 'Starling Hill', 'Moth Lane', 'Ottery', 'Sorrow\'s Ford', 'Brackenridge', 'Holloway', 'Kindle', 'Mead End', 'Bramblecot', 'Ferrow', 'Lark Rise', 'Tinder Hollow', 'Pallet Green', 'Gorse End', 'Holm', 'Weyford', 'Quill', 'Blackthorn', 'Selby Cross', 'Ruth\'s Landing', 'Mallow', 'Corrie', 'Long Ash', 'Hearne', 'Fennick Bay', 'Dove Cottages', 'Patience', 'Little Ease', 'Wending', 'Sparrowgate', 'Lockley'];
  // Liniensegmente in einem Raster, für Abstandsabfragen (Straßen, Autobahnen)
  const SEG_C = 200, segGrid = new Map();
  function segAdd(ax, az, bx, bz, type, w) {
    const x0 = Math.floor((Math.min(ax, bx) - 40) / SEG_C), x1 = Math.floor((Math.max(ax, bx) + 40) / SEG_C), z0 = Math.floor((Math.min(az, bz) - 40) / SEG_C), z1 = Math.floor((Math.max(az, bz) + 40) / SEG_C);
    const s = [ax, az, bx, bz, type, w];
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100003 + j; let l = segGrid.get(k); if (!l) { l = []; segGrid.set(k, l); } l.push(s); }
  }
  const setGrid = new Map();
  function nearSettle(x, z) {
    if (!setGrid.size) SETTLE.forEach((S) => { const k = Math.floor(S.x / 2000) * 100003 + Math.floor(S.z / 2000); let l = setGrid.get(k); if (!l) { l = []; setGrid.set(k, l); } l.push(S); });
    let bd = 1e9; const ci = Math.floor(x / 2000), cj = Math.floor(z / 2000);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = setGrid.get((ci + i) * 100003 + cj + j); if (l) for (const S of l) bd = Math.min(bd, Math.hypot(S.x - x, S.z - z), Math.hypot(S.dz.x - x, S.dz.z - z) + 100); }
    return bd;
  }
  function segQuery(x, z) {
    const l = segGrid.get(Math.floor(x / SEG_C) * 100003 + Math.floor(z / SEG_C)); if (!l) return null;
    let bd = 1e9, bs = null;
    for (const s of l) { const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = s[0] + dx * t - x, ez = s[1] + dz * t - z, d = ex * ex + ez * ez; if (d < bd) { bd = d; bs = s; } }
    return bs ? { d: Math.sqrt(bd), type: bs[4], w: bs[5] } : null;
  }
  const chaikin = (P, n) => { for (let it = 0; it < n; it++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i], p1 = P[i + 1]; o.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25], [p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]); } o.push(P[P.length - 1]); P = o; } return P; };
  function resample(P, step) {
    const pts = [P[0]]; let carry = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
      let d = step - carry; while (d <= L) { pts.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); d += step; }
      carry = L - (d - step);
    }
    pts.push(P[P.length - 1]); return pts;
  }
  function slopeH(x, z, r) { const h = heightAt(x, z); return Math.max(Math.abs(heightAt(x + r, z) - h), Math.abs(heightAt(x - r, z) - h), Math.abs(heightAt(x, z + r) - h), Math.abs(heightAt(x, z - r) - h)); }
  function siteOK(x, z, minSep) {
    if (coastU(x, z) < 450 || Math.abs(x) > BORDER - 1500 || Math.abs(z) > BORDER - 1500) return null;
    const h = heightAt(x, z); if (h < LAKE + 3 || h > 470) return null;
    const s = slopeH(x, z, 70); if (s > 15) return null;
    if (RIVER.ready && distToRiver(x, z) < 260) return null;
    if (TRACK.ready) { const tq = trackQuery(x, z); if (tq && tq.d < 220) return null; }
    if (Q.ready && Math.hypot(x - Q.x, z - Q.z) < 14000) return null;
    for (const ap of AIRPORTS) if (apDist(ap, x, z) < ap.fo + 350) return null;
    for (const o of SETTLE) if (Math.hypot(o.x - x, o.z - z) < minSep) return null;
    if (REFINERY.ready && Math.hypot(x - REFINERY.x, z - REFINERY.z) < 2600) return null;
    return { h, s };
  }
  function planRefinery() {
    PLATFORM.x = coastX(PLATFORM.z) - 3300;
    const LW = AIRPORTS.find((a) => a.name === 'Lastwell');
    let best = null;
    for (let t = 0; t < 160; t++) {
      const z = LW.z - 4000 + hash2(t, 1, 3131) * 8000, x = coastX(z) + 600 + hash2(t, 2, 3131) * Math.max(600, LW.x - coastX(z) - 600);
      let ok = true; for (const ap of AIRPORTS) if (apDist(ap, x, z) < ap.fo + 500) ok = false; if (!ok) continue;
      if (TRACK.ready) { const tq = trackQuery(x, z); if (tq && tq.d < 450) continue; }
      if (RIVER.ready && distToRiver(x, z) < 500) continue;
      const h = heightAt(x, z); if (h < LAKE + 4 || h > 160) continue;
      const s = slopeH(x, z, 250) + Math.hypot(x - LW.x, z - LW.z) * 0.006 + Math.abs(z - PLATFORM.z) * 0.0008;
      if (!best || s < best.s) best = { x, z, h, s };
    }
    if (!best) best = { x: coastX(LW.z) + 900, z: LW.z, h: 20 };
    REFINERY.x = best.x; REFINERY.z = best.z; REFINERY.h = Math.max(LAKE + 4, best.h);
    REFINERY.ang = Math.atan2(-(PLATFORM.z - best.z), PLATFORM.x - best.x);   // lange Achse zum Meer hin
    REFINERY.ready = true;
  }
  // Raffinerie: lokale Koordinaten (lx zur Plattform hin)
  function refLocal(x, z) { const dx = x - REFINERY.x, dz = z - REFINERY.z, c = Math.cos(REFINERY.ang), sn = Math.sin(REFINERY.ang); return [dx * c - dz * sn, dx * sn + dz * c]; }
  function refShape(h, x, z) {
    const [lx, lz] = refLocal(x, z), e = Math.max(Math.abs(lx) / 360, Math.abs(lz) / 260);
    if (e >= 1.6) return h; return REFINERY.h + (h - REFINERY.h) * sstep(1, 1.6, e);
  }
  function planSettlements() {
    let ni = 0; const rnd = (a, b) => hash2(a, b, 4242);
    const COUNT = { large: 4, medium: 3, small: 2, strip: 1 };
    AIRPORTS.forEach((ap, ai) => {
      if (ap.island) return;
      const n = ap.id === '0,0' ? 4 : COUNT[ap.size] || 2;
      for (let k = 0; k < n; k++) {
        let best = null;
        for (let t = 0; t < 46; t++) {
          const a = rnd(ai * 31 + k, t) * 6.283, r = 2300 + rnd(ai, k * 50 + t) * (ap.ring === 'edge' ? 2600 : 4400);
          const x = ap.x + Math.cos(a) * r, z = ap.z + Math.sin(a) * r, o = siteOK(x, z, 1900);
          if (o && (!best || o.s < best.s)) best = { x, z, h: o.h, s: o.s };
        }
        if (!best) continue;
        const buried = ap.id !== '0,0' && ap.ring !== 'core' && k > 0 && rnd(ai, k + 900) < 0.2;
        const kind = buried ? 'buried' : k === 0 && ap.size !== 'strip' ? 'village' : rnd(ai, k + 77) < 0.5 ? 'village' : 'hamlet';
        SETTLE.push({ name: NAMES[ni++ % NAMES.length], x: best.x, z: best.z, h: best.h, ap, kind, seed: ni * 13 + 5, survivors: !buried || rnd(ai, k + 31) < 0.55 });
      }
    });
    // Abgelegene Orte ohne Flugplatz: nur aus der Luft zu erreichen
    for (let t = 0, made = 0; t < 700 && made < 16; t++) {
      const x = -6000 + rnd(t, 7) * (BORDER + 4000), z = (rnd(t, 9) - 0.5) * 2 * (BORDER - 4000);
      if (Math.hypot(x - HOME.x, z - HOME.z) < 20000) continue;
      const o = siteOK(x, z, 8000); if (!o) continue;
      let near = 1e9; for (const ap of AIRPORTS) near = Math.min(near, Math.hypot(ap.x - x, ap.z - z)); if (near < 8500) continue;
      const kind = made % 3 === 2 ? 'buried' : made % 3 === 1 ? 'camp' : 'hamlet';
      SETTLE.push({ name: NAMES[ni++ % NAMES.length], x, z, h: o.h, ap: null, kind, seed: ni * 13 + 5, survivors: kind !== 'buried' || made % 2 === 0, remote: true });
      made++;
    }
    // Abwurfzone neben jedem Ort: ebene Fläche, mit Feuertonnen markiert
    for (const s of SETTLE) {
      let best = null;
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + s.seed, r = s.kind === 'camp' ? 70 : 190, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, sl = slopeH(x, z, 30); if (!best || sl < best.sl) best = { x, z, sl }; }
      s.dz = { x: best.x, z: best.z, h: heightAt(best.x, best.z) };
    }
  }
  function apEdge(ap, tx, tz) {   // Punkt am Rand des Flugfelds, zur Seite des Ziels, neben der Piste
    const dx = tx - ap.x, dz = tz - ap.z, l = Math.hypot(dx, dz) || 1;
    for (let r = (ap.wid || 40) * 0.5 + 60; r < ap.fi + 400; r += 30) { const x = ap.x + dx / l * r, z = ap.z + dz / l * r; if (apDist(ap, x, z) > (ap.wid || 40) * 0.5 + 70) return [x, z]; }
    return [ap.x + dx / l * ap.fi, ap.z + dz / l * ap.fi];
  }
  function addRoad(a, b, kind) {
    const P = resample(chaikin(routeAStar(a, b, 'road'), 3), 14);
    if (P.length < 2) return;
    const r = { pts: P, kind, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, len: P.length * 14 };
    ROADS.push(r);
    for (let i = 0; i < P.length - 1; i++) segAdd(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 'road', 5);
  }
  // Stillhaven: geordnetes Netz. Zufahrt vom Tor gerade zum Knoten, von dort je eine Straße in jedes Dorf; an der Nordstraße ein Waldstück
  const SH = { ready: false, hub: [-250, 980], gate: [-250, 282], legs: [], groves: [] };
  function shW(lx, lz) { const ap = HOME, c = Math.cos(ap.ang), sn = Math.sin(ap.ang); return [ap.x + lx * c + lz * sn, ap.z - lx * sn + lz * c]; }
  function shL(x, z) { const ap = HOME, c = Math.cos(ap.ang), sn = Math.sin(ap.ang), dx = x - ap.x, dz = z - ap.z; return [dx * c - dz * sn, dx * sn + dz * c]; }
  function addRoadPts(P, kind) { const r = { pts: P, kind, x: (P[0][0] + P[P.length - 1][0]) / 2, z: (P[0][1] + P[P.length - 1][1]) / 2, len: P.length * 14 }; ROADS.push(r); for (let i = 0; i < P.length - 1; i++) segAdd(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 'road', 5); return r; }
  function planHomeRoads() {
    const mine = SETTLE.filter((s) => s.ap === HOME && s.kind !== 'buried'); if (!mine.length) return;
    const line = (pts) => resample(pts.map((q) => shW(q[0], q[1])), 14);
    // Landseite: Straße am Zaun entlang, Zufahrt zum Knoten
    addRoadPts(line([[-412, 300], [-188, 300]]), 'sh');   // nur Parkplatz bis Terminal, kein Ende im Nichts
    addRoadPts(line([[-250, 300], SH.hub]), 'sh');
    const H = SH.hub;
    for (const s of mine) {
      const [tx, tz] = shL(s.x, s.z), ang = Math.atan2(tx - H[0], tz - H[1]);
      // Abzweig in eine der drei Richtungen: Norden gerade weiter, Westen und Osten entlang der Querstraße
      const dir = Math.abs(ang) < 0.75 ? 'n' : ang < 0 ? 'w' : 'e';
      const legEnd = dir === 'n' ? [H[0], H[1] + 420] : dir === 'w' ? [H[0] - 650, H[1]] : [H[0] + 700, H[1]];
      if (!SH.legs.some((l) => l.dir === dir)) { SH.legs.push({ dir, a: H, b: legEnd }); addRoadPts(line([H, legEnd]), 'sh'); }
      const st = shW(legEnd[0], legEnd[1]);
      const P = resample(chaikin(deloop(routeAStar(st, [s.x, s.z], 'road')), 3), 14); if (P.length < 2) continue;
      const r = addRoadPts(P, 'sh'); r.to = s.name; s.road = true; s.shDir = dir;
      if (dir === 'n' && !SH.groves.length) for (const q of P) { const d = Math.hypot(q[0] - HOME.x, q[1] - HOME.z); if (d > 1250 && d < 2250) SH.groves.push({ x: q[0], z: q[1], r: 300 }); }
    }
    if (!SH.groves.length) { const [x, z] = shW(H[0], H[1] + 700); SH.groves.push({ x, z, r: 380 }); }
    SH.groves = SH.groves.filter((_, i) => i % 3 === 0); SH.ready = true;
  }
  // Haarnadeln und Stichschleifen abschneiden: wo der Weg nach langem Umweg fast an dieselbe Stelle zurückkommt, direkt verbinden
  function deloop(P) { const A = P.slice(); for (let i = 0; i < A.length - 2; i++) { let arc = 0, cut = -1;
      for (let j = i + 1; j < Math.min(A.length, i + 160); j++) { arc += Math.hypot(A[j][0] - A[j - 1][0], A[j][1] - A[j - 1][1]); const d = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]); if (arc > 160 && d < Math.max(50, arc * 0.25)) cut = j; }
      if (cut > i + 1) A.splice(i + 1, cut - i - 1); }
    return A; }
  function groveK(x, z) { if (!SH.ready) return 0; let k = 0; for (const g of SH.groves) { const d = Math.hypot(x - g.x, z - g.z); if (d < g.r) k = Math.max(k, 1 - sstep(g.r * 0.45, g.r, d * (0.9 + 0.2 * vnoise(x * 0.01, z * 0.01)))); } return k; }
  function groveHit(x0, z0) { if (!SH.ready) return false; for (const g of SH.groves) if (Math.abs(g.x - x0 - CHUNK / 2) < CHUNK / 2 + g.r && Math.abs(g.z - z0 - CHUNK / 2) < CHUNK / 2 + g.r) return true; return false; }
  function planRoads() {
    planHomeRoads();
    for (const s of SETTLE) {
      if (!s.ap || s.kind === 'buried' || s.ap === HOME) continue;
      if (Math.hypot(s.x - s.ap.x, s.z - s.ap.z) < 7200) { addRoad([s.x, s.z], apEdge(s.ap, s.x, s.z), 'ap'); s.road = true; }
    }
    for (let i = 0; i < SETTLE.length; i++) for (let j = i + 1; j < SETTLE.length; j++) {
      const a = SETTLE[i], b = SETTLE[j]; if (a.kind === 'buried' || b.kind === 'buried' || a.remote || b.remote) continue;
      if (a.ap === HOME && b.ap === HOME) continue;   // die Dörfer um Stillhaven hängen am Knoten
      if (Math.hypot(a.x - b.x, a.z - b.z) < 4300) { addRoad([a.x, a.z], [b.x, b.z], 'link'); a.road = b.road = true; }
    }
    if (REFINERY.ready) { const [x, z] = (() => { const c = Math.cos(REFINERY.ang), sn = Math.sin(REFINERY.ang); return [REFINERY.x - 420 * c, REFINERY.z + 420 * sn]; })(); addRoad([x, z], apEdge(AIRPORTS.find((a) => a.name === 'Lastwell'), x, z), 'ref'); }
  }
  function planHighways() {
    const A = (n) => AIRPORTS.find((a) => a.name === n);
    const GM = A('Greymoor International'), ER = A('Emptyridge'), RM = A('Ravenmere'), SM = A('Snowmere');
    const routes = [
      { name: 'ROUTE 9', wp: [[coastX(HOME.z - 11000) + 900, HOME.z - 11000], [GM.x + 3800, GM.z + 3200], [ER.x - 4000, ER.z + 5200], [BORDER - 2500, ER.z + 9000]] },
      { name: 'ROUTE 4', wp: [[HOME.x + 5200, HOME.z + 1500], [RM.x + 4200, RM.z - 2500], [SM.x + 5200, SM.z - 4800], [SM.x + 9000, BORDER - 2500]] }
    ];
    for (const r of routes) {
      let raw = [];
      for (let i = 0; i < r.wp.length - 1; i++) { const seg = routeAStar(r.wp[i], r.wp[i + 1], 'hwy'); if (i) seg.shift(); raw = raw.concat(seg); }
      const P = resample(chaikin(raw, 4), 40), pts = [];
      for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; pts.push({ x: P[i][0], z: P[i][1], yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) }); }
      const H = { name: r.name, pts, buckets: new Map() };
      pts.forEach((p, i) => { const k = Math.floor(p.x / CHUNK) + ',' + Math.floor(p.z / CHUNK); let l = H.buckets.get(k); if (!l) { l = []; H.buckets.set(k, l); } l.push(i); });
      for (let i = 0; i < pts.length - 1; i++) segAdd(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, 'hwy', 9);
      H.mapPts = pts.filter((_, i) => i % 12 === 0).map((p) => [p.x, p.z]);
      HWYS.push(H);
    }
  }
  // Fundorte im Meer: Eisberge, Wracks, Geisterschiffe, ein versunkener Kirchturm …
  function planPOI() {
    const rnd = (a, b) => hash2(a, b, 9191);
    const seaOK = (x, z, r) => x - coastX(z) < -1600 - r && Math.abs(x) < BORDER - 2500 && Math.abs(z) < BORDER - 2500 && islandH(x, z) < -8 &&
      Math.hypot(x - ISL[0].x, z - ISL[0].z) > ISL[0].r + 1500 + r && Math.hypot(x - ISL[1].x, z - ISL[1].z) > 1500 + r && Math.hypot(x - MEGA.x, z - MEGA.z) > 11500 + r &&
      Math.hypot(x - PLATFORM.x, z - PLATFORM.z) > 3000 + r && POI.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + r + 2200);
    const add = (kind, n, rMin, rMax, names, extra) => {
      for (let t = 0, k = 0; t < 900 && k < n; t++) {
        const sd = kind.charCodeAt(0) * 17 + kind.length;
        const x = -BORDER + 2500 + rnd(t, sd) * (BORDER * 1.1), z = (rnd(t, sd + 1) - 0.5) * 2 * (BORDER - 2500), r = rMin + rnd(t, sd + 2) * (rMax - rMin);
        if (!seaOK(x, z, r)) continue;
        const p = { kind, x, z, r, ang: rnd(t, sd + 3) * 6.283, seed: t * 7 + sd, name: names ? names[k % names.length] : null, id: kind + k };
        if (extra) extra(p, k); POI.push(p); k++;
      }
    };
    add('shelf', 3, 420, 640, ['Halden Shelf', 'The Long Table', 'Cradle Ice'], (p, k) => { p.ht = 26 + k * 4; p.top = ['station', 'whale', 'plane'][k]; });
    add('bell', 1, 30, 30, ['Old Ennis']);
    add('ghost', 2, 60, 60, ['The Pale Procession', 'A ship with no name']);
    add('frozen', 2, 380, 420, ['Vessel 41', 'Agnetha'], (p) => { p.ht = 4; });
    add('sub', 1, 70, 70, ['Boat without a flag']);
    add('wreck', 7, 70, 120, ['MS Margarethe', 'Northern Pride', 'Kittiwake', 'Saint Brendan', 'Halvard Moe', 'Oriel', 'Cold Harbour IX']);
    add('berg', 70, 60, 320, null, (p, k) => { p.ht = 22 + rnd(k, 77) * 80 * Math.min(1, p.r / 160); p.pin = rnd(k, 78) < 0.45; });
    add('raft', 3, 12, 12, ['Lantern raft']);
    add('buoy', 10, 6, 6, null);
  }
  /* ---------- Abgelegene Orte: weit weg von allem. Manche mit Schneepiste, manche nur für Hubschrauber und Luftschiff ---------- */
  const SITES = [], SITE_L = 900, SITE_W = 36;
  const SITE_DEF = [
    { kind: 'station', name: 'Kestrel Ridge', strip: true, ext: [-490, 490, -50, 340], apron: [230, 410, 18, 104] },
    { kind: 'array', name: 'The Listening Field', strip: true, ext: [-490, 490, -50, 640] },
    { kind: 'chapel', name: 'Saint Aud', strip: true, ext: [-490, 490, -50, 330] },
    { kind: 'boneyard', name: 'The Boneyard', strip: true, ext: [-580, 580, -50, 580] },
    { kind: 'stones', name: 'The Ring', strip: false, ext: [-170, 170, 40, 340], land: [0, 90] },
    { kind: 'fair', name: 'Halloway Fair', strip: false, ext: [-210, 210, 50, 340], land: [0, 80] },
    { kind: 'radar', name: 'Pale Choir', strip: true, ext: [-730, 730, -50, 490] }
  ];
  function siteLocal(S, x, z) { const dx = x - S.x, dz = z - S.z, c = Math.cos(S.ang), sn = Math.sin(S.ang); return [dx * c - dz * sn, dx * sn + dz * c]; }
  function siteWorld(S, lx, lz) { const c = Math.cos(S.ang), sn = Math.sin(S.ang); return [S.x + lx * c + lz * sn, S.z - lx * sn + lz * c]; }
  function siteRectD(S, x, z) { const [lx, lz] = siteLocal(S, x, z), e = S.ext, ex = Math.max(0, e[0] - lx, lx - e[1]), ez = Math.max(0, e[2] - lz, lz - e[3]); return Math.hypot(ex, ez); }
  function siteClear(x, z) { let d = 1e9; for (const S of SITES) if (Math.abs(x - S.x) < 1300 && Math.abs(z - S.z) < 1300) d = Math.min(d, siteRectD(S, x, z)); return d; }
  function siteShape(h, x, z) {
    for (const S of SITES) {
      if (Math.abs(x - S.x) > 1300 || Math.abs(z - S.z) > 1300) continue;
      const d = siteRectD(S, x, z); if (d < 260) h += (S.h - h) * (1 - sstep(0, 260, d));
    }
    return h;
  }
  function siteNear(x, z, r) { let b = null, bd = r; for (const S of SITES) { const d = Math.hypot(S.x - x, S.z - z); if (d < bd) { bd = d; b = S; } } return b; }
  // Piste oder Vorfeld: dort dürfen Flächenflugzeuge aufsetzen und rollen
  function siteStrip(x, z) {
    for (const S of SITES) {
      if (!S.strip || Math.abs(x - S.x) > 700 || Math.abs(z - S.z) > 700) continue;
      const [lx, lz] = siteLocal(S, x, z);
      if (Math.abs(lx) < SITE_L / 2 && Math.abs(lz) < SITE_W / 2 + 14) return S;
      const a = S.apron; if (a && lx > a[0] && lx < a[1] && lz > a[2] - 2 && lz < a[3]) return S;
    }
    return null;
  }
  // Raum, in dem man steht (für Licht und Schnee)
  function siteRoom(S, x, z) { if (!S.rooms) return null; const [lx, lz] = siteLocal(S, x, z); for (const R of S.rooms) if (lx > R.x0 && lx < R.x1 && lz > R.z0 && lz < R.z1) { const [wx, wz] = siteWorld(S, R.lx, R.lz); return { R, x: wx, y: S.h + R.ly, z: wz }; } return null; }
  // Bauteile als Liste: daraus entstehen Modell und Kollision.
  // b: w,h,d, mat, x,y,z, ry, solid, rz, rx, nurKollision   c: rt,rb,h,seg, mat, x,y,z, solid, rx, rz, ry   k: r,h,seg, mat, x,y,z, ry, rx
  // s: r, sx,sy,sz, mat, x,y,z, ry (Schneewehe)   g: col,size, x,y,z, tag   f: w,h, x,y,z, ry, tag, tiefe
  function siteLayout(S) {
    const P = [], r = (k) => hash2(k, S.id.length * 7 + S.kind.length, 6161); S.rooms = [];
    const B = (w, h, d, m, x, y, z, ry, so, rz, rx) => P.push(['b', w, h, d, m, x, y, z, ry || 0, so !== false, rz || 0, rx || 0]);
    const COL = (w, h, d, x, y, z) => P.push(['b', w, h, d, 'dark', x, y, z, 0, true, 0, 0, true]);
    const Cy = (rt, rb, h, sg, m, x, y, z, so, rx, rz, ry) => P.push(['c', rt, rb, h, sg, m, x, y, z, so !== false, rx || 0, rz || 0, ry || 0]);
    const K = (rr, h, sg, m, x, y, z, ry, rx) => P.push(['k', rr, h, sg, m, x, y, z, ry || 0, rx || 0]);
    const G = (col, sz, x, y, z, tag) => P.push(['g', col, sz, x, y, z, tag || '']);
    const F = (w, h, x, y, z, ry, tag, dp) => P.push(['f', w, h, x, y, z, ry || 0, tag || '', dp || 0.15]);
    const DR = (x, z, len, ry, ht, wd) => P.push(['s', 1, len / 2, ht || 0.9, wd || 1.8, 'snow', x, 0, z, ry || 0]);
    const ICE = (x0, x1, y, z, alongZ) => { const n = Math.max(2, Math.floor(Math.abs(x1 - x0) / 0.7)); for (let i = 0; i <= n; i++) { if (r(i * 3 + x0 * 7 + z) < 0.35) continue; const t = x0 + (x1 - x0) * i / n, l = 0.4 + r(i + y * 5 + t) * 0.9; if (alongZ) K(0.09, l, 4, 'ice2', z, y - l / 2, t, 0, Math.PI); else K(0.09, l, 4, 'ice2', t, y - l / 2, z, 0, Math.PI); } };
    // Raum mit Tür vorne (-z), Fenstern, Boden, Decke, Schneedach
    const room = (x, z, w, d, h, wm, o) => {
      o = o || {}; const dz0 = z - d / 2, dx = x + (o.door || 0), fl = o.floor || 'wood';
      B(w, h, 0.3, wm, x, h / 2, z + d / 2); B(0.3, h, d, wm, x - w / 2, h / 2, z); B(0.3, h, d, wm, x + w / 2, h / 2, z);
      const lw = dx - 0.8 - (x - w / 2), rw = x + w / 2 - (dx + 0.8);
      if (lw > 0.05) B(lw, h, 0.3, wm, x - w / 2 + lw / 2, h / 2, dz0); if (rw > 0.05) B(rw, h, 0.3, wm, dx + 0.8 + rw / 2, h / 2, dz0);
      B(1.6, h - 2.3, 0.3, wm, dx, 2.3 + (h - 2.3) / 2, dz0, 0, false);
      B(0.08, 2.2, 1.4, 'wood', dx - 0.85, 1.1, dz0 - 0.7, 0, false);   // offene Tür
      B(w - 0.3, 0.08, d - 0.3, fl, x, 0.04, z, 0, false); B(w, 0.2, d, o.ceil || 'wood', x, h, z, 0, false);
      if (!o.noRoof) { B(w + 0.9, 0.9, d + 0.9, 'snow', x, h + 0.55, z, 0, false); ICE(x - w / 2 - 0.4, x + w / 2 + 0.4, h + 0.1, dz0 - 0.45); ICE(x - w / 2 - 0.4, x + w / 2 + 0.4, h + 0.1, z + d / 2 + 0.45); }
      for (const wx of o.winF || []) F(1.4, 1.0, x + wx, 1.7, dz0, 0, o.wtag, 0.36);
      for (const wz of o.winS || []) { F(1.2, 1.0, x - w / 2, 1.7, z + wz, Math.PI / 2, o.wtag, 0.36); F(1.2, 1.0, x + w / 2, 1.7, z + wz, Math.PI / 2, o.wtag, 0.36); }
      DR(x - w / 2 - 1.4, z + 1, d * 0.8, Math.PI / 2, 1.1, 1.6); DR(x + 2, z + d / 2 + 1.3, w * 0.8, 0, 1.2, 1.5);
      S.rooms.push({ x0: x - w / 2, x1: x + w / 2, z0: dz0, z1: z + d / 2, lx: x, ly: h - 0.7, lz: z, col: o.col || 0xffc890, k: o.k || 1 });
    };
    // Piste: Randmarken, Lichter, Schwellen, Windsack, geräumte Schneewälle
    if (S.strip) {
      for (let i = -7; i <= 7; i++) for (const s of [-1, 1]) { B(0.4, 1.2, 0.4, i % 2 ? 'orange' : 'dark', i * 60, 0.6, s * (SITE_W / 2 + 2), 0, false); if (i % 2 === 0) G(0xffd890, 5, i * 60, 1.5, s * (SITE_W / 2 + 2), 'strip'); }
      for (const e of [-1, 1]) for (let k = -3; k <= 3; k++) B(1.2, 0.25, 3, 'dark', e * (SITE_L / 2 - 6), 0.15, k * 4.5, 0, false);
      B(0.3, 7, 0.3, 'metal', SITE_L / 2 - 60, 3.5, -SITE_W / 2 - 12, 0, false); K(0.9, 4, 6, 'orange', SITE_L / 2 - 58, 6.6, -SITE_W / 2 - 12, 0, Math.PI / 2);
      for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) DR(i * 70 + (r(i + s * 50) - 0.5) * 20, s * (SITE_W / 2 + 9 + r(i + 9 * s) * 3), 50 + r(i + s) * 20, (r(i + 3 * s) - 0.5) * 0.15, 1.3, 2.4);
    }
    if (S.kind === 'station') {
      // Vorfeld zum Parken
      const A = S.apron, ax = (A[0] + A[1]) / 2, az = (A[2] + A[3]) / 2;
      P.push(['b', A[1] - A[0], 0.08, A[3] - A[2], 'strip', ax, 0.04, az, 0, false]);
      for (let k = 0; k < 4; k++) { const px = A[0] + 25 + k * 42; B(0.5, 0.05, 30, 'yellow', px, 0.1, az + 6, 0, false); B(14, 0.05, 0.5, 'yellow', px, 0.1, az + 21, 0, false); for (const s of [-1, 1]) Cy(0.25, 0.25, 0.3, 6, 'dark', px + s * 9, 0.15, az + 6, false); B(0.5, 0.35, 0.3, 'orange', px - 1.2, 0.18, az - 4, 0, false); }
      for (const px of [A[0] + 4, A[1] - 4]) { B(0.4, 12, 0.4, 'metal', px, 6, A[3] - 3); B(2.2, 0.5, 0.8, 'dark', px, 12, A[3] - 3, 0, false); G(0xfff0d0, 26, px, 11.6, A[3] - 4, 'apron'); }
      B(5.5, 2.6, 2.6, 'red', A[1] - 22, 1.3, A[3] - 9); Cy(1.3, 1.3, 6, 10, 'white', A[1] - 15, 2.2, A[3] - 9, true, 0, Math.PI / 2); for (const wx of [-24, -20, -16, -13]) Cy(0.6, 0.6, 0.5, 8, 'dark', A[1] + wx + 2, 0.6, A[3] - 7.6, false, Math.PI / 2);
      B(3, 1.6, 0.1, 'white', A[0] + 6, 1.8, A[2] + 6, 0, false); P.push(['sign', A[0] + 6, 1.8, A[2] + 5.94, 'PARKING', 3, 0.8]);
      for (let k = 0; k < 6; k++) DR(A[0] + 10 + k * 30, A[3] + 4, 26, 0, 1.4, 2.2);
      // Pfad vom Vorfeld zum Tor
      for (let k = 0; k < 16; k++) P.push(['b', 2.4, 0.05, 14, 'rut', 230 - k * 14, 0.06, 104 + k * 0.2, Math.PI / 2 + 0.02, false]);
      // Zaun um das Gelände, Tor vorne
      const fx0 = -70, fx1 = 70, fz0 = 100, fz1 = 215;
      const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 4), ry = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; B(0.18, 1.7, 0.18, 'wood', x, 0.85, z, 0, false); B(0.26, 0.12, 0.26, 'snow', x, 1.75, z, 0, false); } const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; B(L, 0.08, 0.08, 'metal', mx, 1.45, mz, ry); B(L, 0.08, 0.08, 'metal', mx, 0.9, mz, ry); B(L, 0.08, 0.08, 'metal', mx, 0.45, mz, ry, false); DR(mx, mz + 1.2, L * 0.9, ry, 0.7, 1.2); };
      fence(fx0, fz0, -4, fz0); fence(4, fz0, fx1, fz0); fence(fx0, fz1, fx1, fz1); fence(fx0, fz0, fx0, fz1); fence(fx1, fz0, fx1, fz1);
      B(0.3, 2.4, 0.3, 'wood', -4, 1.2, fz0); B(0.3, 2.4, 0.3, 'wood', 4, 1.2, fz0); B(8.3, 0.3, 0.3, 'wood', 0, 2.4, fz0, 0, false); P.push(['sign', 0, 3.1, fz0 - 0.2, 'KESTREL RIDGE · MET STATION 7', 6, 0.9]);
      G(0xffc070, 10, -4, 2.8, fz0 - 0.4); G(0xffc070, 10, 4, 2.8, fz0 - 0.4);
      // Haupthaus, begehbar
      room(-25, 160, 16, 10, 3.4, 'w2', { door: 3, winF: [-5, 6], winS: [-2, 2], wtag: 'win' });
      const hx = -25, hz = 160;
      B(1.9, 0.5, 4.4, 'wood', hx - 7, 0.45, hz + 2.4); B(1.9, 0.5, 4.4, 'wood', hx - 7, 1.7, hz + 2.4, 0, false); B(1.7, 0.18, 4.2, 'red', hx - 7, 0.78, hz + 2.4, 0, false); B(1.7, 0.18, 4.2, 'tent2', hx - 7, 2.0, hz + 2.4, 0, false); B(0.1, 2.6, 0.1, 'wood', hx - 6.05, 1.3, hz + 0.25, 0, false);
      Cy(0.55, 0.65, 1.1, 8, 'dark', hx + 6.4, 0.55, hz + 3.6); B(0.18, 2.4, 0.18, 'dark', hx + 6.4, 2.3, hz + 3.6, 0, false); G(0xff8a3a, 4, hx + 6.4, 0.6, hz + 3.05); B(1.2, 0.6, 0.5, 'wood', hx + 6.6, 0.3, hz + 2, 0, false);
      B(2.2, 0.8, 1.2, 'wood', hx, 0.4, hz + 1); B(0.15, 0.04, 0.2, 'red', hx - 0.2, 0.83, hz + 1, 0, false); B(0.3, 0.05, 0.22, 'white', hx + 0.3, 0.83, hz + 0.9, 0.3, false); G(0xffd090, 3, hx + 0.8, 1.0, hz + 1.2);
      for (const s of [-1, 1]) B(0.5, 0.5, 0.5, 'wood', hx + s * 1.5, 0.25, hz + 1, 0, false);
      B(0.7, 0.8, 3.4, 'wood', hx - 7.5, 0.4, hz - 2.6); B(0.5, 0.45, 1.2, 'dark', hx - 7.55, 1.05, hz - 2.6, 0, false); F(0.04, 0.2, hx - 7.28, 1.1, hz - 2.9, Math.PI / 2, 'scr'); F(0.04, 0.2, hx - 7.28, 1.1, hz - 2.3, Math.PI / 2, 'scr'); B(0.04, 0.5, 0.02, 'metal', hx - 7.6, 1.5, hz - 2.2, 0, false);
      B(3.6, 0.9, 0.6, 'w4', hx + 4.5, 0.45, hz - 4.3); B(3.6, 0.06, 0.62, 'metal', hx + 4.5, 0.92, hz - 4.3, 0, false); Cy(0.18, 0.15, 0.3, 8, 'metal', hx + 3.5, 1.1, hz - 4.3, false);
      for (let k = 0; k < 3; k++) B(3, 0.06, 0.4, 'wood', hx + 4.5, 1.6 + k * 0.5, hz + 4.6, 0, false); for (let k = 0; k < 8; k++) B(0.25, 0.32, 0.3, k % 2 ? 'red' : 'orange', hx + 3.3 + k * 0.33, 1.8 + (k % 3) * 0.5, hz + 4.55, 0, false);
      Cy(0.3, 0.3, 0.06, 12, 'brass', hx - 2, 2.1, hz + 4.8, false, Math.PI / 2); B(0.6, 0.85, 0.05, 'white', hx + 1, 2, hz + 4.82, 0, false); B(2.4, 0.04, 1.6, 'red', hx, 0.09, hz + 1, 0, false);
      // Generatorschuppen, Mast, Messgeräte
      room(25, 170, 8, 6, 3, 'orange', { door: -1.5, winS: [0], wtag: 'win' }); Cy(0.6, 0.6, 1.4, 8, 'metal', 26.5, 0.7, 171.5); B(1.4, 1, 1, 'dark', 27.5, 0.5, 169.8); G(0xffe0a0, 3, 26.5, 1.6, 171.5);
      B(0.8, 36, 0.8, 'metal', 40, 18, 128); for (let y = 6; y < 36; y += 6) { B(4.4, 0.3, 0.3, 'metal', 40, y, 128, 0, false); B(4.6, 0.25, 0.5, 'snow', 40, y + 0.25, 128, 0, false); } G(0xff3a2a, 10, 40, 36.6, 128, 'blink');
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) B(0.08, 38, 0.08, 'dark', 40 + a * 9, 17, 128 + b * 9, 0, false, a * 0.25, -b * 0.25);
      B(0.3, 9, 0.3, 'metal', 0, 4.5, 126); B(0.5, 0.4, 0.5, 'snow', 0, 9.1, 126, 0, false);
      B(1.4, 1.2, 1.4, 'white', 12, 1.9, 124, 0.3); B(1.7, 0.3, 1.7, 'snow', 12, 2.6, 124, 0.3, false); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) B(0.12, 1.4, 0.12, 'wood', 12 + a * 0.6, 0.7, 124 + b * 0.6, 0, false);
      for (let k = 0; k < 9; k++) { Cy(0.6, 0.6, 1.3, 7, k % 3 ? 'rust' : 'orange', -55 + (k % 3) * 1.4, 0.65, 196 + Math.floor(k / 3) * 1.4, false); Cy(0.62, 0.62, 0.15, 7, 'snow', -55 + (k % 3) * 1.4, 1.35, 196 + Math.floor(k / 3) * 1.4, false); }
      Cy(2.2, 2.2, 9, 10, 'metal', 50, 2.4, 195, true, 0, Math.PI / 2); B(9, 0.5, 4.6, 'snow', 50, 4.7, 195, 0, false); B(1, 1.2, 4, 'dark', 47, 0.6, 195, 0, false); B(1, 1.2, 4, 'dark', 53, 0.6, 195, 0, false);
      B(2.5, 1.6, 4.2, 'red', 12, 0.8, 196, 0.4); B(2.2, 0.9, 2, 'red', 12.3, 2, 195.2, 0.4); F(2, 0.6, 12.3, 2.1, 194.15, 0.4); B(5.4, 0.3, 1, 'dark', 12, 0.2, 196, 0.4, false); B(2.7, 0.3, 4.4, 'snow', 12, 1.7, 196.6, 0.4, false);
      for (let k = 0; k < 10; k++) DR(-65 + k * 14 + r(k) * 6, 120 + r(k + 5) * 80, 8 + r(k + 7) * 10, r(k + 9) * 3, 0.8 + r(k + 11) * 0.6, 2 + r(k + 13) * 2);
      G(0xffc070, 7, -21.9, 2.6, 154.6); G(0xffc070, 7, 22.5, 2.4, 166.7);
    } else if (S.kind === 'array') {
      room(0, 100, 22, 12, 4, 'conc', { door: 0, winF: [-7, 7], wtag: 'blue', ceil: 'conc', floor: 'metal', col: 0xa8c8ff, k: 0.9 });
      for (let k = 0; k < 6; k++) { const x = -9 + k * 3.6; B(3, 1.0, 0.9, 'dark', x, 0.5, 105.4); B(3, 1.4, 0.3, 'dark', x, 1.7, 105.8); F(1.0, 0.7, x - 0.6, 1.8, 105.6, 0, 'scr'); F(0.8, 0.5, x + 0.8, 1.7, 105.6, 0, k % 2 ? 'scr' : ''); G(k % 3 ? 0x7aff9a : 0xff5a3a, 0.8, x + 1.1, 1.05, 105.0); }
      for (const s of [-1, 1]) { B(0.8, 2.2, 1.4, 'dark', s * 10.2, 1.1, 101); P.push(['reel', s * 9.75, 1.6, 100.7]); P.push(['reel', s * 9.75, 1.6, 101.3]); }
      B(2.6, 0.75, 1.2, 'metal', 0, 0.38, 102); B(0.4, 0.15, 0.3, 'dark', 0.3, 0.82, 102, 0, false); for (const s of [-1, 1]) B(0.5, 0.5, 0.5, 'dark', s * 2.2, 0.25, 101.4, 0, false);
      B(1.9, 0.45, 0.9, 'tent2', -9.5, 0.3, 96.5); Cy(0.12, 0.1, 0.25, 8, 'white', 1.0, 0.9, 101.8, false);
      B(4, 2.4, 0.06, 'white', 0, 2.2, 105.95, 0, false); P.push(['sign', 0, 2.2, 105.9, 'IT IS ONLY THE SKY', 3.8, 0.7]);
      B(0.6, 26, 0.6, 'metal', 30, 13, 92); G(0xff3a2a, 9, 30, 26.6, 92, 'blink');
      const dish = (x, z, R, ped, i) => { Cy(R * 0.1, R * 0.16, ped, 10, 'conc', x, ped / 2, z); B(R * 0.5, 1.2, R * 0.5, 'conc', x, 0.6, z); B(R * 0.56, 0.5, R * 0.56, 'snow', x, 1.4, z, 0, false); P.push(['dish', x, ped, z, R, i]); DR(x - R * 0.3, z + R * 0.3, R * 0.6, 0.6, 1.4, 3); G(0xff3a2a, Math.max(6, R * 0.25), x, ped + R * 1.05, z, 'blink'); };
      dish(-220, 250, 34, 28, 0); dish(220, 250, 34, 28, 1); dish(-220, 540, 34, 28, 2); dish(220, 540, 34, 28, 3); dish(0, 410, 80, 52, 4);
      for (const [x, z] of [[-220, 250], [220, 250], [-220, 540], [220, 540], [0, 410]]) B(0.5, 0.15, Math.hypot(x, z - 106), 'dark', x / 2, 0.08, (z + 106) / 2, Math.atan2(x, z - 106), false);
      for (let k = 0; k < 14; k++) DR(-300 + r(k) * 600, 140 + r(k + 3) * 460, 20 + r(k + 5) * 30, r(k + 7) * 3, 1 + r(k + 9), 3 + r(k + 11) * 3);
    } else if (S.kind === 'chapel') {
      const cz = 190;
      room(0, cz, 10, 18, 5.5, 'w0', { door: 0, noRoof: true, winS: [-5, 0, 5], wtag: 'candle', col: 0xffb060, k: 1.1 });
      B(7.6, 0.6, 19.6, 'snow', -2.8, 7.6, cz, 0, false, 0.66); B(7.6, 0.6, 19.6, 'snow', 2.8, 7.6, cz, 0, false, -0.66);
      for (const zz of [cz - 9, cz + 9]) for (let k = 0; k < 5; k++) B(10 - k * 2, 0.5, 0.3, 'w0', 0, 5.75 + k * 0.5, zz, 0, false);
      ICE(cz - 9.5, cz + 9.5, 5.4, -5.2, true); ICE(cz - 9.5, cz + 9.5, 5.4, 5.2, true);
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) B(0.5, 4, 0.5, 'w0', a * 1.9, 10, cz - 7 + b * 1.9, 0, false);
      B(4.6, 1.5, 4.6, 'w0', 0, 8.3, cz - 7, 0, false); B(4.6, 0.4, 4.6, 'w5', 0, 12.2, cz - 7, 0, false); K(3.6, 9, 4, 'roof', 0, 16.8, cz - 7, Math.PI / 4); B(0.25, 2.4, 0.25, 'dark', 0, 22.3, cz - 7, 0, false); B(1.4, 0.25, 0.25, 'dark', 0, 22.7, cz - 7, 0, false);
      P.push(['bell', 0, 10.6, cz - 7]); B(0.05, 4.6, 0.05, 'wood', -1.6, 3.2, cz - 7.6, 0, false); B(0.16, 0.4, 0.16, 'red', -1.6, 1.0, cz - 7.6, 0, false);
      // innen: Bänke, Teppich, Altar, Ofen, Laternen
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const z = cz - 5 + k * 1.8; B(3.2, 0.5, 0.5, 'wood', s * 2.6, 0.45, z); B(3.2, 0.7, 0.1, 'wood', s * 2.6, 0.95, z + 0.3, 0, false); }
      B(1.4, 0.03, 15, 'red', 0, 0.1, cz - 1, 0, false); B(3, 1.1, 1, 'white', 0, 0.55, cz + 7.3); B(3.2, 0.05, 1.2, 'red', 0, 1.12, cz + 7.3, 0, false);
      B(0.2, 2.4, 0.15, 'brass', 0, 3.2, cz + 8.75, 0, false); B(1.3, 0.2, 0.15, 'brass', 0, 3.7, cz + 8.75, 0, false);
      for (const s of [-1, 1]) { B(0.1, 1.3, 0.1, 'brass', s * 1.2, 1.7, cz + 7.3, 0, false); G(0xffb050, 1.2, s * 1.2, 2.45, cz + 7.3); }
      for (let k = 0; k < 14; k++) G(0xffc060, 0.6, -1.3 + k * 0.2, 1.3, cz + 7.1 + (k % 2) * 0.25, 'candles');
      for (let k = 0; k < 10; k++) G(0xffc060, 0.6, -4.2 + (k % 5) * 0.25, 1.15, cz - 7.4 + Math.floor(k / 5) * 0.3, 'candles');
      B(1.3, 0.9, 0.7, 'wood', -4.2, 0.45, cz - 7.3);
      Cy(0.45, 0.5, 1.0, 8, 'dark', 4.2, 0.5, cz + 6); B(0.16, 4.5, 0.16, 'dark', 4.2, 3.2, cz + 6, 0, false); G(0xff8a3a, 3.4, 4.2, 0.55, cz + 5.55); for (let k = 0; k < 5; k++) Cy(0.12, 0.12, 0.9, 5, 'wood', 3.5 + (k % 3) * 0.25, 0.12 + Math.floor(k / 3) * 0.22, cz + 4.4, false, 0, Math.PI / 2);
      for (const z of [cz - 4, cz + 2]) { B(0.04, 0.8, 0.04, 'dark', 0, 4.9, z, 0, false); G(0xffc070, 2.2, 0, 4.4, z); }
      B(1.6, 0.04, 2.4, 'red', 3.4, 0.1, cz + 5.6, 0, false);
      // Friedhof, tief eingeschneit
      for (let i = 0; i < 34; i++) { const x = -30 + (i % 9) * 7.5 + (r(i) - 0.5) * 2, z = 214 + Math.floor(i / 9) * 9 + (r(i + 40) - 0.5) * 2, lean = (r(i + 80) - 0.5) * 0.3; B(0.25, 1.9, 0.25, 'wood', x, 0.95, z, 0, false, lean); B(1.1, 0.22, 0.24, 'wood', x, 1.35, z, 0, false, lean); B(0.35, 0.18, 0.35, 'snow', x, 1.92, z, 0, false); B(1.2, 0.14, 0.32, 'snow', x, 1.5, z, 0, false, lean); DR(x, z + 1.2, 2.4, 0, 0.5, 1.6); if (i % 4 === 1) G(0xffb060, 6, x + 0.6, 0.4, z, 'grave'); }
      for (let i = 0; i < 20; i++) { B(0.2, 1.1, 0.2, 'wood', -38 + i * 4, 0.55, 208, 0, false); B(0.2, 1.1, 0.2, 'wood', -38 + i * 4, 0.55, 252, 0, false); }
      B(78, 0.12, 0.12, 'wood', 0, 0.9, 208, 0, false); B(78, 0.12, 0.12, 'wood', 0, 0.9, 252, 0, false); DR(0, 209, 70, 0, 0.8, 2); DR(0, 251, 70, 0, 0.8, 2);
      for (let k = 0; k < 12; k++) DR(-40 + r(k) * 80, 150 + r(k + 3) * 50, 6 + r(k + 5) * 8, r(k + 7) * 3, 0.9 + r(k + 9) * 0.6, 2 + r(k + 11) * 2);
      DR(-6.5, cz, 16, Math.PI / 2, 1.6, 2.2); DR(6.5, cz + 2, 14, Math.PI / 2, 1.8, 2.4);
      for (const s of [-1, 1]) { B(0.2, 2.2, 0.2, 'dark', s * 2, 1.1, cz - 11); G(0xffb060, 8, s * 2, 2.3, cz - 11); }
    } else if (S.kind === 'boneyard') {
      const hulks = [['liner', -330, 160, 0.3], ['bomber', -120, 150, -0.4], ['cargo', 110, 170, 2.6], ['fighter', 300, 150, 1.1], ['liner', 380, 330, -1.9], ['bomber', -360, 380, 1.7],
        ['fighter', -200, 300, 2.2], ['cargo', -40, 470, 0.9], ['fighter', 160, 480, -0.6], ['bomber', 330, 500, 0.4], ['liner', 40, 330, 1.25], ['fighter', -420, 520, 0.2], ['cargo', 470, 170, -1.2], ['fighter', 210, 300, 2.9]];
      hulks.forEach(([t, x, z, ry], i) => { P.push(['hulk', t, x, z, ry, i * 13 + 5]); const L = t === 'liner' ? 44 : t === 'cargo' ? 34 : t === 'bomber' ? 28 : 13; COL(L * 0.7, t === 'fighter' ? 3 : 7, L * 0.7, x, 3, z); for (let k = 0; k < 3; k++) DR(x + (r(i * 5 + k) - 0.5) * L, z + (r(i * 7 + k) - 0.5) * L, 6 + r(i + k) * 8, r(i * 3 + k) * 3, 0.9, 2.2); });
      P.push(['digger', 70, 300, -0.6]); COL(16, 8, 16, 70, 4, 300); P.push(['digger', -260, 450, 2.1]); COL(16, 8, 16, -260, 4, 450);
      for (let k = 0; k < 9; k++) { const z = 210 + k * 18; for (const s of [-1, 1]) B(1, 20, 1, 'rust', -470 + s * 26, 10, z); B(53, 1, 1, 'rust', -470, 20.4, z, 0, false); if (k % 2) B(27, 0.8, 0.8, 'rust', -483, 24, z, 0, false, 0.3); B(1.2, 0.4, 1.2, 'snow', -470 - 26, 20.3, z, 0, false); }
      B(54, 0.6, 50, 'rust', -455, 23.5, 290, 0, false, 0.12); B(54, 0.8, 50, 'snow', -455, 24.1, 290, 0, false, 0.12);
      for (const [x, z] of [[-250, 100], [0, 100], [250, 100], [-400, 280], [400, 260], [-150, 400], [150, 400], [0, 540], [-480, 540], [480, 540]]) { B(0.6, 18, 0.6, 'metal', x, 9, z); B(3.4, 0.6, 1, 'dark', x, 18, z, 0, false); G(0xfff2d8, 40, x, 17.4, z, 'flood'); G(0xfff2d8, 12, x, 17.6, z - 0.6); }
      for (let k = 0; k < 30; k++) { const x = -60 + (r(k + 60) - 0.5) * 120, z = 220 + (r(k + 64) - 0.5) * 60; if (k % 3 === 0) Cy(0.7, 0.8, 1.4, 8, 'metal', x, 0.6, z, false, 0, Math.PI / 2, r(k) * 3); else B(1 + r(k + 61) * 3, 0.6 + r(k + 62), 1 + r(k + 63) * 2, k % 2 ? 'metal' : 'rust', x, 0.4, z, r(k + 65) * 3, false); }
      for (let k = 0; k < 6; k++) { const x = 230 + k * 9; B(0.4, 4.6, 0.4, 'metal', x, 2.3, 230, 0, false, (k % 3 - 1) * 0.5); B(0.4, 4.6, 0.4, 'metal', x, 2.3, 230, 0, false, (k % 3 - 1) * 0.5 + 2.1); }
      // Werkstatt, begehbar
      room(-150, 230, 16, 10, 3.6, 'w2', { door: 4, winF: [-5], winS: [-2, 2], wtag: 'win' });
      const wx = -150, wz = 230;
      B(5, 0.9, 1.1, 'wood', wx - 3, 0.45, wz + 4.1); for (let k = 0; k < 6; k++) B(0.3, 0.2, 0.25, k % 2 ? 'metal' : 'rust', wx - 5 + k * 0.7, 1.0, wz + 4.0, 0, false); G(0xffd8a0, 2, wx - 1, 1.6, wz + 4.4);
      B(4.6, 0.04, 0.04, 'dark', wx - 3, 2.2, wz + 4.82, 0, false); for (let k = 0; k < 9; k++) B(0.08, 0.5, 0.04, 'metal', wx - 5 + k * 0.5, 1.9, wz + 4.8, 0, false);
      Cy(0.7, 0.7, 1.4, 9, 'metal', wx + 3, 1.3, wz + 1, false, 0, Math.PI / 2); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; Cy(0.18, 0.2, 0.6, 6, 'rust', wx + 3 + 0.4, 1.3 + Math.sin(a) * 0.85, wz + 1 + Math.cos(a) * 0.85, false, a); } B(0.3, 1, 1.2, 'rust', wx + 3, 0.5, wz + 1);
      for (let k = 0; k < 3; k++) B(0.5, 0.05, 6, 'wood', wx + 7.5, 0.6 + k * 0.8, wz, 0, false); B(0.6, 2.4, 0.1, 'wood', wx + 7.5, 1.2, wz - 3, 0, false); for (let k = 0; k < 12; k++) B(0.35, 0.3, 0.4, ['rust', 'metal', 'orange', 'dark'][k % 4], wx + 7.5, 0.82 + (k % 3) * 0.8, wz - 2.5 + Math.floor(k / 3) * 1.4, 0, false);
      Cy(0.45, 0.5, 1, 8, 'dark', wx - 6.8, 0.5, wz - 3); B(0.15, 3, 0.15, 'dark', wx - 6.8, 2.5, wz - 3, 0, false); G(0xff8a3a, 3, wx - 6.8, 0.55, wz - 3.45); B(0.6, 0.6, 0.6, 'wood', wx - 5.5, 0.3, wz - 3, 0, false);
      B(0.8, 1.1, 0.05, 'white', wx + 1, 2, wz + 4.83, 0, false); B(0.7, 0.4, 0.04, 'red', wx + 1, 2.3, wz + 4.8, 0, false); B(2.4, 0.04, 1.6, 'tent2', wx, 0.09, wz - 1, 0, false); G(0xffc890, 4, wx, 3.1, wz);
      G(0xffc070, 8, wx + 4 + 1.2, 2.8, wz - 5.4);
    } else if (S.kind === 'stones') {
      const cz = 210, R = 40;
      for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, h = 5 + r(i) * 4, x = Math.cos(a) * R, z = cz + Math.sin(a) * R; B(2.4, h, 1.4, 'stone', x, h / 2 - 0.3, z, -a + Math.PI / 2, true, (r(i + 30) - 0.5) * 0.16); B(2.5, 0.45, 1.5, 'snow', x, h - 0.2, z, -a + Math.PI / 2, false); G(0x9fe8ff, 7, x, h + 0.8, z, 'stone'); DR(x + Math.cos(a) * 2, z + Math.sin(a) * 2, 4, -a, 0.9, 1.6); }
      B(5, 1, 2.6, 'stone', 0, 0.5, cz); B(5.2, 0.2, 2.8, 'snow', 0, 1.05, cz, 0, false); Cy(15, 15, 0.12, 16, 'ice', 0, 0.06, cz, false);
      B(3, 7.5, 1.6, 'stone', -2.4, 3.4, cz - 66, 0, true, 0.1); B(3, 7.5, 1.6, 'stone', 2.4, 3.4, cz - 66, 0, true, -0.1); B(9, 1.3, 1.9, 'stone', 0, 7.6, cz - 66); B(9.2, 0.4, 2, 'snow', 0, 8.4, cz - 66, 0, false);
      G(0x9fe8ff, 30, 0, 1.4, cz, 'core');
      for (let k = 0; k < 8; k++) { const z = 100 + k * 13; for (const s of [-1, 1]) { B(0.16, 1.4, 0.16, 'dark', s * 4, 0.7, z, 0, false); G(0xffa050, 5, s * 4, 1.55, z); } }
      for (const a of [0.4, 2.0, 3.6, 5.2]) { const x = Math.cos(a) * (R + 14), z = cz + Math.sin(a) * (R + 14); B(0.5, 1.6, 0.5, 'dark', x, 0.8, z); Cy(0.9, 0.5, 0.6, 7, 'rust', x, 1.9, z, false); G(0xff8a3a, 14, x, 2.6, z); }
      for (let k = 0; k < 14; k++) DR(-140 + r(k) * 280, 60 + r(k + 3) * 270, 6 + r(k + 5) * 12, r(k + 7) * 3, 0.8 + r(k + 9) * 0.8, 2 + r(k + 11) * 2);
      B(14, 0.05, 14, 'rut', 0, 0.05, 90, 0.2, false);
    } else if (S.kind === 'fair') {
      const wx = -70, wz = 200;
      for (const s of [-1, 1]) { B(0.9, 26, 0.9, 'metal', wx - 5, 12, wz + s * 3, 0, true, 0.2); B(0.9, 26, 0.9, 'metal', wx + 5, 12, wz + s * 3, 0, true, -0.2); }
      P.push(['wheel', wx, 23.5, wz]); B(8, 3, 4, 'red', wx, 1.5, wz + 12); B(8.6, 0.6, 4.6, 'snow', wx, 3.3, wz + 12, 0, false); F(3, 1, wx, 2, wz + 9.9, 0, 'fair'); ICE(wx - 4.2, wx + 4.2, 3.0, wz + 9.7);
      Cy(10, 10, 1, 16, 'wood', 40, 0.5, 180); Cy(0.5, 0.5, 9, 6, 'brass', 40, 5, 180); K(11, 4, 16, 'red', 40, 10.5, 180); K(11.3, 3.6, 16, 'snow', 40, 11.2, 180); P.push(['carousel', 40, 1, 180]);
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; K(0.1, 0.6, 4, 'ice2', 40 + Math.cos(a) * 10.6, 8.2, 180 + Math.sin(a) * 10.6, 0, Math.PI); }
      for (let i = 0; i < 6; i++) { const x = -40 + i * 18, z = 262; B(7, 3, 4, 'wood', x, 1.5, z); B(8, 0.4, 5, i % 2 ? 'red' : 'white', x, 3.4, z - 0.4, 0, false, 0, 0.3); B(8.2, 0.5, 5.2, 'snow', x, 3.8, z - 0.2, 0, false, 0, 0.3); F(5, 0.8, x, 2.2, z - 2.05, 0, 'fair'); ICE(x - 4, x + 4, 2.7, z - 2.9); DR(x, z + 3, 7, 0, 1, 1.6); }
      for (let i = 0; i < 8; i++) { const x = -90 + i * 26; B(0.3, 6, 0.3, 'wood', x, 3, 232, 0, false); for (let k = 0; k < 6; k++) G(k % 2 ? 0xffd07a : 0xff7a5a, 2.6, x + k * 4.3, 5.4 - Math.sin(k / 5 * 3.14) * 1.2, 232, 'bulb'); }
      B(4, 2.2, 3, 'w4', 70, 1.1, 236); Cy(0.6, 0.6, 1.2, 8, 'metal', 72.6, 0.6, 236, false); G(0xffe0a0, 6, 70, 2.6, 234.4, 'gen'); B(4.4, 0.4, 3.4, 'snow', 70, 2.4, 236, 0, false);
      B(14, 4, 0.4, 'white', 0, 6, 120, 0, false); B(0.4, 6, 0.4, 'wood', -6.5, 3, 120); B(0.4, 6, 0.4, 'wood', 6.5, 3, 120); P.push(['sign', 0, 6, 119.7, 'HALLOWAY FAIR', 13.6, 3.4]); B(14.4, 0.5, 0.8, 'snow', 0, 8.2, 120, 0, false); ICE(-7, 7, 4, 119.6);
      for (const [x, z] of [[-10, 126], [10, 126], [-30, 160], [30, 150], [-100, 230], [100, 240], [60, 270], [-60, 270]]) { B(0.15, 2.4, 0.15, 'dark', x, 1.2, z, 0, false); G(0xffb060, 7, x, 2.5, z); }
      // Schaustellerwagen, begehbar und gemütlich
      const cx = 130, cz2 = 205;
      room(cx, cz2, 10, 4, 3, 'wood', { door: -2.5, winF: [1.5], winS: [0], wtag: 'win', noRoof: true, col: 0xffb070, k: 1.2 });
      B(10.5, 1.4, 0.1, 'red', cx, 0.75, cz2 + 2.2, 0, false); B(10.5, 0.2, 0.1, 'white', cx, 2.6, cz2 + 2.2, 0, false); for (const s of [-1, 1]) { B(0.1, 1.4, 4.5, 'red', cx + s * 5.2, 0.75, cz2, 0, false); B(0.1, 0.2, 4.5, 'white', cx + s * 5.2, 2.6, cz2, 0, false); }
      for (const s of [-1, 1]) { B(10.6, 0.25, 2.5, 'w5', cx, 3.42, cz2 + s * 1.1, 0, false, 0, s * 0.38); B(10.4, 0.35, 2.3, 'snow', cx, 3.68, cz2 + s * 1.05, 0, false, 0, s * 0.38); } ICE(cx - 5, cx + 5, 2.95, cz2 - 2.3);
      for (const [a, b] of [[-3.5, -2.3], [3.5, -2.3], [-3.5, 2.3], [3.5, 2.3]]) Cy(0.9, 0.9, 0.25, 10, 'wood', cx + a, 0.4, cz2 + b, false, Math.PI / 2);
      B(1.2, 0.3, 1.3, 'wood', cx - 2.5, 0.15, cz2 - 2.6, 0, false);
      B(2.2, 0.5, 3.3, 'wood', cx + 3.7, 0.4, cz2 + 0.2); B(2.1, 0.2, 3.2, 'red', cx + 3.7, 0.75, cz2 + 0.2, 0, false); B(0.6, 0.18, 0.9, 'white', cx + 4.4, 0.92, cz2 + 0.2, 0, false);
      Cy(0.35, 0.4, 0.8, 8, 'dark', cx - 4.2, 0.4, cz2 + 1.2); B(0.12, 2.4, 0.12, 'dark', cx - 4.2, 1.8, cz2 + 1.2, 0, false); G(0xff8a3a, 2.6, cx - 4.2, 0.45, cz2 + 0.82);
      B(1.2, 0.75, 0.8, 'wood', cx + 0.5, 0.38, cz2 + 1.1); G(0xffd090, 2.4, cx + 0.5, 1.05, cz2 + 1.1); B(0.3, 0.04, 0.22, 'white', cx + 0.2, 0.78, cz2 + 1.0, 0.4, false); B(0.45, 0.45, 0.45, 'wood', cx + 0.5, 0.22, cz2 + 0.25, 0, false);
      for (let k = 0; k < 3; k++) B(0.7, 0.9, 0.04, ['white', 'yellow', 'orange'][k], cx - 2 + k * 1.2, 1.9, cz2 + 1.84, 0, false);
      B(2.6, 0.05, 0.3, 'wood', cx - 1.6, 1.4, cz2 + 1.8, 0, false); for (let k = 0; k < 6; k++) Cy(0.1, 0.1, 0.25, 6, k % 2 ? 'brass' : 'white', cx - 2.6 + k * 0.4, 1.55, cz2 + 1.8, false);
      B(2.4, 0.04, 1.4, 'tent2', cx - 0.5, 0.09, cz2 - 0.2, 0, false); G(0xffb070, 3, cx, 2.6, cz2);
      for (let k = 0; k < 12; k++) DR(-180 + r(k) * 360, 100 + r(k + 3) * 220, 6 + r(k + 5) * 10, r(k + 7) * 3, 0.9 + r(k + 9) * 0.7, 2 + r(k + 11) * 2);
      B(16, 0.05, 16, 'rut', 0, 0.05, 80, 0.1, false);
    } else if (S.kind === 'radar') {
      // Überhorizontradar: eine Stahlwand, 1400 m lang und 240 m hoch
      P.push(['duga']); COL(1400, 240, 56, 0, 120, 438);
      for (let k = 0; k < 15; k++) { const x = -700 + k * 100; G(0xff3a2a, 16, x, 242, 412, 'blink'); G(0xff3a2a, 10, x, 122, 409, 'blink'); }
      for (let k = 0; k < 8; k++) { const x = -630 + k * 180; B(0.6, 16, 0.6, 'metal', x, 8, 380); B(3, 0.6, 1, 'dark', x, 16, 380, 0, false); G(0xfff2d8, 44, x, 15.4, 379, 'flood'); G(0xfff2d8, 12, x, 15.6, 378.6); }
      for (let k = 0; k < 24; k++) DR(-690 + k * 60 + r(k) * 20, 400 + r(k + 3) * 8, 30 + r(k + 5) * 20, 0, 1.4 + r(k + 7), 3);
      // Speiseleitungen vom Sendehaus zur Wand
      for (const x of [-12, -6, 6, 12]) { for (let z = 312; z < 404; z += 12) B(0.3, 2.4, 0.3, 'metal', x, 1.2, z, 0, false); Cy(0.35, 0.35, 92, 8, 'metal', x, 2.6, 358, false, Math.PI / 2); Cy(0.4, 0.4, 92, 8, 'snow', x, 2.95, 358, false, Math.PI / 2); }
      // Sendehaus: Leitstand, begehbar
      room(0, 300, 26, 12, 4.2, 'conc', { door: -6, winF: [-10, 3, 9], winS: [-3, 3], wtag: 'win', ceil: 'conc', floor: 'metal', col: 0xd8e0ff, k: 1 });
      for (let k = 0; k < 7; k++) { const x = -10.5 + k * 3.5; B(3.1, 1.0, 0.9, 'dark', x, 0.5, 305.4); B(3.1, 1.8, 0.3, 'dark', x, 1.9, 305.8); F(1.1, 0.6, x - 0.7, 1.9, 305.62, 0, k % 3 ? 'scr' : ''); F(1.0, 0.5, x + 0.8, 2.2, 305.62, 0, 'scr'); for (let q = 0; q < 4; q++) G([0xff5a3a, 0x7aff9a, 0xffd060][(q + k) % 3], 0.5, x - 1 + q * 0.6, 1.04, 305.0); }
      B(5, 0.85, 3, 'wood', 0, 0.43, 300.5); B(4.6, 0.04, 2.6, 'white', 0, 0.88, 300.5, 0, false); for (let k = 0; k < 6; k++) B(0.25, 0.06, 0.25, k % 2 ? 'red' : 'dark', -1.8 + k * 0.7, 0.92, 300 + (k % 3) * 0.4, 0, false);
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) B(0.55, 0.5, 0.55, 'dark', s * 3.2, 0.25, 299.6 + k * 1.8, 0, false);
      B(6, 3, 0.06, 'white', -9, 2.4, 305.96, 0, false); P.push(['sign', -9, 3.6, 305.9, 'ALL STATIONS: KEEP TRANSMITTING', 5.6, 0.6]);
      for (let k = 0; k < 3; k++) G(0xd8e0ff, 3, -8 + k * 8, 4, 300);
      B(1.2, 2.4, 0.8, 'dark', 12.4, 1.2, 296); B(1.2, 2.4, 0.8, 'dark', 12.4, 1.2, 298); G(0xff5a3a, 0.8, 11.75, 2.2, 296); G(0x7aff9a, 0.8, 11.75, 2.2, 298);
      // Unterkunft der Funker, klein und warm
      room(30, 300, 10, 8, 3.2, 'w2', { door: -2, winF: [2.5], winS: [0], wtag: 'win' });
      B(1.9, 0.5, 4, 'wood', 33.8, 0.45, 301.6); B(1.8, 0.18, 3.9, 'red', 33.8, 0.78, 301.6, 0, false); B(1.9, 0.5, 4, 'wood', 33.8, 1.75, 301.6, 0, false); B(1.8, 0.18, 3.9, 'tent2', 33.8, 2.05, 301.6, 0, false);
      Cy(0.45, 0.5, 1.0, 8, 'dark', 26.2, 0.5, 303); B(0.15, 2.4, 0.15, 'dark', 26.2, 2.2, 303, 0, false); G(0xff8a3a, 3, 26.2, 0.55, 302.55); Cy(0.16, 0.2, 0.25, 8, 'metal', 26.2, 1.12, 303, false);
      B(1.4, 0.75, 0.9, 'wood', 29.5, 0.38, 302.8); G(0xffd090, 2.2, 29.2, 1.0, 302.8); B(0.45, 0.45, 0.45, 'wood', 29.5, 0.22, 301.8, 0, false); B(2.6, 0.04, 1.6, 'red', 30, 0.09, 300, 0, false);
      for (let k = 0; k < 3; k++) B(0.6, 0.8, 0.04, ['white', 'yellow', 'white'][k], 28 + k * 0.9, 1.9, 303.84, 0, false);
      // Trafohof mit Zaun
      for (let k = 0; k < 6; k++) { const x = -60 + (k % 3) * 7, z = 290 + Math.floor(k / 3) * 8; B(3.2, 3.4, 2.4, 'metal', x, 1.7, z); B(3.4, 0.4, 2.6, 'snow', x, 3.6, z, 0, false); for (let q = 0; q < 3; q++) Cy(0.2, 0.25, 1.4, 6, 'white', x - 1 + q, 4.2, z, false); }
      for (let k = 0; k < 9; k++) { B(0.15, 2.2, 0.15, 'metal', -68 + k * 3.4, 1.1, 284, 0, false); B(0.15, 2.2, 0.15, 'metal', -68 + k * 3.4, 1.1, 304, 0, false); } B(27, 0.06, 0.06, 'metal', -54.4, 1.9, 284, 0, false); B(27, 0.06, 0.06, 'metal', -54.4, 1.9, 304, 0, false);
      for (let k = 0; k < 12; k++) DR(-90 + r(k + 40) * 180, 270 + r(k + 43) * 60, 6 + r(k + 45) * 10, r(k + 47) * 3, 0.8 + r(k + 49) * 0.6, 2 + r(k + 51) * 2);
      G(0xffc070, 7, -6 - 1.2, 3.2, 293.6); G(0xffc070, 6, 28 - 1.2, 2.6, 295.6);
    }
    return P;
  }
  let SMX = null;
  function siteMats() {
    if (SMX) return SMX;
    const m = sMats(), L = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    SMX = Object.assign({}, m, { w0: m.walls[0], w1: m.walls[1], w2: m.walls[2], w3: m.walls[3], w4: m.walls[4], w5: m.walls[5], stone: L(0x6c6a66), white: L(0xd8d4cc), conc: L(0x7c7e80), brass: L(0xa88a4a), yellow: L(0xc8a838),
      ice: new THREE.MeshLambertMaterial({ color: 0xb8d8ea, flatShading: true, transparent: true, opacity: 0.85 }), ice2: L(0xcfe6f4), strip: new THREE.MeshLambertMaterial({ color: 0xc4c8cc, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      win: new THREE.MeshBasicMaterial({ color: 0xffc87a, fog: false }), wdark: new THREE.MeshLambertMaterial({ color: 0x1c1e22 }), wblue: new THREE.MeshBasicMaterial({ color: 0x9fc8ff, fog: false }), scr: new THREE.MeshBasicMaterial({ color: 0x5aff9a, fog: false }),
      hull: L(0x8a9096), hull2: L(0x5e646a), dishM: new THREE.MeshLambertMaterial({ color: 0xd8d4cc, flatShading: true, side: THREE.DoubleSide }) });
    return SMX;
  }
  // eigene Wrackmodelle: Verkehrsflugzeug, Bomber, Frachter, Jäger, ausgeschlachtet und eingeschneit
  function buildHulk(t, seed, m) {
    const g = new THREE.Group(), r = (k) => hash2(seed, k, 777);
    const cyl = (rt, rb, l, seg, mt, x, y, z, rx, rz, ry) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, l, seg), mt); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
    const bx = (w, h, d, mt, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
    const H = r(1) < 0.5 ? m.hull : m.hull2;
    if (t === 'liner' || t === 'cargo') {
      const R = t === 'liner' ? 3.4 : 3.0, L = t === 'liner' ? 42 : 32, gap = 3 + r(2) * 3;
      cyl(R, R, L * 0.55, 12, H, 0, R - 0.6, -L * 0.25, Math.PI / 2, 0.04);
      cyl(R, R * 0.6, L * 0.4, 12, H, 0.6, R - 0.3, L * 0.25 + gap, Math.PI / 2 + 0.05, -0.25);
      cyl(R * 0.98, 0.6, 6, 12, H, 0, R - 0.6, -L * 0.55 - 2.5, -Math.PI / 2);
      bx(0.5, 7, 6, H, 0.6 + 1.8, R + 4.5, L * 0.45 + gap, 0, 0, -0.25); bx(9, 0.4, 3, H, 1.3, R + 0.8, L * 0.45 + gap, 0, 0, -0.25);
      for (let k = 0; k < 16; k++) bx(0.1, 0.5, 0.7, m.dark, R + 0.02, R, -L * 0.48 + k * 1.4, 0, 0, 0.04);
      bx(R * 2.1, 0.7, L * 0.55, m.snow, 0, R * 2 - 0.4, -L * 0.25, 0, 0, 0.04); bx(R * 1.6, 0.6, L * 0.38, m.snow, 0.3, R * 1.7, L * 0.25 + gap, 0.05, 0, -0.25);
      const span = t === 'liner' ? 30 : 34;
      bx(span * 0.45, 0.6, 6, H, -R - span * 0.2, 0.5, -L * 0.1 + 6, 0.05, 0.25, 0.12); bx(span * 0.45, 0.4, 6.2, m.snow, -R - span * 0.2, 0.9, -L * 0.1 + 6, 0.05, 0.25, 0.12);
      if (t === 'cargo') bx(R * 1.6, 0.3, 6, H, 0.6, 0.8, L * 0.5 + gap + 2, -0.5, 0, 0);
      cyl(1.2, 1.2, 4.5, 9, m.dark, -R - 9, 1.1, -L * 0.1 + 2, Math.PI / 2 + 0.3, 0.2);
    } else if (t === 'bomber') {
      cyl(2.2, 2.2, 22, 10, H, 0, 1.8, 0, Math.PI / 2, 0.15); cyl(2.2, 0.8, 4, 10, H, 0, 1.8, -13, -Math.PI / 2, 0.15);
      bx(34, 0.7, 5, H, 0, 1.2, -1, 0, 0, 0.06); bx(34, 0.4, 5.2, m.snow, 0, 1.7, -1, 0, 0, 0.06);
      for (const s of [-12, -6, 6, 12]) { if (r(s + 20) < 0.3) continue; cyl(1, 1.1, 4.5, 8, m.dark, s, 0.9, -3, Math.PI / 2); }
      for (const s of [-1, 1]) bx(0.4, 4.2, 3, H, s * 5, 3.6, 10.5, 0, 0, 0.1); bx(11, 0.4, 2.6, H, 0, 2.3, 10.8, 0, 0, 0.12);
      bx(4.2, 0.7, 20, m.snow, 0, 3.8, 0, 0, 0, 0.15);
    } else {
      cyl(0.9, 0.7, 9, 8, H, 0, 0.9, 0, Math.PI / 2 + 0.1, 0.4); bx(10, 0.3, 2.4, H, 0, 0.6, -0.5, 0.1, 0, 0.3); bx(0.3, 2, 1.6, H, 0, 2, 3.8, 0, 0, 0.4);
      cyl(0.6, 0.9, 1.2, 8, m.dark, 0, 0.9, -5, Math.PI / 2, 0.4); bx(1.6, 0.4, 8, m.snow, 0.2, 1.7, 0, 0.1, 0, 0.4); bx(5, 0.3, 2.6, m.snow, -2, 0.8, -0.5, 0.1, 0, 0.3);
      if (r(5) < 0.6) { const p = bx(0.25, 2.8, 0.3, m.dark, 3.5, 0.2, -6, Math.PI / 2, 0.3, 0); p.rotation.z = 1.2; }
    }
    return g;
  }
  // Abrissbagger auf Ketten, Greifer an einer Tragfläche
  function buildDigger(m) {
    const g = new THREE.Group(), bx = (w, h, d, mt, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
    for (const s of [-1, 1]) { bx(1.6, 1.6, 9, m.dark, s * 2.6, 0.8, 0); bx(1.7, 0.4, 9.2, m.snow, s * 2.6, 1.7, 0); }
    bx(5.8, 1, 6, m.dark, 0, 2.1, 0); bx(5.4, 2.4, 6.4, m.orange, 0, 3.8, 0.6); bx(5.6, 0.5, 6.6, m.snow, 0, 5.3, 0.6); bx(2.4, 2.4, 2.6, m.orange, -1.4, 6.2, -1.6); bx(2.0, 1.4, 0.1, m.win, -1.4, 6.5, -2.95);
    bx(2.8, 1.6, 2, m.dark, 0, 4, 4); const b1 = bx(1.1, 1.1, 10, m.orange, 1.2, 7.5, -5.5, 0.6); const b2 = bx(0.9, 0.9, 8, m.orange, 1.2, 8.2, -12.5, -0.5);
    bx(0.6, 2.2, 0.6, m.dark, 1.2, 5.6, -15.6); bx(2.4, 0.4, 0.4, m.dark, 1.2, 4.6, -15.6); for (const s of [-1, 1]) bx(0.3, 1.6, 0.3, m.metal, 1.2 + s * 1.1, 3.8, -15.6, 0, 0, s * 0.3);
    const lamp = Models.glowSprite(0xfff0c0, 10); lamp.position.set(-1.4, 7.6, -2.9); g.add(lamp);
    return g;
  }
  // Gitterwand aus Instanzen: Masten, Streben, Gurte und davor tausende Strahler
  function buildDuga(m) {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), steel = [], ant = [];
    const H = 240, X0 = -700, N = 28, ZF = 410, zb = (y) => 470 - (470 - 416) * y / H;
    const beam = (L, ax, ay, az, bx, by, bz, t) => L.push([ax, ay, az, bx, by, bz, t]);
    for (let k = 0; k <= N; k++) {
      const x = X0 + k * 50;
      beam(steel, x, 0, ZF, x, H, ZF, 1.6); beam(steel, x, 0, zb(0), x, H, zb(H), 1.6);
      for (let y = 20; y <= H; y += 20) { beam(steel, x, y, ZF, x, y, zb(y), 0.6); beam(steel, x, y - 20, ZF, x, y, zb(y), 0.45); }
    }
    for (let y = 20; y <= H; y += 20) { beam(steel, X0, y, ZF, -X0, y, ZF, 0.9); beam(steel, X0, y, zb(y), -X0, y, zb(y), 0.7); }
    for (let k = 0; k < N; k++) for (let y = 0; y < H; y += 20) {
      const x = X0 + k * 50; beam(steel, x, y, ZF, x + 50, y + 20, ZF, 0.4); beam(steel, x + 50, y, ZF, x, y + 20, ZF, 0.4);
      beam(steel, x, y, zb(y), x + 50, y + 20, zb(y + 20), 0.35);
    }
    for (let c = 0; c < 112; c++) for (let y = 30; y < H; y += 20) {
      const x = X0 + 6.25 + c * 12.5, z = ZF - 5;
      beam(ant, x, y - 7, z, x, y + 7, z, 0.25); beam(ant, x - 4.5, y - 6, z, x + 4.5, y + 6, z, 0.18); beam(ant, x + 4.5, y - 6, z, x - 4.5, y + 6, z, 0.18); beam(ant, x, y, z, x, y, ZF, 0.2);
    }
    const mk = (L, mat) => {
      const im = new THREE.InstancedMesh(box, mat, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), pp = new THREE.Vector3(), sc = new THREE.Vector3();
      L.forEach(([ax, ay, az, bx, by, bz, t], i) => { d.set(bx - ax, by - ay, bz - az); const len = d.length(); q.setFromUnitVectors(up, d.normalize()); pp.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); sc.set(t, len, t); im.setMatrixAt(i, M.compose(pp, q, sc)); });
      im.computeBoundingSphere(); im.userData.keep = true; g.add(im);
    };
    mk(steel, m.rust); mk(ant, m.metal);
    for (let y = 20; y <= H; y += 20) { const sn = new THREE.Mesh(new THREE.BoxGeometry(1400, 0.35, 1.3), m.snow); sn.position.set(0, y + 0.6, ZF); g.add(sn); }
    return g;
  }
  function buildSite(S) {
    const m = siteMats(), g = new THREE.Group(); g.position.set(S.x, S.h, S.z); g.rotation.y = S.ang;
    const dyn = [], fx = S.fx, tagged = {};
    const tag = (t, o) => { if (!t) return; (tagged[t] = tagged[t] || []).push(o); };
    if (S.strip) { const strip = new THREE.Mesh(new THREE.PlaneGeometry(SITE_L, SITE_W), m.strip); strip.rotation.x = -Math.PI / 2; strip.position.y = 0.08; g.add(strip); }
    const sphG = new THREE.SphereGeometry(1, 8, 4, 0, 6.283, 0, Math.PI / 2);
    for (const p of S.parts) {
      let o = null;
      if (p[0] === 'b') { if (p[12]) continue; o = new THREE.Mesh(new THREE.BoxGeometry(p[1], p[2], p[3]), m[p[4]]); o.position.set(p[5], p[6], p[7]); o.rotation.set(p[11], p[8], p[10], 'YXZ'); }
      else if (p[0] === 'c') { o = new THREE.Mesh(new THREE.CylinderGeometry(p[1], p[2], p[3], p[4]), m[p[5]]); o.position.set(p[6], p[7], p[8]); o.rotation.set(p[10], p[12], p[11], 'YXZ'); }
      else if (p[0] === 'k') { o = new THREE.Mesh(new THREE.ConeGeometry(p[1], p[2], p[3]), m[p[4]]); o.position.set(p[5], p[6], p[7]); o.rotation.set(p[9], p[8], 0, 'YXZ'); }
      else if (p[0] === 's') { o = new THREE.Mesh(sphG, m[p[5]]); o.scale.set(p[2], p[3], p[4]); o.position.set(p[6], p[7] - 0.05, p[8]); o.rotation.y = p[9]; }
      else if (p[0] === 'g') { o = Models.glowSprite(p[1], p[2]); o.position.set(p[3], p[4], p[5]); tag(p[6], o); }
      else if (p[0] === 'f') { const t = p[7], lit = t === 'candle' || t === 'fair' ? 'wdark' : t === 'blue' ? 'wblue' : t === 'scr' ? 'scr' : 'win'; o = new THREE.Mesh(new THREE.BoxGeometry(p[1], p[2], p[8]), m[lit]); o.position.set(p[3], p[4], p[5]); o.rotation.y = p[6]; o.userData.keep = true; tag(t, o); }
      else if (p[0] === 'hulk') { o = buildHulk(p[1], p[5], m); o.position.set(p[2], 0, p[3]); o.rotation.y = p[4]; }
      else if (p[0] === 'digger') { o = buildDigger(m); o.position.set(p[1], 0, p[2]); o.rotation.y = p[3]; }
      else if (p[0] === 'duga') { o = buildDuga(m); }
      else if (p[0] === 'reel') { o = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10), m.metal); o.rotation.z = Math.PI / 2; o.position.set(p[1], p[2], p[3]); o.userData.keep = true; dyn.push(o); (tagged.reel = tagged.reel || []).push(o); }
      else if (p[0] === 'dish') {
        const R = p[4]; o = new THREE.Group(); o.position.set(p[1], p[2], p[3]);
        const yoke = new THREE.Group(); o.add(yoke);
        const d = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 5, 0, 6.283, 0, 1.0), m.dishM); d.rotation.x = Math.PI; d.position.y = R * 1.0; yoke.add(d);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(R * Math.sin(1.0), R * 0.012, 4, 24), m.snow); rim.rotation.x = Math.PI / 2; rim.position.y = R * (1 - Math.cos(1.0)); yoke.add(rim);
        for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.4, rr = R * Math.sin(1.0), sx = Math.cos(a) * rr, sz = Math.sin(a) * rr, fy = R * 0.95, sy = R * (1 - Math.cos(1.0)), L = Math.hypot(rr, fy - sy); const st = new THREE.Mesh(new THREE.BoxGeometry(R * 0.012 + 0.15, L, R * 0.012 + 0.15), m.metal); st.position.set(sx / 2, (fy + sy) / 2, sz / 2); st.lookAt(0, fy + 100, 0); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-sx, fy - sy, -sz).normalize()); yoke.add(st); }
        const rec = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.05, R * 0.07, R * 0.12, 8), m.dark); rec.position.y = R * 0.97; yoke.add(rec);
        const hub = new THREE.Mesh(new THREE.BoxGeometry(R * 0.25, R * 0.12, R * 0.25), m.conc); hub.position.y = R * 0.04; yoke.add(hub);
        yoke.rotation.x = -0.5; o.userData.keep = true; o.userData.R = R; dyn.push(o); (tagged.dish = tagged.dish || []).push(o);
      } else if (p[0] === 'bell') {
        o = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.3, 1.7, 8), m.brass); o.position.set(p[1], p[2], p[3]); o.userData.keep = true; dyn.push(o); tagged.bell = [o];
      } else if (p[0] === 'wheel') {
        o = new THREE.Group(); o.position.set(p[1], p[2], p[3]);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(17, 0.35, 4, 24), m.metal); o.add(rim); const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 7, 8), m.dark); hub.rotation.x = Math.PI / 2; o.add(hub);
        const gondolas = [];
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * 6.283, sp = new THREE.Mesh(new THREE.BoxGeometry(0.25, 17, 0.25), m.metal); sp.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0); sp.rotation.z = a - Math.PI / 2; o.add(sp);
          const gd = new THREE.Group(); gd.position.set(Math.cos(a) * 17, Math.sin(a) * 17, 0); const gb = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2.4), i % 2 ? m.red : m.white); gb.position.y = -1.4; gd.add(gb); const gs = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 2.6), m.snow); gs.position.y = -0.2; gd.add(gs); o.add(gd); gondolas.push(gd);
          const b = Models.glowSprite(i % 2 ? 0xffd07a : 0xff7a5a, 3); b.position.set(Math.cos(a) * 17, Math.sin(a) * 17, 0.6); o.add(b); (tagged.bulb = tagged.bulb || []).push(b);
        }
        o.userData.gondolas = gondolas; o.userData.keep = true; dyn.push(o); tagged.wheel = [o];
      } else if (p[0] === 'carousel') {
        o = new THREE.Group(); o.position.set(p[1], p[2], p[3]);
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 2), i % 2 ? m.white : m.brass); h.position.set(Math.cos(a) * 7, 1.4, Math.sin(a) * 7); h.rotation.y = -a; o.add(h); const hs = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 1.6), m.snow); hs.position.set(Math.cos(a) * 7, 2.15, Math.sin(a) * 7); hs.rotation.y = -a; o.add(hs); const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7, 0.12), m.brass); pole.position.set(Math.cos(a) * 7, 3.5, Math.sin(a) * 7); o.add(pole); }
        o.userData.keep = true; dyn.push(o); tagged.carousel = [o];
      } else if (p[0] === 'sign') {
        const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8d4cc'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#8a2a22'; x.font = 'bold ' + (p[4].length > 16 ? 40 : 60) + 'px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p[4], 256, 66);
        o = new THREE.Mesh(new THREE.PlaneGeometry(p[5] || 13.6, p[6] || 3.4), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) })); o.position.set(p[1], p[2], p[3]); o.rotation.y = Math.PI; o.userData.ownTex = true; o.userData.keep = true;
      }
      if (o) g.add(o);
    }
    if (S.kind === 'station') {   // Schalenkreuz-Windmesser
      const an = new THREE.Group(); an.position.set(0, 9.2, 126);
      for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283, arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), m.metal); arm.position.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8); arm.rotation.y = -a; an.add(arm); const cup = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 3), m.dark); cup.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6); an.add(cup); }
      an.userData.keep = true; g.add(an); dyn.push(an); tagged.anem = [an];
    }
    g.userData.tick = (t, px, pz) => {
      const night = fx.night !== false;
      if (tagged.blink) for (const b of tagged.blink) b.visible = (t % 2.4) < 0.25;
      if (tagged.anem) tagged.anem[0].rotation.y = t * 5.5;
      if (tagged.strip) for (const s of tagged.strip) s.visible = night;
      if (tagged.apron) for (const s of tagged.apron) s.visible = night;
      if (tagged.reel) for (const q of tagged.reel) q.rotation.x = t * 1.3;
      if (tagged.dish) { const yw = Math.sin(t * 0.021) * 2.2, pt = -0.3 - 0.3 * Math.sin(t * 0.013); for (const d of tagged.dish) { d.rotation.y = yw * (d.userData.R > 50 ? 0.5 : 1); d.children[0].rotation.x = pt; } }
      if (tagged.bell) { const k = Math.max(0, 1 - (t - (fx.ring || -99)) / 6); tagged.bell[0].rotation.z = Math.sin((t - (fx.ring || 0)) * 5) * 0.5 * k; }
      if (tagged.candle) for (const w of tagged.candle) w.material = fx.lit ? m.win : m.wdark;
      if (tagged.candles) for (const c of tagged.candles) c.visible = !!fx.lit;
      if (tagged.stone) { const k = fx.awake ? Math.max(0, 1 - (t - fx.awake) / 40) : 0; for (const s of tagged.stone) { s.material.opacity = Math.min(1, (night ? 0.25 : 0.08) + k * 0.9 + 0.08 * Math.sin(t * 0.8 + s.position.x)); s.scale.setScalar(7 + k * 20); } if (tagged.core) { tagged.core[0].material.opacity = 0.15 + k * 0.85; tagged.core[0].scale.setScalar(30 + k * 90); } }
      if (S.kind === 'fair') {
        const on = !!fx.lit; if (tagged.bulb) for (const b of tagged.bulb) b.visible = on && ((t * 2 + b.position.x * 0.3) % 3 > 0.25);
        if (tagged.fair) for (const w of tagged.fair) w.material = on ? m.win : m.wdark;
        if (tagged.gen) tagged.gen[0].visible = on;
        if (on) { fx.wa = (fx.wa || 0) + 0.004; fx.ca = (fx.ca || 0) + 0.012; }
        const W = tagged.wheel[0]; W.rotation.z = fx.wa || 0; for (const gd of W.userData.gondolas) gd.rotation.z = -W.rotation.z;
        tagged.carousel[0].rotation.y = fx.ca || 0;
      }
    };
    return bakeStatic(g, dyn);
  }
  function siteBoxHit(S, lx, ly, lz, pad) {
    for (const p of S.parts) {
      if (p[0] === 'b' && p[9]) { const hw = (p[8] ? Math.max(p[1], p[3]) : p[1]) / 2 + pad, hd = (p[8] ? Math.max(p[1], p[3]) : p[3]) / 2 + pad; if (Math.abs(lx - p[5]) < hw && Math.abs(lz - p[7]) < hd && ly < p[6] + p[2] / 2 && ly > p[6] - p[2] / 2 - 2) return true; }
      else if (p[0] === 'c' && p[9]) { const lying = p[10] || p[11]; const rr = lying ? p[3] / 2 : Math.max(p[1], p[2]); if (Math.hypot(lx - p[6], lz - p[8]) < rr + pad && ly < p[7] + (lying ? p[1] : p[3] / 2) && ly > p[7] - (lying ? p[1] : p[3] / 2) - 2) return true; }
      else if (p[0] === 'dish') { const R = p[4], d = Math.hypot(lx - p[1], lz - p[3]); if (d < R * 0.16 + pad && ly < p[2]) return true; if (d < R * 0.9 && ly > p[2] && ly < p[2] + R * 1.1) return true; }
      else if (p[0] === 'wheel') { if (Math.hypot(lx - p[1], lz - p[3]) < 4 + pad && ly < p[2] + 18) return true; }
      else if (p[0] === 'carousel') { if (Math.hypot(lx - p[1], lz - p[3]) < 10.5 + pad && ly < 12) return true; }
    }
    return false;
  }
  // Fußgänger: ist (x,z) auf Hüfthöhe frei?
  function siteSolid(S, x, z) { const [lx, lz] = siteLocal(S, x, z); return siteBoxHit(S, lx, 0.8, lz, 0.3); }
  function siteHit(x, y, z) {
    for (const S of SITES) {
      if (Math.abs(x - S.x) > 900 || Math.abs(z - S.z) > 900 || y > S.h + (S.kind === 'radar' ? 260 : 150)) continue;
      const [lx, lz] = siteLocal(S, x, z); if (siteBoxHit(S, lx, y - S.h, lz, 0)) return 'site';
    }
    return null;
  }
  function planSites() {
    const rnd = (a, b) => hash2(a, b, 5151);
    let t = 0;
    for (const D of SITE_DEF) {
      let best = null;
      for (let k = 0; k < 900 && !best; k++, t++) {
        const x = -8000 + rnd(t, 1) * (BORDER + 2000), z = (rnd(t, 2) - 0.5) * 2 * (BORDER - 6000);
        if (Math.hypot(x - HOME.x, z - HOME.z) < 16000 || SITES.some((S) => Math.hypot(S.x - x, S.z - z) < 24000)) continue;
        const o = siteOK(x, z, 6000); if (!o) continue;
        let near = 1e9; for (const ap of AIRPORTS) near = Math.min(near, Math.hypot(ap.x - x, ap.z - z)); if (near < 9000) continue;
        for (let a = 0; a < 4 && !best; a++) {
          const S = { x, z, ang: rnd(t, 3) * 3.14 + a * 0.785, ext: D.ext };
          let lo = 1e9, hi = -1e9, sum = 0, n = 0, bad = false;
          const ni = Math.ceil((D.ext[1] - D.ext[0]) / 120), nj = Math.ceil((D.ext[3] - D.ext[2]) / 95);
          for (let i = 0; i <= ni && !bad; i++) for (let j = 0; j <= nj; j++) {
            const [wx, wz] = siteWorld(S, D.ext[0] + (D.ext[1] - D.ext[0]) * i / ni, D.ext[2] + (D.ext[3] - D.ext[2]) * j / nj), hh = heightAt(wx, wz);
            if (hh < LAKE + 3 || (RIVER.ready && distToRiver(wx, wz) < 160)) { bad = true; break; }
            if (TRACK.ready) { const tq = trackQuery(wx, wz); if (tq && tq.d < 140) { bad = true; break; } }
            const sq = segQuery(wx, wz); if (sq && sq.d < 90) { bad = true; break; }
            lo = Math.min(lo, hh); hi = Math.max(hi, hh); sum += hh; n++;
          }
          if (!bad && hi - lo < 65) best = Object.assign(S, { h: Math.round(sum / n * 10) / 10, kind: D.kind, name: D.name, id: 'site' + SITES.length, fx: {}, strip: D.strip, apron: D.apron || null, land: D.land || [-250, 0] });
        }
      }
      if (best) { best.parts = siteLayout(best); SITES.push(best); }
    }
  }

  /* ================= Der Bunker im Berg: Piste auf einer Terrasse, Portal, Tunnel, Halle; der Berg darüber bleibt (Deckel aus Gelände) ================= */
  const BUNKER = { ready: false, name: 'Site 12 – Secret Research Facility' };
  const BKD = { L0: -900, P: 0, T1: 450, H1: 675, tw: 37.5, hw: 75, th: 40, hh: 52, cell: CHUNK / SEG };
  function bkLocal(x, z) { const B = BUNKER, dx = x - B.x, dz = z - B.z; return [dx * B.ax + dz * B.az, dx * B.fx + dz * B.fz]; }   // lx quer, lz in Bahnrichtung (zum Berg)
  function bkWorld(lx, lz) { const B = BUNKER; return [B.x + lx * B.ax + lz * B.fx, B.z + lx * B.az + lz * B.fz]; }
  const bkCav = (lz) => lz < BKD.P ? 0 : lz < BKD.T1 ? BKD.tw : lz <= BKD.H1 ? BKD.hw : 0;            // halbe Breite des Hohlraums
  const bkTop = (lz) => BUNKER.h + (lz < BKD.T1 ? BKD.th : BKD.hh);
  function bunkerShape(h, x, z) {
    const B = BUNKER; if (Math.abs(x - B.x) > 1500 || Math.abs(z - B.z) > 1500) return h;
    const [lx, lz] = bkLocal(x, z);
    if (lz < BKD.P + 1) {                                                                         // Terrasse mit Piste, nach hinten und zur Seite auslaufend
      const ex = Math.max(0, Math.abs(lx) - 60), ez = Math.max(0, BKD.L0 - lz), d = Math.hypot(ex, ez);
      if (d < 220) h += (B.h - h) * (1 - sstep(0, 220, d));
      return h;
    }
    if (lz <= BKD.H1 + 1) { const w = bkCav(Math.min(lz, BKD.H1)); if (Math.abs(lx) <= w + 0.5) return B.h; }
    return h;
  }
  function bunkerKeep(x, z, m) { if (!BUNKER.ready || Math.abs(x - BUNKER.x) > 1600 || Math.abs(z - BUNKER.z) > 1600) return false; m = m || 0; const [lx, lz] = bkLocal(x, z); return lz > BKD.L0 - 40 - m && lz < BKD.H1 + 80 + m && Math.abs(lx) < (lz < BKD.P ? 45 : 160) + m; }
  function rawBk(x, z) { BUNKER.off = true; const h = heightAt(x, z); BUNKER.off = false; return h; }
  // Höhe des Gesteins über dem Hohlraum (Deckel): roh, aber nie unter der Decke
  function bkLidH(lx, lz, raw) { if (lz <= BKD.P + 0.5) return Math.abs(lx) <= BKD.tw + 0.5 ? Math.max(raw, bkTop(1) + 2) : null; return Math.max(raw, bkTop(lz) + 2); }
  function planBunker() {
    const rnd = (a, b) => hash2(a, b, 7373), C = BKD.cell;
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let best = null, bs = -1e9;
    for (let k = 0; k < 2600; k++) {
      const x = Math.round((-20000 + rnd(k, 1) * (BORDER + 6000)) / C) * C, z = Math.round(((rnd(k, 2) - 0.5) * 2 * (BORDER - 9000)) / C) * C;
      if (Math.abs(x) > BORDER - 6000 || coastU(x, z) < 1500) continue;
      if (Math.hypot(x - HOME.x, z - HOME.z) < 22000) continue;
      if (AIRPORTS.some((o) => Math.hypot(o.x - x, o.z - z) < 7000) || SITES.some((o) => Math.hypot(o.x - x, o.z - z) < 6000)) continue;
      if (SETTLE.some((o) => Math.hypot(o.x - x, o.z - z) < 4000)) continue;
      for (const [fx, fz] of dirs) {
        const ax = fz, az = -fx;                                                                   // quer zur Bahn
        const at = (lx, lz) => heightAt(x + lx * ax + lz * fx, z + lx * az + lz * fz);
        let lo = 1e9, hi = -1e9, sum = 0, n = 0, bad = false;
        for (let lz = BKD.L0; lz <= 0 && !bad; lz += 75) for (const lx of [-50, 0, 50]) {
          const wx = x + lx * ax + lz * fx, wz = z + lx * az + lz * fz, hh = heightAt(wx, wz);
          if (hh < LAKE + 4 || (RIVER.ready && distToRiver(wx, wz) < 160)) { bad = true; break; }
          if (TRACK.ready) { const tq = trackQuery(wx, wz); if (tq && tq.d < 140) { bad = true; break; } }
          const sq = segQuery(wx, wz); if (sq && sq.d < 90) { bad = true; break; }
          lo = Math.min(lo, hh); hi = Math.max(hi, hh); sum += hh; n++;
        }
        if (bad || hi - lo > 70) continue;
        const base = Math.round(sum / n);
        let minIn = 1e9; for (let lz = 75; lz <= BKD.H1 + 40; lz += 37.5) for (const lx of [-110, -55, 0, 55, 110]) minIn = Math.min(minIn, at(lx, lz) - base);
        if (minIn < BKD.hh + 30) continue;
        const sc = Math.min(minIn, 400) - (hi - lo) * 2 + rnd(k, 5) * 30;
        if (sc > bs) { bs = sc; best = { x, z, fx, fz, ax, az, h: base }; }
      }
    }
    if (!best) return;
    Object.assign(BUNKER, best, { ready: true, ang: Math.atan2(-best.fx, -best.fz) });
  }
  // Landen und Rollen: Piste draußen, Tunnel, Halle
  function bunkerPad(x, z) {
    const B = BUNKER; if (!B.ready || Math.abs(x - B.x) > 1500 || Math.abs(z - B.z) > 1500) return null;
    const [lx, lz] = bkLocal(x, z);
    if (lz > BKD.L0 && lz < BKD.P && Math.abs(lx) < 32) return B;
    if (lz >= BKD.P && lz < BKD.H1 - 2 && Math.abs(lx) < bkCav(lz) - 2) return B;
    return null;
  }
  function bunkerIn(x, z) { if (!BUNKER.ready) return null; const [lx, lz] = bkLocal(x, z); return lz > BKD.P && lz < BKD.H1 && Math.abs(lx) < bkCav(lz) ? { lx, lz } : null; }
  // Fels und Portal: alles im Deckelbereich außerhalb des Hohlraums ist massiv
  function bunkerHit(x, y, z) {
    const B = BUNKER; if (!B.ready || Math.abs(x - B.x) > 1300 || Math.abs(z - B.z) > 1300 || y > B.h + 900) return false;
    const [lx, lz] = bkLocal(x, z);
    if (lz > BKD.P - 4 && lz <= BKD.P && Math.abs(lx) < 115 && y < B.h + BKD.th + 34 && !(Math.abs(lx) < BKD.tw - 2 && y < B.h + BKD.th)) return true;   // Portalwand
    if (lz <= BKD.P || lz > BKD.H1 + 40 || Math.abs(lx) > BKD.hw + 40) return false;
    const inCav = lz < BKD.H1 && Math.abs(lx) < bkCav(lz) && y < bkTop(lz);
    if (inCav) return false;
    if (y > rawBk(x, z) + 2) return false;
    return y > heightAt(x, z) - 1;
  }
  function buildBunker() {
    const B = BUNKER, C = BKD.cell, g = new THREE.Group(), m = siteMats(), L = (c, ex) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, ex || {}));
    // 1) Deckel: die Geländezellen über dem Hohlraum noch einmal, mit den rohen Höhen (Weltkoordinaten)
    const pos = [], col = [], rk = [], c3 = [0, 0, 0];
    const gx0 = Math.floor((B.x - 900) / C), gx1 = Math.ceil((B.x + 900) / C), gz0 = Math.floor((B.z - 900) / C), gz1 = Math.ceil((B.z + 900) / C);
    const vH = new Map();
    const vert = (i, j) => { const key = i * 100003 + j; if (vH.has(key)) return vH.get(key); const x = i * C, z = j * C, [lx, lz] = bkLocal(x, z), sh = heightAt(x, z), raw = rawBk(x, z);
      let h = sh, chg = false; if (lz > BKD.P - 0.5 && lz <= BKD.H1 + C + 0.5 && Math.abs(lx) <= BKD.hw + C + 0.5) { const lh = bkLidH(lx, lz, raw); if (lh !== null) { h = lh; chg = Math.abs(h - sh) > 0.01; } }
      const r = [h, chg]; vH.set(key, r); return r; };
    const tri = (a, b, c) => {
      if (!a[3] && !b[3] && !c[3]) return;
      const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz) || 1;
      const mx = (a[0] + b[0] + c[0]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
      faceColor((a[1] + b[1] + c[1]) / 3, ny / len, mx, mz, hash2(Math.floor(mx), Math.floor(mz), 9), c3);
      for (const q of [a, b, c]) { pos.push(q[0] - B.x, q[1] + 0.15 - B.h, q[2] - B.z); col.push(c3[0], c3[1], c3[2]); rk.push(faceRock); }
    };
    for (let j = gz0; j < gz1; j++) for (let i = gx0; i < gx1; i++) {
      const V = (ii, jj) => { const [h, chg] = vert(ii, jj); return [ii * C, h, jj * C, chg]; };
      const A = V(i, j), Bv = V(i + 1, j), Cc = V(i, j + 1), D = V(i + 1, j + 1);
      if (!A[3] && !Bv[3] && !Cc[3] && !D[3]) continue;
      { const [, clz] = bkLocal((i + 0.5) * C, (j + 0.5) * C); if (clz < BKD.P) continue; }   // nur Zellen hinter dem Portal
      if ((i + j) & 1) { tri(A, Cc, Bv); tri(Bv, Cc, D); } else { tri(A, D, Bv); tri(A, Cc, D); }
    }
    if (pos.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('rock', new THREE.Float32BufferAttribute(rk, 1)); geo.computeBoundingSphere(); const lid = new THREE.Mesh(geo, terrainMat); lid.position.set(B.x, B.h, B.z); g.add(lid); }
    // 2) Bauwerk in Bahnkoordinaten
    const k = new THREE.Group(); k.position.set(B.x, B.h, B.z); k.rotation.y = B.ang; g.add(k);
    // Achtung: k schaut mit -z nach vorn; Bahnrichtung (zum Berg) ist lokal -z
    const conc = L(0x55585c), conc2 = L(0x3e4145), dark = L(0x15171a), rock = L(0x5a5752), yel = L(0xb89a3a), red = new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false });
    const bx = (w, h, d, mt, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, -z); k.add(o); return o; };   // z hier = lz
    const lampW = new THREE.MeshBasicMaterial({ color: 0xffe2b0, fog: false });
    // Piste draußen: Beton, Mittellinie, Kantenlichter
    { const st = new THREE.Mesh(new THREE.PlaneGeometry(56, -BKD.L0), m.strip); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.1, BKD.L0 / 2 * -1); k.add(st);
      for (let lz = BKD.L0 + 30; lz < -20; lz += 60) bx(1.2, 0.05, 18, L(0xe8e6e0), 0, 0.14, lz);
      for (let lz = BKD.L0 + 10; lz < 0; lz += 50) for (const sx of [-1, 1]) { const q = Models.glowSprite(0xffc070, 2.2); q.position.set(sx * 29, 0.8, -lz); k.add(q); } }
    // Portal: Betonwand mit Torausschnitt, Rahmen, Warnstreifen, offene Torflügel
    const PT = BKD.th + 34, TW = BKD.tw;
    bx(230 / 2 - TW, PT, 4, conc, -(TW + (115 - TW) / 2), PT / 2, BKD.P - 2); bx(230 / 2 - TW, PT, 4, conc, TW + (115 - TW) / 2, PT / 2, BKD.P - 2);
    bx(TW * 2, PT - BKD.th, 4, conc, 0, BKD.th + (PT - BKD.th) / 2, BKD.P - 2);
    bx(TW * 2 + 6, 3, 6, conc2, 0, BKD.th + 1.5, BKD.P - 3); for (const sx of [-1, 1]) bx(3, BKD.th, 6, conc2, sx * (TW + 1.5), BKD.th / 2, BKD.P - 3);
    for (let i = 0; i < 10; i++) bx(5, 1.2, 0.4, i % 2 ? dark : yel, -TW + 5 + i * (TW * 2 - 10) / 9, BKD.th - 2, BKD.P - 4.3);
    for (const sx of [-1, 1]) { const d = bx(TW, BKD.th - 2, 2.5, conc2, sx * (TW + TW / 2 + 4), (BKD.th - 2) / 2, BKD.P - 7); d.rotation.y = 0; }   // Torflügel zur Seite gefahren
    for (const sx of [-1, 1]) { const q = Models.glowSprite(0xff3a2a, 3); q.position.set(sx * (TW + 4), BKD.th + 4, -(BKD.P - 5)); k.add(q); }
    bx(46, 6, 1, dark, 0, BKD.th + 16, BKD.P - 4.2);                                               // Schild über dem Tor
    { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#1c1e21'; c.fillRect(0, 0, 512, 64);
      c.fillStyle = '#d8d2c0'; c.font = 'bold 34px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SITE 12', 256, 22); c.font = 'bold 15px "Courier New", monospace'; c.fillText('SECRET RESEARCH FACILITY', 256, 50);
      const tx = new THREE.CanvasTexture(cv); tx.magFilter = THREE.NearestFilter; const sg = new THREE.Mesh(new THREE.PlaneGeometry(45, 5.6), new THREE.MeshBasicMaterial({ map: tx, fog: true })); sg.position.set(0, BKD.th + 16, -(BKD.P - 4.75)); k.add(sg); }
    // Tunnel: Wände, Decke, Rippen, Deckenlampen, Bodenlinie
    const tL = BKD.T1 - BKD.P;
    for (const sx of [-1, 1]) bx(2, BKD.th, tL, conc, sx * (TW - 1), BKD.th / 2, BKD.P + tL / 2);
    bx(TW * 2, 2, tL, conc2, 0, BKD.th - 1, BKD.P + tL / 2);
    for (let lz = BKD.P + 20; lz < BKD.T1; lz += 40) { bx(TW * 2, 2.5, 2.5, dark, 0, BKD.th - 3, lz); for (const sx of [-1, 1]) bx(2.5, BKD.th, 2.5, dark, sx * (TW - 2.2), BKD.th / 2, lz);
      const q = Models.glowSprite(0xffe2b0, 3.5); q.position.set(0, BKD.th - 5, -lz); k.add(q); bx(4, 0.5, 1.2, lampW, 0, BKD.th - 4.4, lz); }
    { const fl = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2 - 2, tL), L(0x3a3c40)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.12, -(BKD.P + tL / 2)); k.add(fl);
      for (let lz = BKD.P + 10; lz < BKD.T1; lz += 30) bx(0.9, 0.05, 14, L(0xd8c870), 0, 0.16, lz); }
    // Halle: hoch, breit, Kranbahn, Lampenreihen, Werkbänke, abgedeckte Maschine (wird vom Spiel gefüllt)
    const hL = BKD.H1 - BKD.T1, HW = BKD.hw, HH = BKD.hh;
    for (const sx of [-1, 1]) bx(2, HH, hL, conc, sx * (HW - 1), HH / 2, BKD.T1 + hL / 2);
    bx(HW * 2, 2, hL, conc2, 0, HH - 1, BKD.T1 + hL / 2); bx(HW * 2, HH, 2, conc, 0, HH / 2, BKD.H1 - 1);
    for (const sx of [-1, 1]) bx(HW - TW, HH - BKD.th, 2, conc, sx * (TW + (HW - TW) / 2), BKD.th + (HH - BKD.th) / 2, BKD.T1 + 1);
    for (const sx of [-1, 1]) bx(HW - TW, BKD.th, 2, conc, sx * (TW + (HW - TW) / 2), BKD.th / 2, BKD.T1 + 1);
    { const fl = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 - 2, hL), L(0x404246)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.12, -(BKD.T1 + hL / 2)); k.add(fl); }
    for (const sx of [-1, 1]) bx(1.5, 1.5, hL - 6, dark, sx * (HW - 8), HH - 8, BKD.T1 + hL / 2);   // Kranbahn
    bx(HW * 2 - 16, 2, 3, yel, 0, HH - 9, BKD.T1 + 120);
    const hallLamps = [];
    for (let lz = BKD.T1 + 25; lz < BKD.H1 - 10; lz += 45) for (const lx of [-40, 0, 40]) { const q = Models.glowSprite(0xffe9c8, 5); q.position.set(lx, HH - 6, -lz); q.visible = false; k.add(q); hallLamps.push(q); bx(6, 0.6, 1.5, dark, lx, HH - 5.2, lz); }
    for (const [lx, lz] of [[-HW + 10, BKD.T1 + 40], [-HW + 10, BKD.T1 + 90], [HW - 10, BKD.T1 + 60], [HW - 10, BKD.T1 + 150]]) { bx(4, 1.1, 10, conc2, lx, 0.55, lz); bx(4.2, 0.2, 10.2, dark, lx, 1.15, lz); }
    for (const [lx, lz] of [[-HW + 6, BKD.H1 - 20], [HW - 6, BKD.H1 - 30], [-HW + 6, BKD.T1 + 160]]) for (let i = 0; i < 3; i++) bx(2.2, 2.2, 2.2, i % 2 ? L(0x4a5240) : L(0x5c5a46), lx + (i % 2) * 0.5, 1.1 + i * 2.2, lz + i * 0.3);
    const work = Models.glowSprite(0xffd8a0, 4); work.position.set(0, 3, -(BKD.H1 - 60)); k.add(work);   // eine Lampe brennt schon immer
    bx(0.6, 0.6, 0.6, red, HW - 3, 4, BKD.T1 + 6);
    // Forschungsecke an der Rückwand: Terminals, Aktenschränke, Tafel, Kartentisch, dazu Prüfstand und Kabel um die Maschine
    const reads = [], term = new THREE.MeshBasicMaterial({ color: 0x6aff9a }), paper = L(0xd8d2c0), steel = L(0x5a6066), board = L(0xe6e6e0);
    const rd = (key, o) => { reads.push({ key, o }); return o; };
    { const z0 = BKD.H1 - 14;
      for (const lx of [-52, -40]) { bx(9, 1.0, 4, steel, lx, 3.6, z0); for (const sx of [-1, 1]) bx(0.4, 3.6, 3.6, steel, lx + sx * 4.2, 1.8, z0); bx(2.4, 1.8, 0.3, dark, lx, 5.2, z0 + 1.2); bx(2.1, 1.4, 0.05, term, lx, 5.2, z0 + 1.0); }
      rd('log', bx(0.3, 0.3, 0.3, dark, -52, 4.2, z0 - 0.5));
      for (let i = 0; i < 4; i++) bx(2.6, 7, 3, steel, -66 + i * 2.8, 3.5, BKD.H1 - 4); rd('orders', bx(2.4, 0.15, 2.6, paper, -63.2, 7.1, BKD.H1 - 4.2));
      bx(16, 7, 0.4, board, -28, 9, BKD.H1 - 2.4); rd('board', bx(14, 5.6, 0.1, L(0xcfd2d4), -28, 9, BKD.H1 - 2.7));
      for (const [x, y, w] of [[-33, 10.5, 5], [-25, 8, 4], [-30, 7, 7]]) bx(w, 0.25, 0.05, dark, x, y, BKD.H1 - 2.8);
      bx(12, 1, 8, steel, -14, 3.6, z0 - 2); for (const [x, z] of [[-19.5, -5.5], [-8.5, -5.5], [-19.5, 1.5], [-8.5, 1.5]]) bx(0.5, 3.6, 0.5, steel, x, 1.8, z0 + z);
      rd('map', bx(11, 0.06, 7, L(0xb9c4b2), -14, 4.14, z0 - 2)); }
    rd('capture', bx(1.6, 0.1, 2.2, paper, -HW + 10, 1.3, BKD.T1 + 90));
    rd('diary', bx(1.2, 0.2, 1.6, L(0x6a4a30), HW - 10, 1.3, BKD.T1 + 60));
    for (const sx of [-1, 1]) { const zz = BKD.T1 + 130; bx(1, 9, 1, yel, sx * 16, 4.5, zz - 8); bx(1, 9, 1, yel, sx * 16, 4.5, zz + 8); bx(1, 1, 17, yel, sx * 16, 9, zz); bx(5, 0.3, 17, dark, sx * 14, 9, zz); }   // Arbeitsbühnen links und rechts
    for (let i = 0; i < 5; i++) bx(0.5, 0.5, 30 + i * 6, dark, -6 + i * 3, 0.3, BKD.T1 + 160 + i * 4);   // Kabelstränge zur Maschine
    { const zz = BKD.T1 + 205; bx(10, 4, 10, steel, 32, 2, zz); bx(5, 5, 9, dark, 32, 6.5, zz); bx(3.6, 3.6, 0.4, L(0x8a3a2a), 32, 6.5, zz - 4.7); }   // Triebwerksprüfstand
    g.userData.bunker = { k, hallLamps, reads, tarpAt: [0, 0, BKD.T1 + 130] };
    BUNKER.g = g;
    return bakeStaticSafe(g);
  }
  function bakeStaticSafe(g) { return g; }
  // Planung ohne Grafik (läuft sofort beim Laden): Fluss, Flughäfen, Steinbruch, Bahn
  function plan() {
    genRiver(); planAirports(); planFixed();
    const q = pickQuarry(); Q.x = q.x; Q.z = q.z; Q.h = q.h; Q.ang = hash2(Math.floor(q.x), Math.floor(q.z), 55) * 3.14; Q.ready = true;
    // Anordnung im Steinbruch (lokale Achsen: lx entlang der langen Grubenachse)
    const QS = Q.r / 2000;
    Q.QS = QS;
    Q.lay = {
      exc: { lx: 160 * QS, lz: -60 * QS, ry: -Math.PI / 2, S: 8.5 },      // ragt wie ein Berg aus der Grube
      spr: { lx: -1650 * QS, lz: 380 * QS, ry: Math.PI * 0.55, S: 4.6 },
      crusher: { lx: -2950 * QS, lz: 700 * QS, S: 4.4 },
      silos: { lx: -3080 * QS, lz: 330 * QS, S: 3.4 },
      station: { lx: -3350 * QS, lz: -260 * QS }
    };
    const W = (o) => { const c = Math.cos(Q.ang), sn = Math.sin(Q.ang); return [Q.x + o.lx * c + o.lz * sn, Q.z - o.lx * sn + o.lz * c]; };
    Q.W = W;
    genTrack(); finishTrack();
    for (const k of ['exc', 'spr']) { const o = Q.lay[k], [x, z] = W(o); o.y = heightAt(x, z); o.x = x; o.z = z; }
    planRefinery(); planSettlements(); planRoads(); planHighways(); planPOI(); planSites(); planBunker(); planHome();
  }
  // Die eigene Piste: abseits, aber nicht zu weit von Stillhaven; ruhiges Gelände, keine Straße, kein Dorf daneben
  function planHome() {
    const S = { len: 760, wid: 30, fi: 560, fo: 1150 };
    let best = null, bs = 1e12;
    for (let k = 0; k < 420; k++) {
      const a = hash2(k, 7, 9191) * 6.283, r = 10000 + hash2(k, 8, 9191) * 9000, x = HOME.x + Math.cos(a) * r, z = HOME.z + Math.sin(a) * r;
      if (coastU(x, z) < S.fo + 900 || Math.abs(x) > BORDER - 4000 || Math.abs(z) > BORDER - 4000) continue;
      const h = rawHeight(x, z, true); if (h < LAKE + 10 || h > 420) continue;
      if (RIVER.ready && distToRiver(x, z) < S.fo + 600) continue;
      if (TRACK.ready) { const tq = trackQuery(x, z); if (tq && tq.d < S.fo + 500) continue; }
      if (Q.ready && Math.hypot(x - Q.x, z - Q.z) < 9000) continue;
      if (AIRPORTS.some((o) => Math.hypot(o.x - x, o.z - z) < 8000) || SITES.some((o) => Math.hypot(o.x - x, o.z - z) < 7000)) continue;
      let sn = 1e9; for (const o of SETTLE) sn = Math.min(sn, Math.hypot(o.x - x, o.z - z)); if (sn < 3800) continue;
      const sq = segQuery(x, z); if (sq && sq.d < S.fo + 400) continue;
      let lakeN = 0; for (let q = 0; q < 8; q++) { const aa = q * 0.785; if (rawHeight(x + Math.cos(aa) * S.fo, z + Math.sin(aa) * S.fo, true) < LAKE + 3) lakeN++; } if (lakeN) continue;
      const sc = slopeAt(x, z, S.fi) * 3 + slopeAt(x, z, S.fo) + spireAdd(x, z) * 4 + Math.abs(r - 14000) * 0.002 - Math.min(sn, 9000) * 0.001;
      if (sc < bs) { bs = sc; best = { x, z, h }; }
    }
    if (!best) return;
    let ang = 0, av = 1e12;
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI, c = Math.cos(a), sn = -Math.sin(a); let v = 0; for (let t = -1; t <= 1; t += 0.25) v += Math.abs(rawHeight(best.x + c * S.len * 0.6 * t, best.z + sn * S.len * 0.6 * t, true) - best.h); if (v < av) { av = v; ang = a; } }
    AIRPORTS.push({ id: 'home', name: 'Lantern Field', size: 'strip', ring: 'own', own: true, len: S.len, wid: S.wid, fi: S.fi, fo: S.fo, mimic: null, gone: false, x: best.x, z: best.z, ang, h: Math.max(22, Math.min(420, best.h)), island: false });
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
    const tg = Models.buildTrack(T, { groundAt: heightAt, wagons, signals, portals: TRACK.portals, stations }); scene.add(tg); trackG = tg;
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
    if (!Q.ready || !Q.lay.exc.x) return false; const dx = x - Q.x, dz = z - Q.z; if (dx * dx + dz * dz > 11000 * 11000) return false;
    if (y > Q.h + 700) return false;
    if (excHit(Q.lay.exc, x, y, z) || excHit(Q.lay.spr, x, y, z)) return true;
    const [lx, lz] = qLocal(x, z), L = Q.lay, k = L.crusher.S / 2.2, ks = L.silos.S / 1.6;
    if (Math.abs(lx - L.crusher.lx) < 80 * k && Math.abs(lz - L.crusher.lz) < 60 * k && y < Q.h + 190 * k) return true;
    if (Math.abs(lx - (L.silos.lx + 40 * ks)) < 78 * ks && Math.abs(lz - (L.silos.lz - 30 * ks)) < 158 * ks && y < Q.h + 142 * ks) return true;
    return false;
  }
  function init(sc) {
    scene = sc;
    initShared(); initWater(); initFeatures();
  }

  plan();
  const setSnow = (k) => { SNOW_U.value = k; };
  const setGround = (k) => { GROUND_U.value = k; };
  return { SH, groveK, shW, shL, BUNKER, BKD, bunkerPad, bunkerIn, bunkerHit, bkLocal, bkWorld, settleSolid, iceAt, coastU, archH, setSnow, setGround, onRw2, refreshTerrain, SITES, siteNear, siteStrip, siteSolid, siteRoom, siteWorld, siteLocal, waterKind, settleNear, SETTLE, ROADS, HWYS, REFINERY, POI, hitWhat, segQuery, quarryK, init, update, RIVER, TRACK, Q, AIRPORTS, LIGHTHOUSE, TOWNS, ISL, apDist, waterAt, rainAt, seaCell, SEA_S, shipMimicNear, shipMimicsNear, stormProfile, PLATFORM, PLAT_S, MEGA, EXTRA, deckAt, waveAt, surfaceAt, platformHit, heightAt, meshHeight, mapHeight, biomeAt, coastX, BORDER, BIOMES: B, mimicNear, airportGroup, rebuildAirport, airportsNear, airportInCell, nearestAirport, hash2, fbm, CELL, CHUNK, FLAT_IN, LAKE, WATER_Y };
})();
