'use strict';
/* FLEW BY – ending: the wreck of the aircraft that was flown, slowly covered by snow */
const Ending = (function () {
  const W = 320, H = 180, GROUND = 134, WL = 128, AX = 160;
  let out = null, low = null, lc = null, bg = null, wreck = null, frost = null;
  let topY = null, cap = null, drift = null, flakes = [], smoke = [], fire = [], raf = 0, t0 = 0, last = 0, running = false;
  let plane = 'prop', scene = 'wild', creature = false, marks = { ember: [0, 0], blink: [0, 0] }, lightsOut = [];

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function P(c, pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function L(c, x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function Q(c, x1, y1, cx, cy, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke(); }
  function O(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
  function G(c, x, y, a, fn) { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); }
  let seed = 1; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function groundBase(x) {
    if (scene === 'runway' || scene === 'mimic') return GROUND;
    if (scene === 'crater') { const d = (x - AX) / 120; return GROUND - 4 * Math.exp(-Math.pow((Math.abs(d) - 1) * 4, 2)) + 16 * Math.max(0, 1 - d * d); }   // Kraterschüssel mit Wall
    const k = Math.min(1, Math.abs(x - AX) / 150);
    return GROUND + (Math.sin(x * 0.021) * 3 + Math.sin(x * 0.057 + 1.3) * 1.5) * k;
  }
  const isSea = () => scene === 'water' || scene === 'shipmimic';

  /* ================= wrecks, one per aircraft (side view, nose left) ================= */
  const WRECKS = {
    prop(c) {           // Raider R-1: small low-wing propeller aircraft, olive with yellow trim
      const B = '#4f5b49', U = '#7f897c', D = '#262b30', Y = '#b8a64c', GL = '#6f8ea2';
      P(c, [38, -2, 46, -3, 80, -40, 73, -42], '#3e4839');                 // far wing, snapped upward
      P(c, [73, -42, 80, -40, 81, -38, 75, -39], U);
      G(c, -52, 1, -0.13, () => {
        P(c, [0, -9, 9, -13, 30, -15, 60, -12, 100, -7, 108, -6, 108, -2, 60, 0, 20, 2, 0, 1], B);
        P(c, [0, 1, 20, 2, 60, 0, 108, -2, 108, -3, 60, -2, 20, -1, 0, -1], U);
        P(c, [0, -9, 10, -12, 10, 2, 0, 1], '#3a433a');                     // cowling
        L(c, 12, -6, 100, -5, Y);
        P(c, [24, -15, 30, -21, 44, -21, 50, -15], GL); P(c, [33, -21, 39, -21, 36, -16], D);   // broken canopy
        L(c, 30, -21, 30, -15, D); L(c, 44, -21, 47, -15, D);
        P(c, [92, -7, 100, -23, 108, -23, 110, -6], B); P(c, [100, -23, 108, -23, 108, -20, 101, -20], '#d6dbde');
        P(c, [88, -8, 120, -10, 120, -7, 90, -5], '#46513f');
        O(c, 70, -6, 3, '#2d4a7a'); O(c, 70, -6, 1.3, '#d6dbde');
        O(c, -1, -4, 2, D);
        Q(c, -1, -4, -6, -10, -9, -19, '#55595e', 1.5); Q(c, -1, -4, -2, 2, -5, 7, '#55595e', 1.5);
      });
      P(c, [18, 0, 76, -2, 86, 3, 20, 4], '#46513f');                       // near wing crumpled in the snow
      return { ember: [-44, -6], blink: [52, -21] };
    },
    biplane(c) {        // Sparrow Dr-2: nosed over, tail in the air, torn fabric wings
      const F = '#ab9f78', T = '#c4b98e', R = '#8c2b2b', WD = '#5e4632', D = '#262b30';
      P(c, [-42, 0, 32, -2, 42, 3, -40, 4], F);                             // lower wing, flattened
      for (let x = -38; x < 38; x += 5) L(c, x, -1, x + 1, 3, '#8f845f');
      G(c, -36, 2, -0.52, () => {
        P(c, [0, -6, 10, -9, 70, -6, 82, -4, 82, -1, 10, 3, 0, 2], F);
        P(c, [0, -6, 10, -8, 10, 3, 0, 2], '#7f858b');                      // engine cowl
        P(c, [28, -8, 38, -8, 37, -5, 29, -5], D);                          // open cockpit
        P(c, [70, -6, 76, -19, 84, -18, 83, -2], R);                        // red rudder
        P(c, [66, -4, 92, -6, 92, -3, 68, -2], T);
        L(c, 14, 0, 20, 10, WD, 1); O(c, 20, 11, 3, D); O(c, 20, 11, 1, '#6a6f74');   // undercarriage sticking out
        L(c, -1, -2, -9, -11, WD, 2); L(c, -1, -2, 2, 6, WD, 2);           // splintered wooden propeller
      });
      P(c, [-30, -28, 36, -38, 40, -34, -26, -24], T);                      // upper wing, twisted
      P(c, [2, -32, 12, -34, 10, -30, 3, -29], '#3a3d40');                  // hole in the fabric
      for (let x = -26; x < 36; x += 5) L(c, x, -27 - (x + 26) * 0.15, x + 1, -24 - (x + 26) * 0.15, '#9d9270');
      L(c, -20, -26, -18, 0, WD, 1); L(c, 18, -33, 21, -16, WD, 1); L(c, 21, -12, 24, -1, WD, 1);   // struts, one broken
      L(c, -20, -26, 21, -1, '#4a4d50', 1);
      return { ember: [-30, -4], blink: [24, -32] };
    },
    jet(c) {            // Wraith PH-4: fuselage broken in two, swept fin, bubble canopy
      const B = '#7b838a', O2 = '#525e50', D = '#2b3035', GL = '#8fb0c4', R = '#9c2c2c';
      P(c, [-8, 0, 8, -2, 40, -36, 31, -37], '#6c747b');                    // swept wing standing up
      P(c, [12, -8, 24, -20, 30, -14, 18, -6], O2);
      G(c, -80, 0, 0.07, () => {
        P(c, [0, -3, 18, -8, 40, -11, 62, -12, 66, -8, 61, -5, 64, 0, 20, 0, 0, -2], B);
        P(c, [30, -9, 46, -10, 50, -5, 32, -4], O2);
        P(c, [22, -11, 28, -17, 42, -17, 48, -11], GL); L(c, 35, -17, 35, -11, D);
        P(c, [48, -9, 58, -10, 58, -3, 50, -3], D);                         // intake
        P(c, [61, -12, 66, -8, 61, -5, 64, 0, 66, 0, 68, -12], '#1e2226');  // torn edge
      });
      G(c, 8, 1, -0.14, () => {
        P(c, [0, -12, 70, -10, 80, -9, 80, -3, 0, 1, 3, -5], B);
        P(c, [10, -10, 30, -11, 34, -6, 14, -4], O2);
        P(c, [40, -11, 62, -38, 73, -38, 75, -10], B);
        P(c, [58, -33, 70, -35, 70, -32, 60, -30], R);
        O(c, 62, -18, 3, '#2d4a7a'); O(c, 62, -18, 1.2, '#cfd5da');
        P(c, [52, -4, 86, -2, 86, 0, 54, 0], O2);
        P(c, [78, -9, 84, -8, 84, -3, 78, -3], D); O(c, 83, -6, 2, '#141619');
        P(c, [0, -12, 2, -9, 0, -6, 2, -3, 0, 1, -1, 1, -1, -12], '#3a3f44');
      });
      return { ember: [-14, -6], blink: [80, -36] };
    },
    stealth(c) {        // Nighthawk N-117: black faceted body, gold canopy, V-tail, platypus exhaust
      const K = '#2c3239', K2 = '#3a414a', K3 = '#4a525b', D = '#0f1114', AU = '#8a7442';
      P(c, [-26, -3, 14, -5, -4, -26], '#22272d');                          // wing facet tipped upward
      L(c, -26, -3, -4, -26, K3); L(c, -4, -26, 14, -5, '#1a1e22');
      G(c, -70, 0, 0.02, () => {
        P(c, [0, -1, 22, -8, 40, -16, 48, -17, 64, -15, 110, -8, 124, -6, 124, -2, 0, 0], K);
        P(c, [22, -8, 40, -16, 46, -16, 30, -6], K3);                       // lit facet
        P(c, [64, -15, 110, -8, 96, -6, 60, -10], K2);
        L(c, 0, -1, 60, -4, '#1c2026'); L(c, 60, -4, 124, -3, '#1c2026'); L(c, 48, -17, 60, -4, '#1c2026');
        P(c, [30, -12, 38, -17, 48, -18, 53, -14, 44, -11], AU);            // faceted gold canopy
        L(c, 38, -17, 40, -12, D); L(c, 46, -18, 47, -12, D);
        P(c, [56, -12, 68, -12, 68, -6, 56, -6], D);                        // intake grille
        for (let x = 57; x < 68; x += 2) L(c, x, -12, x, -6, '#2a3036');
        P(c, [84, -9, 102, -32, 111, -32, 108, -8], K2); L(c, 102, -32, 84, -9, K3);   // remaining tail fin
        P(c, [110, -7, 128, -6, 126, -4, 128, -2, 110, -2], D);             // platypus exhaust
        for (let x = 112; x < 126; x += 3) L(c, x, -2, x + 1, -4, '#22272d');
      });
      G(c, 74, 1, 0.5, () => P(c, [0, 0, 16, -20, 24, -20, 24, 0], K2));     // snapped tail fin in the snow
      return { ember: [50, -6], blink: [34, -30] };
    },
    bomber(c) {         // Fortress B-17: glass nose, four radials, huge tail fin, star insignia
      const B = '#6e7666', U = '#949ca0', D = '#262b30', GL = '#8fb0c4', Y = '#b8973a';
      // wing with engines lying across the middle
      P(c, [-46, -1, 64, -4, 70, 1, -48, 2], B);
      for (const ex of [-34, -8, 22, 46]) {
        P(c, [ex, -12, ex + 14, -12, ex + 16, -2, ex, -2], '#59614f');
        O(c, ex, -7, 5, D); O(c, ex, -7, 3, '#3a3f44');
        L(c, ex - 1, -7, ex - 4, -19 + (ex & 3), '#4a4f54', 1.5); L(c, ex - 1, -7, ex - 9, -2, '#4a4f54', 1.5); L(c, ex - 1, -7, ex + 2, 3, '#4a4f54', 1.5);
      }
      // front section: glazed nose, cockpit, top turret
      G(c, -118, 2, 0.13, () => {
        P(c, [12, -15, 30, -19, 45, -21, 76, -21, 80, -14, 76, -8, 79, -2, 12, -2], B);
        P(c, [12, -4, 79, -2, 79, -4, 12, -6], U);
        P(c, [0, -4, 3, -12, 12, -15, 14, -2, 5, -1], GL);
        L(c, 6, -14, 6, -2, D); L(c, 2, -9, 13, -9, D);
        P(c, [30, -19, 36, -24, 48, -24, 50, -21], GL); L(c, 40, -24, 40, -20, D);
        O(c, 58, -21, 4, GL); P(c, [54, -21, 62, -21, 62, -20, 54, -20], B);
        L(c, 18, -10, 10, -8, D, 1);
        P(c, [76, -21, 80, -14, 76, -8, 79, -2, 83, -2, 82, -21], '#1d2125');
      });
      // rear fuselage with the giant fin
      G(c, 38, 0, -0.06, () => {
        P(c, [0, -20, 70, -16, 96, -11, 98, -6, 0, -1, 4, -10], B);
        P(c, [0, -3, 98, -6, 98, -7, 0, -5], U);
        P(c, [20, -19, 54, -30, 61, -50, 72, -55, 86, -53, 92, -12], B);
        L(c, 84, -52, 90, -13, '#555c51');
        P(c, [70, -38, 82, -40, 82, -36, 70, -34], Y);
        P(c, [68, -10, 112, -12, 112, -8, 70, -7], '#59614f');
        P(c, [94, -11, 100, -10, 100, -6, 94, -6], GL);                     // tail gunner
        P(c, [36, -15, 44, -15, 44, -10, 36, -10], D);                      // waist window
        P(c, [10, -12, 30, -12, 30, -9, 10, -9], '#d9dde0'); O(c, 20, -11, 5, '#2d4a7a');
        P(c, [17, -12, 23, -12, 20, -15], '#d9dde0'); P(c, [16, -11, 24, -11, 20, -8], '#d9dde0');
        P(c, [0, -20, 2, -16, 0, -12, 2, -8, 0, -4, 1, -1, -1, -1, -1, -20], '#3e443c');
      });
      O(c, -6, -1, 5, '#3b4046'); O(c, -6, -2, 3, GL);                     // ball turret, torn off
      return { ember: [-32, -9], blink: [112, -56] };
    },
    sr71(c) {           // Blackbird SR-71: long black body with chines, spiked nacelle, canted fins
      const K = '#16191e', K2 = '#2a3038', K3 = '#3a424b', GL = '#1d2c38', RD = '#a8241a';
      P(c, [-6, -2, 54, -3, 22, -22], '#1b1f24'); L(c, -6, -2, 22, -22, K3);   // delta wing section upright
      G(c, -132, 2, 0.09, () => {
        P(c, [0, -3, 30, -6, 50, -9, 72, -11, 76, -6, 73, -2, 30, -1, 0, -2], K);
        L(c, 6, -3, 72, -6, K3);                                            // chine
        P(c, [50, -9, 56, -14, 66, -14, 70, -11], GL); L(c, 56, -14, 66, -14, K3);
        P(c, [72, -11, 76, -6, 73, -2, 78, -2, 78, -11], '#0b0d10');
      });
      G(c, -50, 1, -0.03, () => {
        P(c, [0, -11, 130, -10, 140, -8, 140, -3, 0, -2], K);
        P(c, [36, -9, 150, -10, 162, -8, 162, -1, 36, -1], K2);              // engine nacelle
        P(c, [26, -5, 38, -9, 38, -1], K3);                                  // inlet spike
        L(c, 0, -8, 130, -8, K3);
        P(c, [112, -10, 126, -34, 134, -34, 138, -9], K2); L(c, 126, -34, 112, -10, K3);
        P(c, [70, -11, 90, -11, 90, -10, 70, -10], RD);                      // faded red marking
        P(c, [160, -8, 166, -7, 166, -2, 160, -1], '#0b0d10');
        P(c, [0, -11, 3, -6, 0, -2, -4, -7], '#0b0d10');
      });
      G(c, 128, 1, 0.42, () => P(c, [0, 0, 14, -22, 22, -22, 24, 0], K2));   // second fin, torn off
      return { ember: [112, -5], blink: [80, -32] };
    },
    huey(c) {           // Huey UH-1: rounded cabin, long thin boom, skids, two-blade rotor
      const B = '#525b49', D = '#22262a', GL = '#7da2b4', M = '#6c737a';
      L(c, -54, 2, 26, 2, D, 1.5); L(c, -40, 2, -38, -2, D); L(c, 10, 2, 8, -2, D);   // skids
      G(c, -56, 0, -0.04, () => {
        P(c, [0, -8, 4, -18, 14, -24, 48, -26, 62, -24, 64, -6, 52, -2, 6, -2], B);
        P(c, [2, -10, 6, -19, 16, -23, 22, -23, 18, -10], GL); L(c, 12, -23, 10, -10, D);
        P(c, [6, -7, 14, -7, 14, -4, 6, -4], GL);
        P(c, [28, -22, 44, -22, 44, -5, 28, -5], '#191c1f');                 // open door
        P(c, [48, -19, 56, -19, 56, -12, 48, -12], '#d8dcdf');                // white square, red cross
        P(c, [51, -18, 53, -18, 53, -13, 51, -13], '#9c2c2c'); P(c, [49, -16, 55, -16, 55, -15, 49, -15], '#9c2c2c');
        P(c, [34, -26, 62, -26, 64, -31, 38, -32], '#454d3f');               // engine housing
        L(c, 46, -32, 46, -37, M, 2);
        Q(c, 46, -37, 10, -34, -26, -4, '#3a3f44', 2);                       // blade drooping into the snow
        Q(c, 46, -37, 90, -46, 120, -30, '#3a3f44', 2);
        P(c, [62, -22, 106, -24, 106, -20, 62, -14], B);                     // tail boom
      });
      G(c, 54, 0, -0.32, () => {                                            // boom broken off, tail rotor
        P(c, [0, -6, 46, -9, 46, -6, 0, -2], B);
        P(c, [38, -8, 46, -24, 52, -24, 50, -6], B);
        L(c, 49, -18, 49, -30, D, 1.5); L(c, 43, -24, 55, -24, D, 1.5);
      });
      return { ember: [-4, -28], blink: [100, -33] };
    },
    tiger(c) {          // Tiger KH-9: slim attack helicopter, stepped tandem canopies, stub wings, four-blade rotor
      const B = '#434d40', U = '#343a33', D = '#202428', GL = '#5f8193';
      G(c, -62, 0, 0.05, () => {
        P(c, [0, -6, 8, -12, 58, -18, 70, -17, 82, -12, 82, -4, 10, -1, 2, -3], B);
        P(c, [2, -3, 82, -4, 82, -6, 10, -3], U);
        P(c, [14, -12, 20, -19, 30, -19, 33, -13], GL);                     // front canopy
        P(c, [33, -15, 39, -25, 51, -25, 53, -17], GL);                     // rear canopy (stepped)
        L(c, 25, -19, 25, -13, D); L(c, 45, -25, 45, -17, D);
        P(c, [6, -2, 14, -2, 14, 2, 6, 2], D); L(c, 6, 0, -6, 1, '#4a4f54', 1.5);   // chin cannon
        P(c, [40, -10, 66, -10, 68, -7, 40, -7], U);                        // stub wing
        P(c, [44, -7, 62, -7, 62, -3, 44, -3], D); for (const y of [-6, -4]) O(c, 44, y, 0.8, '#4a4f54');
        P(c, [54, -18, 66, -18, 66, -22, 56, -22], U);
        L(c, 58, -22, 58, -28, '#5d646b', 2);
        Q(c, 58, -28, 30, -40, 4, -46, '#2e3236', 2); Q(c, 58, -28, 96, -40, 118, -22, '#2e3236', 2);
        Q(c, 58, -28, 40, -12, 22, 4, '#2e3236', 2); L(c, 58, -28, 78, -4, '#2e3236', 2);
        P(c, [82, -12, 140, -14, 140, -10, 82, -5], B);                     // tail boom
        P(c, [130, -14, 140, -33, 146, -33, 146, -12], B);
        P(c, [120, -11, 138, -11, 138, -9, 120, -9], U); L(c, 121, -14, 121, -7, U, 1.5); L(c, 137, -14, 137, -7, U, 1.5);
      });
      return { ember: [-6, -20], blink: [82, -30] };
    },
    cessna(c) {         // Wren C-72: small high-wing single, flipped onto its back, struts sticking up
      const W = '#c9ced2', S = '#9aa1a6', BL = '#2d4a7a', D = '#262b30', GL = '#7f9fb2';
      G(c, -44, -1, 0.06, () => {
        P(c, [0, -3, 6, -10, 24, -12, 56, -9, 86, -6, 92, -5, 92, -2, 24, 0, 2, 0], W);
        P(c, [8, -5, 90, -4, 90, -3, 8, -3], BL);
        P(c, [20, -12, 26, -16, 42, -16, 46, -11], GL);                     // cabin glass, belly up
        P(c, [10, -2, 52, -1, 54, 3, 8, 3], S);                             // wing under the wreck
        L(c, 22, -11, 34, 2, S, 1.5); L(c, 30, -12, 40, 1, S, 1.5);          // struts
        L(c, 26, -12, 22, -20, D, 1.5); O(c, 21, -21, 2.4, D);               // main wheel in the air
        L(c, 40, -12, 44, -20, D, 1.5); O(c, 45, -21, 2.4, D);
        P(c, [80, -5, 92, -5, 96, 3, 84, 3], W); P(c, [86, -2, 92, -2, 95, 3, 88, 3], BL);   // fin, buried
        O(c, -1, -4, 2, D); L(c, -1, -4, -4, -14, '#55595e', 1.5); L(c, -1, -4, 2, 5, '#55595e', 1.5);
      });
      return { ember: [-44, -6], blink: [-16, -20] };
    },
    courier(c) {        // Courier T-8: regional turboprop, broken behind the wing, T-tail upright
      const W = '#c8ccd0', B = '#8b949b', T = '#46596c', D = '#262b30', GL = '#22303a';
      G(c, -132, 2, 0.08, () => {
        P(c, [0, -6, 6, -13, 16, -17, 100, -18, 104, -2, 10, -1, 2, -3], W);
        P(c, [2, -3, 104, -2, 104, -5, 10, -4], B);
        P(c, [8, -14, 14, -16, 18, -12, 10, -11], GL);
        for (let x = 28; x < 98; x += 7) P(c, [x, -13, x + 3, -13, x + 3, -10, x, -10], GL);
        L(c, 8, -8, 102, -8, T);
        P(c, [102, -18, 108, -16, 104, -12, 108, -8, 104, -2, 108, -2, 110, -18], '#1d2125');
      });
      P(c, [-34, -15, 46, -14, 50, -11, -36, -11], W);                       // high wing, sagging
      for (const ex of [-16, 30]) {
        P(c, [ex - 10, -14, ex + 10, -14, ex + 12, -5, ex - 8, -5], W); O(c, ex - 10, -10, 2.5, D);
        L(c, ex - 11, -10, ex - 15, -22, '#4a4f54', 1.4); L(c, ex - 11, -10, ex - 18, -4, '#4a4f54', 1.4); L(c, ex - 11, -10, ex - 10, 1, '#4a4f54', 1.4);
      }
      G(c, 46, 0, -0.1, () => {
        P(c, [0, -17, 70, -14, 90, -9, 92, -4, 0, -1, 3, -9], W);
        P(c, [0, -3, 92, -4, 92, -6, 0, -5], B); L(c, 2, -8, 90, -7, T);
        for (let x = 6; x < 40; x += 7) P(c, [x, -13, x + 3, -13, x + 3, -10, x, -10], GL);
        P(c, [64, -14, 78, -44, 88, -44, 90, -9], T);
        P(c, [64, -46, 102, -46, 102, -43, 66, -43], W);
        P(c, [0, -17, 2, -12, 0, -8, 2, -4, 0, -1, -2, -9], '#3e443c');
      });
      return { ember: [-30, -10], blink: [90, -46] };
    },
    galaxy(c) {         // Titan G-5: huge grey transport, cockpit hump, shoulder wing, T-tail, nose visor open
      const G1 = '#6a7279', G2 = '#59616a', D = '#23272b', GL = '#1a242c';
      c.save(); c.scale(0.78, 0.78);
      G(c, -150, 4, 0.05, () => {
        P(c, [6, -10, 14, -22, 30, -28, 66, -30, 140, -30, 142, -2, 12, -1], G1);
        P(c, [12, -4, 142, -2, 142, -6, 12, -7], G2);
        P(c, [20, -26, 26, -29, 34, -29, 34, -25], GL);
        P(c, [-4, -6, 8, -24, 14, -24, 10, -6], G2);                         // nose visor, raised
        for (let x = 48; x < 136; x += 8) P(c, [x, -24, x + 2, -24, x + 2, -22, x, -22], GL);
        P(c, [20, -5, 54, -5, 54, -1, 20, -1], D);
      });
      P(c, [-40, -30, 70, -28, 76, -24, -44, -25], G1);                      // wing on top of the fuselage
      for (const ex of [-30, 0, 34, 60]) { P(c, [ex - 9, -24, ex + 9, -24, ex + 9, -17, ex - 9, -17], G2); O(c, ex - 9, -20.5, 3.4, D); }
      G(c, 4, 2, -0.05, () => {
        P(c, [0, -30, 104, -26, 140, -16, 144, -6, 0, -2], G1);
        P(c, [0, -4, 144, -6, 144, -8, 0, -6], G2);
        P(c, [100, -26, 120, -74, 136, -74, 140, -16], G1);
        P(c, [108, -76, 156, -76, 156, -72, 110, -72], G1);
        L(c, 128, -73, 138, -18, G2);
        O(c, 60, -16, 5, '#2d4a7a'); O(c, 60, -16, 2.2, '#d6dbde');
        P(c, [0, -30, 3, -22, 0, -14, 3, -8, 0, -2, -2, -16], '#3a4046');
      });
      c.restore();
      return { ember: [-16, -17], blink: [117, -60] };
    },
    b2(c) {             // Shroud S-2: flying wing seen edge-on, broken in the middle, sawtooth trailing edge
      const K = '#2e3338', K2 = '#3d434a', D = '#121417', GL = '#0c1217';
      G(c, -120, 2, 0.06, () => {
        P(c, [0, -2, 30, -5, 70, -9, 92, -16, 104, -18, 116, -14, 118, -2], K);
        P(c, [90, -16, 96, -19, 104, -19, 100, -15], GL);                    // cockpit windows
        P(c, [74, -10, 86, -13, 88, -10, 76, -8], D);                         // intake
        P(c, [116, -14, 120, -12, 117, -9, 121, -6, 118, -2, 123, -2, 123, -15], '#0b0d10');
      });
      G(c, 6, 0, -0.07, () => {
        P(c, [0, -14, 14, -16, 40, -11, 80, -6, 128, -2, 0, -1], K);
        P(c, [10, -14, 28, -15, 30, -12, 12, -11], D);                        // second intake
        for (let x = 30; x < 120; x += 22) P(c, [x, -1, x + 11, -6, x + 22, -1], K2);   // sawtooth edge
        P(c, [0, -14, 3, -10, 0, -6, 3, -3, 0, -1, -3, -8], '#0b0d10');
      });
      return { ember: [0, -10], blink: [-26, -18] };
    },
    blackhawk(c) {      // Shade SH-60: faceted dark helicopter, rotor cover, angular tail with shrouded rotor
      const K = '#363b42', K2 = '#454b53', D = '#1b1e22', GL = '#1f2a33';
      L(c, -50, 2, -46, -5, D, 1.4); O(c, -46, 0, 2.5, D); O(c, 6, 1, 2.5, D);
      G(c, -66, 0, 0.04, () => {
        P(c, [0, -6, 10, -16, 22, -22, 70, -24, 80, -18, 84, -6, 12, -1], K);
        P(c, [10, -15, 22, -21, 28, -21, 24, -13, 12, -12], GL);              // flat tinted panels
        P(c, [30, -20, 36, -20, 36, -15, 30, -15], GL);
        P(c, [42, -21, 62, -21, 62, -5, 42, -5], D);                          // door, slid open
        L(c, 52, -14, 40, -10, '#4a4f54', 1.5);                               // door gun
        P(c, [40, -24, 76, -24, 74, -30, 44, -31], K2);                       // engine fairing
        P(c, [50, -31, 66, -31, 64, -34, 52, -34], K2);                       // rotor hub cover
        Q(c, 58, -34, 24, -36, -8, -12, '#2a2e33', 2); Q(c, 58, -34, 100, -46, 122, -30, '#2a2e33', 2);
        L(c, 58, -34, 74, -6, '#2a2e33', 2);
        P(c, [80, -18, 120, -18, 120, -14, 82, -8], K);
      });
      G(c, 54, 0, -0.28, () => {                                             // tail broken off, swept pylon
        P(c, [0, -6, 40, -8, 40, -5, 0, -2], K);
        P(c, [32, -8, 44, -30, 52, -30, 46, -6], K);
        O(c, 46, -18, 5, K2); O(c, 46, -18, 3, D);
      });
      return { ember: [-10, -26], blink: [98, -40] };
    },
    gunship(c) {        // Warden GS-13: four-engine gunship, broken fuselage, upswept tail, guns along the left side
      const B = '#4a5156', U = '#3c4247', D = '#202428', GL = '#1a242c';
      G(c, -140, 3, 0.07, () => {
        P(c, [0, -9, 4, -18, 14, -24, 26, -26, 104, -26, 106, -2, 12, -1, 2, -4], B);
        P(c, [2, -4, 106, -2, 106, -5, 12, -5], U);
        P(c, [10, -20, 16, -23, 26, -23, 26, -19, 12, -18], GL);
        P(c, [6, -8, 14, -8, 14, -3, 6, -3], '#2a2f34');                    // sensor ball under the nose
        for (const [x, l, t] of [[38, 12, 1], [72, 14, 2]]) { P(c, [x, -13, x + 6, -13, x + 6, -9, x, -9], D); L(c, x + 3, -11, x + 3 - l, -12 + t, D, t + 0.5); }
        P(c, [30, -6, 74, -6, 76, 0, 28, 0], U);                            // gear sponson
        P(c, [104, -26, 108, -18, 104, -12, 108, -6, 104, -2, 110, -2, 110, -26], '#1d2125');
      });
      P(c, [-52, -32, 60, -30, 64, -26, -54, -27], B);                       // high wing
      for (const ex of [-40, -14, 22, 46]) {
        P(c, [ex - 9, -29, ex + 9, -29, ex + 11, -21, ex - 8, -21], B); O(c, ex - 9, -25, 2.6, D);
        L(c, ex - 10, -25, ex - 13, -37 + (ex & 3), '#4a4f54', 1.4); L(c, ex - 10, -25, ex - 17, -20, '#4a4f54', 1.4); L(c, ex - 10, -25, ex - 9, -14, '#4a4f54', 1.4);
      }
      G(c, 52, 1, -0.12, () => {
        P(c, [0, -26, 50, -26, 76, -18, 96, -12, 98, -9, 70, -8, 40, -2, 0, -1], B);
        P(c, [0, -3, 40, -3, 70, -9, 70, -11, 40, -5, 0, -5], U);
        P(c, [24, -18, 30, -18, 30, -13, 24, -13], D); L(c, 27, -15, 4, -16, D, 3);      // 105 mm barrel
        P(c, [66, -20, 80, -56, 92, -56, 96, -14], B);
        P(c, [70, -16, 104, -16, 104, -13, 72, -12], U);
        P(c, [0, -26, 3, -20, 0, -14, 3, -8, 0, -1, -2, -14], '#3a4046');
      });
      return { ember: [-30, -24], blink: [142, -60] };
    },
    airship(c) {        // Leviathan LZ-9: burnt-out rigid frame lying across the snow, ribs and girders, gondola
      const F = '#4f565c', F2 = '#3a4046', SK = '#8d9498', D = '#23272b', BD = '#2f3439';
      const cy = -26, rx = 150, ry = 24;
      const yTop = (x) => cy - ry * Math.sqrt(Math.max(0, 1 - (x / rx) * (x / rx))) * (x > 0 ? 0.92 : 1);
      const yBot = (x) => Math.min(0, cy + ry * Math.sqrt(Math.max(0, 1 - (x / rx) * (x / rx))));
      // skin remnants on the near half
      for (const [a, b] of [[-140, -96], [-70, -40], [20, 52], [96, 130]]) {
        const pts = []; for (let x = a; x <= b; x += 4) pts.push(x, yTop(x) + 2); for (let x = b; x >= a; x -= 4) pts.push(x, Math.min(yBot(x), yTop(x) + 16 + (x & 7)));
        P(c, pts, SK);
      }
      // ribs
      for (let x = -136; x <= 136; x += 17) {
        const t = yTop(x), b = yBot(x);
        L(c, x, t, x + 2, b, F, 1.4); L(c, x, t, x - 7, (t + b) / 2, F2, 1); L(c, x + 2, b, x - 7, (t + b) / 2, F2, 1);
      }
      // longitudinal girders, sagging in the middle
      for (const k of [0, 0.33, 0.66, 1]) {
        c.strokeStyle = k === 0 ? F : F2; c.lineWidth = 1.2; c.beginPath();
        for (let x = -146; x <= 146; x += 6) { const y = yTop(x) + (yBot(x) - yTop(x)) * k + Math.sin((x + 146) / 292 * Math.PI) * 5 * (1 - k); x === -146 ? c.moveTo(x, y) : c.lineTo(x, y); }
        c.stroke();
      }
      // tail cross fins
      P(c, [112, yTop(112), 128, -62, 146, -60, 148, -26], F2); L(c, 128, -62, 118, yTop(118), F, 1.2);
      P(c, [112, -10, 146, -18, 150, 0, 118, 0], F2);
      // control gondola, crushed under the nose
      P(c, [-128, -1, -126, -9, -100, -10, -96, -1], BD); P(c, [-124, -8, -104, -8, -104, -6, -124, -6], '#5a4a30');
      // engine car and a lone propeller
      P(c, [-30, -2, -26, -9, -14, -9, -12, -2], D); L(c, -12, -6, -6, -18, '#4a4f54', 1.4); L(c, -12, -6, -4, 1, '#4a4f54', 1.4);
      return { ember: [-60, -30], blink: [140, -58] };
    }
  };

  /* ================= backgrounds ================= */
  function trees(c, n, y0, y1, dark) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, far = rnd(), y = y0 + far * (y1 - y0), h = 8 + far * 14;
      c.fillStyle = far < 0.5 ? 'rgba(70,80,90,.7)' : (dark || 'rgba(45,52,60,.85)');
      c.fillRect(Math.round(x), Math.round(y - h), 1, Math.round(h));
      for (let k = 2; k < h; k += 2 + Math.floor(rnd() * 2)) { const w = Math.max(1, Math.round((h - k) * 0.25 * rnd())); c.fillRect(Math.round(x - w), Math.round(y - h + k), w * 2 + 1, 1); }
    }
  }
  function hills(c, layers) {
    for (const [y0, col, amp, fr] of layers) {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) c.lineTo(x, y0 + Math.sin(x * fr + y0) * amp + Math.sin(x * fr * 2.7) * amp * 0.4);
      c.lineTo(W, H); c.closePath(); c.fill();
    }
  }
  function sky(c, a, b, d) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, d); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function drawBg() {
    bg = mk(W, H); const c = bg.getContext('2d');
    if (scene === 'wild') {
      sky(c, '#2b333c', '#5d6873', '#7c8791');
      hills(c, [[96, '#6b7680', 10, 0.013], [108, '#5f6a74', 8, 0.02], [118, '#55606a', 6, 0.031]]);
      trees(c, 26, 112, 126);
      c.fillStyle = 'rgba(40,46,54,.9)'; c.fillRect(288, 92, 1, 32); c.fillRect(283, 95, 11, 1); c.fillRect(284, 99, 9, 1);
      c.strokeStyle = 'rgba(40,46,54,.6)'; c.beginPath(); c.moveTo(283, 95); c.quadraticCurveTo(250, 104, 214, 99); c.stroke();
    } else if (scene === 'tracks') {   // der Wendigo: Nachtwald, eine Fußspur, die einfach aufhört
      sky(c, '#121822', '#2a3442', '#3e4a58');
      hills(c, [[92, '#3e4854', 10, 0.013], [104, '#36404c', 8, 0.02], [116, '#303a44', 6, 0.031]]);
      trees(c, 34, 108, 128);
      for (let i = 0; i < 9; i++) { const x = 40 + i * 17 + (i % 2) * 4, y = 150 + (i % 2) * 3; c.fillStyle = 'rgba(30,36,46,.75)'; c.fillRect(x, y, 3, 2); }
      for (let i = 0; i < 4; i++) { const x = 205 + i * 23, y = 146 + (i % 2) * 4; c.fillStyle = 'rgba(24,28,36,.85)'; c.fillRect(x, y, 6, 2); c.fillRect(x + 1, y - 1, 1, 1); c.fillRect(x + 4, y - 1, 1, 1); }
    } else if (scene === 'crater') {
      // nach dem Speer: verbrannter Himmel, kein Wald mehr, nur Stümpfe – und die Säule, die noch steht
      sky(c, '#2a1d1c', '#6a4434', '#8f6a55');
      hills(c, [[100, '#4a3a34', 6, 0.012], [112, '#3d302b', 4, 0.022]]);
      for (let i = 0; i < 22; i++) { const x = rnd() * W; if (Math.abs(x - AX) < 150) continue; const h = 2 + rnd() * 6; c.fillStyle = '#1e1816'; c.fillRect(Math.round(x), Math.round(118 - h + rnd() * 8), 1, Math.round(h)); }
    } else if (scene === 'runway' || scene === 'mimic') {
      sky(c, '#1c232b', '#3e4954', '#5a6570');
      hills(c, [[104, '#4c5761', 6, 0.015], [116, '#434e58', 4, 0.025]]);
      trees(c, 16, 118, 128, 'rgba(30,36,42,.9)');
      // hangars on the left, tower on the right
      P(c, [8, 132, 8, 112, 22, 106, 52, 106, 66, 112, 66, 132], '#2a3138'); P(c, [24, 132, 24, 116, 50, 116, 50, 132], '#1a1f24');
      P(c, [70, 132, 70, 118, 80, 114, 104, 114, 112, 118, 112, 132], '#2e353c');
      P(c, [254, 132, 256, 96, 262, 96, 264, 132], '#2a3138');
      P(c, [248, 96, 270, 96, 268, 86, 250, 86], '#2f373f'); P(c, [251, 90, 267, 90, 266, 87, 252, 87], '#e9c27a');
      P(c, [246, 86, 272, 86, 270, 83, 248, 83], '#252b31');
      L(c, 259, 83, 259, 76, '#252b31'); O(c, 259, 76, 1, '#ff5040');
      L(c, 228, 132, 228, 112, '#2a3138'); P(c, [228, 112, 240, 114, 239, 118, 228, 117], scene === 'mimic' ? '#6b6e70' : '#c76a2e');   // windsock
    } else {
      sky(c, '#222a33', '#4a5662', '#65717c');
      // distant coast and cliffs
      c.fillStyle = '#3d4751'; c.beginPath(); c.moveTo(0, WL); for (let x = 0; x <= 130; x += 4) c.lineTo(x, WL - 34 + Math.sin(x * 0.08) * 4 + x * 0.2); c.lineTo(140, WL); c.closePath(); c.fill(); trees(c, 10, WL - 30, WL - 14, 'rgba(30,36,42,.9)');
      c.fillStyle = '#aeb8c1'; for (let x = 0; x <= 128; x += 2) c.fillRect(x, Math.round(WL - 34 + Math.sin(x * 0.08) * 4 + x * 0.2), 2, 2);
      if (scene === 'water' && platformBg) {
        c.fillStyle = '#2e353c';
        for (const lx of [232, 246, 260, 274]) c.fillRect(lx, 100, 2, 28);
        c.fillRect(226, 96, 56, 5); c.fillRect(234, 88, 22, 8);
        P(c, [262, 96, 268, 62, 272, 62, 278, 96], '#2a3138'); L(c, 263, 92, 276, 66, '#3a424a'); L(c, 277, 92, 264, 66, '#3a424a');
        O(c, 270, 62, 1, '#ff5040');
      }
      if (scene === 'shipmimic') {
        P(c, [150, 128, 158, 116, 290, 116, 296, 120, 292, 128], '#252b31');
        P(c, [266, 116, 266, 98, 284, 98, 284, 116], '#2c333a'); P(c, [268, 102, 282, 102, 282, 104, 268, 104], '#4a4430');
        const CC = ['#4a3a34', '#3a4650', '#4c4a3a', '#3d3f48', '#503834'];
        for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { if (rnd() < 0.15) continue; c.fillStyle = CC[Math.floor(rnd() * CC.length)]; c.fillRect(164 + i * 11, 109 - j * 7, 10, 6); }
      }
    }
    drawExtra(c);
  }
  let platformBg = false, bgKind = ''; let tower = false;
  // Zusätzliche Kulissen je nach Unglücksort
  function drawExtra(c) {
    const k = bgKind;
    if (k === 'dam') {
      P(c, [176, 132, 186, 70, 320, 64, 320, 132], '#59606a');                    // Staumauer, schräg im Bild
      for (let x = 190; x < 320; x += 9) L(c, x, 70 - (x - 186) * 0.045, x - 2, 132, 'rgba(40,46,54,.35)');
      P(c, [184, 70, 320, 63, 320, 66, 185, 73], '#7a828c');
      for (let x = 196; x < 320; x += 22) O(c, x, 69 - (x - 186) * 0.045, 1, '#ffcf8a');
      P(c, [250, 132, 252, 74, 262, 74, 264, 132], 'rgba(150,170,185,.35)');      // Überlauf
    } else if (k === 'lake') {
      for (let i = 0; i < 16; i++) { const x = rnd() * W, y = WL + 1 + rnd() * 30, w = 6 + rnd() * 26; c.fillStyle = 'rgba(214,224,232,.85)'; c.fillRect(Math.round(x), Math.round(y), Math.round(w), 1 + Math.round(rnd() * 2)); }
      trees(c, 14, WL - 22, WL - 4, 'rgba(30,36,42,.9)');
    } else if (k === 'iceberg') {
      P(c, [196, WL, 214, 74, 228, 86, 246, 54, 262, 80, 284, 70, 300, WL], '#c9d6de'); P(c, [246, 54, 262, 80, 254, WL, 236, WL], '#a9bccb');
      P(c, [196, WL, 300, WL, 292, WL + 6, 204, WL + 6], 'rgba(120,160,180,.5)');
    } else if (k === 'refinery') {
      for (const [x, r] of [[196, 12], [224, 12], [252, 10]]) { c.fillStyle = '#3a4048'; c.fillRect(x - r, 112, r * 2, 20); c.fillStyle = '#c9d0d6'; c.fillRect(x - r, 111, r * 2, 2); }
      c.fillStyle = '#2c3238'; c.fillRect(276, 60, 3, 72); c.fillRect(290, 80, 5, 52); c.fillRect(300, 88, 4, 44);
      O(c, 277, 56, 4, '#ff9a3a'); O(c, 277, 54, 2, '#ffe2a0');
      for (const x of [286, 298, 306]) O(c, x, 92, 1, '#ffb05a');
    } else if (k === 'quarry' || k === 'excavator') {
      for (let i = 0; i < 6; i++) { const y = 70 + i * 10; c.fillStyle = i % 2 ? '#5a5652' : '#66615c'; c.fillRect(0, y, W, 10); c.fillStyle = 'rgba(220,226,232,.7)'; c.fillRect(0, y, W, 1); }
      if (k === 'excavator') {
        c.strokeStyle = '#a88a3a'; c.lineWidth = 2; c.beginPath(); c.arc(214, 88, 18, 0, 6.283); c.stroke();
        for (let a = 0; a < 6.28; a += 0.52) L(c, 214, 88, 214 + Math.cos(a) * 18, 88 + Math.sin(a) * 18, '#8a7234');
        L(c, 214, 88, 268, 104, '#b8963a', 3); P(c, [256, 132, 256, 100, 298, 100, 298, 132], '#a8863a'); L(c, 278, 100, 282, 52, '#5a5a5a', 2); L(c, 282, 52, 214, 88, '#3a3a3a'); L(c, 282, 52, 312, 106, '#3a3a3a');
        O(c, 282, 52, 1.5, '#ff4030');
      }
    } else if (k === 'village') {
      for (const [x, w, h] of [[196, 18, 12], [222, 14, 10], [244, 20, 14], [272, 16, 11], [296, 18, 13]]) {
        P(c, [x, 130, x, 130 - h, x + w / 2, 122 - h, x + w, 130 - h, x + w, 130], '#3c3a3a'); P(c, [x - 1, 130 - h, x + w / 2, 121 - h, x + w + 1, 130 - h], '#dfe5ea');
        c.fillStyle = '#ffc57a'; c.fillRect(x + 4, 124 - h * 0.4, 2, 2);
      }
    } else if (k === 'bell') {
      c.fillStyle = '#4a4440'; c.fillRect(246, 70, 14, WL - 70); P(c, [244, 70, 253, 44, 262, 70], '#c9d0d6'); c.fillStyle = '#1e2226'; c.fillRect(250, 80, 6, 8); O(c, 253, 86, 2, '#9a7a3a');
    } else if (k === 'wreck') {
      P(c, [190, WL, 200, 108, 296, 98, 304, WL], '#5a3a2c'); P(c, [240, 104, 240, 86, 262, 84, 262, 102], '#4a4a4a'); L(c, 280, 100, 300, 70, '#3a3a3a', 2);
    }
  }

  WRECKS.wyvern = WRECKS.sr71;
  // die seltenen Maschinen nehmen die Silhouette der nächstverwandten
  const WR_ALIAS = { a10: 'jet', concorde: 'sr71', bizjet: 'jet', chinook: 'huey', v280: 'huey', tu160: 'b2', u2: 'jet', ju52: 'bomber' };
  for (const k in WR_ALIAS) if (WRECKS[WR_ALIAS[k]]) WRECKS[k] = WRECKS[WR_ALIAS[k]];
  function drawWreck() {
    wreck = mk(W, H); frost = mk(W, H); topY = new Float32Array(W).fill(-1);
    if (scene === 'mimic' || scene === 'shipmimic' || scene === 'crater' || scene === 'tracks') return;   // nach dem Speer bleibt nichts zum Zudecken
    const c = wreck.getContext('2d');
    c.setTransform(1, 0, 0, 1, AX, isSea() ? WL : GROUND);
    marks = (WRECKS[plane] || WRECKS.prop)(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const R = ['#262b30', '#3a3f44', '#4d3427'];
    for (let i = 0; i < 16; i++) {                                           // scattered debris
      const x = 50 + rnd() * 220, y = (isSea() ? WL : groundBase(x)) - 1 + rnd() * 3, s = 1 + rnd() * 4;
      P(c, [x, y, x + s, y - s * 0.7, x + s * 1.6, y + 0.5, x + s * 0.4, y + 1.5], R[Math.floor(rnd() * 3)]);
    }
    const f = frost.getContext('2d');
    f.drawImage(wreck, 0, 0); f.globalCompositeOperation = 'source-atop'; f.fillStyle = '#c9d3dc'; f.fillRect(0, 0, W, H);
    const d = c.getImageData(0, 0, W, H).data;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 40) { topY[x] = y; break; }
  }

  /* ================= simulation ================= */
  function groundY(x, t) {
    if (isSea()) return WL + 2;
    const rise = (scene === 'crater' ? 6 : scene === 'runway' || scene === 'mimic' ? 22 : 30) * (1 - Math.exp(-t / 120));
    return groundBase(x) - rise - drift[x];
  }
  function sinkY(t) { return isSea() ? 6 + 70 * (1 - Math.exp(-t / 70)) : 0; }
  function flake(top) {
    const near = Math.random() < 0.35;
    return { x: Math.random() * (W + 120) - 120, y: top ? -Math.random() * 20 : Math.random() * H, v: near ? 22 + Math.random() * 16 : 8 + Math.random() * 10, s: near ? 2 : 1, a: near ? 0.95 : 0.55 + Math.random() * 0.3, ph: Math.random() * 6.28 };
  }
  const fireK = (t) => scene === 'runway' ? Math.exp(-t / 45) : 0;
  function step(dt, t) {
    const gust = (window.Snd && Snd.gust) || 0.5, wind = 10 + gust * 34;
    if (!isSea()) {
      for (let x = 0; x < W; x++) {
        if (topY[x] >= 0) cap[x] = Math.min(cap[x] + dt * (0.06 + Math.random() * 0.05) * (fireK(t) > 0.3 && Math.abs(x - AX - marks.ember[0]) < 40 ? 0.1 : 1), 10);
        const dw = Math.exp(-Math.pow((x - 70) / 30, 2)) + Math.exp(-Math.pow((x - 270) / 16, 2)) * 0.6;
        drift[x] = Math.min(drift[x] + dt * dw * 0.1, 16 * dw + 0.5);
      }
      for (let k = 0; k < 2; k++) for (let x = 1; x < W - 1; x++) cap[x] = cap[x] * 0.8 + (cap[x - 1] + cap[x + 1]) * 0.1;
    }
    const want = 260 + Math.min(1, t / 20) * 260, sk = sinkY(t);
    while (flakes.length < want) flakes.push(flake(true));
    for (const f of flakes) {
      f.y += f.v * dt; f.x += (wind * (f.s > 1 ? 1.2 : 0.8) + Math.sin(t * 1.7 + f.ph) * 6) * dt;
      const xi = Math.round(f.x);
      if (xi >= 0 && xi < W) {
        const surf = topY[xi] >= 0 ? Math.min(topY[xi] + sk - (isSea() ? 0 : cap[xi]), groundY(xi, t)) : groundY(xi, t);
        if (f.y >= surf) { Object.assign(f, flake(true)); continue; }
      }
      if (f.x > W + 4 || f.y > H) Object.assign(f, flake(true));
    }
    // smoke and fire
    const ex = AX + marks.ember[0], ey = (isSea() ? WL : GROUND) + marks.ember[1] + sk;
    const fk = fireK(t);
    const smokeRate = scene === 'runway' ? 30 * (0.2 + fk) : isSea() ? 6 * Math.exp(-t / 15) : 14 * Math.exp(-t / 22);
    if (Math.random() < smokeRate * dt) smoke.push({ x: ex + Math.random() * 16 - 8, y: Math.min(ey, isSea() ? WL - 1 : ey) - (scene === 'runway' ? 10 + Math.random() * 6 : 0), r: scene === 'runway' ? 2 : 1.5, a: 0, life: 0, dark: scene === 'runway' });
    for (const s of smoke) { s.life += dt; s.y -= dt * (8 + s.life * 2); s.x += dt * wind * 0.55 * Math.min(1, s.life / 2); s.r += dt * (s.dark ? 3.2 : 2.2); s.a = (s.dark ? 0.5 : 0.38) * Math.min(1, s.life / 0.8) * Math.max(0, 1 - s.life / (s.dark ? 10 : 7)); }
    smoke = smoke.filter(s => s.life < 0.5 || s.a > 0.01);
    if (fk > 0.03) for (let i = 0; i < 260 * fk * dt; i++) { const dx = (Math.random() - 0.5) * 2; fire.push({ x: ex + dx * 34 * (0.4 + fk), y: ey + 4 - Math.random() * 4, v: (10 + Math.random() * 22) * (1 - Math.abs(dx) * 0.5), life: 0, max: (0.3 + Math.random() * 0.8) * (1 - Math.abs(dx) * 0.4) }); }
    for (const f of fire) { f.life += dt; f.y -= f.v * dt; f.x += wind * 0.25 * dt + (Math.random() - 0.5) * 8 * dt; }
    fire = fire.filter(f => f.life < f.max);
    // mimic: the runway lights go out, one by one
    if (scene === 'mimic' && t > 14 && Math.random() < dt * 0.35) lightsOut.push(Math.floor(Math.random() * 40));
  }

  /* ================= drawing ================= */
  function runwayLights(c, t) {
    const dim = Math.max(0.25, 1 - t / 200);
    for (let i = 0; i < 20; i++) {                                           // far edge
      const x = 6 + i * 16; if (scene === 'mimic' && (i === 7 || lightsOut.includes(i))) continue;
      c.fillStyle = 'rgba(255,214,150,' + (0.8 * dim) + ')'; c.fillRect(x, GROUND + 1, 1, 1);
    }
    for (let i = 0; i < 15; i++) {                                           // near edge
      const x = 4 + i * 22; if (scene === 'mimic' && (i === 9 || lightsOut.includes(20 + i))) continue;
      const g = c.createRadialGradient(x, GROUND + 16, 0, x, GROUND + 16, 6);
      g.addColorStop(0, 'rgba(255,205,140,' + (0.45 * dim) + ')'); g.addColorStop(1, 'rgba(255,205,140,0)');
      c.fillStyle = g; c.fillRect(x - 6, GROUND + 10, 12, 12);
      c.fillStyle = 'rgba(255,230,180,' + dim + ')'; c.fillRect(x, GROUND + 16, 2, 1);
    }
  }
  function render(t) {
    const c = lc, sk = sinkY(t), fk = fireK(t), gust = (window.Snd && Snd.gust) || 0.5;
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.drawImage(bg, 0, 0);
    // something in the fog, briefly
    if (creature) {
      const a = 0.16 * Math.min(1, Math.max(0, (t - 7) / 6)) * Math.max(0, 1 - Math.max(0, t - 40) / 12);
      if (a > 0.005) {
        c.fillStyle = 'rgba(18,22,28,' + a + ')'; c.fillRect(255, 46, 4, 80);
        c.strokeStyle = 'rgba(18,22,28,' + a + ')'; c.lineWidth = 2;
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(257, 60 + k * 10); c.quadraticCurveTo(257 + s * 30, 40 + k * 14, 257 + s * 42, 70 + k * 16); c.stroke(); }
        c.beginPath(); c.arc(257, 52, 12, 0, 6.283); c.stroke();
        for (let k = 0; k < 8; k++) { const an = k / 8 * 6.283 + t * 0.2, on = Math.sin(t * 2 + k) > -0.6; if (on) { c.fillStyle = 'rgba(230,230,210,' + a * 3 + ')'; c.fillRect(Math.round(257 + Math.cos(an) * 12), Math.round(52 + Math.sin(an) * 12), 1, 1); } }
      }
    }
    if (scene === 'shipmimic' && (t % 1.4) < 0.5) { c.fillStyle = 'rgba(255,50,40,.9)'; c.fillRect(158, 115, 1, 1); }
    // wreck, slowly frosting over
    if (sk) { c.save(); c.beginPath(); c.rect(0, 0, W, WL + 1); c.clip(); }
    c.drawImage(wreck, 0, Math.round(sk));
    c.globalAlpha = 0.6 * (1 - Math.exp(-t / 90)); c.drawImage(frost, 0, Math.round(sk)); c.globalAlpha = 1;
    if (sk) c.restore();
    const ex = AX + marks.ember[0], ey = (isSea() ? WL : GROUND) + marks.ember[1] + sk;
    // glow of the fire / embers lighting the snow
    if (scene === 'crater') {
      // die Pilzwolke steigt noch, der Kraterboden glüht nach
      const up = Math.min(1, t / 40), top = 92 - up * 26;
      c.fillStyle = 'rgba(120,88,72,.85)'; c.fillRect(Math.round(AX - 5 - up * 3), Math.round(top), Math.round(10 + up * 6), GROUND - Math.round(top));
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + t * 0.03; c.fillStyle = 'rgba(' + (150 - k * 6) + ',' + (110 - k * 5) + ',' + (90 - k * 3) + ',.92)'; c.beginPath(); c.arc(AX + Math.cos(a) * (20 + up * 16), top - 8 + Math.sin(a) * (6 + up * 4), 13 + up * 9, 0, 6.283); c.fill(); }
      c.fillStyle = 'rgba(255,170,110,' + (0.35 * Math.exp(-t / 25)) + ')'; c.beginPath(); c.arc(AX, top - 4, 16 + up * 8, 0, 6.283); c.fill();   // glüht von innen
    }
    if (scene !== 'mimic' && scene !== 'shipmimic' && scene !== 'crater') {
      const em = scene === 'runway' ? 0.35 + fk : isSea() ? Math.exp(-t / 6) : Math.exp(-t / 14);
      if (em > 0.02) {
        const fl = em * (0.7 + Math.random() * 0.3), r = scene === 'runway' ? 30 + 90 * Math.exp(-t / 3) + 30 * fk : 14;
        c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(ex, ey, 0, ex, ey, r);
        g.addColorStop(0, 'rgba(255,150,60,' + Math.min(0.9, 0.55 * fl) + ')'); g.addColorStop(0.5, 'rgba(255,90,30,' + (0.18 * fl) + ')'); g.addColorStop(1, 'rgba(255,60,20,0)');
        c.fillStyle = g; c.fillRect(ex - r, ey - r, r * 2, r * 2);
        c.globalCompositeOperation = 'source-over';
        if (scene !== 'runway') { c.fillStyle = 'rgba(255,190,110,' + fl + ')'; c.fillRect(Math.round(ex), Math.round(ey), 2, 1); }
      }
      for (const f of fire) { const k = f.life / f.max; c.fillStyle = k < 0.3 ? 'rgba(255,236,160,.95)' : k < 0.6 ? 'rgba(255,150,50,.9)' : 'rgba(200,60,30,' + (0.8 * (1 - k)) + ')'; c.fillRect(Math.round(f.x), Math.round(f.y), 1, k < 0.4 ? 2 : 1); }
      const bl = Math.max(0, 1 - t / 40), bx = AX + marks.blink[0], by = (isSea() ? WL : GROUND) + marks.blink[1] + sk;
      if (bl > 0 && (t % 2.2) < 0.18 && (!isSea() || by < WL)) { c.fillStyle = 'rgba(255,60,50,' + bl + ')'; c.fillRect(Math.round(bx), Math.round(by), 2, 1); }
    }
    if (!isSea()) {
      for (let x = 0; x < W; x++) {                                         // snow caps
        if (topY[x] < 0 || cap[x] < 0.4) continue;
        const y0 = topY[x] - cap[x], hgt = Math.min(cap[x] + 1, groundY(x, t) - y0);
        if (hgt <= 0) continue;
        c.fillStyle = '#dfe6ec'; c.fillRect(x, Math.round(y0), 1, Math.ceil(hgt * 0.55) + 1);
        c.fillStyle = '#b9c4ce'; c.fillRect(x, Math.round(y0 + hgt * 0.55) + 1, 1, Math.max(0, Math.round(hgt * 0.45)));
      }
    }
    for (const s of smoke) { c.fillStyle = s.dark ? 'rgba(28,30,34,' + s.a + ')' : 'rgba(70,76,84,' + s.a + ')'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.283); c.fill(); }
    if (isSea()) {
      // the sea, closing over it
      const wg = c.createLinearGradient(0, WL, 0, H); wg.addColorStop(0, 'rgba(38,52,64,.93)'); wg.addColorStop(1, 'rgba(16,24,32,.98)');
      c.fillStyle = wg; c.fillRect(0, WL, W, H - WL);
      for (let i = 0; i < 26; i++) { const y = WL + 2 + (i * 7) % (H - WL - 2), x = ((i * 47 + t * (6 + gust * 10) * (1 + (i % 3))) % (W + 40)) - 20; c.fillStyle = 'rgba(120,140,155,' + (0.15 + (i % 4) * 0.05) + ')'; c.fillRect(Math.round(x), y, 8 + (i % 5) * 4, 1); }
      c.fillStyle = 'rgba(170,185,195,.5)'; c.fillRect(0, WL, W, 1);
      if (scene === 'water') {
        for (let k = 0; k < 3; k++) { const r = ((t * 6 + k * 14) % 42); c.strokeStyle = 'rgba(170,190,205,' + (0.4 * (1 - r / 42) * Math.exp(-t / 50)) + ')'; c.beginPath(); c.ellipse(AX, WL + 1, 20 + r * 2, 1 + r * 0.08, 0, 0, 6.283); c.stroke(); }
        for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(' + (120 + i * 20) + ',' + (100 + i * 10) + ',' + (140 - i * 8) + ',' + (0.12 * Math.exp(-t / 80)) + ')'; c.fillRect(AX - 40 + i * 6 + Math.sin(t * 0.3 + i) * 3, WL + 3 + i, 40 - i * 4, 1); }
      }
      for (let i = 0; i < 6; i++) { const x = ((i * 61 + t * 2) % (W + 30)) - 15; c.fillStyle = 'rgba(210,222,230,.5)'; c.fillRect(Math.round(x), WL + 6 + (i * 5) % 30, 5 + i % 3 * 3, 1); }   // drifting ice
    } else {
      c.fillStyle = scene === 'crater' ? '#6e6762' : '#d3dbe2'; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x++) c.lineTo(x, groundY(Math.min(W - 1, x), t));
      c.lineTo(W, H); c.closePath(); c.fill();
      if (scene === 'runway' || scene === 'mimic') {                       // runway, disappearing under the snow
        const cov = 1 - Math.min(1, t / 150);
        c.fillStyle = 'rgba(54,60,68,' + (0.85 * cov) + ')'; c.fillRect(0, GROUND + 2, W, 16);
        c.fillStyle = 'rgba(205,210,215,' + (0.6 * cov) + ')'; for (let x = 0; x < W; x += 24) c.fillRect(x, GROUND + 9, 12, 1);
        runwayLights(c, t);
      }
      c.fillStyle = scene === 'crater' ? '#8a827c' : '#e8eef2'; for (let x = 0; x < W; x++) c.fillRect(x, Math.round(groundY(x, t)), 1, 1);
      if (scene === 'crater') {                                              // der Kraterboden glüht nach
        c.fillStyle = 'rgba(30,24,22,.6)'; c.beginPath(); c.ellipse(AX, GROUND + 15, 96, 8, 0, 0, 6.283); c.fill();
        c.globalCompositeOperation = 'lighter';
        const gl = 0.3 + 0.5 * Math.exp(-t / 30) + Math.random() * 0.06;
        const g = c.createRadialGradient(AX, GROUND + 15, 0, AX, GROUND + 15, 90);
        g.addColorStop(0, 'rgba(255,130,50,' + gl + ')'); g.addColorStop(0.5, 'rgba(255,70,20,' + gl * 0.3 + ')'); g.addColorStop(1, 'rgba(255,60,20,0)');
        c.fillStyle = g; c.fillRect(AX - 90, GROUND - 20, 180, 60); c.globalCompositeOperation = 'source-over';
      }
      if (scene === 'runway') {                                              // firelight on the snow
        c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(ex, GROUND + 6, 0, ex, GROUND + 6, 80);
        g.addColorStop(0, 'rgba(255,120,40,' + (0.25 * (0.3 + fk)) + ')'); g.addColorStop(1, 'rgba(255,80,20,0)');
        c.fillStyle = g; c.fillRect(ex - 80, GROUND - 30, 160, 80); c.globalCompositeOperation = 'source-over';
      }
      const sg = c.createLinearGradient(0, GROUND - 30, 0, H); sg.addColorStop(0, 'rgba(150,165,180,0)'); sg.addColorStop(1, 'rgba(120,136,150,.45)');
      c.fillStyle = sg; c.fillRect(0, GROUND - 30, W, H);
      c.fillStyle = 'rgba(235,241,246,' + (0.08 + gust * 0.12) + ')';
      for (let i = 0; i < 40; i++) { const x = ((i * 53.7 + t * (40 + gust * 90)) % (W + 40)) - 20, y = groundY(Math.max(0, Math.min(W - 1, Math.round(x))), t) - 1 - (i % 5); c.fillRect(Math.round(x), Math.round(y), 6 + (i % 4) * 3, 1); }
    }
    if (tower) { drawTower(c, t); present(t); return; }
    const fc = scene === 'crater' ? '150,135,125,' : '240,245,250,';
    for (const f of flakes) { c.fillStyle = 'rgba(' + fc + f.a + ')'; c.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s); }
    const fg = c.createLinearGradient(0, 0, 0, H); fg.addColorStop(0, 'rgba(120,132,145,.25)'); fg.addColorStop(0.7, 'rgba(150,162,174,' + (0.1 + gust * 0.12) + ')'); fg.addColorStop(1, 'rgba(150,162,174,0)');
    c.fillStyle = fg; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(8,12,18,' + Math.min(0.55, t / 260) + ')'; c.fillRect(0, 0, W, H);
    if (scene === 'crater' && t < 3) { c.fillStyle = 'rgba(255,250,240,' + (1 - t / 3) + ')'; c.fillRect(0, 0, W, H); }
    if (scene === 'runway' && t < 0.6) { c.fillStyle = 'rgba(255,220,170,' + (0.7 * (1 - t / 0.6)) + ')'; c.fillRect(0, 0, W, H); }
    present(t);   // to the screen: pixelated, very slow zoom
  }

  // Watchtower: alles schwarz, harter Regen, ein Lichtkegel von oben hält das Wrack fest, Störtext
  const TW_TXT = ['ACCESS DENIED', 'RETAINED', 'SUBJECT: ONE', 'CLOSE THE BOOK', '03:12', 'STAY', 'WE KEPT YOUR SEAT', 'NO. NO. NO. YES.'];
  function drawTower(c, t) {
    const flick = 0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 11.3), on = t > 1.2;
    c.fillStyle = 'rgba(0,0,0,' + Math.min(0.9, 0.55 + t * 0.08) + ')'; c.fillRect(0, 0, W, H);
    if (on) {
      const sway = Math.sin(t * 0.21) * 3, top = AX + sway, a = Math.min(1, (t - 1.2) / 1.5) * flick;
      const gr = c.createLinearGradient(0, 0, 0, GROUND + 6); gr.addColorStop(0, 'rgba(240,246,255,' + 0.55 * a + ')'); gr.addColorStop(1, 'rgba(210,225,255,' + 0.22 * a + ')');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = gr;
      c.beginPath(); c.moveTo(top - 3, 0); c.lineTo(top + 3, 0); c.lineTo(AX + 46, GROUND + 6); c.lineTo(AX - 46, GROUND + 6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,' + 0.35 * a + ')'; c.beginPath(); c.moveTo(top - 1, 0); c.lineTo(top + 1, 0); c.lineTo(AX + 16, GROUND + 4); c.lineTo(AX - 16, GROUND + 4); c.closePath(); c.fill();
      const sp = c.createRadialGradient(AX, GROUND + 2, 2, AX, GROUND + 2, 58); sp.addColorStop(0, 'rgba(230,240,255,' + 0.5 * a + ')'); sp.addColorStop(1, 'rgba(230,240,255,0)'); c.fillStyle = sp; c.fillRect(AX - 60, GROUND - 40, 120, 60);
      c.globalCompositeOperation = 'source-over';
    }
    // Regen: hart und schräg, im Lichtkegel hell
    for (let i = 0; i < 170; i++) { const x = (i * 97.3 + t * 40) % (W + 30) - 15, y = ((i * 53.1 + t * 260) % (H + 20)) - 10, inL = Math.abs(x - AX) < 6 + (y / GROUND) * 44;
      c.fillStyle = inL && on ? 'rgba(235,242,255,.75)' : 'rgba(120,130,150,.28)'; c.fillRect(Math.round(x), Math.round(y), 1, 5); c.fillRect(Math.round(x - 1), Math.round(y + 5), 1, 2); }
    // Störung: verschobene Zeilen
    if (Math.random() < 0.08) { const y = Math.floor(Math.random() * H), h = 2 + Math.floor(Math.random() * 8); const im = c.getImageData(0, y, W, h); c.putImageData(im, Math.floor((Math.random() - 0.5) * 24), y); }
    // roter Text, kurz und kaputt
    const k = Math.floor(t / 2.6), ph = (t % 2.6) / 2.6;
    if (t > 3 && ph < 0.7 && Math.sin(t * 23) > -0.7) { const s2 = TW_TXT[(k * 5 + 3) % TW_TXT.length]; c.font = 'bold 8px monospace'; c.textAlign = 'center';
      c.fillStyle = 'rgba(255,40,30,' + (0.55 + 0.3 * Math.random()) + ')'; c.fillText(s2, W / 2 + (Math.random() < 0.15 ? (Math.random() - 0.5) * 8 : 0), 26 + (k % 3) * 12);
      c.fillStyle = 'rgba(40,220,255,.25)'; c.fillText(s2, W / 2 + 1.5, 26 + (k % 3) * 12); c.textAlign = 'left'; }
    if (t < 1.2) { c.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.9 - t) + ')'; c.fillRect(0, 0, W, H); }
  }

  /* ================= der Engel: die schönere Form, ganz nah ================= */
  let aBg = null, clouds = null, motes = [], feathers = [], fig = null, fx = null, bl1 = null, bl2 = null, tint = null, blT = null;
  const SX = 222, SY = 46;                                                   // Sonne hinter dem Engel
  function angelBg() {
    aBg = mk(W, H); const c = aBg.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2c4a7a'); g.addColorStop(0.35, '#6f8fc0'); g.addColorStop(0.62, '#f0c9a0'); g.addColorStop(0.8, '#ffe6c4'); g.addColorStop(1, '#fff3de');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sg = c.createRadialGradient(SX, SY, 0, SX, SY, 120); sg.addColorStop(0, 'rgba(255,250,230,1)'); sg.addColorStop(0.15, 'rgba(255,238,200,.75)'); sg.addColorStop(1, 'rgba(255,220,170,0)');
    c.fillStyle = sg; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd() * 0.5) + ')'; c.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * 40), 1, 1); }   // letzte Sterne oben
    // ferne Wolkenbänder
    for (const [y, col] of [[112, 'rgba(255,226,200,.55)'], [120, 'rgba(255,236,214,.6)']]) { c.fillStyle = col; for (let x = -10; x < W + 10; x += 6) { const r = 3 + rnd() * 6; c.beginPath(); c.arc(x, y - rnd() * 3, r, 0, 6.283); c.fill(); } c.fillRect(0, y, W, H - y); }
    // Wolkenmeer zum Scrollen: doppelt so breit
    clouds = mk(W * 2, 60); const k = clouds.getContext('2d');
    for (let layer = 0; layer < 3; layer++) {
      const y0 = 18 + layer * 12, base = ['#f7dcc6', '#fbe8d8', '#fff6ee'][layer], shade = ['#d9b3a2', '#e6c6b4', '#f0dccd'][layer];
      for (let x = -8; x < W * 2 + 8; x += 5 + rnd() * 6) { const r = 6 + rnd() * (10 - layer * 2), xx = x % (W * 2), yy = y0 - rnd() * 6;
        for (const dx of [0, W * 2, -W * 2]) { k.fillStyle = shade; k.beginPath(); k.arc(xx + dx, yy + 2, r, 0, 6.283); k.fill(); k.fillStyle = base; k.beginPath(); k.arc(xx + dx - 1, yy, r - 1, 0, 6.283); k.fill(); } }
      k.fillStyle = base; k.fillRect(0, y0 + 4, W * 2, 60);
    }
  }
  // ein Flügel in eigenen Koordinaten: Wurzel bei (0,0), Bogen nach außen-oben, Federn hängen herab, außen die längsten
  const WP_GOLD = { base: '#e8dcc2', rows: [['#f1e8d6', '#d3c09c'], ['#f9f3e8', '#e0d1b3'], ['#ffffff', '#ece3d0']], top: '#fffaf0' };
  const WP_BLUE = { base: '#cfe0f4', rows: [['#e2edfa', '#9cbde6'], ['#eef5fd', '#b2cdee'], ['#fafcff', '#c8dcf3']], top: '#ffffff' };
  function wing(c, len, t, ph, pal) {
    pal = pal || WP_GOLD;
    const N = 14, lift = 1 + 0.08 * Math.sin(t * 0.55 + ph);
    const E = (u) => [len * (0.08 + 0.92 * u), -len * 0.78 * Math.sin(u * 1.85) * lift];
    const fe = (u, k) => { const [x, y] = E(u), a = 0.12 + 0.75 * u + Math.sin(t * 0.55 + u + ph) * 0.04, FL = len * (0.24 + 0.86 * Math.pow(u, 1.25)) * k; return [x, y, Math.sin(a), Math.cos(a), FL]; };
    const fill = [];
    for (let i = 0; i <= N; i++) { const [x, y] = E(i / N); fill.push(x, y); }
    for (let i = N; i >= 0; i--) { const [x, y, dx, dy, FL] = fe(i / N, 0.92); fill.push(x + dx * FL, y + dy * FL); }
    P(c, fill, pal.base);
    const w0 = Math.max(1.2, len * 0.065);
    for (const [k, [col, edge], wm] of [[1, pal.rows[0], 1], [0.62, pal.rows[1], 0.9], [0.3, pal.rows[2], 0.8]]) {
      for (let i = N; i >= 0; i--) {
        const [x, y, dx, dy, FL] = fe(i / N, k), nx = -dy, ny = dx, tx = x + dx * FL, ty = y + dy * FL, w = w0 * wm;
        P(c, [x - nx * w, y - ny * w, x + nx * w, y + ny * w, tx + nx * w * 0.5, ty + ny * w * 0.5, tx + dx * 1.5, ty + dy * 1.5, tx - nx * w * 0.7, ty - ny * w * 0.7], col);
        L(c, x, y, tx, ty, edge, 0.5);
      }
    }
    for (let i = 0; i < N; i++) { const [x1, y1] = E(i / N), [x2, y2] = E((i + 1) / N); L(c, x1, y1 - 0.8, x2, y2 - 0.8, pal.top, 0.8); }
  }
  const ease = (k) => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  const clamp01 = (k) => Math.max(0, Math.min(1, k));
  // Bild 1: die Form, die man im Nebel sieht – gesichtslos, Räder voller Augen, sechs kantige Flügel
  function drawScary(c, cx, cy, sc, t) {
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    for (const [y, len, rz] of [[-14, 46, -0.55], [-4, 54, -0.05], [8, 40, 0.5]]) for (const sx of [-1, 1]) {
      const fl = Math.sin(t * 1.1 + y) * 0.08;
      c.save(); c.translate(0, y); c.scale(sx, 1); c.rotate(rz + fl);
      P(c, [0, 0, len, -6, len * 0.88, 5, len * 0.55, 12], '#d8d0bc'); P(c, [0, 0, len * 0.88, 5, len * 0.55, 12], '#bdb39c');
      for (let k = 0; k < 3; k++) { const ex = len * (0.4 + k * 0.17); c.fillStyle = '#fff'; c.fillRect(ex - 1.5, 0 - k * 0.5, 3, 1.6); c.fillStyle = '#3a5a9a'; c.fillRect(ex - 0.4, 0.2 - k * 0.5, 0.9, 1.1); }
      c.restore();
    }
    P(c, [0, -34, 5, -16, 4.5, 20, 0, 30, -4.5, 20, -5, -16], '#e2dbc7'); P(c, [0, -34, 5, -16, 4.5, 20, 0, 30], '#c9c0a8');   // Leib ohne Gesicht
    P(c, [0, -46, 4, -40, 0, -34, -4, -40], '#e8e1cd');
    c.strokeStyle = 'rgba(255,233,168,.9)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -50, 9, 2.2, 0, 0, 6.283); c.stroke();
    [[24, 0.4], [33, 0.25], [43, 0.17]].forEach(([r, sp], i) => {                       // Räder (Ophanim)
      const a = t * sp * (i % 2 ? -1 : 1) + i, ry = r * (0.35 + 0.3 * Math.abs(Math.sin(t * 0.2 + i)));
      c.strokeStyle = '#cfc6a8'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, -8, r, ry, i * 0.7, 0, 6.283); c.stroke();
      const n = 8 + i * 4;
      for (let k = 0; k < n; k++) {
        const u = k / n * 6.283 + a, ex = Math.cos(u) * r, ey = Math.sin(u) * ry, rx = ex * Math.cos(i * 0.7) - ey * Math.sin(i * 0.7), rY = ex * Math.sin(i * 0.7) + ey * Math.cos(i * 0.7);
        const open = Math.sin(t * 2 + k * 1.3 + i) > -0.7;
        c.fillStyle = '#fff'; c.fillRect(rx - 1.6, rY - 8 - (open ? 0.8 : 0.2), 3.2, open ? 1.8 : 0.5);
        if (open) { c.fillStyle = '#2a4a8a'; c.fillRect(rx - 0.5, rY - 8.6, 1, 1.2); }
      }
    });
    c.restore();
  }
  // Szene 3: sie in Menschengröße vor dem Flugzeug – ein kleiner leuchtender Körper mit angelegten Flügeln
  function drawSmallAngel(c, x, y, t) {
    const b = Math.sin(t * 1.2) * 0.6;
    P(c, [x - 0.7, y - 3 + b, x + 0.7, y - 3 + b, x + 1.4, y + 4 + b, x, y + 6 + b, x - 1.4, y + 4 + b], '#ffffff');
    O(c, x, y - 4.2 + b, 1.1, '#f4f9ff');
    for (const sx of [-1, 1]) { P(c, [x + sx * 0.6, y - 2.6 + b, x + sx * 3.4, y - 5 + b, x + sx * 2.6, y + 3 + b], '#e6f0fb'); P(c, [x + sx * 0.6, y - 1.5 + b, x + sx * 4.2, y - 1.8 + b, x + sx * 2.2, y + 5 + b], '#dbe8f6'); }
  }
  // ein Federblatt: lang, spitz zulaufend, leicht gebogen; Verlauf von hellblau (Wurzel) zu weiß (Spitze)
  function blade(c, len, w, bend, g0) {
    const N = 10, up = [], dn = [];
    for (let i = 0; i <= N; i++) { const u = i / N, x = u * len, y = bend * Math.sin(u * 2.8) * len, ww = w * Math.pow(1 - u, 0.75) * (0.55 + 0.45 * Math.sin(Math.min(1, u * 3) * 1.57)); up.push(x, y - ww / 2); dn.unshift(x, y + ww / 2); }
    const gr = c.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, g0); gr.addColorStop(0.6, '#d8e7f9'); gr.addColorStop(1, '#ffffff');
    P(c, up.concat(dn), gr);
  }
  // ein Flügel aus fünf langen Klingenfedern, aufgefächert je nach k (0 = angelegt, 1 = offen)
  // zweiteiliger Flügel (wie Maleficent / Emily): oben ein Deckfederbogen mit Handgelenk-Knick, darunter lange, runde Schwungfedern
  function wing2(c, L, t, ph, k) {
    const fl = Math.sin(t * 0.7 + ph) * 0.03;
    const q = (a, b, cc, u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * cc[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * cc[1] + u * u * b[1]];
    const R0 = [0, 0], WR = [0.4 * L, -0.34 * L], TP = [L, -0.1 * L];
    const LE = (u) => u < 0.45 ? q(R0, WR, [0.12 * L, -0.3 * L], u / 0.45) : q(WR, TP, [0.74 * L, -0.36 * L], (u - 0.45) / 0.55);
    const dep = (u) => L * (0.17 - 0.07 * u);
    // Schwungfedern: am Arm nach unten, an der Hand nach außen gefächert
    const NF = 11;
    for (let i = NF - 1; i >= 0; i--) {
      const u = 0.06 + i / (NF - 1) * 0.94, [bx, by] = LE(u), ang = 1.45 - 1.3 * Math.pow(u, 0.9) * (0.55 + 0.45 * k) + fl * (1 + i * 0.1);
      const fl2 = L * (0.3 + 0.34 * u), fw = L * (0.07 + 0.012 * Math.sin(u * 3.1)), x0 = bx, y0 = by + dep(u) * 0.55;
      c.save(); c.translate(x0, y0); c.rotate(ang);
      const g = c.createLinearGradient(0, 0, fl2, 0); g.addColorStop(0, '#a9c8ee'); g.addColorStop(0.55, '#dce9f9'); g.addColorStop(1, '#ffffff');
      c.fillStyle = g; c.beginPath(); c.ellipse(fl2 / 2, 0, fl2 / 2, fw, 0, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(150,185,230,.55)'; c.lineWidth = Math.max(0.3, L * 0.006); c.beginPath(); c.moveTo(fl2 * 0.08, 0); c.lineTo(fl2 * 0.9, 0); c.stroke();
      c.restore();
    }
    // Deckfederbogen: geschlossene Fläche unter der Vorderkante, sanft gewellter Unterrand
    const N = 40, top = [], bot = [];
    for (let i = 0; i <= N; i++) { const u = i / N, [x, y] = LE(u); top.push(x, y); const sc = Math.abs(Math.sin(u * 7 * Math.PI)) * L * 0.025; bot.unshift(x - L * 0.01, y + dep(u) * (1 - Math.pow(u, 3) * 0.7) + sc); }
    const gc = c.createLinearGradient(0, -0.34 * L, 0, 0.1 * L); gc.addColorStop(0, '#ffffff'); gc.addColorStop(1, '#e3eefb');
    c.fillStyle = gc; c.beginPath(); c.moveTo(top[0], top[1]); for (let i = 2; i < top.length; i += 2) c.lineTo(top[i], top[i + 1]); for (let i = 0; i < bot.length; i += 2) c.lineTo(bot[i], bot[i + 1]); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(0.4, L * 0.012); c.beginPath(); c.moveTo(top[0], top[1]); for (let i = 2; i < top.length; i += 2) c.lineTo(top[i], top[i + 1]); c.stroke();
  }
  function bladeWing(c, len, t, ph, k) {
    const sp = 0.3 + 0.7 * k;
    [[-0.26, 0.6], [-0.12, 0.86], [0, 1], [0.12, 0.8], [0.24, 0.58]].forEach(([a, l], i) => {
      c.save(); c.rotate(a * sp + Math.sin(t * 0.7 + ph + i * 0.8) * 0.03);
      blade(c, len * l, len * 0.2, (i - 2) * 0.04, i % 2 ? '#9bbde9' : '#7fa7e0'); c.restore();
    });
  }
  // langes weißes Haar als Silhouette: Strähnen vom Scheitel, vom Wind nach rechts getragen (back=0: nur kurze Stirnsträhnen)
  function hair(c, hx, hy, sc, t, back) {   // langes, glattes Haar, das ruhig herabhängt – kein Wind; hinter dem Kopf, fällt beidseitig über die Schultern
    if (!back) return;
    const X = (x) => hx + x * sc, Y = (y) => hy + y * sc, sw = Math.sin(t * 0.5) * 0.15;
    c.fillStyle = '#dde9f8'; c.beginPath();
    c.moveTo(X(0), Y(-2.2));
    c.quadraticCurveTo(X(4.4), Y(-2.1), X(4.4), Y(3.2));                     // über den Kopf zur rechten Seite
    c.quadraticCurveTo(X(4.8), Y(11), X(5.4 + sw), Y(20));                   // glatt herab
    c.quadraticCurveTo(X(5.0 + sw), Y(21.8), X(2.8 + sw), Y(20.8));           // weiches Ende
    c.quadraticCurveTo(X(2.4), Y(12), X(1.6), Y(7));                         // Innenkante am Hals
    c.lineTo(X(-1.6), Y(7));
    c.quadraticCurveTo(X(-2.4), Y(12), X(-2.8 - sw), Y(20.8));
    c.quadraticCurveTo(X(-5.0 - sw), Y(21.8), X(-5.4 - sw), Y(20));
    c.quadraticCurveTo(X(-4.8), Y(11), X(-4.4), Y(3.2));
    c.quadraticCurveTo(X(-4.4), Y(-2.1), X(0), Y(-2.2));
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(170,198,236,.6)'; c.lineWidth = 0.35 * sc;           // ein paar feine Linien für Haarfall
    for (const x of [-3.2, -2.6, 2.6, 3.2]) { c.beginPath(); c.moveTo(X(x * 0.9), Y(4)); c.quadraticCurveTo(X(x * 1.1), Y(12), X(x * 1.15), Y(18.5)); c.stroke(); }
  }
  // Szene 4: die Offenbarung – flache, weiße Silhouette, lang fallendes Gewand, sechs Klingenflügel, blaue Strahlenkrone
  function drawSeraph(c, cx, cy, s, t, wk) {
    c.save(); c.translate(cx, cy); c.scale(s, s);
    const pool = c.createRadialGradient(0, 64, 0, 0, 64, 30); pool.addColorStop(0, 'rgba(170,205,250,.3)'); pool.addColorStop(1, 'rgba(170,205,250,0)');
    c.fillStyle = pool; c.fillRect(-30, 34, 60, 60);                                                   // Lichtlache unter dem Saum
    if (wk > 0) {
      c.globalAlpha = Math.min(1, wk * 1.4);
      for (const [ry, ang, len, ph] of [[2, 0.9, 36, 2], [-13, -1.0, 40, 4], [-6, -0.15, 58, 0]]) for (const sx of [-1, 1]) {
        c.save(); c.translate(sx * 2, ry); c.scale(sx, 1); c.rotate(1.35 + (ang - 1.35) * wk); wing2(c, len * (0.35 + 0.65 * wk), t, ph + (sx > 0 ? 0.4 : 0), wk); c.restore();
      }
      c.globalAlpha = 1;
    }
    const sw = Math.sin(t * 0.6) * 1.4;
    c.save(); c.scale(0.8, 1);
    // Gewand als weiche Kurve: schmale Taille, deutlich gerundete Hüfte, dann lang und weit fallend
    const rs = [[4.5, -17], [3.9, -10], [1.5, -1.5], [5.0, 6], [6.4, 11.5], [5.6, 19], [10 + sw * 0.3, 38], [17 + sw, 60], [10 + sw, 64], [sw * 0.6, 65]];
    const ls = [[-10 + sw * 0.3, 64], [-17 + sw * 0.6, 60], [-10, 38], [-5.6, 19], [-6.4, 11.5], [-5.0, 6], [-1.5, -1.5], [-3.9, -10], [-4.5, -17]];
    const smooth = (pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); c.closePath(); c.fill(); };
    smooth([[-4.5, -17]].concat(rs, ls), '#ffffff');
    smooth([[1.4, -1.5], [5.0, 6], [6.4, 11.5], [5.6, 19], [10 + sw * 0.3, 38], [17 + sw, 60], [10 + sw, 64], [6.5, 40], [4.2, 18], [4.6, 10], [2.2, 2]], '#d3e3f7');   // weiche blaue Seite, folgt der Hüfte
    smooth([[-1.4, -1.5], [-5.0, 6], [-6.4, 11.5], [-5.6, 19], [-5.9, 24], [-4.6, 18], [-5.0, 11.5], [-3.6, 5], [-1.6, 0]], '#e2ecf9');   // zarte Schattierung, betont die Hüftkurve links
    L(c, -1.9, -1.5, 1.9, -1.5, '#e8d79a', 0.8);                                                         // ein Hauch Gold
    for (const sx of [-1, 1]) { L(c, sx * 4.2, -16, sx * 11, 1, '#ffffff', 1.4); L(c, sx * 11, 1, sx * 15.5, 14, '#ffffff', 1.0); }   // lange, dünne, offene Arme
    c.fillStyle = '#ffffff'; c.fillRect(-0.9, -24, 1.8, 8);                                           // langer Hals
    c.restore();
    const hy = -29.5;
    c.strokeStyle = 'rgba(160,205,255,.35)'; c.lineWidth = 0.5;                                       // feine Strahlen hinter dem Kopf, nur nach oben
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) / 9 * Math.PI, r0 = 7, r1 = i % 2 ? 11 : 14; c.beginPath(); c.moveTo(Math.cos(a) * r0, hy - 3 + Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, hy - 3 + Math.sin(a) * r1); c.stroke(); }
    c.strokeStyle = 'rgba(150,200,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, hy - 6.2, 5.2, 1.3, 0, 0, 6.283); c.stroke();   // blauer Heiligenschein über dem Kopf
    c.strokeStyle = 'rgba(110,175,250,.95)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, hy - 6.2, 5.2, 1.3, 0, 0, 6.283); c.stroke();
    hair(c, 0, -31, 1, t, 1);                                                                        // langes Haar, weht im Wind zur Seite
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, -28.3, 2.7, 3.7, 0, 0, 6.283); c.fill();    // Kopf, ohne Gesicht – nur Licht
    c.fillStyle = '#e4eefa'; c.beginPath(); c.ellipse(1.1, -28, 1.5, 3.4, 0, 0, 6.283); c.fill();
    hair(c, 0, -31, 1, t, 0);                                                                        // Strähnen vor der Stirn
    c.restore();
  }
  // ---- Fahrzeuge für das Engel-Ende: ein kleines 3D-Modell je Typ (x vorn, y rechts, z oben, Meter, Räder bei z=0) ----
  function craftModel(key) {
    const F = [], add = (pts, col, a) => F.push({ pts, col, a: a == null ? 1 : a }), ln = [], SD = [];
    const sp = (pts, col) => SD.push({ t: 'poly', pts, col }), sl = (x1, z1, x2, z2, col, w) => SD.push({ t: 'line', x1, z1, x2, z2, col, w });
    const box = (x0, x1, w0, w1, b0, t0, b1, t1, col, yc) => {
      yc = yc || 0;
      const A = [[x0, yc - w0, b0], [x0, yc + w0, b0], [x0, yc + w0, t0], [x0, yc - w0, t0]], B = [[x1, yc - w1, b1], [x1, yc + w1, b1], [x1, yc + w1, t1], [x1, yc - w1, t1]];
      add(A, col); add(B, col);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; add([A[i], A[j], B[j], B[i]], col); }
    };
    const wing = (x, ch, span, z, sweep, dih, tipF, col, th, y0) => {
      th = th || 0.15; y0 = y0 || 0; SD.push({ t: 'foil', x, ch, z, th, col });
      for (const s of [-1, 1]) {
        const ty = s * span / 2, tz = z + dih * span / 2, tx = x - sweep;
        add([[x, s * y0, z + th], [x + ch, s * y0, z + th], [tx + ch * tipF, ty, tz + th], [tx, ty, tz + th]], col);
        add([[x, s * y0, z], [x + ch, s * y0, z], [tx + ch * tipF, ty, tz], [tx, ty, tz]], col);
        add([[x, s * y0, z], [x, s * y0, z + th], [tx, ty, tz + th], [tx, ty, tz]], col);
      }
    };
    const fin = (x, ch, h, z, sweep, tipF, col, y, cant) => { y = y || 0; cant = cant || 0; add([[x, y, z], [x + ch, y, z], [x - sweep + ch * tipF, y + cant * h, z + h], [x - sweep, y + cant * h, z + h]], col); };
    const disk = (x, y, z, r, col, a, vert) => { SD.push({ t: vert ? 'prop' : 'rotor', x, z, r }); const p = []; for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283; p.push(vert ? [x, y + Math.cos(q) * r, z + Math.sin(q) * r] : [x + Math.cos(q) * r, y + Math.sin(q) * r, z]); } add(p, col, a); };
    const hull = (x0, x1, R, zc, col) => {
      const N = 12, M = 10, ring = (u) => { const r = R * Math.pow(Math.max(0, 1 - Math.pow(2 * u - 1, 2)), 0.42), x = x0 + (x1 - x0) * u; const p = []; for (let j = 0; j < M; j++) { const q = j / M * 6.283; p.push([x, Math.cos(q) * r, zc + Math.sin(q) * r]); } return p; };
      let prev = ring(0);
      for (let i = 1; i <= N; i++) { const cur = ring(i / N); for (let j = 0; j < M; j++) { const k = (j + 1) % M; add([prev[j], prev[k], cur[k], cur[j]], col); } prev = cur; }
    };
    const O_ = (x, z, r, col) => SD.push({ t: 'dot', x, z, r, col });
    const gear = (pts, top) => { for (const [x, y] of pts) ln.push([x, y, top, 0.05, 0.12]); };
    let col = '#4f5b49', m = { len: 7, span: 10 };
    switch (key) {
      case 'cessna': col = '#c9ced2';
        box(-4, 3.2, 0.25, 0.6, 0.75, 1.2, 0.45, 1.5, col); wing(0.6, 1.6, 11.2, 1.45, 0, 0, 1, col);
        wing(-4, 0.9, 3.8, 0.95, 0, 0, 1, col); fin(-4.1, 1.1, 1.55, 1.15, 0.6, 0.6, col);
        disk(3.3, 0, 0.95, 0.9, '#c8d0dc', 0.25, true); gear([[1, -1.2], [1, 1.2], [3, 0]], 0.5); sp([[1.35, 1.0], [2.6, 1.0], [2.4, 1.42], [1.5, 1.42]], '#7f9fb2'); sp([[0.2, 1.02], [1.15, 1.02], [1.15, 1.4], [0.3, 1.4]], '#7f9fb2'); sl(-3.9, 0.92, 3.1, 0.8, '#2d4a7a', 0.13); sl(1.0, 0.55, 1.3, 1.45, '#9aa1a6', 0.06); m = { len: 7.6, span: 11.2 }; break;
      case 'prop': col = '#4f5b49';
        box(-4.2, 3.6, 0.25, 0.6, 0.75, 1.25, 0.5, 1.4, col); wing(0.2, 1.8, 10.5, 0.55, 0, 0.06, 0.7, col);
        wing(-4.2, 0.9, 3.6, 1.0, 0, 0, 0.7, col); fin(-4.3, 1.2, 1.4, 1.2, 0.5, 0.6, col);
        box(1.2, 2.2, 0.35, 0.35, 1.4, 1.7, 1.4, 1.65, '#6f8ea2'); disk(3.7, 0, 0.95, 1.0, '#c8d0dc', 0.25, true); gear([[1, -1.4], [1, 1.4], [-3.8, 0]], 0.55); sl(-4.1, 1.0, 3.5, 0.95, '#b8a64c', 0.1); sp([[1.1, 1.38], [2.3, 1.38], [2.0, 1.75], [1.4, 1.78]], '#6f8ea2'); m = { len: 7.9, span: 10.5 }; break;
      case 'biplane': col = '#ab9f78';
        box(-3.6, 2.6, 0.2, 0.55, 0.8, 1.2, 0.5, 1.45, col); wing(0.1, 1.4, 8.4, 0.45, 0, 0.05, 1, '#c4b98e'); wing(0.4, 1.4, 8.8, 2.1, 0, 0, 1, '#c4b98e');
        wing(-3.6, 0.8, 3, 1.0, 0, 0, 1, '#c4b98e'); fin(-3.7, 0.9, 1.3, 1.15, 0.4, 0.6, '#8c2b2b');
        for (const s of [-1, 1]) { ln.push([0.8, s * 3.2, 2.1, 0.6, 0.07]); ln.push([0.8, s * 1.2, 2.1, 0.6, 0.07]); }
        disk(2.7, 0, 0.95, 1.0, '#c8d0dc', 0.25, true); gear([[1, -0.9], [1, 0.9], [-3.4, 0]], 0.5); sp([[-0.9, 1.3], [0.3, 1.3], [0.2, 1.45], [-0.8, 1.42]], '#262b30'); sl(1.6, 1.45, 1.4, 2.1, '#5e4632', 0.07); sl(0.6, 1.45, 0.9, 2.1, '#5e4632', 0.07); m = { len: 6.3, span: 8.8 }; break;
      case 'jet': col = '#7b838a';
        box(-6.5, 6.5, 0.6, 0.35, 0.7, 1.9, 0.9, 1.6, col); box(6.5, 8, 0.35, 0.05, 0.9, 1.6, 1.2, 1.3, col); wing(-3.5, 4.5, 10, 0.95, 2.8, 0, 0.3, col);
        wing(-6.6, 1.8, 5.5, 1.2, 1.0, 0, 0.4, col); fin(-6.6, 2.6, 2.6, 1.9, 2.0, 0.35, col);
        box(0.6, 4.8, 0.35, 0.3, 1.8, 2.3, 1.75, 2.05, '#8fb0c4'); gear([[-0.5, -1.4], [-0.5, 1.4], [5, 0]], 0.8); sp([[1.6, 0.9], [3.6, 1.0], [3.6, 1.45], [2, 1.4]], '#2b3035'); sp([[-6.5, 0.85], [-6.9, 0.95], [-6.9, 1.55], [-6.5, 1.6]], '#2b3035'); m = { len: 14.5, span: 10 }; break;
      case 'wyvern': col = '#17191d';
        box(-9, 10, 0.9, 0.2, 0.7, 1.9, 1.0, 1.6, col); box(10, 13, 0.2, 0.02, 1.0, 1.6, 1.2, 1.3, col); wing(-1, 3.2, 15, 0.95, 2.4, 0, 0.4, col);
        wing(7.5, 1.0, 3.6, 1.3, 0.5, 0, 0.4, col); wing(-8.6, 2.2, 5.4, 1.0, 1.2, 0, 0.4, col);
        for (const s of [-1, 1]) fin(-8.4, 2.4, 2.4, 1.6, 1.8, 0.35, col, s * 1.4, s * 0.5);
        box(3, 8.6, 0.3, 0.25, 1.7, 2.1, 1.6, 2.0, '#26323c'); gear([[-1.5, -1.6], [-1.5, 1.6], [8, 0]], 0.9); sp([[-9, 0.8], [-9.6, 0.9], [-9.6, 1.5], [-9, 1.6]], '#2a3038'); m = { len: 26, span: 15 }; break;
      case 'stealth': col = '#2c3239';
        box(-6, 7, 0.9, 0.1, 0.7, 1.8, 1.1, 1.4, col); wing(-5, 6.5, 13, 0.85, 4.8, 0, 0.15, col);
        for (const s of [-1, 1]) fin(-6, 2.2, 2.0, 1.7, 1.4, 0.4, col, s * 0.8, s * 0.35);
        box(2, 4.2, 0.4, 0.2, 1.6, 2.0, 1.5, 1.7, '#8a7442'); gear([[-1, -1.6], [-1, 1.6], [4.5, 0]], 0.75); sp([[-6, 1.0], [-6.6, 1.05], [-6.6, 1.35], [-6, 1.4]], '#0f1114'); m = { len: 13.2, span: 13 }; break;
      case 'sr71': col = '#16191e';
        box(-14, 12, 0.8, 0.15, 0.9, 1.8, 1.2, 1.5, col); box(12, 15, 0.15, 0.02, 1.2, 1.5, 1.3, 1.35, col);
        wing(-12, 13, 16.9, 1.0, 9.5, 0, 0.12, col);
        for (const s of [-1, 1]) { box(-14.5, 6, 0.75, 0.6, 0.6, 2.0, 0.9, 1.6, '#2a3038', s * 4); fin(-13.5, 3.2, 3.4, 2.0, 2.4, 0.4, col, s * 4, -s * 0.25); }
        box(5, 8, 0.4, 0.3, 1.7, 2.1, 1.6, 1.9, '#2a3038'); gear([[-3, -2], [-3, 2], [7, 0]], 0.9); sp([[-14.5, 0.7], [-15.4, 0.85], [-15.4, 1.6], [-14.5, 1.8]], '#2a3038'); m = { len: 29, span: 16.9 }; break;
      case 'bomber': col = '#6e7666';
        box(-12, 10, 0.5, 1.2, 1.6, 3.0, 1.3, 3.6, col); box(10, 11.5, 1.2, 0.6, 1.3, 3.6, 1.8, 3.0, '#8fb0c4');
        wing(0, 5, 31.6, 1.7, 0.8, 0.04, 0.45, col); wing(-12.5, 2.4, 10.5, 2.6, 0.3, 0, 0.5, col); fin(-12.6, 4.2, 4.8, 3.0, 3.0, 0.4, col);
        for (const y of [-11, -5, 5, 11]) { box(3.5, 6.6, 0.7, 0.75, 1.2 + Math.abs(y) * 0.04, 2.6, 1.2 + Math.abs(y) * 0.04, 2.6, '#4a5048', y); disk(6.7, y, 1.9 + Math.abs(y) * 0.02, 1.7, '#c8d0dc', 0.22, true); }
        gear([[3, -5], [3, 5], [-11, 0]], 1.4); sp([[7.4, 3.55], [9.0, 3.5], [8.7, 4.05], [7.7, 4.1]], '#8fb0c4'); sp([[2.5, 3.5], [4.5, 3.5], [4.2, 4.1], [2.8, 4.1]], '#8fb0c4'); O_(2.2, 1.35, 0.55, '#3a3f35'); sp([[-12.4, 2.1], [-13.2, 2.3], [-13.2, 2.9], [-12.4, 3.0]], '#8fb0c4'); for (let k2 = 0; k2 < 3; k2++) sp([[-3 - k2 * 2.6, 2.5], [-2.2 - k2 * 2.6, 2.5], [-2.2 - k2 * 2.6, 2.9], [-3 - k2 * 2.6, 2.9]], '#2b3035'); m = { len: 23.5, span: 31.6 }; break;
      case 'courier': col = '#c8ccd0';
        box(-10, 9, 0.6, 1.3, 1.3, 2.6, 0.9, 3.3, col); box(9, 11, 1.3, 0.5, 0.9, 3.3, 1.6, 2.6, col); wing(0, 2.6, 24, 3.4, 0.4, 0, 0.55, col);
        fin(-10.5, 3.6, 4.6, 2.6, 2.6, 0.55, '#46596c'); wing(-13.4, 1.8, 7.5, 7.1, 0.6, 0, 0.6, col);
        for (const y of [-4.2, 4.2]) { box(0.2, 4.6, 0.5, 0.55, 2.6, 3.5, 2.7, 3.5, '#6f777e', y); disk(4.7, y, 3.1, 1.8, '#c8d0dc', 0.22, true); }
        gear([[0.5, -2.6], [0.5, 2.6], [8, 0]], 1.2); for (let k2 = 0; k2 < 8; k2++) sp([[-7 + k2 * 1.9, 2.1], [-6.4 + k2 * 1.9, 2.1], [-6.4 + k2 * 1.9, 2.55], [-7 + k2 * 1.9, 2.55]], '#22303a'); sp([[9, 2.6], [10.3, 2.3], [10.1, 2.75], [9, 3.0]], '#22303a'); m = { len: 21, span: 24 }; break;
      case 'galaxy': col = '#6a7279';
        box(-30, 24, 1.6, 3.4, 4, 7.5, 1.6, 8.2, col); box(24, 31, 3.4, 1.2, 1.6, 8.2, 3.0, 6.6, col); box(16, 26, 1.6, 1.6, 7.8, 9.6, 7.8, 8.4, col);
        wing(-4, 10, 68, 8.2, 8, -0.03, 0.35, col); fin(-30, 10, 11, 7.5, 7, 0.6, col); wing(-38, 5, 21, 18.4, 3, 0, 0.5, col);
        for (const y of [-12, -22, 12, 22]) box(0, 7.5, 1.1, 1.3, 5.2 - Math.abs(y) * 0.02, 7.4, 5.2 - Math.abs(y) * 0.02, 7.4, '#454b52', y);
        gear([[-4, -3], [-4, 3], [3, -3], [3, 3], [22, 0]], 1.6); sp([[24, 6.4], [27.5, 6.0], [27.0, 7.0], [24.2, 7.4]], '#1a242c'); m = { len: 61, span: 68 }; break;
      case 'b2': col = '#2e3338';
        box(-4, 7, 1.6, 0.2, 0.9, 2.6, 1.3, 1.9, col);
        for (const s of [-1, 1]) {
          add([[7.5, 0, 1.8], [-8.5, s * 26, 1.5], [-10, s * 24, 1.5], [-6, s * 18, 1.6], [-8, s * 14, 1.6], [-4, s * 8, 1.7], [-6, s * 3, 1.8], [-4, 0, 1.9]], col);
          add([[7.5, 0, 1.3], [-8.5, s * 26, 1.35], [-10, s * 24, 1.35], [-6, s * 18, 1.3], [-8, s * 14, 1.3], [-4, s * 8, 1.2], [-6, s * 3, 1.0], [-4, 0, 1.0]], col);
          add([[-8.5, s * 26, 1.35], [-8.5, s * 26, 1.5], [-10, s * 24, 1.5], [-10, s * 24, 1.35]], col);
          box(-5, 2, 1.2, 1.0, 1.9, 2.6, 1.9, 2.2, '#3d434a', s * 5);
        }
        box(3, 5.2, 0.8, 0.4, 2.5, 2.9, 2.2, 2.6, '#0c1217'); gear([[-1, -4], [-1, 4], [5, 0]], 1.0); sp([[3.2, 2.3], [5, 2.15], [4.6, 2.55], [3.4, 2.65]], '#0c1217'); m = { len: 21, span: 52 }; break;
      case 'airship': col = '#4f565c';
        hull(-55, 60, 10, 14, col);
        for (const [y, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) add([[-50, y * 6.5, 14 + z * 6.5], [-38, y * 8.5, 14 + z * 8.5], [-52, y * 17, 14 + z * 17], [-58, y * 15, 14 + z * 15]], '#3a4046');
        box(12, 26, 1.6, 1.8, 2.2, 4.6, 2.2, 4.4, '#2f3439'); ln.push([18, 0, 2.2, 0.3, 0.05]); for (let k2 = 0; k2 < 6; k2++) sp([[13 + k2 * 2.2, 3.4], [14.2 + k2 * 2.2, 3.4], [14.2 + k2 * 2.2, 4.0], [13 + k2 * 2.2, 4.0]], '#8d9498'); m = { len: 118, span: 34 }; break;
      case 'huey': col = '#525b49';
        box(-1.4, 2.4, 1.1, 1.0, 0.6, 2.6, 0.7, 2.4, col); box(2.4, 3.6, 1.0, 0.6, 0.7, 2.4, 0.9, 1.9, '#7da2b4');
        box(-8.4, -1.4, 0.2, 0.45, 1.6, 2.0, 1.4, 2.4, col); fin(-8.6, 0.9, 1.6, 1.8, 0.5, 0.6, col); wing(-6.6, 0.6, 2.4, 1.6, 0, 0, 1, col);
        box(-0.4, 0.8, 0.35, 0.35, 2.6, 3.1, 2.6, 3.1, '#3c4237'); disk(0.2, 0, 3.2, 7.3, '#cfd6de', 0.18); SD.push({ t: 'trotor', x: -8.2, z: 2.6, r: 1.3 });
        for (const s of [-1, 1]) { box(-1.8, 2.8, 0.06, 0.06, 0, 0.12, 0, 0.12, '#22262a', s * 1.2); ln.push([-0.6, s * 1.2, 0.6, 0.1, 0.08]); ln.push([1.8, s * 1.2, 0.6, 0.1, 0.08]); }
        sp([[0.2, 1.4], [1.6, 1.4], [1.6, 2.2], [0.2, 2.2]], '#7da2b4'); sl(-1.2, 1.0, -1.2, 2.4, '#3c4237', 0.06); m = { len: 12, span: 14.6 }; break;
      case 'tiger': col = '#434d40';
        box(-1.8, 2.8, 0.6, 0.55, 0.7, 2.2, 0.8, 1.9, col); box(2.8, 4.4, 0.55, 0.2, 0.8, 1.9, 1.0, 1.5, col); box(-0.4, 3.2, 0.45, 0.4, 2.2, 2.7, 1.9, 2.3, '#5f8193');
        box(-8.2, -1.8, 0.18, 0.4, 1.5, 1.9, 1.3, 2.1, col); fin(-8.4, 0.9, 1.6, 1.7, 0.5, 0.6, col); wing(-0.2, 1.1, 4.2, 1.3, 0, 0, 1, col);
        disk(0.3, 0, 3.0, 6.5, '#cfd6de', 0.18); gear([[0, -1], [0, 1], [-6.8, 0]], 0.8); SD.push({ t: 'trotor', x: -8.0, z: 2.3, r: 1.1 }); sl(4.3, 1.1, 5.0, 0.95, '#202428', 0.12); m = { len: 12.6, span: 13 }; break;
      case 'blackhawk': col = '#363b42';
        box(-2.4, 3.2, 1.2, 1.0, 0.6, 2.7, 0.8, 2.4, col); box(3.2, 4.6, 1.0, 0.5, 0.8, 2.4, 1.0, 1.8, '#1f2a33');
        box(-9.4, -2.4, 0.25, 0.5, 1.7, 2.2, 1.5, 2.6, col); fin(-10, 1.4, 2.2, 1.9, 0.9, 0.6, col); wing(-9, 1.0, 4.2, 1.7, 0, 0, 1, col);
        box(-1.4, 1.6, 0.6, 0.6, 2.7, 3.3, 2.4, 3.1, '#454b53'); disk(0, 0, 3.5, 8.2, '#cfd6de', 0.16); gear([[1.2, -1.3], [1.2, 1.3], [-8.6, 0]], 0.7); SD.push({ t: 'trotor', x: -9.4, z: 2.6, r: 0.9 }); sp([[0.4, 1.5], [2.2, 1.5], [2.2, 2.3], [0.4, 2.3]], '#1f2a33'); sl(4.5, 1.1, 5.2, 1.0, '#1b1e22', 0.12); m = { len: 15, span: 16.4 }; break;
      case 'gunship': col = '#4a5156';
        box(-12, 11, 1.4, 2.0, 2.4, 5.0, 1.0, 5.2, col); box(11, 15, 2.0, 0.8, 1.0, 5.2, 2.2, 4.0, col); wing(0, 4.2, 40, 5.4, 0.4, 0, 0.55, col);
        fin(-15, 5, 8, 5.0, 3.4, 0.5, col); wing(-15.6, 3, 16, 5.4, 1.2, 0, 0.5, col); box(-15, -12, 0.8, 1.4, 4.2, 5.2, 2.4, 5.0, col);
        for (const y of [-14, -7, 7, 14]) { box(0.6, 6.4, 0.7, 0.8, 4.4, 5.6, 4.4, 5.6, '#30353a', y); disk(6.5, y, 5.0, 2.0, '#c8d0dc', 0.22, true); }
        gear([[0, -2.2], [0, 2.2], [10, 0]], 1.2); sp([[12, 4.3], [14, 3.8], [13.5, 4.5], [12, 4.8]], '#1a242c'); for (let k2 = 0; k2 < 3; k2++) sl(-2 - k2 * 3, 2.8, -2.6 - k2 * 3, 2.7, '#202428', 0.18); m = { len: 30, span: 40 }; break;
    }
    return { F, ln, col, m, SD };
  }
  function shadeCol(hex, k, mix, mixK) {
    let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    if (mix) { const r2 = parseInt(mix.slice(1, 3), 16), g2 = parseInt(mix.slice(3, 5), 16), b2 = parseInt(mix.slice(5, 7), 16); r += (r2 - r) * mixK; g += (g2 - g) * mixK; b += (b2 - b) * mixK; }
    return 'rgb(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ')';
  }
  function faceLight(p) {   // Helligkeit aus der Flächennormalen: oben hell, Seiten mittel, unten dunkel
    const a = p[0], b = p[1], c2 = p[2] || p[0];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    return 0.62 + 0.3 * Math.abs(nz) + 0.12 * Math.abs(nx);
  }
  const craftCache = {};
  const craft = (k) => { k = WR_ALIAS[k] || k; return craftCache[k] || (craftCache[k] = craftModel(k)); };
  // Seitenansicht, Nase nach rechts: Szenen 1–3. Größe wächst nur mäßig mit der echten Länge.
  // in vierfacher Auflösung zeichnen und weich herunterrechnen: auch winzige Fahrzeuge bleiben saubere Silhouetten
  let ss4 = null, ss2 = null;
  function ssInto(dst, fn) {   // fn zeichnet in vierfacher Auflösung, Ergebnis wird geglättet auf dst gelegt
    if (!ss4) { ss4 = mk(W * 4, H * 4); ss2 = mk(W * 2, H * 2); }
    const a4 = ss4.getContext('2d'), a2 = ss2.getContext('2d');
    a4.setTransform(1, 0, 0, 1, 0, 0); a4.clearRect(0, 0, W * 4, H * 4); a4.setTransform(4, 0, 0, 4, 0, 0); a4.save(); fn(a4); a4.restore();
    a2.clearRect(0, 0, W * 2, H * 2); a2.imageSmoothingEnabled = true; a2.imageSmoothingQuality = 'high'; a2.drawImage(ss4, 0, 0, W * 2, H * 2);
    dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0); dst.imageSmoothingEnabled = true; dst.imageSmoothingQuality = 'high'; dst.drawImage(ss2, 0, 0, W, H); dst.restore();
  }
  function craftSide(c, key, x, y, s, mix, mixK, t, al) {
    if (!ss4) { ss4 = mk(W * 4, H * 4); ss2 = mk(W * 2, H * 2); }
    const a4 = ss4.getContext('2d'), a2 = ss2.getContext('2d');
    a4.setTransform(1, 0, 0, 1, 0, 0); a4.clearRect(0, 0, W * 4, H * 4); a4.setTransform(4, 0, 0, 4, 0, 0);
    const r = craftSideRaw(a4, key, x, y, s, mix, mixK, t, 1);
    a2.clearRect(0, 0, W * 2, H * 2); a2.imageSmoothingEnabled = true; a2.imageSmoothingQuality = 'high'; a2.drawImage(ss4, 0, 0, W * 2, H * 2);
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    const ga = c.globalAlpha; c.globalAlpha = al == null ? 1 : al; c.drawImage(ss2, 0, 0, W, H); c.globalAlpha = ga; c.imageSmoothingEnabled = sm;
    return r;
  }
  function craftSideRaw(c, key, x, y, s, mix, mixK, t, al) {
    al = al == null ? 1 : al;
    const M = craft(key), u = s * 2.6 * Math.pow(7.6 / M.m.len, 0.68);
    let x0 = 1e9, x1 = -1e9, z1 = 0; for (const f of M.F) for (const p of f.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[2]); }
    const mx = (x0 + x1) / 2, mz = z1 / 2, pr = (p) => [x + (p[0] - mx) * u, y - (p[2] - mz) * u];
    const fs = M.F.map((f) => [f, f.pts.reduce((m, p) => m + p[1], 0) / f.pts.length]).sort((a, b) => b[1] - a[1]);
    for (const [f] of fs) { c.globalAlpha = f.a * al; const q = f.pts.flatMap(pr); const k2 = faceLight(f.pts) * 0.9; P(c, q, f.a < 1 ? f.col : shadeCol(f.col, k2, mix, mixK));
      if (f.a >= 1 && u >= 2.5) { c.strokeStyle = shadeCol(f.col, k2 * 0.72, mix, mixK); c.lineWidth = 0.5; c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.closePath(); c.stroke(); } }
    c.globalAlpha = al;
    for (const [lx, ly, z0, z1b, w] of M.ln) { const [a1, b1] = pr([lx, ly, z0]), [a2, b2] = pr([lx, ly, z1b]); L(c, a1, b1, a2, b2, shadeCol('#22262a', 1, mix, mixK * 0.5), Math.max(0.6, w * u * 2)); }
    const sh = (col, k2) => shadeCol(col, k2 || 0.95, mix, mixK);
    for (const d of M.SD) {
      if (d.t === 'foil') {   // Tragflächenprofil von der Seite – sonst wären Flügel unsichtbar dünn
        const th = Math.max(d.th * 2.2, 1.3 / u), x = d.x, ch = d.ch, z = d.z;
        c.globalAlpha = al; P(c, [pr([x, 0, z + th * 0.4]), pr([x + ch * 0.25, 0, z + th]), pr([x + ch * 0.85, 0, z + th * 0.85]), pr([x + ch, 0, z + th * 0.45]), pr([x + ch * 0.9, 0, z]), pr([x + ch * 0.3, 0, z - th * 0.1])].flat(), sh(d.col, 0.82));
      } else if (d.t === 'prop') {   // Propellerscheibe, unscharf
        const [a, b] = pr([d.x, 0, d.z]); c.globalAlpha = al * 0.35; c.fillStyle = sh('#c8d0dc', 1); c.beginPath(); c.ellipse(a, b, Math.max(0.6, 0.12 * u), d.r * u, 0, 0, 6.283); c.fill();
        c.globalAlpha = al; O(c, a, b, Math.max(0.6, 0.22 * u), sh('#3a3f45'));
      } else if (d.t === 'rotor') {   // Hauptrotor von der Seite: lange, unscharfe Linie
        const [a, b] = pr([d.x, 0, d.z]); c.globalAlpha = al * 0.45; c.fillStyle = sh('#aab2bc', 1); c.beginPath(); c.ellipse(a, b, d.r * u, Math.max(0.5, 0.18 * u), 0, 0, 6.283); c.fill();
        c.globalAlpha = al; L(c, a - d.r * u * (0.6 + 0.4 * Math.sin(t * 9)), b, a + d.r * u * (0.6 + 0.4 * Math.sin(t * 9)), b, sh('#2a2e33'), Math.max(0.5, 0.08 * u));
      } else if (d.t === 'trotor') {   // Heckrotor: kleine runde Scheibe
        const [a, b] = pr([d.x, 0, d.z]); c.globalAlpha = al * 0.35; O(c, a, b, d.r * u, sh('#aab2bc', 1)); c.globalAlpha = al;
      } else if (d.t === 'poly') { c.globalAlpha = al; P(c, d.pts.map((q) => pr([q[0], 0, q[1]])).flat(), sh(d.col, 1));
      } else if (d.t === 'line') { c.globalAlpha = al; const [a1, b1] = pr([d.x1, 0, d.z1]), [a2, b2] = pr([d.x2, 0, d.z2]); L(c, a1, b1, a2, b2, sh(d.col, 1), Math.max(0.5, d.w * u));
      } else if (d.t === 'dot') { c.globalAlpha = al; const [a, b] = pr([d.x, 0, d.z]); O(c, a, b, d.r * u, sh(d.col, 1)); }
    }
    c.globalAlpha = 1;
    return { nose: (x1 - mx) * u, tail: (mx - x0) * u };
  }
  // Szene 5: eine schlichte Holzbank auf den Wolken, von hinten gesehen (Koordinaten wie drawSitting)
  function drawBench(c, part) {
    const y = 126, x0 = 144, x1 = 178, wd = '#6e5440', wd2 = '#57422f', wd3 = '#8a6c52';
    if (part === 'back') {
      for (const lx of [x0 + 2, x1 - 3]) { c.fillStyle = wd2; c.fillRect(lx, y + 3.5, 1.2, 9); }   // Beine
      P(c, [x0 - 0.5, y + 2.6, x1 + 0.5, y + 2.6, x1 + 1, y + 4.4, x0 - 1, y + 4.4], wd3);   // Sitzfläche, man sieht ein wenig darauf
      L(c, x0 - 1, y + 4.4, x1 + 1, y + 4.4, wd2, 0.6);
    } else {
      for (const lx of [x0 + 1.5, x1 - 2.5]) { c.fillStyle = wd2; c.fillRect(lx, y - 3.5, 1.1, 8); }   // Pfosten der Lehne
      for (const [a, b] of [[y - 3.2, 1.3], [y - 0.4, 1.3]]) { P(c, [x0, a, x1, a, x1, a + b, x0, a + b], wd); L(c, x0, a, x1, a, wd3, 0.4); }   // zwei Latten der Lehne
      for (const ax of [x0 - 1, x1 + 1]) L(c, ax, y - 0.2, ax, y + 3, wd2, 0.9);   // Armlehnen-Enden
    }
  }
  // Szene 5: beide sitzen auf dem Wolkenrand, von hinten, aus der Ferne
  function drawSitting(c, t, who) {
    if (who === 'angel') {
      const x = 164.5, y = 126, b = Math.sin(t * 0.6) * 0.3;
      for (const [ry, rot, len] of [[-8, 1.05, 10], [-6.5, 1.3, 16], [-5, 1.5, 9]]) for (const sx of [-1, 1]) { c.save(); c.translate(x + sx * 1, y + ry + b); c.scale(sx, 1); c.rotate(rot + Math.sin(t * 0.7 + rot * 3) * 0.03); blade(c, len, 2.6, 0.02, '#9cbde9'); c.restore(); }   // sechs Flügel, angelegt
      P(c, [x - 1.6, y - 7 + b, x + 1.6, y - 7 + b, x + 2.2, y + 4, x - 2.2, y + 4], '#ffffff');   // schmaler Rücken
      c.save(); c.translate(x - 1, y - 8.8 + b); c.rotate(-0.35); hair(c, 0, 0.2, 0.32, t, 1); c.restore();   // Haar weht zur Seite
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - 1, y - 8.8 + b, 1.5, 2.1, -0.35, 0, 6.283); c.fill();   // Kopf, an seine Schulter gelehnt
      c.strokeStyle = 'rgba(110,175,250,.9)'; c.lineWidth = 0.5; c.beginPath(); c.arc(x - 1.2, y - 9 + b, 2.9, 0, 6.283); c.stroke();   // blaue Krone
    } else if (who === 'wrap') {
      const x = 164.5, y = 126, b = Math.sin(t * 0.6) * 0.3;
      for (const [rot, len, w] of [[3.0, 13, 3], [3.25, 11, 2.6]]) { c.save(); c.translate(x - 1, y - 7 + b); c.rotate(rot); blade(c, len, w, -0.04, '#a9c6ee'); c.restore(); }
    } else {
      const x = 157, y = 126;
      P(c, [x - 3.4, y - 8, x + 3.4, y - 8, x + 3.8, y + 4, x - 3.8, y + 4], '#5b4634');   // Jacke
      P(c, [x - 3.4, y - 8, x + 3.4, y - 8, x + 2.6, y - 6.8, x - 2.6, y - 6.8], '#7a6047');
      L(c, x + 3.2, y - 7, x + 5.4, y + 1, '#4e3b2c', 1.8); L(c, x - 3.2, y - 7, x - 5, y + 1, '#4e3b2c', 1.8);   // Arme, aufgestützt
      P(c, [x + 0.5, y - 7.6, x + 2, y - 7.6, x + 7 + Math.sin(t * 1.3) * 1.5, y - 5, x + 6.5 + Math.sin(t * 1.3) * 1.5, y - 4.2], '#a65a3c');   // Schal weht zu ihr hin
      O(c, x + 0.9, y - 10.4, 2.3, '#4a3a2c');                                                 // Kopf mit Kappe, zu ihr geneigt
    }
  }
  function glowFig(c, t, alpha, glow, outline, oa, soft) {   // Ebene in Licht hüllen: weicher Schein + Umriss + Gestalt + Nachbild
    const b1 = bl1.getContext('2d'), b2 = bl2.getContext('2d');
    b1.clearRect(0, 0, bl1.width, bl1.height); b1.imageSmoothingEnabled = true; b1.drawImage(fig, 0, 0, bl1.width, bl1.height);
    b2.clearRect(0, 0, bl2.width, bl2.height); b2.imageSmoothingEnabled = true; b2.drawImage(fig, 0, 0, bl2.width, bl2.height);
    const c2 = lc; c2.imageSmoothingEnabled = true; c2.globalCompositeOperation = 'lighter';
    c2.globalAlpha = glow; c2.drawImage(bl2, 0, 0, W, H); c2.globalAlpha = glow * 0.7; c2.drawImage(bl1, 0, 0, W, H);
    c2.imageSmoothingEnabled = false; c2.globalCompositeOperation = 'source-over';
    if (outline && soft) { const tc = tint.getContext('2d'); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, W, H); tc.drawImage(fig, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = outline; tc.fillRect(0, 0, W, H);
      const sb = blT.getContext('2d'); sb.clearRect(0, 0, blT.width, blT.height); sb.imageSmoothingEnabled = true; sb.drawImage(tint, 0, 0, blT.width, blT.height);
      c2.imageSmoothingEnabled = true; c2.globalAlpha = oa * alpha; c2.drawImage(blT, 0, 0, W, H); c2.drawImage(blT, 0, 1, W, H); c2.imageSmoothingEnabled = false;
      c2.imageSmoothingEnabled = true; c2.globalAlpha = oa * 0.5 * alpha; c2.drawImage(tint, 0, 0); c2.imageSmoothingEnabled = false; }
    else if (outline) { const tc = tint.getContext('2d'); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, W, H); tc.drawImage(fig, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = outline; tc.fillRect(0, 0, W, H);
      c2.globalAlpha = (oa || 0.18) * alpha; for (const [ox, oy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) c2.drawImage(tint, ox, oy); }
    c2.globalAlpha = alpha * (Math.random() < 0.03 ? 0.6 : 1); c2.drawImage(fig, 0, 0);
    c2.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { c2.globalAlpha = soft ? 0.05 : 0.12; c2.drawImage(fig, Math.round(Math.sin(t * (2.1 + k) + k * 2) * 2), Math.round(Math.cos(t * (1.7 + k * 0.6) + k) * 1.5) - k); }   // zitternde Nachbilder
    c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
  }
  function whiteOut(c, x, y, r, a, blue) {   // blendendes Weiß um sie herum: man ahnt nur noch die Umrisse
    c.globalCompositeOperation = 'lighter';
    const k = blue ? ['235,244,255', '215,232,255', '200,222,255'] : ['255,253,246', '255,250,236', '255,245,225'];
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + k[0] + ',' + a + ')'); g.addColorStop(0.5, 'rgba(' + k[1] + ',' + a * 0.45 + ')'); g.addColorStop(1, 'rgba(' + k[2] + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = 'source-over';
  }
  // Ablauf: 0–6.5 s die Form vor dem Flugzeug, flutet den Himmel · 5.6–8.6 s heller als alles · bis 16 s sie, von vorn, Flügel ab 10 s · danach von hinten
  // Ablauf: 1 groß 0–6.5 · 2 Blitz 6.5–9.5 · 3 menschengroß vor dem Flugzeug 9.5–14 · 4 Offenbarung 14–22.5 · 5 nebeneinander ab 22.5
  const S2 = 6.5, S3 = 9.5, S4 = 14, S5 = 22.5;
  function skyRays(c, t, a) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283 + t * 0.02, q2 = q + 0.08; c.fillStyle = 'rgba(255,240,210,' + a * (0.05 + 0.03 * Math.sin(t * 0.4 + i * 1.7)) + ')'; c.beginPath(); c.moveTo(SX, SY); c.lineTo(SX + Math.cos(q) * 400, SY + Math.sin(q) * 400); c.lineTo(SX + Math.cos(q2) * 400, SY + Math.sin(q2) * 400); c.closePath(); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  function renderAngel(t, dt) {
    const c = lc; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
    if (!fig) { fig = mk(W, H); fx = fig.getContext('2d'); bl1 = mk(W / 4, H / 4); bl2 = mk(W / 10, H / 10); tint = mk(W, H); blT = mk(W / 3, H / 3); }
    const f = fx; f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, H);
    const breathe = 0.88 + 0.08 * Math.sin(t * 0.9) + 0.04 * Math.sin(t * 2.3 + 1);
    const off = (t * 3) % (W * 2), cloudsOn = () => { c.drawImage(clouds, -off, H - 50); c.drawImage(clouds, W * 2 - off, H - 50); };
    let wh = t < 1.5 ? 1 - t / 1.5 : 0;
    if (t < S2) {                                                   // 1: die große Form, das Flugzeug winzig davor
      c.drawImage(aBg, 0, 0);
      const flood = ease(clamp01((t - 1.5) / 4.5));
      c.fillStyle = 'rgba(14,20,34,' + (0.82 * (1 - flood)) + ')'; c.fillRect(0, 0, W, H);
      const cx = 178, cy = 76 + Math.sin(t * 0.6) * 2;
      c.globalCompositeOperation = 'lighter';
      const lg = c.createRadialGradient(cx, cy, 0, cx, cy, 40 + flood * 260); lg.addColorStop(0, 'rgba(255,248,225,' + (0.25 + 0.6 * flood) + ')'); lg.addColorStop(1, 'rgba(255,235,200,0)');
      c.fillStyle = lg; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t * 0.05, a2 = a + 0.06; c.fillStyle = 'rgba(255,244,220,' + (0.05 + 0.12 * flood) + ')'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400); c.lineTo(cx + Math.cos(a2) * 400, cy + Math.sin(a2) * 400); c.closePath(); c.fill(); }
      c.globalCompositeOperation = 'source-over';
      drawScary(f, cx, cy, 1.5 + t * 0.03, t);
      glowFig(c, t, 0.92, 0.15 + 0.35 * flood, '#3a3a48');
      craftSide(c, plane, 62 + t * 4, 104 + Math.sin(t * 0.7) * 1.2, 0.7, '#2e3346', 0.75, t);
      cloudsOn();
      if (t > S2 - 0.6) wh = Math.max(wh, (t - (S2 - 0.6)) / 0.6);
    } else if (t < S3) {                                            // 2: Licht füllt den Himmel, das Flugzeug kaum zu sehen
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(250, 80, 0, 250, 80, 150); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
      craftSide(c, plane, 120, 96, 2.4, '#7c8496', 0.85, t, 0.2 + 0.06 * Math.sin(t * 3));
      if (t > S3 - 0.5) wh = Math.max(wh, (t - (S3 - 0.5)) / 0.5 * 0.4);
    } else if (t < S4) {                                            // 3: das Licht verebbt – sie ist nur so groß wie ein Mensch
      c.drawImage(aBg, 0, 0); skyRays(c, t, 1);
      const px = 118 + (t - S3) * 1.5, py = 96 + Math.sin(t * 0.7) * 1;
      const nx = craftSide(c, plane, px, py, 3.2, '#3a3f54', 0.6, t).nose + 22;
      drawSmallAngel(f, px + nx, py - 2 + Math.sin(t * 0.9) * 1.2, t);
      glowFig(c, t, 1, 0.45, '#7f9cc4', 0.4); whiteOut(c, px + nx, py - 3, 14, 0.22 * breathe);
      cloudsOn();
      wh = Math.max(wh, 0.6 * (1 - clamp01((t - S3) / 1.6)));
      if (t > S4 - 0.7) wh = Math.max(wh, (t - (S4 - 0.7)) / 0.7);
    } else if (t < S5) {                                            // 4: die Offenbarung, fast nur weißes Licht
      const bg = c.createRadialGradient(160, 84, 10, 160, 84, 220); bg.addColorStop(0, '#f6faff'); bg.addColorStop(0.5, '#d9e8f9'); bg.addColorStop(1, '#9dbde6');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const x = 160 + (i - 4.5) * 34 + Math.sin(t * 0.3 + i) * 6; c.fillStyle = 'rgba(' + (i % 4 ? '190,215,250' : '235,230,200') + ',' + (0.08 + 0.04 * Math.sin(t * 0.8 + i)) + ')'; c.beginPath(); c.moveTo(x - 4, 0); c.lineTo(x + 4, 0); c.lineTo(x + 30, H); c.lineTo(x - 30, H); c.closePath(); c.fill(); }   // Lichtvorhänge
      c.globalCompositeOperation = 'source-over';
      const wk = ease(clamp01((t - (S4 + 1.8)) / 4.5)), cx = 160, cy = 82 + Math.sin(t * 0.5) * 1.2;
      ssInto(f, (g) => drawSeraph(g, cx, cy, 1.05, t, wk));
      glowFig(c, t, 0.97, 0.1 + 0.06 * wk, '#4f86cc', 0.75, true);
      whiteOut(c, cx, cy - 30, 12, 0.12 * breathe, true);
      wh = Math.max(wh, 1 - clamp01((t - S4) / 1.4));
      if (t > S5 - 0.8) wh = Math.max(wh, (t - (S5 - 0.8)) / 0.8);
    } else {                                                        // 5: nebeneinander, aus der Ferne, Blick zum Horizont
      // die Kamera beginnt nah bei den beiden und zieht langsam auf
      const z = 1 + 0.65 * (1 - ease(clamp01((t - S5 - 1.2) / 5.5))), FX = 163, FY = 118;
      const cam = (k) => { k.translate(FX, FY); k.scale(z, z); k.translate(-FX, -FY); };
      const pair = (k) => { cam(k); k.translate(160, 121); k.scale(1.35, 1.35); k.translate(-160, -126); };
      c.save(); cam(c); c.imageSmoothingEnabled = true; c.drawImage(aBg, 0, 0); c.imageSmoothingEnabled = false; skyRays(c, t, 0.7);
      const hz = c.createRadialGradient(160, 122, 0, 160, 122, 170); hz.addColorStop(0, 'rgba(220,235,255,.35)'); hz.addColorStop(1, 'rgba(190,215,250,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = hz; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
      c.restore();
      c.fillStyle = 'rgba(30,50,100,.3)'; c.fillRect(0, 0, W, H);
      c.save(); pair(c); drawBench(c, 'back'); c.restore();                                         // die Bank: Sitzfläche und Beine
      ssInto(f, (g) => { pair(g); drawSitting(g, t, 'angel'); });
      glowFig(c, t, 1, 0.1, '#5d8fd0', 0.5, true);
      c.save(); cam(c); whiteOut(c, 167, 108, 11, 0.07 * breathe, true); c.restore();
      c.save(); pair(c); drawSitting(c, t, 'pilot'); c.restore();
      f.clearRect(0, 0, W, H); ssInto(f, (g) => { pair(g); drawSitting(g, t, 'wrap'); });   // ihr Flügel um seine Schultern
      glowFig(c, t, 0.85, 0.06, '#5d8fd0', 0.4, true);
      c.save(); pair(c); drawBench(c, 'front'); c.restore();                                        // Lehne, von hinten vor ihren Rücken
      c.save(); cam(c); cloudsOn(); c.restore();
      c.fillStyle = 'rgba(110,150,225,.13)'; c.fillRect(0, 0, W, H);
      wh = Math.max(wh, 1 - clamp01((t - S5) / 1.6));
    }
    if (t >= S3) {
      if (motes.length < 70) motes.push({ x: Math.random() * W, y: H + 2, v: 3 + Math.random() * 6, ph: Math.random() * 6.3 });
      if (t >= S4 && t < S5 && Math.random() < dt * 1.2) feathers.push({ x: 160 + (Math.random() - 0.5) * 100, y: 30 + Math.random() * 40, v: 4 + Math.random() * 3, ph: Math.random() * 6.3 });
    }
    const blue = t >= S4 && t < S5;
    c.globalCompositeOperation = blue ? 'source-over' : 'lighter';
    for (const m of motes) { m.y -= m.v * dt; m.x += Math.sin(t + m.ph) * 3 * dt; const a = 0.35 + 0.35 * Math.sin(t * 2 + m.ph); c.fillStyle = blue ? 'rgba(160,200,240,' + a + ')' : 'rgba(255,226,160,' + a + ')'; c.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); }
    c.globalCompositeOperation = 'source-over';
    motes = motes.filter((m) => m.y > -2);
    for (const fe of feathers) { fe.y += fe.v * dt; fe.x += Math.sin(t * 1.4 + fe.ph) * 8 * dt; c.fillStyle = blue ? 'rgba(200,220,245,.9)' : 'rgba(255,255,255,.9)'; c.fillRect(Math.round(fe.x), Math.round(fe.y), 2, 1); }
    feathers = feathers.filter((fe) => fe.y < H - 30 && (t < S5 || fe.y < H));
    if (t >= S5) feathers = [];
    if (wh > 0) { c.fillStyle = 'rgba(255,252,244,' + Math.min(1, wh) + ')'; c.fillRect(0, 0, W, H); }
    present(t);
  }
  function present(t) {
    const ow = out.width, oh = out.height, o = out.getContext('2d');
    o.imageSmoothingEnabled = false;
    const z = 1 + Math.min(0.12, t * 0.0016), sw = W / z, sh = H / z, sx = (W - sw) * 0.52, sy = (H - sh) * 0.62;
    const scale = Math.max(ow / sw, oh / sh), dw = sw * scale, dh = sh * scale;
    o.fillStyle = '#000'; o.fillRect(0, 0, ow, oh);
    o.drawImage(low, sx, sy, sw, sh, (ow - dw) / 2, (oh - dh) / 2, dw, dh);
  }

  /* ===== Shrieker: der Pilotensitz im dunklen Wrack. Blut auf Lehne und Sitzfläche, die Gurte noch geschlossen, niemand darin ===== */
  let seatC = null, drips = [], motes2 = [];
  function seatBuild() {
    seatC = mk(W, H); const c = seatC.getContext('2d'); c.imageSmoothingEnabled = false;
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#07090d'); gr.addColorStop(1, '#0b0d11'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // Rumpfwände mit Spanten und Nieten
    P(c, [0, 0, 70, 0, 92, 180, 0, 180], '#13171c'); P(c, [320, 0, 250, 0, 228, 180, 320, 180], '#12161b');
    for (let i = 0; i < 4; i++) { L(c, 18 + i * 14, 0, 30 + i * 17, 180, '#0c0f13', 2); L(c, 302 - i * 14, 0, 290 - i * 17, 180, '#0b0e12', 2); }
    for (let y = 8; y < 180; y += 12) { O(c, 60 + y * 0.12, y, 0.8, '#262c33'); O(c, 260 - y * 0.12, y, 0.8, '#252b32'); }
    // zerbrochene Haube oben: kaltes Licht fällt herein
    P(c, [70, 0, 250, 0, 236, 22, 84, 22], '#0f141a');
    P(c, [120, 0, 205, 0, 188, 14, 132, 18], '#1a2330');
    L(c, 140, 0, 152, 16, '#3a4656'); L(c, 175, 0, 166, 15, '#33404f'); L(c, 152, 16, 166, 15, '#2c3744');
    // Sitzgestell
    P(c, [112, 150, 208, 150, 214, 168, 106, 168], '#1a1d21'); L(c, 116, 168, 112, 180, '#202429', 3); L(c, 204, 168, 208, 180, '#202429', 3);
    // Rückenlehne (abgewetztes Leder) mit Steppnähten
    P(c, [122, 40, 198, 40, 204, 132, 116, 132], '#3a2a22');
    P(c, [126, 44, 194, 44, 199, 128, 121, 128], '#45322a');
    for (let x = 134; x <= 186; x += 13) L(c, x, 46, x + (x - 160) * 0.06, 126, '#2c1f19');
    for (let y = 62; y < 128; y += 22) L(c, 124, y, 197, y, '#30231c');
    P(c, [134, 20, 186, 20, 190, 42, 130, 42], '#3d2c24'); P(c, [138, 23, 182, 23, 185, 39, 135, 39], '#4a362d');   // Kopfstütze
    // Sitzfläche in Aufsicht
    P(c, [110, 128, 210, 128, 222, 152, 98, 152], '#34261f'); P(c, [116, 131, 204, 131, 213, 148, 107, 148], '#3f2e26');
    // Gurte: geschlossen, als säße noch jemand darin
    const strap = '#6b665a', strapD = '#4a463e';
    P(c, [136, 40, 146, 40, 166, 132, 156, 134], strap); P(c, [184, 40, 174, 40, 154, 132, 164, 134], strap);
    P(c, [118, 134, 152, 134, 152, 140, 118, 142], strapD); P(c, [202, 134, 168, 134, 168, 140, 202, 142], strapD);
    P(c, [151, 128, 169, 128, 170, 142, 150, 142], '#8d8a82'); P(c, [154, 131, 166, 131, 166, 139, 154, 139], '#5d5b55');   // Gurtschloss
    // Blut: große Lache auf der Lehne, Läufe nach unten, Pfütze auf der Sitzfläche, Spritzer ringsum
    let sd = 4242; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const blood = ['#3b0303', '#560606', '#6e0a0a', '#7f0e0b'];
    for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = Math.pow(r(), 0.7) * 26; O(c, 160 + Math.cos(a) * d * 1.1, 78 + Math.sin(a) * d * 0.9, 2 + r() * 6, blood[Math.floor(r() * 3)]); }
    for (let i = 0; i < 14; i++) { const x = 140 + r() * 40, y0 = 80 + r() * 20, len = 20 + r() * 40; c.fillStyle = blood[1 + Math.floor(r() * 2)]; c.fillRect(Math.round(x), y0, 1 + Math.round(r()), len); O(c, x + 0.5, y0 + len, 1.4, blood[2]); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = r(); O(c, 160 + Math.cos(a) * d * 40, 140 + Math.sin(a) * d * 6, 2 + r() * 5, blood[Math.floor(r() * 3)]); }
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 30 + r() * 110; O(c, 160 + Math.cos(a) * d * 1.3, 80 + Math.sin(a) * d * 0.7, 0.5 + r() * 1.4, blood[Math.floor(r() * 4)]); }
    for (let i = 0; i < 12; i++) { const x = 30 + r() * 260, y = 10 + r() * 60; c.fillStyle = blood[1]; c.fillRect(Math.round(x), Math.round(y), 1, 4 + Math.round(r() * 14)); }
    for (let i = 0; i < 6; i++) O(c, 150 + r() * 20, 84 + r() * 16, 1, '#a2201a');   // nasser Glanz
    // Instrumentenbrett im Vordergrund, Gläser gesprungen; die Radioskala glimmt noch
    P(c, [0, 160, 320, 160, 320, 180, 0, 180], '#08090b');
    for (let i = 0; i < 7; i++) { const x = 24 + i * 46; O(c, x, 172, 7, '#14171a'); O(c, x, 172, 5.5, '#0c0e10'); L(c, x - 4, 168, x + 3, 175, '#2a2f34'); }
    c.fillStyle = '#2b1a08'; c.fillRect(250, 166, 26, 7);
    drips = []; motes2 = [];
  }
  function renderSeat(t, dt) {
    const c = lc; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
    c.drawImage(seatC, 0, 0);
    // kaltes Licht durch die Haube, flackert unregelmäßig
    const fl = 0.55 + 0.25 * Math.sin(t * 0.7) + (Math.random() < 0.04 ? -0.4 : 0);
    c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(160, 0, 160, 150); g.addColorStop(0, 'rgba(90,110,140,' + (0.22 * fl) + ')'); g.addColorStop(1, 'rgba(90,110,140,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(128, 0); c.lineTo(200, 0); c.lineTo(232, 155); c.lineTo(96, 155); c.closePath(); c.fill();
    // Radioskala
    c.fillStyle = 'rgba(255,170,60,' + (0.35 + 0.25 * Math.sin(t * 3.1) * Math.sin(t * 1.3)) + ')'; c.fillRect(251, 167, 24, 5);
    c.globalCompositeOperation = 'source-over';
    // Tropfen fallen von der Sitzkante
    if (Math.random() < dt * 0.9) drips.push({ x: 128 + Math.random() * 64, y: 151, v: 0 });
    for (const d of drips) { d.v += 220 * dt; d.y += d.v * dt; c.fillStyle = '#6e0a0a'; c.fillRect(Math.round(d.x), Math.round(d.y), 1, 2); }
    drips = drips.filter((d) => d.y < 166);
    // Schneestaub im Lichtkegel
    if (Math.random() < dt * 8) motes2.push({ x: 130 + Math.random() * 70, y: -2, vx: (Math.random() - 0.5) * 4, vy: 6 + Math.random() * 6 });
    for (const m of motes2) { m.x += m.vx * dt; m.y += m.vy * dt; c.fillStyle = 'rgba(210,220,235,' + (0.5 * fl) + ')'; c.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); }
    motes2 = motes2.filter((m) => m.y < 158);
    // Vignette und langsames Einblenden aus dem Schwarz
    const vg = c.createRadialGradient(160, 90, 40, 160, 90, 190); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.85)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (t < 3) { c.fillStyle = 'rgba(0,0,0,' + (1 - t / 3) + ')'; c.fillRect(0, 0, W, H); }
    present(t);
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000 + skip;
    if (scene === 'angel') renderAngel(t, dt); else if (scene === 'seat') renderSeat(t, dt); else { step(dt, t); render(t); }
    raf = requestAnimationFrame(loop);
  }
  function resize() { if (!out) return; out.width = Math.round(innerWidth / 2); out.height = Math.round(innerHeight / 2); }

  let skip = 0;
  // opts: { plane: aircraft key, scene: 'wild'|'runway'|'water'|'mimic'|'shipmimic', creature, platform }
  function start(host, opts) {
    stop();
    opts = opts || {};
    plane = WRECKS[opts.plane] ? opts.plane : 'prop'; scene = opts.scene || 'wild'; creature = !!opts.creature; platformBg = !!opts.platform; tower = !!opts.tower; bgKind = opts.bg || '';
    seed = 1 + Math.floor(Math.random() * 100000); lightsOut = []; skip = opts.skip || 0;
    low = mk(W, H); lc = low.getContext('2d');
    if (scene === 'angel') { angelBg(); motes = []; feathers = []; } else if (scene === 'seat') seatBuild(); else { drawBg(); drawWreck(); }
    cap = new Float32Array(W); drift = new Float32Array(W); flakes = []; smoke = []; fire = [];
    for (let i = 0; i < 260; i++) flakes.push(flake(false));
    out = document.createElement('canvas'); out.id = 'endCanvas'; host.prepend(out); resize();
    addEventListener('resize', resize);
    running = true; t0 = last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize);
    if (out && out.parentNode) out.parentNode.removeChild(out); out = null;
  }
  return { start, stop, PLANES: Object.keys(WRECKS), _side: (c, k, x, y, s) => craftSide(c, k, x, y, s, null, 0, 0) };
})();
