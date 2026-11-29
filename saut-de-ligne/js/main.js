/* =====================================================================
   Saut de ligne — jeu (rendu, boucle, menus, sauvegarde)
   ===================================================================== */
(function () {
  'use strict';
  const E = window.Engine, S = window.Sound, P = E.P, ROWS = E.ROWS;
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');

  const LEVELS = window.LEVELS.map(def => E.parseLevel(def));
  const COLORS = [
    { id: 'fluo', c: '#ffe95c', name: 'Surligneur' },
    { id: 'rose', c: '#ff9ec7', name: 'Rose' },
    { id: 'menthe', c: '#8fe3b0', name: 'Menthe' },
    { id: 'ciel', c: '#8ccfff', name: 'Ciel' },
    { id: 'orange', c: '#ffb36b', name: 'Orange' },
    { id: 'blanc', c: '#ffffff', name: 'Papier' },
  ];
  const INK = '#1d3487', FLUO = '#ffe95c', MARGE = '#e2545e';

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('desktop');

  // ------------------------------------------------------------ sauvegarde
  const KEY = 'saut-de-ligne-v1';
  let save = { levels: {}, color: 'fluo', muted: false, last: 0 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* stockage indisponible */ }
  const lv = id => (save.levels[id] = save.levels[id] || { best: 0, practice: 0, attempts: 0, done: false, coins: [] });
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignoré */ } }
  S.muted = !!save.muted;

  // ------------------------------------------------------------ écran
  let W = 0, H = 0, dpr = 1, bs = 40, viewW = 20, viewH = 10;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    // tout le niveau (10 rangées + un peu de sol et de plafond) tient en hauteur
    bs = Math.min(H / (ROWS + 1.6), W / 15);
    viewW = W / bs; viewH = H / bs;
  }
  window.addEventListener('resize', resize);
  resize();

  // ------------------------------------------------------------ état du jeu
  let screen = 'menu';
  let G = null; // partie en cours
  let held = false;
  const keysDown = new Set();
  let beat = 0;
  S.beatCb = strong => { beat = strong ? 1 : 0.6; };

  function startLevel(idx, practice) {
    const L = LEVELS[idx];
    save.last = idx; persist();
    G = {
      idx, L, def: L.def, practice, s: E.newState(L), flags: [], attempts: 0, sessionAttempts: 0,
      dead: 0, won: 0, parts: [], trail: [], shake: 0, camX: 0, camY: -1.2, flash: 0,
      lastFlagT: 0, newBest: 0, coinsRun: [], doodles: makeDoodles(L), acc: 0,
      bestRun: lv(L.id)[practice ? 'practice' : 'best'],
    };
    respawn(true);
    show('play');
  }

  function respawn(fresh) {
    const L = G.L, rec = lv(L.id);
    if (!fresh || !G.attempts) { rec.attempts++; G.attempts = rec.attempts; G.sessionAttempts++; persist(); }
    const f = G.practice && G.flags.length ? G.flags[G.flags.length - 1] : null;
    G.s = f ? E.cloneState(f.s) : E.newState(L);
    G.s.prevHeld = held; // un appui maintenu ne déclenche pas d'anneau tout de suite
    G.dead = 0; G.won = 0; G.trail = []; G.newBest = 0; G.lastFlagT = G.s.t;
    G.camX = G.s.x - viewW * 0.3; G.camY = camTarget();
    S.startMusic(G.def.song, G.def.bpm, G.s.t);
  }

  // drapeaux d'entraînement
  function flagSafe(s) {
    for (const h of [false, true]) {
      const c = E.cloneState(s);
      let ok = true;
      for (let i = 0; i < 70; i++) { E.step(c, G.L, h); if (c.dead) { ok = false; break; } }
      if (ok) return true;
    }
    return false;
  }
  function addFlag(manual) {
    if (!G || !G.practice || G.dead || G.won) return;
    const s = G.s;
    if (!manual && !flagSafe(s)) return;
    G.flags.push({ s: E.cloneState(s) });
    G.lastFlagT = s.t;
    if (manual) S.play('check');
  }
  function removeFlag() {
    if (!G || !G.practice || !G.flags.length) return;
    G.flags.pop(); S.play('click');
  }

  // ------------------------------------------------------------ boucle
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (screen === 'play' && G) update(dt);
    draw(dt);
    requestAnimationFrame(frame);
  }

  function update(dt) {
    const s = G.s;
    beat = Math.max(0, beat - dt * 3);
    if (G.dead) {
      G.dead -= dt;
      if (G.dead <= 0) respawn(false);
    } else if (G.won) {
      G.won -= dt;
      s.x += G.L.speed * dt; // continue sur sa lancée
      if (G.won <= 0) showWin();
    } else {
      G.acc += dt;
      while (G.acc >= P.dt && !s.dead && !s.won) {
        G.acc -= P.dt;
        // pilote automatique des tests : une décision par 1/60 s
        const auto = window.__sdl.auto;
        E.step(s, G.L, auto ? auto[Math.floor(Math.round(s.t / P.dt) / 4)] === '1' : held);
        for (const ev of s.events) onEvent(ev);
        s.events.length = 0;
      }
      if (G.practice && s.t - G.lastFlagT > 1.8 && (s.grounded || s.mode === 'plane')) addFlag(false);
      // traînée
      if (s.mode === 'plane') G.trail.push({ x: s.x + 0.1, y: s.y + E.hgt(s) / 2 });
      else if (s.grounded && Math.random() < dt * 25) dust(s.x + 0.1, s.gdir > 0 ? s.y : s.y + 1, 1, 0.3);
      if (G.trail.length > 26) G.trail.shift();
      if (s.mode !== 'plane' && G.trail.length) G.trail.shift();
    }
    // caméra
    const tx = s.x - viewW * 0.3;
    G.camX = G.won ? G.camX + (G.L.speed * dt) * 0.4 : tx;
    G.camY += (camTarget() - G.camY) * Math.min(1, dt * 5);
    G.shake = Math.max(0, G.shake - dt * 2.5);
    G.flash = Math.max(0, G.flash - dt * 2);
    // particules
    for (const p of G.parts) {
      p.life -= dt; p.vy -= (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    G.parts = G.parts.filter(p => p.life > 0);
  }

  function camTarget() {
    const s = G.s, lo = -0.8, hi = ROWS + 0.8 - viewH;
    if (hi < lo) return (lo + hi) / 2;
    const t = s.y + 0.5 - viewH * 0.45;
    return Math.max(lo, Math.min(hi, t));
  }

  function onEvent(ev) {
    const s = G.s;
    switch (ev.e) {
      case 'land': dust(s.x + 0.5, s.gdir > 0 ? s.y : s.y + 1, 6, 1.2); break;
      case 'pad': burst(ev.o.x + 0.5, ev.o.y + 0.2, FLUO, 10); S.play('pad'); break;
      case 'ring': burst(ev.o.x + 0.5, ev.o.y + 0.5, ev.o.t === 'gring' ? '#8ccfff' : FLUO, 12); S.play('ring'); break;
      case 'portal': G.flash = 0.5; S.play('portal'); break;
      case 'coin': burst(ev.o.x + 0.5, ev.o.y + 0.5, '#f5b301', 16, 'star'); S.play('coin'); break;
      case 'death': die(); break;
      case 'win': win(); break;
    }
  }

  function die() {
    const s = G.s, L = G.L, rec = lv(L.id);
    const pct = Math.min(100, Math.floor((s.x / L.endX) * 100));
    const k = G.practice ? 'practice' : 'best';
    if (pct > rec[k]) { G.newBest = pct; rec[k] = pct; G.bestRun = pct; persist(); }
    G.dead = G.practice ? 0.55 : 0.85;
    G.shake = 1;
    S.stopMusic(true);
    S.play('death');
    const col = colorOf();
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9;
      G.parts.push({ x: s.x + 0.5, y: s.y + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, g: 22, life: 0.7 + Math.random() * 0.6, max: 1.2,
        size: 0.12 + Math.random() * 0.22, color: i % 3 ? col : '#ffffff', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, kind: 'sq' });
    }
  }

  function win() {
    const s = G.s, L = G.L, rec = lv(L.id);
    if (G.practice) rec.practice = 100;
    else {
      rec.best = 100; rec.done = true;
      for (const n of s.coins) if (!rec.coins.includes(n)) rec.coins.push(n);
    }
    persist();
    G.won = 1.6;
    S.play('win');
    for (let i = 0; i < 60; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 6 + Math.random() * 10;
      G.parts.push({ x: s.x + 0.5, y: s.y + 0.5, vx: Math.cos(a) * v + 4, vy: -Math.sin(a) * v, g: 14, life: 1 + Math.random(), max: 2,
        size: 0.15 + Math.random() * 0.15, color: ['#ffe95c', '#ff9ec7', '#8fe3b0', '#8ccfff', '#e2545e'][i % 5], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, kind: 'sq' });
    }
    setTimeout(() => S.stopMusic(false), 900);
  }

  function dust(x, y, n, spd) {
    for (let i = 0; i < n; i++) {
      G.parts.push({ x, y, vx: -1 - Math.random() * 2 * spd, vy: (Math.random() * 2) * spd * G.s.gdir, g: 0, life: 0.3 + Math.random() * 0.2, max: 0.5,
        size: 0.06 + Math.random() * 0.08, color: G.def.ink, rot: 0, vr: 0, kind: 'dot' });
    }
  }
  function burst(x, y, color, n, kind = 'dot') {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = 3 + Math.random() * 3;
      G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, life: 0.4 + Math.random() * 0.2, max: 0.6,
        size: kind === 'star' ? 0.2 : 0.1, color, rot: 0, vr: 6, kind });
    }
  }

  const colorOf = () => (COLORS.find(c => c.id === save.color) || COLORS[0]).c;

  // ------------------------------------------------------------ décor
  function hash(a, b) { let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function makeDoodles(L) {
    const out = [], notes = L.def.notes;
    for (let i = 0, x = 6; x < L.endX * 0.5 + 30; i++) {
      const r = hash(i, L.def.bpm);
      const kind = r < 0.38 ? 'text' : ['star', 'spiral', 'heart', 'cloud', 'arrow', 'flower'][Math.floor(hash(i, 7) * 6)];
      out.push({ x, y: 4 + hash(i, 3) * 6, kind, text: notes[i % notes.length], rot: (hash(i, 5) - 0.5) * 0.3, s: 0.7 + hash(i, 9) * 0.6 });
      x += 7 + hash(i, 11) * 8;
    }
    return out;
  }

  // ------------------------------------------------------------ rendu
  let wx, wy; // conversion monde → écran
  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (screen === 'menu' || !G) { drawMenuBg(dt); return; }
    const s = G.s, def = G.def;
    let sx = 0, sy = 0;
    if (G.shake > 0) { sx = (Math.random() - 0.5) * G.shake * 12; sy = (Math.random() - 0.5) * G.shake * 12; }
    const camX = G.camX, camY = G.camY;
    wx = x => (x - camX) * bs + sx;
    wy = y => H - (y - camY) * bs + sy;

    // papier
    ctx.fillStyle = def.paper; ctx.fillRect(0, 0, W, H);
    drawSeyes(camX * 0.5, camY * 0.5, def);
    drawDoodles(camX, camY, def);
    // marge rouge (fixe)
    ctx.fillStyle = MARGE; ctx.globalAlpha = 0.55;
    ctx.fillRect(Math.round(W * 0.045), 0, 2, H); ctx.globalAlpha = 1;

    // texte de l'essai, posé dans le niveau
    ctx.save();
    ctx.fillStyle = def.ink; ctx.globalAlpha = 0.75; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `300 ${Math.round(bs * 0.7)}px Ecriture, cursive`;
    const ax = G.practice && G.flags.length ? null : 3;
    if (ax !== null) ctx.fillText(`Essai ${G.attempts}`, wx(ax), wy(4.2));
    if (G.practice && !G.flags.length) {
      ctx.font = `400 ${Math.round(bs * 0.36)}px Atkinson, sans-serif`;
      ctx.fillText('Entraînement : les drapeaux se posent tout seuls', wx(3), wy(3.4));
    }
    ctx.restore();

    drawGround(camX, camY, def);
    drawLevel(camX, camY, def);
    drawFlags(def);
    drawTrail(def);
    if (!G.dead) drawPlayer(s, def);
    drawParticles();
    if (G.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${G.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
    drawHud(def);
  }

  function drawSeyes(ox, oy, def) {
    const step = bs * 0.75;
    const x0 = -((ox * bs) % step), y0 = ((oy * bs) % step);
    const pulse = 0.25 * beat;
    // lignes fines
    ctx.strokeStyle = '#e1e8f8'; ctx.lineWidth = 1; ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let y = H + y0; y > -step; y -= step / 4) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); }
    ctx.stroke();
    // grands carreaux
    ctx.strokeStyle = '#b4c4ec'; ctx.globalAlpha = 0.75 + pulse;
    ctx.beginPath();
    for (let y = H + y0; y > -step; y -= step) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); }
    for (let x = x0; x < W + step; x += step) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H); }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawDoodles(camX, camY, def) {
    const px = camX * 0.5, py = camY * 0.5;
    ctx.save();
    ctx.strokeStyle = def.ink; ctx.fillStyle = def.ink; ctx.globalAlpha = 0.17; ctx.lineWidth = Math.max(1.5, bs * 0.05);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const d of G.doodles) {
      const x = (d.x - px) * bs, y = H - (d.y - py) * bs;
      if (x < -bs * 6 || x > W + bs) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.rot); ctx.scale(d.s, d.s);
      doodle(d.kind, d.text);
      ctx.restore();
    }
    ctx.restore();
  }

  function doodle(kind, text) {
    const u = bs;
    ctx.beginPath();
    switch (kind) {
      case 'text':
        ctx.font = `300 ${Math.round(u * 0.55)}px Ecriture, cursive`; ctx.textAlign = 'left';
        ctx.fillText(text, 0, 0);
        return;
      case 'star':
        for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? u * 0.25 : u * 0.6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        break;
      case 'spiral':
        for (let a = 0; a < 14; a += 0.3) ctx.lineTo(Math.cos(a) * a * u * 0.05, Math.sin(a) * a * u * 0.05);
        break;
      case 'heart':
        ctx.moveTo(0, u * 0.4); ctx.bezierCurveTo(-u * 0.9, -u * 0.2, -u * 0.3, -u * 0.8, 0, -u * 0.3);
        ctx.bezierCurveTo(u * 0.3, -u * 0.8, u * 0.9, -u * 0.2, 0, u * 0.4);
        break;
      case 'cloud':
        ctx.arc(0, 0, u * 0.35, Math.PI, 0); ctx.arc(u * 0.5, -u * 0.1, u * 0.3, Math.PI, 0.2);
        ctx.arc(u * 0.9, u * 0.05, u * 0.22, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-u * 0.35, u * 0.27); ctx.closePath();
        break;
      case 'arrow':
        ctx.moveTo(-u * 0.8, u * 0.2); ctx.quadraticCurveTo(0, -u * 0.5, u * 0.8, 0); ctx.moveTo(u * 0.5, -u * 0.25); ctx.lineTo(u * 0.8, 0); ctx.lineTo(u * 0.45, u * 0.15);
        break;
      case 'flower':
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; ctx.moveTo(Math.cos(a) * u * 0.55 + u * 0.2, Math.sin(a) * u * 0.55); ctx.arc(Math.cos(a) * u * 0.35, Math.sin(a) * u * 0.35, u * 0.2, 0, Math.PI * 2); }
        ctx.moveTo(0, u * 0.45); ctx.lineTo(0, u * 1.2);
        break;
    }
    ctx.stroke();
  }

  function drawGround(camX, camY, def) {
    const gy = wy(0);
    if (gy < H) {
      ctx.fillStyle = def.tint; ctx.fillRect(0, gy, W, H - gy);
      hatch(0, gy, W, H - gy, def.ink, camX);
      ctx.fillStyle = def.ink; ctx.fillRect(0, gy - 2, W, Math.max(3, bs * 0.07));
    }
    const cy = wy(ROWS);
    if (cy > 0) {
      ctx.fillStyle = def.tint; ctx.fillRect(0, 0, W, cy);
      hatch(0, 0, W, cy, def.ink, camX);
      ctx.fillStyle = def.ink; ctx.fillRect(0, cy - 1, W, Math.max(3, bs * 0.07));
    }
  }

  // hachures diagonales calées sur le monde
  function hatch(x, y, w, h, ink, camX) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.18; ctx.lineWidth = Math.max(1, bs * 0.03);
    const gap = bs * 0.33, off = -((camX * bs) % gap);
    ctx.beginPath();
    for (let i = x - h + off; i < x + w + gap; i += gap) { ctx.moveTo(i, y + h); ctx.lineTo(i + h, y); }
    ctx.stroke();
    ctx.restore();
  }

  function drawLevel(camX, camY, def) {
    const L = G.L;
    const c0 = Math.max(0, Math.floor(camX) - 1), c1 = Math.min(L.totalW - 1, Math.ceil(camX + viewW) + 1);
    const isS = (x, y) => (x < 0 || x >= L.totalW || y < 0 || y >= ROWS) ? 0 : L.solid[x * ROWS + y];
    const lw = Math.max(2, bs * 0.075);

    // blocs : remplissage + hachures continues
    ctx.fillStyle = def.tint;
    ctx.beginPath();
    for (let x = c0; x <= c1; x++) for (let y = 0; y < ROWS; y++) {
      const k = isS(x, y); if (!k) continue;
      const top = wy(y + 1), bot = wy(k === 2 ? y + 0.5 : y);
      ctx.rect(Math.floor(wx(x)), Math.floor(top), Math.ceil(bs) + 1, Math.ceil(bot - top) + 1);
    }
    ctx.fill();
    ctx.strokeStyle = def.ink; ctx.globalAlpha = 0.3; ctx.lineWidth = Math.max(1, bs * 0.035);
    ctx.beginPath();
    for (let x = c0; x <= c1; x++) for (let y = 0; y < ROWS; y++) {
      if (isS(x, y) !== 1) continue;
      for (const k of [0.5, 1, 1.5]) {
        const ax = Math.max(0, k - 1), ay = Math.min(1, k), bx = Math.min(1, k), by = Math.max(0, k - 1);
        ctx.moveTo(wx(x + ax), wy(y + ay)); ctx.lineTo(wx(x + bx), wy(y + by));
      }
    }
    ctx.stroke(); ctx.globalAlpha = 1;
    // contours là où il n'y a pas de voisin
    ctx.strokeStyle = def.ink; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = c0; x <= c1; x++) for (let y = 0; y < ROWS; y++) {
      const k = isS(x, y); if (!k) continue;
      const l = wx(x), r = wx(x + 1), t = wy(y + 1), b = wy(k === 2 ? y + 0.5 : y);
      if (k === 2) { ctx.rect(l, t, r - l, b - t); continue; }
      if (isS(x, y + 1) !== 1) { ctx.moveTo(l, t); ctx.lineTo(r, t); }
      if (isS(x, y - 1) !== 1 && y > 0) { ctx.moveTo(l, b); ctx.lineTo(r, b); }
      if (isS(x - 1, y) !== 1) { ctx.moveTo(l, t); ctx.lineTo(l, b); }
      if (isS(x + 1, y) !== 1) { ctx.moveTo(r, t); ctx.lineTo(r, b); }
    }
    ctx.stroke();

    // objets
    const seen = new Set(), rec = lv(L.id);
    for (let x = c0; x <= c1; x++) for (const o of L.cols[x]) {
      if (seen.has(o.id) || o.x < c0 || o.x > c1) continue;
      seen.add(o.id);
      drawObj(o, def, rec);
    }
  }

  function drawObj(o, def, rec) {
    const l = wx(o.x), b = wy(o.y), u = bs, cx = l + u / 2, cyy = b - u / 2;
    const t = performance.now() / 1000;
    ctx.lineWidth = Math.max(2, u * 0.07); ctx.strokeStyle = def.ink; ctx.lineJoin = 'round';
    switch (o.t) {
      case 'spike': case 'spikeD': {
        const d = o.t === 'spike' ? 1 : -1, base = o.t === 'spike' ? b : b - u;
        ctx.fillStyle = def.ink;
        ctx.beginPath(); ctx.moveTo(l + u * 0.06, base); ctx.lineTo(cx, base - d * u * 0.92); ctx.lineTo(l + u * 0.94, base); ctx.closePath(); ctx.fill();
        ctx.fillStyle = def.paper; ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.moveTo(cx - u * 0.06, base - d * u * 0.2); ctx.lineTo(cx, base - d * u * 0.62); ctx.lineTo(cx + u * 0.12, base - d * u * 0.2); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        break;
      }
      case 'pad': {
        const k = 1 + beat * 0.15;
        ctx.fillStyle = FLUO;
        ctx.beginPath(); ctx.ellipse(cx, b, u * 0.42 * k, u * 0.3 * k, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = def.ink; ctx.beginPath(); ctx.moveTo(cx - u * 0.12, b - u * 0.1); ctx.lineTo(cx, b - u * 0.24); ctx.lineTo(cx + u * 0.12, b - u * 0.1); ctx.fill();
        break;
      }
      case 'ring': case 'gring': {
        const used = G.s.lastRing === o.id;
        const k = 1 + beat * 0.12;
        ctx.save(); ctx.translate(cx, cyy);
        ctx.globalAlpha = used ? 0.4 : 1;
        ctx.strokeStyle = o.t === 'gring' ? '#8ccfff' : FLUO; ctx.lineWidth = u * 0.16;
        ctx.beginPath(); ctx.arc(0, 0, u * 0.34 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = def.ink; ctx.lineWidth = Math.max(2, u * 0.05);
        ctx.beginPath(); ctx.arc(0, 0, u * 0.44 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, u * 0.24 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([u * 0.08, u * 0.1]); ctx.rotate(t * 2);
        ctx.beginPath(); ctx.arc(0, 0, u * 0.58, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        if (o.t === 'gring') { ctx.rotate(-t * 2); arrowsUD(u * 0.1); }
        ctx.restore();
        break;
      }
      case 'portal': drawPortal(o, cx, cyy, u, def, t); break;
      case 'coin': {
        const got = G.s.coins.includes(o.n);
        if (got) break;
        const old = rec.coins.includes(o.n);
        ctx.save(); ctx.translate(cx, cyy + Math.sin(t * 3 + o.x) * u * 0.06); ctx.rotate(Math.sin(t * 2) * 0.2);
        star(u * 0.42, u * 0.2);
        ctx.fillStyle = old ? '#e6e9f2' : '#f5c518'; ctx.fill();
        ctx.strokeStyle = old ? '#8a91a8' : def.ink; ctx.stroke();
        ctx.restore();
        break;
      }
    }
  }

  function star(r1, r2) {
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath();
  }
  function arrowsUD(s) {
    ctx.beginPath();
    ctx.moveTo(-s, -s * 0.4); ctx.lineTo(0, -s * 1.4); ctx.lineTo(s, -s * 0.4);
    ctx.moveTo(-s, s * 0.4); ctx.lineTo(0, s * 1.4); ctx.lineTo(s, s * 0.4);
    ctx.stroke();
  }

  const PORTAL = {
    G: { c: '#ffd23f', label: 'gravity-up' }, N: { c: '#8ccfff', label: 'gravity-down' },
    P: { c: '#8fe3b0', label: 'plane' }, C: { c: '#ffb36b', label: 'cube' },
    '>': { c: '#ff9ec7', label: 'fast' }, '<': { c: '#c9b6ff', label: 'normal' },
  };
  function drawPortal(o, cx, cy, u, def, t) {
    const p = PORTAL[o.ch];
    // pointillés : le portail barre toute la hauteur
    ctx.save();
    ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(3, u * 0.09); ctx.setLineDash([u * 0.18, u * 0.16]);
    ctx.lineDashOffset = -t * u * 0.8;
    ctx.beginPath(); ctx.moveTo(cx, wy(0)); ctx.lineTo(cx, wy(ROWS)); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(cx, cy);
    if (o.ch === '>' || o.ch === '<') {
      // panneau de vitesse : chevrons
      const n = o.ch === '>' ? 3 : 1;
      ctx.strokeStyle = p.c; ctx.lineWidth = u * 0.22; ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) { const ox = (i - (n - 1) / 2) * u * 0.42; ctx.moveTo(ox - u * 0.18, -u * 0.55); ctx.lineTo(ox + u * 0.18, 0); ctx.lineTo(ox - u * 0.18, u * 0.55); }
        ctx.stroke();
        ctx.strokeStyle = def.ink; ctx.lineWidth = Math.max(2, u * 0.06);
      }
      ctx.restore(); return;
    }
    const k = 1 + beat * 0.05;
    ctx.fillStyle = p.c; ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.42 * k, u * 1.55 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.c; ctx.lineWidth = u * 0.2;
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.36 * k, u * 1.48 * k, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = def.ink; ctx.lineWidth = Math.max(2, u * 0.06);
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.48 * k, u * 1.6 * k, 0, 0, Math.PI * 2); ctx.stroke();
    // petit symbole
    ctx.lineWidth = Math.max(2, u * 0.07); ctx.fillStyle = def.paper;
    const bob = Math.sin(t * 4) * u * 0.08;
    if (o.ch === 'G' || o.ch === 'N') {
      const d = o.ch === 'G' ? -1 : 1;
      ctx.beginPath(); ctx.moveTo(-u * 0.16, bob - d * u * 0.1); ctx.lineTo(0, bob + d * u * 0.14); ctx.lineTo(u * 0.16, bob - d * u * 0.1); ctx.stroke();
    } else if (o.ch === 'P') {
      ctx.translate(0, bob); ctx.scale(0.5, 0.5); planeShape(u, def.paper, def.ink);
    } else {
      ctx.fillRect(-u * 0.14, bob - u * 0.14, u * 0.28, u * 0.28); ctx.strokeRect(-u * 0.14, bob - u * 0.14, u * 0.28, u * 0.28);
    }
    ctx.restore();
  }

  function planeShape(u, fill, ink) {
    ctx.lineJoin = 'round';
    ctx.fillStyle = fill; ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.moveTo(u * 0.62, 0); ctx.lineTo(-u * 0.55, -u * 0.38); ctx.lineTo(-u * 0.3, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shade(fill);
    ctx.beginPath(); ctx.moveTo(u * 0.62, 0); ctx.lineTo(-u * 0.3, 0); ctx.lineTo(-u * 0.5, u * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.round(v * 0.82).toString(16).padStart(2, '0');
    return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
  }

  function drawFlags(def) {
    if (!G.practice) return;
    for (const f of G.flags) {
      const x = wx(f.s.x + 0.5), y = wy(f.s.gdir > 0 ? f.s.y : f.s.y + 1);
      if (x < -20 || x > W + 20) continue;
      const d = f.s.gdir > 0 ? 1 : -1;
      ctx.strokeStyle = '#1f7a4a'; ctx.fillStyle = '#8fe3b0'; ctx.lineWidth = Math.max(2, bs * 0.05);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - d * bs * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - d * bs * 0.8); ctx.lineTo(x + bs * 0.4, y - d * bs * 0.65); ctx.lineTo(x, y - d * bs * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawTrail(def) {
    const tr = G.trail;
    if (tr.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = colorOf() === '#ffffff' ? FLUO : colorOf(); ctx.globalAlpha = 0.65; ctx.lineWidth = bs * 0.28;
    ctx.beginPath();
    tr.forEach((p, i) => (i ? ctx.lineTo(wx(p.x), wy(p.y)) : ctx.moveTo(wx(p.x), wy(p.y))));
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayer(s, def) {
    const u = bs, h = E.hgt(s);
    const cx = wx(s.x + 0.5), cy = wy(s.y + h / 2);
    const col = colorOf();
    ctx.save(); ctx.translate(cx, cy);
    ctx.lineWidth = Math.max(2, u * 0.075); ctx.strokeStyle = def.ink; ctx.lineJoin = 'round';
    if (s.mode === 'plane') {
      const ang = Math.max(-0.7, Math.min(0.7, Math.atan2(s.vy, G.L.speed * s.speedMul)));
      ctx.rotate(-ang);
      if (s.gdir < 0) ctx.scale(1, -1);
      planeShape(u * 1.05, '#ffffff', def.ink);
      // le carré pilote, en petit
      ctx.fillStyle = col; ctx.fillRect(-u * 0.22, -u * 0.36, u * 0.26, u * 0.26); ctx.strokeRect(-u * 0.22, -u * 0.36, u * 0.26, u * 0.26);
    } else {
      ctx.rotate(-s.rot);
      const r = u * 0.47;
      ctx.fillStyle = col;
      roundRect(-r, -r, r * 2, r * 2, u * 0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-r * 0.7, -r * 0.7, r * 0.5, r * 0.22);
      // visage (tourne avec le carré)
      const flip = s.gdir < 0 ? -1 : 1;
      ctx.scale(1, flip);
      ctx.fillStyle = def.ink;
      roundRect(-u * 0.2, -u * 0.17, u * 0.1, u * 0.2, u * 0.05); ctx.fill();
      roundRect(u * 0.1, -u * 0.17, u * 0.1, u * 0.2, u * 0.05); ctx.fill();
      ctx.beginPath(); ctx.lineWidth = Math.max(2, u * 0.05);
      if (s.grounded) ctx.arc(0, u * 0.1, u * 0.14, 0.2, Math.PI - 0.2);
      else { ctx.ellipse(0, u * 0.18, u * 0.07, u * 0.08, 0, 0, Math.PI * 2); }
      ctx.stroke();
    }
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawParticles() {
    for (const p of G.parts) {
      const a = Math.max(0, Math.min(1, p.life / (p.max * 0.6)));
      ctx.globalAlpha = a;
      const x = wx(p.x), y = wy(p.y), r = p.size * bs;
      ctx.fillStyle = p.color;
      if (p.kind === 'sq') {
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillRect(-r / 2, -r / 2, r, r);
        ctx.strokeStyle = G.def.ink; ctx.lineWidth = 1; ctx.strokeRect(-r / 2, -r / 2, r, r); ctx.restore();
      } else if (p.kind === 'star') {
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); star(r, r * 0.45); ctx.fill(); ctx.restore();
      } else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(def) {
    const s = G.s, L = G.L;
    const pct = Math.max(0, Math.min(100, (s.x / L.endX) * 100));
    const bw = Math.min(W * 0.42, 440), bh = 16, bx = (W - bw) / 2, by = 20;
    ctx.fillStyle = 'rgba(251,252,255,.9)'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = G.practice ? '#8fe3b0' : FLUO; ctx.fillRect(bx, by, bw * pct / 100, bh);
    // repères de règle
    ctx.strokeStyle = def.ink; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let i = 1; i < 10; i++) { const x = Math.round(bx + bw * i / 10) + 0.5; ctx.moveTo(x, by + bh); ctx.lineTo(x, by + bh - (i === 5 ? 8 : 5)); }
    ctx.stroke(); ctx.globalAlpha = 1;
    // record
    const best = G.bestRun;
    if (best > 0 && best < 100) {
      const x = bx + bw * best / 100;
      ctx.fillStyle = MARGE; ctx.fillRect(x - 1, by - 3, 2, bh + 6);
    }
    ctx.lineWidth = 2; ctx.strokeStyle = def.ink; ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = def.ink; ctx.font = '700 14px Atkinson, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.floor(pct)} %`, bx + bw + 10, by + bh / 2);
    if (G.practice) { ctx.textAlign = 'right'; ctx.fillStyle = '#1f7a4a'; ctx.fillText('Entraînement', bx - 10, by + bh / 2); }
    // étoiles ramassées pendant l'essai
    if (L.coins) {
      ctx.textAlign = 'center';
      for (let i = 0; i < L.coins; i++) {
        ctx.save(); ctx.translate(W - 26 - (L.coins - 1 - i) * 24, by + bh / 2);
        star(9, 4.2);
        const got = s.coins.includes(i), old = lv(L.id).coins.includes(i);
        ctx.fillStyle = got ? '#f5c518' : old ? '#e6e9f2' : 'rgba(251,252,255,.8)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = def.ink; ctx.stroke(); ctx.restore();
      }
    }
    // nouveau record
    if (G.dead && G.newBest) {
      ctx.save();
      ctx.translate(W / 2, H * 0.4); ctx.rotate(-0.06);
      ctx.font = `300 ${Math.round(Math.min(56, W / 12))}px Ecriture, cursive`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = MARGE;
      ctx.fillText(`Record : ${G.newBest} %`, 0, 0);
      ctx.restore();
    }
  }

  function drawMenuBg() { ctx.fillStyle = '#fbfcff'; ctx.fillRect(0, 0, W, H); }

  // ------------------------------------------------------------ menus
  function show(name) {
    screen = name;
    $('menu').classList.toggle('hidden', name !== 'menu');
    $('hud').classList.toggle('hidden', !(name === 'play' || name === 'pause'));
    $('pause').classList.toggle('hidden', name !== 'pause');
    $('win').classList.toggle('hidden', name !== 'win');
    if (G) $('practice-btns').classList.toggle('hidden', !G.practice);
    if (name === 'menu') { renderMenu(); S.stopMusic(false); G = null; }
    if (name === 'pause') {
      $('btn-practice').firstChild.textContent = G.practice ? 'Quitter l\'entraînement ' : 'Passer en entraînement ';
      $('btn-resume').focus();
    }
  }

  function pause() {
    if (screen !== 'play' || G.dead || G.won) return;
    show('pause');
    S.stopMusic(true);
  }
  function resume() {
    if (screen !== 'pause') return;
    show('play');
    last = performance.now(); G.acc = 0;
    S.startMusic(G.def.song, G.def.bpm, G.s.t);
  }
  function restart() {
    if (!G) return;
    if (G.practice) G.flags = [];
    G.s.dead = true; // compte comme un essai
    show('play');
    respawn(false);
  }
  function togglePractice() {
    if (!G) return;
    const idx = G.idx, p = !G.practice;
    startLevel(idx, p);
  }

  function showWin() {
    const L = G.L, rec = lv(L.id), s = G.s;
    const grades = ['20/20', '19/20', '18/20', '17/20', '16/20', '15/20', '14/20', '12/20', '10/20'];
    const att = G.sessionAttempts;
    $('win-grade').textContent = G.practice ? 'Bien !' : grades[Math.min(grades.length - 1, Math.floor(Math.log2(att)))];
    $('win-title').textContent = G.practice ? 'Entraînement réussi !' : 'Niveau terminé !';
    const coinsTxt = L.coins ? `${s.coins.length} / ${L.coins}` : '—';
    $('win-ledger').innerHTML = `
      <dt>Essais (cette fois)</dt><dd>${att}</dd>
      <dt>Essais au total</dt><dd>${rec.attempts}</dd>
      <dt>Sauts</dt><dd>${s.jumps}</dd>
      <dt>Étoiles ramassées</dt><dd>${coinsTxt}</dd>
      ${G.practice ? '<dt>À faire</dt><dd>sans drapeaux !</dd>' : ''}`;
    $('btn-win-next').classList.toggle('hidden', G.idx >= LEVELS.length - 1);
    show('win');
    $(G.idx < LEVELS.length - 1 ? 'btn-win-next' : 'btn-win-again').focus();
  }

  function renderMenu() {
    const box = $('levels');
    box.innerHTML = '';
    LEVELS.forEach((L, i) => {
      const d = L.def, r = lv(L.id);
      const card = document.createElement('article');
      card.className = 'card';
      card.style.setProperty('--ink', d.ink);
      card.style.setProperty('--tilt', `${[-0.6, 0.5, -0.3, 0.7][i % 4]}deg`);
      const pips = Array.from({ length: 4 }, (_, k) => `<i class="${k < d.diff ? 'on' : ''}"></i>`).join('');
      const stars = Array.from({ length: L.coins }, (_, k) => `<span class="${r.coins.includes(k) ? '' : 'no'}">★</span>`).join('');
      card.innerHTML = `
        <h2>${i + 1}. ${d.name}</h2>
        <div class="diff"><b>${pips}</b>${d.diffName} · ${Math.round(L.endX / L.speed)} s · ${d.bpm} bpm</div>
        <div class="bar"><div style="width:${r.best}%"></div><span>${r.done ? 'Terminé !' : r.best + ' %'}</span></div>
        <div class="bar practice"><div style="width:${r.practice}%"></div><span>Entraînement ${r.practice} %</span></div>
        <div class="row"><span class="stars" aria-label="${r.coins.length} étoiles sur ${L.coins}">${stars}</span><span>${r.attempts} essai${r.attempts > 1 ? 's' : ''}</span></div>
        <div class="acts">
          <button class="btn btn-ink" data-play="${i}">Jouer</button>
          <button class="btn" data-practice="${i}">Entraînement</button>
        </div>`;
      box.appendChild(card);
    });
    box.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { S.init(); startLevel(+b.dataset.play, false); });
    box.querySelectorAll('[data-practice]').forEach(b => b.onclick = () => { S.init(); startLevel(+b.dataset.practice, true); });
    const sel = box.querySelector(`[data-play="${Math.min(save.last || 0, LEVELS.length - 1)}"]`);
    if (sel && document.body.classList.contains('desktop')) sel.focus({ preventScroll: true });
    $('btn-mute').firstChild.textContent = S.muted ? 'Coupé ' : 'Activé ';
  }

  function renderSwatches() {
    const box = $('swatches');
    box.querySelectorAll('.sw').forEach(n => n.remove());
    for (const c of COLORS) {
      const b = document.createElement('button');
      b.className = 'sw'; b.style.setProperty('--c', c.c); b.title = c.name; b.setAttribute('aria-label', c.name);
      b.setAttribute('aria-pressed', String(save.color === c.id));
      b.onclick = () => { save.color = c.id; persist(); renderSwatches(); S.init(); S.play('click'); };
      box.appendChild(b);
    }
  }

  // ------------------------------------------------------------ entrées
  const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'Enter', 'NumpadEnter']);
  function refreshHeld() { held = pointerDown || [...keysDown].some(k => JUMP_KEYS.has(k)); }
  let pointerDown = false;

  window.addEventListener('keydown', e => {
    if (e.repeat && JUMP_KEYS.has(e.code)) { e.preventDefault(); return; }
    if (screen === 'play') {
      if (JUMP_KEYS.has(e.code)) { e.preventDefault(); keysDown.add(e.code); refreshHeld(); S.init(); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return; }
      if (e.code === 'KeyR') { restart(); return; }
      if (e.code === 'KeyC') { addFlag(true); return; }
      if (e.code === 'KeyX') { removeFlag(); return; }
      if (e.code === 'KeyE') { togglePractice(); return; }
    } else if (screen === 'pause') {
      if (e.code === 'Escape' || e.code === 'KeyP') resume();
      else if (e.code === 'KeyR') restart();
      else if (e.code === 'KeyE') togglePractice();
      else if (e.code === 'KeyQ' || e.code === 'KeyH') show('menu');
    } else if (screen === 'win') {
      if (e.code === 'Escape') show('menu');
      else if (e.code === 'KeyR') startLevel(G.idx, G.practice);
    } else if (screen === 'menu') {
      if (e.code === 'KeyM') toggleMute();
    }
    if (e.code === 'KeyM' && screen !== 'menu') toggleMute();
  });
  window.addEventListener('keyup', e => { keysDown.delete(e.code); refreshHeld(); });

  cv.addEventListener('pointerdown', e => {
    if (screen !== 'play') return;
    e.preventDefault(); pointerDown = true; refreshHeld(); S.init();
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
  });
  const up = () => { pointerDown = false; refreshHeld(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', () => { keysDown.clear(); up(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function toggleMute() { S.setMuted(!S.muted); save.muted = S.muted; persist(); if (screen === 'menu') renderMenu(); }

  $('btn-pause').onclick = pause;
  $('btn-resume').onclick = resume;
  $('btn-restart').onclick = restart;
  $('btn-practice').onclick = togglePractice;
  $('btn-quit').onclick = () => show('menu');
  $('btn-flag-add').addEventListener('pointerdown', e => { e.stopPropagation(); addFlag(true); });
  $('btn-flag-del').addEventListener('pointerdown', e => { e.stopPropagation(); removeFlag(); });
  $('btn-win-menu').onclick = () => show('menu');
  $('btn-win-again').onclick = () => startLevel(G.idx, G.practice);
  $('btn-win-next').onclick = () => startLevel(G.idx + 1, false);
  $('btn-mute').onclick = () => { S.init(); toggleMute(); };

  // pour les tests automatisés
  window.__sdl = { get G() { return G; }, startLevel, LEVELS, get screen() { return screen; } };

  renderSwatches();
  show('menu');
  if (document.fonts && document.fonts.load) document.fonts.load('300 20px Ecriture').catch(() => {});
  requestAnimationFrame(frame);
})();
