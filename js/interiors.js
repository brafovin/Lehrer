'use strict';
/* FLEW BY – begehbare Innenräume der großen Maschinen und Instrumentenbretter für die Ego-Perspektive.
   Alles in Modellkoordinaten (Meter, Nase bei −Z, +X rechts). Statische Teile werden pro Material zu einem
   einzigen Mesh verschmolzen, damit ein ganzes Luftschiff nur ein paar Draw-Calls kostet.
   Begehbare Flächen sind Zonen (Rechteck in x/z, Boden linear entlang z); was außerhalb liegt, ist Wand. */
const Interiors = (function () {
  const PI = Math.PI, A0 = -PI / 2, A1 = PI * 1.5;
  const MC = {};
  /* Abgenutzte Oberflächen: grobe Pixeltexturen (Lack mit Kratzern, Nieten und Schmutz; Sitzstoff; Riffelblech).
     Werden mit der Grundfarbe multipliziert und auch aufs Eigenleuchten gelegt, damit die Abnutzung im Dunkeln bleibt. */
  const TX = {};
  function wornTex(kind) {
    if (TX[kind]) return TX[kind];
    const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    let sd = kind === 'fab' ? 31 : kind === 'floor' ? 57 : 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const V = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) V[i] = (kind === 'fab' ? 222 : 226) + (rnd() - 0.5) * (kind === 'fab' ? 26 : 16);
    const at = (x, y) => ((y + N) % N) * N + ((x + N) % N), add = (x, y, v) => { V[at(x, y)] += v; };
    if (kind === 'fab') {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) add(x, y, ((x + y) & 1 ? 8 : -8) + (x % 4 === 0 ? -10 : 0));
      for (let k = 0; k < 5; k++) { const cx = rnd() * N, cy = rnd() * N, r = 4 + rnd() * 9; for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) if (x * x + y * y < r * r) add(Math.floor(cx + x), Math.floor(cy + y), 14 * (1 - (x * x + y * y) / (r * r))); }   // durchgesessene, blanke Stellen
      for (let k = 0; k < 3; k++) { const cx = rnd() * N, cy = rnd() * N; for (let i = 0; i < 9; i++) add(Math.floor(cx + i), Math.floor(cy + (i % 3)), -38); }   // Naht, Flicken
    } else {
      for (let i = 0; i < N; i++) { add(i, 0, -46); add(i, 1, 16); add(0, i, -46); add(1, i, 16); }   // Plattenstoß
      if (kind === 'floor') { for (let y = 3; y < N; y += 6) for (let x = 3 + (y % 12 ? 3 : 0); x < N; x += 6) { add(x, y, 34); add(x + 1, y, 18); add(x, y + 1, -20); } }   // Riffelblech
      else for (let i = 4; i < N; i += 6) for (const [x, y] of [[i, 4], [4, i]]) { add(x, y, 34); add(x + 1, y + 1, -26); }   // Nietenreihen
      for (let k = 0; k < 16; k++) { let x = rnd() * N, y = rnd() * N; const a = rnd() * 6.28, l = 3 + rnd() * 12; for (let i = 0; i < l; i++) { add(Math.floor(x), Math.floor(y), 30); x += Math.cos(a); y += Math.sin(a); } }   // Kratzer
      for (let k = 0; k < 7; k++) { const cx = rnd() * N, cy = rnd() * N, r = 0.8 + rnd() * 1.6; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= r * r) add(Math.floor(cx + x), Math.floor(cy + y), -38); }   // abgeplatzter Lack
      for (let k = 0; k < 3; k++) { const cx = rnd() * N, cy = rnd() * N, r = 6 + rnd() * 10; for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) { const q = (x * x + y * y) / (r * r); if (q < 1) add(Math.floor(cx + x), Math.floor(cy + y + q * 4), -15 * (1 - q)); } }   // Schmutz, Ölfleck
      for (let x = 0; x < N; x++) { const len = Math.floor(rnd() * rnd() * 14); for (let y = 0; y < len; y++) add(x, N - 1 - y, -18 * (1 - y / 14)); }   // Laufspuren
    }
    for (let i = 0; i < N * N; i++) { const v = Math.max(60, Math.min(255, V[i])); d[i * 4] = v; d[i * 4 + 1] = v * 0.985; d[i * 4 + 2] = v * 0.96; d[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace;
    return (TX[kind] = t);
  }
  // Würfelprojektion: jede Fläche bekommt UVs aus den zwei Achsen quer zu ihrer Normalen (eine Kachel ≈ 1,1 m)
  function projUV(geo, k) {
    k = k || 0.9; const p = geo.attributes.position.array, n = p.length / 3, uv = new Float32Array(n * 2), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let t = 0; t + 2 < n; t += 3) {
      A.fromArray(p, t * 3); B.fromArray(p, t * 3 + 3); C.fromArray(p, t * 3 + 6); B.sub(A); C.sub(A); B.cross(C);
      const ax = Math.abs(B.x), ay = Math.abs(B.y), az = Math.abs(B.z);
      for (let j = 0; j < 3; j++) { const i = (t + j) * 3, x = p[i], y = p[i + 1], z = p[i + 2]; let u, v; if (ax >= ay && ax >= az) { u = z; v = y; } else if (ay >= az) { u = x; v = z; } else { u = x; v = y; } uv[(t + j) * 2] = u * k; uv[(t + j) * 2 + 1] = v * k; }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
  }
  function mat(c, o) {
    o = o || {};
    const tk = o.basic || o.op ? '' : o.tex || 'metal';
    const k = c + '|' + (o.basic ? 'b' : 'l') + '|' + (o.op || 1) + '|' + (o.em === undefined ? '' : o.em) + '|' + tk;
    if (MC[k]) return MC[k];
    const m = o.basic
      ? new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide, transparent: !!o.op, opacity: o.op || 1, depthWrite: !o.op })
      : new THREE.MeshLambertMaterial({ color: new THREE.Color(c).multiplyScalar(1.12), emissive: new THREE.Color(c).multiplyScalar((o.em === undefined ? 0.42 : o.em) * 1.12), flatShading: true, fog: false, side: THREE.DoubleSide, map: tk ? wornTex(tk) : null, emissiveMap: tk ? wornTex(tk) : null });
    return (MC[k] = m);
  }
  // Glas: leichte Tönung mit Schlieren, Flecken und Kratzern, damit man die Scheibe als Scheibe erkennt
  let GLM = null;
  const DM = [];   // Materialien der Ego-Cockpits
  // Bordlicht aus: Lampen, Bildschirme und Eigenleuchten dunkel, Glas fast unsichtbar
  function setLights(on) {
    for (const m of Object.values(MC).concat(DM)) {
      const u = m.userData; if (!u.c0) { u.c0 = m.color.clone(); if (m.emissive) u.e0 = m.emissive.clone(); }
      if (m.isMeshBasicMaterial) { const c = u.c0, lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; m.color.copy(c).multiplyScalar(on ? 1 : m.map ? 0.4 : lum > 0.5 ? 0.12 : 0.5); }
      else if (u.e0) m.emissive.copy(u.e0).multiplyScalar(on ? 1 : 0.12);
    }
    glassMat().opacity = on ? 1 : 0.15;
  }
  function glassMat() {
    if (GLM) return GLM;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = 'rgba(170,196,210,0.045)'; g.fillRect(0, 0, 256, 256);
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 3; k++) { const x = rnd() * 256, gr = g.createLinearGradient(x, 0, x + 90, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
    for (let k = 0; k < 45; k++) { const r = 1 + rnd() * 4, x = rnd() * 256, y = rnd() * 256, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(235,240,240,' + (0.03 + rnd() * 0.07) + ')'); gr.addColorStop(1, 'rgba(235,240,240,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.lineWidth = 1; for (let k = 0; k < 10; k++) { const x = rnd() * 256, y = rnd() * 256, a = rnd() * PI, l = 10 + rnd() * 50; g.strokeStyle = 'rgba(255,255,255,' + (0.06 + rnd() * 0.08) + ')'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (GLM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // Stützstellen: gleichmäßig plus Zusatzkanten (Fensterränder)
  function brk(a, b, step, extra) {
    const s = new Set(), n = Math.max(1, Math.round((b - a) / step));
    for (let i = 0; i <= n; i++) s.add(+(a + (b - a) * i / n).toFixed(4));
    for (const e of extra || []) if (e > a && e < b) s.add(+e.toFixed(4));
    return [...s].sort((x, y) => x - y);
  }
  const abrk = (n, extra) => brk(A0, A1, (A1 - A0) / n, extra);
  const holes = (list) => (z, a) => list.some((w) => z > w[0] && z < w[1] && a > w[2] && a < w[3]);
  const edgesZ = (list) => list.flatMap((w) => [w[0], w[1]]), edgesA = (list) => list.flatMap((w) => [w[2], w[3]]);
  const mir = (a0, a1) => [PI - a1, PI - a0];
  const both = (z0, z1, a0, a1) => [[z0, z1, a0, a1], [z0, z1, ...mir(a0, a1)]];
  // Querschnitte [z, rx, oben, unten, yMitte] → sec(z) = [rx, ryOben, ryUnten, yMitte] (verkleinert um S)
  function secST(ST, S) {
    return (z) => {
      let i = 0; while (i < ST.length - 2 && z > ST[i + 1][0]) i++;
      const A = ST[i], B = ST[i + 1], t = Math.max(0, Math.min(1, (z - A[0]) / (B[0] - A[0]))), f = (k) => A[k] + (B[k] - A[k]) * t;
      return [f(1) * S, f(2) * S, f(3) * S, f(4)];
    };
  }
  const lerpTab = (tab) => (z) => { if (z <= tab[0][0]) return tab[0][1]; for (let i = 0; i < tab.length - 1; i++) if (z <= tab[i + 1][0]) { const t = (z - tab[i][0]) / (tab[i + 1][0] - tab[i][0]); return tab[i][1] + (tab[i + 1][1] - tab[i][1]) * t; } return tab[tab.length - 1][1]; };
  // halbe Innenbreite auf Höhe y
  const halfW = (sec) => (z, y) => { const s = sec(z), dy = y - s[3], r = dy > 0 ? s[1] : s[2]; return s[0] * Math.sqrt(Math.max(0, 1 - (dy / r) * (dy / r))); };

  function Builder() {
    const parts = new Map(), dyn = new THREE.Group(), gpos = [], guv = [];
    const R = { zones: [], spots: [], dyn };
    const push = (geo, m) => { const g = geo.index ? geo.toNonIndexed() : geo; if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g.attributes.position.array); };
    R.geo = (geo, c, o, x, y, z, rx, ry, rz, sx, sy, sz) => {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0); _s.set(sx || 1, sy || 1, sz || 1);
      geo.applyMatrix4(_m.compose(_p, _q, _s)); push(geo, mat(c, o)); return R;
    };
    R.box = (w, h, d, c, x, y, z, rx, ry, rz, o) => R.geo(new THREE.BoxGeometry(w, h, d), c, o || (h <= 0.1 && w > 0.8 && d > 1.4 && y < 0.2 && !rx && !rz ? { tex: 'floor' } : undefined), x, y, z, rx, ry, rz);   // große, flache Platten unten: Riffelblech
    R.cyl = (rt, rb, h, seg, c, x, y, z, rx, ry, rz, o) => R.geo(new THREE.CylinderGeometry(rt, rb, h, seg), c, o, x, y, z, rx, ry, rz);
    R.cylZ = (r, len, seg, c, x, y, z, o) => R.cyl(r, r, len, seg, c, x, y, z, PI / 2, 0, 0, o);
    R.cylX = (r, len, seg, c, x, y, z, o) => R.cyl(r, r, len, seg, c, x, y, z, 0, 0, PI / 2, o);
    R.sph = (r, c, x, y, z, sx, sy, sz, o) => R.geo(new THREE.SphereGeometry(r, 10, 7), c, o, x, y, z, 0, 0, 0, sx, sy, sz);
    R.raw = (arr, c, o) => { const m = mat(c, o); if (!parts.has(m)) parts.set(m, []); parts.get(m).push(new Float32Array(arr)); return R; };
    // Balken von a nach b
    R.beam = (a, b, th, c, o) => {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), geo = new THREE.BoxGeometry(th, L, th);
      _q.setFromUnitVectors(UP, d.normalize()); _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); _s.set(1, 1, 1);
      geo.applyMatrix4(_m.compose(_p, _q, _s)); push(geo, mat(c, o)); return R;
    };
    // schräge Bodenplatte von (za, ya) nach (zb, yb)
    R.slab = (za, ya, zb, yb, x0, x1, c, th, o) => { th = th || 0.08; const L = Math.hypot(zb - za, yb - ya), ang = Math.atan2(yb - ya, zb - za); return R.box(x1 - x0, th, L, c, (x0 + x1) / 2, (ya + yb) / 2 - th / 2 * Math.cos(ang), (za + zb) / 2, -ang, 0, 0, o); };
    // Rumpfschale von innen. Winkel a: 0 = rechts, π/2 = oben, π = links; hole(z, a) lässt Fenster offen
    R.tube = (sec, zs, as, hole, c, o) => {
      const v = [], P = (z, a) => { const s = sec(z), sn = Math.sin(a); return [s[0] * Math.cos(a), s[3] + (sn > 0 ? s[1] : s[2]) * sn, z]; };
      for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < as.length - 1; j++) {
        if (hole && hole((zs[i] + zs[i + 1]) / 2, (as[j] + as[j + 1]) / 2)) continue;
        const a = P(zs[i], as[j]), b = P(zs[i], as[j + 1]), cc = P(zs[i + 1], as[j]), d = P(zs[i + 1], as[j + 1]);
        v.push(...a, ...cc, ...b, ...b, ...cc, ...d);
      }
      return R.raw(v, c, o);
    };
    // Spant als Ring an der Schale
    R.ring = (sec, z, th, c, k) => { const s = sec(z); k = k || 0.985; return R.geo(new THREE.TorusGeometry(1, th, 3, 24), c, {}, 0, s[3], z, 0, 0, 0, s[0] * k, (s[1] + s[2]) / 2 * k, 1); };
    // Ellipsenscheibe quer zur Flugrichtung (Schott)
    R.disc = (sec, z, c, k) => { const s = sec(z); k = k || 1; return R.geo(new THREE.CylinderGeometry(1, 1, 0.06, 20), c, {}, 0, s[3], z, PI / 2, 0, 0, s[0] * k, 1, (s[1] + s[2]) / 2 * k); };
    // Scheibe als Viereck a-b-c-d (a→b Breite, a→c Höhe), UV in Metern
    R.gquad = (a, bq, c, d) => {
      const L = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * 0.45, u = L(a, bq), w = L(a, c), o = (a[0] * 0.3 + a[2] * 0.3) % 1;
      gpos.push(...a, ...c, ...bq, ...bq, ...c, ...d); guv.push(o, o, o, o + w, o + u, o, o + u, o, o, o + w, o + u, o + w); return R;
    };
    // Glas in den Fensterlöchern einer Schale
    R.glass = (sec, zs, as, inHole) => {
      const P = (z, a) => { const s = sec(z), sn = Math.sin(a); return [s[0] * Math.cos(a) * 0.995, s[3] + (sn > 0 ? s[1] : s[2]) * sn * 0.995, z]; };
      for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < as.length - 1; j++) if (inHole((zs[i] + zs[i + 1]) / 2, (as[j] + as[j + 1]) / 2)) R.gquad(P(zs[i], as[j]), P(zs[i + 1], as[j]), P(zs[i], as[j + 1]), P(zs[i + 1], as[j + 1]));
      return R;
    };
    R.zone = (x0, x1, z0, z1, y0, y1, h, extra) => { R.zones.push(Object.assign({ x0, x1, z0, z1, y0, y1: y1 === undefined ? y0 : y1, h: h || 2.6 }, extra || {})); return R; };
    // Gang entlang z in Stücken, Boden folgt fy(z)
    R.run = (x0, x1, za, zb, fy, fh, step, extra) => {
      const n = Math.max(1, Math.ceil((zb - za) / (step || 2)));
      for (let i = 0; i < n; i++) { const a = za + (zb - za) * i / n, b = za + (zb - za) * (i + 1) / n; R.zone(x0, x1, a, b, fy(a), fy(b), fh ? Math.min(fh(a), fh(b)) : 2.6, extra); }
      return R;
    };
    R.spot = (o) => { R.spots.push(o); return o; };
    // Flügeltür mit zwei Blättern (öffnen mit E), Scharniere an den Laibungen; dir +1: schwingt nach +z auf
    R.door = (x, y, z, w, h, dir, col) => {
      const sp = { type: 'door', x, y, z, open: false, blk: [x - w / 2 - 0.05, x + w / 2 + 0.05, z - 0.32, z + 0.32], get label() { return this.open ? 'Close the door' : 'Open the door'; } };
      const wood = mat(col || 0x5a3f2a, { tex: 'fab' }), dark = mat(0x2b1d14), brass = mat(0xb08d4a, { em: 0.5 }), lw = w / 2 - 0.02, leaves = [];
      for (const s of [-1, 1]) {
        const pv = new THREE.Group(); pv.position.set(x + s * w / 2, y, z); const ad = (geo, m, px, py, pz) => { const me = new THREE.Mesh(geo, m); me.position.set(px, py, pz); pv.add(me); return me; };
        const cx = -s * lw / 2;
        ad(new THREE.BoxGeometry(lw, 0.9, 0.06), wood, cx, 0.5, 0); ad(new THREE.BoxGeometry(lw, 0.18, 0.07), dark, cx, 0.09, 0);
        ad(new THREE.BoxGeometry(lw, h - 1.65, 0.06), wood, cx, h - (h - 1.65) / 2 - 0.01, 0);
        for (const sx of [-1, 1]) ad(new THREE.BoxGeometry(0.1, 0.7, 0.06), wood, cx + sx * (lw / 2 - 0.05), 1.3, 0);
        ad(new THREE.PlaneGeometry(lw - 0.2, 0.68), glassMat(), cx, 1.3, 0); ad(new THREE.BoxGeometry(lw - 0.2, 0.04, 0.07), dark, cx, 1.3, 0);
        for (const sz of [-1, 1]) { ad(new THREE.BoxGeometry(0.05, 0.16, 0.05), brass, -s * (lw - 0.1), 1.0, sz * 0.06); ad(new THREE.BoxGeometry(0.03, 0.03, 0.08), brass, -s * (lw - 0.1), 1.08, sz * 0.09); }
        ad(new THREE.BoxGeometry(lw - 0.06, 0.16, 0.065), brass, cx, 0.12, 0);   // Trittblech
        { const by = new Map(), kill = []; pv.updateMatrix(); for (const me of pv.children) { me.updateMatrix(); const geo = (me.geometry.index ? me.geometry.toNonIndexed() : me.geometry).clone(); geo.applyMatrix4(me.matrix); if (!by.has(me.material)) by.set(me.material, []); by.get(me.material).push(geo); kill.push(me); }
          for (const me of kill) pv.remove(me);
          for (const [m, gs] of by) { let n = 0; for (const g of gs) n += g.attributes.position.array.length; const all = new Float32Array(n); let k = 0; const uv = gs.every((g) => g.attributes.uv) ? new Float32Array(n / 3 * 2) : null; let ku = 0;
            for (const g of gs) { all.set(g.attributes.position.array, k); k += g.attributes.position.array.length; if (uv) { uv.set(g.attributes.uv.array, ku); ku += g.attributes.uv.array.length; } }
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(all, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); if (m.transparent) me.renderOrder = 4; pv.add(me); } }
        pv.userData.s = s; dyn.add(pv); leaves.push(pv);
      }
      R.box(0.1, h + 0.08, 0.14, 0x2b1d14, x - w / 2 - 0.05, y + h / 2, z); R.box(0.1, h + 0.08, 0.14, 0x2b1d14, x + w / 2 + 0.05, y + h / 2, z); R.box(w + 0.2, 0.1, 0.14, 0x2b1d14, x, y + h + 0.05, z);
      let last = performance.now(), cur = 0;
      const tick = () => { const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t; const tg = sp.open ? 1.5 : 0; if (Math.abs(tg - cur) < 0.001) return; cur += Math.sign(tg - cur) * Math.min(Math.abs(tg - cur), dt * 3.2); for (const pv of leaves) pv.rotation.y = pv.userData.s * dir * cur; };
      for (const pv of leaves) pv.children[0].onBeforeRender = tick;
      return R.spot(sp);
    };
    // Lokale Verschiebung (dx, dz) bei Blickrichtung yaw (0 = nach vorn, −Z)
    R.at = (x, z, yaw, dx, dz) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)];
    // Sitz mit Blick yaw; optional als Platz zum Hinsetzen
    R.seat = (x, fy, z, yaw, col, label, opt) => {
      opt = opt || {};
      const h = opt.h || 0.45, frame = opt.frame || 0x2a2e33, p = (dx, dz) => R.at(x, z, yaw, dx, dz);
      const F = { tex: 'fab' };
      let q = p(0, 0); R.box(0.48, 0.12, 0.48, col, q[0], fy + h, q[1], 0, yaw, 0, F);
      q = p(0, 0.25); R.box(0.48, 0.72, 0.1, col, q[0], fy + h + 0.4, q[1], -0.12, yaw, 0, F);
      if (!opt.noHead) { q = p(0, 0.3); R.box(0.3, 0.17, 0.09, col, q[0], fy + h + 0.85, q[1], -0.12, yaw, 0, F); }
      q = p(0, 0); R.box(0.36, h - 0.06, 0.36, frame, q[0], fy + (h - 0.06) / 2, q[1], 0, yaw, 0);
      if (!opt.noArm) for (const s of [-0.26, 0.26]) { q = p(s, 0.02); R.box(0.05, 0.06, 0.42, frame, q[0], fy + h + 0.2, q[1], 0, yaw, 0); }
      if (label) { const e = p(0, -0.02); return R.spot({ type: 'seat', x, y: fy, z, eye: [e[0], fy + h + 0.72, e[1]], yaw, label, show: opt.show, look: opt.look }); }
      return null;
    };
    // Waffe in der Hand beim Bemannen (wird mit dem Blick gedreht)
    R.gun = (kind) => {
      const g = new THREE.Group(), dark = mat(0x1b1e21, { em: 0.2 }), metal = mat(0x5d646b, { em: 0.3 });
      const add = (geo, m, x, y, z, rx) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.x = rx || 0; g.add(me); return me; };
      if (kind === 'para') {
        const jk = mat(0x4d5358, { em: 0.3 }), br = mat(0xa8884a, { em: 0.45 });
        for (const sx of [-0.15, 0.15]) {
          add(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), jk, sx, -0.32, -1.0, PI / 2);
          for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(0.056, 0.056, 0.03, 8), dark, sx, -0.32, -0.66 - k * 0.13, PI / 2);
          add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), dark, sx, -0.32, -1.52, PI / 2); add(new THREE.CylinderGeometry(0.028, 0.045, 0.1, 6), dark, sx, -0.32, -1.7, PI / 2);
          add(new THREE.BoxGeometry(0.1, 0.14, 0.5), dark, sx, -0.33, -0.35);
          const dr = add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), metal, sx * 2.05, -0.34, -0.4); dr.rotation.z = PI / 2;
          add(new THREE.BoxGeometry(0.035, 0.14, 0.035), dark, sx * 0.6, -0.44, -0.04); add(new THREE.BoxGeometry(0.05, 0.03, 0.03), br, sx * 0.6, -0.36, -0.06);
        }
        add(new THREE.BoxGeometry(0.42, 0.04, 0.1), metal, 0, -0.42, -0.36); add(new THREE.BoxGeometry(0.24, 0.035, 0.05), dark, 0, -0.5, -0.05);
        add(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6), metal, 0, -0.7, -0.36);
        add(new THREE.TorusGeometry(0.05, 0.004, 4, 16), dark, 0, -0.2, -0.95);
        add(new THREE.BoxGeometry(0.1, 0.003, 0.003), dark, 0, -0.2, -0.95); add(new THREE.BoxGeometry(0.003, 0.1, 0.003), dark, 0, -0.2, -0.95);
        add(new THREE.BoxGeometry(0.01, 0.08, 0.01), dark, 0, -0.27, -0.95); add(new THREE.BoxGeometry(0.012, 0.07, 0.012), dark, 0, -0.205, -1.35);
        add(new THREE.BoxGeometry(0.2, 0.25, 0.22), mat(0x6a6250, { tex: 'fab' }), 0.22, -0.58, -0.28);   // Hülsensack
      } else if (kind === 'twin') {
        for (const sx of [-0.14, 0.14]) { add(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 6), dark, sx, -0.3, -1.15, PI / 2); add(new THREE.BoxGeometry(0.1, 0.15, 0.55), metal, sx, -0.32, -0.32); }
        add(new THREE.BoxGeometry(0.52, 0.05, 0.08), metal, 0, -0.44, -0.12);
        for (const sx of [-0.24, 0.24]) add(new THREE.BoxGeometry(0.05, 0.17, 0.05), dark, sx, -0.37, -0.04);
        add(new THREE.BoxGeometry(0.03, 0.1, 0.03), metal, 0, -0.18, -0.8);
      } else {
        add(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 6), dark, 0, -0.32, -1.1, PI / 2);
        add(new THREE.BoxGeometry(0.14, 0.18, 0.6), metal, 0, -0.34, -0.3);
        add(new THREE.BoxGeometry(0.05, 0.18, 0.05), dark, 0, -0.42, -0.05);
      }
      g.visible = false; dyn.add(g); return g;
    };
    R.done = () => {
      const grp = new THREE.Group();
      for (const [m, arrs] of parts) {
        let n = 0; for (const a of arrs) n += a.length;
        const all = new Float32Array(n); let o = 0; for (const a of arrs) { all.set(a, o); o += a.length; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(all, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); if (m.map) projUV(g);
        const me = new THREE.Mesh(g, m); if (m.transparent) me.renderOrder = 3; grp.add(me);
      }
      if (gpos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(guv, 2)); g.computeBoundingSphere(); const me = new THREE.Mesh(g, glassMat()); me.renderOrder = 4; grp.add(me); }
      grp.add(dyn); grp.visible = false; R.group = grp; return R;
    };
    return R;
  }
  // Beschriftetes Schild (Canvas-Textur), als eigenes Mesh in der dynamischen Gruppe
  const SIGNSTY = { brass: ['#1d1a16', '#b08d4a', '#e8dcc0', 'Georgia, serif'], mil: ['#2b2f26', '#c9a43a', '#e0d8b8', 'Courier New, monospace'], warn: ['#c9a43a', '#1a1a1a', '#1a1a1a', 'Arial, sans-serif'], red: ['#5a1a16', '#d8c8b0', '#f0e0d0', 'Arial, sans-serif'] };
  function signMesh(b, text, x, y, z, ry, w, sty, rx) {
    const st = SIGNSTY[sty || 'brass'], c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = st[0]; g.fillRect(0, 0, 256, 64);
    if (sty === 'warn') { g.fillStyle = '#1a1a1a'; for (let i = -64; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 16, 64); g.lineTo(i + 32, 48); g.lineTo(i + 16, 48); g.fill(); } }
    g.strokeStyle = st[1]; g.lineWidth = 4; g.strokeRect(5, 5, 246, sty === 'warn' ? 40 : 54);
    let fs = 30; g.font = 'bold ' + fs + 'px ' + st[3]; const mw = g.measureText(text).width; if (mw > 220) { fs = Math.floor(fs * 220 / mw); g.font = 'bold ' + fs + 'px ' + st[3]; }
    g.fillStyle = st[2]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, sty === 'warn' ? 26 : 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: t, fog: false }); DM.push(m);
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m); me.position.set(x, y, z); me.rotation.set(rx || 0, ry || 0, 0, 'YXZ'); b.dyn.add(me); return me;
  }
  // Blinkende Kontrolllampen (dynamisch, ein gemeinsames Material je Farbe, Takt per Zufall)
  function blinkers(b, list) {
    const g = new THREE.Group(); g.userData.blink = true;
    for (const [x, y, z, col, ry] of list) { const m = new THREE.MeshBasicMaterial({ color: col, fog: false }); DM.push(m); const me = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), m); me.position.set(x, y, z); me.rotation.y = ry || 0; me.userData.ph = Math.random() * 6; me.userData.sp = 0.7 + Math.random() * 2.5; g.add(me); }
    b.dyn.add(g);
    let last = 0; const tick = () => { const t = performance.now() / 1000; if (t - last < 0.03) return; last = t; for (const me of g.children) me.scale.setScalar(Math.sin(t * me.userData.sp + me.userData.ph) > -0.3 ? 1 : 0.01); };
    g.children.forEach((me) => { me.onBeforeRender = tick; });
  }
  const inBox = (c, x0, x1, y0, y1, z0, z1) => c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1 && c.z > z0 && c.z < z1;
  const anc = (o, flag) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData[flag]) return true; return false; };

  /* ================= Courier T-8: Kabine mit Sitzreihen ================= */
  function courier() {
    const b = Builder();
    const ST = [[-13.75, 0.15, 0.15, 0.15, -0.45], [-13.35, 0.9, 0.82, 0.86, -0.36], [-12.4, 1.5, 1.42, 1.45, -0.2], [-11.0, 1.88, 1.84, 1.86, -0.05], [-9.5, 2.0, 2.0, 2.0, 0], [9.0, 2.0, 2.0, 2.0, 0], [11.0, 1.86, 1.8, 1.72, 0.22], [13.0, 1.42, 1.36, 1.22, 0.62]];
    const sec = secST(ST, 0.93), hw = halfW(sec), FL = -0.75;
    const WALL = 0xd8d4cb, WALL2 = 0xc4c0b6, FLOOR = 0x3b4046, CARPET = 0x4a3a40, SEAT = 0x2f4f6e, DARK = 0x23272b, GREY = 0x8a9298, LAMP = 0xfff0d0;
    const W = [[-12.95, -11.4, 0.18, PI - 0.18], ...both(-11.3, -10.72, 0.22, 0.55)];
    for (let i = 0; i < 17; i++) { const z0 = -8.42 + i * 1.02; W.push(...both(z0, z0 + 0.42, 0.14, 0.43)); }
    b.tube(sec, brk(-12.95, 10.6, 0.7, edgesZ(W)), abrk(28, edgesA(W)), holes(W), WALL);
    b.glass(sec, brk(-12.95, 10.6, 0.7, edgesZ(W)), abrk(28, edgesA(W)), holes(W));
    b.disc(sec, 10.6, WALL2); b.box(0.8, 1.9, 0.05, GREY, 0, FL + 0.95, 10.55);
    // Boden, Teppich, Gepäckfächer, Licht
    b.box(2 * hw(0, FL) - 0.04, 0.08, 21.0, FLOOR, 0, FL - 0.04, -0.15);
    b.box(2 * hw(-11.6, FL), 0.08, 2.4, FLOOR, 0, FL - 0.04, -11.75);
    b.box(0.72, 0.012, 18.4, CARPET, 0, FL + 0.006, -1.0);
    for (const sx of [-1, 1]) {
      b.box(0.36, 0.3, 17.6, WALL2, sx * 0.95, 1.22, -0.6);
      b.box(0.04, 0.02, 17.4, LAMP, sx * 0.78, 1.06, -0.6, 0, 0, 0, { basic: true });
      for (let z = -9.6; z < 8.5; z += 1.7) b.box(0.12, 0.03, 0.05, 0xf2efe6, sx * 0.62, 1.06, z, 0, 0, 0, { basic: true });   // Leselampen
    }
    for (let z = -9; z < 8; z += 2.2) b.box(0.5, 0.02, 0.9, LAMP, 0, 1.7, z, 0, 0, 0, { basic: true });
    // Sitzreihen 2 + 2
    for (let i = 0; i < 17; i++) { const z = -8.2 + i * 1.02; if (z > 7.8) break; for (const x of [-1.12, -0.6, 0.6, 1.12]) b.seat(x, FL, z, 0, i % 5 === 4 ? 0x3d5a78 : SEAT, Math.abs(x) > 1 ? 'Take the window seat' : 'Sit down', { h: 0.42, look: x < 0 ? 0.85 : -0.85 }); }
    // Schott zum Cockpit mit Tür
    for (const sx of [-1, 1]) b.box(1.2, 2.5, 0.06, WALL2, sx * 1.02, FL + 1.25, -10.4);
    b.box(0.84, 0.6, 0.06, WALL2, 0, FL + 2.2, -10.4); b.box(0.06, 1.95, 0.08, GREY, -0.42, FL + 0.97, -10.38); b.box(0.06, 1.95, 0.08, GREY, 0.42, FL + 0.97, -10.38);
    // Bordküche und Toilette hinten
    b.box(0.6, 0.95, 1.8, WALL2, 1.15, FL + 0.47, 9.2); b.box(0.62, 0.04, 1.82, 0x9aa1a6, 1.15, FL + 0.96, 9.2);
    b.box(0.5, 0.6, 1.6, WALL2, 1.22, 1.0, 9.2); for (let k = 0; k < 3; k++) b.box(0.02, 0.5, 0.45, GREY, 0.96, FL + 0.45, 8.6 + k * 0.6);
    b.box(0.95, 2.2, 1.3, WALL2, -1.0, FL + 1.1, 9.4); b.box(0.04, 1.9, 0.75, GREY, -0.52, FL + 0.95, 9.4);
    b.box(0.9, 0.04, 0.6, LAMP, 0, 1.7, 9.3, 0, 0, 0, { basic: true });
    // Cockpit
    b.box(2.6, 0.95, 0.55, DARK, 0, FL + 0.47, -12.2); b.box(2.3, 0.07, 0.45, DARK, 0, FL + 1.0, -11.98);
    for (const [x, c] of [[-0.95, 0x1d4a6e], [-0.48, 0x23562f], [0, 0x1d4a6e], [0.48, 0x23562f], [0.95, 0x1d4a6e]]) b.box(0.36, 0.27, 0.02, c, x, FL + 0.7, -11.92, -0.25, 0, 0, { basic: true });
    b.box(0.38, 0.55, 0.85, DARK, 0, FL + 0.28, -11.3);
    for (const x of [-0.09, 0.09]) { b.box(0.04, 0.24, 0.04, GREY, x, FL + 0.66, -11.45, -0.3, 0, 0); b.box(0.07, 0.05, 0.05, 0xb83a2a, x, FL + 0.78, -11.5); }
    b.box(0.95, 0.06, 0.65, DARK, 0, 1.35, -11.3); for (let k = 0; k < 8; k++) b.box(0.05, 0.02, 0.05, k % 3 ? 0x6fd38a : 0xf0c060, -0.35 + k * 0.1, 1.31, -11.3, 0, 0, 0, { basic: true });
    b.box(0.06, 0.9, 0.06, GREY, 0, FL + 1.45, -12.4, -0.65, 0, 0);
    for (const sx of [-1, 1]) {
      b.seat(sx * 0.5, FL, -11.0, 0, 0x3a3f44, null, { h: 0.45 });
      b.box(0.32, 0.05, 0.05, DARK, sx * 0.5, FL + 0.9, -11.6); b.box(0.05, 0.05, 0.42, DARK, sx * 0.5, FL + 0.78, -11.8, -0.4, 0, 0);
    }
    const pilot = b.spot({ type: 'pilot', x: -0.5, y: FL, z: -11.0, eye: [-0.5, FL + 1.3, -11.05], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: 0.5, y: FL, z: -11.0, eye: [0.5, FL + 1.18, -11.05], yaw: 0, label: 'Sit in the right seat' });
    // Zonen: Gang, Cockpit, Küche
    b.zone(-0.36, 0.36, -10.45, 8.1, FL, FL, 2.4);
    b.zone(-0.24, 0.24, -11.45, -10.3, FL, FL, 2.3);
    b.zone(-0.5, 0.82, 8.0, 10.2, FL, FL, 2.3);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: -10.1, yaw: PI }, hide: (c) => inBox(c, -2.3, 2.3, -2.4, 2.35, -14.2, 11.8) ? 'hull' : null });
  }

  /* ================= Fortress B-17: enger Rumpf, Geschützstände ================= */
  function bomber() {
    const b = Builder();
    const ST = [[-10.3, 0.25, 0.25, 0.25, -0.35], [-9.8, 0.95, 0.9, 0.95, -0.3], [-8.8, 1.42, 1.38, 1.42, -0.2], [-7.7, 1.66, 1.58, 1.66, -0.1], [-6.9, 1.76, 2.08, 1.74, -0.05],
      [-5.0, 1.86, 2.12, 1.86, 0], [-3.0, 1.86, 1.98, 1.86, 0], [1.0, 1.82, 1.92, 1.82, 0], [4.0, 1.62, 1.7, 1.6, 0.1], [7.0, 1.3, 1.36, 1.24, 0.28], [10.0, 0.92, 0.98, 0.86, 0.48], [12.2, 0.62, 0.68, 0.58, 0.6], [12.9, 0.46, 0.5, 0.42, 0.62]];
    const sec = secST(ST, 0.92), hw = halfW(sec);
    const fy = lerpTab([[-9.9, -0.55], [-8.4, -0.82], [-7.4, -0.9], [-0.6, -0.9], [2.6, -0.82], [5.5, -0.62], [8.0, -0.25], [10.2, 0.1], [12.4, 0.36]]);
    const top = (z) => { const s = sec(z); return s[3] + s[1]; }, fh = (z) => top(z) - fy(z) - 0.05;
    const SKIN = 0x8e959a, FRAME = 0x5e6b4a, WOOD = 0x6b5236, DARK = 0x22262a, OLIVE = 0x4b5235, GREY = 0x6c737a, LAMP = 0xffe2a8, Y = 0xc9a43a;
    const W = [[-10.35, -8.35, -0.5, PI + 0.5], [-7.7, -6.1, 0.55, PI - 0.55], ...both(-6.9, -5.75, 0.12, 0.55), [-5.35, -3.85, 1.1, PI - 1.1],
      ...both(-1.6, -1.0, 0.05, 0.35), [-0.45, 0.6, 1.2, PI - 1.2], ...both(3.55, 4.85, -0.12, 0.62), [11.95, 12.95, -0.4, PI + 0.4]];
    b.tube(sec, brk(-10.3, 12.9, 0.45, edgesZ(W)), abrk(26, edgesA(W)), holes(W), SKIN);
    b.glass(sec, brk(-10.3, 12.9, 0.45, edgesZ(W)), abrk(26, edgesA(W)), holes(W));   // alles verglast: keine offenen Luken mehr
    for (let z = -5.8; z < 11.5; z += 0.85) b.ring(sec, z, 0.03, FRAME);
    // Böden
    const fl = (za, zb, k) => b.slab(za, fy(za), zb, fy(zb), -(Math.min(hw(za, fy(za)), hw(zb, fy(zb))) * (k || 1)), Math.min(hw(za, fy(za)), hw(zb, fy(zb))) * (k || 1), WOOD);
    fl(-9.9, -8.4); fl(-8.4, -7.4); fl(-7.4, -4.0); fl(-0.6, 2.6); fl(2.6, 5.5); fl(5.5, 8.0); fl(8.0, 10.2); fl(10.2, 12.4);
    b.box(0.36, 0.05, 3.5, GREY, 0, -0.93, -2.3);                                                   // Laufsteg im Bombenschacht
    for (const sx of [-1, 1]) {
      b.box(0.7, 0.04, 3.4, DARK, sx * 0.55, -1.55, -2.3);                                            // Schachtklappen
      for (const z of [-3.6, -2.3, -1.0]) b.box(0.07, 2.4, 0.07, GREY, sx * 0.3, 0.1, z);
      for (const z of [-3.0, -1.6]) for (const y of [-1.1, -0.45, 0.2]) { b.cylZ(0.2, 1.0, 8, OLIVE, sx * 0.62, y, z); b.sph(0.2, OLIVE, sx * 0.62, y, z - 0.5, 1, 1, 1.4); b.box(0.02, 0.36, 0.3, OLIVE, sx * 0.62, y, z + 0.62); b.box(0.36, 0.02, 0.3, OLIVE, sx * 0.62, y, z + 0.62); b.box(0.42, 0.03, 0.06, Y, sx * 0.62, y, z - 0.2, 0, 0, 0); }
    }
    // Nase: Bombenzielgerät, Navigator
    b.box(0.2, 0.35, 0.25, DARK, 0, -0.18, -9.6); b.box(0.06, 0.4, 0.06, GREY, 0, -0.45, -9.55);
    b.seat(0, -0.62, -9.05, 0, 0x5a4636, null, { h: 0.3, noHead: true, noArm: true });
    b.box(0.7, 0.04, 0.8, WOOD, -0.72, 0.0, -8.6); b.box(0.12, 0.08, 0.12, LAMP, -0.6, 0.4, -8.5, 0, 0, 0, { basic: true });
    // Cockpit auf Podest
    for (const sx of [-1, 1]) { b.box(0.75, 0.6, 1.2, DARK, sx * 0.62, -0.6, -6.5); b.seat(sx * 0.6, -0.3, -6.4, 0, 0x6b4a32, null, { h: 0.42 }); b.box(0.36, 0.06, 0.06, DARK, sx * 0.6, 0.48, -6.98); b.box(0.06, 0.06, 0.5, DARK, sx * 0.6, 0.35, -7.15, -0.5, 0, 0); }
    b.box(2.6, 0.5, 0.4, DARK, 0, 0.55, -7.45);
    for (let k = 0; k < 12; k++) { const gx = -1.0 + (k % 6) * 0.4, gy = 0.5 + Math.floor(k / 6) * 0.18; b.cyl(0.038, 0.038, 0.02, 10, 0x8f8a76, gx, gy, -7.245, PI / 2, 0, 0, { basic: true }); b.cyl(0.031, 0.031, 0.02, 10, 0x15181a, gx, gy, -7.235, PI / 2, 0, 0, { basic: true }); b.box(0.004, 0.026, 0.01, 0xe8dfc0, gx, gy, -7.224, 0, 0, k * 1.7, { basic: true }); }
    b.box(0.3, 0.4, 0.5, DARK, 0, 0.0, -6.95);
    const pilot = b.spot({ type: 'pilot', x: -0.6, y: -0.3, z: -6.4, eye: [-0.6, 0.95, -6.45], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: 0.6, y: -0.3, z: -6.4, eye: [0.6, 0.95, -6.45], yaw: 0, label: 'Sit in the co-pilot seat' });
    // Oberer Turm
    b.cyl(0.5, 0.55, 0.3, 12, DARK, 0, -0.75, -4.6); b.box(0.08, 2.5, 0.08, GREY, 0, 0.5, -4.6);
    b.geo(new THREE.TorusGeometry(0.82, 0.05, 4, 20), GREY, {}, 0, 1.74, -4.6, PI / 2, 0, 0);
    b.sph(0.84, 0xa6c3d2, 0, 2.02, -4.6, 1, 0.75, 1, { basic: true, op: 0.14 });
    // Funkraum
    b.box(0.6, 0.05, 1.2, WOOD, 1.0, -0.1, -0.15); b.box(0.4, 0.55, 0.9, 0x3a4030, 1.2, 0.25, -0.15);
    for (let k = 0; k < 4; k++) b.cyl(0.022, 0.022, 0.02, 8, k % 2 ? 0x6fd38a : 0xf0c060, 0.99, 0.3, -0.45 + k * 0.2, 0, 0, PI / 2, { basic: true });
    const radio = b.seat(0.45, -0.9, -0.15, -PI / 2, 0x5a4636, 'Sit at the radio', { h: 0.42, noHead: true });
    // Kugelturm, Rumpfseitenschützen, Munition
    b.cyl(0.72, 0.72, 0.36, 16, DARK, 0, -0.72, 1.6); b.geo(new THREE.TorusGeometry(0.72, 0.05, 4, 18), GREY, {}, 0, -0.54, 1.6, PI / 2, 0, 0);
    for (const sx of [-1, 1]) { b.box(0.35, 0.3, 0.4, OLIVE, sx * 0.9, fy(5.2) + 0.15, 5.2); b.box(0.1, 0.5, 0.1, GREY, sx * 1.12, 0.35, 4.2); b.box(0.06, 0.06, 0.8, GREY, sx * 1.18, 0.55, 3.9); }
    for (const z of [-2.0, 6.0, 9.0]) for (const sx of [-1, 1]) b.cyl(0.11, 0.11, 0.6, 8, Y, sx * (hw(z, fy(z) + 0.6) - 0.18), fy(z) + 0.6, z);
    b.box(0.5, 0.4, 0.06, 0x5a4636, 0, fy(12.0) + 0.3, 12.0);
    for (let z = -8.5; z < 11; z += 3) b.box(0.15, 0.06, 0.3, LAMP, 0, top(z) - 0.08, z, 0, 0, 0, { basic: true });
    // Geschützstände
    const G = (o) => b.spot(Object.assign({ type: 'gun', wpn: 'mg', mesh: b.gun(o.kind || 'twin') }, o));
    G({ x: 0, y: fy(-9.2), z: -9.2, eye: [0, -1.35, -9.45], yaw: 0, yawR: 1.0, p0: -1.1, p1: 0.25, label: 'Man the chin turret' });
    G({ x: 0, y: -0.9, z: -4.6, eye: [0, 1.88, -4.6], yaw: 0, yawR: PI, p0: -0.08, p1: 1.35, label: 'Man the top turret' });
    G({ x: 0, y: -0.9, z: 1.6, eye: [0, -2.05, 1.55], yaw: 0, yawR: PI, p0: -1.5, p1: 0.1, label: 'Climb into the ball turret' });
    G({ x: -0.75, y: fy(4.2), z: 4.2, eye: [-1.15, 0.5, 4.2], yaw: PI / 2, yawR: 1.1, p0: -0.8, p1: 0.75, kind: 'single', label: 'Man the left waist gun' });
    G({ x: 0.75, y: fy(4.2), z: 4.2, eye: [1.15, 0.5, 4.2], yaw: -PI / 2, yawR: 1.1, p0: -0.8, p1: 0.75, kind: 'single', label: 'Man the right waist gun' });
    G({ x: 0, y: fy(11.9), z: 11.9, eye: [0, 0.72, 12.55], yaw: PI, yawR: 0.9, p0: -0.6, p1: 0.5, label: 'Man the tail guns' });
    // Zonen
    b.run(-0.42, 0.42, -9.7, -7.6, fy, fh, 1);
    b.zone(-0.22, 0.22, -7.6, -7.0, -0.85, -0.3, 1.9);
    b.zone(-0.22, 0.22, -7.0, -5.9, -0.3, -0.3, 2.0);
    b.zone(-0.3, 0.3, -5.9, -5.4, -0.3, -0.9, 2.4);
    b.zone(-1.0, 1.0, -5.4, -4.0, -0.9, -0.9, 2.8);
    b.zone(-0.17, 0.17, -4.0, -0.6, -0.9, -0.9, 2.6);
    b.zone(-1.05, 0.6, -0.6, 0.85, -0.9, -0.88, 2.6);
    for (const sx of [-1, 1]) b.zone(sx > 0 ? 0.78 : -1.1, sx > 0 ? 1.1 : -0.78, 0.85, 2.4, -0.88, -0.83, 2.6);
    b.run(-1.0, 1.0, 2.4, 5.5, fy, fh, 1);
    b.run(-0.6, 0.6, 5.5, 8.0, fy, fh, 1);
    b.run(-0.38, 0.38, 8.0, 10.2, fy, fh, 1);
    b.run(-0.26, 0.26, 10.2, 12.2, fy, fh, 1);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: -0.3, z: -6.0, yaw: PI }, hide: (c) => inBox(c, -2.25, 2.25, -2.7, 2.95, -10.7, 13.0) ? 'hull' : null });
  }

  /* ================= Warden GS-13: Frachtraum mit Geschützstationen ================= */
  function gunship() {
    const b = Builder();
    const F = [[-16.3, 0.2, 0.15, 0.15, -0.35], [-15.9, 1.0, 0.85, 0.95, -0.35], [-15.2, 1.55, 1.45, 1.5, -0.2], [-14.3, 1.95, 1.85, 1.9, -0.06], [-13.0, 2.2, 2.15, 2.1, 0],
      [-11.0, 2.32, 2.3, 2.25, 0], [5.0, 2.32, 2.3, 2.25, 0], [7.0, 2.25, 2.28, 1.95, 0.25], [9.0, 2.05, 2.15, 1.4, 0.7], [11.0, 1.72, 1.85, 0.95, 1.2], [13.0, 1.25, 1.42, 0.62, 1.7], [15.0, 0.68, 0.85, 0.36, 2.15]];
    const sec = secST(F, 0.93), hw = halfW(sec), FL = -1.4, FD = -0.3;
    const fy = lerpTab([[7, FL], [9, -0.6], [11, 0.25], [12.6, 0.95]]), top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x6c7378, FRAME = 0x4f565b, FLOOR = 0x3a3f44, DARK = 0x1c2024, METAL = 0x6a7279, LAMP = 0xffe0b0, GRN = 0x2f7a4c, AMB = 0x8a6a22, RED = 0x7a2a26;
    const W = [[-16.25, -14.0, 0.3, PI - 0.3], ...both(-14.0, -12.85, 0.08, 0.6), [-9.95, -8.85, PI - 0.25, PI + 0.38], [2.25, 3.45, PI - 0.22, PI + 0.3], [5.55, 6.95, PI - 0.22, PI + 0.38]];
    for (const z of [-7.5, -3.5, 0.5, 4.5]) W.push([z - 0.22, z + 0.22, 0.1, 0.32]);
    b.tube(sec, brk(-16.2, 13.2, 0.6, edgesZ(W)), abrk(28, edgesA(W)), holes(W), SKIN);
    b.glass(sec, brk(-16.2, 13.2, 0.6, edgesZ(W)), abrk(28, edgesA(W)), holes(W));   // auch die Geschützpforten sind verglast
    b.disc(sec, 13.2, FRAME);
    { const fs = (z) => { const s = sec(z); return [s[0] * 0.982, s[1] * 0.982, s[2] * 0.982, s[3]]; };   // Scheibenrahmen
      for (const a of [0.3, PI - 0.3]) b.tube(fs, brk(-15.6, -14.0, 0.25, []), [a - 0.025, a + 0.025], null, DARK);   // Scheibenrand
      for (const a of [0.95, PI / 2, PI - 0.95]) b.tube(fs, brk(-15.75, -14.0, 0.25, []), [a - 0.022, a + 0.022], null, DARK);   // Pfosten
      b.tube(fs, [-14.06, -13.98], brk(0.3, PI - 0.3, 0.15, []), null, DARK);
      for (const [a0, a1] of [[0.08, 0.6], [PI - 0.6, PI - 0.08]]) { for (const a of [a0, a1]) b.tube(fs, brk(-14.0, -12.85, 0.3, []), [a - 0.025, a + 0.025], null, DARK); for (const z of [-14.0, -13.42, -12.85]) b.tube(fs, [z - 0.035, z + 0.035], brk(a0, a1, 0.1, []), null, DARK); }
      for (const z of [-7.5, -3.5, 0.5, 4.5]) { for (const a of [0.1, 0.32]) b.tube(fs, [z - 0.22, z + 0.22], [a - 0.02, a + 0.02], null, DARK); for (const zz of [z - 0.22, z + 0.22]) b.tube(fs, [zz - 0.025, zz + 0.025], [0.1, 0.32], null, DARK); } }
    for (let z = -11.5; z < 12.5; z += 1.5) b.ring(sec, z, 0.04, FRAME);
    // Flugdeck, Stufen, Frachtboden, Rampe
    b.box(3.6, 0.08, 2.8, FLOOR, 0, FD - 0.04, -13.95); b.box(3.8, FD - FL, 0.08, FRAME, 0, (FD + FL) / 2, -12.6);
    for (let k = 0; k < 3; k++) b.box(1.0, 0.06, 0.3, METAL, 0, FD - (k + 1) * (FD - FL) / 4, -12.45 + k * 0.3);
    b.box(2 * hw(0, FL), 0.08, 19.6, FLOOR, 0, FL - 0.04, -2.8);
    for (let x = -1.2; x <= 1.21; x += 0.6) b.box(0.05, 0.012, 19.4, DARK, x, FL + 0.006, -2.8);
    for (let i = 0; i < 3; i++) { const za = [7, 9, 11][i], zb = [9, 11, 12.6][i]; const w = Math.min(hw(za, fy(za)), hw(zb, fy(zb))) - 0.02; b.slab(za, fy(za), zb, fy(zb), -w, w, 0x454b50); }
    // Cockpit
    b.box(3.0, 0.8, 0.6, DARK, 0, FD + 0.4, -15.3);
    for (const [x, c] of [[-1.0, 0x1d4a6e], [-0.5, GRN], [0, 0x1d4a6e], [0.5, GRN], [1.0, 0x1d4a6e]]) b.box(0.36, 0.28, 0.02, c, x, FD + 0.6, -14.99, -0.25, 0, 0, { basic: true });
    b.box(0.4, 0.5, 0.8, DARK, 0, FD + 0.25, -14.35);
    for (const sx of [-1, 1]) { b.seat(sx * 0.62, FD, -14.2, 0, 0x3a3f44, null, { h: 0.45 }); b.box(0.32, 0.05, 0.05, DARK, sx * 0.62, FD + 0.92, -14.8); b.box(0.05, 0.05, 0.45, DARK, sx * 0.62, FD + 0.78, -15.0, -0.4, 0, 0); }
    b.box(1.2, 0.06, 0.8, DARK, 0, top(-14.0) - 0.12, -14.0);
    b.box(0.5, 0.9, 1.1, DARK, -1.45, FD + 0.85, -13.2); for (const z of [-13.5, -12.95]) b.box(0.02, 0.32, 0.42, GRN, -1.19, FD + 1.0, z, 0, 0, 0, { basic: true });
    b.seat(-0.55, FD, -13.2, PI / 2, 0x3a3f44, 'Sit at the navigator station');
    const pilot = b.spot({ type: 'pilot', x: -0.62, y: FD, z: -14.2, eye: [-0.62, FD + 1.2, -14.25], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: 0.62, y: FD, z: -14.2, eye: [0.62, FD + 1.2, -14.25], yaw: 0, label: 'Sit in the co-pilot seat' });
    // Gefechtszentrale rechts
    b.box(0.55, 0.08, 5.6, 0x4a5055, 1.45, FL + 0.75, -4.0); b.box(0.55, 0.7, 5.6, DARK, 1.5, FL + 0.35, -4.0); b.box(0.4, 0.75, 5.6, DARK, 1.78, FL + 1.65, -4.0);
    for (let k = 0; k < 4; k++) { const z = -6.2 + k * 1.45; b.box(0.03, 0.42, 0.62, k % 2 ? AMB : GRN, 1.58, FL + 1.12, z, 0, 0, 0.18, { basic: true }); b.box(0.03, 0.15, 0.3, 0x1d4a6e, 1.58, FL + 1.5, z, 0, 0, 0.18, { basic: true }); b.box(0.035, 0.012, 0.56, DARK, 1.575, FL + 1.12, z, 0, 0, 0.18); b.box(0.035, 0.36, 0.012, DARK, 1.575, FL + 1.12, z, 0, 0, 0.18); b.seat(0.66, FL, z, -PI / 2, 0x3a3f44, 'Sit at the sensor console'); }
    // Geschütze links: 25 mm, 40 mm, 105 mm
    b.box(1.1, 0.7, 1.0, DARK, -1.6, -0.45, -9.4); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; b.cylX(0.045, 1.0, 5, METAL, -2.1, -0.35 + Math.sin(a) * 0.14, -9.4 + Math.cos(a) * 0.14); }
    b.cyl(0.45, 0.45, 1.1, 14, 0x3d4448, -1.55, FL + 0.55, -10.8); b.box(0.25, 0.2, 1.2, METAL, -1.55, -0.2, -10.15, 0.3, 0, 0);
    b.box(1.2, 0.9, 1.4, 0x3d4448, -1.5, -0.55, 2.85); b.cylX(0.16, 1.0, 8, METAL, -2.2, -0.2, 2.85);
    b.box(0.5, 1.0, 0.8, DARK, -1.6, FL + 0.5, 1.5); for (let k = 0; k < 6; k++) b.cyl(0.05, 0.05, 0.5, 6, 0xb08d4a, -1.75 + (k % 3) * 0.15, FL + 1.25, 1.3 + Math.floor(k / 3) * 0.3);
    b.box(1.3, 1.1, 1.8, 0x3d4448, -1.45, -0.45, 6.25); for (const y of [-0.05, -0.85]) b.cylX(0.14, 1.3, 8, METAL, -1.4, y, 6.25);
    b.box(0.5, 1.2, 1.3, DARK, -1.7, FL + 0.6, 4.6); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) b.cylX(0.065, 0.55, 8, 0xb08d4a, -1.62, FL + 0.3 + r * 0.32, 4.1 + k * 0.2);
    for (const z of [-9.4, 2.85, 6.25]) b.box(0.8, 0.012, 0.8, 0xb8902a, -0.95, FL + 0.007, z);
    const G = (o) => b.spot(Object.assign({ type: 'gun', mesh: null, ammo: true, show: [] }, o));
    G({ x: -0.75, y: FL, z: -9.4, eye: [-2.72, 0.28, -9.4], yaw: PI / 2, yawR: 0.7, p0: -1.0, p1: 0.25, wpn: 'g25', gs: 0, label: 'Take the 25 mm gun' });
    G({ x: -0.75, y: FL, z: 2.85, eye: [-2.75, 0.5, 2.85], yaw: PI / 2, yawR: 0.6, p0: -1.0, p1: 0.2, wpn: 'g40', gs: 1, label: 'Take the 40 mm gun' });
    G({ x: -0.75, y: FL, z: 6.25, eye: [-2.8, 0.45, 6.25], yaw: PI / 2, yawR: 0.5, p0: -1.0, p1: 0.15, wpn: 'g105', gs: 2, label: 'Take the 105 mm howitzer' });
    // Kisten, Licht
    for (const [x, z] of [[0.9, 8.6], [0.95, 9.6], [-0.95, 9.0]]) b.box(0.6, 0.5, 0.7, 0x4d5536, x, fy(z) + 0.25, z);
    for (let z = -11; z < 9; z += 2.5) b.box(0.15, 0.04, 0.8, LAMP, 0, top(z) - 0.1, z, 0, 0, 0, { basic: true });
    b.box(0.2, 0.04, 0.4, RED, 0, top(-13.5) - 0.2, -13.5, 0, 0, 0, { basic: true });
    // --- Ausbau: Munitionsgurte, Granatenregale, Netze, Klappsitze, Leitungen, Ladeplatz, Schilder ---
    { const blk = [], STEN = 0xc9b88a;
      // Munitionsgurte von den Kästen zu den Geschützen
      for (let k = 0; k < 10; k++) b.box(0.18, 0.03, 0.07, 0xb08d4a, -1.85 + k * 0.03, -0.55 + Math.sin(k * 0.6) * 0.06 - k * 0.01, -10.1 + k * 0.08, 0.4, 0, 0);
      for (let k = 0; k < 8; k++) b.box(0.22, 0.04, 0.08, 0xb08d4a, -1.6, FL + 1.05 + k * 0.04, 2.2 + k * 0.08, 0.6, 0, 0);
      // Granatenregal hinter der Haubitze, leere Hülsen in einer Kiste
      b.box(0.6, 1.4, 1.8, 0x3d4448, 1.5, FL + 0.7, 6.6); for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { b.cylX(0.07, 0.5, 8, 0x8a7a3a, 1.45, FL + 0.25 + r * 0.32, 5.85 + k * 0.36); b.cylX(0.04, 0.08, 6, 0x5d646b, 1.17, FL + 0.25 + r * 0.32, 5.85 + k * 0.36); }
      b.box(0.8, 0.5, 0.8, 0x4d5536, -0.7, FL + 0.25, 7.4); for (let k = 0; k < 9; k++) b.cyl(0.05, 0.05, 0.35, 6, 0xb08d4a, -0.95 + (k % 3) * 0.2, FL + 0.55, 7.15 + Math.floor(k / 3) * 0.2, 0.3 * (k % 2), 0, 0.4);
      // Lastnetze und Klappsitze an der rechten Wand hinten
      for (let z = 0.8; z < 5.6; z += 0.55) { b.box(0.12, 0.06, 0.5, 0x7a2a26, 1.72, FL + 0.48, z); b.box(0.04, 0.5, 0.5, 0x7a2a26, 1.95, FL + 0.75, z, 0, 0, 0.25); b.beam([1.72, FL + 0.48, z - 0.2], [1.72, FL + 0.05, z - 0.2], 0.025, METAL); }
      for (let i = 0; i < 6; i++) b.beam([1.95, FL + 1.1, 0.6 + i * 0.9], [1.95, FL + 2.2, 0.6 + i * 0.9], 0.012, 0x3a3f2c); for (let j = 0; j < 4; j++) b.beam([1.95, FL + 1.15 + j * 0.3, 0.6], [1.95, FL + 1.15 + j * 0.3, 5.1], 0.012, 0x3a3f2c);
      b.spot({ type: 'seat', x: 1.4, y: FL, z: 2.45, eye: [1.65, FL + 1.25, 2.45], yaw: -PI / 2 + PI, label: 'Sit on the jump seat' });
      // Leitungen und Kabelkanäle unter der Decke, Feuerlöscher, Sauerstoff, Sprechstellen
      for (const sx of [-1, 1]) { for (const dy of [0.25, 0.34]) b.beam([sx * 1.1, top(-11) - dy, -11], [sx * 1.1, top(5) - dy, 5], 0.035, dy > 0.3 ? 0x5a2a22 : 0x2a2e33); }
      b.box(0.5, 0.06, 18, 0x3a3f44, 0, top(-2) - 0.22, -2);
      for (const [x, z] of [[1.9, -10.5], [-1.95, 0.0], [1.9, 7.6]]) { b.cyl(0.08, 0.08, 0.45, 8, 0x9a2a22, x, FL + 0.7, z); b.box(0.06, 0.08, 0.06, DARK, x, FL + 0.98, z); }
      for (const z of [-11.2, -8.0]) b.cyl(0.11, 0.11, 0.8, 8, 0x3f6b3a, 1.8, FL + 0.9, z);
      for (const [x, z, r] of [[-1.98, -7.8, PI / 2], [1.98, -1.0, -PI / 2], [-1.98, 4.0, PI / 2]]) { b.box(0.04, 0.22, 0.16, 0x4d5536, x, FL + 1.5, z); b.beam([x, FL + 1.4, z], [x * 0.95, FL + 1.0, z + 0.15], 0.012, DARK); blk.push([x + (x > 0 ? -0.025 : 0.025), FL + 1.58, z, 0xf0b040, r]); }
      // Bordingenieur-Paneel hinter dem Cockpit
      b.box(0.04, 0.8, 1.1, 0x2a2e33, 1.82, FD + 1.0, -13.0); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { b.cyl(0.04, 0.04, 0.02, 8, 0xe8e0c8, 1.79, FD + 0.75 + r * 0.17, -13.4 + k * 0.16, 0, 0, PI / 2, { basic: true }); if ((r * 3 + k) % 4 === 0) blk.push([1.795, FD + 0.68 + r * 0.17, -13.4 + k * 0.16, 0xd83a2a, -PI / 2]); }
      // Ladeplatz an der Rampe, Zurrringe, Bodenmarkierungen
      b.box(0.6, 1.0, 0.5, 0x3d4448, 1.5, fy(8) + 0.5, 8.2); b.box(0.03, 0.3, 0.4, 0x1d4a6e, 1.19, fy(8) + 0.85, 8.2, 0, 0, 0, { basic: true });
      for (let z = -10; z < 7; z += 1.6) for (const x of [-0.75, 0.75]) b.geo(new THREE.TorusGeometry(0.05, 0.012, 3, 8), 0x8a9298, {}, x, FL + 0.01, z, PI / 2, 0, 0);
      for (const z of [-11.6, 6.9]) b.box(1.8, 0.012, 0.08, 0xc9a43a, 0, FL + 0.007, z, 0, 0, 0, { basic: true });
      // Rotes Gefechtslicht
      for (let z = -10; z < 8; z += 3) b.box(0.08, 0.03, 0.3, 0xb83a2a, 1.0, top(z) - 0.3, z, 0, 0, 0, { basic: true });
      blinkers(b, blk);
      // Schablonenschrift an den Stationen
      signMesh(b, '25 MM', -1.15, FL + 2.0, -9.4, PI / 2, 0.5, 'mil'); signMesh(b, '40 MM', -1.15, FL + 2.0, 2.85, PI / 2, 0.5, 'mil'); signMesh(b, '105 MM HOWITZER', -1.15, FL + 2.0, 6.25, PI / 2, 0.8, 'mil');
      signMesh(b, 'SENSOR / FIRE CONTROL', 1.3, FL + 2.1, -4.0, -PI / 2, 1.0, 'mil'); signMesh(b, 'FLIGHT ENGINEER', 1.79, FD + 1.6, -13.0, -PI / 2, 0.7, 'mil');
      signMesh(b, 'LOADMASTER', 1.18, fy(8) + 1.3, 8.2, -PI / 2, 0.6, 'mil'); signMesh(b, 'KEEP CLEAR · RAMP', 0, fy(11) + 0.02, 11, 0, 0.9, 'warn', -PI / 2 + Math.atan2(fy(12) - fy(10), 2));
      signMesh(b, 'HEARING PROTECTION REQUIRED', -0.9, FL + 2.15, -0.5, PI / 2, 0.9, 'red');
    }
    // Zonen
    b.zone(-0.3, 0.3, -14.0, -12.6, FD, FD, 2.1); b.zone(-1.0, 1.0, -13.65, -12.6, FD, FD, 2.1);
    b.zone(-0.5, 0.5, -12.6, -11.7, FD, FL, 2.6);
    b.zone(-0.9, 0.9, -11.7, 7.0, FL, FL, 3.0);
    b.run(-0.9, 0.9, 7.0, 12.3, fy, (z) => top(z) - fy(z) - 0.05, 1);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FD, z: -12.9, yaw: PI }, hide: (c) => inBox(c, -2.6, 2.6, -2.6, 3.1, -16.7, 16.5) ? 'hull' : null });
  }

  /* ================= Titan G-5: Frachtraum, Oberdeck, Waffenstationen ================= */
  function galaxy() {
    const b = Builder();
    const EL = [[-36.8, 0.5, 0.45, 0.3], [-36.0, 2.0, 1.8, 0.5], [-34.5, 3.3, 3.0, 0.6], [-32.0, 4.15, 4.0, 0.5], [-28.5, 4.45, 4.5, 0.35], [-20, 4.45, 4.55, 0.3], [10, 4.45, 4.45, 0], [16, 4.35, 4.25, 0.35], [22, 3.8, 3.4, 1.5], [28, 2.75, 2.35, 2.9], [33, 1.6, 1.35, 3.9], [36.5, 0.55, 0.5, 4.4]];
    const sec = secST(EL.map(([z, rx, ry, yc]) => [z, rx, ry, ry, yc]), 0.95), hw = halfW(sec), FL = -2.6, FU = 2.35;
    const fy = lerpTab([[18, FL], [22, -1.6], [26, 0.3], [28.5, 1.6]]), top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x7a8288, FRAME = 0x5a6167, FLOOR = 0x3a3f44, DARK = 0x1f2326, METAL = 0x6a7279, LAMP = 0xffe8c0, OLIVE = 0x4f5636, CANV = 0x5d5a3f, GRN = 0x2f7a4c, AMB = 0x8a6a22, RED = 0x7a2a26, WHITE = 0xd8dad6, SEAT = 0x45505a;
    const W = [[-35.7, -32.4, 0.95, PI - 0.95], ...both(-33.0, -31.8, 0.55, 0.86)];
    for (let k = 0; k < 9; k++) { const z = -27 + k * 2.2; W.push(...both(z - 0.22, z + 0.22, 0.7, 0.88)); }
    for (const z of [-2, 1.5, 5, 8.5, 12]) W.push(...both(z - 0.18, z + 0.18, 0.2, 0.33));
    b.tube(sec, brk(-35.8, 33, 1.0, edgesZ(W)), abrk(32, edgesA(W)), holes(W), SKIN);
    b.glass(sec, brk(-35.8, 33, 1.0, edgesZ(W)), abrk(32, edgesA(W)), holes(W));
    b.disc(sec, 30, FRAME, 0.98);
    for (let z = -30; z < 29; z += 3) b.ring(sec, z, 0.035, FRAME);
    // Unterer Frachtraum
    b.box(2 * hw(0, FL) - 0.1, 0.1, 50.4, FLOOR, 0, FL - 0.05, -7.2);
    for (let x = -2.4; x <= 2.41; x += 1.2) b.box(0.08, 0.03, 50, METAL, x, FL + 0.015, -7.2);
    for (let i = 0; i < 3; i++) { const za = [18, 22, 26][i], zb = [22, 26, 28.5][i], w = Math.min(hw(za, fy(za)), hw(zb, fy(zb))) - 0.05; b.slab(za, fy(za), zb, fy(zb), -w, w, 0x454b50); }
    b.box(6.4, FU - FL, 0.1, FRAME, 0, (FU + FL) / 2, -32.4);
    // Oberdeck: Boden, Rückwand mit Treppenöffnung, Treppe
    b.box(5.2, 0.1, 3.8, FLOOR, 0, FU - 0.05, -32.9); b.box(7.2, 0.1, 22, FLOOR, 0, FU - 0.05, -20.0);
    b.box(7.2, 0.14, 22, 0x2e3236, 0, FU - 0.17, -20.0);
    b.box(4.95, 2.2, 0.08, FRAME, -1.13, FU + 1.1, -9.0); b.box(1.0, 2.2, 0.08, FRAME, 3.05, FU + 1.1, -9.0); b.box(1.2, 0.5, 0.08, FRAME, 1.95, FU + 1.95, -9.0);
    for (let k = 0; k < 12; k++) b.box(1.0, 0.1, 0.36, METAL, 1.95, FU - (k + 0.5) * (FU - FL) / 12, -8.82 + k * 0.33);
    for (const x of [1.42, 2.48]) { b.beam([x, FU + 0.9, -9.0], [x, FL + 0.9, -5.0], 0.05, METAL); b.beam([x, FU, -9.0], [x, FL, -5.0], 0.12, FRAME); }
    b.box(0.05, 0.05, 1.2, METAL, 1.38, FU + 0.9, -9.6);
    // Cockpit
    b.box(3.9, 0.95, 0.7, DARK, 0, FU + 0.47, -34.7); b.box(3.6, 0.08, 0.5, DARK, 0, FU + 0.98, -34.45);
    for (let k = 0; k < 6; k++) b.box(0.42, 0.32, 0.02, k % 2 ? GRN : 0x1d4a6e, -1.35 + k * 0.54, FU + 0.72, -34.33, -0.25, 0, 0, { basic: true });
    b.box(0.5, 0.55, 1.0, DARK, 0, FU + 0.28, -33.6);
    for (const sx of [-1, 1]) { b.seat(sx * 0.78, FU, -33.4, 0, 0x3a3f44, null, { h: 0.47 }); b.box(0.34, 0.05, 0.05, DARK, sx * 0.78, FU + 0.95, -34.0); }
    b.box(1.4, 0.08, 1.2, DARK, 0, top(-33) - 0.15, -33.0);
    b.box(0.35, 1.2, 2.0, DARK, 2.55, FU + 1.0, -31.6); for (let k = 0; k < 3; k++) b.box(0.02, 0.3, 0.45, k === 1 ? AMB : GRN, 2.37, FU + 1.1, -32.2 + k * 0.6, 0, 0, 0, { basic: true });
    b.seat(1.45, FU, -31.6, -PI / 2, 0x3a3f44, 'Sit at the engineer panel');
    const pilot = b.spot({ type: 'pilot', x: -0.78, y: FU, z: -33.4, eye: [-0.78, FU + 1.22, -33.45], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: 0.78, y: FU, z: -33.4, eye: [0.78, FU + 1.22, -33.45], yaw: 0, label: 'Sit in the co-pilot seat' });
    // Ruheraum: Kojen, Bordküche, Tisch
    for (const y of [FU + 0.35, FU + 1.35]) { b.box(1.6, 0.3, 2.1, 0x3d4a3a, -2.7, y, -29.0); b.box(1.55, 0.1, 2.0, 0x7c8a70, -2.7, y + 0.2, -29.0); }
    b.box(0.08, 2.0, 2.1, FRAME, -1.88, FU + 1.0, -29.0);
    b.box(0.9, 0.95, 2.2, 0x8a9096, 2.7, FU + 0.47, -29.2); b.box(0.92, 0.04, 2.22, 0x9aa1a6, 2.7, FU + 0.96, -29.2); b.box(0.25, 0.35, 0.25, 0x2b2b2b, 2.6, FU + 1.15, -28.6);
    b.box(1.1, 0.05, 1.3, 0x6b5236, -1.7, FU + 0.75, -26.4); b.box(0.12, 0.75, 0.12, METAL, -1.7, FU + 0.37, -26.4);
    for (const dz of [-0.95, 0.95]) b.box(1.1, 0.45, 0.4, 0x3d4a5a, -1.7, FU + 0.22, -26.4 + dz);
    b.spot({ type: 'seat', x: -1.7, y: FU, z: -27.35, eye: [-1.7, FU + 1.15, -27.3], yaw: PI, label: 'Sit at the table' });
    // Waffenstationen
    for (const sx of [-1, 1]) {
      b.box(0.9, 0.08, 4.0, 0x4a5055, sx * 2.75, FU + 0.75, -22.0); b.box(0.85, 0.7, 4.0, DARK, sx * 2.8, FU + 0.36, -22.0); b.box(0.5, 1.0, 4.0, DARK, sx * 3.05, FU + 1.4, -22.0);
      for (const z of [-23.2, -20.8]) { b.box(0.03, 0.46, 0.7, sx > 0 ? AMB : GRN, sx * 2.78, FU + 1.25, z, 0, 0, sx * 0.2, { basic: true }); b.box(0.03, 0.2, 0.36, RED, sx * 2.78, FU + 1.62, z, 0, 0, sx * 0.2, { basic: true }); b.seat(sx * 1.9, FU, z, -sx * PI / 2, 0x3a3f44, 'Sit at the weapons station'); }
    }
    b.box(2.0, 1.1, 0.06, 0x16241c, 0, FU + 1.5, -24.4); b.box(1.8, 0.9, 0.02, 0x2f7a4c, 0, FU + 1.5, -24.36, 0, 0, 0, { basic: true, op: 0.55 });
    // Truppenabteil
    for (let i = 0; i < 8; i++) { const z = -18 + i * 1.1; for (const x of [-3.0, -2.45, -1.9, 1.9, 2.45, 3.0]) b.seat(x, FU, z, PI, SEAT, i % 2 ? 'Sit down' : null, { h: 0.43, noArm: Math.abs(x) > 2.5 }); }
    for (let z = -33; z < -9; z += 2.5) b.box(0.6, 0.03, 0.6, LAMP, 0, top(z) - 0.06, z, 0, 0, 0, { basic: true });
    // Fracht: Lastwagen, Paletten, Bomben, Marschflugkörper-Trommel
    b.box(2.3, 0.5, 8.0, DARK, 0, FL + 1.0, -23.0); b.box(2.4, 1.9, 2.2, OLIVE, 0, FL + 2.15, -25.9); b.box(2.2, 0.5, 0.04, 0x16191c, 0, FL + 2.6, -27.01);
    b.box(2.5, 1.7, 5.4, CANV, 0, FL + 2.35, -21.8); for (const z of [-26.0, -21.8, -20.1]) for (const sx of [-1, 1]) b.cylX(0.55, 0.4, 10, 0x18191b, sx * 1.12, FL + 0.55, z);
    for (const z of [-15.6, -12.6, -9.8]) { b.box(2.3, 0.15, 2.2, 0x6b5236, 0, FL + 0.08, z); b.box(2.1, 1.55, 2.0, 0x6a6448, 0, FL + 0.95, z); for (let k = 0; k < 4; k++) { b.box(2.14, 0.03, 0.03, 0x2b2a24, 0, FL + 0.35 + k * 0.42, z - 1.01); b.box(0.03, 1.55, 0.03, 0x2b2a24, -0.7 + k * 0.47, FL + 0.95, z - 1.01); } }
    for (const z of [-3.0, 2.2]) {
      b.box(1.6, 0.5, 0.3, METAL, 0, FL + 0.25, z - 1.1); b.box(1.6, 0.5, 0.3, METAL, 0, FL + 0.25, z + 1.1);
      b.cylZ(0.7, 3.0, 14, OLIVE, 0, FL + 1.25, z); b.sph(0.7, OLIVE, 0, FL + 1.25, z - 1.5, 1, 1, 1.5); b.cyl(0.7, 0.25, 1.0, 14, OLIVE, 0, FL + 1.25, z + 2.0, PI / 2, 0, 0);
      b.box(0.05, 1.6, 0.8, OLIVE, 0, FL + 1.25, z + 2.3); b.box(1.6, 0.05, 0.8, OLIVE, 0, FL + 1.25, z + 2.3); b.cylZ(0.72, 0.15, 14, 0xc9a43a, 0, FL + 1.25, z - 0.8);
    }
    { const cy = FL + 1.75, z0 = 7.2, z1 = 15.2;
      for (const z of [z0, z1]) { b.box(2.7, 2.7, 0.2, METAL, 0, cy, z); b.box(0.5, cy - FL, 0.5, DARK, 0, (cy + FL) / 2, z); }
      b.cylZ(0.18, z1 - z0, 8, DARK, 0, cy, (z0 + z1) / 2); b.box(2.0, 0.3, z1 - z0 + 0.6, DARK, 0, FL + 0.15, (z0 + z1) / 2);
      for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2, x = Math.cos(a) * 0.9, y = cy + Math.sin(a) * 0.9;
        b.cylZ(0.3, 6.4, 10, WHITE, x, y, 11.4); b.sph(0.3, 0x2a2e33, x, y, 8.2, 1, 1, 1.6); b.box(0.9, 0.04, 0.4, WHITE, x, y, 13.6); b.box(0.04, 0.8, 0.5, WHITE, x, y, 14.3); } }
    b.box(0.4, 1.1, 1.8, DARK, 2.95, FL + 1.0, 11.0); for (const z of [10.5, 11.5]) b.box(0.02, 0.32, 0.42, RED, 2.74, FL + 1.25, z, 0, 0, 0, { basic: true });
    b.box(0.4, 1.1, 1.6, DARK, -2.95, FL + 1.0, 16.4); b.box(0.02, 0.32, 0.42, GRN, -2.74, FL + 1.25, 16.4, 0, 0, 0, { basic: true });
    for (let i = 0; i < 12; i++) { const z = -30 + i * 1.5; if (z > -20 && z < -18) continue; for (const sx of [-1, 1]) { b.box(0.48, 0.06, 0.42, RED, sx * 2.85, FL + 0.45, z); b.box(0.48, 0.6, 0.05, RED, sx * 3.05, FL + 0.8, z, 0, PI / 2, sx * 0.12); if (i % 3 === 0) b.spot({ type: 'seat', x: sx * 2.85, y: FL, z, eye: [sx * 2.8, FL + 1.12, z], yaw: sx * PI / 2, label: 'Sit down' }); } }
    for (let z = -8; z < 20; z += 3) for (const sx of [-1, 1]) b.box(0.3, 0.05, 2.0, LAMP, sx * 1.4, top(z) - 0.1, z, 0, 0, 0, { basic: true });
    for (let z = -31; z < -9.5; z += 3) b.box(0.3, 0.02, 1.6, LAMP, 0, FU - 0.25, z, 0, 0, 0, { basic: true });
    // Zonen
    b.zone(-0.35, 0.35, -34.2, -32.6, FU, FU, 2.0); b.zone(-2.1, 1.1, -32.6, -31.0, FU, FU, 2.0);
    b.zone(-1.0, 1.0, -31.0, -9.0, FU, FU, 2.1); b.zone(-1.0, 2.5, -10.4, -9.0, FU, FU, 2.1);
    b.zone(1.45, 2.45, -9.0, -5.0, FU, FL, 3.0);
    b.zone(-3.0, 3.0, -32.0, -27.6, FL, FL, 4.8);
    b.zone(-2.55, -1.45, -27.6, 18, FL, FL, 4.8); b.zone(1.45, 2.55, -27.6, 18, FL, FL, 4.8);
    for (const [za, zb] of [[-18.6, -16.7], [-8.6, -6.6], [-0.4, 0.4], [5.4, 6.6], [16, 18]]) b.zone(-1.45, 1.45, za, zb, FL, FL, 4.8);
    b.run(-2.0, 2.0, 18, 27.5, fy, (z) => top(z) - fy(z) - 0.1, 1.5);
    const r = b.done();
    return Object.assign(r, { pilot, hideWide: true, start: { x: 0, y: FU, z: -32.0, yaw: PI }, hide: (c) => inBox(c, -4.9, 4.9, -5.4, 5.6, -37.2, 37.0) ? 'hull' : null });
  }

  /* ================= Shroud S-2: kleiner Raum hinter den Sitzen ================= */
  function b2() {
    const b = Builder();
    const HS = 26.21, LE = (x) => -10.25 + 18.17 * Math.min(x, HS) / HS;
    const TEP = [[0, 10.26], [3.96, 7.05], [6.5, 9.0], [13.36, 4.44], [22.13, 11.02], [HS, 7.92]];
    const TE = (x) => { for (let i = 0; i < TEP.length - 1; i++) if (x <= TEP[i + 1][0]) { const [x0, z0] = TEP[i], [x1, z1] = TEP[i + 1]; return z0 + (z1 - z0) * (x - x0) / (x1 - x0); } return TEP[TEP.length - 1][1]; };
    const TH = (x) => 0.2 + 2.5 * Math.pow(Math.max(0, 1 - x / 7), 1.25) + 0.45 * Math.max(0, 1 - x / HS) + (x > 3 && x < 8 ? 0.55 * Math.sin((x - 3) / 5 * PI) : 0);
    const prof = (c) => c < 0.28 ? Math.pow(c / 0.28, 0.55) : 1 - Math.pow((c - 0.28) / 0.72, 1.5);
    const topY = (x, z) => { const a = Math.abs(x), le = LE(a), te = Math.max(le + 0.4, TE(a)), c = Math.min(1, Math.max(0, (z - le) / (te - le))); return TH(a) * 0.6 * prof(c); };
    const FL = -0.45, XW = 1.85, Z0 = -8.75, Z1 = -2.95, ceil = (x, z) => topY(x, z) - 0.12;
    const WALL = 0x4a5057, PANEL = 0x3a3f45, DARK = 0x1a1d20, FLOOR = 0x2c3034, OLIVE = 0x4f5636, LAMP = 0xffe6c0, GRN = 0x2f7a4c, AMB = 0x8a6a22, Y = 0xc9a43a;
    const WIN = [[0.1, 1.12, -8.4, -7.18], [-1.12, -0.1, -8.4, -7.18], [1.28, 1.86, -7.98, -6.88], [-1.86, -1.28, -7.98, -6.88]];
    const xs = brk(-XW, XW, 0.37, WIN.flatMap((w) => [w[0], w[1]])), zs = brk(Z0, Z1, 0.29, WIN.flatMap((w) => [w[2], w[3]]));
    const v = [];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const xm = (xs[i] + xs[i + 1]) / 2, zm = (zs[j] + zs[j + 1]) / 2;
      const P = (x, z) => [x, ceil(x, z), z], a = P(xs[i], zs[j]), bb = P(xs[i + 1], zs[j]), c = P(xs[i], zs[j + 1]), d = P(xs[i + 1], zs[j + 1]);
      if (WIN.some((w) => xm > w[0] && xm < w[1] && zm > w[2] && zm < w[3])) { const G = (q) => [q[0], q[1] + 0.1, q[2]]; b.gquad(G(a), G(bb), G(c), G(d)); continue; }
      v.push(...a, ...c, ...bb, ...bb, ...c, ...d);
    }
    b.raw(v, WALL);
    { const yb = FL + 0.78, fx = brk(-XW, XW, 0.37, [-1.12, -0.1, 0.1, 1.12]), fv = [];
      for (let i = 0; i < fx.length - 1; i++) { const xa = fx[i], xb = fx[i + 1], xm = (xa + xb) / 2, a = [xa, yb, Z0], bq = [xb, yb, Z0], c = [xa, ceil(xa, Z0), Z0], d = [xb, ceil(xb, Z0), Z0];
        if (Math.abs(xm) > 0.1 && Math.abs(xm) < 1.12) b.gquad(a, bq, c, d); else fv.push(...a, ...c, ...bq, ...bq, ...c, ...d); }
      b.raw(fv, WALL);
      const FR = (p, q) => b.beam(p, q, 0.05, DARK);
      for (const sx of [-1, 1]) { for (const x of [0.1, 0.61, 1.12]) FR([sx * x, yb, Z0], [sx * x, ceil(sx * x, Z0), Z0]); FR([sx * 0.1, yb, Z0], [sx * 1.12, yb, Z0]); FR([sx * 0.1, ceil(sx * 0.1, Z0), Z0], [sx * 1.12, ceil(sx * 1.12, Z0), Z0]); }
      for (const w of WIN) { const P = (x, z) => [x, ceil(x, z) + 0.06, z]; FR(P(w[0], w[2]), P(w[1], w[2])); FR(P(w[0], w[3]), P(w[1], w[3])); FR(P(w[0], w[2]), P(w[0], w[3])); FR(P(w[1], w[2]), P(w[1], w[3])); } }
    // Seitenwände und Rückwand folgen der Oberseite
    const sv = [];
    for (const sx of [-1, 1]) for (let j = 0; j < zs.length - 1; j++) { const za = zs[j], zb = zs[j + 1], x = sx * XW; sv.push(x, FL, za, x, ceil(x, za), za, x, FL, zb, x, FL, zb, x, ceil(x, za), za, x, ceil(x, zb), zb); }
    for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1]; sv.push(xa, FL, Z1, xa, ceil(xa, Z1), Z1, xb, FL, Z1, xb, FL, Z1, xa, ceil(xa, Z1), Z1, xb, ceil(xb, Z1), Z1); }
    b.raw(sv, PANEL);
    b.box(2 * XW, 0.08, Z1 - Z0, FLOOR, 0, FL - 0.04, (Z0 + Z1) / 2);
    b.box(0.9, 1.3, 0.05, DARK, 0, FL + 0.75, Z1 + 0.04); b.box(0.06, 0.06, 0.3, Y, 0.3, FL + 0.8, Z1 + 0.1);
    // Instrumentenbrett unter dem Sichtschlitz, Mittelkonsole, Schleudersitze
    b.box(2 * XW, 0.78, 0.4, DARK, 0, FL + 0.39, Z0 + 0.2);
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) b.box(0.3, 0.26, 0.02, k ? GRN : 0x1d4a6e, sx * (0.38 + k * 0.42), FL + 0.5, Z0 + 0.41, -0.3, 0, 0, { basic: true });
    b.box(0.46, 0.55, 1.2, DARK, 0, FL + 0.27, -7.5); for (const x of [-0.08, 0.08]) b.box(0.04, 0.2, 0.04, 0x8a9298, x, FL + 0.62, -7.6);
    for (const sx of [-1, 1]) {
      b.seat(sx * 0.62, FL, -7.25, 0, 0x2e3236, null, { h: 0.45, frame: 0x1a1d20 });
      b.box(0.5, 0.35, 0.2, 0x2e3236, sx * 0.62, FL + 1.55, -6.98); b.box(0.04, 0.04, 0.2, Y, sx * 0.62 + 0.2, FL + 0.55, -7.5); b.box(0.04, 0.04, 0.2, Y, sx * 0.62 - 0.2, FL + 0.55, -7.5);
      b.box(0.35, 0.5, 1.0, DARK, sx * 1.55, FL + 0.25, -7.4);
    }
    const pilot = b.spot({ type: 'pilot', x: -0.62, y: FL, z: -7.25, eye: [-0.62, FL + 1.12, -7.35], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: 0.62, y: FL, z: -7.25, eye: [0.62, FL + 1.12, -7.35], yaw: 0, label: 'Sit in the commander seat' });
    // Der Raum dahinter: Feldbett, Toilette, Spinde, Sauerstoff, Thermoskanne
    b.box(0.8, 0.3, 1.9, 0x3a3f2c, -1.4, FL + 0.15, -4.6); b.box(0.76, 0.1, 1.86, OLIVE, -1.4, FL + 0.35, -4.6); b.box(0.5, 0.1, 0.3, 0xb9b2a0, -1.4, FL + 0.43, -5.35);
    b.spot({ type: 'seat', x: -1.4, y: FL, z: -4.6, eye: [-1.4, FL + 0.75, -5.2], yaw: PI, label: 'Lie down on the cot' });
    b.box(0.45, 0.4, 0.5, 0xd8d8d2, 1.45, FL + 0.2, -3.4); b.box(0.47, 0.05, 0.52, 0x9aa1a6, 1.45, FL + 0.42, -3.4);
    b.box(0.55, Math.min(1.4, ceil(1.5, -4.5) - FL - 0.05), 1.0, PANEL, 1.5, FL + Math.min(1.4, ceil(1.5, -4.5) - FL - 0.05) / 2, -4.6);
    b.box(0.02, 0.8, 0.02, DARK, 1.22, FL + 0.6, -4.6);
    for (const z of [-5.95, -5.7]) b.cyl(0.11, 0.11, 0.7, 8, 0x3f6b3a, 1.55, FL + 0.35, z);
    b.cyl(0.07, 0.07, 0.3, 8, 0x8a2a22, 1.45, FL + 0.6, -3.6); b.box(0.4, 0.28, 0.25, 0x5a4636, -0.6, FL + 0.14, -3.4);
    for (const z of [-6.0, -4.3]) b.box(0.3, 0.02, 0.5, LAMP, 0, ceil(0, z) - 0.02, z, 0, 0, 0, { basic: true });
    // --- mehr Leben im Cockpit: Steuerknüppel, Schubhebel, Deckenpaneele, Seitenkonsolen, Bildschirmrahmen ---
    { const blk = [];
      for (const sx of [-1, 1]) {
        const x = sx * 0.62;
        b.box(0.05, 0.42, 0.05, DARK, x, FL + 0.38, -7.72, 0.25, 0, 0); b.box(0.09, 0.14, 0.08, 0x2e3236, x, FL + 0.62, -7.78, 0.25, 0, 0); b.box(0.02, 0.02, 0.03, 0xb83a2a, x, FL + 0.7, -7.8, 0, 0, 0, { basic: true });   // Knüppel
        for (const dz of [-0.25, 0.25]) b.box(0.22, 0.04, 0.32, DARK, x, FL + 0.03, -7.9 + dz * 0.4);   // Pedale
        // Bildschirmrahmen mit Tasten ringsum
        for (let k = 0; k < 2; k++) { const xx = sx * (0.38 + k * 0.42); b.box(0.36, 0.32, 0.015, 0x22262a, xx, FL + 0.5, Z0 + 0.405, -0.3, 0, 0); for (let i = 0; i < 5; i++) { b.box(0.03, 0.02, 0.012, 0x8a9298, xx - 0.12 + i * 0.06, FL + 0.67, Z0 + 0.36, -0.3, 0, 0); b.box(0.03, 0.02, 0.012, 0x8a9298, xx - 0.12 + i * 0.06, FL + 0.33, Z0 + 0.46, -0.3, 0, 0); } }
        // Seitenkonsole: Reihen von Schaltern, Kontrolllampen
        const cx = sx * 1.37; b.box(0.03, 0.02, 0.9, 0x22262a, cx + sx * -0.18, FL + 0.51, -7.4);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { b.box(0.025, 0.04, 0.025, 0x8a9298, cx - sx * 0.1 + r * 0.08 * sx * -1, FL + 0.52, -7.8 + k * 0.15); if (r === 1 && k % 2) blk.push([cx - sx * 0.02, FL + 0.53, -7.8 + k * 0.15, k % 4 === 1 ? 0x6fd38a : 0xf0b040]); }
        b.box(0.18, 0.14, 0.012, 0x1d4a6e, cx, FL + 0.51, -7.0, -PI / 2, 0, 0, { basic: true });
        // Deckenpaneel mit Schutzschaltern
        const cy = ceil(x, -7.0) - 0.04; b.box(0.5, 0.03, 0.6, 0x2a2e33, x, cy, -7.0);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) b.box(0.02, 0.025, 0.04, k % 3 ? 0x5d646b : 0x9a3a2a, x - 0.18 + k * 0.07, cy - 0.025, -7.22 + r * 0.14);
        b.cyl(0.08, 0.08, 0.04, 8, 0x22262a, x + sx * 0.35, cy - 0.02, -6.8);   // Leselampe
        // Sauerstoffmaske und Checkliste
        b.cyl(0.06, 0.08, 0.12, 8, 0x5a5f55, sx * 1.05, FL + 1.25, -6.95, PI / 2, 0, 0); b.beam([sx * 1.05, FL + 1.25, -6.88], [sx * 0.85, FL + 0.6, -6.9], 0.015, 0x2a2e33);
        b.box(0.22, 0.03, 0.3, 0x7a5a2a, sx * 1.3, FL + 0.53, -6.6, 0, sx * 0.3, 0); b.box(0.2, 0.005, 0.28, 0xe8e0c8, sx * 1.3, FL + 0.55, -6.6, 0, sx * 0.3, 0, { basic: true });
      }
      // Schubhebel auf der Mittelkonsole
      for (let k = 0; k < 4; k++) { const x = -0.12 + k * 0.08; b.box(0.025, 0.2, 0.025, 0x8a9298, x, FL + 0.66, -7.35, -0.4, 0, 0); b.box(0.05, 0.04, 0.06, k < 2 ? 0x2e3236 : 0x3a3f45, x, FL + 0.76, -7.4); }
      for (let k = 0; k < 5; k++) blk.push([-0.15 + k * 0.075, FL + 0.56, -7.95, k === 2 ? 0xd83a2a : 0x6fd38a]);
      b.box(0.08, 0.1, 0.06, 0xb08d4a, 0.15, FL + 0.6, -7.0); b.cyl(0.04, 0.035, 0.09, 8, 0xe8e0c8, -0.16, FL + 0.6, -6.98);   // Thermobecher
      // Rückraum: Elektronikschrank mit blinkenden Lämpchen, Kabelstränge, Notausstieg, Kühlbox, Wasserkocher
      b.box(0.55, 1.05, 0.9, 0x2a2e33, -1.5, FL + 0.53, -6.15);
      for (let r = 0; r < 4; r++) { b.box(0.02, 0.18, 0.8, 0x22262a, -1.22, FL + 0.2 + r * 0.24, -6.15); for (let k = 0; k < 7; k++) if ((r + k) % 2) blk.push([-1.205, FL + 0.25 + r * 0.24, -6.5 + k * 0.11, (r + k) % 3 ? 0x6fd38a : 0xf0b040, PI / 2]); }
      for (const [x0, x1] of [[-1.6, 1.6]]) for (const dy of [0, 0.05, 0.1]) b.beam([x0, ceil(0, -5.0) - 0.12 - dy, -5.0 - dy], [x1, ceil(0, -5.0) - 0.12 - dy, -5.0 - dy], 0.03, dy === 0.05 ? 0x5a2a22 : 0x22262a);
      b.box(0.9, 0.012, 0.9, 0xc9a43a, 0.5, FL + 0.006, -5.3); b.box(0.75, 0.014, 0.75, 0x3a3f45, 0.5, FL + 0.008, -5.3);
      b.box(0.45, 0.32, 0.35, 0x5a6a70, -0.55, FL + 0.16, -3.9); b.box(0.47, 0.04, 0.37, 0xe8e8e0, -0.55, FL + 0.34, -3.9);
      b.box(0.2, 0.25, 0.2, 0x8a9298, 1.45, FL + 0.95, -4.25); b.box(0.06, 0.04, 0.04, LAMP, 1.38, FL + 1.05, -4.18, 0, 0, 0, { basic: true });
      b.box(0.02, 0.4, 0.3, 0xd8cfb0, -1.84, FL + 1.0, -4.8, 0, 0, 0, { basic: true }); b.box(0.02, 0.34, 0.24, 0x7a8a6a, -1.835, FL + 1.0, -4.8, 0, 0, 0, { basic: true });   // Foto an der Wand
      b.box(1.6, 0.012, 0.06, 0x7a2a26, 0, FL + 0.008, -5.0, 0, 0, 0, { basic: true });   // Nachtlicht am Boden
      blinkers(b, blk);
      signMesh(b, 'BOMB BAY · NO ENTRY IN FLIGHT', 0, FL + 1.55, Z1 + 0.06, PI, 1.1, 'warn');
      signMesh(b, 'EMERGENCY EGRESS', 0.5, FL + 0.02, -5.85, 0, 0.6, 'red', -PI / 2);
      signMesh(b, 'PILOT', -0.62, FL + 1.88, -6.9, PI, 0.4, 'mil'); signMesh(b, 'MISSION CMDR', 0.62, FL + 1.88, -6.9, PI, 0.5, 'mil');
    }
    b.zone(-1.0, 1.0, -6.6, -3.25, FL, FL, ceil(0, -6.4) - FL);
    b.zone(-0.28, 0.28, -7.9, -6.6, FL, FL, ceil(0, -7.6) - FL);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: -6.3, yaw: PI }, hide: () => 'hull' });
  }

  /* ================= Leviathan LZ-9: Führergondel, Kiel, Gaszellen, Passagierdeck, Mannschaft, Geschützstände ================= */
  function airship() {
    const b = Builder();
    const PR = [[0.5, -100], [6, -97], [11, -92], [15, -84], [18, -72], [19.8, -56], [20.4, -36], [20.4, 10], [19.5, 30], [17, 50], [13, 68], [8.5, 84], [4, 95], [1, 100]];
    const rAt = (z) => { for (let i = 0; i < PR.length - 1; i++) if (z >= PR[i][1] && z <= PR[i + 1][1]) { const k = (z - PR[i][1]) / (PR[i + 1][1] - PR[i][1]); return PR[i][0] + (PR[i + 1][0] - PR[i][0]) * k; } return 1; };
    const IR = 0.97, sec = (z) => { const r = rAt(z) * IR; return [r, r, r, 0]; }, ykC = (z) => -rAt(z) * IR + 2.2;
    // Kiel: mittschiffs waagerecht, zu Bug und Heck gerade Rampen (keine Kurve mehr)
    const yk = lerpTab([[-96, ykC(-96)], [-88, ykC(-88)], [-68, -17.6], [36, -17.6], [92, ykC(92)], [100, ykC(100)]]);
    const ENV = 0xa9a59a, FRAME = 0x7d8489, CELL = 0xbdb3a1, CAT = 0x6b5a44, DARK = 0x23272b, METAL = 0x7d8489, LAMP = 0xffd890, WOOD = 0x6b4d33, CREAM = 0xd9cdb0, RED = 0x7a2f2a, CAR = 0x5d6368, BRASS = 0xb08d4a, GRN = 0x2f7a4c;
    const DK = -17.6;
    const PAN = 0x4a3324, RUG = 0x5e2420, GOLD = 0xc9a45a, LEAF = 0x3c5a32;
    // Hülle von innen mit Promenadenfenstern, Türen zu den Seitenständen, Leiterluken
    const W = [...both(-23.2, -20.8, -1.13, -0.78), [-60.8, -59.2, -1.56, -1.46], [-32.9, -30.7, 1.46, 1.56], ...both(10.75, 11.9, -1.12, -0.86), ...both(32.35, 33.65, -1.1, -0.83)];
    for (let k = 0; k < 17; k++) { const z0 = -40.6 + k * 2.1; W.push(...both(z0, z0 + 1.5, -1.13, -0.92)); }
    b.tube(sec, brk(-96, 92, 4, edgesZ(W).concat([-80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80])), abrk(36, edgesA(W)), holes(W), ENV);
    b.glass(sec, brk(-96, 92, 4, edgesZ(W).concat([-80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80])), abrk(36, edgesA(W)), holes(W.filter((w) => w[0] > -41 && w[1] < -4 && w[1] - w[0] < 1.6)));   // Promenadenfenster
    b.cyl(rAt(-96) * IR, rAt(-96) * IR, 0.1, 18, FRAME, 0, 0, -96, PI / 2, 0, 0);
    b.geo(new THREE.RingGeometry(2.25, rAt(92) * IR + 1.5, 20), FRAME, {}, 0, -1.2, 92);
    // Gaszellen zwischen den Spanten
    const FR = [-96, -80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80, 92];
    for (let i = 0; i < FR.length - 1; i++) {
      // Zelle füllt den Querschnitt bis knapp über den Kielgang (wie bei den echten Starrluftschiffen)
      const a = FR[i] + 0.8, c = FR[i + 1] - 0.8, cs = (z) => { const e = Math.sqrt(Math.max(0.06, Math.min(1, (z - a) / 2.4, (c - z) / 2.4))), R = rAt(z) * IR, yt = R * 0.93, yb = Math.min(yk(z) + 5.4, yt - 2), ry = Math.max(0.6, (yt - yb) / 2 * e); return [Math.max(0.8, R * 0.94 * e), ry, ry, (yt + yb) / 2]; };
      b.tube(cs, brk(a, c, 2, []), abrk(20), null, i % 2 ? CELL : 0xb5ac9b, { em: 0.3 });
      for (let z = a + 3; z < c - 2; z += 3.2) { const q = cs(z); b.geo(new THREE.TorusGeometry(1, 0.05, 3, 24), 0x7a7264, {}, 0, q[3], z, 0, 0, 0, q[0] * 1.01, q[1] * 1.01, 1); }
      for (const ang of [0, PI / 4, PI / 2, 3 * PI / 4, PI, 5 * PI / 4, -PI / 4]) b.tube((z) => { const s = cs(z); return [s[0] * 1.004, s[1] * 1.004, s[2] * 1.004, s[3]]; }, brk(a, c, 2, []), [ang - 0.035, ang + 0.035], null, 0x7a7264);   // Haltegurte
    }
    // --- Gerippe wie bei LZ 127/129: Hauptringe mit Gitterträgern und Drahtverspannung, Zwischenringe, Längsträger, Scherdrähte ---
    { const NL = 24, GIR = 0x8a8f90, WIRE = 0x5d6266, aJ = (j) => -PI / 2 + (j + 0.5) * 2 * PI / NL;
      const P0 = (z, j, k) => { const R = rAt(z) * IR * (k || 0.955), a = aJ(j); return [R * Math.cos(a), R * Math.sin(a), z]; };
      // Räume, durch die nichts laufen darf: Passagierdeck, Mittschiffsräume, Mannschaft, Laufgänge zu den Gondeln
      const inRoom = (q) => { const [x, y, z] = q; if (y < -12.4 && z > -42.6 && z < -3.4) return true; if (y < -14.6 && Math.abs(x) < 5.2 && z > -4.2 && z < 30.4) return true; if (y < -14.6 && ((z > 10.5 && z < 12.2) || (z > 32.1 && z < 33.9))) return true; return false; };
      const bm = (A, B, th, c) => { const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]; if (inRoom(A) || inRoom(B) || inRoom(M)) return; b.beam(A, B, th, c); };
      const MAIN = [-80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80];
      for (const z of MAIN) {
        const R = rAt(z) * IR, hub = [0, 2.2, z];
        for (let j = 0; j < NL; j++) {
          const o0 = P0(z, j), o1 = P0(z, j + 1), d = Math.min(1.3, R * 0.07), i0 = P0(z, j, 0.955 - d / R), i1 = P0(z, j + 1, 0.955 - d / R), im = [(i0[0] + i1[0]) / 2, (i0[1] + i1[1]) / 2, z];
          if (z === -32 && Math.abs(o0[0]) < 3 && o0[1] > 10) continue;   // Durchstieg zum Rückenstand
          bm(o0, o1, 0.2, GIR); bm(i0, i1, 0.14, GIR); bm(o0, im, 0.08, GIR); bm(im, o1, 0.08, GIR); bm(o0, i0, 0.08, GIR);
          // Drahtverspannung zur Mittelachse, nur oberhalb des Kiels
          if (z !== -32 && i0[1] > yk(z) + 6) bm(i0, hub, 0.025, WIRE);
        }
        b.cyl(0.35, 0.35, 0.3, 8, GIR, 0, 2.2, z, PI / 2, 0, 0);
      }
      // Zwischenringe: einfacher Gurt
      for (const z of [-88, -72, -56, -40, -24, -8, 8, 24, 40, 56, 72, 86]) for (let j = 0; j < NL; j++) bm(P0(z, j, 0.955), P0(z, j + 1, 0.955), 0.12, GIR);
      // Längsträger und Scherdrähte zwischen den Ringen
      const ZL = brk(-94, 90, 4, MAIN.concat([-88, -72, -56, -40, -24, -8, 8, 24, 40, 56, 72, 86]));
      for (let j = 0; j < NL; j++) for (let i = 0; i < ZL.length - 1; i++) {
        const za = ZL[i], zb = ZL[i + 1]; bm(P0(za, j), P0(zb, j), 0.24, GIR);
        if (j % 2 === 0) bm(P0(za, j, 0.95), P0(zb, j, 0.95), 0.06, GIR);   // Gitterschein: zweiter Gurt innen
        if (i % 2 === 0) { bm(P0(za, j, 0.95), P0(zb, j + 1, 0.95), 0.025, WIRE); bm(P0(za, j + 1, 0.95), P0(zb, j, 0.95), 0.025, WIRE); }
      }
      // Mittelachse: das Seil, an dem die Ringverspannung hängt
      b.beam([0, 2.2, -88], [0, 2.2, 86], 0.06, WIRE);
      // Gasschächte zwischen den Zellen: vom Kiel bis zum First
      for (const z of [-80, -64, 48, 64]) { const y0 = yk(z) + 5, y1 = rAt(z) * IR * 0.93;
        for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) b.beam([dx, y0, z + dz], [dx, y1, z + dz], 0.07, GIR);
        for (let y = y0 + 1.5; y < y1; y += 2.2) { b.box(1.1, 0.06, 0.06, GIR, 0, y, z - 0.5); b.box(1.1, 0.06, 0.06, GIR, 0, y, z + 0.5); b.box(0.06, 0.06, 1.1, GIR, -0.5, y + 1.1, z); b.box(0.06, 0.06, 1.1, GIR, 0.5, y + 1.1, z); }
        b.box(1.4, 0.5, 1.4, 0x4a4f55, 0, y1 + 0.2, z); }
    }
    // Kielträger: dreieckiger Gang mit Querrahmen, Diagonalen, Firstträger, Steuerseilen und Ballastsäcken
    { const KW = 2.2, KH = 5.0, KG = 0x7d8489;
      const zs = brk(-88, 92, 4, []).filter((z) => z <= -44 || z >= 32);
      for (const z of zs) {
        const y = yk(z), top = [0, y + KH, z];
        for (const sx of [-1, 1]) { b.beam([sx * KW, y - 0.1, z], top, 0.14, KG); b.beam([sx * 0.7, y - 0.12, z], [sx * KW, y - 0.12, z], 0.12, KG); }
        if (z < 92 && !(z > -44 && z < 32)) { const z2 = z + 4, y2 = yk(z2);
          if (z2 <= -44 || z >= 32) { b.beam(top, [0, y2 + KH, z2], 0.16, KG);
            for (const sx of [-1, 1]) { b.beam([sx * KW, y - 0.1, z], [sx * KW, y2 - 0.1, z2], 0.14, KG); b.beam([sx * KW, y - 0.1, z], [sx * KW / 2, y2 + KH / 2, z2], 0.06, KG);
              b.beam([sx * 0.95, y + 3.0, z], [sx * 0.95, y2 + 3.0, z2], 0.025, 0x3a3f44); b.beam([sx * 1.15, y + 2.6, z], [sx * 1.15, y2 + 2.6, z2], 0.025, 0x3a3f44); }   // Steuerseile zu Höhen- und Seitenruder
          } }
      }
      for (const z of [-84, -72, -56, 40, 56, 72, 84]) { const y = yk(z);   // Wasserballast in Stoffsäcken ("Hosen"), Ablassleine
        for (const sx of [-1, 1]) { b.sph(0.62, 0xcfc4a8, sx * 2.9, y + 1.25, z, 1, 1.35, 1.1, { em: 0.35 }); b.beam([sx * 2.9, y + 2.1, z], [sx * 2.0, y + 4.2, z], 0.03, 0x3a3f44); b.cyl(0.08, 0.08, 0.6, 6, 0x6a6a5a, sx * 2.9, y + 0.2, z); b.box(0.02, 0.9, 0.02, 0xb83a2a, sx * 1.0, y + 1.3, z, 0, 0, 0.6 * sx); } }
      for (const z of [-60, 44, 60, 76]) { const y = yk(z); b.box(0.8, 0.3, 0.5, 0x4a4f55, 0, y + KH - 0.4, z); b.cyl(0.05, 0.05, 0.8, 6, 0xb08d4a, 0, y + KH - 0.95, z); }   // Ventilzüge zum Gasventil
    }
    // Kiel-Laufgang mit Geländer und Lampen
    for (let z = -88; z < 92; z += 4) {
      if (z >= -44 && z < 32) continue;
      b.slab(z, yk(z), z + 4, yk(z + 4), -0.7, 0.7, CAT);
      for (const sx of [-1, 1]) { b.beam([sx * 0.82, yk(z) + 1.0, z], [sx * 0.82, yk(z + 4) + 1.0, z + 4], 0.05, METAL); b.beam([sx * 0.82, yk(z) + 0.05, z], [sx * 0.82, yk(z + 4) + 0.05, z + 4], 0.1, METAL); b.beam([sx * 0.82, yk(z), z], [sx * 0.82, yk(z) + 1.0, z], 0.04, METAL); }
      if ((z / 4) % 2 === 0) b.box(0.18, 0.12, 0.32, LAMP, 0, yk(z) + 2.6, z + 2, 0, 0, 0, { basic: true });
    }
    for (let z = 32; z < 92; z += 8) b.beam([0, yk(z) - 0.1, z], [0, yk(z) + 2.4, z], 0.06, METAL);
    b.run(-0.7, 0.7, -88, 92, yk, () => 3.0, 4);
    // Führergondel
    const G0 = -73.8, G1 = -60, GF = -23.4, GC = -19.95, WB = -22.35, WT = -20.55, GW = 2.05;
    b.box(2 * GW, 0.1, G1 - G0, WOOD, 0, GF - 0.05, (G0 + G1) / 2);
    b.box(2 * GW, 0.08, -61.3 - G0, 0x3a3f44, 0, GC + 0.04, (G0 - 61.3) / 2); b.box(0.6 + GW, 0.08, 1.3, 0x3a3f44, (-GW + 0.6) / 2, GC + 0.04, -60.65); b.box(GW - 1.6, 0.08, 1.3, 0x3a3f44, (GW + 1.6) / 2, GC + 0.04, -60.65);
    for (const sx of [-1, 1]) {
      b.box(0.08, WB - GF, G1 - G0, CAR, sx * GW, (WB + GF) / 2, (G0 + G1) / 2); b.box(0.08, GC - WT, G1 - G0, CAR, sx * GW, (GC + WT) / 2, (G0 + G1) / 2);
      for (let z = G0; z <= G1 + 0.01; z += 1.38) b.box(0.1, WT - WB, 0.08, CAR, sx * GW, (WT + WB) / 2, z);
    }
    b.box(2 * GW, WB - GF, 0.08, CAR, 0, (WB + GF) / 2, G0); b.box(2 * GW, GC - WT, 0.08, CAR, 0, (GC + WT) / 2, G0);
    for (const sx of [-1, 1]) b.gquad([sx * GW, WB, G0], [sx * GW, WB, G1], [sx * GW, WT, G0], [sx * GW, WT, G1]);
    b.gquad([-GW, WB, G0], [GW, WB, G0], [-GW, WT, G0], [GW, WT, G0]);
    for (let x = -GW; x <= GW + 0.01; x += 0.82) b.box(0.08, WT - WB, 0.1, CAR, x, (WT + WB) / 2, G0);
    b.box(2 * GW, GC - GF, 0.08, CAR, 0, (GC + GF) / 2, G1);
    b.box(2 * GW, 0.25, 0.25, WOOD, 0, WB - 0.12, G0 + 0.15);
    // Steuerrad, Kompass, Höhenruderrad, Maschinentelegrafen, Kartentisch, Funk
    b.geo(new THREE.TorusGeometry(0.42, 0.035, 4, 18), WOOD, {}, 0, -22.4, -72.95); for (let k = 0; k < 4; k++) b.box(0.03, 0.84, 0.03, WOOD, 0, -22.4, -72.95, 0, 0, k * PI / 4);
    b.box(0.22, 0.95, 0.22, BRASS, 0, GF + 0.47, -73.15); b.cyl(0.16, 0.2, 0.9, 10, BRASS, 0.55, GF + 0.45, -72.6); b.cyl(0.18, 0.18, 0.05, 10, 0xe8e0c8, 0.55, GF + 0.92, -72.6, 0, 0, 0, { basic: true });
    b.geo(new THREE.TorusGeometry(0.38, 0.03, 4, 16), WOOD, {}, -1.7, -22.2, -71.0, 0, PI / 2, 0); b.box(0.3, 1.0, 0.3, BRASS, -1.85, GF + 0.5, -71.0);
    for (let k = 0; k < 4; k++) { b.box(0.22, 1.0, 0.22, BRASS, 1.75, GF + 0.5, -71.9 + k * 0.5); b.cyl(0.16, 0.16, 0.06, 10, k % 2 ? 0xe8e0c8 : 0xb83a2a, 1.75, GF + 1.03, -71.9 + k * 0.5, 0, 0, 0, { basic: true }); }
    b.box(1.1, 0.05, 1.6, WOOD, -1.35, GF + 0.95, -66); b.box(1.0, 0.04, 1.4, 0xd8cfb0, -1.35, GF + 0.98, -66); for (const dz of [-0.7, 0.7]) b.box(0.08, 0.95, 0.08, WOOD, -1.35, GF + 0.47, -66 + dz);
    b.box(0.6, 0.05, 1.4, WOOD, 1.65, GF + 0.8, -63.5); b.box(0.5, 0.6, 1.2, 0x3a4030, 1.7, GF + 1.15, -63.5); for (let k = 0; k < 4; k++) b.cyl(0.022, 0.022, 0.02, 8, k % 2 ? 0x6fd38a : 0xf0c060, 1.44, GF + 1.2, -63.9 + k * 0.25, 0, 0, PI / 2, { basic: true });
    b.seat(0.8, GF, -63.5, -PI / 2, 0x5a4636, 'Sit at the radio', { h: 0.45, noHead: true });
    b.seat(-1.35, GF, -64.9, PI, 0x5a4636, 'Sit at the chart table', { h: 0.45, noHead: true });
    for (let z = -72; z < -61; z += 2.6) b.box(0.25, 0.06, 0.25, LAMP, 0, GC - 0.06, z, 0, 0, 0, { basic: true });
    const pilot = b.spot({ type: 'pilot', x: 0, y: GF, z: -72.3, eye: [0, GF + 1.72, -72.1], yaw: 0, label: 'Take the helm', show: ['env'] });
    b.spot({ type: 'seat', x: -1.4, y: GF, z: -71.0, eye: [-1.0, GF + 1.7, -71.0], yaw: PI / 2, label: 'Take the elevator wheel', show: ['env'] });
    b.zone(-1.85, 1.85, -73.5, -60.25, GF, GF, 3.3, { show: ['env'] });
    // Leiter Gondel → Kiel, Schacht
    { const L0 = [1.1, GF, -61.2], L1 = [1.1, yk(-59.6), -59.6];
      for (const dx of [-0.32, 0.32]) b.beam([L0[0] + dx, L0[1], L0[2]], [L1[0] + dx, L1[1] + 1.0, L1[2]], 0.06, METAL);
      for (let y = GF + 0.3; y < L1[1]; y += 0.35) { const t = (y - GF) / (L1[1] - GF); b.box(0.64, 0.04, 0.04, METAL, 1.1, y, L0[2] + (L1[2] - L0[2]) * t); }
      for (const [w, d, x, z] of [[0.04, 1.9, 0.55, -60.35], [0.04, 1.9, 1.65, -60.35], [1.1, 0.04, 1.1, -61.3], [1.1, 0.04, 1.1, -59.4]]) b.box(w, 1.4, d, CAR, x, -19.3, z);
      b.zone(0.7, 1.5, -61.2, -59.6, GF, L1[1], 2.2); }
    // Passagierdeck: Boden, Decke, Schotten, Kabinenblock, Salon, Speisesaal
    const D0 = -42, D1 = -4, DC = -13.5;
    b.box(18.1, 0.1, D1 - D0, WOOD, 0, DK - 0.05, (D0 + D1) / 2); b.box(27, 0.1, D1 - D0, CREAM, 0, DC + 0.05, (D0 + D1) / 2);
    for (const z of [D0, D1]) for (let y = DK; y < DC - 0.01; y += 0.5) { const yy = y + 0.25, hwz = Math.sqrt(Math.max(0, (rAt(z) * IR) ** 2 - yy * yy)); if (yy < -15.4) { b.box(hwz - 0.75, 0.5, 0.08, CREAM, -(hwz + 0.75) / 2, yy, z); b.box(hwz - 0.75, 0.5, 0.08, CREAM, (hwz + 0.75) / 2, yy, z); } else b.box(2 * hwz, 0.5, 0.08, CREAM, 0, yy, z); }
    const CABW = 16 / 6, DOOR = 0.85, SIGNS = [];
    const sign = (text, x, y, z, ry, w) => SIGNS.push([text, x, y, z, ry, w || 1.2]);
    for (const sx of [-1, 1]) {
      const HT = DC - DK, YM = (DK + DC) / 2;
      b.box(0.06, HT, 16, CREAM, sx * 3.6, YM, -22);   // Außenwand zur Promenade
      for (const z of [-30, -14]) b.box(2.85, HT, 0.06, CREAM, sx * 2.175, YM, z);
      for (let k = 0; k < 6; k++) {
        const c0 = -30 + k * CABW, c1 = c0 + CABW, dz = c0 + 0.75, n = (sx < 0 ? 1 : 7) + k;
        if (k) b.box(2.85, HT, 0.06, CREAM, sx * 2.175, YM, c0);
        // Innenwand zum Mittelgang mit Tür; Türblatt steht halb offen nach innen
        const a = c0, bz = dz - DOOR / 2, cz = dz + DOOR / 2;
        b.box(0.06, HT, bz - a, CREAM, sx * 0.75, YM, (a + bz) / 2); b.box(0.06, HT, c1 - cz, CREAM, sx * 0.75, YM, (cz + c1) / 2);
        b.box(0.06, HT - 2.05, DOOR, CREAM, sx * 0.75, DK + 2.05 + (HT - 2.05) / 2, dz);
        b.box(0.04, 2.0, DOOR - 0.05, 0x7a5a3a, sx * (0.78 + 0.36), DK + 1.0, cz - 0.04 + 0.0, 0, sx * -1.2, 0);
        for (const zz of [bz, cz]) b.box(0.1, 2.05, 0.07, 0x4a3324, sx * 0.75, DK + 1.02, zz);
        // Etagenbett an der hinteren Trennwand
        for (const yy of [0.42, 1.5]) { b.box(2.1, 0.1, 0.78, WOOD, sx * 2.35, DK + yy, c1 - 0.45); b.box(2.0, 0.12, 0.72, [0x5a3f36, 0x3d4a5a, 0x4f5636, 0x6a5a3a][(k + (yy > 1 ? 1 : 0)) % 4], sx * 2.35, DK + yy + 0.1, c1 - 0.45); b.box(0.45, 0.08, 0.5, 0xd8d0c0, sx * 3.15, DK + yy + 0.2, c1 - 0.45); }
        for (const xx of [1.3, 3.4]) b.box(0.06, 1.85, 0.06, WOOD, sx * xx, DK + 0.92, c1 - 0.86);
        // Waschtisch mit Spiegel, Klapptisch, Garderobenhaken, Deckenlampe
        b.box(0.45, 0.85, 0.5, PAN, sx * 3.3, DK + 0.42, c0 + 0.55); b.cyl(0.16, 0.12, 0.08, 10, 0xe8e0c8, sx * 3.3, DK + 0.88, c0 + 0.55); b.box(0.02, 0.5, 0.4, 0xc8d0d4, sx * 3.56, DK + 1.45, c0 + 0.55, 0, 0, 0, { basic: true });
        b.box(0.5, 0.04, 0.6, WOOD, sx * 3.3, DK + 0.75, c0 + 1.35); b.box(0.05, 0.7, 0.05, DARK, sx * 3.3, DK + 0.38, c0 + 1.35);
        for (const zz of [c0 + 0.3, c0 + 0.5]) b.box(0.08, 0.04, 0.04, GOLD, sx * 1.35, DK + 1.7, zz);
        b.box(0.28, 0.03, 0.28, LAMP, sx * 2.2, DC - 0.03, c0 + 1.0, 0, 0, 0, { basic: true });
        b.zone(sx > 0 ? 0.85 : -3.5, sx > 0 ? 3.5 : -0.85, c0 + 0.1, c1 - 0.9, DK, DK, 3.4);
        b.zone(sx > 0 ? 0.6 : -0.95, sx > 0 ? 0.95 : -0.6, bz + 0.05, cz - 0.05, DK, DK, 2.0);
        b.spot({ type: 'seat', x: sx * 2.2, y: DK, z: c1 - 0.95, eye: [sx * 1.35, DK + 1.0, c1 - 0.45], yaw: -sx * PI / 2, label: 'Lie down in the berth' });
        sign('CABIN ' + n, sx * 0.71, DK + 2.3, dz, sx * -PI / 2, 0.8);
        b.box(0.05, 0.06, 0.06, GOLD, sx * 0.71, DK + 1.0, cz - 0.1);
      }
    }
    for (let z = D0 + 2; z < D1; z += 3) for (const x of [-6.5, -2, 2, 6.5]) b.box(0.4, 0.04, 0.4, LAMP, x, DC - 0.02, z, 0, 0, 0, { basic: true });
    for (const [x, z] of [[-4.6, -38.5], [4.6, -38.5], [-4.6, -33.6], [4.6, -33.6]]) {
      b.cyl(0.55, 0.55, 0.05, 14, WOOD, x, DK + 0.72, z); b.cyl(0.06, 0.25, 0.7, 8, DARK, x, DK + 0.35, z);
      for (const [dx, yaw] of [[-1.05, -PI / 2], [1.05, PI / 2]]) b.seat(x + dx, DK, z, yaw, RED, 'Sit down', { h: 0.4, noHead: true });
    }
    b.box(1.55, 1.0, 1.6, 0x2b1d14, 2.4, DK + 0.5, -40.2); b.box(1.5, 0.06, 0.4, 0xe8e0c8, 2.4, DK + 0.95, -39.5, 0, 0, 0, { basic: true });
    b.seat(2.4, DK, -38.85, 0, 0x2b1d14, 'Sit at the piano', { h: 0.45, noHead: true, noArm: true });
    for (const sx of [-1, 1]) { b.box(1.0, 0.05, 5.6, 0xe8e0c8, sx * 4.6, DK + 0.75, -9.0); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) b.seat(sx * 4.6 + s * 0.85, DK, -11.1 + k * 1.4, s * PI / 2, RED, k % 2 ? null : 'Sit at the table', { h: 0.42 }); }
    b.zone(-8.5, -3.7, -41.6, -4.4, DK, DK, 4.0); b.zone(3.7, 8.5, -41.6, -4.4, DK, DK, 4.0);
    b.zone(-8.5, 8.5, -41.6, -30.3, DK, DK, 4.0); b.zone(-8.5, 8.5, -13.7, -4.4, DK, DK, 4.0);
    // Gänge zu den Seitenständen
    for (const sx of [-1, 1]) {
      b.box(2.9, 0.1, 1.8, WOOD, sx * 10.35, DK - 0.05, -22); b.box(6.9, 0.1, 5.6, 0x4a4f55, sx * 15.2, -17.22, -22, 0, 0, 0, { tex: 'floor' });
      b.zone(sx > 0 ? 8.4 : -11.8, sx > 0 ? 11.8 : -8.4, -22.8, -21.2, DK, DK, 3.0);
      b.zone(sx > 0 ? 11.8 : -18.3, sx > 0 ? 18.3 : -11.8, -24.5, -19.5, -17.17, -17.17, 3.6);
      // Seitenstand innen: Verkleidung, Polster, Munition, Ersatzläufe, Sprachrohr zur Führergondel, Feuerlöscher, Bank
      { const yF = -17.17, X1 = 19.4, GC2 = 0x5d6368;
        // Querschotten in Gondelform (Superellipse) und Innenverkleidung mit ausgespartem Fensterband
        const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / 3), TH0 = -PI + 14 * PI / 16, TH1 = -PI + 19 * PI / 16;
        const shp = new THREE.Shape(); for (let j = 0; j <= 40; j++) { const th = j / 40 * 2 * PI, px = 4.0 * sp(Math.cos(th)), py = 2.62 * sp(Math.sin(th)); j ? shp.lineTo(px, py) : shp.moveTo(px, py); }
        for (const zz of [-24.86, -19.14]) b.geo(new THREE.ShapeGeometry(shp), GC2, {}, sx * 15.5, -15.0, zz);
        { const v = [], NS = 32, P = (z, j) => { const th = -PI + j * 2 * PI / NS; return [sx * 15.5 + sx * 3.98 * sp(Math.cos(th)), -15.0 + 2.6 * sp(Math.sin(th)), z]; };
          for (const [z0, z1] of [[-24.86, -19.14]]) for (let j = 0; j < NS; j++) { const t0 = -PI + j * 2 * PI / NS, t1 = t0 + 2 * PI / NS; if (t0 >= TH0 - 1e-6 && t1 <= TH1 + 1e-6) continue; const a = P(z0, j), bb = P(z0, j + 1), c = P(z1, j + 1), d = P(z1, j); v.push(...a, ...bb, ...c, ...a, ...c, ...d); }
          const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.geo(geo, GC2, {}); }
        for (const zz of [-23.6, -22.6, -21.4, -20.4]) for (const th of [-PI + 9 * PI / 16, -PI + 11 * PI / 16, -PI + 21 * PI / 16, -PI + 23 * PI / 16]) b.box(0.1, 0.1, 0.1, 0x3a3f44, sx * 15.5 + sx * 3.9 * sp(Math.cos(th)), -15.0 + 2.55 * sp(Math.sin(th)), zz);
        for (const zz of [-23.6, -20.4]) b.box(0.08, 0.08, 0.08, 0x3a3f44, sx * 15.5, -12.45, zz);
        for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) b.box(0.5, 0.36, 0.34, 0x4a5236, sx * (12.6 + k * 0.55), yF + 0.18 + q * 0.37, -24.55);
        for (let k = 0; k < 3; k++) b.box(0.5, 0.06, 0.06, 0xb08d4a, sx * (12.6 + k * 0.55), yF + 0.76, -24.4);
        for (let k = 0; k < 3; k++) { b.cylX(0.04, 1.2, 6, 0x23272b, sx * 15.0, yF + 1.4 + k * 0.18, -24.72); } b.box(1.5, 0.05, 0.12, WOOD, sx * 15.0, yF + 1.28, -24.72);
        b.cyl(0.05, 0.05, 1.3, 6, 0xb08d4a, sx * 13.6, yF + 2.35, -19.3); b.cyl(0.16, 0.05, 0.22, 8, 0xb08d4a, sx * 13.6, yF + 1.62, -19.3); b.box(0.2, 0.1, 0.02, 0xd8cfb0, sx * 13.6, yF + 1.95, -19.2, 0, 0, 0, { basic: true });
        b.cyl(0.11, 0.11, 0.55, 8, 0xb83a2a, sx * 12.4, yF + 0.6, -19.4); b.box(0.06, 0.06, 0.12, 0x23272b, sx * 12.4, yF + 0.93, -19.45);
        b.box(0.45, 0.45, 2.2, WOOD, sx * 12.15, yF + 0.22, -22.1); b.box(0.4, 0.06, 2.1, 0x6b2a20, sx * 12.15, yF + 0.47, -22.1);
        b.seat(sx * 12.35, yF, -21.4, -sx * PI / 2, 0x6b2a20, 'Rest on the gunners\' bench', { h: 0.45, noHead: true, noArm: true });
        b.box(0.25, 0.04, 0.25, LAMP, sx * 15.0, -12.7, -22, 0, 0, 0, { basic: true }); b.box(0.2, 0.25, 0.2, 0x23272b, sx * 15.0, -12.55, -22);
        signMesh(b, 'CEASE FIRE WHEN THE BELL RINGS', sx * 15.0, yF + 2.6, sx < 0 ? -19.2 : -24.8, sx < 0 ? PI : 0, 1.5, 'warn'); }
      b.spot({ type: 'gun', wpn: 'mg', mesh: b.gun('para'), x: sx * 17.6, y: -17.17, z: -22, eye: [sx * 17.7, -15.45, -22], yaw: -sx * PI / 2, yawR: 1.0, p0: -0.75, p1: 0.55, show: ['env'], label: 'Man the ' + (sx < 0 ? 'left' : 'right') + ' gun station' });
    }
    // Mannschaftsräume im Kiel
    const C0 = 12, C1 = 30, CH = 2.6;
    b.slab(C0, yk(C0), C1, yk(C1), -4.75, 4.75, CAT); b.slab(C0, yk(C0) + CH, C1, yk(C1) + CH, -4.75, 4.75, 0x8e8a7e);
    for (const z of [C0, C1]) { const y = yk(z); b.box(4.0, CH, 0.06, 0x8e8a7e, -2.75, y + CH / 2, z); b.box(4.0, CH, 0.06, 0x8e8a7e, 2.75, y + CH / 2, z); b.box(1.5, CH - 2.1, 0.06, 0x8e8a7e, 0, y + 2.1 + (CH - 2.1) / 2, z); }
    const BL = [0x5a3f36, 0x3d4a5a, 0x4f5636, 0x6a5a3a];
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
      const c0 = C0 + k * 3.5, c1 = c0 + 3.5, y0 = yk(c0), y = (yk(c0) + yk(c1)) / 2;
      if (k) b.box(3.9, CH, 0.06, 0x8e8a7e, sx * 2.75, y0 + CH / 2, c0);
      b.box(0.06, CH, 1.3, 0x8e8a7e, sx * 0.75, y + CH / 2, c0 + 0.65); b.box(0.06, CH, 1.3, 0x8e8a7e, sx * 0.75, y + CH / 2, c1 - 0.65); b.box(0.06, CH - 2.05, 0.9, 0x8e8a7e, sx * 0.75, y + 2.05 + (CH - 2.05) / 2, c0 + 1.75);
      for (const yy of [0.35, 1.45]) { b.box(0.9, 0.12, 2.0, WOOD, sx * 4.15, y + yy, c0 + 1.75); b.box(0.86, 0.12, 1.96, BL[(k + (sx > 0 ? 1 : 0) + (yy > 1 ? 2 : 0)) % 4], sx * 4.15, y + yy + 0.1, c0 + 1.75); b.box(0.5, 0.08, 0.3, 0xd8d0c0, sx * 4.15, y + yy + 0.2, c0 + 0.95); }
      for (const dz of [0.72, 2.78]) b.box(0.06, 1.9, 0.06, WOOD, sx * 3.68, y + 0.95, c0 + dz);
      b.box(0.55, 1.9, 0.5, 0x5d6368, sx * 1.2, y + 0.95, c0 + 0.35); b.box(0.6, 0.05, 0.7, WOOD, sx * 2.3, y + 0.75, c1 - 0.45); b.box(0.12, 0.12, 0.12, LAMP, sx * 2.3, y + 0.9, c1 - 0.3, 0, 0, 0, { basic: true });
      b.box(0.3, 0.03, 0.3, LAMP, sx * 2.5, y + CH - 0.03, c0 + 1.75, 0, 0, 0, { basic: true });
      b.zone(sx > 0 ? 1.0 : -3.6, sx > 0 ? 3.6 : -1.0, c0 + 0.25, c1 - 0.25, yk(c0 + 0.25), yk(c1 - 0.25), CH - 0.05);
      b.zone(sx > 0 ? 0.6 : -1.05, sx > 0 ? 1.05 : -0.6, c0 + 1.35, c0 + 2.15, yk(c0 + 1.35), yk(c0 + 2.15), 2.0);
      b.spot({ type: 'seat', x: sx * 3.6, y: y, z: c0 + 1.75, eye: [sx * 4.2, y + 0.85, c0 + 0.95], yaw: PI, label: 'Lie down in the bunk' });
    }
    b.box(0.3, 0.02, 0.3, LAMP, 0, yk(20) + CH - 0.03, 20, 0, 0, 0, { basic: true });
    { const z0 = 26, y = yk(28); for (const sx of [-1, 1]) { b.box(1.2, 0.05, 2.6, WOOD, sx * 2.6, y + 0.75, 28); for (const s of [-1, 1]) b.box(0.35, 0.45, 2.6, WOOD, sx * 2.6 + s * 0.85, y + 0.22, 28); b.spot({ type: 'seat', x: sx * 2.6 - 0.85, y, z: 28, eye: [sx * 2.6 - 0.85, y + 1.1, 28], yaw: -PI / 2, label: 'Sit in the mess' }); }
      b.box(0.5, 0.03, 0.5, LAMP, 0, y + CH - 0.03, 28, 0, 0, 0, { basic: true }); b.zone(-4.3, 4.3, z0 + 0.25, C1 - 0.25, yk(z0 + 0.25), yk(C1 - 0.25), CH - 0.05); }
    // Heckstand: Tunnel durch das Heck
    b.slab(92, yk(92), 99.9, -1.6, -0.8, 0.8, CAT);
    for (const sx of [-1, 1]) b.box(0.06, 3.6, 7.9, METAL, sx * 0.85, -1.2, 95.95); b.box(1.76, 0.06, 7.9, METAL, 0, 0.62, 95.95);
    b.box(3.8, 0.1, 5.8, 0x4a4f55, 0, -1.65, 102.4, 0, 0, 0, { tex: 'floor' });
    for (const sx of [-1, 1]) { b.box(0.04, 1.1, 5.8, 0x5d6368, sx * 1.9, -1.05, 102.4); b.box(0.5, 0.36, 0.34, 0x4a5236, sx * 1.45, -1.42, 100.6); b.box(0.5, 0.36, 0.34, 0x4a5236, sx * 1.45, -1.05, 100.6); }
    b.box(3.8, 1.1, 0.04, 0x5d6368, 0, -1.05, 105.3); b.cyl(0.05, 0.05, 1.4, 6, 0xb08d4a, -1.75, -0.4, 100.1); b.cyl(0.16, 0.05, 0.22, 8, 0xb08d4a, -1.75, -1.2, 100.1);
    signMesh(b, 'TAIL STATION · CLIP ON', 0, 0.25, 99.95, PI, 1.0, 'warn');
    b.zone(-0.75, 0.75, 92, 99.9, yk(92), -1.6, 2.1); b.zone(-1.8, 1.8, 99.9, 105.0, -1.6, -1.6, 4.0);
    b.spot({ type: 'gun', wpn: 'mg', mesh: b.gun('para'), x: 0, y: -1.6, z: 104.0, eye: [0, 0.05, 104.1], yaw: PI, yawR: 1.15, p0: -0.7, p1: 0.65, show: ['env'], label: 'Man the tail gun' });
    // Rückenstand: Leiter durch die Gaszellen hinauf
    { const LZ0 = -32.6, LZ1 = -31.0, TY = 22.25;
      for (const dx of [-0.32, 0.32]) b.beam([1.1 + dx, yk(LZ0), LZ0], [1.1 + dx, TY + 1.0, LZ1], 0.06, METAL);
      for (let y = yk(LZ0) + 0.3; y < TY; y += 0.4) { const t = (y - yk(LZ0)) / (TY - yk(LZ0)); b.box(0.64, 0.04, 0.04, METAL, 1.1, y, LZ0 + (LZ1 - LZ0) * t); }
      b.zone(0.7, 1.5, LZ0, LZ1, yk(LZ0), TY, 2.2);
      b.zone(-2.1, 2.1, -32.1, -27.9, TY, TY, 6, { show: ['env'] });
      b.spot({ type: 'gun', wpn: 'mg', mesh: b.gun('para'), x: 0, y: TY, z: -29.4, eye: [0, TY + 1.62, -29.5], yaw: 0, yawR: PI, p0: -0.35, p1: 1.3, show: ['env'], label: 'Man the dorsal gun' }); }
    // --- Ausstattung: Passagierdeck ---
    b.box(1.2, 0.02, D1 - D0 - 0.6, RUG, 0, DK + 0.01, (D0 + D1) / 2);   // Läufer im Mittelgang
    for (const [x0, x1, z0, z1] of [[-6.6, 6.6, -40.8, -31.2], [-6.6, 6.6, -12.9, -5.2]]) { b.box(x1 - x0, 0.02, z1 - z0, RUG, (x0 + x1) / 2, DK + 0.012, (z0 + z1) / 2); b.box(x1 - x0 - 0.5, 0.022, z1 - z0 - 0.5, 0x7a3a2c, (x0 + x1) / 2, DK + 0.014, (z0 + z1) / 2); }
    for (const sx of [-1, 1]) {
      { const x = sx * 3.635;   // Wandvertäfelung, Handlauf und Leuchten zur Promenade
        b.box(0.02, 0.95, 16, PAN, x, DK + 0.475, -22); b.box(0.035, 0.05, 16, GOLD, x, DK + 0.98, -22); b.box(0.02, 0.08, 16, PAN, x, DC - 0.6, -22);
        for (let z = -28.7; z < -14; z += 2.6) { b.box(0.07, 0.2, 0.14, GOLD, x + sx * 0.05, DK + 1.75, z); b.box(0.09, 0.14, 0.1, LAMP, x + sx * 0.1, DK + 1.9, z, 0, 0, 0, { basic: true }); }
      }
      for (let k = 0; k < 6; k++) {   // Mittelgang: Vertäfelung zwischen den Kabinentüren, Leuchte neben jeder Tür
        const c0 = -30 + k * CABW, dz = c0 + 0.75, x = sx * 0.715;
        for (const [za, zb] of [[c0, dz - DOOR / 2 - 0.05], [dz + DOOR / 2 + 0.05, c0 + CABW]]) if (zb - za > 0.05) { b.box(0.02, 0.95, zb - za, PAN, x, DK + 0.475, (za + zb) / 2); b.box(0.035, 0.05, zb - za, GOLD, x, DK + 0.98, (za + zb) / 2); }
        b.box(0.07, 0.2, 0.14, GOLD, x - sx * 0.03, DK + 1.75, dz + 1.25); b.box(0.09, 0.14, 0.1, LAMP, x - sx * 0.08, DK + 1.9, dz + 1.25, 0, 0, 0, { basic: true });
      }
      // Geländer an den Promenadenfenstern
      for (const [z0, z1] of [[-41.4, -22.9], [-21.1, -4.6]]) { b.beam([sx * 8.7, DK + 1.0, z0], [sx * 8.7, DK + 1.0, z1], 0.05, BRASS); b.beam([sx * 8.7, DK + 0.5, z0], [sx * 8.7, DK + 0.5, z1], 0.03, BRASS); for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 6) b.beam([sx * 8.7, DK, z], [sx * 8.7, DK + 1.0, z], 0.035, BRASS); }
      // Topfpalmen und Sessel
      for (const z of [-41.2, -30.8, -13.4, -4.8]) { const x = sx * 7.9; b.cyl(0.22, 0.17, 0.45, 8, 0x6a4a30, x, DK + 0.22, z); for (let k = 0; k < 5; k++) b.box(0.08, 0.04, 0.85, LEAF, x + Math.cos(k * 1.26) * 0.25, DK + 0.85 + (k % 2) * 0.12, z + Math.sin(k * 1.26) * 0.25, 0.5 * (k % 2 ? 1 : -1), k * 1.26, 0); b.cyl(0.03, 0.03, 0.5, 5, 0x4a3a28, x, DK + 0.65, z); }
      b.seat(sx * 7.6, DK, -35.6, sx < 0 ? -PI / 2 : PI / 2, RED, 'Sit in the armchair', { h: 0.42, noHead: true });
      b.seat(sx * 7.6, DK, -34.2, sx < 0 ? -PI / 2 : PI / 2, RED, null, { h: 0.42, noHead: true });
      b.cyl(0.3, 0.3, 0.04, 10, WOOD, sx * 6.7, DK + 0.55, -34.9); b.cyl(0.04, 0.04, 0.55, 6, DARK, sx * 6.7, DK + 0.27, -34.9);
    }
    for (const sx of [-1, 1]) for (const [z, f] of [[-30.02, -1], [-13.98, 1]]) {   // Stirnseiten der Kabinenblöcke
      const x = sx * 2.175; b.box(2.85, 0.95, 0.02, PAN, x, DK + 0.475, z); b.box(2.85, 0.05, 0.035, GOLD, x, DK + 0.98, z);
      b.box(1.3, 0.9, 0.03, 0x2b1d14, x, DK + 1.75, z + f * 0.01); b.box(1.15, 0.75, 0.02, sx > 0 ? 0x5a6a7a : 0x7a6a4a, x, DK + 1.75, z + f * 0.025, 0, 0, 0, { basic: true });
      for (const dx of [-1.0, 1.0]) b.box(0.09, 0.14, 0.1, LAMP, x + dx, DK + 1.85, z + f * 0.06, 0, 0, 0, { basic: true });
    }
    for (let z = D0 + 1.5; z < D1; z += 3) b.box(17.6, 0.14, 0.18, PAN, 0, DC - 0.07, z);   // Deckenbalken
    for (const x of [-6.5, -2, 2, 6.5]) for (let z = D0 + 2; z < D1; z += 3) b.cyl(0.32, 0.12, 0.14, 10, GOLD, x, DC - 0.1, z);   // Lampenschirme
    for (const sx of [-1, 1]) { b.box(1.7, 1.1, 0.06, 0x2b1d14, sx * 5.2, DK + 1.7, D0 + 0.08); b.box(1.5, 0.9, 0.03, sx > 0 ? 0x8a7a5a : 0x5a6a7a, sx * 5.2, DK + 1.7, D0 + 0.12, 0, 0, 0, { basic: true }); }   // Gemälde neben der Tür
    b.box(1.2, 1.0, 0.5, PAN, -2.6, DK + 0.5, D1 - 0.35); b.box(1.25, 0.05, 0.55, 0xe8e0c8, -2.6, DK + 1.02, D1 - 0.35); for (let k = 0; k < 5; k++) b.cyl(0.04, 0.04, 0.24, 6, k % 2 ? 0x6a8a5a : 0x8a5a3a, -3.0 + k * 0.2, DK + 1.17, D1 - 0.4);   // Bar
    // --- Kiel: Treibstoff- und Ballasttanks, Frachtnetze, Lampenschirme ---
    for (const z of [-84, -76, -52, 36, 44, 52, 60, 68]) for (const sx of [-1, 1]) {
      const y = yk(z) + 1.0, fuel = z < 0;
      b.cylZ(0.55, 3.2, 12, fuel ? 0x6a6a5a : 0x5a6a70, sx * 1.75, y, z); for (const dz of [-1.2, 1.2]) b.cylZ(0.58, 0.08, 12, METAL, sx * 1.75, y, z + dz);
      b.box(0.1, 0.5, 0.1, METAL, sx * 1.75, y - 0.7, z - 1.2); b.box(0.1, 0.5, 0.1, METAL, sx * 1.75, y - 0.7, z + 1.2);
      b.box(0.02, 0.06, 0.6, fuel ? 0xb83a2a : 0xe8e0c8, sx * (1.75 - 0.56), y + 0.1, z, 0, 0, 0, { basic: true });
    }
    for (const z of [-68, -60, 72, 80]) { const y = yk(z); for (const sx of [-1, 1]) { b.box(0.9, 0.7, 0.9, WOOD, sx * 1.55, y + 0.35, z); b.box(0.7, 0.5, 0.7, 0x8a7a5a, sx * 1.5, y + 0.95, z + 0.1, 0, 0.4, 0); b.sph(0.35, 0x8a8070, sx * 1.55, y + 0.3, z + 1.0, 1, 0.7, 1.2); } }
    for (let z = -88; z < 92; z += 8) { if (z >= -44 && z < 32) continue; b.cyl(0.08, 0.3, 0.18, 8, DARK, 0, yk(z + 2) + 2.75, z + 2); b.beam([0, yk(z + 2) + 2.84, z + 2], [0, yk(z + 2) + 3.6, z + 2], 0.02, METAL); }
    // --- Messe der Mannschaft ---
    { const y = yk(28); b.box(0.6, 0.9, 0.6, DARK, -3.8, y + 0.45, 29.4); b.cyl(0.12, 0.12, 0.22, 8, 0xb0b4b6, -3.8, y + 1.0, 29.4); b.box(1.2, 0.8, 0.03, 0x6b5a44, 0, y + 1.55, 29.94); for (let k = 0; k < 5; k++) b.box(0.18, 0.24, 0.01, 0xe8e0c8, -0.45 + k * 0.22, y + 1.55 + (k % 2) * 0.1, 29.92, 0, 0, (k - 2) * 0.08, { basic: true });
      for (const sx of [-1, 1]) b.beam([sx * 3.9, y + CH - 0.2, 26.2], [sx * 3.9, y + CH - 0.25, 29.8], 0.06, 0x8a6a4a); }
    // --- Mittschiffs zwischen Passagierdeck und Mannschaft: Kombüse, Vorräte, Waschraum, Kapitänskajüte ---
    { const M0 = -4, M1 = 10.6, CHM = 2.6, WALLC = 0x8e8a7e, y0 = yk(M0), y1 = yk(12);
      b.slab(-44, yk(-44), -42, yk(-42), -0.7, 0.7, CAT); b.slab(30, yk(30), 32, yk(32), -0.7, 0.7, CAT);
      b.slab(M0, y0, 12, y1, -4.75, 4.75, CAT); b.slab(M0, y0 + CHM, M1, yk(M1) + CHM, -4.75, 4.75, WALLC);
      const ym = (z) => yk(z), rooms = [   // [Seite, z0, z1, Tür-z, Name]
        [-1, M0 + 0.6, 3.4, 2.6, 'GALLEY'], [-1, 3.4, M1, 4.3, 'STORES'], [1, M0 + 0.6, 2.6, -2.4, 'WASHROOM'], [1, 2.6, M1, 3.5, 'CAPTAIN']];
      for (const [sx, z0, z1, dz, name] of rooms) {
        const yA = ym(z0), yB = ym(z1), yc = (yA + yB) / 2;
        b.box(0.06, CHM, z1 - z0, WALLC, sx * 4.75, yc + CHM / 2, (z0 + z1) / 2);
        for (const z of [z0, z1]) b.box(4.0, CHM, 0.06, WALLC, sx * 2.75, ym(z) + CHM / 2, z);
        const bz = dz - 0.45, cz = dz + 0.45;
        b.box(0.06, CHM, bz - z0, WALLC, sx * 0.75, yc + CHM / 2, (z0 + bz) / 2); b.box(0.06, CHM, z1 - cz, WALLC, sx * 0.75, yc + CHM / 2, (cz + z1) / 2); b.box(0.06, CHM - 2.05, 0.9, WALLC, sx * 0.75, ym(dz) + 2.05 + (CHM - 2.05) / 2, dz);
        b.box(0.3, 0.03, 0.3, LAMP, sx * 2.7, ym((z0 + z1) / 2) + CHM - 0.03, (z0 + z1) / 2, 0, 0, 0, { basic: true });
        b.zone(sx > 0 ? 0.85 : -4.65, sx > 0 ? 4.65 : -0.85, z0 + 0.12, z1 - 0.12, ym(z0 + 0.12), ym(z1 - 0.12), CHM - 0.05);
        b.zone(sx > 0 ? 0.6 : -0.95, sx > 0 ? 0.95 : -0.6, bz + 0.05, cz - 0.05, ym(bz), ym(cz), 2.0);
        sign(name, sx * 0.71, ym(dz) + 2.3, dz, sx * -PI / 2, 1.0);
      }
      const y = ym(0);
      // Kombüse: Herd, Spülstein, Arbeitstisch, Töpfe, Durchreiche zum Speisesaal
      b.box(0.65, 0.9, 2.2, DARK, -4.35, y + 0.45, -1.4); for (let k = 0; k < 4; k++) b.cyl(0.14, 0.14, 0.03, 10, 0x3a3a3a, -4.35 + (k % 2) * 0.28 - 0.14, y + 0.92, -2.0 + Math.floor(k / 2) * 0.5 + (k > 1 ? 0.3 : 0));
      b.box(0.05, 0.9, 0.5, 0x8a3a2a, -4.0, y + 0.45, -0.1, 0, 0, 0, { em: 0.9 });   // Glut im Ofenfenster
      b.box(0.65, 0.9, 1.6, 0xb8b4aa, -4.35, y + 0.45, 1.3); b.box(0.5, 0.2, 0.7, 0x8a9298, -4.35, y + 0.85, 1.3);
      for (const yy of [1.5, 2.0]) b.box(0.35, 0.04, 3.8, WOOD, -4.55, y + yy, 0);
      for (let k = 0; k < 7; k++) b.cyl(0.1 + (k % 3) * 0.03, 0.1, 0.18, 8, k % 2 ? 0x8a9298 : 0xb08d4a, -4.55, y + 1.62 + (k % 2) * 0.5, -1.6 + k * 0.5);
      b.box(1.2, 0.06, 2.0, WOOD, -2.6, y + 0.85, 0.4); for (const [dx, dz] of [[-0.5, -0.9], [0.5, -0.9], [-0.5, 0.9], [0.5, 0.9]]) b.box(0.06, 0.85, 0.06, WOOD, -2.6 + dx, y + 0.42, 0.4 + dz);
      b.box(1.0, 0.6, 0.06, 0x4a3324, -2.6, y + 1.3, M0 + 0.63); b.box(0.9, 0.5, 0.02, 0x2a2218, -2.6, y + 1.3, M0 + 0.67, 0, 0, 0, { basic: true });   // Durchreiche
      // Vorräte: Regale mit Kisten, Säcke, Wasserfässer
      for (let k = 0; k < 3; k++) { const z = 4.4 + k * 2.0; for (const yy of [0.05, 0.9, 1.75]) { b.box(0.9, 0.05, 1.6, WOOD, -4.2, y + yy, z + 0.5); b.box(0.7, 0.6, 0.6, k % 2 ? 0x8a7a5a : 0x6b5a44, -4.25, y + yy + 0.33, z + 0.2); b.box(0.6, 0.45, 0.55, 0x7a6a4a, -4.2, y + yy + 0.26, z + 0.85); } }
      for (let k = 0; k < 3; k++) b.cyl(0.38, 0.38, 1.0, 10, 0x5a4a38, -1.8, y + 0.5, 5.2 + k * 1.6); for (let k = 0; k < 4; k++) b.sph(0.32, 0x8a8070, -2.8, y + 0.25, 8.6 + (k % 2) * 0.6, 1, 0.7, 1.3);
      // Waschraum: Becken mit Spiegeln, zwei Kabinen
      for (let k = 0; k < 3; k++) { const z = -2.8 + k * 0.9 + 0.6; b.box(0.5, 0.8, 0.6, 0xd8d4cb, 4.4, y + 0.4, z); b.cyl(0.2, 0.15, 0.1, 10, 0xe8e8e0, 4.4, y + 0.85, z); b.box(0.02, 0.5, 0.5, 0xc8d0d4, 4.72, y + 1.45, z, 0, 0, 0, { basic: true }); }
      for (const z of [0.6, 1.6]) b.box(1.6, 2.0, 0.05, 0xb8b4aa, 3.9, y + 1.0, z); b.box(0.05, 2.0, 0.7, 0xb8b4aa, 3.1, y + 1.0, 1.1, 0, 0.6, 0);
      b.box(0.45, 0.45, 0.6, 0xe8e8e0, 4.4, y + 0.22, 1.1); b.box(1.2, 0.02, 2.8, 0x6a7a80, 2.4, y + 0.01, -1.6);
      // Kapitänskajüte: Koje, Schreibtisch mit Logbuch, Karte, Schrank, Teppich
      b.box(1.0, 0.45, 2.1, WOOD, 4.15, y + 0.22, 8.9); b.box(0.92, 0.15, 2.0, 0x3d4a5a, 4.15, y + 0.5, 8.9); b.box(0.6, 0.1, 0.35, 0xd8d0c0, 4.15, y + 0.62, 9.7);
      b.box(0.7, 0.05, 1.5, WOOD, 4.25, y + 0.78, 4.6); b.box(0.6, 0.75, 0.5, WOOD, 4.25, y + 0.38, 4.1); b.box(0.35, 0.04, 0.5, 0x6b2a20, 4.2, y + 0.82, 4.8); b.box(0.12, 0.25, 0.12, BRASS, 4.4, y + 0.93, 5.1); b.box(0.16, 0.08, 0.16, LAMP, 4.4, y + 1.08, 5.1, 0, 0, 0, { basic: true });
      b.seat(3.5, y, 4.6, -PI / 2, 0x5a4636, "Sit at the captain's desk", { h: 0.45, noHead: true });
      b.box(0.03, 1.0, 1.6, 0xd8cfb0, 4.71, y + 1.6, 4.6, 0, 0, 0, { basic: true }); b.box(0.04, 1.1, 1.7, 0x4a3324, 4.73, y + 1.6, 4.6);
      b.box(0.6, 2.0, 1.0, PAN, 1.2, y + 1.0, 9.9); b.box(2.2, 0.02, 2.6, RUG, 3.2, y + 0.012, 6.5);
      b.spot({ type: 'seat', x: 3.6, y, z: 8.9, eye: [4.15, y + 0.85, 9.6], yaw: PI, label: "Lie down in the captain's bunk" });
    }
    // --- Laufgänge und Motorgondeln: zwei je Seite, vorn per Leiter, hinten ebenerdig ---
    const CARS = [];
    { const CR = 1.85, GW = 0x9a9e9f, GFL = 0x5a5f65;
      const carShell = (xc, yc, z0, z1, hole) => {   // Zylinder von innen, Enden geschlossen, Fenster vorn
        const v = [], NA = 16, zs = brk(z0, z1, 0.8, []), P = (z, a) => [xc + CR * Math.cos(a), yc + CR * Math.sin(a), z];
        for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < NA; j++) {
          const a0 = A0 + (A1 - A0) * j / NA, a1 = A0 + (A1 - A0) * (j + 1) / NA, m = P((zs[i] + zs[i + 1]) / 2, (a0 + a1) / 2);
          if (hole(m[0], m[1], m[2])) continue;
          const a = P(zs[i], a0), bq = P(zs[i], a1), c = P(zs[i + 1], a0), d = P(zs[i + 1], a1); v.push(...a, ...c, ...bq, ...bq, ...c, ...d);
        }
        b.raw(v, GW);
        b.geo(new THREE.RingGeometry(0.75, CR, 16), GW, {}, xc, yc, z0); b.geo(new THREE.CircleGeometry(CR, 16), GW, {}, xc, yc, z1);
        b.geo(new THREE.CircleGeometry(0.75, 12), 0x24303a, { op: 0.35 }, xc, yc, z0 - 0.01);
        b.geo(new THREE.TorusGeometry(0.75, 0.05, 4, 16), METAL, {}, xc, yc, z0 + 0.02);
      };
      const engine = (xe, yf, z0, z1, h) => {   // Motorblock mit Zylinderreihe, Auspuff, Schwungrad
        b.box(1.0, h, z1 - z0, 0x3a3f44, xe, yf + h / 2, (z0 + z1) / 2);
        for (let z = z0 + 0.35; z < z1 - 0.2; z += 0.55) { b.cyl(0.14, 0.14, 0.35, 8, 0x5d646b, xe, yf + h + 0.17, z); b.box(0.06, 0.06, 0.2, BRASS, xe - 0.2, yf + h + 0.1, z); }
        b.cylZ(0.08, z1 - z0 + 0.6, 8, 0x5a4a3a, xe + 0.35, yf + h + 0.1, (z0 + z1) / 2 + 0.3);
        b.geo(new THREE.TorusGeometry(0.4, 0.07, 4, 14), 0x5d646b, {}, xe, yf + 0.55, z1 + 0.05);
        b.box(0.6, 0.4, 0.3, 0x2b2f33, xe, yf + 0.3, z1 + 0.25);
      };
      const gang = (sx, z0, z1, yF, xEnd, name, zEnd, open) => {   // geschlossener Laufgang vom Kiel nach außen
        const x0 = 0.75, xa = sx * x0, xb = sx * xEnd, xm = (xa + xb) / 2, L = Math.abs(xb - xa), H = 2.3;
        b.box(L, 0.08, z1 - z0, GFL, xm, yF - 0.04, (z0 + z1) / 2, 0, 0, 0, { tex: 'floor' });
        b.box(L, 0.06, z1 - z0 + 0.1, GW, xm, yF + H, (z0 + z1) / 2);
        for (const z of [z0 - 0.03, z1 + 0.03]) b.box(L, H, 0.06, GW, xm, yF + H / 2, z);
        if (!open) b.box(0.06, H, z1 - z0, GW, xb + sx * 0.03, yF + H / 2, (z0 + z1) / 2);
        for (let x = x0 + 1.5; x < xEnd - 0.5; x += 3) { b.box(0.32, 0.04, 0.32, LAMP, sx * x, yF + H - 0.03, (z0 + z1) / 2, 0, 0, 0, { basic: true }); for (const z of [z0 + 0.04, z1 - 0.04]) b.beam([sx * x, yF + 0.9, z], [sx * (x + 1.5), yF + 0.9, z], 0.04, METAL); }
        for (let x = x0 + 3; x < xEnd - 1; x += 3.4) b.gquad([sx * x, yF + 1.0, z1 + 0.06], [sx * (x + 0.9), yF + 1.0, z1 + 0.06], [sx * x, yF + 1.7, z1 + 0.06], [sx * (x + 0.9), yF + 1.7, z1 + 0.06]);
        sign(name, sx * 0.71, yF + 2.25, (z0 + z1) / 2, sx * -PI / 2, 1.0);
        const xz = zEnd || xEnd; b.zone(sx > 0 ? 0.6 : -xz, sx > 0 ? xz : -0.6, z0 + 0.05, z1 - 0.05, yF, yF, H - 0.05, { noEng: true });
      };
      for (const sx of [-1, 1]) {
        // vordere Gondel (z 8): Laufgang unter der Gondel, Leiter hinauf
        { const X = sx * 18.5, Y = -13, Z0 = 4.6, Z1 = 10.8, yF = Y - 0.9, yG = yk(11.3), inb = -sx;
          gang(sx, 10.75, 11.9, yG, 18.05, sx < 0 ? 'ENGINE CAR 1' : 'ENGINE CAR 2');
          carShell(X, Y, Z0, Z1, (x, y, z) => z > 9.5 && y < Y - 1.0 && (x - X) * inb > 0.2 && (x - X) * inb < 1.3);
          b.box(3.2, 0.08, 9.5 - Z0, GFL, X, yF - 0.04, (Z0 + 9.5) / 2, 0, 0, 0, { tex: 'floor' }); b.box(1.6, 0.08, Z1 - 9.5, GFL, X - inb * 0.75, yF - 0.04, (9.5 + Z1) / 2);
          engine(X - inb * 0.75, yF, 6.6, 10.3, 1.05);
          for (const dx of [-0.3, 0.3]) b.beam([X + inb * 0.75 + dx, yG, 10.9], [X + inb * 0.75 + dx, yF + 1.0, 9.9], 0.05, METAL);
          for (let yy = yG + 0.3; yy < yF; yy += 0.35) { const t = (yy - yG) / (yF - yG); b.box(0.6, 0.04, 0.04, METAL, X + inb * 0.75, yy, 10.9 - t); }
          for (const dx of [-0.42, 0.42]) b.box(0.04, yF - yG - 2.3, 1.1, GW, X + inb * 0.75 + dx, (yG + 2.3 + yF) / 2, 10.4);
          b.zone(Math.min(X + inb * 0.45, X + inb * 1.05), Math.max(X + inb * 0.45, X + inb * 1.05), 9.9, 10.9, yF, yG, 2.2, { noEng: true });
          b.zone(X - 1.3, X + 1.3, Z0 + 0.3, 6.4, yF, yF, 2.5, { noEng: true });
          b.zone(Math.min(X + inb * 0.05, X + inb * 1.3), Math.max(X + inb * 0.05, X + inb * 1.3), 6.4, Z1 - 0.25, yF, yF, 2.5, { noEng: true });
          CARS.push([X, Y, 8]);
          // Maschinentelegraf, Instrumente, Hocker
          b.box(0.3, 1.0, 0.3, BRASS, X + inb * 1.0, yF + 0.5, Z0 + 0.5); b.cyl(0.17, 0.17, 0.05, 10, 0xe8e0c8, X + inb * 1.0, yF + 1.03, Z0 + 0.5, 0, 0, 0, { basic: true });
          for (let k = 0; k < 3; k++) b.cyl(0.09, 0.09, 0.03, 10, k % 2 ? 0xe8e0c8 : 0xf0c060, X - inb * (0.2 + k * 0.35), yF + 1.5, Z0 + 0.04, PI / 2, 0, 0, { basic: true });
          for (const z of [5.6, 8.4]) b.box(0.3, 0.06, 0.3, LAMP, X, Y + CR - 0.12, z, 0, 0, 0, { basic: true });
          b.seat(X + inb * 0.75, yF, 5.8, 0, 0x5a4636, 'Sit at the engine telegraph', { h: 0.5, noHead: true, noArm: true });
        }
        // hintere Gondel (z 34): ebenerdiger Laufgang von der Seite
        { const X = sx * 16.5, Y = -15, Z0 = 30.6, Z1 = 36.8, yF = yk(33), inb = -sx;
          gang(sx, 32.35, 33.65, yF, 14.75, sx < 0 ? 'ENGINE CAR 3' : 'ENGINE CAR 4', 15.7, true);
          carShell(X, Y, Z0, Z1, (x, y, z) => z > 32.35 && z < 33.65 && y < yF + 2.3 && (x - X) * inb > 0.6);
          b.box(2.5, 0.08, Z1 - Z0, GFL, X, yF - 0.04, (Z0 + Z1) / 2, 0, 0, 0, { tex: 'floor' });
          engine(X - inb * 0.6, yF, 33.9, 36.4, 0.9);
          b.zone(X - 1.0, X + 1.0, Z0 + 0.3, 32.3, yF, yF, 2.6, { noEng: true });
          b.zone(Math.min(X + inb * 0.0, X + inb * 1.05), Math.max(X + inb * 0.0, X + inb * 1.05), 32.3, Z1 - 0.25, yF, yF, 2.6, { noEng: true });
          CARS.push([X, Y, 34]);
          b.box(0.3, 1.0, 0.3, BRASS, X + inb * 0.8, yF + 0.5, Z0 + 0.5); b.cyl(0.17, 0.17, 0.05, 10, 0xe8e0c8, X + inb * 0.8, yF + 1.03, Z0 + 0.5, 0, 0, 0, { basic: true });
          for (const z of [31.8, 34.8]) b.box(0.3, 0.06, 0.3, LAMP, X, Y + CR - 0.12, z, 0, 0, 0, { basic: true });
          b.seat(X - inb * 0.3, yF, 31.6, 0, 0x5a4636, 'Sit with the mechanic', { h: 0.5, noHead: true, noArm: true });
        }
      }
    }
    // --- Türen (E: öffnen/schließen) ---
    b.door(0, DK, D0, 1.5, 2.0, 1, 0x5a3f2a); b.door(0, DK, D1, 1.5, 2.0, -1, 0x5a3f2a);
    b.door(0, yk(C0), C0, 1.5, 2.05, 1, 0x6b6a60); b.door(0, yk(C1), C1, 1.5, 2.05, -1, 0x6b6a60);
    // --- Wegweiser ---
    sign('UP TO KEEL', 1.1, GF + 2.85, -61.36, PI, 1.1);
    sign('CONTROL CAR', 0, yk(-62) + 2.4, -62, PI, 1.1); sign('CONTROL CAR', 0, yk(-57.6) + 2.4, -57.6, 0, 1.1);
    sign('PASSENGER DECK', 0, DK + 2.5, D0 - 0.12, PI, 1.4); sign('KEEL · CONTROL CAR', 0, DK + 2.5, D0 + 0.12, 0, 1.6);
    sign('KEEL · CREW · ENGINES', 0, DK + 2.5, D1 - 0.12, PI, 1.7); sign('PASSENGER DECK', 0, DK + 2.5, D1 + 0.12, 0, 1.4);
    sign('CREW QUARTERS', 0, yk(12) + 2.32, 11.94, PI, 1.2); sign('DORSAL GUN', 1.1, DK + 2.7, -32.75, PI, 1.0);
    sign('TAIL GUN', 0, yk(89) + 2.3, 89, PI, 0.9);
    for (const sx of [-1, 1]) sign('GUN STATION', sx * 8.38, DK + 2.5, -22, -sx * PI / 2, 1.1);
    for (const [text, x, y, z, ry, w] of SIGNS) signMesh(b, text, x, y, z, ry, w);
    const r = b.done();
    const hide = (c, o) => {
      if (anc(o, 'fig')) return 'fig';
      if (anc(o, 'keep')) return null;
      if (inBox(c, -3, 3, -24.6, -18.4, -77, -58)) return 'car';
      for (const q of CARS) if (inBox(c, q[0] - 1.2, q[0] + 1.2, q[1] - 1.2, q[1] + 1.2, q[2] - 1.6, q[2] + 1.6)) return 'eng';
      if (Math.abs(c.z) <= 101 && Math.hypot(c.x, c.y) <= rAt(Math.max(-100, Math.min(100, c.z))) + 1.2) return 'env';
      return null;
    };
    for (const zn of r.zones) if (!zn.noEng) zn.show = (zn.show || []).concat('eng');
    for (const sp of r.spots) if (!CARS.some((q) => Math.hypot(sp.x - q[0], sp.z - q[2]) < 4.5)) sp.show = (sp.show || []).concat('eng');
    return Object.assign(r, { pilot, start: { x: 0, y: GF, z: -71.2, yaw: PI }, hide });
  }


  /* ================= Huey UH-1: Cockpit, offene Kabine, Tür-MGs ================= */
  function huey() {
    const b = Builder();
    const CAB = [[-3.9, 0.3, 0.28, 0.28, -0.25], [-3.65, 0.82, 0.8, 0.72, -0.12], [-3.25, 1.08, 1.04, 0.95, -0.02], [-2.65, 1.22, 1.18, 1.05, 0.02], [-1.6, 1.27, 1.22, 1.1, 0.02],
      [1.6, 1.27, 1.22, 1.1, 0.02], [2.4, 1.17, 1.15, 0.95, 0.06], [3.1, 0.9, 0.95, 0.7, 0.16]];
    const sec = secST(CAB, 0.94), hw = halfW(sec), FL = -0.92, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x5b6450, DARK = 0x1f2326, FLOOR = 0x3c4136, RED = 0x6b2f28, METAL = 0x6a7279, LAMP = 0xffe0b0, GRN = 0x2f7a4c;
    const aY = (y) => { const s = sec(-1), d = y - s[3]; return Math.asin(Math.max(-1, Math.min(1, d / (d > 0 ? s[1] : s[2])))); };
    const side = (z0, z1, y0, y1) => both(z0, z1, aY(y0), aY(y1));
    const GL = [[-3.78, -2.7, 0.3, PI - 0.3], [-3.72, -3.05, PI + 0.55, A1], [-3.72, -3.05, A0, -0.55], [-2.7, -1.75, 1.15, PI - 1.15],
      ...side(-2.55, -1.3, 0.05, 0.92), ...side(-2.35, -1.6, -0.75, -0.1), ...side(1.6, 2.1, 0.15, 0.75)];
    const DWIN = side(0.0, 1.3, 0.1, 0.8), PORT = side(-0.8, -0.12, 0.0, 0.75), GLD = GL.concat(DWIN), W = GLD.concat(PORT);   // Schiebetür zu: Fenster plus kleine Schießluke
    const zs = brk(-3.75, 2.35, 0.3, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(GLD));
    b.disc(sec, 2.35, 0x4a5240, 0.99); b.disc(sec, -3.75, DARK, 1.0);
    for (const sx of [-1, 1]) { b.box(0.05, 1.9, 0.05, DARK, sx * (hw(-0.85, 0) - 0.02), 0, -0.85); b.box(0.05, 1.9, 0.05, DARK, sx * (hw(1.42, 0) - 0.02), 0, 1.42); b.box(0.04, 0.04, 2.25, METAL, sx * (hw(0.3, 0.95) - 0.03), 0.92, 0.3); }   // Türrahmen, Laufschiene
    b.box(2 * hw(-1, FL) - 0.05, 0.06, 6.0, FLOOR, 0, FL - 0.03, -0.7);
    for (let x = -0.9; x <= 0.91; x += 0.45) b.box(0.04, 0.012, 3.0, DARK, x, FL + 0.006, 0.5);
    // Cockpit
    b.box(1.8, 0.42, 0.22, DARK, 0, -0.27, -2.85); b.box(1.9, 0.05, 0.4, DARK, 0, -0.04, -2.92);
    for (let k = 0; k < 10; k++) { const gx = -0.8 + (k % 5) * 0.4, gy = -0.36 + Math.floor(k / 5) * 0.16; b.cyl(0.034, 0.034, 0.02, 10, 0x8f8a76, gx, gy, -2.735, PI / 2, 0, 0, { basic: true }); b.cyl(0.027, 0.027, 0.02, 10, 0x15181a, gx, gy, -2.725, PI / 2, 0, 0, { basic: true }); b.box(0.004, 0.022, 0.01, 0xe8dfc0, gx, gy, -2.714, 0, 0, k * 1.7, { basic: true }); }
    b.box(0.3, 0.55, 0.8, DARK, 0, FL + 0.27, -2.3); for (let k = 0; k < 3; k++) b.box(0.2, 0.08, 0.02, k ? GRN : 0x8a6a22, 0, FL + 0.4 + k * 0.1, -1.9, 0, 0, 0, { basic: true });
    for (const sx of [-1, 1]) {
      b.seat(sx * 0.55, FL, -2.0, 0, 0x4a4f44, null, { h: 0.45 });
      b.box(0.05, 0.6, 0.05, DARK, sx * 0.55, FL + 0.4, -2.45, 0.25, 0, 0); b.box(0.04, 0.04, 0.5, DARK, sx * 0.85, FL + 0.35, -2.05, -0.35, 0, 0);
    }
    const pilot = b.spot({ type: 'pilot', x: 0.55, y: FL, z: -2.0, eye: [0.55, FL + 1.24, -2.05], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: -0.55, y: FL, z: -2.0, eye: [-0.55, FL + 1.24, -2.05], yaw: 0, label: 'Sit in the co-pilot seat' });
    // Kabine: Bank an der Rückwand, Netze, Kisten, Lampe
    for (const x of [-0.9, -0.3, 0.3, 0.9]) b.seat(x, FL, 2.05, 0, RED, Math.abs(x) < 0.5 ? 'Sit down' : null, { h: 0.42, noHead: true, noArm: true });
    b.box(2.2, 0.6, 0.04, 0x4a4f30, 0, FL + 1.1, 2.3);
    for (const [x, z] of [[-0.6, 1.05], [0.55, 1.2]]) b.box(0.55, 0.4, 0.45, 0x4d5536, x, FL + 0.2, z);
    b.box(0.25, 0.03, 0.25, LAMP, 0, top(0) - 0.05, 0, 0, 0, 0, { basic: true }); b.box(0.12, 0.03, 0.12, 0xb83a2a, 0, top(-1.6) - 0.05, -1.6, 0, 0, 0, { basic: true });
    for (const sx of [-1, 1]) b.box(0.06, 0.06, 2.6, DARK, sx * (hw(0.3, 0.95) - 0.05), 0.95, 0.3);
    // Tür-MGs auf Lafette
    for (const sx of [-1, 1]) {
      b.box(0.06, 0.85, 0.06, DARK, sx * 1.05, FL + 0.42, -0.45);
      b.spot({ type: 'gun', wpn: 'mg', mesh: b.gun('single'), x: sx * 0.75, y: FL, z: -0.45, eye: [sx * 1.0, FL + 1.32, -0.25], yaw: -sx * PI / 2, yawR: 1.25, p0: -1.0, p1: 0.45, label: 'Man the ' + (sx < 0 ? 'left' : 'right') + ' door gun' });
    }
    b.zone(-1.0, 1.0, -1.55, 1.85, FL, FL, 2.0);
    b.zone(-0.24, 0.24, -2.5, -1.5, FL, FL, 1.9);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: 0.6, yaw: 0 }, hide: (c) => inBox(c, -1.35, 1.35, -1.25, 1.3, -3.95, 2.5) ? 'hull' : null });
  }

  /* ================= Shade SH-60: Kampfkabine mit Rotlicht ================= */
  function blackhawk() {
    const b = Builder();
    const ST = [[-6.5, 0.6, 0.34, 0.42, -0.34], [-5.6, 0.86, 0.6, 0.58, -0.26], [-4.6, 1.1, 1.02, 0.74, -0.14], [-3.4, 1.3, 1.38, 0.88, -0.04], [-1.6, 1.42, 1.5, 0.96, 0], [1.2, 1.42, 1.46, 0.96, 0.02],
      [2.7, 1.22, 1.28, 0.76, 0.1], [4.0, 0.78, 0.9, 0.42, 0.26]];
    const sec = secST(ST, 0.95), hw = halfW(sec), FL = -0.84, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x3a4047, DARK = 0x16181b, FLOOR = 0x2a2e33, RED = 0xff3a2a, SEAT = 0x3c3a36, METAL = 0x575e66, GRN = 0x2f7a4c, BLUE = 0x1d4a6e;
    const aY = (y) => { const s = sec(-1), d = y - s[3]; return Math.asin(Math.max(-1, Math.min(1, d / (d > 0 ? s[1] : s[2])))); };
    const GL = [[-5.55, -2.4, 0.32, PI - 0.32], ...both(-1.9, -0.6, aY(0.2), aY(0.75))];
    const zs = brk(-5.6, 2.6, 0.35, edgesZ(GL)), as = abrk(28, edgesA(GL));
    b.tube(sec, zs, as, holes(GL), SKIN); b.glass(sec, zs, as, holes(GL));
    b.disc(sec, -5.6, DARK, 0.99); b.disc(sec, 2.6, 0x30353b, 0.99);
    b.box(2 * hw(-1, FL) - 0.05, 0.06, 7.6, FLOOR, 0, FL - 0.03, -1.6);
    for (let z = -2.0; z < 2.5; z += 0.6) b.box(2 * hw(z, FL) - 0.1, 0.012, 0.04, DARK, 0, FL + 0.006, z);
    // Cockpit nebeneinander, Bildschirme statt Uhren
    b.box(1.9, 0.6, 0.3, DARK, 0, -0.1, -4.45); b.box(2.0, 0.05, 0.45, DARK, 0, 0.21, -4.55);
    for (const [x, c] of [[-0.7, GRN], [-0.25, BLUE], [0.25, BLUE], [0.7, GRN]]) b.box(0.26, 0.18, 0.02, c, x, -0.1, -4.29, -0.2, 0, 0, { basic: true, op: 0.75 });
    b.box(0.3, 0.5, 0.9, DARK, 0, FL + 0.25, -3.8);
    for (const sx of [-1, 1]) { b.seat(sx * 0.48, FL, -3.45, 0, SEAT, null, { h: 0.45 }); b.box(0.05, 0.55, 0.05, DARK, sx * 0.48, FL + 0.37, -3.9, 0.25, 0, 0); }
    const pilot = b.spot({ type: 'pilot', x: 0.48, y: FL, z: -3.45, eye: [0.48, FL + 1.22, -3.5], yaw: 0, label: 'Take the controls' });
    b.spot({ type: 'seat', x: -0.48, y: FL, z: -3.45, eye: [-0.48, FL + 1.22, -3.5], yaw: 0, label: 'Sit at the weapons console' });
    // Kabine: Sitze an den Wänden, Waffenständer, Konsole, Rotlicht
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -1.6 + i * 0.85; b.seat(sx * 1.0, FL, z, sx * PI / 2, SEAT, i % 2 ? null : 'Sit down', { h: 0.42, noArm: true }); }
    b.box(1.4, 1.2, 0.35, DARK, 0, FL + 0.6, 2.35); for (let k = 0; k < 6; k++) b.box(0.05, 0.9, 0.05, METAL, -0.55 + k * 0.22, FL + 0.6, 2.15, 0.1, 0, 0);
    b.box(0.5, 0.3, 0.02, GRN, 0.95, FL + 1.25, 2.38, 0, 0, 0, { basic: true });
    for (const z of [-2.0, 0, 1.8]) b.box(0.5, 0.03, 0.08, RED, 0, top(z) - 0.04, z, 0, 0, 0, { basic: true });
    for (const sx of [-1, 1]) b.box(0.05, 0.05, 4.2, DARK, sx * 0.55, top(0) - 0.15, 0.2);
    b.zone(-0.75, 0.75, -2.7, 2.1, FL, FL, 2.1);
    b.zone(-0.2, 0.2, -4.05, -2.7, FL, FL, 1.95);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: 0.9, yaw: 0 }, hide: (c) => inBox(c, -1.5, 1.5, -1.0, 1.58, -7.9, 4.6) ? 'hull' : null });
  }

  /* ================= geheime Flugzeuge: gemeinsame Bausteine ================= */
  const gauge = (b, x, y, z) => { b.cyl(0.034, 0.034, 0.02, 10, 0x8f8a76, x, y, z, PI / 2, 0, 0, { basic: true }); b.cyl(0.027, 0.027, 0.02, 10, 0x15181a, x, y, z + 0.01, PI / 2, 0, 0, { basic: true }); b.box(0.004, 0.022, 0.01, 0xe8dfc0, x, y + 0.006, z + 0.02, 0, 0, 0.6, { basic: true }); };
  // Frontscheibe als volle Ellipse (der untere Teil verschwindet hinter dem Brett)
  function frontGlass(b, sec, z) {
    const s = sec(z), n = 18, P = (a) => { const sn = Math.sin(a); return [s[0] * Math.cos(a) * 0.99, s[3] + (sn > 0 ? s[1] : s[2]) * sn * 0.99, z]; }, c = [0, s[3], z];
    for (let i = 0; i < n; i++) { const p = P(i / n * PI * 2), q = P((i + 1) / n * PI * 2); b.gquad(c, p, q, q); }
  }
  // Flugdeck: Brett mit Uhren oder Schirmen, Blendschutz, Sitze, Steuerhorn oder Knüppel, Mittelkonsole, Dachpult
  function deck(b, o) {
    const FL = o.FL, h = o.h || 0.45, eyeY = FL + h + 0.72, PT = o.PT === undefined ? eyeY - 0.42 : o.PT, D = o.dark || 0x1c1f22, zP = o.zP, zS = o.zS, fz = zP + 0.135, lev = o.lev || 2;
    b.box(o.pw, PT - FL, 0.26, D, 0, (PT + FL) / 2, zP);
    b.box(o.pw + 0.04, 0.05, 0.3, D, 0, PT + 0.025, zP - 0.1);
    for (const x of o.xs) {
      if (o.screens) for (const k of [-1, 1]) b.box(0.19, 0.15, 0.02, k < 0 ? 0x2f7a4c : 0x1d4a6e, x + k * 0.12, PT - 0.13, fz, 0, 0, 0, { basic: true, op: 0.8 });
      else for (let k = 0; k < 6; k++) gauge(b, x - 0.15 + (k % 3) * 0.15, PT - 0.09 - Math.floor(k / 3) * 0.13, fz);
      if (o.yoke) { const ch = PT - FL - 0.32; b.box(0.06, ch, 0.06, D, x, FL + ch / 2, zP + 0.3); b.box(0.3, 0.045, 0.045, D, x, PT - 0.3, zP + 0.32); for (const s of [-1, 1]) b.box(0.045, 0.13, 0.045, D, x + s * 0.14, PT - 0.26, zP + 0.32); }
      else { b.cyl(0.02, 0.025, 0.5, 6, D, x, FL + 0.25, zS - 0.42, 0.15, 0, 0); b.box(0.045, 0.12, 0.05, 0x2a2a2a, x, FL + 0.55, zS - 0.46, 0.15, 0, 0); b.box(0.015, 0.015, 0.02, 0xc03a2a, x, FL + 0.62, zS - 0.48, 0, 0, 0, { basic: true }); }
      b.seat(x, FL, zS, 0, o.seat || 0x4a3a2e, null, { h });
    }
    if (o.ped !== false) { const L = Math.max(0.2, zS - zP - 0.45), ph = PT - FL - 0.2; b.box(0.22, ph, L, D, 0, FL + ph / 2, zP + 0.13 + L / 2); for (let k = 0; k < lev; k++) b.box(0.022, 0.12, 0.022, 0x7a8086, -0.07 + k * 0.14 / Math.max(1, lev - 1), FL + ph + 0.05, zP + 0.13 + L * 0.35); }
    if (o.top !== undefined) { b.box(0.42, 0.04, 0.5, D, 0, o.top - 0.03, zS + 0.05); for (let k = 0; k < 6; k++) b.box(0.03, 0.012, 0.03, [0xd8d0b0, 0xc03a2a, 0x6fd38a][k % 3], -0.13 + (k % 3) * 0.13, o.top - 0.055, zS - 0.1 + Math.floor(k / 3) * 0.25, 0, 0, 0, { basic: true }); }
    const sp = o.xs.map((x, i) => b.spot({ type: i ? 'seat' : 'pilot', x, y: FL, z: zS, eye: [x, eyeY + 0.07, zS - 0.05], yaw: 0, label: i ? 'Sit in the co-pilot seat' : 'Take the controls' }));
    return sp[0];
  }
  // Scheibenrahmen: Streben längs der Schale bei den Winkeln as, Bögen quer bei den z in arcs
  function frames(b, sec, z0, z1, as, arcs, c) {
    const P = (z, a) => { const q = sec(z), sn = Math.sin(a); return [q[0] * Math.cos(a) * 0.975, q[3] + (sn > 0 ? q[1] : q[2]) * sn * 0.975, z]; };
    for (const a of as) { const n = Math.max(1, Math.round((z1 - z0) / 0.4)); for (let i = 0; i < n; i++) b.beam(P(z0 + (z1 - z0) * i / n, a), P(z0 + (z1 - z0) * (i + 1) / n, a), 0.05, c); }
    const a0 = Math.min(...as), a1 = Math.max(...as);
    for (const z of arcs) for (let i = 0; i < 12; i++) b.beam(P(z, a0 + (a1 - a0) * i / 12), P(z, a0 + (a1 - a0) * (i + 1) / 12), 0.05, c);
  }
  const aYof = (sec) => (y, z) => { const s = sec(z === undefined ? -1 : z), d = y - s[3]; return Math.asin(Math.max(-1, Math.min(1, d / (d > 0 ? s[1] : s[2])))); };
  // Wand quer zur Flugrichtung mit Durchgang (x0..x1 frei)
  function bulk(b, sec, hw, z, FL, x0, x1, c, hh) {
    const s = sec(z), tp = s[3] + s[1], w = hw(z, s[3]) + 0.02, H = tp - FL;
    b.box(Math.max(0.02, x0 + w), H, 0.06, c, (x0 - w) / 2, FL + H / 2, z); b.box(Math.max(0.02, w - x1), H, 0.06, c, (x1 + w) / 2, FL + H / 2, z);
    if (hh !== undefined) b.box(x1 - x0, tp - FL - hh, 0.06, c, (x0 + x1) / 2, FL + hh + (tp - FL - hh) / 2, z);
  }

  /* ================= Gull BJ-7: Ledersessel, Pantry, Sofa ================= */
  function bizjet() {
    const b = Builder();
    const ST = [[-7.4, 0.12, 0.12, 0.12, -0.2], [-6.8, 0.48, 0.45, 0.42, -0.12], [-5.6, 0.78, 0.78, 0.72, 0], [-3.8, 0.9, 0.95, 0.85, 0.05], [2.4, 0.9, 0.95, 0.85, 0.05], [4.8, 0.7, 0.8, 0.62, 0.22], [6.6, 0.35, 0.5, 0.3, 0.45], [7.3, 0.12, 0.22, 0.12, 0.55]];
    const sec = secST(ST, 0.94), hw = halfW(sec), aY = aYof(sec), FL = -0.5, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0xe8e2d4, DARK = 0x1c1f22, WOOD = 0x6b4a2e, LEATHER = 0xc8b48e, CARPET = 0x2e3a52, GOLD = 0xb8923a, LAMP = 0xffe4b8;
    const W = [[-6.3, -5.2, 0.5, PI - 0.5], ...both(-5.3, -4.5, aY(0.1, -4.9), aY(0.5, -4.9))];
    for (let i = 0; i < 6; i++) { const z = -3.0 + i * 0.95; W.push(...both(z, z + 0.4, aY(0.12), aY(0.45))); }
    const zs = brk(-7.2, 7.1, 0.3, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(W)); b.disc(sec, -7.15, SKIN, 1.0);
    frames(b, sec, -6.3, -5.2, [0.5, 1.1, PI / 2, PI - 1.1, PI - 0.5], [-5.2], DARK);
    b.box(2 * hw(-1, FL) - 0.04, 0.06, 7.6, CARPET, 0, FL - 0.03, -1.6, 0, 0, 0, { tex: 'fab' });
    for (const sx of [-1, 1]) b.box(0.03, 0.03, 5.6, GOLD, sx * (hw(-0.5, 0.05) - 0.05), 0.05, -0.5, 0, 0, 0, { em: 0.6 });   // Zierleiste
    const pilot = deck(b, { FL, h: 0.32, zP: -5.3, zS: -4.62, xs: [-0.29, 0.29], pw: 2 * hw(-5.3, 0.1) - 0.04, yoke: true, screens: true, ped: false, seat: 0x3a3028, top: top(-4.7) });
    bulk(b, sec, hw, -4.05, FL, -0.2, 0.2, WOOD, 1.25);
    // Clubsitze mit Klapptisch
    for (const sx of [-1, 1]) {
      b.seat(sx * 0.36, FL, -3.3, PI, LEATHER, sx < 0 ? 'Sink into the leather seat' : null, { h: 0.4 });
      b.seat(sx * 0.36, FL, -2.0, 0, LEATHER, sx > 0 ? 'Sink into the leather seat' : null, { h: 0.4 });
      b.box(0.36, 0.03, 0.42, WOOD, sx * 0.38, FL + 0.66, -2.65); b.box(0.05, 0.62, 0.05, GOLD, sx * 0.38, FL + 0.33, -2.65);
      b.box(0.07, 0.1, 0.07, 0xe8e4dc, sx * 0.45, FL + 0.72, -2.7, 0, 0, 0, { basic: true });   // Tassen
    }
    // Sofa rechts, Pantry links
    for (const z of [-0.75, -0.25, 0.25]) b.seat(0.44, FL, z, PI / 2, LEATHER, z === -0.25 ? 'Stretch out on the sofa' : null, { h: 0.38, noArm: true, noHead: true });
    b.box(0.34, 0.95, 1.3, WOOD, -0.5, FL + 0.475, -0.25); b.box(0.36, 0.03, 1.32, 0xd8d2c4, -0.5, FL + 0.96, -0.25);
    b.box(0.16, 0.18, 0.16, 0x2a2c2e, -0.5, FL + 1.06, -0.6); b.box(0.04, 0.02, 0.02, 0xc03a2a, -0.42, FL + 1.1, -0.6, 0, 0, 0, { basic: true });
    for (let k = 0; k < 4; k++) b.cyl(0.03, 0.03, 0.2, 6, [0x3a5a2a, 0x6a2a22, 0x8a7a3a, 0x3a4a6a][k], -0.52, FL + 1.07, -0.2 + k * 0.1);
    // Waschraum hinten, Vorhang
    bulk(b, sec, hw, 1.55, FL, -0.22, 0.22, WOOD, 1.28); b.box(0.44, 1.2, 0.02, 0x7a2a2a, 0, FL + 0.62, 1.53, 0, 0, 0, { tex: 'fab' });
    b.disc(sec, 7.0, DARK, 0.99);
    for (const z of [-3.4, -2.0, -0.5, 0.9]) b.box(0.35, 0.02, 0.1, LAMP, 0, top(z) - 0.03, z, 0, 0, 0, { basic: true });
    b.zone(-0.14, 0.14, -4.3, 1.4, FL, FL, top(-1) - FL);
    b.zone(-0.35, 0.35, -1.5, 1.4, FL, FL, top(-1) - FL);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: 0.9, yaw: 0 }, hide: (c) => inBox(c, -1.0, 1.0, -1.0, 1.05, -7.5, 7.4) ? 'hull' : null });
  }

  /* ================= Concorde: schmale Kabine, winzige Fenster, Flugingenieur ================= */
  function concorde() {
    const b = Builder();
    const ST = [[-24.5, 1.05, 1.15, 1.05, 0.02], [-22.0, 1.4, 1.5, 1.4, 0], [-18.0, 1.5, 1.6, 1.5, 0], [14.0, 1.5, 1.6, 1.5, 0], [20.0, 1.25, 1.35, 1.25, 0.2], [25.0, 0.7, 0.8, 0.6, 0.55], [27.5, 0.2, 0.25, 0.18, 0.75]];
    const sec = secST(ST, 0.94), hw = halfW(sec), aY = aYof(sec), FL = -0.7, FC = -0.02, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0xdedcd4, DARK = 0x1c1f22, SEAT = 0x8a8f98, CARPET = 0x3a4058, BIN = 0xd6d4cc, LAMP = 0xfff0d8, METAL = 0x8a9096, BLUE = 0x1e3a6a;
    const W = [[-24.3, -22.75, 0.75, PI - 0.75], ...both(-23.7, -22.6, aY(0.15, -23), aY(0.7, -23))];
    for (let i = 0; i < 26; i++) { const z = -19.5 + i * 1.25; W.push(...both(z + 0.02, z + 0.32, aY(0.22), aY(0.5))); }
    const zs = brk(-24.3, 27.2, 0.45, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(W));
    frontGlass(b, sec, -24.3); frames(b, sec, -24.3, -22.75, [0.75, 1.2, PI / 2, PI - 1.2, PI - 0.75], [-22.75, -23.5], DARK);
    b.box(2 * hw(-2, FL) - 0.04, 0.06, 34, CARPET, 0, FL - 0.03, -4.4, 0, 0, 0, { tex: 'fab' });
    b.box(2 * hw(-23, FC) - 0.04, 0.06, 2.3, 0x2a2d30, 0, FC - 0.03, -22.75); b.slab(-21.6, FC, -21.0, FL, -0.3, 0.3, 0x2a2d30);   // Cockpit eine Stufe höher: Blick über die Nase
    const pilot = deck(b, { FL: FC, zP: -23.7, zS: -22.85, xs: [-0.5, 0.5], pw: 2 * hw(-23.7, 0.05) - 0.04, yoke: true, lev: 4, seat: 0x3a3e44, top: top(-22.9) });
    // Flugingenieur: Seitenpult rechts voller Uhren
    { const x = hw(-21.9, 0.2) - 0.16; b.box(0.24, 1.0, 1.2, DARK, x, FC + 0.7, -21.9);
      for (let k = 0; k < 24; k++) b.cyl(0.03, 0.03, 0.02, 8, k % 5 ? 0x8f8a76 : 0xc9a43a, x - 0.13, FC + 0.38 + Math.floor(k / 6) * 0.15, -22.35 + (k % 6) * 0.18, 0, 0, PI / 2, { basic: true });
      b.seat(x - 0.6, FC, -21.9, -PI / 2, 0x3a3e44, "Sit at the flight engineer's panel", { h: 0.45 }); }
    bulk(b, sec, hw, -21.15, FL, -0.33, 0.33, 0xc8c4b8, 1.9);
    // Kabine: 2+2, Gepäckfächer, Lichtband
    for (let r = 0; r < 35; r++) { const z = -20.2 + r * 0.87; for (const x of [-0.92, -0.43, 0.43, 0.92]) b.seat(x, FL, z, 0, SEAT, r % 6 === 2 && Math.abs(x) < 0.5 ? 'Take a seat' : null, { h: 0.44 }); }
    for (const sx of [-1, 1]) { b.box(0.4, 0.28, 31, BIN, sx * 0.95, 0.72, -5.0); b.box(0.02, 0.02, 31, BLUE, sx * 0.76, 0.6, -5.0, 0, 0, 0, { basic: true }); }
    b.box(0.34, 0.02, 31, LAMP, 0, top(0) - 0.03, -5.0, 0, 0, 0, { basic: true, op: 0.85 });
    // Pantry hinten, Schott
    for (const sx of [-1, 1]) { b.box(0.5, 1.25, 1.3, METAL, sx * 0.86, FL + 0.62, 11.8); b.box(0.44, 0.04, 1.2, 0xffd9a0, sx * 0.86, FL + 0.9, 11.8 - 0.0, 0, 0, 0, { basic: true, op: 0.5 }); }
    b.disc(sec, 12.75, 0xc8c4b8, 0.99);
    b.zone(-0.28, 0.28, -22.6, -21.6, FC, FC, top(-22) - FC);
    b.zone(-0.28, 0.28, -21.6, -21.0, FC, FL, top(-21.3) - FC);
    b.zone(0.25, hw(-21.9, FC) - 0.3, -22.3, -21.6, FC, FC, top(-22) - FC);
    b.zone(-0.2, 0.2, -21.0, 12.6, FL, FL, top(0) - FL);
    b.zone(-0.58, 0.58, 10.8, 12.6, FL, FL, top(0) - FL);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: -20.6, yaw: 0 }, hide: (c) => inBox(c, -1.7, 1.7, -1.7, 1.8, -24.4, 27.6) ? 'hull' : null });
  }

  /* ================= Tante Ju: Korbsessel, Gepäcknetze, Messinglampen ================= */
  function ju52() {
    const b = Builder();
    const ST = [[-8.4, 0.62, 0.62, 0.62, 0], [-7.6, 0.98, 1.05, 1.0, 0.05], [-5.6, 1.1, 1.35, 1.15, 0.1], [2.0, 1.05, 1.3, 1.1, 0.15], [6.0, 0.7, 0.9, 0.62, 0.35], [9.2, 0.25, 0.35, 0.22, 0.7]];
    const sec = secST(ST, 0.94), hw = halfW(sec), aY = aYof(sec), FL = -0.45, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x8a9094, RIB = 0x6a7074, DARK = 0x22201c, WOOD = 0x5a4030, WICKER = 0xb0905a, CLOTH = 0x5a4a38, BRASS = 0xb08d4a, LAMP = 0xffd9a0;
    const W = [[-7.0, -5.6, 0.45, PI - 0.45], ...both(-6.2, -5.3, aY(0.3, -5.8), aY(0.85, -5.8))];
    for (let i = 0; i < 6; i++) { const z = -3.6 + i * 1.05; W.push(...both(z, z + 0.6, aY(0.25), aY(0.8))); }
    const zs = brk(-7.0, 9.0, 0.3, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(W));
    frontGlass(b, sec, -7.0); frames(b, sec, -7.0, -5.6, [0.45, 0.95, PI / 2, PI - 0.95, PI - 0.45], [-5.6, -6.3], DARK);
    for (let z = -5.0; z < 2.2; z += 0.7) b.ring(sec, z, 0.025, RIB);
    b.box(2 * hw(-2, FL) - 0.04, 0.06, 8.4, WOOD, 0, FL - 0.03, -2.3);
    const pilot = deck(b, { FL, zP: -6.45, zS: -5.7, xs: [-0.38, 0.38], pw: 2 * hw(-6.45, 0.2) - 0.04, yoke: true, lev: 3, seat: 0x4a3a2a, top: top(-5.7) });
    bulk(b, sec, hw, -5.1, FL, -0.25, 0.25, WOOD, 1.75);
    // Korbsessel einzeln links und rechts
    for (let r = 0; r < 6; r++) { const z = -4.3 + r * 0.95; for (const sx of [-1, 1]) b.seat(sx * 0.5, FL, z, 0, WICKER, r % 2 === 0 && sx < 0 ? 'Sit in a wicker seat' : null, { h: 0.42, frame: WOOD, noHead: true }); }
    for (const sx of [-1, 1]) {
      b.box(0.26, 0.025, 6.2, 0x3a3228, sx * 0.62, 0.95, -1.6); for (let k = 0; k < 9; k++) b.box(0.02, 0.02, 0.02, BRASS, sx * 0.62, 0.93, -4.6 + k * 0.75);   // Gepäcknetz
      for (let r = 0; r < 3; r++) { const z = -3.6 + r * 2.1; b.box(0.05, 0.12, 0.05, BRASS, sx * (hw(z, 0.75) - 0.04), 0.75, z, 0, 0, 0, { em: 0.6 }); b.box(0.06, 0.06, 0.06, LAMP, sx * (hw(z, 0.75) - 0.07), 0.82, z, 0, 0, 0, { basic: true }); }
      b.box(0.02, 0.5, 0.7, CLOTH, sx * (hw(1.6, 0.3) - 0.02), 0.3, 1.6, 0, 0, 0, { tex: 'fab' });   // Vorhang an der Tür
    }
    b.box(0.5, 0.4, 0.4, 0x6a4a30, -0.45, FL + 0.2, 1.75); b.box(0.42, 0.3, 0.38, 0x4a5a3a, 0.45, FL + 0.15, 1.8);   // Koffer
    b.disc(sec, 2.25, WOOD, 0.99);
    b.zone(-0.24, 0.24, -5.35, 1.5, FL, FL, top(-2) - FL);
    b.zone(-0.24, 0.24, -5.5, -5.1, FL, FL, top(-5.5) - FL);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: 1.2, yaw: 0 }, hide: (c) => inBox(c, -1.2, 1.2, -1.3, 1.6, -7.7, 6.0) ? 'hull' : null });
  }

  /* ================= Chinook CH-47: Laderaum, Gurtsitze, Türgeschütze ================= */
  function chinook() {
    const b = Builder();
    const ST = [[-7.9, 0.5, 0.5, 0.6, -0.2], [-7.3, 1.35, 1.2, 1.4, -0.1], [-6.4, 1.75, 1.6, 1.6, 0], [5.8, 1.75, 1.75, 1.6, 0], [7.4, 1.6, 1.8, 0.9, 0.45], [7.9, 1.4, 1.65, 0.3, 0.6]];
    const sec = secST(ST, 0.94), hw = halfW(sec), aY = aYof(sec), FL = -1.0, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x505a42, DARK = 0x1e2022, FLOOR = 0x3a3e34, RED = 0x7a2a22, METAL = 0x6a7076, OLIVE = 0x4d5536, LAMP = 0xff4a30;
    const GL = [[-7.85, -6.55, 0.05, PI - 0.05], ...both(-7.7, -6.9, aY(-0.9, -7.3), aY(-0.35, -7.3)), ...both(-6.9, -6.15, aY(-0.2, -6.5), aY(0.85, -6.5))];
    for (let i = 0; i < 6; i++) { const z = -4.5 + i * 1.6; if (i) GL.push(...both(z, z + 0.5, aY(0.45), aY(0.95))); }
    const PORT = both(-5.3, -4.4, aY(-0.35), aY(0.6)), W = GL.concat(PORT);
    const zs = brk(-7.85, 7.8, 0.35, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(GL));
    frontGlass(b, sec, -7.85); frames(b, sec, -7.85, -6.55, [0.05, 0.6, 1.1, PI / 2, PI - 1.1, PI - 0.6, PI - 0.05], [-6.55, -7.2], DARK);
    b.box(2 * hw(0, FL) - 0.04, 0.06, 12.6, FLOOR, 0, FL - 0.03, -0.4);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) b.box(0.05, 0.02, 9.6, METAL, x, FL + 0.01, -0.5);   // Rollenbahnen
    const pilot = deck(b, { FL, zP: -7.15, zS: -6.45, xs: [0.55, -0.55], pw: 2 * hw(-7.15, -0.25) - 0.1, top: top(-6.4), lev: 2 });
    for (const sx of [-1, 1]) b.box(0.05, 1.9, 0.05, DARK, sx * 0.34, FL + 0.95, -5.85);
    // Gurtsitze an den Wänden
    for (const sx of [-1, 1]) for (let i = 0; i < 13; i++) { const z = -3.6 + i * 0.62; b.seat(sx * 1.08, FL, z, sx * PI / 2, RED, i % 4 === 1 ? 'Sit down' : null, { h: 0.42, noHead: true, noArm: true, frame: METAL }); }
    for (const sx of [-1, 1]) { b.box(0.03, 0.5, 8.2, 0x5a4a2a, sx * (hw(0.5, -0.1) - 0.04), -0.1, 0.5, 0, 0, 0, { tex: 'fab' }); b.box(0.05, 0.05, 11, DARK, sx * 0.5, top(0) - 0.1, -0.5); }
    // Fracht hinten, festgezurrt
    for (const [x, z, w, h, c] of [[-0.55, 4.6, 0.9, 0.8, 0x8a7048], [0.5, 4.5, 0.8, 0.6, OLIVE], [0.5, 4.5, 0.6, 0.45, OLIVE], [-0.1, 5.3, 1.6, 0.5, 0x8a7048]]) b.box(w, h, 0.9, c, x, FL + h / 2 + (c === OLIVE && h < 0.5 ? 0.6 : 0), z);
    for (const z of [4.3, 4.9]) b.box(1.9, 0.02, 0.05, 0xb0903a, 0, FL + 0.82, z);
    b.disc(sec, 5.85, 0x3a402c, 0.99); b.box(2.2, 0.08, 0.1, METAL, 0, FL + 0.05, 5.78);
    for (const z of [-4.0, -1.0, 2.0]) b.box(0.6, 0.03, 0.1, LAMP, 0, top(z) - 0.05, z, 0, 0, 0, { basic: true });
    // Türgeschütze vorn, links und rechts
    for (const sx of [-1, 1]) {
      b.box(0.06, 0.85, 0.06, DARK, sx * 1.35, FL + 0.42, -4.85);
      b.spot({ type: 'gun', wpn: 'mg', mesh: b.gun('single'), x: sx * 0.95, y: FL, z: -4.85, eye: [sx * 1.3, FL + 1.4, -4.85], yaw: -sx * PI / 2, yawR: 1.25, p0: -1.0, p1: 0.45, label: 'Man the ' + (sx < 0 ? 'left' : 'right') + ' door gun' });
    }
    b.zone(-0.3, 0.3, -6.2, -5.6, FL, FL, top(-6) - FL);
    b.zone(-0.75, 0.75, -5.6, 3.9, FL, FL, 2.3);
    b.zone(-1.1, 1.1, -5.4, -4.3, FL, FL, 2.3);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: 2.6, yaw: 0 }, hide: (c) => inBox(c, -1.8, 1.8, -1.7, 1.8, -7.95, 8.0) ? 'hull' : null });
  }

  /* ================= Valor V-280: Truppenraum mit offenen Türen ================= */
  function v280() {
    const b = Builder();
    const ST = [[-7.6, 0.15, 0.15, 0.15, -0.3], [-7.0, 0.62, 0.55, 0.55, -0.25], [-5.6, 1.05, 1.0, 0.95, -0.05], [-3.5, 1.15, 1.25, 1.05, 0], [3.0, 1.15, 1.25, 1.05, 0], [5.6, 0.8, 0.9, 0.55, 0.35], [7.8, 0.3, 0.35, 0.22, 0.75]];
    const sec = secST(ST, 0.94), hw = halfW(sec), aY = aYof(sec), FL = -0.62, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0x4a5055, DARK = 0x16181b, FLOOR = 0x2a2e33, SEAT = 0x3c3a36, METAL = 0x5d646b, GRN = 0x2f7a4c, RED = 0xff3a2a;
    const GL = [[-6.9, -5.5, 0.35, PI - 0.35], ...both(-5.45, -4.45, aY(0.0, -5), aY(0.7, -5))], PORT = both(-2.5, -0.9, aY(-0.45), aY(0.75)), W = GL.concat(PORT);
    const zs = brk(-7.5, 7.7, 0.3, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(GL));
    b.disc(sec, -7.45, SKIN, 1.0); frames(b, sec, -6.9, -5.5, [0.35, 0.9, PI / 2, PI - 0.9, PI - 0.35], [-5.5, -6.2], DARK);
    b.box(2 * hw(0, FL) - 0.04, 0.06, 8.6, FLOOR, 0, FL - 0.03, -1.2);
    const pilot = deck(b, { FL, zP: -5.3, zS: -4.6, xs: [-0.42, 0.42], pw: 2 * hw(-5.3, 0.15) - 0.04, screens: true, seat: SEAT, top: top(-4.6) });
    bulk(b, sec, hw, -3.6, FL, -0.25, 0.25, 0x30353b, 1.85);
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -0.3 + i * 0.62; b.seat(sx * 0.62, FL, z, sx * PI / 2, SEAT, i === 2 ? 'Sit down' : null, { h: 0.42, noArm: true }); }
    for (const sx of [-1, 1]) { b.box(0.06, 1.7, 0.06, DARK, sx * (hw(-2.5, 0) - 0.03), FL + 0.85, -2.5); b.box(0.06, 1.7, 0.06, DARK, sx * (hw(-0.9, 0) - 0.03), FL + 0.85, -0.9); }
    b.box(0.5, 0.3, 0.02, GRN, 0, FL + 1.3, 3.08, 0, 0, 0, { basic: true, op: 0.8 });
    for (const z of [-2.0, 0.5, 2.3]) b.box(0.4, 0.03, 0.08, RED, 0, top(z) - 0.04, z, 0, 0, 0, { basic: true });
    b.disc(sec, 3.15, 0x30353b, 0.99);
    for (const sx of [-1, 1]) {
      b.box(0.06, 0.85, 0.06, DARK, sx * 0.85, FL + 0.42, -1.7);
      b.spot({ type: 'gun', wpn: 'mg', mesh: b.gun('single'), x: sx * 0.45, y: FL, z: -1.7, eye: [sx * 0.75, FL + 1.38, -1.7], yaw: -sx * PI / 2, yawR: 1.25, p0: -1.0, p1: 0.45, label: 'Man the ' + (sx < 0 ? 'left' : 'right') + ' door gun' });
    }
    b.zone(-0.2, 0.2, -4.25, -3.6, FL, FL, top(-4) - FL);
    b.zone(-0.32, 0.32, -3.6, 3.0, FL, FL, top(0) - FL);
    b.zone(-0.6, 0.6, -2.4, -1.0, FL, FL, top(-1.7) - FL);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: 2.4, yaw: 0 }, hide: (c) => inBox(c, -1.25, 1.25, -1.2, 1.3, -7.7, 5.0) ? 'hull' : null });
  }

  /* ================= Blackjack Tu-160: Vierer-Cockpit, Ruheraum, Trommelwerfer ================= */
  function tu160() {
    const b = Builder();
    const ST = [[-27.0, 0.05, 0.05, 0.05, -0.6], [-24.5, 0.8, 0.75, 0.7, -0.45], [-20.0, 1.5, 1.5, 1.4, -0.2], [-15.0, 1.9, 1.85, 1.7, 0], [-6.0, 2.4, 1.8, 1.7, 0], [10.0, 2.2, 1.7, 1.5, 0], [20.0, 1.3, 1.4, 1.0, 0.3], [26.0, 0.4, 0.6, 0.3, 0.7]];
    const sec = secST(ST, 0.94), hw = halfW(sec), aY = aYof(sec), FL = 0.0, top = (z) => { const s = sec(z); return s[3] + s[1]; };
    const SKIN = 0xd4d6d4, DARK = 0x1c1f22, FLOOR = 0x2e3236, SEAT = 0x4a4438, GREY = 0x6c737a, CREAM = 0xbab4a4, LAMP = 0xffe0b0, RED = 0xff3a2a, MIS = 0x9aa0a4;
    const W = [[-21.0, -16.8, 0.6, PI - 0.6], ...both(-19.4, -17.2, aY(0.55, -18), aY(1.05, -18))];
    const zs = brk(-26.6, 25.6, 0.5, edgesZ(W)), as = abrk(28, edgesA(W));
    b.tube(sec, zs, as, holes(W), SKIN); b.glass(sec, zs, as, holes(W));
    b.disc(sec, -26.55, SKIN, 1.0); frames(b, sec, -21.0, -16.8, [0.6, 1.1, PI / 2, PI - 1.1, PI - 0.6], [-16.8, -18.3, -19.6], DARK);
    b.box(2 * hw(-15, FL) - 0.04, 0.06, 28.5, FLOOR, 0, FL - 0.03, -5.2);
    const pilot = deck(b, { FL, zP: -18.35, zS: -17.45, xs: [-0.55, 0.55], pw: 2 * hw(-18.35, 0.62) - 0.04, seat: SEAT, top: top(-17.4), lev: 4 });
    // Navigator und Waffenoffizier dahinter, mit eigenen Pulten
    for (const sx of [-1, 1]) {
      b.box(0.62, 0.75, 0.35, DARK, sx * 0.6, FL + 0.6, -16.5); b.box(0.42, 0.26, 0.02, sx < 0 ? 0x2f7a4c : 0x1d4a6e, sx * 0.6, FL + 0.82, -16.32, -0.3, 0, 0, { basic: true, op: 0.8 });
      b.seat(sx * 0.6, FL, -15.75, 0, SEAT, sx < 0 ? "Sit at the navigator's station" : 'Sit at the weapons station', { h: 0.45 });
    }
    bulk(b, sec, hw, -14.8, FL, -0.33, 0.33, CREAM, 1.9);
    // Ruheraum: Koje, Kocher, Schrank
    b.box(0.75, 0.3, 2.0, GREY, -1.0, FL + 0.15, -13.2); b.box(0.7, 0.12, 1.9, 0x5a6248, -1.0, FL + 0.36, -13.2, 0, 0, 0, { tex: 'fab' }); b.box(0.5, 0.1, 0.3, 0xd8d0b8, -1.0, FL + 0.47, -14.0, 0, 0, 0, { tex: 'fab' });
    b.spot({ type: 'seat', x: -0.5, y: FL, z: -13.2, eye: [-0.9, FL + 0.75, -13.2], yaw: PI / 2, label: 'Lie down on the bunk' });
    b.box(0.5, 0.95, 0.9, GREY, 1.0, FL + 0.475, -12.6); b.box(0.2, 0.22, 0.2, 0x3a3c3e, 1.0, FL + 1.06, -12.8); b.box(0.12, 0.04, 0.12, 0xff8a40, 1.0, FL + 0.98, -12.4, 0, 0, 0, { basic: true });
    b.box(0.5, 1.5, 0.7, CREAM, 1.05, FL + 0.75, -13.9);
    bulk(b, sec, hw, -11.3, FL, -0.33, 0.33, CREAM, 1.9);
    // zwei Schächte mit je zwei Trommelwerfern
    const drum = (x, z0, z1) => { const zc = (z0 + z1) / 2, L = z1 - z0, y = FL + 0.72; b.cylZ(0.1, L + 0.4, 8, GREY, x, y, zc);
      for (const zz of [z0 + 0.2, z1 - 0.2]) b.cyl(0.52, 0.52, 0.06, 12, DARK, x, y, zz, PI / 2, 0, 0);
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, mx = x + Math.cos(a) * 0.34, my = y + Math.sin(a) * 0.34; b.cylZ(0.12, L - 0.9, 8, MIS, mx, my, zc + 0.2); b.cyl(0.02, 0.12, 0.5, 8, 0x2a2c2e, mx, my, z0 + 0.25, -PI / 2, 0, 0); }
      b.box(0.3, y - FL - 0.4, 0.2, DARK, x, FL + (y - FL - 0.4) / 2, z0 + 0.5); b.box(0.3, y - FL - 0.4, 0.2, DARK, x, FL + (y - FL - 0.4) / 2, z1 - 0.5); };
    for (const [z0, z1] of [[-9.6, -2.0], [0.6, 8.2]]) for (const sx of [-1, 1]) drum(sx * 1.08, z0, z1);
    for (let z = -10.5; z < 9; z += 1.5) { b.box(0.08, 0.03, 0.08, LAMP, 0, top(z) - 0.04, z, 0, 0, 0, { basic: true }); if (Math.round(z * 2) % 3 === 0) b.box(0.3, 0.02, 0.05, RED, 0, FL + 0.02, z, 0, 0, 0, { basic: true }); }
    for (const sx of [-1, 1]) b.box(0.04, 0.04, 20, 0xc9a43a, sx * 0.42, FL + 0.85, -1.0);   // Handläufe
    b.disc(sec, 9.2, CREAM, 0.99);
    b.zone(-0.3, 0.3, -17.0, -14.8, FL, FL, top(-16) - FL);
    b.zone(-0.6, 0.6, -14.8, -11.3, FL, FL, top(-13) - FL);
    b.zone(-0.3, 0.3, -11.3, 9.0, FL, FL, top(0) - FL);
    const r = b.done();
    return Object.assign(r, { pilot, start: { x: 0, y: FL, z: -12.2, yaw: 0 }, hide: (c) => inBox(c, -2.5, 2.5, -1.9, 1.9, -27.2, 26.5) ? 'hull' : null });
  }

  const BUILDERS = { courier, bomber, gunship, galaxy, b2, airship, huey, blackhawk, bizjet, concorde, ju52, chinook, v280, tu160 };
  const has = (key) => !!BUILDERS[key];
  function build(key) { return BUILDERS[key] ? BUILDERS[key]() : null; }

  /* ----- Instrumentenbrett für die Ego-Perspektive aller übrigen Maschinen ----- */
  let dashTex = null;
  function dashTexture() {
    if (dashTex) return dashTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d');
    g.fillStyle = '#1c1f22'; g.fillRect(0, 0, 256, 80);
    for (let i = 0; i < 6; i++) {
      const x = 22 + i * 42, y = 40;
      g.fillStyle = '#0c0d0e'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill();
      g.strokeStyle = '#d8d2b8'; g.lineWidth = 1; for (let k = 0; k < 10; k++) { const a = -2.4 + k * 0.53; g.beginPath(); g.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); g.stroke(); }
      const a = -2.2 + ((i * 37) % 10) * 0.42; g.strokeStyle = '#f0e6c0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke();
    }
    g.fillStyle = '#c03a2a'; g.fillRect(6, 70, 8, 4); g.fillStyle = '#6fd38a'; g.fillRect(242, 70, 8, 4);
    // Abnutzung: Kratzer, abgegriffene Kanten, Klebeband mit Bleistiftnotiz, Schrauben, Staub
    let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (const [x, y] of [[3, 3], [252, 3], [3, 76], [252, 76], [128, 3], [128, 76]]) { g.fillStyle = '#5a5e60'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#0c0d0e'; g.fillRect(x, y - 1, 1, 3); }
    g.globalAlpha = 0.25; g.strokeStyle = '#c8c0a8'; for (let k = 0; k < 26; k++) { const x = rnd() * 256, y = rnd() * 80, a = rnd() * 6.3, l = 3 + rnd() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 0.18; g.fillStyle = '#8a8070'; for (let k = 0; k < 300; k++) g.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 80), 1, 1);
    g.globalAlpha = 1; g.fillStyle = '#c9bb8a'; g.save(); g.translate(176, 8); g.rotate(-0.06); g.fillRect(0, 0, 44, 9); g.fillStyle = '#3a3226'; g.font = '7px monospace'; g.fillText('FUEL L.WELL', 2, 7); g.restore();
    g.fillStyle = '#b8b0a0'; g.font = '6px monospace'; ['ALT', 'SPD', 'HDG', 'VSI', 'FUEL', 'OIL'].forEach((t, i) => g.fillText(t, 14 + i * 42, 66));
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 78, 256, 2);
    dashTex = new THREE.CanvasTexture(c); dashTex.magFilter = THREE.NearestFilter; return dashTex;
  }
  // Cockpit für Maschinen ohne begehbares Interior: Wanne, Konsolen, Sitz, Knüppel, zwei Instrumentenreihen, gerahmte Kanzel
  const PIT = {
    prop: { cw: 0.44, S: -0.4, top: 0.3, kind: 'bubble', col: 0x3a3f34 },
    biplane: { cw: 0.4, S: -0.28, top: 0, kind: 'open', col: 0x4a3a2a },
    jet: { cw: 0.46, S: -0.36, top: 0.3, kind: 'bubble', col: 0x3c4246, hud: true },
    stealth: { cw: 0.48, S: -0.34, top: 0.26, kind: 'frame', col: 0x26292c, hud: true },
    sr71: { cw: 0.45, S: -0.3, top: 0.24, kind: 'frame', col: 0x26292c, roof: true },
    wyvern: { cw: 0.46, S: -0.34, top: 0.28, kind: 'bubble', col: 0x202326, hud: true },
    tiger: { cw: 0.46, S: -0.5, top: 0.42, kind: 'bubble', col: 0x343a30, heli: true },
    a10: { cw: 0.5, S: -0.36, top: 0.36, kind: 'bubble', col: 0x4e545a, hud: true, seat: 0x3a3e30 },
    u2: { cw: 0.44, S: -0.3, top: 0.3, kind: 'bubble', col: 0x1e2024, yoke: true, seat: 0x5a5a48 },
    cessna: { cw: 0.58, S: -0.42, top: 0.34, kind: 'cabin', col: 0x5c5f62, yoke: true }
  };
  function dash(model, key) {
    const e = model.eye, g = new THREE.Group(), C = PIT[key] || { cw: 0.5, S: -0.4, top: 0.32, kind: 'bubble', col: 0x3a3f44, heli: ['huey', 'blackhawk'].includes(key) };
    g.position.set(e[0], e[1], e[2]);
    const cw = C.cw, S = C.S, FL = -1.05, Z0 = -0.88, Z1 = 0.72;
    const L = (c, k, tx) => { const t = tx === 0 ? null : wornTex(tx || 'metal'), m = new THREE.MeshLambertMaterial({ color: new THREE.Color(c).multiplyScalar(t ? 1.12 : 1), emissive: new THREE.Color(c).multiplyScalar((k === undefined ? 0.35 : k) * (t ? 1.12 : 1)), fog: false, map: t, emissiveMap: t }); DM.push(m); return m; };
    const B = (c) => { const m = new THREE.MeshBasicMaterial({ color: c, fog: false }); DM.push(m); return m; };
    const wall = L(C.col), dark = L(0x1c1f22, 0.4), rail = L(new THREE.Color(C.col).multiplyScalar(1.35).getHex()), frameM = L(0x16181a, 0.3), seatM = L(C.seat || 0x4a3a2e, 0.35, 'fab'), floorM = L(0x2a2d2f, 0.4, 'floor');
    const nonIdx = (geo) => projUV(geo.toNonIndexed(), 2.2);
    const box = (w, h, d, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(nonIdx(new THREE.BoxGeometry(w, h, d)), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
    const cyl = (r, h, m, x, y, z, rx, rz) => { const o = new THREE.Mesh(nonIdx(new THREE.CylinderGeometry(r, r, h, 8)), m); o.position.set(x, y, z); o.rotation.set(rx || 0, 0, rz || 0); g.add(o); return o; };
    // Wanne: Seitenwände, Süllrand, Boden
    for (const sx of [-1, 1]) {
      box(0.05, S - FL, Z1 - Z0, wall, sx * cw, (S + FL) / 2, (Z0 + Z1) / 2);
      box(0.1, 0.05, Z1 - Z0, rail, sx * (cw - 0.02), S + 0.02, (Z0 + Z1) / 2);
      // Seitenkonsolen mit Schaltern
      box(0.16, 0.1, 0.75, dark, sx * (cw - 0.11), S - 0.16, 0.0);
      for (let k = 0; k < 5; k++) box(0.025, 0.02, 0.025, B([0xd8d0b0, 0xc03a2a, 0x6fd38a, 0xd8d0b0, 0xf0c060][(k + (sx > 0 ? 2 : 0)) % 5]), sx * (cw - 0.11 + (k % 2 ? 0.04 : -0.04)), S - 0.1, -0.28 + k * 0.13);
    }
    box(2 * cw, 0.04, Z1 - Z0, floorM, 0, FL, (Z0 + Z1) / 2);
    box(2 * cw + 0.1, S - FL + 0.06, 0.05, wall, 0, (S + FL) / 2 + 0.03, Z1 + 0.02);   // Rückwand unter der Kanzel: keine Lücke nach hinten
    box(2 * cw + 0.1, 0.05, 0.3, wall, 0, FL - 0.02, Z0 + 0.1);   // Fußraum vorn zu
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) box(0.035, S - FL - 0.04, 0.04, rail, sx * (cw - 0.035), (S + FL) / 2, Z0 + 0.25 + k * (Z1 - Z0 - 0.4) / 2);   // Spanten
    { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), B(0xb8a77a)); pl.position.set(cw * 0.55, S - 0.02, -0.795); g.add(pl); }   // Typenschild
    { const pkt = box(0.3, 0.22, 0.03, L(0x3a3228, 0.35, 'fab'), -cw + 0.04, (S + FL) / 2, 0.2, 0, PI / 2); pkt.position.x = -cw + 0.035; }   // Kartentasche
    { const th = box(0.06, 0.2, 0.06, L(0x6a5a3a), cw - 0.06, FL + 0.12, 0.35); th.rotation.z = 0.1; }   // Thermoskanne
    // Gashebel links, Knüppel oder Steuerhorn
    box(0.03, 0.16, 0.03, L(0x55595c), -(cw - 0.11), S - 0.05, -0.05, 0.35); box(0.045, 0.035, 0.035, L(0x2a2c2e), -(cw - 0.11), S + 0.03, -0.08); box(0.012, 0.012, 0.012, B(0x9a3a2a), -(cw - 0.11), S + 0.052, -0.08);
    if (C.yoke) { for (const sx of [-1, 1]) { cyl(0.025, 0.35, dark, sx * cw * 0.45, S - 0.12, -0.6, PI / 2); box(0.3, 0.035, 0.035, dark, sx * cw * 0.45, S - 0.12, -0.42); for (const s2 of [-1, 1]) box(0.035, 0.12, 0.035, dark, sx * cw * 0.45 + s2 * 0.14, S - 0.08, -0.42); } }
    else { cyl(0.018, 0.5, dark, 0, FL + 0.25, -0.38, 0.2); box(0.045, 0.12, 0.05, L(0x2a2a2a), 0, FL + 0.55, -0.43, 0.2); box(0.015, 0.015, 0.02, B(0xc03a2a), 0, FL + 0.62, -0.45); }
    // Sitz hinter dem Kopf
    box(0.52, 0.06, 0.5, seatM, C.yoke ? 0 : 0, FL + 0.3, 0.15); box(0.52, 0.85, 0.08, seatM, 0, FL + 0.75, 0.42, -0.12); box(0.32, 0.2, 0.08, seatM, 0, FL + 1.3, 0.48, -0.12);
    for (const sx of [-1, 1]) box(0.05, 0.62, 0.02, L(0x5a4a2a, 0.35, 'fab'), sx * 0.14, FL + 0.95, 0.375, -0.12);   // Gurte
    // Instrumentenbrett: zwei Reihen, Blendschutz darüber
    const pw = 2 * cw - 0.08, ph = pw / 3.2, PT = S + 0.17, py = PT - ph / 2;
    const pmat = new THREE.MeshBasicMaterial({ map: dashTexture(), color: 0xbdbdbd, fog: false }); DM.push(pmat);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), pmat); p1.position.set(0, py, -0.7); p1.rotation.x = -0.3; g.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(pw * 0.8, ph * 0.8), pmat); p2.position.set(0, py - ph * 0.92, -0.67); p2.rotation.x = -0.1; g.add(p2);
    box(pw + 0.04, PT - FL, 0.1, dark, 0, (PT + FL) / 2, -0.8);
    box(2 * cw, 0.05, 0.3, dark, 0, PT + 0.04, -0.83); box(2 * cw, 0.04, 0.03, rail, 0, PT + 0.04, -0.68);
    if (C.hud) { const hud = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.17), new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false })); hud.position.set(0, PT + 0.15, -0.74); hud.rotation.x = 0.4; g.add(hud); for (const sx of [-1, 1]) box(0.015, 0.17, 0.015, frameM, sx * 0.11, PT + 0.14, -0.76, 0.4); }
    // Kanzel
    const glass = glassMat();
    if (C.kind === 'open') {
      const ws = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), glass); ws.position.set(0, PT + 0.13, -0.95); ws.rotation.x = 0.35; ws.renderOrder = 4; g.add(ws);
      box(0.45, 0.025, 0.025, frameM, 0, PT + 0.22, -0.92, 0.35);
      for (const sx of [-1, 1]) box(0.08, 0.08, Z1 - Z0, L(0x3a2a1c), sx * cw, S + 0.05, (Z0 + Z1) / 2);   // gepolsterter Rand
    } else if (C.kind === 'cabin') {
      const R = C.top;
      box(2 * cw + 0.08, 0.06, Z1 - Z0 + 0.1, wall, 0, R + 0.03, (Z0 + Z1) / 2 + 0.05);   // Dach
      const ws = new THREE.Mesh(new THREE.PlaneGeometry(2 * cw, Math.hypot(R - S - 0.12, 0.3)), glass); ws.position.set(0, (R + S + 0.12) / 2, -0.88 + 0.15); ws.rotation.x = Math.atan2(0.3, R - S - 0.12); ws.renderOrder = 4; g.add(ws);
      for (const sx of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.PlaneGeometry(0.95, R - S), glass); side.position.set(sx * cw, (R + S) / 2, -0.25); side.rotation.y = PI / 2; side.renderOrder = 4; g.add(side);
        box(0.05, Math.hypot(R - S - 0.12, 0.3), 0.05, frameM, sx * cw, (R + S + 0.12) / 2, -0.73, Math.atan2(0.3, R - S - 0.12));   // A-Säule
        box(0.06, R - S, 0.08, frameM, sx * cw, (R + S) / 2, 0.24);   // B-Säule
        box(0.05, 0.05, 1.1, frameM, sx * cw, S + 0.02, -0.3);
      }
      box(0.04, R - S - 0.1, 0.04, frameM, 0, (R + S + 0.12) / 2, -0.73, Math.atan2(0.3, R - S - 0.12));   // Mittelsteg
      box(2 * cw, R - S, 0.05, wall, 0, (R + S) / 2, Z1);
    } else {
      const ry = C.top - S, hold = new THREE.Group(); hold.position.set(0, S, 0); hold.scale.set(1, ry / cw, 1); g.add(hold);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(cw, cw, Z1 - Z0, 20, 1, true, PI / 2, PI), glass); tube.rotation.x = PI / 2; tube.position.z = (Z0 + Z1) / 2; tube.renderOrder = 4; hold.add(tube);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(cw, 20, 0, PI), glass); cap.position.z = Z0; cap.renderOrder = 4; hold.add(cap);
      const back = new THREE.Mesh(new THREE.CircleGeometry(cw, 20, 0, PI), C.kind === 'frame' ? wall : glass); back.position.z = Z1; back.renderOrder = 4; hold.add(back);
      const th = C.kind === 'frame' ? 0.035 : 0.022, arches = C.kind === 'frame' ? [Z0, -0.55, -0.15, 0.3, Z1] : [Z0, -0.5, Z1];
      for (const z of arches) { const a = new THREE.Mesh(new THREE.TorusGeometry(cw, th, 4, 20, PI), frameM); a.position.z = z; hold.add(a); }
      if (C.kind === 'frame') { box(0.05, 0.04, Z1 - Z0, frameM, 0, C.top, (Z0 + Z1) / 2); }
      if (C.roof) { const r = new THREE.Mesh(new THREE.CylinderGeometry(cw * 1.005, cw * 1.005, Z1 + 0.45, 20, 1, true, PI * 0.75, PI * 0.5), wall); r.material = r.material.clone(); r.material.side = THREE.DoubleSide; r.rotation.x = PI / 2; r.position.z = (Z1 - 0.45) / 2; hold.add(r); }
      if (C.heli) for (const sx of [-1, 1]) { const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.3), glass); ch.position.set(sx * (cw - 0.22), FL + 0.02, -0.55); ch.rotation.x = -PI / 2; ch.renderOrder = 4; g.add(ch); }
    }
    g.traverse((o) => { o.frustumCulled = false; });
    g.visible = false; return g;
  }
  const WPN = { mg: { cd: 0.075, dmg: 11, spread: 7 }, g25: { cd: 0.05, dmg: 10, spread: 9 }, g40: { cd: 0.55, dmg: 55, shell: true, rad: 12 }, g105: { cd: 2.2, dmg: 260, shell: true, rad: 32 } };
  return { has, build, dash, WPN, glassMat, setLights, wornTex, projUV };
})();
