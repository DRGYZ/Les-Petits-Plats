# Les Petits Plats — Projet 7 · Guide

[Retour au projet](../README.md) · [Tests navigateur](../qa/README.md)

## Lancer le projet

Le projet est **100% statique**. La première photo de recette se charge immédiatement. Les suivantes sont demandées à l’approche de la zone visible. Le catalogue réutilise les cartes et leurs photos quand vous retirez un filtre. Si les deux formats d’une photo ont échoué, son retour dans les résultats déclenche un nouvel essai.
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

Au bout de trois secondes d’attente, un message propose de recharger la page. Si le téléchargement se termine entre-temps, le menu partagé s’ouvre automatiquement. Le catalogue et les filtres fonctionnent dès que les recettes sont chargées, même si le module de mesure est encore en cours de téléchargement.

## Retrouver une recette avec les ingrédients disponibles

Une recherche place d’abord le titre exact, puis les titres qui contiennent tous les termes recherchés. Pour « sucre glace », les recettes qui indiquent cet ingrédient passent ensuite devant celles qui mentionnent le sucre et une boule de glace séparément. Chaque groupe conserve l’ordre du catalogue. « Limonade » passe ainsi devant « Limonade de Coco ». Les deux moteurs conservent leur ordre initial pour les mesures du laboratoire.

Tapez « chocolat sans four » ou choisissez « Sans four » dans les appareils. Le filtre vérifie l’appareil, les ustensiles et les instructions de la fiche. Les autres appareils restent disponibles pour affiner les résultats. Cette expression concerne uniquement le four et ne permet pas d’exclure des ingrédients.

Dans le placard, chaque ingrédient indique combien de recettes restent compatibles avec la recherche en cours. Utilisez les flèches gauche et droite pour parcourir les ingrédients, puis Espace pour modifier la sélection.

Sur petit écran, dépliez « Placard » pour voir les huit raccourcis en deux ou quatre colonnes. Les flèches haut et bas changent de ligne sans quitter la colonne. Espace sélectionne ou retire un ingrédient.

Sélectionnez Poulet, Lait de coco, Tomate et Chocolat dans les raccourcis. Aucun plat ne réunit les quatre. Retirez Tomate et Chocolat avec la suggestion pour retrouver le poulet coco réunionnais. « Revenir aux suggestions » rétablit les critères de départ pour essayer une autre piste. Un plat ajouté entre-temps reste dans le menu. Le bouton disparaît dès que vous modifiez la recherche ou ses filtres. Chaque proposition retire le moins de filtres possible à recherche et durée constantes. Le nombre entre parenthèses indique combien de recettes resteront.

## Préparer un menu pour quatre

Ouvrez `index.html?recettes=1,3&parts=4` pour réunir la limonade de coco et le poulet coco réunionnais. Dépliez la liste de courses. Les deux recettes demandent au total 2 L de lait de coco. Cochez ce que vous avez déjà dans le placard.

Sélectionnez le nom d’un plat en haut du menu pour rejoindre sa fiche, même si la liste de courses est ouverte. « Retour au menu » après la dernière étape ramène au même nom, sans perdre les étapes cochées.

Dans « Lire la recette » du comparatif, cochez les étapes terminées. Chaque plat suit sa propre progression. Replier la recette ou ajuster les portions conserve les coches. Retirer le plat ou recharger la page les efface. Les liens partagés et les fiches imprimées restent vierges.

Une fois les trois places prises, choisissez « Remplacer… » sur une autre carte. La fenêtre indique les plats du menu et les étapes déjà cochées. Choisissez celui à retirer ou annulez avec Échap. Le nouveau plat prend la même place et suit les portions du menu. Les étapes du plat remplacé restent disponibles en mode cuisine. Les courses dont la quantité change sont à cocher de nouveau. Pendant une recherche, les recettes toujours visibles gardent leur carte et leur photo. Seuls les ingrédients repérés changent de place.

Les colonnes, les liens et les fiches imprimées suivent l’ordre de sélection. « En premier » place le plat en tête. Retirer puis ajouter une recette la place en dernier.

Fermez le panneau avec « Fermer » ou Échap pour retrouver la dernière recette ajoutée encore visible. Si vos filtres les masquent toutes, le focus rejoint le bouton du comparatif.

### Suivre la préparation

Ouvrez « Mode cuisine » depuis une carte ou la fiche d’un plat. Sous « Ingrédients », les quantités s’adaptent au nombre de personnes. Pour une recette hors menu, choisissez de 1 à 12 personnes. Ce réglage reste propre à la recette pendant votre visite. Si vous ajoutez le plat au menu, il adopte les portions du menu et conserve les étapes cochées.

- Touchez un numéro pour relire une étape. Le fond jaune indique l’étape en cours. Les coches indiquent les étapes terminées.
- Au clavier, utilisez les flèches gauche et droite. Quand un numéro a le focus, Début et Fin rejoignent la première et la dernière instruction.
- Cochez « Étape terminée » pour mettre à jour la fiche. Si vous avez sauté une étape, « Reprendre » revient à la première étape non cochée.

Avec deux ou trois plats, « Continuer le menu » affiche les autres recettes et leur progression. Pendant la cuisson du poulet, passez à la limonade puis revenez au poulet. Vous retrouvez exactement l’étape consultée. Après fermeture du mode cuisine, chaque recette reprend à la première étape non cochée.

![Préparation de la limonade avec une étape du poulet déjà cochée](screenshots/cuisine.png)

### Surveiller la cuisson

Ouvrez [le brownie et la limonade en local](http://127.0.0.1:5500/index.html?recettes=8,1) et passez en mode cuisine sur le brownie.

1. Allez à l’étape 5. La recette indique 20 à 25 minutes à 180 °C. Choisissez « Minuter 20 min » ou « Minuter 25 min ».
2. Passez à la limonade. « Revoir l’étape minutée » ramène au brownie, même après la fin du décompte.
3. Si vous avez choisi 20 minutes, « Poursuivre jusqu’à 25 min au total » compte uniquement le temps restant. Après 21 minutes, il reste 4 minutes. Après 25 minutes, cette option disparaît.

Le minuteur est **silencieux**, sans notification système. Lancez jusqu’à trois décomptes, un par plat. Dans le menu, passez à une autre recette pour démarrer sa cuisson. Chaque bouton de minuteur retrouve le plat et son étape. Si vous interrompez une recette hors du menu pour vérifier un minuteur, « Passer à une autre recette » vous ramène à l’étape quittée. Les quantités et les étapes cochées restent propres à chaque recette. Le raccourci du catalogue rejoint la première échéance et indique combien de minuteurs sont écoulés. L’heure de fin apparaît dans la recette et dans le titre de l’onglet. À la fin, le titre indique « Temps écoulé » sans nommer le plat. Vous décidez quand cocher l’étape.

Fermez le mode cuisine pour consulter les courses. Le bouton « Minuteur » près des filtres indique le temps restant et rouvre directement l’étape minutée. Même si vous retirez le plat du menu, le minuteur continue et le plat reste hors du menu, avec le nombre de portions choisi au démarrage du minuteur. Pour arrêter le décompte, ouvrez le minuteur et choisissez « Arrêter ». En cas d’erreur, « Annuler l’arrêt » rétablit l’heure de fin initiale. Vous pouvez revenir sur le dernier arrêt tant que vous restez en cuisine et que vous ne lancez, ne prolongez ou n’arrêtez aucun autre minuteur. Il reste silencieux et disparaît si vous rechargez ou fermez la page.

En arrière-plan, l’affichage peut prendre du retard et se recale à votre retour. Si votre navigateur propose « Garder l’écran allumé », cette option consomme plus de batterie. Elle reste active quand vous changez de plat et se désactive à la fermeture ou lorsque vous quittez l’onglet. Vous pouvez la décocher à tout moment. Si l’appareil refuse, la recette reste accessible.

### Imprimer une recette ou un menu

Pour un seul plat, ouvrez « Ingrédients » puis « Imprimer cette recette ». La fiche contient le matériel, les quantités ajustées, les rappels et toutes les étapes. La commande d’impression du navigateur produit la même fiche en mode cuisine. Le menu et la liste de courses restent inchangés.

« Imprimer les fiches recettes » prépare une page par plat, avec le matériel, les ingrédients et la préparation complète. Si vous avez changé les portions, suivez les quantités de la liste. Une indication rappelle le nombre de personnes prévu dans le texte d’origine.

Les fiches du comparatif présentent la préparation en étapes numérotées, aussi sur papier. Les textes des 50 recettes ont été relus et les fins coupées des tartelettes et de la salade de mâche complétées à partir des ingrédients indiqués. Les numéros, durées et quantités des ingrédients sont conservés. Pour le crumble aux pommes (nº 39), la fiche indiquait 40 personnes pour 2 pommes et 100 g de farine. La démo signale une estimation de 4 personnes comme base de calcul.

### Ajuster les portions et préparer les courses

Les listes de courses additionnent les ingrédients déclarés. Pour 20 plats, une ligne « À vérifier » rappelle les produits mentionnés uniquement dans les étapes, comme le jaune d’œuf de la carbonara. Elle précise aussi les accompagnements facultatifs. Ces rappels sont cochables, imprimables et inclus dans le texte à télécharger sans modifier les quantités calculées. L’eau de cuisson est omise.

Ajoutez jusqu’à trois recettes au comparatif, puis choisissez de 1 à 12 personnes. Les quantités sont recalculées depuis la recette de base. Les consignes précisent les proportions quand un ingrédient est utilisé en plusieurs fois, comme le beurre des galettes. La limonade compte le jus en citrons pressés, d’après sa préparation, et le smoothie à la fraise en cuillères. Les pièces et les cuillères affichent les fractions courantes exactes, par exemple 1/3, 3/5 ou 1 1/2. Pour les œufs, la liste de courses indique aussi combien en prévoir quand le total tombe entre deux nombres entiers. Ainsi, pour 2 1/2 œufs utilisés dans trois recettes, prévoyez 3 œufs. Les mesures métriques et les autres quantités sont arrondies à deux décimales. Quand cet arrondi ferait perdre en précision, la recette passe en grammes ou en millilitres. Par exemple, un litre de lait pour six donne 166,67 ml pour une personne. Dans les étapes, quatre mesures suivent aussi les portions. Pour six, la soupe à l’oseille demande 150 cl d’eau et le poisson à la tahitienne propose 3 à 6 cuillères à soupe de crème de coco selon le goût. Les verres d’eau de la jardinière et de rhum du far breton suivent la même règle. Les temps, les températures et les quantités non renseignées restent inchangés. Sélectionnez « D’origine » pour revenir aux valeurs initiales.

La liste de courses additionne les masses (g et kg) et les volumes (ml, cl et litres) avant arrondi. Elle distingue les pièces, les cuillères et les quantités non précisées. Quelques variantes du catalogue comme « Banane » et « Bananes » sont regroupées dans la liste et les filtres. Une ligne cochée reste cochée tant que sa quantité ne change pas. Les coches restent en mémoire uniquement pendant la visite.

Pour répartir un ingrédient entre les plats, cochez « Voir les quantités par recette ». Avec `?recettes=15,18,19&parts=8`, les 3,28 L de lait se répartissent entre les crêpes (480 ml), le smoothie (80 cl) et le shake (2 L). La liste imprimée conserve les totaux.

Dans la liste de courses, cochez ce que vous avez déjà. Avec « Masquer les ingrédients cochés », utilisez « Annuler » pour retrouver le dernier ingrédient masqué. Au clavier, Maj + Tab rejoint ce bouton depuis la prochaine case. Si tout est coché, le bouton apparaît sous le filtre. « Copier le reste » reprend les plats, les portions et les ingrédients encore à acheter. Collez le texte dans vos notes ou choisissez « Télécharger le reste » pour obtenir le même contenu dans un fichier. Si le navigateur refuse la copie ou ne peut pas créer le fichier, la liste apparaît dans un champ pour une copie manuelle. Pour ne partager que les recettes et les portions, utilisez « Copier le lien » dans « Partager le menu ». Les cases cochées restent privées.

« Regrouper par rayon » classe les produits des fruits et légumes aux surgelés. Les rappels restent à la fin. L’impression, la copie et le fichier texte suivent cet ordre. Décochez cette option pour retrouver l’ordre alphabétique sans perdre vos coches.

Pendant les courses, « Masquer les ingrédients cochés » garde uniquement ce qui reste à prendre, y compris à l’impression. Décocher cette option permet de corriger un oubli sans perdre les autres coches.

### Annuler une modification

Après « Tout décocher », utilisez le même bouton pour retrouver les coches. Cette option reste disponible jusqu’à la prochaine coche, au changement de portions ou à la modification du menu. Replier le comparatif conserve cette possibilité.

Après avoir vidé le comparatif avec la croix ou retiré le dernier plat, « Restaurer le menu » retrouve les recettes dans le même ordre, les portions, les courses cochées et les étapes terminées. Cette copie temporaire disparaît si vous fermez le message, commencez un autre menu ou quittez la page. Les coches restent hors des liens et de l’historique.

### Partager un menu

Si le lien contient des doublons, des numéros inconnus ou plus de trois recettes, un message signale le menu partiel. Une quantité invalide ou ambiguë rétablit les portions originales. Le prochain partage reprend uniquement les choix valides.

Ajoutez jusqu’à trois recettes au comparatif et ajustez les portions. Ouvrez « Partager le menu » et copiez le lien proposé pour rouvrir le menu, par exemple `?recettes=1,3&parts=4`. Le lien conserve les recettes et le nombre de personnes. Le bouton Précédent retrouve les recettes dépliées, l’ouverture du comparatif et de la liste de courses, la durée, le moteur et les filtres du catalogue dans cette entrée de l’historique. Ces choix sont absents du lien partagé. Le site ne copie ni la recherche libre ni les cases cochées dans l’historique.

Pour emporter la liste, ouvrez « Liste de courses » et choisissez « Imprimer la liste ». La feuille reprend les recettes, les portions et la liste telle qu’elle est affichée, avec ou sans les lignes cochées. Les cartes de résultats sont masquées.

## Fonctionnalités principales

- Barre de recherche principale

- Recherche active à partir de **3 caractères**

- Recherche multi-mots (`poulet coco`). Chaque mot doit apparaître dans le texte indexé de la recette, qui regroupe le nom, la description, les ingrédients, l’appareil et les ustensiles.

- Essayez « citrons verts » ou « salades vertes » dans la recherche ou le filtre Ingrédients. « Pâtes » retrouve les quatre plats de pâtes. Précisez « pâtes feuilletées » ou « pâtes brisées » pour trouver les fonds de tarte. « Beurre salé » retrouve les crêpes et la soupe à l’oseille, sans inclure les plats qui demandent simplement de saler.
- « Pomme » et « pommes » retrouvent les quatre recettes aux fruits. « Pomme de terre » retrouve les six plats à base de pommes de terre. « Soupe » affiche les trois soupes du catalogue. Pour rechercher l’ustensile, saisissez « cuillère à soupe ».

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

- « Des poires » retrouve la charlotte aux poires. « Recettes avec du lait de coco et du citron » retrouve la limonade de coco et le poisson cru à la tahitienne. La recherche et les surlignages ignorent les articles, « recette », « recettes », « avec », « et » et « à » quand la saisie contient un autre mot de trois lettres ou plus. Les filtres restent exacts.
- Si la recherche « pouelt coco » reste vide, le site propose « poulet coco » avec le nombre exact de recettes. La correction est facultative. Elle garde les autres mots et les filtres. Si aucune recette corrigée ne tient dans le temps choisi, le bouton précise la nouvelle durée avant tout changement. Par exemple, avec « puréee » et 15 minutes, essayez « puree » en 30 minutes pour retrouver deux plats. « Revenir aux suggestions » rétablit le texte et les 15 minutes. Deux corrections possibles ou plusieurs mots inconnus désactivent la suggestion.

- Le raccourci **Voir aussi** reprend le dernier mot de la recherche et conserve les filtres et la durée. **Rétablir ma recherche** retrouve le texte complet. En l’absence de résultats, les suggestions indiquent combien de recettes retrouver en retirant un mot ou un critère. **Tout afficher** réinitialise la recherche.

Un **debounce** est appliqué aux champs de recherche afin d’éviter des recalculs inutiles lors de la saisie utilisateur.

Les deux moteurs acceptent une durée maximale inclusive de 15, 30, 45 ou 60 minutes. Pour le poisson à la tahitienne, la charlotte aux poires et la mousse au citron, l’attente indiquée dans les étapes dépasse la durée de la fiche. Le catalogue garde les données d’origine, affiche un minimum avec le motif de l’attente et écarte ces plats des filtres jusqu’à une heure. Les deux fiches sans durée connue restent visibles dans « Toute durée ». Si la limite masque toutes les recettes, le site propose le premier palier qui donne un résultat. Par exemple, « purée » passe de zéro résultat en 15 minutes à deux en 30 minutes. Si aucun palier ne convient, vous pouvez retirer la limite sans perdre vos autres critères.

Les deux moteurs reconnaissent les variantes connues du catalogue. Par exemple, « bananes » retrouve aussi les recettes dont l’ingrédient est « Banane ». Cette correspondance s’applique aussi au surlignage. La recherche distingue « œuf » de « bœuf » et « poire » de « poireau ». Essayez « poireaux » ou « patates douces » dans la recherche ou le filtre des ingrédients.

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

## Comparaison algorithmique

Deux implémentations ont été développées pour la **recherche principale uniquement**.

Cliquez sur **Labo** pour ouvrir « Deux moteurs, une recherche ». Les deux moteurs utilisent la même requête et les mêmes filtres, sans changer l’affichage du catalogue. Si le texte est trop court, l’atelier propose « coco ». Il vérifie d’abord les identifiants et leur ordre, puis alterne le premier moteur de chaque série. La médiane de huit séries limite l’effet des fluctuations. Ouvrez « Voir les mesures par série » pour comparer les deux moteurs dans l’ordre des essais. Un point marque celui qui a démarré la série. La longueur des barres indique le temps moyen par recherche sur une échelle commune. Un tiret signifie que l’horloge ne permet pas de mesurer la durée. Une nouvelle mesure remplace la précédente. Chaque série comporte 100 essais par moteur, moins pour les longues saisies. Ces mesures locales, hors rendu, ne désignent pas de gagnant universel. Le parcours indique combien de recettes restent après la recherche textuelle, la limite de durée et les filtres actifs. « Lire le code exécuté » affiche directement les deux fonctions chargées par la page. Les liens GitHub renvoient aux branches du projet initial.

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

Le module `src/menu.js` gère les portions, les quantités cochées et les panneaux à restaurer quand on revient au catalogue. Les tests de ce module ne dépendent pas du rendu des cartes.

Les deux moteurs et le calcul des filtres partagent un index dans `src/search.js`. Chaque recette est indexée une seule fois. Pour modifier une recette, remplacez son objet afin de renouveler son index. Plusieurs variantes du même ingrédient dans une recette comptent pour une seule correspondance.

Sur les écrans de plus de 410 px, le bouton **Labo** affiche la durée d’une seule exécution de la recherche et des filtres sélectionnés. L’index est préparé au chargement. Le calcul des options de filtres et des suggestions, le rendu des cartes et le délai de saisie sont hors mesure. Le navigateur, le cache et l’échauffement du moteur JavaScript peuvent faire varier la valeur affichée.

Pour comparer les deux moteurs avec les données actuelles, lancez `node benchmark.mjs`. Le script vérifie les identifiants dans l’ordre pour six requêtes, prépare l’index et échauffe chaque moteur. Il alterne leur ordre de passage sur 20 séries de 1 200 recherches, puis affiche la médiane des temps moyens par requête. Seule la recherche principale est chronométrée. Le contexte JavaScript isolé de Node et le matériel influencent ces mesures. Elles ne prédisent pas le délai d’affichage dans un navigateur.

Le [résumé du benchmark de formation](../benchmark_resultats.pdf) est conservé comme livrable historique. La démo affiche des mesures ponctuelles et le test ci-dessus vérifie l’équivalence des résultats.

## Dans le code

Les scripts du dossier `src/` partagent le même jeu de données dans `data/recipes.js`. `search.js` filtre les recettes, `menu.js` calcule les portions et les courses, `app.js` rend les cartes et gère les interactions. Le catalogue charge séparément `kitchen.js` pour la cuisine et `engineLab.js` pour les mesures. Si l’un des téléchargements échoue, utilisez « Réessayer » au-dessus des résultats. Les portions, les étapes et les courses cochées restent en place.

## Note sur les images

Les cartes proposent les aperçus WebP de 480 pixels dans `public/assets/previews` et les originaux JPEG de 800 pixels dans `public/assets/images`. Si le navigateur signale l’économie de données, les cartes et le menu privilégient les aperçus même sur écran haute densité. Si le fichier choisi manque, la carte essaie l’autre format une seule fois. Si aucune photo ne charge, la recette reste consultable. La [procédure de régénération](../qa/README.md) est facultative.

La police de titre Fraunces est servie localement au format WOFF2 (@fontsource-variable/fraunces@5.3.2, [licence SIL OFL](../public/assets/fonts/fraunces-OFL.txt)).
