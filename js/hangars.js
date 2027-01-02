'use strict';
/* FLEW BY – begehbare Hangars, Flugfeld-Ausstattung, die eigene Piste und die Schneeraupe.
   Koordinaten im Hangar: Ursprung Bodenmitte, das Tor liegt bei z = −d/2 (zur Piste), x quer.
   Statische Teile werden pro Material zu einem Mesh verschmolzen; Kollision als Rechtecke (x0, x1, z0, z1). */
const Hangars = (function () {
  const PI = Math.PI;
  const MC = new Map(), WARM = new THREE.Color(1, 0.82, 0.58);
  // Materialien: Lambert mit Nebel; innen leicht warm selbstleuchtend, damit die Halle nachts nach Licht aussieht
  function mat(c, o) {
    o = o || {};
    const k = (o.id || '') + c + '|' + (o.b ? 1 : 0) + '|' + (o.tex || '') + '|' + (o.op || 1) + '|' + (o.em || 0) + '|' + (o.nofog ? 1 : 0) + '|' + (o.add ? 1 : 0);
    if (MC.has(k)) return MC.get(k);
    let m;
    if (o.b) m = new THREE.MeshBasicMaterial({ color: c, fog: !o.nofog, transparent: !!o.op || !!o.add, opacity: o.op || 1, depthWrite: !o.op && !o.add, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    else {
      const t = o.tex ? Interiors.wornTex(o.tex) : null;
      m = new THREE.MeshLambertMaterial({ color: c, flatShading: true, side: THREE.DoubleSide, map: t, emissive: new THREE.Color(c).multiply(WARM).multiplyScalar(o.em || 0), emissiveMap: o.em && t ? t : null });
    }
    MC.set(k, m); return m;
  }
  function Builder() {
    const parts = new Map(), R = { solids: [], spots: [], floors: [], dyn: new THREE.Group(), base: null, lamps: [] };
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
    R.geo = (geo, c, o, x, y, z, rx, ry, rz, sx, sy, sz) => {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0); _s.set(sx || 1, sy || 1, sz || 1);
      _m.compose(_p, _q, _s); if (R.base) _m.premultiply(R.base); geo.applyMatrix4(_m);
      const g = geo.index ? geo.toNonIndexed() : geo, m = mat(c, o); if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g.attributes.position.array); return R;
    };
    R.box = (w, h, d, c, x, y, z, rx, ry, rz, o) => R.geo(new THREE.BoxGeometry(w, h, d), c, o, x, y, z, rx, ry, rz);
    // Schneekissen: runde Ecken, Kanten hängen weich herunter, oben leicht gewölbt (statt einer flachen Platte)
    R.snow = (w, h, d, c, x, y, z, rx, ry, rz, o) => { h = Math.max(h, 0.15); w += 0.05; d += 0.05; y += h * 0.25; const nx = Math.min(12, Math.max(3, Math.ceil(w / 0.3))), nz = Math.min(12, Math.max(3, Math.ceil(d / 0.3))), G = new THREE.BoxGeometry(w, h, d, nx, 1, nz), P = G.attributes.position;
      const hw = w / 2, hd = d / 2, r = Math.max(0.01, Math.min(h * 1.6, hw * 0.9, hd * 0.9)), ix = hw - r, iz = hd - r;
      for (let i = 0; i < P.count; i++) { let px = P.getX(i), py = P.getY(i), pz = P.getZ(i); const top = py > 0;
        const ox = Math.max(0, Math.abs(px) - ix), oz = Math.max(0, Math.abs(pz) - iz), od = Math.hypot(ox, oz);
        if (od > r) { const k = r / od; px = Math.sign(px) * (ix + ox * k); pz = Math.sign(pz) * (iz + oz * k); }
        if (top) { const e = Math.min(1, Math.hypot(Math.max(0, Math.abs(px) - ix), Math.max(0, Math.abs(pz) - iz)) / r); py = -h / 2 + h * Math.sqrt(Math.max(0.04, 1 - e * e)) + h * 0.7 * (1 - (px / hw) ** 2) * (1 - (pz / hd) ** 2); }
        P.setXYZ(i, px, py, pz); }
      return R.geo(G, c, o, x, y, z, rx, ry, rz); };
    R.cyl = (rt, rb, h, seg, c, x, y, z, rx, ry, rz, o) => R.geo(new THREE.CylinderGeometry(rt, rb, h, seg), c, o, x, y, z, rx, ry, rz);
    R.sph = (r, c, x, y, z, sx, sy, sz, o) => R.geo(new THREE.SphereGeometry(r, 8, 6), c, o, x, y, z, 0, 0, 0, sx, sy, sz);
    R.beam = (a, b, t, c, o) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); if (L < 1e-3) return R; const g = new THREE.BoxGeometry(t, L, t); _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(_q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return R.geo(g, c, o); };
    R.at = (x, y, z, ry, fn) => { const prev = R.base, B = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z); R.base = prev ? prev.clone().multiply(B) : B; fn(); R.base = prev; return R; };
    R.wp = (x, y, z) => { _v.set(x, y, z); if (R.base) _v.applyMatrix4(R.base); return [_v.x, _v.y, _v.z]; };
    const rect = (x0, x1, z0, z1) => { if (!R.base) return [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)];
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const [wx, , wz] = R.wp(x, 0, z); a = Math.min(a, wx); b = Math.max(b, wx); c = Math.min(c, wz); d = Math.max(d, wz); } return [a, b, c, d]; };
    const baseY = () => R.base ? R.base.elements[13] : 0;
    // Hindernis: Rechteck; mit yb/yt nur zwischen diesen Höhen (Geländer, Möbel auf der Empore); erhöht gebaute Möbel bekommen ihre Höhe von selbst
    R.solid = (x0, x1, z0, z1, yb, yt) => {
      const r = rect(x0, x1, z0, z1), by = baseY();
      if (yb === undefined && by > 0.05) { yb = by; yt = by + 2.6; } else if (yb !== undefined) { yb += by; yt += by; }
      if (yb !== undefined) { r.yb = yb; r.yt = yt; } R.solids.push(r); return R;
    };
    // begehbarer Boden auf Höhe y (Laufsteg, Empore)
    R.floor = (x0, x1, z0, z1, y) => { const r = rect(x0, x1, z0, z1), yy = y + baseY(); R.floors.push({ r, y0: yy, y1: yy, ax: 'x', a: r[0], b: r[1] }); return R; };
    // Treppe/Rampe: steigt von der Kante (sx, sz) zur Kante (ex, ez), von y0 auf y1; unter dem hohen Teil ist es fest
    R.ramp = (x0, x1, z0, z1, y0, y1, axis, up) => {
      const r = rect(x0, x1, z0, z1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const S = axis === 'x' ? R.wp(up > 0 ? x0 : x1, 0, mz) : R.wp(mx, 0, up > 0 ? z0 : z1), E = axis === 'x' ? R.wp(up > 0 ? x1 : x0, 0, mz) : R.wp(mx, 0, up > 0 ? z1 : z0);
      const ax = Math.abs(E[0] - S[0]) > Math.abs(E[2] - S[2]) ? 'x' : 'z', a = ax === 'x' ? S[0] : S[2], bb = ax === 'x' ? E[0] : E[2], by = baseY();
      R.floors.push({ r, y0: y0 + by, y1: y1 + by, ax, a, b: bb });
      // fest darunter: in Stücken, jedes knapp unter der Stufenhöhe seines tiefsten Punkts
      const n = 5; for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, yLo = y0 + (y1 - y0) * t0; if (yLo < 0.75) continue;
        const ca = a + (bb - a) * t0, cb = a + (bb - a) * t1, q = ax === 'x' ? [Math.min(ca, cb), Math.max(ca, cb), r[2], r[3]] : [r[0], r[1], Math.min(ca, cb), Math.max(ca, cb)]; q.yb = by - 1; q.yt = by + yLo - 0.12 - Math.abs(y1 - y0) / (Math.abs(bb - a) || 1) * 0.45; R.solids.push(q); }
      return R;
    };
    R.sbox = (w, h, d, c, x, y, z, o) => { R.box(w, h, d, c, x, y, z, 0, 0, 0, o); return R.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2); };
    R.spot = (o) => { const [x, y, z] = R.wp(o.x, o.y || 0, o.z); o.x = x; o.z = z; o.y = y; R.spots.push(o); return o; };
    R.glows = [];
    R.glow = (col, size, x, y, z) => { const s = Models.glowSprite(col, size); s.position.set(...R.wp(x, y, z)); s.userData.sz = size; R.dyn.add(s); R.glows.push(s); return s; };
    R.lamp = (x, y, z) => { R.lamps.push(R.wp(x, y, z)); return R; };
    R.add = (o) => { if (R.base) { o.applyMatrix4(R.base); } R.dyn.add(o); return o; };
    R.done = () => {
      const grp = new THREE.Group();
      for (const [m, arrs] of parts) {
        let n = 0; for (const a of arrs) n += a.length;
        const all = new Float32Array(n); let o = 0; for (const a of arrs) { all.set(a, o); o += a.length; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(all, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); if (m.map) Interiors.projUV(g, 0.5);
        const mm = R.ao && m.isMeshLambertMaterial && !m.transparent ? aoShade(g, m, R.floors) : m;
        const me = new THREE.Mesh(g, mm); if (m.transparent) me.renderOrder = 3; grp.add(me);
      }
      grp.add(R.dyn); grp.userData.glows = R.glows; R.group = grp; return R;
    };
    return R;
  }
  // Schattierung: senkrechte Flächen werden zum Boden hin dunkler (Kontaktschatten), Unterseiten etwas dunkler, oben ein Hauch Himmelslicht
  const AOC = new Map();
  function aoShade(g, m, floors) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, col = new Float32Array(n * 3);
    const lum = m.color.r * 0.3 + m.color.g * 0.55 + m.color.b * 0.15, st = lum > 0.8 ? 0.35 : 1;   // Schnee streut Licht: kaum Kontaktschatten
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ny = N[i * 3 + 1];
      let fy = 0; for (const f of floors) { const r = f.r; if (f.y0 <= y + 0.02 && f.y0 > fy && x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]) fy = f.y0; }
      const d = Math.max(0, y - fy); let k;
      if (ny > 0.7) k = 1.0; else if (ny < -0.7) k = 0.78;
      else { const t = Math.min(1, d / 1.1); k = 0.6 + 0.4 * t * t * (3 - 2 * t); k *= 1 + Math.min(0.08, Math.max(0, d - 2) * 0.012); }
      k = 1 - (1 - k) * st; col[i * 3] = k; col[i * 3 + 1] = k * 0.985; col[i * 3 + 2] = k * (0.97 + 0.03 * k); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    let m2 = AOC.get(m); if (!m2) { m2 = m.clone(); m2.vertexColors = true; AOC.set(m, m2); } return m2;
  }
  // Beschriftung als Canvas-Textur (bleibt im Nebel)
  const TXC = new Map();
  function textMat(text, fg, bg, font, w, h, fog) {
    const k = text + fg + bg + font + w + h; if (TXC.has(k)) return TXC.get(k);
    const c = document.createElement('canvas'); c.width = w || 256; c.height = h || 64; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    let fs = Math.floor(c.height * 0.62); g.font = 'bold ' + fs + 'px ' + font; while (g.measureText(text).width > c.width * 0.9 && fs > 8) { fs--; g.font = 'bold ' + fs + 'px ' + font; }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.MeshLambertMaterial({ map: t, emissive: 0x4a3a28, emissiveMap: t, fog: fog !== false }); TXC.set(k, m); return m;
  }
  function sign(b, text, x, y, z, ry, w, sty) {
    const S = { yard: ['#f0e6cc', '#2a2a2a', 'Arial Black, Arial'], dark: ['#e8dcc0', '#1e2226', 'Courier New, monospace'], warn: ['#1a1a1a', '#d9b02a', 'Arial Black, Arial'], red: ['#f4ece0', '#8a2a20', 'Arial Black, Arial'], green: ['#e8f0e0', '#2f5a3a', 'Arial, sans-serif'], wood: ['#f0dcae', '#5a3a22', 'Georgia, serif'] }[sty || 'dark'];
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), textMat(text, S[0], S[1], S[2])); me.position.set(x, y, z); me.rotation.y = ry || 0; return b.add(me);
  }
  // Plakate: einfache Grafiken (Flugzeug-Silhouette, Berge, Pfeil) ohne Text-Lastigkeit
  const PST = new Map();
  function posterMat(kind) {
    if (PST.has(kind)) return PST.get(kind);
    const c = document.createElement('canvas'); c.width = 96; c.height = 128; const g = c.getContext('2d');
    const P = {
      plane: ['#2f4a6a', '#e8d6a8', 'FLY NORTH'], hills: ['#d8c8a8', '#4a5a6a', 'VISIT THE FJORDS'], safety: ['#d9b02a', '#1a1a1a', 'FOD CHECK'], sun: ['#e8b070', '#7a3a2a', 'REMEMBER THE SUN'],
      fish: ['#7aa0b0', '#f0ead8', 'GULL HARBOUR'], map: ['#e8e0c8', '#6a4a2a', ''], cal: ['#f0ece4', '#a02a20', ''], pin: ['#c8d8e0', '#3a2a2a', 'WREN C-72']
    }[kind] || ['#888', '#222', ''];
    g.fillStyle = P[0]; g.fillRect(0, 0, 96, 128); g.fillStyle = P[1];
    if (kind === 'plane' || kind === 'pin') { g.fillRect(18, 52, 60, 7); g.fillRect(44, 34, 7, 44); g.fillRect(14, 50, 8, 11); g.fillRect(36, 70, 22, 4); g.beginPath(); g.arc(78, 55, 5, 0, 6.3); g.fill(); }
    else if (kind === 'hills' || kind === 'fish') { g.beginPath(); g.moveTo(0, 96); g.lineTo(30, 46); g.lineTo(52, 76); g.lineTo(72, 40); g.lineTo(96, 96); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(30, 46); g.lineTo(38, 58); g.lineTo(22, 60); g.fill(); }
    else if (kind === 'safety') { for (let i = -128; i < 96; i += 18) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 9, 128); g.lineTo(i + 137, 0); g.lineTo(i + 128, 0); g.fill(); } g.fillStyle = P[0]; g.fillRect(10, 40, 76, 36); }
    else if (kind === 'sun') { g.beginPath(); g.arc(48, 64, 26, 0, 6.3); g.fill(); for (let k = 0; k < 12; k++) { const a = k * PI / 6; g.fillRect(48 + Math.cos(a) * 32 - 2, 64 + Math.sin(a) * 32 - 2, 4, 4); } }
    else if (kind === 'map') { g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 100); g.bezierCurveTo(30, 60, 60, 90, 86, 20); g.stroke(); g.fillStyle = '#a02a20'; for (const [x, y] of [[20, 88], [48, 74], [70, 48], [84, 24]]) { g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); } g.strokeStyle = 'rgba(80,110,150,.6)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 20 + i * 18); g.lineTo(96, 14 + i * 18); g.stroke(); } }
    else if (kind === 'cal') { g.fillStyle = '#a02a20'; g.fillRect(0, 0, 96, 26); g.fillStyle = '#333'; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) { g.fillRect(6 + q * 12.5, 34 + r * 17, 9, 12); } g.fillStyle = '#a02a20'; for (let r = 0; r < 4; r++) for (let q = 0; q < 7; q++) if ((r * 7 + q) < 23) { g.fillRect(7 + q * 12.5, 36 + r * 17, 7, 1.5); g.fillRect(7 + q * 12.5, 42 + r * 17, 7, 1.5); } }
    if (P[2]) { g.fillStyle = P[1]; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText(P[2], 48, 116); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    const m = new THREE.MeshLambertMaterial({ map: t, emissive: 0x3a2e22, emissiveMap: t }); PST.set(kind, m); return m;
  }
  function poster(b, kind, x, y, z, ry, s) { const me = new THREE.Mesh(new THREE.PlaneGeometry(0.75 * (s || 1), 1.0 * (s || 1)), posterMat(kind)); me.position.set(x, y, z); me.rotation.y = ry || 0; return b.add(me); }
  const rngOf = (seed) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  /* ---------- kleine Requisiten (Hangar-lokal, alles mit Kollision, wo man dagegen laufen würde) ---------- */
  const P = {
    drum(b, x, z, col) { b.cyl(0.3, 0.3, 0.9, 10, col, x, 0.45, z, 0, 0, 0, { em: 0.12, tex: 'metal' }); b.cyl(0.31, 0.31, 0.05, 10, 0x3a3a3a, x, 0.3, z); b.cyl(0.31, 0.31, 0.05, 10, 0x3a3a3a, x, 0.62, z); b.cyl(0.05, 0.05, 0.03, 6, 0x2a2a2a, x + 0.15, 0.92, z); b.solid(x - 0.32, x + 0.32, z - 0.32, z + 0.32); },
    crate(b, x, z, s, col, y) { s = s || 1; y = y || 0; b.box(s, s * 0.8, s, col || 0x8a6a42, x, y + s * 0.4, z, 0, 0, 0, { em: 0.12, tex: 'fab' }); for (const dx of [-0.48, 0.48]) b.box(0.06 * s, s * 0.82, 0.06 * s, 0x5a4228, x + dx * s, y + s * 0.4, z + 0.48 * s); b.box(s * 1.02, 0.06 * s, 0.06 * s, 0x5a4228, x, y + s * 0.4, z + 0.49 * s); if (!y) b.solid(x - s / 2, x + s / 2, z - s / 2, z + s / 2); },
    pallet(b, x, z, ry) { b.at(x, 0, z, ry, () => { b.box(1.2, 0.14, 1.0, 0x9a7a4a, 0, 0.07, 0, 0, 0, 0, { em: 0.1 }); P.crate(b, -0.28, -0.22, 0.52, 0x8a6a42, 0.14); P.crate(b, 0.28, 0.2, 0.5, 0x7a6a52, 0.14); P.crate(b, -0.2, 0.22, 0.46, 0x9a7a4a, 0.14); P.crate(b, 0.0, 0.0, 0.42, 0x6a5a3a, 0.62); b.solid(-0.6, 0.6, -0.5, 0.5); }); },
    tires(b, x, z, n) { for (let i = 0; i < n; i++) b.geo(new THREE.TorusGeometry(0.32, 0.13, 6, 12), 0x1c1d1f, { em: 0.06 }, x + (i % 2) * 0.03, 0.13 + i * 0.25, z, PI / 2, 0, 0); b.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45); },
    jerry(b, x, z, col, ry) { b.at(x, 0, z, ry || 0, () => { b.box(0.18, 0.46, 0.34, col || 0x6a2a20, 0, 0.23, 0, 0, 0, 0, { em: 0.12 }); b.box(0.06, 0.06, 0.2, 0x2a2a2a, 0, 0.5, 0.04); }); },
    extinguisher(b, x, y, z) { b.cyl(0.09, 0.09, 0.5, 8, 0xb02a1e, x, y, z, 0, 0, 0, { em: 0.2 }); b.box(0.08, 0.1, 0.14, 0x1a1a1a, x, y + 0.3, z); b.box(0.32, 0.32, 0.02, 0xc8382a, x, y + 0.55, z, 0, 0, 0, { em: 0.3 }); },
    chair(b, x, z, ry, col) { b.at(x, 0, z, ry, () => { b.box(0.46, 0.06, 0.46, col || 0x5a3a2a, 0, 0.46, 0, 0, 0, 0, { em: 0.12 }); b.box(0.46, 0.5, 0.06, col || 0x5a3a2a, 0, 0.74, 0.21, 0, 0, 0, { em: 0.12 }); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) b.box(0.04, 0.46, 0.04, 0x2a2a2a, dx, 0.23, dz); b.solid(-0.25, 0.25, -0.25, 0.25); }); },
    mug(b, x, y, z, col) { b.cyl(0.045, 0.04, 0.1, 8, col || 0xe8e0d0, x, y + 0.05, z, 0, 0, 0, { em: 0.2 }); },
    lampHang(b, x, y, z, h) {   // Industrieleuchte an Kette, warm
      b.box(0.02, h, 0.02, 0x2a2a2a, x, y - h / 2, z); b.cyl(0.12, 0.55, 0.38, 10, 0x3a4a3a, x, y - h - 0.12, z, 0, 0, 0, { em: 0.08 });
      b.sph(0.14, 0xfff0c8, x, y - h - 0.3, z, 1, 0.8, 1, { b: true }); b.glow(0xffd89a, 9, x, y - h - 0.6, z); b.lamp(x, y - h - 0.6, z);
    },
    heater(b, x, z) {   // Fassofen mit Rohr und Glut
      b.cyl(0.36, 0.36, 0.9, 10, 0x2a2826, x, 0.45, z, 0, 0, 0, { em: 0.05, tex: 'metal' }); b.box(0.3, 0.2, 0.03, 0xff7a2a, x, 0.4, z - 0.36, 0, 0, 0, { b: true });
      b.cyl(0.08, 0.08, 4.5, 8, 0x2a2826, x, 3.1, z); b.glow(0xff8a3a, 3.2, x, 0.45, z - 0.5); b.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
    },
    couch(b, x, z, ry, col) { b.at(x, 0, z, ry, () => { const C = col || 0x4a5a3a; b.box(2.0, 0.42, 0.85, C, 0, 0.21, 0, 0, 0, 0, { em: 0.12, tex: 'fab' }); b.box(2.0, 0.55, 0.22, C, 0, 0.62, 0.32, -0.12, 0, 0, { em: 0.12, tex: 'fab' }); for (const s of [-1, 1]) b.box(0.22, 0.6, 0.85, C, s * 0.95, 0.3, 0, 0, 0, 0, { em: 0.1, tex: 'fab' }); b.box(0.62, 0.12, 0.62, 0x6a5a40, -0.45, 0.48, -0.05, 0, 0, 0, { em: 0.12, tex: 'fab' }); b.box(0.62, 0.12, 0.62, 0x5a6a4a, 0.48, 0.48, -0.08, 0, 0, 0, { em: 0.12, tex: 'fab' }); b.solid(-1.05, 1.05, -0.45, 0.45); }); },
    rug(b, x, z, w, d, col, ry) { b.box(w, 0.02, d, col, x, 0.135, z, 0, ry || 0, 0, { em: 0.12, tex: 'fab' }); b.box(w - 0.3, 0.021, d - 0.3, new THREE.Color(col).multiplyScalar(0.75).getHex(), x, 0.137, z, 0, ry || 0, 0, { em: 0.1, tex: 'fab' }); },
    shelf(b, x, z, ry, w, rnd) {   // Regal mit Kisten, Dosen und Ölflaschen
      b.at(x, 0, z, ry, () => {
        for (const sx of [-w / 2, w / 2]) for (const sz of [-0.25, 0.25]) b.box(0.06, 2.4, 0.06, 0x3a5a7a, sx, 1.2, sz, 0, 0, 0, { em: 0.12 });
        for (let k = 0; k < 4; k++) { const y = 0.12 + k * 0.72; b.box(w, 0.04, 0.55, 0xa8a090, 0, y, 0, 0, 0, 0, { em: 0.12 }); b.box(w, 0.06, 0.04, 0xd9822a, 0, y, -0.27, 0, 0, 0, { em: 0.2 });
          let px = -w / 2 + 0.15; while (px < w / 2 - 0.3) { const r = rnd(), bw = 0.25 + r * 0.45, bh = 0.2 + rnd() * 0.4; if (r < 0.15) { b.cyl(0.06, 0.06, 0.25, 6, [0x2a5a8a, 0xb0802a, 0x3a6a3a][Math.floor(rnd() * 3)], px + 0.06, y + 0.15, -0.05, 0, 0, 0, { em: 0.15 }); px += 0.16; continue; } b.box(bw, bh, 0.4, [0x9a7a52, 0x8a6a42, 0xb09a72, 0x6a7a8a, 0x7a3a2a][Math.floor(rnd() * 5)], px + bw / 2, y + 0.02 + bh / 2, 0, 0, 0, 0, { em: 0.13, tex: 'fab' }); px += bw + 0.05; } }
        b.solid(-w / 2 - 0.05, w / 2 + 0.05, -0.32, 0.32);
      });
    },
    bench(b, x, z, ry, len, rnd) {   // Werkbank mit Lochwand, Schraubstock, Werkzeugen, Lampe
      b.at(x, 0, z, ry, () => {
        b.box(len, 0.08, 0.8, 0x7a5a3a, 0, 0.92, 0, 0, 0, 0, { em: 0.13, tex: 'fab' }); b.box(len - 0.1, 0.06, 0.7, 0x5a4a3a, 0, 0.25, 0, 0, 0, 0, { em: 0.1 });
        for (const sx of [-len / 2 + 0.08, len / 2 - 0.08]) for (const sz of [-0.33, 0.33]) b.box(0.07, 0.92, 0.07, 0x3a3a3a, sx, 0.46, sz);
        b.box(0.6, 0.6, 0.66, 0xa83a26, len / 2 - 0.45, 0.58, 0, 0, 0, 0, { em: 0.16, tex: 'metal' }); for (let k = 0; k < 3; k++) b.box(0.5, 0.03, 0.02, 0xd0d0c8, len / 2 - 0.45, 0.4 + k * 0.17, -0.34);
        b.box(len, 1.3, 0.04, 0x9a8a6a, 0, 1.75, 0.38, 0, 0, 0, { em: 0.12, tex: 'fab' });   // Lochwand
        for (let k = 0; k < Math.floor(len * 3); k++) { const tx = -len / 2 + 0.25 + k * 0.31, ty = 1.35 + rnd() * 0.8, kind = rnd(); if (kind < 0.4) { b.box(0.04, 0.32, 0.03, 0x4a4a4a, tx, ty, 0.35); b.box(0.12, 0.05, 0.03, 0x8a2a20, tx, ty - 0.18, 0.35); } else if (kind < 0.7) { b.box(0.03, 0.26, 0.03, 0x8a8a88, tx, ty, 0.35, 0, 0, 0.3); b.box(0.06, 0.1, 0.035, 0x2a4a8a, tx - 0.04, ty - 0.14, 0.35); } else { b.geo(new THREE.TorusGeometry(0.1, 0.02, 4, 10), 0x2a2a2a, {}, tx, ty, 0.35); } }
        b.box(0.18, 0.16, 0.28, 0x3a5a3a, -len / 2 + 0.5, 1.04, -0.1); b.box(0.05, 0.05, 0.36, 0x8a8a8a, -len / 2 + 0.5, 1.15, -0.1);   // Schraubstock
        b.box(0.3, 0.12, 0.2, 0xb08d4a, 0.3, 1.02, -0.05, 0, 0.4, 0, { em: 0.2 }); b.cyl(0.05, 0.05, 0.12, 6, 0x6a2a20, -0.4, 1.02, 0.05); b.box(0.5, 0.02, 0.35, 0xe8e0c8, -0.1, 0.97, -0.1, 0, 0.2, 0, { em: 0.25 });   // Teile, Dose, Zeichnung
        b.box(len * 0.8, 0.05, 0.12, 0x2a2a2a, 0, 2.5, 0.25); b.box(len * 0.75, 0.03, 0.08, 0xfff0c8, 0, 2.47, 0.25, 0, 0, 0, { b: true });
        b.solid(-len / 2, len / 2, -0.42, 0.42);
      });
    },
    toolchest(b, x, z, ry) { b.at(x, 0, z, ry, () => { b.box(0.9, 1.0, 0.5, 0xb02a1e, 0, 0.6, 0, 0, 0, 0, { em: 0.18, tex: 'metal' }); for (let k = 0; k < 6; k++) b.box(0.84, 0.02, 0.02, 0xd8d8d0, 0, 0.25 + k * 0.15, -0.26); for (const sx of [-0.38, 0.38]) for (const sz of [-0.18, 0.18]) b.cyl(0.05, 0.05, 0.05, 6, 0x1a1a1a, sx, 0.05, sz, PI / 2); b.solid(-0.47, 0.47, -0.27, 0.27); }); },
    compressor(b, x, z) { b.cyl(0.28, 0.28, 1.1, 10, 0xc8b030, x, 0.42, z, 0, 0, PI / 2, { em: 0.16 }); b.box(0.4, 0.3, 0.35, 0x3a3a3a, x + 0.1, 0.85, z); b.cyl(0.12, 0.12, 0.06, 8, 0x8a8a8a, x - 0.25, 0.82, z, PI / 2); b.geo(new THREE.TorusGeometry(0.2, 0.03, 4, 12), 0x1a1a1a, {}, x + 0.4, 0.85, z + 0.25); b.solid(x - 0.6, x + 0.6, z - 0.3, z + 0.3); },
    bottles(b, x, z) { for (const [dx, col] of [[0, 0x2a5a3a], [0.3, 0x5a5a5a]]) { b.cyl(0.11, 0.11, 1.3, 8, col, x + dx, 0.65, z, 0, 0, 0, { em: 0.12 }); b.cyl(0.04, 0.06, 0.15, 6, 0x8a7a3a, x + dx, 1.37, z); } b.box(0.6, 0.04, 0.3, 0x3a3a3a, x + 0.15, 0.04, z); b.solid(x - 0.15, x + 0.45, z - 0.15, z + 0.15); },
    engineStand(b, x, z, ry) { b.at(x, 0, z, ry, () => { b.box(0.08, 0.7, 0.08, 0x2a5a8a, -0.3, 0.35, 0); b.box(0.08, 0.7, 0.08, 0x2a5a8a, 0.3, 0.35, 0); b.box(0.9, 0.06, 0.7, 0x2a5a8a, 0, 0.05, 0); b.cyl(0.32, 0.36, 0.9, 9, 0x5a5e62, 0, 1.0, 0, PI / 2, 0, 0, { em: 0.12, tex: 'metal' }); for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; b.cyl(0.08, 0.08, 0.42, 6, 0x4a4e52, Math.cos(a) * 0.38, 1.0 + Math.sin(a) * 0.38, -0.1, 0, 0, a + PI / 2); } b.cyl(0.08, 0.08, 0.3, 6, 0x8a8a8a, 0, 1.0, -0.6, PI / 2); b.solid(-0.5, 0.5, -0.45, 0.45); }); },
    prop(b, x, z, ry) { b.at(x, 0, z, ry, () => { b.box(0.16, 2.3, 0.04, 0x6a4a2a, 0, 1.2, 0, 0.12, 0, 0, { em: 0.15 }); b.cyl(0.1, 0.1, 0.12, 8, 0x8a8a8a, 0, 1.2, 0.06, PI / 2); b.box(0.17, 0.25, 0.045, 0xd9b02a, 0, 2.25, -0.13, 0.12, 0, 0); }); },
    ladder(b, x, z, ry, h) { b.at(x, 0, z, ry, () => { for (const s of [-0.22, 0.22]) b.box(0.05, h, 0.05, 0xb8b8b0, s, h / 2, 0, -0.15, 0, 0, { em: 0.12 }); for (let k = 1; k < h / 0.3; k++) b.box(0.44, 0.03, 0.03, 0xb8b8b0, 0, k * 0.3, -Math.sin(0.15) * (k * 0.3 - h / 2)); }); },
    radio(b, x, y, z, ry) { b.at(x, y, z, ry, () => { b.box(0.42, 0.26, 0.2, 0x5a3a24, 0, 0.13, 0, 0, 0, 0, { em: 0.2 }); b.box(0.16, 0.16, 0.01, 0xd8c8a0, -0.1, 0.13, -0.101, 0, 0, 0, { em: 0.35 }); b.cyl(0.03, 0.03, 0.02, 8, 0x1a1a1a, 0.08, 0.15, -0.105, PI / 2); b.cyl(0.03, 0.03, 0.02, 8, 0x1a1a1a, 0.16, 0.15, -0.105, PI / 2); b.box(0.01, 0.4, 0.01, 0x8a8a8a, 0.15, 0.46, 0.05, 0, 0, -0.3); b.box(0.04, 0.04, 0.01, 0xffb040, 0.12, 0.06, -0.105, 0, 0, 0, { b: true }); }); },
    kettle(b, x, y, z) { b.cyl(0.08, 0.11, 0.18, 10, 0x8a8e90, x, y + 0.09, z, 0, 0, 0, { em: 0.2 }); b.box(0.02, 0.08, 0.12, 0x2a2a2a, x, y + 0.2, z); b.cyl(0.015, 0.02, 0.1, 5, 0x8a8e90, x + 0.11, y + 0.12, z, 0, 0, -0.8); },
    tug(b, x, z, ry) { b.at(x, 0, z, ry, () => { b.box(1.3, 0.55, 2.0, 0xd9b02a, 0, 0.55, 0, 0, 0, 0, { em: 0.12, tex: 'metal' }); b.box(1.0, 0.25, 0.6, 0x2a2a2a, 0, 0.95, 0.4); b.box(0.5, 0.06, 0.5, 0x3a3a3a, 0, 1.12, 0.4); b.box(0.04, 0.5, 0.04, 0x2a2a2a, 0, 1.25, -0.3); b.cyl(0.2, 0.2, 0.06, 10, 0x1a1a1a, 0, 1.5, -0.3, 0.5); for (const sx of [-0.62, 0.62]) for (const sz of [-0.65, 0.65]) b.cyl(0.28, 0.28, 0.24, 10, 0x1a1a1a, sx, 0.28, sz, 0, 0, PI / 2); b.box(0.16, 0.1, 0.8, 0x3a3a3a, 0, 0.3, -1.3); b.solid(-0.75, 0.75, -1.1, 1.1); }); },
    cones(b, x, z, n) { for (let i = 0; i < n; i++) { b.cyl(0.03, 0.17, 0.48, 8, 0xe0602a, x + i * 0.12, 0.25 + i * 0.07, z, 0, 0, 0, { em: 0.2 }); } b.box(0.38, 0.03, 0.38, 0x1a1a1a, x, 0.015, z); },
    chocks(b, x, z) { for (const dz of [0, 0.4]) b.box(0.5, 0.2, 0.25, 0xd9b02a, x, 0.1, z + dz, 0, 0, 0, { em: 0.15 }); b.box(0.04, 0.04, 0.5, 0x2a2a2a, x, 0.15, z + 0.2); },
    clock(b, x, y, z, ry) { b.at(x, y, z, ry, () => { b.cyl(0.2, 0.2, 0.05, 14, 0xf0ead8, 0, 0, 0, PI / 2, 0, 0, { em: 0.3 }); b.geo(new THREE.TorusGeometry(0.2, 0.025, 4, 14), 0x2a2a2a, {}, 0, 0, 0); b.box(0.02, 0.13, 0.01, 0x1a1a1a, 0, 0.05, -0.03); b.box(0.09, 0.02, 0.01, 0x1a1a1a, 0.04, 0, -0.03); }); },
    snowpile(b, x, z, w, d, h) { b.sph(1, 0xeef3f8, x, 0, z, w / 2, h, d / 2, { em: 0.05 }); },
    lightPost(b, x, z, h, col) { b.box(0.16, h, 0.16, 0x3a3e42, x, h / 2, z); b.box(0.9, 0.12, 0.3, 0x3a3e42, x + 0.4, h, z); b.box(0.5, 0.06, 0.24, 0xfff0c8, x + 0.65, h - 0.08, z, 0, 0, 0, { b: true }); b.glow(col || 0xffd89a, 11, x + 0.65, h - 0.5, z); b.solid(x - 0.15, x + 0.15, z - 0.15, z + 0.15); }
  };

  /* ---------- Fahrzeuge fürs Vorfeld ---------- */
  function truck(b, x, z, ry, kind) {
    if (Math.abs(x - CAFE.x) < 11 && Math.abs(z - CAFE.z) < 9) x = CAFE.x + (x > CAFE.x ? 15 : -15);   // nicht mitten ins Café parken
    b.at(x, 0, z, ry, () => {
      const cab = kind === 'fuel' ? 0xc8382a : kind === 'plow' ? 0xd9822a : kind === 'deice' ? 0x2a6a9a : 0x5a6a4a;
      b.box(2.3, 1.6, 2.0, cab, 0, 1.55, -2.8, 0, 0, 0, { tex: 'metal' }); b.box(2.25, 0.7, 0.05, 0x9ab0c0, 0, 1.95, -3.81, -0.08, 0, 0, { em: 0.15 });
      for (const s of [-1, 1]) b.box(0.05, 0.6, 1.1, 0x9ab0c0, s * 1.16, 1.95, -2.9); b.snow(2.4, 0.08, 2.1, 0xe8edf2, 0, 2.39, -2.8);
      b.box(2.4, 0.35, 6.6, 0x2a2a2a, 0, 0.65, -0.2);
      if (kind === 'fuel') { b.geo(new THREE.CylinderGeometry(1.05, 1.05, 4.6, 12), 0xd8d8d0, { tex: 'metal' }, 0, 1.85, 0.9, PI / 2); b.box(0.6, 0.5, 0.5, 0x3a3a3a, 0, 2.9, 0.4); b.snow(2.2, 0.06, 4.6, 0xe8edf2, 0, 2.92, 0.9, 0, 0, 0); b.geo(new THREE.TorusGeometry(0.3, 0.06, 4, 12), 0x1a1a1a, {}, 1.15, 1.4, 2.6, 0, PI / 2, 0); }
      else if (kind === 'plow') { b.box(2.3, 1.2, 3.8, 0x7a7e82, 0, 1.4, 1.2, 0, 0, 0, { tex: 'metal' }); b.snow(2.4, 0.08, 3.9, 0xe8edf2, 0, 2.05, 1.2); for (let k = 0; k < 5; k++) b.box(0.62, 1.1, 0.12, 0xd9b02a, -1.4 + k * 0.7, 0.75, -4.35 - Math.abs(k - 2) * 0.12, 0, (k - 2) * 0.15, 0, { tex: 'metal' }); b.box(3.2, 0.12, 0.2, 0x2a2a2a, 0, 0.2, -4.4); b.box(1.4, 0.2, 0.2, 0xff8a2a, 0, 2.45, -2.6, 0, 0, 0, { b: true }); }
      else if (kind === 'deice') { b.box(2.3, 1.4, 3.4, 0xe8e8e0, 0, 1.5, 1.4, 0, 0, 0, { tex: 'metal' }); b.beam([0, 2.2, 2.4], [0, 5.5, -0.5], 0.25, 0xd8d8d0); b.box(0.9, 0.8, 0.9, 0x2a6a9a, 0, 5.6, -0.7); b.snow(2.4, 0.08, 3.5, 0xe8edf2, 0, 2.24, 1.4); }
      else { b.box(2.3, 0.08, 4.0, 0x6a5a3a, 0, 0.9, 1.0); for (const s of [-1, 1]) b.box(0.06, 0.6, 4.0, 0x6a5a3a, s * 1.13, 1.2, 1.0); P.crate(b, 0, 1.0, 0.8, 0x8a6a42, 0.94); }
      for (const sz of [-2.8, 0.4, 1.9]) for (const s of [-1, 1]) b.cyl(0.48, 0.48, 0.36, 12, 0x1a1a1a, s * 1.05, 0.48, sz, 0, 0, PI / 2);
      for (const s of [-0.85, 0.85]) b.box(0.3, 0.2, 0.05, 0xfff0d0, s, 1.0, -3.82, 0, 0, 0, { b: true });
      b.solid(-1.3, 1.3, -4.5, 3.2);
    });
  }
  function baggage(b, x, z, ry, n) { b.at(x, 0, z, ry, () => { P.tug(b, 0, 0, 0); for (let i = 0; i < n; i++) { const cz = 2.4 + i * 2.6; b.box(1.4, 0.1, 2.0, 0x5a5e62, 0, 0.55, cz); for (const s of [-1, 1]) b.box(0.05, 0.9, 2.0, 0x8a8e90, s * 0.7, 1.0, cz); b.box(1.4, 0.05, 2.0, 0x3a6a8a, 0, 1.5, cz); P.crate(b, 0, cz - 0.4, 0.6, 0x9a7a52, 0.6); P.crate(b, 0.1, cz + 0.45, 0.5, 0x7a6a52, 0.6); for (const s of [-0.55, 0.55]) for (const sz of [-0.7, 0.7]) b.cyl(0.2, 0.2, 0.12, 8, 0x1a1a1a, s, 0.2, cz + sz, 0, 0, PI / 2); b.solid(-0.75, 0.75, cz - 1.05, cz + 1.05); } }); }

  /* ---------- die Halle ---------- */
  // S: { w, d, hW, style: 'steel'|'wood'|'home', name, num, seed }
  function build(S) {
    if (S.zep) return zeppelinHall(S);
    const b = Builder(), rnd = rngOf(S.seed || 7), w = S.w, d = S.d, hW = S.hW, wood = S.style === 'wood' || S.style === 'home';
    const seg = Math.max(2.6, w * 0.1), doorW = w - 2 * seg, doorH = Math.min(hW - 1.1, Math.max(5.2, hW - 1.2)), rise = d * 0.2;
    const EXT = S.style === 'home' ? 0x6a4a34 : wood ? 0x5a4636 : 0x59636d, RIB = S.style === 'home' ? 0x5a3c2a : wood ? 0x4a3828 : 0x4c555e;
    const LIN = S.style === 'home' ? (S.paint || 0x9a7a58) : wood ? 0x8a6a4a : 0x9a968c, TRU = wood ? 0x4a3a2c : 0x3d4650, FLOOR = S.style === 'home' ? 0x7a6a58 : S.display ? 0x67696c : 0x7b7a76, ROOF = S.style === 'steel' ? 0x6a737b : 0x3e4348;
    const em = S.style === 'home' ? { em: 0.16, tex: 'fab', id: 'paint' } : { em: 0.16, tex: wood ? 'fab' : 'metal' };
    S.doorW = doorW; S.doorH = doorH; S.seg = seg;
    const own = !!S.own || !!S.doors, home = !!S.own, px = doorW / 2 + seg / 2, PW = 1.2, PH = 2.3;   // Personaltür im rechten Torpfeiler (jede Halle mit Toren)
    // Torpfeiler vorn; rechts mit Türöffnung
    const pier = (s, z, th, c, o, inset) => { const x0 = doorW / 2 + (inset || 0), x1 = w / 2 - (inset || 0);
      if (!own || s < 0) { b.box(x1 - x0, hW, th, c, s * (x0 + x1) / 2, hW / 2, z, 0, 0, 0, o); return; }
      b.box(px - PW / 2 - x0, hW, th, c, (x0 + px - PW / 2) / 2, hW / 2, z, 0, 0, 0, o); b.box(x1 - px - PW / 2, hW, th, c, (px + PW / 2 + x1) / 2, hW / 2, z, 0, 0, 0, o);
      b.box(PW + 0.02, hW - PH, th, c, px, (hW + PH) / 2, z, 0, 0, 0, o); };
    // Außenhaut: Seiten, Rückwand, Torpfeiler, Sturz – mit Wellblech-Rippen
    const T = 0.22;
    b.box(T, hW, d, EXT, -w / 2, hW / 2, 0, 0, 0, 0, { tex: 'metal' }); b.box(T, hW, d, EXT, w / 2, hW / 2, 0, 0, 0, 0, { tex: 'metal' });
    b.box(w, hW, T, EXT, 0, hW / 2, d / 2, 0, 0, 0, { tex: 'metal' });
    for (const s of [-1, 1]) pier(s, -d / 2, T, EXT, { tex: 'metal' });
    b.box(doorW, hW - doorH, T, EXT, 0, (hW + doorH) / 2, -d / 2, 0, 0, 0, { tex: 'metal' });
    for (let x = -w / 2 + 0.6; x < w / 2; x += wood ? 0.9 : 1.1) { b.box(0.12, hW, 0.06, RIB, x, hW / 2, d / 2 + 0.13); if (own && Math.abs(x - px) < PW / 2 + 0.08) b.box(0.12, hW - PH - 0.1, 0.06, RIB, x, (hW + PH + 0.1) / 2, -d / 2 - 0.13); else if (Math.abs(x) > doorW / 2) b.box(0.12, hW, 0.06, RIB, x, hW / 2, -d / 2 - 0.13); else b.box(0.12, hW - doorH, 0.06, RIB, x, (hW + doorH) / 2, -d / 2 - 0.13); }
    for (let z = -d / 2 + 0.6; z < d / 2; z += wood ? 0.9 : 1.1) for (const s of [-1, 1]) b.box(0.06, hW, 0.12, RIB, s * (w / 2 + 0.13), hW / 2, z);
    b.solid(-w / 2 - 0.3, -w / 2 + 0.3, -d / 2, d / 2); b.solid(w / 2 - 0.3, w / 2 + 0.3, -d / 2, d / 2); b.solid(-w / 2, w / 2, d / 2 - 0.3, d / 2 + 0.3);
    for (const s of [-1, 1]) { if (own && s > 0) { b.solid(doorW / 2, px - PW / 2, -d / 2 - 0.3, -d / 2 + 0.3); b.solid(px + PW / 2, w / 2, -d / 2 - 0.3, -d / 2 + 0.3); } else b.solid(s * doorW / 2, s * w / 2, -d / 2 - 0.3, -d / 2 + 0.3); }
    // Tonnendach: Kreisbogen über die Tiefe, First parallel zum Tor
    const Rr = (d * d / 4 + rise * rise) / (2 * rise), ph = Math.asin((d / 2) / Rr), y0 = hW - Rr * Math.cos(ph);
    const arc = (r, c, o, t0, t1) => { const g = new THREE.CylinderGeometry(r, r, w + 0.5, 1, 1, true, PI / 2 - ph * t0, ph * (t0 + t1)); g.rotateZ(PI / 2); b.geo(g, c, o, 0, y0, 0); };
    { const g = new THREE.CylinderGeometry(Rr + 0.05, Rr + 0.05, w + 0.6, 22, 1, true, PI / 2 - ph, 2 * ph); g.rotateZ(PI / 2); b.geo(g, ROOF, { tex: 'metal' }, 0, y0, 0); }
    { const g = new THREE.CylinderGeometry(Rr + 0.18, Rr + 0.18, w + 0.4, 14, 1, true, PI / 2 - ph * 0.62, ph * 1.24); g.rotateZ(PI / 2); b.geo(g, 0xe8eef3, { em: 0.04 }, 0, y0, 0); }   // Schnee auf dem Dach
    { const g = new THREE.CylinderGeometry(Rr - 0.25, Rr - 0.25, w - 0.5, 22, 1, true, PI / 2 - ph, 2 * ph); g.rotateZ(PI / 2); b.geo(g, LIN, em, 0, y0, 0); }   // Dach innen
    // Giebel vorn und hinten (Bogensegment über der Wandkrone)
    { const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); for (let k = 0; k <= 16; k++) { const a = -ph + k / 16 * 2 * ph; sh.lineTo(Rr * Math.sin(a), Rr * Math.cos(a) - Rr * Math.cos(ph)); } sh.lineTo(d / 2, 0);
      for (const [xx, c, o] of [[-w / 2 - 0.02, EXT, { tex: 'metal' }], [w / 2 + 0.02, EXT, { tex: 'metal' }], [-w / 2 + 0.25, LIN, em], [w / 2 - 0.25, LIN, em]]) b.geo(new THREE.ShapeGeometry(sh), c, o, xx, hW, 0, 0, PI / 2, 0); }
    // Innenverkleidung (leicht warm), Stützen, Bogenbinder mit Zugband
    b.box(0.06, hW, d - 0.6, LIN, -w / 2 + 0.22, hW / 2, 0, 0, 0, 0, em); b.box(0.06, hW, d - 0.6, LIN, w / 2 - 0.22, hW / 2, 0, 0, 0, 0, em); b.box(w - 0.6, hW, 0.06, LIN, 0, hW / 2, d / 2 - 0.22, 0, 0, 0, em);
    for (const s of [-1, 1]) pier(s, -d / 2 + 0.22, 0.06, LIN, em, 0.15);
    b.box(doorW, hW - doorH, 0.06, LIN, 0, (hW + doorH) / 2, -d / 2 + 0.22, 0, 0, 0, em);
    if (!wood) for (let y = 1.4; y < hW; y += 2.2) for (const s of [-1, 1]) b.box(0.1, 0.14, d - 0.8, 0x7a7a70, s * (w / 2 - 0.3), y, 0, 0, 0, 0, { em: 0.12 });
    const nB = Math.max(3, Math.round(w / 7));
    for (let i = 0; i < nB; i++) {
      const x = -w / 2 + (i + 0.5) * w / nB;
      for (const s of [-1, 1]) { if (s < 0 && Math.abs(x) < doorW / 2 + 0.4) continue; b.box(0.32, hW, 0.32, TRU, x, hW / 2, s * (d / 2 - 0.45), 0, 0, 0, { em: 0.1 }); b.solid(x - 0.2, x + 0.2, s * (d / 2 - 0.45) - 0.2, s * (d / 2 - 0.45) + 0.2); }
      const pts = []; for (let k = 0; k <= 10; k++) { const a = -ph + k / 10 * 2 * ph; pts.push([x, y0 + (Rr - 0.6) * Math.cos(a), (Rr - 0.6) * Math.sin(a)]); }
      for (let k = 0; k < 10; k++) b.beam(pts[k], pts[k + 1], 0.26, TRU, { em: 0.1 });
      b.beam([x, hW - 0.4, -d / 2 + 0.5], [x, hW - 0.4, d / 2 - 0.5], 0.08, TRU); for (let k = 1; k < 10; k += 2) b.beam(pts[k], [x, hW - 0.4, pts[k][2]], 0.06, TRU);
    }
    // Boden: Beton mit Flecken, gelber Parkrahmen, Warnstreifen an der Torschwelle, Mittellinie
    b.box(w - 0.3, 0.12, d - 0.3, FLOOR, 0, 0.06, 0, 0, 0, 0, { em: 0.14, tex: 'floor' });
    const YL = 0xd8b23a, pw = doorW * 0.86, pd = d * 0.62, pz = -d / 2 + 1.5 + pd / 2;
    for (const s of [-1, 1]) { b.box(0.16, 0.01, pd, YL, s * pw / 2, 0.125, pz, 0, 0, 0, { em: 0.35 }); b.box(pw, 0.01, 0.16, YL, 0, 0.125, s > 0 ? pz + pd / 2 : pz - pd / 2, 0, 0, 0, { em: 0.35 }); }
    for (let z = -d / 2 + 2; z < pz + pd / 2 - 1; z += 2.2) b.box(0.14, 0.01, 1.2, 0xe8e0c8, 0, 0.126, z, 0, 0, 0, { em: 0.3 });
    for (let x = -doorW / 2; x < doorW / 2 - 0.4; x += 0.9) b.box(0.45, 0.012, 0.5, 0x1a1a1a, x + 0.22, 0.127, -d / 2 + 0.5, 0, 0.6, 0);
    b.box(doorW, 0.01, 0.6, YL, 0, 0.124, -d / 2 + 0.5, 0, 0, 0, { em: 0.3 });
    for (let k = 0; k < 7; k++) b.geo(new THREE.CircleGeometry(0.4 + rnd() * 0.9, 9), 0x3a3836, {}, (rnd() - 0.5) * pw * 0.7, 0.128, pz + (rnd() - 0.5) * pd * 0.7, -PI / 2, 0, 0);
    if (S.num) { const me = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), textMat(String(S.num), '#d8b23a', '#7b7a76', 'Arial Black, Arial', 64, 64)); me.rotation.x = -PI / 2; me.position.set(0, 0.13, pz + pd / 2 - 2.4); b.add(me); }
    // Schnee, der durchs offene Tor geweht ist
    for (let k = 0; k < 5; k++) P.snowpile(b, -doorW / 2 + 1 + rnd() * (doorW - 2), -d / 2 + 0.6 + rnd() * 1.2, 1.5 + rnd() * 2.5, 0.9 + rnd(), 0.12 + rnd() * 0.12);
    // Schiebetore: aufgeschoben auf Auslegerschienen neben der Halle (die eigene Piste hat bewegliche Tore)
    const nP = 3, pW = doorW / 2 / nP + 0.2;
    if (!own) for (const s of [-1, 1]) for (let i = 0; i < nP; i++) {
      const x = s * (doorW / 2 + seg * 0.15 + (i + 0.5) * (pW - 0.05) * 0.98), z = -d / 2 - 0.45 - i * 0.18;
      b.box(pW, doorH, 0.14, EXT, x, doorH / 2 + 0.05, z, 0, 0, 0, { tex: 'metal' });
      for (let k = 0; k < 5; k++) b.box(pW, 0.08, 0.04, RIB, x, 0.6 + k * (doorH - 1) / 4, z - 0.09);
      b.box(0.5, 0.9, 0.03, wood ? 0x8a6a4a : 0xd8d8d0, x, doorH * 0.55, z - 0.1, 0, 0, 0, {});
    }
    if (!own) { for (const s of [-1, 1]) b.solid(s * (doorW / 2 + seg * 0.15), s * (doorW + seg * 0.15 + 1.0), -d / 2 - 1.0, -d / 2 - 0.3);
    for (const s of [-1, 1]) { const xo = s * (w / 2 + doorW / 2 + 0.8); b.box(0.25, doorH + 0.5, 0.25, 0x3a3e42, xo, (doorH + 0.5) / 2, -d / 2 - 0.6); b.box(Math.abs(xo) - doorW / 2 + 0.5, 0.2, 0.25, 0x3a3e42, s * (doorW / 2 + Math.abs(xo)) / 2 + s * 0.0, doorH + 0.4, -d / 2 - 0.6); b.solid(xo - 0.2, xo + 0.2, -d / 2 - 0.8, -d / 2 - 0.4); }
    b.box(w + doorW + 1.6, 0.06, 0.3, 0x3a3e42, 0, 0.03, -d / 2 - 0.55); }
    // Fassade: Schild über dem Tor, Fluter, Eiszapfen, Seitentür mit Fenster, Schneewehen an den Wänden
    sign(b, S.name ? S.name.toUpperCase() : 'HANGAR', 0, doorH + (hW - doorH) * 0.55, -d / 2 - 0.16, PI, Math.min(doorW * 0.6, 16), S.style === 'home' ? 'wood' : 'yard');
    if (S.num) sign(b, 'HANGAR ' + S.num, -doorW / 2 + 2.2, doorH + (hW - doorH) * 0.45, -d / 2 - 0.17, PI, 3.2, 'dark');
    for (const s of [-1, 1]) { const x = s * (doorW / 2 - 1.5); b.box(0.5, 0.3, 0.6, 0x2a2e32, x, hW - 0.2, -d / 2 - 0.45); b.box(0.42, 0.04, 0.42, 0xfff0d0, x, hW - 0.36, -d / 2 - 0.5, 0, 0, 0, { b: true }); b.glow(0xffd89a, 9, x, hW - 0.8, -d / 2 - 1.2); }
    for (let x = -w / 2; x < w / 2; x += 0.5 + rnd() * 0.6) { const l = 0.2 + rnd() * rnd() * 1.1; b.cyl(0.05, 0.0, l, 4, 0xd8ecf8, x, hW - l / 2, -d / 2 - 0.25, 0, 0, 0, { em: 0.1 }); }
    { const sx = -w / 2 - 0.15; b.box(0.08, 2.1, 1.0, wood ? 0x6a3a26 : 0x4a5a3a, sx, 1.05, d * 0.2, 0, 0, 0, {}); b.box(0.06, 0.06, 0.06, 0xb08d4a, sx - 0.05, 1.05, d * 0.2 - 0.35); b.box(0.08, 0.8, 1.3, 0xffc878, sx, 1.7, d * 0.2 - 2.0, 0, 0, 0, { b: true }); b.box(0.5, 0.05, 1.4, 0x2a2e32, sx - 0.25, 2.3, d * 0.2); b.box(0.3, 0.2, 0.3, 0xfff0d0, sx - 0.3, 2.45, d * 0.2, 0, 0, 0, { b: true }); b.glow(0xffc878, 6, sx - 0.6, 2.2, d * 0.2); }
    // Schneewehen außen an den Wänden (ragen nicht durch die Wand)
    for (const [sx, sz] of [[-1, 0], [1, 0], [0, 1]]) {
      const L = sz ? w : d, n = Math.ceil(L / 3.5);
      for (let k = 0; k < n; k++) { const t = (k + rnd()) / n - 0.5, al = 2.4 + rnd() * 2.4, ac = 1.3 + rnd() * 0.8, off = 0.3 + ac / 2;
        if (sz) P.snowpile(b, t * w, d / 2 + off, al, ac, 0.4 + rnd() * 0.5); else P.snowpile(b, sx * (w / 2 + off), t * d, ac, al, 0.4 + rnd() * 0.5); }
    }
    // Laufstege an Rück- und Seitenwänden mit Treppe (wie in einer großen Werfthalle)
    let gh = Math.max(3.8, Math.min(12, Math.round(hW * 0.5 * 2) / 2));
    if (S.style === 'home') gh = Math.min(gh, Math.floor((d - 18.9) * 0.62 * 10) / 10);   // die Treppe beginnt hinter der Werkstatt
    S.gh = gh;
    if (hW >= 8) walkways(b, S, { gh, wood: S.style === 'home' || wood, stair: S.style === 'home' ? { side: 1, z0: -d / 2 + 18 } : { side: -1, z0: -d / 2 + 1.0 } });
    // Einrichtung
    if (S.style === 'home') homeShell(b, S, rnd); else if (S.display) furnishDisplay(b, S, rnd); else furnish(b, S, rnd);
    // eigene Piste: Haupttor (Falttor oder Rolltor), Personaltür, Schalter innen und außen
    let glass = null, pdr = null;
    if (own) {
      glass = bigDoor(doorW + 0.2, doorH + 0.05, S.door || 'steel'); glass.group.position.set(0, 0, -d / 2 - 0.32); b.dyn.add(glass.group); glass.set(0);
      pdr = pdoor(S.style === 'home' || wood ? 'wood' : 'steel', w); pdr.group.position.set(px, 0, -d / 2); b.dyn.add(pdr.group); pdr.x = px; pdr.w = PW;
      b.box(PW + 0.3, 0.12, 0.25, 0x2a2a2a, px, PH + 0.06, -d / 2 - 0.2); b.box(0.3, 0.16, 0.2, 0xfff0d0, px, PH + 0.3, -d / 2 - 0.3, 0, 0, 0, { b: true }); b.glow(0xffd89a, 2.6, px, PH + 0.2, -d / 2 - 0.7);
      if (home) for (const [z, ry] of [[-d / 2 - 0.2, PI], [-d / 2 + 0.38, 0]]) { const x = -(doorW / 2 + Math.min(seg / 2, 1.6)); b.box(0.36, 0.52, 0.14, 0xd9b02a, x, 1.35, z, 0, 0, 0, { em: 0.25 }); for (let k = 0; k < 4; k++) b.box(0.37, 0.05, 0.15, 0x1a1a1a, x, 1.15 + k * 0.13, z, 0, 0, 0.5);
        b.box(0.12, 0.12, 0.06, 0x3aff6a, x - 0.08, 1.45, z + (ry ? -0.08 : 0.08), 0, 0, 0, { b: true }); b.box(0.12, 0.12, 0.06, 0xff3a2a, x + 0.08, 1.45, z + (ry ? -0.08 : 0.08), 0, 0, 0, { b: true });
        b.spot({ id: 'bdoor', x, z: z + (ry ? -0.9 : 0.9), label: 'work the hangar doors' }); }
      if (S.style === 'home') { const x = -(doorW / 2 + Math.min(seg - 0.7, 3.6)), z = -d / 2 - 0.2; b.box(0.8, 1.0, 0.18, 0x5a3a22, x, 1.5, z, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.box(0.66, 0.84, 0.02, 0x2a1a10, x, 1.5, z - 0.1);
        for (let k = 0; k < 6; k++) b.box(0.05, 0.14, 0.02, [0xd9b02a, 0xa02a20, 0x2a6ab0][k % 3], x - 0.24 + (k % 3) * 0.24, 1.7 - Math.floor(k / 3) * 0.3, z - 0.12, 0, 0, 0, { em: 0.4 });
        sign(b, 'VEHICLES', x, 2.2, z - 0.1, PI, 0.9, 'dark'); b.spot({ id: 'garage', x, z: z - 1.0, label: 'open the key box (vehicles, upgrades)' }); }
    }
    // Hängelampen im Raster
    const lx = Math.min(6, Math.max(2, Math.round(w / 12))), lz = Math.min(6, Math.max(2, Math.round(d / 12)));
    for (let i = 0; i < lx; i++) for (let j = 0; j < lz; j++) { const x = -w / 2 + (i + 0.5) * w / lx, z = -d / 2 + (j + 0.5) * d / lz, top = y0 + Rr * Math.cos(Math.asin(Math.min(0.99, Math.abs(z) / Rr))) - 0.6; P.lampHang(b, x, top, z, Math.max(0.6, top - hW + 1.0)); }
    b.done();
    const R = { group: b.group, solids: b.solids, spots: b.spots, floors: b.floors, lamps: b.lamps, S, inside: [-w / 2 + 0.4, w / 2 - 0.4, -d / 2 + 0.3, d / 2 - 0.4], door: [-doorW / 2, doorW / 2], doorH, park: [-pw / 2, pw / 2, pz - pd / 2, pz + pd / 2], glass, pd: pdr };
    return R;
  }
  // Haupttor nach Stil: Falttor (Stahl, Holz, Glas) oder Rolltor (Eisen). k = 0 zu, 1 offen
  function bigDoor(W, H, style) { return style === 'iron' ? roller(W, H) : bifold(W, H, style === 'wood' ? 0x3a2a1e : 0x2a2e32, style); }
  // Rolltor aus Eisenlamellen: rollt in einen Kasten über dem Tor
  function roller(W, H) {
    const G = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d');
    g.fillStyle = '#4a4e52'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) { g.fillStyle = '#5e6266'; g.fillRect(0, y, 64, 4); g.fillStyle = '#2e3236'; g.fillRect(0, y + 6, 64, 2); }
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(120,70,40,' + (Math.random() * 0.25) + ')'; g.fillRect(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 6, 1 + Math.random() * 3); }
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = THREE.NearestFilter; const N = H / 0.6;
    const m = new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide, emissive: 0x15171a }); tx.repeat.set(W / 4, N / 8);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(W, 1, 0.12), m); G.add(sh);
    const q = Builder(); q.box(W + 0.4, 1.1, 1.1, 0x3a3e42, 0, H + 0.45, -0.35, 0, 0, 0, { tex: 'metal', em: 0.08 }); q.box(W, 0.18, 0.2, 0x1e2022, 0, 0, 0); for (const s of [-1, 1]) q.box(0.25, H, 0.3, 0x2e3236, s * (W / 2 + 0.05), H / 2, 0, 0, 0, 0, { tex: 'metal' });
    for (let k = 0; k < Math.max(2, Math.round(W / 6)); k++) q.box(0.8, 0.5, 0.05, 0xd9b02a, -W / 2 + (k + 0.5) * W / Math.max(2, Math.round(W / 6)), H + 0.45, -0.92, 0, 0, 0, { em: 0.2 }); q.done(); G.add(q.group);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W, 0.18, 0.2), new THREE.MeshLambertMaterial({ color: 0x1e2022 })); G.add(bar);
    return { group: G, k: -1, W, H, set(k) { if (Math.abs(k - this.k) < 1e-4) return; this.k = k; const hh = Math.max(0.05, H * (1 - k)); sh.scale.y = hh; sh.position.y = H - hh / 2; tx.repeat.y = (hh / 0.6) / 8; bar.position.y = H - hh; } };
  }
  // Personaltür: Blatt schwenkt nach innen; k = 0 zu, 1 offen
  function pdoor(style, w) {
    const G = new THREE.Group(), piv = new THREE.Group(), q = Builder(), C = style === 'wood' ? 0x6a3a26 : 0x4a5a3a;
    q.box(1.18, 2.26, 0.06, C, 0.59, 1.13, 0, 0, 0, 0, { em: 0.12, tex: style === 'wood' ? 'fab' : 'metal' }); q.box(0.5, 0.6, 0.07, 0xffc878, 0.59, 1.75, 0, 0, 0, 0, { b: true, op: 0.7 }); q.box(0.06, 0.06, 0.16, 0xb08d4a, 1.0, 1.05, 0, 0, 0, 0, { em: 0.3 });
    q.done(); piv.add(q.group); piv.position.set(-0.59, 0, 0); G.add(piv);
    const f = Builder(); f.box(0.1, 2.36, 0.3, 0x2a2a2a, -0.64, 1.18, 0); f.box(0.1, 2.36, 0.3, 0x2a2a2a, 0.64, 1.18, 0); f.box(1.38, 0.1, 0.3, 0x2a2a2a, 0, 2.34, 0); f.done(); G.add(f.group);
    return { group: G, k: -1, set(k) { if (Math.abs(k - this.k) < 1e-4) return; this.k = k; piv.rotation.y = -k * 1.75; } };
  }
  // Laufstege (Rückwand und beide Seiten) mit Geländer, Konsolen und einer Treppe an einer Seitenwand
  function walkways(b, S, o) {
    const w = S.w, d = S.d, gh = o.gh, L = 1.6, wd = o.wood, DK = wd ? 0x6a4a34 : 0x4a5058, RL = wd ? 0x3a2a1e : 0xd9b02a, BR = wd ? 0x4a3828 : 0x3d4650, tex = wd ? 'fab' : 'metal';
    const xl0 = -w / 2 + 0.35, xl1 = xl0 + L, xr1 = w / 2 - 0.35, xr0 = xr1 - L, zb1 = d / 2 - 0.35, zb0 = zb1 - L, run = gh / 0.62, st = o.stair, sz0 = st.z0, sz1 = sz0 + run;
    const sx0 = st.side < 0 ? xl0 : xr0, sx1 = st.side < 0 ? xl1 : xr1, zF = -d / 2 + 0.35;
    const lanes = [[xl0, xl1, st.side < 0 ? sz1 : zF, zb1], [xr0, xr1, st.side > 0 ? sz1 : zF, zb1], [xl0, xr1, zb0, zb1]];
    for (const [x0, x1, z0, z1] of lanes) { b.box(x1 - x0, 0.14, z1 - z0, DK, (x0 + x1) / 2, gh - 0.07, (z0 + z1) / 2, 0, 0, 0, { em: 0.12, tex }); b.floor(x0, x1, z0, z1, gh); }
    const rail = (ax, az, bx, bz) => { const Lr = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(Lr / 1.6));
      for (let k = 0; k <= n; k++) b.box(0.06, 1.1, 0.06, RL, ax + (bx - ax) * k / n, gh + 0.55, az + (bz - az) * k / n, 0, 0, 0, { em: 0.2 });
      b.beam([ax, gh + 1.08, az], [bx, gh + 1.08, bz], 0.07, RL, { em: 0.2 }); b.beam([ax, gh + 0.56, az], [bx, gh + 0.56, bz], 0.04, RL, { em: 0.2 }); b.beam([ax, gh + 0.1, az], [bx, gh + 0.1, bz], 0.05, BR);
      b.solid(Math.min(ax, bx) - 0.07, Math.max(ax, bx) + 0.07, Math.min(az, bz) - 0.07, Math.max(az, bz) + 0.07, gh - 0.3, gh + 1.25); };
    rail(xl1, lanes[0][2], xl1, zb0); rail(xr0, lanes[1][2], xr0, zb0); rail(xl1, zb0, xr0, zb0);
    // Konsolen an der Wand
    for (let z = zF + 1.5; z < zb0; z += 3.2) for (const [wx, ix, z0] of [[-w / 2 + 0.3, xl1, lanes[0][2]], [w / 2 - 0.3, xr0, lanes[1][2]]]) if (z > z0 - 0.5) b.beam([wx, gh - 1.4, z], [ix, gh - 0.14, z], 0.12, BR, { em: 0.1 });
    for (let x = xl0 + 1.5; x < xr1; x += 3.2) b.beam([x, gh - 1.4, d / 2 - 0.3], [x, gh - 0.14, zb0], 0.12, BR, { em: 0.1 });
    // Treppe: Stufen, Wangen, Handlauf; die Rampe trägt den Spieler
    const n = Math.ceil(gh / 0.19);
    for (let k = 0; k < n; k++) b.box(L - 0.1, 0.06, run / n + 0.03, DK, (sx0 + sx1) / 2, (k + 1) * gh / n - 0.03, sz0 + (k + 0.5) * run / n, 0, 0, 0, { em: 0.12, tex });
    for (const x of [sx0 + 0.04, sx1 - 0.04]) b.beam([x, 0.05, sz0], [x, gh, sz1], 0.1, BR, { em: 0.1 });
    const ix = st.side < 0 ? sx1 : sx0; b.beam([ix, 1.0, sz0], [ix, gh + 1.05, sz1], 0.06, RL, { em: 0.2 }); for (let k = 0; k <= 4; k++) b.box(0.05, 1.0, 0.05, RL, ix, k / 4 * gh + 0.5, sz0 + k / 4 * run, 0, 0, 0, { em: 0.2 });
    b.ramp(sx0, sx1, sz0, sz1, 0, gh, 'z', 1);
  }
  // Falttor in Stahlrahmen (Füllung nach Stil). k = 0 geschlossen, k = 1 offen (beide Blätter waagrecht über dem Tor)
  function bifold(W, H, fc, style) {
    style = style || 'glass';
    const h = H / 2, mk = () => { const q = Builder(), n = Math.max(2, Math.round(W / 3.4));
      q.box(W, 0.22, 0.2, fc, 0, -0.11, 0, 0, 0, 0, { em: 0.1, tex: 'metal' }); q.box(W, 0.22, 0.2, fc, 0, -h + 0.11, 0, 0, 0, 0, { em: 0.1, tex: 'metal' }); q.box(W, 0.1, 0.12, fc, 0, -h / 2, 0, 0, 0, 0, { em: 0.1 });
      for (let i = 0; i <= n; i++) q.box(0.16, h, 0.16, fc, -W / 2 + i * W / n, -h / 2, 0, 0, 0, 0, { em: 0.1, tex: 'metal' });
      if (style === 'glass') { q.box(W - 0.1, h - 0.3, 0.03, 0x9cc0d4, 0, -h / 2, 0, 0, 0, 0, { b: true, op: 0.2 });
        for (let i = 0; i < n; i++) q.box(0.05, h * 0.7, 0.04, 0xd8ecf8, -W / 2 + (i + 0.3) * W / n, -h / 2, -0.04, 0, 0, 0.5, { b: true, op: 0.18 }); }   // Lichtreflex
      else if (style === 'wood') { for (let x = -W / 2 + 0.15; x < W / 2; x += 0.3) q.box(0.28, h - 0.3, 0.08, (Math.round(x * 3.3) % 3) ? 0x7a5236 : 0x6a4630, x + 0.14, -h / 2, 0.02, 0, 0, 0, { em: 0.1, tex: 'fab' }); for (let i = 0; i < n; i++) q.beam([-W / 2 + i * W / n + 0.2, -h + 0.3, -0.06], [-W / 2 + (i + 1) * W / n - 0.2, -0.3, -0.06], 0.14, 0x3a2a1e); }
      else { q.box(W - 0.1, h - 0.3, 0.06, 0x59636d, 0, -h / 2, 0.02, 0, 0, 0, { tex: 'metal' }); for (let x = -W / 2 + 0.4; x < W / 2; x += 0.55) q.box(0.1, h - 0.3, 0.04, 0x4c555e, x, -h / 2, -0.04); for (let i = 0; i < n; i++) q.box(1.0, 0.5, 0.03, 0xd8d8d0, -W / 2 + (i + 0.5) * W / n, -h * 0.35, -0.07); }
      q.done(); return q.group; };
    const top = new THREE.Group(), bot = new THREE.Group(), G = new THREE.Group(); top.add(mk()); bot.add(mk()); G.add(top, bot);
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), mat(0xd9b02a, { em: 0.2 })); arm.position.set(s * (W / 2 + 0.2), H - 0.3, -0.1); G.add(arm); }
    return { group: G, k: -1, W, H, set(k) { if (Math.abs(k - this.k) < 1e-4) return; this.k = k; const a = k * PI / 2 * 0.97; top.position.set(0, H, 0); top.rotation.x = a; bot.position.set(0, H - h * Math.cos(a), -h * Math.sin(a)); bot.rotation.x = -a; } };
  }
  // Flügeltor der Luftschiffhalle: zwei Blätter um senkrechte Achsen an den Torkanten
  function leaves(W, H, glassy) {
    const G = new THREE.Group(), L = [];
    for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * W / 2, 0, 0); const q = Builder(), lw = W / 2, n = Math.round(lw / 4);
      for (let i = 0; i <= n; i++) q.box(0.4, H, 0.5, 0x3a4048, -s * i * lw / n, H / 2, 0, 0, 0, 0, { em: 0.1, tex: 'metal' });
      for (let y = 0; y <= H; y += H / 8) q.box(lw, 0.35, 0.45, 0x3a4048, -s * lw / 2, y, 0, 0, 0, 0, { em: 0.1, tex: 'metal' });
      if (glassy) { q.box(lw - 0.3, H - 0.4, 0.04, 0x9cc0d4, -s * lw / 2, H / 2, 0, 0, 0, 0, { b: true, op: 0.2 }); q.box(lw, H * 0.18, 0.3, 0x59636d, -s * lw / 2, H * 0.09, 0.05, 0, 0, 0, { tex: 'metal' }); }
      else q.box(lw, H, 0.3, 0x59636d, -s * lw / 2, H / 2, 0.05, 0, 0, 0, { tex: 'metal' });
      q.box(0.8, 1.2, 0.8, 0x2a2a2a, -s * lw, 0.6, 0); q.done(); piv.add(q.group); G.add(piv); L.push([piv, s]); }
    return { group: G, k: -1, W, H, set(k) { if (Math.abs(k - this.k) < 1e-4) return; this.k = k; for (const [p, s] of L) p.rotation.y = s * k * PI * 0.52; } };
  }
  /* ---------- Luftschiffhalle: Spitzbogen über die Breite, lange Röhre, Flügeltor ---------- */
  function zeppelinHall(S) {
    const b = Builder(), rnd = rngOf(S.seed || 11), w = S.w, d = S.d, H = S.H || 66, hw = w / 2;
    const doorW = S.doorW = w * 0.76, doorH = S.doorH = 52.5; S.hW = doorH + 1.2; S.seg = (w - doorW) / 2;
    const prof = (t) => H * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 4)));
    const N = 28, pts = []; for (let k = 0; k <= N; k++) { const t = Math.sin((-1 + 2 * k / N) * PI / 2); pts.push([t * hw, prof(t)]); }
    const nrm = (k) => { const a = pts[Math.max(0, k - 1)], c = pts[Math.min(N, k + 1)], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty); return [ty / l, -tx / l]; };   // nach innen
    const seg = (off, c, o, z0, z1, th) => { for (let k = 0; k < N; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], [n0x, n0y] = nrm(k), [n1x, n1y] = nrm(k + 1);
      const x0 = ax + n0x * off, y0 = ay + n0y * off, x1 = bx + n1x * off, y1 = by + n1y * off, L = Math.hypot(x1 - x0, y1 - y0); if (y0 < 0.01 && y1 < 0.01) continue;
      b.box(L + 0.05, th || 0.3, z1 - z0, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, Math.atan2(y1 - y0, x1 - x0), o); } };
    seg(0, 0x5f6a72, { tex: 'metal' }, -d / 2, d / 2);   // Haut
    seg(0.7, 0x8f8c84, { em: 0.14, tex: 'metal' }, -d / 2 + 0.5, d / 2 - 0.5);   // Innenschale
    for (let k = 0; k < N; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1]; if (Math.abs(by - ay) / Math.max(0.01, Math.abs(bx - ax)) > 0.7) continue; const [n0x, n0y] = nrm(k); b.box(Math.hypot(bx - ax, by - ay) + 0.1, 0.5, d - 6, 0xe8eef3, (ax + bx) / 2 - n0x * 0.4, (ay + by) / 2 - n0y * 0.4, 0, 0, 0, Math.atan2(by - ay, bx - ax), { em: 0.04 }); }   // Schnee oben
    // Bögen innen und Rippen außen alle 12 m, Fensterband auf 20 m Höhe
    const tW = Math.pow(1 - Math.pow(20 / H, 2), 0.25);
    for (let z = -d / 2 + 6; z < d / 2 - 3; z += 12) {
      for (let k = 0; k < N; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], [n0x, n0y] = nrm(k), [n1x, n1y] = nrm(k + 1);
        b.beam([ax + n0x * 1.6, ay + n0y * 1.6, z], [bx + n1x * 1.6, by + n1y * 1.6, z], 0.7, 0x3d4650, { em: 0.1 }); b.beam([ax - n0x * 0.2, ay - n0y * 0.2, z], [bx - n1x * 0.2, by - n1y * 0.2, z], 0.25, 0x4c555e); }
      if (z < d / 2 - 12) for (const s of [-1, 1]) { const x = s * (tW * hw + 0.25); b.box(0.12, 2.2, 6, 0xffc878, x, 20, z + 6, 0, 0, s * -0.25, { b: true }); }
    }
    // Stirnwand mit Tor, Rückwand voll
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], 0); for (const [x, y] of pts) sh.lineTo(x, y); sh.lineTo(pts[N][0], 0);
    const hole = new THREE.Path(); hole.moveTo(-doorW / 2, 0); hole.lineTo(-doorW / 2, doorH); hole.lineTo(doorW / 2, doorH); hole.lineTo(doorW / 2, 0); sh.holes.push(hole);
    const px = (doorW / 2 + 1.6 + hw - 3.6) / 2, ph = new THREE.Path(); ph.moveTo(px - 0.6, 0.02); ph.lineTo(px - 0.6, 2.3); ph.lineTo(px + 0.6, 2.3); ph.lineTo(px + 0.6, 0.02); sh.holes.push(ph);
    b.geo(new THREE.ShapeGeometry(sh, 6), 0x59636d, { tex: 'metal' }, 0, 0, -d / 2);
    const sh2 = new THREE.Shape(); sh2.moveTo(pts[0][0], 0); for (const [x, y] of pts) sh2.lineTo(x, y); sh2.lineTo(pts[N][0], 0);
    b.geo(new THREE.ShapeGeometry(sh2, 6), 0x59636d, { tex: 'metal' }, 0, 0, d / 2);
    b.geo(new THREE.ShapeGeometry(sh2, 6), 0x8f8c84, { em: 0.14, tex: 'metal' }, 0, 0, d / 2 - 0.6);
    for (const s of [-1, 1]) { b.box(1.6, doorH + 2, 1.6, 0x3a4048, s * (doorW / 2 + 0.8), (doorH + 2) / 2, -d / 2, 0, 0, 0, { tex: 'metal' }); }
    b.box(doorW + 3.2, 2.2, 1.8, 0x3a4048, 0, doorH + 1.1, -d / 2, 0, 0, 0, { tex: 'metal' });
    for (let x = -doorW / 2; x < doorW / 2; x += 0.6 + rnd() * 0.8) { const l = 0.3 + rnd() * rnd() * 1.8; b.cyl(0.08, 0.0, l, 4, 0xd8ecf8, x, doorH - l / 2, -d / 2 - 0.95, 0, 0, 0, { em: 0.1 }); }
    sign(b, 'AIRSHIP SHED', 0, doorH + 7, -d / 2 - 0.12, PI, 22, 'yard'); sign(b, 'LANTERN FIELD · 5', 0, doorH + 3.6, -d / 2 - 0.95, PI, 9, 'dark');
    for (const s of [-1, 1]) { const x = s * (doorW / 2 - 4); b.box(0.9, 0.5, 1.0, 0x2a2e32, x, doorH - 0.5, -d / 2 - 1.2); b.glow(0xffd89a, 10, x, doorH - 1.4, -d / 2 - 2.4); }
    // Boden: Beton, Mittellinie, Ankerkreise, Kufenpolster
    b.box(w - 3, 0.12, d - 1, 0x67696c, 0, 0.06, 0, 0, 0, 0, { em: 0.14, tex: 'floor' });
    for (let z = -d / 2 + 4; z < d / 2 - 4; z += 6) b.box(0.4, 0.01, 3.2, 0xd8b23a, 0, 0.125, z, 0, 0, 0, { em: 0.35 });
    for (const z of [-d * 0.3, 0, d * 0.3]) { b.geo(new THREE.RingGeometry(5.6, 6.0, 32), 0xd8b23a, { em: 0.35 }, 0, 0.127, z, -PI / 2, 0, 0); for (const s of [-1, 1]) { b.box(3.0, 0.8, 1.6, 0x3a3a3a, s * 7, 0.4, z, 0, 0, 0, { em: 0.1 }); b.box(2.8, 0.3, 1.4, 0x5a3a22, s * 7, 0.95, z, 0, 0, 0, { em: 0.12 }); b.solid(s * 7 - 1.5, s * 7 + 1.5, z - 0.8, z + 0.8); } }
    // Laufstege an den Wänden auf 18 m, mit Geländer und Treppenturm hinten
    const tC = Math.pow(1 - Math.pow(18 / H, 2), 0.25), xc = tC * hw - 2.4;
    const GH = 18, zb1 = d / 2 - 1.2, zb0 = zb1 - 1.8, xs = 28;
    for (const s of [-1, 1]) { const z0 = -d / 2 + 4; b.box(1.8, 0.2, zb1 - z0, 0x4a5058, s * xc, GH, (z0 + zb1) / 2, 0, 0, 0, { em: 0.1, tex: 'metal' }); b.floor(s * xc - 0.9, s * xc + 0.9, z0, zb1, GH);
      b.box(0.06, 0.06, zb0 - z0, 0xd9b02a, s * (xc - 0.9), GH + 1.05, (z0 + zb0) / 2, 0, 0, 0, { em: 0.2 }); b.solid(s * (xc - 0.9) - 0.08, s * (xc - 0.9) + 0.08, z0, zb0, GH - 0.3, GH + 1.25);
      b.solid(s * xc - 0.9, s * xc + 0.9, z0 - 0.1, z0 + 0.1, GH - 0.3, GH + 1.25);
      for (let z = z0; z < zb0; z += 3) b.box(0.05, 1.05, 0.05, 0xd9b02a, s * (xc - 0.9), GH + 0.55, z); for (let z = -d / 2 + 6; z < d / 2 - 3; z += 12) b.beam([s * (xc - 0.6), GH - 0.1, z], [s * (xc + 2.2), 14, z], 0.18, 0x3d4650);
      // Rücksteg von der Seite bis zum Treppenkopf, Treppe hinab zur Mitte
      const xa = s * xs, xb = s * (xc + 0.9); b.box(Math.abs(xb - xa), 0.2, zb1 - zb0, 0x4a5058, (xa + xb) / 2, GH, (zb0 + zb1) / 2, 0, 0, 0, { em: 0.1, tex: 'metal' }); b.floor(Math.min(xa, xb), Math.max(xa, xb), zb0, zb1, GH);
      b.box(Math.abs(xb - xa) - 1.8, 0.06, 0.06, 0xd9b02a, (xa + s * (xc - 0.9)) / 2, GH + 1.05, zb0, 0, 0, 0, { em: 0.2 }); b.solid(Math.min(xa, s * (xc - 0.9)), Math.max(xa, s * (xc - 0.9)), zb0 - 0.08, zb0 + 0.08, GH - 0.3, GH + 1.25);
      for (let x = Math.min(xa, s * (xc - 0.9)); x < Math.max(xa, s * (xc - 0.9)); x += 3) b.box(0.05, 1.05, 0.05, 0xd9b02a, x, GH + 0.55, zb0);
      const run = xs - 1.2, n = Math.ceil(GH / 0.19), x0 = s * 1.2;
      for (let k = 0; k < n; k++) b.box(run / n + 0.03, 0.08, zb1 - zb0 - 0.1, 0x4a5058, x0 + s * (k + 0.5) * run / n, (k + 1) * GH / n - 0.04, (zb0 + zb1) / 2, 0, 0, 0, { em: 0.1, tex: 'metal' });
      for (const z of [zb0 + 0.05, zb1 - 0.05]) b.beam([x0, 0.05, z], [xa, GH, z], 0.14, 0x3d4650, { em: 0.1 });
      b.beam([x0, 1.0, zb0], [xa, GH + 1.05, zb0], 0.06, 0xd9b02a, { em: 0.2 }); for (let k = 1; k < 6; k++) b.box(0.15, GH * k / 6, 0.15, 0x3d4650, x0 + s * run * k / 6, GH * k / 12, zb0 + 0.3);
      b.ramp(Math.min(x0, xa), Math.max(x0, xa), zb0, zb1, 0, GH, 'x', s); }
    // Gasflaschen, Kisten, Seilrollen, Werkstatt in der Ecke
    for (let k = 0; k < 3; k++) { const z = d / 2 - 14 - k * 3; for (let i = 0; i < 8; i++) b.cyl(0.18, 0.18, 1.6, 8, 0x5a7a5a, -hw + 5 + i * 0.42, 0.8, z, 0, 0, 0, { em: 0.12 }); b.box(3.6, 0.1, 0.5, 0x3a3a3a, -hw + 6.5, 1.2, z); b.solid(-hw + 4.6, -hw + 8.6, z - 0.3, z + 0.3); }
    for (let k = 0; k < 6; k++) P.crate(b, -hw + 5 + (k % 3) * 1.4, -d / 2 + 6 + Math.floor(k / 3) * 1.4, 1.1, 0x8a6a42);
    for (let k = 0; k < 4; k++) b.cyl(0.9, 0.9, 0.7, 12, 0x6a4a2a, hw - 6, 0.35 + k * 0, -d / 2 + 8 + k * 2.4, PI / 2, 0, 0, { em: 0.12 });
    b.solid(hw - 7, hw - 5, -d / 2 + 7, -d / 2 + 16);
    P.bench(b, -hw + 4.4, -d / 2 + 12, -PI / 2, 4.2, rnd); P.toolchest(b, -hw + 4.6, -d / 2 + 15.2, PI / 2);
    sign(b, 'NO OPEN FLAME · HYDROGEN FREE SINCE 1937', 0, 10, d / 2 - 0.75, PI, 20, 'red');
    // Wände als Hindernis
    b.solid(-hw - 0.5, -hw + 3.5, -d / 2, d / 2); b.solid(hw - 3.5, hw + 0.5, -d / 2, d / 2); b.solid(-hw, hw, d / 2 - 0.8, d / 2 + 0.5);
    b.solid(-hw, -doorW / 2, -d / 2 - 0.8, -d / 2 + 0.8);
    // Lampen entlang des Firsts
    for (let k = 0; k < 7; k++) { const z = -d / 2 + 16 + k * (d - 32) / 6; P.lampHang(b, 0, H - 1.5, z, 5); for (const s of [-1, 1]) P.lampHang(b, s * hw * 0.45, prof(0.45) - 1.5, z, 3); }
    // Schneewehen außen
    for (const s of [-1, 1]) for (let z = -d / 2 + 4; z < d / 2; z += 6 + rnd() * 5) P.snowpile(b, s * (hw + 1.5), z, 3 + rnd() * 2, 5 + rnd() * 4, 0.6 + rnd() * 0.8);
    // Tor: Rolltor bzw. Falttor in Stiltönung, das nach oben weggeht (nichts schwenkt in die Halle); Personaltür, Schalter
    const st = S.door || 'iron', lv = st === 'iron' ? roller(doorW + 0.4, doorH + 0.1) : bifold(doorW + 0.4, doorH + 0.1, st === 'wood' ? 0x3a2a1e : 0x2a2e32, st);
    lv.group.position.set(0, 0, -d / 2 - 1.0); b.dyn.add(lv.group); lv.set(0);
    const pdr = pdoor('steel'); pdr.group.position.set(px, 0, -d / 2); b.dyn.add(pdr.group); pdr.x = px; pdr.w = 1.2;
    b.box(1.5, 0.12, 0.3, 0x2a2a2a, px, 2.42, -d / 2 - 0.2); b.glow(0xffd89a, 2.6, px, 2.3, -d / 2 - 0.7);
    b.solid(doorW / 2, px - 0.6, -d / 2 - 0.8, -d / 2 + 0.8); b.solid(px + 0.6, hw, -d / 2 - 0.8, -d / 2 + 0.8);
    for (const [z, sg] of [[-d / 2 - 0.9, -1], [-d / 2 + 0.95, 1]]) { const x = -(doorW / 2 + 2.6); b.box(0.36, 0.52, 0.14, 0xd9b02a, x, 1.35, z, 0, 0, 0, { em: 0.25 }); for (let k = 0; k < 4; k++) b.box(0.37, 0.05, 0.15, 0x1a1a1a, x, 1.15 + k * 0.13, z, 0, 0, 0.5);
      b.box(0.12, 0.12, 0.06, 0x3aff6a, x - 0.08, 1.45, z + sg * 0.08, 0, 0, 0, { b: true }); b.box(0.12, 0.12, 0.06, 0xff3a2a, x + 0.08, 1.45, z + sg * 0.08, 0, 0, 0, { b: true }); b.spot({ id: 'bdoor', x, z: z + sg * 0.9, label: 'work the hangar doors' }); }
    b.done();
    return { group: b.group, solids: b.solids, spots: b.spots, floors: b.floors, lamps: b.lamps, S, inside: [-hw + 3.6, hw - 3.6, -d / 2 + 0.6, d / 2 - 0.9], door: [-doorW / 2, doorW / 2], doorH, park: [-doorW / 2, doorW / 2, -d / 2 + 4, d / 2 - 4], glass: lv, pd: pdr };
  }
  // Standard-Einrichtung einer Flughafenhalle: Büro mit Auftragstafel, Werkbank, Regale, Sitzecke mit Ofen
  function furnish(b, S, rnd) {
    const w = S.w, d = S.d, BK = d / 2 - 0.6;
    // Büro hinten links: Wände mit Fenster und Tür, innen Schreibtisch, Stuhl, Aktenschrank, Uhr, Kalender
    const oW = Math.min(7, w * 0.18), oD = Math.min(5, d * 0.18), ox0 = -w / 2 + 0.3, ox1 = ox0 + oW, oz0 = BK - oD, OW = 0xc8c0ac, OH = 2.7;
    b.box(oW, OH, 0.12, OW, ox0 + oW / 2, OH / 2, oz0, 0, 0, 0, { em: 0.16, tex: 'fab' });
    b.box(0.12, OH, oD, OW, ox1, OH / 2, oz0 + oD / 2 + (oD * 0.25), 0, 0, 0, { em: 0.16 }); b.box(0.12, 0.6, oD * 0.4, OW, ox1, OH - 0.3, oz0 + oD * 0.2, 0, 0, 0, { em: 0.16 });
    b.solid(ox0, ox1, oz0 - 0.1, oz0 + 0.1); b.solid(ox1 - 0.1, ox1 + 0.1, oz0 + oD * 0.5, BK);
    b.box(oW * 0.62, 1.1, 0.04, 0x9ab0c0, ox0 + oW * 0.45, 1.55, oz0 - 0.02, 0, 0, 0, { b: true, op: 0.25 }); b.box(oW * 0.64, 0.08, 0.16, 0x3a3a3a, ox0 + oW * 0.45, 2.12, oz0); b.box(oW * 0.64, 0.08, 0.16, 0x3a3a3a, ox0 + oW * 0.45, 0.98, oz0);
    b.box(oW + 0.2, 0.1, oD + 0.2, 0x4a4a48, ox0 + oW / 2, OH + 0.05, oz0 + oD / 2, 0, 0, 0, { em: 0.1 });   // Decke (oben Ablage)
    for (let k = 0; k < 4; k++) P.crate(b, ox0 + 0.6 + k * 1.1, oz0 + 1.2, 0.8, 0x8a6a42, OH + 0.1);
    b.box(1.6, 0.06, 0.8, 0x6a4a2a, ox0 + 1.5, 0.76, BK - 0.6, 0, 0, 0, { em: 0.15 }); b.box(1.5, 0.7, 0.05, 0x5a3a22, ox0 + 1.5, 0.4, BK - 0.25); b.solid(ox0 + 0.7, ox0 + 2.3, BK - 1.0, BK - 0.2);
    b.box(0.4, 0.3, 0.4, 0x2a2a2a, ox0 + 1.2, 0.95, BK - 0.55); b.box(0.32, 0.2, 0.02, 0x6aa06a, ox0 + 1.2, 0.97, BK - 0.76, 0, 0, 0, { b: true });   // Funkgerät mit grünem Schirm
    b.cyl(0.02, 0.1, 0.4, 6, 0x2a2a2a, ox0 + 2.0, 0.96, BK - 0.5); b.cyl(0.14, 0.05, 0.12, 8, 0x4a6a4a, ox0 + 2.0, 1.2, BK - 0.6, 0.5); b.glow(0xffd08a, 2.2, ox0 + 2.0, 1.12, BK - 0.7);
    P.chair(b, ox0 + 1.4, BK - 1.35, PI, 0x3a3a3a); b.box(0.5, 1.3, 0.6, 0x6a7a6a, ox0 + 0.35, 0.65, oz0 + 0.6, 0, 0, 0, { em: 0.15, tex: 'metal' }); b.solid(ox0, ox0 + 0.65, oz0 + 0.25, oz0 + 0.95);
    P.kettle(b, ox0 + 0.35, 1.3, oz0 + 0.6); P.mug(b, ox0 + 0.5, 1.3, oz0 + 0.8, 0xa02a20); P.clock(b, ox0 + oW / 2, 2.2, BK - 0.08, PI); poster(b, 'cal', ox0 + 3.0, 1.6, BK - 0.08, PI);
    b.box(0.05, 2.2, 0.05, 0xfff0d0, 0, 0, 0, 0, 0, 0, { b: true }); b.lamp(ox0 + oW / 2, 2.0, oz0 + oD / 2);
    // Auftragstafel außen an der Bürowand: Kork mit Zetteln, Lämpchen darüber
    { const bx = ox0 + oW * 0.45, bz = oz0 - 0.1, bw = 1.8; b.box(bw, 1.1, 0.05, 0x9a7048, bx - 2.2, 1.5, bz, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.box(bw + 0.12, 1.22, 0.04, 0x4a3422, bx - 2.2, 1.5, bz + 0.02);
      for (let k = 0; k < 9; k++) { const nx = bx - 2.2 - bw / 2 + 0.2 + (k % 3) * 0.55 + rnd() * 0.1, ny = 1.15 + Math.floor(k / 3) * 0.33 + rnd() * 0.05; b.box(0.34, 0.24, 0.01, [0xf0ead8, 0xe8d890, 0xf0d0c0, 0xd8e8f0][k % 4], nx + 0.12, ny, bz - 0.04, 0, 0, (rnd() - 0.5) * 0.2, { em: 0.4 }); b.box(0.03, 0.03, 0.02, 0xc02a20, nx + 0.12, ny + 0.09, bz - 0.05); }
      sign(b, 'HANGAR CONTRACTS', bx - 2.2, 2.25, bz - 0.04, PI, 1.6, 'dark'); b.box(0.5, 0.06, 0.12, 0xfff0c8, bx - 2.2, 2.55, bz - 0.12, 0, 0, 0, { b: true }); b.glow(0xffe0a8, 3, bx - 2.2, 2.4, bz - 0.4);
      b.spot({ id: 'board', x: bx - 2.2, z: bz - 0.9, label: 'look at the hangar contracts' });
      b.spot({ id: 'desk', x: ox0 + 1.4, z: BK - 1.6, label: 'sit at the dispatch desk (repairs, shop, hangar)' });
      b.spot({ id: 'kettle', x: ox0 + 0.9, z: oz0 + 0.9, label: 'put the kettle on' });
    }
    // Sitzecke vor dem Büro: Sofa, Teppich, Ofen, Kiste als Tisch mit Radio und Tassen
    { const sx = ox1 + 2.2, sz = BK - 1.6; P.rug(b, sx, sz - 0.4, 3.2, 2.2, [0x7a2a22, 0x2a4a6a, 0x5a4a2a][Math.floor(rnd() * 3)]); P.couch(b, sx, sz, 0, [0x4a5a3a, 0x5a3a2a, 0x3a4a5a][Math.floor(rnd() * 3)]);
      P.crate(b, sx, sz - 1.3, 0.6, 0x8a6a42); P.radio(b, sx + 0.1, 0.48, sz - 1.3, PI + 0.2); P.mug(b, sx - 0.18, 0.48, sz - 1.25); P.mug(b, sx - 0.05, 0.48, sz - 1.45, 0x3a6a8a);
      b.spot({ id: 'radio', x: sx + 0.9, z: sz - 1.6, label: 'tune the old radio' });
      P.heater(b, sx + 2.0, sz - 0.7); poster(b, ['plane', 'hills', 'sun', 'fish'][Math.floor(rnd() * 4)], sx - 0.6, 1.9, BK + 0.1 - 0.08, PI); poster(b, 'map', sx + 0.6, 1.9, BK - 0.08, PI, 1.3); }
    // Rückwand: Regale, Reifen, Fässer, Paletten
    { let x = ox1 + 6.8; while (x < w / 2 - 3) { if (rnd() < 0.65) { P.shelf(b, x + 1.1, BK - 0.35, PI, 2.2, rnd); x += 2.6; } else { P.pallet(b, x + 0.7, BK - 0.7, rnd()); x += 1.7; } } }
    // Rechte Wand: Werkbank, Werkzeugwagen, Kompressor, Gasflaschen, Feuerlöscher
    { const X = w / 2 - 0.75; P.bench(b, X, d * 0.12, PI / 2, Math.min(4.5, d * 0.2), rnd); P.toolchest(b, X - 0.1, d * 0.12 - 3.2, -PI / 2); P.compressor(b, X - 0.1, d * 0.12 + 3.4); P.bottles(b, X - 0.25, d * 0.12 + 4.6);
      P.extinguisher(b, w / 2 - 0.3, 1.1, -d * 0.15); poster(b, 'safety', w / 2 - 0.27, 1.8, -d * 0.15 + 1.2, -PI / 2); P.tires(b, X - 0.2, -d * 0.3, 4); P.engineStand(b, X - 1.8, d * 0.3, -PI / 2);
      sign(b, 'NO SMOKING', w / 2 - 0.27, 3.4, d * 0.12, -PI / 2, 2.2, 'red'); }
    if (S.num) { const me = new THREE.Mesh(new THREE.PlaneGeometry(S.hW * 0.42, S.hW * 0.42), textMat(String(S.num), '#c8b23a', '#9a968c', 'Arial Black, Arial', 64, 64)); me.position.set(-w * 0.12, S.hW * 0.62, d / 2 - 0.27); me.rotation.y = PI; b.add(me); }
    // Linke Wand vorn: Fässer, Kanister, Propeller, Leiter, Kegel, Unterlegkeile, Schlepper
    if (S.nook) nook(b, -w / 2 + 0.3, -d * 0.3, rnd, S);
    { const X = -w / 2 + 2.6; for (let k = 0; k < 5; k++) P.drum(b, X + (k % 2) * 0.68, (S.nook ? -d * 0.06 : -d * 0.32) + Math.floor(k / 2) * 0.68, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k % 3]); for (let k = 0; k < 4; k++) P.jerry(b, X + 1.6 + k * 0.24, -d * 0.36, k % 2 ? 0x5a6a3a : 0x8a2a20);
      P.prop(b, -w / 2 + 0.4, d * 0.22, PI / 2); P.ladder(b, -w / 2 + 2.4, d * 0.05, PI / 2, 3.4); P.cones(b, X + 1.4, -d / 2 + 1.6, 4); P.chocks(b, X + 2.4, -d / 2 + 1.4); P.extinguisher(b, -w / 2 + 0.3, 1.1, -d * 0.2);
      if (w > 30) P.tug(b, X + 2.8, -d * 0.12, 0.3); }
  }

  // Dex Marlows Ecke an der linken Wand: Teppich, Ohrensessel, Tischchen mit Lampe, Ofen, Schlüsselbrett. x0 = Wand, z = Mitte
  function nook(b, x0, z, rnd, S) {
    const cx = x0 + 2.0;
    b.box(0.06, 2.6, 4.2, 0x7a5a3c, x0 + 0.05, 1.3, z, 0, 0, 0, { em: 0.2, tex: 'fab' });   // Holzverkleidung
    b.box(0.1, 0.1, 4.3, 0x4a3422, x0 + 0.1, 2.62, z);
    P.rug(b, cx, z, 3.0, 3.6, 0x7a2a22);
    // Ohrensessel, Blick schräg zum Tor
    b.at(cx - 0.3, 0, z + 0.2, PI / 2 + 0.5, () => { const C = 0x6a3a2a;
      b.box(0.8, 0.42, 0.76, C, 0, 0.21, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.7, 0.12, 0.66, 0x7a4a34, 0, 0.47, 0.02, 0, 0, 0, { em: 0.16, tex: 'fab' });
      b.box(0.8, 0.85, 0.18, C, 0, 0.82, -0.32, -0.08, 0, 0, { em: 0.14, tex: 'fab' }); for (const sx of [-0.36, 0.36]) { b.box(0.14, 0.32, 0.7, C, sx, 0.58, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.14, 0.3, 0.16, C, sx * 0.95, 1.05, -0.28); }
      b.box(0.5, 0.36, 0.08, 0x8a6a3a, 0.05, 0.8, -0.2, -0.1, 0, 0.2, { em: 0.2, tex: 'fab' });   // Wolldecke über der Lehne
      b.solid(-0.45, 0.45, -0.45, 0.45); });
    // Beistelltisch: Lampe mit Schirm, Thermoskanne, Becher, Zeitung, Aschenbecher
    const tx = cx - 0.35, tz = z - 1.0; b.cyl(0.32, 0.32, 0.04, 10, 0x5a3a22, tx, 0.62, tz, 0, 0, 0, { em: 0.18 }); b.cyl(0.04, 0.06, 0.6, 6, 0x3a2a1a, tx, 0.31, tz); b.solid(tx - 0.35, tx + 0.35, tz - 0.35, tz + 0.35);
    b.cyl(0.02, 0.02, 0.4, 6, 0x2a2a2a, tx - 0.12, 0.84, tz - 0.08); b.cyl(0.1, 0.18, 0.2, 8, 0xe8c878, tx - 0.12, 1.08, tz - 0.08, 0, 0, 0, { b: true });
    b.glow(0xffc070, 3.4, tx - 0.12, 1.05, tz - 0.08); b.lamp(tx - 0.12, 1.0, tz - 0.08);
    b.cyl(0.05, 0.05, 0.26, 8, 0x3a5a3a, tx + 0.12, 0.77, tz + 0.05, 0, 0, 0, { em: 0.2 }); P.mug(b, tx + 0.02, 0.64, tz + 0.18, 0xd8d0c0);
    b.box(0.3, 0.01, 0.22, 0xd8d0c0, tx + 0.08, 0.65, tz - 0.15, 0, 0.3, 0, { em: 0.25 });
    // Ofen, Holzkorb, Stiefel
    P.heater(b, cx + 0.6, z + 1.55); b.box(0.5, 0.3, 0.36, 0x6a4a2a, cx - 0.5, 0.15, z + 1.65, 0, 0, 0, { em: 0.14, tex: 'fab' });
    for (let k = 0; k < 4; k++) b.cyl(0.06, 0.06, 0.46, 6, 0x7a5a3a, cx - 0.62 + k * 0.08, 0.36, z + 1.65, 0, 0, PI / 2, { em: 0.14 });
    // Schlüsselbrett, Schild, Plakat mit Auto, Kalender
    b.box(0.04, 0.6, 0.9, 0x5a3a22, x0 + 0.12, 1.55, z - 0.4, 0, 0, 0, { em: 0.2, tex: 'fab' });
    for (let k = 0; k < 8; k++) { b.box(0.02, 0.02, 0.02, 0xb08d4a, x0 + 0.15, 1.75 - Math.floor(k / 4) * 0.25, z - 0.7 + (k % 4) * 0.2); b.box(0.02, 0.1, 0.05, [0xd9b02a, 0xa02a20, 0x2a6ab0, 0x3a7a3a][k % 4], x0 + 0.16, 1.68 - Math.floor(k / 4) * 0.25, z - 0.7 + (k % 4) * 0.2, 0, 0, 0, { em: 0.4 }); }
    sign(b, 'MARLOW MOTOR CLUB', x0 + 0.13, 2.25, z, PI / 2, 2.4, 'wood');
    poster(b, 'sun', x0 + 0.12, 1.6, z + 1.0, PI / 2, 0.9); poster(b, 'cal', x0 + 0.12, 1.5, z + 1.7, PI / 2, 0.8);
    // Reifenstapel und ein Kanister: er ist Autohändler
    P.tires(b, cx + 1.3, z - 1.6, 3); P.jerry(b, cx + 0.9, z - 1.9, 0xa02a20, 0.4);
    S.nookAt = [cx - 0.3, z + 0.2, PI / 2 + 0.5];   // Sitzplatz für Dex Marlow
  }

  /* ---------- die eigene Halle: Holz, warm, Wohnecke und Deko-Plätze ---------- */
  // Ausstellungshalle: wenig Gerümpel, Bänke an der Rückwand, Banner, Feuerlöscher
  function furnishDisplay(b, S, rnd) {
    const w = S.w, d = S.d, BK = d / 2 - 0.6;
    for (let k = 0; k < Math.max(1, Math.floor(w / 18)); k++) { const x = -w / 2 + 6 + k * 18; if (x > w / 2 - 4) break;
      b.at(x, 0, BK - 1.0, PI, () => { b.box(2.4, 0.08, 0.5, 0x7a5a3a, 0, 0.46, 0, 0, 0, 0, { em: 0.14 }); b.box(2.4, 0.45, 0.06, 0x7a5a3a, 0, 0.8, 0.24); for (const q of [-1.05, 1.05]) b.box(0.08, 0.46, 0.45, 0x2a2a2a, q, 0.23, 0); b.solid(-1.25, 1.25, -0.3, 0.3); }); }
    for (let k = 0; k < Math.floor(w / 9); k++) poster(b, ['plane', 'hills', 'sun', 'pin', 'fish'][k % 5], -w / 2 + 4 + k * 9, 2.2, BK + 0.34, PI, 1.4);
    for (const s of [-1, 1]) { P.extinguisher(b, s * (w / 2 - 0.35), 1.1, -d / 2 + 3); P.extinguisher(b, s * (w / 2 - 0.35), 1.1, d * 0.2); }
    { const me = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(14, w * 0.4), Math.min(14, w * 0.4) / 4), textMat(S.name || 'COLLECTION', '#e8dcc0', '#2a3a4a', 'Georgia, serif')); me.position.set(0, Math.min(S.hW - 1.5, 3 + w * 0.08), BK + 0.3); me.rotation.y = PI; b.add(me); }
    P.toolchest(b, w / 2 - 1.2, BK - 1.0, PI); P.cones(b, -w / 2 + 3.2, -d / 2 + 1.8, 3); P.chocks(b, w / 2 - 2.5, -d / 2 + 1.6);
  }
  function homeShell(b, S, rnd) {
    const w = S.w, d = S.d, BK = d / 2 - 0.6, L0 = -w / 2, F0 = -d / 2;   // Wohnecke hinten links bleibt gleich groß, die Werkstatt rechts vorn
    const lng = !!S.lounge && w >= 90, LG = { x0: w / 2 - 28, x1: w / 2 - 2.05, z0: d / 2 - 12, z1: d / 2 - 0.35, y: 6 }, upL = lng && S.living === 'lounge';
    // Hangar-Terminal links vorn: Pult mit Bildschirm und Ladeschale fürs Pad (Flugzeuge, Stellplätze)
    { const z = F0 + 5.0, x = L0 + 0.75;
      b.box(0.9, 1.0, 1.4, 0x2a2e34, x, 0.5, z, 0, 0, 0, { tex: 'metal', em: 0.1 }); b.box(1.0, 0.06, 1.5, 0x3a3e44, x, 1.03, z, 0, 0, 0, { em: 0.1 });
      b.box(0.1, 0.9, 1.4, 0x16181c, x - 0.35, 1.62, z, 0, 0, -0.25); b.box(0.02, 0.76, 1.26, 0x2a7a6a, x - 0.28, 1.62, z, 0, 0, -0.25, { b: true });
      for (let k = 0; k < 5; k++) b.box(0.01, 0.05, 0.5 + (k % 2) * 0.3, 0x9affd8, x - 0.265, 1.86 - k * 0.12, z - 0.3, 0, 0, -0.25, { b: true });
      for (let k = 0; k < 3; k++) b.box(0.01, 0.18, 0.22, k ? 0x4ad0a0 : 0xffd27a, x - 0.265, 1.62, z + 0.22 + k * 0.17, 0, 0, -0.25, { b: true });
      b.box(0.42, 0.03, 0.6, 0x101214, x + 0.1, 1.08, z - 0.25, -0.2, 0, 0); b.box(0.36, 0.01, 0.52, 0x3aa08a, x + 0.1, 1.1, z - 0.25, -0.2, 0, 0, { b: true });
      b.box(0.2, 0.02, 0.2, 0x3a3e44, x + 0.15, 1.07, z + 0.4); b.glow(0x6af0c8, 2.4, x - 0.1, 1.7, z); b.solid(x - 0.5, x + 0.5, z - 0.75, z + 0.75);
      sign(b, 'HANGAR CONTROL', L0 + 0.08, 2.75, z, PI / 2, 1.9, 'dark');
      b.spot({ id: 'fleet', x: L0 + 2.0, z, label: 'pick up the hangar pad (aircraft and parking bays)' }); }
    // Lounge auf der Empore (große Halle): Glasgeländer, Treppe, Sofas, Bar
    if (lng) { const { x0, x1, z0, z1, y } = LG, cx = (x0 + x1) / 2;
      b.box(x1 - x0, 0.3, z1 - z0, 0x3a2e24, cx, y - 0.15, (z0 + z1) / 2, 0, 0, 0, { em: 0.12, tex: 'fab' }); b.box(x1 - x0 - 0.2, 0.02, z1 - z0 - 0.2, 0x7a5a3a, cx, y + 0.01, (z0 + z1) / 2, 0, 0, 0, { em: 0.18, tex: 'fab' }); b.floor(x0, x1, z0, z1, y);
      for (let x = x0 + 0.4; x < x1; x += 6.4) { b.box(0.4, y, 0.4, 0x2a2a2a, x, y / 2, z0 + 0.3, 0, 0, 0, { em: 0.08, tex: 'metal' }); b.solid(x - 0.25, x + 0.25, z0 + 0.05, z0 + 0.55, -1, y - 0.2); }
      for (let x = x0 + 1; x < x1; x += 3) b.box(0.6, 0.04, 0.1, 0xffd9a0, x, y - 0.31, z0 + 1.5, 0, 0, 0, { b: true });
      const glass = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, ry = Math.atan2(bx - ax, bz - az) + PI / 2;
        b.box(L, 1.0, 0.04, 0x9cc0d4, mx, y + 0.55, mz, 0, ry, 0, { b: true, op: 0.22 }); b.box(L, 0.08, 0.1, 0xb8b8b0, mx, y + 1.08, mz, 0, ry, 0, { em: 0.2, tex: 'metal' }); b.box(L, 0.06, 0.06, 0x2a2a2a, mx, y + 0.05, mz, 0, ry, 0);
        b.solid(Math.min(ax, bx) - 0.07, Math.max(ax, bx) + 0.07, Math.min(az, bz) - 0.07, Math.max(az, bz) + 0.07, y - 0.3, y + 1.25); };
      glass(x0 + 2.3, z0, x1, z0); glass(x0, z0, x0, z1); glass(x0, z0, x0 + 0.15, z0);
      const run = y / 0.62, n = Math.ceil(y / 0.19); for (let k = 0; k < n; k++) b.box(1.9, 0.06, run / n + 0.03, 0x5a4632, x0 + 1.2, (k + 1) * y / n - 0.03, z0 - run + (k + 0.5) * run / n, 0, 0, 0, { em: 0.14, tex: 'fab' });
      for (const x of [x0 + 0.24, x0 + 2.16]) { b.beam([x, 0.05, z0 - run], [x, y, z0], 0.1, 0x2a2a2a, { em: 0.08 }); b.beam([x, 1.0, z0 - run], [x, y + 1.05, z0], 0.05, 0xb8b8b0, { em: 0.2 }); }
      b.ramp(x0 + 0.25, x0 + 2.15, z0 - run, z0, 0, y, 'z', 1);
      if (!upL) { b.at(cx, y, 0, 0, () => {
        P.rug(b, -2, z0 + 5.5, 6, 4, 0x5a2a22); P.couch(b, -2, z0 + 7.6, 0, 0x3a4a5a); P.couch(b, -4.6, z0 + 5.4, PI / 2, 0x3a4a5a); b.box(1.6, 0.4, 0.9, 0x5a3a22, -2, 0.2, z0 + 5.4, 0, 0, 0, { em: 0.15 }); b.solid(-2.8, -1.2, z0 + 4.95, z0 + 5.85);
        b.box(5.0, 1.1, 0.7, 0x3a2418, 6.2, 0.55, z1 - 1.5, 0, 0, 0, { em: 0.15, tex: 'fab' }); b.box(5.2, 0.06, 0.8, 0xb08d4a, 6.2, 1.12, z1 - 1.5, 0, 0, 0, { em: 0.3 }); b.solid(3.6, 8.8, z1 - 1.9, z1 - 1.1);
        for (let k = 0; k < 4; k++) { b.cyl(0.2, 0.2, 0.05, 10, 0x8a2a20, 4.4 + k * 1.2, 0.75, z1 - 2.4, 0, 0, 0, { em: 0.2 }); b.cyl(0.03, 0.03, 0.72, 6, 0x2a2a2a, 4.4 + k * 1.2, 0.37, z1 - 2.4); }
        for (let k = 0; k < 10; k++) b.cyl(0.05, 0.05, 0.28, 8, [0x2a5a3a, 0x6a2a1a, 0xc8a060, 0x3a3a6a][k % 4], 4.3 + k * 0.42, 1.95, z1 - 0.5, 0, 0, 0, { em: 0.3 }); b.box(5.0, 0.04, 0.3, 0x5a3a22, 6.2, 1.8, z1 - 0.5, 0, 0, 0, { em: 0.15 });
        for (const x of [-9, 10.4]) { b.cyl(0.3, 0.24, 0.5, 10, 0x6a4a3a, x, 0.25, z0 + 1.2, 0, 0, 0, { em: 0.15 }); b.sph(0.8, 0x2a5a30, x, 1.2, z0 + 1.2, 1, 1.3, 1, { em: 0.12 }); b.solid(x - 0.4, x + 0.4, z0 + 0.8, z0 + 1.6); }
        b.cyl(0.03, 0.03, 1.8, 6, 0x2a2a2a, -6, 0.9, z0 + 8.6); b.cyl(0.25, 0.18, 0.3, 10, 0xe8d8b0, -6, 1.85, z0 + 8.6, 0, 0, 0, { b: true }); b.glow(0xffd08a, 3.5, -6, 1.8, z0 + 8.6);
        b.spot({ id: 'lsofa', x: -2, z: z0 + 6.6, label: 'sit down and look over the hangar' }); b.spot({ id: 'bar', x: 6.2, z: z1 - 2.6, label: 'pour yourself something warm' }); }); }
    }
    // Leiter, Farbeimer und die Planungstafel: hier wird die Halle eingerichtet und die Piste ausgebaut
    { const lz = F0 + 10.4; P.ladder(b, L0 + 0.55, lz, PI / 2, 3.2);
      for (const [dx, dz, c] of [[1.0, 1.0, 0x8a3a2c], [1.45, 1.25, 0x4a6048], [1.15, 1.6, 0xd8d2c4]]) { b.cyl(0.17, 0.15, 0.32, 10, 0xb8b8b0, L0 + dx, 0.29, lz + dz, 0, 0, 0, { em: 0.15, tex: 'metal' }); b.cyl(0.165, 0.165, 0.02, 10, c, L0 + dx, 0.455, lz + dz, 0, 0, 0, { em: 0.3 }); b.cyl(0.17, 0.17, 0.06, 10, c, L0 + dx, 0.27, lz + dz, 0, 0, 0, { em: 0.3 }); }
      b.box(0.04, 0.5, 0.06, 0x7a5a3a, L0 + 1.0, 0.62, lz + 1.0, 0.3, 0, 0.2); b.box(0.12, 0.08, 0.03, 0x8a3a2c, L0 + 1.05, 0.88, lz + 1.05, 0.3, 0, 0.2); b.solid(L0 + 0.7, L0 + 1.75, lz + 0.7, lz + 1.9);
      b.box(0.08, 1.8, 2.6, 0x5a3a22, L0 + 0.3, 1.9, lz - 1.9, 0, 0, 0, { em: 0.14 }); b.box(0.02, 1.6, 2.4, 0xefe6d2, L0 + 0.35, 1.9, lz - 1.9, 0, 0, 0, { em: 0.35 });
      for (let k = 0; k < 9; k++) b.box(0.01, 0.04, 0.9 + (k * 37 % 5) * 0.25, 0x3a3228, L0 + 0.37, 2.5 - k * 0.15, lz - 2.6 + (k * 37 % 5) * 0.12);
      b.box(0.01, 0.5, 0.8, 0x7a9ab0, L0 + 0.37, 1.45, lz - 1.3, 0, 0, 0, { em: 0.3 }); b.box(0.012, 0.06, 0.06, 0xa02a20, L0 + 0.38, 1.6, lz - 1.1);
      b.spot({ id: 'planner', x: L0 + 1.6, z: lz - 1.2, label: 'open the hangar editor (areas and furniture, from above)' }); }
    P.cones(b, -w / 2 + 1.4, -d / 2 + 1.6, 3); P.chocks(b, -w / 2 + 2.4, -d / 2 + 1.4);
  }


  /* ---------- Bereiche der eigenen Halle: abgetrennte Module, frei platzierbar (Mitte = Ursprung, Rückwand bei +z, offen nach −z) ---------- */
  const ZONES = {
    living: { w: 12, d: 8, name: 'Living quarters', desc: 'Warm floorboards: the floor of your home, three wall pieces long and two deep. Build walls around it with the hangar editor (wall, wall with a door, wall with a window); once it is closed on all four sides it gets a roof and a lamp. Kitchen, beds, seats and the rest are furniture you place inside, or anywhere, as many as you like.' },
    work: { w: 12, d: 4, name: 'Workshop', desc: 'Workbench, tool chest, compressor, tyres and drums.' },
    tuning: { w: 8, d: 4, name: 'Tuning shop', desc: 'Paint, loadout and engine work for the aircraft in the hangar.', price: 400 },
    office: { w: 8, d: 8, name: 'Office', desc: 'A real desk with a computer: contracts, repairs and the shop, like the living-room desk. A floor on the 4 m wall grid; it comes with walls and a door, which you can swap or take down to join it to other rooms.', price: 260 },
    gym: { w: 8, d: 8, name: 'Gym', desc: 'Bench, weights and a heavy bag. Long winters need it. A floor on the 4 m wall grid; it comes with walls and a door, which you can swap or take down to join it to other rooms.', price: 180 },
    bar: { w: 12, d: 8, name: 'Bar and pool room', desc: 'A bar with stools, a pool table and a dart board. A floor on the 4 m wall grid; it comes with walls and a door, which you can swap or take down to join it to other rooms.', price: 320 }
  };
  const PW_ = { em: 0.16, tex: 'fab', id: 'paint' };
  // Trennwände: hinten und an beiden Seiten, oben mit Leiste; vorn offen
  function zoneWalls(b, w, d, col) {
    const h = 2.7, t = 0.12;
    b.box(w, h, t, 0x9a7a58, 0, h / 2, d / 2 - t / 2, 0, 0, 0, PW_); b.solid(-w / 2, w / 2, d / 2 - t, d / 2);
    for (const s of [-1, 1]) { b.box(t, h, d, 0x9a7a58, s * (w / 2 - t / 2), h / 2, 0, 0, 0, 0, PW_); b.solid(s * (w / 2 - t) - (s < 0 ? 0 : 0), s * (w / 2 - t) + (s < 0 ? -t : t), -d / 2, d / 2);
      b.box(0.2, 0.08, d + 0.04, col || 0x3a2a1e, s * (w / 2 - t / 2), h + 0.04, 0, 0, 0, 0, { em: 0.15 }); b.box(0.16, 0.12, 0.16, col || 0x3a2a1e, s * (w / 2 - t / 2), 0.06, -d / 2 + 0.08); }
    b.box(w + 0.04, 0.08, 0.2, col || 0x3a2a1e, 0, h + 0.04, d / 2 - t / 2, 0, 0, 0, { em: 0.15 });
    for (let x = -w / 2 + 1.2; x < w / 2 - 0.6; x += 2.4) b.box(0.06, h, 0.04, col || 0x3a2a1e, x, h / 2, d / 2 - t - 0.02, 0, 0, 0, { em: 0.12 });
  }
  function zoneLamp(b, x, z, c) { b.cyl(0.01, 0.01, 0.8, 4, 0x2a2a2a, x, 3.1, z); b.cyl(0.08, 0.3, 0.18, 10, 0x2a3a2a, x, 2.65, z, 0, 0, 0, { em: 0.2 }); b.sph(0.08, c || 0xffe0a8, x, 2.56, z, 1, 1, 1, { b: true }); b.glow(c || 0xffd08a, 5, x, 2.4, z); }
  function zoneSign(b, text, w, d, sty) { sign(b, text, 0, 2.35, d / 2 - 0.24, PI, Math.min(w * 0.5, 4.2), sty || 'dark'); }
  function zoneItem(id, S, opt) {
    id = String(id).split('~')[0];
    const b = Builder(), Z = ZONES[id], w = Z.w, d = Z.d, rnd = rngOf(id.length * 77 + 3), walls = false; void opt; void walls;
    if (id === 'living') { const L0 = -w / 2, BK = d / 2 - 0.6;
    // Holzdielen über dem Beton im Wohnbereich (hinten), Werkstatt vorn rechts
    b.box(w - 0.3, 0.012, d - 0.3, 0x8a6a48, 0, 0.124, 0, 0, 0, 0, { em: 0.16, tex: 'fab' });
    for (let k = 1; k < 16; k++) b.box(w - 0.3, 0.003, 0.03, 0x5a4028, 0, 0.131, -d / 2 + 0.15 + k * (d - 0.3) / 16);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.3, 0.02, 0.3, 0xd9b02a, s * (w / 2 - 0.3), 0.135, t * (d / 2 - 0.3), 0, 0, 0, { em: 0.35 }); void L0; void BK;
    }
    else if (id === 'work') {
      b.box(w - 0.3, 0.012, 0.18, 0xd9b02a, 0, 0.128, -d / 2 + 0.12, 0, 0, 0, { em: 0.35 }); for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.7) b.box(0.3, 0.014, 0.17, 0x1a1a1a, x, 0.13, -d / 2 + 0.12, 0, 0.6, 0);
      P.bench(b, -4.4, d / 2 - 0.75, 0, 3.6, rnd); P.toolchest(b, -1.9, d / 2 - 0.85, PI);
      b.at(2.2, 0, d / 2 - 0.9, PI / 2, () => P.compressor(b, 0, 0)); P.extinguisher(b, 0.6, 1.1, d / 2 - 0.3); P.tires(b, 5.2, d / 2 - 0.9, 3);
      for (let k = 0; k < 3; k++) P.drum(b, 3.3 + k * 0.6, d / 2 - 0.7 - (k % 2) * 0.55, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k]);
      for (let k = 0; k < 4; k++) b.box(0.9, 0.04, 0.3, 0x5a4632, -4.4 + (k % 2) * 1.0, 1.9 + Math.floor(k / 2) * 0.45, d / 2 - 0.3, 0, 0, 0, { em: 0.15 });
      zoneLamp(b, -4.4, 0.2); zoneLamp(b, 3.2, 0.2); zoneSign(b, 'WORKSHOP', w, d);
    }
    else if (id === 'tuning') {
      b.box(3.0, 1.8, 0.06, 0x8a7a5a, 0.6, 1.6, d / 2 - 0.3, 0, 0, 0, { em: 0.2, tex: 'fab' });
      for (let k = 0; k < 14; k++) b.box(0.05, 0.08 + (k % 3) * 0.1, 0.05, [0xa02a20, 0x2a2a2a, 0xd9b02a, 0x8a8e90][k % 4], 0.6 - 1.2 + Math.floor(k / 4) * 0.7, 1.0 + (k % 4) * 0.35, d / 2 - 0.36);
      for (let k = 0; k < 3; k++) { b.cyl(0.05, 0.05, 0.25, 6, 0x8a8e90, 1.5 - k * 0.25, 1.3, d / 2 - 0.5, PI / 2, 0, 0); b.cyl(0.07, 0.07, 0.12, 8, [0xa02a20, 0x2a5a8a, 0xf0ead8][k], 1.5 - k * 0.25, 1.45, d / 2 - 0.5); }
      b.box(0.6, 0.9, 0.7, 0x3a3e42, -1.9, 0.45, d / 2 - 1.0, 0, 0, 0, { em: 0.12, tex: 'metal' }); b.box(0.5, 0.36, 0.04, 0x2a5a3a, -1.9, 1.15, d / 2 - 1.32, -0.3, 0, 0, { b: true }); b.solid(-2.25, -1.55, d / 2 - 1.4, d / 2 - 0.6);
      b.box(2.6, 0.6, 0.03, 0xa02a20, 0, 2.75, d / 2 - 0.26, 0, 0, 0, { em: 0.3 }); sign(b, 'TUNING · PAINT · LOADOUT', 0, 2.75, d / 2 - 0.29, PI, 2.4, 'red');
      for (const dx of [-0.9, 0.9]) b.box(0.12, 0.012, 0.9, 0xd9b02a, dx, 0.13, -d / 2 + 0.3, 0, 0, 0, { em: 0.4 });
      zoneLamp(b, 0.6, 0, 0xffe8d0);
      b.spot({ id: 'tuning', x: -1.0, z: -0.4, label: 'open the tuning shop (paint, loadout, engine)' });
    }
    else if (id === 'office') {
      b.box(w - 0.3, 0.03, d - 0.3, 0x3a4a5a, 0, 0.14, 0, 0, 0, 0, { em: 0.14, tex: 'fab' });
      // Schreibtisch mit Rechner, Stuhl davor
      b.box(2.4, 0.06, 1.0, 0x5a3a22, 0, 0.76, 0.6, 0, 0, 0, { em: 0.18 }); for (const x of [-1.1, 1.1]) b.box(0.08, 0.74, 0.9, 0x4a2e1a, x, 0.38, 0.6); b.solid(-1.2, 1.2, 0.1, 1.1);
      b.box(0.62, 0.44, 0.06, 0x1a1a1a, -0.3, 1.12, 0.95); b.box(0.56, 0.38, 0.02, 0x4a9ad0, -0.3, 1.12, 0.91, 0, 0, 0, { b: true }); b.box(0.1, 0.2, 0.1, 0x1a1a1a, -0.3, 0.88, 0.98); b.glow(0x6ab0ff, 2.2, -0.3, 1.12, 0.8);
      b.box(0.5, 0.03, 0.18, 0x2a2a2a, -0.3, 0.8, 0.5); b.box(0.36, 0.05, 0.26, 0xd8d0c0, 0.6, 0.8, 0.55, 0, 0.3, 0, { em: 0.3 }); P.mug(b, 0.95, 0.79, 0.8, 0xa02a20);
      P.chair(b, 0, -0.25, PI, 0x2a2a2a);
      // Aktenschränke, Tresor, Karte, Pflanze
      for (let k = 0; k < 3; k++) { const x = -w / 2 + 0.6 + k * 0.62; b.box(0.55, 1.3, 0.6, 0x6a7078, x, 0.65, d / 2 - 0.45, 0, 0, 0, { em: 0.12, tex: 'metal' }); for (let j = 0; j < 3; j++) b.box(0.3, 0.04, 0.02, 0xd8d0c0, x, 0.3 + j * 0.4, d / 2 - 0.76); }
      b.solid(-w / 2 + 0.25, -w / 2 + 2.1, d / 2 - 0.8, d / 2);
      b.box(0.8, 0.9, 0.7, 0x2a2e30, w / 2 - 0.65, 0.45, d / 2 - 0.5, 0, 0, 0, { em: 0.1, tex: 'metal' }); b.cyl(0.12, 0.12, 0.04, 12, 0xb08d4a, w / 2 - 0.65, 0.55, d / 2 - 0.86, PI / 2, 0, 0, { em: 0.4 }); b.solid(w / 2 - 1.1, w / 2 - 0.2, d / 2 - 0.9, d / 2);
      { const me = poster(b, 'map', 1.8, 1.7, d / 2 - 0.24, PI, 1.8); } b.box(1.5, 1.2, 0.03, 0x3a2a1a, 1.8, 1.7, d / 2 - 0.22);
      b.cyl(0.25, 0.2, 0.4, 10, 0x8a4a2a, w / 2 - 0.6, 0.2, -d / 2 + 0.7, 0, 0, 0, { em: 0.15 }); b.sph(0.5, 0x2a5a30, w / 2 - 0.6, 0.85, -d / 2 + 0.7, 1, 1.3, 1, { em: 0.12 }); b.solid(w / 2 - 0.95, w / 2 - 0.25, -d / 2 + 0.35, -d / 2 + 1.05);
      b.cyl(0.03, 0.03, 1.7, 6, 0x3a2a1a, -w / 2 + 0.6, 0.85, -d / 2 + 0.7); b.sph(0.2, 0x5a3a2a, -w / 2 + 0.6, 1.7, -d / 2 + 0.7, 1, 0.5, 1, { em: 0.15 }); b.box(0.4, 0.7, 0.2, 0x6a2a20, -w / 2 + 0.75, 1.3, -d / 2 + 0.7, 0, 0, 0, { em: 0.2, tex: 'fab' });
      zoneLamp(b, 0, 0.4); zoneSign(b, 'OFFICE', w, d);
      b.spot({ id: 'office', x: 0, z: -1.0, label: 'sit at the office desk (contracts, repairs, shop)' });
    }
    else if (id === 'gym') {
      b.box(w - 0.3, 0.04, d - 0.3, 0x2a2a2c, 0, 0.14, 0, 0, 0, 0, { em: 0.1 }); for (let k = 0; k < 6; k++) b.box(w - 0.4, 0.005, 0.02, 0x1a1a1a, 0, 0.165, -d / 2 + 0.5 + k * (d - 1) / 5);
      // Hantelbank mit Stange
      b.box(0.4, 0.45, 1.4, 0x8a2a20, -1.6, 0.36, 0.2, 0, 0, 0, { em: 0.18, tex: 'fab' }); for (const x of [-2.15, -1.05]) b.box(0.06, 1.2, 0.06, 0x2a2a2a, x, 0.6, 0.85);
      b.cyl(0.025, 0.025, 1.8, 6, 0xb8b8b0, -1.6, 1.15, 0.85, 0, 0, PI / 2, { em: 0.3 }); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) b.cyl(0.22 - k * 0.05, 0.22 - k * 0.05, 0.05, 12, 0x1a1a1a, -1.6 + s * (0.72 + k * 0.06), 1.15, 0.85, 0, 0, PI / 2);
      b.solid(-2.3, -0.9, -0.5, 1.0);
      // Hantelregal an der Rückwand, Spiegel
      b.box(2.0, 0.6, 0.45, 0x2a2a2a, 1.4, 0.3, d / 2 - 0.4, 0, 0, 0, { tex: 'metal', em: 0.1 }); for (let k = 0; k < 8; k++) b.cyl(0.07 + k * 0.006, 0.07 + k * 0.006, 0.25, 8, 0x3a3a3a, 0.55 + k * 0.24, 0.68, d / 2 - 0.4, 0, 0, PI / 2); b.solid(0.4, 2.4, d / 2 - 0.65, d / 2);
      b.box(2.4, 1.6, 0.03, 0xc8d8e0, -1.4, 1.6, d / 2 - 0.25, 0, 0, 0, { em: 0.4 });
      // Sandsack am Galgen
      b.box(0.1, 2.6, 0.1, 0x2a2a2a, w / 2 - 0.5, 1.3, -0.8); b.box(1.2, 0.1, 0.1, 0x2a2a2a, w / 2 - 1.05, 2.6, -0.8); b.cyl(0.01, 0.01, 0.5, 4, 0x8a8a8a, w / 2 - 1.5, 2.3, -0.8);
      b.cyl(0.24, 0.24, 1.1, 12, 0x6a2a1a, w / 2 - 1.5, 1.5, -0.8, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.solid(w / 2 - 1.8, w / 2 - 0.4, -1.1, -0.5);
      b.box(1.8, 0.03, 0.8, 0x3a6a5a, 0.6, 0.16, -1.6, 0, 0, 0, { em: 0.15 });
      zoneLamp(b, 0, 0); zoneSign(b, 'GYM', w, d);
      b.spot({ id: 'gym', x: -0.6, z: 0.0, label: 'lift some weights' });
    }
    else if (id === 'bar') {
      b.box(w - 0.3, 0.03, d - 0.3, 0x6a4a30, 0, 0.14, 0, 0, 0, 0, { em: 0.16, tex: 'fab' }); for (let k = 0; k < 16; k++) b.box(w - 0.3, 0.005, 0.03, 0x4a3020, 0, 0.16, -d / 2 + 0.2 + k * (d - 0.4) / 15);
      // Theke, Regal mit Flaschen, Hocker
      const bz = d / 2 - 1.6; b.box(5.2, 1.1, 0.7, 0x3a2418, 1.8, 0.55, bz, 0, 0, 0, { em: 0.15, tex: 'fab' }); b.box(5.4, 0.06, 0.8, 0xb08d4a, 1.8, 1.12, bz, 0, 0, 0, { em: 0.3 }); b.solid(-0.9, 4.5, bz - 0.4, bz + 0.4);
      for (let k = 0; k < 2; k++) b.box(5.0, 0.04, 0.3, 0x5a3a22, 1.8, 1.5 + k * 0.5, d / 2 - 0.3, 0, 0, 0, { em: 0.15 });
      for (let k = 0; k < 22; k++) b.cyl(0.05, 0.05, 0.28, 8, [0x2a5a3a, 0x6a2a1a, 0xc8a060, 0x3a3a6a, 0xd8d0c0][k % 5], -0.5 + (k % 11) * 0.45, 1.66 + Math.floor(k / 11) * 0.5, d / 2 - 0.3, 0, 0, 0, { em: 0.35 });
      for (let k = 0; k < 4; k++) { b.cyl(0.2, 0.2, 0.05, 10, 0x8a2a20, 0.2 + k * 1.1, 0.75, bz - 0.85, 0, 0, 0, { em: 0.2 }); b.cyl(0.03, 0.03, 0.72, 6, 0x2a2a2a, 0.2 + k * 1.1, 0.37, bz - 0.85); }
      // Billardtisch
      { const px = -2.5, pz = -0.6; b.box(2.6, 0.18, 1.5, 0x3a2418, px, 0.78, pz, 0, 0, 0, { em: 0.15 }); b.box(2.3, 0.02, 1.2, 0x1e5a32, px, 0.88, pz, 0, 0, 0, { em: 0.2, tex: 'fab' });
        for (const [x, z] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) b.box(0.18, 0.72, 0.18, 0x2a1a10, px + x, 0.36, pz + z);
        for (let k = 0; k < 7; k++) b.sph(0.04, [0xd8d0c0, 0xa02a20, 0xd9b02a, 0x2a4a8a, 0x1a1a1a, 0x5a2a6a, 0x2a6a3a][k], px - 0.4 + (k % 4) * 0.18, 0.93, pz - 0.2 + Math.floor(k / 4) * 0.3, 1, 1, 1, { em: 0.3 });
        b.box(1.5, 0.03, 0.03, 0x8a6a42, px + 0.3, 0.92, pz + 0.45, 0, 0.3, 0); b.solid(px - 1.35, px + 1.35, pz - 0.8, pz + 0.8);
        b.cyl(0.01, 0.01, 1.0, 4, 0x2a2a2a, px, 3.0, pz); b.box(1.6, 0.12, 0.4, 0x1e3a2a, px, 2.5, pz, 0, 0, 0, { em: 0.2 }); b.box(1.5, 0.02, 0.3, 0xfff0c0, px, 2.43, pz, 0, 0, 0, { b: true }); b.glow(0xffe8b0, 5, px, 2.2, pz);
        b.spot({ id: 'pool', x: px, z: pz - 1.3, label: 'play a frame of pool' }); }
      // Dartscheibe an der linken Wand, Leuchtschild
      b.cyl(0.25, 0.25, 0.04, 16, 0x1a1a1a, -w / 2 + 0.26, 1.7, 1.6, 0, 0, PI / 2); for (const [r, c] of [[0.2, 0xd8c8a0], [0.12, 0xa02a20], [0.04, 0x2a6a3a]]) b.cyl(r, r, 0.045, 16, c, -w / 2 + 0.27, 1.7, 1.6, 0, 0, PI / 2, { em: 0.3 });
      b.spot({ id: 'darts', x: -w / 2 + 2.6, z: 1.6, label: 'throw a few darts' });
      b.box(1.6, 0.4, 0.04, 0x1a1a1a, 1.8, 2.45, d / 2 - 0.26); b.box(1.4, 0.24, 0.02, 0xff5a8a, 1.8, 2.45, d / 2 - 0.29, 0, 0, 0, { b: true }); b.glow(0xff5a8a, 3.4, 1.8, 2.45, d / 2 - 0.5);
      zoneLamp(b, 1.8, bz - 0.4); zoneLamp(b, 3.8, -1.6);
      b.spot({ id: 'bar', x: 1.8, z: bz - 1.3, label: 'pour yourself something warm' });
    }
    b.done(); return b;
  }

  /* ---------- Möbel: frei platzierbar, gekauft am Pad (Ursprung Mitte, Vorderseite −z) ---------- */
  const FURN = [
    ['couch', 'old couch', 30, 'living'], ['chester', 'leather chesterfield', 55, 'living'], ['armchair', 'armchair', 18, 'living'], ['table', 'table and four chairs', 26, 'living'],
    ['coffee', 'coffee table', 10, 'living'], ['bookcase', 'bookcase', 22, 'living'], ['lamp', 'standard lamp', 12, 'living'], ['rugr', 'red rug', 8, 'living'], ['rugb', 'round blue rug', 14, 'living'],
    ['fir', 'potted fir', 12, 'living'], ['heater', 'drum stove', 20, 'living'], ['tv', 'television on a stand', 40, 'living'], ['arcade', 'arcade machine', 60, 'living'], ['trophy', 'trophy cabinet', 30, 'living'],
    ['piano', 'upright piano', 45, 'living'], ['palm', 'palm under a grow lamp', 16, 'living'], ['wskull', 'wendigo skull on a plinth', 0, 'living', 'wendigo'],
    ['engine', 'radial engine on a stand', 15, 'hangar'], ['jet', 'jet engine on a cradle', 30, 'hangar'], ['prop', 'propeller display', 12, 'hangar'], ['rack', 'spare-parts rack', 10, 'hangar'], ['crates', 'crate stack', 6, 'hangar'],
    ['bench', 'workbench and tool chest', 14, 'hangar'], ['gunbench', 'weapon workbench', 600, 'hangar'], ['chest', 'tool chest', 12, 'hangar'], ['wing', 'wing section on trestles', 24, 'hangar'], ['nose', 'nose cone and cowlings', 18, 'hangar'], ['drums', 'oil drums', 4, 'hangar'],
    ['pallets', 'pallets and sacks', 5, 'hangar'], ['tyres', 'stack of tyres', 4, 'hangar'], ['tug', 'tow tug', 20, 'hangar'], ['car', 'old car under a tarp', 40, 'hangar'], ['bike', 'old motorbike', 35, 'hangar'], ['boat', 'little boat on a trailer', 42, 'hangar']
  ];
  const DECOR_S = { w: 20, d: 20, hW: 8 };
  function furnItem(id) {
    if (id === 'kitchen' || id === 'bed' || id === 'desk') return homePiece(id);
    { const m = /^d_([a-z]+)_(\w+)$/.exec(id); if (m) return decorItem(m[1], m[2], DECOR_S); }
    const b = Builder(), rnd = rngOf(id.length * 31 + id.charCodeAt(0));
    if (id === 'couch' || id === 'chester') { P.couch(b, 0, 0, 0, id === 'couch' ? 0x3a4a5a : 0x5a2a1a); if (id === 'chester') for (let k = 0; k < 8; k++) b.sph(0.03, 0x2a1a10, -0.9 + k * 0.26, 0.75, 0.24); b.spot({ id: 'fsit', x: 0, z: -1.0, label: 'sit down', seat: [0, 0.15], look: [0, -4] }); }
    else if (id === 'armchair') { const C = 0x6a4a3a; b.box(0.9, 0.42, 0.85, C, 0, 0.21, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.9, 0.6, 0.2, C, 0, 0.65, 0.32, -0.12, 0, 0, { em: 0.14, tex: 'fab' }); for (const s of [-1, 1]) b.box(0.16, 0.6, 0.85, C, s * 0.44, 0.35, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.66, 0.12, 0.6, 0xb8a888, 0, 0.47, -0.05, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.solid(-0.5, 0.5, -0.45, 0.45); b.spot({ id: 'fsit', x: 0, z: -0.9, label: 'sit down', seat: [0, 0.1], look: [0, -4] }); }
    else if (id === 'table') { b.box(1.8, 0.06, 1.0, 0x6a4a2a, 0, 0.76, 0, 0, 0, 0, { em: 0.18 }); for (const [x, z] of [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]]) b.box(0.07, 0.74, 0.07, 0x4a2e1a, x, 0.37, z); b.solid(-0.9, 0.9, -0.5, 0.5);
      for (const [x, z, r] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, PI], [0.45, 0.75, PI]]) P.chair(b, x, z, r + PI, 0x5a3a2a); P.mug(b, 0.2, 0.79, 0.1); b.cyl(0.12, 0.08, 0.1, 10, 0xd8d0c0, -0.3, 0.84, 0, 0, 0, 0, { em: 0.3 }); }
    else if (id === 'coffee') { b.box(1.3, 0.06, 0.7, 0x5a3a22, 0, 0.42, 0, 0, 0, 0, { em: 0.18 }); for (const [x, z] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) b.box(0.06, 0.4, 0.06, 0x3a2416, x, 0.2, z); P.mug(b, 0.2, 0.45, 0.05, 0xd8c050); b.box(0.3, 0.03, 0.22, 0xa02a20, -0.25, 0.46, 0, 0, 0.3, 0, { em: 0.3 }); b.solid(-0.65, 0.65, -0.35, 0.35); }
    else if (id === 'bookcase') { b.box(1.6, 2.1, 0.4, 0x5a3a22, 0, 1.05, 0.0, 0, 0, 0, { em: 0.15, tex: 'fab' }); for (let y = 0.35; y < 2.0; y += 0.42) { let x = -0.72; while (x < 0.68) { const t = 0.04 + rnd() * 0.05, h = 0.22 + rnd() * 0.12; b.box(t, h, 0.26, [0x7a2a22, 0x2a4a6a, 0x3a5a3a, 0x8a6a3a, 0x5a3a5a][Math.floor(rnd() * 5)], x + t / 2, y + h / 2, -0.04, 0, 0, 0, { em: 0.22 }); x += t + 0.01; } } b.solid(-0.8, 0.8, -0.2, 0.2); }
    else if (id === 'lamp') { b.cyl(0.18, 0.2, 0.05, 10, 0x2a2a2a, 0, 0.03, 0); b.cyl(0.02, 0.02, 1.6, 6, 0x2a2a2a, 0, 0.82, 0); b.cyl(0.18, 0.28, 0.3, 10, 0xe8d8b0, 0, 1.72, 0, 0, 0, 0, { b: true }); b.glow(0xffd08a, 3.8, 0, 1.65, 0); b.solid(-0.2, 0.2, -0.2, 0.2); }
    else if (id === 'rugr') P.rug(b, 0, 0, 3.4, 2.4, 0x8a2a22);
    else if (id === 'rugb') { for (let k = 0; k < 5; k++) b.cyl(1.4 - k * 0.26, 1.4 - k * 0.26, 0.02 + k * 0.002, 20, [0x2a4a6a, 0x5a7a9a, 0x2a3a5a, 0x8aa0b0, 0x3a5a7a][k], 0, 0.14 + k * 0.002, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); }
    else if (id === 'fir') { b.cyl(0.32, 0.26, 0.45, 10, 0x8a4a2a, 0, 0.22, 0, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 4; k++) b.cyl(0.0, 0.85 - k * 0.18, 0.75, 8, 0x2a4a30, 0, 0.9 + k * 0.42, 0, 0, 0, 0, { em: 0.1 }); b.solid(-0.45, 0.45, -0.45, 0.45); }
    else if (id === 'gunbench') {   // Waffenwerkbank: Schraubstock, Lochwand mit Werkzeug, Teileschubladen, Lampe
      const W = 0x6a4a2a, D = 0x3a2a1a, M = 0x3a3e44, O = 0x4a5436; b.box(2.2, 0.08, 0.9, W, 0, 0.92, 0, 0, 0, 0, { em: 0.18, tex: 'fab' });
      for (const [x, z] of [[-1.02, -0.38], [1.02, -0.38], [-1.02, 0.38], [1.02, 0.38]]) b.box(0.08, 0.9, 0.08, D, x, 0.45, z);
      b.box(2.1, 0.05, 0.8, D, 0, 0.25, 0); b.box(0.7, 0.62, 0.82, M, 0.7, 0.58, 0, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 4; k++) { b.box(0.62, 0.11, 0.02, 0x4a4e56, 0.7, 0.36 + k * 0.15, -0.42, 0, 0, 0, { em: 0.2 }); b.box(0.12, 0.02, 0.02, 0xb8b0a0, 0.7, 0.36 + k * 0.15, -0.44); }
      b.box(2.2, 1.2, 0.05, 0x8a6a4a, 0, 1.75, 0.43, 0, 0, 0, { em: 0.2, tex: 'fab' }); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) b.box(0.02, 0.02, 0.02, 0x2a2018, -0.9 + i * 0.225, 1.3 + j * 0.28, 0.4);
      for (const [x, y, w2, h2, c] of [[-0.8, 1.7, 0.05, 0.3, M], [-0.6, 1.75, 0.04, 0.4, 0xa02a20], [-0.4, 1.7, 0.18, 0.05, M], [-0.1, 1.8, 0.04, 0.3, 0xd9b02a], [0.15, 1.72, 0.05, 0.35, M], [0.4, 1.9, 0.3, 0.04, M], [0.7, 1.65, 0.06, 0.25, 0x2a6ab0]]) b.box(w2, h2, 0.03, c, x, y, 0.38, 0, 0, 0, { em: 0.25 });
      b.box(0.9, 0.05, 0.1, 0x1e2022, -0.2, 2.05, 0.38); b.box(0.5, 0.08, 0.1, 0x1e2022, -0.55, 1.98, 0.38);   // Gewehr an der Wand
      b.box(0.2, 0.14, 0.26, M, -0.75, 1.03, -0.1, 0, 0, 0, { em: 0.2 }); b.box(0.06, 0.06, 0.3, 0x8a8e96, -0.75, 1.12, -0.1); b.box(0.3, 0.02, 0.02, 0x8a8e96, -0.75, 1.1, -0.28);   // Schraubstock
      b.box(0.7, 0.05, 0.14, 0x1e2022, -0.1, 0.99, -0.05, 0, 0.2, 0); b.box(0.2, 0.08, 0.06, 0x1e2022, 0.15, 0.99, -0.02, 0, 0.2, 0); b.box(0.12, 0.08, 0.1, O, 0.35, 0.99, 0.15);
      for (let k = 0; k < 6; k++) b.box(0.025, 0.05, 0.025, 0xb08d4a, 0.1 + k * 0.04, 0.99, 0.25);
      b.cyl(0.02, 0.02, 0.5, 6, M, 0.95, 1.2, 0.2, 0.5, 0, 0); b.cyl(0.08, 0.12, 0.12, 8, 0x2a6a3a, 0.95, 1.42, 0.05, 0.9, 0, 0, { em: 0.2 }); b.glow(0xffe0b0, 2.6, 0.9, 1.3, -0.1);
      b.solid(-1.1, 1.1, -0.45, 0.45); b.spot({ id: 'gunbench', x: 0, z: -1.2, label: 'use the weapon workbench' }); }
    else if (id === 'heater') { P.heater(b, 0, 0); b.spot({ id: 'fstove', x: 0, z: -1.2, label: 'warm your hands' }); }
    else if (id === 'tv') { b.box(1.4, 0.55, 0.45, 0x3a2418, 0, 0.28, 0.05, 0, 0, 0, { em: 0.15, tex: 'fab' }); b.box(1.0, 0.7, 0.45, 0x2a2a2a, 0, 0.9, 0.08, 0, 0, 0, { em: 0.1 }); b.box(0.8, 0.55, 0.02, 0x8ab8d0, 0, 0.92, -0.16, 0, 0, 0, { b: true }); b.glow(0x9ad0ff, 2.6, 0, 0.92, -0.4);
      b.cyl(0.005, 0.005, 0.5, 3, 0x8a8a8a, 0.3, 1.45, 0.1, 0, 0, 0.4); b.cyl(0.005, 0.005, 0.5, 3, 0x8a8a8a, -0.3, 1.45, 0.1, 0, 0, -0.4); b.solid(-0.72, 0.72, -0.2, 0.32); b.spot({ id: 'tv', x: 0, z: -1.4, label: 'switch on the television' }); }
    else if (id === 'arcade') { b.box(0.75, 1.8, 0.8, 0x2a2a6a, 0, 0.9, 0, 0, 0, 0, { em: 0.2 }); b.box(0.6, 0.48, 0.03, 0x4aff9a, 0, 1.35, -0.37, -0.2, 0, 0, { b: true }); b.box(0.7, 0.2, 0.36, 0x1a1a3a, 0, 1.0, -0.42, 0.3, 0, 0, { em: 0.2 });
      b.sph(0.04, 0xff3a2a, -0.15, 1.08, -0.5, 1, 1, 1, { b: true }); b.sph(0.04, 0x3aa0ff, 0.12, 1.08, -0.5, 1, 1, 1, { b: true }); b.box(0.7, 0.18, 0.04, 0xffd03a, 0, 1.78, -0.39, 0, 0, 0, { b: true }); b.glow(0x6affb0, 2.4, 0, 1.4, -0.6); b.solid(-0.4, 0.4, -0.45, 0.42); b.spot({ id: 'arcade', x: 0, z: -1.0, label: 'play a game' }); }
    else if (id === 'wskull') { const B = 0xd8d0bc; b.box(0.7, 1.0, 0.7, 0x2e2a28, 0, 0.5, 0, 0, 0, 0, { em: 0.15, tex: 'fab' }); b.box(0.76, 0.06, 0.76, 0x5a3a22, 0, 1.02, 0, 0, 0, 0, { em: 0.2 });
      b.box(0.34, 0.32, 0.5, B, 0, 1.22, 0.05, 0, 0, 0, { em: 0.3 }); b.box(0.24, 0.14, 0.34, B, 0, 1.12, -0.34, 0, 0, 0, { em: 0.3 }); b.box(0.25, 0.04, 0.3, 0x1a1612, 0, 1.06, -0.32);
      for (const sx of [-1, 1]) { b.box(0.06, 0.05, 0.02, 0x0a0a0a, sx * 0.09, 1.28, -0.2); b.cyl(0.03, 0.035, 0.8, 5, B, sx * 0.28, 1.62, 0.08, 0, 0, -sx * 0.55, { em: 0.3 }); b.cyl(0.02, 0.025, 0.4, 5, B, sx * 0.48, 1.86, 0.02, 0, 0, -sx * 1.2, { em: 0.3 }); b.cyl(0.02, 0.025, 0.36, 5, B, sx * 0.36, 1.95, 0.14, 0.6, 0, -sx * 0.2, { em: 0.3 }); }
      b.solid(-0.38, 0.38, -0.38, 0.38); }
    else if (id === 'trophy') { b.box(1.2, 1.9, 0.45, 0x3a2418, 0, 0.95, 0, 0, 0, 0, { em: 0.15 }); b.box(1.05, 1.5, 0.02, 0xb8d8e8, 0, 1.15, -0.23, 0, 0, 0, { b: true, op: 0.25 }); for (let k = 0; k < 6; k++) { const x = -0.35 + (k % 3) * 0.35, y = 0.75 + Math.floor(k / 3) * 0.7; b.cyl(0.04, 0.07, 0.06, 8, 0x3a2a1a, x, y, 0); b.cyl(0.012, 0.012, 0.14, 6, 0xd8b23a, x, y + 0.1, 0, 0, 0, 0, { em: 0.45 }); b.cyl(0.08, 0.03, 0.12, 10, 0xd8b23a, x, y + 0.23, 0, 0, 0, 0, { em: 0.5 }); } b.solid(-0.62, 0.62, -0.24, 0.24); }
    else if (id === 'chest') P.toolchest(b, 0, 0, PI);
    else if (id === 'pallets') { for (let k = 0; k < 3; k++) b.box(1.2, 0.14, 1.0, 0x9a7a4a, 0, 0.07 + k * 0.15, 0, 0, 0, 0, { em: 0.1 }); for (let k = 0; k < 4; k++) b.sph(0.32, 0xc8b88a, -0.28 + (k % 2) * 0.56, 0.62 + Math.floor(k / 2) * 0.3, -0.2 + (k % 2) * 0.3, 1, 0.55, 0.8, { em: 0.15, tex: 'fab' }); b.solid(-0.62, 0.62, -0.52, 0.52); }
    else if (id === 'tyres') { P.tires(b, -0.4, 0, 4); P.tires(b, 0.4, 0.1, 3); b.solid(-0.8, 0.8, -0.45, 0.55); }
    else floorItem(b, id);
    b.done(); return b;
  }
  // Küche, Bett, Schreibtisch: frei stellbare Stücke des Wohnbereichs
  function homePiece(id) {
    const b = Builder(), rnd = rngOf(id.length * 13 + 5);
    if (id === 'kitchen') { b.box(2.6, 0.9, 0.62, 0x6a7a5a, 0, 0.45, 0, 0, 0, 0, { em: 0.16, tex: 'fab' }); b.box(2.7, 0.06, 0.68, 0xb8a888, 0, 0.92, 0, 0, 0, 0, { em: 0.2 }); b.solid(-1.3, 1.3, -0.35, 0.3);
      b.box(0.6, 0.12, 0.45, 0x8a8e90, 0.6, 0.96, 0); b.cyl(0.02, 0.02, 0.3, 5, 0x8a8e90, 0.6, 1.15, 0.2); P.kettle(b, -0.6, 0.95, 0); P.mug(b, -0.2, 0.95, 0.05, 0xd8c050); P.mug(b, -0.05, 0.95, -0.1);
      b.box(0.08, 1.75, 0.08, 0x5a3a22, -1.25, 0.88, 0.27); b.box(0.08, 1.75, 0.08, 0x5a3a22, 1.25, 0.88, 0.27);
      b.box(2.4, 0.04, 0.3, 0x7a5a3a, 0, 1.7, 0.15, 0, 0, 0, { em: 0.16 }); for (let k = 0; k < 7; k++) b.cyl(0.07, 0.07, 0.18, 8, [0xc8a060, 0xa04a30, 0xe8e0c0, 0x5a7a4a][k % 4], -1.0 + k * 0.32, 1.81, 0.15, 0, 0, 0, { em: 0.2 });
      b.spot({ id: 'kettle', x: 0, z: -0.8, label: 'make a pot of coffee' }); }
    else if (id === 'bed') { b.box(1.2, 0.4, 2.1, 0x5a3a22, 0, 0.3, 0, 0, 0, 0, { em: 0.15 }); b.box(1.15, 0.18, 2.0, 0xe8e0d0, 0, 0.58, 0, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.box(1.2, 0.1, 1.4, 0x8a2a2a, 0, 0.7, -0.3, 0, 0, 0, { em: 0.18, tex: 'fab' }); b.box(0.8, 0.14, 0.4, 0xf0ead8, 0, 0.72, 0.75, 0, 0, 0, { em: 0.25, tex: 'fab' });
      b.box(1.3, 0.9, 0.08, 0x5a3a22, 0, 0.55, 1.06, 0, 0, 0, { em: 0.15 }); b.solid(-0.62, 0.62, -1.07, 1.1); b.spot({ id: 'bed', x: 1.1, z: 0, label: 'lie down for a moment' }); }
    else if (id === 'desk') { b.box(1.6, 0.06, 0.8, 0x6a4a2a, 0, 0.76, 0, 0, 0, 0, { em: 0.16 }); b.box(1.55, 0.7, 0.05, 0x5a3a22, 0, 0.4, 0.35); b.solid(-0.8, 0.8, -0.4, 0.4); P.chair(b, 0, -0.85, PI, 0x5a3a2a);
      b.box(0.4, 0.3, 0.4, 0x2a2a2a, -0.4, 0.95, 0); b.box(0.32, 0.2, 0.02, 0x6aa06a, -0.4, 0.97, -0.21, 0, 0, 0, { b: true }); b.box(0.45, 0.04, 0.32, 0x7a2a20, 0.3, 0.8, -0.05, 0, 0.2, 0, { em: 0.2 });
      b.cyl(0.02, 0.1, 0.4, 6, 0x2a2a2a, 0.65, 0.96, 0.1); b.cyl(0.14, 0.05, 0.12, 8, 0x3a5a3a, 0.65, 1.2, 0, 0.5); b.glow(0xffd08a, 2.4, 0.65, 1.12, -0.1);
      // Pinnwand mit Aufträgen auf zwei Beinen
      b.box(1.2, 0.8, 0.04, 0x9a7048, -1.6, 1.6, 0.44, 0, 0, 0, { em: 0.2, tex: 'fab' }); for (const x of [-2.15, -1.05]) b.box(0.05, 2.0, 0.05, 0x5a3a22, x, 1.0, 0.47); b.solid(-2.2, -1.0, 0.36, 0.52);
      for (let k = 0; k < 5; k++) b.box(0.3, 0.22, 0.01, [0xf0ead8, 0xe8d890, 0xd8e8f0][k % 3], -2.0 + (k % 3) * 0.4, 1.45 + Math.floor(k / 3) * 0.3, 0.41, 0, 0, (rnd() - 0.5) * 0.2, { em: 0.4 });
      b.spot({ id: 'desk', x: 0, z: -1.2, label: 'sit at the desk (repairs, shop, hangar)' }); b.spot({ id: 'board', x: -1.6, z: -0.6, label: 'look at the contracts pinned by the radio' }); }
    b.done(); return b;
  }
  // Wände zum Selberbauen: 2 m lang, 3 m hoch, mittig auf der Gitterlinie (Ursprung Mitte, entlang x)
  const WALL_G = 4, WALL_H = 3.4, WALL_T = 0.16;
  function wallPiece(t) {
    const b = Builder(), L = WALL_G, H = WALL_H, T = WALL_T, P0 = PW_, dk = 0x3a2a1e;
    const seg = (x0, x1, y0, y1) => { if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return; b.box(x1 - x0, y1 - y0, T, 0x9a7a58, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, 0, P0); };
    if (t === 'door') { const dw = 1.3, dh = 2.3; seg(-L / 2, -dw / 2, 0, H); seg(dw / 2, L / 2, 0, H); seg(-dw / 2, dw / 2, dh, H);
      for (const s of [-1, 1]) b.box(0.08, dh, T + 0.06, dk, s * (dw / 2 + 0.04), dh / 2, 0, 0, 0, 0, { em: 0.15 }); b.box(dw + 0.16, 0.1, T + 0.06, dk, 0, dh + 0.05, 0, 0, 0, 0, { em: 0.15 });
      b.box(dw, 0.02, T + 0.04, 0x5a4632, 0, 0.13, 0, 0, 0, 0, { em: 0.15 });
      // Türblatt, weit offen an die Wand geklappt
      b.at(-dw / 2 + 0.04, 0, -T / 2 - 0.03, -PI / 2 + 0.18, () => { b.box(dw - 0.1, dh - 0.06, 0.05, 0x6a4a2e, (dw - 0.1) / 2, dh / 2, 0, 0, 0, 0, { em: 0.16, tex: 'fab' }); b.box(0.08, 0.04, 0.08, 0xb08d4a, dw - 0.25, 1.0, -0.05, 0, 0, 0, { em: 0.4 }); });
      b.solid(-L / 2, -dw / 2, -T / 2, T / 2); b.solid(dw / 2, L / 2, -T / 2, T / 2); }
    else if (t === 'win') { const ww = 2.2, y0 = 0.95, y1 = 2.45; seg(-L / 2, -ww / 2, 0, H); seg(ww / 2, L / 2, 0, H); seg(-ww / 2, ww / 2, 0, y0); seg(-ww / 2, ww / 2, y1, H);
      b.box(ww, y1 - y0, 0.02, 0x9fc0cc, 0, (y0 + y1) / 2, 0, 0, 0, 0, { em: 0.45 });
      for (const s of [-1, 1]) b.box(0.07, y1 - y0, T + 0.05, dk, s * (ww / 2 - 0.02), (y0 + y1) / 2, 0, 0, 0, 0, { em: 0.15 });
      b.box(ww, 0.07, T + 0.05, dk, 0, y1, 0, 0, 0, 0, { em: 0.15 }); b.box(ww + 0.16, 0.06, T + 0.2, dk, 0, y0, 0, 0, 0, 0, { em: 0.15 });
      for (const x of [-ww / 6, ww / 6]) b.box(0.04, y1 - y0, 0.05, dk, x, (y0 + y1) / 2, 0); b.box(ww, 0.04, 0.05, dk, 0, (y0 + y1) / 2, 0);
      b.solid(-L / 2, L / 2, -T / 2, T / 2); }
    else { seg(-L / 2, L / 2, 0, H); for (let x = -1.5; x <= 1.5; x += 1) for (const s of [-1, 1]) b.box(0.05, H - 0.1, 0.02, dk, x, H / 2, s * (T / 2 + 0.005), 0, 0, 0, { em: 0.12 }); b.solid(-L / 2, L / 2, -T / 2, T / 2); }
    // Fußleiste, obere Leiste, Eckpfosten an beiden Enden
    for (const s of [-1, 1]) { b.box(L, 0.1, 0.03, dk, 0, 0.05, s * (T / 2 + 0.012), 0, 0, 0, { em: 0.15 }); b.box(L, 0.06, 0.03, dk, 0, H - 0.04, s * (T / 2 + 0.012), 0, 0, 0, { em: 0.15 }); }
    for (const s of [-1, 1]) b.box(T + 0.04, H, T + 0.04, dk, s * L / 2, H / 2, 0, 0, 0, 0, { em: 0.14 });
    b.done(); return b;
  }
  // Dach über einem geschlossenen Raum: eine Platte je Gitterzelle, innen Holzdecke, eine Lampe je Raum
  function roofBuild(cells, lamps) {
    const b = Builder(), G = WALL_G, H = WALL_H;
    for (const [x, z] of cells) { b.box(G + 0.02, 0.05, G + 0.02, 0xb89a70, x, H - 0.02, z, 0, 0, 0, { em: 0.18, tex: 'fab' }); b.box(G + 0.1, 0.1, G + 0.1, 0x4a3e34, x, H + 0.06, z, 0, 0, 0, { em: 0.1, tex: 'metal' }); b.box(G, 0.06, 0.08, 0x6a4a2e, x, H - 0.07, z, 0, 0, 0, { em: 0.15 }); }
    for (const [x, z] of lamps) { b.cyl(0.01, 0.01, 0.45, 4, 0x2a2a2a, x, H - 0.25, z); b.cyl(0.08, 0.28, 0.16, 10, 0x2a3a2a, x, H - 0.5, z, 0, 0, 0, { em: 0.2 }); b.sph(0.07, 0xffe0a8, x, H - 0.58, z, 1, 1, 1, { b: true }); b.glow(0xffd08a, 6, x, H - 0.75, z); }
    b.done(); return b;
  }
  // kleine Musterecke (Farbvorschau): Wand, Fenster, Tür
  function wallSample() { const b = Builder();
    for (const [t, x, z, r] of [['wall', -2, 2, 0], ['win', 2, 2, 0], ['door', 4, 0, PI / 2]]) { const w = wallPiece(t); w.group.position.set(x, 0, z); w.group.rotation.y = r; b.add(w.group); }
    b.done(); return b; }
  /* ---------- Deko für die eigene Halle: Plätze mit wechselbaren Stücken ---------- */
  const DECOR = {
    rug: { label: 'rug', at: [-0.24, 0.2], opts: [['none', 'bare boards', 0], ['red', 'red wool rug', 0], ['blue', 'blue braided rug', 14], ['sheep', 'sheepskin', 22], ['chart', 'chart rug', 0, 'km']] },
    sofa: { label: 'seat', at: [-0.24, 0.26], opts: [['couch', 'old green couch', 0], ['leather', 'cracked leather chesterfield', 40], ['chairs', 'two armchairs', 26], ['seats', 'salvaged airliner seats', 0, 'fleet3'], ['none', 'nothing', 0]] },
    stove: { label: 'stove', at: [-0.05, 0.3], opts: [['iron', 'cast-iron stove', 0], ['drum', 'drum heater', 0], ['tiled', 'green tiled stove', 55], ['brass', 'brass ship\'s stove', 0, 'halls']] },
    lights: { label: 'lights', at: [0, 0], opts: [['none', 'no string lights', 0], ['warm', 'warm string lights', 12], ['colour', 'coloured string lights', 18], ['lanterns', 'paper lanterns', 24], ['aurora', 'aurora lights', 0, 'fleet6']] },
    wall: { label: 'wall pictures', at: [-0.3, 0.46], opts: [['posters', 'travel posters', 0], ['map', 'big map with red thread', 16], ['photos', 'family photographs', 10], ['licence', 'framed pilot licence', 0, 'first'], ['none', 'bare wall', 0]] },
    plant: { label: 'corner', at: [-0.46, 0.04], opts: [['none', 'empty corner', 0], ['fir', 'potted fir', 12], ['xmas', 'decorated tree', 30], ['guitar', 'guitar on a stand', 28], ['snowman', 'a snowman that will not melt', 0, 'plow']] },
    shelf: { label: 'shelf', at: [-0.44, 0.24], opts: [['books', 'books', 0], ['models', 'model aircraft', 34], ['jars', 'jars and tins', 8], ['trophies', 'trophies', 0, 'ten']] },
    pet: { label: 'pet', at: [-0.12, 0.2], opts: [['none', 'empty basket', 0], ['cat', 'a sleeping cat', 60], ['dog', 'an old dog', 60], ['husky', 'a husky pup', 75], ['rabbit', 'a lop-eared rabbit', 40], ['fish', 'a fish tank', 45], ['parrot', 'a grey parrot', 70], ['fox', 'a tame arctic fox', 90], ['tortoise', 'a very old tortoise', 50], ['owl', 'a barn owl on a perch', 0, 'sites']] },
    flag: { label: 'banner', at: [0, 0.48], opts: [['none', 'no banner', 0], ['pennants', 'pennant garland', 10], ['flag', 'big flag', 18], ['nordic', 'blue and gold cross', 18], ['check', 'chequered flag', 14], ['roundel', 'old squadron roundel', 22], ['polar', 'pole star flag', 20], ['raven', 'black raven flag', 24], ['windsock', 'old windsock', 12], ['banner', 'LANTERN FIELD banner', 0, 'hj']] },
    clock: { label: 'wall clock', at: [0, 0], opts: [['none', 'no clock', 0], ['station', 'station clock', 16], ['cuckoo', 'cuckoo clock', 28], ['baro', 'brass barometer', 22], ['props', 'crossed propellers', 20]] },
    scope: { label: 'window corner', at: [0, 0], opts: [['none', 'nothing', 0], ['telescope', 'brass telescope', 38], ['globe', 'old globe', 24], ['airship', 'model airship on wires', 30], ['easel', 'easel with a half-done painting', 26]] },
    paint: { label: 'wall colour', at: [0.18, 0.47], opts: [['oak', 'oak boards', 0], ['red', 'barn red', 20], ['green', 'forest green', 20], ['white', 'whitewash', 20]] },
    jukebox: { label: 'music', at: [0.06, 0.46], opts: [['none', 'nothing', 0], ['gram', 'gramophone', 30], ['juke', 'jukebox', 90], ['radio', 'valve radio cabinet', 0, 'disc']] }
  };
  // jede frühere Stil-Variante ist jetzt ein eigenes Möbelstück (Doppelte zeigen auf die vorhandenen)
  const DECOR_SAME = { 'sofa:leather': 'chester', 'rug:red': 'rugr', 'rug:blue': 'rugb', 'plant:fir': 'fir', 'stove:drum': 'heater' };
  const DECOR_GRP = { sofa: 'Seats', stove: 'Stoves', rug: 'Rugs', wall: 'Pictures (hang on a wall)', plant: 'Corners and plants', shelf: 'Wall shelves (hang on a wall)', pet: 'Pets', clock: 'Clocks (hang on a wall)', scope: 'By the window', jukebox: 'Music' };
  const DECOR_PR = { sofa: 22, stove: 25, rug: 10, wall: 10, plant: 14, shelf: 10, pet: 40, clock: 16, scope: 26, jukebox: 40 };
  const decorFurnId = (slot, o) => DECOR_SAME[slot + ':' + o] || (o === 'none' && slot !== 'pet' ? null : 'd_' + slot + '_' + o);
  FURN.push(['kitchen', 'kitchen counter', 25, 'living', null, 'Kitchen, beds and desks'], ['bed', 'wooden bed', 30, 'living', null, 'Kitchen, beds and desks'], ['desk', 'desk and pinboard', 35, 'living', null, 'Kitchen, beds and desks']);
  for (const slot in DECOR_GRP) for (const o of DECOR[slot].opts) { const id = decorFurnId(slot, o[0]); if (!id || !/^d_/.test(id)) continue;
    let nm = o[1].replace(/^(a|an) /, ''); if (slot === 'pet') nm = o[0] === 'none' ? 'empty pet basket' : nm + ' in a basket'; if (slot === 'shelf') nm = 'wall shelf with ' + nm;
    FURN.push([id, nm, o[2] || (slot === 'pet' && o[0] === 'none' ? 6 : DECOR_PR[slot]), 'living', o[3] || null, DECOR_GRP[slot]]); }
  for (const f of FURN) if (!f[5]) f[5] = f[3] === 'living' ? ({ couch: 'Seats', chester: 'Seats', armchair: 'Seats', heater: 'Stoves', rugr: 'Rugs', rugb: 'Rugs', fir: 'Corners and plants', palm: 'Corners and plants' }[f[0]] || 'Home furniture') : 'Hangar pieces';
  { const GO = ['Kitchen, beds and desks', 'Seats', 'Stoves', 'Rugs', 'Home furniture', 'Corners and plants', 'Pets', 'Music', 'By the window', 'Pictures (hang on a wall)', 'Wall shelves (hang on a wall)', 'Clocks (hang on a wall)', 'Hangar pieces'];
    const ix = new Map(FURN.map((f, i) => [f, i])); FURN.sort((a, b) => (GO.indexOf(a[5]) - GO.indexOf(b[5])) || (ix.get(a) - ix.get(b))); }
  const PAINT = { oak: 0x9a7a58, red: 0x8a3a2c, green: 0x4a6048, white: 0xd8d2c4 };
  const FLOOR_OPTS = [['none', 'empty floor', 0], ['engine', 'radial engine on a stand', 15], ['jet', 'jet engine on a cradle', 30], ['prop', 'propeller display', 12], ['rack', 'spare-parts rack', 10], ['crates', 'crate stack', 6], ['bench', 'workbench and tool chest', 14], ['wing', 'wing section on trestles', 24], ['car', 'old car under a tarp', 40], ['nose', 'nose cone and cowlings', 18], ['drums', 'oil drums', 4], ['tug', 'tow tug', 20], ['piano', 'upright piano', 45], ['palm', 'palm under a grow lamp', 16], ['bike', 'old motorbike', 35], ['boat', 'little boat on a trailer', 42]];
  const FLOOR_DEF = ['engine', 'rack', 'crates', 'prop', 'wing', 'drums', 'bench', 'nose', 'tug', 'car', 'jet', 'rack', 'crates', 'engine'];

  // Stellplätze je Hallengröße (Hallenkoordinaten, Blick in die Halle)
  function floorSlots(S) {
    const w = S.w, d = S.d, L0 = -w / 2, F0 = -d / 2, BK = d / 2 - 0.6, out = [], bigL = w >= 90 && S.lounge;
    out.push([w / 2 - 4.4, F0 + 7.4, -PI / 2]);
    if (w >= 50) { for (let z = F0 + 19; z < BK - 11; z += 8) out.push([L0 + 3.8, z, PI / 2]);
      for (let z = F0 + 24; z < BK - (bigL ? 14 : 4); z += 8) out.push([w / 2 - 3.8, z, -PI / 2]);
      for (let x = L0 + 25; x < w / 2 - (bigL ? 31 : 6); x += 8) out.push([x, BK - 2.8, PI]); }
    return out.slice(0, 14).map((q, i) => ({ key: 'f' + i, x: q[0], z: q[1], ry: q[2] }));
  }
  function decorItem(slot, id, S) {
    const b = Builder(), w = S.w, d = S.d, BK = d / 2 - 0.6;
    if (slot === 'rug') { if (id === 'red') P.rug(b, 0, 0, 3.4, 2.4, 0x8a2a22); else if (id === 'blue') { for (let k = 0; k < 5; k++) b.cyl(1.4 - k * 0.26, 1.4 - k * 0.26, 0.02 + k * 0.002, 20, [0x2a4a6a, 0x5a7a9a, 0x2a3a5a, 0x8aa0b0, 0x3a5a7a][k], 0, 0.14 + k * 0.002, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); } else if (id === 'sheep') b.sph(1, 0xf0ead8, 0, 0.12, 0, 1.0, 0.05, 0.7, { em: 0.2, tex: 'fab' });
      else if (id === 'chart') { b.box(3.6, 0.02, 2.6, 0x4a3422, 0, 0.135, 0, 0, 0, 0, { em: 0.12, tex: 'fab' }); const me = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.3), posterMat('map')); me.rotation.x = -PI / 2; me.rotation.z = PI / 2; me.scale.set(0.7, 1.43, 1); me.position.y = 0.15; b.add(me); } }
    else if (slot === 'sofa') { if (id === 'couch') P.couch(b, 0, 0, 0, 0x4a5a3a); else if (id === 'leather') { P.couch(b, 0, 0, 0, 0x5a2a1a); for (let k = 0; k < 8; k++) b.sph(0.03, 0x2a1a10, -0.9 + k * 0.26, 0.75, 0.24); } else if (id === 'chairs') { for (const s of [-0.8, 0.8]) b.at(s, 0, 0, s * 0.3, () => { b.box(0.9, 0.42, 0.85, 0x6a4a3a, 0, 0.21, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.9, 0.6, 0.2, 0x6a4a3a, 0, 0.62, 0.34, -0.15, 0, 0, { em: 0.14, tex: 'fab' }); for (const q of [-1, 1]) b.box(0.18, 0.62, 0.85, 0x5a3a2a, q * 0.42, 0.31, 0, 0, 0, 0, { em: 0.12 }); b.solid(-0.5, 0.5, -0.45, 0.45); }); }
      else if (id === 'seats') { b.box(2.0, 0.08, 0.6, 0x3a3e42, 0, 0.22, 0, 0, 0, 0, { em: 0.1, tex: 'metal' }); for (const q of [-0.8, 0.8]) b.box(0.08, 0.22, 0.5, 0x3a3e42, q, 0.11, 0);
        for (let k = 0; k < 3; k++) { const x = -0.64 + k * 0.64; b.box(0.56, 0.14, 0.55, 0x2a4a7a, x, 0.36, -0.02, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.56, 0.78, 0.14, 0x2a4a7a, x, 0.82, 0.26, -0.1, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.5, 0.14, 0.1, 0xe8e0d0, x, 1.12, 0.3, -0.1, 0, 0, { em: 0.25 }); b.box(0.05, 0.05, 0.4, 0x8a8a8a, x - 0.3, 0.55, 0.0); }
        b.box(0.05, 0.05, 0.4, 0x8a8a8a, 0.98, 0.55, 0); b.box(0.3, 0.02, 0.2, 0xd9b02a, -0.64, 0.44, -0.18, 0, 0.3, 0, { em: 0.3 }); b.solid(-1.0, 1.0, -0.35, 0.4); } }
    else if (slot === 'stove') { if (id === 'iron') { b.box(0.8, 0.7, 0.6, 0x1e1e1e, 0, 0.5, 0, 0, 0, 0, { em: 0.05, tex: 'metal' }); for (const [x, z] of [[-0.33, -0.23], [0.33, -0.23], [-0.33, 0.23], [0.33, 0.23]]) b.box(0.06, 0.15, 0.06, 0x1e1e1e, x, 0.08, z); b.box(0.36, 0.26, 0.03, 0xff7a2a, 0, 0.5, -0.31, 0, 0, 0, { b: true }); b.cyl(0.09, 0.09, 5.5, 8, 0x1e1e1e, 0, 3.6, 0.1); b.glow(0xff8a3a, 3.2, 0, 0.5, -0.5); b.box(0.5, 0.3, 0.3, 0x6a4a2a, 0.75, 0.15, 0); for (let k = 0; k < 6; k++) b.cyl(0.07, 0.07, 0.45, 6, 0x7a5a3a, 0.62 + (k % 3) * 0.13, 0.36 + Math.floor(k / 3) * 0.13, 0, 0, 0, PI / 2); b.solid(-0.45, 1.0, -0.35, 0.35); }
      else if (id === 'drum') P.heater(b, 0, 0); else if (id === 'tiled') { b.box(1.0, 1.9, 0.9, 0x3a6a4a, 0, 0.95, 0, 0, 0, 0, { em: 0.18, tex: 'metal' }); for (let y = 0.3; y < 1.9; y += 0.32) b.box(1.02, 0.03, 0.92, 0x2a4a3a, 0, y, 0); b.box(0.3, 0.3, 0.03, 0xff7a2a, 0, 0.55, -0.46, 0, 0, 0, { b: true }); b.box(1.1, 0.1, 1.0, 0xd8d0b8, 0, 1.95, 0, 0, 0, 0, { em: 0.2 }); b.glow(0xff8a3a, 2.6, 0, 0.55, -0.6); b.solid(-0.55, 0.55, -0.5, 0.5); }
      if (id === 'brass') { b.cyl(0.42, 0.46, 1.0, 14, 0xb08d4a, 0, 0.6, 0, 0, 0, 0, { em: 0.3, tex: 'metal' }); b.cyl(0.5, 0.5, 0.1, 14, 0x6a5228, 0, 0.1, 0, 0, 0, 0, { em: 0.2 }); b.cyl(0.46, 0.3, 0.3, 14, 0xb08d4a, 0, 1.25, 0, 0, 0, 0, { em: 0.3 }); b.box(0.3, 0.26, 0.04, 0xff7a2a, 0, 0.55, -0.44, 0, 0, 0, { b: true }); for (let k = 0; k < 3; k++) b.geo(new THREE.TorusGeometry(0.44, 0.025, 4, 18), 0xd8b23a, { em: 0.4 }, 0, 0.3 + k * 0.3, 0, PI / 2, 0, 0); b.cyl(0.09, 0.09, 5.3, 8, 0x3a2a1a, 0, 4.0, 0); b.glow(0xff9a4a, 3.4, 0, 0.55, -0.6); b.solid(-0.5, 0.5, -0.5, 0.5); } }
    else if (slot === 'lights') { if (id !== 'none') { const cols = id === 'warm' ? [0xffc870] : id === 'colour' ? [0xff4a3a, 0x3aff6a, 0x3a8aff, 0xffd03a] : id === 'aurora' ? [0x3affb0, 0x3ad0ff, 0xa06aff, 0x6aff8a] : [0xffa050]; const hW = S.hW;
      for (const zz of [-d * 0.2, d * 0.1, d * 0.32]) for (let k = 0; k <= 22; k++) { const t = k / 22, x = -w / 2 + 0.6 + t * (w - 1.2), y = hW - 0.4 - Math.sin(t * PI) * 1.2; const c = cols[k % cols.length]; if (id === 'lanterns') { if (k % 3) continue; b.sph(0.22, c, x, y - 0.25, zz, 1, 1.2, 1, { b: true }); b.glow(c, 1.6, x, y - 0.25, zz); } else { b.sph(0.06, c, x, y, zz, 1, 1.3, 1, { b: true }); if (k % 2 === 0) b.glow(c, 0.9, x, y, zz); } if (k) b.beam([x, y, zz], [-w / 2 + 0.6 + (k - 1) / 22 * (w - 1.2), hW - 0.4 - Math.sin((k - 1) / 22 * PI) * 1.2, zz], 0.012, 0x1a1a1a); } } }
    else if (slot === 'wall') { if (id === 'posters') { poster(b, 'plane', -0.9, 1.9, 0, PI); poster(b, 'hills', 0, 1.9, 0, PI); poster(b, 'fish', 0.9, 1.9, 0, PI); } else if (id === 'map') { const me = poster(b, 'map', 0, 1.9, 0, PI, 2.6); b.box(2.1, 2.7, 0.03, 0x4a3422, 0, 1.9, 0.02); } else if (id === 'photos') { for (let k = 0; k < 7; k++) { const x = -1.1 + (k % 4) * 0.7 + (k > 3 ? 0.35 : 0), y = 1.6 + (k > 3 ? 0.6 : 0); b.box(0.42, 0.52, 0.03, 0x3a2a1a, x, y, 0.01); b.box(0.34, 0.44, 0.01, [0xb8a888, 0xa09080, 0xc8b898, 0x9a8a7a][k % 4], x, y, -0.01, 0, 0, 0, { em: 0.35 }); } }
      else if (id === 'licence') { b.box(1.0, 0.74, 0.04, 0x3a2a1a, 0, 1.9, 0.01, 0, 0, 0, { em: 0.15 }); b.box(0.88, 0.62, 0.01, 0xf0e6cc, 0, 1.9, -0.02, 0, 0, 0, { em: 0.4 }); for (let k = 0; k < 5; k++) b.box(0.6 - (k % 2) * 0.2, 0.025, 0.005, 0x4a3a2a, -0.05, 2.08 - k * 0.07, -0.03);
        b.cyl(0.08, 0.08, 0.01, 12, 0xa02a20, 0.28, 1.72, -0.03, PI / 2, 0, 0, { em: 0.4 }); b.box(0.06, 0.12, 0.005, 0xa02a20, 0.26, 1.62, -0.03, 0, 0, 0.3); b.box(0.06, 0.12, 0.005, 0xa02a20, 0.31, 1.62, -0.03, 0, 0, -0.3);
        for (const x of [-0.85, 0.85]) { b.box(0.4, 0.5, 0.03, 0x3a2a1a, x, 1.85, 0.01); b.box(0.32, 0.42, 0.01, 0xb0a088, x, 1.85, -0.01, 0, 0, 0, { em: 0.35 }); } } }
    else if (slot === 'plant') { if (id === 'fir' || id === 'xmas') { b.cyl(0.32, 0.26, 0.45, 10, 0x8a4a2a, 0, 0.22, 0, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 4; k++) b.cyl(0.0, 0.85 - k * 0.18, 0.75, 8, 0x2a4a30, 0, 0.9 + k * 0.42, 0, 0, 0, 0, { em: 0.1 }); if (id === 'xmas') { for (let k = 0; k < 16; k++) { const a = k * 2.4, h = 0.75 + (k / 16) * 1.5, r = 0.75 - (k / 16) * 0.6; const c = [0xff3a2a, 0xffd03a, 0x3a8aff, 0xf0f0f0][k % 4]; b.sph(0.06, c, Math.cos(a) * r, h, Math.sin(a) * r, 1, 1, 1, { b: true }); } b.sph(0.12, 0xffd03a, 0, 2.55, 0, 1, 1, 1, { b: true }); b.glow(0xffd070, 3, 0, 1.6, 0); for (let k = 0; k < 3; k++) b.box(0.4, 0.3, 0.4, [0xa02a20, 0x2a5a8a, 0xd8b23a][k], -0.5 + k * 0.5, 0.15, -0.6 + (k % 2) * 0.2, 0, k * 0.4, 0, { em: 0.2 }); } b.solid(-0.5, 0.5, -0.5, 0.5); }
      else if (id === 'guitar') { b.box(0.05, 0.9, 0.05, 0x2a2a2a, 0, 0.45, 0.15, 0.2, 0, 0); b.sph(0.22, 0x9a5a2a, 0, 0.45, 0, 1, 1.25, 0.35, { em: 0.2 }); b.sph(0.17, 0x9a5a2a, 0, 0.85, 0.02, 1, 1, 0.35, { em: 0.2 }); b.box(0.06, 0.75, 0.04, 0x3a2a1a, 0, 1.35, 0.06, 0.1, 0, 0); b.cyl(0.05, 0.05, 0.02, 10, 0x1a1a1a, 0, 0.55, -0.09, PI / 2); }
      else if (id === 'snowman') { const Wt = 0xf4f8fc; b.sph(0.5, Wt, 0, 0.45, 0, 1, 0.9, 1, { em: 0.25 }); b.sph(0.36, Wt, 0, 1.12, 0, 1, 0.95, 1, { em: 0.25 }); b.sph(0.26, Wt, 0, 1.62, 0, 1, 1, 1, { em: 0.25 });
        for (const x of [-0.09, 0.09]) b.sph(0.03, 0x1a1a1a, x, 1.68, -0.24); b.cyl(0.0, 0.045, 0.28, 6, 0xe0702a, 0, 1.6, -0.36, -PI / 2, 0, 0, { em: 0.3 }); for (let k = 0; k < 3; k++) b.sph(0.035, 0x1a1a1a, 0, 1.0 + k * 0.14, -0.35);
        b.geo(new THREE.TorusGeometry(0.24, 0.06, 6, 14), 0xa02a20, { em: 0.25, tex: 'fab' }, 0, 1.4, 0, PI / 2, 0, 0); b.box(0.12, 0.4, 0.04, 0xa02a20, 0.12, 1.2, -0.24, 0, 0, 0.2, { em: 0.25 });
        b.cyl(0.26, 0.26, 0.03, 12, 0x1a1a1a, 0, 1.86, 0); b.cyl(0.16, 0.17, 0.3, 12, 0x1a1a1a, 0, 2.02, 0); b.box(0.04, 1.2, 0.04, 0x6a4a2a, 0.42, 0.9, 0.05, 0, 0, -0.5); b.solid(-0.55, 0.55, -0.55, 0.55); } }
    else if (slot === 'shelf') { b.box(1.6, 0.04, 0.3, 0x7a5a3a, 0, 1.5, 0, 0, 0, 0, { em: 0.16 }); b.box(1.6, 0.04, 0.3, 0x7a5a3a, 0, 2.1, 0, 0, 0, 0, { em: 0.16 });
      for (const y of [1.52, 2.12]) { if (id === 'books') { let x = -0.75; while (x < 0.7) { const t = 0.04 + Math.random() * 0.05, h = 0.2 + Math.random() * 0.12; b.box(t, h, 0.22, [0x7a2a22, 0x2a4a6a, 0x3a5a3a, 0x8a6a3a, 0x5a3a5a][Math.floor(Math.random() * 5)], x + t / 2, y + h / 2, 0, 0, 0, 0, { em: 0.2 }); x += t + 0.005; } }
        else if (id === 'models') { for (const x of [-0.5, 0.1, 0.6]) { b.box(0.36, 0.04, 0.05, 0xd8d0c0, x, y + 0.18, 0, 0, 0, 0, { em: 0.3 }); b.box(0.04, 0.04, 0.4, 0xd8d0c0, x, y + 0.18, 0, 0, 0, 0, { em: 0.3 }); b.box(0.1, 0.02, 0.04, [0xa02a20, 0x2a5a8a, 0xd8b23a][Math.abs(Math.round(x * 3)) % 3], x - 0.12, y + 0.2, 0); b.box(0.01, 0.14, 0.01, 0x2a2a2a, x, y + 0.08, 0); } }
        else if (id === 'jars') { for (let k = 0; k < 9; k++) b.cyl(0.06, 0.06, 0.16, 8, [0xc8a060, 0xa04a30, 0xe8e0c0, 0x5a7a4a, 0xb0b0a8][k % 5], -0.7 + k * 0.17, y + 0.08, 0, 0, 0, 0, { em: 0.22 }); }
        else { for (const x of [-0.5, 0, 0.5]) { b.cyl(0.05, 0.08, 0.06, 8, 0x3a2a1a, x, y + 0.03, 0); b.cyl(0.015, 0.015, 0.14, 6, 0xd8b23a, x, y + 0.13, 0, 0, 0, 0, { em: 0.4 }); b.cyl(0.08, 0.03, 0.12, 10, 0xd8b23a, x, y + 0.26, 0, 0, 0, 0, { em: 0.45 }); } } } }
    else if (slot === 'pet') { b.cyl(0.42, 0.36, 0.18, 12, 0x8a6a3a, 0, 0.09, 0, 0, 0, 0, { em: 0.15, tex: 'fab' }); b.cyl(0.36, 0.36, 0.06, 12, 0xa03a2a, 0, 0.17, 0, 0, 0, 0, { em: 0.18, tex: 'fab' });
      if (id === 'cat') { b.sph(0.2, 0x5a4a3a, 0, 0.3, 0, 1.2, 0.6, 0.9, { em: 0.18 }); b.sph(0.1, 0x5a4a3a, 0.2, 0.32, -0.12, 1, 0.9, 1, { em: 0.18 }); b.cyl(0.0, 0.04, 0.07, 4, 0x5a4a3a, 0.17, 0.42, -0.16); b.cyl(0.0, 0.04, 0.07, 4, 0x5a4a3a, 0.25, 0.42, -0.1); b.geo(new THREE.TorusGeometry(0.2, 0.04, 4, 10, PI * 1.2), 0x5a4a3a, { em: 0.18 }, 0, 0.24, 0, PI / 2, 0, 0.6); }
      else if (id === 'dog') { b.sph(0.3, 0xa08050, 0, 0.36, 0, 1.3, 0.6, 0.8, { em: 0.18 }); b.sph(0.15, 0xa08050, 0.36, 0.36, -0.15, 1.2, 0.9, 1, { em: 0.18 }); b.sph(0.07, 0x5a3a2a, 0.36, 0.42, -0.06, 0.6, 1.4, 0.5); b.sph(0.07, 0x5a3a2a, 0.36, 0.42, -0.25, 0.6, 1.4, 0.5); b.sph(0.03, 0x1a1a1a, 0.53, 0.36, -0.15); }
      else if (id === 'husky') { b.sph(0.26, 0x6a6e74, 0, 0.34, 0, 1.25, 0.6, 0.8, { em: 0.18 }); b.sph(0.2, 0xe8e4dc, 0.02, 0.3, -0.04, 1.1, 0.5, 0.7, { em: 0.2 }); b.sph(0.13, 0x6a6e74, 0.3, 0.38, -0.12, 1.2, 0.9, 1, { em: 0.18 }); b.sph(0.08, 0xe8e4dc, 0.4, 0.34, -0.13, 1, 0.7, 0.9, { em: 0.2 }); for (const z of [-0.2, -0.04]) b.cyl(0.0, 0.05, 0.1, 4, 0x5a5e64, 0.28, 0.5, z); b.sph(0.025, 0x4a8ad0, 0.4, 0.42, -0.2, 1, 1, 1, { b: true }); b.sph(0.025, 0x4a8ad0, 0.4, 0.42, -0.06, 1, 1, 1, { b: true }); b.geo(new THREE.TorusGeometry(0.12, 0.05, 4, 8, PI), 0x6a6e74, { em: 0.18 }, -0.3, 0.36, 0.05, 0, 0, 1.2); }
      else if (id === 'rabbit') { b.sph(0.16, 0xc8b8a0, 0, 0.3, 0, 1.2, 0.85, 0.95, { em: 0.2 }); b.sph(0.1, 0xc8b8a0, 0.17, 0.36, 0, 1, 0.95, 0.95, { em: 0.2 }); for (const z of [-0.06, 0.06]) b.sph(0.04, 0xb0a088, 0.12, 0.33, z * 1.6, 0.6, 2.2, 0.5, { em: 0.2 }); b.sph(0.05, 0xf0ead8, -0.18, 0.3, 0, 1, 1, 1, { em: 0.3 }); b.sph(0.015, 0x1a1a1a, 0.25, 0.39, -0.05); b.box(0.12, 0.03, 0.03, 0xe0702a, 0.38, 0.2, 0.1, 0, 0.3, 0, { em: 0.3 }); }
      else if (id === 'fish') { b.box(0.9, 0.7, 0.42, 0x5a3a22, 0, 0.35, 0, 0, 0, 0, { em: 0.15 }); b.box(0.86, 0.52, 0.38, 0x3a8ab0, 0, 0.98, 0, 0, 0, 0, { b: true, op: 0.45 }); b.box(0.9, 0.04, 0.42, 0x2a2a2a, 0, 1.26, 0); b.box(0.86, 0.06, 0.38, 0xc8b070, 0, 0.75, 0, 0, 0, 0, { em: 0.3 });
        for (let k = 0; k < 5; k++) b.sph(0.035, [0xff8a2a, 0xffd03a, 0xff5a3a][k % 3], -0.3 + k * 0.15, 0.9 + (k % 2) * 0.12, -0.05 + (k % 3) * 0.06, 1.6, 1, 0.6, { b: true }); for (let k = 0; k < 4; k++) b.box(0.02, 0.2 + k * 0.05, 0.02, 0x2a6a3a, 0.3 - k * 0.05, 0.85 + k * 0.03, 0.1, 0, 0, 0.1 * k, { em: 0.3 }); b.glow(0x7ad0ff, 1.6, 0, 1.0, -0.3); }
      else if (id === 'parrot') { b.box(0.06, 1.3, 0.06, 0x3a2a1a, 0.55, 0.65, 0.2); b.cyl(0.03, 0.03, 0.5, 6, 0x5a3a22, 0.55, 1.3, 0.2, 0, 0, PI / 2); b.sph(0.12, 0x8a8e94, 0.55, 1.46, 0.2, 0.9, 1.3, 0.9, { em: 0.2 }); b.sph(0.08, 0x9a9ea4, 0.55, 1.62, 0.16, 1, 1, 1, { em: 0.2 }); b.cyl(0.0, 0.03, 0.06, 4, 0x1a1a1a, 0.55, 1.6, 0.08, -PI / 2); b.box(0.05, 0.16, 0.04, 0xc0201a, 0.55, 1.3, 0.28, 0.3, 0, 0, { em: 0.4 }); b.box(0.04, 0.04, 0.04, 0xf0f0f0, 0.5, 1.63, 0.12, 0, 0, 0, { b: true }); }
      else if (id === 'fox') { b.sph(0.22, 0xf0ece4, 0, 0.3, 0, 1.4, 0.6, 0.85, { em: 0.3 }); b.sph(0.11, 0xf0ece4, 0.28, 0.34, -0.12, 1.2, 0.9, 1, { em: 0.3 }); b.cyl(0.0, 0.03, 0.08, 4, 0xf0ece4, 0.34, 0.43, -0.12); b.cyl(0.0, 0.05, 0.1, 4, 0xf0ece4, 0.25, 0.45, -0.2); b.cyl(0.0, 0.05, 0.1, 4, 0xf0ece4, 0.25, 0.45, -0.04); b.sph(0.02, 0x1a1a1a, 0.4, 0.33, -0.12); b.geo(new THREE.TorusGeometry(0.2, 0.08, 5, 10, PI * 1.3), 0xf4f2ee, { em: 0.3 }, 0, 0.24, 0, PI / 2, 0, 0.4); }
      else if (id === 'tortoise') { b.sph(0.22, 0x5a6a3a, 0, 0.26, 0, 1.2, 0.6, 0.95, { em: 0.18, tex: 'fab' }); for (let k = 0; k < 6; k++) b.sph(0.05, 0x7a6a3a, Math.cos(k) * 0.14, 0.38, Math.sin(k) * 0.12, 1, 0.3, 1, { em: 0.2 }); b.sph(0.07, 0x7a7a5a, 0.3, 0.24, 0, 1.3, 0.8, 0.9, { em: 0.2 }); for (const [x, z] of [[0.16, -0.16], [0.16, 0.16], [-0.16, -0.16], [-0.16, 0.16]]) b.sph(0.045, 0x7a7a5a, x, 0.15, z); b.box(0.16, 0.04, 0.1, 0x6aa03a, 0.46, 0.2, 0.08, 0, 0.4, 0, { em: 0.3 }); }
      else if (id === 'owl') { b.box(0.08, 1.5, 0.08, 0x5a3a22, 0.55, 0.75, 0.2); b.box(0.6, 0.06, 0.06, 0x5a3a22, 0.55, 1.5, 0.2); b.sph(0.17, 0xb08a5a, 0.55, 1.72, 0.2, 1, 1.35, 0.9, { em: 0.2 }); b.sph(0.13, 0xe8d8b8, 0.55, 1.86, 0.08, 1, 0.9, 0.4, { em: 0.3 }); for (const x of [-0.05, 0.05]) b.sph(0.025, 0x1a1a1a, 0.55 + x, 1.88, 0.03); b.cyl(0.0, 0.03, 0.08, 4, 0xb08a5a, 0.47, 2.0, 0.2); b.cyl(0.0, 0.03, 0.08, 4, 0xb08a5a, 0.63, 2.0, 0.2); } b.solid(-0.42, 0.42, -0.42, 0.42); }
    else if (slot === 'flag' && ['nordic', 'check', 'roundel', 'polar', 'raven', 'windsock'].includes(id)) { const y = S.hW - 0.2;
      if (id === 'windsock') { b.box(0.06, 0.06, 2.4, 0x3a3a3a, 0, y + 0.6, 0); for (let k = 0; k < 5; k++) b.cyl(0.42 - k * 0.05, 0.38 - k * 0.05, 0.62, 10, k % 2 ? 0xf0ead8 : 0xe0602a, 0, y + 0.1 - k * 0.6, 0, 0, 0, 0, { em: 0.3, tex: 'fab' }); }
      else { b.box(3.2, 2.0, 0.03, id === 'nordic' ? 0x2a4a8a : id === 'check' ? 0xf0ead8 : id === 'roundel' ? 0x5a6a4a : id === 'polar' ? 0x1a2a4a : 0x1a1a1a, 0, y, 0, 0, 0, 0, { em: 0.25, tex: 'fab' });
        if (id === 'nordic') { b.box(3.2, 0.36, 0.035, 0xe8c030, 0, y, -0.01, 0, 0, 0, { em: 0.3 }); b.box(0.36, 2.0, 0.035, 0xe8c030, -0.5, y, -0.01, 0, 0, 0, { em: 0.3 }); }
        else if (id === 'check') { for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) b.box(0.4, 0.4, 0.035, 0x1a1a1a, -1.4 + i * 0.4, y - 0.8 + j * 0.4, -0.01); }
        else if (id === 'roundel') { for (const [r, c] of [[0.8, 0x2a3a7a], [0.55, 0xf0ead8], [0.3, 0xa02a20]]) b.cyl(r, r, 0.03, 20, c, 0, y, -0.02 - (0.8 - r) * 0.02, PI / 2, 0, 0, { em: 0.3 }); }
        else if (id === 'polar') { for (let k = 0; k < 4; k++) b.box(0.08, 0.9, 0.035, 0xf0f0f0, 0, y, -0.01, 0, 0, k * PI / 4, { em: 0.5 }); b.sph(0.12, 0xffffff, 0, y, -0.03, 1, 1, 1, { b: true }); }
        else { b.sph(0.32, 0xe8e4dc, 0, y + 0.1, -0.02, 1.4, 0.8, 0.1, { em: 0.4 }); for (const s of [-1, 1]) b.box(0.9, 0.16, 0.03, 0xe8e4dc, s * 0.5, y + 0.25, -0.02, 0, 0, s * 0.4, { em: 0.4 }); b.sph(0.1, 0xe8e4dc, 0.42, y + 0.18, -0.02, 1, 0.8, 0.2, { em: 0.4 }); } } }
    else if (slot === 'flag') { if (id === 'pennants') { for (let k = 0; k < 24; k++) { const t = k / 23, x = -w * 0.42 + t * w * 0.84, y = S.hW + 0.6 - Math.sin(t * PI) * 1.0; b.geo(new THREE.ConeGeometry(0.18, 0.4, 3), [0xa02a20, 0xd8b23a, 0x2a5a8a, 0xf0ead8][k % 4], { em: 0.25 }, x, y - 0.2, 0, PI, 0, 0); } }
      else if (id === 'flag') { b.box(3.2, 2.0, 0.03, 0x2a4a7a, 0, S.hW - 0.2, 0, 0, 0, 0, { em: 0.25, tex: 'fab' }); b.box(3.2, 0.36, 0.035, 0xd8b23a, 0, S.hW - 0.2, -0.01, 0, 0, 0, { em: 0.3 }); b.box(0.36, 2.0, 0.035, 0xd8b23a, -0.6, S.hW - 0.2, -0.01, 0, 0, 0, { em: 0.3 }); }
      else if (id === 'banner') { const me = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), textMat('LANTERN FIELD', '#f0dcae', '#5a2a1e', 'Georgia, serif', 512, 92)); me.position.set(0, S.hW - 0.9, 0); b.add(me); const m2 = me.clone(); m2.rotation.y = PI; m2.position.z = 0.01; b.add(m2); for (const x of [-4.4, 4.4]) b.box(0.02, 1.0, 0.02, 0x2a2a2a, x, S.hW + 0.4, 0); b.box(9.2, 0.08, 0.08, 0x5a3a22, 0, S.hW - 0.08, 0); } }
    else if (slot === 'clock') { if (id === 'station') { b.cyl(0.42, 0.42, 0.1, 20, 0x2a2a2a, 0, 2.4, 0, PI / 2, 0, 0); b.cyl(0.37, 0.37, 0.02, 20, 0xf0ead8, 0, 2.4, -0.06, PI / 2, 0, 0, { em: 0.5 }); for (let k = 0; k < 12; k++) b.box(0.03, 0.08, 0.01, 0x1a1a1a, Math.sin(k * PI / 6) * 0.31, 2.4 + Math.cos(k * PI / 6) * 0.31, -0.075, 0, 0, -k * PI / 6); b.box(0.03, 0.24, 0.01, 0x1a1a1a, 0.05, 2.47, -0.08, 0, 0, -0.5); b.box(0.025, 0.3, 0.01, 0x1a1a1a, -0.08, 2.5, -0.085, 0, 0, 0.6); }
      else if (id === 'cuckoo') { b.box(0.5, 0.6, 0.2, 0x5a3a22, 0, 2.3, 0, 0, 0, 0, { em: 0.15 }); for (const s of [-1, 1]) b.box(0.38, 0.05, 0.26, 0x4a2a1a, s * 0.16, 2.68, 0, 0, 0, s * 0.6); b.cyl(0.14, 0.14, 0.02, 14, 0xf0ead8, 0, 2.25, -0.11, PI / 2, 0, 0, { em: 0.4 }); b.box(0.1, 0.12, 0.02, 0x2a1a10, 0, 2.5, -0.11); for (const x of [-0.08, 0.08]) { b.cyl(0.005, 0.005, 0.7, 4, 0x8a7a4a, x, 1.75, -0.05); b.cyl(0.04, 0.04, 0.16, 6, 0xb08d4a, x, 1.35, -0.05, 0, 0, 0, { em: 0.3 }); } }
      else if (id === 'baro') { b.cyl(0.28, 0.28, 0.08, 18, 0xb08d4a, 0, 2.2, 0, PI / 2, 0, 0, { em: 0.35, tex: 'metal' }); b.cyl(0.23, 0.23, 0.02, 18, 0xf0ead8, 0, 2.2, -0.05, PI / 2, 0, 0, { em: 0.45 }); b.box(0.02, 0.2, 0.01, 0x1a1a1a, 0.03, 2.25, -0.065, 0, 0, -0.3); b.box(0.04, 0.6, 0.05, 0x5a3a22, 0, 1.75, 0.01, 0, 0, 0, { em: 0.15 }); }
      else if (id === 'props') { for (const a of [-0.6, 0.6]) { b.box(0.16, 2.4, 0.05, 0x6a4a2a, 0, 2.3, 0, 0, 0, a, { em: 0.2 }); for (const s of [-1, 1]) b.box(0.17, 0.12, 0.055, 0xb08d4a, Math.sin(-a) * s * 1.1, 2.3 + Math.cos(a) * s * 1.1, -0.005, 0, 0, a, { em: 0.4 }); } b.cyl(0.12, 0.12, 0.1, 10, 0x8a8e90, 0, 2.3, -0.05, PI / 2, 0, 0, { em: 0.3 }); } }
    else if (slot === 'scope') { if (id === 'telescope') { for (const a of [0, 2.1, 4.2]) b.beam([0, 1.1, 0], [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], 0.04, 0x5a3a22); b.cyl(0.06, 0.09, 1.3, 10, 0xb08d4a, 0, 1.5, 0.2, -0.9, 0, 0, { em: 0.4, tex: 'metal' }); b.solid(-0.45, 0.45, -0.45, 0.45); }
      else if (id === 'globe') { b.cyl(0.25, 0.3, 0.7, 8, 0x5a3a22, 0, 0.35, 0, 0, 0, 0, { em: 0.15 }); b.sph(0.32, 0x3a6a8a, 0, 1.05, 0, 1, 1, 1, { em: 0.3, tex: 'fab' }); b.sph(0.325, 0x8a7a4a, 0.05, 1.1, 0, 0.7, 0.5, 0.75, { em: 0.3 }); b.geo(new THREE.TorusGeometry(0.36, 0.015, 4, 20), 0xb08d4a, { em: 0.4 }, 0, 1.05, 0, 0, 0.4, 0); b.solid(-0.35, 0.35, -0.35, 0.35); }
      else if (id === 'airship') { b.sph(0.45, 0xb8b4a8, 0, S.hW - 2.4, 0, 2.6, 0.5, 0.5, { em: 0.3 }); b.box(0.4, 0.12, 0.14, 0x5a3a22, 0, S.hW - 2.68, 0); for (const s of [-1, 1]) { b.box(0.01, 2.0, 0.01, 0x2a2a2a, s * 0.8, S.hW - 1.2, 0); b.box(0.24, 0.24, 0.02, 0xa02a20, s * 1.1, S.hW - 2.4, 0, 0, 0, 0.7, { em: 0.3 }); } }
      else if (id === 'easel') { b.beam([-0.35, 0, 0.1], [0, 1.8, 0], 0.04, 0x8a6a42); b.beam([0.35, 0, 0.1], [0, 1.8, 0], 0.04, 0x8a6a42); b.beam([0, 0, 0.45], [0, 1.6, 0.05], 0.04, 0x8a6a42); b.box(0.9, 0.7, 0.03, 0xf0ead8, 0, 1.25, -0.02, -0.08, 0, 0, { em: 0.4 }); b.box(0.6, 0.2, 0.01, 0x3a5a8a, 0, 1.38, -0.04, -0.08, 0, 0, { em: 0.4 }); b.box(0.3, 0.14, 0.012, 0xe8c060, 0.15, 1.18, -0.04, -0.08, 0, 0, { em: 0.5 }); b.solid(-0.4, 0.4, -0.2, 0.5); } }
    else if (slot[0] === 'f' && DECOR[slot] && DECOR[slot].floor) floorItem(b, id);
    else if (slot === 'jukebox') { if (id === 'gram') { b.box(0.5, 0.75, 0.5, 0x5a3a22, 0, 0.375, 0, 0, 0, 0, { em: 0.16 }); b.cyl(0.2, 0.2, 0.03, 16, 0x1a1a1a, 0, 0.77, 0); b.cyl(0.03, 0.3, 0.45, 12, 0xd8b23a, 0.12, 1.05, 0.15, -0.7, 0, 0.4, { em: 0.35 }); b.solid(-0.3, 0.3, -0.3, 0.3); }
      else if (id === 'juke') { b.box(0.9, 1.5, 0.6, 0x6a2a1a, 0, 0.75, 0, 0, 0, 0, { em: 0.2 }); b.geo(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 14, 1, false, 0, PI), 0x6a2a1a, { em: 0.2 }, 0, 1.5, 0, PI / 2, 0, PI / 2); b.box(0.7, 0.5, 0.02, 0xffb040, 0, 1.05, -0.31, 0, 0, 0, { b: true }); b.box(0.7, 0.04, 0.02, 0xff5a3a, 0, 0.6, -0.31, 0, 0, 0, { b: true }); b.glow(0xffa040, 2.6, 0, 1.05, -0.6); b.solid(-0.47, 0.47, -0.32, 0.32); }
      else if (id === 'radio') { b.box(0.8, 1.15, 0.45, 0x5a3420, 0, 0.6, 0, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.geo(new THREE.CylinderGeometry(0.4, 0.4, 0.45, 14, 1, false, 0, PI), 0x5a3420, { em: 0.2 }, 0, 1.17, 0, PI / 2, 0, PI / 2); b.box(0.6, 0.42, 0.02, 0x8a7a5a, 0, 0.55, -0.23, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.box(0.5, 0.14, 0.02, 0xffc860, 0, 1.0, -0.23, 0, 0, 0, { b: true }); b.box(0.01, 0.12, 0.025, 0xa02a20, 0.08, 1.0, -0.24, 0, 0, 0, { b: true }); for (const x of [-0.22, 0, 0.22]) b.cyl(0.04, 0.04, 0.04, 10, 0x2a1a10, x, 0.84, -0.24, PI / 2); b.glow(0xffb050, 1.8, 0, 1.0, -0.4); b.solid(-0.42, 0.42, -0.25, 0.25); } }
    b.done(); return b;
  }

  // Stellplatz-Stücke (Ursprung Mitte, Vorderseite zeigt nach −z)
  function floorItem(b, id) {
    const rnd = rngOf(id.length * 31 + id.charCodeAt(0));
    if (id === 'engine') { P.engineStand(b, 0, 0, 0); P.tires(b, 1.4, 0.3, 2); }
    else if (id === 'jet') { b.box(2.6, 0.5, 1.2, 0x2a5a8a, 0, 0.25, 0, 0, 0, 0, { em: 0.12, tex: 'metal' }); b.cyl(0.62, 0.55, 2.8, 14, 0x7a7e82, 0, 1.2, 0, 0, 0, PI / 2, { em: 0.2, tex: 'metal' }); b.cyl(0.5, 0.5, 0.05, 14, 0x2a2a2a, -1.41, 1.2, 0, 0, 0, PI / 2); for (let k = 0; k < 8; k++) b.box(0.02, 0.9, 0.1, 0xb8b8b0, -1.42, 1.2, 0, k * PI / 8, 0, 0, { em: 0.3 }); b.solid(-1.5, 1.5, -0.7, 0.7); }
    else if (id === 'prop') { b.box(0.8, 0.12, 0.8, 0x2a2a2a, 0, 0.06, 0); b.box(0.12, 1.6, 0.12, 0x3a3a3a, 0, 0.8, 0); b.cyl(0.16, 0.16, 0.3, 10, 0x8a8e90, 0, 1.7, -0.1, PI / 2, 0, 0, { em: 0.3 }); for (let k = 0; k < 3; k++) b.box(0.22, 1.3, 0.05, 0x5a3a22, Math.sin(k * 2.1) * 0.65, 1.7 + Math.cos(k * 2.1) * 0.65, -0.2, 0, 0, -k * 2.1, { em: 0.2 }); b.solid(-0.45, 0.45, -0.45, 0.45); }
    else if (id === 'rack') P.shelf(b, 0, 0.3, 0, 3.0, rnd);
    else if (id === 'crates') { for (let k = 0; k < 5; k++) P.crate(b, -0.7 + (k % 3) * 0.75, -0.3 + Math.floor(k / 3) * 0.8, 0.7, [0x8a6a42, 0x7a6a52, 0x9a7a4a][k % 3]); P.crate(b, -0.35, -0.3, 0.6, 0x6a5a3a, 0.56); P.crate(b, 0.4, -0.3, 0.55, 0x8a6a42, 0.56); }
    else if (id === 'bench') { P.bench(b, 0, 0.2, 0, 2.6, rnd); P.toolchest(b, 1.9, 0.1, PI); }
    else if (id === 'wing') { for (const x of [-1.6, 1.6]) { b.box(0.1, 1.0, 0.1, 0x3a3a3a, x, 0.5, -0.4); b.box(0.1, 1.0, 0.1, 0x3a3a3a, x, 0.5, 0.4); b.box(0.2, 0.08, 1.0, 0x3a3a3a, x, 1.0, 0); } b.box(4.6, 0.18, 1.6, 0xb8b4a8, 0, 1.12, 0, 0, 0, 0.03, { em: 0.2, tex: 'metal' }); b.box(4.4, 0.05, 0.3, 0xa02a20, 0, 1.2, 0.6, 0, 0, 0.03, { em: 0.3 }); b.solid(-2.4, 2.4, -0.85, 0.85); }
    else if (id === 'car') { b.box(1.7, 0.7, 4.0, 0x3a4a3a, 0, 0.65, 0, 0, 0, 0, { em: 0.12, tex: 'fab' }); b.sph(1.0, 0x3a4a3a, 0, 1.0, 0.3, 0.8, 0.5, 1.4, { em: 0.12, tex: 'fab' }); for (const [x, z] of [[-0.75, -1.3], [0.75, -1.3], [-0.75, 1.3], [0.75, 1.3]]) b.cyl(0.32, 0.32, 0.2, 10, 0x1a1a1a, x, 0.32, z, 0, 0, PI / 2); b.box(1.6, 0.25, 0.1, 0x8a8e90, 0, 0.4, -2.0, 0, 0, 0, { em: 0.3 }); b.solid(-0.95, 0.95, -2.1, 2.1); }
    else if (id === 'nose') { b.box(1.2, 0.3, 1.2, 0x2a2a2a, 0, 0.15, 0); b.cyl(0.0, 0.8, 1.6, 12, 0xd8d0c0, 0, 1.1, 0, 0, 0, 0, { em: 0.25, tex: 'metal' }); for (let k = 0; k < 2; k++) b.cyl(0.6, 0.6, 0.5, 12, 0x6a6e72, 1.6, 0.25 + k * 0.52, 0.2, 0, 0, 0, { em: 0.15, tex: 'metal' }); b.solid(-0.7, 2.3, -0.7, 0.9); }
    else if (id === 'drums') { for (let k = 0; k < 6; k++) P.drum(b, -0.7 + (k % 3) * 0.68, -0.3 + Math.floor(k / 3) * 0.66, [0x2a4a7a, 0xa83a26, 0x3a5a3a, 0xc8b030][k % 4]); }
    else if (id === 'tug') P.tug(b, 0, 0, 0.2);
    else if (id === 'piano') { b.box(1.5, 1.25, 0.6, 0x2a1a10, 0, 0.62, 0.1, 0, 0, 0, { em: 0.15 }); b.box(1.4, 0.06, 0.32, 0xf0ead8, 0, 0.78, -0.32, 0, 0, 0, { em: 0.4 }); for (let k = 0; k < 10; k++) b.box(0.04, 0.03, 0.18, 0x1a1a1a, -0.6 + k * 0.13, 0.82, -0.38); b.box(0.8, 0.5, 0.35, 0x3a2418, 0, 0.25, -0.9, 0, 0, 0, { em: 0.12 }); b.solid(-0.8, 0.8, -0.25, 0.42); b.solid(-0.42, 0.42, -1.1, -0.7); }
    else if (id === 'palm') { b.cyl(0.4, 0.32, 0.6, 10, 0x8a4a2a, 0, 0.3, 0, 0, 0, 0, { em: 0.15 }); b.cyl(0.08, 0.12, 2.2, 6, 0x6a5030, 0, 1.6, 0); for (let k = 0; k < 7; k++) b.box(1.4, 0.04, 0.3, 0x3a7a3a, Math.cos(k) * 0.6, 2.6, Math.sin(k) * 0.6, 0, -k, -0.4, { em: 0.2 }); b.cyl(0.02, 0.02, 1.4, 4, 0x2a2a2a, 0.9, 3.0, 0); b.box(0.5, 0.08, 0.3, 0xffb0d8, 0.6, 3.6, 0, 0, 0, 0, { b: true }); b.glow(0xff9ad0, 3, 0.4, 3.3, 0); b.solid(-0.45, 0.45, -0.45, 0.45); }
    else if (id === 'bike') { for (const z of [-0.75, 0.75]) { b.geo(new THREE.TorusGeometry(0.32, 0.08, 6, 14), 0x1a1a1a, {}, 0, 0.38, z, 0, PI / 2, 0); } b.box(0.3, 0.35, 1.0, 0x8a2a20, 0, 0.75, 0, 0, 0, 0, { em: 0.25, tex: 'metal' }); b.box(0.35, 0.12, 0.6, 0x2a1a10, 0, 0.98, 0.25); b.beam([0, 0.75, -0.5], [0, 1.15, -0.7], 0.06, 0x8a8e90); b.box(0.7, 0.04, 0.04, 0x8a8e90, 0, 1.15, -0.7); b.solid(-0.35, 0.35, -1.1, 1.1); }
    else if (id === 'boat') { b.box(1.4, 0.2, 3.4, 0x3a3a3a, 0, 0.35, 0); for (const z of [-0.8, 0.8]) b.cyl(0.25, 0.25, 0.15, 10, 0x1a1a1a, 0.75, 0.25, z, 0, 0, PI / 2), b.cyl(0.25, 0.25, 0.15, 10, 0x1a1a1a, -0.75, 0.25, z, 0, 0, PI / 2); b.sph(1.0, 0xe8e0d0, 0, 0.95, 0, 0.75, 0.42, 1.8, { em: 0.25 }); b.box(1.4, 0.08, 3.2, 0x8a3a2a, 0, 1.0, 0, 0, 0, 0, { em: 0.25 }); b.box(0.06, 1.6, 0.06, 0x6a4a2a, 0, 1.8, -0.4); b.solid(-0.8, 0.8, -1.9, 1.9); }
  }
  /* ---------- Schneefeld auf der eigenen Piste ---------- */
  function snowField(len, wid, nx, nz) {
    const g = new THREE.PlaneGeometry(len, wid * (nz + 2) / nz, nx, nz + 2); g.rotateX(-PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf2f5f8, flatShading: false, emissive: 0x2a2e34, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));   // nur leicht vorziehen: sonst gewinnt geräumter (abgesenkter) Schnee trotzdem gegen die Piste
    const pos = g.attributes.position, cols = nx + 1;
    // Tiefe je Zelle → Höhe je Eckpunkt (Mittel der angrenzenden Zellen); Randreihen sind die Wälle neben der Piste
    function set(depth, berm) {
      for (let j = 0; j <= nz + 2; j++) for (let i = 0; i <= nx; i++) {
        let v;
        if (j === 0 || j === nz + 2) v = -0.35;
        else if (j === 1 || j === nz + 1) { const s = j === 1 ? 0 : 1, bi = Math.min(nx - 1, i), bv = berm ? (berm[s][bi] + berm[s][Math.max(0, i - 1)]) * 0.5 : 0; v = 0.12 + bv * 0.9 + Math.sin(i * 1.7) * 0.05; }
        else { let sum = 0, c = 0; for (const di of [-1, 0]) for (const dj of [-2, -1]) { const ci = i + di, cj = j + dj; if (ci < 0 || ci >= nx || cj < 0 || cj >= nz) continue; sum += depth[cj * nx + ci]; c++; } const dd = c ? sum / c : 0; v = dd < 0.12 ? -0.7 : 0.04 + dd * 0.55; }
        pos.setY(j * cols + i, v);
      }
      pos.needsUpdate = true; g.computeVertexNormals();
    }
    return { mesh: m, set };
  }

  /* ---------- die Schneeraupe ---------- */
  // weitere Bodenfahrzeuge (Vorderseite −z): Schneemobil, Geländewagen, Räum-LKW
  const beacon = (b, x, y, z, col) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: col || 0xff8a20 })); m.position.set(x, y, z); b.dyn.add(m); const g = Models.glowSprite(col || 0xff8a20, 3); g.position.set(x, y, z); b.dyn.add(g); return [m, g]; };
  const wheel = (b, x, y, z, r, w) => { b.cyl(r, r, w, 12, 0x1a1a1a, x, y, z, 0, 0, PI / 2, { tex: 'metal' }); b.cyl(r * 0.55, r * 0.55, w + 0.02, 8, 0x8a8e90, x, y, z, 0, 0, PI / 2, { em: 0.2 }); for (let k = 0; k < 6; k++) b.box(w + 0.03, 0.06, r * 0.28, 0x2a2a2a, x, y + Math.cos(k * 1.05) * r * 0.92, z + Math.sin(k * 1.05) * r * 0.92, k * 1.05, 0, 0); };
  function vehicle(type) {
    if (type === 'cat') return snowcat();
    const b = Builder(); let bl = null, bc = [], cab = null, inner = null, steer = null, fresh = null; const wheels = [], wipers = [];
    if (type === 'sled') { const C = 0x2a6ab0, D = 0x1a1a1a;
      for (const s of [-1, 1]) { b.box(0.14, 0.06, 1.5, 0x8a8e90, s * 0.45, 0.06, -0.9, 0, 0, 0, { em: 0.2 }); b.box(0.14, 0.06, 0.4, 0x8a8e90, s * 0.45, 0.16, -1.68, -0.6, 0, 0); b.beam([s * 0.45, 0.1, -0.9], [s * 0.4, 0.55, -0.6], 0.06, D); }
      b.box(0.6, 0.35, 1.6, D, 0, 0.3, 0.6, 0, 0, 0, { tex: 'metal' }); for (let k = 0; k < 8; k++) b.box(0.62, 0.05, 0.08, 0x3a3a3a, 0, 0.12, -0.1 + k * 0.2);
      b.box(0.95, 0.4, 1.3, C, 0, 0.65, -0.55, 0, 0, 0, { em: 0.2, tex: 'metal' }); b.box(0.85, 0.3, 0.6, C, 0, 0.62, -1.3, 0.35, 0, 0, { em: 0.2 }); b.box(0.7, 0.35, 0.05, 0x9ab0c0, 0, 1.05, -0.75, -0.6, 0, 0, { b: true, op: 0.4 });
      b.box(0.55, 0.18, 1.2, 0x2a2a2a, 0, 0.92, 0.45, 0, 0, 0, { tex: 'fab' }); b.box(0.9, 0.05, 0.05, 0x8a8e90, 0, 1.08, -0.55); for (const s of [-1, 1]) b.box(0.12, 0.06, 0.06, D, s * 0.46, 1.08, -0.55);
      b.box(0.4, 0.14, 0.05, 0xfff0d0, 0, 0.75, -1.62, 0, 0, 0, { b: true }); b.box(0.5, 0.3, 0.3, 0x5a3a22, 0, 1.0, 1.2, 0, 0, 0, { tex: 'fab' }); b.box(0.14, 0.08, 0.03, 0xff3020, 0, 0.6, 1.42, 0, 0, 0, { b: true });
      bc = beacon(b, 0, 1.4, 1.2, 0xffa030); b.box(0.02, 0.4, 0.02, 0x1a1a1a, 0, 1.2, 1.2);
    } else if (type === 'car' || type === 'pickup') { const PU = type === 'pickup', RZ = PU ? 2.45 : 1.3, C = PU ? 0x7a3226 : 0x5a6a4a, D = 0x1a1a1a, G = 0x9ab0c0;
      // Räder als eigene Gruppen: drehen sich beim Fahren, vorne lenken sie ein
      for (const [x, z] of [[-0.8, -1.3], [0.8, -1.3], [-0.8, RZ], [0.8, RZ]]) { const wb = Builder(); wheel(wb, 0, 0, 0, 0.4, 0.3); wb.done(); const piv = new THREE.Group(); piv.position.set(x, 0.4, z); piv.add(wb.group); b.dyn.add(piv); wheels.push({ spin: wb.group, piv, front: z < 0, r: 0.4 }); }
      for (const s2 of [-1, 1]) for (const z of [-1.3, RZ]) b.box(0.36, 0.14, 1.05, D, s2 * 0.8, 0.86, z, 0, 0, 0, { tex: 'metal' });   // Radläufe
      if (PU) { const BC = 0x5e241c, TW = 0x3a3430;   // Pickup: offene Ladefläche hinter der Doppelkabine
        b.box(1.66, 0.55, 1.6, C, 0, 0.75, 2.75, 0, 0, 0, { em: 0.18, tex: 'metal' }); b.box(1.7, 0.1, 1.6, D, 0, 0.5, 2.75);
        b.box(1.5, 0.03, 2.0, 0x3a3836, 0, 1.04, 2.5, 0, 0, 0, { tex: 'metal' }); for (let k = 0; k < 6; k++) b.box(0.03, 0.02, 1.96, 0x2a2826, -0.6 + k * 0.24, 1.065, 2.5);
        for (const sx of [-1, 1]) { b.box(0.08, 0.42, 2.02, C, sx * 0.79, 1.24, 2.5, 0, 0, 0, { em: 0.18, tex: 'metal' }); b.box(0.12, 0.04, 2.04, BC, sx * 0.79, 1.47, 2.5, 0, 0, 0, { em: 0.2 }); b.box(0.05, 0.05, 0.05, 0xb8bcc0, sx * 0.84, 1.3, 1.6, 0, 0, 0, { em: 0.3 }); }
        b.box(1.66, 0.44, 0.07, C, 0, 1.24, 3.52, 0, 0, 0, { em: 0.18, tex: 'metal' }); b.box(1.2, 0.08, 0.02, 0xd8d0c0, 0, 1.3, 3.56, 0, 0, 0, { em: 0.35 }); b.box(1.7, 0.14, 0.14, 0xb8bcc0, 0, 0.62, 3.6, 0, 0, 0, { em: 0.3, tex: 'metal' });
        for (const sx of [-0.72, 0.72]) b.box(0.16, 0.22, 0.04, 0xff2a1a, sx, 1.2, 3.56, 0, 0, 0, { b: true });
        // Ladung: Brennholz, Kiste, Reserverad, Plane, Kanister
        for (let k = 0; k < 7; k++) b.cyl(0.07, 0.07, 0.7, 6, k % 2 ? 0x7a5a3a : 0x6a4a2e, -0.55 + (k % 4) * 0.14, 1.13 + Math.floor(k / 4) * 0.12, 2.0, PI / 2, 0, 0, { em: 0.15 });
        b.box(0.5, 0.36, 0.42, 0x8a6a42, 0.38, 1.24, 2.1, 0, 0.2, 0, { tex: 'fab', em: 0.15 }); b.box(0.52, 0.03, 0.44, 0x6a5030, 0.38, 1.43, 2.1, 0, 0.2, 0);
        b.cyl(0.36, 0.36, 0.22, 12, 0x1a1a1a, -0.3, 1.18, 3.0, 0, 0, 0, { tex: 'metal' }); b.cyl(0.2, 0.2, 0.24, 8, 0x8a8e90, -0.3, 1.18, 3.0, 0, 0, 0, { em: 0.2 });
        b.box(0.7, 0.14, 0.6, 0x3a5a4a, 0.35, 1.13, 3.05, 0, -0.15, 0.06, { tex: 'fab', em: 0.15 }); b.box(0.16, 0.3, 0.26, 0xa83a26, 0.62, 1.22, 2.6, 0, 0, 0, { em: 0.25, tex: 'metal' });
        b.box(1.5, 0.05, 0.05, TW, 0, 1.9, 1.45); for (const sx of [-0.62, -0.2, 0.2, 0.62]) b.cyl(0.07, 0.07, 0.08, 8, 0xfff0c0, sx, 1.9, 1.38, PI / 2, 0, 0, { b: true });   // Lichtbügel auf dem Dach
      }
      b.box(1.66, 0.55, 3.9, C, 0, 0.75, 0, 0, 0, 0, { em: 0.18, tex: 'metal' }); b.box(1.7, 0.1, 4.0, D, 0, 0.5, 0);
      { const cb = Builder(); cb.box(1.56, 0.62, 2.0, C, 0, 1.33, 0.4, 0, 0, 0, { em: 0.18, tex: 'metal' }); cb.done(); cab = cb.group; b.dyn.add(cab); }   // Kabine außen: in Ich-Sicht ausgeblendet
      b.box(1.5, 0.08, 1.95, 0x2a2a2a, 0, 1.68, 0.4);
      { const ib = Builder(), F = 0x5a544a, K = 0x2a2624, PAD = 0x3a322a, WD = 0x7a4a26, CR = 0xb8bcc0, DC = 0x4a3a2c, HL = 0x8a8274;   // Kabine innen: nur in der Ich-Sicht
        // Dachhimmel, Säulen, Sonnenblenden, Haltegriff
        ib.box(1.56, 0.05, 2.0, HL, 0, 1.62, 0.4, 0, 0, 0, { tex: 'fab', em: 0.32 });
        for (const sx of [-1, 1]) { ib.box(0.07, 0.6, 0.08, F, sx * 0.74, 1.34, -0.58, -0.25, 0, 0, { tex: 'fab' }); ib.box(0.07, 0.6, 0.1, F, sx * 0.76, 1.34, 0.55, 0, 0, 0, { tex: 'fab' }); ib.box(0.07, 0.6, 0.12, F, sx * 0.76, 1.34, 1.36, 0, 0, 0, { tex: 'fab' });
          ib.box(0.36, 0.018, 0.17, HL, sx * 0.36, 1.585, -0.48, 0.12, 0, 0, { tex: 'fab', em: 0.1 }); ib.box(0.02, 0.02, 0.02, K, sx * 0.55, 1.59, -0.55); }
        ib.box(0.16, 0.004, 0.08, 0x9aaab8, 0.36, 1.574, -0.48, 0.12, 0, 0, { em: 0.35 }); ib.box(0.2, 0.025, 0.03, K, 0.72, 1.52, 0.6, 0, 0, 0, { em: 0.1 });
        ib.box(1.56, 0.62, 0.05, F, 0, 1.33, 1.42, 0, 0, 0, { tex: 'fab' }); ib.box(1.0, 0.3, 0.04, G, 0, 1.38, 1.39, 0, 0, 0, { b: true, op: 0.35 });
        // Teppich, Fußmatten, Pedale
        ib.box(1.5, 0.02, 1.9, 0x2e2a26, 0, 1.036, 0.35, 0, 0, 0, { tex: 'fab' });
        for (const x of [-0.35, 0.35]) { ib.box(0.44, 0.012, 0.5, 0x1a1a1a, x, 1.05, -0.02); for (let k = 0; k < 5; k++) ib.box(0.4, 0.006, 0.02, 0x2a2a2a, x, 1.058, -0.2 + k * 0.09); }
        for (const [x, w] of [[-0.5, 0.06], [-0.38, 0.07], [-0.22, 0.05]]) { ib.box(w, 0.09, 0.015, 0x1a1a1a, x, 1.11, -0.2, -0.5); ib.box(0.012, 0.12, 0.012, 0x3a3a3a, x, 1.19, -0.24, 0.3); }
        // Mittelkonsole mit Schaltknüppel, Faltenbalg, Handbremse
        ib.box(0.24, 0.05, 1.0, K, 0, 1.06, 0.15, 0, 0, 0, { tex: 'fab', em: 0.12 }); ib.box(0.26, 0.012, 1.0, 0x3a342e, 0, 1.088, 0.15, 0, 0, 0, { em: 0.12 });
        ib.geo(new THREE.ConeGeometry(0.045, 0.05, 8), 0x1a1a1a, { em: 0.1 }, 0, 1.115, -0.06); ib.cyl(0.006, 0.008, 0.13, 6, CR, 0, 1.17, -0.07, -0.2, 0, 0, { em: 0.35 }); ib.sph(0.022, 0x1a1a1a, 0, 1.235, -0.085, 1, 1, 1);
        ib.box(0.004, 0.02, 0.02, 0xd8d0b0, 0, 1.252, -0.085, 0, 0, 0, { em: 0.3 });
        ib.box(0.025, 0.025, 0.18, 0x3a3a3a, 0.0, 1.11, 0.4, 0.2, 0, 0); ib.box(0.032, 0.032, 0.07, 0x5a3a22, 0.0, 1.13, 0.32, 0.2, 0, 0);
        for (const z of [0.1, 0.18]) ib.cyl(0.032, 0.032, 0.012, 10, 0x141210, 0.0, 1.092, z);   // Becherhalter
        // Armaturenbrett: Unterteil, gepolsterte Oberseite mit runder Kante, Hutze über den Instrumenten
        ib.box(1.5, 0.26, 0.34, K, 0, 1.1, -0.43, 0, 0, 0, { tex: 'fab', em: 0.14 }); ib.box(1.5, 0.07, 0.42, PAD, 0, 1.25, -0.46, 0, 0, 0, { tex: 'fab', em: 0.16 }); ib.cyl(0.022, 0.022, 1.5, 10, PAD, 0, 1.262, -0.262, 0, 0, PI / 2, { em: 0.16 });
        for (let k = 0; k < 7; k++) ib.box(0.1, 0.006, 0.02, 0x141210, -0.45 + k * 0.15, 1.288, -0.6);   // Defrosterschlitze an der Scheibe
        ib.box(0.54, 0.05, 0.17, PAD, -0.35, 1.335, -0.31, 0.1, 0, 0, { tex: 'fab' }); for (const x of [-0.615, -0.085]) ib.box(0.03, 0.11, 0.17, PAD, x, 1.3, -0.31);
        ib.box(0.5, 0.14, 0.02, 0x141210, -0.35, 1.24, -0.262);
        // Rundinstrumente: Tacho, Drehzahl, Tank und Temperatur, mit Skalenstrichen, Zeigern und Chromringen
        for (const [x, y, r] of [[-0.46, 1.24, 0.056], [-0.24, 1.24, 0.056], [-0.35, 1.275, 0.024], [-0.35, 1.205, 0.024]]) {
          ib.cyl(r, r, 0.01, 18, 0xf0dcb0, x, y, -0.252, PI / 2, 0, 0, { b: true }); ib.geo(new THREE.TorusGeometry(r + 0.004, 0.005, 5, 18), CR, { em: 0.35 }, x, y, -0.247);
          const n = r > 0.04 ? 11 : 5; for (let k = 0; k < n; k++) { const a = -2.3 + k * 4.6 / (n - 1); ib.box(0.003, r * 0.2, 0.003, 0x2a2018, x + Math.sin(a) * r * 0.8, y + Math.cos(a) * r * 0.8, -0.246, 0, 0, -a, { b: true }); }
          ib.box(0.004, r * 0.85, 0.003, 0xd02a1a, x + Math.sin(-0.9) * r * 0.38, y + Math.cos(-0.9) * r * 0.38, -0.244, 0, 0, 0.9, { b: true }); ib.cyl(0.007, 0.007, 0.006, 8, 0x1a1a1a, x, y, -0.243, PI / 2, 0, 0); }
        for (const [x, c] of [[-0.55, 0x3ac04a], [-0.15, 0xd07a20], [-0.13, 0x3a7ad0]]) ib.box(0.012, 0.008, 0.004, c, x, 1.19, -0.251, 0, 0, 0, { b: true });
        // Holzleiste, runde Düsen, Radio, Heizungsregler, Handschuhfach
        ib.box(0.9, 0.045, 0.02, WD, 0.3, 1.17, -0.254, 0, 0, 0, { em: 0.2, tex: 'fab' }); ib.box(0.14, 0.045, 0.02, WD, -0.68, 1.17, -0.254, 0, 0, 0, { em: 0.2, tex: 'fab' });
        for (const x of [-0.69, -0.08, 0.08, 0.69]) { ib.geo(new THREE.TorusGeometry(0.03, 0.007, 6, 14), CR, { em: 0.3 }, x, 1.205, -0.245); ib.cyl(0.028, 0.028, 0.012, 12, 0x141210, x, 1.205, -0.252, PI / 2, 0, 0); for (const dy of [-0.012, 0, 0.012]) ib.box(0.05, 0.004, 0.006, 0x3a3a3a, x, 1.205 + dy, -0.244); }
        ib.box(0.24, 0.075, 0.02, 0x141414, 0, 1.11, -0.253); ib.box(0.13, 0.03, 0.006, 0xffa850, 0, 1.118, -0.242, 0, 0, 0, { b: true }); ib.box(0.002, 0.026, 0.004, 0xd02a1a, 0.02, 1.118, -0.238, 0, 0, 0, { b: true });
        for (const x of [-0.095, 0.095]) ib.cyl(0.013, 0.013, 0.022, 10, CR, x, 1.11, -0.24, PI / 2, 0, 0, { em: 0.3 }); for (let k = 0; k < 5; k++) ib.box(0.018, 0.01, 0.01, 0xd8d0b0, -0.045 + k * 0.022, 1.086, -0.242, 0, 0, 0, { em: 0.2 });
        ib.box(0.22, 0.05, 0.015, 0x1c1a18, 0, 1.03, -0.258); for (let k = 0; k < 3; k++) { ib.box(0.05, 0.004, 0.004, 0x5a5048, -0.06 + k * 0.06, 1.03, -0.249); ib.box(0.012, 0.018, 0.012, k === 1 ? 0xd03a2a : 0xd8d0b0, -0.07 + k * 0.065, 1.03, -0.247, 0, 0, 0, { em: 0.3 }); }
        ib.box(0.42, 0.14, 0.012, 0x342e2a, 0.38, 1.07, -0.26, 0, 0, 0, { tex: 'fab' }); ib.box(0.08, 0.016, 0.012, CR, 0.38, 1.12, -0.252, 0, 0, 0, { em: 0.35 }); ib.box(0.08, 0.02, 0.004, 0xd8ccae, 0.52, 1.03, -0.253, 0, 0, 0.1, { em: 0.2 });
        // Türverkleidungen: Brüstung, Armlehne, Griff, Fensterkurbel, Lautsprecher, Kartenfach, Verriegelungsknopf
        for (const sx of [-1, 1]) { ib.box(0.035, 0.15, 1.65, DC, sx * 0.755, 1.1, 0.42, 0, 0, 0, { tex: 'fab', em: 0.2 }); ib.box(0.05, 0.03, 1.65, K, sx * 0.765, 1.18, 0.42);
          ib.box(0.07, 0.045, 0.44, 0x5a3a22, sx * 0.72, 1.15, 0.5, 0, 0, 0, { tex: 'fab', em: 0.15 }); ib.box(0.02, 0.025, 0.12, CR, sx * 0.735, 1.125, 0.18, 0, 0, 0, { em: 0.35 });
          ib.cyl(0.02, 0.02, 0.012, 10, CR, sx * 0.734, 1.09, 0.78, 0, 0, PI / 2, { em: 0.3 }); ib.box(0.01, 0.07, 0.012, CR, sx * 0.728, 1.065, 0.8, 0.5, 0, 0, { em: 0.3 }); ib.cyl(0.009, 0.009, 0.035, 8, 0x1a1a1a, sx * 0.712, 1.04, 0.82, 0, 0, PI / 2);
          ib.cyl(0.05, 0.05, 0.012, 14, 0x1a1816, sx * 0.735, 1.075, -0.05, 0, 0, PI / 2); for (let k = 0; k < 9; k++) ib.box(0.004, 0.004, 0.004, 0x5a5048, sx * 0.728, 1.075 + Math.sin(k) * 0.03, -0.05 + Math.cos(k) * 0.03);
          ib.box(0.03, 0.06, 0.5, 0x3a2e22, sx * 0.725, 1.06, 0.4, 0, 0, 0, { tex: 'fab' }); ib.cyl(0.006, 0.006, 0.03, 6, 0xd8d0b0, sx * 0.755, 1.2, 0.7, 0, 0, 0, { em: 0.3 }); }
        ib.box(0.2, 0.015, 0.14, 0xd8ccae, -0.72, 1.095, 0.42, 0, 0, 1.3, { em: 0.15 });   // gefaltete Karte im Türfach
        // Kram: Thermoskanne auf dem Beifahrersitz, Karte auf dem Armaturenbrett, Becher in der Konsole, Decke auf der Rückbank
        ib.cyl(0.045, 0.045, 0.28, 10, 0x2a5a3a, 0.3, 1.16, 0.55, 0, 0.3, PI / 2, { em: 0.15 }); ib.cyl(0.046, 0.046, 0.06, 10, 0x9a9a9a, 0.44, 1.16, 0.51, 0, 0.3, PI / 2, { em: 0.2 });
        ib.box(0.5, 0.1, 0.3, 0x8a2a20, 0.28, 1.2, 1.28, 0, 0.1, 0, { tex: 'fab', em: 0.15 }); for (const x of [0.12, 0.44]) ib.box(0.03, 0.105, 0.31, 0xd8b23a, x, 1.2, 1.28 + (x - 0.28) * 0.1, 0, 0.1, 0, { em: 0.2 }); ib.box(0.51, 0.02, 0.31, 0x2a3a5a, 0.28, 1.22, 1.28, 0, 0.1, 0, { em: 0.15 });
        ib.box(0.34, 0.01, 0.22, 0xd8ccae, 0.36, 1.292, -0.5, 0, 0.35, 0.02, { em: 0.2 }); ib.box(0.02, 0.012, 0.22, 0x3a6a9a, 0.3, 1.3, -0.5, 0, 0.35, 0);
        ib.cyl(0.028, 0.024, 0.075, 10, 0xe8e0d0, 0, 1.125, 0.1, 0, 0, 0, { em: 0.25 }); ib.cyl(0.025, 0.025, 0.008, 10, 0x4a2a14, 0, 1.158, 0.1); ib.geo(new THREE.TorusGeometry(0.018, 0.005, 5, 10), 0xe8e0d0, { em: 0.25 }, 0.03, 1.125, 0.1, 0, PI / 2, 0);
        // Innenleuchte, Innenspiegel
        ib.box(0.2, 0.03, 0.12, 0xffe0a8, 0, 1.595, 0.55, 0, 0, 0, { b: true }); ib.box(0.24, 0.02, 0.16, 0x2a2a2a, 0, 1.61, 0.55);
        ib.box(0.24, 0.07, 0.03, 0x2a2a2a, 0, 1.54, -0.5); ib.box(0.22, 0.055, 0.005, 0x8a9aaa, 0, 1.54, -0.483, 0, 0, 0, { em: 0.3 }); ib.box(0.02, 0.06, 0.02, 0x2a2a2a, 0, 1.59, -0.52);
        ib.done(); inner = ib.group; inner.visible = false; b.dyn.add(inner);
        // Duftbaum am Spiegel: pendelt in den Kurven
        { const fb = Builder(); fb.box(0.004, 0.09, 0.004, 0xe8e0d0, 0, -0.045, 0); fb.geo(new THREE.ConeGeometry(0.035, 0.09, 4), 0x2a7a3a, { em: 0.3 }, 0, -0.13, 0); fb.box(0.012, 0.02, 0.01, 0x5a3a22, 0, -0.185, 0); fb.done(); fresh = new THREE.Group(); fresh.position.set(0, 1.5, -0.5); fresh.add(fb.group); inner.add(fresh); } }
      // Lenkrad: dreht sich mit
      { const sb = Builder(); sb.geo(new THREE.TorusGeometry(0.19, 0.019, 8, 28), 0x2a2220, { em: 0.08 }, 0, 0, 0); for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2; sb.box(0.012, 0.012, 0.042, 0x3a2e28, Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0, 0, 0, a); }
        for (const a of [PI / 2 + 0.45, -PI / 2 - 0.45, PI]) sb.box(0.03, 0.15, 0.014, 0x3a3a3a, Math.sin(a) * 0.1, -Math.cos(a) * 0.1, 0.01, 0, 0, a, { em: 0.15 });
        sb.cyl(0.062, 0.066, 0.035, 14, 0x2a2624, 0, 0, 0.012, PI / 2, 0, 0); sb.cyl(0.02, 0.02, 0.006, 10, 0xb8bcc0, 0, 0.0, -0.008, PI / 2, 0, 0, { em: 0.35 }); sb.done();
        const col = new THREE.Group(); col.position.set(-0.35, 1.08, -0.04); col.rotation.x = -0.5; col.scale.setScalar(0.85); steer = sb.group; col.add(steer); b.dyn.add(col);
        const cb2 = Builder(); cb2.cyl(0.04, 0.05, 0.3, 10, 0x2a2624, 0, 0, 0.17, PI / 2, 0, 0); cb2.box(0.1, 0.07, 0.12, 0x2a2624, 0, -0.01, 0.1); cb2.box(0.16, 0.014, 0.014, 0x1a1a1a, -0.11, 0.01, 0.08, 0, 0.2, 0); cb2.box(0.14, 0.014, 0.014, 0x1a1a1a, 0.1, 0.01, 0.08, 0, -0.2, 0); cb2.done(); col.add(cb2.group); }
      // Scheibenwischer
      for (const x of [-0.62, 0.08]) { const wb = Builder(); wb.box(0.55, 0.018, 0.018, 0x1a1a1a, 0.27, 0, 0); wb.box(0.5, 0.03, 0.01, 0x2a2a2a, 0.3, 0, -0.01); wb.done(); const pv = new THREE.Group(); pv.position.set(x, 1.13, -0.71); pv.rotation.x = -0.25; const sp = new THREE.Group(); sp.add(wb.group); pv.add(sp); b.dyn.add(pv); wipers.push(sp); }
      b.box(1.42, 0.5, 0.04, G, 0, 1.35, -0.62, -0.25, 0, 0, { b: true, op: 0.4 }); for (const s of [-1, 1]) { b.box(0.04, 0.44, 1.7, G, s * 0.79, 1.36, 0.45, 0, 0, 0, { b: true, op: 0.4 }); b.box(0.06, 0.06, 0.2, D, s * 0.88, 1.15, -0.4); }
      b.box(1.6, 0.25, 0.1, 0x8a8e90, 0, 0.6, -2.0, 0, 0, 0, { em: 0.3 }); for (const s of [-0.55, 0.55]) b.cyl(0.13, 0.13, 0.05, 10, 0xfff0d0, s, 0.85, -1.97, PI / 2, 0, 0, { b: true });
      if (!PU) { for (const s of [-0.65, 0.65]) b.box(0.2, 0.1, 0.04, 0xff2a1a, s, 0.85, 1.97, 0, 0, 0, { b: true }); b.cyl(0.36, 0.36, 0.2, 10, D, 0, 1.0, 2.05, PI / 2, 0, 0); }
      if (!PU) for (let k = 0; k < 4; k++) b.box(0.08, 0.04, 1.6, D, -0.5 + k * 0.33, 1.74, 0.4);   // Dachträger
      { const SF = 0x6a4a32, SR = 0x8a6644;   // Cordsitze vorne, Rückbank hinten
        for (const x of [-0.35, 0.35]) { b.box(0.5, 0.08, 0.5, SF, x, 1.07, 0.6, 0, 0, 0, { tex: 'fab', em: 0.2 }); b.cyl(0.045, 0.045, 0.5, 10, SF, x, 1.08, 0.35, 0, 0, PI / 2, { em: 0.12 }); for (const s3 of [-1, 1]) b.box(0.07, 0.12, 0.5, SF, x + s3 * 0.22, 1.09, 0.6, 0, 0, s3 * 0.15, { tex: 'fab', em: 0.18 });
          for (let k = 0; k < 6; k++) b.box(0.012, 0.006, 0.46, SR, x - 0.14 + k * 0.056, 1.113, 0.6, 0, 0, 0, { em: 0.15 });
          b.box(0.48, 0.36, 0.11, SF, x, 1.3, 0.9, -0.12, 0, 0, { tex: 'fab', em: 0.2 }); for (const s3 of [-1, 1]) b.box(0.07, 0.34, 0.15, SF, x + s3 * 0.22, 1.3, 0.88, -0.12, 0, 0, { tex: 'fab', em: 0.18 });
          for (let k = 0; k < 6; k++) b.box(0.012, 0.3, 0.006, SR, x - 0.14 + k * 0.056, 1.3, 0.84, -0.12, 0, 0, { em: 0.2 }); b.box(0.26, 0.14, 0.1, SF, x, 1.55, 0.96, -0.12, 0, 0, { tex: 'fab', em: 0.2 }); for (const s3 of [-1, 1]) b.cyl(0.008, 0.008, 0.08, 6, 0xb8bcc0, x + s3 * 0.08, 1.46, 0.94, -0.12, 0, 0, { em: 0.3 }); }
        b.box(1.4, 0.12, 0.45, SF, 0, 1.08, 1.28, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.box(1.4, 0.44, 0.12, SF, 0, 1.36, 1.48, -0.1, 0, 0, { tex: 'fab', em: 0.12 }); for (let k = 0; k < 14; k++) b.box(0.012, 0.38, 0.006, SR, -0.62 + k * 0.096, 1.36, 1.415, -0.1, 0, 0, { em: 0.15 }); }
    } else if (type === 'lorry') { const C = 0x2a4a6a, C2 = 0xd8d4c8, D = 0x1c1e20, G = 0x9ab0c0, CR = 0xb8bcc0;   // Frontlenker-LKW mit Kofferaufbau
      for (const [z, f] of [[-2.75, 1], [2.3, 0], [3.5, 0]]) for (const s2 of [-1, 1]) { const wb = Builder(); wheel(wb, 0, 0, 0, 0.55, 0.42); wb.done(); const piv = new THREE.Group(); piv.position.set(s2 * 1.05, 0.55, z); piv.add(wb.group); b.dyn.add(piv); wheels.push({ spin: wb.group, piv, front: !!f, r: 0.55 }); }
      b.box(1.5, 0.3, 7.6, D, 0, 0.78, 0.5, 0, 0, 0, { tex: 'metal' }); for (const z of [-2.75, 2.3, 3.5]) for (const s2 of [-1, 1]) b.box(0.5, 0.08, 1.3, D, s2 * 1.05, 1.18, z, 0, 0, 0, { tex: 'metal' });
      { const cb = Builder(); cb.box(2.36, 1.75, 2.0, C, 0, 2.27, -2.6, 0, 0, 0, { em: 0.18, tex: 'metal' }); cb.box(2.2, 0.35, 1.7, C, 0, 3.32, -2.45, 0, 0, 0, { em: 0.18, tex: 'metal' }); cb.done(); cab = cb.group; b.dyn.add(cab); }
      b.box(2.4, 0.5, 0.2, C, 0, 1.3, -3.6, 0, 0, 0, { em: 0.18, tex: 'metal' }); for (let k = 0; k < 5; k++) b.box(1.6, 0.04, 0.03, 0x141414, 0, 1.15 + k * 0.08, -3.71);
      b.box(2.44, 0.22, 0.24, 0x8a8e90, 0, 0.92, -3.65, 0, 0, 0, { em: 0.25, tex: 'metal' }); for (const sx of [-0.9, 0.9]) { b.box(0.34, 0.2, 0.04, 0xfff0d0, sx, 1.35, -3.71, 0, 0, 0, { b: true }); b.box(0.12, 0.1, 0.04, 0xffa030, sx * 1.15, 1.35, -3.71, 0, 0, 0, { b: true }); }
      b.box(2.1, 0.08, 0.04, C2, 0, 2.18, -3.61, 0, 0, 0, { em: 0.3 }); b.box(2.0, 0.85, 0.04, G, 0, 2.62, -3.62, 0, 0, 0, { b: true, op: 0.4 });
      for (const sx of [-1, 1]) { b.box(0.04, 0.7, 1.2, G, sx * 1.19, 2.6, -2.75, 0, 0, 0, { b: true, op: 0.4 }); b.beam([sx * 1.18, 2.9, -3.4], [sx * 1.45, 2.8, -3.6], 0.03, D); b.box(0.06, 0.4, 0.22, D, sx * 1.47, 2.6, -3.6, 0, 0, 0, { em: 0.1 }); b.box(0.02, 0.36, 0.18, 0x9aaab8, sx * 1.44, 2.6, -3.6, 0, 0, 0, { em: 0.3 });
        b.box(0.3, 0.06, 0.5, 0x3a3a3a, sx * 1.22, 1.2, -2.2); b.box(0.3, 0.06, 0.5, 0x3a3a3a, sx * 1.22, 1.55, -2.2); b.cyl(0.03, 0.03, 0.7, 6, CR, sx * 1.2, 2.2, -1.62, 0, 0, 0, { em: 0.3 }); }
      for (const sx of [-0.7, -0.25, 0.25, 0.7]) b.cyl(0.07, 0.07, 0.06, 8, 0xffa030, sx, 3.52, -3.2, PI / 2, 0, 0, { b: true });   // Umrissleuchten
      b.cyl(0.08, 0.08, 1.4, 8, CR, 1.05, 2.4, -1.5, 0, 0, 0, { em: 0.3, tex: 'metal' }); b.cyl(0.32, 0.32, 0.9, 10, 0x8a8e90, -1.0, 1.0, -0.9, PI / 2, 0, 0, { em: 0.25, tex: 'metal' });   // Auspuff, Tank
      // Kofferaufbau mit Plane, Rolltor, Rücklichtern
      b.box(2.5, 2.5, 5.4, C2, 0, 2.5, 1.55, 0, 0, 0, { em: 0.16, tex: 'fab' }); for (let k = 0; k < 7; k++) b.box(2.54, 2.5, 0.06, 0xb8b4a8, 0, 2.5, -1.1 + k * 0.88, 0, 0, 0, { em: 0.12 });
      b.box(2.56, 0.1, 5.44, 0x8a8e90, 0, 1.25, 1.55, 0, 0, 0, { em: 0.2 }); b.box(2.56, 0.1, 5.44, 0x8a8e90, 0, 3.77, 1.55, 0, 0, 0, { em: 0.2 });
      for (const sx of [-1, 1]) { b.box(0.02, 0.5, 3.2, C, sx * 1.265, 2.6, 1.55, 0, 0, 0, { em: 0.25 }); b.box(0.02, 0.1, 3.0, 0xc8a020, sx * 1.27, 2.2, 1.55, 0, 0, 0, { em: 0.35 }); }
      b.box(2.3, 2.3, 0.04, 0x9a968c, 0, 2.5, 4.27, 0, 0, 0, { tex: 'metal', em: 0.15 }); for (let k = 0; k < 10; k++) b.box(2.3, 0.02, 0.02, 0x6a665e, 0, 1.45 + k * 0.23, 4.3);
      for (const sx of [-1.05, 1.05]) { b.box(0.2, 0.3, 0.04, 0xff2a1a, sx, 1.1, 4.3, 0, 0, 0, { b: true }); b.box(0.2, 0.1, 0.04, 0xffa030, sx, 1.33, 4.3, 0, 0, 0, { b: true }); }
      for (let k = 0; k < 8; k++) b.box(0.24, 0.12, 0.02, k % 2 ? 0xf0f0f0 : 0xd02a20, -0.84 + k * 0.24, 0.85, 4.28, 0, 0, 0, { em: 0.3 });
      { const ib = Builder(), F = 0x4a4a4e, K = 0x222326, HL = 0x8a8478, WD = 0x6a4426, SC = 0x3a4a6a;   // Fahrerhaus innen
        ib.box(2.24, 0.05, 1.9, HL, 0, 3.12, -2.6, 0, 0, 0, { tex: 'fab', em: 0.3 }); ib.box(2.24, 0.04, 1.9, 0x2a2826, 0, 1.44, -2.6, 0, 0, 0, { tex: 'fab', em: 0.15 });
        ib.box(2.24, 1.7, 0.05, F, 0, 2.28, -1.62, 0, 0, 0, { tex: 'fab', em: 0.2 }); for (const sx of [-1, 1]) { ib.box(0.05, 0.75, 1.9, F, sx * 1.14, 1.85, -2.6, 0, 0, 0, { tex: 'fab', em: 0.2 }); ib.box(0.05, 0.2, 1.9, F, sx * 1.14, 3.0, -2.6, 0, 0, 0, { tex: 'fab', em: 0.2 });
          ib.box(0.06, 0.7, 0.08, F, sx * 1.12, 2.6, -3.55, 0, 0, 0, { tex: 'fab' }); ib.box(0.06, 0.7, 0.1, F, sx * 1.12, 2.6, -2.1, 0, 0, 0, { tex: 'fab' }); ib.box(0.07, 0.05, 0.3, K, sx * 1.1, 2.3, -2.7); ib.box(0.12, 0.06, 0.05, 0xb8bcc0, sx * 1.1, 2.15, -3.1, 0, 0, 0, { em: 0.3 }); }
        // Armaturenbrett, Instrumente, Radio, Funkgerät
        ib.box(2.2, 0.55, 0.42, K, 0, 1.95, -3.35, 0, 0, 0, { tex: 'fab', em: 0.14 }); ib.box(2.2, 0.08, 0.5, 0x2e2e32, 0, 2.24, -3.38, 0, 0, 0, { tex: 'fab', em: 0.16 }); ib.box(0.62, 0.16, 0.14, 0x1a1a1c, -0.55, 2.3, -3.2, -0.3, 0, 0);
        for (const [x, r] of [[-0.72, 0.065], [-0.55, 0.075], [-0.38, 0.065]]) { ib.cyl(r, r, 0.01, 14, 0xe8dcc0, x, 2.18, -3.13, PI / 2 - 0.2, 0, 0, { b: true }); ib.geo(new THREE.TorusGeometry(r, 0.008, 6, 14), 0xb8bcc0, { em: 0.3 }, x, 2.18, -3.125, -0.2, 0, 0); ib.box(0.005, r * 0.85, 0.004, 0xc02a1a, x + r * 0.2, 2.18 + r * 0.2, -3.118, -0.2, 0, -0.9, { b: true }); }
        ib.box(0.34, 0.1, 0.05, 0x1a1a1a, 0.1, 2.0, -3.13); ib.box(0.2, 0.03, 0.01, 0xffa040, 0.08, 2.02, -3.102, 0, 0, 0, { b: true }); ib.box(0.2, 0.08, 0.14, 0x2a2a2a, 0.5, 2.27, -3.18); ib.box(0.06, 0.1, 0.03, 0x1a1a1a, 0.62, 2.24, -3.1);
        ib.box(0.3, 0.2, 0.02, 0xe8e0d0, 0.75, 2.42, -3.56, 0.15, 0, 0.06, { em: 0.35 }); ib.box(0.24, 0.13, 0.01, 0x6a8aa0, 0.75, 2.43, -3.55, 0.15, 0, 0.06, { em: 0.3 });   // Foto an der Scheibe
        ib.cyl(0.05, 0.045, 0.18, 10, 0xa83a26, 0.3, 2.37, -3.3, 0, 0, 0, { em: 0.25 }); ib.cyl(0.03, 0.03, 0.04, 8, 0x2a2a2a, 0.3, 2.48, -3.3);   // Thermoskanne
        // Sitze mit Kopfstützen, Schaltknauf, Liegekoje mit Vorhang
        for (const x of [-0.55, 0.55]) { ib.box(0.56, 0.12, 0.55, SC, x, 1.95, -2.55, 0, 0, 0, { tex: 'fab', em: 0.2 }); ib.box(0.54, 0.7, 0.14, SC, x, 2.38, -2.2, -0.12, 0, 0, { tex: 'fab', em: 0.2 }); ib.box(0.3, 0.16, 0.12, SC, x, 2.82, -2.15, -0.12, 0, 0, { tex: 'fab', em: 0.2 }); ib.box(0.2, 0.42, 0.2, 0x2a2a2a, x, 1.67, -2.55); }
        ib.cyl(0.01, 0.012, 0.36, 6, 0x3a3a3a, -0.05, 1.8, -2.9, -0.3, 0, 0); ib.sph(0.035, 0x1a1a1a, -0.05, 1.99, -2.96, 1, 1, 1);
        ib.box(2.1, 0.12, 0.5, 0x5a4a3a, 0, 2.62, -1.88, 0, 0, 0, { tex: 'fab', em: 0.2 }); ib.box(0.5, 0.1, 0.4, 0xe8e0d0, -0.7, 2.73, -1.88, 0, 0, 0, { tex: 'fab', em: 0.3 }); ib.box(1.2, 0.08, 0.45, 0x8a3a2a, 0.3, 2.72, -1.9, 0, 0, 0, { tex: 'fab', em: 0.2 });
        for (let k = 0; k < 6; k++) ib.box(0.3, 0.45, 0.02, k % 2 ? 0x6a4a3a : 0x5a3a2a, -0.9 + k * 0.36, 2.98, -2.05, 0, 0.3 * (k % 2 ? 1 : -1), 0, { tex: 'fab', em: 0.2 });   // Vorhang vor der Koje
        ib.box(2.1, 0.05, 0.05, WD, 0, 2.08, -3.13, 0, 0, 0, { em: 0.2 }); ib.box(0.5, 0.03, 0.04, 0xb8bcc0, 0, 3.09, -2.7, 0, 0, 0, { em: 0.35 }); ib.box(0.2, 0.04, 0.12, 0xfff0d0, 0, 3.09, -2.3, 0, 0, 0, { b: true });
        ib.done(); inner = ib.group; inner.visible = false; b.dyn.add(inner); }
      { const sb = Builder(); sb.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 28), 0x1a1a1c, { em: 0.1 }, 0, 0, 0); for (const a of [0, PI * 2 / 3, PI * 4 / 3]) sb.box(0.03, 0.2, 0.014, 0x3a3a3a, Math.sin(a) * 0.12, -Math.cos(a) * 0.12, 0.01, 0, 0, a, { em: 0.15 }); sb.cyl(0.07, 0.07, 0.04, 12, 0x2a2a2c, 0, 0, 0.012, PI / 2, 0, 0); sb.done();
        const col = new THREE.Group(); col.position.set(-0.55, 2.2, -3.0); col.rotation.x = -1.05; steer = sb.group; col.add(steer); b.dyn.add(col); }
      for (const x of [-0.95, 0.1]) { const wb = Builder(); wb.box(0.85, 0.02, 0.02, 0x1a1a1a, 0.42, 0, 0); wb.done(); const pv = new THREE.Group(); pv.position.set(x, 2.22, -3.65); const sp = new THREE.Group(); sp.add(wb.group); pv.add(sp); b.dyn.add(pv); wipers.push(sp); }
    } else if (type === 'tank') { const O = 0x56603e, O2 = 0x474f32, W2 = 0xb8bcb0, D = 0x1c1e1a, M = 0x3a3e34;   // alter Kampfpanzer aus einem Depot, Wintertarnung abgeblättert
      for (const s2 of [-1, 1]) { const X = s2 * 1.45;
        for (let k = 0; k < 6; k++) { const z = -2.2 + k * 0.88, wb = Builder(); wb.cyl(0.36, 0.36, 0.5, 12, M, 0, 0, 0, 0, 0, PI / 2, { tex: 'metal' }); wb.cyl(0.2, 0.2, 0.52, 8, 0x5a5e54, 0, 0, 0, 0, 0, PI / 2, { em: 0.15 }); for (let q = 0; q < 6; q++) wb.box(0.53, 0.05, 0.05, D, 0, Math.cos(q) * 0.13, Math.sin(q) * 0.13, q, 0, 0); wb.done(); const piv = new THREE.Group(); piv.position.set(X, 0.42, z); piv.add(wb.group); b.dyn.add(piv); wheels.push({ spin: wb.group, piv, front: false, r: 0.36 }); }
        b.box(0.62, 0.08, 5.6, D, X, 0.04, 0, 0, 0, 0, { tex: 'metal' }); b.box(0.62, 0.08, 5.0, D, X, 0.84, 0, 0, 0, 0, { tex: 'metal' });
        for (let k = 0; k < 34; k++) b.box(0.64, 0.05, 0.08, 0x2a2c26, X, 0.1, -2.75 + k * 0.166);
        for (const z of [-2.85, 2.85]) b.cyl(0.4, 0.4, 0.58, 12, D, X, 0.48, z, 0, 0, PI / 2, { tex: 'metal' });
        b.box(0.7, 0.06, 6.0, O2, X, 0.98, 0, 0, 0, 0, { tex: 'metal', em: 0.12 }); for (let k = 0; k < 5; k++) b.box(0.72, 0.36, 0.04, O2, X, 0.8, -2.2 + k * 1.1, 0, 0, 0, { em: 0.1 }); }
      b.box(2.3, 0.9, 6.2, O, 0, 1.0, 0, 0, 0, 0, { tex: 'metal', em: 0.14 }); b.box(2.3, 0.5, 1.2, O, 0, 0.95, -3.2, 0.55, 0, 0, { tex: 'metal', em: 0.14 }); b.box(2.9, 0.12, 6.2, O, 0, 1.47, 0, 0, 0, 0, { tex: 'metal', em: 0.14 });
      for (const [x, z, w, d] of [[-0.6, -1.8, 0.9, 0.7], [0.7, 1.2, 1.0, 1.2], [-0.5, 2.3, 1.2, 0.6], [0.9, -2.5, 0.6, 0.5]]) b.box(w, 0.02, d, W2, x, 1.54, z, 0, 0, 0, { tex: 'fab', em: 0.2 });   // Reste der Wintertarnung
      for (let k = 0; k < 5; k++) b.box(2.0, 0.04, 0.12, 0x2a2c26, 0, 1.55, 2.2 + k * 0.22); b.box(1.6, 0.4, 0.3, M, 0, 1.2, 3.15, 0, 0, 0, { tex: 'metal' });   // Motorgitter
      b.box(0.5, 0.08, 0.5, O2, -0.75, 1.55, -2.4); b.box(0.3, 0.06, 0.1, 0x9ab0c0, -0.75, 1.6, -2.66, 0, 0, 0, { b: true, op: 0.6 });   // Fahrerluke
      for (const sx of [-1.05, 1.05]) { b.box(0.22, 0.16, 0.06, 0xfff0d0, sx, 1.3, -3.62, 0, 0, 0, { b: true }); b.box(0.28, 0.24, 0.1, D, sx, 1.3, -3.58); }
      b.box(0.5, 0.5, 0.6, 0x5a4a32, 1.0, 1.78, 2.5, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.cyl(0.2, 0.2, 0.8, 8, 0x4a5a3a, -1.0, 1.75, 2.6, 0, 0, PI / 2, { tex: 'fab', em: 0.15 }); for (const z of [1.9, 2.3]) b.box(0.3, 0.42, 0.18, 0x5a6240, -1.15, 1.75, z, 0, 0, 0, { tex: 'metal', em: 0.15 });
      // Turm: dreht sich mit dem Blick, Rohr hebt und senkt sich
      { const T = new THREE.Group(); T.position.set(0, 1.53, 0.3); const tb = Builder();
        tb.cyl(1.25, 1.4, 0.75, 10, O, 0, 0.38, 0, 0, 0, 0, { tex: 'metal', em: 0.14 }); tb.box(1.6, 0.5, 1.3, O, 0, 0.45, 1.3, 0, 0, 0, { tex: 'metal', em: 0.14 }); tb.box(1.4, 0.04, 1.0, W2, 0.2, 0.77, 0.3, 0, 0.3, 0, { tex: 'fab', em: 0.2 });
        tb.box(1.3, 0.6, 0.45, M, 0, 0.38, -1.25, 0, 0, 0, { tex: 'metal' }); tb.cyl(0.42, 0.42, 0.14, 12, M, 0.45, 0.82, 0.25, 0, 0, 0, { tex: 'metal' }); tb.box(0.6, 0.06, 0.56, O2, 0.45, 1.1, 0.62, -1.2, 0, 0, { tex: 'metal' });   // Kommandantenluke, offen
        tb.cyl(0.05, 0.05, 0.6, 6, D, -0.55, 1.05, 0.55, 0, 0, 0); tb.box(0.24, 0.2, 0.34, M, -0.55, 0.88, -0.1); tb.cyl(0.03, 0.03, 0.9, 6, D, -0.5, 1.2, 0.95, 0.2, 0, 0);   // Antenne, Optik
        for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) tb.cyl(0.07, 0.07, 0.26, 8, 0x3a3e34, sx * 0.9, 0.55 + k * 0.1, -0.85, 0.8, 0, 0); tb.box(0.9, 0.34, 0.5, 0x5a4a32, 0, 0.5, 1.95, 0, 0, 0, { tex: 'fab', em: 0.15 });
        tb.done(); T.add(tb.group);
        const Gp = new THREE.Group(); Gp.position.set(0, 0.42, -1.35); const gb = Builder(); gb.cyl(0.11, 0.13, 4.4, 10, M, 0, 0, -2.2, PI / 2, 0, 0, { tex: 'metal', em: 0.1 }); gb.cyl(0.18, 0.18, 0.5, 10, O2, 0, 0, -2.4, PI / 2, 0, 0, { tex: 'metal', em: 0.1 }); gb.cyl(0.15, 0.13, 0.4, 10, D, 0, 0, -4.35, PI / 2, 0, 0, { tex: 'metal' }); gb.cyl(0.08, 0.08, 0.02, 8, 0x0a0a0a, 0, 0, -4.56, PI / 2, 0, 0); gb.done(); Gp.add(gb.group); T.add(Gp);
        const fl = Models.glowSprite(0xffb060, 3.5); fl.position.set(0, 0, -4.9); fl.visible = false; Gp.add(fl);
        b.dyn.add(T); b._tank = { T, Gp, fl }; }
    } else { const C = 0xc8a020, D = 0x1e2022, G = 0x9ab0c0;   // Räum-LKW, drei Achsen
      for (const z of [-1.9, 1.3, 2.7]) for (const s of [-1, 1]) wheel(b, s * 1.1, 0.55, z, 0.55, 0.45);
      b.box(1.9, 0.35, 6.6, D, 0, 0.85, 0.4, 0, 0, 0, { tex: 'metal' });
      { const cb = Builder(); cb.box(2.3, 1.4, 1.9, C, 0, 1.75, -1.75, 0, 0, 0, { em: 0.18, tex: 'metal' }); cb.done(); cab = cb.group; b.dyn.add(cab); }
      b.box(2.3, 0.6, 0.9, C, 0, 1.3, -3.0, 0, 0, 0, { em: 0.18, tex: 'metal' }); b.snow(2.36, 0.16, 1.98, 0xe8eef3, 0, 2.52, -1.75);
      { const ib = Builder(), F = 0x8a7020, K = 0x1c1e1f;
        ib.box(2.3, 0.05, 1.9, 0x4a4a46, 0, 2.43, -1.75, 0, 0, 0, { tex: 'fab' }); ib.box(2.3, 0.6, 0.05, F, 0, 1.35, -2.68, 0, 0, 0, { tex: 'metal' });
        for (const sx of [-1, 1]) { ib.box(0.08, 0.8, 0.1, F, sx * 1.1, 2.0, -2.66); ib.box(0.08, 0.8, 0.12, F, sx * 1.1, 2.0, -0.86); ib.box(0.05, 0.62, 1.9, F, sx * 1.13, 1.35, -1.75, 0, 0, 0, { tex: 'metal' }); ib.box(0.05, 0.12, 1.9, F, sx * 1.13, 2.36, -1.75); }
        ib.box(2.3, 1.4, 0.05, F, 0, 1.75, -0.82, 0, 0, 0, { tex: 'metal' }); ib.box(1.2, 0.4, 0.04, G, 0, 2.05, -0.86, 0, 0, 0, { b: true, op: 0.35 });
        ib.box(2.1, 0.26, 0.4, K, 0, 1.6, -2.45, 0, 0, 0, { tex: 'metal' }); ib.box(2.1, 0.05, 0.44, 0x2a2c2d, 0, 1.74, -2.46);
        for (let k = 0; k < 4; k++) ib.cyl(0.04, 0.04, 0.02, 10, 0xd8d0b0, 0.1 + k * 0.12, 1.66, -2.24, PI / 2, 0, 0, { b: true });
        ib.box(0.5, 0.12, 0.5, 0x2a2a2a, 0.5, 1.55, -1.5); ib.box(0.5, 0.6, 0.1, 0x2a2a2a, 0.5, 1.9, -1.15);
        ib.done(); inner = ib.group; inner.visible = false; b.dyn.add(inner); }
      b.box(2.0, 0.75, 0.04, G, 0, 2.0, -2.71, -0.08, 0, 0, { b: true, op: 0.4 }); for (const s of [-1, 1]) b.box(0.04, 0.6, 1.0, G, s * 1.16, 2.0, -1.8, 0, 0, 0, { b: true, op: 0.4 });
      b.box(2.4, 1.2, 4.0, 0x6a6e72, 0, 1.65, 1.35, 0, 0, 0, { em: 0.12, tex: 'metal' }); for (let k = 0; k < 6; k++) b.box(2.42, 0.06, 0.06, 0x4a4e52, 0, 1.2 + k * 0.2, 1.35);
      b.snow(2.2, 0.55, 3.6, 0xf0f4f8, 0, 2.45, 1.35, 0, 0, 0, { em: 0.3 });   // Ladung Streusand mit Schnee
      for (const s of [-0.8, 0.8]) b.box(0.3, 0.2, 0.05, 0xfff0d0, s, 1.35, -3.46, 0, 0, 0, { b: true }); b.box(1.6, 0.16, 0.2, D, 0, 2.62, -2.2); for (const s of [-0.5, 0, 0.5]) b.box(0.2, 0.12, 0.06, 0xfff0d0, s, 2.62, -2.32, 0, 0, 0, { b: true });
      b.box(0.5, 0.12, 0.5, 0x2a2a2a, -0.5, 1.55, -1.5); b.box(0.5, 0.6, 0.1, 0x2a2a2a, -0.5, 1.9, -1.15); b.cyl(0.22, 0.22, 0.04, 12, D, -0.5, 1.62, -2.1, -1.2, 0, 0);
      bc = beacon(b, -0.7, 2.75, -1.75).concat(beacon(b, 0.7, 2.75, -1.75));
      bl = new THREE.Group(); { const bb = Builder(); for (let k = 0; k < 7; k++) { const a = -0.6 + k * 0.2; bb.box(4.2, 0.22, 0.1, 0xe8602a, 0, 0.2 + k * 0.19, -Math.cos(a) * 0.4 + 0.4, a, 0, 0, { tex: 'metal', em: 0.15 }); }
        for (let k = 0; k < 6; k++) bb.box(0.4, 0.2, 0.05, k % 2 ? 0xf0f0f0 : 0xd02a20, -1.8 + k * 0.72, 1.3, 0.05, 0, 0, 0, { em: 0.3 }); for (const s of [-1, 1]) { const cx = s * (2.1 + 1.4 * Math.cos(0.4)), cz = 1.4 * Math.sin(0.4) + 0.3; bb.box(2.8, 1.1, 0.12, 0xe8602a, cx, 0.6, cz, 0, -s * 0.4, 0, { tex: 'metal' }); }
        bb.done(); bl.add(bb.group); } bl.position.set(0, 0, -3.9); b.dyn.add(bl); for (const s of [-0.6, 0.6]) b.beam([s, 0.9, -3.4], [s * 1.6, 0.7, -3.8], 0.14, D);
    }
    b.done(); const g = b.group; g.userData.blade = bl; g.userData.beacon = bc; g.userData.cab = cab; g.userData.inner = inner; g.userData.wheels = wheels; g.userData.steer = steer; g.userData.fresh = fresh; g.userData.wipers = wipers; if (b._tank) { g.userData.turret = b._tank.T; g.userData.barrel = b._tank.Gp; g.userData.flash = b._tank.fl; } return g;
  }
  function snowcat() {
    const b = Builder(), O = 0xd4602a, D = 0x1e2022, W = 0xe8e4dc;
    // Ketten mit Stollen
    for (const s of [-1, 1]) { b.box(0.7, 0.75, 4.4, D, s * 1.15, 0.42, 0, 0, 0, 0, { tex: 'metal' }); for (let k = 0; k < 17; k++) b.box(0.74, 0.06, 0.1, 0x3a3c3e, s * 1.15, 0.82, -2.1 + k * 0.26); for (const z of [-1.9, -0.95, 0, 0.95, 1.9]) b.cyl(0.32, 0.32, 0.72, 10, 0x4a4c4e, s * 1.15, 0.42, z, 0, 0, PI / 2); }
    // Wanne, Motorhaube, Kabine
    b.box(1.7, 0.6, 4.2, O, 0, 0.95, 0, 0, 0, 0, { tex: 'metal' }); b.box(1.9, 0.08, 4.3, D, 0, 1.25, 0);
    b.box(1.7, 0.7, 1.6, O, 0, 1.6, -1.25, 0, 0, 0, { tex: 'metal' }); for (let k = 0; k < 5; k++) b.box(0.08, 0.04, 1.2, D, -0.5 + k * 0.25, 1.96, -1.25);
    // Kabine hohl: Brüstung, Pfosten, Dach – innen sitzt man wirklich drin
    b.box(1.8, 0.08, 1.9, D, 0, 1.33, 0.5); b.box(1.8, 0.45, 0.08, O, 0, 1.55, -0.45, 0, 0, 0, { tex: 'metal' }); b.box(1.8, 0.45, 0.08, O, 0, 1.55, 1.45, 0, 0, 0, { tex: 'metal' });
    for (const s of [-1, 1]) b.box(0.08, 0.45, 1.9, O, s * 0.9, 1.55, 0.5, 0, 0, 0, { tex: 'metal' });
    b.box(1.84, 0.12, 1.98, O, 0, 2.55, 0.5, 0, 0, 0, { tex: 'metal' }); b.box(1.86, 0.1, 2.0, W, 0, 2.66, 0.5); b.box(1.6, 0.02, 1.7, 0x2a2a2a, 0, 2.48, 0.5);
    b.box(1.6, 0.85, 0.04, 0x9ab0c0, 0, 2.05, -0.46, -0.12, 0, 0, { b: true, op: 0.35 }); for (const s of [-1, 1]) b.box(0.04, 0.7, 1.4, 0x9ab0c0, s * 0.91, 2.1, 0.55, 0, 0, 0, { b: true, op: 0.35 }); b.box(1.5, 0.6, 0.04, 0x9ab0c0, 0, 2.1, 1.46, 0, 0, 0, { b: true, op: 0.35 });
    for (const s of [-1, 1]) { b.box(0.08, 1.2, 0.08, D, s * 0.9, 2.0, -0.45); b.box(0.08, 1.2, 0.08, D, s * 0.9, 2.0, 1.45); }
    b.box(1.2, 0.16, 0.2, 0x2a2a2a, 0, 2.75, 0.0); for (const s of [-0.4, 0, 0.4]) b.box(0.18, 0.12, 0.08, 0xfff0d0, s, 2.75, -0.1, 0, 0, 0, { b: true });
    b.cyl(0.07, 0.07, 1.0, 8, 0x3a3a3a, 0.65, 2.3, -1.6); b.cyl(0.09, 0.07, 0.12, 8, 0x1a1a1a, 0.65, 2.85, -1.6);
    for (const s of [-0.6, 0.6]) b.box(0.26, 0.18, 0.06, 0xfff0d0, s, 1.55, -2.06, 0, 0, 0, { b: true });
    // Innen: Sitz, Lenkhebel, Instrumente
    b.box(0.6, 0.12, 0.55, 0x2a2a2a, -0.25, 1.62, 0.8); b.box(0.6, 0.7, 0.12, 0x2a2a2a, -0.25, 1.95, 1.1); for (const s of [-0.45, -0.05]) b.box(0.05, 0.5, 0.05, 0x1a1a1a, s, 1.75, 0.2, -0.3, 0, 0); b.box(1.2, 0.3, 0.3, 0x2a2a2a, 0, 1.75, -0.25); b.box(0.15, 0.08, 0.01, 0x6aff8a, -0.2, 1.85, -0.41, 0, 0, 0, { b: true });
    // Räumschild mit Hydraulik
    const blade = new THREE.Group();
    { const bb = Builder(); for (let k = 0; k < 7; k++) { const a = -0.6 + k * 0.2; bb.box(3.6, 0.2, 0.1, 0xd9b02a, 0, 0.18 + k * 0.17, -Math.cos(a) * 0.35 + 0.35 - k * 0.0, a, 0, 0, { tex: 'metal' }); } bb.box(3.6, 0.1, 0.18, 0x2a2a2a, 0, 0.05, -0.05); bb.box(0.12, 1.25, 0.12, 0x2a2a2a, -1.8, 0.65, 0.1); bb.box(0.12, 1.25, 0.12, 0x2a2a2a, 1.8, 0.65, 0.1); for (let k = 0; k < 9; k++) bb.box(0.18, 0.18, 0.04, k % 2 ? 0x1a1a1a : 0xd9b02a, -1.6 + k * 0.4, 1.32, 0.18);
      for (const s of [-1, 1]) { const a = -s * 0.4, cx = s * (1.8 + 1.5 * Math.cos(0.4)), cz = 1.5 * Math.sin(0.4) + 0.3; bb.box(3.0, 1.0, 0.12, 0xd9b02a, cx, 0.55, cz, 0, a, 0, { tex: 'metal' }); bb.box(3.0, 0.1, 0.2, 0x2a2a2a, cx, 0.05, cz, 0, a, 0); bb.box(0.14, 0.14, 0.14, 0xff3a2a, s * 4.55, 1.12, 1.15, 0, 0, 0, { b: true }); bb.beam([s * 1.8, 0.9, 0.3], [cx, 0.9, cz + 0.4], 0.1, 0x2a2a2a); }
      bb.done(); blade.add(bb.group); }
    blade.position.set(0, 0, -2.85); b.dyn.add(blade);
    for (const s of [-0.6, 0.6]) { b.beam([s, 0.8, -1.9], [s * 1.6, 0.6, -2.7], 0.12, 0x2a2a2a); b.beam([s, 1.4, -1.9], [s * 1.2, 1.0, -2.6], 0.08, 0x8a8a8a); }
    // Rundumleuchte
    const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a20 })); bcn.position.set(0.6, 2.82, 1.2); b.dyn.add(bcn); const bg = Models.glowSprite(0xff8a20, 3); bg.position.copy(bcn.position); b.dyn.add(bg);
    b.done(); const g = b.group; g.userData.blade = blade; g.userData.beacon = [bcn, bg];
    return g;
  }

  /* ---------- Ausstattung des Flugfelds (in Pisten-Koordinaten der Flughafengruppe) ---------- */
  function dressAirport(ap, L, Wd, size, hg, halls) {
    halls = halls || (hg ? [hg] : []);
    const nearDoor = (x, m) => halls.some((h) => Math.abs(x - h.x) < h.S.w / 2 + (m || 0));
    const b = Builder(), rnd = rngOf(ap.x * 3 + ap.z * 7), side = Wd / 2, big = size === 'large', strip = size === 'strip';
    // Schneewälle entlang der Piste (geräumt), mit Lücken an den Rollwegen
    for (const s of [-1, 1]) for (let x = -L / 2 + 6; x < L / 2 - 6; x += 7 + rnd() * 5) { if (s > 0 && (hg && Math.abs(x - hg.x) < 30 || nearDoor(x, 12))) continue; P.snowpile(b, x, s * (side + 5 + rnd() * 2), 6 + rnd() * 6, 2.2 + rnd() * 1.5, 0.5 + rnd() * 0.6); }
    // Rollhalt- und Richtungsschilder
    for (const x of [-L * 0.42, L * 0.2]) { b.box(2.2, 1.0, 0.2, 0x1a1a1a, x + 14, 0.9, side + 11); sign(b, 'A ←', x + 14, 0.9, side + 10.88, PI, 2.0, 'warn'); for (const dx of [-0.9, 0.9]) b.box(0.1, 0.5, 0.1, 0x3a3a3a, x + 14 + dx, 0.25, side + 11); }
    if (hg) {
      const hz = hg.z, hx = hg.x, d = hg.S.d, w = hg.S.w;
      // Vorplatz vor jedem Tor, mit Mittellinie bis zur Piste und Lampenmasten
      for (const h of halls) { const dz = h.z - h.S.d / 2, lead = dz - Wd / 2;
        b.box(h.S.doorW + 6, 0.05, 16, 0x2e3239, h.x, 0.2, dz - 8, 0, 0, 0, {});
        // Asphalt bis zum Vorfeld, damit man nicht über Schnee rollt
        if (!strip && size !== 'small' && !ap.own) { const tw0 = side + (big ? 75 : 58), apZ = tw0 + (big ? 120 : 80), apD = big ? 170 : 110, apW = big ? L * 0.5 : L * 0.42, apL = -L * 0.08 - apW / 2, apR = -L * 0.08 + apW / 2, apEnd = apZ + apD / 2;
          if (dz - 16 > apEnd - 2) { const l = dz - 16 - (apEnd - 2); b.box(h.S.doorW + 14, 0.05, l + 0.5, 0x2e3239, h.x, 0.195, apEnd - 2 + l / 2, 0, 0, 0, {}); }
          const x0 = h.x - h.S.doorW / 2 - 7, x1 = h.x + h.S.doorW / 2 + 7, z0 = tw0 + 8, z1 = dz - 15.5;   // Halle steht neben dem Vorfeld: Fläche bis zum Rollweg und ans Vorfeld
          if (x0 < apL) { const xa = x0, xb = Math.min(x1, apL) + 1; b.box(xb - xa, 0.05, z1 - z0, 0x2e3239, (xa + xb) / 2, 0.19, (z0 + z1) / 2, 0, 0, 0, {}); if (x1 < apL) b.box(apL - x1 + 1, 0.05, z1 - (apZ - apD / 2), 0x2e3239, (x1 + apL) / 2, 0.19, (z1 + apZ - apD / 2) / 2, 0, 0, 0, {}); }
          if (x1 > apR) { const xa = Math.max(x0, apR) - 1, xb = x1; b.box(xb - xa, 0.05, z1 - z0, 0x2e3239, (xa + xb) / 2, 0.19, (z0 + z1) / 2, 0, 0, 0, {}); if (x0 > apR) b.box(x0 - apR + 1, 0.05, z1 - (apZ - apD / 2), 0x2e3239, (x0 + apR) / 2, 0.19, (z1 + apZ - apD / 2) / 2, 0, 0, 0, {}); } }
        for (let k = 0; k < Math.floor((strip || size === 'small' || ap.own ? lead : dz - side - (big ? 75 : 58)) / 5); k++) b.box(0.3, 0.02, 3, 0xd8b23a, h.x, 0.24, dz - 3 - k * 5, 0, 0, 0, { em: 0.2 });
        if (h !== hg) for (const k of [-1, 1]) P.lightPost(b, h.x + k * (h.S.w / 2 + 4), dz - 6, Math.min(12, 6 + h.S.w * 0.06)); }
      // Fahrzeuge, Fässer und Kisten neben der Halle
      const vx = hx + w / 2 + hg.S.doorW / 2 + 5;
      if (!ap.own) truck(b, vx + 2, hz - d / 2 + 4, 0.15 + rnd() * 0.3, strip ? 'cargo' : 'fuel');
      if (!strip) truck(b, hx - w / 2 - hg.S.doorW / 2 - 7, hz - d / 2 + 6, -0.2 - rnd() * 0.3, 'plow');
      if (big || size === 'medium') { baggage(b, vx + 9, hz - d / 2 - 2, 0.4, 3); truck(b, vx + 16, hz + 6, -0.1, 'deice'); }
      for (let k = 0; k < 6; k++) P.drum(b, hx - w / 2 - 3 - (k % 3) * 0.7, hz + d / 2 - 2 - Math.floor(k / 3) * 0.7, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k % 3]);
      P.pallet(b, hx - w / 2 - 4, hz + 2, 0.3); P.pallet(b, hx - w / 2 - 5.6, hz + 3.5, -0.2); P.crate(b, hx - w / 2 - 3.2, hz + 5.2, 1.1, 0x7a6a52);
      // Lampenmasten, Bank, Telefonzelle, Briefkasten, Windfahne
      for (const k of [-1, 1]) P.lightPost(b, hx + k * (w / 2 + 4), hz - d / 2 - 6, 7);
      b.at(hx - w / 2 - 8, 0, hz - d / 2 - 6, 0.2, () => { b.box(2.0, 0.08, 0.45, 0x7a5a3a, 0, 0.46, 0, 0, 0, 0, {}); b.box(2.0, 0.4, 0.06, 0x7a5a3a, 0, 0.8, 0.2); for (const x of [-0.85, 0.85]) b.box(0.08, 0.46, 0.4, 0x2a2a2a, x, 0.23, 0); b.snow(2.0, 0.04, 0.4, 0xeef3f8, 0, 0.52, 0); b.solid(-1.0, 1.0, -0.25, 0.25); });
      if (ap.own) homeYard(b, hx, hz, w, d, hg.S.doorW, L, Wd, rnd, halls);
      else b.at(hx + w / 2 + 3, 0, hz + d / 2 - 3, 0, () => { b.box(1.1, 2.4, 1.1, 0xa02a20, 0, 1.2, 0, 0, 0, 0, { tex: 'metal' }); b.box(0.9, 1.4, 0.04, 0xffe0a8, 0, 1.4, -0.56, 0, 0, 0, { b: true }); b.snow(1.2, 0.12, 1.2, 0xeef3f8, 0, 2.46, 0); b.glow(0xffd8a0, 3, 0, 1.6, -0.9); b.solid(-0.6, 0.6, -0.6, 0.6); });
      // Zaun um den Vorplatz mit Tor (nicht auf der eigenen Piste: dort wächst die Anlage)
      if (!ap.own && ap.id !== '0,0') { const fz = hz + d / 2 + 12, fx0 = hx - w / 2 - 24, fx1 = hx + w / 2 + 30;
      for (let x = fx0; x <= fx1; x += 3) { b.box(0.1, 1.9, 0.1, 0x5a6068, x, 0.95, fz); if (x + 3 <= fx1) { b.box(3, 0.06, 0.05, 0x6a7078, x + 1.5, 1.85, fz); b.box(3, 1.6, 0.01, 0x8a9098, x + 1.5, 1.0, fz, 0, 0, 0, { b: true, op: 0.22 }); } }
      b.solid(fx0, fx1, fz - 0.1, fz + 0.1); }
    }
    if (!strip) for (let k = 0; k < 4; k++) P.lightPost(b, -L * 0.3 + k * L * 0.2, side + 30, 8);
    if (!ap.own) airportMore(b, ap, L, Wd, size, hg, halls, rnd);
    if (ap.id === '0,0' && hg) { b.ao = true; stillhaven(b, ap, L, Wd, hg, halls, rnd); }
    b.done(); return b;
  }
  // Mehr Leben auf fremden Flughäfen: Pistenfeuer, Anflugbefeuerung, PAPI, Tankstelle, Café, Antennen, eingeschneite Autos, Kram an jeder Halle
  function airportMore(b, ap, L, Wd, size, hg, halls, rnd) {
    const side = Wd / 2, big = size === 'large', strip = size === 'strip', near = (x, z, m) => halls.some((h) => Math.abs(x - h.x) < h.S.w / 2 + m && Math.abs(z - h.z) < h.S.d / 2 + m);
    // Pistenrandfeuer: kleine Kappen auf Stelzen, weiß; die letzten 300 m gelb; Schwellen grün und rot
    const step = strip ? 40 : 30;
    for (const sz of [-1, 1]) for (let x = -L / 2 + 6; x <= L / 2 - 6; x += step) {
      const z = sz * (side + 1.6), end = Math.abs(x) > L / 2 - 300; b.box(0.08, 0.4, 0.08, 0x2a2a2a, x, 0.2, z); b.box(0.22, 0.14, 0.22, end ? 0xffd070 : 0xfff4dc, x, 0.46, z, 0, 0, 0, { b: true }); }
    for (const sx of [-1, 1]) for (let k = -side; k <= side; k += 3) { const x = sx * (L / 2 + 1.2); b.box(0.28, 0.12, 0.28, sx < 0 ? 0x4aff6a : 0xff3a2a, x, 0.32, k, 0, 0, 0, { b: true }); }
    // Anflugbefeuerung: Querbalken mit Lampen auf Masten vor beiden Enden
    if (!strip) for (const sx of [-1, 1]) for (let k = 1; k <= (big ? 8 : 5); k++) { const x = sx * (L / 2 + k * 30), h = 1 + k * 0.4, wv = k === 3 ? 18 : 6;
      b.box(0.2, h, 0.2, 0x3a3e42, x, h / 2, 0); b.box(0.2, 0.2, wv, 0x3a3e42, x, h, 0); for (let q = -wv / 2 + 0.5; q <= wv / 2 - 0.4; q += 1.2) b.box(0.3, 0.22, 0.3, 0xfff0c8, x, h + 0.2, q, 0, 0, 0, { b: true }); }
    // PAPI neben dem Aufsetzpunkt: vier Kästen, zwei rot, zwei weiß
    for (const sx of [-1, 1]) { const x = sx * (L / 2 - 120); for (let k = 0; k < 4; k++) { const z = -(side + 12 + k * 3); b.box(1.2, 0.7, 0.9, 0x3a3e42, x, 0.45, z); b.box(0.5, 0.3, 0.05, k < 2 ? 0xff3a2a : 0xfff4dc, x - sx * 0.62, 0.55, z, 0, PI / 2, 0, { b: true }); } }
    // Gleitwegantenne und Landekurssender
    if (!strip) { const x = -L / 2 + 300; b.box(0.5, 14, 0.5, 0xc84a2a, x, 7, -side - 60); for (let k = 0; k < 3; k++) b.box(2.2, 0.5, 0.2, 0xd8d8d0, x, 5 + k * 4, -side - 59.7); b.box(3, 2.4, 3, 0xd8d0c0, x + 4, 1.2, -side - 60, 0, 0, 0, { tex: 'metal' }); b.solid(x - 0.5, x + 5.6, -side - 61.6, -side - 58.4);
      for (let k = 0; k < 12; k++) { const z = -side * 0.9 + k * side * 0.16; b.box(0.15, 2.2, 0.15, 0xc8c8c0, L / 2 + 220, 1.1, z); b.box(0.15, 0.15, 1.6, 0xc8c8c0, L / 2 + 220, 2.2, z); } }
    // an jeder Halle: Fässer, Kisten, Leiter, Feuerlöscher, Bank, Laterne; an den großen ein Schlepper und ein Gepäckwagen
    for (const h of halls) { const dz = h.z - h.S.d / 2, hx = h.x, w = h.S.w;
      for (let k = 0; k < 4; k++) P.drum(b, hx + w / 2 + 1.4 + (k % 2) * 0.7, dz + 3 + Math.floor(k / 2) * 0.7, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k % 3]);
      P.crate(b, hx + w / 2 + 1.6, dz + 6, 1.0, 0x7a6a52); P.crate(b, hx + w / 2 + 1.6, dz + 6, 0.7, 0x8a6a42, 0.8);
      b.box(0.12, 1.9, 0.12, 0x3a3e42, hx + w / 2 + 0.4, 0.95, dz - 0.28); b.box(0.5, 0.06, 0.3, 0x3a3e42, hx + w / 2 + 0.4, 1.92, dz - 0.4); b.box(0.2, 0.06, 0.18, 0x3a3e42, hx + w / 2 + 0.4, 0.82, dz - 0.36); P.extinguisher(b, hx + w / 2 + 0.4, 1.1, dz - 0.42); b.solid(hx + w / 2 + 0.25, hx + w / 2 + 0.55, dz - 0.55, dz - 0.2);
      P.snowpile(b, hx - w / 2 - 2, dz + 2, 3 + rnd() * 2, 2.5, 0.8 + rnd() * 0.4);
      if (h !== hg && !strip) { P.tug(b, hx - w / 2 + 3, dz - 10, 0.4); P.chocks(b, hx + 2, dz - 4); P.cones(b, hx - h.S.doorW / 2 + 1.5, dz - 2.5, 3); }
      if (h.S.big) { baggage(b, hx + w / 2 + 10, dz - 14, 0.2, 3); truck(b, hx - w / 2 - 9, dz - 8, -0.3, 'fuel'); sign(b, 'HEAVY', hx, h.S.hW * 0.9, dz - 0.18, PI, 6, 'yard'); } }
    // Tankstelle für Flugzeuge: Tank auf Stelzen, Zapfsäule, Schild, Dach, Licht
    if (!strip) { const fx = hg.x + hg.S.w / 2 + 34, fz = hg.z - hg.S.d / 2 - 22;
      if (!near(fx, fz, 6)) { b.geo(new THREE.CylinderGeometry(2.2, 2.2, 9, 12), 0xd8d8d0, { tex: 'metal' }, fx + 5, 3.4, fz, 0, 0, PI / 2); for (const q of [-3, 3]) for (const r of [-1.4, 1.4]) b.box(0.25, 1.4, 0.25, 0x3a3e42, fx + 5 + q, 0.7, fz + r);
        b.snow(9.4, 0.1, 4.6, 0xe8edf2, fx + 5, 5.65, fz); b.box(0.8, 1.6, 0.6, 0xc8382a, fx, 0.8, fz - 3, 0, 0, 0, { tex: 'metal' }); b.box(0.5, 0.35, 0.02, 0xfff0c8, fx, 1.25, fz - 3.31, 0, 0, 0, { b: true });
        b.box(6, 0.2, 4, 0x3a3e42, fx, 3.6, fz - 3); for (const q of [-2.8, 2.8]) b.box(0.2, 3.6, 0.2, 0x3a3e42, fx + q, 1.8, fz - 4.8); b.box(5.8, 0.06, 3.8, 0xfff0c8, fx, 3.48, fz - 3, 0, 0, 0, { b: true }); b.glow(0xffe0a8, 10, fx, 3, fz - 3);
        sign(b, 'AVGAS · JET A-1', fx, 4.2, fz - 5.02, PI, 4, 'yard'); b.solid(fx - 0.5, fx + 10, fz - 3.4, fz + 2.4); } }
    // Café / Aufenthaltsraum für die Crews: Holzhütte mit warmen Fenstern, Kamin, Bank, Schild
    if (!strip && ap.id !== '0,0') { const cx = hg.x + hg.S.w / 2 + 22, cz = hg.z + hg.S.d / 2 - 4;
      if (!near(cx, cz, 4)) b.at(cx, 0, cz, PI, () => { b.box(9, 3.4, 6, 0x6a4a34, 0, 1.7, 0, 0, 0, 0, { tex: 'fab' }); b.box(9.8, 0.4, 7, 0xe8edf2, 0, 3.6, 0, 0.0, 0, 0); b.geo(new THREE.CylinderGeometry(0.01, 5.6, 1.8, 4, 1), 0x4a3426, { tex: 'fab' }, 0, 4.6, 0, 0, PI / 4, 0, 1.15, 1, 0.8);
        for (const q of [-2.6, 0.2, 2.6]) b.box(1.5, 1.0, 0.05, 0xffc878, q, 1.9, -3.03, 0, 0, 0, { b: true }); b.box(1.0, 2.1, 0.06, 0x3a2416, -0.8 + 2.6, 1.05, -3.03); b.glow(0xffc070, 8, 0, 2, -4);
        b.box(0.6, 2.5, 0.6, 0x5a5a5a, 3.2, 5, 1.6); sign(b, 'CREW CAFE · OPEN', 0, 3.0, -3.08, PI, 3.4, 'wood');
        b.box(2.0, 0.08, 0.45, 0x7a5a3a, -2.0, 0.46, -3.8); b.box(2.0, 0.4, 0.06, 0x7a5a3a, -2.0, 0.8, -3.58); b.solid(-4.6, 4.6, -3.1, 3.1); }); }
    // eingeschneite Autos der Leute, die hier arbeiten
    if (!strip && ap.id !== '0,0') { const n = big ? 10 : size === 'medium' ? 6 : 4, px = hg.x - hg.S.w / 2 - 30, pz = hg.z + hg.S.d / 2 - 6;
      for (let k = 0; k < n; k++) { const x = px + (k % 5) * 3.4, z = pz - Math.floor(k / 5) * 6; if (near(x, z, 3)) continue;
        b.at(x, 0, z, PI / 2 + (rnd() - 0.5) * 0.1, () => { const c = [0x3a4a5a, 0x7a3a2a, 0x8a8a80, 0x2a2e32, 0x4a5a3a][k % 5]; b.box(1.8, 0.8, 4.2, c, 0, 0.7, 0, 0, 0, 0, { tex: 'metal' }); b.box(1.6, 0.6, 2.2, c, 0, 1.35, 0.2);
          b.box(1.62, 0.45, 0.04, 0x6a7a8a, 0, 1.35, -0.92, -0.3, 0, 0, { em: 0.12 }); b.snow(1.9, 0.18, 2.4, 0xeef3f8, 0, 1.75, 0.2); b.snow(1.9, 0.12, 1.2, 0xeef3f8, 0, 1.16, -1.6);
          for (const q of [-1.4, 1.4]) for (const r of [-0.9, 0.9]) b.cyl(0.34, 0.34, 0.24, 10, 0x1a1a1a, r, 0.34, q, 0, 0, PI / 2); b.solid(-1, 1, -2.2, 2.2); }); } }
    // Feuerwache an großen Flughäfen
    if (big) { const fx = hg.x + hg.S.w / 2 + 70, fz = hg.z + hg.S.d / 2 + 18;
      if (!near(fx, fz, 8)) b.at(fx, 0, fz, PI, () => { b.box(16, 6, 12, 0x8a3a2a, 0, 3, 0, 0, 0, 0, { tex: 'metal' }); b.box(16.6, 0.4, 12.6, 0xe8edf2, 0, 6.2, 0); for (const q of [-4, 0, 4]) { b.box(3.4, 4.2, 0.08, 0xd8d0c0, q, 2.1, -6.05, 0, 0, 0, { tex: 'metal' }); b.box(3.0, 0.5, 0.05, 0xffe0a8, q, 3.6, -6.1, 0, 0, 0, { b: true }); }
        sign(b, 'FIRE · RESCUE', 0, 5.2, -6.12, PI, 6, 'red'); b.glow(0xff4a2a, 6, 7.6, 5.6, -6.4); b.box(0.3, 0.3, 0.3, 0xff3a2a, 7.6, 5.6, -6.2, 0, 0, 0, { b: true }); b.solid(-8.2, 8.2, -6.2, 6.2); }); }
  }

  // eingeschneites Auto (Front −z), Farbe nach k
  // vier weiche Schneeflecken in einer Textur: ausgefranster Rand, etwas Körnung, nach außen durchsichtig
  let _spt = null;
  function snowPatchTex() { if (_spt) return _spt; const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 2; const g = cv.getContext('2d'); let sd = 7; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let t = 0; t < 4; t++) { const ox = (t % 2) * S, oy = (t >> 1) * S; for (let k = 0; k < 46; k++) { const cx = ox + S / 2 + (rr() - 0.5) * S * 0.62, cy = oy + S / 2 + (rr() - 0.5) * S * 0.38, rad = S * (0.05 + rr() * 0.16);
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, 'rgba(246,249,252,0.7)'); gr.addColorStop(0.55, 'rgba(240,245,250,0.45)'); gr.addColorStop(1, 'rgba(240,245,250,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill(); }
      for (let k = 0; k < 260; k++) { g.fillStyle = 'rgba(255,255,255,' + (0.1 + rr() * 0.25) + ')'; g.fillRect(ox + S * 0.15 + rr() * S * 0.7, oy + S * 0.3 + rr() * S * 0.4, 1 + rr() * 2, 1 + rr() * 2); } }
    _spt = new THREE.CanvasTexture(cv); return _spt; }
  function snowCar(b, x, z, ry, k, snow) {
    b.at(x, 0, z, ry, () => { const c = [0x3a4a5a, 0x7a3a2a, 0x8a8a80, 0x2a2e32, 0x4a5a3a, 0x6a5a3a][k % 6]; b.box(1.8, 0.8, 4.2, c, 0, 0.7, 0, 0, 0, 0, { tex: 'metal' }); b.box(1.6, 0.6, 2.2, c, 0, 1.35, 0.2);
      b.box(1.62, 0.45, 0.04, 0x6a7a8a, 0, 1.35, -0.92, -0.3, 0, 0, { em: 0.12 }); for (const q of [-0.6, 0.6]) b.box(0.3, 0.14, 0.04, 0xd8d0b8, q, 0.85, -2.11, 0, 0, 0, { em: 0.2 });
      if (snow !== false) { b.snow(1.9, 0.18, 2.4, 0xeef3f8, 0, 1.75, 0.2); b.snow(1.9, 0.12, 1.2, 0xeef3f8, 0, 1.16, -1.6); b.snow(1.9, 0.1, 0.9, 0xeef3f8, 0, 1.12, 1.75); }
      for (const q of [-1.4, 1.4]) for (const r of [-0.9, 0.9]) b.cyl(0.34, 0.34, 0.24, 10, 0x1a1a1a, r, 0.34, q, 0, 0, PI / 2); b.solid(-1, 1, -2.2, 2.2); });
  }
  // Textzeile beliebiger Breite (Abflugtafel, Aushänge)
  function tline(b, text, x, y, z, ry, w, h, fg, bg) { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), textMat(text, fg || '#f0c850', bg || '#16181a', 'Courier New, monospace', Math.round(64 * w / h), 64)); me.position.set(x, y, z); me.rotation.y = ry || 0; return b.add(me); }
  // Pflanze im Topf
  function plant(b, x, z, s) { s = s || 1; b.cyl(0.26 * s, 0.2 * s, 0.5 * s, 8, 0x8a4a2a, x, 0.35 * s, z, 0, 0, 0, { em: 0.15 }); b.cyl(0.24 * s, 0.24 * s, 0.03, 8, 0x3a2a1e, x, 0.6 * s, z);
    for (let k = 0; k < 9; k++) b.box(0.07 * s, 0.9 * s, 0.2 * s, k % 3 ? 0x3a6a3a : 0x4a7a3a, x + Math.sin(k * 1.9) * 0.12 * s, 1.0 * s, z + Math.cos(k * 1.9) * 0.12 * s, Math.sin(k * 2.3) * 0.45, k * 0.7, Math.cos(k * 1.7) * 0.3, { em: 0.18 }); b.solid(x - 0.27 * s, x + 0.27 * s, z - 0.27 * s, z + 0.27 * s); }
  // Stillhaven-Terminal: kleine Halle, warm, ein bisschen abgewohnt
  // Anbau hinter dem Terminal: Damen, Herren, Vorraum zum Vorfeld; Türen zum Öffnen und Schließen
  const TERM = { doors: [] };
  function swingDoor(b, x0, w, D, col, glass, sgn, lab) {   // Angel bei x0, Blatt nach +x (sgn 1) oder -x (sgn -1), schwingt in den Anbau
    const out = new THREE.Group(), inn = new THREE.Group(), q = Builder(); out.position.set(x0, 0, D);
    q.box(w - 0.04, 2.36, 0.06, col, sgn * w / 2, 1.2, 0, 0, 0, 0, { tex: 'metal' }); if (glass) q.box(w * 0.55, 1.1, 0.07, 0xc8dce8, sgn * w / 2, 1.6, 0, 0, 0, 0, { b: true, op: 0.4 });
    q.box(0.14, 0.04, 0.1, 0xc8c0b0, sgn * (w - 0.14), 1.1, 0); q.box(w - 0.1, 0.12, 0.07, 0x3a3e42, sgn * w / 2, 0.08, 0); q.done(); inn.add(q.group); out.add(inn); b.add(out);
    const dr = { inn, k: 0, open: false, sgn }; TERM.doors.push(dr); const a = Math.min(x0, x0 + sgn * w), c = Math.max(x0, x0 + sgn * w);
    b.solid(a, c, D - 0.1, D + 0.1); b.solids[b.solids.length - 1].dr = dr; for (const z of [D - 0.8, D + 0.8]) b.spot({ id: 'termDoor', di: TERM.doors.length - 1, x: (a + c) / 2, z, label: 'open the door' + (lab ? ' (' + lab + ')' : '') }); }
  function annex(b, W, D, H, T, TR, IN, OP, DH) {
    const Z0 = D + T / 2, Z1 = D + 5.2, X0 = 6.0, X1 = 19.6, AH = 3.4, WL = 0x6a7078, TI = 0xdfe4e6, TI2 = 0x9ab8c8;
    b.box(X1 - X0 + 0.8, 0.4, Z1 - Z0 + 0.6, 0x5a5650, (X0 + X1) / 2, -0.1, (Z0 + Z1) / 2 + 0.15, 0, 0, 0, { tex: 'metal' }); b.floor(X0 + 0.2, X1 - 0.2, Z0, Z1 - 0.2, 0.12);
    b.box(X1 - X0, AH, T, WL, (X0 + X1) / 2, AH / 2, Z1, 0, 0, 0, { tex: 'metal' }); b.solid(X0, X1, Z1 - T, Z1 + T);
    for (const x of [X0, X1]) { b.box(T, AH, Z1 - Z0, WL, x, AH / 2, (Z0 + Z1) / 2, 0, 0, 0, { tex: 'metal' }); b.solid(x - T, x + T, Z0, Z1); }
    b.box(X1 - X0 + 0.5, 0.25, Z1 - Z0 + 0.5, 0x3a3e42, (X0 + X1) / 2, AH + 0.1, (Z0 + Z1) / 2); b.box(X1 - X0 + 0.6, 0.35, Z1 - Z0 + 0.6, 0xf2f5f8, (X0 + X1) / 2, AH + 0.4, (Z0 + Z1) / 2);
    b.box(X1 - X0 - 0.4, 0.08, Z1 - Z0 - 0.2, 0xd8d0c0, (X0 + X1) / 2, AH - 0.08, (Z0 + Z1) / 2, 0, 0, 0, { tex: 'fab', em: 0.12 });
    // Trennwände
    for (const x of [12.3, 16.3]) { b.box(0.15, AH, Z1 - Z0, IN, x, AH / 2, (Z0 + Z1) / 2, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.solid(x - 0.1, x + 0.1, Z0, Z1); }
    // Türen: Doppeltür zum Vorraum, je eine Tür für Damen und Herren
    swingDoor(b, OP[0][0], 1.2, D, 0x4a5a6a, true, 1, 'to the field'); swingDoor(b, OP[0][1], 1.2, D, 0x4a5a6a, true, -1, 'to the field');
    swingDoor(b, OP[1][0], 1.2, D, 0x6a7078, false, 1); swingDoor(b, OP[2][0], 1.2, D, 0x6a7078, false, 1);
    // Damen und Herren: Fliesen, Kabine, Waschbecken mit Spiegel, Handtrockner, Fenster, Lampe
    for (const [xa, xb, lab] of [[12.4, 16.2, 'L'], [16.4, 19.45, 'G']]) { const cx = (xa + xb) / 2;
      b.box(xb - xa, 0.02, Z1 - Z0 - 0.3, TI2, cx, 0.13, (Z0 + Z1) / 2, 0, 0, 0, { tex: 'metal', em: 0.1 }); for (let y = 0.2; y < 1.6; y += 0.3) b.box(xb - xa - 0.05, 0.02, 0.01, 0xb8c0c4, cx, y, Z1 - T / 2 - 0.02);
      b.box(xb - xa - 0.05, 1.5, 0.03, TI, cx, 0.9, Z1 - T / 2 - 0.03, 0, 0, 0, { tex: 'metal', em: 0.2 });
      // Kabine hinten
      const kx = xb - 1.2; b.box(0.06, 2.0, 1.7, 0x8a9aa8, kx - 0.6, 1.1, Z1 - 1.0); b.box(1.2, 2.0, 0.06, 0x8a9aa8, kx, 1.1, Z1 - 1.85, 0, 0, 0, { em: 0.1 }); b.box(0.05, 0.05, 0.12, 0xc8c0b0, kx + 0.4, 1.1, Z1 - 1.9);
      b.box(0.4, 0.4, 0.55, 0xf2f2ee, kx, 0.35, Z1 - 0.55, 0, 0, 0, { em: 0.2 }); b.box(0.44, 0.06, 0.6, 0xf2f2ee, kx, 0.58, Z1 - 0.6); b.box(0.45, 0.5, 0.18, 0xf2f2ee, kx, 0.85, Z1 - 0.3, 0, 0, 0, { em: 0.2 }); b.cyl(0.06, 0.06, 0.12, 8, 0xf4f0e8, kx + 0.45, 0.8, Z1 - 0.3, PI / 2, 0, 0);
      b.solid(kx - 0.65, xb, Z1 - 1.9, Z1); if (lab === 'G') { b.box(0.35, 0.55, 0.25, 0xf2f2ee, xa + 0.5, 0.95, Z1 - 0.3, 0, 0, 0, { em: 0.2 }); }
      // Waschbecken an der Trennwand
      const sxw = lab === 'L' ? xa + 0.1 : xa + 0.1; b.box(0.5, 0.15, 0.7, 0xf2f2ee, sxw + 0.25, 0.85, Z0 + 1.4, 0, 0, 0, { em: 0.2 }); b.box(0.35, 0.08, 0.5, 0xa8b0b4, sxw + 0.27, 0.93, Z0 + 1.4); b.cyl(0.02, 0.02, 0.22, 6, 0xc8c8c8, sxw + 0.1, 1.02, Z0 + 1.4); b.box(0.14, 0.02, 0.02, 0xc8c8c8, sxw + 0.17, 1.13, Z0 + 1.4);
      b.box(0.04, 0.7, 0.6, 0xc8d8e0, sxw + 0.02, 1.55, Z0 + 1.4, 0, 0, 0, { b: true, op: 0.85 }); b.box(0.05, 0.78, 0.68, TR, sxw, 1.55, Z0 + 1.4); b.box(0.18, 0.28, 0.14, 0xe8e8e4, sxw + 0.1, 1.3, Z0 + 2.3, 0, 0, 0, { em: 0.2 });
      b.box(0.3, 0.45, 0.14, 0xd8d8d4, sxw + 0.12, 1.3, Z0 + 0.6, 0, 0, 0, { em: 0.15 }); b.solid(sxw, sxw + 0.55, Z0 + 1.0, Z0 + 1.8);
      b.cyl(0.18, 0.15, 0.4, 10, 0x5a6a5a, xb - 0.35, 0.32, Z0 + 0.5); b.box(0.5, 0.04, 0.5, 0xfff2d8, cx, AH - 0.14, (Z0 + Z1) / 2, 0, 0, 0, { b: true });
      b.box(0.05, 0.6, 1.0, 0xc8dce8, xb + 0.05, 2.4, (Z0 + Z1) / 2 - 0.4, 0, 0, 0, { b: true, op: 0.6 }); }
    // Vorraum zum Vorfeld: Schalter mit Waage, Bank, Stiefel, Garderobe, Wetterkarte, Außentür AIRSIDE
    { const FX = (X0 + 12.3) / 2; b.box(12.2 - X0 - 0.1, 0.02, Z1 - Z0 - 0.3, 0x4a4238, FX, 0.13, (Z0 + Z1) / 2, 0, 0, 0, { tex: 'fab' });
      b.box(1.8, 1.05, 0.6, 0x6a5a48, 11.0, 0.62, Z0 + 2.2, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.box(1.9, 0.05, 0.7, 0x3a3e42, 11.0, 1.16, Z0 + 2.2); b.box(0.6, 0.12, 0.6, 0x8a8a84, 11.9, 0.2, Z0 + 3.2, 0, 0, 0, { tex: 'metal' }); b.box(0.3, 0.2, 0.05, 0x1a1a1a, 11.9, 1.0, Z0 + 3.55); b.box(0.2, 0.08, 0.02, 0x7aff9a, 11.9, 1.0, Z0 + 3.52, 0, 0, 0, { b: true });
      b.solid(10.1, 11.9, Z0 + 1.9, Z0 + 2.5); b.box(0.35, 0.28, 0.24, 0x3a4a3a, 10.6, 1.32, Z0 + 2.2); sign(b, 'CREW & PASSENGERS · PLEASE SHOW BOARDING CARD', FX, 2.75, Z0 + 0.12, 0, 4, 'dark');
      b.box(2.6, 0.08, 0.45, 0x7a5a3a, 7.6, 0.46, Z1 - 0.5); b.box(2.6, 0.45, 0.06, 0x7a5a3a, 7.6, 0.8, Z1 - 0.28); for (const x of [6.5, 8.7]) b.box(0.08, 0.46, 0.4, 0x2a2a2a, x, 0.23, Z1 - 0.5); b.solid(6.3, 8.9, Z1 - 0.75, Z1 - 0.2);
      for (let k = 0; k < 3; k++) { b.box(0.14, 0.24, 0.3, [0x3a2a1a, 0x5a3a2a, 0x2a2a30][k], 6.8 + k * 0.5, 0.25, Z1 - 1.0); b.box(0.14, 0.08, 0.15, [0x3a2a1a, 0x5a3a2a, 0x2a2a30][k], 6.8 + k * 0.5, 0.17, Z1 - 1.2); }
      b.box(0.06, 0.06, 1.8, 0x3a2a1a, X0 + 0.2, 1.75, Z0 + 1.6); for (let k = 0; k < 4; k++) { b.box(0.1, 0.05, 0.05, 0xc8a040, X0 + 0.27, 1.72, Z0 + 0.9 + k * 0.45); if (k % 2 === 0) b.box(0.14, 0.9, 0.42, [0x7a3a2a, 0x2a4a6a][k / 2], X0 + 0.33, 1.3, Z0 + 0.9 + k * 0.45, 0, 0, 0, { tex: 'fab' }); }
      b.box(0.04, 1.0, 1.4, 0xe8e4d8, X0 + 0.18, 1.8, Z1 - 1.9, 0, 0, 0, { em: 0.25 }); b.box(0.045, 0.2, 1.4, 0x2f4a5a, X0 + 0.19, 2.2, Z1 - 1.9); for (let k = 0; k < 4; k++) b.sph(0.06, [0x5a9ad8, 0xe8e8e8, 0x5a9ad8, 0xd8a040][k], X0 + 0.2, 1.7, Z1 - 2.4 + k * 0.33);
      b.box(2.0, 2.5, 0.08, 0x2f4a5a, 9.0, 1.3, Z1 - T / 2 - 0.05, 0, 0, 0, { tex: 'metal' }); b.box(1.4, 1.0, 0.03, 0xc8dce8, 9.0, 1.8, Z1 - T / 2 - 0.1, 0, 0, 0, { b: true, op: 0.5 }); b.box(0.12, 0.04, 0.1, 0xc8c0b0, 8.2, 1.15, Z1 - T / 2 - 0.12);
      sign(b, 'AIRSIDE', 9.0, 2.75, Z1 - T / 2 - 0.12, PI, 1.4, 'green'); b.box(0.5, 0.04, 0.5, 0xfff2d8, FX, AH - 0.14, (Z0 + Z1) / 2, 0, 0, 0, { b: true });
      b.box(0.05, 0.7, 1.4, 0xc8dce8, X0 - 0.05, 2.3, Z0 + 2.4, 0, 0, 0, { b: true, op: 0.6 }); }
  }
  function terminal(b, rnd) {
    TERM.doors.length = 0;
    b.at(-204, 0, 325, PI / 2, () => { const W = 19, D = 7.5, H = 5.2, T = 0.3, WL = 0x6a7078, IN = 0xd8d0c0, TR = 0x3a3e42, FL = 0x9a9488;
      // Sockel, Boden (Terrazzo mit Fliesenfugen), Decke
      b.box(2 * W + 0.8, 0.4, 2 * D + 0.8, 0x5a5650, 0, -0.1, 0, 0, 0, 0, { tex: 'metal' }); b.box(2 * W - 0.4, 0.04, 2 * D - 0.4, FL, 0, 0.1, 0, 0, 0, 0, { tex: 'metal', em: 0.15 }); b.floor(-W + 0.2, W - 0.2, -D - 0.4, D - 0.2, 0.12);
      for (let x = -W + 1.5; x < W; x += 1.5) b.box(0.03, 0.045, 2 * D - 0.5, 0x7a746a, x, 0.11, 0); for (let z = -D + 1.5; z < D; z += 1.5) b.box(2 * W - 0.5, 0.045, 0.03, 0x7a746a, 0, 0.11, z);
      // Windrose im Boden, Mitte der Halle
      b.cyl(2.2, 2.2, 0.05, 24, 0x2f4a5a, 0, 0.12, -1, 0, 0, 0, { em: 0.15 }); b.cyl(1.9, 1.9, 0.055, 24, 0xc8bca0, 0, 0.125, -1, 0, 0, 0, { em: 0.15 });
      for (let k = 0; k < 8; k++) b.box(k % 2 ? 0.16 : 0.26, 0.06, k % 2 ? 2.4 : 3.6, k % 2 ? 0x6a5a3a : 0x9a2a22, 0, 0.13, -1, 0, k * PI / 4, 0, { em: 0.2 });
      b.box(2 * W - 0.4, 0.2, 2 * D - 0.4, 0xb8b0a0, 0, H - 0.1, 0, 0, 0, 0, { tex: 'fab', em: 0.1 });
      for (let x = -W + 2; x < W - 1; x += 3.2) for (const z of [-3.6, 0.6, 4.4]) { b.box(1.6, 0.04, 0.6, 0xfff2d8, x, H - 0.22, z, 0, 0, 0, { b: true }); b.box(1.75, 0.06, 0.75, 0x8a8478, x, H - 0.2, z); }
      // Außenwände: Seiten und Rückwand geschlossen, Fassade mit Lisenen und Sockelband; innen hell verputzt
      for (const sx of [-1, 1]) { b.box(T, H, 2 * D, WL, sx * W, H / 2, 0, 0, 0, 0, { tex: 'metal' }); b.box(0.04, H - 0.4, 2 * D - 0.6, IN, sx * (W - T / 2 - 0.03), H / 2, 0, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.solid(sx * W - T, sx * W + T, -D, D); }
      // Rückwand mit drei echten Türöffnungen: Vorfeld (Doppeltür), Damen, Herren
      const OP = [[7.4, 9.8], [14.6, 15.8], [16.8, 18.0]], DH = 2.45;
      { let x = -W; for (const [a, c] of OP.concat([[W, W]])) { if (a > x) { b.box(a - x, H, T, WL, (x + a) / 2, H / 2, D, 0, 0, 0, { tex: 'metal' }); b.box(a - x - (x === -W ? 0.3 : 0), H - 0.4, 0.04, IN, (x + a) / 2 + (x === -W ? 0.15 : 0), H / 2, D - T / 2 - 0.03, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.solid(x, a, D - T, D + T); }
          if (c > a) { b.box(c - a, H - DH, T, WL, (a + c) / 2, DH + (H - DH) / 2, D, 0, 0, 0, { tex: 'metal' }); b.box(c - a, H - DH - 0.2, 0.04, IN, (a + c) / 2, DH + (H - DH) / 2, D - T / 2 - 0.03, 0, 0, 0, { tex: 'fab', em: 0.12 });
            for (const q of [a, c]) b.box(0.1, DH, T + 0.1, TR, q, DH / 2, D); b.box(c - a + 0.2, 0.1, T + 0.1, TR, (a + c) / 2, DH, D); b.box(c - a, 0.03, T, 0x5a5a58, (a + c) / 2, 0.13, D, 0, 0, 0, { tex: 'metal' }); }
          x = c; } }
      for (const [x0, x1] of [[-W, 7.4], [9.8, 14.6], [15.8, 16.8], [18.0, W]]) { b.box(x1 - x0, 1.0, 0.05, 0x5a4a3a, (x0 + x1) / 2, 0.6, D - T / 2 - 0.06, 0, 0, 0, { tex: 'fab', em: 0.12 }); }   // Holzpaneel unten
      for (const sx of [-1, 1]) b.box(0.05, 1.0, 2 * D - 0.6, 0x5a4a3a, sx * (W - T / 2 - 0.06), 0.6, 0, 0, 0, 0, { tex: 'fab', em: 0.12 });
      for (let x = -W; x <= W; x += 4.75) b.box(0.4, H + 0.1, 0.4, 0x5a6068, x, H / 2, D + 0.15, 0, 0, 0, { tex: 'metal' });
      for (const sx of [-1, 1]) for (let z = -D; z <= D; z += 3.75) b.box(0.4, H + 0.1, 0.4, 0x5a6068, sx * (W + 0.15), H / 2, z, 0, 0, 0, { tex: 'metal' });
      // Seitenfenster: warm, mit Rahmen und Fensterbank
      for (const sx of [-1, 1]) for (const z of [-5.625, -1.875, 1.875, 5.625]) { b.box(0.05, 1.2, 2.2, 0xffd49a, sx * (W + 0.18), 3.55, z, 0, 0, 0, { b: true, op: 0.85 }); b.box(0.04, 1.2, 2.2, 0xc8d4dc, sx * (W - T / 2 - 0.07), 3.55, z, 0, 0, 0, { b: true, op: 0.55 });
        for (const q of [W + 0.2, W - T / 2 - 0.08]) { b.box(0.12, 0.1, 2.4, TR, sx * q, 2.9, z); b.box(0.12, 0.1, 2.4, TR, sx * q, 4.2, z); b.box(0.12, 1.3, 0.08, TR, sx * q, 3.55, z); } b.snow(0.3, 0.1, 2.5, 0xeef3f8, sx * (W + 0.35), 2.82, z); }
      // Glasfront: Pfosten, Riegel, Scheiben; Mitte offen mit aufgeschobenen Schiebetüren
      for (let k = -4; k <= 4; k++) { const x = k * 3.8; if (k !== 0) { b.box(3.6, 3.2, 0.05, 0xffe0b0, x, 2.0, -D - 0.03, 0, 0, 0, { b: true, op: 0.45 }); b.box(3.6, 0.1, 0.12, TR, x, 1.2, -D); b.box(3.6, 0.5, 0.2, 0x4a4e52, x, 0.35, -D, 0, 0, 0, { tex: 'metal' }); }
        b.box(0.18, 3.8, 0.22, TR, x + 1.9, 1.9, -D); }
      b.box(2 * W, 0.2, 0.24, TR, 0, 3.7, -D); b.box(2 * W, H - 3.8, T, WL, 0, 3.8 + (H - 3.8) / 2, -D, 0, 0, 0, { tex: 'metal' });
      b.solid(-W, -1.9, -D - 0.15, -D + 0.15); b.solid(1.9, W, -D - 0.15, -D + 0.15);
      { const out = new THREE.Group(), pn = []; out.position.set(0, 0, -D); for (const sx of [-1, 1]) { const q = Builder(); q.box(1.85, 3.3, 0.04, 0xc8dce8, 0, 1.85, 0, 0, 0, 0, { b: true, op: 0.3 }); for (const xx of [-0.9, 0.9]) q.box(0.08, 3.4, 0.08, TR, xx, 1.85, 0); for (const yy of [0.2, 3.5]) q.box(1.85, 0.1, 0.08, TR, 0, yy, 0); q.box(0.06, 0.8, 0.1, 0xb8bcc0, -sx * 0.75, 1.3, 0);
          q.done(); const h = new THREE.Group(); h.add(q.group); h.position.x = sx * 0.95; h.userData.x0 = sx * 0.95; h.userData.x1 = sx * 2.75; out.add(h); pn.push(h); }
        b.add(out); const dr = { pn, k: 0, open: false, kind: 'slide' }; TERM.doors.push(dr); b.solid(-1.9, 1.9, -D - 0.12, -D + 0.12); b.solids[b.solids.length - 1].dr = dr;
        for (const z of [-D - 0.9, -D + 0.9]) b.spot({ id: 'termDoor', di: TERM.doors.length - 1, x: 0, z, label: 'open the door' }); }
      for (const sx of [-1, 1]) { b.box(1.8, 2.9, 0.06, 0xc8e0f0, sx * 2.8, 1.6, -D + 0.12, 0, 0, 0, { b: true, op: 0.3 }); b.box(1.9, 0.1, 0.1, TR, sx * 2.8, 3.05, -D + 0.12); b.box(0.08, 2.9, 0.1, TR, sx * 1.9, 1.6, -D + 0.12); }
      b.box(3.6, 0.3, 0.3, 0x2a2e32, 0, 3.35, -D + 0.1); b.box(0.5, 0.08, 0.1, 0x3aaa5a, 1.4, 3.35, -D - 0.06, 0, 0, 0, { b: true });   // Türantrieb mit grüner Leuchte
      b.box(3.6, 0.03, 2.2, 0x3a2e28, 0, 0.12, -D + 1.2, 0, 0, 0, { tex: 'fab' });   // Fußmatte
      // Dach: Attika, Schneedecke mit Wächte, Eiszapfen, Aufbau mit Lüftung und Antenne
      b.box(2 * W + 1, 0.5, 2 * D + 1, 0x4a4e52, 0, H + 0.25, 0, 0, 0, 0, { tex: 'metal' }); b.box(2 * W + 0.8, 0.35, 2 * D + 0.8, 0xeef3f8, 0, H + 0.62, 0);
      b.box(2 * W + 1.2, 0.2, 0.5, 0xf2f5f8, 0, H + 0.55, -D - 0.55, 0.25, 0, 0);
      for (let x = -W; x < W; x += 0.55 + rnd() * 0.5) { const l = 0.2 + rnd() * 0.6; b.cyl(0.05, 0.005, l, 4, 0xdfeaf2, x, H - l / 2, -D - 0.52, 0, 0, 0, { em: 0.3 }); }
      b.box(W, 2.4, D * 1.2, 0x5a6068, 4, H + 1.9, 0, 0, 0, 0, { tex: 'metal' }); b.box(W + 0.6, 0.35, D * 1.2 + 0.6, 0xeef3f8, 4, H + 3.25, 0);
      for (let k = 0; k < 5; k++) b.box(1.4, 0.45, 0.05, 0xffd49a, -3 + k * 3.2, H + 1.2, -D * 0.6 - 0.03, 0, 0, 0, { b: true, op: 0.8 });
      for (const x of [-12, -8]) { b.box(1.6, 0.9, 1.2, 0x8a8e90, x, H + 1.0, 4, 0, 0, 0, { tex: 'metal' }); b.cyl(0.45, 0.45, 0.06, 10, 0x2a2e32, x, H + 1.48, 4); b.snow(1.7, 0.15, 1.3, 0xeef3f8, x, H + 1.56, 4); }
      b.cyl(0.05, 0.05, 6, 5, 0x3a3e42, 10, H + 6.2, 3); for (let k = 0; k < 3; k++) b.box(1.4 - k * 0.35, 0.05, 0.05, 0x3a3e42, 10, H + 7 + k * 0.9, 3); b.sph(0.12, 0xff3020, 10, H + 9.25, 3, 1, 1, 1, { b: true }); b.glow(0xff4030, 2.5, 10, H + 9.25, 3);
      // Vordach mit Lichterkette, Untersicht leuchtet
      b.box(12, 0.25, 4.5, TR, 0, 3.9, -D - 2.2); b.snow(12.2, 0.2, 4.7, 0xeef3f8, 0, 4.12, -D - 2.2); for (const x of [-5.6, 5.6]) b.box(0.2, 3.8, 0.2, TR, x, 1.9, -D - 4.2);
      b.box(11.8, 0.05, 4.3, 0xfff0c8, 0, 3.76, -D - 2.2, 0, 0, 0, { b: true }); for (const x of [-3, 3]) b.glow(0xffe0a8, 9, x, 3.4, -D - 2.2);
      for (let k = 0; k < 16; k++) { const t = k / 15, x = -5.8 + t * 11.6, y = 3.7 - Math.sin(t * PI * 4) * 0.15; b.sph(0.06, [0xffd08a, 0xff9a7a, 0xa8d8ff, 0xb8f0a0][k % 4], x, y, -D - 4.45, 1, 1, 1, { b: true }); }
      for (let k = 0; k < 24; k++) { const x = -6 + k * 0.5 + rnd() * 0.2, l = 0.15 + rnd() * 0.45; b.cyl(0.04, 0.004, l, 4, 0xdfeaf2, x, 3.78 - l / 2, -D - 4.42, 0, 0, 0, { em: 0.3 }); }
      b.box(6.8, 1.75, 0.1, 0x2a2a2a, 4, H + 2.45, -D * 0.6 - 0.36); sign(b, 'STILLHAVEN', 4, H + 2.45, -D * 0.6 - 0.42, PI, 6.4, 'yard'); b.snow(6.9, 0.12, 0.3, 0xeef3f8, 4, H + 3.38, -D * 0.6 - 0.4); sign(b, 'ARRIVALS · DEPARTURES · CAFE', 0, 4.5, -D - 0.2, PI, 8, 'dark');
      // Draußen: Bänke mit Schnee, Fahnen, Telefonzelle, Pflanzkübel, Fahrradständer, Streugutkiste, Briefkasten, Schneemann
      for (const x of [-9, 9]) { b.box(2.0, 0.08, 0.45, 0x7a5a3a, x, 0.46, -D - 2.5, 0, 0, 0, { tex: 'fab' }); b.box(2.0, 0.4, 0.06, 0x7a5a3a, x, 0.8, -D - 2.3, 0, 0, 0, { tex: 'fab' }); b.snow(1.9, 0.06, 0.4, 0xf2f5f8, x, 0.53, -D - 2.5); for (const d of [-0.8, 0.8]) b.box(0.08, 0.45, 0.4, 0x2a2e32, x + d, 0.23, -D - 2.5); }
      for (const x of [-13, -11, -9]) { b.box(0.08, 8, 0.08, 0xc8c8c0, x, 4, -D - 6); b.box(0.02, 1.0, 1.5, [0x2f5a3a, 0xc8b030, 0x1f4a8a][(x + 13) / 2], x, 7.4, -D - 6 + 0.75, 0, 0, 0, { em: 0.2 }); b.cyl(0.3, 0.3, 0.2, 8, 0x5a5650, x, 0.1, -D - 6); }
      b.box(0.9, 2.2, 0.9, 0xa02a20, 14, 1.1, -D - 3, 0, 0, 0, { tex: 'metal' }); b.box(0.7, 1.3, 0.04, 0xffe0a8, 14, 1.3, -D - 3.47, 0, 0, 0, { b: true }); b.snow(1.0, 0.15, 1.0, 0xeef3f8, 14, 2.28, -D - 3); b.solid(13.5, 14.5, -D - 3.5, -D - 2.5);
      for (const x of [-16, 16]) { b.box(0.9, 0.8, 0.9, 0x5a5650, x, 0.4, -D - 1.2, 0, 0, 0, { tex: 'metal' }); b.snow(0.92, 0.14, 0.92, 0xeef3f8, x, 0.86, -D - 1.2); for (let k = 0; k < 5; k++) b.cyl(0.0, 0.32 - k * 0.05, 0.5, 6, 0x2a4a3a, x, 1.1 + k * 0.35, -D - 1.2, 0, 0, 0, { em: 0.12 }); b.solid(x - 0.45, x + 0.45, -D - 1.65, -D - 0.75); }
      // Fahrradbügel und ein altes Fahrrad, angelehnt, mit Schnee auf Sattel und Gepäckträger
      for (const z of [-D - 3.0, -D - 4.3]) { for (const x of [-17.4, -16.6]) b.box(0.06, 0.8, 0.06, 0x3a3e42, x, 0.4, z); b.box(0.86, 0.06, 0.06, 0x3a3e42, -17, 0.8, z); b.snow(0.8, 0.05, 0.1, 0xf2f5f8, -17, 0.85, z); }
      b.at(-17, 0, -D - 3.65, 0, () => { const F = 0x2a5a8a, M = 0x2a2a2a;
        for (const x of [-0.52, 0.52]) { b.geo(new THREE.TorusGeometry(0.33, 0.028, 4, 16), 0x1a1a1a, {}, x, 0.35, 0); b.geo(new THREE.TorusGeometry(0.3, 0.008, 3, 16), 0x9a9ea2, {}, x, 0.35, 0); b.cyl(0.04, 0.04, 0.1, 6, 0x9a9ea2, x, 0.35, 0, PI / 2, 0, 0);
          for (let k = 0; k < 6; k++) { const a = k * PI / 6; b.box(0.005, 0.6, 0.005, 0x9a9ea2, x, 0.35, 0, 0, 0, a); } }
        const RA = [-0.52, 0.35, 0], BB = [-0.06, 0.33, 0], ST = [-0.2, 0.82, 0], HT = [0.36, 0.84, 0], HB = [0.4, 0.7, 0], FA = [0.52, 0.35, 0];
        for (const [a, c] of [[BB, ST], [BB, HB], [ST, HT], [RA, BB], [RA, ST], [HB, HT]]) b.beam(a, c, 0.04, F); for (const zz of [-0.03, 0.03]) b.beam([HB[0], HB[1], zz], [FA[0], FA[1], zz], 0.025, M);
        b.beam(HT, [0.33, 0.98, 0], 0.03, M); b.box(0.03, 0.03, 0.5, M, 0.33, 0.98, 0); for (const zz of [-0.25, 0.25]) b.box(0.1, 0.035, 0.035, 0x3a2a1e, 0.31, 0.98, zz);
        b.beam(ST, [-0.22, 0.92, 0], 0.025, M); b.box(0.24, 0.05, 0.11, 0x3a2a1e, -0.24, 0.95, 0); b.box(0.22, 0.04, 0.1, 0xf6f8fa, -0.24, 0.99, 0);
        b.box(0.34, 0.03, 0.14, M, -0.45, 0.66, 0); b.beam([-0.52, 0.35, 0], [-0.45, 0.66, 0], 0.02, M); b.box(0.32, 0.05, 0.14, 0xf6f8fa, -0.45, 0.7, 0);
        b.cyl(0.07, 0.07, 0.06, 10, 0x5a5e62, BB[0], BB[1], 0, PI / 2, 0, 0); b.box(0.16, 0.02, 0.02, M, BB[0] + 0.06, BB[1] - 0.06, 0.06, 0, 0, -0.8); b.box(0.08, 0.02, 0.05, 0x1a1a1a, BB[0] + 0.12, BB[1] - 0.12, 0.08);
        b.geo(new THREE.TorusGeometry(0.34, 0.02, 3, 10, PI * 0.6), 0x2a5a8a, {}, -0.52, 0.35, 0.0, 0, 0, PI * 0.2); b.geo(new THREE.TorusGeometry(0.34, 0.02, 3, 10, PI * 0.6), 0x2a5a8a, {}, 0.52, 0.35, 0.0, 0, 0, PI * 0.2);   // Schutzbleche
        b.solid(-0.9, 0.9, -0.2, 0.2); });
      b.box(1.2, 0.8, 0.7, 0xd8b02a, -7, 0.5, -D - 4.8, 0, 0, 0, { tex: 'metal' }); b.snow(1.25, 0.08, 0.75, 0xeef3f8, -7, 0.94, -D - 4.8); sign(b, 'GRIT', -7, 0.55, -D - 5.17, PI, 0.9, 'warn'); b.solid(-7.6, -6.4, -D - 5.15, -D - 4.45);
      b.box(0.04, 1.4, 0.3, 0x5a3a22, -6.2, 0.7, -D - 4.9, 0, 0, 0.25); b.box(0.35, 0.3, 0.04, 0x3a3e42, -6.0, 0.08, -D - 4.9, 0, 0, 0.25);   // Schaufel an der Kiste
      b.box(0.5, 0.7, 0.35, 0xc82a20, 7.5, 1.25, -D - 4.2, 0, 0, 0, { tex: 'metal' }); b.cyl(0.25, 0.25, 0.5, 10, 0xc82a20, 7.5, 1.6, -D - 4.2, PI / 2, 0, 0); b.box(0.08, 0.95, 0.08, 0x2a2e32, 7.5, 0.48, -D - 4.2); b.box(0.35, 0.03, 0.02, 0x1a1a1a, 7.5, 1.4, -D - 4.38);
      b.at(11, 0, -D - 6.5, -0.4, () => { b.sph(0.6, 0xf4f7fa, 0, 0.55, 0, 1, 0.9, 1, { em: 0.2 }); b.sph(0.42, 0xf4f7fa, 0, 1.3, 0, 1, 1, 1, { em: 0.2 }); b.sph(0.28, 0xf4f7fa, 0, 1.85, 0, 1, 1, 1, { em: 0.2 }); b.cyl(0.03, 0.06, 0.25, 5, 0xe07020, 0, 1.87, -0.33, PI / 2, 0, 0); for (const x of [-0.09, 0.09]) b.sph(0.035, 0x1a1a1a, x, 1.95, -0.24);
        b.cyl(0.3, 0.3, 0.12, 10, 0xc8382a, 0, 1.58, 0, 0, 0, 0, { tex: 'fab' }); b.box(0.12, 0.45, 0.04, 0xc8382a, 0.15, 1.36, -0.28, 0.2, 0, 0.1, { tex: 'fab' }); b.cyl(0.22, 0.24, 0.05, 10, 0x2a2a2a, 0, 2.1, 0); b.cyl(0.15, 0.16, 0.3, 10, 0x2a2a2a, 0, 2.27, 0);
        for (const sx of [-1, 1]) b.box(0.03, 0.03, 0.7, 0x4a3422, sx * 0.55, 1.35, 0, 0.6, 0, sx * 0.9); b.solid(-0.6, 0.6, -0.6, 0.6); });
      // INNEN ---------------------------------------------------------------------------------------
      // Check-in links: zwei Schalter, Waagen, Laufband nach hinten durch einen Gummivorhang
      b.at(-12.5, 0, 2.2, 0, () => { b.box(8, 1.1, 0.8, 0x7a5a3a, 0, 0.66, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.box(8.2, 0.06, 1.0, 0xc8c0b0, 0, 1.24, -0.05, 0, 0, 0, { em: 0.2 }); b.solid(-4, 4, -0.5, 0.5);
        for (const x of [-2.2, 2.2]) { b.box(1.2, 0.35, 0.9, 0x5a5e62, x, 0.2, -0.95, 0, 0, 0, { tex: 'metal' }); b.box(1.1, 0.03, 0.8, 0x9aa0a4, x, 0.39, -0.95); b.box(0.3, 0.25, 0.08, 0x2a2e32, x + 0.5, 1.38, -0.2); b.box(0.24, 0.1, 0.02, 0x7ad88a, x + 0.5, 1.4, -0.25, 0, 0, 0, { b: true });
          b.box(0.45, 0.32, 0.36, 0x2a2e32, x - 0.6, 1.43, 0.05); b.box(0.4, 0.26, 0.02, 0x9ac8e8, x - 0.6, 1.45, -0.14, 0, 0, 0, { b: true, op: 0.9 }); P.mug(b, x + 1.2, 1.27, 0.1, x < 0 ? 0xc8382a : 0x2a4a6a);
          b.box(0.02, 1.0, 0.02, 0x2a2a2a, x, 4.6, -0.3); b.box(2.2, 0.55, 0.08, 0x1f4a8a, x, 4.0, -0.3, 0, 0, 0, { em: 0.3 }); sign(b, 'CHECK-IN ' + (x < 0 ? 1 : 2), x, 4.0, -0.35, PI, 2.1, 'dark'); P.chair(b, x, 1.2, PI, 0x3a3e42); }
        b.box(0.8, 0.8, 0.6, 0x7a3a2a, -2.6, 0.55, -1.0, 0, 0.2, 0, { tex: 'fab' }); b.box(0.5, 0.55, 0.32, 0x2a4a6a, 1.7, 0.55, -1.0, 0, -0.3, 0, { tex: 'fab' });   // Koffer auf der Waage
        b.box(0.12, 0.9, 0.12, 0x3a3e42, -3.2, 0.5, -2.0); b.box(0.12, 0.9, 0.12, 0x3a3e42, 3.2, 0.5, -2.0); b.box(6.4, 0.05, 0.05, 0xa02a20, 0, 0.9, -2.0, 0, 0, 0, { em: 0.2 });   // Absperrband
      });
      b.box(8, 0.5, 1.2, 0x2a2e32, -12.5, 0.38, 4.6, 0, 0, 0, { tex: 'metal' }); for (let x = -16.3; x < -8.6; x += 0.4) b.cyl(0.08, 0.08, 1.1, 6, 0x6a6e72, x, 0.64, 4.6, PI / 2, 0, 0); b.solid(-16.5, -8.5, 4.0, 5.2);
      b.box(1.8, 1.5, 0.3, 0x1a1a1a, -12.5, 1.1, D - 0.4); for (let k = 0; k < 8; k++) b.box(0.2, 1.3, 0.04, 0x2a2a2a, -13.3 + k * 0.23, 1.05, D - 0.58, 0, 0, (k % 2 - 0.5) * 0.08);
      b.box(0.75, 0.55, 0.45, 0x3a5a3a, -11, 0.88, 4.6, 0, 0.3, 0, { tex: 'fab' }); b.box(0.5, 0.35, 0.3, 0x8a6a3a, -14.5, 0.8, 4.6, 0, -0.2, 0, { tex: 'fab' }); b.box(0.9, 0.2, 0.6, 0x4a4a52, -9.6, 0.73, 4.6, 0, 0.1, 0);   // Gepäck auf dem Band
      // Abflugtafel an der Rückwand, Uhr darüber
      b.at(0, 0, D - 0.32, 0, () => { b.box(7.2, 2.4, 0.2, 0x1a1c1e, 0, 3.0, 0); b.box(7.4, 0.12, 0.26, 0x3a3e42, 0, 4.24, 0); b.box(7.4, 0.12, 0.26, 0x3a3e42, 0, 1.76, 0);
        tline(b, 'DEPARTURES', -1.9, 3.95, -0.11, PI, 3.2, 0.34, '#f0e6cc', '#1a1c1e');
        const rows = [['08:40', 'BIRCHHOLM', 'MAIL', 'ON TIME'], ['10:15', 'SALTMERE', 'FERRY', 'DELAYED · ICE'], ['12:30', 'RAVENMERE', 'MEDICAL', 'BOARDING'], ['14:50', 'KESTREL RIDGE', 'CARGO', 'CANCELLED'], ['17:05', 'REFINERY', 'FUEL RUN', 'ON TIME']];
        rows.forEach((r, k) => { const y = 3.55 - k * 0.36, c = r[3] === 'CANCELLED' ? '#e85a4a' : r[3] === 'BOARDING' ? '#7ad88a' : '#f0c850';
          tline(b, r[0], 3.0, y, -0.11, PI, 0.9, 0.28, c); tline(b, r[1], 1.2, y, -0.11, PI, 2.4, 0.28, c); tline(b, r[2], -0.9, y, -0.11, PI, 1.6, 0.28, c); tline(b, r[3], -2.7, y, -0.11, PI, 1.8, 0.28, c); });
        P.clock(b, 0, 4.7, -0.05, PI); });
      b.glow(0xffd070, 4, 0, 3.0, D - 1.2);
      // Infotheke vor der Tafel
      b.at(0, 0, 4.4, 0, () => { b.cyl(1.4, 1.4, 1.05, 14, 0x7a5a3a, 0, 0.62, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.cyl(1.55, 1.55, 0.07, 14, 0xc8c0b0, 0, 1.18, 0, 0, 0, 0, { em: 0.2 }); b.cyl(1.0, 1.0, 1.2, 14, 0x9a9488, 0, 0.6, 0.9); b.solid(-1.4, 1.4, -1.4, 1.4);
        b.box(0.3, 0.6, 0.3, 0x2a2e32, 0, 2.0, 0); b.box(0.02, 2.6, 0.02, 0x2a2a2a, 0, 3.8, 0); b.box(1.5, 0.5, 0.5, 0x1f4a8a, 0, 2.4, 0, 0, 0, 0, { em: 0.3 }); sign(b, 'i  INFORMATION', 0, 2.4, -0.27, PI, 1.4, 'dark');
        P.radio(b, -0.7, 1.22, -0.5, PI); P.mug(b, 0.6, 1.22, -0.8, 0xe8e0d0); b.box(0.5, 0.01, 0.35, 0xf0ead8, 0.1, 1.23, -0.9, 0, 0.3, 0, { em: 0.2 }); b.cyl(0.08, 0.12, 0.08, 8, 0xc8a040, -0.2, 1.26, -1.0); b.sph(0.06, 0xd8b050, -0.2, 1.33, -1.0); });   // Klingel
      // Wartebereich rechts: drei Reihen Sitze zum Fenster, Heizkörper, Pflanzen
      const seats = []; for (const [rz, ry] of [[-3.6, PI], [-1.4, 0], [1.6, PI]]) { const x0 = 9.6;
        b.box(6.2, 0.08, 0.1, 0x3a3e42, x0 + 2.75, 0.4, rz); for (const d of [0, 5.5]) b.box(0.1, 0.4, 0.5, 0x3a3e42, x0 + d, 0.2, rz);
        for (let k = 0; k < 6; k++) { const x = x0 + k * 1.1; b.box(0.9, 0.1, 0.55, [0xa84a2a, 0x2a5a7a, 0xa84a2a, 0xc8a040, 0x2a5a7a, 0xa84a2a][k], x, 0.5, rz, 0, 0, 0, { em: 0.15 }); b.box(0.9, 0.7, 0.08, [0xa84a2a, 0x2a5a7a, 0xa84a2a, 0xc8a040, 0x2a5a7a, 0xa84a2a][k], x, 0.9, rz + (ry ? -0.28 : 0.28), (ry ? 0.12 : -0.12), 0, 0, { em: 0.15 }); if (k < 5) b.box(0.06, 0.3, 0.5, 0x3a3e42, x + 0.55, 0.7, rz); if (k % 2) seats.push([x, rz, ry]); }
        b.solid(x0 - 0.5, x0 + 6, rz - 0.35, rz + 0.35); }
      for (const [x, z, ry] of seats) { const [wx, , wz] = b.wp(x, 0, z), [lx, , lz] = b.wp(x, 0, z + (ry ? -3 : 3)); b.spot({ id: 'seat', x, z: z + (ry ? -0.55 : 0.55), seat: [wx, wz], look: [lx, lz], sy: 0.6, label: 'sit and wait' }); }
      b.box(0.7, 0.2, 0.4, 0x7a3a2a, 11.8, 0.65, -3.6, 0, 0.3, 0, { tex: 'fab' }); b.box(0.35, 0.02, 0.25, 0xe8e0c8, 14.0, 0.56, 1.6, 0, 0.5, 0, { em: 0.2 }); b.box(0.6, 0.4, 0.25, 0x5a3a22, 10.3, 0.75, -1.4, 0, 0.2, 0, { tex: 'fab' });   // Tasche, Zeitung, Korb
      for (const x of [-15, -8, 8, 15]) { b.box(2.4, 0.7, 0.18, 0xd8d0c0, x, 0.55, -D + 0.35, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 10; k++) b.box(0.05, 0.62, 0.2, 0xb8b0a0, x - 1.1 + k * 0.245, 0.55, -D + 0.35); }
      plant(b, 17.8, -6.4, 1.3); plant(b, 17.8, 6.2, 1.1); plant(b, -5.5, -6.4, 1.2); plant(b, 5.5, -6.4, 1.2);
      // Kiosk: Regal mit Zeitungen (Coast Courier), Süßes, Kaffeeautomat
      b.at(18.5, 0, -0.5, -PI / 2, () => { b.box(3.2, 2.0, 0.5, 0x6a4a34, 0, 1.0, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); for (const y of [0.5, 1.0, 1.5]) { b.box(3.1, 0.05, 0.5, 0x8a6a4a, 0, y, -0.05); for (let k = 0; k < 7; k++) b.box(0.36, 0.45, 0.03, [0xe8e0d0, 0xd8d0b8, 0xc8382a, 0xe8e0d0, 0x2a4a6a, 0xf0ead8, 0xc8a040][(k + y * 4 | 0) % 7], -1.3 + k * 0.43, y + 0.24, -0.2, -0.25, 0, 0, { em: 0.2 }); }
        sign(b, 'COAST COURIER · PAPERS · SWEETS', 0, 2.2, -0.27, PI, 3.0, 'wood'); b.box(3.1, 0.75, 0.06, 0x6a4a34, 0, 2.2, -0.24); b.solid(-1.6, 1.6, -0.3, 0.3);
        b.at(2.6, 0, 0, 0, () => { b.box(1.0, 1.9, 0.7, 0x8a2a22, 0, 0.95, 0.05, 0, 0, 0, { tex: 'metal' }); b.box(0.7, 0.5, 0.02, 0xffe0b0, 0, 1.45, -0.31, 0, 0, 0, { b: true }); sign(b, 'HOT COFFEE', 0, 1.78, -0.32, PI, 0.8, 'red'); b.box(0.3, 0.3, 0.2, 0x1a1a1a, 0, 0.75, -0.25); P.mug(b, 0.0, 0.62, -0.25, 0xe8e0d0); b.glow(0xffc070, 1.5, 0, 1.45, -0.6); b.solid(-0.5, 0.5, -0.3, 0.4); }); });
      // Fundbüro und Anschlagbrett an der linken Rückwand
      b.at(-5.2, 0, D - 0.35, 0, () => { b.box(2.4, 1.6, 0.05, 0x8a6a4a, 0, 2.0, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.box(2.55, 1.75, 0.04, 0x4a3422, 0, 2.0, 0.03);
        for (const [x, y, w, h, c, ry] of [[-0.8, 2.4, 0.5, 0.6, 0xf0ead8, 0.05], [-0.15, 2.5, 0.45, 0.35, 0xf0e0a0, -0.08], [0.55, 2.35, 0.6, 0.5, 0xe8e0d0, 0.03], [-0.6, 1.65, 0.55, 0.45, 0xc8e0c0, -0.04], [0.2, 1.7, 0.45, 0.55, 0xf0ead8, 0.1], [0.85, 1.6, 0.35, 0.4, 0xf0c0b0, -0.06]])
          { b.box(w, h, 0.01, c, x, y, -0.04, 0, 0, ry, { em: 0.25 }); b.sph(0.025, 0xc82a20, x, y + h / 2 - 0.05, -0.05); for (let k = 0; k < 3; k++) b.box(w * 0.7, 0.018, 0.005, 0x3a3a3a, x, y + h / 4 - k * 0.1, -0.05, 0, 0, ry); }
        sign(b, 'NOTICES', 0, 2.98, -0.05, PI, 1.2, 'wood'); });
      b.at(-W + 0.4, 0, -1.5, PI / 2, () => { b.box(3, 1.0, 0.8, 0x6a4a34, 0, 0.6, 0.2, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.box(3.1, 0.06, 0.9, 0x9a7a5a, 0, 1.13, 0.2); b.solid(-1.5, 1.5, -0.3, 0.7);
        sign(b, 'LOST & FOUND', 0, 2.5, -0.05, 0, 2.2, 'wood'); b.box(2.9, 0.06, 0.35, 0x8a6a4a, 0, 1.9, -0.1);
        for (const [x, c, w, h] of [[-1.1, 0x2a4a8a, 0.25, 0.15], [-0.7, 0xc8382a, 0.45, 0.1], [-0.1, 0x3a3a3a, 0.3, 0.4], [0.5, 0xc8a040, 0.25, 0.25], [1.0, 0x5a7a3a, 0.4, 0.12]]) b.box(w, h, 0.25, c, x, 1.93 + h / 2, -0.1, 0, x, 0, { tex: 'fab', em: 0.2 });
        b.box(0.5, 0.3, 0.3, 0x7a5a3a, -0.6, 1.31, 0.2, 0, 0.2, 0, { tex: 'fab' }); b.box(0.18, 0.12, 0.3, 0xe8e0d0, 0.7, 1.22, 0.1, 0, 0, 0, { em: 0.2 }); });
      // Türen: Toiletten (rechts hinten), Ausgang zum Vorfeld; Notausgang-Leuchten
      for (const [x, lab] of [[15.2, 'LADIES'], [17.4, 'GENTS']]) sign(b, lab, x, 2.75, D - 0.2, PI, 0.9, 'dark');
      annex(b, W, D, H, T, TR, IN, OP, DH);
      b.box(1.2, 0.3, 0.06, 0x2aa04a, 8.6, 3.0, D - 0.42, 0, 0, 0, { b: true }); sign(b, 'TO THE FIELD', 8.6, 3.5, D - 0.42, PI, 1.6, 'green'); b.glow(0x5ad87a, 1.2, 8.6, 3.0, D - 0.7);
      // Lampen, warmes Licht, Garderobe, Gepäckwagen, Mülleimer, Wasserspender
      b.glow(0xffd8a0, 12, -11, 3.2, 0); b.glow(0xffd8a0, 12, 0, 3.2, -1); b.glow(0xffd8a0, 12, 12, 3.2, 0); b.lamp(-11, 3.6, 0); b.lamp(12, 3.6, 0); b.lamp(0, 3.6, 2);
      b.at(-6.5, 0, -4.8, 0.6, () => { b.box(0.9, 0.05, 1.4, 0x6a6e72, 0, 0.35, 0, 0, 0, 0, { tex: 'metal' }); b.box(0.05, 0.9, 0.05, 0x6a6e72, -0.4, 0.75, 0.68); b.box(0.05, 0.9, 0.05, 0x6a6e72, 0.4, 0.75, 0.68); b.box(0.85, 0.05, 0.05, 0x6a6e72, 0, 1.2, 0.68);
        for (const z of [-0.5, 0.5]) for (const x of [-0.4, 0.4]) b.cyl(0.08, 0.08, 0.05, 8, 0x1a1a1a, x, 0.1, z, 0, 0, PI / 2); b.box(0.7, 0.45, 0.6, 0x3a3a4a, 0, 0.62, -0.2, 0, 0.1, 0, { tex: 'fab' }); b.solid(-0.45, 0.45, -0.7, 0.7); });
      for (const [x, z] of [[-3.5, -6.6], [6.8, 6.6]]) { b.cyl(0.22, 0.2, 0.75, 10, 0x4a5a4a, x, 0.5, z, 0, 0, 0, { tex: 'metal' }); b.cyl(0.24, 0.24, 0.05, 10, 0x3a3e42, x, 0.89, z); b.solid(x - 0.25, x + 0.25, z - 0.25, z + 0.25); }
      b.at(-2.4, 0, D - 0.5, 0, () => { b.box(0.4, 1.0, 0.35, 0xd8d8d0, 0, 0.6, 0, 0, 0, 0, { em: 0.2 }); b.cyl(0.15, 0.15, 0.45, 10, 0x9ac8e8, 0, 1.33, 0, 0, 0, 0, { b: true, op: 0.6 }); b.solid(-0.2, 0.2, -0.2, 0.2); });
      for (let k = 0; k < 6; k++) { b.box(0.05, 0.05, 0.25, 0x3a3e42, -W + 0.45, 1.9, -6 + k * 0.5); }   // Garderobenhaken
      b.box(0.5, 0.8, 0.12, 0x7a3a2a, -W + 0.5, 1.5, -5, 0.1, 0, 0, { tex: 'fab' }); b.box(0.45, 0.75, 0.12, 0x3a4a5a, -W + 0.5, 1.5, -4, -0.1, 0, 0, { tex: 'fab' });
      P.rug(b, 12.5, -1.0, 7.5, 6.6, 0x7a2a22);
      b.spot({ id: 'termBoard', x: 0, z: D - 2.2, label: 'read the departures' }); b.spot({ id: 'termNotes', x: -5.2, z: D - 1.2, label: 'read the notices' }); b.spot({ id: 'termLost', x: -W + 1.6, z: -1.5, label: 'look at the lost and found' });
    });
  }
  // Stillhaven: Zaun ums Flugfeld, Tor mit Wachhaus, Parkplatz mit Mietwagenplätzen, kleines Terminal, Laternen an der Zufahrt, Wegweiser am Knoten
  function stillhaven(b, ap, L, Wd, hg, halls, rnd) {
    const side = Wd / 2, FZ = 282, FX = 700, FZ0 = -side - 110, GX = -250, GW = 7;
    // Zaun: Pfosten alle 4 m, Maschendraht, oben drei Stacheldrähte auf schrägem Ausleger; Tor ist offen
    const fence = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 4)), ry = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; b.box(0.1, 2.4, 0.1, 0x5a6068, x, 1.2, z); if (k % 2 === 0) b.box(0.06, 0.5, 0.06, 0x5a6068, x, 2.55, z, 0.5 * (z0 === z1 ? 1 : 0), 0, 0.5 * (x0 === x1 ? 1 : 0)); }
      b.box(l, 2.2, 0.01, 0x8a9098, cx, 1.15, cz, 0, ry, 0, { b: true, op: 0.2 }); for (const y of [0.1, 2.3]) b.box(l, 0.05, 0.05, 0x6a7078, cx, y, cz, 0, ry, 0);
      for (const y of [2.55, 2.68, 2.8]) b.box(l, 0.02, 0.02, 0x4a4e52, cx, y, cz, 0, ry, 0);
      b.solid(Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, Math.min(z0, z1) - 0.08, Math.max(z0, z1) + 0.08); };
    fence(-FX, FZ, GX - GW, FZ); fence(GX + GW, FZ, FX, FZ); fence(-FX, FZ0, FX, FZ0); fence(-FX, FZ0, -FX, FZ); fence(FX, FZ0, FX, FZ);
    for (let x = -FX + 80; x < FX; x += 160) sign(b, 'AIRFIELD · NO ENTRY', x, 1.6, FZ + 0.08, 0, 1.6, 'red');
    // Tor: Pfeiler, offener Schiebeflügel, Schranke oben, Wachhaus mit Licht
    for (const sx of [-1, 1]) { b.box(0.6, 3.0, 0.6, 0x6a6e72, GX + sx * GW, 1.5, FZ, 0, 0, 0, { tex: 'metal' }); b.box(0.24, 0.24, 0.24, 0xffc060, GX + sx * GW, 3.1, FZ, 0, 0, 0, { b: true }); b.glow(0xffc870, 6, GX + sx * GW, 3.2, FZ); }
    b.box(12, 2.2, 0.06, 0x7a8088, GX - GW - 6.5, 1.2, FZ - 0.5, 0, 0, 0, { tex: 'metal' }); b.solid(GX - GW - 12.5, GX - GW, FZ - 0.6, FZ - 0.4);
    // Schranke: Antriebsgehäuse, rot-weißer Arm mit Gegengewicht, Auflagebock auf der anderen Seite; öffnet von selbst, wenn man sich nähert
    { const SX = GX + GW - 1.2, SZ = FZ + 2, AL = 9.2;
      b.box(0.55, 1.15, 0.45, 0xd8b030, SX, 0.58, SZ, 0, 0, 0, { tex: 'metal' }); b.snow(0.6, 0.06, 0.5, 0xeef3f8, SX, 1.18, SZ); b.box(0.2, 0.2, 0.04, 0x2a2a2a, SX, 0.8, SZ - 0.24); b.box(0.12, 0.12, 0.02, 0xff4a2a, SX, 0.8, SZ - 0.265, 0, 0, 0, { b: true });
      b.box(0.3, 0.7, 0.3, 0x3a3e42, GX - GW + 3.6, 0.35, SZ); b.box(0.5, 0.12, 0.3, 0x3a3e42, GX - GW + 3.6, 0.76, SZ); b.snow(0.45, 0.06, 0.32, 0xeef3f8, GX - GW + 3.6, 0.84, SZ);
      const piv = new THREE.Group(), ab = Builder(); piv.position.set(SX, 1.05, SZ);
      ab.box(0.3, 0.3, 0.3, 0x3a3e42, 0, 0, 0); for (let k = 0; k < 9; k++) ab.box(AL / 9, 0.14, 0.1, k % 2 ? 0xf0f0f0 : 0xc82a20, -0.2 - (k + 0.5) * AL / 9, 0, 0, 0, 0, 0, { em: 0.15 });
      ab.box(0.7, 0.34, 0.24, 0x3a3e42, 0.55, 0, 0); ab.box(0.16, 0.16, 0.16, 0xff5030, -AL - 0.1, 0.0, 0, 0, 0, 0, { b: true }); ab.box(AL * 0.9, 0.04, 0.12, 0xf2f5f8, -AL / 2, 0.09, 0);
      ab.done(); piv.add(ab.group); b.add(piv);
      GATE.arm = piv; GATE.k = 0; GATE.open = false; GATE.x = SX - AL / 2; GATE.z = SZ;
      b.solid(GX - GW + 3.4, SX - 0.3, SZ - 0.15, SZ + 0.15); b.solids[b.solids.length - 1].dr = GATE; }
    // Wachhaus: kleines Holzhaus mit Satteldach, Fenster rundum, Ofenrohr, Eiszapfen
    b.at(GX + GW + 4, 0, FZ + 4, 0, () => { const WB = 0x5a6a5a, TRM = 0xe8e0d0;
      b.box(3.4, 0.3, 3.4, 0x5a5650, 0, 0.1, 0, 0, 0, 0, { tex: 'metal' }); b.box(2.9, 0.02, 2.9, 0x6a4a32, 0, 0.26, 0, 0, 0, 0, { tex: 'fab' });
      for (const sd of [-1, 1]) { b.box(3, 0.95, 0.1, WB, 0, 0.775, sd * 1.45, 0, 0, 0, { tex: 'fab', em: 0.1 }); b.box(3, 0.6, 0.1, WB, 0, 2.55, sd * 1.45, 0, 0, 0, { tex: 'fab', em: 0.1 }); for (const q of [-1.3, 1.3]) b.box(0.4, 1.0, 0.1, WB, q, 1.75, sd * 1.45, 0, 0, 0, { tex: 'fab', em: 0.1 }); }
      b.box(0.1, 0.95, 3, WB, -1.45, 0.775, 0, 0, 0, 0, { tex: 'fab', em: 0.1 }); b.box(0.1, 0.6, 3, WB, -1.45, 2.55, 0, 0, 0, 0, { tex: 'fab', em: 0.1 }); for (const q of [-1.3, 1.3]) b.box(0.1, 1.0, 0.4, WB, -1.45, 1.75, q, 0, 0, 0, { tex: 'fab', em: 0.1 });
      b.box(0.1, 2.6, 3, WB, 1.45, 1.55, 0, 0, 0, 0, { tex: 'fab', em: 0.1 }); b.box(2.9, 0.08, 2.9, 0x5a4030, 0, 2.82, 0, 0, 0, 0, { tex: 'fab', em: 0.2 });
      // drinnen: Pult am Fenster zur Straße, Funkgerät, Torbuch, Thermoskanne, Hocker, Heizlüfter, Schlüsselbrett, Kalender, Deckenlampe
      b.box(0.62, 0.06, 2.5, 0x7a5a3a, -1.08, 1.0, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); for (const z of [-1.1, 1.1]) b.box(0.05, 0.75, 0.05, 0x3a2a1a, -0.85, 0.62, z);
      b.box(0.34, 0.2, 0.24, 0x3a4a3a, -1.15, 1.13, -0.8, 0, 0, 0, { em: 0.1 }); b.box(0.1, 0.06, 0.02, 0xffb040, -1.02, 1.16, -0.8, 0, PI / 2, 0, { b: true }); b.cyl(0.01, 0.01, 0.45, 4, 0x2a2a2a, -1.25, 1.45, -0.9);
      b.box(0.3, 0.03, 0.4, 0xe8e0cc, -1.0, 1.045, 0.2, 0, 0.2, 0); b.box(0.31, 0.02, 0.2, 0x7a2a22, -1.0, 1.05, 0.02, 0, 0.2, 0); b.cyl(0.005, 0.005, 0.18, 4, 0x2a2a2a, -0.95, 1.06, 0.3, PI / 2, 0, 0);
      b.cyl(0.05, 0.05, 0.3, 8, 0x5a7a9a, -1.2, 1.18, 0.75); b.cyl(0.04, 0.035, 0.08, 8, 0xe8e4dc, -1.05, 1.07, 0.6);
      b.cyl(0.2, 0.2, 0.05, 10, 0x5a3a22, -0.45, 0.55, 0.2); b.cyl(0.04, 0.05, 0.3, 6, 0x3a3a3a, -0.45, 0.4, 0.2);
      b.box(0.36, 0.34, 0.22, 0x8a8a84, 0.95, 0.44, -1.15, 0, 0, 0, { tex: 'metal' }); b.box(0.28, 0.2, 0.02, 0xff8a3a, 0.95, 0.44, -1.03, 0, 0, 0, { b: true }); b.glow(0xff9a4a, 1.6, 0.95, 0.44, -0.95);
      b.box(0.02, 0.5, 0.6, 0x6a4a2a, 1.39, 1.7, -0.9); for (let k = 0; k < 6; k++) { b.box(0.03, 0.08, 0.03, 0xc8a040, 1.37, 1.85 - (k % 2) * 0.22, -1.1 + Math.floor(k / 2) * 0.2); b.box(0.02, 0.06, 0.05, [0xc82a20, 0x2a6a9a, 0x3a8a3a][k % 3], 1.36, 1.77 - (k % 2) * 0.22, -1.1 + Math.floor(k / 2) * 0.2); }
      b.box(0.02, 0.5, 0.36, 0xf2efe6, 1.39, 1.7, 0.9, 0, 0, 0, { em: 0.2 }); b.box(0.021, 0.14, 0.36, 0x9a2a22, 1.39, 1.88, 0.9);
      b.box(0.4, 0.05, 0.4, 0x2a2a2a, 0, 2.76, 0); b.box(0.3, 0.04, 0.3, 0xffe8b0, 0, 2.73, 0, 0, 0, 0, { b: true });
      for (let y = 0.5; y < 2.8; y += 0.3) for (const [x, z, r] of [[0, -1.51, 0], [0, 1.51, 0], [-1.51, 0, PI / 2], [1.51, 0, PI / 2]]) if (x > 1 || y < 1.2 || y > 2.3) b.box(3.0, 0.03, 0.02, 0x4a5a4a, x, y, z, 0, r, 0);
      for (const [x, z, r] of [[0, -1.52, 0], [-1.52, 0, PI / 2], [0, 1.52, 0]]) { b.box(2.2, 1.0, 0.03, 0xc8dce8, x, 1.75, z, 0, r, 0, { b: true, op: 0.22 }); b.at(x, 0, z, r, () => { b.box(2.35, 0.1, 0.12, TRM, 0, 1.2, 0); b.box(2.35, 0.1, 0.12, TRM, 0, 2.3, 0); for (const q of [-1.12, 0, 1.12]) b.box(0.1, 1.15, 0.12, TRM, q, 1.75, 0); b.snow(2.4, 0.08, 0.3, 0xeef3f8, 0, 1.16, 0); }); }
      b.box(0.05, 2.1, 0.9, 0x7a3a2a, 1.53, 1.35, 0, 0, 0, 0, { tex: 'fab' }); b.sph(0.05, 0xc8a040, 1.57, 1.3, 0.3); b.box(0.1, 0.08, 1.1, TRM, 1.55, 2.45, 0);
      b.geo(triGeo(3.6, 3.6, 1.2), 0x4a3a2e, { tex: 'fab' }, 0, 2.85, 0); for (const s2 of [-1, 1]) b.snow(3.9, 0.16, 2.2, 0xeef3f8, 0, 3.5, s2 * 0.95, s2 * 0.56, 0, 0);
      b.cyl(0.09, 0.09, 1.4, 6, 0x2a2a2a, -0.9, 3.9, 0.6); b.cyl(0.14, 0.12, 0.12, 6, 0x2a2a2a, -0.9, 4.62, 0.6);
      for (let k = 0; k < 9; k++) { const x = -1.7 + k * 0.42, l = 0.15 + ((k * 7) % 5) * 0.09; for (const z of [-1.9, 1.9]) b.cyl(0.035, 0.004, l, 4, 0xdfeaf2, x, 2.82 - l / 2, z, 0, 0, 0, { em: 0.3 }); }
      b.glow(0xffc870, 7, 0, 1.8, 0); sign(b, 'GATE', 0, 2.55, 1.58, 0, 1.2, 'warn'); b.box(0.5, 0.5, 0.2, 0x2a2a2a, 1.6, 2.2, -1.0); b.box(0.35, 0.25, 0.02, 0xffd08a, 1.71, 2.2, -1.0, 0, PI / 2, 0, { b: true }); b.glow(0xffc070, 2.5, 1.9, 2.2, -1.0);
      b.box(1.4, 0.08, 0.4, 0x7a5a3a, -2.0, 0.45, 0, 0, PI / 2, 0); b.snow(1.3, 0.06, 0.35, 0xf2f5f8, -2.0, 0.52, 0, 0, PI / 2, 0); b.solid(-1.7, 1.7, -1.7, 1.7); });
    // Gehweg von der Zufahrt zum Terminal: geräumt, Pollerleuchten, Schneewälle
    { const x0 = GX + 7, x1 = -216.5, z = 325; b.box(x1 - x0, 0.06, 3.2, 0x6a6a6e, (x0 + x1) / 2, 0.27, z, 0, 0, 0, { tex: 'metal', em: 0.08 });
      for (let x = x0 + 2; x < x1; x += 4.6) for (const dz of [-2.0, 2.0]) { b.cyl(0.12, 0.14, 0.9, 8, 0x3a3e42, x, 0.45, z + dz); b.cyl(0.13, 0.13, 0.18, 8, 0xfff0c8, x, 0.8, z + dz, 0, 0, 0, { b: true }); b.cyl(0.16, 0.16, 0.06, 8, 0xeef3f8, x, 0.95, z + dz); b.glow(0xffd8a0, 2.2, x, 0.8, z + dz); }
      for (const dz of [-3.3, 3.3]) { b.box(x1 - x0 - 2, 0.32, 1.3, 0xf2f5f8, (x0 + x1) / 2, 0.3, z + dz); b.box(x1 - x0 - 2.4, 0.16, 0.8, 0xf6f8fa, (x0 + x1) / 2, 0.5, z + dz * 1.04); }
      // weiter über die Zufahrt (Zebrastreifen) bis zum Parkplatz
      const p0 = -296, p1 = GX - GW / 2 - 0.3, zw = 319.5; b.box(p1 - p0, 0.06, 3.2, 0x6a6a6e, (p0 + p1) / 2, 0.27, zw, 0, 0, 0, { tex: 'metal', em: 0.08 });
      b.box(x0 - (GX + GW / 2), 0.06, z - zw + 3.2, 0x6a6a6e, (x0 + GX + GW / 2) / 2, 0.27, (z + zw) / 2, 0, 0, 0, { tex: 'metal', em: 0.08 });   // Verbindung zum Terminal-Gehweg
      for (let x = p0 + 3; x < p1 - 1; x += 4.6) for (const dz of [-2.0, 2.0]) { b.cyl(0.12, 0.14, 0.9, 8, 0x3a3e42, x, 0.45, zw + dz); b.cyl(0.13, 0.13, 0.18, 8, 0xfff0c8, x, 0.8, zw + dz, 0, 0, 0, { b: true }); b.cyl(0.16, 0.16, 0.06, 8, 0xeef3f8, x, 0.95, zw + dz); b.glow(0xffd8a0, 2.2, x, 0.8, zw + dz); }
      b.snow(p1 - p0 - 2, 0.32, 1.3, 0xf2f5f8, (p0 + p1) / 2, 0.3, zw - 3.3); b.snow(p1 - p0 - 2.4, 0.3, 1.0, 0xf2f5f8, (p0 + p1) / 2, 0.3, zw + 3.0);
      for (let k = 0; k < 7; k++) b.box(0.55, 0.03, 3.0, 0xe8ecef, GX - GW / 2 + 0.5 + k * 1.0, 0.45, zw, 0, 0, 0, { em: 0.15 });
      for (const [x, zz] of [[p1 - 0.2, zw], [x0 + 0.2, z], [GX + GW / 2 + 0.2, zw]]) for (const dz of [-1.9, 1.9]) { const z = zz; b.cyl(0.05, 0.05, 2.6, 6, 0x3a3e42, x, 1.3, z + dz); b.cyl(0.22, 0.22, 0.44, 10, 0xe8b830, x, 2.55, z + dz, PI / 2, 0, 0, { em: 0.6 }); b.glow(0xffc850, 1.8, x, 2.55, z + dz); } }
    sign(b, 'STILLHAVEN AIRFIELD · ARRIVALS · STAFF', GX, 3.4, FZ + 0.35, 0, 7, 'green'); b.box(7.2, 1.9, 0.08, 0x2f5a3a, GX, 3.4, FZ + 0.28); b.box(14, 0.18, 0.18, 0x4a4e52, GX, 2.95, FZ);
    // Parkplatz westlich des Tors: Asphalt, Markierungen, zwei Reihen, Mietwagenplätze am Tor-Ende
    const P0 = -404, P1 = -296, PZ0 = 306, PZ1 = 348; b.box(P1 - P0, 0.06, PZ1 - PZ0, 0x2c3036, (P0 + P1) / 2, 0.26, (PZ0 + PZ1) / 2, 0, 0, 0, {});
    let ci = 0;
    for (const [zr, face] of [[312, PI], [342, 0]]) for (let k = 0; k < 35; k++) { const x = P0 + 2 + k * 3; if (x > P1 - 2) break;
      b.box(0.12, 0.02, 5.2, 0xe8e4d8, x - 1.5, 0.3, zr, 0, 0, 0, { em: 0.25 });
      const rent = face === PI && k >= 32; if (rent) b.box(2.7, 0.02, 5.0, 0x8a7020, x, 0.295, zr, 0, 0, 0, { em: 0.15 });
      if (!rent && rnd() < 0.42) snowCar(b, x, zr + (rnd() - 0.5) * 0.3, face + (rnd() - 0.5) * 0.08, ci++); }
    b.box(P1 - P0 - 8, 0.02, 0.15, 0xd8b23a, (P0 + P1) / 2, 0.3, 327, 0, 0, 0, { em: 0.2 });
    // Ausfahrt: Fahrgasse geht als kurze Straße bis auf die Zufahrt, mit Mittellinie, Randlinien, Haltelinie und Schild
    { const e0 = P1 - 0.5, e1 = GX - GW / 2 + 0.2, ez = 327, ew = 6.4; b.box(e1 - e0, 0.06, ew, 0x2c3036, (e0 + e1) / 2, 0.262, ez, 0, 0, 0, { tex: 'metal', em: 0.02 });
      for (let x = e0 + 2; x < e1 - 3; x += 5) b.box(2.4, 0.02, 0.14, 0xd8b23a, x + 1.2, 0.3, ez, 0, 0, 0, { em: 0.2 });
      for (const dz of [-ew / 2 + 0.25, ew / 2 - 0.25]) b.box(e1 - e0 - 1, 0.02, 0.12, 0xe8e4d8, (e0 + e1) / 2, 0.3, ez + dz, 0, 0, 0, { em: 0.2 });
      b.box(0.4, 0.02, ew / 2 - 0.4, 0xe8e4d8, e1 - 1.6, 0.3, ez - ew / 4, 0, 0, 0, { em: 0.25 });   // Haltelinie auf der Ausfahrtspur
      for (const dz of [-ew / 2 - 0.35, ew / 2 + 0.35]) b.box(e1 - e0, 0.18, 0.3, 0x8a8e92, (e0 + e1) / 2, 0.3, ez + dz, 0, 0, 0, { tex: 'metal' });   // Bordstein
      b.snow(e1 - e0 - 3, 0.35, 1.6, 0xf2f5f8, (e0 + e1) / 2, 0.32, ez + ew / 2 + 1.4);
      b.box(0.08, 2.2, 0.08, 0x4a4e52, e1 - 1.2, 1.1, ez - ew / 2 - 0.9); b.cyl(0.42, 0.42, 0.05, 8, 0xc82a20, e1 - 1.2, 2.2, ez - ew / 2 - 0.9, 0, 0, PI / 2, { em: 0.3 }); b.box(0.5, 0.12, 0.06, 0xf0f0f0, e1 - 1.2, 2.2, ez - ew / 2 - 0.9 + 0.03, 0, PI / 2, 0, { em: 0.4 }); }
    for (let x = P0 + 10; x < P1 - 10; x += 14) b.box(0.6, 0.02, 2.2, 0xe8e4d8, x, 0.3, 327, 0, 0, 0, { em: 0.2 });
    for (const x of [P0 + 18, (P0 + P1) / 2, P1 - 18]) P.lightPost(b, x, 327, 9, 0xffc878);
    for (const x of [P0 - 3, P1 + 3]) for (const z of [PZ0 + 6, PZ1 - 6]) P.snowpile(b, x, z, 5 + rnd() * 3, 7, 1.2 + rnd() * 0.6);
    for (let z = PZ0 + 14; z < PZ1 - 10; z += 11) P.snowpile(b, P0 - 3, z, 3, 5, 1.4);
    // Schilder: P, Mietwagen
    b.box(0.14, 3.2, 0.14, 0x4a4e52, P1 + 1, 1.6, PZ0 - 1); b.box(1.3, 1.3, 0.08, 0x1f4a8a, P1 + 1, 3.0, PZ0 - 0.92, 0, 0, 0, { em: 0.25 }); sign(b, 'P', P1 + 1, 3.0, PZ0 - 0.86, 0, 1.2, 'dark');
    for (const dz of [-1.6, 1.6]) b.box(0.14, 2.6, 0.14, 0x4a3422, P1 + 2, 1.3, 310 + dz); sign(b, 'MARLOW MOTOR CLUB · RENTALS', P1 + 1.9, 2.3, 310, -PI / 2, 3.6, 'wood'); sign(b, 'MARLOW MOTOR CLUB · RENTALS', P1 + 2.1, 2.3, 310, PI / 2, 3.6, 'wood');
    b.at(P1 + 6, 0, 318, -PI / 2, () => { b.box(2.2, 2.3, 1.6, 0x6a4a34, 0, 1.15, 0, 0, 0, 0, { tex: 'fab' }); b.snow(2.6, 0.18, 2.0, 0xeef3f8, 0, 2.4, 0); b.box(1.4, 0.8, 0.04, 0xffc878, 0, 1.5, 0.82, 0, 0, 0, { b: true }); b.glow(0xffc070, 5, 0, 1.6, 1.2); b.box(0.9, 0.06, 0.4, 0x5a3a22, 0, 1.05, 0.98); b.solid(-1.1, 1.1, -0.8, 0.8); });
    // Terminal östlich der Zufahrt: Glasfront nach Westen, begehbar. Halle mit Check-in, Abflugtafel, Wartebereich, Kiosk, Fundbüro
    terminal(b, rnd);
    // Bushaltestelle und Taxischild an der Zufahrt
    b.at(GX + 7, 0, 352, PI / 2, () => { b.box(4, 0.1, 1.6, 0x3a3e42, 0, 2.4, 0); b.box(4, 2.3, 0.05, 0x9ab0c0, 0, 1.2, 0.78, 0, 0, 0, { b: true, op: 0.3 }); for (const x of [-1.9, 1.9]) b.box(0.08, 2.4, 0.08, 0x3a3e42, x, 1.2, 0.75);
      b.box(3, 0.08, 0.4, 0x7a5a3a, 0, 0.46, 0.5); sign(b, 'BUS · BIRCHHOLM · SALTMERE · TWICE A DAY', 0, 2.1, 0.74, PI, 3.6, 'dark'); b.solid(-2, 2, 0.6, 0.9); });
    b.box(0.1, 2.4, 0.1, 0x4a4e52, GX + 6, 1.2, 372); sign(b, 'TAXI', GX + 6, 2.3, 372.06, -PI / 2, 1.2, 'warn');
    // Laternen entlang der Straße am Zaun und der Zufahrt
    for (let x = -460; x <= 190; x += 40) if (Math.abs(x - GX) > 10) P.lightPost(b, x, 294, 8, 0xffc878);
    for (let z = 370, k = 0; z < 960; z += 48, k++) { const sx = k % 2 ? 1 : -1; b.at(GX + sx * 6.5, 0, z, sx > 0 ? PI : 0, () => P.lightPost(b, 0, 0, 7.5, 0xffc878)); }
    // Begrüßungsschild an der Zufahrt
    b.at(GX - 12, 0, 420, 0, () => { for (const x of [-2.6, 2.6]) b.box(0.3, 3.2, 0.3, 0x4a3422, x, 1.6, 0); b.box(6, 1.6, 0.2, 0x2f5a3a, 0, 2.6, 0, 0, 0, 0, { em: 0.15 }); sign(b, 'WELCOME TO STILLHAVEN', 0, 2.8, 0.12, 0, 5.6, 'green'); sign(b, 'AIRFIELD 600 M · DRIVE SLOW, IT IS ICE', 0, 2.2, 0.12, 0, 5.2, 'green'); b.box(6.4, 0.3, 0.5, 0xeef3f8, 0, 3.5, 0); b.solid(-3, 3, -0.3, 0.3); });
    // Knoten: Insel mit Wegweiser in jede Richtung
    const H = World.SH && World.SH.hub || [GX, 980], SET = (World.SETTLE || []).filter((q) => q.ap === ap && q.shDir);
    b.at(H[0] + 9, 0, H[1] - 9, 0, () => { b.box(0.22, 4.2, 0.22, 0x4a3422, 0, 2.1, 0); b.box(0.4, 0.3, 0.4, 0xeef3f8, 0, 4.3, 0);
      const by = { n: [], w: [], e: [] }; for (const q of SET) by[q.shDir].push(q);
      const arrows = { n: [0, 'AHEAD'], w: [-1, '←'], e: [1, '→'] }; let y = 3.7;
      by.s = [{ name: 'STILLHAVEN AIRFIELD', sx: 0 }];
      for (const d of ['n', 'w', 'e', 's']) for (const q of by[d]) { const km = q.x === undefined ? 1.0 : Math.max(0.5, Math.round(Math.hypot(q.x - ap.x, q.z - ap.z) / 100) / 10);
        const txt = d === 's' ? '↓ STILLHAVEN AIRFIELD 1 KM' : d === 'n' ? '↑ ' + q.name.toUpperCase() + ' ' + km + ' KM' : d === 'w' ? '← ' + q.name.toUpperCase() + ' ' + km + ' KM' : q.name.toUpperCase() + ' ' + km + ' KM →';
        b.box(3.4, 0.62, 0.08, d === 's' ? 0x1f4a8a : 0x2f5a3a, 0, y, 0, 0, 0, 0, { em: 0.2 }); sign(b, txt, 0, y, 0.05, 0, 3.2, d === 's' ? 'dark' : 'green'); sign(b, txt, 0, y, -0.05, PI, 3.2, d === 's' ? 'dark' : 'green'); y -= 0.72; }
      b.solid(-0.3, 0.3, -0.3, 0.3); });
    P.lightPost(b, H[0] - 9, H[1] - 9, 8, 0xffc878); P.lightPost(b, H[0] + 9, H[1] + 9, 8, 0xffc878);
    P.snowpile(b, H[0] + 12, H[1] - 12, 6, 6, 1.6); P.snowpile(b, H[0] - 12, H[1] + 12, 7, 5, 1.4);
    tower(b, 40, 241);
    cafe(b);
    // Flugfeldseite: blaue Rollwegfeuer, Standnummern, Flutlichtmasten am Vorfeld, geparkte Schneefräse
    const tw0 = side + 58, apZ = tw0 + 80;
    for (let x = -L * 0.44; x <= L * 0.24; x += 22) for (const dz of [-11, 11]) { b.box(0.06, 0.35, 0.06, 0x2a2a2a, x, 0.18, tw0 + dz); b.box(0.2, 0.14, 0.2, 0x3a6aff, x, 0.4, tw0 + dz, 0, 0, 0, { b: true }); }
    for (let k = 0; k < 5; k++) { const x = -L * 0.26 + k * 48; b.box(0.4, 0.02, 14, 0xd8b23a, x, 0.27, apZ, 0, 0, 0, { em: 0.2 }); sign(b, String(k + 1), x + 2.5, 0.29, apZ + 8, 0, 2.4, 'warn').rotation.x = -PI / 2; }
    for (const x of [-L * 0.26, -L * 0.02]) { b.box(0.5, 18, 0.5, 0x5a6068, x, 9, apZ + 58); b.box(3, 1.0, 0.8, 0x3a3e42, x, 18, apZ + 57.6); b.box(2.6, 0.7, 0.05, 0xfff4dc, x, 18, apZ + 57.15, 0, 0, 0, { b: true }); b.glow(0xffe8c0, 26, x, 17.6, apZ + 56.5); b.solid(x - 0.3, x + 0.3, apZ + 57.7, apZ + 58.3); }
    b.at(hg.x + hg.S.w / 2 + 14, 0, hg.z + 10, PI / 2, () => { b.box(2.2, 1.4, 3.4, 0xc84a2a, 0, 1.0, 0, 0, 0, 0, { tex: 'metal' }); b.box(2.6, 1.2, 1.4, 0xd8d0c0, 0, 0.8, -2.4); b.cyl(0.5, 0.5, 2.4, 10, 0x2a2a2a, 0, 0.6, -2.4, 0, 0, PI / 2); b.box(0.2, 1.6, 0.2, 0x3a3a3a, 0.7, 2.2, -1.9, 0.3, 0, 0); for (const z of [-0.9, 1.1]) for (const s2 of [-1, 1]) b.cyl(0.42, 0.42, 0.3, 10, 0x1a1a1a, s2 * 1.1, 0.42, z, 0, 0, PI / 2); b.solid(-1.3, 1.3, -3.2, 1.8); });
    // Schneewehen: flache Wehen und Schleier quer über Wege, Parkplatz, Vorfeld und die Zufahrt
    { let sd = 97; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, SN = 0xf2f5f8, SN2 = 0xe6ecf0;
      // Wehen als flache Kuppeln, Schneeschleier als weiche runde Flecken mit eigener Textur direkt auf dem Belag
      // Wehe: niedrige, unregelmäßige Kuppel, die in einen weichen Schneefleck ausläuft (kein glatter Körper auf dem Asphalt)
      const drift = (x, z, y, s) => { const a = r() * PI, lx = s * (1.2 + r() * 1.6), lz = s * (0.4 + r() * 0.35), G = new THREE.SphereGeometry(1, 12, 4, 0, PI * 2, 0, PI / 2), P = G.attributes.position;
        for (let i = 0; i < P.count; i++) { const px = P.getX(i), pz = P.getZ(i), q = 0.82 + 0.18 * Math.sin(Math.atan2(pz, px) * 3 + a * 5); P.setXYZ(i, px * q, P.getY(i) * q * q, pz * q); }
        b.geo(G, SN, {}, x, y - 0.03, z, 0, a, 0, lx, 0.06 + r() * 0.07, lz); pend.push([x, z, y, a, lx, lz]); };
      const pend = [];
      const VP = [], VU = [], veil = (x, z, y) => patchAt(x, z, y, 0.35 + r() * 0.5, 2.2 + r() * 5, 0.9 + r() * 1.6), patchAt = (x, z, y, a, L, Wd) => { const c = Math.cos(a), s2 = Math.sin(a), t = (r() * 4) | 0, u0 = (t % 2) * 0.5, v0 = (t >> 1) * 0.5;
        const P = [[-L / 2, -Wd / 2], [L / 2, -Wd / 2], [L / 2, Wd / 2], [-L / 2, Wd / 2]].map(([px, pz]) => [x + px * c + pz * s2, y + 0.012, z - px * s2 + pz * c]), U = [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v0 + 0.5], [u0, v0 + 0.5]];
        for (const i of [0, 2, 1, 0, 3, 2]) { VP.push(...P[i]); VU.push(...U[i]); } };
      const edge = (x0, z0, x1, z1, y, n, off) => { for (let k = 0; k < n; k++) { const t = r(), o = (r() - 0.3) * off; veil(x0 + (x1 - x0) * t + (z1 - z0 ? o : 0), z0 + (z1 - z0) * t + (x1 - x0 ? o : 0), y); } };   // Schnee sammelt sich an Rändern und Bordsteinen
      for (let k = 0; k < 110; k++) veil(-404 + r() * 108, 306 + r() * 42, 0.29);   // Parkplatz
      edge(-404, 307, -296, 307, 0.29, 40, 2.2); edge(-404, 347, -296, 347, 0.29, 40, -2.2); edge(-403, 306, -403, 348, 0.29, 18, 2);
      for (let k = 0; k < 14; k++) drift(-404 + r() * 108, r() < 0.5 ? 307 + r() * 2 : 346 - r() * 2, 0.29, 0.9);
      for (let k = 0; k < 22; k++) { const x = -296 + r() * 80; if (Math.abs(x + 250) < 4) continue; const zz = x < GX ? 319.5 : 325; veil(x, zz - 1 + r() * 2, 0.3); if (k % 3 === 0) drift(x, zz + (r() - 0.5) * 2.4, 0.3, 0.45); }   // Gehweg
      for (let k = 0; k < 120; k++) { const z = 300 + r() * 300; veil(GX + (r() < 0.6 ? (r() < 0.5 ? -1 : 1) * (2.2 + r() * 1.2) : (r() - 0.5) * 4), z, 0.37); if (k % 4 === 0) drift(GX + (r() < 0.5 ? -2.6 : 2.6), z, 0.37, 0.6); }   // Zufahrt
      for (let k = 0; k < 160; k++) veil(-L * 0.3 + r() * L * 0.4, apZ - 50 + r() * 100, 0.27);   // Vorfeld
      edge(-L * 0.3, apZ - 54, L * 0.1, apZ - 54, 0.27, 70, 3); edge(-L * 0.3, apZ + 54, L * 0.1, apZ + 54, 0.27, 70, -3);
      for (const h of halls) for (let k = 0; k < 10; k++) veil(h.x + (r() - 0.5) * (h.S.doorW + 6), h.z - h.S.d / 2 - 2 - r() * 14, 0.26);
      for (let k = 0; k < 16; k++) drift(-L * 0.3 + r() * L * 0.4, apZ + (r() < 0.5 ? -54 : 54), 0.27, 1.1);
      for (const [x, z, y, a, lx, lz] of pend) patchAt(x, z, y, a, lx * 2.6, lz * 3.2);
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(VP, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(VU, 2)); G.computeVertexNormals();
      b.add(new THREE.Mesh(G, new THREE.MeshLambertMaterial({ map: snowPatchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, emissive: 0x2a2e34 }))); }
  }

  // Stillhavens Tower: schlanker Schaft mit Treppenhausfenstern, Eingangshaus, Kanzel mit Umgang; innen begehbar und warm
  const GATE = { k: 0, open: false };   // Schranke am Tor von Stillhaven
  const TOWER = { x: 40, z: 241, y: 22, door: [40, 229.4], up: [41.6, 243.6], npc: [-1.9, -3.3, Math.PI - 0.55] };
  function tower(b, TX, TZ) {
    const Y = TOWER.y, CON = 0x8a8c88, DK = 0x3a3e42;
    // Eingangshaus mit Tür zum Vorfeld
    b.box(10, 3.6, 7, CON, TX, 1.8, TZ - 7.2, 0, 0, 0, { tex: 'metal' }); b.box(10.6, 0.3, 7.6, 0xe8edf2, TX, 3.75, TZ - 7.2); b.solid(TX - 5, TX + 5, TZ - 10.7, TZ - 3.5); { const r = b.solids[b.solids.length - 1]; r.yb = 0; r.yt = 4; }
    b.box(1.3, 2.2, 0.08, 0x3a2416, TX, 1.1, TZ - 10.74); b.box(1.5, 0.12, 0.6, DK, TX, 2.5, TZ - 11); b.box(0.3, 0.2, 0.2, 0xffd8a0, TX, 2.35, TZ - 11.1, 0, 0, 0, { b: true }); b.glow(0xffc870, 5, TX, 2.3, TZ - 11.4);
    for (const x of [-3, 3]) b.box(1.6, 1.0, 0.05, 0xffc878, TX + x, 1.9, TZ - 10.73, 0, 0, 0, { b: true });
    sign(b, 'TOWER · ATC', TX, 3.1, TZ - 10.78, PI, 3.2, 'dark');
    // Schaft: Beton mit Lisenen und einem Fensterband, das wie die Treppe nach oben läuft
    b.box(7, Y - 0.2, 7, CON, TX, (Y - 0.2) / 2, TZ, 0, 0, 0, { tex: 'metal' }); b.solid(TX - 3.5, TX + 3.5, TZ - 3.5, TZ + 3.5, -1, Y - 0.6);
    for (const [x, z] of [[-3.55, -3.55], [3.55, -3.55], [-3.55, 3.55], [3.55, 3.55]]) b.box(0.4, Y - 0.2, 0.4, 0x6a6e72, TX + x, (Y - 0.2) / 2, TZ + z);
    for (let k = 0; k < 8; k++) { const y = 2.2 + k * 2.4, x = -2 + (k % 4) * 1.3 * (Math.floor(k / 4) % 2 ? -1 : 1); b.box(0.7, 1.0, 0.05, k % 3 === 1 ? 0x3a4048 : 0xffc878, TX + x, y, TZ - 3.53, 0, 0, 0, k % 3 === 1 ? {} : { b: true }); }
    // Umgang unter der Kanzel mit Geländer
    b.box(14.6, 0.35, 14.6, DK, TX, Y - 0.35, TZ); for (const [x, z, w, d] of [[0, -7.2, 14.6, 0.06], [0, 7.2, 14.6, 0.06], [-7.2, 0, 0.06, 14.6], [7.2, 0, 0.06, 14.6]]) { b.box(w, 0.06, d, 0xc8c8c0, TX + x, Y + 0.85, TZ + z); b.box(w, 0.04, d, 0xc8c8c0, TX + x, Y + 0.4, TZ + z); }
    for (let k = -7; k <= 7; k += 1.75) for (const s2 of [-1, 1]) { b.box(0.05, 0.9, 0.05, 0xc8c8c0, TX + k, Y + 0.4, TZ + s2 * 7.2); b.box(0.05, 0.9, 0.05, 0xc8c8c0, TX + s2 * 7.2, Y + 0.4, TZ + k); }
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) b.beam([TX + x * 0.7, Y - 3.5, TZ + z * 0.7], [TX + x * 1.4, Y - 0.4, TZ + z * 1.4], 0.18, DK);
    // Kanzel (innen begehbar, Boden auf Y)
    b.at(TX, Y, TZ, 0, () => { const H = 6, GL = 0xa8bccc, WD = 0x6a4a30, WD2 = 0x5a3a24;
      b.box(12, 0.2, 12, WD, 0, -0.1, 0, 0, 0, 0, { tex: 'fab', em: 0.16 }); b.floor(-5.9, 5.9, -5.9, 5.9, 0);
      P.rug(b, 0.6, 0.8, 4.2, 3.0, 0x7a2a22);
      // Brüstung: außen Beton, innen Holz; darüber Glas mit Sprossen, oben nach außen geneigt
      // Ostseite (+x) hat eine Tür auf den Umgang: Lücke von z 1.6 bis 2.8
      const DZ0 = 1.6, DZ1 = 2.8, DZm = (DZ0 + DZ1) / 2;
      for (const [x, z, w, d] of [[0, -H, 12, 0.2], [0, H, 12, 0.2], [-H, 0, 0.2, 12], [H, (DZ0 - 6) / 2, 0.2, DZ0 + 6], [H, (DZ1 + 6) / 2, 0.2, 6 - DZ1]]) { b.box(w, 1.0, d, CON, x, 0.5, z, 0, 0, 0, { tex: 'metal' }); const side = x === H; b.box(w > 1 ? 11.6 : 0.05, 0.9, w > 1 ? 0.05 : side ? d - 0.2 : 11.6, WD2, x * 0.975, 0.5, side ? z + (z < 0 ? 0.1 : -0.1) : z * 0.975, 0, 0, 0, { tex: 'fab', em: 0.15 }); }
      for (const [x, z, ry] of [[0, -H - 0.15, 0], [0, H + 0.15, PI], [-H - 0.15, 0, -PI / 2]]) b.at(x, 0, z, ry, () => { b.box(12.6, 2.7, 0.05, GL, 0, 2.35, 0, -0.14, 0, 0, { b: true, op: 0.22 }); for (let k = -6; k <= 6; k += 2) b.box(0.1, 2.75, 0.1, DK, k, 2.35, 0, -0.14, 0, 0); b.box(12.6, 0.12, 0.12, DK, 0, 1.0, 0.05); });
      b.at(H + 0.15, 0, 0, PI / 2, () => { for (const [a, c] of [[-6.3, -DZ1], [-DZ0, 6.3]]) { b.box(c - a, 2.7, 0.05, GL, (a + c) / 2, 2.35, 0, -0.14, 0, 0, { b: true, op: 0.22 }); b.box(c - a, 0.12, 0.12, DK, (a + c) / 2, 1.0, 0.05); }
        for (let k = -6; k <= 6; k += 2) if (k > -DZ1 - 0.1 && k < -DZ0 + 0.1) continue; else b.box(0.1, 2.75, 0.1, DK, k, 2.35, 0, -0.14, 0, 0);
        b.box(DZ1 - DZ0 + 0.1, 1.45, 0.05, GL, -DZm, 3.0, 0.2, -0.14, 0, 0, { b: true, op: 0.22 }); });
      for (const z of [DZ0 - 0.06, DZ1 + 0.06]) b.box(0.22, 2.35, 0.12, DK, H + 0.02, 1.17, z); b.box(0.22, 0.14, DZ1 - DZ0 + 0.24, DK, H + 0.02, 2.36, DZm); b.box(0.5, 0.04, DZ1 - DZ0, 0x5a5a58, H + 0.05, 0.02, DZm, 0, 0, 0, { tex: 'metal' });
      for (const [x, z, w, d] of [[0, -H, 12, 0.3], [0, H, 12, 0.3], [-H, 0, 0.3, 12], [H, (DZ0 - 6) / 2, 0.3, DZ0 + 6], [H, (DZ1 + 6) / 2, 0.3, 6 - DZ1]]) b.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
      // Umgang begehbar: Boden rundum, Geländer als Wand; Schwelle in der Tür
      const WY = -0.175; b.floor(-7.15, 7.15, -7.15, -6.0, WY); b.floor(-7.15, 7.15, 6.0, 7.15, WY); b.floor(-7.15, -6.0, -6.0, 6.0, WY); b.floor(6.0, 7.15, -6.0, 6.0, WY); b.floor(5.8, 6.3, DZ0, DZ1, 0);
      for (const [x0, x1, z0, z1] of [[-7.4, 7.4, -7.4, -7.15], [-7.4, 7.4, 7.15, 7.4], [-7.4, -7.15, -7.4, 7.4], [7.15, 7.4, -7.4, 7.4]]) b.solid(x0, x1, z0, z1);
      // Tür zum Umgang: Holz mit Fenster, Angel bei z 1.6, schwingt nach außen; zu Beginn geschlossen
      { const out = new THREE.Group(), inn = new THREE.Group(), db = Builder(), dw = DZ1 - DZ0; out.position.set(H + 0.02, 0, DZ0);
        db.box(0.07, 2.2, dw - 0.04, 0x5a3a22, 0, 1.12, dw / 2, 0, 0, 0, { tex: 'fab' }); for (const y of [0.35, 1.1]) db.box(0.09, 0.08, dw - 0.1, 0x3a2414, 0, y, dw / 2);
        db.box(0.02, 0.75, dw - 0.4, 0xa8bccc, 0.03, 1.65, dw / 2, 0, 0, 0, { b: true, op: 0.35 }); db.box(0.02, 0.75, dw - 0.4, 0xa8bccc, -0.03, 1.65, dw / 2, 0, 0, 0, { b: true, op: 0.35 }); db.box(0.09, 0.06, dw - 0.3, 0x3a2414, 0, 1.65, dw / 2);
        db.box(0.08, 0.04, 0.14, 0xc8a040, 0.07, 1.05, dw - 0.18); db.box(0.08, 0.04, 0.14, 0xc8a040, -0.07, 1.05, dw - 0.18); db.done(); inn.add(db.group); out.add(inn); b.add(out);
        TOWER.wdoor = { inn, k: 0, open: false }; b.solid(H - 0.2, H + 0.2, DZ0, DZ1); b.solids[b.solids.length - 1].dr = TOWER.wdoor; b.spot({ id: 'towerDoor', x: H - 0.8, z: DZm, label: 'open the door' }); b.spot({ id: 'towerDoor', x: H + 0.75, z: DZm, label: 'open the door' }); }
      // Decke und Dach
      b.box(12.4, 0.12, 12.4, 0x4a3424, 0, 3.72, 0, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.box(14.2, 0.45, 14.2, 0xe8edf2, 0, 4.0, 0); b.box(14.4, 0.5, 14.4, DK, 0, 3.72, 0);
      b.box(3, 1.4, 3, CON, 2, 4.9, 2); b.box(0.12, 6, 0.12, 0xc84a2a, -4, 7, 4); b.box(0.08, 4, 0.08, 0xd8d8d0, 4.5, 6, -4.5); b.box(1.6, 0.06, 0.06, 0xd8d8d0, 4.5, 7.6, -4.5);
      b.sph(0.3, 0xff2a1a, -4, 10.1, 4, 1, 1, 1, { b: true }); b.glow(0xff3322, 14, -4, 10.1, 4);
      sign(b, 'STILLHAVEN', 0, 0.5, -H - 0.12, PI, 5, 'yard');
      // Pult vorne (zum Vorfeld): Radarschirm, Funkgeräte, Streifenbrett, Mikrofon, Fernglas, Thermoskanne
      b.box(10.4, 0.9, 1.1, 0x3a3630, 0, 0.45, -H + 0.85, 0, 0, 0, { tex: 'metal', em: 0.1 }); b.box(10.6, 0.06, 1.25, WD, 0, 0.93, -H + 0.85, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.solid(-5.3, 5.3, -H + 0.2, -H + 1.45);
      b.box(0.9, 0.55, 0.7, 0x2a2e2a, -1.9, 1.24, -H + 0.8, -0.3, 0, 0); b.cyl(0.3, 0.3, 0.02, 20, 0x3aff7a, -1.9, 1.3, -H + 0.5, 1.27, 0, 0, { b: true }); b.box(0.02, 0.28, 0.005, 0xb8ffc8, -1.9, 1.36, -H + 0.49, 1.27, 0, 0.7, { b: true }); b.glow(0x5aff8a, 2.2, -1.9, 1.32, -H + 0.35);
      for (let k = 0; k < 3; k++) { const x = 0.6 + k * 0.9; b.box(0.8, 0.32, 0.5, 0x1e2022, x, 1.12, -H + 0.7, 0, 0, 0, { tex: 'metal' }); b.box(0.36, 0.08, 0.01, 0xffa850, x - 0.15, 1.16, -H + 0.44, 0, 0, 0, { b: true }); for (let q = 0; q < 3; q++) b.cyl(0.03, 0.03, 0.03, 8, 0xd8d0b0, x + 0.12 + q * 0.08, 1.08, -H + 0.44, PI / 2, 0, 0, { em: 0.3 }); }
      b.box(1.6, 0.04, 0.6, 0x2a2420, -3.8, 0.98, -H + 0.9, 0.2, 0, 0); for (let k = 0; k < 7; k++) b.box(0.2, 0.02, 0.5, [0xd8c860, 0x8ac0e0, 0xe8e0d0, 0xe0907a][k % 4], -4.5 + k * 0.23, 1.0, -H + 0.9, 0.2, 0, 0, { em: 0.25 });
      b.box(0.02, 0.4, 0.02, 0x2a2a2a, -0.6, 1.15, -H + 0.9); b.sph(0.05, 0x1a1a1a, -0.6, 1.36, -H + 0.85, 1.4, 1, 1);
      b.box(0.24, 0.1, 0.14, 0x1a1a1a, 3.6, 1.01, -H + 1.0, 0, 0.3, 0); b.cyl(0.05, 0.05, 0.26, 10, 0x2a5a3a, 4.2, 1.09, -H + 1.1, 0, 0, 0, { em: 0.15 }); P.mug(b, 4.45, 0.96, -H + 1.2, 0xe8e0d0); P.mug(b, -2.8, 0.96, -H + 1.25, 0xc8382a);
      // Arthurs Teller mit einem Stück Apfelkuchen (von Rebecca), Gabel daneben, ein Bissen fehlt
      { const cx = -1.2, cz = -H + 1.32; b.cyl(0.15, 0.13, 0.018, 16, 0xf2ece2, cx, 0.97, cz, 0, 0, 0, { em: 0.25 }); b.cyl(0.11, 0.11, 0.004, 16, 0xd8d0c4, cx, 0.981, cz, 0, 0, 0, { em: 0.2 });
        b.at(cx, 0.985, cz, 0.5, () => { const W0 = 0x8a5a2a;
          b.box(0.15, 0.055, 0.09, 0xe0b060, 0, 0.03, 0, 0, 0, 0, { em: 0.3 }); b.box(0.15, 0.012, 0.09, W0, 0, 0.004, 0, 0, 0, 0, { em: 0.25 }); b.box(0.016, 0.06, 0.09, W0, 0.075, 0.03, 0, 0, 0, 0, { em: 0.25 });
          b.box(0.15, 0.014, 0.092, 0xb8702e, 0, 0.062, 0, 0, 0, 0, { em: 0.3 }); for (let k = 0; k < 3; k++) b.box(0.03, 0.006, 0.08, 0xd89040, -0.05 + k * 0.045, 0.071, 0, 0, 0, 0.2, { em: 0.3 });
          b.box(0.045, 0.02, 0.05, 0xf8f4ec, -0.02, 0.078, 0.005, 0, 0, 0, { em: 0.35 });
          b.box(0.012, 0.004, 0.16, 0xc8c8c8, 0.02, 0.0, 0.1, 0, 0.3, 0); for (let k = -1; k <= 1; k++) b.box(0.003, 0.004, 0.03, 0xc8c8c8, 0.047 + k * 0.004, 0.0, 0.18, 0, 0.3, 0); });
        for (let k = 0; k < 4; k++) b.box(0.012, 0.006, 0.012, 0xc89050, cx + 0.05 - k * 0.03, 0.984, cz + 0.07 + (k % 2) * 0.02, 0, k, 0); }
      b.box(0.4, 0.03, 0.3, 0x5a2a1a, 2.9, 0.98, -H + 1.2, 0, 0.2, 0); b.box(0.38, 0.01, 0.28, 0xe8e0c8, 2.9, 1.0, -H + 1.2, 0, 0.2, 0, { em: 0.2 });
      // Seitenpult links mit Windmesser und Wetterkarte
      b.box(1.0, 0.9, 5, 0x3a3630, -H + 0.75, 0.45, -1.5, 0, 0, 0, { tex: 'metal', em: 0.1 }); b.box(1.15, 0.06, 5.2, WD, -H + 0.75, 0.93, -1.5, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.solid(-H + 0.2, -H + 1.3, -4.1, 1.1);
      for (const z of [-3, -2]) { b.cyl(0.16, 0.16, 0.08, 14, 0x1a1a1a, -H + 0.7, 1.12, z, 0, 0, PI / 2 - 0.4); b.cyl(0.13, 0.13, 0.02, 14, 0xf0e4c8, -H + 0.78, 1.15, z, 0, 0, PI / 2 - 0.4, { b: true }); }
      b.box(0.02, 0.6, 0.9, 0xe8e4d8, -H + 0.35, 1.5, 0, 0, 0, 0, { em: 0.25 }); b.box(0.025, 0.2, 0.3, 0x5a8ac0, -H + 0.34, 1.55, -0.1, 0, 0, 0, { em: 0.3 });
      // Stuhl des Controllers
      b.cyl(0.04, 0.04, 0.45, 6, 0x2a2a2a, -1.9, 0.23, -3.3); b.cyl(0.3, 0.3, 0.04, 5, 0x2a2a2a, -1.9, 0.03, -3.3); b.box(0.55, 0.1, 0.55, 0x5a3a2a, -1.9, 0.5, -3.3, 0, 0, 0, { tex: 'fab' });
      // gemütliche Ecke hinten links: Ofen, Kessel, Sessel, Regal, Pflanze, Kalender, Mantel am Haken
      P.heater(b, -4.9, 4.6); b.glow(0xff8a30, 2, -4.9, 0.6, 4.6); P.kettle(b, -4.9, 1.2, 4.6);
      P.chair(b, -3.6, 3.4, -PI * 0.2, 0x6a3a2a); b.box(0.5, 0.08, 0.5, 0x8a2a20, -3.6, 0.55, 3.4, 0, 0.5, 0, { tex: 'fab' });
      b.at(-2.2, 0, H - 0.4, 0, () => { b.box(1.4, 1.8, 0.35, WD2, 0, 0.9, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) b.box(0.12, 0.3, 0.24, [0x7a2a22, 0x2a4a6a, 0x5a6a3a, 0xc8b070][(k + r) % 4], -0.55 + k * 0.17, 0.35 + r * 0.55, -0.02, 0, 0, (k % 3 - 1) * 0.06, { em: 0.2 }); b.solid(-0.7, 0.7, -0.2, 0.2); });
      P.radio(b, -1.8, 1.82, H - 0.45, PI); b.glow(0xffb060, 1.4, -1.8, 1.95, H - 0.55);
      b.cyl(0.2, 0.15, 0.35, 8, 0x8a4a2a, -5.4, 0.18, -5.0 + 0.5, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 6; k++) b.box(0.05, 0.55, 0.15, 0x3a6a3a, -5.4 + Math.sin(k) * 0.1, 0.6, -4.5 + Math.cos(k) * 0.1, Math.sin(k * 2) * 0.4, k, 0, { em: 0.2 });
      b.box(0.5, 0.65, 0.02, 0xf0e8d8, 1.6, 1.6, H - 0.28, 0, 0, 0, { em: 0.25 }); b.box(0.5, 0.25, 0.021, 0x3a6a9a, 1.6, 1.75, H - 0.29, 0, 0, 0, { em: 0.2 });
      b.box(0.08, 0.08, 0.2, 0x2a2a2a, 3.0, 1.9, H - 0.35); b.box(0.5, 1.0, 0.18, 0x3a4a5a, 3.0, 1.35, H - 0.38, 0, 0, 0, { tex: 'fab' }); b.box(0.22, 0.2, 0.2, 0x7a3a22, 3.0, 2.0, H - 0.35, 0, 0, 0, { tex: 'fab' });
      P.clock(b, 0, 2.7, H - 0.25, PI);
      // Bewohnt: Arbeitstisch, Stühle, Papier überall, Kaffee, Heizstrahler, Kram
      let sd = 7; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, PAP = [0xf0ead8, 0xe8e0c8, 0xf4f0e4, 0xe0d8b8, 0xd8e0e8];
      const paper = (x, y, z, ry, tilt) => b.box(0.21, 0.004, 0.3, PAP[Math.floor(rr() * 5)], x, y, z, tilt || 0, ry, 0, { em: 0.3 });
      const stack = (x, y, z, n) => { for (let k = 0; k < n; k++) paper(x + (rr() - 0.5) * 0.03, y + k * 0.012, z + (rr() - 0.5) * 0.03, (rr() - 0.5) * 0.25); };
      const ball = (x, y, z) => b.sph(0.06, 0xe8e2d0, x, y + 0.05, z, 1, 0.85, 1.1, { em: 0.25 });
      // Arbeitstisch rechts, voll belegt
      b.at(4.5, 0, -0.6, 0, () => { b.box(1.4, 0.06, 2.5, WD, 0, 0.76, 0, 0, 0, 0, { tex: 'fab', em: 0.18 }); for (const [x, z] of [[-0.62, -1.15], [0.62, -1.15], [-0.62, 1.15], [0.62, 1.15]]) b.box(0.06, 0.74, 0.06, WD2, x, 0.37, z);
        stack(-0.3, 0.8, -0.8, 9); stack(0.35, 0.8, -0.3, 5); stack(-0.35, 0.8, 0.1, 3);
        b.box(0.5, 0.05, 0.34, 0x2a4a7a, -0.1, 0.81, 0.6, 0, 0.3, 0, { em: 0.15 }); b.box(0.46, 0.01, 0.3, 0xf0ead8, -0.1, 0.84, 0.6, 0, 0.3, 0, { em: 0.3 });
        P.mug(b, 0.35, 0.79, 0.35, 0x3a6a4a); b.cyl(0.05, 0.05, 0.002, 10, 0x5a3a1a, 0.15, 0.792, 0.75); b.cyl(0.05, 0.05, 0.002, 10, 0x5a3a1a, -0.4, 0.792, -0.1);
        b.cyl(0.13, 0.11, 0.02, 12, 0xe8e0d0, 0.3, 0.8, 1.0, 0, 0, 0, { em: 0.2 }); b.box(0.12, 0.03, 0.08, 0xc8904a, 0.28, 0.82, 1.0, 0, 0.4, 0, { em: 0.2 });
        b.box(0.22, 0.08, 0.18, 0x1a1a1a, -0.4, 0.83, 1.0); b.box(0.2, 0.03, 0.05, 0x2a2a2a, -0.4, 0.89, 0.96); b.box(0.04, 0.02, 0.5, 0x1a1a1a, -0.5, 0.78, 0.7, 0, 0.5, 0);
        b.box(0.12, 0.3, 0.12, 0x2a2a2a, 0.45, 0.94, -1.0, 0, 0, -0.3); b.cyl(0.05, 0.15, 0.15, 10, 0x8a2a20, 0.38, 1.12, -1.0, 0, 0, -0.8, { em: 0.2 }); b.glow(0xffc880, 1.2, 0.3, 1.0, -1.0);
        b.solid(-0.7, 0.7, -1.25, 1.25); });
      P.chair(b, 3.45, -1.0, -PI / 2 + 0.25, 0x5a3a2a); P.chair(b, 3.6, 0.35, -PI / 2 - 0.55, 0x4a3a30);
      b.at(3.6, 0, 0.35, -PI / 2 - 0.55, () => { b.box(0.52, 0.55, 0.1, 0x3a4a3a, 0, 0.78, 0.26, 0.15, 0, 0, { tex: 'fab' }); b.box(0.16, 0.5, 0.08, 0x3a4a3a, 0.3, 0.5, 0.2, 0, 0, 0.3, { tex: 'fab' }); });
      // zweiter Bürostuhl, weggerollt, mit Strickjacke
      b.at(0.9, 0, -3.2, 0.7, () => { b.cyl(0.04, 0.04, 0.45, 6, 0x2a2a2a, 0, 0.23, 0); b.cyl(0.3, 0.3, 0.04, 5, 0x2a2a2a, 0, 0.03, 0); b.box(0.55, 0.1, 0.55, 0x4a3024, 0, 0.5, 0, 0, 0, 0, { tex: 'fab' }); b.box(0.5, 0.55, 0.08, 0x4a3024, 0, 0.82, 0.25, 0, 0, 0, { tex: 'fab' }); b.box(0.56, 0.4, 0.12, 0x7a5a3a, 0, 0.86, 0.3, 0.2, 0, 0, { tex: 'fab' }); });
      // Pult: Papierstapel, lose Blätter, Zettel, noch mehr Tassen
      for (const [x, n] of [[-4.6, 6], [-0.9, 4], [2.2, 8], [4.9, 11]]) stack(x, 0.97, -H + 1.15, n);
      for (let k = 0; k < 3; k++) paper(-3.2 + k * 3.1, 0.966, -H + 0.95, 0.08 * (k - 1));
      for (let k = 0; k < 4; k++) b.box(0.07, 0.07, 0.003, [0xf0e060, 0xf0a0a0, 0xa0d8f0][k % 3], 0.4 + k * 0.12, 0.88, -H + 0.27, 0, 0, 0, { b: true });
      P.mug(b, 1.5, 0.96, -H + 1.25, 0x2a4a6a); P.mug(b, -4.1, 0.96, -H + 1.2, 0xe8e0d0); b.cyl(0.05, 0.05, 0.002, 10, 0x5a3a1a, 0.6, 0.962, -H + 1.2);
      stack(-H + 0.8, 0.97, -3.6, 7); stack(-H + 0.75, 0.97, 0.4, 4); P.mug(b, -H + 0.9, 0.96, -0.7, 0xc8a040);
      // Zettel an der Brüstung rechts und hinten
      b.box(0.03, 0.6, 1.6, 0x8a6a44, H - 0.33, 0.62, -2.6, 0, 0, 0, { tex: 'fab', em: 0.15 }); for (let k = 0; k < 5; k++) b.box(0.004, 0.2, 0.15, PAP[k % 5], H - 0.35, 0.7 - (k % 2) * 0.24, -3.2 + k * 0.3, 0, 0, 0, { em: 0.3 });
      // Papier auf dem Boden, Papierkorb mit Knüllbällen
      b.cyl(0.19, 0.15, 0.4, 10, 0x4a4e52, -0.5, 0.2, -4.2, 0, 0, 0, { tex: 'metal' }); for (const [x, z, y] of [[-0.5, -4.2, 0.34], [-0.42, -4.15, 0.36]]) ball(x, y, z);
      // Kabel quer über den Boden, Steckdosenleiste
      b.box(4, 0.015, 0.02, 0x1a1a1a, 1.4, 0.008, -4.5); b.box(0.3, 0.04, 0.07, 0xe8e0d0, 3.2, 0.02, -4.45, 0, 0, 0, { em: 0.2 });
      // Heizstrahler: einer am Pult für die Füße, ein hoher neben dem Tisch
      b.at(-3.1, 0, -3.9, 0.9, () => { b.box(0.5, 0.06, 0.25, 0x3a3a3a, 0, 0.03, 0); b.box(0.5, 0.45, 0.08, 0x8a8e90, 0, 0.3, -0.06, 0, 0, 0, { tex: 'metal' }); for (const y of [0.2, 0.3, 0.4]) b.box(0.42, 0.025, 0.025, 0xff7a2a, 0, y, 0.0, 0, 0, 0, { b: true }); for (let k = -2; k <= 2; k++) b.box(0.01, 0.42, 0.01, 0x3a3a3a, k * 0.09, 0.3, 0.04); b.glow(0xff6a20, 1.6, 0, 0.3, 0.25); });
      b.at(2.4, 0, -2.9, -0.6, () => { b.cyl(0.25, 0.28, 0.08, 10, 0x2a2a2a, 0, 0.04, 0); b.cyl(0.04, 0.04, 1.6, 6, 0x8a8e90, 0, 0.85, 0); b.cyl(0.35, 0.08, 0.2, 12, 0x9a9e9a, 0, 1.75, 0, 0, 0, 0, { tex: 'metal' }); b.cyl(0.09, 0.09, 0.2, 8, 0xff8a3a, 0, 1.55, 0, 0, 0, 0, { b: true }); b.glow(0xff7a30, 2.2, 0, 1.5, 0); b.solid(-0.25, 0.25, -0.25, 0.25); });
      // Kaffeeecke hinten: Theke mit Kaffeemaschine, Kanne, Tassen, Zucker, Keksdose
      b.at(0.4, 0, H - 0.6, 0, () => { b.box(1.6, 0.9, 0.6, WD2, 0, 0.45, 0, 0, 0, 0, { tex: 'fab', em: 0.14 }); b.box(1.7, 0.05, 0.66, 0x8a6a4a, 0, 0.92, 0, 0, 0, 0, { em: 0.18 });
        b.box(0.34, 0.42, 0.3, 0x1e1e1e, -0.45, 1.16, 0.05); b.box(0.26, 0.06, 0.24, 0x2a2a2a, -0.45, 0.97, -0.02); b.cyl(0.08, 0.09, 0.16, 10, 0x3a2414, -0.45, 1.06, -0.04, 0, 0, 0, { op: 0.75 }); b.box(0.04, 0.02, 0.02, 0xff3a2a, -0.35, 1.3, -0.11, 0, 0, 0, { b: true });
        for (let k = 0; k < 4; k++) P.mug(b, -0.05 + k * 0.14, 0.945, -0.1 + (k % 2) * 0.12, [0xe8e0d0, 0xc8382a, 0x3a6a4a, 0xc8a040][k]);
        b.cyl(0.07, 0.07, 0.12, 10, 0xe8e0d0, 0.55, 1.0, 0.1, 0, 0, 0, { em: 0.2 }); b.cyl(0.11, 0.11, 0.1, 12, 0x8a2a2a, 0.6, 0.99, -0.15, 0, 0, 0, { em: 0.2 }); b.cyl(0.115, 0.115, 0.02, 12, 0xc8a040, 0.6, 1.05, -0.15, 0, 0, 0, { em: 0.3 });
        b.box(0.3, 0.05, 0.22, 0x5a4a3a, 0.2, 0.97, 0.15, 0, 0.2, 0); b.solid(-0.8, 0.8, -0.3, 0.3); });
      // Sofatischchen am Sessel mit Zeitung und Keksen, Decke über dem Sessel
      b.cyl(0.35, 0.35, 0.04, 14, WD, -2.5, 0.55, 2.3, 0, 0, 0, { em: 0.18 }); b.cyl(0.04, 0.04, 0.55, 6, WD2, -2.5, 0.27, 2.3); b.solid(-2.85, -2.15, 1.95, 2.65);
      b.box(0.4, 0.01, 0.3, 0xd8d0c0, -2.45, 0.575, 2.25, 0, 0.5, 0, { em: 0.25 }); b.box(0.2, 0.011, 0.3, 0xc8c0b0, -2.6, 0.58, 2.4, 0, 0.9, 0, { em: 0.25 }); P.mug(b, -2.3, 0.57, 2.45, 0xc8382a);
      b.cyl(0.1, 0.1, 0.01, 10, 0xe8e0d0, -2.65, 0.575, 2.1, 0, 0, 0, { em: 0.2 }); for (let k = 0; k < 3; k++) b.cyl(0.03, 0.03, 0.01, 8, 0xc89050, -2.68 + k * 0.03, 0.585 + k * 0.008, 2.1, 0, 0, 0, { em: 0.2 });
      b.at(-3.6, 0, 3.4, -PI * 0.2, () => { b.box(0.5, 0.6, 0.06, 0x7a2a22, 0.05, 0.72, 0.26, -0.2, 0, 0.1, { tex: 'fab' }); b.box(0.36, 0.04, 0.45, 0x2a4a3a, 0.05, 0.08, -0.35, 0, 0, 0, { tex: 'fab' }); });
      // Zugestellt, aber ordentlich: Ordnerregal, zweiter Aktenschrank, Kühlschrank, Stehlampe, Garderobe, Kartons, Pflanzen
      b.at(-H + 0.35, 0, 3.0, PI / 2, () => { b.box(1.6, 0.9, 0.4, WD2, 0, 0.45, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) b.box(0.08, 0.34, 0.28, [0x2a4a7a, 0x7a2a22, 0x3a5a3a, 0x2a2a2a][(k + r * 2) % 4], -0.68 + k * 0.17, 0.24 + r * 0.42, 0.0, 0, 0, 0, { em: 0.2 }); b.solid(-0.8, 0.8, -0.22, 0.22); });
      b.at(1.75, 0, H - 0.4, 0, () => { b.box(0.6, 0.85, 0.55, 0xe8e4d8, 0, 0.43, 0, 0, 0, 0, { em: 0.15 }); b.box(0.03, 0.3, 0.03, 0x8a8e90, 0.24, 0.55, -0.28); P.mug(b, -0.1, 0.86, 0, 0x2a4a6a); b.cyl(0.05, 0.05, 0.2, 8, 0x3a6a3a, 0.12, 0.95, 0.05, 0, 0, 0, { em: 0.2 }); b.solid(-0.3, 0.3, -0.28, 0.28); });
      b.at(2.5, 0, H - 0.45, 0, () => { b.cyl(0.02, 0.02, 1.8, 6, 0x3a2a1e, 0, 0.9, 0); for (const a of [0, 2.1, 4.2]) b.box(0.03, 0.03, 0.25, 0x3a2a1e, Math.sin(a) * 0.1, 1.7, Math.cos(a) * 0.1, 0.6, a, 0); b.box(0.45, 0.8, 0.16, 0x5a3a2a, 0, 1.25, 0.12, 0.1, 0, 0, { tex: 'fab' }); b.cyl(0.13, 0.11, 0.12, 10, 0x2a3a4a, 0.05, 1.82, 0, 0, 0, 0, { tex: 'fab' }); b.solid(-0.2, 0.2, -0.2, 0.25); });
      b.at(-4.6, 0, 1.8, 0, () => { b.cyl(0.15, 0.18, 0.05, 10, 0x2a2a2a, 0, 0.03, 0); b.cyl(0.02, 0.02, 1.5, 6, 0x3a3a3a, 0, 0.78, 0); b.cyl(0.14, 0.24, 0.3, 10, 0xe8d8b0, 0, 1.6, 0, 0, 0, 0, { em: 0.5 }); b.glow(0xffc070, 1.8, 0, 1.55, 0); });
      for (const [x, z] of [[5.35, -4.15], [-0.9, H - 0.4]]) { b.cyl(0.18, 0.14, 0.32, 8, 0x8a4a2a, x, 0.16, z, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 7; k++) b.box(0.05, 0.5, 0.14, 0x3a6a3a, x + Math.sin(k * 1.3) * 0.09, 0.55, z + Math.cos(k * 1.3) * 0.09, Math.sin(k * 2) * 0.35, k, 0, { em: 0.2 }); }
      P.crate(b, 5.3, 5.1, 0.55, 0xa0804a); b.solid(5.0, 5.6, 4.8, 5.4);
      b.at(5.35, 0, -2.6, -PI / 2, () => { b.box(0.6, 1.2, 0.6, 0x6a7068, 0, 0.6, 0, 0, 0, 0, { tex: 'metal' }); for (const y of [0.3, 0.6, 0.9]) b.box(0.14, 0.03, 0.02, 0xc8c8c0, 0, y + 0.1, -0.31); b.box(0.3, 0.12, 0.22, 0x2a4a7a, 0, 1.26, 0, 0, 0.2, 0, { em: 0.15 }); b.solid(-0.3, 0.3, -0.3, 0.3); });
      // Kartons und Aktenschrank mit halb offener Schublade
      P.crate(b, 5.3, 4.2, 0.6, 0xa0804a); P.crate(b, 5.3, 4.25, 0.5, 0x9a7a44, 0.48); b.solid(5.0, 5.6, 3.9, 4.55);
      b.at(5.35, 0, -3.3, -PI / 2, () => { b.box(0.6, 1.2, 0.6, 0x6a7068, 0, 0.6, 0, 0, 0, 0, { tex: 'metal' }); for (const y of [0.3, 0.6, 0.9]) b.box(0.14, 0.03, 0.02, 0xc8c8c0, 0, y + 0.1, -0.31); stack(0, 1.21, 0, 6); b.solid(-0.3, 0.3, -0.3, 0.3); });

      b.box(1.8, 0.02, 1.8, 0x0a0a0a, 4.3, 0.01, 4.3); for (let k = 0; k < 5; k++) b.box(1.6, 0.06, 0.3, 0x4a4e52, 4.3, -0.3 - k * 0.3, 3.6 + k * 0.32);
      for (const [x, z, w, d] of [[3.4, 4.3, 0.05, 1.8], [4.3, 3.4, 1.8, 0.05]]) { b.box(w, 0.05, d, 0xc8b030, x, 1.0, z); b.box(w, 0.05, d, 0xc8b030, x, 0.5, z); }
      for (const [x, z] of [[3.4, 3.4], [3.4, 5.2], [5.2, 3.4]]) b.box(0.06, 1.0, 0.06, 0xc8b030, x, 0.5, z);
      b.solid(3.4, 5.9, 3.4, 5.9);
      // Licht: dickes, warmes Licht von zwei Hängelampen, Schreibtischlampe, Glut
      for (const [x, z] of [[-1.5, -2.2], [1.8, 1.8], [-3.6, 3.6]]) { b.box(0.02, 0.6, 0.02, 0x2a2a2a, x, 3.36, z); b.cyl(0.1, 0.42, 0.3, 10, 0x2a4a2a, x, 2.95, z, 0, 0, 0, { em: 0.1 }); b.sph(0.11, 0xffd890, x, 2.82, z, 1, 0.8, 1, { b: true }); b.glow(0xffb060, 2.6, x, 2.7, z); }
      b.box(11.6, 0.02, 11.6, 0xffc890, 0, 3.65, 0, 0, 0, 0, { em: 0.55 });   // warm angestrahlte Decke
      b.box(0.12, 0.35, 0.12, 0x2a2a2a, 1.8, 1.1, -H + 1.2, 0, 0, 0.3); b.cyl(0.05, 0.14, 0.14, 10, 0x2a5a3a, 1.9, 1.3, -H + 1.2, 0, 0, 0.6, { em: 0.15 }); b.glow(0xffd8a0, 1.4, 1.95, 1.2, -H + 1.2);
      b.spot({ id: 'towerDown', x: 3.1, z: 3.2, label: 'go down the stairs' });
      for (const [x, z, lx, lz, lab] of [[3.45, -1.0, 4.5, -1.0, 'sit at the table'], [3.6, 0.35, 4.5, 0.35, 'sit at the table'], [-3.6, 3.4, -1, 0.5, 'sit in the armchair'], [0.9, -3.2, 0.9, -6, 'sit at the console']]) b.spot({ id: 'seat', x, z, seat: [TX + x, TZ + z], look: [TX + lx, TZ + lz], sy: Y, label: lab });
    });
    b.spot({ id: 'towerUp', x: TOWER.door[0], z: TOWER.door[1], label: 'climb the tower stairs' });
  }

  // Stillhavens Crew Café: Blockhütte mit Veranda, Kamin, Theke mit Kuchen, drei Tischen; innen begehbar
  const CAFE = { x: -296, z: 262, ry: Math.PI, reb: [6.4, -2.2], guests: [], seats: [] };
  function triGeo(len, w, h) {   // Dreiecksprisma entlang x: Giebel
    const a = len / 2, c = w / 2, v = [[-a, 0, -c], [-a, 0, c], [-a, h, 0], [a, 0, -c], [a, 0, c], [a, h, 0]], f = [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 3, 4], [0, 4, 1]], pos = [];
    for (const t of f) for (const i of t) pos.push(...v[i]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
  function cafe(b) {
    const C = CAFE, LOG = 0x6a4428, LOG2 = 0x5a3820, ST = 0x7a7670, WD = 0x8a5a34, WD2 = 0x6a4228; C.guests = []; C.seats = [];
    const s0 = b.solids.length;
    b.at(C.x, 0, C.z, C.ry, () => { const W = 8, D = 6, H = 3.0;
      // Fundament und Dielenboden
      b.box(2 * W + 0.6, 0.35, 2 * D + 0.6, ST, 0, -0.12, 0, 0, 0, 0, { tex: 'metal' }); b.box(2 * W - 0.4, 0.04, 2 * D - 0.4, 0x7a4e2c, 0, 0.06, 0, 0, 0, 0, { tex: 'fab', em: 0.2 }); b.floor(-W + 0.2, W - 0.2, -D + 0.2, D + 2.2, 0.08);
      for (let k = -W + 1; k < W; k += 1.1) b.box(0.02, 0.045, 2 * D - 0.5, 0x4a2e18, k, 0.07, 0);
      // Blockwände: liegende Stämme, an den Ecken überstehend; vorne Türöffnung
      for (let i = 0; i < 8; i++) { const y = 0.5 + i * 0.36, col = i % 2 ? LOG : LOG2;
        for (const z of [-D, D]) { if (z === D && y < 2.5) { b.cyl(0.19, 0.19, W - 1, 7, col, -(W + 1) / 2, y, z, 0, 0, PI / 2, { tex: 'fab' }); b.cyl(0.19, 0.19, W - 1, 7, col, (W + 1) / 2, y, z, 0, 0, PI / 2, { tex: 'fab' }); }
          else b.cyl(0.19, 0.19, 2 * W + 0.8, 7, col, 0, y, z, 0, 0, PI / 2, { tex: 'fab' }); }
        for (const x of [-W, W]) b.cyl(0.19, 0.19, 2 * D + 0.8, 7, col, x, y + 0.18, 0, PI / 2, 0, 0, { tex: 'fab' }); }
      for (const [x0, x1, z0, z1] of [[-W - 0.3, W + 0.3, -D - 0.3, -D + 0.25], [-W - 0.3, -1, D - 0.25, D + 0.3], [1, W + 0.3, D - 0.25, D + 0.3], [-W - 0.3, -W + 0.25, -D, D], [W - 0.25, W + 0.3, -D, D]]) b.solid(x0, x1, z0, z1);
      // Giebeldach mit Schnee, Innendecke, Balken
      b.geo(triGeo(2 * W + 0.8, 2 * D + 0.8, 2.6), LOG, { tex: 'fab' }, 0, H + 0.35, 0);
      for (const s2 of [-1, 1]) { b.box(2 * W + 1.8, 0.22, D + 1.6, 0x3a2a22, 0, H + 1.7, s2 * (D + 0.9) / 2, s2 * 0.42, 0, 0, { tex: 'fab' }); b.box(2 * W + 1.6, 0.14, D + 1.3, 0xeef2f6, 0, H + 1.86, s2 * (D + 0.9) / 2 - s2 * 0.06, s2 * 0.42, 0, 0); }
      const HX0 = 6.7, HX1 = 7.7, HZ0 = 0.6, HZ1 = 1.6;   // Luke zum Dachboden
      for (const [x0, x1, z0, z1] of [[-W + 0.2, HX0, -D + 0.2, D - 0.2], [HX0, W - 0.2, -D + 0.2, HZ0], [HX0, W - 0.2, HZ1, D - 0.2], [HX1, W - 0.2, HZ0, HZ1]]) b.box(x1 - x0, 0.08, z1 - z0, 0x5a3a22, (x0 + x1) / 2, H + 0.3, (z0 + z1) / 2, 0, 0, 0, { tex: 'fab', em: 0.18 });
      for (const [x, z, w, d] of [[HX0, (HZ0 + HZ1) / 2, 0.1, HZ1 - HZ0 + 0.1], [(HX0 + HX1) / 2, HZ0, HX1 - HX0, 0.1], [(HX0 + HX1) / 2, HZ1, HX1 - HX0, 0.1]]) b.box(w, 0.16, d, 0x3a2414, x, H + 0.3, z); for (let k = -W + 2; k < W; k += 3) b.box(0.22, 0.26, 2 * D - 0.4, 0x4a2e18, k, H + 0.14, 0, 0, 0, 0, { tex: 'fab' });
      // Kamin aus Feldstein, außen hoch bis übers Dach
      b.box(1.6, 7.4, 1.2, ST, -4.5, 3.7, -D - 0.5, 0, 0, 0, { tex: 'metal' }); b.box(1.8, 0.2, 1.4, 0x5a5650, -4.5, 7.5, -D - 0.5);
      b.at(-4.5, 0, -D + 0.6, 0, () => { b.box(2.8, 2.2, 0.9, ST, 0, 1.4, -0.1, 0, 0, 0, { tex: 'metal' }); b.box(1.5, 1.0, 0.5, 0x141010, 0, 0.95, 0.2); b.box(3.2, 0.14, 1.1, WD2, 0, 2.5, 0.1, 0, 0, 0, { tex: 'fab' });
        for (const x of [-0.3, 0.2]) b.cyl(0.09, 0.09, 0.9, 6, 0x5a3420, x, 0.58, 0.3, 0, 0.5 + x, PI / 2); b.box(0.9, 0.4, 0.2, 0xff8a30, 0, 0.75, 0.3, 0, 0, 0, { b: true }); b.glow(0xff7a2a, 3.2, 0, 0.9, 0.7); b.glow(0xffa050, 8, 0, 1.2, 1.2);
        for (const x of [-1.2, 1.1]) { b.cyl(0.04, 0.04, 0.2, 6, 0xf0e8d0, x, 2.67, 0.1); b.glow(0xffd890, 0.5, x, 2.85, 0.1); } P.mug(b, -0.4, 2.57, 0.1, 0xc8382a); P.mug(b, 0.5, 2.57, 0.15, 0xe8e0d0); P.clock(b, 0, 3.0, 0.2, 0);
        b.solid(-1.4, 1.4, -0.6, 0.45); b.lamp(0, 1.2, 1.2);
        // Katze schläft vor dem Feuer
        b.sph(0.22, 0x3a2e28, 0.9, 0.45, 1.1, 1.4, 0.7, 1); b.sph(0.12, 0x3a2e28, 1.2, 0.5, 1.05); for (const sx of [-1, 1]) b.box(0.04, 0.07, 0.04, 0x3a2e28, 1.24 + sx * 0.05, 0.6, 1.05); });
      P.rug(b, -4.5, -2.6, 3.4, 2.2, 0x8a2a22);
      // Fenster mit Sprossen (warm, außen und innen)
      const win = (x, z, ry) => b.at(x, 0, z, ry, () => { for (const o of [0.28, -0.28]) { b.box(1.4, 1.1, 0.04, 0xffc27a, 0, 1.75, o, 0, 0, 0, { b: true }); b.box(1.56, 0.08, 0.1, WD2, 0, 1.18, o); b.box(1.56, 0.08, 0.1, WD2, 0, 2.32, o); b.box(0.06, 1.1, 0.06, WD2, 0, 1.75, o); b.box(1.4, 0.05, 0.06, WD2, 0, 1.75, o); }
        b.box(0.3, 1.2, 0.05, 0x2a4a6a, -0.88, 1.75, 0.3); b.box(0.3, 1.2, 0.05, 0x2a4a6a, 0.88, 1.75, 0.3); b.box(1.7, 0.1, 0.35, 0xeef2f6, 0, 1.16, 0.45); });
      win(-5, D, 0); win(4.5, D, 0); win(-W, -2, -PI / 2); win(-W, 2.5, -PI / 2); win(W, 3.2, PI / 2); win(1.5, -D, PI);
      // Veranda (das Dach hängt ein wenig schief), Laterne, Schild, Bank, Brennholz, Tafel
      b.at(0, 0, D, 0, () => { b.box(5, 0.12, 2.4, WD2, 0, 0.03, 1.2, 0, 0, 0, { tex: 'fab' }); for (const x of [-2.3, 2.3]) b.box(0.22, 2.7, 0.22, LOG, x, 1.55, 2.2, 0, 0, x > 0 ? 0.03 : 0);
        b.box(5.6, 0.16, 2.9, 0x3a2a22, 0, 2.98, 1.3, 0.18, 0, 0.02, { tex: 'fab' }); b.box(5.4, 0.1, 2.7, 0xeef2f6, 0, 3.1, 1.26, 0.18, 0, 0.02);
        b.box(0.3, 0.42, 0.3, 0x2a2a2a, 2.05, 2.25, 0.45); b.box(0.2, 0.28, 0.2, 0xffd08a, 2.05, 2.22, 0.45, 0, 0, 0, { b: true }); b.box(0.04, 0.5, 0.04, 0x2a2a2a, 2.05, 2.7, 0.45); b.glow(0xffc070, 4, 2.05, 2.2, 0.7);
        b.box(3.36, 0.94, 0.08, LOG2, 0, 2.62, 0.26, 0, 0, 0, { tex: 'fab' }); sign(b, 'CREW CAFE', 0, 2.62, 0.305, 0, 3.2, 'wood');   // Schrift liegt bündig auf dem Brett
        for (const x of [-1.5, 1.5]) b.box(0.05, 0.22, 0.05, 0x2a2a2a, x, 3.18, 0.26);
        b.box(1.8, 0.08, 0.42, WD, 3.4, 0.62, 1.2, 0, PI / 2, 0); b.box(1.8, 0.45, 0.06, WD, 3.62, 0.9, 1.2, 0, PI / 2, 0);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) b.cyl(0.14, 0.14, 1.0, 6, 0x6a4428, -3.6 + k * 0.3 + r * 0.15, 0.38 + r * 0.26, 1.2, PI / 2, 0, 0);
        b.at(-1.8, 0, 3.3, 0.5, () => { b.box(0.7, 0.95, 0.05, 0x1a1a1a, 0, 0.6, 0.1, -0.25, 0, 0); b.box(0.7, 0.95, 0.05, 0x1a1a1a, 0, 0.6, -0.1, 0.25, 0, 0); for (const sd of [1, -1]) { const tz = (y) => sd * (0.1 + 0.03 + (0.6 - y) * Math.tan(0.25));   // Tafelfläche liegt genau auf dem schrägen Brett
          b.box(0.58, 0.74, 0.012, 0x24342a, 0, 0.62, tz(0.62), -0.25 * sd, 0, 0, { em: 0.2 }); b.box(0.66, 0.05, 0.03, 0x6a4428, 0, 1.0, tz(1.0), -0.25 * sd, 0, 0); b.box(0.66, 0.05, 0.03, 0x6a4428, 0, 0.24, tz(0.24), -0.25 * sd, 0, 0);
          for (let k = 0; k < 4; k++) { const y = 0.86 - k * 0.12; b.box(0.3 + (k % 2) * 0.12, 0.028, 0.004, 0xe8e8dc, -0.05 * sd, y, tz(y) + sd * 0.009, -0.25 * sd, 0, 0, { em: 0.5 }); } } }); });
      // Theke mit Kuchenglocke, Kaffeekessel, Kasse, Gläser; Regal dahinter
      b.at(5.0, 0, -2.2, 0, () => { b.box(1.0, 1.05, 5.4, WD2, 0, 0.82, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.box(1.25, 0.07, 5.6, 0x9a6a40, 0, 1.38, 0, 0, 0, 0, { em: 0.22 }); b.solid(-0.5, 0.5, -2.7, 2.7);
        b.cyl(0.2, 0.2, 0.03, 14, 0xe8e0d0, 0, 1.44, -1.6, 0, 0, 0, { em: 0.25 }); b.cyl(0.17, 0.17, 0.12, 14, 0xc89050, 0, 1.52, -1.6, 0, 0, 0, { em: 0.3 }); b.box(0.15, 0.13, 0.16, 0xf0e0c0, 0.08, 1.52, -1.52, 0, 0.3, 0, { em: 0.25 });
        b.sph(0.26, 0xd8e8f0, 0, 1.46, -1.6, 1, 0.9, 1, { b: true, op: 0.25 });
        b.cyl(0.16, 0.16, 0.2, 12, 0x3a2414, 0, 1.5, -0.4, 0, 0, 0, { em: 0.15 }); b.cyl(0.19, 0.19, 0.03, 12, 0xc89050, 0, 1.6, -0.4, 0, 0, 0, { em: 0.2 });   // Pie
        b.cyl(0.18, 0.2, 0.6, 10, 0x9aa0a0, 0, 1.72, 0.8, 0, 0, 0, { tex: 'metal' }); b.box(0.06, 0.06, 0.12, 0x2a2a2a, -0.2, 1.55, 0.8); b.glow(0xffe0b0, 0.6, 0, 2.1, 0.8);
        for (let k = 0; k < 5; k++) P.mug(b, 0.1 - (k % 2) * 0.18, 1.41, 1.5 + k * 0.16, [0xe8e0d0, 0xc8382a, 0x3a6a4a, 0xc8a040, 0x2a4a6a][k]);
        b.box(0.35, 0.25, 0.3, 0x3a3a3a, 0.05, 1.54, 2.3); b.box(0.3, 0.02, 0.2, 0xe8e0c8, 0.05, 1.68, 2.3, 0, 0, 0, { em: 0.2 });
        P.radio(b, 0.1, 1.4, 2.55, -PI / 2); });
      b.box(0.02, 0.5, 0.02, 0x2a2a2a, 5.6, H - 0.25, -2.2); b.cyl(0.08, 0.28, 0.2, 10, 0x6a2a1e, 5.6, H - 0.55, -2.2, 0, 0, 0, { em: 0.15 }); b.sph(0.08, 0xffd890, 5.6, H - 0.65, -2.2, 1, 0.8, 1, { b: true }); b.glow(0xffb060, 1.8, 5.6, H - 0.75, -2.2); b.lamp(5.9, H - 0.8, -2.2);
      b.at(W - 0.35, 0, -2.2, -PI / 2, () => { for (const y of [1.3, 1.9, 2.5]) { b.box(4.6, 0.06, 0.4, WD, 0, y, 0, 0, 0, 0, { em: 0.18 }); for (let k = 0; k < 11; k++) { const c = [0xc8a040, 0x8a3a2a, 0x5a7a3a, 0xe8e0c8, 0x3a5a7a][(k + y * 3 | 0) % 5]; b.cyl(0.08, 0.08, 0.22 + (k % 3) * 0.05, 8, c, -2.1 + k * 0.42, y + 0.15, 0, 0, 0, 0, { em: 0.25 }); } } });
      // Tafel mit Tageskarte
      b.box(1.5, 1.0, 0.05, 0x1e2a1e, W - 0.2, 2.1, 4.9, 0, -PI / 2, 0, { em: 0.15 }); for (let k = 0; k < 4; k++) b.box(0.005, 0.03, 0.6 + (k % 2) * 0.4, 0xf0f0e0, W - 0.24, 2.35 - k * 0.18, 4.9, 0, 0, 0, { b: true });
      // Tische mit Stühlen (Gäste und freie Plätze)
      const table = (x, z, chairs) => { b.cyl(0.55, 0.55, 0.05, 12, WD, x, 0.98, z, 0, 0, 0, { tex: 'fab', em: 0.2 }); b.cyl(0.06, 0.06, 0.66, 6, WD2, x, 0.64, z); b.cyl(0.32, 0.32, 0.04, 8, WD2, x, 0.32, z); b.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45);
        b.cyl(0.04, 0.05, 0.12, 6, 0xf0e8d0, x, 1.06, z); b.glow(0xffd080, 0.9, x, 1.2, z); b.box(0.25, 0.01, 0.18, 0xe8e0d0, x + 0.2, 1.01, z - 0.1, 0, 0.4, 0, { em: 0.2 });
        for (const [a, g] of chairs) { const cx = x + Math.sin(a) * 0.95, cz = z + Math.cos(a) * 0.95, ry = Math.atan2(x - cx, z - cz) + PI; P.chair(b, cx, cz, ry, 0x5a3a24);
          const rec = [cx, cz, Math.atan2(x - cx, z - cz)]; if (g) C.guests.push(rec.concat([g])); else C.seats.push(rec.concat([x, z])); } };
      table(-3.2, 2.6, [[PI * 0.5, 'pilot'], [-PI * 0.5, 0], [PI, 0]]);
      table(0.6, -2.2, [[0, 'mech'], [PI, 0], [PI * 0.5, 0]]);
      table(-4.6, -1.2, [[PI * 0.3, 'tea'], [-PI * 0.7, 0]]);
      // Hängelampen, Lichterkette, Bilder, Pflanzen, Garderobe
      for (const [x, z] of [[-3.2, 2.6], [0.6, -2.2], [3.2, 2.4]]) { b.box(0.02, 0.6, 0.02, 0x2a2a2a, x, H - 0.0, z); b.cyl(0.08, 0.32, 0.24, 10, 0x2a3a2a, x, H - 0.36, z, 0, 0, 0, { em: 0.1 }); b.sph(0.09, 0xffd890, x, H - 0.48, z, 1, 0.8, 1, { b: true }); b.glow(0xffb060, 2.4, x, H - 0.6, z); b.lamp(x, H - 0.6, z); }
      for (let k = 0; k < 14; k++) { const t = k / 13, x = -W + 0.6 + t * (2 * W - 1.2), y = H + 0.05 - Math.sin(t * PI * 3) * 0.2; b.glow([0xffd08a, 0xff9a7a, 0xa8d8ff][k % 3], 0.35, x, y, D - 0.5); }
      for (const [x, y, w, h2, c] of [[-1.5, 1.9, 0.6, 0.45, 0x5a7a9a], [-0.6, 2.1, 0.4, 0.5, 0x9a6a4a], [-6.6, 2.0, 0.7, 0.5, 0x6a8a6a]]) { b.box(w + 0.08, h2 + 0.08, 0.04, 0x3a2414, x, y, -D + 0.3); b.box(w, h2, 0.045, c, x, y, -D + 0.29, 0, 0, 0, { em: 0.25 }); }
      for (const [x, z] of [[-7.3, 5.3], [3.0, -5.3]]) { b.cyl(0.2, 0.16, 0.38, 8, 0x8a4a2a, x, 0.5, z, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 7; k++) b.box(0.06, 0.6, 0.16, 0x3a6a3a, x + Math.sin(k * 1.3) * 0.1, 0.95, z + Math.cos(k * 1.3) * 0.1, Math.sin(k * 2) * 0.4, k, 0, { em: 0.2 }); }
      b.at(2.2, 0.3, D - 0.5, 0, () => { b.cyl(0.03, 0.03, 1.8, 6, 0x3a2a1e, 0, 0.9, 0); b.box(0.45, 0.8, 0.16, 0x7a3a2a, 0.12, 1.25, 0.05, 0.1, 0.4, 0, { tex: 'fab' }); b.box(0.4, 0.7, 0.14, 0x3a4a5a, -0.12, 1.3, -0.05, -0.1, -0.5, 0, { tex: 'fab' }); });
      b.glow(0xffb060, 10, 0, 2.2, 0);
      // Eingangstür: Angel links, schwingt nach innen; zu Beginn geschlossen
      { const out = new THREE.Group(), inn = new THREE.Group(), db = Builder(); out.position.set(-1, 0, D);
        db.box(1.98, 2.3, 0.09, 0x4a2a16, 0.99, 1.24, 0, 0, 0, 0, { tex: 'fab' }); for (const y of [0.6, 1.9]) db.box(1.9, 0.12, 0.11, 0x3a2010, 0.99, y, 0); db.box(0.08, 1.4, 0.11, 0x3a2010, 0.99, 1.25, 0, 0, 0, 0.62);
        db.box(0.6, 0.5, 0.02, 0xffc27a, 0.99, 1.75, 0.06, 0, 0, 0, { b: true }); db.box(0.6, 0.5, 0.02, 0xffc27a, 0.99, 1.75, -0.06, 0, 0, 0, { b: true }); db.box(0.66, 0.05, 0.13, 0x3a2010, 0.99, 1.75, 0);
        db.sph(0.045, 0xc8a040, 1.8, 1.1, 0.08); db.sph(0.045, 0xc8a040, 1.8, 1.1, -0.08); db.done(); inn.add(db.group); out.add(inn); b.add(out);
        C.door = { inn, k: 0, open: false }; b.spot({ id: 'cafeDoor', x: 0, z: D + 0.9, label: 'open the door' }); b.spot({ id: 'cafeDoor', x: 0, z: D - 0.9, label: 'open the door' }); }
      b.spot({ id: 'cat', x: -3.6, z: -4.2, label: 'pet the cat' });
      // Leiter zum Dachboden, hinter der Theke an der Wand
      P.ladder(b, 7.15, (HZ0 + HZ1) / 2, -PI / 2, 3.45); b.solid(6.85, 7.8, HZ0 + 0.1, HZ1 - 0.1); b.spot({ id: 'cafeUp', x: 6.35, z: (HZ0 + HZ1) / 2, label: 'climb up to the attic', yr: 1.6 });
      C.up = [6.1, 0.0]; C.down = [6.2, 2.1];
      // Dachboden: Rebeccas Zimmer unter dem Giebel
      b.at(0, H + 0.34, 0, 0, () => { const K = 2.35, PL = 0x7a5232, PL2 = 0x6a4428;
        b.box(2 * W - 0.5, 0.04, 2 * K + 0.3, PL, 0, 0.0, 0, 0, 0, 0, { tex: 'fab', em: 0.2 }); for (let k = -W + 1; k < W; k += 0.9) b.box(0.02, 0.045, 2 * K + 0.2, 0x4a2e18, k, 0.005, 0);
        for (const [x0, x1, z0, z1] of [[-W + 0.3, HX0, -K, K], [HX0, W - 0.3, -K, HZ0], [HX0, W - 0.3, HZ1, K]]) b.floor(x0, x1, z0, z1, 0.02);
        // Kniestock, Sparren, First
        for (const s2 of [-1, 1]) { b.box(2 * W - 0.5, 1.55, 0.08, PL2, 0, 0.78, s2 * (K + 0.1), 0, 0, 0, { tex: 'fab', em: 0.16 }); b.solid(-W, W, s2 > 0 ? K - 0.05 : -K - 0.35, s2 > 0 ? K + 0.35 : -K + 0.05, -0.2, 2.6); }
        for (const x of [-W + 0.35, W - 0.35]) b.solid(x - 0.3, x + 0.3, -K, K, -0.2, 2.6);
        for (let k = -6; k <= 6; k += 2) for (const s2 of [-1, 1]) b.beam([k, 2.5, 0], [k, 1.62, s2 * (K + 0.1)], 0.07, 0x4a2e18);
        b.box(2 * W - 0.4, 0.14, 0.14, 0x4a2e18, 0, 2.5, 0); for (const s2 of [-1, 1]) b.box(2 * W - 0.5, 0.05, 2.5, 0x6a4a2c, 0, 2.07, s2 * 1.2, s2 * 0.386, 0, 0, { tex: 'fab', em: 0.14 });
        // Geländer um die Luke
        for (const [x, z, w, d] of [[HX0 - 0.05, (HZ0 + HZ1) / 2, 0.06, HZ1 - HZ0 + 0.1], [(HX0 + HX1) / 2, HZ1 + 0.05, HX1 - HX0, 0.06]]) { b.box(w, 0.05, d, 0x5a3a22, x, 0.9, z); b.box(w, 0.05, d, 0x5a3a22, x, 0.45, z); }
        for (const [x, z] of [[HX0 - 0.05, HZ0], [HX0 - 0.05, HZ1 + 0.05], [HX1, HZ1 + 0.05]]) b.box(0.06, 0.95, 0.06, 0x5a3a22, x, 0.47, z);
        b.solid(HX0 - 0.12, HX0 + 0.02, HZ0, HZ1 + 0.1, -0.2, 1.2); b.solid(HX0, HX1, HZ1, HZ1 + 0.12, -0.2, 1.2);
        b.spot({ id: 'cafeDown', x: (HX0 + HX1) / 2, z: HZ0 - 0.45, label: 'climb down the ladder', yr: 1.6 });
        // Bett an der Giebelwand, Flickendecke, Kissen, Truhe am Fußende
        b.at(-6.2, 0, -0.9, 0, () => { b.box(2.1, 0.32, 1.3, 0x5a3820, 0, 0.18, 0, 0, 0, 0, { tex: 'fab' }); b.box(2.0, 0.16, 1.2, 0xe8e0d0, 0, 0.4, 0, 0, 0, 0, { em: 0.2 });
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.box(0.36, 0.05, 0.4, [0xb8482a, 0xd88a3a, 0x7a2a22, 0xc8a050, 0x8a5a3a][(i + j * 2) % 5], 0.18 + i * 0.36 - 0.3, 0.5, -0.4 + j * 0.4, 0, 0, 0, { tex: 'fab', em: 0.2 });
          b.box(0.5, 0.14, 0.8, 0xf2ece0, -0.75, 0.55, 0, 0, 0, 0.1, { em: 0.25 }); b.box(0.25, 0.5, 1.3, 0x4a2e18, -1.05, 0.5, 0); b.solid(-1.1, 1.1, -0.7, 0.7);
          b.box(0.55, 0.42, 0.9, 0x6a3a20, 1.45, 0.21, 0, 0, 0, 0, { tex: 'fab' }); b.box(0.58, 0.06, 0.92, 0x8a5a2a, 1.45, 0.44, 0); b.box(0.08, 0.1, 0.04, 0xc8a040, 1.74, 0.32, 0); b.solid(1.15, 1.75, -0.45, 0.45);
          b.box(0.5, 0.06, 0.4, 0xb8482a, 1.4, 0.5, 0.15, 0, 0.3, 0.05, { tex: 'fab', em: 0.2 }); });
        // kleines Giebelfenster mit Blick auf die Laternen der Bahn
        b.at(-W + 0.42, 1.55, 1.2, PI / 2, () => { b.box(0.9, 0.8, 0.04, 0x9ab8d8, 0, 0, 0, 0, 0, 0, { b: true, op: 0.55 }); b.box(1.0, 0.07, 0.1, PL2, 0, 0.42, 0); b.box(1.0, 0.07, 0.1, PL2, 0, -0.42, 0); b.box(0.07, 0.9, 0.1, PL2, -0.47, 0, 0); b.box(0.07, 0.9, 0.1, PL2, 0.47, 0, 0); b.box(0.05, 0.8, 0.08, PL2, 0, 0, 0); b.box(1.1, 0.06, 0.25, PL2, 0, -0.47, 0.1); });
        // Schreibtisch am Fenster: Kerze, Briefe, Blumen im Glas, ein Bild vom Tal
        b.at(-6.55, 0, 1.55, 0, () => { b.box(1.2, 0.05, 0.6, 0x8a5a34, 0, 0.75, 0, 0, 0, 0, { tex: 'fab', em: 0.18 }); for (const [x, z] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) b.box(0.05, 0.74, 0.05, 0x5a3820, x, 0.37, z); b.solid(-0.65, 0.65, -0.35, 0.35);
          b.cyl(0.03, 0.035, 0.12, 8, 0xf0e8d0, 0.4, 0.84, -0.1); b.sph(0.02, 0xffd890, 0.4, 0.92, -0.1, 1, 1.5, 1, { b: true }); b.glow(0xffc070, 1.6, 0.4, 0.95, -0.1);
          for (let k = 0; k < 3; k++) b.box(0.2, 0.004, 0.28, [0xf0ead8, 0xe8e0c8, 0xf4f0e4][k], -0.2 + k * 0.05, 0.78 + k * 0.004, 0.05, 0, 0.2 * k - 0.2, 0, { em: 0.3 });
          b.cyl(0.05, 0.05, 0.14, 8, 0xc8dde8, -0.45, 0.85, -0.15, 0, 0, 0, { b: true, op: 0.4 }); for (let k = 0; k < 5; k++) { b.box(0.01, 0.22, 0.01, 0x5a6a3a, -0.45 + Math.sin(k) * 0.03, 1.0, -0.15 + Math.cos(k) * 0.03, Math.sin(k * 2) * 0.2, 0, Math.cos(k) * 0.2); b.sph(0.025, [0xd8a040, 0xb8482a, 0xe8d8a0][k % 3], -0.45 + Math.sin(k) * 0.06, 1.12, -0.15 + Math.cos(k) * 0.06); }
          b.box(0.26, 0.2, 0.02, 0x3a2414, 0.05, 0.9, -0.26, -0.15, 0, 0); b.box(0.22, 0.16, 0.01, 0xd8a050, 0.05, 0.9, -0.25, -0.15, 0, 0, { em: 0.3 }); b.box(0.22, 0.05, 0.012, 0x6a8a4a, 0.05, 0.84, -0.245, -0.15, 0, 0, { em: 0.3 });
          P.chair(b, 0, 0.55, PI, 0x5a3a24); });
        // Bücherregal, Kleiderstange, Wäscheleine, Laterne, Teppich
        b.at(-2.2, 0, -K + 0.3, 0, () => { b.box(1.8, 1.0, 0.36, 0x5a3820, 0, 0.5, 0, 0, 0, 0, { tex: 'fab', em: 0.14 }); for (const y of [0.3, 0.7]) for (let k = 0; k < 10; k++) b.box(0.1 + (k % 3) * 0.03, 0.26 - (k % 2) * 0.05, 0.24, [0x7a2a22, 0x2a4a6a, 0xc8a040, 0x3a6a4a, 0x8a5a3a, 0xb8482a][k % 6], -0.75 + k * 0.16, y + 0.1, 0, 0, 0, k % 4 === 3 ? 0.2 : 0, { em: 0.18 });
          b.sph(0.1, 0xc8904a, 0.55, 1.08, 0, 1, 0.7, 1, { em: 0.2 }); b.solid(-0.95, 0.95, -0.25, 0.25); });
        b.box(1.6, 0.04, 0.04, 0x3a2a1e, 1.8, 1.55, -K + 0.45); for (let k = 0; k < 4; k++) b.box(0.42, 0.75, 0.06, [0x7a3a2a, 0x3a4a5a, 0xc8a050, 0x5a6a3a][k], 1.2 + k * 0.4, 1.15, -K + 0.5, 0, 0.15, 0, { tex: 'fab' });
        b.box(5.0, 0.01, 0.01, 0xd8d0c0, 1.0, 1.8, 0.9); for (const [x, c, w, h2] of [[-0.6, 0xe8e0d0, 0.35, 0.5], [0.1, 0xb8482a, 0.4, 0.35], [0.8, 0x8ab0d0, 0.18, 0.55], [1.2, 0x8ab0d0, 0.18, 0.55], [2.2, 0xe8d8a0, 0.5, 0.4]]) b.box(w, h2, 0.02, c, x, 1.8 - h2 / 2, 0.9, 0, 0.1, 0, { tex: 'fab', em: 0.2 });
        P.rug(b, -2.8, 0.3, 3.0, 2.2, 0xb8482a);
        b.box(0.18, 0.28, 0.18, 0x2a2a2a, 3.6, 0.16, 1.6); b.box(0.12, 0.18, 0.12, 0xffc27a, 3.6, 0.18, 1.6, 0, 0, 0, { b: true }); b.glow(0xffb060, 2.6, 3.6, 0.5, 1.6);
        // Ofenrohr aus der Küche hält den Dachboden warm
        b.cyl(0.13, 0.13, 2.6, 10, 0x2a2624, 4.6, 1.3, -1.6, 0, 0, 0, { tex: 'metal' }); b.glow(0xff8a40, 1.4, 4.6, 0.6, -1.4); b.solid(4.4, 4.8, -1.8, -1.4);
        b.glow(0xffb060, 11, -3, 1.7, 0); b.glow(0xffa050, 7, 3, 1.5, 0); b.box(2 * W - 0.6, 0.02, 0.6, 0xffc890, 0, 2.43, 0, 0, 0, 0, { em: 0.5 }); });
    });
    for (const r of b.solids.slice(s0)) if (r.yb === undefined) { r.yb = -0.3; r.yt = 3.2; }   // Café unten: oben auf dem Dachboden läuft man frei
    for (const q of C.seats) b.spot({ id: 'seat', x: C.x - q[0], z: C.z - q[1], seat: [C.x - q[0], C.z - q[1]], look: [C.x - q[3], C.z - q[4]], sy: 0.08, label: 'sit down' });
  }

  // Rund um die eigene Halle: Laternen entlang der Piste, Holzstapel, Tank, Briefkasten, Schild
  function homeYard(b, hx, hz, w, d, doorW, L, Wd, rnd, halls) {
    for (let x = -L / 2 + 20; x <= L / 2 - 20; x += 76) for (const s of [-1, 1]) {
      if (s > 0 && halls.some((h) => Math.abs(x - h.x) < h.S.doorW / 2 + 10)) continue;
      const z = s * (Wd / 2 + 9); b.box(0.22, 3.2, 0.22, 0x3a2a1e, x, 1.6, z); b.box(0.9, 0.1, 0.1, 0x3a2a1e, x, 3.1, z + s * 0.3);
      b.box(0.36, 0.5, 0.36, 0x2a2a2a, x, 2.7, z + s * 0.7); b.box(0.28, 0.36, 0.28, 0xffc878, x, 2.68, z + s * 0.7, 0, 0, 0, { b: true }); b.glow(0xffb860, 7, x, 2.7, z + s * 0.7); b.solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
    }
    // Holzstapel unter einem kleinen Dach an der Seitenwand
    { const x = hx + w / 2 + 2.2; b.box(1.8, 0.12, 6.4, 0x4a3a2c, x, 2.6, hz + 2, 0, 0, 0.2); for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) b.cyl(0.13, 0.13, 1.3, 6, [0x7a5a3a, 0x8a6a42, 0x6a4a2e][(r + k) % 3], x, 0.15 + r * 0.25, hz - 0.9 + k * 0.42, PI / 2, 0, 0, { em: 0.1 }); b.snow(1.4, 0.2, 5.8, 0xeef3f8, x, 1.45, hz + 2); b.solid(x - 0.8, x + 0.8, hz - 1.2, hz + 5.2);
      b.box(0.5, 0.5, 0.5, 0x6a4a2e, x - 1.6, 0.25, hz + 6.5); b.box(0.04, 0.5, 0.04, 0x8a8a8a, x - 1.6, 0.7, hz + 6.4, 0.4, 0, 0); b.box(0.04, 0.4, 0.2, 0x5a5a5a, x - 1.6, 0.85, hz + 6.25, 0.4, 0, 0); }
    // Tank auf Böcken mit Leiter
    { const x = hx + w / 2 + 6, z = hz + d / 2 - 5; b.cyl(1.2, 1.2, 4.2, 12, 0x6a7a5a, x, 2.2, z, PI / 2, 0, 0, { tex: 'metal' }); for (const dz of [-1.4, 1.4]) b.box(2.2, 1.0, 0.25, 0x3a3a3a, x, 0.5, z + dz); b.snow(1.6, 0.12, 3.6, 0xeef3f8, x, 3.42, z); b.solid(x - 1.3, x + 1.3, z - 2.2, z + 2.2); }
    // Briefkasten und Schild an der Zufahrt
    { const x = hx - w / 2 - 6, z = hz - d / 2 - 12; b.box(0.12, 1.2, 0.12, 0x4a3422, x, 0.6, z); b.box(0.4, 0.32, 0.6, 0x2a5a8a, x, 1.35, z, 0, 0, 0, { tex: 'metal' }); b.box(0.05, 0.22, 0.04, 0xc02a20, x + 0.23, 1.45, z - 0.2); b.snow(0.42, 0.06, 0.62, 0xeef3f8, x, 1.53, z); }
    { const x = -L / 2 + 30, z = Wd / 2 + 22; for (const dx of [-1.4, 1.4]) b.box(0.18, 2.2, 0.18, 0x4a3422, x + dx, 1.1, z); b.solid(x - 1.6, x + 1.6, z - 0.2, z + 0.2); sign(b, 'LANTERN FIELD · PRIVATE', x, 1.9, z - 0.12, PI, 3.4, 'wood'); }
    // Fußspuren-Pfad und Laternen vom Tor zum Holzstapel
    for (let k = 0; k < 3; k++) P.lightPost(b, hx - w / 2 - 2, hz - d / 2 - 4 - k * 12, 4.2, 0xffc070);
    // Lageplan unter einem kleinen Dach: hier wird die Anlage ausgebaut (weitere Hallen, Glastore, Haupthalle)
    { const x = hx - w / 2 - 4.5, z = hz - d / 2 - 2.5; b.at(x, 0, z, 0.35, () => {
      for (const dx of [-1.1, 1.1]) b.box(0.14, 2.6, 0.14, 0x4a3422, dx, 1.3, 0); b.box(2.6, 0.08, 0.9, 0x3a2a1e, 0, 2.62, 0.05, 0.15, 0, 0); b.snow(2.5, 0.16, 0.8, 0xeef3f8, 0, 2.72, 0.05, 0.15, 0, 0);
      b.box(2.2, 1.3, 0.06, 0x5a3a22, 0, 1.6, 0, 0, 0, 0, { em: 0.12 }); b.box(2.0, 1.1, 0.02, 0xe8e0c8, 0, 1.6, -0.04, 0, 0, 0, { em: 0.35 });
      b.box(1.7, 0.07, 0.01, 0x4a4a4a, 0, 1.3, -0.05); for (const [px, pw2] of [[-0.6, 0.22], [-0.2, 0.3], [0.25, 0.4], [0.7, 0.3]]) b.box(pw2, 0.26, 0.01, 0x7a9ab0, px, 1.5, -0.05, 0, 0, 0, { em: 0.3 }); b.box(0.45, 0.5, 0.01, 0x9a7a52, -0.75, 1.88, -0.05, 0, 0, 0, { em: 0.3 });
      b.box(0.2, 0.2, 0.2, 0xffc878, 0, 2.45, -0.3, 0, 0, 0, { b: true }); b.glow(0xffc070, 3.2, 0, 2.3, -0.5); b.solid(-1.2, 1.2, -0.15, 0.15);
      b.spot({ id: 'layout', x: 0, z: -1.3, label: 'open the site plan (bird\'s-eye view: hangars, doors, runway, tower)' }); }); }
  }
  /* ---------- die eigene Anlage: Haupthalle in drei Größen, vier Ausstellungshallen ---------- */
  const HOME_MAIN = [{ w: 34, d: 26, hW: 8.8 }, { w: 56, d: 46, hW: 16 }, { w: 96, d: 90, hW: 30 }];
  const HOME_HALLS = { s: { w: 40, d: 28, hW: 9.5, fx: -0.0724 }, m: { w: 68, d: 70, hW: 16, fx: 0.0132 }, l: { w: 124, d: 100, hW: 30, fx: 0.1513 }, z: { w: 110, d: 228, H: 66, fx: -0.3421, zep: true } };
  // Stand der eigenen Anlage (vom Spiel gesetzt): Hallengröße, gebaute und ausgeblendete Hallen, Torstile, Lounge, Wohnbereich, Tuning
  const homeCfg = { main: 0, halls: {}, hide: {}, doors: {}, lounge: 0, living: 'corner', tuning: 0 };
  function homeLayout(ap, L, Wd) {
    L = 760;   // die Hallen stehen fest, auch wenn die Piste länger wird
    const zD = Wd / 2 + 33, cfg = homeCfg, m = HOME_MAIN[cfg.main || 0], out = [];
    out.push({ key: 'main', x: -L * 0.18, z: zD + m.d / 2, S: { w: m.w, d: m.d, hW: m.hW, style: 'home', name: 'LANTERN FIELD', seed: 99, own: true, door: cfg.doors.main || 'steel', lounge: cfg.lounge && cfg.main === 2, living: cfg.living, tuning: cfg.tuning } });
    for (const k of ['s', 'm', 'l', 'z']) if (cfg.halls[k] && !cfg.hide[k]) { const h = HOME_HALLS[k];
      out.push({ key: k, x: L * h.fx, z: zD + h.d / 2, S: { w: h.w, d: h.d, hW: h.hW, H: h.H, zep: h.zep, style: 'steel', display: true, own: true, door: cfg.doors[k] || (h.zep ? 'iron' : 'steel'), name: k === 'z' ? 'AIRSHIP SHED' : 'THE COLLECTION', num: { s: 2, m: 3, l: 4, z: 5 }[k], seed: 40 + k.charCodeAt(0) } }); }
    return out;
  }
  // Ausbau draußen (Pistenkoordinaten): zweite Bahn, Tower, Leuchtfeuer, Anflugbefeuerung, Feuerstelle
  function homeSite(ap, L, Wd, halls, rwTex) {
    const st = ap.site || {}, b = Builder(), ticks = [], zD = Wd / 2 + 33, asph = st.surf >= 1;
    if (st.rw2) { const a = 0.8, cx = 360, cz = -40, len = 720, wd = 40;
      b.at(cx, 0, cz, -a, () => {
        // geräumter, dunkler Belag mit Schneewällen: aus der Luft deutlich zu sehen
        if (rwTex) { const me = new THREE.Mesh(new THREE.PlaneGeometry(len, wd), new THREE.MeshLambertMaterial({ map: rwTex, color: asph ? 0xc8ccd2 : 0xe0dcd4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); me.rotation.x = -PI / 2; me.position.y = 0.2; b.add(me); }
        else b.box(len, 0.02, wd, 0x3a3e44, 0, 0.19, 0, 0, 0, 0, { em: 0.06 });
        b.box(len + 8, 0.02, wd + 10, 0x6a6e72, 0, 0.16, 0, 0, 0, 0, { em: 0.08 });
        const XC = 55.8, gap = 50;   // dort kreuzt sie die Hauptbahn: keine Wälle, keine Lampen
        for (const sd of [-1, 1]) for (const [x0, x1] of [[-len / 2 - 6, XC - gap], [XC + gap, len / 2 + 6]]) b.box(x1 - x0, 1.1, 3.2, 0xeef2f6, (x0 + x1) / 2, 0.45, sd * (wd / 2 + 6), 0, 0, 0, { em: 0.25 });
        for (const e of [-1, 1]) for (let k = -6; k <= 6; k++) b.box(5, 0.03, 1.6, 0xf4f0e8, e * (len / 2 - 14), 0.23, k * 2.9, 0, 0, 0, { em: 0.5 });
        for (const e of [-1, 1]) { b.box(4, 0.03, 9, 0xf4f0e8, e * (len / 2 - 32), 0.23, -4, 0, 0, 0, { em: 0.5 }); b.box(4, 0.03, 9, 0xf4f0e8, e * (len / 2 - 32), 0.23, 7, 0, 0, 0, { em: 0.5 }); }
        for (let x = -len / 2; x <= len / 2; x += 40) for (const sd of [-1, 1]) { if (Math.abs(x - XC) < gap) continue; b.box(0.3, 0.7, 0.3, 0x3a3a3a, x, 0.35, sd * (wd / 2 + 1.5)); b.box(0.6, 0.4, 0.6, 0xffd9a0, x, 0.85, sd * (wd / 2 + 1.5), 0, 0, 0, { b: true }); }
        for (const e of [-1, 1]) { for (let k = -7; k <= 7; k++) b.box(0.9, 0.6, 0.9, e > 0 ? 0xff5a4a : 0x6aff8a, e * (len / 2 + 1.5), 0.5, k * wd / 15, 0, 0, 0, { b: true }); b.glow(e > 0 ? 0xff6a5a : 0x7aff9a, 26, e * (len / 2 + 2), 2, 0); }
        for (let r = 40; r <= 160; r += 40) for (const e of [-1, 1]) b.box(1.2, 1.2, 10, 0xfff0d0, e * (len / 2 + r), 1.3, 0, 0, 0, 0, { b: true });
        for (let x = -len / 2 + 60; x <= len / 2 - 60; x += 120) b.glow(0xffe0b0, 14, x, 1.5, 0);
      }); }
    if (st.tower) { const x = 236, z = zD + 14;
      b.at(x, 0, z, 0.3, () => { b.box(5.6, 11, 5.6, 0x59636d, 0, 5.5, 0, 0, 0, 0, { tex: 'metal', em: 0.08 }); for (let k = 0; k < 4; k++) b.box(5.7, 0.2, 5.7, 0x3a3e42, 0, 2.6 + k * 2.6, 0);
        b.box(1.3, 2.2, 0.1, 0x3a2a1e, 0, 1.1, -2.85); b.box(0.5, 0.16, 0.3, 0xfff0d0, 0, 2.45, -3.0, 0, 0, 0, { b: true });
        b.box(8, 0.4, 8, 0x3a3e42, 0, 11.2, 0); b.box(7.4, 2.8, 7.4, 0xffc878, 0, 12.8, 0, 0, 0, 0, { b: true, op: 0.55 }); for (const [a, bx] of [[0, 3.7], [PI / 2, 3.7], [PI, 3.7], [-PI / 2, 3.7]]) for (let k = -1; k <= 1; k++) b.box(0.2, 2.8, 0.2, 0x2a2a2a, Math.sin(a) * bx + Math.cos(a) * k * 3.6, 12.8, Math.cos(a) * bx - Math.sin(a) * k * 3.6);
        b.box(8.6, 0.5, 8.6, 0xd8dee4, 0, 14.45, 0, 0, 0, 0, { em: 0.15 }); b.box(0.2, 6, 0.2, 0x8a929a, 2.6, 17.6, 2.6); b.box(1.6, 0.12, 0.12, 0x8a929a, 2.6, 19.5, 2.6); b.glow(0xff2a1a, 5, 2.6, 20.7, 2.6); b.sph(0.25, 0xff2a1a, 2.6, 20.6, 2.6, 1, 1, 1, { b: true });
        b.glow(0xffc878, 24, 0, 12.8, 0); b.solid(-2.9, 2.9, -2.9, 2.9); }); }
    if (st.beacon) { const x = st.tower ? 236 - 1.6 : 212, z = st.tower ? zD + 12.4 : zD + 4, h = st.tower ? 16.4 : 14;
      if (!st.tower) { b.box(0.6, h, 0.6, 0x8a929a, x, h / 2, z, 0, 0, 0, { tex: 'metal' }); for (let k = 1; k < 6; k++) b.box(0.9, 0.08, 0.08, 0x8a929a, x, k * h / 6, z); b.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4); }
      b.cyl(0.5, 0.5, 0.8, 10, 0x2a2a2a, x, h + 0.4, z); const rot = new THREE.Group(); rot.position.set(...b.wp(x, h + 0.9, z));
      for (const [c, a] of [[0x9aff9a, 0], [0xfff4e0, PI]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(4, 70, 10, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.geometry.translate(0, -35, 0); m.rotation.set(PI / 2 - 0.08, 0, 0); const q = new THREE.Group(); q.rotation.y = a; q.add(m); rot.add(q); const sp = Models.glowSprite(c, 6); sp.position.set(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); q.add(sp); }
      b.dyn.add(rot); ticks.push((t) => { rot.rotation.y = t * 1.6; }); }
    if (st.appr) { const sp = []; for (const e of [-1, 1]) { for (let r = 30; r <= 240; r += 30) { b.box(1.2, 1.2, r === 150 ? 14 : 4, r === 150 ? 0xfff4e0 : 0xffd9a0, e * (ap.len / 2 + r), 1.4, 0, 0, 0, 0, { b: true }); b.box(0.2, 1.2, 0.2, 0x3a3a3a, e * (ap.len / 2 + r), 0.6, 0); }
        for (let k = -5; k <= 5; k++) b.box(1.4, 0.8, 1.0, 0x6aff8a, e * (ap.len / 2 + 2), 0.6, k * Wd / 11, 0, 0, 0, { b: true });
        const g = Models.glowSprite(0xffffff, 10); b.dyn.add(g); sp.push([g, e]); }
      ticks.push((t) => { for (const [g, e] of sp) { const k = (t * 1.4 + (e > 0 ? 0.5 : 0)) % 1; g.position.set(...b.wp(e * (ap.len / 2 + 240 - k * 210), 1.8, 0)); g.material.opacity = k < 0.9 ? 1 : 0; } }); }
    let fireAt = null;
    if (st.fire) { const m = halls[0], zep = halls.find((h) => h.key === 'z'), xl = m.x - m.S.w / 2, x = zep ? (xl + zep.x + zep.S.w / 2) / 2 : xl - 14, z = zD + 10; fireAt = [x, z];
      for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; b.sph(0.32, 0x5a5e62, x + Math.cos(a) * 1.1, 0.2, z + Math.sin(a) * 1.1, 1, 0.6, 1, { em: 0.1 }); }
      for (let k = 0; k < 4; k++) b.cyl(0.12, 0.12, 1.4, 6, 0x4a3020, x, 0.35, z, 0, k * 0.8, PI / 2 - 0.3);
      for (const [a, ry] of [[0, 0], [PI * 0.66, 0], [PI * 1.33, 0]]) { const bx = x + Math.cos(a) * 3.4, bz = z + Math.sin(a) * 3.4; b.cyl(0.32, 0.32, 2.2, 8, 0x6a4a2e, bx, 0.36, bz, 0, -a, PI / 2, { tex: 'fab', em: 0.12 }); b.solid(bx - 0.6, bx + 0.6, bz - 0.6, bz + 0.6); }
      const fl = []; for (let k = 0; k < 3; k++) { const g = Models.glowSprite([0xffa040, 0xff7020, 0xffd070][k], 2.6 - k * 0.5); b.dyn.add(g); fl.push(g); }
      const big = Models.glowSprite(0xff9040, 12); b.dyn.add(big);
      ticks.push((t) => { fl.forEach((g, k) => { g.position.set(...b.wp(x + Math.sin(t * 3 + k) * 0.15, 0.7 + k * 0.35 + Math.sin(t * 7 + k * 2) * 0.12, z)); g.scale.setScalar((2.6 - k * 0.5) * (0.8 + 0.3 * Math.sin(t * 11 + k * 3))); }); big.position.set(...b.wp(x, 1.0, z)); big.scale.setScalar(11 + Math.sin(t * 9) * 1.5); });
      b.solid(x - 1.4, x + 1.4, z - 1.4, z + 1.4); b.spot({ id: 'fire', x: x + 2.2, z: z - 0.6, label: 'sit by the fire' }); }
    b.done(); return { group: b.group, solids: b.solids, spots: b.spots, ticks, fireAt };
  }
  // Ausstellung: kein Absperrband; ein Schild vorn links, Bodenmarken, fest ist nur der Rumpf (in Hallenkoordinaten)
  function exhibit(items) {
    const b = Builder();
    for (const it of items) {
      // lokal gedacht (Nase nach -z), dann um die Mitte gedreht (r = Vierteldrehungen)
      const r = it.r || 0, th = r * PI / 2, c = Math.cos(th), s = Math.sin(th);
      const T = (lx, lz) => [it.x + lx * c + lz * s, it.z - lx * s + lz * c];
      const sol = (x0, x1, z0, z1) => { const p = [T(x0, z0), T(x1, z0), T(x0, z1), T(x1, z1)]; b.solid(Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))); };
      const z0 = -it.len / 2 - 1.6, fw = Math.max(1.0, Math.min(3.2, it.span * 0.07));
      for (const [lx, lz] of [[-it.span / 2 - 0.6, z0 + 0.4], [it.span / 2 + 0.6, z0 + 0.4], [-it.span / 2 - 0.6, it.len / 2 + 0.6], [it.span / 2 + 0.6, it.len / 2 + 0.6]]) { const [x, z] = T(lx, lz); b.box(0.9, 0.012, 0.12, 0xd9b02a, x, 0.13, z, 0, 0, 0, { em: 0.35 }); b.box(0.12, 0.012, 0.9, 0xd9b02a, x, 0.13, z, 0, 0, 0, { em: 0.35 }); }
      sol(-fw, fw, -it.len * 0.42, it.len * 0.45);
      if (it.span > 6) for (const sg of [-1, 1]) sol(sg * it.span * 0.18 - 0.5, sg * it.span * 0.18 + 0.5, -it.len * 0.12, it.len * 0.05);   // Fahrwerk
      { const [x, z] = T(0, z0 - 0.6); b.spot({ id: 'xfly', key: it.key, x, z, label: 'take the ' + it.name + ' out to the runway' }); }
      if (it.walk) { const [x, z] = T(Math.min(it.span / 2, 5) - 0.2, z0 - 0.9); b.spot({ id: 'xboard', key: it.key, x, z, label: 'step aboard the ' + it.name }); }
      // Schild vorn links: Name und Beiname
      const [sx, sz] = T(-Math.min(it.span / 2, 5) + 0.2, z0 - 0.9);
      b.box(0.08, 0.9, 0.08, 0x2a2a2a, sx, 0.55, sz); b.box(0.5, 0.05, 0.35, 0x2a2a2a, sx, 0.1, sz);
      const me = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.5), textMat(it.name, '#e8dcc0', '#1e2a36', 'Georgia, serif', 256, 98)), [px, pz] = T(-Math.min(it.span / 2, 5) + 0.2, z0 - 0.95); me.position.set(px, 1.08, pz); me.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), th).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, PI, 0))); b.add(me);
      { const [x, z] = T(-Math.min(it.span / 2, 5) + 0.2, z0 - 1.9); b.spot({ id: 'plaque', key: it.key, x, z, label: 'read the plaque: ' + it.name }); }
    }
    b.done(); return b;
  }
  // Ein Flugzeugmodell zu wenigen Meshes verschmelzen (ein Mesh je Material), für die Ausstellung
  const LIT = new Map();   // Ausstellungs-Variante eines Materials: wie angestrahlt (leuchtet leicht in der eigenen Farbe)
  const litMat = (m) => { if (LIT.has(m)) return LIT.get(m); let q = m; if (m.emissive && m.color) { q = m.clone(); q.emissive = m.color.clone().multiplyScalar(0.32).add(m.emissive); } LIT.set(m, q); return q; };
  function mergeModel(src, lit) {
    src.updateMatrixWorld(true); const by = new Map();
    src.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.inner || !o.geometry || !o.geometry.attributes.position) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.isSpriteMaterial) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(o.matrixWorld);
      if (!by.has(m)) by.set(m, []); by.get(m).push(g);
    });
    const out = new THREE.Group();
    for (const [m, gs] of by) {
      let n = 0; for (const g of gs) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
      for (const g of gs) { const c = g.attributes.position.count; pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3); if (g.attributes.uv && g.attributes.uv.itemSize === 2) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; g.dispose(); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.computeBoundingSphere();
      const me = new THREE.Mesh(G, lit ? litMat(m) : m); if (m.transparent) me.renderOrder = 3; out.add(me);
    }
    return out;
  }
  // Lage der begehbaren Halle eines Flughafens in seinen Pisten-Koordinaten (passend zu Models.buildAirport)
  function specsFor(ap, L, Wd, size) {
    const side = Wd / 2, big = size === 'large', name = ap.name, m = specFor(ap, L, Wd, size); m.S.nook = 1; m.S.doors = 1; const out = [m];
    const add = (x, z, w, d, hW, num, style) => out.push({ key: 'h' + num, x, z, S: { w, d, hW, style: style || 'steel', name, num, seed: ap.x + num * 31, doors: 1 } });
    if (size === 'strip') add(-L / 2 + 232, side + 48, 22, 18, 7.5, 2, 'wood');
    else if (size === 'small') add(-L * 0.12, side + 100, 30, 24, 8.8, 2);
    else { const tw0 = side + (big ? 75 : 58), apZ = tw0 + (big ? 120 : 80), apD = big ? 170 : 110, hz = apZ + apD / 2 + 30;
      if (big) { add(-L * 0.42 + 124, hz + 10, 48, 40, 14, 2); add(-L * 0.42 + 180, hz + 10, 48, 40, 14, 3); add(-L * 0.42 + 276, hz + 34, 96, 88, 24, 4); out[out.length - 1].S.big = 1; }
      else add(-L * 0.14, hz, 40, 32, 12, 2); }
    return out;
  }
  function specFor(ap, L, Wd, size) {
    const side = Wd / 2, big = size === 'large', name = ap.name;
    if (ap.own) return homeLayout(ap, L, Wd)[0];
    if (size === 'strip') return { x: -L / 2 + 150, z: side + 50, S: { w: 30, d: 24, hW: 8.8, style: 'wood', name, num: 1, seed: ap.x } };
    if (size === 'small') return { x: -L * 0.32, z: side + 100, S: { w: 42, d: 30, hW: 10.5, style: 'steel', name, num: 1, seed: ap.x } };
    const tw0 = side + (big ? 75 : 58), apZ = tw0 + (big ? 120 : 80), apD = big ? 170 : 110, hz = apZ + apD / 2 + 30;
    if (big) return { x: -L * 0.42, z: hz + 10, S: { w: 72, d: 48, hW: 18, style: 'steel', name, num: 1, seed: ap.x } };
    return { x: -L * 0.36, z: hz, S: { w: 56, d: 38, hW: 15.5, style: 'steel', name, num: 1, seed: ap.x } };
  }

  const paintMat = () => mat(0x9a7a58, { em: 0.16, tex: 'fab', id: 'paint' });
  return { GATE, TERM, TOWER, CAFE, ZONES, specsFor, zoneItem, homePiece, wallPiece, roofBuild, wallSample, WALL_G, WALL_H, FURN, furnItem, decorFurnId, FLOOR_DEF, build, furnish, decorItem, DECOR, PAINT, paintMat, floorSlots, textMat, sign: (b, ...a) => sign(b, ...a), Builder, mat, snowField, snowcat, vehicle, homeSite, dressAirport, specFor, homeLayout, homeCfg, HOME_MAIN, HOME_HALLS, exhibit, mergeModel, truck, P };
})();
