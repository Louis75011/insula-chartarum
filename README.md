# Insula Chartarum : Bestiarium TCG

**[Jouer en ligne](https://louis75011.github.io/insula-chartarum/)**

Aventure et duels de cartes, façon Pokémon Trading Card Game sur Game Boy : explorer une île, défier les clubs, collectionner les cartes.

## Principe

- 54 cartes : créatures et évolutions, énergies, dresseurs, objets et pièges.
- Un deck de 30 cartes, remis au départ par le Professeur Mason (feu, plante ou eau).
- Trois clubs, une citadelle, puis un deuxième monde.
- Boutique : boosters, cartes à l'unité, rachat des doublons.
- Une défaite ne fait perdre ni carte ni argent. La partie est sauvegardée dans le navigateur.

## Commandes

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Marcher | ZQSD, WASD, flèches | croix, stick | toucher la destination, pavé |
| Interagir | Espace, Entrée | A | bouton affiché |
| Menu | M, Échap | Start | bouton MENU |
| Choisir dans un menu ou un duel | souris, Tab | croix, A, B ferme | toucher |
| Plein écran | F | Select | bouton du titre |

## Lancer en local

```
python3 -m http.server 8080
```

## Structure

```
index.html            écrans et styles propres au jeu
css/tailwind.css      Tailwind compilé
js/jeu.js             sons, cartes, monde, duels, boutique
js/interface.js       menus, dialogues, éditeur de deck
js/extras.js          plein écran, version, hors ligne, manette
sw.js, manifest.webmanifest, icons/
```

## Mettre à jour

Un `git push` sur `main` redéploie le site. À chaque version, incrémenter `VERSION` dans `js/extras.js` et dans `sw.js`. Après l'ajout d'une classe Tailwind :

```
npx tailwindcss@3 -i in.css -o css/tailwind.css --minify --content "./index.html,./js/*.js"
```

## Crédits et licence

Code sous licence MIT, Louis Rouanet ([arx-systema.fr](https://arx-systema.fr)).

Hommage amateur, gratuit et non officiel, sans lien avec Nintendo, Creatures, GAME FREAK ou The Pokémon Company.
