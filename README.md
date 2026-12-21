# Les Petits Plats — Projet 7

Application front-end réalisée en **JavaScript vanilla** dans le cadre du projet **OpenClassrooms — Les Petits Plats**, avec l’interface **Atelier Ardoise & Citron**.

[Voir la démo sur GitHub Pages](https://drgyz.github.io/Les-Petits-Plats/)

Au bout de trois secondes d’attente, un message propose de recharger la page. Si le téléchargement se termine entre-temps, le menu partagé s’ouvre automatiquement. Le catalogue et les filtres fonctionnent dès que les recettes sont chargées, même si le module de mesure est encore en cours de téléchargement.

Le projet compare **deux implémentations de la même recherche** sur un jeu de 50 recettes. Dans la démo, le sélecteur **Moteur du catalogue** dans le **Labo** permet de changer d’implémentation en conservant la requête et les filtres actifs.

Cliquez sur **Labo** pour ouvrir « Deux moteurs, une recherche ». Les deux moteurs utilisent la même requête et les mêmes filtres, sans changer l’affichage du catalogue. Si le texte est trop court, l’atelier propose « coco ». Il vérifie d’abord les identifiants et leur ordre, puis alterne le premier moteur de chaque série. La médiane de huit séries limite l’effet des fluctuations. Chaque série comporte 100 essais par moteur, moins pour les longues saisies. Ces mesures locales, hors rendu, ne désignent pas de gagnant universel. Le parcours indique combien de recettes restent après la recherche textuelle, la limite de durée et les filtres actifs. « Lire le code exécuté » affiche directement les deux fonctions chargées par la page. Les liens GitHub renvoient aux branches du projet initial.

Dans la liste de courses, cochez ce que vous avez déjà. « Télécharger le reste » crée un fichier texte avec les plats, les portions et les ingrédients encore à acheter. Les cases cochées restent privées.

Les deux moteurs reconnaissent les variantes connues du catalogue. Par exemple, « bananes » retrouve aussi les recettes dont l’ingrédient est « Banane ». Cette correspondance s’applique aussi au surlignage. La recherche distingue « œuf » de « bœuf » et « poire » de « poireau ». Essayez « poireaux » ou « patates douces » dans la recherche ou le filtre des ingrédients.

Pour répartir un ingrédient entre les plats, cochez « Voir les quantités par recette ». Avec `?recettes=15,18,19&parts=8`, les 3,28 L de lait se répartissent entre les crêpes (480 ml), le smoothie (80 cl) et le shake (2 L). La liste imprimée conserve les totaux.

Pendant les courses, « Masquer les ingrédients cochés » garde uniquement ce qui reste à prendre, y compris à l’impression. Décocher cette option permet de corriger un oubli sans perdre les autres coches.

## Lancer le projet

Le projet est **100% statique**. La première photo de recette se charge immédiatement. Les suivantes sont demandées à l’approche de la zone visible. Le filtrage conserve les photos des cartes toujours présentes.
Il n'y a **aucune installation npm** ni build à exécuter.

### Option 1 — VS Code + Live Server

1. Ouvrir le dossier du projet dans **VS Code**
2. Ouvrir `index.html`
3. Lancer **Open with Live Server**

### Option 2 — Serveur local Python

Depuis la racine du projet :

```bash
python -m http.server 5500 --bind 127.0.0.1
```

Puis ouvrir dans le navigateur :

```
http://127.0.0.1:5500/index.html
```

## Préparer un menu pour quatre

Les fiches du comparatif présentent la préparation en étapes numérotées, aussi sur papier. Les textes des 50 recettes ont été relus et les fins coupées des tartelettes et de la salade de mâche complétées à partir des ingrédients indiqués. Les numéros, durées et quantités du jeu de données sont conservés. Les listes de courses additionnent les ingrédients déclarés. Pour 20 plats, une ligne « À vérifier » rappelle les produits mentionnés uniquement dans les étapes, comme le jaune d’œuf de la carbonara. Elle précise aussi les accompagnements facultatifs. Ces rappels sont cochables, imprimables et inclus dans le texte à télécharger sans modifier les quantités calculées. L’eau de cuisson est omise.

Dans le placard, chaque ingrédient indique combien de recettes restent compatibles avec la recherche en cours. Utilisez les flèches gauche et droite pour parcourir les ingrédients, puis Espace pour modifier la sélection.

Dans « Lire la recette » du comparatif, cochez les étapes terminées. Chaque plat suit sa propre progression. Replier la recette ou ajuster les portions conserve les coches. Retirer le plat ou recharger la page les efface. Les liens partagés et les fiches imprimées restent vierges.

Ouvrez `index.html?recettes=1,3&parts=4` pour réunir la limonade de coco et le poulet coco réunionnais. Dépliez la liste de courses. Les deux recettes demandent au total 2 L de lait de coco. Cochez ce que vous avez déjà dans le placard.

![Deux recettes pour quatre personnes et leur liste de courses commune](docs/screenshots/menu.png)

Ajoutez jusqu’à trois recettes au comparatif, puis choisissez de 1 à 12 personnes. Les quantités sont recalculées depuis la recette de base. Les consignes précisent les proportions quand un ingrédient est utilisé en plusieurs fois, comme le beurre des galettes. La limonade compte le jus en citrons pressés, d’après sa préparation, et le smoothie à la fraise en cuillères. Les pièces et les cuillères affichent les fractions courantes exactes, par exemple 1/3 ou 1 1/2. Les mesures métriques et les autres quantités sont arrondies à deux décimales. Les étapes, les temps de cuisson et les quantités non renseignées restent inchangés. Sélectionnez « Chaque recette originale » pour revenir aux valeurs initiales.

La liste de courses additionne les masses (g et kg) et les volumes (ml, cl et litres) avant arrondi. Elle distingue les pièces, les cuillères et les quantités non précisées. Quelques variantes du catalogue comme « Banane » et « Bananes » sont regroupées dans la liste et les filtres. Une ligne cochée reste cochée tant que sa quantité ne change pas. Les coches restent en mémoire uniquement pendant la visite.

Après « Tout décocher », utilisez le même bouton pour retrouver les coches. Cette option reste disponible jusqu’à la prochaine coche, au changement de portions ou à la fermeture ou modification du comparatif.

Au troisième choix, les autres boutons de comparaison sont désactivés pour éviter de remplacer une recette sans prévenir. Retirez une recette pour libérer une place. Pendant une recherche, les recettes toujours visibles gardent leur carte et leur photo. Seuls les ingrédients repérés changent de place.

« Imprimer les fiches recettes » prépare une page par plat, avec le matériel, les ingrédients et la préparation complète. Si vous avez changé les portions, suivez les quantités de la liste. Une indication rappelle le nombre de personnes prévu dans le texte d’origine.

Fermez le panneau avec « Fermer » ou Échap pour retrouver la dernière recette ajoutée encore visible. Si vos filtres les masquent toutes, le focus rejoint le bouton du comparatif.

Les colonnes, les liens et les fiches imprimées suivent l’ordre de sélection. Retirer puis ajouter une recette la place en dernier.

### Partager un menu

Si le lien contient des doublons, des numéros inconnus ou plus de trois recettes, un message signale le menu partiel. Une quantité invalide ou ambiguë rétablit les portions originales. Le prochain partage reprend uniquement les choix valides.

Ajoutez jusqu’à trois recettes au comparatif et ajustez les portions. Ouvrez « Partager le menu » et copiez le lien proposé pour rouvrir le menu, par exemple `?recettes=1,3&parts=4`. Le lien conserve les recettes et le nombre de personnes. Le bouton Précédent retrouve les recettes dépliées, l’ouverture du comparatif et de la liste de courses, la durée, le moteur et les filtres du catalogue dans cette entrée de l’historique. Ces choix sont absents du lien partagé. Le site ne copie ni la recherche libre ni les cases cochées dans l’historique.

Pour emporter la liste, ouvrez « Liste de courses » et choisissez « Imprimer la liste ». La feuille reprend les recettes, les portions et la liste telle qu’elle est affichée, avec ou sans les lignes cochées. Les cartes de résultats sont masquées.

## Fonctionnalités principales

- Barre de recherche principale

- Recherche active à partir de **3 caractères**

- Recherche multi-mots (`poulet coco`). Chaque mot doit apparaître dans le texte indexé de la recette, qui regroupe le nom, la description, les ingrédients, l’appareil et les ustensiles.

- Les noms courts qui prêtent à confusion sont recherchés comme des mots entiers. « coco » retrouve les trois recettes à la noix de coco, sans retenir celles qui demandent simplement une cocotte. « eau » ne correspond ni à « couteau » ni à « morceaux ». Les fragments comme « cocot » restent utilisables.

- Normalisation du texte :
  - passage en minuscules
  - suppression des accents
  - suppression des caractères spéciaux
  - nettoyage des espaces

- Filtres dynamiques par tags :
  - ingrédients
  - appareils
  - ustensiles

- Mise à jour dynamique :
  - des recettes affichées
  - des listes de filtres

- Affichage du nombre de recettes correspondantes

- Le bouton « Lire toute la recette » déplie la préparation juste sous le bouton. La carte et le comparatif partagent le même état de lecture.

- Affichage d’un **état vide** si aucune recette ne correspond

- Si la recherche « pouelt coco » reste vide, le site propose « poulet coco » avec le nombre exact de recettes. La correction est facultative. Elle garde les autres mots, les filtres et la durée. Deux corrections possibles ou plusieurs mots inconnus désactivent la suggestion.

- Le raccourci **Voir aussi** reprend le dernier mot de la recherche et conserve les filtres et la durée. En l’absence de résultats, les suggestions indiquent combien de recettes retrouver en retirant un mot ou un critère. **Tout afficher** réinitialise la recherche.

Un **debounce** est appliqué aux champs de recherche afin d’éviter des recalculs inutiles lors de la saisie utilisateur.

Les deux moteurs acceptent une durée maximale inclusive de 15, 30, 45 ou 60 minutes. Pour le poisson à la tahitienne, la charlotte aux poires et la mousse au citron, l’attente indiquée dans les étapes dépasse la durée de la fiche. Le catalogue garde les données d’origine, affiche un minimum avec le motif de l’attente et écarte ces plats des filtres jusqu’à une heure. Les deux fiches sans durée connue restent visibles dans « Toute durée ». Les suggestions de recherche tiennent compte de la limite active.

## Objectifs du projet

- Intégrer une interface de recherche avec ingrédients du placard, filtres par tags et comparateur de recettes sur ordinateur et mobile
- Implémenter la **recherche principale** sur les recettes
- Implémenter des **filtres dynamiques par tags**
  - ingrédients
  - appareils
  - ustensiles

- Comparer **deux approches algorithmiques** pour la recherche principale (`searchFunctional` et `searchLoops`)
- Produire une **fiche d’investigation** avec benchmark et recommandation finale

## Stack technique

- HTML5
- CSS3 (interface adaptative sur ordinateur et mobile)
- JavaScript (vanilla)
- Jeu de 50 recettes dans un tableau JavaScript local (`src/data/recipes.js`)
- Images JPEG dans `public/assets/images`, avec chargement différé des images à proximité de la zone visible dès la deuxième carte
- Aucun framework JavaScript
- Aucun build tool

Le projet fonctionne **entièrement côté client**.

Les polices variables Plus Jakarta Sans, JetBrains Mono proviennent de Fontsource 5.3.1 (sous-ensemble latin). Les fichiers WOFF2 et leurs licences SIL OFL 1.1 sont dans `public/assets/fonts/`. Le navigateur charge les polices depuis le site.

## Bonnes pratiques appliquées

- Découpage du code en **fonctions réutilisables**
- Pré-calcul et **cache des blobs de recherche** pour limiter les traitements répétés
- Échappement du HTML avant injection dans le DOM afin de limiter les risques d’injection
- Séparation claire entre :
  - utilitaires
  - rendu
  - logique de recherche
  - gestion des filtres
  - initialisation

## Comparaison algorithmique

Deux implémentations ont été développées pour la **recherche principale uniquement**.

### 1) Approche fonctionnelle

`searchFunctional` utilise `filter` et `every` pour exprimer directement la condition de recherche. C’est le moteur sélectionné au chargement.

### 2) Approche par boucles natives

`searchLoops` utilise des boucles `for` et un `break` dès qu’un mot ne correspond pas. Les deux moteurs parcourent les recettes dans l’ordre du jeu de données et utilisent le même texte normalisé et le même filtrage par tags.

## Vérifier les résultats et lire le temps de filtrage

Le test compare les identifiants ordonnés renvoyés par les deux moteurs sur les 50 recettes du dépôt. Il couvre les accents, les recherches multi-mots, les trois types de filtres, les recherches vides et les recherches sans résultat. Il vérifie aussi le compteur du raccourci « coco ».

```bash
node --test
```

Node.js 20 ou supérieur suffit pour lancer ce contrôle depuis la racine du dépôt, sans installation de dépendances.

Les deux moteurs et le calcul des filtres partagent un index dans `src/search.js`. Chaque recette est indexée une seule fois. Pour modifier une recette, remplacez son objet afin de renouveler son index. Plusieurs variantes du même ingrédient dans une recette comptent pour une seule correspondance.

Sur les écrans de plus de 410 px, le bouton **Labo** affiche la durée d’une seule exécution de la recherche et des filtres sélectionnés. L’index est préparé au chargement. Le calcul des options de filtres et des suggestions, le rendu des cartes et le délai de saisie sont hors mesure. Le navigateur, le cache et l’échauffement du moteur JavaScript peuvent faire varier la valeur affichée.

Pour comparer les deux moteurs avec les données actuelles, lancez `node benchmark.mjs`. Le script vérifie les identifiants dans l’ordre pour six requêtes, prépare l’index et échauffe chaque moteur. Il alterne leur ordre de passage sur 20 séries de 1 200 recherches, puis affiche la médiane des temps moyens par requête. Seule la recherche principale est chronométrée. Le contexte JavaScript isolé de Node et le matériel influencent ces mesures. Elles ne prédisent pas le délai d’affichage dans un navigateur.

Le [résumé du benchmark de formation](benchmark_resultats.pdf) est conservé comme livrable historique. La démo affiche des mesures ponctuelles et le test ci-dessus vérifie l’équivalence des résultats.

## Parcours navigateur facultatif

Avec Node.js 24, depuis la racine du dépôt, Playwright vérifie le parcours à 320 et 1366 px sans serveur ni requêtes externes. Le moteur de test reste séparé de l’application.

```sh
npm install --prefix qa --no-save --package-lock=false playwright-core@1.66.1
node qa/node_modules/playwright-core/cli.js install chromium --only-shell
node qa/browser.cjs
```

Pour contrôler aussi l’accessibilité de quatre écrans à chaque largeur de bureau, ajoutez `axe-core@4.13.0` à la commande d’installation de Playwright et lancez `node qa/browser.cjs chromium --axe`. Un échec indique la règle et les éléments concernés. Ces contrôles automatiques ne remplacent pas un essai au clavier et au lecteur d’écran.

Si Chromium est déjà installé, définissez `CHROMIUM_PATH` avec le chemin de son exécutable et ignorez la commande d’installation du navigateur.

Pour exécuter le même parcours dans Firefox ou WebKit, installez les moteurs souhaités après Playwright.

```sh
node qa/node_modules/playwright-core/cli.js install firefox webkit
node qa/browser.cjs firefox
node qa/browser.cjs webkit
```

Chromium génère en mémoire des PDF A4 et Letter pour la liste et les trois fiches recettes. Le test vérifie la pagination des exemples avec des marges de 12 mm. Les résultats peuvent varier selon les réglages de l’imprimante.

Le test utilise les fichiers locaux. Chromium vérifie aussi un parcours tactile émulé à 360 pixels de largeur. Les vérifications sur les moteurs de bureau ne couvrent pas les appareils mobiles réels. Sous Windows, WebKit ignore certains liens avec Tab. Le test place alors directement le focus sur ces liens.

## Arborescence du projet

```
.
├── benchmark.mjs
├── index.html
├── public/
│   └── assets/
│       └── images/
├── src/
│   ├── app.js
│   ├── search.js
│   ├── engineLab.js
│   ├── menu.js
│   ├── data/
│   │   └── recipes.js
│   └── styles/
│       └── main.css
├── tests/
│   ├── load-app.mjs
│   ├── menu.test.mjs
│   └── search.test.mjs
├── README.md
├── Fiche_investigation_finale.pdf
├── Fiche_investigation_resume.pdf
└── benchmark_resultats.pdf
```

## Documents fournis

- **Fiche_investigation_finale.pdf**
  Document principal de comparaison des deux algorithmes

- **Fiche_investigation_resume.pdf**
  Version synthétique de la fiche d’investigation

- **benchmark_resultats.pdf**
  Résumé des mesures de performance réalisées

## Note sur les images

Dans certaines archives partagées, le dossier des images peut être retiré afin d’alléger le poids du projet.

Dans ce cas :

- l'application se lance correctement
- les fonctionnalités JavaScript restent testables
- les visuels des cartes et de la section hero ne s'affichent pas tant que les images ne sont pas replacées dans :

```
public/assets/images
```

## Auteur

Projet réalisé par **Yazan** dans le cadre de la formation **OpenClassrooms**.
