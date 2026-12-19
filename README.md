# HYPERSLIDE

[**Jouer sur GitHub Pages**](https://pierre-yves-cmd.github.io/bubu-tobogan/)

![Départ au-dessus de la vallée](menu.jpg)

Suis le ruban jaune dans les six virages, saute sur la bande dorée et traverse la vallée en combinaison ailée. Seule la distance vers l’avant depuis le bout de la rampe compte. Un détour doit donc rapporter assez de vitesse ou de hauteur pour valoir le coup.

| Action | Clavier | Écran tactile |
|---|---|---|
| Piloter | ← → ou Q/D ou A/D | Glisser horizontalement |
| Plonger | ↑ ou Z ou W | Glisser vers le haut |
| Remonter | ↓ ou S | Glisser vers le bas |
| Impulsion puis FLOW à 100 | Espace | Bouton droit |
| Pause | Échap | II |

![Descente](race.jpg)
![Vol](flight.jpg)

Bubu danse sur la musique pendant environ huit secondes quand tu dépasses ton record local. Une égalité ne déclenche pas la danse. Rejouer coupe la musique.

![Bubu fête un nouveau record](victory.jpg)

## Trouver sa trajectoire

- Commence à tourner avant la corde, puis relâche pour éviter la paroi. La note dépend de toute la courbe. Sans impulsion, le départ en vol est automatique.
- À gauche, traverse les anneaux turquoise pour gagner de la hauteur. Au centre, frôle les tours pour charger le FLOW. À droite, arrive en descente sur un toit rose pour rebondir.
- Garde une réserve de vitesse. Si le pilote décroche, plonge brièvement. Le FLOW accélère sans protéger des collisions.
- Dépasse 1 000 m pour le Club du kilomètre. La ligne dorée marque le record. Le fantôme blanc rejoue la meilleure trajectoire sans collision.

## Records et préférences

Le vol libre utilise la graine 42. Le défi quotidien utilise la date UTC au lancement. Les trois meilleures distances, le fantôme, la langue, le son et la caméra sont conservés dans le navigateur via localStorage. Aucun compte ni classement distant. Effacer les données du site réinitialise ces informations. Caméra − désactive les variations de champ de vision et les traînées.

## Développement

Depuis le dossier du dépôt, lancer `python3 -m http.server 8000` et ouvrir http://localhost:8000 avec WebGL activé. Exécuter `node test.mjs` avec Node 22 ou supérieur. Aucun assemblage ni téléchargement de dépendances.

- `sim.mjs` contient la piste, la génération par secteurs, la dynamique et les collisions.
- `view.js` dessine la vallée et le pilote en WebGL. Les décors répétitifs sont regroupés par géométrie.
- `game.js` orchestre les commandes, les menus FR/EN, le son Web Audio et les sauvegardes. `index.html` porte la structure et les styles.

GitHub Pages publie la racine de la branche `gh-pages`. Après validation sur main, synchroniser avec `git push origin main:gh-pages`. Les chemins sont relatifs. Le fichier .nojekyll désactive Jekyll.

## Crédits

Modèle 3D de Bubu adapté du visuel fourni. Extrait musical « Bubu Dudi Dam Dam » fourni pour la danse. Autres sons générés par le jeu. Three.js r160 sous licence MIT (THREE-LICENSE). Barlow Condensed Black Italic de Jeremy Tribby, distribué par Fontsource sous licence OFL (FONT-LICENSE).
