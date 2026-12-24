# Les-Petits-Plats · Tests navigateur

[Retour au projet](../README.md)

Avec Node.js 24, depuis la racine du dépôt, Playwright vérifie le parcours à 320 et 1366 px sans serveur ni requêtes externes. Le moteur de test reste séparé de l’application.

```sh
npm install --prefix qa --no-save --package-lock=false playwright-core@1.66.1
node qa/node_modules/playwright-core/cli.js install chromium --only-shell
node qa/browser.cjs
```

Le parcours réduit les animations par défaut. Pour tester avec les animations habituelles, lancez `node qa/browser.cjs chromium --motion`. Dans les deux modes, le test change aussi la préférence en cours de navigation et vérifie la transition de la carte de recette.

Pour contrôler aussi l’accessibilité de neuf écrans, dont le remplacement d’un plat, le mode cuisine et les trois minuteurs simultanés, à chaque largeur de bureau, ajoutez `axe-core@4.13.0` à la commande d’installation de Playwright et lancez `node qa/browser.cjs chromium --axe`. Un échec indique la règle et les éléments concernés. Ces contrôles automatiques ne remplacent pas un essai au clavier et au lecteur d’écran.

Le contrôle du presse-papiers utilise un substitut local. Il compare le texte copié au fichier `courses.txt`, simule un refus de copie et vérifie que le changement de portions invalide une réponse tardive. Le maintien de l’écran allumé est également simulé. Le test vérifie la libération à la fermeture ou au changement d’onglet sans agir sur les réglages de la machine.

Si Chromium est déjà installé, définissez `CHROMIUM_PATH` avec le chemin de son exécutable et ignorez la commande d’installation du navigateur.

Pour exécuter le même parcours dans Firefox ou WebKit, installez les moteurs souhaités après Playwright.

```sh
node qa/node_modules/playwright-core/cli.js install firefox webkit
node qa/browser.cjs firefox
node qa/browser.cjs webkit
```

Chromium génère en mémoire des PDF A4 et Letter pour la liste et les trois fiches recettes. Le test vérifie la pagination des exemples avec des marges de 12 mm. Les résultats peuvent varier selon les réglages de l’imprimante.

Le test double aussi la taille de police racine et vérifie que les listes d’ingrédients du menu ne provoquent pas de défilement horizontal.

Chaque moteur vérifie aussi un parcours tactile à 360 px. Pour exécuter ce parcours seul, lancez `node qa/browser.cjs webkit --touch` ou remplacez `webkit` par `chromium` ou `firefox`. Firefox simule les gestes sur une fenêtre de bureau. Chromium et WebKit utilisent la fenêtre mobile émulée. Les vérifications sur les moteurs de bureau ne couvrent pas les appareils mobiles réels. Sous Windows, WebKit ignore certains liens avec Tab. Le test place alors directement le focus sur ces liens.

## Régénérer les aperçus

Les cartes et les miniatures du menu proposent une version WebP de 480 pixels en plus du JPEG de 800 pixels. Les deux formats sont fournis. Après avoir remplacé une photo source dans `public/assets/images`, régénérez les aperçus depuis la racine du dépôt. Si vous utilisez déjà Playwright, ajoutez `sharp@0.35.4` à sa commande d’installation pour conserver les autres outils.

```sh
npm install --prefix qa --no-save --package-lock=false sharp@0.35.4
node qa/previews.cjs
```
