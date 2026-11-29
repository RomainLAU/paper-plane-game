/* Interface : hangar, onglets, résultats, pause, HUD */
(function (G) {
  'use strict';
  const { Data, Save, Sfx } = G;
  const $ = id => document.getElementById(id);
  let H = {}; // callbacks fournis par main.js
  let currentTab = 'upgrades';
  let resetArmed = 0;

  function fmt(n) {
    n = Math.floor(n);
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' M';
    if (n >= 1e5) return Math.round(n / 1e3) + ' k';
    return n.toLocaleString('fr-FR');
  }

  function toast(msg, ms = 2200) {
    const t = $('toast');
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), ms);
  }

  function vibrate(ms) {
    if (Save.data.settings.vibration && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
  }

  // ---------------------------------------------------------------- Hangar
  function renderProfile() {
    const d = Save.data;
    const li = Data.levelInfo(d.xp);
    const points = Data.totalPoints(li.level) - Data.spentSkillPoints(d.skills);
    $('m-level').textContent = li.level;
    $('m-xp-text').textContent = `${fmt(li.current)} / ${fmt(li.needed)} XP`;
    $('m-xp-bar').style.width = `${(li.current / li.needed) * 100}%`;
    $('m-money').textContent = `${fmt(d.money)} $`;
    $('m-points').textContent = points;
    $('m-diamonds').textContent = `${fmt(d.diamonds || 0)} 💎`;
    const map = G.Maps.byId(d.currentMap);
    $('m-record').textContent = `${fmt((d.maps[map.id] || {}).best || 0)} m`;
    $('m-map').textContent = `${map.icon} ${map.name}`;
    $('m2-money').textContent = `${fmt(d.money)} $`;
    $('m2-points').textContent = points;
    $('m2-diamonds').textContent = `${fmt(d.diamonds || 0)} 💎`;
    $('m2-map').textContent = `${map.icon} ${map.name}`;
    $('m2-record').textContent = `record ${fmt((d.maps[map.id] || {}).best || 0)} m`;
    // Pastille sur l'onglet compétences s'il y a quelque chose à faire
    const nSlots = Data.unlockedSlots(li.level);
    const canBuy = Data.SKILLS.some(s => { const n = (d.skills[s.id] || 0) + 1; return n <= Data.SKILL_MAX && li.level >= Data.skillLevelReq(s, n) && points >= Data.skillCost(n); });
    const freeSlot = d.slots.slice(0, nSlots).some(x => !x) && Data.SKILLS.some(s => (d.skills[s.id] || 0) > 0 && !d.slots.includes(s.id));
    $('skills-dot').classList.toggle('hidden', !(canBuy || freeSlot));
    const dy = d.daily, today = G.Modes.todayStr();
    $('ch-dot').classList.toggle('hidden', !!(dy && dy.date === today && dy.claimed > 0) && !G.Challenges.canPrestige(d));
    $('m-class').textContent = d.prestige ? G.Challenges.className(d.prestige) : '';
    const seen = d.plane.seenLevel || 1;
    $('plane-dot').classList.toggle('hidden', !(li.level > seen && G.Planes.unlocksBetween(seen, li.level).length));
  }

  function ticks(level, max) {
    let t = '';
    for (let k = 1; k <= max; k++) t += `<i class="${k <= level ? 'on' : ''}"></i>`;
    return `<span class="ticks" role="img" aria-label="Niveau ${level} sur ${max}">${t}</span>`;
  }

  function renderUpgrades() {
    const d = Save.data;
    let html = '<ul class="lines two-cols">';
    for (const up of Data.UPGRADES) {
      const l = d.upgrades[up.id] || 0;
      const maxed = l >= up.max;
      const cost = Data.upgradeCost(up, l);
      const can = !maxed && d.money >= cost;
      const value = maxed
        ? `${up.stat} <b>${up.fmt(up.value(l))}</b>`
        : `${up.stat} <b>${up.fmt(up.value(l))}</b>, puis ${up.fmt(up.value(l + 1))}`;
      html += `<li class="line kind-upgrade">
        <span class="sticker" aria-hidden="true">${up.icon}</span>
        <div>
          <div class="line-name">${up.name}</div>
          <div class="line-desc">${up.desc}</div>
          <div class="line-value">${value}</div>
        </div>
        ${ticks(l, up.max)}
        ${maxed ? '<span class="price done">Au max</span>'
          : `<button class="price ${can ? 'can' : ''}" data-buy="${up.id}" aria-label="Acheter ${up.name} pour ${fmt(cost)} $">${fmt(cost)} $</button>`}
      </li>`;
    }
    html += '</ul>';
    $('tab-upgrades').innerHTML = html;
  }

  // téléphone en paysage : peu de hauteur, on resserre l'interface
  const PHONE = () => !!(G.matchMedia && G.matchMedia('(max-height: 430px)').matches);
  let skillsHelpOpen = false;
  function renderSkills() {
    const d = Save.data;
    const li = Data.levelInfo(d.xp);
    const points = Data.totalPoints(li.level) - Data.spentSkillPoints(d.skills);
    const nSlots = Data.unlockedSlots(li.level);
    const open = !PHONE() || skillsHelpOpen;
    let html = `<details class="intro help" ${open ? 'open' : ''}><summary>Il te reste <b>${points} point${points > 1 ? 's' : ''}</b><span class="how">Comment ça marche ?</span></summary>Chaque niveau gagné te donne un point, et deux points à partir du niveau 21. Dépense tes points pour débloquer ou améliorer une compétence, puis range-la dans un emplacement pour l'emporter en vol. Les niveaux 4 et 5 d'une compétence (la maîtrise) s'ouvrent aux niveaux ${Data.MASTERY[4]} et ${Data.MASTERY[5]}.</details>`;
    html += '<div class="slots" aria-label="Emplacements de compétences">';
    for (let i = 0; i < Data.SLOT_LEVELS.length; i++) {
      if (i >= nSlots) {
        html += `<div class="slot locked">au niveau ${Data.SLOT_LEVELS[i]}</div>`;
      } else if (d.slots[i]) {
        const sk = Data.SKILLS.find(x => x.id === d.slots[i]);
        html += `<button class="slot filled" data-unequip="${i}" aria-label="Retirer ${sk ? sk.name : ''}" title="Retirer">${sk ? sk.icon : '?'}<span class="x" aria-hidden="true">✕</span></button>`;
      } else {
        html += '<div class="slot"><small>libre</small></div>';
      }
    }
    html += '</div><ul class="lines two-cols">';
    for (const sk of Data.SKILLS) {
      const l = d.skills[sk.id] || 0;
      const locked = li.level < sk.req;
      const equipped = d.slots.slice(0, nSlots).includes(sk.id);
      const cost = Data.skillCost(l + 1);
      const nextReq = l < Data.SKILL_MAX ? Data.skillLevelReq(sk, l + 1) : 0;
      const canUp = !locked && l < Data.SKILL_MAX && li.level >= nextReq && points >= cost;
      let actions = '';
      if (locked) actions = `<span class="price">au niveau ${sk.req}</span>`;
      else {
        if (l < Data.SKILL_MAX && li.level < nextReq) actions += `<span class="price mastery">Maîtrise ${l + 1} au niveau ${nextReq}</span>`;
        else if (l < Data.SKILL_MAX) actions += `<button class="price ${canUp ? 'can' : ''}" data-skillup="${sk.id}">${l === 0 ? 'Débloquer' : 'Améliorer'}, ${cost} pt${cost > 1 ? 's' : ''}</button>`;
        if (l > 0) actions += equipped
          ? `<button class="price" data-unequip-id="${sk.id}">Retirer</button>`
          : `<button class="price equip" data-equip="${sk.id}">Équiper</button>`;
      }
      const shown = Math.max(1, l);
      const next = l > 0 && l < Data.SKILL_MAX ? `<div class="line-value">Niveau ${l + 1} : ${sk.desc(l + 1)}</div>` : '';
      html += `<li class="line stacked kind-${sk.type} ${locked ? 'locked' : ''}">
        <span class="sticker" aria-hidden="true">${sk.icon}</span>
        <div>
          <div class="line-name">${sk.name}<span class="line-kind">${sk.type === 'active' ? 'à déclencher' : 'toujours active'}${equipped ? ', équipée' : ''}</span></div>
          <div class="line-desc">${sk.desc(shown)}</div>
          ${next}
        </div>
        ${ticks(l, Data.SKILL_MAX)}
        <div class="line-actions">${actions}</div>
      </li>`;
    }
    html += '</ul>';
    $('tab-skills').innerHTML = html;
    const det = $('tab-skills').querySelector('details.help');
    if (det) det.addEventListener('toggle', () => { if (PHONE()) skillsHelpOpen = det.open; });
  }

  function renderOptions() {
    const d = Save.data;
    const installed = G.matchMedia && (G.matchMedia('(display-mode: standalone)').matches || G.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone);
    const note = Save.persisted || installed
      ? `<p class="paper-note ok">Ta progression est enregistrée durablement sur cet appareil.${installed ? '' : " Installer le jeu sur l'écran d'accueil la protège encore mieux."}</p>`
      : `<p class="paper-note">Ta progression est enregistrée sur cet appareil. Pour qu'elle ne soit jamais effacée, surtout sur iPhone, <b>ajoute le jeu à ton écran d'accueil</b> (Partager, puis « Sur l'écran d'accueil ») et garde ton code de sauvegarde.</p>`;
    const check = (opt, on, label) => `<button class="check" data-opt="${opt}" aria-pressed="${on}"><span class="box" aria-hidden="true"></span>${label}</button>`;
    $('tab-options').innerHTML = `<ul class="settings">
      <li class="setting"><span class="setting-name">Son</span>${check('sound', d.settings.sound, d.settings.sound ? 'Activé' : 'Coupé')}</li>
      <li class="setting"><span class="setting-name">Vibrations</span>${check('vibration', d.settings.vibration, d.settings.vibration ? 'Activées' : 'Coupées')}</li>
      <li class="setting"><span class="setting-name">Plein écran</span><button class="btn" data-opt="fullscreen">Passer en plein écran</button></li>
      <li class="setting"><span class="setting-name">Code de sauvegarde<small>Copie ce code quelque part pour retrouver ta progression sur un autre appareil.</small></span><button class="btn" data-opt="export">Afficher le code</button></li>
    </ul>
    <div id="export-box" class="box-row hidden"><textarea class="code" id="export-code" readonly aria-label="Code de sauvegarde"></textarea><button class="btn" data-opt="copy">Copier le code</button></div>
    <ul class="settings">
      <li class="setting"><span class="setting-name">Restaurer une sauvegarde<small>Colle un code pour remplacer la progression actuelle.</small></span><button class="btn" data-opt="import">Coller un code</button></li>
    </ul>
    <div id="import-box" class="box-row hidden"><textarea class="code" id="import-code" placeholder="AP1-…" aria-label="Code à restaurer"></textarea><button class="btn btn-ink" data-opt="do-import">Restaurer cette sauvegarde</button></div>
    ${note}
    <h3 class="section-title">Commandes</h3>
    <table class="controls">
      <thead><tr><th></th><th>Écran tactile</th><th>Clavier</th><th>Souris</th><th>Manette</th></tr></thead>
      <tbody>
        <tr><th>Viser</th><td>glisser vers l'arrière</td><td>flèches haut et bas, ou Z et S</td><td>glisser vers l'arrière, molette</td><td>stick gauche</td></tr>
        <tr><th>Lancer</th><td>relâcher</td><td>maintenir Espace pour doser, puis relâcher</td><td>relâcher</td><td>maintenir puis relâcher A</td></tr>
        <tr><th>Planer</th><td>maintenir le doigt</td><td>maintenir Espace ou flèche haut</td><td>maintenir le clic gauche</td><td>maintenir A</td></tr>
        <tr><th>Booster</th><td>bouton 🔥</td><td>B, Maj, flèche droite ou D</td><td>maintenir le clic droit</td><td>RT, RB ou B</td></tr>
        <tr><th>Compétences</th><td>boutons en bas à gauche</td><td>1, 2, 3, et R pour le second lancer</td><td>clic sur le bouton</td><td>X, Y et LB</td></tr>
        <tr><th>Pause</th><td>bouton en haut à gauche</td><td>Échap ou P</td><td>clic sur le bouton</td><td>Start</td></tr>
      </tbody>
    </table>
    <p class="paper-note">Au hangar : Entrée lance l'avion, les flèches gauche et droite changent d'onglet, C ouvre les cartes. M coupe le son, F passe en plein écran.</p>
    <h3 class="section-title">Bonus du ciel</h3>
    <p class="paper-note">Partout : 🔥 recharge le boost, ⚡ redonne de la vitesse, ⏫ fait monter, 💲 rapporte de l'argent. Au-dessus de 35 m, les oiseaux 🐦 te font remonter un peu. Au-dessus de 50 m, les montgolfières 🎈 te font rebondir. Au-dessus de 90 m, l'étoile ⭐ garde ton altitude et t'accélère, et les diamants 💎 valent cinq pièces. Au-dessus de 130 m, reste dans le courant-jet 🌬️ pour accélérer.</p>
    <ul class="settings">
      <li class="setting"><span class="setting-name">Ton carnet de vol<small>${d.runs} lancer${d.runs > 1 ? 's' : ''}, ${fmt(d.totalDistance)} m parcourus en tout.</small></span></li>
      <li class="setting"><span class="setting-name">Effacer la progression<small>Argent, niveaux, compétences et cartes repartent de zéro.</small></span><button class="btn btn-danger" data-opt="reset">Tout effacer</button></li>
    </ul>`;
  }

  // ---------------------------------------------------------------- Onglet Avion
  let previewRaf = 0;
  let buyArmed = null, buyArmedAt = 0;
  let previewSel = null; // élément essayé (pas encore possédé) : { kind, id }
  const lookLists = () => ({ model: G.Planes.MODELS, color: G.Planes.COLORS, pattern: G.Planes.PATTERNS, trail: G.Planes.TRAILS, decal: G.Planes.DECALS, effect: G.Planes.EFFECTS });
  const findItem = (kind, id) => lookLists()[kind].find(x => x.id === id);
  function renderPlane() {
    const d = Save.data, P = G.Planes;
    const level = Data.levelInfo(d.xp).level;
    const look = P.resolve(d.plane, level);
    // apparence montrée dans l'aperçu : la tienne, ou celle de l'élément que tu essaies
    const tried = previewSel ? findItem(previewSel.kind, previewSel.id) : null;
    const shown = tried ? Object.assign({}, look, { [previewSel.kind]: tried }, previewSel.kind === 'model' ? { auto: false } : {}) : look;
    d.plane.seenLevel = level;
    Save.write(false);
    const next = P.MODELS.find(m => m.level && m.level > level);
    const lock = lv => `<span class="lock">au niveau ${lv}</span>`;
    const owned = d.plane.owned || [];
    // un élément : disponible (niveau atteint ou acheté), à acheter en diamants, ou verrouillé par le niveau
    const state = x => P.available(x, level, owned) ? 'ok' : x.diamonds ? 'shop' : x.reward ? 'reward' : 'locked';
    const chName = x => { const c = G.Challenges.CH.find(k => k.id === x.reward); return c ? c.name : 'un défi'; };
    const attrs = (kind, x) => {
      const st = state(x);
      if (st === 'ok') return `data-look="${kind}:${x.id}"`;
      if (st === 'shop') return `data-buy-look="${kind}:${x.id}"`;
      return `data-locked="${kind}:${x.id}:${x.level}"`;
    };
    const tryCls = (kind, x) => (previewSel && previewSel.kind === kind && previewSel.id === x.id ? 'trying' : '');
    const label = (x, name) => {
      const st = state(x);
      if (st === 'ok') return name;
      if (st === 'shop') return `<span class="gem">${x.diamonds} 💎</span>`;
      if (st === 'reward') return `<span class="lock">🥇 ${chName(x)}</span>`;
      return lock(x.level);
    };
    let html = `<div class="plane-top">
      <canvas id="plane-preview"></canvas>
      <div class="plane-info">
        ${tried ? `
        <div class="plane-name">${tried.name}</div>
        <p class="trying-note">${tried.diamonds
          ? ((d.diamonds || 0) >= tried.diamonds
            ? `Aperçu. Touche encore l'élément pour l'acheter : <b>${tried.diamonds} 💎</b> (tu en as ${fmt(d.diamonds || 0)}).`
            : `Aperçu. Il coûte <b>${tried.diamonds} 💎</b> : il t'en manque ${tried.diamonds - (d.diamonds || 0)}.`)
          : tried.reward ? `Aperçu. Cette apparence ne s'achète pas : gagne la médaille d'or du défi <b>${chName(tried)}</b> (onglet Défis et modes).`
          : `Aperçu. Disponible au niveau ${tried.level}.`}</p>
        <button class="btn btn-quiet" data-look-reset>Revenir à mon avion</button>` : `
        <div class="plane-name">${look.model.name}</div>
        <p>${look.auto ? "Ton avion change de modèle tout seul quand tu montes de niveau." : 'Tu as choisi ce modèle toi-même.'}</p>
        <p class="next">${next ? `Prochain modèle : ${next.name}, au niveau ${next.level}` : 'Tu as tous les modèles gagnés par niveau. Les autres s\'achètent en diamants ou se gagnent avec les défis.'}</p>
        <p>Touche un élément pour l'essayer sur ton avion.</p>`}
      </div>
    </div>`;
    const all = [...P.MODELS, ...P.COLORS, ...P.PATTERNS, ...P.TRAILS, ...P.DECALS, ...P.EFFECTS];
    const have = all.filter(x => P.available(x, level, owned)).length;
    html += `<p class="paper-note collection">Ta collection : <b>${have} sur ${all.length}</b> apparences. Certaines se gagnent en montant de niveau (jusqu'au niveau 50), d'autres s'achètent en diamants, et celles marquées 🥇 se gagnent seulement avec la médaille d'or d'un défi.</p>`;
    html += '<h3 class="group-title">Modèle</h3><div class="chips">';
    html += `<button class="chip ${look.auto ? 'sel' : ''}" data-look="model:auto"><canvas class="mini" data-m="${P.autoModel(level).id}"></canvas><span>Auto</span></button>`;
    for (const m of P.MODELS) {
      html += `<button class="chip ${state(m)} ${tryCls('model', m)} ${!look.auto && look.model.id === m.id ? 'sel' : ''}" ${attrs('model', m)} title="${m.name}">
        <canvas class="mini" data-m="${m.id}"></canvas><span>${label(m, m.name)}</span></button>`;
    }
    html += '</div><h3 class="group-title">Couleur du papier</h3><div class="swatches">';
    const SPECIAL_BG = {
      rainbow: 'linear-gradient(135deg,#ff8a8a,#ffe680,#8affa8,#8ad8ff,#c08aff)',
      holo: 'linear-gradient(135deg,#ffd6f0,#d6f0ff,#e6ffd6,#fff3c4)',
      galaxy: 'radial-gradient(circle at 30% 30%, #ffffff 0 1px, transparent 2px), radial-gradient(circle at 70% 60%, #ffffff 0 1px, transparent 2px), linear-gradient(135deg,#1b1046,#4a2a9a,#1f5fb8)',
      ocean: 'linear-gradient(135deg,#9fe3ff,#3d9be0,#1f5fa8)', candy: 'linear-gradient(135deg,#ffc9e3,#fff3b8,#bde9ff)',
      sunset: 'linear-gradient(135deg,#ffd36b,#ff8a5b,#c2456b)', lava: 'linear-gradient(135deg,#ffe066,#ff7a1f,#b3261e)',
      aurora: 'linear-gradient(135deg,#5be3a8,#3dc4e0,#9a6bff)',
      pastel: 'linear-gradient(135deg,#ffd6e8,#d6e4ff,#d6ffe9,#fff1c4)',
      stained: 'conic-gradient(#e2545e 0 60deg,#3d8ff0 0 120deg,#ffd23f 0 180deg,#5be37a 0 240deg,#b46cff 0 300deg,#ff8a2b 0)',
      chameleon: 'linear-gradient(135deg,#5bbf6a,#3dc4c4,#c4b23d)',
      meteor: 'linear-gradient(135deg,#3a2a3a,#7a2f2a,#ff8a2b)',
    };
    for (const c of P.COLORS) {
      const st = state(c);
      const bg = SPECIAL_BG[c.main] || `linear-gradient(135deg, ${c.main} 55%, ${c.shade} 55%)`;
      const small = st === 'ok' ? c.name : st === 'shop' ? `<span class="gem">${c.diamonds} 💎</span>` : st === 'reward' ? '🥇 défi' : 'niveau ' + c.level;
      html += `<button class="swatch ${st} ${tryCls('color', c)} ${look.color.id === c.id ? 'sel' : ''}" ${attrs('color', c)} aria-label="${c.name}" title="${c.name}"><span class="paper" style="background:${bg}"></span><small>${small}</small></button>`;
    }
    html += '</div><h3 class="group-title">Motif</h3><div class="chips">';
    for (const pt of P.PATTERNS) {
      html += `<button class="chip ${state(pt)} ${tryCls('pattern', pt)} ${look.pattern.id === pt.id ? 'sel' : ''}" ${attrs('pattern', pt)} title="${pt.name}">
        <canvas class="mini" data-p="${pt.id}"></canvas><span>${label(pt, pt.name)}</span></button>`;
    }
    html += '</div><h3 class="group-title">Autocollant</h3><div class="chips">';
    for (const dc of P.DECALS) {
      html += `<button class="chip ${state(dc)} ${tryCls('decal', dc)} ${look.decal.id === dc.id ? 'sel' : ''}" ${attrs('decal', dc)} title="${dc.name}">
        <canvas class="mini" data-dc="${dc.id}"></canvas><span>${label(dc, dc.name)}</span></button>`;
    }
    html += '</div><h3 class="group-title">Effet sur l\'avion</h3><div class="chips">';
    for (const ef of P.EFFECTS) {
      html += `<button class="chip ${state(ef)} ${tryCls('effect', ef)} ${look.effect.id === ef.id ? 'sel' : ''}" ${attrs('effect', ef)} title="${ef.name}">
        <canvas class="mini" data-fx="${ef.id}"></canvas><span>${label(ef, ef.name)}</span></button>`;
    }
    html += '</div><h3 class="group-title">Traînée</h3><div class="chips">';
    for (const t of P.TRAILS) {
      html += `<button class="chip trail ${state(t)} ${tryCls('trail', t)} ${look.trail.id === t.id ? 'sel' : ''}" ${attrs('trail', t)} title="${t.name}">
        <canvas class="mini-trail" data-t="${t.id}"></canvas><span>${label(t, t.name)}</span></button>`;
    }
    html += `</div><p class="paper-note">L'apparence ne change pas les performances. Monte de niveau pour débloquer de nouveaux modèles, couleurs, motifs et traînées. Les pièces marquées 💎 s'achètent uniquement avec des diamants : tu en as <b>${fmt(d.diamonds || 0)}</b>. Les diamants se trouvent rarement dans le ciel, et tu en gagnes en ouvrant une carte ou tous les 500 m de record.</p>`;
    const scroll = $('tab-plane').scrollTop;
    $('tab-plane').innerHTML = html;
    $('tab-plane').scrollTop = scroll;

    // Miniatures
    const dpr = Math.min(G.devicePixelRatio || 1, 2);
    $('tab-plane').querySelectorAll('canvas.mini').forEach(cv => {
      const w = cv.clientWidth || 70, h = cv.clientHeight || 40;
      cv.width = w * dpr; cv.height = h * dpr;
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const l = Object.assign({}, look);
      if (cv.dataset.m) l.model = P.MODELS.find(m => m.id === cv.dataset.m);
      if (cv.dataset.m && cv.dataset.m !== look.model.id && !P.available(l.model, level, owned)) l.color = P.COLORS[0];
      if (cv.dataset.p) l.pattern = P.PATTERNS.find(x => x.id === cv.dataset.p);
      if (cv.dataset.dc) l.decal = P.DECALS.find(x => x.id === cv.dataset.dc);
      if (cv.dataset.fx) l.effect = P.EFFECTS.find(x => x.id === cv.dataset.fx);
      c.translate(w / 2 + 2, h / 2 + 5);
      c.rotate(-0.12);
      P.draw(c, Math.min(w * 0.8, h * 1.4), l, 0.5);
    });
    startPreview(shown);
  }

  function startPreview(look) {
    cancelAnimationFrame(previewRaf);
    const cv = $('plane-preview');
    if (!cv) return;
    const dpr = Math.min(G.devicePixelRatio || 1, 2);
    const w = cv.clientWidth || 220, h = cv.clientHeight || 110;
    cv.width = w * dpr; cv.height = h * dpr;
    const c = cv.getContext('2d');
    const t0 = performance.now();
    const trailMinis = [...document.querySelectorAll('#tab-plane canvas.mini-trail')].map(tcv => {
      const tw = tcv.clientWidth || 72, th = tcv.clientHeight || 26;
      tcv.width = tw * dpr; tcv.height = th * dpr;
      return { c: tcv.getContext('2d'), w: tw, h: th, tr: G.Planes.TRAILS.find(x => x.id === tcv.dataset.t), fx: G.Trails.newState() };
    });
    const fxMinis = [...document.querySelectorAll('#tab-plane canvas.mini[data-fx]')].map(ecv => ({
      c: ecv.getContext('2d'), w: ecv.clientWidth || 70, h: ecv.clientHeight || 40,
      look: Object.assign({}, look, { effect: G.Planes.EFFECTS.find(x => x.id === ecv.dataset.fx) }),
    }));
    const pv = G.Trails.newState();
    let last = t0, wx = 0;
    const SPEED = 14;
    const frame = now => {
      if (!document.body.contains(cv) || currentTab !== 'plane' || $('menu').classList.contains('hidden')) return;
      const t = (now - t0) / 1000;
      const fdt = Math.min(0.05, (now - last) / 1000); last = now;
      wx += SPEED * fdt;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#9fd2ff'); g.addColorStop(1, '#e6f4ff');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // nuages qui défilent
      c.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 4; i++) {
        const x = ((i * 97 - t * 40) % (w + 80) + w + 80) % (w + 80) - 40, y = 18 + (i % 2) * 50;
        c.beginPath(); c.arc(x, y, 12, 0, 7); c.arc(x + 14, y + 3, 9, 0, 7); c.arc(x - 13, y + 4, 8, 0, 7); c.fill();
      }
      // traînée (même rendu qu'en vol)
      const px = w * 0.55, py = h * 0.5 + Math.sin(t * 2) * 8, L = Math.min(w * 0.45, 120);
      const n = 30, pts = [];
      for (let i = 0; i < n; i++) pts.push({ x: px - L * 0.45 - (n - i) * 5.5, y: h * 0.5 + Math.sin((t - (n - i) * 0.035) * 2) * 8 + 2 });
      G.Planes.drawTrail(c, pts, look.trail, t, 1);
      // particules : on simule un avion qui avance à vitesse constante
      {
        const S = 9, wy = Math.sin(t * 2) * 8 / S, vy = Math.cos(t * 2) * 16 / S;
        const view = { sx: X => px + (X - wx) * S, sy: Y => py - (Y - wy) * S, ppm: 12 };
        G.Trails.update(pv, look.trail, { x: wx - (L * 0.48) / S, y: wy, vx: SPEED, vy, on: true, L: (L / S) * 0.55 }, fdt, t);
        G.Trails.draw(c, pv, look.trail, view, t);
      }
      c.save();
      c.translate(px, py);
      c.rotate(-Math.cos(t * 2) * 0.12);
      G.Trails.drawAttached(c, look.trail, L, t, 0.3, 0.55);
      G.Planes.draw(c, L, look, t);
      c.restore();
      // miniatures des effets
      for (const ec of fxMinis) {
        ec.c.setTransform(dpr, 0, 0, dpr, 0, 0);
        ec.c.clearRect(0, 0, ec.w, ec.h);
        ec.c.translate(ec.w / 2 + 2, ec.h / 2 + 5); ec.c.rotate(-0.12);
        G.Planes.draw(ec.c, Math.min(ec.w * 0.8, ec.h * 1.4), ec.look, t);
      }
      // miniatures des traînées
      for (const tc of trailMinis) {
        const tw = tc.w, th = tc.h, x = tc.c;
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.clearRect(0, 0, tw, th);
        x.fillStyle = '#cfe9ff'; x.fillRect(0, 0, tw, th);
        const mp = [];
        for (let i = 0; i < 22; i++) mp.push({ x: 4 + i * (tw - 14) / 21, y: th * 0.5 + Math.sin(t * 2 + i * 0.25) * 3 });
        G.Planes.drawTrail(x, mp, tc.tr, t, 0.8);
        // particules et flammes en miniature
        const S = 4.5, ex = tw - 8, ey = th * 0.5;
        const view = { sx: X => ex + (X - wx) * S, sy: Y => ey - Y * S, ppm: 7 };
        G.Trails.update(tc.fx, tc.tr, { x: wx, y: 0, vx: SPEED, vy: 0, on: true, L: 34 / S }, fdt, t);
        G.Trails.draw(x, tc.fx, tc.tr, view, t);
        if (G.Trails.isFlame(tc.tr)) { x.save(); x.translate(ex + 0.44 * 34, ey); G.Trails.drawAttached(x, tc.tr, 34, t, 0.8); x.restore(); }
      }
      previewRaf = requestAnimationFrame(frame);
    };
    previewRaf = requestAnimationFrame(frame);
  }

  function onLook(e) {
    const d = Save.data;
    let b = e.target.closest('[data-look-reset]');
    if (b) { previewSel = null; buyArmed = null; Sfx.click(); renderPlane(); return; }
    b = e.target.closest('[data-look]');
    if (b) {
      const [kind, id] = b.dataset.look.split(':');
      previewSel = null;
      d.plane[kind] = id;
      Save.write();
      H.refreshLook();
      Sfx.click();
      renderPlane();
      return;
    }
    b = e.target.closest('[data-buy-look]');
    if (b) {
      const key = b.dataset.buyLook;
      const [kind, id] = key.split(':');
      const item = findItem(kind, id);
      const missing = item.diamonds - (d.diamonds || 0);
      // 1er toucher : on l'essaie sur l'avion ; 2e toucher : on l'achète
      if (buyArmed !== key || Date.now() - buyArmedAt > 8000) {
        buyArmed = key; buyArmedAt = Date.now();
        previewSel = { kind, id };
        Sfx.click();
        renderPlane(); // l'aperçu (épinglé en haut) explique quoi faire
        return;
      }
      if (missing > 0) { Sfx.error(); toast(`Il te manque ${missing} 💎 pour ${item.name}`); return; }
      buyArmed = null; previewSel = null;
      d.diamonds -= item.diamonds;
      d.plane.owned = (d.plane.owned || []).concat(id);
      d.plane[kind] = id;
      Save.write();
      H.refreshLook();
      Sfx.buy(); vibrate(20);
      toast(`${item.name} acheté et équipé`);
      renderMenu();
      return;
    }
    b = e.target.closest('[data-locked]');
    if (b) {
      const [kind, id, lv] = b.dataset.locked.split(':');
      previewSel = { kind, id };
      Sfx.click();
      renderPlane();
    }
  }

  // ---------------------------------------------------------------- Cartes
  // couleur de feutre de chaque carte (trait à gauche de sa fiche)
  const MAP_INK = { prairie: '#7cc66b', desert: '#e8b04a', mountains: '#8fa6c9', ocean: '#3dbbe0', storm: '#6b7488', canyon: '#d9733e', city: '#8a95a8', volcano: '#e2543a', ice: '#9fd3f2', moon: '#b9bcc6' };

  function renderMaps() {
    const d = Save.data, M = G.Maps;
    let html = '';
    M.MAPS.forEach((m, i) => {
      const ok = M.isUnlocked(d, m.id);
      const rec = (d.maps[m.id] || {}).best || 0;
      const prev = M.MAPS[i - 1];
      const prevBest = prev ? ((d.maps[prev.id] || {}).best || 0) : 0;
      const sel = d.currentMap === m.id;
      const gain = String(m.reward).replace('.', ',');
      let status;
      if (ok) status = `<div class="map-desc">Ton record : ${fmt(rec)} m${m.unlockNext ? `. Atteins ${m.unlockNext} m pour ouvrir la carte suivante.` : '.'}</div>`;
      else {
        const pct = Math.min(100, (prevBest / prev.unlockNext) * 100);
        status = `<div class="map-lock">Atteins ${prev.unlockNext} m sur ${prev.name} pour l'ouvrir (ton record : ${fmt(prevBest)} m)</div>
          <div class="progress" role="img" aria-label="${Math.round(pct)} %"><i style="width:${pct}%"></i></div>`;
      }
      const tag = ok ? 'button' : 'div';
      html += `<li><${tag} class="map-line ${ok ? '' : 'locked'} ${sel ? 'sel' : ''}" style="--mk:${MAP_INK[m.id] || '#ffe95c'}" ${ok ? `data-map="${m.id}"` : ''}>
        <span class="map-icon" aria-hidden="true">${m.icon}</span>
        <span>
          <span class="map-name">${m.name}${sel ? '<small>carte actuelle</small>' : ''}</span>
          <span class="map-desc" style="display:block">${m.desc}</span>
          <span class="map-gain" style="display:block">Gains ×${gain}</span>
          ${m.perks ? `<span class="map-gain" style="display:block">Aide : ${m.perks.join(', ').toLowerCase()}</span>` : ''}
          ${m.malus.length ? `<span class="map-malus" style="display:block">${m.malus.map((x, k) => k ? x[0].toLowerCase() + x.slice(1) : x).join(', ')}</span>` : ''}
          ${status}
        </span>
      </${tag}></li>`;
    });
    $('maps-list').innerHTML = html;
  }

  // ---------------------------------------------------------------- Défis et modes de jeu
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MEDALS = ['🥉', '🥈', '🥇'];
  let prestigeArmed = 0;

  function renderChallenges() {
    const d = Save.data, M = G.Modes, C = G.Challenges, Maps = G.Maps;
    const cnt = C.counters(d);
    const fresh = C.update(d, null); // remet à jour les défis lus dans la sauvegarde
    if (fresh.length) {
      Save.write();
      const gems = fresh.reduce((a, c) => a + c.gems, 0);
      toast(`${medalList(fresh)} : +${gems} 💎`, 3500);
      Sfx.levelUp();
    }
    const dy = H.ensureDaily();
    const dmap = Maps.byId(dy.map), mod = M.MODIFIERS.find(m => m.id === dy.mod);
    const dateTxt = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    const map = Maps.byId(d.currentMap);
    const won = d.race[map.id] || 0;
    const ghost = d.ghosts[map.id];
    let html = '<div class="modes">';
    // Défi du jour
    html += `<section class="mode-card mc-daily">
      <h3>Défi du jour <small>${dateTxt}</small></h3>
      <p class="mc-rule"><b>${mod.icon} ${mod.name}</b> sur ${dmap.icon} ${dmap.name}</p>
      <p class="mc-desc">${mod.desc} Même ciel pour tout le monde aujourd'hui.</p>
      <ol class="targets">${dy.targets.map((t, i) => `<li class="${dy.claimed > i ? 'done' : ''}"><span>${MEDALS[i]}</span>${fmt(t)} m<small>+${M.DAILY_GEMS[i]} 💎</small></li>`).join('')}</ol>
      <p class="mc-foot">Ton meilleur aujourd'hui : <b>${fmt(dy.best || 0)} m</b>${cnt.streak > 0 && cnt.lastDaily ? ` · série de <b>${cnt.streak} jour${cnt.streak > 1 ? 's' : ''}</b> 🔥` : ''}</p>
      <button class="btn btn-ink" data-act="daily">${dy.claimed >= 3 ? 'Rejouer pour le plaisir' : 'Jouer le défi du jour'}</button>
    </section>`;
    // Course
    html += `<section class="mode-card mc-race">
      <h3>Course <small>${map.icon} ${map.name}</small></h3>
      <p class="mc-desc">Trois rivaux décollent en même temps que toi. Celui qui vole le plus loin gagne. Gagne une ligue pour ouvrir la suivante.</p>
      <div class="leagues">${M.LEAGUES.map((L, i) => {
        const st = i < won ? 'won' : i === won ? 'open' : 'locked';
        return `<button class="league ${st}" ${st !== 'locked' ? `data-race="${i}"` : ''}><span class="lg-icon">${st === 'locked' ? '🔒' : L.icon}</span><span>${L.name}</span><small>${st === 'won' ? 'gagnée ✓' : st === 'open' ? `+${L.gems} 💎` : 'fermée'}</small></button>`;
      }).join('')}</div>
      <p class="mc-foot">Les rivaux sont réglés sur ton record de cette carte (${fmt((d.maps[map.id] || {}).best || 0)} m). Change de carte avec le bouton Carte.</p>
    </section>`;
    // Duel
    html += `<section class="mode-card mc-duel">
      <h3>Duel à deux <small>sur le même appareil</small></h3>
      <p class="mc-desc">Chacun son tour, 3 manches, même ciel pour les deux. Le plus grand total gagne. Tu vois le vol de l'autre en fantôme.</p>
      <div class="names"><label>Joueur 1<input data-name="0" maxlength="14" value="${esc(d.duelNames[0])}"></label><label>Joueur 2<input data-name="1" maxlength="14" value="${esc(d.duelNames[1])}"></label></div>
      <button class="btn btn-ink" data-act="duel">Commencer le duel</button>
      <p class="mc-foot">Le duel ne rapporte ni argent ni XP : c'est pour la gloire.</p>
    </section>`;
    // Défi entre amis
    html += `<section class="mode-card mc-friend">
      <h3>Défier un ami</h3>
      <p class="mc-desc">Envoie un lien : ton ami vole sur la même carte, avec le même ciel, contre le fantôme de ton vol.</p>
      <label class="one">Ton prénom<input data-player maxlength="14" placeholder="pour signer tes défis" value="${esc(d.playerName || '')}"></label>
      <button class="btn btn-ink" data-act="send" ${ghost ? '' : 'disabled'}>${ghost ? `Envoyer mon record : ${fmt(ghost.dist)} m` : 'Fais d\'abord un vol sur cette carte'}</button>
      <label class="one">Tu as reçu un code ?<input id="friend-code" placeholder="colle le lien ou le code ici"></label>
      <button class="btn" data-act="accept">Relever le défi</button>
    </section>`;
    // Fantôme
    html += `<section class="mode-card mc-ghost">
      <h3>Fantôme du record</h3>
      <p class="mc-desc">En vol libre, un avion transparent refait ton meilleur vol sur la carte. Dépasse-le !</p>
      <button class="setting-toggle ${d.settings.ghost !== false ? 'on' : ''}" data-act="ghost">${d.settings.ghost !== false ? 'Fantôme affiché' : 'Fantôme caché'}</button>
      <p class="mc-foot">Fantôme battu <b>${fmt(cnt.ghostWins)}</b> fois.</p>
    </section>`;
    // Classe supérieure
    const pr = d.prestige || 0, can = C.canPrestige(d), nb = C.prestigeBonus(pr + 1);
    html += `<section class="mode-card mc-prestige">
      <h3>Classe supérieure <small>tu es en ${C.className(pr)}</small></h3>
      <p class="mc-desc">Quand toutes tes améliorations sont au maximum, passe dans la classe suivante : tes améliorations et ton argent repartent de zéro, mais tu gardes niveaux, compétences, cartes et apparences, avec un bonus pour toujours.</p>
      <p class="mc-rule">En ${C.className(pr + 1)} : argent <b>×${String(nb.money).replace('.', ',')}</b>, XP <b>×${String(nb.xp).replace('.', ',')}</b>, diamants plus fréquents.</p>
      <button class="btn ${can ? 'btn-ink' : ''}" data-act="prestige" ${can ? '' : 'disabled'}>${can ? `Passer en ${C.className(pr + 1)}` : 'Toutes les améliorations au max d\'abord'}</button>
    </section>`;
    html += '</div>';
    // Liste des défis
    const st = C.state(d);
    const total = C.CH.length * 3, got = C.CH.reduce((a, ch) => a + (st.t[ch.id] || 0), 0);
    html += `<h3 class="group-title">Défis <small>${got} médailles sur ${total}</small></h3><p class="intro">Chaque défi a trois médailles. Bronze : +2 💎, argent : +4 💎, or : +8 💎, et parfois une apparence qu'on ne peut pas acheter.</p><ul class="lines two-cols">`;
    const order = C.CH.slice().sort((a, b) => ((st.t[a.id] || 0) >= 3) - ((st.t[b.id] || 0) >= 3));
    for (const ch of order) {
      const t = st.t[ch.id] || 0, v = st.p[ch.id] || 0, goal = ch.tiers[Math.min(2, t)];
      const pct = t >= 3 ? 100 : Math.min(100, (v / goal) * 100);
      const reward = C.rewardText(ch);
      const val = ch.unit === 'm' ? `${fmt(v)} m` : ch.unit === 's' ? `${Math.floor(v / 60)} min ${String(Math.floor(v % 60)).padStart(2, '0')}` : ch.unit === 'km/h' ? `${fmt(v)} km/h` : fmt(v);
      html += `<li class="line stacked ch-line ${t >= 3 ? 'complete' : ''}" style="--mk:${['#e8e9ef', '#d9a066', '#b9c2d6', '#f2c94c'][t]}">
        <span class="sticker" aria-hidden="true">${ch.icon}</span>
        <div>
          <div class="line-name">${ch.name}<span class="line-kind">${ch.kind === 'best' ? 'en un vol' : ch.kind === 'sum' ? 'au total' : ''}</span></div>
          <div class="line-desc">${t >= 3 ? 'Les trois médailles sont à toi.' : ch.desc(goal)}</div>
          <div class="ch-progress"><i style="width:${pct.toFixed(1)}%"></i></div>
          <div class="line-value">${t >= 3 ? `Meilleur : <b>${val}</b>` : `<b>${val}</b> sur ${ch.unit === 's' ? `${goal / 60} min` : fmt(goal) + (ch.unit && ch.unit !== 's' ? ' ' + ch.unit : '')}`}${reward ? ` · <span class="ch-reward">${t >= 3 ? 'Gagné' : 'Médaille d\'or'} : ${reward}</span>` : ''}</div>
        </div>
        <span class="medals" aria-label="${t} médaille${t > 1 ? 's' : ''} sur 3">${MEDALS.map((m, i) => `<i class="${i < t ? 'on' : ''}">${m}</i>`).join('')}</span>
      </li>`;
    }
    html += '</ul>';
    const scroll = $('tab-challenges').scrollTop;
    $('tab-challenges').innerHTML = html;
    $('tab-challenges').scrollTop = scroll;
  }

  function onChallenges(e) {
    const d = Save.data;
    let b = e.target.closest('[data-race]');
    if (b) { Sfx.unlock(); H.startRace(+b.dataset.race); return; }
    b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === 'daily') { Sfx.unlock(); H.startDaily(); }
    else if (act === 'duel') { saveNames(); Sfx.unlock(); H.startDuel(d.duelNames); }
    else if (act === 'send') { savePlayer(); H.shareRecord(); }
    else if (act === 'accept') {
      const v = $('friend-code').value;
      try { showInvite(G.Modes.decodeChallenge(v)); } catch (err) { Sfx.error(); toast('Ce code de défi ne marche pas. Colle tout le lien.'); }
    } else if (act === 'ghost') { d.settings.ghost = d.settings.ghost === false; Save.write(); Sfx.click(); renderChallenges(); }
    else if (act === 'prestige') {
      if (Date.now() - prestigeArmed > 3000) { prestigeArmed = Date.now(); toast('Appuie encore une fois pour passer dans la classe supérieure'); return; }
      if (G.Challenges.doPrestige(d)) {
        G.Challenges.update(d, null);
        Save.write(); H.mapChanged(); Sfx.levelUp(); vibrate([30, 50, 30]);
        toast(`Bienvenue en ${G.Challenges.className(d.prestige)} ! Tes gains sont multipliés pour toujours.`, 3500);
        renderMenu();
      }
    }
  }
  function saveNames() {
    const d = Save.data;
    $('tab-challenges').querySelectorAll('input[data-name]').forEach(inp => {
      const v = inp.value.trim().slice(0, 14);
      d.duelNames[+inp.dataset.name] = v || `Joueur ${+inp.dataset.name + 1}`;
    });
    if (d.duelNames[0] === d.duelNames[1]) d.duelNames[1] += ' bis';
    Save.write(false);
  }
  function savePlayer() {
    const inp = $('tab-challenges').querySelector('input[data-player]');
    if (inp) { Save.data.playerName = inp.value.trim().slice(0, 14); Save.write(false); }
  }

  // ---------------------------------------------------------------- Fenêtre générique (invitation, code à copier)
  function dialog(html, buttons) {
    $('dialog-body').innerHTML = html;
    const box = $('dialog-actions');
    box.innerHTML = '';
    for (const bt of buttons) {
      const el = document.createElement('button');
      el.className = 'btn' + (bt.ink ? ' btn-ink' : '');
      el.textContent = bt.label;
      el.addEventListener('click', () => { closeDialog(); if (bt.fn) bt.fn(); });
      box.appendChild(el);
    }
    $('dialog').classList.remove('hidden');
  }
  function closeDialog() { $('dialog').classList.add('hidden'); }
  function showInvite(ch) {
    const map = G.Maps.byId(ch.map), open = G.Maps.isUnlocked(Save.data, map.id);
    dialog(`<h2>Un défi pour toi</h2>
      <p class="invite"><b>${esc(ch.name)}</b> a volé <b>${fmt(ch.dist)} m</b> sur la carte ${map.icon} ${map.name}.</p>
      <p>Tu voles avec le même ciel et tu vois son vol en fantôme. Fais mieux !</p>
      ${open ? '' : '<p class="note">Tu n\'as pas encore ouvert cette carte : tu peux quand même relever le défi, mais le vol ne comptera pas pour tes records.</p>'}`,
      [{ label: 'Plus tard' }, { label: 'Relever le défi', ink: true, fn: () => { Sfx.unlock(); H.startFriend(ch); } }]);
  }
  function showCode(url) {
    dialog(`<h2>Lien du défi</h2><p>Copie ce lien et envoie-le à ton ami :</p><textarea class="code" readonly>${esc(url)}</textarea>`, [{ label: 'Fermer', ink: true }]);
    const ta = $('dialog-body').querySelector('textarea'); ta.focus(); ta.select();
  }
  function overlayOpen() { return mapsOpen() || !$('dialog').classList.contains('hidden'); }
  function closeOverlays() { closeMaps(); closeDialog(); }

  function renderMenu() {
    renderProfile();
    if (currentTab === 'upgrades') renderUpgrades();
    else if (currentTab === 'skills') renderSkills();
    else if (currentTab === 'plane') renderPlane();
    else if (currentTab === 'challenges') renderChallenges();
    else renderOptions();
  }

  function setTab(tab) {
    currentTab = tab;
    previewSel = null; buyArmed = null;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    for (const t of TABS) $('tab-' + t).classList.toggle('hidden', t !== tab);
    renderMenu();
  }

  // ---------------------------------------------------------------- Actions du hangar
  function buyUpgrade(id) {
    const d = Save.data;
    const up = Data.UPGRADES.find(u => u.id === id);
    const l = d.upgrades[id] || 0;
    if (l >= up.max) return;
    const cost = Data.upgradeCost(up, l);
    if (d.money < cost) { Sfx.error(); toast(`Il te manque ${fmt(cost - d.money)} $`); return; }
    d.money -= cost;
    d.upgrades[id] = l + 1;
    Save.write();
    Sfx.buy(); vibrate(15);
    renderMenu();
  }

  function upgradeSkill(id) {
    const d = Save.data;
    const s = Data.SKILLS.find(x => x.id === id);
    const li = Data.levelInfo(d.xp);
    const l = d.skills[id] || 0;
    const points = Data.totalPoints(li.level) - Data.spentSkillPoints(d.skills);
    const cost = Data.skillCost(l + 1);
    if (l >= Data.SKILL_MAX) return;
    if (li.level < Data.skillLevelReq(s, l + 1)) { Sfx.error(); toast(`Le niveau ${l + 1} de ${s.name} s'ouvre au niveau ${Data.skillLevelReq(s, l + 1)}`); return; }
    if (points < cost) { Sfx.error(); toast(`Il te faut ${cost} point${cost > 1 ? 's' : ''}. Vole pour monter de niveau.`); return; }
    d.skills[id] = l + 1;
    // Équipe automatiquement si un slot est libre
    if (l === 0) {
      const nSlots = Data.unlockedSlots(li.level);
      const free = d.slots.findIndex((x, i) => i < nSlots && !x);
      if (free >= 0) { d.slots[free] = id; toast(`${s.name} débloquée et équipée`); }
      else if (nSlots === 0) toast(`${s.name} débloquée. Ton premier emplacement s'ouvre au niveau ${Data.SLOT_LEVELS[0]}.`);
      else toast(`${s.name} débloquée. Libère un emplacement pour l'équiper.`);
    }
    Save.write();
    Sfx.buy(); vibrate(15);
    renderMenu();
  }

  function equip(id) {
    const d = Save.data;
    const nSlots = Data.unlockedSlots(Data.levelInfo(d.xp).level);
    if (nSlots === 0) { Sfx.error(); toast(`Ton premier emplacement s'ouvre au niveau ${Data.SLOT_LEVELS[0]}`); return; }
    const free = d.slots.findIndex((x, i) => i < nSlots && !x);
    if (free < 0) { Sfx.error(); toast('Tes emplacements sont pleins. Retire d\'abord une compétence.'); return; }
    d.slots[free] = id;
    Save.write(); Sfx.click(); renderMenu();
  }

  function unequip(i) {
    Save.data.slots[i] = null;
    Save.write(); Sfx.click(); renderMenu();
  }

  function onOption(opt) {
    const d = Save.data;
    if (opt === 'sound') { d.settings.sound = !d.settings.sound; Save.write(); if (!d.settings.sound) Sfx.silence(); else Sfx.click(); }
    else if (opt === 'vibration') { d.settings.vibration = !d.settings.vibration; Save.write(); vibrate(30); }
    else if (opt === 'fullscreen') { H.toggleFullscreen(); return; }
    else if (opt === 'export') {
      $('export-box').classList.remove('hidden');
      $('export-code').value = Save.exportCode();
      $('export-code').select();
      return;
    } else if (opt === 'copy') {
      const code = $('export-code').value;
      (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(
        () => toast('Code copié'),
        () => { $('export-code').select(); document.execCommand && document.execCommand('copy'); toast('Sélectionne le code puis copie-le'); });
      return;
    } else if (opt === 'import') { $('import-box').classList.remove('hidden'); return; }
    else if (opt === 'do-import') {
      try { Save.importCode($('import-code').value); toast('Sauvegarde restaurée'); Sfx.levelUp(); }
      catch (e) { toast('Ce code ne correspond à aucune sauvegarde. Vérifie qu\'il commence par AP1-.'); Sfx.error(); return; }
    } else if (opt === 'reset') {
      if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); toast('Appuie encore une fois pour tout effacer'); return; }
      Save.reset(); toast('Progression effacée');
    }
    renderMenu();
  }

  // ---------------------------------------------------------------- Écrans
  function showMenu() { $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); renderMenu(); }
  function hideMenu() { $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); }
  function showPause() { $('pause').classList.remove('hidden'); }
  function hidePause() { $('pause').classList.add('hidden'); }
  function hideResults() { $('results').classList.add('hidden'); }

  function showResults(r) {
    const isDuel = r.kind === 'duel';
    $('res-ledger').classList.toggle('hidden', isDuel);
    $('btn-res-share').classList.toggle('hidden', !r.canShare);
    if (isDuel) return showDuelResults(r);
    $('res-title').textContent = r.burnt ? 'Avion brûlé' : r.crashed ? 'Avion écrasé' : r.dist >= 1000 ? 'Vol incroyable' : r.dist >= 200 ? 'Beau vol' : 'Atterrissage';
    $('res-dist').textContent = `${fmt(r.dist)} m`;
    const ex = r.extra || {};
    const stamp = ex.race && ex.race.place === 1 ? 'Gagné !' : ex.friend && ex.friend.won ? 'Battu !' : r.newRecord ? 'Record !' : null;
    $('res-record').textContent = stamp || '';
    $('res-record').classList.toggle('hidden', !stamp);
    $('res-record').classList.remove('long');
    $('res-money').textContent = `+${fmt(r.money)} $`;
    $('res-xp').textContent = `+${fmt(r.xp)} XP`;
    $('res-pickups').textContent = r.pickups;
    $('res-diamonds').textContent = `+${r.diamonds || 0} 💎`;
    $('res-diamonds').classList.toggle('hidden', !r.diamonds);
    $('res-dia-label').classList.toggle('hidden', !r.diamonds);
    const notes = [];
    if (r.levelsGained > 0) {
      const gained = Data.totalPoints(r.level) - Data.totalPoints(r.level - r.levelsGained);
      notes.push(`Niveau ${r.level}, +${gained} point${gained > 1 ? 's' : ''}`);
      if (r.newSlots > 0) notes.push('Nouvel emplacement de compétence');
      const newSkills = Data.SKILLS.filter(sk => sk.req > r.level - r.levelsGained && sk.req <= r.level);
      if (newSkills.length) notes.push(`À découvrir : ${newSkills.map(sk => sk.name).join(', ')}`);
    }
    if (r.newMap) notes.push(`Nouvelle carte ouverte : ${r.newMap.name}`);
    if (ex.ghostBeat) notes.push(`Ton fantôme est battu (${fmt(ex.ghostBeat)} m)`);
    let html = notes.join('<br>');
    if (r.cosmetics && r.cosmetics.length) html += `<small>Nouveau dans l'onglet Avion : ${r.cosmetics.join(', ').toLowerCase()}</small>`;
    $('res-level').innerHTML = html;
    // Bloc propre au mode
    let x = '';
    if (ex.race) {
      const rc = ex.race;
      x += `<div class="res-block"><div class="res-block-title">Course ${rc.league.icon} ${rc.league.name} : ${rc.place}${rc.place === 1 ? 'er' : 'e'} sur 4</div><ol class="podium">${rc.board.map(b => `<li class="${b.me ? 'me' : ''}" style="--ink:${b.ink}"><span>${esc(b.name)}</span><b>${fmt(b.dist)} m</b></li>`).join('')}</ol>`;
      if (rc.firstWin) x += `<p class="res-win">Ligue ${rc.league.name} gagnée sur cette carte : +${rc.gems} 💎${rc.next ? `. La ligue ${rc.next.name} est ouverte.` : '. Tu es champion de cette carte !'}</p>`;
      else if (rc.place > 1) x += `<p class="note">Il te manquait ${fmt(rc.board[0].dist - r.dist + 1)} m pour gagner.</p>`;
      x += '</div>';
    }
    if (ex.daily) {
      const dd = ex.daily;
      x += `<div class="res-block"><div class="res-block-title">Défi du jour</div><ol class="targets small">${dd.targets.map((t, i) => `<li class="${dd.claimed > i ? 'done' : ''}"><span>${MEDALS[i]}</span>${fmt(t)} m</li>`).join('')}</ol>`;
      x += dd.gained ? `<p class="res-win">${dd.gained} médaille${dd.gained > 1 ? 's' : ''} du jour : +${dd.gems} 💎${dd.streak > 1 ? `. Série de ${dd.streak} jours !` : ''}</p>` : dd.claimed >= 3 ? '<p class="note">Défi du jour terminé. Reviens demain pour un nouveau défi.</p>' : `<p class="note">Prochaine médaille à ${fmt(dd.targets[dd.claimed])} m. Ton meilleur aujourd'hui : ${fmt(dd.best)} m.</p>`;
      x += '</div>';
    }
    if (ex.friend) {
      const f = ex.friend;
      x += `<div class="res-block"><div class="res-block-title">Défi de ${esc(f.name)} (${fmt(f.theirs)} m)</div><p class="${f.won ? 'res-win' : 'note'}">${f.won ? `Gagné, avec ${fmt(f.gap)} m d'avance ! Renvoie-lui ton vol pour lui répondre.` : `Perdu de ${fmt(f.gap)} m. Réessaie !`}</p></div>`;
    }
    if (r.chDone && r.chDone.length) x += chDoneHtml(r.chDone);
    $('res-extra').innerHTML = x;
    $('btn-res-again').firstChild.textContent = { race: 'Recourir ', daily: 'Réessayer ', friend: 'Réessayer ' }[r.kind] || 'Relancer ';
    $('btn-res-hangar').firstChild.textContent = 'Retour au hangar ';
    $('results').classList.remove('hidden');
  }

  // une seule mention par défi (la plus haute médaille), au plus 3 noms
  function medalList(list) {
    const best = new Map();
    for (const c of list) if (!best.has(c.ch.id) || best.get(c.ch.id).tier < c.tier) best.set(c.ch.id, c);
    const arr = [...best.values()];
    const shown = arr.slice(0, 3).map(c => `${MEDALS[c.tier - 1]} ${c.ch.name}`).join(', ');
    return arr.length > 3 ? `${shown} et ${arr.length - 3} autre${arr.length > 4 ? 's' : ''}` : shown;
  }
  function chDoneHtml(list) {
    const by = new Map();
    for (const c of list) {
      const g = by.get(c.ch.id) || { ch: c.ch, tier: 0, gems: 0, rewards: [] };
      g.tier = Math.max(g.tier, c.tier); g.gems += c.gems; g.rewards = g.rewards.concat(c.rewards);
      by.set(c.ch.id, g);
    }
    return `<div class="res-block ch-done"><div class="res-block-title">Défis réussis</div><ul>${[...by.values()].map(c => `<li><span>${MEDALS[c.tier - 1]}</span>${c.ch.icon} ${c.ch.name} <b>+${c.gems} 💎</b>${c.rewards.length ? `<small>Nouvelle apparence : ${c.rewards.map(x => x.item.name).join(', ')}</small>` : ''}</li>`).join('')}</ul></div>`;
  }

  function showDuelResults(r) {
    const du = r.duel, names = du.names;
    $('res-title').textContent = `Manche ${r.round + 1} : ${names[r.player]}`;
    $('res-dist').textContent = `${fmt(r.dist)} m`;
    const tot = du.scores.map(a => a.reduce((x, y) => x + (y || 0), 0));
    let stamp = null;
    if (du.done) stamp = r.winner < 0 ? 'Égalité' : `${names[r.winner]} gagne !`;
    $('res-record').textContent = stamp || '';
    $('res-record').classList.toggle('hidden', !stamp);
    $('res-record').classList.toggle('long', !!stamp && stamp.length > 9);
    $('res-level').innerHTML = du.done
      ? (r.winner < 0 ? 'Égalité parfaite !' : `${esc(names[r.winner])} gagne le duel de ${fmt(Math.abs(tot[0] - tot[1]))} m.`)
      : `Au tour de ${esc(names[du.turn])}${du.turn === 1 ? ', même ciel que pour ' + esc(names[0]) : ''}.`;
    let x = `<table class="duel-board"><thead><tr><th></th><th>Manche 1</th><th>Manche 2</th><th>Manche 3</th><th>Total</th></tr></thead><tbody>`;
    for (let k = 0; k < 2; k++) {
      x += `<tr class="${du.done && r.winner === k ? 'win' : ''}"><th>${esc(names[k])}</th>`;
      for (let i = 0; i < 3; i++) x += `<td>${du.scores[k][i] != null ? fmt(du.scores[k][i]) + ' m' : '·'}</td>`;
      x += `<td><b>${fmt(tot[k])} m</b></td></tr>`;
    }
    x += '</tbody></table>';
    if (r.chDone && r.chDone.length) x += chDoneHtml(r.chDone);
    $('res-extra').innerHTML = x;
    $('btn-res-again').firstChild.textContent = du.done ? 'Revanche ' : `Au tour de ${names[du.turn]} `;
    $('btn-res-hangar').firstChild.textContent = du.done ? 'Retour au hangar ' : 'Arrêter le duel ';
    $('results').classList.remove('hidden');
  }

  // ---------------------------------------------------------------- HUD
  const hudCache = {};
  function setText(id, txt) { if (hudCache[id] !== txt) { hudCache[id] = txt; $(id).textContent = txt; } }

  function buildHudSkills(stats) {
    const box = $('hud-skills');
    box.innerHTML = '';
    if (stats.passives.length) {
      const list = document.createElement('div');
      list.className = 'passive-list';
      for (const ps of stats.passives) {
        const c = document.createElement('div');
        c.className = 'passive-chip';
        c.dataset.id = ps.id;
        c.title = ps.name;
        c.innerHTML = `${ps.icon}${ps.id === 'bounce' ? '<span class="uses"></span>' : ''}`;
        list.appendChild(c);
      }
      box.appendChild(list);
    }
    stats.actives.forEach((a, i) => {
      const b = document.createElement('button');
      b.className = 'skill-btn';
      b.dataset.id = a.id;
      b.title = a.name;
      b.setAttribute('aria-label', a.name);
      b.innerHTML = `<span aria-hidden="true">${a.icon}</span><span class="uses"></span><span class="key">${i + 1}</span>`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); H.useSkill(a.id); });
      box.appendChild(b);
    });
    for (const k in hudCache) delete hudCache[k];
  }

  function updateHud(p, stats, record, liveMoney, extra) {
    const dist = Math.floor(p.maxX);
    setText('hud-dist', `${fmt(dist)} m`);
    const alt = Math.max(0, Math.round(p.y - G.Physics.ground(p.x)));
    const kmh = Math.round(Math.hypot(p.vx, p.vy) * 3.6);
    setText('hud-alt', `${alt} m de haut`);
    setText('hud-speed', `${kmh} km/h`);
    const beat = extra ? !!extra.beat : dist > record && record > 0;
    setText('hud-record', extra ? extra.main : beat ? 'Nouveau record' : `Record ${fmt(record)} m`);
    if (hudCache.beat !== beat) { hudCache.beat = beat; $('hud-record').classList.toggle('beat', beat); }
    setText('hud-money', extra && extra.sub ? extra.sub : p.diamonds ? `+${fmt(liveMoney)} $   +${p.diamonds} 💎` : `+${fmt(liveMoney)} $`);
    const frac = stats.tank > 0 ? p.fuel / stats.tank : 0;
    const off = (276.5 * (1 - frac)).toFixed(1);
    if (hudCache.off !== off) { hudCache.off = off; $('boost-ring-fg').style.strokeDashoffset = off; }
    const empty = p.fuel <= 0.001 && !(p.nitroT > 0);
    if (hudCache.empty !== empty) { hudCache.empty = empty; $('btn-boost').classList.toggle('empty', empty); }
    for (const b of $('hud-skills').querySelectorAll('.skill-btn')) {
      const u = p.uses[b.dataset.id] || 0;
      const key = 'u_' + b.dataset.id;
      if (hudCache[key] !== u) { hudCache[key] = u; b.querySelector('.uses').textContent = u; b.classList.toggle('used', u <= 0); }
    }
    const bc = $('hud-skills').querySelector('.passive-chip[data-id="bounce"]');
    if (bc && hudCache.bounce !== p.bouncesLeft) {
      hudCache.bounce = p.bouncesLeft;
      bc.querySelector('.uses').textContent = p.bouncesLeft;
      bc.classList.toggle('spent', p.bouncesLeft <= 0);
    }
  }

  let hintTimer = null;
  function hint(msg, ms) {
    const h = $('hint');
    clearTimeout(hintTimer);
    if (!msg) { h.classList.remove('show'); return; }
    h.innerHTML = msg;
    h.classList.add('show');
    if (ms) hintTimer = setTimeout(() => h.classList.remove('show'), ms);
  }

  // ---------------------------------------------------------------- Initialisation
  function init(handlers) {
    H = handlers;
    document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { Sfx.click(); setTab(b.dataset.tab); }));
    for (const el of [$('btn-play'), ...document.querySelectorAll('.js-play')]) el.addEventListener('click', () => { Sfx.unlock(); H.play(); });
    $('btn-pause').addEventListener('pointerdown', e => { e.stopPropagation(); H.pause(); });
    $('btn-resume').addEventListener('click', () => H.resume());
    $('btn-restart').addEventListener('click', () => H.restart());
    $('btn-quit').addEventListener('click', () => H.quit());
    $('btn-res-hangar').addEventListener('click', () => H.toHangar());
    $('btn-res-again').addEventListener('click', () => H.again());

    $('tab-upgrades').addEventListener('click', e => {
      const b = e.target.closest('[data-buy]');
      if (b) buyUpgrade(b.dataset.buy);
    });
    $('tab-skills').addEventListener('click', e => {
      let b;
      if ((b = e.target.closest('[data-skillup]'))) upgradeSkill(b.dataset.skillup);
      else if ((b = e.target.closest('[data-equip]'))) equip(b.dataset.equip);
      else if ((b = e.target.closest('[data-unequip]'))) unequip(+b.dataset.unequip);
      else if ((b = e.target.closest('[data-unequip-id]'))) unequip(Save.data.slots.indexOf(b.dataset.unequipId));
    });
    $('tab-plane').addEventListener('click', onLook);
    $('tab-challenges').addEventListener('click', onChallenges);
    $('tab-challenges').addEventListener('change', e => { if (e.target.dataset.name != null) saveNames(); if (e.target.dataset.player != null) savePlayer(); });
    $('btn-res-share').addEventListener('click', () => H.shareLast());
    $('dialog').addEventListener('click', e => { if (e.target.id === 'dialog') closeDialog(); });
    for (const el of [$('btn-map'), ...document.querySelectorAll('.js-map')]) el.addEventListener('click', () => { Sfx.click(); renderMaps(); $('maps').classList.remove('hidden'); });
    $('btn-maps-close').addEventListener('click', () => $('maps').classList.add('hidden'));
    $('maps-list').addEventListener('click', e => {
      const c = e.target.closest('[data-map]');
      if (!c) { if (e.target.closest('.map-line.locked')) { Sfx.error(); toast('Cette carte est encore fermée'); } return; }
      Save.data.currentMap = c.dataset.map;
      Save.write();
      Sfx.click();
      H.mapChanged();
      $('maps').classList.add('hidden');
      renderMenu();
    });
    $('tab-options').addEventListener('click', e => {
      const b = e.target.closest('[data-opt]');
      if (b) onOption(b.dataset.opt);
    });

    // Boost
    const boost = $('btn-boost');
    const press = v => { H.setBoost(v); boost.classList.toggle('pressed', v); };
    boost.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { boost.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } press(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) boost.addEventListener(ev, () => press(false));
  }

  const TABS = ['upgrades', 'skills', 'plane', 'challenges', 'options'];
  function cycleTab(d) { setTab(TABS[(TABS.indexOf(currentTab) + d + TABS.length) % TABS.length]); Sfx.click(); }
  function openMaps() { renderMaps(); $('maps').classList.remove('hidden'); }
  function closeMaps() { $('maps').classList.add('hidden'); }
  function mapsOpen() { return !$('maps').classList.contains('hidden'); }

  G.UI = { init, cycleTab, openMaps, closeMaps, mapsOpen, overlayOpen, closeOverlays, showInvite, showCode, fmt, toast, vibrate, renderMenu, showMenu, hideMenu, showPause, hidePause, showResults, hideResults, buildHudSkills, updateHud, hint };
})(window);
