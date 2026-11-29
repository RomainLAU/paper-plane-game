/* Données du jeu : améliorations, compétences, progression, calcul des statistiques */
(function (G) {
  'use strict';

  const GRAVITY = 9.81;
  const BASE_CL = 0.05;     // coefficient de portance (par v²)
  const BASE_CD = 0.0143;   // coefficient de traînée (par v²) -> finesse de base ≈ 3.5

  // ---------------------------------------------------------------- Améliorations (argent)
  const UPGRADES = [
    { id: 'launch', icon: '💪', name: 'Lancer puissant', desc: 'Lance plus fort',
      max: 15, base: 15, growth: 1.42, value: l => 13 + 2.2 * l, stat: 'Vitesse de lancer', fmt: v => `${v.toFixed(0)} m/s` },
    { id: 'height', icon: '🗼', name: 'Tremplin', desc: 'Lance de plus haut',
      max: 12, base: 22, growth: 1.5, value: l => 6 + 3 * l, stat: 'Hauteur', fmt: v => `${v} m` },
    { id: 'wings', icon: '🕊️', name: 'Ailes planeuses', desc: 'Garde mieux sa hauteur',
      max: 15, base: 25, growth: 1.45, value: l => 1 + 0.1 * l, stat: 'Finesse', fmt: v => `×${v.toFixed(1).replace('.', ',')}` },
    { id: 'aero', icon: '📐', name: 'Pliage aérodynamique', desc: "Moins de frottements, vole plus vite",
      max: 12, base: 30, growth: 1.5, value: l => 1 + 0.08 * l, stat: 'Vitesse de croisière', fmt: v => `×${Math.sqrt(v).toFixed(2).replace('.', ',')}` },
    { id: 'tank', icon: '🛢️', name: 'Réservoir', desc: 'Plus de boost en stock',
      max: 10, base: 35, growth: 1.5, value: l => 1.2 + 0.35 * l, stat: 'Boost', fmt: v => `${v.toFixed(1).replace('.', ',')} s` },
    { id: 'thrust', icon: '🚀', name: 'Turbine', desc: 'Boost plus puissant',
      max: 10, base: 40, growth: 1.5, value: l => 9 + 1.6 * l, stat: 'Poussée', fmt: v => `${v.toFixed(0)}` },
    { id: 'magnet', icon: '🧲', name: 'Aimant', desc: 'Attire les bonus proches',
      max: 8, base: 50, growth: 1.6, value: l => 1.5 + 1 * l, stat: 'Rayon', fmt: v => `${v.toFixed(1).replace('.', ',')} m` },
    { id: 'bonus', icon: '✨', name: 'Bonus renforcés', desc: 'Bonus ramassés plus efficaces',
      max: 10, base: 45, growth: 1.55, value: l => 1 + 0.1 * l, stat: 'Effet', fmt: v => `×${v.toFixed(1).replace('.', ',')}` },
    { id: 'money', icon: '💰', name: 'Prime au mètre', desc: "Plus d'argent par mètre",
      max: 15, base: 60, growth: 1.5, value: l => 1 + 0.1 * l, stat: 'Gains', fmt: v => `×${v.toFixed(1).replace('.', ',')}` },
  ];

  function upgradeCost(up, level) {
    return Math.round(up.base * Math.pow(up.growth, level));
  }

  // ---------------------------------------------------------------- Compétences (XP / niveaux)
  // Chaque compétence a 5 niveaux. Coût en points : niveau 1 = 1 point, … niveau 5 = 5 points.
  // Les niveaux 4 et 5 (maîtrise) demandent en plus d'avoir atteint les niveaux de joueur 25 et 40.
  // v : valeurs par niveau de compétence (indice 0 = non équipée).
  const MASTERY = { 4: 25, 5: 40 };
  const pct = x => `${x}%`;
  const SKILLS = [
    { id: 'bounce', type: 'passive', icon: '🏀', name: 'Rebond', req: 2,
      v: { keep: [0, 0.6, 0.7, 0.8, 0.85, 0.9] },
      desc: (l, v) => `Rebondit ${l} fois sur le sol (${Math.round(v.keep[l] * 100)}% de la vitesse conservée)` },
    { id: 'relaunch', type: 'active', icon: '🔁', name: 'Second lancer', req: 2,
      v: { uses: [0, 1, 1, 2, 2, 3], k: [0, 0.8, 1, 1.1, 1.2, 1.3], vc: [0, 1.6, 1.8, 2, 2.2, 2.5] },
      desc: (l, v) => `Relance l'avion avec un grand regain de vitesse, même au sol (puissance ${'★'.repeat(l)}, ${v.uses[l]}× par vol)` },
    { id: 'feather', type: 'passive', icon: '🪶', name: 'Plume', req: 3,
      v: { g: [0, 8, 14, 20, 25, 30] },
      desc: (l, v) => `Gravité réduite de ${pct(v.g[l])}` },
    { id: 'sturdy', type: 'passive', icon: '🧱', name: 'Origami renforcé', req: 3,
      v: { t: [0, 30, 60, 100, 140, 200] },
      desc: (l, v) => `L'avion encaisse ${pct(v.t[l])} de choc en plus avant de se plier ou de s'écraser` },
    { id: 'updraft', type: 'active', icon: '🌪️', name: 'Ascension', req: 4,
      v: { uses: [0, 1, 2, 3, 4, 5] },
      desc: (l, v) => `Un courant d'air te fait monter d'environ 22 m sans perdre de vitesse (${v.uses[l]}× par vol)` },
    { id: 'scholar', type: 'passive', icon: '📚', name: 'Érudit', req: 4,
      v: { xp: [0, 20, 40, 60, 80, 100] },
      desc: (l, v) => `+${pct(v.xp[l])} d'XP gagnée` },
    { id: 'slide', type: 'passive', icon: '🛷', name: 'Glissade', req: 4,
      v: { f: [0, 30, 50, 70, 80, 88] },
      desc: (l, v) => `Après l'atterrissage, l'avion glisse plus loin (frottement -${pct(v.f[l])})` },
    { id: 'supermagnet', type: 'passive', icon: '🌀', name: 'Super aimant', req: 5,
      v: { m: [1, 2, 3, 4, 5, 6] },
      desc: (l, v) => `Rayon de l'aimant ×${v.m[l]}` },
    { id: 'fortune', type: 'passive', icon: '💰', name: 'Fortune', req: 5,
      v: { money: [0, 15, 30, 45, 60, 75] },
      desc: (l, v) => `+${pct(v.money[l])} d'argent gagné` },
    { id: 'flap', type: 'active', icon: '🦅', name: "Battement d'ailes", req: 5,
      v: { uses: [0, 3, 4, 5, 6, 8] },
      desc: (l, v) => `Un coup d'ailes qui fait remonter un peu et redonne de la vitesse (${v.uses[l]}× par vol)` },
    { id: 'nitro', type: 'active', icon: '⚡', name: 'Nitro', req: 6,
      v: { uses: [0, 1, 1, 2, 2, 3], t: [0, 2, 3, 3, 3.5, 4] },
      desc: (l, v) => `Super boost gratuit pendant ${String(v.t[l]).replace('.', ',')} s (${v.uses[l]}× par vol)` },
    { id: 'tailwind', type: 'passive', icon: '🍃', name: 'Vent arrière', req: 6,
      v: { w: [0, 30, 60, 90, 95, 100] },
      desc: (l, v) => `Le vent de face, le sable et le blizzard te freinent ${pct(v.w[l])} moins` },
    { id: 'regen', type: 'passive', icon: '♻️', name: 'Recharge', req: 7,
      v: { rate: [0, 0.2, 0.25, 0.3, 0.35, 0.4], budget: [0, 1, 2, 3, 4, 5] },
      desc: (l, v) => `Après 1,5 s sans booster, le boost se recharge doucement : jusqu'à ${v.budget[l]} s récupérées par vol` },
    { id: 'luck', type: 'passive', icon: '🍀', name: 'Chance', req: 8,
      v: { d: [0, 30, 60, 100, 130, 160] },
      desc: (l, v) => `+${pct(v.d[l])} de bonus sur la carte` },
    { id: 'shield', type: 'active', icon: '🛡️', name: 'Bouclier de papier', req: 9,
      v: { uses: [0, 1, 1, 1, 2, 2], t: [0, 6, 8, 10, 12, 15] },
      desc: (l, v) => `Pendant ${v.t[l]} s, les oiseaux, nuages, rafales et tempêtes ne te font plus rien (${v.uses[l]}× par vol)` },
    { id: 'glider', type: 'active', icon: '🛩️', name: 'Vol plané', req: 10,
      v: { uses: [0, 1, 1, 1, 2, 2], t: [0, 3, 4.5, 6, 7.5, 9] },
      desc: (l, v) => `L'avion ne perd plus d'altitude pendant ${String(v.t[l]).replace('.', ',')} s (${v.uses[l]}× par vol)` },
    { id: 'treasure', type: 'passive', icon: '🗝️', name: 'Chasseur de trésor', req: 11,
      v: { d: [0, 50, 100, 150, 200, 300] },
      desc: (l, v) => `${pct(v.d[l])} de diamants en plus dans le ciel` },
    // ---- compétences de haut niveau : des objectifs lointains
    { id: 'midas', type: 'passive', icon: '👑', name: 'Toucher de Midas', req: 15,
      v: { coin: [1, 1.5, 2, 2.5, 3, 4], gem: [0, 2, 3, 4, 5, 7] },
      desc: (l, v) => `Les pièces valent ×${String(v.coin[l]).replace('.', ',')} et chacune a ${v.gem[l]}% de chances d'être un diamant` },
    { id: 'windmaster', type: 'passive', icon: '🌬️', name: 'Maître des vents', req: 18,
      v: { w: [1, 1.3, 1.6, 1.9, 2.2, 2.5] },
      desc: (l, v) => `Courants-jets, rafales, thermiques et ascendances ${Math.round((v.w[l] - 1) * 100)}% plus forts` },
    { id: 'phoenix', type: 'passive', icon: '🌅', name: 'Renaissance', req: 22,
      v: { n: [0, 1, 1, 1, 2, 2], vc: [0, 1.5, 1.8, 2.1, 2.4, 2.8] },
      desc: (l, v) => `Au premier contact qui devrait finir le vol (sol, eau, lave ou choc), l'avion renaît et repart (${v.n[l]}× par vol, élan ${'★'.repeat(l)})` },
    { id: 'hyperglide', type: 'active', icon: '🪁', name: 'Hyper-planeur', req: 26,
      v: { uses: [0, 1, 1, 1, 2, 2], t: [0, 5, 6, 7, 8, 10] },
      desc: (l, v) => `Pendant ${v.t[l]} s, l'avion plane deux fois et demie mieux (${v.uses[l]}× par vol)` },
    { id: 'slowmo', type: 'active', icon: '⏳', name: 'Ralenti', req: 30,
      v: { uses: [0, 1, 1, 2, 2, 3], t: [0, 3, 4, 5, 6, 7] },
      desc: (l, v) => `Le temps ralentit pendant ${v.t[l]} s pour viser un bonus ou éviter un obstacle (${v.uses[l]}× par vol)` },
    { id: 'comet', type: 'active', icon: '☄️', name: 'Comète', req: 35,
      v: { uses: [0, 1, 1, 1, 2, 2], t: [0, 2, 2.5, 3, 3.5, 4] },
      desc: (l, v) => `Fonce comme une comète pendant ${String(v.t[l]).replace('.', ',')} s, sans craindre ni pièges ni chocs (${v.uses[l]}× par vol)` },
    { id: 'legend', type: 'passive', icon: '🌟', name: 'Légende', req: 45,
      v: { extra: [0, 1, 1, 2, 2, 3], gain: [0, 5, 10, 15, 20, 25] },
      desc: (l, v) => `+${v.extra[l]} utilisation${v.extra[l] > 1 ? 's' : ''} pour chaque compétence active et +${pct(v.gain[l])} d'argent et d'XP` },
  ];
  // anciennes définitions : uses(l) et desc(l) à partir de v
  for (const sk of SKILLS) {
    const d = sk.desc;
    sk.desc = l => d(l, sk.v);
    if (sk.v.uses) sk.uses = l => sk.v.uses[l];
  }
  const SKILL_MAX = 5;
  const SLOT_LEVELS = [2, 6, 12, 20, 35]; // niveau requis pour chaque emplacement
  // niveau de joueur nécessaire pour monter une compétence au niveau n
  function skillLevelReq(sk, n) { return Math.max(sk.req, MASTERY[n] || 0); }

  function skillCost(nextLevel) { return nextLevel; }

  // ---------------------------------------------------------------- XP / niveaux
  function xpForNext(level) { return Math.round(80 * Math.pow(level, 1.5)); }
  function levelInfo(totalXp) {
    let level = 1, rest = totalXp;
    while (rest >= xpForNext(level)) { rest -= xpForNext(level); level++; }
    return { level, current: rest, needed: xpForNext(level) };
  }
  // points de compétence gagnés : 1 par niveau, puis 2 par niveau au-delà du niveau 20
  function totalPoints(level) { return level - 1 + Math.max(0, level - 20); }
  function spentSkillPoints(skills) {
    let s = 0;
    for (const id in skills) { const l = skills[id] || 0; s += (l * (l + 1)) / 2; }
    return s;
  }
  function unlockedSlots(level) { return SLOT_LEVELS.filter(l => level >= l).length; }

  // ---------------------------------------------------------------- Statistiques effectives
  function computeStats(save) {
    const u = id => save.upgrades[id] || 0;
    const upVal = id => UPGRADES.find(x => x.id === id).value(u(id));
    const level = levelInfo(save.xp).level;
    const nSlots = unlockedSlots(level);
    const equipped = save.slots.slice(0, nSlots).filter(Boolean);
    const sk = id => (equipped.includes(id) ? (save.skills[id] || 0) : 0);

    // Ailes : meilleure finesse (moins de traînée). Pliage : vitesse de croisière plus élevée.
    const aero = upVal('aero');
    const cl = BASE_CL / aero;
    const cd = BASE_CD / upVal('wings') / (1 + (aero - 1) * 1.25);
    const launchSpeed = upVal('launch');
    const launchHeight = upVal('height');
    const bonus = upVal('bonus');

    const V = (id, key) => { const def = SKILLS.find(x => x.id === id); return def.v[key][sk(id)]; };
    const legendGain = 1 + V('legend', 'gain') / 100;
    const s = {
      cl, cd,
      vCruise: Math.sqrt(GRAVITY / cl),
      vStall: 0.55 * Math.sqrt(GRAVITY / cl),
      liftMax: 2.3 * GRAVITY,
      gravity: 1 - V('feather', 'g') / 100,
      launchSpeed, launchHeight,
      tank: upVal('tank'),
      thrust: upVal('thrust'),
      magnet: upVal('magnet') * V('supermagnet', 'm'),
      bonus,
      moneyMult: upVal('money') * (1 + V('fortune', 'money') / 100) * legendGain,
      xpMult: (1 + V('scholar', 'xp') / 100) * legendGain,
      bounces: sk('bounce'),
      bounceKeep: V('bounce', 'keep'),
      regen: V('regen', 'rate'),
      regenBudget: V('regen', 'budget'), // secondes de boost récupérables par vol
      density: 1 + V('luck', 'd') / 100,
      toughness: 1 + V('sturdy', 't') / 100,
      slideMult: 1 - V('slide', 'f') / 100,
      tailwind: V('tailwind', 'w') / 100,
      diamondMult: 1 + V('treasure', 'd') / 100,
      coinValue: V('midas', 'coin'),
      coinGem: V('midas', 'gem') / 100,
      windMult: V('windmaster', 'w'),
      phoenix: V('phoenix', 'n'),
      phoenixVc: V('phoenix', 'vc'),
      // Altitude max à laquelle on fait apparaître des bonus : dépend de l'énergie de lancer
      spawnAlt: Math.max(16, Math.min(140, launchHeight + (launchSpeed * launchSpeed) / (2 * GRAVITY) * 0.6)),
      actives: [],
      passives: [],
    };
    const extraUses = V('legend', 'extra');
    for (const id of equipped) {
      const def = SKILLS.find(x => x.id === id);
      const lvl = save.skills[id] || 0;
      if (!def || lvl <= 0) continue;
      if (def.type === 'active') s.actives.push({ id, lvl, v: def.v, icon: def.icon, name: def.name, uses: def.uses(lvl) + extraUses });
      else s.passives.push({ id, lvl, icon: def.icon, name: def.name });
    }
    // Classe supérieure : bonus permanents
    const pr = save.prestige || 0;
    if (pr > 0) { s.moneyMult *= 1 + 0.25 * pr; s.xpMult *= 1 + 0.1 * pr; s.diamondMult *= 1 + 0.05 * pr; }
    return s;
  }

  G.Data = {
    GRAVITY, UPGRADES, SKILLS, SKILL_MAX, SLOT_LEVELS, MASTERY,
    upgradeCost, skillCost, skillLevelReq, totalPoints, xpForNext, levelInfo, spentSkillPoints, unlockedSlots, computeStats,
  };
})(typeof window !== 'undefined' ? window : globalThis);
