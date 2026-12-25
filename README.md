# Les Petits Plats — Projet 7

Application front-end réalisée en **JavaScript vanilla** dans le cadre du projet **OpenClassrooms — Les Petits Plats**, avec l’interface **Atelier Ardoise & Citron**.

[Voir la démo sur GitHub Pages](https://drgyz.github.io/Les-Petits-Plats/) · [Guide détaillé](docs/guide.md) · [Tests navigateur](qa/README.md)

![Recherche par ingrédient et premières recettes du catalogue](docs/screenshots/accueil.jpg)

## Lancer le projet

Depuis la racine du dépôt, lancez un serveur local. Le catalogue fonctionne sans installation npm ni compilation.

```bash
python -m http.server 5500 --bind 127.0.0.1
```

## Préparer un menu pour quatre

Ouvrez [le menu local](http://127.0.0.1:5500/index.html?recettes=1,3&parts=4) pour réunir la limonade de coco et le poulet coco réunionnais. Dépliez la liste de courses. Les deux recettes demandent au total 2 L de lait de coco. Cochez ce que vous avez déjà dans le placard. Choisissez « En premier » sur la fiche du poulet pour le placer en tête du menu et des fiches imprimées. Les courses et les étapes déjà cochées restent en place. Le lien reprend le nouvel ordre. En cuisine, « Continuer le menu » permet de passer du poulet à la limonade et de retrouver chaque recette à l’étape consultée. Après fermeture, chaque recette reprend à la première étape non cochée.

![Deux recettes pour quatre personnes et leur liste de courses commune](docs/screenshots/menu.png)

## Comparer les moteurs

Le projet compare **deux implémentations de la même recherche** sur un jeu de 50 recettes. Dans la démo, le sélecteur **Moteur du catalogue** dans le **Labo** permet de changer d’implémentation en conservant la requête et les filtres actifs.

Essayez « poulet coco », ouvrez le **Labo** et comparez les résultats dans leur ordre d’affichage. Le [guide](docs/guide.md) décrit les mesures, le calcul des quantités et les corrections apportées aux fiches.

Avec Node.js 20 ou plus récent, lancez les tests puis la mesure locale.

```sh
node --test
node benchmark.mjs
```

## Documents de formation

[Étude des deux algorithmes](Fiche_investigation_finale.pdf) · [Synthèse](Fiche_investigation_resume.pdf) · [Mesures historiques](benchmark_resultats.pdf)

Projet réalisé par **Yazan** dans le cadre de la formation **OpenClassrooms**.
