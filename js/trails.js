/* Traînées : particules émises juste derrière l'avion, chacune avec son mouvement propre
   (chute, flottement, montée), plus des effets attachés à l'avion (panache de réacteur).
   Les positions sont en mètres du monde ; « view » convertit en pixels à l'écran. */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2;
  const hsh = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Particules de chaque traînée : cadence (par seconde), durée de vie, mouvement
  //   g : accélération verticale (m/s², négatif = tombe), drag : freinage, sway : balancement
  //   inherit : part de la vitesse de l'avion conservée au départ (petite : la particule reste derrière)
  const KINDS = {
    leaf:     { rate: 10, life: [2, 2.8],   g: -7,   vmax: 5.5, drag: 1.6, sway: 2.4, inherit: 0.12, size: [8, 11] },
    petal:    { rate: 13, life: [2, 2.8],   g: -5.5, vmax: 4.2, drag: 1.8, sway: 2.8, inherit: 0.12, size: [6, 8] },
    snow:     { rate: 15, life: [2, 2.8],   g: -5,   vmax: 3.6, drag: 1.8, sway: 1.6, inherit: 0.1, size: [6, 10] },
    confetti: { rate: 28, life: [1.6, 2.2], g: -10,  vmax: 7, drag: 1.2, sway: 1.4, inherit: 0.15, size: [5, 7], burst: 3 },
    feather:  { rate: 7,  life: [2.2, 3],   g: -3.5, vmax: 2.6, drag: 2, sway: 3, inherit: 0.08, size: [10, 14] },
    spark:    { rate: 32, life: [0.6, 1],   g: -14,  vmax: 16, drag: 0.6, sway: 0, inherit: 0.3, size: [3, 5], burst: 4 },
    drop:     { rate: 20, life: [0.8, 1.2], g: -16,  vmax: 18, drag: 0.4, sway: 0, inherit: 0.35, size: [3, 5] },
    pixel:    { rate: 24, life: [0.8, 1.3], g: -9,   vmax: 10, drag: 0.8, sway: 0, inherit: 0.2, size: [5, 7] },
    bubble:   { rate: 10, life: [1.6, 2.4], g: 2.4,  vmax: 2.4, drag: 2, sway: 1.6, inherit: 0.08, size: [5, 9] },
    heart:    { rate: 8,  life: [1.4, 2],   g: 2.2,  vmax: 2.4, drag: 2, sway: 1.8, inherit: 0.08, size: [6, 9] },
    note:     { rate: 6,  life: [1.6, 2.2], g: 2,    vmax: 2.2, drag: 2, sway: 2, inherit: 0.08, size: [15, 20] },
    smoke:    { rate: 18, life: [1.2, 1.8], g: 1.4,  vmax: 1.8, drag: 2.4, sway: 0.6, inherit: 0.1, size: [6, 10] },
    stardust: { rate: 24, life: [1, 1.6],   g: -0.8, vmax: 1, drag: 2.5, sway: 0.5, inherit: 0.05, size: [3, 6] },
    crane:    { rate: 2.4, life: [2, 2.8],  g: 2.5,  vmax: 4, drag: 0.8, sway: 1, inherit: 0.5, size: [8, 11] },
    flamebit: { rate: 18, life: [0.35, 0.6], g: 4,   vmax: 6, drag: 1.5, sway: 0, inherit: 0.35, size: [7, 11] },
  };

  // traînée -> type de particules
  const PART = {
    smoke: 'smoke', feather: 'feather', pixel: 'pixel', bubbles: 'bubble', hearttrail: 'heart', ink: 'drop',
    sparkle: 'spark', confetti: 'confetti', stardust: 'stardust', snowflakes: 'snow', leaves: 'leaf', petals: 'petal',
    notes: 'note', cranes: 'crane', medals: 'note', starstrail: 'stardust',
  };
  const isFlame = tr => tr.fx === 'flame';
  const isBolt = tr => tr.fx === 'bolt';
  const partKind = tr => (isFlame(tr) ? null : PART[tr.id]); // flammes : le panache du réacteur suffit
  // traînées dessinées en trait continu le long du chemin de l'avion
  function isLine(tr) { return !partKind(tr) && !isBolt(tr) && !isFlame(tr); }

  const CONFETTI = ['#ff5d8a', '#ffd23f', '#3dd6f0', '#5be37a', '#b46cff', '#ff8a2b'];

  function newState() { return { parts: [], acc: 0, boltT: 0 }; }

  // emitter : { x, y (queue de l'avion, en m), vx, vy (vitesse de l'avion), on (l'avion vole) }
  function update(st, tr, em, dt, time) {
    const kind = partKind(tr);
    if (em.on && kind) {
      const K = KINDS[kind];
      st.acc += dt * K.rate * (em.boost ? 1.6 : 1);
      while (st.acc >= 1) {
        st.acc -= 1;
        const n = K.burst ? 1 + Math.floor(Math.random() * K.burst) : 1;
        for (let b = 0; b < n; b++) spawn(st, kind, K, tr, em);
      }
    }
    if (em.on && isBolt(tr)) {
      st.boltT -= dt;
      if (st.boltT <= 0) {
        st.boltT = rnd(0.04, 0.11);
        spawnBolt(st, em);
        if (Math.random() < 0.35) spawnBolt(st, em);
      }
    }
    for (let i = st.parts.length - 1; i >= 0; i--) {
      const q = st.parts[i];
      q.life -= dt;
      if (q.life <= 0) { st.parts.splice(i, 1); continue; }
      if (q.k === 'bolt') continue;
      const K = KINDS[q.k];
      q.vy += K.g * dt;
      if (K.g < 0 && q.vy < -K.vmax && K.drag > 1) q.vy = -K.vmax;      // vitesse de chute limitée (flottement)
      if (K.g > 0 && q.vy > K.vmax) q.vy = K.vmax;
      const f = Math.max(0, 1 - K.drag * dt);
      q.vx *= f;
      q.x += q.vx * dt + Math.sin(time * K.sway * 1.3 + q.seed * 6) * K.sway * 0.35 * dt;
      q.y += q.vy * dt;
      q.rot += q.vr * dt;
    }
    if (st.parts.length > 400) st.parts.splice(0, st.parts.length - 400);
  }

  function spawn(st, kind, K, tr, em) {
    const life = rnd(K.life[0], K.life[1]);
    // les langues de flamme naissent au bout du panache, jamais sur l'avion
    let ox = 0, oy = 0;
    if (kind === 'flamebit') {
      const sp = Math.hypot(em.vx, em.vy) || 1, back = (em.L || 1.5) * rnd(1.1, 1.9);
      ox = -(em.vx / sp) * back; oy = -(em.vy / sp) * back - 0.3;
    }
    st.parts.push({
      k: kind,
      x: em.x + ox + rnd(-0.25, 0.25), y: em.y + oy + rnd(-0.25, 0.25),
      vx: em.vx * K.inherit + rnd(-0.6, 0.6), vy: em.vy * K.inherit + rnd(-0.6, 0.6) + (kind === 'spark' ? rnd(0, 3) : 0),
      life, max: life, size: rnd(K.size[0], K.size[1]),
      rot: rnd(0, TAU), vr: rnd(-4, 4), seed: Math.random(),
      c: kind === 'confetti' ? CONFETTI[Math.floor(Math.random() * CONFETTI.length)]
        : kind === 'leaf' ? (tr.colors || ['#e8822e'])[Math.floor(Math.random() * (tr.colors || [1]).length)]
        : kind === 'petal' ? (tr.colors || ['#ffc9dc'])[Math.floor(Math.random() * (tr.colors || [1]).length)] : null,
      g: tr.glyphs ? tr.glyphs[Math.floor(Math.random() * tr.glyphs.length)] : Math.random() < 0.5 ? '♪' : '♫',
    });
  }

  // Éclair : segments droits, cassures nettes, une branche, part dans une direction au hasard (surtout vers l'arrière)
  function spawnBolt(st, em) {
    const back = Math.atan2(-em.vy, -em.vx);
    const dir = back + rnd(-0.6, 0.6); // cône vers l'arrière : jamais devant l'avion
    const pts = [[0, 0]];
    let x = 0, y = 0, a = dir;
    const segs = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < segs; i++) {
      a = dir + rnd(-0.75, 0.75);
      const l = rnd(1.1, 2.6);
      x += Math.cos(a) * l; y += Math.sin(a) * l;
      pts.push([x, y]);
    }
    let branch = null;
    if (Math.random() < 0.6) {
      const k = 1 + Math.floor(Math.random() * (pts.length - 2));
      branch = [pts[k]];
      let bx = pts[k][0], by = pts[k][1];
      const ba = dir + (Math.random() < 0.5 ? -1 : 1) * rnd(0.4, 0.8);
      for (let i = 0; i < 3; i++) { const aa = ba + rnd(-0.4, 0.4); bx += Math.cos(aa) * rnd(0.9, 1.8); by += Math.sin(aa) * rnd(0.9, 1.8); branch.push([bx, by]); }
    }
    const life = rnd(0.08, 0.16);
    st.parts.push({ k: 'bolt', x: em.x, y: em.y, pts, branch, life, max: life });
  }

  // ---------------------------------------------------------------- Dessin des particules
  // view : { sx(xMètres) -> px, sy(yMètres) -> px, ppm }
  function draw(ctx, st, tr, view, time) {
    const scale = Math.max(0.6, Math.min(1.4, view.ppm / 14));
    ctx.save();
    for (const q of st.parts) {
      const x = view.sx(q.x), y = view.sy(q.y);
      const f = q.life / q.max;                 // 1 à la naissance -> 0 à la disparition
      const a = Math.min(1, f * 2.2) * Math.min(1, (1 - f) * 8 + 0.3);
      const s = q.size * scale;
      switch (q.k) {
        case 'leaf': drawLeaf(ctx, x, y, s, q.rot, q.c, a); break;
        case 'petal': drawPetal(ctx, x, y, s, q.rot, q.c, a); break;
        case 'snow': drawSnow(ctx, x, y, s, q.rot, a); break;
        case 'confetti': {
          ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); ctx.scale(1, Math.cos(q.rot * 2.3));
          ctx.globalAlpha = a; ctx.fillStyle = q.c; ctx.fillRect(-s * 0.6, -s * 0.35, s * 1.2, s * 0.7); ctx.restore();
          break;
        }
        case 'feather': drawFeather(ctx, x, y, s, Math.sin(time * 2 + q.seed * 9) * 0.6 + 0.4, a); break;
        case 'spark': {
          ctx.globalAlpha = a; ctx.fillStyle = q.seed > 0.5 ? '#fff6b0' : '#ffd23f';
          star4(ctx, x, y, s * (0.6 + 0.4 * Math.sin(time * 25 + q.seed * 20)));
          break;
        }
        case 'drop': {
          ctx.globalAlpha = a; ctx.fillStyle = '#1d3487';
          ctx.beginPath(); ctx.ellipse(x, y, s * 0.6, s, 0, 0, TAU); ctx.fill();
          break;
        }
        case 'pixel': {
          ctx.globalAlpha = a; ctx.fillStyle = q.seed > 0.5 ? '#5be37a' : '#3d8ff0';
          const p = Math.max(3, Math.round(s));
          ctx.fillRect(Math.round(x / p) * p, Math.round(y / p) * p, p, p);
          break;
        }
        case 'bubble': {
          const r = s * (1 + (1 - f) * 0.3);
          ctx.globalAlpha = a * 0.9;
          ctx.strokeStyle = 'rgba(120,190,235,0.95)'; ctx.lineWidth = 1.5;
          ctx.fillStyle = 'rgba(220,244,255,0.35)';
          ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, TAU); ctx.fill();
          break;
        }
        case 'heart': {
          ctx.globalAlpha = a; ctx.fillStyle = q.seed > 0.5 ? '#ff4b7a' : '#ff8fb0';
          heart(ctx, x, y, s);
          break;
        }
        case 'note': {
          ctx.globalAlpha = a; ctx.fillStyle = '#1d3487';
          ctx.font = `${Math.round(s)}px Atkinson, "Segoe UI Symbol", sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 3 + q.seed * 9) * 0.35); ctx.fillText(q.g, 0, 0); ctx.restore();
          break;
        }
        case 'smoke': {
          const r = s * (1 + (1 - f) * 2.2);
          ctx.globalAlpha = a * 0.55; ctx.fillStyle = q.seed > 0.5 ? '#d9dce3' : '#c3c7d1';
          ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
          break;
        }
        case 'stardust': {
          ctx.globalAlpha = a * (0.5 + 0.5 * Math.sin(time * 9 + q.seed * 30));
          ctx.fillStyle = tr.id === 'starstrail' ? (q.seed > 0.5 ? '#ffe14d' : '#ffffff') : q.seed > 0.66 ? '#9fd3ff' : '#fff3a0';
          star4(ctx, x, y, tr.id === 'starstrail' ? s * 1.5 : s);
          break;
        }
        case 'crane': drawCrane(ctx, x, y, s, Math.sin(time * 11 + q.seed * 9), a); break;
        case 'flamebit': {
          // langue de flamme détachée qui s'envole et rétrécit
          const pal = palette(tr, q.seed * 10, time);
          ctx.globalAlpha = 1;
          ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2 + Math.sin(q.seed * 12) * 0.4);
          const k = 0.3 + f * 0.7;
          ctx.fillStyle = pal[2]; tongue(ctx, s * 2.4 * k, s * k);
          ctx.fillStyle = pal[1]; tongue(ctx, s * 1.6 * k, s * 0.62 * k);
          ctx.fillStyle = pal[0]; tongue(ctx, s * 0.9 * k, s * 0.32 * k);
          ctx.restore();
          break;
        }
        case 'bolt': drawBolt(ctx, q, view, f); break;
      }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- Formes
  function star4(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.8); ctx.quadraticCurveTo(x, y, x + r * 1.8, y); ctx.quadraticCurveTo(x, y, x, y + r * 1.8);
    ctx.quadraticCurveTo(x, y, x - r * 1.8, y); ctx.quadraticCurveTo(x, y, x, y - r * 1.8); ctx.fill();
  }
  function heart(ctx, x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y + r);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.4, y - r * 0.2, x, y + r); ctx.fill();
  }
  function drawLeaf(ctx, x, y, s, rot, c, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(rot * 1.7)));
    ctx.globalAlpha = a; ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.8, s, 0); ctx.quadraticCurveTo(0, s * 0.8, -s, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-s * 1.2, 0); ctx.lineTo(s * 0.8, 0); ctx.stroke();
    ctx.restore();
  }
  function drawPetal(ctx, x, y, s, rot, c, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, 0.5 + 0.5 * Math.abs(Math.cos(rot * 1.9)));
    ctx.globalAlpha = a; ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(0, s); ctx.bezierCurveTo(-s, s * 0.2, -s * 0.6, -s, 0, -s * 0.5); ctx.bezierCurveTo(s * 0.6, -s, s, s * 0.2, 0, s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.2, s * 0.45, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawSnow(ctx, x, y, s, rot, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.3); ctx.globalAlpha = a; ctx.lineCap = 'round';
    for (const [w, col] of [[3, 'rgba(110,150,200,0.55)'], [1.5, '#ffffff']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const an = k * Math.PI / 3, cx = Math.cos(an), cy = Math.sin(an);
        ctx.moveTo(0, 0); ctx.lineTo(cx * s, cy * s);
        ctx.moveTo(cx * s * 0.55, cy * s * 0.55); ctx.lineTo(cx * s * 0.55 + Math.cos(an + 0.8) * s * 0.3, cy * s * 0.55 + Math.sin(an + 0.8) * s * 0.3);
        ctx.moveTo(cx * s * 0.55, cy * s * 0.55); ctx.lineTo(cx * s * 0.55 + Math.cos(an - 0.8) * s * 0.3, cy * s * 0.55 + Math.sin(an - 0.8) * s * 0.3);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawFeather(ctx, x, y, s, tilt, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(140,160,190,0.9)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.45, s, -s * 0.1); ctx.quadraticCurveTo(0, s * 0.35, -s, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 1.2, s * 0.05); ctx.lineTo(s, -s * 0.08); ctx.stroke();
    ctx.restore();
  }
  function drawCrane(ctx, x, y, s, flap, a) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8ea3bd'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x - s, y - s * (0.7 + flap * 0.6)); ctx.lineTo(x - s * 0.3, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dfe7f2';
    ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x - s * 0.9, y + s * 0.45); ctx.lineTo(x - s * 0.3, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBolt(ctx, q, view, f) {
    const P = q.pts.map(([dx, dy]) => [view.sx(q.x + dx), view.sy(q.y + dy)]);
    const B = q.branch ? q.branch.map(([dx, dy]) => [view.sx(q.x + dx), view.sy(q.y + dy)]) : null;
    const a = f > 0.5 ? 1 : f * 2; // flash net puis extinction rapide
    ctx.save();
    ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.miterLimit = 10;
    for (const [w, col] of [[14, `rgba(90,170,255,${0.28 * a})`], [6, `rgba(150,210,255,${0.9 * a})`], [2.6, `rgba(255,255,255,${a})`]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      if (B) { ctx.lineWidth = w * 0.6; ctx.beginPath(); B.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
    }
    // éclat au point de départ
    ctx.fillStyle = `rgba(220,240,255,${0.7 * a})`;
    ctx.beginPath(); ctx.arc(P[0][0], P[0][1], 8, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- Panache de réacteur (flammes)
  function palette(tr, i, time) {
    if (tr.pal !== 'rainbow') return [tr.pal[0], tr.pal[1], tr.pal[2], tr.dark ? '#e9d6ff' : '#fffbe6'];
    const h = (i * 25 + time * 160) % 360;
    return [`hsl(${h},100%,78%)`, `hsl(${(h + 25) % 360},100%,58%)`, `hsl(${(h + 50) % 360},95%,48%)`, `hsl(${h},100%,94%)`];
  }
  // langue de flamme simple, pointe vers +x
  function tongue(ctx, len, wid) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0, -wid, len * 0.55, -wid * 0.9, len, 0);
    ctx.bezierCurveTo(len * 0.55, wid * 0.9, 0, wid, 0, 0);
    ctx.fill();
  }
  // contour d'une flamme cartoon : base arrondie côté avion, bords qui ondulent, langues à la pointe
  function flameShape(ctx, len, wid, time, seed) {
    const N = 16;
    const top = [], bot = [];
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      let hw = u < 0.18 ? Math.sqrt(u / 0.18) : Math.pow(1 - (u - 0.18) / 0.82, 0.85);
      hw *= wid;
      const w1 = Math.sin(u * 10 - time * 22 + seed) * wid * 0.16 * u;
      const w2 = Math.sin(u * 11 - time * 19 + seed * 2.3) * wid * 0.16 * u;
      // langues : de petites pointes qui grandissent vers l'extrémité
      const sp1 = Math.max(0, Math.sin(u * 22 - time * 16 + seed)) * wid * 0.45 * Math.max(0, u - 0.35);
      const sp2 = Math.max(0, Math.sin(u * 19 - time * 14 + seed * 1.7)) * wid * 0.45 * Math.max(0, u - 0.35);
      top.push([u * len, -hw - sp1 + w1]);
      bot.push([u * len, hw + sp2 + w2]);
    }
    ctx.beginPath();
    ctx.moveTo(top[0][0], top[0][1]);
    for (let k = 1; k <= N; k++) {
      const [x0, y0] = top[k - 1], [x1, y1] = top[k];
      ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    ctx.lineTo(len * (1 + 0.08 * Math.sin(time * 30 + seed)), Math.sin(time * 17 + seed) * wid * 0.25);
    for (let k = N; k >= 1; k--) {
      const [x0, y0] = bot[k], [x1, y1] = bot[k - 1];
      ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    // base arrondie
    ctx.quadraticCurveTo(-wid * 0.55, 0, top[0][0], top[0][1]);
    ctx.closePath();
    ctx.fill();
  }
  // dessiné dans le repère de l'avion (nez vers +x), L = longueur de l'avion en pixels
  function drawAttached(ctx, tr, L, time, power, size) {
    if (!isFlame(tr)) return;
    const pal = palette(tr, 0, time);
    const flick = 0.88 + 0.12 * Math.sin(time * 31) + 0.06 * Math.sin(time * 53);
    const k = size || 1;
    const len = L * (1.35 + 0.9 * power) * flick * k, wid = L * (0.26 + 0.08 * power) * k;
    ctx.save();
    ctx.translate(-L * 0.44, -L * 0.02);
    ctx.scale(-1, 1); // la flamme part vers l'arrière
    const layers = [[1, 1, pal[2]], [0.82, 0.74, pal[1]], [0.6, 0.48, pal[0]], [0.36, 0.26, pal[3]]];
    layers.forEach(([lk, wk, col], i) => { ctx.fillStyle = col; flameShape(ctx, len * lk, wid * wk, time, i * 1.9); });
    ctx.restore();
  }

  G.Trails = { newState, update, draw, drawAttached, isLine, isFlame };
})(typeof window !== 'undefined' ? window : globalThis);
