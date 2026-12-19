'use strict';
/* FLEW BY – Klang: Wind, Motor, Melancholie, Herzschlag, Rauschen */
const Snd = (function () {
  let ctx = null, rumF = null, master, wind, windG, eng1, eng2, engG, engF, noiseBuf, staticG, rumbleG, delay, fb;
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

  // s: {type:'prop'|'jet'|'bomber', throttle, speed, maxSpeed, flying, danger, dt, gpws}
  function update(s) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const sp = s.flying ? Math.min(1.3, s.speed / s.maxSpeed) : 0;
    windG.gain.setTargetAtTime(0.02 + sp * 0.11 + s.danger * 0.03 + (s.storm || 0) * 0.25 + (s.rain || 0) * 0.08, t, 0.4);
    const th = s.throttle, on = s.active;
    let f, g, rg, rf, ff;
    eng1.type = 'sine'; eng2.type = 'triangle';
    if (s.type === 'jet') {            // ruhiges Rauschen
      f = 38 + th * 14; g = on ? 0.006 + th * 0.006 : 0; ff = 160; rg = on ? 0.035 + th * 0.06 : 0; rf = 420 + th * 520;
      eng2.frequency.setTargetAtTime(f * 2.003, t, 0.4);
    } else if (s.type === 'heli') {    // leise, gedämpft
      f = 32 + th * 10; g = on ? 0.016 + th * 0.014 : 0; ff = 170; rg = on ? 0.01 + th * 0.012 : 0; rf = 240;
      eng2.frequency.setTargetAtTime(f * 1.5, t, 0.4);
    } else if (s.type === 'bomber') {  // tiefes, einschläferndes Summen
      f = 40 + th * 20; g = on ? 0.03 + th * 0.03 : 0; ff = 190 + th * 120; rg = on ? 0.012 + th * 0.016 : 0; rf = 260;
      eng2.frequency.setTargetAtTime(f * 1.012, t, 0.4);
    } else {                           // Propeller: weiches Summen
      f = 52 + th * 26; g = on ? 0.026 + th * 0.026 : 0; ff = 210 + th * 160; rg = on ? 0.008 + th * 0.012 : 0; rf = 300;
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
  const api = {
    init, update,
    click() { if (!ctx) return; tone(660, ctx.currentTime, 0.12, 0.05, 'triangle'); },
    cannon() { burst(0.06, 0.12, 4000, 900, 'bandpass'); },
    missile() { burst(0.9, 0.2, 2500, 200, 'bandpass'); },
    bomb() { if (!ctx) return; const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(120, t + 2.5); const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 2.6); },
    explosion(big) { burst(big ? 2.2 : 1.1, big ? 0.7 : 0.45, 1400, 60, 'lowpass'); },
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
