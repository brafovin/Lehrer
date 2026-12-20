'use strict';
/* FLEW BY – Welt: Gelände, Flughäfen, Wälder, Hütten, Gestalten */
const World = (function () {
  const CELL = 8000;       // Raster der Flughäfen
  const CHUNK = 600;       // Größe einer Geländekachel
  const SEG = 16;          // Zellen pro Kachel (low poly)
  const RAD = 4;           // Sichtradius in Kacheln
  const LAKE = 8;          // Eisfläche
  const FLAT_IN = 650, FLAT_OUT = 1500;

  let scene = null;
  const chunks = new Map();
  const apCache = new Map();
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
  const BORDER = 48000, SEA_H = 6, WATER_Y = 7.0;
  const MEGA = { x: -38000, z: -9000 };
  const PLAT_S = 2.2;
  const B = {
    forest: { x: 11500, z: -9500, r: 4300 },   // dichtes Waldgebiet
    fog: { x: -8500, z: 10500, r: 4400 },      // Nebelmoor
    spires: { x: -6500, z: -13500, r: 3400 },  // Zackengrat
    storm: { x: -38000, z: -9000, r: 7800 },   // Sturmmeer um die Megastruktur
    fog2: { x: 19000, z: 16000, r: 4300 },
    fog3: { x: 4000, z: -31000, r: 4600 },
    fog4: { x: 28000, z: -24000, r: 4200 },
    fog5: { x: -14000, z: 33000, r: 4500 },
    fog6: { x: -27000, z: 21000, r: 4800 },
    fog7: { x: 33000, z: 30000, r: 4000 }
  };
  function coastX(z) { return -15500 + 2300 * Math.sin(z / 5200 + 1) + 1500 * Math.sin(z / 1900) + (fbm(z * 0.00012 + 7, 3.3, 3) - 0.5) * 3500; }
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
    return { forest: regionK(B.forest, x, z), fog, spires: regionK(B.spires, x, z), storm: stormProfile(x, z) };
  }
  function spireAdd(x, z) {
    const k = regionK(B.spires, x, z);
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
    const hills = fbm(x * 0.0008, z * 0.0008, 4) * 150;
    const rg = 1 - Math.abs(2 * fbm(x * 0.00055 + 50, z * 0.00055 + 20, 4) - 1);
    const ridge = Math.pow(rg, 1.7) * 1050;
    let h = hills + m * ridge + 20 + (coarse ? 6 : fbm(x * 0.01, z * 0.01, 2) * 12);
    const lk = fbm(x * 0.0005 + 90, z * 0.0005 - 40, 3);
    if (lk < 0.37) h -= (0.37 - lk) * 700;
    const u = x - coastX(z);
    if (u < 0) return Math.max(-30, SEA_H + u * 0.05);        // Meeresgrund (Wasserfläche darüber)
    h = Math.max(h, LAKE);
    return LAKE + (h - LAKE) * sstep(0, 2300, u);            // flache Küste
  }
  function mapHeight(x, z) { const h = rawHeight(x, z, true); return h > LAKE + 1 ? h + spireAdd(x, z) : h; }
  function forestMask(x, z) { return fbm(x * 0.0016 + 300, z * 0.0016, 3); }

  /* ---------- Flughäfen ---------- */
  const NAME_A = ['Frost', 'Fog', 'Ice', 'Grey', 'Still', 'Cold', 'Raven', 'Wolf', 'Snow', 'Dark', 'Moon', 'Hollow', 'Ash', 'Winter', 'Pale', 'Empty'];
  const NAME_B = ['field', 'haven', 'watch', 'dale', 'moor', 'stone', 'mere', 'ridge', 'holm', 'bridge', 'grove', 'fall'];

  function airportInCell(i, j) {
    const key = i + ',' + j;
    if (apCache.has(key)) return apCache.get(key);
    let ap = null;
    const exists = (i === 0 && j === 0) || hash2(i, j, 7) < 0.55;
    if (exists) {
      let best = null, bh = 1e9;
      for (let k = 0; k < 10; k++) {
        let x, z;
        if (i === 0 && j === 0) {
          x = (0.1 + 0.35 * hash2(i, j, 10 + k * 2)) * CELL; z = (0.1 + 0.35 * hash2(i, j, 11 + k * 2)) * CELL;
        } else {
          x = (i + 0.18 + 0.64 * hash2(i, j, 10 + k * 2)) * CELL;
          z = (j + 0.18 + 0.64 * hash2(i, j, 11 + k * 2)) * CELL;
        }
        const h = rawHeight(x, z);
        const score = (h <= LAKE + 4 || Math.abs(x) > BORDER - 1500 || Math.abs(z) > BORDER - 1500) ? 1e8 : h;
        if (score < bh) { bh = score; best = { x, z, h }; }
      }
      if (bh >= 1e8) { apCache.set(key, null); return null; }
      const nm = NAME_A[Math.floor(hash2(i, j, 3) * NAME_A.length)] + NAME_B[Math.floor(hash2(i, j, 4) * NAME_B.length)];
      let mimic = null;
      if (!(i === 0 && j === 0) && hash2(i, j, 77) < 0.25) mimic = 'maw';
      ap = {
        id: key, mimic, gone: false, x: best.x, z: best.z,
        h: Math.min(150, Math.max(22, best.h)),
        ang: hash2(i, j, 5) * Math.PI,
        name: nm
      };
    }
    apCache.set(key, ap);
    return ap;
  }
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
    const i0 = Math.floor((x - range) / CELL), i1 = Math.floor((x + range) / CELL);
    const j0 = Math.floor((z - range) / CELL), j1 = Math.floor((z + range) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const ap = airportInCell(i, j);
      if (ap && Math.hypot(ap.x - x, ap.z - z) <= range) out.push(ap);
    }
    return out;
  }
  /* ---------- Fluss mit Staudamm, Steinbruch, stillgelegte Gleise ---------- */
  const RIVER = { pts: [], bed: [], w: [], wl: [], ready: false, dam: null, L: 0 };
  const RG = 1400, riverGrid = new Map();
  const Q = { x: 0, z: 0, r: 1000, h: 0, depth: 150, ang: 0, ready: false };
  const TRACK = { tiles: [], mapPts: [], ready: false };
  function genRiver() {
    const S = { x: 26000, z: -16000 }, cz = -9000, E = { x: coastX(cz) + 300, z: cz };
    const n = 140, dx = E.x - S.x, dz = E.z - S.z, L0 = Math.hypot(dx, dz), ux = dx / L0, uz = dz / L0, px = -uz, pz = ux;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, off = Math.sin(t * 15) * 380 + Math.sin(t * 6.3 + 1.2) * 900 * Math.sin(Math.PI * t);
      pts.push({ x: S.x + dx * t + px * off, z: S.z + dz * t + pz * off });
    }
    const id = Math.round(n * 0.42);
    const A = pts[id], B = pts[id + 1], sl = Math.hypot(B.x - A.x, B.z - A.z), fx = (B.x - A.x) / sl, fz = (B.z - A.z) / sl;
    pts.splice(id + 1, 0, { x: A.x + fx * 90, z: A.z + fz * 90 });
    const Hres = Math.max(150, rawHeight(A.x, A.z, true) + 28), bed = [], w = [], wl = [], rs = id - 9, m = pts.length;
    for (let i = 0; i < m; i++) {
      if (i <= id) {
        if (i >= rs) { bed.push(Hres - 15); w.push(i === rs ? 120 : 200); wl.push(Hres); }
        else { bed.push(Hres - 15 + (rs - i) * 3.6); w.push(55); wl.push(bed[i] + 2); }
      } else {
        let b = i === id + 1 ? Hres - 80 : Math.min(bed[i - 1] - 0.25, rawHeight(pts[i].x, pts[i].z, true) - 8);
        if (i >= m - 3) b = [8.4, 7.2, 6.0][i - (m - 3)];
        b = Math.max(b, i >= m - 3 ? 5.5 : 9.6);
        bed.push(b); w.push(i >= m - 3 ? 70 : 55); wl.push(Math.max(b + 2, i >= m - 3 ? 7.2 : 0));
      }
    }
    RIVER.pts = pts; RIVER.bed = bed; RIVER.w = w; RIVER.wl = wl; RIVER.id = id;
    const cx = (A.x + pts[id + 1].x) / 2, cz2 = (A.z + pts[id + 1].z) / 2;
    RIVER.dam = { x: cx, z: cz2, fx, fz, crest: Hres + 8, base: bed[id + 1] - 4, len: 720, thick: 70, ang: Math.atan2(-fx, fz) };   // lokale x-Achse quer zum Fluss
    // Raster
    for (let i = 0; i < m - 1; i++) {
      const P0 = pts[i], P1 = pts[i + 1], l = Math.hypot(P1.x - P0.x, P1.z - P0.z), steps = Math.max(1, Math.ceil(l / (RG / 2)));
      for (let s = 0; s <= steps; s++) {
        const x = P0.x + (P1.x - P0.x) * s / steps, z = P0.z + (P1.z - P0.z) * s / steps;
        for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
          const key = (Math.floor(x / RG) + ox + 200) * 1000 + (Math.floor(z / RG) + oz + 200);
          let lst = riverGrid.get(key); if (!lst) { lst = []; riverGrid.set(key, lst); }
          if (lst[lst.length - 1] !== i) lst.push(i);
        }
      }
    }
    RIVER.ready = true;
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
    return { d: bd, bed: RIVER.bed[bi] + (RIVER.bed[bi + 1] - RIVER.bed[bi]) * bt, w: RIVER.w[bi] + (RIVER.w[bi + 1] - RIVER.w[bi]) * bt, i: bi, t: bt };
  }
  function distToRiver(x, z) { const q = riverQuery(x, z); return q ? q.d - q.w : 1e9; }
  function pickQuarry() {
    const bz = [B.spires, B.fog, B.forest];
    let best = null, bs = 1e9;
    for (let gx = 8000; gx <= 38000; gx += 2500) for (let gz = -30000; gz <= 30000; gz += 2500) {
      if (Math.hypot(gx, gz) < 9000) continue;
      let bad = false;
      for (const r of bz) if (Math.hypot(gx - r.x, gz - r.z) < r.r + 2500) bad = true;
      if (bad) continue;
      const h = rawHeight(gx, gz, true); if (h < 170 || h > 430) continue;
      let sd = 0; for (let k = 0; k < 8; k++) { const a = k * 0.785; sd += Math.abs(rawHeight(gx + Math.cos(a) * 1500, gz + Math.sin(a) * 1500, true) - h); }
      let nearRiver = false; for (const p of RIVER.pts) if (Math.hypot(p.x - gx, p.z - gz) < 3000) { nearRiver = true; break; }
      let nearTrack = false; for (const p of TRACK.mapPts) if (Math.hypot(p[0] - gx, p[1] - gz) < 3200) { nearTrack = true; break; }
      if (nearRiver || nearTrack || airportsNear(gx, gz, 3000).length) continue;
      if (sd < bs) { bs = sd; best = { x: gx, z: gz, h }; }
    }
    return best || { x: 22000, z: 9000, h: 250 };
  }
  function genTrack() {
    const rv = RIVER.pts[Math.floor(RIVER.pts.length * 0.55)];
    const wp = [[coastX(-2000) + 1600, -2000], [-6000, -5200], [rv.x - 2500, rv.z + 1300], [rv.x, rv.z], [rv.x + 2600, rv.z + 1700], [30000, -5200], [BORDER - 1200, -9500]];
    const STEP = 26, pts = [];
    let carry = 0;
    for (let i = 0; i < wp.length - 1; i++) {
      const a = wp[i], b = wp[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      for (let d = carry; d < L; d += STEP) { const w = Math.sin((pts.length * STEP) * 0.0011) * 160 * Math.sin(Math.PI * Math.min(1, d / L)); pts.push([a[0] + ux * d - uz * w, a[1] + uz * d + ux * w]); }
      carry = ((Math.ceil((L - carry) / STEP)) * STEP) - (L - carry);
      if (carry >= STEP) carry = 0;
    }
    const tiles = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      tiles.push({ x: p[0], z: p[1], yaw: Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])), y: 0, river: false, skip: false });
    }
    TRACK.mapPts = pts.filter((_, i) => i % 55 === 0);
    TRACK.tiles = tiles; TRACK.pts = pts; TRACK.ready = false;
  }
  function finishTrack() {
    const tiles = TRACK.tiles;
    for (const t of tiles) {
      t.y = heightAt(t.x, t.z) + 0.45;
      const rq = riverQuery(t.x, t.z); t.river = !!(rq && rq.d < rq.w + 26);
      t.skip = (t.x - coastX(t.z) < 150) || Math.hypot(t.x - Q.x, t.z - Q.z) < Q.r * 1.25 || airportsNear(t.x, t.z, 700).some((a) => !a.sea);
    }
    // Brücken: Höhe zwischen den Ufern interpolieren
    for (let i = 0; i < tiles.length; i++) {
      if (!tiles[i].river) continue;
      let a = i; while (a > 0 && tiles[a].river) a--; let b = i; while (b < tiles.length - 1 && tiles[b].river) b++;
      a = Math.max(0, a - 3); b = Math.min(tiles.length - 1, b + 3);
      const ya = tiles[a].y, yb = tiles[b].y;
      for (let k = a; k <= b; k++) { const f = (k - a) / Math.max(1, b - a); tiles[k].y = ya + (yb - ya) * f + 3; tiles[k].bridge = true; }
      tiles[a].bridgeEdge = tiles[b].bridgeEdge = true; i = b;
    }
    for (let i = 0; i < tiles.length; i++) { const n = tiles[Math.min(tiles.length - 1, i + 1)]; tiles[i].pitch = Math.atan2(n.y - tiles[i].y, 26) * 0.9; }
    TRACK.ready = true;
  }

  function heightWith(x, z, aps) {
    let h = rawHeight(x, z);
    if (h > LAKE + 1) h += spireAdd(x, z);
    if (RIVER.ready) {
      const rq = riverQuery(x, z);
      if (rq) { const ll = rq.d - rq.w; if (ll <= 0) h = rq.bed; else if (ll < 900) { const bank = rq.bed + ll * 0.16, f = 1 - sstep(450, 900, ll); h += (Math.max(h, bank) - h) * f; } }
    }
    if (Q.ready) {
      const dq = Math.hypot(x - Q.x, z - Q.z);
      if (dq < Q.r * 1.8) { const s2 = 1 - sstep(Q.r * 1.15, Q.r * 1.8, dq); h += (Q.h - h) * s2; if (dq < Q.r * 1.05) { const raw = Q.depth * (1 - sstep(0.15 * Q.r, 0.98 * Q.r, dq)); h -= Math.floor(raw / 22 + 0.5) * 22; } }
    }
    for (let k = 0; k < aps.length; k++) {
      const ap = aps[k];
      if (ap.mimic === 'illusion' || ap.sea) continue;
      const d = Math.hypot(x - ap.x, z - ap.z);
      if (d < FLAT_OUT) {
        const s = 1 - sstep(FLAT_IN, FLAT_OUT, d);
        h += (ap.h - h) * s;
      }
    }
    return h;
  }
  function heightAt(x, z) { return heightWith(x, z, airportsNear(x, z, FLAT_OUT + 10)); }
  function nearestAirport(x, z, range, incl) {
    let best = null, bd = range || 1e9;
    for (const ap of airportsNear(x, z, Math.min(range || 12000, 12000))) {
      if (ap.mimic && !incl) continue;
      const d = Math.hypot(ap.x - x, ap.z - z);
      if (d < bd) { bd = d; best = ap; }
    }
    return best ? { ap: best, d: bd } : null;
  }

  /* ---------- Farben ---------- */
  function faceColor(avgH, ny, x, z, rnd, out) {
    let r, g, b;
    const v = 0.94 + rnd * 0.12;
    const fk = regionK(B.forest, x, z), sk = regionK(B.spires, x, z), cu = x - coastX(z);
    if (Q.ready && Math.hypot(x - Q.x, z - Q.z) < Q.r * 1.5) { const qv = 0.92 + rnd * 0.16; out[0] = 0.5 * qv; out[1] = 0.48 * qv; out[2] = 0.46 * qv; if (ny < 0.6) { out[0] = 0.36 * qv; out[1] = 0.34 * qv; out[2] = 0.33 * qv; } return; }
    if (avgH < 7.3 && cu < 30) { out[0] = 0.12; out[1] = 0.3; out[2] = 0.38; return; }                 // Meeresgrund (unter Wasser)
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
    const aps = airportsNear(x0 + CHUNK / 2, z0 + CHUNK / 2, CHUNK * 0.75 + FLAT_OUT);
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
    const fkc = regionK(B.forest, x0 + CHUNK / 2, z0 + CHUNK / 2), ntree = 34 + Math.floor(190 * fkc);
    for (let k = 0; k < ntree; k++) {
      const x = x0 + hash2(cx * 1000 + k, cz, 21) * CHUNK, z = z0 + hash2(cx, cz * 1000 + k, 22) * CHUNK;
      const fkx = fkc > 0.05 ? regionK(B.forest, x, z) : 0;
      if (fkx < 0.12 && forestMask(x, z) < 0.5) continue;
      if (fkx >= 0.12 && hash2(cx * 1000 + k, cz, 25) > 0.25 + fkx * 0.75) continue;
      const h = heightWith(x, z, aps);
      if (h < LAKE + 2 || h > 540) continue;
      if (RIVER.ready && riverQuery(x, z) && distToRiver(x, z) < 120) continue;
      if (Q.ready && Math.hypot(x - Q.x, z - Q.z) < Q.r * 1.7) continue;
      let ok = true;
      for (const ap of aps) if (ap.mimic !== 'illusion' && Math.hypot(ap.x - x, ap.z - z) < FLAT_IN + 120) { ok = false; break; }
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
      for (const ap of aps) if (Math.hypot(ap.x - x, ap.z - z) < FLAT_IN + 200) ok = false;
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
      for (const ap of aps) if (Math.hypot(ap.x - x, ap.z - z) < FLAT_IN + 100) ok = false;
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
      for (const ap of aps) if (ap.mimic !== 'illusion' && Math.hypot(ap.x - x, ap.z - z) < FLAT_IN + 150) ok = false;
      if (ok) {
        const w = Models.buildWreck(cx * 7919 + cz * 104729); w.position.set(x, h - 0.5, z); w.rotation.y = hash2(cx, cz, 64) * 6.28;
        scene.add(w); chunk.extras.push(w);
      }
    }
    // Kleine Ortschaft
    if (hash2(cx, cz, 51) < 0.045) {
      const vx = x0 + (0.3 + hash2(cx, cz, 52) * 0.4) * CHUNK, vz = z0 + (0.3 + hash2(cx, cz, 53) * 0.4) * CHUNK;
      const vh = heightWith(vx, vz, aps);
      let ok = vh > LAKE + 2 && vh < 380;
      for (const ap of aps) if (ap.mimic !== 'illusion' && Math.hypot(ap.x - vx, ap.z - vz) < FLAT_IN + 300) ok = false;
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

  function update(px, pz, t, force) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    const need = [];
    for (let dz = -RAD; dz <= RAD; dz++) for (let dx = -RAD; dx <= RAD; dx++) {
      if (dx * dx + dz * dz > (RAD + 0.6) * (RAD + 0.6)) continue;
      const key = (pcx + dx) + ',' + (pcz + dz);
      if (!chunks.has(key)) need.push([dx * dx + dz * dz, pcx + dx, pcz + dz, key]);
    }
    need.sort((a, b) => a[0] - b[0]);
    const budget = force ? 9999 : 2;
    for (let i = 0; i < need.length && i < budget; i++) chunks.set(need[i][3], buildChunk(need[i][1], need[i][2]));
    for (const key of Array.from(chunks.keys())) {
      const [cx, cz] = key.split(',').map(Number);
      if (Math.abs(cx - pcx) > RAD + 1 || Math.abs(cz - pcz) > RAD + 1) disposeChunk(key);
    }
    // Flughäfen
    const near = airportsNear(px, pz, 4300);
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
    const dmd = RIVER.dam ? Math.hypot(px - RIVER.dam.x, pz - RIVER.dam.z) : 1e9;
    if (dmd < 9000 && !damGroup) { damGroup = Models.buildDam(RIVER.dam); scene.add(damGroup); } else if (dmd >= 9000 && damGroup) { scene.remove(damGroup); damGroup = null; }
    if (damGroup) damGroup.userData.tick(t);
    const qd = Math.hypot(px - Q.x, pz - Q.z);
    if (qd < 9000 && !quarryGroup) { quarryGroup = Models.buildQuarry(Q, heightAt); scene.add(quarryGroup); } else if (qd >= 9000 && quarryGroup) { scene.remove(quarryGroup); quarryGroup = null; }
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
  function surfaceAt(x, z) { return x - coastX(z) < 0 ? WATER_Y + waveAt(x, z, waveT) : heightAt(x, z); }
  function initWater() {
    const wg = new THREE.PlaneGeometry(WSIZE, WSIZE, WSEG, WSEG); wg.rotateX(-Math.PI / 2);
    wBase = wg.attributes.position.array.slice();
    wg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wBase.length), 3));
    water = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, specular: 0xb8dcf0, shininess: 80, flatShading: true }));
    water.frustumCulled = false; scene.add(water);
    PLATFORM.x = coastX(PLATFORM.z) - 3300;
    initExtras();
  }
  const WC0 = [0.23, 0.53, 0.66], WC1 = [0.07, 0.15, 0.2];
  function updateWater(px, pz, t) {
    waveT = t;
    const S = WSIZE / WSEG, ox = Math.round(px / S) * S, oz = Math.round(pz / S) * S;
    water.position.set(ox, 0, oz);
    const a = water.geometry.attributes.position.array, col = water.geometry.attributes.color.array;
    for (let i = 0; i < a.length; i += 3) {
      const wx = ox + wBase[i], wz = oz + wBase[i + 2], s = stormProfile(wx, wz), w = waveAt(wx, wz, t);
      a[i + 1] = WATER_Y + w;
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
    if (x - coastX(z) < -1100 && Math.abs(x) < BORDER - 1500 && Math.abs(z) < BORDER - 1500 && Math.hypot(x - MEGA.x, z - MEGA.z) > 9500 && Math.hypot(x - PLATFORM.x, z - PLATFORM.z) > 800) {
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
  function buildRiverMesh() {
    const pts = RIVER.pts, m = pts.length, pos = [], idx = [];
    for (let i = 0; i < m; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const w = RIVER.w[i] * 0.94, y = RIVER.wl[i], nx = -tz, nz = tx;
      pos.push(pts[i].x + nx * w, y, pts[i].z + nz * w, pts[i].x - nx * w, y, pts[i].z - nz * w);
    }
    for (let i = 0; i < m - 1; i++) { const a = 2 * i, b = 2 * i + 1, c = 2 * i + 2, d = 2 * i + 3; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x4a8fae, specular: 0xb8dcf0, shininess: 70, flatShading: true, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; scene.add(mesh);
  }
  function initFeatures() {
    genRiver(); genTrack();
    const q = pickQuarry(); Q.x = q.x; Q.z = q.z; Q.h = q.h; Q.ang = hash2(Math.floor(q.x), Math.floor(q.z), 55) * 6.28; Q.ready = true;
    finishTrack();
    buildRiverMesh();
    const T = TRACK.tiles, wagons = [], signals = [];
    for (const f of [0.16, 0.33, 0.5, 0.71, 0.86]) {
      let i = Math.floor(T.length * f); while (i < T.length - 2 && (T[i].skip || T[i].bridge)) i++;
      const t = T[i]; wagons.push({ x: t.x + Math.cos(t.yaw) * 7.5, y: t.y - 0.6, z: t.z - Math.sin(t.yaw) * 7.5, rx: 0.1, ry: t.yaw + (f * 7 % 1 - 0.5) * 0.5, rz: 0.35 + (f * 5 % 1) * 0.5 });
    }
    for (let i = 40; i < T.length; i += 74) { const t = T[i]; if (t.skip || t.bridge) continue; signals.push({ x: t.x + Math.cos(t.yaw) * 6, y: t.y, z: t.z - Math.sin(t.yaw) * 6, ry: t.yaw, rz: (i % 3 - 1) * 0.5, tilt: (hash2(i, 3, 9) - 0.5) * 0.4 }); }
    const tg = Models.buildTrack(T, { groundAt: heightAt, wagons, signals }); scene.add(tg);
    Q.exY = heightAt(Q.x + Math.cos(Q.ang) * 330 + Math.sin(Q.ang) * -250, Q.z - Math.sin(Q.ang) * 330 + Math.cos(Q.ang) * -250);
  }
  function damHit(x, y, z) {
    const D = RIVER.dam; if (!D) return false;
    const dx = x - D.x, dz = z - D.z, c = Math.cos(D.ang), sn = Math.sin(D.ang), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    return Math.abs(lx) < D.len / 2 && Math.abs(lz) < D.thick / 2 + 12 && y < D.crest + 10 && y > D.base - 6;
  }
  function quarryHit(x, y, z) {
    if (!Q.ready) return false; const dx = x - Q.x, dz = z - Q.z; if (dx * dx + dz * dz > 1600 * 1600) return false;
    const c = Math.cos(Q.ang), sn = Math.sin(Q.ang), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    if (Math.abs(lx - 1217) < 56 && Math.abs(lz) < 166 && y < Q.h + 110) return true;
    if (Math.abs(lx - 1010) < 42 && Math.abs(lz + 150) < 32 && y < Q.h + 90) return true;
    if (Math.abs(lx - 330) < 105 && Math.abs(lz + 250) < 105 && y < Q.exY + 105) return true;
    return false;
  }
  function init(sc) {
    scene = sc;
    initShared(); initWater(); initFeatures();
  }

  return { init, update, RIVER, TRACK, Q, rainAt, seaCell, SEA_S, shipMimicNear, shipMimicsNear, stormProfile, PLATFORM, PLAT_S, MEGA, EXTRA, deckAt, waveAt, surfaceAt, platformHit, heightAt, mapHeight, biomeAt, coastX, BORDER, BIOMES: B, mimicNear, airportGroup, airportsNear, airportInCell, nearestAirport, hash2, fbm, CELL, CHUNK, FLAT_IN, LAKE };
})();
