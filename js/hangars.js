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
    const parts = new Map(), R = { solids: [], spots: [], dyn: new THREE.Group(), base: null, lamps: [] };
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
    R.geo = (geo, c, o, x, y, z, rx, ry, rz, sx, sy, sz) => {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0); _s.set(sx || 1, sy || 1, sz || 1);
      _m.compose(_p, _q, _s); if (R.base) _m.premultiply(R.base); geo.applyMatrix4(_m);
      const g = geo.index ? geo.toNonIndexed() : geo, m = mat(c, o); if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g.attributes.position.array); return R;
    };
    R.box = (w, h, d, c, x, y, z, rx, ry, rz, o) => R.geo(new THREE.BoxGeometry(w, h, d), c, o, x, y, z, rx, ry, rz);
    R.cyl = (rt, rb, h, seg, c, x, y, z, rx, ry, rz, o) => R.geo(new THREE.CylinderGeometry(rt, rb, h, seg), c, o, x, y, z, rx, ry, rz);
    R.sph = (r, c, x, y, z, sx, sy, sz, o) => R.geo(new THREE.SphereGeometry(r, 8, 6), c, o, x, y, z, 0, 0, 0, sx, sy, sz);
    R.beam = (a, b, t, c, o) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); if (L < 1e-3) return R; const g = new THREE.BoxGeometry(t, L, t); _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(_q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return R.geo(g, c, o); };
    R.at = (x, y, z, ry, fn) => { const prev = R.base, B = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z); R.base = prev ? prev.clone().multiply(B) : B; fn(); R.base = prev; return R; };
    R.wp = (x, y, z) => { _v.set(x, y, z); if (R.base) _v.applyMatrix4(R.base); return [_v.x, _v.y, _v.z]; };
    R.solid = (x0, x1, z0, z1) => {
      if (!R.base) { R.solids.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]); return R; }
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const [wx, , wz] = R.wp(x, 0, z); a = Math.min(a, wx); b = Math.max(b, wx); c = Math.min(c, wz); d = Math.max(d, wz); }
      R.solids.push([a, b, c, d]); return R;
    };
    R.sbox = (w, h, d, c, x, y, z, o) => { R.box(w, h, d, c, x, y, z, 0, 0, 0, o); return R.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2); };
    R.spot = (o) => { const [x, , z] = R.wp(o.x, 0, o.z); o.x = x; o.z = z; R.spots.push(o); return o; };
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
        const me = new THREE.Mesh(g, m); if (m.transparent) me.renderOrder = 3; grp.add(me);
      }
      grp.add(R.dyn); grp.userData.glows = R.glows; R.group = grp; return R;
    };
    return R;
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
    b.at(x, 0, z, ry, () => {
      const cab = kind === 'fuel' ? 0xc8382a : kind === 'plow' ? 0xd9822a : kind === 'deice' ? 0x2a6a9a : 0x5a6a4a;
      b.box(2.3, 1.6, 2.0, cab, 0, 1.55, -2.8, 0, 0, 0, { tex: 'metal' }); b.box(2.25, 0.7, 0.05, 0x9ab0c0, 0, 1.95, -3.81, -0.08, 0, 0, { em: 0.15 });
      for (const s of [-1, 1]) b.box(0.05, 0.6, 1.1, 0x9ab0c0, s * 1.16, 1.95, -2.9); b.box(2.4, 0.08, 2.1, 0xe8edf2, 0, 2.39, -2.8);
      b.box(2.4, 0.35, 6.6, 0x2a2a2a, 0, 0.65, -0.2);
      if (kind === 'fuel') { b.geo(new THREE.CylinderGeometry(1.05, 1.05, 4.6, 12), 0xd8d8d0, { tex: 'metal' }, 0, 1.85, 0.9, PI / 2); b.box(0.6, 0.5, 0.5, 0x3a3a3a, 0, 2.9, 0.4); b.box(2.2, 0.06, 4.6, 0xe8edf2, 0, 2.92, 0.9, 0, 0, 0); b.geo(new THREE.TorusGeometry(0.3, 0.06, 4, 12), 0x1a1a1a, {}, 1.15, 1.4, 2.6, 0, PI / 2, 0); }
      else if (kind === 'plow') { b.box(2.3, 1.2, 3.8, 0x7a7e82, 0, 1.4, 1.2, 0, 0, 0, { tex: 'metal' }); b.box(2.4, 0.08, 3.9, 0xe8edf2, 0, 2.05, 1.2); for (let k = 0; k < 5; k++) b.box(0.62, 1.1, 0.12, 0xd9b02a, -1.4 + k * 0.7, 0.75, -4.35 - Math.abs(k - 2) * 0.12, 0, (k - 2) * 0.15, 0, { tex: 'metal' }); b.box(3.2, 0.12, 0.2, 0x2a2a2a, 0, 0.2, -4.4); b.box(1.4, 0.2, 0.2, 0xff8a2a, 0, 2.45, -2.6, 0, 0, 0, { b: true }); }
      else if (kind === 'deice') { b.box(2.3, 1.4, 3.4, 0xe8e8e0, 0, 1.5, 1.4, 0, 0, 0, { tex: 'metal' }); b.beam([0, 2.2, 2.4], [0, 5.5, -0.5], 0.25, 0xd8d8d0); b.box(0.9, 0.8, 0.9, 0x2a6a9a, 0, 5.6, -0.7); b.box(2.4, 0.08, 3.5, 0xe8edf2, 0, 2.24, 1.4); }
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
    const b = Builder(), rnd = rngOf(S.seed || 7), w = S.w, d = S.d, hW = S.hW, wood = S.style !== 'steel';
    const seg = Math.max(2.6, w * 0.1), doorW = w - 2 * seg, doorH = Math.min(hW - 1.1, Math.max(5.2, hW - 1.2)), rise = d * 0.2;
    const EXT = S.style === 'home' ? 0x6a4a34 : wood ? 0x5a4636 : 0x59636d, RIB = S.style === 'home' ? 0x5a3c2a : wood ? 0x4a3828 : 0x4c555e;
    const LIN = S.style === 'home' ? (S.paint || 0x9a7a58) : wood ? 0x8a6a4a : 0x9a968c, TRU = wood ? 0x4a3a2c : 0x3d4650, FLOOR = S.style === 'home' ? 0x7a6a58 : 0x7b7a76, ROOF = S.style === 'steel' ? 0x6a737b : 0x3e4348;
    const em = S.style === 'home' ? { em: 0.16, tex: 'fab', id: 'paint' } : { em: 0.16, tex: wood ? 'fab' : 'metal' };
    S.doorW = doorW; S.doorH = doorH; S.seg = seg;
    // Außenhaut: Seiten, Rückwand, Torpfeiler, Sturz – mit Wellblech-Rippen
    const T = 0.22;
    b.box(T, hW, d, EXT, -w / 2, hW / 2, 0, 0, 0, 0, { tex: 'metal' }); b.box(T, hW, d, EXT, w / 2, hW / 2, 0, 0, 0, 0, { tex: 'metal' });
    b.box(w, hW, T, EXT, 0, hW / 2, d / 2, 0, 0, 0, { tex: 'metal' });
    for (const s of [-1, 1]) b.box(seg, hW, T, EXT, s * (w / 2 - seg / 2), hW / 2, -d / 2, 0, 0, 0, { tex: 'metal' });
    b.box(doorW, hW - doorH, T, EXT, 0, (hW + doorH) / 2, -d / 2, 0, 0, 0, { tex: 'metal' });
    for (let x = -w / 2 + 0.6; x < w / 2; x += wood ? 0.9 : 1.1) { b.box(0.12, hW, 0.06, RIB, x, hW / 2, d / 2 + 0.13); if (Math.abs(x) > doorW / 2) b.box(0.12, hW, 0.06, RIB, x, hW / 2, -d / 2 - 0.13); else b.box(0.12, hW - doorH, 0.06, RIB, x, (hW + doorH) / 2, -d / 2 - 0.13); }
    for (let z = -d / 2 + 0.6; z < d / 2; z += wood ? 0.9 : 1.1) for (const s of [-1, 1]) b.box(0.06, hW, 0.12, RIB, s * (w / 2 + 0.13), hW / 2, z);
    b.solid(-w / 2 - 0.3, -w / 2 + 0.3, -d / 2, d / 2); b.solid(w / 2 - 0.3, w / 2 + 0.3, -d / 2, d / 2); b.solid(-w / 2, w / 2, d / 2 - 0.3, d / 2 + 0.3);
    for (const s of [-1, 1]) b.solid(s * doorW / 2, s * w / 2, -d / 2 - 0.3, -d / 2 + 0.3);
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
    for (const s of [-1, 1]) b.box(seg - 0.3, hW, 0.06, LIN, s * (w / 2 - seg / 2), hW / 2, -d / 2 + 0.22, 0, 0, 0, em);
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
    // Schiebetore: aufgeschoben auf Auslegerschienen neben der Halle
    const nP = 3, pW = doorW / 2 / nP + 0.2;
    for (const s of [-1, 1]) for (let i = 0; i < nP; i++) {
      const x = s * (doorW / 2 + seg * 0.15 + (i + 0.5) * (pW - 0.05) * 0.98), z = -d / 2 - 0.45 - i * 0.18;
      b.box(pW, doorH, 0.14, EXT, x, doorH / 2 + 0.05, z, 0, 0, 0, { tex: 'metal' });
      for (let k = 0; k < 5; k++) b.box(pW, 0.08, 0.04, RIB, x, 0.6 + k * (doorH - 1) / 4, z - 0.09);
      b.box(0.5, 0.9, 0.03, wood ? 0x8a6a4a : 0xd8d8d0, x, doorH * 0.55, z - 0.1, 0, 0, 0, {});
    }
    for (const s of [-1, 1]) b.solid(s * (doorW / 2 + seg * 0.15), s * (doorW + seg * 0.15 + 1.0), -d / 2 - 1.0, -d / 2 - 0.3);
    for (const s of [-1, 1]) { const xo = s * (w / 2 + doorW / 2 + 0.8); b.box(0.25, doorH + 0.5, 0.25, 0x3a3e42, xo, (doorH + 0.5) / 2, -d / 2 - 0.6); b.box(Math.abs(xo) - doorW / 2 + 0.5, 0.2, 0.25, 0x3a3e42, s * (doorW / 2 + Math.abs(xo)) / 2 + s * 0.0, doorH + 0.4, -d / 2 - 0.6); b.solid(xo - 0.2, xo + 0.2, -d / 2 - 0.8, -d / 2 - 0.4); }
    b.box(w + doorW + 1.6, 0.06, 0.3, 0x3a3e42, 0, 0.03, -d / 2 - 0.55);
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
    // Einrichtung
    if (S.style !== 'home') furnish(b, S, rnd); else homeShell(b, S, rnd);
    // Hängelampen im Raster
    const lx = Math.max(2, Math.round(w / 12)), lz = Math.max(2, Math.round(d / 12));
    for (let i = 0; i < lx; i++) for (let j = 0; j < lz; j++) { const x = -w / 2 + (i + 0.5) * w / lx, z = -d / 2 + (j + 0.5) * d / lz, top = y0 + Rr * Math.cos(Math.asin(Math.min(0.99, Math.abs(z) / Rr))) - 0.6; P.lampHang(b, x, top, z, Math.max(0.6, top - hW + 1.0)); }
    b.done();
    const R = { group: b.group, solids: b.solids, spots: b.spots, lamps: b.lamps, S, inside: [-w / 2 + 0.4, w / 2 - 0.4, -d / 2 + 0.3, d / 2 - 0.4], door: [-doorW / 2, doorW / 2], doorH, park: [-pw / 2, pw / 2, pz - pd / 2, pz + pd / 2] };
    return R;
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
    { const X = w / 2 - 0.75; P.bench(b, X, d * 0.12, -PI / 2, Math.min(4.5, d * 0.2), rnd); P.toolchest(b, X - 0.1, d * 0.12 - 3.2, -PI / 2); P.compressor(b, X - 0.1, d * 0.12 + 3.4); P.bottles(b, X - 0.25, d * 0.12 + 4.6);
      P.extinguisher(b, w / 2 - 0.3, 1.1, -d * 0.15); poster(b, 'safety', w / 2 - 0.27, 1.8, -d * 0.15 + 1.2, -PI / 2); P.tires(b, X - 0.2, -d * 0.3, 4); P.engineStand(b, X - 1.8, d * 0.3, -PI / 2);
      sign(b, 'NO SMOKING', w / 2 - 0.27, 3.4, d * 0.12, -PI / 2, 2.2, 'red'); }
    // Galerie über der hinteren rechten Ecke: Stützen, Geländer, Treppe, Lager oben
    if (w >= 40) { const gw = Math.min(16, w * 0.3), gd = 4.2, gh = 3.4, gx1 = w / 2 - 0.4, gx0 = gx1 - gw, gz1 = BK + 0.3, gz0 = gz1 - gd;
      b.box(gw, 0.25, gd, 0x4a5058, (gx0 + gx1) / 2, gh, (gz0 + gz1) / 2, 0, 0, 0, { em: 0.1, tex: 'metal' });
      for (let x = gx0 + 0.2; x <= gx1; x += gw / 3) { b.box(0.22, gh, 0.22, 0xd9b02a, x, gh / 2, gz0 + 0.15, 0, 0, 0, { em: 0.15 }); b.solid(x - 0.15, x + 0.15, gz0, gz0 + 0.3); }
      b.box(gw, 0.06, 0.06, 0xd9b02a, (gx0 + gx1) / 2, gh + 1.05, gz0 + 0.05, 0, 0, 0, { em: 0.2 }); b.box(gw, 0.05, 0.05, 0xd9b02a, (gx0 + gx1) / 2, gh + 0.6, gz0 + 0.05, 0, 0, 0, { em: 0.2 });
      for (let x = gx0; x <= gx1; x += 1.2) b.box(0.05, 1.05, 0.05, 0xd9b02a, x, gh + 0.55, gz0 + 0.05);
      b.beam([gx0 - 0.7, 0.1, gz0 - 6.2], [gx0 - 0.7, gh, gz0 - 0.4], 0.12, 0x3a4048); 
      for (let k = 0; k < 14; k++) b.box(1.1, 0.06, 0.34, 0x5a6068, gx0 - 0.7, 0.15 + k * gh / 14, gz0 - 6.0 + k * 5.6 / 14);
      for (const sx of [gx0 - 1.25, gx0 - 0.15]) b.beam([sx, 1.0, gz0 - 6.2], [sx, gh + 1.0, gz0 - 0.4], 0.05, 0xd9b02a);
      b.solid(gx0 - 1.3, gx0 - 0.1, gz0 - 6.2, gz0);
      for (let k = 0; k < 5; k++) P.crate(b, gx0 + 1 + k * 1.3, gz1 - 1.2, 0.9 + (k % 2) * 0.2, 0x8a6a42, gh + 0.12); b.cyl(0.3, 0.3, 0.9, 10, 0x2a4a7a, gx1 - 1.0, gh + 0.57, gz0 + 1.0, 0, 0, 0, { em: 0.12, tex: 'metal' });
      b.box(1.0, 0.4, 0.04, 0xd9b02a, gx0 + 2, gh - 0.45, gz0 - 0.02, 0, 0, 0, { em: 0.3 }); }
    if (S.num) { const me = new THREE.Mesh(new THREE.PlaneGeometry(S.hW * 0.42, S.hW * 0.42), textMat(String(S.num), '#c8b23a', '#9a968c', 'Arial Black, Arial', 64, 64)); me.position.set(-w * 0.12, S.hW * 0.62, d / 2 - 0.27); me.rotation.y = PI; b.add(me); }
    // Linke Wand vorn: Fässer, Kanister, Propeller, Leiter, Kegel, Unterlegkeile, Schlepper
    { const X = -w / 2 + 0.75; for (let k = 0; k < 5; k++) P.drum(b, X + (k % 2) * 0.68, -d * 0.32 + Math.floor(k / 2) * 0.68, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k % 3]); for (let k = 0; k < 4; k++) P.jerry(b, X + 1.6 + k * 0.24, -d * 0.36, k % 2 ? 0x5a6a3a : 0x8a2a20);
      P.prop(b, -w / 2 + 0.4, -d * 0.05, PI / 2); P.ladder(b, -w / 2 + 0.55, d * 0.05, PI / 2, 3.4); P.cones(b, X + 1.4, -d / 2 + 1.6, 4); P.chocks(b, X + 2.4, -d / 2 + 1.4); P.extinguisher(b, -w / 2 + 0.3, 1.1, -d * 0.2);
      if (w > 30) P.tug(b, X + 2.8, -d * 0.12, 0.3); }
  }

  /* ---------- die eigene Halle: Holz, warm, Wohnecke und Deko-Plätze ---------- */
  function homeShell(b, S, rnd) {
    const w = S.w, d = S.d, BK = d / 2 - 0.6;
    // Holzdielen über dem Beton im Wohnbereich (hinten), Werkstatt vorn rechts
    b.box(w * 0.46, 0.06, d * 0.36, 0x8a6a48, -w * 0.25, 0.15, BK - d * 0.18 + 0.3, 0, 0, 0, { em: 0.16, tex: 'fab' });
    for (let k = 0; k < 14; k++) b.box(w * 0.46, 0.005, 0.03, 0x5a4028, -w * 0.25, 0.185, BK - d * 0.36 + 0.3 + k * d * 0.36 / 14);
    // Küchenzeile an der Rückwand
    { const kx = -w * 0.38; b.box(2.6, 0.9, 0.62, 0x6a7a5a, kx, 0.45, BK - 0.3, 0, 0, 0, { em: 0.16, tex: 'fab' }); b.box(2.7, 0.06, 0.68, 0xb8a888, kx, 0.92, BK - 0.3, 0, 0, 0, { em: 0.2 }); b.solid(kx - 1.3, kx + 1.3, BK - 0.65, BK);
      b.box(0.6, 0.12, 0.45, 0x8a8e90, kx + 0.6, 0.96, BK - 0.3); b.cyl(0.02, 0.02, 0.3, 5, 0x8a8e90, kx + 0.6, 1.15, BK - 0.1); P.kettle(b, kx - 0.6, 0.95, BK - 0.3); P.mug(b, kx - 0.2, 0.95, BK - 0.25, 0xd8c050); P.mug(b, kx - 0.05, 0.95, BK - 0.4);
      b.box(2.4, 0.04, 0.3, 0x7a5a3a, kx, 1.7, BK - 0.15, 0, 0, 0, { em: 0.16 }); for (let k = 0; k < 7; k++) b.cyl(0.07, 0.07, 0.18, 8, [0xc8a060, 0xa04a30, 0xe8e0c0, 0x5a7a4a][k % 4], kx - 1.0 + k * 0.32, 1.81, BK - 0.15, 0, 0, 0, { em: 0.2 });
      b.spot({ id: 'kettle', x: kx, z: BK - 1.1, label: 'make a pot of coffee' }); }
    // Bett hinten links in der Ecke, mit Quilt
    { const bx = -w / 2 + 1.3, bz = BK - 3.2; b.box(1.2, 0.4, 2.1, 0x5a3a22, bx, 0.3, bz, 0, 0, 0, { em: 0.15 }); b.box(1.15, 0.18, 2.0, 0xe8e0d0, bx, 0.58, bz, 0, 0, 0, { em: 0.2, tex: 'fab' }); b.box(1.2, 0.1, 1.4, 0x8a2a2a, bx, 0.7, bz - 0.3, 0, 0, 0, { em: 0.18, tex: 'fab' }); b.box(0.8, 0.14, 0.4, 0xf0ead8, bx, 0.72, bz + 0.75, 0, 0, 0, { em: 0.22, tex: 'fab' }); b.box(1.2, 0.9, 0.08, 0x5a3a22, bx, 0.7, bz + 1.05); b.solid(bx - 0.65, bx + 0.65, bz - 1.1, bz + 1.1);
      b.spot({ id: 'bed', x: bx + 1.1, z: bz, label: 'lie down for a moment' }); }
    // Schreibtisch mit Lampe, Funkgerät und Logbuch: hier gibt es das Menü und den Katalog
    { const dx = -w * 0.08, dz = BK - 0.5; b.box(1.6, 0.06, 0.8, 0x6a4a2a, dx, 0.76, dz, 0, 0, 0, { em: 0.16 }); b.box(1.55, 0.7, 0.05, 0x5a3a22, dx, 0.4, dz + 0.35); b.solid(dx - 0.8, dx + 0.8, dz - 0.4, dz + 0.4); P.chair(b, dx, dz - 0.85, PI, 0x5a3a2a);
      b.box(0.4, 0.3, 0.4, 0x2a2a2a, dx - 0.4, 0.95, dz); b.box(0.32, 0.2, 0.02, 0x6aa06a, dx - 0.4, 0.97, dz - 0.21, 0, 0, 0, { b: true }); b.box(0.45, 0.04, 0.32, 0x7a2a20, dx + 0.3, 0.8, dz - 0.05, 0, 0.2, 0, { em: 0.2 });
      b.cyl(0.02, 0.1, 0.4, 6, 0x2a2a2a, dx + 0.65, 0.96, dz + 0.1); b.cyl(0.14, 0.05, 0.12, 8, 0x3a5a3a, dx + 0.65, 1.2, dz, 0.5); b.glow(0xffd08a, 2.4, dx + 0.65, 1.12, dz - 0.1);
      b.spot({ id: 'desk', x: dx, z: dz - 1.2, label: 'sit at the desk (repairs, shop, hangar)' }); b.spot({ id: 'catalogue', x: dx + 1.2, z: dz - 1.1, label: 'leaf through the mail-order catalogue' });
      b.spot({ id: 'board', x: dx - 1.6, z: dz - 1.1, label: 'look at the contracts pinned by the radio' });
      b.box(1.2, 0.8, 0.04, 0x9a7048, dx - 1.6, 1.6, BK - 0.06, 0, 0, 0, { em: 0.2, tex: 'fab' }); for (let k = 0; k < 5; k++) b.box(0.3, 0.22, 0.01, [0xf0ead8, 0xe8d890, 0xd8e8f0][k % 3], dx - 2.0 + (k % 3) * 0.4, 1.45 + Math.floor(k / 3) * 0.3, BK - 0.09, 0, 0, (rnd() - 0.5) * 0.2, { em: 0.4 }); }
    // Werkstatt vorn rechts
    { const X = w / 2 - 0.75; P.bench(b, X, d * 0.05, -PI / 2, 3.6, rnd); P.toolchest(b, X - 0.1, d * 0.05 - 2.7, -PI / 2); P.compressor(b, X - 0.1, d * 0.05 + 2.8); P.extinguisher(b, w / 2 - 0.3, 1.1, -d * 0.25); P.tires(b, X - 0.2, -d * 0.33, 3);
      for (let k = 0; k < 3; k++) P.drum(b, X - 0.2 + (k % 2) * -0.68, -d * 0.12 + k * 0.4, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k]); P.prop(b, w / 2 - 0.4, d * 0.28, -PI / 2); }
    P.ladder(b, -w / 2 + 0.55, -d * 0.1, PI / 2, 3.2); P.cones(b, -w / 2 + 1.4, -d / 2 + 1.6, 3); P.chocks(b, -w / 2 + 2.4, -d / 2 + 1.4);
  }

  /* ---------- Deko für die eigene Halle: Plätze mit wechselbaren Stücken ---------- */
  const DECOR = {
    rug: { label: 'rug', at: [-0.24, 0.2], opts: [['none', 'bare boards', 0], ['red', 'red wool rug', 0], ['blue', 'blue braided rug', 14], ['sheep', 'sheepskin', 22]] },
    sofa: { label: 'seat', at: [-0.24, 0.26], opts: [['couch', 'old green couch', 0], ['leather', 'cracked leather chesterfield', 40], ['chairs', 'two armchairs', 26], ['none', 'nothing', 0]] },
    stove: { label: 'stove', at: [-0.05, 0.3], opts: [['iron', 'cast-iron stove', 0], ['drum', 'drum heater', 0], ['tiled', 'green tiled stove', 55]] },
    lights: { label: 'lights', at: [0, 0], opts: [['none', 'no string lights', 0], ['warm', 'warm string lights', 12], ['colour', 'coloured string lights', 18], ['lanterns', 'paper lanterns', 24]] },
    wall: { label: 'wall pictures', at: [-0.3, 0.46], opts: [['posters', 'travel posters', 0], ['map', 'big map with red thread', 16], ['photos', 'family photographs', 10], ['none', 'bare wall', 0]] },
    plant: { label: 'corner', at: [-0.46, 0.04], opts: [['none', 'empty corner', 0], ['fir', 'potted fir', 12], ['xmas', 'decorated tree', 30], ['guitar', 'guitar on a stand', 28]] },
    shelf: { label: 'shelf', at: [-0.44, 0.24], opts: [['books', 'books', 0], ['models', 'model aircraft', 34], ['jars', 'jars and tins', 8], ['trophies', 'trophies', 45]] },
    pet: { label: 'basket', at: [-0.12, 0.2], opts: [['none', 'empty basket', 0], ['cat', 'a sleeping cat', 60], ['dog', 'an old dog', 60]] },
    flag: { label: 'banner', at: [0, 0.48], opts: [['none', 'no banner', 0], ['pennants', 'pennant garland', 10], ['flag', 'big flag', 18]] },
    paint: { label: 'wall colour', at: [0.18, 0.47], opts: [['oak', 'oak boards', 0], ['red', 'barn red', 20], ['green', 'forest green', 20], ['white', 'whitewash', 20]] },
    jukebox: { label: 'music', at: [0.06, 0.46], opts: [['none', 'nothing', 0], ['gram', 'gramophone', 30], ['juke', 'jukebox', 90]] }
  };
  const PAINT = { oak: 0x9a7a58, red: 0x8a3a2c, green: 0x4a6048, white: 0xd8d2c4 };
  function decorItem(slot, id, S) {
    const b = Builder(), w = S.w, d = S.d, BK = d / 2 - 0.6;
    if (slot === 'rug') { if (id === 'red') P.rug(b, 0, 0, 3.4, 2.4, 0x8a2a22); else if (id === 'blue') { for (let k = 0; k < 5; k++) b.cyl(1.4 - k * 0.26, 1.4 - k * 0.26, 0.02 + k * 0.002, 20, [0x2a4a6a, 0x5a7a9a, 0x2a3a5a, 0x8aa0b0, 0x3a5a7a][k], 0, 0.14 + k * 0.002, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); } else if (id === 'sheep') b.sph(1, 0xf0ead8, 0, 0.12, 0, 1.0, 0.05, 0.7, { em: 0.2, tex: 'fab' }); }
    else if (slot === 'sofa') { if (id === 'couch') P.couch(b, 0, 0, 0, 0x4a5a3a); else if (id === 'leather') { P.couch(b, 0, 0, 0, 0x5a2a1a); for (let k = 0; k < 8; k++) b.sph(0.03, 0x2a1a10, -0.9 + k * 0.26, 0.75, 0.24); } else if (id === 'chairs') { for (const s of [-0.8, 0.8]) b.at(s, 0, 0, s * 0.3, () => { b.box(0.9, 0.42, 0.85, 0x6a4a3a, 0, 0.21, 0, 0, 0, 0, { em: 0.14, tex: 'fab' }); b.box(0.9, 0.6, 0.2, 0x6a4a3a, 0, 0.62, 0.34, -0.15, 0, 0, { em: 0.14, tex: 'fab' }); for (const q of [-1, 1]) b.box(0.18, 0.62, 0.85, 0x5a3a2a, q * 0.42, 0.31, 0, 0, 0, 0, { em: 0.12 }); b.solid(-0.5, 0.5, -0.45, 0.45); }); } }
    else if (slot === 'stove') { if (id === 'iron') { b.box(0.8, 0.7, 0.6, 0x1e1e1e, 0, 0.5, 0, 0, 0, 0, { em: 0.05, tex: 'metal' }); for (const [x, z] of [[-0.33, -0.23], [0.33, -0.23], [-0.33, 0.23], [0.33, 0.23]]) b.box(0.06, 0.15, 0.06, 0x1e1e1e, x, 0.08, z); b.box(0.36, 0.26, 0.03, 0xff7a2a, 0, 0.5, -0.31, 0, 0, 0, { b: true }); b.cyl(0.09, 0.09, 5.5, 8, 0x1e1e1e, 0, 3.6, 0.1); b.glow(0xff8a3a, 3.2, 0, 0.5, -0.5); b.box(0.5, 0.3, 0.3, 0x6a4a2a, 0.75, 0.15, 0); for (let k = 0; k < 6; k++) b.cyl(0.07, 0.07, 0.45, 6, 0x7a5a3a, 0.62 + (k % 3) * 0.13, 0.36 + Math.floor(k / 3) * 0.13, 0, 0, 0, PI / 2); b.solid(-0.45, 1.0, -0.35, 0.35); }
      else if (id === 'drum') P.heater(b, 0, 0); else { b.box(1.0, 1.9, 0.9, 0x3a6a4a, 0, 0.95, 0, 0, 0, 0, { em: 0.18, tex: 'metal' }); for (let y = 0.3; y < 1.9; y += 0.32) b.box(1.02, 0.03, 0.92, 0x2a4a3a, 0, y, 0); b.box(0.3, 0.3, 0.03, 0xff7a2a, 0, 0.55, -0.46, 0, 0, 0, { b: true }); b.box(1.1, 0.1, 1.0, 0xd8d0b8, 0, 1.95, 0, 0, 0, 0, { em: 0.2 }); b.glow(0xff8a3a, 2.6, 0, 0.55, -0.6); b.solid(-0.55, 0.55, -0.5, 0.5); } }
    else if (slot === 'lights') { if (id !== 'none') { const cols = id === 'warm' ? [0xffc870] : id === 'colour' ? [0xff4a3a, 0x3aff6a, 0x3a8aff, 0xffd03a] : [0xffa050]; const hW = S.hW;
      for (const zz of [-d * 0.2, d * 0.1, d * 0.32]) for (let k = 0; k <= 22; k++) { const t = k / 22, x = -w / 2 + 0.6 + t * (w - 1.2), y = hW - 0.4 - Math.sin(t * PI) * 1.2; const c = cols[k % cols.length]; if (id === 'lanterns') { if (k % 3) continue; b.sph(0.22, c, x, y - 0.25, zz, 1, 1.2, 1, { b: true }); b.glow(c, 1.6, x, y - 0.25, zz); } else { b.sph(0.06, c, x, y, zz, 1, 1.3, 1, { b: true }); if (k % 2 === 0) b.glow(c, 0.9, x, y, zz); } if (k) b.beam([x, y, zz], [-w / 2 + 0.6 + (k - 1) / 22 * (w - 1.2), hW - 0.4 - Math.sin((k - 1) / 22 * PI) * 1.2, zz], 0.012, 0x1a1a1a); } } }
    else if (slot === 'wall') { if (id === 'posters') { poster(b, 'plane', -0.9, 1.9, 0, PI); poster(b, 'hills', 0, 1.9, 0, PI); poster(b, 'fish', 0.9, 1.9, 0, PI); } else if (id === 'map') { const me = poster(b, 'map', 0, 1.9, 0, PI, 2.6); b.box(2.1, 2.7, 0.03, 0x4a3422, 0, 1.9, 0.02); } else if (id === 'photos') { for (let k = 0; k < 7; k++) { const x = -1.1 + (k % 4) * 0.7 + (k > 3 ? 0.35 : 0), y = 1.6 + (k > 3 ? 0.6 : 0); b.box(0.42, 0.52, 0.03, 0x3a2a1a, x, y, 0.01); b.box(0.34, 0.44, 0.01, [0xb8a888, 0xa09080, 0xc8b898, 0x9a8a7a][k % 4], x, y, -0.01, 0, 0, 0, { em: 0.35 }); } } }
    else if (slot === 'plant') { if (id === 'fir' || id === 'xmas') { b.cyl(0.32, 0.26, 0.45, 10, 0x8a4a2a, 0, 0.22, 0, 0, 0, 0, { em: 0.15 }); for (let k = 0; k < 4; k++) b.cyl(0.0, 0.85 - k * 0.18, 0.75, 8, 0x2a4a30, 0, 0.9 + k * 0.42, 0, 0, 0, 0, { em: 0.1 }); if (id === 'xmas') { for (let k = 0; k < 16; k++) { const a = k * 2.4, h = 0.75 + (k / 16) * 1.5, r = 0.75 - (k / 16) * 0.6; const c = [0xff3a2a, 0xffd03a, 0x3a8aff, 0xf0f0f0][k % 4]; b.sph(0.06, c, Math.cos(a) * r, h, Math.sin(a) * r, 1, 1, 1, { b: true }); } b.sph(0.12, 0xffd03a, 0, 2.55, 0, 1, 1, 1, { b: true }); b.glow(0xffd070, 3, 0, 1.6, 0); for (let k = 0; k < 3; k++) b.box(0.4, 0.3, 0.4, [0xa02a20, 0x2a5a8a, 0xd8b23a][k], -0.5 + k * 0.5, 0.15, -0.6 + (k % 2) * 0.2, 0, k * 0.4, 0, { em: 0.2 }); } b.solid(-0.5, 0.5, -0.5, 0.5); }
      else if (id === 'guitar') { b.box(0.05, 0.9, 0.05, 0x2a2a2a, 0, 0.45, 0.15, 0.2, 0, 0); b.sph(0.22, 0x9a5a2a, 0, 0.45, 0, 1, 1.25, 0.35, { em: 0.2 }); b.sph(0.17, 0x9a5a2a, 0, 0.85, 0.02, 1, 1, 0.35, { em: 0.2 }); b.box(0.06, 0.75, 0.04, 0x3a2a1a, 0, 1.35, 0.06, 0.1, 0, 0); b.cyl(0.05, 0.05, 0.02, 10, 0x1a1a1a, 0, 0.55, -0.09, PI / 2); } }
    else if (slot === 'shelf') { b.box(1.6, 0.04, 0.3, 0x7a5a3a, 0, 1.5, 0, 0, 0, 0, { em: 0.16 }); b.box(1.6, 0.04, 0.3, 0x7a5a3a, 0, 2.1, 0, 0, 0, 0, { em: 0.16 });
      for (const y of [1.52, 2.12]) { if (id === 'books') { let x = -0.75; while (x < 0.7) { const t = 0.04 + Math.random() * 0.05, h = 0.2 + Math.random() * 0.12; b.box(t, h, 0.22, [0x7a2a22, 0x2a4a6a, 0x3a5a3a, 0x8a6a3a, 0x5a3a5a][Math.floor(Math.random() * 5)], x + t / 2, y + h / 2, 0, 0, 0, 0, { em: 0.2 }); x += t + 0.005; } }
        else if (id === 'models') { for (const x of [-0.5, 0.1, 0.6]) { b.box(0.36, 0.04, 0.05, 0xd8d0c0, x, y + 0.18, 0, 0, 0, 0, { em: 0.3 }); b.box(0.04, 0.04, 0.4, 0xd8d0c0, x, y + 0.18, 0, 0, 0, 0, { em: 0.3 }); b.box(0.1, 0.02, 0.04, [0xa02a20, 0x2a5a8a, 0xd8b23a][Math.abs(Math.round(x * 3)) % 3], x - 0.12, y + 0.2, 0); b.box(0.01, 0.14, 0.01, 0x2a2a2a, x, y + 0.08, 0); } }
        else if (id === 'jars') { for (let k = 0; k < 9; k++) b.cyl(0.06, 0.06, 0.16, 8, [0xc8a060, 0xa04a30, 0xe8e0c0, 0x5a7a4a, 0xb0b0a8][k % 5], -0.7 + k * 0.17, y + 0.08, 0, 0, 0, 0, { em: 0.22 }); }
        else { for (const x of [-0.5, 0, 0.5]) { b.cyl(0.05, 0.08, 0.06, 8, 0x3a2a1a, x, y + 0.03, 0); b.cyl(0.015, 0.015, 0.14, 6, 0xd8b23a, x, y + 0.13, 0, 0, 0, 0, { em: 0.4 }); b.cyl(0.08, 0.03, 0.12, 10, 0xd8b23a, x, y + 0.26, 0, 0, 0, 0, { em: 0.45 }); } } } }
    else if (slot === 'pet') { b.cyl(0.42, 0.36, 0.18, 12, 0x8a6a3a, 0, 0.09, 0, 0, 0, 0, { em: 0.15, tex: 'fab' }); b.cyl(0.36, 0.36, 0.06, 12, 0xa03a2a, 0, 0.17, 0, 0, 0, 0, { em: 0.18, tex: 'fab' });
      if (id === 'cat') { b.sph(0.2, 0x5a4a3a, 0, 0.3, 0, 1.2, 0.6, 0.9, { em: 0.18 }); b.sph(0.1, 0x5a4a3a, 0.2, 0.32, -0.12, 1, 0.9, 1, { em: 0.18 }); b.cyl(0.0, 0.04, 0.07, 4, 0x5a4a3a, 0.17, 0.42, -0.16); b.cyl(0.0, 0.04, 0.07, 4, 0x5a4a3a, 0.25, 0.42, -0.1); b.geo(new THREE.TorusGeometry(0.2, 0.04, 4, 10, PI * 1.2), 0x5a4a3a, { em: 0.18 }, 0, 0.24, 0, PI / 2, 0, 0.6); }
      else if (id === 'dog') { b.sph(0.3, 0xa08050, 0, 0.36, 0, 1.3, 0.6, 0.8, { em: 0.18 }); b.sph(0.15, 0xa08050, 0.36, 0.36, -0.15, 1.2, 0.9, 1, { em: 0.18 }); b.sph(0.07, 0x5a3a2a, 0.36, 0.42, -0.06, 0.6, 1.4, 0.5); b.sph(0.07, 0x5a3a2a, 0.36, 0.42, -0.25, 0.6, 1.4, 0.5); b.sph(0.03, 0x1a1a1a, 0.53, 0.36, -0.15); } b.solid(-0.42, 0.42, -0.42, 0.42); }
    else if (slot === 'flag') { if (id === 'pennants') { for (let k = 0; k < 24; k++) { const t = k / 23, x = -w * 0.42 + t * w * 0.84, y = S.hW + 0.6 - Math.sin(t * PI) * 1.0; b.geo(new THREE.ConeGeometry(0.18, 0.4, 3), [0xa02a20, 0xd8b23a, 0x2a5a8a, 0xf0ead8][k % 4], { em: 0.25 }, x, y - 0.2, 0, PI, 0, 0); } }
      else if (id === 'flag') { b.box(3.2, 2.0, 0.03, 0x2a4a7a, 0, S.hW - 0.2, 0, 0, 0, 0, { em: 0.25, tex: 'fab' }); b.box(3.2, 0.36, 0.035, 0xd8b23a, 0, S.hW - 0.2, -0.01, 0, 0, 0, { em: 0.3 }); b.box(0.36, 2.0, 0.035, 0xd8b23a, -0.6, S.hW - 0.2, -0.01, 0, 0, 0, { em: 0.3 }); } }
    else if (slot === 'jukebox') { if (id === 'gram') { b.box(0.5, 0.75, 0.5, 0x5a3a22, 0, 0.375, 0, 0, 0, 0, { em: 0.16 }); b.cyl(0.2, 0.2, 0.03, 16, 0x1a1a1a, 0, 0.77, 0); b.cyl(0.03, 0.3, 0.45, 12, 0xd8b23a, 0.12, 1.05, 0.15, -0.7, 0, 0.4, { em: 0.35 }); b.solid(-0.3, 0.3, -0.3, 0.3); }
      else if (id === 'juke') { b.box(0.9, 1.5, 0.6, 0x6a2a1a, 0, 0.75, 0, 0, 0, 0, { em: 0.2 }); b.geo(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 14, 1, false, 0, PI), 0x6a2a1a, { em: 0.2 }, 0, 1.5, 0, PI / 2, 0, PI / 2); b.box(0.7, 0.5, 0.02, 0xffb040, 0, 1.05, -0.31, 0, 0, 0, { b: true }); b.box(0.7, 0.04, 0.02, 0xff5a3a, 0, 0.6, -0.31, 0, 0, 0, { b: true }); b.glow(0xffa040, 2.6, 0, 1.05, -0.6); b.solid(-0.47, 0.47, -0.32, 0.32); } }
    b.done(); return b;
  }

  /* ---------- Schneefeld auf der eigenen Piste ---------- */
  function snowField(len, wid, nx, nz) {
    const g = new THREE.PlaneGeometry(len, wid * (nz + 2) / nz, nx, nz + 2); g.rotateX(-PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf2f5f8, flatShading: false, emissive: 0x2a2e34, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const pos = g.attributes.position, cols = nx + 1;
    // Tiefe je Zelle → Höhe je Eckpunkt (Mittel der angrenzenden Zellen); Randreihen sind die Wälle neben der Piste
    function set(depth, berm) {
      for (let j = 0; j <= nz + 2; j++) for (let i = 0; i <= nx; i++) {
        let v;
        if (j === 0 || j === nz + 2) v = -0.35;
        else if (j === 1 || j === nz + 1) { const s = j === 1 ? 0 : 1, bi = Math.min(nx - 1, i), bv = berm ? (berm[s][bi] + berm[s][Math.max(0, i - 1)]) * 0.5 : 0; v = 0.12 + bv * 0.9 + Math.sin(i * 1.7) * 0.05; }
        else { let sum = 0, c = 0; for (const di of [-1, 0]) for (const dj of [-2, -1]) { const ci = i + di, cj = j + dj; if (ci < 0 || ci >= nx || cj < 0 || cj >= nz) continue; sum += depth[cj * nx + ci]; c++; } const dd = c ? sum / c : 0; v = dd < 0.02 ? -0.12 : 0.04 + dd * 0.55; }
        pos.setY(j * cols + i, v);
      }
      pos.needsUpdate = true; g.computeVertexNormals();
    }
    return { mesh: m, set };
  }

  /* ---------- die Schneeraupe ---------- */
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
    { const bb = Builder(); for (let k = 0; k < 7; k++) { const a = -0.6 + k * 0.2; bb.box(3.6, 0.2, 0.1, 0xd9b02a, 0, 0.18 + k * 0.17, -Math.cos(a) * 0.35 + 0.35 - k * 0.0, a, 0, 0, { tex: 'metal' }); } bb.box(3.6, 0.1, 0.18, 0x2a2a2a, 0, 0.05, -0.05); bb.box(0.12, 1.25, 0.12, 0x2a2a2a, -1.8, 0.65, 0.1); bb.box(0.12, 1.25, 0.12, 0x2a2a2a, 1.8, 0.65, 0.1); for (let k = 0; k < 9; k++) bb.box(0.18, 0.18, 0.04, k % 2 ? 0x1a1a1a : 0xd9b02a, -1.6 + k * 0.4, 1.32, 0.18); bb.done(); blade.add(bb.group); }
    blade.position.set(0, 0, -2.85); b.dyn.add(blade);
    for (const s of [-0.6, 0.6]) { b.beam([s, 0.8, -1.9], [s * 1.6, 0.6, -2.7], 0.12, 0x2a2a2a); b.beam([s, 1.4, -1.9], [s * 1.2, 1.0, -2.6], 0.08, 0x8a8a8a); }
    // Rundumleuchte
    const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a20 })); bcn.position.set(0.6, 2.82, 1.2); b.dyn.add(bcn); const bg = Models.glowSprite(0xff8a20, 3); bg.position.copy(bcn.position); b.dyn.add(bg);
    b.done(); const g = b.group; g.userData.blade = blade; g.userData.beacon = [bcn, bg];
    return g;
  }

  /* ---------- Ausstattung des Flugfelds (in Pisten-Koordinaten der Flughafengruppe) ---------- */
  function dressAirport(ap, L, Wd, size, hg) {
    const b = Builder(), rnd = rngOf(ap.x * 3 + ap.z * 7), side = Wd / 2, big = size === 'large', strip = size === 'strip';
    // Schneewälle entlang der Piste (geräumt), mit Lücken an den Rollwegen
    for (const s of [-1, 1]) for (let x = -L / 2 + 6; x < L / 2 - 6; x += 7 + rnd() * 5) { if (s > 0 && Math.abs(x - (hg ? hg.x : 1e9)) < 30) continue; P.snowpile(b, x, s * (side + 5 + rnd() * 2), 6 + rnd() * 6, 2.2 + rnd() * 1.5, 0.5 + rnd() * 0.6); }
    // Rollhalt- und Richtungsschilder
    for (const x of [-L * 0.42, L * 0.2]) { b.box(2.2, 1.0, 0.2, 0x1a1a1a, x + 14, 0.9, side + 11); sign(b, 'A ←', x + 14, 0.9, side + 10.88, PI, 2.0, 'warn'); for (const dx of [-0.9, 0.9]) b.box(0.1, 0.5, 0.1, 0x3a3a3a, x + 14 + dx, 0.25, side + 11); }
    if (hg) {
      const hz = hg.z, hx = hg.x, d = hg.S.d, w = hg.S.w;
      // Vorplatz vor dem Tor
      b.box(hg.S.doorW + 6, 0.05, 16, 0x2e3239, hx, 0.2, hz - d / 2 - 8, 0, 0, 0, {});
      for (let k = 0; k < 6; k++) b.box(0.3, 0.02, 4, 0xd8b23a, hx, 0.24, hz - d / 2 - 4 - k * 5, 0, 0, 0, { em: 0.2 });
      // Fahrzeuge, Fässer und Kisten neben der Halle
      const vx = hx + w / 2 + hg.S.doorW / 2 + 5;
      if (!ap.own) truck(b, vx + 2, hz - d / 2 + 4, 0.15 + rnd() * 0.3, strip ? 'cargo' : 'fuel');
      if (!strip) truck(b, hx - w / 2 - hg.S.doorW / 2 - 7, hz - d / 2 + 6, -0.2 - rnd() * 0.3, 'plow');
      if (big || size === 'medium') { baggage(b, vx + 9, hz - d / 2 - 2, 0.4, 3); truck(b, vx + 16, hz + 6, -0.1, 'deice'); }
      for (let k = 0; k < 6; k++) P.drum(b, hx - w / 2 - 3 - (k % 3) * 0.7, hz + d / 2 - 2 - Math.floor(k / 3) * 0.7, [0x2a4a7a, 0xa83a26, 0x3a5a3a][k % 3]);
      P.pallet(b, hx - w / 2 - 4, hz + 2, 0.3); P.pallet(b, hx - w / 2 - 5.6, hz + 3.5, -0.2); P.crate(b, hx - w / 2 - 3.2, hz + 5.2, 1.1, 0x7a6a52);
      // Lampenmasten, Bank, Telefonzelle, Briefkasten, Windfahne
      for (const k of [-1, 1]) P.lightPost(b, hx + k * (w / 2 + 4), hz - d / 2 - 6, 7);
      b.at(hx - w / 2 - 8, 0, hz - d / 2 - 6, 0.2, () => { b.box(2.0, 0.08, 0.45, 0x7a5a3a, 0, 0.46, 0, 0, 0, 0, {}); b.box(2.0, 0.4, 0.06, 0x7a5a3a, 0, 0.8, 0.2); for (const x of [-0.85, 0.85]) b.box(0.08, 0.46, 0.4, 0x2a2a2a, x, 0.23, 0); b.box(2.0, 0.04, 0.4, 0xeef3f8, 0, 0.52, 0); b.solid(-1.0, 1.0, -0.25, 0.25); });
      if (ap.own) homeYard(b, hx, hz, w, d, hg.S.doorW, L, Wd, rnd);
      else b.at(hx + w / 2 + 3, 0, hz + d / 2 - 3, 0, () => { b.box(1.1, 2.4, 1.1, 0xa02a20, 0, 1.2, 0, 0, 0, 0, { tex: 'metal' }); b.box(0.9, 1.4, 0.04, 0xffe0a8, 0, 1.4, -0.56, 0, 0, 0, { b: true }); b.box(1.2, 0.12, 1.2, 0xeef3f8, 0, 2.46, 0); b.glow(0xffd8a0, 3, 0, 1.6, -0.9); b.solid(-0.6, 0.6, -0.6, 0.6); });
      // Zaun um den Vorplatz mit Tor
      const fz = hz + d / 2 + 12, fx0 = hx - w / 2 - 24, fx1 = hx + w / 2 + 30;
      for (let x = fx0; x <= fx1; x += 3) { b.box(0.1, 1.9, 0.1, 0x5a6068, x, 0.95, fz); if (x + 3 <= fx1) { b.box(3, 0.06, 0.05, 0x6a7078, x + 1.5, 1.85, fz); b.box(3, 1.6, 0.01, 0x8a9098, x + 1.5, 1.0, fz, 0, 0, 0, { b: true, op: 0.22 }); } }
      b.solid(fx0, fx1, fz - 0.1, fz + 0.1);
    }
    if (!strip) for (let k = 0; k < 4; k++) P.lightPost(b, -L * 0.3 + k * L * 0.2, side + 30, 8);
    b.done(); return b;
  }

  // Rund um die eigene Halle: Laternen entlang der Piste, Holzstapel, Tank, Briefkasten, Schild
  function homeYard(b, hx, hz, w, d, doorW, L, Wd, rnd) {
    for (let x = -L / 2 + 20; x <= L / 2 - 20; x += 76) for (const s of [-1, 1]) {
      const z = s * (Wd / 2 + 9); b.box(0.22, 3.2, 0.22, 0x3a2a1e, x, 1.6, z); b.box(0.9, 0.1, 0.1, 0x3a2a1e, x, 3.1, z + s * 0.3);
      b.box(0.36, 0.5, 0.36, 0x2a2a2a, x, 2.7, z + s * 0.7); b.box(0.28, 0.36, 0.28, 0xffc878, x, 2.68, z + s * 0.7, 0, 0, 0, { b: true }); b.glow(0xffb860, 7, x, 2.7, z + s * 0.7); b.solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
    }
    // Holzstapel unter einem kleinen Dach an der Seitenwand
    { const x = hx + w / 2 + 2.2; b.box(1.8, 0.12, 6.4, 0x4a3a2c, x, 2.6, hz + 2, 0, 0, 0.2); for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) b.cyl(0.13, 0.13, 1.3, 6, [0x7a5a3a, 0x8a6a42, 0x6a4a2e][(r + k) % 3], x, 0.15 + r * 0.25, hz - 0.9 + k * 0.42, PI / 2, 0, 0, { em: 0.1 }); b.box(1.4, 0.2, 5.8, 0xeef3f8, x, 1.45, hz + 2); b.solid(x - 0.8, x + 0.8, hz - 1.2, hz + 5.2);
      b.box(0.5, 0.5, 0.5, 0x6a4a2e, x - 1.6, 0.25, hz + 6.5); b.box(0.04, 0.5, 0.04, 0x8a8a8a, x - 1.6, 0.7, hz + 6.4, 0.4, 0, 0); b.box(0.04, 0.4, 0.2, 0x5a5a5a, x - 1.6, 0.85, hz + 6.25, 0.4, 0, 0); }
    // Tank auf Böcken mit Leiter
    { const x = hx + w / 2 + 6, z = hz + d / 2 - 5; b.cyl(1.2, 1.2, 4.2, 12, 0x6a7a5a, x, 2.2, z, PI / 2, 0, 0, { tex: 'metal' }); for (const dz of [-1.4, 1.4]) b.box(2.2, 1.0, 0.25, 0x3a3a3a, x, 0.5, z + dz); b.box(1.6, 0.12, 3.6, 0xeef3f8, x, 3.42, z); b.solid(x - 1.3, x + 1.3, z - 2.2, z + 2.2); }
    // Briefkasten und Schild an der Zufahrt
    { const x = hx - w / 2 - 6, z = hz - d / 2 - 12; b.box(0.12, 1.2, 0.12, 0x4a3422, x, 0.6, z); b.box(0.4, 0.32, 0.6, 0x2a5a8a, x, 1.35, z, 0, 0, 0, { tex: 'metal' }); b.box(0.05, 0.22, 0.04, 0xc02a20, x + 0.23, 1.45, z - 0.2); b.box(0.42, 0.06, 0.62, 0xeef3f8, x, 1.53, z); }
    { const x = -L / 2 + 30, z = Wd / 2 + 22; for (const dx of [-1.4, 1.4]) b.box(0.18, 2.2, 0.18, 0x4a3422, x + dx, 1.1, z); b.solid(x - 1.6, x + 1.6, z - 0.2, z + 0.2); sign(b, 'LANTERN FIELD · PRIVATE', x, 1.9, z - 0.12, PI, 3.4, 'wood'); }
    // Fußspuren-Pfad und Laternen vom Tor zum Holzstapel
    for (let k = 0; k < 3; k++) P.lightPost(b, hx - w / 2 - 2, hz - d / 2 - 4 - k * 12, 4.2, 0xffc070);
  }
  // Lage der begehbaren Halle eines Flughafens in seinen Pisten-Koordinaten (passend zu Models.buildAirport)
  function specFor(ap, L, Wd, size) {
    const side = Wd / 2, big = size === 'large', name = ap.name;
    if (ap.own) return { x: -L * 0.18, z: side + 46, S: { w: 34, d: 26, hW: 8.8, style: 'home', name: 'LANTERN FIELD', seed: 99 } };
    if (size === 'strip') return { x: -L / 2 + 150, z: side + 50, S: { w: 30, d: 24, hW: 8.8, style: 'wood', name, num: 1, seed: ap.x } };
    if (size === 'small') return { x: -L * 0.32, z: side + 100, S: { w: 42, d: 30, hW: 10.5, style: 'steel', name, num: 1, seed: ap.x } };
    const tw0 = side + (big ? 75 : 58), apZ = tw0 + (big ? 120 : 80), apD = big ? 170 : 110, hz = apZ + apD / 2 + 30;
    if (big) return { x: -L * 0.42, z: hz + 10, S: { w: 72, d: 48, hW: 18, style: 'steel', name, num: 1, seed: ap.x } };
    return { x: -L * 0.36, z: hz, S: { w: 56, d: 38, hW: 15.5, style: 'steel', name, num: 1, seed: ap.x } };
  }

  const paintMat = () => mat(0x9a7a58, { em: 0.16, tex: 'fab', id: 'paint' });
  return { build, furnish, decorItem, DECOR, PAINT, paintMat, snowField, snowcat, dressAirport, specFor, truck, P };
})();
