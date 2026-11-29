#!/usr/bin/env node
/* Vérifie que chaque niveau peut être terminé.
   Recherche en largeur sur les appuis (appuyé / relâché), avec une décision
   toutes les `pas` images à 60 i/s. Avec un pas plus grand (ex. 3 = 50 ms),
   on s'assure qu'aucun passage ne demande une précision au pixel près.

   node saut-de-ligne/tools/verifier.js [pas=1] [id du niveau]            */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '../js/engine.js'));
const LEVELS = require(path.join(__dirname, '../js/levels.js'));

const pas = Number(process.argv[2] || 1);
const only = process.argv[3];
const STEPS = 4 * pas; // 240 Hz physique
const MAX = 4000;

function key(s) {
  const plane = s.mode === 'plane';
  return [Math.round(s.y * (plane ? 8 : 40)), Math.round(s.vy * (plane ? 0.5 : 2)), s.gdir, s.mode[0], s.speedMul, s.prevHeld ? 1 : 0,
    s.grounded ? 1 : 0, s.lastRing, s.buffer > 0 ? Math.round(s.buffer * 100) : 0].join(',');
}

let ok = true;
for (const def of LEVELS) {
  if (only && def.id !== only) continue;
  const L = E.parseLevel(def);
  let front = new Map([[key(E.newState(L)), { s: E.newState(L), path: '' }]]);
  let best = 0, frames = 0, won = null, maxFront = 0;
  const coinsSeen = new Set();
  while (front.size && !won) {
    const next = new Map();
    for (const { s, path: p } of front.values()) {
      for (const held of [false, true]) {
        const c = E.cloneState(s);
        for (let i = 0; i < STEPS && !c.dead && !c.won; i++) E.step(c, L, held);
        if (c.dead) continue;
        c.coins.forEach(n => coinsSeen.add(n));
        const np = p + (held ? '1' : '0');
        if (c.won) { won = np; break; }
        const k = key(c);
        if (!next.has(k)) next.set(k, { s: c, path: np });
      }
      if (won) break;
    }
    // garde au plus MAX états (les plus variés en hauteur) pour rester rapide
    if (next.size > MAX) {
      const arr = [...next.values()].sort((a, b) => a.s.y - b.s.y);
      const keep = new Map();
      for (let i = 0; i < MAX; i++) { const e = arr[Math.floor(i * arr.length / MAX)]; keep.set(key(e.s), e); }
      front = keep;
    } else front = next;
    maxFront = Math.max(maxFront, front.size);
    frames++;
    for (const { s } of front.values()) best = Math.max(best, s.x);
  }
  const pct = Math.min(100, (best / L.endX) * 100).toFixed(1);
  if (won && process.env.CHEMINS) {
    // suite d'appuis (1 caractère par 1/60 s) pour la rejouer dans le jeu
    const fs = require('fs');
    fs.mkdirSync(process.env.CHEMINS, { recursive: true });
    fs.writeFileSync(path.join(process.env.CHEMINS, def.id + '.txt'), won.split('').map(c => c.repeat(pas)).join(''));
  }
  if (won) {
    const presses = (won.match(/01/g) || []).length + (won[0] === '1' ? 1 : 0);
    console.log(`✔ ${def.id.padEnd(10)} ${def.name.padEnd(20)} terminé (${(L.endX / L.speed).toFixed(0)} s, ${L.width} col., ~${presses} appuis, étoiles atteignables ${coinsSeen.size}/${L.coins}, états max ${maxFront})`);
  } else {
    ok = false;
    console.log(`✘ ${def.id.padEnd(10)} ${def.name.padEnd(20)} bloqué à x = ${best.toFixed(1)} (${pct} %)`);
  }
}
process.exit(ok ? 0 : 1);
