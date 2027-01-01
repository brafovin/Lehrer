// Tischspiele: TOWERSTACKS (Kartenspiel, übliche Regeln) und Schach. Reines DOM, unabhängig vom Spiel.
window.TableGames = (function () {
  'use strict';
  const el = (tag, cls, html) => { const d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ===================== TOWERSTACKS ===================== */
  // 108 Karten: je Farbe eine 0, zwei 1-9, zwei Aussetzen, zwei Richtungswechsel, zwei +2; dazu 4 Farbwahl und 4 Farbwahl +4.
  // Regeln wie am Küchentisch: Farbe oder Zahl/Symbol bedienen, sonst eine ziehen (passt sie, darf man sie gleich legen).
  // Richtungswechsel zu zweit = Aussetzen. Bei der vorletzten Karte "TOWER!" rufen, sonst zwei Strafkarten, wenn man erwischt wird.
  const COLS = ['r', 'y', 'g', 'b'], CNAME = { r: 'red', y: 'yellow', g: 'green', b: 'blue' };
  const SYM = { skip: '⊘', rev: '⇄', d2: '+2', wild: '★', d4: '+4' };
  function deck() { const d = []; let id = 0;
    for (const c of COLS) { d.push({ c, v: '0', id: id++ }); for (let k = 0; k < 2; k++) { for (let n = 1; n <= 9; n++) d.push({ c, v: String(n), id: id++ }); for (const v of ['skip', 'rev', 'd2']) d.push({ c, v, id: id++ }); } }
    for (let k = 0; k < 4; k++) { d.push({ c: 'w', v: 'wild', id: id++ }); d.push({ c: 'w', v: 'd4', id: id++ }); }
    return shuffle(d); }
  const label = (k) => SYM[k.v] || k.v, isWild = (k) => k.c === 'w';
  const cardName = (k, col) => isWild(k) ? (k.v === 'd4' ? 'a wild +4' : 'a wild') + (col ? ', calling ' + CNAME[col] : '') : 'a ' + CNAME[k.c] + ' ' + ({ skip: 'skip', rev: 'reverse', d2: '+2' }[k.v] || k.v);

  function stacks(o) {
    const P = [{ name: 'YOU', hand: [], me: true }].concat(o.players.map((q) => ({ name: q.name, hand: [], lines: q.lines || {}, calls: q.calls !== false }))), N = P.length;
    let draw = deck(), pile = [], cur = 0, dir = 1, col = null, pend = 0, pendV = null, busy = false, over = false, drew = null, called = {}, exposed = -1, stack = !!o.stack;
    const root = el('div', 'tsRoot'); document.body.appendChild(root);
    root.innerHTML = '<div class="tsTable"><div class="tsTop"><b>TOWERSTACKS</b><span class="tsScore"></span><button class="tsQuit">LEAVE THE TABLE</button></div>' +
      '<div class="tsOpps"></div><div class="tsMid"><div class="tsDraw tsCard back"><i>TOWER<br>STACKS</i></div><div class="tsPileWrap"><div class="tsPile"></div><div class="tsCol"></div></div><div class="tsDir"></div></div>' +
      '<div class="tsMsg"></div><div class="tsBtns"><button class="tsBDraw">DRAW</button><button class="tsBPass">KEEP IT, PASS</button><button class="tsBCall">TOWER!</button><button class="tsBCatch">CATCH THEM</button><label class="tsStk"><input type="checkbox"> stack +2 / +4</label></div><div class="tsHand"></div>' +
      '<div class="tsPick hidden"><p>Which colour?</p>' + COLS.map((c) => '<button data-c="' + c + '" class="tsc_' + c + '">' + CNAME[c].toUpperCase() + '</button>').join('') + '</div>' +
      '<div class="tsEnd hidden"></div><div class="tsHelp">Match the colour or the number / symbol. Nothing fits: draw one. Wilds go on anything. Second to last card: press TOWER! before the next player moves, or draw two if caught.</div></div>';
    const $ = (s) => root.querySelector(s), msgs = [];
    const say = (t) => { msgs.unshift(t); msgs.length = Math.min(msgs.length, 3); $('.tsMsg').innerHTML = msgs.map((m, i) => '<div style="opacity:' + (1 - i * 0.32) + '">' + m + '</div>').join(''); };
    const top = () => pile[pile.length - 1];
    const next = (i, k) => ((i + dir * (k || 1)) % N + N) % N;
    const refill = () => { if (draw.length) return; const t = pile.pop(); draw = shuffle(pile); pile = [t]; for (const k of draw) if (isWild(k)) k.cc = null; if (draw.length) say('<i>The discards are shuffled into a new draw pile.</i>'); };
    const take = (p, n) => { for (let i = 0; i < n; i++) { refill(); if (!draw.length) break; p.hand.push(draw.pop()); } if (p.hand.length > 1) called[P.indexOf(p)] = false; };
    const canPlay = (k) => { const t = top(); if (pend) return stack && (k.v === pendV || (pendV === 'd2' && k.v === 'd4')); return isWild(k) || k.c === col || k.v === t.v; };
    const cardEl = (k, small) => { const d = el('div', 'tsCard c_' + k.c + (small ? ' sm' : ''), '<span class="tl">' + label(k) + '</span><b>' + label(k) + '</b><span class="br">' + label(k) + '</span>'); if (isWild(k)) d.innerHTML += '<em class="q"><i></i><i></i><i></i><i></i></em>'; return d; };
    function render() {
      const opp = $('.tsOpps'); opp.innerHTML = '';
      P.forEach((p, i) => { if (p.me) return; const b = el('div', 'tsOpp' + (i === cur && !over ? ' on' : ''), '<div class="nm">' + p.name + (p.hand.length === 1 ? ' <span class="one">TOWER!</span>' : '') + '</div><div class="fan"></div><div class="ct">' + p.hand.length + ' cards</div>');
        const f = b.querySelector('.fan'); for (let k = 0; k < Math.min(p.hand.length, 14); k++) { const c = el('div', 'tsCard back sm'); c.style.marginLeft = k ? '-34px' : '0'; c.style.transform = 'rotate(' + ((k - Math.min(p.hand.length, 14) / 2) * 3) + 'deg)'; f.appendChild(c); } opp.appendChild(b); });
      const pl = $('.tsPile'); pl.innerHTML = ''; pile.slice(-3).forEach((k, i, a) => { const c = cardEl(k); c.style.transform = 'rotate(' + ((k.id * 37) % 24 - 12) + 'deg)'; c.style.position = 'absolute'; c.style.left = c.style.top = '0'; if (i < a.length - 1) c.style.opacity = 0.9; pl.appendChild(c); });
      $('.tsCol').className = 'tsCol cc_' + col; $('.tsCol').textContent = CNAME[col] + (pend ? ' · +' + pend + ' waiting' : '');
      $('.tsDir').textContent = N > 2 ? (dir > 0 ? '↻' : '↺') : ''; $('.tsDraw').dataset.n = draw.length;
      const h = $('.tsHand'); h.innerHTML = ''; const me = P[0], my = cur === 0 && !busy && !over;
      me.hand.sort((a, b) => (COLS.indexOf(a.c) + 1 || 9) - (COLS.indexOf(b.c) + 1 || 9) || String(a.v).localeCompare(String(b.v)));
      me.hand.forEach((k) => { const c = cardEl(k), ok = my && canPlay(k) && (!drew || drew === k); c.classList.toggle('ok', ok); c.classList.toggle('no', my && !ok); if (ok) c.onclick = () => humanPlay(k); h.appendChild(c); });
      $('.tsBDraw').disabled = !my || !!drew; $('.tsBDraw').textContent = pend ? 'TAKE ' + pend : 'DRAW';
      $('.tsBPass').style.display = my && drew ? '' : 'none';
      $('.tsBCall').disabled = over || called[0] || !(me.hand.length === 1 || (my && me.hand.length === 2 && me.hand.some(canPlay)));
      $('.tsBCatch').style.display = exposed > 0 && !over ? '' : 'none';
      $('.tsScore').textContent = o.score ? o.score() : '';
      $('.tsStk input').checked = stack; $('.tsStk input').disabled = pile.length > 1;
    }
    function apply(i, k, c) {   // Karte i legt k (Farbe c bei Wild)
      const p = P[i]; p.hand.splice(p.hand.indexOf(k), 1); pile.push(k); col = isWild(k) ? c : k.c; drew = null; o.sfx && o.sfx('card');
      say('<b>' + (p.me ? 'You play' : p.name + ' plays') + '</b> ' + cardName(k, isWild(k) ? c : null) + '.');
      exposed = -1; if (p.hand.length === 1 && !called[i]) { if (p.me) exposed = 0; else if (Math.random() < 0.85) { called[i] = true; say(p.name + ': <b>"TOWER!"</b>'); o.sfx && o.sfx('call'); } else exposed = i; }
      if (!p.hand.length) { finish(i); return; }
      let skip = false;
      if (k.v === 'skip') skip = true;
      if (k.v === 'rev') { if (N === 2) skip = true; else dir = -dir; }
      if (k.v === 'd2' || k.v === 'd4') { const n = k.v === 'd2' ? 2 : 4;
        if (stack) { pend += n; pendV = k.v; }
        else { const t = next(i); take(P[t], n); say((P[t].me ? 'You draw ' : P[t].name + ' draws ') + n + ' and sits out.'); skip = true; } }
      cur = next(i, skip ? 2 : 1); turn();
    }
    function caught(i) { if (exposed !== i) return; take(P[i], 2); say((P[i].me ? 'Caught! You forgot to call TOWER! and draw two.' : 'You catch ' + P[i].name + '. Two cards for them.') + (P[i].me ? '' : ' ' + (P[i].lines.caught ? pick(P[i].lines.caught) : ''))); exposed = -1; o.sfx && o.sfx('call'); }
    function turn() {
      if (over) return;
      // wer nicht gerufen hat und noch nicht erwischt wurde: die anderen passen auf
      render();
      if (P[cur].me) { if (pend && !P[0].hand.some(canPlay)) say('Nothing to stack. Take ' + pend + '.'); return; }
      busy = true; render(); setTimeout(() => { busy = false; if (over) return;
        if (exposed === 0) { if (Math.random() < 0.75) { const w = P[cur]; caught(0); say(w.name + (w.lines.catch ? ': ' + pick(w.lines.catch) : ' noticed.')); } exposed = -1; }
        ai(cur); }, 1100 + Math.random() * 700);
    }
    function ai(i) {
      const p = P[i], nx = P[next(i)], cnt = {}; for (const k of p.hand) if (!isWild(k)) cnt[k.c] = (cnt[k.c] || 0) + 1;
      const best = () => COLS.slice().sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0))[0] || pick(COLS);
      if (exposed > 0 && exposed !== i && Math.random() < 0.7) { const e = exposed; caught(e); }
      if (pend) { const s = p.hand.filter(canPlay); if (s.length) { const k = s[0]; apply(i, k, isWild(k) ? best() : null); return; }
        take(p, pend); say(p.name + ' takes ' + pend + '.' + (p.lines.take ? ' ' + pick(p.lines.take) : '')); pend = 0; pendV = null; cur = next(i); turn(); return; }
      let ok = p.hand.filter(canPlay);
      const choose = (list) => { const plain = list.filter((k) => !isWild(k)), act = plain.filter((k) => ['skip', 'rev', 'd2'].includes(k.v));
        if (nx.hand.length <= 2 && act.length) return act[0];
        if (plain.length) { plain.sort((a, b) => (cnt[b.c] || 0) - (cnt[a.c] || 0) || (['skip', 'rev', 'd2'].includes(b.v) ? 1 : 0) - (['skip', 'rev', 'd2'].includes(a.v) ? 1 : 0)); return plain[0]; }
        const w = list.filter((k) => k.v === 'wild'); return w[0] || list[0]; };
      if (ok.length) { const k = choose(ok); if (k.v === 'd4' && p.hand.some((q) => q.c === col)) { const alt = ok.filter((q) => q !== k); if (alt.length) { const k2 = choose(alt); apply(i, k2, isWild(k2) ? best() : null); return; } }
        apply(i, k, isWild(k) ? best() : null); if (p.lines.play && Math.random() < 0.18) say('<i>' + p.name + ': ' + pick(p.lines.play) + '</i>'); return; }
      take(p, 1); const k = p.hand[p.hand.length - 1]; say(p.name + ' draws a card.');
      if (canPlay(k)) { busy = true; render(); setTimeout(() => { busy = false; if (!over) { apply(i, k, isWild(k) ? best() : null); } }, 650); return; }
      cur = next(i); turn();
    }
    function humanPlay(k) { if (cur !== 0 || busy || over) return; if (exposed > 0) exposed = -1;
      if (isWild(k)) { const pk = $('.tsPick'); pk.classList.remove('hidden'); pk.querySelectorAll('button').forEach((b) => { b.onclick = () => { pk.classList.add('hidden'); apply(0, k, b.dataset.c); }; }); return; }
      apply(0, k, null); }
    function finish(i) { over = true; render(); o.sfx && o.sfx(i === 0 ? 'win' : 'lose');
      let pts = 0; for (const p of P) for (const k of p.hand) pts += isWild(k) ? 50 : /\d/.test(k.v) ? +k.v : 20;
      const w = P[i], line = i === 0 ? (P[1].lines.lose ? pick(P[1].lines.lose) : '') : (w.lines.win ? pick(w.lines.win) : '');
      const e = $('.tsEnd'); e.classList.remove('hidden');
      e.innerHTML = '<h3>' + (i === 0 ? 'YOU WIN THE HAND' : w.name + ' WINS THE HAND') + '</h3><p>' + pts + ' points in the other hands.</p>' + (line ? '<p class="ln">"' + line + '"</p>' : '') + '<button class="tsAgain">ANOTHER HAND</button> <button class="tsLeave">LEAVE THE TABLE</button>';
      o.onEnd && o.onEnd(i, pts); $('.tsScore').textContent = o.score ? o.score() : '';
      e.querySelector('.tsAgain').onclick = () => { close(); stacks(Object.assign({}, o, { stack })); }; e.querySelector('.tsLeave').onclick = quit; }
    function close() { window.removeEventListener('keydown', key, true); root.remove(); }
    function quit() { close(); o.onQuit && o.onQuit(over); }
    const key = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); quit(); return; } e.stopImmediatePropagation(); if (e.code === "Space") e.preventDefault(); };
    window.addEventListener('keydown', key, true);
    $('.tsQuit').onclick = quit;
    $('.tsBDraw').onclick = () => { if (cur !== 0 || busy || over || drew) return; const me = P[0];
      if (pend) { take(me, pend); say('You take ' + pend + '.'); pend = 0; pendV = null; cur = next(0); turn(); return; }
      take(me, 1); const k = me.hand[me.hand.length - 1]; o.sfx && o.sfx('draw');
      if (canPlay(k)) { drew = k; say('You draw ' + cardName(k) + '. It fits: play it, or keep it and pass.'); render(); } else { say('You draw ' + cardName(k) + '. No luck.'); cur = next(0); turn(); } };
    $('.tsBPass').onclick = () => { if (!drew) return; drew = null; cur = next(0); turn(); };
    $('.tsBCall').onclick = () => { called[0] = true; if (exposed === 0) exposed = -1; say('You: <b>"TOWER!"</b>'); o.sfx && o.sfx('call'); render(); };
    $('.tsBCatch').onclick = () => caught(exposed);
    $('.tsStk input').onchange = (e) => { stack = e.target.checked; say(stack ? 'House rule: +2 and +4 can be stacked.' : 'No stacking: +2 and +4 hit the next player at once.'); };
    // austeilen: 7 Karten, erste offene Karte ist eine Zahl
    for (const p of P) take(p, 7); called = {};
    let f; do { f = draw.pop(); if (isWild(f) || !/\d/.test(f.v)) { draw.unshift(f); f = null; } } while (!f);
    pile.push(f); col = f.c; cur = Math.floor(Math.random() * N);
    say(cur === 0 ? 'Seven cards each. You start.' : 'Seven cards each. ' + P[cur].name + ' starts.');
    turn();
    return { quit };
  }

  /* ===================== SCHACH ===================== */
  // Brett: 0..63, a8 = 0. Figuren: 'P','N','B','R','Q','K' weiß, klein = schwarz. Alle Regeln: Rochade, en passant, Umwandlung, Matt, Patt, 50 Züge, dreimal gleiche Stellung.
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20] };
  const isW = (p) => p && p === p.toUpperCase(), side = (p) => p ? (isW(p) ? 'w' : 'b') : null;
  function chessNew() { const b = 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR'; return { b: b.split('').map((c) => c === '.' ? null : c), t: 'w', ca: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1, half: 0, hist: [] }; }
  const key = (s) => s.b.map((p) => p || '.').join('') + s.t + (s.ca.K ? 'K' : '') + (s.ca.Q ? 'Q' : '') + (s.ca.k ? 'k' : '') + (s.ca.q ? 'q' : '') + s.ep;
  function attacked(b, sq, by) {   // wird Feld sq von Seite by angegriffen?
    const r = sq >> 3, c = sq & 7, own = (p) => p && side(p) === by, at = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : undefined;
    const pr = by === 'w' ? r + 1 : r - 1; for (const dc of [-1, 1]) { const p = at(pr, c + dc); if (own(p) && p.toLowerCase() === 'p') return true; }
    for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const p = at(r + dr, c + dc); if (own(p) && p.toLowerCase() === 'n') return true; }
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const p = at(r + dr, c + dc); if (own(p) && p.toLowerCase() === 'k') return true; }
    for (const [dr, dc, t] of [[1, 0, 'rq'], [-1, 0, 'rq'], [0, 1, 'rq'], [0, -1, 'rq'], [1, 1, 'bq'], [1, -1, 'bq'], [-1, 1, 'bq'], [-1, -1, 'bq']]) {
      let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const p = b[rr * 8 + cc]; if (p) { if (own(p) && t.includes(p.toLowerCase())) return true; break; } rr += dr; cc += dc; } }
    return false; }
  function pseudo(s) {
    const b = s.b, me = s.t, out = [], add = (f, t, x) => out.push(Object.assign({ f, t }, x || {}));
    for (let sq = 0; sq < 64; sq++) { const p = b[sq]; if (!p || side(p) !== me) continue; const r = sq >> 3, c = sq & 7, l = p.toLowerCase();
      const slide = (dirs, one) => { for (const [dr, dc] of dirs) { let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const q = b[rr * 8 + cc]; if (q && side(q) === me) break; add(sq, rr * 8 + cc); if (q || one) break; rr += dr; cc += dc; } } };
      if (l === 'p') { const d = me === 'w' ? -1 : 1, st = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7, f1 = sq + d * 8;
        const push = (t, x) => { if ((t >> 3) === last) for (const pr of ['q', 'r', 'b', 'n']) add(sq, t, Object.assign({ pr }, x || {})); else add(sq, t, x); };
        if (f1 >= 0 && f1 < 64 && !b[f1]) { push(f1); if (r === st && !b[f1 + d * 8]) add(sq, f1 + d * 8, { dbl: 1 }); }
        for (const dc of [-1, 1]) { const cc = c + dc; if (cc < 0 || cc > 7) continue; const t = (r + d) * 8 + cc; if (t < 0 || t > 63) continue; if (b[t] && side(b[t]) !== me) push(t); else if (t === s.ep) add(sq, t, { ep: 1 }); } }
      else if (l === 'n') slide([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], true);
      else if (l === 'b') slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
      else if (l === 'r') slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      else if (l === 'q') slide([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
      else if (l === 'k') { slide([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]], true);
        const op = me === 'w' ? 'b' : 'w', home = me === 'w' ? 60 : 4, K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q';
        if (sq === home && !attacked(b, home, op)) {
          if (s.ca[K] && !b[home + 1] && !b[home + 2] && b[home + 3] && b[home + 3].toLowerCase() === 'r' && !attacked(b, home + 1, op) && !attacked(b, home + 2, op)) add(sq, home + 2, { cs: 1 });
          if (s.ca[Q] && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] && b[home - 4].toLowerCase() === 'r' && !attacked(b, home - 1, op) && !attacked(b, home - 2, op)) add(sq, home - 2, { cs: 1 }); } } }
    return out; }
  function doMove(s, m) {
    const b = s.b.slice(), p = b[m.f], l = p.toLowerCase(), me = s.t, cap = b[m.t] || (m.ep ? b[m.t + (me === 'w' ? 8 : -8)] : null);
    b[m.t] = m.pr ? (me === 'w' ? m.pr.toUpperCase() : m.pr) : p; b[m.f] = null;
    if (m.ep) b[m.t + (me === 'w' ? 8 : -8)] = null;
    if (m.cs) { if (m.t > m.f) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = null; } else { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = null; } }
    const ca = Object.assign({}, s.ca); if (l === 'k') { if (me === 'w') ca.K = ca.Q = 0; else ca.k = ca.q = 0; }
    for (const [sq, k] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.f === sq || m.t === sq) ca[k] = 0;
    return { b, t: me === 'w' ? 'b' : 'w', ca, ep: m.dbl ? (m.f + m.t) >> 1 : -1, half: l === 'p' || cap ? 0 : s.half + 1, hist: s.hist, cap }; }
  const kingSq = (b, sd) => b.indexOf(sd === 'w' ? 'K' : 'k');
  function legal(s) { return pseudo(s).filter((m) => { const n = doMove(s, m); return !attacked(n.b, kingSq(n.b, s.t), n.t); }); }
  const inCheck = (s) => attacked(s.b, kingSq(s.b, s.t), s.t === 'w' ? 'b' : 'w');
  function evalB(b) { let v = 0; for (let i = 0; i < 64; i++) { const p = b[i]; if (!p) continue; const l = p.toLowerCase(), w = isW(p); v += (w ? 1 : -1) * (VAL[l] + PST[l][w ? i : (7 - (i >> 3)) * 8 + (i & 7)]); } return v; }
  // Suche mit festem Zeitbudget: nach ~0,5 s ist Schluss, egal wie wild die Stellung ist (kein Einfrieren, kein Speicherlauf)
  const PV = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  function order(s, ms) { for (const m of ms) { const c = s.b[m.t]; m.o = c ? PV[c.toLowerCase()] * 10 - PV[s.b[m.f].toLowerCase()] : 0; } ms.sort((x, y) => y.o - x.o); return ms; }
  function tick(T) { if ((++T.n & 127) === 0 && performance.now() > T.end) T.stop = true; return T.stop; }
  function search(s, d, a, bt, T) {
    if (tick(T)) return 0; if (d === 0) return quiet(s, a, bt, 4, T);
    const ms = legal(s); if (!ms.length) return inCheck(s) ? -100000 - d : 0; order(s, ms);
    for (const m of ms) { const v = -search(doMove(s, m), d - 1, -bt, -a, T); if (T.stop) return 0; if (v >= bt) return bt; if (v > a) a = v; } return a; }
  function quiet(s, a, bt, d, T) { if (tick(T)) return 0; const st = (s.t === 'w' ? 1 : -1) * evalB(s.b); if (st >= bt) return bt; if (st > a) a = st; if (!d) return a;
    const caps = pseudo(s).filter((m) => s.b[m.t]); order(s, caps);
    for (const m of caps) { const n = doMove(s, m); if (attacked(n.b, kingSq(n.b, s.t), n.t)) continue; const v = -quiet(n, -bt, -a, d - 1, T); if (T.stop) return 0; if (v >= bt) return bt; if (v > a) a = v; } return a; }
  function bestMove(s, depth, noise, ms0) { const ms = legal(s); if (!ms.length) return null; shuffle(ms); order(s, ms);
    const T = { n: 0, stop: false, end: performance.now() + (ms0 || 500) }; let best = ms[0];
    for (let d = 1; d <= depth; d++) { let bv = -Infinity, cur = null;
      for (const m of ms) { const v = -search(doMove(s, m), d - 1, -Infinity, -(bv - (noise || 0)), T) + (Math.random() - 0.5) * (noise || 0); if (T.stop) break; if (v > bv) { bv = v; cur = m; } }
      if (T.stop) { if (d === 1 && cur) best = cur; break; } best = cur || best; const i = ms.indexOf(best); if (i > 0) { ms.splice(i, 1); ms.unshift(best); } }
    return best; }
  const GL = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const sqName = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  function chess(o) {
    let s = chessNew(), sel = -1, last = null, over = false, busy = false, rep = {}; rep[key(s)] = 1;
    const root = el('div', 'tsRoot chRoot'); document.body.appendChild(root);
    root.innerHTML = '<div class="chWrap"><div class="tsTop"><b>CHESS · ' + o.name + '</b><span class="tsScore"></span><button class="tsQuit">LEAVE THE TABLE</button></div><div class="chMain"><div class="chBoard"></div><div class="chSide"><div class="chCap"></div><div class="tsMsg"></div><button class="chResign">RESIGN</button></div></div><div class="tsEnd hidden"></div></div>';
    const $ = (q) => root.querySelector(q), msgs = [];
    const say = (t) => { msgs.unshift(t); msgs.length = Math.min(msgs.length, 5); $('.tsMsg').innerHTML = msgs.map((m, i) => '<div style="opacity:' + (1 - i * 0.18) + '">' + m + '</div>').join(''); };
    const capW = [], capB = [];
    function render() { const bd = $('.chBoard'); bd.innerHTML = ''; const lg = !over && s.t === 'w' && !busy ? legal(s) : [], tg = sel >= 0 ? lg.filter((m) => m.f === sel).map((m) => m.t) : [], chk = inCheck(s) ? kingSq(s.b, s.t) : -1;
      for (let i = 0; i < 64; i++) { const d = el('div', 'chSq ' + (((i >> 3) + (i & 7)) % 2 ? 'dk' : 'lt') + (i === sel ? ' sel' : '') + (last && (i === last.f || i === last.t) ? ' last' : '') + (tg.includes(i) ? (s.b[i] || (s.ep === i) ? ' cap' : ' tg') : '') + (i === chk ? ' chk' : ''));
        const p = s.b[i]; if (p) d.innerHTML = '<span class="' + (isW(p) ? 'pw' : 'pb') + '">' + GL[p.toLowerCase()] + '</span>';
        if ((i & 7) === 0) d.innerHTML += '<i class="rk">' + (8 - (i >> 3)) + '</i>'; if ((i >> 3) === 7) d.innerHTML += '<i class="fl">' + 'abcdefgh'[i & 7] + '</i>';
        d.onclick = () => click(i, lg); bd.appendChild(d); }
      $('.chCap').innerHTML = '<div>' + capB.map((p) => GL[p.toUpperCase()]).join(' ') + '</div><div class="b">' + capW.map((p) => GL[p.toUpperCase()]).join(' ') + '</div>';
      $('.tsScore').textContent = o.score ? o.score() : ''; }
    function click(i, lg) { if (over || busy || s.t !== 'w') return;
      if (sel >= 0) { const ms = lg.filter((m) => m.f === sel && m.t === i); if (ms.length) { const m = ms.find((q) => !q.pr || q.pr === 'q') || ms[0]; play(m); return; } }
      sel = s.b[i] && isW(s.b[i]) ? i : -1; render(); }
    function moveText(m, pc, cap) { const l = pc.toLowerCase(); return m.cs ? (m.t > m.f ? 'castles short' : 'castles long') : (l === 'p' ? '' : ({ n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[l]) + ' ') + (cap ? 'takes on ' : 'to ') + sqName(m.t) + (m.pr ? ', promotes' : ''); }
    function play(m) { const pc = s.b[m.f], n = doMove(s, m); if (n.cap) (isW(n.cap) ? capW : capB).push(n.cap); s = n; sel = -1; last = m; o.sfx && o.sfx('card');
      const k = key(s); rep[k] = (rep[k] || 0) + 1;
      say((isW(pc) ? 'You: ' : o.name.split(' ')[0] + ': ') + moveText(m, pc, n.cap) + (inCheck(s) ? ', check' : '') + '.');
      if (end()) return; render();
      if (s.t === 'b') { busy = true; render(); setTimeout(() => { const mv = bestMove(s, o.depth || 3, o.noise || 30); busy = false; if (mv) { if (Math.random() < 0.12 && o.lines && o.lines.think) say('<i>' + pick(o.lines.think) + '</i>'); play(mv); } }, 500); } }
    function end() { const ms = legal(s); let r = null, why = '';
      if (!ms.length) { if (inCheck(s)) { r = s.t === 'w' ? 'loss' : 'win'; why = 'Checkmate.'; } else { r = 'draw'; why = 'Stalemate.'; } }
      else if (s.half >= 100) { r = 'draw'; why = 'Fifty moves without a capture or a pawn move.'; }
      else if (rep[key(s)] >= 3) { r = 'draw'; why = 'The same position three times.'; }
      else if (s.b.filter(Boolean).every((p) => p.toLowerCase() === 'k' || p.toLowerCase() === 'n' || p.toLowerCase() === 'b') && s.b.filter(Boolean).length <= 3) { r = 'draw'; why = 'Nobody has enough left to mate.'; }
      if (!r) return false; finish(r, why); return true; }
    function finish(r, why) { over = true; render(); o.sfx && o.sfx(r === 'win' ? 'win' : 'lose'); o.onEnd && o.onEnd(r);
      const line = o.lines && o.lines[r] ? pick(o.lines[r]) : '', e = $('.tsEnd'); e.classList.remove('hidden');
      e.innerHTML = '<h3>' + (r === 'win' ? 'YOU WIN' : r === 'loss' ? o.name.split(' ')[0] + ' WINS' : 'A DRAW') + '</h3><p>' + why + '</p>' + (line ? '<p class="ln">"' + line + '"</p>' : '') + '<button class="tsAgain">ANOTHER GAME</button> <button class="tsLeave">LEAVE THE TABLE</button>';
      e.querySelector('.tsAgain').onclick = () => { close(); chess(o); }; e.querySelector('.tsLeave').onclick = quit; $('.tsScore').textContent = o.score ? o.score() : ''; }
    function close() { window.removeEventListener('keydown', kk, true); root.remove(); }
    function quit() { close(); o.onQuit && o.onQuit(over); }
    const kk = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); quit(); return; } e.stopImmediatePropagation(); if (e.code === "Space") e.preventDefault(); };
    window.addEventListener('keydown', kk, true);
    $('.tsQuit').onclick = quit; $('.chResign').onclick = () => { if (!over) finish('loss', 'You tip your king over.'); };
    say('You play white. Click a piece, then where it goes.'); render();
    return { quit };
  }
  return { stacks, chess, _chess: { chessNew, legal, doMove, bestMove, inCheck } };
})();
