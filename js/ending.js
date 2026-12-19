'use strict';
/* FLEW BY – Ende: ein Wrack im Schnee, das langsam zugeschneit wird */
const Ending = (function () {
  const W = 320, H = 180, GROUND = 134;
  let cv = null, out = null, low = null, lc = null, bg = null, wreck = null, frost = null;
  let topY = null, cap = null, drift = null, flakes = [], smoke = [], raf = 0, t0 = 0, last = 0, running = false, kind = 'plane';

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  // pseudo-zufällig, aber pro Wrack fest
  let seed = 1; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function groundBase(x) { return GROUND + Math.sin(x * 0.021) * 3 + Math.sin(x * 0.057 + 1.3) * 1.5; }

  /* ---------- Hintergrund: Himmel, Hügel, tote Bäume ---------- */
  function drawBg() {
    bg = mk(W, H); const c = bg.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2b333c'); g.addColorStop(0.55, '#5d6873'); g.addColorStop(1, '#7c8791');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // ferne Hügel in Schichten
    const layers = [[96, '#6b7680', 10, 0.013], [108, '#5f6a74', 8, 0.02], [118, '#55606a', 6, 0.031]];
    for (const [y0, col, amp, fr] of layers) {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) c.lineTo(x, y0 + Math.sin(x * fr + y0) * amp + Math.sin(x * fr * 2.7) * amp * 0.4);
      c.lineTo(W, H); c.closePath(); c.fill();
    }
    // tote Nadelbäume im Dunst
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, far = rnd(), y = 112 + far * 14, h = 8 + far * 14;
      c.fillStyle = far < 0.5 ? 'rgba(70,80,90,.7)' : 'rgba(45,52,60,.85)';
      c.fillRect(Math.round(x), Math.round(y - h), 1, Math.round(h));
      for (let k = 2; k < h; k += 2 + Math.floor(rnd() * 2)) {
        const w = Math.max(1, Math.round((h - k) * 0.25 * rnd()));
        c.fillRect(Math.round(x - w), Math.round(y - h + k), w * 2 + 1, 1);
      }
    }
    // Strommast, schief
    c.fillStyle = 'rgba(40,46,54,.9)';
    c.fillRect(288, 92, 1, 32); c.fillRect(283, 95, 11, 1); c.fillRect(284, 99, 9, 1);
    c.strokeStyle = 'rgba(40,46,54,.6)'; c.beginPath(); c.moveTo(283, 95); c.quadraticCurveTo(250, 104, 214, 99); c.stroke();
  }

  /* ---------- Wrack ---------- */
  function drawWreck() {
    wreck = mk(W, H); const c = wreck.getContext('2d');
    const D = '#252b33', M = '#353d47', L = '#4b545f', R = '#4d3427', B = '#14181d';
    if (kind === 'heli') {
      poly(c, [128, 138, 126, 122, 136, 110, 168, 106, 188, 112, 194, 128, 186, 140], M);   // Kabine
      poly(c, [134, 118, 140, 112, 156, 110, 152, 122], '#1a2027');                          // zerbrochene Scheibe
      poly(c, [136, 110, 168, 106, 170, 109, 138, 113], L);
      poly(c, [190, 120, 238, 128, 240, 133, 192, 128], D);                                  // Heckausleger
      poly(c, [246, 132, 270, 138, 272, 142, 246, 138], D);                                  // abgerissenes Heck
      poly(c, [262, 138, 268, 118, 272, 119, 270, 140], M);                                  // Heckflosse
      poly(c, [160, 106, 164, 104, 166, 107], B);
      c.strokeStyle = L; c.lineWidth = 2;
      c.beginPath(); c.moveTo(163, 105); c.quadraticCurveTo(146, 86, 122, 74); c.stroke();     // verbogene Rotorblätter
      c.beginPath(); c.moveTo(163, 105); c.quadraticCurveTo(196, 108, 214, 126); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.moveTo(163, 105); c.lineTo(150, 126); c.stroke();
      poly(c, [118, 138, 186, 136, 190, 140, 116, 141], D);                                  // Kufe
    } else {
      // vorderer Rumpf, Nase im Schnee
      poly(c, [108, 138, 114, 126, 196, 110, 206, 108, 210, 114, 204, 120, 212, 124, 120, 142], M);
      poly(c, [114, 126, 196, 110, 198, 113, 117, 129], L);                                  // Oberkante
      for (let x = 136; x < 196; x += 9) { const y = 125 - (x - 114) * 0.19; c.fillStyle = B; c.fillRect(x, Math.round(y), 3, 2); }
      poly(c, [196, 110, 206, 108, 210, 114, 204, 120, 212, 124, 198, 128], '#1b2026');      // aufgerissenes Ende
      c.fillStyle = R; c.fillRect(160, 121, 14, 2); c.fillRect(182, 116, 9, 2);
      // hochgeklappter, abgeknickter Flügel
      poly(c, [138, 128, 150, 125, 176, 86, 182, 84, 184, 88, 160, 128], D);
      poly(c, [176, 86, 182, 84, 184, 88, 178, 90], L);
      // flacher Flügel am Boden
      poly(c, [150, 136, 198, 131, 214, 133, 204, 138, 152, 140], D);
      // abgerissenes Heck mit Seitenleitwerk
      poly(c, [228, 130, 262, 122, 268, 126, 264, 132, 232, 137], M);
      poly(c, [240, 127, 249, 98, 258, 98, 260, 125], D);
      poly(c, [249, 98, 258, 98, 258, 101, 248, 102], L);
      c.fillStyle = '#5a2620'; c.fillRect(251, 106, 5, 2);
      poly(c, [258, 124, 280, 120, 282, 123, 262, 128], D);                                  // Höhenleitwerk
      // verbogener Propeller an der Nase
      c.strokeStyle = L; c.lineWidth = 1;
      c.beginPath(); c.moveTo(110, 132); c.quadraticCurveTo(100, 124, 96, 114); c.stroke();
      c.beginPath(); c.moveTo(110, 132); c.quadraticCurveTo(122, 136, 126, 146); c.stroke();
    }
    // verstreute Trümmer
    for (let i = 0; i < 14; i++) {
      const x = 70 + rnd() * 200, y = groundBase(x) - 1 + rnd() * 3, s = 1 + rnd() * 4;
      poly(c, [x, y, x + s, y - s * 0.7, x + s * 1.6, y + 0.5, x + s * 0.4, y + 1.5], rnd() < 0.3 ? R : D);
    }
    // vereiste Version
    frost = mk(W, H); const f = frost.getContext('2d');
    f.drawImage(wreck, 0, 0); f.globalCompositeOperation = 'source-atop'; f.fillStyle = '#c9d3dc'; f.fillRect(0, 0, W, H);
    // oberste Kante je Spalte
    const d = c.getImageData(0, 0, W, H).data; topY = new Float32Array(W).fill(-1);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 40) { topY[x] = y; break; }
  }

  /* ---------- Simulation ---------- */
  function groundY(x, t) {
    const rise = 30 * (1 - Math.exp(-t / 120));                        // Schneedecke wächst
    return groundBase(x) - rise - drift[x];
  }
  function flake(top) {
    const near = Math.random() < 0.35;
    return { x: Math.random() * (W + 120) - 120, y: top ? -Math.random() * 20 : Math.random() * H, v: near ? 22 + Math.random() * 16 : 8 + Math.random() * 10, s: near ? 2 : 1, a: near ? 0.95 : 0.55 + Math.random() * 0.3, ph: Math.random() * 6.28 };
  }
  function step(dt, t) {
    const gust = (window.Snd && Snd.gust) || 0.5;
    const wind = 10 + gust * 34;
    // Schneehauben auf dem Wrack (wachsen, rieseln seitlich ab)
    for (let x = 0; x < W; x++) {
      if (topY[x] >= 0) cap[x] = Math.min(cap[x] + dt * (0.06 + Math.random() * 0.05), 10);
      // Verwehung: der Luv-Seite (links vom Wrack) wächst mehr zu
      const dw = Math.exp(-Math.pow((x - 105) / 26, 2)) * 1.0 + Math.exp(-Math.pow((x - 226) / 14, 2)) * 0.6;
      drift[x] = Math.min(drift[x] + dt * dw * 0.1, 16 * dw + 0.5);
    }
    for (let k = 0; k < 2; k++) for (let x = 1; x < W - 1; x++) cap[x] = cap[x] * 0.8 + (cap[x - 1] + cap[x + 1]) * 0.1;
    // Flocken
    const want = 260 + Math.min(1, t / 20) * 260;
    while (flakes.length < want) flakes.push(flake(true));
    for (const f of flakes) {
      f.y += f.v * dt; f.x += (wind * (f.s > 1 ? 1.2 : 0.8) + Math.sin(t * 1.7 + f.ph) * 6) * dt;
      const xi = Math.round(f.x);
      if (xi >= 0 && xi < W) {
        const surf = topY[xi] >= 0 ? Math.min(topY[xi] - cap[xi], groundY(xi, t)) : groundY(xi, t);
        if (f.y >= surf) { Object.assign(f, flake(true)); continue; }
      }
      if (f.x > W + 4 || f.y > H) Object.assign(f, flake(true));
    }
    // Rauch, der versiegt
    const smokeRate = 14 * Math.exp(-t / 22);
    if (Math.random() < smokeRate * dt) {
      const sx = kind === 'heli' ? 188 : 206, sy = kind === 'heli' ? 112 : 112;
      smoke.push({ x: sx + Math.random() * 4, y: sy, r: 1.5, a: 0.4, life: 0 });
    }
    for (const s of smoke) { s.life += dt; s.y -= dt * (8 + s.life * 2); s.x += dt * wind * 0.55 * Math.min(1, s.life / 2); s.r += dt * 2.2; s.a = 0.38 * Math.max(0, 1 - s.life / 7); }
    smoke = smoke.filter(s => s.a > 0.01);
  }

  /* ---------- Zeichnen ---------- */
  function render(t) {
    const c = lc;
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.drawImage(bg, 0, 0);
    // Wrack, langsam bereift
    c.drawImage(wreck, 0, 0);
    c.globalAlpha = 0.6 * (1 - Math.exp(-t / 90)); c.drawImage(frost, 0, 0); c.globalAlpha = 1;
    // Glut / letztes Licht
    const em = Math.exp(-t / 14);
    if (em > 0.02) {
      const fl = em * (0.6 + Math.random() * 0.4), ex = kind === 'heli' ? 186 : 204, ey = kind === 'heli' ? 118 : 117;
      const g = c.createRadialGradient(ex, ey, 0, ex, ey, 14);
      g.addColorStop(0, 'rgba(255,140,60,' + (0.55 * fl) + ')'); g.addColorStop(1, 'rgba(255,90,30,0)');
      c.fillStyle = g; c.fillRect(ex - 14, ey - 14, 28, 28);
      c.fillStyle = 'rgba(255,190,110,' + fl + ')'; c.fillRect(ex, ey, 2, 1);
    }
    // blinkendes Positionslicht, das erlischt
    const bl = Math.max(0, 1 - t / 40);
    if (bl > 0 && (t % 2.2) < 0.18) { c.fillStyle = 'rgba(255,60,50,' + bl + ')'; kind === 'heli' ? c.fillRect(269, 117, 1, 1) : c.fillRect(253, 97, 2, 1); }
    // Schneehauben
    for (let x = 0; x < W; x++) {
      if (topY[x] < 0 || cap[x] < 0.4) continue;
      const y0 = topY[x] - cap[x], hgt = Math.min(cap[x] + 1, groundY(x, t) - y0);
      if (hgt <= 0) continue;
      c.fillStyle = '#dfe6ec'; c.fillRect(x, Math.round(y0), 1, Math.ceil(hgt * 0.55) + 1);
      c.fillStyle = '#b9c4ce'; c.fillRect(x, Math.round(y0 + hgt * 0.55) + 1, 1, Math.max(0, Math.round(hgt * 0.45)));
    }
    // Rauch
    for (const s of smoke) { c.fillStyle = 'rgba(70,76,84,' + s.a + ')'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.283); c.fill(); }
    // Schneedecke (begräbt das Wrack von unten)
    c.fillStyle = '#d3dbe2'; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x++) c.lineTo(x, groundY(Math.min(W - 1, x), t));
    c.lineTo(W, H); c.closePath(); c.fill();
    c.fillStyle = '#e8eef2';
    for (let x = 0; x < W; x++) c.fillRect(x, Math.round(groundY(x, t)), 1, 1);
    const sg = c.createLinearGradient(0, GROUND - 30, 0, H); sg.addColorStop(0, 'rgba(150,165,180,0)'); sg.addColorStop(1, 'rgba(120,136,150,.45)');
    c.fillStyle = sg; c.fillRect(0, GROUND - 30, W, H);
    // Treibschnee am Boden
    const gust = (window.Snd && Snd.gust) || 0.5;
    c.fillStyle = 'rgba(235,241,246,' + (0.08 + gust * 0.12) + ')';
    for (let i = 0; i < 40; i++) { const x = ((i * 53.7 + t * (40 + gust * 90)) % (W + 40)) - 20, y = groundY(Math.max(0, Math.min(W - 1, Math.round(x))), t) - 1 - (i % 5); c.fillRect(Math.round(x), Math.round(y), 6 + (i % 4) * 3, 1); }
    // Flocken
    for (const f of flakes) { c.fillStyle = 'rgba(240,245,250,' + f.a + ')'; c.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s); }
    // Dunst + Einbruch der Dunkelheit
    const fg = c.createLinearGradient(0, 0, 0, H); fg.addColorStop(0, 'rgba(120,132,145,.25)'); fg.addColorStop(0.7, 'rgba(150,162,174,' + (0.1 + gust * 0.12) + ')'); fg.addColorStop(1, 'rgba(150,162,174,0)');
    c.fillStyle = fg; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(8,12,18,' + Math.min(0.55, t / 260) + ')'; c.fillRect(0, 0, W, H);
    // auf den Bildschirm: pixelig, ganz langsamer Zoom
    const ow = out.width, oh = out.height, o = out.getContext('2d');
    o.imageSmoothingEnabled = false;
    const z = 1 + Math.min(0.12, t * 0.0016), sw = W / z, sh = H / z;
    const sx = (W - sw) * 0.52, sy = (H - sh) * 0.62;
    const scale = Math.max(ow / sw, oh / sh), dw = sw * scale, dh = sh * scale;
    o.fillStyle = '#000'; o.fillRect(0, 0, ow, oh);
    o.drawImage(low, sx, sy, sw, sh, (ow - dw) / 2, (oh - dh) / 2, dw, dh);
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    step(dt, t); render(t);
    raf = requestAnimationFrame(loop);
  }
  function resize() { if (!out) return; out.width = Math.round(innerWidth / 2); out.height = Math.round(innerHeight / 2); }

  function start(host, opts) {
    stop();
    kind = (opts && opts.kind) || 'plane';
    seed = 1 + Math.floor(Math.random() * 100000);
    low = mk(W, H); lc = low.getContext('2d');
    drawBg(); drawWreck();
    cap = new Float32Array(W); drift = new Float32Array(W); flakes = []; smoke = [];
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
  return { start, stop };
})();
