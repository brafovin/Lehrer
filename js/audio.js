'use strict';
/* FLEW BY – Klang: Wind, Motor, Melancholie, Herzschlag, Rauschen */
const Snd = (function () {
  let ctx = null, rumF = null, master, wind, windG, eng1, eng2, engG, engF, noiseBuf, staticG, rumbleG, delay, fb;
  let dying = false, dWind = null;
  let lastEngF = 50, nextNote = 0, nextBeat = 0, beatPhase = 0, gpwsT = 0;
  const SCALE = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392, 440];

  function noiseSource(loop) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; return s;
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = w * 0.5 + last * 6; }
    // Wind
    wind = noiseSource(true); const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.6;
    windG = ctx.createGain(); windG.gain.value = 0.05; wind.connect(wf); wf.connect(windG); windG.connect(master); wind.start();
    // Motor
    eng1 = ctx.createOscillator(); eng1.type = 'sawtooth'; eng2 = ctx.createOscillator(); eng2.type = 'square';
    engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500;
    engG = ctx.createGain(); engG.gain.value = 0;
    eng1.connect(engF); eng2.connect(engF); engF.connect(engG); engG.connect(master); eng1.start(); eng2.start();
    // Düsen/Motor-Rauschen
    const en = noiseSource(true); const enf = ctx.createBiquadFilter(); enf.type = 'lowpass'; enf.frequency.value = 500; rumF = enf;
    rumbleG = ctx.createGain(); rumbleG.gain.value = 0; en.connect(enf); enf.connect(rumbleG); rumbleG.connect(master); en.start();
    // Funkrauschen
    const sn = noiseSource(true); const sf = ctx.createBiquadFilter(); sf.type = 'highpass'; sf.frequency.value = 2200;
    staticG = ctx.createGain(); staticG.gain.value = 0; sn.connect(sf); sf.connect(staticG); staticG.connect(master); sn.start();
    // Hall
    delay = ctx.createDelay(2); delay.delayTime.value = 0.43; fb = ctx.createGain(); fb.gain.value = 0.5;
    const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 1400;
    delay.connect(df); df.connect(fb); fb.connect(delay); df.connect(master);
    // Dunkle Fläche
    for (const f of [55, 82.41, 110.3]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.035;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + Math.random() * 0.07;
      const lg = ctx.createGain(); lg.gain.value = 0.02; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      o.connect(g); g.connect(master); o.start();
    }
    nextNote = ctx.currentTime + 3;
  }
  function tone(freq, t, dur, vol, type, send) {
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); if (send) g.connect(delay);
    o.start(t); o.stop(t + dur + 0.1);
  }
  function burst(dur, vol, f0, f1, type) {
    if (!ctx) return;
    const s = noiseSource(false); const f = ctx.createBiquadFilter(); f.type = type || 'lowpass';
    const t = ctx.currentTime; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function thump(t, vol) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.14);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
  }

  /* ---------- Einschlag: Knall, Druckstoß, Körper, Grollen, Trümmer, Hall – gedämpft und mit Entfernung verzögert ---------- */
  let boomVerb = null, boomBus = null;
  function boomChain() {
    if (boomBus) return;
    boomBus = ctx.createDynamicsCompressor(); boomBus.threshold.value = -8; boomBus.knee.value = 6; boomBus.ratio.value = 10; boomBus.attack.value = 0.001; boomBus.release.value = 0.4;
    boomBus.connect(master);
    // Hall: abklingendes, nach hinten dunkler werdendes Rauschen als Impulsantwort (offenes Gelände, Echo von Hügeln)
    const len = Math.floor(ctx.sampleRate * 3.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) { const x = i / len, a = 0.12 + 0.6 * x; lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.47 * x); d[i] = lp * Math.pow(1 - x, 2.4) * (x < 0.02 ? x / 0.02 : 1) * (1 + 0.6 * Math.exp(-((x - 0.18) ** 2) / 0.002)) * (1 - a * 0.3); }
    }
    boomVerb = ctx.createConvolver(); boomVerb.buffer = ir; boomVerb.connect(boomBus);
  }
  let boomShape = null;
  function explosion(big, dist) {
    if (!ctx) return; boomChain();
    if (!boomShape) { boomShape = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; boomShape[i] = Math.tanh(x * 3.2) / Math.tanh(3.2); } }
    // Schall braucht seine Zeit: 340 m/s, hohe Anteile verlieren sich über die Strecke
    const d = Math.max(0, dist || 0), near = Math.max(0.1, Math.min(1, 1 - d / 2200));
    const t = ctx.currentTime + Math.min(d / 340, 3) + 0.01, size = big ? 1 : 0.6, rl = big ? 6 : 3.4;
    const out = ctx.createGain(); out.gain.value = size * (0.32 + 0.78 * near);
    const sh = ctx.createWaveShaper(); sh.curve = boomShape; sh.oversample = '2x';            // Übersteuerung wie bei einer echten Aufnahme
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 280 + 11000 * Math.pow(near, 2.5); lp.Q.value = 0.4;
    const send = ctx.createGain(); send.gain.value = 0.3 + 0.55 * (1 - near);
    out.connect(sh); sh.connect(lp); lp.connect(boomBus); lp.connect(send); send.connect(boomVerb);
    const noise = (start, dur, type, f0, f1, vol, att, q, dst) => {
      const s = noiseSource(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, start); f.frequency.exponentialRampToValueAtTime(f1, start + dur);
      g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, start + att); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      s.connect(f); f.connect(g); g.connect(dst || out); s.start(start, Math.random() * 1.5); s.stop(start + dur + 0.05); return g;
    };
    const sub = (start, f0, f1, dur, vol) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, start); o.frequency.exponentialRampToValueAtTime(f1, start + dur);
      g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, start + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g); g.connect(out); o.start(start); o.stop(start + dur + 0.05);
    };
    noise(t, 0.035, 'highpass', 1500, 700, 1.3 * near * near, 0.001);                         // Detonationsknall
    noise(t, 0.16, 'bandpass', 900, 260, 1.1 * near, 0.002, 0.6);                              // Druckwelle
    sub(t, 52, 22, big ? 1.4 : 0.8, 1.2); sub(t, 95, 38, 0.32, 0.6);                          // Bauch-Schlag
    noise(t + 0.01, big ? 1.6 : 0.9, 'lowpass', 2400, 140, 0.9, 0.012);                        // Feuerball-Rauschen
    const rg = noise(t + 0.08, rl, 'lowpass', 380, 38, 0.55, 0.3);                             // Grollen, rollt unruhig nach
    for (let k = 0.5; k < rl - 0.5; k += 0.12 + Math.random() * 0.22) rg.gain.setTargetAtTime(0.55 * Math.pow(1 - k / rl, 1.4) * (0.4 + Math.random() * 0.9), t + k, 0.05);
    // Echos von Hängen und Wäldern: dunkle, verwaschene Wiederholungen
    for (const [e, v] of [[0.55 + Math.random() * 0.3, 0.32], [1.3 + Math.random() * 0.5, 0.2], [2.3 + Math.random() * 0.8, 0.12]]) {
      noise(t + e, big ? 1.4 : 0.8, 'lowpass', 520, 70, v * (big ? 1 : 0.7), 0.05);
    }
    if (near > 0.35) for (let i = 0, n = big ? 16 : 8; i < n; i++) {                          // Erdbrocken, Splitter, Trümmerregen
      const st = t + 0.35 + Math.pow(Math.random(), 0.7) * (big ? 2.6 : 1.5);
      noise(st, 0.03 + Math.random() * 0.08, 'bandpass', 400 + Math.random() * 2600, 200, (0.05 + Math.random() * 0.12) * near, 0.002, 1.4);
    }
  }

  // s: {type:'prop'|'jet'|'bomber', throttle, speed, maxSpeed, flying, danger, dt, gpws}
  function update(s) {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (dying) {   // Todessequenz: Motor, Wind, Musik, Herzschlag schweigen
      engG.gain.setTargetAtTime(0, t, 0.08); rumbleG.gain.setTargetAtTime(0, t, 0.08);
      staticG.gain.setTargetAtTime(0, t, 0.2); windG.gain.setTargetAtTime(0, t, 0.6);
      return;
    }
    const sp = s.flying ? Math.min(1.3, s.speed / s.maxSpeed) : 0;
    windG.gain.setTargetAtTime(0.02 + sp * 0.055 + s.danger * 0.03 + (s.storm || 0) * 0.25 + (s.rain || 0) * 0.08, t, 0.4);
    const th = s.throttle, on = s.active;
    let f, g, rg, rf, ff;
    eng1.type = 'sine'; eng2.type = 'triangle';
    if (s.type === 'jet') {            // ruhiges Rauschen
      f = 38 + th * 14; g = on ? 0.003 + th * 0.003 : 0; ff = 150; rg = on ? 0.014 + th * 0.02 : 0; rf = 320 + th * 260;
      eng2.frequency.setTargetAtTime(f * 2.003, t, 0.4);
    } else if (s.type === 'heli') {    // leise, gedämpft
      f = 32 + th * 10; g = on ? 0.016 + th * 0.014 : 0; ff = 170; rg = on ? 0.01 + th * 0.012 : 0; rf = 240;
      eng2.frequency.setTargetAtTime(f * 1.5, t, 0.4);
    } else if (s.type === 'bomber') {  // tiefes, einschläferndes Summen
      f = 40 + th * 20; g = on ? 0.03 + th * 0.03 : 0; ff = 190 + th * 120; rg = on ? 0.012 + th * 0.016 : 0; rf = 260;
      eng2.frequency.setTargetAtTime(f * 1.012, t, 0.4);
    } else {                           // Propeller: weiches Summen
      f = 52 + th * 26; g = on ? 0.011 + th * 0.01 : 0; ff = 180 + th * 90; rg = on ? 0.003 + th * 0.005 : 0; rf = 260;
      eng2.frequency.setTargetAtTime(f * 2.004, t, 0.4);
    }
    eng1.frequency.setTargetAtTime(f, t, 0.4);
    engF.frequency.setTargetAtTime(ff, t, 0.4);
    rumbleG.gain.setTargetAtTime(rg, t, 0.4); rumF.frequency.setTargetAtTime(rf, t, 0.4);
    engG.gain.setTargetAtTime(g, t, 0.4);
    lastEngF = f || lastEngF;
    staticG.gain.setTargetAtTime(Math.max(0, s.danger - 0.15) * 0.1 * (0.6 + Math.random() * 0.8), t, 0.05);
    // Melancholische Töne
    if (t > nextNote) {
      const n = SCALE[Math.floor(Math.random() * SCALE.length)];
      tone(n, t + 0.05, 5.5, 0.06, 'sine', true);
      if (Math.random() < 0.5) tone(n * 1.5, t + 0.6, 5, 0.025, 'triangle', true);
      nextNote = t + 6 + Math.random() * 9;
    }
    // Herzschlag
    if (s.danger > 0.12 && t > nextBeat) {
      const iv = 1.15 - s.danger * 0.7;
      thump(t, 0.25 + s.danger * 0.4); thump(t + 0.18, 0.18 + s.danger * 0.3);
      nextBeat = t + iv;
    }
    // Bodenwarnung
    if (s.gpws && t > gpwsT) { tone(880, t, 0.18, 0.1, 'square'); gpwsT = t + 0.45; }
  }

  /* ---------- Absturz: schweres, mehrschichtiges Krachen ---------- */
  function nb(t, dur, vol, type, f0, f1, q, out) {
    const s = noiseSource(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out || master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function ring(t, freq, dur, vol, out) {   // Metall schwingt nach
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = freq; o2.frequency.value = freq * 2.76;
    o.frequency.exponentialRampToValueAtTime(freq * 0.93, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o2.connect(g); g.connect(out || master); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function crashBig() {
    if (!ctx) return; if (ctx.state === 'suspended') ctx.resume();
    dying = true;
    const t = ctx.currentTime;
    // eigener Bus mit Verzerrung, damit es richtig kracht
    const bus = ctx.createGain(); bus.gain.value = 1;
    const sh = ctx.createWaveShaper(), c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 3.2); }
    sh.curve = c; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
    bus.connect(sh); sh.connect(comp); comp.connect(master);
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.9, t);
    // 1) Einschlag: Sub-Bass-Schlag
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(24, t + 1.4);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(1.0, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(og); og.connect(bus); o.start(t); o.stop(t + 1.9);
    // 2) Knall + tiefes Grollen
    nb(t, 0.35, 1.0, 'lowpass', 6000, 300, 0.7, bus);
    nb(t, 3.2, 0.8, 'lowpass', 900, 40, 0.9, bus);
    // 3) reißendes Blech: mehrere harte Bandpass-Kracher
    for (let i = 0; i < 9; i++) {
      const tt = t + 0.03 + i * (0.06 + Math.random() * 0.14);
      nb(tt, 0.12 + Math.random() * 0.25, 0.5 + Math.random() * 0.4, 'bandpass', 1400 + Math.random() * 2600, 300 + Math.random() * 500, 3 + Math.random() * 5, bus);
    }
    // 4) kreischendes Metall (verstimmte Sägezähne, abwärts)
    for (let i = 0; i < 3; i++) {
      const s = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), tt = t + 0.1 + i * 0.22;
      s.type = 'sawtooth'; s.frequency.setValueAtTime(700 + Math.random() * 900, tt); s.frequency.exponentialRampToValueAtTime(140 + Math.random() * 80, tt + 1.1);
      bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 4;
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.13, tt + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, tt + 1.2);
      s.connect(bp); bp.connect(g); g.connect(bus); s.start(tt); s.stop(tt + 1.3);
    }
    // 5) nachschwingende Bleche
    for (let i = 0; i < 5; i++) ring(t + 0.05 + Math.random() * 0.6, 180 + Math.random() * 520, 1.6 + Math.random() * 2, 0.07, master);
    // 6) Trümmer: zweiter Aufprall, Rutschen, Poltern
    nb(t + 0.85, 0.5, 0.7, 'lowpass', 2500, 120, 0.7, bus);
    nb(t + 0.9, 2.4, 0.18, 'bandpass', 1200, 300, 0.6, bus);   // Rutschen durch Schnee
    let tt = t + 1.1;
    for (let i = 0; i < 14; i++) { nb(tt, 0.05 + Math.random() * 0.1, 0.25 * (1 - i / 16), 'bandpass', 600 + Math.random() * 2500, 300, 2.5, bus); ring(tt, 300 + Math.random() * 900, 0.4, 0.025 * (1 - i / 16)); tt += 0.07 + Math.random() * 0.22 * (1 + i / 6); }
    // 7) Stille danach: Ohrenpfeifen
    const ti = ctx.createOscillator(), tg = ctx.createGain(); ti.type = 'sine'; ti.frequency.value = 4100;
    tg.gain.setValueAtTime(0.0001, t + 0.6); tg.gain.exponentialRampToValueAtTime(0.018, t + 1.2); tg.gain.exponentialRampToValueAtTime(0.0001, t + 7.5);
    ti.connect(tg); tg.connect(master); ti.start(t + 0.6); ti.stop(t + 7.6);
    // letztes leises Knacken des Wracks
    setTimeout(() => { if (dying && ctx) { const t2 = ctx.currentTime; nb(t2, 0.3, 0.09, 'bandpass', 900, 400, 4); ring(t2, 140, 2.5, 0.03); } }, 4800);
  }

  /* ---------- Wind über dem Wrack: Heulen + Böen ---------- */
  function deathWind(on) {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (!on) {
      dying = false; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(0.7, t, 0.5);
      if (dWind) { const w = dWind; dWind = null; w.g.gain.cancelScheduledValues(t); w.g.gain.setTargetAtTime(0, t, 0.4); setTimeout(() => w.nodes.forEach(n => { try { n.stop(); } catch (e) { } }), 2500); }
      return;
    }
    if (dWind) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 9);
    g.connect(master);
    const nodes = [], voices = [];
    // tiefes Brausen
    { const s = noiseSource(true), f = ctx.createBiquadFilter(), vg = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 320; vg.gain.value = 0.16; s.connect(f); f.connect(vg); vg.connect(g); s.start(t, Math.random()); nodes.push(s); voices.push({ f, vg, base: 320, spread: 160, vol: 0.16 }); }
    // zwei heulende Stimmen (schmale Bandpässe, die wandern)
    for (const [fr, q, vol] of [[620, 9, 0.11], [1050, 12, 0.06], [240, 5, 0.09]]) {
      const s = noiseSource(true), f = ctx.createBiquadFilter(), vg = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; vg.gain.value = vol;
      s.connect(f); f.connect(vg); vg.connect(g); s.start(t, Math.random() * 1.8); nodes.push(s); voices.push({ f, vg, base: fr, spread: fr * 0.45, vol });
    }
    // feines Schneezischen
    { const s = noiseSource(true), f = ctx.createBiquadFilter(), vg = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 3500; vg.gain.value = 0.02; s.connect(f); f.connect(vg); vg.connect(g); s.start(t); nodes.push(s); voices.push({ f, vg, base: 3500, spread: 600, vol: 0.02 }); }
    dWind = { g, nodes, voices, gust: 0 };
    // Böen planen
    (function gust() {
      if (!dWind || !ctx) return;
      const t0 = ctx.currentTime, len = 2.5 + Math.random() * 5, k = 0.4 + Math.random() * 1.1;
      dWind.gust = k;
      for (const v of dWind.voices) {
        v.f.frequency.cancelScheduledValues(t0); v.vg.gain.cancelScheduledValues(t0);
        v.f.frequency.setTargetAtTime(v.base + v.spread * (k - 0.6) + (Math.random() - 0.5) * v.spread * 0.6, t0, len * 0.35);
        v.vg.gain.setTargetAtTime(v.vol * (0.35 + k), t0, len * 0.3);
      }
      setTimeout(gust, len * 1000);
    })();
  }
  const api = {
    init, update, crashBig, deathWind,
    get gust() { return dWind ? dWind.gust : 0; },
    click() { if (!ctx) return; tone(660, ctx.currentTime, 0.12, 0.05, 'triangle'); },
    cannon() { burst(0.06, 0.12, 4000, 900, 'bandpass'); },
    missile() { burst(0.9, 0.2, 2500, 200, 'bandpass'); },
    bomb() {   // Ausklinken: Schloss öffnet, Bombe rutscht aus dem Schacht, Luftrauschen
      if (!ctx) return; const t = ctx.currentTime; thump(t, 0.35); thump(t + 0.05, 0.18);
      burst(0.05, 0.12, 3200, 1500, 'bandpass'); burst(1.1, 0.09, 900, 250, 'bandpass');
    },
    explosion,
    flare() { burst(0.8, 0.1, 3500, 500, 'bandpass'); },
    land() { burst(0.25, 0.3, 500, 80, 'lowpass'); },
    scare() { burst(1.6, 0.35, 1800, 90, 'bandpass'); if (ctx) thump(ctx.currentTime, 0.8); },
    radio() { burst(0.5, 0.06, 5000, 1500, 'highpass'); },
    coin() { if (!ctx) return; const t = ctx.currentTime; tone(880, t, 0.25, 0.08, 'triangle', true); tone(1320, t + 0.1, 0.4, 0.08, 'triangle', true); },
    duck(sec) { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(0.02, t, 0.15); master.gain.setTargetAtTime(0.7, t + sec, 0.6); },
    ping() { if (!ctx) return; const t = ctx.currentTime; tone(98, t, 1.8, 0.09, 'sine', true); },
    hit() { burst(0.25, 0.35, 900, 120, 'lowpass'); },
    breath() {
      if (!ctx) return; const t = ctx.currentTime, src = noiseSource(true), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(600, t); g.gain.setValueAtTime(0, t);
      for (let i = 0; i < 2; i++) { const t0 = t + i * 3.4; g.gain.linearRampToValueAtTime(0.06, t0 + 1.2); f.frequency.linearRampToValueAtTime(1100, t0 + 1.2); g.gain.linearRampToValueAtTime(0, t0 + 2.4); f.frequency.linearRampToValueAtTime(500, t0 + 2.4); }
      src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random()); src.stop(t + 7);
    },
    knock() {
      if (!ctx) return; let t = ctx.currentTime;
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) { thump(t, 0.16); t += 0.28 + Math.random() * 0.5; }
    },
    ghostEngine(sec) {
      if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = lastEngF * 1.07; lp.type = 'lowpass'; lp.frequency.value = 260;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.028, t + sec * 0.4); g.gain.linearRampToValueAtTime(0, t + sec);
      o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + sec + 0.1);
    },
    thunder() { burst(3.2, 0.55, 700, 35, 'lowpass'); },
    pause(on) { if (!ctx) return; try { on ? ctx.suspend() : ctx.resume(); } catch (e) { } },
    mute(on) { if (master) master.gain.value = on ? 0 : 0.7; }
  };
  return api;
})();
