# ✏️ Saut de ligne

Jeu de plateforme rythmique : un carré de papier avance tout seul sur les pages d'un cahier, et il faut sauter au bon moment pour éviter les piques, en suivant la musique.
Même univers que **Aéro Papier** (cahier à grands carreaux, encre bleue, surligneur). Aucune dépendance, aucune étape de build.

## Jouer en local

```bash
# depuis la racine du dépôt
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/saut-de-ligne/
```

On peut aussi ouvrir directement `saut-de-ligne/index.html` dans le navigateur. Les polices du cahier ne se chargent pas forcément de cette façon, mais le jeu marche quand même.

## Commandes

| Action | Clavier | Souris / tactile |
|---|---|---|
| Sauter (maintenir = enchaîner) | **Espace**, **↑**, **W**, **Z**, **Entrée** | clic / toucher |
| Avion : monter | maintenir | maintenir |
| Pause | **Échap** ou **P** | bouton en haut à gauche |
| Recommencer | **R** | menu pause |
| Entraînement on/off | **E** | menu pause |
| Poser / retirer un drapeau (entraînement) | **C** / **X** | boutons en bas à gauche |
| Couper le son | **M** | bouton dans le menu |

## Éléments du jeu

- **Piques** : on meurt si on les touche. **Blocs** : on peut marcher dessus, mais on s'écrase si on les prend de face.
- **Tremplin jaune** : envoie très haut, tout seul.
- **Anneau jaune** : appuyer dedans pour sauter en l'air. **Anneau bleu** : inverse la gravité.
- **Portails** : jaune = tête en bas, bleu = gravité normale, vert = avion, orange = carré.
- **Chevrons** : rose = rapide, violet = vitesse normale.
- **Étoiles dorées** : 3 par niveau. Elles ne comptent que si on finit le niveau en mode normal.
- **Entraînement** : des drapeaux se posent tout seuls (seulement là où on n'est pas condamné), on repart du dernier. La musique reprend au bon endroit.

## Niveaux

| # | Niveau | Difficulté | Tempo | Nouveautés |
|---|---|---|---|---|
| 1 | Dictée | Facile | 135 bpm | piques, blocs, tremplin, anneau |
| 2 | Récréation | Normal | 150 bpm | avion, anneau de gravité, plafond |
| 3 | Contrôle surprise | Difficile | 165 bpm | tête en bas, couloir d'avion hérissé |
| 4 | Bac blanc | Très difficile | 174 bpm | vitesse rapide, tout à la fois |

La musique est composée à la volée (WebAudio) à partir du tempo, de la tonalité et de la grille d'accords de chaque niveau. Le niveau avance de 4 carreaux par temps, donc les obstacles tombent en rythme.

## Créer ou modifier un niveau

Les niveaux sont dans `js/levels.js`. Chacun est une suite de morceaux dessinés en texte, une ligne par rangée de carreaux (la dernière ligne pose sur le sol) :

```
`|            ####
 |     ###    ####    ^
 |     ###    ####   ###  ^^  `,
```

`#` bloc · `=` demi-bloc · `^` pique · `v` pique au plafond · `o` tremplin · `*` anneau · `@` anneau de gravité · `G`/`N` gravité inversée/normale · `P`/`C` avion/carré · `>`/`<` rapide/normal · `$` étoile.
Les longs morceaux peuvent aussi être décrits par des rectangles avec `box(largeur, [[caractère, x0, x1, y0, y1], …])`.

Le vérificateur cherche une suite d'appuis qui termine chaque niveau, avec la même physique que le jeu :

```bash
node saut-de-ligne/tools/verifier.js        # décision toutes les 1/60 s
node saut-de-ligne/tools/verifier.js 3      # toutes les 50 ms : aucun passage au pixel près
node saut-de-ligne/tools/verifier.js 1 recre  # un seul niveau
```

## Structure

```
index.html        page, menus, styles
js/engine.js      physique et lecture des niveaux (sans navigateur, utilisé aussi par le vérificateur)
js/levels.js      les 4 niveaux
js/audio.js       musique générée et bruitages (WebAudio)
js/main.js        rendu Canvas, boucle de jeu, entraînement, sauvegarde (localStorage)
tools/verifier.js vérifie que les niveaux sont faisables
```
