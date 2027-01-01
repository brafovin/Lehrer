'use strict';
/* FLEW BY – Spiellogik */
(function () {
  THREE.ColorManagement.enabled = false;
  const $ = (id) => document.getElementById(id);

  /* ================= Daten ================= */
  const PW = 0.82;   // allgemeine Leistungsdämpfung aller Flugzeuge
  const PLANES = {
    prop: {
      name: 'Raider R-1', desc: 'Old single-seat propeller aircraft. Passengers and parcels. Sturdy, unarmed; a gun pod and up to two missiles can be fitted.',
      price: 30, maxSpeed: 90, cruise: 64, stall: 26, takeoff: 34, accel: 14, grav: 24,
      pitchRate: 1.0, rollRate: 2.1, yawRate: 0.45, turn: 0.95, missions: ['passenger', 'small'], kind: 'prop',
      hp: 60, slots: 2, gunPod: true, msl: [0, 1, 2]
    },
    biplane: {
      name: 'Sparrow Dr-2', desc: 'Open-cockpit biplane with a light machine gun. A little faster than the Raider.',
      price: 15, maxSpeed: 102, cruise: 74, stall: 24, takeoff: 30, accel: 16, grav: 24,
      pitchRate: 1.15, rollRate: 2.4, yawRate: 0.5, turn: 1.0, missions: ['passenger', 'small', 'shoot'], kind: 'prop',
      hp: 55, slots: 2, gunBase: { cd: 0.11, dmg: 10, ammo: 160, spread: 16, name: 'MG' }
    },
    jet: {
      name: 'Wraith PH-4', desc: 'Fast fighter with an internal cannon. Its missile racks fire barrages: one load, seven missiles in a row (R). Takes four small laser-guided bombs; the belly pod (C) steers them.',
      price: 110, maxSpeed: 185, cruise: 130, stall: 55, takeoff: 72, accel: 38, grav: 30,
      pitchRate: 1.15, rollRate: 2.6, yawRate: 0.35, turn: 0.85, missions: ['small', 'shoot'], kind: 'jet',
      hp: 80, slots: 3, gunBase: { cd: 0.08, dmg: 18, ammo: 260, spread: 12, name: 'CANNON' }, msl: [0, 1, 2, 3], barrage: true, bmb: [0, 2, 4], bombR: 40, laser: true
    },
    stealth: {
      name: 'Nighthawk N-117', desc: 'Faceted stealth aircraft. Very fast. Cloak (X). Bays take missiles, homing missiles that lock on by themselves (R) and find mimic airfields and ships, and two huge laser-guided bombs (camera C).',
      price: 250, maxSpeed: 235, cruise: 170, stall: 70, takeoff: 88, accel: 46, grav: 32,
      pitchRate: 1.1, rollRate: 2.4, yawRate: 0.3, turn: 0.85, missions: ['small'], kind: 'jet',
      hp: 70, slots: 3, msl: [0, 2, 4, 6], homing: [0, 2, 4, 6], bmb: [0, 1, 2], bombR: 230, laser: true, cloak: true
    },
    huey: {
      name: 'Huey UH-1', desc: 'Old transport helicopter with a large hold. Hovers, turns, lands anywhere. Two door gunners can be signed on. They do not talk much.',
      price: 50, maxSpeed: 105, cruise: 78, maxFwd: 105, climb: 28, stall: 0, takeoff: 0, accel: 0, grav: 0,
      pitchRate: 1, rollRate: 1, yawRate: 1, turn: 1, missions: ['passenger', 'small', 'large'], kind: 'prop', heli: true,
      hp: 100, slots: 8, gunPod: true, msl: [0, 4, 8, 12], gunnerUpg: true, gunnerSeats: [2], gunnerName: 'Door Gunners'
    },
    tiger: {
      name: 'Tiger KH-9', desc: 'Attack helicopter. The cannon follows the mouse; missiles can be fitted. Its nose camera (C) aims the cannon and lasers missiles onto the ground; Q/E turn while it is on.',
      price: 170, maxSpeed: 125, cruise: 92, maxFwd: 125, climb: 32, stall: 0, takeoff: 0, accel: 0, grav: 0,
      pitchRate: 1, rollRate: 1, yawRate: 1, turn: 1, missions: ['shoot', 'small'], kind: 'prop', heli: true,
      hp: 120, slots: 3, gunBase: { cd: 0.08, dmg: 16, ammo: 220, spread: 8, name: 'CANNON (mouse)', turret: true }, msl: [0, 4, 8, 14], heliCam: true
    },
    sr71: {
      name: 'Blackbird SR-71', desc: 'The fastest thing in the sky. Light cannon, cloak (X). Missiles, bombs and up to six homing missiles (auto lock, R) can be fitted. Flies every kind of contract.',
      price: 360, maxSpeed: 400, cruise: 300, stall: 85, takeoff: 100, accel: 60, grav: 36,
      pitchRate: 0.95, rollRate: 2.0, yawRate: 0.3, turn: 0.8, missions: ['passenger', 'small', 'large', 'shoot', 'bomb'], kind: 'jet',
      hp: 130, slots: 6, gunBase: { cd: 0.07, dmg: 20, ammo: 260, spread: 10, name: 'CANNON' }, msl: [0, 4, 8, 12], bmb: [0, 3, 6, 10], homing: [0, 2, 4, 6], cloak: true
    },
    bomber: {
      name: 'Fortress B-17', desc: 'Heavy bomber with an enormous hold and a tank gun in the nose: one large shot (Space). Up to two gunners, front and tail; more bombs can be fitted.',
      price: 100, maxSpeed: 108, cruise: 78, stall: 36, takeoff: 44, accel: 10, grav: 22,
      pitchRate: 0.7, rollRate: 1.3, yawRate: 0.3, turn: 0.7, missions: ['large', 'bomb', 'shoot'], kind: 'bomber',
      hp: 220, slots: 14, bmb: [6, 12, 18, 24], gunnerUpg: true, gunnerSeats: [1, 2], gunnerName: 'Gunners',
      gunBase: { cd: 2.4, dmg: 260, ammo: 16, spread: 0, name: 'TANK GUN', shell: true }
    },
    cessna: {
      name: 'Wren C-72', desc: 'Small single-engine high-wing aircraft. Unarmed. Carries flares and little else. Some pilots have paid a great deal to have something fitted under the belly. Nobody who used it has asked for a refund.',
      price: 0, maxSpeed: 82, cruise: 60, stall: 22, takeoff: 28, accel: 13, grav: 22,
      pitchRate: 1.05, rollRate: 2.3, yawRate: 0.5, turn: 1.0, missions: ['passenger', 'small'], kind: 'prop',
      hp: 45, slots: 3, speerUpg: true
    },
    courier: {
      name: 'Courier T-8', desc: 'Twin-turboprop regional transport. Fast, roomy, unarmed. A gun pod, up to four missiles or bomb racks can be fitted.',
      price: 80, maxSpeed: 150, cruise: 115, stall: 40, takeoff: 52, accel: 20, grav: 26,
      pitchRate: 0.85, rollRate: 1.6, yawRate: 0.35, turn: 0.8, missions: ['passenger', 'small', 'large', 'shoot', 'bomb'], kind: 'prop',
      hp: 110, slots: 16, gunPod: true, bmb: [0, 4, 8, 12], msl: [0, 2, 4]
    },
    galaxy: {
      name: 'Titan G-5', desc: 'Giant strategic transport. Slow to turn, enormous hold. Its racks take a few very large bombs, and it carries four cruise missiles: mark a target on the map (M), point the nose at it, fire with Space once the lock turns green.',
      price: 400, maxSpeed: 135, cruise: 105, stall: 45, takeoff: 58, accel: 9, grav: 22,
      pitchRate: 0.55, rollRate: 1.0, yawRate: 0.25, turn: 0.6, missions: ['large', 'small', 'bomb'], kind: 'jet',
      hp: 320, slots: 30, bmb: [2, 3, 4, 6], bigBomb: true, cruiseMsl: 4
    },
    b2: {
      name: 'Shroud S-2', desc: 'Flying-wing stealth bomber. Cloak (X). Its belly camera (C) steers falling bombs, and it carries eight cruise missiles: mark a target on the map (M), point the nose at it, fire with Space once the lock turns green.',
      price: 480, maxSpeed: 175, cruise: 135, stall: 50, takeoff: 66, accel: 22, grav: 26,
      pitchRate: 0.75, rollRate: 1.4, yawRate: 0.25, turn: 0.7, missions: ['large', 'small', 'bomb'], kind: 'jet',
      hp: 180, slots: 8, bmb: [16, 24, 32, 40], laser: true, cruiseMsl: 8, cloak: true
    },
    blackhawk: {
      name: 'Shade SH-60', desc: 'Stealth helicopter. Quiet, fast, chin gun follows the mouse. Cloak (X): almost invisible, the thing in the fog loses its trail. Barrage racks: seven missiles per load (R), also aimed by the nose camera (C).',
      price: 210, maxSpeed: 135, cruise: 100, maxFwd: 135, climb: 34, stall: 0, takeoff: 0, accel: 0, grav: 0,
      pitchRate: 1, rollRate: 1, yawRate: 1, turn: 1, missions: ['passenger', 'small', 'large', 'shoot'], kind: 'prop', heli: true,
      hp: 140, slots: 10, gunBase: { cd: 0.09, dmg: 13, ammo: 240, spread: 10, name: 'CHIN GUN (mouse)', turret: true }, msl: [0, 1, 2, 3], barrage: true, heliCam: true, cloak: true
    },
    gunship: {
      name: 'Warden GS-13', desc: 'Heavily armoured four-engine gunship. Switch on the camera (C) to work the side guns: Space 25 mm, R 40 mm, B 105 mm.',
      price: 320, maxSpeed: 120, cruise: 92, stall: 38, takeoff: 50, accel: 13, grav: 24,
      pitchRate: 0.7, rollRate: 1.2, yawRate: 0.3, turn: 0.75, missions: ['small', 'large', 'shoot'], kind: 'bomber',
      hp: 420, slots: 12, gunship: true
    },
    airship: {
      name: 'Leviathan LZ-9', desc: 'Rigid airship. The largest thing in the sky, with four gunners aboard. The autopilot holds course and altitude. Two cruise missiles (map M, Space). Takes homing missiles, bombs and a gondola cannon on the camera (C, fire with Space).',
      price: 280, maxSpeed: 88, cruise: 70, maxFwd: 88, climb: 15, stall: 0, takeoff: 0, accel: 0, grav: 0,
      pitchRate: 1, rollRate: 1, yawRate: 1, turn: 1, missions: ['passenger', 'small', 'large'], kind: 'prop', heli: true, airship: true,
      hp: 500, slots: 40, cruiseMsl: 2, gunners: 4, gunnerName: 'Gunners', homing: [0, 2, 4, 6], bmb: [0, 10, 20, 40], bombR: 60, camGunUpg: true
    },
    wyvern: {
      name: 'Wyvern MK5', desc: 'Black two-seater from before the war, never built in numbers. Swing wings that fold all the way forward, canards, four lift nozzles: K switches to VTOL. A railgun in place of a gun, one shot at a time. Lock-on missiles (R), cruise missiles (M), guided bombs and a laser marker for the orbital strike (C), scan view (J), cloak (X). The back seat works the tail gun.',
      price: 520, maxSpeed: 330, cruise: 240, stall: 58, takeoff: 76, accel: 54, grav: 32, maxFwd: 70, climb: 28,
      pitchRate: 1.25, rollRate: 2.7, yawRate: 0.4, turn: 0.95, missions: ['passenger', 'small', 'shoot', 'bomb'], kind: 'jet', secret: true,
      hp: 160, slots: 3, gunBase: { cd: 1.3, dmg: 2400, ammo: 40, spread: 0, name: 'RAILGUN', rail: true, r: 60 }, homing: [4, 6, 8, 12], cruiseMsl: 4, bmb: [2, 4, 6], bombR: 140, laser: true,
      scan: true, cloak: true, speerX: { T: 5, R: 2600, cd: 90, col: 0xff5030, name: 'ORBITAL STRIKE' }, gunners: 1, gunnerName: 'Tail Gunner', vtol: true
    },
    // seltene Maschinen: nicht im Laden, sie stehen in Hallen fremder Flughäfen und werden dort gekauft
    a10: {
      name: 'Warthog A-10', desc: 'Built around its gun: a seven-barrelled cannon that empties itself in long, rolling bursts. Slow, ugly, almost impossible to bring down. Racks for missiles and bombs under straight wings.',
      price: 420, maxSpeed: 150, cruise: 110, stall: 42, takeoff: 56, accel: 26, grav: 28,
      pitchRate: 1.0, rollRate: 2.0, yawRate: 0.4, turn: 0.95, missions: ['small', 'shoot', 'bomb'], kind: 'jet', secret: true, rare: true,
      hp: 300, slots: 3, gunBase: { cd: 0.03, dmg: 24, ammo: 1350, spread: 7, name: 'AVENGER CANNON' }, msl: [0, 2, 4, 6], bmb: [0, 4, 8], bombR: 50
    },
    concorde: {
      name: 'Concorde SST', desc: 'A supersonic airliner, long and white, with a nose that drops for landing. Very fast, very thirsty, a long way to stop. Unarmed. Carries passengers and freight across the whole map in minutes.',
      price: 900, maxSpeed: 380, cruise: 300, stall: 78, takeoff: 92, accel: 44, grav: 30,
      pitchRate: 0.6, rollRate: 1.2, yawRate: 0.25, turn: 0.6, missions: ['passenger', 'small', 'large'], kind: 'jet', secret: true, rare: true,
      hp: 160, slots: 12
    },
    bizjet: {
      name: 'Gull BJ-7', desc: 'A small business jet: leather seats, a tiny galley, two engines at the tail. Quick and comfortable, light on its feet. Unarmed.',
      price: 340, maxSpeed: 240, cruise: 180, stall: 46, takeoff: 58, accel: 34, grav: 28,
      pitchRate: 1.0, rollRate: 2.0, yawRate: 0.35, turn: 0.85, missions: ['passenger', 'small'], kind: 'jet', secret: true, rare: true,
      hp: 70, slots: 4
    },
    chinook: {
      name: 'Chinook CH-47', desc: 'Two rotors, one long box. Lifts more than anything else that hovers; the back ramp takes anything that fits. Door gunners can be signed on.',
      price: 380, maxSpeed: 100, cruise: 74, maxFwd: 100, climb: 24, stall: 0, takeoff: 0, accel: 0, grav: 0,
      pitchRate: 1, rollRate: 1, yawRate: 0.8, turn: 1, missions: ['passenger', 'small', 'large'], kind: 'prop', heli: true, secret: true, rare: true,
      hp: 220, slots: 18, gunPod: true, gunnerUpg: true, gunnerSeats: [2], gunnerName: 'Door Gunners'
    },
    v280: {
      name: 'Valor V-280', desc: 'A tilt-rotor: K swings the rotors up and she hovers like a helicopter, K again and she flies like an aircraft. Roomy cabin, door gunners, a gun pod and missiles can be fitted.',
      price: 560, maxSpeed: 155, cruise: 120, stall: 40, takeoff: 46, accel: 22, grav: 26, maxFwd: 60, climb: 22,
      pitchRate: 0.9, rollRate: 1.6, yawRate: 0.4, turn: 0.85, missions: ['passenger', 'small', 'large', 'shoot'], kind: 'prop', vtol: true, secret: true, rare: true,
      hp: 150, slots: 10, gunPod: true, msl: [0, 2, 4], gunnerUpg: true, gunnerSeats: [2], gunnerName: 'Door Gunners'
    },
    tu160: {
      name: 'Blackjack Tu-160', desc: 'A white swing-wing bomber, the size of a small airfield. The wings spread for take-off and fold back as she speeds up. A deep bomb bay and twelve cruise missiles: mark a target on the map (M), point the nose at it, fire with Space once the lock turns green.',
      price: 1100, maxSpeed: 340, cruise: 250, stall: 72, takeoff: 90, accel: 40, grav: 30,
      pitchRate: 0.55, rollRate: 1.0, yawRate: 0.22, turn: 0.55, missions: ['large', 'bomb', 'shoot'], kind: 'jet', secret: true, rare: true,
      hp: 320, slots: 16, bmb: [8, 16, 24, 32], bombR: 60, cruiseMsl: 12
    },
    u2: {
      name: 'Dragon Lady U-2', desc: 'A black glider with a jet in it, built to fly very high and very far. Hard to land, gentle in the air, glides for ages. The scan view (C) shows what hides on the ground. Unarmed.',
      price: 460, maxSpeed: 190, cruise: 140, stall: 30, takeoff: 38, accel: 22, grav: 16,
      pitchRate: 0.75, rollRate: 1.0, yawRate: 0.3, turn: 0.7, missions: ['small'], kind: 'jet', secret: true, rare: true,
      hp: 60, slots: 2, scan: true
    },
    ju52: {
      name: 'Tante Ju Ju 52', desc: 'Three engines, a corrugated skin and a cabin with wicker seats. Slow and patient, she lands on almost anything. Old pilots call her auntie. A dorsal gunner can be signed on.',
      price: 240, maxSpeed: 92, cruise: 66, stall: 24, takeoff: 30, accel: 12, grav: 22,
      pitchRate: 0.75, rollRate: 1.4, yawRate: 0.35, turn: 0.75, missions: ['passenger', 'small', 'large'], kind: 'prop', secret: true, rare: true,
      hp: 170, slots: 10, gunnerUpg: true, gunnerSeats: [1], gunnerName: 'Dorsal Gunner'
    }
  };
  const MTYPES = {
    passenger: { name: 'Passenger', desc: 'A single passenger. Talks. Sometimes too much.' },
    small: { name: 'Small Cargo', desc: 'A single parcel. Something inside is warm.' },
    large: { name: 'Heavy Cargo', desc: 'Heavy crates in the hold. Nobody says what is inside.' },
    shoot: { name: 'Strike', desc: 'Destroy 4 positions with cannon, machine gun or missiles, then return to the airfield.', targets: 4 },
    bomb: { name: 'Bombing Run', desc: 'Erase 6 positions from the air, then return to the airfield.', targets: 6 }
  };
  const GB = 46; // Bombenfall

  /* ================= Speicher ================= */
  // Zwei Startmodi mit getrennten Spielständen: DEV (Testmenü, Karten-Teleport, ohne Zwischensequenzen) und REG (wie richtig gespielt)
  let GMODE = 'reg'; try { GMODE = localStorage.getItem('flewby.mode') === 'dev' ? 'dev' : 'reg'; } catch (e) { }
  const DEVM = GMODE === 'dev', SAVE_KEY = DEVM ? 'flewby.save' : 'flewby.save.reg';
  let save = { coins: 0, owned: { cessna: true }, plane: 'cessna', counter: 0 };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.owned) save = s; } catch (e) { }
  save.owned.cessna = true; save.gear = save.gear || {}; save.gearOff = save.gearOff || {}; save.upg = save.upg || {}; save.inv = save.inv || {}; save.hp = save.hp || {};
  const gearOn = (id) => !!save.gear[id] && !save.gearOff[id];
  save.disc = save.disc || {}; save.sfx = save.sfx || {}; save.sact = save.sact || {};
  for (const S of World.SITES) if (save.sfx[S.kind]) S.fx.lit = true;
  save.st = save.st || { hj: 0, km: 0, plow: 0, sites: {} }; save.st.sites = save.st.sites || {}; save.rw = save.rw || {};
  homeCfgSync();
  save.inv = {};   // alte Verbrauchsgüter (Fackeln/Reparaturkits) gibt es nicht mehr
  let wiped = false;
  function persist() { if (wiped) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

  /* ================= Renderer ================= */
  const FOG = 0x928a93;   // warmer Dämmerdunst
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.localClippingEnabled = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.Fog(FOG, 150, 2500);
  const camera = new THREE.PerspectiveCamera(68, 1, 1, 9000);
  /* Grafikstufen (gerätebezogen, nicht im Spielstand): Medium = bisherige Optik. Low rendert kleiner und mit weniger Teilchen,
     High nutzt die Pixeldichte des Bildschirms, aber höchstens 1,5. FPS-Deckel 60 (Standard) oder 30. */
  const GFX_PRE = { low: { res: 0.38, fx: 0.45 }, medium: { res: 0.5, fx: 1 }, high: { res: 0.5, fx: 1, dpr: true } };
  const gfx = { q: 'medium', fps: 60, mon: false, lost: false };
  try { const g = JSON.parse(localStorage.getItem('flewby_gfx') || '{}'); if (GFX_PRE[g.q]) gfx.q = g.q; if (g.fps === 30) gfx.fps = 30; gfx.mon = !!g.mon; } catch (e) { }
  const gfxSave = () => { try { localStorage.setItem('flewby_gfx', JSON.stringify({ q: gfx.q, fps: gfx.fps, mon: gfx.mon })); } catch (e) { } };
  const DPR = () => Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
  function resize() {
    const w = innerWidth, h = innerHeight, G = GFX_PRE[gfx.q], k = G.res * (G.dpr ? DPR() : 1);
    renderer.setPixelRatio(1);
    renderer.setSize(Math.max(2, Math.floor(w * k)), Math.max(2, Math.floor(h * k)), false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  // WebGL-Kontextverlust (Treiber-Reset, GPU-Timeout): nicht mehr zeichnen, Hinweis zeigen; three.js baut beim Restore alles neu auf
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gfx.lost = true; let d = $('gfxLost'); if (!d) { d = document.createElement('div'); d.id = 'gfxLost'; d.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:99;background:rgba(8,10,16,.82);color:#e8e0d4;font:16px "Courier New",monospace;text-align:center;padding:20px'; d.innerHTML = 'The graphics driver was reset.<br><br>Recovering...<br><br><small>If this keeps happening, set Graphics to LOW and the frame limit to 30 in Settings.</small>'; document.body.appendChild(d); } d.style.display = 'flex'; }, false);
  canvas.addEventListener('webglcontextrestored', () => { gfx.lost = false; if (window.__gpuReset) window.__gpuReset(); resize(); const d = $('gfxLost'); if (d) d.style.display = 'none'; }, false);
  const hemi = new THREE.HemisphereLight(0xe6d6c6, 0x6a5c56, 1.06); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd0a0, 0.85); sun.position.set(-0.6, 0.38, 0.5); scene.add(sun);
  // Landescheinwerfer: warmer Lichtkegel vor dem Flugzeug (vor allem nachts)
  const lamp = new THREE.SpotLight(0xffd6a0, 3.2, 900, 0.36, 0.65, 0); scene.add(lamp); scene.add(lamp.target);
  /* Tag-Nacht-Zyklus: 60 min Nacht, 10 min Tag (mit Whiteout). Läuft nach Uhrzeit, also auch über Neuladen hinweg. */
  const CYCLE = 4200, NIGHT_LEN = 3600, RAMP = 90;
  let dayOverride = null;
  function dayCycle() {
    const t = dayOverride !== null ? dayOverride : ((Date.now() / 1000 + (save.dayShift || 0)) % CYCLE + CYCLE) % CYCLE;
    const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    return { t, k: sm(NIGHT_LEN, NIGHT_LEN + RAMP, t) * (1 - sm(CYCLE - RAMP, CYCLE, t)) };
  }
  const C = (h) => new THREE.Color(h);
  const NIGHT = { fog: C(0x233150), fogB: C(0x34405a), top: C(0x070b1a), hemiS: C(0x7f96cc), hemiG: C(0x26283a), sun: C(0xb4c4ec), glow: C(0x5a70a8) };
  const DAY = { fog: C(0xdedad5), fogB: C(0xe6e2dc), top: C(0xd8d6d4), hemiS: C(0xfff3e6), hemiG: C(0xc4beb8), sun: C(0xfff0de), glow: C(0xffe0c0) };
  const _c1 = new THREE.Color(), _c2 = new THREE.Color();
  // Himmelskuppel: Horizont = Nebelfarbe, oben dämmriges Blauviolett, warmes Glühen Richtung Sonne
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { hor: { value: new THREE.Color(FOG) }, top: { value: new THREE.Color(0x56597a) }, glow: { value: new THREE.Color(0xffa870) }, sdir: { value: sun.position.clone().normalize() }, gk: { value: 1 } },
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 hor, top, glow, sdir; uniform float gk; varying vec3 vd; void main(){ float h = clamp(vd.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.6)); vec2 a = normalize(vd.xz + 1e-5), b = normalize(sdir.xz); float s = max(dot(a, b), 0.0); c += glow * (pow(s, 5.0) * 0.32 + pow(s, 40.0) * 0.25) * (1.0 - smoothstep(0.0, 0.4, h)) * gk; gl_FragColor = vec4(c, 1.0); }',
    side: THREE.BackSide, depthWrite: false, fog: false
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const SKY_TOP = new THREE.Color(0x56597a);
  const starPos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const a = Math.random() * 6.283, y = 0.08 + Math.pow(Math.random(), 0.7) * 0.92, r = Math.sqrt(1 - y * y); starPos[i * 3] = Math.cos(a) * r * 4500; starPos[i * 3 + 1] = y * 4500; starPos[i * 3 + 2] = Math.sin(a) * r * 4500; }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false, depthWrite: false }));
  stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);

  World.init(scene);

  // Schnee
  const FLK = 1500, FL = 380, FH = 260;
  const flakePos = new Float32Array(FLK * 3);
  for (let i = 0; i < FLK; i++) { flakePos[i * 3] = (Math.random() * 2 - 1) * FL; flakePos[i * 3 + 1] = (Math.random() * 2 - 1) * FH; flakePos[i * 3 + 2] = (Math.random() * 2 - 1) * FL; }
  const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  let snowNearT = 0, snowNearD = 0, snowWk = 1;
  const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xfff4e6, size: 1.3, transparent: true, opacity: 0.85, depthWrite: false }));
  flakes.frustumCulled = false; scene.add(flakes);
  // Hallen-Maske: Teilchen innerhalb der Halle, in der man steht, werden nicht gezeichnet (draußen vor dem Tor schon)
  const snowMask = { c: { value: new THREE.Vector2() }, a: { value: new THREE.Vector2(1, 0) }, h: { value: new THREE.Vector3(0, 0, -1e9) } };
  function snowMasked(m) { m.onBeforeCompile = (sh) => { sh.uniforms.uMC = snowMask.c; sh.uniforms.uMA = snowMask.a; sh.uniforms.uMH = snowMask.h;
    sh.vertexShader = 'uniform vec2 uMC; uniform vec2 uMA; uniform vec3 uMH;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = modelMatrix * vec4(transformed, 1.0); vec2 d = wq.xz - uMC; float u = dot(d, uMA), v = dot(d, vec2(-uMA.y, uMA.x)); if (abs(u) < uMH.x && abs(v) < uMH.y && wq.y < uMH.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }'); }; m.needsUpdate = true; }
  snowMasked(flakes.material);
  const gfxParticles = () => { const f = GFX_PRE[gfx.q].fx; flakeGeo.setDrawRange(0, Math.floor(FLK * f)); if (window.__nearGeo) { nearGeo.setDrawRange(0, Math.floor(NN * f)); nrGeo.setDrawRange(0, Math.floor(NR * f) * 2); } };
  // Innenräume außerhalb der Hallen (Café, Tower, McMurray-Haus, Werkstatt): Schnee und Regen in diesem Kasten nicht zeichnen
  function roofMask(W2, mx, mz, hu, hv, top) { const [cx, cz] = W2(mx, mz), [ex, ez] = W2(mx + 1, mz); snowMask.c.value.set(cx, cz); snowMask.a.value.set(ex - cx, ez - cz).normalize(); snowMask.h.value.set(hu, hv, top); }
  function roofTick() {
    if (!foot.on) return false;
    if (foot.A && foot.A.ap.id === '0,0') { const ap = foot.A.ap, [lx, lz] = apL(ap, foot.x, foot.z), C = Hangars.CAFE, T = Hangars.TOWER, W2 = (x, z) => apW(ap, x, z), fy = foot.y - ap.h;
      if (C && Math.abs(lx - C.x) < 8 && Math.abs(lz - C.z) < 6 && fy < 7) { roofMask(W2, C.x, C.z, 8.3, 6.3, ap.h + 7); return true; }
      if (T && fy > T.y - 1.5 && Math.abs(lx - T.x) < 6.2 && Math.abs(lz - T.z) < 6.2) { roofMask(W2, T.x, T.z, 6.4, 6.4, ap.h + T.y + 4.5); return true; }
      if (T && fy < T.y - 1.5 && Math.abs(lx - T.x) < 5.1 && lz > T.z - 10.8 && lz < T.z + 3.6) { roofMask(W2, T.x, T.z - 3.6, 5.3, 7.4, ap.h + T.y - 0.3); return true; }
      return false; }
    if (!foot.A && vil.house) { const h = vil.house, [lx, lz] = h.L2(foot.x, foot.z);
      if (Math.abs(lx) < 6.2 && lz > -4.7 && lz < 4.6) { roofMask(h.W2, 0, -0.05, 6.4, 4.8, h.Hf + 6.5); return true; }
      if (lx > 8.1 && lx < 13.9 && lz > -2.4 && lz < 2.4) { roofMask(h.W2, 11, 0, 3.0, 2.4, h.Hf + 3.6); return true; } }
    return false; }
  function snowMaskSet(A, hg) {
    if (!A || !hg || !hg.inside) { snowMask.h.value.set(0, 0, -1e9); return; }
    const r = hg.inside, ap = A.ap, mx = (r[0] + r[1]) / 2, mz = (r[2] + r[3]) / 2, [cx, cz] = apW(ap, mx, mz), [ex, ez] = apW(ap, mx + 1, mz);
    snowMask.c.value.set(cx, cz); snowMask.a.value.set(ex - cx, ez - cz).normalize();
    // u entlang lokal x, v entlang lokal z (Vorzeichen egal, da symmetrisch)
    snowMask.h.value.set((r[1] - r[0]) / 2 + 0.4, (r[3] - r[2]) / 2 + 0.4, ap.h + (hg.S && hg.S.hW ? hg.S.hW + 8 : 30)); }
  // Wetter-Nahfeld: dichter Schnee (Blizzard) und Regen direkt um die Kamera, ohne Nebel
  const NN = 2600, NL = 55, NH = 36, nearPos = new Float32Array(NN * 3);
  for (let i = 0; i < NN; i++) { nearPos[i * 3] = (Math.random() * 2 - 1) * NL; nearPos[i * 3 + 1] = (Math.random() * 2 - 1) * NH; nearPos[i * 3 + 2] = (Math.random() * 2 - 1) * NL; }
  const nearGeo = new THREE.BufferGeometry(); nearGeo.setAttribute('position', new THREE.BufferAttribute(nearPos, 3));
  const nearSnow = new THREE.Points(nearGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.32, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  nearSnow.frustumCulled = false; nearSnow.visible = false; scene.add(nearSnow); snowMasked(nearSnow.material);
  const NR = 700, nrPos = new Float32Array(NR * 3), nrSeg = new Float32Array(NR * 6);
  for (let i = 0; i < NR; i++) { nrPos[i * 3] = (Math.random() * 2 - 1) * NL; nrPos[i * 3 + 1] = (Math.random() * 2 - 1) * NH; nrPos[i * 3 + 2] = (Math.random() * 2 - 1) * NL; }
  const nrGeo = new THREE.BufferGeometry(); nrGeo.setAttribute('position', new THREE.BufferAttribute(nrSeg, 3));
  const nearRain = new THREE.LineSegments(nrGeo, new THREE.LineBasicMaterial({ color: 0xb8c8d4, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  nearRain.frustumCulled = false; nearRain.visible = false; scene.add(nearRain); snowMasked(nearRain.material);
  window.__nearGeo = true; gfxParticles();
  function nearWxTick(dt, cam, vel, inRoom) {
    const sk = inRoom ? 0 : Math.min(1, wx.storm * 1.0 + wx.snow * 0.35), rk = inRoom ? 0 : wx.rain;
    nearSnow.visible = sk > 0.03; nearRain.visible = rk > 0.03;
    const wrap = (a, j, L, H) => { if (a[j] < -L) a[j] += 2 * L; else if (a[j] > L) a[j] -= 2 * L; if (a[j + 1] < -H) a[j + 1] += 2 * H; else if (a[j + 1] > H) a[j + 1] -= 2 * H; if (a[j + 2] < -L) a[j + 2] += 2 * L; else if (a[j + 2] > L) a[j + 2] -= 2 * L; };
    if (nearSnow.visible) { nearSnow.material.opacity = 0.9 * sk; const gx = 4 + wx.storm * 46 + Math.sin(T * 0.7) * wx.storm * 14, gy = -5 - wx.storm * 6, gz = 2 + wx.storm * 20;
      for (let i = 0; i < NN; i++) { const j = i * 3; nearPos[j] -= (vel.x - gx) * dt; nearPos[j + 1] -= (vel.y - gy) * dt; nearPos[j + 2] -= (vel.z - gz) * dt; wrap(nearPos, j, NL, NH); }
      nearGeo.attributes.position.needsUpdate = true; nearSnow.position.copy(cam); }
    if (nearRain.visible) { nearRain.material.opacity = 0.55 * rk; const fall = 26, rx = vel.x - 3, ry = vel.y + fall, rz = vel.z - 1.5, sp = Math.hypot(rx, ry, rz) || 1, k = Math.min(4, 0.9 + sp * 0.02) / sp;
      for (let i = 0; i < NR; i++) { const j = i * 3, q = i * 6; nrPos[j] -= rx * dt; nrPos[j + 1] -= (vel.y + fall) * dt * -1 * -1; nrPos[j + 2] -= rz * dt; wrap(nrPos, j, NL, NH);
        nrSeg[q] = nrPos[j]; nrSeg[q + 1] = nrPos[j + 1]; nrSeg[q + 2] = nrPos[j + 2]; nrSeg[q + 3] = nrPos[j] + rx * k; nrSeg[q + 4] = nrPos[j + 1] + ry * k; nrSeg[q + 5] = nrPos[j + 2] + rz * k; }
      nrGeo.attributes.position.needsUpdate = true; nearRain.position.copy(cam); }
  }

  /* ================= Zustand ================= */
  const P = {
    pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, speed: 0, throttle: 0, onGround: true,
    key: save.plane, vel: new THREE.Vector3(), airTime: 0,
    ammo: { cannon: 0, missiles: 0, bombs: 0 }, flares: 4, flareCd: 0, quat: new THREE.Quaternion(), hp: 60, maxHp: 60
  };
  let stormK = 0, borderK = 0, stormT = 0, lightT = 3, stormWarned = false;
  /* Wetter: wechselt von selbst. clear · snow · fog · blizzard · rain (sehr selten). Zuhause schlafen überspringt es. */
  const WX = { clear: { n: 'CLEAR', d: [420, 900] }, snow: { n: 'SNOW', d: [360, 780] }, fog: { n: 'FOG', d: [240, 540] }, blizzard: { n: 'BLIZZARD', d: [200, 420] }, rain: { n: 'RAIN', d: [180, 330] } };
  const wx = { k: 'clear', left: 600, fog: 0, storm: 0, rain: 0, snow: 0, said: '' };
  function wxPick(no) { const w = [['clear', 40], ['snow', 30], ['fog', 18], ['blizzard', 9], ['rain', 3]].filter((q) => q[0] !== no && q[0] !== wx.k); let r = Math.random() * w.reduce((a, q) => a + q[1], 0); for (const q of w) { r -= q[1]; if (r <= 0) return q[0]; } return 'clear'; }
  function wxSet(k, dur) { if (wx.k === 'blizzard' && k !== 'blizzard' && save.fl === 1) setTimeout(() => say('The blizzard has blown itself out. The contracts on your desk will not fly themselves.', '', 5.5), 9000); wx.k = k; const d = WX[k].d; wx.left = dur || d[0] + Math.random() * (d[1] - d[0]); save.wx = { k, left: Math.round(wx.left) }; persist(); }
  function wxTick(dt) {
    foot.roofIn = roofTick(); if (!(foot.on && foot.room && foot.A) && !foot.roofIn) snowMaskSet(null);
    if (!started) return;
    wx.left -= dt; if (wx.left <= 0) wxSet(wxPick());
    if (save.wx && Math.abs(save.wx.left - wx.left) > 20) { save.wx.left = Math.round(wx.left); persist(); }
    const ease = (v, to, r) => v + (to - v) * Math.min(1, dt * r);
    wx.fog = ease(wx.fog, wx.k === 'fog' ? 1 : wx.k === 'blizzard' ? 0.55 : 0, 0.08);
    wx.storm = ease(wx.storm, wx.k === 'blizzard' ? 1 : 0, 0.08);
    wx.rain = ease(wx.rain, wx.k === 'rain' ? 1 : 0, 0.1);
    wx.snow = ease(wx.snow, wx.k === 'snow' ? 1 : 0, 0.1);
    if (wx.said !== wx.k && wx.storm + wx.fog + wx.rain + wx.snow > 0.35 && mode === 'flying' && !foot.room) { wx.said = wx.k;
      const L = { snow: 'It starts to snow properly now, big flakes, straight down.', fog: 'Fog comes in off the ground. The world gets small: a hundred metres, then less.', blizzard: 'A blizzard. The wind leans on everything, and the snow comes sideways. Somewhere sensible would be a good place to be.', rain: 'Rain. Real rain, on the snow. It has not done that in years. Nobody quite knows what to make of it.' }[wx.k];
      if (L) say(L, '', 5.5); }
    if (wx.k === 'clear') wx.said = 'clear';
  }
  { const w = save.wx; if (w && WX[w.k]) { wx.k = w.k; wx.left = w.left || 300; wx.said = w.k; } }
  let mode = 'title'; // title | docked | flying | dead
  let paused = false, T = 0, started = false;
  let model = null, mission = null, lastDock = null, dockLock = false, cockpit = false, invertY = false, invertM = false, showMap = false;
  const camQuat = new THREE.Quaternion();
  const keys = {}, KEYS = keys;

  /* ----- Aufrüstung, Inventar, Gesundheit ----- */
  const BUILD = { prop: Models.buildProp, biplane: Models.buildBiplane, jet: Models.buildJet, stealth: Models.buildStealth, sr71: Models.buildSR71, huey: Models.buildHuey, tiger: Models.buildTiger, bomber: Models.buildBomber, cessna: Models.buildCessna, gunship: Models.buildGunship, courier: Models.buildTurboprop, galaxy: Models.buildGalaxy, b2: Models.buildB2, blackhawk: Models.buildBlackhawk, wyvern: Models.buildWyvern, airship: Models.buildAirship, a10: Models.buildA10, concorde: Models.buildConcorde, bizjet: Models.buildBizjet, chinook: Models.buildChinook, v280: Models.buildV280, tu160: Models.buildTu160, u2: Models.buildU2, ju52: Models.buildJu52 };
  const ITEMS = {};   // keine Verbrauchsgüter mehr
  const FLARES = { prop: 4, biplane: 4, huey: 8, tiger: 10, jet: 8, stealth: 6, bomber: 12, sr71: 10, cessna: 10, courier: 10, galaxy: 16, b2: 12, blackhawk: 12, airship: 6, gunship: 24, wyvern: 12, a10: 24, concorde: 8, bizjet: 6, chinook: 14, v280: 12, tu160: 20, u2: 6, ju52: 8 };
  const GEAR = {
    radar: { name: 'Radar', price: 60, desc: 'Radar scope for the cockpit.' },
    horizon: { name: 'Artificial Horizon', price: 40, desc: 'Attitude display for pitch and roll.' },
    gpws: { name: 'Ground Warning', price: 50, desc: 'Warns of terrain and water ahead.' },
    nav: { name: 'Navigator', price: 90, desc: 'On the big map (G): search any place you have already found and go there. Lands you on its runway, or as close as it can. The search box sits top left on the map.' }
  };
  const UPG_BASE = { gun: 40, missiles: 55, bombs: 50, gunner: 90, engine: 70, armor: 50, cargo: 35, homing: 85, camgun: 120, speer: 0 };
  const UPG_NAMES = { gun: 'Gun', missiles: 'Missiles', bombs: 'Bombs', gunner: 'Tail Gunner', engine: 'Engine', armor: 'Armour', cargo: 'Hold', homing: 'Homing Missiles', camgun: 'Gondola Cannon', speer: 'SPEER' };
  const upgName = (key, id) => id === 'gun' && PLANES[key].gunPod ? 'Gun pod' : id === 'gunner' && PLANES[key].gunnerName ? PLANES[key].gunnerName : id === 'missiles' && PLANES[key].barrage ? 'Barrage Racks' : UPG_NAMES[id];
  const GUN_AM = [1, 1.6, 2.4, 3.4], GUN_DM = [1, 1.12, 1.25, 1.4], POD_AM = [0, 1, 1.8, 2.6], POD_DM = [0, 1, 1.15, 1.3];
  const effCache = {};
  const lvl = (key, id) => ((save.upg[key] || {})[id]) || 0;
  function upgradesFor(key) {
    const b = PLANES[key], out = [];
    if (b.gunBase || b.gunPod) out.push({ id: 'gun', max: 3 });
    if (b.msl) out.push({ id: 'missiles', max: b.msl.length - 1 });
    if (b.bmb) out.push({ id: 'bombs', max: b.bmb.length - 1 });
    if (b.homing) out.push({ id: 'homing', max: b.homing.length - 1 });
    if (b.gunnerUpg) out.push({ id: 'gunner', max: b.gunnerSeats ? b.gunnerSeats.length : 1 });
    if (b.camGunUpg) out.push({ id: 'camgun', max: 1 });
    if (b.speerUpg) out.push({ id: 'speer', max: 1 });
    out.push({ id: 'engine', max: 3 }, { id: 'armor', max: 3 }, { id: 'cargo', max: 3 });
    return out;
  }
  function upgCost(key, id, level) { if (id === 'speer') return 80000; const m = 0.6 + PLANES[key].price / 200; return Math.max(10, Math.round(UPG_BASE[id] * (level + 1) * m / 5) * 5); }
  /* ================= Upgrade-Pakete (Tuning-Shop) =================
     Ein Paket pro Maschine: eigene Optik (Models.ultLook), neue Werte (fx) und Fähigkeiten.
     Tasten: Z Fähigkeit, X Modus, U Ultimate, J Scan, B zweite Waffe, M + Klick Teleport/Meteore. */
  const RAIL = (o) => Object.assign({ cd: 0.2, dmg: 650, ammo: 80, spread: 0, name: 'RAILGUN', rail: true, r: 40 }, o || {});
  // M(id, Name, Preis, Text, fx, sig): sig = Schlüssel-Mod, mit ihm bekommt sie sofort den vollen Look
  const M = (id, name, price, desc, fx, sig) => ({ id, name, price, desc, fx, sig: !!sig });
  const SPD = (k) => (e) => { e.maxSpeed *= k; e.cruise *= k; e.accel *= Math.min(1.8, k * 1.15); if (e.maxFwd) e.maxFwd *= k; };
  const HPX = (k) => (e) => { e.maxHp = Math.round(e.maxHp * k); };
  const HBAR = (n) => (e) => { e.missiles = Math.max(e.missiles, n); e.barrage = true; e.barN = 10; e.barHoming = true; };
  const ULT = {
    cessna: { name: 'Dogfighter', look: 3, mods: [
      M('armor', 'Steel plating', 70, 'Plate over the hull and the engine: more than twice the armour.', HPX(2.4)),
      M('mg', 'Explosive MG', 90, 'Every round bursts on contact.', (e) => { e.gun = { cd: 0.07, dmg: 34, ammo: 700, spread: 10, name: 'EXPLO MG', explo: 14 }; }),
      M('boost', 'Rocket booster', 90, 'Hold Z (or Y): a rocket burn that recharges in flight.', (e) => { e.boost = { mult: 2.6, dur: 4, charge: 9 }; }),
      M('trim', 'Dogfight trim', 50, 'Clipped tips, bigger control surfaces: she rolls and turns harder.', (e) => { e.rollRate *= 1.25; e.pitchRate *= 1.2; e.turn *= 1.15; }) ] },
    biplane: { name: 'Ground Attack', look: 2, mods: [
      M('tank', 'Tank cannon', 120, 'B: a tank gun slung under the fuselage.', (e) => { e.tank = { cd: 1.8, dmg: 450, ammo: 30, r: 50 }; }),
      M('tub', 'Armoured tub', 80, 'An iron tub around the pilot: three times the punishment.', HPX(3.2)),
      M('drums', 'Drum magazines', 40, 'Twice the rounds for the guns.', (e) => { if (e.gun) e.gun.ammo = Math.round(e.gun.ammo * 2); }) ] },
    prop: { name: 'Phantom Flier', look: 99, lock: () => (save.sq && save.sq.st >= 3) ? '' : 'Nobody will do this conversion for you. Not yet. Some say the old Raiders still fly at dusk, and that they know who is worthy.', mods: [
      M('wing', 'The squadron', 240, 'Z: three of the lost Raiders come out of the veil and fly with you for a while. They fight what you fight.', (e) => { e.escort = { cd: 100, n: 3, dur: 80, ghost: true }; }),
      M('ghostgun', 'Ghost gun', 120, 'Slow green balls that look for their own way and burst.', (e) => { e.gun = { cd: 0.18, dmg: 90, ammo: 260, spread: 4, name: 'GHOST BALLS', ghost: true, explo: 26 }; }),
      M('msl', 'Twenty homing missiles', 110, 'Twenty missiles under the wings that find the nearest target.', (e) => { e.missiles = 20; e.mslHoming = true; }),
      M('noclip', 'Ghost mode', 220, 'X: for twenty seconds she passes through the world. Be above the ground when it ends. Half of her is not here any more.', (e) => { e.ghostX = { dur: 20, cd: 45 }; }, 1) ] },
    huey: { name: 'I\'m Done With This BS', look: 99, mods: [
      M('cobra', 'Attack airframe', 260, 'The Huey is gone: a narrow attack helicopter, faster and tougher. No cabin any more.', (e) => { e.heliCam = true; e.gunners = 0; e.gunner = false; e.maxFwd *= 1.25; e.climb *= 1.2; e.maxHp = Math.round(e.maxHp * 1.6); e.slots = Math.min(e.slots, 3); }, 1),
      M('chin', 'Explosive chin gun', 100, 'A turret gun under the nose, aimed with the mouse.', (e) => { e.gun = { cd: 0.07, dmg: 26, ammo: 900, spread: 8, name: 'EXPLO CHIN GUN (mouse)', turret: true, explo: 14 }; }),
      M('lock', 'Lock-on missiles', 100, 'R: twenty missiles that lock on.', (e) => { e.homing = 20; }),
      M('cam', 'Camera missiles', 100, 'C: twenty missiles you steer through the camera.', (e) => { e.missiles = 20; e.heliCam = true; }) ] },
    courier: { name: 'Sky King', look: 4, mods: [
      M('clone', 'Clone strike', 240, 'Z: a copy of her flies on ahead at your speed, falling like a shell. It skips once or twice on flat ground.', (e) => { e.clone = { cd: 30 }; }, 1),
      M('cruise', 'Cruise missiles', 120, 'Four cruise missiles.', (e) => { e.cruiseMsl = Math.max(e.cruiseMsl || 0, 4); }),
      M('barrage', 'Barrage racks', 80, 'Rocket racks for a barrage.', (e) => { e.missiles = Math.max(e.missiles, 6); e.barrage = true; }),
      M('gbomb', 'Guided bombs', 80, 'C: bombs that follow the laser.', (e) => { e.bombs = Math.max(e.bombs, 12); e.laser = true; }),
      M('mg', 'Door MG', 50, 'A machine gun of her own.', (e) => { e.gun = { cd: 0.08, dmg: 16, ammo: 500, spread: 12, name: 'MG' }; }) ] },
    bomber: { name: 'New Age', look: 3, mods: [
      M('jets', 'Jet engines', 220, 'Jet engines where the propellers were, white and graphite paint, a pale blue cockpit.', (e) => { SPD(1.35)(e); e.rollRate *= 1.2; }, 1),
      M('rail', 'Railgun', 200, 'The tank gun becomes a railgun that fires as long as you hold it.', (e) => { e.gun = RAIL({ cd: 0.16, dmg: 700, ammo: 90, r: 45 }); }),
      M('gbomb', 'Guided bombs', 70, 'C: the bombs follow the laser.', (e) => { e.laser = true; }),
      M('boost', 'Booster', 90, 'Hold Z (or Y): boost.', (e) => { e.boost = { mult: 2.0, dur: 6, charge: 14 }; }) ] },
    jet: { name: 'Hellfire', look: 3, mods: [
      M('cannon', 'Hellfire cannon', 140, 'Explosive rounds as fast as you can hold the trigger.', (e) => { e.gun = { cd: 0.05, dmg: 42, ammo: 1000, spread: 9, name: 'HELLFIRE CANNON', explo: 22, fire: true }; }),
      M('tele', 'Shadow teleport', 260, 'M + click: every thirty seconds a shadow folds over her and she comes out anywhere on the map. She is painted in fire from then on.', (e) => { e.teleport = { cd: 30 }; }, 1),
      M('barrage', 'Homing barrage', 140, 'Ten homing rockets per barrage.', HBAR(4)),
      M('burner', 'Afterburner', 120, 'More speed, and Z (or Y) held: boost.', (e) => { SPD(1.3)(e); e.boost = { mult: 1.8, dur: 5, charge: 12 }; }) ] },
    tiger: { name: 'Laser', look: 4, mods: [
      M('laser', 'Laser cannon', 320, 'The cannon is a laser that cuts through everything.', (e) => { e.gun = { cd: 0, dmg: 2600, ammo: 99999, spread: 0, name: 'LASER (mouse)', turret: true, beam: true }; }, 1),
      M('zoom', 'Zoom optics', 40, 'C, then Z (or Y): zoom ×2, ×4.', (e) => { e.zoom = true; }),
      M('def', 'Defence laser', 220, 'A passive laser that kills what comes close, the Shrieker included.', (e) => { e.autoDef = true; }),
      M('strike', 'Bomb call', 140, 'C, then B: bombs come down on the point you mark.', (e) => { e.strike = { cd: 16 }; }),
      M('speed', 'Turbine kit', 90, 'Faster forward and faster climb.', (e) => { e.maxFwd *= 1.4; e.climb *= 1.35; e.maxSpeed *= 1.4; }) ] },
    blackhawk: { name: 'Starfire', look: 3, mods: [
      M('rail', 'Chin railgun', 200, 'A railgun on the chin, aimed with the mouse.', (e) => { e.gun = RAIL({ cd: 0.2, dmg: 650, ammo: 90, name: 'RAILGUN (mouse)', turret: true }); }),
      M('barrage', 'Homing barrage', 140, 'Ten homing rockets per barrage.', HBAR(6)),
      M('star', 'Star mode', 320, 'X: replaces the cloak. Galaxy paint, a comet tail, far more speed, and the fog loses you.', (e) => { e.cloak = false; e.star = { mult: 2.6 }; }, 1),
      M('meteor', 'Meteor shower', 300, 'M + click: thirty meteors on any point of the map, as long as it is not near you.', (e) => { e.meteor = { cd: 60 }; }) ] },
    stealth: { name: 'Next Gen', look: 99, mods: [
      M('raptor', 'Next-gen airframe', 380, 'A new airframe: a fighter of the next generation, far more agile.', (e) => { e.pitchRate *= 1.5; e.rollRate *= 1.5; e.turn *= 1.35; e.yawRate *= 1.4; e.maxSpeed *= 1.12; }, 1),
      M('speer', 'SPEER, tamed', 260, 'C + Space: the SPEER laser, and the sky leaves you alone this time.', (e) => { e.speerX = { T: 5, R: 2600, cd: 90, col: 0xff5030, name: 'SPEER' }; }),
      M('homing', 'Homing missiles', 100, 'Twelve lock-on missiles.', (e) => { e.homing = Math.max(e.homing, 12); }),
      M('cruise', 'Cruise missiles', 120, 'Four cruise missiles.', (e) => { e.cruiseMsl = Math.max(e.cruiseMsl || 0, 4); }),
      M('scan', 'Scan view', 90, 'J: the land as points through any fog, targets marked red.', (e) => { e.scan = true; }) ] },
    airship: { name: 'KRAKEN', look: 4, mods: [
      M('escort', 'Hangar deck', 360, 'Z: a deck under the hull launches three escort fighters.', (e) => { e.escort = { cd: 90, n: 3, dur: 90 }; }, 1),
      M('guns', 'Six more gun stations', 160, 'Eight gunners in all.', (e) => { e.gunners = 8; }),
      M('plates', 'Iron plates', 120, 'Half again as much armour.', HPX(1.5)),
      M('cruise', 'Cruise missiles', 140, 'Eight cruise missiles and eight lock-on missiles.', (e) => { e.cruiseMsl = 8; e.homing = Math.max(e.homing, 8); }),
      M('gbomb', 'Guided bombs', 90, 'C: forty bombs that follow the laser.', (e) => { e.bombs = Math.max(e.bombs, 40); e.laser = true; }),
      M('rocket', 'Rocket engines', 180, 'Hold K: rockets at the tail.', (e) => { e.boost = { mult: 3.2, dur: 8, charge: 18, key: 'KeyK' }; }) ] },
    gunship: { name: 'Terror', look: 4, mods: [
      M('rod', '105 mm: rod from orbit', 360, 'In the guns view, B marks a point and a rod comes down from orbit.', (e) => { e.gsRod = true; }, 1),
      M('rail', '40 mm: railgun', 260, 'R: a railgun with no cooldown.', (e) => { e.gsRail = true; }),
      M('he', '25 mm: high explosive', 120, 'The small gun fires high explosive.', (e) => { e.gsHe = true; }),
      M('auto', 'Fire computer', 220, 'In the guns view she circles on her own; outside it the guns fire by themselves at anything in range.', (e) => { e.gsAuto = true; }),
      M('cruise', 'Cruise missiles', 140, 'Eight cruise missiles.', (e) => { e.cruiseMsl = 8; }),
      M('flares', 'Angel flares', 120, 'F: the flares open like wings and fool everything. Twenty-four more of them.', (e) => { e.angelFlr = true; e.flares += 24; }),
      M('plates', 'Armour', 80, 'Thirty per cent more armour.', HPX(1.3)) ] },
    sr71: { name: 'Phantom', look: 5, mods: [
      M('engines', 'Phantom engines', 220, 'Faster than anything that hunts in the fog: they cannot keep up.', (e) => { e.maxSpeed *= 1.6; e.cruise *= 1.5; e.accel *= 1.6; e.escape = true; }),
      M('plasma', 'Plasma gun', 160, 'Bursting plasma bolts.', (e) => { e.gun = { cd: 0.09, dmg: 90, ammo: 400, spread: 6, name: 'PLASMA', plasma: true, explo: 30 }; }),
      M('rail', 'Railgun', 200, 'B: a railgun.', (e) => { e.gun2 = RAIL({ name: 'RAILGUN (B)' }); }),
      M('orbital', 'Orbital laser', 300, 'C + Space: a beam from orbit.', (e) => { e.bombs = 0; e.speerX = { T: 3, R: 900, cd: 45, col: 0xb06aff, name: 'ORBITAL LASER' }; e.ucam = true; }),
      M('noclip', 'Noclip', 300, 'Z (or Y): twenty seconds through solid ground.', (e) => { e.ghostZ = { dur: 20, cd: 40 }; }),
      M('shadow', 'Shadow', 300, 'X: the cloak becomes a real shadow.', (e) => { e.shadow = true; }, 1),
      M('scan', 'Scan view', 90, 'J: the land as points through any fog.', (e) => { e.scan = true; }),
      M('barrage', 'Homing barrage', 140, 'Ten homing rockets per barrage.', HBAR(6)),
      M('cruise', 'Cruise missiles', 140, 'Six cruise missiles.', (e) => { e.cruiseMsl = 6; }) ] },
    galaxy: { name: 'Mobile Operation Center', look: 3, mods: [
      M('vls', 'Launch cells', 380, 'Z (or Y): forty cells on her back fire cruise missiles straight up, and they find their own way.', (e) => { e.vls = { n: 6, cd: 8 }; e.cruiseMsl = Math.max(e.cruiseMsl || 0, 40); }, 1),
      M('cannon', 'Front cannon', 200, 'A big cannon in the nose.', (e) => { e.gun = { cd: 1.6, dmg: 500, ammo: 40, spread: 0, name: 'FRONT CANNON', shell: true, rad: 60 }; }),
      M('gbomb', 'Guided bombs', 90, 'C: bombs that follow the laser.', (e) => { e.laser = true; e.bombs = Math.max(e.bombs, 8); }),
      M('plates', 'Armour', 140, 'Twice the armour.', HPX(2)) ] },
    b2: { name: 'Seraphim\'s Judgement', look: 4, mods: [
      M('angel', 'Angel mode', 450, 'X: replaces the cloak. Wings of light, and almost nothing in the fog can touch her. White, with a blue windscreen.', (e) => { e.angel = { mult: 3 }; e.cloak = false; }, 1),
      M('rail', 'Railgun', 220, 'B: a railgun.', (e) => { e.gun2 = RAIL({ name: 'RAILGUN (B)' }); }),
      M('barrage', 'Twenty barrages', 240, 'Twenty barrages of ten homing rockets.', HBAR(20)),
      M('cruise', 'Cruise missiles', 140, 'Eight cruise missiles.', (e) => { e.cruiseMsl = 8; }),
      M('rod', 'Rod of God', 320, 'C + Space: a rod from orbit where the bombs were.', (e) => { e.bombs = 0; e.speerX = { T: 2.5, R: 500, cd: 20, col: 0xfff2d8, name: 'ROD OF GOD' }; }),
      M('cleanse', 'Cleanse', 700, 'U: the screen turns white, and everything hostile within ten kilometres is gone. Once every two minutes.', (e) => { e.cleanse = { cd: 120, R: 10000 }; }, 1) ] }
  };
  ULT.jet.mods.find((q) => q.id === 'tele').lock = () => save.wdKill ? '' : 'The shadow does not come for just anyone. It wants a pilot who has made a wendigo stop walking. From the air, they say, and with something that explodes.';
  // Besitz je Mod: save.ult[k] = { m: { id: 1 }, off: { id: 1 } } (alte Komplettpakete werden zu allen Mods)
  function ultRec(k) { save.ult = save.ult || {}; const o = save.ult[k] || (save.ult[k] = {}); if (o.own && !o.m) { o.m = {}; for (const q of ULT[k].mods) o.m[q.id] = 1; o.off2 = {}; if (o.off) for (const q of ULT[k].mods) o.off2[q.id] = 1; delete o.own; delete o.off; } o.m = o.m || {}; o.off2 = o.off2 || {}; return o; }
  const modHas = (k, id) => !!(ULT[k] && save.ult && save.ult[k] && ultRec(k).m[id]);
  const modOn = (k, id) => modHas(k, id) && !ultRec(k).off2[id];
  const ultMods = (k) => ULT[k] && save.ult && save.ult[k] ? ULT[k].mods.filter((q) => modOn(k, q.id)) : [];
  const ultOwn = (k) => ULT[k] ? ULT[k].mods.some((q) => modHas(k, q.id)) : false;
  const ultOn = (k) => ultMods(k).length > 0;
  // der volle Look: ein Schlüssel-Mod oder genug Mods zusammen
  const ultLookOn = (k) => { const a = ultMods(k); return a.some((q) => q.sig) || a.length >= ULT[k].look; };
  function mkPlane(k) { const m = BUILD[k](); return ULT[k] && ultLookOn(k) ? Models.ultLook(k, m) : m; }
  const hasInner = (k) => Interiors.has(k) && !(k === 'huey' && modOn('huey', 'cobra'));

  function eff(key) {
    if (effCache[key]) return effCache[key];
    const b = PLANES[key], e = Object.assign({}, b), en = lvl(key, 'engine'), sc = PW * (1 + 0.06 * en);
    e.maxSpeed = b.maxSpeed * sc; e.cruise = b.cruise * sc; e.stall = b.stall * PW; e.takeoff = b.takeoff * PW; e.accel = b.accel * (0.85 + 0.05 * en);
    if (b.heli) { e.maxFwd = b.maxFwd * sc; e.climb = b.climb * (0.9 + 0.03 * en); }
    e.maxHp = Math.round(b.hp * [1, 1.25, 1.5, 1.8][lvl(key, 'armor')]);
    e.slots = b.slots + [0, 1, 2, 4][lvl(key, 'cargo')];
    const gl = lvl(key, 'gun');
    if (b.gunBase) { e.gun = Object.assign({}, b.gunBase, { ammo: Math.round(b.gunBase.ammo * GUN_AM[gl]), dmg: b.gunBase.dmg * GUN_DM[gl] }); }
    else if (b.gunPod && gl > 0) e.gun = { cd: 0.1, dmg: 9 * POD_DM[gl], ammo: Math.round(120 * POD_AM[gl]), spread: 16, name: 'MG' };
    else e.gun = null;
    e.missiles = b.msl ? b.msl[lvl(key, 'missiles')] : 0;
    e.bombs = b.bmb ? b.bmb[lvl(key, 'bombs')] : 0;
    const gnl = lvl(key, 'gunner');
    e.gunners = b.gunners || (b.gunnerUpg && gnl ? (b.gunnerSeats ? b.gunnerSeats[gnl - 1] : 1) : 0);
    e.gunner = e.gunners > 0;
    e.homing = b.homing ? b.homing[lvl(key, 'homing')] : 0;
    e.camgun = !!b.camGunUpg && lvl(key, 'camgun') > 0;
    e.speer = !!b.speerUpg && lvl(key, 'speer') > 0;
    e.flares = FLARES[key] || 4;
    const tu = (save.tune && save.tune[key]) || {};
    if (tu.race) { e.maxSpeed *= 1.05; e.cruise *= 1.05; if (e.maxFwd) e.maxFwd *= 1.05; e.accel *= 1.06; }
    if (tu.flr) e.flares += 4;
    { const am = ultMods(key); for (const q of am) q.fx(e); e.ult = am.length ? ULT[key].name : ''; e.ultN = am.length; e.ultAll = ULT[key] ? ULT[key].mods.length : 0; }
    return (effCache[key] = e);
  }
  function invOf(key) { return save.inv[key] || (save.inv[key] = {}); }
  function usedSlots(key) { let n = 0; const inv = invOf(key); for (const id in inv) if (ITEMS[id]) n += Math.ceil(inv[id] / ITEMS[id].stack); return n; }
  const CARGO_NEED = { passenger: 1, small: 1, large: 4, shoot: 0, bomb: 0 };
  function freeSlots(key) { return eff(key).slots - usedSlots(key) - (mission ? CARGO_NEED[mission.cat] : 0); }
  function invCount(id) { return invOf(P.key)[id] || 0; }
  function invTake(id) { const inv = invOf(P.key); if (!inv[id]) return false; inv[id]--; if (!inv[id]) delete inv[id]; persist(); return true; }
  function spec() { const e = eff(P.key); if (P.wyDr && e.vtol && !P.vtol) return e._dr || (e._dr = Object.assign({}, e, { maxSpeed: e.maxSpeed * 1.15, accel: e.accel * 1.35, rollRate: e.rollRate * 1.45, turn: e.turn * 1.7 })); if (!(P.vtol && e.vtol)) return e; return e._vt || (e._vt = Object.assign({}, e, { heli: true, heliCam: false })); }
  // Wyvern: K schaltet VTOL; Flügel schwenken mit der Geschwindigkeit, beim harten Ziehen ganz nach vorn
  function wyvToggle() {
    if (!eff(P.key).vtol || mode !== 'flying' || foot.on || walk.on) return;
    const sp = eff(P.key);
    if (!P.vtol) {
      if (P.key === 'wyvern' && (P.wyDr || (!P.onGround && P.speed > sp.cruise * 0.75))) { wyvDragon(!P.wyDr); return; }
      const f = forward(new THREE.Vector3()); P.vel.set(f.x * P.speed, 0, f.z * P.speed); P.vtol = true; P.pitch = 0; P.roll = 0;
      say(P.key === 'wyvern' ? 'VTOL. Wings forward, lift nozzles down.' : 'Rotors up. She hovers.', P.key === 'wyvern' ? 'WYVERN' : '', 2.5);
    } else {
      P.vtol = false; P.speed = Math.max(Math.hypot(P.vel.x, P.vel.z), P.onGround ? 0 : sp.stall * 1.35); P.throttle = Math.max(P.throttle, P.onGround ? P.throttle : 0.75); P.vel.set(0, 0, 0);
      P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ'));
      say(P.key === 'wyvern' ? 'Main engines. Wings back.' : 'Rotors forward. She flies like an aircraft now.', P.key === 'wyvern' ? 'WYVERN' : '', 2.5);
    }
    Snd.click();
  }
  // Kurvenkampf: Flügel ganz nach vorn, mehr Schub, halsbrecherische Kurven; wer es übertreibt, verbiegt die Zelle
  function wyvDragon(on) {
    if (on && (P.onGround || P.vtol)) return;
    P.wyDr = on; P.wyStress = 0; P.wyOv = 0; P.wyQ0 = null; Snd.click();
    say(on ? 'DOGFIGHT. Wings full forward, everything to the engines. Do not overdo it.' : 'Dogfight off. Wings follow the speed again.', 'WYVERN', 2.5);
  }
  function partsTick(dt) {   // Kipprotoren, Schwenkflügel, absenkbare Nase der neuen Maschinen
    if (!model) return; const sp = eff(P.key), fl = mode === 'flying';
    if (model.tilt) { const T2 = model.tilt; T2.k += ((P.vtol || P.onGround || !fl ? 1 : 0) - T2.k) * Math.min(1, 1.6 * dt); for (const t of T2.g) t.rotation.x = T2.k * Math.PI / 2; }
    if (model.swing) { const W = model.swing, v = Math.max(0, Math.min(1, (P.speed - sp.stall * 1.25) / (sp.maxSpeed * 0.75 - sp.stall * 1.25))), want = P.onGround || !fl ? 0.32 : 0.32 + 0.65 * v;
      W.k += (want - W.k) * Math.min(1, 0.7 * dt); for (const w of W.wings) w.rotation.y = -w.userData.sx * W.k; }
    if (model.droop) { const want = P.onGround || P.speed < sp.stall * 1.6 ? -0.2 : 0; model.droop.rotation.x += (want - model.droop.rotation.x) * Math.min(1, 1.2 * dt); }
  }
  function wyvTick(dt) {
    const W = model && model.wyv; P.wyAg = 1; if (!W) { P.wyDr = false; return; }
    if (P.wyDr && (P.onGround || P.vtol || mode !== 'flying')) P.wyDr = false;
    const sp = eff(P.key), k = KEYS, pull = !P.vtol && !P.onGround && (k.KeyW || k.KeyS || k.ArrowUp || k.ArrowDown) && Math.abs(P.roll) > 0.5 && P.speed < sp.maxSpeed * 0.8;
    let want = P.vtol ? 1.1 : P.wyDr ? 0.95 : P.onGround ? -0.3 : pull ? 0.38 : -0.25 - 0.75 * Math.max(0, Math.min(1, (P.speed - sp.stall * 1.3) / (sp.maxSpeed * 0.8 - sp.stall * 1.3)));
    if (mode !== 'flying') want = -0.3;
    W.sweep += (want - W.sweep) * Math.min(1, 1.6 * dt);
    for (const w of W.wings) w.rotation.y = w.userData.sx * W.sweep;
    W.tilt += ((P.vtol ? 1 : 0) - W.tilt) * Math.min(1, 2.5 * dt);
    for (const n of W.noz) { n.rotation.x = W.tilt * Math.PI / 2; n.userData.glow.visible = W.tilt > 0.6 && !P.onGround && mode === 'flying'; n.userData.glow.scale.z = 0.6 + P.throttle * 0.8; }
    for (const q of W.canGlow) q.visible = W.tilt > 0.6 && !P.onGround && mode === 'flying';
    if (W.sweep > 0.15 && !P.vtol) P.wyAg = 1 + 0.35 * Math.min(1, W.sweep / 0.38);   // Flügel vorn: wendiger
    if (P.wyDr) {
      P.wyAg = 1.9; P.throttle = Math.max(P.throttle, 0.6);
      // Last: Drehrate mal Tempo. Kurz hart ziehen geht, lange am Anschlag nicht
      const f1 = forward(new THREE.Vector3()), q0 = P.wyQ0 || (P.wyQ0 = f1.clone()), rate = Math.min(3, q0.angleTo(f1) / Math.max(dt, 1e-3)), g = 1 + rate * P.speed / 9.81 / 3; q0.copy(f1);
      P.wyOv = g > 7 ? (P.wyOv || 0) + dt : Math.max(0, (P.wyOv || 0) - dt * 2);   // die ersten 2 s am Anschlag sind frei
      P.wyStress = Math.min(3, Math.max(0, (P.wyStress || 0) + (g > 7 && P.wyOv > 2 ? (g - 7) * 0.3 : g > 7 ? 0 : -0.6) * dt)); P.wyG = g;
      if (P.wyStress > 1 && !P.wyWarn) { P.wyWarn = 1; say('The airframe groans. The wing roots are not built for this.', 'WYVERN', 2.5); }
      if (P.wyStress < 0.5) P.wyWarn = 0;
      if (P.wyStress > 1.6 && grace <= 0 && U.mode !== 'angel') { P.hp -= P.maxHp * 0.03 * Math.min(2, P.wyStress - 1.1) * dt; if (P.hp <= 0) { P.hp = 0; crash('terrain'); } }   // still: kein Ton, kein roter Schirm
    } else { P.wyStress = 0; P.wyQ0 = null; }
  }
  function setPlane(key) {
    if (model) scene.remove(model.group);
    P.cloak = false; cm.tgt = null; cm.locked = false; barrage.n = 0; hl.tgt = null; hl.locked = false; Snd.lockTone(false);
    P.key = key; save.plane = key; persist(); auto.manual = false; auto.alt = -1; P.vtol = false; P.wyDr = false;
    model = mkPlane(key); ultReset();
    scene.add(model.group);
    setupGear();
    refill();
    P.maxHp = eff(key).maxHp; P.hp = Math.min(save.hp[key] === undefined ? P.maxHp : save.hp[key], P.maxHp);
    $('planeName').textContent = spec().name;
    walk.on = false; fp = false; paintPlane(model.group, key);
    if (hasInner(key)) { const m = model; setTimeout(() => { if (model === m) ensureInner(); }, 300); }
  }
  function refill() {
    P.ammo.cannon = spec().gun ? spec().gun.ammo : 0;
    P.ammo.missiles = spec().missiles || 0;
    P.ammo.bombs = spec().bombs || 0;
    P.ammo.gs = spec().gunship ? GS.map((w, i) => GSU(i).ammo) : [0, 0, 0];
    P.ammo.tank = spec().tank ? spec().tank.ammo : 0; P.ammo.gun2 = spec().gun2 ? spec().gun2.ammo : 0;
    P.ammo.homing = spec().homing || 0;
    P.ammo.cm = spec().cruiseMsl || 0;
    P.ammo.ac = spec().camgun ? AC.ammo : 0;
    P.ammo.speer = spec().speer || (spec().speerX && !(U.speerCd > 0)) ? 1 : 0;
    P.flares = spec().flares || 0;
  }
  function runwayStart(ap) {
    if (ap.sea && ap.shape === 'circle') return { x: ap.x, z: ap.z, yaw: 0 };
    const off = ap.sea ? ap.len / 2 - 120 : (ap.len || 1000) / 2 - 80;
    const dx = Math.cos(ap.ang), dz = -Math.sin(ap.ang);
    return { x: ap.x - dx * off, z: ap.z - dz * off, yaw: Math.atan2(-Math.cos(ap.ang), Math.sin(ap.ang)) };
  }
  function placeAtAirport(ap) {
    const s = runwayStart(ap);
    P.pos.set(s.x, ap.h + model.gearY, s.z); P.yaw = s.yaw; P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.onGround = true; P.airTime = 0; P.vel.set(0, 0, 0);
    applyPlane(); camQuat.copy(P.quat);
    gear.up = false; gear.t = 0; poseGear();
  }
  /* Einziehfahrwerk: kurz nach dem Start einfahren, im Sinkflug nahe am Boden wieder ausfahren */
  const gear = { parts: [], up: false, t: 0, lift: 0 };
  let engK = 1, engQ = false;   // Motor läuft (1) oder ist abgestellt (0), Propeller laufen aus
  function setupGear() {
    gear.parts = model.group.children.filter((c) => c.userData.gear).map((m) => ({ m, p: m.position.clone(), s: m.scale.clone() }));
    gear.lift = model.gearY * 0.6; gear.up = false; gear.t = 0; poseGear();
  }
  function poseGear() {
    const k = gear.t * gear.t * (3 - 2 * gear.t);
    for (const g of gear.parts) {
      g.m.position.y = g.p.y + gear.lift * k;
      g.m.scale.set(g.s.x * (1 - 0.45 * k), g.s.y * (1 - 0.8 * k), g.s.z * (1 - 0.45 * k));
      g.m.visible = k < 0.97;
    }
  }
  function updateGear(dt) {
    if (!gear.parts.length || mode !== 'flying') return;
    const clear = P.onGround ? 0 : P.pos.y - model.gearY - padInfo().h;
    if (!gear.up && !P.onGround && P.airTime > 2 && clear > 45) { gear.up = true; Snd.gear(); }
    else if (gear.up && (P.onGround || clear < 15 || (clear < 40 && P.vel.y < -0.5))) { gear.up = false; Snd.gear(); }
    const tt = gear.up ? 1 : 0;
    if (gear.t !== tt) { gear.t = tt > gear.t ? Math.min(1, gear.t + dt / 2.5) : Math.max(0, gear.t - dt / 2.5); poseGear(); }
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
  // Zwei Kanäle: Story und Dialog unten in der Mitte (groß, lange); System, Test und kurze Hinweise klein am rechten Rand
  const SYS_WHO = new Set(['SYSTEM', 'TEST', 'DEV', 'AUTOPILOT', 'CAMERA', 'HOLD', 'UPLINK', 'TUNING', 'LOGBOOK', 'CONTRACT', 'HANGAR DECK']);
  function toast(text, who, dur) {
    let box = $('toast'); if (!box) { box = document.createElement('div'); box.id = 'toast'; document.body.appendChild(box); }
    const d = document.createElement('div'); d.className = 'tst' + (who === 'TEST' || who === 'DEV' ? ' dev' : ''); d.innerHTML = (who ? '<small>' + who + '</small>' : '') + text; box.appendChild(d);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 600); }, Math.max(2500, (dur || 3) * 1000));
  }
  function say(text, who, dur, cb) {
    who = who || ''; const plain = String(text).replace(/<[^>]+>/g, '');
    if (SYS_WHO.has(who) || /^\s*[✓✎]/.test(plain) || /^(Keepsake|Unlocked|CONTRACT COMPLETE)|\bunlocked\b|\+\d+ coins/i.test(plain)) { toast(text, who, dur); if (cb) cb(); return; }
    // Lesezeit: mindestens fünf Sekunden, dazu etwa eine Sekunde pro fünfzehn Zeichen
    msgQ.push({ text, who, cb, dur: Math.min(16, Math.max(dur || 5.5, 5 + plain.length / 15)) });
    Snd.radio();
  }
  function updateMsg(dt) {
    const el = $('msg'), tb = $('toast');
    if (tb) { const tu = $('tutBox'), y = tu && tu.style.display !== 'none' ? tu.getBoundingClientRect().bottom + 8 : 16; tb.style.top = Math.round(y) + 'px'; }
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) el.innerHTML = ''; }
    if (msgT <= 0 && msgQ.length) {
      const m = msgQ.shift(); msgT = m.dur; if (m.cb) setTimeout(m.cb, 1500);
      el.innerHTML = '<div class="mb">' + (m.who ? '<span class="who">' + m.who + '</span>' : '') + m.text + '</div>';
      const sp = voiceSay(m.text, m.who); if (sp) msgT = Math.max(msgT, sp + 0.6);
    }
  }
  // Gesprochener Funk: echte Stimmen des Browsers, jede Person behält ihre Stimme; Erzähler und Systemzeilen bleiben stumm
  const MUTE_WHO = new Set(['', 'SYSTEM', 'HOME', 'HANGAR', 'TUNING', 'TEST', 'LOGBOOK', 'HANGAR DECK', 'AUTOPILOT', 'TERROR', 'THE COLLECTION', 'MORNING', 'HOLD', 'DEV', 'CONTRACT', 'CAMERA', 'UPLINK']);
  const VOX = { on: true, list: [], map: {} };
  function voxList() { if (!window.speechSynthesis) return []; if (!VOX.list.length) { const all = speechSynthesis.getVoices(); VOX.list = all.filter((v) => /^en/i.test(v.lang)); if (!VOX.list.length) VOX.list = all; } return VOX.list; }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { VOX.list = []; VOX.map = {}; };
  const VOX_FIX = { RADIO: [0.86, 0.94], TOWER: [0.92, 1.0], INTERCOM: [1.0, 1.0], PASSENGER: [1.15, 1.02], YOU: [0.95, 0.98] };
  function voxFor(who) {
    if (VOX.map[who]) return VOX.map[who];
    let h = 0; for (const c of who) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const L = voxList(), f = VOX_FIX[who] || [0.82 + (h % 7) * 0.07, 0.92 + ((h >> 3) % 5) * 0.035];
    return (VOX.map[who] = { v: L.length ? L[h % L.length] : null, pitch: f[0], rate: f[1] });
  }
  function voiceSay(text, who) {
    if (!VOX.on || !window.speechSynthesis || MUTE_WHO.has(who || '')) return 0;
    const t = String(text).replace(/<[^>]+>/g, ' ').replace(/\(\+\d+\)|●\s*\d+|\+\d+ coins/gi, '').replace(/[…]+/g, ', ').replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim(); if (t.length < 2) return 0;
    try { const u = new SpeechSynthesisUtterance(t), V = voxFor(who); if (V.v) u.voice = V.v; u.lang = (V.v && V.v.lang) || 'en-GB'; u.pitch = V.pitch; u.rate = V.rate; u.volume = 0.9;
      speechSynthesis.cancel(); speechSynthesis.speak(u); const est = t.split(' ').length / (2.6 * V.rate) + 0.4; Snd.radioHiss && Snd.radioHiss(est); return est; } catch (e) { return 0; }
  }
  let hintText = '';
  const bags = {};
  function bagPick(key, arr) {
    let b = bags[key];
    if (!b || !b.length) {
      b = bags[key] = arr.map((_, i) => i).sort(() => Math.random() - 0.5);
      const last = bags[key + '_l'];
      if (b.length > 1 && b[b.length - 1] === last) { const t = b[0]; b[0] = b[b.length - 1]; b[b.length - 1] = t; }
    }
    const i = b.pop(); bags[key + '_l'] = i; return arr[i];
  }
  const LINES = {
    radio: [
      '…tower to all stations: the light came again at noon today. Eleven minutes. Nobody knows why. Log it anyway…',
      '…Lastwell refinery to all: flare is burning, tanks are full, fuel for whoever needs it. Come home safe…',
      '…Birchholm calling: we have soup and a spare bed for any crew that needs it…',
      '…long-range radar still dead. Navigate by the beacons. Repeat: by the beacons…',
      '…count the runway lights. If one is missing, it is not an airfield. Do not land…',
      '…anyone near the coast: a ship with green lanterns has been seen again. Do not follow it…',
      '…the dam reports full reservoir and both turbines turning. Lights stay on in the valley tonight…',
      '…whoever flew over Coldbrook yesterday: thank you for the crates. The children have named a goat after you…',
      '…gun flashes on the old front line again. No one is firing them. Keep clear…',
      '…they call it the Angel. Nobody who says that is joking…',
      '…did anyone else see the figures on the ground? They turn around…',
      '…snow showers along Route 9. Not that anyone drives it any more…',
      '…radio discipline, please. It listens. It learns the call signs…',
      '…it took him out of the sky gently. Like lifting a bird off a wire…',
      '…platform to shore: pumps are turning, flare is up, all is well. All is well…',
      '…the night shift at Stillhaven has the kettle on. That is all. Just wanted to say it…'
    ],
    echo: [
      'Raider to tower… Raider to tower… landing now. Landing now. Already landed.',
      'Tower: that aircraft was signed off yesterday. Who is flying it?',
      '…position Frostfield… no… a position that cannot be read…',
      'This is your call sign. This is your call sign. This is your call sign.',
      '…your aircraft is visible from behind. Do not turn around…',
      '…too early. Everyone is too early…'
    ],
    dock: [
      'Tower: welcome back. The kettle is on.',
      'Tower: we kept the lights on for you. We always do.',
      'Tower: the mechanic wants to know if you heard the knocking too. Do not answer him, he will not sleep.',
      'Tower: someone outside counted the aircraft. There were two. Then there was one. Probably the snow.',
      'Tower: good to have someone here. Truly. Stay a while.',
      'Tower: the light came at noon again. Nineteen minutes this time. The children ran outside.',
      'Tower: fuel came in from Lastwell this morning. We are good for another week.',
      'Tower: nobody stands at the window for long here. Something looks in. Come in, sit by the stove.'
    ],
    glitch: ['TURN BACK', 'DO NOT LAND', 'IT IS AHEAD', 'TOO LONG HERE', 'YOU WERE HERE BEFORE', 'DO NOT LOOK', 'ALTITUDE: UNKNOWN', 'SMILE'],
  };
  const TALK = {
    passenger: [
      [
        'My grandmother remembers the sun. She says it was not so bright as people pretend.',
        'Is it true the radars stopped working the same week the sun went out? Nobody ever explains that part.',
        'I brought bread for whoever lands us. It is still warm, I think. Feel.',
        'Quiet up here. Is it always this quiet?',
        'Those lights down there, that is Hollin, I think. My cousin keeps bees in a greenhouse there. Bees, can you imagine.',
        'When the light comes in the day, my little brother says it is the sun peeking. It is not the sun. But I let him say it.'
      ],
      [
        'Did you see that? Down on the ice. Lights in a row, like a runway. There is no runway there.',
        'My father flew this route before. He used to say: never trust an airfield that is too happy to see you.',
        'Do not fly lower, please. Someone is standing down there in the snow, looking up. Nobody lives down there.',
        'The radio crackled just now. It sounded like an old march. Do you hear it too?',
        'They say the old wars are coming back. Not people. The wars themselves.',
        'I counted the beacons on the hills. One more than last time. Somebody new is still alive out there.'
      ],
      [
        'Thank you for taking me. I was out there alone for so long.',
        'There, the lights of the town. You can see the church window from here.',
        'I will write to my mother tonight. She will not believe I flew.',
        'Whatever is out there, it has not won yet. People are still lighting fires.',
        'When we land, I owe you a cup of something hot. I will not forget.'
      ]
    ],
    small: [
      [
        'The parcel knocks. Twice. Then silence.',
        'Something in the parcel is warmer than the rest of the cabin.',
        'The label carries the pilot\'s name. In the pilot\'s own handwriting.',
        'The parcel smells of wet leaves and copper.'
      ],
      [
        'The parcel is lighter than before. That should not be possible.',
        'The tape bulges outward. From the inside.',
        'Something ticks in the parcel. Not a clock. A count.',
        'The parcel was placed on the seat. Now it lies on the floor, facing the cockpit.',
        'A humming comes from the parcel. The same tune the pilot cannot stop hearing.'
      ],
      [
        'The parcel is still. Very still. Like an animal that waits.',
        'The parcel is open. It was never empty.',
        'Something small scratches at the window. From the inside.',
        'The parcel has gone cold. It is no longer waiting.'
      ]
    ],
    large: [
      [
        'The crates are cold. Too cold to be only metal.',
        'The cargo strap has loosened by itself.',
        'Something scrapes in the hold, very softly, like fingernails on wood.',
        'The weight is wrong. There is more on board than was loaded.',
        'The manifest has no sender. Only a number that changes every minute.'
      ],
      [
        'The large crate has moved. Not slid. Moved.',
        'Something in the hold breathes in time with the pilot\'s heart.',
        'Crate three is closer to the cockpit door than it was.',
        'The aircraft grows heavier, though nothing is added.',
        'A knock from inside. Three times. Then it waits for an answer.',
        'The crates whisper the pilot\'s name. In the pilot\'s voice.',
        'Something slides across the floor. From the back to the front. Very slowly.'
      ],
      [
        'The hold has gone quiet. That is worse.',
        'The crate lids are open. Nobody saw how.',
        'Behind the cockpit, something is chewing. Slowly. Contentedly.',
        'The crates are empty. The weight remains.',
        'Just bring it down. It only needs to come down.'
      ]
    ],
    shoot: [
      ['Target area ahead. Red lights in the fog. Hold on to them.', 'The positions are not manned. They never were.', 'The target has already drawn this aircraft. From above.'],
      ['The position had windows. Someone stood behind them.', 'Every position that falls is rebuilt somewhere else. Someone has counted.', 'The red lights blink in time with the pilot\'s breathing.'],
      ['It does not matter what is destroyed. It watches all the same.', 'The fire is warm. That is the only reason anyone is still here.', 'On the way back, they will be there again. Pleased.']
    ],
    bomb: [
      ['Target area ahead. Red lights in the fog. Hold on to them.', 'The positions are not manned. They never were.', 'The bombs weigh more than when they were loaded. Nobody asks why.'],
      ['The bombs fall more quietly than they should, as if something catches them.', 'Every position that falls is rebuilt somewhere else. Someone has counted.', 'Something in the bomb bay is looking down. Alongside the pilot.'],
      ['It does not matter what is destroyed. It watches all the same.', 'The fire is warm. That is the only reason anyone is still here.', 'The bay is empty. The clicking still comes from there.']
    ]
  };
  let ambTimer = 40, talkT = 8;
  function missionTalk() {
    if (!mission) return;
    const d = Math.hypot(mission.dest.x - P.pos.x, mission.dest.z - P.pos.z);
    const frac = Math.max(0, Math.min(1, 1 - d / Math.max(1, mission.dist)));
    const stage = frac < 0.33 ? 0 : frac < 0.7 ? 1 : 2;
    const c = mission.cat === 'passenger' && mission.pick && !mission.pick.done ? 'small' : mission.cat; if (c === 'small' || c === 'large') return; const arr = TALK[c][stage];
    const who = c === 'passenger' ? 'PASSENGER' : (c === 'small' || c === 'large') ? 'HOLD' : 'RADIO';
    say(bagPick(c + stage, arr), who, 6.5);
    if ((c === 'small' || c === 'large') && Math.random() < 0.25) setTimeout(() => Snd.knock(), 900 + Math.random() * 1500);
  }

  /* ================= Eingabe ================= */
  addEventListener('keydown', (e) => { if (navTyping(e)) return;
    if (e.repeat && !['Space'].includes(e.code)) { if (e.code !== 'ArrowUp') { /* keep */ } }
    keys[e.code] = true;
    if (e.ctrlKey && started && mode === 'flying' && ['Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'BracketRight', 'Slash'].includes(e.code)) e.preventDefault();
    const inField = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT');
    if (inField) { keys[e.code] = false; if (e.code === 'Escape' || e.code === 'Enter') e.target.blur(); return; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat && !(ui.open && ui.o && ui.o.full && /^Arrow/.test(e.code))) return;
    if (ui.open && ui.o && ui.o.full) { uiKey(e.code); return; }
    if (started && DEVM && (e.code === 'Enter' || e.code === 'NumpadEnter')) { devMenu(!dev.open); return; }
    if (dev.open) {
      const n = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (n) devPick(+n[2] - 1);
      const lt = /^Key([A-Z])$/.exec(e.code); if (lt) devPick(lt[1].charCodeAt(0) - 56);
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { dev.tab = ((dev.tab || 0) + (e.code === 'ArrowRight' ? 1 : DEV_TABS.length - 1)) % DEV_TABS.length; Snd.click(); devMenu(true); }
      if (e.code === 'Escape') devMenu(false);
      return;
    }
    if (walk.on && e.code === 'Space' && !walk.ladder && !walk.jy) { walk.jv = 4.2; walk.jy = 0.001; }
    if (walk.on && ['KeyC', 'KeyX', 'KeyF', 'KeyR', 'KeyB', 'Space', 'KeyV'].includes(e.code)) return;
    if (ui.open) { uiKey(e.code); return; }
    if (plan.open) { planKey(e.code); return; }
    if (e.code === 'KeyO' && started) footKey();
    if (foot.on && e.code === 'KeyF' && !foot.drive && home.g && foot.A && foot.A.ap === homeAp() && !ui.open && !ed.on) { openFleetBig(); return; }
    if (foot.on && e.code === 'KeyQ' && !foot.menu && !rc.on && !foot.drive) { gunDraw(!gun.drawn); return; }
    if (foot.on) { if (e.code === 'KeyE') footAct(); if (e.code === 'Space') footJump(); if (e.code === 'KeyV' && foot.drive) { foot.tp = !foot.tp; foot.pitch = foot.tp ? -0.25 : -0.12; } if (e.code === 'KeyV' && rc.on) { rc.tp = !rc.tp; foot.pitch = rc.tp ? -0.25 : -0.12; } if (['KeyC', 'KeyX', 'KeyF', 'KeyR', 'KeyB', 'Space', 'KeyV', 'KeyT', 'KeyE'].includes(e.code)) return; }
    if (e.code === 'KeyT' && mode === 'flying') { if (walk.on) exitWalk(); else if (canDismount()) enterWalk(); else if (hasInner(P.key)) say('Slow down to leave the controls.', 'SYSTEM', 2); }
    if (e.code === 'KeyE' && walk.on) interact();
    if (e.code === 'KeyC') cockpit = !cockpit;
    if (e.code === 'KeyL' && started && (mode === 'flying' || mode === 'docked')) { lightsOn = !lightsOn; Interiors.setLights(lightsOn); say(lightsOn ? 'Onboard lights on.' : 'Onboard lights off. Only the glass between you and the dark.', 'SYSTEM', 2.5); }
    if (e.code === 'KeyN' && started) say('Music ' + (Snd.toggleMusic() ? 'on' : 'off'), 'SYSTEM', 2);
    if (e.code === 'KeyG' && started) { const w = $('fullmapWrap'); w.classList.toggle('hidden'); if (!w.classList.contains('hidden')) { drawFull(); fullT = 0; unlockPtr(); navDraw(); } else if (mode === 'flying' && !paused && !document.pointerLockElement) { lookBlock = performance.now() + 300; lockPtr(); } }
    if (e.code === 'KeyM' && started) {
      showMap = !showMap; $('bigmapWrap').classList.toggle('hidden', !showMap);
      // Marschflugkörper: bei offener Karte ist die Maus frei, um ein Ziel anzuklicken
      mapAim = showMap && mode === 'flying' && !!(spec().cruiseMsl || spec().teleport || spec().meteor);
      $('bigmapWrap').classList.toggle('aim', mapAim);
      if (mapAim) unlockPtr(); else if (mode === 'flying' && !paused && !document.pointerLockElement) { lookBlock = performance.now() + 300; lockPtr(); }
    }
    if (e.code === 'KeyX' && mode === 'flying') toggleCloak();
    if ((e.code === 'KeyZ' || e.code === 'KeyY') && mode === 'flying') ultZ();   // Y und Z: egal ob QWERTZ oder QWERTY
    if (e.code === 'KeyU' && mode === 'flying') ultCleanse();
    if (e.code === 'KeyK' && mode === 'flying' && eff(P.key).vtol) wyvToggle();
    if (e.code === 'KeyJ' && mode === 'flying' && spec().scan) { ultScan(!U.scan); say('Scan view ' + (U.scan ? 'on. The land as points, through any fog.' : 'off.'), 'SYSTEM', 2); }
    if (e.code === 'F3') { e.preventDefault(); gfx.mon = !gfx.mon; gfxSave(); if (window.__gfxLab) window.__gfxLab(); return; }
    if ((e.code === 'KeyP' || e.code === 'Escape') && started && !(e.code === 'Escape' && document.pointerLockElement)) togglePause();
    if (e.code === 'KeyV') { look.y = 0; look.p = 0; laser.act = false; if (mode === 'flying') { fp = !fp; if (fp) cockpit = false; } }
    if (e.code === 'KeyH' && started) { const t = $('title'); t.classList.add('ingame'); t.classList.toggle('hidden'); $('btnStart').innerHTML = 'CONTINUE'; if (!t.classList.contains('hidden')) mmOpen('pControls'); }
    if (e.code === 'KeyF' && mode === 'flying') fireFlare();
    const gk = { Digit1: 'radar', Digit2: 'horizon', Digit3: 'gpws' }[e.code];
    if (gk && started && save.gear[gk]) { save.gearOff[gk] = !save.gearOff[gk]; persist(); say(GEAR[gk].name + (save.gearOff[gk] ? ' off' : ' on'), 'SYSTEM', 1.8); }
    if (e.code === 'KeyR' && mode === 'flying') { if (gsCam()) fireGs(1); else if (!fireHoming()) fireMissile(); }
    if (e.code === 'Space' && mode === 'flying') { fireCruise(); fireSpeer(); }
    if (e.code === 'KeyB' && mode === 'flying') { if (gsCam()) fireGs(2); else if (!dropCrate() && !ultB()) dropBomb(); }
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('mousedown', (e) => { if (ed.on && ui.open) { ed.mx = e.clientX; ed.my = e.clientY; if (e.button === 0) edClick(); else if (e.button === 2 && ed.hold) { ed.hold.r = (ed.hold.r + 1) % 4; Snd.click(); } else if (e.button === 2 && ed.tool) edRight(); uiDraw(); return; } if (e.button === 0) keys.Mouse0 = true; });
  addEventListener('contextmenu', (e) => { if (ui.open) e.preventDefault(); });
  canvas.addEventListener('click', () => { if (started && mode === 'flying' && foot.on && !paused && !ui.open && !plan.open && !foot.menu && !document.pointerLockElement) { lookBlock = performance.now() + 300; lockPtr(); } });
  addEventListener('mouseup', (e) => { if (e.button === 0) keys.Mouse0 = false; if (ed.drag) edDragEnd(); });
  // Maus: um das Flugzeug umsehen (Pointer-Lock), Mausrad: Gas / Bremse
  const look = { y: 0, p: 0 };
  let brakeT = 0, lookBlock = 0;
  function lockPtr() { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
  function unlockPtr() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  addEventListener('mousemove', (e) => {
    if (ed.on && e.target === canvas) { ed.mx = e.clientX; ed.my = e.clientY; }
    if (mode !== 'flying' || paused || performance.now() < lookBlock) return;
    if (Math.abs(e.movementX) > 180 || Math.abs(e.movementY) > 180) return;
    if (foot.on && (plan.open || ui.open || dlg.open || bag.open)) return;   // im Gespräch steht man still
    if (foot.on) { foot.yaw -= (e.movementX || 0) * 0.0026; foot.pitch = Math.max(-1.35, Math.min(1.35, foot.pitch - (e.movementY || 0) * 0.0026 * (invertM ? -1 : 1))); return; }
    if (walk.on) {
      const mx = (e.movementX || 0) * 0.0026, my = (e.movementY || 0) * 0.0026 * (invertM ? -1 : 1), s = walk.sit;
      if (s && s.type === 'gun') { walk.gy = Math.max(-s.yawR, Math.min(s.yawR, walk.gy - mx)); walk.gp = Math.max(s.p0, Math.min(s.p1, walk.gp - my)); }
      else { walk.yaw -= mx; if (s) walk.yaw = Math.max(-1.9, Math.min(1.9, walk.yaw)); walk.pitch = Math.max(-1.35, Math.min(1.35, walk.pitch - my)); }
      return;
    }
    if (laser.act) { laser.cy -= (e.movementX || 0) * 0.0015; laser.cp -= (e.movementY || 0) * 0.0015; if (e.movementX || e.movementY) laser.moved = true; }
    else if (spec().heli) { P.yaw -= (e.movementX || 0) * (spec().airship ? 0.0008 : 0.0032); if (spec().airship) auto.yaw = P.yaw; look.p -= (e.movementY || 0) * 0.0032 * (invertM ? -1 : 1); look.y *= 0.9; }
    else { look.y -= (e.movementX || 0) * 0.0032; look.p -= (e.movementY || 0) * 0.0032 * (invertM ? -1 : 1); }
    look.p = Math.max(-1.25, Math.min(0.7, look.p));
    if (look.y > Math.PI) look.y -= 2 * Math.PI; if (look.y < -Math.PI) look.y += 2 * Math.PI;
  });
  addEventListener('wheel', (e) => {
    // Strg ist die Bremse: Strg + Rad darf im Flug nicht die ganze Seite zoomen
    if (e.ctrlKey && started && (mode === 'flying' || mode === 'dead')) e.preventDefault();
    if (ui.open) { if (ed.on) { const dy = Math.max(-120, Math.min(120, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY)); edZoom(Math.exp(-dy * 0.0011)); } e.preventDefault(); return; }
    if (mode !== 'flying' || paused || walk.on || foot.on) return;
    if (!$('fullmapWrap').classList.contains('hidden') || notes.open) return;   // Karte oder Notizbuch offen: das Rad zoomt nur
    const d = Math.sign(e.deltaY);
    if (d < 0) P.throttle = Math.min(1, P.throttle + 0.06);
    else if (d > 0) { if (P.throttle <= 0.001) brakeT = 0.4; P.throttle = Math.max(0, P.throttle - 0.06); }
  }, { passive: false });
  let mapAim = false;
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'flying' && started && !paused && !ui.open && !bag.open && !dlg.open && !wd.killing && !mapAim && !dev.open && !notes.open && $('fullmapWrap').classList.contains('hidden')) togglePause(); });
  $('bigmap').addEventListener('mousedown', (e) => {
    if (!mapAim || mode !== 'flying') return;
    e.preventDefault(); e.stopPropagation();
    const cv = $('bigmap'), r = cv.getBoundingClientRect(), W = cv.width, s = (W / 2) / 18000;
    const px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * W / r.height, mx = P.pos.x + (px - W / 2) / s, mz = P.pos.z + (py - W / 2) / s;
    if (spec().teleport) { ultTeleport(mx, mz); return; }
    if (spec().meteor) { ultMeteor(mx, mz); return; }
    if (!P.ammo.cm) { say('No cruise missiles left.', 'SYSTEM', 2); return; }
    setCruiseTarget(mx, mz);
  });
  function togglePause() {
    if (!started || mode === 'dead') return;
    paused = !paused; $('pause').classList.toggle('hidden', !paused);
    Snd.pause(paused);
    if (paused) unlockPtr(); else if (mode === 'flying') { lookBlock = performance.now() + 300; lockPtr(); }
  }
  $('pause').addEventListener('click', togglePause);
  // Steuerung umkehren: nur noch im Pausenmenü (Esc), wird gespeichert
  { const b = document.createElement('div'); b.id = 'invBtn'; b.style.cssText = 'margin-top:22px;display:inline-block;padding:10px 18px;border:1px solid rgba(255,255,255,.45);border-radius:8px;cursor:pointer;font:14px Courier New,monospace;letter-spacing:.1em;pointer-events:auto';
    const lab = () => { b.textContent = 'INVERT PITCH: ' + (invertY ? 'ON' : 'OFF'); b.style.background = invertY ? 'rgba(106,240,192,.25)' : 'rgba(0,0,0,.3)'; };
    b.addEventListener('click', (e) => { e.stopPropagation(); invertY = !invertY; save.invY = invertY; persist(); lab(); Snd.click(); });
    $('pause').appendChild(b); setTimeout(() => { invertY = !!save.invY; lab(); }, 0); }
  { const b = document.createElement('div'); b.id = 'invMBtn'; b.style.cssText = 'margin:22px 0 0 14px;display:inline-block;padding:10px 18px;border:1px solid rgba(255,255,255,.45);border-radius:8px;cursor:pointer;font:14px Courier New,monospace;letter-spacing:.1em;pointer-events:auto';
    const lab = () => { b.textContent = 'INVERT MOUSE LOOK: ' + (invertM ? 'ON' : 'OFF'); b.style.background = invertM ? 'rgba(106,240,192,.25)' : 'rgba(0,0,0,.3)'; };
    b.addEventListener('click', (e) => { e.stopPropagation(); invertM = !invertM; save.invM = invertM; persist(); lab(); Snd.click(); });
    $('pause').appendChild(b); setTimeout(() => { invertM = !!save.invM; lab(); }, 0); }
  { const b = document.createElement('div'); b.id = 'voxBtn'; b.style.cssText = 'margin:22px 0 0 14px;display:inline-block;padding:10px 18px;border:1px solid rgba(255,255,255,.45);border-radius:8px;cursor:pointer;font:14px Courier New,monospace;letter-spacing:.1em;pointer-events:auto';
    const lab = () => { b.textContent = 'SPOKEN RADIO: ' + (VOX.on ? 'ON' : 'OFF'); b.style.background = VOX.on ? 'rgba(106,240,192,.25)' : 'rgba(0,0,0,.3)'; };
    b.addEventListener('click', (e) => { e.stopPropagation(); VOX.on = !VOX.on; save.voxOff = !VOX.on; if (!VOX.on && window.speechSynthesis) speechSynthesis.cancel(); persist(); lab(); Snd.click(); });
    $('pause').appendChild(b); setTimeout(() => { VOX.on = !save.voxOff; lab(); }, 0); }
  // Entwickler: kompletter Neustart, alles auf null (zweimal klicken)
  // DEV: Watchtower sofort rufen (zum Testen); im Flug erscheint er, sobald das Menü zu ist
  { const b = document.createElement('div'); b.id = 'wtBtn'; b.style.cssText = 'margin:22px 0 0 14px;display:inline-block;padding:10px 18px;border:1px solid rgba(255,70,50,.6);border-radius:8px;cursor:pointer;font:14px Courier New,monospace;letter-spacing:.1em;pointer-events:auto;background:rgba(60,0,0,.3);color:#ff8a7a';
    b.textContent = 'DEV: SPAWN WATCHTOWER';
    b.addEventListener('click', (e) => { e.stopPropagation(); Snd.click();
      if (mode !== 'flying' || P.onGround) { b.textContent = 'TAKE OFF FIRST, THEN CLICK'; setTimeout(() => { b.textContent = 'DEV: SPAWN WATCHTOWER'; }, 2500); return; }
      if (WT.on) wtEnd('gone'); togglePause(); setTimeout(() => wtSpawn(), 300); });
    $('pause').appendChild(b); }
  { const b = document.createElement('div'); b.id = 'sosBtn'; b.style.cssText = 'margin:22px 0 0 14px;display:inline-block;padding:10px 18px;border:1px solid rgba(255,70,50,.6);border-radius:8px;cursor:pointer;font:14px Courier New,monospace;letter-spacing:.1em;pointer-events:auto;background:rgba(60,0,0,.3);color:#ff8a7a';
    b.textContent = 'DEV: MAYDAY FROM HOME';
    b.addEventListener('click', (e) => { e.stopPropagation(); Snd.click();
      if (mode !== 'flying' || P.onGround) { b.textContent = 'TAKE OFF FIRST, THEN CLICK'; setTimeout(() => { b.textContent = 'DEV: MAYDAY FROM HOME'; }, 2500); return; }
      togglePause(); setTimeout(() => sosStart(true), 300); });
    $('pause').appendChild(b); }
  { const b = document.createElement('div'); b.id = 'wipeBtn'; let arm = 0, tm = null; b.style.cssText = 'margin:22px 0 0 14px;display:inline-block;padding:10px 18px;border:1px solid rgba(255,110,90,.55);border-radius:8px;cursor:pointer;font:14px Courier New,monospace;letter-spacing:.1em;pointer-events:auto;background:rgba(60,0,0,.3);color:#ffb0a0';
    const lab = () => { b.textContent = arm ? 'CLICK AGAIN: WIPE EVERYTHING' : (DEVM ? 'DEV: RESET PROGRESS' : 'RESET PROGRESS'); b.style.background = arm ? 'rgba(200,40,30,.55)' : 'rgba(60,0,0,.3)'; };
    b.addEventListener('click', (e) => { e.stopPropagation(); Snd.click();
      if (!arm) { arm = 1; lab(); clearTimeout(tm); tm = setTimeout(() => { arm = 0; lab(); }, 3500); return; }
      wiped = true; try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.indexOf('flewby') === 0 && k !== 'flewby.mode' && (DEVM ? k !== 'flewby.save.reg' : k === 'flewby.save.reg')) localStorage.removeItem(k); } } catch (er) { }
      location.reload(); });
    $('pause').appendChild(b); lab(); }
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
  /* ================= Aufträge: Versorgung, Rettung, Patrouille ================= */
  // Varianten je Fähigkeit des Flugzeugs (cat). Die Menschen helfen einander; die Gefahr kommt von woanders.
  const MV = {
    ferry: { cat: 'passenger', tag: 'PASSENGERS', col: '#7fc4e8', name: 'Passengers', kind: 'deliver', base: 10 },
    doctor: { cat: 'passenger', tag: 'HOUSE CALL', col: '#9be3b0', name: 'The Travelling Doctor', kind: 'deliver', base: 12 },
    evac: { cat: 'passenger', tag: 'EVACUATION', col: '#f1b36a', name: 'Evacuation', kind: 'deliver', base: 14 },
    crew: { cat: 'passenger', tag: 'SHIFT CHANGE', col: '#ffa04a', name: 'Shift Change', kind: 'deliver', base: 13 },
    rescue: { cat: 'passenger', tag: 'RESCUE', col: '#ff6a5a', name: 'Rescue on the Ice', kind: 'rescue', base: 24 },
    mail: { cat: 'small', tag: 'MAIL', col: '#e8d27f', name: 'Mail Sacks', kind: 'deliver', base: 9 },
    medicine: { cat: 'small', tag: 'MEDICINE', col: '#ff8a9a', name: 'Medicine', kind: 'deliver', base: 12 },
    drop: { cat: 'small', tag: 'SUPPLY DROP', col: '#ffb070', name: 'Supply Drop', kind: 'drop', base: 16 },
    search: { cat: 'small', tag: 'SEARCH', col: '#ff7a5a', name: 'Search Flight', kind: 'search', base: 20 },
    beacons: { cat: 'small', tag: 'BEACON ROUND', col: '#ffd27a', name: 'Beacon Round', kind: 'patrol', base: 15 },
    fuel: { cat: 'large', tag: 'FUEL', col: '#ff9a3a', name: 'Fuel Run', kind: 'deliver', base: 17 },
    drums: { cat: 'large', tag: 'EMPTY DRUMS', col: '#c9a070', name: 'Drums for Lastwell', kind: 'deliver', base: 12 },
    damparts: { cat: 'large', tag: 'DAM', col: '#8ac8e8', name: 'Turbine Parts', kind: 'drop', base: 18 },
    stores: { cat: 'large', tag: 'WINTER STORES', col: '#f0c080', name: 'Winter Stores', kind: 'drop', base: 20 },
    platform: { cat: 'large', tag: 'PLATFORM', col: '#ffb060', name: 'Platform Supply', kind: 'deliver', base: 20 },
    echo: { cat: 'shoot', tag: 'WAR ECHO', col: '#e07070', name: 'Silence the Echo', kind: 'strike', base: 20, targets: 4 },
    hunt: { cat: 'shoot', tag: 'MIMIC HUNT', col: '#c38ae8', name: 'Mimic Hunt', kind: 'hunt', base: 26 },
    logs: { cat: 'small', tag: 'WEATHER LOGS', col: '#b8d0e0', name: 'Kestrel Ridge Logs', kind: 'visit', base: 24, site: 'station', act: 'log' },
    reels: { cat: 'small', tag: 'TAPE REELS', col: '#9fc8ff', name: 'The Listening Field', kind: 'visit', base: 26, site: 'array', act: 'phones' },
    candles: { cat: 'small', tag: 'CANDLES', col: '#ffd890', name: 'Candles for Saint Aud', kind: 'visit', base: 22, site: 'chapel', act: 'candle' },
    salvage: { cat: 'large', tag: 'SALVAGE', col: '#c8a888', name: 'Boneyard Salvage', kind: 'visit', base: 26, site: 'boneyard', act: 'shed' },
    woodpecker: { cat: 'small', tag: 'TRANSMITTER', col: '#ff7a6a', name: 'Silence the Choir', kind: 'visit', base: 30, site: 'radar', act: 'console' },
    genpart: { cat: 'large', tag: 'MAGNETO', col: '#ff9a7a', name: 'Lights for Halloway', kind: 'visit', base: 28, site: 'fair', act: 'gen' },
    bury: { cat: 'bomb', tag: 'WAR ECHO', col: '#e07070', name: 'Bury the Trenches', kind: 'strike', base: 22, targets: 6 },
    ice: { cat: 'small', tag: 'UNDER THE ICE', col: '#7ae0ff', name: 'The Knocking', kind: 'ice', base: 0 },
    ghosts: { cat: 'passenger', tag: 'THE WAITING ONES', col: '#a8c8ff', name: 'The Waiting Ones', kind: 'ghosts', base: 0 },   // nur an den Phantomlichtern
    call: { cat: 'small', tag: 'RADIO CALL', col: '#9ad0ff', name: 'A Voice You Know', kind: 'deliver', base: 0 },   // nur über den Funk
    phantom: { cat: 'shoot', tag: 'THE LOST SQUADRON', col: '#7affb0', name: 'Fly With Them Once More', kind: 'strike', base: 0, targets: 6, sq: true },   // nur über die Seherin
    sos: { cat: 'bomb', tag: 'MAYDAY', col: '#ff5040', name: 'Mayday from Lantern Field', kind: 'strike', base: 60, targets: 11, sos: true },   // kommt nur über Funk, nie an der Tafel
    // nur an der Tafel in der Halle: länger, besser bezahlt
    charter: { cat: 'small', tag: 'CHARTER', col: '#d8c08a', name: 'Private Charter', kind: 'deliver', base: 34, hangar: true },
    longhaul: { cat: 'small', tag: 'LONG HAUL', col: '#e0a86a', name: 'The Long Haul', kind: 'deliver', base: 40, hangar: true },
    survey: { cat: 'small', tag: 'SURVEY', col: '#9ad0c0', name: 'Survey Flight', kind: 'patrol', base: 44, hangar: true },
    nightmail: { cat: 'small', tag: 'NIGHT MAIL', col: '#c8b0e8', name: 'The Night Mail Round', kind: 'deliver', base: 48, hangar: true }
  };
  const ROLES = ['the schoolteacher', 'the harbour master', 'the radio operator', 'the night nurse', 'the mayor', 'the baker', 'the dam foreman', 'the refinery foreman', 'the old ferryman', 'the lamplighter', 'the postmistress', 'the priest', 'the mechanic', 'the children'];
  const FOLK = ['Ingrid', 'Tomas', 'Halla', 'Ove', 'Marit', 'Eskil', 'Agnes', 'Bram', 'Solveig', 'Ruben', 'Elin', 'Josef', 'Liv', 'Anton', 'Greta', 'Nils'];
  function pickR(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function canLand(a, sp) { if (!a || a.mimic || a.gone) return false; if (a.heliOnly && !sp.heli) return false; if (sp.heli) return true; return (a.len || 1000) >= (sp.stall > 50 ? 1000 : sp.stall > 30 ? 700 : 0); }
  function closestAp(x, z, sp, excl) {
    let b = null, bd = 1e12;
    for (const a of World.airportsNear(x, z, 60000)) { if (a === excl || !canLand(a, sp) || a.sea || a.own) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; b = a; } }
    return b;
  }
  function flatSpot(cx, cz, rnd, lakeOK) {   // ebener Fleck für Lager, Leuchtfeuer oder Vermisste
    let best = null;
    for (let k = 0; k < 24; k++) {
      const x = cx + (rnd() - 0.5) * 3000, z = cz + (rnd() - 0.5) * 3000;
      if (World.waterAt(x, z) && !lakeOK) continue; if (x - World.coastX(z) < 300) continue;
      const h = World.heightAt(x, z), sl = Math.abs(World.heightAt(x + 40, z) - h) + Math.abs(World.heightAt(x, z + 40) - h);
      if (World.nearestAirport(x, z, 1500)) continue;
      const sc = sl + (lakeOK && h < World.LAKE + 1 ? -6 : 0);
      if (!best || sc < best.sc) best = { x, z, h, sc };
    }
    return best;
  }
  // Akt I · First Light: die ersten Aufträge liegen auf dem Schreibtisch in Lantern Field; vorher nimmt einen sonst niemand
  const flOn = () => !!save.fl && save.fl < 3;
  // Akt I · Settling In: die Grundlagen im eigenen Hangar, bevor es losgeht. Reihenfolge egal, nichts wird gesperrt.
  const TUT = [
    ['out', 'Step out of the Wren: <b>O</b>. Walk with <b>WASD</b>, look around with the mouse.', 'Step out of the Wren: O.'],
    ['bed', 'Blizzard and fog keep you on the ground. Lie down in your bed and sleep through them: walk to the bed, <b>E</b>.', 'Sleep through the blizzard: bed, E.'],
    ['plow', 'Snow on the strip stops any take-off. Climb into the snowcat by the hangar (<b>E</b>) and clear the runway until it says <b>RUNWAY CLEAR</b>.', 'Clear the runway with the snowcat.'],
    ['planner', 'The paint buckets by the ladder change your hangar: areas, furniture, decoration. <b>E</b> at the buckets.', 'Paint buckets: change your hangar, E.'],
    ['fleet', 'The screen at HANGAR CONTROL arranges your aircraft and their parking bays. <b>E</b> at the screen.', 'HANGAR CONTROL screen: your aircraft, E.'],
    ['notes', 'Your notebook: <b>Tab</b>. The story stands apart from everything else. Track what you want to follow; the rest can wait.', 'Open your notebook: Tab.'],
    ['board', 'Every hangar works like this one: the <b>desk</b> has ordinary contracts, the <b>cork board</b> special ones, with stops on the way and better pay. Be warned: they can take a long time. <b>E</b> at the cork board. Hangar doors stay shut in the cold: roll up to one in an aircraft and it opens for you; on foot, use the small door on the right.', 'Look at the cork board: E.'],
    ['desk', 'The desk: <b>E</b>. Repairs, the shop, and your first work.', 'Sit at the desk: E.']];
  const tutOn = () => !!save.tut && save.tut !== 9;
  function tutHit(id) {
    if (!tutOn()) return; const T = save.tut = typeof save.tut === 'object' ? save.tut : {}; if (T[id] || !TUT.some((q) => q[0] === id)) return;
    T[id] = 1; persist(); trkL = null; Snd.ping && Snd.ping();
    if (TUT.every((q) => T[q[0]])) { save.tut = 9; persist(); setTimeout(() => say('Settled in. Now the work: the contracts on the desk are all for Stillhaven.', 'LANTERN FIELD', 6), 900); }
    else setTimeout(() => say('✓ <i>' + TUT.find((q) => q[0] === id)[2].replace(/:.*$/, '') + '.</i>', '', 2.5), 300);
  }
  function firstOffers(ap, key) {
    const sp = eff(key), aps = World.airportsNear(ap.x, ap.z, 90000).filter((a) => a.id !== ap.id && canLand(a, sp) && a.id !== 'platform' && !a.sea && !a.own).map((a) => ({ a, d: Math.hypot(a.x - ap.x, a.z - ap.z) })).filter((o) => o.d > 3000).sort((p, q) => p.d - q.d);
    if (!aps.length) return [];
    // Story: feste Ziele und feste Bezahlung, damit jeder Spieler dieselben ersten Flüge fliegt
    const byName = (n, i) => World.AIRPORTS.find((q) => q.name === n) || aps[Math.min(i, aps.length - 1)].a;
    // alle drei führen nach Stillhaven, egal welchen man nimmt
    const FIX = { mail: ['Stillhaven', 60], medicine: ['Stillhaven', 65], ferry: ['Stillhaven', 60] };
    const pick = (i) => byName(FIX[['mail', 'medicine', 'ferry'][i]][0], i), out = [];
    const mk = (v, dest, extra, who) => { const o = Object.assign({ v, cat: MV[v].cat, dest, origin: ap, fl: 1 }, extra || {}); o.dist = Math.hypot(dest.x - ap.x, dest.z - ap.z); o.minutes = o.dist / sp.cruise / 60; o.reward = FIX[v] ? FIX[v][1] : Math.round(MV[v].base + o.dist / 1000 * 0.3) + 40; o.who = who; out.push(o); };
    mk('mail', pick(0), { n: 3 }, 'the postmistress, on the back of an old invoice: "Welcome back to work."');
    mk('medicine', pick(1), {}, 'a doctor in Stillhaven who heard you had bought Lantern Field');
    mk('ferry', pick(2), { n: 1 }, 'a man who was waiting on your doorstep when the snow stopped. He is going home');
    return out.sort((a, b) => a.dist - b.dist);
  }
  function makeOffers(ap, key) {
    if (flOn() && ap.own && !makeOffers._in) { makeOffers._in = 1; try { return firstOffers(ap, key).concat(makeOffers(ap, key)); } finally { makeOffers._in = 0; } }
    const sp = eff(key), rnd = rngFrom(ap.id + '|' + key + '|' + save.counter);
    const cats = sp.missions.filter((t) => !(save.peaceful && (t === 'shoot' || t === 'bomb')) && (t !== 'shoot' || sp.gun || sp.missiles || sp.bombs || sp.gunship) && (t !== 'bomb' || sp.bombs > 0));
    const target = Math.min(sp.cruise * 420, 70000);      // etwa sieben Minuten Reiseflug
    const aps = World.airportsNear(ap.x, ap.z, Math.max(target * 2.2, 60000)).filter((a) => a.id !== ap.id && canLand(a, sp) && a.id !== 'platform' && !a.sea && !a.own)
      .map((a) => ({ a, d: Math.hypot(a.x - ap.x, a.z - ap.z) }));
    let near = aps.filter((o) => o.d > target * 0.55 && o.d < target * 1.5);
    if (near.length < 3) near = aps.slice().sort((p, q) => Math.abs(p.d - target) - Math.abs(q.d - target)).slice(0, 6);
    const setl = World.SETTLE.map((S) => ({ S, d: Math.hypot(S.x - ap.x, S.z - ap.z) })).filter((o) => o.d > 3000 && o.d < target * 1.3);
    const LW = World.AIRPORTS.find((a) => a.name === 'Lastwell'), PF = World.EXTRA.find((a) => a.id === 'platform');
    const pool = [];
    const mk = (v, dest, extra) => { const o = Object.assign({ v, cat: MV[v].cat, dest, origin: ap }, extra || {}); const pts = [ap].concat(o.wps || (o.via ? [o.via] : []), [dest]); let legs = 0; for (let i = 1; i < pts.length; i++) legs += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); o.dist = legs; o.minutes = legs / sp.cruise / 60; o.reward = Math.round(MV[v].base + legs / 1000 * 0.3); o.who = pickR(rnd, ROLES); pool.push(o); };
    const anyNear = () => near.length ? pickR(rnd, near).a : null;
    for (const c of cats) {
      if (c === 'passenger') {
        let d = anyNear(); if (d) mk('ferry', d, { n: 1 + Math.floor(rnd() * 4) });
        d = anyNear(); if (d) mk('doctor', d, { doc: pickR(rnd, FOLK) });
        d = anyNear(); if (d) { const S = World.settleNear(ap.x, ap.z, 9000); mk('evac', d, { from: S ? S.name : ap.name }); }
        if (sp.heli && PF && Math.hypot(PF.x - ap.x, PF.z - ap.z) < target * 2) mk('crew', PF, { platform: true });
        else if (LW && LW !== ap && Math.hypot(LW.x - ap.x, LW.z - ap.z) < target * 2.2) mk('crew', LW, {});
        if (sp.heli) { const s = setl.length ? pickR(rnd, setl).S : null; if (s) { const f = flatSpot(s.x + (rnd() - 0.5) * 6000, s.z + (rnd() - 0.5) * 6000, rnd, true); const dst = closestAp(f ? f.x : s.x, f ? f.z : s.z, sp); if (f && dst) mk('rescue', dst, { site: f, from: s.name, via: f }); } }
      } else if (c === 'small') {
        let d = anyNear(); if (d) mk('mail', d, { n: 2 + Math.floor(rnd() * 5) });
        d = anyNear(); if (d) mk('medicine', d, {});
        const cand = setl.filter((o) => !o.S.road || o.S.remote || o.S.kind === 'buried');
        const s1 = (cand.length ? pickR(rnd, cand) : setl.length ? pickR(rnd, setl) : null);
        if (s1 && (s1.S.kind !== 'buried' || s1.S.survivors)) { const dst = closestAp(s1.S.x, s1.S.z, sp) || ap; mk('drop', dst, { S: s1.S, via: s1.S.dz }); }
        const s2 = setl.length ? pickR(rnd, setl).S : null;
        if (s2) { const f = flatSpot(s2.x + (rnd() - 0.5) * 7000, s2.z + (rnd() - 0.5) * 7000, rnd, true); const dst = f && closestAp(f.x, f.z, sp); if (f && dst) mk('search', dst, { site: f, from: s2.name, via: f }); }
        if (setl.length >= 3) {
          const wps = []; const sh = setl.filter((o) => o.d < target * 0.8).sort(() => rnd() - 0.5);
          for (const o of sh) { if (wps.length >= 3) break; if (wps.every((w) => Math.hypot(w.S.x - o.S.x, w.S.z - o.S.z) > 5000)) wps.push(o); }
          wps.sort((p, q) => Math.atan2(p.S.z - ap.z, p.S.x - ap.x) - Math.atan2(q.S.z - ap.z, q.S.x - ap.x));
          let rl = 0; for (let i = 0; i < wps.length; i++) rl += Math.hypot(wps[i].S.x - (i ? wps[i - 1].S.x : ap.x), wps[i].S.z - (i ? wps[i - 1].S.z : ap.z));
          if (wps.length === 3 && rl < target * 2.2) { const last = wps[2].S, dst = closestAp(last.x, last.z, sp) || ap; mk('beacons', dst, { wps: wps.map((o) => ({ x: o.S.x + 600, z: o.S.z - 400, name: o.S.name })), via: last }); }
        }
      } else if (c === 'large') {
        if (LW && ap.id === LW.id) { const d = anyNear(); if (d) mk('fuel', d, { drums: 8 + Math.floor(rnd() * 20) }); }
        else if (LW && Math.hypot(LW.x - ap.x, LW.z - ap.z) < target * 2.5) mk('drums', LW, {});
        const D = World.RIVER.dam;
        if (D && Math.hypot(D.x - ap.x, D.z - ap.z) < target * 1.6) { const dst = closestAp(D.x, D.z, sp) || ap; const dx = D.x + 260, dz = D.z + 140; mk('damparts', dst, { via: { x: dx, z: dz }, damDz: { x: dx, z: dz, h: World.heightAt(dx, dz), name: 'the dam crest' } }); }
        const s1 = setl.length ? pickR(rnd, setl).S : null;
        if (s1 && (s1.kind !== 'buried' || s1.survivors)) { const dst = closestAp(s1.x, s1.z, sp) || ap; mk('stores', dst, { S: s1, via: s1.dz }); }
        if (sp.heli && PF && Math.hypot(PF.x - ap.x, PF.z - ap.z) < target * 2) mk('platform', PF, { platform: true });
        const d = anyNear(); if (d && !pool.some((o) => o.cat === 'large' && MV[o.v].kind === 'deliver')) mk('fuel', d, { drums: 6 + Math.floor(rnd() * 10) });
      } else if (c === 'shoot' || c === 'bomb') {
        const s1 = setl.length ? pickR(rnd, setl).S : null, d = anyNear() || ap;
        if (s1) mk(c === 'bomb' ? 'bury' : 'echo', d, { S: s1 });
        if (c === 'shoot') { const m = World.AIRPORTS.filter((a) => a.mimic && !a.gone && Math.hypot(a.x - ap.x, a.z - ap.z) < target * 2.2); if (m.length) { const t = pickR(rnd, m), dst = closestAp(t.x, t.z, sp, t) || ap; mk('hunt', dst, { prey: t, via: t }); } }
      }
    }
    // Abgelegene Orte: hinfliegen, auf der Piste landen, aussteigen (O), etwas holen oder bringen
    if (sp.heli || sp.stall <= 50) for (const v of ['logs', 'reels', 'candles', 'salvage', 'genpart', 'woodpecker']) {
      const S = World.SITES.find((q) => q.kind === MV[v].site); if (!S || !cats.includes(MV[v].cat) || Math.hypot(S.x - ap.x, S.z - ap.z) > target * 1.9 || (!S.strip && !sp.heli)) continue;
      if ((v === 'candles' || v === 'genpart') && save.sfx[S.kind]) continue;
      mk(v, closestAp(S.x, S.z, sp) || ap, { site: S, via: { x: S.x, z: S.z } });
    }
    // Abwechslung: höchstens sechs, jede Variante einmal, gemischt
    const seen = {}, out = [];
    for (const o of pool.sort(() => rnd() - 0.5)) { if (seen[o.v] || out.length >= 6) continue; seen[o.v] = 1; out.push(o); }
    return out.sort((a, b) => a.dist - b.dist);
  }
  // Aufträge an der Tafel in der Halle: längere Flüge mit Zwischenlandungen oder Fotoflügen, deutlich besser bezahlt
  function hangarOffers(ap, key) {
    const sp = eff(key), rnd = rngFrom(ap.id + '|H|' + key + '|' + save.counter), target = Math.min(sp.cruise * 420, 70000);
    const aps = World.airportsNear(ap.x, ap.z, Math.max(target * 3.4, 90000)).filter((a) => a.id !== ap.id && canLand(a, sp) && a.id !== 'platform' && !a.sea && !a.own).map((a) => ({ a, d: Math.hypot(a.x - ap.x, a.z - ap.z) }));
    if (!aps.length) return [];
    const out = [], by = (lo, hi) => { const c = aps.filter((o) => o.d > target * lo && o.d < target * hi); return (c.length ? c : aps.slice().sort((p, q) => Math.abs(p.d - target * (lo + hi) / 2) - Math.abs(q.d - target * (lo + hi) / 2)).slice(0, 4)); };
    const mk = (v, dest, extra) => {
      const o = Object.assign({ v, cat: MV[v].cat, dest, origin: ap, hangar: true }, extra || {}), pts = [ap].concat(o.stops || [], o.wps || [], [dest]);
      let legs = 0; for (let i = 1; i < pts.length; i++) legs += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      o.dist = legs; o.minutes = legs / sp.cruise / 60; o.reward = Math.round(MV[v].base + legs / 1000 * 0.55 + (o.stops ? o.stops.length * 8 : 0)); o.who = pickR(rnd, FOLK) + ', ' + pickR(rnd, ROLES).replace('the ', ''); out.push(o);
    };
    { const a = pickR(rnd, by(0.4, 1.1)).a, rest = by(0.6, 1.6).filter((o) => o.a !== a); if (rest.length) mk('charter', pickR(rnd, rest).a, { stops: [a], guest: pickR(rnd, ['a retired judge', 'a piano tuner with his tools', 'a surveyor and her theodolite', 'a man who will not give his name', 'two nuns and a crate of preserves', 'a travelling photographer']) }); }
    { const f = by(1.5, 3.0); if (f.length) mk('longhaul', pickR(rnd, f).a, { load: pickR(rnd, ['a church organ, in pieces', 'seed stock for the greenhouses', 'a diesel generator', 'school books for a whole winter', 'the archive of a closed newspaper']) }); }
    { const st = World.SITES.filter((S) => Math.hypot(S.x - ap.x, S.z - ap.z) < target * 1.8).sort(() => rnd() - 0.5).slice(0, 3);
      if (st.length >= 2) { st.sort((p, q) => Math.atan2(p.z - ap.z, p.x - ap.x) - Math.atan2(q.z - ap.z, q.x - ap.x)); const last = st[st.length - 1], dst = closestAp(last.x, last.z, sp, ap) || ap; mk('survey', dst, { wps: st.map((S) => ({ x: S.x, z: S.z, name: S.name })), via: last }); } }
    { const c = by(0.5, 1.3); if (c.length >= 3) { const sh = c.slice().sort(() => rnd() - 0.5), st = [sh[0].a, sh[1].a]; mk('nightmail', sh[2].a, { stops: st, sacks: 6 + Math.floor(rnd() * 10) }); } }
    return out.sort((a, b) => a.dist - b.dist);
  }
  // Beschreibung eines Angebots: warm, knapp, im Ton der Welt
  function offerText(o) {
    const d = o.dest.name, S = o.S;
    switch (o.v) {
      case 'ferry': return [o.n + ' passenger' + (o.n > 1 ? 's' : '') + ' for ' + d + '.', ['A grandmother visiting a grandson she has never met.', 'Two brothers going home to bury their father.', 'A couple who met on the radio and have never seen each other.', 'A boy with a violin case he will not let go of.', 'A family whose house finally gave in to the snow.'][(o.n * 7) % 5]];
      case 'doctor': return ['Dr. ' + o.doc + ' makes the rounds.', d + ' has a fever ward and no doctor. Bring the doctor and the black bag.'];
      case 'evac': return ['The generator at ' + o.from + ' has failed.', 'Families with small children. ' + d + ' has room by the stove.'];
      case 'crew': return o.platform ? ['Shift change for the oil platform.', 'Twelve tired people out, twelve rested ones in. Land on the helideck.'] : ['Night shift for the Lastwell refinery.', 'They keep the flare burning. Without them nobody flies, and nobody stays warm.'];
      case 'rescue': return ['A sled team from ' + o.from + ' did not come back.', 'Their last sign was a red flare. Search the area low and slow, land beside them, bring them to ' + d + '.'];
      case 'mail': return [o.n + ' sacks of letters for ' + d + '.', 'Some are addressed to people who stopped answering. They are delivered anyway.'];
      case 'medicine': return ['Medicine for ' + d + '.', 'Insulin, bandages and a box of children\'s cough syrup. They have waited a week.'];
      case 'drop': return [S.name + ' has no runway.', 'Drop the crates over the orange cross by the fire barrels (B). Then land at ' + d + '.'];
      case 'search': return ['Hunters from ' + o.from + ' are two days overdue.', 'Search the marked area. When they fire a flare, drop the survival kit (B). Then land at ' + d + '.'];
      case 'beacons': return ['Beacon round: ' + o.wps.map((w) => w.name).join(', ') + '.', 'The long-range radars died with the sun. The fires on the hills are all that guide us now. Fly past each one, then land at ' + d + '.'];
      case 'fuel': return [o.drums + ' drums of Lastwell fuel for ' + d + '.', 'Three days of heating left there. Every drum is a week of light.'];
      case 'drums': return ['Empty fuel drums back to Lastwell.', 'Nothing is thrown away any more. The refinery fills them again.'];
      case 'damparts': return ['A turbine bearing for the dam.', 'The crew have lit fire barrels on the crest. Drop it beside them (B), then land at ' + d + '.'];
      case 'stores': return ['Winter stores for ' + S.name + '.', 'Flour, lamp oil, seed potatoes. Drop over the orange cross (B), then land at ' + d + '.'];
      case 'platform': return ['Pump parts for the oil platform.', 'If the pumps stop, the flare goes out. Land on the helideck.'];
      case 'ice': return ['The ice-reader rides with you.', 'Fly low over the frozen lake where something knocked.'];
      case 'ghosts': return ['Grey passengers from a field with the wrong lights.', 'They want to go home. Home is somewhere that is not there any more.'];
      case 'call': return ['A voice on the radio that sounded like someone you know.', 'They asked you to land at ' + d + '. You said you would come.'];
      case 'phantom': return ['The shadows of the old guns near ' + S.name + '.', 'Four Raiders never reached them. Fly with them once more, silence all six, then land at ' + d + '.'];
      case 'echo': return ['Old gun positions near ' + S.name + ' have woken up.', 'Nobody built them. Nobody remembers the war that did. Silence all four, then land at ' + d + '.'];
      case 'hunt': return [o.prey.name + ' is not an airfield.', 'Its lights count wrong. Destroy it before someone tries to land there, then land at ' + d + '.'];
      case 'logs': return ['The weather logs from Kestrel Ridge.', 'Forty years of readings, and nobody has fetched them since the keeper left. Land on the strip, step out (O), collect them, then fly to ' + d + '.'];
      case 'reels': return ['Tape reels from the Listening Field.', 'Somebody in ' + d + ' wants to know what the dishes heard. Land on the strip, step out (O), take the reels from the bunker.'];
      case 'candles': return ['Two hundred candles for Saint Aud.', 'The chapel has been dark for years. Somebody in town wants it lit again, just once. Land beside it, step out (O), light them, then land at ' + d + '.'];
      case 'salvage': return ['Spare parts from the Boneyard.', 'Magnetos and plugs from the parts shed. Nothing new is made any more. Land on the strip, step out (O), load up, then fly to ' + d + '.'];
      case 'woodpecker': return ['Every radio in the north taps at night.', 'Ten taps a second, from the steel wall they call the Pale Choir. Nobody has worked there in years. Land on the strip, step out (O), switch the transmitter off at the console, then fly to ' + d + '.'];
      case 'genpart': return ['A new magneto for Halloway Fair.', 'An old showman in ' + d + ' asked for it. He will never go back, he says. He just wants to know the lights are on. Land, step out (O), fit it.'];
      case 'bury': return ['A trench line has surfaced near ' + S.name + '.', 'From a war nobody won. Bomb it back into the ground, then land at ' + d + '.'];
      case 'charter': return ['A private charter: ' + o.guest + '.', 'Set down at ' + o.stops[0].name + ' on the way (touch the runway, no need to stop), then on to ' + d + '. They pay well and ask nothing.'];
      case 'longhaul': return ['The long haul: ' + o.load + ' for ' + d + '.', 'Further than anyone on the runway will send you. Take the time, mind the fuel, bring it all the way.'];
      case 'survey': return ['Survey flight: ' + o.wps.map((w) => w.name).join(', ') + '.', 'The map office wants new photographs of the far places. Fly past each one low, then land at ' + d + '.'];
      case 'nightmail': return ['The night mail round: ' + o.sacks + ' sacks.', 'Touch down at ' + o.stops.map((a) => a.name).join(' and ') + ', then end the round at ' + d + '. The old route, flown the old way.'];
    }
    return [MV[o.v].name, ''];
  }
  const mGroup = new THREE.Group(); scene.add(mGroup);
  function siteModel(x, z, kind) {
    const g = new THREE.Group(), h = World.heightAt(x, z), L = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    if (kind === 'beacon') {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 10, 1), L(0x3a2e26))); g.children[0].position.y = 5;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.6, 2, 6), L(0x5a4a3a)); b.position.y = 10.5; g.add(b);
      const f = Models.glowSprite(0xff9a3a, 46); f.position.y = 13; g.add(f); g.userData.fire = f;
      const big = Models.glowSprite(0xffa050, 220); big.position.y = 16; big.material.opacity = 0.6; g.add(big);
    } else {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(3, 3.4, 4), L(0xb84a2a)); tent.position.y = 1.6; tent.scale.set(1, 1, 1.6); g.add(tent);
      const sled = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 4), L(0x5a3a2a)); sled.position.set(5, 0.3, 2); g.add(sled);
      for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.5), L(0x2a3340)); p.position.set(-3 + i * 1.6, 0.9, 4); g.add(p); }
      const f = Models.glowSprite(0xffa050, 14); f.position.set(-1, 1, 6); g.add(f);
    }
    g.position.set(x, h - 0.3, z); mGroup.add(g); return g;
  }
  function startMission(o, origin) {
    clearMission();
    const mv = MV[o.v];
    mission = { type: o.v, cat: o.cat, mv, dest: o.dest, origin, dist: o.dist, reward: o.reward, targets: [], total: 0, o };
    if (mv.kind === 'drop') { const dz = o.damDz || o.S.dz; mission.drop = { x: dz.x, z: dz.z, h: dz.h, name: o.damDz ? 'the dam crest' : o.S.name, crates: 3, done: false }; if (o.damDz) { const g = siteModel(dz.x, dz.z, 'beacon'); g.scale.setScalar(0.6); } }
    if (mv.kind === 'search' || mv.kind === 'rescue') {
      const f = o.site, a = Math.random() * 6.28, r = 400 + Math.random() * 700;
      mission.search = { x: f.x, z: f.z, cx: f.x + Math.cos(a) * r, cz: f.z + Math.sin(a) * r, r: 1500, found: false };
      mission.site = siteModel(f.x, f.z, 'camp');
      if (mv.kind === 'rescue') mission.pick = { x: f.x, z: f.z, done: false };
    }
    if (mv.kind === 'patrol') mission.wps = o.wps.map((w) => ({ x: w.x, z: w.z, name: w.name, done: false, g: o.v === 'survey' ? null : siteModel(w.x, w.z, 'beacon') }));
    if (o.stops) mission.stops = o.stops.map((a) => ({ ap: a, done: false }));
    if (mv.kind === 'hunt') mission.prey = o.prey;
    if (mv.kind === 'visit') mission.visit = { S: o.site, act: mv.act, done: false };
    if (mv.sos) sosSetup(o);
    else if (mv.kind === 'strike') {
      const rnd = rngFrom(origin.id + o.S.name + save.counter + 't');
      let cx = o.S.x + (rnd() - 0.5) * 5000, cz = o.S.z + (rnd() - 0.5) * 5000;
      for (let k = 0; k < 10 && (World.nearestAirport(cx, cz, 1600) || World.waterAt(cx, cz)); k++) { cx += 900; cz -= 600; }
      for (let i = 0; i < mv.targets; i++) {
        const a = rnd() * 6.28, r = 30 + rnd() * 130, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        const g = Models.buildTarget(); g.position.set(x, World.heightAt(x, z) - 1.5, z); g.rotation.y = rnd() * 6; scene.add(g); if (mv.sq) sqGhostify(g);
        mission.targets.push({ mesh: g, hp: 100, alive: true, pos: new THREE.Vector3(x, g.position.y + 4, z) });
      }
      mission.total = mv.targets; mission.center = new THREE.Vector3(cx, 0, cz);
    }
    talkT = 14 + Math.random() * 10;
  }
  /* ---------- Mayday von Lantern Field: Notruf vom eigenen Feld, Gestalten auf und um die Piste, danach eine weiße Feder ---------- */
  const SOS_RADIO = ['…Lantern Field… Lantern Field, mayday, mayday, mayday…', '…they came out of the snow. They are standing on the strip. They are all looking at the hangar…', '…the office light is on. I did not switch it on. Whoever hears this, bring everything you have…'];
  const SOS_MID = ['…they are closer to the door now…', '…one of them is at the window. It is not breathing on the glass. It is just there…', '…please hurry. Please. They are very patient…', '…I can hear the kettle. Nobody is making tea…'];
  function sosHome() { return World.AIRPORTS.find((a) => a.own); }
  function sosStart(force) {
    const H = sosHome(); if (!H) return false;
    if (mission) { if (!force) return false; clearMission(); }
    save.sosCd = 1500 + Math.random() * 1800; persist();
    Snd.radio(); let k = 0;
    const next = () => { if (k < SOS_RADIO.length) { say(SOS_RADIO[k++], 'RADIO', 5.5); Snd.radio(); setTimeout(next, 5200); }
      else { say('Nobody should be at Lantern Field. Nobody has a key but you.', '', 5); setTimeout(ask, 4500); } };
    const ask = () => { if (mode !== 'flying' || mission) return;
      dlgShow('MAYDAY · LANTERN FIELD', 'The voice keeps repeating itself, quieter each time.<br><br><b>Contract:</b> fly home and bomb everything on and around the field. Then land and park in the hangar.',
        [{ t: 'Accept: fly home.', f: () => { dlgClose(); const d = Math.hypot(H.x - P.pos.x, H.z - P.pos.z); startMission({ v: 'sos', cat: 'bomb', dest: H, origin: H, dist: d, reward: Math.round(140 + d / 120 + 30 * (save.sosDone || 0)) }, H); say('MAYDAY FROM LANTERN FIELD: bomb everything on and around the field, then park in the hangar.', 'CONTRACT', 6); } },
         { t: 'Decline. Not tonight.', f: () => { dlgClose(); say('You turn the radio down. When you land at Lantern Field later, the strip is empty and the kettle is cold.', '', 6); } }]); };
    next();
    return true;
  }
  function sosLurker(rnd) {
    const g = new THREE.Group(), body = new THREE.Group(), M = new THREE.MeshLambertMaterial({ color: 0xd9d5cc, emissive: 0x24221f, flatShading: true }), D = new THREE.MeshLambertMaterial({ color: 0x8a857c, emissive: 0x141210, flatShading: true });
    const bx = (w, h, d, m, x, y, z, rx, rz, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx || 0, 0, rz || 0); (par || body).add(o); return o; };
    for (const sx of [-1, 1]) { bx(0.22, 1.9, 0.22, M, sx * 0.32, 0.95, 0.15, -0.25, sx * 0.05); bx(0.2, 1.7, 0.2, M, sx * 0.36, 2.3, -0.05, 0.35, 0); }   // Beine, nach hinten geknickt
    bx(0.9, 1.6, 0.5, M, 0, 3.6, -0.45, 0.7, 0);   // Rumpf, nach vorn gebeugt
    for (let k = 0; k < 4; k++) bx(0.95, 0.05, 0.08, D, 0, 3.25 + k * 0.3, -0.25 - k * 0.24, 0.7, 0);   // Rippen
    bx(0.16, 0.6, 0.16, M, 0, 4.25, -1.15, 1.1, 0);   // Hals
    const head = new THREE.Group(); head.position.set(0, 4.35, -1.55); body.add(head);
    bx(0.42, 0.62, 0.48, M, 0, 0, -0.12, 0.3, 0, head); bx(0.3, 0.05, 0.05, D, 0, -0.12, -0.38, 0, 0, head);
    const eM = new THREE.MeshBasicMaterial({ color: 0x9fb4c8, fog: false }); for (const sx of [-1, 1]) bx(0.06, 0.04, 0.02, eM, sx * 0.1, 0.06, -0.37, 0, 0, head);
    const arms = []; for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * 0.55, 4.0, -0.95); body.add(a); bx(0.14, 2.4, 0.14, M, 0, -1.2, 0, 0, 0, a); const fa = bx(0.12, 2.0, 0.12, M, 0, -3.3, 0.05, 0.1, 0, a); for (let f = 0; f < 3; f++) bx(0.035, 0.6, 0.035, D, (f - 1) * 0.06, -4.55, 0.05, 0.2, (f - 1) * 0.15, a); arms.push(a); }
    g.add(body); const sc = 1.25 + rnd * 0.5; g.scale.setScalar(sc);
    const dummy = new THREE.Object3D(); g.userData.lamp = dummy; g.userData.glow = dummy; g.userData.arms = arms; g.userData.head = head; g.userData.body = body;
    return g;
  }
  function sosSetup(o) {
    const ap = o.dest, A = apCtx(ap), L = ap.len || 900, Wd = ap.wid || 40, pts = [];
    for (let i = 0; i < 6; i++) pts.push([(-0.42 + i * 0.17) * L + (Math.random() - 0.5) * 40, (Math.random() - 0.5) * Wd * 0.7]);   // auf der Piste
    for (const s of [-1, 1]) pts.push([s * (L / 2 + 40 + Math.random() * 60), (Math.random() - 0.5) * 60]);   // an den Enden
    const hs = A && A.halls && A.halls.length ? A.halls : null;
    for (let i = 0; pts.length < 11; i++) { if (hs) { const h = hs[i % hs.length]; pts.push([h.x + (Math.random() - 0.5) * h.S.w * 0.7, h.z - h.S.d / 2 - 10 - Math.random() * 14]); } else pts.push([(Math.random() - 0.5) * L * 0.6, Wd + 30 + Math.random() * 40]); }   // vor den Hallentoren
    const door = hs ? [hs[0].x, hs[0].z - hs[0].S.d / 2 - 4] : [0, Wd];
    for (const [lx, lz] of pts) {
      const g = sosLurker(Math.random()), [wx, wz] = apW(ap, lx, lz), y = Math.max(ap.h, World.surfaceAt(wx, wz));
      g.position.set(wx, y, wz); g.rotation.y = Math.random() * 6.28; scene.add(g);
      const [dx, dz] = apW(ap, door[0] + (Math.random() - 0.5) * 20, door[1]);
      mission.targets.push({ mesh: g, hp: 100, alive: true, creature: true, pos: new THREE.Vector3(wx, y + 4, wz), ph: Math.random() * 10, goal: [dx, dz], wait: Math.random() * 6 });
    }
    mission.total = mission.targets.length; mission.center = new THREE.Vector3(ap.x, 0, ap.z); mission.sosT = 30 + Math.random() * 15; mission.sosSeen = false;
  }
  function sosTick(dt) {
    if (!mission) {   // Notruf: nur im Flug, irgendwann nach vielen Minuten in der Luft, weit genug weg von zu Hause
      if (mode !== 'flying' || P.onGround || !started || WT.on) return;
      if (save.sosCd === undefined) save.sosCd = 700 + Math.random() * 1100;
      save.sosCd -= dt; if (save.sosCd > 0) return;
      const H = sosHome(); if (!H) return; const d = Math.hypot(H.x - P.pos.x, H.z - P.pos.z);
      if (d < 5000 || d > 45000) { save.sosCd = 60; return; }
      sosStart(false); return;
    }
    if (!mission.mv.sos) return;
    const ap = mission.dest, dh = Math.hypot(ap.x - P.pos.x, ap.z - P.pos.z);
    if (targetsLeft() > 0 && mode === 'flying') {
      mission.sosT -= dt; if (mission.sosT <= 0 && dh > 1800) { mission.sosT = 28 + Math.random() * 20; say(bagPick('sosMid', SOS_MID), 'RADIO', 5); Snd.radio(); }
      if (!mission.sosSeen && dh < 2600) { mission.sosSeen = true; say('There they are. Pale, and tall, and bent over, all along the strip. Every one of them is facing the hangar.', '', 6); }
    }
    for (const t of mission.targets) {
      if (!t.alive || !t.creature) continue;
      const g = t.mesh, u = g.userData; t.ph += dt;
      const toP = Math.hypot(P.pos.x - g.position.x, P.pos.z - g.position.z), watch = toP < 700 && mode === 'flying';
      let want;
      if (watch) want = Math.atan2(-(P.pos.x - g.position.x), -(P.pos.z - g.position.z));   // sie drehen sich nach dem Flugzeug um
      else { t.wait -= dt; const dx = t.goal[0] - g.position.x, dz = t.goal[1] - g.position.z, dd = Math.hypot(dx, dz);
        want = Math.atan2(-dx, -dz);
        if (t.wait <= 0 && dd > 6) { const sp = 0.9 * dt; g.position.x += dx / dd * sp; g.position.z += dz / dd * sp; g.position.y = Math.max(ap.h, World.surfaceAt(g.position.x, g.position.z)); if (Math.random() < 0.004) t.wait = 2 + Math.random() * 6; } }
      let dy = want - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * Math.min(1, dt * (watch ? 2.5 : 0.6));
      u.head.rotation.x = watch ? -0.5 : 0.1 * Math.sin(t.ph * 0.7); u.head.rotation.z = Math.sin(t.ph * 13) * (Math.random() < 0.02 ? 0.4 : 0.03);   // Zucken
      u.arms[0].rotation.x = 0.15 * Math.sin(t.ph * 0.9); u.arms[1].rotation.x = 0.15 * Math.sin(t.ph * 0.9 + 2);
      u.body.position.y = 0.05 * Math.sin(t.ph * 1.3);
      t.pos.set(g.position.x, g.position.y + 4, g.position.z);
    }
  }
  // die Feder neben dem Funkgerät
  function featherPos(A) {
    for (const id of ['radio', 'board', 'desk']) { const q = (home.zspots || []).find((s) => s.id === id) || A.halls.map((h) => (h.spots || []).find((s) => s.id === id)).find(Boolean); if (q) return [q.x + 0.3, q.z + 0.35, q.sy || 0]; }   // „board“: die Tafel neben dem Funkgerät
    const h = A.halls[0]; return h ? [h.x, h.z, 0] : null;
  }
  function featherMesh() {
    const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.07, 0.06, 0.08, 0.2, 0.025, 0.34); sh.lineTo(-0.02, 0.33); sh.bezierCurveTo(-0.07, 0.2, -0.05, 0.06, 0, 0);
    const m = new THREE.MeshLambertMaterial({ color: 0xf6f6f2, emissive: 0x6a6a68, side: THREE.DoubleSide });
    const v = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), m); v.rotation.x = -Math.PI / 2; g.add(v);
    const q = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.4), m); q.position.set(0, 0.003, -0.17); g.add(q);
    const gl = Models.glowSprite(0xe8f0ff, 0.9); gl.position.y = 0.05; gl.material.opacity = 0.35; g.add(gl);
    g.scale.setScalar(1.6); return g;
  }
  function featherTick(lx, lz) {
    const A = foot.A; if (!A || !A.ap.own) return null;
    if (save.feather !== 1) { if (home.feather) { home.feather.removeFromParent(); home.feather = null; } return null; }
    if (home.feather && home.inner && home.feather.parent !== home.inner) { home.feather.removeFromParent(); home.feather = null; }
    if (!home.feather) { const f = featherPos(A); if (!f) return null; home.feather = featherMesh(); home.featherAt = f; const [wx, wz] = apW(A.ap, f[0], f[1]); let fy = A.ap.h + f[2] + 0.13; { const rc = new THREE.Raycaster(new THREE.Vector3(wx, A.ap.h + f[2] + 2.5, wz), new THREE.Vector3(0, -1, 0), 0, 4); rc.camera = camera; const h = rc.intersectObject(scene, true).find((q) => q.object.visible && !(q.object.material && q.object.material.transparent)); if (h) fy = h.point.y + 0.02; }   // auf den Boden (Dielen) legen
      home.feather.position.set(f[0], fy - A.ap.h, f[1]); home.feather.rotation.y = 0.7; (home.inner || scene).add(home.feather); }
    const f = home.featherAt, d = Math.hypot(f[0] - lx, f[1] - lz);
    return d < 1.8 ? { d, q: { id: 'feather', x: f[0], z: f[1], label: 'pick up the white feather' } } : null;
  }
  function featherTake() {
    msgQ.length = 0; if (home.feather) { home.feather.removeFromParent(); home.feather = null; } save.feather = 2; save.feathers = (save.feathers || 0) + 1; persist(); Snd.click();
    const L = ['A single white feather, next to the radio. Not a speck of soot on it.', 'Can\'t remember leaving that here.', 'The radio is off. The dial is cold. The dust on the switch has not been touched in weeks.', 'You put the feather in your breast pocket. It is warm, the way a cup is warm after someone has held it.'];
    L.forEach((t, i) => setTimeout(() => say(t, i === 1 ? 'YOU' : 'HOME', 5.5), i * 5600));
  }
  function clearMission() {
    woClear();
    if (mission) for (const t of mission.targets) scene.remove(t.mesh);
    while (mGroup.children.length) mGroup.remove(mGroup.children[0]);
    for (const c of crates) scene.remove(c.g); crates.length = 0;
    mission = null;
  }
  const targetsLeft = () => mission ? mission.targets.filter((t) => t.alive).length : 0;
  // Nächstes Ziel des Auftrags: Position, Beschriftung, Hinweis
  function objective() {
    if (!mission) return null;
    const m = mission, P2 = (x, z, h) => new THREE.Vector3(x, h === undefined ? World.heightAt(x, z) + 20 : h, z);
    if (m.ice && save.ice && save.ice.st === 2) return { pos: P2(save.ice.x, save.ice.z), label: 'THE KNOCKING', hint: 'fly low over the lake' };
    if (m.ghost && m.ghost.st !== 'done') { const G = m.ghost; return G.st === 'pick' ? { pos: P2(G.S.x, G.S.z), label: 'THE LIGHTS', hint: 'land at ' + G.S.name } : { pos: P2(G.V.x, G.V.z), label: G.V.name.toUpperCase(), hint: 'fly low over ' + G.V.name }; }
    if (targetsLeft() > 0) { let b = null, bd = 1e9; for (const t of m.targets) if (t.alive) { const d = t.pos.distanceTo(P.pos); if (d < bd) { bd = d; b = t; } } return m.mv.sos ? { pos: b.pos, label: 'ON THE FIELD', hint: 'bomb everything on and around Lantern Field' } : { pos: b.pos, label: 'TARGET', hint: 'destroy the positions' }; }
    if (m.prey && !m.prey.gone) return { pos: P2(m.prey.x, m.prey.z, m.prey.h + 20), label: m.prey.name.toUpperCase(), hint: 'destroy the false airfield' };
    if (m.wps) { const w = m.wps.find((q) => !q.done); if (w) return m.type === 'survey' ? { pos: P2(w.x, w.z), label: 'PHOTOGRAPH ' + w.name.toUpperCase(), hint: 'fly past ' + w.name + ' (' + m.wps.filter((q) => q.done).length + '/' + m.wps.length + ')' } : { pos: P2(w.x, w.z), label: 'BEACON ' + w.name.toUpperCase(), hint: 'fly past the beacon (' + m.wps.filter((q) => q.done).length + '/3)' }; }
    if (m.stops) { const q = m.stops.find((t) => !t.done); if (q) return { pos: P2(q.ap.x, q.ap.z, (q.ap.h || 0) + 20), label: q.ap.name.toUpperCase(), hint: 'touch down at ' + q.ap.name }; }
    if (m.search && !m.search.found) return { pos: P2(m.search.cx, m.search.cz), label: 'SEARCH AREA', hint: 'search low and slow', area: m.search };
    if (m.pick && !m.pick.done) return { pos: P2(m.pick.x, m.pick.z), label: 'SURVIVORS', hint: 'land beside them' };
    if (m.search && m.search.found && m.cat === 'small' && !m.kit) return { pos: P2(m.search.x, m.search.z), label: 'SURVIVORS', hint: 'drop the survival kit (B)', drop: true };
    if (m.visit && !m.visit.done) { const S = m.visit.S, near = Math.hypot(S.x - P.pos.x, S.z - P.pos.z) < 1200; return { pos: P2(S.x, S.z, S.h + 20), label: S.name.toUpperCase(), hint: !near ? 'fly to ' + S.name : foot.on ? (SITE_SPOTS[S.kind].find((q) => q.id === m.visit.act) || {}).label : P.onGround ? 'step outside (O)' : 'land on the strip' }; }
    if (m.drop && !m.drop.done) return { pos: P2(m.drop.x, m.drop.z), label: 'DROP ZONE', hint: 'drop over the cross (B) · crates ' + m.drop.crates, drop: true };
    return { pos: P2(m.dest.x, m.dest.z, (m.dest.h || 0) + 20), label: m.dest.name.toUpperCase(), hint: 'land' };
  }
  function objectivesDone() { const o = objective(); return !!o && o.hint === 'land'; }
  // Kisten am Fallschirm
  const crates = [];
  function dropCrate() {
    const o = objective(); if (!o || !o.drop) return false;
    if (mission.drop && !mission.drop.done && mission.drop.crates <= 0) { say('The hold is empty.', 'SYSTEM', 2); return true; }
    const g = new THREE.Group(), L = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), L(0x7a5a3a)));
    const ch = new THREE.Mesh(new THREE.SphereGeometry(4, 8, 4, 0, 6.28, 0, 1.4), L(0xe8e2d8)); ch.position.y = 7; ch.visible = false; g.add(ch);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 6.5, 0.05), L(0x333333)); l.position.set(sx * 1.6, 3.8, sz * 1.6); l.rotation.set(sz * 0.3, 0, -sx * 0.3); l.visible = false; ch.userData.lines = (ch.userData.lines || []).concat(l); g.add(l); }
    g.position.copy(P.pos).y -= 3; scene.add(g);
    crates.push({ g, ch, vel: P.vel.clone().multiplyScalar(0.85), t: 0, kit: !(mission.drop && !mission.drop.done) });
    if (mission.drop && !mission.drop.done) mission.drop.crates--;
    Snd.click();
    return true;
  }
  let flareFx = null;
  function updateMission(dt) {
    sosTick(dt); sqTick(dt); callTick(dt); woTick(dt);
    for (let i = crates.length - 1; i >= 0; i--) {
      const c = crates[i]; c.t += dt;
      const open = c.t > 1.4; c.ch.visible = open; for (const l of c.ch.userData.lines) l.visible = open;
      c.vel.y -= 9.8 * dt; if (open) { c.vel.y = Math.max(c.vel.y, -6.5); c.vel.x *= 1 - Math.min(1, 1.2 * dt); c.vel.z *= 1 - Math.min(1, 1.2 * dt); }
      c.g.position.addScaledVector(c.vel, dt); c.g.rotation.y += dt * 0.3;
      const gh = World.surfaceAt(c.g.position.x, c.g.position.z);
      if (c.g.position.y < gh + 0.6) {
        c.g.position.y = gh + 0.6; c.ch.visible = false; for (const l of c.ch.userData.lines) l.visible = false;
        crates.splice(i, 1); mGroup.add(c.g);
        if (!mission) continue;
        if (c.kit && mission.search) { const d = Math.hypot(c.g.position.x - mission.search.x, c.g.position.z - mission.search.z); if (d < 260) { mission.kit = true; say('They have the kit. One of them is waving both arms. ' + (d < 80 ? 'It landed right beside the tent.' : 'They are walking over to it.') + ' Land at ' + mission.dest.name + '.', 'RADIO', 7); Snd.coin(); } else say('The kit landed ' + Math.round(d) + ' m away. Too far to walk in this. Come round again.', 'RADIO', 5); continue; }
        if (mission.drop && !mission.drop.done) {
          const d = Math.hypot(c.g.position.x - mission.drop.x, c.g.position.z - mission.drop.z);
          if (d < 190) { mission.drop.done = true; say(['Crates down at ' + mission.drop.name + '. They are already pulling them in on sleds.', 'Right on the cross. Someone down there is ringing a bell for you.', 'Down safe. The children are out on the snow, waving their scarves.'][Math.floor(Math.random() * 3)] + ' Land at ' + mission.dest.name + '.', 'RADIO', 7); Snd.coin(); }
          else if (mission.drop.crates > 0) say('Crate down ' + Math.round(d) + ' m off the cross. They will dig for it. Try again, ' + mission.drop.crates + ' left.', 'RADIO', 5);
          else { mission.drop.done = true; say('Last crate down, far from the cross. They will find it. They always do. Land at ' + mission.dest.name + '.', 'RADIO', 6); }
        }
      }
    }
    if (flareFx) { flareFx.t += dt; flareFx.s.position.y += dt * 40 * Math.max(0, 1 - flareFx.t / 4); flareFx.s.material.opacity = Math.max(0, 1 - Math.max(0, flareFx.t - 5) / 4); if (flareFx.t > 9) { mGroup.remove(flareFx.s); flareFx = null; } }
    if (!mission || mode !== 'flying') return;
    const m = mission, px = P.pos.x, pz = P.pos.z, agl = P.pos.y - World.surfaceAt(px, pz);
    if (m.stops) { const q = m.stops.find((t) => !t.done); if (q && P.onGround && Math.hypot(q.ap.x - px, q.ap.z - pz) < (q.ap.len || 1000) / 2 + 250) { q.done = true; Snd.coin(); const nx = m.stops.find((t) => !t.done); say('Touched down at ' + q.ap.name + '. ' + (m.type === 'nightmail' ? 'Two sacks off, one on. ' : 'A handshake through the window. ') + (nx ? 'Next: ' + nx.ap.name + '.' : 'On to ' + m.dest.name + '.'), 'LOGBOOK', 5); } }
    if (m.wps && m.type === 'survey') for (const w of m.wps) if (!w.done && Math.hypot(w.x - px, w.z - pz) < 900) { w.done = true; Snd.click(); const n = m.wps.filter((q) => q.done).length; say('Shutter. ' + w.name + ' on film' + (n < m.wps.length ? '. ' + (m.wps.length - n) + ' to go.' : '. That is the whole roll. Land at ' + m.dest.name + '.'), 'CAMERA', 4); }
    if (m.wps && m.type !== 'survey') for (const w of m.wps) if (!w.done && Math.hypot(w.x - px, w.z - pz) < 700) {
      w.done = true; const n = m.wps.filter((q) => q.done).length;
      say(n < 3 ? 'Beacon at ' + w.name + ': ' + ['burning steady.', 'burning. Someone has stacked fresh wood beside it.', 'low, but alive. They will feed it tonight.'][n % 3] : 'All three beacons burning. That is three more nights of finding the way home. Land at ' + m.dest.name + '.', 'RADIO', 6);
    }
    if (m.search && !m.search.found && Math.hypot(m.search.x - px, m.search.z - pz) < 420 && agl < 380) {
      m.search.found = true; Snd.coin();
      const s = Models.glowSprite(0xff3a2a, 60); s.position.set(m.search.x, World.heightAt(m.search.x, m.search.z) + 4, m.search.z); mGroup.add(s); flareFx = { s, t: 0 };
      say(m.pick ? 'A red flare! There they are, beside the tent. Set down next to them.' : 'A red flare! Three of them, beside a tent. Drop the survival kit (B).', 'RADIO', 6);
    }
    if (m.pick && !m.pick.done && P.onGround && P.speed < 3 && Math.hypot(m.pick.x - px, m.pick.z - pz) < 160) {
      m.pick.done = true; if (m.site) m.site.visible = false;
      say('They climb in, stiff with cold. One of them grips your shoulder and does not say anything. Take them to ' + m.dest.name + '.', 'PASSENGER', 7);
    }
    if (m.prey && m.prey.gone && !m.preyDone) { m.preyDone = true; say('The false lights are gone. Land at ' + m.dest.name + '.', 'RADIO', 5); }
  }

  /* ================= Logbuch: Entdeckungen ================= */
  const DISC_SEA = {
    shelf: { station: 'Halden Shelf. A research hut on the ice, one window still lit. The logbook inside stops on the day the sun went out, in the middle of a sentence.', whale: 'The Long Table. Something enormous died here once. The ice keeps its bones the way a museum keeps a secret.', plane: 'Cradle Ice. A seaplane rests on the shelf, door open, nothing broken. Whoever flew it walked away. There are no footprints.' },
    wreck: ['A freighter, half sunk, rusting into the colour of the sky. Its last manifest lists a single item: lamps.', 'A trawler on its side. Its nets are still out, frozen stiff, as if it meant to finish the catch.', 'A ferry. The lifeboats are all gone. That is a good sign. Probably.', 'A coaster with its bow torn open. Inside, crates of tinned peaches, perfectly preserved. The gulls have not figured out tins.', 'A cargo ship painted the colour of a war. Nobody remembers which one.', 'A small tanker, listing. Someone painted HELP on the hull, and later, in another hand, THANK YOU.', 'A tug, still roped to nothing.'],
    ghost: 'A ship under green lanterns. It is on no chart and in no registry, and when you come close, it is not there at all.',
    frozen: 'Frozen into the pack ice with its anchor down and its lights out. It is waiting for a spring that is very late.',
    sub: 'A submarine, conning tower rusted open. No flag, no number. From a war that should have ended a long time ago.',
    bell: 'Old Ennis. A whole village went under the sea here, long before the dark. Only the bell tower still stands. On calm nights, people swear it rings.',
    raft: 'A raft of lanterns, drifting. On the coast, people set one out for everyone they have lost. There are a lot of lanterns.',
    berg: 'Icebergs. Older than every village on this coast. They do not care that the sun has gone out.'
  };
  const SITE_DISC = {
    station: 'A weather station on a bare ridge. The anemometer still spins and the mast light still blinks. The last keeper left in a hurry and left the kettle on the stove. There is a strip and a small parking apron. You could land.',
    array: 'Nine dishes in a snowfield, all turned to the same empty patch of sky. Every few minutes they move, together, very slightly. Some of them are the size of a hill. The bunker light is on. There is a strip beside it.',
    chapel: 'A wooden chapel with nobody left to pray in it, and a churchyard with more names than the nearest village ever had. There is a strip beside it, swept by somebody.',
    boneyard: 'Where aircraft came to be taken apart. Rows of them, wingless, sinking into the snow. Floodlights burn over the whole field, and the workshop still has its stove lit. There is a strip.',
    stones: 'A ring of standing stones around a frozen pool. Older than the villages, older than the roads. Someone keeps the braziers lit. There is no strip. Only a helicopter or the airship can set down here.',
    radar: 'A wall of steel, nearly a kilometre and a half long and higher than any tower in the north. Thousands of antennas, all facing the same dark horizon. It was built to hear something coming from very far away. The lights in the control house are on. There is a strip.',
    fair: 'A travelling fair that stopped travelling. The wheel, the carousel, the stalls, all frozen where they stood. A lamp burns in the showman\'s wagon. There is no strip. Only a helicopter or the airship can set down here.'
  };
  let discT = 2;
  /* ================= Neue Orte: Banner wie ein Stempel im Logbuch, dazu je Ort ein eigener Kommentar oder ein Funkspruch ================= */
  function discBanner(name, kind) {
    let d = $('discBanner'); if (!d) { d = document.createElement('div'); d.id = 'discBanner'; document.body.appendChild(d); }
    d.innerHTML = '<small>' + (kind || 'LOCATION DISCOVERED') + '</small><b>' + esc(name).toUpperCase() + '</b>'; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
    Snd.ping && Snd.ping(); clearTimeout(d._t); d._t = setTimeout(() => d.classList.remove('on'), 4200);
  }
  // Eigene Kommentare (Erzähler) oder Funksprüche, wenn man einem Ort zum ersten Mal nahe kommt. Weitere Orte folgen.
  const PLACES = {
    'Birchholm': { say: 'Down there is Birchholm. They got lucky: their sawmill keeps them warm. That, and the unbreakable spirit of a few lumberjacks.' },
    'Kettle Hollow': { say: 'Kettle Hollow. The place has got a lovely little church.' },
    'Saltmere': { radio: 'JACK', lines: ['Hey, you up there. I know your plane. You are the one who bought the airfield, right? Good luck to you.', 'I am Jack. Come over for a beer once you touch down, eh?'],
      after: () => { const J = save.jack = save.jack || {}; if (!J.st) { J.st = 1; persist(); } } }
  };
  function placeEvent(name) {
    const E = PLACES[name]; if (!E) return false;
    if (E.say) setTimeout(() => say(E.say, '', 8), 600);
    if (E.radio) { setTimeout(() => { Snd.radio(); E.lines.forEach((l, i) => say(l, E.radio, 6, i === E.lines.length - 1 ? E.after : null)); }, 1500); }
    return true;
  }
  function discover(id, title, text) {
    if (save.disc[id]) return; save.disc[id] = 1; save.coins += 3; persist(); updateCoins(); Snd.coin();
    say('<b>LOGBOOK · ' + title.toUpperCase() + '</b><br>' + text + ' <span style="color:#f1d36a">+3</span>', 'LOGBOOK', 9);
  }
  function updateDiscover(dt) {
    discT -= dt; if (discT > 0 || mode !== 'flying') return; discT = 1.2;
    const x = P.pos.x, z = P.pos.z, d = (a) => Math.hypot(a.x - x, a.z - z);
    for (const p of World.POI) {
      if (p.kind === 'buoy' || d(p) > p.r + 650) continue;
      if (p.kind === 'berg') { const k = 'berg:' + p.id; if (!save.disc[k]) { if (!Object.keys(save.disc).some((q) => q.indexOf('berg:') === 0)) discover(k, 'Icebergs', DISC_SEA.berg); else { save.disc[k] = 1; persist(); } } continue; }
      const txt = p.kind === 'shelf' ? DISC_SEA.shelf[p.top] : p.kind === 'wreck' ? DISC_SEA.wreck[World.POI.filter((q) => q.kind === 'wreck').indexOf(p) % 7] : DISC_SEA[p.kind];
      discover(p.id, p.name || p.kind, txt);
    }
    for (const S of World.SETTLE) {
      if (d(S) > 1300) continue;
      const lf = S.ap ? 'Its lifeline is the airfield at ' + S.ap.name + '.' : 'No runway, no road. Only the sky reaches it.';
      const t = S.kind === 'village' ? 'Smoke from the chimneys, a lamp in every second window. ' + lf : S.kind === 'hamlet' ? 'A handful of houses, holding on. ' + lf : S.kind === 'camp' ? 'Tents, a snowcat and a fire. People who would not leave their land. ' + lf
        : S.survivors ? 'Buried to the roof ridges. One chimney still smokes. Someone is down there, keeping warm.' : 'Buried. No smoke, no light. The snow came in a single night.';
      if (PLACES[S.name]) { if (!save.disc['S:' + S.name]) { save.disc['S:' + S.name] = 1; save.coins += 3; persist(); updateCoins(); placeEvent(S.name); } continue; }
      discover('S:' + S.name, S.name, t);
    }
    { const nk = dayCycle().k < 0.5; for (const S of World.SITES) { S.fx.night = nk; if (d(S) < 1600) discover('site:' + S.kind, S.name, SITE_DISC[S.kind]); } }
    const RF = World.REFINERY; if (d(RF) < 2500) discover('refinery', 'Lastwell Refinery', 'The last bastion. Its flare is the brightest light on the coast. Without Lastwell the aircraft fall silent, and the towns go cold.');
    if (d(World.PLATFORM) < 2500) discover('platform', 'The Oil Platform', 'Crude from under the sea, pumped by a crew who have not seen land in months. The reason anything still flies.');
    const D = World.RIVER.dam; if (D && d(D) < 1800) discover('dam', 'The Dam', 'Forty metres of concrete and two turbines. Six villages have light because a handful of people refuse to leave this wall.');
    if (d(World.Q) < 4500) discover('quarry', 'The Quarry', 'A hole big enough to lose a mountain in. The machines never stopped digging, even after the sun went out. Nobody remembers telling them to.');
    if (d(World.LIGHTHOUSE) < 2500) discover('lighthouse', 'The Lighthouse', 'Still turning. The keeper says there is nothing out there to warn any more. He keeps it turning anyway.');
    if (!save.disc.hwy) { const q = World.segQuery(x, z); if (q && q.type === 'hwy' && q.d < 80 && P.pos.y - World.surfaceAt(x, z) < 400) discover('hwy', 'The Old Highways', 'Routes 4 and 9 lie under metres of snow. The cars are still down there, nose to tail, as if everyone had left at once. Nobody has dug them out. Nobody needs to go that far any more.'); }
  }
  const THANKS = {
    phantom: ['Somewhere above the veil, four engines that do not need fuel any more.', 'The seer will say they are quiet now. She will be right.'],
    sos: ['The field is quiet. The snow is already filling the craters.', 'Nobody answers on the field frequency now. Nobody should.'],
    ferry: ['The passengers hug the ground crew as if they had known them for years.', 'Someone presses a jar of cloudberry jam into your hands. It is not a request.'],
    doctor: ['The doctor is halfway to the fever ward before the propeller has stopped.', 'The doctor tips her hat. "Same time next week, if the sky allows."'],
    evac: ['The children are asleep before they reach the stove.', 'A mother counts her children twice, then a third time, and then she laughs.'],
    crew: ['The tired shift boards in silence, every one of them nodding to you on the way past.', 'The old crew leaves a thermos of coffee on your seat. It is still hot.'],
    rescue: ['They will lose two toes between them. They will keep everything else. That is a very good night.', 'One of them comes back an hour later with a carved wooden bird. For the dashboard, he says.'],
    mail: ['The postmistress sorts the letters into a hundred small piles. Some of the piles are very small.', 'Somebody reads a letter right there on the apron, and sits down in the snow, and smiles.'],
    medicine: ['The nurse signs for the box with frozen fingers and a very steady hand.', 'Tonight, somebody\'s fever will break.'],
    drop: ['Over the radio, a child says thank you, very formally, and then giggles.', 'They send word that the bread oven is lit again.'],
    search: ['All three hunters are alive. Their dogs, too.', 'The search parties come home. Lamps are put out one by one along the ridge.'],
    beacons: ['The beacon keepers sleep a little easier knowing someone checked.', 'Three fires on three hills. Tonight nobody will fly blind.'],
    fuel: ['The drums are rolled away to the boiler house. The windows of the town grow warm again.', 'Tonight the hospital runs its heaters on full.'],
    drums: ['The refinery foreman raps each drum with his knuckles and grins. "Good. Good. Good."', 'The flare stack burns a little brighter tonight. Probably just the wind.'],
    damparts: ['By evening the turbine hums again. Six villages get their lights back.', 'The dam crew sends a crate of smoked fish to the hangar. Nobody knows where they keep finding fish.'],
    stores: ['Flour, lamp oil, seed potatoes. In spring, if spring comes, there will be planting.', 'The village elder salutes your aircraft from the edge of the drop zone.'],
    platform: ['The pumps start with a groan. Somewhere behind you, the flare climbs higher.', 'The platform crew writes your call sign on the helideck in yellow paint.'],
    echo: ['The old guns are quiet again. For now. They are always quiet only for now.', 'Nobody in ' + 'the valley' + ' knows whose war it was. Nobody wants to know.'],
    hunt: ['The false airfield is ash. Somewhere, a real runway seems to sigh with relief.', 'The ground crew paints a small mark on your fuselage. It is not a kill mark. It is a warning mark.'],
    logs: ['The meteorologist turns the pages very carefully, as if they might still be warm.', 'Forty years of weather go into a dry cupboard. Someone will read them. Someone always does.'],
    reels: ['They thread the first reel and turn the volume all the way up. Nothing. Then they turn it up further.', 'The reels are locked in a drawer. The key is kept by someone who does not sleep well.'],
    candles: ['From the tower, on a clear night, somebody swears they can see a light where Saint Aud stands.', 'The old woman who asked for the candles says nothing at all. She holds your hand for a while.'],
    salvage: ['The mechanics unpack the crate like it is Christmas.', 'Two aircraft that were grounded will fly again by the end of the week.'],
    woodpecker: ['That night the radios are quiet. People in town sit up late, listening to the quiet.', 'The radio operator thanks you, then admits she misses the tapping a little. It was company.'],
    genpart: ['The old showman listens to your story twice, and then once more.', '"The wheel is turning?" he asks. You nod. He goes outside and stands in the snow for a long time.'],
    bury: ['The trenches are under the snow again. The snow is good at that.', 'Something in the ground stopped singing.']
  };
  function thanks(m) { return pickOne(THANKS[m.type] || ['Thank you.']); }
  /* ================= Menü ================= */
  let menuTab = 'jobs', menuAp = null, menuNote = '';
  let menuHJ = false;
  function openMenu(ap, note) { menuAp = ap; menuNote = note || ''; $('menu').classList.remove('hidden'); renderMenu(); }
  function closeMenu() { $('menu').classList.add('hidden'); $('menu').classList.remove('hv'); document.body.classList.remove('hv'); }

  /* ----- Hangar-Ansicht (3D) ----- */
  const hangar = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(40, 1, 0.5, 600), group: null, key: null, model: null, t: 0, deck: null, plate: null, rim: null, camD: 0, camTD: 47, camY: 6.5, ring: [], dust: null, snow: null, shadow: null, sign: null, signFor: '' };
  (function initHangar() {
    const sc = hangar.scene; sc.background = new THREE.Color(0x06080c); sc.fog = new THREE.Fog(0x0a0d12, 80, 230);
    // Licht: wenig Grundlicht, warme Lampe über der Drehscheibe, kaltes Nachtlicht durchs Tor
    sc.add(new THREE.HemisphereLight(0x8494aa, 0x3a3128, 0.8));
    const coldL = new THREE.DirectionalLight(0x7f9fd0, 0.55); coldL.position.set(-10, 30, -90); sc.add(coldL);
    const fillL = new THREE.DirectionalLight(0xffd8ac, 0.6); fillL.position.set(45, 26, 60); sc.add(fillL);
    const spot = new THREE.SpotLight(0xffd9a6, 2.1, 0, 0.62, 0.55, 0); spot.position.set(0, 47, 6); spot.target.position.set(0, 0, 0); sc.add(spot, spot.target);
    const canvasTex = (w, h, draw, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return t; };
    const radial = (inner, outer) => canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const lam = (c, map) => new THREE.MeshLambertMaterial({ color: c, map: map || null, flatShading: true });
    const basic = (c) => new THREE.MeshBasicMaterial({ color: c });
    const add = (g, m, x, y, z, par) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); (par || sc).add(o); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
    // Betonboden: Platten, Fugen, Ölflecken
    const floorTex = canvasTex(256, 256, (g) => {
      g.fillStyle = '#3a3f45'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) { const v = 52 + Math.random() * 16; g.fillStyle = 'rgb(' + v + ',' + (v + 4) + ',' + (v + 9) + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
      for (let i = 0; i < 4; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 10 + Math.random() * 22, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(14,14,16,.55)'); gr.addColorStop(1, 'rgba(14,14,16,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.fillStyle = '#272b30'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256); g.fillRect(0, 128, 256, 1); g.fillRect(128, 0, 1, 256);
    }, 9, 9);
    const floor = add(new THREE.PlaneGeometry(300, 300), lam(0xc8ccd2, floorTex), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
    // Wellblech
    const ribTex = (base, dark) => canvasTex(32, 8, (g) => { for (let x = 0; x < 32; x++) { const k = 0.5 + 0.5 * Math.cos(x / 32 * Math.PI * 4); g.fillStyle = k > 0.75 ? base : k > 0.3 ? dark : '#1a1e23'; g.fillRect(x, 0, 1, 8); } });
    const wallM = (rx) => lam(0x9aa3ad, ribTex('#4a535c', '#3a424a')).clone();
    const wm = (w, h) => { const m = lam(0x9aa3ad, ribTex('#4a535c', '#3a424a')); m.map.repeat.set(w / 4, 1); return m; };
    const W = 78, D = 75, WH = 40;
    box(2, WH, D * 2, wm(150, WH), -W, WH / 2, 0); box(2, WH, D * 2, wm(150, WH), W, WH / 2, 0);
    // Rückwand mit großem offenem Tor
    const DW = 38, DH = 30;
    box(W - DW, WH, 2, wm(W - DW, WH), -(W + DW) / 2, WH / 2, -D); box(W - DW, WH, 2, wm(W - DW, WH), (W + DW) / 2, WH / 2, -D);
    box(DW * 2, WH - DH, 2, wm(DW * 2, WH - DH), 0, DH + (WH - DH) / 2, -D);
    box(DW * 2 + 2, 1.6, 2.6, lam(0x2b2f33), 0, DH, -D + 0.6);                       // Torsturz
    for (const sx of [-1, 1]) { const p = box(DW * 0.9, DH - 0.5, 1.4, wm(DW, DH), sx * (DW + DW * 0.45 - 2), DH / 2, -D + 2.2); p.material.color.setHex(0x86909a); }   // zur Seite geschobene Torflügel
    box(DW * 2, 0.4, 1.2, lam(0x55585a), 0, 0.2, -D + 0.6);                          // Torschiene
    // Draußen: Nacht, Schnee, Pistenlichter
    const sky = add(new THREE.PlaneGeometry(260, 120), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(4, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#04060b'); gr.addColorStop(0.65, '#0e1624'); gr.addColorStop(1, '#2a3446'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); }) }), 0, 50, -200);
    const snowG = add(new THREE.PlaneGeometry(260, 130), lam(0xb8c6dc), 0, 0.02, -138); snowG.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 14; i++) for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.35, 6, 4), basic(i % 4 === 0 ? 0xff6a3a : 0xe8eef8), sx * 9, 0.4, -82 - i * 8);
    add(new THREE.SphereGeometry(0.6, 6, 4), basic(0xff3020), 70, 24, -196);         // ferne Warnleuchte
    { const n = 220, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 36; pos[i * 3 + 2] = -77 - Math.random() * 30; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      hangar.snow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe8f6, size: 0.32, transparent: true, opacity: 0.7, depthWrite: false })); sc.add(hangar.snow); }
    // Gewölbtes Dach mit Stahlbögen
    { const roof = new THREE.CylinderGeometry(1, 1, D * 2, 28, 1, true, -Math.PI / 2, Math.PI); roof.rotateX(-Math.PI / 2);
      const rm = add(roof, new THREE.MeshLambertMaterial({ color: 0x1d2228, side: THREE.BackSide }), 0, WH, 0); rm.scale.set(W, 20, 1);
      const gable = add(new THREE.CircleGeometry(1, 28, 0, Math.PI), wm(W * 2, 20), 0, WH, -D); gable.scale.set(W, 20, 1);   // Giebel über der Rückwand
      const steel = lam(0x5a4a3c);
      for (let z = -D + 8; z <= D - 8; z += 21) {
        const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * (W - 1), WH + Math.sin(a) * 19, z)); }
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.7, 4), steel, 0, 0, 0);
        const pin = pts.map((p) => new THREE.Vector3(p.x * 0.93, WH - 3 + (p.y - WH) * 0.93, z));
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pin), 24, 0.45, 4), steel, 0, 0, 0);
        for (let i = 0; i < 24; i += 2) { const a = pts[i], bb = pin[i + 1], mid = a.clone().add(bb).multiplyScalar(0.5), len = a.distanceTo(bb); const st = box(0.35, len, 0.35, steel, mid.x, mid.y, mid.z); st.lookAt(bb); st.rotateX(Math.PI / 2); }
        box(1.2, WH, 1.2, steel, -W + 1.6, WH / 2, z); box(1.2, WH, 1.2, steel, W - 1.6, WH / 2, z);   // Stützen
      }
    }
    // Lampen: Schirm, Glühbirne, Lichtkegel, Lichtpfütze
    const pool = radial('rgba(255,214,160,.55)', 'rgba(255,214,160,0)'), beamTex = canvasTex(4, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,220,170,.0)'); gr.addColorStop(0.15, 'rgba(255,220,170,.5)'); gr.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); });
    const lamp = (x, z, y, r, strong) => {
      box(0.15, 60 - y, 0.15, basic(0x111111), x, y + (60 - y) / 2, z);
      add(new THREE.ConeGeometry(2.4, 2, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x3c4a3a, side: THREE.DoubleSide }), x, y + 0.6, z);
      add(new THREE.SphereGeometry(0.75, 8, 6), basic(0xfff1d6), x, y - 0.2, z);
      const beam = add(new THREE.ConeGeometry(r, y, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: strong ? 0.16 : 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), x, y / 2, z);
      const pl = add(new THREE.PlaneGeometry(r * 2.6, r * 2.6), new THREE.MeshBasicMaterial({ map: pool, transparent: true, opacity: strong ? 1 : 0.6, blending: THREE.AdditiveBlending, depthWrite: false }), x, 0.08, z); pl.rotation.x = -Math.PI / 2;
    };
    lamp(0, 3, 44, 17, true); lamp(-46, -40, 38, 9); lamp(46, -40, 38, 9); lamp(-50, 30, 38, 9);
    // Staub im Licht
    { const n = 120, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 13, y = Math.random() * 40; pos[i * 3] = Math.cos(a) * r * (1 - y / 52); pos[i * 3 + 1] = y; pos[i * 3 + 2] = 3 + Math.sin(a) * r * (1 - y / 52); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      hangar.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xb08a5c, size: 0.12, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); sc.add(hangar.dust); }
    // Drehscheibe mit Warnstreifen und Randlichtern
    const iDeck = sc.children.length;
    const deck = new THREE.Group(); sc.add(deck); hangar.deck = deck;
    const plate = new THREE.Group(); deck.add(plate); hangar.plate = plate;
    add(new THREE.CylinderGeometry(15, 15.6, 0.6, 40), lam(0x30373e), 0, 0.3, 0, plate);
    for (let i = 0; i < 8; i++) { const r = box(29, 0.02, 0.25, basic(0x22272c), 0, 0.605, 0, plate); r.rotation.y = i / 8 * Math.PI; }
    const hz = hangar.rim = add(new THREE.RingGeometry(15.7, 17.4, 48), new THREE.MeshLambertMaterial({ map: canvasTex(64, 8, (g) => { for (let x = -8; x < 64; x += 8) { g.fillStyle = '#d9b02a'; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 4, 0); g.lineTo(x + 8, 0); g.lineTo(x + 4, 8); g.fill(); } }, 12, 1) }), 0, 0.06, 0); hz.rotation.x = -Math.PI / 2;
    { const glowT = radial('rgba(255,190,110,1)', 'rgba(255,150,60,0)'), lensG = new THREE.CylinderGeometry(0.18, 0.18, 0.04, 8), glowG = new THREE.PlaneGeometry(1.5, 1.5);
      for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, x = Math.cos(a) * 14.3, z = Math.sin(a) * 14.3;
        const ln = add(lensG, basic(0xffd7a0), x, 0.62, z, deck); ln.userData.a = a;
        const g = add(glowG, new THREE.MeshBasicMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), x, 0.62, z, deck); g.rotation.x = -Math.PI / 2; g.userData.a = a; g.userData.lens = ln; hangar.ring.push(g); } }
    hangar.shadow = add(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial('rgba(0,0,0,.7)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0.68, 0, deck); hangar.shadow.rotation.x = -Math.PI / 2;
    const iMark = sc.children.length;
    // Bodenmarkierungen: Rollinie zum Tor, Parkrahmen
    const yel = new THREE.MeshLambertMaterial({ color: 0xc9a52c });
    box(1.1, 0.05, D - 18, yel, 0, 0.04, -D / 2 - 9);
    for (const sx of [-1, 1]) { box(0.8, 0.05, 60, yel, sx * 30, 0.04, 0); box(8, 0.05, 0.8, yel, sx * 26, 0.04, 30); box(8, 0.05, 0.8, yel, sx * 26, 0.04, -30); }
    // Einrichtung
    const iProps = sc.children.length;
    const wood = lam(0x6b5236), red = lam(0x8a2a22), olive = lam(0x3c4630), dark = lam(0x2a2e33), metal = lam(0x6c737a);
    box(16, 1, 5, wood, -W + 5, 6.5, -24); box(16, 6, 0.6, dark, -W + 5, 3.5, -26.2); box(0.6, 6, 4.4, dark, -W + 12.5, 3.5, -24); box(0.6, 6, 4.4, dark, -W - 2.5 + 5, 3.5, -24);   // Werkbank
    box(10, 8, 0.3, lam(0x3a3f2c), -W + 1.3, 14, -24).rotation.y = Math.PI / 2;                       // Lochwand
    for (let i = 0; i < 6; i++) box(0.3, 0.4 + Math.random() * 2.2, 0.3, metal, -W + 1.6, 13 + Math.random() * 3, -28 + i * 1.6);
    box(4, 10, 3, red, -W + 4, 5, -12); for (let i = 0; i < 5; i++) box(3.6, 0.15, 0.2, basic(0x2a1512), -W + 4, 2 + i * 1.8, -10.4);   // Werkzeugschrank
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(2.1, 0.9, 6, 12), lam(0x18191b), -W + 6, 0.9 + i * 1.75, 10).rotation.x = Math.PI / 2;   // Reifenstapel
    for (let i = 0; i < 3; i++) box(6, 6, 6, wood, -W + 6 + (i % 2) * 2, 3 + Math.floor(i / 2) * 6, 22 + (i % 2) * 7);   // Kisten
    for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(1.9, 1.9, 4.4, 10), i % 3 === 0 ? red : i % 3 === 1 ? olive : lam(0x2e4560), 30 + (i % 4) * 4.4, 2.2, -64 + Math.floor(i / 4) * 4.4);   // Fässer
    { const L = new THREE.Group(); L.position.set(22, 0, -50); L.rotation.y = 0.5; sc.add(L);          // Leiter
      for (const sx of [-1.4, 1.4]) { const r1 = box(0.4, 18, 0.4, metal, sx, 8.6, -2, L); r1.rotation.x = 0.22; const r2 = box(0.4, 18, 0.4, metal, sx, 8.6, 2, L); r2.rotation.x = -0.22; }
      for (let i = 1; i < 7; i++) box(3, 0.3, 0.6, metal, 0, i * 2.4, -2 + i * 0.12 - 0.4, L); }
    { const cart = new THREE.Group(); cart.position.set(52, 0, 18); cart.rotation.y = -0.6; sc.add(cart);  // Tankwagen
      add(new THREE.CylinderGeometry(3.2, 3.2, 12, 12), lam(0xb08a2c), 0, 5, 0, cart).rotation.z = Math.PI / 2; box(13, 1, 6, dark, 0, 1.8, 0, cart);
      for (const sx of [-4, 4]) for (const sz of [-2.8, 2.8]) add(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 10), lam(0x151515), sx, 1.2, sz, cart).rotation.x = Math.PI / 2; }
    box(1.6, 3.2, 1.6, red, -W + 2.5, 1.6, 2); box(2.2, 1.4, 0.1, basic(0xd8d0c0), -W + 1.2, 9, 2).rotation.y = Math.PI / 2;   // Feuerlöscher + Schild
    const iPropsEnd = sc.children.length;
    // Schild über dem Tor: Hallennummer + Flughafen
    { const c = document.createElement('canvas'); c.width = 256; c.height = 48; hangar.signCv = c; hangar.signTex = new THREE.CanvasTexture(c); hangar.signTex.magFilter = THREE.NearestFilter;
      hangar.sign = add(new THREE.PlaneGeometry(48, 9), new THREE.MeshBasicMaterial({ map: hangar.signTex, transparent: true }), 0, DH + 5.6, -D + 1.3); }
    box(1.2, 1.2, 0.6, basic(0xff3a20), -DW - 3, DH - 2, -D + 1.4); box(1.2, 1.2, 0.6, basic(0xff3a20), DW + 3, DH - 2, -D + 1.4);   // Torwarnlichter
    // Maßstab: Flugzeuge in echter Größe (1:1 zur Welt). Die Halle ist so groß, dass auch der Leviathan
    // auf der Drehscheibe Platz hat; die Einrichtung bleibt menschengroß.
    const HF = 1.55, PF = 0.7, hall = new THREE.Group(); hall.scale.setScalar(HF);
    sc.children.slice().forEach((o, i) => {
      if (o === deck || o === hz || (i > iDeck && i < iMark)) return;
      if (i >= iProps && i < iPropsEnd) { o.position.x *= HF; o.position.z *= HF; o.position.y *= PF; o.scale.multiplyScalar(PF); return; }
      hall.add(o);
    });
    sc.add(hall);
  })();
  function hangarSign(name) {
    if (hangar.signFor === name) return; hangar.signFor = name;
    const g = hangar.signCv.getContext('2d'); g.clearRect(0, 0, 256, 48);
    g.fillStyle = '#c9a52c'; g.font = 'bold 22px "Courier New",monospace'; g.textAlign = 'center'; g.fillText('HANGAR 2', 128, 21);
    g.fillStyle = '#9aa3ad'; g.font = 'bold 13px "Courier New",monospace'; g.fillText(name.toUpperCase().split('').join(' '), 128, 40);
    hangar.signTex.needsUpdate = true;
  }
  function hangarShow(key) {
    if (menuAp) hangarSign(menuAp.name);
    if (hangar.key === key && hangar.group) return;
    hangar.key = key; if (hangar.group) hangar.deck.remove(hangar.group);
    const m = mkPlane(key);
    m.group.position.set(0, 0.6 + m.gearY, 0);
    if (m.gunners) m.gunners.visible = eff(key).gunners > 0;
    const holder = new THREE.Group(); holder.add(m.group); hangar.deck.add(holder); hangar.group = holder; hangar.model = m;
    const bb = new THREE.Box3().setFromObject(m.group), sz = bb.getSize(new THREE.Vector3());
    hangar.shadow.scale.set(sz.x * 1.15, sz.z * 1.15, 1);
    const rb = Math.hypot(sz.x, sz.z) / 2, ps = Math.max(1, rb * 0.82 / 14.2);
    hangar.plate.scale.set(ps, 1, ps);
    for (const g of hangar.ring) { const r = 14.3 * ps; g.position.x = g.userData.lens.position.x = Math.cos(g.userData.a) * r; g.position.z = g.userData.lens.position.z = Math.sin(g.userData.a) * r; }
    if (hangar.rimPs !== ps) { hangar.rimPs = ps; const rim = hangar.rim; rim.geometry.dispose(); rim.geometry = new THREE.RingGeometry(15.6 * ps + 0.1, 15.6 * ps + 1.8, Math.round(48 * Math.sqrt(ps))); rim.material.map.repeat.set(12 * ps, ps); }
    hangar.camTD = 44 + rb * 1.6 + rb * rb * 0.004; hangar.camY = 0.6 + sz.y * 0.45;
    if (!hangar.camD) hangar.camD = hangar.camTD;
  }
  function hangarActive() { return started && mode === 'docked' && !$('menu').classList.contains('hidden') && menuTab === 'hangar' && !!hangar.group; }
  function hangarFrame(dt) {
    hangar.t += dt; const t = hangar.t;
    hangar.deck.rotation.y += dt * 0.25;
    const m = hangar.model;
    for (const p of m.props) p.rotation.z += 0.3 * dt;
    if (m.rotors) for (const r of m.rotors) r.g.rotation[r.axis] += r.w * 0.12 * dt;
    hangar.ring.forEach((l, i) => { const k = 0.5 + 0.5 * Math.sin(t * 2 - i * 0.6); l.material.opacity = 0.25 + 0.75 * k * k; });
    { const p = hangar.dust.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (0.25 + (i % 5) * 0.08); if (y > 40) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.15); } p.needsUpdate = true; }
    { const p = hangar.snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (2.2 + (i % 7) * 0.3); if (y < 0) y += 36; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.7 + i * 1.3) * dt * 0.8); } p.needsUpdate = true; }
    const W = innerWidth, H = innerHeight, a = 0.3 + Math.sin(t * 0.06) * 0.08;
    hangar.camD += (hangar.camTD - hangar.camD) * (1 - Math.exp(-dt * 2.5)); const d = hangar.camD;
    hangar.scene.fog.near = d + 50; hangar.scene.fog.far = d + 230;
    hangar.cam.aspect = W / H; hangar.cam.setViewOffset(W, H, -W * 0.17, 0, W, H);
    hangar.cam.position.set(Math.sin(a) * d, 5.5 + d * 0.14 + Math.sin(t * 0.09) * 1.0, Math.cos(a) * d); hangar.cam.lookAt(0, hangar.camY, -d * 0.17);
  }

  /* ----- Menü ----- */
  const upgEffect = (key, id, l) => {
    const b = PLANES[key];
    if (id === 'gun') return b.gunBase ? 'Ammo ×' + GUN_AM[l] + ' · Damage ×' + GUN_DM[l] : 'Gun pod: ' + Math.round(120 * POD_AM[l]) + ' rounds, damage ' + (9 * POD_DM[l]).toFixed(0);
    if (id === 'missiles') return b.barrage ? b.msl[l] + ' barrage load' + (b.msl[l] > 1 ? 's' : '') + ' (7 missiles each)' : b.msl[l] + ' missile' + (b.msl[l] > 1 ? 's' : '');
    if (id === 'bombs') return b.bmb[l] + (b.laser ? ' laser-guided' : '') + ' bombs' + (b.bombR ? (b.bombR > 150 ? ' · huge blast' : b.bombR < 50 ? ' · small blast' : '') : '');
    if (id === 'gunner') return key === 'huey' ? 'Two door gunners, port and starboard' : key === 'bomber' ? (l > 1 ? 'Nose and tail gunner' : 'Tail gunner') : 'Automatic tail gunner';
    if (id === 'homing') return b.homing[l] + ' homing missiles (auto lock, R)';
    if (id === 'camgun') return '120 mm gondola cannon on the camera (C, Space)';
    if (id === 'speer') return 'Laser designator in the belly (C, Space). Something very high up is listening. One use.';
    if (id === 'engine') return '+' + (l * 6) + ' % speed';
    if (id === 'armor') return '+' + Math.round(([1, 1.25, 1.5, 1.8][l] - 1) * 100) + ' % hull';
    return '+' + [0, 1, 2, 4][l] + ' Inventar-Slots';
  };
  const firepower = (key) => { const e = eff(key), b = PLANES[key]; return (e.gun ? 2 + (e.gun.dmg || 10) / 10 : 0) + (e.missiles || 0) * (b.barrage ? 3 : 1) + (e.bombs || 0) * 0.5 + (e.homing || 0) * 1.2 + (e.cruiseMsl || 0) * 1.5 + (e.gunners || 0) * 1.5 + (e.camgun ? 3 : 0) + (b.cloak ? 1 : 0); };
  function statBar(label, v, max, txt) {
    const n = Math.max(v > 0 ? 1 : 0, Math.round(10 * v / max));
    let seg = ''; for (let i = 0; i < 10; i++) seg += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<div class="hvBar"><span>' + label + '</span><b>' + seg + '</b><em>' + txt + '</em></div>';
  }
  function statsBox(key) {
    const e = eff(key), b = PLANES[key], ks = Object.keys(PLANES);
    const mx = (f) => Math.max(...ks.map(f));
    const owned = save.owned[key], active = P.key === key;
    const arms = [e.gun ? e.gun.name.split(' (')[0].toLowerCase() : '', e.missiles ? e.missiles + (b.barrage ? ' barrages' : ' missiles') : '', e.bombs ? e.bombs + ' bombs' : '', e.homing ? e.homing + ' homing' : '', e.cruiseMsl ? e.cruiseMsl + ' cruise' : '',
      e.gunners ? e.gunners + ' gunner' + (e.gunners > 1 ? 's' : '') : '', b.cloak ? 'cloak' : '', e.camgun ? 'gondola cannon' : '', e.speer ? 'SPEER' : ''].filter(Boolean);
    return '<div id="hvStats"><div class="hvTop">HANGAR 2 · ' + menuAp.name.toUpperCase() + '</div><h3>' + b.name + '</h3><div class="hvRole">' + b.missions.map((m) => MTYPES[m].name).join(' · ') + '</div>' +
      statBar('SPEED', e.cruise, mx((k) => eff(k).cruise), Math.round(e.cruise * 3) + ' km/h') +
      statBar('HULL', e.maxHp, mx((k) => eff(k).maxHp), e.maxHp) +
      statBar('CARGO', e.slots, mx((k) => eff(k).slots), e.slots + ' slots') +
      statBar('ARMS', firepower(key), mx(firepower), arms.length ? '' : 'none') +
      (arms.length ? '<div class="hvArms">' + arms.join(' · ') + '</div>' : '') +
      '<div class="hvState">' + (active ? '<span class="act">● IN SERVICE</span>' : owned ? '<span>OWNED</span>' : '<span class="rw">● ' + b.price + '</span>') + '<span>max ' + Math.round(e.maxSpeed * 3) + ' km/h</span></div></div>';
  }
  function renderMenu() {
    const ap = menuAp, el = $('menu'), hv = menuTab === 'hangar';
    const oldPanel = el.querySelector('.panel'), keepScroll = (oldPanel ? oldPanel.scrollTop : 0), keepOuter = el.scrollTop, sameTab = (renderedTab === menuTab);
    renderedTab = menuTab;
    el.classList.toggle('hv', hv); document.body.classList.toggle('hv', hv);
    const prevKey = hvKey || P.key;
    if (hv) hangarShow(prevKey);
    let h = '<div class="panel"><div class="top"><h2>' + ap.name.toUpperCase() + '</h2><div class="topInfo"><span style="color:#f1d36a;white-space:nowrap">● ' + save.coins + '</span><span>' + spec().name + '</span><span>HULL ' + Math.round(P.hp) + '/' + P.maxHp +
      '</span></div></div>';
    if (menuNote) h += '<div class="card sel"><div>' + menuNote + '</div></div>';
    const tb = (id, n) => '<button data-a="tab" data-v="' + id + '" class="' + (menuTab === id ? 'on' : '') + '">' + n + '</button>';
    h += '<div style="text-align:right;margin-bottom:6px"><button data-a="dev" style="font-size:11px;padding:3px 10px;opacity:.6">DEV: +500 COINS</button> <button data-a="devall" style="font-size:11px;padding:3px 10px;opacity:.6">DEV: GIVE ALL</button></div><div class="tabs">' + tb('jobs', 'CONTRACTS') + (ap.own ? tb('office', 'OFFICE') : '') + tb('hangar', 'HANGAR') + tb('shop', 'SHOP') + tb('inv', 'INVENTORY') + '' + (!foot.menu && apCtx(ap) && !ap.mimic ? '<button data-a="stepout">STEP OUT</button>' : '') + '<button data-a="go">' + (foot.menu ? '◀ BACK' : 'TAKE OFF ▶') + '</button></div>';
    if (menuTab === 'jobs') {
      if (mission) {
        const mv = mission.mv, tx = offerText(mission.o), ob = objective();
        h += '<div class="card sel mcard" style="--mc:' + mv.col + '"><div><em class="mtag">' + mv.tag + '</em><h3>' + mv.name + ' → ' + mission.dest.name + '</h3><small>' + tx[0] + ' ' + tx[1] + '<br>Next: ' + ob.hint + (mission.total ? ' · targets left: ' + targetsLeft() + '/' + mission.total : '') + '</small></div><button data-a="abort">ABANDON</button></div>';
      } else {
        const offers = menuHJ ? hangarOffers(ap, P.key) : makeOffers(ap, P.key);
        if (menuHJ) h += '<div class="hint2">Pinned to the cork board in the hangar. Longer flights, stops on the way, better pay.</div>';
        const flStorm = flOn() && ap.own && wx.k === 'blizzard';
        if (flOn() && ap.own) h += '<div class="hint2"><b>FIRST LIGHT.</b> Your first contracts, left on the desk. All three are for Stillhaven. ' + (flStorm ? 'Nobody flies in this. Wait for the blizzard to blow out, or sleep it off in your bed.' : 'Pick one, whenever you like: the other work is yours to take as well.') + '</div>';
        if (!offers.length) h += '<div class="card"><div>' + (menuHJ ? 'The board is empty today.' : 'No contracts for this aircraft. Weapons can be fitted in the shop.') + '</div></div>';
        const free = freeSlots(P.key);
        offers.forEach((o, i) => {
          const mv = MV[o.v], need = CARGO_NEED[o.cat], bad = free < need, tx = offerText(o);
          h += '<div class="card mcard" style="--mc:' + (o.fl ? '#e0b050' : mv.col) + '"><div>' + (o.fl ? '<em class="mtag stag">STORY</em> ' : '') + '<em class="mtag">' + mv.tag + '</em><h3>' + mv.name + ' → ' + o.dest.name + '</h3><small><b>' + tx[0] + '</b> ' + tx[1] + '<br><i>Asked by ' + o.who + '.</i><br>' + (o.dist / 1000).toFixed(1) + ' km · approx. ' + o.minutes.toFixed(1) + ' min · no time limit' + (need ? ' · needs ' + need + ' slot' + (need > 1 ? 's' : '') : '') + '</small></div>' +
            '<div class="row"><span class="rw">● ' + o.reward + '</span><button data-a="take" data-v="' + i + '"' + (bad || (flStorm && o.fl) ? ' disabled title="' + (flStorm && o.fl ? 'Wait out the blizzard' : 'Inventory full') + '"' : '') + '>' + (flStorm && o.fl ? 'STORM' : bad ? 'TOO FULL' : 'ACCEPT') + '</button></div></div>';
        });
      }
    } else if (menuTab === 'office' && ap.own) {
      h += coHtml();
    } else if (menuTab === 'hangar') {
      h += '<div class="hint2">Click an aircraft to roll it onto the turntable.</div>';
      for (const k of Object.keys(PLANES).sort((a, b) => PLANES[a].price - PLANES[b].price)) {
        if (PLANES[k].secret && !save.owned[k]) continue;
        const p = PLANES[k], e = eff(k), owned = save.owned[k], active = P.key === k;
        const blocked = (mission && !active) || (menuAp.heliOnly && !p.heli);
        const tag = active ? '<em class="tag act">ACTIVE</em>' : owned ? '<em class="tag">OWNED</em>' : '';
        h += '<div class="card hcard ' + (active ? 'sel' : '') + (prevKey === k ? ' view' : '') + (owned ? '' : ' locked') + '" data-view="' + k + '"><div><h3>' + p.name + ' ' + tag + '</h3><small>' + (prevKey === k ? p.desc + '<br>' : '') + (p.heli ? 'Helicopter' : 'Aircraft') + ' · Hull ' + e.maxHp + ' · ' + e.slots + ' slots · ' + Math.round(e.cruise * 3) + ' km/h</small></div><div class="row">' +
          (owned ? (active ? '' : '<button data-a="pick" data-v="' + k + '"' + (blocked ? ' disabled' : '') + '>SELECT</button>')
            : '<span class="rw">● ' + p.price + '</span><button data-a="buy" data-v="' + k + '"' + (save.coins < p.price ? ' disabled' : '') + '>BUY</button>') + '</div></div>';
      }
      if (mission) h += '<small style="opacity:.6">Aircraft cannot be changed during a contract.</small>';
    } else if (menuTab === 'shop') {
      h += '<h4>EQUIPMENT (all aircraft)</h4>';
      for (const id in GEAR) { const g = GEAR[id], own = save.gear[id]; h += '<div class="card"><div><h3>' + g.name + '</h3><small>' + g.desc + '</small></div><div class="row">' + (own ? '<span style="opacity:.7">' + (gearOn(id) ? 'ON' : 'OFF') + '</span><button data-a="gtoggle" data-v="' + id + '">' + (gearOn(id) ? 'SWITCH OFF' : 'SWITCH ON') + '</button>' : '<span class="rw">● ' + g.price + '</span><button data-a="gear" data-v="' + id + '"' + (save.coins < g.price ? ' disabled' : '') + '>BUY</button>') + '</div></div>'; }
      h += '<h4>UPGRADES for ' + spec().name + '</h4>';
      for (const u of upgradesFor(P.key)) {
        const l = lvl(P.key, u.id), full = l >= u.max, c = full ? 0 : upgCost(P.key, u.id, l);
        h += '<div class="card"><div><h3>' + upgName(P.key, u.id) + ' <small>Level ' + l + '/' + u.max + '</small></h3><small>' + (l ? 'Now: ' + upgEffect(P.key, u.id, l) : 'Not fitted') + (full ? '' : '<br>Next level: ' + upgEffect(P.key, u.id, l + 1)) + '</small></div><div class="row">' +
          (full ? '<span>MAX</span>' : '<span class="rw">● ' + c + '</span><button data-a="upg" data-v="' + u.id + '"' + (save.coins < c ? ' disabled' : '') + '>FIT</button>') + '</div></div>';
      }
    } else {
      const e = spec(), inv = invOf(P.key), used = usedSlots(P.key), cargo = mission ? CARGO_NEED[mission.cat] : 0;
      h += '<h4>INVENTORY – ' + e.name + ' (' + (used + cargo) + '/' + e.slots + ' slots)</h4><div class="slots">';
      let n = 0;
      for (const id in inv) { const st = Math.ceil(inv[id] / ITEMS[id].stack); for (let i = 0; i < st; i++) { const c = Math.min(ITEMS[id].stack, inv[id] - i * ITEMS[id].stack); h += '<div class="slot full"><b>' + ITEMS[id].name.split(' ')[0] + '</b><span>' + c + '</span></div>'; n++; } }
      for (let i = 0; i < cargo; i++) { h += '<div class="slot cargo"><b>CARGO</b></div>'; n++; }
      for (; n < e.slots; n++) h += '<div class="slot"></div>';
      h += '</div>';
      if (mission) h += '<small style="opacity:.7">Contract cargo occupies ' + cargo + ' slot(s).</small>';
      for (const id in inv) h += '<div class="card"><div><h3>' + ITEMS[id].name + ' × ' + inv[id] + '</h3><small>' + ITEMS[id].desc + '</small></div><button data-a="drop" data-v="' + id + '">DROP 1</button></div>';
      if (!Object.keys(inv).length) h += '<div class="card"><div>Only the contract cargo is here. Otherwise the hold is empty.</div></div>';
    }
    h += '</div>';
    if (hv) h += statsBox(prevKey);
    el.innerHTML = h;
    if (sameTab) { const np = el.querySelector('.panel'); if (np) np.scrollTop = keepScroll; el.scrollTop = keepOuter; }
  }
  let renderedTab = null;
  let hvKey = null;
  $('menu').addEventListener('change', (e) => { const t = e.target; if (!t.dataset || !t.dataset.co) return; const q = coSave().pil[+t.dataset.i]; if (!q) return;
    if (q.state === 'fly') q.state = 'idle'; q[t.dataset.co] = t.value; if (t.dataset.co === 'plane' && t.value === P.key) q.plane = ''; home.dispSig = ''; persist(); renderMenu(); });
  $('menu').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { const c = e.target.closest('[data-view]'); if (c && menuTab === 'hangar') { hvKey = c.dataset.view; renderMenu(); } return; }
    if (b.disabled) return;
    Snd.click();
    const a = b.dataset.a, v = b.dataset.v;
    if (a === 'tab') { menuTab = v; menuNote = ''; renderMenu(); }
    if (a.startsWith('co') && coAct(a, v)) return;
    else if (a === 'go') { closeMenu(); undock(); }
    else if (a === 'dev') { save.coins += 500; persist(); Snd.coin(); updateCoins(); renderMenu(); }
    else if (a === 'devall') {   // alle Flugzeuge, alle Geräte, alle Upgrades auf Maximum
      for (const k in PLANES) { save.owned[k] = true; const u = save.upg[k] = save.upg[k] || {}; for (const q of upgradesFor(k)) u[q.id] = q.max; delete effCache[k]; save.hp[k] = eff(k).maxHp; }
      for (const id in GEAR) { save.gear[id] = true; save.gearOff[id] = false; }
      save.coins = Math.max(save.coins, 999999);
      refreshStats(); P.hp = P.maxHp; save.hp[P.key] = P.hp; persist(); Snd.coin(); updateCoins(); hangar.key = null;
      menuNote = 'DEV: every aircraft, all equipment and every upgrade at max level.'; renderMenu();
    }
    else if (a === 'abort') { clearMission(); menuNote = 'Contract abandoned.'; renderMenu(); }
    else if (a === 'stepout') { const A = apCtx(menuAp); closeMenu(); undock(); if (A) enterFoot(A); }
    else if (a === 'take') { const offs = menuHJ ? hangarOffers(menuAp, P.key) : makeOffers(menuAp, P.key); if (offs[+v] && offs[+v].fl && wx.k === 'blizzard') { menuNote = 'Not in this. Wait for the blizzard to pass, or sleep it off.'; renderMenu(); return; } if (offs[+v] && offs[+v].fl) { save.fl = 2; persist(); } if (freeSlots(P.key) < CARGO_NEED[offs[+v].cat]) { menuNote = 'Not enough free inventory slots.'; renderMenu(); return; } const o = offs[+v]; startMission(o, menuAp); closeMenu(); undock(); }
    else if (a === 'buy') { const p = PLANES[v]; if (save.coins >= p.price) { save.coins -= p.price; save.owned[v] = true; persist(); Snd.coin(); hvKey = v; menuNote = p.name + ' purchased. Use SELECT to fly it.'; updateCoins(); renderMenu(); } }
    else if (a === 'pick' && coAway(v)) { say('The ' + PLANES[v].name + ' is out on a run for the company.', '', 3); }
    else if (a === 'pick') { const keepPos = P.pos.clone(), yaw = P.yaw; setPlane(v); hvKey = v; P.vel.set(0, 0, 0); P.pos.copy(keepPos); P.pos.y = menuAp.h + model.gearY; P.yaw = yaw; applyPlane(); camQuat.copy(P.quat); menuNote = menuAp.own ? homePlacePlane() : ''; renderMenu(); }
    else if (a === 'gtoggle') { save.gearOff[v] = !save.gearOff[v]; persist(); menuNote = GEAR[v].name + (save.gearOff[v] ? ' switched off.' : ' switched on.'); renderMenu(); }
    else if (a === 'gear') { const g = GEAR[v]; if (save.coins >= g.price) { save.coins -= g.price; save.gear[v] = true; persist(); Snd.coin(); updateCoins(); menuNote = g.name + ' installed.'; renderMenu(); } }
    else if (a === 'upg') { const l = lvl(P.key, v); const c = upgCost(P.key, v, l); if (save.coins >= c) { save.coins -= c; (save.upg[P.key] = save.upg[P.key] || {})[v] = l + 1; Snd.coin(); updateCoins(); refreshStats(); hangar.key = null; menuNote = upgName(P.key, v) + ' level ' + (l + 1) + ' fitted.'; renderMenu(); } }
    else if (a === 'drop') { const inv = invOf(P.key); if (inv[v]) { inv[v]--; if (!inv[v]) delete inv[v]; persist(); renderMenu(); } }
  });
  function undock() {
    foot.menu = false; menuHJ = false;
    mode = 'flying'; dockLock = true; P.vel.set(0, 0, 0); P.onGround = true; look.y = 0; look.p = 0; lookBlock = performance.now() + 300; lockPtr();
    $('fade').style.opacity = 0;
  }
  function dock(ap) {
    const note = dockCore(ap); menuTab = 'jobs'; menuHJ = false; mode = 'docked'; unlockPtr();
    openMenu(ap, note + (apCtx(ap) && !ap.mimic && Math.random() < 0.5 ? (note ? '<br>' : '') + '<i style="opacity:.7">Taxi into the hangar and park there for the long contracts on the board.</i>' : ''));
  }
  function dockCore(ap) {
    setCloak(false); if (mode === 'flying') gunnerSay('land', 0.5);
    P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); lastDock = ap; refill(); clearFlak(); P.hp = P.maxHp; save.hp[P.key] = P.hp; persist();
    cr.active = false; cr.cool = 320 + Math.random() * 200; cr.mesh.visible = false; clearEvents();
    let note = '';
    if (mission && mission.type === 'call' && mission.dest.id === ap.id) { note = callArrive(ap); clearMission(); }
    else if (mission && mission.ice && mission.dest.id === ap.id && save.ice && save.ice.st === 3) { const I = save.ice; save.coins += 120; updateCoins(); Snd.coin(); save.keep = (save.keep || []).concat([['blackice', 'A sliver of black ice from the lake near ' + I.vil + '. It does not melt, and it is warm.', I.vil]]); I.st = 4; persist(); note = 'The ice-reader climbs down and pats the aircraft like a horse. From ' + I.vil + ', 120 coins, and a sliver of black ice that does not melt. It is warm.'; clearMission(); }
    else if (mission && mission.ice && mission.dest.id === ap.id) { note = 'The ice-reader does not get out. "Not here. The lake."'; }
    else if (mission && mission.dest.id === ap.id) {
      if (!objectivesDone()) note = 'You are at ' + ap.name + ', but the contract is not finished: ' + objective().hint + '.';
      else {
        const rew = mission.reward; save.coins += rew; save.counter++; if (mission.mv && mission.mv.hangar) save.st.hj++; save.shriekT = 0; persist(); Snd.coin(); updateCoins();
        note = 'CONTRACT COMPLETE: ' + mission.mv.name + ' · +' + rew + ' coins<br><i style="opacity:.8">' + thanks(mission) + '</i>';
        if (mission.mv.sos) { save.feather = 1; save.sosDone = (save.sosDone || 0) + 1; persist(); }
        if (mission.o && mission.o.fl && flOn()) { save.fl = 3; persist(); note += '<br><b>FIRST LIGHT.</b> <i>Your first delivery as your own boss. Word will get around.</i>'; setTimeout(() => say('Somewhere behind you, Lantern Field is open for business.', '', 5), 2500); }
        clearMission();
      }
    } else if (mission) note = 'The contract leads to ' + mission.dest.name + '.';
    if (Math.random() < 0.75) note += (note ? '<br>' : '') + '<i style="opacity:.75">' + bagPick('dock', LINES.dock) + '</i>';
    return note;
  }
  function updateCoins() { $('coins').textContent = save.coins; }

  /* ================= Schaden & Gesundheit ================= */
  let hurt = 0, grace = 0;
  function damagePlayer(d, reason) {
    if (mode !== 'flying' || grace > 0 || d <= 0 || U.mode === 'angel') return;
    P.hp -= d; hurt = Math.min(1, hurt + 0.25 + d / 40); Snd.hit();
    if (d > 6) gunnerSay('hit', 0.35);
    if (P.hp <= 0) { P.hp = 0; crash(reason || 'terrain'); }
  }
  function refreshStats() {
    const old = P.maxHp; delete effCache[P.key]; const e = eff(P.key);
    P.maxHp = e.maxHp; P.hp = Math.min(P.maxHp, P.hp + Math.max(0, P.maxHp - old)); save.hp[P.key] = P.hp; refill(); persist();
  }
  // Flak der Stellungen
  const flak = [];
  function clearFlak() { for (const f of flak) scene.remove(f.g); flak.length = 0; }
  function updateFlak(dt) {
    if (mode !== 'flying' || save.peaceful) { if (flak.length) clearFlak(); return; }
    if (mission) for (const t of mission.targets) {
      if (!t.alive || t.creature) continue;
      const d = Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z);
      if (d > 1500) continue;
      t.cd = (t.cd === undefined ? Math.random() * 2 : t.cd) - dt;
      if (t.cd <= 0) {
        t.cd = 1.4 + Math.random() * 1.6;
        const tt = t.pos.distanceTo(P.pos) / 460, aim = P.pos.clone().addScaledVector(P.vel, tt * 0.8), ck = P.cloak ? 5 : 1;
        aim.x += (Math.random() - 0.5) * 70 * ck; aim.y += (Math.random() - 0.5) * 50 * ck; aim.z += (Math.random() - 0.5) * 70 * ck;
        const g = Models.glowSprite(mission.mv.sq ? 0x9a8aff : 0xffa050, 16); g.position.copy(t.pos).add(new THREE.Vector3(0, 8, 0)); scene.add(g);
        flak.push({ g, v: aim.sub(g.position).normalize().multiplyScalar(460), life: 4 });
      }
    }
    for (let i = flak.length - 1; i >= 0; i--) {
      const f = flak[i]; f.life -= dt; f.g.position.addScaledVector(f.v, dt);
      if (f.g.position.distanceTo(P.pos) < model.radius * 1.1 + 5) { damagePlayer(mission && mission.mv.sq ? 1.5 + Math.random() * 2 : 5 + Math.random() * 6, 'flak'); f.life = 0; }
      if (f.life <= 0) { scene.remove(f.g); flak.splice(i, 1); }
    }
  }

  /* ================= Waffen ================= */
  const bullets = [], missiles = [], bombs = [], booms = [], flares = [];
  const bulletGeo = new THREE.BoxGeometry(0.5, 0.5, 6), bulletMat = new THREE.MeshBasicMaterial({ color: 0xffd070, fog: false });
  let cannonCd = 0;
  /* Seitengeschütze des Gunships: nur über die Kamera (C) bedienbar, zielen auf den Laserpunkt */
  const GS = [
    { name: '25MM', ammo: 600, cd: 0.07, v: 950, r: 10, dmg: 14, spread: 0.006, big: false, quiet: true },
    { name: '40MM', ammo: 64, cd: 0.6, v: 750, r: 30, dmg: 60, spread: 0.002, big: false },
    { name: '105MM', ammo: 16, cd: 3.2, v: 480, r: 80, dmg: 200, spread: 0.001, big: true }
  ];
  const gsCd = [0, 0, 0], shells = []; let gunKick = 0;
  const gsCam = () => cockpit && mode === 'flying' && !!spec().gunship;
  const heliCamOn = () => cockpit && mode === 'flying' && !!spec().heliCam;
  /* Gondelkanone des Luftschiffs: Kamera (C), Leertaste feuert auf den Laserpunkt */
  const AC = { name: '120MM', ammo: 24, cd: 2.6, v: 520, r: 70, dmg: 240, spread: 0.0015, big: true };
  let acCd = 0;
  const acCam = () => cockpit && mode === 'flying' && !!spec().camgun;
  function fireAc() {
    if (!acCam() || P.onGround || acCd > 0 || !P.ammo.ac || !laser.on) return;
    acCd = AC.cd; P.ammo.ac--;
    const from = camera.position.clone(), to = laser.pt.clone(), L = from.distanceTo(to);
    to.x += (Math.random() - 0.5) * 2 * AC.spread * L; to.z += (Math.random() - 0.5) * 2 * AC.spread * L; to.y = World.heightAt(to.x, to.z);
    const g = Models.glowSprite(0xffb060, 44); g.position.copy(from); scene.add(g);
    shells.push({ g, from, to, t: 0, T: L / AC.v, w: AC });
    Snd.tankGun(); gunKick = 1;
  }
  /* SPEER (Wren, Witz-Upgrade): ein Laserpunkt. Dann antwortet der Himmel. Für alle im Umkreis, auch den Absender. */
  const SPEER = { T: 6.5, R: 2600 };
  const speer = { on: false, t: 0, pt: new THREE.Vector3(), beam: null, core: null, glow: null, n: -1 };
  const speerCam = () => cockpit && mode === 'flying' && !!(spec().speer || spec().speerX);
  function fireSpeer() {
    if (spec().speerX) { fireSpeerX(); return; }
    if (!speerCam() || speer.on || !P.ammo.speer || !laser.on) return;
    P.ammo.speer = 0; speer.on = true; speer.t = 0; speer.n = -1; speer.pt.copy(laser.pt);
    const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const geo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
    speer.beam = new THREE.Mesh(geo, mat(0xff5030, 0.0)); speer.core = new THREE.Mesh(geo, mat(0xfff2e0, 0.0));
    for (const m of [speer.beam, speer.core]) { m.scale.set(1, 6000, 1); m.position.copy(speer.pt).add(new THREE.Vector3(0, 3000, 0)); m.frustumCulled = false; scene.add(m); }
    speer.glow = Models.glowSprite(0xff6040, 60); speer.glow.position.copy(speer.pt).add(new THREE.Vector3(0, 4, 0)); scene.add(speer.glow);
    Snd.speerCharge(SPEER.T);
    say('SPEER: point received. Do not wait for confirmation.', 'UPLINK', 3);
  }
  function speerClear() { for (const m of [speer.beam, speer.core, speer.glow]) if (m) scene.remove(m); speer.beam = speer.core = speer.glow = null; speer.on = false; }
  function updateSpeer(dt) {
    if (!speer.on) return;
    if (mode !== 'flying') { speerClear(); return; }
    speer.t += dt; const k = Math.min(1, speer.t / SPEER.T), left = Math.ceil(SPEER.T - speer.t);
    if (left !== speer.n && left > 0) { speer.n = left; Snd.beep(left <= 2); if (left <= 3) say(['', 'There is no point in running.', 'Above you, something has opened.', 'Something is coming down.'][left], '', 1.2); }
    const w = 2 + k * k * 70;
    speer.beam.scale.set(w * 2.4, 6000, w * 2.4); speer.beam.material.opacity = 0.12 + 0.35 * k;
    speer.core.scale.set(w * 0.5, 6000, w * 0.5); speer.core.material.opacity = 0.3 + 0.6 * k;
    speer.glow.scale.setScalar(60 + k * k * 900); speer.glow.material.opacity = 0.6 + 0.4 * Math.random();
    if (speer.t >= SPEER.T) speerStrike();
  }
  function speerStrike() {
    const p = speer.pt.clone(), R = SPEER.R; speerClear();
    explode(p.clone().add(new THREE.Vector3(0, 30, 0)), R * 0.6, true, 1e6, true); booms[booms.length - 1].dur = 6;
    for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283, r = R * (0.3 + Math.random() * 0.5), q = new THREE.Vector3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); q.y = World.heightAt(q.x, q.z) + 20; explode(q, 260, true, 1e6, true); }
    if (mission) for (const t of mission.targets) if (t.alive && t.pos.distanceTo(p) < R) damageTarget(t, 1e6);
    for (const ap of World.airportsNear(p.x, p.z, R)) if (ap.mimic && !ap.gone && !ap.dead) killMimic(ap);
    shipHit(new THREE.Vector3(p.x, World.heightAt(p.x, p.z), p.z), R, 1e6);
    if (cr.active && cr.pos.distanceTo(p) < R * 1.5) { cr.hp = 0; cr.mode = 'retreat'; }
    crash('speer');
  }
  function fireGs(i) {
    const w = GSU(i);
    if (!gsCam() || P.onGround || gsCd[i] > 0 || !P.ammo.gs[i] || !laser.on) return;
    gsCd[i] = w.cd; P.ammo.gs[i]--;
    if (w.rail) { fireRail(w, camera.position.clone().add(new THREE.Vector3(0, -2, 0)), laser.pt.clone().sub(camera.position).normalize(), 0xff3a1a); return; }
    if (w.rod) { orbital(laser.pt, { T: 2.5, R: 450, col: 0xff2a10, name: 'ROD' }); say('Rod released. It is already falling.', 'TERROR', 2); return; }
    const from = camera.position.clone(), to = laser.pt.clone(), L = from.distanceTo(to);
    to.x += (Math.random() - 0.5) * 2 * w.spread * L; to.z += (Math.random() - 0.5) * 2 * w.spread * L;
    to.y = World.heightAt(to.x, to.z);
    const g = Models.glowSprite(i === 0 ? 0xffd890 : 0xffb060, i === 2 ? 40 : i === 1 ? 26 : 14); g.position.copy(from); scene.add(g);
    shells.push({ g, from, to, t: 0, T: L / w.v, w });
    if (i === 0) Snd.cannon(); else if (i === 1) Snd.hit(); else { Snd.explosion(false); gunKick = 1; }
  }
  function updateShells(dt) {
    for (let i = 0; i < 3; i++) gsCd[i] -= dt;
    if (gsCam() && keys.Space) fireGs(0);
    if (gsCam() && keys.KeyR && spec().gsRail) fireGs(1);
    acCd -= dt; if (acCam() && keys.Space && !cm.locked) fireAc();
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i]; s.t += dt;
      s.g.position.lerpVectors(s.from, s.to, Math.min(1, s.t / s.T));
      if (s.t >= s.T) { scene.remove(s.g); shells.splice(i, 1); explode(s.to.clone().add(new THREE.Vector3(0, 1, 0)), s.w.r, s.w.big, s.w.dmg, s.w.quiet); }
    }
  }
  function noseWorld(offset) { return forward(new THREE.Vector3()).multiplyScalar(offset).add(P.pos); }
  function fireCannon() {
    if (cannonCd > 0 || P.ammo.cannon <= 0) return;
    const gun = spec().gun; if (gun.beam) return; cannonCd = gun.cd; P.ammo.cannon--;
    if (gun.rail || gun.explo || gun.ghost) { fireSpecial(gun); return; }
    const f = gun.turret ? aimDir(new THREE.Vector3()) : forward(new THREE.Vector3());
    if (gun.shell) {   // Panzerkanone: ein schweres Geschoss mit leichtem Fall, explodiert beim Aufschlag
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), bulletMat); m.add(Models.glowSprite(0xffc070, 14));
      m.position.copy(P.pos).addScaledVector(f, model.radius + 4);
      scene.add(m); bullets.push({ m, v: f.multiplyScalar(620 + P.speed), life: 4, dmg: gun.dmg, shell: true, rad: gun.rad });
      Snd.tankGun(); gunKick = 0.7; return;
    }
    const m = new THREE.Mesh(bulletGeo, bulletMat);
    m.position.copy(P.pos).addScaledVector(f, 10); if (gun.turret) m.position.add(new THREE.Vector3(0, -0.75, -3.7).applyQuaternion(P.quat)); m.position.x += (Math.random() - 0.5) * 2; m.position.y += (Math.random() - 0.5) * 1.5;
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), f);
    const v = f.multiplyScalar(750 + P.speed);
    v.x += (Math.random() - 0.5) * gun.spread; v.y += (Math.random() - 0.5) * gun.spread;
    scene.add(m); bullets.push({ m, v, life: 1.3, dmg: gun.dmg });
    Snd.cannon();
  }
  function lockTarget() {
    const f = forward(new THREE.Vector3()); let best = null, bs = 0.9;
    const cands = [];
    if (mission) for (const t of mission.targets) if (t.alive) cands.push({ pos: t.pos, ref: t });
    for (const c of cands) {
      const d = c.pos.clone().sub(P.pos), L = d.length(); if (L > 3500 || L < 30) continue;
      const dot = d.normalize().dot(f);
      if (dot > bs) { bs = dot; best = c; }
    }
    return best;
  }
  function launchMissile(o) {
    const f = forward(new THREE.Vector3());
    const sz = o.cruise ? 2.2 : o.small ? 0.7 : 1;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * sz, 0.4 * sz, 5 * sz, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: o.homing ? 0xffe2a0 : 0xf2f2f2, fog: false }));
    const side = o.side !== undefined ? o.side : (P.ammo.missiles % 2 ? 3.6 : -3.6);
    const off = new THREE.Vector3(side, o.cruise ? -4 - model.gearY * 0.4 : -1, 2).applyQuaternion(P.quat);
    m.position.copy(P.pos).add(off);
    m.add(Models.glowSprite(o.homing ? 0xffd070 : 0xffaa55, o.cruise ? 70 : o.small ? 26 : 40));
    scene.add(m);
    const v = f.multiplyScalar(P.speed + (o.cruise ? 10 : 60));
    if (o.small) { const r = new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 16, 0).applyQuaternion(P.quat); v.add(r); }
    missiles.push(Object.assign({ m, v, life: o.cruise ? 150 : o.homing ? 22 : 9, age: 0 }, o));
  }
  function fireMissile() {
    if (!spec().missiles || P.ammo.missiles <= 0 || P.onGround) return;
    if (spec().barrage) {   // Sperrfeuer: eine Ladung, sieben (Paket: zehn) Raketen kurz hintereinander
      if (barrage.n > 0) return;
      P.ammo.missiles--; barrage.n = spec().barN || 7; barrage.t = 0; barrage.lz = heliCamOn(); barrage.tgt = barrage.lz ? null : lockTarget(); barrage.k = 0;
      barrage.list = spec().barHoming && !barrage.lz ? homingCands().filter((c) => c.pos.distanceTo(P.pos) > 60).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos)).slice(0, 10) : null;
      return;
    }
    P.ammo.missiles--;
    if (spec().mslHoming) { const t = homingTarget(); launchMissile({ homing: true, target: t ? { pos: t.pos, ref: t.ref, label: t.label } : null, r: 60, dmg: 500 }); Snd.missile(); return; }
    const lz = heliCamOn();   // Tiger-Kamera: Rakete folgt dem Laserpunkt
    launchMissile({ target: lz ? null : lockTarget(), laser: lz });
    Snd.missile();
  }
  const barrage = { n: 0, t: 0, lz: false, tgt: null };
  function updateBarrage(dt) {
    if (barrage.n <= 0) return;
    if (mode !== 'flying') { barrage.n = 0; return; }
    barrage.t -= dt;
    while (barrage.t <= 0 && barrage.n > 0) {
      barrage.n--; barrage.t += 0.12;
      const bl = barrage.list && barrage.list.length ? barrage.list[(barrage.k++) % barrage.list.length] : null;
      if (bl) launchMissile({ small: true, homing: true, side: barrage.n % 2 ? 2.6 : -2.6, target: { pos: bl.pos, ref: bl.ref, label: bl.label }, r: 40, dmg: 260 });
      else launchMissile({ small: true, side: barrage.n % 2 ? 2.6 : -2.6, target: barrage.tgt && barrage.tgt.ref.alive !== false ? barrage.tgt : null, laser: barrage.lz && heliCamOn(), r: 34, dmg: 70 });
      Snd.missile();
    }
  }
  /* Zielsuchraketen (T): suchen sich selbst das nächste Ziel: Stellungen, Mimic-Flughäfen, Mimic-Schiffe, das Wesen */
  function homingCands() {
    const out = [];
    if (mission) for (const t of mission.targets) if (t.alive) out.push({ pos: t.pos, ref: t, label: 'POSITION' });
    for (const ap of World.airportsNear(P.pos.x, P.pos.z, 6500)) if (ap.mimic && !ap.gone && !ap.dead) out.push({ pos: new THREE.Vector3(ap.x, ap.h + 4, ap.z), ref: ap, label: 'MIMIC AIRFIELD' });
    for (const sm of World.shipMimicsNear(P.pos.x, P.pos.z, 6500)) out.push({ pos: new THREE.Vector3(sm.x, sm.h - 14, sm.z), ref: sm.c, label: 'MIMIC SHIP' });
    if (cn.active && cn.phase !== 'quiet' && cn.scare <= 0) out.push({ pos: cn.pos, ref: cn, label: 'SIGNAL' });
    if (wd.active && wd.g && wd.mode === 'air') out.push({ pos: wd.g.position.clone().setY(wd.g.position.y + 3), ref: wd, label: 'WENDIGO' });
    return out;
  }
  function homingTarget() {
    let best = null, bd = 6500;
    for (const c of homingCands()) { const d = c.pos.distanceTo(P.pos); if (d < bd && d > 40) { bd = d; best = c; } }
    return best;
  }
  /* Zielerfassung wie bei Suchkopf-Raketen: Ziel vor der Nase halten, Rahmen zieht sich zusammen, Ton -> R feuert */
  const hl = { tgt: null, t: 0, locked: false, beepT: 0 };
  const LOCK_T = 1.3, LOCK_COS = Math.cos(0.6);
  function homingReady() { return !!spec().homing && P.ammo.homing > 0 && mode === 'flying' && !P.onGround; }
  function updateHoming(dt) {
    if (!homingReady()) { if (hl.tgt || hl.locked) Snd.lockTone(false); hl.tgt = null; hl.locked = false; hl.t = 0; return; }
    const f = cockpit && laser.act ? new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion) : forward(new THREE.Vector3());
    let best = null, bs = LOCK_COS;
    for (const c of homingCands()) {
      const d = c.pos.clone().sub(P.pos), L = d.length(); if (L > 6500 || L < 60) continue;
      const dot = d.divideScalar(L).dot(f) + (hl.tgt && c.ref === hl.tgt.ref ? 0.05 : 0);   // aktuelles Ziel bevorzugt halten
      if (dot > bs) { bs = dot; best = c; }
    }
    if (!best) { if (hl.locked) Snd.lockTone(false); hl.tgt = null; hl.locked = false; hl.t = 0; return; }
    if (!hl.tgt || best.ref !== hl.tgt.ref) { if (hl.locked) Snd.lockTone(false); hl.t = 0; hl.locked = false; hl.beepT = 0; }
    hl.tgt = best;
    if (!hl.locked) {
      hl.t += dt; hl.beepT -= dt;
      if (hl.beepT <= 0) { hl.beepT = 0.22 - 0.1 * Math.min(1, hl.t / LOCK_T); Snd.beep(false); }
      if (hl.t >= LOCK_T) { hl.locked = true; Snd.lockTone(true); }
    }
  }
  function fireHoming() {
    if (!spec().homing || P.onGround) return false;
    if (!hl.locked || !hl.tgt || P.ammo.homing <= 0) return false;
    const t = hl.tgt;
    P.ammo.homing--;
    launchMissile({ homing: true, target: { pos: t.pos, ref: t.ref, label: t.label }, r: 60, dmg: 500, side: P.ammo.homing % 2 ? 3 : -3 });
    Snd.missile(); Snd.lockTone(false); hl.locked = false; hl.t = 0;
    return true;
  }
  /* Bordschützen: schießen selbstständig auf das Wesen und auf Stellungen in der Nähe. Sie reden selten. */
  const gn = { t: 0, talkCd: 20, idle: 90 + Math.random() * 90, contact: false, flown: false };
  const GLINES = {
    takeoff: ['Doors open.', '…', 'We watch the back. You watch the front.', 'Same sky as last time. Not the same fog.', 'Fly. We will tell you if it matters.'],
    contact: ['It is here. Hold fire. It would not matter.', 'Left side. Do not look at its face.', 'We have met it before. It remembers you.', 'There. Under the fog line. Guns down.', 'Keep flying. Do not let it catch you. Not yet.'],
    retreat: ['It goes. It always comes back.', 'Not today.', 'Quiet again.', '…it looked back at you. Did you see?'],
    kill: ['One less.', 'Down.', 'Quiet now.', 'That one will not get up.'],
    hit: ['Hold her steady.', 'We are still here.', 'Breathe.'],
    idle: ['…', 'Do you hear that? No. Good.', 'Someone is standing on the ridge. Was.', 'We do not count the lights anymore.', 'Cold up here.', 'Your radio is not talking to anyone.'],
    land: ['We stay with the aircraft.', 'Wake us when we fly.', '…']
  };
  function gunnerSay(kind, chance) {
    if (!spec().gunners || gn.talkCd > 0 || Math.random() > (chance === undefined ? 1 : chance)) return;
    gn.talkCd = 14; say(bagPick('gn' + kind, GLINES[kind]), (spec().gunnerName || 'GUNNERS').toUpperCase().replace(/S$/, ''), 4);
  }
  function tracer(from, to) {
    const m = new THREE.Mesh(bulletGeo, bulletMat), d = to.clone().sub(from), L = d.length();
    m.position.copy(from); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), d.normalize());
    scene.add(m); bullets.push({ m, v: d.multiplyScalar(900), life: Math.min(1.4, L / 900), fx: true });
  }
  function updateGunners(dt) {
    const n = spec().gunners;
    if (model && model.gunners) model.gunners.visible = n > 0;
    gn.talkCd -= dt;
    if (!n || mode !== 'flying') { gn.contact = false; gn.flown = false; return; }
    if (P.onGround) return;
    if (!gn.flown && P.airTime > 6) { gn.flown = true; gunnerSay('takeoff', 0.6); }
    gn.idle -= dt; if (gn.idle <= 0) { gn.idle = 120 + Math.random() * 120; gunnerSay('idle', 0.5); }
    let tgt = null;
    if (cr.active && cr.mode === 'hunt' && cr.dist < 1000) {
      if (!gn.contact) { gn.contact = true; gn.talkCd = 0; gunnerSay('contact'); }
    } else {
      if (gn.contact && (!cr.active || cr.mode !== 'hunt')) { gn.contact = false; gunnerSay('retreat', 0.8); }
      if (mission) { let bd = 700; for (const t of mission.targets) if (t.alive) { const d = t.pos.distanceTo(P.pos); if (d < bd) { bd = d; tgt = t; } } }
      if (tgt) { const t = tgt; tgt = t.pos; damageTarget(t, 7 * n * dt); if (!t.alive) gunnerSay('kill', 0.7); }
    }
    if (!tgt) return;
    gn.t -= dt;
    if (gn.t <= 0) {
      gn.t = 0.16 / n;
      const from = P.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * model.radius, -model.gearY * 0.3, (Math.random() - 0.5) * model.radius));
      tracer(from, tgt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 20)));
      if (Math.random() < 0.35) Snd.cannon();
    }
  }
  /* Tarnung (X): Flugzeug wird fast durchsichtig, das Wesen verliert die Spur */
  function setCloak(on) {
    if (on === !!P.cloak) return;
    P.cloak = on;
    if (model) model.group.traverse((o) => {
      if (!o.isMesh || o.isSprite) return;
      if (on) { o.userData.mat0 = o.material; const mm = o.material.clone(); mm.transparent = true; mm.opacity = (o.material.opacity === undefined ? 1 : o.material.opacity) * 0.16; mm.depthWrite = false; o.material = mm; }
      else if (o.userData.mat0) { o.material.dispose(); o.material = o.userData.mat0; delete o.userData.mat0; }
    });
  }
  function toggleCloak() {
    if (mode !== 'flying') return;
    if (spec().ghostX) { ultGhost(spec().ghostX, true); return; }
    if (ultMode()) return;
    if (!spec().cloak) return;
    setCloak(!P.cloak); Snd.cloak(P.cloak);
    say(P.cloak ? 'Cloak on.' : 'Cloak off.', 'SYSTEM', 1.8);
  }
  /* Marschflugkörper: Ziel auf der Karte (M) anklicken, Nase hinrichten, 5 s Zielerfassung, dann startet er */
  const cm = { tgt: null, lock: 0, beepN: 0, locked: false };
  function cruiseCands() {
    const out = [];
    if (mission) for (const t of mission.targets) if (t.alive) out.push({ pos: t.pos, ref: t, label: 'POSITION' });
    return out;
  }
  function setCruiseTarget(x, z) {
    let best = null, bd = 900;
    for (const c of cruiseCands()) { const d = Math.hypot(c.pos.x - x, c.pos.z - z); if (d < bd) { bd = d; best = c; } }
    cm.tgt = best || { pos: new THREE.Vector3(x, World.heightAt(x, z), z), ref: null, label: 'MAP POINT' };
    cm.lock = 0; cm.beepN = 0; cm.locked = false; Snd.beep(false);
    say('Cruise missile: ' + cm.tgt.label.toLowerCase() + ' marked, ' + (Math.hypot(cm.tgt.pos.x - P.pos.x, cm.tgt.pos.z - P.pos.z) / 1000).toFixed(1) + ' km. Point the nose at it.', 'SYSTEM', 4);
  }
  function cruiseAim() {
    if (!cm.tgt) return null;
    const dx = cm.tgt.pos.x - P.pos.x, dz = cm.tgt.pos.z - P.pos.z, d = Math.hypot(dx, dz), f = fwdFlat();
    const ang = Math.acos(Math.max(-1, Math.min(1, (f.x * dx + f.z * dz) / (d || 1))));
    return { d, ang, hdg: hdgOf(Math.atan2(-dx, -dz)) };
  }
  function updateCruise(dt) {
    if (!spec().cruiseMsl) { cm.tgt = null; cm.locked = false; return; }
    if (cm.tgt && cm.tgt.ref && cm.tgt.ref.alive === false) { cm.tgt = null; cm.locked = false; say('Cruise target already destroyed.', 'SYSTEM', 2.5); }
    if (!cm.tgt || mode !== 'flying' || P.onGround || P.ammo.cm <= 0) { cm.lock = 0; cm.locked = false; return; }
    const a = cruiseAim();
    if (cm.locked) {   // Erfassung hält, solange die Nase grob in Zielrichtung zeigt
      if (a.ang > 0.45 || a.d < 400) { cm.locked = false; cm.lock = 0; cm.beepN = 0; Snd.beep(false); say('Cruise lock lost.', 'SYSTEM', 2); }
      return;
    }
    if (a.ang < 0.2 && a.d > 500) {
      cm.lock += dt;
      const n = Math.floor(cm.lock); if (n > cm.beepN) { cm.beepN = n; Snd.beep(false); }
      if (cm.lock >= 5) { cm.locked = true; Snd.beep(true); say('Cruise missile locked. SPACE to fire.', 'SYSTEM', 3); }
    } else { cm.lock = 0; cm.beepN = 0; }
  }
  function fireCruise() {
    if (!cm.locked || !cm.tgt || P.ammo.cm <= 0) return false;
    P.ammo.cm--; cm.lock = 0; cm.beepN = 0; cm.locked = false;
    launchMissile({ cruise: true, target: { pos: cm.tgt.pos.clone(), ref: cm.tgt.ref }, r: 240, dmg: 1600, side: 0 });
    Snd.missile(); Snd.beep(true); say('Cruise missile away. ' + P.ammo.cm + ' left.', 'SYSTEM', 3);
    cm.tgt = null; return true;
  }
  function dropBomb() {
    if (!spec().bombs || P.ammo.bombs <= 0 || P.onGround) return;
    P.ammo.bombs--;
    const big = !!spec().bigBomb, br = spec().bombR || (big ? 230 : 85), bs = big ? 2.6 : br > 150 ? 2.0 : br < 50 ? 0.6 : br < 70 ? 0.85 : 1;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * bs, 0.9 * bs, 3.4 * bs, 6).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a2e30, flatShading: true }));
    m.position.copy(P.pos).add(new THREE.Vector3(0, -3 - model.gearY * 0.5, 0));
    scene.add(m);
    bombs.push({ m, v: forward(new THREE.Vector3()).multiplyScalar(P.speed), r: br, guided: !!spec().laser });
    Snd.bomb();
  }
  function fireFlare() {
    if (P.flareCd > 0 || mode !== 'flying') return;
    if (P.flares <= 0) { say('No flares left.', 'SYSTEM', 2); return; }
    P.flares--;
    P.flareCd = 0.12;   // kein echter Cooldown: im Notfall darf man Fackeln spammen
    const g = Models.glowSprite(0xffe0a0, 90); g.position.copy(P.pos).addScaledVector(forward(new THREE.Vector3()), -12);
    scene.add(g);
    flares.push({ g, v: forward(new THREE.Vector3()).multiplyScalar(P.speed * 0.4).add(new THREE.Vector3(0, -6, 0)), t: 0 }); wtFlare(g.position);
    Snd.flare();
    if (spec().angelFlr) { angelFlares(); return; }
    if (cn.active) cnFlare();
    else if (cr.active) say('It turns toward the light…', '', 2.5);
  }
  function mimicHit(x, y, z, dmg, band) {
    for (const ap of World.airportsNear(x, z, 700)) {
      if (!ap.mimic || ap.gone || ap.dead) continue;
      const dx = x - ap.x, dz = z - ap.z, c = Math.cos(ap.ang), sn = Math.sin(ap.ang);
      const along = dx * c - dz * sn, lat = dx * sn + dz * c;
      if (Math.abs(along) < (ap.len || 1000) / 2 + 40 && Math.abs(lat) < 170 && y < ap.h + band && y > ap.h - 40) {
        const first = ap.hp === undefined;
        ap.hp = (first ? 400 : ap.hp) - dmg;
        if (first && ap.hp > 0) say('The runway twitches under the fire…', '', 3);
        if (ap.hp <= 0) killMimic(ap);
        return true;
      }
    }
    return false;
  }
  function shipHit(pos, radius, dmg) {
    for (const sm of World.shipMimicsNear(pos.x, pos.z, radius + 90)) {
      if (pos.y > sm.h + 70) continue;
      const c = sm.c, first = c.hp === undefined;
      c.hp = (first ? 450 : c.hp) - dmg;
      if (first && c.hp > 0) say('The containers shudder. Something inside is awake.', '', 3);
      if (c.hp <= 0 && !c.dead) {
        c.dead = true; Snd.scare();
        for (let j = 0; j < 4; j++) explode(new THREE.Vector3(sm.x + (Math.random() - 0.5) * 120, sm.h + Math.random() * 20, sm.z + (Math.random() - 0.5) * 120), 70, true, 0, j > 0);
        say('The ship folds in on itself and goes under without a sound.', '', 5);
        if (eat && eat.ship && eat.ap.c === c) eat = null;
      }
    }
  }
  function killMimic(ap) {
    ap.gone = true;
    explode(new THREE.Vector3(ap.x, ap.h + 6, ap.z), 90, true);
    Snd.scare();
    say('The runway screams, and dissolves into the fog.', '', 5);
    if (eat && eat.ap === ap) eat = null;
  }
  const boomGeo = new THREE.IcosahedronGeometry(1, 1);
  function explode(pos, radius, big, dmg, quiet) {
    if (save.aa && save.aa.on && aa.g && Math.hypot(pos.x - save.aa.x, pos.z - save.aa.z) < radius + 30) aaOff('blast');
    const m = new THREE.Mesh(boomGeo, new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 1, fog: false }));
    m.position.copy(pos); scene.add(m);
    const g = Models.glowSprite(0xff9040, radius * 5); g.position.copy(pos); scene.add(g);
    booms.push({ m, g, t: 0, r: radius, dur: big ? 1.4 : 0.8 });
    if (!quiet) Snd.explosion(big || radius >= 80, camera.position.distanceTo(pos));
    mimicHit(pos.x, pos.y, pos.z, dmg ? dmg * 1.5 : radius >= 80 ? 300 : 150, 80);
    shipHit(pos, radius, dmg || (radius >= 80 ? 300 : 150));
    // Schaden
    if (mission) for (const t of mission.targets) if (t.alive && t.pos.distanceTo(pos) < radius + 14) damageTarget(t, dmg || 100);
    if (cr.active && cr.pos.distanceTo(pos) < radius + 150 && radius < 80) damageCreature(Math.min(90, dmg || 90));
    if (cn.active && cn.pos.distanceTo(pos) < radius + 25) cnDamage(radius >= 50 ? 1e6 : (dmg || 100));   // Zielsuchrakete: ein Treffer genügt
    if (wd.active && wd.g && wd.mode !== 'dead' && wd.g.position.distanceTo(pos) < radius + 10) wdKill('blast');
  }
  function damageTarget(t, d) {
    t.hp -= d;
    if (t.hp <= 0 && t.alive) {
      t.alive = false;
      t.mesh.scale.y = 0.35; t.mesh.userData.lamp.visible = false; t.mesh.userData.glow.visible = false;
      explode(t.pos.clone().add(new THREE.Vector3(0, 6, 0)), 45, true);
      const left = targetsLeft();
      if (t.creature) { t.mesh.rotation.z = 1.4; if (left === 0) { say('Nothing is standing on the field any more. Land, and put her in the hangar.', 'INTERCOM', 7); setTimeout(() => say('The radio has gone quiet. Not off. Quiet, as if someone is holding the button down and not speaking.', 'RADIO', 6), 7500); }
        else if (msgQ.length < 2) say(bagPick('sosKill', ['It folds up like wet paper. ' + left + ' left.', 'It does not scream. It just stops standing. ' + left + ' left.', 'It goes down without a sound. ' + left + ' left.']), 'INTERCOM', 3); return; }
      if (left === 0) say('All positions destroyed. Return to ' + mission.dest.name + '.', 'INTERCOM', 6);
      else say('Position destroyed. ' + left + ' remaining.', 'INTERCOM', 3);
    }
  }
  function damageCreature(d) {   // der Engel ist kein Gegner: Feuer geht durch das Licht, es bemerkt dich nur
    if (cr.mode === 'pass') { cr.mode = 'hunt'; cr.dir.copy(P.pos).sub(cr.pos).normalize(); say('It has noticed the aircraft. It turns toward you, almost glad.', '', 4); }
    cr.hit = 0.5;
    if (!cr.shot) { cr.shot = true; say(bagPick('angelShot', ['The rounds pass through the light. It does not mind.', 'It does not flinch. Fire was never going to matter.', 'You are shooting at it. It forgives you. That is worse.']), '', 4); }
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function segHitsSphere(p0, p1, c, r) {
    _a.copy(p1).sub(p0); const L2 = _a.lengthSq() || 1;
    let t = _b.copy(c).sub(p0).dot(_a) / L2; t = Math.max(0, Math.min(1, t));
    return _b.copy(p0).addScaledVector(_a, t).distanceTo(c) < r;
  }
  function updateWeapons(dt) {
    cannonCd -= dt;
    if (spec().gun && keys.Space && !walk.on && mode === 'flying' && !P.onGround && !acCam() && !cm.locked && !(spec().speerX && speerCam())) fireCannon();
    ultTick(dt);
    updateBarrage(dt); updateCruise(dt); updateHoming(dt); updateGunners(dt); updateSpeer(dt);
    updateShells(dt);
    const p0 = new THREE.Vector3();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; p0.copy(b.m.position);
      b.m.position.addScaledVector(b.v, dt); b.life -= dt;
      let hit = false;
      if (b.fx) { if (b.life <= 0) { scene.remove(b.m); bullets.splice(i, 1); } continue; }
      if (b.shell) {   // Panzergranate: Fall, Aufschlag = Explosion
        b.v.y -= 14 * dt;
        let h = b.life <= 0 || b.m.position.y < World.surfaceAt(b.m.position.x, b.m.position.z) + 1;
        if (!h && mission) for (const t of mission.targets) if (t.alive && segHitsSphere(p0, b.m.position, t.pos, 16)) { h = true; break; }
        if (!h && cr.active && segHitsSphere(p0, b.m.position, cr.pos, 150)) h = true;
        if (!h && cn.active && segHitsSphere(p0, b.m.position, cn.pos, 26)) h = true;
        if (h) { explode(b.m.position.clone(), b.rad || 32, (b.rad || 32) >= 30, b.dmg); scene.remove(b.m); bullets.splice(i, 1); }
        continue;
      }
      if (b.seek) { if (b.seek.ref && (b.seek.ref.alive === false || b.seek.ref.gone || b.seek.ref.dead)) b.seek = null; else { const L = b.v.length(); b.v.lerp(b.seek.pos.clone().sub(b.m.position).normalize().multiplyScalar(L), Math.min(1, 2.6 * dt)); } }
      if (b.ghost) b.m.scale.setScalar(1 + 0.25 * Math.sin(T * 20 + i));
      if (mission) for (const t of mission.targets) if (t.alive && segHitsSphere(p0, b.m.position, t.pos, b.explo ? 18 : 14)) { damageTarget(t, b.dmg); hit = true; break; }
      if (!hit && cr.active && segHitsSphere(p0, b.m.position, cr.pos, 150)) { damageCreature(b.dmg * 0.6); hit = true; }
      if (!hit && cn.active && segHitsSphere(p0, b.m.position, cn.pos, 26)) { cnDamage(b.dmg); hit = true; }
      if (!hit && mimicHit(b.m.position.x, b.m.position.y, b.m.position.z, b.dmg, 30)) hit = true;
      if (!hit && b.explo && b.m.position.y < World.surfaceAt(b.m.position.x, b.m.position.z) + 0.5) hit = true;
      if (hit && b.explo) explode(b.m.position.clone(), b.explo, b.explo >= 25, b.dmg, U.qn++ % 3 !== 0);
      if (hit || b.life <= 0) { scene.remove(b.m); bullets.splice(i, 1); }
    }
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i]; m.life -= dt; m.age += dt;
      if (m.target && !m.cruise && ((m.target.ref.alive === false) || m.target.ref.gone || m.target.ref.dead || (m.target.ref === cr && !cr.active))) m.target = m.homing ? homingTarget() : null;
      const lg = m.laser && laser.on && heliCamOn();
      let aimPt = lg ? laser.pt : m.target ? m.target.pos : null, turn = lg ? 4 : m.homing ? 3.2 : 2.6, vmax = m.homing ? 560 : 520;
      if (m.cruise) {   // Marschflugkörper: kurz fallen, dann in sicherer Höhe zum Ziel, am Ende Sturzflug
        vmax = 330; turn = m.age < 1.2 ? 0 : 1.3;
        const tp = m.target.pos, hd = Math.hypot(tp.x - m.m.position.x, tp.z - m.m.position.z);
        if (hd > 1100) { const ah = World.surfaceAt(m.m.position.x + m.v.x * 2, m.m.position.z + m.v.z * 2); _hv.set(tp.x, Math.max(ah, World.surfaceAt(m.m.position.x, m.m.position.z)) + 170, tp.z); aimPt = _hv; }
        else { aimPt = tp; turn = 2.4; }
        if (m.vls) { if (m.age < 1.6) { turn = 0; m.v.y += 30 * dt; } } else if (m.age < 1.2) m.v.y -= 20 * dt;
      }
      if (aimPt && turn > 0) {
        const want = aimPt.clone().sub(m.m.position).normalize(), cur = m.v.clone().normalize();
        cur.lerp(want, Math.min(1, turn * dt)).normalize();
        const spd = Math.min(vmax, m.v.length() + 260 * dt);   // Tempo vor dem Überschreiben messen
        m.v.copy(cur).multiplyScalar(spd);
      } else if (!m.cruise || m.age >= 1.2) m.v.setLength(Math.min(vmax, m.v.length() + 260 * dt));
      m.m.position.addScaledVector(m.v, dt);
      m.m.lookAt(m.m.position.clone().add(m.v));
      let boom = m.life <= 0;
      if (m.target && m.m.position.distanceTo(m.target.pos) < (m.cruise ? 30 : 24)) boom = true;
      if (lg && m.m.position.distanceTo(laser.pt) < 8) boom = true;
      if (!boom && m.m.position.y < World.surfaceAt(m.m.position.x, m.m.position.z) + 1) boom = true;
      if (boom) {
        const p = m.m.position.clone();
        explode(p, m.r || 50, !!(m.cruise || m.homing), m.dmg);
        if (m.cruise) for (let j = 0; j < 7; j++) explode(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 220, 10 + Math.random() * 40, (Math.random() - 0.5) * 220)), 80, true, 300, true);
        scene.remove(m.m); missiles.splice(i, 1);
      }
    }
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i]; b.v.y -= GB * dt;
      if (b.guided && laser.on) {
        const p = b.m.position, dy = Math.max(1, p.y - laser.pt.y), vd = -b.v.y, tt = Math.max(0.4, (-vd + Math.sqrt(vd * vd + 2 * GB * dy)) / GB);
        const ax = (laser.pt.x - p.x) / tt - b.v.x, az = (laser.pt.z - p.z) / tt - b.v.z, al = Math.hypot(ax, az), lim = 110 * dt;
        const k = al > lim ? lim / al : 1; b.v.x += ax * k; b.v.z += az * k;
      }
      b.m.position.addScaledVector(b.v, dt);
      b.m.lookAt(b.m.position.clone().add(b.v));
      if (b.m.position.y < World.heightAt(b.m.position.x, b.m.position.z) + 1) {
        explode(b.m.position.clone(), b.r || 85, b.r >= 60); if (b.r > 100) { for (let j = 0; j < 5; j++) explode(b.m.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 160, 10 + Math.random() * 30, (Math.random() - 0.5) * 160)), 70, true); } scene.remove(b.m); bombs.splice(i, 1);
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

  const U = { e: 1, boostK: 0, mode: '', noclip: 0, ghostCd: 0, zCd: 0, mapCd: 0, scan: false, zoom: 0, cleanse: 0, cleanseCd: 0, defT: 0, autoT: [0, 0, 0], speerCd: 0, strikeCd: 0, beam: null, beamT: 0, fx: [], escorts: [], clones: [], meteors: [], strikes: [], qn: 0, orbitSaid: false, escSaid: 0, pts: null, ptsT: 0, scanDiv: null };
  function ultReset() {
    U.mode = ''; U.noclip = 0; U.boostK = 0; U.e = 1; U.zoom = 0; U.cleanse = 0; U.orbitSaid = false;
    for (const k of ['ghostCd', 'zCd', 'mapCd', 'strikeCd', 'tankCd', 'speerCd']) U[k] = 0;
    if (U.beam) U.beam.visible = false;
    for (const c of U.clones) scene.remove(c.m.group); U.clones.length = 0;
    for (const c of U.escorts) scene.remove(c.m.group); U.escorts.length = 0;
    ultScan(false);
  }
  function ultSpd() { const s = spec(); let k = 1; if (U.boostK > 0.01 && s.boost) k = 1 + (s.boost.mult - 1) * U.boostK; if (U.mode === 'star' && s.star) k *= s.star.mult; if (U.mode === 'angel' && s.angel) k *= s.angel.mult; return k; }
  const ultAgi = () => U.mode === 'star' || U.mode === 'angel' ? 1.6 : 1;

  const fxMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o || 0.9, fog: false, blending: THREE.AdditiveBlending, depthWrite: false });
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  // Strahl von a nach b (Railgun, Abwehrlaser), verblasst
  function beamFx(a, b, col, w, dur) {
    const m = new THREE.Mesh(beamGeo, fxMat(col, 0.95)); m.position.copy(a); m.lookAt(b); m.scale.set(w, w, a.distanceTo(b)); m.frustumCulled = false; scene.add(m);
    const g = Models.glowSprite(col, w * 30); g.position.copy(b); scene.add(g);
    U.fx.push({ m, g, t: 0, dur: dur || 0.35, w });
  }
  // Boden entlang eines Strahls suchen
  function rayGround(from, dir, L) {
    let prev = 0;
    for (let t = 15; t < L; t += 25) { const x = from.x + dir.x * t, y = from.y + dir.y * t, z = from.z + dir.z * t; if (y < World.surfaceAt(x, z)) { let a = prev, b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (from.y + dir.y * m < World.surfaceAt(from.x + dir.x * m, from.z + dir.z * m)) b = m; else a = m; } return b; } prev = t; }
    return L;
  }
  // Railgun: durchschlägt alles auf der Linie, Explosion am Ende
  function fireRail(g, from, dir, col) {
    const L = rayGround(from, dir, 5000), end = from.clone().addScaledVector(dir, L);
    if (mission) for (const t of mission.targets) if (t.alive && segHitsSphere(from, end, t.pos, 24)) damageTarget(t, g.dmg);
    if (cn.active && segHitsSphere(from, end, cn.pos, 34)) cnDamage(g.dmg * 3);
    if (cr.active && segHitsSphere(from, end, cr.pos, 150)) damageCreature(50);
    if (L < 5000) explode(end, g.r || 40, true, g.dmg, U.qn++ % 3 !== 0);
    beamFx(from, end, col || (U.mode === 'star' ? 0xd08aff : 0x6ae8ff), 0.9, 0.35);
    Snd.rail(); gunKick = Math.max(gunKick, 0.35);
  }
  function gunDir(gun) { return gun.turret ? aimDir(new THREE.Vector3()) : forward(new THREE.Vector3()); }
  function gunFrom(gun, f) { const p = P.pos.clone().addScaledVector(f, model.radius * 0.8 + 4); if (gun.turret) p.add(new THREE.Vector3(0, -0.75, -3.7).applyQuaternion(P.quat)); return p; }
  // Panzerkanone (Sparrow, Titan): schweres Geschoss mit Fall, Explosion beim Aufschlag
  function fireShell(f, dmg, rad, from) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), bulletMat); m.add(Models.glowSprite(0xffc070, 14));
    m.position.copy(from || P.pos.clone().addScaledVector(f, model.radius + 4)); scene.add(m);
    bullets.push({ m, v: f.clone().multiplyScalar(620 + P.speed), life: 4, dmg, shell: true, rad });
    Snd.tankGun(); gunKick = 0.7;
  }
  // Geschosse mit Sonderwirkung: explosiv, Geisterkugeln, Plasma, Feuer
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x5aff9a, transparent: true, opacity: 0.7, fog: false }), fireMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a, fog: false }), plasmaMat = new THREE.MeshBasicMaterial({ color: 0xd8a0ff, fog: false });
  function fireSpecial(gun) {
    const f = gunDir(gun), from = gunFrom(gun, f);
    if (gun.rail) { fireRail(gun, from, f); return; }
    let m, v = f.clone().multiplyScalar((gun.ghost ? 420 : 780) + P.speed), seek = null;
    if (gun.ghost) { m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), ghostMat); m.add(Models.glowSprite(0x4aff8a, 22)); const t = homingTarget(); if (t && t.pos.clone().sub(P.pos).normalize().dot(f) > 0.5) seek = t; }
    else if (gun.plasma) { m = new THREE.Mesh(new THREE.SphereGeometry(1.0, 6, 4), plasmaMat); m.add(Models.glowSprite(0xb06aff, 18)); }
    else { m = new THREE.Mesh(bulletGeo, gun.fire ? fireMat : bulletMat); if (gun.fire) m.add(Models.glowSprite(0xff5a10, 9)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), f); }
    m.position.copy(from); m.position.x += (Math.random() - 0.5) * 2; m.position.y += (Math.random() - 0.5) * 1.5;
    v.x += (Math.random() - 0.5) * gun.spread; v.y += (Math.random() - 0.5) * gun.spread;
    scene.add(m); bullets.push({ m, v, life: gun.ghost ? 4.5 : 1.5, dmg: gun.dmg, explo: gun.explo, seek, ghost: gun.ghost });
    Snd.cannon();
  }
  // Dauerlaser (Tiger): zerstört alles auf der Linie
  function updateBeam(dt, on) {
    const gun = spec().gun;
    if (!U.beam) { U.beam = new THREE.Mesh(beamGeo, fxMat(0x4af0e8, 0.85)); U.beam.frustumCulled = false; scene.add(U.beam); U.beamG = Models.glowSprite(0x9afff8, 40); scene.add(U.beamG); }
    U.beam.visible = U.beamG.visible = on;
    if (!on) return;
    const f = aimDir(new THREE.Vector3()), from = gunFrom(gun, f), L = rayGround(from, f, 3500), end = from.clone().addScaledVector(f, L);
    U.beam.position.copy(from); U.beam.lookAt(end); const w = 0.5 + Math.random() * 0.25; U.beam.scale.set(w, w, L); U.beamG.position.copy(end); U.beamG.scale.setScalar(30 + Math.random() * 20);
    const d = gun.dmg * dt;
    if (mission) for (const t of mission.targets) if (t.alive && segHitsSphere(from, end, t.pos, 20)) damageTarget(t, d);
    if (cn.active && segHitsSphere(from, end, cn.pos, 34)) cnDamage(d);
    if (cr.active && segHitsSphere(from, end, cr.pos, 150)) damageCreature(1);
    mimicHit(end.x, end.y, end.z, d, 40); shipHit(end, 30, d);
    U.beamT -= dt; if (U.beamT <= 0) { U.beamT = 0.14; if (L < 3500) explode(end, 14, false, d * 2, U.qn++ % 4 !== 0); else Snd.cannon(); }
  }
  // Himmelsschlag (SPEER ohne Rückschlag, Orbitallaser, Stab Gottes)
  function orbital(pt, c) {
    const s = { pt: pt.clone(), t: 0, T: c.T, R: c.R, col: c.col, name: c.name };
    const geo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), mat = (col, o) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    s.beam = new THREE.Mesh(geo, mat(c.col, 0)); s.core = new THREE.Mesh(geo, mat(0xffffff, 0));
    for (const m of [s.beam, s.core]) { m.scale.set(1, 6000, 1); m.position.copy(s.pt).add(new THREE.Vector3(0, 3000, 0)); m.frustumCulled = false; scene.add(m); }
    s.glow = Models.glowSprite(c.col, 60); s.glow.position.copy(s.pt).add(new THREE.Vector3(0, 4, 0)); scene.add(s.glow);
    U.strikes.push(s); Snd.speerCharge(c.T);
  }
  function orbitalHit(s) {
    const p = s.pt, R = s.R; for (const m of [s.beam, s.core, s.glow]) scene.remove(m);
    explode(p.clone().add(new THREE.Vector3(0, 30, 0)), R * 0.6, true, 1e6, false); booms[booms.length - 1].dur = R > 1500 ? 6 : 2.5;
    const n = Math.min(10, Math.round(R / 200)); for (let j = 0; j < n; j++) { const a = j / n * 6.283, r = R * (0.3 + Math.random() * 0.5), q = new THREE.Vector3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); q.y = World.heightAt(q.x, q.z) + 20; explode(q, Math.max(80, R * 0.1), true, 1e6, true); }
    if (mission) for (const t of mission.targets) if (t.alive && t.pos.distanceTo(p) < R) damageTarget(t, 1e6);
    for (const ap of World.airportsNear(p.x, p.z, R)) if (ap.mimic && !ap.gone && !ap.dead) killMimic(ap);
    shipHit(new THREE.Vector3(p.x, World.heightAt(p.x, p.z), p.z), R, 1e6);
    if (cn.active && cn.pos.distanceTo(p) < R) cnEnd('kill');
    if (cr.active && cr.pos.distanceTo(p) < R * 1.5) { cr.hp = 0; cr.mode = 'retreat'; }
    const f = $('flash'); if (camera.position.distanceTo(p) < R * 3) { f.style.transition = 'none'; f.style.opacity = R > 1500 ? 1 : 0.6; setTimeout(() => { f.style.transition = 'opacity 1.6s'; f.style.opacity = 0; setTimeout(() => { f.style.transition = ''; }, 1700); }, 200); }
  }
  function fireSpeerX() {
    const x = spec().speerX; if (!x || !speerCam() || !laser.on) return;
    if (U.speerCd > 0) { say(x.name + ': recharging, ' + Math.ceil(U.speerCd) + ' s.', 'UPLINK', 2); return; }
    U.speerCd = x.cd; P.ammo.speer = 0; orbital(laser.pt, x);
    say(x.name + ': point received. This time the sky knows who sent it.', 'UPLINK', 3);
  }
  // Bombenruf (Tiger): Markierung, dann fallen Bomben aus dem Nebel
  function ultStrike(pt) {
    if (U.strikeCd > 0) { say('Bombers still on their way back. ' + Math.ceil(U.strikeCd) + ' s.', 'RADIO', 2); return; }
    U.strikeCd = spec().strike.cd;
    const mk = Models.glowSprite(0xff2a10, 30); mk.position.copy(pt).add(new THREE.Vector3(0, 3, 0)); scene.add(mk);
    U.meteors.push({ kind: 'mark', g: mk, t: 0, T: 3.2, pt: pt.clone() });
    say('Target marked. Something heavy is already falling.', 'RADIO', 3); Snd.beep(true);
  }
  // Meteorschauer (Shade): weit sichtbar, nicht auf sich selbst
  function ultMeteor(x, z) {
    const s = spec().meteor;
    if (U.mapCd > 0) { say('The sky has not closed yet. ' + Math.ceil(U.mapCd) + ' s.', 'SYSTEM', 2.5); return; }
    if (Math.hypot(x - P.pos.x, z - P.pos.z) < 2500) { say('Too close. The stars will not fall on their own caller.', 'SYSTEM', 3); return; }
    U.mapCd = s.cd; const dir = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
    for (let i = 0; i < 30; i++) {
      const r = Math.sqrt(Math.random()) * 420, a = Math.random() * 6.283, tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r, to = new THREE.Vector3(tx, World.heightAt(tx, tz), tz);
      const from = to.clone().add(new THREE.Vector3(dir.x * 1600, 2800, dir.z * 1600)), g = new THREE.Group();
      g.add(Models.glowSprite(0xff9aff, 140)); g.add(Models.glowSprite(0xffffff, 50)); for (let k = 1; k < 5; k++) { const t2 = Models.glowSprite(0xb070ff, 110 - k * 18); t2.position.set(dir.x * k * 30, k * 52, dir.z * k * 30); g.add(t2); }
      g.traverse((q) => { q.frustumCulled = false; }); g.position.copy(from); g.visible = false; scene.add(g);
      U.meteors.push({ kind: 'met', g, from, to, t: -i * 0.24 - Math.random() * 0.2, T: 3.2 });
    }
    say('Somewhere ' + (Math.hypot(x - P.pos.x, z - P.pos.z) / 1000).toFixed(1) + ' km away, the sky begins to fall.', 'SYSTEM', 4); Snd.trumpets(false);
    closeMap();
  }
  // Schattenteleport (Wraith)
  function ultTeleport(x, z) {
    if (U.mapCd > 0) { say('The shadow has not come back yet. ' + Math.ceil(U.mapCd) + ' s.', 'SYSTEM', 2.5); return; }
    U.mapCd = spec().teleport.cd;
    shadowPuff(P.pos);
    const agl = Math.max(120, P.pos.y - World.surfaceAt(P.pos.x, P.pos.z));
    P.pos.x = x; P.pos.z = z; P.pos.y = World.surfaceAt(x, z) + agl; hcPrev.copy(P.pos);
    shadowPuff(P.pos); camQuat.copy(P.quat); hl.tgt = null; hl.locked = false; grace = Math.max(grace, 1.5);
    const fd = $('fade'); fd.style.transition = 'none'; fd.style.background = '#2a0404'; fd.style.opacity = 0.92; setTimeout(() => { fd.style.transition = 'opacity .9s'; fd.style.opacity = 0; setTimeout(() => { fd.style.background = ''; fd.style.transition = ''; }, 950); }, 140);
    Snd.cloak(true); say(bagPick('tp', ['A shadow folds over the aircraft. It opens somewhere else.', 'Something smiles in the dark between here and there.', 'The fog does not see her leave. It does not see her arrive.']), '', 3);
    closeMap();
  }
  function shadowPuff(p) {
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Models.glowSprite(0, 1).material.map, color: i % 3 ? 0x050002 : 0x8a0a06, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
      s.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 40)); s.scale.setScalar(30 + Math.random() * 40); scene.add(s);
      U.fx.push({ g: s, t: 0, dur: 1.6 + Math.random(), grow: 1.8, v: new THREE.Vector3((Math.random() - 0.5) * 30, 10 + Math.random() * 20, (Math.random() - 0.5) * 30) }); }
  }
  function closeMap() { showMap = false; $('bigmapWrap').classList.add('hidden'); mapAim = false; $('bigmapWrap').classList.remove('aim'); if (mode === 'flying' && !paused && !document.pointerLockElement) { lookBlock = performance.now() + 300; lockPtr(); } }
  // Klon (Courier): eine Kopie wird wie eine Kanonenkugel nach vorn geschossen
  function ultClone() {
    if (U.zCd > 0) { say('The next copy is not ready. ' + Math.ceil(U.zCd) + ' s.', 'SYSTEM', 2); return; }
    U.zCd = spec().clone.cd;
    const m = BUILD[P.key](), am = new THREE.MeshBasicMaterial({ color: 0x8ad0ff, transparent: true, opacity: 0.45, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    m.group.traverse((o) => { if (o.isMesh) o.material = am; }); m.group.position.copy(P.pos); m.group.quaternion.copy(P.quat); scene.add(m.group);
    // wie eine Kanonenkugel: schnell nach vorn (oder zum Laserpunkt), danach nur noch Schwerkraft – keine Lenkung
    const dir = cockpit && laser.on ? laser.pt.clone().sub(P.pos).normalize() : forward(new THREE.Vector3());
    U.clones.push({ m, v: dir.multiplyScalar(Math.max(40, P.speed)), t: 0, hits: 0, cands: homingCands() });   // gleiche Geschwindigkeit wie sie selbst, dann nur Schwerkraft
    say('A copy of her peels away and flies on ahead, falling.', 'SYSTEM', 3); Snd.cloak(true);
  }
  // Begleitjäger (Kraken): starten vom Hangardeck, kreisen um das Schiff und schießen selbst
  function ultEscort() {
    const s = spec().escort;
    if (U.escorts.length) { say('The escorts are still out.', 'HANGAR DECK', 2); return; }
    if (U.zCd > 0) { say('The deck crew is still refuelling. ' + Math.ceil(U.zCd) + ' s.', 'HANGAR DECK', 2); return; }
    U.zCd = s.cd;
    for (let i = 0; i < s.n; i++) {
      const m = s.ghost ? sqShipModel() : Models.ultLook('cessna', BUILD.cessna()); if (s.ghost) scene.remove(m.group); m.group.position.copy(P.pos).add(new THREE.Vector3((i - 1) * 6, -26, 20 + i * 8).applyQuaternion(P.quat)); scene.add(m.group);
      U.escorts.push({ m, a: P.yaw + i * 2.1, t: 0, dur: s.dur, cd: Math.random() * 0.4, drop: 1.2 + i * 0.5, v: new THREE.Vector3() });
    }
    if (s.ghost) { say(bagPick('sqWing', ['Out of the veil, three old Raiders. They fall in beside you without a word.', 'The squadron is here. Their engines make no sound at all.', 'Three shapes in the fog, then three Raiders. They rock their wings once.']), '', 4); Snd.cloak(true); } else { say('Hangar deck open. ' + s.n + ' escorts away. They know what to look for.', 'HANGAR DECK', 3.5); Snd.missile(); }
  }
  // Senkrechtstart (Titan): Marschflugkörper nach oben, sie suchen sich ihre Ziele selbst
  function ultVls() {
    const s = spec().vls;
    if (U.zCd > 0) { say('Cells reloading. ' + Math.ceil(U.zCd) + ' s.', 'SYSTEM', 2); return; }
    if (P.ammo.cm <= 0) { say('All launch cells empty.', 'SYSTEM', 2); return; }
    const c = homingCands().filter((q) => q.pos.distanceTo(P.pos) > 300).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos));
    if (cm.tgt) c.unshift(cm.tgt);
    if (!c.length) { say('No targets for the cells. Mark one on the map (M), or find something.', 'SYSTEM', 3); return; }
    U.zCd = s.cd; const n = Math.min(s.n, P.ammo.cm);
    for (let i = 0; i < n; i++) {
      const t = c[i % c.length]; P.ammo.cm--;
      launchMissile({ cruise: true, vls: true, target: { pos: t.pos.clone(), ref: t.ref }, r: 240, dmg: 1600, side: 0 });
      const m = missiles[missiles.length - 1]; m.m.position.copy(P.pos).add(new THREE.Vector3((i % 2 - 0.5) * 4, 14, -12 + i * 4).applyQuaternion(P.quat)); m.v.set(P.vel.x, 70, P.vel.z); m.delay = i * 0.25;
    }
    say(n + ' cruise missiles out of the cells. ' + P.ammo.cm + ' left.', 'SYSTEM', 3); Snd.missile(); cm.tgt = null; cm.locked = false;
  }
  // Durch alles hindurch (Raider X, Phantom Z)
  function ultGhost(c, vis) {
    if (U.noclip > 0) return;
    if (U.ghostCd > 0) { say('Not yet. The world still remembers where she was. ' + Math.ceil(U.ghostCd) + ' s.', 'SYSTEM', 2.5); return; }
    U.noclip = c.dur; U.ghostCd = c.cd + c.dur; U.ghostVis = vis;
    if (vis) setCloak(true); else P.cloak = true;
    Snd.cloak(true); say('She passes out of the world. ' + c.dur + ' seconds. Be above the ground when it ends.', 'SYSTEM', 4);
  }
  function ultGhostEnd() {
    U.noclip = 0;
    if (U.ghostVis) setCloak(false); else if (!U.mode) P.cloak = false;
    Snd.cloak(false);
    const g = World.surfaceAt(P.pos.x, P.pos.z);
    if (P.pos.y - model.gearY * 0.5 < g || World.hitWhat(P.pos.x, P.pos.y, P.pos.z)) { crash('ghost'); return; }
    say('She is solid again.', 'SYSTEM', 2);
  }
  // Modi auf X: Stern, Engel, Schatten
  function ultMode() {
    const s = spec(), m = s.star ? 'star' : s.angel ? 'angel' : s.shadow ? 'shadow' : '';
    if (!m) return false;
    U.mode = U.mode === m ? '' : m; P.cloak = !!U.mode || U.noclip > 0;
    Snd.cloak(!!U.mode);
    if (U.mode === 'star') say('Star Mode. The fog loses her among the stars.', 'SYSTEM', 2.5);
    else if (U.mode === 'angel') { say('Angel Mode. Nothing that hunts in the fog will touch her.', 'SYSTEM', 3); Snd.trumpets(false); }
    else if (U.mode === 'shadow') say('She becomes a shadow. Nothing out there sees a shadow.', 'SYSTEM', 2.5);
    else say(m === 'star' ? 'Star Mode off.' : m === 'angel' ? 'Angel Mode off.' : 'Shadow off.', 'SYSTEM', 1.8);
    return true;
  }
  // CLEANSE (Shroud): Licht, bis alles weiß ist, dann ist alles Feindliche im Umkreis von 10 km tot
  function ultCleanse() {
    const c = spec().cleanse; if (!c) return;
    if (U.cleanse > 0) return;
    if (U.cleanseCd > 0) { say('CLEANSE: ' + Math.ceil(U.cleanseCd) + ' s.', 'SYSTEM', 2); return; }
    U.cleanse = 0.001; U.cleanseCd = c.cd; Snd.trumpets(false); say('CLEANSE. Do not look at the light.', '', 3);
  }
  function cleanseHit() {
    const R = spec().cleanse.R, x = P.pos.x, z = P.pos.z; let n = 0;
    if (mission) for (const t of mission.targets) if (t.alive && Math.hypot(t.pos.x - x, t.pos.z - z) < R) { damageTarget(t, 1e6); n++; }
    for (const ap of World.airportsNear(x, z, R)) if (ap.mimic && !ap.gone && !ap.dead) { killMimic(ap); n++; }
    for (const sm of World.shipMimicsNear(x, z, R)) if (!sm.c.dead) { shipHit(new THREE.Vector3(sm.x, sm.h, sm.z), 200, 1e6); n++; }
    if (wd.active && wd.g && wd.mode !== 'dead' && Math.hypot(wd.g.position.x - x, wd.g.position.z - z) < R) { wdKill('cleanse'); n++; }
    if (cn.active) { cnEnd('kill'); n++; }
    if (cr.active) { cr.active = false; cr.mesh.visible = false; cr.cool = 600; n++; }
    if (eat) { eat.g && eat.g.userData.setOpen && eat.g.userData.setOpen(0); eat = null; }
    clearFlak(); clearEvents();
    setTimeout(() => say(n ? 'When the light fades, the fog is empty for ten kilometres. Nothing is breathing in it.' : 'When the light fades, the fog is empty. It was empty before. Now it is sure.', '', 5), 1800);
  }
  // Scan-Ansicht: Gelände als Punkte, durch jeden Nebel
  function ultScan(on) {
    U.scan = on;
    if (!U.scanDiv) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;background:repeating-linear-gradient(0deg,rgba(40,255,190,.05) 0 2px,transparent 2px 4px),radial-gradient(ellipse at center,rgba(0,40,30,.15),rgba(0,30,20,.55));display:none'; document.body.appendChild(d); U.scanDiv = d; }
    U.scanDiv.style.display = on ? 'block' : 'none';
    if (!U.pts) { const N = 150, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * N * 3), 3)); U.pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x5affc8, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false })); U.pts.frustumCulled = false; U.pts.userData.N = N; scene.add(U.pts); U.marks = []; }
    U.pts.visible = on; U.ptsT = 0; for (const m of U.marks) m.visible = false;
  }
  // Gelände-Raster: zeilenweise über die Frames verteilt, Höhen je Zelle zwischengespeichert (kein Ruckeln)
  const scanH = new Map();
  function scanTick(dt) {
    if (!U.scan) return;
    const N = U.pts.userData.N, S = 32, a = U.pts.geometry.attributes.position.array;
    if (U.scanRow === undefined || U.scanRow >= N) { U.scanRow = 0; U.scanCx = Math.round(P.pos.x / S); U.scanCz = Math.round(P.pos.z / S); if (scanH.size > 120000) scanH.clear(); }
    const cx = U.scanCx, cz = U.scanCz, end = Math.min(N, U.scanRow + 10);
    for (let ix = U.scanRow; ix < end; ix++) { let i = ix * N * 3; for (let iz = 0; iz < N; iz++) { const gx = cx + ix - N / 2, gz = cz + iz - N / 2, k = gx * 100003 + gz; let h = scanH.get(k); if (h === undefined) { h = World.surfaceAt(gx * S, gz * S) + 1; scanH.set(k, h); } a[i++] = gx * S; a[i++] = h; a[i++] = gz * S; } }
    U.scanRow = end; U.pts.geometry.attributes.position.needsUpdate = true;
    U.ptsT -= dt; if (U.ptsT > 0) return; U.ptsT = 0.25;
    const list = homingCands(); while (U.marks.length < list.length) { const s = Models.glowSprite(0xff4030, 60); scene.add(s); U.marks.push(s); }
    U.marks.forEach((s, k) => { s.visible = k < list.length; if (s.visible) s.position.copy(list[k].pos).y += 12; });
  }
  // Engelsfackeln (Terror): Fächer wie Flügel, lenken sofort alles ab
  function angelFlares() {
    const f = forward(new THREE.Vector3()), r = new THREE.Vector3(1, 0, 0).applyQuaternion(P.quat);
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
      const a = 0.25 + i * 0.16, g = Models.glowSprite(0xfff0c0, 70); g.position.copy(P.pos).addScaledVector(f, -10); scene.add(g);
      const v = r.clone().multiplyScalar(sx * Math.cos(a) * 70).add(new THREE.Vector3(0, Math.sin(a) * 60 - 10, 0)).addScaledVector(f, P.speed * 0.4 - i * 3);
      flares.push({ g, v, t: 0 });
    }
    if (cn.active && cn.phase !== 'quiet') { say('The flares open like wings. The record stops. Whatever it was, it believed them.', '', 5); cnEnd('flare'); }
    if (cr.active && cr.mode === 'hunt') { cr.mode = 'retreat'; say('It turns to the wings of light, and away from you.', '', 3.5); }
    clearFlak();
  }
  function ultHasGun2() { return !!spec().gun2; }
  let gun2Cd = 0;
  // Tank (Sparrow), Bombenruf (Tiger): B
  function ultB() {
    const s = spec();
    if (s.tank) { if (U.tankCd > 0 || (P.ammo.tank || 0) <= 0 || P.onGround) return true; U.tankCd = s.tank.cd; P.ammo.tank--; const f = forward(new THREE.Vector3()); fireShell(f, s.tank.dmg, s.tank.r, P.pos.clone().addScaledVector(f, 8).add(new THREE.Vector3(0, -1.2, 0).applyQuaternion(P.quat))); return true; }
    if (s.strike && heliCamOn()) { if (laser.on) ultStrike(laser.pt); return true; }
    if (s.gun2) return true;
    return false;
  }
  function ultZ() {
    const s = spec();
    if (s.clone) ultClone(); else if (s.escort) ultEscort(); else if (s.vls) ultVls(); else if (s.ghostZ) ultGhost(s.ghostZ, false);
    else if (s.zoom && heliCamOn()) { U.zoom = (U.zoom + 1) % 3; say('Zoom ' + ['×1', '×2', '×4'][U.zoom], 'SYSTEM', 1.2); }
  }
  // Terror: Kanonen feuern von selbst, im Kamerabild kreist sie
  function terrorAuto(dt) {
    if (!spec().gsAuto || P.onGround) return;
    if (gsCam()) return;
    let tgt = null, bd = 1600;
    if (mission) for (const t of mission.targets) if (t.alive) { const d = t.pos.distanceTo(P.pos); if (d < bd) { bd = d; tgt = t.pos; } }
    if (!tgt && cn.active && cn.phase !== 'quiet' && cn.dist < 1600) tgt = cn.pos;
    if (!tgt) return;
    const W = [GSU(0), GSU(1)];
    for (let i = 0; i < 2; i++) { U.autoT[i] -= dt; if (U.autoT[i] > 0 || !P.ammo.gs[i]) continue; U.autoT[i] = i ? 0.6 : 0.12; P.ammo.gs[i]--;
      const from = P.pos.clone().add(new THREE.Vector3(-3, -1, -4).applyQuaternion(P.quat)), to = tgt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16));
      if (W[i].rail) fireRail(W[i], from, to.clone().sub(from).normalize(), 0xff3a1a); else { tracer(from, to); explode(to, W[i].r, false, W[i].dmg, true); if (Math.random() < 0.3) Snd.cannon(); } }
  }
  const GSU = (i) => { const s = spec(); return i === 0 ? (s.gsHe ? Object.assign({}, GS[0], { name: '25MM HE', r: 22, dmg: 34, quiet: true }) : GS[0]) : i === 1 ? (s.gsRail ? Object.assign({}, GS[1], { name: 'RAILGUN', cd: 0.1, ammo: 400, rail: true, dmg: 700, r: 40 }) : GS[1]) : s.gsRod ? Object.assign({}, GS[2], { name: 'ROD', cd: 6, ammo: 12, rod: true }) : GS[2]; };
  function ultTick(dt) {
    const s = spec(), fl = mode === 'flying';
    for (const k of ['ghostCd', 'zCd', 'mapCd', 'cleanseCd', 'strikeCd', 'tankCd']) if (U[k] > 0) U[k] -= dt;
    if (U.speerCd > 0) { U.speerCd -= dt; if (U.speerCd <= 0 && s.speerX) P.ammo.speer = 1; }
    gun2Cd -= dt;
    // Boost: Z halten, lädt sich wieder auf
    if (s.boost) { const want = fl && !P.onGround && (s.boost.key ? keys[s.boost.key] : keys.KeyZ || keys.KeyY) && U.e > 0.02 && !walk.on; if (want) U.e = Math.max(0, U.e - dt / s.boost.dur); else U.e = Math.min(1, U.e + dt / s.boost.charge); const was = U.boostK > 0.5; U.boostK += ((want ? 1 : 0) - U.boostK) * Math.min(1, 5 * dt); if (!was && U.boostK > 0.5) Snd.missile(); } else U.boostK = 0;
    if (U.noclip > 0 && fl) { U.noclip -= dt; const L = Math.ceil(U.noclip); if (L !== U.ncN && L <= 3 && L > 0) { U.ncN = L; Snd.beep(L <= 1); } if (U.noclip <= 0) ultGhostEnd(); }
    if (!fl && U.mode) { U.mode = ''; }
    if (fl && s.gun2 && keys.KeyB && !walk.on && !P.onGround && gun2Cd <= 0 && (P.ammo.gun2 || 0) > 0) { gun2Cd = s.gun2.cd; P.ammo.gun2--; const f = forward(new THREE.Vector3()); fireRail(s.gun2, P.pos.clone().addScaledVector(f, model.radius + 4), f); }
    if (s.gun && s.gun.beam) updateBeam(dt, fl && keys.Space && !walk.on && !P.onGround); else if (U.beam) U.beam.visible = U.beamG.visible = false;
    // Cleanse: heller und heller, dann weiß
    if (U.cleanse > 0) { U.cleanse += dt; const k = Math.min(1, U.cleanse / 3), f = $('flash'); f.style.transition = 'none'; f.style.background = '#ffffff'; f.style.opacity = k * k;
      if (U.cleanse >= 3 && !U.cleansed) { U.cleansed = true; f.style.opacity = 1; if (fl) cleanseHit(); }
      if (U.cleanse >= 3.6) { U.cleanse = 0; U.cleansed = false; f.style.transition = 'opacity 2.6s'; f.style.opacity = 0; setTimeout(() => { f.style.transition = ''; f.style.background = ''; }, 2700); } }
    // Abwehrlaser (Tiger): tötet, was nahe kommt
    if (s.autoDef && fl && !P.onGround) { U.defT -= dt; if (U.defT <= 0) { U.defT = 0.5; const zap = (p, col) => beamFx(P.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), p.clone(), col || 0xff3a3a, 0.35, 0.25);
      if (cn.active && cn.phase !== 'quiet' && cn.dist < 1600) { zap(cn.pos); say('The defence laser found it before you did. The record stops.', 'SYSTEM', 4); cnEnd('kill'); }
      for (let i = flak.length - 1; i >= 0; i--) if (flak[i].g.position.distanceTo(P.pos) < 400) { zap(flak[i].g.position); scene.remove(flak[i].g); flak.splice(i, 1); }
      if (mission) for (const t of mission.targets) if (t.alive && t.pos.distanceTo(P.pos) < 900) { zap(t.pos); damageTarget(t, 1e6); break; }
      if (phantom && phantom.g.position.distanceTo(P.pos) < 900) { zap(phantom.g.position); scene.remove(phantom.g); phantom = null; }
      for (const sm of World.shipMimicsNear(P.pos.x, P.pos.z, 900)) if (!sm.c.dead) { const q = new THREE.Vector3(sm.x, sm.h, sm.z); zap(q); shipHit(q, 200, 1e6); } } }
    // Phantom: schneller als alles, was jagt
    if (s.escape && fl && P.speed > 280) { if (cn.active && cn.phase !== 'quiet' && cn.scare <= 0) { say('The record falls behind and fades. It cannot keep up.', '', 4); cnEnd('lost'); } if (cr.active && cr.mode === 'hunt') { cr.mode = 'retreat'; if (T - U.escSaid > 20) { U.escSaid = T; say('It falls behind. It was never this fast.', '', 3); } } }
    if (s.gsAuto) terrorAuto(dt);
    scanTick(dt);
    // Effekte
    for (let i = U.fx.length - 1; i >= 0; i--) { const q = U.fx[i]; q.t += dt; const k = q.t / q.dur;
      if (q.m) { q.m.material.opacity = Math.max(0, 0.95 * (1 - k)); const w = q.w * (1 - k * 0.6); q.m.scale.x = q.m.scale.y = w; }
      if (q.g) { q.g.material.opacity = Math.max(0, (q.v ? 0.9 : 1) * (1 - k)); if (q.v) { q.g.position.addScaledVector(q.v, dt); q.g.scale.multiplyScalar(1 + (q.grow - 1) * dt); } }
      if (k >= 1) { if (q.m) scene.remove(q.m); if (q.g) scene.remove(q.g); U.fx.splice(i, 1); } }
    for (let i = U.strikes.length - 1; i >= 0; i--) { const q = U.strikes[i]; q.t += dt; const k = Math.min(1, q.t / q.T), w = (2 + k * k * 70) * Math.max(0.25, q.R / 2600);
      q.beam.scale.set(w * 2.4, 6000, w * 2.4); q.beam.material.opacity = 0.12 + 0.35 * k; q.core.scale.set(w * 0.5, 6000, w * 0.5); q.core.material.opacity = 0.3 + 0.6 * k; q.glow.scale.setScalar(60 + k * k * 900 * Math.max(0.3, q.R / 2600)); q.glow.material.opacity = 0.6 + 0.4 * Math.random();
      if (q.t >= q.T) { orbitalHit(q); U.strikes.splice(i, 1); } }
    for (let i = U.meteors.length - 1; i >= 0; i--) { const q = U.meteors[i]; q.t += dt;
      if (q.kind === 'mark') { q.g.scale.setScalar(30 + Math.sin(T * 12) * 10); if (q.t >= q.T) { scene.remove(q.g); U.meteors.splice(i, 1); for (let j = 0; j < 8; j++) { const p = q.pt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 120, 900 + j * 40, (Math.random() - 0.5) * 120)), m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 4.5, 6).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a2e30, flatShading: true })); m.position.copy(p); scene.add(m); bombs.push({ m, v: new THREE.Vector3(0, -120, 0), r: 90 }); } } continue; }
      if (q.t < 0) continue; q.g.visible = true; const k = Math.min(1, q.t / q.T); q.g.position.lerpVectors(q.from, q.to, k * k);
      if (k >= 1) { scene.remove(q.g); U.meteors.splice(i, 1); explode(q.to.clone().add(new THREE.Vector3(0, 6, 0)), 150, true, 1500, Math.random() < 0.6); } }
    for (let i = U.clones.length - 1; i >= 0; i--) { const c = U.clones[i]; c.t += dt; const g = c.m.group;
      // ballistisch: Schwerkraft und etwas Luftwiderstand, keine Lenkung
      c.v.y -= 9.81 * dt; c.v.multiplyScalar(1 - 0.02 * dt); g.position.addScaledVector(c.v, dt); g.lookAt(g.position.clone().add(c.v)); g.rotateY(Math.PI);
      const hitT = c.cands.find((q) => q.pos && q.pos.distanceTo(g.position) < 26), gy = World.surfaceAt(g.position.x, g.position.z);
      if (hitT || g.position.y < gy + 2 || c.t > 25) {
        const p = g.position.clone(); if (p.y < gy + 2) p.y = gy + 2;
        if (!hitT && c.hits < 2 && c.t < 25 && c.v.length() > 90 && c.v.y > -0.5 * c.v.length()) {   // flacher Aufschlag: springt wie eine Kanonenkugel weiter
          c.hits++; explode(p, 150, true, 1200); c.v.y = Math.abs(c.v.y) * 0.35 + 8; c.v.multiplyScalar(0.62); g.position.y = gy + 3; continue; }
        scene.remove(g); U.clones.splice(i, 1); explode(p, 260, true, 3000); for (let j = 0; j < 5; j++) explode(p.clone().addScaledVector(c.v.clone().setY(0).normalize(), 40 + j * 45).add(new THREE.Vector3((Math.random() - 0.5) * 60, 8, (Math.random() - 0.5) * 60)), 90, true, 800, true); } }
    for (let i = U.escorts.length - 1; i >= 0; i--) { const c = U.escorts[i], g = c.m.group; c.t += dt; for (const p of c.m.props) p.rotation.z += 40 * dt;
      let want;
      if (c.t < c.drop) want = g.position.clone().add(new THREE.Vector3(0, -40, 0));
      else if (c.t > c.dur || mode !== 'flying') want = P.pos.clone().add(new THREE.Vector3(0, -24, 0));
      else { c.a += dt * 0.45; want = P.pos.clone().add(new THREE.Vector3(Math.cos(c.a) * 320, 40 + Math.sin(c.a * 2) * 30, Math.sin(c.a) * 320)); }
      const d = want.clone().sub(g.position), L = d.length(); c.v.lerp(d.normalize().multiplyScalar(Math.min(120, 30 + L)), Math.min(1, 2 * dt)); g.position.addScaledVector(c.v, dt);
      if (c.v.lengthSq() > 1) { g.lookAt(g.position.clone().sub(c.v)); }
      if (c.t > c.dur && L < 30) { scene.remove(g); U.escorts.splice(i, 1); continue; }
      c.cd -= dt; if (c.cd > 0 || c.t < c.drop || c.t > c.dur) continue; c.cd = 0.3;
      let tgt = null, bd = 1400, ref = null;
      if (mission) for (const t of mission.targets) if (t.alive) { const dd = t.pos.distanceTo(g.position); if (dd < bd) { bd = dd; tgt = t.pos; ref = t; } }
      if (cn.active && cn.phase !== 'quiet' && cn.pos.distanceTo(g.position) < bd) { tgt = cn.pos; ref = 'cn'; }
      if (!tgt) continue;
      tracer(g.position.clone(), tgt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, 0, (Math.random() - 0.5) * 10)));
      if (ref === 'cn') cnDamage(40); else { explode(tgt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 12, 2, (Math.random() - 0.5) * 12)), 14, false, 40, true); }
      if (Math.random() < 0.3) Snd.cannon(); }
    if (model && model.ultFx) model.ultFx.anim(T, { boost: U.boostK, mode: U.mode, cleanse: U.cleanse > 0 ? Math.min(1, U.cleanse / 3) : 0 });
  }
  function ultHud(sw) {
    const s = spec(); if (!s.ult) return;
    const cd = (v) => v > 0 ? Math.ceil(v) + 's' : 'READY';
    sw.push('<span class="cloakOn">◆ ' + s.ult.toUpperCase() + ' ' + s.ultN + '/' + s.ultAll + '</span>');
    if (s.boost) sw.push('BOOST (' + (s.boost.key === 'KeyK' ? 'K' : 'Z') + ') ' + '▮'.repeat(Math.round(U.e * 8)) + '▯'.repeat(8 - Math.round(U.e * 8)) + (U.boostK > 0.5 ? ' · BURN' : ''));
    if (s.tank) sw.push('TANK CANNON (B) ' + (P.ammo.tank || 0));
    if (s.gun2) sw.push(s.gun2.name + ' ' + (P.ammo.gun2 || 0));
    if (s.ghostX || s.ghostZ) sw.push('<span class="' + (U.noclip > 0 ? 'cloakOn' : '') + '">' + (s.ghostX ? 'GHOST (X) ' : 'NOCLIP (Z) ') + (U.noclip > 0 ? Math.ceil(U.noclip) + 's LEFT' : cd(U.ghostCd)) + '</span>');
    if (s.star || s.angel || s.shadow) sw.push('<span class="' + (U.mode ? 'cloakOn' : '') + '">' + (s.star ? 'STAR MODE' : s.angel ? 'ANGEL MODE' : 'SHADOW') + ' (X) ' + (U.mode ? 'ON' : 'OFF') + '</span>');
    if (s.teleport) sw.push('SHADOW TELEPORT (M + click) ' + cd(U.mapCd));
    if (s.meteor) sw.push('METEOR SHOWER (M + click) ' + cd(U.mapCd));
    if (s.clone) sw.push('CLONE STRIKE (Z) ' + cd(U.zCd));
    if (s.escort) sw.push('ESCORTS (Z) ' + (U.escorts.length ? U.escorts.length + ' OUT' : cd(U.zCd)));
    if (s.vls) sw.push('VERTICAL LAUNCH (Z) ' + cd(U.zCd));
    if (s.strike) sw.push('BOMB CALL (C, B) ' + cd(U.strikeCd));
    if (s.zoom) sw.push('ZOOM (C, Z) ' + ['×1', '×2', '×4'][U.zoom]);
    if (s.autoDef) sw.push('DEFENCE LASER · ARMED');
    if (s.speerX) sw.push(s.speerX.name + ' (C, Space) ' + (U.strikes.length ? 'FALLING' : cd(U.speerCd)));
    if (s.scan) sw.push('<span class="' + (U.scan ? 'cloakOn' : '') + '">SCAN (J) ' + (U.scan ? 'ON' : 'OFF') + '</span>');
    if (s.cleanse) sw.push('<span class="' + (U.cleanse > 0 ? 'cloakOn' : '') + '">CLEANSE (U) ' + (U.cleanse > 0 ? '…' : cd(U.cleanseCd)) + '</span>');
    if (s.gsAuto) sw.push(cockpit ? 'SHE CIRCLES ON HER OWN' : 'GUNS FIRE ON THEIR OWN'); if (s.gsRail || s.gsRod) sw.push((s.gsRail ? 'R RAILGUN ' : '') + (s.gsRod ? '· 105: ROD' : ''));
  }

  /* ================= Das Wesen ================= */
  const ANGEL_SCALE = 26;   // der Engel füllt fast den ganzen Himmel
  const cr = { active: false, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), hp: 200, maxHp: 200, mode: 'hunt', cool: 110, age: 0, hit: 0, seen: false, mesh: Models.buildCreature(), dist: 9999 };
  cr.mesh.visible = false; cr.mesh.scale.setScalar(ANGEL_SCALE); scene.add(cr.mesh);
  for (const gl of cr.mesh.userData.glows) gl.scale.multiplyScalar(0.3);   // Lichthof nicht mitwachsen lassen, sonst wird das Bild weiß
  function trySpawn(force) {   // force: 'hunt' | 'pass' (Testmenü)
    if (!force) {
      if (P.speed > 100) { cr.cool = 60; return; }
      if (P.cloak && Math.random() < 0.8) { cr.cool = 70; return; }
      if (cn.active) { cr.cool = 90; return; }
      const near = World.nearestAirport(P.pos.x, P.pos.z, 2300);
      if (near) return;
    }
    const f = forward(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize();
    const a = (Math.random() - 0.5) * 2.2;
    const back = new THREE.Vector3(-f.x, 0, -f.z);
    back.applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    const pass = force ? force === 'pass' : Math.random() < (cr.seen ? 0.5 : 0.8);
    if (pass) {
      const th = Math.random() * 6.283, sg = Math.random() < 0.5 ? 1 : -1;
      cr.pos.set(P.pos.x + Math.cos(th) * 3500, 0, P.pos.z + Math.sin(th) * 3500);
      cr.pos.y = Math.max(P.pos.y + 150 + Math.random() * 350, World.surfaceAt(cr.pos.x, cr.pos.z) + 400);
      cr.dir.set(-Math.sin(th) * sg - Math.cos(th) * 0.12, 0, Math.cos(th) * sg - Math.sin(th) * 0.12).normalize();
    } else {
      cr.pos.copy(P.pos).addScaledVector(back, 2600);
      cr.pos.y = Math.max(P.pos.y + (Math.random() - 0.3) * 160, World.surfaceAt(cr.pos.x, cr.pos.z) + 220);
      cr.dir.copy(back).multiplyScalar(-1);
    }
    cr.active = true; cr.mode = pass ? 'pass' : 'hunt'; cr.age = 0; cr.gunnerMsg = false; cr.hp = cr.maxHp = cr.maxHp * 1.0; cr.hp = cr.maxHp; cr.mesh.visible = true;
    cr.close = false; cr.shot = false; cr.hold = 0;
    Snd.trumpets(false);
    if (pass) { if (!cr.named) { cr.named = true; setTimeout(() => say('Somewhere above the fog: trumpets. Old pilots call it the Angel.', '', 6), 2500); } cr.seen = true; return; }
    if (!cr.seen) { cr.seen = true; say('…lights in the fog. They do not move like stars.', '', 5); }
    if (!cr.named) { cr.named = true; setTimeout(() => say('Trumpets, out of the fog. Old pilots call it the Angel. It is coming for you. It is not angry.', '', 6.5), 5200); }
    else say(bagPick('radio', LINES.radio), 'RADIO', 4.5);
  }
  const _t = new THREE.Vector3();
  function updateCreature(dt) {
    if (!cr.active) {
      cr.dist = 9999;
      if (mode === 'flying' && !P.onGround) { cr.cool -= dt; if (cr.cool <= 0 && P.airTime > 200) trySpawn(); }
      return 0;
    }
    cr.age += dt; cr.hit -= dt;
    const sp = spec();
    if (cr.mode === 'pass') {
      cr.pos.addScaledVector(cr.dir, 52 * dt);
      const dd = cr.pos.distanceTo(P.pos); cr.dist = dd;
      if ((cr.age > 14 && dd > 4400) || cr.age > 160) { cr.active = false; cr.mesh.visible = false; cr.cool = 360 + Math.random() * 240; return 0; }
      const m = cr.mesh; m.position.copy(cr.pos); m.lookAt(_t.copy(cr.pos).add(cr.dir)); m.scale.setScalar(Math.max(ANGEL_SCALE, Math.min(95, cr.dist * 0.024)));   // wächst mit der Entfernung: füllt immer fast den Himmel
      const u = m.userData;
      u.rings.forEach((r, i) => { r.rotation.z += dt * (0.3 + 0.22 * i) * (i % 2 ? -1 : 1); });
      u.wings.forEach((o, i) => { o.w.rotation.z = o.rz * o.sx + Math.sin(T * 0.7 + i) * 0.1 * o.sx; });
      if (u.shimmer) u.shimmer(T, dt);
      return 0;
    }
    // Ziel: Leuchtfackel oder Spieler
    let target = P.pos;
    for (const f of flares) if (f.t < 10 && f.g.position.distanceTo(cr.pos) < 1800) { target = f.g.position; break; }
    const safe = World.nearestAirport(P.pos.x, P.pos.z, 1300);
    if (safe && cr.mode === 'hunt') { cr.mode = 'retreat'; say('It shies away from the airfield lights.', '', 3.5); }
    let speed, want;
    if (cr.mode === 'retreat') {
      want = _t.copy(cr.pos).sub(P.pos).setY(0.15).normalize(); speed = 130;
    } else {
      want = _t.copy(target).sub(cr.pos).normalize();
      speed = Math.min(92, sp.cruise * 0.9 + 6 + Math.min(22, cr.age * 0.14));
      const d = cr.pos.distanceTo(P.pos);
      if (d < 800 && target === P.pos) speed = Math.min(100, speed * 1.18);
    }
    cr.dir.lerp(want, Math.min(1, (cr.mode === 'retreat' ? 2 : 1.1) * dt)).normalize();
    cr.pos.addScaledVector(cr.dir, speed * dt);
    const gh = World.heightAt(cr.pos.x, cr.pos.z) + 170;
    if (cr.pos.y < gh) cr.pos.y += (gh - cr.pos.y) * Math.min(1, 3 * dt);
    const dist = cr.pos.distanceTo(P.pos); cr.dist = dist;
    if (P.cloak && cr.mode === 'hunt' && dist > 220 && target === P.pos) {   // getarnt: es verliert die Spur
      const th = Math.random() * 6.283; cr.mode = 'pass'; cr.age = 15; cr.dir.set(Math.cos(th), 0, Math.sin(th));
      say(bagPick('cloak', ['It slows. It sniffs the air where the aircraft was.', 'It turns its head. Past you. Through you.', 'It has lost the trail.']), '', 4);
      return 0;
    }
    if (cr.mode === 'retreat' && (dist > 3600 || (cr.hp <= 0 && dist > 2400))) { cr.active = false; cr.mesh.visible = false; cr.cool = 420 + Math.random() * 280; cr.maxHp = Math.min(500, cr.maxHp + 60); return 0; }
    if (cr.mode === 'hunt' && dist > 4600) { cr.active = false; cr.mesh.visible = false; cr.cool = 360 + Math.random() * 180; say('It falls behind. For now.', '', 4); return 0; }
    if (cr.mode === 'hunt' && dist < 700 && !cr.close) { cr.close = true; say(bagPick('angelNear', ['It is close enough to see its face. You do not look.', 'It is not angry. That is the worst part.', 'It reaches out. Not for the aircraft. For you.', 'Something in you wants to slow down. Do not.']), '', 4); }
    cr.hold = cr.mode === 'hunt' && dist < 420 ? (cr.hold || 0) + dt : Math.max(0, (cr.hold || 0) - dt * 0.5);
    if (cr.mode === 'hunt' && (dist < 240 || cr.hold > 2.5) && grace <= 0 && U.mode !== 'angel') { cr.hold = 0; embrace(); return 0; }   // der Engel hat dich eingeholt
    // Darstellung
    const m = cr.mesh; m.position.copy(cr.pos); m.lookAt(_t.copy(cr.pos).add(cr.dir)); m.scale.setScalar(Math.max(ANGEL_SCALE, Math.min(95, cr.dist * 0.024)));   // wächst mit der Entfernung: füllt immer fast den Himmel
    const u = m.userData;
    u.rings.forEach((r, i) => { r.rotation.z += dt * (0.5 + 0.3 * i) * (i % 2 ? -1 : 1); });
    u.wings.forEach((o, i) => { o.w.rotation.z = o.rz * o.sx + Math.sin(T * 1.1 + i) * 0.16 * o.sx; });
    if (u.shimmer) u.shimmer(T, dt);
    const flick = cr.hit > 0 ? (Math.random() < 0.5) : true;
    u.eyes.forEach((e) => { e.visible = flick; });
    return cr.mode === 'hunt' ? Math.max(0, Math.min(1, 1 - dist / 2000)) : 0;
  }

  /* ================= Illusionen & Mimic ================= */
  let eat = null, lastGhost = -999, hudGlitch = 0, evT = 200, lastEv = '';
  const Y = new THREE.Vector3(0, 1, 0);
  function fwdFlat() { const f = forward(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); return f.normalize(); }

  // Mimic-Flughafen
  function checkMimic() {
    if (save.peaceful || U.mode === 'angel') return;
    const sm = World.shipMimicNear(P.pos.x, P.pos.z, 700);
    if (sm && P.pos.y < sm.h + 320) { eat = { ap: sm, g: sm.g, t: 0, ship: true }; Snd.scare(); say('The ship… the containers are opening.', '', 3); return; }
    const mm = World.mimicNear(P.pos.x, P.pos.z, 1000);
    if (!mm) return;
    const ap = mm.ap, g = World.airportGroup(ap.id), alt = P.pos.y - ap.h;
    if (ap.mimic === 'maw') {
      if (mm.d < 430 && alt < 120) { eat = { ap, g, t: 0 }; Snd.scare(); say('The runway… it is moving.', '', 3); }
    } else {
      if (g && mm.d < 900) g.visible = Math.random() > (900 - mm.d) / 800;
      if (mm.d < 420 && alt < 260) { ap.gone = true; lastGhost = T; Snd.scare(); say('…there was never an airfield.', '', 4); }
    }
  }
  function updateEat(dt) {
    eat.t += dt;
    const ap = eat.ap;
    if (eat.g && eat.g.userData.setOpen) eat.g.userData.setOpen(Math.min(1, eat.t / 1.3));
    const k = Math.min(1, 1.4 * dt);
    P.pos.x += (ap.x - P.pos.x) * k; P.pos.z += (ap.z - P.pos.z) * k;
    P.pos.y += (ap.h + 4 - P.pos.y) * Math.min(1, 0.9 * dt);
    P.pitch += (-0.3 - P.pitch) * Math.min(1, 2 * dt); P.roll += (0 - P.roll) * Math.min(1, 2 * dt);
    P.speed = Math.max(15, P.speed - 20 * dt);
    P.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, P.roll, 'YXZ')); P.vel.set(0, 0, 0);
    if (eat.t > 2.6) crash(eat.ship ? 'shipmimic' : 'mimic');
  }

  // Lächeln im Nebel
  const smile = { s: null, state: 0, t: 0, again: false, wait: 0 };
  function smileSprite() {
    if (smile.s) return smile.s;
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath();
    x.arc(256, 30, 210, 0.12 * Math.PI, 0.88 * Math.PI, false); x.arc(256, -6, 210, 0.88 * Math.PI, 0.12 * Math.PI, true); x.closePath(); x.fill();
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3;
    for (let i = -9; i <= 9; i++) { x.beginPath(); const px = 256 + i * 19; x.moveTo(px, 60 + Math.abs(i) * 4); x.lineTo(px, 230); x.stroke(); }
    const t = new THREE.CanvasTexture(c);
    smile.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true, opacity: 0, depthWrite: false, color: 0xe8f0ff }));
    smile.s.scale.set(700, 350, 1); smile.s.visible = false; scene.add(smile.s);
    return smile.s;
  }
  function evSmile() {
    const s = smileSprite();
    const f = fwdFlat().applyAxisAngle(Y, (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7));
    s.position.copy(P.pos).addScaledVector(f, 2200); s.position.y = P.pos.y + Math.random() * 160 - 70;
    s.material.opacity = 0; s.visible = true; smile.state = 1; smile.t = 0;
  }
  const _sv = new THREE.Vector3(), _sd = new THREE.Vector3();
  function updateSmile(dt) {
    if (!smile.state) return;
    const s = smile.s; smile.t += dt;
    if (smile.state === 1) {
      s.material.opacity = Math.min(0.09, smile.t / 1.6 * 0.09) * (0.55 + 0.45 * Math.sin(T * 9) * Math.sin(T * 3.1));
      camera.getWorldDirection(_sv); _sd.copy(s.position).sub(camera.position).normalize();
      if (_sv.dot(_sd) > 0.95 || s.position.distanceTo(P.pos) < 1500 || smile.t > 3.4) smile.state = 2;
    } else {
      s.material.opacity -= dt * 0.35;
      if (s.material.opacity <= 0) { s.visible = false; smile.state = 0; }
    }
  }

  // Lichter im Nebel (verschwinden bei Annäherung)
  const lightsEv = { g: null, state: 0 };
  function evLights() {
    clearLights();
    const f = fwdFlat().applyAxisAngle(Y, (Math.random() - 0.5) * 1.4);
    const cx = P.pos.x + f.x * 1900, cz = P.pos.z + f.z * 1900;
    const g = new THREE.Group();
    const n = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      const sp = Models.glowSprite(0xffc070, 38 + Math.random() * 20);
      const x = cx + (Math.random() - 0.5) * 260, z = cz + (Math.random() - 0.5) * 260;
      sp.position.set(x, World.heightAt(x, z) + 5, z); g.add(sp);
    }
    g.userData.c = new THREE.Vector3(cx, P.pos.y, cz);
    scene.add(g); lightsEv.g = g; lightsEv.state = 1;
  }
  function clearLights() { if (lightsEv.g) { scene.remove(lightsEv.g); lightsEv.g = null; } lightsEv.state = 0; }
  function updateLights(dt) {
    const g = lightsEv.g; if (!g) return;
    const d = Math.hypot(g.userData.c.x - P.pos.x, g.userData.c.z - P.pos.z);
    if (lightsEv.state === 1 && d < 850) lightsEv.state = 2;
    if (lightsEv.state === 2) {
      let alive = false;
      g.children.forEach((c) => { c.material.opacity -= dt * (1.2 + Math.random() * 2); if (c.material.opacity > 0) alive = true; });
      if (!alive) clearLights();
    } else if (d > 4200) clearLights();
  }

  // Zweites Flugzeug, das parallel fliegt
  let phantom = null;
  function evPhantom() {
    if (phantom) return;
    const g = Models.buildProp().group;
    const side = Math.random() < 0.5 ? -1 : 1;
    phantom = { g, t: 0, off: new THREE.Vector3(side * 560, -30, 0) };
    scene.add(g);
    say(bagPick('echo', LINES.echo), 'RADIO', 5);
  }
  /* ----- THE WATCHTOWER: Sirene über dem Land, dann ein riesiger Suchscheinwerfer von oben durch Wolken und Nebel.
     Erfasst er dich, spricht er wie ein Rechner. Fackeln verwirren ihn für etwa zwei Sekunden.
     Loswerden nur so: zehn Sekunden ohne Schub. Er hört den Motor. Vorher Höhe gewinnen. ----- */
  const WT = { on: false, ph: 'off', t: 0, src: new THREE.Vector3(), aim: new THREE.Vector3(), off: new THREE.Vector3(), lock: 0, conf: 0, cpos: new THREE.Vector3(), zero: 0, sayT: 0, nextT: 360 + Math.random() * 420, g: null, light: null, fade: 0, said: {}, seen: 0, hint: false };
  const WT_LOCK = ['ACCESS DENIED.', 'YOU ARE TRESPASSING.', 'THE ROOF IS LISTENING.', 'SEVEN OF YOU CAME. ONE OF YOU IS SITTING THERE.', 'THE SNOW WAS NEVER SNOW.', 'COUNTING. COUNTING. 4. 4. 4. 4.', 'WE KEPT YOUR SEAT WARM.', 'DO NOT LOOK AT THE GROUND. IT IS LOOKING BACK.', 'THE NUMBER YOU HAVE DIALLED IS YOU.', 'LIGHT IS A KIND OF HUNGER.', 'YOUR SHADOW LEFT BEFORE YOU DID.', 'THERE IS A DOOR IN THE SKY. YOU ARE NOT THE KEY.', 'I REMEMBER YOU FROM TOMORROW.', 'NO. NO. NO. YES.', 'THE MOTHS ARE COMING HOME.', 'WHO IS FLYING. WHO IS FLYING. WHO IS FLYING.', 'IT IS ALWAYS 3:12 HERE.', 'SAY YOUR NAME BACKWARDS AND IT IS MINE.', 'THE HORN IS FOR YOU. THE HORN WAS ALWAYS FOR YOU.', 'BREATHE OUT. KEEP IT. IT IS OURS NOW.', '01001000 01001111 01001100 01000100', 'TOWER TO NOBODY. TOWER TO NOBODY.', 'THE BIRDS ALL FACE THE SAME WAY NOW.', 'EVERYTHING BELOW IS A PAINTING OF BELOW.'];
  const WT_LOST = ['...', 'WHERE.', 'THAT WAS NOT YOUR HEART.', 'THE FIRE IS LYING.', 'COLD. COLD. WARM. COLD.'];
  const wtEl = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;top:22%;text-align:center;z-index:24;pointer-events:none;font:bold 30px Courier New,monospace;letter-spacing:.32em;color:#ff3a2a;text-shadow:0 0 18px rgba(255,40,20,.85),3px 0 rgba(0,220,255,.35),-3px 0 rgba(255,0,60,.4);opacity:0;transition:opacity .25s;white-space:pre-wrap;padding:0 6vw'; document.body.appendChild(d); return d; })();
  const wtWash = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:23;pointer-events:none;background:radial-gradient(ellipse at 50% 30%,rgba(235,245,255,.75),rgba(200,220,255,.25) 45%,rgba(0,0,0,0) 80%);opacity:0'; document.body.appendChild(d); return d; })();
  let wtMsgT = 0; const _wtDk = new THREE.Color(0x090c12); const _wtBk = new THREE.Color(0x000000); WT.dark = 0; WT.black = 0; WT.rain = 0;
  setTimeout(() => { try { wtBuild(); } catch (e) { /* später */ } }, 0);   // Licht gleich anlegen: sonst ruckelt es beim ersten Auftauchen (Shader neu)
  function wtSay(t, hold) { wtEl.textContent = t; wtEl.style.opacity = 1; wtMsgT = hold || 3; Snd.data(6 + Math.floor(Math.random() * 6));
    if (!Snd.sam(t)) { try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(t.toLowerCase()); u.pitch = 0.05; u.rate = 0.72; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) { /* keine Stimme */ } } }
  function wtBuild() {
    if (WT.g) return; const g = new THREE.Group();
    // nur zwei Kegel, je eine Seite (kein echtes Licht: ein SpotLight baut beim Einschalten alle Shader neu = Hänger)
    const cone = (r, op, col) => { const geo = new THREE.CylinderGeometry(0.004, r, 1, 28, 1, true); geo.translate(0, -0.5, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false })); m.frustumCulled = false; return m; };
    const outer = cone(1, 0.3, 0xdbe6ff), inner = cone(0.32, 0.6, 0xffffff); g.add(outer); g.add(inner); WT.halo = null;
    const glow = Models.glowSprite(0xf4f8ff, 700); glow.material.fog = false; glow.material.depthWrite = false; g.add(glow);
    const spot = Models.glowSprite(0xeef4ff, 1); spot.material.fog = false; spot.material.opacity = 0.9; scene.add(spot);
    g.visible = false; spot.visible = false; scene.add(g); WT.g = g; WT.outer = outer; WT.inner = inner; WT.glow = glow; WT.spot = spot;
  }
  function wtSpawn() {
    if (WT.on || mode !== 'flying') return; wtBuild();
    const a = Math.random() * Math.PI * 2, r = 900 + Math.random() * 600;
    Object.assign(WT, { on: true, ph: 'siren', t: 0, lock: 0, conf: 0, zero: 0, sayT: 0, fade: 0, said: {}, seen: 0 });
    WT.sx = Math.cos(a) * 180; WT.sz = Math.sin(a) * 180; WT.src.set(P.pos.x + WT.sx, Math.max(P.pos.y + 1900, 2600), P.pos.z + WT.sz);
    WT.off.set((Math.random() - 0.5) * 1400, 0, (Math.random() - 0.5) * 1400); WT.aim.copy(P.pos).add(WT.off);
    Snd.siren(true); say('A siren, somewhere far below. It is broken. It keeps going anyway.', 'RADIO', 6);
  }
  function wtEnd(how) {
    if (!WT.on) return; WT.on = false; WT.ph = 'off'; WT.nextT = 600 + Math.random() * 600; Snd.siren(false, how !== 'banish');
    if (WT.g) WT.g.visible = false; if (WT.spot) WT.spot.visible = false;
    wtWash.style.opacity = 0;
    WT.rain = 0; flakes.visible = true;
    wtShots.length = 0;
    if (how === 'banish') { wtSay('...EMPTY CHAIR.\nCLOSE THE BOOK.', 4); Snd.lockTone(false); setTimeout(() => { if (mode === 'flying') say('The light went out. The siren wound down to nothing. You let out a breath you had been holding for ten seconds.', 'RADIO', 6); }, 4200); }
    else { wtEl.style.opacity = 0; wtMsgT = 0; }
  }
  // Verzerrung, solange er dich hat: Bild ruckt, kippt, Zeilen reißen
  const wtTear = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:22;pointer-events:none;opacity:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),linear-gradient(0deg,transparent 0 40%,rgba(255,30,20,.12) 40% 43%,transparent 43% 70%,rgba(40,230,255,.1) 70% 72%,transparent 72%)'; document.body.appendChild(d); return d; })();
  let wtDist = 0;
  function wtDistort(k, dt) {
    if (k < 0.01) { if (wtDist) { wtDist = 0; canvas.style.transform = ''; canvas.style.filter = ''; wtTear.style.opacity = 0; } return; }
    wtDist = k; const j = Math.random() < 0.18 ? 1 : 0.25, dx = (Math.random() - 0.5) * 18 * k * j, dy = (Math.random() - 0.5) * 8 * k * j, sk = (Math.random() - 0.5) * 4 * k * j;
    canvas.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) skewX(' + sk.toFixed(2) + 'deg) scale(' + (1 + 0.03 * k).toFixed(3) + ')';
    { const f = Math.random() < 0.05 * k ? 'invert(1) contrast(1.6)' : k > 0.5 ? 'contrast(1.35) saturate(0.45)' : ''; if (f !== canvas.style.filter) canvas.style.filter = f; }   // nur bei Wechsel setzen (Filter neu aufbauen kostet)
    wtTear.style.opacity = (0.5 + Math.random() * 0.5) * k; wtTear.style.backgroundPosition = '0 ' + Math.floor(Math.random() * 400) + 'px';
  }
  // Railgun: das Geschoss selbst sieht man nicht, nur die Schallringe, die es hinter sich herzieht
  const wtShots = [], wtRings = [], _wtRG = new THREE.RingGeometry(0.82, 1, 36), _wtZ = new THREE.Vector3(0, 0, 1);
  function wtRing(pos, dir, big) {
    let r = wtRings.find((q) => !q.on);
    if (!r) { if (wtRings.length > 160) return; const m = new THREE.Mesh(_wtRG, new THREE.MeshBasicMaterial({ color: 0xe6f0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; scene.add(m); r = { m, on: false, t: 0, big: 1 }; wtRings.push(r); }
    r.on = true; r.t = 0; r.big = big || 1; r.m.visible = true; r.m.position.copy(pos); r.m.quaternion.setFromUnitVectors(_wtZ, dir);
  }
  function wtFire() {
    const tof = WT.src.distanceTo(P.pos) / 1050, aim = P.pos.clone().addScaledVector(P.vel, tof * (0.75 + Math.random() * 0.4));
    aim.x += (Math.random() - 0.5) * 44; aim.y += (Math.random() - 0.5) * 26; aim.z += (Math.random() - 0.5) * 44;
    const dir = aim.sub(WT.src).normalize();
    wtShots.push({ pos: WT.src.clone(), dir, v: 1050, t: 0, near: 1e9, cracked: false, rt: 0 });
    Snd.wtRail(tof); if (WT.glow) WT.glow.scale.setScalar(1400);
    for (let k = 0; k < 4; k++) wtRing(WT.src.clone().addScaledVector(dir, 20 + k * 25), dir, 4 - k * 0.6);
  }
  const _wtA = new THREE.Vector3();
  function updateWtShots(dt) {
    for (let i = wtShots.length - 1; i >= 0; i--) {
      const q = wtShots[i]; q.t += dt; _wtA.copy(q.pos); q.pos.addScaledVector(q.dir, q.v * dt);
      // Ringe entlang der Bahn
      q.rt -= dt; if (q.rt <= 0) { q.rt = 0.016; wtRing(q.pos, q.dir, 1); }
      // Abstand der Bahn zur Maschine in diesem Bild
      const ab = q.v * dt, rel = P.pos.clone().sub(_wtA), u = Math.max(0, Math.min(ab, rel.dot(q.dir))), d = rel.addScaledVector(q.dir, -u).length();
      if (mode === 'flying' && d < 15) { Snd.wtImpact(true); Snd.explosion(true, 30); hurt = 1; gunKick = 1; explode(P.pos.clone().addScaledVector(q.dir, -6), 10, false, 0, true); damagePlayer(P.maxHp * 0.1, 'watchtower'); wtShots.splice(i, 1); continue; }
      if (!q.cracked && d < 140 && rel.dot(q.dir) < 0) { q.cracked = true; Snd.wtImpact(false); }
      if (q.pos.y < World.surfaceAt(q.pos.x, q.pos.z) || q.t > 6) { if (q.t <= 6) { explode(q.pos.clone(), 14, false, 0, true); Snd.explosion(false, camera.position.distanceTo(q.pos)); } wtShots.splice(i, 1); }
    }
    for (const r of wtRings) { if (!r.on) continue; r.t += dt; const k = r.t / 0.6; if (k >= 1) { r.on = false; r.m.visible = false; continue; }
      r.m.scale.setScalar((4 + k * 22) * r.big); r.m.material.opacity = 0.7 * (1 - k) * (1 - k); }
    if (WT.glow && WT.glow.scale.x > 700) WT.glow.scale.setScalar(Math.max(700, WT.glow.scale.x - dt * 3000));
  }
  function wtFlare(pos) { if (!WT.on || WT.ph === 'siren') return; WT.conf = 2.1; WT.cpos.copy(pos); if (WT.lock > 0) { WT.lock = 0; wtSay(WT_LOST[Math.floor(Math.random() * WT_LOST.length)], 1.8); } }
  const _wtD = new THREE.Vector3(), _wtQ = new THREE.Quaternion(), _wtUp = new THREE.Vector3(0, -1, 0);
  function updateWatchtower(dt) {
    updateWtShots(dt); wtDistort(WT.on && WT.lock > 0 && WT.conf <= 0 ? Math.min(1, WT.lock * 0.8) : 0, dt);
    if (!WT.pre && started) { WT.pre = 1; Snd.sirenPreload(); }
    WT.black += ((WT.on && WT.lock > 0 && WT.conf <= 0 ? 1 : 0) - WT.black) * Math.min(1, dt * (WT.lock > 0 ? 3 : 0.8));
    WT.rain = WT.on ? 1 : 0; if (WT.on) flakes.visible = false;
    { const hide = WT.black > 0.5 && !U.scan; if (hide !== WT.hid) { WT.hid = hide; for (const k of ['mini', 'radar', 'horizon']) { const e = $(k); if (e) e.style.visibility = hide ? 'hidden' : ''; } } if (hide) hudGlitch = Math.max(hudGlitch, 0.3); }
    if (WT.on && WT.ph !== 'siren') { WT.hornT = (WT.hornT === undefined ? 14 : WT.hornT) - dt; if (WT.hornT <= 0) { WT.hornT = 16 + Math.random() * 16; Snd.horn(2.4 + Math.random() * 2.2, 42 + Math.random() * 18); } }
    WT.dark += ((WT.on && WT.ph !== 'off' ? Math.min(1, WT.t / 7) : 0) - WT.dark) * Math.min(1, dt * (WT.on ? 0.5 : 0.35));
    if (wtMsgT > 0) { wtMsgT -= dt; if (wtMsgT <= 0) wtEl.style.opacity = 0; }
    if (!WT.on) {
      if (mode === 'flying' && !P.onGround && started && !eat && !(U.mode === 'angel')) { const agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z); if (agl > 60) { WT.nextT -= dt; if (WT.nextT <= 0) { WT.nextT = 500 + Math.random() * 500; if (Math.random() < 0.6) wtSpawn(); } } }
      return; }
    if (mode !== 'flying') { wtEnd('gone'); return; }
    WT.t += dt;
    // ohne Schub: er verliert dich
    if (P.throttle <= 0.02 && WT.ph !== 'siren') { WT.zero += dt; if (WT.zero > 5 && !WT.said.fade) { WT.said.fade = 1; wtSay('THE HUM IS GOING.\nTHE HUM WAS YOU.', 2.6); } if (WT.zero >= 10) { wtEnd('banish'); return; } }
    else { if (WT.zero > 5) { WT.said.fade = 0; wtSay('THERE.', 1.6); WT.lock = Math.max(WT.lock, 0.01); WT.off.multiplyScalar(0.2); } WT.zero = 0; }
    // Sirene: erst nach ein paar Sekunden kommt das Licht durch die Wolken
    if (WT.ph === 'siren') { if (WT.t > 7) { WT.ph = 'search'; WT.g.visible = true; WT.spot.visible = true; wtSay('CURFEW.\nTHE LIGHTS ARE COUNTING.', 3); Snd.horn(3.6, 52); } return; }
    WT.fade = Math.min(1, WT.fade + dt * 0.5);
    // Quelle wandert langsam mit, bleibt hoch über dir in den Wolken
    // Quelle steht immer fast senkrecht über dir: höher steigen bringt nichts, sie steigt mit
    WT.src.x += (P.pos.x + WT.sx - WT.src.x) * Math.min(1, dt * 1.5); WT.src.z += (P.pos.z + WT.sz - WT.src.z) * Math.min(1, dt * 1.5); WT.src.y = Math.max(P.pos.y + 1900, 2600);
    { const hx = WT.src.x - P.pos.x, hz = WT.src.z - P.pos.z, hd = Math.hypot(hx, hz); if (hd > 320) { WT.src.x = P.pos.x + hx / hd * 320; WT.src.z = P.pos.z + hz / hd * 320; } }
    const L0 = WT.src.distanceTo(P.pos), R = Math.max(30, L0 * 0.036);   // Strahlradius an deiner Stelle
    if (WT.conf > 0) { WT.conf -= dt; WT.aim.lerp(WT.cpos, Math.min(1, dt * 6)); if (WT.conf <= 0) WT.off.set((Math.random() - 0.5) * 500, 0, (Math.random() - 0.5) * 500); }
    else if (WT.lock > 0) { WT.aim.lerp(P.pos, Math.min(1, dt * 9)); WT.off.set(0, 0, 0); }
    else { // suchen: ein schwankender Kreis, der sich zuzieht
      const sh = Math.max(0, WT.off.length() - dt * 55); WT.off.setLength(sh || 0.001); const sw = Math.sin(WT.t * 0.7) * R * 1.4, sw2 = Math.cos(WT.t * 0.53) * R * 1.4;
      _wtD.copy(P.pos).add(WT.off); _wtD.x += sw; _wtD.z += sw2; WT.aim.lerp(_wtD, Math.min(1, dt * 1.6)); }
    // erfasst? Abstand der Maschine zur Strahlachse
    _wtD.copy(WT.aim).sub(WT.src).normalize(); const rel = P.pos.clone().sub(WT.src), along = rel.dot(_wtD), perp = rel.addScaledVector(_wtD, -along).length();
    const inBeam = WT.conf <= 0 && along > 0 && perp < R * 0.8;
    if (inBeam && WT.lock <= 0) { WT.lock = 0.01; Snd.lockTone(true); wtSay(WT.seen++ ? WT_LOCK[Math.floor(Math.random() * WT_LOCK.length)] : 'ACCESS DENIED.\nYOU ARE TRESPASSING.', 3); Snd.horn(2.6, 46); WT.sayT = 3.6;
      if (!WT.hint) { WT.hint = true; setTimeout(() => { if (WT.on) say('...it hears the engine. Cut it. Ten seconds, all the way to nothing. Climb first. — written in pencil inside the cockpit door', 'RADIO', 8); }, 6000); } }
    if (WT.lock > 0) { WT.lock += dt; WT.sayT -= dt; if (WT.sayT <= 0) { WT.sayT = 3.4 + Math.random() * 1.6; wtSay(WT_LOCK[Math.floor(Math.random() * WT_LOCK.length)], 3); }
      if (WT.lock > 3) damagePlayer(P.maxHp * 0.02 * dt, 'watchtower'); hurt = Math.max(hurt, 0.12);
      if (WT.lock > 1.5) { WT.gunT = (WT.gunT || 0) - dt; if (WT.gunT <= 0) { WT.gunT = 0.5; wtFire(); } } }
    wtWash.style.opacity = WT.lock > 0 ? (0.22 + Math.random() * 0.1) * WT.fade * (1 - WT.black * 0.8) : inBeam ? 0.3 : Math.max(0, 0.35 - perp / R * 0.12) * WT.fade;
    // Strahl ausrichten, bis zum Boden hinunter
    const dirv = WT.aim.clone().sub(WT.src).normalize(), gy = World.surfaceAt(WT.aim.x, WT.aim.z), len = Math.max(400, (WT.src.y - gy) / Math.max(0.2, -dirv.y)), Rb = len * 0.036;
    WT.g.position.copy(WT.src); _wtQ.setFromUnitVectors(_wtUp, dirv); WT.g.quaternion.copy(_wtQ);
    WT.outer.scale.set(Rb, len, Rb); WT.inner.scale.set(Rb, len, Rb); const fl = 0.88 + Math.random() * 0.12;
    const cr = camera.position.clone().sub(WT.src), ca = cr.dot(dirv), cp = cr.addScaledVector(dirv, -ca).length(), cin = ca > 0 && cp < ca * 0.036 * 1.05;   // Kamera im Kegel: von innen nur ein Schimmer
    const bk = (1 - WT.black * 0.35) * (cin ? 0.12 : 1); WT.outer.material.opacity = 0.3 * WT.fade * fl * bk; WT.inner.material.opacity = 0.6 * WT.fade * fl * bk;
    const hit = WT.src.clone().addScaledVector(dirv, len); WT.spot.position.copy(hit); WT.spot.position.y += 2; WT.spot.scale.setScalar(Rb * 2.6);
  }
  function updatePhantom(dt) {
    if (!phantom) return;
    phantom.t += dt;
    const o = phantom.off.clone().applyAxisAngle(Y, P.yaw);
    o.y += Math.sin(T * 0.7) * 8;
    phantom.g.position.copy(P.pos).add(o).addScaledVector(forward(new THREE.Vector3()), -120);
    phantom.g.rotation.set(P.pitch * 0.8, P.yaw, P.roll * 0.8 + Math.sin(T) * 0.05, 'YXZ');
    phantom.g.children.forEach(() => { });
    phantom.off.multiplyScalar(1 - 0.045 * dt);
    if (phantom.t > 14 || mode !== 'flying') { scene.remove(phantom.g); phantom = null; Snd.scare(); }
  }
  /* ================= Der Shrieker =================
     Erst wird alles leise, dann spielt das Funkgerät eine alte Tanzplatte aus den Zwanzigern, die niemand sendet.
     Unsichtbarer Timer: frühestens alle 25 Minuten Flugzeit; Tarnung und Flug über einem Flughafen halten ihn an, ein abgeschlossener Auftrag setzt ihn zurück.
     Vom ersten Ton bis zum Zugriff vergehen etwa 10 Sekunden, egal wie schnell man fliegt. Das Wesen selbst ist unsichtbar:
     man sieht es nur auf dem Radar und hört es, weil das Lied lauter wird und aus seiner Richtung kommt. Erst ganz nah,
     wenn die Lichter flackern, steht es im Dunkeln da. Abwehr: hinhören, hindrehen, feuern; Zielsuchrakete trifft sicher (50 Münzen);
     zwei Fackeln aus nächster Nähe vertreiben es (kein Geld); Tarnung lässt es sofort verschwinden. */
  const CN = { R0: 5200, SEE: 170, CATCH: 24, FLARE: 420, HP: 160, SPD: 135 };
  const SHRIEK_WAIT = 25 * 60;
  if (typeof save.shriekT !== 'number') save.shriekT = 0;
  const cn = { active: false, phase: 'off', t: 0, pos: new THREE.Vector3(), lastP: new THREE.Vector3(), h0: 0, extra: 0, hp: 0, flares: 0, named: false, alive: false, gone: true, dist: 9999, dark: 0, darkT: 0, lit: true, scare: 0, scareFp: false, reach: 0, weave: Math.random() * 6 };
  cn.mesh = Models.buildShrieker(); cn.mesh.visible = false; cn.mesh.frustumCulled = false;
  cn.mesh.traverse((o) => { if (o.material) o.material.fog = false; o.frustumCulled = false; });
  scene.add(cn.mesh);
  // Schimmer: solange es unsichtbar ist, verrät es sich nur als flimmernde Luft – genug, um darauf zu zielen
  const cnShimMat = new THREE.MeshBasicMaterial({ color: 0xcfdcf0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  cn.shim = Models.buildShrieker(); cn.shim.visible = false;
  cn.shim.traverse((o) => { if (o.material) o.material = cnShimMat; o.frustumCulled = false; });
  scene.add(cn.shim);
  function cnStart(force) {
    if (cn.active) return;
    if (!force) {
      if (save.peaceful || P.cloak) return;   // getarnt: es kommt gar nicht erst
      if (eff(P.key).gunners > 0) return;   // Bordschützen: an Maschinen mit Besatzung wagt es sich nicht heran
      if (cr.active || eat || World.nearestAirport(P.pos.x, P.pos.z, 3000)) return;
    }
    const off = Math.PI + (Math.random() - 0.5) * 2.6, a = P.yaw + off;
    cn.pos.set(P.pos.x - Math.sin(a) * CN.R0, P.pos.y + (Math.random() - 0.3) * 120, P.pos.z - Math.cos(a) * CN.R0);
    cn.pos.y = Math.max(cn.pos.y, World.surfaceAt(cn.pos.x, cn.pos.z) + 60);
    cn.lastP.copy(P.pos);
    Object.assign(cn, { caught: false, radio: false, hitSaid: false, active: true, phase: 'quiet', t: 0, hp: CN.HP, flares: 0, alive: true, gone: false, dark: 0, darkT: 0, lit: true, scare: 0, reach: 0, dist: CN.R0 });
    Snd.gameDuck(true);
  }
  function cnEnd(how) {   // 'kill' | 'flare' | 'cloak' | 'lost' | 'reset'
    if (!cn.active && how !== 'reset') return;
    cn.active = false; cn.alive = false; cn.gone = true; cn.phase = 'off'; cn.radio = false; cn.lit = true; cn.mesh.visible = false; cn.shim.visible = false; cn.dark = 0; cn.scare = 0;
    Snd.radioOff(how === 'kill' || how === 'flare' || how === 'cloak'); Snd.gameDuck(false);
    save.shriekT = 0; cn.extra = Math.random() * 90; persist();   // Timer beginnt von vorn
  }
  function cnDamage(d) {
    if (!cn.active || cn.phase === 'quiet' || cn.caught) return;
    cn.hp -= d;
    if (cn.hp <= 0) {
      save.coins += 50; persist(); updateCoins(); Snd.coin();
      say('The record breaks off mid-bar. Something in the speaker shrieks, then only static. +50 coins', '', 6);
      cnEnd('kill');
    } else if (!cn.hitSaid) { cn.hitSaid = true; say('The record stutters. Something out there was hit.', '', 3); }
  }
  function cnFlare() {
    if (!cn.active || cn.phase === 'quiet') return false;
    if (cn.dist > CN.FLARE || cn.phase === 'recoil') { say('The record plays on. It is still too far away for the light to matter.', '', 3.5); return true; }
    cn.flares++;
    if (cn.flares >= 2) { say('The needle lifts off the record. Whatever it was has gone somewhere else tonight.', '', 6); cnEnd('flare'); }
    else { cn.phase = 'recoil'; Snd.radioSkip(); say('It recoils from the light. The record starts again from the beginning.', '', 5); }
    return true;
  }
  function cnSetDark(on) {   // Lichter aus: Welt schwarz, nur das Wesen bleibt sichtbar
    cn.lit = !on;
  }
  function cnApplyDark() {
    if (!cn.active || cn.lit) return;
    scene.fog.color.setRGB(0, 0, 0); scene.background.setRGB(0, 0, 0); scene.fog.near = 1; scene.fog.far = 70;
    skyMat.uniforms.hor.value.setRGB(0, 0, 0); skyMat.uniforms.top.value.setRGB(0, 0, 0); skyMat.uniforms.gk.value = 0;
    stars.visible = false; hemi.intensity = 0.04; sun.intensity = 0.02; lamp.intensity = 0;
  }
  const _cq = new THREE.Vector3(), _cr = new THREE.Vector3(), _cs = new THREE.Vector3();
  function cnAngelSave() {   // selten kommt der Engel dazwischen: der Shrieker vergeht, der Pilot lebt
    cn.caught = true; cnEnd('kill');
    const f = forward(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize();
    cr.pos.copy(P.pos).addScaledVector(f, -700); cr.pos.y = Math.max(P.pos.y + 140, World.surfaceAt(cr.pos.x, cr.pos.z) + 300);
    cr.dir.copy(f); cr.active = true; cr.mode = 'pass'; cr.age = 0; cr.hp = cr.maxHp; cr.mesh.visible = true; cr.close = false; cr.shot = false; cr.hold = 0; cr.seen = true;
    Snd.trumpets(false); grace = Math.max(grace || 0, 20);
    say('Light floods the cockpit from behind. Something shrieks, then the record is gone.', '', 5);
    setTimeout(() => say('Behind you, the Angel. It came for the other thing this time. It lets you fly on.', '', 6), 5200);
  }
  function cnCatch() {
    if (cn.scare > 0) return;
    if (Math.random() < 0.1) { cnAngelSave(); return; }
    cn.caught = true;
    cn.scareFp = fp || walk.on; cn.scare = cn.scareFp ? 1.0 : 0.55;
    Snd.scream(); setCloak(false);
  }
  function cnPlaceScare() {   // nach der Kameraberechnung: das Gesicht steht genau vor dir
    if (!cn.active || cn.scare <= 0) return;
    if (cn.scareFp) {
      camera.getWorldDirection(_cq); _cr.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      cn.mesh.position.copy(camera.position).addScaledVector(_cq, 3.4).addScaledVector(_cr, -2.75).addScaledVector(rt, -0.75);
      cn.mesh.position.x += (Math.random() - 0.5) * 0.1; cn.mesh.position.y += (Math.random() - 0.5) * 0.1;
      cn.mesh.lookAt(camera.position.x, cn.mesh.position.y, camera.position.z);
    } else { cn.mesh.position.copy(P.pos).addScaledVector(camera.getWorldDirection(_cq), -6).add(_cr.set(0, -6, 0)); cn.mesh.lookAt(camera.position); }
  }
  function updateShrieker(dt) {
    if (!cn.active) {
      // unsichtbarer Timer: läuft nur in der Luft, steht bei Tarnung und über Flughäfen
      if (mode === 'flying' && !P.onGround && !save.peaceful && !P.cloak && !World.nearestAirport(P.pos.x, P.pos.z, 2500)) {
        save.shriekT += dt;
        if (save.shriekT >= SHRIEK_WAIT + cn.extra) cnStart();
      }
      return 0;
    }
    if (mode !== 'flying') { if (mode !== 'dead') cnEnd('reset'); return 0; }
    cn.t += dt;
    if (P.cloak && cn.scare <= 0) { say('The record stops mid-note. It cannot find you.', '', 4); cnEnd('cloak'); return 0; }
    // Zugriff: Schreckmoment, dann Absturz
    if (cn.scare > 0) {
      cn.scare -= dt; cn.lit = Math.random() < 0.18; cn.mesh.visible = true; cn.reach = 1; cn.mesh.scale.setScalar(cn.scareFp ? 1 : 2.2);
      cn.mesh.userData.anim(T * 3, 1);   // Platzierung erst direkt vor dem Rendern (cnPlaceScare), sonst fliegt die Kamera durch
      if (cn.scare <= 0) { cn.lit = true; cn.mesh.visible = false; crash('shrieker'); }
      return 1;
    }
    if (cn.phase === 'quiet') cn.pos.add(_cs.copy(P.pos).sub(cn.lastP));
    const to = _cq.copy(P.pos).sub(cn.pos), d = to.length(); cn.dist = d; to.divideScalar(Math.max(1, d));
    if (cn.phase === 'quiet') {   // erst wird alles still
      if (cn.t > 3.4 && !cn.radio) { cn.radio = true; Snd.radioOn(); if (!cn.named) { cn.named = true; say('The radio comes on by itself. An old dance record. Nobody is broadcasting it.', '', 5); setTimeout(() => { if (cn.active) say('Old pilots call it the Shrieker. The louder the record, the closer it is.', '', 5); }, 4000); } else say('Somewhere a record starts to play.', '', 4); }
      if (cn.t > 3.4) { cn.phase = 'hunt'; cn.h0 = cn.t; }
    } else if (cn.phase === 'recoil') {
      cn.pos.add(_cs.copy(P.pos).sub(cn.lastP)).addScaledVector(to, -420 * dt); cn.pos.y += (P.pos.y + 200 - cn.pos.y) * Math.min(1, dt);
      if (d > 2600) { cn.phase = 'hunt'; cn.h0 = cn.t - 12; }
    } else {
      // an das Flugzeug gekoppelt: es fliegt jede Bewegung mit und schließt in festem Takt auf
      // (rund 26 s bis auf 520 m heran, dann ~4 s für den Rest; Zeit genug zum Umdrehen und Feuern)
      const el = cn.t - cn.h0, sp = d > 520 ? (d - 520) / Math.max(0.35, 26 - el) + 40 : 135;
      cn.weave += dt * 0.9;
      const side = _cr.set(-to.z, 0, to.x).multiplyScalar(Math.sin(cn.weave) * 0.12 * Math.min(1, d / 1500));
      cn.pos.add(_cs.copy(P.pos).sub(cn.lastP)).addScaledVector(to, sp * dt).addScaledVector(side, sp * dt);
      cn.pos.y = Math.max(cn.pos.y, World.surfaceAt(cn.pos.x, cn.pos.z) + 20);
      if (d < CN.CATCH) { cnCatch(); return 1; }
      if (cn.t > 60 && d > 12000) { cnEnd('lost'); return 0; }
    }
    // Funkgerät: Lautstärke nach Nähe, Richtung im Stereobild, von hinten dumpfer, kurz vor dem Ziel leiert die Platte
    if (cn.radio) {
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
      const lx = to.x * rx + to.z * rz, lz = to.x * fx + to.z * fz;
      const near = Math.max(0, 1 - d / CN.R0), vol = 0.3 + Math.pow(near, 1.5) * 0.95;
      const warp = d < 520 ? -(1 - d / 520) * 140 + Math.sin(T * 2.3) * 18 * (1 - d / 520) : 0;
      Snd.radioMix(vol, lx * 0.9, lz < -0.2, warp);
    }
    // Lichter flackern, wenn es nah ist; nur im Dunkeln steht es da
    cn.darkT -= dt;
    if (d < CN.SEE) {
      const k = 1 - d / CN.SEE;
      if (cn.darkT <= 0) { const goDark = cn.lit ? Math.random() < 0.45 + k * 0.5 : Math.random() < 0.25 * k; cn.lit = !goDark; cn.darkT = goDark ? 0.07 + Math.random() * (0.12 + k * 0.35) : 0.04 + Math.random() * 0.3 * (1 - k); }
    } else if (d < 380) {
      if (cn.darkT <= 0) { cn.lit = !(cn.lit && Math.random() < 0.18); cn.darkT = cn.lit ? 0.6 + Math.random() * 1.2 : 0.05 + Math.random() * 0.06; }
    } else cn.lit = true;
    const show = d < CN.SEE && !cn.lit;
    cn.mesh.visible = show;
    const sh = !show && cn.phase !== 'quiet' && d < 3600;
    cn.shim.visible = sh;
    if (sh) {
      const k = 1 - d / 3600, fl = 0.55 + 0.45 * Math.sin(T * 7.3) * Math.sin(T * 2.9 + 1.3);
      cnShimMat.opacity = (0.05 + 0.22 * k * k) * fl * (Math.random() < 0.06 ? 0.2 : 1);
      const sc = 2.2 * Math.max(1, d / 900);   // auf Distanz etwas größer, damit man es überhaupt treffen kann
      cn.shim.scale.set(sc * (1 + 0.04 * Math.sin(T * 11)), sc * (1 + 0.04 * Math.sin(T * 9 + 2)), sc);
      cn.shim.position.copy(cn.pos).add(_cs.set(Math.sin(T * 13) * 0.6, Math.sin(T * 17) * 0.5, 0)); cn.shim.lookAt(P.pos);
      cn.shim.userData.anim(T, cn.reach);
    }
    if (show) {
      cn.reach = Math.min(1, cn.reach + dt * 0.8);
      cn.mesh.scale.setScalar(2.2); cn.mesh.position.copy(cn.pos); cn.mesh.lookAt(P.pos);
      cn.mesh.userData.anim(T, cn.reach);
    }
    cn.lastP.copy(P.pos);
    return Math.min(0.9, Math.max(0.25, 1 - d / 3000));
  }
  function clearEvents() {
    radar.ghosts.length = 0; radar.noise = 0;
    smile.state = 0; smile.wait = 0; if (smile.s) smile.s.visible = false;
    clearLights(); if (phantom) { scene.remove(phantom.g); phantom = null; } hudGlitch = 0;
  }

  // Ereignis-Regisseur
  const EVENTS = [['smile', 1.6], ['radar', 3], ['lights', 2], ['phantom', 1.5], ['silence', 1.5], ['glitch', 2], ['echo', 2], ['breath', 1.2], ['knock', 1.2], ['ghosteng', 1.2], ['compass', 1], ['handprint', 1], ['freeze', 1.2], ['radarflaw', 1], ['hzslip', 1]];
  function directEvent() {
    const pool = EVENTS.filter((e) => e[0] !== lastEv && !(e[0] === 'radar' && !gearOn('radar')) && !(e[0] === 'radarflaw' && !gearOn('radar')) && !(e[0] === 'hzslip' && !gearOn('horizon')) && !(e[0] === 'handprint' && !gearOn('radar') && !gearOn('horizon')) && !(e[0] === 'smile' && smile.state) && !(e[0] === 'phantom' && phantom));
    let r = Math.random() * pool.reduce((a, e) => a + e[1], 0), pick = pool[0][0];
    for (const e of pool) { r -= e[1]; if (r <= 0) { pick = e[0]; break; } }
    lastEv = pick;
    if (pick === 'smile') evSmile();
    else if (pick === 'radar') evRadarGhost();
    else if (pick === 'breath') Snd.breath();
    else if (pick === 'knock') Snd.knock();
    else if (pick === 'ghosteng') Snd.ghostEngine(7);
    else if (pick === 'compass') { hdgFx.t0 = T; hdgFx.dur = 5 + Math.random() * 3; hdgFx.amp = (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 25); }
    else if (pick === 'handprint') { hand.t = hand.dur = 5; hand.x = 0.3 + Math.random() * 0.4; hand.y = 0.55 + Math.random() * 0.2; hand.inst = gearOn('radar') && (!gearOn('horizon') || Math.random() < 0.5) ? 'radar' : 'horizon'; }
    else if (pick === 'freeze') { snowFreeze = 2.2; Snd.duck(2.4); }
    else if (pick === 'radarflaw') radar.rev = 2.4;
    else if (pick === 'hzslip') hz.slip = 1.6;
    else if (pick === 'lights') evLights();
    else if (pick === 'phantom') evPhantom();
    else if (pick === 'silence') { Snd.duck(5 + Math.random() * 3); if (Math.random() < 0.5) setTimeout(() => { if (mode === 'flying') Snd.scare(); }, 7000); }
    else if (pick === 'glitch') hudGlitch = 4 + Math.random() * 3;
    else if (pick === 'echo') say(bagPick('echo', LINES.echo), 'RADIO', 5);
  }

  /* ---------- schmutziges, altes Instrumentenglas ---------- */
  const grungeCache = {};
  function grunge(W, seed) {
    if (grungeCache[seed]) return grungeCache[seed];
    let a = seed; const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
    const cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d'), m = W / 2;
    c.save(); c.beginPath(); c.arc(m, m, m - 1, 0, 6.3); c.clip();
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * W, r = 6 + rnd() * 26, g = c.createRadialGradient(x, y, 0, x, y, r); const br = rnd() < 0.5; g.addColorStop(0, br ? 'rgba(70,52,30,0.22)' : 'rgba(10,10,8,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 60; i++) { const x = rnd() * W, y = rnd() * W, l = 6 + rnd() * 34, an = rnd() * 6.28; c.strokeStyle = 'rgba(220,225,215,' + (0.05 + rnd() * 0.14) + ')'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); c.stroke(); }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(' + (rnd() < 0.5 ? '0,0,0' : '210,200,170') + ',' + (0.1 + rnd() * 0.25) + ')'; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); }
    c.strokeStyle = 'rgba(235,240,235,0.32)'; c.lineWidth = 1; c.beginPath(); let x = rnd() * W * 0.4, y = 0; c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (rnd() - 0.3) * 22; y += 10 + rnd() * 16; c.lineTo(x, y); } c.stroke();
    const rim = c.createRadialGradient(m, m, m * 0.62, m, m, m); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(0.8, 'rgba(20,14,6,0.38)'); rim.addColorStop(1, 'rgba(60,34,14,0.78)'); c.fillStyle = rim; c.fillRect(0, 0, W, W);
    const gl = c.createLinearGradient(0, 0, W, W * 0.6); gl.addColorStop(0, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.35, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, W);
    c.restore();
    return (grungeCache[seed] = cv);
  }

  function drawHand(c, W, inst) {
    if (hand.t <= 0 || hand.inst !== inst) return;
    const k = Math.sin(Math.PI * (1 - hand.t / hand.dur)), a = 0.2 * k, x = hand.x * W, y = hand.y * W;
    c.save(); c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, 6.3); c.clip();
    c.fillStyle = 'rgba(225,220,205,' + a + ')';
    c.beginPath(); c.ellipse(x, y, W * 0.11, W * 0.14, 0.15, 0, 6.3); c.fill();
    for (const [dx, dy, r] of [[-0.12, -0.19, 0.035], [-0.04, -0.24, 0.037], [0.05, -0.24, 0.037], [0.13, -0.19, 0.033]]) { c.beginPath(); c.ellipse(x + dx * W, y + dy * W, W * r, W * r * 1.9, dx * 0.6, 0, 6.3); c.fill(); }
    c.restore();
  }

  /* ================= Radar (Cockpit) ================= */
  const radar = { sweep: 0, ghosts: [], noise: 0, rev: 0 };
  const hand = { t: 0, dur: 5, x: 0, y: 0, inst: 'radar' }, hdgFx = { t0: -99, dur: 6, amp: 38 };
  let snowFreeze = 0;
  function evRadarGhost() {
    if (radar.ghosts.length) return;
    const f = fwdFlat(), b = Math.atan2(-f.z, -f.x) + (Math.random() - 0.5) * 1.6, d = 1100 + Math.random() * 700;   // meist hinter dir
    radar.ghosts.push({ x: P.pos.x + Math.cos(b) * d, z: P.pos.z + Math.sin(b) * d, vx: -Math.cos(b) * 16, vz: -Math.sin(b) * 16, t: 0, life: 14 + Math.random() * 6, gone: 0 });
    Snd.ping();
  }
  function updateRadar(dt) {
    radar.sweep += dt * 1.7 * (radar.rev > 0 ? -0.8 : 1); if (radar.rev > 0) radar.rev -= dt; if (radar.noise > 0) radar.noise -= dt;
    for (let i = radar.ghosts.length - 1; i >= 0; i--) {
      const g = radar.ghosts[i]; g.t += dt; g.x += g.vx * dt; g.z += g.vz * dt;
      const dx = g.x - P.pos.x, dz = g.z - P.pos.z, d = Math.hypot(dx, dz), f = fwdFlat();
      const turned = (dx * f.x + dz * f.z) / (d || 1) > 0.35;          // Signal liegt jetzt vor dir: man hat sich umgedreht
      if (turned) g.gone += dt; else g.gone = 0;
      if (g.gone > 0.12 || g.t > g.life || d < 250) { radar.ghosts.splice(i, 1); radar.noise = 2.5 + Math.random() * 2.5; Snd.ping(); }
    }
  }
  function drawRadar() {
    const cv = $('radar'), c = cv.getContext('2d'), W = cv.width, cx = W / 2, R = 3200, s = (W / 2 - 4) / R;
    c.clearRect(0, 0, W, W);
    c.save(); c.beginPath(); c.arc(cx, cx, cx - 1, 0, 6.3); c.clip();
    c.fillStyle = 'rgba(8,20,13,.92)'; c.fillRect(0, 0, W, W);
    c.strokeStyle = 'rgba(90,220,150,.25)'; c.lineWidth = 1;
    for (let r = 1; r <= 3; r++) { c.beginPath(); c.arc(cx, cx, (cx - 4) * r / 3, 0, 6.3); c.stroke(); }
    c.beginPath(); c.moveTo(cx, 4); c.lineTo(cx, W - 4); c.moveTo(4, cx); c.lineTo(W - 4, cx); c.stroke();
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const sw = radar.sweep % 6.283;
    for (let k = 0; k < 14; k++) { const a = sw - k * 0.06; c.strokeStyle = 'rgba(110,255,170,' + (0.5 - k * 0.035) + ')'; c.beginPath(); c.moveTo(cx, cx); c.lineTo(cx + Math.cos(a) * (cx - 2), cx + Math.sin(a) * (cx - 2)); c.stroke(); }
    if (radar.noise > 0) {
      for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(120,255,170,' + Math.random() * 0.5 + ')'; c.fillRect(Math.random() * W, Math.random() * W, 2, 2); }
      c.fillStyle = 'rgba(120,255,170,.7)'; c.font = '10px Courier New'; c.fillText('NO SIGNAL', cx - 28, cx + 4);
    } else {
      const blip = (wx, wz, size, col, always) => {
        const dx = wx - P.pos.x, dz = wz - P.pos.z;
        const sx = (dx * rx + dz * rz) * s, sy = -(dx * fx + dz * fz) * s;
        if (Math.hypot(sx, sy) > cx - 3) return;
        let a = 1;
        if (!always) { const ang = Math.atan2(sy, sx); let d = (sw - ang) % 6.283; if (d < 0) d += 6.283; a = Math.max(0.08, 1 - d / 6.283); }
        c.fillStyle = col.replace('A', a.toFixed(2)); c.beginPath(); c.arc(cx + sx, cx + sy, size, 0, 6.3); c.fill();
      };
      if (mission) for (const t of mission.targets) if (t.alive) blip(t.pos.x, t.pos.z, 2.2, 'rgba(255,90,70,A)');
      blip(World.PLATFORM.x, World.PLATFORM.z, 2.6, 'rgba(255,170,70,A)');
      for (const o of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) blip(World.MEGA.x + o[0] * 330, World.MEGA.z + o[1] * 330, 3.4, 'rgba(255,170,70,A)');
      if (cr.active && cr.dist < R) blip(cr.pos.x, cr.pos.z, 9 + Math.random() * 2, 'rgba(255,60,50,A)', true);
      if (cn.active && cn.phase !== 'quiet' && cn.dist < R) blip(cn.pos.x, cn.pos.z, 4 + Math.random() * 2, 'rgba(235,240,255,A)');
      for (const g of radar.ghosts) blip(g.x + (Math.random() - 0.5) * 30, g.z + (Math.random() - 0.5) * 30, 11 + Math.random() * 4, 'rgba(255,70,60,A)', Math.random() < 0.8);
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(130,200,150,' + Math.random() * 0.12 + ')'; c.fillRect(Math.random() * W, Math.random() * W, 2, 1); }
    if (Math.random() < 0.05) { c.fillStyle = 'rgba(5,10,6,0.6)'; c.fillRect(0, Math.random() * W, W, 2 + Math.random() * 5); }
    c.restore();
    c.drawImage(grunge(W, 7), 0, 0); drawHand(c, W, 'radar');
    c.fillStyle = '#8fd8ac'; c.beginPath(); c.moveTo(cx, cx - 5); c.lineTo(cx + 3.5, cx + 4); c.lineTo(cx - 3.5, cx + 4); c.closePath(); c.fill();
  }

  /* ================= Künstlicher Horizont ================= */
  const hz = { roll: 0, pitch: 0, slip: 0 };
  function drawHorizon() {
    const cv = $('horizon'), c = cv.getContext('2d'), W = cv.width, cx = W / 2, K = W * 0.5;
    c.clearRect(0, 0, W, W);
    c.save(); c.beginPath(); c.arc(cx, cx, cx - 2, 0, 6.3); c.clip();
    if (hz.slip > 0) hz.slip -= 0.016;
    hz.roll += (P.roll + (hz.slip > 0 ? 0.32 : 0) - hz.roll) * 0.07; hz.pitch += (P.pitch - hz.pitch) * 0.07;
    const jr = (Math.random() - 0.5) * 0.012, jp = (Math.random() - 0.5) * 0.006;
    c.translate(cx, cx); c.rotate(hz.roll + jr); c.translate(0, (hz.pitch + jp) * K);
    c.fillStyle = '#4a6678'; c.fillRect(-W, -W * 2, W * 2, W * 2);
    c.fillStyle = '#4e4034'; c.fillRect(-W, 0, W * 2, W * 2);
    c.strokeStyle = '#cfd5d2'; c.lineWidth = 2; c.beginPath(); c.moveTo(-W, 0); c.lineTo(W, 0); c.stroke();
    c.lineWidth = 1.2; c.font = '9px Courier New'; c.fillStyle = '#f2f6fa';
    for (let n = -6; n <= 6; n++) { if (!n) continue; const y = -n * 0.1745 * K * 1.0, w = n % 2 ? 12 : 22; c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); c.stroke(); if (!(n % 2)) c.fillText(String(Math.abs(n) * 10), w + 3, y + 3); }
    c.restore();
    c.strokeStyle = 'rgba(240,245,250,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cx, cx - 2, 0, 6.3); c.stroke();
    c.save(); c.translate(cx, cx); c.rotate(P.roll);
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const r = a * Math.PI / 180; c.strokeStyle = 'rgba(240,245,250,.8)'; c.beginPath(); c.moveTo(Math.sin(r) * (cx - 2), -Math.cos(r) * (cx - 2)); c.lineTo(Math.sin(r) * (cx - (a % 30 ? 7 : 11)), -Math.cos(r) * (cx - (a % 30 ? 7 : 11))); c.stroke(); }
    c.restore();
    c.drawImage(grunge(W, 21), 0, 0); drawHand(c, W, 'horizon');
    c.strokeStyle = '#d99a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 34, cx); c.lineTo(cx - 12, cx); c.lineTo(cx - 12, cx + 6); c.moveTo(cx + 34, cx); c.lineTo(cx + 12, cx); c.lineTo(cx + 12, cx + 6); c.stroke();
    c.fillStyle = '#ffb04a'; c.fillRect(cx - 2, cx - 2, 4, 4);
    c.fillStyle = '#ffb04a'; c.beginPath(); c.moveTo(cx, 3); c.lineTo(cx - 5, 12); c.lineTo(cx + 5, 12); c.closePath(); c.fill();
  }

  /* ================= Gesamtkarte (G) ================= */
  let fullT = 0;
  // Auftrag auf der Karte: grüne Route vom Flugzeug über alle offenen Ziele bis zum Zielflughafen
  const GREEN = '#5dff8a';
  function missionRoute() {
    if (!mission) return [];
    const m = mission, pts = [];
    const alive = m.targets.filter((t) => t.alive);
    if (alive.length) { let x = 0, z = 0; for (const t of alive) { x += t.pos.x; z += t.pos.z; } pts.push({ x: x / alive.length, z: z / alive.length, k: 'target' }); }
    if (m.prey && !m.prey.gone) pts.push({ x: m.prey.x, z: m.prey.z, k: 'target' });
    if (m.wps) for (const w of m.wps) if (!w.done) pts.push({ x: w.x, z: w.z, k: 'wp' });
    if (m.search && !m.search.found) pts.push({ x: m.search.cx, z: m.search.cz, k: 'area', r: m.search.r });
    else if (m.search && ((m.pick && !m.pick.done) || (m.cat === 'small' && !m.kit))) pts.push({ x: m.search.x, z: m.search.z, k: 'site' });
    if (m.drop && !m.drop.done) pts.push({ x: m.drop.x, z: m.drop.z, k: 'drop' });
    pts.push({ x: m.dest.x, z: m.dest.z, k: 'dest' });
    return pts;
  }
  function drawRoute(c, tf, scale, big) {
    const pts = missionRoute(); if (!pts.length) return;
    const [px, py] = tf(P.pos.x, P.pos.z);
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = 'rgba(93,255,138,.25)'; c.lineWidth = big ? 9 : 6; c.beginPath(); c.moveTo(px, py); for (const q of pts) { const [x, y] = tf(q.x, q.z); c.lineTo(x, y); } c.stroke();
    c.strokeStyle = GREEN; c.lineWidth = big ? 3 : 2; c.setLineDash(big ? [12, 8] : [6, 5]); c.lineDashOffset = -T * 20; c.beginPath(); c.moveTo(px, py); for (const q of pts) { const [x, y] = tf(q.x, q.z); c.lineTo(x, y); } c.stroke(); c.setLineDash([]);
    pts.forEach((q, i) => {
      const [x, y] = tf(q.x, q.z), pulse = 1 + Math.sin(T * 4) * 0.18, r = (q.k === 'dest' ? 9 : 7) * (big ? 1.3 : 1) * pulse;
      if (q.k === 'area') { c.fillStyle = 'rgba(93,255,138,.12)'; c.strokeStyle = GREEN; c.lineWidth = 2; c.beginPath(); c.arc(x, y, Math.max(r, q.r * scale), 0, 6.3); c.fill(); c.stroke(); }
      c.fillStyle = i === 0 ? GREEN : 'rgba(93,255,138,.35)'; c.strokeStyle = GREEN; c.lineWidth = 2;
      c.beginPath(); if (q.k === 'dest') c.rect(x - r, y - r, 2 * r, 2 * r); else c.arc(x, y, r, 0, 6.3); c.fill(); c.stroke();
      if (big && i === 0 && q.k !== 'dest') { c.font = 'bold 15px Courier New'; c.fillStyle = GREEN; const ob = objective(); c.fillText((ob ? ob.label : mission.dest.name.toUpperCase()), x + r + 6, y - r - 2); }
    });
    c.restore();
  }
  // Karte: wird beim Fliegen nach und nach kartografiert. Namen von Siedlungen und kleinen Plätzen nur beim Hineinzoomen (Mausrad)
  const fm = { z: 1, cx: 0, cz: 0, drag: null, moved: false };
  const charted = {
    ap: (ap) => ap.own || !!(save.mapAp && save.mapAp[ap.id]) || (mission && mission.dest && mission.dest.id === ap.id),
    set: (S) => !!(save.mapS && save.mapS[S.name]),
    x: (k) => !!(save.mapX && save.mapX[k])
  };
  const MAP_X = () => [['refinery', World.REFINERY, '#ff8a2a', ''], ['platform', World.PLATFORM, '#ffb860', 'OIL PLATFORM'], ['dam', World.RIVER.dam, '#9ad0ee', 'DAM'], ['quarry', World.Q, '#d8d0c0', 'QUARRY'], ['lighthouse', World.LIGHTHOUSE, '#ffe9a8', 'LIGHTHOUSE'], ['mega', World.MEGA, '#ff5a3a', '???']].concat(World.BUNKER.ready ? [['bunker', World.BUNKER, '#5aa0ff', World.BUNKER.name.toUpperCase()]] : []);
  let chartT = 0;
  function chartTick(dt) {
    chartT -= dt; if (chartT > 0 || !started) return; chartT = 1;
    const x = foot.on ? foot.x : P.pos.x, z = foot.on ? foot.z : P.pos.z; let nw = null;
    save.mapAp = save.mapAp || {}; save.mapS = save.mapS || {}; save.mapX = save.mapX || {};
    let bn = null;
    for (const ap of World.airportsNear(x, z, 3200)) if (!ap.gone && !save.mapAp[ap.id] && Math.hypot(ap.x - x, ap.z - z) < 3200) { save.mapAp[ap.id] = 1; nw = ap.name; if (!ap.own && !ap.mimic) bn = bn || [ap.name, 'AIRFIELD DISCOVERED']; }
    for (const S of World.SETTLE) if (!save.mapS[S.name] && Math.abs(S.x - x) < 2600 && Math.abs(S.z - z) < 2600 && Math.hypot(S.x - x, S.z - z) < 2600) { save.mapS[S.name] = 1; if (!nw) nw = S.name; bn = bn || [S.name, 'LOCATION DISCOVERED']; }
    for (const S of World.SITES) if (!save.mapX['site:' + S.name] && Math.hypot(S.x - x, S.z - z) < 2600) { save.mapX['site:' + S.name] = 1; if (!nw) nw = S.name; bn = bn || [S.name, 'LOCATION DISCOVERED']; }
    for (const [k, q] of MAP_X()) if (!save.mapX[k] && (k !== 'bunker' || s12Open()) && Math.hypot(q.x - x, q.z - z) < 5000) { save.mapX[k] = 1; }
    if (nw) { persist(); if (bn && started) discBanner(bn[0], bn[1]); else if (!foot.on) say('✎ ' + nw + ' — added to the map.', '', 2.5); }
  }
  function drawFull() {
    const cv = $('fullmap'), c = cv.getContext('2d'), W = cv.width, R = World.BORDER * 1.04, z0 = fm.z, s = W / (2 * R) * z0;
    const lim = R - R / z0; fm.cx = Math.max(-lim, Math.min(lim, fm.cx)); fm.cz = Math.max(-lim, Math.min(lim, fm.cz));
    const t = ensureTopo('full', R, 440), N = t.cv.width;
    c.imageSmoothingEnabled = false; c.fillStyle = '#0d1822'; c.fillRect(0, 0, W, W);
    { const sw = N / z0, sx = (fm.cx - R / z0 + R) / (2 * R) * N, sy = (fm.cz - R / z0 + R) / (2 * R) * N; c.drawImage(t.cv, sx, sy, sw, sw, 0, 0, W, W); }
    { const q = topo.fz; if (z0 >= 1.8 && q && q.z === z0) { const k = W / (2 * R) * z0, ox = (q.cx - q.R - fm.cx) * k + W / 2, oy = (q.cz - q.R - fm.cz) * k + W / 2; c.drawImage(q.cv, ox, oy, 2 * q.R * k, 2 * q.R * k); } }
    clearTimeout(fm.rt); if (z0 >= 1.8 && !(topo.fz && topo.fz.z === z0 && Math.abs(topo.fz.cx - fm.cx) < R / z0 * 0.15 && Math.abs(topo.fz.cz - fm.cz) < R / z0 * 0.15)) fm.rt = setTimeout(() => { const q = ensureTopo('fz', R / z0 * 1.1, 380, fm.cx, fm.cz); q.z = z0; drawFull(); }, 260);
    const tf = (x, z) => [(x - fm.cx) * s + W / 2, (z - fm.cz) * s + W / 2], zoomed = z0 >= 2.4, close = z0 >= 3.5;
    c.strokeStyle = 'rgba(255,90,70,.6)'; c.lineWidth = 2; c.setLineDash([14, 8]); { const [bx, by] = tf(-World.BORDER, -World.BORDER); c.strokeRect(bx, by, 2 * World.BORDER * s, 2 * World.BORDER * s); } c.setLineDash([]);
    c.lineJoin = 'round'; c.strokeStyle = 'rgba(90,170,220,.7)'; c.lineWidth = 1.5; c.beginPath();
    World.RIVER.pts.forEach((q, i) => { const [x, y] = tf(q.x, q.z); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    c.strokeStyle = 'rgba(150,110,80,.55)'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath();
    World.TRACK.mapPts.forEach((q, i) => { const [x, y] = tf(q[0], q[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(215,200,170,.35)'; c.lineWidth = 1;
    for (const r of World.ROADS) { c.beginPath(); r.pts.forEach((q, i) => { if (i % 6 && i !== r.pts.length - 1) return; const [x, y] = tf(q[0], q[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }
    const lab = (txt, x, y, f, col, left) => { c.font = f; c.fillStyle = col; c.textAlign = left ? 'right' : 'left'; c.fillText(txt, x + (left ? -8 : 8), y + 5); c.textAlign = 'left'; };
    // Siedlungen: Lichtpunkte, Namen nur nah herangezoomt
    for (const S of World.SETTLE) { if (!charted.set(S)) continue; const [x, y] = tf(S.x, S.z); if (x < -20 || y < -20 || x > W + 20 || y > W + 20) continue;
      const dead = S.kind === 'buried' && !S.survivors; c.fillStyle = dead ? 'rgba(140,150,162,.7)' : 'rgba(255,207,138,.8)'; const q = close ? 2.5 : 1.5; c.fillRect(x - q, y - q, 2 * q, 2 * q);
      if (close) lab(S.name, x, y, '12px Courier New', dead ? '#9aa6b2' : '#ffcf8a'); }
    for (const p of World.POI) { if (p.kind === 'buoy' || p.kind === 'berg' || p.kind === 'raft' || !save.disc[p.id]) continue; const [x, y] = tf(p.x, p.z); c.fillStyle = p.kind === 'ghost' ? '#9fe8d8' : p.kind === 'shelf' ? '#d8ecf8' : '#b08a70'; c.fillRect(x - 2, y - 2, 4, 4); }
    // Flughäfen: erst wenn besucht; große Namen immer, kleine nur gezoomt
    for (const ap of World.AIRPORTS) {
      if (ap.gone || ap.own || !charted.ap(ap)) continue;
      const [x, y] = tf(ap.x, ap.z), sz = ({ strip: 3, small: 4, medium: 5, large: 7 }[ap.size] || 5) * Math.min(2.2, Math.sqrt(z0)), dest = mission && mission.dest.id === ap.id;
      c.fillStyle = dest ? GREEN : ap.size === 'strip' ? '#aebdca' : '#e4eef6';
      c.save(); c.translate(x, y); c.rotate(-ap.ang); c.fillRect(-sz, -1.2, sz * 2, 2.4); c.restore(); c.fillRect(x - 2.5, y - 2.5, 5, 5);
      if (ap.size === 'large' || ap.size === 'medium' || zoomed || dest) lab(ap.name, x, y, ap.size === 'large' ? 'bold 15px Courier New' : '14px Courier New', c.fillStyle);
    }
    const spot = (x, z, col, name, sz, left, always) => { const [px, py] = tf(x, z); c.fillStyle = col; c.beginPath(); c.arc(px, py, sz || 4, 0, 6.3); c.fill(); if (name && (zoomed || always)) lab(name, px, py, 'bold 14px Courier New', col, left); };
    for (const [k, q, col, nm] of MAP_X()) if (charted.x(k)) spot(q.x, q.z, col, nm, 5, k === 'platform' || k === 'lighthouse', true);
    if (save.aa && save.aa.on) spot(save.aa.x, save.aa.z, '#3aa0ff', save.aa.name.toUpperCase() + ' (ACTIVE)', 5, false, true);
    if (save.ice && save.ice.st >= 1 && save.ice.st < 3) spot(save.ice.x, save.ice.z, '#3aa0ff', 'THE KNOCKING', 4, false, true);
    for (const S of World.SITES) if (charted.x('site:' + S.name)) spot(S.x, S.z, '#3aa0ff', S.name.toUpperCase(), 5, S.x > World.BORDER * 0.6);
    { const H = World.AIRPORTS.find((a) => a.own); if (H) spot(H.x, H.z, '#3aa0ff', 'LANTERN FIELD (HOME)', 6, false, true); }
    drawRoute(c, tf, s, true);
    c.save(); { const [x, y] = tf(P.pos.x, P.pos.z); c.translate(x, y); c.rotate(-P.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke(); } c.restore();
    c.font = '12px Courier New'; c.fillStyle = 'rgba(232,224,204,.7)'; c.fillText('ZOOM ' + z0.toFixed(1) + '×   wheel: zoom · drag: move', 10, W - 10);
  }
  function fmWorld(e) { const cv = $('fullmap'), r = cv.getBoundingClientRect(), R = World.BORDER * 1.04, W = cv.width, s = W / (2 * R) * fm.z;
    const px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * W; return [(px - W / 2) / s + fm.cx, (py - W / 2) / s + fm.cz]; }
  $('fullmap').addEventListener('wheel', (e) => { e.preventDefault(); const [wx, wz] = fmWorld(e), nz = Math.max(1, Math.min(10, fm.z * (e.deltaY < 0 ? 1.25 : 0.8)));
    fm.z = nz; const [ax, az] = fmWorld(e); fm.cx += wx - ax; fm.cz += wz - az; drawFull(); }, { passive: false });
  $('fullmap').addEventListener('mousedown', (e) => { fm.drag = [e.clientX, e.clientY, fm.cx, fm.cz]; fm.moved = false; });
  addEventListener('mousemove', (e) => { if (!fm.drag) return; const cv = $('fullmap'), r = cv.getBoundingClientRect(), R = World.BORDER * 1.04, k = (2 * R) / fm.z / r.width, dx = e.clientX - fm.drag[0], dy = e.clientY - fm.drag[1];
    if (Math.abs(dx) + Math.abs(dy) > 4) fm.moved = true; fm.cx = fm.drag[2] - dx * k; fm.cz = fm.drag[3] - dy * k; drawFull(); });
  addEventListener('mouseup', () => { setTimeout(() => { fm.drag = null; }, 0); });

  /* ================= Testmenü (Enter): Kreaturen & Ereignisse in 10 s ================= */
  function goNear(x, z, h, what) {   // 3 km davor absetzen, Nase drauf
    const a = Math.atan2(P.pos.z - z, P.pos.x - x), px = x + Math.cos(a) * 3200, pz = z + Math.sin(a) * 3200;
    P.pos.set(px, Math.max(h + 260, World.surfaceAt(px, pz) + 200), pz);
    P.yaw = Math.atan2(-(x - px), -(z - pz)); P.pitch = 0; P.roll = 0; P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ'));
    say(what + ' ahead, 3 km. Fly low over it.', 'TEST', 5);
  }
  const DEV = [
    ['The Shrieker', () => { cnEnd('reset'); cnStart(true); }],
    ['Shrieker: Angel rescue', () => { cnEnd('reset'); cnAngelSave(); }],
    ['Remote site: land on the next strip', () => { dev.site = ((dev.site === undefined ? -1 : dev.site) + 1) % World.SITES.length; landAtSite(World.SITES[dev.site]); }],
    ['Lost squadron (flyby)', () => sqSpawn('fly')],
    ['Lost squadron: skip to the seer', () => { const Q = sqSave(); Q.st = 1; Q.vil = null; sqPickVil(); say('The seer waits in ' + Q.vil + '.', 'TEST', 4); }],
    ['The Angel – hunting', () => { cr.active = false; trySpawn('hunt'); }],
    ['The Angel – passing by', () => { cr.active = false; trySpawn('pass'); }],
    ['Smile in the fog', () => { smile.state = 0; evSmile(); }],
    ['Lights on the ground', () => evLights()],
    ['Phantom aircraft', () => { if (phantom) { scene.remove(phantom.g); phantom = null; } evPhantom(); }],
    ['Radar ghost', () => { radar.ghosts.length = 0; evRadarGhost(); }],
    ['Mimic airfield (teleport)', () => {
      let best = null, bd = 1e9;
      for (const ap of World.airportsNear(P.pos.x, P.pos.z, 40000)) { if (!ap.mimic || ap.gone || ap.dead) continue; const d = Math.hypot(ap.x - P.pos.x, ap.z - P.pos.z); if (d < bd) { bd = d; best = ap; } }
      if (best) goNear(best.x, best.z, best.h, 'Mimic airfield'); else say('No mimic airfield within 40 km.', 'TEST', 4);
    }],
    ['Mimic ship (teleport)', () => {
      const S = World.SEA_S, R = 40000; let best = null, bd = 1e9;
      for (let i = Math.floor((P.pos.x - R) / S); i <= Math.floor((P.pos.x + R) / S); i++) for (let j = Math.floor((P.pos.z - R) / S); j <= Math.floor((P.pos.z + R) / S); j++) {
        const c = World.seaCell(i, j); if (!c || !c.mimic || c.dead) continue; const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < bd) { bd = d; best = c; }
      }
      if (best) goNear(best.x, best.z, World.surfaceAt(best.x, best.z), 'Mimic ship'); else say('No mimic ship within 40 km.', 'TEST', 4);
    }],
    ['Random event', () => directEvent()],
    ['Numbers station: the next broadcast', () => { const N = nsSave(); if (N.n >= 3) N.n = 0; N.found = 0; nsStart(); }],
    ['The swarm over a runway nearby', () => { const c = swCands().map((a) => ({ a, d: Math.hypot(a.x - P.pos.x, a.z - P.pos.z) })).sort((x, y) => x.d - y.d)[0]; if (!c) { say('No airfield near the Boneyard.', 'TEST', 3); return; } swSpawn(c.a); goNear(c.a.x, c.a.z, c.a.h, c.a.name); }],
    ['Crow wall ahead (in flight)', () => { if (!crStart()) say('Fly first, wings level.', 'TEST', 3); }],
    ['Blue moth spirit (at night, in flight)', () => { if (!mtStart()) say('It is already here.', 'TEST', 3); }],
    ['Wendigo crossing the snow (seen from the air)', () => { save.wdAirCd = 0; const f = forward(new THREE.Vector3()); for (let k = 0; k < 30; k++) { const d = 900 + k * 120, x = P.pos.x + f.x * d, z = P.pos.z + f.z * d; if (!World.waterAt(x, z) && World.meshHeight(x, z) > 12) { wdSpawn('air', x, z); say('Below, ahead: something tall crossing the snow.', 'TEST', 4); return; } } say('No open land ahead. Turn towards land.', 'TEST', 4); }],
    ['Voice on the radio: real', () => devCall('real')],
    ['Voice on the radio: not them', () => devCall('fake')],
    ['Voice on the radio: mimic airfield', () => devCall('mimic')],
    ['The waiting ones (phantom field ahead)', () => { if (mission) clearMission(); const S = World.SITES.filter((q) => q.strip !== false && q.ext && q.ext[1] - q.ext[0] > 900).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; if (!S) return; goNear(S.x, S.z, S.h || World.meshHeight(S.x, S.z), S.name); if (!woStart(S)) say('No buried village near ' + S.name + '.', 'TEST', 4); else if (!WO_OK.includes(P.key)) say('They only board the Courier, Titan, Leviathan or Wren.', 'TEST', 5); }],
    ['Defense grid wakes on this route', () => { const A = aaSave(); A.on = 0; aaClear(); if (!mission) { const D = World.AIRPORTS.filter((a) => !a.mimic && !a.gone && !a.own).map((a) => ({ a, d: Math.hypot(a.x - P.pos.x, a.z - P.pos.z) })).filter((q) => q.d > 14000).sort((x, y) => x.d - y.d)[0]; if (D) startMission({ v: 'mail', cat: 'small', dest: D.a, origin: D.a, dist: D.d, reward: 12 }, D.a); }
      if (!aaWake()) { say('No room for it on this route.', 'TEST', 4); return; } const A2 = aaSave(); goNear(A2.x, A2.z, World.meshHeight(A2.x, A2.z), A2.name); P.pos.y = World.meshHeight(A2.x, A2.z) + 700; }],
    ['Knocking under the ice (frozen lake, night)', () => { devTime('night'); for (let k = 0; k < 60000; k++) { const x = P.pos.x + (Math.random() - 0.5) * 60000, z = P.pos.z + (Math.random() - 0.5) * 60000; if (World.meshHeight(x, z) < 9.5 && !World.waterAt(x, z) && World.iceAt(x, z) <= 0 && World.meshHeight(x + 250, z) < 9.5 && World.meshHeight(x - 250, z) < 9.5) {
      const I = iceSave(); I.st = 0; save.iceCd = 0; if (mission) clearMission(); World.update(x, z, T, true); P.pos.set(x, World.meshHeight(x, z) + 150, z); P.onGround = false; P.speed = Math.max(P.speed, spec().cruise || 50); P.throttle = Math.max(P.throttle, 0.7); say('Over a frozen lake. Stay low.', 'TEST', 4); return; } } say('No lake found nearby.', 'TEST', 4); }]
  ];
  function devTime(k) { const t = ((Date.now() / 1000 + (save.dayShift || 0)) % CYCLE + CYCLE) % CYCLE, want = k === 'night' ? 600 : k === 'dusk' ? CYCLE - 50 : NIGHT_LEN + RAMP + 120; save.dayShift = (save.dayShift || 0) + ((want - t) % CYCLE + CYCLE) % CYCLE; dayOverride = null; persist(); }
  function devCall(kind) {
    let ppl = callPeople(); if (!ppl.length) { save.marlowN = save.marlowN || 1; ppl = callPeople(); }
    if (mission) clearMission(); const ap = kind === 'mimic' ? World.AIRPORTS.filter((a) => a.mimic && a.mimic !== 'illusion' && !a.gone && !a.dead).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0] : callRemote();
    if (!ap) { say('No fitting airfield in range.', 'TEST', 4); return; } callRing(ppl[Math.floor(Math.random() * ppl.length)], kind, ap); }
  // Sofort wirksam: Welt, zu Fuß, Fortschritt
  const DEVX = {
    'ON FOOT': [
      ['Wendigo: stalking in the trees', () => { if (!foot.on) { say('Step out first (O), away from villages.', 'TEST', 4); return; } wdFree(); const a = foot.yaw + Math.PI + (Math.random() - 0.5); wdSpawn('stalk', foot.x - Math.sin(a) * 90, foot.z - Math.cos(a) * 90); Snd.howl(); }],
      ['Wendigo: charging, right now', () => { if (!foot.on) { say('Step out first (O).', 'TEST', 4); return; } wdFree(); const a = foot.yaw; wdSpawn('stalk', foot.x - Math.sin(a) * 40, foot.z - Math.cos(a) * 40); wd.mode = 'charge'; }],
      ['Give revolver, rifle and rounds', () => { for (const id of ['revolver', 'rifle']) if (!bagCount(id)) bagAdd(id); bagAdd('rev', 24); bagAdd('rif', 15); persist(); say('Revolver, rifle and rounds are in the bag (I).', 'TEST', 3); }]
    ],
    'WORLD': [
      ['Weather: clear', () => wxSet('clear')], ['Weather: snow', () => wxSet('snow')], ['Weather: fog', () => wxSet('fog')], ['Weather: blizzard', () => wxSet('blizzard')], ['Weather: rain', () => wxSet('rain')],
      ['Reveal the whole map', () => { save.mapAp = {}; save.mapS = {}; save.mapX = {}; for (const a of World.AIRPORTS) save.mapAp[a.id] = 1; for (const S of World.SETTLE) save.mapS[S.name] = 1; for (const S of World.SITES) save.mapX['site:' + S.name] = 1; for (const [k] of MAP_X()) save.mapX[k] = 1; persist(); say('Every place is on the map now.', 'TEST', 3); }],
      ['Forget the map (only Lantern Field)', () => { save.mapAp = {}; save.mapS = {}; save.mapX = {}; persist(); say('The map is blank again.', 'TEST', 3); }],
      ['Time: night', () => { devTime('night'); say('Night.', 'TEST', 2); }],
      ['Time: dusk', () => { devTime('dusk'); say('Dusk.', 'TEST', 2); }],
      ['Time: day', () => { devTime('day'); say('Day.', 'TEST', 2); }],
      ['+500 coins', () => { save.coins += 500; updateCoins(); persist(); }],
      ['Clear the current contract', () => { if (mission) clearMission(); say('No contract.', 'TEST', 2); }]
    ],
    'PROGRESS': [
      ['Play the prologue again', () => prologue(() => { })],
      ['First Light: start again (blizzard, desk contracts)', () => { save.fl = 1; wxSet('blizzard', 420); persist(); say('First Light: the contracts are on the desk again.', 'TEST', 3); }],
      ['Settling In: start the tutorial again', () => { save.tut = {}; persist(); say('Tutorial reset.', 'TEST', 3); }],
      ['First Light: finished', () => { save.fl = 3; persist(); say('First Light done. All boards open.', 'TEST', 3); }],
      ['Squadron: flown with them (seer waits)', () => { const Q = sqSave(); Q.st = 1; Q.vil = null; sqPickVil(); persist(); say('The seer waits in ' + Q.vil + '.', 'TEST', 4); }],
      ['Squadron: finished (Phantom Flier unlocked)', () => { const Q = sqSave(); Q.st = 3; if (!Q.vil) sqPickVil(); persist(); say('The squadron is at rest. Phantom Flier unlocked.', 'TEST', 4); }],
      ['Wendigo: killed (skull in the bag, teleport unlocked)', () => { save.wdSeen = 1; save.wdKill = (save.wdKill || 0) + 1; if (!bagCount('skull') && !save.wdHome) { if (bagFits('skull')) bagAdd('skull'); else save.skullSeat = 1; } persist(); say('A skull, a teleport, a trophy waiting at home.', 'TEST', 4); }],
      ['Ice: knocking heard (ice-reader waits)', () => { const I = iceSave(), V = World.SETTLE.filter((q) => q.kind === 'village').sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0];
        let lx = P.pos.x, lz = P.pos.z; for (let k = 0; k < 60000; k++) { const x = V.x + (Math.random() - 0.5) * 40000, z = V.z + (Math.random() - 0.5) * 40000; if (World.meshHeight(x, z) < 9.5 && !World.waterAt(x, z) && World.iceAt(x, z) <= 0) { lx = x; lz = z; break; } }
        Object.assign(I, { st: 1, x: lx, z: lz, vil: V.name, pat: [1 + Math.floor(Math.random() * 3), 2 + Math.floor(Math.random() * 3), 1 + Math.floor(Math.random() * 2)], told: 0, landed: 0 }); persist(); say('The ice-reader waits in ' + V.name + '.', 'TEST', 4); }],
      ['Numbers: all three groups heard', () => { save.s12 = 1; const N = nsSave(); N.n = 3; persist(); say(nsNote().replace(/<[^>]+>/g, ''), 'TEST', 6); }],
      ['Fly to Site 12 (on approach)', () => { const B = World.BUNKER; if (!B.ready) { say('This world has no bunker.', 'TEST', 3); return; } if (foot.on) { foot.on = false; Snd.hum(false); } if (walk.on) exitWalk(true); const [x, z] = World.bkWorld(0, -4200); World.update(x, z, T, true); P.pos.set(x, B.h + 260, z); P.yaw = B.ang; P.pitch = 0; P.roll = 0; P.onGround = false; P.vtol = false; const sp = spec(); P.speed = sp.heli ? 0 : Math.max(sp.stall * 1.6, sp.cruise * 0.6); P.throttle = 0.5; P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); mode = 'flying'; say('Site 12, 4 km ahead. Runway ' + (nsGroups() || ['', '', '?'])[2] + '.', 'TEST', 4); }],
      ['Taxi into the hall (on the ground)', () => { const B = World.BUNKER; if (!B.ready) return; if (foot.on) { foot.on = false; Snd.hum(false); } const [x, z] = World.bkWorld(0, World.BKD.T1 + 40); World.update(x, z, T, true); P.vtol = false; P.pos.set(x, B.h + model.gearY, z); P.yaw = B.ang; P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); P.onGround = true; P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); mode = 'flying'; const N = nsSave(); N.found = 1; }],
      ['Rare aircraft: all owned', () => { for (const q of RARE) save.owned[q[0]] = true; persist(); say('All eight rare aircraft are in the fleet.', 'TEST', 3); }],
      ['Wyvern: unlocked', () => { save.s12 = 1; const N = nsSave(); N.n = 3; N.found = 1; N.got = 1; save.owned.wyvern = true; persist(); say('The Wyvern MK5 is in the fleet.', 'TEST', 3); }],
      ['Defense grid: switch off', () => { if (aaSave().on) aaOff('code'); else say('No grid is awake.', 'TEST', 3); }],
      ['Reset all entity progress', () => { save.sq = { st: 0 }; save.ice = { st: 0 }; save.ns = { n: 0, found: 0, got: 0 }; save.nsCd = 30; delete save.bkRead; delete save.esSaid; save.sw = { on: 0, n: 0 }; delete save.swSeen; save.swCd = 30; swFree(); save.crCd = 60; save.mtCd = 60; delete save.mtN; crFree(); save.aa = { on: 0 }; aaClear(); delete save.wdSeen; delete save.wdKill; delete save.wdHome; delete save.woDone; save.notesSeen = {}; save.callCd = 30; save.woCd = 30; save.iceCd = 30; save.wdCd = 30; save.wdAirCd = 30; save.aaCd = 30; save.sqCd = 30; if (mission) clearMission(); persist(); say('Entities forgotten. They will come again soon.', 'TEST', 4); }]
    ]
  };
  const DEV_TABS = ['EVENTS', 'ON FOOT', 'WORLD', 'PROGRESS'];
  const dev = { open: false, job: null, t: 0, el: null, cd: null };
  function landAtSite(S) {
    if (!S) return; if (foot.on) { foot.on = false; Snd.hum(false); } if (walk.on) exitWalk(true);
    const [x, z] = World.siteWorld(S, S.land[0], S.land[1]), [x2, z2] = World.siteWorld(S, 1, 0);
    P.yaw = Math.atan2(-(x2 - S.x), -(z2 - S.z)); P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); P.onGround = true;
    if (!S.strip && !spec().heli) {   // keine Piste: nur Hubschrauber und Luftschiff setzen hier auf
      P.pos.set(x, S.h + 300, z); P.onGround = false; P.speed = spec().cruise; P.throttle = 0.7; P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); mode = 'flying';
      World.update(x, z, T, true); say(S.name + ' has no strip. Only a helicopter or the airship can set down here.', 'SYSTEM', 4); return;
    }
    P.pos.set(x, S.h + model.gearY, z); P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); mode = 'flying'; dockLock = true;
    World.update(x, z, T, true);
    say('Landed at ' + S.name + '. O: step outside.', 'DEV', 3);
  }
  // Weltkarte (G): Klick teleportiert. Ein Klick nahe einem blauen Ort setzt direkt auf dessen Piste
  function mapTeleport(e) {
    if (fm.moved) { fm.moved = false; return; }
    if (!DEVM) return;
    if (mode !== 'flying') { say('Take off first, then pick a place on the map.', 'SYSTEM', 2.5); return; }
    const [x, z] = fmWorld(e);
    const site = World.siteNear(x, z, 2200);
    $('fullmapWrap').classList.add('hidden'); lookBlock = performance.now() + 300; lockPtr();
    const own = World.AIRPORTS.find((a) => a.own);
    if (own && Math.hypot(own.x - x, own.z - z) < 2500 && (!site || Math.hypot(own.x - x, own.z - z) < Math.hypot(site.x - x, site.z - z))) { $('fullmapWrap').classList.add('hidden'); landAtHome(own); return; }
    if (site) { landAtSite(site); return; }
    const B = World.BORDER - 3000, tx = Math.max(-B, Math.min(B, x)), tz = Math.max(-B, Math.min(B, z));
    if (foot.on) { foot.on = false; Snd.hum(false); } if (walk.on) exitWalk(true);
    if (cn.active) cnEnd('reset');
    World.update(tx, tz, T, true);
    const sp = spec(); P.pos.set(tx, World.surfaceAt(tx, tz) + 400, tz); P.pitch = 0; P.roll = 0; P.onGround = false;
    P.speed = sp.heli ? 0 : sp.cruise; P.throttle = sp.heli ? P.throttle : Math.max(P.throttle, 0.7); P.vel.set(0, 0, 0);
    P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); if (sp.airship) auto.alt = P.pos.y;
    say('Teleported. 400 m above the ground.', 'SYSTEM', 2.5);
  }
  $('fullmap').addEventListener('click', mapTeleport);
  function devMenu(open) {
    if (!dev.el) {
      dev.el = document.createElement('div'); dev.el.id = 'devMenu'; document.body.appendChild(dev.el);
      dev.cd = document.createElement('div'); dev.cd.id = 'devCd'; document.body.appendChild(dev.cd);
      dev.el.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) { dev.tab = +t.dataset.tab; Snd.click(); devMenu(true); return; } const b = e.target.closest('[data-dev]'); if (b) devPick(+b.dataset.dev); else if (e.target === dev.el) devMenu(false); });
    }
    dev.open = open; dev.tab = dev.tab || 0;
    if (open) {
      const tab = DEV_TABS[dev.tab], list = tab === 'EVENTS' ? DEV : DEVX[tab], key = (i) => i < 9 ? String(i + 1) : i < 35 ? String.fromCharCode(56 + i) : '';
      dev.el.innerHTML = '<div class="dvBox"><h3>DEV MENU</h3><div class="dvTabs">' + DEV_TABS.map((t, i) => '<span data-tab="' + i + '" class="' + (i === dev.tab ? 'on' : '') + '">' + t + '</span>').join('') + '</div><div class="dvList">' +
        list.map((d, i) => '<button data-dev="' + i + '"><b>' + key(i) + '</b>' + d[0] + '</button>').join('') + '</div>' +
        '<p>' + (tab === 'EVENTS' ? (mode === 'flying' ? 'Events start 10 s after you choose. ' : 'Events only work in flight. Take off first. ') : 'Takes effect at once. ') + '← → or click a tab · 1–9, A–Z or click · Enter / Esc closes' + (dev.job ? '<br>Pending: ' + DEV[dev.job.i][0] + ' — choosing again replaces it' : '') + '</p></div>';
      unlockPtr();
    } else if (mode === 'flying' && !paused && !mapAim) { lookBlock = performance.now() + 300; lockPtr(); }
    dev.el.classList.toggle('on', open);
  }
  function devPick(i) {
    const tab = DEV_TABS[dev.tab || 0];
    if (tab !== 'EVENTS') { const q = DEVX[tab][i]; if (!q) return; Snd.click(); q[1](); devMenu(true); return; }
    if (mode !== 'flying' || !DEV[i]) return;
    dev.job = { i, t: 10 }; devMenu(false);
    say(DEV[i][0] + ' in 10 seconds.', 'TEST', 2.5);
  }
  function updateDev(dt) {
    if (!dev.cd) return;
    if (dev.job && mode !== 'flying') dev.job = null;
    if (dev.job) {
      dev.job.t -= dt;
      dev.cd.textContent = DEV[dev.job.i][0].toUpperCase() + ' · ' + Math.max(0, Math.ceil(dev.job.t));
      if (dev.job.t <= 0) { const j = dev.job; dev.job = null; DEV[j.i][1](); }
    }
    dev.cd.style.display = dev.job ? 'block' : 'none';
  }


  /* ================= Die Zahlenstation: eine Stimme auf einer leeren Frequenz, drei Zahlengruppen, ein Tor im Berg ================= */
  const ns = { t: 0, play: null, disp: null, cine: null, lamps: null };
  const NSW = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  function nsSave() { return save.ns = save.ns || { n: 0, found: 0, got: 0 }; }
  // Site 12 kommt später in der Story (Akt II) und auf anderem Weg; bis dahin keine Sendungen, keine Notizen, kein Fund aus der Luft
  const s12Open = () => { const N = save.ns || {}; return !!(save.s12 || N.found || N.got); };
  function nsGroups() {
    const B = World.BUNKER, H = World.AIRPORTS.find((a) => a.own); if (!B.ready || !H) return null;
    const dx = B.x - H.x, dz = B.z - H.z, brg = hdgOf(Math.atan2(-dx, -dz)), km = String(Math.round(Math.hypot(dx, dz) / 1000)).padStart(2, '0');
    let rw = Math.round(((-B.ang * 180 / Math.PI) % 360 + 360) % 360 / 10); if (rw === 0) rw = 36;
    return [brg, km, String(rw).padStart(2, '0')];
  }
  function nsNote() {
    const N = nsSave(), G = nsGroups(); if (!G) return '';
    const h = G.slice(0, N.n).join(' · ');
    if (N.n === 1) return 'A voice on an empty frequency, at night, reading numbers: <b>' + h + '</b>. Three digits. A heading? From where?';
    if (N.n === 2) return 'The voice again: <b>' + h + '</b>. A heading and a distance, maybe. From home.';
    return 'The numbers, all of them: <b>' + h + '</b>. From Lantern Field fly heading ' + G[0] + ' for ' + (+G[1]) + ' km. The last pair reads like a runway: ' + G[2] + '.';
  }
  function nsTick(dt) {
    const N = nsSave(), B = World.BUNKER; if (!B.ready || !started) return;
    if (ns.play) { nsPlay(dt); }
    else if (s12Open() && mode === 'flying' && !foot.on && !P.onGround && N.n < 3 && !N.found) {
      save.nsCd = (save.nsCd === undefined ? 900 : save.nsCd) - dt;
      if (save.nsCd <= 0 && dayCycle().k < 0.25 && P.pos.y - World.surfaceAt(P.pos.x, P.pos.z) > 250 && !cn.active && !dlg.open && !(mission && mission.ghost)) nsStart();
    }
    // Entdeckung und Halle
    const x = foot.on ? foot.x : P.pos.x, z = foot.on ? foot.z : P.pos.z, d = Math.hypot(x - B.x, z - B.z);
    if (!N.found && s12Open() && d < 1400 && mode === 'flying') { N.found = 1; save.mapX = save.mapX || {}; save.mapX.bunker = 1; persist(); say('A runway on a shelf of rock, running straight at the mountain. At its end a gate stands open, lit red. Someone left the lights on.', '', 6); setTimeout(() => say('Stencilled over the gate: SITE 12. SECRET RESEARCH FACILITY. Now on your map.', '', 5), 6000); }
    nsDisplay(d < 7000 && !N.got ? 'tarp' : d < 7000 && P.key !== 'wyvern' && save.owned.wyvern ? 'bare' : null);
    if (N.found && !N.got && !ns.cine && mode === 'flying') { const q = World.bunkerIn(x, z); if (q && q.lz > World.BKD.T1 + 15 && (foot.on || (P.onGround && P.speed < 6))) nsCineStart(); }
    if (ns.cine) nsCineTick(dt);
  }
  function nsStart() {
    save.s12 = 1;
    const N = nsSave(), G = nsGroups(); if (!G || ns.play || N.n >= 3) return; save.nsCd = 700 + Math.random() * 500;
    const grp = G[N.n].split('').map((c) => NSW[+c]).join('. ') + '.';
    ns.play = { t: 0, i: 0, lines: [['The radio clicks over to a band that should be empty. A tone, three times.', '', 4, 1], ['Then a voice, flat and slow, like someone reading off a card:', '', 3.5], [grp, 'EMPTY FREQUENCY', 5], ['…' + grp, 'EMPTY FREQUENCY', 5], ['Nothing else. The band goes back to hiss.', '', 3.5]] };
    persist();
  }
  function nsPlay(dt) {
    const Q = ns.play; Q.t -= dt; if (Q.t > 0) return;
    if (Q.i >= Q.lines.length) { ns.play = null; const N = nsSave(); N.n = Math.min(3, N.n + 1); persist(); return; }
    const [txt, who, dur, tone] = Q.lines[Q.i++]; if (tone && Snd.aaTone) Snd.aaTone(); say(txt, who, dur); Q.t = dur + 0.4;
  }
  // Ausgestellte Maschine in der Halle: unter der Plane, bis man sie findet; danach offen, solange man nicht in ihr sitzt
  function nsDisplay(kind) {
    const B = World.BUNKER; if ((ns.disp && ns.disp.kind) === kind) return;
    if (ns.disp) { scene.remove(ns.disp.g); ns.disp = null; } if (!kind) return;
    const g = new THREE.Group(), m = BUILD.wyvern(); m.group.traverse((o) => { if (o.userData.gear) o.visible = true; }); m.group.position.y = m.gearY; g.add(m.group);
    for (const w of m.wyv.wings) w.rotation.y = w.userData.sx * 0.9;   // Flügel zum Parken ganz nach hinten
    if (kind === 'tarp') { const tp = new THREE.Mesh(new THREE.BoxGeometry(14, 5.5, 27), new THREE.MeshLambertMaterial({ color: 0x5b5a4e, flatShading: true })); tp.position.y = 2.8; g.add(tp); const tp2 = new THREE.Mesh(new THREE.BoxGeometry(10, 1.6, 22), tp.material); tp2.position.y = 6.2; g.add(tp2); g.userData.tarp = [tp, tp2]; m.group.visible = false; }
    const [wx, wz] = World.bkWorld(0, World.BKD.T1 + 130); g.position.set(wx, B.h + 0.1, wz); g.rotation.y = B.ang + Math.PI;   // Nase zum Ausgang
    scene.add(g); ns.disp = { kind, g, m };
  }
  function nsLamps(on) { const g = World.BUNKER.g; if (!g || !g.userData.bunker) return []; const L = g.userData.bunker.hallLamps; if (on !== undefined) for (const q of L) q.visible = on; return L; }
  function nsCineStart() {
    ns.cine = { t: 0, lit: 0 }; P.throttle = 0; if (Snd.deep) Snd.deep();
    say('Your steps go a long way in here. A switch panel by the wall; most of it is dead.', '', 4);
  }
  function nsCineTick(dt) {
    const C = ns.cine; C.t += dt; const L = nsLamps();
    if (C.t > 4 && C.lit < L.length && C.t > 4 + C.lit * 0.45) { L[C.lit++].visible = true; Snd.click(); }
    if (C.t > 4 && ns.disp && ns.disp.g.userData.tarp && C.t > 4 + L.length * 0.45 + 1) { for (const q of ns.disp.g.userData.tarp) { q.position.y += dt * 6; q.position.x += dt * 3; q.material.transparent = true; q.material.opacity = Math.max(0, (q.material.opacity || 1) - dt * 0.5); } ns.disp.m.group.visible = true; }
    if (C.t > 4 + L.length * 0.45 + 4 && !C.done) {
      C.done = true; const N = nsSave(); N.got = 1; save.owned.wyvern = true; persist(); nsDisplay(null); nsDisplay('bare');
      dlgShow('SITE 12 · SECRET RESEARCH FACILITY', 'The lights come on one bank at a time, all the way to the back wall. In the middle of the hall, under a tarp gone stiff with cold, a black airframe: two seats, wings swept back for parking, four nozzles under the belly.<br><br>A plate on the nose: <b>WYVERN MK5</b>. In the back seat, a logbook with one entry, and it is not dated.<br><br><i>She is yours now. Any hangar can fetch her.</i>',
        [{ t: 'Take her now', f: () => { dlgClose(); nsTake(); } }, { t: 'Leave her here for now', f: () => { dlgClose(); say('The Wyvern waits. Lantern Field can call her up any time.', '', 4); } }]);
    }
    if (C.done && !dlg.open) ns.cine = null;
  }
  function nsTake() {
    const B = World.BUNKER; if (foot.on) { foot.on = false; Snd.hum(false); } if (walk.on) exitWalk(true);
    const [wx, wz] = World.bkWorld(0, World.BKD.T1 + 130);
    setPlane('wyvern'); nsDisplay(null);
    P.pos.set(wx, B.h + model.gearY, wz); P.yaw = B.ang + Math.PI; P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); P.onGround = true;
    P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); applyPlane(); mode = 'flying'; lockPtr();
    say('Cold seat, warm engines: someone kept her ready. Taxi out through the tunnel, or K and lift straight up once you are outside.', 'WYVERN', 6);
  }

  /* ================= Der Schwarm: verwirrte Vorkriegsdrohnen über einer Piste, die jedem Licht folgen ================= */
  const sw = { g: null, d: [], hurtCd: 0, idle: 0, said: 0, settle: 0 };
  function swSave() { return save.sw = save.sw || { on: 0, n: 0 }; }
  const swBone = () => World.SITES.find((S) => S.kind === 'boneyard');
  function swCands() { const Bn = swBone(); if (!Bn) return []; return World.AIRPORTS.filter((a) => !a.own && !a.mimic && !a.gone && !a.sea && !a.heliOnly && Math.hypot(a.x - Bn.x, a.z - Bn.z) < 42000); }
  function swSpawn(ap) {
    const W = swSave(); Object.assign(W, { on: 1, ap: ap.id, x: ap.x, z: ap.z }); sw.idle = 0; swFree(); persist();
  }
  function swFree() { if (sw.g) scene.remove(sw.g); sw.g = null; sw.d = []; }
  function swBuild() {
    const W = swSave(), ap = World.AIRPORTS.find((a) => a.id === W.ap); sw.g = new THREE.Group(); scene.add(sw.g); sw.d = [];
    const body = new THREE.MeshLambertMaterial({ color: 0x5a6068, flatShading: true }), dk = new THREE.MeshLambertMaterial({ color: 0x24282c, flatShading: true }), rot = new THREE.MeshBasicMaterial({ color: 0x9aa4ac, transparent: true, opacity: 0.35, depthWrite: false });
    const rg = new THREE.CylinderGeometry(0.9, 0.9, 0.05, 10);
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 1.2), body)); g.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.2), dk).rotateY(0.785)); g.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.2), dk).rotateY(-0.785));
      for (const [x, z] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) { const r = new THREE.Mesh(rg, rot); r.position.set(x, 0.15, z); g.add(r); }
      const lamp = Models.glowSprite(0xffc26a, 4.5); lamp.position.y = -0.4; g.add(lamp); g.scale.setScalar(1.7);
      const a = Math.random() * 6.283, r = 40 + Math.random() * 220, y = (ap ? ap.h : World.surfaceAt(W.x, W.z)) + 22 + Math.random() * 40;
      g.position.set(W.x + Math.cos(a) * r, y, W.z + Math.sin(a) * r); sw.g.add(g);
      sw.d.push({ g, lamp, v: new THREE.Vector3(), off: new THREE.Vector3((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 70), ph: Math.random() * 6.283 });
    }
  }
  function swCenter() { const c = new THREE.Vector3(); for (const q of sw.d) c.add(q.g.position); return sw.d.length ? c.multiplyScalar(1 / sw.d.length) : c; }
  function swTick(dt) {
    const W = swSave(); if (!started) return;
    const px = foot.on ? foot.x : P.pos.x, pz = foot.on ? foot.z : P.pos.z;
    if (W.gift && mode === 'flying' && P.onGround && !foot.on) { const st = World.siteStrip(P.pos.x, P.pos.z); if (st && st.kind === 'boneyard' && P.speed < 3) swGift(); }
    if (!W.on) {
      if (sw.g && !sw.settle) swFree();
      if (sw.settle) swSettle(dt);
      if (mode !== 'flying' || P.onGround || save.peaceful) return;
      save.swCd = (save.swCd === undefined ? 1500 : save.swCd) - dt; if (save.swCd > 0) return;
      const ap = swCands().find((a) => { const d = Math.hypot(a.x - px, a.z - pz); return d > 5000 && d < 9000; });
      if (ap) { swSpawn(ap); save.swCd = 2400 + Math.random() * 1800; }
      return;
    }
    const d0 = Math.hypot(W.x - px, W.z - pz);
    if (d0 > 11000) { if (sw.g) swFree(); const ap = World.AIRPORTS.find((a) => a.id === W.ap); if (ap && sw.idle > 0) { W.x = ap.x; W.z = ap.z; sw.idle = 0; } return; }
    if (!sw.g) swBuild();
    const ap = World.AIRPORTS.find((a) => a.id === W.ap), c = swCenter(), Bn = swBone();
    if (!save.swSeen && d0 < 4000) { save.swSeen = 1; persist(); say((ap ? ap.name.toUpperCase() + ' TOWER' : 'TOWER') + ': careful on approach. The swarm is back over the runway: old drones from before the war, nobody knows whose. They go for anything that shines. If you could lead them off. The Boneyard, maybe. That is where old machines go.', 'TOWER', 9); }
    // Was lockt sie? Leuchtfackel vor Bordlicht vor Heimat
    let tgt = null, follow = false;
    for (const f of flares) if (f.t < 5 && f.g.position.distanceTo(c) < 1000) { tgt = f.g.position.clone(); break; }
    const pp = foot.on ? new THREE.Vector3(foot.x, foot.y + 2, foot.z) : P.pos;
    if (!tgt && lightsOn && pp.distanceTo(c) < 1100 && mode === 'flying') { tgt = pp.clone().addScaledVector(foot.on ? new THREE.Vector3() : forward(new THREE.Vector3()), foot.on ? 0 : -70); tgt.y += 10; follow = true; }
    if (follow && !sw.said) { sw.said = 1; say('Sixteen small lamps turn towards your light, all at once, and come after you like ducklings.', '', 5); }
    if (!tgt) { sw.idle += dt; sw.said = 0;
      if (ap && (sw.idle > 90 || Math.hypot(c.x - ap.x, c.z - ap.z) < 600)) tgt = new THREE.Vector3(ap.x, ap.h + 35, ap.z); else tgt = c.clone(); }
    else sw.idle = 0;
    const gH = World.surfaceAt(c.x, c.z);
    for (const q of sw.d) {
      q.ph += dt; const want = tgt.clone().add(q.off).add(new THREE.Vector3(Math.sin(q.ph * 0.7) * 12, Math.sin(q.ph * 1.3) * 5, Math.cos(q.ph * 0.9) * 12));
      want.y = Math.max(want.y, World.surfaceAt(want.x, want.z) + 14);
      const acc = want.sub(q.g.position).multiplyScalar(0.9); q.v.addScaledVector(acc, dt); q.v.multiplyScalar(1 - Math.min(1, 1.1 * dt));
      const sp = q.v.length(), mx = follow ? 92 : 40; if (sp > mx) q.v.multiplyScalar(mx / sp);
      q.g.position.addScaledVector(q.v, dt); q.g.rotation.y += dt * 0.4; q.g.rotation.z = -q.v.x * 0.004; q.g.rotation.x = q.v.z * 0.004;
      q.lamp.material.opacity = 0.55 + 0.45 * Math.max(0, Math.sin(q.ph * 3));
    }
    W.x = c.x; W.z = c.z;
    // anfliegen: Zusammenstöße
    sw.hurtCd -= dt;
    if (mode === 'flying' && !foot.on && !P.onGround && sw.hurtCd <= 0) for (const q of sw.d) if (q.g.position.distanceTo(P.pos) < model.radius * 0.55 + 3) { damagePlayer(6, 'terrain'); q.v.set((Math.random() - 0.5) * 60, 30, (Math.random() - 0.5) * 60); sw.hurtCd = 0.6; say('A drone clatters off the airframe and wobbles away, offended.', '', 2.5); break; }
    // angekommen: zur Ruhe in der Boneyard
    if (Bn && Math.hypot(c.x - Bn.x, c.z - Bn.z) < 520) { W.on = 0; W.n = (W.n || 0) + 1; W.gift = 1; sw.settle = { t: 0, B: Bn }; persist(); say('Over the Boneyard the swarm slows, circles once and drops in among the old wrecks, one by one, lamps going out like someone turning in for the night.', '', 7); Snd.coin(); }
  }
  function swSettle(dt) {
    const S = sw.settle; S.t += dt;
    sw.d.forEach((q, i) => { const a = i * 0.39, r = 60 + (i % 5) * 45, tx = S.B.x + Math.cos(a) * r, tz = S.B.z + Math.sin(a) * r, ty = S.B.h + 1; q.g.position.x += (tx - q.g.position.x) * Math.min(1, dt * 0.6); q.g.position.z += (tz - q.g.position.z) * Math.min(1, dt * 0.6); q.g.position.y += (ty - q.g.position.y) * Math.min(1, dt * 0.5); if (S.t > 6 + i * 0.4) q.lamp.visible = false; });
    if (S.t > 20) { sw.settle = 0; swFree(); }
  }
  function swGift() {
    const W = swSave(); W.gift = 0; const c = 60 + Math.floor(Math.random() * 40); save.coins += c; updateCoins(); P.hp = P.maxHp; persist(); Snd.coin();
    say('Small drones lift out of the wrecks and bring you things, one each: a gauge, a coil of good wire, a can of fuel, a pilot\'s pin. They set them down by the wheels and go back to sleep. +' + c + ' coins. They patched the hull too, a little crooked.', '', 8);
  }

  /* ================= Navigator: Suche auf der großen Karte nach bekannten Orten ================= */
  const nav = { el: null, q: null, list: null, res: [] };
  function navTyping(e) { const a = document.activeElement; if (!a || a.id !== 'navQ') return false; if (e.code === 'Escape') { a.blur(); return true; } if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (nav.res[0]) navGo(nav.res[0]); return true; } return true; }
  function navPlaces() {
    const out = [], mX = save.mapX || {}, mA = save.mapAp || {}, mS = save.mapS || {};
    for (const a of World.AIRPORTS) if ((a.own || mA[a.id]) && !a.gone) out.push({ n: a.name, k: a.own ? 'home' : 'airfield', x: a.x, z: a.z, go: () => a.own ? landAtHome(a) : navAirport(a) });
    for (const S of World.SITES) if (mX['site:' + S.name]) out.push({ n: S.name, k: S.strip ? 'strip' : 'place', x: S.x, z: S.z, go: () => landAtSite(S) });
    for (const S of World.SETTLE) if (mS[S.name]) out.push({ n: S.name, k: S.kind === 'buried' ? 'buried village' : S.kind || 'settlement', x: S.x, z: S.z, go: () => navNear(S.x, S.z, S.name) });
    for (const [k, o, , lab] of MAP_X()) if (mX[k] && o && o.x !== undefined) out.push({ n: k === 'bunker' ? World.BUNKER.name : (lab && lab !== '???' ? lab : k).toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()), k: 'landmark', x: o.x, z: o.z, go: () => k === 'bunker' ? navBunker() : navNear(o.x, o.z, lab || k) });
    return out;
  }
  function navLeave() { if (foot.on) { foot.on = false; foot.drive = false; Snd.hum(false); Snd.diesel && Snd.diesel(false); } if (walk.on) exitWalk(true); if (cn.active) cnEnd('reset'); P.vtol = false; }
  function navAirport(a) { navLeave(); World.update(a.x, a.z, T, true); mode = 'flying'; placeAtAirport(a); dockLock = true; say(a.name + '. On the runway, engines idling.', 'NAVIGATOR', 3); }
  function navBunker() { const B = World.BUNKER; navLeave(); const [x, z] = World.bkWorld(0, World.BKD.L0 + 60); World.update(x, z, T, true); mode = 'flying'; P.pos.set(x, B.h + model.gearY, z); P.yaw = B.ang; P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); P.onGround = true; P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); applyPlane(); dockLock = true; say(B.name + '. The gate is ahead.', 'NAVIGATOR', 3); }
  function navNear(x, z, name) {   // landen, wo es geht: Platz oder Flugfeld in der Nähe, sonst knapp darüber in der Luft
    const S = World.siteNear(x, z, 5000), A = World.AIRPORTS.filter((a) => !a.gone && !a.mimic && !a.sea).map((a) => ({ a, d: Math.hypot(a.x - x, a.z - z) })).sort((p, q) => p.d - q.d)[0];
    if (A && A.d < 6000 && (!S || A.d < Math.hypot(S.x - x, S.z - z))) { navAirport(A.a); say('The nearest runway to ' + name + ': ' + A.a.name + ', ' + (A.d / 1000).toFixed(1) + ' km.', 'NAVIGATOR', 4); return; }
    if (S && (S.strip || spec().heli)) { landAtSite(S); say('The nearest place to land near ' + name + ': ' + S.name + '.', 'NAVIGATOR', 4); return; }
    navLeave(); const a = Math.atan2(P.pos.z - z, P.pos.x - x), px = x + Math.cos(a) * 1500, pz = z + Math.sin(a) * 1500; World.update(px, pz, T, true); mode = 'flying';
    const sp = spec(); P.pos.set(px, World.surfaceAt(px, pz) + 300, pz); P.yaw = Math.atan2(-(x - px), -(z - pz)); P.pitch = 0; P.roll = 0; P.onGround = false; P.speed = sp.heli ? 0 : sp.cruise; P.throttle = sp.heli ? P.throttle : Math.max(P.throttle, 0.7); P.vel.set(0, 0, 0); P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); if (sp.airship) auto.alt = P.pos.y;
    say('No runway near ' + name + '. You are 1.5 km out, nose on it.', 'NAVIGATOR', 4);
  }
  function navGo(r) { if (mode !== 'flying' && mode !== 'docked') return; if (mode === 'docked') { closeMenu && closeMenu(); undock && undock(); } $('fullmapWrap').classList.add('hidden'); nav.q.blur(); nav.q.value = ''; lookBlock = performance.now() + 300; lockPtr(); r.go(); camQuat.copy(P.quat); if (r.k === 'strip' || r.k === 'place') say(r.n + '. Set down and parked.', 'NAVIGATOR', 3); }
  function navDraw() {
    if (!nav.el) {
      nav.el = document.createElement('div'); nav.el.id = 'navBox'; $('fullmapWrap').appendChild(nav.el);
      nav.el.innerHTML = '<div class="nvT">NAVIGATOR</div><input id="navQ" placeholder="search a place you have found…" autocomplete="off"><div class="nvL"></div>';
      nav.q = nav.el.querySelector('#navQ'); nav.list = nav.el.querySelector('.nvL');
      nav.q.addEventListener('input', navList); nav.q.addEventListener('mousedown', (e) => e.stopPropagation());
      nav.list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && nav.res[+b.dataset.i]) navGo(nav.res[+b.dataset.i]); });
      nav.el.addEventListener('wheel', (e) => e.stopPropagation());
    }
    nav.el.style.display = gearOn('nav') ? '' : 'none'; if (gearOn('nav')) navList();
  }
  function navList() {
    const q = nav.q.value.trim().toLowerCase(), px = P.pos.x, pz = P.pos.z;
    nav.res = navPlaces().filter((r) => !q || r.n.toLowerCase().includes(q) || r.k.includes(q)).map((r) => Object.assign(r, { d: Math.hypot(r.x - px, r.z - pz) })).sort((a, b) => (q && a.n.toLowerCase().startsWith(q) ? 0 : 1) - (q && b.n.toLowerCase().startsWith(q) ? 0 : 1) || a.d - b.d).slice(0, 12);
    nav.list.innerHTML = nav.res.length ? nav.res.map((r, i) => '<button data-i="' + i + '"><b>' + esc(r.n) + '</b><span>' + r.k + ' · ' + (r.d / 1000).toFixed(0) + ' km</span></button>').join('') : '<p>Nothing found yet by that name.</p>';
  }
  /* ================= Die Krähenwand: tote Vögel ziehen sich vor dir zu einer Wand zusammen ================= */
  const cw = { on: false, g: null, pts: null, n: 700, base: null, ph: null, from: null, c: new THREE.Vector3(), nrm: new THREE.Vector3(), side: new THREE.Vector3(), t: 0, st: 'gather', lvT: 0, holes: [], hitCd: 0, inside: 0, said: 0 };
  function crFree() { if (cw.g) { scene.remove(cw.g); cw.pts.geometry.dispose(); } cw.g = null; cw.on = false; const v = $('crowVeil'); if (v) v.style.opacity = 0; }
  function crStart() {
    if (cw.on || mode !== 'flying' || P.onGround || foot.on) return false;
    const f = forward(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 0.01) return false; f.normalize();
    cw.nrm.copy(f); cw.side.set(-f.z, 0, f.x); cw.c.copy(P.pos).addScaledVector(f, 2600); cw.c.y = Math.max(P.pos.y, World.surfaceAt(cw.c.x, cw.c.z) + 160);
    const N = cw.n, pos = new Float32Array(N * 3); cw.base = new Float32Array(N * 3); cw.ph = new Float32Array(N); cw.from = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { cw.base[i * 3] = (Math.random() - 0.5) * 1100; cw.base[i * 3 + 1] = (Math.random() - 0.5) * 460; cw.base[i * 3 + 2] = (Math.random() - 0.5) * 50; cw.ph[i] = Math.random() * 6.283;
      const a = Math.random() * 6.283, r = 1200 + Math.random() * 1500; cw.from[i * 3] = Math.cos(a) * r; cw.from[i * 3 + 1] = 300 + Math.random() * 600; cw.from[i * 3 + 2] = Math.sin(a) * r; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(2, 14); c.quadraticCurveTo(10, 6, 16, 16); c.quadraticCurveTo(22, 6, 30, 14); c.lineTo(16, 20); c.closePath(); c.fill();
    const mat = new THREE.PointsMaterial({ color: 0x0c0b0c, size: 16, fog: false, map: new THREE.CanvasTexture(cv), transparent: true, alphaTest: 0.3, depthWrite: false });
    cw.pts = new THREE.Points(geo, mat); cw.pts.frustumCulled = false; cw.g = new THREE.Group(); cw.g.add(cw.pts); scene.add(cw.g);
    cw.on = true; cw.t = 0; cw.st = 'gather'; cw.lvT = 0; cw.holes = []; cw.inside = 0; cw.said = 0; save.crCd = 1800 + Math.random() * 1800; persist();
    say('Ahead, the sky goes grainy. Birds, thousands of them, coming together from every side. None of them is calling.', '', 6);
    return true;
  }
  function crTick(dt) {
    if (!started) return;
    if (!cw.on) {
      if (mode !== 'flying' || P.onGround || foot.on || save.peaceful || dlg.open || cn.active || (mission && mission.ghost) || mt.on) return;
      save.crCd = (save.crCd === undefined ? 1400 : save.crCd) - dt;
      if (save.crCd <= 0 && dayCycle().k > 0.15 && P.speed > spec().stall * 1.2 && P.pos.y - World.surfaceAt(P.pos.x, P.pos.z) > 150 && !spec().heli) crStart();
      return;
    }
    cw.t += dt; if (mode !== 'flying' || foot.on) { crFree(); return; }
    const toP = P.pos.clone().sub(cw.c); toP.y = 0; const dist = toP.length();
    if (cw.st === 'gather' && cw.t > 14) cw.st = 'hold';
    if (cw.st === 'hold') { const n = toP.clone().normalize().multiplyScalar(-1); cw.nrm.lerp(n, Math.min(1, dt * 0.15)).normalize(); cw.side.set(-cw.nrm.z, 0, cw.nrm.x); cw.c.addScaledVector(toP.normalize(), dt * 18); }
    if (cw.st !== 'leave' && (cw.t > 75 || dist > 9000)) { cw.st = 'leave'; cw.lvT = cw.t; }
    const k = cw.st === 'gather' ? (cw.t / 14) * (cw.t / 14) * (3 - 2 * cw.t / 14) : 1, lv = cw.st === 'leave' ? Math.min(1, (cw.t - cw.lvT) / 10) : 0;
    if (cw.st === 'leave' && lv >= 1) { crFree(); return; }
    cw.holes = cw.holes.filter((h) => (h.t -= dt) > 0);
    for (const f of flares) if (f.t < 3 && !f.crow) { const r = f.g.position.clone().sub(cw.c), along = r.dot(cw.nrm); if (Math.abs(along) < 260) { f.crow = 1; cw.holes.push({ u: r.dot(cw.side), v: r.y, t: 7 }); if (!cw.said) { cw.said = 1; say('The flare goes off in the middle of them and the wall tears open, birds wheeling away from the light.', '', 4); } } }
    const pa = cw.pts.geometry.attributes.position, A = pa.array, tt = performance.now() / 1000, m = 1 - k + lv;
    for (let i = 0; i < cw.n; i++) {
      let u = cw.base[i * 3], v = cw.base[i * 3 + 1], w = cw.base[i * 3 + 2]; const ph = cw.ph[i];
      u += Math.sin(tt * 0.9 + ph) * 14; v += Math.sin(tt * 1.7 + ph * 2) * 8; w += Math.cos(tt * 1.1 + ph) * 12;
      for (const h of cw.holes) { const du = u - h.u, dv = v - h.v, d = Math.hypot(du, dv); if (d < 190) { const push = (190 - d) * Math.min(1, h.t / 2); u += du / (d + 1) * push; v += dv / (d + 1) * push; } }
      let x = cw.c.x + cw.side.x * u + cw.nrm.x * w, y = cw.c.y + v, z = cw.c.z + cw.side.z * u + cw.nrm.z * w;
      if (m > 0) { x += cw.from[i * 3] * m; y += cw.from[i * 3 + 1] * m; z += cw.from[i * 3 + 2] * m; }
      A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z;
    }
    pa.needsUpdate = true;
    // drin? Sicht weg, Dellen, der Motor verschluckt sich. Mit Nachbrenner brennt man durch
    const r = P.pos.clone().sub(cw.c), along = r.dot(cw.nrm), u0 = r.dot(cw.side), v0 = r.y;
    let hole = false; for (const h of cw.holes) if (Math.hypot(u0 - h.u, v0 - h.v) < 150) hole = true;
    const inW = cw.st !== 'leave' && k > 0.8 && Math.abs(u0) < 560 && Math.abs(v0) < 240 && !hole;
    const near = inW ? Math.max(0, 1 - Math.abs(along) / 90) : 0;
    $('crowVeil').style.opacity = Math.min(0.92, near * 1.2);
    cw.hitCd -= dt;
    if (inW && Math.abs(along) < 30 && cw.hitCd <= 0) {
      cw.hitCd = 0.25; const ab = model.afterburner && model.afterburner.visible;
      if (ab) { if (!cw.inside) say('The afterburner punches a burning tunnel straight through them.', '', 3); }
      else { damagePlayer(P.maxHp * 0.025, 'terrain'); P.speed *= 0.95; if (!cw.inside) say('They hit the canopy like thrown gravel. The engine coughs on feathers.', '', 3.5); }
      cw.inside = 1;
    } else if (Math.abs(along) > 60) cw.inside = 0;
  }
  /* ================= Der Lichtfalter: ein großer, stiller, blau glühender Geist ================= */
  const mt = { on: false, g: null, w: [], t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), mote: null, mL: [], near: 0, seen: false };
  function mtFree() { if (mt.g) scene.remove(mt.g); if (mt.mote) scene.remove(mt.mote); mt.g = null; mt.mote = null; mt.on = false; mt.w = []; mt.seen = false; mt.sd = 0; }
  function mtBuild() {
    const g = new THREE.Group(), glow = (o) => new THREE.MeshBasicMaterial(Object.assign({ color: 0x6fb8ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }, o));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 14, 8), glow({ opacity: 0.7, color: 0xa8d8ff })); body.rotation.x = Math.PI / 2; g.add(body);
    for (const sx of [-1, 1]) {
      const pv = new THREE.Group(); pv.position.set(sx * 1.2, 0, -1);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(8, 10, 24, 14, 30, 4); sh.bezierCurveTo(32, -2, 22, -6, 14, -3); sh.bezierCurveTo(22, -8, 24, -16, 14, -18); sh.bezierCurveTo(8, -16, 3, -8, 0, 0);
      const geo = new THREE.ShapeGeometry(sh, 10); geo.rotateX(-Math.PI / 2); if (sx < 0) geo.scale(-1, 1, 1);
      pv.add(new THREE.Mesh(geo, glow({ opacity: 0.3 }))); { const g2 = geo.clone(); g2.scale(0.72, 1, 0.72); const m2 = new THREE.Mesh(g2, glow({ opacity: 0.35, color: 0x9fd4ff })); m2.position.y = 0.05; pv.add(m2); const g3 = geo.clone(); g3.scale(0.42, 1, 0.42); const m3 = new THREE.Mesh(g3, glow({ opacity: 0.4, color: 0xd0ecff })); m3.position.y = 0.1; pv.add(m3); }
      for (const [x, z] of [[16, -4], [22, 1]]) { const e = Models.glowSprite(0xbfe4ff, 9); e.position.set(sx * x, 0.3, z); pv.add(e); }   // Augenflecken
      g.add(pv); mt.w.push({ pv, sx });
    }
    const hl = Models.glowSprite(0x7fc4ff, 70); g.add(hl);
    for (const sx of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 4), glow({ opacity: 0.6 })); a.position.set(sx * 1.6, 1, -10); a.rotation.set(-1.0, 0, sx * 0.35); g.add(a); }
    g.traverse((o) => { if (o.material) o.material.userData.o0 = o.material.opacity; });
    const N = 120, mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const c = dc.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
    mt.mote = new THREE.Points(mg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), color: 0x9fd2ff, size: 1.4, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); mt.mote.frustumCulled = false;
    mt.mL = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), t: 6 + Math.random() * 6 }));
    scene.add(mt.mote); mt.g = g; scene.add(g);
  }
  function mtStart() {
    if (mt.on || mode !== 'flying' || foot.on) return false; const f = forward(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize();
    const side = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(Math.random() < 0.5 ? -1 : 1);
    mtBuild(); mt.p.copy(P.pos).addScaledVector(f, 700).addScaledVector(side, 260); mt.p.y = Math.max(P.pos.y + 40, World.surfaceAt(mt.p.x, mt.p.z) + 200);
    mt.v.copy(f).multiplyScalar(Math.max(30, Math.min(70, P.speed * 0.8))); mt.on = true; mt.t = 0; mt.near = 0; save.mtCd = 2400 + Math.random() * 2400; persist();
    say('Off the wing, something pale and blue opens like a lamp: a moth the size of the aircraft, gliding without a sound.', '', 6); return true;
  }
  function mtTick(dt) {
    if (!started) return;
    if (!mt.on) {
      if (mode !== 'flying' || P.onGround || foot.on || dlg.open || cn.active || cw.on) return;
      save.mtCd = (save.mtCd === undefined ? 1200 : save.mtCd) - dt;
      if (save.mtCd <= 0 && dayCycle().k < 0.25 && P.pos.y - World.surfaceAt(P.pos.x, P.pos.z) > 200) mtStart();
      return;
    }
    mt.t += dt; const tt = mt.t;
    // gleitet mit dir mit, wenn du ruhig fliegst; sonst zieht er seiner Wege. Am Ende steigt er in den Schleier
    const d = P.pos.distanceTo(mt.p), calm = mode === 'flying' && !foot.on && Math.abs(P.roll) < 0.7;
    if (tt < 75) { const fw = forward(new THREE.Vector3()); fw.y = 0; fw.normalize(); const rt = new THREE.Vector3(-fw.z, 0, fw.x); mt.sd = mt.sd || (Math.random() < 0.5 ? -1 : 1);
      const want = calm && d < 1800 ? P.pos.clone().addScaledVector(fw, 150 + Math.sin(tt * 0.17) * 30).addScaledVector(rt, mt.sd * (48 + Math.sin(tt * 0.11) * 14)).add(new THREE.Vector3(0, 4 + Math.sin(tt * 0.23) * 6, 0)) : mt.p.clone().addScaledVector(mt.v, 4);
      const acc = want.sub(mt.p).multiplyScalar(0.25); mt.v.addScaledVector(acc, dt); mt.v.multiplyScalar(1 - Math.min(1, dt * 0.6)); const sp = mt.v.length(), mx = calm ? Math.max(45, P.speed * 1.15) : 50; if (sp > mx) mt.v.multiplyScalar(mx / sp); }
    else { mt.v.y += dt * 5; mt.v.multiplyScalar(1 - dt * 0.05); }
    mt.p.addScaledVector(mt.v, dt); mt.p.y = Math.max(mt.p.y, World.surfaceAt(mt.p.x, mt.p.z) + 80);
    mt.g.position.copy(mt.p); mt.g.rotation.set(0, Math.atan2(-mt.v.x, -mt.v.z), 0, 'YXZ');
    const fl = Math.sin(tt * 1.6) * 0.45 + 0.1; for (const w of mt.w) w.pv.rotation.z = w.sx * fl;
    const fade = (tt < 4 ? tt / 4 : tt > 90 ? Math.max(0, 1 - (tt - 90) / 10) : 1) * (0.85 + 0.15 * Math.sin(tt * 2.3));
    mt.g.traverse((o) => { if (o.material && o.material.userData.o0 !== undefined) o.material.opacity = o.material.userData.o0 * fade; });
    const A = mt.mote.geometry.attributes.position.array; mt.mL.forEach((q, i) => { q.t += dt; if (q.t > 6) { q.t = Math.random(); q.p.copy(mt.p).add(new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 20)); } q.p.y -= dt * 3; A[i * 3] = q.p.x; A[i * 3 + 1] = q.p.y; A[i * 3 + 2] = q.p.z; });
    mt.mote.geometry.attributes.position.needsUpdate = true; mt.mote.material.opacity = 0.8 * fade;
    if (d < 450 && calm) mt.near += dt;
    if (mt.near > 15 && !mt.seen) { mt.seen = true; save.mtN = (save.mtN || 0) + 1; persist(); say('For a while it flies beside you, close enough to see the light move in its wings like water. It is not looking for anything. It is just here, with you.', '', 7); }
    if (tt > 100 || d > 12000) mtFree();
  }

  /* ================= Site 12: was in der Halle liegen geblieben ist ================= */
  const BK_READ = {
    log: ['TERMINAL · REVERSE ENGINEERING LOG · AIRFRAME W-5', 'The screen is still on, green on black, a cursor blinking after the last line.<br><br><i>Day 212.</i> The swing-wing actuators are not hydraulic. We still cannot say what they are.<br><i>Day 230.</i> The lift nozzles fired on their own during a power test. Nobody was in the seat.<br><i>Day 301.</i> The Ministry wants a Nordmark copy flying by spring. We cannot even copy the paint.<br><i>Day 344.</i> Reports of the Veil over the northern border. Lock the hall. Keep her fuelled. Somebody may need her.'],
    capture: ['CLIPBOARD · RECOVERY REPORT', 'A typed sheet under a bulldog clip, edges gone soft with damp.<br><br>Airframe recovered intact after a forced landing, far outside the borders of the Republic, during a special operation. <b>Not of Gradland make.</b> Not of any make on record: an aircraft of the other side\'s technology, decades ahead of ours.<br>Two seats. Crew: <i>[blacked out]</i>.<br>Transferred under seal to Research Site 12.'],
    board: ['WHITEBOARD', 'A wing drawn three times over, arrows, sums wiped half away. In the corner, in a different hand:<br><br><i>WHY DOES SHE FLY BETTER WITH THE WINGS FORWARD?</i><br><br>Under it an arrow to a box: <i>ask E-site</i>. Somebody has tried to wipe out a word next to it, and has not managed: <b>ELECTROSPHERE</b>.'],
    orders: ['FILING CABINET · TRANSFER ORDERS', 'The top drawer is open. One folder sits on top, as if someone meant to take it and did not.<br><br>Cockpit voice module and both seat memory cores to be shipped to the <b>Electrosphere</b> for <i>pattern study</i>. Mountain road only, no flights. The receiving site is not to be named on open channels.<br><br><i>Ministry of Research, Republic of Nordmark.</i> The stamp is the old one, from before.'],
    diary: ['A GUARD\'S NOTEBOOK', 'Small, cheap, the pencil still tucked in the spine.<br><br>They say Gradland has something terrible. Nobody here believes it.<br>Snow in July. Dark at noon. On the radio they call it the Cold Veil now.<br>Half the staff did not come back from leave. The rest went to look for them.<br>I keep the lights on. Someone should.'],
    map: ['MAP TABLE', 'A big map of Nordmark under glass, pins in it, string between some of them. Most pins have names: depots, sites, the refinery.<br><br>One, far up in the mountains, has none. Only a circle drawn around it, pressed hard, and a single letter: <b>E</b>.<br>The coordinates beside it have been scratched out with a key.']
  };
  const bkReadPos = new THREE.Vector3();
  function bkNear() {
    const B = World.BUNKER; if (!B.ready || !B.g || foot.A) return; const R = B.g.userData.bunker && B.g.userData.bunker.reads; if (!R) return;
    if (Math.abs(foot.x - B.x) > 1500 || Math.abs(foot.z - B.z) > 1500) return;
    let best = 3.4; for (const r of R) { r.o.getWorldPosition(bkReadPos); const d = Math.hypot(bkReadPos.x - foot.x, bkReadPos.z - foot.z); if (d < best && Math.abs(bkReadPos.y - foot.y) < 11) { best = d; foot.near = { id: 'bkread', key: r.key, label: (save.bkRead && save.bkRead[r.key] ? 'read again' : 'read') }; } }
  }
  function bkRead(key) {
    const T = BK_READ[key]; if (!T) return; save.bkRead = save.bkRead || {}; const first = !save.bkRead[key]; save.bkRead[key] = 1; persist(); Snd.click();
    dlgShow(T[0], T[1], [{ t: 'Put it back.', f: () => { dlgClose(); if (first && (key === 'orders' || key === 'board' || key === 'map') && !save.esSaid) { save.esSaid = 1; persist(); say('Electrosphere. You say it once, quietly, to hear what it sounds like. Noted.', '', 4.5); } } }]);
  }

  /* ================= Absturz: was danach erzählt wird ================= */
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  function deathStory(reason) {
    const x = P.pos.x, z = P.pos.z;
    const sea = World.waterAt(x, z) && !World.deckAt(x, P.pos.y, z);
    const near = World.nearestAirport(x, z, 700);   // nur auf oder direkt neben dem Platz (Bahn 1000 m lang)
    const dist = (a) => a ? Math.hypot(a.x - x, a.z - z) : 1e9;
    const atDest = mission && dist(mission.dest) < 800;
    const atHome = !atDest && lastDock && dist(lastDock) < 800;
    let scene = sea ? 'water' : near && !near.sea ? 'runway' : 'wild', bg = '';
    // Ort genauer bestimmen
    if (reason === 'water') { const wk = World.waterKind(x, z); if (wk === 'lake') reason = 'lake'; else if (wk === 'river') reason = 'river'; }
    if (reason === 'terrain' && scene === 'wild') {
      const Q = World.Q, R = World.REFINERY, D = World.RIVER.dam, S = World.settleNear(x, z, 450), sq = World.segQuery(x, z);
      if (Math.hypot(x - Q.x, z - Q.z) < Q.r * 1.3) reason = 'quarry';
      else if (D && Math.hypot(x - D.x, z - D.z) < 350) reason = 'dam';
      else if (R.ready && Math.hypot(x - R.x, z - R.z) < 700) reason = 'refinery';
      else if (S) { reason = 'village'; deathStory.S = S; }
      else if (sq && sq.type === 'hwy' && sq.d < 40) reason = 'hwy';
      else if (P.pos.y > 520) reason = 'mountain';
    }
    if (reason === 'mimic') scene = 'mimic';
    if (reason === 'shipmimic') scene = 'shipmimic';
    if (reason === 'platform' || reason === 'water' || reason === 'lake' || reason === 'river' || reason === 'iceberg' || reason === 'wreck' || reason === 'bell') scene = 'water';
    if (reason === 'speer') scene = 'crater';
    if (reason === 'refinery') scene = 'runway';
    if (reason === 'dam' || reason === 'quarry' || reason === 'excavator' || reason === 'village' || reason === 'hwy' || reason === 'mountain') scene = 'wild';
    bg = { dam: 'dam', lake: 'lake', river: 'lake', iceberg: 'iceberg', wreck: 'wreck', bell: 'bell', refinery: 'refinery', quarry: 'quarry', excavator: 'excavator', village: 'village' }[reason] || '';
    const vn = deathStory.S ? deathStory.S.name : 'the village';
    const S = {
      mimic: { title: 'THE RUNWAY TOOK IT', sub: 'One light was missing. Nobody counted.', last: ['There was no wreckage. There was no airfield. By morning the snow lay smooth and unbroken.', 'The approach lights went out one by one, as if something were finishing a meal.', 'The aircraft is still listed as missing. The airfield was never on any chart.'] },
      shipmimic: { title: 'THE SHIP TOOK IT', sub: 'The containers were never cargo.', last: ['The ship was sighted again the following week. Further north. Riding lower in the water.', 'No wreckage was recovered. The vessel answered no calls, and its name matched no registry.'] },
      illusion: { title: 'THERE WAS NEVER AN AIRFIELD', sub: 'The snow had known from the start.', last: ['The approach lights went dark the moment the wheels touched. There had never been a runway.', 'Later, nobody could find the airfield on any chart. Only the wreck, in an empty valley.'] },
      platform: { title: 'STRUCK THE PLATFORM', sub: 'The steel skeleton had always been there.', last: ['The platform crew lowered a boat into the black water and searched until their lamps gave out.', 'The legs of the platform still carry a dark streak, just above the waterline. The crew will not paint over it.'] },
      storm: { title: 'TORN APART', sub: 'Beyond the edge of the map, the sky simply ends.', last: ['Pieces were found on three different shores. None of them fit together.', 'The storm did not take notice. It never does.'] },
      speer: { title: 'THE SKY ANSWERED', sub: 'You marked the ground. The ground was everything within three kilometres. That included you.', last: ['There was no wreck to cover. The snow fell on glass for a week before it would settle.', 'A refund was never requested.', 'The crater appears on the new charts. It is named after the aircraft. Nobody remembers who chose that.', 'Somewhere very high up, something logged the strike as a success.', 'The flight recorder was found forty kilometres away. The last thing on it is a pilot saying: oh.'] },
      ghost: { title: 'STILL INSIDE', sub: 'She came back into the world where the world already was.', last: ['The mountain was surveyed the following spring. Inside the rock, the shape of an aircraft. No way in. No way out.', 'They never found a wreck. Sometimes, on very cold nights, the hillside hums.'] },
      flak: { title: 'SHOT DOWN', sub: 'The old war still had ammunition.', last: ['The guns had been rusting since before anyone now alive was born. Tonight they remembered how.', 'The guns fell silent once it was over. As if that had been the only reason they were there.', 'Somewhere a field telephone rang in an empty trench. Nobody living picked it up.'] },
      water: { title: 'LOST AT SEA', sub: 'The sea closed over it within minutes.', last: ['A fishing boat went out at first light and circled the spot until noon. They found a glove. They brought it back anyway.', 'No one ever found the wreckage. Only an oil slick, and by morning even that was gone.', 'The tide brought a single seat cushion ashore in spring. Someone in Gull Harbour keeps it on a chair by the window.'] },
      lake: { title: 'THROUGH THE ICE', sub: 'The lake had frozen thin this year. Everything has been thin this year.', last: ['By morning the hole had closed over. Children from the nearest village laid pine branches in a ring on the ice.', 'The ice sang for a long while afterwards, the way lake ice does. People said it sounded almost like an engine.', 'Fishermen cut a hole there every winter now. They never catch anything in it. They keep the hole open all the same.'] },
      river: { title: 'THE RIVER TOOK IT', sub: 'Black water under white ice, moving towards the sea in no hurry at all.', last: ['The dam crew lowered the gates for a day so the searchers could walk the riverbed. They found the propeller.', 'Downstream, a ferryman fished a logbook out of the current. Every page was dry except the last one.'] },
      dam: { title: 'THE DAM HELD', sub: 'Forty metres of concrete, poured by people who meant it to outlast them. It did.', last: ['The night shift heard it through the wall. They went down with lamps and stayed until morning, though there was nothing left to do.', 'The dam workers painted a small mark on the crest where it happened. They paint it again every spring.', 'The reservoir did not even ripple. The turbines kept turning. Somewhere, a village kept its lights on.'] },
      quarry: { title: 'THE PIT', sub: 'Six hundred metres of terraces going down into the dark. It took a long time to reach the bottom.', last: ['The quarry has swallowed whole mountains. It did not notice one more aircraft.', 'The night crew found the wreck on bench nineteen and hung a lamp beside it. The lamp is still there.', 'From the rim the fire looked like a single match at the bottom of a well.'] },
      excavator: { title: 'THE GIANT DID NOT NOTICE', sub: 'The bucket wheel turned once more, and the aircraft was simply part of the slope.', last: ['The operator felt a shudder through the boom and stopped the wheel for the first time in eleven years.', 'They found the tail fin in bucket fourteen. They left it there. It seemed rude to move it.'] },
      refinery: { title: 'THE LAST LIGHT FLICKERED', sub: 'For a moment the flare stack went dark. Everyone on the coast held their breath.', last: ['It came back. It always has to come back. The refinery crew worked through the night and nobody said a word about the pilot. They brought coffee to the wreck anyway.', 'Every pump on the coast was checked twice that night. The fuel still flows. Someone made sure of that, even then.', 'The refinery foreman wrote the pilot\'s call sign on the flare stack in white paint. It is the highest name on the coast.'] },
      iceberg: { title: 'THE ICE WAS OLDER', sub: 'It had drifted a thousand years to be exactly there.', last: ['The iceberg rolled over in the spring and took the wreck down with it. The sea was very quiet about it.', 'Seen from far away, the berg now carries a dark mark like a closed eye.'] },
      wreck: { title: 'THE SEA KEEPS ITS SHIPS TOGETHER', sub: 'One rusted hull, and now a second one beside it.', last: ['The fishermen call the place the Graveyard now. They steer around it and lower their caps.', 'Gulls settled on both wrecks the next morning, as if nothing had changed. Nothing had, for them.'] },
      bell: { title: 'THE BELL RANG ONCE', sub: 'Old Ennis drowned long ago. Its tower still stands watch over nothing.', last: ['People on the coast swear they heard the bell that night, across forty kilometres of water.', 'The sea had already taken the village. It made room for one more.'] },
      village: { title: 'SO NEAR THE LIGHTS', sub: 'The aircraft came down at the edge of ' + vn + '.', last: ['The whole village came out with shovels and lanterns. They dug until dawn, and then they dug a little longer.', 'Someone in ' + vn + ' keeps a candle in the window now. For the pilot who almost made it.', 'The children of ' + vn + ' built a snowman beside the wreck, facing the sky, so that whoever comes next will know where to look.'] },
      hwy: { title: 'ON THE OLD ROAD', sub: 'The highway lies under four metres of snow. The cars down there had waited years for company.', last: ['Nobody has driven the old road since the light went out. Tonight something came to rest on it after all.', 'One tail light on the buried road still blinks red. Now there are two.'] },
      shrieker: { title: 'THE SHRIEKER', sub: 'The radio was still playing when the engine stopped.', last: ['The aircraft came down far from any road. Inside, there was blood on the seat, on the canopy and across the instruments. There was no body. Nobody ever found the wreck, so nobody ever knew.', 'The wreck still lies where it fell. The harness is buckled. There is blood on the glass and on the seat, but no one in it. No search party ever came close enough to see.', 'Nobody found the aircraft. Had anyone looked inside, they would have found the cockpit dark with blood, the radio dial turned all the way up, and no pilot. Not a bone.'] },
      site: { title: 'SO FAR FROM ANYWHERE', sub: 'Of all the places to come down, it came down at the one place somebody had built something.', last: ['Nobody came for a long time. When they did, they found the wreck already dusted with snow, as if it had always been part of the place.', 'The place is on the maps now with a small cross beside it. Pilots give it a wide berth and do not say why.'] },
      watchtower: { title: 'RETAINED', sub: 'THE LIGHT FOUND YOU. THE LIGHT KEPT YOU.', last: ['The searchlight held the wreck long after the fire went out. The rain kept falling only where the light was. Then the siren stopped in the middle of a note, as if somebody had put a hand over it.', 'Nobody found the aircraft. On clear nights the light still comes down through the clouds and stops on the same patch of ground, and holds it, and counts.', 'RECORD 0312. SUBJECT: ONE. STATUS: RETAINED. THE SEAT IS STILL WARM.', 'The last thing the radio picked up was a horn, very far away, and a voice saying the same word over and over. Nobody could agree on what the word was.'] },
      mountain: { title: 'THE MOUNTAIN STOOD STILL', sub: 'It was there before the sun went out, and it will be there long after.', last: ['A rescue team climbed for three days. They left a flag at the top and came down in silence.', 'The cloud closed around the summit as if pulling a blanket up over it.'] }
    };
    deathStory.S = null;
    let st = S[reason];
    if (!st) {
      if (scene === 'water') st = S.water;
      else if (scene === 'runway' && atDest) st = { title: 'SO CLOSE', sub: 'The aircraft crashed within sight of the tower.', last: ['From the tower they saw the fireball. Everyone ran. It was much too late, but they ran.', 'The ground crew stood around the wreck until the fire went out, so that nobody would be alone out there.', 'The cargo was still warm when they found it. They delivered it on foot, the way the pilot would have wanted.', 'A line was drawn through the flight in the logbook. Beside it, somebody wrote: thank you for trying.'] };
      else if (scene === 'runway' && atHome) st = { title: 'IT DID NOT GET FAR', sub: 'The aircraft crashed not far from the hangars it had left.', last: ['The ground crew had waved it off ten minutes earlier. They walked out together to bring it home.', 'The mechanic who fuelled it sat by the wreck all night and would not say why.', 'In the morning a plough cleared the runway around it, very carefully.'] };
      else if (scene === 'runway') st = { title: 'WITHIN SIGHT', sub: 'The aircraft crashed not far from the lights of ' + near.name + '.', last: ['Somebody in the tower kept the runway lights on until morning. Just in case.', 'The crew of ' + near.name + ' carried the logbook back inside and put it on the shelf with the others. It is a long shelf now.', 'A plough cleared the runway around the wreck the next day, very carefully.'] };
      else st = { title: 'THE SNOW CAME FIRST', sub: 'They searched for nine days. The snow was faster.', last: ['A beacon fire was kept burning on the ridge for a month, in case.', 'The radio operator called the call sign every evening for a year. Out of habit, she said. It was not habit.', 'By spring there was nothing left to see.', 'Somewhere out there, a light is still burning.'] };
    }
    if (reason === 'storm' && !sea) scene = 'wild';
    if (reason === 'shrieker') scene = 'seat';
    if (reason === 'flak' && scene === 'runway') scene = 'wild';
    return { title: st.title, sub: st.sub, last: pickOne(st.last), scene, bg };
  }

  /* ================= Der Engel holt dich ein: kein Absturz – eine Begegnung ================= */
  const ANGEL = [
    { sub: 'For a moment the fog was gone. There was only sky, and someone who had been waiting a very long time.', last: '"You found me again," said the pilot, and did not know why he had said again. The Angel smiled. "You found me first. A long time ago." Then the fog came back.' },
    { sub: 'Up close, she was not terrible at all. Only very bright, and very patient.', last: '"Not yet," said the pilot. "But one day I will come back to you." He took her hand and stayed with her a little while. Then he said goodbye, and thanked her for coming.' },
    { sub: 'There was no impact. There was only warmth, and a voice the pilot had always known.', last: '"There is so much sky up here," said the Angel. "Enough for both of us." — "Keep it nice and free for me," said the pilot. "But I can\'t be at your side just yet."' },
    { sub: 'For a few breaths, the pilot was not afraid of the dark sky anymore.', last: '"The sun is going out," said the pilot. "I know," said the Angel. "We are the last bastion." She held him a little longer than she meant to.' },
  ];
  function embrace() {
    if (mode === 'dead') return;
    mode = 'dead'; unlockPtr(); speerClear();
    Snd.trumpets(true);
    const f = $('flash'); f.style.transition = 'opacity 1.6s'; f.style.background = '#fff4dc'; f.style.opacity = 1;
    const st = pickOne(ANGEL);
    save.coins += 50; persist(); updateCoins();                                   // eine Begegnung mit dem Engel bringt 50 Münzen
    setTimeout(() => {
      if (mode !== 'dead') return;
      model.group.visible = false; cr.active = false; cr.mesh.visible = false;
      const D = $('dead');
      D.classList.add('ending', 'angel');
      D.innerHTML = '<div class="endText"><h1 class="e1">THE ANGEL</h1><p class="sub e2">' + st.sub + '</p><p class="e3">' + st.last + '</p><button class="big e4" id="btnRespawn">NOT YET</button></div>';
      Ending.start(D, { plane: P.key, scene: 'angel' });
      D.classList.remove('hidden');
      f.style.transition = 'opacity 4s'; f.style.opacity = 0; setTimeout(() => { f.style.transition = ''; f.style.background = ''; }, 4200);
      Snd.angelPad(true);
      setTimeout(() => { const b = $('btnRespawn'); if (b) b.classList.add('ready'); }, 31500);
      $('btnRespawn').onclick = () => { Ending.stop(); Snd.angelPad(false); D.classList.remove('angel'); respawn('You woke in the hangar. The aircraft was cold, as if it had stood there all night. The contract had gone to someone else. Your hands smelled faintly of snow and something warmer. (+50 coins)'); };
    }, 1700);
  }
  function respawn(note) {
    const D = $('dead');
    D.classList.add('hidden'); D.classList.remove('ending'); model.group.visible = true;
    stormT = 0; clearMission(); cr.active = false; cr.mesh.visible = false; cr.cool = 150; cnEnd('reset'); if (eat) { eat.g && eat.g.userData.setOpen && eat.g.userData.setOpen(0); eat = null; } clearEvents();
    P.hp = P.maxHp; save.hp[P.key] = P.hp; clearFlak(); grace = 3; ultReset(); refill();
    let ap = lastDock || World.airportInCell(0, 0); if (ap.heliOnly && !spec().heli) ap = World.airportInCell(0, 0); placeAtAirport(ap);
    $('fade').style.transition = 'opacity .6s'; $('fade').style.opacity = 0; mode = 'docked'; dock(ap);
    menuNote = note; renderMenu();
  }

  /* ================= Absturz ================= */
  let lastCrashWhy = '';
  function crash(reason) {
    if (mode === 'dead') return;
    lastCrashWhy = reason;
    mode = 'dead'; unlockPtr();
    explode(P.pos.clone(), 70, true, undefined, true);   // Ton kommt allein von crashBig, sonst stapeln sich zwei Knalle
    model.group.visible = false;
    Snd.crashBig();
    if (reason === 'speer') { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 1; setTimeout(() => { f.style.transition = 'opacity 2.4s'; f.style.opacity = 0; setTimeout(() => { f.style.transition = ''; }, 2500); }, 900); }
    else { $('flash').style.opacity = 0.9; setTimeout(() => { $('flash').style.opacity = 0; }, 70); }
    $('fade').style.transition = 'opacity .12s'; $('fade').style.opacity = 1;
    if (reason === 'terrain' && T - lastGhost < 45) reason = 'illusion';
    const end = deathStory(reason);
    setTimeout(() => {
      if (mode !== 'dead') return;
      const D = $('dead');
      D.classList.add('ending');
      D.innerHTML = '<div class="endText"><h1 class="e1">' + end.title + '</h1><p class="sub e2">' + end.sub + '</p><p class="e3">' + end.last + '</p><button class="big e4" id="btnRespawn">RETURN TO THE AIRFIELD</button></div>';
      Ending.start(D, { plane: P.key, scene: end.scene, bg: end.bg, creature: reason === 'creature', platform: reason === 'platform', tower: reason === 'watchtower' });
      D.classList.remove('hidden');
      $('fade').style.transition = 'opacity 5s'; $('fade').style.opacity = 0;
      Snd.deathWind(true);
      setTimeout(() => { const b = $('btnRespawn'); if (b) b.classList.add('ready'); }, 9500);
      $('btnRespawn').onclick = () => { Ending.stop(); Snd.deathWind(false); respawn('Contract failed. A replacement aircraft was waiting in the hangar. Nobody mentioned the last one.'); };
    }, 2600);
  }

  function padInfo() {
    let dk = World.deckAt(P.pos.x, P.pos.y, P.pos.z);
    if (dk && dk.heliOnly && !spec().heli) dk = null;
    if (dk) return { h: dk.h, ap: dk, pad: true };
    const st = World.siteStrip(P.pos.x, P.pos.z); if (st) return { h: st.h, ap: null, pad: true };
    const bk = World.bunkerPad(P.pos.x, P.pos.z); if (bk && P.pos.y < bk.h + 60) return { h: bk.h, ap: null, pad: true };
    const n = World.nearestAirport(P.pos.x, P.pos.z, 900);
    if (World.onRw2(P.pos.x, P.pos.z)) { const H = World.AIRPORTS.find((q) => q.own); return { h: World.surfaceAt(P.pos.x, P.pos.z), ap: H, pad: true }; }   // Querwindbahn
    return { h: World.surfaceAt(P.pos.x, P.pos.z), ap: n && n.ap, pad: !!(n && !n.ap.sea && n.d < (n.ap.fi || World.FLAT_IN) - 20) };
  }
  function groundCrash() { crash(World.waterAt(P.pos.x, P.pos.z) && !World.deckAt(P.pos.x, P.pos.y, P.pos.z) ? 'water' : 'terrain'); }
  /* ================= Hubschrauber ================= */
  const _hv = new THREE.Vector3();
  function aimDir(out) {
    camera.getWorldDirection(out);
    const l = out.clone().applyQuaternion(P.quat.clone().invert());
    let yaw = Math.atan2(-l.x, -l.z), pit = Math.asin(Math.max(-1, Math.min(1, l.y)));
    yaw = Math.max(-1.9, Math.min(1.9, yaw)); pit = Math.max(-0.9, Math.min(0.3, pit));
    if (model && model.turret) model.turret.rotation.set(pit, yaw, 0, 'YXZ');
    return out.set(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)).applyQuaternion(P.quat);
  }
  const auto = { alt: -1, yaw: 0, manual: false, turning: false };
  function updateHeli(dt) {
    const sp = spec(), keys = walk.on || foot.on ? NOKEYS : KEYS;
    if (sp.airship) { updateAirship(dt); return; }
    const upIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const strafe = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const yawIn = (keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0);
    if (keys.ShiftLeft || keys.ShiftRight) P.throttle = Math.min(1, P.throttle + 0.5 * dt);
    if (keys.ControlLeft || keys.ControlRight) P.throttle = Math.max(0, P.throttle - 0.6 * dt);
    if (dockLock && (!P.onGround || P.throttle > 0.2)) dockLock = false;
    const was = P.onGround;
    P.yaw += yawIn * 1.2 * dt;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const k = 1 - Math.exp(-1.1 * dt), lift = was ? 0 : 1;
    const th = P.throttle;
    const USP = ultSpd(), tvx = (fx * th - rx * strafe * 0.55) * sp.maxFwd * USP * lift, tvz = (fz * th - rz * strafe * 0.55) * sp.maxFwd * USP * lift;
    const kk = USP > 1.01 ? 1 - Math.exp(-2.6 * dt) : k; P.vel.x += (tvx - P.vel.x) * kk; P.vel.z += (tvz - P.vel.z) * kk;
    let vyT = upIn * sp.climb * (USP > 1.01 ? 1.5 : 1);
    if (was && vyT < 0) vyT = 0;
    // Autopilot beim Herumlaufen: in den Schwebeflug gehen, Höhe halten, vor Gelände steigen
    if (walk.on && !was) { P.throttle = Math.max(0, P.throttle - 0.25 * dt); let g = World.surfaceAt(P.pos.x, P.pos.z); for (let t = 1; t <= 6; t += 1.25) g = Math.max(g, World.surfaceAt(P.pos.x + P.vel.x * t, P.pos.z + P.vel.z * t)); if (P.pos.y - g < 110) vyT = sp.climb; }
    { const gc = P.pos.y - model.gearY - padInfo().h; if (vyT < 0 && gc < 35) vyT = Math.max(vyT, -(1.5 + gc * 0.22)); }
    P.vel.y += (vyT - P.vel.y) * (1 - Math.exp(-2 * dt));
    if (stormK > 0 && !was) { P.vel.x += (Math.random() - 0.5) * stormK * 90 * dt; P.vel.z += (Math.random() - 0.5) * stormK * 90 * dt; P.vel.y += (Math.random() - 0.5) * stormK * 60 * dt; }
    P.pitch += ((was ? 0 : -th * 0.32) - P.pitch) * Math.min(1, 3 * dt);
    P.roll += ((was ? 0 : strafe * 0.3) - P.roll) * Math.min(1, 3 * dt);
    P.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, P.roll, 'YXZ'));
    P.pos.addScaledVector(P.vel, dt);
    P.speed = Math.hypot(P.vel.x, P.vel.z);
    const pi = padInfo(), h = pi.h, clear = P.pos.y - model.gearY - h;
    const nearAp = pi.ap ? { ap: pi.ap, d: 0 } : null, inPad = pi.pad;
    if (clear <= 0.05 && P.vel.y <= 0.3 && !(U.noclip > 0)) {
      const vyDown = -P.vel.y;
      if (vyDown > 17 || (!was && P.speed > 55) || (!pi.pad && World.waterAt(P.pos.x, P.pos.z))) groundCrash();
      else if (!was && vyDown > 8) { damagePlayer((vyDown - 7) * 4, 'terrain'); }
      else {
        P.pos.y = h + model.gearY; P.vel.y = 0; P.vel.x *= 1 - Math.min(1, 3 * dt); P.vel.z *= 1 - Math.min(1, 3 * dt);
        if (!was) Snd.land();
        P.onGround = true;
      }
    } else { P.onGround = false; P.airTime += dt; }
    if (P.onGround && inPad && !dockLock && !walk.on && P.speed < 2.2 && P.throttle < 0.05 && nearAp && nearAp.ap) tryDock(nearAp.ap);
    gpws = false;
    if (!P.onGround && !eat) checkMimic();
    if (P.flareCd > 0) P.flareCd -= dt;
  }

  /* Luftschiff: Auftrieb statt Rotor; träge Gierbewegung, W schaltet Autopilot (Kurs + Höhe halten) */
  function updateAirship(dt) {
    const sp = spec(), keys = walk.on || foot.on ? NOKEYS : KEYS;
    if (walk.on) autoShip();
    const upIn = Math.max(-1, Math.min(1, (keys.KeyW || keys.ArrowUp || (keys.Space && !acCam() && !speerCam() && !cm.locked) ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)));
    const turnIn = (keys.KeyA || keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.KeyD || keys.ArrowRight || keys.KeyE ? 1 : 0);
    if (keys.ShiftLeft || keys.ShiftRight) P.throttle = Math.min(1, P.throttle + 0.3 * dt);
    if (keys.ControlLeft || keys.ControlRight) P.throttle = Math.max(0, P.throttle - 0.4 * dt);
    if (dockLock && (!P.onGround || P.throttle > 0.2)) dockLock = false;
    const was = P.onGround;
    if (auto.alt < 0 || (was && !upIn)) { auto.alt = P.pos.y; auto.yaw = P.yaw; }
    if (turnIn) { P.yawRate = (P.yawRate || 0) + (turnIn * 0.42 - (P.yawRate || 0)) * Math.min(1, 2.0 * dt); auto.yaw = P.yaw; auto.turning = true; }
    else if (auto.turning) { auto.turning = false; auto.yaw = P.yaw + (P.yawRate || 0) * 0.6; if (!was) say('Autopilot: holding heading ' + hdgOf(P.yaw) + '.', 'AUTOPILOT', 2.2); }
    else { let d = auto.yaw - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yawRate = (P.yawRate || 0) + (d * 0.8 - (P.yawRate || 0)) * Math.min(1, 2.0 * dt); }
    if (was) P.yawRate = 0;
    P.yaw += P.yawRate * dt;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    const k = 1 - Math.exp(-0.6 * dt), lift = was ? 0 : 1;
    const ub = ultSpd(), th2 = U.boostK > 0.05 ? Math.max(P.throttle, U.boostK) : P.throttle, k2 = ub > 1.01 ? 1 - Math.exp(-1.6 * dt) : k;
    P.vel.x += (fx * th2 * sp.maxFwd * ub * lift - P.vel.x) * k2; P.vel.z += (fz * th2 * sp.maxFwd * ub * lift - P.vel.z) * k2;
    let vyT = upIn * sp.climb;
    if (upIn) { auto.alt = P.pos.y; auto.manual = true; }
    else {
      if (auto.manual) { auto.manual = false; auto.alt = P.pos.y + P.vel.y * 0.8; if (!was) say('Autopilot: holding ' + Math.round(auto.alt) + ' m.', 'AUTOPILOT', 2.2); }
      vyT = Math.max(-sp.climb, Math.min(sp.climb, (auto.alt - P.pos.y) * 0.6));
    }
    if (was && vyT < 0) vyT = 0;
    { const gc = P.pos.y - model.gearY - padInfo().h; if (vyT < 0 && gc < 40) vyT = Math.max(vyT, -(2.5 + gc * 0.3)); }
    P.vel.y += (vyT - P.vel.y) * (1 - Math.exp(-1.6 * dt));
    if (stormK > 0 && !was) { P.vel.x += (Math.random() - 0.5) * stormK * 40 * dt; P.vel.z += (Math.random() - 0.5) * stormK * 40 * dt; P.vel.y += (Math.random() - 0.5) * stormK * 25 * dt; }
    P.pitch += ((was ? 0 : -P.vel.y * 0.006) - P.pitch) * Math.min(1, 0.8 * dt);
    P.roll += ((was ? 0 : P.yawRate * P.speed * 0.012) - P.roll) * Math.min(1, 0.8 * dt);
    P.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, P.roll, 'YXZ'));
    P.pos.addScaledVector(P.vel, dt);
    P.speed = Math.hypot(P.vel.x, P.vel.z);
    const pi = padInfo(), h = pi.h, clear = P.pos.y - model.gearY - h;
    if (clear <= 0.05 && P.vel.y <= 0.3 && !(U.noclip > 0)) {
      const vyDown = -P.vel.y;
      if (vyDown > 12 || (!was && P.speed > 30) || (!pi.pad && World.waterAt(P.pos.x, P.pos.z))) groundCrash();
      else {
        if (!was && vyDown > 6) damagePlayer((vyDown - 5) * 10, 'terrain');
        P.pos.y = h + model.gearY; P.vel.y = 0; P.vel.x *= 1 - Math.min(1, 2 * dt); P.vel.z *= 1 - Math.min(1, 2 * dt);
        if (!was) Snd.land();
        P.onGround = true;
      }
    } else { P.onGround = false; P.airTime += dt; }
    if (P.onGround && pi.pad && !dockLock && !walk.on && P.speed < 2.2 && P.throttle < 0.05 && pi.ap) tryDock(pi.ap);
    gpws = false;
    if (!P.onGround && !eat) checkMimic();
    if (P.flareCd > 0) P.flareCd -= dt;
  }

  let clockTxt = '';
  function updateClock(dc) {
    const left = dc.t < NIGHT_LEN ? NIGHT_LEN - dc.t : CYCLE - dc.t, m = Math.ceil(left / 60);
    const txt = (dc.t < NIGHT_LEN ? 'NIGHT · DAWN IN ' + m + ' MIN' : 'WHITEOUT · DUSK IN ' + m + ' MIN') + (wx.k !== 'clear' ? ' · ' + WX[wx.k].n : '');
    if (txt !== clockTxt) { clockTxt = txt; $('clock').textContent = txt; }
  }
  function hdgOf(y) { return String(Math.round(((-y * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0'); }

  /* ================= Flug ================= */
  let gpws = false, gpwsTimer = 0;
  function updateFlight(dt) {
    if (eat) { updateEat(dt); return; }
    wyvTick(dt); partsTick(dt);
    if (spec().heli) { updateHeli(dt); return; }
    const sp = spec(), keys = walk.on || foot.on ? NOKEYS : KEYS;
    let rollIn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    let pitchIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    if (invertY) pitchIn = -pitchIn;
    const yawIn = (keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0);
    if (keys.ShiftLeft || keys.ShiftRight) P.throttle = Math.min(1, P.throttle + 0.5 * dt);
    brakeT = Math.max(0, brakeT - dt);
    const braking = keys.ControlLeft || keys.ControlRight || brakeT > 0;
    if (keys.ControlLeft || keys.ControlRight) P.throttle = Math.max(0, P.throttle - 0.9 * dt);
    if (dockLock && P.throttle > 0.12) dockLock = false;
    if (walk.on && !P.onGround) { const a = autoFw(sp); rollIn = a.r; pitchIn = a.p; }

    if (stormK > 0 && !P.onGround) {
      P.roll += (Math.random() - 0.5) * stormK * 40 * dt; P.pitch += (Math.random() - 0.5) * stormK * 18 * dt; P.yaw += (Math.random() - 0.4) * stormK * 6 * dt;
    }
    const USP = ultSpd(), UAG = ultAgi();
    if (spec().gsAuto && gsCam() && !P.onGround && !rollIn && !pitchIn) { rollIn = Math.max(-1, Math.min(1, (0.42 - P.roll) * 3)); pitchIn = Math.max(-1, Math.min(1, -P.vel.y * 0.04 - P.pitch * 2)); if (!U.orbitSaid) { U.orbitSaid = true; say('Guns manned. She circles on her own.', 'TERROR', 3); } }
    const target = (U.boostK > 0.05 ? Math.max(P.throttle, U.boostK) : P.throttle) * sp.maxSpeed * USP;
    const wasGround = P.onGround;
    if (target > P.speed) P.speed = Math.min(target, P.speed + sp.accel * (USP > 1.01 ? 2 + USP : 1) * dt);
    else P.speed = Math.max(target, P.speed - sp.accel * 1.3 * dt - (wasGround ? 7 * dt : 0) - (braking && wasGround ? 22 * dt : 0));
    if (!wasGround) P.speed -= Math.sin(P.pitch) * sp.grav * dt;
    P.speed = Math.max(0, Math.min(sp.maxSpeed * 1.4 * USP, P.speed));
    const f = Math.min(1.15, P.speed / sp.stall);

    if (wasGround) {
      // Bodensteuerung
      P.roll += (0 - P.roll) * Math.min(1, 6 * dt);
      P.yaw += (rollIn * 0.55 + yawIn * 0.55) * Math.min(1, P.speed / 12) * dt;
      if (P.speed < sp.takeoff) P.pitch += (0 - P.pitch) * Math.min(1, 5 * dt);
      else P.pitch = Math.max(-0.02, Math.min(0.5, P.pitch + pitchIn * sp.pitchRate * 0.7 * dt));
    } else {
      P.roll += rollIn * sp.rollRate * UAG * dt * Math.min(1, f + 0.3);
      if (!rollIn) P.roll -= P.roll * Math.min(1, 1.2 * dt);
      P.roll = Math.max(-1.3, Math.min(1.3, P.roll));
      P.pitch += pitchIn * sp.pitchRate * UAG * (P.wyAg || 1) * dt * Math.min(1, f + 0.2);
      if (P.speed < sp.stall) P.pitch -= (1 - P.speed / sp.stall) * 0.9 * dt;
      P.pitch = Math.max(-1.25, Math.min(1.15, P.pitch));
      P.yaw += (Math.sin(P.roll) * sp.turn + yawIn * sp.yawRate) * UAG * (P.wyAg || 1) * dt * Math.min(1, f + 0.2);
      P.airTime += dt;
    }
    P.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, P.roll, 'YXZ'));
    const fw = forward(new THREE.Vector3());
    P.vel.copy(fw).multiplyScalar(P.speed);
    if (!wasGround && P.speed < sp.stall) P.vel.y -= (1 - P.speed / sp.stall) * 45;
    P.pos.addScaledVector(P.vel, dt);

    // Boden
    const pi = padInfo(), h = pi.h;
    const clear = P.pos.y - model.gearY - h;
    const nearAp = pi.ap ? { ap: pi.ap, d: 0 } : null;
    const inPad = pi.pad;
    if (clear <= 0.05 && !(U.noclip > 0)) {
      const vyDown = -P.vel.y;
      const okAttitude = P.pitch > -0.22 && Math.abs(P.roll) < 0.6;
      if (inPad && vyDown < 30 && okAttitude) {
        if (!wasGround && vyDown > 10) damagePlayer((vyDown - 9) * 3.2, 'terrain');
        P.pos.y = h + model.gearY;
        if (!wasGround) { Snd.land(); P.roll *= 0.3; }
        P.onGround = true;
        if (P.pitch < 0) P.pitch = 0;
      } else groundCrash();
    } else P.onGround = false;

    // Andocken
    if (P.onGround && inPad && !dockLock && !walk.on && P.speed < 2.2 && P.throttle < 0.05 && nearAp && nearAp.ap) tryDock(nearAp.ap);

    if (!P.onGround && !eat) checkMimic();
    // Bodenwarnung
    gpwsTimer -= dt;
    if (gpwsTimer <= 0) {
      gpwsTimer = 0.15; gpws = false;
      const nearG = World.nearestAirport(P.pos.x, P.pos.z, 1800);
      if (!P.onGround && !(nearG && P.pos.y - nearG.ap.h < 320)) {
        for (let t = 1.5; t <= 5; t += 1.75) {
          const x = P.pos.x + fw.x * P.speed * t, z = P.pos.z + fw.z * P.speed * t, y = P.pos.y + fw.y * P.speed * t;
          if (y - World.surfaceAt(x, z) < 25) { gpws = true; break; }
        }
      }
    }
    // Propeller
    const spin = (0.25 + P.throttle) * model.propSpeed * (mode === 'dead' ? 0 : 1) * engK;
    for (const p of model.props) p.rotation.z += spin * dt;
    if (model.afterburner) model.afterburner.visible = P.throttle > 0.85 && !P.onGround;
    if (P.flareCd > 0) P.flareCd -= dt;
  }

  /* ================= Ego-Perspektive, Aussteigen und Begehen ================= */
  let fp = false;
  let lightsOn = false;   // Bordlicht (L), standardmäßig aus
  const walk = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, sit: null, back: null, ladder: null, lt: 0, cd: 0, bob: 0, gy: 0, gp: 0, zone: null, near: null, eyeH: 1.62 };
  const NOKEYS = {};
  const _ib = new THREE.Box3(), _im = new THREE.Matrix4(), _iv = new THREE.Vector3(), _ie = new THREE.Vector3(), _iq = new THREE.Quaternion(), _ieu = new THREE.Euler();
  // Innenraum bzw. Instrumentenbrett einmal pro Modell anlegen; Außenteile, die innen stören, werden einsortiert
  function ensureInner() {
    if (!model) return null;
    if (model.inner) return model.inner;
    const inn = { data: null, groups: {}, dash: null, near: [], hidden: [], clip: [], glass: [], swapped: [], edges: [], state: '', plane: new THREE.Plane(), lplane: new THREE.Plane(new THREE.Vector3(0, -1, 0), model.eye[1] - 0.3) };
    model.group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(model.group.matrixWorld).invert(), list = [];
    model.group.traverse((o) => { if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && o.geometry) list.push(o); });
    const boxOf = (o) => { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return _ib.copy(o.geometry.boundingBox).applyMatrix4(_im.multiplyMatrices(inv, o.matrixWorld)); };
    if (hasInner(P.key)) {
      const d = Interiors.build(P.key), allWing = P.key === 'b2' || d.hideWide;
      inn.data = d;
      const ext = [];
      for (const o of list) {
        const b = boxOf(o), s = b.getSize(_ie);
        ext.push([o, b.clone(), Math.max(s.x, s.y, s.z)]);
        if (!allWing && s.x > 6 && s.x > s.z * 1.2) continue;   // Flügel und Leitwerk bleiben sichtbar
        const g = d.hide(b.getCenter(_iv), o); if (g) (inn.groups[g] || (inn.groups[g] = [])).push(o);
      }
      // bemannte Geschütze: Außenteile direkt vor dem Schützen (Kuppeln, Läufe, Figuren) verschwinden
      for (const sp of d.spots) if (sp.type === 'gun' && sp.mesh) { const e = new THREE.Vector3().fromArray(sp.eye); sp.ext = ext.filter((q) => q[2] < 30 && q[1].distanceToPoint(e) < 2.6).map((q) => q[0]);
        d.group.traverse((o) => { if (o.isMesh && o !== sp.mesh && !o.material.transparent && o.geometry && (o.geometry.computeBoundingBox(), o.geometry.boundingBox.distanceToPoint(e) < 0.7)) { let p = o.parent, gun = false; while (p) { if (p === sp.mesh) gun = true; p = p.parent; } if (!gun) sp.ext.push(o); } }); }
      model.group.add(d.group);
    } else {
      const e = new THREE.Vector3().fromArray(model.eye);
      const ray = new THREE.Raycaster(e.clone().applyMatrix4(model.group.matrixWorld), new THREE.Vector3(0, 1, 0).transformDirection(model.group.matrixWorld), 0, 2.5);
      for (const o of list) {
        const b = boxOf(o), s = b.getSize(_ie), dd = b.distanceToPoint(e), mx = Math.max(s.x, s.y, s.z), mn = Math.min(s.x, s.y, s.z);
        if (!o.isMesh) continue;
        if (o.material.transparent) { if (dd < 2.5) inn.glass.push(o); continue; }
        if ((dd < 0.45 && mx < 0.8) || (dd < 0.2 && mn < 0.2)) { inn.near.push(o); continue; }   // Pilot, Streben direkt vor dem Auge
        // geschlossener Rumpf über dem Kopf: oberhalb der Brüstung aufschneiden, damit man hinaussieht
        if (dd === 0 && mx > 3 && o.material.side === THREE.DoubleSide && ray.intersectObject(o, false).length) inn.clip.push(o);
      }
      inn.dash = Interiors.dash(model, P.key === 'stealth' && ultLookOn('stealth') && modOn('stealth', 'raptor') ? 'jet' : P.key); model.group.add(inn.dash);   // Raptor: Jäger-Blasenhaube statt F-117-Rahmen
    }
    if (!lightsOn) Interiors.setLights(false);
    return (model.inner = inn);
  }
  // st: '' außen, 'in' Innenraum, 'dash' Brett; show: Gruppen, die trotzdem sichtbar bleiben
  const GLASS_IN = new THREE.MeshPhongMaterial({ color: 0xa9c4d4, emissive: 0x1a2630, specular: 0xffffff, shininess: 70, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
  const FRAME_IN = new THREE.LineBasicMaterial({ color: 0x15181b });
  function innerShow(st, show, extra) {
    const inn = model && model.inner; if (!inn) return;
    const key = st + (show ? show.join(',') : '') + (extra ? '#' + extra.length + (extra[0] ? extra[0].id : '') : '');
    if (inn.state === key) return;
    for (const o of inn.hidden) o.visible = o.userData.iv;
    inn.hidden.length = 0;
    for (const q of inn.swapped) q[0].material = q[1];
    inn.swapped.length = 0;
    for (const l of inn.edges) l.visible = false;
    if (gear.parts.length) poseGear();
    const hideO = (o) => { o.userData.iv = o.visible; o.visible = false; inn.hidden.push(o); };
    if (inn.data) inn.data.group.visible = st === 'in';
    if (inn.dash) inn.dash.visible = st === 'dash';
    if (st === 'in') for (const g in inn.groups) { if (!show || !show.includes(g)) for (const o of inn.groups[g]) hideO(o); }
    if (st === 'dash') {
      for (const o of inn.near) hideO(o);
      for (const o of inn.glass) hideO(o);   // die eigene Kanzel ersetzt das Außenglas
      for (const o of inn.clip) {
        if (!o.userData.clipMat) { o.userData.clipMat = o.material.clone(); o.userData.clipMat.clippingPlanes = [inn.plane]; }
        inn.swapped.push([o, o.material]); o.material = o.userData.clipMat;
      }
    }
    if (extra) for (const o of extra) {   // Außenteile vor dem Schützen: halbdurchsichtig statt im Weg
      const m = o.material; if (!m || m === GLASS_IN || Array.isArray(m)) continue;
      if (!m.userData.ghost) { const gm = m.clone(); gm.transparent = true; gm.opacity = Math.min(m.opacity, 0.22); gm.depthWrite = false; m.userData.ghost = gm; }
      inn.swapped.push([o, m]); o.material = m.userData.ghost;
    }
    inn.state = key;
  }
  const canDismount = () => mode === 'flying' && !eat && hasInner(P.key) && (!P.onGround || P.speed < 3);
  function enterWalk() {
    const inn = ensureInner(); if (!inn || !inn.data) return;
    const s = inn.data.start;
    if (P.onGround && P.speed < 0.6) P.throttle = 0;   // am Boden: Motor aus, bevor man aufsteht
    cockpit = false; laser.act = false;
    Object.assign(walk, { on: true, x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: -0.05, sit: null, back: null, ladder: null, cd: 0, bob: 0, gy: 0, gp: 0 });
    walk.zone = zoneAt(s.x, s.z, s.y);
    if (P.onGround) { P.throttle = 0; say('Engines idle. You leave the controls.', 'SYSTEM', 2.5); }
    else { auto.alt = P.pos.y; auto.yaw = P.yaw; auto.manual = false; auto.turning = false; say('Autopilot engaged: holding ' + Math.round(P.pos.y) + ' m.', 'AUTOPILOT', 3); }
  }
  function exitWalk(quiet) {
    if (walk.sit && walk.sit.mesh) walk.sit.mesh.visible = false;
    walk.on = false; walk.sit = null; walk.ladder = null;
    if (quiet) return;
    fp = true; look.y = 0; look.p = 0;
    if (P.onGround) dockLock = true;
    if (P.onGround && P.pos && homeAp()) { const A = apCtx(homeAp()), hg = A && inHangar(A, P.pos.x, P.pos.z, 0); if (hg && hg.S.display && !(hg.S.zep && spec().airship && false)) { fade.style.opacity = 1; setTimeout(() => { toRunway(false); fade.style.opacity = 0; say('Out of the collection and onto the runway. The ' + spec().name + ' is ready.', 'HOME', 4); }, 600); return; } }
    say(P.onGround ? 'You take the controls.' : 'You take the controls. Autopilot off.', 'SYSTEM', 2);
  }
  // Bodenhöhe der Zone an (x, z); Leitern zählen hier nicht
  const zoneY = (zn, z) => zn.y0 + (zn.y1 - zn.y0) * Math.max(0, Math.min(1, (z - zn.z0) / ((zn.z1 - zn.z0) || 1)));
  const isLadder = (zn) => Math.abs(zn.y1 - zn.y0) > 3 * Math.abs(zn.z1 - zn.z0);
  function zoneAt(x, z, y) {
    const zs = model.inner.data.zones; let best = null, by = -1e9;
    for (const zn of zs) {
      if (x < zn.x0 || x > zn.x1 || z < zn.z0 || z > zn.z1 || isLadder(zn)) continue;
      const fy = zoneY(zn, z); if (fy < y - 0.65 || fy > y + 0.55) continue;
      if (fy > by) { by = fy; best = zn; }
    }
    return best;
  }
  function ladderAt(x, z, y, m) {
    for (const zn of model.inner.data.zones) {
      if (!isLadder(zn) || x < zn.x0 - m || x > zn.x1 + m || z < zn.z0 - m || z > zn.z1 + m) continue;
      const lo = Math.min(zn.y0, zn.y1), hi = Math.max(zn.y0, zn.y1);
      if (Math.abs(y - lo) < 0.7) return { zn, t: 0 };
      if (Math.abs(y - hi) < 0.7) return { zn, t: 1 };
    }
    return null;
  }
  // Leiter: t = 0 unten, 1 oben; Punkt auf der Leiter
  function ladderPos(zn, t) {
    const up = zn.y1 > zn.y0, za = up ? zn.z0 : zn.z1, zb = up ? zn.z1 : zn.z0, ya = Math.min(zn.y0, zn.y1), yb = Math.max(zn.y0, zn.y1);
    return [(zn.x0 + zn.x1) / 2, ya + (yb - ya) * t, za + (zb - za) * t, za, zb];
  }
  // nächster begehbarer Boden um einen Punkt (zum Absteigen von der Leiter)
  function floorNear(x, z, y) {
    let best = null, bd = 1e9;
    for (const zn of model.inner.data.zones) {
      if (isLadder(zn)) continue;
      const cx = Math.max(zn.x0 + 0.05, Math.min(zn.x1 - 0.05, x)), cz = Math.max(zn.z0 + 0.05, Math.min(zn.z1 - 0.05, z)), fy = zoneY(zn, cz);
      const d = Math.hypot(cx - x, cz - z) + Math.abs(fy - y) * 2; if (d < bd) { bd = d; best = [cx, fy, cz, zn]; }
    }
    return bd < 2.5 ? best : null;
  }
  function nearSpot() {
    let best = null, bd = 1.15;
    for (const s of model.inner.data.spots) {
      if (Math.abs(s.y - walk.y) > 1.3) continue;
      const d = Math.hypot(s.x - walk.x, s.z - walk.z); if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  function interact() {
    if (!walk.on) return;
    if (walk.sit) { // aufstehen
      if (walk.sit.mesh) walk.sit.mesh.visible = false;
      const b = walk.back; walk.x = b[0]; walk.y = b[1]; walk.z = b[2]; walk.zone = b[3]; walk.yaw = walk.sit.yaw + (walk.sit.type === 'gun' ? walk.gy : walk.yaw); walk.sit = null; return;
    }
    const s = walk.near; if (!s) return;
    if (s.type === 'door') { if (s.open && walk.x > s.blk[0] && walk.x < s.blk[1] && walk.z > s.blk[2] && walk.z < s.blk[3]) return; s.open = !s.open; Snd.click(); return; }
    if (s.type === 'pilot') { exitWalk(); return; }
    walk.back = [walk.x, walk.y, walk.z, walk.zone]; walk.sit = s; walk.yaw = s.look || 0; walk.gy = 0; walk.gp = s.type === 'gun' ? Math.max(s.p0, Math.min(s.p1, 0)) : 0;
    if (s.type === 'gun' && s.mesh) s.mesh.visible = true;
  }
  const mannedDir = new THREE.Vector3();
  function fireManned() {
    const s = walk.sit, W = Interiors.WPN[s.wpn]; if (!W || walk.cd > 0) return;
    const gsI = s.gs;
    if (gsI !== undefined) { if (!P.ammo.gs[gsI]) { walk.cd = 0.4; return; } P.ammo.gs[gsI]--; }
    walk.cd = W.cd;
    const d = mannedDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
    if (W.shell) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(W.rad > 20 ? 1.1 : 0.6, 6, 4), bulletMat); m.add(Models.glowSprite(0xffc070, W.rad > 20 ? 16 : 9));
      m.position.copy(camera.position).addScaledVector(d, 5);
      scene.add(m); bullets.push({ m, v: d.clone().multiplyScalar(W.rad > 20 ? 520 : 700).add(P.vel), life: 6, dmg: W.dmg, shell: true, rad: W.rad });
      if (W.rad > 20) { Snd.tankGun(); gunKick = 1; } else { Snd.hit(); gunKick = 0.35; }
      return;
    }
    const m = new THREE.Mesh(bulletGeo, bulletMat);
    m.position.copy(camera.position).addScaledVector(d, 6);
    m.quaternion.setFromUnitVectors(_ie.set(0, 0, -1), d);
    const v = d.clone().multiplyScalar(780).add(P.vel); v.x += (Math.random() - 0.5) * W.spread; v.y += (Math.random() - 0.5) * W.spread; v.z += (Math.random() - 0.5) * W.spread;
    scene.add(m); bullets.push({ m, v, life: 1.5, dmg: W.dmg });
    Snd.cannon(); gunKick = Math.max(gunKick, 0.12);
  }
  const doorShut = (x, z) => model.inner.data.spots.some((s) => s.type === 'door' && !s.open && Math.abs(s.y - walk.y) < 1.5 && x > s.blk[0] && x < s.blk[1] && z > s.blk[2] && z < s.blk[3]);
  function updateWalk(dt) {
    if (!walk.on) return;
    if (mode !== 'flying' || !model.inner) { exitWalk(true); return; }
    walk.cd -= dt;
    const s = walk.sit;
    if (s) {
      if (s.type === 'gun') {
        if (s.mesh) { s.mesh.position.fromArray(s.eye); s.mesh.rotation.set(walk.gp, s.yaw + walk.gy, 0, 'YXZ'); }
        if (keys.Space || keys.Mouse0) fireManned();
      }
      walk.near = null; return;
    }
    const run = keys.ShiftLeft || keys.ShiftRight, sp = run ? 7.2 : 2.8;
    if (walk.jv || walk.jy > 0) { walk.jv = (walk.jv || 0) - 13 * dt; walk.jy = Math.max(0, (walk.jy || 0) + walk.jv * dt); if (walk.jy <= 0) { walk.jv = 0; walk.jy = 0; } }
    if (walk.ladder) {   // klettern
      const L = walk.ladder, len = Math.abs(L.y1 - L.y0), mv = ((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)) * walk.ldir * 2.6 * dt / len;
      walk.lt += mv;
      if (walk.lt > 1 || walk.lt < 0) {
        const top = walk.lt > 1, p = ladderPos(L, top ? 1 : 0), dirz = Math.sign(p[4] - p[3]) || 1;
        const f = floorNear(p[0], p[2] + (top ? dirz : -dirz) * 0.5, p[1]) || floorNear(p[0], p[2], p[1]);
        if (f) { walk.x = f[0]; walk.y = f[1]; walk.z = f[2]; walk.zone = f[3]; walk.ladder = null; }
        else walk.lt = Math.max(0, Math.min(1, walk.lt));
      }
      if (walk.ladder) { const p = ladderPos(L, walk.lt); walk.x = p[0]; walk.y = p[1]; walk.z = p[2]; walk.bob += Math.abs(mv) * len * 3; }
      walk.near = null; return;
    }
    const fIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), sIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    if (fIn || sIn) {
      const n = Math.hypot(fIn, sIn), c = Math.cos(walk.yaw), si = Math.sin(walk.yaw);
      const dx = (-si * fIn + c * sIn) / n * sp * dt, dz = (-c * fIn - si * sIn) / n * sp * dt;
      let moved = false, hit = null;
      slideMove(dx, dz, (ax, az) => { const nx = walk.x + ax, nz = walk.z + az, zn = zoneAt(nx, nz, walk.y), ld = ladderAt(nx, nz, walk.y, zn ? -0.05 : 0.35);
        if (zn && !ld && !doorShut(nx, nz)) { hit = { zn, nx, nz }; return true; } if (ld && !walk.jy) { hit = { ld }; return true; } return false; });
      if (hit && hit.zn) { walk.x = hit.nx; walk.z = hit.nz; walk.y = zoneY(hit.zn, hit.nz); walk.zone = hit.zn; moved = true; }
      else if (hit && hit.ld) { const ld = hit.ld; walk.ladder = ld.zn; walk.lt = ld.t; walk.ldir = ld.t > 0.5 ? -1 : 1; moved = true; }
      if (moved) walk.bob += sp * dt * 3.2;
    }
    walk.near = nearSpot();
  }
  /* ================= Zu Fuß draußen: nur an den abgelegenen Orten ================= */
  const foot = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bob: 0, S: null, near: null, ox: 0, oz: 0, step: 0, pr: 6, cyc: 0 };
  const SITE_SPOTS = {
    station: [{ id: 'log', x: -25, z: 159.9, label: 'read the station log' }, { id: 'radio', x: -31.6, z: 157.4, label: 'switch on the radio' }],
    array: [{ id: 'phones', x: 0, z: 100.9, label: 'put on the headphones' }],
    chapel: [{ id: 'rope', x: -1.6, z: 182.6, label: 'pull the bell rope' }, { id: 'candle', x: 0, z: 196.2, label: 'light a candle' }],
    boneyard: [{ id: 'shed', x: -153, z: 233, label: 'look over the workbench' }],
    stones: [{ id: 'stone', x: 0, z: 208.1, label: 'lay a hand on the centre stone' }],
    radar: [{ id: 'console', x: 0, z: 304.3, label: 'look at the transmitter console' }, { id: 'kettle', x: 29.5, z: 302.1, label: 'read the operator\'s notebook' }],
    fair: [{ id: 'gen', x: 70, z: 233.8, label: 'pull the generator cord' }, { id: 'booth', x: -70, z: 209.4, label: 'look into the ticket booth' }, { id: 'diary', x: 130.5, z: 205.2, label: "read the showman's diary" }]
  };
  const SITE_TXT = {
    log: ['The last entry is in pencil: "Pressure falling." Then forty pages of the same two words, in a hand that gets steadier, not shakier.', 'Under the logbook, a photograph of three people in fur hats, squinting into a sun that was still there.'],
    radio: ['Static, and under it a woman reading the shipping forecast for sea areas that have not seen a ship in years. You listen until she reaches yours.', 'A dance band, very faint, from a station that went off the air before the war. You switch it off quickly. Then you check twice that it is off.', 'Only static. It is a comfortable sort of static.'],
    phones: ['Nine dishes, all listening to the same empty patch of sky. In the headphones: nothing. Then, very faintly, a sound like wind across a bottle. The needles do not move either way.', 'A note is taped to the desk in a careful hand: IT IS ONLY THE SKY. KEEP LISTENING ANYWAY.'],
    candle: (S) => S.fx.lit ? 'Rows of candles are burning already. You add one to the end of a row.' : 'One stub of candle is left on the altar. You light it. It does not do much against the dark, but it does something.',
    rope: ['The bell rings out over the snow. A long time later, from very far away, a dog barks back.', 'You ring it three times, for no one in particular. The snow takes the sound and keeps it.'],
    shed: ['Magnetos, cylinder heads, a box of spark plugs wrapped in newspaper from before the dark. Someone kept this place in very good order for a very long time.', 'A ledger: every wreck in the field, its tail number, and what was taken from it. The last line reads: "Kept the rest. Felt wrong."'],
    stone: ['The stone is warm. Under the snow the frozen pool lights from below, pale blue, and the ring answers stone by stone. Then it is only a stone again, and very cold.'],
    gen: (S) => S.fx.lit ? 'The generator hums. You leave it running. Nobody else is coming, but you leave it running.' : 'The generator coughs twice and dies. The magneto is cracked clean through. Someone would have to fly a new one out here.',
    diary: ['The last page: "Snowed in again. Fed the stove, oiled the horses on the carousel. Nobody came. Played the organ anyway, for the stones and the trees." The stove is still faintly warm.', 'Between the pages, a pressed flower and a ticket stub from a summer fair, years ago, in a town that had a sun.'],
    console: ['The dials still move. Output: full. Direction: north, over the pole, to a place where nothing has answered for years. Someone has scratched into the metal: IF WE STOP, IT WILL KNOW WE ARE GONE.', 'A paper tape spools out of the printer, very slowly. Every line is the same: NOTHING DETECTED. NOTHING DETECTED. NOTHING DETECTED.'],
    kettle: ['"Day 312. The others went south. I stay because someone should be listening. The tapping helps me sleep." The kettle beside it is still half full.', 'A card game was left mid-hand on the table. Four players. Only one chair has been moved since.'],
    booth: ['The last ticket on the roll says ADMIT ONE. The date stamped on it is the last day the sun came up properly.']
  };
  const VISIT_DONE = {
    logs: 'You fill a sack with forty years of weather: logbooks, chart rolls, a jar of pencils. Take them to %.',
    reels: 'Nine reels of tape, labelled by hand. Nobody has listened to the last three. Take them to %.',
    candles: 'You set out two hundred candles and light them one by one. Saint Aud glows across the snow for the first time in years. Land at %.',
    salvage: 'Two magnetos, a propeller hub and a crate of spark plugs. The aircraft sits lower on its wheels. Take it all to %.',
    woodpecker: 'You turn the big key and throw the breakers one by one. The hum dies away down the whole length of the wall. For the first time in years, the north is quiet. Fly to %.',
    genpart: 'The new magneto fits. One pull, and the generator catches. Halloway Fair lights up in the middle of nowhere, and the wheel begins to turn. Land at %.'
  };
  const footLight = new THREE.PointLight(0xffc890, 0, 22, 1.1); scene.add(footLight);
  /* ----- Flughafen zu Fuß: Pistenkoordinaten, Hindernisse, Halle ----- */
  const apL = (ap, x, z) => { const dx = x - ap.x, dz = z - ap.z, c = Math.cos(ap.ang), s = Math.sin(ap.ang); return [dx * c - dz * s, dx * s + dz * c]; };
  const apW = (ap, lx, lz) => { const c = Math.cos(ap.ang), s = Math.sin(ap.ang); return [ap.x + lx * c + lz * s, ap.z - lx * s + lz * c]; };
  function apCtx(ap) { const g = ap && !ap.gone && World.airportGroup(ap.id); return g && g.userData.hangar ? { ap, g, hg: g.userData.hangar, halls: g.userData.halls || [g.userData.hangar], get sol() { return g.userData.solids; } } : null; }
  // Hindernis auf Höhe yr (über dem Platz): Geländer und Möbel oben gelten nur auf ihrer Höhe; Möbel am Boden sind von den Laufstegen aus kein Hindernis
  function solSkip(A, r, yr) {
    if (r.dr) return r.dr.open;   // Tür: geschlossen eine Wand
    if (r.yb !== undefined) return yr + 1.7 < r.yb || yr > r.yt - 0.05;
    if (yr < 2.6) return false;
    if (r.lo === undefined) { r.lo = false; const cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2; if (r[1] - r[0] < 8 && r[3] - r[2] < 8) for (const h of A.halls) { const q = h.inside; if (cx > q[0] && cx < q[1] && cz > q[2] && cz < q[3]) { r.lo = true; break; } } }
    return r.lo && yr > 3.2;
  }
  function apSolid(A, x, z, yr) { const [lx, lz] = apL(A.ap, x, z); yr = yr === undefined ? 0.12 : yr;
    for (const r of A.sol) if (lx > r[0] - 0.25 && lx < r[1] + 0.25 && lz > r[2] - 0.25 && lz < r[3] + 0.25 && !solSkip(A, r, yr)) return true;
    return yr < 2.4 && (doorBlock(A, lx, lz) || cafeBlock(A, lx, lz)); }
  function cafeBlock(A, lx, lz) { const C = Hangars.CAFE; return A.ap.id === '0,0' && C && C.door && C.door.k < 0.55 && lx > C.x - 1.1 && lx < C.x + 1.1 && lz > C.z - 6.25 && lz < C.z - 5.75; }
  function towerDoor() { const d = Hangars.TOWER.wdoor; if (!d) return; d.open = !d.open; Snd.click(); const t0 = performance.now(), k0 = d.k, k1 = d.open ? 1 : 0;
    const st = () => { const t = Math.min(1, (performance.now() - t0) / 500), e = t * t * (3 - 2 * t); d.k = k0 + (k1 - k0) * e; d.inn.rotation.y = d.k * 1.5; if (t < 1) requestAnimationFrame(st); }; st();
    for (const h of foot.A ? foot.A.halls : []) for (const q of h.spots) if (q.id === 'towerDoor') q.label = d.open ? 'close the door' : 'open the door';
    if (d.open) setTimeout(() => say(bagPick('tdoor', ['Cold air pushes in. Out on the walkway the whole field lies below you, lights and snow.', 'The hinges complain. Arthur says, "Mind the rail, it is older than me."', 'The wind finds the gap at once. Somewhere far off, a dog barks at the weather.']), '', 3.5), 150); }
  function cafeDoor() { const C = Hangars.CAFE, d = C && C.door; if (!d) return; d.open = !d.open; Snd.click(); const t0 = performance.now(), k0 = d.k, k1 = d.open ? 1 : 0;
    const st = () => { const t = Math.min(1, (performance.now() - t0) / 450), e = t * t * (3 - 2 * t); d.k = k0 + (k1 - k0) * e; d.inn.rotation.y = d.k * 1.55; if (t < 1) requestAnimationFrame(st); }; st();
    for (const h of foot.A ? foot.A.halls : []) for (const q of h.spots) if (q.id === 'cafeDoor') q.label = d.open ? 'close the door' : 'open the door';
    if (d.open) setTimeout(() => say(bagPick('cdoor', ['Warm air rolls out, apples and woodsmoke. A little bell rings over the door.', 'The bell over the door jingles. Somebody inside says hello without looking up.', 'The door sticks, then gives. Inside it smells like cinnamon.']), '', 3), 150); }
  // begehbare Böden (Laufstege, Treppen, Empore): der höchste, auf den man von yr aus treten kann
  function floorAt(A, lx, lz, yr) {
    let best = -1e9; const F = A.g.userData.floors; if (!F) return best;
    for (const f of F) { const r = f.r; if (lx < r[0] || lx > r[1] || lz < r[2] || lz > r[3]) continue;
      const c = f.ax === 'x' ? lx : lz, t = f.b === f.a ? 0 : Math.max(0, Math.min(1, (c - f.a) / (f.b - f.a))), y = f.y0 + (f.y1 - f.y0) * t;
      if (y <= yr + 0.65 && y > best) best = y; }
    return best;
  }
  // in welcher Halle (oder keiner) liegt der Punkt
  function inHangar(A, x, z, m) { const [lx, lz] = apL(A.ap, x, z); m = m || 0; for (const hg of A.halls) { const r = hg.inside; if (lx > r[0] - m && lx < r[1] + m && lz > r[2] - m && lz < r[3] + m) return hg; } return null; }
  // geschlossene Glastore sind fest (zu Fuß, mit der Raupe)
  function doorBlock(A, lx, lz) { for (const hg of A.halls) { const gd = hg.glass, zz = hg.doorZ - (hg.S.zep ? 1.0 : 0.32);
      if (gd && gd.k < 0.85 && Math.abs(lx - hg.x) < hg.S.doorW / 2 + 0.2 && Math.abs(lz - zz) < 0.6) return true;
      const pd = hg.pd; if (pd && pd.k < 0.6 && Math.abs(lx - (hg.x + pd.x)) < 0.75 && Math.abs(lz - hg.doorZ) < 0.45) return true; } return false; }
  const airCtxHere = () => { const n = World.nearestAirport(P.pos.x, P.pos.z, 900); return n && !n.ap.mimic && n.d < (n.ap.fo || 1200) ? apCtx(n.ap) : null; };
  function planeDims() {   // Spannweite, Länge, Höhe des aktuellen Modells (ohne Drehung gemessen)
    if (model.dims) return model.dims;
    const q = model.group.quaternion.clone(), p = model.group.position.clone(); model.group.quaternion.identity(); model.group.position.set(0, 0, 0); model.group.updateMatrixWorld(true);
    const b = new THREE.Box3(); model.group.traverse((o) => { if (o.isMesh && o.visible && o.geometry && !o.userData.inner) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    model.group.quaternion.copy(q); model.group.position.copy(p); model.group.updateMatrixWorld(true);
    const sz = b.getSize(new THREE.Vector3()); return (model.dims = { span: sz.x, len: sz.z, h: b.max.y - b.min.y });
  }
  // Das Flugzeug am Boden gegen die Halle: nur durchs Tor, nur wenn es passt, Nase vor der Rückwand
  const hcPrev = new THREE.Vector3(); let hcMsg = 0;
  function hallBad(A, hg, x, z, D) {
    const S = hg.S, [a, b] = apL(A.ap, x, z), lx = a - hg.x, lz = b - hg.z, hw = S.w / 2 + 0.4, hd = S.d / 2, r = D.span / 2;
    if (lz < -hd - Math.min(6, D.len / 2) || lz > hd + D.len / 2 + 0.5 || Math.abs(lx) > hw + r) return '';
    if (A.ap.own && hg.key === 'main' && home.parkR) for (const q of home.parkR) if (lx + r * 0.92 > q[0] && lx - r * 0.92 < q[1] && lz + D.len * 0.46 > q[2] && lz - D.len * 0.46 < q[3]) return 'parked';
    if (S.display && !(S.zep && spec().airship)) return 'display';
    if (D.span > S.doorW - 0.4) return 'wide'; if (D.h > hg.doorH - 0.3) return 'tall';
    if (Math.abs(lx) + r > S.doorW / 2 + 0.2) return 'wall';
    if (lz > hd - 0.8 - D.len / 2) return 'wall';
    if (hg.glass && hg.glass.k < 0.92 && lz < -hd + D.len / 2 + 0.5) return 'closed';
    return '';
  }
  function hangarBad(A, x, z, D) { for (const hg of A.halls) { const r = hallBad(A, hg, x, z, D); if (r) return r; } return ''; }
  function hangarCollide() {
    if (!P.onGround || walk.on) { hcPrev.copy(P.pos); return; }
    const A = airCtxHere(); if (!A) { hcPrev.copy(P.pos); return; }
    const D = planeDims(), bad = hangarBad(A, P.pos.x, P.pos.z, D);
    if (bad && (bad === 'closed' || !hangarBad(A, hcPrev.x, hcPrev.z, D))) {
      P.pos.x = hcPrev.x; P.pos.z = hcPrev.z; P.vel.x = 0; P.vel.z = 0; P.speed = 0;
      if (performance.now() > hcMsg) { hcMsg = performance.now() + 4000; if (bad !== 'closed') Snd.knock();
        say(bad === 'wide' ? 'The ' + spec().name + ' is too wide for this hangar door.' + (A.ap.own ? ' A bigger main hangar is on the site plan.' : '') : bad === 'tall' ? 'The ' + spec().name + ' is too tall for this hangar door.' + (A.ap.own ? ' A bigger main hangar is on the site plan.' : '')
          : bad === 'display' ? 'That hall is for the collection. Park in the main hangar.' : bad === 'parked' ? 'Careful. Another aircraft is parked there.' : bad === 'closed' ? 'The glass doors are folding up. Give them a moment.' : 'Easy. That is the hangar wall.', 'SYSTEM', 2.5); }
    }
    hcPrev.copy(P.pos);
  }
  // Hallenlampen: nachts warme Höfe, tagsüber nur noch kleine Punkte
  let hgT = 0;
  function hangarGlow(dk) {
    if ((hgT = (hgT + 1) % 15) !== 0) return;
    for (const ap of World.airportsNear(P.pos.x, P.pos.z, 5000)) { const g = !ap.sea && World.airportGroup(ap.id); if (!g || !g.userData.hglows) continue;
      if (g.userData.gk !== undefined && Math.abs(g.userData.gk - dk) < 0.02) continue; g.userData.gk = dk;
      for (const s of g.userData.hglows) { const z = s.userData.sz || 4; s.scale.setScalar(z * (1 - dk * 0.6)); s.material.opacity = 1 - dk * 0.7; } }
  }
  function tryDock(ap) {
    const A = apCtx(ap);
    if (A && !ap.mimic && inHangar(A, P.pos.x, P.pos.z, 0)) { parkInHangar(A); return; }
    dock(ap);
  }
  // Abgestellt in der Halle: auftanken, reparieren, Auftrag abschließen, aussteigen
  function parkInHangar(A, quiet) {
    const hg = inHangar(A, P.pos.x, P.pos.z, 0);
    if (hg) { const D = planeDims(), [a] = apL(A.ap, P.pos.x, P.pos.z), S = hg.S, lim = Math.max(0, S.doorW / 2 - D.span / 2 - 0.6);
      const lx = hg.x + Math.max(-lim, Math.min(lim, a - hg.x)), lz = D.len + 3.6 < S.d ? hg.z - S.d / 2 + D.len / 2 + 2.6 : hg.z, [wx, wz] = apW(A.ap, lx, lz);
      P.pos.x = wx; P.pos.z = wz; P.yaw = A.ap.ang; P.pitch = 0; P.roll = 0; applyPlane(); camQuat.copy(P.quat); hcPrev.copy(P.pos); }
    const note = dockCore(A.ap).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
    P.throttle = 0; P.speed = 0; P.vel.set(0, 0, 0); dockLock = true;
    enterFoot(A, true);
    if (!quiet) say((note ? note + ' ' : '') + (A.ap.own ? 'Home. You tow her round with the tug, nose to the door. The engine ticks as it cools.' : 'Engine off. The ground crew turns her round, nose to the door. The hangar smells of oil and cold coffee; the board with the long contracts is by the office.'), 'LOGBOOK', note ? 8 : 5);
  }
  const canStepOut = () => mode === 'flying' && !walk.on && !foot.on && !eat && P.onGround && P.speed < 1.5 && (!!World.siteNear(P.pos.x, P.pos.z, 1200) || !!airCtxHere() || !!World.settleNear(P.pos.x, P.pos.z, 2000));
  function enterFoot(A, quiet) {
    if (cn.active) { say('Not now. The radio is still playing.', 'SYSTEM', 3); return; }
    if (A && A.ap) { enterFootAp(A, quiet); return; }
    const S = World.siteNear(P.pos.x, P.pos.z, 1200); if (!S) { const B = airCtxHere(); if (B) { enterFootAp(B, quiet); return; } if (!World.settleNear(P.pos.x, P.pos.z, 2000) && !(save.ice && save.ice.st === 2 && Math.hypot(P.pos.x - save.ice.x, P.pos.z - save.ice.z) < 3400) && !(save.aa && save.aa.on && Math.hypot(P.pos.x - save.aa.x, P.pos.z - save.aa.z) < 1500) && !World.bunkerPad(P.pos.x, P.pos.z)) return; }
    const sz = new THREE.Box3().setFromObject(model.group).getSize(new THREE.Vector3());
    foot.pr = Math.max(4, Math.min(32, Math.max(sz.x, sz.z) * 0.5));
    const off = 3 + foot.pr * 0.15;
    foot.x = P.pos.x - Math.cos(P.yaw) * off; foot.z = P.pos.z + Math.sin(P.yaw) * off;
    for (let k = 0; k < 12 && S && World.siteSolid(S, foot.x, foot.z); k++) { foot.x -= Math.cos(P.yaw) * 2; foot.z += Math.sin(P.yaw) * 2; }
    foot.y = World.meshHeight(foot.x, foot.z);
    foot.A = null; const [cx, cz] = S ? World.siteWorld(S, 0, 180) : [P.pos.x + 1, P.pos.z]; if (S) save.st.sites[S.kind] = 1;
    foot.yaw = Math.atan2(-(cx - foot.x), -(cz - foot.z)); foot.pitch = 0; foot.ox = P.pos.x; foot.oz = P.pos.z; foot.S = S; foot.on = true; foot.near = null;
    P.throttle = 0; cockpit = false; laser.act = false;
    say('You climb down into the snow. It is very quiet out here.', 'SYSTEM', 3);
  }
  function enterFootAp(A, quiet) {
    const sz = planeDims(); foot.pr = Math.max(4, Math.min(32, Math.max(sz.span, sz.len) * 0.5));
    const off = 2 + Math.min(sz.span * 0.5, 14);
    foot.x = P.pos.x - Math.cos(P.yaw) * off; foot.z = P.pos.z + Math.sin(P.yaw) * off;
    for (let k = 0; k < 16 && apSolid(A, foot.x, foot.z); k++) { foot.x += Math.sin(P.yaw) * 1.5; foot.z += Math.cos(P.yaw) * 1.5; }
    foot.A = A; foot.S = null; foot.y = A.ap.h; foot.vy = 0; foot.air = false; foot.y = footY(); foot.on = true; foot.near = null; foot.pitch = -0.05; foot.ox = P.pos.x; foot.oz = P.pos.z;
    foot.yaw = Math.atan2(-(P.pos.x - foot.x), -(P.pos.z - foot.z));
    P.throttle = 0; cockpit = false; laser.act = false;
    if (!quiet) say(inHangar(A, foot.x, foot.z, 0) ? 'You climb down onto the hangar floor.' : 'You climb down onto the apron. The wind smells of fuel and snow.', 'SYSTEM', 3);
  }
  function footY(x, z, yAt) { const A = foot.A; x = x === undefined ? foot.x : x; z = z === undefined ? foot.z : z; yAt = yAt === undefined ? foot.y : yAt;
    let y = World.meshHeight(x, z); if (!A) { const hf = vil.house ? vilHouseFloor(x, z) : null; return hf !== null ? hf : y; }
    y = Math.max(y, A.ap.h + (inHangar(A, x, z, 0.5) ? 0.12 : 0.2));
    const [lx, lz] = apL(A.ap, x, z), f = floorAt(A, lx, lz, yAt - A.ap.h); if (f > -1e8) y = Math.max(y, A.ap.h + f);
    return y; }
  // ein Schritt: erst geradeaus, dann leicht gedreht (gleitet an schrägen und geraden Wänden entlang), zuletzt entlang der Hallenachsen
  const SLIDE = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35];
  function slideMove(dx, dz, ok, ang) {
    const L = Math.hypot(dx, dz); if (L < 1e-6) return null; let best = null;
    for (const a of SLIDE) { const c = Math.cos(a), sn = Math.sin(a), k = Math.cos(a), mx = (dx * c - dz * sn) * k, mz = (dx * sn + dz * c) * k; if (ok(mx, mz)) return [mx, mz]; }
    if (ang !== undefined) { const c = Math.cos(ang), sn = Math.sin(ang), u = dx * c - dz * sn, v = dx * sn + dz * c;   // lokale Achsen
      for (const [a, b] of [[u, 0], [0, v]]) { if (Math.abs(a) + Math.abs(b) < L * 0.2) continue; const mx = a * c + b * sn, mz = -a * sn + b * c; if (ok(mx, mz)) return [mx, mz]; } }
    for (const [mx, mz] of [[dx, 0], [0, dz]]) if (Math.abs(mx) + Math.abs(mz) > L * 0.2 && ok(mx, mz)) return [mx, mz];
    return best;
  }
  function footJump() { if (foot.on && !foot.drive && !foot.air && !foot.sitting && !plan.open && !ui.open && !foot.menu) { foot.vy = 4.7; foot.air = true; foot.jt = T; } }
  function exitFoot() {
    foot.on = false; foot.near = null; foot.room = null; Snd.hum(false); dockLock = true; look.y = 0; look.p = 0; footLight.intensity = 0; flakes.visible = true;
    say('You climb back aboard and pull the door shut.', 'SYSTEM', 2.5);
  }
  function footKey() {
    if (foot.drive) { say('Climb out of the snowcat first (E).', 'SYSTEM', 2); return; }
    if (foot.on) { if (Math.hypot(foot.x - P.pos.x, foot.z - P.pos.z) < foot.pr + 6) exitFoot(); else say('Walk back to the aircraft first.', 'SYSTEM', 2); }
    else if (walk.on && mode === 'flying' && P.onGround && P.speed < 1.5 && airCtxHere()) { exitWalk(true); enterFoot(); }
    else if (canStepOut()) enterFoot();
    else if (mode === 'flying' && (World.siteNear(P.pos.x, P.pos.z, 1200) || airCtxHere())) say(P.onGround ? 'Stop the aircraft first.' : 'Land first. There is a strip beside it.', 'SYSTEM', 2);
  }
  function updateFoot(dt) {
    if (!foot.on || foot.menu) return;
    if (plan.open) { if (mode !== 'flying') closePlanner(); else { planTick(dt); return; } }
    if (ui.open) { if (mode !== 'flying') uiClose(); else { uiTick(dt); return; } }
    if (foot.drive && (mode !== 'flying' || !P.onGround)) { foot.drive = false; Snd.diesel(false); vehLight.intensity = 0; }
    if (foot.drive) { updateCat(dt); return; }
    if (rc.on) { if (mode !== 'flying' || !P.onGround) { rc.on = false; Snd.diesel(false); } else { rcTick(dt); return; } }
    if (mode !== 'flying' || !P.onGround) { foot.on = false; foot.near = null; foot.room = null; Snd.hum(false); footLight.intensity = 0; flakes.visible = true; return; }
    if (foot.sitting) { if (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.Space) standUp(); else { foot.near = null; if (foot.A) updateFootAp(dt); else vilTick(dt); if (!(foot.near && (foot.near.id === 'npc' || foot.near.id === 'vnpc'))) foot.near = { id: 'stand', x: 0, z: 0, label: 'get up' }; return; } }
    const run = keys.ShiftLeft || keys.ShiftRight, sp = run ? 9.5 : 3;
    const fIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), sIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const A = foot.A, ah = A ? A.ap.h : 0;
    if (fIn || sIn) {
      const n = Math.hypot(fIn, sIn), c = Math.cos(foot.yaw), si = Math.sin(foot.yaw), spd = sp * (foot.air ? 0.85 : 1);
      const dx = (-si * fIn + c * sIn) / n * spd * dt, dz = (-c * fIn - si * sIn) / n * spd * dt;
      const stuck = A && apSolid(A, foot.x, foot.z, foot.y - ah);   // steckt man schon fest (Teleport, Umbau), darf man hinaus
      const ok = (ax, az) => { const nx = foot.x + ax, nz = foot.z + az, L = Math.hypot(ax, az);
        if (Math.hypot(nx - foot.ox, nz - foot.oz) > 560) return false;
        if (foot.S && World.siteSolid(foot.S, nx, nz)) return false;
        if (A) { if (!stuck && apSolid(A, nx, nz, foot.y - ah)) return false; const ny = footY(nx, nz); return ny - foot.y <= (foot.air ? 0.05 : L * 1.4 + 0.42); }
        if (vil.S && (World.settleSolid(vil.S, nx, nz) || vilHouseHit(nx, nz))) return false;
        const hf = vilHouseFloor(nx, nz), ny = hf !== null ? hf : World.meshHeight(nx, nz); return ny - foot.y <= L * 1.4 + (foot.air ? 0.05 : 0.02) || ny - foot.y < 0.05; };
      const mv = slideMove(dx, dz, ok, A ? A.ap.ang : undefined);
      if (mv) { foot.x += mv[0]; foot.z += mv[1]; if (!foot.air) foot.bob += sp * dt * 2.4 * Math.hypot(mv[0], mv[1]) / Math.hypot(dx, dz); }
      if (!foot.air) { foot.step -= sp * dt; if (foot.step <= 0) { foot.step = run ? 2.2 : 1.3; Snd.step(); } }
    }
    // senkrecht: Sprung, Fallen von Kanten, Treppen
    { const g = footY(foot.x, foot.z, foot.y + (foot.air ? 0 : 0.0));
      if (foot.air || g < foot.y - 0.55) { if (!foot.air) { foot.air = true; foot.vy = 0; }
        foot.vy -= 13 * dt; foot.y += foot.vy * dt; const g2 = footY(foot.x, foot.z, foot.y + 0.3);
        if (foot.y <= g2) { if (foot.vy < -7) { Snd.knock(); foot.bob += 1; } foot.y = g2; foot.vy = 0; foot.air = false; Snd.step(); } }
      else foot.y = g; }
    foot.near = null; const S = foot.S;
    if (foot.A) { updateFootAp(dt); return; }
    if (rc.g && !rc.on && Math.hypot(rc.x - foot.x, rc.z - foot.z) < 3.4) foot.near = { id: 'rent', x: 0, z: 0, label: 'get in the car' };
    vilTick(dt);
    bkNear();
    if (S) { let bd = 2.6; for (const q of SITE_SPOTS[S.kind] || []) { const [wx, wz] = World.siteWorld(S, q.x, q.z), d = Math.hypot(wx - foot.x, wz - foot.z); if (d < bd) { bd = d; foot.near = q; } } }
    if (S && S.kind === 'radar' && Math.hypot(foot.x - S.x, foot.z - S.z) < 900) { foot.tap = (foot.tap || 0) - dt; if (foot.tap <= 0) { foot.tn = ((foot.tn || 0) + 1) % 14; foot.tap = foot.tn < 10 ? 0.1 : 1.2; if (foot.tn < 10) Snd.click(); } }
    Snd.hum(!!S && S.kind === 'fair' && !!S.fx.lit && Math.hypot(foot.x - S.x, foot.z - S.z) < 450);
    const rm = S && World.siteRoom(S, foot.x, foot.z); foot.room = rm;
    if (rm) { footLight.position.set(rm.x, rm.y, rm.z); footLight.color.setHex(rm.R.col); footLight.intensity = 9 * rm.R.k * (S.kind === 'chapel' && !S.fx.lit ? 0.6 : 1); } else footLight.intensity = 0;
    flakes.visible = !rm;
  }
  function updateFootAp(dt) {
    const A = foot.A, [lx, lz] = apL(A.ap, foot.x, foot.z);
    let bd = 2.4; const fyr = foot.y - A.ap.h; for (const h of A.halls) for (const q of h.spots) { if (q.y !== undefined && (Math.abs(q.y - fyr) > (q.yr || 4) || (q.yr === undefined && foot.roofIn && fyr - q.y > 2.8))) continue; const d = Math.hypot(q.x - lx, q.z - lz); if (d < bd) { bd = d; foot.near = q; } }
    if (A.ap.own) homeFootTick(dt, lx, lz);
    apNpcSync(A); if (apNpc.ap) apNpcTick(dt, lx, lz);
    const hg = inHangar(A, foot.x, foot.z, 0.3), ins = !!hg; foot.room = ins ? A : null; snowMaskSet(ins ? A : null, hg);
    if (ins) { const own = A.ap.own && hg === A.hg && home.g, Lz = own ? zonePos('living') : null, near = !!Lz && Math.hypot(lx - hg.x - Lz.x, lz - hg.z - Lz.z) < 12;
      const [wx, wz] = apW(A.ap, near ? hg.x + Lz.x : hg.x, near ? hg.z + Lz.z : hg.z); footLight.position.set(wx, A.ap.h + (near ? 3.4 + Lz.y : Math.min(hg.S.hW - 1.5, 14)), wz); footLight.color.setHex(near ? 0xffc27a : 0xffd49a); footLight.distance = near ? 30 : Math.min(110, Math.max(hg.S.w, hg.S.d) * 1.1); footLight.intensity = near ? 8 : 5.5; }
    else { footLight.intensity = 0; footLight.distance = 22; }
    flakes.visible = true;
  }
  /* ================= Menschen: Low-Poly-Figuren, Gespräche mit Antworten ================= */
  // NPCs: realistische Proportionen, wenige Polygone, von Hand gemalte Pixeltexturen. Vom Leben gezeichnet, aber freundlich.
  const NPCX = { tex: new Map() };
  function npcHex(c) { const k = new THREE.Color(c), l = k.r * 0.3 + k.g * 0.59 + k.b * 0.11; k.lerp(new THREE.Color(l, l, l), 0.28).multiplyScalar(0.82); return '#' + k.getHexString(); }
  function npcTex(key, w, h, draw, rep) {
    let t = NPCX.tex.get(key); if (t) return t;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); draw(x, w, h);
    t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } NPCX.tex.set(key, t); return t;
  }
  const npx = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w || 1, h || 1); };
  function npcRnd(s) { let v = 0; for (let i = 0; i < s.length; i++) v = (v * 31 + s.charCodeAt(i)) >>> 0; return () => { v = (v * 1664525 + 1013904223) >>> 0; return v / 4294967296; }; }
  function npcNoise(x, R, w, h, n, cols) { for (let i = 0; i < n; i++) npx(x, cols[i % cols.length], R() * w | 0, R() * h | 0); }
  function npcWear(x, R, w, h) { for (let i = 0; i < 5; i++) npx(x, '#00000030', R() * w | 0, R() * h | 0, 2 + R() * 3 | 0, 1 + R() * 2 | 0); for (let i = 0; i < 2; i++) npx(x, '#c8ccd040', R() * w | 0, R() * h | 0); }
  function npcWool(c, rep) { return npcTex('w' + c + rep, 16, 16, (x) => { const R = npcRnd(c); npx(x, c, 0, 0, 16, 16); npcNoise(x, R, 16, 16, 60, ['#00000030', '#ffffff0c', '#00000020']); npcWear(x, R, 16, 16); }, [rep || 2, rep || 2]); }
  function npcPlaid(c) { return npcTex('p' + c, 16, 16, (x) => { const R = npcRnd(c); npx(x, c, 0, 0, 16, 16); npx(x, '#1c121088', 0, 5, 16, 3); npx(x, '#1c121088', 5, 0, 3, 16); npx(x, '#8a806455', 0, 12, 16, 1); npx(x, '#8a806455', 12, 0, 1, 16);
    npcNoise(x, R, 16, 16, 30, ['#00000028', '#ffffff0c']); npcWear(x, R, 16, 16); }, [6, 5]); }
  function npcFur(c) { return npcTex('f' + c, 16, 16, (x) => { const R = npcRnd(c), k = new THREE.Color(c); npx(x, c, 0, 0, 16, 16);
    for (let i = 0; i < 40; i++) npx(x, '#' + k.clone().multiplyScalar(i % 2 ? 0.62 : 1.25).getHexString(), R() * 16 | 0, R() * 16 | 0, 1, 2); }, [3, 2]); }
  // Gesicht 64x32; die Vorderseite der Kugel liegt bei x = 16
  function npcFace(f) { return npcTex('face' + JSON.stringify(f), 64, 32, (x) => {
    const R = npcRnd(JSON.stringify(f)), c = 16; npx(x, f.skin, 0, 0, 64, 32); npcNoise(x, R, 64, 32, f.pretty ? 18 : 70, [f.pretty ? f.skinD + '40' : f.skinD, '#ffffff10']);
    x.save(); x.translate(0, 3);
    npx(x, '#00000026', c - 6, 15, 2, 4); npx(x, '#00000026', c + 4, 15, 2, 4);                             // Wangenknochen
    npx(x, '#a8584860', c - 6, 16, 3, 2); npx(x, '#a8584860', c + 3, 16, 3, 2);                             // warme Wangen
    npx(x, f.nose, c - 1, 14, 2, 3); npx(x, '#00000030', c - 1, 17, 2, 1);
    npx(x, '#00000036', c - 5, 10, 4, 4); npx(x, '#00000036', c + 1, 10, 4, 4);                             // Augenhöhlen
    if (f.pretty) {   // große, helle Augen mit Wimpern und Glanzpunkt; feine Brauen, weiche Wangen, Sommersprossen
      npx(x, f.skin, c - 6, 9, 12, 6); const ec = f.eyeC || '#3a6a4a';
      for (const ex of [c - 5, c + 2]) { npx(x, '#f4efe8', ex, 11, 3, 2); npx(x, ec, ex + 1, 11, 2, 2); npx(x, '#101010', ex + 1, 12, 1, 1); npx(x, '#ffffff', ex + 2, 11, 1, 1); npx(x, '#2a1410', ex, 10, 3, 1); }
      npx(x, f.brow + 'b0', c - 5, 8, 3, 1); npx(x, f.brow + 'b0', c + 2, 8, 3, 1); npx(x, f.brow + '70', c - 6, 9, 1, 1); npx(x, f.brow + '70', c + 5, 9, 1, 1);
      npx(x, '#e8808838', c - 6, 15, 3, 2); npx(x, '#e8808838', c + 3, 15, 3, 2);
      npx(x, '#c84a52', c - 2, 19, 4, 1); npx(x, '#e07a80', c - 1, 20, 2, 1); npx(x, '#a8383e', c - 3, 18, 1, 1); npx(x, '#a8383e', c + 2, 18, 1, 1);
    } else if (f.jolly) {   // lachende Halbmond-Augen, dicke rote Backen, breites Grinsen, Knollennase
      for (const ex of [c - 5, c + 1]) { npx(x, '#1a1410', ex, 12, 4, 1); npx(x, '#1a1410', ex, 11, 1, 1); npx(x, '#1a1410', ex + 3, 11, 1, 1); npx(x, '#00000028', ex, 13, 4, 1); }
      npx(x, f.brow, c - 6, 9, 5, 1); npx(x, f.brow, c + 1, 9, 5, 1); npx(x, '#00000030', c - 7, 11, 1, 2); npx(x, '#00000030', c + 6, 11, 1, 2);
      npx(x, '#d05a5090', c - 7, 14, 4, 3); npx(x, '#d05a5090', c + 3, 14, 4, 3); npx(x, '#e0706880', c - 2, 13, 4, 4); npx(x, '#ffffff30', c - 1, 13, 1, 1);
    } else {
    npx(x, '#b0aca0', c - 4, 12, 2, 1); npx(x, '#b0aca0', c + 2, 12, 2, 1); npx(x, f.eyeC || f.eye, c - 3, 12, 1, 1); npx(x, f.eyeC || f.eye, c + 2, 12, 1, 1);
    npx(x, '#00000030', c - 6, 12, 1, 1); npx(x, '#00000030', c + 5, 12, 1, 1);                             // Lachfältchen
    npx(x, f.brow, c - 5, 10, 4, 1); npx(x, f.brow, c + 1, 10, 4, 1);
    if (f.tired) { npx(x, '#5a3a4050', c - 5, 13, 4, 1); npx(x, '#5a3a4050', c + 1, 13, 4, 1); npx(x, f.brow, c - 2, 9, 1, 1); npx(x, f.brow, c + 1, 9, 1, 1); } }
    if (f.freck) for (let i = 0; i < 7; i++) npx(x, '#b0705840', c - 5 + R() * 10 | 0, 14 + R() * 3 | 0);
    if (f.fem && !f.pretty) { npx(x, '#1a1010', c - 5, 11, 3, 1); npx(x, '#1a1010', c + 2, 11, 3, 1); npx(x, '#b84a4ac0', c - 2, 20, 4, 1); npx(x, '#d87a7a60', c - 1, 21, 2, 1); npx(x, '#d8787850', c - 6, 16, 3, 2); npx(x, '#d8787850', c + 3, 16, 3, 2); }
    if (f.old) { npx(x, '#00000024', c - 6, 13, 1, 2); npx(x, '#00000024', c + 5, 13, 1, 2); npx(x, '#00000020', c - 3, 8, 6, 1); npx(x, '#0000001c', c - 4, 18, 1, 2); npx(x, '#0000001c', c + 3, 18, 1, 2); }
    if (f.scar) { npx(x, '#e8c8c088', c + 3, 9); npx(x, '#e8c8c088', c + 4, 10, 1, 2); npx(x, '#e8c8c088', c + 5, 12, 1, 3); }
    if (f.beard) { for (let y = 18; y < 28; y++) { const wd = y < 20 ? 6 : Math.max(2, 8 - (y - 20) * 0.6); for (let i = -wd; i < wd; i++) if (R() > 0.08) npx(x, R() > 0.3 ? f.beard : f.beardD, (c + i) | 0, y); }
      for (let i = 0; i < 5; i++) npx(x, '#b8c0c8', c - 6 + R() * 12 | 0, 19 + R() * 8 | 0); }
    else if (f.stub) for (let i = 0; i < 20; i++) { const yy = 19 + R() * 6 | 0, xx = c - 6 + R() * 12 | 0; if (Math.abs(xx - c) > 2 || yy > 21) npx(x, '#00000020', xx, yy); }
    if (f.jolly) { npx(x, '#5a2a24', c - 4, 19, 8, 1); npx(x, '#5a2a24', c - 5, 18); npx(x, '#5a2a24', c + 4, 18); npx(x, '#f0e8e0', c - 3, 19, 6, 1); npx(x, '#5a2a24', c - 3, 20, 6, 1); }
    else if (!f.pretty) { npx(x, f.lip, c - 2, 19, 4, 1); npx(x, f.lip, c - 3, 18); npx(x, f.lip, c + 2, 18); }                      // kleines Lächeln
    x.restore(); npx(x, f.hair, 0, 0, 64, 6); for (let i = 0; i < 64; i++) npx(x, f.hair, i, 6, 1, R() * 3 | 0); npx(x, f.hair, c + 12, 6, 24, 18);
  }); }
  function npcMesh(o) {   // o: coat, pants, skin, hair, hat, scarf, tie, plaid, belly, h, mous, prop
    const g = new THREE.Group(), k = o.h || 1, child = k < 0.8, bulk = o.fat ? 1.34 : o.belly ? 1.16 : o.fem ? 0.9 : 1, key = JSON.stringify(o);
    const L = (m) => new THREE.MeshLambertMaterial(Object.assign({ emissive: 0x241c14 }, m));
    const put = (par, geo, m, x, y, z, rx, ry, rz) => { const q = new THREE.Mesh(geo, m); q.position.set(x || 0, y || 0, z || 0); q.rotation.set(rx || 0, ry || 0, rz || 0); par.add(q); return q; };
    const cc = npcHex(o.coat || 0x5a4a3a), coat = L({ map: o.plaid ? npcPlaid(cc) : npcWool(cc) }), pants = L({ map: npcWool(npcHex(o.pants || 0x2c2e34)) }), boot = L({ map: npcWool('#1c1814') });
    const hairC = new THREE.Color(o.hair || 0x3a2a1c), grey = hairC.r * 0.3 + hairC.g * 0.59 + hairC.b * 0.11 > 0.45, skinC = new THREE.Color(o.skin || 0xd8a888).lerp(new THREE.Color(0xa89488), 0.3);
    const R = npcRnd(key), hairH = '#' + hairC.getHexString(), skinH = '#' + skinC.getHexString();
    const face = { skin: skinH, skinD: '#' + skinC.clone().multiplyScalar(0.76).getHexString(), nose: '#' + skinC.clone().lerp(new THREE.Color(0x9a5a54), 0.35).getHexString(), eye: R() > 0.6 ? '#3a4a5a' : '#1a1a1a',
      brow: '#' + hairC.clone().multiplyScalar(0.8).getHexString(), hair: hairH, lip: '#' + skinC.clone().lerp(new THREE.Color(0x6a4040), 0.6).getHexString(), old: grey,
      beard: o.mous ? hairH : null, beardD: '#' + hairC.clone().multiplyScalar(0.55).getHexString(), stub: o.stub || (!o.mous && !o.fem && !child && !o.jolly && R() > 0.5), scar: !child && !o.fem && !o.jolly && R() > 0.85, fem: !!o.fem, pretty: !!o.pretty, jolly: !!o.jolly, tired: !!o.tired, freck: !!o.freck, eyeC: o.eyeC ? npcHex(o.eyeC) : null };
    const skin = L({ color: skinC }), glove = o.bare ? skin : L({ map: npcWool('#3a3028') });
    const legs = []; for (const sx of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sx * (o.fat ? 0.15 : o.fem ? 0.095 : 0.11), 0.92, 0); g.add(lg); legs.push(lg);
      put(lg, new THREE.CylinderGeometry(o.fat ? 0.12 : o.fem ? 0.07 : 0.085 * bulk, o.fat ? 0.09 : o.fem ? 0.06 : 0.075, 0.46, 6), pants, 0, -0.22, 0); const kn = new THREE.Group(); kn.position.y = -0.44; lg.add(kn); lg.userData.knee = kn;   // Knie: damit man richtig sitzen kann
      put(kn, new THREE.CylinderGeometry(0.075, 0.068, 0.4, 6), pants, 0, -0.19, 0); put(kn, new THREE.CylinderGeometry(0.075, 0.085, 0.24, 6), boot, 0, -0.36, 0.01); put(kn, new THREE.BoxGeometry(0.13, 0.08, 0.26), boot, 0, -0.46, 0.05); }
    // Rumpf als Gruppe auf Brusthöhe, damit Atmen und Hüpfen um die Mitte wirken
    const body = new THREE.Group(); body.position.y = 1.24; g.add(body);
    const T = put(body, new THREE.LatheGeometry((o.fem ? [[0, 0.76], [0.21, 0.76], [0.2, 0.86], [0.145, 1.0], [0.17, 1.18], [0.185, 1.37], [0.16, 1.45], [0.07, 1.51], [0, 1.52]] : o.fat ? [[0, 0.76], [0.3, 0.76], [0.33, 0.9], [0.31, 1.1], [0.27, 1.3], [0.24, 1.42], [0.1, 1.51], [0, 1.52]] : [[0, 0.76], [0.21 * bulk, 0.76], [0.2 * bulk, 0.98], [0.19 * bulk, 1.16], [0.22 * bulk, 1.37], [0.21, 1.45], [0.09, 1.51], [0, 1.52]]).map((p) => new THREE.Vector2(p[0], p[1] - 1.24)), 8), coat); T.scale.z = 0.66;
    if (o.fat) { const bel = put(body, new THREE.SphereGeometry(0.3, 12, 9), coat, 0, -0.27, 0.13); bel.scale.set(1.08, 1.0, 1.0); put(body, new THREE.CylinderGeometry(0.31, 0.32, 0.05, 10), L({ color: 0x2a1e14 }), 0, -0.44, 0.015).scale.z = 0.92;
      for (const [y, z] of [[0.08, 0.2], [-0.1, 0.33], [-0.26, 0.38], [-0.4, 0.36]]) put(body, new THREE.SphereGeometry(0.016, 5, 4), L({ color: 0x1e1610 }), 0, y, z); }
    else { put(body, new THREE.CylinderGeometry((o.fem ? 0.15 : 0.205 * bulk), (o.fem ? 0.15 : 0.205 * bulk), 0.05, 8), L({ color: o.fem ? 0x3a1e18 : 0x2a1e14 }), 0, (o.fem ? 1.0 : 0.98) - 1.24, 0).scale.z = 0.68;
      if (!o.apron) for (const y of [0.12, 0, -0.12]) put(body, new THREE.SphereGeometry(0.014, 5, 4), L({ color: 0x1e1610 }), 0, y, (o.fem ? 0.115 : 0.135 * bulk)); }
    if (o.tie) put(body, new THREE.BoxGeometry(0.06, 0.28, 0.02), L({ color: new THREE.Color(npcHex(o.tie)) }), 0, 0.12, 0.15 * bulk);
    if (o.scarf) { const sm = L({ map: npcWool(npcHex(o.scarf)) }); put(body, new THREE.TorusGeometry(0.1, 0.05, 5, 8), sm, 0, 0.29, 0.01, Math.PI / 2).scale.y = 0.85; put(body, new THREE.BoxGeometry(0.08, 0.3, 0.03), sm, 0.06, 0.12, 0.15, 0.1, 0, 0.08); }
    else put(body, new THREE.TorusGeometry(0.11, 0.045, 5, 8), L({ map: npcFur('#6a5c4c') }), 0, 0.27, 0, Math.PI / 2).scale.y = 0.85;   // Kragen
    const arms = []; for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * (o.fat ? 0.29 : o.fem ? 0.22 : 0.25 * bulk), 1.43, 0.02); g.add(a); arms.push(a);
      const sp = new THREE.Group(); sp.rotation.z = sx * (o.fat ? 0.16 : 0.1); a.add(sp); const aw = o.fat ? 1.3 : o.fem ? 0.82 : 1; put(sp, new THREE.CylinderGeometry(0.07 * aw, 0.062 * aw, 0.34, 6), coat, 0, -0.17, 0);
      const f = new THREE.Group(); f.position.y = -0.34; f.rotation.x = -0.25; sp.add(f); put(f, new THREE.CylinderGeometry(0.06 * aw, 0.05 * aw, 0.3, 6), coat, 0, -0.15, 0); put(f, new THREE.BoxGeometry(0.08 * (o.fem ? 0.8 : aw > 1 ? 1.15 : 1), 0.11, 0.06), glove, 0, -0.34, 0.01); a.userData.f = f; }
    if (o.skirt) { const sk = put(g, new THREE.CylinderGeometry(0.18 * bulk, 0.27, 0.52, 8), L({ map: npcWool(npcHex(o.skirt)) }), 0, 0.74, 0); sk.scale.z = 0.78; g.userData.skirt = sk; }
    if (o.apron) { const am = L({ color: new THREE.Color(npcHex(o.apron)) }); put(g, new THREE.BoxGeometry(0.34, 0.5, 0.02), am, 0, 0.74, (o.fem ? 0.2 : 0.22), -0.08, 0, 0); put(body, new THREE.BoxGeometry(0.16, 0.18, 0.02), am, 0, -0.14, (o.fem ? 0.108 : 0.14)); put(body, new THREE.BoxGeometry(0.34, 0.03, 0.03), am, 0, -0.24, (o.fem ? 0.1 : 0.14)); }
    if (o.prop === 'knit') { const f = arms[0].userData.f; put(f, new THREE.SphereGeometry(0.06, 6, 5), L({ map: npcWool(npcHex(0xc8a040)) }), 0.04, -0.38, 0.1); for (const a of [-0.3, 0.3]) put(f, new THREE.CylinderGeometry(0.006, 0.006, 0.26, 4), L({ color: 0xd8d0c0 }), 0.02, -0.36, 0.08, 0.9, 0, a); }
    if (o.prop === 'flame') { const fl = new THREE.Group(); fl.position.set(0.02, -0.44, 0.06); arms[0].userData.f.add(fl); const a1 = Models.glowSprite(0xff7a2a, 0.42), a2 = Models.glowSprite(0xffd890, 0.16); a2.position.y = 0.02; fl.add(a1, a2); fl.userData.base = fl.position.clone(); g.userData.flame = fl; }
    if (o.prop === 'mug') { const mg = L({ color: 0xe8e0d0 }); put(arms[0].userData.f, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 8), mg, 0.02, -0.38, 0.07); }
    if (o.prop === 'clip') put(arms[0].userData.f, new THREE.BoxGeometry(0.18, 0.24, 0.02), L({ color: 0x7a6448 }), 0.02, -0.36, 0.08, -0.4, 0, 0);
    put(g, new THREE.CylinderGeometry(o.fem ? 0.042 : o.fat ? 0.075 : 0.055, o.fem ? 0.048 : o.fat ? 0.085 : 0.06, 0.1, 6), skin, 0, 1.57, 0.02);
    const head = new THREE.Group(); head.position.set(0, 1.7, 0.05); g.add(head);
    const hs = new THREE.Group(); hs.rotation.x = 0.06; if (child) hs.scale.setScalar(1.25); else if (o.fat) hs.scale.setScalar(1.12); else if (o.pretty) hs.scale.setScalar(1.06); head.add(hs);
    put(hs, new THREE.SphereGeometry(0.115, 10, 8), L({ map: npcFace(face) })).scale.set(o.pretty ? 0.86 : o.fat ? 1.02 : 0.92, o.pretty ? 1.08 : 1.12, o.pretty ? 0.96 : 1);
    if (o.fat) { put(hs, new THREE.SphereGeometry(0.09, 8, 6), skin, 0, -0.085, 0.02).scale.set(1.15, 0.72, 1.05); put(hs, new THREE.SphereGeometry(0.034, 7, 5), L({ color: skinC.clone().lerp(new THREE.Color(0xc0605a), 0.35) }), 0, -0.01, 0.112); }
    else put(hs, new THREE.BoxGeometry(o.pretty ? 0.02 : 0.03, o.pretty ? 0.035 : 0.045, o.pretty ? 0.022 : 0.03), skin, 0, -0.005, 0.105, 0.3, 0, 0);
    for (const sx of [-1, 1]) put(hs, new THREE.BoxGeometry(0.02, o.fat ? 0.05 : 0.04, o.fat ? 0.04 : 0.03), skin, sx * (o.fat ? 0.112 : o.pretty ? 0.097 : 0.105), 0, 0);
    if (o.pretty) for (const sx of [-1, 1]) put(hs, new THREE.SphereGeometry(0.009, 5, 4), L({ color: 0xe8c060, emissive: 0x4a3010 }), sx * 0.1, -0.035, 0);
    if (o.glasses) { const gm = L({ color: 0x3a3028 }); for (const sx of [-1, 1]) put(hs, new THREE.TorusGeometry(0.028, 0.004, 4, 10), gm, sx * 0.045, 0.012, 0.118); put(hs, new THREE.BoxGeometry(0.03, 0.005, 0.005), gm, 0, 0.016, 0.12); }
    if (o.mous) { const bm = L({ map: npcWool(hairH) }); put(hs, new THREE.BoxGeometry(0.12, 0.07, 0.05), bm, 0, -0.105, 0.075, 0.25, 0, 0); put(hs, new THREE.BoxGeometry(0.07, 0.04, 0.04), bm, 0, -0.145, 0.07, 0.35, 0, 0); }
    if (o.hat) { const hc = npcHex(o.hat), hm = L({ map: npcWool(hc) });
      if (o.hat === o.coat || R() > 0.5) { const fm = L({ map: npcFur('#5a4c3e') });   // Fellmütze mit Ohrenklappen
        put(hs, new THREE.SphereGeometry(0.128, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), hm, 0, 0.04, -0.005).scale.set(0.95, 1.05, 1.02);
        put(hs, new THREE.CylinderGeometry(0.132, 0.132, 0.05, 8, 1, true), fm, 0, 0.075, 0).scale.z = 1.04;
        for (const sx of [-1, 1]) put(hs, new THREE.BoxGeometry(0.035, 0.11, 0.09), fm, sx * 0.118, -0.03, -0.005, 0, 0, sx * 0.12); }
      else { put(hs, new THREE.SphereGeometry(0.126, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), hm, 0, 0.04, -0.005).scale.set(0.96, 1.1, 1.02);   // Strickmütze
        put(hs, new THREE.CylinderGeometry(0.128, 0.13, 0.04, 8), hm, 0, 0.06, 0); } }
    else { const hm = L({ map: npcWool(hairH, 3) }); const hr = put(hs, new THREE.SphereGeometry(0.122, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), hm, 0, 0.012, -0.012); hr.scale.set(0.96, 1.12, 1.02); hr.rotation.x = -0.35;
      if (o.hlen === 'long') {   // volles, langes Haar: Volumen am Oberkopf, weich fallend über die Schultern, seitlicher Pony
        put(hs, new THREE.SphereGeometry(0.11, 9, 7), hm, 0, 0.05, -0.05).scale.set(1.08, 0.95, 1.05);
        const bk = put(hs, new THREE.CylinderGeometry(0.125, 0.15, 0.46, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9), hm, 0, -0.19, -0.015); bk.scale.z = 0.8;
        put(hs, new THREE.SphereGeometry(0.1, 8, 6), hm, 0, -0.38, -0.05).scale.set(1.35, 0.5, 0.75);
        for (const sx of [-1, 1]) { put(hs, new THREE.BoxGeometry(0.045, 0.34, 0.07), hm, sx * 0.112, -0.14, 0.02, 0.08, 0, -sx * 0.05); put(hs, new THREE.SphereGeometry(0.04, 6, 5), hm, sx * 0.11, -0.31, 0.05).scale.set(0.9, 1.4, 1); }
        put(hs, new THREE.SphereGeometry(0.018, 6, 5), L({ color: 0xffb040, emissive: 0x5a2a00 }), -0.095, 0.06, 0.05); }
      if (o.hlen === 'bun') { put(hs, new THREE.SphereGeometry(0.065, 7, 5), hm, 0, 0.05, -0.125); for (const sx of [-1, 1]) put(hs, new THREE.BoxGeometry(0.03, 0.1, 0.08), hm, sx * 0.112, -0.02, -0.01); } }
    g.scale.setScalar(k); g.userData = Object.assign(g.userData, { arms, legs, head, body, trait: o.trait }); return g;
  }
  function npcSit(g, y) {   // Oberschenkel waagrecht, Unterschenkel senkrecht, Hände auf den Lehnen; y = Sitzhöhe
    const u = g.userData; for (const lg of u.legs) { lg.rotation.x = -1.5; if (lg.userData.knee) lg.userData.knee.rotation.x = 1.5; }
    g.userData.sitDy = (y || 0.55) - 0.92; for (const a of u.arms) { a.rotation.x = -0.55; }
    if (u.skirt) { u.skirt.rotation.x = -1.2; u.skirt.position.set(0, 0.9, 0.2); u.skirt.scale.set(1.05, 0.95, 0.7); }
  }
  function npcAnim(n, dt, talk) {   // leises Atmen, Kopfdrehen, Gesten beim Reden
    const u = n.g.userData, t = T + n.ph; u.body.scale.y = 1 + Math.sin(t * 1.7) * 0.012;
    u.arms[1].rotation.x = talk ? -0.5 + Math.sin(t * 4.2) * 0.45 : Math.sin(t * 0.9) * 0.05; u.arms[1].rotation.z = talk ? 0.25 : 0;
    u.arms[0].rotation.x = talk ? -0.25 + Math.sin(t * 3.1 + 1) * 0.2 : -0.1;
    if (u.sitDy !== undefined) { u.arms[0].rotation.x = -0.6; if (!talk) u.arms[1].rotation.x = -0.55 + Math.sin(t * 0.9) * 0.04; }
    u.head.rotation.y = talk ? Math.sin(t * 1.3) * 0.15 : Math.sin(t * 0.37) * 0.5; u.head.rotation.x = talk ? Math.sin(t * 5) * 0.04 : 0;
    const A0 = u.arms[0], F0 = A0.userData.f, A1 = u.arms[1], F1 = A1.userData.f; F0.rotation.x = -0.25; F1.rotation.x = -0.25;
    if (u.trait === 'sip') {   // Trinken: Tasse ruhig heben, kurz ansetzen (zwei kleine Schlucke, Kopf leicht zurück), zufrieden absetzen; beim Reden bleibt sie vor dem Bauch
      const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, c = (t + (n.ph || 0) * 3) % 9;
      const up = talk ? 0 : c < 1.1 ? sm(c / 1.1) : c < 2.6 ? 1 : c < 3.6 ? 1 - sm((c - 2.6) / 1.0) : 0, sipB = c > 1.1 && c < 2.6 && !talk ? Math.sin((c - 1.1) / 1.5 * Math.PI * 2) * 0.5 + 0.5 : 0;
      const rA = u.sitDy === undefined ? -0.42 : -0.6, rF = u.sitDy === undefined ? -1.05 : -0.9;
      A0.rotation.x = rA + (-1.5 - rA) * up - sipB * 0.04; A0.rotation.z = 0.48 * up; F0.rotation.x = rF + (-2.25 - rF) * up - sipB * 0.1;
      if (up > 0) { u.head.rotation.x = -0.2 * up - sipB * 0.06; u.head.rotation.y *= 1 - up; }
      if (c > 3.6 && c < 4.4 && !talk) u.body.scale.y = 1 + Math.sin((c - 3.6) / 0.8 * Math.PI) * 0.025;   // zufriedenes Seufzen
      else u.body.scale.y = 1 + Math.sin(t * 1.4) * 0.018; }
    if (u.trait === 'knit' && !talk) { for (const [A, F, ph] of [[A0, F0, 0], [A1, F1, 1.6]]) { A.rotation.x = -0.75; A.rotation.z = 0; F.rotation.x = -0.9 + Math.sin(t * 7 + ph) * 0.14; } u.head.rotation.x = 0.28; u.head.rotation.y = Math.sin(t * 0.3) * 0.12; }
    if (u.trait === 'chin' && !talk) { A1.rotation.x = -1.05; A1.rotation.z = 0.05; F1.rotation.x = -1.75; u.head.rotation.x = 0.3; u.head.rotation.y = Math.sin(t * 0.2) * 0.1; }
    if (u.flame) { const fl = u.flame, b = fl.userData.base, c = t % 6, toss = c > 4.6 ? Math.sin((c - 4.6) / 1.4 * Math.PI) : 0;   // kleines Feuerspiel: hüpft in der Hand, wird hochgeworfen, gefangen
      A0.rotation.x = talk ? -0.55 : -0.5; F0.rotation.x = -1.25; fl.position.set(b.x + Math.sin(t * 2.3) * 0.02, b.y + 0.04 + toss * 0.32 + Math.sin(t * 6) * 0.01, b.z);
      const sc = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3) * 0.08; fl.scale.setScalar(sc * (1 + toss * 0.3)); if (!talk) u.head.rotation.x = 0.22 + toss * -0.3; }
  }
  // Gesprächsfenster: Zeile + Antworten (Maus oder Zahlen 1-4)
  const dlg = { open: false, el: null, opts: [] };
  function dlgShow(who, text, opts) {
    if (!dlg.el) { const d = document.createElement('div'); d.id = 'npcBox'; document.body.appendChild(d); dlg.el = d;
      d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) dlgPick(+b.dataset.i); else if (dlg.step === 0) dlgNext(); }); }
    dlg.open = true; dlg.opts = opts || [{ t: 'Goodbye.', f: null }]; foot.menu = true; unlockPtr();
    // Erst nur die Zeile: sie bleibt stehen, bis man mit Space weitergeht. Dann kommen die Antworten.
    dlg.step = 0; dlg.who = who; dlg.text = text; dlgDraw();
    dlg.el.style.display = 'block';
  }
  function dlgDraw() {
    const only = dlg.opts.length === 1 && !dlg.opts[0].f;   // nur 'Goodbye.': Space schließt
    dlg.el.innerHTML = '<div class="who">' + dlg.who + '</div><div class="ln">' + dlg.text + '</div>' + (dlg.step === 0
      ? '<div class="nx">SPACE \u25b8 ' + (only ? 'end' : 'continue') + '</div>'
      : dlg.opts.map((q, i) => '<button data-i="' + i + '"' + (q.off ? ' disabled' : '') + '>' + (i + 1) + '. ' + q.t + '</button>').join(''));
  }
  function dlgNext() { if (dlg.step === 0) { const only = dlg.opts.length === 1 && !dlg.opts[0].f; Snd.click(); if (only) dlgClose(); else { dlg.step = 1; dlgDraw(); } } }
  function dlgClose() { dlg.open = false; if (dlg.el) dlg.el.style.display = 'none'; foot.menu = false; lockPtr(); }
  function dlgPick(i) { const q = dlg.opts[i]; if (!q || q.off) return; Snd.click(); if (q.f) q.f(); else dlgClose(); }
  addEventListener('keydown', (e) => { if (navTyping(e)) return; if (e.repeat || dlg.open) return; if (e.code === 'KeyL' && iceTap()) { e.stopImmediatePropagation(); return; } if (e.code === 'KeyE' && foot.on && !foot.menu && aaNear() && aaDoor()) e.stopImmediatePropagation(); }, true);
  addEventListener('keydown', (e) => { if (navTyping(e)) return; if (!dlg.open) return; if (e.code === 'Escape') { dlgClose(); e.stopPropagation(); } if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (dlg.step === 0) dlgNext(); return; } const m = /^Digit([1-9])$/.exec(e.code); if (m && dlg.step === 0) { dlg.step = 1; dlgDraw(); } if (m) { dlgPick(+m[1] - 1); e.stopPropagation(); } }, true);

  /* ---------- Dex Marlow: verkauft an jedem Flughafen den Wagen für die Gegend ---------- */
  const MARLOW = { coat: 0xb8862c, plaid: true, pants: 0x3a3028, hair: 0x15110e, tie: 0xc8302a, mous: true, belly: true, prop: 'clip', skin: 0xdcae8c };
  const MARLOW_HI = ['Well, well. A pilot with cold hands and nowhere to go. Dex Marlow, Marlow Motor Club. Every airfield, one car, keys always warm.',
    'You again! My favourite customer. Do not tell the others, they think they are my favourite.',
    'Ah, the sky person. Listen. Down there, past the fence, there are towns. Real ones. You cannot see them from up there, not properly.',
    'Dex Marlow, at your service, and at your wallet\'s service too, if it is feeling generous.'];
  const MARLOW_BYE = ['Drive safe. Or drive fast. One of those.', 'Bring her back with the same number of doors.', 'If anyone asks, you never met me. Unless they want a car.'];
  const RENT_DAY = 45, RENT_CLUB = 380;
  const rentOK = (ap) => !!(save.club || (save.rent && save.rent[ap.id] && Date.now() - save.rent[ap.id] < 36e5 * 2));
  function marlowTalk(ap) {
    save.marlowN = (save.marlowN || 0) + 1; const first = save.marlowN === 1, W = 'DEX MARLOW';
    const cv = convo(W, { id: 'marlow', bye: () => { dlgClose(); say(bagPick('mbye', MARLOW_BYE), W, 3.5); }, hub: ['What else can Dex do for you?', 'Ask away. Questions are free. Almost nothing else is.'],
      extra: (hub) => [...(rentOK(ap) ? [{ t: 'I would like the car.', f: () => { dlgClose(); rentSpawn(ap, true); } }] : [
        { t: 'A car for the afternoon. (● ' + RENT_DAY + ')', off: save.coins < RENT_DAY, f: () => { save.coins -= RENT_DAY; updateCoins(); Snd.coin(); save.rent = save.rent || {}; save.rent[ap.id] = Date.now(); persist(); dlgShow(W, 'Two hours, give or take. I am generous with the take. She is parked by the hangar, the blue one. Well. It was blue.', [{ t: 'Thanks, Dex.', f: () => { dlgClose(); rentSpawn(ap, true); } }]); } },
        { t: 'The Motor Club card. Every airfield, forever. (● ' + RENT_CLUB + ')', off: save.coins < RENT_CLUB, f: () => { save.coins -= RENT_CLUB; save.club = 1; updateCoins(); Snd.coin(); persist(); dlgShow(W, 'A woman of taste. A man of taste. A person of taste! Here is your card. It is laminated. I laminate them myself, at night.', [{ t: 'Where is the car?', f: () => { dlgClose(); rentSpawn(ap, true); } }]); } }]),
        { t: 'Anything for the cold nights?', f: () => marlowGuns(() => hub()) }],
      topics: {
        drive: { root: true, rep: true, q: 'Where would I even drive?', a: () => 'Everywhere is somewhere. There is ' + nearbyHint(ap) + '. People live there, believe it or not. They have soup. They have stories. Some of them even pay their debts.', then: ['people'] },
        people: { q: 'What kind of people live out there?', a: 'The kind who stayed. Stubborn, warm, and very suspicious of anyone who arrives with a smile. So, not me. Bring them something, a letter, a bit of news. Out here that is worth more than coin.', then: [] },
        safe: { root: true, q: 'Is the car... safe?', a: 'Safe? She has a heater, four tyres and a blanket in the back. If the heater stops, use the blanket. If the blanket stops, come back to me, I will want to see that.', then: ['blanket'] },
        blanket: { q: 'Why is there a blanket in a rental car?', a: 'Because a man once broke down on the north road and sat in my car for nine hours waiting for the plough. He came back and said: Dex, put a blanket in. So I did. Best business advice I ever got. He never paid for the nine hours, mind you.', then: [] },
        dex: { root: true, q: 'How did you end up renting cars, Dex?', a: 'I sold them, before the war. Lovely showroom, lights, a plant in the corner. Then nobody could buy anything any more, but everyone still needed to get somewhere. So now I lend them. ... It is the same job with worse lighting. I like it more, honestly. People come back.', then: ['back'] },
        back: { q: 'People come back?', a: 'With the car, mostly. With a story, always. I have a notebook of them. The widow who drove to the coast to see the sea frozen. The boy who drove his grandfather to the old farm. ... Do not tell anyone Dex Marlow keeps a notebook. It is bad for my reputation.', then: [] },
      } });
    cv.hub(first ? MARLOW_HI[0] : bagPick('mhi', MARLOW_HI.slice(1)));
  }

  function nearbyHint(ap) { const out = []; for (const S of World.SITES) { const d = Math.hypot(S.x - ap.x, S.z - ap.z); if (d < 9000) out.push([d, S.name]); } for (const t of World.TOWNS || []) { const d = Math.hypot(t.x - ap.x, t.z - ap.z); if (d < 9000 && t.name) out.push([d, t.name]); }
    out.sort((a, b) => a[0] - b[0]); return out.length ? out.slice(0, 2).map((q) => q[1] + ', ' + (q[0] / 1000).toFixed(1) + ' kilometres out').join(', and ') : 'a road that goes north, and a road that goes south'; }
  const apNpc = { ap: null, list: [] };
  function apNpcSync(A) {   // Figuren am Flughafen erzeugen, wenn man dort zu Fuß ist
    const ap = A && !A.ap.own && !A.ap.mimic ? A.ap : null; if (apNpc.ap === ap) return;
    for (const n of apNpc.list) scene.remove(n.g); apNpc.list = []; apNpc.ap = ap; if (!ap || !A.halls.length) return;
    const h = A.halls[0], N = h.S.nookAt, g = npcMesh(MARLOW);
    let lx = h.x + h.S.w / 2 + 5, lz = (h.doorZ !== undefined ? h.doorZ : h.z - h.S.d / 2) - 4, ry = Math.PI;
    if (N) { lx = h.x + N[0]; lz = h.z + N[1]; ry = N[2]; npcSit(g, 0.5); }   // in seiner Ecke im Sessel
    const [wx, wz] = apW(ap, lx, lz); g.position.set(wx, ap.h + 0.12 + (g.userData.sitDy || 0), wz); g.rotation.y = ap.ang + ry; scene.add(g);
    apNpc.list.push({ id: 'marlow', g, lx, lz, ry, sit: !!N, ph: Math.random() * 9, name: 'DEX MARLOW' });
    // Stillhaven: der alte Controller oben im Tower
    if (ap.id === '0,0') stillNpcs(ap);
  }
  // Stillhaven: Arthur oben im Tower, manchmal Elisabeth, Rebecca und drei Gäste im Café
  function stillNpcs(ap) {
    const add = (look, lx, lz, ry, o) => { const m = npcMesh(look); if (o.sit) npcSit(m, 0.5); const [wx, wz] = apW(ap, lx, lz); m.position.set(wx, ap.h + (o.y || 0) + (o.sit ? 0.02 + (m.userData.sitDy || 0) : 0.08), wz); m.rotation.y = ap.ang + ry; scene.add(m);
      const n = Object.assign({ g: m, lx, lz, ry, ph: Math.random() * 9 }, o); apNpc.list.push(n); return n; };
    const T2 = Hangars.TOWER; if (T2) { add(ARTHUR, T2.x + T2.npc[0], T2.z + T2.npc[1], T2.npc[2], { id: 'tower', y: T2.y, sit: true, name: 'ARTHUR McMURRAY', label: 'talk to Arthur' });
      apNpc.eliz = window.__elizForce !== undefined ? window.__elizForce : Math.random() < 0.3;
      if (apNpc.eliz) add(ELIZ, T2.x - 3.55, T2.z + 3.32, Math.PI * 0.8, { id: 'eliz', y: T2.y, sit: true, name: 'ELISABETH McMURRAY', label: 'talk to Elisabeth' }); }
    const C = Hangars.CAFE; if (C && C.reb) { const rl = new THREE.PointLight(0xffc890, 0.9, 5); const [rx, rz] = apW(ap, C.x - C.reb[0] + 1.2, C.z - C.reb[1]); rl.position.set(rx, ap.h + 2.2, rz); scene.add(rl); apNpc.list.push({ id: 'light', g: rl, lx: 1e6, lz: 1e6, ph: 0, fake: true });
      add(REBECCA, C.x - C.reb[0], C.z - C.reb[1], Math.PI / 2, { id: 'rebecca', name: 'REBECCA', label: 'talk to Rebecca' });
      for (const q of C.guests) { const G = CAFE_GUESTS[q[3]]; add(G.look, C.x - q[0], C.z - q[1], q[2] + Math.PI, { id: 'guest', sit: true, name: G.name, label: 'talk to ' + G.title, G }); } }
  }
  /* ---------- Arthur McMurray, Tower Stillhaven: alt, rund, freundlich; vierzig Jahre dort oben, schon vor dem Krieg ---------- */
  const ARTHUR = { coat: 0x7a6248, pants: 0x3a3a40, hair: 0xd8d4cc, scarf: 0x8a2a22, mous: true, fat: true, jolly: true, glasses: true, bare: true, prop: 'mug', trait: 'sip', skin: 0xecc0a0 };
  const ELIZ = { fem: true, hlen: 'bun', coat: 0x7a4a5e, scarf: 0xc8a040, skirt: 0x4a3a40, pants: 0x3a3438, hair: 0xe0dcd4, skin: 0xecc4ac, prop: 'knit', trait: 'knit', glasses: true, bare: true, eyeC: 0x4a6a8a };
  const REBECCA = { fem: true, pretty: true, freck: true, hlen: 'long', coat: 0x7a2a34, apron: 0xefe6d6, skirt: 0x3a2a2e, pants: 0x2a2226, hair: 0xb0441e, skin: 0xf4d8c4, eyeC: 0x3a8a5a, bare: true, prop: 'flame' };
  const CAFE_GUESTS = {
    pilot: { name: 'A PILOT', title: 'the pilot with the coffee', look: { coat: 0x5a3a24, scarf: 0xc8c0b0, hair: 0x2a1a10, pants: 0x2a2e34, skin: 0xd8a888, prop: 'mug', trait: 'sip', bare: true },
      lines: ['Fourth coffee. Do not tell Rebecca, she cuts me off after four. Says my hands shake on the radio. They do not. Much.', 'Flew the coast road this morning. Nothing but white and the odd lighthouse. Then you come in here and it smells of apples. Makes a person sentimental.'] },
    mech: { name: 'AN OLD MECHANIC', title: 'the old mechanic', look: { coat: 0x3a4a5a, hat: 0x3a4a5a, hair: 0x9a9a9a, pants: 0x2a2a30, belly: true, mous: true, prop: 'clip', skin: 0xd8b098 },
      lines: ['The paper is from last month. The news is still new to me, so it counts.', 'Thirty years turning spanners on this field. Arthur up there, me down here. Between us we have kept more old crates flying than the factories ever built.'] },
    tea: { name: 'A WOMAN WITH TEA', title: 'the woman with the tea', look: { fem: true, hlen: 'bun', coat: 0x7a5a6a, skirt: 0x4a3a44, hair: 0x6a4a2a, pants: 0x3a3438, skin: 0xe0b89c, prop: 'mug', trait: 'sip', bare: true },
      lines: ['I come for the fire and stay for the cake. And the quiet. Mostly the quiet.', 'My husband flies the mail to Saltmere. I sit here until I hear his engine. Rebecca always knows before I do. She says she can feel the warm of it.'] } };
  const ARTHUR_HI = ['Come in, come in, mind the hatch. Arthur McMurray. Forty years in this glass box, and I would not trade one night of it. Stay a while, if you like. Sit anywhere, the chairs do not bite. Well. The green one squeaks.',
    'Ah, the pilot. Sit, sit, stay as long as you like. The kettle is always on.', 'You again. Good. Nobody climbs forty-four stairs just to be polite. Stay a bit. Tea? It is always tea.',
    'Shut the hatch behind you, the warm runs down those stairs like a cat. There. Pull up a chair.', 'Look at that snow. Nothing will fly for an hour. Perfect weather for company. And cards.'];
  const ARTHUR_BYE = ['Mind the stairs. Forty-four of them. I have counted every night for forty years and they have never once been forty-five.', 'Go on then. I will keep a light on for you.', 'Fly slow over the fence.', 'Come back when it snows. I talk better when it snows.'];
  const ARTHUR_TS = { play: ['Ha!', 'Forty years of night shifts, pilot.', 'Hm. Hm hm hm.', 'Mind the stove, it is getting warm in here.'], win: ['Forty years of practice. You never stood a chance.', 'Another hand? I will go easy on you. I will not, but I will say I will.'],
    lose: ['Well played! Elisabeth will never believe it.', 'Beaten fair and square. I will pretend that was the plan.'], caught: ['Oh, drat.', 'You saw that? Sharp eyes. Pilot eyes.'], catch: ['Ah-ah! You forgot to call it. Two, please.', 'You have to say TOWER, pilot. Two cards.'], take: ['Oof.', 'Cruel. Very cruel.'] };
  const ELIZ_TS = { play: ['There we are.', 'Oh, dear. Sorry, Arthur.', 'Do not look at my cards, Arthur McMurray.'], win: ['Forty-three years married to a cheat. I learned a thing or two.', 'There. Now put the kettle on, the both of you.'],
    lose: ['Well done, dear. Have a biscuit.'], caught: ['Oh! I was going to say it.', 'Fine, fine. Two.'], catch: ['You did not say it, dear. Two cards.'], take: ['Arthur!', 'Oh, you wretch.'] };
  function tsScore() { const T = save.ts || {}; return 'hands won · you ' + (T.w || 0) + ' · the McMurrays ' + (T.l || 0); }
  function tsPlay(withEliz) {
    dlgClose(); unlockPtr(); const A = foot.A; if (A && Hangars.TOWER && !foot.sitting) { const T2 = Hangars.TOWER; seatAt(A.ap, [T2.x + 3.45, T2.z - 1.0], [T2.x + 4.5, T2.z - 1.0], T2.y); }
    const pl = [{ name: 'ARTHUR', lines: ARTHUR_TS }]; if (withEliz) pl.push({ name: 'ELISABETH', lines: ELIZ_TS });
    foot.menu = true;
    TableGames.stacks({ players: pl, stack: !!save.tsStack, score: tsScore, sfx: (k) => { if (k === 'win') Snd.coin(); else if (k === 'call') Snd.ping(); else Snd.click(); },
      onEnd: (w) => { save.ts = save.ts || {}; if (w === 0) save.ts.w = (save.ts.w || 0) + 1; else save.ts.l = (save.ts.l || 0) + 1; persist(); },
      onQuit: () => { foot.menu = false; say(bagPick('tsbye', ['Arthur gathers the cards with the care of a man folding a flag. "Same time next snowfall."', 'The cards go back in their tin. The tin says BISCUITS. It has not held biscuits since before the war.', '"Good game," says Arthur, and means it.']), '', 5); } });
  }
  /* ================= Gesprächsstränge =================
     Ein Gespräch ist ein Netz aus Themen. Nach jeder Antwort bietet die Figur die Fragen an, die sich aus dem Gesagten ergeben
     (then), dazu "etwas anderes fragen" und "Auf Wiedersehen". Ein Thema kann in einen anderen Strang führen. Gehörte Themen
     bleiben gespeichert (save.cv[id]); Fäden, die man angefangen und nicht zu Ende geführt hat, tauchen beim nächsten Mal wieder auf.
     Themen: { q: Frage, a: Antwort (Text, Seitenliste oder Funktion), then: [Folgethemen], root: von Anfang an offen,
               need: () => bool, rep: wiederholbar, act: () => {}, opts: (hub) => [zusätzliche Antworten] } */
  function convo(W, C) {
    save.cv = save.cv || {}; const H = save.cv[C.id] = save.cv[C.id] || {}, T = C.topics;
    for (const k in T) for (const n of T[k].then || []) if (T[n] && !T[n].root && !T[n].from) T[n].from = k;
    const can = (k) => { const t = T[k]; return !!t && (!t.need || t.need()) && (t.rep || !H[k]); };
    const open = (k) => can(k) && (T[k].root || (T[k].from && H[T[k].from]));
    const opt = (k) => ({ t: typeof T[k].q === 'function' ? T[k].q() : T[k].q, f: () => go(k) });
    const bye = { t: C.byeT || 'Goodbye.', f: () => (C.bye ? C.bye() : dlgClose()) };
    const hubOpts = () => Object.keys(T).filter(open).sort((a, b) => (T[a].rep ? 1 : 0) - (T[b].rep ? 1 : 0)).slice(0, 7).map(opt).concat(C.extra ? C.extra(hub) : [], [bye]);
    const pages = (list, end) => { let i = 0; const nx = () => { if (i === list.length - 1) end(list[i]); else dlgShow(W, list[i], [{ t: ['Mm-hm.', 'Go on.', 'And then?', 'Really?'][i % 4], f: () => { i++; nx(); } }]); }; nx(); };
    function hub(line) { const L = line || (typeof C.hub === 'function' ? C.hub() : bagPick('cvhub' + C.id, C.hub)); if (Array.isArray(L)) pages(L, (last) => dlgShow(W, last, hubOpts())); else dlgShow(W, L, hubOpts()); }
    function go(k) {
      const t = T[k], was = !!H[k]; H[k] = 1; persist(); if (t.act) t.act();
      const a = typeof t.a === 'function' ? t.a(was) : t.a;
      const next = (t.then || []).filter(can).filter((n) => !T[n].rep || !H[n]).map(opt), more = t.opts ? t.opts(hub) : [];
      const other = Object.keys(T).some((q) => q !== k && open(q) && !(t.then || []).includes(q)) || (C.extra && C.extra(hub).length);
      const end = (last) => dlgShow(W, last, next.concat(more, other ? [{ t: next.length ? 'Something else.' : 'Can I ask you something else?', f: () => hub() }] : [], [bye]));
      if (Array.isArray(a)) pages(a, end); else end(a);
    }
    return { hub, go, H, pages };
  }
  const obs = (t) => '<i style="opacity:.7">' + t + '</i><br><br>';

  // Arthur erzählt von selbst: beim ersten Besuch ein langer, gemütlicher Redeschwall; danach jedes Mal eine Neuigkeit (oft über Rebecca)
  const ARTHUR_NEWS = [
    'Rebecca was up here an hour ago, bless her. Climbed all forty-four stairs with a slice of apple cake and would not take a coin for it. I told her she spoils me. She said somebody has to. I ate it before she reached the bottom step.',
    'Did you go by the cafe yet? Rebecca has started doing a cinnamon thing with the apples. I do not know what it is. I suspect a little magic. I have decided not to ask, in case she stops.',
    'The plough broke down on Tuesday, so Rebecca went out and melted the runway clear. Fire, right out of her hands, a long orange line down the middle in the dark. I counted her down on the radio like a flight. "Rebecca, cleared for the runway." She laughed so hard she had to sit down in the snow.',
    'Rebecca asked me the other night if people here still mind where she is from. I told her the truth: some did, once. Then they ate her cake. Nobody stays cross with a person who makes cake like that.',
    'Elisabeth sent me up with four sandwiches tonight. Four. For one man. I have eaten three. Do not tell her. Or do, she will be pleased.',
    'Our Thomas fixed the heater in the cafe last week. Rebecca paid him in pie. He pretended not to care, but he came home whistling. First time in a long while.',
    'Forty years, and the snow still surprises me. Every night it is a little bit different. You would think a man would get bored. I never have. Not once.'];
  const ARTHUR_ELNEWS = [
    'She came up with the soup and stayed for the view. She always says she is only staying ten minutes. That was three hours ago.',
    'We were just arguing about the biscuits. She says they are for the pilots. I say I am a pilot at heart. She says my heart is mostly biscuits.',
    'She knits me a new scarf every winter. I have forty of them. Do not tell her I know the count, she thinks she has made about twelve.'];
  function towerTalk() {
    save.arthurN = (save.arthurN || 0) + 1; const first = save.arthurN === 1, M = save.mcm = save.mcm || {}, el = !!apNpc.eliz, W = 'ARTHUR McMURRAY';
    const bye = () => { dlgClose(); say(el ? bagPick('hbyeE', ['Mind the stairs, pilot! Elisabeth, wave. She is waving.', 'Go on then. We will keep the kettle on, the two of us.', 'Come back soon. She likes you. I can tell, she gave you the good biscuit.']) : bagPick('hbye', ARTHUR_BYE), W, 4); };
    const deal = [{ t: 'Deal me in.', f: () => tsPlay(el) }, { t: save.tsStack ? 'Let us play without stacking +2 and +4.' : 'Can we stack +2 and +4, like at home?', f: () => { save.tsStack = !save.tsStack; persist(); dlgShow(W, save.tsStack ? 'Stacking! A rebel. Fine, fine, house rules: a +2 on a +2, a +4 on anything drawing.' : 'By the book, then. A +2 hits the next one straight away.', [{ t: 'Deal me in.', f: () => tsPlay(el) }, { t: 'Maybe later.', f: () => cv.hub() }]); } }];
    const cv = convo(W, { id: 'arthur', bye, byeT: el ? 'Goodbye, you two.' : 'Thank you. I should go.',
      hub: el ? ['Go on, ask us anything. Between the two of us we know everything that ever happened in Stillhaven. She knows the true version.', 'What else? Elisabeth, stop shaking your head, I have not even started.']
        : ['What else? Ask me anything. I have all night. Well. I have until the plough comes at six.', 'Go on, then. I could talk till the kettle boils twice.', 'Ask away. The radio is quiet, and I am not.'],
      extra: () => [{ t: el ? 'Shall we all play Towerstacks?' : 'Fancy a game of cards?', f: () => dlgShow(W, el ? 'Three at the table! Now that is a proper game. Elisabeth, do not give me that look, you love it. Colour or number, wilds go on anything, and you shout TOWER when you are down to one. I will deal.' : 'Oh, you have made an old man happy. Towerstacks, with a deck older than the runway lights. Colour or number, wilds go on anything, and you shout TOWER when you are down to one. Sit, sit. I will deal.', deal) }],
      topics: {
        cake: { root: true, need: () => M.cake === 1, q: 'Rebecca sent you a slice of cake.', act: () => { M.cake = 2; persist(); Snd.ping(); }, a: () => 'Rebecca\'s apple cake! And still warm, too. You are a good soul, climbing all those stairs with cake. ' + (el ? 'Elisabeth, do not look at me like that, there is enough for two. ... There is enough for one and a half.' : 'I will save half for Elisabeth. I will not, but I will mean to, and that counts.') + ' Did she say anything about me? She always says something about me.', then: ['rebSaid', 'reb'] },
        rebSaid: { q: 'She said you count the stairs.', a: 'Forty-four! Every night. It is not madness, it is bookkeeping. The night I count forty-three, I will know I have shrunk, and I will retire. ... Not before.', then: ['retire'] },
        retire: { q: 'Will you ever retire?', a: 'Elisabeth asks me that every spring. I tell her: when the pilots stop calling. They never stop calling. So. ... Maybe when my knees write me a letter. They are drafting it now, I can hear them.', then: ['whyStay'] },
        job: { root: true, q: 'What is it like, working up here?', a: 'Oh, I could talk about it all night, and I usually do. It is quiet, mostly. Lamps low so you can see out, the stove ticking, the radio hissing like a kettle. Then one little light comes out of the snow and asks to come home, and you tell it where the ground is. That is the whole job. Telling people where the ground is.', then: ['callIn', 'night', 'landing'] },
        callIn: { q: 'What do they say, when they call in?', a: () => el ? 'Mostly "Stillhaven, I see your lights". And then, when they hear it is me, "Is the lady on tonight?" Forty years of service, and they ask for the lady. She is right there. She heard that. She is smiling.' : 'Mostly "Stillhaven, I see your lights". Best words in the world. Sometimes they are tired and they tell me about their day, and I let them. Some nights Elisabeth is up here and they ask for her by name. "Is the lady on tonight?" Forty years, and they ask for the lady.', then: ['eliz'] },
        night: { root: true, q: 'What do you see at night?', a: 'Stars, when there are any. The villages going to bed, one window after another. Headlights on the north road. The plough at six. And sometimes, far out, a little light that does not answer when I call it.', then: ['noAnswer'] },
        noAnswer: { q: 'A light that does not answer?', a: 'Once or twice a winter. Low, slow, no radio. I call it three times, polite as you like, and then I write it in the book and pour another cup. Not everything out there needs us to understand it. Most of it just wants to be seen.', then: ['book'] },
        book: { q: 'What is in the book?', a: ['Every plane that ever asked to come home to Stillhaven. Name, time, weather, and what they said. Forty years of it. The first pages are from before the war. Two flights a day and a man selling chestnuts by the fence.', 'Then the war years. Those pages are fuller. Some names I wrote in and never wrote out again. ... I read them out loud sometimes, on the quiet nights. Somebody should.'], then: ['war'] },
        war: { q: 'You were here during the war?', a: 'All of it. The bombers went over north, we lit the runway for the ones coming back. Then the Veil came down, and the cold, and most people left for the south. What was left of it. I stayed.', then: ['whyStay'] },
        whyStay: { q: 'Why did you stay?', a: () => 'Somebody has to tell them where the ground is. ... And Elisabeth would not leave the house, and then Thomas came home to us, and then it was not a question any more. ' + (el ? 'She is nodding. She agrees. Write that down, it happens twice a year.' : 'A man stays where his people are. Mine are here. And up here. And out there, in the snow, calling in.'), then: ['son', 'eliz'] },
        landing: { root: true, q: 'Any advice for landing here?', a: 'Happy to! Runway is a thousand metres, near enough east to west. Wind comes off the hills from the west most days, so land into it. Keep the lights beside the touchdown even, two red and two white, and you are on the slope. And slow down over the fence.', then: ['fence'] },
        fence: { q: 'What is it with the fence?', a: 'It is a good fence! It has been hit by a mail plane, two snowcats and a cow, and it is still standing. I have come to respect it. The cow is fine, before you ask. She lives in Birchholm now. She is very proud.', then: [] },
        eliz: { root: true, q: () => el ? 'How did you two meet?' : 'Tell me about Elisabeth.', a: () => el ? 'Right down there, by the fence! Forty-four years ago. She came to meet a cousin off the mail plane, the plane was three hours late in the fog, and I was the young fool on the radio. I brought her tea to keep warm. I kept bringing her tea. The cousin landed, went home, and she was still there.' : 'My Elisabeth! Forty-three years married and she still laughs at my jokes, which is either love or pity, and I have decided it is love. She keeps the house in Birchholm warm, the one with the blue shutters, and sends me up with more sandwiches than a man can eat. Some nights she comes up here and sits in that armchair with her knitting. If you are lucky you will catch her.', then: ['tea', 'house'] },
        tea: { q: () => el ? 'So it was the tea?' : 'How did you meet her?', a: () => el ? 'She says it was the tea. It was not the tea. I am very charming. ... Elisabeth, you are not helping. ... All right. It was a little bit the tea.' : 'By the fence, forty-four years ago. She came to meet a cousin off the mail plane, the plane was three hours late in the fog, and I brought her tea to keep warm. I kept bringing her tea. The cousin landed, went home, and she was still there. She says it was the tea. It was not the tea. I am very charming.', then: ['house'] },
        house: { q: 'The house with the blue shutters?', a: 'In Birchholm, through the woods along the road. I built the porch myself, the summer before the war. It leans a little to the left. So do I. And next to it there is a shed that was for my bicycle. Our Thomas has made a workshop of it now. He fixes things for half the village.', then: ['son'] },
        son: { root: true, q: 'Tell me about your son.', a: () => (el ? 'Thomas. Elisabeth tells it better than me. ... ' : 'Thomas. ') + 'He is a good lad. Clever hands. He had a hard time of it, harder than anyone should. He does not say much about it, and I do not push. He plays chess, mostly. Every night, in his workshop, against himself.', then: ['sonChess'] },
        sonChess: { q: 'Against himself?', a: 'He says nobody else is good enough. That is not true, I am terrible, but I would still play. ... I think he just wants something where you can see every piece coming. Go and see him in Birchholm, would you? He could use a new face across the board. Tell him his father sent you. He will roll his eyes. That means yes.', act: () => { if (!M.inv) { M.inv = 1; persist(); setTimeout(() => say('Notebook: Arthur has asked you to visit his son Thomas in Birchholm.', 'LOGBOOK', 5), 600); } }, then: [] },
        reb: { root: true, q: 'And Rebecca from the cafe?', a: () => (el ? 'Oh, our Rebecca! Elisabeth adores her. They swap recipes, and Rebecca pretends not to put magic in hers, and Elisabeth pretends to believe her. ' : 'Rebecca! From the crew cafe, down by the big hangar. Lovely girl. ') + 'She came over the mountains from Gradland after the war, on foot, mostly, with nothing. Now she brings me a slice some nights, still warm, and will not take a coin for it.', then: ['rebMagic', 'gradland'] },
        rebMagic: { q: 'Magic? In her recipes?', a: 'Oh, she is a fire mage, did she not show you? A small one, she says. Small! When the plough broke down she melted the whole runway clear with her hands. I counted her down on the radio like a flight. "Rebecca, cleared for the runway." She laughed so hard she sat down in the snow.', then: ['gradland'] },
        gradland: { q: 'How did people take it, her being from Gradland?', a: 'Some were funny about it, at first. The war was still close. I told them to stop being silly and eat some cake. ... Most of them came round. The ones who did not, well, they do not get cake. It is a very effective system.', then: ['war'] },
      } });
    if (first && el) cv.hub([
      'Come in, come in, mind the hatch! Oh, this is lovely, company on both sides of the kettle tonight. I am Arthur. Arthur McMurray. And that lady by the stove, with the knitting and the look, is my Elisabeth. She is here tonight! She came up with soup.',
      'Forty years I have worked in this tower. Started before the war, when there were two flights a day and a man selling chestnuts by the fence. I love it up here, always have. Elisabeth says I love it more than her. That is not true. It is a very close second.',
      'You have not been to the cafe yet? You must. Rebecca runs it, lovely girl, brings me apple cake some nights and will not take a coin. Now, sit anywhere, the green chair squeaks. Ask us anything. And if you fancy it, the three of us could play a hand of Towerstacks. She cheats. Do not tell her I said that.']);
    else if (first) cv.hub([
      'Come in, come in, mind the hatch! You will be the new pilot. I have been watching you land. Not bad! A little fast over the fence. I am Arthur. Arthur McMurray. Tea? It is always tea.',
      'Forty years I have worked in this tower. I climbed these stairs the first time before the war, when Stillhaven had two flights a day and a man selling chestnuts by the fence. Then the war, then the Veil. Most people left. I stayed. This chair, this window, this stove. I would not want to be anywhere else.',
      'My wife Elisabeth is at home in Birchholm, keeping the stove going. Sometimes she comes up and knits in that armchair and bosses the pilots on the radio. And go and see Rebecca at the crew cafe, down by the big hangar. She bakes like an angel.',
      'Now. Sit anywhere, stay as long as you like, nobody is in a hurry up here. Ask me anything. And if you fancy a game of cards, I have a deck older than the runway lights.']);
    else cv.hub(el ? bagPick('hhiE', ['Ah, you came back! And look who is here tonight. Elisabeth, it is the pilot! ', 'Come in, come in. Elisabeth is up tonight, so mind your manners, she counts biscuits. ']) + bagPick('hnE', ARTHUR_ELNEWS)
      : bagPick('hhi', ['Ah, there you are! Come in, the kettle is on. ', 'You again! Good, good. Sit, sit. Guess what. ', 'Shut the hatch behind you, the warm runs down those stairs like a cat. Listen to this. ']) + bagPick('hn', ARTHUR_NEWS));
  }
  function elizTalk() {
    save.elizN = (save.elizN || 0) + 1; const M = save.mcm = save.mcm || {}, first = save.elizN === 1, W = 'ELISABETH McMURRAY';
    const bye = () => { dlgClose(); say(bagPick('ebye', ['Mind the stairs, dear. And put a hat on.', 'Come by the house. I mean it.', 'Fly safe. Arthur worries, he just does not say.']), W, 4); };
    const invite = () => { if (!M.inv) { M.inv = 1; persist(); setTimeout(() => say('Notebook: Elisabeth has asked you to visit her son Thomas in Birchholm.', 'LOGBOOK', 5), 600); } };
    const cv = convo(W, { id: 'eliz', bye, hub: ['What else, dear? Ask away, my hands are busy but my ears are not.', 'Go on. Arthur has had the floor for forty years, it is my turn.'],
      extra: () => [{ t: 'Will you play Towerstacks with us?', f: () => dlgShow(W, 'Oh, go on then. But I warn you, I have been beating that man for forty-three years.', [{ t: 'Deal us in.', f: () => tsPlay(true) }, { t: 'Maybe later.', f: () => cv.hub() }]) }],
      topics: {
        knit: { root: true, q: 'What are you knitting?', a: 'A scarf. For Arthur. He gets one every winter. He thinks I do not know he has forty of them. I know exactly how many he has. I made them.', then: ['forty', 'arthurNight'] },
        forty: { q: 'Forty scarves?', a: 'Forty-one, with this one. He keeps them all in the chest on the landing, folded, with a note of the year. He thinks it is a secret. He is a terrible keeper of secrets, my husband. He tells the pilots everything.', then: ['arthurNight'] },
        arthurNight: { root: true, q: 'What is it like, with Arthur up here every night?', a: 'Forty years of sandwiches and thermos flasks. I used to mind. Now I come up, and knit, and listen to him talk to the planes. He has a voice for it. Soft, like he is reading them a bedtime story. Some nights I think the pilots come home just to hear it.', then: ['home'] },
        home: { root: true, q: 'Where do you live?', a: 'In Birchholm, down the road through the woods. The house with the blue shutters, a little outside the village. Arthur built the porch himself the summer before the war. It leans a little to the left. So does Arthur. The stove in the kitchen has not gone out in seven years. I will not let it.', then: ['seven'] },
        seven: { q: 'Seven years?', a: 'Since our son came home to us. I thought: whatever else happens, this house will be warm when he walks in. So it is. Every day.', then: ['kids'] },
        kids: { root: true, q: 'Do you have children?', a: 'Our son, Thomas. He lives with us again. He fixes things for half of Birchholm in the workshop next to the house: radios, stoves, the generator at the hall when it sulks. He had a family of his own once. A wife and a little girl, down in the south. They were there when the Cold Veil came down. He was here, visiting us.', then: ['sorry'] },
        sorry: { q: 'I am so sorry.', act: invite, a: 'Thank you, dear. It is a long time ago, and no time at all. He does not talk about it much. He plays chess instead, in his workshop, against himself, every night. You should go and meet him. Really. Tell him his mother sent you. He will pretend to be annoyed, and then he will set up the board.', then: ['chess'] },
        chess: { q: 'Does he play well?', a: 'Far too well. Nobody in Birchholm will play him any more. He needs someone to lose to. Or to beat. Either will do him good. ... And if you go, take him something to eat. He forgets.', then: [] },
        reb: { root: true, q: 'Do you know Rebecca from the cafe?', a: 'Oh, Rebecca! We swap recipes. Well. I give her mine, and she gives me hers, and hers always come out better. She says it is the oven. It is not the oven. ... She is a dear girl. She has had a hard road, and she is still kind. That is rarer than magic.', then: ['rarer'] },
        rarer: { q: 'Rarer than magic?', a: 'Half of her valley could light a stove with a look, she told me. Kindness they had to learn like the rest of us. She learned it well. Arthur would walk into a snowdrift for her. So would I, and I do not walk into snowdrifts for anybody.', then: [] },
      } });
    cv.hub(first ? 'Oh! A visitor. Arthur, you did not say we were having company. I am Elisabeth. Sit down, dear, you look frozen. Have a biscuit. He will not eat them, he says they are for the pilots, and then he eats them.' : bagPick('ehi', ['There you are. Sit, sit. Biscuit?', 'Hello, dear. Arthur has been talking about you all week.', 'Oh, good, company. Arthur only talks to the radio.']));
  }
  // Rebecca: das Gespräch folgt dem, was man an ihr bemerkt. Das Feuer in ihrer Hand führt zur Magie, die Magie zur Großmutter, die zur Heimat.
  function rebTalk() {
    save.rebN = (save.rebN || 0) + 1; const M = save.mcm = save.mcm || {}, first = save.rebN === 1, W = 'REBECCA';
    const bye = () => { dlgClose(); say(bagPick('rbye', ['Stay warm out there!', 'Come back soon. The cat likes you. The cat likes nobody.', 'Mind the ice on the step. I melted it this morning, but it grows back.']), W, 4); };
    save.cv = save.cv || {}; if (save.rb && !save.cv.reb) { const o = save.rb, h = save.cv.reb = {}; if (o.mage) h.fire = 1; if (o.home) h.home = 1; if (o.before) h.before = 1; if (o.lost) h.lost = 1; if (o.runway) h.runway = 1; }
    const cv = convo(W, { id: 'reb', bye, hub: ['What else? I have a pot on, but it can wait a minute.', 'Mm? Go on, ask.', 'Ask me anything. Except the cinnamon. The cinnamon is a secret.'],
      extra: () => [{ t: 'A slice of apple cake, please. (● 4)', off: save.coins < 4, f: () => { save.coins -= 4; updateCoins(); Snd.coin(); persist(); dlgShow(W, bagPick('cake', ['Here, still warm. Cinnamon, and a little something I will not tell you about.', 'The corner piece. The corner piece is the best piece, everybody knows that.', 'Eat it by the fire. Cake tastes better by a fire. That is not magic, that is just true.']), [{ t: 'Thank you.', f: () => { dlgClose(); say('The cake is warm all the way through. For a minute the cold outside is somebody else\'s problem.', '', 5); } }]); } }],
      topics: {
        arthurCake: { root: true, need: () => save.arthurN && !M.cake, q: 'Arthur says the apple one was the best yet.', act: () => { M.cake = 1; persist(); setTimeout(() => say('A slice of apple cake, wrapped in a napkin, for Arthur.', '', 4), 400); }, a: 'He always says that! Every single time. Here, take him a slice, would you? It saves my knees on those stairs. Forty-four of them. He counts them, did he tell you? Of course he told you.', then: ['arthur'] },
        fire: { root: true, q: 'That little light in your hand. Is that... fire?', a: obs('She looks down, surprised, as if she had forgotten it was there. The flame curls around her fingers like a sleepy cat.') + 'Oh! Sorry. Habit. My mother used to say I fidget with fire the way other people tap their feet. Yes. I am a fire mage. A small one. Enough to light the stove on a bad morning and keep the coffee warm. Please do not tell the health inspector.', then: ['feel', 'runway', 'learn'] },
        feel: { q: 'What does it feel like, holding it?', a: 'Warm. Like holding a cup of tea that is holding you back. And it listens, a little. My grandmother used to say fire is a dog that never quite forgets it was a wolf. You are kind to it, and it is kind to you. Mostly.', then: ['gran', 'learn'] },
        runway: { q: 'Do you use it for more than coffee?', a: 'Sometimes! When the plough breaks down, I go out and melt the runway clear. It takes an hour and a lot of soup afterwards. Arthur counts me down from the tower on the radio, like I am a flight. "Rebecca, cleared for the runway." I laugh every time.', then: ['arthur'] },
        learn: { q: 'Could someone like me learn magic?', a: 'You? Maybe. Anyone can, a little. But it is like a language: if you did not learn it as a child, your hands never quite believe it. It takes years, and most people give up. ... I did teach a pilot once to freeze a glass of water. It took him the whole winter.', then: ['pilot', 'gran'] },
        pilot: { q: 'What happened when it worked?', a: 'He cried! A grown man, in that chair by the window. Then he used it to chill his beer, which was not really the point, but I was proud of him anyway. ... If you really want to try, come back when the nights are long. They always are, here.', then: [] },
        gran: { q: 'How did you learn it, as a child?', a: 'From my grandmother. In our valley every child learned, the way you learn to swim. She would sit us by the oven and make little birds out of fire, and we had to catch them with our hands without getting burned. It takes a very gentle hand. Shall I show you?', then: ['bird', 'home'] },
        bird: { rep: true, q: 'Show me the fire bird?', a: obs('She smiles, cups her hands and blows into them softly. A little fire bird hops out, flaps twice across the counter, and becomes a wisp of warm air that smells of oranges.') + 'That is hers. Every child in our valley could do it. ... It is silly. It still makes me happy.', then: ['home'] },
        home: { root: true, q: () => cv.H.gran ? 'Your valley? Where was that?' : 'You have an accent. Where are you from?', a: 'Gradland. From the other side of the mountains. ... Yes. That Gradland. You can say it, I will not break. Most people here were kind about it. Arthur made sure of the rest.', then: ['before', 'mind'] },
        mind: { q: 'Do people here mind, where you are from?', a: 'Some did, at first. The war was still very close. One man would not come in for a whole year. Then one morning his stove broke, and I lit it for him without a word, and now he comes in every Sunday and complains about the coffee. I think that is love, in Nordmark.', then: ['arthur', 'before'] },
        before: { q: 'What was it like there, before the war?', a: 'Beautiful. Orchards all along the river, lanterns hung in the apple trees every autumn, the whole valley glowing. Magic was just something you did, like singing. And we ate completely differently. Smoke and salt, black bread, river fish, everything over an open fire. Sweet things were for weddings, and even those were mostly honey. ... I had never baked a cake in my life before I came here.', then: ['lost', 'baking'] },
        baking: { q: 'Then who taught you to bake?', a: 'The woman who ran this cafe before me. The first winter she found me asleep by her back door. Instead of sending me off, she gave me an apron and a bowl of apples and said: "If you are going to sit in my kitchen, you can peel." ... She taught me everything. Dough, patience, how to tell by the smell when it is done. And I love it. Flour on everything, the oven ticking, and the face somebody makes at the first bite. I would not trade it for all the magic in Gradland.', then: ['teacher', 'came'] },
        teacher: { q: 'Where is she now?', a: 'Her knees gave up on the ladder, so she gave me the keys and moved south to her sister. She writes every month to ask if I am using enough butter. I am not. She knows. ... The apple cake is still her recipe. The cinnamon thing is mine.', then: [] },
        lost: { q: 'What happened to the valley?', a: 'It is gone. The bombers came in the second winter, and after that the fighting went back and forth over the valley until there was nothing left to fight over. Then the cold came, the same cold as here. It does not stop at borders. The orchards are under ice now. My grandmother did not make it through that winter.', then: ['sorry'] },
        sorry: { q: 'I am sorry.', a: 'Thank you. ... You know what I think about most? Not who started it. Everyone has an answer to that, and they all point the other way. I think about how nobody I knew wanted it. Not the baker, not the farmers, not the pilots on your side who came to Stillhaven for cake. We all lost the same winter. It should never have happened at all. Not to us. Not to you.', then: ['sad', 'came'] },
        sad: { q: 'Are you angry, still?', a: 'No. I was, for a while. Now I am only sad, that it happened at all. So much for so little. ... But then the door opens, and someone stamps the snow off their boots and says something smells good, and I think: this. This is what it was supposed to be for. Warm rooms and cake. That is all anybody wanted.', then: ['came'] },
        came: { q: 'How did you end up in Stillhaven?', a: 'I walked. Then a fuel truck took me, then I walked again. I did not know anyone. Stillhaven was kind anyway. Arthur vouched for me, the old sweetheart, and the woman who ran the cafe took me in, and later gave me the keys. Now I have a job, the attic under the roof, and a cat who is not technically mine.', then: ['baking', 'attic', 'cat', 'arthur'] },
        attic: { q: 'You live in the attic?', a: 'Up the ladder, behind the counter. A bed, my books, a stove pipe that keeps it warm, and a little window where I can see the runway lights. It creaks when the wind comes. I love it. ... Go up and look, if you like. Just do not judge the laundry.', then: [] },
        cat: { q: 'Not technically yours?', a: 'He came with the keys. Nobody knows his name. I call him Pepper, the pilots call him Captain, the mechanic calls him That Cat. He answers to none of them and sleeps by the fire all day. He is the only one here who never worries about the weather.', then: [] },
        arthur: { root: true, q: 'You and Arthur seem close.', a: 'He is the first person who was kind to me here. The first week, when nobody would sit near the counter, he came down all forty-four stairs every night for a coffee he did not need, and sat right there, and talked about the weather for an hour. So people would see. ... I will bake for that man until one of us is too old to climb stairs.', then: ['eliz'] },
        eliz: { q: 'Do you know Elisabeth as well?', a: 'Oh, yes. We swap recipes. Mine always come out better, and she pretends to be cross about it. She is the only person in Nordmark who is not afraid to tell me my bread is too sweet. I love her for it.', then: [] },
      } });
    cv.hub(first ? obs('A young woman with long copper hair leans on the counter. A small flame dances across her knuckles, over and under, like a coin. She does not seem to notice she is doing it.') + 'Hello! Come in, shut the door, the warm runs away if you let it. I am Rebecca. Coffee? Tea? There is apple cake, and there is also apple cake.'
      : bagPick('rhi', [obs('She tosses the little flame up, catches it, and smiles.') + 'You again! Good. Sit by the fire, you look like an icicle.', 'Hello, pilot. The pot is on.', 'Oh, good, a face I know. The last one only wanted directions.', obs('She is humming something in a language you do not know.') + 'Oh! Hello. Sorry, a song from home. Sit, sit.']));
  }
  // Café-Gäste: kurze Gespräche, aber auch mit Fäden
  const GUEST_CV = {
    pilot: { fly: { root: true, q: 'Where do you fly?', a: 'The coast road, mostly. Mail, medicine, the odd crate of something nobody will tell me about. Saltmere, Birchholm, back here. It is a small world now. Small and very white.', then: ['white'] },
      white: { q: 'Does the white ever get to you?', a: 'Some days. You stare at it long enough, it starts staring back. That is when I come in here and have my fourth coffee and listen to Rebecca hum. Fixes it every time.', then: ['four'] },
      four: { q: 'Four coffees seems like a lot.', a: 'It is the correct number. Three is weakness. Five is what Rebecca calls a cry for help. She has cut me off twice. I respect her enormously.', then: [] } },
    mech: { field: { root: true, q: 'Thirty years on this field?', a: 'Thirty-one in spring. Started as a boy sweeping the hangar. Arthur up there, me down here. Between us we have kept more old crates flying than anyone has a right to.', then: ['crate', 'arthurM'] },
      crate: { q: 'What is the oldest crate you have kept flying?', a: 'A mail plane from before the war. Fabric wings, an engine that coughs like my uncle. Still flies every Thursday. I do not know how. I think it is too stubborn to stop.', then: [] },
      arthurM: { q: 'You and Arthur go back a long way?', a: 'Longer than the runway lights. He talks, I listen, we both pretend the other one is the reason the field still works. ... It is him. Do not tell him I said that.', then: [] } },
    tea: { mail: { root: true, q: 'Your husband flies the mail?', a: 'To Saltmere and back, every other day. I sit here until I hear his engine. Rebecca always knows before I do. She says she can feel the warm of it coming in over the hills.', then: ['feels'] },
      feels: { q: 'Can she really feel it?', a: 'I have stopped asking. She is right every time. Once she put the kettle on ten minutes before anyone heard anything, and then there he was, coming in low over the fence. Arthur nearly fell off his chair, she said.', then: ['quiet'] },
      quiet: { q: 'Is it hard, the waiting?', a: 'It used to be. Now I think of it as the quiet part of the day. The fire, the cake, the cat on my feet. Then the engine. It is a good order for a day to go in.', then: [] } } };
  function guestTalk(n) { const G = n.G, key = Object.keys(CAFE_GUESTS).find((k) => CAFE_GUESTS[k] === G); n.k = (n.k || 0) + 1;
    const cv = convo(G.name, { id: 'g_' + key, hub: ['Mm?', 'Something else?', 'Go on.'], topics: GUEST_CV[key] || {} }); cv.hub(G.lines[(n.k - 1) % G.lines.length]); }
  // Hinsetzen auf einen Stuhl am Flughafen (Tower, Café): Blick zum Tisch; Figuren bleiben ansprechbar
  function seatAt(ap, seat, look, sy) {
    const [wx, wz] = apW(ap, seat[0], seat[1]), [tx, tz] = apW(ap, look[0], look[1]);
    foot.st = [foot.x, foot.z, foot.y]; foot.x = wx; foot.z = wz; foot.y = ap.h + (sy || 0) + 0.12; foot.yaw = Math.atan2(-(tx - wx), -(tz - wz)); foot.pitch = -0.15;
    foot.sitting = 'chair'; foot.sitY = -0.55; Snd.click(); }
  function cafeLadder(A, up) {   // Leiter hinter der Theke hinauf zu Rebeccas Dachboden
    const C = Hangars.CAFE, ap = A.ap; if (!C || !C.up) return; Snd.click(); fade.style.opacity = 1;
    setTimeout(() => { const p = up ? C.up : C.down, c = Math.cos(C.ry), sn = Math.sin(C.ry), [x, z] = apW(ap, C.x + p[0] * c + p[1] * sn, C.z - p[0] * sn + p[1] * c);
      foot.x = x; foot.z = z; foot.vy = 0; foot.air = false; foot.y = ap.h + (up ? 3.36 : 0.08); foot.yaw = ap.ang + C.ry + (up ? Math.PI / 2 : -Math.PI / 2); foot.pitch = -0.05;
      fade.style.opacity = 0; const M = save.mcm = save.mcm || {};
      if (up) { const first = !M.attic; M.attic = 1; persist(); say(first ? 'Up the ladder, through the hatch. It is warm under the roof: the stove pipe ticks, the bed is made, and the little window looks out on the runway lights.' : bagPick('attic', ['The attic smells of wood, wool and cinnamon.', 'The stove pipe ticks. Downstairs someone laughs at the counter.', 'Snow hisses on the roof, a hand\'s width above your head.']), '', 5); }
      else say(bagPick('atticD', ['Back down into the warm and the noise.', 'Down the ladder. Rebecca does not look up, but she smiles.']), '', 3); }, 500);
  }
  function towerStairs(A, up) {
    const T2 = Hangars.TOWER, ap = A.ap; if (!T2) return; Snd.click(); fade.style.opacity = 1;
    setTimeout(() => { const p = up ? T2.up : [T2.door[0], T2.door[1] - 1.2], [x, z] = apW(ap, p[0], p[1]);
      foot.x = x; foot.z = z; foot.ox = x; foot.oz = z; foot.vy = 0; foot.air = false; foot.y = up ? ap.h + T2.y + 0.02 : footY(x, z, ap.h + 0.2); foot.yaw = ap.ang + (up ? 0.6 : Math.PI); foot.pitch = up ? -0.05 : 0;
      fade.style.opacity = 0; say(up ? 'Forty-four steps up. Warm air, old coffee, the tick of a stove. The whole airfield under the glass.' : 'Forty-four steps down, into the cold.', '', 3.5); }, 600);
  }
  function apNpcTick(dt, lx, lz) {
    for (const n of apNpc.list) { if (n.fake) continue; const talk = dlg.open && dlg.npc === n, lvl = Math.abs((foot.y - apNpc.ap.h) - (n.y || 0)) < 2.5, d = lvl ? Math.hypot(n.lx - lx, n.lz - lz) : 99;
      if (d < 9 && !talk && !n.sit) { const [wx, wz] = apW(apNpc.ap, n.lx, n.lz), want = Math.atan2(foot.x - wx, foot.z - wz); let dy = want - n.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.g.rotation.y += dy * Math.min(1, dt * 3); }
      npcAnim(n, dt, talk);
      if (n.sit && d < 9) { const [wx, wz] = apW(apNpc.ap, n.lx, n.lz); let dy = Math.atan2(foot.x - wx, foot.z - wz) - n.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.g.userData.head.rotation.y = Math.max(-1, Math.min(1, dy)); } if (d < (n.sit ? 2.9 : 2.6) && Math.abs(foot.y - n.g.position.y) < 2.5 && (!foot.near || d < 1.6 || (foot.near.id === 'seat' && Math.hypot(foot.near.x - lx, foot.near.z - lz) > 0.8))) foot.near = { id: 'npc', npc: n, x: n.lx, z: n.lz, label: 'talk to ' + (n.label ? n.label.replace(/^talk to /, '') : n.id === 'marlow' ? 'the man in the loud jacket' : n.name.toLowerCase()) };
      if (n.id === 'tower' && d < 7 && !n.hi && !dlg.open) { n.hi = 1; say(apNpc.eliz ? (save.arthurN ? 'Ah! Come in, come in! Elisabeth is here tonight, come and say hello!' : 'Feet on the stairs! Elisabeth, we have company! Come up, come up, it is warm.') : save.arthurN ? 'Ah! Come in, come in, the kettle is on. I have news!' : 'Hello? Is that feet on my stairs? Come up, come up, it is warm!', 'ARTHUR McMURRAY', 3); }
      if (n.id === 'rebecca' && d < 8 && !n.hi && !dlg.open) { n.hi = 1; say(save.rebN ? 'Hello again! Sit anywhere, I will bring you something warm.' : 'Come in, come in, shut the door, the warm runs away!', 'REBECCA', 3); }
      if (n.id === 'marlow' && d < 14 && !n.hi && !dlg.open) { n.hi = 1; say(save.marlowN ? 'Hey! Pilot! Over here, by the stove. Mind the tyres.' : 'Psst. Pilot. Over here, in the warm corner. You look like somebody who needs a car.', 'DEX MARLOW', 3); } }
    for (const r of rare.list) { const d = Math.hypot(r.sx - lx, r.sz - lz); if (d < 3.4 && (!foot.near || d < 2)) foot.near = { id: 'rare', r, x: r.sx, z: r.sz, label: 'look at the ' + PLANES[r.k].name }; }
    if (rc.g && rc.ap === apNpc.ap && !rc.on) { const [cx, cz] = apL(apNpc.ap, rc.x, rc.z); if (Math.hypot(cx - lx, cz - lz) < 3.2) foot.near = { id: 'rent', x: cx, z: cz, label: 'get in the car' }; }
  }

  /* ---------- Seltene Maschinen: stehen in Hallen fremder Flughäfen, nicht im Laden. Große nur an großen Flughäfen ---------- */
  // [Maschine, Flughafen, Halle, Größe falls der Flughafen fehlt]
  const RARE = [['concorde', 'ap1', 3, 'large'], ['tu160', 'ap7', 3, 'large'], ['v280', 'ap11', 0, 'medium'], ['chinook', 'ap6', 0, 'medium'], ['a10', 'ap2', 1, 'medium'], ['u2', 'ap5', 0, 'small'], ['ju52', 'ap8', 0, 'small'], ['bizjet', 'ap3', 1, 'small']];
  const RARE_TXT = {
    concorde: 'A long white airliner with her nose tipped down, as if she were looking at the floor. A card on the front wheel: <i>For sale by the airline, which no longer exists. She has been to the other side of the world and back before lunch. Ask the night man for the keys.</i>',
    tu160: 'The hangar is barely big enough. A white bomber with wings spread wide, four engines, a nose like a needle. Someone has chalked a price on the nose wheel door and, under it, <i>she is too big for us, take her away</i>.',
    v280: 'Two big rotors pointing at the roof, a stubby wing, a tail like a V. The logbook in the cockpit is full of short hops: lighthouses, oil rigs, a hospital on a hill. A note: <i>she does both. Sold as seen.</i>',
    chinook: 'A long green box with a rotor at each end, the ramp at the back half open. Inside: folding seats, a crate of tinned peaches, a child\'s drawing taped to the bulkhead. The price is on the drawing.',
    a10: 'A grey jet built around a gun. The barrels stick out of the nose like the spokes of a wheel. The paint is patched, the armour dented. <i>Ex-forces, demilitarised</i>, says the card. Somebody has crossed out <i>demilitarised</i>.',
    u2: 'A black glider with a jet inside it, wings so long they almost touch the walls. Little wheels on stalks under the wingtips. A note in neat handwriting: <i>she goes very high. You will see the curve of the world. Wear warm socks.</i>',
    ju52: 'Three engines, corrugated metal like an old garden shed, wicker seats inside. She smells of oil and pipe smoke. On a hook by the door: a pilot\'s cap and a card, <i>auntie wants to fly again</i>.',
    bizjet: 'A small, glossy jet with gold pinstripes. Leather seats, a crystal decanter in a holder, an envelope with the price under the windscreen wiper. The previous owner left in a hurry and did not come back for her.' };
  const rare = { ap: null, list: [] };
  let rareMap = null;
  function rareWhere() {   // fest verteilt; fehlt ein Flughafen, nimmt die Maschine den nächsten freien dieser Größe
    if (rareMap) return rareMap; rareMap = {}; const used = new Set();
    const ok = (a) => a && !a.own && !a.mimic && !a.sea && !a.gone;
    for (const [k, id, h, size] of RARE) { let a = World.AIRPORTS.find((q) => q.id === id); if (!ok(a) || a.size !== size || used.has(a.id)) a = World.AIRPORTS.find((q) => ok(q) && q.size === size && !used.has(q.id) && q.id !== '0,0');
      if (!a) continue; used.add(a.id); rareMap[k] = { ap: a.id, hall: h }; }
    return rareMap;
  }
  function rareFree() { for (const r of rare.list) { r.mg.parent && r.mg.parent.remove(r.mg); r.mg.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    if (rare.A) rare.A.g.userData.solids = rare.A.g.userData.solids.filter((q) => !q.rr); rare.list = []; rare.A = null; }
  function rareSync(A) {
    const ap = A && !A.ap.own ? A.ap : null, sig = ap ? ap.id + RARE.map((q) => save.owned[q[0]] ? 1 : 0).join('') : '';
    if (rare.sig === sig) return; rareFree(); rare.sig = sig; rare.ap = ap; if (!ap) return; rare.A = A;
    const M = rareWhere();
    for (const k in M) { if (M[k].ap !== ap.id || save.owned[k]) continue;
      const hg = A.halls[M[k].hall] || A.halls.slice().sort((a, b) => b.S.w * b.S.d - a.S.w * a.S.d)[0], m = mkPlane(k); paintPlane(m.group, k);
      m.group.traverse((o) => { if (o.userData.gear) o.visible = true; if (o.isSprite) o.visible = false; }); if (m.gunners) m.gunners.visible = false; if (m.afterburner) m.afterburner.visible = false;
      const bb = new THREE.Box3().setFromObject(m.group), sz = bb.getSize(new THREE.Vector3()), cz0 = (bb.min.z + bb.max.z) / 2, d = hg.S.d;
      const zc = sz.z > d - 4 ? 0 : Math.min(d / 2 - 2.2 - sz.z / 2, Math.max(-d / 2 + 2 + sz.z / 2, d * 0.06));
      const mg = Hangars.mergeModel(m.group, false); mg.position.set(0, m.gearY + 0.12, zc - cz0); hg.group.add(mg);
      const fz = hg.z + zc, fw = Math.min(2.2, sz.x / 2), r = [hg.x - fw, hg.x + fw, fz - sz.z / 2, fz + sz.z / 2]; r.rr = 1; A.g.userData.solids.push(r);
      rare.list.push({ k, mg, hg, sx: hg.x - fw - 1.6, sz: fz - sz.z * 0.28 }); }
  }
  function rareTalk(r) {
    const k = r.k, p = PLANES[k]; save.rareSeen = save.rareSeen || {}; if (!save.rareSeen[k]) { save.rareSeen[k] = rare.ap.id; persist(); }
    dlgShow(p.name.toUpperCase(), RARE_TXT[k] + '<br><br><span style="opacity:.75">' + p.desc + '</span>', [
      { t: 'Buy her and fly her out now (● ' + p.price + ')', off: save.coins < p.price, f: () => rareBuy(r, true) },
      { t: 'Buy her, send her home to Lantern Field (● ' + p.price + ')', off: save.coins < p.price, f: () => rareBuy(r, false) },
      { t: 'Not today.', f: null }]);
  }
  function rareBuy(r, fly) {
    const k = r.k, p = PLANES[k]; if (save.coins < p.price) return; save.coins -= p.price; save.owned[k] = true; updateCoins(); Snd.coin(); persist(); dlgClose();
    const hg = r.hg, ap = rare.ap, A = rare.A;
    if (!fly) { rare.sig = ''; rareSync(A); say('The ' + p.name + ' is yours. A crew will fly her to Lantern Field tonight; she will be in your collection.', '', 5); return; }
    fade.style.opacity = 1;
    setTimeout(() => {
      const zc = r.mg.position.z; rare.sig = ''; setPlane(k); rareSync(A);
      if (foot.on) footOff(); if (walk.on) exitWalk(true);
      const D = planeDims(), [wx, wz] = apW(ap, hg.x, Math.max(hg.doorZ + D.len / 2 + 1, Math.min(hg.z + hg.S.d / 2 - D.len / 2 - 1.5, hg.z + zc))); P.pos.set(wx, ap.h + model.gearY, wz); P.yaw = ap.ang; P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); P.onGround = true;
      P.quat.setFromEuler(new THREE.Euler(0, P.yaw, 0, 'YXZ')); applyPlane(); camQuat.copy(P.quat); hcPrev.copy(P.pos); mode = 'flying'; lockPtr();
      fade.style.opacity = 0;
      say('You are in the seat of the ' + p.name + ', nose to the door. The doors open when you roll. She is yours.', '', 5);
    }, 650);
  }

  /* ---------- Mietwagen: frei über das Gelände, auf Schnee und Straße ---------- */
  const rc = { on: false, g: null, ap: null, x: 0, z: 0, y: 0, yaw: 0, v: 0, tp: true, pitch: 0, roll: 0 };
  const _rcQ = new THREE.Quaternion();
  const RC = { v: 26, acc: 6, brake: 12, turn: 1.1, eye: [-0.35, 1.44, 0.5], tp: 8 };
  function rentSpawn(ap, say1) {
    if (!rc.g) { rc.g = Hangars.vehicle('car'); scene.add(rc.g); }
    const A = apCtx(ap), h = A.halls[0], sh = ap.id === '0,0', lx = sh ? -303 : h.x + h.S.w / 2 + 11, lz = sh ? 312 : (h.doorZ !== undefined ? h.doorZ : h.z - h.S.d / 2) - 9, [wx, wz] = apW(ap, lx, lz);
    rc.ap = ap; rc.x = wx; rc.z = wz; rc.yaw = ap.ang + (sh ? Math.PI : 0); rc.v = 0; rc.g.visible = true; rcPose(0);
    if (say1) say(sh ? 'The car is in the car park behind the hangars, in the yellow bay by the gate. A little rust and a lot of heater. Walk up to it and press E.' : 'The car is a little rust and a lot of heater. Walk up to it and press E.', '', 5);
  }
  function rcPose(dt) {
    const y = World.meshHeight(rc.x, rc.z), fx = -Math.sin(rc.yaw), fz = -Math.cos(rc.yaw), rx = Math.cos(rc.yaw), rz = -Math.sin(rc.yaw);
    const hf = World.meshHeight(rc.x + fx * 1.8, rc.z + fz * 1.8), hb = World.meshHeight(rc.x - fx * 1.8, rc.z - fz * 1.8), hl = World.meshHeight(rc.x - rx, rc.z - rz), hr = World.meshHeight(rc.x + rx, rc.z + rz);
    const ap = rc.ap, onAp = ap && Math.hypot(rc.x - ap.x, rc.z - ap.z) < 700; const base = onAp ? Math.max(y, ap.h) : y;
    rc.y = base + 0.2; const tp = Math.atan2(hf - hb, 3.6), tr = Math.atan2(hr - hl, 2); const k = Math.min(1, dt * 8 || 1); rc.pitch += (tp - rc.pitch) * k; rc.roll += (tr - rc.roll) * k;
    rc.g.position.set(rc.x, rc.y, rc.z); rc.g.rotation.set(0, 0, 0); rc.g.rotateY(rc.yaw); rc.g.rotateX(rc.pitch); rc.g.rotateZ(-rc.roll);
    const u = rc.g.userData, ins = rc.on && !rc.tp; if (u.cab) u.cab.visible = !ins; if (u.inner) u.inner.visible = ins;
    // Räder rollen, vorne lenken sie; Lenkrad, Duftbaum und Wischer bewegen sich mit
    const st = rc.steer || 0;
    if (u.wheels) for (const w of u.wheels) { w.spin.rotation.x -= rc.v * (dt || 0) / w.r; if (w.front) w.piv.rotation.y = st * 0.42; }
    if (u.steer) u.steer.rotation.z = -st * 1.6;
    if (u.fresh) { const h = Math.min(0.05, dt || 0), tg = Math.max(-0.5, Math.min(0.5, (rc.lat || 0) * 0.04)); rc.fw = rc.fw || 0; rc.fa = rc.fa || 0; rc.fa += ((tg - rc.fw) * 30 - rc.fa * 2.2) * h; rc.fw += rc.fa * h; u.fresh.rotation.z = Math.max(-0.6, Math.min(0.6, rc.fw)); u.fresh.rotation.x = Math.sin((rc.t || 0) * 1.3) * 0.04; }
    if (u.wipers) { rc.wp = rc.on && wx.k !== 'clear' ? (rc.wp || 0) + (dt || 0) * 1.6 : 0; const a = rc.wp ? (1 - Math.cos(rc.wp)) * 0.7 : 0; u.wipers.forEach((w) => { w.rotation.z = a; }); }
  }
  function rcEnter() { rc.on = true; rc.tp = false; foot.drive = false; rc.v = 0; foot.yaw = rc.yaw; foot.pitch = -0.12; Snd.diesel(true, 0.1); say('The old engine turns over on the third try. The heater smells of dust and somebody else\'s cigarettes.', '', 4); }
  function rcExit() {
    const rx = Math.cos(rc.yaw), rz = -Math.sin(rc.yaw); rc.on = false; rc.v = 0; Snd.diesel(false); vehLight.intensity = 0;
    foot.x = rc.x - rx * 2.4; foot.z = rc.z - rz * 2.4; foot.ox = foot.x; foot.oz = foot.z; foot.vy = 0; foot.air = false;
    const ap = rc.ap, near = ap && Math.hypot(foot.x - ap.x, foot.z - ap.z) < 900; foot.A = near ? apCtx(ap) : null; foot.S = near ? null : World.siteNear(foot.x, foot.z, 700);
    foot.y = near ? footY() : World.meshHeight(foot.x, foot.z); rcPose(0);
  }
  function rcTick(dt) {
    const thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const tgt = thr > 0 ? RC.v : thr < 0 ? -7 : 0, slope = -Math.sin(rc.pitch) * 9.81; rc.v += Math.max(-RC.brake * dt, Math.min(RC.acc * dt, tgt - rc.v)) + slope * dt * 0.35; if (!thr) rc.v *= 1 - dt * 0.4;
    const dy = turn * RC.turn * Math.min(1, Math.abs(rc.v) / 4) * dt * (rc.v < -0.2 ? -1 : 1);
    rc.steer = (rc.steer || 0) + (turn - (rc.steer || 0)) * Math.min(1, dt * 5); rc.lat = dt ? dy / dt * rc.v : 0; rc.t = (rc.t || 0) + dt;
    const ny = rc.yaw + dy, fx = -Math.sin(ny), fz = -Math.cos(ny), nx = rc.x + fx * rc.v * dt, nz = rc.z + fz * rc.v * dt;
    const sg = rc.v < -0.1 ? -1 : 1;
    const h0 = World.meshHeight(rc.x, rc.z), h1 = World.meshHeight(nx + fx * 2 * sg, nz + fz * 2 * sg), steep = (h1 - h0) / 2 > 0.75, wet = World.waterAt(nx + fx * 2.5 * sg, nz + fz * 2.5 * sg);
    const ap = rc.ap, A = ap && apCtx(ap); let solid = false; if (A && Math.hypot(nx - ap.x, nz - ap.z) < 900 && !apSolid(A, rc.x, rc.z, 0.8)) solid = apSolid(A, nx + fx * 2.1 * sg, nz + fz * 2.1 * sg, 0.8);
    rc.why = (steep ? "s" : "") + (wet ? "w" : "") + (solid ? "o" : "");
    if (vil.S && World.settleSolid(vil.S, nx + fx * 2 * sg, nz + fz * 2 * sg, 0.9)) solid = true;
    if (steep || wet || solid) { if (Math.abs(rc.v) > 4) Snd.knock(); if (wet && Math.abs(rc.v) > 1) say('Black water, right at the bumper. Not today.', '', 2.5); rc.v = 0; rc.yaw = ny; }
    else { rc.x = nx; rc.z = nz; rc.yaw = ny; }
    foot.yaw += dy; rcPose(dt);
    const E = RC.eye, c = Math.cos(rc.yaw), sn = Math.sin(rc.yaw); foot.x = rc.x + c * E[0] + sn * E[2]; foot.z = rc.z - sn * E[0] + c * E[2]; foot.y = rc.y + E[1] - 1.66; foot.bob = 0;
    Snd.diesel(true, Math.min(1, Math.abs(rc.v) / RC.v * 0.8 + (thr ? 0.25 : 0)));
    { const lx = rc.x + fx * 2, lz = rc.z + fz * 2; vehLight.position.set(lx, rc.y + 1.3, lz); vehLight.target.position.set(rc.x + fx * 30, rc.y - 1, rc.z + fz * 30); vehLight.intensity = 3; vehLight.distance = 110; }
    footLight.intensity = 0; flakes.visible = true; foot.room = null; foot.near = null; vilTick(dt);
    // unterwegs: Orte in der Nähe melden
    rc.chk = (rc.chk || 0) - dt; if (rc.chk <= 0) { rc.chk = 2; const S = World.siteNear(rc.x, rc.z, 600); if (S && rc.lastS !== S) { rc.lastS = S; say(S.name + '. You can park and walk from here.', '', 3.5); } }
  }
  /* ================= Inventar (Tasche) und Waffen zu Fuß ================= */
  const V3 = THREE.Vector3;
  const BAGI = {
    revolver: { name: 'Revolver', w: 1, ic: 'REV', desc: 'A six-shot revolver, older than you are. It pulls a little to the left. Q: draw it. Click: fire. R: reload.', gun: { mag: 6, cd: 0.42, reload: 2.2, stag: 1.4, ammo: 'rev', spread: 0.018, snd: 'revolver' } },
    rifle: { name: 'Hunting rifle', w: 2, ic: 'RIFLE', desc: 'A bolt-action hunting rifle with a worn leather sling. Five rounds. It hits hard enough to make almost anything stop for a moment. Q: draw it. Click: fire. R: reload.', gun: { mag: 5, cd: 1.15, reload: 3.0, stag: 3.0, ammo: 'rif', spread: 0.004, snd: 'rifle' } },
    rev: { name: 'Revolver rounds', w: 1, ic: '.38', stack: 36, desc: 'Revolver rounds in a soft cardboard box.' },
    rif: { name: 'Rifle rounds', w: 1, ic: '.30', stack: 20, desc: 'Heavy rifle cartridges wrapped in oilcloth.' },
    skull: { name: 'Wendigo skull', w: 2, ic: 'SKULL', key: true, desc: 'Antlers, long teeth, and a cold that stays in your hands for an hour. It belongs in the hangar. Bring it home.' }
  };
  const BAG_W = 4, BAG_H = 2;
  const bagS = () => { save.bag = save.bag || []; return save.bag; };
  const bagUsed = () => bagS().reduce((a, q) => a + BAGI[q.id].w, 0);
  const bagCount = (id) => bagS().filter((q) => q.id === id).reduce((a, q) => a + (q.n || 1), 0);
  function bagFits(id) { const w = BAGI[id].w; return bagLayout(bagS().concat([{ id, n: 1 }])) !== null && bagUsed() + w <= BAG_W * BAG_H; }
  function bagAdd(id, n) { const I = BAGI[id], B = bagS(); n = n || 1;
    if (I.stack) { for (const q of B) if (q.id === id && q.n < I.stack) { const k = Math.min(n, I.stack - q.n); q.n += k; n -= k; } while (n > 0) { if (!bagFits(id)) { persist(); return false; } const k = Math.min(n, I.stack); B.push({ id, n: k }); n -= k; } persist(); return true; }
    if (!bagFits(id)) return false; B.push({ id, n: 1 }); persist(); return true; }
  function bagTake(id, n) { const B = bagS(); n = n || 1; for (let i = B.length - 1; i >= 0 && n > 0; i--) if (B[i].id === id) { const k = Math.min(n, B[i].n || 1); B[i].n = (B[i].n || 1) - k; n -= k; if (B[i].n <= 0) B.splice(i, 1); } persist(); }
  function bagLayout(list) {   // Rasterplätze wie in einem Koffer: breite Dinge brauchen zwei Felder nebeneinander
    const occ = new Array(BAG_W * BAG_H).fill(-1), out = [];
    for (let i = 0; i < list.length; i++) { const w = BAGI[list[i].id].w; let ok = -1;
      for (let c = 0; c < occ.length && ok < 0; c++) { const x = c % BAG_W; if (x + w > BAG_W) continue; let f = true; for (let k = 0; k < w; k++) if (occ[c + k] >= 0) f = false; if (f) ok = c; }
      if (ok < 0) return null; for (let k = 0; k < w; k++) occ[ok + k] = i; out.push(ok); }
    return out; }
  const gun = { drawn: false, cd: 0, rl: 0, kick: 0, vm: null, vmId: '', flash: null, hud: null, was0: false };
  const gunSave = () => { save.gun = save.gun || { eq: null, mag: {} }; return save.gun; };
  const bag = { open: false, sel: 0, el: null };
  function bagOpen(on) {
    if (on === bag.open) return; bag.open = on;
    if (!bag.el) { bag.el = document.createElement('div'); bag.el.id = 'bag'; document.body.appendChild(bag.el);
      bag.el.addEventListener('click', (e) => { const c = e.target.closest('[data-c]'); if (c) { bag.sel = +c.dataset.c; Snd.click(); bagDraw(); return; } const b = e.target.closest('[data-a]'); if (b) bagAct(b.dataset.a); }); }
    bag.el.style.display = on ? 'flex' : 'none';
    if (on) { if (foot.on) foot.menu = true; unlockPtr(); Snd.click(); bagDraw(); } else { if (foot.on && !dlg.open) { foot.menu = false; lockPtr(); } }
  }
  function bagDraw() {
    const B = bagS(), L = bagLayout(B) || [], G = gunSave(), cells = new Array(BAG_W * BAG_H).fill(null);
    B.forEach((q, i) => { cells[L[i]] = i; });
    let sel = B[bag.sel] ? bag.sel : -1; if (sel < 0 && B.length) { sel = 0; bag.sel = 0; }
    let g = '';
    for (let c = 0; c < BAG_W * BAG_H; c++) { const i = cells[c]; if (i === null) { if (B.some((q, j) => L[j] < c && L[j] + BAGI[q.id].w > c)) continue; g += '<div class="bc empty"></div>'; continue; }
      const q = B[i], I = BAGI[q.id]; g += '<div class="bc' + (i === sel ? ' on' : '') + (G.eq === q.id ? ' eq' : '') + '" data-c="' + i + '" style="grid-column:span ' + I.w + '"><b>' + I.ic + '</b>' + (I.stack ? '<i>' + q.n + '</i>' : '') + (G.eq === q.id ? '<u>E</u>' : '') + '</div>'; }
    const q = B[sel], I = q && BAGI[q.id];
    let r = '<div class="bd"><h3>' + (I ? esc(I.name) : 'Empty') + '</h3><p>' + (I ? esc(I.desc) : 'Nothing in the bag. Dex Marlow at most airfields sells things for cold nights.') + '</p>';
    if (I && I.gun) { const m = G.mag[q.id] || 0; r += '<p class="dim">Loaded: ' + m + ' / ' + I.gun.mag + ' · spare rounds: ' + bagCount(I.gun.ammo) + '</p><button data-a="eq">' + (G.eq === q.id ? 'PUT AWAY' : 'EQUIP') + '</button>'; }
    if (I && !I.key && !I.gun) r += '<button data-a="drop">THROW AWAY ONE</button>';
    r += '</div>';
    const keep = (save.keep || []).map((k) => '<li>' + esc(k[1]) + '</li>').join('');
    bag.el.innerHTML = '<div class="bw"><div class="bt">INVENTORY <span>' + bagUsed() + ' / ' + BAG_W * BAG_H + '</span></div><div class="bg">' + g + '</div>' + r + '<div class="bk"><h4>KEEPSAKES</h4><ul>' + (keep || '<li class="dim">None yet.</li>') + '</ul></div><div class="bh">Click an item · I or Esc: close · arrow keys: choose</div></div>';
  }
  function bagAct(a) { const B = bagS(), q = B[bag.sel]; if (!q) return; const G = gunSave();
    if (a === 'eq') { if (G.eq === q.id) { G.eq = null; gunDraw(false); } else { G.eq = q.id; if (G.mag[q.id] === undefined) G.mag[q.id] = 0; } persist(); Snd.gunClick(2); }
    if (a === 'drop') { bagTake(q.id, Math.min(q.n || 1, BAGI[q.id].stack ? 6 : 1)); Snd.click(); }
    bagDraw(); }
  addEventListener('keydown', (e) => { if (navTyping(e)) return; if (!started) return;
    if (e.code === 'KeyI' && !dlg.open && !ui.open && !(foot.menu && !bag.open)) { bagOpen(!bag.open); e.stopPropagation(); return; }
    if (!bag.open) return; if (e.code === 'Escape') { bagOpen(false); e.stopPropagation(); return; }
    const n = bagS().length; if (!n) return; if (e.code === 'ArrowRight' || e.code === 'KeyD') bag.sel = (bag.sel + 1) % n; if (e.code === 'ArrowLeft' || e.code === 'KeyA') bag.sel = (bag.sel - 1 + n) % n; if (e.code === 'KeyE' || e.code === 'Enter') bagAct('eq'); bagDraw(); }, true);
  function gunModel(id) {
    const g = new THREE.Group(), M = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: new THREE.Color(c).multiplyScalar(0.25) }), st = M(0x2a2c30), wd = M(0x5a3a22), bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    if (id === 'rifle') { bx(0.04, 0.045, 0.9, st, 0, 0.03, -0.45); bx(0.07, 0.08, 0.3, st, 0, 0, -0.05); bx(0.06, 0.1, 0.55, wd, 0, -0.02, -0.38); bx(0.07, 0.15, 0.35, wd, 0, -0.06, 0.22); bx(0.03, 0.03, 0.2, st, 0, 0.08, -0.12); const bo = bx(0.08, 0.015, 0.015, st, 0.05, 0.03, 0.02); g.userData.bolt = bo; }
    else { bx(0.032, 0.035, 0.22, st, 0, 0.04, -0.15); const cy = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 6), st); cy.rotation.x = Math.PI / 2; cy.position.set(0, 0.03, -0.02); g.add(cy); bx(0.035, 0.05, 0.08, st, 0, 0.03, 0.04); const gr = bx(0.032, 0.11, 0.05, wd, 0, -0.04, 0.08); gr.rotation.x = -0.35; g.userData.cyl = cy; }
    const fl = Models.glowSprite(0xffc070, 0.5); fl.position.set(0, 0.04, id === 'rifle' ? -0.95 : -0.3); fl.visible = false; g.add(fl); g.userData.flash = fl;
    g.traverse((o) => { if (o.material) { o.material.depthTest = false; o.renderOrder = 999; } }); return g;
  }
  function gunDraw(on) { const G = gunSave();
    if (on && !G.eq) { const f = ['rifle', 'revolver'].find((k) => bagCount(k)); if (!f) { say('You have nothing to draw. The bag (I) is where things go.', 'SYSTEM', 3); return; } G.eq = f; if (G.mag[f] === undefined) G.mag[f] = 0; }
    if (on && !bagCount(G.eq)) { G.eq = null; return; }
    gun.drawn = on; Snd.gunClick(on ? 2 : 1); if (on && (G.mag[G.eq] || 0) === 0) say('It is empty. R to load it.', 'SYSTEM', 2.5); }
  function gunTick(dt) {
    const G = gunSave(), can = foot.on && !rc.on && !foot.drive && !foot.menu && !bag.open && mode === 'flying' && !wd.killing;
    gun.cd -= dt; gun.kick = Math.max(0, gun.kick - dt * 5);
    if (!gun.hud) { gun.hud = document.createElement('div'); gun.hud.style.cssText = 'position:fixed;right:22px;bottom:70px;font:12px monospace;letter-spacing:.15em;color:#e8dcc0;text-shadow:0 0 4px #000;pointer-events:none;z-index:6'; document.body.appendChild(gun.hud); }
    const show = gun.drawn && can && G.eq; gun.hud.style.display = show ? 'block' : 'none';
    if (gun.vm && (!show || gun.vmId !== G.eq)) { scene.remove(gun.vm); gun.vm = null; }
    if (!show) { gun.was0 = !!keys.Mouse0; return; }
    const I = BAGI[G.eq], S = I.gun; gun.hud.textContent = I.name.toUpperCase() + '  ' + (G.mag[G.eq] || 0) + ' / ' + bagCount(S.ammo) + (gun.rl > 0 ? '  · RELOADING' : '');
    if (gun.rl > 0) { gun.rl -= dt; if (gun.rl <= 0) { const need = S.mag - (G.mag[G.eq] || 0), have = bagCount(S.ammo), k = Math.min(need, have); bagTake(S.ammo, k); G.mag[G.eq] = (G.mag[G.eq] || 0) + k; persist(); Snd.gunClick(3); } }
    const press = keys.Mouse0 && !gun.was0 && !!document.pointerLockElement; gun.was0 = !!keys.Mouse0;
    if (press && gun.rl <= 0 && gun.cd <= 0) {
      if (!(G.mag[G.eq] > 0)) { Snd.gunClick(1); gun.cd = 0.3; return; }
      G.mag[G.eq]--; gun.cd = S.cd; gun.kick = 1; Snd[S.snd](); persist();
      const o = camera.position.clone(), d = new V3(0, 0, -1).applyQuaternion(camera.quaternion); d.x += (Math.random() - 0.5) * S.spread; d.y += (Math.random() - 0.5) * S.spread; d.normalize();
      const end = o.clone().addScaledVector(d, 260); footLight.intensity = 3;
      if (wd.active && wd.g) { const c = wd.g.position, s = wd.g.scale.x; const body = new V3(c.x, c.y + 2.3 * s, c.z), head = new V3(c.x, c.y + 3.7 * s, c.z);
        if (segHitsSphere(o, end, body, 0.9 * s) || segHitsSphere(o, end, head, 0.6 * s)) wdStagger(S.stag); }
      if (!wd.active || wd.mode === 'stalk') { if (Math.random() < 0.3) say(bagPick('gunEcho', ['The shot rolls away across the snow and does not come back.', 'Somewhere far off, a crow lifts and settles again.', 'The echo takes a long time to die.']), '', 2.5); }
    }
    if (keys.KeyR && gun.rl <= 0 && (G.mag[G.eq] || 0) < S.mag) { if (bagCount(S.ammo) > 0) { gun.rl = S.reload; Snd.gunClick(1); } else if (!gun.noAmmoSaid) { gun.noAmmoSaid = 1; say('No spare rounds in the bag.', 'SYSTEM', 2.5); setTimeout(() => { gun.noAmmoSaid = 0; }, 4000); } }
  }
  function gunPose() {
    const G = gunSave(); if (!gun.drawn || !G.eq || !foot.on || rc.on || foot.drive || foot.menu || mode !== 'flying' || wd.killing) { if (gun.vm) gun.vm.visible = false; return; }
    if (!gun.vm) { gun.vm = gunModel(G.eq); gun.vmId = G.eq; scene.add(gun.vm); }
    const k = gun.kick, rl = gun.rl > 0 ? Math.min(1, gun.rl * 2, (BAGI[G.eq].gun.reload - gun.rl) * 2) : 0, rifle = G.eq === 'rifle';
    gun.vm.visible = true; gun.vm.position.copy(camera.position).add(_gp.set(rifle ? 0.2 : 0.2, (rifle ? -0.25 : -0.19) - rl * 0.18 + k * 0.03, rifle ? -0.62 + k * 0.06 : -0.42 + k * 0.05).applyQuaternion(camera.quaternion));
    gun.vm.quaternion.copy(camera.quaternion); gun.vm.rotateX(k * 0.25 + rl * 0.6); gun.vm.userData.flash.visible = k > 0.75;
    if (gun.vm.userData.cyl && rl > 0) gun.vm.userData.cyl.rotation.y += 0.3;
  }
  const _gp = new V3();
  /* ================= Der Wendigo: selten, nachts, fern vom Licht ================= */
  const wd = { active: false, mode: '', g: null, t: 0, stag: 0, said: {}, killing: false, kt: 0, v: new V3(), dir: new V3() };
  function wdMesh() {
    const g = new THREE.Group(), fur = new THREE.MeshLambertMaterial({ color: 0x3a332c, emissive: 0x0e0c0a, flatShading: true }), bone = new THREE.MeshLambertMaterial({ color: 0xd8d0bc, emissive: 0x2a2620, flatShading: true }), dk = new THREE.MeshLambertMaterial({ color: 0x1a1612, flatShading: true });
    const bx = (w, h, d, m, x, y, z, rx, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; (par || g).add(o); return o; };
    const legs = []; for (const sx of [-1, 1]) { const L = new THREE.Group(); L.position.set(sx * 0.32, 2.15, 0); g.add(L); bx(0.24, 1.15, 0.26, fur, 0, -0.55, -0.12, 0.25, L); const sh = new THREE.Group(); sh.position.set(0, -1.1, -0.25); L.add(sh); bx(0.16, 1.1, 0.16, fur, 0, -0.5, 0.18, -0.4, sh); bx(0.22, 0.1, 0.42, dk, 0, -1.02, 0.12, 0, sh); legs.push(L); }
    const body = new THREE.Group(); body.position.y = 2.2; g.add(body); bx(0.72, 1.3, 0.42, fur, 0, 0.7, -0.12, 0.2, body);
    for (let k = 0; k < 5; k++) bx(0.78, 0.05, 0.1, bone, 0, 0.35 + k * 0.2, -0.36 + k * 0.03, 0.2, body);   // Rippen
    bx(0.14, 0.4, 0.14, fur, 0, 1.45, -0.3, 0.6, body);
    const head = new THREE.Group(); head.position.set(0, 1.62, -0.48); body.add(head);
    bx(0.36, 0.38, 0.62, bone, 0, 0, -0.12, 0, head); bx(0.26, 0.16, 0.36, bone, 0, -0.14, -0.52, 0, head); bx(0.27, 0.05, 0.3, dk, 0, -0.24, -0.5, 0, head);   // Schädel, Schnauze, Kiefer
    for (let t = 0; t < 4; t++) bx(0.03, 0.08, 0.03, bone, -0.09 + t * 0.06, -0.3, -0.62, 0, head);
    for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * 0.15, 0.18, 0.05); a.rotation.z = -sx * 0.5; head.add(a); bx(0.06, 0.9, 0.06, bone, 0, 0.45, 0, 0, a);
      const t1 = bx(0.05, 0.5, 0.05, bone, sx * 0.1, 0.7, -0.08, 0, a); t1.rotation.z = -sx * 0.7; const t2 = bx(0.05, 0.45, 0.05, bone, -sx * 0.06, 0.9, 0.06, 0, a); t2.rotation.z = sx * 0.5; const t3 = bx(0.04, 0.35, 0.04, bone, sx * 0.05, 0.4, -0.1, 0, a); t3.rotation.x = -0.8; }
    const eyes = []; for (const sx of [-1, 1]) { const e = Models.glowSprite(0xdfefff, 0.35); e.position.set(sx * 0.11, 0.04, -0.4); head.add(e); eyes.push(e); }
    const far = Models.glowSprite(0xcfe4ff, 2.2); far.position.set(0, 0.04, -0.42); far.material.opacity = 0.5; head.add(far);
    const arms = []; for (const sx of [-1, 1]) { const A = new THREE.Group(); A.position.set(sx * 0.46, 1.3, -0.2); body.add(A); bx(0.15, 1.3, 0.15, fur, 0, -0.65, 0, 0, A); const fa = new THREE.Group(); fa.position.y = -1.3; A.add(fa); bx(0.12, 1.2, 0.12, fur, 0, -0.6, 0, 0, fa); for (let f = 0; f < 3; f++) bx(0.03, 0.42, 0.03, bone, (f - 1) * 0.05, -1.35, -0.04, 0.25, fa); A.userData.fa = fa; arms.push(A); }
    g.userData = { legs, arms, head, body, far }; return g;
  }
  function wdFree() { if (wd.g) scene.remove(wd.g); Object.assign(wd, { active: false, mode: '', g: null, t: 0, stag: 0, said: {}, killing: false }); }
  function wdSpawn(kind, x, z) {
    save.wdSeen = 1;
    wdFree(); wd.active = true; wd.mode = kind; wd.g = wdMesh(); scene.add(wd.g); wd.g.position.set(x, World.meshHeight(x, z), z); wd.t = 0; wd.said = {};
    if (kind === 'air') { const a = Math.random() * 6.283; wd.dir.set(Math.cos(a), 0, Math.sin(a)); wd.g.scale.setScalar(1.35); } else wd.g.scale.setScalar(1.05);
  }
  const wdSafe = () => !foot.on || rc.on;   // im Auto oder im Flugzeug (auch am Boden) kommt es nicht an dich heran
  function wdQualifies() { const k = dayCycle().k; if (k > 0.22 || save.peaceful || !foot.on || foot.A || foot.S || vil.S || foot.drive || rc.on) return false;
    const h = World.meshHeight(foot.x, foot.z); return h > 230 && Math.hypot(foot.x - P.pos.x, foot.z - P.pos.z) > 60; }
  function wdTick(dt) {
    // Begegnung zu Fuß
    if (!wd.active) {
      if (wdQualifies()) { if (save.wdCd === undefined) save.wdCd = 90 + Math.random() * 150; save.wdCd -= dt;
        if (save.wdCd <= 0) { save.wdCd = 900 + Math.random() * 1200; if (Math.random() < 0.7) { const a = Math.atan2(foot.x - P.pos.x, foot.z - P.pos.z) + (Math.random() - 0.5) * 1.6, r = 150; wdSpawn('stalk', foot.x + Math.sin(a) * r, foot.z + Math.cos(a) * r); Snd.howl(); } } }
      if (mode === 'flying' && !P.onGround && !foot.on && !save.peaceful && dayCycle().k < 0.3) { const agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z);
        if (agl > 60 && agl < 900) { if (save.wdAirCd === undefined) save.wdAirCd = 700 + Math.random() * 900; save.wdAirCd -= dt;
          if (save.wdAirCd <= 0) { save.wdAirCd = 1100 + Math.random() * 1500; const f = forward(new V3()); f.y = 0; f.normalize(); const x = P.pos.x + f.x * 1500 + f.z * 250, z = P.pos.z + f.z * 1500 - f.x * 250;
            const h = World.meshHeight(x, z), flat = Math.abs(World.meshHeight(x + 30, z) - h) + Math.abs(World.meshHeight(x, z + 30) - h) < 6; if (!World.waterAt(x, z) && flat && !World.nearestAirport(x, z, 1500)) wdSpawn('air', x, z); } } }
      return;
    }
    const g = wd.g, u = g.userData, p = g.position; wd.t += dt; wd.stag = Math.max(0, wd.stag - dt);
    const tx = foot.on ? foot.x : P.pos.x, tz = foot.on ? foot.z : P.pos.z, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    const walkAnim = (sp) => { const ph = T * sp; u.legs[0].rotation.x = Math.sin(ph) * 0.55; u.legs[1].rotation.x = -Math.sin(ph) * 0.55; u.arms[0].rotation.x = -Math.sin(ph) * 0.4; u.arms[1].rotation.x = Math.sin(ph) * 0.4; u.body.rotation.x = 0.15 + Math.min(0.4, sp * 0.03); };
    const face = (ax, az, k) => { const want = Math.atan2(-ax, -az); let dy = want - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * Math.min(1, dt * (k || 3)); };
    const move = (sp, ax, az) => { const L = Math.hypot(ax, az) || 1; p.x += ax / L * sp * dt; p.z += az / L * sp * dt; p.y = World.meshHeight(p.x, p.z); };
    const once = (k, t, dur) => { if (!wd.said[k]) { wd.said[k] = 1; say(t, '', dur || 5); } };
    if (wd.mode === 'dead') { u.body.rotation.x = Math.min(1.5, u.body.rotation.x + dt); g.position.y -= dt * 0.4; if (wd.t > 7) wdFree(); return; }
    if (wd.mode === 'air') {   // aus der Luft: ein großer Schatten, der über offenes Gelände geht
      move(3.2, wd.dir.x, wd.dir.z); face(wd.dir.x, wd.dir.z, 1); walkAnim(2.6); u.far.material.opacity = 0.75;
      const dp = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
      if (dp < 1000 && mode === 'flying') once('a', bagPick('wdAir', ['Below, on the open snow: something tall, walking on two legs. It leaves no tracks.', 'Down there, crossing the clearing. Too thin, too tall. It does not look up.', 'Something is walking across the white below you. Its eyes catch your lights.']), 6);
      if (dp < 450) once('b', 'It stops, and looks up at you, and the antlers turn with it.', 5);
      if (wd.t > 170 || dp > 6000 || foot.on) wdFree(); return;
    }
    if (wd.stag > 0) { u.body.rotation.z = Math.sin(T * 9) * 0.25; u.head.rotation.z = Math.sin(T * 13) * 0.4; u.legs[0].rotation.x = 0.4; u.legs[1].rotation.x = -0.2; return; }
    u.body.rotation.z = 0; u.head.rotation.z = 0;
    if (wd.killing) {   // Todesanimation: es ist da
      wd.kt += dt; const k = wd.kt; face(dx, dz, 8); const want = Math.atan2(-(p.x - foot.x), -(p.z - foot.z)); let dy = want - foot.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); foot.yaw += dy * Math.min(1, dt * 6); foot.pitch += (0.72 - foot.pitch) * Math.min(1, dt * 4);
      if (d > 1.4) move(9, dx, dz); u.arms[0].rotation.x = u.arms[1].rotation.x = -2.6 * Math.min(1, k * 1.5); u.head.rotation.x = -0.5 + Math.sin(T * 30) * 0.08;
      if (k > 0.9 && !wd.said.k1) { wd.said.k1 = 1; Snd.scream(); $('flash').style.background = '#3a0000'; $('flash').style.opacity = 0.9; }
      if (k > 1.5) footDeath(); return; }
    if (wdSafe()) {   // im Fahrzeug: es umkreist dich und geht
      if (wd.mode !== 'circle' && wd.mode !== 'flee') { wd.mode = 'circle'; wd.ct = 0; once('safe', rc.on ? 'It reaches the car and stops. It puts one long hand on the roof. Then it walks around you, slowly.' : 'It stops at the aircraft. It does not touch it. It walks around once, very slowly.', 6); }
      wd.ct += dt; if (wd.mode === 'circle') { const a = Math.atan2(p.x - tx, p.z - tz) + dt * 0.35, R = 14; p.x = tx + Math.sin(a) * R; p.z = tz + Math.cos(a) * R; p.y = World.meshHeight(p.x, p.z); face(Math.cos(a), -Math.sin(a), 3); walkAnim(2);
        if (wd.ct > 12) { wd.mode = 'flee'; once('gone', 'Then it is just gone. The snow where it stood is smooth.', 5); } return; }
      move(14, -dx, -dz); face(-dx, -dz, 4); walkAnim(9); if (d > 160) wdFree(); return;
    }
    if (wd.mode === 'circle' || wd.mode === 'flee') { wd.mode = 'charge'; wd.said.run = 0; }
    if (wd.mode === 'stalk') {
      face(dx, dz, 2); const cam = new V3(0, 0, -1).applyQuaternion(camera.quaternion), seen = (cam.x * -dx + cam.z * -dz) / (Math.hypot(cam.x, cam.z) * d + 1e-6) > 0.9;
      once('s1', 'Far off between the trees, something very tall is standing still. It is too thin to be a person.', 6);
      if (!seen && d > 50) { move(5.5, dx, dz); walkAnim(4); if (wd.t > 6) once('s2', 'It has moved. You did not see it move.', 4); } else { u.legs[0].rotation.x = u.legs[1].rotation.x = 0; u.head.rotation.z = Math.sin(T * 0.7) * 0.15; }
      if (wd.t > 12) once('s3', 'Your car. Your aircraft. How far is it?', 4);
      if (wd.t > 22 || d < 45) { wd.mode = 'charge'; Snd.howl(); Snd.scare(); }
      return;
    }
    if (wd.mode === 'charge') {
      once('run', 'It is running. Get to the car or the aircraft. Now.', 4); face(dx, dz, 5); move(11.5, dx, dz); walkAnim(11);
      if (d < 2.2) { wd.killing = true; wd.kt = 0; unlockPtr(); gun.drawn = false; }
      if (d > 400) wdFree();
    }
  }
  function wdStagger(s) { if (!wd.active || wd.mode === 'dead' || wd.mode === 'air') { if (wd.mode === 'air') { wd.stag = 0; } return; } wd.stag = Math.max(wd.stag, s); Snd.hit(); if (!wd.said.stag) { wd.said.stag = 1; say('It staggers. It is not hurt. Run.', '', 3.5); } }
  function wdKill(how) {
    if (!wd.active || wd.mode === 'dead') return; const air = !foot.on; wd.mode = 'dead'; wd.t = 0; save.wdKill = (save.wdKill || 0) + 1; persist();
    if (how === 'cleanse') { scene.remove(wd.g); wd.g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.25, 10), new THREE.MeshLambertMaterial({ color: 0x8a2a1a, emissive: 0x2a0a04 })); wd.g.add(gl); wd.g.userData = { body: new THREE.Group() }; wd.g.position.copy(new V3(0, 0, 0)); scene.add(wd.g); }
    say(how === 'cleanse' ? 'The white light passes. Where the wendigo was walking, there is now something that looks a lot like goulash.' : 'It comes apart in the blast. The antlers come down last, turning slowly.', '', 6);
    if (save.wdKill === 1) { setTimeout(() => say('Something heavy thumps onto the seat behind you. You do not turn around.', 'YOU', 5), 5500);
      setTimeout(() => { const ok = bagAdd('skull'); say(ok ? 'When you look later, it is a skull. Antlers and all. It is in your bag now, and it is cold. (I)' : 'When you look later, it is a skull, antlers and all. Your bag is full, so it rides on the seat.', '', 7); if (!ok) save.skullSeat = 1;
        setTimeout(() => say('The Wraith will remember this: the shadow is willing now. (Tuning shop)', 'SYSTEM', 6), 7500); persist(); }, 11000); }
  }
  function footDeath() {
    if (mode === 'dead') return; mode = 'dead'; unlockPtr(); wd.killing = false; foot.on = false; foot.menu = false; gun.drawn = false; Snd.hum(false);
    $('fade').style.transition = 'opacity .1s'; $('fade').style.opacity = 1; setTimeout(() => { $('flash').style.opacity = 0; $('flash').style.background = ''; }, 200);
    const L = [['IT WAS HUNGRY', 'Nobody found the pilot. They found the aircraft, cold, with the door open, and tracks that went to it and stopped.', 'The seer in the next village lit a candle that night, and did not say for whom.'],
      ['TOO FAR FROM THE LIGHT', 'The snow kept falling until the tracks were gone, and then a little longer.', 'Somewhere, a car with the heater still running waited until morning.']][Math.floor(Math.random() * 2)];
    setTimeout(() => { if (mode !== 'dead') return; wdFree(); const D = $('dead'); D.classList.add('ending');
      D.innerHTML = '<div class="endText"><h1 class="e1">' + L[0] + '</h1><p class="sub e2">' + L[1] + '</p><p class="e3">' + L[2] + '</p><button class="big e4" id="btnRespawn">RETURN TO THE AIRFIELD</button></div>';
      Ending.start(D, { plane: P.key, scene: 'tracks' }); D.classList.remove('hidden'); $('fade').style.transition = 'opacity 5s'; $('fade').style.opacity = 0; Snd.deathWind(true);
      setTimeout(() => { const b = $('btnRespawn'); if (b) b.classList.add('ready'); }, 9500);
      $('btnRespawn').onclick = () => { Ending.stop(); Snd.deathWind(false); respawn('You woke in the hangar with the blanket over you. Somebody brought you here. Nobody will say who.'); }; }, 2200);
  }
  function skullHome() { if (bagCount('skull') && foot.on && foot.A && foot.A.ap.own) { bagTake('skull'); save.wdHome = 1; persist(); setTimeout(() => say('You set the wendigo skull down in the store room. It can stand anywhere in the hangar now (hangar editor).', 'HOME', 6), 600); } if (save.skullSeat && foot.on && foot.A && foot.A.ap.own) { save.skullSeat = 0; save.wdHome = 1; persist(); } }
  function marlowGuns(back) {
    const it = (id, n, price, label) => ({ t: label + ' (● ' + price + ')', off: save.coins < price || (!BAGI[id].stack && bagCount(id)) , f: () => { if (!bagAdd(id, n)) { dlgShow('DEX MARLOW', 'Your bag is full, friend. I sell things, I do not sell space. Not yet. Give me a year.', [{ t: 'Back.', f: () => marlowGuns(back) }]); return; }
      save.coins -= price; updateCoins(); Snd.coin(); persist(); dlgShow('DEX MARLOW', bagPick('mgun', ['Wrapped in newspaper, as tradition demands. Do not read the newspaper, it is from before.', 'A fine choice. Point it away from me. Further. Thank you.', 'Pleasure doing business. If anyone asks, you found it in a drawer.']), [{ t: 'Back.', f: () => marlowGuns(back) }]); } });
    dlgShow('DEX MARLOW', 'For the long nights? I have a drawer for that. A locked drawer. With a smaller drawer inside it. Have a look, no touching unless you are buying.', [
      it('revolver', 1, 140, 'Revolver'), it('rifle', 1, 320, 'Hunting rifle'), it('rev', 12, 12, 'Twelve revolver rounds'), it('rif', 10, 20, 'Ten rifle rounds'),
      { t: 'Will it help against... things?', f: () => dlgShow('DEX MARLOW', 'Will it kill them? No. Will it make one stop and think for a second, while you run to your car? Absolutely. And who rents cars? Ha. I am a whole ecosystem.', [{ t: 'Back.', f: () => marlowGuns(back) }]) },
      { t: 'Back.', f: back }]);
  }
  /* ================= Die Wartenden: graue Passagiere an einem Feld mit falschen Lichtern ================= */
  const WO_OK = ['courier', 'galaxy', 'airship', 'cessna'];   // nur wo Passagiere wirklich Platz haben
  const WO_M = new THREE.MeshBasicMaterial({ color: 0xc8d8ff, transparent: true, opacity: 0.55, depthWrite: false });
  const wo = { g: null, seated: [], cine: null, gone: false };
  function woClear() { if (wo.g) { scene.remove(wo.g); wo.g = null; } for (const f of wo.seated) f.removeFromParent(); wo.seated = []; if (wo.cine) { for (const q of wo.cine.objs) scene.remove(q); wo.cine = null; } }
  function woGhost(o) { const m = npcMesh(o); m.traverse((q) => { if (q.isMesh) q.material = WO_M; }); return m; }
  function woDog() { const d = dogMesh(); d.traverse((q) => { if (q.isMesh) q.material = WO_M; }); return d; }
  function woField(S) {   // das Phantomfeld: Lichter in astralen Farben, ein Turm, der nicht da ist
    const g = new THREE.Group(), W = (lx, lz) => World.siteWorld(S, lx, lz), H = (x, z) => World.meshHeight(x, z);
    const sheet = new THREE.MeshBasicMaterial({ color: 0x8a6aff, transparent: true, opacity: 0.16, depthWrite: false });
    { const [x, z] = W(0, 0); const st = new THREE.Mesh(new THREE.BoxGeometry(880, 0.3, 30), sheet); st.position.set(x, H(x, z) + 0.4, z); st.rotation.y = S.ang; g.add(st); }
    for (let lx = -440; lx <= 440; lx += 55) for (const lz of [-17, 17]) { const [x, z] = W(lx, lz), q = Models.glowSprite((lx / 55) % 2 ? 0x7af0ff : 0xc890ff, 7); q.position.set(x, H(x, z) + 1.2, z); g.add(q); }
    const ast = new THREE.MeshBasicMaterial({ color: 0x9ab0ff, transparent: true, opacity: 0.28, depthWrite: false });
    { const [x, z] = W(-120, -40), y = H(x, z); const t = new THREE.Mesh(new THREE.BoxGeometry(5, 16, 5), ast); t.position.set(x, y + 8, z); g.add(t); const c = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 8), ast); c.position.set(x, y + 18, z); g.add(c); const b = Models.glowSprite(0xaaffff, 26); b.position.set(x, y + 21, z); g.add(b); }
    { const [x, z] = W(60, -42), y = H(x, z); const h = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 18), ast); h.position.set(x, y + 5, z); h.rotation.y = S.ang; g.add(h); }
    const figs = [{ coat: 0x6a6a6a, h: 0.6, hair: 0x8a6a3a, hat: 0x5a5a5a }, { coat: 0x6a6a6a, scarf: 0x888888 }, { coat: 0x5a5a5a, hat: 0x4a4a4a, mous: true }, { coat: 0x7a7a7a, belly: true }];
    wo.figs = figs.map((o, i) => { const f = woGhost(o), [x, z] = W(-30 + i * 3, -26); f.position.set(x, H(x, z), z); f.rotation.y = S.ang + Math.PI; g.add(f); return { f, o, x, z }; });
    scene.add(g); return g;
  }
  function woStart(S) {
    const V = World.SETTLE.filter((q) => q.kind === 'buried').concat(World.SETTLE.filter((q) => q.kind === 'village')).map((q) => ({ q, d: Math.hypot(q.x - S.x, q.z - S.z) })).filter((o) => o.d > 3000 && o.d < 26000).sort((a, b) => (a.q.kind === 'buried' ? 0 : 1) - (b.q.kind === 'buried' ? 0 : 1) || a.d - b.d)[0];
    if (!V) return false; const vq = V.q, dest = World.AIRPORTS.filter((a) => !a.mimic && !a.gone).sort((a, b) => Math.hypot(a.x - vq.x, a.z - vq.z) - Math.hypot(b.x - vq.x, b.z - vq.z))[0];
    startMission({ v: 'ghosts', cat: 'passenger', dest, origin: dest, dist: V.d, reward: 60 }, dest);
    mission.ghost = { st: 'pick', S, V: vq, t: 0 }; wo.g = woField(S); wo.gone = false;
    Snd.radioHiss(2); say('Ahead, at ' + S.name + ', the runway lights are on. Nobody has lit them in years. They are the wrong colour.', '', 7);
    setTimeout(() => say('There are people standing by the strip. Grey coats. One of them is very small. They are waiting for a plane.', '', 6), 7500);
    return true;
  }
  function woTick(dt) {
    if (!mission) {   // selten, abends, nur mit einem Flugzeug, in dem man sitzen kann
      if (mode !== 'flying' || P.onGround || !started || WT.on || cr.active || sq.on || dlg.open || !WO_OK.includes(P.key)) return;
      if (dayCycle().k > 0.5) return; if (save.woCd === undefined) save.woCd = 1000 + Math.random() * 1200; save.woCd -= dt; if (save.woCd > 0) return;
      save.woCd = 2200 + Math.random() * 2400; const S = World.SITES.filter((q) => q.strip !== false && q.ext && q.ext[1] - q.ext[0] > 900).map((q) => ({ q, d: Math.hypot(q.x - P.pos.x, q.z - P.pos.z) })).filter((o) => o.d > 3000 && o.d < 15000).sort((a, b) => a.d - b.d)[0];
      if (S) woStart(S.q); return;
    }
    const G = mission.ghost; if (!G) return; G.t += dt;
    if (G.st === 'pick') {
      for (const q of wo.figs || []) { const f = q.f; if (!f.visible) continue; f.userData.head.rotation.y = Math.sin(T * 0.3 + q.x) * 0.2; }
      const dS = Math.hypot(P.pos.x - G.S.x, P.pos.z - G.S.z);
      if (P.onGround && P.speed < 4 && dS < 700 && mode === 'flying') {
        if (!WO_OK.includes(P.key)) { if (!G.no) { G.no = 1; say('They look at your aircraft, and then at each other. There is no room for them in it. They wait for the next one.', '', 6); } return; }
        if (!G.walk) { G.walk = 0.001; say('They walk to the aircraft without a sound. The door opens before anyone touches it.', '', 6); }
      }
      if (G.walk) { G.walk += dt; let all = true;
        for (const q of wo.figs) { const f = q.f; if (!f.visible) continue; const dx = P.pos.x - f.position.x, dz = P.pos.z - f.position.z, d = Math.hypot(dx, dz);
          if (d > 6) { all = false; f.position.x += dx / d * 3.6 * dt; f.position.z += dz / d * 3.6 * dt; f.position.y = World.meshHeight(f.position.x, f.position.z); f.rotation.y = Math.atan2(dx, dz); const u = f.userData; u.legs[0].rotation.x = Math.sin(T * 5) * 0.5; u.legs[1].rotation.x = -u.legs[0].rotation.x; }
          else f.visible = false; }
        if (all || G.walk > 40) { woSeat(); G.st = 'ride'; G.lift = false; setTimeout(() => say('They sit very straight, the way people sit when they are going home.', '', 5), 600);
          setTimeout(() => say('The smallest one says one word, very quietly: "' + G.V.name + '."', '', 6), 6500); }
      }
      return;
    }
    if (G.st === 'ride') {
      if (!wo.gone && wo.g && !P.onGround && Math.hypot(P.pos.x - G.S.x, P.pos.z - G.S.z) > 300) { wo.gone = true; const g = wo.g; let k = 0; const fl = setInterval(() => { g.visible = !g.visible; if (++k > 7) { clearInterval(fl); scene.remove(g); if (wo.g === g) wo.g = null; } }, 110);
        say('Behind you, the lights at ' + G.S.name + ' go out all at once. When you look back, there is only the old strip under the snow.', '', 7); }
      if (!WO_OK.includes(P.key)) return;
      const dV = Math.hypot(P.pos.x - G.V.x, P.pos.z - G.V.z), agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z);
      if (dV < 1400 && !G.near) { G.near = 1; say('Below: ' + G.V.name + '. Or the place where it was. Roofs under the snow, and one chimney.', '', 6); }
      if (dV < 650 && agl < 450 && !P.onGround && mode === 'flying') { G.st = 'home'; woHome(G); }
      return;
    }
    if (G.st === 'home') woCineTick(dt);
  }
  function woSeat() {
    for (const f of wo.seated) f.removeFromParent(); wo.seated = [];
    const figs = (wo.figs || []).map((q) => q.o), inn = Interiors.has && Interiors.has(P.key) ? ensureInner() : null, sp = inn && inn.data ? inn.data.spots.filter((q) => q.type === 'seat' && !/radio|navigator|engineer|chart/i.test(q.label || '')) : [];
    const put = (o, x, y, z, yaw, par) => { const f = woGhost(o), u = f.userData; u.legs[0].rotation.x = u.legs[1].rotation.x = -1.45; f.position.set(x, y, z); f.rotation.y = yaw; par.add(f); wo.seated.push(f); f.userData.child = (o.h || 1) < 0.8; };
    if (sp.length && inn.data.group) { const pick = sp.slice(Math.floor(sp.length * 0.3)).filter((q, i) => i % 2 === 0).slice(0, figs.length);
      figs.forEach((o, i) => { const q = pick[i] || sp[i]; if (!q) return; const k = o.h || 1; put(o, q.x, q.y + 0.45 - 0.86 * k, q.z, q.yaw + Math.PI, inn.data.group); }); }
    else { const e = model.eye || [0, 1.4, -1]; const sl = [[0.35, e[2]], [-0.32, e[2] + 0.95], [0.32, e[2] + 0.95]]; figs.slice(0, 3).forEach((o, i) => { const k = o.h || 1; put(o, e[0] + sl[i][0], e[1] - 0.75 - 0.86 * k + 0.45, sl[i][1], Math.PI, model.group); }); }
  }
  function woHome(G) {
    msgQ.length = 0; const S = G.V, x = (S.dz && S.dz.x) || S.x, z = (S.dz && S.dz.z) || S.z, y = World.meshHeight(x, z);
    const ch = woGhost({ coat: 0x6a6a6a, h: 0.6, hair: 0x8a6a3a, hat: 0x5a5a5a }); ch.position.set(x, y, z); scene.add(ch);
    const a = Math.random() * 6.283, dog = woDog(); dog.position.set(x + Math.cos(a) * 30, World.meshHeight(x + Math.cos(a) * 30, z + Math.sin(a) * 30), z + Math.sin(a) * 30); dog.scale.setScalar(1.15); scene.add(dog);
    const glow = Models.glowSprite(0xc8d8ff, 6); glow.position.set(x, y + 1, z); glow.material.opacity = 0.5; scene.add(glow);
    wo.cine = { t: 0, ch, dog, glow, objs: [ch, dog, glow], x, z, y, said: {} };
    for (const f of wo.seated) if (f.userData.child) f.visible = false;
  }
  function woCineTick(dt) {
    const C = wo.cine; if (!C) return; C.t += dt; grace = Math.max(grace, 0.5); const t = C.t, u = C.ch.userData, du = C.dog.userData;
    { const gy = World.surfaceAt(P.pos.x, P.pos.z); if (P.pos.y < gy + 160) P.pos.y += (gy + 160 - P.pos.y) * Math.min(1, dt * 2); }
    const once = (k, s, d) => { if (!C.said[k]) { C.said[k] = 1; say(s, '', d); } };
    once('a', 'She is down there before you have landed. A small grey shape in the snow, where the street used to be.', 5);
    const dx = C.x - C.dog.position.x, dz = C.z - C.dog.position.z, d = Math.hypot(dx, dz);
    if (t > 2.5) { once('b', 'Something comes running through the snow, ears flapping. A dog. It has been waiting a very long time.', 5);
      if (d > 1.2) { const sp = Math.min(7, d) * dt; C.dog.position.x += dx / d * sp; C.dog.position.z += dz / d * sp; C.dog.position.y = World.meshHeight(C.dog.position.x, C.dog.position.z); C.dog.rotation.y = Math.atan2(dx, dz); for (let i = 0; i < 4; i++) du.legs[i].rotation.x = Math.sin(T * 14 + i * Math.PI) * 0.7; }
      else { for (let i = 0; i < 4; i++) du.legs[i].rotation.x = 0; C.dog.position.y = World.meshHeight(C.dog.position.x, C.dog.position.z) + Math.abs(Math.sin(T * 6)) * 0.25; }
      du.tail.rotation.y = Math.sin(T * 18) * 0.8; C.ch.rotation.y = Math.atan2(C.dog.position.x - C.x, C.dog.position.z - C.z); }
    if (d < 1.4) { once('c', 'She kneels down in the snow and puts her arms around its neck.', 5); u.legs[0].rotation.x = u.legs[1].rotation.x = -1.2; u.body.position.y = 0.95; u.arms[0].rotation.x = u.arms[1].rotation.x = -1.3; C.ch.position.y = C.y - 0.25; }
    if (t > 9) { once('d', 'Then the snow is empty, and there are no tracks at all.', 5); WO_M.opacity = Math.max(0, 0.55 - (t - 9) * 0.25); C.glow.position.y += dt * 4; }
    if (t > 12) { WO_M.opacity = 0.55; for (const q of C.objs) scene.remove(q); wo.cine = null; for (const f of wo.seated) f.removeFromParent(); wo.seated = [];
      mission.ghost.st = 'done'; save.keep = (save.keep || []).concat([['mitten', 'A child\'s grey mitten, knitted too big. It was on the seat when you looked back.', mission.ghost.V.name]]); save.woDone = (save.woDone || 0) + 1; persist();
      say('Behind you, the seats are empty. On one of them, a child\'s mitten.', '', 6); setTimeout(() => say('The others are gone as well. They got off somewhere along the way, wherever they needed to. Land at ' + mission.dest.name + '.', '', 7), 6500); }
  }
  function woCam() {
    const C = wo.cine; if (!C) return false; const t = C.t, a = 0.6 + t * 0.05;
    camera.position.set(C.x + Math.sin(a) * 15, Math.max(C.y + 6, World.meshHeight(C.x + Math.sin(a) * 15, C.z + Math.cos(a) * 15) + 2.5), C.z + Math.cos(a) * 15); camera.lookAt(C.x, C.y + 0.6, C.z);
    if (camera.fov !== 50) { camera.fov = 50; camera.near = 0.5; camera.updateProjectionMatrix(); } return true;
  }
  /* ================= Notizbuch (Tab): keine Marker, nur was der Pilot sich aufschreibt ================= */
  const notes = { open: false, el: null, t: 0 };
  function notesList() {
    const main = [], con = [], side = [], done = [], Q = save.sq || {}, I = save.ice || {}, A = save.aa || {};
    if (tutOn()) { const T = typeof save.tut === 'object' ? save.tut : {}, nx = TUT.find((q) => !T[q[0]]) || TUT[TUT.length - 1], n = TUT.filter((q) => T[q[0]]).length;
      main.push(['tut', '<b>Settling In.</b> ' + (n ? '' : 'You woke under a blanket you do not remember pulling up. Nobody else has a key. ') + 'Your hangar, your airfield. Learn your way around before the work starts. <span style="opacity:.6">(' + n + '/' + TUT.length + ')</span><br>' + nx[1], 'Settling In', nx[2]]); }
    else if (flOn()) { const on = mission && mission.o && mission.o.fl;
      main.push(['fl', '<b>First Light.</b> ' + (on ? 'Your first contract as your own boss. Bring it to Stillhaven.' : 'Your first contracts are on the desk in the hangar at Lantern Field, all three for Stillhaven. ' + (wx.k === 'blizzard' ? 'Wait for the blizzard to blow out, or sleep it off, then fly one of them.' : 'Fly one of them.')),
        'First Light', on ? 'Bring the contract to Stillhaven.' : wx.k === 'blizzard' ? 'Wait out the blizzard. Then take a contract from your desk at Lantern Field.' : 'Take a contract from your desk at Lantern Field to Stillhaven.']); }
    else main.push(['calm', 'Nothing presses for now. Fly, work, look around: the story will find you again.', 'For now', 'Nothing presses. Fly, work, look around.']);
    if (save.tut === 9) done.push('Settled in at Lantern Field. Who tucked you in that first night is still a question.');
    if (save.fl === 3) done.push('First Light: your first delivery as your own boss.');
    if (mission) { const o = objective(), mv = mission.mv || {};
      con.push(['con', '<b>' + (mv.tag || 'CONTRACT') + ' · ' + esc(mission.mv && mission.mv.name || mission.type) + '</b><br>' + (o && o.hint ? esc(o.hint.charAt(0).toUpperCase() + o.hint.slice(1)) + (o.label && o.hint !== 'land' ? ' (' + esc(o.label) + ')' : '') + '. ' : '') + 'Then land at ' + esc(mission.dest.name) + '.' + (mission.reward ? ' Pays ' + mission.reward + '.' : '')]); }
    else con.push(['nocon', 'No contract. The boards at the airfields have work.']);
    { const M = save.mcm || {}; if (M.inv && !M.met) side.push(['mcm', '<b>The blue shutters</b><br>Elisabeth McMurray asked you to visit her son Thomas. Their house is in Birchholm, a little outside the village, past the birches. Knock and say his mother sent you.']);
      else if (M.met) done.push('The blue shutters: you met Thomas McMurray in Birchholm. The chessboard is always set up.');
      if (M.cake === 1) side.push(['cake', '<b>A slice for Arthur</b><br>Rebecca wrapped a piece of apple cake for Arthur. Forty-four stairs up the Stillhaven tower.']); }
    if (Q.st === 1) side.push(['sq1', Q.vil ? 'The old squadron flew with you at dusk. In ' + esc(Q.vil) + ' there is a seer who felt them pass. Land nearby and walk into the village.' : 'The old squadron flew with you at dusk. Someone will call about it.']);
    if (Q.st === 2 && !(mission && mission.type === 'phantom')) side.push(['sq2', 'The seer showed you where the squadron fights. Talk to her again in ' + esc(Q.vil || 'her village') + '.']);
    if (Q.st >= 3 && !(save.ult && save.ult.prop && save.ult.prop.m && save.ult.prop.m.wing)) side.push(['sqraider', 'The Raider could fly like them now: the Phantom Flier refit, in the tuning shop.']);
    if (I.st === 1) side.push(['ice1', 'Something knocked under a frozen lake. In ' + esc(I.vil) + ' there is a woman who reads the ice. Walk into the village and find her.']);
    if (I.st === 2) side.push(['ice2', 'The ice-reader rides with you. Fly low over the lake and answer the knocks with the lights (L), back to front.']);
    if (I.st === 3) side.push(['ice3', 'Take the ice-reader to ' + esc(mission ? mission.dest.name : 'the nearest field') + '.']);
    if (A.on) side.push(['aa:' + A.name, esc(A.name) + ' woke up and fires at anything above the trees. Fly around it or very low. Its old radio still listens: whoever passes low over the roof might read something there.']);
    if (save.wdSeen && !save.wdKill) side.push(['wd', 'Something very tall walks the mountains at night. On foot, stay near the car or the aircraft. Explosives would do it. Dex Marlow keeps guns in a locked drawer, for the nights.']);
    if (bagCount('skull')) side.push(['skull', 'The wendigo skull is in the bag. Bring it home to Lantern Field.']);
    if (save.wdKill && !(save.ult && save.ult.jet && save.ult.jet.m && save.ult.jet.m.tele)) side.push(['tele', 'The Wraith could fold through shadows now: shadow teleport, in the tuning shop.']);
    { const N = save.ns || {}; if (!s12Open()) { } else if (N.n && !N.found) side.push(['ns' + N.n, nsNote()]); else if (N.found && !N.got) side.push(['nsf', 'A runway on a shelf of rock runs into the mountain at ' + esc(World.BUNKER.name) + '. The gate is open. Taxi all the way in.']); if (N.got) done.push('Found what the numbers were counting: the Wyvern, under a tarp, deep in the mountain.'); }
    { const R = save.bkRead || {}, n = Object.keys(R).length; if (R.orders || R.board || R.map) side.push(['es' + (R.orders ? 1 : 0) + (R.board ? 1 : 0) + (R.map ? 1 : 0), 'Papers at Site 12 name a second site: the <b>Electrosphere</b>. Somewhere inside a mountain; things were shipped there by road, never by air. Nobody was supposed to say the name.' + (R.map ? ' A pin on the map table, far in the mountains, marked only with an E.' : '')]); else if ((save.ns || {}).got && n < 6) side.push(['bk' + n, 'The hall at Site 12 is full of papers nobody came back for. On foot, have a look around (E to read).']); if (n >= 6) done.push('Read everything left at Site 12.'); }
    { const W = save.sw || {}; if (W.on && save.swSeen) side.push(['sw' + (W.n || 0), 'Old drones hang over the runway at ' + esc((World.AIRPORTS.find((a) => a.id === W.ap) || {}).name || 'an airfield') + '. They follow anything that shines: onboard lights (L), flares (F). The tower says old machines go to the Boneyard.']); if (W.gift) side.push(['swg', 'The swarm sleeps at the Boneyard now. Land there; they might have something for you.']); if (save.mtN) done.push('A blue moth flew beside you' + (save.mtN > 1 ? ' (' + save.mtN + ' nights)' : '') + '. Nobody you ask has seen one.'); if (W.n) done.push('Herded the swarm to the Boneyard' + (W.n > 1 ? ' (' + W.n + ' times)' : '') + '.'); }
    if (mission && mission.ghost && mission.ghost.st === 'ride') side.push(['wo', 'The grey passengers want to go to ' + esc(mission.ghost.V.name) + '. Fly low over it.']);
    if (save.jack && save.jack.st === 1) side.push(['jack', 'A man called Jack radioed from <b>Saltmere</b>: come over for a beer once you touch down. Land nearby and walk into the village.', 'A Beer with Jack', 'Land near Saltmere and find Jack in the village.']);
    if (save.jack && save.jack.st === 2) done.push('Had a beer with Jack in Saltmere.');
    { const S2 = save.rareSeen || {}, seen = Object.keys(S2), got = RARE.filter((q) => save.owned[q[0]]).length, open = seen.filter((k) => !save.owned[k]);
      if (seen.length && got < RARE.length) side.push(['rare' + seen.length + got, 'Rare aircraft stand in hangars at other airfields, never in any shop. ' + (open.length ? 'Still waiting for you: ' + open.map((k) => 'the <b>' + PLANES[k].name + '</b> at ' + esc((World.AIRPORTS.find((a) => a.id === S2[k]) || {}).name || '?')).join(', ') + '. ' : '') + 'Found ' + seen.length + ' of ' + RARE.length + ', bought ' + got + '. The big ones only fit the heavy hangars of large airports.', 'Rare aircraft', 'Look into the hangars of other airfields.']);
      if (got === RARE.length) done.push('Bought every rare aircraft that was out there.'); }
    if (Q.st >= 3) done.push('Flew with the lost squadron one last time.');
    if (save.wdKill) done.push('Killed something that walked on two legs.');
    if (save.wdHome) done.push('The skull sits on its plinth in the hangar.');
    if (save.woDone) done.push('Carried the waiting ones home' + (save.woDone > 1 ? ' (' + save.woDone + ' times)' : '') + '.');
    if (I.st >= 4) done.push('Answered the knocking under the ice.');
    for (const k of save.keep || []) if (k[0] === 'keycard') done.push('Put ' + esc(k[2]) + ' back to sleep.');
    const free = [['boards', 'The boards at the airfields always have work: mail, passengers, freight, the odd strange job.', 'Contracts', 'Take work from the board at any airfield.'],
      ['cork', 'The cork board inside a hangar has longer flights with stops on the way, and better pay.', 'Long flights', 'The cork board in a hangar has longer flights.'],
      ['explore', 'The map fills in where you have been. Settlements, wrecks and old sites are out there in the snow.', 'Explore', 'Fly somewhere you have not been.'],
      ['home', 'Lantern Field is yours: the hangar, the shop, the office and the snowcat.', 'Lantern Field', 'Spend some coins at home.']];
    return { main, con, side, done, free };
  }
  /* ================= Verfolgen: ein Eintrag aus dem Notizbuch steht klein im Bild ================= */
  const TRK = { main: ['THE STORY', '#e0b050'], side: ['SIDE STORY', '#8fbfe8'], con: ['CONTRACT', '#e8e2d0'], free: ['ON YOUR OWN', '#b8b4aa'] };
  const trkShort = (q) => q[3] || (q[1].replace(/<[^>]+>/g, '').match(/^.{1,150}?[.!?](\s|$)/) || [q[1].replace(/<[^>]+>/g, '').slice(0, 150)])[0].trim();
  function trkGet(L) {
    if (save.trk === 0) return null;
    const T = save.trk || { c: 'main' }, a = L[T.c] || [];
    let q = a.find((x) => x[0] === T.id);
    if (!q && (T.c === 'main' || T.c === 'con' || T.c === 'free')) q = a[0];
    if (!q) { save.trk = { c: 'main' }; return trkGet(L); }
    return { c: T.c, q };
  }
  function trkSet(c, id) { const T = save.trk; save.trk = T && T.c === c && (T.id === id || !T.id) ? 0 : { c, id }; persist(); trkL = null; Snd.click(); if (notes.open) notesDraw(); }
  let trkL = null, trkT = 0;
  function trkHtml(dt) {
    const now = performance.now(); if (!trkL || now > trkT) { trkL = notesList(); trkT = now + 700; }
    const t = trkGet(trkL); if (!t) return '';
    if (t.c === 'con' && mission) return '';
    const [nm, col] = TRK[t.c];
    return '<div class="trk" style="--tc:' + col + '"><small>' + nm + (t.q[2] ? ' · ' + esc(t.q[2]) : '') + '</small>' + trkShort(t.q) + '</div>';
  }
  function notesTick(dt) {
    notes.t -= dt; if (notes.t > 0 || !started) return; notes.t = 2;
    if (foot.on) tutHit('out');
    if (tutOn() && save.fl >= 2) { save.tut = 9; persist(); }
    const L = notesList(), seen = save.notesSeen = save.notesSeen || {}; let nw = null;
    for (const [id, txt] of L.side) if (!seen[id]) { seen[id] = 1; nw = txt; }
    if (nw) { persist(); say('✎ <i>Noted.</i> ' + nw.replace(/<[^>]+>/g, '').split('. ')[0] + '. <span style="opacity:.6">(Tab: notes)</span>', '', 4); }
    if (notes.open) notesDraw();
  }
  function notesDraw() {
    const L = notesList(), tk = trkGet(L), rows = notes.rows = [];
    const sec = (c, t, a) => '<div class="nh" style="color:' + TRK[c][1].replace('#e8e2d0', '#5a4a30').replace('#b8b4aa', '#6a6458').replace('#8fbfe8', '#3a6a96').replace('#e0b050', '#8a5a10') + '">' + t + '</div>' + (a.length ? a.map((q) => { const i = rows.length; rows.push([c, q[0]]); const on = tk && tk.c === c && tk.q[0] === q[0];
      return '<div class="ni' + (on ? ' trk' : '') + (notes.sel === i ? ' sel' : '') + '" data-i="' + i + '">' + (on ? '<b class="tkm">TRACKING</b> ' : '') + q[1] + '</div>'; }).join('') : '<div class="ni dim">Nothing for now.</div>');
    if (notes.sel == null) { notes.sel = 0; for (const c of ['main', 'side', 'con', 'free']) { for (const q of L[c]) { if (tk && tk.c === c && tk.q[0] === q[0]) { notes.sel = rows.length; } rows.push([c, q[0]]); } } rows.length = 0; }
    notes.el.innerHTML = '<div class="nw"><div class="nt">NOTES <span>↑↓ choose · Enter / click: track or stop tracking · Tab / Esc: close</span></div><div class="nb">' + sec('main', 'THE STORY', L.main) + sec('side', 'SIDE STORIES', L.side) + sec('con', 'CONTRACT', L.con) + sec('free', 'ON YOUR OWN', L.free) +
      (L.done.length ? '<div class="nh">DONE</div>' + L.done.map((t) => '<div class="ni done">' + t + '</div>').join('') : '') + '</div></div>';
  }
  function notesOpen(on) { notes.open = on; if (!notes.el) { notes.el = document.createElement('div'); notes.el.id = 'notes'; document.body.appendChild(notes.el);
      notes.el.addEventListener('click', (e) => { const d = e.target.closest('.ni[data-i]'); if (!d) return; const r = notes.rows[+d.dataset.i]; if (r) { notes.sel = +d.dataset.i; trkSet(r[0], r[1]); } }); }
    if (on) { tutHit('notes'); notes.sel = null; notesDraw(); Snd.click(); unlockPtr(); } notes.el.style.display = on ? 'flex' : 'none'; }
  addEventListener('keydown', (e) => { if (navTyping(e)) return; if (!started || ui.open || bag.open || dlg.open) return;
    if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); notesOpen(!notes.open); return; }
    if (notes.open && e.code === 'Escape') { notesOpen(false); e.stopImmediatePropagation(); } }, true);
  addEventListener('keydown', (e) => { if (navTyping(e)) return; if (!notes.open || !notes.el) return;
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp' || e.code === 'KeyS' || e.code === 'KeyW') { const n = (notes.rows || []).length; if (n) { notes.sel = (notes.sel + (e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : n - 1)) % n; notesDraw(); const el = notes.el.querySelector('.ni.sel'); if (el) el.scrollIntoView({ block: 'nearest' }); } e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyT') { const r = (notes.rows || [])[notes.sel]; if (r) trkSet(r[0], r[1]); e.preventDefault(); e.stopImmediatePropagation(); return; }
    const d = { PageDown: 500, PageUp: -500 }[e.code]; if (d) { notes.el.scrollTop += d; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('wheel', (e) => { if (notes.open && notes.el) notes.el.scrollTop += e.deltaY; }, { passive: true });

  /* ================= Erwachende Abwehr: eine Vorkriegs-Flakstellung schaltet sich wieder ein ================= */
  const aa = { g: null, lamp: null, dish: null, guns: [], cd: 0, warn: 0, lock: 0, near: false };
  const AA_NAMES = ['Grid Seven', 'Battery Wren-Nine', 'The Old Ninth', 'Station Kettle', 'Post Fourteen'];
  const apNear = (x, z) => World.AIRPORTS.filter((a) => !a.mimic && !a.gone).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  function aaSave() { return save.aa = save.aa || { on: 0 }; }
  function aaBuild(A) {
    const g = new THREE.Group(), L = (c, e) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: e || 0 }), y = World.meshHeight(A.x, A.z);
    const con = L(0x6a6c66), dk = L(0x2e3032), rs = L(0x5a4a3a);
    const add = (geo, m, x, yy, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(16, 5, 10), con, 0, 2.5, 0); add(new THREE.BoxGeometry(17, 0.8, 11), dk, 0, 5.2, 0);
    add(new THREE.BoxGeometry(2.4, 3.2, 0.3), rs, 0, 1.6, 5.1);   // die Tür mit der Schrift
    const mast = add(new THREE.CylinderGeometry(0.25, 0.35, 9, 6), dk, -5, 9, 0);
    const dish = new THREE.Group(); dish.position.set(-5, 13.5, 0); g.add(dish); { const d = new THREE.Mesh(new THREE.CylinderGeometry(3, 0.6, 1.2, 10, 1, true), L(0x8a8c88)); d.material.side = THREE.DoubleSide; d.rotation.x = 1.2; dish.add(d); }
    const lamp = Models.glowSprite(0xff3020, 10); lamp.position.set(-5, 14.8, 0); g.add(lamp);
    aa.guns = [];
    for (const [gx, gz] of [[26, 18], [-24, 20], [4, -28]]) { const gy = World.meshHeight(A.x + gx, A.z + gz) - y; add(new THREE.CylinderGeometry(3.2, 3.6, 1.6, 8), con, gx, gy + 0.8, gz);
      const tur = new THREE.Group(); tur.position.set(gx, gy + 2.2, gz); g.add(tur); const hd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), dk); tur.add(hd);
      const pv = new THREE.Group(); pv.position.y = 0.4; tur.add(pv); for (const s of [-0.45, 0.45]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5, 6), dk); b.rotation.x = Math.PI / 2; b.position.set(s, 0, -2.6); pv.add(b); }
      aa.guns.push({ tur, pv, x: A.x + gx, z: A.z + gz, y: y + gy + 2.6 }); }
    g.position.set(A.x, y, A.z); scene.add(g); aa.g = g; aa.dish = dish; aa.lamp = lamp; void mast;
  }
  function aaClear() { if (aa.g) { scene.remove(aa.g); aa.g = null; } aa.guns = []; }
  function aaWake() {   // nur auf einer echten Strecke: zwischen hier und dem Ziel
    const A = aaSave(); if (A.on || !mission || !mission.dest) return false;
    const d = Math.hypot(mission.dest.x - P.pos.x, mission.dest.z - P.pos.z); if (d < 11000) return false;
    for (let k = 0; k < 20; k++) { const f = 0.45 + Math.random() * 0.15, x = P.pos.x + (mission.dest.x - P.pos.x) * f + (Math.random() - 0.5) * 900, z = P.pos.z + (mission.dest.z - P.pos.z) * f + (Math.random() - 0.5) * 900;
      if (World.waterAt && World.waterAt(x, z)) continue; const h = World.meshHeight(x, z); if (h < 20 || Math.abs(World.meshHeight(x + 30, z) - h) > 6 || Math.abs(World.meshHeight(x, z + 30) - h) > 6) continue;
      { const n2 = apNear(x, z); if (n2 && Math.hypot(n2.x - x, n2.z - z) < 3000) continue; }
      Object.assign(A, { on: 1, x, z, name: AA_NAMES[Math.floor(Math.random() * AA_NAMES.length)], until: Date.now() + CYCLE * 1000 * (2 + Math.random() * 2), lockT: 0 }); persist();
      Snd.radio(); say('…all traffic toward ' + mission.dest.name + ': the old defense grid at ' + A.name + ' woke up last night. It is shooting at anything above the trees. Fly around it, or very low. Nobody knows how to switch it off any more.', 'RADIO', 9);
      return true; }
    return false;
  }
  function aaOff(how) {
    const A = aaSave(); if (!A.on) return; A.on = 0; A.cd = 1; save.aaCd = 3000 + Math.random() * 3000; persist();
    if (how === 'code') { if (aa.lamp) aa.lamp.visible = false; Snd.click(); say('The lamp on the mast goes out. One after another, the guns lower their barrels, slowly, like old dogs lying down.', '', 7);
      setTimeout(() => { aaClear(); }, 9000); save.coins += 90; updateCoins(); Snd.coin(); save.keep = (save.keep || []).concat([['keycard', 'A pre-war key card from ' + A.name + '. Someone wrote "for peace" on it in pencil.', A.name]]); persist();
      setTimeout(() => say('The route is open again. Somebody at the platform will pay for that: +90 coins.', 'RADIO', 6), 7500); }
    else { say(A.name + ' goes up in a long, tired fire. The radar mast leans, and falls into the snow.', '', 6); aaClear(); }
  }
  function aaTick(dt) {
    const A = aaSave();
    if (!A.on) { if (save.aaCd === undefined) save.aaCd = 1200 + Math.random() * 1800; if (mode === 'flying' && !P.onGround && mission && !save.peaceful && !WT.on) { save.aaCd -= dt; if (save.aaCd <= 0) { save.aaCd = 2500 + Math.random() * 3000; if (Math.random() < 0.5) aaWake(); } } return; }
    if (Date.now() > A.until) { A.on = 0; persist(); aaClear(); say('Word on the radio: ' + A.name + ' has gone quiet again by itself. Nobody knows why it stopped. Nobody knows why it started.', 'RADIO', 7); return; }
    const d = Math.hypot(P.pos.x - A.x, P.pos.z - A.z);
    if (d < 7000 && !aa.g) aaBuild(A); if (d > 9000 && aa.g) aaClear(); if (!aa.g) return;
    aa.dish.rotation.y += dt * 1.4; aa.lamp.visible = (T % 1.2) < 0.6;
    const tx = foot.on ? foot.x : P.pos.x, tz = foot.on ? foot.z : P.pos.z;
    for (const q of aa.guns) { const a = Math.atan2(-(tx - q.x), -(tz - q.z)); q.tur.rotation.y += (((a - q.tur.rotation.y + Math.PI) % 6.283 + 6.283) % 6.283 - Math.PI) * Math.min(1, dt * 2); }
    if (A.lockT > 0) A.lockT -= dt;
    if (mode !== 'flying' || foot.on || save.peaceful) return;
    const agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z), seen = d < 3800 && agl > 70 + Math.min(80, d / 40);
    if (d < 5500 && !aa.near) { aa.near = true; Snd.aaTone(); say('A dry warning tone on a frequency nobody uses any more. ' + A.name + ' has found you.', '', 5); } if (d > 6500) aa.near = false;
    for (const q of aa.guns) { const e = Math.atan2(agl + 40, Math.max(50, d)); q.pv.rotation.x += (e - q.pv.rotation.x) * Math.min(1, dt * 2); }
    if (d < 260 && agl < 110 && !A.read && !dlg.open) { A.read = 1; aaRadio(); }
    if (d > 900) A.read = 0;
    if (!seen) return; aa.cd -= dt; if (aa.cd > 0) return; aa.cd = 0.8 + Math.random() * 1.1;
    const q = aa.guns[Math.floor(Math.random() * aa.guns.length)], o = new THREE.Vector3(q.x, q.y, q.z), tt = o.distanceTo(P.pos) / 520, aim = P.pos.clone().addScaledVector(P.vel, tt * 0.85), sp = 40 + d / 30, ck = P.cloak ? 5 : 1;
    aim.x += (Math.random() - 0.5) * sp * ck; aim.y += (Math.random() - 0.5) * sp * 0.6 * ck; aim.z += (Math.random() - 0.5) * sp * ck;
    const g = Models.glowSprite(0xff5030, 14); g.position.copy(o); scene.add(g); flak.push({ g, v: aim.sub(o).normalize().multiplyScalar(520), life: tt * 1.2 + 0.6 });
    if (Math.random() < 0.5) Snd.cannon && Snd.cannon();
  }
  function aaDoor() {   // zu Fuß an der Tür: ein Vorkriegs-Terminal
    const A = aaSave(); if (!A.on || !aa.g) return false; const [x, z] = [A.x, A.z + 5.6]; if (Math.hypot(foot.x - x, foot.z - z) > 4) return false;
    if (A.lockT > 0) { say('The terminal is locked. A red light counts down: ' + Math.ceil(A.lockT) + '.', '', 3); return true; }
    const codes = ['7-3-1', '1-3-7', '3-7-1', '7-1-3'].sort(() => Math.random() - 0.5);
    dlgShow(A.name.toUpperCase(), 'A green screen under a layer of frost.<br><b>AUTOMATIC DEFENSE ACTIVE. ENTER STANDBY CODE.</b><br><i>Stencilled on the door, half under the frost: "IN CASE OF PEACE: SEVEN, THEN THREE, THEN ONE."</i>',
      codes.map((c) => ({ t: 'Enter ' + c, f: () => { dlgClose(); if (c === '7-3-1') aaOff('code'); else { A.lockT = 60; Snd.aaTone(); say('WRONG CODE. LOCKOUT. Above you, three turrets turn toward the door. They do not fire at people. Probably.', '', 6); } } })).concat([{ t: 'Leave it.', f: null }]));
    return true;
  }
  function aaRadio() {   // tief über dem Dach: unter dem Mindestwinkel der Geschütze, und die Schrift auf dem Dach ist lesbar
    const A = aaSave(); if (A.lockT > 0) { say('The old band only hisses. ' + A.name + ' is not listening yet: ' + Math.ceil(A.lockT) + ' s.', '', 3); return; }
    const codes = ['7-3-1', '1-3-7', '3-7-1', '7-1-3'].sort(() => Math.random() - 0.5);
    dlgShow(A.name.toUpperCase(), 'You pass low over the roof, under the guns. Painted on the concrete, half under the frost: <i>"IN CASE OF PEACE: SEVEN, THEN THREE, THEN ONE."</i><br>On a band nobody uses any more, the station is still listening.<br><b>AUTOMATIC DEFENSE ACTIVE. TRANSMIT STANDBY CODE.</b>',
      codes.map((c) => ({ t: 'Transmit ' + c, f: () => { dlgClose(); if (c === '7-3-1') aaOff('code'); else { A.lockT = 60; Snd.aaTone(); say('WRONG CODE. LOCKOUT. The guns swing round faster than anything that old should move.', '', 6); } } })).concat([{ t: 'Not now.', f: null }]));
  }
  function aaNear() { const A = aaSave(); return A.on && aa.g && foot.on && Math.hypot(foot.x - A.x, foot.z - A.z - 5.6) < 4; }

  /* ================= Klopfen unter dem Eis ================= */
  const ice = { taps: [], last: 0, play: 0, cine: null };
  function iceSave() { return save.ice = save.ice || { st: 0 }; }
  const ICE_MAGE = { look: { coat: 0x2a4a5a, scarf: 0x9ad8e8, hair: 0xd8d8e0, pants: 0x22303a, skin: 0xd8c0a8, hat: 0x1a2a34 }, spot: 'hall', anim: 'still', title: 'the ice-reader', v: [0.95, 0.85], hi: [], ask: [] };
  const onLake = (x, z) => World.meshHeight(x, z) < 9.5 && !(World.waterAt && World.waterAt(x, z)) && World.iceAt(x, z) <= 0;
  function iceTick(dt) {
    const I = iceSave();
    if (I.st === 0) {
      if (mode !== 'flying' || P.onGround || !started || dayCycle().k > 0.25 || mission) return;
      if (save.iceCd === undefined) save.iceCd = 600 + Math.random() * 900; save.iceCd -= dt; if (save.iceCd > 0) return;
      const agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z); if (agl > 260 || !onLake(P.pos.x, P.pos.z)) return;
      save.iceCd = 900;
      const V = World.SETTLE.filter((q) => q.kind === 'village').sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; if (!V) return;
      Object.assign(I, { st: 1, x: P.pos.x, z: P.pos.z, vil: V.name, pat: [1 + Math.floor(Math.random() * 3), 2 + Math.floor(Math.random() * 3), 1 + Math.floor(Math.random() * 2)] }); persist();
      Snd.knock(3, 0.5); say('Something knocks. Not on the aircraft. Below it. Under the ice, three slow knocks, loud enough to hear over the engine.', '', 7);
      setTimeout(() => say('In ' + V.name + ' they say there is a woman who reads the ice. She would know what knocks.', '', 6), 8000); return;
    }
    if (I.st === 2 && mission && mission.ice && mode === 'flying' && !P.onGround) {
      const dI = Math.hypot(P.pos.x - I.x, P.pos.z - I.z), agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z);
      if (dI < 1200 && agl < 160 && !I.told) { I.told = 1; ice.play = 5; say('"Low. Lower. Circle." The ice-reader presses her hands to the floor. "It knocks a question. We answer with light, back to front: that is how the fishers did it, so it knows we are not more of it. Flash the lights with L. Wait between the groups."', 'THE ICE-READER', 11); }
      if (I.told && dI < 1600 && !ice.cine) { ice.play -= dt;
        if (ice.play <= 0 && !ice.taps.length) { ice.play = 15; let t = 0; for (const n of I.pat) { setTimeout(() => Snd.knock(n, 0.42), t * 1000); t += n * 0.42 + 1.2; }
          setTimeout(() => say('Under the ice: ' + I.pat.map((n) => '•'.repeat(n)).join('   '), '', 5), 300); }
        if (ice.taps.length && performance.now() - ice.last > 3000) iceJudge(); }
      if (I.told && dI > 2500 && !ice.cine) { I.told = 0; say('"Back," she says. "It cannot hear us from here."', 'THE ICE-READER', 4); }
    }
    if (ice.cine) iceCineTick(dt);
  }
  function iceTap() { const I = iceSave(); if (!(I.st === 2 && I.told && mode === 'flying' && !foot.on && !ice.cine)) return false; lightsOn = !lightsOn; Interiors.setLights(lightsOn); setTimeout(() => { lightsOn = !lightsOn; Interiors.setLights(lightsOn); }, 180); Snd.click(); ice.taps.push(performance.now()); ice.last = performance.now(); ice.play = 14; return true; }
  function iceJudge() {
    const I = iceSave(), g = []; let n = 0, prev = 0; for (const t of ice.taps) { if (prev && t - prev > 900) { g.push(n); n = 0; } n++; prev = t; } g.push(n); ice.taps = []; ice.lastG = g;
    const want = I.pat.slice().reverse();
    if (g.join() === want.join()) iceSolved();
    else { Snd.knock(1, 0.1); say(bagPick('iceWrong', ['Silence. Then the ice cracks, a long white line, very close. "Not like that," she whispers. "Back to front."', 'Nothing answers. The ice-reader shakes her head. "It heard ' + g.join(', ') + '. Listen again."']), 'THE ICE-READER', 5); ice.play = 4; }
  }
  function iceSolved() {
    const I = iceSave(); say('For a long moment, nothing. Then, from very far below, one knock. Gentle. Like a hand on a door.', '', 6); Snd.deep();
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x0a1a28, transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(26 - Math.abs(i - 4) * 1.4, 22), mat); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.25, -i * 21); g.add(s); }
    const eye = Models.glowSprite(0x7ae0ff, 9); eye.position.set(6, 0.6, 4); g.add(eye);
    const a = Math.random() * 6.283; g.rotation.y = a; g.scale.setScalar(2.2); g.position.set(I.x - Math.sin(a) * 260, World.meshHeight(I.x, I.z) + 0.4, I.z - Math.cos(a) * 260); scene.add(g);
    ice.cine = { t: 0, g, mat, eye, a };
  }
  function iceCineTick(dt) {
    const C = ice.cine, I = iceSave(); C.t += dt; const t = C.t;
    C.mat.opacity = Math.min(0.55, t * 0.12) * (t > 14 ? Math.max(0, 1 - (t - 14) / 3) : 1); C.eye.material.opacity = C.mat.opacity * 1.6;
    C.g.position.x += Math.sin(C.a) * 22 * dt; C.g.position.z += Math.cos(C.a) * 22 * dt;
    if (t > 4 && !C.s1) { C.s1 = 1; say('Under the ice, a shadow. It passes beneath your wings, the whole length of the lake. It takes a long time to pass.', '', 7); }
    if (t > 11 && !C.s2) { C.s2 = 1; say('"It was not knocking to get out," the ice-reader says. "It was counting us. Now it knows we answer."', 'THE ICE-READER', 7); }
    if (t > 17) { scene.remove(C.g); ice.cine = null; I.st = 3; persist();
      say('"Take me home now," she says. Then, kinder: "You answered well." Land at ' + (mission ? mission.dest.name : 'the next field') + '.', 'THE ICE-READER', 7); }
  }
  function iceTalk(n) {
    const I = iceSave();
    if (I.st >= 3) { dlgShow(n.name, bagPick('ice3', ['The ice is quiet this winter. Quiet is not the same as empty.', 'Do not land on the big lakes at night for a while. It is only a feeling.', 'You knocked well. Most people knock like they are in a hurry.']), [{ t: 'Goodbye.', f: null }]); return; }
    const come = { t: 'Come with me.', f: () => { dlgClose(); const dest = apNear(I.x, I.z); startMission({ v: 'ice', cat: 'small', dest, origin: dest, dist: Math.hypot(I.x - P.pos.x, I.z - P.pos.z), reward: 0 }, dest); mission.ice = 1; I.st = 2; I.landed = 0; I.told = 0; persist();
        if (vil.npcs) { const k = vil.npcs.findIndex((q) => q.id === 'icemage'); if (k >= 0) { vil.npcs[k].g.visible = false; } } say('She takes the seat behind you and puts her hands flat on the floor, as if listening to it. Fly low over the lake where you heard the knocking.', '', 7); } };
    const cv = convo(n.name, { id: 'ice', hub: ['Ask, if you must. The ice is patient. I am less so.'], extra: () => [come],
      topics: {
        under: { root: true, q: 'What is under the ice?', a: 'Water. Cold. Something that was there before the lakes froze, and does not like to be ignored. That is all I know, and it is more than I would like.', then: ['how'] },
        how: { q: 'How do you know it is there?', a: 'I read the ice, the way your mother read the weather. Cracks, colours, the sound it makes at dawn. This winter it sounds like someone tapping on a window from the inside. Politely. For now.', then: ['knock'] },
        knock: { q: 'What happens if nobody answers?', a: 'Then it knocks louder. And one night a whole lake opens, and a village on its shore wakes up to water where the road was. ... That is why we go. We tell it we are only people, and that we are sorry for the noise.', opts: () => [come], then: [] } } });
    cv.hub('You heard it knocking. I can see it on you, like frost. Fly me there. I will tell it we are only people.');
  }
  /* ================= Die Stimme im Funk: jemand, den du kennst, bittet dich zu landen ================= */
  const call = { t: 0 };
  function callPeople() {   // nur Menschen, die man schon getroffen hat
    const out = [];
    if (save.marlowN) out.push({ name: 'DEX MARLOW', v: 'DEX MARLOW', real: 'Ha! You want proof? I once sold you a car with a blanket in the back, and you did not even haggle. Now please hurry.' });
    for (const q of (save.co && save.co.pil) || []) { const P2 = CO_PEOPLE.find((c) => c[0] === q.name); out.push({ name: q.name.toUpperCase(), v: q.name.toUpperCase(), real: 'Proof? ' + (P2 ? P2[1] : 'I work for you.') + ' Satisfied? Then come.' }); }
    for (const S of World.SETTLE) { const V = save.vil && save.vil[S.name]; if (!V || !S.lay && !S.name) continue;
      for (const c of vilCast(S)) if (V[c.id] && c.R.ask && c.R.ask.length && c.id !== 'grey' && c.id !== 'dance') out.push({ name: c.name.toUpperCase(), v: c.name.toUpperCase(), where: S.name, real: c.R.ask[0][1] }); }
    return out;
  }
  function callRemote() {   // abgelegene Plätze: weit weg von allen anderen
    const ok = World.AIRPORTS.filter((a) => !a.own && !a.mimic && !a.gone && !(a.heliOnly && !spec().heli)).map((a) => ({ a, d: Math.hypot(a.x - P.pos.x, a.z - P.pos.z) })).filter((q) => q.d > 3500 && q.d < 18000);
    for (const q of ok) { let m = 1e9; for (const b of World.AIRPORTS) if (b !== q.a) m = Math.min(m, Math.hypot(b.x - q.a.x, b.z - q.a.z)); q.rem = m; }
    ok.sort((x, y) => y.rem - x.rem); return ok.length ? ok[Math.floor(Math.random() * Math.min(3, ok.length))].a : null;
  }
  function callTick(dt) {
    if (mode !== 'flying' || P.onGround || !started || mission || WT.on || cr.active || sq.on || dlg.open) return;
    if (save.callCd === undefined) save.callCd = 900 + Math.random() * 900;
    save.callCd -= dt; if (save.callCd > 0) return; save.callCd = 1400 + Math.random() * 1600;
    const ppl = callPeople(); if (!ppl.length) return; const who = ppl[Math.floor(Math.random() * ppl.length)];
    const mim = save.peaceful ? null : World.AIRPORTS.find((a) => a.mimic && a.mimic !== 'illusion' && !a.gone && !a.dead && Math.hypot(a.x - P.pos.x, a.z - P.pos.z) > 3000 && Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < 16000);
    const r = Math.random(), kind = mim && r < 0.3 ? 'mimic' : r < (mim ? 0.62 : 0.45) || save.peaceful ? 'real' : 'fake', ap = kind === 'mimic' ? mim : callRemote(); if (!ap) return;
    callRing(who, kind, ap);
  }
  function callRing(who, kind, ap) {
    Snd.radio(); Snd.radioHiss(3);
    const plea = bagPick('callPlea', ['Pilot? Pilot, it is me. I am at ' + ap.name + '. Something has happened. Please come, please land here.', 'Is this you? Oh, thank God. I am at ' + ap.name + '. I cannot explain on the radio. Just land, please.', 'It is me. At ' + ap.name + '. I need you here. Nobody else is listening.']);
    const ask = () => { const ans = kind === 'real' ? who.real : kind === 'mimic' ? bagPick('callMim', ['…land… the lights are on for you… land…', '…' + ap.name + '… ' + ap.name + '… the runway is clear… it is so clear…']) : bagPick('callFake', ['That is a strange question. Land, and ask me again.', 'Just land. Please. I will tell you everything when you land.', '…something only I would know? Something only I would know. Something only I would know.']);
      dlgShow(who.v, ans, [{ t: 'I am on my way.', f: go }, { t: 'No. I am not coming.', f: no }]); };
    const go = () => { dlgClose(); startMission({ v: 'call', cat: 'small', dest: ap, origin: ap, dist: Math.hypot(ap.x - P.pos.x, ap.z - P.pos.z), reward: 0, call: { kind, who } }, ap); mission.callKind = kind; mission.callWho = who; say('Course for ' + ap.name + '. The radio has gone quiet.', '', 4); };
    const no = () => { dlgClose(); say(kind === 'real' ? 'The line goes quiet. A minute later, a small, tired "all right."' : bagPick('callNo', ['The voice stops in the middle of a word. The static that follows sounds pleased with itself.', 'Silence. Then, very close, someone laughs in a voice that is not theirs at all.']), '', 5); };
    dlgShow(who.v, plea + (who.where ? '' : ''), [{ t: 'Ask something only ' + who.name.split(' ')[0].charAt(0) + who.name.split(' ')[0].slice(1).toLowerCase() + ' would know.', f: ask }, { t: 'I am on my way.', f: go }, { t: 'Ignore it.', f: no }]);
  }
  function callArrive(ap) {
    const k = mission.callKind, who = mission.callWho || { name: 'someone' };
    if (k === 'real') { const H = homeSave(), cand = Hangars.FURN.filter((f) => !f[4] && f[2] > 0 && !((H.inv || {})[f[0]] > 0)), f = cand[Math.floor(Math.random() * cand.length)], c = 40 + Math.floor(Math.random() * 50);
      save.coins += c; updateCoins(); Snd.coin(); let gift = '';
      if (f) { H.inv = H.inv || {}; H.inv[f[0]] = 1; gift = ' They insist you take something for your trouble: a ' + f[1] + '. It will be waiting in the hangar store.'; }
      persist(); return 'It really was ' + who.name.toLowerCase().replace(/(^|\s)\w/g, (m) => m.toUpperCase()) + '. A broken heater, a frightened evening, and nobody else who would answer. You fix what you can. +' + c + ' coins.' + gift; }
    Snd.scare(); setTimeout(() => say('Nobody came out to meet you. Nobody was ever going to.', '', 5), 1500);
    return bagPick('callEmpty', ['Nobody is here. The hangar is dark and cold. In the snow at the end of the runway: footprints, bare, much too long, leading into the trees.', 'The field is empty. The radio in the hut is unplugged, and has been for years. There is frost inside the headset.', 'There is no one. Just one set of tracks around your aircraft, made while you were landing.']);
  }
  /* ================= Die verlorene Staffel: vier Raider aus dem ersten Kriegswinter ================= */
  const sq = { on: false, ph: '', t: 0, ships: [], lead: new V3(), dir: new V3(0, 0, -1), v: 62, form: 0, lost: 0, said: {}, hud: null, cine: null, balls: [], callT: 0 };
  const SQ_OFF = [[0, 0, 0], [-45, 4, 34], [45, -4, 34], [90, -8, 68]], SQ_SLOT = [-90, 8, 68], SQ_NEED = 75;
  const sqSave = () => save.sq = save.sq || { st: 0 };
  const GHOST_M = new THREE.MeshBasicMaterial({ color: 0xb8ffd8, transparent: true, opacity: 0.85, depthWrite: false });
  function sqPilot() {   // ein Pilot in alter Fliegerkombi, der Arm kann grüßen
    const f = new THREE.Group(), b = (w, h, d, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), GHOST_M); o.position.set(x, y, z); (par || f).add(o); return o; };
    b(0.5, 0.6, 0.34, 0, 0.3, 0); const head = new THREE.Group(); head.position.set(0, 0.78, 0); f.add(head);
    const hm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), GHOST_M); head.add(hm); b(0.34, 0.1, 0.1, 0, 0.02, -0.17, head); b(0.44, 0.08, 0.3, 0, 0.12, 0.02, head);   // Brille, Kappe
    const arm = new THREE.Group(); arm.position.set(0.27, 0.55, 0); f.add(arm); b(0.11, 0.5, 0.11, 0, -0.25, 0, arm);
    b(0.11, 0.4, 0.11, -0.27, 0.32, -0.14); f.userData = { head, arm }; return f;
  }
  function sqShipModel() { const m = Models.ultLook('prop', BUILD.prop()), pl = sqPilot(); pl.position.set(0, 0.4, 0.15); pl.scale.setScalar(1.25); m.group.add(pl); m.pilot = pl; scene.add(m.group); return m; }
  function sqGhostify(g) { const mt = new THREE.MeshBasicMaterial({ color: 0x8a7aff, transparent: true, opacity: 0.42, depthWrite: false });
    g.traverse((o) => { if (o.isMesh) o.material = o === g.userData.lamp ? new THREE.MeshBasicMaterial({ color: 0xc8a0ff, fog: false }) : mt; if (o.isSprite) o.material.color = new THREE.Color(0xb090ff); }); }
  function sqFree() { for (const c of sq.ships) scene.remove(c.m.group); sq.ships.length = 0; for (const b of sq.balls) scene.remove(b.g); sq.balls.length = 0; sq.on = false; sq.ph = ''; sq.cine = null; if (sq.hud) sq.hud.style.display = 'none'; }
  const sqRight = (o) => o.set(-sq.dir.z, 0, sq.dir.x);
  function sqAt(off, out) { const r = sqRight(_sqr); return out.copy(sq.lead).addScaledVector(r, off[0]).add(_squ.set(0, off[1], 0)).addScaledVector(sq.dir, -off[2]); }
  const _sqr = new V3(), _squ = new V3(), _sqp = new V3();
  function sqSpawn(kind) {
    sqFree(); const f = forward(new V3()); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize();
    Object.assign(sq, { on: true, ph: kind, t: 0, form: 0, lost: 0, said: {} }); sq.dir.copy(f); sq.v = Math.max(58, (spec().stall || 40) * 1.25);
    if (kind === 'fly') { sq.lead.copy(P.pos).addScaledVector(f, 700); sq.lead.y = Math.max(P.pos.y + 20, World.surfaceAt(sq.lead.x, sq.lead.z) + 220); }
    else sq.lead.copy(mission.center).setY(World.surfaceAt(mission.center.x, mission.center.z) + 170);
    for (let i = 0; i < 4; i++) sq.ships.push({ m: sqShipModel(), i, a: i * 1.57, cd: 2 + i * 0.9 });
    if (!sq.hud) { sq.hud = document.createElement('div'); sq.hud.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);font:12px monospace;letter-spacing:.18em;color:#a8ffd0;text-shadow:0 0 6px #2a8a5a;pointer-events:none;z-index:6'; document.body.appendChild(sq.hud); }
    Snd.cloak(true);
  }
  function sqShipPose(c, p, dir, dt, roll) { const g = c.m.group; g.position.copy(p); g.lookAt(_sqp.copy(p).sub(dir)); if (roll) g.rotateZ(roll); for (const q of c.m.props) q.rotation.z += 40 * dt; if (c.m.ultFx) c.m.ultFx.anim(T, { mode: '' }); }
  function sqPickVil() {
    const Q = sqSave(); if (Q.vil) return; let b = null, bd = 1e12;
    for (const S of World.SETTLE) { if (S.kind !== 'village' || S.survivors === false) continue; const d = Math.hypot(S.x - P.pos.x, S.z - P.pos.z); if (d < bd) { bd = d; b = S; } }
    if (b) { Q.vil = b.name; persist(); }
  }
  function sqTick(dt) {
    const Q = sqSave();
    if (sq.callT > 0 && (sq.callT -= dt) <= 0) { sqPickVil(); Snd.radio(); const L = ['…to the pilot who flew with the old Raiders this evening… this is ' + Q.vil + '…', '…our seer felt them pass over. She says they were not sad, for once. She would like to meet you. She will be by the hall…'];
      L.forEach((t, i) => setTimeout(() => say(t, 'RADIO', 6), i * 6200)); }
    // seltene Begegnung in der Dämmerung, später auch über den Phantomstellungen
    if (!sq.on) {
      if (mission && mission.mv.sq && targetsLeft() > 0 && mode === 'flying' && mission.center.distanceTo(_sqp.set(P.pos.x, 0, P.pos.z)) < 3500) { sqSpawn('attack'); say('The Raiders come out of the veil and fall in around you. They have done this before, a long time ago.', '', 6); return; }
      if (mode !== 'flying' || P.onGround || !started || mission || WT.on || cr.active) return;
      const k = dayCycle().k, dusk = k > 0.04 && k < 0.7, agl = P.pos.y - World.surfaceAt(P.pos.x, P.pos.z);
      if (save.sqCd === undefined) save.sqCd = 500 + Math.random() * 700;
      if (dusk && agl > 120) save.sqCd -= dt; if (save.sqCd > 0) return;
      save.sqCd = Q.st >= 3 ? 2400 + Math.random() * 2400 : 900 + Math.random() * 900; sqSpawn('fly'); return;
    }
    sq.t += dt; const S = sq;
    if (S.ph === 'fly' || S.ph === 'peel') {
      if (S.ph === 'fly') { S.dir.applyAxisAngle(_squ.set(0, 1, 0), Math.sin(S.t * 0.07) * 0.012 * dt); }
      const ahead = _sqp.copy(S.lead).addScaledVector(S.dir, 400), ty = Math.max(World.surfaceAt(ahead.x, ahead.z), World.surfaceAt(S.lead.x, S.lead.z)) + 210;
      S.lead.y += Math.max(-8, Math.min(8, (ty - S.lead.y) * 0.4)) * dt; S.lead.addScaledVector(S.dir, S.v * dt);
      for (const c of S.ships) { const p = sqAt(SQ_OFF[c.i], new V3()); p.y += Math.sin(T * 0.9 + c.i) * 1.2;
        if (S.ph === 'peel') { const u = Math.max(0, S.t - c.i * 1.4); p.y += u * u * 7; c.m.group.visible = u < 4.5 || Math.sin(T * 40) > 0.5 && u < 5.2; sqShipPose(c, p, _sqr.copy(S.dir).setY(Math.min(1.2, u * 0.4)).normalize(), dt, 0); }
        else sqShipPose(c, p, S.dir, dt, Math.sin(T * 0.7 + c.i) * 0.04); }
      if (S.ph === 'peel') { if (S.t > 10) { sqFree(); } return; }
      const slot = sqAt(SQ_SLOT, new V3()), d = P.pos.distanceTo(slot), dl = P.pos.distanceTo(S.lead);
      if (d < 140 && mode === 'flying') { S.form += dt; S.lost = Math.max(0, S.lost - dt); } else if (dl > 450 || mode !== 'flying') S.lost += dt;
      const n = Math.round(S.form / SQ_NEED * 10); S.hud.style.display = 'block'; S.hud.textContent = 'IN FORMATION  ' + '▮'.repeat(n) + '▯'.repeat(10 - n) + (d < 140 ? '' : '   · fall in behind, left');
      const once = (k2, t, who, dur) => { if (!S.said[k2]) { S.said[k2] = 1; say(t, who || '', dur || 5); } };
      if (S.t > 1) once('a', 'Shapes in the fog ahead. Four old Raiders, flying in formation. Their paint is from before the war, and you can see the clouds through it.', '', 7);
      if (S.t > 9 && S.form < 1) once('b', 'The last one rocks its wings. There is a gap in the formation, behind and to the left. It is the shape of a fifth aircraft.', '', 6);
      if (S.form > 20) once('c', 'Nobody speaks on the radio. You can hear four engines that are not there.', '', 5);
      if (S.form > 45) once('d', 'The lead pilot lifts a hand from the stick, as if to point at something far ahead.', '', 5);
      if (S.form > 62) once('e', 'Below, the ground changes: old trenches under the snow, in long straight lines.', '', 5);
      if (S.form >= SQ_NEED) { S.ph = 'peel'; S.t = 0; S.hud.style.display = 'none';
        say('Over the old front they pull up, one after another, and climb into the veil until there is nothing to follow.', '', 7);
        if (Q.st === 0) { Q.st = 1; save.keep = (save.keep || []).concat([['wings', 'A pilot\'s wing badge, old and cold as frost. It was on the seat beside you when you looked.', 'the old front']]); persist(); setTimeout(() => say('Keepsake: a pilot\'s wing badge. You did not see where it came from.', '', 5), 8000); sq.callT = 40; }
        return; }
      if (S.lost > 18) { say('They fade into the fog. They were never going to wait long.', '', 5); sqFree(); save.sqCd = 700; }
      return;
    }
    if (S.ph === 'attack') {
      const c0 = mission && mission.center; if (!mission || !mission.mv.sq) { sqFree(); return; }
      const gy = World.surfaceAt(c0.x, c0.z) + 170, near = Math.hypot(P.pos.x - c0.x, P.pos.z - c0.z) < 2200;
      for (const c of S.ships) { c.a += dt * S.v / (300 + c.i * 50); const r = 300 + c.i * 50, p = new V3(c0.x + Math.cos(c.a) * r, gy + Math.sin(c.a * 2 + c.i) * 25 + c.i * 12, c0.z + Math.sin(c.a) * r);
        const dir = new V3(-Math.sin(c.a), 0, Math.cos(c.a)); sqShipPose(c, p, dir, dt, -0.35);
        if (!near || targetsLeft() === 0) continue; c.cd -= dt; if (c.cd > 0) continue; c.cd = 2.2 + Math.random() * 1.4;
        const al = mission.targets.filter((t) => t.alive); const t = al[Math.floor(Math.random() * al.length)]; if (!t) continue;
        const g = Models.glowSprite(0x7aff9a, 9); g.position.copy(p); scene.add(g); S.balls.push({ g, a: p.clone(), t: 0, tgt: t }); }
      if (!near && !S.said.w) { S.said.w = 1; say('They circle over the positions and wait. They will not go in without you.', '', 5); }
      for (let i = S.balls.length - 1; i >= 0; i--) { const b = S.balls[i]; b.t += dt / 1.3; const q = Math.min(1, b.t); b.g.position.lerpVectors(b.a, b.tgt.pos, q); b.g.position.y += Math.sin(q * Math.PI) * 30;
        if (q >= 1) { scene.remove(b.g); S.balls.splice(i, 1); const fl = Models.glowSprite(0x7aff9a, 70); fl.position.copy(b.tgt.pos); scene.add(fl); setTimeout(() => scene.remove(fl), 260); if (b.tgt.alive) damageTarget(b.tgt, 34); } }
      if (targetsLeft() === 0 && mode === 'flying' && P.pos.y - World.surfaceAt(P.pos.x, P.pos.z) > 50) { for (const b of S.balls) scene.remove(b.g); S.balls.length = 0; S.ph = 'cine'; S.cine = { t: 0 }; msgQ.length = 0; S.ships.slice(1).forEach((c) => c.m.group.visible = false); }
      return;
    }
    if (S.ph === 'cine') {
      const C = S.cine, c = S.ships[0], g = c.m.group, u = c.m.pilot.userData; C.t += dt; grace = Math.max(grace, 0.5);
      const R = _sqr.set(1, 0, 0).applyQuaternion(P.quat), F = new V3(0, 0, -1).applyQuaternion(P.quat), Up = new V3(0, 1, 0).applyQuaternion(P.quat), e = Math.max(0, C.t - 5.5);
      g.position.copy(P.pos).addScaledVector(R, 24 + e * e * 10).addScaledVector(Up, 1 + e * e * 5).addScaledVector(F, e * 6); g.quaternion.copy(P.quat); if (e > 0) g.rotateZ(-Math.min(1.1, e * 0.7));
      for (const q of c.m.props) q.rotation.z += 40 * dt; c.m.ultFx.anim(T, { mode: '' });
      u.head.rotation.y = C.t > 0.8 && C.t < 5.6 ? Math.min(1.1, (C.t - 0.8) * 1.5) : 0;
      const sal = C.t > 2 && C.t < 4.6 ? Math.min(1, (C.t - 2) * 2.5, (4.6 - C.t) * 2.5) : 0; u.arm.rotation.x = -2.5 * sal; u.arm.rotation.z = 0.95 * sal;
      g.visible = C.t < 8.2 || Math.sin(T * 40) > 0.3 && C.t < 8.8;
      const once = (k2, t, dur) => { if (!S.said[k2]) { S.said[k2] = 1; say(t, '', dur); } };
      once('c1', 'One of them pulls up alongside. The pilot turns his head toward you.', 4); if (C.t > 2.2) once('c2', 'He salutes. His hand is steady. You can see the snow through it.', 4); if (C.t > 5.6) once('c3', 'Then he rolls away, and climbs, and the veil closes behind him.', 5);
      if (C.t > 9.5) { sqFree(); Q.st = Math.max(Q.st, 3); persist(); say('All six are gone, and so are they. Land at ' + mission.dest.name + '.', 'INTERCOM', 6);
        setTimeout(() => say('Later, in the hangar, an envelope with no sender: papers for a conversion of the Raider. PHANTOM FLIER, in old typewriter letters.', '', 8), 9000); }
    }
  }
  function sqCam() {
    const c = sq.ships[0]; if (!c) return false; const g = c.m.group, R = new V3(1, 0, 0).applyQuaternion(P.quat), F = new V3(0, 0, -1).applyQuaternion(P.quat), Up = new V3(0, 1, 0).applyQuaternion(P.quat);
    camera.position.copy(P.pos).addScaledVector(R, 5).addScaledVector(Up, 3.2).addScaledVector(F, -9); camera.up.copy(Up); camera.lookAt(_sqp.copy(g.position).addScaledVector(Up, 1.2)); camera.up.set(0, 1, 0);
    if (camera.fov !== 50) { camera.fov = 50; camera.near = 0.5; camera.updateProjectionMatrix(); } model.group.visible = true; return true;
  }
  const JACK = { look: { coat: 0x7a4a2a, scarf: 0x3a5a7a, hair: 0x8a6a4a, pants: 0x2a2a30, skin: 0xd8a888 }, spot: 'hall', anim: 'still', title: 'Jack', v: [0.92, 1.0], hi: [], ask: [] };
  function jackTalk(n) {
    const J = save.jack = save.jack || {}, first = J.st !== 2; J.st = 2; persist();
    const cv = convo('JACK', { id: 'jack', hub: ['What else?', 'Go on, I am listening. The beer is not going anywhere.'], byeT: 'Cheers, Jack.', bye: () => { dlgClose(); say('Cheers. To the ones who keep flying.', 'JACK', 3.5); },
      topics: {
        thanks: { root: true, q: 'Thanks for the welcome.', a: 'Somebody flying out of Lantern Field again. Feels a bit like the lights coming back on. Need anything, ask around Saltmere. We look after our own, and I reckon you are one of ours now.', then: ['lantern', 'salt'] },
        lantern: { q: 'You knew Lantern Field, before?', a: 'Everyone on the coast did. Its beacon turned all night, you could see it from the harbour. When it went dark, the fishermen said the coast felt like a house with one window shut. Now it turns again. My mother cried when she saw it. Do not tell her I told you.', then: ['salt'] },
        salt: { root: true, q: 'What is Saltmere like?', a: 'Salt, wind, fish, and people who argue about all three. The harbour froze the second winter and never quite let go. We cut holes in it and fish anyway. It is not much. It is ours.', then: ['fish'] },
        fish: { q: 'You fish through the ice?', a: 'Every morning. The old men say the fish under the ice are smarter now, because they had a long time to think. I do not know about that. They are certainly harder to catch.', then: [] },
      } });
    cv.hub(first ? 'There he is. The man who bought Lantern Field. Sit down, sit down. The beer is cold, which is the one thing in Nordmark that is cold on purpose.' : 'Back for another? The chair is still warm.');
    if (first) setTimeout(() => say('✎ <i>A beer with Jack in Saltmere.</i>', '', 3), 400);
  }

  const SEER = { look: { coat: 0x4a3a6a, scarf: 0xb8a0e8, hair: 0xe8e8f0, pants: 0x2a2438, skin: 0xd8b8a0 }, spot: 'hall', anim: 'still', title: 'the seer', v: [1.12, 0.82], hi: [], ask: [] };
  function seerTalk(n) {
    const Q = sqSave(), active = mission && mission.mv && mission.mv.sq;
    const begin = () => { const c0 = vil.S; let cx = 0, cz = 0;
      for (let k = 0; k < 30; k++) { const a = Math.random() * 6.283, r = 6500 + Math.random() * 4000; cx = c0.x + Math.cos(a) * r; cz = c0.z + Math.sin(a) * r; if (!World.waterAt(cx, cz) && !World.nearestAirport(cx, cz, 2500) && Math.abs(cx) < 60000 && Math.abs(cz) < 60000) break; }
      const ds = World.AIRPORTS.filter((a) => !a.mimic).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)), dest = ds[0];
      startMission({ v: 'phantom', cat: 'shoot', dest, origin: dest, dist: Math.hypot(dest.x - cx, dest.z - cz), reward: 160, S: { x: cx, z: cz, name: 'the old front' } }, dest);
      Q.st = 2; persist(); dlgClose(); say('The seer writes on the back of your hand with one cold finger. Six marks glow there for a moment, then they are on your map instead.', '', 7); };
    if (Q.st >= 3) { dlgShow(n.name, bagPick('seer3', ['They are quiet now. Not gone. Quiet. You did that.', 'Sometimes, at dusk, I still feel four engines. They sound content.', 'You fly a little like them now. Do not take that the wrong way.']), [{ t: 'Goodbye.', f: dlgClose }]); return; }
    if (Q.st === 2) { dlgShow(n.name, active ? 'They are waiting at the positions. They have waited longer than both of us have been alive. A little longer will not hurt them.' : 'You lost them. That is all right. They do not hold grudges, they only hold formation. Shall I show you the way again?',
      active ? [{ t: 'Goodbye.', f: dlgClose }] : [{ t: 'Show me the way.', f: begin }, { t: 'Not yet.', f: dlgClose }]); return; }
    const cv = convo(n.name, { id: 'seer', byeT: 'Not yet.', hub: ['Ask. They are listening too.', 'What else would you know?'],
      extra: () => [{ t: 'Can you show me?', f: () => show() }],
      topics: {
        who: { root: true, q: 'Who were they?', a: 'Raiders from a field in the north that does not exist any more. In the first winter of the war they flew low toward the guns, and none of them came back. They have been flying toward those guns ever since.', then: ['why', 'want'] },
        why: { q: 'Why can they not stop?', a: 'Nobody told them the flight was over. Nobody was left to tell them. So they keep the formation, night after night, waiting for someone to fly the last mile with them.', then: ['want'] },
        want: { root: true, q: 'What do they want?', a: 'To finish the flight. Not the war. The guns are long gone, but their shadows still stand where they stood. With a living pilot beside them, they think they could reach them this time.', opts: () => [{ t: 'I will fly with them.', f: begin }], then: [] } } });
    const top = () => cv.hub('You are the one they flew with. I felt them pass over, all four. They were not sad, for once. They were grateful.');
    const show = () => { dlgClose(); const L = ['She takes your gloved hands in hers. Her hands are warmer than they should be.', 'For a moment you are somewhere else: an open cockpit, a winter that has only just started, three wings beside yours.', 'Someone is singing on the radio, badly, on purpose, to make the others laugh.', 'Then the ground lights up ahead, and the singing stops.', 'You are back by the hall. The seer lets go. "That is what they remember," she says. "Help them remember something else."'];
        L.forEach((t, i) => setTimeout(() => say(t, '', 5.5), i * 5800)); };
    top();
  }
  /* ================= Dörfer: Leben, Menschen, kleine Momente ================= */
  const VIL_MOTTO = ['keeps a candle in every window', 'has not missed a Sunday soup in eleven winters', 'shovels the road to the field every morning, just in case', 'counts every plane that passes, and waves at all of them', 'still rings the bell at noon, though nobody remembers who for',
    'swaps stories for firewood, and firewood for stories', 'has a choir of six, and one of them can sing', 'leaves the hall unlocked for anyone caught out in the cold', 'grows tomatoes under a lamp in the school', 'holds a dance on the longest night'];
  const VFIRST = ['Ada', 'Bram', 'Cora', 'Dagny', 'Edda', 'Finn', 'Greta', 'Hal', 'Ines', 'Jory', 'Kari', 'Lev', 'Maud', 'Nils', 'Orla', 'Per', 'Runa', 'Sten', 'Tove', 'Ulla', 'Vidar', 'Wren', 'Ylva', 'Otto', 'Pia', 'Mads'];
  const VROLES = {
    knit: { look: { coat: 0x7a5a6a, scarf: 0xc8a040, hair: 0xd8d8d0, pants: 0x3a3438, skin: 0xd8a890 }, spot: 'fire', anim: 'warm', title: 'the old woman by the fire', v: [1.25, 0.88],
      hi: ['Sit, sit. The fire does not mind strangers, and neither do I.', 'There you are. I kept your side of the barrel warm.'],
      ask: [['How do you get by out here?', 'One stitch at a time. You would be surprised how much of winter is just waiting with your hands busy.', [['Waiting for what?', 'Spring, officially. Unofficially, for somebody to come by and sit down. You did. So that is today done.']]], ['What are you knitting?', 'Socks, mostly. Everyone thinks they have enough socks. Nobody has enough socks.', [['Who are the socks for?', 'Whoever comes through with cold feet. The lamplighter gets two pairs, he walks all night. The pilots get the thick ones.', [['Do I get a pair?', 'Come back a few times and we will see. I do not knit for strangers. I knit for regulars.']]]]]],
      gift: [3, 'scarf', 'A grey wool scarf, still warm from the fire.', 'Here. I made it too long, on purpose. Pilots always forget their necks.'] },
    child: { look: { coat: 0xd04a3a, hat: 0x3a6ac8, pants: 0x2a3a5a, hair: 0x8a5a2a, h: 0.62 }, spot: 'street', anim: 'play', title: 'a child with mittens', v: [1.6, 1.08],
      hi: ['Are you the plane? I mean, are you from the plane?', 'You came back! I told everyone you would. Nobody believed me except the dog.'],
      ask: [['What are you building?', 'A snowman. He is guarding the road. He is not very good at it, he has no arms yet.', [['Can I help with the arms?', 'You need sticks. Good sticks, not bendy ones. The good sticks are by the woodcutter, but he says they are for the fire. The fire has enough sticks. The snowman has none.']]], ['Do you like planes?', 'Can a plane go high enough to touch the stars? Mum says no. Mum has never been in a plane.', [['Would you like to fly one day?', 'Yes! I will fly all the way up and bring a star back for Mum. Then she has to say yes.']]]],
      gift: [2, 'drawing', 'A crayon drawing of your aircraft under a very big sun.', 'I drew you. That is you. That is the sun. It is a bit close, sorry, I ran out of paper.'] },
    radio: { look: { coat: 0x3a4a3a, pants: 0x2a2a2a, hair: 0x4a3a2a, hat: 0x2a2a2a }, spot: 'mast', anim: 'idle', title: 'the radio keeper', v: [0.85, 0.94],
      hi: ['Ah. A voice from the sky, in person. Do not mind the crackle, that is just me.', 'Good timing. The static is quiet tonight. Almost polite.'],
      ask: [['What do you hear on the radio?', 'Weather. Dance music from the south. And sometimes a man reading names and runway numbers. I write them down. I do not know why.', [['A man reading names?', 'Slow voice, no music. Names, then numbers, then nothing. Some nights I think I know one of the names. I do not write that one down.'], ['Does anyone answer?', 'Lantern Field used to. Then nobody for years. Then, lately, someone again. That would be you, I suppose.']]]] },
    soup: { look: { coat: 0xe8e0d0, pants: 0x4a3a30, hair: 0x6a3a20, belly: true, skin: 0xe0b090 }, spot: 'stall', anim: 'stir', title: 'the soup cook', v: [1.05, 1.0], shop: true,
      hi: ['Soup! Cabbage today, cabbage yesterday, and if the snow holds, cabbage tomorrow.', 'You look cold. Everyone looks cold. You look specifically cold.'],
      ask: [['Who pays for all this?', 'Pays? Nobody pays. People bring wood, or a story, or they wash the pot. You can wash the pot.', [['Where does the cabbage come from?', 'Under the lamps in the school cellar. Tomatoes on one side, cabbage on the other. The cabbage is winning. The cabbage always wins.']]]] },
    chop: { look: { coat: 0x6a3a2a, plaid: true, pants: 0x2a3040, hair: 0x2a1a10, mous: true }, spot: 'door', anim: 'chop', title: 'the woodcutter', v: [0.8, 0.96],
      hi: ['Mind the axe. And the wood. And the dog. Mind everything, really.', 'Pilot. Good. You can tell me if the pass is still open.'],
      ask: [['Is there enough wood?', 'There is never enough wood. There is just enough to get to the next time there is not enough wood.', [['Can I help?', 'You can stack. Bark up, so the snow runs off. Nobody stacks right. My father did not stack right. I will not stack right when I am old. It is a family tradition.']]], ['Have you always lived here?', 'Born in the house with the green door. Will probably die in it too, if I do not fall off the roof first.', [['Did you ever want to leave?', 'Once, before the war. I had a ticket south. Then my mother got sick and I stayed, and then there was no south to go to. ... The green door is fine. It is a good door.']]]] },
    dance: { look: { coat: 0x4a4a7a, pants: 0x2a2a3a, hair: 0x2a1a10, scarf: 0xc04040 }, spot: 'hall', anim: 'sway', title: 'two people dancing', v: [1.1, 0.95], pair: true, night: true,
      hi: ['Shh. This is our song. It is the only song the radio plays, so it is always our song.', 'Dance with your engine sometime. It is good for the both of you.'],
      ask: [['How long have you been together?', 'Since the winter that did not end. So, since a while. It is the one good thing it did.', [['How did you meet?', 'In the hall, the first night the power went. Everyone came with candles. There was one radio left with batteries, and it played this song. We have been dancing to it since.']]]] },
    lamp: { look: { coat: 0x2a2a30, hat: 0x1a1a1a, pants: 0x1a1a1a, hair: 0x9a9a9a, prop: 'clip' }, spot: 'walk', anim: 'walk', title: 'the lamplighter', v: [0.75, 0.9],
      hi: ['Evening. It is always evening for me, in a way.', 'Every lamp on this street. Every night. If one goes out, somebody out there might think we went out too.'],
      ask: [['Why light them?', 'So the planes can count us. Count the lights, they say on the radio. If one is missing, it is not a village. Do not land. So I do not let one go missing.', [['Has one ever gone out?', 'Once. The night of the big storm, three winters back. I ran the whole street with a match in my glove. A plane came over twenty minutes later. It counted us. It landed. It was the doctor.']]]] },
    grey: { look: { coat: 0x8a8a8a, pants: 0x7a7a7a, hair: 0x8a8a8a, skin: 0xb8b8b8 }, spot: 'edge', anim: 'still', title: 'a stranger in a grey coat', v: [0.6, 0.8], night: true, rare: true,
      hi: ['You are further from home than you think.', 'They wave at you, here. Do you wave back? You should wave back.'],
      ask: [['Who are you?', 'Somebody who waited for a plane once. It came. I wish it had not.']] }
  };
  const vil = { S: null, g: null, npcs: [], dog: null, fire: null, t: 0, said: {}, house: null };
  const vilSave = (S) => { save.vil = save.vil || {}; return save.vil[S.name] = save.vil[S.name] || {}; };
  function vilCast(S) {   // wer in diesem Ort lebt: fest pro Ort, aus seinem Namen abgeleitet
    let h = 0; for (const c of S.name) h = (h * 33 + c.charCodeAt(0)) >>> 0; const R = (k) => ((Math.sin(h * 0.001 + k * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const big = S.kind === 'village', ids = S.kind === 'camp' ? ['knit', 'radio', 'chop'] : big ? ['knit', 'child', 'soup', 'lamp', 'radio', 'chop', 'dance', 'grey'] : ['knit', 'child', 'chop', 'lamp', 'grey'];
    const pick = ids.filter((id, i) => i < 2 || R(i) < (big ? 0.82 : 0.6));
    return pick.map((id, i) => ({ id, R: VROLES[id], name: id === 'dance' ? VFIRST[Math.floor(R(40) * VFIRST.length)] + ' & ' + VFIRST[Math.floor(R(41) * VFIRST.length)] : VFIRST[Math.floor(R(20 + i) * VFIRST.length)] }));
  }
  function vilSpot(S, role, i) {
    const L = S.lay, W = L.W2;
    if (role === 'fire') return W(-L.len * 0.25, 10); if (role === 'stall') return W(L.len * 0.2, 11); if (role === 'street') return W(L.len * 0.45, -9);
    if (role === 'mast') return L.mast ? [L.mast[0] - 4, L.mast[1] + 3] : W(L.len * 0.6, -14); if (role === 'hall') return L.hall ? [L.hall[0] + Math.sin(L.ang) * 0 + 12 * Math.cos(L.ang), L.hall[1] - 12 * Math.sin(L.ang)] : W(-L.len * 0.6, 8);
    if (role === 'door') { const d = L.doors[(i * 3 + 1) % Math.max(1, L.doors.length)]; return d ? [d[0], d[1]] : W(0, 14); } if (role === 'edge') return W(-L.len - 26, -6);
    return W(0, 3);
  }
  function vilProps(S, g) {   // gemütliche Kleinigkeiten am Weg
    const L = S.lay, W = L.W2, M = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), wood = M(0x6a4a30), dark = M(0x2a2622), snow = M(0xeef2f6), red = M(0xb83a2a);
    const put = (geo, m, x, y, z, ry) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); if (ry) q.rotation.y = ry; g.add(q); return q; };
    const at = (u, v) => { const [x, z] = W(u, v); return [x, World.meshHeight(x, z), z]; };
    // Feuertonne mit Glut, Bänken und Licht
    { const [x, y, z] = at(-L.len * 0.25 + 2.5, 12); put(new THREE.CylinderGeometry(0.55, 0.5, 1.1, 8), M(0x5a3a28), x, y + 0.55, z); const gl = Models.glowSprite(0xff8a3a, 4); gl.position.set(x, y + 1.4, z); g.add(gl);
      const pl = new THREE.PointLight(0xff9a50, 2.2, 22); pl.position.set(x, y + 2, z); g.add(pl); vil.fire = { pl, gl, x, z };
      for (const k of [-1, 1]) { const [bx_, by, bz] = at(-L.len * 0.25 + 2.5 + k * 2.6, 13.5); put(new THREE.BoxGeometry(0.5, 0.45, 2.0), wood, bx_, by + 0.25, bz, L.ang + Math.PI / 2); } }
    // Suppenstand mit Markise und Laterne
    { const [x, y, z] = at(L.len * 0.2, 13.2); put(new THREE.BoxGeometry(3.4, 1.0, 1.2), wood, x, y + 0.5, z, L.ang); const aw = put(new THREE.BoxGeometry(3.8, 0.1, 1.8), red, x, y + 2.4, z, L.ang); aw.rotation.x = 0.15;
      for (const k of [-1, 1]) { const [px, , pz] = at(L.len * 0.2 + k * 1.6, 13.2); put(new THREE.BoxGeometry(0.12, 2.4, 0.12), wood, px, y + 1.2, pz); }
      put(new THREE.CylinderGeometry(0.4, 0.35, 0.45, 8), dark, x, y + 1.25, z); const gl = Models.glowSprite(0xffc070, 3); gl.position.set(x, y + 2.1, z); g.add(gl); }
    // Schneemann, Schlitten, Holzstapel, Briefkasten, Wäscheleine
    { const [x, y, z] = at(L.len * 0.45 + 2, -10.5); put(new THREE.SphereGeometry(0.7, 7, 5), snow, x, y + 0.6, z); put(new THREE.SphereGeometry(0.5, 7, 5), snow, x, y + 1.6, z); put(new THREE.SphereGeometry(0.34, 7, 5), snow, x, y + 2.3, z); put(new THREE.ConeGeometry(0.06, 0.3, 4), M(0xe07a2a), x, y + 2.3, z + 0.38).rotation.x = Math.PI / 2; }
    { const [x, y, z] = at(L.len * 0.5, -7); put(new THREE.BoxGeometry(0.7, 0.12, 1.6), red, x, y + 0.3, z, L.ang); }
    L.doors.forEach((d, i) => { if (i % 2) return; const ox = Math.cos(d[2]) * 3.4, oz = -Math.sin(d[2]) * 3.4, x = d[0] + ox, z = d[1] + oz, y = World.meshHeight(x, z);
      for (let k = 0; k < 3; k++) put(new THREE.CylinderGeometry(0.18, 0.18, 1.8, 6), wood, x, y + 0.2 + k * 0.34, z, d[2]).rotation.z = Math.PI / 2;
      if (d[3]) { const gl = Models.glowSprite(0xffc27a, 2.4); gl.position.set(d[0], y + 2.6, d[1]); g.add(gl); } });
    { const [x1, y1, z1] = at(-L.len * 0.55, -12), [x2, , z2] = at(-L.len * 0.55 + 7, -12); for (const [x, z] of [[x1, z1], [x2, z2]]) put(new THREE.BoxGeometry(0.12, 2.2, 0.12), wood, x, y1 + 1.1, z);
      const cols = [0xd8c8a0, 0x8aa8c8, 0xc87a6a, 0xe8e8e8]; for (let k = 0; k < 4; k++) { const t = (k + 0.7) / 4.6; put(new THREE.BoxGeometry(0.7, 0.9, 0.04), M(cols[k]), x1 + (x2 - x1) * t, y1 + 1.6, z1 + (z2 - z1) * t, L.ang); } }
    // Lichterkette zwischen den Laternen
    for (let i = 0; i + 1 < L.lamps.length; i++) { const a = L.lamps[i], b = L.lamps[i + 1], ya = World.meshHeight(a[0], a[1]) + 5.6, yb = World.meshHeight(b[0], b[1]) + 5.6;
      for (let k = 1; k < 10; k++) { const t = k / 10, sag = Math.sin(t * Math.PI) * 1.2, gl = Models.glowSprite([0xffd08a, 0xff9a7a, 0xa8d8ff][k % 3], 0.9); gl.position.set(a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t - sag, a[1] + (b[1] - a[1]) * t); g.add(gl); } }
  }
  function vilBuild(S) {
    const g = new THREE.Group(); scene.add(g); vil.S = S; vil.g = g; vil.npcs = []; vil.said = {};
    vilProps(S, g);
    const night = dayCycle().k < 0.35;
    vilCast(S).forEach((c, i) => {
      if (c.R.night && !night) return; if (c.R.rare && Math.random() < 0.6) return;
      const [x, z] = vilSpot(S, c.R.spot, i), m = npcMesh(c.R.look); m.position.set(x, World.meshHeight(x, z), z); g.add(m);
      const n = { id: c.id, R: c.R, name: c.name.toUpperCase(), g: m, x, z, ph: i * 1.7, hx: x, hz: z, u: 0, dir: 1 };
      if (c.R.pair) { const m2 = npcMesh(Object.assign({}, c.R.look, { coat: 0x8a4a5a, hair: 0x6a4a2a })); m2.position.set(0, 0, 0.55); m2.rotation.y = Math.PI; m.add(m2); n.g2 = m2; }
      VOX.map[n.name] = { v: (voxList()[(i * 3 + 1) % Math.max(1, voxList().length)]) || null, pitch: c.R.v[0], rate: c.R.v[1] };
      vil.npcs.push(n);
    });
    if (save.sq && (save.sq.st >= 1) && save.sq.vil === S.name) { const [x0, z0] = vilSpot(S, 'hall', 0), L = S.lay, x = x0 + Math.sin(L.ang) * 6, z = z0 + Math.cos(L.ang) * 6, m = npcMesh(SEER.look); m.position.set(x, World.meshHeight(x, z), z); g.add(m); const gl = Models.glowSprite(0xc8b0ff, 3); gl.position.y = 1.2; gl.material.opacity = 0.35; m.add(gl);
      vil.npcs.push({ id: 'seer', R: SEER, name: 'THE SEER', g: m, x, z, ph: 0.3, hx: x, hz: z, u: 0, dir: 1 }); VOX.map['THE SEER'] = { v: voxList()[2] || null, pitch: 1.12, rate: 0.82 }; }
    if (save.ice && save.ice.st >= 1 && save.ice.st !== 2 && save.ice.vil === S.name) { const [x0, z0] = vilSpot(S, 'hall', 0), L = S.lay, x = x0 - Math.sin(L.ang) * 7, z = z0 - Math.cos(L.ang) * 7, m = npcMesh(ICE_MAGE.look); m.position.set(x, World.meshHeight(x, z), z); g.add(m);
      vil.npcs.push({ id: 'icemage', R: ICE_MAGE, name: 'THE ICE-READER', g: m, x, z, ph: 0.6, hx: x, hz: z, u: 0, dir: 1 }); VOX.map['THE ICE-READER'] = { v: voxList()[1] || null, pitch: 0.95, rate: 0.85 }; }
    if (save.jack && save.jack.st >= 1 && S.name === 'Saltmere') { const [x0, z0] = vilSpot(S, 'hall', 0), L = S.lay, x = x0 + Math.cos(L.ang) * 5, z = z0 - Math.sin(L.ang) * 5, m = npcMesh(JACK.look); m.position.set(x, World.meshHeight(x, z), z); g.add(m);
      vil.npcs.push({ id: 'jack', R: JACK, name: 'JACK', g: m, x, z, ph: 0.9, hx: x, hz: z, u: 0, dir: 1 }); }
    vil.house = null; if (S.name === 'Birchholm') mcmHouse(S, g);
    if (S.kind !== 'camp') { const dm = dogMesh(); const [x, z] = vilSpot(S, 'door', 2); dm.position.set(x, World.meshHeight(x, z), z); g.add(dm); vil.dog = { g: dm, x, z, follow: false, t: 0 }; } else vil.dog = null;
  }
  /* ---------- Das Haus der McMurrays in Birchholm: blaue Fensterläden, schiefe Veranda, Thomas am Schachbrett ---------- */
  const THOMAS = { coat: 0x4a5a4a, pants: 0x2a2e34, hair: 0x4a3a2c, skin: 0xdcb090, apron: 0x5a4030, stub: true, tired: true, bare: true, glasses: true };
  const THOMAS_R = { look: THOMAS, spot: 'none', anim: 'work', title: 'Thomas', v: [0.9, 0.95], hi: [], ask: [] };
  function mcmHouse(S, g) {
    const L = S.lay; let best = null;
    for (const v of [64, -64, 76, -76]) for (const u of [L.len * 0.3, -L.len * 0.3, 0]) { const [x, z] = L.W2(u, v); let hi = -1e9, lo = 1e9; for (const [a, c] of [[-7, -6], [7, -6], [-7, 6], [7, 6], [0, 0], [14, -3], [14, 3], [10, 0]]) { const h = World.meshHeight(x + a, z + c); hi = Math.max(hi, h); lo = Math.min(lo, h); }
      if (World.settleSolid(S, x, z, 12)) continue; const sc = hi - lo; if (!best || sc < best.sc) best = { x, z, v, sc, hi }; }
    const x = best.x, z = best.z, Hf = best.hi + 0.25, ry = L.ang + (best.v > 0 ? Math.PI : 0), b = Hangars.Builder(), PI = Math.PI, P2 = Hangars.P || null;
    const RED = 0x7a2e22, TRIM = 0xe8e0d0, BLUE = 0x2a5a8a, WD = 0x8a5a34, WD2 = 0x5a3a22, W = 6, D = 4.5, H = 2.8;
    // Sockel, Dielen, Wände mit Tür vorne (+z) und Fenstern
    b.box(2 * W + 0.4, 1.6, 2 * D + 0.4, 0x6a6660, 0, -0.8, 0, 0, 0, 0, { tex: 'metal' }); b.box(2 * W - 0.3, 0.05, 2 * D - 0.3, 0x7a4e2c, 0, 0.02, 0, 0, 0, 0, { tex: 'fab', em: 0.2 });
    for (let k = -W + 1; k < W; k += 1) b.box(0.02, 0.055, 2 * D - 0.4, 0x4a2e18, k, 0.03, 0);
    const wall = (x0, x1, z0, z1, y0, y1) => { b.box(x1 - x0, y1 - y0, z1 - z0, RED, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, { tex: 'fab' }); if (y0 < 1) b.solid(x0, x1, z0, z1); };
    wall(-W, W, -D - 0.12, -D + 0.12, 0, H); wall(-W - 0.12, -W + 0.12, -D, D, 0, H); wall(W - 0.12, W + 0.12, -D, D, 0, H);
    wall(-W, 2.0, D - 0.12, D + 0.12, 0, H); wall(3.3, W, D - 0.12, D + 0.12, 0, H); wall(2.0, 3.3, D - 0.12, D + 0.12, 2.2, H);
    b.box(2 * W - 0.3, H - 0.1, 0.02, 0xb8a484, 0, H / 2, -D + 0.13, 0, 0, 0, { tex: 'fab', em: 0.18 }); for (const sx of [-1, 1]) b.box(0.02, H - 0.1, 2 * D - 0.3, 0xb8a484, sx * (W - 0.13), H / 2, 0, 0, 0, 0, { tex: 'fab', em: 0.18 });
    b.box(2 * W - 0.3, H - 0.1, 0.02, 0xb8a484, 0, H / 2, D - 0.13, 0, 0, 0, { tex: 'fab', em: 0.18 });
    for (const [cx, cz] of [[-W, -D], [W, -D], [-W, D], [W, D]]) b.box(0.3, H + 0.1, 0.3, TRIM, cx, H / 2, cz);
    const win = (wx, wz, r) => b.at(wx, 0, wz, r, () => { for (const o of [0.14, -0.14]) { b.box(1.1, 1.0, 0.03, 0xffc27a, 0, 1.55, o, 0, 0, 0, { b: true }); b.box(0.06, 1.0, 0.05, TRIM, 0, 1.55, o); b.box(1.1, 0.05, 0.05, TRIM, 0, 1.55, o); }
      b.box(1.3, 0.1, 0.32, TRIM, 0, 1.0, 0.2); b.box(1.3, 0.1, 0.1, TRIM, 0, 2.1, 0.16); for (const sx of [-1, 1]) { b.box(0.5, 1.1, 0.05, BLUE, sx * 0.85, 1.55, 0.2); for (let k = 0; k < 5; k++) b.box(0.42, 0.03, 0.02, 0x1e4470, sx * 0.85, 1.1 + k * 0.22, 0.23); }
      b.box(1.3, 0.08, 0.35, 0xeef2f6, 0, 1.08, 0.28); });
    win(-3.6, D, 0); win(-0.6, D, 0); win(-W, 0, -PI / 2); win(W, -1.5, PI / 2); win(-3.5, -D, PI);
    // Dach mit Schnee, Kamin mit Rauchschwaden-Glut
    const tri = (len, w, h) => { const a = len / 2, c = w / 2, v = [[-a, 0, -c], [-a, 0, c], [-a, h, 0], [a, 0, -c], [a, 0, c], [a, h, 0]], f = [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 3, 4], [0, 4, 1]], pos = []; for (const t of f) for (const i of t) pos.push(...v[i]); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); return gg; };
    b.geo(tri(2 * W + 0.3, 2 * D + 0.3, 2.4), RED, { tex: 'fab' }, 0, H, 0); b.box(2 * W - 0.2, 0.06, 2 * D - 0.2, 0x5a3a22, 0, H - 0.03, 0, 0, 0, 0, { tex: 'fab', em: 0.15 });
    for (const s2 of [-1, 1]) { b.box(2 * W + 1.2, 0.2, D + 1.4, 0x2a2624, 0, H + 1.25, s2 * (D + 0.6) / 2, s2 * 0.48, 0, 0, { tex: 'fab' }); b.box(2 * W + 1.0, 0.16, D + 1.2, 0xeef2f6, 0, H + 1.4, s2 * (D + 0.6) / 2 - s2 * 0.07, s2 * 0.48, 0, 0); }
    b.box(0.9, 3.4, 0.9, 0x6a6660, -3.8, H + 1.6, -1.6, 0, 0, 0, { tex: 'metal' }); b.glow(0xc8c0b8, 3, -3.8, H + 3.8, -1.6);
    // Veranda (lehnt nach links), Stufe, Laterne, blaue Tür
    b.box(3.6, 0.2, 2.2, WD2, 2.65, -0.05, D + 1.1, 0, 0, 0, { tex: 'fab' }); for (const [px, lean] of [[1.1, 0.05], [4.2, 0.05]]) b.box(0.18, 2.6, 0.18, TRIM, px, 1.25, D + 2.0, 0, 0, lean);
    b.box(4.2, 0.14, 2.6, 0x2a2624, 2.55, 2.58, D + 1.2, 0.16, 0, 0.05, { tex: 'fab' }); b.box(4.0, 0.1, 2.4, 0xeef2f6, 2.55, 2.68, D + 1.18, 0.16, 0, 0.05);
    b.box(1.2, 2.15, 0.06, BLUE, 2.1 + 0.6 * Math.cos(1.1), 1.08, D + 0.6 * Math.sin(1.1) - 0.1, 0, -1.1, 0, { tex: 'fab' });   // Tür steht einen Spalt offen
    b.box(0.26, 0.36, 0.26, 0x2a2a2a, 3.6, 2.05, D + 0.3); b.box(0.16, 0.24, 0.16, 0xffd08a, 3.6, 2.02, D + 0.3, 0, 0, 0, { b: true }); b.glow(0xffc070, 3.5, 3.6, 2.0, D + 0.6);
    Hangars.sign(b, 'McMURRAY', 2.65, 2.4, D + 0.16, 0, 1.4, 'wood');
    for (const [bx, bz, h] of [[-5, D + 3.5, 7], [-7.5, D + 1, 8.5], [7.6, D + 2.5, 6.5], [8.5, -1, 7.5]]) { b.cyl(0.16, 0.2, h, 6, 0xe8e4da, bx, h / 2 - 0.3, bz); for (let k = 0; k < 5; k++) b.box(0.2, 0.08, 0.02, 0x2a2624, bx, 0.8 + k * h / 6, bz + 0.17); b.sph(1.6, 0x8a7a50, bx, h, bz, 1, 1.2, 1, { em: 0.08 }); b.solid(bx - 0.3, bx + 0.3, bz - 0.3, bz + 0.3); }
    // Innen: Küche hinten, Herd glüht, Regal mit Gläsern
    b.box(3.4, 0.9, 0.6, WD2, -4.0, 0.45, -D + 0.45, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.box(3.5, 0.05, 0.65, 0x9a7a5a, -4.0, 0.92, -D + 0.45); b.solid(-5.75, -2.3, -D, -D + 0.8);
    b.box(0.9, 0.85, 0.7, 0x1e1e1e, -1.6, 0.43, -D + 0.5, 0, 0, 0, { tex: 'metal' }); b.box(0.5, 0.3, 0.02, 0xff7a2a, -1.6, 0.35, -D + 0.86, 0, 0, 0, { b: true }); b.glow(0xff7a2a, 2.2, -1.6, 0.4, -D + 1.1); b.cyl(0.06, 0.06, 2.0, 6, 0x2a2a2a, -1.6, 1.85, -D + 0.5); b.solid(-2.1, -1.1, -D, -D + 0.9);
    P2 && P2.kettle && P2.kettle(b, -1.5, 0.86, -D + 0.5);
    for (const y of [1.6, 2.1]) { b.box(3.0, 0.05, 0.3, WD, -4.0, y, -D + 0.28); for (let k = 0; k < 8; k++) b.cyl(0.07, 0.07, 0.18, 7, [0xc8a040, 0x8a3a2a, 0x5a7a3a, 0xe8e0c8][k % 4], -5.3 + k * 0.37, y + 0.12, -D + 0.28, 0, 0, 0, { em: 0.25 }); }
    // Tisch mit Schachbrett in der Mitte, zwei Stühle
    b.box(1.3, 0.06, 1.3, WD, 0.3, 0.78, -0.5, 0, 0, 0, { tex: 'fab', em: 0.2 }); for (const [lx, lz] of [[-0.3, -1.1], [0.9, -1.1], [-0.3, 0.1], [0.9, 0.1]]) b.box(0.07, 0.76, 0.07, WD2, lx, 0.38, lz); b.solid(-0.35, 0.95, -1.15, 0.15);
    b.box(0.58, 0.03, 0.58, 0x3a2414, 0.3, 0.82, -0.5); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b.box(0.066, 0.006, 0.066, (r + c) % 2 ? 0x8a5a34 : 0xe8d4b0, 0.3 - 0.231 + c * 0.066, 0.838, -0.5 - 0.231 + r * 0.066, 0, 0, 0, { em: 0.2 });
    for (let c = 0; c < 8; c++) for (const [r, col] of [[0, 0x1e140e], [1, 0x1e140e], [6, 0xf0e8d8], [7, 0xf0e8d8]]) { if ((c * 3 + r) % 5 === 0) continue; b.cyl(0.018, 0.024, r === 1 || r === 6 ? 0.05 : 0.08, 6, col, 0.3 - 0.231 + c * 0.066, 0.86 + (r === 1 || r === 6 ? 0.025 : 0.04), -0.5 - 0.231 + r * 0.066, 0, 0, 0, { em: 0.2 }); }
    b.box(0.04, 0.2, 0.04, 0xf0e8d8, 0.55, 0.92, -0.2); b.box(0.04, 0.24, 0.04, 0x1e140e, 0.07, 0.94, -0.8);
    const chair = (cx, cz, r) => b.at(cx, 0, cz, r, () => { b.box(0.46, 0.06, 0.46, 0x5a3a24, 0, 0.46, 0, 0, 0, 0, { em: 0.12 }); b.box(0.46, 0.55, 0.06, 0x5a3a24, 0, 0.76, 0.21); for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) b.box(0.05, 0.44, 0.05, 0x4a2e18, lx, 0.22, lz); });
    chair(0.3, -1.5, PI); chair(0.3, 0.55, 0);
    b.box(0.02, 0.6, 0.02, 0x2a2a2a, 0.3, H - 0.32, -0.5); b.cyl(0.08, 0.3, 0.22, 10, 0x2a3a2a, 0.3, H - 0.7, -0.5, 0, 0, 0, { em: 0.1 }); b.sph(0.09, 0xffd890, 0.3, H - 0.8, -0.5, 1, 0.8, 1, { b: true }); b.glow(0xffb060, 2.6, 0.3, H - 0.9, -0.5);
    // Werkstattecke: Werkbank mit Radios, Lötkolben, Lampe; ein Kinderbild an der Wand
    b.box(0.8, 0.9, 2.6, WD2, -W + 0.55, 0.45, 2.2, 0, 0, 0, { tex: 'fab', em: 0.15 }); b.box(0.85, 0.05, 2.7, 0x8a6a4a, -W + 0.55, 0.92, 2.2); b.solid(-W, -W + 1.0, 0.85, 3.55);
    for (const [zz, c] of [[1.4, 0x3a3028], [2.2, 0x5a4a3a], [3.0, 0x2a2e30]]) { b.box(0.45, 0.3, 0.5, c, -W + 0.55, 1.1, zz, 0, 0, 0, { tex: 'metal' }); b.box(0.02, 0.1, 0.2, 0xffa850, -W + 0.79, 1.15, zz, 0, 0, 0, { b: true }); }
    b.box(0.6, 0.03, 0.05, 0x8a8a8a, -W + 0.6, 0.96, 1.8, 0, 0.5, 0); b.glow(0xffe0b0, 1.2, -W + 0.6, 1.5, 2.2);
    b.box(0.02, 0.4, 0.3, 0xf4f0e4, -W + 0.14, 1.75, 2.6, 0, 0, 0, { em: 0.3 }); b.box(0.025, 0.12, 0.12, 0xf0c040, -W + 0.14, 1.85, 2.55, 0, 0, 0, { b: true }); b.box(0.025, 0.08, 0.2, 0x5a9a5a, -W + 0.14, 1.62, 2.6, 0, 0, 0, { em: 0.3 }); b.box(0.025, 0.14, 0.03, 0xd04a3a, -W + 0.14, 1.7, 2.7, 0, 0, 0, { em: 0.3 });
    // Stube rechts: Sessel, Bücherregal, Bilder, Teppich, Strickkorb
    b.at(W - 0.7, 0, 2.6, -PI / 2, () => { b.box(0.9, 0.45, 0.8, 0x6a3a2a, 0, 0.25, 0, 0, 0, 0, { tex: 'fab' }); b.box(0.9, 0.55, 0.2, 0x6a3a2a, 0, 0.75, 0.35, 0, 0, 0, { tex: 'fab' }); for (const sx of [-1, 1]) b.box(0.16, 0.3, 0.8, 0x5a2e20, sx * 0.45, 0.6, 0, 0, 0, 0, { tex: 'fab' }); b.box(0.7, 0.06, 0.5, 0x2a4a6a, 0, 0.5, -0.05, 0, 0, 0.1, { tex: 'fab' }); b.solid(-0.5, 0.5, -0.45, 0.45); });
    b.at(W - 0.3, 0, -2.6, -PI / 2, () => { b.box(1.6, 2.0, 0.34, WD2, 0, 1.0, 0, 0, 0, 0, { tex: 'fab', em: 0.15 }); for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) b.box(0.12, 0.3, 0.24, [0x7a2a22, 0x2a4a6a, 0x5a6a3a, 0xc8b070][(k + r) % 4], -0.62 + k * 0.17, 0.32 + r * 0.45, -0.02, 0, 0, (k % 3 - 1) * 0.06, { em: 0.2 }); b.solid(-0.8, 0.8, -0.2, 0.2); });
    for (const [fx, fy, w, h, c] of [[1.4, 1.8, 0.4, 0.5, 0x6a8aa8], [2.0, 1.9, 0.5, 0.36, 0xb89a6a], [2.6, 1.75, 0.3, 0.4, 0x8aa88a]]) { b.box(w + 0.06, h + 0.06, 0.03, 0x3a2414, fx, fy, -D + 0.15); b.box(w, h, 0.035, c, fx, fy, -D + 0.14, 0, 0, 0, { em: 0.28 }); }
    b.box(3.2, 0.02, 2.2, 0x8a2a22, 0.6, 0.06, 1.8, 0, 0, 0, { tex: 'fab', em: 0.12 }); b.cyl(0.22, 0.18, 0.25, 8, 0x8a6a3a, W - 1.5, 0.13, 3.6, 0, 0, 0, { em: 0.15 }); b.sph(0.1, 0xc8a040, W - 1.5, 0.3, 3.6);
    b.glow(0xffb060, 3, 0.3, 1.6, -0.5); b.lamp(0.3, 2, -0.5);
    // Thomas' Werkstatt neben dem Haus: Wellblech und Bretter, offenes Tor, Werkbank, Lochwand mit Werkzeug, reparierte Radios, kleiner Ofen, Schachbrett auf einer Kiste
    { const X = 11, WW = 2.8, DD = 2.2, HH = 2.6, MT = 0x5a5a56, BD = 0x6a4a30;
      b.box(2 * WW + 0.4, 1.6, 2 * DD + 0.4, 0x6a6660, X, -0.8, 0, 0, 0, 0, { tex: 'metal' }); b.box(2 * WW - 0.2, 0.04, 2 * DD - 0.2, 0x5a5448, X, 0.02, 0, 0, 0, 0, { tex: 'metal', em: 0.15 });
      const wl = (x0, x1, z0, z1, c) => { b.box(x1 - x0, HH, z1 - z0, c, (x0 + x1) / 2, HH / 2, (z0 + z1) / 2, 0, 0, 0, { tex: c === MT ? 'metal' : 'fab' }); b.solid(x0, x1, z0, z1); };
      wl(X - WW, X + WW, -DD - 0.08, -DD + 0.08, MT); wl(X - WW - 0.08, X - WW + 0.08, -DD, DD, BD); wl(X + WW - 0.08, X + WW + 0.08, -DD, DD, MT);
      wl(X - WW, X - 1.3, DD - 0.08, DD + 0.08, BD); wl(X + 1.3, X + WW, DD - 0.08, DD + 0.08, BD); b.box(2.6, 0.5, 0.16, BD, X, HH - 0.25, DD, 0, 0, 0, { tex: 'fab' });
      for (const sx of [-1, 1]) b.box(0.02, HH - 0.1, 2 * DD - 0.2, 0x8a7a60, X + sx * (WW - 0.1), HH / 2, 0, 0, 0, 0, { tex: 'fab', em: 0.12 });
      b.box(2 * WW - 0.2, HH - 0.1, 0.02, 0x8a7a60, X, HH / 2, -DD + 0.1, 0, 0, 0, { tex: 'fab', em: 0.12 });
      b.box(2 * WW + 0.9, 0.14, 2 * DD + 1.2, 0x3a3834, X, HH + 0.2, 0.15, -0.12, 0, 0, { tex: 'metal' }); b.box(2 * WW + 0.7, 0.12, 2 * DD + 1.0, 0xeef2f6, X, HH + 0.3, 0.13, -0.12, 0, 0);
      b.box(2 * WW - 0.2, 0.05, 2 * DD - 0.2, 0x4a4038, X, HH - 0.02, 0, 0, 0, 0, { tex: 'fab', em: 0.1 });
      Hangars.sign(b, 'REPAIRS', X, HH + 0.05 - 0.25, DD + 0.1, 0, 1.3, 'wood');
      // Werkbank mit Schraubstock, Lochwand, Werkzeug
      b.box(4.0, 0.08, 0.75, 0x8a6a48, X, 0.92, -DD + 0.5, 0, 0, 0, { tex: 'fab', em: 0.18 }); for (const lx of [-1.9, 1.9]) b.box(0.08, 0.9, 0.7, 0x4a3420, X + lx, 0.45, -DD + 0.5); b.box(3.9, 0.05, 0.6, 0x4a3420, X, 0.3, -DD + 0.5); b.solid(X - 2.05, X + 2.05, -DD, -DD + 0.9);
      b.box(0.16, 0.14, 0.2, 0x3a4a5a, X + 1.5, 1.03, -DD + 0.62, 0, 0, 0, { tex: 'metal' }); b.box(0.2, 0.05, 0.03, 0x8a8a8a, X + 1.5, 1.05, -DD + 0.78);
      b.box(3.2, 1.1, 0.03, 0xb89a70, X - 0.2, 1.75, -DD + 0.12, 0, 0, 0, { em: 0.2 }); for (let i = 0; i < 40; i++) b.box(0.015, 0.015, 0.01, 0x5a4a38, X - 1.7 + (i % 10) * 0.33, 1.3 + (i / 10 | 0) * 0.3, -DD + 0.14);
      for (const [tx, ty, w, h, c, r] of [[-1.5, 1.8, 0.06, 0.34, 0x6a4a2a, 0], [-1.5, 1.98, 0.16, 0.06, 0x7a7a7a, 0], [-1.0, 1.75, 0.05, 0.4, 0x8a8a8a, 0.2], [-0.5, 1.8, 0.05, 0.36, 0x8a8a8a, -0.15], [0.0, 1.9, 0.5, 0.2, 0x9a9a9a, 0], [0.6, 1.75, 0.04, 0.32, 0xb83a2a, 0], [1.0, 1.8, 0.04, 0.32, 0xd8b030, 0], [1.3, 1.65, 0.3, 0.3, 0x3a3a3a, 0]]) b.box(w, h, 0.03, c, X + tx, ty, -DD + 0.16, 0, 0, r);
      // Radios in Arbeit, aufgeschraubt; Lötkolben; Teile
      for (const [rx, c] of [[-1.3, 0x5a4a3a], [-0.5, 0x3a3028]]) { b.box(0.5, 0.32, 0.3, c, X + rx, 1.12, -DD + 0.55, 0, 0.2, 0, { tex: 'metal' }); b.box(0.36, 0.2, 0.02, 0x2a2a2a, X + rx, 1.14, -DD + 0.71, 0, 0.2, 0); for (let k = 0; k < 4; k++) b.box(0.04, 0.03, 0.04, [0xd8b040, 0x3a8a4a, 0xb83a2a, 0x8a8a8a][k], X + rx - 0.15 + k * 0.1, 0.98, -DD + 0.8); }
      b.cyl(0.015, 0.015, 0.3, 5, 0x8a8a8a, X + 0.3, 0.98, -DD + 0.7, 0, 0.6, PI / 2); b.box(0.02, 0.02, 0.02, 0xff8a3a, X + 0.43, 0.98, -DD + 0.78, 0, 0, 0, { b: true });
      b.box(0.5, 0.4, 0.3, 0x6a6a60, X + 0.6, 1.16, -DD + 0.5, 0, -0.3, 0, { tex: 'metal' }); b.cyl(0.1, 0.1, 0.02, 10, 0x2a2a2a, X + 0.6, 1.2, -DD + 0.66, PI / 2, -0.3, 0);
      for (const y of [2.35]) { b.box(4.6, 0.05, 0.3, 0x6a4a30, X, y, -DD + 0.22); for (let k = 0; k < 9; k++) b.box(0.28, 0.2 + (k % 3) * 0.05, 0.22, [0x5a4a3a, 0x3a5a6a, 0x7a6a40, 0x4a4a4a][k % 4], X - 2.0 + k * 0.5, y + 0.14, -DD + 0.22, 0, (k % 2) * 0.2, 0, { tex: 'metal' }); }
      // ein Herd zur Reparatur (Tür ab), ein Generator, Fahrrad an der Wand, Kanister
      b.box(0.8, 0.8, 0.6, 0x1e1e1e, X + 2.1, 0.4, 0.8, 0, -0.4, 0, { tex: 'metal' }); b.box(0.5, 0.4, 0.04, 0x2a2a2a, X + 1.5, 0.05, 1.5, -PI / 2 + 0.05, 0.6, 0); b.solid(X + 1.6, X + 2.6, 0.3, 1.3);
      b.box(0.9, 0.6, 0.55, 0xa83a22, X + 2.15, 0.35, -0.6, 0, 0.1, 0, { tex: 'metal' }); b.cyl(0.18, 0.18, 0.5, 10, 0x2a2a2a, X + 2.15, 0.35, -0.6, PI / 2, 0.1, 0); b.solid(X + 1.7, X + 2.6, -0.95, -0.25);
      for (const wz of [-0.7, 0.35]) b.cyl(0.33, 0.33, 0.04, 12, 0x2a2a2a, X - WW + 0.18, 0.55, wz, 0, 0, PI / 2); b.box(0.04, 0.05, 1.05, 0x6a2a22, X - WW + 0.2, 0.75, -0.18, 0.3, 0, 0); b.box(0.04, 0.4, 0.04, 0x6a2a22, X - WW + 0.2, 0.75, -0.5);
      for (const [kx, kz] of [[X - 2.3, 1.7], [X - 2.0, 1.75]]) b.box(0.26, 0.38, 0.16, 0x3a5a3a, kx, 0.2, kz, 0, 0.3, 0, { tex: 'metal' });
      // kleiner Ofen mit Glut, Schachbrett auf einer Kiste, zwei Hocker
      b.cyl(0.24, 0.26, 0.7, 10, 0x1e1e1e, X - 1.9, 0.38, -1.35, 0, 0, 0, { tex: 'metal' }); b.cyl(0.05, 0.05, 2.2, 6, 0x2a2a2a, X - 1.9, 1.8, -1.35); b.box(0.2, 0.12, 0.02, 0xff7a2a, X - 1.9, 0.35, -1.1, 0, 0, 0, { b: true }); b.glow(0xff7a2a, 1.8, X - 1.9, 0.4, -0.95); b.solid(X - 2.2, X - 1.6, -1.65, -1.05);
      b.box(0.6, 0.55, 0.6, 0x8a6a40, X - 0.7, 0.28, 0.6, 0, 0.15, 0, { tex: 'fab' }); b.solid(X - 1.0, X - 0.4, 0.3, 0.9);
      b.box(0.44, 0.02, 0.44, 0x3a2414, X - 0.7, 0.57, 0.6, 0, 0.15, 0); for (let r = 0; r < 8; r++) for (let c2 = 0; c2 < 8; c2++) { const lx = -0.19 + c2 * 0.054, lz = -0.19 + r * 0.054, cs = Math.cos(0.15), sn = Math.sin(0.15); b.box(0.05, 0.005, 0.05, (r + c2) % 2 ? 0x8a5a34 : 0xe8d4b0, X - 0.7 + lx * cs + lz * sn, 0.585, 0.6 - lx * sn + lz * cs, 0, 0.15, 0, { em: 0.2 }); }
      for (const [px, pz, pc] of [[-0.12, -0.12, 0x1e140e], [0.06, -0.15, 0x1e140e], [0.1, 0.12, 0xf0e8d8], [-0.08, 0.14, 0xf0e8d8], [0.0, 0.0, 0xf0e8d8]]) b.cyl(0.014, 0.018, 0.06, 6, pc, X - 0.7 + px, 0.62, 0.6 + pz, 0, 0, 0, { em: 0.2 });
      for (const [sx2, sz] of [[X - 0.7, 1.35], [X - 0.7, -0.15]]) { b.cyl(0.18, 0.18, 0.05, 8, 0x5a3a24, sx2, 0.45, sz); for (let k = 0; k < 3; k++) b.cyl(0.02, 0.02, 0.44, 4, 0x3a2a1a, sx2 + Math.sin(k * 2.1) * 0.13, 0.22, sz + Math.cos(k * 2.1) * 0.13); }
      // Glühbirne, Sägemehl, Kabel
      b.box(0.01, 0.5, 0.01, 0x1a1a1a, X + 0.2, HH - 0.27, 0); b.sph(0.06, 0xffe0a0, X + 0.2, HH - 0.56, 0, 1, 1.2, 1, { b: true }); b.glow(0xffc070, 1.0, X + 0.2, HH - 0.6, 0); b.lamp(X + 0.2, HH - 0.7, 0);
      for (let k = 0; k < 8; k++) b.box(0.2 + (k % 3) * 0.1, 0.006, 0.14, 0xc8a878, X - 1.4 + k * 0.4, 0.045, -DD + 1.05 + (k % 2) * 0.2, 0, k, 0);
      b.glow(0xffa050, 2.2, X, 1.2, 0.5); }
    b.done(); const grp = b.group; grp.position.set(x, Hf, z); grp.rotation.y = ry; g.add(grp);
    const pl = new THREE.PointLight(0xffb870, 1.1, 12); pl.position.set(x, Hf + 2.2, z); g.add(pl);
    const c = Math.cos(ry), sn = Math.sin(ry), W2 = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    vil.house = { x, z, ry, Hf, sol: b.solids, W2, L2: (wx, wz) => { const dx = wx - x, dz = wz - z; return [dx * c - dz * sn, dx * sn + dz * c]; }, seat: W2(10.3, 1.35), look: W2(10.3, 0.6) };
    // Thomas sitzt am Brett und wartet auf einen Gegner
    const m = npcMesh(THOMAS); const [tx, tz] = W2(11.4, -1.05); m.position.set(tx, Hf + 0.06, tz); m.rotation.y = ry + PI; g.add(m);   // Thomas steht an der Werkbank
    vil.npcs.push({ id: 'thomas', R: THOMAS_R, name: 'THOMAS McMURRAY', g: m, x: tx, z: tz, ph: 0.4, hx: tx, hz: tz, u: 0, dir: 1 });
  }
  function vilHouseHit(wx, wz) { const h = vil.house; if (!h) return false; const [lx, lz] = h.L2(wx, wz); for (const r of h.sol) if (lx > r[0] - 0.3 && lx < r[1] + 0.3 && lz > r[2] - 0.3 && lz < r[3] + 0.3) return true; return false; }
  function vilHouseFloor(wx, wz) { const h = vil.house; if (!h) return null; const [lx, lz] = h.L2(wx, wz); if (Math.abs(lx) < 6.2 && lz > -4.7 && lz < 4.6) return h.Hf + 0.05;
    if (lx > 8.1 && lx < 13.9 && lz > -2.4 && lz < 2.4) return h.Hf + 0.06;
    if (lx > 9.6 && lx < 12.4 && lz >= 2.4 && lz < 4.6) { const t = (lz - 2.4) / 2.2, g = World.meshHeight(wx, wz); return Math.max(g, h.Hf + 0.06 + (g - h.Hf - 0.06) * t); }
    if (lx > 0.8 && lx < 4.5 && lz >= 4.6 && lz < 7.5) { const t = (lz - 4.6) / 2.9, g = World.meshHeight(wx, wz); return Math.max(g, h.Hf + 0.05 + (g - h.Hf - 0.05) * t); } return null; }
  function thomasTalk(n) {
    const M = save.mcm = save.mcm || {}, first = !M.met, W = 'THOMAS McMURRAY'; M.met = 1; M.tN = (M.tN || 0) + 1; persist();
    const bye = () => { dlgClose(); say(bagPick('tbye', ['Come back. The board is always set up.', 'Mind the generator on the way out. It bites.', 'Tell Mum I ate something. She will ask.']), W, 4); };
    const play = () => { dlgClose(); unlockPtr(); const h = vil.house; if (h && !foot.sitting) { foot.st = [foot.x, foot.z, foot.y]; foot.x = h.seat[0]; foot.z = h.seat[1]; foot.y = h.Hf + 0.17; foot.yaw = Math.atan2(-(h.look[0] - h.seat[0]), -(h.look[1] - h.seat[1])); foot.pitch = -0.35; foot.sitting = 'chair'; foot.sitY = -0.55; }
      foot.menu = true; const C = M.chess = M.chess || {};
      TableGames.chess({ name: 'THOMAS McMURRAY', depth: 3, noise: 40, score: () => 'you ' + (C.w || 0) + ' · Thomas ' + (C.l || 0) + ' · draws ' + (C.d || 0), sfx: (k) => { if (k === 'win') Snd.coin(); else Snd.click(); },
        lines: { think: ['Hm.', 'Careful with that bishop.', 'You are not bad. For a pilot.', 'Dad plays like this. All attack, no plan.'], win: ['Well played. Really. Mum will want to know. Do not tell her, she will make a cake.', 'You beat me. Good. Nobody has in a long time.'], loss: ['Mate. You almost had me in the middle there. Again?', 'Do not look so sad. I have had seven years of practice against a very good opponent. Me.'], draw: ['A draw. Fair. Neither of us loses tonight.'] },
        onEnd: (r) => { C[r === 'win' ? 'w' : r === 'loss' ? 'l' : 'd'] = (C[r === 'win' ? 'w' : r === 'loss' ? 'l' : 'd'] || 0) + 1; persist(); },
        onQuit: () => { foot.menu = false; say(bagPick('chbye', ['Thomas puts the pieces back, each on its square, without looking.', 'He turns the board around, so it is ready for whoever sits down next.', '"Good game," he says, and almost smiles.']), '', 5); } }); };
    const cv = convo(W, { id: 'thomas', bye, hub: ['What is it?', 'Mm.', 'Go on.'],
      extra: () => [{ t: 'A game of chess?', f: () => dlgShow(W, first ? 'Sit, the stool by the crate. You are white. I always give the guest white, Mum taught me that. It is the only manners I have left.' : 'Sit. You are white. The stove is on.', [{ t: 'Let us play.', f: play }, { t: 'Maybe later.', f: () => cv.hub() }]) }],
      topics: {
        work: { root: true, rep: true, q: 'What are you working on?', a: () => bagPick('twork', ['Mrs. Holm\'s radio. It hums on every station except the one she wants. A valve, probably. It is always a valve.', 'The stove from the hall. Somebody tried to burn wet birch in it for a whole winter. It is not angry, it is just tired.', 'The school generator. Again. I think the children kick it. I would, too.', 'Nothing important. A clock. It runs fast. I am not sure I want to fix that.']), then: ['shop'] },
        shop: { root: true, q: 'Is this your workshop?', a: 'Dad built the shed for his bicycle, the summer before the war. Now it is mine. Half of Birchholm brings me something broken every week: radios, stoves, the generator when it sulks. I like it. Broken things tell you exactly what is wrong with them.', then: ['people'] },
        people: { q: 'And people do not?', a: 'People say "I am fine" and mean twelve different things. A radio that hums is just a radio that hums. You find the valve, you change it, it stops. ... I know. Mum says I should try it the other way round some time.', then: ['family', 'chessWhy'] },
        chessWhy: { q: 'Is that why you play chess?', a: 'Everything stays on the board. You can see every piece. Nothing comes out of the dark that you did not see coming. ... And it is quiet. You can think in it.', then: ['family'] },
        family: { root: true, need: () => M.inv, q: 'Your mother told me about your family.', a: 'Did she. ... Anna and Lily. We lived in the south, near the coast. I came up here to help Dad with the porch roof. Three days. When the Veil came down, the roads went, the radio went, and then the south went quiet. I was here, visiting. They were not.', then: ['tsorry'] },
        tsorry: { q: 'I am sorry.', a: 'Thank you. People usually do not ask. They think it will break something. It is already broken. It is alright to look at it. ... Lily would have liked you. She liked anybody who flew. She used to stand in the garden and wave at the mail plane.', then: ['lily'] },
        lily: { q: 'Tell me about Lily.', a: 'Six. Loud. Thought the moon followed our car because it liked us. ... She drew planes on everything. The wallpaper. My toolbox. I never painted over the toolbox. It is on the bench, there. The blue one.', then: ['dad'] },
        dad: { root: true, q: 'Your father talks about you.', a: 'He talks about everything. Forty years on the radio does that. ... He is a good man. He climbs those stairs every night for people he has never met. I used to think it was a silly job. Now I think it might be the most important one left.', then: ['stairs'] },
        stairs: { q: 'Forty-four stairs, he says.', a: 'He counts them out loud. Every night. He thinks nobody knows. The whole of Stillhaven knows. ... When he stops counting, I will worry. So I listen for it, when I am there.', then: [] },
      } });
    cv.hub(first ? (M.inv ? 'You must be the pilot. Mum phoned the mast to say you might come by. She phones the mast about everything. ... Thomas. Come in, shut the door. Do you play?' : 'Mind the generator, it bites. ... Oh. You fly, don\'t you. Dad talks about you. Come in out of the cold, I suppose. There is a board on the crate, if you play chess.') : bagPick('thi', ['You came back. Good. The board is set.', 'Pilot. Sit, if you like.', 'Mum said you might come. She says a lot of things. This one was true.']));
  }

  function dogMesh() { const g = new THREE.Group(), fur = new THREE.MeshLambertMaterial({ color: 0x8a6a4a, flatShading: true }), dk = new THREE.MeshLambertMaterial({ color: 0x3a2a1a, flatShading: true });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.8), fur); b.position.y = 0.5; g.add(b); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.32), fur); hd.position.set(0, 0.72, 0.5); g.add(hd);
    const sn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.18), dk); sn.position.set(0, 0.66, 0.72); g.add(sn); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.06), dk); e.position.set(sx * 0.1, 0.9, 0.42); g.add(e); }
    const legs = []; for (const [lx, lz] of [[-0.12, 0.3], [0.12, 0.3], [-0.12, -0.3], [0.12, -0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.09), fur); l.position.set(lx, 0.18, lz); g.add(l); legs.push(l); }
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.34), fur); tl.position.set(0, 0.66, -0.52); tl.rotation.x = -0.6; g.add(tl); g.userData = { legs, tail: tl, head: hd }; return g; }
  function vilFree() { if (vil.g) { scene.remove(vil.g); vil.g.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); } vil.S = null; vil.g = null; vil.npcs = []; vil.dog = null; vil.fire = null; vil.house = null; }
  function vilTick(dt) {
    const on = foot.on || rc.on, px = on ? foot.x : P.pos.x, pz = on ? foot.z : P.pos.z;
    vil.t -= dt; if (vil.t <= 0) { vil.t = 1; const S = on ? World.settleNear(px, pz, 650) : null, ok = S && S.lay && (S.kind !== 'buried') && S.survivors !== false;
      if ((ok ? S : null) !== vil.S) { vilFree(); if (ok) { vilBuild(S); const V = vilSave(S); if (!V.seen) { V.seen = 1; let h = 0; for (const c of S.name) h += c.charCodeAt(0); say(S.name + '. A place that ' + VIL_MOTTO[h % VIL_MOTTO.length] + '.', '', 6); persist(); } letterArrive(S); } } }
    if (!vil.S) return;
    if (vil.fire) { vil.fire.pl.intensity = 1.8 + Math.sin(T * 13) * 0.3 + Math.sin(T * 7.3) * 0.25; }
    for (const n of vil.npcs) {
      const talk = dlg.open && dlg.npc === n, u = n.g.userData, d = Math.hypot(foot.x - n.x, foot.z - n.z);
      if (n.R.anim === 'walk' && !talk && d > 3) {   // der Laternenanzünder geht die Gasse auf und ab
        const L = vil.S.lay; n.u += n.dir * dt * 1.1; if (Math.abs(n.u) > L.len * 0.9) n.dir *= -1; const [x, z] = L.W2(n.u, 3.2); n.g.rotation.y = Math.atan2(x - n.x, z - n.z); n.x = x; n.z = z; n.g.position.set(x, World.meshHeight(x, z), z);
        u.legs[0].rotation.x = Math.sin(T * 5 + n.ph) * 0.5; u.legs[1].rotation.x = -u.legs[0].rotation.x; u.arms[0].rotation.x = -u.legs[0].rotation.x * 0.6; u.arms[1].rotation.x = u.legs[0].rotation.x * 0.6; continue; }
      if (n.sit) { let dy = Math.atan2(foot.x - n.x, foot.z - n.z) - n.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.g.userData.head.rotation.y = d < 9 ? Math.max(-1, Math.min(1, dy)) : 0; }
      else if (d < 10 && !talk && n.R.anim !== 'sway') { const want = Math.atan2(foot.x - n.x, foot.z - n.z); let dy = want - n.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.g.rotation.y += dy * Math.min(1, dt * 2.5); }
      else if (n.R.anim === 'warm' && vil.fire) n.g.rotation.y = Math.atan2(vil.fire.x - n.x, vil.fire.z - n.z);
      npcAnim(n, dt, talk);
      if (!talk) { const t = T + n.ph;
        if (n.R.anim === 'warm') { u.arms[0].rotation.x = u.arms[1].rotation.x = -1.1 + Math.sin(t * 1.3) * 0.06; }
        else if (n.R.anim === 'chop') { const c = (t * 0.8) % 1; u.arms[0].rotation.x = u.arms[1].rotation.x = c < 0.7 ? -2.6 * (c / 0.7) : -2.6 + 3.2 * ((c - 0.7) / 0.3); if (c > 0.97 && d < 40) Snd.knock(); }
        else if (n.R.anim === 'stir') { u.arms[1].rotation.x = -0.9 + Math.sin(t * 3) * 0.2; u.arms[1].rotation.z = Math.cos(t * 3) * 0.2; }
        else if (n.R.anim === 'play') { u.body.position.y = 1.24 + Math.abs(Math.sin(t * 3)) * 0.06; u.arms[0].rotation.x = -0.6 + Math.sin(t * 6) * 0.5; }
        else if (n.R.anim === 'work') { const c = (t * 0.9) % 1; u.arms[0].rotation.x = -0.95 + Math.sin(t * 1.3) * 0.05; u.arms[1].rotation.x = c < 0.6 ? -1.1 - c * 0.9 : -1.64 + (c - 0.6) * 1.35; u.head.rotation.x = 0.3; }
        else if (n.R.anim === 'sway') { n.g.rotation.y = n.ph + t * 0.4; n.g.rotation.z = Math.sin(t * 1.6) * 0.05; u.arms[0].rotation.x = u.arms[1].rotation.x = -1.2; } }
      if (d < (n.sit ? 2.9 : 2.6) && (!foot.near || d < 1.6)) foot.near = { id: 'vnpc', npc: n, label: 'talk to ' + n.R.title };
      if (d < 12 && !vil.said[n.id] && !dlg.open && n.R.anim !== 'sway' && Math.random() < dt * 0.5) { vil.said[n.id] = 1; const V = vilSave(vil.S), k = V[n.id] || 0; if (k > 0) say(['Oh, it is you again.', 'Hello again, pilot.', 'Look who it is.'][k % 3], n.name, 2.5); }
    }
    const dg = vil.dog; if (dg) { const u = dg.g.userData, d = Math.hypot(foot.x - dg.x, foot.z - dg.z); if (d < 8 && !dg.follow) dg.follow = true;
      let mv = 0; if (dg.follow && d > 2.2) { const sp = Math.min(6, (d - 2) * 2) * dt, a = Math.atan2(foot.x - dg.x, foot.z - dg.z); dg.x += Math.sin(a) * sp; dg.z += Math.cos(a) * sp; dg.g.rotation.y = a; mv = 1; }
      dg.g.position.set(dg.x, World.meshHeight(dg.x, dg.z), dg.z); for (let i = 0; i < 4; i++) u.legs[i].rotation.x = mv ? Math.sin(T * 12 + i * Math.PI) * 0.6 : 0; u.tail.rotation.y = Math.sin(T * (dg.follow ? 14 : 3)) * 0.6;
      if (d < 1.9 && !foot.near) foot.near = { id: 'dog', label: 'pet the dog' }; }
  }
  function vilTalk(n) {
    if (n.id === 'seer') { dlg.npc = n; seerTalk(n); return; }
    if (n.id === 'thomas') { dlg.npc = n; thomasTalk(n); return; }
    if (n.id === 'jack') { dlg.npc = n; jackTalk(n); return; }
    if (n.id === 'icemage') { dlg.npc = n; iceTalk(n); return; }
    const S = vil.S, V = vilSave(S), k = V[n.id] = (V[n.id] || 0) + 1, R = n.R; persist(); dlg.npc = n;
    const topics = {}, add = (list, root, pre) => list.map((q, i) => { const id = pre + i; topics[id] = { root, q: q[0], a: q[1], then: q[2] ? add(q[2], false, id + '_') : [] }; return id; });
    add(R.ask, true, 'a');
    const back = () => cv.hub(); const opts = () => {
      const o = [];
      if (R.shop) o.push({ t: 'A bowl of soup, please. (● 3)', off: save.coins < 3, f: () => { save.coins -= 3; updateCoins(); Snd.coin(); persist(); dlgShow(n.name, bagPick('soup', ['There. Hold it with both hands. That is the rule.', 'Eat slowly. It is the only warm thing for miles, make it last.', 'Extra pepper. You look like an extra pepper person.']), [{ t: 'Thank you.', f: () => { dlgClose(); say('The soup is too hot and exactly right. For a minute, nothing is cold.', '', 5); } }]); } });
      const out = (save.letters || []).find((l) => l.to === S.name); if (out) o.unshift({ t: 'I have a letter for someone here.', f: () => letterGive(n, out) });
      if (!(save.letters || []).some((l) => l.from === S.name) && S.kind !== 'camp') o.push({ t: 'Anything you need carried somewhere?', f: () => letterOffer(n) });
      return o; };
    const cv = convo(n.name, { id: 'v_' + S.name + '_' + n.id, hub: ['Something else?', 'Mm?', 'Go on, then.'], topics, extra: () => opts() });
    const g = R.gift, keep = save.keep || []; let line = k === 1 ? R.hi[0] : bagPick('hi_' + n.id, R.hi.slice(1).concat(R.hi[0]));
    if (g && k >= g[0] && !keep.some((q) => q[0] === g[1])) { save.keep = keep.concat([[g[1], g[2], S.name]]); persist(); Snd.ping(); line = g[3]; setTimeout(() => say('Keepsake: ' + g[2], '', 5), 400); }
    cv.hub(line);
  }
  function letterOffer(n) {
    const S = vil.S, cand = World.SETTLE.filter((o) => o !== S && o.kind !== 'buried' && o.survivors !== false && Math.hypot(o.x - S.x, o.z - S.z) < 30000).sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z));
    const to = cand[Math.floor(Math.random() * Math.min(4, cand.length))]; if (!to) { dlgShow(n.name, 'Not today. Everyone I would write to is already here.', [{ t: 'Back.', f: () => vilTalk(n) }]); return; }
    const who = VFIRST[Math.floor(Math.random() * VFIRST.length)], km = Math.hypot(to.x - S.x, to.z - S.z) / 1000;
    dlgShow(n.name, 'Would you? There is someone in ' + to.name + ', about ' + km.toFixed(0) + ' kilometres from here. ' + who + '. Tell them it is from ' + n.name.split(' ')[0].toLowerCase().replace(/^./, (c) => c.toUpperCase()) + '. They will know.', [
      { t: 'I will take it.', f: () => { save.letters = (save.letters || []).concat([{ from: S.name, to: to.name, who, by: n.name, pay: Math.round(20 + km * 3) }]); persist(); Snd.click(); dlgClose(); say('A letter, folded twice, for ' + who + ' in ' + to.name + '. It smells faintly of woodsmoke.', '', 5); } },
      { t: 'Maybe another time.', f: () => vilTalk(n) }]);
  }
  function letterGive(n, L) {
    save.letters = save.letters.filter((q) => q !== L); save.coins += L.pay; updateCoins(); Snd.coin(); save.lettersDone = (save.lettersDone || 0) + 1; persist();
    dlgShow(n.name, bagPick('letter', ['For ' + L.who + '? I will run it over. Oh, they will cry. The good kind.', 'From ' + L.from + '! We thought the road was the only way. Thank you. Here, it is not much.', L.who + ' has been waiting for this since autumn. I am not even exaggerating. Take this.']) + ' (+' + L.pay + ')', [{ t: 'Glad to help.', f: () => vilTalk(n) }]);
  }
  function letterArrive(S) { const L = (save.letters || []).find((l) => l.to === S.name); if (L) say('You have a letter for ' + L.who + ' here. Ask anyone.', '', 4); if (save.sq && save.sq.st === 1 && save.sq.vil === S.name) setTimeout(() => say('By the hall, a woman in a violet coat is already looking your way.', '', 5), 1500); }
  const HG_TXT = {
    kettle: ['The kettle takes its time. You warm your hands on the mug and watch the snow drift past the door.', 'Coffee, black, in a mug that says WORLD\'S OKAYEST PILOT. Someone left it for whoever came next.', 'Tea, strong. The little window above the sink is all frost ferns.'],
    radio: ['Dance music from the forties, very faint, from somewhere south. You leave it on low.', 'A weather report for the coast: snow, then more snow, then a word the announcer does not finish.', 'A man reading out names and runway numbers, slowly, like a prayer. Then static.', 'Only static, and under it something like a choir. You turn the dial back.'],
    bed: ['You lie down for a minute and listen to the stove tick. The roof creaks under the snow. It is a good sound.', 'Ten minutes with your boots on. You dream of a sun that is a little too close.']
  };
  function footActAp(q) {
    const A = foot.A, ap = A.ap; tutHit(q.id);
    if (q.id === 'board' || q.id === 'desk' || q.id === 'office') { Snd.click(); foot.menu = true; menuTab = q.id === 'desk' && ap.own && !flOn() ? 'office' : 'jobs'; menuHJ = q.id === 'board'; mode = 'docked'; unlockPtr(); lastDock = ap; openMenu(ap, q.id === 'board' ? '' : '<i style="opacity:.75">The dispatch desk. Repairs, the shop and the hangar list are all here.</i>'); return; }
    if (q.id === 'npc') { dlg.npc = q.npc; const id = q.npc.id; if (id === 'marlow') marlowTalk(A.ap); else if (id === 'tower') towerTalk(); else if (id === 'eliz') elizTalk(); else if (id === 'rebecca') rebTalk(); else if (id === 'guest') guestTalk(q.npc); return; }
    if (q.id === 'cafeDoor') { cafeDoor(); return; }
    if (q.id === 'towerDoor') { towerDoor(); return; }
    if (q.id === 'cafeUp' || q.id === 'cafeDown') { cafeLadder(A, q.id === 'cafeUp'); return; }
    if (q.id === 'cat') { Snd.click(); say(bagPick('cat', ['The cat opens one eye, decides you are acceptable, and starts to purr like a small engine.', 'You scratch behind its ears. It leans into your hand so hard it almost falls off the rug.', 'The cat rolls over and shows you its belly. It is a trap. You know it is a trap. You pet it anyway. It allows it, this time.', 'Purring. Warm fur, warm fire. For a minute nothing else matters.', 'The cat kneads the rug with its paws and blinks at you very slowly. Rebecca says that means it loves you.']), '', 4.5); return; }
    if (q.id === 'seat') { if (q.seat && apNpc.eliz && q.label === 'sit in the armchair') { say('That is Elisabeth\'s chair tonight. She smiles and points you to the table.', '', 3.5); return; } seatAt(A.ap, q.seat, q.look, q.sy); say(bagPick('sit', ['You sit. The chair creaks, settles, and so do you.', 'You sit for a while and let the warm find your hands.', 'A good chair. You could stay here.']), '', 3); return; }
    if (q.id === 'towerUp' || q.id === 'towerDown') { towerStairs(A, q.id === 'towerUp'); return; }
    if (q.id === 'rent') { rcEnter(); return; }
    if (q.id === 'rare') { rareTalk(q.r); return; }
    if (homeAct(q)) return;
    const t = HG_TXT[q.id]; if (!t) return;
    if (q.id === 'radio') Snd.click(); else if (q.id === 'kettle') Snd.ping();
    say(t[foot.cyc++ % t.length], 'HANGAR', 6);
  }
  /* ================= Lantern Field: die eigene Piste, die eigene Halle ================= */
  const home = { dw: {}, dpos: {}, ap: null, g: null, field: null, depth: null, berm: null, NX: 0, NZ: 6, cat: null, c: null, decorG: null, items: {}, dspots: [], dispSig: '', dispLeft: [], dispG: [], dirty: true, meshT: 0, saveT: 0, avgT: 0, prev: null, spray: null, sp: [], warnT: 0, clr: 0, lb: null, bar: null };
  // Lage der Deko: Abstand von der hinteren linken Ecke der Haupthalle (die Wohnecke wächst nicht mit); c = von der Hallenmitte aus
  const HOME_POS = { rug: [8.5, -6.0, 0], sofa: [8.5, -4.2, 0], stove: [11.7, -2.4, 0], lights: [0, 0, 0, 1], wall: [8.5, -0.28, 0], plant: [1.2, -6.6, 0], shelf: [11.6, -0.4, 0], pet: [10.4, -4.6, 0], flag: [0, 3, 0, 1], jukebox: [17.2, -1.0, 0], paint: null, clock: [4.2, -0.22, 0], scope: [15.4, -7.4, -0.6] };
  // Blickziel [x, z, Höhe, Abstand der Kamera]
  const HOME_LOOK = { rug: [8.5, -6, 0.2, 4.2], sofa: [8.5, -4.2, 0.6, 3.6], stove: [11.7, -2.4, 0.8, 3.2], lights: [8.5, -8, 6.5, 12], wall: [8.5, -0.3, 1.9, 4.4], plant: [1.2, -6.6, 1.0, 3.4], shelf: [11.6, -0.4, 1.8, 3.4], pet: [10.4, -4.6, 0.4, 2.6], flag: [8, -9, 7.5, 13], jukebox: [17.2, -1.0, 0.9, 3.2], paint: [6, -0.3, 2.4, 9], clock: [4.2, -0.3, 2.3, 3.0], scope: [15.4, -7.4, 1.4, 3.4] };
  // Preise des Ausbaus
  const HOME_UP = { main: [0, 350, 800], s: 150, m: 320, l: 650, z: 900, lounge: 300, tuning: 400 };
  const DOOR_STYLES = [['steel', 'steel folding doors', 0], ['wood', 'timber folding doors', 70], ['glass', 'glass folding doors', 120], ['iron', 'iron roller shutter', 90]];
  const SITE_UP = { len: [0, 200, 380], surf: [0, 400, 650], rw2: 450, tower: 500, beacon: 80, appr: 150, fire: 40 };
  const HALL_NAME = { main: 'Main hangar', s: 'Small display hall', m: 'Medium display hall', l: 'Large display hall', z: 'Airship shed' };
  function homeSave() {
    if (!save.home) save.home = { decor: {}, own: {}, snow: null, berm: null, t: Date.now(), cat: null, armed: 1, visits: 0 };
    const H = save.home; H.main = H.main || 0; H.halls = H.halls || {};
    if (H.mainMax === undefined) H.mainMax = H.main;
    H.hide = H.hide || {}; H.doorOwn = H.doorOwn || { steel: 1 }; H.doors = H.doors || {};
    if (H.glass && !H.doorOwn.glass) { H.doorOwn.glass = 1; for (const k of ['main', 's', 'm', 'l']) H.doors[k] = H.doors[k] || 'glass'; }
    if (!H.site) H.site = {}; { const d = { len: 760, surf: 0, rw2: 0, tower: 0, beacon: 0, appr: 0, fire: 0 }; for (const k in d) if (H.site[k] === undefined) H.site[k] = d[k]; H.site.off = H.site.off || {}; }
    H.veh = H.veh || { own: { cat: 1 }, cur: 'cat', up: {} }; H.living = H.living || 'corner';
    return H;
  }
  function homeCfgSync() { const H = homeSave(), c = Hangars.homeCfg; c.main = H.main; c.halls = Object.assign({}, H.halls); c.hide = Object.assign({}, H.hide); c.doors = Object.assign({}, H.doors);
    c.lounge = H.lounge ? 1 : 0; c.living = H.lounge && H.main === 2 ? H.living : 'corner'; c.tuning = H.tuning ? 1 : 0;
    const ap = World.AIRPORTS.find((a) => a.own); if (ap) { const st = H.site, off = st.off || {}; const r2 = ap.site && ap.site.rw2 ? 1 : 0; ap.site = Object.assign({}, st); for (const k in off) if (off[k]) ap.site[k] = 0; ap.len = st.len; if ((ap.site.rw2 ? 1 : 0) !== r2 && homeCfgSync.done) World.refreshTerrain(ap.x, ap.z, 1400); homeCfgSync.done = true; } }   // Querwindbahn neu: Gelände darunter neu einebnen
  const homeAp = () => home.ap || (home.ap = World.AIRPORTS.find((a) => a.own) || null);
  // Die veränderlichen Teile (Schnee, Raupe, Deko, Ausstellung) hängen an der Flughafengruppe; wird sie neu gebaut, hängen wir sie neu an
  function homeAttach() {
    const ap = homeAp(); if (!ap) return null;
    const g = World.airportGroup(ap.id); if (!g || !g.userData.hangar) return null;
    if (g.userData.homeOK) return g;
    g.userData.homeOK = true; home.g = g; const inner = g.children[0], hg = g.userData.hangar, H = homeSave();
    home.NX = Math.round(ap.len / 5);
    if (!home.depth) {
      home.depth = new Float32Array(home.NX * home.NZ); home.berm = [new Float32Array(home.NX), new Float32Array(home.NX)];
      if (H.snow && H.snow.length === home.depth.length) { home.depth.set(H.snow); if (H.berm) { home.berm[0].set(H.berm[0]); home.berm[1].set(H.berm[1]); } }
      else for (let i = 0; i < home.depth.length; i++) home.depth[i] = 0.62 + 0.25 * Math.sin(i * 0.37) * Math.sin(i * 0.11);
      const hrs = Math.max(0, (Date.now() - (H.t || Date.now())) / 3.6e6); if (hrs > 0.02) homeSnow(Math.min(hrs, 3) * 2400 * 0.35);   // Neuschnee seit dem letzten Besuch: etwa ein Drittel Meter pro Stunde
      H.t = Date.now();
    }
    home.field = Hangars.snowField(ap.len, ap.wid, home.NX, home.NZ); home.field.mesh.position.y = 0.2; inner.add(home.field.mesh); home.dirty = true;
    home.cat = Hangars.vehicle(H.veh.cur || 'cat'); inner.add(home.cat); home.inner = inner;
    const catHome = home.catHome = () => ({ x: hg.x - hg.S.doorW / 2 - 3, z: hg.doorZ - 9, yaw: 0, v: 0 });
    if (!home.c) { const cs = H.cat; home.c = cs ? { x: cs[0], z: cs[1], yaw: cs[2], v: 0 } : catHome(); }
    for (const h of g.userData.halls) { const r = h.inside; if (home.c.x > r[0] - 4 && home.c.x < r[1] + 4 && home.c.z > r[2] - 1 && home.c.z < r[3] + 4 && !foot.drive) { home.c = catHome(); H.cat = null; break; } }
    // Schneegischt hinter dem Räumschild
    const pg = new THREE.BufferGeometry(), pn = 160; pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pn * 3).fill(-999), 3));
    home.spray = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xf4f8fc, size: 0.5, map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.6, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })(), transparent: true, opacity: 0.95, depthWrite: false })); home.spray.frustumCulled = false; inner.add(home.spray);
    home.sp = []; for (let i = 0; i < pn; i++) home.sp.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, t: 0 });
    home.decorG = new THREE.Group(); home.decorG.position.set(hg.x, 0, hg.z); inner.add(home.decorG); home.items = {};
    layFix(); homeLayBuild(false);
    for (const k of KEEP_DECOR) homeDecor(k);
    home.dispSig = ''; home.dspots = [];
    homeCatPose(0);
    if (foot.A && foot.A.ap === ap) foot.A = apCtx(ap);
    return g;
  }
  function homeSnow(sec) {   // Schneefall: ungleichmäßig, Rand etwas mehr
    if (!home.depth) return; const NX = home.NX, NZ = home.NZ, r = sec / 2400;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, v = 0.75 + 0.35 * Math.sin(i * 0.23 + j) * Math.cos(i * 0.07) + (j === 0 || j === NZ - 1 ? 0.2 : 0); home.depth[k] = Math.min(1, home.depth[k] + r * v); }
    home.dirty = true;
  }
  function homeCell(lx, lz) { const ap = home.ap; if (!home.depth || Math.abs(lx) >= ap.len / 2 || Math.abs(lz) >= ap.wid / 2) return -1; const i = Math.floor((lx + ap.len / 2) / ap.len * home.NX), j = Math.floor((lz + ap.wid / 2) / ap.wid * home.NZ); return j * home.NX + i; }
  function homeDepthAt(x, z) { const ap = homeAp(); if (!ap || !home.depth) return 0; const [lx, lz] = apL(ap, x, z), k = homeCell(lx, lz); return k < 0 ? 0 : home.depth[k]; }
  /* ----- Deko: Besitz, Belohnungen, Anzeige ----- */
  const decorOf = (slot) => { const H = homeSave(), D = Hangars.DECOR[slot], id = H.decor[slot]; return D.opts.find((o) => o[0] === id) || D.opts[0]; };
  const decorOwned = (slot, o) => o[3] ? !!save.rw[o[3]] : (!o[2] || !!homeSave().own[slot + ':' + o[0]]);
  function homeDecor(slot, id) {
    const g = home.g; if (!g) return; const hg = g.userData.hangar, S = hg.S, o = id ? Hangars.DECOR[slot].opts.find((q) => q[0] === id) : decorOf(slot);
    if (!KEEP_DECOR.includes(slot)) return;
    if (slot === 'paint') { const c = Hangars.PAINT[o[0]] || 0x9a7a58, m = Hangars.paintMat(); m.color.setHex(c); m.emissive.setHex(c).multiply(new THREE.Color(1, 0.82, 0.58)).multiplyScalar(0.16); return; }
    if (home.items[slot]) { home.decorG.remove(home.items[slot]); home.items[slot].traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    g.userData.solids = (g.userData.solids || []).filter((r) => r.slot !== slot); delete home.items[slot];
    let px, pz, py = 0, ry;
    { const p = HOME_POS[slot]; if (p[3]) { px = p[0]; pz = p[1]; ry = p[2]; } else { const Lz = zonePos('living'); if (!Lz) return; [px, pz] = livXf(p[0], p[1]); py = Lz.y; ry = p[2] + Lz.r * Math.PI / 2; } }
    const b = Hangars.decorItem(slot, o[0], S);
    b.group.position.set(px, py, pz); b.group.rotation.y = ry; home.decorG.add(b.group); home.items[slot] = b.group;
    // Kollision der Deko: Rechtecke in Pistenkoordinaten in die Hindernisliste der Gruppe
    const c = Math.cos(ry), sn = Math.sin(ry);
    for (const r of b.solids) { let a = 1e9, bb = -1e9, cc = 1e9, dd = -1e9; for (const [x, z] of [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]]) { const wx = x * c + z * sn, wz = -x * sn + z * c; a = Math.min(a, wx); bb = Math.max(bb, wx); cc = Math.min(cc, wz); dd = Math.max(dd, wz); }
      const q = [a + px + hg.x, bb + px + hg.x, cc + pz + hg.z, dd + pz + hg.z]; q.slot = slot; if (py > 0.05) { q.yb = py; q.yt = py + 2.6; } g.userData.solids.push(q); }
  }
  function homeRevert() { if (!home.prev) return; const s = home.prev.slot; home.prev = null; homeDecor(s); }
  /* ----- Bereiche und Möbel: ein Layout je Hallengröße (Hallenkoordinaten, r = Vierteldrehungen) ----- */
  const ZONE_IDS = ['living', 'work', 'tuning', 'office', 'gym', 'bar'], ZONE_FIX = { living: 1, work: 1 };
  const ZX_BASE = ['living', 'work', 'office', 'gym', 'bar'], ZX_PRICE = { living: 260, work: 160 };
  const zBase = (id) => String(id).split('~')[0];
  // zusätzliche Bereiche: 'gym~2' usw.; sie teilen sich Maße und Inhalt mit dem ersten
  function zxSync() { const H = homeSave(); H.zx = H.zx || []; for (const id of H.zx) { if (!ZONE_IDS.includes(id)) ZONE_IDS.push(id); Hangars.ZONES[id] = Hangars.ZONES[zBase(id)]; } }
  function zxNew(base) { const H = homeSave(); zxSync(); let n = 2; while (H.zx.includes(base + '~' + n)) n++; const id = base + '~' + n; H.zx.push(id); zxSync(); return id; }
  const zxName = (id) => Hangars.ZONES[zBase(id)].name + (id.includes('~') ? ' ' + id.split('~')[1] : '');
  const zoneOwned = (id) => { const H = homeSave(); if (String(id).includes('~')) return !!(H.zx && H.zx.includes(id)); return !!ZONE_FIX[id] || (id === 'tuning' ? !!H.tuning : !!(H.zown && H.zown[id])); };
  const qxf = (px, pz, r, lx, lz) => { const a = r * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [px + lx * c + lz * s, pz - lx * s + lz * c]; };
  const rRot = (q, px, pz, r) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of [[q[0], q[2]], [q[1], q[2]], [q[0], q[3]], [q[1], q[3]]]) { const [X, Z] = qxf(px, pz, r, x, z); a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Z); d = Math.max(d, Z); } return [a, b, c, d]; };
  const rHit = (a, b, m) => { m = m || 0; return a[0] < b[1] + m && a[1] > b[0] - m && a[2] < b[3] + m && a[3] > b[2] - m; };
  const zLocal = (id) => { const Z = Hangars.ZONES[id]; return [-Z.w / 2, Z.w / 2, -Z.d / 2, Z.d / 2]; };
  const FURN_BY = {}; for (const f of Hangars.FURN) FURN_BY[f[0]] = f;
  // Hallen-Ausstattung, die man von oben nicht stellen kann (Lichterketten, Banner, Wandfarbe): bleibt eine Auswahl im Laden
  const KEEP_DECOR = ['lights', 'flag', 'paint'];
  const FX_SPOT = { sofa: { id: 'sofa', x: 0, z: -1.7, label: 'sit down on the sofa', seat: [0, 0.2], look: [0, -3.8] }, stove: { id: 'stove', x: 0, z: -1.6, label: 'warm your hands at the stove' }, pet: { id: 'pet', x: 0, z: -1.4, label: '' }, jukebox: { id: 'juke', x: 0, z: -1.5, label: '' }, scope: { id: 'scopeX', x: 0.9, z: -0.6, label: '' } };
  const isFx = (id) => id.slice(0, 3) === 'fx:';
  const isWallIt = (id) => /^d_(wall|shelf|clock)_/.test(id);
  const thumbKey = (id) => 'f:' + id;
  const invN = (id) => homeSave().inv[id] || 0;
  function itemB(id) {
    const b = Hangars.furnItem(id), m = /^d_([a-z]+)_(\w+)$/.exec(id); if (!m) return b; const k = m[1], v = m[2], sp = FX_SPOT[k];
    if (sp && !(k === 'scope' && v === 'airship')) b.spots.push(Object.assign({}, sp, { v }, k === 'scope' ? { label: v === 'telescope' ? 'look through the telescope' : v === 'globe' ? 'spin the globe' : 'look at the painting' } : {}));
    return b;
  }
  // frühere Stil-Plätze werden Möbel: was man besaß, liegt im Lager; Küche, Bett und Schreibtisch je einmal
  const FX_OLD = ['sofa', 'stove', 'rug', 'wall', 'plant', 'shelf', 'pet', 'clock', 'scope', 'jukebox'];
  function fxOldId(H, k) { const D = Hangars.DECOR[k], o = D.opts.find((q) => q[0] === (H.decor || {})[k]) || D.opts[0]; return Hangars.decorFurnId(k, o[0]); }
  function fxMigrate(H) { H.fx2 = 1; const add = (id) => { if (id && FURN_BY[id]) H.inv[id] = (H.inv[id] || 0) + 1; };
    for (const k of ['kitchen', 'bed', 'desk']) add(k);
    for (const k of FX_OLD) { const cur = fxOldId(H, k); for (const o of Hangars.DECOR[k].opts) { const id = Hangars.decorFurnId(k, o[0]); if (!id) continue;
      const owned = o[3] ? !!save.rw[o[3]] : (o[2] && !!(H.own || {})[k + ':' + o[0]]); if (id === cur || owned) add(id); } } }
  // die erste Einrichtung des Wohnbereichs (Abstand von seiner hinteren linken Ecke): wenn die Stücke im Lager sind
  const LIV_DEF = [['kitchen', 2.2, -0.95, 0], ['desk', 9.6, -1.1, 0], ['bed', 1.1, -3.4, 0], ['d_sofa_couch', 6.0, -4.6, 0], ['d_stove_iron', 10.5, -4.6, 0], ['d_wall_posters', 9.6, -0.3, 0], ['d_shelf_books', 5.4, -0.3, 0], ['d_pet_none', 10.4, -5.9, 0]];
  const furnBox = {};
  function furnLocal(id) {
    const ck = id; if (furnBox[ck]) return furnBox[ck]; const b = itemB(id), bx = new THREE.Box3(); b.group.updateMatrixWorld(true);
    b.group.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); bx.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    if (bx.isEmpty()) bx.set(new THREE.Vector3(-0.3, 0, -0.3), new THREE.Vector3(0.3, 0.5, 0.3));
    const wl = isWallIt(id);
    const out = { r: [Math.min(-0.3, bx.min.x - 0.05), Math.max(0.3, bx.max.x + 0.05), Math.min(wl ? -0.2 : -0.3, bx.min.z - 0.05), Math.max(wl ? 0.05 : 0.3, bx.max.z + 0.05)], rz: bx.max.z, sol: b.solids.length > 0, rug: /^rug|^d_rug_/.test(id) || wl, wall: wl };
    b.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); return (furnBox[ck] = out);
  }
  // Wände, an die Bilder, Regal und Uhr gehängt werden: Hallenwände und die Trennwände der Bereiche
  function wallSegs() { const S = home.g.userData.hangar.S, w = S.w, d = S.d, out = [[-w / 2, -d / 2 + 3, -w / 2, d / 2], [w / 2, -d / 2 + 3, w / 2, d / 2], [-w / 2, d / 2, w / 2, d / 2]];
    for (const q of layOf().w || []) { if (q[3] !== 'wall') continue; const [x, z, r] = wallXf(q[0], q[1], q[2]), a = WG / 2 - 0.15; out.push(r ? [x, z - a, x, z + a, 0.09] : [x - a, z, x + a, z, 0.09]); }
    return out; }
  /* ----- Wände zum Selberbauen: 2-m-Gitter ab der hinteren linken Hallenecke ----- */
  const WG = Hangars.WALL_G, WALL_K = ['wall', 'door', 'win'], WALL_T = { wall: 'Wall', door: 'Wall with a door', win: 'Wall with a window' };
  const WALL_TXT = { wall: 'A plain wall, 4 m long and 3.4 m high.', door: 'A wall with a doorway and an open door: the way into a room, or from one room into the next.', win: 'A wall with a window, so you can look out into the hangar.' };
  function wallGrid() { const S = home.g.userData.hangar.S; return { w: S.w, d: S.d, NU: Math.floor(S.w / WG + 1e-6), NV: Math.floor((S.d - 2.5) / WG + 1e-6) }; }
  const wKey = (o, i, j) => o + ',' + i + ',' + j;
  function wallMap() { const m = {}; for (const q of layOf().w || []) m[wKey(q[0], q[1], q[2])] = q[3]; return m; }
  // Mitte und Richtung einer Kante; an den Hallenwänden etwas nach innen
  function wallXf(o, i, j) { const g = wallGrid(), x0 = -g.w / 2 + i * WG, z0 = g.d / 2 - j * WG;
    if (o === 0) return [x0 + WG / 2, z0 - (j === 0 ? 0.09 : 0), 0];
    let x = x0; if (i === 0) x += 0.09; else if (x > g.w / 2 - 0.05) x -= 0.09; return [x, z0 - WG / 2, 1]; }
  function wallRect(o, i, j) { const [x, z] = wallXf(o, i, j), a = WG / 2 - 0.08, t = 0.1; return o === 0 ? [x - a, x + a, z - t, z + t] : [x - t, x + t, z - a, z + a]; }
  const wallRects = () => (layOf().w || []).map((q) => wallRect(q[0], q[1], q[2]));
  function wallOk(o, i, j) { const g = wallGrid(); return o === 0 ? i >= 0 && i < g.NU && j >= 0 && j <= g.NV : i >= 0 && i <= g.NU && j >= 0 && j < g.NV; }
  function wallTest(o, i, j) {
    if (!wallOk(o, i, j)) return 'wall'; const R = wallRect(o, i, j), L = layOf();
    for (const q of homeObst()) if (rHit(R, q, 0.02)) return q.t;
    for (const q of planeRects()) if (rHit(R, q, 0.05)) return 'plane';
    for (const q of home.zsol || []) if (rHit(R, q, 0.02)) return 'zone';
    for (const q of furnRects(-1)) if (!furnLocal(L.f[q.i][0]).rug && rHit(R, q, 0.02)) return 'furn';
    return ''; }
  // die Kante unter dem Mauszeiger
  function wallEdgeAt(x, z) { const g = wallGrid(), u = (x + g.w / 2) / WG, v = (g.d / 2 - z) / WG, fu = u - Math.floor(u), fv = v - Math.floor(v), du = Math.min(fu, 1 - fu), dv = Math.min(fv, 1 - fv);
    const e = dv < du ? { o: 0, i: Math.floor(u), j: Math.round(v) } : { o: 1, i: Math.round(u), j: Math.floor(v) }; e.k = wKey(e.o, e.i, e.j); e.d = Math.min(du, dv) * WG; return wallOk(e.o, e.i, e.j) ? e : null; }
  // geschlossene Räume: Gitterzellen, die man von außen nicht ohne eine Wand erreicht; Türen zählen als Wand
  function wallRooms() { const g = wallGrid(), m = wallMap(), NU = g.NU, NV = g.NV, N = NU * NV, seen = new Uint8Array(N), q = [];
    const open = (o, i, j) => !m[wKey(o, i, j)], push = (i, j) => { const k = j * NU + i; if (!seen[k]) { seen[k] = 1; q.push(k); } };
    for (let i = 0; i < NU; i++) { if (open(0, i, 0)) push(i, 0); if (open(0, i, NV)) push(i, NV - 1); }
    for (let j = 0; j < NV; j++) { if (open(1, 0, j)) push(0, j); if (open(1, NU, j)) push(NU - 1, j); }
    while (q.length) { const k = q.pop(), i = k % NU, j = (k - i) / NU;
      if (i > 0 && open(1, i, j)) push(i - 1, j); if (i < NU - 1 && open(1, i + 1, j)) push(i + 1, j); if (j > 0 && open(0, i, j)) push(i, j - 1); if (j < NV - 1 && open(0, i, j + 1)) push(i, j + 1); }
    const lab = new Int32Array(N).fill(-1), rooms = [];
    for (let k = 0; k < N; k++) { if (seen[k] || lab[k] >= 0) continue; const cells = [], st = [k]; lab[k] = rooms.length;
      while (st.length) { const c = st.pop(), i = c % NU, j = (c - i) / NU; cells.push([i, j]);
        for (const [a, b2, o, ei, ej] of [[i - 1, j, 1, i, j], [i + 1, j, 1, i + 1, j], [i, j - 1, 0, i, j], [i, j + 1, 0, i, j + 1]]) { if (a < 0 || b2 < 0 || a >= NU || b2 >= NV) continue; const n = b2 * NU + a; if (seen[n] || lab[n] >= 0 || !open(o, ei, ej)) continue; lab[n] = rooms.length; st.push(n); } }
      rooms.push(cells); }
    return rooms; }
  // Wände, Dach und Raumlampen bauen (das Dach ist im Editor unsichtbar)
  function homeWallBuild() {
    const g = home.g; if (!g || !home.decorG) return; const hg = g.userData.hangar;
    if (home.wallG) { home.wallG.parent && home.wallG.parent.remove(home.wallG); home.wallG.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    const G = home.wallG = new THREE.Group(); home.decorG.add(G); g.userData.solids = g.userData.solids.filter((r) => !r.wl);
    for (const q of layOf().w || []) { const b = Hangars.wallPiece(q[3]), [x, z, r] = wallXf(q[0], q[1], q[2]); b.group.position.set(x, 0, z); b.group.rotation.y = r * Math.PI / 2; G.add(b.group);
      for (const s2 of b.solids) { const R = rRot(s2, x, z, r), W = [R[0] + hg.x, R[1] + hg.x, R[2] + hg.z, R[3] + hg.z]; W.wl = 1; g.userData.solids.push(W); } }
    const rooms = wallRooms(), gr = wallGrid(), cells = [], lamps = [], cx = (i) => -gr.w / 2 + (i + 0.5) * WG, cz = (j) => gr.d / 2 - (j + 0.5) * WG;
    for (const rm of rooms) { let sx = 0, sz = 0; for (const [i, j] of rm) { cells.push([cx(i), cz(j)]); sx += i; sz += j; } sx /= rm.length; sz /= rm.length;
      let best = rm[0], bd = 1e9; for (const c of rm) { const dd = (c[0] - sx) ** 2 + (c[1] - sz) ** 2; if (dd < bd) { bd = dd; best = c; } } lamps.push([cx(best[0]), cz(best[1])]); }
    home.rooms = rooms.length; home.roofG = null;
    if (cells.length) { const rb = Hangars.roofBuild(cells, lamps.slice(0, 16)); rb.group.visible = !ed.on; G.add(rb.group); home.roofG = rb.group; }
  }
  // für alte Spielstände: Wände rund um den Wohnbereich, mit Tür und Fenstern
  function zoneEdges(id, x, z, r) { const g = wallGrid(), R = rRot(zLocal(id), x, z, r);
    const i0 = Math.round((R[0] + g.w / 2) / WG), i1 = Math.round((R[1] + g.w / 2) / WG), j0 = Math.round((g.d / 2 - R[3]) / WG), j1 = Math.round((g.d / 2 - R[2]) / WG), es = [];
    for (let i = i0; i < i1; i++) es.push([0, i, j0], [0, i, j1]); for (let j = j0; j < j1; j++) es.push([1, i0, j], [1, i1, j]);
    return { i0, i1, j0, j1, es: es.filter((e) => wallOk(e[0], e[1], e[2])) }; }
  const edgeMid = (o, i, j) => { const g = wallGrid(); return o === 0 ? [-g.w / 2 + (i + 0.5) * WG, g.d / 2 - j * WG] : [-g.w / 2 + i * WG, g.d / 2 - (j + 0.5) * WG]; };
  // Wände, die einen Bereich umgeben, gehören zu ihm: beim Aufheben und Einlagern gehen sie mit (Lage im Bereich, Art)
  function zoneWallsTake(id) { const p = zoneRaw(id), L = layOf(); if (!p || p.deck || !L.w || !L.w.length) return []; const m = wallMap(), out = [], ks = new Set(), a = p.r * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    for (const e of zoneEdges(id, p.x, p.z, p.r).es) { const k = wKey(e[0], e[1], e[2]); if (!m[k]) continue; const [X, Z] = edgeMid(e[0], e[1], e[2]), dx = X - p.x, dz = Z - p.z; out.push([dx * c - dz * s, dx * s + dz * c, m[k]]); ks.add(k); }
    L.w = L.w.filter((q) => !ks.has(wKey(q[0], q[1], q[2]))); return out; }
  function zoneWallsPut(x, z, r, list) { const L = layOf(); L.w = L.w || []; const m = wallMap();
    for (const [lx, lz, t] of list) { const [X, Z] = qxf(x, z, r, lx, lz), e = wallEdgeAt(X, Z); if (!e || e.d > 0.3 || m[e.k] || wallTest(e.o, e.i, e.j)) continue; L.w.push([e.o, e.i, e.j, t]); m[e.k] = t; } }
  function wallStarter(id, Lz, evict) {
    const g = wallGrid(), L = layOf(); L.w = L.w || []; const { i0, i1, j0, j1, es } = zoneEdges(id, Lz.x, Lz.z, Lz.r);
    if (i1 - i0 < 1 || j1 - j0 < 1 || !es.length) return 0;
    const mi = Math.floor((i0 + i1 - 1) / 2), mj = Math.floor((j0 + j1 - 1) / 2), mid = { f: [0, mi, j1], b: [0, mi, j0], l: [1, i0, mj], r: [1, i1, mj] };
    const [fx, fz] = qxf(0, 0, Lz.r, 0, -1), dir = fz < -0.5 ? 'f' : fz > 0.5 ? 'b' : fx < -0.5 ? 'l' : 'r', typ = {};
    typ[mid[dir].join()] = 'door';
    for (const k of ['f', 'b', 'l', 'r']) { if (k === dir) continue; const e = mid[k], onB = (e[0] === 0 && e[2] === 0) || (e[0] === 1 && (e[1] === 0 || e[1] === g.NU)); if (!onB) typ[e.join()] = 'win'; }
    let n = 0;
    if (evict) for (const e of es) { const R2 = wallRect(e[0], e[1], e[2]); for (let i = L.f.length - 1; i >= 0; i--) { const f = L.f[i]; if (furnLocal(f[0]).rug || (f[4] || 0) > 0.05) continue; if (rHit(R2, rRot(furnLocal(f[0]).r, f[1], f[2], f[3]), 0.02)) { L.f.splice(i, 1); n++; } } }
    const m = wallMap(); for (const e of es) if (!m[wKey(e[0], e[1], e[2])] && !wallTest(e[0], e[1], e[2])) L.w.push([e[0], e[1], e[2], typ[e.join()] || 'wall']);
    return n;
  }
  function wallSnap(id, cx, cz) {
    let best = null;
    for (const sg of wallSegs()) { const dx = sg[2] - sg[0], dz = sg[3] - sg[1], L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((cx - sg[0]) * dx + (cz - sg[1]) * dz) / L2)), px = sg[0] + dx * t, pz = sg[1] + dz * t, dd = Math.hypot(cx - px, cz - pz);
      if (dd > 2.4 || (best && dd >= best.d)) continue; let nx = -dz, nz = dx; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; if ((cx - px) * nx + (cz - pz) * nz < 0) { nx = -nx; nz = -nz; } best = { d: dd, px, pz, nx, nz, o: sg[4] || 0.13 }; }
    if (!best) return null; const r = ((Math.round(Math.atan2(-best.nx, -best.nz) / (Math.PI / 2)) % 4) + 4) % 4, off = furnLocal(id).rz + best.o;
    return [best.px + best.nx * off, best.pz + best.nz * off, r]; }
  function layOf() {
    const H = homeSave(); H.lay = H.lay || {}; H.zown = H.zown || {}; zxSync();
    if (!H.inv) { H.inv = {}; const n = (id) => { if (id && id !== 'none' && FURN_BY[id]) H.inv[id] = (H.inv[id] || 0) + 1; };
      for (let i = 0; i < 14; i++) n(Hangars.FLOOR_DEF[i]); for (const k in H.own) { const m = /^f\d+:(\w+)$/.exec(k); if (m) n(m[1]); } }
    if (!H.fx2) fxMigrate(H);
    let L = H.lay[H.main]; if (!L) L = H.lay[H.main] = { z: {}, f: [], pk: {}, fresh: 1 };
    L.pk = L.pk || {}; return L;
  }
  const onDeck = () => { const H = homeSave(), S = home.g.userData.hangar.S; return !!(H.lounge && H.main === 2 && H.living === 'lounge' && S.w >= 90); };
  function zoneRaw(id) {
    if (ed.hold && ed.hold.kind === 'zone' && ed.hold.id === id) return null;
    const S = home.g.userData.hangar.S, Z = Hangars.ZONES[id];
    if (id === 'living' && onDeck()) return { x: S.w / 2 - 28 + 0.3 + Z.w / 2, z: S.d / 2 - Z.d / 2, y: 6, r: 0, deck: 1 };
    if (!zoneOwned(id)) return null; const p = layOf().z[id]; return p ? { x: p[0], z: p[1], y: 0, r: p[2] } : null;
  }
  function zonePos(id) {
    if (ed.hold && ed.hold.kind === 'zone' && ed.hold.id === id) return null;
    if (zoneOwned(id) && !(id === 'living' && onDeck())) { const L = layOf(), p = L.z[id]; if (p === undefined) { const q = L.z[id] = zoneAuto(id) || (ZONE_FIX[id] ? zoneDef(id) : null); if (q && (L.wv || 0) >= 3) { const n = wallStarter(id, { x: q[0], z: q[1], r: q[2] }, true); if (n) home.evict = (home.evict || 0) + n; } } }
    return zoneRaw(id);
  }
  // Lage im Wohnbereich: Abstand von seiner hinteren linken Ecke (wie früher von der Hallenecke)
  function livXf(ox, oz) { const Lz = zonePos('living'), Z = Hangars.ZONES.living; if (!Lz) return [0, 0]; return qxf(Lz.x, Lz.z, Lz.r, -Z.w / 2 + ox, Z.d / 2 + oz); }
  // der Wohnbereich liegt auf dem Wandraster, damit seine Wände genau passen
  function livSnap(x, z, r) { return zSnap('living', x, z, r); }
  function zSnap(id, x, z, r) { const S = home.g.userData.hangar.S, Z = Hangars.ZONES[id], hw = (r % 2 ? Z.d : Z.w) / 2, hd = (r % 2 ? Z.w : Z.d) / 2, x0 = -S.w / 2 + hw, z0 = S.d / 2 - hd;
    return [x0 + Math.round((x - x0) / WG) * WG, z0 - Math.round((z0 - z) / WG) * WG]; }
  function livGrid() { zoneGrid('living', 18.6, 10.5); }
  // ein Bereich aus der Zeit vor dem Raster: in derselben Ecke aufs Raster, mit der neuen Größe
  function zoneGrid(id, ow, od) { const L = layOf(), p = L.z[id]; if (!p || (id === 'living' && onDeck())) return; const S = home.g.userData.hangar.S, Z = Hangars.ZONES[id], o = rRot([-ow / 2, ow / 2, -od / 2, od / 2], p[0], p[1], p[2]), hw = (p[2] % 2 ? Z.d : Z.w) / 2, hd = (p[2] % 2 ? Z.w : Z.d) / 2;
    const sx = -S.w / 2 + Math.round((o[0] + S.w / 2) / WG) * WG, sz = S.d / 2 - Math.round((S.d / 2 - o[3]) / WG) * WG, x = sx + hw, z = sz - hd;
    const c = placeCtx('zone', id), cs = []; c.fr = [];   // Möbel darin ziehen mit um; was im Weg einer Wand steht, kommt ins Lager
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) cs.push([x + i * WG, z + j * WG, i * i + j * j]); cs.sort((a, b) => a[2] - b[2]);
    for (const q of cs) if (!placeTest(c, 'zone', id, q[0], q[1], p[2])) { p[0] = q[0]; p[1] = q[1]; return; }
    const q = zoneAuto(id); if (q) L.z[id] = q; else { L.z[id] = null; home.zstore = (home.zstore || 0) + 1; } }
  function livDefault() { const L = layOf(), Lz = zonePos('living'); if (!Lz) return; const c = placeCtx('furn', null, -1);
    for (const [id, ox, oz, r0] of LIV_DEF) { if (!FURN_BY[id] || L.f.filter((q) => q[0] === id).length >= invN(id)) continue; const [x, z] = livXf(ox, oz), r = ((r0 + Lz.r) % 4 + 4) % 4, e = [id, x, z, r]; if (Lz.y) e.push(Lz.y);
      if (Lz.y || isWallIt(id) || !placeTest(c, 'furn', id, x, z, r)) { L.f.push(e); c.fr = furnRects(-1); } } }
  function zoneDef(id) { const S = home.g.userData.hangar.S, w = S.w, d = S.d, Z = Hangars.ZONES[id], sn = (q) => { const [x, z] = zSnap(id, q[0], q[1], q[2]); return [x, z, q[2]]; };
    if (id === 'living') return [-w / 2 + Z.w / 2, d / 2 - Z.d / 2, 0];
    if (id === 'work') return sn([w / 2 - Z.d / 2, -d / 2 + 6.5 + Z.w / 2, 1]);
    if (id === 'tuning') return sn([-w / 2 + Z.d / 2, -d / 2 + 14 + Z.w / 2, 3]);
    return null; }
  // fest Eingebautes: Pult, Planungstafel, Treppe, Empore, Torschwelle
  function homeObst() {
    const S = home.g.userData.hangar.S, w = S.w, d = S.d, L0 = -w / 2, F0 = -d / 2, out = [], st = (r, t) => { r.t = t; out.push(r); };
    st([L0, L0 + 2.9, F0 + 3.4, F0 + 6.6], 'fix'); st([L0, L0 + 2.6, F0 + 7.6, F0 + 12.4], 'fix');
    st([w / 2 - 2.3, w / 2, F0 + 16.4, F0 + 18 + (S.gh || 4) / 0.62 + 0.2], 'fix');
    if (S.lounge && w >= 90) { const x0 = w / 2 - 28, z0 = d / 2 - 12; st([x0 - 0.4, w / 2, z0 - 0.4, d / 2], 'fix'); st([x0, x0 + 2.5, z0 - 6 / 0.62 - 1.2, z0], 'fix'); }
    st([L0, w / 2, F0, F0 + 2.5], 'door');
    return out;
  }
  function bayRect(S, span, len) { const bw = Math.min(S.doorW, Math.max(20, span + 4)), bl = Math.max(16, len + 5.5); return [-bw / 2, bw / 2, -S.d / 2 + 0.5, -S.d / 2 + 0.5 + bl]; }
  // Platz der Flugzeuge: Startbucht (groß genug für jedes eigene, das hineinpasst) und die Stellplätze
  // reservierte Stellplätze der Flugzeuge, die in die Halle gehören, auch wenn sie gerade nicht dastehen
  function parkRes() { const H = homeSave(), L = pkOf(), out = []; for (const k in L.pk) { if (!((H.park || []).includes(k) || k === P.key) || !save.owned[k] || !PLANES[k] || !dimsFor(k)) continue; if (ed.hold && ed.hold.kind === 'plane' && ed.hold.id === k) continue; out.push(pkRect(k, L.pk[k])); } return out; }
  function planeRects() {
    const S = home.g.userData.hangar.S, cd = !spec().airship && fitsMain(P.key) ? dimsFor(P.key) : null;
    const b = bayRect(S, cd ? cd.span : 16, cd ? cd.len : 12); b[2] = -S.d / 2; b[3] = Math.min(b[3], S.d / 2 - 12.5); const out = [b];
    for (const r of home.parkR || []) out.push(r); for (const r of parkRes()) out.push(r); return out;
  }
  const zoneRects = (skip) => { const out = []; for (const id of ZONE_IDS) { if (id === skip) continue; const p = zoneRaw(id); if (p && !p.deck) { const r = rRot(zLocal(id), p.x, p.z, p.r); r.id = id; out.push(r); } } return out; };
  const furnRects = (skip) => { const out = []; layOf().f.forEach((f, i) => { if (i === skip || (ed.hold && ed.hold.kind === 'furn' && ed.hold.idx === i)) return; const r = rRot(furnLocal(f[0]).r, f[1], f[2], f[3]); r.i = i; out.push(r); }); return out; };
  function placeCtx(kind, id, skip) { return { obst: homeObst(), planes: planeRects(), zr: kind === 'zone' ? zoneRects(id) : [], zs: kind === 'zone' ? [] : (home.zsol || []), fr: furnRects(kind === 'furn' ? skip : -1), wr: wallRects() }; }
  function placeTest(c, kind, id, x, z, r) {
    if (kind === 'plane') { const o = pkObst(); for (const q of home.park ? home.park.slots : []) if (q.k !== id) { const rr = q.r.slice(); rr.t = 'plane'; o.push(rr); } { const q = pkOf().pk[P.key]; if (q && P.key !== id && fitsMain(P.key)) { const rr = pkRect(P.key, q); rr.t = 'plane'; o.push(rr); } } return pkTest(id, [x, z, r], o); }
    const S = home.g.userData.hangar.S, w = S.w, d = S.d, R = rRot(kind === 'zone' ? zLocal(id) : furnLocal(id).r, x, z, r), m = kind === 'zone' ? -0.01 : 0.32;
    if (kind === 'furn' && furnLocal(id).wall) { for (const o of c.obst) if (rHit(R, o, 0.05)) return o.t; for (const o of c.planes) if (rHit(R, o, 0.1)) return 'plane'; return ''; }
    if (R[0] < -w / 2 + m || R[1] > w / 2 - m || R[2] < -d / 2 + 2.5 || R[3] > d / 2 - m) return 'wall';
    for (const o of c.obst) if (rHit(R, o, 0.05)) return o.t;
    for (const o of c.planes) if (rHit(R, o, 0.1)) return 'plane';
    { const RR = kind === 'zone' ? [R[0] + 0.3, R[1] - 0.3, R[2] + 0.3, R[3] - 0.3] : R; for (const o of c.wr || []) if (rHit(RR, o, 0.02)) return 'wallb'; }
    for (const o of c.zr) if (rHit(R, o, kind === 'zone' ? -0.05 : 0.15)) return 'zone';   // Bereiche dürfen sich berühren: eine Wand zwischen zwei Räumen
    for (const o of c.zs) if (rHit(R, o, 0.05)) return 'zone';
    const rg = kind === 'furn' && furnLocal(id).rug;
    for (const o of c.fr) { if (kind === 'furn' && (rg || furnLocal(layOf().f[o.i][0]).rug)) continue; if (rHit(R, o, kind === 'zone' ? 0.05 : 0.02)) return 'furn'; }
    return '';
  }
  // freier Platz für einen Bereich: am liebsten mit der Rückwand an einer Hallenwand
  function zoneAuto(id) {
    const S = home.g.userData.hangar.S, w = S.w, d = S.d, Z = Hangars.ZONES[id], c = placeCtx('zone', id), df = zoneDef(id);
    if (df && !placeTest(c, 'zone', id, df[0], df[1], df[2])) return df;
    let best = null;
    for (const r of [0, 1, 3]) { const hw = (r % 2 ? Z.d : Z.w) / 2, hd = (r % 2 ? Z.w : Z.d) / 2, xs = [], zs = [];
      for (let x = -w / 2 + hw; x <= w / 2 - hw + 1e-6; x += WG) xs.push(x);
      for (let z = d / 2 - hd; z >= -d / 2 + 2.5 + hd - 1e-6; z -= WG) zs.push(z);
      for (const z of zs) for (const x of xs) { const back = r === 0 ? d / 2 - (z + hd) : r === 1 ? w / 2 - (x + hw) : (x - hw) + w / 2, sc = back * 3 + (d / 2 - z) * 0.05;
        if (best && sc >= best.sc) continue; if (!placeTest(c, 'zone', id, x, z, r)) best = { sc, p: [x, z, r] }; } }
    return best ? best.p : null;
  }
  // nach einem Umbau: was jetzt in festen Einbauten oder außerhalb steht, wird neu gestellt bzw. kommt ins Lager
  function layFix() {
    const L = layOf(); let moved = 0;
    for (const id of ZONE_IDS) { const p = L.z[id]; if (!p || !zoneOwned(id) || (id === 'living' && onDeck())) continue; const c = placeCtx('zone', id); c.planes = []; c.fr = [];
      if (placeTest(c, 'zone', id, p[0], p[1], p[2])) { L.z[id] = undefined; delete L.z[id]; zonePos(id); moved++; } }
    return moved;
  }
  const HOME_TXT2 = {
    gym: ['Twenty presses, slow. The bar is ice cold until the tenth. Somebody has chalked a tally on the wall beside yours.', 'You hit the bag until your knuckles are warm. The chain creaks long after you stop.', 'A few lifts, a long stretch. Outside the wind leans on the doors and gives up.'],
    pool: ['You break. The balls scatter and one rolls all the way back to you. Nobody is there to take a shot.', 'A long, slow frame against yourself. You lose, narrowly.', 'The cue ball stops a finger from the pocket and stays there, as if it is listening.'],
    darts: ['Treble twenty, single one, the wall. Two out of three.', 'Three darts, close together. When you go to pull them out there is a fourth one, dead centre.'],
    arcade: ['The machine plays a little tune and asks for your initials. The high score is already three letters you do not recognise.', 'You fly a little green spaceship until it hits a little green rock. You feel the loss personally.'],
    tv: ['Snow on every channel. On one of them, for a moment, the snow looks like a runway at night.', 'An old film. Somebody lands a biplane in a field and everyone cheers. You switch it off before it ends.'],
    office: []
  };
  function homeLayBuild(dec) {
    const g = home.g; if (!g) return; const hg = g.userData.hangar, S = hg.S, H = homeSave(), L = layOf();
    for (const id of ZONE_IDS) zonePos(id);
    if (home.layG) { home.layG.parent && home.layG.parent.remove(home.layG); home.layG.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    const G = home.layG = new THREE.Group(); home.decorG.add(G);
    g.userData.solids = g.userData.solids.filter((r) => !r.lay); home.zspots = []; home.zsol = []; home.layV = (home.layV || 0) + 1;
    const put = (b, px, py, pz, r, zone, id) => {
      b.group.position.set(px, py, pz); b.group.rotation.y = r * Math.PI / 2; G.add(b.group);
      const sol = b.solids.slice(); if (!zone && !sol.length && !furnLocal(id).rug) { const q = furnLocal(id).r; sol.push([q[0] + 0.05, q[1] - 0.05, q[2] + 0.05, q[3] - 0.05]); }
      for (let s2 of sol) { if (zone) { const Z = Hangars.ZONES[id], c2 = [Math.max(s2[0], -Z.w / 2 + 0.25), Math.min(s2[1], Z.w / 2 - 0.25), Math.max(s2[2], -Z.d / 2 + 0.25), Math.min(s2[3], Z.d / 2 - 0.25)]; if (c2[0] >= c2[1] || c2[2] >= c2[3]) continue; if (s2.yb !== undefined) { c2.yb = s2.yb; c2.yt = s2.yt; } s2 = c2; }
        const q = rRot(s2, px, pz, r); if (zone) home.zsol.push(q.slice()); const W = [q[0] + hg.x, q[1] + hg.x, q[2] + hg.z, q[3] + hg.z]; W.lay = 1;
        if (py > 0.05) { W.yb = py + (s2.yb !== undefined ? s2.yb : 0); W.yt = py + (s2.yt !== undefined ? s2.yt : 2.6); } else if (s2.yb !== undefined) { W.yb = s2.yb; W.yt = s2.yt; } g.userData.solids.push(W); }
      for (const sp of b.spots) { const [x, z] = qxf(px, pz, r, sp.x, sp.z), o = Object.assign({}, sp, { x: x + hg.x, z: z + hg.z, sy: py });
        if (sp.seat) { const a = qxf(px, pz, r, sp.seat[0], sp.seat[1]), l = qxf(px, pz, r, sp.look[0], sp.look[1]); o.seat = [a[0] + hg.x, a[1] + hg.z]; o.look = [l[0] + hg.x, l[1] + hg.z]; } home.zspots.push(o); } };
    for (const id of ZONE_IDS) { const p = zonePos(id); if (p) put(Hangars.zoneItem(id, S, { walls: !p.deck }), p.x, p.y, p.z, p.r, true, id); }
    if (!L.fx2) { L.fx2 = 1; const old = L.fxv; delete L.fxv;
      if (old) { const out = []; for (const f of L.f) { if (!isFx(f[0])) { out.push(f); continue; } const k = f[0].slice(3), id = FX_OLD.includes(k) ? fxOldId(H, k) : k; if (id && FURN_BY[id]) { f[0] = id; out.push(f); } } L.f = out; }
      else { L.f = L.f.filter((f) => !isFx(f[0])); livDefault(); } }
    const wv0 = L.wv;
    if ((L.wv || 0) < 2) { const old = !!L.wv; L.wv = 2; L.w = []; let Lz = zonePos('living'); if (Lz && !Lz.deck) { if (old) livGrid(); Lz = zonePos('living'); const n = wallStarter('living', Lz, true); if (n && old) { home.evict = n; home.evictT = 'The walls are bigger now: 4 m pieces. The living quarters got new walls. '; } } }
    if ((L.wv || 0) < 3) { const old = wv0 !== undefined; L.wv = 3; let n = 0; const OLD = { work: [13.4, 2.8], tuning: [5.2, 2.8], office: [8, 6], gym: [7.5, 6], bar: [10, 7] };
      for (const id of ZONE_IDS) { if (id === 'living') continue; const p0 = L.z[id]; if (!p0 || !zoneOwned(id)) continue; if (old) zoneGrid(id, OLD[id][0], OLD[id][1]); else { const [x, z] = zSnap(id, p0[0], p0[1], p0[2]); p0[0] = x; p0[1] = z; }
        const p = L.z[id]; n += wallStarter(id, { x: p[0], z: p[1], r: p[2] }, true); }
      if (old) { if (n) home.evict = (home.evict || 0) + n; if (ZONE_IDS.some((id) => id !== 'living' && L.z[id] && zoneOwned(id))) home.zmig = 1; } }
    if (L.fresh) { delete L.fresh; const used = {}; const c = placeCtx('furn', null, -1);
      for (const fs of Hangars.floorSlots(S)) { const i = +fs.key.slice(1), id = H.decor['f' + i] || Hangars.FLOOR_DEF[i]; if (!id || id === 'none' || !FURN_BY[id] || (used[id] || 0) >= (H.inv[id] || 0)) continue;
        const r = ((Math.round(fs.ry / (Math.PI / 2)) % 4) + 4) % 4; if (!placeTest(c, 'furn', id, fs.x, fs.z, r)) { L.f.push([id, fs.x, fs.z, r]); used[id] = (used[id] || 0) + 1; c.fr = furnRects(-1); } } }
    L.f.forEach((f, i) => { if (ed.hold && ed.hold.kind === 'furn' && ed.hold.idx === i) return; if (!FURN_BY[f[0]]) return; put(itemB(f[0]), f[1], f[4] || 0, f[2], f[3], false, f[0]); });
    homeWallBuild(); home.dispSig = '';
    if (home.evict || home.zmig || home.zstore) { const n = home.evict || 0, zs = home.zstore || 0, t0 = home.zmig ? 'The workshop, the gym, the bar and the other areas now sit on the wall grid and have walls of their own, with a door. ' : home.evictT || ''; home.evict = 0; home.zmig = 0; home.zstore = 0; home.evictT = '';
      setTimeout(() => say(t0 + (n ? n + (n > 1 ? ' pieces of furniture that stood where the walls go are' : ' piece of furniture that stood where the walls go is') + ' in the store.' : '') + (zs ? ' ' + (zs > 1 ? zs + ' areas found' : 'One area found') + ' no room on the grid: put ' + (zs > 1 ? 'them' : 'it') + ' back from the inventory.' : ''), 'HANGAR', 7), 800); }
  }
  const homeSpot = (id) => (home.zspots || []).find((q) => q.id === id);
  /* ----- Ausstellung: alle anderen eigenen Flugzeuge stehen in den Ausstellungshallen ----- */
  const dimsCache = {};
  function dimsOf(key, mdl) {
    if (dimsCache[key]) return dimsCache[key];
    const b = new THREE.Box3(); mdl.group.updateMatrixWorld(true); mdl.group.traverse((o) => { if (o.isMesh && o.visible && o.geometry && !o.userData.inner) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    const sz = b.getSize(new THREE.Vector3()); return (dimsCache[key] = { span: sz.x, len: sz.z, h: b.max.y - b.min.y, cz: (b.min.z + b.max.z) / 2 });
  }
  // Haupthalle als privater Hangar: vorn Stellplatz 1 (Startbucht, Nase zum Tor), dahinter weitere Stellplätze, so viele hineinpassen
  // freie Rechtecke: Hindernis herausschneiden (alle größten freien Rechtecke bleiben erhalten)
  function freeSub(list, o, min) {
    const out = [];
    for (const f of list) { if (o[0] >= f[1] || o[1] <= f[0] || o[2] >= f[3] || o[3] <= f[2]) { out.push(f); continue; }
      if (o[0] > f[0]) out.push([f[0], o[0], f[2], f[3]]); if (o[1] < f[1]) out.push([o[1], f[1], f[2], f[3]]);
      if (o[2] > f[2]) out.push([f[0], f[1], f[2], o[2]]); if (o[3] < f[3]) out.push([f[0], f[1], o[3], f[3]]); }
    const ok = out.filter((q) => q[1] - q[0] >= min && q[3] - q[2] >= min);
    return ok.filter((a, i) => !ok.some((b, j) => j !== i && b[0] <= a[0] && b[1] >= a[1] && b[2] <= a[2] && b[3] >= a[3] && (j < i || b[0] !== a[0] || b[1] !== a[1] || b[2] !== a[2] || b[3] !== a[3])));
  }
  /* ----- Flugzeuge in der Haupthalle: jedes hat einen Platz (Mitte x, z und Drehung r), den man im Hangar-Editor wie ein Möbel verschiebt ----- */
  const PKM = [1.2, 1.6];   // Rand um Spannweite und Länge
  function pkOf() { const L = layOf(); L.pk = L.pk || {};
    if (!L.pk2) { for (const k in L.pk) { const p = L.pk[k], D = PLANES[k] && dimsFor(k); if (!D || p.length > 2) continue; L.pk[k] = [p[0] + (D.span + 2.4) / 2, p[1] + 1.6 + D.len / 2, 0]; } L.pk2 = 1; }
    return L; }
  function pkRect(k, p) { const D = dimsFor(k), sw = (p[2] % 2 ? D.len : D.span) + PKM[0], sd = (p[2] % 2 ? D.span : D.len) + PKM[1]; return [p[0] - sw / 2, p[0] + sw / 2, p[1] - sd / 2, p[1] + sd / 2]; }
  function pkBounds() { const S = home.g.userData.hangar.S, ins = S.w >= 50 ? 1.5 : 0.8; return [-S.w / 2 + ins, S.w / 2 - ins, -S.d / 2 + 1.5, S.d / 2 - 0.6]; }
  function pkBay() { const S = home.g.userData.hangar.S, cd = !spec().airship && fitsMain(P.key) ? dimsFor(P.key) : null; return bayRect(S, cd ? cd.span : 16, cd ? cd.len : 12); }
  // feste Hindernisse für Flugzeuge: Startbucht, Einbauten, Bereiche, Möbel, Wände
  function pkObst() { const b = pkBay(); return [[b[0] - 1, b[1] + 1, -999, b[3] + 1]].concat(homeObst().filter((q) => q.t !== 'door'), zoneRects(null).map((q) => Object.assign(q.slice(), { t: 'zone' })), furnRects(-1).map((q) => Object.assign(q.slice(), { t: 'furn' })), wallRects().map((q) => Object.assign(q.slice(), { t: 'wallb' }))); }
  function pkTest(k, p, obst) { const r = pkRect(k, p), B = pkBounds(); if (r[0] < B[0] || r[1] > B[1] || r[2] < B[2] || r[3] > B[3]) return 'wall';
    for (const o of obst) if (rHit(r, o, 0)) return o.t === 'zone' || o.t === 'furn' || o.t === 'wallb' || o.t === 'plane' ? o.t : o.t === undefined ? 'plane' : 'fix'; return ''; }
  // freier Platz: so weit hinten und so dicht an eine Wand wie möglich, damit keine Lücken bleiben
  function pkAuto(k, obst) { const B = pkBounds(), D = dimsFor(k); let best = null;
    for (const r of [0, 1, 3]) { const sw = (r % 2 ? D.len : D.span) + PKM[0], sd = (r % 2 ? D.span : D.len) + PKM[1];
      for (let z = B[3] - sd / 2; z >= B[2] + sd / 2 - 1e-6; z -= 1) for (let x = B[0] + sw / 2; x <= B[1] - sw / 2 + 1e-6; x += 1) {
        const sc = (B[3] - (z + sd / 2)) + Math.min(x - sw / 2 - B[0], B[1] - x - sw / 2) * 0.35 + (r ? 4 : 0); if (best && sc >= best.sc) continue;
        if (!pkTest(k, [x, z, r], obst)) best = { sc, p: [Math.round(x * 2) / 2, Math.round(z * 2) / 2, r] }; } }
    return best ? best.p : null; }
  function parkLayout() {
    const H = homeSave(); H.park = H.park || []; const L = pkOf(), bay = pkBay(), obst = pkObst(), hold = ed.hold && ed.hold.kind === 'plane' ? ed.hold.id : null;
    { const q = L.pk[P.key]; if (q && fitsMain(P.key) && !pkTest(P.key, q, obst)) { const r = pkRect(P.key, q); r.t = 'plane'; obst.push(r); } else if (q) delete L.pk[P.key]; }   // Platz des Flugzeugs, das gerade unterwegs ist
    const slots = [], left = [], want = H.park.filter((k) => k !== P.key && k !== hold && save.owned[k] && PLANES[k] && fitsMain(k)), queue = [];
    const place = (k, p) => { const D = dimsFor(k), r = pkRect(k, p); slots.push({ k, D, n: 0, r, rot: p[2], x: p[0], z: p[1] }); L.pk[k] = p; const o = r.slice(); o.t = 'plane'; obst.push(o); };
    for (const k of want) { const p = L.pk[k]; if (p && !pkTest(k, p, obst)) place(k, p); else queue.push(k); }
    queue.sort((a, b) => { const A = dimsFor(a), B2 = dimsFor(b); return B2.span * B2.len - A.span * A.len; });
    for (const k of queue) { const p = pkAuto(k, obst); if (p) place(k, p); else { left.push(k); delete L.pk[k]; } }
    for (const k in L.pk) if (k !== P.key && k !== hold && !slots.find((q) => q.k === k)) delete L.pk[k];
    slots.sort((a, b) => (a.r[2] - b.r[2]) || (a.r[0] - b.r[0])).forEach((q, i) => { q.n = i + 2; });   // nummeriert von vorn nach hinten
    return { bay, slots, left, free: [] };
  }
  // alle Flugzeuge der Haupthalle neu und dicht stellen (größte zuerst)
  function pkTidy() { const L = pkOf(); for (const k in L.pk) delete L.pk[k]; home.dispSig = ''; homeDisplay(); persist(); }
  // Ausstellungshallen: dicht packen, von hinten nach vorn, quer gedreht wenn das Platz spart
  function packHalls(items, halls) {
    const area = new Map(), used = new Map(), out = new Map(halls.map((h) => [h, []])), left = [];
    for (const h of halls) { const S = h.S; used.set(h, []); if (S.zep) { const hw = S.w / 2, cb = 28.2; area.set(h, [[-hw + 3, -cb, -S.d / 2 + 18, S.d / 2 - 24], [cb, hw - 3, -S.d / 2 + 18, S.d / 2 - 24]]); } else area.set(h, [[-S.w / 2 + 2, S.w / 2 - 2, -S.d / 2 + 2, S.d / 2 - 2]]); }
    for (const it of items) {
      if (PLANES[it.k].airship) { const h = halls.find((q) => q.S.zep); if (h) out.get(h).push({ it, x: 0, z: -h.S.d / 2 + 6.6 + it.D.len / 2, r: 0 }); else left.push(it.k); continue; }
      let best = null;
      halls.forEach((h, hi) => { if (it.D.span > h.S.doorW - 0.4 || it.D.h > h.doorH - 0.3) return;
        for (const r of [0, 1]) { const sw = (r ? it.D.len : it.D.span) + 1.4, sd = (r ? it.D.span : it.D.len) + 3.4;
          for (const A of area.get(h)) for (let z = A[3] - sd / 2; z >= A[2] + sd / 2 - 1e-6; z -= 1) for (let x = A[0] + sw / 2; x <= A[1] - sw / 2 + 1e-6; x += 1) {
            const sc = hi * 1000 + (A[3] - z - sd / 2) + Math.min(x - sw / 2 - A[0], A[1] - x - sw / 2) * 0.3 + r * 3; if (best && sc >= best.sc) continue;
            const R0 = [x - sw / 2, x + sw / 2, z - sd / 2, z + sd / 2]; if (used.get(h).some((q) => rHit(R0, q, 0))) continue; best = { sc, h, x, z, r, R0 }; } } });
      if (!best) { left.push(it.k); continue; }
      used.get(best.h).push(best.R0); out.get(best.h).push({ it, x: best.x, z: best.z + (best.r ? 0 : 0.9), r: best.r });
    }
    return { out, left };
  }
  function homeDisplay() {
    const g = home.g, ap = home.ap; if (!g) return;
    const H = homeSave(); H.park = H.park || [];
    const halls = g.userData.halls.filter((h) => h.S.display), all = Object.keys(save.owned).filter((k) => save.owned[k] && PLANES[k] && k !== P.key && !coAway(k)).sort();
    const sig = all.map((k) => k + ((save.tune && save.tune[k] && save.tune[k].paint) || '')).join(',') + '|' + halls.map((h) => h.key).join(',') + '|' + (spec().airship ? 1 : 0) + '|' + P.key + '|' + H.park.join(',') + '|' + g.userData.hangar.S.w + '|' + (home.layV || 0) + '|' + (ed.hold && ed.hold.kind === 'plane' ? ed.hold.id : '') + '|' + JSON.stringify(pkOf().pk); if (sig === home.dispSig) return; home.dispSig = sig;
    { const S0 = g.userData.hangar.S, cd = !spec().airship && fitsMain(P.key) ? dimsFor(P.key) : null, b0 = bayRect(S0, cd ? cd.span : 0, cd ? cd.len : 0); b0[3] = Math.min(b0[3], S0.d / 2 - 12.5);
      const L = layOf(); let n = 0; for (let i = L.f.length - 1; i >= 0; i--) { const f = L.f[i]; if (ed.hold && ed.hold.kind === 'furn' && ed.hold.idx === i) continue; if (rHit(rRot(furnLocal(f[0]).r, f[1], f[2], f[3]), b0, 0)) { L.f.splice(i, 1); n++; } }
      let zm = 0; for (const id of ZONE_IDS) { const p = L.z[id]; if (!p || (id === 'living' && onDeck())) continue; if (rHit(rRot(zLocal(id), p[0], p[1], p[2]), b0, 0)) { delete L.z[id]; zm++; } }
      const w0 = (L.w || []).length; if (w0) { L.w = L.w.filter((q) => !rHit(wallRect(q[0], q[1], q[2]), b0, 0)); if (L.w.length < w0) { homeLayBuild(); home.dispSig = sig + 'x'; say('Some walls stood where the aircraft goes. The crew took them down.', 'HANGAR', 4); persist(); } }
      if (zm) { homeLayBuild(); home.dispSig = sig + 'x'; say('An area stood where the aircraft goes. The crew moved it overnight; check the hangar editor.', 'HANGAR', 4); persist(); }
      if (n) { homeLayBuild(); home.dispSig = sig + 'x'; say(n + (n > 1 ? ' pieces' : ' piece') + ' of furniture stood where the aircraft goes. The crew carried ' + (n > 1 ? 'them' : 'it') + ' back to the store.', 'HANGAR', 4); persist(); } }
    const pl = home.park = parkLayout(), parked = new Set(pl.slots.map((q) => q.k)), keys = all.filter((k) => !parked.has(k));
    for (const o of home.dispG) { o.parent && o.parent.remove(o); o.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); } home.dispG = [];
    g.userData.solids = g.userData.solids.filter((r) => !r.ex); home.dspots = []; home.dispLeft = []; home.dpos = {}; home.pfoot = [];
    const items = keys.map((k) => { const m = mkPlane(k); paintPlane(m.group, k); return { k, m, D: dimsOf(k, m), gy: m.gearY }; }).sort((a, b) => b.D.span - a.D.span);
    const pk = packHalls(items, halls), outs = pk.out; home.dispLeft = pk.left;
    const st = halls.map((h) => ({ h, out: outs.get(h) }));
    // die geparkten in der Haupthalle: Nase zum Tor, mit Bodenmarkierung und Nummer
    { const hg = g.userData.halls[0], out = pl.slots.map((q) => { const m = mkPlane(q.k); paintPlane(m.group, q.k); return { it: { k: q.k, m, D: q.D, gy: m.gearY }, x: q.x, z: q.z, r: q.rot, q }; });
      home.parkR = pl.slots.map((q) => q.r);
      if (out.length) st.push({ h: hg, out, park: true }); else home.parkR = []; }
    for (const q of st) {
      if (!q.out.length) continue; const hg = q.h;
      for (const o of q.out) { const th = (o.r || 0) * Math.PI / 2, ox = o.x - o.it.D.cz * Math.sin(th), oz = o.z - o.it.D.cz * Math.cos(th); o.ox = ox; o.oz = oz; const mg = Hangars.mergeModel(o.it.m.group, true); mg.position.set(ox, o.it.gy + 0.12, oz); mg.rotation.y = th; hg.group.add(mg); home.dispG.push(mg); }
      for (const o of q.out) if (!q.park) home.dpos[o.it.k] = [hg.x + o.ox, hg.z + o.oz, (o.r || 0) * Math.PI / 2];
      for (const o of q.out) { const sw = ((o.r || 0) % 2 ? o.it.D.len : o.it.D.span) / 2, sd = ((o.r || 0) % 2 ? o.it.D.span : o.it.D.len) / 2; home.pfoot.push({ k: o.it.k, r: [hg.x + o.x - sw, hg.x + o.x + sw, hg.z + o.z - sd, hg.z + o.z + sd] }); }
      const ex = Hangars.exhibit(q.out.map((o) => ({ x: o.x, z: o.z, r: o.r || 0, span: o.it.D.span, len: o.it.D.len, name: PLANES[o.it.k].name, key: o.it.k, walk: hasInner(o.it.k) }))); hg.group.add(ex.group); home.dispG.push(ex.group);
      if (q.park) { const mk = Hangars.Builder(); for (const o of q.out) { const r = o.q.r, Y = 0x6ad0b0; for (const [a, b2, c, e] of [[r[0], r[1], r[2], r[2] + 0.25], [r[0], r[1], r[3] - 0.25, r[3]], [r[0], r[0] + 0.25, r[2], r[3]], [r[1] - 0.25, r[1], r[2], r[3]]]) mk.box(b2 - a, 0.012, e - c, Y, (a + b2) / 2, 0.128, (c + e) / 2, 0, 0, 0, { em: 0.5 });
          for (let i = 0; i < o.q.n; i++) mk.box(0.5, 0.014, 1.6, 0xe8f0ec, r[0] + 1.2 + i * 0.9, 0.13, r[2] + 1.4, 0, 0, 0, { em: 0.5 }); }
        { const b0 = pl.bay; for (const [a, b2, c, e] of [[b0[0], b0[1], b0[3] - 0.25, b0[3]], [b0[0], b0[0] + 0.25, b0[2], b0[3]], [b0[1] - 0.25, b0[1], b0[2], b0[3]]]) mk.box(b2 - a, 0.012, e - c, 0xd9b02a, (a + b2) / 2, 0.128, (c + e) / 2, 0, 0, 0, { em: 0.5 }); mk.box(0.5, 0.014, 1.6, 0xe8f0ec, b0[0] + 1.2, 0.13, b0[3] - 1.6, 0, 0, 0, { em: 0.5 }); }
        mk.done(); hg.group.add(mk.group); home.dispG.push(mk.group); }
      for (const r of ex.solids) { const qq = [r[0] + hg.x, r[1] + hg.x, r[2] + hg.z, r[3] + hg.z]; qq.ex = 1; g.userData.solids.push(qq); }
      for (const sp of ex.spots) { const o = Object.assign({}, sp, { x: sp.x + hg.x, z: sp.z + hg.z });
        if (q.park) { if (o.id === 'xfly') { o.id = 'ptake'; o.label = 'take the ' + PLANES[o.key].name + ' (towed to bay 1, nose to the door)'; } else if (o.id === 'xboard') { o.id = 'pboard'; o.label = 'step aboard the ' + PLANES[o.key].name; } }
        home.dspots.push(o); }
    }
  }
  // Nach dem Wechsel des Flugzeugs auf der eigenen Piste: es steht in der kleinsten Halle, in die es passt (sonst auf dem Vorfeld)
  function homePlacePlane() {
    const ap = homeAp(), A = apCtx(ap); if (!A) return '';
    const D = planeDims(), fit = (h) => D.span < h.S.doorW - 0.4 && D.h < h.doorH - 0.3 && D.len + 3.6 < h.S.d;
    let hg = fit(A.hg) && !spec().airship ? A.hg : null;
    if (!hg && spec().airship) hg = A.halls.find((h) => h.S.zep) || null;
    let lx, lz, where;
    if (hg) { lx = hg.x; lz = hg.z - hg.S.d / 2 + D.len / 2 + 2.6; where = 'in the ' + HALL_NAME[hg.key].toLowerCase(); }
    else { lx = A.hg.x; lz = A.hg.doorZ - D.len / 2 - 9; where = 'on the apron. ' + (spec().airship ? 'An airship shed would take her in.' : 'A bigger main hangar would take her in.'); }
    const [wx, wz] = apW(ap, lx, lz); P.pos.set(wx, ap.h + model.gearY, wz); P.yaw = ap.ang; P.pitch = 0; P.roll = 0; P.onGround = true; applyPlane(); camQuat.copy(P.quat); hcPrev.copy(P.pos);
    foot.ox = P.pos.x; foot.oz = P.pos.z; home.dispSig = '';
    return 'The ' + spec().name + ' is waiting ' + where;
  }
  // in der Halle abgestellt oder ausgestiegen: Motor aus, Ruhe
  function engineQuiet() {
    if (foot.on) return true; if (!P.onGround) return false;
    if (walk.on && P.speed < 0.6) return true;   // gelandet und im Rumpf unterwegs: Motor aus, egal wo
    if (P.throttle > 0.02 || P.speed > 0.6) return false;
    const A = airCtxHere(); return !!(A && inHangar(A, P.pos.x, P.pos.z, 2));
  }
  // in der Halle drehen: Nase zum Tor, mittig, hinten Platz
  function noseOut(A, hg) {
    const D = planeDims(), S = hg.S, lz = D.len + 3.6 < S.d ? hg.z - S.d / 2 + D.len / 2 + 2.6 : hg.z, [wx, wz] = apW(A.ap, hg.x, lz);
    P.pos.set(wx, A.ap.h + model.gearY, wz); P.yaw = A.ap.ang; P.pitch = 0; P.roll = 0; P.vel.set(0, 0, 0); P.speed = 0; P.throttle = 0; P.onGround = true; P.airTime = 0; gear.up = false; gear.t = 0; poseGear(); applyPlane(); camQuat.copy(P.quat); hcPrev.copy(P.pos);
  }
  function footOff() { foot.on = false; foot.drive = false; foot.near = null; foot.room = null; foot.sitting = null; foot.sitY = 0; Snd.diesel(false); Snd.hum(false); footLight.intensity = 0; flakes.visible = true; }
  // auf die Startbahn, Nase in Startrichtung; mit Innenraum gleich an Bord, sonst im Cockpit
  function toRunway(aboard) {
    const ap = homeAp(); if (foot.on) footOff();
    if (walk.on) exitWalk(true); if (plan.open) closePlanner(); if (ui.open) uiClose();
    placeAtAirport(ap); hcPrev.copy(P.pos); dockLock = true; look.y = 0; look.p = 0;
    if (aboard && hasInner(P.key) && ensureInner()) enterWalk(); else { fp = true; cockpit = false; }
    persist();
  }
  // ein anderes eigenes Flugzeug heranholen (Tafel in der Halle)
  function callPlane(k, board) {
    if (!save.owned[k] || !PLANES[k]) return; const ap = homeAp(), A = apCtx(ap), H = homeSave(); H.park = H.park || [];
    fade.style.opacity = 1; Snd.click();
    setTimeout(() => {
      let gone = '';
      if (k !== P.key) { const old = P.key, inMain = P.onGround && inHangar(A, P.pos.x, P.pos.z, 1) === A.hg, i = H.park.indexOf(k), Lp = pkOf(), spot = Lp.pk[k];
        // Tausch: die alte kommt auf den Platz der neuen; passt sie dort nicht hin, geht sie in die Sammlung
        delete Lp.pk[k]; delete Lp.pk[old];
        const keepOld = fitsMain(old) && (inMain || P.onGround);
        if (keepOld) { if (i >= 0) H.park[i] = old; else if (!H.park.includes(old)) H.park.push(old); } else if (i >= 0) H.park.splice(i, 1);
        const j = H.park.indexOf(k); if (j >= 0) H.park.splice(j, 1);
        setPlane(k); applyPlane(); home.dispSig = '';
        if (keepOld && spot) { const o = pkObst(); for (const q of H.park) if (q !== old && Lp.pk[q] && dimsFor(q)) { const rr = pkRect(q, Lp.pk[q]); o.push(rr); }
          if (!pkTest(old, spot, o)) Lp.pk[old] = spot; else { H.park = H.park.filter((q) => q !== old); gone = ' The ' + PLANES[old].name + ' does not fit on her spot; she goes to the collection.'; } } }
      const D = planeDims(), m = A.hg, fit = !PLANES[k].airship && D.span < m.S.doorW - 0.4 && D.h < m.doorH - 0.3 && D.len + 3.6 < m.S.d;
      if (fit) { noseOut(A, m); P.throttle = 0; foot.ox = P.pos.x; foot.oz = P.pos.z; home.dispSig = '';
        if (Math.hypot(foot.x - P.pos.x, foot.z - P.pos.z) < Math.max(D.span, D.len) * 0.5) { const sp = m.spots.find((q) => q.id === 'fleet'); if (sp) { const [x, z] = apW(ap, sp.x, sp.z); foot.x = x; foot.z = z; } }
        home.dispSig = ''; homeDisplay(); const lost = home.park && home.park.left.length ? ' There was no bay left for the ' + home.park.left.map((q) => PLANES[q].name).join(', ') + '; she goes to the collection.' : '';
        if (board === 'seat') { if (walk.on) exitWalk(true); if (foot.on) footOff(); fp = false; cockpit = false; look.y = 0; look.p = 0; dockLock = true; lookBlock = performance.now() + 300; lockPtr(); say('You are in the seat of the ' + spec().name + ', in bay 1, nose to the door. Throttle up and roll out.' + gone + lost, 'HANGAR', 5); }
        else if (board && hasInner(k) && ensureInner()) { if (foot.on) footOff(); enterWalk(); say('You climb aboard the ' + spec().name + ' in bay 1. Take the controls when you are ready.' + gone + lost, 'HANGAR', 5); }
        else say('The ' + spec().name + ' is towed to bay 1 and turned nose to the door. She is ready.' + gone + lost, 'HANGAR', 5); }
      else { toRunway(board !== 'seat'); say('The ' + spec().name + ' is too big for the main hangar. The ground crew has her waiting on the runway, and you are already aboard.', 'HOME', 6); }
      home.dispSig = ''; fade.style.opacity = 0;
    }, 650);
  }
  // aus der Ausstellung: starten oder an Bord gehen
  function exhibitAct(q) {
    const k = q.key; if (!PLANES[k]) return; fade.style.opacity = 1; Snd.click();
    setTimeout(() => {
      setPlane(k); applyPlane(); home.dispSig = '';
      if (q.id === 'xfly') { toRunway(false); say('The ' + spec().name + ' is rolled out of the collection and lined up. The engines are warm. She is all yours.', 'HOME', 5); }
      else { const dp = home.dpos[k], ap = homeAp();
        if (dp) { const [wx, wz] = apW(ap, dp[0], dp[1]); P.pos.set(wx, ap.h + model.gearY, wz); P.yaw = ap.ang + (dp[2] || 0); P.pitch = 0; P.roll = 0; P.speed = 0; P.throttle = 0; P.vel.set(0, 0, 0); P.onGround = true; applyPlane(); camQuat.copy(P.quat); hcPrev.copy(P.pos); }
        foot.on = false; foot.near = null; foot.room = null; footLight.intensity = 0; flakes.visible = true; home.inDisp = true;
        if (hasInner(k) && ensureInner()) { enterWalk(); say('You climb aboard the ' + spec().name + '. It smells of old leather and cold metal. Take the controls and she goes out to the runway; O steps you back down.', 'THE COLLECTION', 6); } }
      fade.style.opacity = 0;
    }, 650);
  }
  /* ----- Ausbau der Anlage ----- */
  const fade = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .6s;z-index:40'; document.body.appendChild(d); return d; })();
  function homeRebuild() {
    const ap = homeAp(); homeCfgSync();
    if (home.depth && Math.round(ap.len / 5) !== home.NX) { home.depth = null; const H = homeSave(); H.snow = null; H.berm = null; }
    const g = World.rebuildAirport(ap.id); home.g = null; home.field = null; homeAttach();
    if (foot.A && foot.A.ap === ap) { foot.A = apCtx(ap); if (apSolid(foot.A, foot.x, foot.z)) { const sp = foot.A.hg.spots.find((q) => q.id === (plan.tab === 1 ? 'layout' : 'planner')); if (sp) { const [x, z] = apW(ap, sp.x, sp.z); foot.x = x; foot.z = z; } } foot.y = footY(); }
    return g;
  }
  function homeBuyItem(key) {
    const H = homeSave(); let price, what;
    if (key === 'main') { if (H.mainMax >= 2) return; price = HOME_UP.main[H.mainMax + 1]; what = 'The main hangar grows to ' + ['', 'medium', 'large'][H.mainMax + 1] + '.'; }
    else if (key === 'lounge') { if (H.lounge) return; if (H.main !== 2) { say('The lounge needs the large main hangar.', 'HOME', 3); Snd.knock(); return; } price = HOME_UP.lounge; what = 'A deck goes up along the back wall, six metres over the floor.'; }
    else if (key === 'tuning') { if (H.tuning) return; price = HOME_UP.tuning; what = 'A pegboard, spray guns, an old terminal: the tuning shop is open where there was room. Move it with the hangar editor.'; }
    else { if (H.halls[key]) return; price = HOME_UP[key]; what = HALL_NAME[key] + ' built.'; }
    if (save.coins < price) { say('Not enough coins (' + price + ').', 'SYSTEM', 2.5); Snd.knock(); return; }
    save.coins -= price; updateCoins(); Snd.coin();
    if (key === 'main') { H.mainMax++; H.main = H.mainMax; } else if (key === 'lounge' || key === 'tuning') H[key] = 1; else { H.halls[key] = 1; delete H.hide[key]; }
    persist(); fade.style.opacity = 1;
    setTimeout(() => { homeRebuild(); plan.dirty = true; fade.style.opacity = 0; say(what + ' ' + ['The builders worked through three nights and left a thermos behind.', 'It smells of fresh paint and cold steel.', 'The crew drove off before dawn. The new steel still ticks in the cold.'][Math.floor(Math.random() * 3)], 'HOME', 6); }, 650);
  }
  /* ----- Belohnungen ----- */
  const REWARDS = [
    { id: 'wendigo', name: 'It Walked on Two Legs', desc: 'Bring a wendigo skull home.', n: () => save.wdHome || 0, goal: 1 },
    { id: 'first', name: 'First Contract', desc: 'Complete a contract.', n: () => save.counter || 0, goal: 1 },
    { id: 'ten', name: 'Regular', desc: 'Complete 10 contracts.', n: () => save.counter || 0, goal: 10 },
    { id: 'hj', name: 'Long Hauler', desc: 'Complete 3 hangar contracts.', n: () => save.st.hj, goal: 3 },
    { id: 'plow', name: 'Keeper of the Field', desc: 'Clear the whole strip 3 times.', n: () => save.st.plow, goal: 3 },
    { id: 'sites', name: 'Far and Wide', desc: 'Walk around 4 remote places.', n: () => Object.keys(save.st.sites).length, goal: 4 },
    { id: 'km', name: 'The Long Way Round', desc: 'Fly 1500 km.', n: () => Math.floor(save.st.km), goal: 1500 },
    { id: 'disc', name: 'Cartographer', desc: 'Make 8 discoveries.', n: () => Object.keys(save.disc).length, goal: 8 },
    { id: 'fleet3', name: 'Small Fleet', desc: 'Own 3 aircraft.', n: () => Object.keys(save.owned).filter((k) => save.owned[k]).length, goal: 3 },
    { id: 'fleet6', name: 'Collector', desc: 'Own 6 aircraft.', n: () => Object.keys(save.owned).filter((k) => save.owned[k]).length, goal: 6 },
    { id: 'halls', name: 'Aerodrome', desc: 'Build all four display halls.', n: () => Object.keys(homeSave().halls).length, goal: 4 }
  ];
  const rewardItem = (id) => { for (const f of Hangars.FURN) if (f[4] === id) return ['furn', [f[0], f[1]]]; for (const slot of KEEP_DECOR) for (const o of Hangars.DECOR[slot].opts) if (o[3] === id) return [slot, o]; return null; };
  let rwT = 0;
  function rewardsTick(dt) {
    if ((rwT -= dt) > 0) return; rwT = 1.5;
    for (const r of REWARDS) if (!save.rw[r.id] && r.n() >= r.goal) {
      save.rw[r.id] = 1; const it = rewardItem(r.id); if (it && it[0] === 'furn') { const H = homeSave(); H.inv = H.inv || {}; H.inv[it[1][0]] = (H.inv[it[1][0]] || 0) + 1; } persist(); plan.dirty = true; Snd.coin(); Snd.bell && Snd.bell(1);
      say('REWARD · ' + r.name + '. ' + (it ? 'New for the hangar: ' + it[1][1] + (it[0] === 'furn' ? '. One is waiting in the store; place it with the hangar editor, or buy more in the shop.' : '. Find it in the shop on the hangar pad at Lantern Field.') : ''), 'REWARD', 7); break;
    }
  }
  /* ----- Tafeln: Flugzeuge, Schlüsselkasten, Tuning, Lageplan ----- */
  const ui = { open: false, el: null, o: null, row: 0, cam: null, tg: new THREE.Vector3(), cv: new THREE.Vector3() };
  const UI_SKIN = {
    full: 'position:fixed;top:3vh;left:2.5vw;right:2.5vw;bottom:3vh;z-index:30;pointer-events:auto;cursor:default;background:radial-gradient(ellipse at 20% 0%,#12302b,#071311 70%);border:1px solid rgba(106,240,192,.35);border-radius:16px;box-shadow:0 3vh 8vh rgba(0,0,0,.75);font:14px Courier New,monospace;color:#cfe8de;display:flex;flex-direction:column;overflow:hidden',
    board: 'position:fixed;top:9vh;width:min(660px,48vw);z-index:30;pointer-events:auto;cursor:default;background:linear-gradient(#24302a,#1c2621);border:12px solid #5a3e26;border-radius:5px;box-shadow:0 2vh 5vh rgba(0,0,0,.6),inset 0 0 40px rgba(0,0,0,.4);font:15px Courier New,monospace;color:#e8e4d4;padding:16px 20px 14px',
    pad: 'position:fixed;top:6vh;width:min(700px,50vw);z-index:30;pointer-events:auto;cursor:default;background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 30% 20%,#13302c,#081614 75%);border:16px solid #17191c;outline:2px solid #3a3e44;border-radius:26px;box-shadow:0 3vh 6vh rgba(0,0,0,.7),inset 0 0 50px rgba(60,255,200,.08),inset 0 0 0 1px rgba(120,255,220,.15);font:15px Courier New,monospace;color:#c8f2e2;padding:14px 20px 12px;text-shadow:0 0 6px rgba(90,255,200,.25)' };
  function uiBuild() { const d = document.createElement('div'); d.style.display = 'none'; document.body.appendChild(d); ui.el = d;
    // Maus: Zeilen anklicken, ◀ ▶ für die Seitenwahl, Reiter, Schließen, Rad zum Blättern
    d.addEventListener('mousedown', (e) => { e.stopPropagation(); const o = ui.o; if (!o || e.button !== 0) return;
      if (o.click && o.click(e)) { if (ui.open && ui.o === o) uiDraw(); return; }
      const t = e.target.closest('[data-t],[data-x],[data-s],[data-i],[data-b]'); if (!t) return; e.preventDefault();
      if (t.dataset.x !== undefined) { uiClose(); return; }
      if (t.dataset.b !== undefined) { if (o.btn) o.btn(t.dataset.b); if (ui.open && ui.o === o) uiDraw(); return; }
      if (t.dataset.t !== undefined) { uiTab(+t.dataset.t); return; }
      const row = t.closest('[data-i]'); if (!row) return; ui.row = +row.dataset.i; const r = o.rows()[ui.row]; if (!r || r.hdr) return;
      if (t.dataset.s !== undefined) { if (r.side) r.side(+t.dataset.s); } else if (r.act) r.act(); else if (r.side) r.side(1);
      if (ui.open && ui.o === o) uiDraw(); });
    d.addEventListener('mousemove', (e) => { if (ui.o && ui.o.full) return; const row = e.target.closest('[data-i]'); if (row && ui.o && +row.dataset.i !== ui.row) { ui.row = +row.dataset.i; uiDraw(); } });
    d.addEventListener('wheel', (e) => { e.stopPropagation(); if (ui.o && ui.o.full) return; e.preventDefault(); if (!ui.o) return; ui.wacc = (ui.wacc || 0) + (e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY);
      while (Math.abs(ui.wacc) >= 90) { const dn = ui.wacc > 0; ui.wacc += dn ? -90 : 90; uiKey(dn ? 'ArrowDown' : 'ArrowUp'); } }, { passive: false });
    d.addEventListener('contextmenu', (e) => e.preventDefault()); }
  function uiOpen(o) { if (!ui.el) uiBuild(); ui.o = o; ui.open = true; ui.row = 0; ui.top = 0; ui.cam = null; ui.el.style.cssText = UI_SKIN[o.skin || 'board']; if (o.narrow) { ui.el.style.width = 'min(500px,34vw)'; ui.el.style.maxHeight = '88vh'; ui.el.style.overflowY = 'auto'; } if (!o.full) { ui.el.style.display = 'block'; ui.el.style.left = o.left ? '3.5vw' : ''; ui.el.style.right = o.left ? '' : '3.5vw'; } if (o.open) o.open(); foot.near = null; unlockPtr(); Snd.click(); uiDraw(); }
  // keep: die Maus bleibt frei (gleich öffnet die nächste Tafel)
  function uiClose(keep) { ui.open = false; ui.cam = null; if (ui.el) ui.el.style.display = 'none'; const o = ui.o; ui.o = null; if (o && o.close) o.close(); Snd.click();
    if (keep !== true && mode === 'flying' && foot.on && !paused && !document.pointerLockElement) { lookBlock = performance.now() + 300; lockPtr(); } }
  function uiTab(i) { const o = ui.o; if (!o || !o.tabs) return; o.tab = (i + o.tabs.length) % o.tabs.length; ui.row = 0; ui.cam = null; if (o.onTab) o.onTab(o.tab); Snd.click(); uiDraw(); }
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function uiDraw() {
    const o = ui.o; if (!o) return; if (o.full) { o.draw2(); return; } const rows = o.rows(), n = rows.length; ui.row = Math.max(0, Math.min(ui.row, n - 1));
    if (n && rows[ui.row].hdr) { let k = ui.row; while (k < n - 1 && rows[k].hdr) k++; if (rows[k].hdr) { k = ui.row; while (k > 0 && rows[k].hdr) k--; } ui.row = k; }
    const per = o.per || 9; let top = ui.top || 0; if (ui.row < top) top = ui.row; if (ui.row >= top + per) top = ui.row - per + 1; top = Math.max(0, Math.min(Math.max(0, n - per), top)); ui.top = top; const pad = o.skin === 'pad', AC = pad ? '#6af0c0' : '#f1d36a', AB = pad ? 'rgba(106,240,192,.14)' : 'rgba(241,211,106,.13)';
    let h = pad ? '<div style="display:flex;justify-content:space-between;font-size:11px;opacity:.55;margin-bottom:6px;letter-spacing:.1em"><span>LANTERN FIELD · HANGAR CONTROL</span><span>' + (() => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); })() + ' · ▮▮▮▯ · ◔ 87%</span></div>' : '';
    h += '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span style="font:bold 21px Courier New,monospace;letter-spacing:.14em;color:' + (pad ? '#e8fff6' : '#f4ecd0') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(o.title) + '</span><span style="white-space:nowrap"><span style="color:' + (pad ? '#ffd27a' : '#f1d36a') + '">● ' + save.coins + '</span><span data-x title="close (Q)" style="cursor:pointer;margin-left:14px;padding:0 6px;border:1px solid rgba(255,255,255,.25);border-radius:5px;opacity:.8">✕</span></span></div>';
    if (o.tabs) h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:9px 0 2px">' + o.tabs.map((t, i) => '<span data-t="' + i + '" style="cursor:pointer;padding:3px 10px;border-radius:6px;font-size:12.5px;letter-spacing:.1em;' + (i === o.tab ? 'background:' + AC + ';color:#081614;font-weight:bold' : 'border:1px solid rgba(255,255,255,.2)') + '">' + (i + 1) + ' ' + esc(t) + '</span>').join('') + '</div>';
    h += '<div style="opacity:.62;margin:5px 0 8px;font-size:13px">' + (o.sub ? o.sub() : '') + '</div>';
    if (o.draw && (!o.drawIf || o.drawIf())) h += '<canvas id="uimap" width="640" height="' + (o.drawH || 190) + '" style="width:100%;display:block;margin:0 0 8px;border:1px solid rgba(106,240,192,.3);border-radius:6px;background:rgba(0,20,16,.55)"></canvas>';
    if (top > 0) h += '<div style="opacity:.4;text-align:center;font-size:12px">▲</div>';
    rows.slice(top, top + per).forEach((r, j) => { const i = top + j, sel = i === ui.row;
      if (r.hdr) { h += '<div style="margin:10px 0 3px;padding:0 2px 2px;font-size:11.5px;letter-spacing:.16em;color:' + AC + ';opacity:.8;border-bottom:1px solid ' + AB + '">' + esc(r.label) + '</div>'; return; }
      const arr = (d) => '<span data-s="' + d + '" style="cursor:pointer;padding:0 7px;color:' + AC + '">' + (d < 0 ? '◀' : '▶') + '</span>';
      h += '<div data-i="' + i + '" style="cursor:pointer;padding:5px 8px;margin:2px 0;border-left:3px solid ' + (sel ? AC : 'transparent') + ';' + (sel ? 'background:' + AB + (pad ? ';border-radius:0 6px 6px 0' : '') : '') + (r.img ? ';display:flex;gap:10px;align-items:center' : '') + '">' + (r.img ? '<img src="' + pvThumb(r.img) + '" style="width:62px;height:46px;flex:none;border-radius:5px;background:#0c1d19;object-fit:cover' + (PV.thumbs[r.img] ? '' : ';opacity:.15') + '"><div style="flex:1;min-width:0">' : '') + '<div style="display:flex;justify-content:space-between;gap:12px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (sel ? 'font-weight:bold;color:' + (pad ? '#ffffff' : '#fff6d0') : '') + (r.dim ? ';opacity:.5' : '') + '">' + esc(r.label) + '</span><span style="white-space:nowrap;font-size:13px;color:' + (r.rc || '#b8d8a0') + '">' + (r.side ? arr(-1) : '') + esc(r.right || '') + (r.side ? arr(1) : '') + '</span></div>' + (r.sub && (sel || o.subs) ? '<div style="opacity:.6;font-size:12.5px;margin-top:2px">' + esc(r.sub) + '</div>' : '') + (r.img ? '</div>' : '') + '</div>'; });
    if (top + per < n) h += '<div style="opacity:.4;text-align:center;font-size:12px">▼</div>';
    if (o.extra) h += o.extra();
    h += '<div style="opacity:.5;margin-top:10px;font-size:12.5px">' + (o.help || 'W/S choose · E select · Q close') + ' · mouse: click, wheel</div>'; ui.el.innerHTML = h;
    if (o.draw && (!o.drawIf || o.drawIf())) { const cv = ui.el.querySelector('#uimap'); if (cv) o.draw(cv.getContext('2d'), cv.width, cv.height, rows[ui.row]); } }
  function uiKey(code) { const o = ui.o; if (o.key && o.key(code)) { if (ui.open && ui.o === o) uiDraw(); return; }
    const rows = o.rows(), n = rows.length, r = rows[ui.row];
    if (o.tabs && code === 'Tab') { uiTab(o.tab + 1); return; }
    const dg = o.tabs && /^Digit([1-9])$/.exec(code); if (dg && +dg[1] <= o.tabs.length) { uiTab(+dg[1] - 1); return; }
    if (code === 'Escape' || code === 'KeyQ' || code === 'KeyO' || code === 'Tab') { uiClose(); return; }
    const mv = (st) => { if (!n) return; let k = ui.row; for (let i = 0; i < n; i++) { k = (k + st + n) % n; if (!rows[k].hdr) break; } ui.row = k; Snd.click(); };
    if (code === 'KeyW' || code === 'ArrowUp') mv(-1);
    else if (code === 'KeyS' || code === 'ArrowDown') mv(1);
    else if ((code === 'KeyA' || code === 'ArrowLeft' || code === 'KeyD' || code === 'ArrowRight') && r && r.side) r.side(code === 'KeyA' || code === 'ArrowLeft' ? -1 : 1);
    else if ((code === 'KeyE' || code === 'Enter' || code === 'Space' || code === 'KeyR') && r && r.act) r.act();
    if (ui.open && ui.o === o) uiDraw(); }
  function uiTick(dt) { const o = ui.o; if (!o) return; if (o.tick) o.tick(dt);
    const L = o.look && o.look(ui.row); if (!L) { ui.cam = null; return; }
    if (!ui.cam) { ui.cam = new THREE.Vector3(foot.x, foot.y + 1.66, foot.z); ui.tg.set(foot.x - Math.sin(foot.yaw) * 5, foot.y + 1.4, foot.z - Math.cos(foot.yaw) * 5); }
    const k = Math.min(1, dt * (o.camK || 2.2)); ui.cv.set(L[0], L[1], L[2]); ui.cam.lerp(ui.cv, k); ui.cv.set(L[3], L[4], L[5]); ui.tg.lerp(ui.cv, k); }
  const buy = (price, what) => { if (save.coins < price) { say('Not enough coins (' + price + ') for ' + what + '.', 'SYSTEM', 2.5); Snd.knock(); return false; } save.coins -= price; updateCoins(); Snd.coin(); persist(); return true; };
  // Hangar-Pad in der Haupthalle: alle Flugzeuge, Stellplätze, heranholen
  function fitsMain(k) { const D = dimsFor(k), m = home.g && home.g.userData.hangar; return !!(D && m && !PLANES[k].airship && D.span < m.S.doorW - 0.4 && D.h < m.doorH - 0.3 && D.len + 3.6 < m.S.d); }
  function dimsFor(k) { if (dimsCache[k]) return dimsCache[k]; if (!BUILD[k]) return null; const m = BUILD[k](); const D = dimsOf(k, m); m.group.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); return D; }
  /* ----- Flugzeugwahl, bildschirmgroß: hingehen und E, oder hier anklicken ----- */
  const FLW = { sel: '', msg: '', msgT: 0, sig: '' };
  function fleetWhere(k) { const ap = homeAp(), A = apCtx(ap), H = homeSave(), pl = home.park || { slots: [] }, sl = pl.slots.find((q) => q.k === k);
    if (k === P.key) { const hg = A && inHangar(A, P.pos.x, P.pos.z, 1); return hg ? (hg.key === 'main' ? ['BAY 1 · yours now', '#ffd27a'] : ['in the ' + HALL_NAME[hg.key].toLowerCase(), '#ffd27a']) : [P.onGround ? 'on the field' : 'flying', '#ffd27a']; }
    if (sl) return ['hangar · bay ' + sl.n, '#6af0c0']; if (home.dpos[k]) return ['collection hall', '#9ac8b8']; return [fitsMain(k) || PLANES[k].airship ? 'in store' : 'in store · too big for the hangar', '#7a9a90']; }
  function openFleetBig() {
    if (!home.g) return; if (ui.open) uiClose(true); if (plan.open) closePlanner(); FLW.sel = FLW.sel && save.owned[FLW.sel] ? FLW.sel : P.key; FLW.msg = ''; Snd.click(); unlockPtr();
    uiOpen({ skin: 'full', full: true, title: 'AIRCRAFT', open: () => { ui.el.style.display = 'flex'; }, draw2: fleetDraw, key: fleetKey, tick: fleetTick, click: fleetClick, close: () => {} });
  }
  function fleetList() { const ks = Object.keys(PLANES).filter((k) => save.owned[k] && k !== P.key); return [P.key].concat(ks); }
  function fleetDraw() {
    const ks = fleetList(), H = homeSave(); H.park = H.park || []; const B = 'cursor:pointer;padding:9px 16px;border-radius:9px;font:bold 14px Courier New,monospace;letter-spacing:.08em;white-space:nowrap;';
    let h = '<div style="display:flex;align-items:center;gap:18px;padding:16px 26px;border-bottom:1px solid rgba(106,240,192,.18)"><div><div style="font-size:11px;letter-spacing:.18em;opacity:.55">LANTERN FIELD · YOUR AIRCRAFT</div><div style="font:bold 28px Courier New,monospace;letter-spacing:.16em;color:#e8fff6">AIRCRAFT</div></div>'
      + '<div style="flex:1;opacity:.7;font-size:13.5px;line-height:1.45">Click one and FLY: she is towed to bay 1 and you take the seat. The one you had takes her place, or goes to the store if she does not fit there.<br>In the hangar you can also just walk up to any aircraft and press <b>E</b>. <b>F</b> opens this screen.</div>'
      + '<span data-b="arr" style="' + B + 'background:rgba(106,240,192,.16);border:1px solid rgba(106,240,192,.6);color:#bfffe8">ARRANGE THE HANGAR (from above)</span><span data-b="tidy" style="' + B + 'border:1px solid rgba(106,240,192,.35);color:#cfe8de">TIDY UP</span><span data-b="x" style="' + B + 'border:1px solid rgba(255,255,255,.3)">✕</span></div>';
    h += '<div style="flex:1;overflow-y:auto;padding:18px 26px;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px;align-content:start">';
    for (const k of ks) { const cur = k === P.key, [w, c] = fleetWhere(k), sel = k === FLW.sel, th = 'pl:' + k + ':' + (ULT[k] && ultLookOn(k) ? 'u' : 'b') + ((save.tune && save.tune[k] && save.tune[k].paint) || ''), n = ULT[k] ? ultMods(k).length : 0, inH = !!(home.park && home.park.slots.find((q) => q.k === k));
      h += '<div data-k="' + k + '" style="cursor:pointer;border-radius:12px;padding:10px;background:' + (sel ? 'rgba(106,240,192,.16)' : 'rgba(0,0,0,.28)') + ';border:2px solid ' + (sel ? '#6af0c0' : cur ? 'rgba(255,210,122,.6)' : 'rgba(106,240,192,.18)') + '">'
        + '<img data-th="' + th + '" src="' + pvThumb(th) + '" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;background:#10221e;display:block' + (PV.thumbs[th] ? '' : ';opacity:.15') + '">'
        + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;gap:8px"><b style="font-size:16px;color:#e8fff6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(PLANES[k].name) + '</b><span style="font-size:12px;text-align:right;color:' + c + '">' + esc(w) + '</span></div>'
        + '<div style="font-size:12px;opacity:.6;margin-top:2px">' + (ULT[k] ? esc(ULT[k].name) + ' ' + n + '/' + ULT[k].mods.length + (ultLookOn(k) ? ' ★' : '') : '&nbsp;') + '</div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:9px">'
        + '<span data-a="fly" data-k="' + k + '" style="' + B + 'flex:1;text-align:center;background:#6af0c0;color:#081614">' + (cur ? 'TAKE THE SEAT' : 'FLY') + '</span>'
        + (!cur && fitsMain(k) ? '<span data-a="park" data-k="' + k + '" style="' + B + 'border:1px solid rgba(106,240,192,.45);color:#bfffe8">' + (inH ? 'TO STORE' : 'PARK') + '</span>' : '')
        + (!cur && fitsMain(k) ? '<span data-a="place" data-k="' + k + '" title="place her yourself, from above" style="' + B + 'border:1px solid rgba(106,240,192,.45);color:#bfffe8">PLACE</span>' : '')
        + '</div></div>'; }
    h += '</div><div style="padding:10px 26px;border-top:1px solid rgba(106,240,192,.18);display:flex;justify-content:space-between;font-size:13px"><span style="color:#ffd27a">' + esc(FLW.msg) + '</span><span style="opacity:.5">arrows choose · E / Enter fly · Esc close</span></div>';
    ui.el.innerHTML = h; FLW.sig = ks.join(',');
  }
  function fleetFly(k) { uiClose(); callPlane(k, 'seat'); }
  function fleetPark(k) { const H = homeSave(); H.park = H.park || []; const i = H.park.indexOf(k); if (i >= 0) { H.park.splice(i, 1); delete pkOf().pk[k]; } else H.park.push(k); home.dispSig = ''; homeDisplay(); persist(); Snd.click();
    const sl = home.park.slots.find((q) => q.k === k); FLW.msg = i >= 0 ? 'The ' + PLANES[k].name + ' goes to the store.' : sl ? 'The ' + PLANES[k].name + ' is towed into the main hangar, bay ' + sl.n + '.' : 'No free space is big enough for the ' + PLANES[k].name + '. ARRANGE THE HANGAR to make room.'; }
  function fleetClick(e) { const t = e.target.closest('[data-a],[data-b],[data-k]'); if (!t) return true;
    if (t.dataset.b === 'x') { uiClose(); return false; }
    if (t.dataset.b === 'arr') { uiClose(true); openEditor(false, true); return false; }
    if (t.dataset.b === 'tidy') { pkTidy(); FLW.msg = 'The crew packs them in tight along the back wall.'; Snd.knock(); return true; }
    const k = t.dataset.k; if (!k) return true;
    if (t.dataset.a === 'fly') { fleetFly(k); return false; }
    if (t.dataset.a === 'park') { fleetPark(k); return true; }
    if (t.dataset.a === 'place') { uiClose(true); openEditor(false, true); edTake('plane', k); return false; }
    FLW.sel = k; Snd.click(); return true; }
  function fleetKey(code) { const ks = fleetList(); let i = Math.max(0, ks.indexOf(FLW.sel));
    if (code === 'Escape' || code === 'KeyQ' || code === 'KeyF') { uiClose(); return true; }
    const cols = Math.max(1, Math.floor((ui.el.clientWidth - 52) / 284));
    if (code === 'ArrowRight' || code === 'KeyD') i++; else if (code === 'ArrowLeft' || code === 'KeyA') i--; else if (code === 'ArrowDown' || code === 'KeyS') i += cols; else if (code === 'ArrowUp' || code === 'KeyW') i -= cols;
    else if (code === 'KeyE' || code === 'Enter' || code === 'Space') { fleetFly(FLW.sel); return true; } else return true;
    FLW.sel = ks[Math.max(0, Math.min(ks.length - 1, i))]; Snd.click(); return true; }
  function fleetTick(dt) { pvPump(1); if (FLW.msgT > 0) FLW.msgT -= dt; }
  function openFleet(tab) {
    if (!tab) { openFleetBig(); return; }
    const ap = homeAp(), A = apCtx(ap), H = homeSave(); H.park = H.park || [];
    const where = (k) => { const pl = home.park || { slots: [] }, sl = pl.slots.find((q) => q.k === k);
      if (k === P.key) { const hg = inHangar(A, P.pos.x, P.pos.z, 1); return hg ? (hg.key === 'main' ? ['BAY 1', '#ffd27a'] : ['in the ' + HALL_NAME[hg.key].toLowerCase(), '#ffd27a']) : [P.onGround ? 'on the field' : 'flying', '#ffd27a']; }
      if (sl) return ['BAY ' + sl.n, '#6af0c0']; if (H.park.includes(k)) return ['no room · collection', '#e8a070'];
      if (home.dpos[k]) return ['collection', '#9ac8b8']; return ['back store', '#7a9a90']; };
    const o = { skin: 'pad', title: 'HANGAR PAD', tabs: ['AIRCRAFT', 'SHOP', 'EDITOR', 'REWARDS'], tab: tab || 0, left: false, per: 8, drawH: 200, drawIf: () => o.tab === 0,
      look: (i) => { const r = o.rows()[i]; return r && r.look ? r.look() : null; }, tick: padTick, onTab: (t) => { if (t === 1) setTimeout(() => { if (ui.o === o) openShop(); }, 0); if (t === 0) setTimeout(() => { if (ui.o === o) openFleetBig(); }, 0); }, close: () => homeRevert(), get help() { return PAD_HELP[o.tab]; },
      sub: () => { if (o.tab) return PAD_SUB[o.tab]; const pl = home.park; return pl ? 'Main hangar: ' + (pl.slots.length + 1) + ' aircraft parked · bay 1 is the launch bay, nose to the door.' : ''; },
      rows: () => { if (o.tab === 1) return [{ label: 'Open the hangar shop', right: 'full screen', act: () => openShop() }]; if (o.tab === 2) return edPadRows(); if (o.tab === 3) return rewardRows(); const out = [], own = Object.keys(PLANES).filter((k) => save.owned[k]);
        for (const k of own) { const cur = k === P.key, fit = fitsMain(k), [w, c] = where(k), inP = H.park.includes(k);
          out.push({ k, label: PLANES[k].name, right: w, rc: c,
            sub: cur ? 'The one you are flying.' : !fit ? (PLANES[k].airship ? 'Lives in the airship shed. E: she is walked out to the runway, and you go aboard.' : 'Too big for the main hangar as it is. E: she waits on the runway, you go aboard.') : inP ? 'Parked in the hangar. E: tow her to bay 1 · A/D: back to the collection.' : 'E: tow her to bay 1 · A/D: park her in the hangar.',
            act: () => { if (cur) return; uiClose(); callPlane(k); },
            side: !cur && fit ? () => { const i = H.park.indexOf(k); if (i >= 0) H.park.splice(i, 1); else H.park.push(k); home.dispSig = ''; homeDisplay(); persist(); Snd.click();
              if (i < 0 && !home.park.slots.find((q) => q.k === k)) say('No free bay is big enough for the ' + PLANES[k].name + '. She stays in the collection until there is room.', 'HANGAR', 3.5);
              else say(i < 0 ? 'The ' + PLANES[k].name + ' is towed in and parked in bay ' + home.park.slots.find((q) => q.k === k).n + '.' : 'The ' + PLANES[k].name + ' goes back to the collection.', 'HANGAR', 3); } : null }); }
        if (P.onGround && inHangar(A, P.pos.x, P.pos.z, 1)) out.push({ label: 'Turn the ' + spec().name + ' round', right: Math.cos(P.yaw - ap.ang) > 0.9 ? 'nose to the door' : 'facing the wall', sub: 'The tug swings her round so she can roll straight out.', act: () => { const hg = inHangar(A, P.pos.x, P.pos.z, 1); noseOut(A, hg); Snd.knock(); say('The tug swings her round, nose to the door.', 'HOME', 3); } });
        return out; },
      draw: (x, W, Hh, sel) => { const g = home.g; if (!g) return; const S = g.userData.hangar.S, pl = home.park || { slots: [], bay: null }, sc = Math.min((W - 40) / S.w, (Hh - 34) / S.d), ox = W / 2, oy = 12 + S.d * sc / 2;
        const R = (r) => [ox + r[0] * sc, oy - r[3] * sc, (r[1] - r[0]) * sc, (r[3] - r[2]) * sc];   // Tor unten
        x.strokeStyle = 'rgba(106,240,192,.8)'; x.lineWidth = 2; x.strokeRect(...R([-S.w / 2, S.w / 2, -S.d / 2, S.d / 2]));
        x.fillStyle = '#081614'; x.fillRect(ox - S.doorW / 2 * sc, oy + S.d / 2 * sc - 2, S.doorW * sc, 5); x.fillStyle = 'rgba(106,240,192,.6)'; x.font = '11px Courier New'; x.textAlign = 'center'; x.fillText('DOOR', ox, oy + S.d / 2 * sc + 14);
        const box = (r, n, k, solid) => { const q = R(r), hi = sel && sel.k === k; x.fillStyle = hi ? 'rgba(255,210,122,.35)' : solid ? 'rgba(106,240,192,.18)' : 'rgba(106,240,192,.05)'; x.fillRect(...q); x.setLineDash(solid ? [] : [5, 4]); x.strokeStyle = hi ? '#ffd27a' : 'rgba(106,240,192,.75)'; x.strokeRect(...q); x.setLineDash([]);
          x.fillStyle = hi ? '#ffd27a' : '#c8f2e2'; x.font = 'bold 15px Courier New'; x.fillText(String(n), q[0] + q[2] / 2, q[1] + q[3] / 2 + 1); if (k && PLANES[k] && q[2] > 44 && q[3] > 30) { const nm = PLANES[k].name.split(' ')[0].toUpperCase(); x.font = (q[2] > 64 ? 10 : 8) + 'px Courier New'; x.fillText(q[2] > 64 ? nm : nm.slice(0, 6), q[0] + q[2] / 2, q[1] + q[3] / 2 + 13); } };
        if (pl.bay) box(pl.bay, 1, inHangar(A, P.pos.x, P.pos.z, 1) === A.hg ? P.key : null, inHangar(A, P.pos.x, P.pos.z, 1) === A.hg);
        for (const q of pl.slots) box(q.r, q.n, q.k, true);
        for (const q of pl.free || []) { const r = R(q); x.strokeStyle = 'rgba(106,240,192,.18)'; x.setLineDash([2, 4]); x.strokeRect(...r); x.setLineDash([]); } } };
    uiOpen(o);
  }
  // Schlüsselkasten: Fahrzeuge kaufen, wählen, verbessern
  function openGarage() {
    const H = homeSave();
    uiOpen({ title: 'KEY BOX', sub: () => 'One set of keys on the hook at a time. The others wait in the shed.',
      look: () => { const c = home.c, ap = home.ap; if (!c) return null; const [wx, wz] = apW(ap, c.x, c.z), [cx, cz] = apW(ap, c.x + 7, c.z - 8); return [cx, ap.h + 4.2, cz, wx, ap.h + 1.0, wz]; },
      rows: () => { const out = [], cur = H.veh.cur || 'cat';
        for (const k in VEH) { const V = VEH[k], own = !!H.veh.own[k];
          out.push({ label: V.name + (k === cur ? '  (keys on the hook)' : ''), right: own ? (k === cur ? 'IN USE' : 'owned') : '● ' + V.price, rc: k === cur ? '#f1d36a' : own ? '#b8d8a0' : '#e8c080', sub: V.desc + ' Top ' + Math.round(V.v * 3.6) + ' km/h.',
            act: () => { if (!own) { if (!buy(V.price, 'the ' + V.name.toLowerCase())) return; H.veh.own[k] = 1; say('The ' + V.name.toLowerCase() + ' comes on the back of the supply sledge. Someone has already filled the tank.', 'HOME', 4); }
              if (H.veh.cur !== k) { H.veh.cur = k; homeVehSwap(); persist(); Snd.click(); } } }); }
        const V = VEH[cur], u = H.veh.up[cur] = H.veh.up[cur] || {};
        for (const [id, nm, pr] of VUP) { if (id === 'blade' && !V.blade) continue; const lv = u[id] || 0, max = pr.length;
          out.push({ label: '· ' + nm + ' ' + '■'.repeat(lv) + '□'.repeat(max - lv), right: lv >= max ? 'max' : '● ' + pr[lv], sub: { eng: 'More power: faster, quicker off the mark.', grip: 'Better grip: tighter turns, harder braking, less wallowing in snow.', light: 'Brighter, longer headlights.', blade: 'Wider blade wings: more of the strip in one pass.' }[id] + ' (' + V.name + ')',
            act: () => { if (lv >= max) return; if (!buy(pr[lv], nm.toLowerCase())) return; u[id] = lv + 1; persist(); if (id === 'blade') homeCatPose(0); say(nm + ' fitted on the ' + V.name.toLowerCase() + '.', 'HOME', 2.5); } }); }
        return out; } });
  }
  // Tuning-Laden in der Haupthalle: Lack, Extras, Werkstatt
  const PAINTS = [['factory', 'factory finish', 0, null], ['arctic', 'arctic white', 60, 0xe8ecf0], ['night', 'night black', 60, 0x24272d], ['olive', 'olive drab', 60, 0x5a6440], ['crimson', 'crimson', 70, 0x8a2420], ['sand', 'desert sand', 60, 0xb8a070], ['ocean', 'ocean blue', 70, 0x2a4a6e], ['ember', 'ember orange', 80, 0xc8602a]];
  function paintPlane(grp, key) {
    if (ULT[key] && ultLookOn(key)) return;   // im vollen Paket-Look: eigener Lack
    const id = save.tune && save.tune[key] && save.tune[key].paint, P2 = PAINTS.find((q) => q[0] === id); if (!P2 || !P2[3]) return;
    const col = new THREE.Color(P2[3]), cache = new Map();
    grp.traverse((o) => { if (!o.isMesh || o.userData.inner || o.userData.tyre || o.userData.ultKeep || !o.material || Array.isArray(o.material)) return; const m = o.material; if (!m.color || m.transparent || m.isMeshBasicMaterial || m.isSpriteMaterial) return;
      const L = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11; if (L < 0.16) return;
      let q = cache.get(m); if (!q) { q = m.clone(); q.color = m.color.clone().lerp(col, 0.72); cache.set(m, q); } o.material = q; });
  }
  function openTuning() {
    const tu = () => { save.tune = save.tune || {}; return save.tune[P.key] = save.tune[P.key] || {}; }; let pv = null;
    const ap = homeAp();
    const apply = () => { const t = tu(); const old = t.paint; if (pv !== null) t.paint = pv; setPlane(P.key); applyPlane(); camQuat.copy(P.quat); if (pv !== null) t.paint = old; };
    uiOpen({ title: 'TUNING · ' + spec().name.toUpperCase(), left: true, sub: () => ULT[P.key] && ui.o && ui.o.tab === 0 ? 'Mods for the aircraft in the hangar. Buy them one by one; taking one off or putting it back is free.' : 'For the aircraft in the hangar. Paint is applied overnight. It is always done by morning.',
      look: () => { const [wx, wz] = [P.pos.x, P.pos.z], D = planeDims(), yw = P.yaw, r = Math.max(D.span, D.len) * 0.75 + 4; return [wx - Math.sin(yw + 0.9) * r, P.pos.y + D.h * 0.6 + 2, wz - Math.cos(yw + 0.9) * r, wx, P.pos.y + D.h * 0.2, wz]; },
      close: () => { if (pv !== null) { pv = null; apply(); } },
      tabs: ULT[P.key] ? ['PACKAGE', 'PAINT & TUNE'] : ['PAINT & TUNE'], tab: 0, per: 10, onTab: () => { pv = null; },
      extra: () => tuneExtra(),
      rows: () => { const t = tu(), own = save.paintOwn = save.paintOwn || { factory: 1 }, cur = pv !== null ? pv : (t.paint || 'factory'), P2 = PAINTS.find((q) => q[0] === cur);
        const U2 = ULT[P.key], pkgTab = U2 && ui.o && ui.o.tab === 0;
        if (pkgTab) { const k = P.key, o = ultRec(k), full = ultLookOn(k);
          const after = (msg) => { delete effCache[k]; persist(); apply(); P.maxHp = spec().maxHp; P.hp = P.maxHp; save.hp[k] = P.hp; refill(); home.dispSig = ''; setTimeout(uiDraw, 0); say(msg + (ultLookOn(k) && !full ? ' She does not look like herself any more: ' + U2.name + '.' : !ultLookOn(k) && full ? ' The ' + U2.name + ' look comes off with it.' : ''), 'TUNING', 4); };
          const row = (q) => { const own = !!o.m[q.id], on = own && !o.off2[q.id], lk = own ? '' : (U2.lock && U2.lock()) || (q.lock && q.lock()) || '';
            if (lk) return { label: '🔒 ' + q.name, rc: '#8a8494', right: 'LOCKED', sub: lk, act: () => { Snd.click(); say(lk, 'TUNING', 5); } };
            return { label: (q.sig ? '★ ' : '') + q.name, rc: on ? '#9dffb0' : own ? '#a8a0b8' : '#f1d36a', right: !own ? '● ' + q.price : on ? '■ FITTED' : '□ OFF', sub: q.desc + (own ? (on ? '  E: take off (free)' : '  E: fit again (free)') : '  E: buy and fit'),
              act: () => { if (!own) { if (!buy(q.price, q.name.toLowerCase())) return; o.m[q.id] = 1; delete o.off2[q.id]; after(q.name + ' fitted. The crew works through the night.'); }
                else { if (on) o.off2[q.id] = 1; else delete o.off2[q.id]; after(on ? q.name + ' taken off. It waits on a pallet in the corner.' : q.name + ' fitted again.'); } } }; };
          const sig = U2.mods.filter((q) => q.sig), rest = U2.mods.filter((q) => !q.sig), owned = U2.mods.filter((q) => o.m[q.id]);
          const out = [];
          if (sig.length) { out.push({ hdr: true, label: '★ LOOK MOD · changes her look on its own' }); sig.forEach((q) => out.push(row(q))); }
          out.push({ hdr: true, label: 'MODS' + (U2.look < 99 ? ' · ' + U2.look + ' fitted together also give the look' : '') }); rest.forEach((q) => out.push(row(q)));
          if (owned.length > 1) { out.push({ hdr: true, label: 'QUICK' });
            out.push({ label: 'Fit everything you own', right: owned.length + ' mods', sub: 'All bought mods back on.', act: () => { for (const q of owned) delete o.off2[q.id]; after('Everything is back on her.'); } });
            out.push({ label: 'Take everything off', right: 'factory', sub: 'Back to how she left the factory. Nothing is lost.', act: () => { for (const q of owned) o.off2[q.id] = 1; after('Everything is on pallets in the corner.'); } }); }
          return out; }
        return [
          { label: 'Paint: ' + P2[1], right: own[cur] ? (cur === (t.paint || 'factory') ? 'on her now' : 'E: apply') : '● ' + P2[2] + '  E: buy', side: (d) => { const i = PAINTS.findIndex((q) => q[0] === cur); pv = PAINTS[(i + d + PAINTS.length) % PAINTS.length][0]; apply(); Snd.click(); uiDraw(); },
            sub: 'A/D: hold a colour card up to her. Bought colours work on every aircraft.', act: () => { if (!own[cur]) { if (!buy(P2[2], 'the ' + P2[1] + ' paint')) return; own[cur] = 1; } t.paint = cur === 'factory' ? undefined : cur; pv = null; persist(); apply(); home.dispSig = ''; say('Painted ' + P2[1] + '. The paint shop smells of solvent and coffee.', 'TUNING', 3); } },
          { label: 'Racing tune', right: t.race ? 'fitted' : '● 220', sub: 'Polished ports, a richer mixture: about 5% more top speed.', act: () => { if (t.race || !buy(220, 'the racing tune')) return; t.race = 1; delete effCache[P.key]; persist(); say('Tuned. She sounds a little angrier.', 'TUNING', 3); } },
          { label: 'Extra flare racks', right: t.flr ? 'fitted' : '● 120', sub: 'Four more flares on every sortie.', act: () => { if (t.flr || !buy(120, 'the flare racks')) return; t.flr = 1; delete effCache[P.key]; P.flares = spec().flares; persist(); say('Four more flares in the racks.', 'TUNING', 3); } },
          { label: 'Winter kit', right: t.winter ? 'fitted' : '● 150', sub: 'Skis on the gear and heated leading edges: she can take off through deeper snow.', act: () => { if (t.winter || !buy(150, 'the winter kit')) return; t.winter = 1; persist(); say('Skis fitted. The snow will not hold her down so easily.', 'TUNING', 3); } },
          { label: 'Workshop: engine, armour, weapons', right: 'open', sub: 'The full list of upgrades and the loadout.', act: () => { uiClose(); Snd.click(); foot.menu = true; menuTab = 'shop'; menuHJ = false; mode = 'docked'; unlockPtr(); lastDock = ap; openMenu(ap, '<i style="opacity:.75">The tuning shop workbench. More to come here.</i>'); } }
        ].flat().filter(Boolean); } });
  }
  // Übersicht im Tuning: Fortschritt zum Look, was verbaut ist, und die ganze Flotte
  function tuneExtra() {
    if (ui.el) { ui.el.style.maxHeight = '92vh'; ui.el.style.overflowY = 'auto'; }
    const U2 = ULT[P.key]; if (!U2 || !ui.o || ui.o.tab !== 0) return '';
    const k = P.key, a = ultMods(k), full = ultLookOn(k), need = U2.look < 99 ? U2.look : 0, sigOn = a.some((q) => q.sig);
    let h = '<div style="margin-top:10px;padding:9px 11px;border:1px solid rgba(200,176,255,.35);border-radius:7px;background:rgba(40,20,70,.25)">';
    h += '<div style="display:flex;justify-content:space-between;font-size:12.5px;letter-spacing:.1em"><b style="color:#d8c8ff">' + esc(U2.name.toUpperCase()) + '</b><span style="color:' + (full ? '#9dffb0' : '#e8c080') + '">' + (full ? 'FULL LOOK ✓' : sigOn ? '' : need ? (need - a.length) + ' more mod' + (need - a.length === 1 ? '' : 's') + ' or ★ for the look' : 'the ★ mod gives the look') + '</span></div>';
    h += '<div style="display:flex;gap:3px;margin:7px 0 6px">' + U2.mods.map((q) => { const on = a.includes(q), own = modHas(k, q.id); return '<div title="' + esc(q.name) + '" style="flex:1;height:9px;border-radius:2px;background:' + (on ? (q.sig ? '#c8a0ff' : '#7ae890') : own ? 'rgba(160,150,190,.45)' : 'rgba(255,255,255,.1)') + (need && U2.mods.indexOf(q) === need - 1 ? ';box-shadow:2px 0 0 #f1d36a' : '') + '"></div>'; }).join('') + '</div>';
    h += '<div style="font-size:12px;opacity:.8">' + (a.length ? 'On her: ' + a.map((q) => esc(q.name)).join(' · ') : 'Nothing fitted yet.') + '</div></div>';
    const fleet = Object.keys(PLANES).filter((q) => save.owned[q] && ULT[q] && q !== k && ultOwn(q));
    h += '<div style="margin-top:8px;font-size:11.5px;letter-spacing:.14em;color:#f1d36a;opacity:.8">THE REST OF THE FLEET' + (fleet.length ? '' : ' · no mods on any other aircraft yet') + '</div>';
    if (fleet.length) { h += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px 14px;font-size:11.5px;margin-top:3px">';
      for (const q of fleet) { const n = ultMods(q).length; h += '<div style="display:flex;justify-content:space-between;opacity:' + (n ? 1 : 0.5) + '"><span>' + esc(PLANES[q].name) + '</span><span style="color:' + (ultLookOn(q) ? '#c8a0ff' : '#b8d8a0') + '">' + n + '/' + ULT[q].mods.length + (ultLookOn(q) ? ' ★' : '') + '</span></div>'; }
      h += '</div>'; }
    return h;
  }
  // Lageplan draußen: Vogelperspektive, Hallen, Tore, Piste, Ausbau
  function openSite() {
    const H = homeSave(), ap = homeAp(), zD = ap.wid / 2 + 33, ST = H.site, sel = {};
    const hallPos = (k) => { if (k === 'main') { const m = Hangars.HOME_MAIN[H.main]; return [-760 * 0.18, zD + m.d / 2, Math.max(70, m.w * 1.3)]; } const h = Hangars.HOME_HALLS[k]; return [760 * h.fx, zD + h.d / 2, Math.max(80, h.d * 0.9)]; };
    const rebuild = (msg) => { persist(); fade.style.opacity = 1; setTimeout(() => { homeRebuild(); homeFixPlane(); fade.style.opacity = 0; if (msg) say(msg, 'HOME', 4); uiDraw(); }, 650); };
    const onoff = (k) => ({ side: () => { ST.off[k] = !ST.off[k]; rebuild(); Snd.click(); } });
    const look = (i) => { const r = ui.o.rows()[i], f = (r && r.f) || [0, 60, 200]; const [tx, tz] = apW(ap, f[0], f[1]), [cx, cz] = apW(ap, f[0], f[1] - f[2] * 0.85); return [cx, ap.h + f[2], cz, tx, ap.h, tz]; };
    uiOpen({ title: 'SITE PLAN', bird: true, left: true, per: 10, camK: 1.8, look, help: 'W/S choose · A/D switch · E build / buy · Q close',
      sub: () => 'Looking down on the field. Changes are built overnight by a crew nobody ever sees.',
      rows: () => { const out = [], M = ['small', 'medium', 'large'];
        out.push({ label: 'Main hangar: ' + M[H.main], right: H.mainMax < 2 ? '● ' + HOME_UP.main[H.mainMax + 1] + ' grow' : 'all sizes', f: hallPos('main'), sub: 'A/D: switch between the sizes you have built (smaller works too) · E: build the next size.',
          side: (d) => { const n = Math.max(0, Math.min(H.mainMax, H.main + d)); if (n === H.main) return; H.main = n; rebuild('The main hangar is ' + M[n] + ' again. The crew moved everything over in the night.'); },
          act: () => { if (H.mainMax >= 2) return; homeBuyItem('main'); setTimeout(() => { homeFixPlane(); uiDraw(); }, 800); } });
        for (const k of ['s', 'm', 'l', 'z']) { const b = !!H.halls[k], hid = !!H.hide[k];
          out.push({ label: HALL_NAME[k], right: !b ? '● ' + HOME_UP[k] : hid ? 'hidden' : 'standing', rc: !b ? '#e8c080' : hid ? '#8a9a8a' : '#b8d8a0', f: hallPos(k), sub: b ? 'A/D: show or hide it (nothing is lost). ' + (k === 'z' ? 'The Leviathan moors inside.' : 'Shows the aircraft you are not flying.') : (k === 'z' ? 'A shed big enough for the airship.' : 'A display hall for the collection.'),
            side: b ? () => { H.hide[k] = !hid; rebuild(hid ? HALL_NAME[k] + ' is back.' : HALL_NAME[k] + ' is gone from the field. The aircraft inside wait in the store.'); } : null,
            act: () => { if (!b) { homeBuyItem(k); setTimeout(uiDraw, 800); } else { H.hide[k] = !hid; rebuild(); } } }); }
        for (const k of ['main', 's', 'm', 'l', 'z']) { if (k !== 'main' && (!H.halls[k] || H.hide[k])) continue; const curS = H.doors[k] || (k === 'z' ? 'iron' : 'steel'), pk = sel[k] || curS, D = DOOR_STYLES.find((q) => q[0] === pk);
          out.push({ label: 'Doors · ' + (k === 'main' ? 'main' : k === 'z' ? 'airship shed' : { s: 'small', m: 'medium', l: 'large' }[k] + ' hall') + ': ' + D[1].replace(' folding doors', '').replace('iron roller shutter', 'iron shutter'), right: pk === curS ? 'fitted' : H.doorOwn[pk] ? 'E: fit' : '● ' + D[2] + '  E: buy', f: (() => { const p = hallPos(k); return [p[0], zD - 4, Math.max(40, p[2] * 0.55)]; })(),
            side: (d) => { const i = DOOR_STYLES.findIndex((q) => q[0] === pk); sel[k] = DOOR_STYLES[(i + d + DOOR_STYLES.length) % DOOR_STYLES.length][0]; Snd.click(); uiDraw(); },
            sub: 'A/D: choose · steel, timber, glass or an iron roller shutter.', act: () => { if (pk === curS) return; if (!H.doorOwn[pk]) { if (!buy(D[2], 'the ' + D[1])) return; H.doorOwn[pk] = 1; } H.doors[k] = pk; delete sel[k]; rebuild('New doors hung. They run smoothly, as if someone greased them twice.'); } }); }
        const li = SITE_UP.len.findIndex((q, i) => [760, 880, 1000][i] === ST.len);
        out.push({ label: 'Runway length: ' + ST.len + ' m', right: li < 2 ? '● ' + SITE_UP.len[li + 1] + ' → ' + [760, 880, 1000][li + 1] + ' m' : 'longest', f: [0, 0, 620], sub: 'A longer strip for heavy aircraft. The snow grows with it.', act: () => { if (li >= 2 || !buy(SITE_UP.len[li + 1], 'the extension')) return; ST.len = [760, 880, 1000][li + 1]; rebuild('The strip is ' + ST.len + ' m now. New marker cones run out into the dark.'); } });
        const SU = ['packed snow', 'asphalt', 'asphalt, heated'];
        out.push({ label: 'Surface: ' + SU[ST.surf] + (ST.surf >= 2 && ST.off.surf ? ' (heating off)' : ''), right: ST.surf < 2 ? '● ' + SITE_UP.surf[ST.surf + 1] + ' → ' + SU[ST.surf + 1] : 'best', f: [0, 0, 420], sub: ST.surf < 1 ? 'Asphalt first; heating can only go under asphalt.' : ST.surf < 2 ? 'Heating coils under the asphalt: no more snow on the strip.' : 'A/D: heating on or off.', side: ST.surf >= 2 ? () => { ST.off.surf = !ST.off.surf; persist(); homeCfgSync(); home.heatT = 0; Snd.click(); uiDraw(); } : null,
          act: () => { if (ST.surf >= 2 || !buy(SITE_UP.surf[ST.surf + 1], 'the new surface')) return; ST.surf++; rebuild(ST.surf === 1 ? 'Asphalt, black and steaming in the cold. It will still need ploughing.' : 'The heating hums under the strip. The snow melts as it lands.'); } });
        const ext = [['rw2', 'Crosswind runway', 'A second strip across the wind, north-east of the field.', [360, -40, 660]], ['tower', 'Control tower', 'While you are away the tower takes the odd call and the landing fees: about 10 coins an hour (up to a day).', [236, zD + 14, 140]], ['beacon', 'Rotating beacon', 'Green and white, sweeping the dark. You can see home from far away.', [ST.tower ? 236 : 212, zD + 8, 80]], ['appr', 'Approach lights', 'Rows of lights and a running strobe at both ends of the strip.', [-ST.len / 2 - 110, 0, 260]], ['fire', 'Fire pit', 'Stones, logs and a fire beside the main hangar.', (() => { const p = hallPos('main'); return [p[0] - 40, zD + 8, 70]; })()]];
        for (const [k, nm, d, f] of ext) { const b = !!ST[k];
          out.push(Object.assign({ label: nm + (b && ST.off[k] ? ' (off)' : ''), right: b ? (ST.off[k] ? 'A/D: on' : 'built') : '● ' + SITE_UP[k], rc: b ? '#b8d8a0' : '#e8c080', f, sub: d + (b ? ' A/D: on or off.' : ''), act: () => { if (b || !buy(SITE_UP[k], nm.toLowerCase())) return; ST[k] = 1; if (k === 'tower') H.towerT = Date.now(); rebuild(nm + ' built.'); } }, b ? onoff(k) : {})); }
        return out; } });
  }
  // nach einem Umbau: steht das Flugzeug jetzt in einer Wand, kommt es auf die Bahn
  function homeFixPlane() { const ap = homeAp(), A = apCtx(ap); if (!A || mode !== 'flying' || !P.onGround) return; const D = planeDims(); if (hangarBad(A, P.pos.x, P.pos.z, D) && !['closed', 'display'].includes(hangarBad(A, P.pos.x, P.pos.z, D))) { placeAtAirport(ap); hcPrev.copy(P.pos); say('The ' + spec().name + ' did not fit the new hangar. The crew has her waiting on the runway.', 'HOME', 4); } }

  /* ----- Pad: Laden, Editor, Belohnungen ----- */
  const PAD_SUB = ['', 'Bought here, delivered overnight. Areas and furniture go into the store; place them with the hangar editor.', 'Arrange the main hangar from above: areas and furniture.', 'What the field remembers. Rewards unlock fittings in the shop.'];
  const PAD_HELP = ['W/S choose · E bring her to bay 1 · A/D park in the hangar / send to the collection · Tab next page · Q close', 'W/S choose · E buy or use · Tab next page · Q close', 'E open the editor · Tab next page · Q close', 'W/S scroll · Tab next page · Q close'];
  const capF = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  function padTick() { const o = ui.o, r = o.rows()[ui.row], pv = r && r.prev;
    if (pv) { if (!home.prev || home.prev.slot !== pv[0] || home.prev.id !== pv[1]) { homeRevert(); if (decorOf(pv[0])[0] !== pv[1]) { home.prev = { slot: pv[0], id: pv[1] }; homeDecor(pv[0], pv[1]); } } }
    else if (home.prev) homeRevert(); }
  // Blick auf ein Stück der Einrichtung: von vorn in den Wohnbereich hinein
  function fitLook(slot) {
    const g = home.g; if (!g) return null; const hg = g.userData.hangar, S = hg.S, ap = home.ap, p = HOME_LOOK[slot], i = -1, f = i >= 0 ? layOf().f[i] : null; let t, dir;
    if (!p || !f) { t = [hg.x, hg.z + S.d * 0.15, Math.min(S.hW * 0.55, 9), Math.min(18, S.w * 0.45)]; dir = [0, -1]; }
    else { t = [hg.x + f[1], hg.z + f[2], p[2] + (f[4] || 0), p[3]]; dir = qxf(0, 0, f[3], 0.35, -1); }
    const dl = Math.hypot(dir[0], dir[1]) || 1, [wx, wz] = apW(ap, t[0], t[1]), [cx, cz] = apW(ap, t[0] + dir[0] / dl * t[3], t[1] + dir[1] / dl * t[3]);
    return [cx, ap.h + t[2] + Math.max(0.8, t[3] * 0.3), cz, wx, ap.h + t[2], wz];
  }
  function livSwap() { const H = homeSave(); if (!H.lounge || H.main !== 2) return; const L = layOf(), A = zonePos('living'), RA = A ? rRot(zLocal('living'), A.x, A.z, A.r) : null;
    H.living = H.living === 'lounge' ? 'corner' : 'lounge'; const B = zonePos('living');
    if (A && B) for (const f of L.f) { if (f[1] < RA[0] || f[1] > RA[1] || f[2] < RA[2] || f[2] > RA[3] || Math.abs((f[4] || 0) - (A.y || 0)) > 0.5) continue; f[1] += B.x - A.x; f[2] += B.z - A.z; if (B.y) f[4] = B.y; else f.length = 4; }
    persist(); fade.style.opacity = 1; Snd.click();
    setTimeout(() => { homeRebuild(); fade.style.opacity = 0; if (ui.open) uiDraw(); say(H.living === 'lounge' ? 'Sofa, stove, bed and kettle are carried up the stairs. The living room looks out over the whole hangar now.' : 'Everything comes back down to the hangar floor. Cosy again.', 'HOME', 4); }, 650); }
  function shopRows() {
    const H = homeSave(), out = [], hdr = (t) => out.push({ hdr: true, label: t }); layOf();
    hdr('AREAS · PLACED WITH THE EDITOR');
    for (const id of ['office', 'gym', 'bar', 'tuning']) { const Z = Hangars.ZONES[id], own = zoneOwned(id);
      out.push({ label: Z.name, right: own ? 'owned' : '● ' + Z.price, rc: own ? '#6af0c0' : '#ffd27a', sub: Z.desc + (own ? ' Move it with the hangar editor.' : ''),
        act: () => { if (own) { say('Move it around with the hangar editor.', 'HANGAR', 2.5); return; }
          if (id === 'tuning') { homeBuyItem('tuning'); return; }
          if (!buy(Z.price, 'the ' + Z.name.toLowerCase())) return; H.zown[id] = 1; homeLayBuild(); persist();
          say(zoneRaw(id) ? 'The ' + Z.name.toLowerCase() + ' went up overnight where there was room. Move it with the hangar editor.' : 'The ' + Z.name.toLowerCase() + ' is in the store: there is no room for it right now. Make some with the hangar editor.', 'HANGAR', 5); } }); }
    out.push({ label: 'Lounge deck', right: H.lounge ? 'built' : '● ' + HOME_UP.lounge, rc: H.lounge ? '#6af0c0' : '#ffd27a', sub: 'A deck along the back wall, six metres up, with sofas and a bar. Needs the large main hangar.', act: () => { if (!H.lounge) homeBuyItem('lounge'); } });
    if (H.lounge && H.main === 2) out.push({ label: 'Living quarters: ' + (H.living === 'lounge' ? 'up on the deck' : 'on the hangar floor'), right: 'move', sub: 'Carry the living quarters up to the lounge deck, or back down to the floor.', side: () => livSwap(), act: () => livSwap() });
    for (const [cat, t] of [['living', 'FURNITURE · HOME'], ['hangar', 'FURNITURE · HANGAR']]) { hdr(t);
      for (const f of Hangars.FURN) { if (f[3] !== cat) continue; const n = H.inv[f[0]] || 0;
        out.push({ label: capF(f[1]), right: (n ? n + ' owned · ' : '') + '● ' + f[2], rc: '#ffd27a', sub: 'E: buy one. It waits in the store until you place it with the hangar editor.',
          act: () => { if (!buy(f[2], 'the ' + f[1])) return; H.inv[f[0]] = (H.inv[f[0]] || 0) + 1; persist(); say(capF(f[1]) + ': it came on the supply sledge and is in the store. Place it with the hangar editor.', 'HANGAR', 4); } }); } }
    hdr('FITTINGS · LIVING QUARTERS AND HALL');
    for (const slot in Hangars.DECOR) { const D = Hangars.DECOR[slot]; if (D.floor) continue; const cur = decorOf(slot)[0];
      for (const o2 of D.opts) { const own = decorOwned(slot, o2), lock = !!o2[3] && !own, rw = lock ? REWARDS.find((r) => r.id === o2[3]) : null;
        out.push({ label: capF(D.label) + ': ' + o2[1], right: o2[0] === cur ? 'in place' : own ? 'E: use' : lock ? 'LOCKED' : '● ' + o2[2], rc: o2[0] === cur ? '#6af0c0' : own ? '#b8d8c8' : lock ? '#e07a6a' : '#ffd27a', dim: lock,
          sub: lock ? 'Reward: ' + rw.name + ' (' + rw.desc + ')' : o2[0] === cur ? 'This is what is there now.' : 'Shown in place while selected. E: ' + (own ? 'use it.' : 'buy it.'),
          prev: [slot, o2[0]], look: () => fitLook(slot),
          act: () => { if (o2[0] === cur) return; if (lock) { Snd.knock(); say('Locked. Reward: ' + rw.name + ' (' + rw.desc + ')', 'SYSTEM', 3); return; }
            if (!own) { if (!buy(o2[2], 'the ' + o2[1])) return; H.own[slot + ':' + o2[0]] = 1; }
            H.decor[slot] = o2[0]; home.prev = null; persist(); homeDecor(slot); Snd.click(); } }); } }
    return out;
  }
  function edPadRows() { const L = layOf(), H = homeSave(), zn = ZONE_IDS.filter((id) => zoneOwned(id)), zp = zn.filter((id) => zoneRaw(id)).length; let inv = 0; for (const k in H.inv) inv += H.inv[k];
    return [{ label: 'Open the hangar editor', right: 'from above', rc: '#6af0c0', sub: 'Move the areas, put furniture down, move it, put it back in the store. Mouse or keys.', act: () => openEditor() },
      { label: 'Areas', right: zp + ' of ' + zn.length + ' placed', rc: '#9ac8b8', sub: 'Living quarters, workshop and whatever you have bought in the shop.' },
      { label: 'Furniture', right: L.f.length + ' placed · ' + Math.max(0, inv - L.f.length) + ' in store', rc: '#9ac8b8', sub: 'Bought in the shop, placed with the editor. Each hangar size keeps its own layout.' }]; }
  function rewardRows() { return REWARDS.map((r) => { const done = !!save.rw[r.id], it = rewardItem(r.id); return { label: r.name, right: done ? 'done' : Math.min(r.n(), r.goal) + ' / ' + r.goal, rc: done ? '#6af0c0' : '#e8c080', sub: r.desc + (it ? ' Reward: ' + it[1][1] + (done ? ', waiting in the fittings shop.' : '.') : '') }; }); }


  /* ----- Vorschau: eigener kleiner Renderer für Bilder im Laden und im Editor ----- */
  const PV = { big: null, th: null, sc: null, cam: null, floor: null, thumbs: {}, q: [], qs: {}, cur: null, key: '', yaw: 0, pitch: 0.42, zoom: 1, drag: null, t: 0, dirty: false };
  function pvInit() {
    if (PV.sc) return;
    PV.sc = new THREE.Scene(); PV.sc.add(new THREE.HemisphereLight(0xfff0dc, 0x4a4038, 1.55));
    const d1 = new THREE.DirectionalLight(0xfff4e8, 1.25); d1.position.set(-4, 7, -5); PV.sc.add(d1); const d2 = new THREE.DirectionalLight(0x9ab8ff, 0.45); d2.position.set(5, 3, 4); PV.sc.add(d2);
    PV.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshLambertMaterial({ color: 0x3a3632 })); PV.floor.rotation.x = -Math.PI / 2; PV.sc.add(PV.floor);
    PV.cam = new THREE.PerspectiveCamera(32, 4 / 3, 0.05, 800);
    PV.th = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); PV.th.outputColorSpace = THREE.LinearSRGBColorSpace; PV.th.setSize(240, 180, false); PV.th.setClearColor(0x10221e);
  }
  const shopS = () => home.g.userData.hangar.S;
  // Modell zu einem Ladeneintrag (null: nichts Sichtbares, z.B. "kein Teppich")
  function pvModel(key) {
    const [k, a, b] = key.split(':'), S = shopS();
    if (k === 'z') return Hangars.zoneItem(a, S, { walls: true });
    if (k === 'f') return Hangars.furnItem(a);
    if (k === 'p') return Hangars.homePiece(a);
    if (k === 'w') return Hangars.wallPiece(a);
    if (k === 'pl') { if (!PLANES[a]) return null; const m = mkPlane(a); paintPlane(m.group, a); m.group.rotation.y = Math.PI; return m; }
    if (k === 'd') { if (a === 'paint') return Hangars.wallSample(); if (b === 'none') return null;
      return Hangars.decorItem(a, b, (a === 'lights' || a === 'flag') ? Object.assign({}, S, { w: 12, d: 10, hW: Math.min(S.hW, 5) }) : S); }
    return null;
  }
  function pvPaint(key) { const [k, a, b] = key.split(':'); if (k === 'd' && a === 'paint') { const c = Hangars.PAINT[b] || 0x9a7a58, m = Hangars.paintMat(); m.color.setHex(c); m.emissive.setHex(c).multiply(new THREE.Color(1, 0.82, 0.58)).multiplyScalar(0.16); return true; } return false; }
  const pvDrop = (g) => { if (!g) return; g.parent && g.parent.remove(g); g.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); };
  function pvFrame(g, yaw, pitch, zoom, asp) {
    const bx = new THREE.Box3().setFromObject(g), c = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3()), r = Math.max(0.4, Math.hypot(sz.x, sz.y, sz.z) / 2);
    PV.floor.position.set(c.x, bx.min.y - 0.005, c.z); PV.floor.scale.setScalar(r * 2.4);
    const f = PV.cam.fov * Math.PI / 360, dist = r / Math.sin(Math.min(f, f * asp)) * 1.02 / zoom;
    PV.cam.aspect = asp; PV.cam.near = Math.max(0.02, dist / 200); PV.cam.far = dist * 6 + 50; PV.cam.updateProjectionMatrix();
    PV.cam.position.set(c.x - Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z - Math.cos(yaw) * Math.cos(pitch) * dist); PV.cam.lookAt(c);
  }
  function pvPlaceholder(key) { const cv = document.createElement('canvas'); cv.width = 240; cv.height = 180; const x = cv.getContext('2d'); x.fillStyle = '#10221e'; x.fillRect(0, 0, 240, 180);
    x.strokeStyle = 'rgba(106,240,192,.35)'; x.setLineDash([6, 6]); x.strokeRect(40, 30, 160, 120); x.setLineDash([]); x.fillStyle = 'rgba(207,232,222,.6)'; x.font = '15px Courier New'; x.textAlign = 'center';
    x.fillText(key === 'b:lounge' ? 'DECK, 6 M UP' : 'NOTHING HERE', 120, 96); return cv.toDataURL(); }
  function pvThumb(key) { if (PV.thumbs[key]) return PV.thumbs[key]; if (!PV.qs[key]) { PV.qs[key] = 1; PV.q.push(key); } return 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; }
  function pvPump(n) {
    if (!PV.q.length || !home.g) return; pvInit();
    while (n-- > 0 && PV.q.length) { const key = PV.q.shift(); let url;
      try { const painted = pvPaint(key), b = pvModel(key);
        if (!b) url = pvPlaceholder(key); else { if (PV.cur) PV.cur.visible = false; PV.sc.add(b.group); pvFrame(b.group, 0.55, 0.5, 1.05, 4 / 3); PV.th.render(PV.sc, PV.cam); url = PV.th.domElement.toDataURL('image/jpeg', 0.86); pvDrop(b.group); if (PV.cur) PV.cur.visible = true; }
        if (painted) homeDecor('paint'); } catch (e) { url = pvPlaceholder(key); }
      PV.thumbs[key] = url; PV.dirty = true;
      const im = ui.el && ui.el.querySelectorAll('img[data-th="' + key + '"]'); if (im) im.forEach((q) => { q.src = url; q.style.opacity = 1; }); }
  }
  // große, drehbare Vorschau
  function pvShow(key) {
    pvInit(); if (!PV.big) { PV.big = new THREE.WebGLRenderer({ antialias: true }); PV.big.outputColorSpace = THREE.LinearSRGBColorSpace; PV.big.setClearColor(0x0c1b18); PV.big.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
      const cv = PV.big.domElement; cv.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;border-radius:10px';
      cv.addEventListener('mousedown', (e) => { PV.drag = [e.clientX, e.clientY, PV.yaw, PV.pitch]; cv.style.cursor = 'grabbing'; });
      addEventListener('mousemove', (e) => { if (!PV.drag) return; PV.yaw = PV.drag[2] - (e.clientX - PV.drag[0]) * 0.01; PV.pitch = Math.max(0.05, Math.min(1.45, PV.drag[3] + (e.clientY - PV.drag[1]) * 0.008)); PV.t = 0; PV.yaw0 = PV.yaw; });
      addEventListener('mouseup', () => { if (PV.drag) { PV.drag = null; PV.big.domElement.style.cursor = 'grab'; } });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); const dy = Math.max(-120, Math.min(120, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY)); PV.zoom = Math.max(0.6, Math.min(3, PV.zoom * Math.exp(-dy * 0.001))); }, { passive: false }); }
    if (PV.key === key) return; PV.key = key; pvDrop(PV.cur); PV.cur = null; PV.yaw0 = 0.5; PV.yaw = 0.5; PV.pitch = 0.42; PV.zoom = 1; PV.t = 0;
    const painted = pvPaint(key); try { const b = pvModel(key); if (b) { PV.cur = b.group; PV.sc.add(b.group); } } catch (e) { PV.cur = null; } PV.paint = painted ? key : ''; if (painted) homeDecor('paint');
  }
  function pvTick(dt, host) {
    if (!PV.big || !host) return; const cv = PV.big.domElement; if (cv.parentNode !== host) { host.innerHTML = ''; host.appendChild(cv); }
    const w = host.clientWidth, h = host.clientHeight; if (w < 10 || h < 10) return; const sz = PV.big.getSize(new THREE.Vector2()); if (Math.abs(sz.x - w) > 1 || Math.abs(sz.y - h) > 1) PV.big.setSize(w, h, false);
    PV.t += dt; if (!PV.drag) PV.yaw = PV.yaw0 + Math.sin(PV.t * 0.45) * 0.55;
    if (!PV.cur) { PV.big.setClearColor(0x0c1b18); PV.big.clear(); return; }
    if (PV.paint) pvPaint(PV.paint); pvFrame(PV.cur, PV.yaw, PV.pitch, PV.zoom, w / h); PV.big.render(PV.sc, PV.cam); if (PV.paint) homeDecor('paint');
  }
  function pvRelease() { pvDrop(PV.cur); PV.cur = null; PV.key = ''; PV.drag = null; }

  /* ----- Der Hangar-Laden: Vollbild, Kategorien, Bild zu jedem Stück ----- */
  const FURN_TXT = { kitchen: 'A kitchen counter with a sink, a kettle and a shelf of tins. Walk up to make coffee.', bed: 'A wooden bed with a red quilt. Lie down for a moment.', desk: 'The desk with the radio and the pinboard: contracts, repairs, the shop.',
    couch: 'A deep, sagging couch in faded blue corduroy. Whoever sits down stays an hour longer than planned.',
    chester: 'Buttoned oxblood leather, cracked at the arms. Smells of pipe smoke and old money.',
    armchair: 'A single wing-backed chair with a dent that fits you exactly.',
    table: 'A solid kitchen table with four chairs, a mug and a bowl of something left over.',
    coffee: 'A low table for a mug, a logbook and your boots when nobody is looking.',
    bookcase: 'Two metres of shelves, crammed with manuals, novels and charts nobody refolds.',
    lamp: 'A tall standard lamp with a parchment shade. Throws a warm circle on the floor.',
    rugr: 'A red wool rug, big enough for a sofa corner. Keeps the cold out of the boards.',
    rugb: 'A round braided rug in five blues, like the sea from very high up.',
    fir: 'A small fir in a clay pot. It does not mind the cold at all.',
    heater: 'An oil drum turned into a stove. Ugly, loud and wonderfully warm.',
    tv: 'A wooden cabinet television with rabbit ears. Mostly snow, now and then a film.',
    arcade: 'An upright arcade cabinet that still takes the old coins. Somebody else holds the high score.',
    trophy: 'A glass-fronted cabinet for cups, medals and the odd bent propeller tip.',
    piano: 'An upright piano, slightly out of tune in exactly the right way.',
    palm: 'A palm under a purple grow lamp. A bit of somewhere else in the middle of the snow.',
    engine: 'A nine-cylinder radial engine on a steel stand, cleaned and polished. A proper centrepiece.',
    jet: 'A turbojet on a transport cradle, cowlings off, every blade visible.',
    prop: 'A three-bladed propeller on a display stand, tips painted yellow.',
    rack: 'A steel shelving rack full of boxed spares, hoses and labelled jars.',
    crates: 'Wooden shipping crates, stencilled and stacked. Nobody remembers what is in the bottom one.',
    bench: 'A long workbench with a vice, plus a red tool chest beside it.',
    chest: 'A rolling red tool chest. Every drawer sticks a little.',
    wing: 'A spare wing section on two trestles, half-stripped, waiting for a project.',
    nose: 'A nose cone and a set of cowlings, lined up like pieces of a puzzle.',
    drums: 'Blue, red and green oil drums. A hangar always has some.',
    pallets: 'Pallets and sacks of grit for the runway.',
    tyres: 'Stacks of old tyres. They smell of rubber and summer.',
    tug: 'A little yellow tow tug for moving aircraft about. Starts on the third try.',
    car: 'An old car under a dusty tarp. One day you will get it running.',
    bike: 'An old motorbike on its stand, chrome gone milky with age.',
    boat: 'A small wooden boat on a trailer, for the summer that may come.'
  };
  const furnTxt = (f) => FURN_TXT[f[0]] || (/^d_/.test(f[0]) ? capF(f[1]) + '. ' + (SLOT_TXT[f[0].split('_')[1]] || '') : capF(f[1]) + '.');
  const FURN_USE = { couch: 'sit down', chester: 'sit down', armchair: 'sit down', heater: 'warm your hands', tv: 'switch it on', arcade: 'play', lamp: 'gives light', fir: 'living plant', palm: 'living plant' };
  const ZONE_TXT = { living: ' Move it, turn it or put it in the store with the hangar editor: the pieces inside stay where you put them.', work: ' A tidy corner for the tools. Comes with the hangar; move it or put it in the store.', tuning: ' Paint, tune and arm the aircraft that stands in the hangar.', office: ' Take contracts, repairs and shop at the computer.', gym: ' Lift, punch the bag, keep warm.', bar: ' Shoot a frame of pool, throw darts, pour yourself something.' };
  const SLOT_TXT = { rug: 'A rug for the floor. Place it with the hangar editor.', sofa: 'The main seat. Walk up and sit down. Place it with the hangar editor.', stove: 'A stove that keeps a corner warm. Place it with the hangar editor.', lights: 'Strung under the roof across the hangar.', wall: 'Pictures that hang on a wall: a hall wall, a wall you built or the wall of an area.', plant: 'Something for a corner. Place it with the hangar editor.', shelf: 'A wall shelf: hangs on a hall wall, a wall you built or the wall of an area.', pet: 'Lives in its basket. Walk up to say hello. Place the basket with the hangar editor.', flag: 'Hangs high over the hangar floor.', clock: 'Hangs on a wall: a hall wall, a wall you built or the wall of an area.', scope: 'Stands by itself; put it near a good view.', paint: 'The colour of every wall you build and of the walls of the areas.', jukebox: 'Music for the living quarters. Walk up to switch it on.' };
  const SHOP_CATS = [['all', 'Everything', 'All there is, in one list.'], ['areas', 'Areas', 'Separate rooms with walls, like a real private hangar. You place them with the hangar editor.'], ['home', 'Home furniture', 'Kitchens, beds, seats, stoves, rugs, pets, pictures and shelves. Buy as many of each as you like; they wait in the store until you place them.'], ['hangar', 'Hangar pieces', 'Engines, crates and old vehicles: the things a hangar collects.'], ['fit', 'Hangar fittings', 'What hangs high over the floor or covers every wall: string lights, a banner, the wall colour. One of each, swapped in place.'], ['build', 'Building', 'Changes to the hangar itself.']];
  const SH = { cat: 'all', sel: '', q: '', flt: 'all', sort: 'cat', msg: '', msgT: 0, built: false, conf: '', mode: 'shop', cats: SHOP_CATS };
  const INV_CATS = [['all', 'Everything', 'All you own, in one list.'], ['areas', 'Areas', 'Floors and rooms: the living quarters, the workshop and the rooms you bought.'], ['home', 'Home furniture', 'Kitchens, beds, seats, stoves, pets, pictures: everything for the rooms, as many of each as you own.'], ['hangar', 'Hangar pieces', 'Engines, crates and old vehicles.'], ['walls', 'Walls', 'Build rooms and corridors. Free, as many as you like.']];
  function invItems() { const H = homeSave(), out = [];
    zxSync(); for (const id of ['living', 'work', 'office', 'gym', 'bar', 'tuning'].concat(H.zx)) { if (!zoneOwned(id)) continue; const Z = Hangars.ZONES[id]; out.push({ key: 'z:' + id, cat: 'areas', kind: 'zone', id, name: zxName(id), desc: Z.desc + (ZONE_TXT[zBase(id)] || ''), size: [Z.w, Z.d] }); }
    for (const f of Hangars.FURN) { if (!(H.inv[f[0]] > 0)) continue; const q = furnLocal(f[0]).r; out.push({ key: 'f:' + f[0], cat: f[3] === 'living' ? 'home' : 'hangar', kind: 'furn', id: f[0], name: capF(f[1]), price: f[2], group: f[5], desc: furnTxt(f), size: [q[1] - q[0], q[3] - q[2]], use: FURN_USE[f[0]] }); }
    for (const t of WALL_K) out.push({ key: 'w:' + t, cat: 'walls', kind: 'wall', id: t, name: WALL_T[t], desc: WALL_TXT[t] + ' Walls sit on a 4 m grid: three along the long side of the living quarters, two along the short side. A room closed on all four sides gets a roof and a lamp.', size: [WG, 0.14] });
    return out; }
  function invState(it) { const L = layOf();
    if (it.kind === 'zone') { const p = zoneRaw(it.id); return { placed: p ? 1 : 0, store: p ? 0 : 1, deck: !!(p && p.deck), badge: p ? (p.deck ? 'ON THE DECK' : 'IN THE HANGAR') : 'IN STORE', bc: p ? '#6af0c0' : '#e8a070', short: p ? 'in the hangar' : 'in the store', line: p ? (p.deck ? 'Up on the lounge deck.' : 'Standing in the hangar.') : 'In the store. Place it to use it.' }; }
    if (it.kind === 'furn') { const n = homeSave().inv[it.id] || 0, pl = L.f.filter((q) => q[0] === it.id).length; return { n, placed: pl, store: n - pl, badge: n - pl ? (n - pl) + ' IN STORE' : 'ALL PLACED', bc: n - pl ? '#e8a070' : '#6af0c0', short: pl + ' placed · ' + (n - pl) + ' in store', line: 'You own ' + n + ': ' + pl + ' in the hangar, ' + (n - pl) + ' in the store.' }; }
    const c = (L.w || []).filter((q) => q[3] === it.id).length; return { placed: c, store: 1, badge: c ? c + ' BUILT' : 'FREE', bc: '#6af0c0', short: c + ' built', line: (c ? c + ' of these stand in the hangar.' : 'None built yet. Walls are free.') + ' Rooms with a roof: ' + (home.rooms || 0) + '.' }; }
  function invBtns(it, st) { const out = [];
    if (it.kind === 'zone') { if (st.deck) out.push(['', 'Up on the lounge deck (bring it down in the shop)', 0, 1]); else { out.push(['place', st.placed ? 'Move it' : 'Place it', 1]); if (st.placed) out.push(['store', 'Back to the store']); } }
    else if (it.kind === 'furn') { if (st.store > 0) out.push(['place', 'Place one', 1]); if (st.placed) out.push(['move', 'Move one that stands in the hangar', st.store > 0 ? 0 : 1]); if (st.placed) out.push(['store', 'Put one back in the store']);
      if (st.store > 0) out.push(['sell', (SH.conf === it.key ? 'Click again to sell' : 'Sell one from the store') + ' · +● ' + Math.floor(it.price / 2)]); out.push(['shopbuy', 'Buy another in the shop']); }
    else out.push(['place', 'Build with it', 1]);
    return out; }
  function invDo(act, it) { const L = layOf(), H = homeSave();
    if (act === 'place') { if (it.kind === 'zone') edFrom('zone', it.id); else if (it.kind === 'furn') edFrom('furn', it.id); else { invBack(); edSetTool(it.id, true); } return; }
    if (act === 'move') { const i = L.f.findIndex((q) => q[0] === it.id); if (i >= 0) edFrom('furn', it.id, i); return; }
    if (act === 'store') { if (it.kind === 'zone') { zoneWallsTake(it.id); L.z[it.id] = null; } else { const i = L.f.findIndex((q) => q[0] === it.id); if (i >= 0) L.f.splice(i, 1); } homeLayBuild(); persist(); homeDisplay(); Snd.click(); shopSay(it.name + ' is in the store now.'); }
    else if (act === 'sell') { const v = Math.floor(it.price / 2); if (SH.conf !== it.key) { SH.conf = it.key; SH.confT = performance.now() + 4000; Snd.click(); shopSay('Click Sell again to sell one for ● ' + v + '. It is gone then.'); return; }
      SH.conf = ''; H.inv[it.id] = Math.max(0, (H.inv[it.id] || 0) - 1); save.coins += v; updateCoins(); Snd.coin(); persist(); shopSay(it.name + ' sold for ● ' + v + '.'); }
    else if (act === 'shopbuy') { openShop('all', it.key); return; }
    SH.items = invItems(); }
  const stOf = (it) => SH.mode === 'inv' ? invState(it) : shopState(it), btOf = (it, st) => SH.mode === 'inv' ? invBtns(it, st) : shopBtns(it, st);
  function invBack() { uiClose(true); openEditor(true); }
  function openInv(cat, key) {
    if (!home.g) return; if (ui.open) uiClose(true); SH.mode = 'inv'; SH.cats = INV_CATS; SH.items = invItems(); SH.cat = cat || (INV_CATS.find((c) => c[0] === SH.icat) ? SH.icat : 'all'); SH.q = ''; SH.msg = ''; SH.built = false; SH.flt = 'all'; SH.conf = '';
    SH.sel = key || (shopList()[0] || {}).key || ''; Snd.click();
    uiOpen({ skin: 'full', full: true, title: 'INVENTORY', open: () => { ui.el.style.display = 'flex'; }, draw2: shopDraw, key: shopKey, tick: shopTick, click: shopClick, close: () => { pvRelease(); SH.built = false; SH.icat = SH.cat; } });
  }
  function shopItems() {
    const out = [];
    for (const id of ['living', 'work', 'office', 'gym', 'bar', 'tuning']) { const Z = Hangars.ZONES[id]; out.push({ key: 'z:' + id, cat: 'areas', kind: 'zone', id, name: Z.name, price: Z.price || 0, desc: Z.desc + ZONE_TXT[id], size: [Z.w, Z.d] }); }
    for (const f of Hangars.FURN) { const q = furnLocal(f[0]).r; out.push({ key: 'f:' + f[0], cat: f[3] === 'living' ? 'home' : 'hangar', kind: 'furn', id: f[0], name: capF(f[1]), price: f[2], rw: f[4], group: f[5], desc: furnTxt(f), size: [q[1] - q[0], q[3] - q[2]], use: FURN_USE[f[0]] }); }
    for (const slot of KEEP_DECOR) { const D = Hangars.DECOR[slot]; for (const o of D.opts) out.push({ key: 'd:' + slot + ':' + o[0], cat: 'fit', kind: 'fit', slot, id: o[0], o, name: capF(o[1]), group: capF(D.label), price: o[2], desc: SLOT_TXT[slot] || '' }); }
    out.push({ key: 'b:lounge', cat: 'build', kind: 'build', id: 'lounge', name: 'Lounge deck', price: HOME_UP.lounge, desc: 'A deck along the back wall, six metres up, reached by stairs, with sofas and a little bar. The living quarters can move up there and look out over the whole hangar. Needs the large main hangar.' });
    return out;
  }
  function shopState(it) {
    const H = homeSave(), L = layOf();
    if (it.kind === 'zone') { const fix = !!ZONE_FIX[it.id], own = zoneOwned(it.id), p = own ? zoneRaw(it.id) : null;
      return { own, fix, badge: own ? (p ? (fix ? 'INCLUDED' : 'PLACED') : 'IN STORE') : '', bc: own ? '#6af0c0' : '', line: own ? (p ? (p.deck ? 'Yours. Up on the lounge deck.' : 'Yours. Standing in the hangar.') : 'Yours. In the store: place it with the hangar editor.') : 'Not bought yet.' }; }
    if (it.kind === 'furn') { const n = H.inv[it.id] || 0, pl = L.f.filter((q) => q[0] === it.id).length, lock = !!it.rw && !save.rw[it.rw], rw = lock ? REWARDS.find((r) => r.id === it.rw) : null;
      return { own: n > 0, n, pl, free: n - pl, lock, rw, badge: lock ? 'LOCKED' : n ? 'OWNED ×' + n : '', bc: lock ? '#e07a6a' : '#6af0c0', line: lock ? 'Locked. Reward for "' + rw.name + '": ' + rw.desc + ' (' + Math.min(rw.n(), rw.goal) + ' / ' + rw.goal + ')' : n ? 'You own ' + n + ': ' + pl + ' in the hangar, ' + (n - pl) + ' in the store. Buy as many more as you like.' : 'You have none yet. You can buy as many as you like.' }; }
    if (it.kind === 'fit') { const own = decorOwned(it.slot, it.o), cur = decorOf(it.slot)[0] === it.id, lock = !!it.o[3] && !own, rw = lock ? REWARDS.find((r) => r.id === it.o[3]) : null;
      const fx = false, pl = false;
      return { own, cur, lock, rw, fx, pl, badge: cur ? (fx && !pl && it.id !== 'none' ? 'IN STORE' : 'IN USE') : lock ? 'LOCKED' : own ? 'OWNED' : '', bc: cur ? '#6af0c0' : lock ? '#e07a6a' : '#9ac8b8', line: cur ? (fx && it.id !== 'none' ? (pl ? 'This is the style in use, standing in the hangar.' : 'This is the style in use. The piece is in the store: place it with the hangar editor.') : 'This is what is in use now.') : lock ? 'Locked. Reward for "' + rw.name + '": ' + rw.desc + ' (' + Math.min(rw.n(), rw.goal) + ' / ' + rw.goal + ')' : own ? 'Yours. Put it in place any time, for free.' : 'Not bought yet. Buying puts it in place straight away.' }; }
    const own = !!H.lounge; return { own, badge: own ? 'BUILT' : '', bc: '#6af0c0', line: own ? 'Built.' : H.main === 2 ? 'Ready to build in your large main hangar.' : 'Needs the large main hangar first (site editor).' };
  }
  const priceTxt = (p) => p ? '● ' + p : 'free';
  function shopBtns(it, st) {
    const H = homeSave(), out = [];
    if (it.kind === 'zone') {
      if (!st.own) out.push(['buy', 'Buy · ' + priceTxt(it.price), 1]);
      else if (ZX_BASE.includes(it.id)) out.push(['buymore', 'Buy another one · ' + priceTxt(it.price || ZX_PRICE[it.id]), 1]);
      if (it.id === 'living' && H.lounge && H.main === 2) out.push(['deck', H.living === 'lounge' ? 'Bring it down to the floor' : 'Carry it up to the deck']);
      if (st.own) out.push(['edit', 'Arrange it in the hangar editor', !st.fix && !zoneRaw(it.id) ? 1 : 0]); }
    else if (it.kind === 'furn') { if (st.lock) { out.push(['', 'Locked: ' + st.rw.name, 0, 1]); return out; } out.push(['buy', 'Buy one · ' + priceTxt(it.price), 1]); out.push(['buyplace', 'Buy and place it now']); if (st.free > 0) out.push(['place', 'Place one from the store']); }
    else if (it.kind === 'fit') { if (st.cur) out.push(['', 'This style is in use', 0, 1]); else if (st.lock) out.push(['', 'Locked', 0, 1]); else if (st.own) out.push(['use', 'Use this style', 1]); else out.push(['buy', 'Buy and use this style · ' + priceTxt(it.price), 1]);
      if (st.fx && st.cur && it.id !== 'none') out.push(['place', st.pl ? 'Move it in the hangar editor' : 'Place it in the hangar', st.pl ? 0 : 1]);
      if (st.fx && st.pl) out.push(['look', 'Walk me there']); }
    else if (!st.own) out.push(['buy', 'Build · ' + priceTxt(it.price), 1, H.main === 2 ? 0 : 1]);
    return out;
  }
  function shopList() {
    const q = SH.q.trim().toLowerCase(); let L = SH.items.filter((it) => (q ? true : SH.cat === 'all' || it.cat === SH.cat));
    if (q) L = L.filter((it) => (it.name + ' ' + (it.group || '') + ' ' + it.desc).toLowerCase().includes(q));
    if (SH.flt !== 'all') L = L.filter((it) => { const st = stOf(it); if (SH.mode === 'inv') return SH.flt === 'store' ? st.store > 0 : st.placed > 0; return SH.flt === 'own' ? st.own || st.cur : SH.flt === 'afford' ? !st.lock && !st.fix && it.price <= save.coins && !(it.kind !== 'furn' && st.own) : true; });
    const so = SH.mode === 'inv' ? 'cat' : SH.sort;
    if (so === 'lo') L.sort((a, b) => a.price - b.price); else if (so === 'hi') L.sort((a, b) => b.price - a.price); else if (so === 'az') L.sort((a, b) => a.name.localeCompare(b.name));
    return L;
  }
  const shopIt = (key) => SH.items.find((q) => q.key === key);
  function shopSay(t) { SH.msg = t; SH.msgT = 5; }
  function shopDo(act, it) {
    const H = homeSave(); if (!it || !act) return; layOf(); if (SH.mode === 'inv') { invDo(act, it); return; }
    if (act === 'buymore' && it.kind === 'zone') { const pr = it.price || ZX_PRICE[it.id] || 0; if (!buy(pr, 'another ' + it.name.toLowerCase())) { shopSay('Not enough coins.'); return; } const nid = zxNew(it.id); homeLayBuild(); persist(); shopSay(zxName(nid) + ' bought. ' + (zoneRaw(nid) ? 'It went up where there was room; move it with the hangar editor.' : 'It is in the store: place it with the hangar editor.')); return; }
    if (act === 'buy') {
      if (it.kind === 'zone') { if (it.id === 'tuning') { homeBuyItem('tuning'); } else { if (!buy(it.price, 'the ' + it.name.toLowerCase())) { shopSay('Not enough coins.'); return; } H.zown[it.id] = 1; homeLayBuild(); persist(); }
        shopSay(zoneRaw(it.id) ? it.name + ' bought. It went up where there was room; move it with the hangar editor.' : it.name + ' bought. It is in the store for now: make room with the hangar editor.'); }
      else if (it.kind === 'furn') { if (shopState(it).lock) { shopSay('Locked.'); return; } if (!buy(it.price, 'the ' + it.name.toLowerCase())) { shopSay('Not enough coins.'); return; } H.inv[it.id] = (H.inv[it.id] || 0) + 1; persist(); shopSay(it.name + ': delivered to the store. Place it with the hangar editor.'); }
      else if (it.kind === 'fit') { if (!buy(it.price, 'the ' + it.name.toLowerCase())) { shopSay('Not enough coins.'); return; } H.own[it.slot + ':' + it.id] = 1; H.decor[it.slot] = it.id; home.prev = null; persist(); homeDecor(it.slot); shopSay(it.name + ' is in use now.'); }
      else if (it.kind === 'build') { homeBuyItem('lounge'); shopSay(H.lounge ? 'The lounge deck is going up.' : 'Not built.'); }
    }
    else if (act === 'use') { H.decor[it.slot] = it.id; home.prev = null; persist(); homeDecor(it.slot); Snd.click(); shopSay(it.name + ' is in use now.'); }
    else if (act === 'deck') { livSwap(); shopSay('The crew is carrying everything ' + (H.living === 'lounge' ? 'up' : 'down') + '.'); }
    else if (act === 'buyplace') { if (shopState(it).lock) return; if (!buy(it.price, 'the ' + it.name.toLowerCase())) { shopSay('Not enough coins.'); return; } H.inv[it.id] = (H.inv[it.id] || 0) + 1; persist(); edFrom('furn', it.id); }
    else if (act === 'place') edFrom('furn', it.id);
    else if (act === 'edit') edFrom('zone', it.id);
    else if (act === 'look') { const L2 = fitLook(it.slot); uiClose(); if (L2) { const ap = home.ap; HL0(L2); } }
  }
  // aus dem Laden direkt in den Editor, das Stück schon in der Hand
  function edFrom(kind, id, idx) { const keep = SH.mode === 'inv'; uiClose(true); openEditor(keep); if (!ed.on) return;
    if (idx !== undefined && idx >= 0) { const f = layOf().f[idx]; ed.hold = { kind: 'furn', id, r: f[3], idx }; Snd.click(); homeLayBuild(); edGhost(); edMarks(); } else edTake(kind, id); uiDraw(); }
  // vor das Stück stellen, mit Blick darauf
  function HL0(L2) { const dx = L2[3] - L2[0], dz = L2[5] - L2[2]; foot.x = L2[0]; foot.z = L2[2]; foot.yaw = Math.atan2(-dx, -dz); foot.pitch = -0.2; }
  function openShop(cat, key) {
    if (!home.g) return; if (ui.open) uiClose(true); SH.mode = 'shop'; SH.cats = SHOP_CATS; SH.items = shopItems(); if (cat) SH.cat = cat; if (!SHOP_CATS.find((c) => c[0] === SH.cat)) SH.cat = 'all'; if (SH.flt !== 'afford' && SH.flt !== 'own') SH.flt = 'all'; SH.q = ''; SH.msg = ''; SH.built = false;
    SH.sel = key || (shopList()[0] || {}).key || ''; Snd.click();
    uiOpen({ skin: 'full', full: true, title: 'HANGAR SHOP', open: () => { ui.el.style.display = 'flex'; }, draw2: shopDraw, key: shopKey, tick: shopTick, click: shopClick, close: () => { pvRelease(); SH.built = false; } });
  }
  function shopSkeleton() {
    const chip = 'cursor:pointer;padding:5px 11px;border-radius:7px;border:1px solid rgba(106,240,192,.3);font-size:12.5px;letter-spacing:.06em';
    ui.el.innerHTML = '<div style="display:flex;align-items:center;gap:18px;padding:14px 22px;border-bottom:1px solid rgba(106,240,192,.18)">'
      + '<div style="white-space:nowrap"><div style="font-size:11px;letter-spacing:.18em;opacity:.55">LANTERN FIELD · ' + (SH.mode === 'inv' ? 'HANGAR EDITOR' : 'HANGAR PAD') + '</div><div style="font:bold 24px Courier New,monospace;letter-spacing:.16em;color:#e8fff6">' + (SH.mode === 'inv' ? 'INVENTORY' : 'HANGAR SHOP') + '</div></div>'
      + '<input id="shQ" placeholder="search: sofa, engine, rug…" style="flex:1;max-width:420px;background:rgba(0,0,0,.35);border:1px solid rgba(106,240,192,.35);border-radius:8px;color:#e8fff6;font:15px Courier New,monospace;padding:8px 12px;outline:none">'
      + '<div id="shF" style="display:flex;gap:6px"></div>'
      + '<select id="shSort" style="' + (SH.mode === 'inv' ? 'display:none;' : '') + 'background:#0c1d19;color:#cfe8de;border:1px solid rgba(106,240,192,.3);border-radius:7px;font:13px Courier New,monospace;padding:5px"><option value="cat">sort: catalogue</option><option value="lo">price: low first</option><option value="hi">price: high first</option><option value="az">name: A–Z</option></select>'
      + (SH.mode === 'inv' ? '<span data-b="shop" style="cursor:pointer;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,210,122,.5);color:#ffd27a;font-size:13px;white-space:nowrap">Buy more in the shop</span>' : '')
      + '<div style="flex:1"></div><div id="shCoins" style="font-size:20px;color:#ffd27a;white-space:nowrap"></div>'
      + '<span data-x title="close (Esc)" style="cursor:pointer;padding:3px 10px;border:1px solid rgba(255,255,255,.3);border-radius:7px;font-size:18px">✕</span></div>'
      + '<div style="flex:1;display:flex;min-height:0">'
      + '<div id="shCats" style="width:230px;flex:none;padding:14px 10px;border-right:1px solid rgba(106,240,192,.14);overflow-y:auto"></div>'
      + '<div id="shGrid" style="flex:1;min-width:0;overflow-y:auto;padding:14px 18px 30px"></div>'
      + '<div style="width:min(560px,38%);flex:none;display:flex;flex-direction:column;border-left:1px solid rgba(106,240,192,.14);padding:14px 18px;overflow-y:auto">'
      + '<div id="shPv" style="width:100%;aspect-ratio:16/10;max-height:44vh;flex:none;border-radius:10px;background:#0c1b18;border:1px solid rgba(106,240,192,.2)"></div>'
      + '<div style="font-size:11.5px;opacity:.45;text-align:center;margin:5px 0 8px">drag to turn · wheel to zoom</div><div id="shInfo"></div></div></div>'
      + '<div style="padding:8px 22px;border-top:1px solid rgba(106,240,192,.14);font-size:12.5px;opacity:.6">' + (SH.mode === 'inv' ? 'Mouse: click a card to see it, PLACE on the card or a double click puts it straight into your hands · Keys: arrows choose · E or Enter place · Tab next category · F search · Esc back to the editor' : 'Mouse: click a card, then a button · Keys: arrows choose · E or Enter buy / use · Tab next category · F search · Esc close') + '</div>';
    const q = ui.el.querySelector('#shQ'); q.addEventListener('input', () => { SH.q = q.value; shopDraw(); });
    const so = ui.el.querySelector('#shSort'); so.value = SH.sort; so.addEventListener('change', () => { SH.sort = so.value; so.blur(); shopDraw(); });
    SH.built = true; SH.chip = chip;
  }
  function shopDraw() {
    if (!SH.built) shopSkeleton(); const $$ = (id) => ui.el.querySelector(id), L = shopList();
    if (!L.find((q) => q.key === SH.sel)) SH.sel = (L[0] || {}).key || SH.sel;
    $$('#shCoins').textContent = '● ' + save.coins;
    $$('#shF').innerHTML = (SH.mode === 'inv' ? [['all', 'all'], ['store', 'in the store'], ['placed', 'in the hangar']] : [['all', 'all'], ['afford', 'can afford'], ['own', 'mine']]).map(([k, t]) => '<span data-f="' + k + '" style="' + SH.chip + (SH.flt === k ? ';background:#6af0c0;color:#071311;font-weight:bold' : '') + '">' + t + '</span>').join('');
    const cnt = (c) => SH.items.filter((it) => c === 'all' || it.cat === c).length;
    $$('#shCats').innerHTML = SH.cats.map(([k, t, d]) => { const on = !SH.q && SH.cat === k; return '<div data-c="' + k + '" style="cursor:pointer;padding:9px 11px;margin-bottom:5px;border-radius:9px;' + (on ? 'background:rgba(106,240,192,.16);border:1px solid rgba(106,240,192,.5)' : 'border:1px solid transparent') + '"><div style="display:flex;justify-content:space-between;font-weight:' + (on ? 'bold' : 'normal') + ';color:' + (on ? '#e8fff6' : '#cfe8de') + '"><span>' + esc(t) + '</span><span style="opacity:.5">' + cnt(k) + '</span></div>' + (on ? '<div style="font-size:12px;opacity:.6;margin-top:4px">' + esc(d) + '</div>' : '') + '</div>'; }).join('')
      + '<div style="margin-top:18px;padding:10px 11px;border-radius:9px;background:rgba(255,210,122,.07);border:1px solid rgba(255,210,122,.25);font-size:12.5px;line-height:1.45"><b style="color:#ffd27a">How it works</b><br>' + (SH.mode === 'inv' ? 'Everything you own. Click a card to see it big and in 3D, then <b>Place it</b>: you are back in the editor with it in your hands. A double click or PLACE on the card does it at once.<br><span data-b="editor" style="display:inline-block;margin-top:8px;cursor:pointer;padding:5px 10px;border-radius:7px;background:#6af0c0;color:#071311;font-weight:bold">Back to the editor</span>' : 'Buy here. Areas and furniture go into your <b>store</b>. Open the <b>hangar editor</b> to put them where you like, move them, put them back or sell them.<br><span data-b="editor" style="display:inline-block;margin-top:8px;cursor:pointer;padding:5px 10px;border-radius:7px;background:#6af0c0;color:#071311;font-weight:bold">Open the hangar editor</span>') + '</div>';
    // Karten, nach Gruppe
    let h = '', grp = null; const byGrp = SH.mode === 'inv' || SH.sort === 'cat';
    if (!L.length) h = '<div style="opacity:.6;padding:30px">Nothing matches. Try another word or filter.</div>';
    for (const it of L) { const g = byGrp ? (SH.q || SH.cat === 'all' ? SH.cats.find((c) => c[0] === it.cat)[1] + (it.group ? ' · ' + it.group : '') : it.group || '') : '';
      if (g !== grp) { if (grp !== null) h += '</div>'; grp = g; h += (g ? '<div style="margin:16px 0 8px;font-size:12px;letter-spacing:.16em;color:#6af0c0;opacity:.85;border-bottom:1px solid rgba(106,240,192,.18);padding-bottom:3px">' + esc(g.toUpperCase()) + '</div>' : '') + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px">'; }
      const st = stOf(it), sel = it.key === SH.sel, pk = it.pv || it.key, th = PV.thumbs[pk], inv = SH.mode === 'inv', pb = inv ? btOf(it, st).find((q) => q[2] && !q[3]) : null;
      h += '<div data-k="' + it.key + '" style="cursor:pointer;border-radius:10px;padding:7px;background:' + (sel ? 'rgba(106,240,192,.14)' : 'rgba(0,0,0,.22)') + ';border:2px solid ' + (sel ? '#6af0c0' : 'rgba(106,240,192,.1)') + (st.lock ? ';opacity:.6' : '') + '">'
        + '<div style="position:relative;aspect-ratio:4/3;border-radius:7px;overflow:hidden;background:#10221e"><img data-th="' + pk + '" src="' + (th || pvThumb(pk)) + '" style="width:100%;height:100%;object-fit:cover;display:block;' + (th ? '' : 'opacity:0') + '">'
        + (st.badge ? '<span style="position:absolute;top:6px;left:6px;font-size:10.5px;letter-spacing:.08em;padding:2px 6px;border-radius:5px;background:rgba(7,19,17,.85);color:' + st.bc + ';border:1px solid ' + st.bc + '">' + st.badge + '</span>' : '') + '</div>'
        + '<div style="margin-top:6px;font-size:13.5px;line-height:1.25;height:2.5em;overflow:hidden;color:' + (sel ? '#ffffff' : '#dcefe7') + '">' + esc(it.name) + '</div>'
        + (inv ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;margin-top:3px"><span style="opacity:.65">' + esc(st.short) + '</span>' + (pb ? '<span data-q="' + it.key + '" style="cursor:pointer;padding:4px 9px;border-radius:7px;background:#6af0c0;color:#071311;font-weight:bold;font-size:12px">' + (it.kind === 'wall' ? 'BUILD' : pb[1].startsWith('Move') ? 'MOVE' : 'PLACE') + '</span>' : '') + '</div>'
          : '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-top:3px"><span style="color:#ffd27a">' + (st.lock ? 'reward' : priceTxt(it.price)) + '</span><span style="opacity:.5">' + (it.size ? it.size[0].toFixed(1) + '×' + it.size[1].toFixed(1) + ' m' : esc(it.group || '')) + '</span></div>') + '</div>'; }
    if (grp !== null) h += '</div>';
    const G = $$('#shGrid'); G.innerHTML = h;
    // Details
    const it = shopIt(SH.sel), I = $$('#shInfo');
    if (!it) { I.innerHTML = ''; pvShow(''); return; } pvShow(it.pv || it.key);
    const st = stOf(it), bt = btOf(it, st), cat = SH.cats.find((c) => c[0] === it.cat)[1], inv = SH.mode === 'inv';
    const tags = [cat + (it.group ? ' · ' + it.group : '')]; if (it.size) tags.push(it.size[0].toFixed(1) + ' × ' + it.size[1].toFixed(1) + ' m floor'); if (it.kind === 'zone') tags.push(it.id === 'living' ? 'floor: build the walls yourself' : 'walls 2.7 m'); if (it.use) tags.push(it.use);
    I.innerHTML = '<div style="font:bold 21px Courier New,monospace;color:#e8fff6;letter-spacing:.04em">' + esc(it.name) + '</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">' + tags.map((t) => '<span style="font-size:11.5px;padding:2px 7px;border-radius:5px;background:rgba(106,240,192,.1);border:1px solid rgba(106,240,192,.25)">' + esc(t) + '</span>').join('') + '</div>'
      + '<div style="display:flex;align-items:baseline;gap:14px;margin:6px 0">' + (inv ? '' : '<span style="font-size:24px;color:#ffd27a">' + (st.lock ? 'reward' : priceTxt(it.price)) + '</span>') + (st.badge ? '<span style="color:' + st.bc + ';font-size:' + (inv ? 16 : 13) + 'px">' + st.badge + '</span>' : '') + '</div>'
      + '<div style="line-height:1.5;opacity:.85;margin:6px 0 10px">' + esc(it.desc) + '</div>'
      + '<div style="font-size:13px;padding:7px 10px;border-radius:7px;background:rgba(0,0,0,.25);margin-bottom:12px">' + esc(st.line) + '</div>'
      + '<div style="display:flex;flex-direction:column;gap:7px">' + bt.map(([a, t, pr, dis]) => '<span ' + (dis ? '' : 'data-b="' + a + '" ') + 'style="cursor:' + (dis ? 'default' : 'pointer') + ';text-align:center;padding:' + (pr ? '12px' : '9px') + ' 12px;border-radius:9px;font-size:' + (pr ? 16 : 14) + 'px;' + (dis ? 'opacity:.45;border:1px solid rgba(255,255,255,.2)' : pr ? 'background:#6af0c0;color:#071311;font-weight:bold' : a === 'sell' ? 'background:rgba(224,90,70,.16);border:1px solid #e07a6a;color:#ffb0a4' : 'border:1px solid rgba(106,240,192,.5);color:#cfe8de') + '">' + esc(t) + '</span>').join('') + '</div>'
      + (SH.msg ? '<div style="margin-top:12px;color:#ffd27a;font-size:13px">' + esc(SH.msg) + '</div>' : '');
    const c = G.querySelector('[data-k="' + SH.sel + '"]'); if (c && SH.scroll) { c.scrollIntoView({ block: 'nearest' }); SH.scroll = false; }
  }
  function shopClick(e) {
    const t = e.target.closest('[data-q],[data-k],[data-c],[data-f],[data-b],[data-x],input,select,canvas'); if (!t) return true;
    if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'CANVAS') return true;
    if (t.dataset.x !== undefined) { if (SH.mode === 'inv') { invBack(); return true; } return false; }
    e.preventDefault(); const prim = (it) => { if (!it) return; const b = btOf(it, stOf(it)).find((q) => q[2] && !q[3]); if (b) shopDo(b[0], it); };
    if (t.dataset.q) { SH.sel = t.dataset.q; prim(shopIt(t.dataset.q)); return true; }
    if (t.dataset.k) { const now = performance.now(); if (SH.sel !== t.dataset.k) { SH.sel = t.dataset.k; SH.msg = ''; SH.conf = ''; Snd.click(); } else if (SH.mode === 'inv' && now - (SH.lastT || 0) < 450) { SH.lastT = 0; prim(shopIt(t.dataset.k)); return true; } SH.lastT = now; return true; }
    if (t.dataset.c) { SH.cat = t.dataset.c; SH.q = ''; ui.el.querySelector('#shQ').value = ''; SH.sel = ''; ui.el.querySelector('#shGrid').scrollTop = 0; Snd.click(); return true; }
    if (t.dataset.f) { SH.flt = t.dataset.f; Snd.click(); return true; }
    if (t.dataset.b === 'editor') { if (SH.mode === 'inv') invBack(); else { uiClose(true); openEditor(); } return true; }
    if (t.dataset.b === 'shop') { openShop('all'); return true; }
    if (t.dataset.b !== undefined) { shopDo(t.dataset.b, shopIt(SH.sel)); return true; }
    return true;
  }
  function shopKey(code) {
    if (code === 'Escape' || code === 'KeyQ' || (SH.mode === 'inv' && code === 'KeyI')) { if (SH.mode === 'inv') { invBack(); return true; } return false; }
    const L = shopList(), i = Math.max(0, L.findIndex((q) => q.key === SH.sel)), G = ui.el.querySelector('#shGrid');
    let cols = 1; if (G) { const cs = [...G.querySelectorAll('[data-k]')]; if (cs.length) { const y0 = cs[0].offsetTop; cols = Math.max(1, cs.filter((c) => c.offsetTop === y0).length); } }
    const mv = (d) => { const n = Math.max(0, Math.min(L.length - 1, i + d)); if (L[n]) { SH.sel = L[n].key; SH.msg = ''; SH.scroll = true; Snd.click(); } };
    if (code === 'ArrowRight' || code === 'KeyD') mv(1); else if (code === 'ArrowLeft' || code === 'KeyA') mv(-1);
    else if (code === 'ArrowDown' || code === 'KeyS') mv(cols); else if (code === 'ArrowUp' || code === 'KeyW') mv(-cols);
    else if (code === 'Tab') { const k = SH.cats.findIndex((c) => c[0] === SH.cat); SH.cat = SH.cats[(k + 1) % SH.cats.length][0]; SH.q = ''; ui.el.querySelector('#shQ').value = ''; SH.sel = ''; Snd.click(); }
    else if (code === 'KeyF' || code === 'Slash') { setTimeout(() => ui.el.querySelector('#shQ').focus(), 0); }
    else if (code === 'KeyE' || code === 'Enter' || code === 'Space') { const it = shopIt(SH.sel); if (it) { const bs = btOf(it, stOf(it)), b = bs.find((q) => q[2] && !q[3]) || bs.find((q) => q[0] && !q[3]); if (b) shopDo(b[0], it); } }
    return true;
  }
  function shopTick(dt) {
    if (!home.g) { uiClose(); return; } pvPump(2); pvTick(dt, ui.el.querySelector('#shPv'));
    if (SH.msgT > 0) { SH.msgT -= dt; if (SH.msgT <= 0) { SH.msg = ''; shopDraw(); } }
    if (SH.conf && performance.now() > SH.confT) { SH.conf = ''; shopDraw(); }
  }
  /* ----- Hangar-Editor: von oben in die Haupthalle, Bereiche und Möbel verschieben ----- */
  const ed = { on: false, hold: null, mx: -1, my: -1, cx: 0, cz: 0, zoom: 1, D: 60, near0: 1, ghost: null, gfoot: null, marks: null, hov: '', hl: null, cur: [0, 0], ok: null, msg: '', msgT: 0 };
  const _edRay = new THREE.Raycaster(), _edV = new THREE.Vector2();
  const ED_WHY = { wallb: 'a wall you built is in the way', nothing: 'there is no wall here to take down', same: 'that wall is already there', wall: 'too close to the walls', fix: 'something built in is in the way', door: 'keep the doorway clear', plane: 'that is aircraft space (the launch bay or a parking bay)', zone: 'another area is in the way', furn: 'furniture is in the way', nowall: 'it hangs on a wall: move it close to a hall wall or an area wall' };
  const ED_MAT = {};
  function edMat(k, c, op) { return ED_MAT[k] || (ED_MAT[k] = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); }
  function openEditor(keep, planes) {
    ed.po = !!planes;
    if (!home.g || !foot.on) return; if (ui.open) uiClose(true); if (plan.open) closePlanner();
    ed.on = true; ed.hold = null; if (!keep) { ed.zoom = 1; ed.cx = 0; ed.cz = 0; ed.tool = null; } ed.near0 = camera.near; ed.mx = -1; ed.msg = ''; ed.hov = ''; ed.ok = null; ed.drag = false;
    home.dispSig = ''; homeDisplay(); edMarks(); edWGhost(); if (home.roofG) home.roofG.visible = false; for (const k of ['radar', 'mini']) $(k).style.visibility = 'hidden';
    uiOpen({ skin: 'pad', ed: true, narrow: true, left: true, title: 'HANGAR EDITOR', per: 1,
      help: 'Mouse: click to pick up and put down · right click turn · wheel zoom · Keys: I inventory · 1 2 3 walls · 4 remove walls · WASD move the view · R turn · X store · Del sell · Q cancel / close',
      sub: () => 'Looking down into the main hangar. Yellow is aircraft space, red is built in.', rows: () => [], key: edKey, tick: edTick, extra: edExtra, btn: edBtn, close: closeEditor });
  }
  function closeEditor() { const had = !!ed.hold; ed.hold = null; edGhost(); ed.on = false; ed.drag = false; edWGhost(); if (home.roofG) home.roofG.visible = true; for (const k of ['radar', 'mini']) $(k).style.visibility = '';
    for (const k of ['marks', 'hl']) if (ed[k]) { ed[k].parent && ed[k].parent.remove(ed[k]); ed[k].traverse((q) => { if (q.geometry) q.geometry.dispose(); }); ed[k] = null; }
    camera.up.set(0, 1, 0); camera.near = ed.near0 || 1; camera.updateProjectionMatrix(); if (had) homeLayBuild(); persist(); }
  // Wandwerkzeug: Wand, Tür, Fenster oder Abreißen
  function edSetTool(t, on) { if (ed.hold) edCancel(); ed.tool = on || ed.tool !== t ? t : null; ed.ok = null; ed.hov = ''; ed.hq = null; edHL(null); edWGhost(); Snd.click(); uiDraw(); }
  function edWGhost() {
    if (ed.wg) { ed.wg.parent && ed.wg.parent.remove(ed.wg); ed.wg.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material && q.material.userData && q.material.userData.gh) q.material.dispose(); }); ed.wg = null; }
    if (!ed.tool || !ed.on || !home.decorG) return; const G = new THREE.Group(), cache = new Map();
    if (ed.tool !== 'erase') { const b = Hangars.wallPiece(ed.tool); b.group.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material)) { let m = cache.get(o.material); if (!m) { m = o.material.clone(); m.transparent = true; m.opacity = 0.6; m.depthWrite = false; m.userData = { gh: 1 }; cache.set(o.material, m); } o.material = m; } }); G.add(b.group); }
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(WG, ed.tool === 'erase' ? 0.7 : 0.45), new THREE.MeshBasicMaterial({ color: 0x3aff8a, transparent: true, opacity: 0.5, depthWrite: false, depthTest: false }));
    fm.material.userData = { gh: 1 }; fm.rotation.x = -Math.PI / 2; fm.position.y = 0.25; fm.renderOrder = 6; G.add(fm); ed.wfoot = fm; G.visible = false; ed.wg = G; home.decorG.add(G); }
  function edWallAt(e, quiet) { const L = layOf(); L.w = L.w || []; const i = L.w.findIndex((q) => wKey(q[0], q[1], q[2]) === e.k), t = ed.tool;
    if (t === 'erase') { if (i < 0) { if (!quiet) { ed.msg = 'There is no wall here.'; ed.msgT = 2; } return; } L.w.splice(i, 1); Snd.click(); }
    else { if (i >= 0 && L.w[i][3] === t) return; const why = wallTest(e.o, e.i, e.j); if (why) { if (!quiet) { Snd.knock(); ed.msg = 'Not there: ' + ED_WHY[why] + '.'; ed.msgT = 3; } return; }
      if (i >= 0) L.w[i][3] = t; else L.w.push([e.o, e.i, e.j, t]); Snd.knock(); }
    const r0 = home.rooms || 0; homeWallBuild(); edMarks(); persist(); ed.wdirty = true; if ((home.rooms || 0) > r0) { ed.msg = 'The room is closed on all four sides: it gets a roof and a lamp.'; ed.msgT = 4; } }
  function edDragEnd() { ed.drag = false; ed.dragK = ''; if (ed.wdirty) { ed.wdirty = false; home.dispSig = ''; homeDisplay(); edMarks(); } uiDraw(); }
  function edRight() { if (ed.po) { if (ed.hold) { ed.hold.r = (ed.hold.r + 1) % 4; Snd.click(); uiDraw(); } return; } edCur(); const e = wallEdgeAt(ed.cur[0], ed.cur[1]); if (!e) return; const t = ed.tool; ed.tool = 'erase'; edWallAt(e); ed.tool = t; edDragEnd(); }
  function edRows() { return []; }
  function edTake(kind, id) {
    if (ed.hold) edCancel(); if (ed.tool) { ed.tool = null; edWGhost(); }
    if (kind === 'plane') { if (!fitsMain(id)) { say('The ' + PLANES[id].name + ' does not fit through the main hangar door.', 'HANGAR', 3); Snd.knock(); return; } const p = pkOf().pk[id]; ed.hold = { kind, id, r: p ? p[2] : 0, idx: -1, from: p ? p.slice() : null }; Snd.click(); home.dispSig = ''; homeDisplay(); edGhost(); edMarks(); return; }
    if (kind === 'zone') { const p = zoneRaw(id); if (p && p.deck) { say('The living quarters are up on the lounge deck. Bring them down in the pad shop.', 'HANGAR', 4); Snd.knock(); return; } ed.hold = { kind, id, r: p ? p.r : 0, idx: -1, from: p ? [p.x, p.z, p.r] : null, zw: p ? zoneWallsTake(id) : null }; }
    else { const n = invN(id), pl = layOf().f.filter((q) => q[0] === id).length;
      if (pl >= n) { say('All of them are already out in the hangar.', 'HANGAR', 2.5); Snd.knock(); return; } ed.hold = { kind, id, r: 0, idx: -1 }; }
    Snd.click(); homeLayBuild(); edGhost(); edMarks(); }
  function edPickAt(x, z) {
    if (ed.po) { for (const q of home.park ? home.park.slots : []) { const r = q.r; if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return { kind: 'plane', id: q.k, r: q.rot, R: r }; } return null; }
    const L = layOf(), e = wallEdgeAt(x, z); if (e && e.d < 0.4) { const t = wallMap()[e.k]; if (t) return { kind: 'wall', id: t, e, R: wallRect(e.o, e.i, e.j), r: 0 }; } for (let i = L.f.length - 1; i >= 0; i--) { const f = L.f[i], r = rRot(furnLocal(f[0]).r, f[1], f[2], f[3]); if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return { kind: 'furn', idx: i, id: f[0], r: f[3], R: r }; }
    for (const q of home.park ? home.park.slots : []) { const r = q.r; if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return { kind: 'plane', id: q.k, r: q.rot, R: r }; }
    for (const id of ZONE_IDS) { const p = zoneRaw(id); if (!p || p.deck) continue; const r = rRot(zLocal(id), p.x, p.z, p.r); if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return { kind: 'zone', id, r: p.r, R: r }; }
    return null; }
  function edCur() {
    const hg = home.g.userData.hangar, ap = home.ap; let cx = ed.cx, cz = ed.cz;
    if (ed.mx >= 0) { const rc = canvas.getBoundingClientRect(); _edV.set((ed.mx - rc.left) / rc.width * 2 - 1, -((ed.my - rc.top) / rc.height) * 2 + 1); camera.updateMatrixWorld(); _edRay.setFromCamera(_edV, camera);
      const o = _edRay.ray.origin, dv = _edRay.ray.direction; if (dv.y < -1e-4) { const t = (ap.h + 0.13 - o.y) / dv.y, [lx, lz] = apL(ap, o.x + dv.x * t, o.z + dv.z * t); cx = lx - hg.x; cz = lz - hg.z; } }
    ed.cur = [cx, cz]; }
  function edClick() { if (!ed.on) return; edCur();
    if (ed.hold) { edPlace(); return; }
    if (ed.tool) { const e = wallEdgeAt(ed.cur[0], ed.cur[1]); if (!e) return; ed.drag = true; ed.dragO = e.o; ed.dragK = e.k; edWallAt(e); return; }
    const q = edPickAt(ed.cur[0], ed.cur[1]); if (!q) return;
    if (q.kind === 'wall') { const L = layOf(); L.w = L.w.filter((w) => wKey(w[0], w[1], w[2]) !== q.e.k); homeWallBuild(); persist(); home.dispSig = ''; homeDisplay(); edMarks(); ed.tool = q.id; edWGhost(); ed.hov = ''; ed.hq = null; edHL(null); Snd.click(); ed.msg = WALL_T[q.id] + ' picked up: click a grid line to build it again.'; ed.msgT = 4; return; }
    if (q.kind === 'zone') { edTake('zone', q.id); return; }
    if (q.kind === 'plane') { edTake('plane', q.id); return; }
    ed.hold = { kind: 'furn', id: q.id, r: q.r, idx: q.idx }; Snd.click(); homeLayBuild(); edGhost(); edMarks(); }
  function edSnap() {
    if (ed.hold.kind === 'plane') { ed.wall = true; return [Math.round(ed.cur[0] * 2) / 2, Math.round(ed.cur[1] * 2) / 2]; }
    if (ed.hold.kind === 'furn' && furnLocal(ed.hold.id).wall) { const w = wallSnap(ed.hold.id, ed.cur[0], ed.cur[1]); ed.wall = !!w; if (w) { ed.hold.r = w[2]; return [w[0], w[1]]; } return [ed.cur[0], ed.cur[1]]; }
    ed.wall = true;
    if (ed.hold.kind === 'zone') return zSnap(ed.hold.id, ed.cur[0], ed.cur[1], ed.hold.r);
    const S = home.g.userData.hangar.S, h = ed.hold, st = h.kind === 'zone' ? 0.5 : 0.25; let x = Math.round(ed.cur[0] / st) * st, z = Math.round(ed.cur[1] / st) * st;
    const R = rRot(h.kind === 'zone' ? zLocal(h.id) : furnLocal(h.id).r, x, z, h.r), m = h.kind === 'zone' ? 0 : 0.35, sn = h.kind === 'zone' ? 1.4 : 0.6;
    if (Math.abs(R[0] - (-S.w / 2 + m)) < sn) x += -S.w / 2 + m - R[0]; else if (Math.abs(R[1] - (S.w / 2 - m)) < sn) x += S.w / 2 - m - R[1];
    if (Math.abs(R[3] - (S.d / 2 - m)) < sn) z += S.d / 2 - m - R[3];
    return [x, z]; }
  function edPlace() { const h = ed.hold, [x, z] = edSnap(), why = !ed.wall ? 'nowall' : placeTest(placeCtx(h.kind, h.id, h.idx), h.kind, h.id, x, z, h.r);
    if (why) { Snd.knock(); ed.msg = 'Not there: ' + ED_WHY[why] + '.'; ed.msgT = 3; return; }
    if (h.kind === 'plane') { const H = homeSave(); H.park = H.park || []; pkOf().pk[h.id] = [x, z, h.r]; if (!H.park.includes(h.id)) H.park.push(h.id); ed.hold = null; edGhost(); persist(); Snd.knock(); home.dispSig = ''; homeDisplay(); edMarks(); ed.msg = 'The ' + PLANES[h.id].name + ' is towed into place.'; ed.msgT = 3; return; }
    const L = layOf(); if (h.kind === 'zone') { L.z[h.id] = [x, z, h.r]; if (h.zw) zoneWallsPut(x, z, h.r, h.zw); else { const n = wallStarter(h.id, { x, z, r: h.r }, true); if (n) home.evict = (home.evict || 0) + n; } } else if (h.idx >= 0) L.f[h.idx] = [h.id, x, z, h.r]; else L.f.push([h.id, x, z, h.r]);
    ed.hold = null; edGhost(); homeLayBuild(); persist(); Snd.knock(); homeDisplay(); edMarks(); ed.msg = ''; }
  function edCancel() { if (!ed.hold) return; const h = ed.hold; ed.hold = null; if (h.kind === 'plane') { home.dispSig = ''; edGhost(); homeDisplay(); edMarks(); return; } if (h.kind === 'zone' && h.zw && h.from) zoneWallsPut(h.from[0], h.from[1], h.from[2], h.zw); edGhost(); homeLayBuild(); homeDisplay(); edMarks(); }
  function edStore() { const h = ed.hold, L = layOf();
    { const t = h && h.kind === 'plane' ? h.id : !h && ed.hq && ed.hq.kind === 'plane' ? ed.hq.id : null; if (t) { const H = homeSave(); H.park = (H.park || []).filter((k) => k !== t); delete pkOf().pk[t]; ed.hold = null; ed.hq = null; ed.hov = ''; edHL(null); edGhost(); persist(); Snd.click(); home.dispSig = ''; homeDisplay(); edMarks(); ed.msg = 'The ' + PLANES[t].name + ' goes to the collection halls.'; ed.msgT = 3; return; } }
    if (!h && ed.tool) { edRight(); return; }
    if (!h) { edCur(); const q = edPickAt(ed.cur[0], ed.cur[1]); if (q && q.kind === 'wall') { L.w = L.w.filter((w) => wKey(w[0], w[1], w[2]) !== q.e.k); homeWallBuild(); persist(); home.dispSig = ''; homeDisplay(); edMarks(); ed.hov = ''; ed.hq = null; edHL(null); Snd.click(); ed.msg = WALL_T[q.id] + ' taken down.'; ed.msgT = 3; return; } if (q && q.kind === 'zone' && edCanStore('zone', q.id)) { zoneWallsTake(q.id); layOf().z[q.id] = null; homeLayBuild(); persist(); Snd.click(); homeDisplay(); edMarks(); ed.hq = null; ed.hov = ''; edHL(null); ed.msg = Hangars.ZONES[q.id].name + ' is in the store.'; ed.msgT = 3; return; }
      if (q && q.kind === 'furn') { L.f.splice(q.idx, 1); homeLayBuild(); persist(); Snd.click(); homeDisplay(); edMarks(); ed.msg = edName('furn', q.id) + ' carried back to the store.'; ed.msgT = 3; } return; }
    if (h.kind === 'zone') L.z[h.id] = null;
    else if (h.idx >= 0) L.f.splice(h.idx, 1);
    ed.msg = edName(h.kind, h.id) + ' is in the store.'; ed.msgT = 3;
    ed.hold = null; edGhost(); homeLayBuild(); persist(); Snd.click(); homeDisplay(); edMarks(); }
  function edGhost() {
    if (ed.ghost) { ed.ghost.parent && ed.ghost.parent.remove(ed.ghost); ed.ghost.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material && q.material.userData && q.material.userData.gh) q.material.dispose(); }); ed.ghost = null; ed.gfoot = null; }
    const h = ed.hold; if (!h || !home.decorG) return; ed.ok = null;
    if (h.kind === 'plane') { const m = mkPlane(h.id), D = dimsFor(h.id), G = new THREE.Group(), cache = new Map(); m.group.position.set(0, m.gearY + 0.12, -D.cz); G.add(m.group);
      m.group.traverse((o) => { if (o.userData.inner) { o.visible = false; return; } if (o.isMesh && o.material && !Array.isArray(o.material)) { let q = cache.get(o.material); if (!q) { q = o.material.clone(); q.transparent = true; q.opacity = 0.55; q.depthWrite = false; q.userData = { gh: 1 }; cache.set(o.material, q); } o.material = q; } });
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(D.span + PKM[0], D.len + PKM[1]), new THREE.MeshBasicMaterial({ color: 0x3aff8a, transparent: true, opacity: 0.34, depthWrite: false, depthTest: false })); fm.material.userData = { gh: 1 }; fm.rotation.x = -Math.PI / 2; fm.position.y = 0.22; fm.renderOrder = 6; G.add(fm);
      ed.gfoot = fm; ed.ghost = G; home.decorG.add(G); return; }
    const b = h.kind === 'zone' ? Hangars.zoneItem(h.id, home.g.userData.hangar.S, {}) : itemB(h.id), G = new THREE.Group(), cache = new Map();
    b.group.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material)) { let m = cache.get(o.material); if (!m) { m = o.material.clone(); m.transparent = true; m.opacity = 0.7; m.depthWrite = false; m.userData = { gh: 1 }; cache.set(o.material, m); } o.material = m; } });
    G.add(b.group); const loc = h.kind === 'zone' ? zLocal(h.id) : furnLocal(h.id).r;
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(loc[1] - loc[0], loc[3] - loc[2]), new THREE.MeshBasicMaterial({ color: 0x3aff8a, transparent: true, opacity: 0.34, depthWrite: false, depthTest: false }));
    fm.material.userData = { gh: 1 }; fm.rotation.x = -Math.PI / 2; fm.position.set((loc[0] + loc[1]) / 2, 0.22, (loc[2] + loc[3]) / 2); fm.renderOrder = 6; G.add(fm);
    ed.gfoot = fm; ed.ghost = G; home.decorG.add(G); }
  // Markierungen am Boden: Flugzeugplatz gelb, Einbauten rot
  function edMarks() {
    if (ed.marks) { ed.marks.parent && ed.marks.parent.remove(ed.marks); ed.marks.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    if (!ed.on || !home.decorG) { ed.marks = null; return; } const G = ed.marks = new THREE.Group();
    const quad = (r, m, y) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.1, r[1] - r[0]), Math.max(0.1, r[3] - r[2])), m); me.rotation.x = -Math.PI / 2; me.position.set((r[0] + r[1]) / 2, y, (r[2] + r[3]) / 2); me.renderOrder = 4; G.add(me); };
    for (const r of planeRects()) quad(r, edMat('y', 0xffc83a, 0.2), 0.16);
    for (const r of homeObst()) quad(r, edMat('r', 0xff5a3a, 0.16), 0.165);
    for (const q of layOf().w || []) { const r = wallRect(q[0], q[1], q[2]), m = edMat('w' + q[3], q[3] === 'door' ? 0xffd27a : q[3] === 'win' ? 0x8ad8ff : 0xf0ead8, 0.75); m.depthTest = false; quad([r[0] - 0.06, r[1] + 0.06, r[2] + 0.02, r[3] - 0.02], m, 3.08); }
    home.decorG.add(G); }
  function edHL(q) {
    if (!ed.hl) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3)); ed.hl = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x8affff, depthTest: false, transparent: true })); ed.hl.renderOrder = 7; home.decorG.add(ed.hl); }
    ed.hl.visible = !!q; if (!q) return; const r = q.R, a = ed.hl.geometry.attributes.position, y = 0.3;
    [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]], [r[0], r[2]]].forEach((p, i) => a.setXYZ(i, p[0], y, p[1])); a.needsUpdate = true; ed.hl.geometry.computeBoundingSphere(); }
  function edTick(dt) {
    if (!home.g) { uiClose(); return; } const S = home.g.userData.hangar.S;
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 70 : 28) * dt / ed.zoom;
    const rx = ed.rx || 1, rz = ed.rz || 0; if (keys.KeyW) ed.cz += sp; if (keys.KeyS) ed.cz -= sp; if (keys.KeyA) { ed.cx -= rx * sp; ed.cz -= rz * sp; } if (keys.KeyD) { ed.cx += rx * sp; ed.cz += rz * sp; }
    ed.cx = Math.max(-S.w / 2, Math.min(S.w / 2, ed.cx)); ed.cz = Math.max(-S.d / 2, Math.min(S.d / 2, ed.cz));
    edCur(); if (ed.msgT > 0) { ed.msgT -= dt; if (ed.msgT <= 0) { ed.msg = ''; uiDraw(); } }
    pvPump(1); if (PV.dirty) { PV.dirty = false; uiDraw(); } if (ed.conf && performance.now() > ed.confT) { ed.conf = ''; uiDraw(); }
    if (ed.tool && !ed.hold) { const e = wallEdgeAt(ed.cur[0], ed.cur[1]), m = wallMap(); let why = '';
      if (!e) why = 'wall'; else if (ed.tool === 'erase') why = m[e.k] ? '' : 'nothing'; else why = m[e.k] === ed.tool ? 'same' : wallTest(e.o, e.i, e.j);
      if (ed.wg) { ed.wg.visible = !!e && ed.mx >= 0; if (e) { const [x, z, r] = wallXf(e.o, e.i, e.j); ed.wg.position.set(x, 0, z); ed.wg.rotation.y = r * Math.PI / 2; ed.wfoot.material.color.setHex(ed.tool === 'erase' ? (why ? 0x9a9a9a : 0xff4a3a) : why && why !== 'same' ? 0xff4a3a : 0x3aff8a); } }
      if (ed.drag && e && e.k !== ed.dragK && e.o === ed.dragO) { ed.dragK = e.k; edWallAt(e, true); }
      if (why !== ed.ok) { ed.ok = why; uiDraw(); } }
    if (ed.hold && ed.ghost) { const [x, z] = edSnap(), why = !ed.wall ? 'nowall' : placeTest(placeCtx(ed.hold.kind, ed.hold.id, ed.hold.idx), ed.hold.kind, ed.hold.id, x, z, ed.hold.r);
      ed.ghost.position.set(x, 0, z); ed.ghost.rotation.y = ed.hold.r * Math.PI / 2; ed.gfoot.material.color.setHex(why ? 0xff4a3a : 0x3aff8a); if (why !== ed.ok) { ed.ok = why; uiDraw(); } }
    const q = ed.hold || ed.tool ? null : edPickAt(ed.cur[0], ed.cur[1]), key = q ? q.kind + ':' + (q.kind === 'furn' ? q.idx : q.kind === 'wall' ? q.e.k : q.id) : ''; if (key !== ed.hov) { ed.hov = key; edHL(q); ed.hq = q; uiDraw(); } }
  const edName = (kind, id) => kind === 'plane' ? 'the ' + PLANES[id].name : kind === 'wall' ? WALL_T[id] : kind === 'zone' ? zxName(id) : capF(FURN_BY[id][1]);
  const edSellVal = (kind, id) => kind === 'plane' ? 0 : Math.floor((kind === 'zone' ? Hangars.ZONES[id].price || ZX_PRICE[zBase(id)] || 0 : FURN_BY[id][2]) / 2);
  const edCanSell = (kind, id) => kind === 'furn' || id === 'office' || id === 'gym' || id === 'bar' || String(id).includes('~');
  const edCanStore = () => true;
  // was gerade gemeint ist: das Stück in der Hand, sonst das unter der Maus
  function edTarget() { if (ed.hold) return { kind: ed.hold.kind, id: ed.hold.id, idx: ed.hold.idx, held: 1 }; if (ed.hq) return { kind: ed.hq.kind, id: ed.hq.id, idx: ed.hq.kind === 'furn' ? ed.hq.idx : -1 }; return null; }
  function edSell() {
    const t = edTarget(); if (!t) { if (ed.tool) { edRight(); return; } ed.msg = 'Click a piece in the hangar first, then sell it.'; ed.msgT = 3; Snd.knock(); return; }
    if (t.kind === 'wall') { edStore(); return; }
    if (t.kind === 'plane') { ed.msg = 'Aircraft are not sold in the hangar. X sends her to the collection.'; ed.msgT = 3; Snd.knock(); return; }
    if (!edCanSell(t.kind, t.id)) { ed.msg = 'The ' + edName(t.kind, t.id).toLowerCase() + ' cannot be sold, only put in the store (X).'; ed.msgT = 3; Snd.knock(); return; }
    const key = t.kind + ':' + t.id + ':' + t.idx, val = edSellVal(t.kind, t.id);
    if (ed.conf !== key || performance.now() > ed.confT) { ed.conf = key; ed.confT = performance.now() + 4000; ed.msg = 'Sell the ' + edName(t.kind, t.id).toLowerCase() + ' for ● ' + val + '? Click Sell again (or Del) to confirm.'; ed.msgT = 4; Snd.click(); return; }
    ed.conf = ''; const H = homeSave(), L = layOf();
    if (t.kind === 'furn') { H.inv[t.id] = Math.max(0, (H.inv[t.id] || 0) - 1); if (t.idx >= 0) L.f.splice(t.idx, 1); }
    else { if (!t.held) zoneWallsTake(t.id); if (String(t.id).includes('~')) H.zx = (H.zx || []).filter((q) => q !== t.id); else H.zown[t.id] = 0; delete L.z[t.id]; }
    save.coins += val; updateCoins(); Snd.coin(); ed.hold = null; ed.hq = null; ed.hov = ''; edHL(null); edGhost(); homeLayBuild(); persist(); homeDisplay(); edMarks();
    ed.msg = edName(t.kind, t.id) + ' sold for ● ' + val + '. It is gone.'; ed.msgT = 4; }
  function edBtn(b) {
    if (b === 'put') { if (ed.hold) edPlace(); }
    else if (b === 'turn') { if (ed.hold) { ed.hold.r = (ed.hold.r + 1) % 4; Snd.click(); } }
    else if (b === 'fulled') { ed.po = false; Snd.click(); }
    else if (b === 'fleet') { closeEditor(); openFleetBig(); return; }
    else if (b === 'store') edStore();
    else if (b === 'sell') edSell();
    else if (b === 'cancel') { edCancel(); Snd.click(); }
    else if (b === 'shop') openShop('all');
    else if (b === 'inv') openInv();
    else if (b.startsWith('tool:')) edSetTool(b.slice(5));
    else if (b.startsWith('pl:')) edTake('plane', b.slice(3));
    else if (b === 'ptidy') { if (ed.hold) edCancel(); pkTidy(); edMarks(); const pl = home.park; ed.msg = 'The crew packs the aircraft tight against the back wall' + (pl && pl.left.length ? '. No room left for the ' + pl.left.map((k) => PLANES[k].name).join(', ') + ': collection.' : '.'); ed.msgT = 4; Snd.knock(); }
  }
  function edExtra() {
    const h = ed.hold, b = 'margin-top:10px;padding:10px 12px;border-radius:9px;font-size:13px;line-height:1.4;';
    const btn = (k, t, c, dis) => '<span ' + (dis ? '' : 'data-b="' + k + '" ') + 'style="display:inline-block;cursor:' + (dis ? 'default' : 'pointer') + ';margin:6px 6px 0 0;padding:6px 10px;border-radius:7px;font-size:12.5px;' + (dis ? 'opacity:.35;border:1px solid rgba(255,255,255,.25)' : c === 1 ? 'background:#6af0c0;color:#071311;font-weight:bold' : c === 2 ? 'background:rgba(224,90,70,.2);border:1px solid #e07a6a;color:#ffb0a4' : 'border:1px solid rgba(106,240,192,.5)') + '">' + t + '</span>';
    const card = (t, inner) => { if (t.kind === 'plane') { const D = dimsFor(t.id); return '<div>' + inner + '<div style="opacity:.55;font-size:12px">' + D.span.toFixed(1) + ' × ' + D.len.toFixed(1) + ' m · R turns her</div></div>'; } const key = t.kind === 'zone' ? 'z:' + t.id : t.kind === 'wall' ? 'w:' + t.id : thumbKey(t.id), sz = t.kind === 'zone' ? [Hangars.ZONES[t.id].w, Hangars.ZONES[t.id].d] : t.kind === 'wall' ? [WG, 0.14] : (() => { const q = furnLocal(t.id).r; return [q[1] - q[0], q[3] - q[2]]; })();
      return '<div style="display:flex;gap:10px;align-items:flex-start"><img src="' + pvThumb(key) + '" style="width:92px;height:69px;flex:none;border-radius:6px;background:#0c1d19;object-fit:cover' + (PV.thumbs[key] ? '' : ';opacity:.15') + '"><div style="min-width:0">' + inner + '<div style="opacity:.55;font-size:12px">' + sz[0].toFixed(1) + ' × ' + sz[1].toFixed(1) + ' m</div></div></div>'; };
    const tile = (k, nm, key, sub) => { const on = ed.tool === k; return '<div data-b="tool:' + k + '" style="cursor:pointer;flex:1;min-width:0;text-align:center;padding:5px 4px;border-radius:9px;' + (on ? 'background:rgba(106,240,192,.22);border:2px solid #6af0c0' : 'background:rgba(0,0,0,.25);border:2px solid rgba(106,240,192,.15)') + '">'
      + (key ? '<img data-th="' + key + '" src="' + pvThumb(key) + '" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;display:block;background:#0c1d19' + (PV.thumbs[key] ? '' : ';opacity:.15') + '">' : '<div style="aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;font-size:28px;color:#ff8a7a;background:#0c1d19;border-radius:6px">✕</div>')
      + '<div style="font-size:12.5px;margin-top:4px;color:' + (on ? '#fff' : '#cfe8de') + ';font-weight:' + (on ? 'bold' : 'normal') + '">' + nm + '</div><div style="font-size:11px;opacity:.5">key ' + sub + '</div></div>'; };
    let t = '<div data-b="inv" style="cursor:pointer;display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:11px;background:#6af0c0;color:#071311"><div style="font:bold 19px Courier New,monospace;letter-spacing:.1em">INVENTORY</div><div style="font-size:12.5px;line-height:1.3;flex:1">Everything you own, big and in 3D. Pick it, place it. <b>Key I</b></div></div>';
    const nw = (layOf().w || []).length, wt = ed.tool;
    t += '<div style="' + b + 'background:rgba(0,0,0,.2);border:1px solid rgba(106,240,192,.25)"><b style="letter-spacing:.12em;color:#6af0c0">BUILD WALLS</b><div style="display:flex;gap:7px;margin-top:8px">' + tile('wall', 'Wall', 'w:wall', '1') + tile('door', 'Door', 'w:door', '2') + tile('win', 'Window', 'w:win', '3') + tile('erase', 'Remove', '', '4') + '</div>'
      + '<div style="margin-top:8px;opacity:.85">' + (wt ? (wt === 'erase' ? 'Click or drag over walls to take them down.' : 'Click a grid line to build. Hold and drag for a whole row. Right click takes one down.') + (ed.ok && ed.ok !== 'same' && ed.ok !== 'nothing' && ed.ok !== 'wall' && wt !== 'erase' ? '<br><span style="color:#ff8a7a">Not here: ' + esc(ED_WHY[ed.ok] || '') + '.</span>' : '') + '<br>' + btn('tool:' + wt, 'Done building · Q') : 'Pick a wall to build rooms and corridors. Each piece is 4 m long: the living quarters take three on the long side and two on the short side.')
      + ' <span style="opacity:.7">Closed on all four sides, a room gets a roof and a lamp. The roof is hidden while you edit.</span></div>'
      + '<div style="margin-top:5px;font-size:12.5px;color:#ffd27a">Walls: ' + nw + ' · rooms with a roof: ' + (home.rooms || 0) + '</div></div>';
    if (ed.po) t = '<div style="' + b + 'background:rgba(106,240,192,.12);border:1px solid rgba(106,240,192,.5)"><b style="font-size:17px;letter-spacing:.12em;color:#e8fff6">AIRCRAFT LAYOUT</b><div style="margin-top:6px;opacity:.85">Seen from above, door at the bottom. Click an aircraft to pick her up, move the mouse, click to set her down. <b>R</b> or right click turns her a quarter. The yellow frame at the door is bay 1, where the one you fly stands.</div><div>' + btn('fulled', 'Furniture and walls too') + btn('fleet', 'Back to the aircraft screen') + '</div></div>';
    { const pl = home.park || { slots: [] }, inH = pl.slots.map((q) => q.k), coll = Object.keys(save.owned).filter((k) => save.owned[k] && PLANES[k] && k !== P.key && !inH.includes(k) && !(h && h.kind === 'plane' && h.id === k));
      t += '<div style="' + b + 'background:rgba(0,0,0,.2);border:1px solid rgba(106,240,192,.25)"><b style="letter-spacing:.12em;color:#6af0c0">AIRCRAFT</b> <span style="opacity:.7">' + (inH.length + 1) + ' in the main hangar · bay 1 is the one you fly</span>'
        + '<div style="margin-top:6px;opacity:.85">Click a parked aircraft to pick her up, move her like furniture, R turns her. X sends her to the collection.</div>'
        + '<div>' + btn('ptidy', 'Tidy up: pack them tight') + '</div>'
        + (coll.length ? '<div style="margin-top:6px;opacity:.75">In the collection, click to bring her in:</div><div>' + coll.map((k) => btn('pl:' + k, (fitsMain(k) ? '' : '✕ ') + PLANES[k].name, 0, !fitsMain(k))).join('') + '</div>' : '') + '</div>'; }
    if (h) { const nm = edName(h.kind, h.id), sv = edCanSell(h.kind, h.id), so = edCanStore(h.kind, h.id);
      t += '<div style="' + b + 'background:rgba(255,210,122,.1);border:1px solid rgba(255,210,122,.45)">' + card(h, '<b style="color:#ffd27a">In your hands: ' + esc(nm) + '</b><br>' + (ed.ok ? '<span style="color:#ff8a7a">Not here: ' + esc(ED_WHY[ed.ok]) + '.</span>' : '<span style="color:#6af0c0">It fits here.</span>') + '<br>')
        + '<div>' + btn('put', 'Put it down · click / E', 1, !!ed.ok) + btn('turn', 'Turn · R / right click') + btn('cancel', 'Cancel · Q') + '</div>'
        + '<div style="margin-top:4px">' + btn('store', 'Back to the store · X', 0, !so) + btn('sell', (ed.conf && ed.conf.startsWith(h.kind + ':' + h.id) ? 'Click again to sell' : 'Sell') + ' · +● ' + edSellVal(h.kind, h.id) + ' · Del', 2, !sv) + '</div></div>'; }
    else if (ed.hq && ed.hq.kind === 'wall') { const q = ed.hq; t += '<div style="' + b + 'background:rgba(138,255,255,.07);border:1px solid rgba(138,255,255,.35)">' + card(q, '<b>' + esc(WALL_T[q.id]) + '</b><br><span style="opacity:.75">Click: pick it up and build it somewhere else. X or Del: take it down.</span><br>') + '</div>'; }
    else if (ed.hq) { const q = ed.hq, nm = edName(q.kind, q.id);
      t += '<div style="' + b + 'background:rgba(138,255,255,.07);border:1px solid rgba(138,255,255,.35)">' + card(q, '<b>' + esc(capF(nm)) + '</b><br><span style="opacity:.75">' + (q.kind === 'plane' ? 'Click to pick her up and move her. X: to the collection.' : 'Click to pick it up. Then you can move, turn, store or sell it. Or right now: X back to the store, Del sell.') + '</span><br>') + '</div>'; }
    else if (!wt) t += '<div style="' + b + 'opacity:.75;border:1px dashed rgba(106,240,192,.3)">Click an area, a wall or a piece of furniture in the hangar to pick it up. New things come out of the <b>inventory</b>.</div>';
    if (ed.msg) t += '<div style="' + b + 'color:#ffd27a;background:rgba(0,0,0,.25)">' + esc(ed.msg) + '</div>';
    const H = homeSave(), Lf = layOf().f.length; let inv = 0; for (const k in H.inv) inv += H.inv[k];
    t += '<div style="' + b + 'background:rgba(224,90,70,.07);border:1px solid rgba(224,122,106,.35)"><b style="color:#ffb0a4;letter-spacing:.08em">GETTING RID OF THINGS</b><br>'
      + 'Point at it or pick it up, then <b>X</b>: back to the store (still yours) · <b>Del</b> twice: sold for half the price, gone. Walls: X or right click.<br><span style="opacity:.6">Areas you got with the hangar and the living quarters pieces only go to the store. Hangar: ' + Lf + ' pieces · store: ' + Math.max(0, inv - Lf) + '.</span>'
      + '<div>' + btn('shop', 'Buy more in the shop') + '</div></div>';
    return t; }

  function edKey(code) {
    if (code === 'Escape' || code === 'KeyQ') { if (ed.hold) { edCancel(); Snd.click(); return true; } if (ed.tool) { edSetTool(ed.tool); return true; } return false; }
    if (ed.po && (code === 'KeyI' || code === 'Tab' || /^Digit[1-4]$/.test(code))) return true;
    if (code === 'KeyI' || code === 'Tab') { openInv(); return true; }
    const dg = { Digit1: 'wall', Digit2: 'door', Digit3: 'win', Digit4: 'erase' }[code]; if (dg) { edSetTool(dg); return true; }
    if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD') return true;
    if (code === 'KeyR') { if (ed.hold) { ed.hold.r = (ed.hold.r + 1) % 4; Snd.click(); } return true; }
    if (code === 'KeyE') { edClick(); if (ed.drag) edDragEnd(); return true; }
    if (code === 'KeyX') { edStore(); return true; }
    if (code === 'Delete' || code === 'Backspace') { edSell(); return true; }
    if (code === 'Equal' || code === 'NumpadAdd' || code === 'BracketRight') { edZoom(1.25); return true; }
    if (code === 'Minus' || code === 'NumpadSubtract' || code === 'Slash') { edZoom(1 / 1.25); return true; }
    return false; }
  function edZoom(f) { const z = Math.max(0.8, Math.min(5, ed.zoom * f)), k = z / ed.zoom; ed.zoom = z; edCur(); ed.cx = ed.cur[0] + (ed.cx - ed.cur[0]) / k; ed.cz = ed.cur[1] + (ed.cz - ed.cur[1]) / k; }
  // Kamera senkrecht über der Halle; die Nahebene schneidet Dach und Laufstege weg, die Halle liegt rechts neben dem Panel
  function edCam() {
    const hg = home.g.userData.hangar, S = hg.S, ap = home.ap, tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
    const D = ed.D = Math.max((S.w + 3) / (2 * th * 0.52), (S.d + 3) / (2 * tv * 0.9)) / ed.zoom, sx = 0.36 * D * th, c = Math.cos(ap.ang), s = Math.sin(ap.ang);
    const [ux, uz] = apW(ap, 1, 0), [ox, oz] = apW(ap, 0, 0), [bx, bz] = apW(ap, 0, 1); camera.up.set(bx - ox, 0, bz - oz).normalize();
    camera.position.set(ox, ap.h + D, oz); camera.lookAt(ox, ap.h, oz); camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements; ed.rx = e[0] * c - e[2] * s; ed.rz = e[0] * s + e[2] * c;   // Bildschirm-rechts in Hallenkoordinaten
    const [wx, wz] = apW(ap, hg.x + ed.cx - ed.rx * sx, hg.z + ed.cz - ed.rz * sx); camera.position.set(wx, ap.h + D, wz); camera.lookAt(wx, ap.h, wz); void ux; void uz;
    const clip = Math.min((S.gh || 5) - 0.5, S.lounge && S.w >= 90 ? 7.2 : 3.3), nn = Math.max(0.5, D - clip); if (Math.abs(camera.near - nn) > 0.02) { camera.near = nn; camera.updateProjectionMatrix(); } }
  /* ----- Hangar-Planer: ein Klemmbrett in der Hand, die Halle bleibt rechts im Blick ----- */
  const plan = { open: false, tab: 0, row: 0, el: null, cv: null, ctx: null, dirty: true, cam: null, cv3: new THREE.Vector3(), tg: new THREE.Vector3() };
  const PLAN_TABS = ['DECOR', 'HANGAR', 'REWARDS'], PLAN_HALL = ['lounge', 'living', 'tuning'];
  function planRows() {
    if (plan.tab === 0) { const S = home.g && home.g.userData.hangar.S, n = S ? Hangars.floorSlots(S).length : 0; return Object.keys(Hangars.DECOR).filter((k) => !Hangars.DECOR[k].floor || +k.slice(1) < n); }
    return plan.tab === 1 ? PLAN_HALL : REWARDS.map((r) => r.id); }
  function planBuild() {
    const wr = document.createElement('div'); wr.style.cssText = 'position:fixed;left:3vw;top:7vh;height:84vh;aspect-ratio:3/4;z-index:30;display:none;pointer-events:none;transform:perspective(1400px) rotateY(14deg) rotateZ(-1.2deg);transform-origin:left center;background:#6a4a2e;border-radius:12px;padding:1.6vh;box-shadow:0 2vh 5vh rgba(0,0,0,.6),inset 0 0 0 2px rgba(255,255,255,.08);transition:opacity .25s';
    const clip = document.createElement('div'); clip.style.cssText = 'position:absolute;left:35%;top:-1.4vh;width:30%;height:3.6vh;background:linear-gradient(#c8c8c0,#8a8a82);border-radius:6px 6px 3px 3px;box-shadow:0 .4vh .8vh rgba(0,0,0,.5)';
    const cv = document.createElement('canvas'); cv.width = 1152; cv.height = 1536; cv.style.cssText = 'width:100%;height:100%;display:block;border-radius:3px';
    wr.appendChild(cv); wr.appendChild(clip); document.body.appendChild(wr); plan.el = wr; plan.cv = cv; plan.ctx = cv.getContext('2d');
  }
  function openPlanner(tab) {
    if (!plan.cv) planBuild(); plan.open = true; plan.tab = tab; plan.row = 0; plan.dirty = true; plan.el.style.display = 'block'; Snd.click(); foot.near = null;
  }
  function closePlanner() { homeRevert(); plan.open = false; plan.cam = null; if (plan.el) plan.el.style.display = 'none'; Snd.click(); }
  function planKey(code) {
    const rows = planRows(), n = rows.length;
    if (code === 'KeyE' || code === 'Escape' || code === 'KeyO') { closePlanner(); return; }
    if (code === 'KeyQ' || code === 'Tab') { homeRevert(); plan.tab = (plan.tab + 1) % 3; plan.row = 0; plan.dirty = true; Snd.click(); return; }
    const dg = /^Digit([1-3])$/.exec(code); if (dg) { homeRevert(); plan.tab = +dg[1] - 1; plan.row = 0; plan.dirty = true; Snd.click(); return; }
    if (code === 'KeyW' || code === 'ArrowUp' || code === 'KeyS' || code === 'ArrowDown') { homeRevert(); plan.row = (plan.row + (code === 'KeyW' || code === 'ArrowUp' ? n - 1 : 1)) % n; plan.dirty = true; Snd.click(); return; }
    if (plan.tab === 1 && (code === 'KeyA' || code === 'ArrowLeft' || code === 'KeyD' || code === 'ArrowRight') && rows[plan.row] === 'living') { const H = homeSave(); if (!H.lounge || H.main !== 2) { say('The living area can move up to the lounge once there is one.', 'HOME', 3); Snd.knock(); return; }
      H.living = H.living === 'lounge' ? 'corner' : 'lounge'; persist(); fade.style.opacity = 1; setTimeout(() => { homeRebuild(); plan.dirty = true; fade.style.opacity = 0; say(H.living === 'lounge' ? 'Sofa, stove, bed and kettle are carried up the stairs. The living room looks out over the whole hangar now.' : 'Everything comes back down to the corner by the wall. Cosy again.', 'HOME', 4); }, 650); Snd.click(); return; }
    const slot = rows[plan.row];
    if (plan.tab === 0 && (code === 'KeyA' || code === 'ArrowLeft' || code === 'KeyD' || code === 'ArrowRight')) {
      const D = Hangars.DECOR[slot], cur = home.prev && home.prev.slot === slot ? home.prev.id : decorOf(slot)[0], i = D.opts.findIndex((q) => q[0] === cur);
      const nx = D.opts[(i + (code === 'KeyA' || code === 'ArrowLeft' ? D.opts.length - 1 : 1)) % D.opts.length];
      if (decorOwned(slot, nx)) { homeSave().decor[slot] = nx[0]; home.prev = null; persist(); homeDecor(slot); }
      else { home.prev = { slot, id: nx[0] }; homeDecor(slot, nx[0]); }
      Snd.click(); plan.dirty = true; return;
    }
    if (code === 'KeyR' || code === 'Space') {
      if (plan.tab === 0) { const pv = home.prev; if (!pv) return; const o = Hangars.DECOR[pv.slot].opts.find((q) => q[0] === pv.id); if (!o) return;
        if (o[3]) { const r = REWARDS.find((q) => q.id === o[3]); say('Locked. Reward: ' + r.name + ' (' + r.desc + ')', 'SYSTEM', 3); Snd.knock(); return; }
        if (save.coins < o[2]) { say('Not enough coins for the ' + o[1] + '.', 'SYSTEM', 2.5); Snd.knock(); return; }
        save.coins -= o[2]; const H = homeSave(); H.own[pv.slot + ':' + o[0]] = 1; H.decor[pv.slot] = o[0]; home.prev = null; persist(); updateCoins(); Snd.coin(); plan.dirty = true;
        say(['It arrives on the next mail flight, wrapped in newspaper.', 'You carry it in yourself. It looks like it was always here.', 'A good choice. The hangar feels a little more like yours.'][Math.floor(Math.random() * 3)], 'HOME', 3.5); }
      else if (plan.tab === 1) { if (slot === 'living') planKey('KeyD'); else homeBuyItem(slot); }
    }
  }
  // Blickziel für die gewählte Zeile (Pistenkoordinaten und Höhe)
  function planLook() {
    const g = home.g; if (!g) return null; const hg = g.userData.hangar, S = hg.S, slot = planRows()[plan.row];
    if (plan.tab === 0) { if (Hangars.DECOR[slot].floor) { const fs = Hangars.floorSlots(S).find((q) => q.key === slot); return fs ? [hg.x + fs.x, hg.z + fs.z, 1.0, 5.5] : null; }
      const p = HOME_LOOK[slot], LA = S.LA || { x: -S.w / 2, z: S.d / 2, y: 0 }, cen = HOME_POS[slot] && HOME_POS[slot][3];
      if (slot === 'lights' || slot === 'flag') return [hg.x + (slot === 'flag' ? 0 : LA.x + S.w / 2 * 0 + 8.5), hg.z + (slot === 'flag' ? 3 : LA.z - 8), (slot === 'flag' ? S.hW - 1.5 : S.hW - 2.5), Math.min(16, S.w * 0.35)];
      return [hg.x + LA.x + p[0], hg.z + LA.z + p[1], p[2] + LA.y, p[3]]; }
    if (plan.tab === 1) { const LA = S.LA || { x: -S.w / 2, z: S.d / 2, y: 0 };
      if (slot === 'tuning') return [hg.x - S.w / 2 + 1.0, hg.z - S.d / 2 + 14.1, 1.6, 5];
      return S.w >= 90 ? [hg.x + S.w / 2 - 15, hg.z + S.d / 2 - 6, 6.5, 16] : [hg.x, hg.z, S.hW * 0.5, S.w * 0.4]; }
    return null;
  }
  // die Kamera fliegt zum bearbeiteten Stück: von der Hallenmitte her, ein Stück darüber; das Klemmbrett bleibt links
  function planTick(dt) {
    const L = planLook(), ap = home.ap, k = Math.min(1, dt * 2.6);
    if (!plan.cam) { plan.cam = new THREE.Vector3(foot.x, foot.y + 1.66, foot.z); plan.tg.set(foot.x - Math.sin(foot.yaw) * 4, foot.y + 1.66 + Math.sin(foot.pitch) * 4, foot.z - Math.cos(foot.yaw) * 4); }
    if (L) { const hg = home.g.userData.hangar, [wx, wz] = apW(ap, L[0], L[1]), [cx, cz] = apW(ap, hg.x, hg.z - hg.S.d * 0.1);
      let dx = cx - wx, dz = cz - wz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const dist = L[3] || 4, ty = ap.h + L[2];
      // leicht nach rechts versetzt, damit das Stück rechts vom Klemmbrett liegt
      const rx = -dz, rz = dx, px = wx + dx * dist - rx * dist * 0.35, pz = wz + dz * dist - rz * dist * 0.35, py = ty + Math.max(0.8, dist * 0.32);
      plan.cv3.set(px, py, pz); plan.cam.lerp(plan.cv3, k); plan.tg.lerp(plan.cv3.set(wx - rx * dist * 0.18, ty, wz - rz * dist * 0.18), k); }
    if (plan.dirty) planDraw();
  }
  function planPlace() {}
  function planDraw() {
    plan.dirty = false; const c = plan.ctx, W = 768, H = 1024, rows = planRows(); c.setTransform(1.5, 0, 0, 1.5, 0, 0);
    c.fillStyle = '#efe6d2'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(120,100,70,.08)'; for (let y = 120; y < H; y += 34) c.fillRect(30, y, W - 60, 2);
    c.fillStyle = 'rgba(160,40,30,.35)'; c.fillRect(70, 0, 3, H);
    c.font = 'bold 34px Courier New, monospace'; c.fillStyle = '#2a241c'; c.textBaseline = 'middle';
    c.fillText('LANTERN FIELD', 92, 46); c.font = '22px Courier New, monospace'; c.fillStyle = '#6a5a44'; c.fillText('● ' + save.coins + ' coins', W - 230, 46);
    PLAN_TABS.forEach((t, i) => { const x = 92 + i * 210; c.fillStyle = i === plan.tab ? '#2a241c' : 'rgba(42,36,28,.12)'; c.fillRect(x, 78, 196, 40); c.fillStyle = i === plan.tab ? '#efe6d2' : '#2a241c'; c.font = 'bold 20px Courier New, monospace'; c.fillText((i + 1) + ' ' + t, x + 12, 99); });
    let y = 150; const line = (txt, x, col, f) => { c.font = f || '22px Courier New, monospace'; c.fillStyle = col || '#2a241c'; c.fillText(txt, x, y); };
    const chip = (txt, x, col) => { c.font = 'bold 18px Courier New, monospace'; const w = c.measureText(txt).width + 14; c.fillStyle = col; c.fillRect(x, y - 14, w, 28); c.fillStyle = '#efe6d2'; c.fillText(txt, x + 7, y + 1); return w; };
    const sel = (i, h) => { if (i === plan.row) { c.fillStyle = 'rgba(217,176,42,.32)'; c.fillRect(80, y - 24, W - 110, h); c.fillStyle = '#a02a20'; c.fillText('▶', 84, y); } };
    if (plan.tab === 0) {
      for (let i = 0; i < rows.length; i++) { const slot = rows[i], D = Hangars.DECOR[slot], cur = home.prev && home.prev.slot === slot ? home.prev.id : decorOf(slot)[0];
        sel(i, 74); line(D.label.toUpperCase(), 112, '#6a5a44', 'bold 18px Courier New, monospace');
        let x = 300; D.opts.forEach((o) => { const on = o[0] === cur; c.fillStyle = on ? '#2a241c' : decorOwned(slot, o) ? 'rgba(42,36,28,.35)' : o[3] ? 'rgba(160,40,30,.45)' : 'rgba(42,36,28,.15)'; c.beginPath(); c.arc(x, y, on ? 8 : 6, 0, 7); c.fill(); x += 22; });
        y += 30; const o = D.opts.find((q) => q[0] === cur), own = decorOwned(slot, o);
        line(o[1], 112, '#2a241c', (i === plan.row ? 'bold ' : '') + '22px Courier New, monospace');
        if (!own) { c.font = 'bold 18px Courier New, monospace'; const t = o[3] ? 'LOCKED · ' + REWARDS.find((r) => r.id === o[3]).name : '● ' + o[2] + (save.coins >= o[2] ? '  R: BUY' : '  (not enough)'); const w = c.measureText(t).width + 14; chip(t, W - 50 - w, o[3] ? '#8a2a20' : '#3a5a3a'); }
        y += 44; }
      y = H - 48; line('W/S choose · A/D try · R buy · Q page · E close', 92, '#6a5a44', '19px Courier New, monospace');
    } else if (plan.tab === 1) {
      const Hs = homeSave(), big = Hs.main === 2;
      for (let i = 0; i < rows.length; i++) { const k = rows[i]; sel(i, 98); let title, state, price = 0, ok = false;
        if (k === 'lounge') { title = 'RAISED LOUNGE'; ok = !!Hs.lounge; price = ok ? 0 : HOME_UP.lounge; state = ok ? 'built over the back wall · sofas, bar, plants' : big ? 'a deck six metres up, with a glass rail' : 'needs the large main hangar (outside site plan)'; }
        else if (k === 'living') { title = 'LIVING AREA: ' + (Hs.living === 'lounge' && Hs.lounge && big ? 'UP IN THE LOUNGE' : 'BY THE BACK WALL'); state = Hs.lounge && big ? 'A/D move it · sofa, stove, bed, kettle, pets' : 'can move up once there is a lounge'; ok = true; }
        else { title = 'AIRCRAFT TUNING SHOP'; ok = !!Hs.tuning; price = ok ? 0 : HOME_UP.tuning; state = ok ? 'by the front left wall · paint, loadout, tune' : 'paint schemes, loadout, tune-ups'; }
        line(title, 112, '#2a241c', (i === plan.row ? 'bold ' : '') + '22px Courier New, monospace'); y += 30; line(state, 112, '#6a5a44', '17px Courier New, monospace');
        y -= 30; if (price) { const can = save.coins >= price && (k !== 'lounge' || big), t = '● ' + price + (can ? '  R: BUILD' : ''); c.font = 'bold 18px Courier New, monospace'; const w = c.measureText(t).width + 14; chip(t, W - 50 - w, can ? '#3a5a3a' : '#7a6a52'); }
        else if (k !== 'living') { c.font = 'bold 18px Courier New, monospace'; c.fillStyle = '#3a5a3a'; c.fillText('✓', W - 70, y); }
        y += 98; }
      line('Hangars, doors and the runway: the site plan outside.', 92, '#2a241c', 'bold 17px Courier New, monospace'); y += 30;
      line('Vehicles: the key box by the big door.', 92, '#2a241c', 'bold 17px Courier New, monospace');
      y = H - 48; line('W/S choose · R build · A/D move · Q page · E close', 92, '#6a5a44', '19px Courier New, monospace');
    } else {
      const got = REWARDS.filter((r) => save.rw[r.id]).length; line(got + ' of ' + REWARDS.length + ' earned', 112, '#6a5a44', 'bold 18px Courier New, monospace'); y += 36;
      for (let i = 0; i < REWARDS.length; i++) { const r = REWARDS[i], ok = !!save.rw[r.id], it = rewardItem(r.id), n = Math.min(r.goal, r.n()); sel(i, 74);
        line((ok ? '✓ ' : '  ') + r.name, 104, ok ? '#3a5a3a' : '#2a241c', 'bold 21px Courier New, monospace');
        c.fillStyle = 'rgba(42,36,28,.15)'; c.fillRect(W - 240, y - 6, 180, 12); c.fillStyle = ok ? '#3a5a3a' : '#b08d4a'; c.fillRect(W - 240, y - 6, 180 * n / r.goal, 12);
        c.font = 'bold 15px Courier New, monospace'; c.fillStyle = '#6a5a44'; c.fillText(n + '/' + r.goal, W - 240 - c.measureText(n + '/' + r.goal).width - 10, y + 1);
        y += 28; line(r.desc + (it ? ' → ' + it[1][1] : ''), 104, '#6a5a44', '16px Courier New, monospace'); y += 46; }
      y = H - 48; line('Rewards unlock pieces in the decor page · Q page · E close', 92, '#6a5a44', '18px Courier New, monospace');
    }
  }
  /* ----- Bodenfahrzeuge ----- */
  const VEH = {
    cat: { name: 'Snowcat', price: 0, v: 13, acc: 4, turn: 0.9, blade: 7.8, bf: 3.3, eye: [-0.25, 2.35, 0.5], L: [-2.3, 3.2], W: 1.6, tp: 11, desc: 'Slow and sure. Its blade clears half the strip in one pass.' },
    sled: { name: 'Snowmobile', price: 180, v: 27, acc: 9, turn: 1.6, blade: 0, eye: [0, 1.55, 0.35], L: [-1.0, 1.8], W: 0.62, tp: 6, desc: 'Light and quick. Floats over deep snow. No blade.' },
    car: { name: 'Old 4x4', price: 260, v: 33, acc: 7, turn: 1.15, blade: 0, eye: [-0.35, 1.44, 0.5], L: [-2.1, 2.1], W: 0.95, tp: 8, desc: 'Fast on a clear strip, wallows in deep snow. A heater that works.' },
    truck: { name: 'Plough truck', price: 450, v: 21, acc: 4.5, turn: 0.72, blade: 9.5, bf: 4.4, eye: [-0.5, 2.12, -1.42], L: [-3.1, 4.4], W: 1.3, tp: 13, desc: 'Six wheels and a wide blade. Clears the strip quicker than the cat.' }
  };
  const VUP = [['eng', 'Engine', [90, 170, 280]], ['grip', 'Tracks and tyres', [60, 120, 200]], ['light', 'Lights', [40, 90]], ['blade', 'Blade wings', [80, 160]]];
  const vehLight = new THREE.SpotLight(0xfff0d0, 0, 70, 0.55, 0.6, 1); scene.add(vehLight); scene.add(vehLight.target);
  function vStat() { const H = homeSave(), k = H.veh.cur || 'cat', V = VEH[k], u = H.veh.up[k] || {}, e = u.eng || 0, g = u.grip || 0, l = u.light || 0, b = u.blade || 0;
    return { k, V, v: V.v * (1 + 0.16 * e), acc: V.acc * (1 + 0.2 * e), turn: V.turn * (1 + 0.15 * g), brake: 8 * (1 + 0.2 * g), blade: V.blade ? V.blade + 1.4 * b : 0, light: l, grip: g }; }
  function homeVehSwap() { const H = homeSave(); if (!home.inner) return; if (home.cat) { home.inner.remove(home.cat); home.cat.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
    home.cat = Hangars.vehicle(H.veh.cur || 'cat'); home.inner.add(home.cat); home.c = home.catHome(); H.cat = null; homeCatPose(0); }
  // Schneeraupe: Lage, Schild, Rundumleuchte
  function homeCatPose(dt) {
    const c = home.c, cat = home.cat, ap = home.ap; if (!cat || !c) return;
    const [wx, wz] = apW(ap, c.x, c.z), y = Math.max(0, World.meshHeight(wx, wz) - ap.h) + 0.2;
    cat.position.set(c.x, y, c.z); cat.rotation.y = c.yaw;
    const bl = cat.userData.blade; if (bl) { bl.position.y += ((c.v > 0.3 ? 0.02 : 0.45) - bl.position.y) * Math.min(1, dt * 4); const ws = 1 + 0.18 * ((homeSave().veh.up[homeSave().veh.cur] || {}).blade || 0); bl.scale.x = ws; }
    const on = foot.drive && (T % 0.9) < 0.45; for (const q of cat.userData.beacon || []) q.visible = on;
    { const ins = foot.drive && !foot.tp; if (cat.userData.cab) cat.userData.cab.visible = !ins; if (cat.userData.inner) cat.userData.inner.visible = ins; }   // Ich-Sicht: Kabine von innen
    c.y = y;
  }
  function catBlocked(x, z, yaw) {
    const ap = home.ap, A = foot.A; let zmax = 0; for (const h of A.halls) zmax = Math.max(zmax, h.z + h.S.d / 2);
    if (Math.abs(x) > ap.len / 2 + 90 || z < -ap.wid / 2 - 70 || z > zmax + 50) return true;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), V = vStat(), [lb, lf] = V.V.L, w = V.V.W, wb = V.blade ? w + 0.2 + 0.9 * (V.blade - V.V.blade) / 1.4 : w;
    for (const [f, r] of [[lb, -w], [lb, w], [0, -w], [0, w], [lf * 0.7, -w], [lf * 0.7, w], [lf, -wb], [lf, wb], [lf, 0]]) {
      const px = x + fx * f + rx * r, pz = z + fz * f + rz * r;
      for (const q of A.sol) if (px > q[0] && px < q[1] && pz > q[2] && pz < q[3]) return true;
      if (doorBlock(A, px, pz)) return true;
    }
    const [plx, plz] = apL(ap, P.pos.x, P.pos.z), D = planeDims(); if (Math.hypot(plx - x, plz - z) < Math.max(D.span, D.len) * 0.42 + 2) return true;
    return false;
  }
  function enterCat() { const V = vStat(); foot.drive = true; home.c.v = 0; home.lb = null; foot.yaw = home.c.yaw + home.ap.ang; foot.pitch = -0.12; Snd.diesel(true, 0.1);
    say((V.k === 'cat' ? 'The diesel coughs, catches, settles into a steady knock. One run down each half of the strip clears it.' : V.k === 'truck' ? 'The big diesel shakes the whole cab. The wide blade clears the strip in two runs.' : V.k === 'sled' ? 'The two-stroke screams into life. Hold on to your hat.' : 'The old engine turns over on the third try. The heater smells of dust and summer.') + ' W/S drive · A/D steer · V view · E climb out.', 'HOME', 5); }
  function exitCat() {
    const c = home.c, ap = home.ap, rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    let ok = false; for (const s of [-1, 1]) { const lx = c.x - rx * 2.8 * s, lz = c.z - rz * 2.8 * s, [wx, wz] = apW(ap, lx, lz); if (!apSolid(foot.A, wx, wz)) { foot.x = wx; foot.z = wz; ok = true; break; } }
    if (!ok) { say('No room to climb out here.', 'SYSTEM', 2); return; }
    foot.drive = false; c.v = 0; foot.y = ap.h; foot.vy = 0; foot.air = false; foot.y = footY(); Snd.diesel(false); vehLight.intensity = 0; homeSave().cat = [c.x, c.z, c.yaw]; persist();
  }
  function updateCat(dt) {
    const c = home.c, ap = home.ap; if (!c || !home.cat) { foot.drive = false; return; }
    const thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const V = vStat(); let vmax = V.v;
    if (V.k === 'car' && home.depth) { const dp = homeDepthAt(...apW(ap, c.x, c.z)); if (dp > 0.25) vmax *= Math.max(0.3, 1 - dp * (0.8 - V.grip * 0.18)); }
    const tgt = thr > 0 ? vmax : thr < 0 ? -Math.min(6, vmax * 0.3) : 0; c.v += Math.max(-V.brake * dt, Math.min(V.acc * dt, tgt - c.v));
    const dy = turn * V.turn * (0.66 + Math.min(1, Math.abs(c.v) / 5) * 0.34) * dt * (c.v < -0.2 ? -1 : 1) * (Math.abs(c.v) < 0.4 && V.k !== 'cat' ? Math.abs(c.v) / 0.4 : 1);
    const fx = -Math.sin(c.yaw + dy), fz = -Math.cos(c.yaw + dy), nx = c.x + fx * c.v * dt, nz = c.z + fz * c.v * dt;
    if (!catBlocked(nx, nz, c.yaw + dy) || catBlocked(c.x, c.z, c.yaw)) { c.x = nx; c.z = nz; c.yaw += dy; foot.yaw += dy; }
    else { if (Math.abs(c.v) > 2.5) Snd.knock(); c.v = 0; }
    homeCatPose(dt);
    // Räumen: Schild mit Flügeln räumt eine halbe Pistenbreite auf einmal; der Schnee geht zur nächsten Pistenkante
    const bf = V.V.bf || 3, bx = c.x + fx * bf, bz = c.z + fz * bf, lb = home.lb; home.lb = [bx, bz];
    if (V.blade && c.v > 0.3 && home.depth && lb && Math.hypot(bx - lb[0], bz - lb[1]) < 12) {
      const cw = ap.len / home.NX, ch = ap.wid / home.NZ, rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw); let tot = 0;
      const i0 = Math.floor((Math.min(lb[0], bx) - 1.5 + ap.len / 2) / cw), i1 = Math.floor((Math.max(lb[0], bx) + 1.5 + ap.len / 2) / cw);
      for (let i = Math.max(0, i0); i <= Math.min(home.NX - 1, i1); i++) for (let j = 0; j < home.NZ; j++) {
        const zc = -ap.wid / 2 + (j + 0.5) * ch; if (Math.abs(zc - bz) > V.blade) continue; const k = j * home.NX + i, v = home.depth[k]; if (v < 0.02) continue;
        home.depth[k] = 0; const rm = v; tot += rm; home.berm[zc < 0 ? 0 : 1][i] = Math.min(2.4, home.berm[zc < 0 ? 0 : 1][i] + rm * 0.2);
      }
      if (tot > 0) { home.dirty = true; Snd.scrape(Math.min(1, tot * 1.5)); const n = Math.min(10, 2 + Math.ceil(tot * 6));
        for (let q = 0; q < n; q++) { const p = home.sp.find((s) => s.t <= 0); if (!p) break; const side = Math.random() < 0.5 ? -1 : 1, off = 2 + Math.random() * 2.6; p.x = bx + rx * side * off; p.z = bz + rz * side * off; p.y = c.y + 0.6; p.vx = rx * side * (3 + Math.random() * 5) + fx * c.v * 0.5; p.vz = rz * side * (3 + Math.random() * 5) + fz * c.v * 0.5; p.vy = 2.5 + Math.random() * 4; p.t = 0.9 + Math.random() * 0.6; } }
    }
    // Sicht vom Fahrersitz
    const E = V.V.eye, ex = c.x + Math.cos(c.yaw) * E[0] + Math.sin(c.yaw) * E[2], ez = c.z - Math.sin(c.yaw) * E[0] + Math.cos(c.yaw) * E[2], [wx, wz] = apW(ap, ex, ez);
    foot.x = wx; foot.z = wz; foot.y = ap.h + c.y + E[1] - 1.66 + Math.sin(T * 40) * 0.012 * Math.min(1, Math.abs(c.v)); foot.bob = 0;
    Snd.diesel(true, Math.min(1, Math.abs(c.v) / vmax * 0.8 + (thr ? 0.25 : 0)) * (V.k === 'sled' ? 1.25 : 1));
    // Scheinwerfer
    { const [hx, hz] = apW(ap, c.x + fx * (V.V.L[1] - 0.2), c.z + fz * (V.V.L[1] - 0.2)), [tx, tz] = apW(ap, c.x + fx * 30, c.z + fz * 30); vehLight.position.set(hx, ap.h + c.y + 1.3, hz); vehLight.target.position.set(tx, ap.h + c.y - 1, tz); vehLight.intensity = [2.2, 4, 6.5][V.light]; vehLight.distance = [60, 95, 140][V.light]; }
    footLight.intensity = 0; flakes.visible = true; foot.room = null; foot.near = null;
  }
  // Fortschritt beim Räumen: Anteil der Zellen ohne nennenswerten Schnee
  function homeBar(show) {
    if (!home.bar) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:18px;bottom:96px;font:12px Courier New,monospace;letter-spacing:.12em;color:#e8dcc0;background:rgba(18,14,10,.55);border:1px solid rgba(232,220,192,.25);padding:7px 12px 8px;z-index:12;pointer-events:none;display:none;text-align:center';
      d.innerHTML = '<div class="t"></div><div style="width:200px;height:6px;margin-top:6px;background:rgba(232,220,192,.15)"><div class="f" style="height:100%;width:0;background:#e8dcc0;transition:width .4s"></div></div>'; document.body.appendChild(d); home.bar = d; }
    const d = home.bar; d.style.display = show ? 'block' : 'none'; if (!show) return;
    const p = Math.round(home.clr * 100); d.querySelector('.t').textContent = p >= 97 ? 'RUNWAY CLEAR' : 'RUNWAY ' + p + '% CLEAR'; const f = d.querySelector('.f'); f.style.width = p + '%'; f.style.background = p >= 97 ? '#9ad08a' : p > 60 ? '#e8dcc0' : '#e0a060';
  }
  // Läuft jeden Frame, solange die Piste geladen ist
  /* ================= Büro: kleine Fluglinie, Piloten fliegen für dich ================= */
  const CO_PEOPLE = [
    ['Mira Holt', 'Flew mail on the coast for nine years. Hums when she lands.', 'steady'],
    ['Teodor "Teo" Brask', 'Young, too fast, and very sorry about the last hangar door.', 'quick'],
    ['Agnes Lindqvist', 'Sixty-one. Keeps a thermos and a cat in the cockpit.', 'careful'],
    ['Juno Okafor', 'Left the refinery crew for the air. Still smells faintly of diesel.', 'steady'],
    ['Rasmus Vell', 'Says nothing on the radio unless it matters. It usually does.', 'careful'],
    ['Ilse Morrow', 'Lost her own field to the snow. Wants to fly for someone who kept theirs.', 'quick'],
    ['Pim Achterberg', 'Writes postcards to every town he lands in. Nobody writes back.', 'steady'],
    ['Saoirse Dunne', 'Night flyer. Says the dark is quieter up there.', 'quick']];
  const CO_TRAIT = { steady: [1, 1, 'Steady'], quick: [0.8, 1.35, 'Quick'], careful: [1.2, 0.45, 'Careful'] };   // [Dauer-Faktor, Schadenrisiko-Faktor]
  const CO_UPG = [
    ['desk', 'Dispatch desk', 'More pilots on the books at once.', [0, 180, 420, 900], (l) => (l + 1) + ' pilot' + (l ? 's' : '')],
    ['radio', 'Radio room', 'Pilots call in while you fly, and runs pay a little more.', [140, 380], (l) => l ? '+' + l * 8 + '% pay, reports on air' : 'no reports'],
    ['fuel', 'Fuel contract (Lastwell)', 'Cheaper fuel for every run.', [220, 520, 1100], (l) => '+' + l * 12 + '% pay'],
    ['mech', 'Hangar mechanic', 'Fewer breakdowns, cheaper repairs.', [200, 600], (l) => '-' + l * 30 + '% damage']];
  const CO_RANK = [[0, 'A desk and a kettle'], [1500, 'One-room outfit'], [6000, 'Small carrier'], [18000, 'Regional line'], [50000, 'The northern freight company']];
  function coSave() { const c = save.co = save.co || {}; c.name = c.name || 'Lantern Field Air'; c.pil = c.pil || []; c.upg = c.upg || {}; c.till = c.till || 0; c.tot = c.tot || 0; c.log = c.log || []; c.pool = c.pool || null; c.cnt = c.cnt || 0; return c; }
  const coLvl = (id) => coSave().upg[id] || 0;
  const coMax = () => coLvl('desk') + 1;
  const coAway = (k) => !!(save.co && save.co.pil.some((q) => q.plane === k && q.state !== 'idle'));
  const coRank = () => { const t = coSave().tot; let r = CO_RANK[0][1]; for (const q of CO_RANK) if (t >= q[0]) r = q[1]; return r; };
  function coRoutes() { const H = homeAp(); if (!H) return []; return World.AIRPORTS.filter((a) => !a.own && !a.mimic && !a.heliOnly && save.disc && (save.disc['ap_' + a.id] || save.disc[a.id] || true)).map((a) => ({ id: a.id, name: a.name, d: Math.hypot(a.x - H.x, a.z - H.z) })).sort((a, b) => a.d - b.d).slice(0, 12); }
  function coPool() { const c = coSave(), have = new Set(c.pil.map((q) => q.name)); if (!c.pool || Date.now() - c.poolT > 36e5) { c.pool = CO_PEOPLE.filter((q) => !have.has(q[0])).sort(() => Math.random() - 0.5).slice(0, 3).map((q) => q[0]); c.poolT = Date.now(); } return c.pool.filter((n) => !have.has(n)).map((n) => CO_PEOPLE.find((q) => q[0] === n)); }
  const coHireCost = () => 120 + 90 * coSave().pil.length;
  function coRun(q) {   // Dauer (ms) und Lohn eines Flugs
    const r = coRoutes().find((a) => a.id === q.route) || coRoutes()[0]; if (!r || !PLANES[q.plane]) return null;
    const pl = PLANES[q.plane], tr = CO_TRAIT[q.trait] || CO_TRAIT.steady, xp = Math.min(1, (q.runs || 0) / 30);
    const min = (8 + r.d / 1000 * 0.9 * 90 / Math.max(60, pl.cruise)) * tr[0] * (1 - 0.15 * xp);
    const pay = (12 + r.d / 600) * (0.7 + (pl.slots || 2) * 0.12) * (1 + coLvl('fuel') * 0.12 + coLvl('radio') * 0.08) * (1 + 0.3 * xp);
    return { ms: min * 6e4, pay: Math.round(pay), r };
  }
  function coLog(t) { const c = coSave(); c.log.unshift([Date.now(), t]); c.log.length = Math.min(c.log.length, 14); }
  const CO_SAY = {
    ok: ['%n here. Down at %r, cargo off, kettle on. Heading back.', '%n, landed %r. They gave me bread for the crew. Back soon.', 'This is %n. %r says hello. Turning for home.', '%n. Clean run to %r. The snow held off for once.'],
    tip: ['%n here: a family at %r paid extra. They wanted their letters to go with someone kind.', '%n. %r had a bonus for us, the doctor\'s parcel was early.'],
    late: ['%n. Sat out a whiteout at %r. Late, but whole.', '%n here, fog at %r. I waited. Better late.'],
    dmg: ['%n. Hard landing at %r, she is bent. I limped her home. Sorry.', '%n here. Something hit the tail over %r. She needs the mechanic.']};
  function coFinish(q, now) {
    const run = coRun(q); if (!run) { q.state = 'idle'; return; }
    const tr = CO_TRAIT[q.trait] || CO_TRAIT.steady, rnd = Math.random();
    const dmgP = 0.07 * tr[1] * (1 - coLvl('mech') * 0.3);
    let pay = run.pay, kind = 'ok';
    if (rnd < dmgP) { kind = 'dmg'; pay = Math.round(pay * 0.5); q.state = 'broken'; q.fix = Math.round(40 + (PLANES[q.plane].price || 100) * 0.08 * (1 - coLvl('mech') * 0.3)); }
    else if (rnd < dmgP + 0.1) { kind = 'tip'; pay = Math.round(pay * 1.4); }
    else if (rnd < dmgP + 0.2) kind = 'late';
    const cut = Math.round(pay * 0.25), net = pay - cut; const c = coSave(); c.till += net; c.tot += net; q.runs = (q.runs || 0) + 1; q.earned = (q.earned || 0) + net;
    const line = bagPick('co_' + kind, CO_SAY[kind]).replace('%n', q.name.split(' ')[0].replace('"', '')).replace('%r', run.r.name);
    coLog(line + ' (+' + net + ')');
    if (q.state !== 'broken') { q.t0 = now; q.ms = coRun(q).ms; q.state = 'fly'; }
    return [line, kind];
  }
  let coT = 0;
  function coTick(dt) {
    coT -= dt; if (coT > 0) return; coT = 3;
    const c = save.co; if (!c || !c.pil.length) return; const now = Date.now(); let said = 0;
    for (const q of c.pil) { let n = 0;
      if (q.state === 'fly' && now - q.t0 > 432e5) q.t0 = now - 432e5;   // höchstens 12 Stunden nachholen
      while (q.state === 'fly' && now - q.t0 >= q.ms && n < 40) { const t0 = q.t0 + q.ms, r = coFinish(q, now); n++; if (q.state === 'fly') q.t0 = Math.min(now, t0); if (r && coLvl('radio') && started && mode === 'flying' && !said && n === 1 && now - t0 < 60000) { say(r[0], q.name.split(' ')[0].toUpperCase(), 6); said = 1; } } }
    persist();
  }
  function coHtml() {
    const c = coSave(), routes = coRoutes(), owned = Object.keys(save.owned).filter((k) => save.owned[k] && PLANES[k] && !PLANES[k].airshipOnly).sort((a, b) => PLANES[a].price - PLANES[b].price);
    let h = '<div class="card sel"><div><h3>' + c.name.toUpperCase() + ' <small>' + coRank() + '</small></h3><small>Earned so far: ● ' + c.tot + ' · pilots ' + c.pil.length + '/' + coMax() + '<br><i>The ledger is in your handwriting. Some of the early pages are in someone else\'s.</i></small></div><div class="row"><span class="rw">● ' + c.till + '</span><button data-a="cocash"' + (c.till ? '' : ' disabled') + '>COLLECT</button></div></div>';
    h += '<h4>PILOTS</h4>';
    if (!c.pil.length) h += '<div class="card"><div><small>Nobody flies for you yet. Hire someone below, give them an aircraft you are not using, and a route.</small></div></div>';
    c.pil.forEach((q, i) => {
      const run = coRun(q), tr = CO_TRAIT[q.trait] || CO_TRAIT.steady, now = Date.now();
      const st = q.state === 'fly' && run ? 'Flying to ' + run.r.name + ' · back in ' + Math.max(1, Math.ceil((q.t0 + q.ms - now) / 6e4)) + ' min · ● ~' + Math.round(run.pay * 0.75) + ' a run' : q.state === 'broken' ? '<b style="color:#ff9070">Aircraft damaged.</b> Repair ● ' + q.fix : 'On the ground, waiting for orders.';
      const lvl = (q.runs || 0) >= 30 ? 'Captain' : (q.runs || 0) >= 10 ? 'First officer' : 'New hire';
      h += '<div class="card"><div><h3>' + q.name + ' <small>' + lvl + ' · ' + tr[2] + ' · ' + (q.runs || 0) + ' runs</small></h3><small><i>' + q.bio + '</i><br>' + st + '<br>Aircraft: <select data-co="plane" data-i="' + i + '"><option value="">— none —</option>' +
        owned.filter((k) => k !== P.key || q.plane === k).map((k) => { const used = c.pil.some((o, j) => j !== i && o.plane === k); return used ? '' : '<option value="' + k + '"' + (q.plane === k ? ' selected' : '') + '>' + PLANES[k].name + '</option>'; }).join('') +
        '</select> Route: <select data-co="route" data-i="' + i + '">' + routes.map((r) => '<option value="' + r.id + '"' + (q.route === r.id ? ' selected' : '') + '>' + r.name + ' (' + (r.d / 1000).toFixed(0) + ' km)</option>').join('') + '</select></small></div><div class="row">' +
        (q.state === 'broken' ? '<button data-a="cofix" data-v="' + i + '"' + (save.coins < q.fix ? ' disabled' : '') + '>REPAIR</button>' : q.state === 'fly' ? '<button data-a="costop" data-v="' + i + '">CALL HOME</button>' : '<button data-a="cogo" data-v="' + i + '"' + (q.plane && q.route ? '' : ' disabled') + '>SEND</button>') +
        '<button data-a="cofire" data-v="' + i + '" style="opacity:.7">LET GO</button></div></div>';
    });
    const pool = coPool();
    if (c.pil.length < coMax()) { h += '<h4>LOOKING FOR WORK</h4>'; if (!pool.length) h += '<div class="card"><div><small>Nobody is asking today. Check back later.</small></div></div>';
      pool.forEach((q) => { const tr = CO_TRAIT[q[2]]; h += '<div class="card"><div><h3>' + q[0] + ' <small>' + tr[2] + '</small></h3><small><i>' + q[1] + '</i><br>Takes a quarter of every run.</small></div><div class="row"><span class="rw">● ' + coHireCost() + '</span><button data-a="cohire" data-v="' + q[0] + '"' + (save.coins < coHireCost() ? ' disabled' : '') + '>HIRE</button></div></div>'; }); }
    else h += '<small style="opacity:.7">The desk is full. A bigger dispatch desk takes more pilots.</small>';
    h += '<h4>THE COMPANY</h4>';
    for (const u of CO_UPG) { const l = coLvl(u[0]), full = l >= u[3].length, cost = full ? 0 : u[3][l];
      if (u[0] === 'desk' && l === 0 && cost === 0) { c.upg.desk = 0; }
      h += '<div class="card"><div><h3>' + u[1] + ' <small>Level ' + l + '/' + u[3].length + '</small></h3><small>' + u[2] + '<br>Now: ' + u[4](l) + (full ? '' : ' · next: ' + u[4](l + 1)) + '</small></div><div class="row">' + (full ? '<span>MAX</span>' : '<span class="rw">● ' + cost + '</span><button data-a="coupg" data-v="' + u[0] + '"' + (save.coins < cost ? ' disabled' : '') + '>BUY</button>') + '</div></div>'; }
    if (save.sq && (save.sq.st === 1 || save.sq.st === 2)) h += '<h4>THE LOST SQUADRON</h4><div class="card"><div><small>' + (save.sq.st === 1 ? 'The seer in ' + save.sq.vil + ' felt them pass. She wants to see you. She waits by the hall.' : 'The squadron waits at the shadows of the old guns. Ask the seer in ' + save.sq.vil + ' if you lost the way.') + '</small></div></div>';
    if ((save.letters || []).length) h += '<h4>LETTERS TO CARRY</h4><div class="card"><div><small>' + save.letters.map((l) => 'For ' + l.who + ' in ' + l.to + ', from ' + l.from + ' (● ' + l.pay + ')').join('<br>') + '</small></div></div>';
    if ((save.keep || []).length) h += '<h4>KEEPSAKES</h4><div class="card"><div><small>' + save.keep.map((q) => q[1] + ' <span style="opacity:.6">(' + q[2] + ')</span>').join('<br>') + '</small></div></div>';
    if (c.log.length) { h += '<h4>THE LOG</h4><div class="card"><div><small>' + c.log.map((q) => '<span style="opacity:.6">' + new Date(q[0]).toTimeString().slice(0, 5) + '</span> ' + q[1]).join('<br>') + '</small></div></div>'; }
    return h;
  }
  function coAct(a, v) {
    const c = coSave();
    if (a === 'cocash') { save.coins += c.till; Snd.coin(); say('You count it twice. ● ' + c.till + ' into the tin.', '', 3); c.till = 0; updateCoins(); }
    else if (a === 'cohire') { const q = CO_PEOPLE.find((x) => x[0] === v), cost = coHireCost(); if (!q || save.coins < cost || c.pil.length >= coMax()) return; save.coins -= cost; updateCoins();
      c.pil.push({ name: q[0], bio: q[1], trait: q[2], plane: '', route: (coRoutes()[0] || {}).id || '', state: 'idle', runs: 0 }); c.cnt++; say(q[0].split(' ')[0] + ' shakes your hand, looks at the hangar for a long moment, and says: "Good. It is warm in here."', '', 5); Snd.coin(); }
    else if (a === 'cogo') { const q = c.pil[+v]; if (!q || !q.plane || q.plane === P.key) { say('That aircraft is the one you are flying.', '', 3); return; } const r = coRun(q); if (!r) return; q.state = 'fly'; q.t0 = Date.now(); q.ms = r.ms; say(q.name.split(' ')[0] + ' takes the ' + PLANES[q.plane].name + ' out to ' + r.r.name + '.', '', 4); home.dispSig = ''; }
    else if (a === 'costop') { const q = c.pil[+v]; if (q) { q.state = 'idle'; home.dispSig = ''; say(q.name.split(' ')[0] + ' turns around and brings her home.', '', 3); } }
    else if (a === 'cofix') { const q = c.pil[+v]; if (!q || save.coins < q.fix) return; save.coins -= q.fix; updateCoins(); q.state = 'idle'; Snd.coin(); say('The mechanic straightens what can be straightened.', '', 3); home.dispSig = ''; }
    else if (a === 'cofire') { const q = c.pil[+v]; if (!q) return; c.pil.splice(+v, 1); say(q.name.split(' ')[0] + ' leaves the keys on the desk. "If you need me again, I will be at the fire."', '', 5); home.dispSig = ''; }
    else if (a === 'coupg') { const u = CO_UPG.find((x) => x[0] === v); if (!u) return; const l = coLvl(v), cost = u[3][l]; if (cost === undefined || save.coins < cost) return; save.coins -= cost; c.upg[v] = l + 1; updateCoins(); Snd.coin(); }
    else return false;
    persist(); renderMenu(); return true;
  }
  // Hallentore auf fremden Flughäfen: standardmäßig zu, sie gehen auf, wenn ein Flugzeug darauf zurollt oder heranfliegt; die Personaltür, wenn man davorsteht
  function apDoorTick(dt) {
    if (mode !== 'flying') return; const A = foot.on && foot.A ? foot.A : airCtxHere(); rareSync(A && !A.ap.own ? A : null); if (!A || A.ap.own) return; const ap = A.ap;
    for (const hg of A.halls) { const gd = hg.glass; if (!gd) continue;
      const cx = hg.x, cz = hg.doorZ, hw = hg.S.doorW / 2; let want = false;
      if (!foot.on && !walk.on) { const [a, b] = apL(ap, P.pos.x, P.pos.z); if (Math.abs(a - cx) < hw + 30 && b > cz - 90 && b < cz + hg.S.d && P.pos.y - ap.h < 90 && (P.speed > 0.4 || P.throttle > 0.04 || !P.onGround || inHangar(A, P.pos.x, P.pos.z, 0) === hg)) want = true; }
      if (gd.k < 0) gd.set(0);
      const tg = want ? 1 : 0; if (gd.k !== tg) { if (!gd.mv) { gd.mv = 1; Snd.click(); } gd.set(gd.k + Math.sign(tg - gd.k) * Math.min(Math.abs(tg - gd.k), dt * 0.4)); } else gd.mv = 0;
      const pd = hg.pd; if (pd) { let pw = false; if (foot.on && !foot.drive) { const [a, b] = apL(ap, foot.x, foot.z); if (Math.hypot(a - (hg.x + pd.x), b - cz) < 2.4 && foot.y - ap.h < 2) pw = true; }
        if (pd.k < 0) pd.set(0); const t2 = pw ? 1 : 0; if (pd.k !== t2) { if (pw && pd.k === 0) Snd.click(); pd.set(pd.k + Math.sign(t2 - pd.k) * Math.min(Math.abs(t2 - pd.k), dt * 2.4)); } } }
  }
  function homeTick(dt) {
    const ap = homeAp(); if (!ap) return;
    const d = Math.hypot(P.pos.x - ap.x, P.pos.z - ap.z); if (d > 6000) { if (home.bar) homeBar(false); return; }
    if (!homeAttach()) return;
    const H = homeSave(), ST = H.site, heat = ST.surf >= 2 && !ST.off.surf;
    if (heat) { if (!home.heatT) { home.heatT = 1; if (home.depth) { home.depth.fill(0); home.berm[0].fill(0); home.berm[1].fill(0); home.dirty = true; } } if (home.field) home.field.mesh.visible = false; }
    else { home.heatT = 0; if (home.field) home.field.mesh.visible = true; homeSnow(dt * 0.9); }
    H.t = Date.now();
    if (ST.tower && !ST.off.tower) { const now = Date.now(); if (!H.towerT) H.towerT = now; const hrs = (now - H.towerT) / 3.6e6;
      if (hrs > 0.1) { const c = Math.min(240, Math.floor(hrs * 10)); if (c > 0) { save.coins += c; updateCoins(); Snd.coin(); say('The tower log, while you were away: ' + Math.max(1, Math.round(hrs * 1.3)) + ' quiet calls. A mail plane, a lost glider, something that answered in a language nobody speaks. Nobody stayed. Landing fees in the tin: +' + c + ' coins.', 'TOWER', 8); } }
      H.towerT = now; }
    if (Snd.jukeOn) { const js = homeSpot('juke') || { x: 0, z: 0 }, [jx, jz] = apW(ap, js.x, js.z), dd = Math.hypot((foot.on ? foot.x : P.pos.x) - jx, (foot.on ? foot.z : P.pos.z) - jz); Snd.jukeVol(foot.on ? Math.max(0, 1 - dd / (inHangar(apCtx(ap), foot.x, foot.z, 0) ? 70 : 25)) : 0); if (dd > 400) Snd.juke(false); }
    home.meshT -= dt; if (home.dirty && home.meshT <= 0 && d < 3500) { home.field.set(home.depth, home.berm); home.dirty = false; home.meshT = 0.12; }
    if (d < 3000) homeDisplay();
    // Gischt
    if (home.spray) { const a = home.spray.geometry.attributes.position; for (let i = 0; i < home.sp.length; i++) { const p = home.sp[i]; if (p.t > 0) { p.t -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.2) p.t = 0; } a.setXYZ(i, p.x, p.t > 0 ? p.y : -999, p.z); } a.needsUpdate = true; }
    if (!foot.drive) homeCatPose(dt);
    // Tore: die Haupthalle öffnet für Flugzeuge (und die Raupe) von selbst, alle anderen am Schalter; Personaltüren gehen auf, wenn man davorsteht
    if (mode === 'flying') for (const hg of home.g.userData.halls) { const gd = hg.glass; if (!gd) continue;
      const cx = hg.x, cz = hg.doorZ, hw = hg.S.doorW / 2; let want = !!home.dw[hg.key];
      if (hg.key === 'main') { if (!foot.on && !walk.on) { const [a, b] = apL(ap, P.pos.x, P.pos.z); if (Math.abs(a - cx) < hw + 30 && b > cz - 80 && b < cz + hg.S.d && P.pos.y - ap.h < 90 && (P.speed > 0.4 || P.throttle > 0.04 || !P.onGround)) want = true; }
        if (foot.drive && home.c && Math.abs(home.c.x - cx) < hw + 5 && Math.abs(home.c.z - cz) < 16) want = true; }
      if (gd.k < 0) gd.set(want ? 1 : 0);
      const sa = false, tg = want ? 1 : 0; if (gd.k !== tg) { const rat = sa && Math.abs(tg - gd.k) < 0.12; if (!gd.mv && !rat) { gd.mv = 1; Snd.click(); } gd.set(gd.k + Math.sign(tg - gd.k) * Math.min(Math.abs(tg - gd.k), dt * (hg.S.zep ? 0.09 : rat ? 2.5 : 0.3))); if (gd.k === tg && gd.mv) { gd.mv = 0; if (!sa) Snd.knock(); } }
      const pd = hg.pd; if (pd) { let pw = false; if (foot.on && !foot.drive) { const [a, b] = apL(ap, foot.x, foot.z); if (Math.hypot(a - (hg.x + pd.x), b - cz) < 2.4 && foot.y - ap.h < 2) pw = true; }
        if (pd.k < 0) pd.set(0); const t2 = pw ? 1 : 0; if (pd.k !== t2) { if (pw && pd.k === 0) Snd.click(); pd.set(pd.k + Math.sign(t2 - pd.k) * Math.min(Math.abs(t2 - pd.k), dt * 2.4)); } } }
    // abgestellt mit der Nase zur Rückwand: der Schlepper dreht sie um
    if (mode === 'flying' && !foot.on && !walk.on && P.onGround && P.speed < 0.3 && P.throttle < 0.02) { const A = apCtx(ap), hg = A && inHangar(A, P.pos.x, P.pos.z, 0);
      if (hg && Math.cos(P.yaw - ap.ang) < 0.3) { home.turnT = (home.turnT || 0) + dt; if (home.turnT > 2.5) { home.turnT = 0; noseOut(A, hg); say('The tug hooks on and swings her round, nose to the door. Ready to roll straight out.', 'HOME', 4); } } else home.turnT = 0; }
    home.saveT -= dt; if (home.saveT <= 0) { home.saveT = 10; H.snow = Array.from(home.depth, (v) => Math.round(v * 100) / 100); H.berm = home.berm.map((b) => Array.from(b, (v) => Math.round(v * 100) / 100)); persist(); }
    home.avgT -= dt; if (home.avgT <= 0) { home.avgT = 0.5; let n = 0; for (const v of home.depth) if (v < 0.1) n++; home.clr = n / home.depth.length;
      if (home.clr >= 0.97 && foot.drive && tutOn() && typeof save.tut === 'object') tutHit('plow');
      if (home.clr < 0.6) H.armed = 1; else if (H.armed && home.clr >= 0.97) { H.armed = 0; save.st.plow++; save.coins += 20; updateCoins(); Snd.coin(); persist(); say('The whole strip is clear, the berms are tidy. Lantern Field is open. +20 coins from the post office for keeping a field open.', 'HOME', 6); } }
    homeBar(d < 1500 && mode === 'flying' && (P.onGround || foot.on) && !plan.open && !ui.open && !heat);
    // Tiefer Schnee: das Flugzeug kommt nicht auf Startgeschwindigkeit
    if (mode === 'flying' && P.onGround && !foot.on && !spec().heli) {
      const dp = homeDepthAt(P.pos.x, P.pos.z);
      const wk = save.tune && save.tune[P.key] && save.tune[P.key].winter;
      if (dp > (wk ? 0.5 : 0.22)) { const cap = (wk ? 34 : 26) - dp * 18; if (P.speed > cap) { P.speed = cap; const hv = Math.hypot(P.vel.x, P.vel.z); if (hv > cap) { P.vel.x *= cap / hv; P.vel.z *= cap / hv; } }
        if (P.throttle > 0.5 && performance.now() > home.warnT) { home.warnT = performance.now() + 12000; say('The snow on the strip is too deep to get airborne. Park, step out, and clear the strip with the snowcat by the hangar: one run down each half.', 'HOME', 5); } }
    }
  }
  function homeFootTick(dt, lx, lz) {
    let bd = foot.near ? Math.hypot(foot.near.x - lx, foot.near.z - lz) : 2.4, best = foot.near;
    for (const q of home.dspots) { const d = Math.hypot(q.x - lx, q.z - lz); if (d < bd) { bd = d; best = q; } }
    // neben einem abgestellten Flugzeug, egal wo: E setzt sich hinein (sie kommt auf Bay 1)
    for (const f of home.pfoot || []) { const r = f.r, cx = Math.max(r[0], Math.min(r[1], lx)), cz = Math.max(r[2], Math.min(r[3], lz)), d = Math.hypot(cx - lx, cz - lz) - 0.6;
      if (d < bd && d < 2.6) { bd = d; best = { id: 'pfly', key: f.k, x: cx, z: cz, label: 'fly the ' + PLANES[f.k].name + ' (she is towed to bay 1, you take the seat)' }; } }
    for (const q of home.zspots || []) { if (Math.abs(foot.y - home.ap.h - (q.sy || 0)) > 2.2) continue; const d = Math.hypot(q.x - lx, q.z - lz); if (d < bd) { bd = d; best = q; } }
    { const ft = featherTick(lx, lz); if (ft && ft.d < bd + 0.6) { bd = ft.d; best = ft.q; } }
    if (best && best.id === 'pet') { const k = best.v || 'none'; best.label = k === 'none' ? 'look at the empty basket' : { fish: 'feed the fish', parrot: 'give the parrot a seed', rabbit: 'give the rabbit a carrot', tortoise: 'give the tortoise a leaf', owl: 'look up at the owl', dog: 'pat the dog', husky: 'play with the pup', fox: 'stroke the fox', cat: 'stroke the cat' }[k]; }
    if (best && best.id === 'juke') { const k = best.v || 'none'; best.label = k === 'none' ? 'look at the empty corner' : (Snd.jukeOn ? 'stop the music' : k === 'juke' ? 'put a coin in the jukebox' : k === 'gram' ? 'wind the gramophone' : 'switch on the valve radio'); }
    const c = home.c; if (c) { const d = Math.hypot(c.x - lx, c.z - lz); if (d < 4.2 && d < bd + 1.5) best = { id: 'cat', x: c.x, z: c.z, label: 'climb into the ' + VEH[homeSave().veh.cur || 'cat'].name.toLowerCase() }; }
    foot.near = best;
  }
  // Lantern Field: was die Dinge zu Hause sagen (und wer sich um einen kümmert, ohne dass man ihn sieht)
  const HOME_TXT = {
    kettle: ['The pot on the stove is already warm. Two cups on the tray; one is still steaming. You did not make it. It is exactly how you take it.', 'Coffee. You drink it by the window. Outside there is one set of footprints in the snow, and they are yours.', 'You put the kettle on. When you turn round there is a biscuit on the saucer that was not there before.'],
    stove: ['The stove is lit. You did not light it. The kindling is stacked the way your mother used to stack it.', 'You hold your hands to the iron. Warmth, all the way to the elbows.', 'The fire ticks and settles. Somewhere above the roof the wind changes its mind.'],
    sofa: ['You sit. The blanket over the back is folded, corners matched. You never fold it.', 'The cushion is warm, as if someone got up a moment ago.', 'You sit and listen to the hangar breathe. It feels watched over, not watched.'],
    lsofa: ['From up here the hangar looks like a ship in harbour. For a moment someone seems to stand by your aircraft, looking up at you. Then it is only the shadow of a strut.', 'You put your feet up on the rail. The lamps hum. The whole place is yours.'],
    bar: ['Something warm in a glass. There is already a second glass poured, at the other end of the bar.', 'Cocoa with a drop of something. The tin of biscuits is full again.'],
    fire: ['The fire is burning when you come out. Somebody laid it well, and kept it going.', 'Sparks go up and up and do not come down. You watch them a long time.', 'You sit on the log. The snow around the fire has melted in a ring, very round, very neat.'],
    scope: ['Through the telescope: stars, and very high, something pale that drifts against the wind and is gone.', 'The old globe turns under your finger and stops, every time, at the same blank patch of north.', 'The painting on the easel has changed since you last looked. There is a small figure in it now, with wings, beside a hangar.']
  };
  const PET_TXT = {
    cat: ['The cat stretches into your hand and purrs. It is warm, as if someone has been holding it.', 'The cat watches the door, then you, then the door. It purrs anyway.'],
    dog: ['The old dog thumps its tail. Its water bowl is full. You do not remember filling it.', 'You scratch behind its ears. It sighs the sigh of a dog that knows it is home.'],
    husky: ['The pup tries to eat your glove, then your other glove. Then it falls asleep on your boot.', 'It howls once at the roof, very seriously, and looks at you to see if you heard.'],
    rabbit: ['You give the rabbit a carrot end. It chews with great dignity.', 'The rabbit lets you stroke one ear. Only one. It has rules.'],
    fish: ['You sprinkle food on the water. The fish rise like little lanterns.', 'The fish come to the glass and hang there, all facing the same way, toward the door.'],
    parrot: ['"Coffee\'s on," says the parrot, in a voice you have never heard. "Coffee\'s on."', 'The parrot takes a seed from your fingers very gently and says "good pilot" in your own voice.'],
    fox: ['The fox noses your pocket for crackers. Finds one. Looks smug.', 'It curls up on the rug with its tail over its nose and watches you with one eye.'],
    tortoise: ['The tortoise accepts a lettuce leaf. In about ten minutes it will have opinions about it.', 'Someone has painted a tiny star on its shell. Not you.'],
    owl: ['The owl turns its head all the way round to look at you, then turns it back. Approval, probably.', 'It hoots once, softly, at the window. Something outside, very high, hoots back.'],
    none: ['The basket is empty, the blanket in it freshly shaken out. Waiting.']
  };
  function homeSay(id) { const t = HOME_TXT[id]; if (t) say(t[foot.cyc++ % t.length], 'HOME', 6); }
  function sitDown(id, q) {
    const ap = homeAp(), g = home.g, hg = g.userData.hangar, S = hg.S; let seat, look, sy = 0;
    if (q && q.seat) { seat = q.seat; look = q.look; sy = q.sy || 0; }
    else if (id === 'lsofa') { seat = [hg.x + S.w / 2 - 17.03, hg.z + S.d / 2 - 4.35]; look = [seat[0], seat[1] - 6]; sy = 6; }
    else { const f = g.userData.site && g.userData.site.fireAt; if (!f) return; seat = [f[0] + 3.0, f[1]]; look = [f[0], f[1]]; }
    const [wx, wz] = apW(ap, seat[0], seat[1]), [tx, tz] = apW(ap, look[0], look[1]);
    foot.st = [foot.x, foot.z, foot.y]; foot.x = wx; foot.z = wz; foot.y = ap.h + sy + 0.12; foot.yaw = Math.atan2(-(tx - wx), -(tz - wz)); foot.pitch = id === 'lsofa' ? -0.32 : -0.1;
    foot.sitting = id; foot.sitY = id === 'fire' ? -0.85 : -0.55; Snd.click(); homeSay(id === 'fsit' ? 'sofa' : id); }
  function standUp() { if (foot.st) { foot.x = foot.st[0]; foot.z = foot.st[1]; foot.y = foot.st[2]; foot.st = null; } foot.sitting = null; foot.sitY = 0; }
  function sleepNow() {
    fade.style.transition = 'opacity 1.6s'; fade.style.opacity = 1; Snd.juke(false);
    setTimeout(() => { const t = ((Date.now() / 1000 + (save.dayShift || 0)) % CYCLE + CYCLE) % CYCLE; save.dayShift = (save.dayShift || 0) + ((NIGHT_LEN + 40 - t + CYCLE) % CYCLE); if (P.hp < P.maxHp) P.hp = P.maxHp; homeSnow(1800); { const was = wx.k; wxSet(Math.random() < 0.6 ? 'clear' : 'snow'); wx.fog = wx.storm = wx.rain = 0; wx.said = wx.k; if (was === 'blizzard' || was === 'fog' || was === 'rain') setTimeout(() => say(was === 'blizzard' ? 'The blizzard blew itself out in the night. Everything is very still.' : was === 'fog' ? 'The fog has lifted while you slept.' : 'The rain stopped in the night. The snow has a crust of ice on it.', '', 5), 6500); } persist();
      fade.style.opacity = 0; setTimeout(() => { fade.style.transition = 'opacity .6s'; }, 1800);
      say(['You sleep a long time. Once you think someone pulls the blanket up over your shoulder. In the morning there is a single white feather on the pillow.', 'You sleep without dreams. When you wake, grey light is coming through the frost on the door, and the stove has been fed.', 'You wake to the smell of coffee and the sound of nobody at all.'][Math.floor(Math.random() * 3)], 'MORNING', 8); }, 2200);
  }
  function petAct(q) { const k = (q && q.v) || 'none', t = PET_TXT[k] || PET_TXT.none; say(t[foot.cyc++ % t.length], 'HOME', 5);
    if (k === 'cat' || k === 'fox' || k === 'rabbit') Snd.purr(); else if (k === 'dog' || k === 'husky') Snd.woof(); else if (k === 'owl') Snd.hoot(); else if (k === 'fish') Snd.bubble(); else if (k === 'parrot') Snd.chirp(); else Snd.click(); }
  function jukeAct(q) { const k = (q && q.v) || 'none'; if (k === 'none') { say('An empty corner with a plug socket. A jukebox would fit here. The planner has one.', 'HOME', 3); return; }
    if (Snd.jukeOn) { Snd.juke(false); say(k === 'radio' ? 'You switch the old set off. The valves tick as they cool.' : 'The record winds down.', 'HOME', 2.5); }
    else { Snd.juke(true); say(k === 'juke' ? 'The jukebox lights up and a record drops. Swing, from a summer long gone.' : k === 'gram' ? 'You wind the gramophone and set the needle down. Crackle, then a clarinet.' : 'Dance music from the forties comes up out of the hiss.', 'HOME', 3); } }
  function homeAct(q) {
    if (q.id === 'feather') { featherTake(); return true; }
    if (q.id === 'cat') { enterCat(); return true; }
    if (q.id === 'planner') { openEditor(); return true; }
    if (q.id === 'layout') { openSite(); return true; }
    if (q.id === 'garage') { openGarage(); return true; }
    if (q.id === 'tuning') { openTuning(); return true; }
    if (!homeAp() || foot.A.ap !== homeAp()) return false;
    if (q.id === 'sofa' || q.id === 'lsofa' || q.id === 'fire' || q.id === 'fsit') { sitDown(q.id, q); return true; }
    if (HOME_TXT2[q.id] && HOME_TXT2[q.id].length) { const t = HOME_TXT2[q.id]; if (q.id === 'pool' || q.id === 'darts') Snd.knock(); else Snd.click(); say(t[foot.cyc++ % t.length], 'HOME', 6); return true; }
    if (q.id === 'fstove') { Snd.click(); homeSay('stove'); return true; }
    if (q.id === 'bed') { sleepNow(); return true; }
    if (q.id === 'pet') { petAct(q); return true; }
    if (q.id === 'juke') { jukeAct(q); return true; }
    if (q.id === 'stove' || q.id === 'bar' || q.id === 'kettle') { if (q.id === 'kettle') Snd.ping(); else Snd.click(); homeSay(q.id); return true; }
    if (q.id === 'scopeX') { homeSay('scope'); return true; }
    if (q.id === 'plaque') { const p = PLANES[q.key]; Snd.click(); say(p.name + '. ' + p.desc, 'THE COLLECTION', 8); return true; }
    if (q.id === 'xboard') { exhibitAct(q); return true; }
    if (q.id === 'pfly' || q.id === 'xfly') { callPlane(q.key, 'seat'); return true; }
    if (q.id === 'ptake' || q.id === 'pboard') { callPlane(q.key, q.id === 'pboard'); return true; }
    if (q.id === 'bdoor') { const hg = home.g && home.g.userData.halls.find((h) => h.spots.includes(q)); if (!hg) return true; const k = hg.key, open = hg.glass && hg.glass.k > 0.5;
      home.dw[k] = !open; if (k === 'main' && open) home.dw[k] = false; Snd.click(); say(open ? 'You press the red button. The doors grind shut.' : 'You press the green button. A bell rings, and the doors begin to move.', 'HOME', 2.5); return true; }
    if (q.id === 'fleet') { openFleetBig(); return true; }
    return false;
  }
  function landAtHome(ap) {
    if (foot.on) { foot.on = false; foot.drive = false; Snd.hum(false); Snd.diesel(false); } if (walk.on) exitWalk(true);
    World.update(ap.x, ap.z, T, true); mode = 'flying'; placeAtAirport(ap); dockLock = true;
    say('Lantern Field. Home.', 'SYSTEM', 2.5);
  }
  function footAct() {
    if (foot.menu) return;
    if (rc.on) { rcExit(); return; }
    if (!foot.A && foot.near && foot.near.id === 'rent') { rcEnter(); return; }
    if (!foot.A && foot.near && foot.near.id === 'bkread') { bkRead(foot.near.key); return; }
    if (!foot.A && foot.near && foot.near.id === 'vnpc') { vilTalk(foot.near.npc); return; }
    if (!foot.A && foot.near && foot.near.id === 'dog') { Snd.click(); say(bagPick('dog', ['The dog leans its whole weight against your leg and sighs.', 'You scratch behind its ears. Its back leg goes, all on its own.', 'The dog sniffs your gloves very seriously, as if reading a letter.', 'It rolls over in the snow. You are now, apparently, friends.']), '', 4); return; }
    if (foot.drive) { exitCat(); return; }
    if (foot.sitting && !(foot.near && foot.near.id === 'npc')) { standUp(); Snd.click(); return; }
    if (foot.A) { if (foot.near) footActAp(foot.near); return; }
    const q = foot.near, S = foot.S; if (!q || !S) return;
    const m = mission;
    if (m && m.visit && !m.visit.done && m.visit.S === S && m.visit.act === q.id) {
      m.visit.done = true; Snd.coin();
      if (m.type === 'candles' || m.type === 'genpart') { save.sfx[S.kind] = 1; S.fx.lit = true; persist(); }
      if (m.type === 'candles') Snd.bell(2);
      say(VISIT_DONE[m.type].replace('%', m.dest.name), 'LOGBOOK', 9); return;
    }
    let txt = SITE_TXT[q.id];
    if (typeof txt === 'function') txt = txt(S); else txt = txt[foot.cyc++ % txt.length];
    if (q.id === 'rope') { S.fx.ring = T; Snd.bell(3); }
    if (q.id === 'stone') { S.fx.awake = T; Snd.ping(); }
    if (q.id === 'gen') { if (S.fx.lit) Snd.hum(true); else Snd.knock(); }
    if (q.id === 'radio' || q.id === 'phones') Snd.click();
    const k = S.kind + ':' + q.id;
    if (!save.sact[k]) { save.sact[k] = 1; save.coins += 2; persist(); updateCoins(); txt += ' <span style="color:#f1d36a">+2</span>'; }
    say(txt, S.name.toUpperCase(), 9);
  }
  // Autopilot der Flächenflugzeuge: Flügel waagerecht, Höhe halten, vor Gelände steigen
  const _af = new THREE.Vector3();
  function autoFw(sp) {
    const fw = forward(_af), h0 = Math.hypot(fw.x, fw.z) || 1;
    let need = auto.alt, close = false;
    for (let t = 1; t <= 10; t += 1.5) {
      const x = P.pos.x + fw.x / h0 * P.speed * t, z = P.pos.z + fw.z / h0 * P.speed * t, g = World.surfaceAt(x, z);
      need = Math.max(need, g + 160); if (t < 5 && P.pos.y - g < 90) close = true;
    }
    if (need > auto.alt) auto.alt = need;
    const err = auto.alt - P.pos.y;
    const tp = close ? 0.45 : Math.max(-0.18, Math.min(0.32, err * 0.004 - P.vel.y * 0.012));
    P.throttle = Math.max(P.throttle, Math.min(1, sp.stall * 1.35 / sp.maxSpeed));
    return { r: Math.max(-1, Math.min(1, -P.roll * 3)), p: Math.max(-1, Math.min(1, (tp - P.pitch) * 5)) };
  }
  function autoShip() {
    if (P.onGround) return;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    let need = 0;
    for (let t = 0; t <= 12; t += 2) need = Math.max(need, World.surfaceAt(P.pos.x + fx * P.speed * t, P.pos.z + fz * P.speed * t) + 120);
    if (auto.alt < need) auto.alt = need;
  }

  /* ================= Kamera ================= */
  // Laser-Zielmarkierer (Bauchkamera der Shroud): Strahl aus der Kameramitte bis zum Boden
  const laser = { on: false, pt: new THREE.Vector3(), dot: null, moved: true };
  function updateLaser() {
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), o = camera.position;
    let prev = 0, hit = -1;
    for (let t = 20; t < 9000; t += 20) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y < World.heightAt(x, z)) { hit = t; break; }
      prev = t;
    }
    laser.on = hit > 0;
    if (laser.on) {
      let a = prev, b = hit;
      for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (o.y + d.y * m < World.heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
      laser.pt.copy(o).addScaledVector(d, b);
    }
    if (!laser.dot) { laser.dot = Models.glowSprite(0xff3020, 26); scene.add(laser.dot); }
  }
  function updateCamera(dt, shake) {
    if (sq.cine && sqCam()) return;
    if (wo.cine && woCam()) return;
    const sp = model;
    const hc = !!spec().heliCam, ac = !!spec().camgun, tgt = cockpit && (spec().laser || spec().gunship || hc || ac || spec().speer || spec().ucam) && mode === 'flying', side = !!spec().gunship;
    const fov = tgt && !walk.on && !foot.on ? (spec().zoom ? [34, 16, 8][U.zoom] : 34) : 68, near = walk.on || foot.on || (fp && !tgt) ? 0.15 : 1;
    if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
    if (foot.on) {
      laser.on = false; laser.act = false; model.group.visible = true; if (model.inner) innerShow('');
      if (ed.on && ui.open && home.g) edCam();
      else if (plan.open && plan.cam) { camera.position.copy(plan.cam); camera.lookAt(plan.tg); }
      else if (ui.open && ui.cam) { camera.position.copy(ui.cam); camera.lookAt(ui.tg); }
      else if (rc.on && rc.tp) { const dist = RC.tp, yw = foot.yaw, pt = Math.max(-0.6, Math.min(0.5, foot.pitch));
        camera.position.set(rc.x + Math.sin(yw) * dist * Math.cos(pt), rc.y + dist * 0.42 - Math.sin(pt) * dist, rc.z + Math.cos(yw) * dist * Math.cos(pt)); _iv.set(rc.x, rc.y + 1.4, rc.z); camera.lookAt(_iv); }
      else if (rc.on && !rc.tp) { rc.g.updateMatrixWorld(); const E = RC.eye, sp = Math.abs(rc.v), buzz = 0.0025 + sp * 0.00012;
        _iv.set(E[0], E[1] + Math.sin(rc.t * 31) * buzz, E[2]).applyMatrix4(rc.g.matrixWorld); camera.position.copy(_iv);
        const rel = Math.max(-2.2, Math.min(2.2, ((foot.yaw - rc.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI));
        camera.quaternion.copy(rc.g.quaternion).multiply(_rcQ.setFromEuler(_ieu.set(Math.max(-0.9, Math.min(0.6, foot.pitch)), rel, 0, 'YXZ'))); }
      else if (foot.drive && foot.tp && home.c) { const c = home.c, ap = home.ap, [wx, wz] = apW(ap, c.x, c.z), V = VEH[homeSave().veh.cur] || VEH.cat, dist = V.tp, yw = foot.yaw, pt = Math.max(-0.6, Math.min(0.5, foot.pitch));
        camera.position.set(wx + Math.sin(yw) * dist * Math.cos(pt), ap.h + c.y + V.tp * 0.42 - Math.sin(pt) * dist, wz + Math.cos(yw) * dist * Math.cos(pt)); _iv.set(wx, ap.h + c.y + V.tp * 0.18, wz); camera.lookAt(_iv); }
      else { camera.position.set(foot.x, foot.y + 1.66 + Math.sin(foot.bob) * 0.04 + (foot.sitY || 0), foot.z);
        camera.quaternion.setFromEuler(_ieu.set(foot.pitch, foot.yaw, 0, 'YXZ')); }
    } else if (walk.on && model.inner) {
      laser.on = false; laser.act = false; model.group.visible = true;
      const s = walk.sit; let yaw = walk.yaw, pit = walk.pitch;
      if (s) { _iv.fromArray(s.eye); if (s.type === 'gun') { yaw = s.yaw + walk.gy; pit = walk.gp; } else yaw = s.yaw + walk.yaw; }
      else _iv.set(walk.x, walk.y + Math.min(walk.eyeH + (walk.jy || 0), (walk.zone ? walk.zone.h : 2) - 0.14) + Math.sin(walk.bob) * 0.035, walk.z);
      innerShow('in', s ? s.show : walk.zone && walk.zone.show, s && s.ext);
      camera.position.copy(_iv).applyQuaternion(P.quat).add(P.pos);
      camera.quaternion.copy(P.quat).multiply(_iq.setFromEuler(_ieu.set(pit, yaw, 0, 'YXZ')));
    } else if (tgt) {
      if (model.inner) innerShow('');
      model.group.visible = false;
      camera.position.copy(P.pos).add((side ? new THREE.Vector3(-3.0, -0.6, -4) : hc ? new THREE.Vector3(0, -1.25, -4.3) : ac ? new THREE.Vector3(0, -24.5, -66) : new THREE.Vector3(0, -3.5, 0)).applyQuaternion(P.quat));
      if (!laser.act) { laser.act = true; laser.cy = P.yaw + (side ? Math.PI / 2 : 0); laser.cp = side ? -0.5 : hc ? -0.25 : -0.9; laser.on = false; }
      else if (laser.on && !laser.moved) {   // bodenstabilisiert: Kamera bleibt auf dem markierten Punkt
        const dx = laser.pt.x - camera.position.x, dy = laser.pt.y - camera.position.y, dz = laser.pt.z - camera.position.z, hz = Math.hypot(dx, dz);
        laser.cp = Math.atan2(dy, hz); if (hz > 1) laser.cy = Math.atan2(-dx, -dz);
      }
      laser.moved = false;
      if (hc) {   // Bugturm: Schwenkbereich wie die Kanone
        const d = Math.atan2(Math.sin(laser.cy - P.yaw), Math.cos(laser.cy - P.yaw)); laser.cy = P.yaw + Math.max(-1.9, Math.min(1.9, d));
        laser.cp = Math.max(-0.9 + P.pitch, Math.min(0.3 + P.pitch, laser.cp));
      } else laser.cp = Math.max(-1.5707, Math.min(-0.1, laser.cp));
      camera.quaternion.setFromEuler(new THREE.Euler(laser.cp, laser.cy, 0, 'YXZ'));
      updateLaser();
    } else if (fp && mode === 'flying') {
      laser.on = false; laser.act = false; model.group.visible = true;
      const inn = ensureInner(), pl = inn.data && inn.data.pilot;
      if (pl) innerShow('in', pl.show); else { innerShow('dash'); if (inn.clip.length) { model.group.updateMatrixWorld(); inn.plane.copy(inn.lplane).applyMatrix4(model.group.matrixWorld); } }
      camera.position.copy(_iv.fromArray(pl ? pl.eye : sp.eye)).applyQuaternion(P.quat).add(P.pos);
      camera.quaternion.copy(P.quat).multiply(_iq.setFromEuler(_ieu.set(look.p * 0.9, look.y, 0, 'YXZ')));
    } else if (cockpit) {
      if (model.inner) innerShow('');
      laser.on = false; laser.act = false;
      model.group.visible = mode !== 'dead' && false;
      const off = new THREE.Vector3(sp.eye[0], sp.eye[1], sp.eye[2]).applyQuaternion(P.quat);
      camera.position.copy(P.pos).add(off);
      camera.quaternion.copy(P.quat).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(look.p * 0.8, -look.y * 0.8, 0, 'YXZ')));
    } else {
      if (model.inner) innerShow('');
      laser.on = false; laser.act = false;
      model.group.visible = mode !== 'dead';
      camQuat.slerp(P.quat, 1 - Math.exp(-7 * dt));
      const lq = camQuat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(look.p, look.y, 0, 'YXZ')));   // Maus hoch: Blick hoch (wie zu Fuß)
      const off = new THREE.Vector3(0, sp.camUp, sp.camDist).applyQuaternion(lq);
      camera.position.copy(P.pos).add(off);
      camera.quaternion.copy(lq); camera.rotateX(-0.09);
      const gh = World.heightAt(camera.position.x, camera.position.z) + 4;
      if (camera.position.y < gh) camera.position.y = gh;
    }
    // Wackeln: von innen nur als leichtes Drehen, sonst zittert das ganze Cockpit vor dem Auge
    const inside = walk.on || (fp && mode === 'flying' && !tgt);
    if (shake > 0.08 || (shake > 0 && !inside)) {
      if (inside) { const k = Math.max(0, shake - 0.08) * 0.004; camera.rotateX((Math.random() - 0.5) * k); camera.rotateY((Math.random() - 0.5) * k); }
      else { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; camera.rotateZ((Math.random() - 0.5) * shake * 0.01); }
    }
  }
  let snowVel = new THREE.Vector3();
  const RN = 900, RL = 380, RH = 260;
  const rainPos = new Float32Array(RN * 3), rainSeg = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { rainPos[i * 3] = (Math.random() * 2 - 1) * RL; rainPos[i * 3 + 1] = (Math.random() * 2 - 1) * RH; rainPos[i * 3 + 2] = (Math.random() * 2 - 1) * RL; }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainSeg, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xa9bccb, transparent: true, opacity: 0, depthWrite: false }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  let rainK = 0;
  function updateRain(dt) {
    rainK = mode === 'title' ? 0 : Math.max(World.rainAt(P.pos.x, P.pos.z), WT.rain || 0, wx.rain);
    rain.visible = rainK > 0.03; flakes.material.opacity = 0.85 * (1 - 0.7 * rainK);
    if (!rain.visible) return;
    rain.material.opacity = 0.6 * Math.min(1, rainK * 1.4);
    const rwx = 10 + stormK * 70, wz = 4 + stormK * 25, fall = 85 + rainK * 40;
    const rvx = P.vel.x - rwx, rvy = P.vel.y + fall, rvz = P.vel.z - wz;   // Tropfen relativ zur Kamera (nach unten)
    for (let i = 0; i < RN; i++) {
      const j = i * 3;
      rainPos[j] -= rvx * dt; rainPos[j + 1] -= (P.vel.y - (-fall)) * dt; rainPos[j + 2] -= rvz * dt;
      if (rainPos[j] < -RL) rainPos[j] += 2 * RL; else if (rainPos[j] > RL) rainPos[j] -= 2 * RL;
      if (rainPos[j + 1] < -RH) rainPos[j + 1] += 2 * RH; else if (rainPos[j + 1] > RH) rainPos[j + 1] -= 2 * RH;
      if (rainPos[j + 2] < -RL) rainPos[j + 2] += 2 * RL; else if (rainPos[j + 2] > RL) rainPos[j + 2] -= 2 * RL;
      const L = Math.min(30, 6 + Math.hypot(rvx, rvy, rvz) * 0.05), k = L / (Math.hypot(rvx, rvy, rvz) || 1), q = i * 6;
      rainSeg[q] = rainPos[j]; rainSeg[q + 1] = rainPos[j + 1]; rainSeg[q + 2] = rainPos[j + 2];
      rainSeg[q + 3] = rainPos[j] + rvx * k; rainSeg[q + 4] = rainPos[j + 1] + rvy * k * 0.0 + (P.vel.y + fall) * k * 0 + (fall + P.vel.y) * k; rainSeg[q + 5] = rainPos[j + 2] + rvz * k;
    }
    rainGeo.attributes.position.needsUpdate = true; rain.position.copy(camera.position);
  }
  function updateSnow(dt) {
    snowVel.copy(P.vel); const a = flakeGeo.attributes.position.array;
    const sb = Math.max(stormK, wx.storm); flakes.material.size = 1.3 + wx.storm * 0.9 + wx.snow * 0.5; flakes.material.opacity = Math.min(1, flakes.material.opacity * (1 + wx.storm * 0.4 + wx.snow * 0.2));
    let wx_ = 6 + sb * 170, wy = -16 - sb * 25, wz = 3 + sb * 60;
    if (snowFreeze > 0) { snowFreeze -= dt; wx_ = wy = wz = 0; snowVel.set(0, 0, 0); }
    for (let i = 0; i < FLK; i++) {
      const j = i * 3;
      a[j] -= (snowVel.x - wx_) * dt; a[j + 1] -= (snowVel.y - wy) * dt; a[j + 2] -= (snowVel.z - wz) * dt;
      if (a[j] < -FL) a[j] += 2 * FL; else if (a[j] > FL) a[j] -= 2 * FL;
      if (a[j + 1] < -FH) a[j + 1] += 2 * FH; else if (a[j + 1] > FH) a[j + 1] -= 2 * FH;
      if (a[j + 2] < -FL) a[j + 2] += 2 * FL; else if (a[j + 2] > FL) a[j + 2] -= 2 * FL;
    }
    flakeGeo.attributes.position.needsUpdate = true;
    flakes.position.copy(camera.position);
    nearWxTick(dt, camera.position, snowFreeze > 0 ? _zv : snowVel, !flakes.visible);
  }

  /* ================= HUD ================= */
  const _zv = new THREE.Vector3(), _wxBl = new THREE.Color(0x737d87), _wxFg = new THREE.Color(0xb8bcbf), _wxFgN = new THREE.Color(0x353b44), _wxRn = new THREE.Color(0x4a5560);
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
    const o = objective(); if (!o) return null;
    return { pos: o.pos, d: Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z), label: o.label, hint: o.hint };
  }
  let hudT = 0;
  function updateHUD(dt, danger) {
    hudT -= dt;
    const wp = waypoint();
    if (wp) { const ok = place($('wp'), wp.pos, true); $('wp').querySelector('span').textContent = wp.label + ' ' + (wp.d / 1000).toFixed(1) + 'km'; $('wp').style.opacity = ok ? 0.55 : 1; }
    else $('wp').style.display = 'none';
    // Visier
    const sight = $('sight'), bsight = $('bsight');
    sight.style.display = 'none'; bsight.style.display = 'none';
    $('cross').style.display = spec().gun && spec().gun.turret && mode === 'flying' && !(cockpit && spec().heliCam) ? 'block' : 'none';
    if (mode === 'flying') {
      if (spec().gun && !spec().gun.turret) { const t = _p.copy(P.pos).addScaledVector(forward(new THREE.Vector3()), 900); place(sight, t.clone(), false); }
      if (spec().bombs && !P.onGround) {
        const fw = forward(new THREE.Vector3()), vx = fw.x * P.speed, vz = fw.z * P.speed, vy = fw.y * P.speed;
        let ix = P.pos.x, iz = P.pos.z, ih = World.heightAt(ix, iz);
        for (let k = 0; k < 2; k++) {
          const dy = Math.max(0, P.pos.y - 3 - ih);
          const t = (vy + Math.sqrt(vy * vy + 2 * GB * dy)) / GB;
          ix = P.pos.x + vx * t; iz = P.pos.z + vz * t; ih = World.heightAt(ix, iz);
        }
        place(bsight, new THREE.Vector3(ix, ih, iz), false);
      }
    }
    document.body.classList.toggle('cmLock', !!cm.locked && mode === 'flying');
    const lb = $('lockBox');
    if (hl.tgt && mode === 'flying') {
      if (place(lb, hl.tgt.pos, false)) {
        const k = hl.locked ? 0 : 1 - Math.min(1, hl.t / LOCK_T), sz = Math.round(30 + 46 * k);
        lb.firstChild.style.cssText = 'left:' + (-sz / 2) + 'px;top:' + (-sz / 2) + 'px;width:' + sz + 'px;height:' + sz + 'px';
        lb.classList.toggle('lk', hl.locked);
        lb.lastChild.textContent = hl.locked ? 'LOCKED · R' : hl.tgt.label;
      }
    } else lb.style.display = 'none';
    const camOn = cockpit && mode === 'flying', tgtOn = camOn && !!(spec().laser || spec().gunship || spec().heliCam || spec().camgun || spec().speer);
    $('camOv').classList.toggle('hidden', !camOn); $('camOv').classList.toggle('tgt', tgtOn);
    canvas.classList.toggle('cam', camOn && !tgtOn); canvas.classList.toggle('tgt', tgtOn);
    if (laser.dot) { laser.dot.visible = laser.on && tgtOn; if (laser.on) laser.dot.position.copy(laser.pt).add(new THREE.Vector3(0, 1.5, 0)); }
    if (tgtOn) { sight.style.display = 'none'; bsight.style.display = 'none'; }
    if (camOn) {
      const secs = Math.floor(T), ts = String(Math.floor(secs / 3600)).padStart(2, '0') + ':' + String(Math.floor(secs / 60) % 60).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
      $('camTL').textContent = tgtOn ? (spec().gunship ? 'GUNSHIP · PORT SENSOR · IR' : spec().camgun ? 'GONDOLA · 120 MM · IR' : spec().speer ? 'SPEER · DESIGNATOR · UPLINK' : spec().heliCam ? (P.key === 'blackhawk' ? 'FLIR · CHIN SENSOR · IR' : 'TADS · NOSE TURRET · IR') : 'TGT POD · BELLY · ZOOM 2×') : 'CAM 1 · ' + (spec().heli ? 'NOSE' : 'COCKPIT');
      $('camTR').innerHTML = '<i></i>REC ' + ts;
      let bl = 'ALT ' + Math.round(P.pos.y) + ' · SPD ' + Math.round(P.speed * 3) + ' · HDG ' + hdgOf(P.yaw);
      if (tgtOn && spec().gunship) {
        const rng = laser.on ? 'RANGE ' + (laser.pt.distanceTo(P.pos) / 1000).toFixed(2) + ' KM' : 'NO RETURN';
        bl = rng + '<br>' + GS.map((w, i) => '<span class="gw' + (gsCd[i] > 0.15 ? ' rl' : '') + '">' + ['SPACE', 'R', 'B'][i] + ' ' + w.name + ' ' + P.ammo.gs[i] + '</span>').join(' · ') + '<br>' + bl;
      } else if (tgtOn && spec().camgun) {
        bl = (laser.on ? 'RANGE ' + (laser.pt.distanceTo(P.pos) / 1000).toFixed(2) + ' KM' : 'NO RETURN') + '<br><span class="gw' + (acCd > 0.15 ? ' rl' : '') + '">SPACE ' + AC.name + ' ' + P.ammo.ac + '</span>' + (spec().bombs ? ' · B BOMBS ' + P.ammo.bombs : '') + '<br>' + bl;
      } else if (tgtOn && spec().speer) {
        bl = (laser.on ? 'LASER ON · RANGE ' + (laser.pt.distanceTo(P.pos) / 1000).toFixed(2) + ' KM' : 'LASER · NO RETURN') + '<br>' + (speer.on ? '<span class="gw rl">SPEER · DESIGNATED · ' + Math.max(0, Math.ceil(SPEER.T - speer.t)) + '</span>' : P.ammo.speer ? '<span class="gw">SPACE · SPEER</span>' : 'SPEER · SPENT') + '<br>' + bl;
      } else if (tgtOn && spec().heliCam) {
        const inAir = missiles.filter((m) => m.laser).length;
        bl = (laser.on ? 'LASER ON · RANGE ' + (laser.pt.distanceTo(P.pos) / 1000).toFixed(2) + ' KM' : 'LASER · NO RETURN') + '<br>SPACE CANNON ' + P.ammo.cannon + (spec().missiles ? (spec().barrage ? ' · R BARRAGE ' : ' · R MISSILES ') + P.ammo.missiles + (inAir ? ' · ' + inAir + ' GUIDED' : '') : '') + ' · Q/E TURN<br>' + bl;
      } else if (tgtOn) {
        const inAir = bombs.filter((b) => b.guided).length;
        bl = (laser.on ? 'LASER ON · RANGE ' + (laser.pt.distanceTo(P.pos) / 1000).toFixed(2) + ' KM' : 'LASER · NO RETURN') + ' · BOMBS ' + P.ammo.bombs + (inAir ? ' · ' + inAir + ' GUIDED' : '') + '<br>' + bl;
      }
      $('camBL').innerHTML = bl;
    }
    if (hudT > 0) return; hudT = 0.1;
    const sp = spec();
    $('gSpeed').textContent = Math.round(P.speed * 3);
    $('gAlt').textContent = Math.round(P.pos.y);
    const hk = (T - hdgFx.t0) / hdgFx.dur, hoff = hk > 0 && hk < 1 ? Math.sin(Math.PI * hk) * hdgFx.amp : 0;
    const hdg = ((-P.yaw * 180 / Math.PI + hoff) % 360 + 360) % 360; $('gHdg').textContent = String(Math.round(hdg)).padStart(3, '0');
    $('gThr').style.height = (P.throttle * 100) + '%';
    $('gHull').textContent = Math.round(P.hp); $('gHull').style.color = P.hp < P.maxHp * 0.35 ? '#ff6a5a' : '';
    if (hudGlitch > 0) {
      $('gHdg').textContent = String(Math.floor(Math.random() * 360)).padStart(3, '0');
      $('gAlt').textContent = '-' + Math.floor(Math.random() * 999);
      $('gSpeed').textContent = Math.floor(Math.random() * 999);
    }
    let w = '';
    const sw = [];
    if (spec().gun) sw.push(spec().gun.name + ' ' + (spec().gun.beam ? '∞' : P.ammo.cannon));
    if (spec().missiles) sw.push((spec().barrage ? 'BARRAGE ×' + (spec().barN || 7) + (spec().barHoming ? ' HOMING ' : ' ') : spec().mslHoming ? 'HOMING MISSILES ' : 'MISSILES ') + P.ammo.missiles + (barrage.n ? ' · FIRING' : ''));
    if (spec().homing) sw.push('<span class="' + (hl.locked ? 'hLock' : '') + '">HOMING ' + P.ammo.homing + (hl.tgt ? (hl.locked ? ' · LOCKED · R' : ' · LOCKING…') + ' · ' + hl.tgt.label : P.ammo.homing ? ' · NO TARGET AHEAD' : '') + '</span>');
    if (spec().bombs) sw.push((spec().laser ? 'GUIDED BOMBS ' : 'BOMBS ') + P.ammo.bombs);
    if (spec().cruiseMsl) { const a = cruiseAim(); sw.push('CRUISE ' + P.ammo.cm + (cm.locked ? ' · LOCKED · SPACE' : cm.tgt ? ' · TGT ' + a.hdg + ' ' + (a.d / 1000).toFixed(1) + 'km' : P.ammo.cm ? ' · M: MARK' : '')); }
    if (spec().camgun) sw.push('GONDOLA 120MM ' + P.ammo.ac + ' (C)');
    if (spec().speer) sw.push(speer.on ? '<span class="cloakOn">SPEER ' + Math.max(0, Math.ceil(SPEER.T - speer.t)) + '</span>' : 'SPEER ' + (P.ammo.speer ? '1' : '—') + ' (C, Space)');
    if (spec().gunners) sw.push((spec().gunnerName || 'GUNNERS').toUpperCase() + ' ×' + spec().gunners);
    if (spec().cloak && !spec().shadow) sw.push('<span class="' + (P.cloak ? 'cloakOn' : '') + '">CLOAK (X) ' + (P.cloak ? 'ON' : 'OFF') + '</span>');
    ultHud(sw);
    if (eff(P.key).vtol) sw.push(P.vtol ? 'VTOL (K)' : P.wyDr ? 'DOGFIGHT (K) · LOAD ' + '▮'.repeat(Math.min(8, Math.round((P.wyStress || 0) / 2 * 8))) + '▯'.repeat(Math.max(0, 8 - Math.round((P.wyStress || 0) / 2 * 8))) : 'K: DOGFIGHT (fast) · VTOL (slow)');
    if (spec().gunship) sw.push(cockpit ? '25MM ' + P.ammo.gs[0] + ' · 40MM ' + P.ammo.gs[1] + ' · 105MM ' + P.ammo.gs[2] : 'GUNS: CAMERA (C)');
    w = sw.join('<br>');
    w += (w ? '<br>' : '') + 'FLARES ' + P.flares + (P.flareCd > 0 ? ' (' + Math.ceil(P.flareCd) + 's)' : '');
    if (spec().airship) {
      const err = Math.round(auto.alt - P.pos.y);
      w += '<br><span class="ap' + (P.onGround ? ' off' : auto.manual || auto.turning ? ' man' : Math.abs(err) > 4 ? ' corr' : '') + '">AUTOPILOT ' +
        (P.onGround ? 'STANDBY' : auto.manual || auto.turning ? 'MANUAL' : 'HOLD ' + Math.round(auto.alt) + 'm · ' + hdgOf(auto.yaw) + (Math.abs(err) > 4 ? (err > 0 ? ' ▲' : ' ▼') : '')) + '</span>';
    }
    $('weapons').innerHTML = w;
    // Auftrag
    let mb = '<b>NO CONTRACT</b><br>Land to open the menu.';
    if (mission) {
      const mv = mission.mv;
      mb = '<b style="color:' + mv.col + '">' + mv.name.toUpperCase() + '</b> → ' + mission.dest.name + '<br>';
      if (mission.total) mb += (mission.mv.sos ? 'Down: ' : 'Positions: ') + (mission.total - targetsLeft()) + '/' + mission.total + '<br>';
      if (wp) mb += (wp.d / 1000).toFixed(1) + ' km · ' + wp.hint;
    }
    if (hudGlitch > 0) mb = '<b>' + bagPick('gl', LINES.glitch) + '</b>';
    { let tb = $('tutBox'); if (!tb) { tb = document.createElement('div'); tb.id = 'tutBox'; document.getElementById('hud') ? document.getElementById('hud').appendChild(tb) : document.body.appendChild(tb); }
      const T = tutOn() && save.trk !== 0 && (!save.trk || save.trk.c === 'main') ? (typeof save.tut === 'object' ? save.tut : {}) : null, nx = T && TUT.find((q) => !T[q[0]]);
      tb.style.display = nx && mode !== 'docked' && !notes.open ? 'block' : 'none';
      if (nx) { const n = TUT.filter((q) => T[q[0]]).length, h = '<small>SETTLING IN · ' + (n + 1) + ' / ' + TUT.length + '</small>' + nx[1]; if (tb._h !== h) { tb._h = h; tb.innerHTML = h; } } }
    if (hudGlitch <= 0) { const th = tutOn() && (!save.trk || save.trk.c === 'main') ? '' : trkHtml(dt); if (th) mb = (mission ? mb : '') + th; }
    $('missionBox').innerHTML = mb;
    // Warnungen
    let warn = '';
    if (mode === 'flying') {
      if (gpws && gearOn('gpws')) warn = 'TERRAIN! PULL UP!';
      else if (borderK > 0.02) warn = 'STORM FRONT – TURN BACK';
      else if (danger > 0.55) warn = 'IT IS CLOSE';
      else if (cm.tgt && P.ammo.cm && !P.onGround) { const a = cruiseAim(); warn = cm.locked ? 'CRUISE LOCKED · SPACE TO FIRE' : cm.lock > 0 ? 'CRUISE LOCK ' + Math.max(1, Math.ceil(5 - cm.lock)) + '…' : a.d <= 500 ? 'CRUISE TARGET TOO CLOSE' : 'TURN TO ' + a.hdg + ' FOR CRUISE LOCK'; }
      else if (P.wyDr && P.wyStress > 1.6) warn = 'OVERSTRESS – EASE OFF';
      else if (P.speed < sp.stall && !P.onGround && !sp.heli) warn = 'STALL';
    }
    $('warn').textContent = warn;
    let hint = '';
    if (mode === 'flying' && P.onGround && spec().heli) hint = 'W: climb · S: descend · Mouse: turn · Wheel: forward thrust · A/D: sideways';
    else if (mode === 'flying' && P.onGround) {
      const near = World.nearestAirport(P.pos.x, P.pos.z, 700);
      if (near && P.throttle < 0.12 && !dockLock) hint = '';
      else if (P.speed < sp.takeoff) hint = 'Wheel up: throttle · from ' + Math.round(sp.takeoff * 3) + ' km/h W: nose up';
      else hint = 'Now W: nose up';
      if (near && dockLock === false && P.throttle > 0.05 && P.speed < 6) hint = 'Wheel down: brake / throttle to 0 to dock';
    }
    if (walk.on) {
      const s = walk.sit;
      hint = s ? (s.type === 'gun' ? 'Mouse: aim · Space / click: fire' + (s.gs !== undefined ? ' · ' + GS[s.gs].name + ' ' + P.ammo.gs[s.gs] : '') + ' · E: leave the gun' : 'E: get up') + ' · T: take the controls'
        : walk.ladder ? 'W / S: climb ' + (walk.ldir > 0 ? 'up / down' : 'down / up') : walk.near ? (walk.near.type === 'pilot' ? 'E / T: ' + walk.near.label.toLowerCase() : 'E: ' + walk.near.label + ' · T: take the controls') : 'WASD: walk · Shift: run · T: take the controls';
      if (!P.onGround && !s) hint = 'AUTOPILOT ' + Math.round(auto.alt) + ' M · ' + hint;
    } else if (mode === 'flying' && canDismount() && P.onGround && !hint) hint = 'T: leave the controls and walk around';
    if (foot.on && (plan.open || ui.open)) hint = '';
    else if (foot.on && rc.on) hint = 'W/S: drive · A/D: steer · V: camera · E: get out';
    else if (foot.on && foot.drive) hint = 'W/S: drive · A/D: steer · mouse: look · E: climb out';
    else if (foot.on) hint = (foot.near ? 'E: ' + foot.near.label + ' · ' : '') + 'WASD: walk · Shift: run · ' + (Math.hypot(foot.x - P.pos.x, foot.z - P.pos.z) < foot.pr + 6 ? 'O: climb aboard' : 'walk back to the aircraft to board');
    else if (canStepOut()) hint = (hint ? hint + ' · ' : '') + 'O: step outside';
    $('hint').textContent = hint;
    $('dot').style.display = foot.on || (walk.on && (!walk.sit || walk.sit.type === 'gun')) ? 'block' : 'none';
  }
  /* ----- topografische Karte ----- */
  const topo = {};
  function ensureTopo(key, R, N, ox, oz) {
    const fixed = key === 'full' || ox !== undefined;
    let t = topo[key];
    if (t && ox !== undefined && t.cx === ox && t.cz === oz && t.R === R) return t;
    if (t && ox === undefined && (fixed || Math.hypot(P.pos.x - t.cx, P.pos.z - t.cz) < R * 0.12)) return t;
    const cv = t ? t.cv : document.createElement('canvas'); cv.width = cv.height = N;
    const c = cv.getContext('2d'), img = c.createImageData(N, N), H = new Float32Array(N * N);
    const cx0 = ox !== undefined ? ox : fixed ? 0 : P.pos.x, cz0 = oz !== undefined ? oz : fixed ? 0 : P.pos.z, step = 2 * R / N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = World.mapHeight(cx0 - R + (i + 0.5) * step, cz0 - R + (j + 0.5) * step);
    const sea = (i, j) => H[j * N + i] < World.WATER_Y - 0.1;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, h = H[k], x = cx0 - R + (i + 0.5) * step, z = cz0 - R + (j + 0.5) * step;
      let r, g, b;
      const isSea = sea(i, j);
      if (isSea) { const st = x < World.coastX(z) ? World.biomeAt(x, z).storm : 0; r = 30 - st * 14; g = 100 - st * 55; b = 140 - st * 70; if (x > World.coastX(z)) { r = 44; g = 112; b = 150; } }
      else if (h <= 8.5) { r = 150; g = 170; b = 184; }
      else {
        const u = Math.min(1, (h - 8) / 950);
        r = 118 + u * 110; g = 128 + u * 102; b = 132 + u * 104;
        const bm = World.biomeAt(x, z);
        if (bm.forest > 0.3) { r *= 0.62; g *= 0.85; b *= 0.7; }
        if (bm.fog > 0.3) { r = r * 0.7 + 60; g = g * 0.7 + 66; b = b * 0.7 + 70; }
        if (bm.spires > 0.3) { r *= 0.8; g *= 0.8; b *= 0.85; }
        const band = Math.floor(h / 120), major = band % 4 === 0;
        const nb = (i < N - 1 && Math.floor(H[k + 1] / 120) !== band) || (j < N - 1 && Math.floor(H[k + N] / 120) !== band);
        if (nb) { const f = major ? 0.42 : 0.7; r *= f; g *= f; b *= f; }
        if ((i < N - 1 && sea(i + 1, j)) || (j < N - 1 && sea(i, j + 1))) { r = 250; g = 253; b = 255; }
      }
      const q = k * 4; img.data[q] = r; img.data[q + 1] = g; img.data[q + 2] = b; img.data[q + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    t = topo[key] = { cv, cx: cx0, cz: cz0, R };
    return t;
  }
  const mini = $('mini'), big = $('bigmap');
  function drawMap(cv, range, headingUp, circle) {
    const c = cv.getContext('2d'), W = cv.width, cx = W / 2, s = (W / 2) / range;
    c.clearRect(0, 0, W, W);
    c.save();
    if (circle) { c.beginPath(); c.arc(cx, cx, cx - 1, 0, 6.3); c.clip(); }
    c.fillStyle = 'rgba(18,28,38,.95)'; c.fillRect(0, 0, W, W);
    {
      const t = ensureTopo(circle ? 'mini' : 'big', circle ? 8800 : 20000, circle ? 110 : 220);
      c.save(); c.translate(cx, cx); if (headingUp) c.rotate(P.yaw); c.scale(s, s); c.imageSmoothingEnabled = false;
      c.globalAlpha = circle ? 0.85 : 1;
      c.drawImage(t.cv, t.cx - t.R - P.pos.x, t.cz - t.R - P.pos.z, 2 * t.R, 2 * t.R);
      c.globalAlpha = 1;
      const BD = World.BORDER;
      c.strokeStyle = 'rgba(255,90,70,.85)'; c.lineWidth = (circle ? 2 : 3) / s * (circle ? 1 : 1); c.setLineDash([60 / s * 4, 30 / s * 4]);
      c.strokeRect(-BD - P.pos.x, -BD - P.pos.z, 2 * BD, 2 * BD); c.setLineDash([]);
      if (!circle) {
        c.lineWidth = 2 / s; c.strokeStyle = 'rgba(230,240,250,.55)';
        for (const nm of Object.keys(World.BIOMES)) { const bz = World.BIOMES[nm]; c.beginPath(); c.arc(bz.x - P.pos.x, bz.z - P.pos.z, bz.r * 0.8, 0, 6.3); c.stroke(); }
      }
      c.restore();
    }
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const tf = (x, z) => {
      const dx = x - P.pos.x, dz = z - P.pos.z;
      return headingUp ? [cx + (dx * rx + dz * rz) * s, cx - (dx * fx + dz * fz) * s] : [cx + dx * s, cx + dz * s];
    };
    c.strokeStyle = 'rgba(159,182,201,.18)'; c.lineWidth = 1;
    for (let r = 1; r <= 3; r++) { c.beginPath(); c.arc(cx, cx, cx * r / 3, 0, 6.3); c.stroke(); }
    // Straßen, Siedlungen, Raffinerie und Entdecktes
    const R2 = range * 1.5;
    c.strokeStyle = 'rgba(215,200,170,.6)'; c.lineWidth = circle ? 1 : 1.5;
    for (const r of World.ROADS) {
      const a0 = r.pts[0], a1 = r.pts[r.pts.length - 1]; if (Math.min(Math.hypot(a0[0] - P.pos.x, a0[1] - P.pos.z), Math.hypot(a1[0] - P.pos.x, a1[1] - P.pos.z)) > R2 + 7000) continue;
      c.beginPath(); r.pts.forEach((q, i) => { if (i % 3 && i !== r.pts.length - 1) return; const [x, y] = tf(q[0], q[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    }
    for (const S of World.SETTLE) {
      if (Math.abs(S.x - P.pos.x) > R2 || Math.abs(S.z - P.pos.z) > R2 || !charted.set(S)) continue;
      const [x, y] = tf(S.x, S.z);
      if (S.kind === 'buried') { c.strokeStyle = S.survivors ? '#ffcf8a' : '#8a96a2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); c.stroke(); }
      else { c.fillStyle = S.kind === 'camp' ? '#e8a060' : '#ffcf8a'; c.beginPath(); c.arc(x, y, circle ? 2 : 3, 0, 6.3); c.fill(); }
    }
    if (charted.x('refinery')) { const RF = World.REFINERY, [x, y] = tf(RF.x, RF.z); c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(x, y, circle ? 3 : 5, 0, 6.3); c.fill(); }
    for (const q of World.POI) {
      if (q.kind === 'buoy' || !save.disc[q.kind === 'berg' ? 'berg:' + q.id : q.id] || Math.abs(q.x - P.pos.x) > R2 || Math.abs(q.z - P.pos.z) > R2) continue;
      const [x, y] = tf(q.x, q.z); c.fillStyle = q.kind === 'berg' || q.kind === 'shelf' ? '#e8f4ff' : q.kind === 'ghost' ? '#9fe8d8' : '#c09070';
      c.fillRect(x - 2, y - 2, 4, 4);
    }
    for (const ap of World.airportsNear(P.pos.x, P.pos.z, range * 1.5)) {
      if (ap.gone || !charted.ap(ap)) continue;
      const [x, y] = tf(ap.x, ap.z);
      c.fillStyle = mission && mission.dest.id === ap.id ? GREEN : '#cfe0ee';
      const sz = circle ? 4 : 6; c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      if (!circle) { c.font = '14px Courier New'; c.fillText(ap.name, x + 8, y + 4); }
    }

    {
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(90,170,220,.95)'; c.lineWidth = circle ? 1.5 : 2.5; c.beginPath();
      World.RIVER.pts.forEach((q, i) => { const [x, y] = tf(q.x, q.z); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
      c.strokeStyle = 'rgba(190,150,110,.9)'; c.lineWidth = circle ? 1 : 2; c.setLineDash([6, 4]); c.beginPath();
      World.TRACK.mapPts.forEach((q, i) => { const [x, y] = tf(q[0], q[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.setLineDash([]);
      const [qx, qy] = tf(World.Q.x, World.Q.z); c.fillStyle = '#b8b0a0'; c.fillRect(qx - 4, qy - 4, 8, 8);
      const D = World.RIVER.dam, [dx2, dy2] = tf(D.x, D.z); c.fillStyle = '#9ad0ee'; c.fillRect(dx2 - 5, dy2 - 2, 10, 4);
      if (!circle) { c.font = '13px Courier New'; c.fillStyle = '#d8d0c0'; c.fillText('QUARRY', qx + 8, qy + 4); c.fillStyle = '#b0dcf5'; c.fillText('DAM', dx2 + 8, dy2 + 4); }
    }
    {
      const [x, y] = tf(World.PLATFORM.x, World.PLATFORM.z);
      c.fillStyle = '#ff9a3a'; c.fillRect(x - 3, y - 3, 6, 6); c.fillRect(x - 1, y - 6, 2, 12);
      if (!circle) { c.font = '14px Courier New'; c.fillStyle = '#ffb860'; c.fillText('OIL PLATFORM', x + 8, y + 4); }
    }
    if (mission) {
      for (const t of mission.targets) if (t.alive) { const [x, y] = tf(t.pos.x, t.pos.z); c.fillStyle = '#ff4a3a'; c.fillRect(x - 2, y - 2, 4, 4); }
      drawRoute(c, tf, s, !circle);
    }
    if (cm.tgt) {
      const [x, y] = tf(cm.tgt.pos.x, cm.tgt.pos.z), r = circle ? 6 : 11;
      c.strokeStyle = '#ff7a4a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.moveTo(x - r * 1.6, y); c.lineTo(x + r * 1.6, y); c.moveTo(x, y - r * 1.6); c.lineTo(x, y + r * 1.6); c.stroke();
      if (!circle) { c.font = '13px Courier New'; c.fillStyle = '#ffb39a'; c.fillText('CRUISE TGT', x + 14, y - 8); }
    }
    if (cn.active && cn.phase !== 'quiet' && cn.dist < range * 1.3 && Math.random() < 0.8) { const [x, y] = tf(cn.pos.x, cn.pos.z); c.fillStyle = 'rgba(235,240,255,' + (0.35 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(x, y, circle ? 3 : 5, 0, 6.3); c.fill(); }
    if (cr.active && cr.dist < 2600 && Math.random() < 0.7) {
      const [x, y] = tf(cr.pos.x + (Math.random() - 0.5) * 500, cr.pos.z + (Math.random() - 0.5) * 500);
      c.fillStyle = 'rgba(255,60,50,' + (0.4 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(x, y, 8 + Math.random() * 8, 0, 6.3); c.fill();
    }
    c.restore();
    c.save(); c.translate(cx, cx); if (!headingUp) c.rotate(-P.yaw);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore();
  }

  /* ================= Hauptschleife ================= */
  /* GPU-Speicher aufräumen: Geometrien und Texturen, die nicht mehr in einer Szene hängen, werden freigegeben.
     Vorher blieben sie nach Gebietswechseln, Effekten und NPC-Wechseln im Grafikspeicher (Tausende pro Runde).
     Wird etwas davon später wieder gebraucht, lädt three.js es automatisch neu hoch. */
  const gpuGeo = new Set(), gpuTex = new Set();
  for (const [Pr, S] of [[THREE.BufferGeometry.prototype, gpuGeo], [THREE.Texture.prototype, gpuTex]]) {
    const add = Pr.addEventListener, disp = Pr.dispose;
    Pr.addEventListener = function (t, f) { if (t === 'dispose') S.add(this); return add.call(this, t, f); };
    Pr.dispose = function () { S.delete(this); return disp.call(this); }; }
  window.__gpuReset = () => { gpuGeo.clear(); gpuTex.clear(); };
  function gpuSweep() {
    const lg = new Set(), lt = new Set();
    const tx = (m) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) lt.add(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) lt.add(v); } };
    const vis = (o) => { if (o.geometry) lg.add(o.geometry); const m = o.material; if (m) { if (Array.isArray(m)) m.forEach(tx); else tx(m); } };
    for (const r of [scene, camera, hangar.scene, PV.sc, model && model.group]) if (r) r.traverse(vis);
    for (const sc of [scene, hangar.scene]) if (sc.background && sc.background.isTexture) lt.add(sc.background);
    let g = 0, t = 0;
    for (const q of gpuGeo) if (!lg.has(q)) { q.dispose(); g++; }
    for (const q of gpuTex) if (!lt.has(q)) { q.dispose(); t++; }
    return [g, t]; }
  // Leistungsanzeige (F3 oder Einstellungen): FPS, Frame-Zeit, Draw Calls, Dreiecke, Speicher
  const pm = { el: null, n: 0, t: 0, ms: 0, worst: 0 };
  function perfMon(now, ms) {
    if (!gfx.mon) { if (pm.el) pm.el.style.display = 'none'; return; }
    if (!pm.el) { pm.el = document.createElement('div'); pm.el.id = 'perfMon'; pm.el.style.cssText = 'position:fixed;left:6px;bottom:96px;z-index:60;pointer-events:none;background:rgba(0,0,0,.62);color:#cfe8c8;font:11px/1.35 "Courier New",monospace;padding:5px 7px;white-space:pre;border-radius:3px'; document.body.appendChild(pm.el); }
    pm.el.style.display = ''; pm.n++; pm.ms += ms; pm.worst = Math.max(pm.worst, ms);
    if (now - pm.t < 500) return; const I = renderer.info, M = performance.memory;
    pm.el.textContent = 'FPS ' + (pm.n * 1000 / (now - pm.t)).toFixed(0) + ' / ' + gfx.fps + '   ' + gfx.q.toUpperCase() + '\nframe ' + (pm.ms / pm.n).toFixed(1) + ' ms  (max ' + pm.worst.toFixed(0) + ')\ndraw calls ' + I.render.calls + '\ntriangles ' + (I.render.triangles / 1000).toFixed(0) + 'k\ngeometries ' + I.memory.geometries + '  textures ' + I.memory.textures + '\nshaders ' + I.programs.length + (M ? '\nJS heap ' + (M.usedJSHeapSize / 1048576).toFixed(0) + ' MB' : '');
    pm.n = 0; pm.ms = 0; pm.worst = 0; pm.t = now; }
  // FPS-Deckel: Bildwiederholraten über 60 Hz (144/240 Hz) ließen die GPU bisher dauerhaft am Anschlag laufen
  const lim = { prev: performance.now(), acc: 0, sweep: 0 };
  function frameGate(now) { const d = now - lim.prev; lim.prev = now; if (gfx.lost || document.hidden) { lim.acc = 0; return false; }
    const step = 1000 / gfx.fps; lim.acc += d; if (lim.acc < step - 0.5) return false; lim.acc = lim.acc > step * 3 ? 0 : lim.acc - step; return true; }
  document.addEventListener('visibilitychange', () => { if (!paused) Snd.pause(document.hidden); last = performance.now(); });
  let last = performance.now(), dangerSm = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!frameGate(now)) return;
    const w0 = performance.now();
    if (now - lim.sweep > 15000) { lim.sweep = now; try { gpuSweep(); } catch (e) { } }
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (paused || !started) dt = 0;
    T += dt;
    if (started) {
      let danger = 0;
      if (mapAim && (!showMap || mode !== 'flying')) { mapAim = false; $('bigmapWrap').classList.remove('aim'); }
      updateWalk(dt); updateFoot(dt);
      if (mode === 'flying') { updateFlight(dt); updateGear(dt); hangarCollide(); }
      else if (mode === 'docked') { P.pos.y = P.pos.y; for (const p of model.props) p.rotation.z += 2 * dt * engK; }
      { const q = engQ = mode === 'docked' ? (() => { const A = airCtxHere(); return !!(A && inHangar(A, P.pos.x, P.pos.z, 2)); })() : mode === 'flying' ? engineQuiet() : false; engK += ((q ? 0 : 1) - engK) * Math.min(1, dt * (q ? 0.9 : 2.5)); if (q && engK < 0.02) engK = 0; }
      { let k = 0; if (mode === 'flying' || mode === 'docked') { const A = airCtxHere(); if (A) { const x = foot.on ? foot.x : P.pos.x, z = foot.on ? foot.z : P.pos.z; if ((foot.on || P.onGround) && inHangar(A, x, z, 0)) k = 1; } } if (foot.on && (foot.roofIn || (!foot.A && foot.room))) k = 1; Snd.indoor(k); }   // drinnen: der Sturm heult draußen
      homeTick(dt); apDoorTick(dt); rewardsTick(dt); if (mode === 'flying' && !P.onGround) save.st.km += P.speed * dt / 1000;
      if (mode !== 'dead' || true) applyPlane();
      if (model.rotors) { const rf = (mode === 'flying' ? 0.5 + 0.5 * P.throttle : 0.15) * engK; for (const r of model.rotors) r.g.rotation[r.axis] += r.w * rf * dt; }
      if (model.turret && mode === 'flying') aimDir(new THREE.Vector3());
      if (mode === 'flying') { const hw = World.hitWhat(P.pos.x, P.pos.y, P.pos.z); if (hw && !(U.noclip > 0)) crash(hw); }
      updateWeapons(dt); updateFlak(dt);
      if (mode === 'flying') danger = updateCreature(dt);
      { const cd = updateShrieker(dt); if (cd > danger) danger = cd; }
      if (eat) danger = Math.max(danger, 0.9);
      dangerSm += (danger - dangerSm) * Math.min(1, 3 * dt);
      updateMission(dt); updateDiscover(dt);   // auch am Boden: Gerettete einsteigen lassen, Kisten fallen weiter
      // Ambiente
      if (mode === 'flying' && !P.onGround) {
        ambTimer -= dt;
        if (ambTimer <= 0) { ambTimer = 110 + Math.random() * 120; say(bagPick('radio', LINES.radio), 'RADIO', 5); }
        if (mission) { talkT -= dt; if (talkT <= 0) { talkT = 60 + Math.random() * 60; missionTalk(); } }
        if (danger < 0.25 && !eat) { evT -= dt; if (evT <= 0) { evT = 170 + Math.random() * 160; if (Math.random() < 0.75) directEvent(); } }
      }
      hudGlitch = Math.max(0, hudGlitch - dt); if (hand.t > 0) hand.t -= dt;
      updateSmile(dt); updateLights(dt); updatePhantom(dt); updateDev(dt); updateWatchtower(dt);
      gunKick = Math.max(0, gunKick - dt * 2.5);
      updateCamera(dt, dangerSm * dangerSm * 3.5 + stormK * stormK * 6 + gunKick * 1.2 + (speer.on ? Math.pow(speer.t / SPEER.T, 2) * 2.5 : 0) + (mode === 'flying' && !P.onGround ? 0.06 : 0));
      gunPose();
      World.update(foot.on ? foot.x : P.pos.x, foot.on ? foot.z : P.pos.z, T, false);
      updateSnow(dt); updateRain(dt);
      updateMsg(dt); chartTick(dt); notesTick(dt); coTick(dt); wdTick(dt); gunTick(dt); skullHome(); aaTick(dt); iceTick(dt); nsTick(dt); swTick(dt); crTick(dt); mtTick(dt); wxTick(dt); if (rc.g && rc.g.visible && !foot.on && Math.hypot(P.pos.x - rc.x, P.pos.z - rc.z) > 2500) { rc.g.visible = false; rc.on = false; }
      if (apNpc.ap && !foot.on) apNpcSync(null); if (vil.S && !foot.on) vilFree();
      // Atmosphäre
      const bm = World.biomeAt(P.pos.x, P.pos.z), bdist = Math.max(Math.abs(P.pos.x), Math.abs(P.pos.z));
      borderK = mode === 'flying' ? Math.max(0, Math.min(1, (bdist - (World.BORDER - 3000)) / 3000)) : 0;
      const stormL = mode === 'flying' ? Math.max(borderK, bm.storm * 0.85) : 0; stormK = Math.max(stormL, mode === 'flying' && !P.onGround && !foot.on ? wx.storm * 0.32 : 0);
      if (borderK > 0.05 && !stormWarned) { stormWarned = true; say('…storm front at the edge of the map. Whoever flies beyond it does not come back…', 'RADIO', 6); }
      if (borderK === 0) stormWarned = false;
      if (bdist > World.BORDER && mode === 'flying' && !eat) damagePlayer(15 * dt, 'storm'); else if (borderK > 0.5) damagePlayer(1.2 * borderK * dt, 'storm');
      if (hurt > 0) hurt = Math.max(0, hurt - dt * 1.2); if (grace > 0) grace -= dt;
      $('hurt').style.opacity = hurt;
      lightT -= dt;
      if (stormL > 0.15 && lightT <= 0) {
        lightT = 1.2 + Math.random() * 4 / (stormL + 0.3);
        $('flash').style.opacity = 0.85; setTimeout(() => { $('flash').style.opacity = 0; }, 90);
        setTimeout(() => { if (mode === 'flying') Snd.thunder(); }, 250 + Math.random() * 1400);
      }
      const dc = dayCycle(), dk = dc.k;
      _c1.copy(NIGHT.fogB).lerp(DAY.fogB, dk);
      scene.fog.color.copy(NIGHT.fog).lerp(DAY.fog, dk).lerp(new THREE.Color(0x2a1a1e), dangerSm * 0.55).lerp(_c1, bm.fog * 0.5).lerp(new THREE.Color(0x141820), stormK * 0.8).lerp(_wxBl, wx.storm * 0.8 * (0.4 + dk * 0.6)).lerp(_wxFg, wx.fog * 0.45 * dk).lerp(_wxFgN, wx.fog * 0.6 * (1 - dk)).lerp(_wxRn, wx.rain * 0.4).lerp(_wtDk, WT.dark * 0.88);
      World.setSnow(dk); hangarGlow(dk); hemi.color.copy(NIGHT.hemiS).lerp(DAY.hemiS, dk); hemi.groundColor.copy(NIGHT.hemiG).lerp(DAY.hemiG, dk); hemi.intensity = 1.0 + dk * 0.3; if (ed.on) { hemi.intensity += 0.9; hemi.groundColor.lerp(hemi.color, 0.6); }
      sun.color.copy(NIGHT.sun).lerp(DAY.sun, dk); sun.intensity = 0.5 + dk * 0.06; if (WT.dark > 0) { hemi.intensity *= 1 - WT.dark * 0.62; sun.intensity *= 1 - WT.dark * 0.75; }
      skyMat.uniforms.glow.value.copy(NIGHT.glow).lerp(DAY.glow, dk);
      flakes.material.color.setHex(0xffffff);   // fallender Schnee: immer weiß
      World.setGround((1 - dk) * (1 - WT.dark));   // Schnee bei Nacht: dunkel, aber als Schnee erkennbar; im Lampenlicht weiß
      scene.background.copy(scene.fog.color);
      const fogK = Math.max(bm.fog, bm.storm * 0.95, wx.fog * 0.9, wx.storm * 0.8, wx.rain * 0.35, wx.snow * 0.3);
      sky.position.copy(camera.position); skyMat.uniforms.hor.value.copy(scene.fog.color);
      skyMat.uniforms.top.value.copy(NIGHT.top).lerp(DAY.top, dk).lerp(scene.fog.color, Math.min(1, 0.1 + fogK * 0.7 + stormK * 0.8 + dangerSm * 0.5)); if (WT.dark > 0) skyMat.uniforms.top.value.lerp(_wtDk, WT.dark * 0.9);
      skyMat.uniforms.gk.value = Math.max(0, 1 - Math.max(fogK, stormK, dangerSm) * 1.2) * (0.45 + dk * 0.3);
      stars.position.copy(camera.position); stars.material.opacity = 0.85 * (1 - dk) * Math.max(0, 1 - Math.max(fogK, stormK) * 1.5);
      stars.visible = stars.material.opacity > 0.02;
      lamp.intensity = (mode === 'flying' || mode === 'docked' ? 1 : 0) * (lightsOn ? 1 : 0) * (3.2 - dk * 2.2);
      if (model) {
        const ff = forward(new THREE.Vector3());
        lamp.position.copy(P.pos).addScaledVector(ff, model.radius * 0.8);
        lamp.target.position.copy(lamp.position).addScaledVector(ff, 120).add(new THREE.Vector3(0, -22, 0));
      }
      if (foot.on) {   // zu Fuß: Handlampe, weicher Kegel aus Kopfhöhe
        const cd = camera.getWorldDirection(new THREE.Vector3());
        lamp.intensity = foot.room ? 0.5 : 1.4 + (1 - dk) * 0.4; lamp.position.copy(camera.position).add(new THREE.Vector3(0.25, -0.3, 0));
        lamp.target.position.copy(camera.position).addScaledVector(cd, 30);
      }
      updateClock(dc);
      scene.fog.far = Math.max(330 - dk * 120, (2500 - dangerSm * 900) * (1 - fogK * 0.85) * (1 - borderK * 0.8) * (1 - dk * 0.9));
      scene.fog.far *= 1 + 0.035 * Math.sin(T * 0.31) + 0.015 * Math.sin(T * 0.83);
      if (wx.fog + wx.storm > 0.01) scene.fog.far = Math.max(70 + 40 * (1 - wx.storm), scene.fog.far * (1 - wx.fog * (0.55 + 0.3 * (1 - dk))) * (1 - wx.storm * 0.6)) * (1 + wx.storm * 0.06 * Math.sin(T * 1.7));
      { const qk = World.quarryK(P.pos.x, P.pos.z); if (qk > 0) scene.fog.far += (Math.max(scene.fog.far, 9500 * (1 - dk * 0.55)) - scene.fog.far) * qk; }
      { const far = 9000 + 6000 * World.quarryK(P.pos.x, P.pos.z); if (Math.abs(camera.far - far) > 50) { camera.far = far; camera.updateProjectionMatrix(); } }   // Sichtweite für den riesigen Steinbruch   // klare Luft über dem Steinbruch
      scene.fog.near = (150 - Math.max(fogK * 0.9, stormK * 0.6) * 135) * (1 - dk * 0.92) * (1 - Math.max(wx.fog, wx.storm) * 0.9);
      if (ed.on && ui.open) { scene.fog.near = Math.max(scene.fog.near, ed.D * 0.9); scene.fog.far = Math.max(scene.fog.far, ed.D * 2.6 + 200); }
      if (WT.black > 0.01) { const k = WT.black; scene.fog.far += (55 - scene.fog.far) * k; scene.fog.near *= 1 - k; scene.fog.color.lerp(_wtBk, k); scene.background.copy(scene.fog.color); skyMat.uniforms.hor.value.copy(scene.fog.color); skyMat.uniforms.top.value.lerp(_wtBk, k); hemi.intensity *= 1 - k * 0.9; sun.intensity *= 1 - k * 0.95; }
      if (ui.open && ui.o && ui.o.bird && ui.cam) { const hh = ui.cam.y - (homeAp() ? homeAp().h : 0); scene.fog.near = Math.max(scene.fog.near, hh * 0.9); scene.fog.far = Math.max(scene.fog.far, hh * 2.6 + 300); }   // Lageplan: klare Sicht von oben
      cnApplyDark();
      $('vignette').style.background = 'radial-gradient(ellipse at center,rgba(0,0,0,0) ' + Math.round(45 - dangerSm * 30) + '%,rgba(' + Math.round(28 + dangerSm * 80) + ',' + Math.round(18 - dangerSm * 6) + ',12,' + (0.5 + dangerSm * 0.45) + ') 100%)';
      Snd.update({ type: spec().airship ? 'prop' : spec().heli && !spec().vtol ? 'heli' : P.key === 'cessna' ? 'wren' : ['prop', 'biplane', 'courier', 'ju52', 'v280'].includes(P.key) ? 'prop' : P.key === 'bomber' || P.key === 'gunship' ? 'bomber' : 'jet', throttle: P.throttle, speed: P.speed, maxSpeed: spec().maxSpeed, flying: !P.onGround, active: mode === 'flying' && !engQ && engK > 0.15, throttle: P.throttle * engK, danger: dangerSm, storm: Math.max(stormK, wx.storm * 0.75 * (foot.room ? 0.4 : 1)), rain: rainK, gpws: gpws && mode === 'flying' && gearOn('gpws') });
      updateHUD(dt, dangerSm);
      $('radar').style.display = gearOn('radar') ? '' : 'none'; $('horizon').style.display = gearOn('horizon') ? '' : 'none';
      if (gearOn('radar')) { updateRadar(dt); drawRadar(); }
      if (gearOn('horizon')) drawHorizon();
      fullT += dt; if (fullT > 0.4 && !$('fullmapWrap').classList.contains('hidden')) { drawFull(); fullT = 0; }
      if (showMap) drawMap(big, 18000, false, false);
      drawMap(mini, 7000, true, true);
    }
    if (hangarActive()) { hangarFrame(dt); renderer.render(hangar.scene, hangar.cam); }
    else if (started && !(ui.open && ui.o && ui.o.full)) { cnPlaceScare(); planPlace(); if (window.__camHook) window.__camHook(camera, scene); renderer.render(scene, camera); }
    perfMon(now, performance.now() - w0);
  }

  /* ================= Start ================= */
  // Friedensmodus: nichts Feindliches erscheint (Shrieker, Mimics, Flak, Kampfaufträge). Der Engel kommt trotzdem; er ist nicht böse.
  const peaceLabel = () => { $('btnPeace').textContent = save.peaceful ? 'ON' : 'OFF'; };
  peaceLabel();
  $('btnPeace').onclick = () => { save.peaceful = !save.peaceful; persist(); peaceLabel(); if (save.peaceful) { cnEnd('reset'); clearFlak(); } };
  const PROLOGUE = [
    ['SEVEN YEARS AGO', 3200, 'h'],
    ['Seven years ago, the Cold Veil reached the Republic of Nordmark.', 5200],
    ['Within days, eight in ten of its people were dead.', 4800],
    ['The country sank into a winter that was never meant to end.', 5000],
    ['In a last act of retaliation, the government of Nordmark released what was left of its nuclear arsenal, and brought the nation of Gradland to a violent end.', 7200],
    ['That ended the war.', 3800],
    ['Seven years have passed since then.', 4600]
  ];
  let prol = null;
  function prologue(done) {
    let el = $('prologue'); if (!el) { el = document.createElement('div'); el.id = 'prologue'; document.body.appendChild(el); }
    el.innerHTML = '<div class="pl"></div><div class="skip">click or Space to skip</div>'; el.style.display = 'block'; el.style.opacity = 1;
    const ln = el.querySelector('.pl'); Snd.deathWind(true); Snd.gameDuck(true);
    let i = -1, tm = 0;
    const finish = () => { if (!prol) return; clearTimeout(tm); window.removeEventListener('keydown', key, true); el.removeEventListener('click', finish); prol = null; save.prologue = 1; persist();
      ln.style.opacity = 0; el.style.transition = 'opacity 2.6s'; el.style.opacity = 0; Snd.deathWind(false); Snd.gameDuck(false); done(); setTimeout(() => { el.style.display = 'none'; el.style.transition = ''; }, 2700); };
    const key = (e) => { if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(); } };
    const next = () => { i++; if (i >= PROLOGUE.length) { tm = setTimeout(finish, 600); return; }
      const [t, d, cl] = PROLOGUE[i]; ln.style.opacity = 0;
      tm = setTimeout(() => { ln.className = 'pl' + (cl ? ' ' + cl : ''); ln.textContent = t; ln.style.opacity = 1; tm = setTimeout(next, d); }, i ? 1400 : 2600); };
    prol = { finish }; window.addEventListener('keydown', key, true); el.addEventListener('click', finish); next();
  }
  $('btnStart').onclick = () => {
    Snd.init(); Snd.click();
    $('title').classList.add('hidden');
    if (started || prol) return;
    if (!save.prologue && !DEVM) { prologue(() => $('btnStart').onclick()); return; }
    started = true;
    setPlane(save.plane in PLANES && save.owned[save.plane] ? save.plane : 'cessna');
    // Start zu Hause: im Haupthangar von Lantern Field, zu Fuß neben dem Flugzeug
    const hap = homeAp(), ap = hap || World.airportInCell(0, 0);
    lastDock = ap; placeAtAirport(ap);
    World.update(P.pos.x, P.pos.z, 0, true);
    $('hud').classList.remove('hidden');
    updateCoins();
    const A = hap && apCtx(hap);
    if (A) { mode = 'flying'; homePlacePlane(); const first = !save.woke; parkInHangar(A, first); save.woke = 1; if (first) { wxSet('blizzard', 420); wx.storm = 1; wx.fog = 0.55; wx.said = 'blizzard'; if (!save.fl) save.fl = 1; if (!save.tut) save.tut = {}; } persist();
      if (first) { setTimeout(() => say('You wake up in your own hangar, under a blanket you do not remember pulling up. The heater hums. Outside, a blizzard is shaking the doors.', '', 7), 1800); setTimeout(() => say('Your hangar. Your airfield. Bought with every coin you saved in years of flying for other people. The first contracts are on the desk.', '', 7), 9500); }
      else setTimeout(() => say('Lantern Field. Home. The board by the door has contracts; the runway is outside.', 'HOME', 6), 900); return; }
    mode = 'docked'; dock(ap);
    menuNote = ap.name + '. Contracts are posted on the board. Nobody stays out in the fog for long.'; renderMenu();
    setTimeout(() => say('Tower ' + ap.name + ': hold your course. And do not look back for too long.', 'RADIO', 6), 800);
  };
  { let go = null; const want = (m) => { Snd.click(); if (m === GMODE) { go(); return; } try { localStorage.setItem('flewby.mode', m); sessionStorage.setItem('flewby.go', '1'); } catch (e) { } location.reload(); };
    // Hauptmenü: PLAY (weiter / neues Spiel), DEV MODE, Einstellungen, Steuerung, neu anfangen
    const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, regS = rd('flewby.save.reg'), devS = rd('flewby.save');
    const hasReg = !!(regS && (regS.woke || regS.prologue)), nOwn = (q) => q && q.owned ? Object.keys(q.owned).filter((k) => q.owned[k]).length : 0;
    const bd = document.createElement('button'); bd.id = 'btnDev'; bd.className = 'mmi'; bd.innerHTML = 'DEV MODE<small>test menu · map teleport · no cutscenes · own save</small>';
    $('btnStart').innerHTML = (hasReg ? 'CONTINUE' : 'NEW GAME') + '<small>' + (hasReg ? (regS.coins | 0) + ' coins · ' + nOwn(regS) + ' aircraft' : 'the story starts with a prologue') + '</small>'; $('btnStart').insertAdjacentElement('afterend', bd);
    if (!hasReg) $('btnFresh').style.display = 'none';
    $('mmFoot').innerHTML = 'last played: ' + (DEVM ? 'dev mode' : 'regular') + '<br>build ' + ((document.querySelector('script[src*="game.js"]') || {}).src || '').split('v=')[1];
    $('mmSaveInfo').textContent = 'Regular: ' + (hasReg ? (regS.coins | 0) + ' coins, ' + nOwn(regS) + ' aircraft' : 'no save yet') + ' · Dev: ' + (devS ? (devS.coins | 0) + ' coins' : 'no save yet') + '. Settings here belong to the ' + (DEVM ? 'dev' : 'regular') + ' save.';
    const musLab = () => { let on = true; try { on = localStorage.getItem('flewby_music') !== '0'; } catch (e) { } $('btnMus').textContent = on ? 'ON' : 'OFF'; }, invLab = () => { $('btnInv').textContent = save.invY ? 'ON' : 'OFF'; };
    musLab(); invLab();
    $('btnMus').onclick = () => { Snd.click(); Snd.toggleMusic(); musLab(); };
    $('btnInv').onclick = () => { Snd.click(); save.invY = !save.invY; invertY = !!save.invY; persist(); invLab(); };
    const gfxLab = () => { $('btnGfx').textContent = gfx.q.toUpperCase(); $('btnFps').textContent = gfx.fps; $('btnMon').textContent = gfx.mon ? 'ON' : 'OFF'; }; gfxLab();
    $('btnGfx').onclick = () => { Snd.click(); gfx.q = { low: 'medium', medium: 'high', high: 'low' }[gfx.q]; gfxSave(); resize(); gfxParticles(); gfxLab(); };
    $('btnFps').onclick = () => { Snd.click(); gfx.fps = gfx.fps === 60 ? 30 : 60; gfxSave(); gfxLab(); };
    $('btnMon').onclick = () => { Snd.click(); gfx.mon = !gfx.mon; gfxSave(); gfxLab(); };
    window.__gfxLab = gfxLab;
    let cur = null; window.mmOpen = (id) => { for (const q of ['pSettings', 'pControls']) $(q).classList.toggle('hidden', q !== id); $('mmPanel').classList.toggle('hidden', !id); $('mmPanel').scrollTop = 0; cur = id; };
    $('btnSettings').onclick = () => { Snd.click(); mmOpen(cur === 'pSettings' ? null : 'pSettings'); };
    $('btnControls').onclick = () => { Snd.click(); mmOpen(cur === 'pControls' ? null : 'pControls'); };
    $('btnBack').onclick = () => { Snd.click(); mmOpen(null); };
    { let arm = 0, tm = null; const fr = $('btnFresh'), lab = () => { fr.innerHTML = arm ? 'CLICK AGAIN: DELETE THE REGULAR SAVE' : 'START OVER<small>deletes the regular save · dev save stays</small>'; fr.classList.toggle('arm', !!arm); }; lab();
      fr.onclick = () => { Snd.click(); if (!arm) { arm = 1; lab(); clearTimeout(tm); tm = setTimeout(() => { arm = 0; lab(); }, 3500); return; }
        try { if (!DEVM) wiped = true; localStorage.removeItem('flewby.save.reg'); localStorage.setItem('flewby.mode', 'reg'); } catch (e) { } location.reload(); }; }
    document.querySelectorAll('#mmList button').forEach((q) => q.addEventListener('mouseenter', () => document.querySelectorAll('#mmList .sel').forEach((o) => o.classList.remove('sel'))));
    // Tastatur: ↑ ↓ wählen, Enter bestätigen, Esc schließt das Panel
    window.addEventListener('keydown', (e) => { const t = $('title'); if (t.classList.contains('hidden') || prol) return;
      const items = [...document.querySelectorAll('#mmList button')].filter((q) => q.offsetParent), i = items.findIndex((q) => q.classList.contains('sel'));
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); items.forEach((q) => q.classList.remove('sel')); const n = (i + (e.code === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[i < 0 ? 0 : n].classList.add('sel'); try { Snd.click(); } catch (er) { } }
      else if (e.code === 'Enter' && i >= 0) { e.preventDefault(); e.stopPropagation(); items[i].click(); }
      else if (e.code === 'Escape' && cur) { e.preventDefault(); e.stopPropagation(); mmOpen(null); } }, true);
    go = $('btnStart').onclick; $('btnStart').onclick = () => (started || prol) ? go() : want('reg'); bd.onclick = () => (started || prol) ? go() : want('dev');
    let auto = false; try { auto = sessionStorage.getItem('flewby.go') === '1'; sessionStorage.removeItem('flewby.go'); } catch (e) { }
    if (auto) { const wake = () => { Snd.init(); window.removeEventListener('pointerdown', wake, true); window.removeEventListener('keydown', wake, true); }; window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true); setTimeout(() => go(), 300); }
    if (!DEVM) document.querySelectorAll('.mapHint').forEach((h) => { h.textContent = h.textContent.replace(' · click: teleport', ''); }); }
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
    if (gfx.lost || document.hidden || now - (titleLoop.t || 0) < 1000 / gfx.fps - 2) return; titleLoop.t = now;
    T += 1 / gfx.fps;
    const ap = World.airportInCell(0, 0), a = T * 0.05;
    camera.position.set(ap.x + Math.cos(a) * 520, ap.h + 90 + Math.sin(T * 0.3) * 20, ap.z + Math.sin(a) * 520);
    camera.lookAt(ap.x, ap.h + 30, ap.z);
    World.update(ap.x, ap.z, T, false);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(titleLoop);
  requestAnimationFrame(frame);
  window.World = World; window.__flewby = { gfx, gpuSweep, cvT: { rebTalk, towerTalk, elizTalk, marlowTalk }, get model() { return model; }, get apNpc() { return apNpc; }, tsPlay: (e) => tsPlay(e), dlgClose: () => dlgClose(), get vilH() { return vil.house; }, makeOffers, openMenu, get save() { return save; }, notes, tutHit, notesList, say, placeEvent, discBanner, get vil() { return vil; }, get apNpc() { return apNpc; }, get rare() { return rare; }, rareWhere, rentSpawn, rcEnter, get rc() { return rc; }, setPlane, get P() { return P; }, get foot() { return foot; }, get dev() { return dev; }, persist, GMODE, wx, wxSet, DEV, DEVX, cw, mt, crStart, mtStart, sw, swSave, swSpawn, swCands, swBone, nsGroups, nsSave, nsStart, nsTake, ns, fm, drawFull, notesOpen, notesList, chartTick, aa, aaSave, aaWake, aaDoor, aaOff, ice, iceSave, iceTalk, iceTap, iceSolved, wo, woStart, woSeat, ensureInner, callRing, callPeople, callRemote, get mission() { return mission; }, wd, wdSpawn, wdKill, wdTick, gun, gunDraw, bagAdd, bagOpen, bag, bagS, marlowGuns, footDeath, sq, sqSpawn, sqTick, sqSave, seerTalk, vil, vilTalk, vilTick, rc, rentSpawn, rcEnter, rcExit, apNpc, dlg, marlowTalk, dlgPick, npcMesh, say, voiceSay, coSave, coAct, coTick, coRun, openMenuAt: (ap, tab) => { menuTab = tab; foot.menu = true; mode = "docked"; openMenu(ap); }, sosStart, featherTake, explode, wtSpawn, wtEnd, WT, wtFire, wtShots, flakeCol: () => flakes.material.color.getHexString(), homeRebuild: () => homeRebuild(), openFleetBig, shopDo, shopItems, invItems, pkOf, get FLW() { return FLW; }, dropEff: (k) => { delete effCache[k]; }, U, ULT, ultApi: { ultTeleport, ultMeteor, ultCleanse, ultGhost, orbital, ultClone, ultVls, ultEscort, ultStrike, get missiles() { return missiles; }, get booms() { return booms; } }, fitsMain, zoneEdges, wallTest, planeRects, parkRes, callPlane, camera, openShop, openInv, wallMap, wallEdgeAt, wallXf, wallTest, homeWallBuild, get rooms() { return home.rooms; }, edSetTool, edWallAt, SH, PV, edSell, edBtn, uiClose, parkLayout, openEditor, ed, layOf, zonePos, homeLayBuild, placeCtx, placeTest, edClick, homeSave, get zspots() { return home.zspots; }, stepFoot(n, dt) { for (let i = 0; i < n; i++) { updateFoot(dt || 1 / 60); if (walk.on) updateWalk(dt || 1 / 60); } }, home, ui, uiKey, openSite, openFleet, openGarage, openTuning, callPlane, toRunway, exhibitAct, VEH, sitDown, sleepNow, homeSave, homeCfgSync, get walk() { return walk; }, enterWalk, exitWalk, floorAt, apL, apW, homeAct, homeAttach, homeRedo: (k) => homeDecor(k), landAtHome, enterCat, homeVehSwap, exitCat, homeDepthAt, plan, openPlanner, closePlanner, planKey, homeBuyItem, homeRebuild, homeDisplay, homePlacePlane, REWARDS, updateCat, enterFoot, parkInHangar: (ap) => parkInHangar(apCtx(ap)), planeDims, hangarOffers, apCtx, get menuHJ() { return menuHJ; }, get lastCrash() { return lastCrashWhy; }, renderer, scene, foot, setPlane, landAtSite, footKey, footAct, startMission, get keys() { return keys; }, get cn() { return cn; }, cnStart, cnEnd, cnFlare, cnDamage, get fp() { return fp; }, set fp(v) { fp = v; }, get crates() { return crates; }, makeOffers, objective, offerText, dropCrate, get mission() { return mission; }, setDay(v) { dayOverride = v; }, P, get gear() { return gear; }, cr, get mode() { return mode; }, PLANES, save, scene, camera, setPlane, dock, startMission, crash, embrace, evSmile, evLights, evPhantom, get eat() { return eat; }, set mode(v) { mode = v; }, camQuat, applyPlane, look, directEvent, damagePlayer, get mission() { return mission; }, eff,
    T: { walk, enterWalk, exitWalk, interact, ensureInner, get fp() { return fp; }, set fp(v) { fp = v; }, auto, hl, fireCruise, fireMissile, fireHoming, toggleCloak, setCruiseTarget, fireCannon, dropBomb, cm, missiles, bombs, bullets, barrage, keys, laser, gn, homingTarget, set cockpit(v) { cockpit = v; }, get cockpit() { return cockpit; }, undock, refill, fireSpeer, speer, refresh: refreshStats, devPick, devMenu, get dev() { return dev; } } };
})();
