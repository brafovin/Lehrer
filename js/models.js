'use strict';
/* FLEW BY – Low-Poly-Modelle: Flugzeuge, Flughäfen, Ziele, das Wesen */
const Models = (function () {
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
    const g = new THREE.CylinderGeometry(r, r, w, 8); g.rotateZ(Math.PI / 2);
    return mesh(g, mat, x, y, z);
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
  function buildProp() {
    const g = new THREE.Group();
    const body = lam(0x55624f), dark = lam(0x2a2f34), glass = lam(0x9fc4dc, { transparent: true, opacity: 0.65 }), accent = lam(0xc4b050), under = lam(0x7d877c);
    g.add(cylZ(1.15, 0.45, 9.5, 8, body, 0, 0, 0.5));
    g.add(cylZ(1.4, 1.25, 2.4, 8, dark, 0, 0, -4.5));
    g.add(cylZ(1.46, 1.46, 0.4, 8, accent, 0, 0, -5.55));
    const sp = new THREE.ConeGeometry(0.55, 1.2, 6); sp.rotateX(-Math.PI / 2);
    g.add(mesh(sp, dark, 0, 0, -6.1));
    const prop = propeller(4, 3.4, dark); prop.position.set(0, 0, -5.9); g.add(prop);
    // Flügel
    g.add(box(7.8, 0.34, 3.4, body, 4.0, -0.4, -0.3, 0, 0, 0.05));
    g.add(box(7.8, 0.34, 3.4, body, -4.0, -0.4, -0.3, 0, 0, -0.05));
    g.add(box(8, 0.12, 1.2, under, 4.0, -0.62, -0.3, 0, 0, 0.05));
    g.add(box(8, 0.12, 1.2, under, -4.0, -0.62, -0.3, 0, 0, -0.05));
    g.add(box(0.5, 0.36, 3.4, accent, 7.8, -0.1, -0.3, 0, 0, 0.05));
    g.add(box(0.5, 0.36, 3.4, accent, -7.8, -0.1, -0.3, 0, 0, -0.05));
    // Leitwerk
    g.add(box(5.2, 0.22, 1.7, body, 0, 0.2, 4.7));
    g.add(box(0.24, 2.6, 2.0, body, 0, 1.5, 4.8, 0.28, 0, 0));
    g.add(box(0.26, 1.2, 0.7, accent, 0, 2.2, 5.7, 0.28, 0, 0));
    // Kanzel
    const can = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), glass);
    can.scale.set(0.8, 0.75, 1.8); can.position.set(0, 0.95, 0.2); g.add(can);
    // Fahrwerk
    for (const s of [-1, 1]) {
      g.add(box(0.16, 1.3, 0.2, dark, s * 1.7, -1.0, -0.6));
      g.add(wheel(0.55, 0.34, dark, s * 1.7, -1.55, -0.6));
    }
    g.add(box(0.12, 0.7, 0.12, dark, 0, -0.6, 5.0));
    g.add(wheel(0.25, 0.18, dark, 0, -1.0, 5.0));
    {
      const white = lam(0xdadfe2), rnd = lam(0x2d4a7a);
      for (const z of [3.0, 3.5, 4.0]) { const r = 1.15 - (z + 4.25) / 9.5 * 0.7 + 0.03; g.add(cylZ(r, r, 0.3, 8, white, 0, 0, z)); }
      for (const sx of [-1, 1]) {
        const d = new THREE.CylinderGeometry(1.0, 1.0, 0.05, 10); const m = mesh(d, rnd, sx * 5.6, -0.2, -0.3); g.add(m);
        g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.07, 10), white, sx * 5.6, -0.2, -0.3));
        g.add(box(0.25, 0.25, 0.6, dark, sx * 1.38, -0.15, -4.1));
        g.add(cylZ(0.26, 0.2, 1.7, 6, dark, sx * 2.7, -0.95, -0.4));
        g.add(box(0.1, 0.35, 0.3, dark, sx * 2.7, -0.75, -0.4));
        g.add(box(0.3, 0.1, 0.4, bas(0xfff0b0), sx * 3.3, -0.35, -1.9));
        g.add(cylZ(0.07, 0.07, 1.4, 4, dark, sx * 3.9, -0.45, -1.6));
      }
      g.add(cylZ(0.42, 0.3, 3.2, 7, under, 0, -1.05, -0.4)); g.add(box(0.15, 0.4, 0.6, dark, 0, -0.75, -0.4));
      g.add(box(0.04, 1.0, 0.04, dark, 0, 1.5, 1.8));
      g.add(box(0.6, 0.5, 0.9, dark, 0, 0.9, -1.5, 0.3, 0, 0));
    }
    return { group: g, props: [prop], propSpeed: 38, gearY: 2.1, afterburner: null, radius: 8, camDist: 24, camUp: 7, eye: [0, 1.5, -1.5] };
  }

  /* ---------- Jet (Phantom-artig) ---------- */
  function buildJet() {
    const g = new THREE.Group();
    const body = lam(0x8c949c), dark = lam(0x30353b), olive = lam(0x5d6b5a), glass = lam(0xa6c8de, { transparent: true, opacity: 0.7 });
    g.add(box(2.3, 2.1, 12, body, 0, 0, 0.5));
    const nose = new THREE.ConeGeometry(1.15, 5.5, 6); nose.rotateX(-Math.PI / 2);
    g.add(mesh(nose, dark, 0, 0.1, -8.2));
    g.add(box(2.4, 1.2, 4, olive, 0, 1.05, 3));
    // Lufteinlässe
    g.add(box(1.5, 1.9, 4.2, body, 1.9, -0.2, -1.5, 0, 0, 0));
    g.add(box(1.5, 1.9, 4.2, body, -1.9, -0.2, -1.5, 0, 0, 0));
    g.add(box(1.2, 1.5, 0.3, dark, 1.9, -0.2, -3.7));
    g.add(box(1.2, 1.5, 0.3, dark, -1.9, -0.2, -3.7));
    // Pfeilflügel
    g.add(box(6.8, 0.3, 4.0, body, 4.6, -0.5, 1.6, 0, -0.52, 0));
    g.add(box(6.8, 0.3, 4.0, body, -4.6, -0.5, 1.6, 0, 0.52, 0));
    g.add(box(3.2, 0.26, 2.8, olive, 8.4, 0.35, 3.9, 0, -0.5, 0.55));
    g.add(box(3.2, 0.26, 2.8, olive, -8.4, 0.35, 3.9, 0, 0.5, -0.55));
    // Höhenleitwerk mit Neigung
    g.add(box(3.6, 0.24, 2.2, body, 3.3, -0.2, 7.2, 0, -0.35, -0.5));
    g.add(box(3.6, 0.24, 2.2, body, -3.3, -0.2, 7.2, 0, 0.35, 0.5));
    // Seitenleitwerk
    g.add(box(0.3, 3.4, 3.4, body, 0, 2.5, 6.2, 0.38, 0, 0));
    g.add(box(0.34, 0.8, 1.0, dark, 0, 4.3, 7.4, 0.38, 0, 0));
    // Triebwerke
    for (const s of [-1, 1]) {
      g.add(cylZ(0.78, 0.7, 2.6, 8, dark, s * 0.7, -0.2, 7.2));
      g.add(cylZ(0.5, 0.5, 0.2, 8, bas(0xff7a28), s * 0.7, -0.2, 8.5));
    }
    // Kanzel
    const can = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), glass);
    can.scale.set(0.85, 0.7, 2.7); can.position.set(0, 1.35, -2.6); g.add(can);
    // Raketen unter den Flügeln
    for (const s of [-1, 1]) {
      const m = cylZ(0.28, 0.28, 3.6, 6, lam(0xd8dde0), s * 3.6, -1.0, 0.8); g.add(m);
    }
    // Fahrwerk
    for (const s of [-1, 1]) { g.add(box(0.2, 1.3, 0.2, dark, s * 1.4, -1.5, 2)); g.add(wheel(0.6, 0.4, dark, s * 1.4, -2.2, 2)); }
    g.add(box(0.2, 1.2, 0.2, dark, 0, -1.4, -4)); g.add(wheel(0.45, 0.3, dark, 0, -2.0, -4));
    // Nachbrenner
    const ab = new THREE.ConeGeometry(0.6, 4, 6); ab.rotateX(Math.PI / 2);
    const abm = new THREE.Group();
    for (const s of [-1, 1]) abm.add(mesh(ab, bas(0xffa040, { transparent: true, opacity: 0.8, fog: false }), s * 0.7, -0.2, 10.3));
    abm.visible = false; g.add(abm);
    {
      const star = lam(0x2d4a7a), rd = lam(0xb23030), lt = lam(0xc4cad0);
      g.add(cylZ(0.05, 0.05, 1.8, 4, dark, 0, 0.1, -11.4));
      g.add(cylZ(0.44, 0.34, 4.2, 6, lt, 0, -1.45, 1.6)); g.add(box(0.2, 0.4, 1.0, dark, 0, -1.1, 1.6));
      for (const sx of [-1, 1]) {
        g.add(box(2.6, 0.04, 1.8, olive, sx * 4.7, -0.33, 1.6, 0, sx * 0.52, 0));
        g.add(box(1.7, 2.1, 0.3, lt, sx * 1.9, -0.2, -3.45));
        g.add(cylZ(0.9, 0.78, 0.3, 8, dark, sx * 0.7, -0.2, 6.3));
        g.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 8), star, sx * 4.2, -0.32, 1.0));
        g.add(box(0.12, 0.7, 1.6, rd, sx * 7.3, 0.9, 4.0, 0, 0, sx * -0.55));
        g.add(box(0.14, 0.14, 1.1, dark, sx * 3.6, -0.75, -0.9));
      }
      g.add(box(0.5, 0.5, 0.5, bas(0xff2a1a, { fog: false }), 0, 4.55, 7.6));
      g.add(box(0.36, 1.8, 2.2, star, 0, 3.1, 6.7, 0.38, 0, 0));
      g.add(box(1.2, 0.22, 3.4, dark, 0, 1.0, 2.5));
    }
    return { group: g, props: [], propSpeed: 0, gearY: 2.8, afterburner: abm, radius: 10, camDist: 34, camUp: 9, eye: [0, 1.9, -4] };
  }

  /* ---------- Bomber (B-17-artig) ---------- */
  function buildBomber() {
    const g = new THREE.Group();
    const body = lam(0x7d8575), dark = lam(0x2a2f34), glass = lam(0xa6c8de, { transparent: true, opacity: 0.7 }), under = lam(0xa4acb0), accent = lam(0x4e5a45);
    g.add(cylZ(1.5, 0.7, 20, 8, body, 0, 0, 0));
    g.add(cylZ(1.5, 1.9, 5, 8, under, 0, -0.1, -4.5));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), glass); nose.scale.set(1, 0.9, 1.3); nose.position.set(0, -0.1, -8.6); g.add(nose);
    const top = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), glass); top.scale.set(1, 0.8, 1.8); top.position.set(0, 1.7, -5.5); g.add(top);
    // Flügel
    g.add(box(15.5, 0.8, 5.6, body, 8.2, -0.3, -0.6, 0, 0, 0.03));
    g.add(box(15.5, 0.8, 5.6, body, -8.2, -0.3, -0.6, 0, 0, -0.03));
    g.add(box(1.2, 0.5, 5.6, accent, 16.2, 0.2, -0.6, 0, 0, 0.03));
    g.add(box(1.2, 0.5, 5.6, accent, -16.2, 0.2, -0.6, 0, 0, -0.03));
    // vier Motoren
    const props = [];
    for (const x of [-11, -5.5, 5.5, 11]) {
      g.add(cylZ(0.95, 0.8, 4, 8, dark, x, -0.55, -3.2));
      g.add(cylZ(1.0, 1.0, 0.3, 8, accent, x, -0.55, -5.2));
      const p = propeller(3, 3.2, dark, 0.44); p.position.set(x, -0.55, -5.5); g.add(p); props.push(p);
      g.add(box(0.18, 1.6, 0.2, dark, x, -1.8, -2.2));
      g.add(wheel(0.85, 0.5, dark, x, -2.6, -2.2));
    }
    // Leitwerk
    g.add(box(12, 0.45, 3.2, body, 0, 0.4, 9.2));
    g.add(box(0.5, 6.6, 4.6, body, 0, 3.8, 9.5, 0.2, 0, 0));
    g.add(box(0.55, 1.2, 1.4, accent, 0, 7.2, 10.2, 0.2, 0, 0));
    // Geschütze
    g.add(mesh(new THREE.SphereGeometry(0.8, 6, 5), dark, 0, -1.8, -1.0));
    g.add(mesh(new THREE.SphereGeometry(0.9, 6, 5), glass, 0, 1.4, 4.2));
    const tg = new THREE.ConeGeometry(0.5, 2.2, 5); tg.rotateX(Math.PI / 2);
    g.add(mesh(tg, dark, 0, 0.2, 11.4));
    // Heckrad
    g.add(box(0.14, 0.9, 0.14, dark, 0, -0.8, 9.5)); g.add(wheel(0.4, 0.22, dark, 0, -1.4, 9.5));
    {
      const star = lam(0x2d4a7a), white = lam(0xdfe3e6), yellow = lam(0xc9a43a);
      g.add(box(1.5, 0.06, 5.4, dark, 0, -1.55, 1.2));
      g.add(box(0.58, 1.3, 4.7, yellow, 0, 4.3, 9.55, 0.2, 0, 0));
      for (const sx of [-1, 1]) {
        g.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 10), star, sx * 8.5, 0.15, -0.6));
        g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 10).rotateZ(Math.PI / 2), star, sx * 1.55, 0.2, 3.2));
        g.add(box(0.12, 0.6, 1.0, dark, sx * 1.45, 0.5, 5.2));
        g.add(box(0.1, 0.5, 0.8, glass, sx * 1.4, 0.6, -2.2));
        g.add(box(0.1, 0.5, 0.8, glass, sx * 1.4, 0.6, -3.6));
        g.add(cylZ(0.1, 0.1, 1.6, 4, dark, sx * 0.5, -0.1, -10.2));
      }
      for (const x of [-11, -5.5, 5.5, 11]) {
        g.add(cylZ(1.12, 1.12, 0.35, 8, under, x, -0.55, -4.8));
        g.add(box(0.7, 0.18, 1.2, dark, x, -1.2, -2.6));
        const sp = new THREE.ConeGeometry(0.55, 1.2, 6); sp.rotateX(-Math.PI / 2); g.add(mesh(sp, dark, x, -0.55, -6.2));
      }
      g.add(cylZ(0.12, 0.12, 2.4, 4, dark, 0.7, 1.9, -6.6));
    }
    return { group: g, props, propSpeed: 30, gearY: 3.45, afterburner: null, radius: 17, camDist: 55, camUp: 14, eye: [0, 1.4, -8] };
  }

  /* ---------- Doppeldecker ---------- */
  function buildBiplane() {
    const g = new THREE.Group();
    const wood = lam(0x6b5038), fabric = lam(0xb9ad84), red = lam(0x8a3030), dark = lam(0x2a2f34), glass = lam(0x9fc4dc, { transparent: true, opacity: 0.6 });
    g.add(cylZ(0.95, 0.32, 8.4, 6, wood, 0, 0, 0.4));
    g.add(cylZ(1.15, 1.02, 1.9, 8, dark, 0, 0, -4.2));
    const prop = propeller(2, 3.0, dark, 0.4); prop.position.set(0, 0, -5.3); g.add(prop);
    g.add(box(13, 0.22, 2.5, fabric, 0, 1.95, -0.9));
    g.add(box(12, 0.22, 2.3, fabric, 0, -0.55, -0.7));
    g.add(box(0.5, 0.26, 2.5, red, 6.4, 1.95, -0.9)); g.add(box(0.5, 0.26, 2.5, red, -6.4, 1.95, -0.9));
    g.add(box(0.5, 0.26, 2.3, red, 5.9, -0.55, -0.7)); g.add(box(0.5, 0.26, 2.3, red, -5.9, -0.55, -0.7));
    for (const x of [-3.4, 3.4, -5.6, 5.6]) g.add(box(0.12, 2.6, 0.14, dark, x, 0.7, -0.8, 0, 0, x > 0 ? 0.05 : -0.05));
    for (const x of [-0.9, 0.9]) g.add(box(0.1, 1.6, 0.1, dark, x, 1.3, -1.6, 0, 0, x > 0 ? -0.35 : 0.35));
    g.add(box(4.2, 0.18, 1.4, fabric, 0, 0.25, 4.3));
    g.add(box(0.18, 1.9, 1.6, red, 0, 1.2, 4.5, 0.2, 0, 0));
    g.add(box(0.9, 0.4, 1.5, dark, 0, 0.85, 0.5));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), glass); head.position.set(0, 1.25, 0.5); g.add(head);
    for (const x of [-0.45, 0.45]) g.add(cylZ(0.09, 0.09, 2.2, 5, dark, x, 1.0, -3.7));
    for (const s of [-1, 1]) { g.add(box(0.14, 1.5, 0.14, dark, s * 1.2, -1.0, -1.3, 0, 0, s * 0.2)); g.add(wheel(0.6, 0.25, dark, s * 1.3, -1.5, -1.3)); }
    g.add(box(0.1, 0.6, 0.1, dark, 0, -0.5, 4.7));
    {
      const tan = lam(0xd2c79a), rd = lam(0x9a2f2f);
      for (const sx of [-1, 1]) {
        g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 10), rd, sx * 4.4, 2.1, -0.9));
        g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), tan, sx * 4.4, 2.11, -0.9));
        g.add(cylZ(0.1, 0.1, 2.0, 5, dark, sx * 1.05, 0.1, -3.2));
        g.add(box(0.04, 3.0, 0.04, dark, sx * 4.5, 0.7, -0.8, 0.0, 0, sx * 0.28));
        g.add(box(0.04, 3.0, 0.04, dark, sx * 4.5, 0.7, -0.8, 0.0, 0, -sx * 0.28));
        g.add(box(0.04, 2.2, 0.04, dark, sx * 1.2, 0.3, 4.3, 0, 0, sx * 0.4));
      }
      g.add(box(1.1, 0.5, 1.5, wood, 0, 2.35, -0.9));
      g.add(box(0.8, 0.35, 0.06, glass, 0, 1.15, -0.45, -0.4, 0, 0));
      g.add(cylZ(1.05, 1.05, 0.25, 8, rd, 0, 0, -3.4));
      g.add(box(0.1, 0.1, 0.9, dark, 0, -0.5, 5.2));
    }
    return { group: g, props: [prop], propSpeed: 46, gearY: 2.1, afterburner: null, radius: 7, camDist: 22, camUp: 6, eye: [0, 1.5, -0.6] };
  }

  /* ---------- Tarnkappenflugzeug (F-117-artig) ---------- */
  function buildStealth() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x25292f, flatShading: true, side: THREE.DoubleSide });
    const dark = lam(0x131518);
    const Pn = [[0, -9], [6.8, 2], [3.4, 6.2], [1.7, 4], [0, 6.4], [-1.7, 4], [-3.4, 6.2], [-6.8, 2]];
    const A = [0, 1.5, -2], B = [0, -0.7, -2], v = [];
    for (let i = 0; i < Pn.length; i++) {
      const p = Pn[i], q = Pn[(i + 1) % Pn.length];
      v.push(...A, p[0], 0, p[1], q[0], 0, q[1]);
      v.push(...B, q[0], 0, q[1], p[0], 0, p[1]);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat));
    g.add(box(1.5, 0.5, 2.4, dark, 0, 1.15, -3.2, 0.2, 0, 0));
    g.add(box(0.15, 3, 2.2, mat, 1.9, 1.7, 4.6, 0.25, 0, -0.55));
    g.add(box(0.15, 3, 2.2, mat, -1.9, 1.7, 4.6, 0.25, 0, 0.55));
    g.add(box(2.6, 0.3, 0.5, dark, 0, 0.1, 6.4));
    for (const s of [-1, 1]) { g.add(box(0.14, 1.3, 0.14, dark, s * 1.5, -0.9, 0.5)); g.add(wheel(0.5, 0.3, dark, s * 1.5, -1.5, 0.5)); }
    g.add(box(0.12, 1.1, 0.12, dark, 0, -0.8, -4.5)); g.add(wheel(0.4, 0.25, dark, 0, -1.4, -4.5));
    {
      const edge = lam(0x3a4047), glass = lam(0x10151a, { transparent: true, opacity: 0.85 });
      g.add(box(1.2, 0.4, 1.7, glass, 0, 1.55, -2.7, 0.35, 0, 0));
      g.add(cylZ(0.04, 0.04, 2.2, 4, dark, 0, 0.2, -10.2));
      for (let i = -3; i <= 3; i++) g.add(box(0.5, 0.06, 0.1, dark, i * 0.7, 0.95 - Math.abs(i) * 0.08, 1.8));
      for (const sx of [-1, 1]) {
        g.add(box(3.8, 0.08, 0.35, edge, sx * 3.4, 0.05, -3.8, 0, sx * -1.12, 0));
        g.add(box(0.8, 0.06, 1.2, dark, sx * 1.6, -0.55, 0.9));
        g.add(box(0.2, 0.2, 0.2, bas(sx > 0 ? 0x30ff60 : 0xff3030, { fog: false }), sx * 6.4, 0.1, 2.0));
      }
      g.add(box(2.2, 0.1, 0.8, dark, 0, 0.8, 4.2));
    }
    return { group: g, props: [], propSpeed: 0, gearY: 2.0, afterburner: null, radius: 8, camDist: 30, camUp: 8, eye: [0, 1.5, -3.5] };
  }

  /* ---------- Flughafen ---------- */
  let glowTex = null;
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
  function runwayTexture() {
    if (runwayTex) return runwayTex;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#2a2f37'; x.fillRect(0, 0, 1024, 96);
    for (let i = 0; i < 1400; i++) { x.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * 0.1) + ')'; x.fillRect(Math.random() * 1024, Math.random() * 96, 2 + Math.random() * 6, 2 + Math.random() * 3); }
    x.fillStyle = '#d7dde3';
    x.fillRect(0, 4, 1024, 3); x.fillRect(0, 89, 1024, 3);
    for (let i = 0; i < 12; i++) x.fillRect(120 + i * 70, 45, 38, 6);
    for (let i = 0; i < 8; i++) { x.fillRect(14, 12 + i * 10, 56, 5); x.fillRect(954, 12 + i * 10, 56, 5); }
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(235,242,250,' + (0.15 + Math.random() * 0.3) + ')'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 96, 20 + Math.random() * 60, 5 + Math.random() * 12, 0, 0, 6.3); x.fill(); }
    runwayTex = new THREE.CanvasTexture(c);
    return runwayTex;
  }
  const RUNWAY_LEN = 1000, RUNWAY_W = 56;
  function buildAirport(ap) {
    const g = new THREE.Group();
    g.position.set(ap.x, ap.h, ap.z);
    const inner = new THREE.Group(); inner.rotation.y = ap.ang; g.add(inner);
    const maw = ap.mimic === 'maw';
    let rwL = null, rwR = null, mawG = null;
    if (!maw) {
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY_LEN, RUNWAY_W), new THREE.MeshLambertMaterial({ map: runwayTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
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
        t.rotation.z = (s > 0 ? 1 : -1) * 0.0; mawG.add(t);
      }
      const rg = glowSprite(0xff2010, 300); rg.position.y = 8; mawG.add(rg);
      inner.add(mawG);
    }
    // Randfeuer
    const sides = ap.mimic ? [(ap.x + ap.z) % 2 > 1 ? 1 : -1] : [-1, 1];
    const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), bas(0xffe0aa, { fog: false }), 52);
    const d = new THREE.Object3D(); let n = 0;
    for (let i = 0; i <= 25; i++) for (const s of sides) {
      d.position.set(-RUNWAY_LEN / 2 + i * (RUNWAY_LEN / 25), 0.9, s * (RUNWAY_W / 2 + 2)); d.updateMatrix(); lights.setMatrixAt(n++, d.matrix);
    }
    lights.count = n; lights.frustumCulled = false; inner.add(lights);
    // Gebäude
    const wall = lam(0x59636d), roof = lam(0xcfd8e0), tw = lam(0x6b747d), woodDark = lam(0x30343a);
    function hangar(x, z, w) {
      const h = new THREE.Group();
      h.add(box(w, 14, 36, wall, 0, 7, 0));
      const arch = new THREE.CylinderGeometry(18, 18, w, 6, 1, false, 0, Math.PI); arch.rotateZ(Math.PI / 2); arch.rotateY(Math.PI / 2);
      h.add(mesh(arch, roof, 0, 14, 0));
      h.add(box(w * 0.7, 10, 0.5, woodDark, 0, 5, 18.2));
      h.position.set(x, 0, z); return h;
    }
    inner.add(hangar(-190, 130, 50)); inner.add(hangar(-90, 130, 40));
    // Tower
    const tower = new THREE.Group();
    tower.add(box(8, 26, 8, tw, 0, 13, 0));
    tower.add(box(15, 7, 15, lam(0x3c444c), 0, 29, 0));
    const win = bas(0xffc878, { fog: false });
    for (const [wx, wz, ry] of [[0, 7.7, 0], [0, -7.7, 0], [7.7, 0, 1.57], [-7.7, 0, 1.57]]) tower.add(box(11, 4, 0.5, win, wx, 29, wz, 0, ry, 0));
    tower.add(box(17, 1.4, 17, roof, 0, 33.2, 0));
    tower.position.set(40, 0, 120); inner.add(tower);
    // Mast mit rotem Blinklicht
    const mast = box(1, 60, 1, lam(0x8a929a), 150, 30, 130); inner.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(2, 6, 5), bas(0xff2a1a, { fog: false })); beacon.position.set(150, 62, 130); inner.add(beacon);
    const bglow = glowSprite(0xff3322, 150); bglow.position.copy(beacon.position); inner.add(bglow);
    // warmes Licht der Tower-Fenster, weithin sichtbar
    const tglow = glowSprite(0xffb870, 120); tglow.position.set(40, 30, 120); inner.add(tglow);
    // Tanks, Schuppen
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 12, 8), lam(0x808890)); t.position.set(200 + i * 18, 6, 90); inner.add(t);
      const c = new THREE.Mesh(new THREE.ConeGeometry(7.4, 3, 8), roof); c.position.set(200 + i * 18, 13.4, 90); inner.add(c);
    }
    inner.add(box(18, 8, 12, wall, 110, 4, 120)); inner.add(box(19, 1.4, 13, roof, 110, 8.6, 120));
    // Windsack
    const pole = box(0.5, 16, 0.5, lam(0xcccccc), -240, 8, -90); inner.add(pole);
    const sock = new THREE.ConeGeometry(2, 9, 6); sock.rotateZ(-Math.PI / 2);
    const sk = mesh(sock, lam(0xe0702a), -235, 15, -90); inner.add(sk);
    g.userData.mimic = ap.mimic;
    const tent = buildTentacles(Math.floor(ap.x * 7 + ap.z), RUNWAY_LEN * 0.8, maw ? 8 : 40); tent.visible = false; tent.position.y = 0.3; inner.add(tent);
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
      if (dyingStart !== null && !dyingDone) {
        if (dyingStart === -1) dyingStart = t;
        const k = Math.min(1, (t - dyingStart) / 0.7), e = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
        tent.scale.y = Math.max(0.01, e); if (k >= 1) { dyingDone = true; tent.scale.y = 1; }
      }
      beacon.visible = (t % 2.2) < 0.35; bglow.visible = beacon.visible;
      sk.rotation.y = Math.sin(t * 0.3 + ap.ang) * 0.4;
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

  /* ---------- Das Wesen ---------- */
  function buildCreature() {
    const g = new THREE.Group();
    const skin = new THREE.MeshLambertMaterial({ color: 0x0a0c10, flatShading: true });
    const segs = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), skin);
      const s = 11 - i * 0.95;
      m.scale.set(s, s * 0.85, s * 1.5);
      g.add(m); segs.push(m);
    }
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), skin); head.scale.set(7, 6, 11); head.position.z = 14; g.add(head);
    const eyeM = bas(0xffffff, { fog: false });
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.6), eyeM); e1.position.set(-3.2, 1.6, 24.6);
    const e2 = e1.clone(); e2.position.x = 3.2; g.add(e1, e2);
    const eg = glowSprite(0xdde8ff, 60); eg.position.set(0, 1.6, 26); g.add(eg);
    const moreEyes = [];
    for (let i = 0; i < 11; i++) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(1 + Math.random() * 1.8, 0.6 + Math.random() * 0.7, 0.5), eyeM);
      const a = Math.random() * 6.28, r = 3 + Math.random() * 8;
      e.position.set(Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.9 + 1, 24.5 + Math.random() * 3); e.rotation.z = Math.random() - 0.5;
      g.add(e); moreEyes.push(e);
    }
    // Flügel (zerrissene Dreiecke)
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 8, 0, 0, -18, 46, 6, -26, 0, 0, 8, 46, 6, -26, 62, -4, -10, 0, 0, 8, 62, -4, -10, 38, -14, 6], 3));
    wg.computeVertexNormals();
    const wmat = new THREE.MeshLambertMaterial({ color: 0x07090c, side: THREE.DoubleSide, flatShading: true });
    const wl = new THREE.Mesh(wg, wmat), wr = new THREE.Mesh(wg, wmat); wr.scale.x = -1;
    const wlG = new THREE.Group(), wrG = new THREE.Group(); wlG.add(wl); wrG.add(wr); wlG.position.y = wrG.position.y = 3; g.add(wlG, wrG);
    // Dürre Beine
    const legG = new THREE.CylinderGeometry(0.5, 0.2, 34, 4);
    for (const [lx, lz, rz] of [[-4, 6, 0.25], [4, 6, -0.25], [-3, -4, 0.2], [3, -4, -0.2]]) {
      const l = new THREE.Mesh(legG, skin); l.position.set(lx, -15, lz); l.rotation.z = rz; g.add(l);
    }
    g.userData = { segs, wl: wlG, wr: wrG, eyes: [e1, e2, eg].concat(moreEyes) };
    return g;
  }

  return { buildWreck, buildProp, buildBiplane, buildStealth, buildJet, buildBomber, buildAirport, buildTarget, buildCreature, RUNWAY_LEN, RUNWAY_W, glowSprite };
})();
