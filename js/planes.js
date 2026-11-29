/* Avions : modèles (évoluent avec le niveau), couleurs, motifs, traînées. Purement esthétique. */
(function (G) {
  'use strict';

  // Coordonnées en fraction de la longueur L, nez en (0.5, 0), y négatif = vers le haut.
  const MODELS = [
    { id: 'classic', name: 'Classique', level: 1,
      body: [[0.5, 0], [-0.45, 0.02], [-0.5, 0.17]],
      wing: [[0.5, 0], [-0.5, -0.3], [-0.38, 0.01]],
      folds: [[[0.46, -0.01], [-0.44, -0.12]]] },
    { id: 'glider', name: 'Planeur', level: 3,
      body: [[0.5, 0], [-0.4, 0.02], [-0.47, 0.13]],
      wing: [[0.5, 0], [0.08, -0.12], [-0.38, -0.36], [-0.5, -0.34], [-0.36, 0.01]],
      folds: [[[0.45, -0.01], [-0.42, -0.17]]] },
    { id: 'arrow', name: 'Flèche', level: 5,
      body: [[0.56, 0], [-0.46, 0.02], [-0.5, 0.11]],
      wing: [[0.56, 0], [-0.5, -0.22], [-0.42, 0.01]],
      folds: [[[0.5, -0.01], [-0.46, -0.08]], [[0.4, -0.02], [-0.47, -0.16]]] },
    { id: 'hawk', name: 'Faucon', level: 8,
      body: [[0.5, 0], [-0.3, 0.05], [-0.5, 0.21], [-0.44, 0.02]],
      wing: [[0.5, 0], [-0.38, -0.3], [-0.5, -0.3], [-0.4, 0.01]],
      extra: [[[-0.38, -0.3], [-0.47, -0.44], [-0.5, -0.3]]],
      folds: [[[0.46, -0.01], [-0.42, -0.13]]] },
    { id: 'delta', name: 'Delta', level: 12,
      body: [[0.5, 0], [-0.5, 0.0], [-0.5, 0.22]],
      wing: [[0.5, 0], [-0.5, -0.36], [-0.5, -0.06], [-0.3, 0.01]],
      nose: [[0.5, 0], [0.32, -0.06], [0.32, 0.04]],
      folds: [[[0.46, -0.01], [-0.48, -0.18]], [[0.3, -0.06], [-0.48, -0.3]]] },
    { id: 'jet', name: 'Jet', level: 16,
      body: [[0.5, 0], [0.3, 0.06], [-0.5, 0.13], [-0.5, 0.0]],
      wing: [[0.5, 0], [0.02, -0.08], [-0.33, -0.34], [-0.44, -0.34], [-0.3, 0.01]],
      extra: [[[-0.3, -0.02], [-0.47, -0.26], [-0.53, -0.26], [-0.5, 0.0]]],
      cockpit: true,
      folds: [[[0.44, -0.01], [-0.3, -0.08]]] },
    { id: 'phoenix', name: 'Phénix', level: 20,
      body: [[0.5, 0], [-0.3, 0.05], [-0.42, 0.2], [-0.55, 0.26], [-0.48, 0.1], [-0.56, 0.12], [-0.45, 0.01]],
      wing: [[0.5, 0], [0.1, -0.1], [-0.25, -0.3], [-0.42, -0.44], [-0.38, -0.3], [-0.52, -0.37], [-0.43, -0.2],
        [-0.55, -0.2], [-0.37, 0.01]],
      folds: [[[0.45, -0.01], [-0.3, -0.2]], [[0.2, -0.06], [-0.4, -0.32]]],
      aura: true },
    { id: 'albatros', name: 'Albatros', level: 25,
      body: [[0.5, 0], [-0.4, 0.02], [-0.48, 0.1]],
      wing: [[0.5, 0], [0.1, -0.06], [-0.35, -0.22], [-0.62, -0.25], [-0.4, 0.01]],
      folds: [[[0.45, -0.01], [-0.5, -0.18]]] },
    { id: 'stealth', name: 'Furtif', level: 30,
      body: [[0.55, 0], [-0.5, 0.03], [-0.45, 0.08]],
      wing: [[0.55, 0], [0.1, -0.05], [-0.2, -0.2], [-0.5, -0.2], [-0.35, -0.08], [-0.5, 0.01]],
      folds: [[[0.5, -0.01], [-0.2, -0.17]], [[0.1, -0.05], [-0.42, -0.06]]] },
    { id: 'biplane', name: 'Biplan', level: 35,
      body: [[0.5, 0], [-0.5, 0.02], [-0.55, 0.14], [-0.35, 0.04]],
      wing: [[0.35, -0.02], [-0.25, -0.2], [-0.4, -0.2], [-0.2, 0]],
      extra: [[[0.32, -0.32], [0.25, -0.37], [-0.35, -0.37], [-0.3, -0.32]], [[0.05, -0.2], [0.07, -0.33], [0.02, -0.33], [0, -0.2]], [[-0.22, -0.2], [-0.2, -0.33], [-0.25, -0.33], [-0.27, -0.2]]],
      folds: [[[0.3, -0.03], [-0.35, -0.17]]] },
    { id: 'concorde', name: 'Supersonique', level: 40,
      body: [[0.64, 0.02], [0.3, 0.05], [-0.5, 0.08], [-0.5, 0]],
      wing: [[0.35, 0], [-0.3, -0.25], [-0.52, -0.25], [-0.45, 0]],
      extra: [[[-0.35, -0.01], [-0.5, -0.3], [-0.55, -0.3], [-0.55, 0]]],
      cockpit: true,
      folds: [[[0.3, -0.01], [-0.42, -0.2]]] },
    { id: 'dragon', name: 'Dragon de papier', level: 50, aura: '#ff5d5d',
      body: [[0.5, 0], [-0.2, 0.05], [-0.45, 0.18], [-0.62, 0.3], [-0.5, 0.1], [-0.7, 0.12], [-0.42, 0.01]],
      wing: [[0.5, 0], [0.2, -0.1], [0.05, -0.32], [-0.08, -0.15], [-0.2, -0.44], [-0.3, -0.2], [-0.45, -0.46], [-0.5, -0.16], [-0.62, -0.1], [-0.4, 0.01]],
      folds: [[[0.45, -0.01], [-0.2, -0.2]], [[0.15, -0.08], [-0.4, -0.32]]] },
    { id: 'flyingwing', name: 'Aile volante', level: 37,
      body: [[0.42, 0.02], [-0.42, 0.06], [-0.5, 0.02]],
      wing: [[0.42, 0], [0.1, -0.12], [-0.25, -0.2], [-0.32, -0.12], [-0.42, -0.18], [-0.5, -0.08], [-0.42, 0.02]],
      folds: [[[0.38, -0.01], [-0.3, -0.14]]] },
    { id: 'gull', name: 'Mouette', level: 42,
      body: [[0.5, 0], [-0.35, 0.03], [-0.5, 0.1], [-0.4, 0.01]],
      wing: [[0.3, 0], [0.12, -0.2], [-0.05, -0.16], [-0.25, -0.34], [-0.4, -0.3], [-0.3, -0.12], [-0.2, 0]],
      folds: [[[0.12, -0.2], [-0.05, -0.02]], [[-0.25, -0.34], [-0.25, -0.02]]] },
    { id: 'propeller', name: 'Avion à hélice', level: 47, prop: true,
      body: [[0.5, 0], [0.42, 0.07], [-0.45, 0.07], [-0.5, -0.02], [0.42, -0.06]],
      wing: [[0.15, -0.04], [-0.05, -0.32], [-0.2, -0.32], [-0.12, -0.04]],
      extra: [[[-0.36, -0.04], [-0.48, -0.2], [-0.53, -0.2], [-0.5, -0.03]]],
      cockpit: true,
      folds: [[[0.05, -0.04], [-0.1, -0.3]]] },
    // ---- récompenses de défis (impossibles à acheter)
    { id: 'concorde', name: 'Concorde', reward: 'speed',
      body: [[0.58, 0.04], [0.45, 0.06], [-0.48, 0.05], [-0.52, 0], [0.45, -0.02]],
      wing: [[0.3, -0.01], [-0.42, -0.26], [-0.5, -0.24], [-0.44, 0]],
      extra: [[[-0.3, -0.02], [-0.46, -0.3], [-0.52, -0.3], [-0.5, -0.02]]],
      folds: [[[0.28, -0.01], [-0.4, -0.2]]] },
    { id: 'trophyplane', name: 'Avion trophée', reward: 'champion', aura: '#ffd23f',
      body: [[0.5, 0], [-0.3, 0.04], [-0.5, 0.16], [-0.44, 0.02]],
      wing: [[0.5, 0], [0.15, -0.1], [-0.05, -0.38], [-0.2, -0.22], [-0.38, -0.42], [-0.5, -0.2], [-0.4, 0.01]],
      folds: [[[0.45, -0.01], [-0.1, -0.3]], [[0.2, -0.06], [-0.35, -0.34]]] },
    // ---- exclusifs, achetés avec des diamants
    { id: 'boat', name: 'Bateau en papier', diamonds: 15,
      body: [[0.45, -0.08], [0.3, 0.1], [-0.3, 0.1], [-0.45, -0.08]],
      wing: [[0.02, -0.08], [0, -0.42], [-0.22, -0.08]],
      folds: [[[0, -0.42], [0, -0.08]], [[0.3, 0.1], [0.15, -0.08]], [[-0.3, 0.1], [-0.15, -0.08]]] },
    { id: 'bat', name: 'Chauve-souris', diamonds: 22,
      body: [[0.45, -0.02], [0.3, 0.06], [-0.2, 0.05], [-0.4, 0.02], [0.3, -0.06]],
      wing: [[0.25, 0], [0.18, -0.34], [0.05, -0.2], [-0.05, -0.32], [-0.15, -0.18], [-0.27, -0.28], [-0.32, -0.12], [-0.45, -0.16], [-0.35, 0]],
      folds: [[[0.18, -0.34], [0.05, 0]], [[-0.05, -0.32], [-0.1, 0]], [[-0.27, -0.28], [-0.25, 0]]] },
    { id: 'dragonfly', name: 'Libellule', diamonds: 26,
      body: [[0.5, 0], [0.4, 0.04], [-0.55, 0.03], [-0.55, -0.01], [0.4, -0.04]],
      wing: [[0.25, -0.02], [0.18, -0.32], [0.02, -0.34], [0.1, -0.02]],
      extra: [[[0.05, -0.02], [-0.08, -0.3], [-0.26, -0.3], [-0.06, -0.02]]],
      folds: [[[0.18, -0.02], [0.1, -0.3]]] },
    { id: 'shark', name: 'Requin', diamonds: 28,
      body: [[0.55, 0.02], [0.35, 0.1], [-0.25, 0.08], [-0.5, 0.2], [-0.42, 0.02], [-0.55, -0.12], [-0.25, -0.04], [0.35, -0.06]],
      wing: [[0.1, -0.05], [-0.08, -0.36], [-0.2, -0.05]],
      extra: [[[0.15, 0.06], [-0.02, 0.22], [-0.1, 0.07]]],
      folds: [[[0.35, -0.04], [0.35, 0.08]], [[0.3, -0.03], [0.3, 0.07]]] },
    { id: 'butterfly', name: 'Papillon', diamonds: 20,
      body: [[0.3, 0], [-0.35, 0.02], [-0.3, 0.06], [0.25, 0.04]],
      wing: [[0.15, 0], [0.25, -0.3], [0, -0.42], [-0.15, -0.2], [-0.35, -0.38], [-0.45, -0.15], [-0.25, 0]],
      folds: [[[0.05, -0.02], [0, -0.35]], [[-0.2, -0.02], [-0.32, -0.3]]] },
    { id: 'fish', name: 'Poisson volant', diamonds: 25,
      body: [[0.5, 0], [0.35, 0.08], [0, 0.1], [-0.3, 0.06], [-0.5, 0.2], [-0.45, 0.02]],
      wing: [[0.5, 0], [0.35, -0.08], [0, -0.1], [-0.3, -0.04], [-0.5, -0.2], [-0.45, 0.02], [0.1, 0.02]],
      extra: [[[0.1, -0.08], [-0.1, -0.38], [-0.22, -0.06]]],
      folds: [[[0.32, -0.06], [0.32, 0.06]]] },
    { id: 'swan', name: 'Cygne', diamonds: 30,
      body: [[0.56, -0.3], [0.48, -0.27], [0.35, -0.05], [0.1, 0.06], [-0.35, 0.06], [-0.52, -0.1], [-0.3, -0.02], [0.25, -0.02], [0.45, -0.23]],
      wing: [[0.12, 0], [-0.08, -0.36], [-0.42, -0.12], [-0.3, 0]],
      folds: [[[0.05, -0.02], [-0.1, -0.3]]] },
    { id: 'rocket', name: 'Fusée', diamonds: 35,
      body: [[0.58, 0], [0.38, -0.09], [-0.45, -0.09], [-0.45, 0.09], [0.38, 0.09]],
      wing: [[-0.2, -0.09], [-0.52, -0.3], [-0.52, -0.09]],
      extra: [[[-0.2, 0.09], [-0.52, 0.28], [-0.52, 0.09]]],
      cockpit: true,
      folds: [[[0.38, -0.08], [0.38, 0.08]], [[-0.1, -0.08], [-0.1, 0.08]]] },
    { id: 'ufo', name: 'Soucoupe', diamonds: 45,
      body: [[0.48, 0.02], [0.3, 0.09], [-0.3, 0.09], [-0.48, 0.02], [-0.3, -0.05], [0.3, -0.05]],
      wing: [[0.22, -0.05], [0.14, -0.17], [0, -0.21], [-0.14, -0.17], [-0.22, -0.05]],
      folds: [[[0.45, 0.02], [-0.45, 0.02]]], cockpit: true },
    { id: 'crane', name: 'Grue en origami', diamonds: 25,
      body: [[0.52, -0.22], [0.4, -0.06], [0.12, 0.06], [-0.3, 0.06], [-0.55, -0.24], [-0.3, -0.02], [0.18, -0.02], [0.44, -0.14]],
      wing: [[0.16, 0], [-0.02, -0.52], [-0.26, 0]],
      folds: [[[0.12, -0.01], [-0.05, -0.42]], [[0.4, -0.06], [0.52, -0.22]]] },
    { id: 'swallow', name: 'Hirondelle', diamonds: 30,
      body: [[0.5, 0], [-0.2, 0.04], [-0.58, 0.14], [-0.3, 0.02]],
      wing: [[0.5, 0], [0.05, -0.12], [-0.25, -0.34], [-0.15, -0.08], [-0.58, -0.16], [-0.3, 0.01]],
      folds: [[[0.45, -0.01], [-0.2, -0.1]]] },
    { id: 'shuttle', name: 'Navette', diamonds: 40,
      body: [[0.56, 0], [0.42, 0.08], [-0.5, 0.11], [-0.5, -0.02]],
      wing: [[0.32, -0.02], [-0.45, -0.3], [-0.5, -0.02]],
      extra: [[[-0.3, -0.04], [-0.48, -0.36], [-0.54, -0.36], [-0.52, -0.02]]],
      cockpit: true,
      folds: [[[0.3, -0.03], [-0.42, -0.24]]] },
  ];

  const COLORS = [
    { id: 'blanc', name: 'Blanc', level: 1, main: '#ffffff', shade: '#c9d6e6', line: '#8ea3bd', accent: '#3d8ff0' },
    { id: 'ciel', name: 'Ciel', level: 1, main: '#bfe4ff', shade: '#8cc3ea', line: '#4d8fc4', accent: '#ffffff' },
    { id: 'rose', name: 'Rose', level: 2, main: '#ffc9dc', shade: '#f29dbb', line: '#c9668b', accent: '#ffffff' },
    { id: 'menthe', name: 'Menthe', level: 2, main: '#c4f5d9', shade: '#8edcb0', line: '#4aa776', accent: '#ffffff' },
    { id: 'citron', name: 'Citron', level: 3, main: '#fff3a3', shade: '#f2dc63', line: '#bfa12a', accent: '#ff8a2b' },
    { id: 'orange', name: 'Orange', level: 4, main: '#ffc38a', shade: '#f49b52', line: '#c46a22', accent: '#ffffff' },
    { id: 'lavande', name: 'Lavande', level: 5, main: '#dccbff', shade: '#b69cf2', line: '#7c5cc4', accent: '#ffffff' },
    { id: 'rouge', name: 'Rouge', level: 6, main: '#ff6b6b', shade: '#d94646', line: '#9e2b2b', accent: '#ffe14d' },
    { id: 'kraft', name: 'Kraft', level: 7, main: '#d9b98c', shade: '#b8935f', line: '#7d5d33', accent: '#5a3d1e' },
    { id: 'nuit', name: 'Nuit', level: 9, main: '#2f3a5c', shade: '#1d243d', line: '#0f1426', accent: '#7fd3ff' },
    { id: 'or', name: 'Or', level: 14, main: '#ffd75e', shade: '#e0a92a', line: '#a87612', accent: '#fff6c2', shine: true },
    { id: 'arcenciel', name: 'Arc-en-ciel', level: 18, main: 'rainbow', shade: '#c9b6f2', line: '#7c5cc4', accent: '#ffffff' },
    { id: 'turquoise', name: 'Turquoise', level: 11, main: '#a8f0e6', shade: '#62cfc1', line: '#2a8f84', accent: '#ffffff' },
    { id: 'peche', name: 'Pêche', level: 12, main: '#ffd6bd', shade: '#f2ad85', line: '#b9724a', accent: '#ffffff' },
    { id: 'olive', name: 'Olive', level: 15, main: '#d3db92', shade: '#a8b35e', line: '#6f7a2c', accent: '#fff8e0' },
    { id: 'bordeaux', name: 'Bordeaux', level: 17, main: '#b2384f', shade: '#83213a', line: '#560f22', accent: '#ffd75e' },
    { id: 'argent', name: 'Argent', level: 21, main: '#e6eaf0', shade: '#b8c0cc', line: '#7a8494', accent: '#3d8ff0', shine: true },
    { id: 'ardoise', name: 'Ardoise', level: 24, main: '#7b879a', shade: '#5a6576', line: '#353e4c', accent: '#ffffff' },
    { id: 'sapin', name: 'Sapin', level: 27, main: '#3c8060', shade: '#285c44', line: '#163a2a', accent: '#ffe95c' },
    { id: 'platine', name: 'Platine', level: 32, main: '#f4f6fa', shade: '#d3d9e3', line: '#9aa4b4', accent: '#b46cff', shine: true },
    { id: 'obsidienne', name: 'Obsidienne', level: 40, main: '#272b35', shade: '#16181f', line: '#000000', accent: '#b46cff', shine: true },
    { id: 'aurore', name: 'Aurore boréale', level: 50, main: 'aurora', shade: '#2a4a6a', line: '#13233a', accent: '#ffffff' },
    { id: 'journal', name: 'Papier journal', level: 10, main: '#ebe6d9', shade: '#c9c2b0', line: '#7d7563', accent: '#3d3a33' },
    { id: 'moutarde', name: 'Moutarde', level: 13, main: '#ecc54e', shade: '#c79e2a', line: '#8a6a12', accent: '#ffffff' },
    { id: 'framboise', name: 'Framboise', level: 19, main: '#dd4a7c', shade: '#b02d5c', line: '#741538', accent: '#ffe3ee' },
    { id: 'lagon', name: 'Lagon', level: 23, main: '#39c9bb', shade: '#1f9a8e', line: '#0f5e57', accent: '#ffffff' },
    { id: 'chocolat', name: 'Chocolat', level: 29, main: '#7a5444', shade: '#573629', line: '#301c14', accent: '#f2d6b8' },
    { id: 'indigo', name: 'Indigo', level: 35, main: '#4a42d1', shade: '#302aa3', line: '#18145e', accent: '#d6d3ff' },
    { id: 'glacier', name: 'Glacier', level: 44, main: '#d6f6ff', shade: '#9fdcef', line: '#4a9ab3', accent: '#ffffff', shine: true },
    { id: 'medaille', name: 'Or massif', reward: 'race', main: '#f2c94c', shade: '#c9962a', line: '#7a5410', accent: '#fff6d0', shine: true },
    { id: 'rubis', name: 'Rubis', reward: 'champion', main: '#d61f45', shade: '#99102c', line: '#5c0718', accent: '#ffd23f', shine: true },
    { id: 'lunaire', name: 'Pierre de lune', reward: 'maps', main: '#dfe3ee', shade: '#a9b0c4', line: '#5f667c', accent: '#9fd3ff', shine: true },
    { id: 'aube', name: 'Aube', reward: 'streak', main: 'sunset', shade: '#d9573a', line: '#8a2a1e', accent: '#ffe95c' },
    { id: 'spectre', name: 'Spectre', reward: 'ghost', main: '#e9f3ff', shade: '#b9cde6', line: '#7d93b5', accent: '#ffffff', shine: true },
    { id: 'pastel', name: 'Pastel', diamonds: 9, main: 'pastel', shade: '#c9c2e8', line: '#7c74ad', accent: '#ffffff' },
    { id: 'rosegold', name: 'Or rose', diamonds: 11, main: '#f4c4b6', shade: '#d99b8a', line: '#9a5f50', accent: '#ffffff', shine: true },
    { id: 'vitrail', name: 'Vitrail', diamonds: 13, main: 'stained', shade: '#2a2a3a', line: '#111118', accent: '#ffffff' },
    { id: 'cameleon', name: 'Caméléon', diamonds: 14, main: 'chameleon', shade: '#4a7a3a', line: '#243d1c', accent: '#ffffff' },
    { id: 'meteore', name: 'Météore', diamonds: 16, main: 'meteor', shade: '#3a2a3a', line: '#1a1018', accent: '#ffb347' },
    { id: 'cuivre', name: 'Cuivre', diamonds: 9, main: '#e09a62', shade: '#b56a36', line: '#7a4219', accent: '#fff3e0', shine: true },
    { id: 'ocean', name: 'Océan', diamonds: 8, main: 'ocean', shade: '#1f6fa8', line: '#0f3f63', accent: '#ffffff' },
    { id: 'bonbon', name: 'Bonbon', diamonds: 8, main: 'candy', shade: '#f29dbb', line: '#c9668b', accent: '#ffffff' },
    { id: 'coucher', name: 'Coucher de soleil', diamonds: 10, main: 'sunset', shade: '#d9573a', line: '#8a2a1e', accent: '#ffffff' },
    { id: 'lave', name: 'Lave', diamonds: 12, main: 'lava', shade: '#8a1f10', line: '#3d0c05', accent: '#ffe066' },
    { id: 'neon', name: 'Néon', diamonds: 12, main: '#ff4ff0', shade: '#b828ab', line: '#6a0f63', accent: '#3dffe6', shine: true },
    { id: 'corail', name: 'Corail', diamonds: 6, main: '#ff9c86', shade: '#e06450', line: '#a83f2e', accent: '#fff3e0' },
    { id: 'encre', name: 'Encre', diamonds: 8, main: '#2a45a8', shade: '#13235e', line: '#0a1440', accent: '#ffe95c' },
    { id: 'holo', name: 'Holographique', diamonds: 10, main: 'holo', shade: '#c9d4f2', line: '#7a86b8', accent: '#ffffff', shine: true },
    { id: 'galaxie', name: 'Galaxie', diamonds: 12, main: 'galaxy', shade: '#2a1d5c', line: '#120a33', accent: '#ffffff' },
  ];

  const PATTERNS = [
    { id: 'none', name: 'Uni', level: 1 },
    { id: 'stripes', name: 'Rayures', level: 2 },
    { id: 'dots', name: 'Pois', level: 4 },
    { id: 'stars', name: 'Étoiles', level: 7 },
    { id: 'flames', name: 'Flammes', level: 10 },
    { id: 'checker', name: 'Damier', level: 13 },
    { id: 'zebra', name: 'Zèbre', level: 16 },
    { id: 'scales', name: 'Écailles', level: 19 },
    { id: 'bolts', name: 'Éclairs', level: 22 },
    { id: 'shooting', name: 'Étoiles filantes', level: 26 },
    { id: 'tartan', name: 'Écossais', level: 32 },
    { id: 'hexa', name: 'Nid d\'abeille', level: 38 },
    { id: 'constellation', name: 'Constellation', level: 45 },
    { id: 'barcode', name: 'Code-barres', diamonds: 5 },
    { id: 'dollars', name: 'Billets', diamonds: 6 },
    { id: 'camo', name: 'Camouflage', diamonds: 6 },
    { id: 'leopard', name: 'Léopard', diamonds: 8 },
    { id: 'creases', name: 'Origami', diamonds: 8 },
    { id: 'spiral', name: 'Tourbillon', diamonds: 10 },
    { id: 'hearts', name: 'Cœurs', diamonds: 5 },
    { id: 'seyes', name: 'Cahier', diamonds: 6 },
    { id: 'news', name: 'Journal', diamonds: 6 },
    { id: 'map', name: 'Carte au trésor', diamonds: 8 },
  ];

  const TRAILS = [
    { id: 'white', name: 'Blanche', level: 1, preview: ['#ffffff', '#ffffff'] },
    { id: 'sky', name: 'Bleue', level: 3, preview: ['#9fd8ff', '#3d8ff0'] },
    { id: 'fire', name: 'Feu', level: 6, preview: ['#ffe14d', '#ff4b2b'] },
    { id: 'neon', name: 'Néon', level: 9, preview: ['#3dffe6', '#ff3df2'] },
    { id: 'gold', name: 'Dorée', level: 13, preview: ['#fff3a0', '#e0a92a'] },
    { id: 'rainbow', name: 'Arc-en-ciel', level: 17, preview: ['#ff5d5d', '#5d7bff'] },
    { id: 'mint', name: 'Menthe', level: 20, preview: ['#c4f5d9', '#2fbf8a'] },
    { id: 'smoke', name: 'Fumée', level: 24, preview: ['#e8e9ef', '#9aa0ad'], dots: true, shape: 'puff' },
    { id: 'feather', name: 'Plumes', level: 28, preview: ['#ffffff', '#dbe3f7'], dots: true, shape: 'feather' },
    { id: 'ice', name: 'Givre', level: 34, preview: ['#e0f7ff', '#7fd3ff'] },
    { id: 'shadow', name: 'Ombre', level: 42, preview: ['#5a6075', '#1d243d'] },
    { id: 'comet', name: 'Comète', level: 50, preview: ['#ffffff', '#7fb8ff'], wide: true },
    { id: 'pixel', name: 'Pixels', diamonds: 8, preview: ['#5be37a', '#3d8ff0'], dots: true, shape: 'square' },
    { id: 'bubbles', name: 'Bulles', diamonds: 8, preview: ['#bfe9ff', '#ffffff'], dots: true, shape: 'ring' },
    { id: 'blueflame', name: 'Chalumeau', diamonds: 10, preview: ['#d6f3ff', '#3d6bff'] },
    { id: 'hearttrail', name: 'Petits cœurs', diamonds: 12, preview: ['#ff8fb0', '#ff4b7a'], dots: true, shape: 'heart' },
    { id: 'electric', name: 'Électrique', diamonds: 14, preview: ['#fffbe0', '#ffe14d'], jitter: true },
    { id: 'ink', name: 'Encre', diamonds: 8, preview: ['#2a45a8', '#13235e'], dots: true },
    // ---- flammes (vraies langues de feu qui vacillent)
    { id: 'flame', name: 'Flammes', level: 15, fx: 'flame', pal: ['#fff6c2', '#ffb02e', '#ff4b1f'], preview: ['#ffd23f', '#ff4b1f'] },
    { id: 'flamegreen', name: 'Feu follet', level: 33, fx: 'flame', pal: ['#f2ffe0', '#7dff5a', '#1fae4a'], preview: ['#c4ff9a', '#1fae4a'] },
    { id: 'flameblue', name: 'Flammes bleues', diamonds: 10, fx: 'flame', pal: ['#ffffff', '#7fd3ff', '#2a5bff'], preview: ['#bfe9ff', '#2a5bff'] },
    { id: 'flamepurple', name: 'Flammes mystiques', diamonds: 12, fx: 'flame', pal: ['#fbe9ff', '#c77dff', '#6a1fd1'], preview: ['#e9c4ff', '#6a1fd1'] },
    { id: 'flamepink', name: 'Flammes roses', diamonds: 12, fx: 'flame', pal: ['#fff0f6', '#ff8fc8', '#e0287a'], preview: ['#ffc4e1', '#e0287a'] },
    { id: 'flamerainbow', name: 'Flammes arc-en-ciel', diamonds: 20, fx: 'flame', pal: 'rainbow', preview: ['#ff5d5d', '#5d7bff'] },
    { id: 'flameshadow', name: "Flammes d'ombre", diamonds: 16, fx: 'flame', pal: ['#c9a0ff', '#4a2a7a', '#120a22'], dark: true, preview: ['#4a2a7a', '#120a22'] },
    // ---- autres effets
    { id: 'bolt', name: 'Foudre', diamonds: 14, fx: 'bolt', preview: ['#ffffff', '#7fd3ff'] },
    { id: 'stardust', name: "Poussière d'étoiles", level: 38, fx: 'stardust', preview: ['#fff3a0', '#9fd3ff'] },
    { id: 'ribbon', name: 'Ruban', level: 44, fx: 'ribbon', preview: ['#ff5d8a', '#3d8ff0'] },
    { id: 'snowflakes', name: 'Flocons', diamonds: 9, fx: 'glyph', glyphs: ['❄', '❅', '❆'], color: '#ffffff', preview: ['#ffffff', '#bfe9ff'] },
    { id: 'leaves', name: "Feuilles d'automne", diamonds: 9, fx: 'leaf', colors: ['#e8822e', '#c4561e', '#ffb347', '#a8783f'], preview: ['#ffb347', '#c4561e'] },
    { id: 'petals', name: 'Pétales de cerisier', diamonds: 10, fx: 'leaf', colors: ['#ffc9dc', '#ffb0c8', '#fff0f5'], preview: ['#ffe0ea', '#ff9cbc'] },
    { id: 'notes', name: 'Notes de musique', diamonds: 10, fx: 'glyph', glyphs: ['♪', '♫', '♬'], color: '#1d3487', preview: ['#3d8ff0', '#1d3487'] },
    { id: 'cranes', name: 'Nuée de grues', diamonds: 18, fx: 'cranes', preview: ['#ffffff', '#c9d6e6'] },
    { id: 'sparkle', name: 'Étincelles', diamonds: 10, preview: ['#fff3a0', '#ffffff'], dots: true },
    { id: 'confetti', name: 'Confettis', diamonds: 12, preview: ['#ff5d8a', '#3dd6f0'], dots: true },
    // ---- récompenses de défis
    { id: 'flamegold', name: "Flammes d'or", reward: 'far', fx: 'flame', pal: ['#fffbe0', '#ffd23f', '#d98a00'], preview: ['#fff3a0', '#d98a00'] },
    { id: 'medals', name: 'Pluie de médailles', reward: 'race', fx: 'glyph', glyphs: ['🏅', '🥇', '⭐'], color: '#ffd23f', preview: ['#ffe066', '#d98a00'] },
    { id: 'starstrail', name: 'Étoiles filantes', reward: 'stars', fx: 'stardust', preview: ['#ffffff', '#ffe14d'] },
  ];

  // Autocollants collés sur l'aile
  const DECALS = [
    { id: 'none', name: 'Aucun', level: 1, glyph: '' },
    { id: 'star', name: 'Étoile', level: 3, glyph: '⭐' },
    { id: 'heart', name: 'Cœur', level: 5, glyph: '❤️' },
    { id: 'smile', name: 'Sourire', level: 8, glyph: '😊' },
    { id: 'flower', name: 'Fleur', level: 9, glyph: '🌸' },
    { id: 'flame', name: 'Flamme', level: 12, glyph: '🔥' },
    { id: 'bolt', name: 'Éclair', level: 16, glyph: '⚡' },
    { id: 'eye', name: 'Œil', level: 20, glyph: '👁️' },
    { id: 'sun', name: 'Soleil', level: 24, glyph: '☀️' },
    { id: 'skull', name: 'Pirate', level: 28, glyph: '💀' },
    { id: 'crown', name: 'Couronne', level: 36, glyph: '👑' },
    { id: 'dragonhead', name: 'Dragon', level: 45, glyph: '🐉' },
    { id: 'seven', name: 'Numéro 7', diamonds: 4, glyph: '7️⃣' },
    { id: 'cat', name: 'Chat', diamonds: 5, glyph: '🐱' },
    { id: 'rainbow', name: 'Arc-en-ciel', diamonds: 6, glyph: '🌈' },
    { id: 'alien', name: 'Extraterrestre', diamonds: 6, glyph: '👽' },
    { id: 'rocketd', name: 'Fusée', diamonds: 8, glyph: '🚀' },
    { id: 'gem', name: 'Diamant', diamonds: 10, glyph: '💎' },
    // ---- récompenses de défis
    { id: 'trophy', name: 'Trophée', reward: 'race', glyph: '🏆' },
    { id: 'medal', name: 'Médaille', reward: 'champion', glyph: '🥇' },
    { id: 'calendar', name: 'Calendrier', reward: 'daily', glyph: '📅' },
    { id: 'ghostd', name: 'Petit fantôme', reward: 'ghost', glyph: '👻' },
    { id: 'handshake', name: 'Poignée de main', reward: 'friend', glyph: '🤝' },
    { id: 'dice', name: 'Dé', reward: 'duel', glyph: '🎲' },
    { id: 'moon', name: 'Lune', reward: 'moonfar', glyph: '🌙' },
    { id: 'globe', name: 'Globe', reward: 'mapsfar', glyph: '🌍' },
    { id: 'dove', name: 'Colombe', reward: 'noboost', glyph: '🕊️' },
    { id: 'boom', name: 'Boum', reward: 'crash', glyph: '💥' },
    { id: 'chrono', name: 'Chrono', reward: 'flighttime', glyph: '⏱️' },
    { id: 'peak', name: 'Sommet', reward: 'alt', glyph: '🏔️' },
    { id: 'school', name: 'Bonnet d\'âne', reward: 'prestige', glyph: '🎓' },
  ];

  // Effets appliqués sur l'avion (comme des enchantements)
  const EFFECTS = [
    { id: 'none', name: 'Aucun', level: 1 },
    { id: 'enchant', name: 'Enchanté', level: 18 },
    { id: 'neonfx', name: 'Contour néon', level: 26 },
    { id: 'frost', name: 'Givré', level: 34 },
    { id: 'glitter', name: 'Paillettes', level: 41 },
    { id: 'prism', name: 'Prisme', level: 48 },
    { id: 'love', name: 'Amoureux', diamonds: 15 },
    { id: 'ghost', name: 'Fantôme', diamonds: 18 },
    { id: 'shadowfx', name: 'Ombre', diamonds: 20 },
    { id: 'toxic', name: 'Toxique', diamonds: 20 },
    { id: 'electric', name: 'Électrique', diamonds: 25 },
    { id: 'onfire', name: 'En feu', diamonds: 25 },
    { id: 'cosmic', name: 'Cosmique', diamonds: 30 },
    // ---- récompenses de défis
    { id: 'crownfx', name: "Couronne d'or", reward: 'champion' },
    { id: 'halo', name: 'Auréole', reward: 'streak' },
    { id: 'speedfx', name: 'Mur du son', reward: 'speed' },
    { id: 'goldfx', name: 'Doré à la feuille', reward: 'prestige' },
  ];

  const byId = (list, id) => list.find(x => x.id === id);

  // Meilleur modèle débloqué pour un niveau donné
  function autoModel(level) {
    let m = MODELS[0];
    for (const x of MODELS) if (x.level && level >= x.level && x.level >= (m.level || 0)) m = x;
    return m;
  }
  // Un élément est disponible s'il est débloqué par le niveau, ou acheté avec des diamants
  function available(x, level, owned) {
    return x.diamonds || x.reward ? (owned || []).includes(x.id) : level >= x.level;
  }
  // toutes les apparences gagnées en réussissant un défi donné
  function rewardsOf(ch) {
    const out = [];
    for (const [kind, list] of [['model', MODELS], ['color', COLORS], ['pattern', PATTERNS], ['trail', TRAILS], ['decal', DECALS], ['effect', EFFECTS]]) {
      for (const x of list) if (x.reward === ch) out.push({ kind, item: x });
    }
    return out;
  }

  // Apparence effective (si un élément choisi n'est plus débloqué, on revient au défaut)
  function resolve(look, level) {
    look = look || {};
    const pick = (list, id, def) => { const x = byId(list, id); return x && available(x, level, look.owned) ? x : byId(list, def); };
    const model = look.model && look.model !== 'auto' ? pick(MODELS, look.model, 'classic') : autoModel(level);
    return {
      model,
      color: pick(COLORS, look.color, 'blanc'),
      pattern: pick(PATTERNS, look.pattern, 'none'),
      trail: pick(TRAILS, look.trail, 'white'),
      decal: pick(DECALS, look.decal, 'none'),
      effect: pick(EFFECTS, look.effect, 'none'),
      auto: !look.model || look.model === 'auto',
    };
  }

  // Tout ce qui se débloque entre deux niveaux (pour l'écran de résultats)
  function unlocksBetween(from, to) {
    const out = [];
    const add = (list, kind) => list.forEach(x => { if (x.level && x.level > from && x.level <= to) out.push(`${kind} ${x.name}`); });
    add(MODELS, 'Avion');
    add(COLORS, 'Couleur');
    add(PATTERNS, 'Motif');
    add(TRAILS, 'Traînée');
    add(DECALS, 'Autocollant');
    add(EFFECTS, 'Effet');
    return out;
  }

  // ---------------------------------------------------------------- Dessin
  // Nez plié : tout ce qui est devant le pli (x > 0.12) tourne vers le bas et se tasse
  let BEND = 0;
  const FOLD_X = 0.05;
  function df(x, y) {
    if (BEND <= 0 || x <= FOLD_X) return [x, y];
    const dx = (x - FOLD_X) * (1 - 0.25 * BEND), a = BEND * 1.7;
    return [FOLD_X + dx * Math.cos(a) - y * Math.sin(a) * 0.3, y + dx * Math.sin(a) + y * 0.15 * BEND];
  }
  function path(ctx, pts, L) {
    ctx.beginPath();
    pts.forEach(([x0, y0], i) => { const [x, y] = df(x0, y0); if (i) ctx.lineTo(x * L, y * L); else ctx.moveTo(x * L, y * L); });
    ctx.closePath();
  }

  // Avion écrasé : une boule de papier froissée (calcinée si l'avion a brûlé)
  function drawBall(ctx, L, look, burnt) {
    const r = L * 0.2, n = 11, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, k = 0.78 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.35;
      pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k - r * 0.75]);
    }
    const main = burnt ? '#3d3833' : (look.color.main.startsWith('#') ? look.color.main : look.color.shade);
    ctx.fillStyle = main;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    ctx.fillStyle = burnt ? '#2a2622' : look.color.shade;
    for (let i = 0; i < n; i += 3) {
      ctx.beginPath(); ctx.moveTo(0, -r * 0.75); ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[(i + 1) % n][0], pts[(i + 1) % n][1]); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = burnt ? '#1a1714' : look.color.line;
    ctx.lineWidth = Math.max(1, L * 0.02);
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
    ctx.lineWidth = Math.max(0.8, L * 0.012);
    ctx.beginPath();
    for (let i = 1; i < n; i += 2) { ctx.moveTo(pts[i][0] * 0.2, pts[i][1] * 0.2 - r * 0.6); ctx.lineTo(pts[i][0] * 0.85, pts[i][1] * 0.85 - r * 0.1); }
    ctx.stroke();
    if (burnt) {
      ctx.fillStyle = '#ff8a2b';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(pts[i * 2][0] * 0.7, pts[i * 2][1] * 0.7 - r * 0.2, Math.max(1, L * 0.02), 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function mainFill(ctx, color, L, time) {
    if (color.main === 'galaxy') {
      const g = ctx.createLinearGradient(-L * 0.5, -L * 0.4, L * 0.5, 0.05 * L);
      g.addColorStop(0, '#1b1046'); g.addColorStop(0.5, '#4a2a9a'); g.addColorStop(1, '#1f5fb8');
      return g;
    }
    const GRAD = {
      ocean: ['#9fe3ff', '#3d9be0', '#1f5fa8'], candy: ['#ffc9e3', '#fff3b8', '#bde9ff'],
      sunset: ['#ffd36b', '#ff8a5b', '#c2456b'], pastel: ['#ffd6e8', '#d6e4ff', '#d6ffe9', '#fff1c4'],
      meteor: ['#3a2a3a', '#7a2f2a', '#ff8a2b'],
    };
    if (GRAD[color.main]) {
      const g = ctx.createLinearGradient(-L * 0.5, -L * 0.4, L * 0.5, 0.05 * L);
      GRAD[color.main].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
      return g;
    }
    if (color.main === 'lava' || color.main === 'aurora') {
      const g = ctx.createLinearGradient(-L * 0.5, -L * 0.4, L * 0.5, 0);
      const t = (time || 0);
      const cols = color.main === 'lava' ? [[45, 100, 60], [15, 100, 50], [0, 85, 35]] : [[150, 80, 55], [190, 80, 50], [280, 70, 55]];
      for (let i = 0; i <= 4; i++) {
        const c = cols[(i + Math.floor(t * 1.5)) % 3], c2 = cols[(i + 1 + Math.floor(t * 1.5)) % 3], f = (t * 1.5) % 1;
        g.addColorStop(i / 4, `hsl(${c[0] + (c2[0] - c[0]) * f},${c[1]}%,${c[2] + (c2[2] - c[2]) * f}%)`);
      }
      return g;
    }
    if (color.main === 'chameleon') {
      const h = ((time || 0) * 40) % 360;
      const g = ctx.createLinearGradient(-L * 0.5, -L * 0.4, L * 0.5, 0);
      g.addColorStop(0, `hsl(${h},60%,55%)`); g.addColorStop(1, `hsl(${(h + 60) % 360},60%,45%)`);
      return g;
    }
    if (color.main === 'stained') return '#2a2a3a';
    if (color.main === 'holo') {
      const g = ctx.createLinearGradient(-L * 0.5, -L * 0.4, L * 0.5, 0);
      const h = (time || 0) * 90;
      for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `hsl(${(h + i * 70) % 360},85%,86%)`);
      return g;
    }
    if (color.main !== 'rainbow') return color.main;
    const g = ctx.createLinearGradient(-L * 0.5, -L * 0.4, L * 0.5, 0);
    const h = (time || 0) * 60;
    for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, `hsl(${(h + i * 60) % 360},90%,72%)`);
    return g;
  }

  function drawPattern(ctx, pattern, color, model, L) {
    if (pattern.id === 'none') return;
    ctx.save();
    path(ctx, model.wing, L);
    ctx.clip();
    ctx.fillStyle = color.accent;
    ctx.globalAlpha = 0.85;
    if (pattern.id === 'stripes') {
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath();
        const x0 = k * L * 0.22;
        ctx.moveTo(x0, 0.05 * L); ctx.lineTo(x0 + L * 0.08, 0.05 * L);
        ctx.lineTo(x0 - L * 0.12, -0.5 * L); ctx.lineTo(x0 - L * 0.2, -0.5 * L);
        ctx.fill();
      }
    } else if (pattern.id === 'dots') {
      for (let i = -5; i <= 5; i++) for (let j = 0; j <= 4; j++) {
        ctx.beginPath();
        ctx.arc(i * L * 0.12 + (j % 2) * L * 0.06, -j * L * 0.09, L * 0.025, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern.id === 'stars') {
      const pts = [[0.1, -0.06], [-0.15, -0.15], [-0.35, -0.24], [-0.05, -0.04], [-0.3, -0.08], [0.25, -0.03]];
      for (const [px, py] of pts) star(ctx, px * L, py * L, L * 0.045);
    } else if (pattern.id === 'flames') {
      ctx.fillStyle = '#ff7a1f';
      flame(ctx, L, 1);
      ctx.fillStyle = '#ffd23f';
      flame(ctx, L, 0.6);
    } else if (pattern.id === 'zebra') {
      ctx.fillStyle = '#1d243d';
      for (let k = -6; k <= 6; k++) {
        ctx.beginPath();
        const x0 = k * L * 0.13;
        ctx.moveTo(x0, 0.05 * L); ctx.quadraticCurveTo(x0 - L * 0.08, -0.2 * L, x0 - L * 0.02, -0.5 * L);
        ctx.lineTo(x0 + L * 0.03, -0.5 * L); ctx.quadraticCurveTo(x0 - L * 0.03, -0.2 * L, x0 + L * 0.05, 0.05 * L); ctx.fill();
      }
    } else if (pattern.id === 'scales') {
      ctx.strokeStyle = color.accent; ctx.lineWidth = Math.max(1, L * 0.012);
      for (let j = 0; j < 8; j++) for (let k = -6; k <= 6; k++) {
        ctx.beginPath(); ctx.arc(k * L * 0.08 + (j % 2) * L * 0.04, -j * L * 0.05, L * 0.04, 0, Math.PI); ctx.stroke();
      }
    } else if (pattern.id === 'bolts') {
      ctx.fillStyle = '#ffd23f';
      for (const [px, py] of [[0.2, -0.04], [-0.1, -0.12], [-0.35, -0.2]]) {
        ctx.beginPath(); ctx.moveTo(px * L, (py - 0.08) * L); ctx.lineTo((px - 0.05) * L, py * L); ctx.lineTo((px - 0.01) * L, py * L);
        ctx.lineTo((px - 0.05) * L, (py + 0.07) * L); ctx.lineTo((px + 0.04) * L, (py - 0.02) * L); ctx.lineTo(px * L, (py - 0.02) * L); ctx.closePath(); ctx.fill();
      }
    } else if (pattern.id === 'shooting') {
      for (const [px, py] of [[0.15, -0.05], [-0.2, -0.16], [-0.38, -0.26]]) {
        const g = ctx.createLinearGradient(px * L, py * L, (px + 0.25) * L, (py + 0.04) * L);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(px * L, (py - 0.01) * L, 0.25 * L, 0.02 * L);
        ctx.fillStyle = '#fff3a0'; star(ctx, px * L, py * L, L * 0.03);
      }
    } else if (pattern.id === 'tartan') {
      ctx.globalAlpha = 0.45;
      for (let k = -8; k <= 8; k++) { ctx.fillStyle = k % 2 ? '#b2384f' : '#2f6f4f'; ctx.fillRect(k * L * 0.07, -L, L * 0.025, 2 * L); }
      for (let j = 0; j < 10; j++) { ctx.fillStyle = j % 2 ? '#1d3487' : '#ffd23f'; ctx.fillRect(-L, -j * L * 0.05, 2 * L, L * 0.012); }
    } else if (pattern.id === 'hexa') {
      ctx.strokeStyle = color.accent; ctx.lineWidth = Math.max(1, L * 0.012);
      const r = L * 0.035;
      for (let j = 0; j < 8; j++) for (let k = -8; k <= 8; k++) {
        const cx = k * r * 1.75 + (j % 2) * r * 0.87, cy = -j * r * 1.5;
        ctx.beginPath();
        for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); }
        ctx.closePath(); ctx.stroke();
      }
    } else if (pattern.id === 'constellation') {
      const pts = [[0.25, -0.03], [0.05, -0.08], [-0.1, -0.05], [-0.2, -0.17], [-0.35, -0.12], [-0.4, -0.25]];
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, L * 0.008);
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * L, y * L) : ctx.moveTo(x * L, y * L))); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (const [x, y] of pts) star(ctx, x * L, y * L, L * 0.022);
    } else if (pattern.id === 'barcode') {
      ctx.fillStyle = '#1d243d';
      for (let k = 0; k < 18; k++) { const w = ((k * 7) % 3 + 1) * L * 0.006; ctx.fillRect(-0.35 * L + k * L * 0.03, -0.2 * L, w, 0.16 * L); }
    } else if (pattern.id === 'dollars') {
      ctx.fillStyle = '#2f8f4f'; ctx.font = `bold ${Math.round(L * 0.09)}px Atkinson, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const [px, py] of [[0.15, -0.05], [-0.1, -0.13], [-0.33, -0.22], [-0.05, -0.03], [-0.3, -0.07]]) ctx.fillText('$', px * L, py * L);
    } else if (pattern.id === 'camo') {
      const cols = ['#5a6b3a', '#3d4a28', '#8a8a5a'];
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = cols[i % 3];
        const x = (((i * 0.37) % 1) - 0.5) * L, y = -(((i * 0.53) % 1) * 0.4) * L;
        ctx.beginPath(); ctx.ellipse(x, y, L * 0.07, L * 0.035, i, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pattern.id === 'leopard') {
      for (let i = 0; i < 16; i++) {
        const x = (((i * 0.41) % 1) - 0.5) * L, y = -(((i * 0.67) % 1) * 0.4) * L;
        ctx.fillStyle = '#7a4b2a'; ctx.beginPath(); ctx.ellipse(x, y, L * 0.03, L * 0.024, i, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = Math.max(1, L * 0.01); ctx.beginPath(); ctx.arc(x, y, L * 0.035, 0.3, 2.4); ctx.stroke();
      }
    } else if (pattern.id === 'creases') {
      ctx.strokeStyle = color.line; ctx.globalAlpha = 0.6; ctx.lineWidth = Math.max(1, L * 0.01);
      ctx.beginPath();
      for (let k = -4; k <= 4; k++) { ctx.moveTo(k * L * 0.12, 0.05 * L); ctx.lineTo(k * L * 0.12 - L * 0.25, -0.5 * L); ctx.moveTo(k * L * 0.12, 0.05 * L); ctx.lineTo(k * L * 0.12 + L * 0.2, -0.5 * L); }
      ctx.stroke();
    } else if (pattern.id === 'spiral') {
      ctx.strokeStyle = color.accent; ctx.lineWidth = Math.max(1.2, L * 0.016);
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 7; a += 0.2) { const r = a * L * 0.012; ctx.lineTo(-0.12 * L + Math.cos(a) * r, -0.12 * L + Math.sin(a) * r * 0.7); }
      ctx.stroke();
    } else if (pattern.id === 'hearts') {
      ctx.fillStyle = '#ff5d8a';
      for (const [px, py] of [[0.15, -0.05], [-0.12, -0.14], [-0.32, -0.22], [-0.05, -0.03], [-0.28, -0.07]]) heart(ctx, px * L, py * L, L * 0.05);
    } else if (pattern.id === 'seyes') {
      ctx.globalAlpha = 1;
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle = j % 4 === 0 ? '#8aa3e0' : '#c4d1f1';
        ctx.fillRect(-L, -j * L * 0.035, 2 * L, Math.max(0.6, L * 0.006));
      }
      ctx.fillStyle = '#e2545e';
      ctx.fillRect(-L * 0.3, -L, Math.max(1, L * 0.012), 2 * L);
    } else if (pattern.id === 'news') {
      ctx.fillStyle = '#5a6075';
      for (let j = 1; j < 9; j++) for (let k = -5; k < 5; k++) {
        if ((j * 7 + k) % 5 === 0) continue;
        ctx.fillRect(k * L * 0.1, -j * L * 0.045, L * 0.08, Math.max(0.8, L * 0.012));
      }
      ctx.fillRect(-L * 0.3, -L * 0.42, L * 0.5, L * 0.03);
    } else if (pattern.id === 'map') {
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = Math.max(1, L * 0.018); ctx.setLineDash([L * 0.04, L * 0.03]);
      ctx.beginPath(); ctx.moveTo(0.35 * L, -0.02 * L); ctx.quadraticCurveTo(0, -0.25 * L, -0.15 * L, -0.08 * L); ctx.quadraticCurveTo(-0.3 * L, -0.02 * L, -0.33 * L, -0.2 * L); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1.5, L * 0.025);
      ctx.beginPath(); ctx.moveTo(-0.38 * L, -0.25 * L); ctx.lineTo(-0.3 * L, -0.17 * L); ctx.moveTo(-0.3 * L, -0.25 * L); ctx.lineTo(-0.38 * L, -0.17 * L); ctx.stroke();
    } else if (pattern.id === 'checker') {
      const c = L * 0.08;
      for (let i = -7; i <= 7; i++) for (let j = 0; j <= 6; j++) {
        if ((i + j) % 2) ctx.fillRect(i * c, -j * c, c, c);
      }
    }
    ctx.restore();
  }

  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  function heart(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.4, y - r * 0.2, x, y + r * 0.9);
    ctx.fill();
  }

  function flame(ctx, L, k) {
    ctx.beginPath();
    ctx.moveTo(-0.55 * L, 0);
    ctx.quadraticCurveTo(-0.2 * L, -0.02 * L * k, (-0.55 + 0.75 * k) * L, -0.03 * L);
    ctx.quadraticCurveTo(-0.25 * L, -0.12 * L * k, (-0.55 + 0.5 * k) * L, -0.2 * L * k);
    ctx.quadraticCurveTo(-0.35 * L, -0.25 * L * k, (-0.55 + 0.3 * k) * L, -0.38 * L * k);
    ctx.lineTo(-0.55 * L, -0.4 * L);
    ctx.closePath();
    ctx.fill();
  }

  // Dessine l'avion à l'origine, orienté vers +x. look = résultat de resolve().
  function draw(ctx, L, look, time, crumple, burnt) {
    const { model, color, pattern } = look;
    time = time || 0;
    if (crumple >= 0.95) { drawBall(ctx, L, look, burnt); return; }
    BEND = crumple || 0;
    const fx = look.effect && look.effect.id !== 'none' ? look.effect.id : null;
    if (fx) drawEffectBack(ctx, L, look, time, fx);
    const a0 = ctx.globalAlpha;
    if (fx === 'ghost') ctx.globalAlpha = a0 * (0.55 + 0.25 * Math.sin(time * 5));
    drawPlane(ctx, L, look, time);
    ctx.globalAlpha = a0;
    if (model.prop) {
      // hélice qui tourne
      const ph = (time * 40) % (Math.PI * 2);
      ctx.fillStyle = 'rgba(90,96,117,0.75)';
      ctx.beginPath(); ctx.ellipse(L * 0.52, 0, L * 0.02, L * 0.18 * Math.abs(Math.cos(ph)), 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(L * 0.52, 0, L * 0.02, L * 0.18 * Math.abs(Math.sin(ph)), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color.line; ctx.beginPath(); ctx.arc(L * 0.52, 0, L * 0.025, 0, Math.PI * 2); ctx.fill();
    }
    if (fx) drawEffectFront(ctx, L, look, time, fx);
    if (BEND > 0) {
      // partie repliée : plus sombre, avec des plis froissés
      ctx.save();
      path(ctx, model.wing, L);
      ctx.clip();
      ctx.fillStyle = `rgba(20,30,70,${0.12 + 0.2 * BEND})`;
      ctx.fillRect(FOLD_X * L, -L, L, 2 * L);
      ctx.strokeStyle = color.line; ctx.lineWidth = Math.max(1, L * 0.018);
      ctx.beginPath();
      ctx.moveTo(FOLD_X * L, -L * 0.4); ctx.lineTo(FOLD_X * L, L * 0.2);
      const n = 2 + Math.round(BEND * 3);
      for (let i = 1; i <= n; i++) {
        const xx = FOLD_X + (i / (n + 1)) * 0.3 * (1 - 0.45 * BEND);
        ctx.moveTo(xx * L, -L * 0.3); ctx.lineTo((xx + 0.04) * L, L * 0.3);
      }
      ctx.stroke();
      ctx.restore();
    }
    BEND = 0;
  }

  // ---------------------------------------------------------------- Effets (enchantements)
  const ehash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // points le long du contour de l'aile (pour accrocher flammes, éclairs, cristaux…)
  function edgePoints(model, n) {
    const pts = model.wing, out = [];
    for (let i = 0; i < n; i++) {
      const u = (i / n) * pts.length, k = Math.floor(u), f = u - k;
      const a = pts[k], b = pts[(k + 1) % pts.length];
      out.push(df(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f));
    }
    return out;
  }
  function glowPath(ctx, model, L, color, blur, width) {
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = blur;
    ctx.strokeStyle = color; ctx.lineWidth = width;
    path(ctx, model.wing, L); ctx.stroke();
    path(ctx, model.body, L); ctx.stroke();
    ctx.restore();
  }
  // derrière l'avion : halos et fumées
  function drawEffectBack(ctx, L, look, time, fx) {
    const m = look.model;
    if (fx === 'shadowfx') {
      for (let i = 0; i < 6; i++) {
        const t = (time * 0.8 + i / 6) % 1;
        ctx.fillStyle = `rgba(25,15,40,${0.35 * (1 - t)})`;
        ctx.beginPath(); ctx.arc((-0.3 + ehash(i) * 0.5 - t * 0.5) * L, (-0.1 - t * 0.25) * L, (0.08 + t * 0.12) * L, 0, Math.PI * 2); ctx.fill();
      }
    } else if (fx === 'cosmic') {
      const g = ctx.createRadialGradient(0, -L * 0.1, L * 0.05, 0, -L * 0.1, L * 0.7);
      g.addColorStop(0, 'rgba(120,80,255,0.35)'); g.addColorStop(1, 'rgba(120,80,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -L * 0.1, L * 0.7, 0, Math.PI * 2); ctx.fill();
    } else if (fx === 'onfire') {
      const g = ctx.createRadialGradient(0, -L * 0.1, L * 0.05, 0, -L * 0.1, L * 0.65);
      g.addColorStop(0, 'rgba(255,140,40,0.35)'); g.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -L * 0.1, L * 0.65, 0, Math.PI * 2); ctx.fill();
    } else if (fx === 'electric') {
      const g = ctx.createRadialGradient(0, -L * 0.1, L * 0.05, 0, -L * 0.1, L * 0.65);
      g.addColorStop(0, `rgba(120,200,255,${0.25 + 0.15 * Math.sin(time * 30)})`); g.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -L * 0.1, L * 0.65, 0, Math.PI * 2); ctx.fill();
    }
  }
  // par-dessus l'avion
  function drawEffectFront(ctx, L, look, time, fx) {
    const m = look.model;
    if (fx === 'enchant') {
      // reflet violet qui balaie l'avion, comme un objet enchanté
      ctx.save(); path(ctx, m.wing, L); ctx.clip();
      for (const off of [0, 0.55]) {
        const x0 = (((time * 0.5 + off) % 1.6) - 0.8) * L * 1.4;
        const g = ctx.createLinearGradient(x0 - L * 0.2, -L * 0.3, x0 + L * 0.2, L * 0.1);
        g.addColorStop(0, 'rgba(190,120,255,0)'); g.addColorStop(0.5, 'rgba(210,150,255,0.75)'); g.addColorStop(1, 'rgba(190,120,255,0)');
        ctx.fillStyle = g; ctx.fillRect(-L, -L, 2 * L, 2 * L);
      }
      ctx.restore();
      glowPath(ctx, m, L, 'rgba(180,110,255,0.6)', 10, 1.5);
    } else if (fx === 'neonfx') {
      const h = (time * 80) % 360;
      glowPath(ctx, m, L, `hsl(${h},100%,60%)`, 14, Math.max(1.5, L * 0.03));
    } else if (fx === 'prism') {
      ctx.save(); path(ctx, m.wing, L); ctx.clip();
      const g = ctx.createLinearGradient(-L * 0.5, 0, L * 0.5, -L * 0.3);
      for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsla(${(time * 120 + i * 60) % 360},100%,65%,0.45)`);
      ctx.fillStyle = g; ctx.fillRect(-L, -L, 2 * L, 2 * L); ctx.restore();
      glowPath(ctx, m, L, `hsla(${(time * 120) % 360},100%,70%,0.8)`, 12, 1.5);
    } else if (fx === 'frost') {
      glowPath(ctx, m, L, 'rgba(200,240,255,0.9)', 8, Math.max(1.5, L * 0.025));
      ctx.fillStyle = '#ffffff';
      for (const [x, y] of edgePoints(m, 10)) {
        const r = L * 0.035;
        ctx.save(); ctx.translate(x * L, y * L);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1, L * 0.012);
        ctx.beginPath();
        for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.moveTo(-Math.cos(a) * r, -Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.stroke(); ctx.restore();
      }
    } else if (fx === 'glitter') {
      for (let i = 0; i < 12; i++) {
        const tw = Math.max(0, Math.sin(time * 6 + i * 2.3));
        if (tw < 0.4) continue;
        const [x, y] = df((ehash(i) - 0.55) * 0.9, -ehash(i * 3.1) * 0.3);
        const r = L * 0.03 * tw;
        ctx.fillStyle = i % 2 ? '#fff6b0' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x * L, y * L - r * 2); ctx.quadraticCurveTo(x * L, y * L, x * L + r * 2, y * L); ctx.quadraticCurveTo(x * L, y * L, x * L, y * L + r * 2);
        ctx.quadraticCurveTo(x * L, y * L, x * L - r * 2, y * L); ctx.quadraticCurveTo(x * L, y * L, x * L, y * L - r * 2); ctx.fill();
      }
    } else if (fx === 'love') {
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.7 + i / 4) % 1;
        ctx.fillStyle = `rgba(255,80,130,${1 - t})`;
        heart(ctx, (-0.25 + i * 0.15) * L, (-0.2 - t * 0.45) * L, L * 0.05 * (0.6 + t * 0.5));
      }
    } else if (fx === 'ghost') {
      glowPath(ctx, m, L, 'rgba(220,235,255,0.7)', 16, 1);
    } else if (fx === 'shadowfx') {
      glowPath(ctx, m, L, 'rgba(60,20,90,0.8)', 14, Math.max(1.5, L * 0.025));
    } else if (fx === 'toxic') {
      glowPath(ctx, m, L, 'rgba(120,255,80,0.8)', 12, Math.max(1.5, L * 0.025));
      for (let i = 0; i < 5; i++) {
        const t = (time * 0.9 + i / 5) % 1;
        ctx.fillStyle = `rgba(140,255,90,${0.85 * (1 - t)})`;
        ctx.beginPath(); ctx.arc((-0.3 + i * 0.13) * L, (0.05 + t * 0.3) * L, L * 0.025 * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill();
      }
    } else if (fx === 'electric') {
      // petits arcs électriques qui crépitent sur le contour
      const seed = Math.floor(time * 15);
      const pts = edgePoints(m, 14).concat(m.body.map(([x, y]) => df(x, y)));
      ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
      for (let k = 0; k < 5; k++) {
        const i0 = Math.floor(ehash(seed * 3.1 + k) * pts.length);
        const [x0, y0] = pts[i0], [x1, y1] = pts[(i0 + 2 + Math.floor(ehash(seed + k * 7) * 3)) % pts.length];
        const mid = [(x0 + x1) / 2 + (ehash(seed * 1.7 + k) - 0.5) * 0.15, (y0 + y1) / 2 - 0.08 - ehash(seed * 2.9 + k) * 0.12];
        for (const [w, col] of [[Math.max(4, L * 0.08), 'rgba(110,190,255,0.35)'], [Math.max(1.5, L * 0.025), 'rgba(255,255,255,0.95)']]) {
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(x0 * L, y0 * L); ctx.lineTo(mid[0] * L, mid[1] * L); ctx.lineTo(x1 * L, y1 * L); ctx.stroke();
        }
      }
      ctx.restore();
      glowPath(ctx, m, L, 'rgba(140,210,255,0.8)', 10, 1.2);
    } else if (fx === 'onfire') {
      // petites flammes qui lèchent le dessus de l'aile
      const pts = edgePoints(m, 12).filter(([, y]) => y < -0.05);
      pts.forEach(([x, y], i) => {
        const fl = 0.7 + 0.4 * Math.sin(time * 18 + i * 1.9);
        const h = L * 0.14 * fl, w = L * 0.045;
        ctx.save(); ctx.translate(x * L, y * L);
        for (const [k, col] of [[1, '#ff5a1f'], [0.65, '#ffb02e'], [0.35, '#fff3b0']]) {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(-w * k, 0);
          ctx.quadraticCurveTo(-w * k, -h * k * 0.6, Math.sin(time * 9 + i) * w * 0.5, -h * k);
          ctx.quadraticCurveTo(w * k, -h * k * 0.6, w * k, 0); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      });
    } else if (fx === 'crownfx') {
      // couronne d'or qui flotte au-dessus de l'avion
      const y0 = -L * (0.5 + 0.03 * Math.sin(time * 3)), w = L * 0.17, h = L * 0.12;
      ctx.save(); ctx.translate(-L * 0.05, y0);
      ctx.shadowColor = 'rgba(255,210,63,0.8)'; ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a87410'; ctx.lineWidth = Math.max(1, L * 0.012);
      ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.75); ctx.lineTo(-w * 0.5, -h * 0.25); ctx.lineTo(0, -h);
      ctx.lineTo(w * 0.5, -h * 0.25); ctx.lineTo(w, -h * 0.75); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
      ctx.fillStyle = '#e2545e'; ctx.beginPath(); ctx.arc(0, -h * 0.3, L * 0.018, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d8ff0'; for (const sx of [-0.6, 0.6]) { ctx.beginPath(); ctx.arc(w * sx, -h * 0.2, L * 0.013, 0, Math.PI * 2); ctx.fill(); }
      const tw = (time * 1.5) % 1;
      ctx.fillStyle = `rgba(255,255,255,${1 - tw})`; star(ctx, w * 0.9, -h * (0.9 + tw * 0.5), L * 0.025);
      ctx.restore();
    } else if (fx === 'halo') {
      // auréole lumineuse
      const y0 = -L * (0.46 + 0.025 * Math.sin(time * 2.5));
      ctx.save();
      ctx.shadowColor = 'rgba(255,236,140,0.95)'; ctx.shadowBlur = 12;
      ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = Math.max(2, L * 0.03);
      ctx.beginPath(); ctx.ellipse(-L * 0.05, y0, L * 0.17, L * 0.045, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (fx === 'speedfx') {
      // cône de choc : arcs blancs devant le nez et lignes de vitesse
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const t = (time * 2.2 + i / 3) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - t)})`; ctx.lineWidth = Math.max(1.5, L * 0.025);
        ctx.beginPath(); ctx.ellipse(L * (0.45 - t * 0.9), -L * 0.05, L * (0.1 + t * 0.25), L * (0.25 + t * 0.35), 0, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(200,230,255,0.8)'; ctx.lineWidth = Math.max(1, L * 0.012);
      for (let i = 0; i < 4; i++) {
        const o = (time * 4 + i * 0.27) % 1, yy = (-0.35 + i * 0.13) * L;
        ctx.beginPath(); ctx.moveTo(L * (0.1 - o), yy); ctx.lineTo(L * (-0.2 - o), yy); ctx.stroke();
      }
      ctx.restore();
    } else if (fx === 'goldfx') {
      // feuille d'or qui brille + éclats
      ctx.save(); path(ctx, m.wing, L); ctx.clip();
      ctx.fillStyle = 'rgba(242,201,76,0.55)'; ctx.fillRect(-L, -L, 2 * L, 2 * L);
      const x0 = (((time * 0.6) % 1.6) - 0.8) * L * 1.4;
      const g = ctx.createLinearGradient(x0 - L * 0.15, -L * 0.3, x0 + L * 0.15, L * 0.1);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,240,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-L, -L, 2 * L, 2 * L);
      ctx.restore();
      glowPath(ctx, m, L, 'rgba(255,210,63,0.7)', 8, 1.5);
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.9 + i / 3) % 1;
        ctx.fillStyle = `rgba(255,236,140,${1 - t})`;
        star(ctx, (-0.4 + ehash(i + 7) * 0.8) * L, (-0.3 + ehash(i + 3) * 0.3 - t * 0.1) * L, L * 0.03 * (1 - t * 0.5));
      }
    } else if (fx === 'cosmic') {
      // petites étoiles en orbite autour de l'avion
      for (let i = 0; i < 5; i++) {
        const a = time * 2 + i * (Math.PI * 2 / 5);
        const x = Math.cos(a) * L * 0.55, y = -L * 0.1 + Math.sin(a) * L * 0.22;
        ctx.fillStyle = i % 2 ? '#c9b6ff' : '#ffffff';
        star(ctx, x, y, L * 0.035);
      }
    }
  }

  function drawPlane(ctx, L, look, time) {
    const { model, color, pattern } = look;
    if (model.aura) {
      const g = ctx.createRadialGradient(0, -L * 0.1, L * 0.05, 0, -L * 0.1, L * 0.75);
      const ac = typeof model.aura === 'string' ? model.aura : '#ffaa3c';
      const rr = parseInt(ac.slice(1, 3), 16), gg = parseInt(ac.slice(3, 5), 16), bb = parseInt(ac.slice(5, 7), 16);
      g.addColorStop(0, `rgba(${rr},${gg},${bb},${0.35 + 0.1 * Math.sin(time * 6)})`);
      g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -L * 0.1, L * 0.75, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineJoin = 'round';
    // Dessous / quille
    ctx.fillStyle = color.shade;
    path(ctx, model.body, L);
    ctx.fill();
    // Ailerons (derrière l'aile)
    if (model.extra) for (const e of model.extra) {
      ctx.fillStyle = color.shade;
      path(ctx, e, L);
      ctx.fill();
      ctx.strokeStyle = color.line; ctx.lineWidth = Math.max(1, L * 0.02); ctx.stroke();
    }
    // Aile
    ctx.fillStyle = mainFill(ctx, color, L, time);
    path(ctx, model.wing, L);
    ctx.fill();
    if (color.main === 'stained') {
      ctx.save(); path(ctx, model.wing, L); ctx.clip();
      const cols = ['#e2545e', '#3d8ff0', '#ffd23f', '#5be37a', '#b46cff', '#ff8a2b'];
      for (let i = 0; i < 18; i++) {
        const cx = (((i * 0.37) % 1) - 0.55) * L, cy = -(((i * 0.61) % 1) * 0.42) * L;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.moveTo(cx, cy - L * 0.07); ctx.lineTo(cx + L * 0.08, cy + L * 0.03); ctx.lineTo(cx - L * 0.07, cy + L * 0.05); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#111118'; ctx.lineWidth = Math.max(1, L * 0.014);
      ctx.beginPath();
      for (let i = 0; i < 18; i++) {
        const cx = (((i * 0.37) % 1) - 0.55) * L, cy = -(((i * 0.61) % 1) * 0.42) * L;
        ctx.moveTo(cx, cy - L * 0.07); ctx.lineTo(cx + L * 0.08, cy + L * 0.03); ctx.lineTo(cx - L * 0.07, cy + L * 0.05); ctx.closePath();
      }
      ctx.stroke(); ctx.restore();
    }
    if (color.main === 'galaxy') {
      ctx.save(); path(ctx, model.wing, L); ctx.clip();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 14; i++) {
        const sx = (((i * 0.37) % 1) - 0.5) * L, sy = -(((i * 0.61) % 1) * 0.4) * L;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 3 + i);
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.7, L * 0.008), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.restore();
    }
    drawPattern(ctx, pattern, color, model, L);
    if (look.decal && look.decal.glyph) {
      // centre approximatif de l'aile
      let cx = 0, cy = 0;
      for (const [x, y] of model.wing) { cx += x; cy += y; }
      cx /= model.wing.length; cy /= model.wing.length;
      const [dx, dy] = df(cx, cy);
      ctx.save();
      ctx.font = `${Math.round(L * 0.17)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(look.decal.glyph, dx * L, dy * L);
      ctx.restore();
    }
    if (color.shine) {
      ctx.save();
      path(ctx, model.wing, L);
      ctx.clip();
      const sx = ((time * 0.6) % 1.6 - 0.8) * L;
      const g = ctx.createLinearGradient(sx - L * 0.15, 0, sx + L * 0.15, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-L, -L, 2 * L, 2 * L);
      ctx.restore();
    }
    ctx.strokeStyle = color.line;
    ctx.lineWidth = Math.max(1, L * 0.022);
    path(ctx, model.wing, L);
    ctx.stroke();
    // Plis
    ctx.lineWidth = Math.max(0.8, L * 0.016);
    for (const f of model.folds) {
      const a = df(f[0][0], f[0][1]), b = df(f[1][0], f[1][1]);
      ctx.beginPath();
      ctx.moveTo(a[0] * L, a[1] * L);
      ctx.lineTo(b[0] * L, b[1] * L);
      ctx.stroke();
    }
    if (model.nose) {
      ctx.fillStyle = color.accent;
      path(ctx, model.nose, L);
      ctx.fill();
    }
    if (model.cockpit) {
      ctx.fillStyle = 'rgba(90,190,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(L * 0.25, -L * 0.035, L * 0.08, L * 0.03, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(L * 0.27, -L * 0.045, L * 0.03, L * 0.01, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------------------------------------------------------------- Dessin des traînées
  // pts : points à l'écran, du plus ancien au plus récent. k : échelle (1 en jeu, plus petit en miniature).
  const hsh = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  function flamePalette(tr, i, time) {
    if (tr.pal !== 'rainbow') return tr.pal;
    const h = (i * 18 + time * 160) % 360;
    return [`hsl(${h},100%,92%)`, `hsl(${h},100%,62%)`, `hsl(${(h + 40) % 360},100%,45%)`];
  }
  function rgba(hex, a) {
    if (hex.startsWith('hsl')) return hex.replace('hsl(', 'hsla(').replace(')', `,${a})`);
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  function drawTrail(ctx, pts, tr, time, k) {
    const n = pts.length;
    if (n < 2) return;
    if (G.Trails && !G.Trails.isLine(tr) && tr.fx !== 'ribbon') return; // les particules sont gérées par Trails
    k = k || 1;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (tr.fx === 'flame') {
      // langues de feu : plus grosses près de l'avion, elles vacillent et s'éteignent en arrière
      for (let i = 1; i < n; i++) {
        const f = i / n, p0 = pts[i - 1], p1 = pts[i];
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        const flick = 0.75 + 0.35 * Math.sin(time * 22 + i * 1.7) + 0.15 * hsh(i + Math.floor(time * 20));
        const len = (5 + f * 14) * flick * k, wid = (2 + f * 6) * k;
        const pal = flamePalette(tr, i, time);
        const x = p1.x + Math.sin(time * 9 + i) * (1 - f) * 3 * k, y = p1.y - (1 - f) * 6 * k;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(ang + Math.PI);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, len);
        g.addColorStop(0, rgba(pal[0], Math.min(1, 1.1 * f)));
        g.addColorStop(0.3, rgba(pal[1], Math.min(1, 1.05 * f)));
        g.addColorStop(0.75, rgba(pal[2], 0.7 * f));
        g.addColorStop(1, rgba(pal[2], 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-wid * 0.3, 0);
        ctx.quadraticCurveTo(len * 0.25, -wid, len, 0);
        ctx.quadraticCurveTo(len * 0.25, wid, -wid * 0.3, 0);
        ctx.fill();
        ctx.restore();
        // braises
        if (i % 4 === 0) {
          const e = hsh(i * 3.3 + Math.floor(time * 6));
          ctx.fillStyle = rgba(pal[1], (1 - f) * 0.9);
          ctx.beginPath(); ctx.arc(p1.x + (e - 0.5) * 10 * k, p1.y - (1 - f) * 14 * k - e * 6 * k, 1.3 * k, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (tr.fx === 'bolt') {
      // éclair qui crépite : tracé en zigzag redessiné plusieurs fois par seconde
      const seed = Math.floor(time * 14);
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, col] of [[7 * k, 'rgba(120,200,255,0.25)'], [3.5 * k, 'rgba(150,215,255,0.6)'], [1.5 * k, 'rgba(255,255,255,0.95)']]) {
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath();
        for (let i = 0; i < n; i += 2) {
          const f = i / n, j = (hsh(i * 1.7 + seed) - 0.5) * 10 * k * f;
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y + j); else ctx.lineTo(pts[i].x, pts[i].y + j);
        }
        ctx.stroke();
      }
    } else if (tr.fx === 'stardust') {
      for (let i = 1; i < n; i++) {
        const f = i / n, tw = 0.5 + 0.5 * Math.sin(time * 8 + i * 2.1);
        const r = (1 + hsh(i) * 3) * k * (0.5 + f * 0.5);
        const x = pts[i].x + (hsh(i * 2.1) - 0.5) * 14 * k * (1 - f), y = pts[i].y + (hsh(i * 3.7) - 0.5) * 14 * k * (1 - f);
        ctx.fillStyle = i % 3 ? `rgba(255,243,160,${f * tw})` : `rgba(159,211,255,${f * tw})`;
        ctx.beginPath();
        ctx.moveTo(x, y - r * 2); ctx.quadraticCurveTo(x, y, x + r * 2, y); ctx.quadraticCurveTo(x, y, x, y + r * 2);
        ctx.quadraticCurveTo(x, y, x - r * 2, y); ctx.quadraticCurveTo(x, y, x, y - r * 2); ctx.fill();
      }
    } else if (tr.fx === 'ribbon') {
      // ruban bicolore qui ondule
      for (const [col, ph] of [['rgba(255,93,138,', 0], ['rgba(61,143,240,', Math.PI]]) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const f = i / n, w = Math.sin(time * 5 + i * 0.35 + ph) * 6 * k * f;
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y + w); else ctx.lineTo(pts[i].x, pts[i].y + w);
        }
        ctx.strokeStyle = col + '0.85)'; ctx.lineWidth = 4 * k; ctx.stroke();
      }
    } else if (tr.fx === 'glyph') {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 2; i < n; i += 3) {
        const f = i / n, g = tr.glyphs[i % tr.glyphs.length];
        ctx.font = `${Math.round((9 + f * 7) * k)}px Atkinson, "Segoe UI Symbol", sans-serif`;
        ctx.fillStyle = rgba(tr.color, f * 0.95);
        const x = pts[i].x, y = pts[i].y + Math.sin(time * 3 + i) * 4 * k * (1 - f);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 2 + i) * 0.4); ctx.fillText(g, 0, 0); ctx.restore();
      }
    } else if (tr.fx === 'leaf') {
      for (let i = 2; i < n; i += 2) {
        const f = i / n;
        const x = pts[i].x + Math.sin(time * 2 + i) * 5 * k * (1 - f), y = pts[i].y + (1 - f) * 10 * k + Math.cos(time * 3 + i) * 3 * k;
        ctx.fillStyle = rgba(tr.colors[i % tr.colors.length], 0.25 + f * 0.75);
        ctx.save(); ctx.translate(x, y); ctx.rotate(time * 3 + i * 1.3);
        ctx.beginPath(); ctx.ellipse(0, 0, 4.5 * k, 2.2 * k, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (tr.fx === 'cranes') {
      // petites grues en papier qui suivent l'avion en battant des ailes
      for (let i = 4; i < n; i += 6) {
        const f = i / n, s = (3 + f * 4) * k, flap = Math.sin(time * 10 + i) * 0.6;
        const x = pts[i].x, y = pts[i].y + Math.sin(time * 2 + i) * 6 * k;
        ctx.fillStyle = `rgba(255,255,255,${0.4 + f * 0.6})`; ctx.strokeStyle = `rgba(142,163,189,${0.4 + f * 0.6})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x - s, y - s * (0.6 + flap)); ctx.lineTo(x - s * 0.4, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x - s * 0.8, y + s * 0.4); ctx.lineTo(x - s * 0.4, y); ctx.closePath(); ctx.fill();
      }
    } else if (tr.dots) {
      for (let i = 1; i < n; i += (tr.shape === 'puff' || tr.shape === 'feather') ? 2 : 1) {
        const f = i / n, a = f * 0.9;
        const col = trailColor(tr, n - i, n, a, time);
        const x = pts[i].x, y = pts[i].y;
        const jx = tr.id === 'ink' ? 0 : Math.sin(i * 12.9) * 3 * k, jy = tr.id === 'ink' ? 0 : Math.cos(i * 7.7) * 3 * k;
        ctx.fillStyle = col; ctx.strokeStyle = col;
        if (tr.shape === 'puff') { ctx.beginPath(); ctx.arc(x, y, (2 + (1 - f) * 7) * k, 0, Math.PI * 2); ctx.fill(); }
        else if (tr.shape === 'feather') { ctx.save(); ctx.translate(x + jx, y + jy); ctx.rotate(i * 0.9); ctx.beginPath(); ctx.ellipse(0, 0, 5 * k, 1.8 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        else if (tr.shape === 'square') { const r = (2 + (i % 3)) * k; ctx.fillRect(Math.round((x + jx) / 4) * 4, Math.round((y + jy) / 4) * 4, r, r); }
        else if (tr.shape === 'ring') { ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + jx, y + jy, (1.5 + (i % 4)) * k, 0, Math.PI * 2); ctx.stroke(); }
        else if (tr.shape === 'heart') {
          const r = (3 + (i % 2)) * k; ctx.beginPath(); ctx.moveTo(x + jx, y + jy + r);
          ctx.bezierCurveTo(x + jx - r * 1.4, y + jy - r * 0.2, x + jx - r * 0.6, y + jy - r * 1.3, x + jx, y + jy - r * 0.4);
          ctx.bezierCurveTo(x + jx + r * 0.6, y + jy - r * 1.3, x + jx + r * 1.4, y + jy - r * 0.2, x + jx, y + jy + r); ctx.fill();
        } else {
          const r = (tr.id === 'ink' ? 1.5 + f * 4 : 1.2 + ((i * 7) % 3)) * k;
          ctx.beginPath(); ctx.arc(x + jx, y + jy, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      const strong = tr.id !== 'white';
      for (let i = 1; i < n; i++) {
        const a = (i / n) * (strong ? 0.8 : 0.55);
        ctx.strokeStyle = trailColor(tr, n - i, n, a, time);
        ctx.lineWidth = (1 + (i / n) * (strong ? 4 : 2.5)) * (tr.wide ? 2.2 : 1) * k;
        const jit = tr.jitter ? () => (Math.random() - 0.5) * 6 * k : () => 0;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x + jit(), pts[i - 1].y + jit());
        ctx.lineTo(pts[i].x + jit(), pts[i].y + jit());
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Couleur d'un segment de traînée (i/n = position, a = opacité)
  function trailColor(trail, i, n, a, time) {
    const t = i / n;
    switch (trail.id) {
      case 'sky': return `rgba(${Math.round(160 - 90 * t)},${Math.round(215 - 60 * t)},255,${a})`;
      case 'fire': return `hsla(${Math.round(55 - 45 * t)},100%,${Math.round(65 - 10 * t)}%,${a})`;
      case 'neon': return `hsla(${Math.round(175 + 130 * t)},100%,62%,${a})`;
      case 'gold': return `hsla(45,100%,${Math.round(75 - 15 * t)}%,${a})`;
      case 'rainbow': return `hsla(${Math.round((i * 14 + time * 180) % 360)},95%,62%,${a})`;
      case 'ink': return `rgba(29,52,135,${a})`;
      case 'mint': return `hsla(${Math.round(150 + 10 * t)},70%,${Math.round(78 - 25 * t)}%,${a})`;
      case 'smoke': return `rgba(${Math.round(230 - 70 * t)},${Math.round(232 - 70 * t)},${Math.round(238 - 70 * t)},${a * 0.7})`;
      case 'feather': return `rgba(255,255,255,${a})`;
      case 'ice': return `hsla(195,100%,${Math.round(92 - 30 * t)}%,${a})`;
      case 'shadow': return `rgba(${Math.round(90 - 60 * t)},${Math.round(96 - 60 * t)},${Math.round(117 - 60 * t)},${a})`;
      case 'comet': return `hsla(215,100%,${Math.round(98 - 30 * t)}%,${a})`;
      case 'pixel': return i % 2 ? `rgba(91,227,122,${a})` : `rgba(61,143,240,${a})`;
      case 'bubbles': return `rgba(190,233,255,${a})`;
      case 'blueflame': return `hsla(${Math.round(195 + 35 * t)},100%,${Math.round(88 - 30 * t)}%,${a})`;
      case 'hearttrail': return `hsla(${Math.round(340 + (i % 3) * 5)},95%,70%,${a})`;
      case 'electric': return `hsla(52,100%,${Math.round(90 - 20 * t)}%,${a})`;
      case 'sparkle': return i % 3 === 0 ? `rgba(255,255,255,${a})` : `hsla(48,100%,${70 + (i % 2) * 15}%,${a})`;
      case 'confetti': return `hsla(${Math.round((Math.sin(i * 91.7) * 43758.5453 % 1 + 1) % 1 * 360)},90%,60%,${a})`;
      default: return `rgba(255,255,255,${a})`;
    }
  }

  G.Planes = { MODELS, COLORS, PATTERNS, TRAILS, DECALS, EFFECTS, drawTrail, resolve, autoModel, available, rewardsOf, unlocksBetween, draw, trailColor };
})(typeof window !== 'undefined' ? window : globalThis);
