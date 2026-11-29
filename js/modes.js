/* Modes de jeu : rivaux (course), fantômes, duel, défi entre amis et défi du jour.
   Les rivaux volent avec la vraie physique du jeu, pilotés par une petite IA. */
(function (G) {
  'use strict';
  const Physics = G.Physics;
  const SAMPLE = 0.1;      // une position enregistrée toutes les 0,1 s
  const SIM_DT = 1 / 60;
  const MAX_T = 900;

  // ---------------------------------------------------------------- Hasard reproductible
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function strSeed(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ---------------------------------------------------------------- Trajectoires (fantômes)
  // trace = { t: [x, y, angle, écrasé], dt: 0,1 s }
  function newTrace() { return { pts: [], next: 0, dist: 0 }; }
  function record(tr, p, angle, boosting) {
    while (p.time >= tr.next) {
      tr.pts.push([p.x, p.y, angle, (p.crumple >= 0.95 ? 1 : 0) | (boosting ? 2 : 0)]);
      tr.next += SAMPLE;
    }
    tr.dist = Math.floor(p.maxX);
  }
  // position du fantôme au temps t (interpolée)
  function sample(tr, t) {
    const n = tr.pts.length;
    if (!n) return null;
    const f = t / SAMPLE;
    const i = Math.floor(f);
    if (i >= n - 1) { const q = tr.pts[n - 1]; return { x: q[0], y: q[1], a: q[2], c: q[3], done: true }; }
    if (i < 0) { const q = tr.pts[0]; return { x: q[0], y: q[1], a: q[2], c: q[3] }; }
    const a = tr.pts[i], b = tr.pts[i + 1], k = f - i;
    let da = b[2] - a[2];
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: a[2] + da * k, c: b[3] };
  }

  // Compression : écarts en demi-mètres sur 1 octet signé (x puis y), une position toutes les 0,3 s.
  const ENC_STEP = 3;
  const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  function encodeTrace(tr) {
    const n = tr.pts.length, last = n ? tr.pts[n - 1] : [0, 0, 0, 0];
    let px = 0, py = Math.round(n ? tr.pts[0][1] * 2 : 0);
    py = Math.max(-32768, Math.min(32767, py));
    let s = String.fromCharCode(last[3] ? 1 : 0, py & 255, (py >> 8) & 255);
    for (let i = 0; i < n; i += ENC_STEP) {
      const q = tr.pts[i];
      const dx = Math.max(-127, Math.min(127, Math.round(q[0] * 2) - px));
      const dy = Math.max(-127, Math.min(127, Math.round(q[1] * 2) - py));
      px += dx; py += dy;
      s += String.fromCharCode(dx & 255, dy & 255);
    }
    return b64(s);
  }
  function decodeTrace(str) {
    const bin = unb64(str);
    const by = i => bin.charCodeAt(i);
    const crashed = by(0) & 1;
    let py = by(1) | (by(2) << 8);
    if (py > 32767) py -= 65536;
    let px = 0;
    const raw = [];
    for (let i = 3; i + 1 < bin.length; i += 2) {
      let dx = by(i), dy = by(i + 1);
      if (dx > 127) dx -= 256; if (dy > 127) dy -= 256;
      px += dx; py += dy;
      raw.push([px / 2, py / 2]);
    }
    // on reconstruit une trace à 0,1 s (interpolation + angle d'après la pente)
    const tr = { pts: [], next: 0, dist: 0 };
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i], b = raw[Math.min(raw.length - 1, i + 1)];
      const moving = Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3;
      const ang = moving ? Math.atan2(b[1] - a[1], b[0] - a[0]) : (tr.pts.length ? tr.pts[tr.pts.length - 1][2] * 0.5 : 0);
      const steps = i === raw.length - 1 ? 1 : ENC_STEP;
      for (let k = 0; k < steps; k++) {
        const f = k / ENC_STEP;
        tr.pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, ang, 0]);
      }
    }
    if (crashed && tr.pts.length) tr.pts[tr.pts.length - 1][3] = 1;
    tr.dist = raw.length ? Math.floor(raw[raw.length - 1][0]) : 0;
    return tr;
  }

  // ---------------------------------------------------------------- IA des rivaux
  function pilot(p, s, ai) {
    const sp = Math.hypot(p.vx, p.vy), alt = p.y - Physics.ground(p.x);
    const vc = s.vCruise;
    const input = { boost: p.fuel > 0 && (sp < vc * ai.boostAt || alt < 10), glide: false };
    ai.cool -= SIM_DT;
    if (ai.cool <= 0 && (p.state === 'flying' || p.state === 'sliding')) {
      for (const a of s.actives) {
        if (!(p.uses[a.id] > 0)) continue;
        const id = a.id;
        const want =
          id === 'relaunch' ? (p.state === 'sliding' || (alt < 9 && sp < vc * 1.3)) :
          p.state !== 'flying' ? false :
          id === 'updraft' || id === 'flap' ? alt < 9 :
          id === 'nitro' || id === 'comet' ? sp < vc * 1.15 && alt < 25 :
          id === 'glider' || id === 'hyperglide' ? alt < 14 :
          id === 'shield' ? alt < 12 : false;
        if (want && Physics.useSkill(p, s, id)) { ai.cool = 1.3; break; }
      }
    }
    return input;
  }

  // Simule un vol complet (ou en partie : job.run(budget)). cdMult règle le niveau du rival.
  function rivalJob(stats, seed, cdMult) {
    const r = rng(seed);
    const s = Object.assign({}, stats, { cd: stats.cd * cdMult });
    const p = Physics.newPlane(s);
    const ai = { cool: 0.8, boostAt: 1.25 + r() * 0.4 };
    Physics.launch(p, s, 0.42 + r() * 0.16, 0.92 + r() * 0.08);
    const tr = newTrace();
    const ev = [];
    const job = {
      trace: tr, done: false,
      run(steps) {
        for (let k = 0; k < steps && !job.done; k++) {
          const input = pilot(p, s, ai);
          ev.length = 0;
          Physics.step(p, s, SIM_DT, input, ev);
          const ang = p.state === 'flying' ? Math.atan2(p.vy + (p.liftRate || 0) * 0.5, p.vx) : 0;
          record(tr, p, ang, p.boosting);
          if (p.state === 'stopped' || p.time > MAX_T) { job.done = true; record(tr, p, 0); tr.dist = Math.floor(p.maxX); }
        }
        return job.done;
      },
    };
    return job;
  }

  // Prépare plusieurs rivaux visant chacun une distance : on règle leur finesse en 3 essais.
  // Renvoie un « chantier » à faire avancer par petits bouts (pour ne pas figer l'écran).
  function rivalsJob(stats, targets, seed) {
    const out = targets.map((T, i) => ({ T, seed: (seed + i * 7919) >>> 0, tries: [], job: null, best: null }));
    let idx = 0;
    const J = {
      rivals: out, done: false,
      run(steps) {
        while (steps > 0 && !J.done) {
          const R = out[idx];
          if (!R.job) {
            // prochaine finesse à essayer (méthode de la sécante sur log(distance))
            let m = 1;
            const t = R.tries;
            if (t.length === 1) m = Math.max(0.3, Math.min(40, Math.pow(t[0].d / R.T, 1.15)));
            else if (t.length >= 2) {
              const [a, b] = t.slice(-2);
              const la = Math.log(a.d), lb = Math.log(b.d), lT = Math.log(R.T);
              const ka = Math.log(a.m), kb = Math.log(b.m);
              m = Math.abs(lb - la) < 1e-3 ? b.m : Math.exp(kb + (lT - lb) * (kb - ka) / (lb - la));
              m = Math.max(0.3, Math.min(40, m));
            }
            R.job = rivalJob(stats, R.seed, m); R.job.m = m;
          }
          const chunk = Math.min(steps, 3000);
          steps -= chunk;
          if (R.job.run(chunk)) {
            const d = Math.max(1, R.job.trace.dist);
            R.tries.push({ m: R.job.m, d, trace: R.job.trace });
            const err = Math.abs(d - R.T) / R.T;
            if (!R.best || err < R.best.err) R.best = { err, trace: R.job.trace, m: R.job.m };
            R.job = null;
            if (err < 0.05 || R.tries.length >= 5) { idx++; if (idx >= out.length) J.done = true; }
          }
        }
        return J.done;
      },
    };
    return J;
  }

  // ---------------------------------------------------------------- Course
  const LEAGUES = [
    { id: 'bronze', name: 'Bronze', icon: '🥉', f: [0.35, 0.5, 0.62], gems: 1 },
    { id: 'argent', name: 'Argent', icon: '🥈', f: [0.5, 0.66, 0.8], gems: 2 },
    { id: 'or', name: 'Or', icon: '🥇', f: [0.66, 0.82, 0.97], gems: 3 },
    { id: 'champion', name: 'Champion', icon: '🏆', f: [0.8, 0.98, 1.12], gems: 5 },
  ];
  const NAMES = ['Léa', 'Hugo', 'Inès', 'Noah', 'Jade', 'Malo', 'Zoé', 'Tom', 'Lina', 'Sacha', 'Nina', 'Théo', 'Rose', 'Eliott', 'Maya', 'Gabin', 'Alba', 'Nael'];
  const RIVAL_INK = ['#e2545e', '#3d8ff0', '#2fa86b', '#b46cff'];

  function rivalLooks(seed) {
    const r = rng(seed ^ 0x51ed), P = G.Planes;
    const names = NAMES.slice();
    const models = P.MODELS.filter(m => !m.prop || true);
    const colors = P.COLORS.filter(c => !/^(stained|chameleon)$/.test(c.main));
    const out = [];
    for (let i = 0; i < 3; i++) {
      const name = names.splice(Math.floor(r() * names.length), 1)[0];
      out.push({
        name, ink: RIVAL_INK[i],
        look: {
          model: models[Math.floor(r() * models.length)], color: colors[Math.floor(r() * colors.length)],
          pattern: P.PATTERNS[0], trail: P.TRAILS[0], decal: P.DECALS[0], effect: P.EFFECTS[0],
        },
      });
    }
    return out;
  }

  // distance de référence pour régler les rivaux : ton record sur la carte (au moins 250 m)
  function raceTargets(best, league) {
    const ref = Math.max(250, best || 0);
    return LEAGUES.find(l => l.id === league).f.map(f => Math.round(ref * f));
  }

  // ---------------------------------------------------------------- Défi du jour
  const MODIFIERS = [
    { id: 'lune', name: 'Gravité lunaire', icon: '🌙', desc: 'La gravité est réduite de 40 %.', f: 1.6, apply: s => { s.gravity *= 0.6; } },
    { id: 'sansboost', name: 'Sans moteur', icon: '🚫', desc: 'Pas de boost : seulement ton lancer et les bonus.', f: 0.55, apply: s => { s.tank = 0; s.regen = 0; } },
    { id: 'ventarriere', name: 'Vent arrière', icon: '🍃', desc: 'Le vent te pousse au lieu de te freiner.', f: 1.35, apply: s => { s.headwind = -0.6; } },
    { id: 'verre', name: 'Avion de verre', icon: '🥂', desc: 'Le moindre choc écrase l\'avion. Pas de rebond.', f: 0.8, apply: s => { s.toughness = 0.35; s.bounces = 0; s.phoenix = 0; } },
    { id: 'pluie', name: 'Pluie de bonus', icon: '🎁', desc: 'Deux fois plus de bonus dans le ciel.', f: 1.3, apply: s => { s.density *= 2; } },
    { id: 'pieges', name: 'Jour de tempête', icon: '🌪️', desc: 'Pièges deux fois plus nombreux.', f: 0.8, apply: s => { s.hazardMult = 2; } },
    { id: 'nu', name: 'Sans compétences', icon: '🎒', desc: 'Tes compétences restent au hangar.', f: 0.65, apply: s => { s.actives = []; s.bounces = 0; s.phoenix = 0; s.regen = 0; } },
    { id: 'lourd', name: 'Papier mouillé', icon: '💧', desc: 'Gravité +30 %, mais les pièces valent double.', f: 0.7, apply: s => { s.gravity *= 1.3; s.coinValue = (s.coinValue || 1) * 2; } },
    { id: 'turbo', name: 'Turbo', icon: '⚡', desc: 'Réservoir doublé, poussée +30 %.', f: 1.3, apply: s => { s.tank *= 2; s.thrust *= 1.3; } },
  ];

  function todayStr(d) {
    d = d || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Le défi du jour : même carte, même graine et même règle spéciale pour la journée.
  function dailyFor(save, date) {
    const unlocked = G.Maps.MAPS.filter(m => G.Maps.isUnlocked(save, m.id));
    const r = rng(strSeed('jour-' + date));
    const map = unlocked[Math.floor(r() * unlocked.length)];
    const mod = MODIFIERS[Math.floor(r() * MODIFIERS.length)];
    const seed = Math.floor(r() * 1e9);
    const best = (save.maps[map.id] && save.maps[map.id].best) || 0;
    const ref = Math.max(300, best * mod.f);
    const round10 = v => Math.max(50, Math.round(v / 10) * 10);
    return { date, map: map.id, mod: mod.id, seed, targets: [round10(ref * 0.45), round10(ref * 0.7), round10(ref * 0.95)], best: 0, claimed: 0 };
  }
  const DAILY_GEMS = [2, 3, 5];

  // ---------------------------------------------------------------- Défi entre amis (code / lien)
  function encodeChallenge(c) {
    const head = [1, c.map, c.seed, c.dist, (c.name || '').replace(/[|]/g, '').slice(0, 16), c.mod || ''].join('|');
    return b64(unescape(encodeURIComponent(head))) + '.' + (c.ghost || '');
  }
  function decodeChallenge(code) {
    code = (code || '').trim();
    const m = code.match(/defi=([^&\s]+)/);
    if (m) code = decodeURIComponent(m[1]);
    const [h, ghost] = code.split('.');
    const head = decodeURIComponent(escape(unb64(h)));
    const [v, map, seed, dist, name, mod] = head.split('|');
    if (v !== '1' || !G.Maps.MAPS.some(x => x.id === map)) throw new Error('Code invalide');
    return { map, seed: +seed >>> 0, dist: +dist || 0, name: name || 'Ton ami', mod: mod || '', ghost: ghost || '', trace: ghost ? decodeTrace(ghost) : null };
  }

  G.Modes = {
    rng, strSeed, newTrace, record, sample, encodeTrace, decodeTrace,
    rivalJob, rivalsJob, rivalLooks, raceTargets, LEAGUES,
    MODIFIERS, todayStr, dailyFor, DAILY_GEMS,
    encodeChallenge, decodeChallenge,
  };
})(typeof window !== 'undefined' ? window : globalThis);
