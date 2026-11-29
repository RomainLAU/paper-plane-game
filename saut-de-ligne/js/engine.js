/* =====================================================================
   Saut de ligne — moteur (physique + lecture des niveaux)
   Aucune dépendance au navigateur : le même fichier sert au jeu et à
   l'outil de vérification des niveaux (node tools/verifier.js).
   Unités : 1 = un carreau du cahier. Le temps est en secondes.
   ===================================================================== */
(function (root) {
  'use strict';

  const P = {
    g: 90.7,          // gravité du carré
    jumpV: 20.87,     // saut : ~2,4 carreaux de haut, 0,46 s en l'air
    padV: 28.5,       // tremplin : ~4,5 carreaux
    ringV: 20.0,      // anneau
    maxFall: 26,
    planeUp: 64,      // avion : poussée quand on appuie
    planeDown: 54,    // avion : chute quand on relâche
    planeMaxV: 8.6,
    fastMul: 1.3,     // portail « vite »
    tol: 0.32,        // marge pour monter sur un bloc qu'on touche presque par le dessus
    dt: 1 / 240,
    cubeH: 1,
    planeH: 0.62,
    buffer: 0.12,     // un appui juste avant un anneau compte quand même
  };
  const ROWS = 10;    // hauteur des niveaux (le plafond est à y = ROWS)

  // Caractères des niveaux (lignes du haut vers le bas, la dernière ligne touche le sol)
  //  #  bloc            =  demi-bloc (moitié haute)     ^  pique      v  pique au plafond
  //  o  tremplin        *  anneau de saut               @  anneau qui inverse la gravité
  //  G  gravité inversée N  gravité normale              P  mode avion C  mode carré
  //  >  rapide          <  vitesse normale              $  étoile (pièce)
  const SOLID = { '#': 1, '=': 2 };

  function parseLevel(def) {
    const parts = def.parts;
    let width = 0;
    const cells = []; // [x, y, ch]
    for (const part of parts) {
      const rows = part.split('\n').filter(l => l.includes('|')).map(l => l.slice(l.indexOf('|') + 1));
      if (rows.length > ROWS) throw new Error(`${def.id} : un morceau dépasse ${ROWS} lignes`);
      const w = Math.max(...rows.map(r => r.length));
      rows.forEach((row, r) => {
        const y = rows.length - 1 - r;
        for (let c = 0; c < row.length; c++) if (row[c] !== ' ' && row[c] !== '.') cells.push([width + c, y, row[c]]);
      });
      width += w;
    }
    const endX = width + 6;
    const totalW = endX + 40;
    const solid = new Uint8Array(totalW * ROWS);
    const cols = Array.from({ length: totalW }, () => []);
    const objs = [];
    let coinIdx = 0;
    for (const [x, y, ch] of cells) {
      if (SOLID[ch]) { solid[x * ROWS + y] = SOLID[ch]; continue; }
      const o = { id: objs.length, ch, x, y };
      switch (ch) {
        case '^': o.t = 'spike'; break;
        case 'v': o.t = 'spikeD'; break;
        case 'o': o.t = 'pad'; break;
        case '*': o.t = 'ring'; break;
        case '@': o.t = 'gring'; break;
        case 'G': case 'N': case 'P': case 'C': case '>': case '<': o.t = 'portal'; break;
        case '$': o.t = 'coin'; o.n = coinIdx++; break;
        default: throw new Error(`${def.id} : caractère inconnu « ${ch} » en ${x},${y}`);
      }
      objs.push(o);
      // un objet peut toucher le joueur depuis les colonnes voisines
      for (let c = Math.max(0, x - 1); c <= Math.min(totalW - 1, x + 1); c++) cols[c].push(o);
    }
    return { id: def.id, def, width, endX, totalW, solid, cols, objs, coins: coinIdx, speed: def.bpm / 15 };
  }

  function newState(L) {
    return {
      x: 0, y: 0, vy: 0, gdir: 1, mode: 'cube', speedMul: 1,
      grounded: true, rot: 0, dead: false, won: false, t: 0,
      prevHeld: false, buffer: 0, lastRing: -1, coins: [], jumps: 0, events: [],
    };
  }

  function cloneState(s) {
    const c = Object.assign({}, s);
    c.coins = s.coins.slice();
    c.events = [];
    return c;
  }

  const hgt = s => (s.mode === 'plane' ? P.planeH : P.cubeH);

  function setMode(s, m) {
    if (s.mode === m) return;
    const oh = hgt(s);
    s.mode = m;
    s.y += (oh - hgt(s)) / 2;
    if (m === 'plane') s.vy *= 0.4;
  }

  // Résout le contact avec un rectangle solide. Renvoie false si le joueur s'écrase.
  function solidHit(s, h, l, r, b, t) {
    if (!(s.x < r && s.x + 1 > l && s.y < t && s.y + h > b)) return true;
    const down = s.gdir > 0;
    const feetOk = down ? s.y >= t - P.tol : s.y + h <= b + P.tol;
    const headOk = down ? s.y + h <= b + P.tol : s.y >= t - P.tol;
    // si les deux côtés sont possibles (demi-bloc), on suit la vitesse
    const preferHead = headOk && feetOk && s.vy * s.gdir > 0;
    if (feetOk && !preferHead) {
      s.y = down ? t : b - h;
      if (s.vy * s.gdir <= 0) {
        if (!s.grounded && s.vy * s.gdir < -6) s.events.push({ e: 'land' });
        s.vy = 0; s.groundedNow = true;
      }
      return true;
    }
    if (headOk) {
      s.y = down ? b - h : t;
      if (s.vy * s.gdir > 0) s.vy = 0;
      if (s.mode === 'plane') s.groundedNow = s.groundedNow || false;
      return true;
    }
    return false;
  }

  function die(s) {
    if (s.dead) return;
    s.dead = true;
    s.events.push({ e: 'death' });
  }

  function step(s, L, held) {
    if (s.dead || s.won) return s;
    const dt = P.dt;
    s.t += dt;
    if (held && !s.prevHeld) s.buffer = P.buffer;
    else s.buffer = Math.max(0, s.buffer - dt);
    s.prevHeld = held;

    // --- vitesse verticale
    if (s.mode === 'cube') {
      if (s.grounded && held) {
        s.vy = s.gdir * P.jumpV; s.grounded = false; s.jumps++;
        s.events.push({ e: 'jump' });
      }
      s.vy -= s.gdir * P.g * dt;
      if (s.vy * s.gdir < -P.maxFall) s.vy = -s.gdir * P.maxFall;
    } else {
      s.vy += s.gdir * (held ? P.planeUp : -P.planeDown) * dt;
      const m = P.planeMaxV;
      if (s.vy > m) s.vy = m; else if (s.vy < -m) s.vy = -m;
    }

    // --- déplacement
    s.x += L.speed * s.speedMul * dt;
    s.y += s.vy * dt;
    const h = hgt(s);

    // --- blocs, sol et plafond
    s.groundedNow = false;
    if (!solidHit(s, h, -1e9, 1e9, -10, 0)) return die(s), s;
    if (!solidHit(s, h, -1e9, 1e9, ROWS, ROWS + 10)) return die(s), s;
    const x0 = Math.max(0, Math.floor(s.x)), x1 = Math.min(L.totalW - 1, Math.floor(s.x + 1));
    for (let cx = x0; cx <= x1; cx++) {
      const y0 = Math.max(0, Math.floor(s.y) - 1), y1 = Math.min(ROWS - 1, Math.floor(s.y + h) + 1);
      for (let cy = y0; cy <= y1; cy++) {
        const k = L.solid[cx * ROWS + cy];
        if (!k) continue;
        const b = k === 2 ? cy + 0.5 : cy;
        if (!solidHit(s, h, cx, cx + 1, b, cy + 1)) return die(s), s;
      }
    }
    s.grounded = s.groundedNow;

    // --- objets
    const px = s.x + 0.5, py = s.y + h / 2;
    const hx0 = s.x + 0.12, hx1 = s.x + 0.88, hy0 = s.y + 0.1, hy1 = s.y + h - 0.1;
    const hit = (l, r, b, t) => hx0 < r && hx1 > l && hy0 < t && hy1 > b;
    const list = L.cols[Math.min(L.totalW - 1, Math.max(0, Math.floor(px)))];
    for (const o of list) {
      const { x, y } = o;
      switch (o.t) {
        case 'spike':
          if (hit(x + 0.36, x + 0.64, y, y + 0.55) || hit(x + 0.16, x + 0.84, y, y + 0.26)) return die(s), s;
          break;
        case 'spikeD':
          if (hit(x + 0.36, x + 0.64, y + 0.45, y + 1) || hit(x + 0.16, x + 0.84, y + 0.74, y + 1)) return die(s), s;
          break;
        case 'pad':
          if (s.x + 1 > x + 0.1 && s.x < x + 0.9 && s.y < y + 0.4 && s.y + h > y && s.lastRing !== o.id) {
            s.vy = s.gdir * (s.mode === 'plane' ? P.planeMaxV : P.padV);
            s.grounded = false; s.lastRing = o.id;
            s.events.push({ e: 'pad', o });
          }
          break;
        case 'ring': case 'gring': {
          const dx = px - (x + 0.5), dy = py - (y + 0.5);
          if (dx * dx + dy * dy < 1.0 && s.buffer > 0 && s.lastRing !== o.id) {
            s.buffer = 0; s.lastRing = o.id; s.grounded = false;
            if (o.t === 'gring') { s.gdir = -s.gdir; s.vy = -s.gdir * P.ringV * 0.45; }
            else s.vy = s.gdir * (s.mode === 'plane' ? P.planeMaxV : P.ringV);
            s.events.push({ e: 'ring', o });
          }
          break;
        }
        case 'portal':
          // un portail barre toute la colonne : impossible de passer à côté
          if (s.x + 1 > x + 0.2 && s.x < x + 0.8) {
            const before = s.gdir + s.mode + s.speedMul;
            if (o.ch === 'G') s.gdir = -1;
            else if (o.ch === 'N') s.gdir = 1;
            else if (o.ch === 'P') setMode(s, 'plane');
            else if (o.ch === 'C') setMode(s, 'cube');
            else if (o.ch === '>') s.speedMul = P.fastMul;
            else if (o.ch === '<') s.speedMul = 1;
            if (before !== s.gdir + s.mode + s.speedMul) {
              if (o.ch === 'G' || o.ch === 'N') { s.vy *= 0.5; s.grounded = false; }
              s.events.push({ e: 'portal', o });
            }
          }
          break;
        case 'coin': {
          const dx = px - (x + 0.5), dy = py - (y + 0.5);
          if (dx * dx + dy * dy < 0.8 && !s.coins.includes(o.n)) {
            s.coins.push(o.n);
            s.events.push({ e: 'coin', o });
          }
          break;
        }
      }
    }

    // --- rotation (seulement pour l'affichage)
    if (s.mode === 'cube') {
      if (!s.grounded) s.rot += s.gdir * 6.9 * dt * s.speedMul;
      else {
        const q = Math.PI / 2, tgt = Math.round(s.rot / q) * q;
        s.rot += (tgt - s.rot) * Math.min(1, dt * 28);
      }
    } else s.rot = 0;

    if (s.x >= L.endX) { s.won = true; s.events.push({ e: 'win' }); }
    return s;
  }

  const api = { P, ROWS, parseLevel, newState, cloneState, step, hgt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
