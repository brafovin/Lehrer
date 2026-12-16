'use strict';
/* FLEW BY – Spiellogik */
(function () {
  THREE.ColorManagement.enabled = false;
  const $ = (id) => document.getElementById(id);

  /* ================= Daten ================= */
  const PLANES = {
    prop: {
      name: 'Raider R-1', desc: 'Kleines Propellerflugzeug. Passagiere (immer nur einer) und Pakete. Robust, langsam, treu.',
      price: 0, maxSpeed: 90, cruise: 64, stall: 26, takeoff: 34, accel: 14, grav: 24,
      pitchRate: 1.0, rollRate: 2.1, yawRate: 0.45, turn: 0.95, missions: ['passenger', 'small'], kind: 'prop'
    },
    jet: {
      name: 'Gespenst PH-4', desc: 'Schneller Jäger. Kleine Fracht liefern oder Stellungen mit Kanone und Raketen zerstören.',
      price: 10, maxSpeed: 185, cruise: 130, stall: 55, takeoff: 72, accel: 38, grav: 30,
      pitchRate: 1.15, rollRate: 2.6, yawRate: 0.35, turn: 0.85, missions: ['small', 'shoot'], kind: 'jet'
    },
    bomber: {
      name: 'Festung B-17', desc: 'Schwerer Bomber. Große Fracht oder Bombenteppiche auf feindliche Stellungen.',
      price: 100, maxSpeed: 108, cruise: 78, stall: 36, takeoff: 44, accel: 10, grav: 22,
      pitchRate: 0.7, rollRate: 1.3, yawRate: 0.3, turn: 0.7, missions: ['large', 'bomb'], kind: 'bomber'
    }
  };
  const MTYPES = {
    passenger: { name: 'Passagier', desc: 'Ein einzelner Fahrgast. Er redet. Manchmal zu viel.' },
    small: { name: 'Kleine Fracht', desc: 'Ein einzelnes Paket. Etwas darin ist warm.' },
    large: { name: 'Große Fracht', desc: 'Schwere Kisten im Frachtraum. Niemand sagt, was drin ist.' },
    shoot: { name: 'Abschuss', desc: 'Zerstöre 4 Stellungen mit Kanone und Raketen, dann zurück zum Flughafen.', targets: 4 },
    bomb: { name: 'Bombardement', desc: 'Lösche 6 Stellungen aus der Luft aus, dann zurück zum Flughafen.', targets: 6 }
  };
  const REWARD = 10;
  const GB = 46; // Bombenfall

  /* ================= Speicher ================= */
  let save = { coins: 0, owned: { prop: true }, plane: 'prop', counter: 0 };
  try { const s = JSON.parse(localStorage.getItem('flewby.save')); if (s && s.owned) save = s; } catch (e) { }
  function persist() { try { localStorage.setItem('flewby.save', JSON.stringify(save)); } catch (e) { } }

  /* ================= Renderer ================= */
  const FOG = 0x7b8792;
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.Fog(FOG, 150, 2500);
  const camera = new THREE.PerspectiveCamera(68, 1, 1, 7000);
  const RES = 0.6;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(1);
    renderer.setSize(Math.max(2, Math.floor(w * RES)), Math.max(2, Math.floor(h * RES)), false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  scene.add(new THREE.HemisphereLight(0xc2cfdc, 0x5a6672, 1.0));
  const sun = new THREE.DirectionalLight(0xe6edf5, 0.75); sun.position.set(-0.5, 0.55, 0.35); scene.add(sun);

  World.init(scene);

  // Schnee
  const FLK = 1500, FL = 380, FH = 260;
  const flakePos = new Float32Array(FLK * 3);
  for (let i = 0; i < FLK; i++) { flakePos[i * 3] = (Math.random() * 2 - 1) * FL; flakePos[i * 3 + 1] = (Math.random() * 2 - 1) * FH; flakePos[i * 3 + 2] = (Math.random() * 2 - 1) * FL; }
  const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, transparent: true, opacity: 0.85, depthWrite: false }));
  flakes.frustumCulled = false; scene.add(flakes);

  /* ================= Zustand ================= */
  const P = {
    pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, speed: 0, throttle: 0, onGround: true,
    key: save.plane, vel: new THREE.Vector3(), airTime: 0,
    ammo: { cannon: 0, missiles: 0, bombs: 0 }, flareCd: 0, quat: new THREE.Quaternion()
  };
  let mode = 'title'; // title | docked | flying | dead
  let paused = false, T = 0, started = false;
  let model = null, mission = null, lastDock = null, dockLock = false, cockpit = false, invertY = false, showMap = false;
  const camQuat = new THREE.Quaternion();
  const keys = {};

  function spec() { return PLANES[P.key]; }
  function setPlane(key) {
    if (model) scene.remove(model.group);
    P.key = key; save.plane = key; persist();
    model = key === 'prop' ? Models.buildProp() : key === 'jet' ? Models.buildJet() : Models.buildBomber();
    scene.add(model.group);
    refill();
    $('planeName').textContent = spec().name;
  }
  function refill() {
    P.ammo.cannon = P.key === 'jet' ? 500 : 0;
    P.ammo.missiles = P.key === 'jet' ? 8 : 0;
    P.ammo.bombs = P.key === 'bomber' ? 18 : 0;
  }
  function runwayStart(ap) {
    const dx = Math.cos(ap.ang), dz = -Math.sin(ap.ang);
    return { x: ap.x - dx * 420, z: ap.z - dz * 420, yaw: Math.atan2(-Math.cos(ap.ang), Math.sin(ap.ang)) };
  }
  function placeAtAirport(ap) {
    const s = runwayStart(ap);
    P.pos.set(s.x, ap.h + model.gearY, s.z); P.yaw = s.yaw; P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.onGround = true; P.airTime = 0;
    applyPlane(); camQuat.copy(P.quat);
  }
  function applyPlane() {
    model.group.position.copy(P.pos);
    model.group.rotation.set(P.pitch, P.yaw, P.roll, 'YXZ');
    P.quat.copy(model.group.quaternion);
  }
  const _f = new THREE.Vector3();
  function forward(out) { return (out || _f).set(0, 0, -1).applyQuaternion(P.quat); }

  /* ================= Meldungen ================= */
  const msgQ = []; let msgT = 0;
  function say(text, who, dur) {
    msgQ.push({ text, who: who || '', dur: dur || 5.5 });
    Snd.radio();
  }
  function updateMsg(dt) {
    const el = $('msg');
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) el.innerHTML = ''; }
    if (msgT <= 0 && msgQ.length) {
      const m = msgQ.shift(); msgT = m.dur;
      el.innerHTML = (m.who ? '<span class="who">' + m.who + '</span>' : '') + m.text;
    }
  }
  let hintText = '';
  const LINES = {
    radio: [
      '…Tower an alle: bleibt über den Wolken. Landet nicht im Nebel…',
      '…hört mich jemand? Es ist hinter mir. Es ist immer noch hinter mir…',
      '…Leuchtfeuer bei Kilometer neun ausgefallen. Wiederhole: ausgefallen…',
      '…Schneeschauer. Sicht null. Wer jetzt unten ist, bleibt unten…',
      '…habt ihr auch die Gestalten am Boden gesehen? Sie drehen sich um…',
      '…niemals gleichmäßig fliegen. Es lernt das Muster…',
      '…zähl die Lichter. Wenn eins fehlt, dreh ab…'
    ],
    passenger: [
      'Siehst du die Lichter unter uns? Dort wohnt doch niemand.',
      'Ich glaube, wir werden begleitet.',
      'Mein Vater ist hier irgendwo verschwunden. Im Nebel.',
      'Bitte nicht tiefer fliegen. Da unten steht jemand.',
      'Es ist so still. Hörst du auch dieses Atmen?',
      'Warum fliegen wir nicht einfach immer weiter?'
    ],
    small: [
      'Das Paket klopft. Zweimal. Dann Stille.',
      'Etwas im Paket ist wärmer geworden.',
      'Das Paket ist leichter als vorhin. Wie ist das möglich?'
    ],
    large: [
      'Im Frachtraum scharrt etwas an den Kisten.',
      'Die Kisten sind kalt. Zu kalt, um nur Metall zu sein.'
    ],
    shoot: ['Zielgebiet voraus. Rote Lichter im Nebel – haltet euch daran fest.'],
    bomb: ['Zielgebiet voraus. Rote Lichter im Nebel – haltet euch daran fest.']
  };
  let ambTimer = 40;

  /* ================= Eingabe ================= */
  addEventListener('keydown', (e) => {
    if (e.repeat && !['Space'].includes(e.code)) { if (e.code !== 'ArrowUp') { /* keep */ } }
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyC') cockpit = !cockpit;
    if (e.code === 'KeyY') { invertY = !invertY; say('Steuerung ' + (invertY ? 'invertiert' : 'normal'), 'SYSTEM', 2); }
    if (e.code === 'KeyM' && started) { showMap = !showMap; $('bigmapWrap').classList.toggle('hidden', !showMap); }
    if ((e.code === 'KeyP' || e.code === 'Escape') && started) togglePause();
    if (e.code === 'KeyH' && started) { $('title').classList.toggle('hidden'); $('btnStart').textContent = 'WEITER'; }
    if (e.code === 'KeyF' && mode === 'flying') fireFlare();
    if (e.code === 'KeyR' && mode === 'flying') fireMissile();
    if (e.code === 'KeyB' && mode === 'flying') dropBomb();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  // Maus: Abstand vom Bildschirmmittelpunkt = gewünschte Richtung
  const mouse = { x: 0, y: 0 };
  addEventListener('mousemove', (e) => {
    mouse.x = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2));
    mouse.y = Math.max(-1, Math.min(1, (e.clientY / innerHeight - 0.5) * 2));
  });
  function togglePause() {
    if (!started || mode === 'dead') return;
    paused = !paused; $('pause').classList.toggle('hidden', !paused);
  }
  $('pause').addEventListener('click', togglePause);
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  /* ================= Flughäfen & Aufträge ================= */
  function rngFrom(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function makeOffers(ap, key) {
    const sp = PLANES[key], rnd = rngFrom(ap.id + '|' + key + '|' + save.counter);
    const target = Math.min(sp.cruise * 240, 26000);
    const all = World.airportsNear(ap.x, ap.z, target * 1.7).filter((a) => a.id !== ap.id)
      .map((a) => ({ a, d: Math.hypot(a.x - ap.x, a.z - ap.z) }));
    let c = all.filter((o) => o.d > target * 0.55 && o.d < target * 1.5);
    if (c.length < 3) c = all.slice().sort((p, q) => Math.abs(p.d - target) - Math.abs(q.d - target)).slice(0, 6);
    const offers = [];
    for (let i = 0; i < 4; i++) {
      const type = sp.missions[i % sp.missions.length];
      const o = c[Math.floor(rnd() * c.length)];
      if (!o) continue;
      offers.push({ type, dest: o.a, dist: o.d, minutes: o.d / sp.cruise / 60 });
    }
    return offers;
  }
  function startMission(o, origin) {
    clearMission();
    mission = { type: o.type, dest: o.dest, origin, dist: o.dist, targets: [], total: 0 };
    const mt = MTYPES[o.type];
    if (mt.targets) {
      const rnd = rngFrom(origin.id + o.dest.id + save.counter + 't');
      const dx = o.dest.x - origin.x, dz = o.dest.z - origin.z, L = Math.hypot(dx, dz);
      const ux = dx / L, uz = dz / L, px = -uz, pz = ux;
      let cx = origin.x + ux * L * 0.55 + px * (rnd() - 0.5) * L * 0.25, cz = origin.z + uz * L * 0.55 + pz * (rnd() - 0.5) * L * 0.25;
      const near = World.nearestAirport(cx, cz, 1300);
      if (near) { cx += px * 1800; cz += pz * 1800; }
      for (let i = 0; i < mt.targets; i++) {
        const a = rnd() * 6.28, r = 30 + rnd() * 130;
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        const g = Models.buildTarget();
        g.position.set(x, World.heightAt(x, z) - 1.5, z);
        g.rotation.y = rnd() * 6;
        scene.add(g);
        mission.targets.push({ mesh: g, hp: 100, alive: true, pos: new THREE.Vector3(x, g.position.y + 4, z) });
      }
      mission.total = mt.targets;
      mission.center = new THREE.Vector3(cx, 0, cz);
    }
    const lines = LINES[o.type];
    if (lines) setTimeout(() => say(lines[Math.floor(Math.random() * lines.length)], o.type === 'passenger' ? 'PASSAGIER' : 'BORDFUNK', 6), 4000);
  }
  function clearMission() {
    if (mission) for (const t of mission.targets) scene.remove(t.mesh);
    mission = null;
  }
  const targetsLeft = () => mission ? mission.targets.filter((t) => t.alive).length : 0;

  /* ================= Menü ================= */
  let menuTab = 'jobs', menuAp = null, menuNote = '';
  function openMenu(ap, note) { menuAp = ap; menuNote = note || ''; $('menu').classList.remove('hidden'); renderMenu(); }
  function closeMenu() { $('menu').classList.add('hidden'); }
  function renderMenu() {
    const ap = menuAp, el = $('menu');
    let h = '<div class="panel"><div class="top"><h2>' + ap.name.toUpperCase() + '</h2><div><span style="color:#f1d36a">● ' + save.coins + '</span> &nbsp; ' + spec().name + '</div></div>';
    if (menuNote) h += '<div class="card sel"><div>' + menuNote + '</div></div>';
    h += '<div style="text-align:right;margin-bottom:6px"><button data-a="dev" style="font-size:11px;padding:3px 10px;opacity:.6">DEV: +500 COINS</button></div><div class="tabs"><button data-a="tab" data-v="jobs" class="' + (menuTab === 'jobs' ? 'on' : '') + '">AUFTRÄGE</button><button data-a="tab" data-v="hangar" class="' + (menuTab === 'hangar' ? 'on' : '') + '">HANGAR</button><button data-a="go">STARTEN ▶</button></div>';
    if (menuTab === 'jobs') {
      if (mission) {
        const mt = MTYPES[mission.type];
        h += '<div class="card sel"><div><h3>Aktiver Auftrag: ' + mt.name + ' → ' + mission.dest.name + '</h3><small>' + mt.desc + ' · ' + (mission.dist / 1000).toFixed(1) + ' km' +
          (mission.total ? ' · Ziele übrig: ' + targetsLeft() + '/' + mission.total : '') + '</small></div><button data-a="abort">ABBRECHEN</button></div>';
      } else {
        const offers = makeOffers(ap, P.key);
        if (!offers.length) h += '<div class="card"><div>Keine Aufträge für dieses Flugzeug.</div></div>';
        offers.forEach((o, i) => {
          const mt = MTYPES[o.type];
          h += '<div class="card"><div><h3>' + mt.name + ' → ' + o.dest.name + '</h3><small>' + mt.desc + '<br>' + (o.dist / 1000).toFixed(1) + ' km · ca. ' + o.minutes.toFixed(1).replace('.', ',') + ' Min · kein Zeitlimit</small></div>' +
            '<div class="row"><span class="rw">● ' + REWARD + '</span><button data-a="take" data-v="' + i + '">ANNEHMEN</button></div></div>';
        });
      }
    } else {
      for (const k of Object.keys(PLANES)) {
        const p = PLANES[k], owned = save.owned[k], active = P.key === k;
        const blocked = mission && !active;
        h += '<div class="card ' + (active ? 'sel' : '') + '"><div><h3>' + p.name + '</h3><small>' + p.desc + '<br>Aufträge: ' + p.missions.map((m) => MTYPES[m].name).join(', ') +
          ' · Tempo ' + Math.round(p.cruise * 3) + ' km/h</small></div><div class="row">' +
          (owned ? (active ? '<span>AKTIV</span>' : '<button data-a="pick" data-v="' + k + '"' + (blocked ? ' disabled' : '') + '>WÄHLEN</button>')
            : '<span class="rw">● ' + p.price + '</span><button data-a="buy" data-v="' + k + '"' + (save.coins < p.price ? ' disabled' : '') + '>KAUFEN</button>') + '</div></div>';
      }
      if (mission) h += '<small style="opacity:.6">Flugzeugwechsel ist während eines Auftrags gesperrt.</small>';
    }
    h += '</div>';
    el.innerHTML = h;
  }
  $('menu').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    Snd.click();
    const a = b.dataset.a, v = b.dataset.v;
    if (a === 'tab') { menuTab = v; menuNote = ''; renderMenu(); }
    else if (a === 'go') { closeMenu(); undock(); }
    else if (a === 'dev') { save.coins += 500; persist(); Snd.coin(); updateCoins(); renderMenu(); }
    else if (a === 'abort') { clearMission(); menuNote = 'Auftrag abgebrochen.'; renderMenu(); }
    else if (a === 'take') { const o = makeOffers(menuAp, P.key)[+v]; startMission(o, menuAp); closeMenu(); undock(); }
    else if (a === 'buy') { const p = PLANES[v]; if (save.coins >= p.price) { save.coins -= p.price; save.owned[v] = true; persist(); Snd.coin(); menuNote = p.name + ' gekauft. Im Hangar wählen.'; updateCoins(); renderMenu(); } }
    else if (a === 'pick') { const keepPos = P.pos.clone(), yaw = P.yaw; setPlane(v); P.pos.copy(keepPos); P.pos.y = menuAp.h + model.gearY; P.yaw = yaw; applyPlane(); camQuat.copy(P.quat); menuNote = ''; renderMenu(); }
  });
  function undock() {
    mode = 'flying'; dockLock = true;
    $('fade').style.opacity = 0;
  }
  function dock(ap) {
    mode = 'docked'; P.speed = 0; P.throttle = 0; lastDock = ap; refill();
    cr.active = false; cr.cool = 40 + Math.random() * 30; cr.mesh.visible = false;
    let note = '';
    if (mission && mission.dest.id === ap.id) {
      if (targetsLeft() > 0) note = 'Du bist am Ziel-Flughafen, aber es sind noch ' + targetsLeft() + ' Stellungen übrig.';
      else {
        save.coins += REWARD; save.counter++; persist(); Snd.coin(); updateCoins();
        note = 'AUFTRAG ABGESCHLOSSEN: ' + MTYPES[mission.type].name + ' · +' + REWARD + ' Coins';
        clearMission();
      }
    } else if (mission) note = 'Dein Auftrag führt nach ' + mission.dest.name + '.';
    menuTab = 'jobs';
    openMenu(ap, note);
  }
  function updateCoins() { $('coins').textContent = save.coins; }

  /* ================= Waffen ================= */
  const bullets = [], missiles = [], bombs = [], booms = [], flares = [];
  const bulletGeo = new THREE.BoxGeometry(0.5, 0.5, 6), bulletMat = new THREE.MeshBasicMaterial({ color: 0xffd070, fog: false });
  let cannonCd = 0;
  function noseWorld(offset) { return forward(new THREE.Vector3()).multiplyScalar(offset).add(P.pos); }
  function fireCannon() {
    if (cannonCd > 0 || P.ammo.cannon <= 0) return;
    cannonCd = 0.07; P.ammo.cannon--;
    const f = forward(new THREE.Vector3());
    const m = new THREE.Mesh(bulletGeo, bulletMat);
    m.position.copy(P.pos).addScaledVector(f, 10); m.position.x += (Math.random() - 0.5) * 2; m.position.y += (Math.random() - 0.5) * 1.5;
    m.quaternion.copy(P.quat);
    const v = f.multiplyScalar(750 + P.speed);
    v.x += (Math.random() - 0.5) * 12; v.y += (Math.random() - 0.5) * 12;
    scene.add(m); bullets.push({ m, v, life: 1.3 });
    Snd.cannon();
  }
  function lockTarget() {
    const f = forward(new THREE.Vector3()); let best = null, bs = 0.9;
    const cands = [];
    if (mission) for (const t of mission.targets) if (t.alive) cands.push({ pos: t.pos, ref: t });
    if (cr.active) cands.push({ pos: cr.pos, ref: cr });
    for (const c of cands) {
      const d = c.pos.clone().sub(P.pos), L = d.length(); if (L > 3500 || L < 30) continue;
      const dot = d.normalize().dot(f);
      if (dot > bs) { bs = dot; best = c; }
    }
    return best;
  }
  function fireMissile() {
    if (P.key !== 'jet' || P.ammo.missiles <= 0 || P.onGround) return;
    P.ammo.missiles--;
    const f = forward(new THREE.Vector3());
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f2f2, fog: false }));
    const side = P.ammo.missiles % 2 ? 3.6 : -3.6;
    const off = new THREE.Vector3(side, -1, 2).applyQuaternion(P.quat);
    m.position.copy(P.pos).add(off);
    const g = Models.glowSprite(0xffaa55, 40); m.add(g);
    scene.add(m);
    missiles.push({ m, v: f.multiplyScalar(P.speed + 60), target: lockTarget(), life: 9 });
    Snd.missile();
  }
  function dropBomb() {
    if (P.key !== 'bomber' || P.ammo.bombs <= 0 || P.onGround) return;
    P.ammo.bombs--;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.4, 6).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a2e30, flatShading: true }));
    m.position.copy(P.pos).add(new THREE.Vector3(0, -3, 0));
    scene.add(m);
    bombs.push({ m, v: forward(new THREE.Vector3()).multiplyScalar(P.speed) });
    Snd.bomb();
  }
  function fireFlare() {
    if (P.flareCd > 0 || mode !== 'flying') return;
    P.flareCd = 10;
    const g = Models.glowSprite(0xffe0a0, 90); g.position.copy(P.pos).addScaledVector(forward(new THREE.Vector3()), -12);
    scene.add(g);
    flares.push({ g, v: forward(new THREE.Vector3()).multiplyScalar(P.speed * 0.4).add(new THREE.Vector3(0, -6, 0)), t: 0 });
    Snd.flare();
    if (cr.active) say('Es dreht sich zum Licht…', '', 2.5);
  }
  const boomGeo = new THREE.IcosahedronGeometry(1, 1);
  function explode(pos, radius, big) {
    const m = new THREE.Mesh(boomGeo, new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 1, fog: false }));
    m.position.copy(pos); scene.add(m);
    const g = Models.glowSprite(0xff9040, radius * 5); g.position.copy(pos); scene.add(g);
    booms.push({ m, g, t: 0, r: radius, dur: big ? 1.4 : 0.8 });
    Snd.explosion(big);
    // Schaden
    if (mission) for (const t of mission.targets) if (t.alive && t.pos.distanceTo(pos) < radius + 14) damageTarget(t, 100);
    if (cr.active && cr.pos.distanceTo(pos) < radius + 36 && radius < 80) damageCreature(55);
  }
  function damageTarget(t, d) {
    t.hp -= d;
    if (t.hp <= 0 && t.alive) {
      t.alive = false;
      t.mesh.scale.y = 0.35; t.mesh.userData.lamp.visible = false; t.mesh.userData.glow.visible = false;
      explode(t.pos.clone().add(new THREE.Vector3(0, 6, 0)), 45, true);
      const left = targetsLeft();
      if (left === 0) say('Alle Stellungen zerstört. Zurück nach ' + mission.dest.name + '.', 'BORDFUNK', 6);
      else say('Stellung vernichtet. Noch ' + left + ' übrig.', 'BORDFUNK', 3);
    }
  }
  function damageCreature(d) {
    cr.hp -= d; cr.hit = 0.5;
    if (cr.hp <= 0 && cr.mode !== 'retreat') { cr.mode = 'retreat'; say('Es schreit – und weicht zurück.', '', 4); Snd.scare(); }
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function segHitsSphere(p0, p1, c, r) {
    _a.copy(p1).sub(p0); const L2 = _a.lengthSq() || 1;
    let t = _b.copy(c).sub(p0).dot(_a) / L2; t = Math.max(0, Math.min(1, t));
    return _b.copy(p0).addScaledVector(_a, t).distanceTo(c) < r;
  }
  function updateWeapons(dt) {
    cannonCd -= dt;
    if (P.key === 'jet' && keys.Space && mode === 'flying' && !P.onGround) fireCannon();
    const p0 = new THREE.Vector3();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; p0.copy(b.m.position);
      b.m.position.addScaledVector(b.v, dt); b.life -= dt;
      let hit = false;
      if (mission) for (const t of mission.targets) if (t.alive && segHitsSphere(p0, b.m.position, t.pos, 14)) { damageTarget(t, 22); hit = true; break; }
      if (!hit && cr.active && segHitsSphere(p0, b.m.position, cr.pos, 34)) { damageCreature(4); hit = true; }
      if (hit || b.life <= 0) { scene.remove(b.m); bullets.splice(i, 1); }
    }
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i]; m.life -= dt;
      if (m.target && ((m.target.ref.alive === false) || (m.target.ref === cr && !cr.active))) m.target = null;
      if (m.target) {
        const want = m.target.pos.clone().sub(m.m.position).normalize(), cur = m.v.clone().normalize();
        cur.lerp(want, Math.min(1, 2.6 * dt)).normalize();
        m.v.copy(cur).multiplyScalar(Math.min(520, m.v.length() + 260 * dt));
      } else m.v.setLength(Math.min(520, m.v.length() + 260 * dt));
      m.m.position.addScaledVector(m.v, dt);
      m.m.lookAt(m.m.position.clone().add(m.v));
      let boom = m.life <= 0;
      if (m.target && m.m.position.distanceTo(m.target.pos) < 24) boom = true;
      if (!boom && m.m.position.y < World.heightAt(m.m.position.x, m.m.position.z) + 1) boom = true;
      if (boom) { explode(m.m.position.clone(), 50, false); scene.remove(m.m); missiles.splice(i, 1); }
    }
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i]; b.v.y -= GB * dt; b.m.position.addScaledVector(b.v, dt);
      b.m.lookAt(b.m.position.clone().add(b.v));
      if (b.m.position.y < World.heightAt(b.m.position.x, b.m.position.z) + 1) {
        explode(b.m.position.clone(), 85, true); scene.remove(b.m); bombs.splice(i, 1);
      }
    }
    for (let i = booms.length - 1; i >= 0; i--) {
      const b = booms[i]; b.t += dt; const k = b.t / b.dur;
      b.m.scale.setScalar(2 + b.r * Math.min(1, k * 2.2) * 0.8); b.m.material.opacity = Math.max(0, 1 - k);
      b.g.material.opacity = Math.max(0, 1 - k * 1.3);
      if (k >= 1) { scene.remove(b.m); scene.remove(b.g); booms.splice(i, 1); }
    }
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i]; f.t += dt; f.v.multiplyScalar(1 - 0.5 * dt); f.v.y -= 4 * dt; f.g.position.addScaledVector(f.v, dt);
      f.g.material.opacity = 0.7 + Math.sin(T * 40) * 0.3;
      if (f.t > 12 || f.g.position.y < World.heightAt(f.g.position.x, f.g.position.z)) { scene.remove(f.g); flares.splice(i, 1); }
    }
  }

  /* ================= Das Wesen ================= */
  const cr = { active: false, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), hp: 100, maxHp: 100, mode: 'hunt', cool: 55, age: 0, hit: 0, seen: false, mesh: Models.buildCreature(), dist: 9999 };
  cr.mesh.visible = false; scene.add(cr.mesh);
  function trySpawn() {
    const near = World.nearestAirport(P.pos.x, P.pos.z, 2300);
    if (near) return;
    const f = forward(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize();
    const a = (Math.random() - 0.5) * 2.2;
    const back = new THREE.Vector3(-f.x, 0, -f.z);
    back.applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    cr.pos.copy(P.pos).addScaledVector(back, 2000);
    cr.pos.y = Math.max(P.pos.y + (Math.random() - 0.3) * 160, World.heightAt(cr.pos.x, cr.pos.z) + 120);
    cr.dir.copy(back).multiplyScalar(-1);
    cr.active = true; cr.mode = 'hunt'; cr.age = 0; cr.hp = cr.maxHp = cr.maxHp * 1.0; cr.hp = cr.maxHp; cr.mesh.visible = true;
    if (!cr.seen) { cr.seen = true; say('…zwei Lichter im Nebel. Sie bewegen sich nicht wie Sterne.', '', 5); }
    else say(LINES.radio[Math.floor(Math.random() * LINES.radio.length)], 'FUNK', 4.5);
  }
  const _t = new THREE.Vector3();
  function updateCreature(dt) {
    if (!cr.active) {
      cr.dist = 9999;
      if (mode === 'flying' && !P.onGround) { cr.cool -= dt; if (cr.cool <= 0 && P.airTime > 25) trySpawn(); }
      return 0;
    }
    cr.age += dt; cr.hit -= dt;
    const sp = spec();
    // Ziel: Leuchtfackel oder Spieler
    let target = P.pos;
    for (const f of flares) if (f.t < 10 && f.g.position.distanceTo(cr.pos) < 1800) { target = f.g.position; break; }
    const safe = World.nearestAirport(P.pos.x, P.pos.z, 1300);
    if (safe && cr.mode === 'hunt') { cr.mode = 'retreat'; say('Es scheut das Licht des Flughafens.', '', 3.5); }
    let speed, want;
    if (cr.mode === 'retreat') {
      want = _t.copy(cr.pos).sub(P.pos).setY(0.15).normalize(); speed = 130;
    } else {
      want = _t.copy(target).sub(cr.pos).normalize();
      speed = sp.cruise * 0.9 + 6 + Math.min(26, cr.age * 0.16);
      const d = cr.pos.distanceTo(P.pos);
      if (d < 420 && target === P.pos) speed *= 1.18;
    }
    cr.dir.lerp(want, Math.min(1, (cr.mode === 'retreat' ? 2 : 1.1) * dt)).normalize();
    cr.pos.addScaledVector(cr.dir, speed * dt);
    const gh = World.heightAt(cr.pos.x, cr.pos.z) + 45;
    if (cr.pos.y < gh) cr.pos.y += (gh - cr.pos.y) * Math.min(1, 3 * dt);
    const dist = cr.pos.distanceTo(P.pos); cr.dist = dist;
    if (cr.mode === 'retreat' && (dist > 2800 || (cr.hp <= 0 && dist > 1800))) { cr.active = false; cr.mesh.visible = false; cr.cool = 50 + Math.random() * 50; cr.maxHp = Math.min(260, cr.maxHp + 40); return 0; }
    if (cr.mode === 'hunt' && dist > 3600) { cr.active = false; cr.mesh.visible = false; cr.cool = 25 + Math.random() * 30; say('Du hast es abgehängt. Vorerst.', '', 4); return 0; }
    if (cr.mode === 'hunt' && dist < 30 + model.radius * 0.7) crash('creature');
    // Darstellung
    const m = cr.mesh; m.position.copy(cr.pos); m.lookAt(_t.copy(cr.pos).add(cr.dir));
    const u = m.userData;
    u.segs.forEach((s, i) => s.position.set(Math.sin(T * 2.2 - i * 0.7) * (1 + i * 0.6), Math.cos(T * 1.7 - i * 0.5) * 1.6, -i * 9 - 4));
    u.wl.rotation.z = Math.sin(T * 2.0) * 0.4; u.wr.rotation.z = -Math.sin(T * 2.0) * 0.4;
    const flick = cr.hit > 0 ? (Math.random() < 0.5) : true;
    u.eyes.forEach((e) => { e.visible = flick; });
    return cr.mode === 'hunt' ? Math.max(0, Math.min(1, 1 - dist / 1300)) : 0;
  }

  /* ================= Absturz ================= */
  function crash(reason) {
    if (mode === 'dead') return;
    mode = 'dead';
    explode(P.pos.clone(), 70, true);
    model.group.visible = false;
    Snd.scare();
    $('fade').style.transition = 'opacity .35s'; $('fade').style.opacity = 1;
    const mt = reason === 'creature';
    setTimeout(() => {
      $('dead').innerHTML = '<h1 style="font-size:56px">' + (mt ? 'ES HAT DICH' : 'ABGESTÜRZT') + '</h1><p class="sub">' +
        (mt ? 'Die Lichter im Nebel waren nie Sterne.' : 'Der Schnee deckt alles zu.') + '</p><button class="big" id="btnRespawn">ZURÜCK ZUM FLUGHAFEN</button>';
      $('dead').classList.remove('hidden');
      $('btnRespawn').onclick = () => {
        $('dead').classList.add('hidden'); model.group.visible = true;
        clearMission(); cr.active = false; cr.mesh.visible = false; cr.cool = 60;
        const ap = lastDock || World.airportInCell(0, 0); placeAtAirport(ap);
        $('fade').style.opacity = 0; mode = 'docked'; dock(ap);
        menuNote = 'Auftrag fehlgeschlagen. Die Maschine wurde aus dem Schnee gezogen.'; renderMenu();
      };
    }, 900);
  }

  /* ================= Flug ================= */
  let gpws = false, gpwsTimer = 0;
  function updateFlight(dt) {
    const sp = spec();
    const dz = (v) => Math.abs(v) < 0.06 ? 0 : (v - Math.sign(v) * 0.06) / 0.94;
    let rollIn = -dz(mouse.x) * 1.4 + (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    let pitchIn = -dz(mouse.y) * 1.4 + (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
    if (invertY) pitchIn = -pitchIn;
    rollIn = Math.max(-1, Math.min(1, rollIn)); pitchIn = Math.max(-1, Math.min(1, pitchIn));
    const yawIn = (keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0);
    if (keys.KeyW || keys.ShiftLeft || keys.ShiftRight) P.throttle = Math.min(1, P.throttle + 0.5 * dt);
    const braking = keys.KeyS || keys.ControlLeft || keys.ControlRight;
    if (braking) P.throttle = Math.max(0, P.throttle - 0.9 * dt);
    if (dockLock && P.throttle > 0.12) dockLock = false;

    const target = P.throttle * sp.maxSpeed;
    const wasGround = P.onGround;
    if (target > P.speed) P.speed = Math.min(target, P.speed + sp.accel * dt);
    else P.speed = Math.max(target, P.speed - sp.accel * 1.3 * dt - (wasGround ? 7 * dt : 0) - (braking && wasGround ? 22 * dt : 0));
    if (!wasGround) P.speed -= Math.sin(P.pitch) * sp.grav * dt;
    P.speed = Math.max(0, Math.min(sp.maxSpeed * 1.4, P.speed));
    const f = Math.min(1.15, P.speed / sp.stall);

    if (wasGround) {
      // Bodensteuerung
      P.roll += (0 - P.roll) * Math.min(1, 6 * dt);
      P.yaw += (rollIn * 0.55 + yawIn * 0.55) * Math.min(1, P.speed / 12) * dt;
      if (P.speed < sp.takeoff) P.pitch += (0 - P.pitch) * Math.min(1, 5 * dt);
      else P.pitch = Math.max(-0.02, Math.min(0.5, P.pitch + pitchIn * sp.pitchRate * 0.7 * dt));
    } else {
      P.roll += rollIn * sp.rollRate * dt * Math.min(1, f + 0.3);
      if (!rollIn) P.roll -= P.roll * Math.min(1, 1.2 * dt);
      P.roll = Math.max(-1.3, Math.min(1.3, P.roll));
      P.pitch += pitchIn * sp.pitchRate * dt * Math.min(1, f + 0.2);
      if (P.speed < sp.stall) P.pitch -= (1 - P.speed / sp.stall) * 0.9 * dt;
      P.pitch = Math.max(-1.25, Math.min(1.15, P.pitch));
      P.yaw += (Math.sin(P.roll) * sp.turn + yawIn * sp.yawRate) * dt * Math.min(1, f + 0.2);
      P.airTime += dt;
    }
    P.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, P.roll, 'YXZ'));
    const fw = forward(new THREE.Vector3());
    P.vel.copy(fw).multiplyScalar(P.speed);
    if (!wasGround && P.speed < sp.stall) P.vel.y -= (1 - P.speed / sp.stall) * 45;
    P.pos.addScaledVector(P.vel, dt);

    // Boden
    const h = World.heightAt(P.pos.x, P.pos.z);
    const clear = P.pos.y - model.gearY - h;
    const nearAp = World.nearestAirport(P.pos.x, P.pos.z, 900);
    const inPad = nearAp && nearAp.d < World.FLAT_IN - 20;
    if (clear <= 0.05) {
      const vyDown = -P.vel.y;
      const okAttitude = P.pitch > -0.22 && Math.abs(P.roll) < 0.6;
      if (inPad && vyDown < 18 && okAttitude) {
        P.pos.y = h + model.gearY;
        if (!wasGround) { Snd.land(); P.roll *= 0.3; }
        P.onGround = true;
        if (P.pitch < 0) P.pitch = 0;
      } else crash('terrain');
    } else P.onGround = false;

    // Andocken
    if (P.onGround && inPad && !dockLock && P.speed < 2.2 && P.throttle < 0.05) dock(nearAp.ap);

    // Bodenwarnung
    gpwsTimer -= dt;
    if (gpwsTimer <= 0) {
      gpwsTimer = 0.15; gpws = false;
      if (!P.onGround && !(nearAp && nearAp.d < 1800 && P.pos.y - nearAp.ap.h < 320)) {
        for (let t = 1.5; t <= 5; t += 1.75) {
          const x = P.pos.x + fw.x * P.speed * t, z = P.pos.z + fw.z * P.speed * t, y = P.pos.y + fw.y * P.speed * t;
          if (y - World.heightAt(x, z) < 25) { gpws = true; break; }
        }
      }
    }
    // Propeller
    const spin = (0.25 + P.throttle) * model.propSpeed * (mode === 'dead' ? 0 : 1);
    for (const p of model.props) p.rotation.z += spin * dt;
    if (model.afterburner) model.afterburner.visible = P.throttle > 0.85 && !P.onGround;
    if (P.flareCd > 0) P.flareCd -= dt;
  }

  /* ================= Kamera ================= */
  function updateCamera(dt, shake) {
    const sp = model;
    if (cockpit) {
      model.group.visible = mode !== 'dead' && false;
      const off = new THREE.Vector3(sp.eye[0], sp.eye[1], sp.eye[2]).applyQuaternion(P.quat);
      camera.position.copy(P.pos).add(off); camera.quaternion.copy(P.quat);
    } else {
      model.group.visible = mode !== 'dead';
      camQuat.slerp(P.quat, 1 - Math.exp(-7 * dt));
      const off = new THREE.Vector3(0, sp.camUp, sp.camDist).applyQuaternion(camQuat);
      camera.position.copy(P.pos).add(off);
      camera.quaternion.copy(camQuat); camera.rotateX(-0.09);
      const gh = World.heightAt(camera.position.x, camera.position.z) + 4;
      if (camera.position.y < gh) camera.position.y = gh;
    }
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake;
      camera.rotateZ((Math.random() - 0.5) * shake * 0.01);
    }
  }
  let snowVel = new THREE.Vector3();
  function updateSnow(dt) {
    snowVel.copy(P.vel); const a = flakeGeo.attributes.position.array;
    const wx = 6, wy = -16, wz = 3;
    for (let i = 0; i < FLK; i++) {
      const j = i * 3;
      a[j] -= (snowVel.x - wx) * dt; a[j + 1] -= (snowVel.y - wy) * dt; a[j + 2] -= (snowVel.z - wz) * dt;
      if (a[j] < -FL) a[j] += 2 * FL; else if (a[j] > FL) a[j] -= 2 * FL;
      if (a[j + 1] < -FH) a[j + 1] += 2 * FH; else if (a[j + 1] > FH) a[j + 1] -= 2 * FH;
      if (a[j + 2] < -FL) a[j + 2] += 2 * FL; else if (a[j + 2] > FL) a[j + 2] -= 2 * FL;
    }
    flakeGeo.attributes.position.needsUpdate = true;
    flakes.position.copy(camera.position);
  }

  /* ================= HUD ================= */
  const _p = new THREE.Vector3();
  function place(el, wpos, clamp) {
    _p.copy(wpos).project(camera);
    let x = _p.x, y = _p.y; const behind = _p.z > 1;
    if (behind) { x = -x; y = -y; }
    const m = Math.max(Math.abs(x), Math.abs(y));
    let off = false;
    if (clamp && (behind || m > 0.92)) { const k = 0.92 / Math.max(m, 0.0001); x *= k; y *= k; off = true; }
    else if (!clamp && behind) { el.style.display = 'none'; return false; }
    el.style.display = 'block';
    el.style.transform = 'translate(' + ((x * 0.5 + 0.5) * innerWidth) + 'px,' + ((-y * 0.5 + 0.5) * innerHeight) + 'px)';
    return !off;
  }
  function waypoint() {
    if (!mission) return null;
    if (mission.targets.length && targetsLeft() > 0) {
      let b = null, bd = 1e9;
      for (const t of mission.targets) if (t.alive) { const d = t.pos.distanceTo(P.pos); if (d < bd) { bd = d; b = t; } }
      return { pos: b.pos, d: bd, label: 'ZIEL' };
    }
    const a = mission.dest;
    return { pos: _t.set(a.x, a.h + 20, a.z).clone(), d: Math.hypot(a.x - P.pos.x, a.z - P.pos.z), label: a.name };
  }
  let hudT = 0;
  function updateHUD(dt, danger) {
    hudT -= dt;
    const wp = waypoint();
    if (wp) { const ok = place($('wp'), wp.pos, true); $('wp').querySelector('span').textContent = wp.label + ' ' + (wp.d / 1000).toFixed(1) + 'km'; $('wp').style.opacity = ok ? 0.55 : 1; }
    else $('wp').style.display = 'none';
    // Visier
    const sight = $('sight');
    if (mode === 'flying' && !cockpit || mode === 'flying') {
      if (P.key === 'jet') { const t = _p.copy(P.pos).addScaledVector(forward(new THREE.Vector3()), 900); place(sight, t.clone(), false); sight.style.borderColor = '#ffb04a'; }
      else if (P.key === 'bomber' && !P.onGround) {
        const fw = forward(new THREE.Vector3()), vx = fw.x * P.speed, vz = fw.z * P.speed, vy = fw.y * P.speed;
        let ix = P.pos.x, iz = P.pos.z, ih = World.heightAt(ix, iz);
        for (let k = 0; k < 2; k++) {
          const dy = Math.max(0, P.pos.y - 3 - ih);
          const t = (vy + Math.sqrt(vy * vy + 2 * GB * dy)) / GB;
          ix = P.pos.x + vx * t; iz = P.pos.z + vz * t; ih = World.heightAt(ix, iz);
        }
        place(sight, new THREE.Vector3(ix, ih, iz), false); sight.style.borderColor = '#ff6a4a';
      } else sight.style.display = 'none';
    } else sight.style.display = 'none';
    if (hudT > 0) return; hudT = 0.1;
    const sp = spec();
    $('gSpeed').textContent = Math.round(P.speed * 3);
    $('gAlt').textContent = Math.round(P.pos.y);
    const hdg = ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360; $('gHdg').textContent = String(Math.round(hdg)).padStart(3, '0');
    $('gThr').style.height = (P.throttle * 100) + '%';
    let w = '';
    if (P.key === 'jet') w = 'KANONE ' + P.ammo.cannon + '<br>RAKETEN ' + P.ammo.missiles;
    if (P.key === 'bomber') w = 'BOMBEN ' + P.ammo.bombs;
    w += (w ? '<br>' : '') + 'FACKEL ' + (P.flareCd > 0 ? Math.ceil(P.flareCd) + 's' : 'bereit');
    $('weapons').innerHTML = w;
    // Auftrag
    let mb = '<b>KEIN AUFTRAG</b><br>Landen und Menü öffnen.';
    if (mission) {
      const mt = MTYPES[mission.type];
      mb = '<b>' + mt.name.toUpperCase() + '</b> → ' + mission.dest.name + '<br>';
      if (mission.total) mb += 'Stellungen: ' + (mission.total - targetsLeft()) + '/' + mission.total + '<br>';
      if (wp) mb += (wp.d / 1000).toFixed(1) + ' km · ' + (targetsLeft() ? 'Ziel suchen' : 'Landen');
    }
    $('missionBox').innerHTML = mb;
    // Warnungen
    let warn = '';
    if (mode === 'flying') {
      if (gpws) warn = 'BODEN! HOCH!';
      else if (danger > 0.55) warn = 'ES IST NAH';
      else if (P.speed < sp.stall && !P.onGround) warn = 'ABRISS';
    }
    $('warn').textContent = warn;
    let hint = '';
    if (mode === 'flying' && P.onGround) {
      const near = World.nearestAirport(P.pos.x, P.pos.z, 700);
      if (near && P.throttle < 0.12 && !dockLock) hint = '';
      else if (P.speed < sp.takeoff) hint = 'W: Gas geben · mit ' + Math.round(sp.takeoff * 3) + ' km/h Maus nach oben';
      else hint = 'Jetzt Maus nach oben ziehen';
      if (near && dockLock === false && P.throttle > 0.05 && P.speed < 6) hint = 'S: bremsen / Gas auf 0 zum Andocken';
    }
    $('hint').textContent = hint;
  }
  const mini = $('mini'), big = $('bigmap');
  function drawMap(cv, range, headingUp, circle) {
    const c = cv.getContext('2d'), W = cv.width, cx = W / 2, s = (W / 2) / range;
    c.clearRect(0, 0, W, W);
    c.save();
    if (circle) { c.beginPath(); c.arc(cx, cx, cx - 1, 0, 6.3); c.clip(); }
    c.fillStyle = headingUp ? 'rgba(18,28,38,.8)' : 'rgba(20,30,42,.95)'; c.fillRect(0, 0, W, W);
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const tf = (x, z) => {
      const dx = x - P.pos.x, dz = z - P.pos.z;
      return headingUp ? [cx + (dx * rx + dz * rz) * s, cx - (dx * fx + dz * fz) * s] : [cx + dx * s, cx + dz * s];
    };
    c.strokeStyle = 'rgba(159,182,201,.18)'; c.lineWidth = 1;
    for (let r = 1; r <= 3; r++) { c.beginPath(); c.arc(cx, cx, cx * r / 3, 0, 6.3); c.stroke(); }
    for (const ap of World.airportsNear(P.pos.x, P.pos.z, range * 1.5)) {
      const [x, y] = tf(ap.x, ap.z);
      c.fillStyle = mission && mission.dest.id === ap.id ? '#f1d36a' : '#cfe0ee';
      const sz = circle ? 4 : 6; c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      if (!circle) { c.font = '14px Courier New'; c.fillText(ap.name, x + 8, y + 4); }
    }
    if (mission) {
      for (const t of mission.targets) if (t.alive) { const [x, y] = tf(t.pos.x, t.pos.z); c.fillStyle = '#ff4a3a'; c.fillRect(x - 2, y - 2, 4, 4); }
      const d = mission.dest; const [x, y] = tf(d.x, d.z);
      c.strokeStyle = '#f1d36a'; c.beginPath(); c.arc(x, y, 7 + Math.sin(T * 4) * 2, 0, 6.3); c.stroke();
    }
    if (cr.active && cr.dist < 1900 && Math.random() < 0.7) {
      const [x, y] = tf(cr.pos.x + (Math.random() - 0.5) * 300, cr.pos.z + (Math.random() - 0.5) * 300);
      c.fillStyle = 'rgba(255,60,50,' + (0.4 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(x, y, 5 + Math.random() * 5, 0, 6.3); c.fill();
    }
    c.restore();
    c.save(); c.translate(cx, cx); if (!headingUp) c.rotate(-P.yaw);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore();
  }

  /* ================= Hauptschleife ================= */
  let last = performance.now(), dangerSm = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (paused || !started) dt = 0;
    T += dt;
    if (started) {
      let danger = 0;
      if (mode === 'flying') updateFlight(dt);
      else if (mode === 'docked') { P.pos.y = P.pos.y; for (const p of model.props) p.rotation.z += 2 * dt; }
      if (mode !== 'dead' || true) applyPlane();
      updateWeapons(dt);
      if (mode === 'flying') danger = updateCreature(dt);
      dangerSm += (danger - dangerSm) * Math.min(1, 3 * dt);
      // Ambiente
      if (mode === 'flying' && !P.onGround) {
        ambTimer -= dt;
        if (ambTimer <= 0) {
          ambTimer = 45 + Math.random() * 50;
          const pool = mission && Math.random() < 0.55 ? LINES[mission.type] : LINES.radio;
          if (pool) say(pool[Math.floor(Math.random() * pool.length)], pool === LINES.radio ? 'FUNK' : (mission.type === 'passenger' ? 'PASSAGIER' : 'BORDFUNK'), 5);
        }
      }
      updateCamera(dt, dangerSm * dangerSm * 3.5 + (mode === 'flying' && !P.onGround ? 0.06 : 0));
      World.update(P.pos.x, P.pos.z, T, false);
      updateSnow(dt);
      updateMsg(dt);
      // Atmosphäre
      scene.fog.color.setHex(FOG).lerp(new THREE.Color(0x3a2a2c), dangerSm * 0.55);
      scene.background.copy(scene.fog.color);
      scene.fog.far = 2500 - dangerSm * 900;
      $('vignette').style.background = 'radial-gradient(ellipse at center,rgba(0,0,0,0) ' + Math.round(45 - dangerSm * 30) + '%,rgba(' + Math.round(10 + dangerSm * 90) + ',14,20,' + (0.55 + dangerSm * 0.4) + ') 100%)';
      Snd.update({ type: P.key === 'prop' ? 'prop' : P.key === 'bomber' ? 'bomber' : 'jet', throttle: P.throttle, speed: P.speed, maxSpeed: spec().maxSpeed, flying: !P.onGround, active: mode === 'flying', danger: dangerSm, gpws: gpws && mode === 'flying' });
      updateHUD(dt, dangerSm);
      if (showMap) drawMap(big, 22000, false, false);
      drawMap(mini, 7000, true, true);
    }
    if (started) renderer.render(scene, camera);
  }

  /* ================= Start ================= */
  $('btnStart').onclick = () => {
    Snd.init(); Snd.click();
    $('title').classList.add('hidden');
    if (started) return;
    started = true;
    setPlane(save.plane in PLANES && save.owned[save.plane] ? save.plane : 'prop');
    const ap = World.airportInCell(0, 0);
    lastDock = ap; placeAtAirport(ap);
    World.update(P.pos.x, P.pos.z, 0, true);
    $('hud').classList.remove('hidden');
    updateCoins();
    mode = 'docked'; dock(ap);
    menuNote = 'Willkommen in ' + ap.name + '. Nimm einen Auftrag an – und bleib nicht zu lange im Nebel.'; renderMenu();
    setTimeout(() => say('Tower ' + ap.name + ': Bleib auf Kurs. Und schau nicht zu lange nach hinten.', 'FUNK', 6), 800);
  };
  // Titelbild im Hintergrund
  (function () {
    const ap = World.airportInCell(0, 0);
    model = Models.buildProp(); scene.add(model.group);
    P.key = 'prop'; placeAtAirport(ap);
    World.update(P.pos.x, P.pos.z, 0, true);
    scene.remove(model.group); model = null;
    camera.position.set(ap.x - 300, ap.h + 40, ap.z + 300); camera.lookAt(ap.x, ap.h + 60, ap.z);
  })();
  function titleLoop(now) {
    if (started) return;
    requestAnimationFrame(titleLoop);
    T += 0.016;
    const ap = World.airportInCell(0, 0), a = T * 0.05;
    camera.position.set(ap.x + Math.cos(a) * 520, ap.h + 90 + Math.sin(T * 0.3) * 20, ap.z + Math.sin(a) * 520);
    camera.lookAt(ap.x, ap.h + 30, ap.z);
    World.update(ap.x, ap.z, T, false);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(titleLoop);
  requestAnimationFrame(frame);
  window.World = World; window.__flewby = { P, cr, get mode() { return mode; }, PLANES, save, scene, camera, setPlane, dock, startMission, crash };
})();
