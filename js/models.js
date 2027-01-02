'use strict';
/* FLEW BY – Low-Poly-Modelle: Flugzeuge, Flughäfen, Ziele, das Wesen */
const Models = (function () {
  function hash2(x, z, sd) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((sd | 0) + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
  }
  const lam = (c, ex) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, ex || {}));
  const bas = (c, ex) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, ex || {}));
  function mesh(geo, mat, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0);
    return m;
  }
  const box = (w, h, d, mat, x, y, z, rx, ry, rz) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  // Zylinder entlang Z, vorne (−Z) Radius rF, hinten (+Z) Radius rB
  function cylZ(rF, rB, len, seg, mat, x, y, z) {
    const g = new THREE.CylinderGeometry(rB, rF, len, seg); g.rotateX(Math.PI / 2);
    return mesh(g, mat, x, y, z);
  }
  function wheel(r, w, mat, x, y, z) {
    const dk = mat && mat.color && !mat.isMeshBasicMaterial && (mat.color.r * 0.3 + mat.color.g * 0.59 + mat.color.b * 0.11) < 0.25;
    if (!dk || r < 0.12) { const g = new THREE.CylinderGeometry(r, r, w, 10); g.rotateZ(Math.PI / 2); const o = mesh(g, mat, x, y, z); o.userData.tyre = true; return o; }
    // Reifen: gerundete Lauffläche mit Profil, eingesetzte Felge, Nabe, Bremsscheibe
    const pts = [[r * 0.62, -w / 2], [r * 0.9, -w / 2], [r * 0.98, -w * 0.38], [r, -w * 0.14], [r, w * 0.14], [r * 0.98, w * 0.38], [r * 0.9, w / 2], [r * 0.62, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
    const tg = new THREE.LatheGeometry(pts, 14); tg.rotateZ(Math.PI / 2);
    const o = mesh(tg, tyreMat(), x, y, z); o.userData.tyre = true;
    const hg = new THREE.CylinderGeometry(r * 0.64, r * 0.64, w * 0.86, 10); hg.rotateZ(Math.PI / 2); { const hm = mesh(hg, hubMat()); hm.userData.ultKeep = true; o.add(hm); }
    const ng = new THREE.CylinderGeometry(r * 0.2, r * 0.26, w * 1.02, 8); ng.rotateZ(Math.PI / 2); { const nm = mesh(ng, hubDark()); nm.userData.ultKeep = true; o.add(nm); }
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; const bo = mesh(new THREE.BoxGeometry(w * 0.9, r * 0.07, r * 0.07), hubDark(), 0, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); bo.userData.ultKeep = true; o.add(bo); }   // Radbolzen
    return o;
  }
  function propeller(n, rad, mat, w) {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const b = box(w || 0.34, rad, 0.1, mat, 0, rad / 2, 0);
      const holder = new THREE.Group(); holder.rotation.z = i * Math.PI * 2 / n; holder.add(b); g.add(holder);
    }
    return g;
  }

  /* ---------- Propellerflugzeug (Skyraider-artig) ---------- */

  /* ---------- Jet (Phantom-artig) ---------- */

  /* ---------- Bomber (B-17-artig) ---------- */

  /* ---------- Doppeldecker ---------- */

  /* ---------- Hilfen für bessere Formen ---------- */
  const lamD = (c, ex) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true, side: THREE.DoubleSide }, ex || {}));
  // Drehkörper entlang Z (Punkte: [Radius, z], Nase bei kleinem z)
  function lathe(pts, seg, mat, x, y, z) {
    mat.side = THREE.DoubleSide;
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, mat); m.position.set(x || 0, y || 0, z || 0); return m;
  }
  // Konischer Flügel (rechte Seite, von x=0 bis x=span)
  function wingGeo(span, rc, tc, t, sweep, dih) {
    const v = [0, t / 2, -rc / 2, 0, t / 2, rc / 2, span, dih + t * 0.3, -tc / 2 + sweep, span, dih + t * 0.3, tc / 2 + sweep,
      0, -t / 2, -rc / 2, 0, -t / 2, rc / 2, span, dih - t * 0.3, -tc / 2 + sweep, span, dih - t * 0.3, tc / 2 + sweep];
    const idx = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3, 2, 3, 7, 2, 7, 6];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function wingPair(grp, span, rc, tc, t, sweep, dih, mat, x, y, z, rz) {
    const geo = wingGeo(span, rc, tc, t, sweep, dih);
    const r = new THREE.Mesh(geo, mat); r.position.set(x, y, z); r.rotation.z = rz || 0;
    const l = new THREE.Mesh(geo, mat); l.position.set(-x, y, z); l.scale.x = -1; l.rotation.z = -(rz || 0);
    grp.add(r, l); return [r, l];
  }
  function fin(grp, span, rc, tc, t, sweep, mat, x, y, z, cant) {
    const m = new THREE.Mesh(wingGeo(span, rc, tc, t, sweep, 0), mat);
    m.rotation.z = Math.PI / 2 - (cant || 0); m.position.set(x, y, z); grp.add(m); return m;
  }
  // Einziehfahrwerk: Teil markieren, damit das Spiel es nach dem Start einfahren kann
  function gearAdd(g, m) { m.userData.gear = true; g.add(m); return m; }
  // sitzender Schütze: Helm, Visier, Oberkörper, Arme zur Waffe
  function gunnerFig(x, y, z, ry, suit) {
    const f = new THREE.Group(), cl = lam(suit || 0x3c4436), hel = lam(0x2a302a), vis = bas(0x1a1d20); f.userData.fig = true;
    f.add(box(0.5, 0.62, 0.36, cl, 0, 0.3, 0)); f.add(box(0.44, 0.34, 0.5, cl, 0, -0.08, -0.1));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 5), hel); h.position.set(0, 0.78, 0); f.add(h);
    f.add(box(0.3, 0.1, 0.06, vis, 0, 0.76, -0.2));
    for (const sx of [-1, 1]) f.add(box(0.12, 0.12, 0.5, cl, sx * 0.24, 0.42, -0.28, -0.3, 0, 0));
    f.position.set(x, y, z); f.rotation.y = ry || 0; return f;
  }
  const roundel = (r, mat, x, y, z, rotZ) => { const g = new THREE.CylinderGeometry(r, r, 0.05, 10); if (rotZ) g.rotateZ(Math.PI / 2); return mesh(g, mat, x, y, z); };

  /* ---------- Propellerflugzeug (Skyraider-artig) ---------- */
  function buildProp() {
    const g = new THREE.Group();
    const body = lamD(0x55624f), dark = lam(0x2a2f34), glass = lam(0x9fc4dc, { transparent: true, opacity: 0.65 }), accent = lam(0xc4b050), under = lam(0x8a9487), white = lam(0xdadfe2), blue = lam(0x2d4a7a);
    g.add(lathe([[0.15, -5.9], [1.0, -5.75], [1.42, -5.2], [1.5, -4.4], [1.32, -3.4], [1.2, -2], [1.06, 0], [0.9, 2], [0.62, 4], [0.4, 5.6], [0.2, 6.2]], 10, body));
    g.add(lathe([[1.0, -5.78], [1.46, -5.3], [1.52, -5.0], [1.0, -5.0]], 10, accent));
    const sp = new THREE.ConeGeometry(0.58, 1.4, 8); sp.rotateX(-Math.PI / 2); g.add(mesh(sp, dark, 0, 0, -6.5));
    const prop = propeller(4, 3.5, dark, 0.42); prop.position.set(0, 0, -5.95); g.add(prop);
    // Flügel (verjüngt, mit Knick)
    wingPair(g, 7.9, 4.0, 2.0, 0.5, 0.35, 0.45, body, 0.0, -0.5, -0.2);
    wingPair(g, 1.0, 1.3, 1.3, 0.35, 0, 0, accent, 7.7, -0.05, 0.45, 0.06);
    for (const sx of [-1, 1]) {
      g.add(roundel(0.9, blue, sx * 5.4, -0.02, 0.0)); g.add(roundel(0.45, white, sx * 5.4, 0.0, 0.0));
      g.add(box(2.4, 0.06, 0.5, dark, sx * 5.2, -0.62, 1.05));
      g.add(cylZ(0.26, 0.2, 1.7, 6, dark, sx * 2.8, -1.0, -0.4)); g.add(box(0.1, 0.35, 0.3, dark, sx * 2.8, -0.78, -0.4));
      g.add(box(0.3, 0.1, 0.4, bas(0xfff0b0), sx * 3.3, -0.4, -2.0));
      g.add(cylZ(0.07, 0.07, 1.4, 4, dark, sx * 4.3, -0.4, -1.8));
      g.add(box(0.25, 0.3, 0.7, dark, sx * 1.45, -0.2, -4.2));
      gearAdd(g, box(0.16, 1.45, 0.2, dark, sx * 1.8, -1.15, -0.7, 0, 0, sx * 0.08)); gearAdd(g, wheel(0.6, 0.36, dark, sx * 1.9, -1.55, -0.7));
      gearAdd(g, box(0.05, 1.0, 1.0, body, sx * 1.95, -1.1, -0.7));
    }
    for (const z of [3.2, 3.7, 4.2]) { const r = 1.06 - (z / 6) * 0.5 + 0.04; g.add(cylZ(r, r, 0.3, 10, white, 0, 0, z)); }
    g.add(cylZ(0.42, 0.3, 3.2, 7, under, 0, -1.1, -0.4)); g.add(box(0.15, 0.4, 0.6, dark, 0, -0.8, -0.4));
    // Leitwerk
    wingPair(g, 2.7, 2.0, 1.0, 0.18, 0.4, 0, body, 0, 0.3, 4.9);
    fin(g, 2.5, 2.3, 1.0, 0.22, 1.0, body, 0, 0.45, 4.9);
    g.add(box(0.26, 1.1, 0.7, accent, 0, 2.6, 6.0, 0.3, 0, 0));
    g.add(box(0.05, 1.0, 0.05, dark, 0, 1.45, 1.9));
    gearAdd(g, box(0.12, 0.7, 0.12, dark, 0, -0.5, 5.4)); gearAdd(g, wheel(0.25, 0.18, dark, 0, -0.95, 5.4));
    // Kanzel
    const can = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), glass); can.scale.set(0.78, 0.78, 1.9); can.position.set(0, 1.0, 0.3); g.add(can);
    g.add(box(0.1, 0.8, 0.1, dark, 0, 1.0, -0.3)); g.add(box(0.8, 0.12, 1.4, dark, 0, 0.55, 0.4));
    return { group: g, props: [prop], propSpeed: 38, gearY: 2.15, afterburner: null, radius: 8, camDist: 24, camUp: 7, eye: [0, 1.5, -1.5] };
  }

  /* ---------- Doppeldecker (Weltkriegs-Stil): Umlaufmotor mit Haube, gestaffelte Flügel mit runden Enden, Baldachin- und Flügelstreben, Spanndrähte ---------- */
  function buildBiplane() {
    const g = new THREE.Group();
    const wood = lamD(0x6b5038), fabric = lamD(0xc2b48a), rib = lam(0xd3c79f), red = lamD(0x9a2f2f), dark = lam(0x26292c), metal = lam(0x8a9096), leather = lam(0x4a3426), tan = lam(0xd8cda4);
    const glass = new THREE.MeshLambertMaterial({ color: 0xa9c6d6, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    // waagerechte Platte aus einem Grundriss [[x, z]], Dicke t, Unterseite bei y
    const hPlate = (pts, t, mat, x, y, z, bevel) => {
      const s = new THREE.Shape(); s.moveTo(pts[0][0], -pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], -pts[i][1]);
      const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 1 }); geo.rotateX(-Math.PI / 2);
      return mesh(geo, mat, x || 0, y || 0, z || 0);
    };
    // Grundriss mit abgerundeten Ecken an der Außenkante (x = x0 … x1, Profiltiefe c)
    const roundTip = (x0, x1, c, r, steps) => {
      const p = [[x0, -c / 2], [x1 - r, -c / 2]];
      for (let i = 1; i <= steps; i++) { const a = -Math.PI / 2 + i / steps * Math.PI; p.push([x1 - r + Math.cos(a) * r, Math.sin(a) * (c / 2 - 0.0) * (1 - 0.0) ]); }
      p.push([x1 - r, c / 2]); p.push([x0, c / 2]); return p;
    };
    // Flügel einer Seite: Stoff innen, rotes Randstück außen, Rippenlinien
    const wing = (sx, span, c, y, z, dih) => {
      const w = new THREE.Group(), TIP = 1.0;
      w.add(hPlate([[0, -c / 2], [span - TIP, -c / 2], [span - TIP, c / 2], [0, c / 2]], 0.18, fabric, 0, -0.09, 0, 0.04));
      w.add(hPlate(roundTip(span - TIP, span, c, c / 2, 8), 0.18, red, 0, -0.09, 0, 0.04));
      for (let x = 0.7; x < span - TIP; x += 0.62) w.add(box(0.05, 0.03, c * 0.96, rib, x, 0.13, 0));
      w.add(box(span - TIP - 0.3, 0.03, 0.05, rib, (span - TIP) / 2 + 0.15, 0.13, -c / 2 + 0.25));
      w.position.set(0, y, z); w.rotation.z = sx * dih; if (sx < 0) w.scale.x = -1; g.add(w); return w;
    };
    // Rumpf: abgerundeter Kasten, vorn rund für die Motorhaube
    const ST = [[-3.75, 0.98, 0.98, 0.98, 0], [-2.9, 0.88, 0.88, 0.86, 0.02], [-1.5, 0.76, 0.8, 0.78, 0.04], [0.2, 0.68, 0.74, 0.72, 0.05], [1.8, 0.52, 0.6, 0.58, 0.1], [3.4, 0.36, 0.46, 0.42, 0.15], [5.0, 0.18, 0.32, 0.26, 0.2], [5.75, 0.05, 0.22, 0.16, 0.22]];
    g.add(seLoft(ST, 16, wood, 2.6));
    for (const sx of [-1, 1]) g.add(seBand(ST, 2.6, sx, -0.12, 0.08, -3.6, 5.5, red));            // roter Rumpfstreifen
    // Umlaufmotor in offener Haube
    g.add(lathe([[0.82, -4.75], [1.02, -4.6], [1.1, -4.2], [1.06, -3.75], [0.98, -3.6]], 14, metal));
    g.add(cylZ(0.84, 0.84, 0.1, 14, dark, 0, 0, -4.66));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(box(0.22, 0.22, 0.42, lam(0x5b5f63), Math.cos(a) * 0.6, Math.sin(a) * 0.6, -4.55)); }
    const prop = propeller(2, 3.05, wood, 0.4); prop.position.set(0, 0, -4.95); g.add(prop);
    g.add(mesh(new THREE.SphereGeometry(0.26, 8, 6), metal, 0, 0, -4.95));
    // Zwillings-MG auf dem Rumpfrücken mit Buckel
    g.add(box(0.9, 0.16, 1.7, wood, 0, 0.82, -1.9));
    for (const sx of [-1, 1]) { g.add(cylZ(0.1, 0.1, 1.7, 6, dark, sx * 0.24, 0.98, -2.1)); g.add(cylZ(0.04, 0.04, 0.5, 4, dark, sx * 0.24, 0.98, -3.15)); }
    // Cockpit: Lederrand, Pilot mit Fliegerhaube und Brille, kleine Windschutzscheibe, Kopfstütze
    g.add(box(0.76, 0.06, 1.05, dark, 0, 0.78, 0.4));
    for (const [w, d, x, z] of [[0.86, 0.1, 0, -0.14], [0.86, 0.1, 0, 0.94], [0.1, 1.08, -0.43, 0.4], [0.1, 1.08, 0.43, 0.4]]) g.add(box(w, 0.1, d, leather, x, 0.82, z));
    g.add(box(0.5, 0.36, 0.04, glass, 0, 1.0, -0.25, -0.35, 0, 0));
    g.add(mesh(new THREE.SphereGeometry(0.27, 8, 6), leather, 0, 1.12, 0.45));
    g.add(box(0.42, 0.1, 0.12, lam(0x8fb7c9), 0, 1.15, 0.2));
    g.add(box(0.12, 0.08, 0.5, tan, 0, 1.0, 0.65));                                          // Schal
    g.add(box(0.3, 0.2, 1.3, wood, 0, 0.72, 1.55, -0.12, 0, 0));                                 // Kopfstütze, fällt nach hinten ab
    // Flügel: oberer nach vorn gestaffelt, unterer mit V-Stellung
    const TY = 2.05, TZ = -1.5, LY = -0.58, LZ = -0.75, BX = 4.75;
    for (const sx of [-1, 1]) {
      wing(sx, 6.6, 2.4, TY, TZ, 0);
      wing(sx, 6.0, 2.15, LY, LZ, 0.045);
      g.add(roundel(0.78, red, sx * 4.0, TY + 0.11, TZ)); g.add(roundel(0.42, tan, sx * 4.0, TY + 0.12, TZ));
      const ly = LY + BX * 0.045;
      // Flügelstreben (ein Feld je Seite) und Baldachinstreben
      g.add(strut(new THREE.Vector3(sx * BX, ly, LZ - 0.75), new THREE.Vector3(sx * BX, TY, TZ - 0.75), 0.08, wood));
      g.add(strut(new THREE.Vector3(sx * BX, ly, LZ + 0.7), new THREE.Vector3(sx * BX, TY, TZ + 0.7), 0.08, wood));
      g.add(strut(new THREE.Vector3(sx * 0.42, 0.72, -2.4), new THREE.Vector3(sx * 0.65, TY, TZ - 0.75), 0.06, dark));
      g.add(strut(new THREE.Vector3(sx * 0.42, 0.72, -1.1), new THREE.Vector3(sx * 0.65, TY, TZ + 0.7), 0.06, dark));
      // Spanndrähte über Kreuz im Feld und zur Rumpfwurzel
      for (const dz of [-0.4, 0.35]) {
        g.add(strut(new THREE.Vector3(sx * 0.7, LY + 0.05, LZ + dz), new THREE.Vector3(sx * BX, TY, TZ + dz), 0.022, dark));
        g.add(strut(new THREE.Vector3(sx * 0.7, TY, TZ + dz), new THREE.Vector3(sx * BX, ly + 0.05, LZ + dz), 0.022, dark));
      }
      // Fahrwerk: V-Streben, Achse, bespannte Räder
      g.add(strut(new THREE.Vector3(sx * 0.45, -0.68, -2.45), new THREE.Vector3(sx * 1.15, -1.62, -1.75), 0.07, wood));
      g.add(strut(new THREE.Vector3(sx * 0.45, -0.68, -1.05), new THREE.Vector3(sx * 1.15, -1.62, -1.75), 0.07, wood));
      g.add(wheel(0.62, 0.2, dark, sx * 1.35, -1.62, -1.75)); g.add(wheel(0.5, 0.22, tan, sx * 1.35, -1.62, -1.75));
    }
    g.add(box(2.7, 0.07, 0.07, dark, 0, -1.62, -1.75));
    g.add(box(2.4, 0.12, 0.3, wood, 0, -1.58, -1.75));                                         // Achsverkleidung (kleiner Hilfsflügel)
    // Leitwerk: runde Höhenflosse, kommaförmiges Seitenruder
    { const p = [[0, 4.45]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; p.push([1.05 + Math.sin(a) * 1.05, 5.0 - Math.cos(a) * 0.62]); } p.push([0, 5.75]);
      for (const sx of [-1, 1]) { const m = hPlate(p.map(([x, z]) => [x, z]), 0.1, fabric, 0, 0.18, 0, 0.02); if (sx < 0) m.scale.x = -1; g.add(m); } }
    { const s = new THREE.Shape(); s.moveTo(4.65, 0.25); s.lineTo(5.05, 0.25); s.quadraticCurveTo(5.15, 1.75, 5.4, 1.85); s.quadraticCurveTo(6.25, 1.85, 6.2, 0.9); s.quadraticCurveTo(6.15, 0.1, 5.75, 0.0); s.lineTo(4.65, 0.25);
      const fg = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); fg.rotateY(-Math.PI / 2); g.add(mesh(fg, red, 0.05, 0, 0)); }
    g.add(box(0.12, 0.5, 0.5, tan, 0, 1.05, 5.72));
    g.add(strut(new THREE.Vector3(0, -0.2, 4.9), new THREE.Vector3(0, -0.62, 5.25), 0.06, wood));   // Schleifsporn
    return { group: g, props: [prop], propSpeed: 46, gearY: 2.25, afterburner: null, radius: 7, camDist: 22, camUp: 6, eye: [0, 1.45, 0.3] };
  }

  /* ---------- Jet (Phantom-artig): hängende Radarnase, lange Tandemkanzel, Rechteck-Einläufe mit Splitterplatten, Knickflügel mit Sägezahn, Höhenruder mit negativer V-Stellung ---------- */
  function buildJet() {
    const g = new THREE.Group();
    const body = lamD(0x8b949a), white = lamD(0xd6d9dc), dark = lam(0x24282c), lt = lam(0xc3c8cc), radome = lam(0x4a4f54), metal = lam(0x5b6168), star = lam(0x2d4a7a), band = lam(0x2f4f6e), yellow = lam(0xc9a43a);
    const glass = new THREE.MeshLambertMaterial({ color: 0x9cbccd, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
    const N = 2.4, ST = [[-6.7, 0.66, 0.62, 0.62, -0.1], [-5.6, 0.8, 0.9, 0.74, -0.06], [-4.4, 0.9, 1.12, 0.85, 0], [-2.6, 0.98, 1.18, 0.95, 0], [0.2, 1.0, 1.08, 1.0, 0],
      [3.2, 0.95, 0.95, 0.95, 0], [5.6, 0.85, 0.78, 0.85, 0.05], [7.6, 0.7, 0.6, 0.7, 0.12], [9.2, 0.5, 0.45, 0.45, 0.2], [11.0, 0.22, 0.28, 0.16, 0.3]];
    g.add(seLoft(ST, 18, body, N));
    g.add(seShell(ST, N, -6.6, 10.8, Math.PI + 0.45, Math.PI * 2 - 0.45, white, 1.005));            // helle Unterseite
    g.add(seShell(ST, N, -6.68, -5.45, 0.75, Math.PI - 0.75, dark, 1.012));                          // Blendschutz vor der Kanzel
    // hängende Radarnase: gleiche Querschnittsform wie der Rumpf, nahtlos angesetzt
    g.add(seLoft([[-10.65, 0.03, 0.03, 0.03, -0.5], [-10.0, 0.27, 0.26, 0.27, -0.44], [-9.0, 0.47, 0.45, 0.47, -0.34], [-7.8, 0.6, 0.56, 0.58, -0.2], ST[0]], 18, radome, N, true));
    g.add(cylZ(0.03, 0.03, 1.0, 4, dark, 0, -0.5, -11.1));
    // lange Tandemkanzel mit Rahmen, Rückenlinie dahinter
    g.add(seLoft([[-5.65, 0.12, 0.04, 0.02, 0.92], [-5.2, 0.5, 0.36, 0.02, 0.96], [-4.3, 0.6, 0.56, 0.02, 1.02], [-3.0, 0.62, 0.56, 0.02, 1.06], [-1.6, 0.6, 0.52, 0.02, 1.06], [-0.6, 0.52, 0.38, 0.02, 1.06], [0.25, 0.42, 0.22, 0.02, 1.05]], 14, glass, 2.2));
    for (const [z, w, h, y] of [[-4.95, 0.52, 0.4, 0.97], [-3.4, 0.6, 0.54, 1.04], [-1.7, 0.58, 0.5, 1.06]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 4, 14, Math.PI), dark); r.scale.set(w, h, 1); r.position.set(0, y, z); g.add(r); }
    g.add(seLoft([[0.1, 0.44, 0.24, 0.02, 1.04], [3.2, 0.4, 0.18, 0.02, 0.98], [6.6, 0.28, 0.1, 0.02, 0.78], [7.4, 0.12, 0.04, 0.02, 0.7]], 10, body, 2.2));
    // Einläufe: Kanäle seitlich, laufen zu den Triebwerken zusammen
    const props = [];
    for (const sx of [-1, 1]) {
      g.add(seLoft([[-4.45, 0.58, 0.86, 0.9, -0.15, sx * 1.55], [-1.0, 0.64, 0.86, 0.95, -0.15, sx * 1.55], [2.6, 0.6, 0.72, 0.86, -0.2, sx * 1.45], [5.8, 0.58, 0.58, 0.66, -0.32, sx * 1.05], [8.6, 0.6, 0.54, 0.58, -0.42, sx * 0.66]], 14, body.clone(), 2.6));
      g.add(box(1.0, 1.6, 0.08, dark, sx * 1.58, -0.18, -4.4));                                   // Einlauföffnung
      g.add(box(0.06, 1.85, 2.3, lt, sx * 0.98, -0.12, -4.25));                                   // Splitterplatte
      g.add(box(0.45, 0.05, 0.55, dark, sx * 1.6, 0.72, -2.7));                                   // Grenzschicht-Abluft
      g.add(roundel(0.5, star, sx * 2.2, 0.0, -0.6, true)); g.add(roundel(0.25, white, sx * 2.22, 0.0, -0.6, true));
      g.add(cylZ(0.14, 0.12, 2.6, 6, lt, sx * 0.9, -1.12, -0.8)); g.add(cylZ(0.14, 0.12, 2.6, 6, lt, sx * 0.9, -1.12, 3.4));   // halbversenkte Raketen
      g.add(cylZ(0.62, 0.6, 1.4, 10, metal, sx * 0.66, -0.42, 9.0)); g.add(cylZ(0.44, 0.44, 0.08, 10, bas(0xff7a28), sx * 0.66, -0.42, 9.72));
    }
    // Flügel: flaches Innenteil, Außenteil mit 12° V-Stellung, Sägezahn an der Knickstelle
    wingPair(g, 4.3, 6.2, 3.2, 0.42, 3.8, 0, body, 1.75, -0.55, 1.6);
    wingPair(g, 2.6, 3.3, 1.3, 0.24, 1.9, 0.55, body, 6.0, -0.47, 5.1);
    for (const sx of [-1, 1]) {
      g.add(box(0.3, 0.12, 0.5, body, sx * 6.05, -0.47, 3.25));                                   // Sägezahn
      g.add(roundel(0.55, star, sx * 4.6, -0.31, 3.3)); g.add(roundel(0.26, white, sx * 4.6, -0.29, 3.3));
      g.add(cylZ(0.34, 0.3, 4.4, 10, lt, sx * 4.4, -1.35, 1.6)); g.add(box(0.12, 0.6, 1.2, dark, sx * 4.4, -0.85, 1.4));   // Flügeltanks
      g.add(box(0.2, 0.12, 0.35, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 8.55, 0.12, 6.0));
      gearAdd(g, box(0.16, 1.4, 0.22, dark, sx * 2.7, -1.35, 2.6)); gearAdd(g, wheel(0.56, 0.36, dark, sx * 2.75, -2.24, 2.6)); gearAdd(g, box(0.06, 0.9, 1.1, body, sx * 2.95, -1.2, 2.6));
    }
    // Leitwerk: Pfeilflosse mit Band, Höhenruder mit negativer V-Stellung
    wingPair(g, 2.9, 2.5, 1.1, 0.2, 1.6, -1.2, body, 0.45, 0.6, 9.4);
    fin(g, 3.4, 4.2, 1.4, 0.28, 2.8, body, 0, 0.95, 7.6);
    for (const sx of [-1, 1]) { g.add(box(0.06, 0.55, 2.6, band, sx * 0.16, 2.6, 9.1, 0.0, 0, 0)); g.add(box(0.07, 0.12, 2.6, yellow, sx * 0.165, 2.95, 9.1)); }
    g.add(box(0.36, 0.5, 1.2, dark, 0, 4.25, 10.6)); g.add(box(0.36, 0.3, 0.4, bas(0xff2a1a, { fog: false }), 0, 4.45, 10.0));
    g.add(cylZ(0.44, 0.36, 4.6, 10, lt, 0, -1.48, 1.6)); g.add(box(0.14, 0.4, 1.0, dark, 0, -1.12, 1.6));                          // Rumpftank
    gearAdd(g, box(0.18, 1.4, 0.2, dark, 0, -1.4, -5.0)); gearAdd(g, wheel(0.4, 0.26, dark, -0.16, -2.4, -5.0)); gearAdd(g, wheel(0.4, 0.26, dark, 0.16, -2.4, -5.0));
    /* --- Details --- */
    // Schleudersitze mit Besatzung unter der Haube, Kanzelrahmen-Schienen
    for (const [z, y] of [[-4.2, 0.98], [-2.45, 1.05]]) {
      g.add(box(0.5, 0.75, 0.25, dark, 0, y + 0.2, z + 0.45)); g.add(box(0.36, 0.14, 0.2, lam(0xc9a43a), 0, y + 0.62, z + 0.5));
      g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), lam(0xd8dcd6), 0, y + 0.42, z + 0.15)); g.add(box(0.3, 0.1, 0.06, lam(0x1a2228), 0, y + 0.42, z - 0.05));
    }
    for (const sx of [-1, 1]) g.add(box(0.06, 0.06, 5.7, dark, sx * 0.6, 0.98, -2.6));
    g.add(box(0.06, 0.4, 0.06, dark, 0, 1.3, -3.4));                                              // Mittelsteg zwischen den Hauben
    g.add(box(0.22, 0.08, 0.4, dark, 0, 1.25, 1.6));                                              // Betankungsstutzen
    // Kanonenverkleidung unter der Nase (F-4E)
    g.add(seLoft([[-9.3, 0.05, 0.04, 0.05, -0.76], [-9.0, 0.2, 0.12, 0.18, -0.8], [-8.0, 0.26, 0.15, 0.24, -0.86], [-6.2, 0.27, 0.15, 0.25, -0.9], [-5.0, 0.22, 0.1, 0.18, -0.9], [-4.4, 0.05, 0.04, 0.04, -0.86]], 12, body.clone(), 2.4));
    g.add(cylZ(0.07, 0.07, 0.3, 6, dark, 0, -0.78, -9.35));
    for (const sx of [-1, 1]) g.add(box(0.05, 0.7, 1.2, body, sx * 0.22, -1.05, -5.0));            // Bugfahrwerksklappen
    // Klappen-, Querruder- und Vorflügellinien
    for (const sx of [-1, 1]) {
      g.add(box(3.4, 0.03, 0.06, dark, sx * 3.6, -0.32, 4.99, 0, -sx * 0.49, 0));
      g.add(box(4.6, 0.03, 0.06, dark, sx * 3.9, -0.32, 1.65, 0, -sx * 0.89, 0));
      g.add(box(0.06, 0.03, 0.75, dark, sx * 5.95, -0.32, 5.55));                                // Faltlinie
      g.add(box(0.14, 0.05, 0.7, lam(0x9cc79a), sx * 1.05, 0.55, -5.6));           // Formationslicht
      // Sidewinder an innerer Station
      g.add(box(0.1, 0.3, 1.4, dark, sx * 3.35, -0.88, 1.1));
      g.add(cylZ(0.08, 0.08, 2.6, 6, lt, sx * 3.35, -1.1, 1.1)); g.add(mesh(new THREE.ConeGeometry(0.08, 0.3, 6).rotateX(-Math.PI / 2), dark, sx * 3.35, -1.1, -0.35));
      g.add(box(0.5, 0.03, 0.3, lt, sx * 3.35, -1.1, 2.2)); g.add(box(0.03, 0.5, 0.3, lt, sx * 3.35, -1.1, 2.2));
      g.add(box(0.3, 0.025, 0.15, lt, sx * 3.35, -1.1, 0.05)); g.add(box(0.025, 0.3, 0.15, lt, sx * 3.35, -1.1, 0.05));
      // Leitwerksflossen an den Flügeltanks
      g.add(box(0.7, 0.04, 0.45, lt, sx * 4.4, -1.35, 3.6)); g.add(box(0.04, 0.7, 0.45, lt, sx * 4.4, -1.35, 3.6));
      // Düsen-Klappenkranz
      g.add(lathe([[0.6, 0], [0.56, 0.35], [0.52, 0.55]], 12, dark, sx * 0.66, -0.42, 9.7));
    }
    g.add(seShell(ST, N, 7.4, 10.9, Math.PI + 0.2, Math.PI * 2 - 0.2, metal, 1.012));              // Hitzeverfärbung am Heck
    g.add(box(0.6, 0.03, 0.4, lt, 0, -1.48, 3.75)); g.add(box(0.03, 0.6, 0.4, lt, 0, -1.48, 3.75)); // Flossen Rumpftank
    g.add(box(0.08, 0.08, 1.2, dark, 0, -0.55, 10.4, -0.35, 0, 0));                                // Fanghaken
    g.add(cylZ(0.2, 0.18, 0.6, 8, dark, 0, 0.5, 10.95));                                            // Bremsschirm-Gehäuse
    g.add(box(0.14, 0.05, 0.6, lam(0x9cc79a), 0.15, 3.0, 9.6));
    const ab = new THREE.ConeGeometry(0.5, 4, 8); ab.rotateX(Math.PI / 2);
    const abm = new THREE.Group();
    for (const s of [-1, 1]) abm.add(mesh(ab, bas(0xffa040, { transparent: true, opacity: 0.8, fog: false }), s * 0.66, -0.42, 11.7));
    abm.visible = false; g.add(abm);
    return { group: g, props, propSpeed: 0, gearY: 2.8, afterburner: abm, radius: 10, camDist: 34, camUp: 9, eye: [0, 1.45, -4.2] };
  }

  /* ---------- Schwerer Bomber (B-17-artig): Plexiglasnase, gestuftes Cockpit, Türme oben/unten/Kinn/Heck, große Rückenflosse, vier Sternmotoren ---------- */
  function buildBomber() {
    const g = new THREE.Group();
    const body = lamD(0x6f7758), under = lamD(0x9ea4a6), dark = lam(0x24282b), metal = lam(0x6a7076), star = lam(0x2d4a7a), white = lam(0xdfe3e6), yellow = lam(0xc9a43a), cream = lam(0xe2d8b6);
    const glass = new THREE.MeshLambertMaterial({ color: 0xa6c3d2, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
    const N = 2.2, ST = [
      [-10.3, 0.25, 0.25, 0.25, -0.35], [-9.8, 0.95, 0.9, 0.95, -0.3], [-8.8, 1.42, 1.38, 1.42, -0.2], [-7.7, 1.66, 1.58, 1.66, -0.1], [-6.9, 1.76, 2.08, 1.74, -0.05],
      [-5.0, 1.86, 2.12, 1.86, 0], [-3.0, 1.86, 1.98, 1.86, 0], [1.0, 1.82, 1.92, 1.82, 0], [4.0, 1.62, 1.7, 1.6, 0.1], [7.0, 1.3, 1.36, 1.24, 0.28],
      [10.0, 0.92, 0.98, 0.86, 0.48], [12.2, 0.62, 0.68, 0.58, 0.6], [12.9, 0.46, 0.5, 0.42, 0.62]];
    g.add(seLoft(ST, 20, body, N));
    g.add(seShell(ST, N, -9.6, 12.6, Math.PI + 0.38, Math.PI * 2 - 0.38, under, 1.005));        // grauer Bauch
    // Plexiglasnase mit Rahmen, Kinnturm
    g.add(seShell(ST, N, -10.32, -8.3, -0.5, Math.PI + 0.5, glass, 1.012));
    g.add(mesh(new THREE.SphereGeometry(0.62, 10, 8), dark, 0, -1.55, -8.4));
    for (const sx of [-1, 1]) g.add(cylZ(0.06, 0.06, 1.5, 4, dark, sx * 0.22, -1.6, -9.3));
    // gestuftes Cockpit: Frontscheiben, Seitenfenster, Oberer Turm dahinter
    g.add(seShell(ST, N, -7.65, -6.95, 0.55, Math.PI - 0.55, glass, 1.02));
    g.add(seShell(ST, N, -6.95, -6.1, 1.0, Math.PI - 1.0, glass, 1.015));
    for (const sx of [-1, 1]) {
      g.add(seBand(ST, N, sx, 1.0, 1.55, -6.9, -5.7, glass, 0.02));
      g.add(seBand(ST, N, sx, 0.0, 0.55, -9.0, -8.5, glass, 0.02));                          // Navigatorfenster
      g.add(seBand(ST, N, sx, 0.25, 1.05, 3.6, 4.8, dark, 0.02));                             // offene Seitenschützen-Fenster
      g.add(cylZ(0.06, 0.06, 1.2, 4, dark, sx * 1.75, 0.65, 3.6));
      g.add(seBand(ST, N, sx, 0.2, 0.55, -1.6, -1.0, glass, 0.02));                           // Funkraum
    }
    { const t = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), glass); t.scale.set(1, 0.75, 1); t.position.set(0, 2.05, -4.6); g.add(t); }
    g.add(seLoft([[-5.4, 0.85, 0.12, 0.05, 2.0], [-3.8, 0.85, 0.12, 0.05, 2.0]], 10, metal, 2));
    for (const sx of [-1, 1]) g.add(cylZ(0.07, 0.07, 1.6, 4, dark, sx * 0.2, 2.35, -5.3));
    g.add(seShell(ST, N, -0.4, 0.6, 1.25, Math.PI - 1.25, glass, 1.02));                       // Funkraum-Dachfenster
    // Kugelturm unter dem Rumpf
    g.add(mesh(new THREE.SphereGeometry(0.78, 12, 8), dark, 0, -1.95, 1.6));
    g.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), glass, 0, -2.0, 0.95));
    for (const sx of [-1, 1]) g.add(cylZ(0.06, 0.06, 1.4, 4, dark, sx * 0.2, -2.15, 0.5));
    g.add(box(1.3, 0.05, 4.2, dark, 0, -1.86, -2.2));                                          // Bombenschacht-Klappen
    // Heckstand mit Zwillings-MG
    g.add(seShell(ST, N, 12.0, 12.9, 0.2, Math.PI - 0.2, glass, 1.03));
    for (const sx of [-1, 1]) g.add(cylZ(0.06, 0.06, 1.3, 4, dark, sx * 0.18, 0.55, 13.4));
    // Tragfläche: gepfeilte Vorderkante, gerade Hinterkante, V-Stellung
    const RX = 1.3, RY = -0.6, RZ = -0.8, SPAN = 15.4, RC = 7.4, TC = 3.0, SW = (RC - TC) / 2, DIH = 0.95;
    wingPair(g, SPAN, RC, TC, 0.95, SW, DIH, body, RX, RY, RZ);
    g.add(box(2.7, 0.95, RC, body, 0, RY, RZ));
    const leAt = (x) => RZ - RC / 2 + (x - RX) / SPAN * (SW + RC / 2 - TC / 2), yAt = (x) => RY + DIH * (x - RX) / SPAN;
    const props = [];
    for (const sx of [-1, 1]) {
      g.add(roundel(1.3, star, sx * 10.5, yAt(10.5) + 0.52, leAt(10.5) + 2.2)); g.add(roundel(0.72, white, sx * 10.5, yAt(10.5) + 0.54, leAt(10.5) + 2.2));
      g.add(box(1.0, 0.04, 0.55, white, sx * 12.0, yAt(12.0) + 0.53, leAt(10.5) + 2.2));
      g.add(roundel(1.05, star, sx * 1.66, 0.4, 6.0, true)); g.add(roundel(0.58, white, sx * 1.68, 0.4, 6.0, true));
      g.add(seBand(ST, N, sx, 0.15, 0.65, 6.9, 8.0, white, 0.012));
      g.add(box(0.3, 0.22, 0.5, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * (RX + SPAN - 0.1), yAt(RX + SPAN) + 0.2, leAt(RX + SPAN) + 0.6));
      for (const ex of [5.4, 10.6]) {
        const x = sx * ex, y = yAt(ex) - 0.05, z = leAt(ex), inner = ex < 8;
        g.add(lathe([[0.55, -2.75], [1.0, -2.65], [1.16, -2.3], [1.18, -1.6], [1.12, -1.15], [1.0, -0.6], [0.95, 0.6], [0.85, inner ? 3.0 : 2.0], [0.55, inner ? 5.6 : 4.0], [0.25, inner ? 6.6 : 4.8]], 12, body.clone(), x, y, z));
        g.add(cylZ(0.96, 0.96, 0.1, 12, dark, x, y, z - 2.7));
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(box(0.2, 0.2, 0.35, metal, x + Math.cos(a) * 0.68, y + Math.sin(a) * 0.68, z - 2.55)); }
        g.add(lathe([[1.17, -1.25], [1.26, -0.95], [1.06, -0.7]], 12, dark, x, y, z));            // Kühlklappen
        g.add(box(0.5, 0.35, 1.0, metal, x, y - 1.0, z + 0.3));                                    // Turbolader
        const p = propeller(3, 3.3, dark, 0.46); p.position.set(x, y, z - 3.0); g.add(p); props.push(p);
        g.add(mesh(new THREE.SphereGeometry(0.32, 8, 6), metal, x, y, z - 3.05));
        if (inner) { gearAdd(g, box(0.22, 1.7, 0.26, metal, x, y - 1.55, z + 1.2)); gearAdd(g, wheel(0.9, 0.5, dark, x, y - 2.45, z + 1.2)); gearAdd(g, box(0.1, 1.1, 1.6, body, x + sx * 0.6, y - 1.35, z + 1.2)); }
      }
    }
    // Große Rückenflosse mit Seitenruder, Höhenleitwerk
    { const s = new THREE.Shape(), P = [[3.2, 1.4], [7.8, 2.2], [10.0, 4.0], [11.3, 6.6], [12.1, 7.9], [13.0, 8.25], [13.75, 7.8], [13.95, 6.2], [13.8, 1.0], [12.4, 0.8]];
      s.moveTo(P[0][0], P[0][1]); for (const [z, y] of P.slice(1)) s.lineTo(z, y);
      const fg = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 }); fg.rotateY(-Math.PI / 2); g.add(mesh(fg, body, 0.21, 0, 0)); }
    g.add(box(0.5, 6.3, 0.05, dark, 0, 4.4, 12.55, 0, 0, 0));
    for (const sx of [-1, 1]) {
      g.add(box(0.06, 1.3, 1.3, yellow, sx * 0.3, 6.0, 12.4));
      const tri = new THREE.Shape(); tri.moveTo(-0.45, -0.4); tri.lineTo(0.45, -0.4); tri.lineTo(0, 0.42); tri.closePath();
      const tg = new THREE.ShapeGeometry(tri); tg.rotateY(sx * Math.PI / 2); g.add(mesh(tg, dark, sx * 0.34, 6.0, 12.4));
      g.add(box(0.06, 0.35, 2.0, cream, sx * 0.3, 3.4, 12.2));
    }
    wingPair(g, 6.4, 3.8, 1.9, 0.38, 1.0, 0, body, 0.3, 0.75, 11.2);
    gearAdd(g, box(0.15, 1.0, 0.15, metal, 0, -0.95, 10.4)); gearAdd(g, wheel(0.42, 0.24, dark, 0, -1.5, 10.4));
    g.add(box(0.05, 0.7, 0.08, dark, 0, 2.4, -2.8)); g.add(strut(new THREE.Vector3(0, 2.7, -2.8), new THREE.Vector3(0, 6.0, 11.0), 0.02, dark));   // Antenne mit Draht
    return { group: g, props, propSpeed: 30, gearY: 3.5, afterburner: null, radius: 17, camDist: 55, camUp: 14, eye: [0, 1.6, -6.6] };
  }

  /* ---------- Kampfhubschrauber (Tiger-artig): schmaler Rumpf, gestufte Facettenkanzel, Triebwerke Seite an Seite, Mastvisier, Stummelflügel, Radfahrwerk ---------- */
  function buildTiger() {
    const g = new THREE.Group();
    const body = lamD(0x4c5649), hi = lamD(0x56614f), dark = lam(0x23272b), metal = lam(0x6f777e), sand = lam(0x8a7f62);
    const glass = new THREE.MeshLambertMaterial({ color: 0x7f9ea8, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
    const N = 2.6, ST = [[-5.0, 0.08, 0.08, 0.08, -0.15], [-4.6, 0.42, 0.3, 0.4, -0.15], [-3.8, 0.62, 0.42, 0.6, -0.12], [-2.6, 0.72, 0.55, 0.7, -0.1], [-1.2, 0.8, 0.85, 0.72, -0.05],
      [0.4, 0.84, 1.0, 0.72, 0], [2.2, 0.74, 0.9, 0.55, 0.05], [3.7, 0.46, 0.62, 0.32, 0.15]];
    g.add(seLoft(ST, 18, body, N, true));
    g.add(seLoft([[3.6, 0.46, 0.62, 0.32, 0.15], [6.4, 0.32, 0.42, 0.22, 0.3], [9.3, 0.2, 0.28, 0.12, 0.42]], 12, body, N));
    // gestufte Facettenkanzel: Pilot vorn tiefer, Schütze hinten höher
    g.add(seLoft([[-4.15, 0.1, 0.03, 0.02, 0.22], [-3.6, 0.5, 0.42, 0.02, 0.28], [-2.75, 0.64, 0.58, 0.02, 0.38], [-2.25, 0.64, 0.56, 0.02, 0.44]], 8, glass, 2));
    g.add(seLoft([[-2.35, 0.6, 0.5, 0.02, 0.62], [-1.75, 0.7, 0.72, 0.02, 0.66], [-0.6, 0.7, 0.7, 0.02, 0.78], [0.2, 0.46, 0.32, 0.02, 0.88]], 8, glass, 2));
    for (const z of [-3.6, -2.3, -1.75, -0.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 3, 8, Math.PI), dark); const k = z < -2.2 ? [0.5, 0.42, 0.28] : z < -2 ? [0.62, 0.55, 0.44] : z < -1 ? [0.7, 0.72, 0.66] : [0.7, 0.7, 0.78]; r.scale.set(k[0], k[1], 1); r.position.set(0, k[2], z); g.add(r); }
    g.add(box(0.05, 0.05, 4.2, dark, 0, 1.47, -1.9, 0.12, 0, 0));
    for (const [z, y] of [[-3.1, 0.25], [-1.25, 0.65]]) { g.add(box(0.36, 0.5, 0.2, dark, 0, y + 0.2, z + 0.25)); g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), lam(0x3b4436), 0, y + 0.48, z + 0.05)); }
    // Triebwerke Seite an Seite, Einläufe, nach außen gerichtete Abgase, Mastverkleidung
    for (const sx of [-1, 1]) {
      g.add(seLoft([[-0.7, 0.2, 0.2, 0.1, 1.0, sx * 0.55], [-0.2, 0.36, 0.4, 0.12, 1.0, sx * 0.55], [1.9, 0.36, 0.38, 0.12, 1.0, sx * 0.58], [2.9, 0.2, 0.22, 0.1, 1.0, sx * 0.62]], 12, hi.clone(), 2.6));
      g.add(cylZ(0.24, 0.24, 0.06, 10, dark, sx * 0.55, 1.08, -0.62));
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.7, 10), dark); ex.rotation.set(0.9, 0, -sx * 0.6); ex.position.set(sx * 0.9, 1.22, 2.85); g.add(ex);
    }
    g.add(seLoft([[-1.2, 0.3, 0.3, 0.1, 0.95], [-0.4, 0.42, 0.62, 0.1, 0.95], [1.4, 0.42, 0.6, 0.1, 0.95], [2.4, 0.2, 0.3, 0.1, 0.95]], 12, body.clone(), 2.6));
    g.add(mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.6, 8), dark, 0, 1.85, 0.0));
    // Rotor, Mastvisier
    const rotor = rotorGroup(4, 5.3, 0.38, dark, 0.32, metal); rotor.position.set(0, 2.15, 0.0); g.add(rotor);
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6), dark, 0, 2.5, 0));
    const mms = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), metal); mms.scale.set(1, 0.85, 1); mms.position.set(0, 2.9, 0); g.add(mms);
    g.add(box(0.44, 0.2, 0.06, glass, 0, 2.92, -0.32));
    // Stummelflügel mit Pylonen: Raketenbehälter innen, Lenkflugkörper außen
    wingPair(g, 2.6, 1.2, 0.85, 0.16, 0.15, -0.14, body, 0.7, 0.15, 0.2);
    for (const sx of [-1, 1]) {
      g.add(box(0.08, 0.32, 0.8, dark, sx * 1.95, -0.05, 0.15)); g.add(box(0.08, 0.3, 0.8, dark, sx * 2.9, -0.05, 0.25));
      g.add(cylZ(0.3, 0.3, 1.9, 10, dark, sx * 1.95, -0.4, -0.15)); g.add(cylZ(0.15, 0.3, 0.35, 10, metal, sx * 1.95, -0.4, -1.25));
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(cylZ(0.06, 0.06, 0.05, 6, lam(0x111316), sx * 1.95 + Math.cos(a) * 0.17, -0.4 + Math.sin(a) * 0.17, -1.43)); }
      for (const [dx, dy] of [[-0.16, 0.0], [0.16, 0.0], [-0.16, -0.34], [0.16, -0.34]]) { g.add(cylZ(0.12, 0.12, 1.6, 8, sand, sx * 2.9 + dx, -0.28 + dy, 0.1)); g.add(mesh(new THREE.ConeGeometry(0.12, 0.3, 8).rotateX(-Math.PI / 2), dark, sx * 2.9 + dx, -0.28 + dy, -0.85)); }
      g.add(box(0.12, 0.12, 0.3, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 3.28, 0.06, 0.3));
      // Hauptfahrwerk mit Schwinge
      g.add(strut(new THREE.Vector3(sx * 0.6, -0.55, -2.1), new THREE.Vector3(sx * 1.1, -1.35, -1.75), 0.08, dark));
      g.add(strut(new THREE.Vector3(sx * 0.6, -0.5, -1.3), new THREE.Vector3(sx * 1.1, -1.35, -1.75), 0.08, dark));
      g.add(wheel(0.34, 0.2, dark, sx * 1.15, -1.36, -1.75));
      g.add(box(0.05, 0.4, 0.06, dark, sx * 0.3, -0.75, -3.4, -0.4, 0, 0));
    }
    // Bugturm (30 mm) und Nasensensor
    const turret = new THREE.Group(); turret.position.set(0, -0.75, -3.75);
    turret.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), dark)); turret.add(cylZ(0.07, 0.07, 1.8, 6, metal, 0, 0, -1.1)); turret.add(cylZ(0.12, 0.12, 0.4, 6, dark, 0, 0, -2.1));
    g.add(turret);
    g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), glass, 0, -0.18, -4.85));
    g.add(box(0.05, 0.45, 0.06, dark, 0, 0.35, -3.95, 0.5, 0, 0));                                 // Drahtschneider
    // Heck: Höhenleitwerk mit schrägen Endscheiben, gepfeilte Flosse, Bauchflosse, Spornrad, Heckrotor rechts
    wingPair(g, 1.2, 0.8, 0.65, 0.1, 0.05, 0, body, 0.1, 0.45, 8.0);
    for (const sx of [-1, 1]) g.add(box(0.07, 0.75, 0.75, body, sx * 1.3, 0.6, 8.05, 0, 0, sx * -0.2));
    fin(g, 1.6, 1.3, 0.75, 0.13, 0.7, body, 0, 0.62, 8.95);
    g.add(box(0.1, 0.8, 0.7, body, 0, -0.25, 8.6, -0.3, 0, 0));
    g.add(box(0.08, 0.7, 0.1, dark, 0, -0.95, 8.65)); g.add(wheel(0.2, 0.12, dark, 0, -1.5, 8.7));
    g.add(cylZ(0.12, 0.12, 0.3, 8, metal, 0.2, 1.35, 9.4).rotateY(Math.PI / 2));
    const trotor = new THREE.Group(); trotor.position.set(0.32, 1.35, 9.4);
    for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.x = i * Math.PI * 2 / 3; h.add(box(0.05, 0.9, 0.2, dark, 0, 0.48, 0)); trotor.add(h); }
    g.add(trotor);
    g.add(box(0.12, 0.1, 0.14, bas(0xff2a1a, { fog: false }), 0, 1.6, 1.8));
    return { group: g, props: [], rotors: [{ g: rotor, axis: 'y', w: 36 }, { g: trotor, axis: 'x', w: 55 }], turret, propSpeed: 0, gearY: 1.7, afterburner: null, radius: 6, camDist: 26, camUp: 8, eye: [0, 1.4, -1.6] };
  }

  /* ---------- Teilschale eines seLoft-Rumpfs zwischen z0…z1 und den Winkeln a0…a1 (für gewölbte Scheiben und Platten) ---------- */
  function seShell(st, n, z0, z1, a0, a1, mat, sc) {
    const e = 2 / n, v = [], idx = [], zs = [z0], A = 10, f = sc || 1.02;
    for (const s of st) if (s[0] > z0 && s[0] < z1) zs.push(s[0]); zs.push(z1);
    const at = (z) => { for (let i = 0; i < st.length - 1; i++) if (z <= st[i + 1][0]) { const t = Math.max(0, (z - st[i][0]) / (st[i + 1][0] - st[i][0])); return st[i].map((q, k) => q + (st[i + 1][k] - q) * t); } return st[st.length - 1]; };
    zs.forEach((z) => { const [, rx, top, bot, yc] = at(z); for (let k = 0; k <= A; k++) { const a = a0 + (a1 - a0) * k / A, c = Math.cos(a), s = Math.sin(a); v.push(rx * f * Math.sign(c) * Math.pow(Math.abs(c), e), (yc || 0) + (s >= 0 ? top : bot) * f * Math.sign(s) * Math.pow(Math.abs(s), e), z); } });
    for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < A; k++) { const p = i * (A + 1) + k, q = p + A + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = mat.clone(); m.side = THREE.DoubleSide; return new THREE.Mesh(g, m);
  }

  /* ---------- Huey (UH-1H-artig): Kabine mit großer Verglasung, offene Schiebetüren, Triebwerksverkleidung mit hochgebogenem Auspuff, Zweiblattrotor mit Stabilisatorstange ---------- */
  function buildHuey() {
    const g = new THREE.Group();
    const body = lamD(0x515c41), dk = lamD(0x434c36), dark = lam(0x1f2326), inside = lam(0x181b1d), metal = lam(0x7b838a), cream = lam(0xd8d2b4), yellow = lam(0xc9a43a);
    const glass = new THREE.MeshLambertMaterial({ color: 0x86a3ad, transparent: true, opacity: 0.78 }), roofGlass = new THREE.MeshLambertMaterial({ color: 0x6f9277, transparent: true, opacity: 0.8 });
    const N = 2.8, CAB = [
      [-3.9, 0.3, 0.28, 0.28, -0.25], [-3.65, 0.82, 0.8, 0.72, -0.12], [-3.25, 1.08, 1.04, 0.95, -0.02], [-2.65, 1.22, 1.18, 1.05, 0.02], [-1.6, 1.27, 1.22, 1.1, 0.02],
      [1.6, 1.27, 1.22, 1.1, 0.02], [2.4, 1.17, 1.15, 0.95, 0.06], [3.1, 0.9, 0.95, 0.7, 0.16], [3.75, 0.56, 0.62, 0.46, 0.26]];
    g.add(seLoft(CAB, 20, body, N));
    // Heckausleger, leicht ansteigend
    g.add(seLoft([[3.6, 0.56, 0.62, 0.48, 0.28], [6.0, 0.38, 0.42, 0.36, 0.45], [8.6, 0.25, 0.3, 0.25, 0.62], [9.45, 0.2, 0.25, 0.2, 0.68]], 12, body, 2.4));
    // Verglasung: Frontscheiben, Kinnfenster, grün getönte Dachfenster
    g.add(seShell(CAB, N, -3.78, -2.7, 0.3, Math.PI - 0.3, glass));
    g.add(seShell(CAB, N, -3.72, -3.05, Math.PI + 0.55, Math.PI * 2 - 0.55, glass));
    g.add(seShell(CAB, N, -2.7, -1.75, 1.15, Math.PI - 1.15, roofGlass));
    g.add(box(0.08, 1.2, 0.1, dark, 0, 0.55, -3.45, -0.75, 0, 0));                        // Mittelsteg
    for (const sx of [-1, 1]) {
      // Pilotentür mit Fenster, offener Laderaum mit Sitzbank, nach hinten geschobene Schiebetür
      g.add(seBand(CAB, N, sx, 0.05, 0.92, -2.55, -1.3, glass, 0.025));
      g.add(seBand(CAB, N, sx, -0.75, -0.1, -2.35, -1.6, glass, 0.025));
      g.add(seBand(CAB, N, sx, -0.98, 0.98, -0.85, 1.45, inside, 0.012));
      g.add(seBand(CAB, N, sx, -0.98, 0.98, 1.4, 2.3, body, 0.07));
      g.add(seBand(CAB, N, sx, 0.15, 0.75, 1.6, 2.1, glass, 0.085));
      g.add(box(0.5, 0.5, 1.9, lam(0x6b2f28), sx * 0.75, -0.35, 0.55));                      // rote Truppensitze
      g.add(box(0.08, 0.06, 2.6, dark, sx * 1.3, 0.99, 0.3));                                // Türschiene
      // MG auf Lafette in der Tür
      g.add(box(0.06, 0.8, 0.06, dark, sx * 1.15, -0.4, -0.45));
      g.add(cylZ(0.06, 0.05, 1.4, 5, dark, sx * 1.25, 0.05, -0.9)); g.add(box(0.14, 0.22, 0.4, dark, sx * 1.25, 0.0, -0.2));
      // Kufen: gebogene Querrohre, Kufenrohr mit hochgezogener Spitze, Trittstufe
      for (const z of [-1.15, 1.35]) {
        g.add(strut(new THREE.Vector3(sx * 0.65, -1.05, z), new THREE.Vector3(sx * 1.25, -1.45, z), 0.08, dark));
        g.add(strut(new THREE.Vector3(sx * 1.25, -1.45, z), new THREE.Vector3(sx * 1.45, -1.97, z), 0.08, dark));
      }
      g.add(cylZ(0.08, 0.08, 4.9, 6, dark, sx * 1.45, -1.97, -0.05));
      g.add(strut(new THREE.Vector3(sx * 1.45, -1.97, -2.5), new THREE.Vector3(sx * 1.45, -1.55, -3.1), 0.08, dark));
    }
    // Triebwerks- und Getriebeverkleidung auf dem Dach, hochgebogener Auspuff
    g.add(seLoft([[-1.35, 0.3, 0.2, 0.08, 1.24], [-0.85, 0.72, 0.5, 0.08, 1.24], [2.3, 0.72, 0.58, 0.08, 1.24], [3.2, 0.52, 0.44, 0.08, 1.24], [3.65, 0.3, 0.3, 0.08, 1.22]], 12, body, 2.6));
    for (const sx of [-1, 1]) { g.add(box(0.05, 0.26, 0.9, dark, sx * 0.7, 1.5, 0.9)); g.add(box(0.05, 0.22, 0.7, metal, sx * 0.62, 1.5, 2.6)); }
    g.add(cylZ(0.27, 0.24, 0.7, 10, metal, 0, 1.52, 3.85));
    { const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.55, 10), metal); ex.rotation.x = 0.85; ex.position.set(0, 1.7, 4.35); g.add(ex); }
    g.add(mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 8), dark, 0, 2.2, 0.0));
    g.add(box(0.14, 0.1, 0.18, bas(0xff2a1a, { fog: false }), 0, 1.86, 2.75));
    g.add(box(0.06, 0.55, 0.06, dark, 0, 1.6, -2.3, 0.4, 0, 0));                            // Drahtschneider oben
    g.add(box(0.06, 0.5, 0.06, dark, 0, -1.28, -3.15, -0.5, 0, 0));                          // Drahtschneider unten
    // Hauptrotor: zwei Blätter, Stabilisatorstange mit Gewichten
    const rotor = new THREE.Group(); rotor.position.set(0, 2.72, 0.0);
    for (const sx of [-1, 1]) { rotor.add(box(6.9, 0.07, 0.55, dark, sx * 3.6, 0, 0)); rotor.add(box(0.45, 0.075, 0.56, cream, sx * 6.85, 0.005, 0)); }
    rotor.add(box(0.06, 0.06, 3.0, metal, 0, 0.26, 0));
    for (const sz of [-1, 1]) rotor.add(cylZ(0.09, 0.09, 0.4, 6, metal, 0, 0.26, sz * 1.55));
    rotor.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.26, 8), metal, 0, 0, 0)); rotor.add(box(0.7, 0.16, 0.3, metal, 0, 0.04, 0));
    g.add(rotor);
    // Heck: gepfeilte Flosse, Getriebe, Heckrotor links, Höhenflossen, Sporn
    fin(g, 1.75, 1.35, 0.75, 0.14, 0.95, body, 0, 0.6, 9.1);
    g.add(box(0.36, 0.36, 0.5, dk, -0.05, 1.95, 9.85));
    wingPair(g, 1.15, 0.6, 0.45, 0.08, 0.06, 0, body, 0.25, 0.47, 6.8);
    g.add(strut(new THREE.Vector3(0, 0.45, 8.9), new THREE.Vector3(0, -0.4, 9.5), 0.06, dark));
    const trotor = new THREE.Group(); trotor.position.set(-0.32, 1.95, 9.85);
    for (let i = 0; i < 2; i++) { const h = new THREE.Group(); h.rotation.x = i * Math.PI; h.add(box(0.05, 1.25, 0.22, dark, 0, 0.66, 0)); h.add(box(0.055, 0.22, 0.23, yellow, 0, 1.2, 0)); trotor.add(h); }
    trotor.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 6).rotateZ(Math.PI / 2), metal, 0, 0, 0));
    g.add(trotor);
    g.add(box(0.3, 0.16, 0.3, bas(0xfff0b0), 0, -1.08, -3.0));                               // Landescheinwerfer
    // Türschützen (nur mit Ausbaustufe sichtbar), sitzen hinter den Tür-MGs und blicken nach außen
    const gun = new THREE.Group(); gun.visible = false;
    for (const sx of [-1, 1]) { const f = gunnerFig(sx * 1.02, -0.5, -0.35, -sx * 1.35, 0x6d7458); gun.add(f); gun.add(box(0.06, 0.06, 0.5, dark, sx * 1.32, 0.06, -1.55)); }
    g.add(gun);
    return { group: g, gunners: gun, props: [], rotors: [{ g: rotor, axis: 'y', w: 30 }, { g: trotor, axis: 'x', w: 55 }], propSpeed: 0, gearY: 2.05, afterburner: null, radius: 8, camDist: 28, camUp: 8, eye: [0, 0.75, -2.3] };
  }

  /* ---------- SR-71: Chine-Rumpf aus einem Stück mit Deltaflügel, Gondeln mit Einlaufkegeln, nach innen geneigte Seitenleitwerke ---------- */
  function buildSR71() {
    const g = new THREE.Group();
    const body = lamD(0x1b1f25), edge = lamD(0x23282f), dark = lam(0x0b0d10), metal = lamD(0x2f363e), ti = lam(0x4a4f55), white = lam(0xb8bfc6), redl = lam(0x7a1d18);
    const glass = new THREE.MeshLambertMaterial({ color: 0x41586a, transparent: true, opacity: 0.85 });
    // Rumpf mit scharfen Chines (Superellipse < 2 → spitze Seitenkanten)
    const F = [[-17.2, 0.04, 0.03, 0.03, 0], [-16.3, 0.34, 0.24, 0.16, 0], [-14.6, 0.85, 0.46, 0.27, 0], [-12.4, 1.38, 0.66, 0.37, 0], [-10.0, 1.85, 0.82, 0.45, 0], [-7.4, 2.3, 0.94, 0.5, 0],
      [-4.6, 2.72, 1.02, 0.54, 0], [-2.0, 2.85, 1.04, 0.55, 0], [2.0, 2.6, 1.0, 0.54, 0], [6.0, 2.1, 0.9, 0.5, 0], [10.0, 1.5, 0.72, 0.42, 0], [13.2, 0.95, 0.52, 0.32, 0.02], [15.6, 0.42, 0.28, 0.18, 0.05], [16.2, 0.12, 0.08, 0.06, 0.06]];
    g.add(seLoft(F, 28, body, 1.35));
    // Flügel: dünne Platte, Vorderkante von der Gondel zur Spitze, gerade Hinterkante
    const R = [[0, -11.0], [1.3, -8.0], [2.3, -5.0], [3.1, -2.6], [4.6, -0.8], [8.55, 9.5], [8.75, 10.9], [2.3, 10.9], [1.0, 12.6], [0, 12.8]];
    const sh = new THREE.Shape(); sh.moveTo(0, -R[0][1]);
    for (let i = 1; i < R.length; i++) sh.lineTo(R[i][0], -R[i][1]);
    for (let i = R.length - 2; i >= 1; i--) sh.lineTo(-R[i][0], -R[i][1]);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 }); pg.rotateX(-Math.PI / 2);
    g.add(mesh(pg, edge, 0, -0.06, 0));
    // Rumpfrücken: flacher Grat, Kanzel (Pilot vorne, RSO dahinter) als eigener Höcker
    const C = [[-12.4, 0.06, 0.02, 0.05, 0.62], [-11.6, 0.36, 0.26, 0.1, 0.64], [-10.6, 0.45, 0.42, 0.1, 0.65], [-9.6, 0.45, 0.42, 0.1, 0.66], [-8.6, 0.43, 0.36, 0.1, 0.68], [-7.5, 0.41, 0.34, 0.1, 0.7], [-6.3, 0.32, 0.2, 0.1, 0.74], [-4.9, 0.08, 0.03, 0.04, 0.8]];
    g.add(seLoft(C, 16, body.clone(), 2.6));
    g.add(seShell(C, 2.6, -11.95, -9.75, 0.32, Math.PI - 0.32, glass, 1.03));                       // Pilotenhaube
    for (const [a0, a1] of [[0.25, 0.85], [Math.PI - 0.85, Math.PI - 0.25]]) g.add(seShell(C, 2.6, -8.45, -7.75, a0, a1, glass, 1.03));   // RSO-Fenster
    for (const z of [-11.15, -9.75]) g.add(seShell(C, 2.6, z, z + 0.12, 0.1, Math.PI - 0.1, dark, 1.05));                               // Rahmen
    g.add(seShell(C, 2.6, -11.95, -9.75, Math.PI / 2 - 0.04, Math.PI / 2 + 0.04, dark, 1.05));
    // Nasenspitze, Pitot
    g.add(cylZ(0.025, 0.05, 1.6, 5, ti, 0, 0, -17.9));
    // Triebwerksgondeln mit Einlaufkegel, Ringspalt, Schubdüse
    const NX = 4.05;
    for (const sx of [-1, 1]) {
      const x = sx * NX;
      g.add(lathe([[1.02, -3.1], [1.14, -2.7], [1.26, -1.6], [1.34, 0.5], [1.36, 4.5], [1.3, 8.5], [1.18, 11.0], [1.06, 12.6]], 16, metal.clone(), x, -0.04, 0));
      g.add(lathe([[0.95, -3.12], [1.03, -3.08], [1.05, -2.9]], 16, dark.clone(), x, -0.04, 0));              // Einlauflippe
      const sp = lathe([[0.02, -7.2], [0.28, -6.3], [0.55, -5.1], [0.78, -3.9], [0.88, -3.1], [0.9, -2.6]], 14, edge.clone(), x, -0.04, 0); g.add(sp);   // Kegel
      // Ejektor-Düse aus Klappen, heißes Innenrohr
      g.add(lathe([[1.06, 12.6], [1.1, 13.2], [1.16, 13.7], [1.1, 13.75], [0.98, 13.3]], 16, ti.clone(), x, -0.04, 0));
      g.add(cylZ(0.8, 0.8, 0.12, 14, bas(0x2a140a), x, -0.04, 13.2));
      g.add(cylZ(0.52, 0.52, 0.1, 12, bas(0x6b3515), x, -0.04, 13.15));
      // Bypass-Klappen und Gondel-Chine außen
      for (const z of [1.2, 2.4]) g.add(box(0.05, 0.36, 0.7, dark, x + sx * 1.33, 0.3, z, 0, 0, sx * -0.25));
      g.add(box(0.7, 0.05, 6.5, edge, x + sx * 1.45, -0.04, 6.0));
      // nach innen geneigte, voll bewegliche Seitenleitwerke
      fin(g, 3.5, 3.9, 1.55, 0.14, 2.3, body, x, 1.05, 9.3, -sx * 0.26);
      // Hoheitszeichen, Warnstreifen, Ruderspalte, Lichter
      g.add(roundel(0.38, white, sx * 6.6, 0.1, 6.9)); g.add(roundel(0.24, dark, sx * 6.6, 0.11, 6.9));
      g.add(box(0.04, 0.03, 5.5, redl, sx * 2.75, 0.32, 3.5, 0, sx * 0.1, 0));
      g.add(box(3.4, 0.05, 0.06, dark, sx * 7.0, 0.07, 10.2)); g.add(box(2.6, 0.05, 0.06, dark, sx * 1.7, 0.07, 10.2));
      g.add(box(0.15, 0.12, 0.25, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 8.72, 0, 10.4));
      // Hauptfahrwerk: Dreifach-Räder unter dem Innenflügel
      gearAdd(g, box(0.2, 1.7, 0.26, ti, sx * 2.3, -1.25, 1.5)); gearAdd(g, box(0.12, 0.6, 0.12, ti, sx * 2.3, -1.6, 1.0, 0.6, 0, 0));
      for (const dz of [-0.62, 0, 0.62]) gearAdd(g, wheel(0.62, 0.3, dark, sx * 2.3, -2.15, 1.5 + dz));
      gearAdd(g, box(0.06, 0.9, 2.4, edge, sx * 2.9, -0.85, 1.5));
    }
    // Paneelfugen auf dem Rücken
    for (const z of [-6.2, -2.6, 1.4, 5.2]) g.add(seShell(F, 1.35, z, z + 0.06, 0.35, Math.PI - 0.35, dark, 1.012));
    g.add(box(0.06, 0.04, 9, dark, 0, 1.06, -0.3));
    // Bugfahrwerk
    gearAdd(g, box(0.16, 1.6, 0.2, ti, 0, -1.2, -9.0)); gearAdd(g, wheel(0.45, 0.22, dark, -0.15, -2.3, -9.0)); gearAdd(g, wheel(0.45, 0.22, dark, 0.15, -2.3, -9.0));
    gearAdd(g, box(0.05, 0.7, 1.2, edge, 0.42, -0.7, -9.0));
    g.add(box(0.3, 0.2, 0.4, bas(0xff2a1a, { fog: false }), 0, 0.42, 14.9));
    const ab = new THREE.ConeGeometry(0.72, 5.5, 10); ab.rotateX(Math.PI / 2);
    const abm = new THREE.Group();
    for (const s of [-1, 1]) abm.add(mesh(ab, bas(0x6aa0ff, { transparent: true, opacity: 0.8, fog: false }), s * NX, -0.04, 16.5));
    abm.visible = false; g.add(abm);
    return { group: g, props: [], propSpeed: 0, gearY: 2.77, afterburner: abm, radius: 15, camDist: 50, camUp: 12, eye: [0, 1.3, -10.6] };
  }


  /* ---------- Wyvern MK5: schwarzer Zweisitzer, Schwenkflügel (bis ganz nach vorn), Canards mit versteckten Düsen, V-Seitenruder, vier VTOL-Düsen, Heckgeschütz ---------- */
  function buildWyvern() {
    const g = new THREE.Group();
    const body = lamD(0x15171b), edge = lamD(0x1d2026), dark = lam(0x060708), metal = lamD(0x2b2f35), ti = lam(0x3d4248);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    const glowM = () => bas(0x7fb4ff, { transparent: true, opacity: 0.75, fog: false, depthWrite: false });
    const N = 2.4, ST = [[-14.4, 0.03, 0.03, 0.03, -0.12], [-13.4, 0.28, 0.26, 0.24, -0.1], [-12.0, 0.52, 0.48, 0.42, -0.06], [-10.2, 0.72, 0.66, 0.56, -0.02], [-8.2, 0.86, 0.78, 0.66, 0],
      [-6.2, 1.0, 0.84, 0.74, 0], [-4.2, 1.42, 0.86, 0.82, 0], [-1.2, 2.05, 0.84, 0.86, 0], [2.0, 2.25, 0.78, 0.86, 0], [5.0, 2.0, 0.68, 0.78, 0], [7.0, 1.3, 0.52, 0.58, 0.02], [8.2, 0.45, 0.3, 0.3, 0.06]];
    g.add(seLoft(ST, 22, body, N));
    g.add(seShell(ST, N, -14.3, -10.6, 0.5, Math.PI - 0.5, edge, 1.01));                         // Radom-Naht
    g.add(cylZ(0.02, 0.04, 1.4, 5, ti, 0, -0.12, -15.0));                                         // Pitot
    // lange Tandemkanzel (Pilot vorn, Heckschütze hinten), Rahmen, Rückengrat dahinter
    const C = [[-10.4, 0.1, 0.04, 0.02, 0.66], [-9.8, 0.42, 0.3, 0.02, 0.72], [-8.6, 0.56, 0.48, 0.02, 0.78], [-6.8, 0.6, 0.52, 0.02, 0.82], [-5.0, 0.58, 0.5, 0.02, 0.84], [-3.6, 0.5, 0.38, 0.02, 0.84], [-2.6, 0.36, 0.2, 0.02, 0.83]];
    g.add(seLoft(C, 16, glass, 2.2));
    for (const [z, w, h, y] of [[-9.3, 0.5, 0.38, 0.74], [-7.0, 0.6, 0.52, 0.82], [-5.6, 0.58, 0.5, 0.84], [-3.8, 0.5, 0.4, 0.84]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 4, 14, Math.PI), dark); r.scale.set(w, h, 1); r.position.set(0, y, z); g.add(r); }
    g.add(seLoft([[-2.8, 0.4, 0.22, 0.02, 0.82], [1.0, 0.46, 0.2, 0.02, 0.78], [5.0, 0.36, 0.14, 0.02, 0.66], [7.6, 0.14, 0.05, 0.02, 0.5]], 10, body, 2.2));
    for (const [z, y] of [[-8.1, 0.78], [-4.9, 0.84]]) {                                          // Sitze und Helme
      g.add(box(0.46, 0.7, 0.24, dark, 0, y + 0.15, z + 0.4)); g.add(mesh(new THREE.SphereGeometry(0.19, 8, 6), lam(0x2a2d31), 0, y + 0.4, z + 0.12)); g.add(box(0.28, 0.09, 0.05, lam(0x3a5a78), 0, y + 0.4, z - 0.07));
    }
    // Triebwerksgondeln mit seitlichen Einläufen, zwei Düsen, dazwischen der Heckausschnitt
    const NX = 1.45;
    for (const sx of [-1, 1]) {
      const x = sx * NX;
      g.add(seLoft([[-3.6, 0.62, 0.62, 0.66, -0.18, sx * 1.7], [-1.0, 0.8, 0.72, 0.78, -0.18, sx * 1.75], [3.0, 0.85, 0.72, 0.78, -0.16, sx * 1.6], [7.0, 0.82, 0.7, 0.74, -0.12, x], [10.4, 0.72, 0.64, 0.66, -0.1, x]], 14, body.clone(), 2.2));
      g.add(box(0.95, 1.2, 0.08, dark, sx * 1.75, -0.2, -3.62));                                  // Einlauf
      g.add(box(0.05, 1.3, 1.6, edge, sx * 1.12, -0.18, -3.2));                                   // Grenzschichtplatte
      g.add(lathe([[0.66, 10.3], [0.62, 10.9], [0.56, 11.4], [0.5, 11.45], [0.55, 10.9]], 12, ti.clone(), x, -0.1, 0));
      g.add(cylZ(0.48, 0.48, 0.08, 12, bas(0x6b2a12), x, -0.1, 11.0));
      g.add(box(0.15, 0.1, 0.22, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 2.4, 0.05, 1.0));
    }
    g.add(box(0.5, 0.25, 3.2, edge, 0, -0.12, 9.0));                                              // Steg zwischen den Gondeln
    // Heckgeschütz im Ausschnitt: Kuppel, Zwillingsläufe nach hinten
    g.add(mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), metal, 0, 0.02, 10.1));
    for (const sx of [-1, 1]) g.add(cylZ(0.06, 0.06, 1.6, 6, dark, sx * 0.14, 0.12, 11.0));
    // fester Flügelhandschuh (wie beim Tornado), darin die Schwenkpunkte
    wingPair(g, 1.35, 4.6, 2.2, 0.3, 2.2, 0, body, 2.0, -0.08, 0.4);
    const wings = [];
    for (const sx of [-1, 1]) { g.add(box(1.2, 0.62, 4.4, body, sx * 2.55, -0.1, 1.1)); g.add(box(0.06, 0.66, 4.0, dark, sx * 3.15, -0.1, 1.1)); }   // Gelenkverkleidung am Rumpf
    for (const sx of [-1, 1]) {
      const pv = new THREE.Group(); pv.position.set(sx * 3.0, -0.1, 1.0);
      const wm = new THREE.Mesh(wingGeo(8.0, 3.4, 1.25, 0.26, 1.3, 0.05), body); wm.position.set(-sx * 0.6, 0, 0.9); if (sx < 0) wm.scale.x = -1; pv.add(wm);
      // Wurzel: breites Gelenkstück, das in jeder Stellung tief im Handschuh steckt, plus Drehzapfen
      const rt = new THREE.Mesh(wingGeo(2.2, 3.6, 3.0, 0.42, 0.25, 0), body); rt.position.set(-sx * 1.3, 0, 0.85); if (sx < 0) rt.scale.x = -1; pv.add(rt);
      pv.add(cylZ(0.5, 0.5, 0.62, 10, dark, 0, 0, 0).rotateX(Math.PI / 2));
      const fl = box(5.4, 0.04, 0.06, dark, sx * 3.4, 0.12, 2.0, 0, sx * 0.08, 0); pv.add(fl);        // Klappenlinie
      pv.add(box(0.18, 0.1, 0.3, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 7.35, 0.05, 1.7));
      const py = box(0.12, 0.24, 1.6, dark, sx * 3.2, -0.25, 0.9); pv.add(py);                     // Pylon mit Rakete
      pv.add(cylZ(0.11, 0.11, 2.2, 6, metal, sx * 3.2, -0.45, 0.9));
      pv.userData.sx = sx; g.add(pv); wings.push(pv);
    }
    // Canards am Bug, darunter versteckte Stabilisierungsdüsen
    wingPair(g, 1.8, 1.7, 0.55, 0.1, 1.0, 0.06, body, 0.92, 0.12, -7.3);
    const vg = [];
    for (const sx of [-1, 1]) { g.add(box(0.36, 0.06, 0.36, dark, sx * 1.05, -0.5, -7.2)); const q = glowSprite(0x7fb4ff, 0.6); q.position.set(sx * 1.05, -0.7, -7.2); q.visible = false; g.add(q); vg.push(q); }
    // Leitwerk: Höhenflossen an den Gondeln, V-förmige Seitenruder nach außen geneigt
    wingPair(g, 2.7, 2.6, 1.1, 0.16, 1.6, -0.15, body, 2.05, -0.15, 9.7);
    for (const sx of [-1, 1]) { fin(g, 3.1, 3.2, 1.1, 0.18, 2.3, body, sx * 1.55, 0.55, 8.5, sx * 0.5); g.add(box(0.2, 0.14, 0.3, bas(0xff2a1a, { fog: false }), sx * 3.0, 2.9, 10.3)); }
    // vier VTOL-Düsen unter dem Rumpf (drehen von hinten nach unten)
    const noz = [];
    for (const [x, z] of [[-1.25, -2.4], [1.25, -2.4], [-1.55, 4.4], [1.55, 4.4]]) {
      g.add(box(0.9, 0.05, 1.3, dark, x, -0.95, z));                                              // Klappenschacht
      const n = new THREE.Group(); n.position.set(x, -0.95, z);
      n.add(cylZ(0.34, 0.28, 0.9, 10, ti, 0, 0, 0.35));
      const cg = new THREE.ConeGeometry(0.28, 2.6, 8); cg.rotateX(Math.PI / 2); const gl = mesh(cg, glowM(), 0, 0, 2.0); gl.visible = false; n.add(gl); n.userData.glow = gl;
      g.add(n); noz.push(n);
    }
    // Paneelfugen
    for (const z of [-11.6, -6.0, 3.2, 6.4]) g.add(seShell(ST, N, z, z + 0.05, 0.4, Math.PI - 0.4, dark, 1.012));
    // Fahrwerk: Bug und zwei Hauptbeine unter den Gondeln
    gearAdd(g, box(0.16, 1.5, 0.2, ti, 0, -1.3, -8.6)); gearAdd(g, wheel(0.42, 0.24, dark, -0.15, -2.28, -8.6)); gearAdd(g, wheel(0.42, 0.24, dark, 0.15, -2.28, -8.6));
    for (const sx of [-1, 1]) { gearAdd(g, box(0.2, 1.4, 0.24, ti, sx * 1.6, -1.45, 3.2)); gearAdd(g, wheel(0.5, 0.34, dark, sx * 1.62, -2.2, 3.2)); gearAdd(g, box(0.05, 0.9, 1.2, edge, sx * 2.05, -1.2, 3.2)); }
    const ab = new THREE.ConeGeometry(0.5, 4.5, 8); ab.rotateX(Math.PI / 2);
    const abm = new THREE.Group();
    for (const sx of [-1, 1]) abm.add(mesh(ab, bas(0x8ab8ff, { transparent: true, opacity: 0.8, fog: false }), sx * NX, -0.1, 13.6));
    abm.visible = false; g.add(abm);
    return { group: g, props: [], propSpeed: 0, gearY: 2.7, afterburner: abm, radius: 13, camDist: 42, camUp: 11, eye: [0, 1.12, -8.25], wyv: { wings, noz, canGlow: vg, sweep: -0.35, tilt: 0 } };
  }
  /* ---------- Tarnkappenflugzeug (F-117-artig): pyramidenförmiger Facettenkörper, flache Pfeilflügel, gezackte Hinterkante, V-Leitwerk ---------- */
  function buildStealth() {
    const g = new THREE.Group();
    const skin = lamD(0x343a42), panel = lamD(0x3e454e), dark = lam(0x0e1012), metal = lam(0x3b4249), glass = lam(0x0b1117, { transparent: true, opacity: 0.9 });
    // Flügelplatte (67,5° Pfeilung, Sägezahn-Hinterkante)
    const R = [[0, -10.6], [0.9, -9.0], [6.7, 4.6], [6.7, 5.4], [5.0, 7.0], [4.0, 6.0], [2.9, 7.7], [2.0, 6.9], [0, 7.4]];
    const sh = new THREE.Shape(); sh.moveTo(0, 10.6);
    for (let i = 1; i < R.length; i++) sh.lineTo(R[i][0], -R[i][1]);
    for (let i = R.length - 1; i >= 1; i--) sh.lineTo(-R[i][0], -R[i][1]);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1 }); wg.rotateX(-Math.PI / 2);
    g.add(mesh(wg, skin, 0, -0.17, 0));
    // Facettenkörper: Querschnitt mit Chine-Kante, Schulterknick, First und flachem Boden
    const st = [[-10.6, 0.05, 0.03, 0.04, 0.04, 0.02], [-8.8, 0.95, 0.35, 0.3, 0.42, 0.14], [-6.8, 1.75, 0.62, 0.78, 1.05, 0.28], [-4.4, 2.5, 0.9, 1.25, 1.62, 0.38], [-1.8, 3.0, 1.12, 1.38, 1.75, 0.44], [1.2, 3.15, 1.2, 1.2, 1.5, 0.44], [4.2, 2.9, 1.08, 0.88, 1.08, 0.38], [6.6, 2.5, 0.92, 0.45, 0.56, 0.26], [8.4, 2.1, 0.75, 0.14, 0.18, 0.12]];
    const v = [], idx = [];
    st.forEach(([z, W, a, h1, h, hb]) => v.push(-W, 0, z, -a, h1, z, 0, h, z, a, h1, z, W, 0, z, 0.62 * W, -hb, z, -0.62 * W, -hb, z));
    const N = 7;
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < N; k++) { const p = i * N + k, q = i * N + (k + 1) % N, r = p + N, s = q + N; idx.push(p, r, q, q, r, s); }
    const L = (st.length - 1) * N; for (let k = 1; k < N - 1; k++) idx.push(L, L + k, L + k + 1);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    g.add(new THREE.Mesh(fg, panel));
    // "Platypus"-Düse: flache, breite Platte mit Zacken über der Hinterkante
    const ps = new THREE.Shape(); ps.moveTo(-2.6, -6.2);
    for (const [x, z] of [[2.6, 6.2], [3.1, 9.6], [2.1, 8.8], [1.05, 10.0], [0, 8.9], [-1.05, 10.0], [-2.1, 8.8], [-3.1, 9.6], [-2.6, 6.2]]) ps.lineTo(x, -z);
    const pg = new THREE.ExtrudeGeometry(ps, { depth: 0.16, bevelEnabled: false }); pg.rotateX(-Math.PI / 2);
    g.add(mesh(pg, skin, 0, 0.14, 0));
    g.add(box(4.2, 0.12, 0.7, dark, 0, 0.36, 8.05)); g.add(box(4.4, 0.06, 0.24, metal, 0, 0.34, 8.6));
    // Kanzel: facettierte, goldgetönte Verglasung auf dem First
    {
      const gold = new THREE.MeshLambertMaterial({ color: 0x4a3c14, flatShading: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
      const b = { FL: [-0.5, 1.02, -6.5], FR: [0.5, 1.02, -6.5], MR: [1.0, 1.42, -4.7], RR: [0.85, 1.65, -3.0], RL: [-0.85, 1.65, -3.0], ML: [-1.0, 1.42, -4.7] };
      const t = { FL: [-0.36, 2.02, -5.3], FR: [0.36, 2.02, -5.3], RR: [0.5, 2.18, -3.6], RL: [-0.5, 2.18, -3.6] };
      const polys = [[b.FL, b.FR, t.FR, t.FL], [b.FR, b.MR, t.FR], [b.MR, b.RR, t.RR, t.FR], [b.RL, b.ML, t.FL, t.RL], [b.ML, b.FL, t.FL], [t.FL, t.FR, t.RR, t.RL], [b.RR, b.RL, t.RL, t.RR]];
      const pv = [], pi = [];
      polys.forEach((poly) => { const base = pv.length / 3; poly.forEach((q) => pv.push(q[0], q[1], q[2])); for (let k = 1; k < poly.length - 1; k++) pi.push(base, base + k, base + k + 1); });
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); cg.setIndex(pi); cg.computeVertexNormals();
      g.add(new THREE.Mesh(cg, gold));
      const V = (q) => new THREE.Vector3(q[0], q[1], q[2]);
      for (const [p1, p2] of [[b.FL, t.FL], [b.FR, t.FR], [b.MR, t.FR], [b.MR, t.RR], [b.ML, t.RL], [b.ML, t.FL], [t.FL, t.FR], [t.FR, t.RR], [t.RR, t.RL], [t.RL, t.FL], [b.FL, b.FR], [b.FR, b.MR], [b.MR, b.RR], [b.RL, b.ML], [b.ML, b.FL]]) g.add(strut(V(p1), V(p2), 0.06, dark));
      g.add(strut(V([0, 1.02, -6.5]), V([0, 2.02, -5.3]), 0.05, dark));
    }
    // Einlaufgitter auf den Schulterfacetten hinter der Kanzel
    for (const sx of [-1, 1]) {
      const gx = sx * 1.85, gy = 0.78, ang = -sx * 0.5;
      g.add(box(1.15, 0.05, 3.0, dark, gx, gy, -1.2, 0, 0, ang));
      for (let i = 0; i < 13; i++) g.add(box(1.1, 0.05, 0.05, metal, gx, gy + 0.04, -2.55 + i * 0.225, 0, 0, ang));
    }
    // V-Leitwerk, weit nach außen geneigt
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(wingGeo(3.6, 4.2, 1.6, 0.14, 2.7, 0), skin);
      f.rotation.z = Math.PI / 2 - sx * 0.72; f.position.set(sx * 1.05, 0.7, 5.0); g.add(f);
    }
    // Sensoren, Pitot, Positionslichter, Fahrwerk, Bombenschacht
    g.add(cylZ(0.04, 0.04, 1.8, 4, dark, 0, 0.12, -11.4));
    g.add(box(0.45, 0.22, 0.5, glass, 0, -0.32, -7.9));
    g.add(box(0.4, 0.06, 0.35, glass, 0, 0.62, -8.3, 0.35, 0, 0));
    for (const sx of [-1, 1]) {
      g.add(box(0.28, 0.12, 0.3, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 6.4, 0.04, 4.9));
      gearAdd(g, box(0.14, 1.3, 0.14, dark, sx * 1.9, -0.95, 1.0)); gearAdd(g, wheel(0.5, 0.32, dark, sx * 1.9, -1.55, 1.0)); gearAdd(g, box(0.05, 0.9, 1.1, skin, sx * 2.05, -0.8, 1.0));
    }
    gearAdd(g, box(0.12, 1.1, 0.12, dark, 0, -0.9, -6.2)); gearAdd(g, wheel(0.4, 0.25, dark, 0, -1.45, -6.2));
    g.add(box(1.4, 0.04, 4.6, metal, 0, -0.47, -0.2));
    return { group: g, props: [], propSpeed: 0, gearY: 2.0, afterburner: null, radius: 10, camDist: 34, camUp: 9, eye: [0, 1.95, -5.2] };
  }

  /* ---------- Seltene Flugzeuge: stehen in Hallen fremder Flughäfen, nicht im Laden ---------- */
  function flatShape(pts, depth, mat, y) {   // Umriss in (x, z), flach in der Ebene, Dicke depth
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, (y || 0) + depth / 2, 0); return new THREE.Mesh(geo, mat);
  }
  const mirrorX = (pts) => pts.concat(pts.slice().reverse().map((p) => [-p[0], p[1]]));
  // Warthog A-10: gerade Flügel, Triebwerke hoch am Heck, Doppelleitwerk, riesige Kanone in der Nase
  function buildA10() {
    const g = new THREE.Group(), grey = lamD(0x6a7076), dark = lam(0x2a2e32), light = lamD(0x8a9096), metal = lam(0x4a4e52);
    const glass = new THREE.MeshLambertMaterial({ color: 0x2c3c4a, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    const ST = [[-8.0, 0.3, 0.3, 0.3, -0.1], [-7.4, 0.62, 0.55, 0.55, -0.05], [-6.0, 0.82, 0.8, 0.75, 0], [-3.5, 0.9, 0.95, 0.85, 0], [0.5, 0.9, 0.95, 0.85, 0], [4.0, 0.75, 0.8, 0.65, 0.1], [6.8, 0.45, 0.5, 0.38, 0.3], [7.6, 0.22, 0.28, 0.2, 0.4]];
    g.add(seLoft(ST, 16, grey, 2.4));
    g.add(seShell(ST, 2.4, -8.0, -6.9, 0.5, Math.PI - 0.5, light, 1.02));
    // Kanone: sieben Rohre in der Nase, etwas links
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.add(cylZ(0.05, 0.05, 1.6, 5, metal, 0.1 + Math.cos(a) * 0.14, -0.2 + Math.sin(a) * 0.14, -8.6)); }
    // Kanzel als Blase
    g.add(seLoft([[-6.6, 0.05, 0.04, 0.02, 0.82], [-6.0, 0.5, 0.42, 0.02, 0.85], [-4.6, 0.55, 0.52, 0.02, 0.9], [-3.6, 0.42, 0.32, 0.02, 0.9], [-3.1, 0.12, 0.08, 0.02, 0.88]], 12, glass, 2.2));
    // gerade Tiefdecker-Flügel mit leicht hochgezogenen Außenteilen, Waffenstationen
    wingPair(g, 3.6, 3.0, 2.8, 0.42, 0.05, 0, grey, 0.8, -0.45, 0.2);
    wingPair(g, 4.7, 2.8, 1.75, 0.34, 0.25, 0.3, grey, 4.4, -0.45, 0.25);
    for (const sx of [-1, 1]) {
      for (const x of [2.0, 3.4, 5.6, 7.2]) { g.add(box(0.12, 0.3, 1.0, dark, sx * x, -0.78, 0.0)); g.add(cylZ(0.18, 0.18, 2.0, 6, x < 4 ? lam(0x5a6248) : light, sx * x, -1.08, 0.0)); }
      // Triebwerke hoch am Rumpf, mit Stummelträger
      const x = sx * 1.75; g.add(lathe([[0.3, -1.9], [0.66, -1.7], [0.7, -0.5], [0.66, 1.2], [0.5, 1.9]], 12, grey.clone(), x, 1.25, 3.6));
      g.add(cylZ(0.5, 0.5, 0.05, 10, dark, x, 1.25, 1.66)); g.add(box(0.4, 0.5, 1.6, grey, sx * 1.0, 0.95, 3.6));
      // Hauptfahrwerk in Gondeln unter dem Flügel (halb versenkt)
      g.add(box(0.7, 0.55, 2.2, grey, sx * 2.6, -0.85, -0.6));
      gearAdd(g, box(0.14, 1.0, 0.14, metal, sx * 2.6, -1.35, -0.4)); gearAdd(g, wheel(0.48, 0.3, dark, sx * 2.6, -1.72, -0.4));
      g.add(box(0.14, 0.1, 0.24, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 9.0, -0.15, 0.5));
    }
    // Heck: Höhenflosse mit zwei Seitenflossen an den Enden
    wingPair(g, 3.3, 2.0, 1.4, 0.18, 0.2, 0, grey, 0.2, 0.55, 7.0);
    for (const sx of [-1, 1]) { const f = fin(g, 2.6, 2.0, 1.3, 0.14, 0.35, grey, sx * 3.35, -0.3, 7.1); f.position.y = -0.3; }
    gearAdd(g, box(0.12, 1.2, 0.12, metal, 0.45, -1.25, -5.8)); gearAdd(g, wheel(0.4, 0.22, dark, 0.45, -1.8, -5.8));
    return { group: g, props: [], propSpeed: 0, gearY: 2.2, afterburner: null, radius: 9, camDist: 26, camUp: 7, eye: [0, 1.15, -5.2] };
  }
  // Concorde: schlanker Rumpf, Ogivalflügel, Nase senkt sich zum Landen, vier Triebwerke in zwei Kästen
  function buildConcorde() {
    const g = new THREE.Group(), white = lamD(0xeceeee), grey = lamD(0xb8bcc0), dark = lam(0x23272b), blue = lamD(0x1e3a6a), metal = lam(0x6a7076);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9 });
    const ST = [[-24.5, 1.05, 1.15, 1.05, 0.02], [-22.0, 1.4, 1.5, 1.4, 0], [-18.0, 1.5, 1.6, 1.5, 0], [14.0, 1.5, 1.6, 1.5, 0], [20.0, 1.25, 1.35, 1.25, 0.2], [25.0, 0.7, 0.8, 0.6, 0.55], [27.5, 0.2, 0.25, 0.18, 0.75]];
    g.add(seLoft(ST, 18, white, 2));
    for (const sx of [-1, 1]) { g.add(seBand(ST, 2, sx, -0.3, -0.12, -23.5, 25.0, blue, 0.012)); for (let i = 0; i < 26; i++) { const z = -19.5 + i * 1.25; g.add(seBand(ST, 2, sx, 0.25, 0.55, z, z + 0.34, glass, 0.014)); } }
    // die Nase: eigene Gruppe, kippt am Boden nach unten (Sicht beim Landen)
    const droop = new THREE.Group(); droop.position.set(0, 0.3, -24.3); droop.rotation.x = -0.2; g.add(droop);
    droop.add(seLoft([[-6.5, 0.02, 0.02, 0.02, -0.25], [-4.6, 0.38, 0.38, 0.36, -0.18], [-2.4, 0.72, 0.74, 0.7, -0.12], [0, 1.05, 1.15, 1.05, -0.28]], 14, white, 2));
    droop.add(cylZ(0.02, 0.05, 1.5, 4, metal, 0, -0.25, -7.2));
    g.add(seShell(ST, 2, -24.3, -22.6, 0.55, Math.PI - 0.55, glass, 1.012));
    // Ogivalflügel
    const W = [[0, -16], [1.9, -14.5], [3.5, -10], [5.6, -2], [8.2, 6], [10.6, 12], [12.6, 16.5], [12.8, 19.6], [1.2, 21.0]];
    g.add(flatShape(mirrorX(W.map((p) => [p[0] + 1.2 * (p[0] > 0.1 ? 1 : 0), p[1]])), 0.45, white, -1.35));
    for (const sx of [-1, 1]) {
      // Triebwerkskästen unter dem Flügel, je zwei Triebwerke
      g.add(box(3.3, 1.25, 10.5, grey, sx * 4.4, -2.2, 14.2)); g.add(box(3.1, 0.9, 0.2, dark, sx * 4.4, -2.2, 8.9));
      for (const q of [-0.8, 0.8]) g.add(cylZ(0.55, 0.6, 0.6, 10, dark, sx * 4.4 + q, -2.2, 19.6));
      gearAdd(g, box(0.25, 3.2, 0.25, metal, sx * 3.2, -3.4, 5.2)); for (const z of [4.6, 5.8]) for (const q of [-0.35, 0.35]) gearAdd(g, wheel(0.55, 0.3, dark, sx * 3.2 + q, -4.95, z));
      g.add(box(0.2, 0.12, 0.3, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 13.9, -1.1, 18.6));
    }
    const ab = new THREE.Group(); for (const sx of [-1, 1]) for (const q of [-0.8, 0.8]) { const s = glowSprite(0xffa050, 3.4); s.position.set(sx * 4.4 + q, -2.2, 20.4); ab.add(s); } ab.visible = false; g.add(ab);
    // hohe Seitenflosse
    { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(5.6, 7.2); f.lineTo(8.4, 7.4); f.lineTo(9.0, 0); f.closePath(); const fg = new THREE.ExtrudeGeometry(f, { depth: 0.3, bevelEnabled: false }); fg.rotateY(-Math.PI / 2); g.add(mesh(fg, white, 0.15, 1.2, 18.0)); }
    gearAdd(g, box(0.2, 3.2, 0.2, metal, 0, -3.3, -15.5)); for (const q of [-0.3, 0.3]) gearAdd(g, wheel(0.45, 0.25, dark, q, -5.05, -15.5));
    return { group: g, props: [], propSpeed: 0, gearY: 5.5, afterburner: ab, droop, radius: 22, camDist: 64, camUp: 14, eye: [0, 1.15, -22.4] };
  }
  // Gull BJ-7: kleiner Geschäftsreisejet, Triebwerke am Heck, T-Leitwerk, Winglets
  function buildBizjet() {
    const g = new THREE.Group(), white = lamD(0xf0eee8), navy = lamD(0x1e2e4a), gold = lam(0xb8923a), dark = lam(0x23272b), metal = lam(0x8a9298);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9 });
    const ST = [[-7.4, 0.12, 0.12, 0.12, -0.2], [-6.8, 0.48, 0.45, 0.42, -0.12], [-5.6, 0.78, 0.78, 0.72, 0], [-3.8, 0.9, 0.95, 0.85, 0.05], [2.4, 0.9, 0.95, 0.85, 0.05], [4.8, 0.7, 0.8, 0.62, 0.22], [6.6, 0.35, 0.5, 0.3, 0.45], [7.3, 0.12, 0.22, 0.12, 0.55]];
    g.add(seLoft(ST, 16, white, 2.2));
    for (const sx of [-1, 1]) { g.add(seBand(ST, 2.2, sx, -0.25, -0.08, -6.6, 6.6, navy, 0.012)); g.add(seBand(ST, 2.2, sx, -0.05, 0.0, -6.0, 6.0, gold, 0.012));
      for (let i = 0; i < 6; i++) { const z = -3.0 + i * 0.95; g.add(seBand(ST, 2.2, sx, 0.15, 0.48, z, z + 0.4, glass, 0.015)); } }
    g.add(seShell(ST, 2.2, -6.3, -5.2, 0.5, Math.PI - 0.5, glass, 1.012));
    wingPair(g, 5.6, 2.5, 1.0, 0.26, 1.6, 0.35, white, 0.7, -0.55, 0.6);
    for (const sx of [-1, 1]) { const w = fin(g, 1.1, 1.0, 0.5, 0.08, 0.5, white, sx * 6.3, -0.2, 2.3); w.rotation.z = Math.PI / 2 - sx * 0.25;
      // Heckriebwerke
      const x = sx * 1.3; g.add(lathe([[0.2, -1.3], [0.46, -1.15], [0.5, -0.3], [0.44, 0.9], [0.3, 1.3]], 10, white.clone(), x, 0.55, 4.0)); g.add(cylZ(0.36, 0.36, 0.05, 10, dark, x, 0.55, 2.68)); g.add(box(0.7, 0.18, 0.7, white, sx * 0.9, 0.55, 4.0));
      gearAdd(g, box(0.1, 0.8, 0.1, metal, sx * 1.6, -1.05, 1.2)); gearAdd(g, wheel(0.32, 0.18, dark, sx * 1.6, -1.45, 1.2)); g.add(box(0.12, 0.08, 0.2, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 6.35, 0.95, 2.8)); }
    fin(g, 2.4, 2.0, 1.2, 0.14, 1.3, white, 0, 0.6, 5.8); wingPair(g, 2.2, 1.1, 0.6, 0.1, 0.45, 0, white, 0.05, 3.0, 6.9); g.add(box(0.16, 1.6, 1.2, navy, 0, 1.5, 6.2, 0.5, 0, 0));
    gearAdd(g, box(0.08, 0.8, 0.08, metal, 0, -1.05, -5.4)); gearAdd(g, wheel(0.26, 0.14, dark, 0, -1.51, -5.4));
    return { group: g, props: [], propSpeed: 0, gearY: 1.77, afterburner: null, radius: 7, camDist: 20, camUp: 5.5, eye: [0, 0.75, -5.4] };
  }
  // Chinook CH-47: kastenförmiger Rumpf, zwei gegenläufige Rotoren vorn und hinten, Heckrampe, vier Räder
  function buildChinook() {
    const g = new THREE.Group(), olive = lamD(0x4a5038), oliveD = lamD(0x3a402c), dark = lam(0x1e2022), metal = lam(0x5a5e60);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ST = [[-7.9, 0.5, 0.5, 0.6, -0.2], [-7.3, 1.35, 1.2, 1.4, -0.1], [-6.4, 1.75, 1.6, 1.6, 0], [5.8, 1.75, 1.75, 1.6, 0], [7.4, 1.6, 1.8, 0.9, 0.45], [7.9, 1.4, 1.65, 0.3, 0.6]];
    g.add(seLoft(ST, 16, olive, 4));
    g.add(seShell(ST, 4, -7.85, -6.5, 0.2, Math.PI - 0.2, glass, 1.02));
    for (const sx of [-1, 1]) { for (let i = 0; i < 6; i++) g.add(seBand(ST, 4, sx, 0.4, 0.95, -4.5 + i * 1.6, -4.0 + i * 1.6, glass, 0.02));
      g.add(box(0.8, 1.0, 9.0, oliveD, sx * 1.95, -1.0, 0.6));   // Tanks an den Seiten
      for (const z of [-4.4, 2.6]) { gearAdd(g, box(0.18, 0.8, 0.18, metal, sx * 1.4, -1.75, z)); gearAdd(g, wheel(0.45, 0.3, dark, sx * 1.5, -2.25, z)); } }
    // Rotortürme: vorn flach, hinten hoch
    g.add(box(1.6, 0.8, 2.6, olive, 0, 1.9, -5.8)); g.add(seLoft([[2.2, 0.5, 0.3, 0.1, 1.8], [3.6, 1.0, 1.2, 0.1, 1.8], [7.6, 1.2, 2.2, 0.1, 1.8], [8.6, 0.8, 1.9, 0.1, 1.8]], 10, olive, 4));
    g.add(box(1.0, 0.5, 6.6, oliveD, 0, 2.15, -1.6));
    const R1 = rotorGroup(3, 8.6, 0.62, dark, 0.35, metal); R1.position.set(0, 2.55, -5.8); g.add(R1);
    const R2 = rotorGroup(3, 8.6, 0.62, dark, 0.35, metal); R2.position.set(0, 4.25, 6.2); g.add(R2);
    g.add(box(2.6, 0.08, 2.4, oliveD, 0, -1.55, 7.2, -0.2, 0, 0));   // Rampe
    const gun = new THREE.Group(); gun.visible = false; for (const sx of [-1, 1]) { const f = gunnerFig(sx * 1.45, -0.6, -4.8, -sx * 1.35, 0x5a6248); gun.add(f); gun.add(box(0.06, 0.06, 0.6, dark, sx * 1.8, 0.0, -5.6)); } g.add(gun);
    return { group: g, gunners: gun, props: [], rotors: [{ g: R1, axis: 'y', w: 26 }, { g: R2, axis: 'y', w: -26 }], propSpeed: 0, gearY: 2.7, afterburner: null, radius: 12, camDist: 36, camUp: 10, eye: [0, 0.9, -6.6] };
  }
  // Valor V-280: Kipprotor. Die Triebwerke bleiben fest, nur Getriebe und Rotoren schwenken
  function buildV280() {
    const g = new THREE.Group(), grey = lamD(0x4e5459), greyD = lamD(0x3e4448), dark = lam(0x1e2022), metal = lam(0x6a7076);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ST = [[-7.6, 0.15, 0.15, 0.15, -0.3], [-7.0, 0.62, 0.55, 0.55, -0.25], [-5.6, 1.05, 1.0, 0.95, -0.05], [-3.5, 1.15, 1.25, 1.05, 0], [3.0, 1.15, 1.25, 1.05, 0], [5.6, 0.8, 0.9, 0.55, 0.35], [7.8, 0.3, 0.35, 0.22, 0.75]];
    g.add(seLoft(ST, 16, grey, 3));
    g.add(seShell(ST, 3, -6.9, -5.5, 0.35, Math.PI - 0.35, glass, 1.015));
    for (const sx of [-1, 1]) { g.add(seBand(ST, 3, sx, -0.6, 0.8, -2.6, -0.8, greyD, 0.015)); g.add(seBand(ST, 3, sx, 0.25, 0.6, -2.3, -1.4, glass, 0.02)); }
    wingPair(g, 5.9, 2.2, 2.0, 0.34, 0.15, 0.1, grey, 0.6, 1.42, 0.4);
    g.add(box(1.4, 0.35, 2.6, grey, 0, 1.35, 0.4));
    const tilts = [], props = [];
    for (const sx of [-1, 1]) {
      const x = sx * 6.75; g.add(box(0.95, 0.95, 3.2, greyD, x, 1.55, 0.9)); g.add(cylZ(0.38, 0.38, 0.05, 8, dark, x, 1.55, 2.52));
      const t = new THREE.Group(); t.position.set(x, 1.6, -0.4); t.rotation.x = Math.PI / 2; g.add(t); tilts.push(t);   // geparkt: Rotoren oben
      t.add(lathe([[0.15, -1.6], [0.48, -1.2], [0.55, -0.2], [0.5, 0.3]], 10, grey.clone(), 0, 0, 0));
      const pr = propeller(3, 5.0, dark, 0.55); pr.position.set(0, 0, -1.55); t.add(pr); props.push(pr);
      t.add(cylZ(0.22, 0.05, 0.6, 8, metal, 0, 0, -1.9));
      g.add(box(0.12, 0.1, 0.2, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), x + sx * 0.5, 1.55, 1.8));
      const f = new THREE.Mesh(wingGeo(2.4, 2.0, 1.0, 0.14, 1.2, 0), grey); f.rotation.z = Math.PI / 2 - sx * 0.62; f.position.set(sx * 0.35, 0.75, 6.0); g.add(f);   // V-Leitwerk
      gearAdd(g, box(0.14, 0.9, 0.14, metal, sx * 1.2, -1.3, 0.8)); gearAdd(g, wheel(0.42, 0.26, dark, sx * 1.3, -1.7, 0.8));
    }
    gearAdd(g, box(0.12, 0.9, 0.12, metal, 0, -1.3, -5.0)); gearAdd(g, wheel(0.36, 0.2, dark, 0, -1.76, -5.0));
    const gun = new THREE.Group(); gun.visible = false; for (const sx of [-1, 1]) { gun.add(gunnerFig(sx * 0.85, -0.55, -1.7, -sx * 1.35, 0x4a5038)); gun.add(box(0.06, 0.06, 0.6, dark, sx * 1.2, 0.05, -2.3)); } g.add(gun);
    return { group: g, gunners: gun, props, tilt: { g: tilts, k: 1 }, propSpeed: 16, gearY: 2.12, afterburner: null, radius: 12, camDist: 34, camUp: 9, eye: [0, 0.75, -5.6] };
  }
  // Blackjack Tu-160: weißer Schwenkflügelbomber, lange Spitze, vier Triebwerke in zwei Paaren unter dem Flügelansatz
  function buildTu160() {
    const g = new THREE.Group(), white = lamD(0xe4e6e6), grey = lamD(0xb4b8bc), dark = lam(0x23272b), metal = lam(0x6a7076);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9 });
    const ST = [[-27.0, 0.05, 0.05, 0.05, -0.6], [-24.5, 0.8, 0.75, 0.7, -0.45], [-20.0, 1.5, 1.5, 1.4, -0.2], [-15.0, 1.9, 1.85, 1.7, 0], [-6.0, 2.4, 1.8, 1.7, 0], [10.0, 2.2, 1.7, 1.5, 0], [20.0, 1.3, 1.4, 1.0, 0.3], [26.0, 0.4, 0.6, 0.3, 0.7]];
    g.add(seLoft(ST, 18, white, 2.2));
    g.add(seShell(ST, 2.2, -19.2, -16.6, 0.6, Math.PI - 0.6, glass, 1.012));
    g.add(cylZ(0.02, 0.06, 2.0, 4, metal, 0, -0.6, -28.0));
    // fester Flügelansatz (Handschuh), flach, bis an den Schwenkpunkt
    g.add(flatShape(mirrorX([[1.6, -16], [4.5, -6.5], [8.0, 1.0], [8.0, 6.0], [1.6, 9.5]]), 0.6, white, -0.4));
    // Schwenkflügel: Gelenk vorn am Handschuh
    const wings = [];
    for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 7.6, -0.15, 2.5); p.userData.sx = sx; p.rotation.y = -sx * 0.32; g.add(p); wings.push(p);
      const w = new THREE.Mesh(wingGeo(20.5, 5.6, 2.0, 0.42, 3.2, 0.2), white); if (sx < 0) w.scale.x = -1; p.add(w);
      p.add(box(0.14, 0.1, 0.3, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 20.4, 0.25, 3.0));
      // Triebwerkspaare
      g.add(box(4.0, 1.7, 13, grey, sx * 4.6, -1.8, 9.5)); g.add(box(3.6, 1.3, 0.3, dark, sx * 4.6, -1.7, 2.95));
      for (const q of [-0.95, 0.95]) g.add(cylZ(0.7, 0.75, 1.2, 10, dark, sx * 4.6 + q, -1.8, 16.6));
      gearAdd(g, box(0.3, 2.6, 0.3, metal, sx * 3.8, -2.8, 4.4)); for (const z of [3.4, 4.4, 5.4]) for (const q of [-0.42, 0.42]) gearAdd(g, wheel(0.66, 0.34, dark, sx * 3.8 + q, -4.05, z)); }
    const ab = new THREE.Group(); for (const sx of [-1, 1]) for (const q of [-0.95, 0.95]) { const s = glowSprite(0xffa050, 4.2); s.position.set(sx * 4.6 + q, -1.8, 17.6); ab.add(s); } ab.visible = false; g.add(ab);
    // hohe Seitenflosse mit Pendelhöhenleitwerk auf halber Höhe
    { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(6.0, 9.5); f.lineTo(9.6, 9.6); f.lineTo(9.8, 0); f.closePath(); const fg = new THREE.ExtrudeGeometry(f, { depth: 0.4, bevelEnabled: false }); fg.rotateY(-Math.PI / 2); g.add(mesh(fg, white, 0.2, 1.2, 15.8)); }
    wingPair(g, 6.6, 4.2, 2.0, 0.3, 2.4, 0, white, 0.15, 5.2, 21.0);
    gearAdd(g, box(0.26, 2.8, 0.26, metal, 0, -2.8, -17.0)); for (const q of [-0.35, 0.35]) gearAdd(g, wheel(0.55, 0.28, dark, q, -4.16, -17.0));
    return { group: g, props: [], propSpeed: 0, gearY: 4.71, afterburner: ab, swing: { wings, k: 0.32 }, radius: 24, camDist: 70, camUp: 16, eye: [0, 1.25, -17.6] };
  }
  // Dragon Lady U-2: schwarzer Höhenaufklärer, riesige gerade Flügel, Tandemfahrwerk mit Stützrädern an den Flügeln
  function buildU2() {
    const g = new THREE.Group(), black = lamD(0x1c1e22), dark = lam(0x0e1012), metal = lam(0x4a4e52), red = lam(0x7a2a24);
    const glass = new THREE.MeshLambertMaterial({ color: 0x2a3a48, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    const ST = [[-9.6, 0.1, 0.1, 0.1, -0.1], [-8.8, 0.45, 0.45, 0.42, -0.05], [-6.5, 0.72, 0.75, 0.7, 0], [2.0, 0.8, 0.85, 0.78, 0], [6.5, 0.55, 0.6, 0.5, 0.1], [9.4, 0.2, 0.28, 0.18, 0.25]];
    g.add(seLoft(ST, 16, black, 2.2));
    g.add(seLoft([[-6.8, 0.05, 0.04, 0.02, 0.6], [-6.2, 0.42, 0.42, 0.02, 0.62], [-4.9, 0.46, 0.5, 0.02, 0.66], [-4.2, 0.3, 0.26, 0.02, 0.66]], 12, glass, 2.2));
    g.add(seLoft([[-4.3, 0.36, 0.3, 0.02, 0.64], [-1.0, 0.3, 0.18, 0.02, 0.74], [1.5, 0.12, 0.05, 0.02, 0.7]], 10, black, 2.2));
    wingPair(g, 15.4, 2.8, 1.0, 0.28, 0.4, 0.5, black, 0.6, 0.05, 0.5);
    for (const sx of [-1, 1]) { g.add(box(0.7, 0.75, 1.4, black, sx * 0.8, 0.05, -2.6)); g.add(box(0.5, 0.55, 0.05, dark, sx * 0.85, 0.05, -3.32));
      g.add(box(0.12, 0.1, 0.24, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 15.9, 0.6, 0.8)); g.add(box(0.6, 0.12, 0.8, metal, sx * 15.6, 0.45, 0.9));
      gearAdd(g, box(0.06, 1.5, 0.06, metal, sx * 11.0, -0.8, 1.0)); gearAdd(g, wheel(0.22, 0.12, dark, sx * 11.0, -1.43, 1.0)); }
    fin(g, 3.0, 2.8, 1.2, 0.16, 1.3, black, 0, 0.55, 7.6); wingPair(g, 4.2, 1.9, 1.0, 0.14, 0.4, 0, black, 0.2, 0.15, 8.2);
    g.add(box(0.06, 0.4, 0.5, red, 0, 2.6, 8.9));
    gearAdd(g, box(0.14, 0.6, 0.14, metal, 0, -0.95, -1.4)); for (const q of [-0.25, 0.25]) gearAdd(g, wheel(0.42, 0.18, dark, q, -1.23, -1.4));
    gearAdd(g, box(0.1, 0.7, 0.1, metal, 0, -0.95, 7.0)); gearAdd(g, wheel(0.26, 0.14, dark, 0, -1.39, 7.0));
    return { group: g, props: [], propSpeed: 0, gearY: 1.65, afterburner: null, radius: 14, camDist: 34, camUp: 8, eye: [0, 1.05, -5.6] };
  }
  // Tante Ju: dreimotorig, Wellblech, festes Fahrwerk mit Radverkleidungen, Doppelflügel-Klappen
  function buildJu52() {
    const g = new THREE.Group(), silver = lamD(0x9aa0a4), rib = lamD(0x80868a), dark = lam(0x1e2022), metal = lam(0x5a5e62), black = lam(0x2a2c2e);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ST = [[-8.4, 0.62, 0.62, 0.62, 0], [-7.6, 0.98, 1.05, 1.0, 0.05], [-5.6, 1.1, 1.35, 1.15, 0.1], [2.0, 1.05, 1.3, 1.1, 0.15], [6.0, 0.7, 0.9, 0.62, 0.35], [9.2, 0.25, 0.35, 0.22, 0.7]];
    g.add(seLoft(ST, 16, silver, 3.2));
    for (const sx of [-1, 1]) { for (let i = 0; i < 9; i++) g.add(seBand(ST, 3.2, sx, -0.75 + i * 0.22, -0.7 + i * 0.22, -7.6, 8.6, rib, 0.02));   // Wellblech-Rillen
      for (let i = 0; i < 6; i++) g.add(seBand(ST, 3.2, sx, 0.4, 0.9, -3.6 + i * 1.05, -3.0 + i * 1.05, glass, 0.025)); }
    g.add(seShell(ST, 3.2, -6.4, -5.4, 0.5, Math.PI - 0.5, glass, 1.02));
    // Bugmotor: runde Haube, Propeller
    const props = [];
    const nose = (x, y, z, r) => { g.add(lathe([[r * 0.6, -0.6], [r, -0.4], [r, 0.4], [r * 0.85, 0.7]], 12, metal.clone(), x, y, z)); g.add(cylZ(r * 0.55, r * 0.55, 0.05, 10, dark, x, y, z - 0.6)); const sp = new THREE.ConeGeometry(0.22, 0.45, 8); sp.rotateX(-Math.PI / 2); g.add(mesh(sp, metal, x, y, z - 0.85)); const p = propeller(3, 1.65, black, 0.22); p.position.set(x, y, z - 0.75); g.add(p); props.push(p); };
    nose(0, 0.05, -8.9, 0.75);
    // Tiefdecker, dicker Flügel mit Rillen und Klappen dahinter
    const WY = -0.75, WZ = -1.0;
    wingPair(g, 14.2, 4.2, 1.9, 0.62, 0.9, 0.7, silver, 0.9, WY, WZ);
    for (const sx of [-1, 1]) { for (let i = 0; i < 12; i++) g.add(box(0.05, 0.05, 3.6 - i * 0.18, rib, sx * (1.6 + i * 1.1), WY + 0.34 + i * 0.055, WZ + 0.1 + i * 0.05));
      g.add(box(12.6, 0.08, 0.7, silver, sx * 8.0, WY + 0.25, WZ + 2.75, 0, sx * 0.06, sx * 0.05));
      const x = sx * 4.6; g.add(lathe([[0.5, -1.0], [0.62, -0.6], [0.62, 1.4], [0.4, 2.4]], 10, metal.clone(), x, WY + 0.1, WZ - 1.1)); nose(x, WY + 0.1, WZ - 2.2, 0.6);
      // Hauptfahrwerk mit Verkleidung unter den Motoren
      gearAdd(g, strut(new THREE.Vector3(x, WY - 0.3, WZ - 0.6), new THREE.Vector3(x, -2.0, WZ - 0.6), 0.12, metal)); gearAdd(g, strut(new THREE.Vector3(sx * 1.0, -1.0, WZ - 0.4), new THREE.Vector3(x, -2.0, WZ - 0.6), 0.09, metal));
      gearAdd(g, wheel(0.62, 0.32, dark, x, -2.0, WZ - 0.6)); gearAdd(g, lathe([[0.06, -0.8], [0.4, -0.5], [0.42, 0.2], [0.3, 0.75]], 8, silver.clone(), x, -1.9, WZ - 0.6));
      g.add(box(0.12, 0.08, 0.2, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 15.0, WY + 1.2, WZ)); }
    wingPair(g, 4.4, 1.9, 1.1, 0.2, 0.4, 0, silver, 0.3, 0.75, 8.2); fin(g, 3.0, 2.4, 1.4, 0.16, 0.9, silver, 0, 0.8, 8.0);
    gearAdd(g, strut(new THREE.Vector3(0, 0.2, 8.4), new THREE.Vector3(0, -2.3, 8.6), 0.08, metal)); gearAdd(g, wheel(0.32, 0.16, dark, 0, -2.3, 8.6));
    return { group: g, props, propSpeed: 40, gearY: 2.62, afterburner: null, radius: 12, camDist: 32, camUp: 8, eye: [0, 1.0, -5.9] };
  }
  /* ---------- Flughafen ---------- */
  let glowTex = null;
  /* ---------- facettierter Rumpf aus Achteck-Querschnitten: [z, Breite, Höhe oben, Tiefe unten] ---------- */
  function facetLoft(st, mat, yOff) {
    const v = [], idx = [], y00 = yOff || 0;
    st.forEach(([z, w, h, hb, yc]) => { const y0 = y00 + (yc || 0); v.push(-w, y0, z, -0.7 * w, y0 + 0.8 * h, z, -0.3 * w, y0 + h, z, 0.3 * w, y0 + h, z, 0.7 * w, y0 + 0.8 * h, z, w, y0, z, 0.6 * w, y0 - hb, z, -0.6 * w, y0 - hb, z); });
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, b = i * 8 + (k + 1) % 8, c = (i + 1) * 8 + k, d = (i + 1) * 8 + (k + 1) % 8; idx.push(a, c, b, b, c, d); }
    for (let k = 1; k < 7; k++) idx.push(0, k + 1, k);
    const li = (st.length - 1) * 8; for (let k = 1; k < 7; k++) idx.push(li, li + k, li + k + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    return new THREE.Mesh(g, mat);
  }
  function rotorGroup(n, len, chord, mat, hubR, hubMat) {
    const r = new THREE.Group();
    for (let i = 0; i < n; i++) { const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / n; h.add(box(len, 0.06, chord, mat, len / 2 + 0.3, 0, 0)); r.add(h); }
    r.add(mesh(new THREE.CylinderGeometry(hubR, hubR, 0.3, 8), hubMat, 0, 0, 0));
    return r;
  }

  /* ---------- Rumpf mit abgerundet-eckigem Querschnitt (Superellipse): [z, Halbbreite, Höhe oben, Tiefe unten, Mitte] ---------- */
  function seLoft(st, seg, mat, n, noCap) {
    const e = 2 / (n || 3), v = [], idx = [];
    st.forEach(([z, rx, top, bot, yc, xc]) => { for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v.push((xc || 0) + rx * Math.sign(c) * Math.pow(Math.abs(c), e), (yc || 0) + (s >= 0 ? top : bot) * Math.sign(s) * Math.pow(Math.abs(s), e), z); } });
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
    const L = (st.length - 1) * seg; if (!noCap) for (let k = 1; k < seg - 1; k++) idx.push(L, L + k, L + k + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  // Band auf der Rumpfseite zwischen zwei Höhen, folgt der Verjüngung (für Zierstreifen und Fenster)
  function seBand(st, n, sx, y0, y1, z0, z1, mat, out) {
    const xAt = (rx, top, bot, yc, y) => { const r = y >= yc ? top : bot, q = Math.min(0.999, Math.abs((y - yc) / r)); return rx * Math.pow(1 - Math.pow(q, n), 1 / n); };
    const lerpSt = (z) => { for (let i = 0; i < st.length - 1; i++) if (z <= st[i + 1][0]) { const t = (z - st[i][0]) / (st[i + 1][0] - st[i][0]); return st[i].map((v, k) => v + (st[i + 1][k] - v) * t); } return st[st.length - 1]; };
    const zs = [z0]; for (const s of st) if (s[0] > z0 && s[0] < z1) zs.push(s[0]); zs.push(z1);
    const v = [], idx = [], f = 1 + (out || 0.02);
    const R = 6;   // mehrere Reihen über die Höhe, damit das Band der Rundung folgt
    zs.forEach((z) => { const [, rx, top, bot, yc] = lerpSt(z); const a = typeof y0 === 'function' ? y0(z) : y0, b = typeof y1 === 'function' ? y1(z) : y1;
      for (let r = 0; r <= R; r++) { const y = a + (b - a) * r / R; v.push(sx * xAt(rx, top, bot, yc || 0, y) * f, y, z); } });
    const W = R + 1;
    for (let i = 0; i < zs.length - 1; i++) for (let r = 0; r < R; r++) { const p = i * W + r, q = p + W; if (sx < 0) idx.push(p, q, p + 1, p + 1, q, q + 1); else idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }

  /* ---------- Viersitzer-Hochdecker (Cessna-172-artig): kantiger Rumpf, Rundum-Kabine, Rechteck-/Trapezflügel mit Streben, Radverkleidungen ---------- */
  function buildCessna() {
    const g = new THREE.Group();
    const white = lamD(0xe9e5dc), blue = lam(0x24466e), red = lam(0xa8432f), dark = lam(0x24282c), grey = lam(0x9aa2a8);
    const glass = new THREE.MeshLambertMaterial({ color: 0x2c3c4a, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    const N = 3.2, ST = [
      [-4.3, 0.42, 0.34, 0.36, -0.05], [-3.95, 0.6, 0.5, 0.52, -0.05], [-3.3, 0.68, 0.62, 0.58, -0.04], [-2.65, 0.73, 0.74, 0.62, -0.02],
      [-2.15, 0.78, 1.04, 0.64, 0], [-1.6, 0.8, 1.32, 0.64, 0], [-0.2, 0.8, 1.34, 0.62, 0], [0.55, 0.76, 1.24, 0.56, 0],
      [1.6, 0.62, 0.86, 0.46, 0.02], [3.0, 0.46, 0.58, 0.34, 0.06], [4.6, 0.3, 0.44, 0.24, 0.1], [6.0, 0.17, 0.36, 0.14, 0.14], [6.35, 0.1, 0.28, 0.1, 0.16]];
    g.add(seLoft(ST, 18, white, N));
    // Zierstreifen: blau mit rotem Begleitstreifen, schwingt zum Heck hin nach oben
    for (const sx of [-1, 1]) {
      g.add(seBand(ST, N, sx, (z) => -0.2 + Math.max(0, z - 0.5) * 0.045, (z) => 0.02 + Math.max(0, z - 0.5) * 0.05, -3.9, 6.0, blue));
      g.add(seBand(ST, N, sx, (z) => -0.3 + Math.max(0, z - 0.5) * 0.04, (z) => -0.24 + Math.max(0, z - 0.5) * 0.044, -3.6, 5.6, red));
      // Seitenfenster: Tür, hinteres Fenster, schräges Heckfenster
      g.add(seBand(ST, N, sx, 0.62, 1.16, -1.55, -0.55, glass, 0.025));
      g.add(seBand(ST, N, sx, 0.62, 1.12, -0.42, 0.45, glass, 0.025));
      g.add(seBand(ST, N, sx, 0.6, (z) => 1.08 - (z - 0.55) * 0.3, 0.55, 1.35, glass, 0.025));
    }
    // Frontscheibe als geneigte Platte über der Rumpfkante
    // Front- und Heckscheibe als Schale auf der Rumpfoberseite (folgt der Rundung)
    const shell = (z0, z1, a0, a1) => {
      const e = 2 / N, v = [], idx = [], zs = [z0]; for (const s of ST) if (s[0] > z0 && s[0] < z1) zs.push(s[0]); zs.push(z1);
      const at = (z) => { for (let i = 0; i < ST.length - 1; i++) if (z <= ST[i + 1][0]) { const t = (z - ST[i][0]) / (ST[i + 1][0] - ST[i][0]); return ST[i].map((q, k) => q + (ST[i + 1][k] - q) * t); } return ST[ST.length - 1]; };
      const A = 8;
      zs.forEach((z) => { const [, rx, top, , yc] = at(z); for (let k = 0; k <= A; k++) { const a = a0 + (a1 - a0) * k / A, c = Math.cos(a), sn = Math.sin(a); v.push(rx * 1.02 * Math.sign(c) * Math.pow(Math.abs(c), e), yc + top * 1.015 * Math.pow(sn, e), z); } });
      for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < A; k++) { const p = i * (A + 1) + k, q = p + A + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.setIndex(idx); gg.computeVertexNormals(); return new THREE.Mesh(gg, glass);
    };
    g.add(shell(-2.6, -1.62, 0.42, Math.PI - 0.42));
    g.add(shell(0.62, 1.5, 0.75, Math.PI - 0.75));
    // Motorhaube: Lufteinlässe, Auspuff, Spinner, Propeller
    for (const sx of [-1, 1]) g.add(box(0.3, 0.16, 0.1, dark, sx * 0.25, 0.12, -4.28));
    g.add(box(0.12, 0.12, 0.45, grey, 0.35, -0.6, -2.9, 0.2, 0, 0));
    const sp = new THREE.ConeGeometry(0.33, 0.62, 10); sp.rotateX(-Math.PI / 2); g.add(mesh(sp, white, 0, -0.04, -4.62));
    const prop = propeller(2, 1.9, dark, 0.2); prop.position.set(0, -0.04, -4.42); g.add(prop);
    // Flügel: Rechteck-Innenteil, trapezförmiges Außenteil, leichte V-Stellung, oben auf der Kabine
    const WY = 1.36, WZ = -0.95;
    wingPair(g, 2.35, 1.62, 1.62, 0.2, 0, 0.06, white, 0.5, WY, WZ);
    wingPair(g, 3.15, 1.62, 1.08, 0.18, -0.27, 0.1, white, 2.85, WY + 0.06, WZ);
    g.add(box(1.02, 0.12, 1.62, white, 0, WY, WZ));
    for (const sx of [-1, 1]) {
      g.add(box(0.06, 0.06, 0.5, blue, sx * 6.0, WY + 0.16, WZ - 0.15));                     // Randbogen-Akzent
      g.add(box(0.14, 0.1, 0.26, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 6.02, WY + 0.16, WZ - 0.55));
      // Strebe vom Rumpfboden zur Flügelunterseite
      g.add(strut(new THREE.Vector3(sx * 0.7, -0.4, -0.7), new THREE.Vector3(sx * 3.15, WY - 0.06, WZ + 0.05), 0.07, grey));
      // Federstahl-Hauptfahrwerk mit Radverkleidung
      g.add(strut(new THREE.Vector3(sx * 0.6, -0.55, 0.15), new THREE.Vector3(sx * 1.45, -1.35, 0.2), 0.07, grey));
      g.add(wheel(0.33, 0.18, dark, sx * 1.5, -1.47, 0.2));
      g.add(lathe([[0.05, -0.55], [0.2, -0.4], [0.24, -0.05], [0.2, 0.35], [0.06, 0.62]], 8, white.clone(), sx * 1.5, -1.38, 0.2));
    }
    // Bugfahrwerk mit Verkleidung
    g.add(box(0.08, 0.95, 0.1, grey, 0, -0.95, -3.25)); g.add(wheel(0.28, 0.14, dark, 0, -1.52, -3.3));
    g.add(lathe([[0.04, -0.45], [0.17, -0.32], [0.2, 0], [0.16, 0.3], [0.05, 0.48]], 8, white.clone(), 0, -1.44, -3.3));
    // Leitwerk: gepfeiltes Seitenleitwerk mit Rückenflosse, rechteckiges Höhenleitwerk
    wingPair(g, 1.85, 1.25, 0.85, 0.12, 0.18, 0, white, 0.1, 0.2, 5.65);
    fin(g, 1.75, 1.75, 0.85, 0.13, 1.15, white, 0, 0.42, 5.55);
    { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.4, 0); s.lineTo(1.4, 0.42); s.closePath();
      const dg = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); dg.rotateY(-Math.PI / 2); g.add(mesh(dg, white, 0.05, 0.42, 3.4)); }
    g.add(box(0.15, 0.5, 0.85, blue, 0, 1.45, 6.15, 0.55, 0, 0));
    g.add(box(0.1, 0.08, 0.14, bas(0xffffff, { fog: false }), 0, 0.3, 6.42));
    g.add(box(0.04, 0.45, 0.05, dark, 0, 1.55, 0.6)); g.add(box(0.03, 0.22, 0.12, dark, 0, -0.54, 1.6, -0.4, 0, 0));   // Antennen
    return { group: g, props: [prop], propSpeed: 52, gearY: 1.8, afterburner: null, radius: 6, camDist: 18, camUp: 5, eye: [0, 1.05, -1.3] };
  }

  /* ---------- Regional-Turboprop (Dash-8-artig): runder Rumpf, Hochdecker, lange Gondeln über und unter dem Flügel, T-Leitwerk ---------- */
  function buildTurboprop() {
    const g = new THREE.Group();
    const white = lamD(0xe3e1da), belly = lamD(0x9aa1a6), blue = lamD(0x2f4f6e), teal = lam(0x5f8f8a), dark = lam(0x23272b), grey = lam(0x8a9298), cream = lam(0xe8dcb0);
    const glass = new THREE.MeshLambertMaterial({ color: 0x24323d, transparent: true, opacity: 0.9 });
    const ST = [[-13.75, 0.15, 0.15, 0.15, -0.45], [-13.35, 0.9, 0.82, 0.86, -0.36], [-12.4, 1.5, 1.42, 1.45, -0.2], [-11.0, 1.88, 1.84, 1.86, -0.05], [-9.5, 2.0, 2.0, 2.0, 0],
      [9.0, 2.0, 2.0, 2.0, 0], [11.0, 1.86, 1.8, 1.72, 0.22], [13.0, 1.42, 1.36, 1.22, 0.62], [15.0, 0.82, 0.78, 0.64, 1.02], [16.0, 0.3, 0.3, 0.26, 1.2]];
    g.add(seLoft(ST, 22, white, 2));
    g.add(seShell(ST, 2, -13.2, 15.6, Math.PI + 0.42, Math.PI * 2 - 0.42, belly, 1.006));       // grauer Bauch
    for (const sx of [-1, 1]) {
      g.add(seBand(ST, 2, sx, -0.62, -0.3, -13.0, 15.4, blue, 0.012));                          // Zierlinie
      g.add(seBand(ST, 2, sx, -0.2, -0.1, -12.6, 14.6, teal, 0.012));
      for (let i = 0; i < 17; i++) { const z = -8.4 + i * 1.02; g.add(seBand(ST, 2, sx, 0.28, 0.78, z, z + 0.4, glass, 0.014)); }
      // Türen: vorne Passagiertür (links) bzw. Servicetür, hinten Frachttür
      const dz = sx < 0 ? -10.4 : -10.2;
      g.add(seBand(ST, 2, sx, -1.15, 1.05, dz, dz + 0.08, dark, 0.016)); g.add(seBand(ST, 2, sx, -1.15, 1.05, dz + 1.0, dz + 1.08, dark, 0.016));
      g.add(seBand(ST, 2, sx, 0.4, 0.75, dz + 0.35, dz + 0.72, glass, 0.016));
      g.add(seBand(ST, 2, sx, -0.9, 1.0, 10.0, 10.08, dark, 0.016)); g.add(seBand(ST, 2, sx, -0.9, 1.0, 11.2, 11.28, dark, 0.016));
    }
    // Cockpitscheiben
    g.add(seShell(ST, 2, -12.45, -11.35, 0.42, Math.PI - 0.42, glass, 1.012));
    g.add(box(0.12, 0.9, 0.14, white, 0, 1.15, -11.95, -0.6, 0, 0));
    for (const sx of [-1, 1]) g.add(seBand(ST, 2, sx, 0.35, 0.95, -11.25, -10.75, glass, 0.014));
    // Hochdecker mit Rumpfverkleidung
    const WY = 2.18, WZ = -0.8;
    wingPair(g, 13.6, 3.7, 1.55, 0.46, 0.4, 0.32, white, 0.9, WY, WZ);
    g.add(seLoft([[-3.9, 0.4, 0.1, 0.05, 1.98], [-2.8, 1.25, 0.42, 0.1, 1.98], [1.2, 1.25, 0.42, 0.1, 1.98], [3.0, 0.7, 0.3, 0.1, 1.98], [4.0, 0.25, 0.15, 0.05, 1.96]], 14, white, 2.4));
    const props = [];
    for (const sx of [-1, 1]) {
      const x = sx * 4.9, NY = 1.6;
      const nac = seLoft([[-6.0, 0.32, 0.32, 0.32, 0], [-5.5, 0.82, 0.82, 0.85, 0], [-4.6, 0.95, 1.0, 1.05, 0], [-1.6, 0.92, 1.12, 1.2, 0.08], [2.0, 0.78, 0.95, 1.0, 0.18], [4.2, 0.46, 0.6, 0.56, 0.3], [5.2, 0.14, 0.24, 0.2, 0.36]], 14, white.clone(), 2.2);
      nac.position.set(x, NY, 0); g.add(nac);
      g.add(box(0.9, 0.4, 0.8, dark, x, NY - 0.78, -5.2));                                   // Lufteinlass unter dem Spinner
      g.add(box(0.26, 0.16, 0.8, dark, x + sx * 0.62, NY + 0.92, -0.3));                     // Abgasöffnung
      const sp = new THREE.ConeGeometry(0.42, 1.05, 10); sp.rotateX(-Math.PI / 2); g.add(mesh(sp, grey, x, NY, -6.45));
      const p = propeller(6, 2.15, dark, 0.3); p.position.set(x, NY, -6.05); g.add(p); props.push(p);
      // Hauptfahrwerk in der Gondel
      gearAdd(g, box(0.18, 2.6, 0.26, grey, x, -0.75, 0.9)); gearAdd(g, box(0.12, 1.5, 0.12, dark, x, -0.4, 1.6, 0.5, 0, 0));
      gearAdd(g, wheel(0.56, 0.36, dark, x - 0.24, -2.34, 0.9)); gearAdd(g, wheel(0.56, 0.36, dark, x + 0.24, -2.34, 0.9));
      g.add(box(0.24, 0.12, 0.4, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 14.55, WY + 0.36, WZ + 0.25));
    }
    // T-Leitwerk mit Rückenflosse, Logo am Seitenleitwerk
    fin(g, 5.1, 4.9, 2.6, 0.32, 3.2, blue, 0, 1.55, 11.9);
    { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(3.0, 0); s.lineTo(3.0, 0.9); s.closePath();
      const dg = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false }); dg.rotateY(-Math.PI / 2); g.add(mesh(dg, blue, 0.13, 1.55, 7.3)); }
    for (const sx of [-1, 1]) { g.add(roundel(0.85, cream, sx * 0.17, 4.1, 14.0, true)); g.add(roundel(0.5, teal, sx * 0.19, 4.1, 14.0, true)); }
    wingPair(g, 4.4, 2.4, 1.3, 0.24, 0.9, 0, white, 0, 6.7, 15.0);
    g.add(box(0.7, 0.5, 2.6, blue, 0, 6.72, 15.3));
    // Bugfahrwerk, Lichter
    gearAdd(g, box(0.14, 1.9, 0.2, grey, 0, -1.25, -10.3)); gearAdd(g, wheel(0.42, 0.24, dark, -0.18, -2.3, -10.3)); gearAdd(g, wheel(0.42, 0.24, dark, 0.18, -2.3, -10.3));
    g.add(box(0.3, 0.2, 0.3, bas(0xff2a1a, { fog: false }), 0, 2.45, 2.6)); g.add(box(0.3, 0.2, 0.3, bas(0xff2a1a, { fog: false }), 0, -2.05, 1.0));
    g.add(box(0.06, 0.6, 0.35, dark, 0, 2.3, -6.0, -0.4, 0, 0));                                  // Antenne
    return { group: g, props, propSpeed: 34, gearY: 2.9, afterburner: null, radius: 15, camDist: 50, camUp: 13, eye: [0, 1.1, -11.4] };
  }

  /* ---------- Rumpf aus elliptischen Querschnitten: [z, Halbbreite, Halbhöhe, Mittenhöhe] ---------- */
  function ellLoft(st, seg, mat) {
    const v = [], idx = [];
    st.forEach(([z, rx, ry, yc]) => { for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; v.push(Math.cos(a) * rx, yc + Math.sin(a) * ry, z); } });
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    mat.side = THREE.DoubleSide; return new THREE.Mesh(g, mat);
  }

  /* ---------- Schwerer Transporter (C-5-artig): Buckel, Schulterflügel mit Hängeflügel, Triebwerke an Pylonen, hochgezogenes Heck, T-Leitwerk ---------- */
  function buildGalaxy() {
    const g = new THREE.Group();
    const body = lamD(0x7c848b), lt = lamD(0x8d959c), belly = lamD(0x6c747b), dark = lam(0x23272b), glass = lam(0x1a242c, { transparent: true, opacity: 0.85 }), metal = lam(0x5d646b);
    g.add(ellLoft([[-36.8, 0.5, 0.45, 0.3], [-36.0, 2.0, 1.8, 0.5], [-34.5, 3.3, 3.0, 0.6], [-32.0, 4.15, 4.0, 0.5], [-28.5, 4.45, 4.5, 0.35], [-20, 4.45, 4.55, 0.3], [10, 4.45, 4.45, 0], [16, 4.35, 4.25, 0.35], [22, 3.8, 3.4, 1.5], [28, 2.75, 2.35, 2.9], [33, 1.6, 1.35, 3.9], [36.5, 0.55, 0.5, 4.4]], 14, body));
    const hump = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), body); hump.scale.set(3.2, 1.7, 17); hump.position.set(0, 3.55, -15.5); g.add(hump);
    // Cockpitscheiben, Bugvisier-Fuge, Fenster
    {
      // Scheiben direkt auf der Bugrundung: Querschnitt an z interpolieren, Paneele entlang der Normalen ausrichten
      const ST = [[-36.0, 2.0, 1.8, 0.5], [-34.5, 3.3, 3.0, 0.6], [-32.0, 4.15, 4.0, 0.5], [-28.5, 4.45, 4.5, 0.35]];
      const sec = (z) => { for (let i = 0; i < ST.length - 1; i++) if (z <= ST[i + 1][0]) { const t = (z - ST[i][0]) / (ST[i + 1][0] - ST[i][0]); return ST[i].map((v, k) => v + (ST[i + 1][k] - v) * t); } return ST[ST.length - 1]; };
      const frame = lam(0x2a2f34), win = lam(0x101820);
      const pane = (a, z, w, h) => {
        const [, rx, ry, yc] = sec(z), [, rx2, ry2] = sec(z + 0.5);
        const c = Math.cos(a), sn = Math.sin(a), slope = ((rx2 - rx) * Math.abs(c) + (ry2 - ry) * sn) / 0.5;
        const p = new THREE.Vector3(c * (rx + 0.04), yc + sn * (ry + 0.04), z), n = new THREE.Vector3(c * (ry / rx), sn, -slope).normalize();
        const m = box(w, h, 0.07, win, 0, 0, 0); m.position.copy(p); m.lookAt(p.clone().add(n)); g.add(m);
        const f = box(w + 0.16, h + 0.16, 0.04, frame, 0, 0, 0); f.position.copy(p).addScaledVector(n, -0.03); f.lookAt(p.clone().add(n)); g.add(f);
      };
      for (let i = -3; i <= 3; i++) pane(Math.PI / 2 + i * 0.27, -33.5 + Math.abs(i) * 0.12, 0.92, 0.6);   // umlaufendes Scheibenband
      for (const sx of [-1, 1]) pane(Math.PI / 2 - sx * 1.2, -32.4, 0.7, 0.5);                            // seitliche Schiebefenster
    }
    for (const sx of [-1, 1]) {
      // Oberdeck-Fenster auf der Buckelflanke, Unterdeck-Fenster auf der Rumpfseite (Position aus den Flächen berechnet)
      for (let z = -27; z <= -5; z += 2.2) {
        const y = 4.45, zz = (z + 15.5) / 17, s2 = 1 - zz * zz, q = (y - 3.55) / 1.7;
        const xh = s2 > q * q ? 3.2 * Math.sqrt(s2 - q * q) : 0, xf = 4.45 * Math.sqrt(Math.max(0, 1 - ((y - 0.3) / 4.55) ** 2));
        if (xh > xf + 0.1) g.add(box(0.08, 0.3, 0.34, glass, sx * (xh + 0.01), y, z, 0, 0, sx * 0.45));
      }
      for (let z = -2; z <= 12; z += 3.5) { const y = 1.4, yc = z < 10 ? 0.3 - 0.3 * (z + 20) / 30 : 0; g.add(box(0.08, 0.32, 0.32, glass, sx * (4.45 * Math.sqrt(1 - ((y - yc) / 4.5) ** 2) + 0.01), y, z, 0, 0, sx * 0.12)); }
      g.add(roundel(1.0, lam(0x2d4a7a), sx * 4.46, 0.6, 14, true)); g.add(roundel(0.45, lam(0xdfe3e6), sx * 4.5, 0.6, 14, true));
      // Fahrwerksgondeln (lang, flach an der Unterseite)
      g.add(ellLoft([[-12, 0.4, 0.4, -3.2], [-10, 1.4, 1.4, -3.4], [3, 1.4, 1.4, -3.4], [6, 0.4, 0.4, -3.2]], 8, belly.clone()).translateX(sx * 3.7));
      for (const z of [-8.5, -5.5, -2.5, 0.5]) { gearAdd(g, wheel(0.95, 0.75, dark, sx * 3.5, -5.4, z)); gearAdd(g, wheel(0.95, 0.75, dark, sx * 4.4, -5.4, z)); }
    }
    g.add(box(0.06, 4.4, 0.06, dark, 0, 0.3, -34.8));                                         // Visierfuge
    gearAdd(g, box(0.3, 1.4, 0.3, dark, 0, -4.6, -27)); gearAdd(g, wheel(0.9, 0.7, dark, -0.5, -5.45, -27)); gearAdd(g, wheel(0.9, 0.7, dark, 0.5, -5.45, -27));
    // geschlossene Heckrampe: nur die Fugen liegen auf der Rumpfunterseite
    for (const sx of [-1, 1]) g.add(strut(new THREE.Vector3(sx * 1.7, -2.5, 19.5), new THREE.Vector3(sx * 1.1, 1.75, 30.5), 0.07, dark));
    g.add(strut(new THREE.Vector3(-1.1, 1.62, 30.5), new THREE.Vector3(1.1, 1.62, 30.5), 0.07, dark));
    // Schulterflügel: 25° Pfeilung, Hängeflügel
    const SPAN = 33, RX = 2.0, RY = 4.3, RZ = -4, RC = 13, TC = 4.6, LES = 15.4, DH = -2.0;
    const SW = LES + TC / 2 - RC / 2;
    wingPair(g, SPAN, RC, TC, 1.1, SW, DH, body, RX, RY, RZ);
    g.add(box(6.5, 1.5, 12.5, body, 0, 4.45, RZ));
    const props = [];
    for (const sx of [-1, 1]) for (const ex of [10.5, 20.5]) {
      const k = (ex - RX) / SPAN, x = sx * ex, yw = RY + DH * k, zLE = RZ - RC / 2 + LES * k;
      const ny = yw - 2.7, nz = zLE - 2.2;
      g.add(lathe([[1.22, -3.7], [1.5, -3.3], [1.55, -1.0], [1.4, 2.0], [0.95, 3.4], [0.55, 3.9]], 12, lt.clone(), x, ny, nz));
      g.add(cylZ(1.25, 1.25, 0.2, 12, dark, x, ny, nz - 3.6));
      const fan = propeller(10, 1.1, metal, 0.2); fan.position.set(x, ny, nz - 3.45); g.add(fan); props.push(fan);
      g.add(cylZ(0.55, 0.35, 0.8, 8, dark, x, ny, nz + 4.1));
      g.add(box(0.42, 2.0, 5.6, body, x, ny + 1.55, nz + 1.4, 0.12, 0, 0));                         // Pylon
    }
    // T-Leitwerk
    fin(g, 15.5, 12, 6.5, 0.9, 8.5, body, 0, 4.2, 26.8);
    wingPair(g, 11.5, 6.2, 3.0, 0.6, 3.6, 0, body, 0, 19.5, 35.0);
    g.add(box(1.3, 1.2, 6.5, body, 0, 19.6, 35.3));
    g.add(box(0.5, 0.4, 0.5, bas(0xff2a1a, { fog: false }), 0, 20.3, 38.2));
    for (const sx of [-1, 1]) g.add(box(0.4, 0.25, 0.5, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * (RX + SPAN - 0.2), RY + DH + 0.1, RZ + LES - RC / 2 + TC * 0.4));
    return { group: g, props, propSpeed: 40, gearY: 6.35, afterburner: null, radius: 40, camDist: 140, camUp: 34, eye: [0, 3.4, -30.5] };
  }

  /* ---------- Tarnkappenbomber (B-2-artig): Nurflügel mit Profil, Mittelrumpf, Sägezahn-Hinterkante ---------- */
  function buildB2() {
    const g = new THREE.Group();
    const skin = lamD(0x5b6168), hi = lamD(0x656c74), deck = lamD(0x80868c), dark = lam(0x16191c), seam = lam(0x4b5056), lip = lamD(0x2a2e33), ti = lam(0x3a3f44);
    const glass = new THREE.MeshLambertMaterial({ color: 0x1d2a33, transparent: true, opacity: 0.94, side: THREE.DoubleSide });
    // Grundriss nach den echten B-2-Eckpunkten (Fuß → m): Nase, Flügelspitze, Hinterkante als Doppel-W mit äußerer Spitze nahe dem Flügelende
    const HS = 26.21, LE = (x) => -10.25 + 18.17 * Math.min(x, HS) / HS;
    const TEP = [[0, 10.26], [3.96, 7.05], [6.5, 9.0], [13.36, 4.44], [22.13, 11.02], [HS, 7.92]];
    const TE = (x) => { for (let i = 0; i < TEP.length - 1; i++) if (x <= TEP[i + 1][0]) { const [x0, z0] = TEP[i], [x1, z1] = TEP[i + 1]; return z0 + (z1 - z0) * (x - x0) / (x1 - x0); } return TEP[TEP.length - 1][1]; };
    const TH = (x) => 0.2 + 2.5 * Math.pow(Math.max(0, 1 - x / 7), 1.25) + 0.45 * Math.max(0, 1 - x / HS) + (x > 3 && x < 8 ? 0.55 * Math.sin((x - 3) / 5 * Math.PI) : 0);
    const XS = [0, 0.6, 1.3, 2.1, 3, 3.96, 5, 6.5, 7.5, 8.5, 10, 11.5, 13.36, 15, 17, 19, 21, 22.13, 23.5, 25, HS];
    const CF = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, 1];
    // Profil: spitzer "Schnabel" vorne in der Mitte, sonst flaches Flügelprofil
    const prof = (c) => c < 0.28 ? Math.pow(c / 0.28, 0.55) : 1 - Math.pow((c - 0.28) / 0.72, 1.5);
    const chord = (x) => { const a = Math.abs(x), le = LE(a); return [le, Math.max(le + 0.4, TE(a))]; };
    const topY = (x, z) => { const a = Math.abs(x), [le, te] = chord(a), c = Math.min(1, Math.max(0, (z - le) / (te - le))); return TH(a) * 0.6 * prof(c); };
    const botY = (x, z) => { const a = Math.abs(x), [le, te] = chord(a), c = Math.min(1, Math.max(0, (z - le) / (te - le))); return -TH(a) * 0.3 * prof(c); };
    const v = [], idx = [], NC = CF.length;
    const stations = XS.slice(1).reverse().map((x) => -x).concat(XS);
    stations.forEach((sx) => {
      const x = Math.abs(sx), [le, te] = chord(x), t = TH(x);
      for (const c of CF) v.push(sx, t * 0.6 * prof(c), le + (te - le) * c);
      for (const c of CF) v.push(sx, -t * 0.3 * prof(c), le + (te - le) * c);
    });
    const S = 2 * NC;
    for (let i = 0; i < stations.length - 1; i++) for (let k = 0; k < NC - 1; k++) {
      const a = i * S + k, b = a + 1, c = a + S, d = c + 1;
      idx.push(a, c, b, b, c, d);
      const e = a + NC, f2 = e + 1, h = e + S, j = h + 1;
      idx.push(e, f2, h, f2, j, h);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, skin));
    // Fläche auf die Oberseite (top) oder Unterseite legen: Ecken (x,z) im Uhrzeigersinn, Raster folgt der Wölbung
    const drape = (q, mat, off, bottom) => {
      const n = 6, vv = [], ii = [], f = bottom ? botY : topY, o = off || 0.03;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const u = i / n, w = j / n;
        const x = (1 - u) * (1 - w) * q[0][0] + u * (1 - w) * q[1][0] + u * w * q[2][0] + (1 - u) * w * q[3][0];
        const z = (1 - u) * (1 - w) * q[0][1] + u * (1 - w) * q[1][1] + u * w * q[2][1] + (1 - u) * w * q[3][1];
        vv.push(x, f(x, z) + (bottom ? -o : o), z);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; ii.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3)); gg.setIndex(ii); gg.computeVertexNormals();
      const m = mat.clone(); m.side = THREE.DoubleSide; return new THREE.Mesh(gg, m);
    };
    // Cockpit: zwei große Frontscheiben, zwei kleine Seitenscheiben, dunkle Einfassung
    g.add(drape([[-1.75, -8.55], [1.75, -8.55], [2.05, -6.45], [-2.05, -6.45]], lip, 0.02));
    for (const sx of [-1, 1]) {
      g.add(drape([[sx * 0.12, -8.35], [sx * 1.05, -8.15], [sx * 1.15, -7.15], [sx * 0.12, -7.25]], glass, 0.05));
      g.add(drape([[sx * 1.3, -7.95], [sx * 1.85, -7.6], [sx * 1.9, -6.85], [sx * 1.38, -6.95]], glass, 0.05));
    }
    // Triebwerkshöcker mit gezackten Einläufen, Grenzschicht-Spalt, Abgasrinnen mit hellen Hitzekacheln
    const humps = [];
    for (const sx of [-1, 1]) {
      const hx = sx * 4.6, HS = [];
      for (const [z, w, h] of [[-4.6, 1.45, 0.35], [-3.8, 1.6, 0.6], [-2.4, 1.6, 0.62], [0.2, 1.5, 0.5], [2.4, 1.3, 0.32], [3.9, 1.1, 0.12]]) {
        const yc = topY(hx, z); HS.push([z, w, h, Math.max(0.4, yc + 0.3), yc, hx]);
      }
      g.add(seLoft(HS, 20, hi.clone(), 3, true));
      humps.push(HS);
      // Einlaufmund (dunkel, leicht zurückversetzt) und Zackenlippe
      const IN = HS[0], mz = IN[0] + 0.08;
      g.add(seLoft([[mz, IN[1] * 0.92, IN[2] * 0.85, 0.05, IN[4] + 0.02, hx], [mz + 0.6, IN[1] * 0.9, IN[2] * 0.8, 0.05, IN[4] + 0.02, hx]], 16, dark.clone(), 3));
      const zz = new THREE.Shape(); zz.moveTo(-1.5, 0);
      for (const [px, pz] of [[-1.1, -0.45], [-0.55, 0], [0, -0.45], [0.55, 0], [1.1, -0.45], [1.5, 0], [1.5, 0.12], [-1.5, 0.12]]) zz.lineTo(px, pz);
      const zg = new THREE.ExtrudeGeometry(zz, { depth: 0.06, bevelEnabled: false }); zg.rotateX(Math.PI / 2);
      g.add(mesh(zg, lip, hx, IN[4] + IN[2] + 0.04, IN[0] - 0.02));
      g.add(drape([[hx - sx * 1.6, -5.4], [hx + sx * 1.6, -5.4], [hx + sx * 1.5, -4.55], [hx - sx * 1.5, -4.55]], seam, 0.02));      // Grenzschicht-Abweiser
      // Abgas: schmaler dunkler Schlitz, dahinter heller Kachelbereich bis zur Hinterkante
      g.add(drape([[hx - 1.05, 3.8], [hx + 1.05, 3.8], [hx + 1.05, 4.25], [hx - 1.05, 4.25]], dark, 0.06));
      g.add(drape([[hx - 1.2, 4.25], [hx + 1.2, 4.25], [hx + 1.5, TE(Math.abs(hx) + sx * 1.5) - 0.2], [hx - 1.5, TE(Math.abs(hx) - sx * 1.5) - 0.2]], deck, 0.03));
      for (const dz of [5.0, 5.8, 6.6]) g.add(drape([[hx - 1.3, dz], [hx + 1.3, dz], [hx + 1.3, dz + 0.05], [hx - 1.3, dz + 0.05]], seam, 0.045));
      // Ruderflächen an der Hinterkante: Elevons und gespaltene Seitenruder an den Spitzen
      for (const [x0, x1] of [[7.0, 12.8], [13.9, 17.8], [18.2, 21.7], [22.6, 25.4]]) {
        const t0 = TE(x0), t1 = TE(x1);
        g.add(drape([[sx * x0, t0 - 1.0], [sx * x1, t1 - 0.6], [sx * x1, t1 - 0.05], [sx * x0, t0 - 0.05]], hi, 0.02));
        g.add(drape([[sx * x0, t0 - 1.03], [sx * x1, t1 - 0.63], [sx * x1, t1 - 0.58], [sx * x0, t0 - 0.98]], seam, 0.035));
      }
      // Paneelfugen parallel zur Vorderkante
      g.add(drape([[sx * 3.2, LE(3.2) + 0.9], [sx * 24.5, LE(24.5) + 0.3], [sx * 24.5, LE(24.5) + 0.35], [sx * 3.2, LE(3.2) + 0.95]], seam, 0.035));
      // Bombenschächte und Fahrwerksklappen unten
      g.add(drape([[sx * 0.25, -2.8], [sx * 1.85, -2.8], [sx * 1.85, 3.2], [sx * 0.25, 3.2]], seam, 0.03, true));
      g.add(drape([[sx * 0.33, -2.7], [sx * 1.77, -2.7], [sx * 1.77, 3.1], [sx * 0.33, 3.1]], lip, 0.045, true));
      g.add(drape([[sx * 3.5, -0.4], [sx * 5.2, -0.4], [sx * 5.2, 3.3], [sx * 3.5, 3.3]], seam, 0.035, true));
      // Fahrwerk: Bein mit Federstrebe, Vierrad-Drehgestell
      const gx = sx * 4.35;
      gearAdd(g, box(0.22, 1.6, 0.26, ti, gx, -1.2, 1.2)); gearAdd(g, box(0.1, 1.1, 0.1, ti, gx, -1.1, 0.55, -0.55, 0, 0));
      gearAdd(g, box(0.2, 0.18, 1.6, ti, gx, -2.0, 1.2));
      for (const [dx, dz] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, 1.8], [0.3, 1.8]]) gearAdd(g, wheel(0.62, 0.36, dark, gx + dx, -2.0, dz));
      gearAdd(g, box(0.06, 1.15, 3.4, skin, sx * 5.15, -0.85, 1.4, 0, 0, sx * 0.12));
      g.add(box(0.22, 0.08, 0.3, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 25.9, 0.05, 7.9));
    }
    // Bugfahrwerk, Bauchsensor für den Laser
    gearAdd(g, box(0.16, 1.5, 0.2, ti, 0, -1.55, -5.4)); gearAdd(g, wheel(0.5, 0.3, dark, -0.17, -2.1, -5.4)); gearAdd(g, wheel(0.5, 0.3, dark, 0.17, -2.1, -5.4));
    g.add(drape([[-0.55, -6.8], [0.55, -6.8], [0.55, -4.4], [-0.55, -4.4]], seam, 0.03, true));
    g.add(mesh(new THREE.SphereGeometry(0.32, 10, 6), dark, 0, botY(0, -3.4) - 0.12, -3.4));
    g.add(box(0.2, 0.1, 0.5, bas(0xff2a1a, { fog: false }), 0, topY(0, 6) + 0.1, 6));
    return { group: g, props: [], propSpeed: 0, gearY: 2.62, afterburner: null, radius: 27, camDist: 80, camUp: 18, eye: [0, 1.75, -6.6] };
  }

  /* ---------- Kampfflugzeug (AC-130-artig): Hochdecker, vier Turboprops, hochgezogenes Heck, Geschütze links ---------- */
  function buildGunship() {
    const g = new THREE.Group();
    const body = lamD(0x4d5459), belly = lamD(0x454b50), dark = lam(0x1c2024), seam = lam(0x3c4247), metal = lam(0x6a7279), sens = lam(0x2a2f34), hole = lam(0x111315);
    const glass = new THREE.MeshLambertMaterial({ color: 0x3e5260, transparent: true, opacity: 0.88 });
    // Rumpf (C-130-artig): runde Nase mit Radarbuckel, langer Frachtrumpf, hochgezogenes Heck
    const F = [[-16.3, 0.2, 0.15, 0.15, -0.35], [-15.9, 1.0, 0.85, 0.95, -0.35], [-15.2, 1.55, 1.45, 1.5, -0.2], [-14.3, 1.95, 1.85, 1.9, -0.06], [-13.0, 2.2, 2.15, 2.1, 0],
      [-11.0, 2.32, 2.3, 2.25, 0], [5.0, 2.32, 2.3, 2.25, 0], [7.0, 2.25, 2.28, 1.95, 0.25], [9.0, 2.05, 2.15, 1.4, 0.7], [11.0, 1.72, 1.85, 0.95, 1.2], [13.0, 1.25, 1.42, 0.62, 1.7], [15.0, 0.68, 0.85, 0.36, 2.15], [16.2, 0.28, 0.4, 0.18, 2.4]];
    g.add(seLoft(F, 28, body, 2.5));
    // Cockpit: Frontscheiben, Augenbrauenfenster, Seitenfenster
    for (const [a0, a1] of [[0.5, 0.95], [1.0, 1.52], [1.62, 2.14], [2.19, 2.64]]) g.add(seShell(F, 2.5, -14.85, -14.05, a0, a1, glass, 1.02));
    for (const [a0, a1] of [[0.95, 1.35], [1.79, 2.19]]) g.add(seShell(F, 2.5, -13.85, -13.35, a0, a1, glass, 1.012));
    for (const [a0, a1] of [[0.12, 0.52], [Math.PI - 0.52, Math.PI - 0.12]]) g.add(seShell(F, 2.5, -14.0, -12.85, a0, a1, glass, 1.012));
    // Türen, Paneelfugen, Rampe
    g.add(seShell(F, 2.5, -11.6, -10.6, Math.PI + 0.25, Math.PI + 0.75, seam, 1.01));                 // Crew-Tür links
    for (const sx of [-1, 1]) g.add(seShell(F, 2.5, 7.4, 8.4, sx > 0 ? 0.0 - 0.5 : Math.PI, sx > 0 ? 0.0 : Math.PI + 0.5, seam, 1.01));   // Fallschirmspringertüren
    for (const z of [-9, -4, 4.4]) g.add(seShell(F, 2.5, z, z + 0.06, 0, Math.PI * 2, seam, 1.008));
    g.add(seShell(F, 2.5, 8.6, 14.6, Math.PI * 1.25, Math.PI * 1.75, belly, 1.01));                 // Heckrampe
    // Fahrwerksgondeln seitlich am Unterrumpf
    for (const sx of [-1, 1]) {
      g.add(seLoft([[-5.0, 0.2, 0.3, 0.3, -1.45, sx * 2.1], [-4.2, 0.62, 0.85, 0.85, -1.45, sx * 2.1], [2.6, 0.62, 0.85, 0.85, -1.45, sx * 2.1], [4.0, 0.2, 0.3, 0.3, -1.45, sx * 2.1]], 16, belly.clone(), 2.6));
      gearAdd(g, wheel(0.72, 0.42, dark, sx * 2.45, -2.58, -2.0)); gearAdd(g, wheel(0.72, 0.42, dark, sx * 2.45, -2.58, 0.4));
    }
    gearAdd(g, box(0.2, 1.0, 0.2, metal, 0, -2.2, -12.2)); gearAdd(g, wheel(0.5, 0.3, dark, -0.18, -2.8, -12.2)); gearAdd(g, wheel(0.5, 0.3, dark, 0.18, -2.8, -12.2));
    // Schulterdecker-Flügel mit Rumpfaufsatz, vier Turboprops, Außentanks
    g.add(seLoft([[-6.4, 0.5, 0.15, 0.3, 2.15], [-5.2, 2.2, 0.5, 0.8, 2.15], [-3.0, 2.5, 0.58, 0.95, 2.15], [0.4, 2.5, 0.55, 0.95, 2.15], [2.4, 2.0, 0.3, 0.8, 2.15], [3.8, 0.6, 0.05, 0.4, 2.1]], 16, body.clone(), 2.6));
    wingPair(g, 18.5, 4.9, 2.6, 0.7, 0.9, 0.3, body, 1.5, 2.3, -2.4);
    const props = [];
    const wy = (x) => 2.3 + 0.3 * (Math.abs(x) - 1.5) / 18.5;
    for (const sx of [-1, 1]) for (const ex of [5.5, 10.6]) {
      const x = sx * ex, y = wy(ex) - 0.35;
      g.add(seLoft([[-7.5, 0.5, 0.55, 0.55, y, x], [-7.0, 0.72, 0.82, 0.85, y, x], [-5.5, 0.75, 0.9, 1.0, y, x], [-2.0, 0.72, 0.9, 0.95, y, x], [0.6, 0.6, 0.75, 0.7, y + 0.05, x], [2.2, 0.25, 0.3, 0.3, y + 0.15, x]], 16, body.clone(), 2.6, true));
      g.add(seLoft([[-7.1, 0.34, 0.16, 0.26, y - 0.72, x], [-6.6, 0.38, 0.2, 0.3, y - 0.75, x], [-4.6, 0.3, 0.12, 0.2, y - 0.82, x]], 12, dark.clone(), 2.6));   // Ölkühler-Einlauf
      g.add(box(0.18, 0.3, 0.6, dark, x + sx * 0.66, y + 0.25, -1.2));                                        // Auspuff außen
      const spn = new THREE.ConeGeometry(0.5, 1.0, 12); spn.rotateX(-Math.PI / 2); g.add(mesh(spn, metal, x, y, -8.0));
      const p = propeller(6, 2.05, dark, 0.32); p.position.set(x, y, -7.65); g.add(p); props.push(p);
    }
    for (const sx of [-1, 1]) {
      g.add(seLoft([[-6.0, 0.05, 0.05, 0.05, 1.45, sx * 8.1], [-4.6, 0.42, 0.42, 0.42, 1.45, sx * 8.1], [0.5, 0.45, 0.45, 0.45, 1.45, sx * 8.1], [2.6, 0.06, 0.06, 0.06, 1.45, sx * 8.1]], 12, body.clone(), 2));
      g.add(box(0.12, 0.6, 2.8, body, sx * 8.1, 2.0, -2.2));
      g.add(box(0.25, 0.12, 0.35, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 20.0, 2.68, -1.6));
    }
    // Leitwerk: hohe Flosse mit Rückenflosse, Höhenleitwerk
    fin(g, 7.4, 6.4, 3.0, 0.45, 3.4, body, 0, 2.9, 12.4);
    fin(g, 1.0, 3.6, 0.4, 0.3, 1.6, body, 0, 2.75, 8.9);
    wingPair(g, 6.6, 3.9, 2.0, 0.34, 1.0, 0, body, 0.6, 2.55, 14.0);
    // Bewaffnung linke Seite: 25-mm-Gatling vorne, 40 mm und 105-mm-Haubitze hinter dem Fahrwerk
    const gx = -2.3;
    g.add(seShell(F, 2.5, -9.9, -8.9, Math.PI - 0.15, Math.PI + 0.35, hole, 1.01));
    g.add(cylZ(0.28, 0.28, 0.7, 10, dark, gx - 0.25, -0.35, -9.4).rotateY(Math.PI / 2));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(cylZ(0.05, 0.05, 1.5, 5, metal, gx - 1.2, -0.35 + Math.sin(a) * 0.14, -9.4 + Math.cos(a) * 0.14).rotateY(Math.PI / 2)); }
    g.add(seShell(F, 2.5, 2.3, 3.4, Math.PI - 0.2, Math.PI + 0.25, hole, 1.01));
    g.add(cylZ(0.12, 0.14, 2.6, 8, metal, gx - 1.1, -0.2, 2.85).rotateY(Math.PI / 2)); g.add(cylZ(0.2, 0.2, 0.4, 8, dark, gx - 2.3, -0.2, 2.85).rotateY(Math.PI / 2));
    g.add(seShell(F, 2.5, 5.6, 6.9, Math.PI - 0.2, Math.PI + 0.35, hole, 1.01));
    g.add(cylZ(0.24, 0.26, 3.2, 10, metal, gx - 1.4, -0.45, 6.25).rotateY(Math.PI / 2)); g.add(cylZ(0.34, 0.34, 0.55, 10, dark, gx - 3.0, -0.45, 6.25).rotateY(Math.PI / 2));
    g.add(box(0.6, 0.12, 0.85, dark, gx - 2.9, -0.45, 6.25));
    // Sensoren: Kugel unter der Nase links, Kugel vor dem Fahrwerk, Radarnase
    g.add(mesh(new THREE.SphereGeometry(0.62, 12, 8), sens, -1.2, -2.15, -13.1)); g.add(box(0.5, 0.36, 0.1, glass, -1.2, -2.15, -13.72));
    g.add(mesh(new THREE.SphereGeometry(0.55, 12, 8), sens, -2.0, -2.05, -5.6)); g.add(box(0.1, 0.3, 0.4, glass, -2.55, -2.05, -5.6));
    // Antennen, Täuschkörperwerfer, Lichter
    g.add(box(0.06, 0.55, 0.3, dark, 0, 2.5, -9.5, -0.3, 0, 0)); g.add(box(0.06, 0.45, 0.25, dark, 0, -2.4, -2.0, 0.3, 0, 0));
    g.add(box(0.4, 0.3, 0.4, bas(0xff2a1a, { fog: false }), 0, 10.35, 15.8));
    g.add(box(0.25, 0.15, 0.25, bas(0xff2a1a, { fog: false }), 0, -2.3, 1.0));
    return { group: g, props, propSpeed: 34, gearY: 3.3, afterburner: null, radius: 21, camDist: 64, camUp: 16, eye: [0, 1.45, -13.3] };
  }

  /* ---------- Fläche auf einer Facette eines facetLoft-Rumpfs: Facette k (Punkt k → k+1), z von za bis zb, Anteil u0…u1 entlang der Facette ---------- */
  function facetPanel(st, yOff, za, zb, k, u0, u1, mat, out) {
    const at = (z) => { for (let i = 0; i < st.length - 1; i++) if (z <= st[i + 1][0]) { const t = Math.max(0, (z - st[i][0]) / (st[i + 1][0] - st[i][0])); return st[i].map((q, j) => (q || 0) + ((st[i + 1][j] || 0) - (q || 0)) * t); } return st[st.length - 1]; };
    const pts = (z) => { const [, w, h, hb, yc] = at(z), y0 = (yOff || 0) + (yc || 0); return [[-w, 0], [-0.7 * w, 0.8 * h], [-0.3 * w, h], [0.3 * w, h], [0.7 * w, 0.8 * h], [w, 0], [0.6 * w, -hb], [-0.6 * w, -hb]].map(([x, y]) => [x, y, y0]); };
    const f = 1 + (out || 0.02), P = (z, u) => { const p = pts(z), a = p[k], b = p[(k + 1) % 8]; const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; return [x * f, a[2] + y * f, z]; };
    const v = [...P(za, u0), ...P(za, u1), ...P(zb, u0), ...P(zb, u1)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals();
    const m = mat.clone(); m.side = THREE.DoubleSide; return new THREE.Mesh(g, m);
  }

  /* ---------- Tarnkappen-Transporthubschrauber (Black-Hawk-artig): Facettenrumpf, flache getönte Scheiben, abgedeckter Rotorkopf, Heckrotor mit Nabenhaube, Tankstutzen ---------- */
  function buildBlackhawk() {
    // Stealth-Kampfhubschrauber: lange, keilförmige Nase, glatter facettierter Rumpf, Ummantelter Heckrotor, V-Leitwerk
    const g = new THREE.Group();
    const skin = lamD(0x30353b), hi = lamD(0x3b4148), seam = lam(0x22262a), dark = lam(0x16181b), metal = lam(0x575e66);
    const glass = new THREE.MeshLambertMaterial({ color: 0x1d2a33, transparent: true, opacity: 0.9 });
    const N = 3.6, SEG = 10;
    const ST = [
      [-7.9, 0.04, 0.03, 0.04, -0.42], [-7.3, 0.32, 0.16, 0.24, -0.4], [-6.5, 0.6, 0.34, 0.42, -0.34], [-5.6, 0.86, 0.6, 0.58, -0.26],
      [-4.6, 1.1, 1.02, 0.74, -0.14], [-3.4, 1.3, 1.38, 0.88, -0.04], [-1.6, 1.42, 1.5, 0.96, 0], [1.2, 1.42, 1.46, 0.96, 0.02],
      [2.7, 1.22, 1.28, 0.76, 0.1], [4.0, 0.78, 0.9, 0.42, 0.26], [4.6, 0.6, 0.7, 0.34, 0.32]];
    g.add(seLoft(ST, SEG, skin, N, true));
    // schlanker Heckausleger, steigt leicht an, endet im Rotormantel
    const BM = [[4.5, 0.62, 0.72, 0.35, 0.31], [6.6, 0.44, 0.52, 0.26, 0.42], [9.2, 0.3, 0.36, 0.18, 0.56], [10.4, 0.28, 0.34, 0.18, 0.62]];
    g.add(seLoft(BM, SEG, skin.clone(), N));
    // Kanzel: dunkle, glatte Facettenhaube, Mittelsteg, Rahmen
    g.add(seShell(ST, N, -5.55, -2.4, 0.32, Math.PI - 0.32, glass, 1.012));
    for (const z of [-4.5, -3.35]) g.add(seShell(ST, N, z, z + 0.07, 0.3, Math.PI - 0.3, seam, 1.02));
    // Kantenlinien (Chines) entlang der Rumpfseiten
    for (const sx of [-1, 1]) {
      g.add(seBand(ST, N, sx, -0.12, -0.04, -7.2, 4.2, seam, 0.02));
      g.add(seBand(ST, N, sx, 0.2, 0.75, -1.9, -0.6, glass, 0.02));                           // kleines Kabinenfenster
      g.add(seBand(ST, N, sx, -0.6, 0.75, 0.05, 0.12, seam, 0.025));                          // Türfuge
      g.add(seBand(ST, N, sx, -0.6, 0.75, 1.55, 1.62, seam, 0.025));
    }
    // Stummelflügel mit verkleideten Raketenbehältern (Sperrfeuer)
    wingPair(g, 2.1, 1.5, 1.05, 0.14, 0.35, -0.12, hi, 1.25, -0.35, 0.5);
    for (const sx of [-1, 1]) {
      g.add(seLoft([[-0.4, 0.06, 0.06, 0.06, -0.72, sx * 2.6], [0.0, 0.3, 0.24, 0.24, -0.72, sx * 2.6], [1.3, 0.3, 0.24, 0.24, -0.72, sx * 2.6], [1.7, 0.18, 0.14, 0.14, -0.72, sx * 2.6]], 8, skin.clone(), 3));
      for (let i = 0; i < 3; i++) g.add(box(0.1, 0.1, 0.04, dark, sx * 2.6 + (i - 1) * 0.14, -0.72, -0.42));
    }
    // Triebwerke flach im Rücken, abgedeckte Einläufe, nach oben-hinten abgeschirmte Abgase
    for (const sx of [-1, 1]) {
      g.add(seLoft([[-1.6, 0.12, 0.06, 0.06, 1.48, sx * 0.62], [-1.1, 0.4, 0.34, 0.1, 1.48, sx * 0.64], [1.4, 0.44, 0.34, 0.1, 1.48, sx * 0.66], [2.9, 0.18, 0.12, 0.08, 1.44, sx * 0.62]], 8, hi.clone(), 3));
      g.add(box(0.5, 0.22, 0.05, dark, sx * 0.64, 1.62, -1.12));
      g.add(box(0.36, 0.05, 0.9, dark, sx * 0.66, 1.84, 2.35, 0.12, 0, 0));
    }
    g.add(seLoft([[-1.2, 0.16, 0.08, 0.06, 1.5], [-0.5, 0.42, 0.5, 0.08, 1.5], [1.0, 0.42, 0.48, 0.08, 1.5], [1.9, 0.14, 0.12, 0.06, 1.5]], 8, skin.clone(), 3));
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8), dark, 0, 2.15, 0.1));
    // Fünfblattrotor mit flacher Nabenhaube
    const rotor = rotorGroup(5, 7.6, 0.5, dark, 0.2, metal); rotor.position.set(0, 2.55, 0.1);
    rotor.add(mesh(new THREE.CylinderGeometry(0.62, 0.95, 0.34, 10), hi, 0, 0.08, 0));
    rotor.add(mesh(new THREE.CylinderGeometry(0.2, 0.62, 0.18, 10), hi, 0, 0.33, 0));
    g.add(rotor);
    // Kinn: Sensorkugel und schwenkbare Kanone
    g.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), dark, 0, -0.78, -6.1)); g.add(box(0.22, 0.13, 0.05, glass, 0, -0.78, -6.42));
    const turret = new THREE.Group(); turret.position.set(0, -0.98, -4.7);
    turret.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), metal, 0, 0, 0));
    turret.add(cylZ(0.06, 0.07, 1.5, 6, dark, 0, -0.04, -0.85)); turret.add(box(0.26, 0.2, 0.5, dark, 0, -0.02, -0.18));
    g.add(turret);
    // Fahrwerk (einfahrbar)
    for (const sx of [-1, 1]) {
      gearAdd(g, strut(new THREE.Vector3(sx * 0.9, -0.85, -3.4), new THREE.Vector3(sx * 0.95, -1.58, -3.4), 0.09, dark));
      gearAdd(g, wheel(0.4, 0.24, dark, sx * 0.95, -1.6, -3.4));
    }
    gearAdd(g, strut(new THREE.Vector3(0, -0.25, 9.0), new THREE.Vector3(0, -0.72, 9.0), 0.07, dark));
    gearAdd(g, wheel(0.24, 0.14, dark, 0, -0.76, 9.0));
    // Ummantelter Heckrotor (Fenestron) und V-Leitwerk
    { const sh = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.24, 6, 14), skin); sh.rotation.y = Math.PI / 2; sh.position.set(0, 1.15, 10.95); g.add(sh);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.42, 14).rotateZ(Math.PI / 2), seam); disc.position.set(0, 1.15, 10.95); disc.material = lam(0x1a1c1f); g.add(disc);
      g.add(seLoft([[10.2, 0.26, 0.4, 0.18, 0.66], [10.6, 0.24, 1.2, 0.2, 0.9], [11.6, 0.22, 1.4, 0.2, 1.0], [12.0, 0.1, 0.9, 0.12, 1.1]], 8, skin.clone(), 2.6)); }
    const trotor = new THREE.Group(); trotor.position.set(0.05, 1.15, 10.95);
    for (let i = 0; i < 8; i++) { const h = new THREE.Group(); h.rotation.x = i * Math.PI / 4; h.add(box(0.04, 0.72, 0.12, metal, 0, 0.38, 0)); trotor.add(h); }
    g.add(trotor);
    for (const sx of [-1, 1]) fin(g, 1.6, 1.25, 0.7, 0.1, 0.75, skin, sx * 0.22, 1.9, 11.2, sx * 0.55);
    wingPair(g, 1.5, 0.9, 0.55, 0.08, 0.3, 0.05, skin, 0.2, 0.5, 8.2);
    // Positionslichter, abgedunkelt
    for (const sx of [-1, 1]) g.add(box(0.12, 0.08, 0.2, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 3.35, -0.35, 0.75));
    g.add(box(0.12, 0.08, 0.12, bas(0xff2a1a, { fog: false }), 0, 1.98, 2.9));
    return { group: g, turret, props: [], rotors: [{ g: rotor, axis: 'y', w: 32 }, { g: trotor, axis: 'x', w: 70 }], propSpeed: 0, gearY: 2.0, afterburner: null, radius: 9, camDist: 30, camUp: 9, eye: [0, 1.1, -4.2] };
  }

  /* ---------- Starrluftschiff (Hindenburg-artig): größtes Fahrzeug ---------- */
  function buildAirship() {
    const g = new THREE.Group();
    const env = lamD(0xc9ccce), band = lamD(0x3a3f44), car = lamD(0x6a7075), dark = lam(0x23272b), frame = lam(0x7d8489), warm = bas(0xffd48a, { fog: false });
    const P = [[0.5, -100], [6, -97], [11, -92], [15, -84], [18, -72], [19.8, -56], [20.4, -36], [20.4, 10], [19.5, 30], [17, 50], [13, 68], [8.5, 84], [4, 95], [1, 100]];
    g.add(lathe(P, 18, env));
    const rAt = (z) => { for (let i = 0; i < P.length - 1; i++) if (z >= P[i][1] && z <= P[i + 1][1]) { const k = (z - P[i][1]) / (P[i + 1][1] - P[i][1]); return P[i][0] + (P[i + 1][0] - P[i][0]) * k; } return 1; };
    for (let z = -80; z <= 80; z += 16) { const t = new THREE.Mesh(new THREE.TorusGeometry(rAt(z) + 0.05, 0.18, 3, 18), frame); t.position.z = z; g.add(t); }   // Ringspanten
    g.add(lathe([[rAt(60) + 0.12, 60], [rAt(66) + 0.12, 66]], 18, band));
    const cone = new THREE.ConeGeometry(1.2, 3, 8); cone.rotateX(-Math.PI / 2); g.add(mesh(cone, dark, 0, 0, -100.5));
    // Kreuzleitwerk
    fin(g, 17, 26, 13, 0.9, 7, env, 0, rAt(78) - 1.5, 76);
    fin(g, 12, 24, 13, 0.9, 6, env, 0, -(rAt(78) - 1.5), 76, Math.PI);
    wingPair(g, 17, 26, 13, 0.9, 7, 0, env, rAt(78) - 1.5, 0, 76);
    for (const [x, y, rz] of [[0, rAt(84) + 8, 0], [0, -(rAt(84) + 5), 0], [rAt(84) + 8, 0, Math.PI / 2], [-(rAt(84) + 8), 0, Math.PI / 2]]) g.add(box(rz ? 17 : 1.0, rz ? 1.0 : 15, 4.5, band, x, y, 87.5, 0, 0, 0));
    // Führergondel
    g.add(box(4.6, 4.2, 13, car, 0, -21.6, -66));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), car); nose.scale.set(2.3, 2.1, 3.4); nose.position.set(0, -21.6, -72.5); g.add(nose);
    g.add(box(4.7, 1.0, 9, warm, 0, -21.0, -67));
    g.add(box(3.6, 1.0, 0.2, warm, 0, -21.0, -75.4, -0.5, 0, 0));
    g.add(box(1.8, 1.4, 12, car, 0, -19.4, -66));
    // Passagierdeck: beleuchtete Fensterreihen im Rumpfbauch
    for (const sx of [-1, 1]) for (let z = -40; z <= -6; z += 2.1) g.add(box(0.2, 0.9, 1.3, warm, sx * 11.0, -16.9, z, 0, 0, sx * 0.98));
    // Motorgondeln mit Druckpropellern
    const props = [];
    // groß genug zum Hineingehen; ein geschlossener Laufgang führt vom Kiel hinüber
    for (const sx of [-1, 1]) for (const [z, y, x] of [[8, -13, 18.5], [34, -15, 16.5]]) {
      g.add(lathe([[0.65, -5.2], [1.95, -4.0], [2.34, -0.6], [1.95, 3.0], [0.78, 4.8]], 10, car.clone(), sx * x, y, z));
      g.add(strut(new THREE.Vector3(sx * x, y + 1.6, z - 1), new THREE.Vector3(sx * (x - 4.5), y + 6.5, z - 2), 0.32, dark));
      g.add(strut(new THREE.Vector3(sx * x, y + 1.6, z + 2), new THREE.Vector3(sx * (x - 4.5), y + 6.5, z + 3), 0.32, dark));
      const p = propeller(4, 3.4, dark, 0.5); p.position.set(sx * x, y, z + 5.3); g.add(p); props.push(p);
      g.add(box(0.3, 0.3, 0.3, bas(0xff3a2a, { fog: false }), sx * x, y - 2.4, z));
      if (z < 20) { g.add(box(9.6, 2.4, 1.25, car, sx * 13.3, -16.3, 11.3)); g.add(box(0.95, 2.2, 1.25, car, sx * 17.75, -14.6, 10.4)); }
      else g.add(box(6.6, 2.4, 1.4, car, sx * 11.6, -15.2, 33));
    }
    g.add(box(0.6, 0.6, 0.6, bas(0xff3030, { fog: false }), -20.6, 0, -40)); g.add(box(0.6, 0.6, 0.6, bas(0x30ff60, { fog: false }), 20.6, 0, -40));
    g.add(box(0.5, 0.5, 0.5, bas(0xffffff, { fog: false }), 0, -2.9, 104.8));
    // vier Schützenstände wie bei den Marine-Zeppelinen: zwei Seitenstände am Passagierdeck, offener Heckstand, Plattform oben auf dem Rücken
    const gunM = lam(0x1d2023), gunL = lam(0x4d5358), brass = lam(0xa8884a), canvas = lamD(0x8a7f68), pad = lam(0x3a2a20), ammo = lam(0x4a5236);
    // doppeltes luftgekühltes MG (Lochmantel, Trommel, Spatengriffe, Ringkorn) auf Pivot; Läufe zeigen nach −Z
    const mgTwin = () => {
      const m = new THREE.Group();
      for (const sx of [-0.15, 0.15]) {
        m.add(cylZ(0.065, 0.065, 0.85, 8, gunL, sx, 0, -0.75)); for (let k = 0; k < 5; k++) m.add(cylZ(0.07, 0.07, 0.04, 8, gunM, sx, 0, -0.4 - k * 0.17));
        m.add(cylZ(0.025, 0.025, 0.3, 6, gunM, sx, 0, -1.3)); m.add(cylZ(0.05, 0.03, 0.12, 6, gunM, sx, 0, -1.48));
        m.add(box(0.11, 0.16, 0.5, gunM, sx, -0.01, -0.1)); m.add(wheel(0.14, 0.09, gunL, sx * 2.0, -0.02, -0.15));
        m.add(box(0.03, 0.14, 0.03, gunM, sx, -0.12, 0.2)); m.add(box(0.05, 0.05, 0.12, gunM, sx, -0.08, 0.2));
      }
      m.add(box(0.5, 0.05, 0.12, gunL, 0, -0.09, -0.15)); m.add(box(0.06, 0.22, 0.1, gunL, 0, -0.2, -0.15));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 14), gunM); ring.position.set(0, 0.14, -0.35); m.add(ring); m.add(box(0.012, 0.1, 0.012, gunM, 0, 0.1, -0.35)); m.add(box(0.012, 0.09, 0.012, gunM, 0, 0.12, -1.15));
      return m;
    };
    const pintle = (x, y, z, ry, h) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(mesh(new THREE.CylinderGeometry(0.06, 0.1, h, 8), gunM, 0, h / 2, 0)); p.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 8), gunL, 0, 0.02, 0)); const gm = mgTwin(); gm.position.y = h + 0.18; gm.rotation.set(-0.08, ry, 0, 'YXZ'); p.add(gm); return p; };
    // Stand zu wenigen Meshes verschmelzen (je Material eins), Figuren bleiben eigenständig
    const bake = (t) => {
      t.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(t.matrixWorld).invert(), by = new Map(), kill = [], M = new THREE.Matrix4();
      t.traverse((o) => { if (!o.isMesh) return; for (let q = o; q && q !== t; q = q.parent) if (q.userData.fig) return;
        const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); geo.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
        if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(geo.attributes.position.array); kill.push(o); });
      for (const o of kill) o.parent.remove(o);
      for (const [m, arrs] of by) { let n = 0; for (const a of arrs) n += a.length; const all = new Float32Array(n); let k = 0; for (const a of arrs) { all.set(a, k); k += a.length; }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(all, 3)); geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); if (m.transparent) me.renderOrder = 3; t.add(me); }
      const empty = []; t.traverse((o) => { if (o !== t && o.isGroup && !o.children.length) empty.push(o); }); for (const o of empty) o.parent.remove(o);
      return t;
    };
    const crew = (x, y, z, ry) => { const f = gunnerFig(0, 0, 0, 0, 0x3e4436); f.scale.setScalar(1.75); f.position.set(x, y + 0.45, z); f.rotation.y = ry; f.userData.fig = true; return f; };
    const warmS = bas(0xffc070, { fog: false });
    // Seitenstände: geschlossene, tropfenförmige Schützengondel, die aus der Hülle herauswächst (Superellipsen-Querschnitt),
    // rundum verglastes Fensterband nach außen, offene Schießluke in der Mitte, Rippenbänder, Kielkufe
    const podGeo = (sx, k, zs, keep) => {
      const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / 3), NS = 32, v = [];
      const tz = (z) => z < -25 ? Math.sqrt(Math.max(0, 1 - ((-25 - z) / 4.4) ** 2)) : z > -19 ? Math.sqrt(Math.max(0, 1 - ((z + 19) / 3.9) ** 2)) : 1;
      const pt = (z, j) => { const t = tz(z), th = -Math.PI + j * 2 * Math.PI / NS; return [sx * (13 + 2.5 * t) + sx * 4.1 * t * k * sp(Math.cos(th)), -14.6 - 0.4 * t + 2.7 * t * k * sp(Math.sin(th)), z]; };
      for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < NS; j++) {
        if (keep && !keep(zs[i], zs[i + 1], -Math.PI + j * 2 * Math.PI / NS, -Math.PI + (j + 1) * 2 * Math.PI / NS)) continue;
        const a = pt(zs[i], j), b = pt(zs[i], j + 1), c = pt(zs[i + 1], j + 1), d = pt(zs[i + 1], j); v.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return geo;
    };
    const PZ = [-29.4, -29.0, -28.3, -27.4, -26.3, -25.0, -24.6, -23.6, -22.6, -21.4, -20.4, -19.4, -19.0, -17.8, -16.6, -15.7, -15.1];
    const TH0 = -Math.PI + 14 * Math.PI / 16, TH1 = -Math.PI + 19 * Math.PI / 16, inWin = (z0, z1, t0, t1) => z0 >= -24.61 && z1 <= -19.39 && t0 >= TH0 - 1e-6 && t1 <= TH1 + 1e-6;
    const glassP = lam(0x9fb4bd, { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    const bar = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 5), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
    const pPt = (sx, z, th, k) => { const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / 3); return [sx * 15.5 + sx * 4.1 * k * sp(Math.cos(th)), -15.0 + 2.7 * k * sp(Math.sin(th)), z]; };
    for (const sx of [-1, 1]) {
      const t = new THREE.Group(); t.userData.keep = true;
      t.add(new THREE.Mesh(podGeo(sx, 1, PZ, (z0, z1, a, b) => !inWin(z0, z1, a, b)), car));
      const glass = new THREE.Mesh(podGeo(sx, 1, PZ, (z0, z1, a, b) => inWin(z0, z1, a, b) && !(z0 >= -22.61 && z1 <= -21.39 && a >= TH0 - 1e-6 && b <= -Math.PI + 18 * Math.PI / 16 + 1e-6)), glassP); glass.renderOrder = 3; t.add(glass);
      // Fensterrahmen: Sprossen an jeder Station, Ober- und Unterkante, Luke mit Rahmen
      for (const z of [-24.6, -23.6, -22.6, -21.4, -20.4, -19.4]) for (let j = 14; j < 19; j++) t.add(bar(pPt(sx, z, -Math.PI + j * Math.PI / 16, 1.01), pPt(sx, z, -Math.PI + (j + 1) * Math.PI / 16, 1.01), z === -24.6 || z === -19.4 ? 0.09 : 0.05, gunM));
      for (const th of [TH0, TH1, -Math.PI + 18 * Math.PI / 16]) t.add(bar(pPt(sx, -24.6, th, 1.01), pPt(sx, -19.4, th, 1.01), th === -Math.PI + 18 * Math.PI / 16 ? 0.035 : 0.08, gunM));
      // Rippenbänder und Kielkufe
      for (const zc of [-25.0, -19.0, -27.4, -16.6]) t.add(new THREE.Mesh(podGeo(sx, 1.025, [zc - 0.12, zc + 0.12]), frame));
      t.add(box(0.28, 0.22, 9.0, frame, sx * 15.5, -17.75, -22)); for (const dz of [-4.7, 4.7]) t.add(box(0.2, 0.2, 1.2, frame, sx * 15.5, -17.55, -22 + dz, dz < 0 ? 0.3 : -0.3, 0, 0));
      // Schießluke: Wetterklappe hochgeklappt
      { const fl = box(0.06, 1.1, 1.25, car, 0, 0, 0); fl.position.set(...pPt(sx, -22, -Math.PI + 18.6 * Math.PI / 16, 1.07)); fl.rotation.z = sx * 0.9; t.add(fl); }
      // Kennleuchte und Steigleitergriffe an der Flanke
      t.add(mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), warmS, sx * 15.4, -13.2, -22));
      for (let k = 0; k < 4; k++) t.add(box(0.06, 0.06, 0.4, frame, ...pPt(sx, -26.2, -Math.PI + (17.2 + k * 0.7) * Math.PI / 16, 1.0)));
      for (const dz of [-0.9, 0.9]) t.add(box(0.5, 0.5, 0.4, ammo, sx * 17.6, -16.92, -22 + dz));
      t.add(pintle(sx * 17.9, -17.17, -22, -sx * Math.PI / 2, 1.05));
      t.add(crew(sx * 16.9, -17.17, -22, -sx * Math.PI / 2));
      g.add(bake(t));
    }
    // Rückenplattform: runde Bühne mit Reling, Windschutz aus Segeltuch, Luke, Zwillings-MG auf Säule
    { const t = new THREE.Group(); t.userData.keep = true; const TY = 22.25, Z = -30, R = 3.0;
      t.add(mesh(new THREE.CylinderGeometry(R + 0.1, R + 0.7, 1.8, 14), car, 0, TY - 0.95, Z)); t.add(mesh(new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.12, 14), frame, 0, TY - 0.06, Z));
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; t.add(box(0.07, 1.05, 0.07, gunL, Math.cos(a) * R, TY + 0.52, Z + Math.sin(a) * R)); }
      for (const yy of [0.55, 1.05]) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 4, 28), gunL); r.rotation.x = Math.PI / 2; r.position.set(0, TY + yy, Z); t.add(r); }
      for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.3; t.add(box(0.9, 0.55, 0.04, canvas, Math.cos(a) * (R - 0.03), TY + 0.3, Z + Math.sin(a) * (R - 0.03), 0, -a + Math.PI / 2, 0)); }
      for (const [w, d, x, z] of [[1.1, 0.1, 1.1, -31.85], [1.1, 0.1, 1.1, -30.75], [0.1, 1.1, 0.55, -31.3], [0.1, 1.1, 1.65, -31.3]]) t.add(box(w, 0.35, d, frame, x, TY + 0.17, z));
      t.add(box(1.0, 0.06, 1.0, car, 1.1, TY + 0.75, -30.55, -1.2, 0, 0));
      t.add(pintle(0, TY, -28.9, 0, 1.0));
      for (const [x, z] of [[-1.6, -31.2], [-2.0, -29.6], [2.0, -28.8]]) t.add(box(0.5, 0.42, 0.36, ammo, x, TY + 0.21, z));
      t.add(box(0.25, 0.3, 0.25, gunL, -1.2, TY + 0.15, -28.0)); t.add(mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), warmS, -1.2, TY + 0.36, -28.14));
      t.add(crew(-0.6, TY, -29.9, 0));
      g.add(bake(t)); }
    // Heckstand: offene Wanne hinter dem Leitwerk, Brüstung mit Polster, MG nach hinten
    { const t = new THREE.Group(); t.userData.keep = true; const yF = -1.6, Z0 = 99.4, Z1 = 105.4, W = 2.0;
      t.add(lathe([[3.2, 95.6], [2.9, 97.8], [2.5, 99.6]], 12, car.clone(), 0, 0, 0)); t.add(mesh(new THREE.RingGeometry(0.95, 2.52, 12), car, 0, 0, 99.6));
      t.add(box(2 * W, 0.14, Z1 - Z0, car, 0, yF - 0.07, (Z0 + Z1) / 2));
      t.add(mesh(new THREE.CylinderGeometry(W, W, Z1 - Z0, 10, 1, true, -Math.PI / 2, Math.PI), car, 0, yF - 0.1, (Z0 + Z1) / 2, Math.PI / 2, 0, 0));
      for (const sx of [-1, 1]) { t.add(box(0.12, 1.15, Z1 - Z0, car, sx * W, yF + 0.5, (Z0 + Z1) / 2)); t.add(box(0.3, 0.12, Z1 - Z0, pad, sx * (W - 0.05), yF + 1.08, (Z0 + Z1) / 2)); }
      t.add(box(2 * W, 1.15, 0.12, car, 0, yF + 0.5, Z1)); t.add(box(2 * W, 0.12, 0.3, pad, 0, yF + 1.08, Z1 - 0.05));
      { const bo = mesh(new THREE.SphereGeometry(W, 10, 6, 0, Math.PI, Math.PI / 2, Math.PI / 2), car, 0, yF - 0.1, Z1); bo.scale.set(1, 1, 0.6); t.add(bo); }
      t.add(pintle(0, yF, 104.6, Math.PI, 1.0));
      for (const sx of [-1, 1]) t.add(box(0.5, 0.42, 0.36, ammo, sx * 1.4, yF + 0.21, 103.0));
      t.add(crew(0.7, yF, 103.6, Math.PI));
      g.add(bake(t)); }
    return { group: g, props, propSpeed: 14, gearY: 23.8, afterburner: null, radius: 100, camDist: 215, camUp: 48, eye: [0, -20.5, -73.5] };
  }

  function glow() {
    if (glowTex) return glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    glowTex = new THREE.CanvasTexture(c);
    return glowTex;
  }
  function glowSprite(color, size) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(size, size, 1);
    return s;
  }
  let runwayTex = null;
  let runwayTexC = null;
  function runwayTexture(clean) {
    if (clean ? runwayTexC : runwayTex) return clean ? runwayTexC : runwayTex;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#2a2f37'; x.fillRect(0, 0, 1024, 96);
    for (let i = 0; i < 1400; i++) { x.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * 0.1) + ')'; x.fillRect(Math.random() * 1024, Math.random() * 96, 2 + Math.random() * 6, 2 + Math.random() * 3); }
    x.fillStyle = '#d7dde3';
    x.fillRect(0, 4, 1024, 3); x.fillRect(0, 89, 1024, 3);
    for (let i = 0; i < 12; i++) x.fillRect(120 + i * 70, 45, 38, 6);
    for (let i = 0; i < 8; i++) { x.fillRect(14, 12 + i * 10, 56, 5); x.fillRect(954, 12 + i * 10, 56, 5); }
    if (clean) {   // geheizt: kein Schnee, nasser dunkler Belag mit Dampfschlieren
      for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(10,14,20,' + (0.12 + Math.random() * 0.2) + ')'; x.fillRect(Math.random() * 1024, Math.random() * 96, 30 + Math.random() * 120, 2 + Math.random() * 5); }
      runwayTexC = new THREE.CanvasTexture(c); return runwayTexC; }
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(235,242,250,' + (0.15 + Math.random() * 0.3) + ')'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 96, 20 + Math.random() * 60, 5 + Math.random() * 12, 0, 0, 6.3); x.fill(); }
    runwayTex = new THREE.CanvasTexture(c);
    return runwayTex;
  }
  const RUNWAY_LEN = 1000, RUNWAY_W = 56;
  // einfaches geparktes Flugzeug zur Kulisse (Rumpf entlang x)
  // abgestellte Zivilflugzeuge: die echten Modelle (Cessna, Gull, Courier, Concorde), zu wenigen Meshes verschmolzen und zwischengespeichert
  const CIVIL = {}, CIVIL_B = { cessna: () => buildCessna(), gull: () => buildBizjet(), courier: () => buildTurboprop(), concorde: () => buildConcorde() };
  function civilPlane(k) {
    if (!CIVIL[k]) { const m = CIVIL_B[k](); CIVIL[k] = { G: m.group, y: m.gearY || 2 }; }
    const C = CIVIL[k], g = new THREE.Group();
    g.add(C.G.clone()); g.children.forEach((q) => { q.position.y += C.y; }); g.userData.civ = k; return g;
  }
  function parkedPlane(len, col) {
    const g = new THREE.Group(), m = lam(col || 0xb9c0c7), dk = lam(0x2a2f36), win = bas(0xffd9a0, { fog: false });
    const f = new THREE.Mesh(new THREE.CylinderGeometry(len * 0.055, len * 0.05, len, 8).rotateZ(Math.PI / 2), m); f.position.y = len * 0.09; g.add(f);
    g.add(mesh(new THREE.ConeGeometry(len * 0.055, len * 0.12, 8).rotateZ(-Math.PI / 2), m, len * 0.56, len * 0.09, 0));
    g.add(box(len * 0.2, len * 0.012, len * 0.95, m, -len * 0.02, len * 0.07, 0));
    g.add(box(len * 0.1, len * 0.16, len * 0.01, m, -len * 0.45, len * 0.19, 0));
    g.add(box(len * 0.08, len * 0.01, len * 0.32, m, -len * 0.45, len * 0.12, 0));
    for (const sd of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(len * 0.022, len * 0.022, len * 0.09, 8).rotateZ(Math.PI / 2), dk, len * 0.02, len * 0.045, sd * len * 0.2));
    for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) g.add(box(len * 0.025, len * 0.012, 0.2, win, len * 0.36 - i * len * 0.075, len * 0.11, sd * len * 0.053));
    return g;
  }
  function buildAirport(ap) {
    const g = new THREE.Group();
    g.position.set(ap.x, ap.h, ap.z);
    const inner = new THREE.Group(); inner.rotation.y = ap.ang; g.add(inner);
    const maw = ap.mimic === 'maw', size = maw ? 'medium' : (ap.size || 'medium');
    const L = maw ? RUNWAY_LEN : (ap.len || RUNWAY_LEN), Wd = maw ? RUNWAY_W : (ap.wid || RUNWAY_W);
    const big = size === 'large', strip = size === 'strip', small = size === 'small';
    const extraTick = [];
    let rwL = null, rwR = null, mawG = null;
    const asph = lam(0x2e3239, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const flat = (w, d, mat, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.set(-Math.PI / 2, 0, ry || 0); m.position.set(x, 0.18, z); inner.add(m); return m; };
    if (strip && ap.own && ap.site && ap.site.surf >= 1) {
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(L, Wd), new THREE.MeshLambertMaterial({ map: runwayTexture(true), color: ap.site.surf >= 2 ? 0xc4c8ce : 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      rw.rotation.x = -Math.PI / 2; rw.position.y = 0.19; inner.add(rw);
    } else if (strip) {
      // festgefahrene Schneepiste, nur mit Markierungen am Rand
      flat(L, Wd, lam(ap.own ? 0x6e6a63 : 0xb7b6b1, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0);   // eigene Piste: geräumt dunkler, gefrorener Grund
      flat(L * 0.96, Wd * 0.45, lam(ap.own ? 0x5c5852 : 0x9d9b96, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0, 0);
    } else if (!maw) {
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(L, Wd), new THREE.MeshLambertMaterial({ map: runwayTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      rw.rotation.x = -Math.PI / 2; rw.position.y = 0.25; inner.add(rw);
    } else {
      const mk = (off) => {
        const tx = runwayTexture().clone(); tx.needsUpdate = true; tx.repeat.set(1, 0.5); tx.offset.set(0, off);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY_LEN, RUNWAY_W / 2), new THREE.MeshLambertMaterial({ map: tx, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.25; inner.add(m); return m;
      };
      rwL = mk(0); rwR = mk(0.5);
      rwL.position.z = -RUNWAY_W / 4; rwR.position.z = RUNWAY_W / 4;
      mawG = new THREE.Group(); mawG.visible = false;
      const pit = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY_LEN, RUNWAY_W), bas(0x050205)); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.2; mawG.add(pit);
      const toothM = lam(0xe8e2cc);
      for (let i = 0; i < 24; i++) for (const s of [-1, 1]) {
        const h = 6 + (i % 3) * 3;
        const tg = new THREE.ConeGeometry(2.2, h, 4);
        const t = new THREE.Mesh(tg, toothM); t.position.set(-RUNWAY_LEN / 2 + 30 + i * 41 + (s > 0 ? 18 : 0), h / 2, s * (RUNWAY_W / 2 - 2));
        mawG.add(t);
      }
      const rg = glowSprite(0xff2010, 300); rg.position.y = 8; mawG.add(rg);
      inner.add(mawG);
    }
    // Randfeuer (Graspiste: orange Markierungen)
    const nL = Math.round(L / (strip ? 46 : 40));
    const lights = new THREE.InstancedMesh(strip ? new THREE.ConeGeometry(0.9, 1.6, 4) : new THREE.BoxGeometry(1.4, 1.4, 1.4), bas(strip ? 0xe07a2a : 0xffe0aa, { fog: false }), (nL + 1) * 2 + 60);
    const d = new THREE.Object3D(); let n = 0;
    for (let i = 0; i <= nL; i++) for (const s of [-1, 1]) {
      if (ap.mimic && i === (nL >> 1) && s === 1) continue;
      d.position.set(-L / 2 + i * (L / nL), 0.9, s * (Wd / 2 + 2)); d.updateMatrix(); lights.setMatrixAt(n++, d.matrix);
    }
    // Schwellenfeuer und Anflugbefeuerung
    if (!strip) for (const e of [-1, 1]) {
      for (let k = -4; k <= 4; k++) { d.position.set(e * (L / 2 + 3), 0.9, k * Wd / 9); d.updateMatrix(); lights.setMatrixAt(n++, d.matrix); }
      const reach = big ? 240 : size === 'medium' ? 150 : 0;
      for (let r = 30; r <= reach; r += 30) { d.position.set(e * (L / 2 + r), 1.5, 0); d.scale.set(1, 1, r === 150 ? 14 : 5); d.updateMatrix(); lights.setMatrixAt(n++, d.matrix); d.scale.set(1, 1, 1); }
    }
    lights.count = n; lights.frustumCulled = false; inner.add(lights);
    if (!strip) for (const e of [-1, 1]) {         // PAPI
      for (let k = 0; k < 4; k++) inner.add(box(2.4, 1.2, 1.6, bas(k < 2 ? 0xff4030 : 0xfff2e0, { fog: false }), e * (L / 2 - 120), 0.8, -(Wd / 2 + 16 + k * 6)));
    }
    let flick = null, flickG = null;
    if (ap.mimic) {
      flick = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), bas(0xffe0aa, { fog: false }));
      flick.position.set(-L / 2 + (nL >> 1) * (L / nL), 1.1, Wd / 2 + 2); inner.add(flick);
      flickG = glowSprite(0xffe0aa, 22); flickG.position.copy(flick.position); flickG.position.y += 1; inner.add(flickG);
    }
    // Gebäude
    const wall = lam(0x59636d), roof = lam(0xcfd8e0), tw = lam(0x6b747d), woodDark = lam(0x30343a), win = bas(0xffc878, { fog: false });
    function hangar(x, z, w, dep) {
      dep = dep || 36; const h = new THREE.Group();
      h.add(box(w, 14 * dep / 36, dep, wall, 0, 7 * dep / 36, 0));
      const arch = new THREE.CylinderGeometry(dep / 2, dep / 2, w, 6, 1, false, 0, Math.PI); arch.rotateZ(Math.PI / 2); arch.rotateY(Math.PI / 2);
      h.add(mesh(arch, roof, 0, 14 * dep / 36, 0));
      h.add(box(w * 0.7, 10 * dep / 36, 0.5, woodDark, 0, 5 * dep / 36, -dep / 2 - 0.2));   // Tor zur Piste
      h.add(box(w * 0.66, 0.6, 0.3, win, 0, 10.5 * dep / 36, -dep / 2 - 0.5));
      h.add(box(w + 0.6, 0.5, dep * 0.7, lam(0xe8eef3), 0, 14 * dep / 36 + dep * 0.36, 0));
      h.position.set(x, 0, z); sol.push([x - w / 2, x + w / 2, z - dep / 2, z + dep / 2]); return h;
    }
    const side = Wd / 2, sol = [];
    let tglow, beacon, bglow, sk;
    const mast = (x, z, hgt) => {
      inner.add(box(1, hgt, 1, lam(0x8a929a), x, hgt / 2, z));
      beacon = new THREE.Mesh(new THREE.SphereGeometry(2, 6, 5), bas(0xff2a1a, { fog: false })); beacon.position.set(x, hgt + 2, z); inner.add(beacon);
      bglow = glowSprite(0xff3322, hgt * 2.5); bglow.position.copy(beacon.position); inner.add(bglow);
    };
    const sock = (x, z) => {
      inner.add(box(0.5, 16, 0.5, lam(0xcccccc), x, 8, z));
      const sg = new THREE.ConeGeometry(2, 9, 6); sg.rotateZ(-Math.PI / 2);
      sk = mesh(sg, lam(0xe0702a), x + 5, 15, z); inner.add(sk);
    };
    const pole = (x, z, h) => { inner.add(box(0.6, h, 0.6, lam(0x40464d), x, h / 2, z)); inner.add(box(4, 1, 2, bas(0xfff0c0, { fog: false }), x, h, z)); const l = glowSprite(0xffe2a8, 60); l.position.set(x, h + 1, z); inner.add(l); };
    const tanks = (x, z, k, r) => { for (let i = 0; i < k; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 1.7, 10), lam(0x808890)); t.position.set(x + i * r * 2.6, r * 0.85, z); inner.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 1.06, r * 0.4, 10), roof); c.position.set(x + i * r * 2.6, r * 1.9, z); inner.add(c); sol.push([x + i * r * 2.6 - r, x + i * r * 2.6 + r, z - r, z + r]); } };
    if (strip) {
      // Außenposten: Hütte, Fässer, Funkmast, eine Laterne
      const hut = new THREE.Group(); hut.add(box(9, 4.5, 7, lam(0x4a3a2e), 0, 2.25, 0)); hut.add(box(10, 0.8, 8, roof, 0, 4.9, 0)); hut.add(box(1.8, 1.4, 0.3, win, 2, 2.6, 3.6)); hut.add(box(0.4, 3, 0.4, woodDark, -3, 6.5, 0));
      hut.position.set(-L / 2 + 70, 0, side + 34); hut.rotation.y = 0.12; if (!ap.own) { inner.add(hut); sol.push([-L / 2 + 65, -L / 2 + 75, side + 30, side + 38]); }
      for (let i = 0; i < 6; i++) inner.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.8, 8), lam(i % 2 ? 0x7a3a2a : 0x3a5a6a), -L / 2 + 84 + (i % 3) * 1.8, 0.9, side + 30 + Math.floor(i / 3) * 1.8));
      mast(-L / 2 + 40, side + 48, 26); sock(-L / 2 + 110, side + 24);
      tglow = glowSprite(0xffb870, 60); tglow.position.set(-L / 2 + 72, 3, side + 38); inner.add(tglow);
      inner.add(box(1.2, 7, 1.2, woodDark, L / 2 - 20, 3.5, side + 10)); inner.add(box(2.4, 1.6, 0.2, lam(0xd8d0c0), L / 2 - 20, 6.5, side + 10.7));
    } else if (small) {
      flat(L * 0.24, 70, asph, -L * 0.25, side + 50);
      flat(22, 46, asph, -L * 0.25, side + 10);
      const tower = new THREE.Group(); tower.add(box(9, 10, 9, tw, 0, 5, 0)); tower.add(box(11, 4.5, 11, lam(0x3c444c), 0, 12.2, 0));
      for (const [wx, wz, ry] of [[0, 5.6, 0], [0, -5.6, 0], [5.6, 0, 1.57], [-5.6, 0, 1.57]]) tower.add(box(8, 2.6, 0.4, win, wx, 12.4, wz, 0, ry, 0));
      tower.add(box(12.5, 1, 12.5, roof, 0, 15, 0)); tower.position.set(L * 0.05, 0, side + 80); inner.add(tower); sol.push([L * 0.05 - 6, L * 0.05 + 6, side + 74, side + 86]);
      tglow = glowSprite(0xffb870, 80); tglow.position.set(L * 0.05, 13, side + 80); inner.add(tglow);
      mast(L * 0.16, side + 90, 40); tanks(L * 0.22, side + 70, 2, 5); sock(-L / 2 + 60, -side - 40);
      pole(-L * 0.25, side + 88, 12); pole(-L * 0.38, side + 88, 12);
      const pp = civilPlane('cessna'); pp.position.set(-L * 0.2, 0, side + 50); pp.rotation.y = 0.8; inner.add(pp); sol.push([-L * 0.2 - 2, -L * 0.2 + 2, side + 48, side + 52]);
    } else {
      // Regional- und Großflughafen: Rollweg, Vorfeld, Hallen, Tower, Tanklager
      const tw0 = side + (big ? 75 : 58), apZ = tw0 + (big ? 120 : 80), apD = big ? 170 : 110, apW = big ? L * 0.5 : L * 0.42;
      flat(big ? L : L * 0.7, big ? 24 : 20, asph, big ? 0 : -L * 0.1, tw0);
      for (const xx of big ? [-L / 2 + 40, -L * 0.2, L * 0.15, L / 2 - 40] : [-L * 0.42, L * 0.2]) flat(big ? 24 : 20, tw0 - side, asph, xx, (tw0 + side) / 2);
      flat(apW, apD, asph, -L * 0.08, apZ);
      const ylw = bas(0xd8b23a);
      for (let i = 0; i < (big ? 60 : 36); i++) inner.add(box(6, 0.1, 0.5, ylw, (big ? -L / 2 : -L * 0.45) + i * (big ? L / 60 : L * 0.7 / 36), 0.32, tw0));
      const hz = apZ + apD / 2 + 30;
      if (big) {
        // Terminal mit Glasfront und Fluggastbrücken
        const term = new THREE.Group(), tl = L * 0.24;
        term.add(box(tl, 16, 30, lam(0x4e565f), 0, 8, 0)); term.add(box(tl + 4, 1.5, 34, roof, 0, 16.6, 0));
        for (let r = 0; r < 2; r++) term.add(box(tl - 8, 4.5, 0.4, win, 0, 4 + r * 7, -15.3));
        for (let i = 0; i < 3; i++) { const jb = box(5, 4, 28, lam(0x8a929a), -tl * 0.3 + i * tl * 0.3, 6, -28, 0, 0.25, 0); term.add(jb); }
        term.add(box(30, 9, 24, lam(0x4e565f), tl / 2 + 14, 4.5, 0));
        term.position.set(L * 0.17, 0, apZ + apD / 2 + 18); inner.add(term);
        for (let i = 0; i < 3; i++) { const x = L * 0.17 - L * 0.07 + i * L * 0.07, z = apZ + 10 + [0, 14, 10][i], hl = [24, 7, 9][i]; const pp = civilPlane(['concorde', 'gull', 'courier'][i]); pp.position.set(x, 0, z); pp.rotation.y = Math.PI; inner.add(pp); sol.push([x - 1.8, x + 1.8, z - hl, z + hl]); }
        const cg = parkedPlane(58, 0x6d757d); cg.position.set(-L * 0.25, 0, apZ - 5); cg.rotation.y = 0.3; inner.add(cg);
        // Radar
        const rm = new THREE.Group(); rm.add(box(2, 18, 2, lam(0x6b747d), 0, 9, 0));
        const dish = new THREE.Group(); dish.add(box(16, 5, 1.2, lam(0xd8dde2), 0, 0, 0, 0.25, 0, 0)); dish.add(box(1, 1, 4, lam(0x6b747d), 0, -1, 2)); dish.position.y = 20; rm.add(dish);
        rm.position.set(L * 0.42, 0, hz + 40); inner.add(rm); extraTick.push((t) => { dish.rotation.y = t * 1.3; });
        // Zaun
        const fz0 = -side - 120, fz1 = hz + 90, fx = L / 2 + 120, posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 3, 0.4), lam(0x5a6068), 400); let pn = 0;
        const fenceM = lam(0x6a7078);
        for (const [x0, z0, x1, z1] of [[-fx, fz0, fx, fz0], [-fx, fz1, fx, fz1], [-fx, fz0, -fx, fz1], [fx, fz0, fx, fz1]]) {
          const l = Math.hypot(x1 - x0, z1 - z0); inner.add(box(x0 === x1 ? 0.2 : l, 0.25, x0 === x1 ? l : 0.2, fenceM, (x0 + x1) / 2, 2.6, (z0 + z1) / 2)); inner.add(box(x0 === x1 ? 0.2 : l, 0.25, x0 === x1 ? l : 0.2, fenceM, (x0 + x1) / 2, 1.4, (z0 + z1) / 2));
          for (let q = 0; q <= l && pn < 400; q += 24) { d.position.set(x0 + (x1 - x0) * q / l, 1.5, z0 + (z1 - z0) * q / l); d.updateMatrix(); posts.setMatrixAt(pn++, d.matrix); }
        }
        posts.count = pn; posts.frustumCulled = false; inner.add(posts);
        for (let i = 0; i < 5; i++) pole(-L * 0.3 + i * L * 0.12, apZ - apD / 2 + 8, 22);
        // Parkplatz mit Autos
        flat(160, 60, asph, L * 0.17, hz + 60);
        for (let i = 0; i < 18; i++) inner.add(box(4.2, 1.5, 2, lam([0x3a4a5a, 0x7a3a2a, 0x8a8a80, 0x2a2e32][i % 4]), L * 0.17 - 70 + (i % 9) * 16, 0.9, hz + 48 + Math.floor(i / 9) * 22));
      } else {
        for (const [k, x, dz, r] of [['courier', -L * 0.26 + 4 * 48, 0, 0], ['gull', -L * 0.26 + 3 * 48, 0, 0], ['cessna', -L * 0.26 + 2 * 48, 0, 0], ['cessna', -L * 0.26 + 48, 0, 0]]) { const pp = civilPlane(k); pp.position.set(x, 0, apZ + dz); pp.rotation.y = Math.PI + r; inner.add(pp); const hl = { cessna: 3.5, gull: 7, courier: 9 }[k]; sol.push([x - 1.6, x + 1.6, apZ + dz - hl, apZ + dz + hl]); }
        for (let i = 0; i < 3; i++) pole(-L * 0.3 + i * L * 0.15, apZ - apD / 2 + 6, 16);
      }
      // Tower
      const s2 = big ? 1.6 : 1, tower = new THREE.Group();
      tower.add(box(8 * s2, 26 * s2, 8 * s2, tw, 0, 13 * s2, 0));
      tower.add(box(15 * s2, 7 * s2, 15 * s2, lam(0x3c444c), 0, 29 * s2, 0));
      for (const [wx, wz, ry] of [[0, 7.7, 0], [0, -7.7, 0], [7.7, 0, 1.57], [-7.7, 0, 1.57]]) tower.add(box(11 * s2, 4 * s2, 0.5, win, wx * s2, 29 * s2, wz * s2, 0, ry, 0));
      tower.add(box(17 * s2, 1.4 * s2, 17 * s2, roof, 0, 33.2 * s2, 0));
      tower.add(box(1, 10 * s2, 1, lam(0x8a929a), 4 * s2, 38 * s2, 4 * s2));
      const tx = big ? L * 0.36 : 40, tz = big ? hz + 20 : hz - 10;
      const shT = ap.id === '0,0';   // Stillhaven: eigener, begehbarer Tower (Hangars.stillhaven)
      tower.position.set(tx, 0, tz); if (!shT) inner.add(tower); sol.push(...(shT ? [] : [[tx - 5 * s2, tx + 5 * s2, tz - 5 * s2, tz + 5 * s2]]), [tx + 61, tx + 79, tz - 6, tz + 6]);
      tglow = glowSprite(0xffb870, shT ? 40 : 120 * s2); tglow.position.set(tx, shT ? 33 : 30 * s2, tz); inner.add(tglow);
      mast(tx + 110, tz + 10, 60);
      tanks(big ? L * 0.26 : 200, big ? hz + 120 : hz - 40, big ? 5 : 3, big ? 9 : 7);
      inner.add(box(18, 8, 12, wall, tx + 70, 4, tz)); inner.add(box(19, 1.4, 13, roof, tx + 70, 8.6, tz));
      sock(-L / 2 + 60, -side - 50);
      // Rollhalt-Schilder
      for (const xx of big ? [-L / 2 + 40, L / 2 - 40] : [-L * 0.42]) inner.add(box(3, 1.6, 0.4, bas(0xd8b23a), xx + 18, 1.2, side + 14));
    }
    // begehbare Halle mit Vorfeld-Ausstattung (Tor zeigt zur Piste)
    if (!maw && typeof Hangars !== 'undefined') {
      // eigene Piste: alle gekauften Hallen; sonst die eine Halle des Flughafens
      const specs = ap.own ? Hangars.homeLayout(ap, L, Wd) : Hangars.specsFor(ap, L, Wd, size), halls = [];
      let hsol = [], hgl = [], hfl = [];
      for (const hs of specs) {
        const H = Hangars.build(hs.S); H.group.position.set(hs.x, 0, hs.z); inner.add(H.group);
        const off = (r) => { const q = [r[0] + hs.x, r[1] + hs.x, r[2] + hs.z, r[3] + hs.z]; if (r.yb !== undefined) { q.yb = r.yb; q.yt = r.yt; } return q; };
        halls.push({ key: hs.key || 'main', x: hs.x, z: hs.z, S: hs.S, H, group: H.group, spots: H.spots.map((o) => Object.assign({}, o, { x: o.x + hs.x, z: o.z + hs.z })), lamps: H.lamps.map((l) => [l[0] + hs.x, l[1], l[2] + hs.z]),
          inside: off(H.inside), park: off(H.park), door: [H.door[0] + hs.x, H.door[1] + hs.x], doorZ: hs.z - hs.S.d / 2, doorH: H.doorH, glass: H.glass, pd: H.pd });
        for (const f of H.floors || []) { const sh = f.ax === 'x' ? hs.x : hs.z; hfl.push({ r: off(f.r), y0: f.y0, y1: f.y1, ax: f.ax, a: f.a + sh, b: f.b + sh }); }
        hsol = hsol.concat(H.solids.map(off)); hgl = hgl.concat(H.group.userData.glows || []);
      }
      const dr = Hangars.dressAirport(ap, L, Wd, size, halls[0], halls); inner.add(dr.group);
      for (const o of dr.spots) halls[0].spots.push(o);
      if (ap.own) { const hx = Hangars.homeSite(ap, L, Wd, halls, runwayTexture(true)); inner.add(hx.group); for (const o of hx.spots) halls[0].spots.push(o); for (const f of hx.ticks) extraTick.push(f); sol.push(...hx.solids); g.userData.site = hx; hgl.push(...(hx.group.userData.glows || [])); }
      g.userData.hangar = halls[0]; g.userData.halls = halls;
      g.userData.solids = sol.concat(hsol, dr.solids); g.userData.floors = hfl.concat(dr.floors || []);
      g.userData.hglows = hgl.concat(dr.group.userData.glows || []);
    } else g.userData.solids = sol;
    g.userData.mimic = ap.mimic;
    const tent = buildTentacles(Math.floor(ap.x * 7 + ap.z), L * 0.8, maw ? 8 : 40); tent.visible = false; tent.position.y = 0.3; inner.add(tent);
    let dyingStart = null, dyingDone = false;
    g.userData.kill = function (instant) {
      tent.visible = true; g.visible = true;
      if (maw) g.userData.setOpen(0.4);
      if (instant) { tent.scale.y = 1; dyingDone = true; } else { tent.scale.y = 0.01; dyingStart = -1; }
    };
    g.userData.setOpenLocked = false;
    g.userData.setOpen = function (a) {
      if (!maw) return;
      rwL.position.z = -RUNWAY_W / 4 - a * RUNWAY_W * 0.55; rwR.position.z = RUNWAY_W / 4 + a * RUNWAY_W * 0.55;
      mawG.visible = a > 0.02; mawG.scale.y = 0.2 + a * 0.8;
    };
    g.userData.tick = function (t) {
      if (flick) { const on = Math.sin(t * 31) * Math.sin(t * 5.3 + ap.z) > 0.3 || (Math.sin(t * 2.1) > 0.97); flick.visible = on; flickG.visible = on; }
      if (dyingStart !== null && !dyingDone) {
        if (dyingStart === -1) dyingStart = t;
        const k = Math.min(1, (t - dyingStart) / 0.7), e = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
        tent.scale.y = Math.max(0.01, e); if (k >= 1) { dyingDone = true; tent.scale.y = 1; }
      }
      beacon.visible = (t % 2.2) < 0.35; bglow.visible = beacon.visible;
      sk.rotation.y = Math.sin(t * 0.3 + ap.ang) * 0.4;
      for (const f of extraTick) f(t);
      tglow.material.opacity = 0.85 + Math.sin(t * 7 + ap.x) * 0.06 * (Math.sin(t * 0.37) > 0.9 ? 3 : 0.4);
    };
    if (ap.dead) g.userData.kill(true);
    return g;
  }

  /* ---------- Wrack ---------- */
  function rngS(a) { return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; }
  function buildWreck(seed) {
    const r = rngS(seed | 0), g = new THREE.Group();
    const metal = lam(0x59616a), rust = lam(0x6b5546), snow = lam(0xe8eef5), dark = lam(0x23272b);
    const fus = cylZ(1.3, 0.5, 9, 7, metal, 0, 0.5, 0); fus.rotation.set(0.12 + r() * 0.2, 0, (r() - 0.5) * 0.5); g.add(fus);
    g.add(cylZ(1.45, 1.25, 2, 8, rust, 0, 0.3, -5.2));
    g.add(box(9, 0.4, 3, metal, 5.6, 0.9, -1, 0.25, 0.2, 0.4 + r() * 0.3));
    if (r() < 0.6) g.add(box(7, 0.4, 3, rust, -5.5, 0.1, -0.5, -0.1, -0.15, -0.1));
    g.add(box(0.3, 3.2, 2.4, metal, 0.4, 2.0, 4.6, 0.2, 0, 0.35));
    g.add(box(4, 0.25, 1.4, metal, 1.5, 0.7, 4.9, 0.1, 0.4, 0.2));
    for (let i = 0; i < 3; i++) g.add(box(0.3, 2.6, 0.1, dark, -0.2, 0.9, -6.2, 0, 0, i * 2.1 + r()));
    const sm = (sx, sy, sz, x, y, z) => { const m = mesh(new THREE.IcosahedronGeometry(1, 0), snow, x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = r() * 3; g.add(m); };
    sm(5.5, 1.8, 3.4, 0, 0.9, 0.5); sm(3.2, 1.2, 2.4, 0.5, 0.4, -4.2); sm(5, 1.0, 2.6, 6, 0.4, -1); sm(2.6, 1.1, 2, 0.8, 0.6, 4.6); sm(9, 0.9, 6, 0, -0.1, 0);
    g.scale.setScalar(1.3 + r() * 1.5);
    return g;
  }
  function buildTentacles(seed, lenX, spreadZ) {
    const r = rngS(seed | 0), g = new THREE.Group();
    const flesh = lam(0x44303c), tip = lam(0x6a4a58);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const bx = -lenX / 2 + (i + 0.5) * (lenX / n) + (r() - 0.5) * 30, bz = (r() - 0.5) * spreadZ;
      const H = 45 + r() * 55, a = r() * 6.28, lean = 10 + r() * 35, curl = (r() - 0.5) * 30;
      const pts = [];
      for (let k = 0; k <= 7; k++) {
        const u = k / 7;
        pts.push(new THREE.Vector3(bx + Math.cos(a) * lean * u * u + Math.sin(u * 5 + i) * 4, H * Math.sin(u * 1.35) * (1 - 0.15 * u), bz + Math.sin(a) * lean * u * u + curl * u * u * u));
      }
      for (let k = 0; k < 7; k++) {
        const p0 = pts[k], p1 = pts[k + 1], d = p1.clone().sub(p0), len = d.length();
        const r0 = 3.4 * (1 - k / 7) + 0.4, r1 = 3.4 * (1 - (k + 1) / 7) + 0.3;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 5), k > 4 ? tip : flesh);
        m.position.copy(p0).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        g.add(m);
      }
    }
    return g;
  }

  /* ---------- Offshore-Ölbohrplattform ---------- */
  function strut(a, b, t, mat) {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = new THREE.Mesh(new THREE.BoxGeometry(t, t, len), mat);
    m.position.copy(a).addScaledVector(d, 0.5); m.lookAt(b); return m;
  }
  function buildPlatform() {
    const g = new THREE.Group();
    const steel = lam(0x707982), dark = lam(0x2b3036), orange = lam(0xc8602a), white = lam(0xd8dde0), yellow = lam(0xd8b43c), rust = lam(0x7a4a34);
    const win = bas(0xffc878, { fog: false });
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      g.add(mesh(new THREE.CylinderGeometry(3.4, 4.0, 42, 8), orange, sx * 26, 14, sz * 26));
      g.add(mesh(new THREE.CylinderGeometry(4.2, 4.2, 4, 8), dark, sx * 26, 1, sz * 26));
    }
    for (const y of [10, 24]) for (const s of [-1, 1]) { g.add(box(52, 1.2, 1.2, steel, 0, y, s * 26)); g.add(box(1.2, 1.2, 52, steel, s * 26, y, 0)); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { g.add(strut(V(sx * 26, 10, sz * 26), V(sx * 26, 24, -sz * 26), 0.7, steel)); g.add(strut(V(sx * 26, 10, sz * 26), V(-sx * 26, 24, sz * 26), 0.7, steel)); }
    g.add(box(66, 3, 66, steel, 0, 37, 0)); g.add(box(50, 3, 50, dark, -2, 44, 0)); g.add(box(66, 1, 66, yellow, 0, 35.4, 0));
    // Wohnblock mit beleuchteten Fenstern
    g.add(box(24, 14, 18, white, -16, 53, -14));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) g.add(box(2.2, 1.6, 0.3, win, -25 + i * 3.6, 49 + r * 4, -22.9));
    g.add(box(26, 1, 20, orange, -16, 60.5, -14));
    // Hubschrauberlandeplatz
    g.add(box(8, 1.2, 8, steel, 32, 38, -22)); g.add(mesh(new THREE.CylinderGeometry(10, 10, 0.6, 12), dark, 38, 40, -22));
    g.add(mesh(new THREE.CylinderGeometry(8.4, 8.4, 0.7, 12), yellow, 38, 40.05, -22)); g.add(mesh(new THREE.CylinderGeometry(7.4, 7.4, 0.8, 12), dark, 38, 40.1, -22));
    g.add(box(1, 0.9, 7, white, 36, 40.4, -22)); g.add(box(1, 0.9, 7, white, 40, 40.4, -22)); g.add(box(4, 0.9, 1, white, 38, 40.4, -22));
    // Bohrturm (Gitter)
    const top = V(0, 118, 6), bases = [[-6, 45, 0], [6, 45, 0], [-6, 45, 12], [6, 45, 12]];
    for (const b of bases) g.add(strut(V(b[0], b[1], b[2]), V(Math.sign(b[0]) * 1.6, 118, 6 + Math.sign(b[2] - 6) * 1.6), 0.9, steel));
    for (let k = 1; k <= 7; k++) {
      const y = 45 + k * 10, w = 6 - k * 0.6;
      g.add(box(2 * w, 0.5, 0.5, steel, 0, y, 6 - w + 6 * 0.0 - 0.0 + (6 - 6))); g.add(box(2 * w, 0.5, 0.5, steel, 0, y, 6 + w)); g.add(box(0.5, 0.5, 2 * w, steel, -w, y, 6)); g.add(box(0.5, 0.5, 2 * w, steel, w, y, 6));
      if (k < 7) { g.add(strut(V(-w, y, 6 - w), V(w * 0.9, y + 10, 6 - w), 0.35, steel)); g.add(strut(V(w, y, 6 + w), V(-w * 0.9, y + 10, 6 + w), 0.35, steel)); }
    }
    g.add(box(3, 3, 3, dark, 0, 120, 6));
    const red = new THREE.Mesh(new THREE.SphereGeometry(1.4, 6, 5), bas(0xff2a1a, { fog: false })); red.position.set(0, 123, 6); g.add(red);
    const rg = glowSprite(0xff3322, 170); rg.position.copy(red.position); g.add(rg);
    // Kran
    g.add(box(4, 10, 4, yellow, 22, 51, 18)); g.add(strut(V(22, 56, 18), V(52, 76, 34), 1.6, yellow)); g.add(strut(V(22, 56, 18), V(10, 66, 12), 1.0, yellow)); g.add(box(0.2, 14, 0.2, dark, 52, 69, 34));
    // Fackelausleger mit Flamme
    g.add(strut(V(-28, 46, 30), V(-60, 70, 56), 1.8, steel)); g.add(strut(V(-34, 40, 30), V(-58, 66, 54), 1.0, steel));
    const flame = glowSprite(0xff8a30, 70); flame.position.set(-61, 76, 58); g.add(flame);
    const flame2 = glowSprite(0xffd890, 34); flame2.position.set(-61, 75, 58); g.add(flame2);
    // Tanks, Rohre, Container
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.CylinderGeometry(4, 4, 12, 8), white, 22 + i * 9, 51, -6));
    for (let i = 0; i < 5; i++) g.add(box(7, 5, 14, i % 2 ? rust : orange, -20 + i * 8, 49, 22 + (i % 2) * 1));
    g.add(strut(V(-24, 47, 14), V(24, 47, 14), 1.2, yellow));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 5, 4), bas(0xfff0c0, { fog: false })); l.position.set(sx * 32, 40, sz * 32); g.add(l); }
    const glowL = glowSprite(0xffb870, 220); glowL.position.set(0, 50, 0); g.add(glowL);
    g.userData.tick = function (t) {
      red.visible = rg.visible = (t % 1.8) < 0.4;
      const f = 0.75 + Math.sin(t * 17) * 0.15 + Math.sin(t * 7.3) * 0.12;
      flame.scale.set(70 * f, 90 * f, 1); flame2.scale.set(34 * f, 46 * f, 1);
    };
    return g;
  }

  /* ---------- Staudamm ---------- */
  function buildDam(D) {
    const g = new THREE.Group(); g.position.set(D.x, 0, D.z); g.rotation.y = D.ang;
    const conc = lam(0x9aa0a4), dark = lam(0x30363c), steel = lam(0x56606a), win = bas(0xffc878, { fog: false });
    const H = D.crest - D.base, cy = D.base + H / 2;
    g.add(box(D.len, H, D.thick, conc, 0, cy, 0));
    g.add(box(D.len + 4, 4, D.thick + 10, steel, 0, D.crest + 1, 0));                      // Krone mit Fahrbahn
    for (let x = -D.len / 2 + 30; x <= D.len / 2 - 30; x += 60) g.add(box(10, H * 0.9, 14, conc, x, cy - H * 0.05, D.thick / 2 + 5));   // Strebepfeiler talseitig
    // Wehr-Tore in der Mitte
    for (let i = -3; i <= 3; i++) { g.add(box(26, 30, 6, dark, i * 34, D.crest - 22, -D.thick / 2 - 2)); g.add(box(4, 40, 8, steel, i * 34 + 17, D.crest - 16, -D.thick / 2 - 2)); }
    // beleuchtete Fenster talseitig und auf der Krone
    for (let r = 0; r < 4; r++) for (let i = 0; i < 28; i++) { if ((i + r * 3) % 7 === 0) continue; g.add(box(5, 3.2, 0.6, win, -D.len / 2 + 40 + i * 24, D.crest - 14 - r * 14, D.thick / 2 + 10.3)); }
    // Turm, Kraftwerk, Lampen
    const tw = new THREE.Group(); tw.add(box(40, 46, 40, conc, 0, 23, 0)); tw.add(box(46, 8, 46, dark, 0, 48, 0));
    for (let r = 0; r < 3; r++) for (const [wx, wz, ry] of [[0, 20.4, 0], [0, -20.4, 0], [20.4, 0, 1.57], [-20.4, 0, 1.57]]) tw.add(box(26, 4, 0.6, win, wx, 14 + r * 12, wz, 0, ry, 0));
    tw.position.set(-D.len / 2 + 120, D.crest, 0); g.add(tw);
    const ph = new THREE.Group(); ph.add(box(150, 40, 80, conc, 0, 20, 0)); ph.add(box(154, 5, 84, steel, 0, 42, 0));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) ph.add(box(7, 6, 0.6, win, -64 + i * 14, 14 + r * 14, -40.4));
    ph.position.set(D.len / 2 - 220, D.base, D.thick / 2 + 90); g.add(ph);
    for (let x = -D.len / 2 + 20; x <= D.len / 2 - 20; x += 80) { g.add(box(1.2, 14, 1.2, dark, x, D.crest + 9, 0)); const l = glowSprite(0xffc878, 36); l.position.set(x, D.crest + 17, 0); g.add(l); }
    const gl = glowSprite(0xffb870, 700); gl.position.set(0, D.crest - 20, D.thick / 2 + 30); g.add(gl);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(3, 6, 5), bas(0xff2a1a, { fog: false })); b1.position.set(-D.len / 2 + 120, D.crest + 56, 0); g.add(b1);
    const b1g = glowSprite(0xff3322, 120); b1g.position.copy(b1.position); g.add(b1g);
    g.userData.tick = function (t) { b1.visible = b1g.visible = (t % 2.0) < 0.4; };
    return g;
  }

  /* ---------- Steinbruch ---------- */
  function buildExcavator() {
    const g = new THREE.Group();
    const yel = lam(0xc7a22b), dark = lam(0x25292d), steel = lam(0x5b636b), rust = lam(0x7a4a32), win = bas(0xffc878, { fog: false }), wht = lam(0xd8d4c8);
    // Raupenfahrwerk: drei Raupenpaare
    for (const sx of [-1, 1]) for (const z of [-30, 0, 30]) { g.add(box(16, 10, 26, dark, sx * 26, 5, z)); for (let k = -2; k <= 2; k++) g.add(box(16.4, 1.2, 2, steel, sx * 26, 0.8, z + k * 5)); }
    g.add(box(40, 6, 84, steel, 0, 12, 0));
    // Drehscheibe und Oberwagen
    g.add(mesh(new THREE.CylinderGeometry(30, 32, 6, 16), dark, 0, 18, 0));
    g.add(box(64, 16, 64, yel, 0, 28, 0)); g.add(box(44, 24, 44, yel, 0, 48, -6));
    // Maschinenhaus mit vielen kleinen Fenstern (die Fenster machen die Größe spürbar)
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { g.add(box(2.4, 1.6, 0.3, win, -18 + i * 4.5, 40 + r * 6, -28.3)); g.add(box(2.4, 1.6, 0.3, win, -18 + i * 4.5, 40 + r * 6, 16.3)); }
    g.add(box(14, 10, 14, steel, 14, 65, -18)); g.add(box(12, 6, 0.6, win, 14, 65, -25.3));
    // Laufstege mit Geländern rund um den Oberwagen
    for (const y of [36.5, 60.5]) { g.add(box(70, 0.4, 3, steel, 0, y, -34)); g.add(box(70, 1.2, 0.2, wht, 0, y + 1.2, -35.4)); g.add(box(3, 0.4, 70, steel, 34, y, 0)); g.add(box(0.2, 1.2, 70, wht, 35.4, y + 1.2, 0)); }
    for (let i = 0; i < 8; i++) g.add(box(0.3, 24, 0.3, wht, 33, 24 + 12, -30 + i * 8.5));
    // Hauptausleger als Fachwerk zum Schaufelrad
    const a0 = new THREE.Vector3(0, 60, -20), b0 = new THREE.Vector3(0, 52, -150);
    for (const sx of [-6, 6]) for (const sy of [-4, 4]) g.add(strut(new THREE.Vector3(sx, 60 + sy, -22), new THREE.Vector3(sx * 0.6, 52 + sy * 0.6, -148), 1.4, yel));
    for (let k = 0; k < 12; k++) {
      const f0 = k / 12, f1 = (k + 1) / 12, p0 = a0.clone().lerp(b0, f0), p1 = a0.clone().lerp(b0, f1), w0 = 6 - f0 * 2.4, w1 = 6 - f1 * 2.4;
      for (const sx of [-1, 1]) g.add(strut(new THREE.Vector3(sx * w0, p0.y - 4, p0.z), new THREE.Vector3(sx * w1, p1.y + 4, p1.z), 0.6, steel));
      g.add(strut(new THREE.Vector3(-w0, p0.y + 4, p0.z), new THREE.Vector3(w1, p1.y + 4, p1.z), 0.6, steel));
    }
    g.add(box(4, 2, 128, dark, 0, 50, -86, 0.06, 0, 0));       // Förderband im Ausleger
    // Pylon mit Abspannseilen
    g.add(box(5, 50, 5, steel, 0, 82, 4)); g.add(box(9, 4, 9, yel, 0, 108, 4));
    g.add(strut(new THREE.Vector3(0, 108, 4), new THREE.Vector3(0, 56, -146), 0.5, dark)); g.add(strut(new THREE.Vector3(0, 108, 4), new THREE.Vector3(0, 58, -90), 0.5, dark));
    g.add(strut(new THREE.Vector3(0, 108, 4), new THREE.Vector3(0, 48, 116), 0.5, dark));
    const tipL = new THREE.Mesh(new THREE.SphereGeometry(1.4, 6, 5), bas(0xff2a1a, { fog: false })); tipL.position.set(0, 112, 4); g.add(tipL);
    const tipG = glowSprite(0xff3322, 40); tipG.position.copy(tipL.position); g.add(tipG);
    // Gegenausleger mit Gewicht
    g.add(strut(new THREE.Vector3(0, 52, 20), new THREE.Vector3(0, 44, 110), 4, yel)); g.add(box(28, 22, 32, rust, 0, 34, 118));
    // Abwurfausleger
    g.add(strut(new THREE.Vector3(10, 40, 24), new THREE.Vector3(96, 30, 54), 4, steel)); g.add(box(8, 2, 76, dark, 62, 36, 42, 0, 0.35, 0));
    // Flutlichter am Ausleger
    for (const z of [-60, -120]) { g.add(box(3, 1.4, 1.4, bas(0xfff0c0, { fog: false }), 7, 58, z)); const fl = glowSprite(0xffe8b0, 26); fl.position.set(8, 58, z); g.add(fl); }
    // Schaufelrad (dreht um die Querachse)
    const wheel = new THREE.Group(); wheel.position.set(0, 52, -156);
    const R = 30;
    for (let i = 0; i < 18; i++) {
      const an = i / 18 * Math.PI * 2, c = new THREE.Group(); c.position.set(0, Math.cos(an) * R, Math.sin(an) * R); c.rotation.x = an;
      c.add(box(12, 7, 9, rust, 0, 0, 0)); c.add(box(14, 2, 11, dark, 0, 4, 0)); for (let t = -1; t <= 1; t++) c.add(box(1.2, 2.4, 1.2, steel, t * 4.5, 5.6, -4)); wheel.add(c);
    }
    for (let i = 0; i < 9; i++) { const sp = box(2.4, 2 * R, 2.4, steel, 0, 0, 0); sp.rotation.x = i * Math.PI / 9; wheel.add(sp); }
    wheel.add(mesh(new THREE.TorusGeometry(R - 4, 1.4, 6, 24).rotateY(Math.PI / 2), steel, 4, 0, 0));
    wheel.add(mesh(new THREE.TorusGeometry(R - 4, 1.4, 6, 24).rotateY(Math.PI / 2), steel, -4, 0, 0));
    wheel.add(mesh(new THREE.CylinderGeometry(7, 7, 20, 10).rotateZ(Math.PI / 2), steel, 0, 0, 0));
    g.add(wheel); g.userData.wheel = wheel; g.userData.tip = [tipL, tipG];
    return g;
  }
  function buildSilo() {
    const g = new THREE.Group();
    const conc = lam(0xb4b2ab), band = lam(0x8c8a84), dark = lam(0x2a2e32);
    g.add(mesh(new THREE.CylinderGeometry(22, 22, 62, 12), conc, 0, 45, 0));
    for (const y of [24, 44, 64]) g.add(mesh(new THREE.CylinderGeometry(22.6, 22.6, 2.4, 12), band, 0, y, 0));
    g.add(mesh(new THREE.CylinderGeometry(22, 6, 18, 12), band, 0, 5, 0));
    g.add(mesh(new THREE.ConeGeometry(23, 12, 12), dark, 0, 82, 0));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; g.add(box(3, 22, 3, band, Math.cos(a) * 17, -2, Math.sin(a) * 17)); }
    g.add(box(4, 30, 3, dark, 24, 40, 0));
    return g;
  }
  function buildHaulTruck() {
    const g = new THREE.Group();
    const yel = lam(0xc8a02a), dark = lam(0x1e2124), steel = lam(0x5b636b), win = bas(0xffc878, { fog: false });
    g.add(box(18, 3, 40, dark, 0, 7, 0)); g.add(box(20, 9, 26, yel, 0, 12, 8, 0.0, 0, 0));
    const bed = box(20, 6, 32, yel, 0, 17, 6, -0.22, 0, 0); g.add(bed); g.add(box(16, 10, 14, yel, 0, 15, -16)); g.add(box(14, 5, 0.5, win, 0, 17, -23.3));
    for (const sx of [-1, 1]) for (const z of [-14, 10]) g.add(mesh(new THREE.CylinderGeometry(6.5, 6.5, 5, 10).rotateZ(Math.PI / 2), dark, sx * 11, 6.5, z));
    return g;
  }
  function buildCrusher() {
    const g = new THREE.Group();
    const conc = lam(0x8f9296), dark = lam(0x2a2e32), rust = lam(0x7a4a32), win = bas(0xffc878, { fog: false });
    g.add(box(70, 36, 50, conc, 0, 18, 0)); g.add(box(60, 20, 40, dark, 6, 46, 0)); g.add(box(24, 30, 24, rust, -26, 51, 0));
    g.add(mesh(new THREE.CylinderGeometry(16, 6, 20, 8), dark, -26, 76, 0));
    for (let i = 0; i < 6; i++) g.add(box(5, 4, 0.6, win, -26 + i * 10, 24, 25.4));
    g.add(box(2, 60, 2, dark, 32, 30, 22)); for (let y = 6; y < 56; y += 6) g.add(box(5, 0.6, 0.6, dark, 32, y, 22));
    return g;
  }
  function flood(h) { const g = new THREE.Group(); g.add(box(1.6, h, 1.6, lam(0x3a4047), 0, h / 2, 0)); g.add(box(7, 3, 2, bas(0xfff0c0, { fog: false }), 0, h + 1, 0)); const s = glowSprite(0xffe0a0, 90); s.position.y = h + 2; g.add(s); return g; }
  function buildQuarry(Q, gf) {
    const g = new THREE.Group(); const th = Q.ang, c = Math.cos(th), s = Math.sin(th), L = Q.lay, QS = Q.QS || 1, ES = L.exc.S / 2.4;
    const W = (lx, lz) => [Q.x + lx * c + lz * s, Q.z - lx * s + lz * c];
    const put = (obj, lx, lz, dy, ry) => { const [wx, wz] = W(lx, lz); obj.position.set(wx, gf(wx, wz) + (dy || 0), wz); obj.rotation.y = th + (ry || 0); g.add(obj); return obj; };
    const exc = put(buildExcavator(), L.exc.lx, L.exc.lz, -2, L.exc.ry); exc.scale.setScalar(L.exc.S);
    const spr = put(buildExcavator(), L.spr.lx, L.spr.lz, -2, L.spr.ry); spr.scale.setScalar(L.spr.S);
    const KS = L.silos.S / 1.6, silos = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const sl = put(buildSilo(), L.silos.lx + j * 80 * KS, L.silos.lz + (-150 + i * 80) * KS, -1); sl.scale.setScalar(L.silos.S); silos.push(sl); }
    const cr = put(buildCrusher(), L.crusher.lx, L.crusher.lz, -1, 0); cr.scale.setScalar(L.crusher.S);
    const dark = lam(0x23272b), steel = lam(0x666e76), belt = lam(0x111214);
    // Förderband: von der Grubensohle in Etappen die Bänke hinauf bis zum Brecher
    const way = [[L.exc.lx - 260 * ES, L.exc.lz - 170 * ES], [-700 * QS, -140 * QS], [-1350 * QS, 60 * QS], [-2150 * QS, 300 * QS], [L.crusher.lx + 40 * QS, L.crusher.lz - 60 * QS]];
    const ptsV = way.map(([lx, lz], i) => { const [x, z] = W(lx, lz); return new THREE.Vector3(x, i === way.length - 1 ? Q.h + 150 * L.crusher.S / 2.2 : gf(x, z) + 40, z); });
    const segs = []; let total = 0;
    for (let i = 0; i < ptsV.length - 1; i++) {
      const A = ptsV[i], Bv = ptsV[i + 1];
      g.add(strut(A, Bv, 18, steel)); g.add(strut(A.clone().add(new THREE.Vector3(0, 12, 0)), Bv.clone().add(new THREE.Vector3(0, 12, 0)), 10, belt));
      const len = A.distanceTo(Bv), dir = Bv.clone().sub(A).normalize();
      for (let d = 60; d < len; d += 110) { const p = A.clone().addScaledVector(dir, d), gg = gf(p.x, p.z); if (p.y - gg > 4) g.add(strut(new THREE.Vector3(p.x, p.y - 6, p.z), new THREE.Vector3(p.x, gg, p.z), 6, steel)); }
      for (let d = 160; d < len; d += 320) { const p = A.clone().addScaledVector(dir, d); const l = glowSprite(0xffd890, 60); l.position.set(p.x, p.y + 22, p.z); g.add(l); }
      g.add(box(52, 44, 52, lam(0x8f9296), A.x, A.y - 8, A.z));       // Übergabestation
      segs.push({ A, dir, len, s0: total }); total += len;
    }
    const NR = 160, rocks = new THREE.InstancedMesh(new THREE.BoxGeometry(12, 10, 12), lam(0x7e7b75), NR); rocks.frustumCulled = false; g.add(rocks);
    // Oberes Verteilband über den Silos
    const [sx, sz] = W(L.silos.lx + 40 * KS, L.silos.lz - 190 * KS), [ex, ez] = W(L.silos.lx + 40 * KS, L.silos.lz + 130 * KS), tp = Q.h + 150 * KS;
    g.add(strut(new THREE.Vector3(sx, tp, sz), new THREE.Vector3(ex, tp, ez), 7 * KS, steel));
    // Halden, Muldenkipper auf den Bänken, Flutlicht am Rand
    for (const [lx, lz, r0] of [[-2650, 1250, 90], [-2450, 1430, 70], [-2900, 1480, 60]]) { const r = r0 * QS * 1.4, pile = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.8, 9), lam(0x77746e)); put(pile, lx * QS, lz * QS, r * 0.4); }
    const trucks = [];
    // Maßstab: Muldenkipper und Pick-ups direkt neben dem Bagger wirken winzig
    { const e = L.exc, c2 = Math.cos(th + e.ry), s2 = Math.sin(th + e.ry);
      for (const [ex0, ez0, ry, k] of [[95, 40, 0.4, 1], [130, -10, 1.9, 1], [-110, 60, 2.6, 1], [70, 120, 0.2, 0.35], [-60, 150, 1.2, 0.35]]) { const ex = ex0 * ES, ez = ez0 * ES;
        const tr = k < 1 ? box(2.2, 2, 5, lam(0xd8d0b0), 0, 1.4, 0) : buildHaulTruck(); const wx = e.x + ex * c2 + ez * s2, wz = e.z - ex * s2 + ez * c2;
        tr.position.set(wx, gf(wx, wz), wz); tr.rotation.y = th + ry; g.add(tr);
      } }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.4, e = 0.34 + (i % 3) * 0.17; trucks.push(put(buildHaulTruck(), Math.cos(a) * e * 1.3 * Q.r, Math.sin(a) * e * 0.8 * Q.r, 0, -a)); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; put(flood(70), Math.cos(a) * 1.06 * 1.3 * Q.r, Math.sin(a) * 1.06 * 0.8 * Q.r, 0); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; put(flood(30), Math.cos(a) * 0.3 * 1.3 * Q.r, Math.sin(a) * 0.3 * 0.8 * Q.r, 0); }
    for (let i = 0; i < 6; i++) put(box(14, 8, 6, lam(i % 2 ? 0x3d6a8a : 0x9a4a3a), 0, 0, 0), L.crusher.lx - 200 * QS + i * 16, L.crusher.lz + 260 * QS, 4);
    // Werkstatthalle und Verwaltungsbau mit Fenstern
    const hall = new THREE.Group(); hall.add(box(160, 40, 70, lam(0x6a6e72), 0, 20, 0)); hall.add(box(166, 3, 76, lam(0xcfd8e0), 0, 41.5, 0)); for (let i = 0; i < 12; i++) hall.add(box(6, 4, 0.4, bas(0xffc878, { fog: false }), -66 + i * 12, 30, 35.3)); put(hall, L.crusher.lx + 320 * QS, L.crusher.lz + 120 * QS, -1, 0.1); hall.scale.setScalar(1.6);
    const glow = glowSprite(0xffd890, 2600); put(glow, L.crusher.lx, L.crusher.lz, 300);
    const pitGlow = glowSprite(0xffe0a0, 3600); put(pitGlow, L.exc.lx, L.exc.lz, 200);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(6, 6, 5), bas(0xff2a1a, { fog: false })); put(beacon, L.silos.lx, L.silos.lz, 160 * KS);
    const bg = glowSprite(0xff3322, 120); bg.position.copy(beacon.position); g.add(bg);
    const m4 = new THREE.Object3D();
    g.userData.tick = function (t) {
      exc.userData.wheel.rotation.x += 0.006; spr.userData.wheel.rotation.x += 0.009;
      const tip = (t % 1.6) < 0.3; for (const o of exc.userData.tip.concat(spr.userData.tip)) o.visible = tip;
      for (let i = 0; i < NR; i++) {
        const f = ((i / NR) + t * 0.006) % 1, sd = f * total; let sg = segs[0];
        for (const q of segs) if (sd >= q.s0) sg = q;
        m4.position.copy(sg.A).addScaledVector(sg.dir, Math.min(sg.len, sd - sg.s0)); m4.position.y += 22; m4.updateMatrix(); rocks.setMatrixAt(i, m4.matrix);
      }
      rocks.instanceMatrix.needsUpdate = true;
      beacon.visible = bg.visible = (t % 1.7) < 0.35;
    };
    return g;
  }
  /* ---------- Leuchtturm ---------- */
  function buildLighthouse() {
    const g = new THREE.Group(), white = lam(0xe8ecef), red = lam(0x9a2a24), dark = lam(0x23272b), stone = lam(0x6e6a64);
    g.add(mesh(new THREE.CylinderGeometry(11, 13, 6, 12), stone, 0, 3, 0));
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(7.6 - i * 0.55, 8.2 - i * 0.55, 7, 12), i % 2 ? red : white, 0, 9.5 + i * 7, 0));
    g.add(mesh(new THREE.CylinderGeometry(6.4, 6.4, 1.2, 12), dark, 0, 51.6, 0));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.add(box(0.25, 1.6, 0.25, dark, Math.cos(a) * 6, 53, Math.sin(a) * 6)); }
    g.add(mesh(new THREE.CylinderGeometry(4, 4, 5, 10), bas(0xfff2c8, { fog: false }), 0, 55, 0));
    g.add(mesh(new THREE.ConeGeometry(5, 4, 10), red, 0, 59.5, 0));
    for (let r = 0; r < 4; r++) g.add(box(1.4, 2, 0.3, bas(0xffc878, { fog: false }), 0, 14 + r * 9, 7.6 - r * 0.6));
    const keeper = new THREE.Group(); keeper.add(box(14, 7, 10, white, 0, 3.5, 0)); keeper.add(mesh(new THREE.ConeGeometry(10, 5, 4), red, 0, 9.5, 0, 0, Math.PI / 4, 0)); keeper.add(box(2, 2, 0.3, bas(0xffc878, { fog: false }), 3, 4, 5.1));
    keeper.position.set(16, 0, 6); g.add(keeper);
    // drehender Lichtkegel
    const rot = new THREE.Group(); rot.position.y = 55; g.add(rot);
    const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (const sd of [-1, 1]) { const cg = new THREE.ConeGeometry(34, 900, 12, 1, true); cg.translate(0, -450, 0); cg.rotateZ(sd * Math.PI / 2); const b = new THREE.Mesh(cg, beamM); rot.add(b); }
    const gl = glowSprite(0xfff0c0, 120); gl.position.y = 55; g.add(gl);
    g.userData.tick = function (t) { rot.rotation.y = t * 0.6; gl.material.opacity = 0.7 + 0.3 * Math.abs(Math.cos(t * 0.6)); };
    return g;
  }

  /* ---------- Stillgelegte Gleise ---------- */
  function buildBoxcar() {
    const g = new THREE.Group();
    const rust = lam(0x6a4634), dark = lam(0x2a2321), snow = lam(0xe6edf3);
    g.add(box(3.2, 3.4, 11, rust, 0, 2.6, 0)); g.add(box(3.4, 0.5, 11.4, dark, 0, 4.5, 0)); g.add(box(3.0, 0.3, 10.4, snow, 0, 4.9, 0));
    g.add(box(0.3, 2.4, 3.2, dark, 1.65, 2.6, 0)); g.add(box(3.2, 0.5, 11, dark, 0, 0.8, 0));
    for (const z of [-3.6, 3.6]) for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 8).rotateZ(Math.PI / 2), dark, sx * 1.1, 0.55, z));
    return g;
  }
  function buildTrack(tiles, extra) {
    const G = new THREE.Group();
    const railMat = lam(0x6c4c38), sleeperMat = lam(0x4a3a2e), ballastMat = lam(0x5d5a55), snowMat = lam(0xe8eef4);
    const rails = [], sleepers = [], ballast = [], snows = [], d = new THREE.Object3D();
    const rnd = (i, k) => hash2(i, k, 401);
    const gapIdx = new Set();
    // Zusammenbruch der Brücke: mittlere Kacheln der ersten Brücke fehlen
    let bi = tiles.findIndex((t) => t.bridge);
    if (bi >= 0) { let be = bi; while (be < tiles.length && tiles[be].bridge) be++; const mid = (bi + be) >> 1; for (let k = mid - 3; k <= mid + 3; k++) gapIdx.add(k); }
    let runGap = 0;
    tiles.forEach((t, i) => {
      if (t.skip) return;
      if (runGap > 0) { runGap--; return; }
      if (!t.bridge && rnd(i, 1) < 0.012) { runGap = 4 + Math.floor(rnd(i, 2) * 8); return; }   // längere fehlende Abschnitte
      if (gapIdx.has(i)) return;
      const place = (arr, x, y, z, rx, ry, rz, sx, sy, sz) => { d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.set(sx || 1, sy || 1, sz || 1); d.updateMatrix(); arr.push(d.matrix.clone()); };
      const cy = Math.cos(t.yaw), sy = Math.sin(t.yaw);     // Vorwärts (−Z) und Seite (+X)
      const side = (o) => [t.x + cy * o, t.z - sy * o];
      const base = [t.x, t.y, t.z];
      const bent = rnd(i, 3) < 0.07, ruined = !!t.bridgeEdge;
      if (!t.bridge) place(ballast, base[0], base[1] - 0.15, base[2], t.pitch, t.yaw, 0);
      for (let k = -1; k <= 1; k++) {
        if (rnd(i, 10 + k) < 0.22) continue;                                   // fehlende Schwelle
        const ox = k * 8.6, p = [t.x + sy * ox, t.z + cy * ox];                 // entlang der Fahrtrichtung versetzt
        place(sleepers, p[0], t.y + 0.25 - Math.sin(t.pitch) * ox * 0.0, p[1], t.pitch, t.yaw + (rnd(i, 20 + k) - 0.5) * 0.18, 0);
        if (rnd(i, 30 + k) < 0.5) place(snows, p[0], t.y + 0.5, p[1], t.pitch, t.yaw, 0);
      }
      for (const so of [-1.8, 1.8]) {
        if (rnd(i, so > 0 ? 40 : 41) < 0.1) continue;                         // fehlende Schiene
        const sp = side(so);
        const tilt = bent ? (rnd(i, 50) - 0.5) * 0.5 : 0, twist = ruined ? 0.5 * so : 0;
        place(rails, sp[0], t.y + 0.55, sp[1], t.pitch + (ruined ? 0.25 : 0), t.yaw + tilt, twist);
        if (rnd(i, 60) < 0.45) place(snows, sp[0], t.y + 0.88, sp[1], t.pitch, t.yaw, 0, 0.5, 1, 1);
      }
    });
    // in Kacheln aufteilen: jede Kachel wird außer Sicht und in der Ferne ausgeblendet (vorher lief die ganze Strecke in jedem Bild mit)
    const TC = 2500; G.userData.cells = [];
    const mk = (geo, mat, arr) => {
      const bins = new Map();
      for (const m of arr) { const k = Math.floor(m.elements[12] / TC) + ',' + Math.floor(m.elements[14] / TC); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(m); }
      for (const [k, list] of bins) {
        const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere();
        const [ci, cj] = k.split(',').map(Number); im.userData.cx = (ci + 0.5) * TC; im.userData.cz = (cj + 0.5) * TC; G.add(im); G.userData.cells.push(im);
      }
    };
    mk(new THREE.BoxGeometry(0.34, 0.5, 26), railMat, rails);
    mk(new THREE.BoxGeometry(6.4, 0.38, 1.2), sleeperMat, sleepers);
    mk(new THREE.BoxGeometry(8.6, 0.4, 26.4), ballastMat, ballast);
    mk(new THREE.BoxGeometry(6.0, 0.14, 1.1), snowMat, snows);
    // Brückenpfeiler und Trägerreste
    const pierM = lam(0x6e6a64), beamM = lam(0x4e4640);
    tiles.forEach((t, i) => {
      if (!t.bridge || t.skip) return;
      if (i % 6 === 0 && extra && extra.groundAt) { const gy = extra.groundAt(t.x, t.z); const h = t.y - gy; if (h > 2) { const pier = mesh(new THREE.CylinderGeometry(2.6, 3.4, h, 7), pierM, t.x, gy + h / 2, t.z); G.add(pier); } }
      if (!gapIdx.has(i) && i % 2 === 0) G.add(box(1.0, 1.6, 52, beamM, t.x, t.y - 1.1, t.z, 0, t.yaw, 0).translateX(0));
    });
    // Brückengeländer / Fachwerkträger auf beiden Seiten
    const trussM = lam(0x3e3a36);
    tiles.forEach((t, i) => {
      if (!t.bridge || t.skip || gapIdx.has(i) || i % 2) return;
      const cy = Math.cos(t.yaw), sy = Math.sin(t.yaw), h = extra && extra.groundAt ? t.y - extra.groundAt(t.x, t.z) : 10;
      for (const so of [-3.6, 3.6]) {
        G.add(box(0.5, 2.6, 52, trussM, t.x + cy * so, t.y + 1.0, t.z - sy * so, 0, t.yaw, 0));
        if (h > 14 && i % 4 === 0) G.add(box(0.6, 6, 0.6, trussM, t.x + cy * so, t.y - 3.4, t.z - sy * so, 0, t.yaw, so > 0 ? 0.6 : -0.6));
      }
      G.add(box(8.6, 1.2, 52, lam(0x55504a), t.x, t.y - 0.7, t.z, t.pitch, t.yaw, 0));
    });
    // Tunnelportale: Betonstirn mit dunkler Öffnung
    if (extra && extra.portals) for (const p of extra.portals) {
      const pg = new THREE.Group(), conc = lam(0x7d7a74), dk = bas(0x040404);
      pg.add(box(30, 26, 4, conc, 0, 11, 0)); pg.add(box(34, 2, 6, conc, 0, 24, 0));
      pg.add(box(9.6, 8, 4.4, dk, 0, 4, 0.1)); pg.add(mesh(new THREE.CylinderGeometry(4.8, 4.8, 4.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), dk, 0, 8, 0.1));
      for (const sx of [-1, 1]) pg.add(box(8, 20, 30, conc, sx * 16, 6, 14, 0, 0, sx * 0.08));
      pg.position.set(p.x, p.y, p.z); pg.rotation.y = p.yaw; G.add(pg);
    }
    // Bahnhöfe: Bahnsteig, Wartehäuschen, eine Laterne
    if (extra && extra.stations) for (const st of extra.stations) {
      const sg = new THREE.Group(), conc = lam(0x8c8882), wood = lam(0x4a3a2e), roofM = lam(0xe6edf3);
      sg.add(box(6, 1.1, 120, conc, 7.5, 0.3, 0));
      const hut = new THREE.Group(); hut.add(box(9, 5, 16, wood, 0, 2.5, 0)); hut.add(box(11, 0.7, 19, roofM, 0, 5.4, 0)); hut.add(box(0.3, 1.6, 3, bas(0xffc878, { fog: false }), -4.6, 2.8, 0));
      hut.position.set(15, 0.6, -14); sg.add(hut);
      sg.add(box(0.4, 7, 0.4, lam(0x3a3f45), 9.5, 4, 22)); const lg = glowSprite(0xffd090, 30); lg.position.set(9.5, 7.8, 22); sg.add(lg);
      sg.add(box(6, 2, 0.3, lam(0x2a3a4a), 9.5, 4.2, -40)); sg.add(box(0.3, 4, 0.3, lam(0x3a3f45), 9.5, 2, -40));
      sg.position.set(st.x, st.y - 0.6, st.z); sg.rotation.y = st.yaw; G.add(sg);
    }
    // Waggons (entgleist) und Signale
    if (extra && extra.wagons) for (const w of extra.wagons) { const bc = buildBoxcar(); bc.position.set(w.x, w.y, w.z); bc.rotation.set(w.rx, w.ry, w.rz); G.add(bc); }
    if (extra && extra.signals) for (const sg of extra.signals) {
      const s = new THREE.Group(); s.add(box(0.5, 10, 0.5, lam(0x3a3f45), 0, 5, 0)); const arm = box(5, 0.5, 0.5, lam(0x7a4a32), 2, 9, 0, 0, 0, sg.rz); s.add(arm); s.add(box(1, 1.6, 0.6, lam(0x2a2e32), -0.8, 7.5, 0.3));
      s.position.set(sg.x, sg.y, sg.z); s.rotation.y = sg.ry; s.rotation.z = sg.tilt; G.add(s);
    }
    return G;
  }

  /* ---------- Ziele ---------- */
  function buildTarget() {
    const g = new THREE.Group();
    g.add(box(14, 6, 14, lam(0x3c4248), 0, 3, 0));
    g.add(box(15, 1, 15, lam(0xdfe6ec), 0, 6.4, 0));
    g.add(box(1.2, 24, 1.2, lam(0x20252a), 4, 18, 4));
    g.add(box(8, 0.6, 0.6, lam(0x20252a), 4, 28, 4));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.6, 6, 5), bas(0xff2a1a, { fog: false })); lamp.position.set(4, 30, 4); g.add(lamp);
    const gl = glowSprite(0xff3322, 110); gl.position.copy(lamp.position); g.add(gl);
    g.userData.lamp = lamp; g.userData.glow = gl;
    return g;
  }

  /* ---------- Schiffe ---------- */
  function hullGeo(L, W, H, bowFrac) {
    const sh = new THREE.Shape();
    sh.moveTo(-W / 2, L / 2); sh.lineTo(W / 2, L / 2); sh.lineTo(W / 2, -L * (0.5 - bowFrac)); sh.lineTo(0, -L / 2); sh.lineTo(-W / 2, -L * (0.5 - bowFrac)); sh.lineTo(-W / 2, L / 2);
    const g = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
  }
  function turret(mat, dark, barrels, len, r) {
    const t = new THREE.Group();
    t.add(box(r * 1.9, r * 0.8, r * 2.2, mat, 0, r * 0.4, 0));
    for (let i = 0; i < barrels; i++) t.add(cylZ(0.45 * r / 3, 0.45 * r / 3, len, 5, dark, (i - (barrels - 1) / 2) * r * 0.55, r * 0.5, -len / 2 - r * 0.8));
    return t;
  }
  function buildBattleship() {
    const g = new THREE.Group();
    const gray = lam(0x59636b), dark = lam(0x262b30), light = lam(0x7a848c), red = lam(0x6a3030);
    g.add(mesh(hullGeo(230, 30, 16, 0.22), gray, 0, 0, 0)); g.add(mesh(hullGeo(232, 31, 3, 0.22), red, 0, -1, 0));
    g.add(box(24, 2, 150, light, 0, 16.5, 5));
    g.add(box(15, 12, 20, gray, 0, 24, 10)); g.add(box(11, 10, 14, light, 0, 34, 10)); g.add(box(7, 8, 9, gray, 0, 43, 10)); g.add(box(1.2, 22, 1.2, dark, 0, 58, 10));
    g.add(box(0.8, 0.8, 9, dark, 0, 62, 10)); g.add(cylZ(0.1, 0.1, 6, 4, dark, 0, 50, 6));
    for (const z of [32, 46]) { g.add(mesh(new THREE.CylinderGeometry(4.5, 5.5, 18, 7), dark, 0, 26, z)); g.add(mesh(new THREE.CylinderGeometry(4.8, 4.8, 1.4, 7), gray, 0, 35.5, z)); }
    for (const [z, f] of [[-62, 1], [-88, 1], [88, -1]]) { const t = turret(gray, dark, 3, 22, 7); t.position.set(0, 17, z); if (f < 0) t.rotation.y = Math.PI; g.add(t); }
    for (const sx of [-1, 1]) for (const z of [-20, 18, 50]) { const t = turret(light, dark, 2, 9, 3.4); t.position.set(sx * 12, 17, z); t.rotation.y = sx * 1.5; g.add(t); }
    g.add(box(2, 2, 2, bas(0xffc878, { fog: false }), 0, 44.5, 6.2));
    return g;
  }
  function buildDestroyer() {
    const g = new THREE.Group();
    const gray = lam(0x66707a), dark = lam(0x262b30), light = lam(0x838d95);
    g.add(mesh(hullGeo(120, 14, 9, 0.28), gray, 0, 0, 0));
    g.add(box(10, 8, 24, light, 0, 12, 8)); g.add(box(7, 6, 9, gray, 0, 19, 5)); g.add(box(0.8, 14, 0.8, dark, 0, 29, 5));
    g.add(mesh(new THREE.CylinderGeometry(2.4, 3, 10, 6), dark, 0, 17, 22));
    const t = turret(gray, dark, 1, 12, 4.4); t.position.set(0, 9, -36); g.add(t);
    const t2 = turret(gray, dark, 1, 12, 4.4); t2.position.set(0, 9, 40); t2.rotation.y = Math.PI; g.add(t2);
    g.add(box(8, 3, 14, dark, 0, 10.5, -14));
    return g;
  }

  /* ---------- Meeresverkehr: Fischerboote, Tanker, Containerschiffe ---------- */
  function buildFishingBoat() {
    const g = new THREE.Group();
    const hull = lam(0x3c5a6e), white = lam(0xd8dde0), dark = lam(0x23272b), orange = lam(0xc4622a);
    g.add(mesh(hullGeo(24, 7, 3.4, 0.3), hull, 0, 0, 0)); g.add(box(7.4, 0.4, 20, orange, 0, 3.5, 0.5));
    g.add(box(4.6, 3.6, 5.5, white, 0, 5.4, 5)); g.add(box(4.8, 0.5, 5.7, dark, 0, 7.3, 5));
    g.add(box(0.3, 9, 0.3, dark, 0, 8, -3)); g.add(strutBoom(0, 11, -3, 0, 4, 9));
    g.add(box(0.2, 0.2, 7, dark, 2.6, 5, -6, 0, 0.4, 0));
    const l = glowSprite(0xffcf88, 20); l.position.set(0, 9, 5); g.add(l);
    g.userData.lamp = l;
    return g;
  }
  function strutBoom(x0, y0, z0, x1, y1, z1) { return strut(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1), 0.25, lam(0x23272b)); }
  function buildTanker() {
    const g = new THREE.Group();
    const hull = lam(0x2a2f35), red = lam(0x7a2c26), deck = lam(0x5a6168), white = lam(0xd6dadc), dark = lam(0x1c2024);
    g.add(mesh(hullGeo(300, 44, 22, 0.16), hull, 0, 0, 0)); g.add(mesh(hullGeo(302, 45, 6, 0.16), red, 0, -1, 0));
    g.add(box(40, 1.2, 230, deck, 0, 22.6, -10));
    for (let i = 0; i < 9; i++) g.add(mesh(new THREE.CylinderGeometry(3.4, 3.4, 4, 7), dark, (i % 2 ? 9 : -9), 24, -100 + i * 22));
    g.add(box(1.4, 1.4, 215, dark, 0, 25.5, -10));
    g.add(box(30, 20, 24, white, 0, 33, 128)); g.add(box(26, 8, 20, dark, 0, 47, 128)); g.add(box(30, 2, 24, white, 0, 52, 128));
    g.add(mesh(new THREE.CylinderGeometry(4, 5, 14, 7), red, 0, 60, 136));
    const l = glowSprite(0xffcf88, 60); l.position.set(0, 48, 118); g.add(l);
    return g;
  }
  function buildContainerShip(mimic) {
    const g = new THREE.Group();
    const hull = lam(0x2c3238), red = lam(0x3a2a2a), white = lam(0xd6dadc), dark = lam(0x1c2024);
    g.add(mesh(hullGeo(310, 42, 20, 0.17), hull, 0, 0, 0)); g.add(mesh(hullGeo(312, 43, 6, 0.17), red, 0, -1, 0));
    g.add(box(40, 1, 250, dark, 0, 20.5, -8));
    const cols = [0xb64a3a, 0x3a6a9a, 0xd0a23a, 0x4f8a5a, 0xc8c2b4, 0x8a4a2a, 0x5a5f8c, 0xa84e6e];
    const layers = 3, nx = 6, nz = 18, total = nx * nz * (mimic ? layers - 1 : layers);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(6.2, 5.2, 12.4), new THREE.MeshLambertMaterial({ flatShading: true }), total);
    const d = new THREE.Object3D(), col = new THREE.Color(); let n = 0;
    const lids = new THREE.Group(); g.add(lids);
    const lidMat = lam(0x9a4a3a);
    for (let L = 0; L < layers; L++) for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const x = (a - (nx - 1) / 2) * 6.6, z = -112 + b * 12.8 + (L % 2) * 0.0, y = 23.3 + L * 5.4;
      if (mimic && L === layers - 1) { const lid = box(6.2, 5.2, 12.4, lam(cols[(a * 3 + b * 5 + L) % cols.length]), x, y, z); lid.userData.bx = x; lids.add(lid); continue; }
      d.position.set(x, y, z); d.updateMatrix(); im.setMatrixAt(n, d.matrix); col.setHex(cols[(a * 3 + b * 5 + L * 2) % cols.length]); im.setColorAt(n, col); n++;
    }
    im.count = n; im.instanceColor.needsUpdate = true; im.frustumCulled = false; g.add(im);
    g.add(box(30, 22, 22, white, 0, 31, 135)); g.add(box(26, 8, 18, dark, 0, 46, 135)); g.add(box(1, 14, 1, dark, 0, 56, 135));
    const l = glowSprite(0xffcf88, 60); l.position.set(0, 47, 124); g.add(l);
    let maw = null, mg = null;
    if (mimic) {
      maw = new THREE.Group(); maw.visible = false;
      maw.add(box(38, 1, 230, bas(0x080204), 0, 26.5, -8));
      const tooth = lam(0xe8e2cc);
      for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 4), tooth); t.position.set(s * 17, 31, -112 + i * 9); t.rotation.z = -s * 0.25; maw.add(t); }
      mg = glowSprite(0xff2010, 320); mg.position.set(0, 40, -8); maw.add(mg); g.add(maw);
      const red2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), bas(0xff3a2a, { fog: false })); red2.position.set(0, 22, -138); g.add(red2); g.userData.redLamp = red2;
      g.userData.setOpen = (a) => {
        maw.visible = a > 0.02; maw.scale.y = 0.3 + a * 0.7;
        lids.children.forEach((lid, i) => { lid.position.x = lid.userData.bx + Math.sign(lid.userData.bx || 1) * a * 14; lid.position.y = 33.9 + a * 5 * (1 + (i % 3) * 0.3); lid.rotation.z = a * 0.7 * Math.sign(lid.userData.bx || 1); });
      };
      g.userData.mimic = true;
    }
    g.userData.tick = function (t) { if (g.userData.redLamp) g.userData.redLamp.visible = Math.sin(t * 31) * Math.sin(t * 5.3) > 0.3 || Math.sin(t * 2.3) > 0.96; };
    return g;
  }

  /* ---------- Megastruktur: 4 Plattformen mit Ketten, Offshore-Piste, Flotte ---------- */
  const MEGA_OFF = 330, MEGA_HALF = 128;
  function megaPlatform() {
    const g = new THREE.Group();
    const steel = lam(0x4a525a), dark = lam(0x23282d), white = lam(0x9aa3aa), rust = lam(0x6a463a), win = bas(0xffc878, { fog: false }), yellow = lam(0xb99a38);
    g.add(box(2 * MEGA_HALF, 10, 2 * MEGA_HALF, steel, 0, 80, 0)); g.add(box(2 * MEGA_HALF - 20, 6, 2 * MEGA_HALF - 20, dark, 0, 87, 0));
    g.add(box(2 * MEGA_HALF + 2, 2, 2 * MEGA_HALF + 2, yellow, 0, 74.5, 0));
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(9, 11, 86, 8), steel, sx * 100, 36, sz * 100)); g.add(mesh(new THREE.CylinderGeometry(13, 13, 8, 8), dark, sx * 100, -2, sz * 100)); }
    for (const y of [22, 50]) for (const s of [-1, 1]) { g.add(box(2 * MEGA_HALF - 20, 3, 3, steel, 0, y, s * 100)); g.add(box(3, 3, 2 * MEGA_HALF - 20, steel, s * 100, y, 0)); }
    g.add(box(60, 36, 50, white, -50, 108, -50)); g.add(box(40, 22, 36, steel, 60, 101, 50));
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) g.add(box(4, 3, 0.6, win, -76 + i * 6.5, 98 + r * 7, -75.5));
    for (const [x, z] of [[-90, 90], [90, -90]]) { g.add(mesh(new THREE.CylinderGeometry(7, 7, 40, 8), rust, x, 110, z)); g.add(box(1.4, 50, 1.4, dark, x, 150, z)); }
    for (let i = 0; i < 4; i++) g.add(box(30, 14, 22, i % 2 ? rust : steel, -80 + i * 40, 97, 98));
    return g;
  }
  function chainsFor(grp, ox, oz, count, linkMat) {
    const links = [], d = new THREE.Object3D();
    for (let c = 0; c < count; c++) {
      const side = c % 4, k = (c / 4) | 0, off = -90 + (k + 0.5) * (180 / Math.ceil(count / 4));
      let sx = 0, sz = 0, nx = 0, nz = 0;
      if (side === 0) { sx = MEGA_HALF; sz = off; nx = 1; } else if (side === 1) { sx = -MEGA_HALF; sz = off; nx = -1; } else if (side === 2) { sx = off; sz = MEGA_HALF; nz = 1; } else { sx = off; sz = -MEGA_HALF; nz = -1; }
      const out = 150 + (c % 3) * 40, sag = 40;
      const pts = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push(new THREE.Vector3(ox + sx + nx * out * u, 76 - 86 * u - sag * 4 * u * (1 - u) * 0.0 + (-Math.sin(u * Math.PI) * 18), oz + sz + nz * out * u)); }
      for (let i = 0; i < 30; i++) {
        const a = pts[i], b = pts[i + 1], m = a.clone().add(b).multiplyScalar(0.5);
        d.position.copy(m); d.lookAt(b); d.rotateZ((i % 2) * Math.PI / 2); d.updateMatrix(); links.push(d.matrix.clone());
      }
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 4.6, 9), linkMat, links.length);
    links.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; grp.add(im);
  }
  function buildMegastructure(center, strip) {
    const g = new THREE.Group();
    g.position.set(center.x, 0, center.z);
    const dark = lam(0x20252a), steel = lam(0x4a525a);
    const lights = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = megaPlatform(); p.position.set(sx * MEGA_OFF, 0, sz * MEGA_OFF); p.rotation.y = (sx * sz > 0 ? 0 : Math.PI / 2); g.add(p);
      chainsFor(g, sx * MEGA_OFF, sz * MEGA_OFF, 16, dark);
      const rl = new THREE.Mesh(new THREE.SphereGeometry(5, 6, 5), bas(0xff2a1a, { fog: false })); rl.position.set(sx * MEGA_OFF + 90 * sx, 160, sz * MEGA_OFF + 90 * -sz); g.add(rl);
      const rg = glowSprite(0xff3322, 420); rg.position.copy(rl.position); g.add(rg); lights.push([rl, rg, (sx + 1) * 0.35 + (sz + 1) * 0.2]);
    }
    // vier getrennt stehende Plattformen: nur Ketten ins Wasser, keine Brücken
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wg = glowSprite(0xffb870, 520); wg.position.set(sx * MEGA_OFF, 110, sz * MEGA_OFF); g.add(wg); }
    // Offshore-Piste
    if (strip) {
      const inner = new THREE.Group(); inner.position.set(strip.x - center.x, 0, strip.z - center.z); inner.rotation.y = strip.ang; g.add(inner);
      const deckY = strip.h;
      inner.add(box(strip.len + 20, 5, strip.wid + 36, steel, 0, deckY - 3, 0));
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(strip.len, strip.wid), new THREE.MeshLambertMaterial({ map: runwayTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      rw.rotation.x = -Math.PI / 2; rw.position.y = deckY - 0.4; inner.add(rw);
      for (let x = -strip.len / 2; x <= strip.len / 2; x += 110) for (const s of [-1, 1]) {
        inner.add(mesh(new THREE.CylinderGeometry(5, 6.5, deckY + 20, 7), steel, x, deckY / 2 - 10, s * (strip.wid / 2 + 8)));
      }
      for (let x = -strip.len / 2; x <= strip.len / 2; x += 220) { inner.add(box(3, 3, strip.wid + 30, steel, x, deckY - 18, 0)); }
      const lt = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), bas(0xffe0aa, { fog: false }), 64); const dm = new THREE.Object3D(); let n = 0;
      for (let i = 0; i <= 31; i++) for (const s of [-1, 1]) { dm.position.set(-strip.len / 2 + i * (strip.len / 31), deckY + 0.6, s * (strip.wid / 2 + 2)); dm.updateMatrix(); lt.setMatrixAt(n++, dm.matrix); }
      lt.frustumCulled = false; inner.add(lt);
      // Kontrollturm und Hangars
      const tw = new THREE.Group(); tw.add(box(18, 50, 18, steel, 0, 25, 0)); tw.add(box(32, 12, 32, dark, 0, 56, 0));
      for (const [wx, wz, ry] of [[0, 16.2, 0], [0, -16.2, 0], [16.2, 0, 1.57], [-16.2, 0, 1.57]]) tw.add(box(24, 6, 0.6, bas(0xffc878, { fog: false }), wx, 56, wz, 0, ry, 0));
      tw.add(box(36, 2, 36, white0(), 0, 63, 0)); tw.position.set(-strip.len * 0.18, deckY, strip.wid / 2 + 60); inner.add(tw);
      inner.add(box(40, 22, 70, steel, strip.len * 0.12, deckY + 10, strip.wid / 2 + 60)); inner.add(box(40, 22, 70, steel, strip.len * 0.2, deckY + 10, strip.wid / 2 + 60));
      inner.add(box(40, 3, strip.wid + 90, steel, 0, deckY - 2, 0).clone());
      const sg = glowSprite(0xffb870, 500); sg.position.set(0, deckY + 40, 0); inner.add(sg);
    }
    // Flotte
    const ships = [];
    const fleet = [['b', -1000, 650, 0.7], ['b', 900, -1100, 2.2], ['b', -250, 1300, 4.0], ['d', -1350, -650, 1.2], ['d', 650, 1050, 3.0], ['d', 1250, 700, 5.1], ['d', -700, -1250, 0.1], ['d', 150, -950, 2.6]];
    for (const f of fleet) {
      const s = f[0] === 'b' ? buildBattleship() : buildDestroyer(); s.position.set(f[1], 6, f[2]); s.rotation.y = f[3]; g.add(s);
      const wk = box(f[0] === 'b' ? 18 : 10, 0.4, f[0] === 'b' ? 520 : 280, lam(0xdfe9f0), 0, 7.4, 0); wk.material.transparent = true; wk.material.opacity = 0.35;
      ships.push({ mesh: s, x: center.x + f[1], z: center.z + f[2], big: f[0] === 'b' });
    }
    g.userData.ships = ships;
    g.userData.tick = function (t) {
      for (const L of lights) { const on = ((t + L[2] * 2) % 2.4) < 0.5; L[0].visible = on; L[1].visible = on; }
    };
    return g;
  }
  function white0() { return lam(0xcfd5d9); }

  /* ---------- Engel (biblisch: Räder voller Augen, sechs Flügel) ---------- */
  function buildCreature() {
    // Der Engel im Spiel: reines Licht, durchscheinend, schemenhaft – additiv, ohne Nebel, flackert (shimmer)
    const g = new THREE.Group(), mats = [];
    const ghost = (c, o, side) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: side || THREE.FrontSide }); mats.push({ m, base: o }); return m; };
    const pale = ghost(0xfff8ec, 0.32), gold = ghost(0xffe9a8, 0.9), ringM = ghost(0xfff0cc, 0.35);
    const eyeM = ghost(0xffffff, 1), irisM = ghost(0xffc870, 0.9);
    const eyes = [];
    // Körper: hohe, gesichtslose Gestalt aus Licht
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), pale); core.scale.set(3.4, 11, 3.4); g.add(core);
    const core2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), ghost(0xffffff, 0.09)); core2.scale.set(6, 15, 6); g.add(core2);   // weicher Schleier
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), pale); head.scale.set(3, 3.6, 3); head.position.set(0, 13, 0); g.add(head);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.35, 4, 24), gold); halo.position.set(0, 18, 0); halo.rotation.x = Math.PI / 2 - 0.25; g.add(halo);
    // Räder (Ophanim) mit Augen
    const rings = [];
    [[16, 0], [23, 1], [31, 2]].forEach(([r, i]) => {
      const holder = new THREE.Group(); holder.rotation.x = i * 0.9; holder.rotation.y = i * 0.6;
      const spin = new THREE.Group(); holder.add(spin);
      spin.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.7, 5, 28), ringM));
      const n = 8 + i * 4;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, e = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.8), eyeM);
        e.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); e.rotation.z = a; spin.add(e); eyes.push(e);
        const ir = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.9), irisM); ir.position.copy(e.position); spin.add(ir);
      }
      g.add(holder); rings.push(spin);
    });
    // sechs Flügel in drei Paaren, je zwei leicht versetzte Schichten (wirkt verschwommen, wie ein Nachbild)
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 34, 6, -4, 30, -6, 6, 0, 0, 0, 30, -6, 6, 20, -14, 9, 0, 0, 0, 34, 6, -4, 24, 12, -8], 3)); fg.computeVertexNormals();
    const wm = ghost(0xf2f4ff, 0.3, THREE.DoubleSide), wm2 = ghost(0xfff4dc, 0.14, THREE.DoubleSide);
    const wings = [];
    for (const [y, sc, rz] of [[10, 1.35, 0.5], [3, 1.6, 0.05], [-6, 1.2, -0.5]]) for (const sx of [-1, 1]) {
      const w = new THREE.Group(); const m = new THREE.Mesh(fg, wm); m.scale.set(sx * sc, sc, sc); w.add(m);
      const m2 = new THREE.Mesh(fg, wm2); m2.scale.set(sx * sc * 1.12, sc * 1.12, sc * 1.12); m2.rotation.z = -0.08 * sx; w.add(m2);
      w.position.set(0, y, 0); w.rotation.z = rz * sx; g.add(w); wings.push({ w, sx, rz });
      for (let k = 0; k < 3; k++) { const e = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 0.6), eyeM); e.position.set(sx * (14 + k * 7) * sc, 1 - k, 0); w.add(e); eyes.push(e); }
    }
    const halo2 = glowSprite(0xfff4d8, 110); halo2.position.set(0, 18, 0); g.add(halo2);
    const aura = glowSprite(0xf0f4ff, 260); g.add(aura); mats.push({ m: aura.material, base: 0.45 });
    let drop = 0;
    const shimmer = (t, dt) => {   // atmet, zittert, setzt kurz aus – nie ganz greifbar
      if (drop > 0) drop -= dt || 0.016; else if (Math.random() < 0.012) drop = 0.06 + Math.random() * 0.18;
      const k = (0.62 + 0.25 * Math.sin(t * 1.3) + 0.13 * Math.sin(t * 4.7 + 1)) * (drop > 0 ? 0.25 : 1);
      for (const o of mats) o.m.opacity = o.base * k;
    };
    g.userData = { segs: [], rings, wings, wl: new THREE.Group(), wr: new THREE.Group(), eyes: eyes.concat([halo2]), shimmer, glows: [halo2, aura] };
    return g;
  }

  /* ---------- Raffinerie: die letzte Bastion (lokal: +x zum Meer, zur Plattform) ---------- */
  const REF_TANKS = [], REF_COLS = [[-10, -30, 5.5, 64], [14, -30, 4.2, 48], [-10, 26, 4.6, 52]], REF_FLARE = [210, -150], REF_BOX = [[150, 165, 36, 22, 14], [120, -190, 50, 30, 12], [40, 0, 70, 30, 16]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) REF_TANKS.push([-260 + i * 62, -130 + j * 62, 23, 19]);
  function refineryHit(lx, y, lz) {
    if (y < -5) return false;
    for (const t of REF_TANKS) if (Math.hypot(lx - t[0], lz - t[1]) < t[2] + 1 && y < t[3] + 1) return true;
    for (const c of REF_COLS) if (Math.hypot(lx - c[0], lz - c[1]) < c[2] + 2 && y < c[3] + 2) return true;
    if (Math.hypot(lx - REF_FLARE[0], lz - REF_FLARE[1]) < 4 && y < 92) return true;
    for (const b of REF_BOX) if (Math.abs(lx - b[0]) < b[2] / 2 && Math.abs(lz - b[1]) < b[3] / 2 && y < b[4]) return true;
    return false;
  }
  function buildRefinery() {
    const g = new THREE.Group(), M = {
      tank: lam(0xbfc3c4), tank2: lam(0x9aa0a4), snow: lam(0xf2f5f8), steel: lam(0x6d6f72), dark: lam(0x2a2b2e), rust: lam(0x7a4a32), wall: lam(0x5a5a58),
      pipe: lam(0x8a7a5a), yel: lam(0xc8a43a), win: new THREE.MeshBasicMaterial({ color: 0xffc87a })
    };
    const B = (w, h, d, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; g.add(o); return o; };
    const Cy = (r, h, m, x, y, z, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 14), m); o.position.set(x, y, z); g.add(o); return o; };
    // Betonplatte
    B(700, 1, 500, lam(0xd6dade), 0, 0, 0); for (const [x, z, w, d] of [[40, 0, 120, 70], [150, 165, 50, 34], [120, -190, 64, 44]]) B(w, 0.4, d, lam(0x77797d), x, 0.6, z);
    // Tanklager mit Auffangwall
    for (const t of REF_TANKS) {
      Cy(t[2], t[3], t[0] < -200 ? M.tank2 : M.tank, t[0], t[3] / 2, t[1], 18);
      Cy(t[2] + 0.3, 1.4, M.snow, t[0], t[3] + 0.5, t[1], 18);
      const st = B(1.2, t[3], 1.2, M.dark, t[0] + t[2] * 0.7, t[3] / 2, t[1] + t[2] * 0.7, 0.785);
      st.rotation.z = 0.25;
    }
    for (const [x, z, w, d] of [[-198, -192, 190, 3], [-198, 64, 190, 3], [-296, -64, 3, 256], [-100, -64, 3, 256]]) B(w, 3, d, M.wall, x, 1.5, z);
    // Kolonnen mit Bühnen und Lichtern
    const lights = [];
    for (const c of REF_COLS) {
      Cy(c[2], c[3], M.steel, c[0], c[3] / 2, c[1], 12);
      Cy(c[2] * 0.5, 6, M.steel, c[0], c[3] + 3, c[1], 8);
      for (let y = 10; y < c[3]; y += 12) { Cy(c[2] + 1.6, 0.5, M.yel, c[0], y, c[1], 12); lights.push([c[0] + c[2] + 1.8, y + 1.2, c[1]]); }
    }
    B(26, 22, 18, M.rust, 40, 11, -32); B(26.5, 1, 18.5, M.snow, 40, 22.4, -32);              // Ofen
    B(70, 16, 30, M.wall, 40, 8, 0).position.z = 0;                                           // Prozesshalle
    for (let k = 0; k < 6; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 0.3), M.win); w.position.set(10 + k * 12, 10, 15.1); g.add(w); }
    // Rohrbrücke vom Tanklager zum Prozessbereich und weiter zum Meer
    for (let x = -90; x <= 330; x += 30) { B(0.8, 9, 0.8, M.steel, x, 4.5, 60); B(0.8, 9, 0.8, M.steel, x, 4.5, 68); B(1, 0.6, 9, M.steel, x, 9, 64); }
    for (const [dz, r, m] of [[61, 1.1, M.pipe], [64, 0.8, M.yel], [67, 1.3, M.steel]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 420, 8), m); p.rotation.z = Math.PI / 2; p.position.set(120, 10, dz); g.add(p); }
    for (let x = 340; x < 1500; x += 40) { B(0.8, 5, 0.8, M.steel, x, 2.5, 64); }
    { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1160, 8), M.steel); p.rotation.z = Math.PI / 2; p.position.set(920, 5.5, 64); g.add(p); }
    // Fackel: brennt immer. Wenn sie ausgeht, geht alles aus.
    Cy(1.6, 90, M.steel, REF_FLARE[0], 45, REF_FLARE[1], 8);
    for (const k of [-1, 1]) { const s = B(0.25, 92, 0.25, M.dark, REF_FLARE[0] + k * 14, 44, REF_FLARE[1]); s.rotation.z = -k * 0.15; }
    const flame = glowSprite(0xff8a2a, 70); flame.position.set(REF_FLARE[0], 98, REF_FLARE[1]); g.add(flame);
    const core = glowSprite(0xffe0a0, 22); core.position.set(REF_FLARE[0], 94, REF_FLARE[1]); g.add(core);
    const halo = glowSprite(0xff7a2a, 900); halo.position.set(REF_FLARE[0], 110, REF_FLARE[1]); halo.material.opacity = 0.35; g.add(halo);
    // Gebäude: Leitstand, Werkstatt
    for (const b of REF_BOX.slice(0, 2)) { B(b[2], b[4], b[3], M.wall, b[0], b[4] / 2, b[1]); B(b[2] + 0.6, 1, b[3] + 0.6, M.snow, b[0], b[4] + 0.5, b[1]); for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(3, 1.8, 0.3), M.win); w.position.set(b[0] - b[2] / 2 + 5 + k * (b[2] - 10) / 3, b[4] * 0.6, b[1] + b[3] / 2 + 0.1); g.add(w); } }
    // Natriumdampf-Masten
    for (const [x, z] of [[-320, -220], [-320, 220], [0, -220], [0, 220], [320, -220], [320, 220], [-100, 100], [160, 80]]) { B(0.7, 24, 0.7, M.steel, x, 12, z); lights.push([x, 24.5, z]); }
    for (const L of lights) { const s = glowSprite(0xffa04a, 16); s.position.set(L[0], L[1], L[2]); g.add(s); }
    // Zaun
    for (const [x, z, w, d] of [[0, -245, 700, 0.3], [0, 245, 700, 0.3], [-348, 0, 0.3, 490], [348, 0, 0.3, 490]]) B(w, 2.6, d, M.dark, x, 1.3, z);
    const big = glowSprite(0xffa050, 520); big.position.set(0, 40, 0); big.material.opacity = 0.5; g.add(big);
    g.userData.tick = (t) => { const f = 1 + Math.sin(t * 7.1) * 0.12 + Math.sin(t * 13.3) * 0.08; flame.scale.set(70 * f, 90 * f, 1); core.scale.setScalar(22 * f); };
    return g;
  }
  /* Der Shrieker: hagere, übergroße Gestalt in zerrissenem Totenhemd. Schiefer Kopf, nasses Haar vor dem Gesicht,
     leere Augenhöhlen mit zwei Lichtpunkten, ein zu langer, offener Kiefer, Finger wie Äste. Etwa 11 m groß. */
  function buildShrieker() {
    const g = new THREE.Group();
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const cloth = new THREE.MeshBasicMaterial({ color: 0x0b0a0c, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
    const skin = new THREE.MeshBasicMaterial({ color: 0x9da29e });
    const face = new THREE.MeshBasicMaterial({ color: 0xc9c6bb });
    const hole = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const hairM = new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide });
    // Totenhemd: oben schmal, unten weit und zerfetzt
    const prof = []; for (let i = 0; i <= 10; i++) { const k = i / 10; prof.push(new THREE.Vector2(0.9 + k * k * 1.6, -k * 6.5)); }
    const robeG = new THREE.LatheGeometry(prof, 14); const pa = robeG.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = -y / 6.5; pa.setX(i, pa.getX(i) * (1 + (rnd() - 0.5) * 0.25 * k)); pa.setZ(i, pa.getZ(i) * (1 + (rnd() - 0.5) * 0.25 * k)); if (k > 0.95) pa.setY(i, y - rnd() * 1.6); }
    robeG.computeVertexNormals();
    const robe = new THREE.Mesh(robeG, cloth); robe.position.y = 1.2; g.add(robe);
    const rags = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 + rnd() * 0.3, L = 2 + rnd() * 3.5, w = 0.35 + rnd() * 0.4;
      const rg = new THREE.Mesh(new THREE.PlaneGeometry(w, L, 1, 3).translate(0, -L / 2, 0), cloth);
      rg.position.set(Math.cos(a) * 2.3, -5.6, Math.sin(a) * 2.3); rg.rotation.y = -a + Math.PI / 2; g.add(rg); rags.push({ m: rg, ph: rnd() * 6.283 });
    }
    // Schultern, langer Hals, Kopf schief zur Seite
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 6), cloth); sh.scale.set(1.5, 0.55, 0.9); sh.position.y = 1.25; g.add(sh);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 6), skin); neck.position.set(0.15, 2.2, 0.05); neck.rotation.z = -0.3; g.add(neck);
    const head = new THREE.Group(); head.position.set(0.45, 3.15, 0.15); head.rotation.set(0.12, 0, -0.42); g.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.78, 12, 10), face); skull.scale.set(0.82, 1.18, 0.9); head.add(skull);
    const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 5), new THREE.MeshBasicMaterial({ color: 0x77786f })); cheekL.scale.set(0.6, 1, 0.4); cheekL.position.set(-0.38, -0.25, 0.58); head.add(cheekL);
    const cheekR = cheekL.clone(); cheekR.position.x = 0.38; head.add(cheekR);
    const eyes = [];
    for (const sx of [-0.27, 0.27]) {
      const so = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), hole); so.scale.set(1, 1.35, 0.5); so.position.set(sx, 0.18, 0.66); head.add(so);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); pu.position.set(sx * 0.95, 0.15, 0.76); head.add(pu); eyes.push(pu);
    }
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), hole); mouth.scale.set(0.55, 1.6, 0.35); mouth.position.set(0, -0.72, 0.58); head.add(mouth);
    for (let i = 0; i < 7; i++) { const tth = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), face); tth.position.set(-0.12 + i * 0.04, -0.3, 0.66); tth.rotation.x = Math.PI; head.add(tth); }
    // nasses, schwarzes Haar, hängt bis über die Brust und halb vors Gesicht
    const hair = [];
    for (let i = 0; i < 22; i++) {
      let a = -Math.PI * 0.95 + rnd() * Math.PI * 1.9; if (Math.abs(a) < 0.32) a = Math.sign(a || 1) * (0.32 + rnd() * 0.2); const L = 2.4 + rnd() * 2.8, front = Math.abs(a) < 0.6;   // Haar rahmt das Gesicht, verdeckt es aber nicht
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.12 + rnd() * 0.12, L, 1, 4).translate(0, -L / 2, 0), hairM);
      const r = front ? 0.7 : 0.72; st.position.set(Math.sin(a) * r * 0.8, 0.75, Math.cos(a) * r * (front ? 1.12 : 0.9)); st.rotation.y = a; st.rotation.x = front ? -0.05 : 0.08;
      head.add(st); hair.push({ m: st, ph: rnd() * 6.283 });
    }
    // Arme: dünn, viel zu lang, nach vorn greifend; Finger wie Äste
    const arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 1.55, 1.3, 0.2); g.add(arm);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3, 6).translate(0, -1.5, 0), skin); arm.add(up);
      const fore = new THREE.Group(); fore.position.y = -3; arm.add(fore);
      fore.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 3.2, 6).translate(0, -1.6, 0), skin));
      const hand = new THREE.Group(); hand.position.y = -3.2; fore.add(hand);
      hand.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.14).translate(0, -0.25, 0), skin));
      const fingers = [];
      for (let k = 0; k < 4; k++) {
        const f1 = new THREE.Group(); f1.position.set(-0.15 + k * 0.1, -0.5, 0); f1.rotation.z = (k - 1.5) * 0.12; hand.add(f1);
        const L1 = 0.9 + rnd() * 0.3; f1.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, L1, 4).translate(0, -L1 / 2, 0), skin));
        const f2 = new THREE.Group(); f2.position.y = -L1; f2.rotation.x = 0.5; f1.add(f2);
        f2.add(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.8, 4).translate(0, -0.4, 0).rotateX(Math.PI), skin));
        fingers.push(f1);
      }
      arm.rotation.set(-0.95, 0, sx * 0.22); fore.rotation.x = -0.35; hand.rotation.x = -0.2;
      arms.push({ arm, fore, fingers, sx });
    }
    g.userData.eyes = eyes;
    g.userData.anim = (t, reach) => {
      for (const r of rags) r.m.rotation.x = 0.5 + Math.sin(t * 3 + r.ph) * 0.35;
      for (const h of hair) h.m.rotation.z = Math.sin(t * 1.7 + h.ph) * 0.06;
      head.rotation.z = -0.42 + Math.sin(t * 0.7) * 0.05 + (Math.random() < 0.04 ? (Math.random() - 0.5) * 0.4 : 0);   // ruckt manchmal
      for (const a of arms) { a.arm.rotation.x = -0.95 - reach * 0.25 + Math.sin(t * 1.3 + a.sx) * 0.05; a.arm.rotation.z = a.sx * (0.22 + reach * 0.08); a.fore.rotation.x = -0.35 + reach * 0.3; a.fingers.forEach((f, i) => { f.rotation.x = Math.sin(t * 6 + i + a.sx) * 0.15 - reach * 0.2; }); }
    };
    return g;
  }
  /* ================= Upgrade-Pakete: Aussehen =================
     ultLook(key, m) baut auf das fertige Modell auf (Lack, Panzerplatten, Waffen, Leuchtteile) oder ersetzt es (Cobra, Raptor).
     m.ultFx.anim(t, st) läuft jedes Bild: st = { boost, mode, cd } aus dem Spiel. */
  const UM = {
    glow: (c, o) => bas(c, { transparent: true, opacity: o === undefined ? 0.9 : o, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    astral: (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o || 0.4, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })
  };
  const isGlass = (m) => !!m.transparent && (m.opacity === undefined || m.opacity < 0.95) && !m.isMeshBasicMaterial;
  const lumOf = (m) => m.color ? m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11 : 0;
  const keep = (o) => { o.traverse((q) => { q.userData.ultKeep = true; }); return o; };
  const put = (g, o) => { g.add(keep(o)); return o; };
  // Lack: f(Material, Mesh) gibt die neue Farbe oder null; gleiche Ergebnisse teilen sich ein Material
  function repaint(g, f) {
    const cache = new Map(), list = [];
    g.traverse((o) => { if (o.isMesh && !o.isSprite && o.material && !Array.isArray(o.material) && !o.userData.ultKeep && !o.userData.inner && o.material.color) list.push(o); });
    for (const o of list) { const m = o.material, c = f(m, o); if (c === null || c === undefined) continue; const k = m.uuid + ':' + c; let q = cache.get(k); if (!q) { q = m.clone(); q.color = new THREE.Color(c); cache.set(k, q); } o.material = q; }
  }
  // größtes schmales Rumpfteil
  function hullOf(g) {
    let best = null, bv = 0; const bb = new THREE.Box3(), s = new THREE.Vector3(); g.updateMatrixWorld(true);
    g.traverse((o) => { if (!o.isMesh || o.isSprite || !o.geometry || o.userData.gear || o.userData.ultKeep) return; bb.setFromObject(o); bb.getSize(s); if (s.x > s.z * 0.6) return; const v = s.x * s.y * s.z; if (v > bv) { bv = v; best = o; } });
    return best;
  }
  // Panzerhülle: Kopie des Rumpfs, etwas größer
  function shellOf(g, mat, sx, sy, sz, h) {
    h = h || hullOf(g); if (!h) return null; const c = new THREE.Mesh(h.geometry, mat); c.position.copy(h.position); c.rotation.copy(h.rotation);
    c.scale.copy(h.scale).multiply(new THREE.Vector3(sx, sy, sz || 1)); (h.parent || g).add(keep(c)); return c;
  }
  // Flammen/Glut: Sprites, die das Spiel flackern lässt
  function flames(g, pts, col, size) { return pts.map(([x, y, z]) => { const s = glowSprite(col, size); s.position.set(x, y, z); put(g, s); s.userData.s0 = size; return s; }); }
  function flick(list, t, k) { list.forEach((s, i) => { const f = 0.7 + 0.3 * Math.sin(t * 23 + i * 2.1) + 0.2 * Math.sin(t * 41 + i); s.scale.setScalar(s.userData.s0 * f * k); s.visible = k > 0.02; }); }
  // Raketenbooster mit Düsenflamme (Wren, B-17, Wraith, Leviathan)
  function booster(g, x, y, z, r, len, mat) {
    put(g, cylZ(r * 0.9, r, len, 10, mat, x, y, z));
    put(g, cylZ(r * 0.95, r * 1.25, len * 0.18, 10, lam(0x2a2a2a), x, y, z + len * 0.55));
    put(g, mesh(new THREE.CircleGeometry(r * 1.1, 10), UM.glow(0xff9a3a, 0.9), x, y, z + len * 0.65, 0, 0, 0));
    const f = glowSprite(0xffa040, r * 4.5); f.position.set(x, y, z + len * 0.75 + r * 1.2); put(g, f); f.userData.s0 = r * 4.5; f.visible = false; return f;
  }
  // Sternenhimmel-Textur für den Star Mode der Shade
  let galTex = null;
  function galaxyTex() {
    if (galTex) return galTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#1a0838'); gr.addColorStop(0.5, '#3a1470'); gr.addColorStop(1, '#0a1a48'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6; i++) { const g2 = x.createRadialGradient(r() * 128, r() * 128, 0, r() * 128, r() * 128, 40); g2.addColorStop(0, ['rgba(255,80,200,.35)', 'rgba(80,160,255,.35)', 'rgba(170,90,255,.3)'][i % 3]); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, 0, 128, 128); }
    for (let i = 0; i < 140; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.4 + r() * 0.6) + ')'; const s = r() < 0.1 ? 2 : 1; x.fillRect(Math.floor(r() * 128), Math.floor(r() * 128), s, s); }
    galTex = new THREE.CanvasTexture(c); galTex.magFilter = THREE.NearestFilter; galTex.wrapS = galTex.wrapT = THREE.RepeatWrapping; return galTex;
  }
  // Lichtflügel und Heiligenschein (Engelsmodus der Shroud, nach dem Engel im Nebel)
  function angelWings(span, len) {
    const G = new THREE.Group(), wm = UM.astral(0xfff2d0, 0.22), wm2 = UM.astral(0xd8ecff, 0.16);
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) {
      // Federn aus Licht: flach, zur Spitze hin nach oben geschwungen und nach hinten gefächert
      const L = span * (0.55 + i * 0.09), w = len * (0.16 - i * 0.012), sh = new THREE.Shape(); sh.moveTo(0, -w / 2); sh.quadraticCurveTo(L * 0.5, -w * 0.62, L * 0.86, -w * 0.3); sh.quadraticCurveTo(L, 0, L * 0.86, w * 0.3); sh.quadraticCurveTo(L * 0.5, w * 0.55, 0, w / 2); sh.closePath(); const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateX(-Math.PI / 2);
      const f = new THREE.Mesh(geo, i % 2 ? wm2 : wm), el = 0.015 * i, sw = 0.04 + i * 0.12;
      f.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(sx * Math.cos(el) * Math.cos(sw), Math.sin(el), Math.sin(sw) * Math.cos(el)).normalize());
      f.position.set(sx * span * 0.1, 0.02 * i, len * (0.03 * i - 0.08)); G.add(f);
    }
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const s = glowSprite(0xfff4d8, span * 0.12); s.position.set(sx * span * (0.35 + i * 0.22), 0.1, len * (0.05 + i * 0.09)); G.add(s); }
    const core = glowSprite(0xfff8e8, span * 0.45); G.add(core);
    G.visible = false; return keep(G);
  }

  /* ---------- Oberflächen für die Pakete: Blechfelder mit Nieten und Schmutz, Tarnmuster, Decals ---------- */
  const _cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.anisotropy = 2; return t; };
  let detTex = null;
  function detailTex() {   // hell, wird mit der Lackfarbe multipliziert
    if (detTex) return detTex; let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    return (detTex = _cv(128, 128, (x, W) => {
      x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, W, W);
      for (let i = 0; i < 900; i++) { const v = 215 + Math.floor(r() * 40); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(Math.floor(r() * W), Math.floor(r() * W), 2, 2); }
      for (let i = 0; i < 7; i++) { const gx = Math.floor(r() * W), gw = 6 + r() * 20, gr = x.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, 'rgba(60,55,50,0)'); gr.addColorStop(0.5, 'rgba(60,55,50,.13)'); gr.addColorStop(1, 'rgba(60,55,50,0)'); x.fillStyle = gr; x.fillRect(gx, 0, gw, W); }
      x.fillStyle = 'rgba(40,40,40,.55)'; for (const v of [0, 64]) { x.fillRect(v, 0, 1, W); x.fillRect(0, v, W, 1); } x.fillRect(32, 64, 1, 64); x.fillRect(96, 0, 1, 64); x.fillRect(0, 96, 64, 1);
      x.fillStyle = 'rgba(255,255,255,.5)'; for (const v of [1, 65]) { x.fillRect(v, 0, 1, W); x.fillRect(0, v, W, 1); }
      x.fillStyle = 'rgba(50,50,50,.6)'; for (let i = 3; i < W; i += 6) for (const v of [3, 61, 67, 125]) { x.fillRect(i, v, 1, 1); x.fillRect(v, i, 1, 1); }
    }));
  }
  const camoCache = {};
  function camoTex(cols, seed, kind) {   // Flecken (blob) oder Splitter (split)
    const key = cols.join(',') + seed + kind; if (camoCache[key]) return camoCache[key]; let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const hx = (c) => '#' + c.toString(16).padStart(6, '0');
    return (camoCache[key] = _cv(128, 128, (x, W) => { x.fillStyle = hx(cols[0]); x.fillRect(0, 0, W, W);
      for (let i = 0; i < 26; i++) { x.fillStyle = hx(cols[1 + (i % (cols.length - 1))]); const cx = r() * W, cy = r() * W, n = kind === 'split' ? 4 : 9, R = 10 + r() * 22; x.beginPath();
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + r() * 0.5, rr = R * (0.5 + r() * 0.7); for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { } if (k === 0) x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        x.closePath(); x.fill(); x.save(); for (const [dx, dy] of [[-W, 0], [W, 0], [0, -W], [0, W]]) { x.translate(dx, dy); x.fill(); x.translate(-dx, -dy); } x.restore(); }
      for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(0,0,0,' + (r() * 0.12) + ')'; x.fillRect(Math.floor(r() * W), Math.floor(r() * W), 2, 2); } }));
  }
  const decalCache = {};
  function decalTex(kind) {
    if (decalCache[kind]) return decalCache[kind];
    const t = _cv(256, 128, (x, W, H) => {
      if (kind === 'shark') {   // Haifischmaul: rote Kehle, weiße Zähne, schwarzer Rand, Auge
        x.lineWidth = 6; x.strokeStyle = '#111'; x.fillStyle = '#b01818'; x.beginPath(); x.moveTo(10, 60); x.quadraticCurveTo(120, 40, 250, 22); x.lineTo(250, 104); x.quadraticCurveTo(120, 96, 10, 66); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = '#f4f4ee'; for (let i = 0; i < 11; i++) { const u = 30 + i * 20, y0 = 60 - (u - 10) * 0.16, y1 = 66 + (u - 10) * 0.14; x.beginPath(); x.moveTo(u, y0); x.lineTo(u + 10, y0 + 2); x.lineTo(u + 5, y0 + 20); x.fill(); x.beginPath(); x.moveTo(u, y1); x.lineTo(u + 10, y1 - 2); x.lineTo(u + 5, y1 - 18); x.fill(); }
        x.fillStyle = '#f4f4ee'; x.beginPath(); x.ellipse(160, 12, 16, 8, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(166, 12, 6, 0, Math.PI * 2); x.fill();
      } else if (kind === 'flame') {   // Flammenzungen von vorn nach hinten
        for (let i = 0; i < 7; i++) { const y = 18 + i * 14, L = 120 + (i * 37 % 5) * 26, gr = x.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(255,240,120,1)'); gr.addColorStop(0.45, 'rgba(255,140,20,1)'); gr.addColorStop(1, 'rgba(200,20,10,0)');
          x.fillStyle = gr; x.beginPath(); x.moveTo(0, y - 9); x.quadraticCurveTo(L * 0.6, y - 16, L, y + 4); x.quadraticCurveTo(L * 0.55, y + 2, 0, y + 9); x.closePath(); x.fill(); }
      } else if (kind === 'hazard') { for (let i = -4; i < 20; i++) { x.fillStyle = i % 2 ? '#141414' : '#e0b020'; x.beginPath(); x.moveTo(i * 20, 0); x.lineTo(i * 20 + 20, 0); x.lineTo(i * 20 + 20 + H, H); x.lineTo(i * 20 + H, H); x.fill(); } }
      else if (kind === 'skull') { x.fillStyle = '#e8e4d8'; x.beginPath(); x.arc(128, 54, 40, 0, Math.PI * 2); x.fill(); x.fillRect(100, 70, 56, 40); x.fillStyle = '#111'; for (const dx of [-18, 18]) { x.beginPath(); x.arc(128 + dx, 52, 12, 0, Math.PI * 2); x.fill(); } x.beginPath(); x.moveTo(128, 64); x.lineTo(120, 80); x.lineTo(136, 80); x.fill(); for (let i = 0; i < 5; i++) x.fillRect(106 + i * 10, 96, 4, 14); }
      else if (kind === 'stars') { x.clearRect(0, 0, W, H); for (let i = 0; i < 5; i++) { const cx = 28 + i * 50, cy = 64; x.fillStyle = '#ffd86a'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 9 : 22; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); } }
      else if (kind === 'chev') { x.fillStyle = '#e8e8e0'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(20 + i * 60, 10); x.lineTo(60 + i * 60, 64); x.lineTo(20 + i * 60, 118); x.lineTo(44 + i * 60, 118); x.lineTo(84 + i * 60, 64); x.lineTo(44 + i * 60, 10); x.fill(); } }
    });
    t.magFilter = THREE.LinearFilter; return (decalCache[kind] = t);
  }
  // Decal: flach, ganz leicht vor der Fläche, ohne Tiefenkampf
  function decal(g, kind, w, h, x, y, z, rx, ry, rz, op, flip) {
    const m = new THREE.MeshLambertMaterial({ map: decalTex(kind), transparent: true, opacity: op || 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide, alphaTest: 0.05 });
    const geo = new THREE.PlaneGeometry(w, h); if (flip) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx || 0, ry || 0, rz || 0); me.renderOrder = 2; put(g, me); return me;
  }
  // Oberkante / Seitenfläche des Rumpfs finden, damit Anbauten aufsitzen statt zu schweben
  const _rc = new THREE.Raycaster();
  function hitList(g) { const l = []; g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh && !o.isSprite && !o.userData.ultKeep && !o.userData.inner && !o.userData.gear && o.visible && o.material && !o.material.transparent) l.push(o); }); return l; }
  function surfY(g, x, z, from, list) { _rc.set(new THREE.Vector3(x, from === undefined ? 500 : from, z), new THREE.Vector3(0, -1, 0)); const h = _rc.intersectObjects(list || hitList(g), false); return h.length ? h[0].point.y : null; }
  function surfX(g, y, z, side, list) { _rc.set(new THREE.Vector3(side * 500, y, z), new THREE.Vector3(-side, 0, 0)); const h = _rc.intersectObjects(list || hitList(g), false); return h.length ? h[0].point.x : null; }
  // UVs nach Weltmaß (dreiseitige Projektion), damit die Blechfelder auf jedem Teil gleich groß sind
  function projUV(o, tile) {
    const geo = o.geometry; if (!geo || !geo.attributes.position || geo.userData.puv === tile) return; if (!geo.attributes.normal) geo.computeVertexNormals();
    const P = geo.attributes.position, N = geo.attributes.normal, sc = new THREE.Vector3(); o.getWorldScale(sc); const uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)), x = P.getX(i) * sc.x / tile, y = P.getY(i) * sc.y / tile, z = P.getZ(i) * sc.z / tile;
      if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else if (ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; } }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.userData.puv = tile;
  }
  // alle lackierten Teile bekommen Blechfelder (oder ein Tarnmuster, wenn tex angegeben ist und sel(Mesh) zutrifft)
  let _tyreM = null;
  function tyreMat() {
    if (_tyreM) return _tyreM;
    const c = document.createElement('canvas'); c.width = 64; c.height = 16; const x = c.getContext('2d');
    x.fillStyle = '#202122'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#0e0f0f'; for (let i = 0; i < 32; i++) { x.fillRect(i * 2, 5, 1, 6); }   // Profilrillen quer zur Lauffläche
    x.fillRect(0, 7, 64, 1); x.fillRect(0, 9, 64, 1); x.fillStyle = '#2c2d2e'; x.fillRect(0, 0, 64, 3); x.fillRect(0, 13, 64, 3);   // Flanken etwas heller
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
    return (_tyreM = new THREE.MeshLambertMaterial({ color: 0xffffff, map: t, flatShading: true }));
  }
  let _hubM = null; const hubMat = () => _hubM || (_hubM = new THREE.MeshLambertMaterial({ color: 0x6a7076, flatShading: true }));
  let _hubD = null; const hubDark = () => _hubD || (_hubD = new THREE.MeshLambertMaterial({ color: 0x33373b, flatShading: true }));
  function detailize(g, tile, tex, sel) {
    const cache = new Map(), list = [];
    g.traverse((o) => { if (o.isMesh && !o.isSprite && !o.userData.inner && o.material && !Array.isArray(o.material) && o.material.color && !o.material.map && !o.material.transparent && !o.material.isMeshBasicMaterial && (o.material.isMeshLambertMaterial || o.material.isMeshStandardMaterial || o.material.isMeshPhongMaterial)) list.push(o); });
    for (const o of list) { const useT = tex && (!sel || sel(o)), k = o.material.uuid + (useT ? 'c' : 'd'); let q = cache.get(k);
      if (!q) { q = o.material.clone(); q.map = useT ? tex : detailTex(); cache.set(k, q); }
      projUV(o, useT ? tile * 2.2 : tile);
      o.material = q; }
  }
  const LOOK = {
    /* Wren: Dogfighter. Stahlgrauer Panzer über dem Rumpf, Sichtschlitze, Panzerkuppel über dem Motor, zwei MG unter den Flügeln, Raketenbooster unter dem Bauch */
    cessna(m) {
      const g = m.group, P = lam(0x3d444b), D = lam(0x1d2125), R = lam(0x9aa0a6), Y = lam(0xc9a227), VS = UM.glow(0x7ad8ff, 0.75);
      repaint(g, (q) => isGlass(q) ? 0x22303a : lumOf(q) > 0.3 ? 0x4c535a : lumOf(q) > 0.1 ? 0x2e3338 : null);
      shellOf(g, P, 1.1, 1.06, 0.97);
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 5; i++) put(g, box(0.06, 0.06, 0.06, R, sx * 0.87, 0.95 - (i % 2) * 0.02, -2.4 + i * 0.6));
        put(g, box(0.05, 0.1, 1.9, VS, sx * 0.86, 0.95, -0.6));
        for (let i = 0; i < 4; i++) put(g, box(0.1, 1.05, 0.08, D, sx * 0.86, 0.3, -2.8 + i * 1.3));
        put(g, box(0.12, 0.18, 2.4, Y, sx * 0.84, -0.35, -1.2));
        // MG unter dem Flügel
        put(g, cylZ(0.12, 0.14, 1.6, 8, D, sx * 2.4, 1.05, -1.2)); put(g, cylZ(0.05, 0.05, 1.4, 6, D, sx * 2.4, 1.05, -2.6));
        put(g, box(0.5, 0.06, 3.0, P, sx * 3.6, 1.62, -0.2));
      }
      put(g, box(1.5, 0.08, 0.06, VS, 0, 1.15, -2.3));
      put(g, cylZ(0.7, 0.8, 1.4, 10, P, 0, 0.0, -3.7));
      const f = booster(g, 0, -0.95, 0.8, 0.32, 2.6, P);
      { const L = hitList(g); for (const sx of [-1, 1]) { const x = surfX(g, -0.05, -3.4, sx, L); if (x !== null) decal(g, 'shark', 1.9, 0.95, x + sx * 0.04, -0.05, -3.4, 0, sx * Math.PI / 2, 0, 1, sx < 0);
          const x2 = surfX(g, 0.35, 1.6, sx, L); if (x2 !== null) { decal(g, 'hazard', 1.6, 0.32, x2 + sx * 0.04, 0.35, 1.6, 0, sx * Math.PI / 2, 0, 0.95); for (let i = 0; i < 4; i++) put(g, box(0.02, 0.16, 0.1, lam(0xd8d0b8), x2 + sx * 0.03, 0.75, -1.8 + i * 0.2)); } } }
      m.ultFx = { anim: (t, st) => { f.visible = st.boost > 0.02; f.scale.setScalar(f.userData.s0 * (0.6 + st.boost) * (0.8 + 0.2 * Math.sin(t * 40))); } };
    },
    /* Sparrow: Ground Attack. Olivgrüne Panzerwanne um das Cockpit, Stahlplatten, lange Panzerkanone unter dem Rumpf, dicke Räder */
    biplane(m) {
      const g = m.group, P = lam(0x4a5238), D = lam(0x23261f), R = lam(0x7c8070);
      repaint(g, (q) => isGlass(q) ? null : lumOf(q) > 0.25 ? 0x5a6444 : lumOf(q) > 0.1 ? 0x3a4030 : null);
      shellOf(g, P, 1.14, 1.08, 0.96);
      for (const sx of [-1, 1]) { for (let i = 0; i < 4; i++) put(g, box(0.1, 0.9, 0.9, i % 2 ? P : D, sx * 0.72, 0.2, -2.4 + i * 1.0)); put(g, box(0.06, 0.06, 4.2, R, sx * 0.78, 0.7, -0.9)); }
      put(g, box(1.6, 0.5, 1.6, P, 0, 0.7, 0.2)); put(g, box(1.2, 0.12, 0.08, D, 0, 1.0, -0.65));
      put(g, cylZ(0.34, 0.38, 2.0, 10, D, 0, -0.95, -1.2)); put(g, cylZ(0.16, 0.18, 4.6, 10, D, 0, -0.95, -4.4)); put(g, cylZ(0.24, 0.24, 0.5, 10, D, 0, -0.95, -6.6));
      for (const sx of [-1, 1]) put(g, box(0.5, 0.5, 0.9, P, sx * 1.3, -2.25, 0.2));
      { const L = hitList(g); for (const sx of [-1, 1]) { const x = surfX(g, 0.35, 2.4, sx, L); if (x !== null) decal(g, 'skull', 1.4, 0.7, x + sx * 0.04, 0.35, 2.4, 0, sx * Math.PI / 2, 0, 0.95); }
        for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const x = sx * (2.6 + i * 1.1); put(g, cylZ(0.11, 0.11, 1.5, 6, lam(0x3a3d34), x, -0.95, -0.6)); put(g, mesh(new THREE.ConeGeometry(0.11, 0.3, 6), lam(0x8a2a1e), x, -0.95, -1.5, -Math.PI / 2, 0, 0)); put(g, box(0.05, 0.25, 0.4, lam(0x23261f), x, -0.75, -0.6)); } }
      m.ultFx = { anim: () => {} };
    },
    /* Raider: Nightmare. Hinterer Teil geisterhaft grün und durchscheinend, grüne Irrlichter an den Flügelspitzen, Geisterkanone an der Nase */
    prop(m) {
      const g = m.group, list = [];
      g.traverse((o) => { if (o.isMesh && !o.isSprite && o.material && !Array.isArray(o.material)) list.push(o); });
      const ast = UM.astral(0x3aff8a, 0.32), ast2 = UM.astral(0x8affc8, 0.22), bb = new THREE.Box3(), c = new THREE.Vector3();
      for (const o of list) { bb.setFromObject(o); bb.getCenter(c); if (c.z > 0.4 || Math.abs(c.x) > 4.5) o.material = Math.abs(c.x) > 6.5 ? ast2 : ast; else if (!isGlass(o.material) && o.material.color) { const q = o.material.clone(); q.color = new THREE.Color(lumOf(o.material) > 0.25 ? 0x24302a : 0x121815); if (q.emissive) q.emissive = new THREE.Color(0x06301a); o.material = q; } }
      const wisp = flames(g, [[-8.4, 0, 0.2], [8.4, 0, 0.2], [0, 2.2, 5.5], [0, 0.3, -7.4]], 0x4aff90, 1.8);
      put(g, cylZ(0.35, 0.45, 1.4, 8, UM.glow(0x4aff90, 0.6), 0, -0.6, -5.4));
      const trail = flames(g, [[0, 0.4, 7.5], [0, 0.4, 9.5], [0, 0.5, 11.5]], 0x2aff7a, 2.4);
      m.ultFx = { anim: (t, st) => { flick(wisp, t, 1); flick(trail, t, st.mode ? 2.2 : 0.6); } };
    },
    /* Courier: Sky King. Tarnlack, durchscheinende blaue Teile (Leitwerk, Flügelspitzen), sichtbare Marschflugkörper, Raketenkästen und Lenkbomben */
    courier(m) {
      const g = m.group, CAM = [0x4a5a3a, 0x6a6a48, 0x3a4430, 0x7a6e50], list = [], bb = new THREE.Box3(), c = new THREE.Vector3();
      g.traverse((o) => { if (o.isMesh && !o.isSprite && o.material && !Array.isArray(o.material) && o.material.color && !isGlass(o.material) && !o.material.isMeshBasicMaterial) list.push(o); });
      const mats = CAM.map((k) => lam(k)), ast = new THREE.MeshLambertMaterial({ color: 0x5aa8ff, emissive: 0x1a4a90, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
      void mats; g.traverse((o) => { if (!o.isMesh || o.isSprite || !o.material || list.includes(o)) return; bb.setFromObject(o); bb.getCenter(c); if (bb.max.z > 13 && c.y > 2.4) o.material = ast; });
      for (const o of list) { bb.setFromObject(o); bb.getCenter(c); if (c.z > 12.5 || Math.abs(c.x) > 12.5 || (bb.max.z > 13 && c.y > 2.4)) { o.material = ast; continue; } }
      const D = lam(0x2a2e30), W = lam(0xe0e0d8), RD = lam(0xa02a20);
      for (const sx of [-1, 1]) {
        for (const k of [0, 1]) { const x = sx * (6.0 + k * 2.4); put(g, cylZ(0.38, 0.38, 4.6, 8, W, x, 1.5, -0.4)); put(g, cylZ(0.05, 0.38, 0.8, 8, RD, x, 1.5, -3.1)); put(g, box(0.06, 0.6, 0.7, D, x, 1.5, 1.6)); put(g, box(0.1, 0.4, 0.8, D, x, 1.95, -0.2)); }
        put(g, box(0.9, 0.9, 2.2, D, sx * 3.6, 1.0, -0.6)); for (let i = 0; i < 4; i++) put(g, mesh(new THREE.CircleGeometry(0.16, 8), RD, sx * 3.6 + (i % 2 - 0.5) * 0.4, 1.0 + (Math.floor(i / 2) - 0.5) * 0.4, -1.72, 0, Math.PI, 0));
      }
      for (let i = 0; i < 3; i++) put(g, cylZ(0.3, 0.3, 1.8, 8, D, (i - 1) * 0.8, -2.2, 0.5));
      const glow = flames(g, [[0, 6.2, 15.2]], 0x8ad0ff, 1.6);
      m.ultFx = { anim: (t) => flick(glow, t, 1) };
    },
    /* B-17: New Age. Weiß und Graphit, hellblau leuchtendes Cockpit, Triebwerke statt Propeller, Lichtleisten, Railgun in der Nase */
    bomber(m) {
      const g = m.group; g.updateMatrixWorld(true);
      repaint(g, (q) => isGlass(q) ? 0x8ae0ff : lumOf(q) > 0.3 ? 0xdfe4e8 : lumOf(q) > 0.12 ? 0x7a828a : 0x2a3036);
      g.traverse((o) => { if (o.isMesh && o.material && isGlass(o.material)) { const q = o.material.clone(); q.color = new THREE.Color(0x7ad8ff); if (q.emissive) q.emissive = new THREE.Color(0x2a8ac0); q.opacity = 0.75; o.material = q; } });
      const pos = m.props.map((p) => { const v = new THREE.Vector3(); p.getWorldPosition(v); p.visible = false; p.traverse((q) => { q.visible = false; }); return v; });
      m.props = []; m.propSpeed = 0;
      const W = lam(0xdfe4e8), D = lam(0x2a3036), BL = UM.glow(0x6ad8ff, 0.9), fl = [];
      for (const v of pos) { put(g, cylZ(0.9, 1.1, 5.2, 12, W, v.x, v.y, v.z + 1.4)); put(g, cylZ(1.0, 1.0, 0.3, 12, D, v.x, v.y, v.z - 1.1)); put(g, mesh(new THREE.CircleGeometry(0.85, 12), BL, v.x, v.y, v.z - 1.27, 0, Math.PI, 0)); put(g, cylZ(1.05, 0.8, 0.8, 12, D, v.x, v.y, v.z + 4.3)); const f = glowSprite(0x6ad8ff, 2.4); f.position.set(v.x, v.y, v.z + 5.2); put(g, f); f.userData.s0 = 5; fl.push(f); }
      for (const sx of [-1, 1]) { put(g, box(14, 0.06, 0.12, BL, sx * 8.5, 1.1, -1.6)); put(g, box(0.12, 0.08, 18, BL, sx * 1.75, 1.2, 2)); }
      for (const sx of [-1, 1]) { put(g, box(0.25, 0.25, 6.5, D, sx * 0.45, -0.4, -12.2)); put(g, box(0.08, 0.08, 6.4, BL, sx * 0.3, -0.4, -12.2)); }
      put(g, box(2.4, 0.12, 1.4, W, 0, 0.6, -8.4, 0, 0, 0)); for (const sx of [-1, 1]) put(g, box(2.6, 0.1, 1.2, W, sx * 1.8, 0.5, -8.0, 0, sx * 0.4, 0));
      m.ultFx = { anim: (t, st) => flick(fl, t, 0.6 + st.boost * 1.4) };
    },
    /* Wraith: Hellfire. Rot-orangener Lack, Flammen an Flügelkanten und Triebwerk */
    jet(m) {
      const g = m.group, bb = new THREE.Box3(), c = new THREE.Vector3();
      repaint(g, (q, o) => { if (isGlass(q) || lumOf(q) < 0.08) return null; bb.setFromObject(o); bb.getCenter(c); return c.z < -4 ? 0x2a0806 : (Math.abs(c.x) > 4 ? 0xd85a14 : c.z > 6 ? 0xff7a1a : 0xa8180e); });
      const fl = flames(g, [[-8.4, 0, 3.5], [8.4, 0, 3.5], [-6, 0.1, 2.0], [6, 0.1, 2.0], [-3.6, 0.2, 0.4], [3.6, 0.2, 0.4], [0, 0.3, 14.5], [0, 0.4, 16.5], [0, 3.8, 11.5]], 0xff6a1a, 1.5);
      for (const sx of [-1, 1]) put(g, cylZ(0.1, 0.12, 2.2, 6, lam(0x1a1a1a), sx * 0.5, -0.5, -11.0));
      { const L = hitList(g); for (const sx of [-1, 1]) { const x = surfX(g, 0.6, -5.5, sx, L); if (x !== null) decal(g, 'flame', 7.5, 1.7, x + sx * 0.05, 0.6, -4.2, 0, sx * Math.PI / 2, 0, 1, sx > 0);
          const y = surfY(g, sx * 5.2, 3.2, 50, L); if (y !== null) decal(g, 'flame', 4.2, 1.8, sx * 5.2, y + 0.04, 3.4, -Math.PI / 2, 0, sx * 0.25 - Math.PI / 2, 0.95); } }
      m.ultFx = { anim: (t, st) => flick(fl, t, 0.8 + st.boost * 0.9) };
    },
    /* Tiger: Laser. Dunkler Glanzlack mit türkisen Lichtlinien, Laseremitter am Bug, glatte Verkleidungen */
    tiger(m) {
      const g = m.group, C = UM.glow(0x4af0e8, 0.9);
      repaint(g, (q) => isGlass(q) ? 0x3a5a6a : lumOf(q) > 0.2 ? 0x2c3338 : 0x15191c);
      for (const sx of [-1, 1]) { put(g, box(0.05, 0.05, 9, C, sx * 0.85, 0.2, 0.5)); put(g, box(2.4, 0.04, 0.05, C, sx * 1.9, 0.25, -0.3)); }
      if (m.turret) { put(m.turret, cylZ(0.12, 0.2, 1.4, 10, lam(0x1a1e22), 0, 0, -0.9)); const e = glowSprite(0x4af0e8, 1.6); e.position.set(0, 0, -1.7); put(m.turret, e); }
      const sh = shellOf(g, lam(0x262c30), 1.04, 1.03, 1.0); void sh;
      put(g, box(0.6, 0.08, 3.6, C, 0, 1.85, 1.6));
      m.ultFx = { anim: () => {} };
    },
    /* Shade: Starfire. Railgun-Schienen und Raketenkästen; im Star Mode Sternenhimmel-Lack und Kometenschweif */
    blackhawk(m) {
      const g = m.group, D = lam(0x1c2026), BL = UM.glow(0x9a6aff, 0.85);
      repaint(g, (q) => isGlass(q) ? 0x3a2a6a : lumOf(q) > 0.2 ? 0x232a4e : lumOf(q) > 0.06 ? 0x151a34 : null);
      { const L = hitList(g); for (const sx of [-1, 1]) { const x = surfX(g, 0.9, 6.5, sx, L); if (x !== null) decal(g, 'stars', 2.6, 1.3, x + sx * 0.04, 0.9, 6.5, 0, sx * Math.PI / 2, 0, 1);
          const x2 = surfX(g, 0.2, -1, sx, L); if (x2 !== null) put(g, box(0.04, 0.08, 6, lam(0xc8a040, { emissive: 0x3a2a08 }), x2 + sx * 0.02, 0.2, -1.5)); } }
      for (const sx of [-1, 1]) { put(g, box(0.22, 0.22, 4.2, D, sx * 1.15, -0.7, -3.6)); put(g, box(0.06, 0.06, 4.1, BL, sx * 1.15, -0.55, -3.6)); put(g, box(0.8, 0.7, 1.8, D, sx * 2.6, -0.2, 0.4)); }
      const tail = flames(g, [[0, 0.3, 13], [0, 0.4, 16], [0, 0.5, 19], [0, 0.6, 23]], 0xb88aff, 7); tail.forEach((q) => { q.visible = false; });
      const orig = []; g.traverse((o) => { if (o.isMesh && !o.isSprite && o.material && !Array.isArray(o.material) && !o.userData.ultKeep) orig.push([o, o.material]); });
      const gm = new THREE.MeshBasicMaterial({ map: galaxyTex(), color: 0xffffff, fog: false }); let on = false;
      m.ultFx = { anim: (t, st) => { const s = st.mode === 'star'; if (s !== on) { on = s; for (const [o, mt] of orig) o.material = s ? (isGlass(mt) ? mt : gm) : mt; } if (s) galaxyTex().offset.set(t * 0.05, t * 0.02); flick(tail, t, s ? 1.6 : 0); } };
    },
    /* Leviathan: Kraken. Eisenbeschlag, Hangardeck unter dem Rumpf, zusätzliche Geschützstände, Raketentriebwerke am Heck */
    airship(m) {
      const g = m.group, I = lam(0x3a3c40), D = lam(0x1e2024), R = lam(0x8a2a1e), Y = lam(0xd8b02a), BL = UM.glow(0xffb060, 0.9);
      repaint(g, (q) => isGlass(q) || lumOf(q) < 0.1 ? null : lumOf(q) > 0.45 ? 0x6a6c70 : 0x4a4c50);
      for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) put(g, box(0.4, 9, 6, I, sx * 25.4, -2, -70 + i * 22));
      // Hangardeck: flacher Kasten unter dem Rumpf mit Tor und Lampen
      put(g, box(16, 4.5, 58, I, 0, -21, 18)); put(g, box(14, 0.3, 56, D, 0, -23.3, 18)); put(g, box(12, 3.4, 0.4, D, 0, -21.2, 47.2)); for (let i = 0; i < 6; i++) put(g, box(13.5, 0.12, 0.3, Y, 0, -23.45, -6 + i * 9.5));
      for (let i = 0; i < 5; i++) { const s = glowSprite(0xffd08a, 3); s.position.set(0, -23.6, -4 + i * 11); put(g, s); }
      // zusätzliche Geschützstände: Kuppeln mit Doppelrohr
      const HL = hitList(g), onHull = ([x, y, z]) => { if (y > 20) { const t = surfY(g, x, z, 200, HL); return [x, t === null ? y : t - 0.3, z]; } const sx = Math.sign(x), t = surfX(g, y, z, sx, HL); return [t === null ? x : t - sx * 0.4, y, z]; };
      for (const [x, y, z] of [[-17, 14, -40], [17, 14, -40], [-21, -10, 30], [21, -10, 30], [0, 25.8, 20], [0, 25.8, 60]].map(onHull)) { put(g, mesh(new THREE.SphereGeometry(2.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), D, x, y, z, y < 0 ? Math.PI : 0, 0, x ? -Math.sign(x) * (y < 0 ? 0.6 : 0.4) : 0)); for (const dx of [-0.5, 0.5]) put(g, cylZ(0.25, 0.25, 4, 6, D, x + dx, y + (y < 0 ? -0.8 : 0.8), z - 3)); }
      // Raketentriebwerke am Heck
      const fl = []; for (const [x, y] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) fl.push(booster(g, x, y, 100, 2.2, 10, D));
      put(g, box(1.2, 30, 8, R, 0, 0, 94));
      m.ultFx = { anim: (t, st) => fl.forEach((f) => { f.visible = st.boost > 0.02; f.scale.setScalar(f.userData.s0 * (0.5 + st.boost * 1.6) * (0.85 + 0.15 * Math.sin(t * 37))); }) };
    },
    /* Guardian: Terror. Schwarz mit Blutrot, glühende Augen am Bug, Stacheln am Rücken, Werfer für die Stäbe auf dem Rumpf */
    gunship(m) {
      const g = m.group, D = lam(0x14161a), R = lam(0x6a0e0a), RG = UM.glow(0xff2a10, 0.95);
      repaint(g, (q) => isGlass(q) ? 0x3a0a08 : lumOf(q) > 0.25 ? 0x24262a : 0x121316);
      for (let i = 0; i < 9; i++) put(g, mesh(new THREE.ConeGeometry(0.45, 2.2 - (i % 2) * 0.6, 4), D, 0, 3.7, -10 + i * 2.6, 0, 0, 0));
      for (const sx of [-1, 1]) { put(g, box(0.5, 0.25, 0.08, RG, sx * 0.75, 1.3, -15.95)); for (let i = 0; i < 6; i++) put(g, box(0.06, 0.5, 1.6, R, sx * 2.05, 0.3, -12 + i * 4)); put(g, box(18, 0.12, 0.2, RG, sx * 10, 2.85, -1.2)); }
      put(g, box(1.6, 1.4, 9, D, 0, 3.9, 6)); for (let i = 0; i < 3; i++) put(g, box(0.5, 0.5, 0.08, RG, (i - 1) * 0.5, 3.9, 1.45));
      { const L = hitList(g); for (const sx of [-1, 1]) { const x = surfX(g, 0.6, -11.5, sx, L); if (x !== null) decal(g, 'skull', 3.2, 1.6, x + sx * 0.05, 0.6, -11.5, 0, sx * Math.PI / 2, 0, 0.9); } }
      const eye = flames(g, [[-0.75, 1.3, -16.4], [0.75, 1.3, -16.4]], 0xff2a10, 1.4);
      m.ultFx = { anim: (t) => flick(eye, t, 1) };
    },
    /* Shadow: Phantom. Violette Linien, Plasmawerfer; im Tarnmodus ein echter Schatten mit dunklen Schwaden */
    sr71(m) {
      const g = m.group, PU = UM.glow(0xb06aff, 0.85), D = lam(0x101014);
      for (const sx of [-1, 1]) put(g, box(0.06, 0.06, 26, PU, sx * 1.3, 0.6, 0));
      // Plasmakanone in einer Verkleidung unter dem Bug, Mündung kurz vor der Verkleidung
      put(g, seLoft([[-14.4, 0.05, 0.04, 0.05, -0.36], [-13.7, 0.26, 0.16, 0.24, -0.42], [-11.4, 0.34, 0.2, 0.3, -0.46], [-9.0, 0.3, 0.18, 0.26, -0.44], [-7.8, 0.05, 0.04, 0.04, -0.38]], 12, D, 2.2));
      put(g, cylZ(0.08, 0.1, 1.2, 8, D, 0, -0.46, -14.6)); put(g, cylZ(0.12, 0.12, 0.14, 8, PU, 0, -0.46, -15.2));
      const pg = glowSprite(0xc08aff, 0.9); pg.position.set(0, -0.46, -15.35); put(g, pg);
      const orig = []; g.traverse((o) => { if (o.isMesh && !o.isSprite && o.material && !Array.isArray(o.material)) orig.push([o, o.material]); });
      const sm = new THREE.MeshBasicMaterial({ color: 0x050508, fog: false }), smk = flames(g, [[-6, 0.5, 6], [6, 0.5, 6], [0, 1, 14], [0, 1, 20], [0, 1, 26], [-3, 0.5, -6], [3, 0.5, -6]], 0x2a1040, 10); smk.forEach((q) => { q.visible = false; });
      let on = false;
      m.ultFx = { shadowCloak: true, anim: (t, st) => { const s = st.mode === 'shadow'; if (s !== on) { on = s; for (const [o, mt] of orig) o.material = s ? (o.userData.ultKeep ? UM.glow(0x6a2aa0, 0.5) : sm) : mt; } smk.forEach((q, i) => { q.visible = s; q.material.blending = THREE.NormalBlending; q.material.color.setHex(0x080410); q.material.opacity = 0.55; q.scale.setScalar(q.userData.s0 * (1 + 0.3 * Math.sin(t * 3 + i))); }); } };
    },
    /* Titan: Mobile Operation Center. Dunkler Panzerlack, Startzellen auf dem Rücken, große Bugkanone, rote Lichter */
    galaxy(m) {
      const g = m.group, D = lam(0x202327), I = lam(0x34383e), H2 = lam(0x4c5158), RG = UM.glow(0xff3a1a, 0.9), Y = lam(0xc8a020);
      repaint(g, (q) => isGlass(q) ? 0x1a2228 : lumOf(q) > 0.3 ? 0x3a3f45 : lumOf(q) > 0.1 ? 0x272b30 : null);
      const L = hitList(g);
      // Startzellen: zwei gepanzerte Blöcke auf dem Rücken, vor und hinter der Flügelwurzel, je 20 Klappen
      for (const [z0, z1] of [[-27, -11], [5, 21]]) { const zc = (z0 + z1) / 2, len = z1 - z0; let top = 99; for (let z = z0; z <= z1; z += 2) { const t = surfY(g, 0, z, 60, L); if (t !== null) top = Math.min(top, t); } if (top === 99) top = 4.4;
        put(g, box(6.2, 1.9, len, I, 0, top + 0.6, zc)); put(g, box(6.6, 0.5, len + 0.8, D, 0, top - 0.1, zc));
        for (const sx of [-1, 1]) put(g, box(0.25, 2.1, len + 0.4, D, sx * 3.2, top + 0.6, zc));
        for (let i = 0; i < 20; i++) { const x = (i % 4 - 1.5) * 1.45, z = z0 + 1.6 + Math.floor(i / 4) * (len - 3.2) / 4; put(g, box(1.2, 0.18, 2.2, H2, x, top + 1.62, z)); put(g, box(1.2, 0.04, 0.12, RG, x, top + 1.73, z - 1.0)); }
        decal(g, 'hazard', 6.2, 0.5, 0, top + 0.95, z0 - 0.02, 0, Math.PI, 0, 0.95); }
      // Bugkanone in einer Verkleidung unter der Nase
      { const yb = surfY(g, 0, -30, -60, L); const y = (yb === null ? -3.4 : yb) - 0.1; const bl = mesh(new THREE.SphereGeometry(1, 12, 8), D, 0, y, -29); bl.scale.set(2.2, 1.6, 4.6); put(g, bl);
        put(g, cylZ(0.75, 0.9, 3.6, 12, I, 0, y - 0.3, -34.4)); put(g, cylZ(0.5, 0.55, 9, 10, D, 0, y - 0.3, -40.4)); put(g, cylZ(0.75, 0.75, 1.2, 10, D, 0, y - 0.3, -45.2)); for (let i = 0; i < 4; i++) put(g, box(1.6, 0.06, 0.06, RG, 0, y - 0.3 + 0.62, -37.2 + i * 1.6)); }
      // Panzerschürzen an den Rumpfseiten und Nahbereichsgeschütze
      for (const sx of [-1, 1]) { for (let i = 0; i < 7; i++) { const z = -24 + i * 7.5, x = surfX(g, 0.6, z, sx, L); if (x === null) continue; put(g, box(0.3, 2.4, 6.8, I, x + sx * 0.12, 0.6, z)); put(g, box(0.06, 0.12, 6.4, RG, x + sx * 0.3, 1.6, z)); }
        const xc = surfX(g, -2, -18, sx, L); if (xc !== null) { put(g, mesh(new THREE.SphereGeometry(0.9, 10, 8), H2, xc + sx * 0.4, -2, -18)); for (const dy of [-0.2, 0.2]) put(g, cylZ(0.09, 0.09, 2.2, 6, D, xc + sx * 0.5, -2 + dy, -19.2)); } }
      // Radarkuppel und Antennen vorn auf dem Dach
      { const t = surfY(g, 0, -22, 60, L); if (t !== null) { put(g, mesh(new THREE.SphereGeometry(1.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), H2, 0, t + 1.3, -31.5)); put(g, box(0.1, 1.6, 0.1, D, 1.2, t + 2, -24)); put(g, box(0.1, 2.2, 0.1, D, -1.2, t + 2.3, -23)); } }
      const eye = flames(g, [[-2.2, 2.6, -35.6], [2.2, 2.6, -35.6]], 0xff2a10, 1.2);
      const tip = flames(g, [[-34.6, 6.0, 7.6], [34.6, 6.0, 7.6]], 0xff3a1a, 1.4);
      void Y; m.ultFx = { anim: (t) => { flick(eye, t, 1); flick(tip, t, 0.6 + 0.4 * (Math.sin(t * 3) > 0 ? 1 : 0)); } };
    },
    /* Shroud: Seraphim's Judgement. Weißer Lack, blaue Frontscheibe, Lichtkanten; im Engelsmodus Flügel aus Licht und ein Heiligenschein */
    b2(m) {
      const g = m.group;
      repaint(g, (q) => isGlass(q) ? 0x3a8aff : lumOf(q) > 0.06 ? 0xeef2f6 : 0xc8ccd2);
      g.traverse((o) => { if (o.isMesh && o.material && isGlass(o.material)) { const q = o.material.clone(); q.color = new THREE.Color(0x3a9aff); if (q.emissive) q.emissive = new THREE.Color(0x1a5ad0); q.opacity = 0.85; o.material = q; } });
      for (const sx of [-1, 1]) put(g, box(31.2, 0.05, 0.12, UM.glow(0xbfe0ff, 0.8), sx * 13.1, 0.12, -1.2, 0, -sx * 0.61, 0));
      { const GD = lam(0xd8b860, { emissive: 0x3a2a08 }), L = hitList(g); for (const sx of [-1, 1]) { put(g, box(31.0, 0.08, 0.35, GD, sx * 13.1, 0.06, -0.95, 0, -sx * 0.61, 0)); const y = surfY(g, sx * 4, -2, 50, L); if (y !== null) for (let i = 0; i < 3; i++) put(g, box(0.9, 0.05, 0.12, UM.glow(0x6ab8ff, 0.9), sx * (3.2 + i * 0.4), y + 0.03, -4.6 + i * 0.35, 0, -sx * 0.61, 0)); }
        const yt = surfY(g, 0, 2, 50, L); if (yt !== null) decal(g, 'chev', 3.2, 1.6, 0, yt + 0.04, 3.4, -Math.PI / 2, 0, Math.PI / 2, 0.55); }
      const W = angelWings(26, 22); g.add(W); W.position.set(0, 0.5, 0);
      m.ultFx = { anim: (t, st) => { const a = st.mode === 'angel', c = st.cleanse || 0; W.visible = a || c > 0; if (W.visible) { W.scale.setScalar(1 + 0.04 * Math.sin(t * 2) + c * 1.5); W.children.forEach((q, i) => { if (q.isSprite) q.material.opacity = 0.5 + 0.4 * Math.sin(t * 3 + i) + c; }); } } };
    }
  };

  /* ---------- Cobra-Kampfhubschrauber (Huey mit „Done With This“-Paket): schmaler Tandemrumpf, Zweiblattrotor, Stummelflügel, Kinnkanone ---------- */
  function buildCobra() {   // AH-1Z Viper: schmaler Tandemrumpf, gestufte Kanzel, Triebwerke seitlich oben, Vierblattrotor
    const g = new THREE.Group(), body = lamD(0x434c3a), hi = lamD(0x4e5844), dark = lam(0x1c2024), metal = lam(0x6a7078), sand = lam(0x8a7f62), olive = lam(0x2e3528), RG = UM.glow(0xff7a2a, 0.9), white = lam(0xd8d8d0);
    const glass = new THREE.MeshLambertMaterial({ color: 0x4f7080, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
    const N = 2.4, ST = [[-6.0, 0.06, 0.06, 0.06, -0.2], [-5.6, 0.3, 0.3, 0.34, -0.2], [-4.8, 0.46, 0.46, 0.6, -0.14], [-3.0, 0.52, 0.56, 0.74, -0.06], [-1.0, 0.58, 0.64, 0.8, 0], [1.2, 0.6, 0.66, 0.78, 0], [2.8, 0.5, 0.58, 0.58, 0.06], [3.8, 0.36, 0.42, 0.34, 0.18]];
    g.add(seLoft(ST, 16, body, N, true));
    g.add(seLoft([[3.7, 0.36, 0.42, 0.34, 0.18], [7.2, 0.24, 0.3, 0.22, 0.34], [10.5, 0.16, 0.22, 0.14, 0.5]], 12, body, N));
    // gestufte Tandemkanzel: Schütze vorn tief, Pilot dahinter höher
    g.add(seLoft([[-4.95, 0.08, 0.04, 0.02, 0.32], [-4.5, 0.4, 0.3, 0.02, 0.36], [-3.6, 0.47, 0.44, 0.02, 0.42], [-2.85, 0.48, 0.46, 0.02, 0.45]], 10, glass, 2));
    g.add(seLoft([[-3.0, 0.46, 0.5, 0.02, 0.55], [-2.4, 0.5, 0.66, 0.02, 0.56], [-1.3, 0.5, 0.7, 0.02, 0.58], [-0.55, 0.38, 0.52, 0.02, 0.6]], 10, glass, 2));
    for (const [z, y, h] of [[-4.0, 0.62, 0.3], [-2.9, 0.82, 0.4], [-1.9, 1.15, 0.26]]) g.add(box(0.98, 0.05, 0.06, dark, 0, y, z));
    g.add(box(0.05, 0.05, 2.0, dark, 0, 0.9, -3.4)); g.add(box(0.05, 0.05, 2.0, dark, 0, 1.25, -1.6));
    // Rückenverkleidung mit Getriebe, Triebwerke links und rechts, Abgasrohre nach oben gebogen
    g.add(seLoft([[-0.9, 0.3, 0.16, 0.1, 0.62], [0.0, 0.5, 0.46, 0.1, 0.62], [2.6, 0.48, 0.42, 0.1, 0.62], [3.8, 0.18, 0.12, 0.1, 0.58]], 12, hi, 2.6));
    for (const sx of [-1, 1]) {
      g.add(cylZ(0.34, 0.36, 2.9, 12, hi, sx * 0.66, 0.82, 1.1)); g.add(cylZ(0.27, 0.27, 0.06, 12, dark, sx * 0.66, 0.82, -0.36));
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.7, 8), dark, sx * 0.78, 1.05, 2.85, 0.9, 0, -sx * 0.5));
      g.add(box(0.05, 0.42, 1.6, dark, sx * 1.0, 0.8, 1.0));                                   // Lüftungsgitter
    }
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.75, 8), dark, 0, 1.75, 0.3)); g.add(box(0.5, 0.3, 0.6, dark, 0, 1.25, 1.9));   // Mast, Störsender
    const rotor = rotorGroup(4, 6.7, 0.5, dark, 0.34, metal); rotor.position.set(0, 2.2, 0.3); g.add(rotor);
    for (let i = 0; i < 4; i++) { const t = box(0.3, 0.05, 0.5, lam(0xc9a227), 0, 0, 0); t.position.set(Math.cos(i * Math.PI / 2) * 6.85, 0, -Math.sin(i * Math.PI / 2) * 6.85); t.rotation.y = i * Math.PI / 2; rotor.add(t); }
    // Heck: gepfeilte Flosse, Höhenleitwerk mit Endscheiben, Bauchflosse, Vierblatt-Heckrotor rechts
    fin(g, 2.1, 1.6, 0.8, 0.14, 1.0, body, 0, 0.55, 9.8, 0); fin(g, 0.7, 0.9, 0.5, 0.1, 0.4, body, 0, 0.42, 10.0, Math.PI);
    wingPair(g, 1.1, 0.9, 0.7, 0.08, 0.1, 0, body, 0.2, 0.35, 7.4);
    for (const sx of [-1, 1]) g.add(box(0.06, 0.6, 0.8, body, sx * 1.3, 0.38, 7.45));
    const trotor = new THREE.Group(); trotor.position.set(0.34, 1.5, 10.3); for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.rotation.x = i * Math.PI / 2 + (i % 2) * 0.35; h.add(box(0.05, 1.15, 0.18, dark, 0, 0.6, 0)); trotor.add(h); } trotor.add(cylZ(0.1, 0.1, 0.2, 6, metal, 0, 0, 0)); g.add(trotor);
    // Stummelflügel mit Raketenkapsel innen, Hellfire außen, Sidewinder an der Spitze
    wingPair(g, 1.9, 1.15, 0.85, 0.16, 0.1, -0.12, body, 0.55, -0.12, 0.5);
    for (const sx of [-1, 1]) {
      const pod = new THREE.Group(); pod.position.set(sx * 1.35, -0.62, 0.5); g.add(pod); pod.add(box(0.08, 0.45, 0.5, dark, 0, 0.32, 0)); pod.add(cylZ(0.3, 0.3, 1.9, 12, sand, 0, 0, 0)); pod.add(cylZ(0.24, 0.24, 0.04, 12, dark, 0, 0, -0.96));
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; pod.add(mesh(new THREE.CircleGeometry(0.05, 6), dark, Math.cos(a) * 0.16, Math.sin(a) * 0.16, -0.99, 0, Math.PI, 0)); }
      g.add(box(0.1, 0.4, 1.6, dark, sx * 2.05, -0.42, 0.45));
      for (const [dx, dy] of [[-0.14, -0.72], [0.14, -0.72], [-0.14, -1.0], [0.14, -1.0]]) { const x = sx * 2.05 + dx; g.add(cylZ(0.085, 0.085, 1.6, 6, white, x, dy, 0.4)); g.add(mesh(new THREE.ConeGeometry(0.085, 0.22, 6), RG, x, dy, -0.5, -Math.PI / 2, 0, 0)); }
      g.add(cylZ(0.07, 0.07, 2.2, 6, white, sx * 2.5, -0.1, 0.4)); g.add(box(0.36, 0.02, 0.22, white, sx * 2.5, -0.1, 1.35)); g.add(box(0.02, 0.36, 0.22, white, sx * 2.5, -0.1, 1.35));
      // Kufen mit hochgezogener Spitze
      gearAdd(g, box(0.1, 0.1, 3.8, metal, sx * 0.9, -1.88, -0.1)); gearAdd(g, box(0.1, 0.1, 0.6, metal, sx * 0.9, -1.74, -2.22, 0.6, 0, 0));
      for (const z of [-1.3, 1.1]) gearAdd(g, box(0.08, 1.0, 0.1, metal, sx * 0.72, -1.38, z, 0, 0, sx * 0.26));
      g.add(box(0.12, 0.3, 0.5, dark, sx * 0.5, -0.65, 2.6));                                   // Täuschkörper
    }
    // Kinnkanone (3 Läufe) und Sensorkugel an der Nase
    const turret = new THREE.Group(); turret.position.set(0, -0.86, -4.4); g.add(turret);
    turret.add(mesh(new THREE.SphereGeometry(0.32, 10, 8), dark, 0, 0, 0)); turret.add(box(0.24, 0.24, 0.5, olive, 0, -0.05, -0.35));
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; turret.add(cylZ(0.04, 0.04, 1.4, 6, dark, Math.cos(a) * 0.07, -0.05 + Math.sin(a) * 0.07, -1.1)); }
    g.add(mesh(new THREE.SphereGeometry(0.3, 12, 10), olive, 0, -0.1, -5.95)); g.add(box(0.36, 0.42, 0.3, olive, 0, -0.1, -5.7));
    for (const sx of [-1, 1]) g.add(mesh(new THREE.CircleGeometry(0.1, 10), new THREE.MeshLambertMaterial({ color: 0x4a7aa0, emissive: 0x0a2030 }), sx * 0.1, -0.08, -6.24, 0, Math.PI, 0));
    g.add(box(0.03, 0.4, 0.03, dark, 0, 1.45, -1.0)); g.add(box(0.03, 0.03, 0.9, dark, 0.4, 0.3, -5.0));   // Antennen, Staurohr
    { const L = hitList(g); for (const sx of [-1, 1]) { const x = surfX(g, -0.3, -4.0, sx, L); if (x !== null) decal(g, 'shark', 1.5, 0.75, x + sx * 0.03, -0.3, -4.0, 0, sx * Math.PI / 2, 0, 1, sx < 0); } }
    decal(g, 'hazard', 0.9, 0.22, 0.12, 1.2, 10.25, 0, Math.PI / 2, 0, 0.9);
    const gun = new THREE.Group(); gun.visible = false; g.add(gun);
    return { group: g, turret, gunners: gun, props: [], rotors: [{ g: rotor, axis: 'y', w: 32 }, { g: trotor, axis: 'x', w: 60 }], propSpeed: 0, gearY: 1.95, afterburner: null, radius: 7, camDist: 26, camUp: 8, eye: [0, 1.0, -3.6] };
  }


  /* ---------- Raptor (Nighthawk mit „Next Gen“-Paket): F-22 in Low-Poly, aus wenigen facettierten Querschnitten ---------- */
  // Ringe gleicher Punktzahl hintereinander zu einer geschlossenen, flach schattierten Hülle verbinden
  function ringLoft(secs, mat) {
    const v = [], n = secs[0][1].length, P = (k, i) => { const [z, r] = secs[k]; return [r[i][0], r[i][1], z]; };
    const tri = (a, b, c) => v.push(...a, ...b, ...c);
    for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < n; i++) { const i2 = (i + 1) % n, a = P(k, i), b = P(k, i2), c = P(k + 1, i), d = P(k + 1, i2); tri(a, c, b); tri(b, c, d); }
    for (const [k, fl] of [[0, false], [secs.length - 1, true]]) { const r = secs[k][1], z = secs[k][0]; let cx = 0, cy = 0; for (const q of r) { cx += q[0] / n; cy += q[1] / n; } for (let i = 0; i < n; i++) { const a = [cx, cy, z], b = [r[i][0], r[i][1], z], c = [r[(i + 1) % n][0], r[(i + 1) % n][1], z]; if (fl) tri(a, b, c); else tri(a, c, b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
  }
  // Rumpfquerschnitt: oben, Schulter, Chine-Kante (breiteste Stelle, scharf), unten seitlich, Bauch – gespiegelt zu 8 Punkten
  const fsec = (z, top, sh, ch, lo, bot) => [z, [[0, top], [sh[0], sh[1]], [ch[0], ch[1]], [lo[0], lo[1]], [0, bot], [-lo[0], lo[1]], [-ch[0], ch[1]], [-sh[0], sh[1]]]];
  function plate(pts, y, th, mat) {   // flache Fläche (Flügel, Leitwerk) mit spitzer Kante: oben und unten je eine leicht geneigte Fläche
    const v = [], c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]), n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n];
      v.push(c[0], y + th, c[1], b[0], y, b[1], a[0], y, a[1]);   // oben
      v.push(c[0], y - th * 0.6, c[1], a[0], y, a[1], b[0], y, b[1]); }   // unten
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
  }
  function buildRaptor() {
    const g = new THREE.Group(), body = lamD(0x6c747c), dk = lamD(0x596068), edge = lamD(0x7e868e), dark = lam(0x1c2024), metal = lam(0x7a8086), noz = lam(0x3a3e42);
    const glass = new THREE.MeshLambertMaterial({ color: 0xb08a38, transparent: true, opacity: 0.82, side: THREE.DoubleSide, emissive: 0x241806, flatShading: true });
    // Rumpf: spitze Nase mit Chine, breiter flacher Mittelteil mit den Einlaufkanälen, schmaler werdendes Heck
    g.add(ringLoft([
      fsec(-9.2, 0.02, [0.02, 0.01], [0.05, -0.02], [0.02, -0.04], -0.05),
      fsec(-8.1, 0.38, [0.3, 0.3], [0.58, -0.02], [0.32, -0.28], -0.36),
      fsec(-6.8, 0.68, [0.5, 0.56], [0.92, 0.0], [0.56, -0.42], -0.52),
      fsec(-5.0, 0.84, [0.68, 0.7], [1.25, 0.04], [0.78, -0.52], -0.6),
      fsec(-3.5, 0.86, [0.8, 0.72], [1.36, 0.06], [0.86, -0.53], -0.63),   // dahinter springt der Rumpf zu den Einläufen auf
      fsec(-3.4, 0.86, [0.86, 0.72], [2.1, 0.14], [1.9, -0.52], -0.64),
      fsec(0.0, 0.82, [1.15, 0.66], [2.4, 0.14], [2.15, -0.58], -0.7),
      fsec(4.2, 0.72, [1.25, 0.6], [2.3, 0.14], [2.0, -0.54], -0.64),
      fsec(7.2, 0.56, [1.32, 0.5], [1.9, 0.08], [1.7, -0.44], -0.54),
      fsec(8.9, 0.44, [1.38, 0.42], [1.62, 0.04], [1.48, -0.38], -0.44)], body));
    // Rückengrat zwischen den Triebwerken
    g.add(ringLoft([[-3.0, [[0, 0.86], [0.4, 0.8], [-0.4, 0.8]]], [3.0, [[0, 1.0], [0.5, 0.78], [-0.5, 0.78]]], [8.6, [[0, 0.6], [0.3, 0.46], [-0.3, 0.46]]]], dk));
    // Haube: einteilig, goldgetönt, facettiert
    const cs = (z, t, w, b) => [z, [[0, t], [w * 0.75, t - 0.12], [w, b], [-w, b], [-w * 0.75, t - 0.12]]];
    g.add(ringLoft([cs(-7.3, 0.66, 0.06, 0.64), cs(-6.5, 1.08, 0.42, 0.66), cs(-5.5, 1.3, 0.56, 0.74), cs(-4.5, 1.22, 0.5, 0.8), cs(-3.6, 0.92, 0.18, 0.84)], glass));
    g.add(box(1.04, 0.07, 0.1, dark, 0, 0.78, -3.62));   // Haubenkante hinten
    for (const sx of [-1, 1]) {
      // Caret-Einlauf: schräg gestellte dunkle Öffnung vor der Rumpfverbreiterung
      { const sh = new THREE.Shape(); sh.moveTo(1.38, 0.05); sh.lineTo(2.06, 0.12); sh.lineTo(1.86, -0.5); sh.lineTo(0.9, -0.5); sh.closePath();   // Einlauföffnung, genau in der Stufe
        const geo = new THREE.ShapeGeometry(sh); if (sx < 0) geo.scale(-1, 1, 1); const inl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x0c0e10, side: THREE.DoubleSide })); inl.position.z = -3.47; g.add(inl); }
      g.add(box(0.07, 0.68, 0.7, edge, sx * 2.08, -0.19, -3.1, 0, sx * -0.12, 0));   // Einlauflippe außen
      // Rautenflügel: Vorderkante ~42° gepfeilt, Hinterkante nach vorn
      g.add(plate([[sx * 2.0, -2.6], [sx * 6.85, 2.7], [sx * 6.85, 4.0], [sx * 2.0, 5.8]], 0.12, 0.14, body));
      g.add(box(0.1, 0.06, 1.3, edge, sx * 6.86, 0.12, 3.35));                       // Randbogen
      g.add(box(3.1, 0.03, 0.08, dark, sx * 4.5, 0.17, 4.6, 0, sx * 0.31, 0));        // Klappenlinie
      // Höhenleitwerk: ebenfalls Raute, mit der Kerbe am Rumpf
      g.add(plate([[sx * 1.7, 6.2], [sx * 4.55, 8.7], [sx * 4.55, 9.6], [sx * 2.4, 9.9], [sx * 1.7, 9.7]], 0.02, 0.09, body));
      // Seitenleitwerk: um 28° nach außen gekippt
      { const fg = new THREE.Group(); fg.position.set(sx * 1.45, 0.5, 0); fg.rotation.z = -sx * 0.49;
        const sh = new THREE.Shape(); sh.moveTo(4.6, 0); sh.lineTo(6.9, 2.7); sh.lineTo(8.1, 2.7); sh.lineTo(8.7, 0); sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(0.06, 0, 0);
        const fm = new THREE.Mesh(geo, body); fg.add(fm); fg.add(box(0.13, 0.08, 1.25, edge, 0, 2.7, 7.5)); g.add(fg); }
      // 2D-Schubdüse: kastenförmig, Klappen oben und unten
      g.add(box(1.2, 0.86, 1.2, noz, sx * 0.78, -0.02, 9.4)); g.add(box(0.96, 0.6, 0.08, dark, sx * 0.78, -0.02, 10.02));
      g.add(box(1.16, 0.07, 0.62, metal, sx * 0.78, 0.36, 10.2, 0.14, 0, 0)); g.add(box(1.16, 0.07, 0.62, metal, sx * 0.78, -0.4, 10.2, -0.14, 0, 0));
      // Waffenschacht-Fugen, Fahrwerksklappen-Linien
      g.add(box(0.04, 0.03, 4.4, dark, sx * 0.7, -0.66, 0.6)); g.add(box(0.04, 0.03, 2.2, dark, sx * 2.05, -0.56, -1.4));
    }
    g.add(box(0.05, 0.03, 4.4, dark, 0, -0.71, 0.6));
    const abm = new THREE.Group(); for (const sx of [-1, 1]) { const sp = glowSprite(0xffa050, 3.0); sp.position.set(sx * 0.78, 0, 10.5); abm.add(sp); } abm.visible = false; g.add(abm);
    // Fahrwerk: Bugrad unter dem Cockpit, Hauptfahrwerk in den Einlaufkanälen
    gearAdd(g, box(0.12, 1.5, 0.12, metal, 0, -1.25, -6.0)); gearAdd(g, wheel(0.3, 0.2, dark, 0, -1.9, -6.0)); gearAdd(g, box(0.05, 0.8, 1.2, body, 0.26, -0.95, -6.0));
    for (const sx of [-1, 1]) { gearAdd(g, box(0.14, 1.4, 0.14, metal, sx * 1.6, -1.2, 2.0)); gearAdd(g, wheel(0.42, 0.28, dark, sx * 1.6, -1.78, 2.0)); gearAdd(g, box(0.05, 0.9, 1.6, body, sx * 2.05, -1.0, 2.0)); }
    return { group: g, props: [], propSpeed: 0, gearY: 2.2, afterburner: abm, radius: 10, camDist: 34, camUp: 9, eye: [0, 1.12, -5.4] };
  }


  const SWAP = { huey: buildCobra, stealth: buildRaptor };
  const CAMO = { biplane: [[0xf4f4f4, 0xc4c4c4, 0x9a9a9a], 'blob'], courier: [[0xf4f4f4, 0xcccccc, 0xa4a4a4, 0x8a8a8a], 'blob'], huey: [[0xf0f0f0, 0xa8a8a8, 0xcacaca], 'split'] };   // Helligkeit, wird mit dem Lack multipliziert: die Farbe bleibt
  function ultLook(key, m) {
    if (SWAP[key]) m = SWAP[key]();
    if (LOOK[key]) LOOK[key](m);
    { const bb = new THREE.Box3().setFromObject(m.group), sz = bb.getSize(new THREE.Vector3()), tile = Math.max(2, Math.min(14, Math.max(sz.x, sz.z) / 5)), cm = CAMO[key];
      detailize(m.group, tile, cm ? camoTex(cm[0], 7 + key.length, cm[1]) : null, cm ? (o) => !o.userData.ultKeep && lumOf(o.material) > 0.1 : null); }
    // Reifen: eigenes Gummi mit Profil statt Tarnmuster/Rumpfstruktur
    { const ty = []; m.group.traverse((o) => { if (o.isMesh && o.userData.tyre && o.material && !o.material.isMeshBasicMaterial) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); ty.push([o, o.geometry.boundingBox.max.y]); } });
      for (const [o, r] of ty) { const hub = ty.some(([q, r2]) => q !== o && q.parent === o.parent && r2 > r + 0.02 && q.position.distanceTo(o.position) < 0.05);   // Felge in einem größeren Reifen
        o.material = hub ? hubMat() : tyreMat(); } }
    if (!m.ultFx) m.ultFx = { anim: () => {} };
    m.ult = key; return m;
  }

  return { buildA10, buildConcorde, buildBizjet, buildChinook, buildV280, buildTu160, buildU2, buildJu52, buildRefinery, refineryHit, buildLighthouse, buildDam, buildQuarry, buildTrack, buildBoxcar, buildFishingBoat, buildTanker, buildContainerShip, buildMegastructure, buildBattleship, buildDestroyer, MEGA_OFF, MEGA_HALF, buildPlatform, buildTiger, buildHuey, buildCessna, buildTurboprop, buildGunship, buildGalaxy, buildB2, buildBlackhawk, buildAirship, buildSR71, buildWyvern, buildWreck, buildProp, buildBiplane, buildStealth, buildJet, buildBomber, buildAirport, buildTarget, gunnerFig, buildCreature, buildShrieker, RUNWAY_LEN, RUNWAY_W, glowSprite, ultLook, buildCobra, buildRaptor };
})();
