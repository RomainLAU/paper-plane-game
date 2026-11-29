/* =====================================================================
   Saut de ligne — niveaux
   Chaque niveau est une suite de morceaux dessinés en texte : une ligne
   par rangée de carreaux (10 au maximum), la dernière ligne pose sur le
   sol. Tout ce qui est avant le « | » est ignoré (sert à l'alignement).

     #  bloc              =  demi-bloc          ^  pique       v  pique au plafond
     o  tremplin          *  anneau de saut     @  anneau qui inverse la gravité
     G  gravité inversée  N  gravité normale    P  avion       C  carré
     >  rapide            <  vitesse normale    $  étoile à ramasser

   La vitesse suit la musique : 1 temps = 4 carreaux (vitesse = bpm / 15).
   Les longs morceaux (avion, gravité) sont décrits par des rectangles avec
   box(largeur, [[caractère, x0, x1, y0, y1], …]) : y = 0 touche le sol.
   Vérifier qu'un niveau est faisable : node saut-de-ligne/tools/verifier.js
   ===================================================================== */
(function (root) {
  'use strict';

  const RUN = n => '|' + ' '.repeat(n);
  function box(w, items, h = 10) {
    const rows = Array.from({ length: h }, () => Array(w).fill(' '));
    for (const [ch, x0, x1 = x0, y0 = 0, y1 = y0] of items)
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) rows[h - 1 - y][x] = ch;
    return rows.map(r => '|' + r.join('')).join('\n');
  }

  const LEVELS = [
    // ------------------------------------------------------------------
    {
      id: 'dictee', name: 'Dictée', diff: 1, diffName: 'Facile',
      bpm: 135, ink: '#1d3487', tint: '#dfe5f7', paper: '#fbfcff',
      song: { root: 57, scale: 'major', prog: [0, 5, 3, 4], seed: 3 },
      notes: ['a b c d', 'Dictée n° 1', 'les accents !', '2 + 2 = 4', 'soigner l\'écriture', 'é è ê'],
      parts: [
        RUN(24),
        `|        ^       ^       `,
        `|        ^^      ^       `,
        `|            ##
         |    #       ##      ^   `,
        `|      ###   ###
         |###^^^^^^^^^^^^^^^     `,
        `|              $
         |
         |            #######
         |
         |
         |         o    ^^^       `,
        RUN(8),
        `|     *
         |
         |    ^^^^^       `,
        `|                     $
         |
         |
         |                ###
         |            #######
         |        ###########  ^^   `,
        `|         ^       ^
         |    #########  #####       `,
        `|        ^^      ^^      ^       `,
        `|              ####
         |       ####   ####
         |####   ####   ####   ^^   `,
        `|        $
         |
         |      *
         |
         |                   `,
        `|          ######
         |      ##
         |  ##                ^    `,
        `|    ^   ^^   ^       `,
        RUN(16),
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'recre', name: 'Récréation', diff: 2, diffName: 'Normal',
      bpm: 150, ink: '#1f7a4a', tint: '#d9f0e2', paper: '#fbfffc',
      song: { root: 52, scale: 'minor', prog: [0, 5, 2, 6], seed: 11 },
      notes: ['la cloche sonne', 'marelle : 1 2 3 4 5', 'chat perché', 'billes ×12', 'pas courir !', 'goûter'],
      parts: [
        RUN(20),
        `|    ^       ^^      ^^^     `,
        `|            ###
         |    ###     ###   ^ `,
        `|        ######
         |    o           ^^  `,
        `|    *
         |
         |   ^^^^^            `,
        `|              ###
         |        ###   ###
         |   ##   ### ^ ###      ^^^  `,
        RUN(4),
        // --- avion
        box(60, [
          ['#', 0, 59, 9], ['P', 2, 2, 1],
          ['#', 9, 11, 3, 5], ['#', 18, 20, 0, 1], ['#', 20, 22, 6, 7],
          ['^', 29, 36, 0], ['#', 37, 39, 4, 6], ['^', 41, 48, 0], ['$', 46, 46, 7], ['#', 50, 52, 3, 4],
        ]),
        box(30, [
          ['#', 0, 29, 9], ['#', 7, 9, 5, 6], ['#', 19, 21, 5, 6], ['#', 13, 15, 0, 2],
          ['^', 0, 12, 0], ['^', 16, 23, 0], ['$', 20, 20, 8], ['C', 26, 26, 1],
        ]),
        RUN(8),
        // --- retour au carré
        `|            ####
         |     ###    ####    ^
         |     ###    ####   ###  ^^  `,
        `|       ^^       ^^^         `,
        `|                 $
         |
         |
         |      o    ######   ^
         |   ####^^^^######   #       `,
        // --- anneaux et gravité
        box(26, [['*', 4, 4, 2], ['^', 3, 7, 0], ['@', 15, 15, 2], ['^', 13, 18, 0]], 3),
        box(32, [['v', 8, 10, 9], ['v', 18, 20, 9], ['N', 28, 28, 8]]),
        `|        ^^      ^^      ^^^     `,
        RUN(16),
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'controle', name: 'Contrôle surprise', diff: 3, diffName: 'Difficile',
      bpm: 165, ink: '#b3262f', tint: '#fbdcdf', paper: '#fffbfb',
      song: { root: 50, scale: 'minor', prog: [0, 3, 5, 4], seed: 27 },
      notes: ['sortez une feuille', 'interro !', 'x² + 2x + 1', 'pas de calculatrice', 'tournez la page', '/20'],
      parts: [
        RUN(20),
        `|    ^^^      ^^       ^^^       `,
        `|           ##       ####
         |    ##     ##   ^   ####  ^^^   `,
        // --- tête en bas
        box(34, [['#', 0, 33, 9], ['G', 2, 2, 1], ['^', 6, 9, 0], ['^', 17, 20, 0], ['^', 28, 31, 0]]),
        box(36, [['#', 0, 35, 9], ['v', 4, 5, 8], ['v', 12, 14, 8], ['#', 20, 21, 8], ['$', 17, 17, 5], ['v', 27, 28, 8], ['N', 32, 32, 8]]),
        `|      ^^       ^^^      ^^      `,
        // --- anneaux de gravité
        box(40, [['#', 0, 39, 9], ['@', 4, 4, 2], ['^', 3, 13, 0], ['@', 15, 15, 6], ['v', 17, 23, 8], ['^', 30, 32, 0]]),
        RUN(6),
        // --- avion serré
        box(66, [
          ['#', 0, 65, 9], ['v', 0, 65, 8], ['P', 2, 2, 1], ['^', 2, 56, 0],
          ['#', 6, 8, 3, 4], ['#', 14, 16, 6, 7], ['#', 21, 23, 1, 3], ['#', 29, 31, 4, 6],
          ['#', 34, 36, 1], ['#', 43, 45, 6, 7], ['$', 43, 43, 3], ['#', 52, 54, 1, 5], ['C', 60, 60, 5],
        ]),
        RUN(6),
        `|                ####
         |         ####   ####   ^^
         |  ####   ####   ####  ####    `,
        `|          $
         |
         |
         |      *
         |
         |   o          ^^^       `,
        `|    ^^^      ^^^      ^^^     `,
        `|                  ##
         |           ##     ##
         |    ##     ##     ##  ^^^    `,
        RUN(16),
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'bac', name: 'Bac blanc', diff: 4, diffName: 'Très difficile',
      bpm: 174, ink: '#5b2a86', tint: '#e9dcf6', paper: '#fdfbff',
      song: { root: 49, scale: 'minor', prog: [0, 6, 5, 4], seed: 42 },
      notes: ['coefficient 7', 'durée : 4 h', 'philosophie', 'il reste 10 min', 'posez les stylos', 'bon courage'],
      parts: [
        RUN(24),
        `|    ^^^     ^^^     ^^      ^^^   `,
        `|              ##
         |        ##    ##     ^^
         |  ##    ##    ##   ####   `,
        `|>                              `,
        `|     ^^       ^^^       ^^      ^^^      `,
        `|      *           *
         |
         |   ^^^^^^^^   ^^^^^^^^^     `,
        `|<   o         ^^      ^^^    `,
        // --- avion
        box(68, [
          ['#', 0, 67, 9], ['P', 2, 2, 1],
          ['^', 3, 9, 0], ['#', 10, 12, 0, 3], ['^', 13, 37, 0], ['#', 18, 20, 6, 8], ['#', 28, 30, 3, 5],
          ['#', 38, 40, 0, 4], ['^', 41, 55, 0], ['#', 46, 48, 4, 8], ['#', 56, 58, 0, 5], ['$', 57, 57, 7],
          ['^', 59, 61, 0], ['C', 64, 64, 2],
        ]),
        RUN(8),
        // --- tête en bas, rapide
        box(42, [['#', 0, 41, 9], ['G', 2, 2, 1], ['^', 6, 36, 0], ['$', 20, 20, 6]]),
        box(42, [['#', 0, 41, 9], ['v', 5, 6, 8], ['v', 14, 16, 8], ['@', 21, 21, 5], ['v', 25, 27, 8], ['^', 33, 35, 0]]),
        `|                ##
         |          ##    ##    ^^^
         |    ##    ##    ##   ####   `,
        `|>   ^^^       ^^^      ^^^      `,
        `|<         $
         |
         |
         |       *
         |
         |    o       ^^^^       `,
        `|   ^^      ^^^     ^^    ^^^   `,
        RUN(16),
      ],
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
