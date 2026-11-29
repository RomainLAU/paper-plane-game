/* Défis : objectifs à trois paliers (bronze, argent, or), qui rapportent des diamants
   et des apparences exclusives. Et la « classe supérieure » (on recommence avec un bonus permanent). */
(function (G) {
  'use strict';

  // kind : 'best' = meilleur résultat sur un vol ; 'sum' = cumul sur tous les vols ; 'state' = lu dans la sauvegarde
  const CH = [
    { id: 'far', icon: '🛫', name: 'Grand voyageur', desc: n => `Parcourir ${km(n)} en un seul vol`, kind: 'best', tiers: [2000, 5000, 10000], unit: 'm', v: r => r.dist },
    { id: 'alt', icon: '🏔️', name: 'Haute voltige', desc: n => `Monter à ${n} m au-dessus du sol`, kind: 'best', tiers: [150, 300, 500], unit: 'm', v: r => r.maxAlt },
    { id: 'speed', icon: '💨', name: 'Mur du son', desc: n => `Atteindre ${n} km/h`, kind: 'best', tiers: [200, 300, 400], unit: 'km/h', v: r => r.maxKmh },
    { id: 'flighttime', icon: '⏱️', name: 'Endurance', desc: n => `Rester en l'air ${n / 60} min d'affilée`, kind: 'best', tiers: [60, 180, 360], unit: 's', v: r => r.airTime },
    { id: 'stars', icon: '⭐', name: "Pluie d'étoiles", desc: n => `Attraper ${n} étoiles en un vol`, kind: 'best', tiers: [3, 6, 10], v: r => r.got.star || 0 },
    { id: 'birds', icon: '🐦', name: 'Ami des oiseaux', desc: n => `Traverser ${n} oiseaux en un vol`, kind: 'best', tiers: [15, 40, 80], v: r => r.got.bird || 0 },
    { id: 'jets', icon: '🌀', name: 'Surfeur des vents', desc: n => `Prendre ${n} courants-jets en un vol`, kind: 'best', tiers: [2, 5, 9], v: r => r.got.jet || 0 },
    { id: 'coins', icon: '🪙', name: 'Tirelire', desc: n => `Ramasser ${n} pièces en un vol`, kind: 'best', tiers: [40, 120, 250], v: r => r.got.coin || 0 },
    { id: 'gems', icon: '💎', name: 'Chercheur de trésor', desc: n => `Attraper ${n} diamants en un vol`, kind: 'best', tiers: [2, 4, 7], v: r => r.got.diamond || 0 },
    { id: 'skim', icon: '🌾', name: 'Rase-mottes', desc: n => `Voler ${n} m à moins de 4 m du sol en un vol`, kind: 'best', tiers: [200, 500, 1000], unit: 'm', v: r => r.skim },
    { id: 'noboost', icon: '🕊️', name: 'Pur planeur', desc: n => `Parcourir ${km(n)} sans jamais booster`, kind: 'best', tiers: [500, 1500, 3000], unit: 'm', v: r => (r.boostTime > 0 ? 0 : r.dist) },
    { id: 'noskill', icon: '🎒', name: "À l'ancienne", desc: n => `Parcourir ${km(n)} sans compétence active`, kind: 'best', tiers: [800, 2000, 4000], unit: 'm', v: r => (r.skillUses > 0 ? 0 : r.dist) },
    { id: 'bounces', icon: '🏀', name: 'Ricochets', desc: n => `Rebondir ${n} fois en un vol`, kind: 'best', tiers: [2, 4, 6], v: r => r.bounces },
    { id: 'total', icon: '🌍', name: 'Tour du monde', desc: n => `Parcourir ${km(n)} au total`, kind: 'sum', tiers: [50000, 200000, 1000000], unit: 'm', v: r => r.dist },
    { id: 'crash', icon: '💥', name: 'Crash test', desc: n => `Écraser ton avion ${n} fois`, kind: 'sum', tiers: [10, 50, 150], v: r => (r.crashed ? 1 : 0) },
    { id: 'maps', icon: '🗺️', name: 'Explorateur', desc: n => `Ouvrir ${n} cartes`, kind: 'state', tiers: [4, 7, 10], v: (r, d) => G.Maps.MAPS.filter(m => G.Maps.isUnlocked(d, m.id)).length },
    { id: 'mapsfar', icon: '🧭', name: 'Globe-trotteur', desc: n => `Faire 1 km sur ${n} cartes différentes`, kind: 'state', tiers: [3, 6, 10], v: (r, d) => G.Maps.MAPS.filter(m => (d.maps[m.id] || {}).best >= 1000).length },
    { id: 'moonfar', icon: '🌙', name: 'Premier pas', desc: n => `Parcourir ${km(n)} sur la Lune`, kind: 'state', tiers: [500, 2000, 5000], unit: 'm', v: (r, d) => (d.maps.moon || {}).best || 0 },
    { id: 'race', icon: '🏁', name: 'Pilote de course', desc: n => `Gagner ${n} course${n > 1 ? 's' : ''}`, kind: 'state', tiers: [1, 10, 30], v: (r, d) => c(d).raceWins },
    { id: 'champion', icon: '🏆', name: 'Champion', desc: n => `Gagner la ligue Champion sur ${n} carte${n > 1 ? 's' : ''}`, kind: 'state', tiers: [1, 4, 10], v: (r, d) => Object.values(d.race || {}).filter(x => x >= 4).length },
    { id: 'daily', icon: '📅', name: 'Assidu', desc: n => `Réussir ${n} défis du jour`, kind: 'state', tiers: [3, 10, 30], v: (r, d) => c(d).dailyDone },
    { id: 'streak', icon: '🔥', name: 'Série', desc: n => `Réussir le défi du jour ${n} jours d'affilée`, kind: 'state', tiers: [3, 7, 15], v: (r, d) => c(d).bestStreak },
    { id: 'ghost', icon: '👻', name: 'Plus fort que soi', desc: n => `Battre ton fantôme ${n} fois`, kind: 'state', tiers: [3, 15, 40], v: (r, d) => c(d).ghostWins },
    { id: 'friend', icon: '🤝', name: 'Défis entre amis', desc: n => `Battre ${n} défi${n > 1 ? 's' : ''} d'amis`, kind: 'state', tiers: [1, 5, 15], v: (r, d) => c(d).friendWins },
    { id: 'duel', icon: '🎲', name: 'Duelliste', desc: n => `Jouer ${n} duel${n > 1 ? 's' : ''} à deux`, kind: 'state', tiers: [1, 5, 20], v: (r, d) => c(d).duels },
    { id: 'prestige', icon: '🎓', name: 'Bon élève', desc: n => `Passer ${n} fois en classe supérieure`, kind: 'state', tiers: [1, 3, 6], v: (r, d) => d.prestige || 0 },
  ];
  const TIER_GEMS = [2, 4, 8];
  const TIER_NAMES = ['bronze', 'argent', 'or'];
  function km(n) { return n >= 1000 ? `${(n / 1000).toLocaleString('fr-FR')} km` : `${n} m`; }
  function c(d) { return d.counters || (d.counters = {}); }
  function counters(d) {
    const o = c(d);
    for (const k of ['raceWins', 'dailyDone', 'streak', 'bestStreak', 'ghostWins', 'friendWins', 'duels']) o[k] = o[k] || 0;
    return o;
  }

  function state(d) { return d.ch || (d.ch = { p: {}, t: {} }); }

  // Met à jour les défis après un vol (run peut être null : on relit juste la sauvegarde).
  // Renvoie la liste des paliers franchis : { ch, tier, gems, rewards }
  function update(d, run) {
    counters(d);
    const st = state(d), done = [];
    for (const ch of CH) {
      let val = st.p[ch.id] || 0;
      if (ch.kind === 'state') val = ch.v(run, d) || 0;
      else if (run) {
        const v = ch.v(run, d) || 0;
        val = ch.kind === 'sum' ? val + v : Math.max(val, v);
      }
      st.p[ch.id] = val;
      let t = st.t[ch.id] || 0;
      while (t < 3 && val >= ch.tiers[t]) {
        t++;
        const gems = TIER_GEMS[t - 1];
        d.diamonds = (d.diamonds || 0) + gems;
        const rewards = t === 3 ? G.Planes.rewardsOf(ch.id) : [];
        if (rewards.length) d.plane.owned = (d.plane.owned || []).concat(rewards.map(x => x.item.id).filter(id => !(d.plane.owned || []).includes(id)));
        done.push({ ch, tier: t, gems, rewards });
      }
      st.t[ch.id] = t;
    }
    return done;
  }

  // Les apparences exclusives tombent au palier or ; on les annonce dans la fiche du défi
  function rewardText(ch) {
    const r = G.Planes.rewardsOf(ch.id);
    return r.length ? r.map(x => x.item.name).join(', ') : '';
  }

  // ---------------------------------------------------------------- Classe supérieure
  const CLASSES = ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2de', '1re', 'Terminale', 'Licence', 'Master', 'Doctorat'];
  function className(n) { return CLASSES[Math.min(n, CLASSES.length - 1)] + (n >= CLASSES.length ? ` +${n - CLASSES.length + 1}` : ''); }
  // bonus permanent par classe : +25 % d'argent, +10 % d'XP, +5 % de chances de diamant
  function prestigeBonus(n) { return { money: 1 + 0.25 * n, xp: 1 + 0.1 * n, gems: 1 + 0.05 * n }; }
  function canPrestige(d) {
    return G.Data.UPGRADES.every(u => (d.upgrades[u.id] || 0) >= u.max);
  }
  function doPrestige(d) {
    if (!canPrestige(d)) return false;
    d.prestige = (d.prestige || 0) + 1;
    d.upgrades = {};
    d.money = 0;
    return true;
  }

  G.Challenges = { CH, TIER_GEMS, TIER_NAMES, update, rewardText, counters, state, km, CLASSES, className, prestigeBonus, canPrestige, doPrestige };
})(typeof window !== 'undefined' ? window : globalThis);
