'use strict';
/* FLEW BY – Klang: Wind, Motor, Melancholie, Herzschlag, Rauschen */
const Snd = (function () {
  let ctx = null, rumF = null, master, wind, windG, eng1, eng2, engG, engF, noiseBuf, staticG, rumbleG, delay, fb, calmG = null, calmD = null, eng2G = null;
  let dying = false, dWind = null, lockO = null, lockG = null, outPost = null, gameLvl = 0.7, muted = false;
  let lastEngF = 50, nextNote = 0, nextBeat = 0, beatPhase = 0, gpwsT = 0;
  const SCALE = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392, 440];

  // Filterfahrten pro 128er-Block statt pro Sample berechnen: klingt gleich, kostet einen Bruchteil
  function kf(f) { try { f.frequency.automationRate = 'k-rate'; f.Q.automationRate = 'k-rate'; } catch (e) { } return f; }
  function noiseSource(loop) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; return s;
  }
  // Rauschen für 'dur' Sekunden starten. Der Startpunkt im Puffer wird so gewählt, dass das Rauschen
  // nie vorzeitig endet (vorher: zufälliger Start bis 1.5 s in einem 2-s-Puffer – lange Klänge brachen
  // mitten im Pegel ab: harter Knack, danach war der Ausklang weg).
  function noisePlay(s, t, dur) {
    const len = noiseBuf.duration, room = len - dur - 0.1;
    if (room > 0) s.start(t, Math.random() * room); else { s.loop = true; s.start(t, Math.random() * len); }
    s.stop(t + dur + 0.05);
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.7;
    // Ausgang: feste Anhebung, dann ein weicher Sicherheits-Clipper. Bewusst KEIN Kompressor:
    // Chromes DynamicsCompressor hebt selbst an und pumpt – laute Stöße knackten und drückten danach alles weg.
    const post = outPost = ctx.createGain(); post.gain.value = 0.8;   // entspricht dem Ruhepegel des früheren Limiters
    const clip = ctx.createWaveShaper(), cc = new Float32Array(4096);
    for (let i = 0; i < 4096; i++) { const x = (i / 2047.5 - 1) * 2, a = Math.abs(x); cc[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); }
    clip.curve = cc;
    master.connect(post); post.connect(clip); clip.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = w * 0.5 + last * 6; }
    { const X = Math.floor(ctx.sampleRate * 0.25), L = d.length;   // Ende in den Anfang überblenden: Schleifen ohne Sprung
      for (let i = 0; i < X; i++) { const k = i / X; d[i] = d[i] * k + d[L - X + i] * (1 - k); }
      noiseBuf = (function (b) { const nb2 = ctx.createBuffer(1, L - X, ctx.sampleRate); nb2.getChannelData(0).set(b.subarray(0, L - X)); return nb2; })(d); }
    // Wind
    wind = noiseSource(true); const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.6;
    windG = ctx.createGain(); windG.gain.value = 0.05; wind.connect(wf); wf.connect(windG); windG.connect(master); wind.start();
    // Motor
    eng1 = ctx.createOscillator(); eng1.type = 'sawtooth'; eng2 = ctx.createOscillator(); eng2.type = 'square';
    engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500;
    engG = ctx.createGain(); engG.gain.value = 0;
    eng2G = ctx.createGain(); eng2G.gain.value = 1; eng1.connect(engF); eng2.connect(eng2G); eng2G.connect(engF); engF.connect(engG); engG.connect(master); eng1.start(); eng2.start();
    // Düsen/Motor-Rauschen
    const en = noiseSource(true); const enf = ctx.createBiquadFilter(); enf.type = 'lowpass'; enf.frequency.value = 500; rumF = enf;
    // zweiter, fester Tiefpass macht das Rauschen weich und warm (wie Kabinenrauschen)
    const enw = ctx.createBiquadFilter(); enw.type = 'lowpass'; enw.frequency.value = 520; enw.Q.value = 0.5;
    rumbleG = ctx.createGain(); rumbleG.gain.value = 0;
    // "Atmen": sehr langsames An- und Abschwellen des Rauschens (~5 s ein, ~5 s aus)
    calmG = ctx.createGain(); calmG.gain.value = 1;
    const br = ctx.createOscillator(), br2 = ctx.createOscillator(); br.frequency.value = 0.1; br2.frequency.value = 0.037;
    calmD = ctx.createGain(); calmD.gain.value = 0; br.connect(calmD); br2.connect(calmD); calmD.connect(calmG.gain); br.start(); br2.start();
    en.connect(enf); enf.connect(enw); enw.connect(rumbleG); rumbleG.connect(calmG); calmG.connect(master); en.start();
    // Funkrauschen
    const sn = noiseSource(true); const sf = ctx.createBiquadFilter(); sf.type = 'highpass'; sf.frequency.value = 2200;
    staticG = ctx.createGain(); staticG.gain.value = 0; sn.connect(sf); sf.connect(staticG); staticG.connect(master); sn.start();
    // Hall
    delay = ctx.createDelay(2); delay.delayTime.value = 0.43; fb = ctx.createGain(); fb.gain.value = 0.5;
    const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 1400;
    delay.connect(df); df.connect(fb); fb.connect(delay); df.connect(master);
    musicInit();
  }

  /* ---------- Soundtrack: generativer Ambient (liminal, melancholisch) ----------
     Langsame Akkordflächen, spärliches Klavier im langen Hall, tiefer Grundton,
     alles durch ein leierndes "Band" mit Rauschen und Knistern. */
  let mBus = null, mOut = null, mVerb = null, mPad = null, mOn = true, mDuck = 1;
  const MVOL = 1.4;   // Gesamtlautstärke der Musik
  const padLive = [];
  let chordIdx = -1, nextChord = 0, nextPiano = 0, nextCrackle = 0, curPad = [];
  const mid = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // Akkorde als MIDI-Noten (D-Moll/Dorisch): Dm9, Bbmaj7, Fmaj7/A, Gm9, Dm(add11), Cadd9/E, Bbmaj9, A7sus4
  const CHORDS = [
    { root: 38, pad: [50, 57, 60, 64, 65], mel: [62, 65, 69, 72, 74, 76] },
    { root: 34, pad: [46, 53, 57, 62, 64], mel: [62, 65, 69, 70, 72, 74] },
    { root: 33, pad: [45, 53, 57, 60, 64], mel: [60, 64, 65, 69, 72, 76] },
    { root: 31, pad: [43, 50, 53, 57, 58], mel: [62, 65, 67, 69, 70, 74] },
    { root: 38, pad: [50, 55, 57, 60, 62], mel: [62, 65, 67, 69, 72, 74] },
    { root: 36, pad: [52, 55, 60, 62, 67], mel: [60, 62, 64, 67, 72, 74] },
    { root: 34, pad: [46, 53, 57, 60, 62], mel: [60, 62, 65, 69, 70, 74] },
    { root: 33, pad: [45, 52, 55, 57, 62], mel: [61, 62, 64, 67, 69, 76] }
  ];
  const PATHS = [[0, 1, 2, 3], [0, 4, 1, 5], [0, 6, 3, 7], [4, 1, 2, 7], [0, 3, 6, 5]];
  let path = PATHS[0], pathPos = 0;
  function musicInit() {
    // Band: Verzögerungsleitung mit langsamem Leiern und leichtem Flattern, dann dumpfer Tiefpass
    const tape = ctx.createDelay(0.2); tape.delayTime.value = 0.04;
    const wow = ctx.createOscillator(), wowG = ctx.createGain(); wow.frequency.value = 0.21; wowG.gain.value = 0.0022; wow.connect(wowG); wowG.connect(tape.delayTime); wow.start();
    const flt = ctx.createOscillator(), fltG = ctx.createGain(); flt.frequency.value = 5.3; fltG.gain.value = 0.00012; flt.connect(fltG); fltG.connect(tape.delayTime); flt.start();
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3600; tone.Q.value = 0.4;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38;
    mOut = ctx.createGain(); mOut.gain.value = 0;
    mBus = ctx.createGain(); mBus.gain.value = 1;
    // Hall als sparsames Feedback-Delay-Netz statt Faltungshall (weniger CPU, keine Aussetzer)
    mVerb = ctx.createGain(); mVerb.gain.value = 0.12;
    const vOut = ctx.createGain(); vOut.gain.value = 1;
    const mrg = ctx.createChannelMerger(2);
    [[0.0297, 0], [0.0371, 1], [0.0411, 0], [0.0437, 1], [0.0533, 0], [0.0619, 1]].forEach(([dt, ch]) => {
      const d = ctx.createDelay(0.2), f = ctx.createBiquadFilter(), g = ctx.createGain();
      d.delayTime.value = dt * 3.1; f.type = 'lowpass'; f.frequency.value = 2200; g.gain.value = 0.72;
      mVerb.connect(d); d.connect(f); f.connect(g); g.connect(d); f.connect(mrg, 0, ch);
    });
    mrg.connect(vOut);
    const wet = ctx.createGain(); wet.gain.value = 0.5; const dry = ctx.createGain(); dry.gain.value = 0.6;
    mBus.connect(dry); mBus.connect(mVerb); vOut.connect(wet);
    dry.connect(tape); wet.connect(tape); tape.connect(tone); tone.connect(hp); hp.connect(mOut); mOut.connect(master);
    mPad = ctx.createGain(); mPad.gain.value = 1; mPad.connect(mBus);
    try { mOn = localStorage.getItem('flewby_music') !== '0'; } catch (e) { }
    const t = ctx.currentTime;
    mOut.gain.setTargetAtTime(mOn ? MVOL : 0, t + 0.5, 3); mDuck = mOn ? 1 : 0;
    nextChord = t + 0.5; nextPiano = t + 7; nextCrackle = t + 2;
  }
  function padChord(c, t, len) {
    const fade = 7, voices = [];
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(900 + Math.random() * 500, t + len * 0.5); lp.frequency.linearRampToValueAtTime(480, t + len + fade);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); g.gain.setValueAtTime(1, t + len); g.gain.linearRampToValueAtTime(0, t + len + fade);
    lp.connect(g); g.connect(mPad);
    c.pad.forEach((n, i) => {
      for (const det of i < 2 ? [0] : [-7, 6]) {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mid(n); o.detune.value = det + (Math.random() - 0.5) * 4;
        const vg = ctx.createGain(); vg.gain.value = (i < 2 ? 0.03 : 0.014) * (i === 4 ? 0.7 : 1);
        o.connect(vg); vg.connect(lp); o.start(t); o.stop(t + len + fade + 0.2); voices.push(o);
      }
    });
    // tiefer Grundton (Sinus), atmet langsam
    const sub = ctx.createOscillator(), sg = ctx.createGain(); sub.type = 'sine'; sub.frequency.value = mid(c.root);
    sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(0.05, t + fade + 2); sg.gain.setValueAtTime(0.05, t + len); sg.gain.linearRampToValueAtTime(0, t + len + fade);
    sub.connect(sg); sg.connect(mBus); sub.start(t); sub.stop(t + len + fade + 0.2);
    // ferne, hohe Glasfläche (Oktave über dem Akkord), nur manchmal
    if (Math.random() < 0.45) {
      const n = c.mel[Math.floor(Math.random() * c.mel.length)] + 12, o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = mid(n); og.gain.setValueAtTime(0, t + 4); og.gain.linearRampToValueAtTime(0.012, t + len * 0.5); og.gain.linearRampToValueAtTime(0, t + len + 2);
      o.connect(og); og.connect(mVerb); o.start(t + 4); o.stop(t + len + 2.5);
    }
  }
  // Klavierton: Grundton + Obertöne mit eigener Abklingzeit, weicher Anschlag
  function piano(n, t, vel) {
    const f = mid(n), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(700, t + 3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.012); g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 7);
    [[1, 1, 7], [2, 0.42, 3.5], [3, 0.16, 2], [4, 0.08, 1.2], [5.02, 0.04, 0.8]].forEach(([h, a, d]) => {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * h; o.detune.value = (Math.random() - 0.5) * 6;
      og.gain.setValueAtTime(a, t); og.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + d + 0.1);
    });
    lp.connect(g); g.connect(mBus);
  }
  function musicUpdate(t, danger) {
    if (!mBus) return;
    // Gefahr und Absturz drücken die Musik weg
    const want = dying || angelOn ? 0 : (mOn ? 1 : 0) * Math.max(0.15, 1 - danger * 1.1);
    if (Math.abs(want - mDuck) > 0.02) { mDuck = want; mOut.gain.setTargetAtTime(want * MVOL, t, dying || angelOn ? 0.8 : 2.5); }
    if (!mOn) return;
    if (nextChord < t - 1) nextChord = t + 0.2;   // Tab war im Hintergrund: nicht nachholen, sondern neu ansetzen
    if (t > nextChord - 0.3 && padLive.filter((e) => e > t).length < 2) {
      if (pathPos >= path.length) { path = PATHS[Math.floor(Math.random() * PATHS.length)]; pathPos = 0; }
      chordIdx = path[pathPos++];
      const len = 18 + Math.random() * 12;
      padChord(CHORDS[chordIdx], nextChord, len); padLive.push(nextChord + len + 7); while (padLive.length > 4) padLive.shift();
      nextChord += len;
    }
    if (nextPiano < t - 5) nextPiano = t + 2 + Math.random() * 4;
    if (chordIdx >= 0 && t > nextPiano) {
      const c = CHORDS[chordIdx], r = Math.random(), mel = c.mel;
      if (r < 0.45) piano(mel[Math.floor(Math.random() * mel.length)], t + 0.05, 0.05);
      else if (r < 0.8) {   // kleines fallendes Motiv
        let k = 2 + Math.floor(Math.random() * (mel.length - 2)), tt = t + 0.05;
        for (let i = 0; i < 3 && k >= 0; i++) { piano(mel[k], tt, 0.045 - i * 0.008); tt += 0.9 + Math.random() * 0.8; k -= 1 + Math.floor(Math.random() * 2); }
      } else { piano(mel[0] - 12, t + 0.05, 0.04); piano(mel[2], t + 0.09, 0.03); }   // leiser Zweiklang
      nextPiano = t + 7 + Math.random() * 12;
    }
  }
  function tone(freq, t, dur, vol, type, send) {
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); if (send) g.connect(delay);
    o.start(t); o.stop(t + dur + 0.1);
  }
  function burst(dur, vol, f0, f1, type, at) {
    if (!ctx) return;
    const s = noiseSource(false); const f = kf(ctx.createBiquadFilter()); f.type = type || 'lowpass';
    const t = at || ctx.currentTime; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); noisePlay(s, t, dur);
  }
  function thump(t, vol) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.14);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
  }

  /* ---------- Einschlag: Knall, Druckstoß, Körper, Grollen, Trümmer, Hall – gedämpft und mit Entfernung verzögert ---------- */
  let boomVerb = null, boomBus = null; const BOOMV = 0.8;
  function boomChain() {
    if (boomBus) return;
    boomBus = ctx.createGain(); boomBus.gain.value = BOOMV; boomBus.connect(master);   // kein Kompressor: der pumpte bis −19 dB
    // Hall: abklingendes, nach hinten dunkler werdendes Rauschen als Impulsantwort (offenes Gelände, Echo von Hügeln)
    const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(1, len, ctx.sampleRate);   // mono und kürzer: halbiert die Rechenlast (Überlast knistert wie Übersteuern)
    for (let c = 0; c < 1; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) { const x = i / len, a = 0.12 + 0.6 * x; lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.47 * x); d[i] = lp * Math.pow(1 - x, 2.4) * (x < 0.02 ? x / 0.02 : 1) * (1 + 0.25 * Math.exp(-((x - 0.26) ** 2) / 0.003)) * (1 - a * 0.3); }
    }
    boomVerb = ctx.createConvolver(); boomVerb.buffer = ir; boomVerb.connect(boomBus);
  }
  /* ---------- Watchtower: Warnsirene über dem Tal (an- und abschwellendes Heulen, sich drehender Trichter, Hall von den Bergen) ---------- */
  let sir = null;
  // echte Aufnahme (audio/wt_siren.mp3), in Schleife mit Überblendung; bis sie geladen ist, die synthetische
  let sirBuf = null, sirLoad = null;
  function sirFetch() { if (sirLoad || !ctx) return; sirLoad = fetch('audio/wt_siren.mp3?v=1').then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then((buf) => { sirBuf = buf; }).catch(() => { sirLoad = null; }); }
  function sirenFile() {
    boomChain(); const out = ctx.createGain(), t0 = ctx.currentTime; out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(0.85, t0 + 2.5);
    const dry = ctx.createGain(); dry.gain.value = 0.7; out.connect(dry); dry.connect(master);
    const wet = ctx.createGain(); wet.gain.value = 0.55; out.connect(wet); wet.connect(boomVerb);
    const st = { out, srcs: [], next: 0, timer: null, kind: 'file' }, D = sirBuf.duration, X = 2.2;
    const play = (t) => { const s = ctx.createBufferSource(); s.buffer = sirBuf; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + X); g.gain.setValueAtTime(1, t + D - X); g.gain.linearRampToValueAtTime(0, t + D); s.connect(g); g.connect(out); s.start(t); s.stop(t + D + 0.05); st.srcs.push(s); if (st.srcs.length > 3) st.srcs.shift(); st.next = t + D - X; };
    play(t0); const tick = () => { if (sir !== st) return; if (ctx.currentTime > st.next - 1.5) play(st.next); st.timer = setTimeout(tick, 500); }; st.timer = setTimeout(tick, 500);
    sir = st;
  }
  function sirenStart(cycles) {
    if (!ctx || sir) return; sirFetch(); if (sirBuf) { sirenFile(); return; } boomChain(); const t0 = ctx.currentTime, C = cycles || 3, up = 7, hold = 9, dn = 8, per = up + hold + dn, end = t0 + C * per + 1;
    const out = ctx.createGain(); out.gain.value = 0; out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(0.16, t0 + 3);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.7;
    const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 900; bp.gain.value = 6;
    // Drehung des Trichters: Lautstärke und Klang schwanken langsam
    const rot = ctx.createGain(); rot.gain.value = 0.65; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = ctx.createGain(); lg.gain.value = 0.35; lfo.connect(lg); lg.connect(rot.gain);
    const lfo2 = ctx.createGain(); lfo2.gain.value = 500; lfo.connect(lfo2); lfo2.connect(lp.frequency);
    const oscs = []; const mk = (type, mul, vol) => { const o = ctx.createOscillator(); o.type = type; const g = ctx.createGain(); g.gain.value = vol; o.connect(g); g.connect(lp); oscs.push([o, mul]); return o; };
    mk('sawtooth', 1, 0.5); mk('sawtooth', 1.26, 0.35); mk('triangle', 0.5, 0.5); mk('square', 1.498, 0.12);
    for (const [o, mul] of oscs) { const f = o.frequency; f.setValueAtTime(70 * mul, t0);
      for (let c = 0; c < C; c++) { const s = t0 + c * per; f.setValueAtTime(70 * mul, s); f.exponentialRampToValueAtTime(445 * mul, s + up); f.setValueAtTime(445 * mul, s + up); f.linearRampToValueAtTime(452 * mul, s + up + hold * 0.5); f.linearRampToValueAtTime(440 * mul, s + up + hold); f.exponentialRampToValueAtTime(70 * mul, s + per); }
      o.start(t0); o.stop(end); }
    lp.connect(bp); bp.connect(rot); rot.connect(out);
    // weit weg: trocken leise, viel Hall, dazu ein spätes Echo
    const dry = ctx.createGain(); dry.gain.value = 0.55; out.connect(dry); dry.connect(master);
    const wet = ctx.createGain(); wet.gain.value = 0.9; out.connect(wet); wet.connect(boomVerb);
    const ec = ctx.createDelay(3); ec.delayTime.value = 1.7; const eg = ctx.createGain(); eg.gain.value = 0.35; out.connect(ec); ec.connect(eg); eg.connect(master); eg.connect(ec);
    lfo.start(t0); lfo.stop(end);
    sir = { out, end, oscs, lfo };
    setTimeout(() => { if (sir && sir.out === out) sir = null; }, (end - t0) * 1000 + 200);
  }
  function sirenStop(fast) {
    if (!ctx || !sir) return; const t = ctx.currentTime, d = fast ? 1.2 : 6, s = sir; sir = null;
    if (s.kind === 'file') { clearTimeout(s.timer); s.out.gain.cancelScheduledValues(t); s.out.gain.setValueAtTime(s.out.gain.value, t); s.out.gain.linearRampToValueAtTime(0, t + d); for (const q of s.srcs) { try { q.playbackRate.setValueAtTime(1, t); q.playbackRate.linearRampToValueAtTime(fast ? 0.9 : 0.55, t + d); q.stop(t + d + 0.1); } catch (e) { /* schon aus */ } } return; }
    for (const [o] of s.oscs) { try { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(30, t + d); o.stop(t + d + 0.2); } catch (e) { /* schon aus */ } }
    s.out.gain.cancelScheduledValues(t); s.out.gain.setValueAtTime(s.out.gain.value, t); s.out.gain.linearRampToValueAtTime(0, t + d);
    try { s.lfo.stop(t + d + 0.2); } catch (e) { /* schon aus */ }
  }
  // Watchtower-Railgun: ein Kreischen, das von oben heranrast (Tonhöhe steigt bis zum Einschlag), metallisch und verzerrt
  function wtRailSnd() {
    if (!ctx) return; boomChain(); const t = ctx.currentTime + 0.01, L = 0.42;
    const sh = ctx.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 12); } sh.curve = cv;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(2200, t); bp.frequency.exponentialRampToValueAtTime(5200, t + L * 0.6); bp.frequency.exponentialRampToValueAtTime(1500, t + L);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.75, t + 0.025); g.gain.setValueAtTime(0.75, t + L * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
    const pre = ctx.createGain(); pre.gain.value = 0.7;
    for (const [m, ty] of [[1, 'sawtooth'], [1.059, 'sawtooth'], [1.5, 'square'], [0.71, 'sawtooth']]) { const o = ctx.createOscillator(); o.type = ty; o.frequency.setValueAtTime(1300 * m, t); o.frequency.exponentialRampToValueAtTime(3600 * m, t + L * 0.6); o.frequency.exponentialRampToValueAtTime(900 * m, t + L);
      const fm = ctx.createOscillator(), fg = ctx.createGain(); fm.type = 'square'; fm.frequency.setValueAtTime(90 + Math.random() * 30, t); fm.frequency.linearRampToValueAtTime(260, t + L); fg.gain.value = 420 * m; fm.connect(fg); fg.connect(o.frequency); fm.start(t); fm.stop(t + L + 0.05);
      o.connect(pre); o.start(t); o.stop(t + L + 0.05); }
    const n = noiseSource(false), nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2500; const ng = ctx.createGain(); ng.gain.value = 0.7; n.connect(nf); nf.connect(ng); ng.connect(pre); noisePlay(n, t, L + 0.05);
    pre.connect(sh); sh.connect(bp); bp.connect(g); g.connect(master); const w = ctx.createGain(); w.gain.value = 0.6; g.connect(w); w.connect(boomVerb);
    nb(t, 0.05, 0.8, 'highpass', 4000, 2000, 0.8);   // Knall beim Abfeuern
    { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(85, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.35); og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.connect(og); og.connect(master); og.connect(boomVerb); o.start(t); o.stop(t + 0.5); }
  }
  function wtImpactSnd(hit) {
    if (!ctx) return; boomChain(); const t = ctx.currentTime;
    if (!hit) {   // Vorbeiflug: trockener Peitschenknall
      nb(t, 0.05, 0.8, 'highpass', 3000, 1500, 0.7); nb(t, 0.35, 0.3, 'bandpass', 900, 150, 1.4);
      { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.4); og.gain.setValueAtTime(0.45, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.55); }
      return; }
    // Treffer: Riss, Zerfetzen von Blech, Unterdruck-Schlag, Nachklingen des Rumpfs, prasselnde Trümmer, langer Hall
    const out = ctx.createGain(); out.gain.value = 1; out.connect(master); const w = ctx.createGain(); w.gain.value = 1.2; out.connect(w); w.connect(boomVerb);
    const sh = ctx.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 5); } sh.curve = cv; sh.connect(out);
    nb(t, 0.07, 1.4, 'highpass', 3500, 1800, 0.7, out);
    nb(t, 1.6, 1.1, 'bandpass', 1600, 140, 1.1, sh);
    nb(t + 0.02, 0.6, 0.9, 'lowpass', 2400, 200, 0.9, sh);
    for (const [f0, f1, v, d] of [[120, 18, 1.3, 2.2], [62, 16, 1.0, 2.8], [240, 40, 0.5, 0.9]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); og.gain.setValueAtTime(v, t); og.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(og); og.connect(sh); o.start(t); o.stop(t + d + 0.05); }
    for (let k = 0; k < 4; k++) ring(t + k * 0.03, 180 + Math.random() * 700, 1.8 + Math.random(), 0.09, out);
    for (let k = 0; k < 14; k++) { const tt = t + 0.15 + Math.random() * 1.8; nb(tt, 0.03 + Math.random() * 0.06, 0.25 * (1 - (tt - t) / 2.2), 'bandpass', 1500 + Math.random() * 3000, 600, 2, out); }
    // Rumpf ächzt
    { const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t + 0.3); o.frequency.linearRampToValueAtTime(38, t + 2.4); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 3; og.gain.setValueAtTime(0, t + 0.3); og.gain.linearRampToValueAtTime(0.25, t + 0.7); og.gain.linearRampToValueAtTime(0, t + 2.4); o.connect(bp); bp.connect(og); og.connect(out); o.start(t + 0.3); o.stop(t + 2.5); }
  }
  // ---------- eigene Roboterstimme im Stil früher Sprachsynthese (Formantsynthese, 11 kHz, 4 Bit) ----------
  const PH = {   // F1, F2, F3, Lautstärke, Art: v Vokal, s Sonorant, f Reibelaut (Rauschmitte), z stimmhafter Reibelaut, p Verschluss
    IY: [270, 2290, 3010, 1, 'v'], IH: [390, 1990, 2550, 1, 'v'], EH: [530, 1840, 2480, 1, 'v'], AE: [660, 1720, 2410, 1, 'v'], AA: [730, 1090, 2440, 1, 'v'], AO: [570, 840, 2410, 1, 'v'],
    UH: [440, 1020, 2240, 1, 'v'], UW: [300, 870, 2240, 1, 'v'], AH: [640, 1190, 2390, 1, 'v'], ER: [490, 1350, 1690, 1, 'v'], AX: [500, 1400, 2500, 0.8, 'v'],
    L: [360, 1300, 2900, 0.7, 's'], R: [420, 1300, 1600, 0.7, 's'], W: [290, 610, 2150, 0.7, 's'], Y: [260, 2070, 3020, 0.7, 's'], M: [250, 1200, 2100, 0.5, 's'], N: [250, 1700, 2600, 0.5, 's'], NX: [250, 2300, 2750, 0.5, 's'],
    S: [0, 5000, 0, 0.5, 'f'], SH: [0, 2600, 0, 0.6, 'f'], F: [0, 4500, 0, 0.25, 'f'], TH: [0, 4000, 0, 0.2, 'f'], HH: [0, 1500, 0, 0.25, 'f'],
    Z: [250, 4800, 0, 0.45, 'z'], ZH: [250, 2500, 0, 0.5, 'z'], V: [250, 4000, 0, 0.3, 'z'], DH: [250, 3800, 0, 0.3, 'z'],
    P: [0, 900, 0, 0.6, 'p'], T: [0, 4000, 0, 0.6, 'p'], K: [0, 2000, 0, 0.6, 'p'], B: [0, 900, 0, 0.5, 'b'], D: [0, 3500, 0, 0.5, 'b'], G: [0, 1800, 0, 0.5, 'b'], _: [0, 0, 0, 0, '_'],
  };
  const DIP = { EY: ['EH', 'IY'], AY: ['AA', 'IY'], OY: ['AO', 'IY'], AW: ['AA', 'UW'], OW: ['AO', 'UW'], CH: ['T', 'SH'], J: ['D', 'ZH'] };
  const DICT = { the: 'DH AX', a: 'AX', you: 'Y UW', your: 'Y AO R', are: 'AA R', is: 'IH Z', was: 'W AA Z', of: 'AH V', to: 'T UW', do: 'D UW', one: 'W AH N', who: 'HH UW', i: 'AY', we: 'W IY', be: 'B IY', he: 'HH IY', she: 'SH IY', me: 'M IY', no: 'N OW', yes: 'Y EH S', there: 'DH EH R', where: 'W EH R', they: 'DH EY', them: 'DH EH M', this: 'DH IH S', that: 'DH AE T',
    always: 'AO L W EY Z', said: 'S EH D', says: 'S EH Z', eye: 'AY', light: 'L AY T', lights: 'L AY T S', door: 'D AO R', ours: 'AW R Z', our: 'AW R', not: 'N AA T', now: 'N AW', key: 'K IY', sky: 'S K AY', dialled: 'D AY L D', number: 'N AH M B ER', heart: 'HH AA R T', fire: 'F AY ER', cold: 'K OW L D', warm: 'W AO R M', empty: 'EH M P T IY', chair: 'CH EH R', book: 'B UH K', close: 'K L OW Z', hum: 'HH AH M', going: 'G OW IH NX', curfew: 'K ER F Y UW', counting: 'K AW N T IH NX', breathe: 'B R IY DH', keep: 'K IY P', nobody: 'N OW B AA D IY', tower: 'T AW ER', birds: 'B ER D Z', face: 'F EY S', same: 'S EY M', way: 'W EY', everything: 'EH V R IY TH IH NX', below: 'B IY L OW', painting: 'P EY N T IH NX', moths: 'M AO TH S', coming: 'K AH M IH NX', home: 'HH OW M', shadow: 'SH AE D OW', left: 'L EH F T', before: 'B IY F AO R', did: 'D IH D', remember: 'R IY M EH M B ER', tomorrow: 'T UW M AA R OW', flying: 'F L AY IH NX', here: 'HH IY R', name: 'N EY M', backwards: 'B AE K W ER D Z', mine: 'M AY N', horn: 'HH AO R N', for: 'F AO R', out: 'AW T', it: 'IH T', denied: 'D IY N AY D', access: 'AE K S EH S', trespassing: 'T R EH S P AE S IH NX', roof: 'R UW F', listening: 'L IH S AX N IH NX', seven: 'S EH V AX N', came: 'K EY M', sitting: 'S IH T IH NX', snow: 'S N OW', never: 'N EH V ER', kept: 'K EH P T', seat: 'S IY T', look: 'L UH K', at: 'AE T', ground: 'G R AW N D', looking: 'L UH K IH NX', back: 'B AE K', kind: 'K AY N D', hunger: 'HH AH NX G ER', lying: 'L AY IH NX', retained: 'R IY T EY N D', subject: 'S AH B JH EH K T', record: 'R EH K ER D', deleted: 'D IH L IY T IH D', stay: 'S T EY', zero: 'Z IY R OW', two: 'T UW', three: 'TH R IY', four: 'F AO R', five: 'F AY V', six: 'S IH K S', eight: 'EY T', nine: 'N AY N', twelve: 'T W EH L V' };
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const RULES = [['tion', 'SH AX N'], ['igh', 'AY'], ['ing', 'IH NX'], ['th', 'TH'], ['sh', 'SH'], ['ch', 'CH'], ['ph', 'F'], ['wh', 'W'], ['ck', 'K'], ['ng', 'NX'], ['qu', 'K W'], ['ee', 'IY'], ['ea', 'IY'], ['oo', 'UW'], ['ou', 'AW'], ['ow', 'OW'], ['ai', 'EY'], ['ay', 'EY'], ['oi', 'OY'], ['oy', 'OY'], ['au', 'AO'], ['aw', 'AO'], ['er', 'ER'], ['ir', 'ER'], ['ur', 'ER'], ['ar', 'AA R'], ['or', 'AO R'], ['ew', 'Y UW']];
  const LET = { a: 'AE', b: 'B', c: 'K', d: 'D', e: 'EH', f: 'F', g: 'G', h: 'HH', i: 'IH', j: 'J', k: 'K', l: 'L', m: 'M', n: 'N', o: 'AA', p: 'P', q: 'K', r: 'R', s: 'S', t: 'T', u: 'AH', v: 'V', w: 'W', x: 'K S', y: 'Y', z: 'Z' };
  const LONG = { a: 'EY', e: 'IY', i: 'AY', o: 'OW', u: 'UW' };
  function wordPh(w) {
    if (DICT[w]) return DICT[w].replace(/JH/g, 'J').split(' ');
    const out = []; let i = 0;
    const magic = /^(.*)([aeiou])([bcdfgklmnprstvz])e(s|d)?$/.exec(w);
    while (i < w.length) {
      if (magic && i === magic[1].length) { out.push(LONG[magic[2]]); i++; continue; }
      if (magic && i === magic[1].length + 2 && w[i] === 'e') { i++; continue; }
      let hit = null; for (const [k, v] of RULES) if (w.startsWith(k, i)) { hit = [k, v]; break; }
      if (hit) { out.push(...hit[1].split(' ')); i += hit[0].length; continue; }
      const c = w[i], nx = w[i + 1] || '';
      if (c === nx && !'aeiou'.includes(c)) { i++; continue; }
      if (c === 'c' && 'eiy'.includes(nx)) out.push('S'); else if (c === 'y') out.push(i === 0 ? 'Y' : 'IY'); else if (c === 'e' && i === w.length - 1 && i > 1) { /* stummes e */ } else if (LET[c]) out.push(...LET[c].split(' '));
      i++;
    }
    return out;
  }
  function textPh(txt) {
    const seq = []; const toks = txt.toLowerCase().replace(/(\d)/g, ' $1 ').match(/[a-z']+|\d|[.,!?:\n]/g) || [];
    for (const tk of toks) {
      if (/[.,!?:\n]/.test(tk)) { seq.push(['_', tk === ',' ? 0.16 : 0.3]); continue; }
      const w = /\d/.test(tk) ? NUM[+tk] : tk.replace(/'/g, '');
      for (const p of wordPh(w)) for (const q of (DIP[p] || [p])) if (PH[q]) seq.push([q, 0]);
      seq.push(['_', 0.06]);
    }
    return seq;
  }
  function samRender(txt, f0) {
    const SR = 11025, seq = textPh(txt), segs = []; let tot = 0;
    for (const [p, pause] of seq) { const k = PH[p][4]; const d = (p === '_' ? pause : k === 'v' ? 0.16 : k === 's' ? 0.09 : k === 'f' || k === 'z' ? 0.12 : 0.1) * 1.2; segs.push([p, d]); tot += d; }
    const N = Math.ceil((tot + 0.3) * SR), d = new Float32Array(N);
    const res = (F, BW) => { const r = Math.exp(-Math.PI * BW / SR), b = 2 * r * Math.cos(2 * Math.PI * F / SR), c = -r * r; return [1 - b - c, b, c]; };
    const st = [[0, 0], [0, 0], [0, 0], [0, 0]]; let ph = 0, pos = 0, cf = [500, 1500, 2500], amp = 0, nsAmp = 0, nsF = 3000, prevK = '_';
    let ns = [0, 0], pk = 0;
    for (let si = 0; si < segs.length; si++) {
      const [p, dur] = segs[si], P = PH[p], k = P[4], n = Math.floor(dur * SR);
      const tF = k === 'v' || k === 's' ? [P[0], P[1], P[2]] : k === 'z' ? [P[0], 1400, 2400] : cf.slice();
      const tA = k === 'v' || k === 's' ? P[3] : k === 'z' ? 0.35 : 0, tN = k === 'f' || k === 'z' ? P[3] : 0;
      for (let i = 0; i < n; i++, pos++) {
        const u = i / n, sm = Math.min(1, u / 0.3);
        const F = [cf[0] + (tF[0] - cf[0]) * sm, cf[1] + (tF[1] - cf[1]) * sm, cf[2] + (tF[2] - cf[2]) * sm];
        let A = amp + (tA - amp) * Math.min(1, u / 0.15), NA = nsAmp + (tN - nsAmp) * Math.min(1, u / 0.1);
        if (k === 'p' || k === 'b') { A = k === 'b' && u < 0.5 ? 0.15 : 0; NA = u > 0.62 && u < 0.85 ? P[3] * 1.4 : u >= 0.85 ? P[3] * 0.35 : 0; }
        const tt = (pos / SR), f = f0 * (1 + 0.015 * Math.sin(tt * 5.1)) * (1 - 0.18 * Math.max(0, (pos / N) - 0.75));
        ph += f / SR; let g = 0; if (ph >= 1) { ph -= 1; pk = 1; } g = pk; pk *= 0.55;
        let v = 0;
        for (let fI = 0; fI < 3; fI++) { const [a, b, c] = res(F[fI], [70, 100, 160][fI]); const y = a * g * A + b * st[fI][0] + c * st[fI][1]; st[fI][1] = st[fI][0]; st[fI][0] = y; v += y * [1, 0.55, 0.3][fI]; }
        if (P[1] && (k === 'f' || k === 'z' || k === 'p' || k === 'b')) nsF = P[1];   // Pause/Vokal: Rauschfilter bleibt auf dem letzten Reibelaut (Frequenz 0 = instabil)
        if (NA > 0) { const nf = nsF; const [a, b, c] = res(nf, nf * 0.5); const x = (Math.random() * 2 - 1) * NA; const y = a * x + b * ns[0] + c * ns[1]; ns[1] = ns[0]; ns[0] = y; v += y * 0.9; }
        d[pos] = v;
      }
      cf = tF; amp = k === 'p' || k === 'b' ? 0 : tA; nsAmp = tN; prevK = k;
    }
    let mx = 0; { const a = []; for (let i = 0; i < N; i += 3) a.push(Math.abs(d[i])); a.sort((x, y) => x - y); mx = a[Math.floor(a.length * 0.998)] * 1.1 || 1; }
    const q = 20, kk = Math.tanh(1.8); for (let i = 0; i < N; i++) d[i] = Math.round(Math.tanh(d[i] / (mx || 1) * 1.8) / kk * q) / q * 0.9;   // gepresst, dann grob gestuft wie ein 4-Bit-Wandler
    // in die Abtastrate des Geräts halten (Safari nimmt keine 11-kHz-Puffer); das Halten erhält den groben Klang
    const OR = ctx.sampleRate, M = Math.ceil(N * OR / SR), buf = ctx.createBuffer(1, M, OR), o = buf.getChannelData(0);
    for (let i = 0; i < M; i++) o[i] = d[Math.min(N - 1, Math.floor(i * SR / OR))];
    return buf;
  }
  let samCur = null;
  function samSay(txt) {
    if (!ctx) return; if (ctx.state === 'suspended') ctx.resume(); boomChain();
    if (samCur) { for (const s of samCur) try { s.stop(); } catch (e) { /* aus */ } samCur = null; }
    const t = ctx.currentTime + 0.03, out = ctx.createGain(); out.gain.value = 1.5; out.connect(master); const w = ctx.createGain(); w.gain.value = 0.5; out.connect(w); w.connect(boomVerb);
    const ec = ctx.createDelay(1); ec.delayTime.value = 0.23; const eg = ctx.createGain(); eg.gain.value = 0.28; out.connect(ec); ec.connect(eg); eg.connect(master);
    const srcs = [];
    for (const [f0, v, dl] of [[66, 1, 0], [33.4, 0.55, 0.012]]) { const s = ctx.createBufferSource(); s.buffer = samRender(txt, f0); const g = ctx.createGain(); g.gain.value = v; s.connect(g); g.connect(out); s.start(t + dl); srcs.push(s); }
    samCur = srcs;
    // Sirene weicht der Stimme aus, solange sie spricht
    if (sir && sir.out) { const d = srcs[0].buffer.duration, g = sir.out.gain, v = g.value || 0.5; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(v * 0.25, t + 0.12); g.setValueAtTime(v * 0.25, t + d); g.linearRampToValueAtTime(v, t + d + 0.8); }
  }
  // Kriegshorn: tief, schmutzig, verzerrt, mit Hall von weit her; am Ende sackt der Ton ab
  function warHorn(len, pitch) {
    if (!ctx) return; boomChain(); const t = ctx.currentTime + 0.05, L = len || 3.2, f0 = pitch || 58;
    const sh = ctx.createWaveShaper(), cv = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; cv[i] = Math.tanh(x * 6) * 0.9 + Math.sign(x) * 0.1 * (Math.abs(x) > 0.4 ? 1 : 0); } sh.curve = cv; sh.oversample = '2x';
    const pre = ctx.createGain(); pre.gain.value = 0.55; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3.5;
    lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1100, t + 0.7); lp.frequency.setValueAtTime(1100, t + L - 0.8); lp.frequency.exponentialRampToValueAtTime(160, t + L + 0.6);
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 420; body.Q.value = 1.4; body.gain.value = 7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.45); g.gain.setValueAtTime(0.22, t + L - 0.3); g.gain.linearRampToValueAtTime(0, t + L + 0.9);
    for (const [m, dt, v] of [[1, 0, 0.5], [1.007, 0, 0.4], [0.993, 0, 0.4], [1.5, 0, 0.18], [2, 0, 0.14], [0.5, 0, 0.35]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; const f = o.frequency; f.setValueAtTime(f0 * m * 0.82, t); f.exponentialRampToValueAtTime(f0 * m, t + 0.35); f.setValueAtTime(f0 * m, t + L - 0.6); f.exponentialRampToValueAtTime(f0 * m * 0.78, t + L + 0.9);
      const vib = ctx.createOscillator(); vib.frequency.value = 4.5 + Math.random(); const vg = ctx.createGain(); vg.gain.value = f0 * m * 0.012; vib.connect(vg); vg.connect(f); vib.start(t); vib.stop(t + L + 1);
      const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(pre); o.start(t + dt); o.stop(t + L + 1); }
    // Atem und Rasseln im Horn
    const n = noiseSource(false), nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = 0.8; const ng = ctx.createGain(); ng.gain.value = 0.25; n.connect(nf); nf.connect(ng); ng.connect(pre); noisePlay(n, t, L + 1);
    pre.connect(sh); sh.connect(lp); lp.connect(body); body.connect(g);
    const dry = ctx.createGain(); dry.gain.value = 0.45; g.connect(dry); dry.connect(master);
    const wet = ctx.createGain(); wet.gain.value = 1.1; g.connect(wet); wet.connect(boomVerb);
    const ec = ctx.createDelay(3); ec.delayTime.value = 2.3; const eg = ctx.createGain(); eg.gain.value = 0.3; g.connect(ec); ec.connect(eg); eg.connect(boomVerb); eg.connect(ec);
  }
  // Rechner-Geräusch: kurze, kalte Datentöne
  function dataChirp(n) { if (!ctx) return; let t = ctx.currentTime; for (let i = 0; i < (n || 7); i++) { tone([1760, 2349, 1175, 3136, 880][Math.floor(Math.random() * 5)], t, 0.07, 0.035, 'square'); t += 0.045 + Math.random() * 0.05; } }
  let boomLive = []; const EXPV = 0.2;
  let boomIn = null;
  function explosion(big, dist) {
    if (!ctx) return; boomChain();
    if (!boomIn) {   // ein gemeinsamer, sanfter Sättiger für alle Einschläge (vorher einer pro Explosion)
      const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 1.3) / Math.tanh(1.3); }
      boomIn = ctx.createGain(); boomIn.gain.value = 0.25;   // Rauschspitzen bis ~2.6: so bleibt der Sättiger im weichen Bereich
      const sh = ctx.createWaveShaper(); sh.curve = c; const so = ctx.createGain(); so.gain.value = 4 * BOOMV;
      boomIn.connect(sh); sh.connect(so); so.connect(master);
    }
    // Kinoartiger Einschlag: sofort da, satter Bauch, kurzer Feuerball, knappes Nachgrollen
    const d = Math.max(0, dist || 0), near = Math.max(0.15, Math.min(1, 1 - d / 2500));
    const t = ctx.currentTime + Math.min(d / 340 * 0.25, 0.5) + 0.01, size = big ? 1 : 0.65, rl = big ? 3.2 : 2.0;
    boomLive = boomLive.filter((e) => e > ctx.currentTime); const live = boomLive.length;
    const stack = 1 / (1 + 0.8 * live); boomLive.push(t + (big ? 2 : 1.3));   // gleichzeitige Einschläge: leiser, damit sie sich nicht übersteuern
    const lite = live >= 4;   // Salven: ab dem 5. gleichzeitigen Einschlag nur noch der Kern – spart Rechenzeit (Überlast knistert und reißt ab)
    const out = ctx.createGain(); out.gain.value = EXPV * size * (0.4 + 0.6 * near) * stack;
    const lp = kf(ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = 600 + 9000 * Math.pow(near, 2); lp.Q.value = 0.4;
    out.connect(lp); lp.connect(boomIn);
    if (!lite) { const send = ctx.createGain(); send.gain.value = 0.28 + 0.4 * (1 - near); lp.connect(send); send.connect(boomVerb); }
    // EINE Rauschquelle speist alle Schichten (vorher eine pro Schicht + bis zu 12 Trümmerstimmen: ~45 Knoten je Einschlag)
    const src = noiseSource(false); noisePlay(src, t, rl + 0.1);
    const layer = (start, dur, type, f0, f1, vol, att, q) => {
      const f = kf(ctx.createBiquadFilter()), g = ctx.createGain();
      f.type = type; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, start); f.frequency.exponentialRampToValueAtTime(f1, start + dur);
      g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0.0001, start);
      if (att > 0.1) g.gain.linearRampToValueAtTime(vol, start + att); else g.gain.exponentialRampToValueAtTime(vol, start + att);   // lange Anstiege linear: exponentiell kam alles in den letzten ms = zweiter Schlag
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur); g.gain.setValueAtTime(0, start + dur + 0.01);
      src.connect(f); f.connect(g); g.connect(out); return g;
    };
    // nur Rauschen, keine Töne: tonale Sinus-Sweeps klangen nach Bassdrum
    layer(t, big ? 1.6 : 1.0, 'lowpass', 5500, 380, 1.0, 0.004);                                // Explosionsrauschen, dunkelt ab
    layer(t, big ? 1.9 : 1.2, 'lowpass', 140, 110, 1.1, 0.01, 0.5);                             // Bassdruck als Rauschen
    if (lite) return;
    layer(t, 0.09, 'highpass', 400, 250, 0.6 * near, 0.001);                                    // breitbandiger Aufprall
    layer(t + 0.03, big ? 1.1 : 0.7, 'bandpass', 1400, 380, 0.5, 0.07, 0.8);                    // Feuer-Fauchen
    const rg = layer(t + 0.02, rl, 'lowpass', 380, 60, 0.9, 0.45);                              // Nachgrollen
    for (let k = 0.55; k < rl - 0.3; k += 0.15 + Math.random() * 0.2) rg.gain.setTargetAtTime(0.9 * Math.pow(1 - k / rl, 1.5) * (0.6 + Math.random() * 0.6), t + k, 0.05);
    rg.gain.setTargetAtTime(0, t + rl - 0.3, 0.08);
    layer(t + 0.6 + Math.random() * 0.3, big ? 1.0 : 0.6, 'lowpass', 600, 120, big ? 0.16 : 0.1, 0.12);   // ein Echo
    if (near > 0.4) {   // Trümmer und Feuerknistern: ein Filter, viele kurze Pegelstöße
      const f = kf(ctx.createBiquadFilter()), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 1.2; g.gain.setValueAtTime(0, t);
      const ts = []; for (let i = 0, n = big ? 12 : 7; i < n; i++) ts.push(t + 0.25 + Math.pow(Math.random(), 1.6) * (big ? 2.4 : 1.5));
      ts.sort((a, b) => a - b); let free = t;
      for (const st of ts) {
        if (st < free) continue; const len = 0.05 + Math.random() * 0.08, v = (0.025 + Math.random() * 0.045) * near * (1 - (st - t) / 3);
        f.frequency.setValueAtTime(900 + Math.random() * 2200, st);
        g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(v, st + 0.006); g.gain.linearRampToValueAtTime(0, st + len); free = st + len + 0.01;
      }
      src.connect(f); f.connect(g); g.connect(out);
    }
  }

  // s: {type:'prop'|'jet'|'bomber', throttle, speed, maxSpeed, flying, danger, dt, gpws}
  // drinnen in der Halle: der Wind draußen, gedämpft, in Böen; manchmal pfeift es durch eine Ritze, das Blech knackt
  let inK = 0, inT = 0, howl = null, stK = 0;
  function indoor(k) {
    if (!ctx) return; inK += (k - inK) * 0.08;
    if (!howl && inK > 0.01) { const n = noiseSource(true), lp = ctx.createBiquadFilter(), g = ctx.createGain(), wh = ctx.createBiquadFilter(), wg = ctx.createGain(), n2 = noiseSource(true);
      lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.7; g.gain.value = 0; n.connect(lp); lp.connect(g); g.connect(master);
      wh.type = 'bandpass'; wh.frequency.value = 820; wh.Q.value = 14; wg.gain.value = 0; n2.connect(wh); wh.connect(wg); wg.connect(master); n.start(); n2.start();
      howl = { g, lp, wh, wg, ph: Math.random() * 9 }; }
    if (!howl) return; const t = ctx.currentTime; if (t < inT) return; inT = t + 0.12;
    const T = t + howl.ph, gust = 0.5 + 0.3 * Math.sin(T * 0.21) + 0.2 * Math.sin(T * 0.53 + 1.7) + 0.12 * Math.sin(T * 1.31);
    const sw = 0.25 + stK * 0.75;   // drinnen: nur ein fernes, tiefes Brummen und ab und zu ein leises Pfeifen durch die Ritzen
    howl.g.gain.setTargetAtTime(inK * sw * (0.005 + gust * 0.01), t, 0.5); howl.lp.frequency.setTargetAtTime(260 + gust * 260, t, 0.6);
    const wk = Math.max(0, gust - 0.72) * 3.2; howl.wg.gain.setTargetAtTime(inK * sw * (0.0025 + wk * 0.016) * (0.6 + 0.4 * Math.sin(T * 0.37)), t, 0.6); howl.wh.frequency.setTargetAtTime(700 + gust * 380 + Math.sin(T * 0.9) * 60, t, 0.8);
    if (inK > 0.5 && Math.random() < 0.004) { const tt = t + 0.05; nb(tt, 0.35, 0.012 * inK, 'bandpass', 180 + Math.random() * 120, 90, 3); ring(tt, 70 + Math.random() * 50, 1.2, 0.006 * inK); }   // Blech knackt im Wind
  }
  function update(s) {
    if (!ctx) return;
    const t = ctx.currentTime;
    rTick(t);
    if (angelOn && !dying) {   // Engel-Szene: nur Hörner, Pad und leiser Wind
      engG.gain.setTargetAtTime(0, t, 0.5); rumbleG.gain.setTargetAtTime(0, t, 0.5);
      staticG.gain.setTargetAtTime(0, t, 0.2); windG.gain.setTargetAtTime(0.015, t, 1.5);
      musicUpdate(t, 0);
      return;
    }
    if (dying) {   // Todessequenz: Motor, Wind, Musik, Herzschlag schweigen
      engG.gain.setTargetAtTime(0, t, 0.08); rumbleG.gain.setTargetAtTime(0, t, 0.08);
      staticG.gain.setTargetAtTime(0, t, 0.2); windG.gain.setTargetAtTime(0, t, 0.6);
      musicUpdate(t, 1);
      return;
    }
    const sp = s.flying ? Math.min(1.3, s.speed / s.maxSpeed) : 0; stK = s.storm || 0;
    windG.gain.setTargetAtTime((0.02 + Math.min(sp, 1) * 0.018 + s.danger * 0.03 + stK * 0.12 + (s.rain || 0) * 0.06) * (1 - inK * 0.96), t, 0.4);
    const th = s.throttle, on = s.active;
    let f, g, rg, rf, ff;
    eng1.type = 'sine'; eng2.type = s.type === 'prop' || s.type === 'wren' ? 'sine' : 'triangle';
    if (s.type === 'jet') {            // ruhiges Rauschen
      f = 38 + th * 6; g = on ? 0.0014 + th * 0.0004 : 0; ff = 140; rg = on ? 0.0042 + th * 0.0012 : 0; rf = 280 + th * 60;   // immer leise im Hintergrund, auch mit Vollschub
      eng2.frequency.setTargetAtTime(f * 2.003, t, 0.4);
    } else if (s.type === 'heli') {    // leise, gedämpft
      f = 32 + th * 10; g = on ? 0.016 + th * 0.014 : 0; ff = 170; rg = on ? 0.01 + th * 0.012 : 0; rf = 240;
      eng2.frequency.setTargetAtTime(f * 1.5, t, 0.4);
    } else if (s.type === 'bomber') {  // tiefes, einschläferndes Summen
      f = 40 + th * 20; g = on ? 0.018 + th * 0.018 : 0; ff = 190 + th * 120; rg = on ? 0.005 + th * 0.003 : 0; rf = 260;
      eng2.frequency.setTargetAtTime(f * 1.012, t, 0.4);
    } else if (s.type === 'wren') {    // Wren: kaum mehr als ein fernes, weiches Summen – keine Schwebung, kein Pulsieren
      f = 41 + th * 7; g = on ? 0.0026 + th * 0.0012 : 0; ff = 115 + th * 20; rg = on ? 0.0022 + th * 0.0012 + sp * 0.001 : 0; rf = 210 + th * 30;
      eng2.frequency.setTargetAtTime(f * 2, t, 2.5);
    } else {                           // Propeller: ruhiges, warmes Brummen in reiner Quinte, Rauschen atmet langsam
      f = 44 + th * 6; g = on ? 0.0036 + th * 0.0008 : 0; ff = 128 + th * 14; rg = on ? 0.0028 + th * 0.0008 : 0; rf = 235 + th * 25;   // auch mit Vollgas nur ein leises, weiches Brummen
      eng2.frequency.setTargetAtTime(f * 1.5 + 0.18, t, 1.5);   // Quinte, ganz leicht verstimmt: sanfte, langsame Schwebung
    }
    const wren = s.type === 'wren', prop = s.type === 'prop' || wren, tc = wren ? 2.5 : prop ? 1.5 : 0.4;   // Propeller gleitet träge zwischen Drehzahlen
    eng2G.gain.setTargetAtTime(wren ? 0.2 : prop ? 0.32 : 1, t, 0.3);
    calmD.gain.setTargetAtTime(wren ? 0.05 : prop ? 0.14 : 0.03, t, 1);
    eng1.frequency.setTargetAtTime(f, t, tc);
    engF.frequency.setTargetAtTime(ff, t, tc);
    rumbleG.gain.setTargetAtTime(rg, t, on ? (prop ? 1.2 : 0.4) : 0.15); rumF.frequency.setTargetAtTime(rf, t, tc);
    engG.gain.setTargetAtTime(g, t, on ? (prop ? 1.2 : 0.4) : 0.15);
    lastEngF = f || lastEngF;
    staticG.gain.setTargetAtTime(Math.max(0, s.danger - 0.15) * 0.1 * (0.6 + Math.random() * 0.8), t, 0.05);
    musicUpdate(t, s.danger || 0);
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
    const s = noiseSource(false), f = kf(ctx.createBiquadFilter()), g = ctx.createGain();
    f.type = type; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out || master); noisePlay(s, t, dur);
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
    // leichte Sättigung statt harter Verzerrung, danach kräftig komprimiert (kein Übersteuern)
    const bus = ctx.createGain(); bus.gain.value = 0.3;
    const sh = ctx.createWaveShaper(), c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); }
    sh.curve = c; sh.oversample = '2x';
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 12; comp.attack.value = 0.001; comp.release.value = 0.4;
    const post = ctx.createGain(); post.gain.value = 0.9;
    bus.connect(sh); sh.connect(comp); comp.connect(post); post.connect(master);
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.7, t);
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
    for (let i = 0; i < 5; i++) ring(t + 0.05 + Math.random() * 0.6, 180 + Math.random() * 520, 1.6 + Math.random() * 2, 0.045, master);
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

  /* ---------- Der Engel: Kriegshörner des Jüngsten Gerichts – einzelne, gewaltige Stöße, die über den Himmel hallen ---------- */
  let tShape = null, tBus = null, angelOn = false;
  function hornBlast(t, dur, f0, f1, fEnd, vol, out) {
    // ein Stoß: tief ansetzen, schnell hochziehen (Quarte), halten, am Ende ächzend abfallen
    const sh = ctx.createWaveShaper(); sh.curve = tShape;
    const pre = ctx.createGain(); pre.gain.value = 0.32;   // nur leicht angesättigt (vorher hart bis zum Rechteck verzerrt = Übersteuern)
    const br = ctx.createBiquadFilter(); br.type = 'lowpass'; br.Q.value = 1.5;
    br.frequency.setValueAtTime(250, t); br.frequency.exponentialRampToValueAtTime(3400, t + 0.35); br.frequency.setTargetAtTime(1800, t + 0.6, 0.8); br.frequency.setTargetAtTime(300, t + dur - 0.3, 0.25);
    const horn = ctx.createBiquadFilter(); horn.type = 'peaking'; horn.frequency.value = 900; horn.Q.value = 1.4; horn.gain.value = 4;   // der schreiende Trichter
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.18); g.gain.setTargetAtTime(vol * 0.8, t + 0.4, 0.5); g.gain.setTargetAtTime(0.0001, t + dur - 0.25, 0.18);
    pre.connect(sh); sh.connect(br); br.connect(horn); horn.connect(g); g.connect(out);
    const growl = ctx.createOscillator(), gg = ctx.createGain(); growl.frequency.value = 28 + Math.random() * 6; gg.gain.value = f1 * 0.01;   // Knurren im Ton
    growl.connect(gg); growl.start(t); growl.stop(t + dur + 0.3);
    const parts = [[1, 'sawtooth', 1, 0], [1, 'sawtooth', 0.8, 11], [2, 'sawtooth', 0.35, -6], [0.5, 'sine', 0.4, 0], [2.76, 'sine', 0.1, 0]];   // + ein leiser metallischer Teilton
    for (const [m, type, a, det] of parts) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.detune.value = det; og.gain.value = a;
      o.frequency.setValueAtTime(f0 * m, t); o.frequency.exponentialRampToValueAtTime(f1 * m, t + 0.45);
      o.frequency.setValueAtTime(f1 * m, t + dur - 0.9); o.frequency.exponentialRampToValueAtTime(fEnd * m, t + dur);
      gg.connect(o.frequency); o.connect(og); og.connect(pre); o.start(t); o.stop(t + dur + 0.3);
    }
  }
  function trumpets(big) {
    if (!ctx) return; boomChain();
    if (!tShape) { tShape = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; tShape[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); } }
    const t0 = ctx.currentTime + 0.05;
    if (tBus) { const o = tBus; o.gain.cancelScheduledValues(t0); o.gain.setTargetAtTime(0, t0, 0.25); setTimeout(() => { try { o.disconnect(); } catch (e) { } }, 2500); }   // vorige Hörner ausblenden, nie zwei Signale übereinander
    if (big) angelOn = true;
    const out = ctx.createGain(); out.gain.value = big ? 1.05 : 1.05; tBus = out;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = big ? 6000 : 2200;
    const dry = ctx.createGain(); dry.gain.value = big ? 0.9 : 0.5;
    const wet = ctx.createGain(); wet.gain.value = big ? 0.6 : 1.0;
    out.connect(lp); lp.connect(dry); dry.connect(master); lp.connect(wet); wet.connect(boomVerb);
    // Echos von Bergen und Wolkendecke: mehrere späte Wiederholungen, jede dumpfer
    for (const [dt, a, fc] of [[0.42, 0.42, 1800], [0.95, 0.3, 1200], [1.7, 0.2, 800], [2.6, 0.12, 550]]) {
      const d = ctx.createDelay(4); d.delayTime.value = dt; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc; const eg = ctx.createGain(); eg.gain.value = a * (big ? 0.7 : 1);
      lp.connect(d); d.connect(f); f.connect(eg); eg.connect(master); eg.connect(boomVerb);
    }
    // Stoßfolge wie ein Signal: lang – kurz, kurz – sehr lang, höher, mit Ächzen am Ende. Zwei Hörner, eine Quinte auseinander, leicht versetzt.
    const B = 98, seq = [[0, 3.2, 1], [4.0, 0.9, 1], [5.2, 0.9, 1], [6.6, 5.4, 1.335]];
    for (const [d, dur, up] of seq) {
      const last = up > 1.1, f1 = B * 1.335 * up;
      hornBlast(t0 + d, dur, B * up, f1, last ? f1 * 0.7 : f1 * 0.94, 0.09, out);
      hornBlast(t0 + d + 0.07, dur - 0.07, B * 1.5 * up, f1 * 1.5, last ? f1 * 1.5 * 0.66 : f1 * 1.5 * 0.94, 0.055, out);
    }
    // darunter: Grollen, als würde der Himmel aufreißen
    const n = noiseSource(true), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); nf.type = 'lowpass'; nf.frequency.value = 80;
    ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(big ? 0.12 : 0.08, t0 + 2); ng.gain.setTargetAtTime(0.0001, t0 + 11, 0.9);
    n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t0, Math.random()); n.stop(t0 + 15);
  }
  // Nach der Umarmung: warmer, atmender A-Dur-Klang statt Wind
  let aPad = null;
  function angelPad(on) {
    if (!ctx) return; const t = ctx.currentTime;
    if (!on) { angelOn = false; if (aPad) { const a = aPad; aPad = null; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => a.o.forEach((o) => { try { o.stop(); } catch (e) { } }), 5000); } return; }
    if (aPad) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 6); g.connect(master); g.connect(delay);
    const o = [];
    [[110, 0.05], [164.8, 0.04], [220, 0.035], [277.2, 0.03], [329.6, 0.025], [440, 0.015], [554.4, 0.01]].forEach(([f, v], i) => {
      const x = ctx.createOscillator(), xg = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      x.type = 'sine'; x.frequency.value = f; x.detune.value = (Math.random() - 0.5) * 6; xg.gain.value = v;
      l.frequency.value = 0.05 + i * 0.013; lg.gain.value = v * 0.6; l.connect(lg); lg.connect(xg.gain);
      x.connect(xg); xg.connect(g); x.start(t); l.start(t); o.push(x, l);
    });
    aPad = { g, o };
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
  /* ===== Das Radio des Shriekers: eine alte Tanzplatte aus den Zwanzigern, die kein Sender spielt =====
     Eigene Melodie und Akkordfolge im Stil der Zeit: Foxtrott in Es-Dur, Klarinette, Banjo, Tuba, Besen. Kein Gesang. */
  const RBPM = 112, RQ = 60 / RBPM;
  const RCHORD = {
    Eb6: [51, [63, 67, 70, 72]], Cm7: [48, [60, 63, 67, 70]], Fm7: [53, [63, 65, 68, 72]], Bb7: [46, [62, 65, 68, 70]],
    Edim: [52, [61, 64, 67, 70]], C7: [48, [60, 64, 67, 70]], F7: [53, [63, 65, 69, 72]], Eb7: [51, [61, 63, 67, 70]],
    Ab6: [44, [60, 63, 65, 68]], Abm6: [44, [59, 63, 65, 68]], EbG: [43, [63, 67, 70, 72]], Gbd: [42, [60, 63, 66, 69]]
  };
  const RSONG = [   // [Akkorde], [Melodie: Ton, Schläge]
    [[['Eb6', 4]], [[67, 1.5], [68, 0.5], [70, 2]]], [[['Cm7', 4]], [[72, 3], [70, 1]]],
    [[['Fm7', 2], ['Bb7', 2]], [[68, 1.5], [67, 0.5], [65, 2]]], [[['Eb6', 2], ['Edim', 2]], [[67, 4]]],
    [[['Fm7', 4]], [[68, 1.5], [70, 0.5], [72, 2]]], [[['Bb7', 4]], [[74, 1], [72, 1], [70, 2]]],
    [[['Eb6', 2], ['C7', 2]], [[67, 1.5], [70, 0.5], [76, 2]]], [[['F7', 2], ['Bb7', 2]], [[72, 1], [69, 1], [70, 2]]],
    [[['Eb6', 4]], [[67, 1.5], [68, 0.5], [70, 2]]], [[['Eb7', 4]], [[73, 2], [72, 1], [70, 1]]],
    [[['Ab6', 4]], [[72, 3], [68, 1]]], [[['Abm6', 4]], [[71, 2], [68, 2]]],
    [[['EbG', 2], ['Gbd', 2]], [[70, 2], [69, 2]]], [[['Fm7', 2], ['Bb7', 2]], [[68, 1.5], [65, 0.5], [74, 2]]],
    [[['Eb6', 4]], [[75, 3], [null, 1]]], [[['Fm7', 2], ['Bb7', 2]], [[null, 2], [70, 1], [68, 1]]]
  ];
  const REV = (function () {   // alle Noten eines Durchlaufs in Schlägen
    const ev = []; let b0 = 0;
    RSONG.forEach(([ch, mel]) => {
      let b = b0; for (const [n, d] of mel) { if (n) ev.push({ b, k: 'v', n, d }); b += d; }
      b = b0; for (const [c, d] of ch) {
        const [root, tones] = RCHORD[c];
        for (let i = 0; i < d; i++) {
          if (i % 2 === 0) ev.push({ b: b + i, k: 'b', n: (b + i) % 4 ? root + 7 : root, d: 0.8 });   // Tuba auf 1 und 3
          ev.push({ b: b + i, k: 'c', ns: tones, acc: i % 2 });   // Banjo auf jeden Schlag, betont auf 2 und 4
        }
        b += d;
      }
      for (let i = 0; i < 8; i++) ev.push({ b: b0 + i * 0.5 + (i % 2 ? 0.17 : 0), k: 'h', d: i % 2 ? 0.5 : 0.9 });
      b0 += 4;
    });
    return ev.sort((a, c) => a.b - c.b);
  })();
  const RLEN = RSONG.length * 4;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rd = { on: false, built: false, inp: null, vol: null, pan: null, lp: null, warp: null, hiss: null, start: 0, done: 0, idx: 0, loop: 0, crackT: 0 };
  function rBuild() {
    if (rd.built) return; rd.built = true;
    rd.inp = ctx.createGain(); rd.inp.gain.value = 1;
    const sh = ctx.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } sh.curve = cv;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320; hp.Q.value = 0.7;
    rd.lp = ctx.createBiquadFilter(); rd.lp.type = 'lowpass'; rd.lp.frequency.value = 2900; rd.lp.Q.value = 1.1;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1200; pk.gain.value = 5; pk.Q.value = 0.8;
    rd.vol = ctx.createGain(); rd.vol.gain.value = 0;
    rd.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    rd.inp.connect(sh); sh.connect(hp); hp.connect(pk); pk.connect(rd.lp); rd.lp.connect(rd.vol); rd.vol.connect(rd.pan); rd.pan.connect(outPost);
    rd.warp = ctx.createConstantSource(); rd.warp.offset.value = 0; rd.warp.start();
    // Rauschen der alten Platte
    const hs = noiseSource(true), hf = ctx.createBiquadFilter(), hg = ctx.createGain(); hf.type = 'bandpass'; hf.frequency.value = 2400; hf.Q.value = 0.6; hg.gain.value = 0.018;
    hs.connect(hf); hf.connect(hg); hg.connect(hp); hs.start(); rd.hiss = hg;
  }
  function rOsc(type, f, t, end) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); rd.warp.connect(o.detune); o.start(t); o.stop(end); return o; }
  function rVoice(n, t, dur) {   // Klarinette: hohl (ungerade Obertöne), weicher Ansatz, flatterndes Vibrato
    const f = mtof(n), L = dur * RQ, end = t + L + 0.3;
    const o = rOsc('square', f * 0.985, t, end); o.frequency.setTargetAtTime(f, t, 0.03);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 6.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(L, 0.5)); vib.connect(vg); vg.connect(o.frequency); vib.start(t); vib.stop(end);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.linearRampToValueAtTime(2200, t + 0.06); lp.frequency.linearRampToValueAtTime(1500, t + L); lp.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.04); g.gain.setValueAtTime(0.1, t + Math.max(0.05, L - 0.06)); g.gain.linearRampToValueAtTime(0, t + L + 0.12);
    o.connect(lp); lp.connect(g); g.connect(rd.inp);
  }
  function rKeys(ns, t, acc) {   // Banjo: kurz, hell, gezupft
    const g = ctx.createGain(), v = acc ? 0.05 : 0.028; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.9; bp.connect(g); g.connect(rd.inp);
    ns.forEach((n, i) => { const o = rOsc('sawtooth', mtof(n + 12), t + i * 0.008, t + 0.36); o.connect(bp); });
  }
  function rBass(n, t, d) {   // Tuba: rund, kurzer Atemstoß
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + d * RQ + 0.15); g.connect(rd.inp);
    const o = rOsc('sawtooth', mtof(n - 12), t, t + d * RQ + 0.2), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; o.connect(lp); lp.connect(g);
    const o2 = rOsc('sine', mtof(n), t, t + d * RQ + 0.2); o2.connect(g);
  }
  function rBrush(t, v) { nb(t, 0.12 + v * 0.1, 0.02 * v, 'bandpass', 5200, 3600, 0.9, rd.inp); }
  function rTick(t) {
    if (!rd.on) return;
    if (t > rd.crackT) { rd.crackT = t + 0.03 + Math.random() * 0.25; nb(t + 0.01, 0.004 + Math.random() * 0.01, 0.05 + Math.random() * 0.12, 'highpass', 2500, 2500, 0.7, rd.inp); }
    const horizon = t + 0.35;
    while (true) {
      const e = REV[rd.idx], at = rd.start + (rd.loop * RLEN + e.b) * RQ;
      if (at > horizon) break;
      if (at > t - 0.05) {
        if (e.k === 'v') rVoice(e.n, at, e.d); else if (e.k === 'b') rBass(e.n, at, e.d); else if (e.k === 'c') rKeys(e.ns, at, e.acc); else rBrush(at, e.d);
      }
      rd.idx++; if (rd.idx >= REV.length) { rd.idx = 0; rd.loop++; }
    }
  }
  function rScratch(t, vol) {   // Nadel rutscht über die Platte
    const s = noiseSource(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3800, t + 0.12); f.frequency.exponentialRampToValueAtTime(600, t + 0.35);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    s.connect(f); f.connect(g); g.connect(rd.pan); noisePlay(s, t, 0.45);
  }

  const api = { indoor, get inK() { return inK; },
    gameDuck(on) { if (!ctx) return; gameLvl = on ? 0.07 : 0.7; if (!muted && !dying) master.gain.setTargetAtTime(gameLvl, ctx.currentTime, on ? 1.1 : 1.6); },
    radioOn() {
      if (!ctx) return; rBuild(); const t = ctx.currentTime;
      rd.on = true; rd.idx = 0; rd.loop = 0; rd.start = t + 1.2; rd.warp.offset.cancelScheduledValues(t); rd.warp.offset.setValueAtTime(0, t);
      rd.vol.gain.cancelScheduledValues(t); rd.vol.gain.setValueAtTime(0, t); rd.hiss.gain.value = 0.018;
      nb(t, 0.6, 0.12, 'bandpass', 4000, 900, 0.8, rd.inp);   // Knacken beim Einschalten
    },
    radioMix(vol, pan, behind, warp) {   // Lautstärke (Nähe), Richtung, dumpfer von hinten, Leiern beim Näherkommen
      if (!ctx || !rd.built) return; const t = ctx.currentTime;
      rd.vol.gain.setTargetAtTime(muted ? 0 : vol, t, 0.25);
      if (rd.pan.pan) rd.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.15);
      rd.lp.frequency.setTargetAtTime(behind ? 1500 : 3000, t, 0.3);
      rd.warp.offset.setTargetAtTime(warp, t, 0.6);
    },
    radioOff(scratch) {
      if (!ctx || !rd.built) return; const t = ctx.currentTime;
      if (scratch) rScratch(t, 0.5);
      rd.on = false; rd.vol.gain.cancelScheduledValues(t); rd.vol.gain.setTargetAtTime(0, t + (scratch ? 0.08 : 0), scratch ? 0.05 : 0.9);
    },
    get radioLevel() { return rd.vol ? rd.vol.gain.value : 0; },
    radioSkip() { if (!ctx || !rd.built) return; const t = ctx.currentTime; rScratch(t, 0.45); rd.idx = 0; rd.loop = 0; rd.start = t + 1.6; },
    scream() {   // Schrei beim Zugriff: geht am geduckten Spielton vorbei direkt nach vorn
      if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.03); g.gain.setValueAtTime(0.5, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3); g.connect(outPost);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1100, t); bp.frequency.linearRampToValueAtTime(2300, t + 0.9); bp.Q.value = 1.4; bp.connect(g);
      for (const [f0, f1] of [[520, 1240], [560, 1320], [700, 1580], [433, 980]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.5); o.frequency.linearRampToValueAtTime(f1 * 0.92, t + 1.2); o.connect(bp); o.start(t); o.stop(t + 1.35); }
      const s = noiseSource(false), sg = ctx.createGain(); sg.gain.setValueAtTime(0.35, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.8); s.connect(sg); sg.connect(bp); noisePlay(s, t, 0.85);
      const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.6); og.gain.setValueAtTime(0.7, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(og); og.connect(outPost); o.start(t); o.stop(t + 0.75);
      if (rd.built) rScratch(t, 0.6);
    },
    init, update, crashBig, deathWind, trumpets, angelPad,
    get gust() { return dWind ? dWind.gust : 0; },
    click() { if (!ctx) return; tone(660, ctx.currentTime, 0.12, 0.05, 'triangle'); },
    cannon() { burst(0.06, 0.12, 4000, 900, 'bandpass'); },
    revolver() { if (!ctx) return; const t = ctx.currentTime; thump(t, 0.35); burst(0.09, 0.32, 3200, 700, 'bandpass'); burst(0.7, 0.12, 900, 80, 'lowpass', t + 0.04); },
    rifle() { if (!ctx) return; const t = ctx.currentTime; thump(t, 0.5); burst(0.07, 0.4, 4200, 1200, 'bandpass'); burst(1.4, 0.16, 1100, 60, 'lowpass', t + 0.03); },
    // neue Waffen von James Repo; v: 0.35 mit Schalldämpfer
    wpn(kind, v) { if (!ctx) return; const t = ctx.currentTime; v = v || 1;
      if (kind === 'ar') { thump(t, 0.28 * v); burst(0.05, 0.3 * v, v < 1 ? 1600 : 3800, 900, 'bandpass'); if (v === 1) burst(0.45, 0.09, 900, 70, 'lowpass', t + 0.03); }
      else if (kind === 'mg') { thump(t, 0.42 * v); burst(0.07, 0.36 * v, v < 1 ? 1300 : 3000, 600, 'bandpass'); if (v === 1) burst(0.7, 0.1, 800, 60, 'lowpass', t + 0.03); }
      else if (kind === 'mini') { burst(0.035, 0.22 * v, v < 1 ? 1500 : 3600, 1200, 'bandpass'); if (Math.random() < 0.3) thump(t, 0.2 * v); }
      else if (kind === 'spin') tone(180 + 260 * v, t, 0.12, 0.05, 'sawtooth');
      else if (kind === 'flame') nb(t, 0.16, 0.16, 'lowpass', 700 + Math.random() * 300, 300, 0.6);
      else if (kind === 'rocket') { burst(0.6, 0.35, 2400, 300, 'bandpass'); thump(t, 0.3); }
      else if (kind === 'throw') { tone(420, t, 0.12, 0.05, 'triangle'); burst(0.15, 0.08, 1800, 600, 'bandpass'); }
      else if (kind === 'pin') tone(2600, t, 0.05, 0.05, 'square'); },
    gunClick(n) { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < (n || 1); i++) tone(1800 + i * 300, t + i * 0.09, 0.03, 0.06, 'square'); },
    knock(n, gap) {   // dumpfes Klopfen unter dem Eis: n Schläge
      if (!ctx) return; gap = gap || 0.42;
      for (let i = 0; i < n; i++) { const t = ctx.currentTime + i * gap, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.25);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.45); nb(t, 0.08, 0.18, 'lowpass', 400, 200, 0.8); }
    },
    deep() {   // etwas sehr Großes zieht unter dem Eis vorbei
      if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 2); g.gain.linearRampToValueAtTime(0, t + 9); g.connect(master);
      for (const f of [27, 31, 41]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.8, t + 9); o.connect(g); o.start(t); o.stop(t + 9.2); }
      nb(t + 1, 6, 0.12, 'lowpass', 160, 60, 0.7);
    },
    aaTone() {   // altes Radar: ein trockener Warnton
      if (!ctx) return; const t = ctx.currentTime;
      for (let i = 0; i < 3; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = 1180; g.gain.setValueAtTime(0, t + i * 0.22); g.gain.linearRampToValueAtTime(0.05, t + i * 0.22 + 0.01); g.gain.linearRampToValueAtTime(0, t + i * 0.22 + 0.12); o.connect(g); g.connect(master); o.start(t + i * 0.22); o.stop(t + i * 0.22 + 0.15); }
    },
    howl() {   // Wendigo: fernes, hohles Heulen, das in ein Kreischen umschlägt
      if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.8); g.gain.setValueAtTime(0.16, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2); g.connect(master);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 3; bp.connect(g);
      for (const [f0, f1] of [[180, 420], [183, 430], [270, 900]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 2.4); o.frequency.linearRampToValueAtTime(f0 * 0.8, t + 3.1); o.connect(bp); o.start(t); o.stop(t + 3.3); } },
    // Railgun: kurzes Aufladen, elektrischer Knall, ein metallisches Singen, das nach unten wegzischt, tiefer Druck und ein Echo im Raum
    rail() {
      if (!ctx) return; const t = ctx.currentTime; if (t - (this._railT || 0) < 0.08) return; const quick = t - (this._railT || 0) < 0.35; this._railT = t; const v = quick ? 0.6 : 1;
      { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(600, t); o.frequency.exponentialRampToValueAtTime(3400, t + 0.06);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * v, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.07); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1); }
      const t1 = t + 0.06;
      nb(t1, 0.05, 0.32 * v, 'highpass', 5200, 2600, 0.7);
      nb(t1, 0.22, 0.16 * v, 'bandpass', 3800, 700, 2.5);
      for (const [f0, f1, ty, vol] of [[2900, 140, 'sawtooth', 0.07], [2950, 150, 'sawtooth', 0.06], [1460, 90, 'square', 0.035]]) {
        const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = ty; o.frequency.setValueAtTime(f0, t1); o.frequency.exponentialRampToValueAtTime(f1, t1 + 0.55);
        bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueAtTime(3200, t1); bp.frequency.exponentialRampToValueAtTime(260, t1 + 0.55);
        g.gain.setValueAtTime(vol * v, t1); g.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.6); o.connect(bp); bp.connect(g); g.connect(master); if (delay && !quick) g.connect(delay); o.start(t1); o.stop(t1 + 0.65); }
      ring(t1, 1740 + Math.random() * 120, 0.9, 0.03 * v);
      { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t1); o.frequency.exponentialRampToValueAtTime(32, t1 + 0.35);
        g.gain.setValueAtTime(0.45 * v, t1); g.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.4); o.connect(g); g.connect(master); o.start(t1); o.stop(t1 + 0.45); }
      if (!quick) nb(t1 + 0.05, 1.1, 0.05, 'bandpass', 1400, 300, 1.2);
    },
    missile() { burst(0.9, 0.2, 2500, 200, 'bandpass'); },
    bomb() {   // Ausklinken: Schloss öffnet, Bombe rutscht aus dem Schacht, Luftrauschen
      if (!ctx) return; const t = ctx.currentTime; thump(t, 0.35); thump(t + 0.05, 0.18);
      burst(0.05, 0.12, 3200, 1500, 'bandpass'); burst(1.1, 0.09, 900, 250, 'bandpass');
    },
    explosion,
    gear() {   // Hydraulik summt, am Ende rastet das Fahrwerk ein
      if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(118, t + 2.3);
      lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018, t + 0.3); g.gain.setValueAtTime(0.018, t + 2.0); g.gain.linearRampToValueAtTime(0, t + 2.4);
      o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + 2.5);
      thump(t + 2.45, 0.22);
    },
    flare() { burst(0.8, 0.1, 3500, 500, 'bandpass'); },
    tankGun() {   // schwerer Einzelschuss: trockener Knall, tiefer Schub, kurzer Nachhall
      if (!ctx) return; const t = ctx.currentTime; thump(t, 0.7); thump(t + 0.02, 0.4);
      burst(0.12, 0.3, 2600, 500, 'bandpass'); burst(0.9, 0.22, 600, 60, 'lowpass');
    },
    cloak(on) {   // weiches, gläsernes Wischen (an: aufwärts, aus: abwärts)
      if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(on ? 300 : 900, t); o.frequency.exponentialRampToValueAtTime(on ? 900 : 300, t + 0.7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.15); g.gain.linearRampToValueAtTime(0, t + 0.8);
      o.connect(g); g.connect(master); if (delay) g.connect(delay); o.start(t); o.stop(t + 0.9);
      burst(0.7, 0.04, on ? 1500 : 4000, on ? 4000 : 1500, 'bandpass');
    },
    lockTone(on) {   // Dauerton bei Zielerfassung (wie ein Suchkopf, der das Ziel hält)
      if (!ctx) return; const t = ctx.currentTime;
      if (!lockO) {
        lockO = ctx.createOscillator(); lockO.type = 'sine'; lockO.frequency.value = 1180; lockG = ctx.createGain(); lockG.gain.value = 0;
        lockO.connect(lockG); lockG.connect(master); lockO.start();
      }
      lockG.gain.setTargetAtTime(on ? 0.014 : 0, t, 0.02);
    },
    speerCharge(sec) {   // etwas sehr Großes lädt auf: tiefes Brummen steigt, Obertöne kreischen hoch
      if (!ctx) return; const t = ctx.currentTime;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + sec); g.gain.setValueAtTime(0.0001, t + sec + 0.05); g.connect(master);
      [[38, 160, 'sine', 1], [76, 620, 'triangle', 0.35], [150, 2400, 'sine', 0.12]].forEach(([f0, f1, ty, v]) => {
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = ty; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sec);
        og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + sec + 0.1);
      });
      burst(sec, 0.05, 300, 6000, 'bandpass');
    },
    siren(on, fast) { if (on) sirenStart(on === true ? 3 : on); else sirenStop(fast); },
    data(n) { dataChirp(n); },
    horn(len, pitch) { warHorn(len, pitch); },
    wtRail() { wtRailSnd(); },
    sam(t) { try { samSay(t); return true; } catch (e) { console.warn('voice', e); return false; } },
    _meter() { if (!ctx) return null; if (!this._an) { this._an = ctx.createAnalyser(); this._an.fftSize = 2048; master.connect(this._an); } const a = new Float32Array(2048); this._an.getFloatTimeDomainData(a); let r = 0; for (const v of a) r += v * v; return +(Math.sqrt(r / 2048)).toFixed(4) + "/" + master.gain.value.toFixed(2); },
    _samRms(t) { const b = samRender(t, 66), d = b.getChannelData(0); let r = 0, z = 0; for (let i = 0; i < d.length; i++) { r += d[i] * d[i]; if (d[i] === 0) z++; } return [+(Math.sqrt(r / d.length)).toFixed(3), +(z / d.length).toFixed(2)]; },
    _samPeak(t) { const b = samRender(t, 66), d = b.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i += 7) m = Math.max(m, Math.abs(d[i])); return [b.sampleRate, b.duration.toFixed(2), m.toFixed(2)]; },
    wtImpact(hit) { wtImpactSnd(hit); },
    sirenPreload() { sirFetch(); },
    lockTone(on) { if (!ctx) return; tone(on ? 220 : 165, ctx.currentTime, 0.9, 0.05, 'sawtooth'); tone(on ? 233 : 155, ctx.currentTime, 0.9, 0.04, 'sawtooth'); },
    beep(hi) { if (!ctx) return; tone(hi ? 1320 : 880, ctx.currentTime, hi ? 0.5 : 0.12, 0.045, 'sine'); },
    land() { burst(0.25, 0.3, 500, 80, 'lowpass'); },
    scare() { burst(1.6, 0.35, 1800, 90, 'bandpass'); if (ctx) thump(ctx.currentTime, 0.8); },
    radio() { burst(0.5, 0.06, 5000, 1500, 'highpass'); },
    radioHiss(sec) {   // leises Funkrauschen unter der Stimme, mit Klick am Ende
      if (!ctx) return; const t = ctx.currentTime, d = Math.min(14, sec || 3), n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
      n.buffer = b; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.8; const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018, t + 0.08); g.gain.setValueAtTime(0.018, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.15);
      n.connect(bp); bp.connect(g); g.connect(master); n.start(t); n.stop(t + d + 0.2); burst(0.35, 0.05, 4000, 1500, 'highpass', t + d); },
    coin() { if (!ctx) return; const t = ctx.currentTime; tone(880, t, 0.25, 0.08, 'triangle', true); tone(1320, t + 0.1, 0.4, 0.08, 'triangle', true); },
    duck(sec) { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(0.02, t, 0.15); master.gain.setTargetAtTime(gameLvl, t + sec, 0.6); },
    bell(n) {   // Kirchenglocke: Teiltöne mit langem Ausklang
      if (!ctx) return; const t0 = ctx.currentTime;
      for (let k = 0; k < (n || 3); k++) { const t = t0 + k * 2.1; for (const [m, v, d] of [[1, 0.16, 6], [2.0, 0.07, 4], [2.4, 0.06, 3.5], [3.0, 0.04, 2.5], [4.2, 0.025, 1.8], [0.5, 0.08, 7]]) tone(196 * m, t, d, v, 'sine', true); }
    },
    step() { if (!ctx) return; burst(0.07, 0.05, 900, 300, 'lowpass'); },
    levels() { return ctx ? { eng: +engG.gain.value.toFixed(4), rumble: +rumbleG.gain.value.toFixed(4), wind: +windG.gain.value.toFixed(4), hum: !!this._hum, diesel: !!this._dsl, juke: !!this.jukeOn, ctx: ctx.state } : null; },
    hum(on) {   // Generator: tiefes Brummen
      if (!ctx) return;
      if (on && !this._hum) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 50; f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = 0.0; g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.5); o.connect(f); f.connect(g); g.connect(master); o.start(); this._hum = { o, g }; }
      else if (!on && this._hum) { const h = this._hum; h.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8); h.o.stop(ctx.currentTime + 1); this._hum = null; }
    },
    ping() { if (!ctx) return; const t = ctx.currentTime; tone(98, t, 1.8, 0.09, 'sine', true); },
    diesel(on, rpm) {   // Schneeraupe: tuckernder Diesel, Drehzahl 0..1
      if (!ctx) return;
      if (on && !this._dsl) {
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain();
        // weich statt übersteuert: Rechteck-LFO klickte, Resonanz und Pegel waren zu hoch → Sinus-Takt, flacher Filter, sanfte Sättigung, Kompressor
        o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = 38; o2.frequency.value = 19; lfo.type = 'sine'; lfo.frequency.value = 9; lg.gain.value = 0.28; am.gain.value = 0.62;
        f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 0.7; g.gain.value = 0; g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.6);
        const ws = ctx.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; cv[i] = Math.tanh(x * 1.4) / Math.tanh(1.4); } ws.curve = cv;
        const og = ctx.createGain(); og.gain.value = 0.5; const cmp = ctx.createDynamicsCompressor(); cmp.threshold.value = -18; cmp.ratio.value = 4; cmp.attack.value = 0.01; cmp.release.value = 0.2;
        lfo.connect(lg); lg.connect(am.gain); o.connect(og); o2.connect(og); og.connect(f); f.connect(ws); ws.connect(am); am.connect(cmp); cmp.connect(g); g.connect(master); o.start(); o2.start(); lfo.start();
        this._dsl = { o, o2, lfo, f, g };
      } else if (!on && this._dsl) { const d = this._dsl, t = ctx.currentTime; d.g.gain.linearRampToValueAtTime(0, t + 0.6); for (const x of [d.o, d.o2, d.lfo]) x.stop(t + 0.7); this._dsl = null; }
      if (on && this._dsl) { const d = this._dsl, t = ctx.currentTime, r = Math.max(0, Math.min(1, rpm || 0)); d.o.frequency.setTargetAtTime(38 + r * 34, t, 0.3); d.o2.frequency.setTargetAtTime(19 + r * 17, t, 0.3); d.lfo.frequency.setTargetAtTime(9 + r * 13, t, 0.3); d.f.frequency.setTargetAtTime(240 + r * 360, t, 0.3); d.g.gain.setTargetAtTime(0.05 + r * 0.035, t, 0.3); }
    },
    // Jukebox: kleine Swing-Nummern (Bass, Akkorde auf 2 und 4, Melodie, Besen), eigener Weg am Musikschalter vorbei
    juke(on, song) {
      if (!ctx) return;
      if (on && !this._jk) { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 2400; lp.connect(g); g.connect(master);
        this._jk = { g, lp, t: ctx.currentTime + 0.15, st: 0, song: song === undefined ? Math.floor(Math.random() * 3) : song, v: 0 }; this._jkI = setInterval(() => this._jkTick(), 100); }
      else if (!on && this._jk) { const j = this._jk; j.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); clearInterval(this._jkI); this._jk = null; setTimeout(() => { try { j.g.disconnect(); } catch (e) { } }, 2000); }
    },
    jukeVol(v) { if (this._jk && Math.abs(v - this._jk.v) > 0.01) { this._jk.v = v; this._jk.g.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 0.25); } },
    get jukeOn() { return !!this._jk; },
    _jkTick() {
      const j = this._jk; if (!j) return; const SONGS = [{ bpm: 118, key: 48, prog: [0, 9, 2, 7], scale: [0, 2, 4, 7, 9, 12, 14, 16] }, { bpm: 96, key: 46, prog: [0, 5, 7, 0], scale: [0, 2, 4, 5, 7, 9, 12, 14] }, { bpm: 132, key: 50, prog: [0, 4, 9, 7], scale: [0, 3, 5, 7, 10, 12, 15, 17] }];
      const S = SONGS[j.song % 3], e8 = 30 / S.bpm, f = (n) => 440 * Math.pow(2, (n - 69) / 12);
      const note = (n, t, d, v, ty) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = ty || 'triangle'; o.frequency.value = f(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(j.lp); o.start(t); o.stop(t + d + 0.05); };
      while (j.t < ctx.currentTime + 0.4) {
        const t = j.t, k = j.st, bar = Math.floor(k / 8) % 4, b8 = k % 8, root = S.key + S.prog[bar], sw = b8 % 2 ? e8 * 0.18 : 0;
        if (b8 % 2 === 0) note(root - 12 + [0, 7, 12, 7][b8 / 2], t, e8 * 1.8, 0.16, 'sine');
        if (b8 === 2 || b8 === 6) for (const iv of [4, 7, 10]) note(root + iv + (j.song % 3 === 2 ? -1 : 0) + 12, t, e8 * 0.9, 0.035);
        if ((k * 7 + bar * 3) % 5 < 3) { const m = S.scale[(k * 5 + bar * 2 + (k >> 3)) % S.scale.length]; note(root + 12 + m, t + sw, e8 * (b8 % 4 === 0 ? 2.4 : 1.2), 0.05, 'square'); }
        if (b8 % 2 === 1 || b8 === 4) { const n = ctx.createBufferSource(), g = ctx.createGain(), hp = ctx.createBiquadFilter(); n.buffer = this._nb || (this._nb = (() => { const b = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); return b; })()); hp.type = 'highpass'; hp.frequency.value = 5000; g.gain.value = 0.03; n.connect(hp); hp.connect(g); g.connect(j.lp); n.start(t + sw); }
        j.t += e8; j.st++;
      }
    },
    purr() { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 26; am.frequency.value = 2.2; ag.gain.value = 0.5; lp.type = 'lowpass'; lp.frequency.value = 180;
      am.connect(ag); ag.connect(g.gain); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 3.2); o.connect(lp); lp.connect(g); g.connect(master); o.start(t); am.start(t); o.stop(t + 3.3); am.stop(t + 3.3); },
    woof() { if (!ctx) return; const t = ctx.currentTime; for (const d of [0, 0.32]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(260, t + d); o.frequency.exponentialRampToValueAtTime(140, t + d + 0.14); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.06, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.18); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + 0.2); } },
    hoot() { if (!ctx) return; const t = ctx.currentTime; tone(392, t, 0.5, 0.05, 'sine', true); tone(370, t + 0.6, 0.9, 0.05, 'sine', true); },
    chirp() { if (!ctx) return; const t = ctx.currentTime; for (let k = 0; k < 3; k++) tone(1800 + k * 300, t + k * 0.09, 0.08, 0.025, 'sine', true); },
    bubble() { if (!ctx) return; const t = ctx.currentTime; for (let k = 0; k < 4; k++) { const o = ctx.createOscillator(), g = ctx.createGain(), s = t + k * 0.12 + Math.random() * 0.05; o.type = 'sine'; o.frequency.setValueAtTime(500 + Math.random() * 300, s); o.frequency.exponentialRampToValueAtTime(1400, s + 0.06); g.gain.setValueAtTime(0.03, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.08); o.connect(g); g.connect(master); o.start(s); o.stop(s + 0.1); } },
    scrape(v) { if (!ctx || v <= 0) return; burst(0.18, 0.05 * Math.min(1, v), 2200, 700, 'bandpass'); },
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
    mute(on) { muted = on; if (master) master.gain.value = on ? 0 : gameLvl; if (rd.vol && on) rd.vol.gain.value = 0; },
    toggleMusic() { mOn = !mOn; try { localStorage.setItem('flewby_music', mOn ? '1' : '0'); } catch (e) { } mDuck = -1; return mOn; }
  };
  return api;
})();
