const recipes = [
  {
    id: 1,
    image: "Recette01.jpg",
    name: "Limonade de Coco",
    servings: 1,
    ingredients: [
      {
        ingredient: "Lait de coco",
        quantity: 400,
        unit: "ml",
      },
      {
        ingredient: "Jus de citron",
        quantity: 2,
        unit: "citrons",
      },
      {
        ingredient: "Crème de coco",
        quantity: 2,
        unit: "cuillères à soupe",
      },
      {
        ingredient: "Sucre",
        quantity: 30,
        unit: "grammes",
      },
      {
        ingredient: "Glaçons",
      },
    ],
    time: 10,
    description:
      "Mettre les glaçons dans le blender. Ajouter le lait et la crème de coco, le jus de citron et le sucre. Mixer jusqu’à obtenir la consistance souhaitée.",
    appliance: "Blender",
    ustensils: ["cuillère à soupe", "verres", "presse-citron"],
  },
  {
    id: 2,
    pantry: "Crème de coco (facultative)",
    wait: { minutes: 120, note: "Marinade au frais pendant au moins 2 h." },
    image: "Recette02.jpg",
    name: "Poisson Cru à la tahitienne",
    servings: 2,
    ingredients: [
      {
        ingredient: "Thon Rouge (ou blanc)",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Concombre",
        quantity: 1,
      },
      {
        ingredient: "Tomate",
        quantity: 2,
      },
      {
        ingredient: "Carotte",
        quantity: 1,
      },
      {
        ingredient: "Citron Vert",
        quantity: 5,
      },
      {
        ingredient: "Lait de Coco",
        quantity: 100,
        unit: "ml",
      },
    ],
    time: 60,
    description:
      "Découper le thon en dés et le répartir dans un plat large et peu profond. Recouvrir de jus de citron vert et laisser mariner au réfrigérateur au moins 2 heures, éventuellement jusqu’au lendemain. Peler le concombre et le couper en fines rondelles. Épépiner et couper les tomates, puis râper la carotte. Dans un saladier, mélanger les légumes, le poisson et le jus de citron. Verser le lait de coco et, selon le goût, ajouter 1 à 2 cuillères à soupe de crème de coco pour 2 personnes.",
    appliance: "Saladier",
    ustensils: ["presse-citron"],
  },
  {
    id: 3,
    pantry: "Sel, poivre et riz pour servir",
    image: "Recette03.jpg",
    name: "Poulet coco réunionnais",
    servings: 4,
    ingredients: [
      {
        ingredient: "Poulet",
        quantity: 1,
      },
      {
        ingredient: "Lait de coco",
        quantity: 400,
        unit: "ml",
      },
      {
        ingredient: "Coulis de tomate",
        quantity: 25,
        unit: "cl",
      },
      {
        ingredient: "Oignon",
        quantity: 1,
      },
      {
        ingredient: "Poivron rouge",
        quantity: 1,
      },
      {
        ingredient: "Huile d'olive",
        quantity: 1,
        unit: "cuillères à soupe",
      },
    ],
    time: 80,
    description:
      "Découper le poulet en morceaux et les faire dorer dans une cocotte avec de l’huile d’olive. Saler, poivrer et ajouter de l’eau. Après 30 minutes de cuisson, ajouter le coulis de tomate, le lait de coco, le poivron et l’oignon coupés en morceaux. Laisser cuire encore 30 minutes. Servir avec du riz.",
    appliance: "Cocotte",
    ustensils: ["couteau"],
  },
  {
    id: 4,
    pantry: "Cornichons ou olives (facultatifs)",
    image: "Recette04.jpg",
    name: "Salade de riz",
    servings: 4,
    ingredients: [
      {
        ingredient: "Riz blanc",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Thon en miettes",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Tomate",
        quantity: 2,
      },
      {
        ingredient: "Œuf dur",
        quantity: 2,
      },
      {
        ingredient: "Maïs",
        quantity: 300,
        unit: "grammes",
      },
      {
        ingredient: "Vinaigrette",
        quantity: 5,
        unit: "cl",
      },
    ],
    time: 50,
    description:
      "Faire cuire le riz et le laisser refroidir. Couper les œufs durs en quartiers ou en lamelles et les tomates en dés. Mélanger au riz avec le thon, le maïs et la vinaigrette. Ajouter des cornichons ou des olives selon le goût.",
    appliance: "Cuiseur de riz",
    ustensils: ["saladier", "passoire"],
  },
  {
    id: 5,
    image: "Recette05.jpg",
    name: "Tarte au thon",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pâte feuilletée",
        quantity: 1,
      },
      {
        ingredient: "Thon en miettes",
        quantity: 130,
        unit: "grammes",
      },
      {
        ingredient: "Tomate",
        quantity: 2,
      },
      {
        ingredient: "Crème fraîche",
        quantity: 2,
        unit: "cuillères à soupe",
      },
      {
        ingredient: "gruyère râpé",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Moutarde de Dijon",
        quantity: 1,
        unite: "cuillères à soupe",
      },
    ],
    time: 45,
    description:
      "Étaler la pâte feuilletée dans le moule et la tartiner de moutarde. Répartir le thon puis les tomates coupées en rondelles. Napper de crème fraîche et recouvrir de gruyère râpé. Cuire au four 30 minutes.",
    appliance: "Four",
    ustensils: ["moule à tarte", "râpe à fromage", "couteau"],
  },
  {
    id: 6,
    image: "Recette06.jpg",
    name: "Tarte aux pommes",
    servings: 6,
    ingredients: [
      {
        ingredient: "Pâte brisée",
        quantity: 1,
      },
      {
        ingredient: "Pomme",
        quantity: 3,
      },
      {
        ingredient: "Œuf",
        quantity: "2",
      },
      {
        ingredient: "Crème fraîche",
        quantity: 25,
        unit: "cl",
      },
      {
        ingredient: "Sucre en Poudre",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Sucre vanillé",
        quantity: 1,
        unit: "sachets",
      },
    ],
    time: 50,
    description:
      "Mélanger les œufs, le sucre et le sucre vanillé dans un saladier. Ajouter la crème fraîche et couper les pommes en tranches. Étaler la pâte dans le moule et piquer le fond avec une fourchette. Disposer les pommes et verser la préparation aux œufs. Cuire au four 30 minutes.",
    appliance: "Four",
    ustensils: ["moule à tarte", "saladier", "fourchette"],
  },
  {
    id: 7,
    image: "Recette07.jpg",
    name: "Tartelettes au chocolat et aux fraises",
    servings: 6,
    ingredients: [
      {
        ingredient: "Pâte sablée",
        quantity: 1,
      },
      {
        ingredient: "Chocolat au lait",
        quantity: 300,
        unit: "grammes",
      },
      {
        ingredient: "Crème liquide",
        quantity: 80,
        unit: "cl",
      },
      {
        ingredient: "Beurre",
        quantity: "30",
        unit: "grammes",
      },
      {
        ingredient: "Fraise",
        quantity: 6,
      },
    ],
    time: 50,
    description:
      "Étaler la pâte dans les moules à tartelettes et la faire cuire 30 minutes. Couper le chocolat en morceaux et le faire chauffer avec la crème liquide. Incorporer le beurre et remuer jusqu’à obtenir une ganache homogène. Verser la ganache sur les fonds de tartelettes. Couper les fraises en deux et les disposer sur le chocolat.",
    appliance: "Four",
    ustensils: ["moule à tartelettes (6)", "casserole"],
  },
  {
    id: 8,
    pantry: "Glace (facultative)",
    image: "Recette08.jpg",
    name: "Brownie",
    servings: 10,
    ingredients: [
      {
        ingredient: "Noix",
        quantity: "180",
        unit: "grammes",
      },
      {
        ingredient: "Chocolat noir",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 120,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 2,
      },
      {
        ingredient: "Sucre en Poudre",
        quantity: "110",
        unit: "grammes",
      },
      {
        ingredient: "farine",
        quantity: 90,
        unit: "grammes",
      },
    ],
    time: 60,
    description:
      "Hacher grossièrement les noix. Faire fondre le chocolat avec le beurre. Battre les œufs avec le sucre et incorporer le chocolat fondu. Ajouter la farine, mélanger puis incorporer les noix. Verser dans un moule rectangulaire et cuire 20 à 25 minutes à 180 °C. Attendre quelques minutes avant de démouler. Servir avec une boule de glace si désiré.",
    appliance: "Four",
    ustensils: ["moule à gâteaux", "casserole"],
  },
  {
    id: 9,
    image: "Recette09.jpg",
    name: "Salade méditerranéenne fraîche au chèvre",
    servings: 4,
    ingredients: [
      {
        ingredient: "Concombre",
        quantity: 1,
      },
      {
        ingredient: "Olives",
      },
      {
        ingredient: "Fromage de chèvre",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Vinaigre balsamique",
      },
      {
        ingredient: "Huile d'olive",
      },
      {
        ingredient: "Basilic",
      },
    ],
    time: 15,
    description:
      "Peler le concombre, le couper en deux et retirer les pépins. Couper les olives et le fromage de chèvre en morceaux. Mélanger le tout avec le basilic et assaisonner de vinaigre balsamique et d’huile d’olive.",
    appliance: "Saladier",
    ustensils: ["cuillère en bois", "couteau"],
  },
  {
    id: 10,
    pantry: "Beurre, sel et poivre",
    image: "Recette10.jpg",
    name: "Tartiflette",
    servings: 4,
    ingredients: [
      {
        ingredient: "Reblochon",
        quantity: "1",
      },
      {
        ingredient: "Pommes de terre",
        quantity: 4.5,
        unit: "kg",
      },
      {
        ingredient: "Jambon fumé",
        quantity: 2,
        unit: "tranches",
      },
      {
        ingredient: "Oignon",
        quantity: 300,
        unit: "grammes",
      },
      {
        ingredient: "Vin blanc sec",
        quantity: 30,
        unit: "cl",
      },
    ],
    time: 60,
    description:
      "Cuire les pommes de terre dans l’eau bouillante, les éplucher et les couper en rondelles. Faire dorer les oignons émincés dans du beurre. Ajouter le jambon fumé en morceaux et les pommes de terre. Saler, poivrer et cuire environ 10 minutes. Verser le vin blanc et cuire encore 5 minutes. Transférer dans un plat à gratin et recouvrir de reblochon coupé en tranches ou en deux dans l’épaisseur. Enfourner 25 minutes à environ 220 °C.",
    appliance: "Four",
    ustensils: ["plat à gratin", "couteau", "économe"],
  },
  {
    id: 11,
    image: "Recette11.jpg",
    name: "Salade tomate, mozzarella et pommes",
    servings: 4,
    ingredients: [
      {
        ingredient: "Tomates cerises",
        quantity: 250,
        unit: "grammes",
      },
      {
        ingredient: "Mozzarella",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Jambon de Parme",
        quantity: 4,
        unit: "tranches",
      },
      {
        ingredient: "Pommes",
        quantity: 1,
      },
      {
        ingredient: "Salade Verte",
        quantity: 1,
      },
      {
        ingredient: "Vinaigrette",
        quantity: 5,
        unit: "cl",
      },
    ],
    time: 10,
    description:
      "Couper la salade et ajouter les tomates cerises. Détailler la mozzarella en cubes ou former des boules avec une cuillère à melon. Couper le jambon de Parme en fines lamelles et la pomme en petits morceaux. Mélanger et assaisonner de vinaigrette.",
    appliance: "Saladier",
    ustensils: ["couteau", "cuillère à melon"],
  },
  {
    id: 12,
    image: "Recette12.jpg",
    name: "Compote pomme rhubarbe",
    servings: 4,
    ingredients: [
      {
        ingredient: "Rhubarbe",
        quantity: 160,
        unit: "grammes",
      },
      {
        ingredient: "Pommes",
        quantity: 8,
      },
      {
        ingredient: "Sucre vanillé",
        quantity: 6,
        unit: "sachets",
      },
      {
        ingredient: "Eau",
        quantity: "0.5",
        unit: "tasses",
      },
    ],
    time: 40,
    description:
      "Éplucher les fruits et les couper en morceaux. Les mettre dans une casserole avec l’eau et le sucre vanillé. Laisser cuire 15 minutes en remuant régulièrement.",
    appliance: "Casserole",
    ustensils: ["couteau", "économe"],
  },
  {
    id: 13,
    pantry: "Sel et poivre",
    image: "Recette13.jpg",
    name: "Salade de mâche et pommes de terre",
    servings: 2,
    ingredients: [
      {
        ingredient: "Mâche",
        quantity: 60,
        unit: "grammes",
      },
      {
        ingredient: "Pommes de terre",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Échalote",
        quantity: 2,
      },
      {
        ingredient: "Vinaigre de cidre",
        quantity: 1,
        unit: "cuillère à soupe",
      },
      {
        ingredient: "huile d'olive",
        quantity: 2,
        unit: "cuillère à soupe",
      },
    ],
    time: 40,
    description:
      "Cuire les pommes de terre environ 30 minutes. Pendant la cuisson, émincer les échalotes et préparer la vinaigrette avec l’huile d’olive et le vinaigre de cidre. Saler et poivrer. Dans un saladier, réunir la mâche, les pommes de terre et les échalotes. Ajouter la vinaigrette et mélanger.",
    appliance: "Casserole",
    ustensils: ["couteau", "saladier", "cuillère en bois"],
  },
  {
    id: 14,
    pantry: "Sel",
    image: "Recette14.jpg",
    name: "Galette Bretonne Saucisse et Fromage à raclette",
    servings: 2,
    ingredients: [
      {
        ingredient: "Saucisse bretonne ou de Toulouse",
        quantity: 2,
      },
      {
        ingredient: "Farine de blé noir",
        quantity: 130,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 1,
      },
      {
        ingredient: "Fromage à raclette",
        quantity: 300,
        unit: "grammes",
      },
      {
        ingredient: "Oignon",
        quantity: 1,
      },
      {
        ingredient: "Beurre",
        quantity: 75,
        unit: "grammes",
      },
    ],
    time: 100,
    description:
      "Mélanger la farine et les œufs. Faire fondre un tiers du beurre et l’incorporer à la pâte. Saler et laisser reposer 1 heure. Cuire les galettes et les laisser refroidir. Faire chauffer les saucisses avec le reste du beurre et l’oignon. Rouler les saucisses dans les galettes avec une partie du fromage. Répartir le reste du fromage sur les galettes et enfourner 20 minutes.",
    appliance: "Four",
    ustensils: ["poêle à frire", "couteau"],
  },
  {
    id: 15,
    image: "Recette15.jpg",
    name: "Crêpes Chocolat Banane",
    servings: 10,
    ingredients: [
      {
        ingredient: "Œuf",
        quantity: 3,
      },
      {
        ingredient: "Farine",
        quantity: 250,
        unit: "grammes",
      },
      {
        ingredient: "Lait",
        quantity: 600,
        unit: "ml",
      },
      {
        ingredient: "Beurre salé",
        quantity: 30,
        unit: "grammes",
      },
      {
        ingredient: "Chocolat au lait",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Banane",
        quantity: 4,
      },
    ],
    time: 60,
    description:
      "Battre la farine, les œufs et le lait dans un saladier jusqu’à obtenir une pâte homogène. Faire fondre le beurre et en incorporer une partie à la pâte. Faire fondre le chocolat avec le reste du beurre salé. Cuire les crêpes et les garnir de chocolat fondu et de rondelles de banane. Ajouter un peu de chantilly si désiré.",
    appliance: "Poêle à crêpe",
    ustensils: ["saladier", "louche", "cuillère en bois"],
  },
  {
    id: 16,
    image: "Recette16.jpg",
    name: "Gratin de pâtes à la tomate",
    servings: 2,
    ingredients: [
      {
        ingredient: "Tomate",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Mozzarella",
        quantity: 250,
        unit: "grammes",
      },
      {
        ingredient: "Pennes",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Basilic",
        quantity: 1,
        unit: "tiges",
      },
      {
        ingredient: "huile d'olives",
        quantity: 2,
        unit: "cuillère à soupe",
      },
    ],
    time: 45,
    description:
      "Cuire les pennes ou, à défaut, des coquillettes. Couper les tomates en tranches ou en dés et les mélanger avec le basilic ciselé. Couper la mozzarella en tranches. Préchauffer le four à 200 °C. Alterner les couches de pâtes et de tomates dans le plat, en terminant par les pâtes. Recouvrir de mozzarella et enfourner 30 minutes.",
    appliance: "Four",
    ustensils: ["plat à gratin", "couteau", "râpe à fromage"],
  },
  {
    id: 17,
    image: "Recette17.jpg",
    name: "Smoothie à la fraise",
    servings: 6,
    ingredients: [
      {
        ingredient: "Fraise",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Pastèque",
        quantity: 0.5,
      },
      {
        ingredient: "Jus de citron",
        quantity: 1,
        unit: "cuillères à soupe",
      },
      {
        ingredient: "Glaçons",
        quantity: 8,
      },
      {
        ingredient: "Menthe",
      },
    ],
    time: 15,
    description:
      "Couper les fraises en morceaux. Épépiner la pastèque et découper sa chair. Mettre les fruits dans le blender avec le jus de citron, les glaçons et quelques feuilles de menthe. Mixer et servir.",
    appliance: "Blender",
    ustensils: ["verres", "couteau", "presse-citron"],
  },
  {
    id: 18,
    image: "Recette18.jpg",
    name: "Smoothie ananas et vanille",
    servings: 5,
    ingredients: [
      {
        ingredient: "Ananas",
        quantity: 1,
      },
      {
        ingredient: "Glace à la vanille",
        quantity: 500,
        unit: "ml",
      },
      {
        ingredient: "Lait",
        quantity: 50,
        unit: "cl",
      },
    ],
    time: 10,
    description:
      "Réserver un cinquième de l’ananas pour décorer les verres. Couper le reste en cubes et mixer avec la glace à la vanille et le lait. Verser dans les verres et décorer avec l’ananas réservé.",
    appliance: "Blender",
    ustensils: ["verres", "couteau"],
  },
  {
    id: 19,
    image: "Recette19.jpg",
    name: "Shake Banane Kiwi",
    servings: 4,
    ingredients: [
      {
        ingredient: "Kiwi",
        quantity: 4,
      },
      {
        ingredient: "Citron",
        quantity: 1,
      },
      {
        ingredient: "Lait",
        quantity: 1,
        unit: "litres",
      },
      {
        ingredient: "Sucre glace",
        quantity: 30,
        unit: "grammes",
      },
      {
        ingredient: "Banane",
        quantity: 1,
      },
    ],
    time: 0,
    description:
      "Couper les fruits en morceaux. Ajouter le jus de citron, le lait et le sucre glace. Mixer et ajouter des glaçons si le lait n’est pas frais.",
    appliance: "Blender",
    ustensils: ["couteau", "verres", "presse-citron"],
  },
  {
    id: 20,
    pantry: "Jaune d’œuf",
    image: "Recette20.jpg",
    name: "Pâtes carbonara",
    servings: 5,
    ingredients: [
      {
        ingredient: "Tagliatelles",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Lardons",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Crème fraîche",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Parmesan",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "huile d'olive",
        quantity: 1,
        unit: "cuillères à soupe",
      },
    ],
    time: 30,
    description:
      "Cuire les tagliatelles selon les indications du paquet. Faire dorer les lardons dans une sauteuse avec l’huile d’olive. Ajouter la crème fraîche et réduire le feu au minimum. Verser les pâtes dans la sauteuse et mélanger avec le jaune d’œuf. Servir avec le parmesan râpé.",
    appliance: "Sauteuse",
    ustensils: ["râpe à fromage", "cuillère en bois"],
  },
  {
    id: 21,
    pantry: "Beurre",
    image: "Recette21.jpg",
    name: "Spaghettis à la bolognaise",
    servings: 4,
    ingredients: [
      {
        ingredient: "Spaghettis",
        quantity: 400,
        unit: "grammes",
      },
      {
        ingredient: "Oignon",
        quantity: 2,
      },
      {
        ingredient: "Coulis de tomate",
        quantity: 300,
        unit: "grammes",
      },
      {
        ingredient: "Viande hachée 1% de matière grasse",
        quantity: 400,
        unit: "grammes",
      },
      {
        ingredient: "Vin rouge",
        quantity: 20,
        unit: "cl",
      },
      {
        ingredient: "Crème fraîche",
        quantity: 1,
        unit: "cuillères à soupe",
      },
    ],
    time: 30,
    description:
      "Faire cuire la viande hachée dans une poêle. Dans une autre, faire revenir les oignons coupés en petits dés avec un peu de beurre. Verser le vin rouge et mélanger les oignons avec la viande. Cuire les spaghettis selon les indications du paquet. Ajouter le coulis de tomate à la viande puis, une fois les pâtes cuites, incorporer la crème fraîche. Servir.",
    appliance: "Casserole",
    ustensils: ["cuillère en bois", "louche", "couteau"],
  },
  {
    id: 22,
    pantry: "Glace ou crème dessert pour servir",
    image: "Recette22.jpg",
    name: "Fondant au chocolat",
    servings: 4,
    ingredients: [
      {
        ingredient: "Beurre",
        quantity: 160,
        unit: "grammes",
      },
      {
        ingredient: "Chocolat noir",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Farine",
        quantity: 50,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 4,
      },
      {
        ingredient: "Sucre",
        quantity: 150,
        unit: "grammes",
      },
    ],
    time: 30,
    description:
      "Faire fondre le chocolat et le beurre au bain-marie. Battre les œufs et le sucre jusqu’à obtenir un mélange mousseux. Incorporer la farine puis le chocolat fondu avec le beurre. Verser dans un moule beurré et cuire 15 minutes au four préchauffé à 200 °C. Servir avec une boule de glace ou une crème dessert.",
    appliance: "Four",
    ustensils: ["moule à gâteaux", "fouet", "casserole"],
  },
  {
    id: 23,
    pantry: "Sel et poivre",
    image: "Recette23.jpg",
    name: "Quiche lorraine",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pâte brisée",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Lardons",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 30,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 3,
      },
      {
        ingredient: "Crème Fraîche",
        quantity: 20,
        unit: "cl",
      },
      {
        ingredient: "Lait",
        quantity: 20,
        unit: "cl",
      },
    ],
    time: 60,
    description:
      "Étaler la pâte dans un moule, la piquer et la parsemer de beurre. Faire revenir les lardons à la poêle. Battre les œufs avec la crème fraîche et le lait. Incorporer les lardons, saler et poivrer. Verser sur la pâte et cuire environ 50 minutes.",
    appliance: "Four",
    ustensils: ["moule à gâteaux", "rouleau à pâtisserie", "fouet"],
  },
  {
    id: 24,
    image: "Recette24.jpg",
    name: "Salade de pâtes",
    servings: 4,
    ingredients: [
      {
        ingredient: "Thon en miettes",
        quantity: 160,
        unit: "grammes",
      },
      {
        ingredient: "Maïs",
        quantity: 60,
        unit: "grammes",
      },
      {
        ingredient: "Tomate",
        quantity: 1,
      },
      {
        ingredient: "Concombre",
        quantity: 0.5,
      },
      {
        ingredient: "Macaronis",
        quantity: 300,
        unit: "grammes",
      },
      {
        ingredient: "Mayonnaise",
        quantity: 2,
        unit: "cuillères à soupe",
      },
    ],
    time: 40,
    description:
      "Couper le concombre et les tomates en dés. Dans un saladier, les mélanger avec le maïs, le thon émietté et les macaronis cuits. Ajouter la mayonnaise, mélanger et servir frais.",
    appliance: "Saladier",
    ustensils: ["couteau", "cuillère en bois"],
  },
  {
    id: 25,
    image: "Recette25.jpg",
    name: "Cookies",
    servings: 4,
    ingredients: [
      {
        ingredient: "Sucre",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Farine",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Chocolat noir en pépites",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 1,
      },
    ],
    time: 30,
    description:
      "Faire fondre le beurre et le mélanger au sucre. Incorporer l’œuf puis la farine petit à petit en remuant pour éviter les grumeaux. Ajouter les pépites de chocolat. Former de petites boules de pâte et les déposer sur une plaque de cuisson. Enfourner 10 minutes à 180 °C.",
    appliance: "Four",
    ustensils: ["fouet", "saladier", "plaque de cuisson"],
  },
  {
    id: 26,
    image: "Recette26.jpg",
    name: "Soupe de tomates",
    servings: 2,
    ingredients: [
      {
        ingredient: "Tomate",
        quantity: 6,
      },
      {
        ingredient: "Pommes de terre",
        quantity: 1,
      },
      {
        ingredient: "Huile d'olives",
      },
      {
        ingredient: "Oignon",
        quantity: 1,
      },
      {
        ingredient: "Ail",
        quantity: 1,
        unit: "gousses",
      },
    ],
    time: 25,
    description:
      "Faire chauffer l’huile dans une cocotte-minute. Couper les légumes et les ajouter à l’huile chaude. Cuire 10 minutes en remuant, puis mixer et servir.",
    appliance: "Mixer",
    ustensils: ["cocotte-minute", "couteau"],
  },
  {
    id: 27,
    image: "Recette27.jpg",
    name: "Soupe à l'oseille",
    servings: 4,
    ingredients: [
      {
        ingredient: "Oseille",
        quantity: 2,
      },
      {
        ingredient: "Œuf",
        quantity: 1,
      },
      {
        ingredient: "Crème fraîche",
        quantity: 4,
        unit: "cuillère à soupe",
      },
      {
        ingredient: "Vermicelles",
        quantity: 1,
        unit: "verres",
      },
      {
        ingredient: "Beurre salé",
        quantity: 50,
        unit: "grammes",
      },
    ],
    time: 15,
    description:
      "Faire fondre l’oseille dans le beurre demi-sel. Verser 25 cl d’eau par personne, ajouter les vermicelles et laisser cuire. Retirer du feu et attendre 5 minutes avant d’incorporer le jaune d’œuf et la crème fraîche.",
    appliance: "Casserole",
    ustensils: ["couteau", "cuillère en bois"],
  },
  {
    id: 28,
    image: "Recette28.jpg",
    name: "Soupe de poireaux",
    servings: 4,
    ingredients: [
      {
        ingredient: "Poireau",
        quantity: 3,
      },
      {
        ingredient: "Pommes de terre",
        quantity: 400,
        unit: "grammes",
      },
      {
        ingredient: "Oseille",
        quantity: 75,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 50,
        unit: "grammes",
      },
      {
        ingredient: "Crème fraîche",
        quantity: 10,
        unit: "cl",
      },
    ],
    time: 80,
    description:
      "Émincer les blancs de poireaux et les faire revenir dans la moitié du beurre. Ajouter les pommes de terre en morceaux et l’eau. Laisser mijoter 45 minutes. Faire chauffer l’oseille avec le reste du beurre et l’incorporer à la soupe. Mixer et ajouter la crème.",
    appliance: "Mixer",
    ustensils: ["casserole", "couteau"],
  },
  {
    id: 29,
    image: "Recette29.jpg",
    name: "Houmous Express",
    servings: 2,
    ingredients: [
      {
        ingredient: "Pois chiches",
        quantity: 1,
        unit: "boites",
      },
      {
        ingredient: "Ail",
        quantity: 1,
        unit: "gousses",
      },
      {
        ingredient: "Citron",
        quantity: 2,
      },
      {
        ingredient: "Huile d'olive",
      },
      {
        ingredient: "Paprika",
      },
    ],
    time: 30,
    description:
      "Mettre les pois chiches et l’ail dans le mixeur avec l’huile d’olive. Ajouter le jus de citron et du paprika selon le goût. Mixer.",
    appliance: "Mixer",
    ustensils: ["cuillère en bois", "presse-citron"],
  },
  {
    id: 30,
    pantry: "Sel et poivre",
    image: "Recette30.jpg",
    name: "Purée de pois cassés",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pois Cassé",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Oignon",
        quantity: 1,
      },
      {
        ingredient: "Ail",
        quantity: 2,
        unit: "gousses",
      },
    ],
    time: 60,
    description:
      "Réunir les ingrédients dans une cocotte et les couvrir d’eau. Laisser cuire à feu doux pendant 1 heure. Mixer, saler et poivrer.",
    appliance: "Mixer",
    ustensils: ["casserole", "cuillère en bois"],
  },
  {
    id: 31,
    pantry: "Beurre, sel, poivre, thym et laurier",
    image: "Recette31.jpg",
    name: "Jardinière de légumes",
    servings: 4,
    ingredients: [
      {
        ingredient: "Carotte",
        quantity: 2,
      },
      {
        ingredient: "Pommes de terre",
        quantity: 2,
      },
      {
        ingredient: "Haricots verts",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Petits pois",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Lardons",
        quantity: 150,
        unit: "grammes",
      },
    ],
    time: 60,
    description:
      "Couper les carottes et les pommes de terre en cubes et les faire revenir dans du beurre. Ajouter les lardons et les faire dorer. Verser un grand verre d’eau pour 4 personnes. Ajouter les petits pois et les haricots verts précuits. Assaisonner de sel, de poivre, de thym et de laurier.",
    appliance: "Poêle",
    ustensils: ["couteau", "économe"],
  },
  {
    id: 32,
    pantry: "Beurre pour le pain",
    image: "Recette32.jpg",
    name: "Croque Monsieur à la dinde",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pain de mie",
        quantity: 8,
        unit: "tranches",
      },
      {
        ingredient: "Blanc de dinde",
        quantity: 4,
        unit: "tranches",
      },
      {
        ingredient: "Emmental",
        quantity: 8,
        unit: "tranches",
      },
      {
        ingredient: "Gruyère",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Lait",
        quantity: 5,
        unit: "cl",
      },
      {
        ingredient: "Noix de muscade",
        quantity: 1,
        unit: "pincées",
      },
    ],
    time: 20,
    description:
      "Beurrer les tranches de pain de mie. Entre deux tranches, disposer une tranche d’emmental, une de blanc de dinde puis une autre d’emmental. Mélanger le gruyère râpé avec le lait et la noix de muscade. Répartir sur les croque-monsieur et enfourner 10 minutes.",
    appliance: "Four",
    ustensils: ["râpe à fromage", "cuillère à soupe", "couteau"],
  },
  {
    id: 33,
    pantry: "Sel et poivre",
    image: "Recette33.jpg",
    name: "Sandwich au saumon fumé",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pain de mie",
        quantity: 8,
        unit: "tranches",
      },
      {
        ingredient: "Saumon Fumé",
        quantity: 4,
        unit: "tranches",
      },
      {
        ingredient: "Feuilles de laitue",
        quantity: 4,
      },
      {
        ingredient: "Fromage blanc",
        quantity: 4,
        unit: "cuillères à soupe",
      },
      {
        ingredient: "Jus de citron",
        quantity: 1,
        unit: "cuillères à soupe",
      },
    ],
    time: 5,
    description:
      "Mélanger le fromage blanc avec le jus de citron, saler et poivrer. Faire dorer le pain de mie et le tartiner de fromage blanc citronné. Ajouter une feuille de salade puis le saumon fumé.",
    appliance: "Four",
    ustensils: ["couteau", "cuillère en bois"],
  },
  {
    id: 34,
    pantry: "Sel et poivre",
    image: "Recette34.jpg",
    name: "Purée de patate douce",
    servings: 4,
    ingredients: [
      {
        ingredient: "Patate douce",
        quantity: 800,
        unit: "grammes",
      },
      {
        ingredient: "Crème fraîche",
        quantity: 20,
        unit: "cl",
      },
      {
        ingredient: "Huile d'olive",
      },
      {
        ingredient: "Orange",
        quantity: 1,
      },
    ],
    time: 25,
    description:
      "Éplucher les patates douces et les couper en morceaux. Les cuire 20 minutes dans une casserole d’eau bouillante. Mixer avec la crème et l’huile d’olive, puis saler et poivrer. Presser l’orange et incorporer son jus à la purée.",
    appliance: "Mixer",
    ustensils: ["couteau", "économe", "cuillère en bois"],
  },
  {
    id: 35,
    image: "Recette35.jpg",
    name: "Purée de carottes",
    servings: 2,
    ingredients: [
      {
        ingredient: "Carotte",
        quantity: 6,
      },
      {
        ingredient: "Pommes de terre",
        quantity: 1,
      },
      {
        ingredient: "Beurre",
        quantity: 20,
        unit: "grammes",
      },
      {
        ingredient: "Crème fraîche",
        quantity: 2,
        unit: "cuillères à soupe",
      },
      {
        ingredient: "Cumin",
        quantity: 1,
        unit: "cuillères à café",
      },
      {
        ingredient: "Noix de muscade",
        quantity: 1,
        unit: "pincées",
      },
    ],
    time: 25,
    description:
      "Éplucher les légumes et les couper en morceaux. Les cuire à la cocotte-minute environ 15 minutes. Mixer avec le beurre et la crème. Ajouter le cumin et la noix de muscade.",
    appliance: "Mixer",
    ustensils: ["cocotte-minute", "couteau", "cuillère en bois"],
  },
  {
    id: 36,
    pantry: "Sel, poivre et noix de muscade",
    image: "Recette36.jpg",
    name: "Lasagne Courgettes et Chèvre",
    servings: 2,
    ingredients: [
      {
        ingredient: "Courgette",
        quantity: 2,
      },
      {
        ingredient: "Fromage de chèvre",
        quantity: 4,
      },
      {
        ingredient: "Lait",
        quantity: 25,
        unit: "cl",
      },
      {
        ingredient: "Lasagnes",
        quantity: 5,
        unit: "feuilles",
      },
      {
        ingredient: "Gruyère",
        quantity: 40,
        unit: "grammes",
      },
      {
        ingredient: "Maïzena",
        quantity: 1,
        unit: "cuillères à soupe",
      },
    ],
    time: 35,
    description:
      "Râper les courgettes et les faire revenir 15 minutes. Ajouter le fromage de chèvre frais. Préparer la béchamel avec le lait et la Maïzena. Saler, poivrer et ajouter la noix de muscade. Dans un plat, alterner les couches de sauce, de lasagnes et de courgettes. Terminer par la sauce et le gruyère. Cuire 20 à 25 minutes à 180 °C.",
    appliance: "Four",
    ustensils: ["plat à gratin", "râpe à fromage", "fouet"],
  },
  {
    id: 37,
    image: "Recette37.jpg",
    name: "Courgettes farcies au boeuf",
    servings: 2,
    ingredients: [
      {
        ingredient: "Courgette",
        quantity: 2,
      },
      {
        ingredient: "Viande hachée",
        quantity: 600,
        unit: "grammes",
      },
      {
        ingredient: "Huile d'olives",
        quantity: 25,
        unit: "cl",
      },
      {
        ingredient: "Oignon",
        quantity: 1,
      },
      {
        ingredient: "Coulis de tomates",
        quantity: 20,
        unit: "cl",
      },
      {
        ingredient: "Gruyère",
        quantity: 50,
        unit: "grammes",
      },
    ],
    time: 60,
    description:
      "Couper les courgettes en deux dans la longueur et les évider. Faire revenir la chair dans l’huile d’olive. Ajouter l’oignon puis la viande hachée. Garnir les courgettes de farce et les napper de coulis de tomate. Enfourner 30 minutes et ajouter le fromage râpé avant la fin de la cuisson.",
    appliance: "Four",
    ustensils: ["couteau", "cuillère en bois", "poêle à frire"],
  },
  {
    id: 38,
    image: "Recette38.jpg",
    name: "Pain Perdu",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pain",
        quantity: 6,
        unit: "tranches",
      },
      {
        ingredient: "Lait",
        quantity: 25,
        unit: "cl",
      },
      {
        ingredient: "Œuf",
        quantity: 3,
      },
      {
        ingredient: "Sucre roux",
        quantity: 75,
        unit: "grammes",
      },
    ],
    time: 20,
    description:
      "Fouetter les œufs avec le sucre et le lait. Tremper les tranches de pain dans le mélange. Cuire au four environ 10 minutes à 180 °C et servir.",
    appliance: "Four",
    ustensils: ["fouet", "bol", "cuillère à soupe"],
  },
  {
    id: 39,
    image: "Recette39.jpg",
    name: "Crumble aux pommes",
    servings: 4,
    servingNote: "Base estimée à 4 personnes pour 2 pommes. La fiche initiale indiquait 40 personnes.",
    ingredients: [
      {
        ingredient: "Pomme",
        quantity: 2,
      },
      {
        ingredient: "Farine",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 50,
        unit: "grammes",
      },
      {
        ingredient: "Sucre roux",
        quantity: 80,
        unit: "grammes",
      },
    ],
    time: 40,
    description:
      "Couper les pommes en dés. Mélanger la farine, le sucre et le beurre dans un saladier. Beurrer le moule, y déposer les pommes et les recouvrir de pâte à crumble. Cuire 20 minutes au four.",
    appliance: "Four",
    ustensils: ["saladier", "couteau", "fouet"],
  },
  {
    id: 40,
    pantry: "Glaçons et menthe pour servir",
    image: "Recette40.jpg",
    name: "Limonade",
    servings: 4,
    ingredients: [
      {
        ingredient: "Eau",
        quantity: 1,
        unit: "Litres",
      },
      {
        ingredient: "Citron Vert",
        quantity: 3,
      },
      {
        ingredient: "Sucre en poudre",
        quantity: 4,
        unit: "cuillères à café",
      },
      {
        ingredient: "Bicarbonate",
        quantity: 1,
        unit: "cuillères à café",
      },
    ],
    time: 10,
    description:
      "Dans un saladier, mélanger l’eau, le jus des citrons et le sucre. Ajouter le bicarbonate. Servir avec des glaçons et une feuille de menthe.",
    appliance: "Saladier",
    ustensils: ["cuillère en bois"],
  },
  {
    id: 41,
    image: "Recette41.jpg",
    name: "Mousse au chocolat",
    servings: 4,
    ingredients: [
      {
        ingredient: "Œuf",
        quantity: 3,
      },
      {
        ingredient: "Chocolat noir",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Sucre vanillé",
        quantity: 1,
        unit: "sachets",
      },
    ],
    time: 20,
    description:
      "Séparer les blancs des jaunes d’œufs. Faire fondre le chocolat au bain-marie. Hors du feu, ajouter les jaunes et le sucre. Battre les blancs en neige et les incorporer délicatement au chocolat à la spatule. Verser dans un plat ou dans des verres et mettre au frais.",
    appliance: "Casserole",
    ustensils: ["fouet", "spatule", "verres"],
  },
  {
    id: 42,
    wait: { minutes: 120, note: "Préparer la mousse au moins 2 h à l’avance." },
    image: "Recette42.jpg",
    name: "Charlotte aux poires",
    servings: 3,
    ingredients: [
      {
        ingredient: "Chocolat",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 3,
      },
      {
        ingredient: "Poires au jus",
        quantity: 0.5,
        unit: "boites",
      },
      {
        ingredient: "Boudoirs",
        quantity: 15,
      },
    ],
    time: 60,
    description:
      "Préparer la mousse au chocolat au moins 2 heures à l’avance. Après ce temps de repos, imbiber les boudoirs de jus de poire. Dans le moule, alterner les couches de mousse, de boudoirs et de poires. Mettre au frais.",
    appliance: "Moule à charlotte",
    ustensils: ["saladier", "couteau", "fouet"],
  },
  {
    id: 43,
    image: "Recette43.jpg",
    name: "Tarte au citron",
    servings: 6,
    ingredients: [
      {
        ingredient: "Pâte brisée",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Sucre",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Beurre fondu",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 3,
      },
      {
        ingredient: "Citron",
      },
    ],
    time: 50,
    description:
      "Préchauffer le four à 200 °C. Étaler la pâte et la placer dans un moule. Battre les œufs avec le sucre et incorporer le jus de citron et le beurre. Verser sur la pâte et enfourner 30 minutes.",
    appliance: "Four",
    ustensils: ["rouleau à pâtisserie", "moule à tarte", "presse-citron"],
  },
  {
    id: 44,
    image: "Recette44.jpg",
    name: "Crème dessert au chocolat",
    servings: 6,
    ingredients: [
      {
        ingredient: "Lait",
        quantity: 1,
        unit: "litres",
      },
      {
        ingredient: "Chocolat",
        quantity: 200,
        unit: "grammes",
      },
      {
        ingredient: "Sucre",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 50,
        unit: "grammes",
      },
      {
        ingredient: "farine",
        quantity: 40,
        unit: "grammes",
      },
    ],
    time: 15,
    description:
      "Mélanger la farine et le beurre fondu en incorporant le lait petit à petit. Faire cuire puis ajouter le sucre et bien mélanger. Incorporer le chocolat en morceaux et faire chauffer 8 minutes en remuant avec une cuillère en bois. Répartir dans des verres.",
    appliance: "Casserole",
    ustensils: ["cuillère en bois"],
  },
  {
    id: 45,
    pantry: "Essence de vanille (facultative)",
    image: "Recette45.jpg",
    name: "Crème pâtissière",
    servings: 8,
    ingredients: [
      {
        ingredient: "Lait",
        quantity: 50,
        unit: "cl",
      },
      {
        ingredient: "Œuf",
        quantity: 2,
      },
      {
        ingredient: "Farine",
        quantity: 30,
        unit: "grammes",
      },
      {
        ingredient: "Sucre",
        quantity: 80,
        unit: "grammes",
      },
    ],
    time: 30,
    description:
      "Faire bouillir le lait, éventuellement avec de l’essence de vanille. Battre les œufs avec le sucre et incorporer la farine. Verser le lait chaud et remettre sur feu doux. Remuer pendant 5 à 10 minutes pour faire épaissir la crème.",
    appliance: "Casserole",
    ustensils: ["fouet", "saladier"],
  },
  {
    id: 46,
    pantry: "Rhum et beurre pour le plat",
    image: "Recette46.jpg",
    name: "Far breton",
    servings: 6,
    ingredients: [
      {
        ingredient: "Farine",
        quantity: 250,
        unit: "grammes",
      },
      {
        ingredient: "Sucre",
        quantity: 150,
        unit: "grammes",
      },
      {
        ingredient: "Sucre vanillé",
        quantity: 1,
        unit: "sachets",
      },
      {
        ingredient: "Œuf",
        quantity: 4,
      },
      {
        ingredient: "Lait",
        quantity: 1,
        unit: "litre",
      },
      {
        ingredient: "Pruneaux",
        quantity: 100,
        unit: "grammes",
      },
    ],
    time: 60,
    description:
      "Mélanger la farine, le sucre, les œufs et le sucre vanillé. Verser le lait petit à petit puis ajouter un petit verre de rhum pour 6 personnes. Verser la pâte dans un plat beurré et y répartir les pruneaux. Cuire 45 minutes à 200 °C.",
    appliance: "Four",
    ustensils: ["fouet", "moule", "verres"],
  },
  {
    id: 47,
    wait: { minutes: 60, note: "Prévoir 1 h au congélateur après la préparation." },
    image: "Recette47.jpg",
    name: "Mousse au citron",
    servings: 6,
    ingredients: [
      {
        ingredient: "Jus de citron",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Mascarpone",
        quantity: 250,
        unit: "grammes",
      },
      {
        ingredient: "Sucre",
        quantity: 100,
        unit: "grammes",
      },
      {
        ingredient: "Crème Fraîche",
        quantity: 20,
        unit: "cl",
      },
    ],
    time: 5,
    description:
      "Mélanger le jus de citron avec le sucre et le mascarpone. Incorporer la crème fraîche et mélanger. Mettre au congélateur pendant 1 heure et servir.",
    appliance: "Saladier",
    ustensils: ["fouet", "verres", "cuillère en bois"],
  },
  {
    id: 48,
    image: "Recette48.jpg",
    name: "Pizza",
    servings: 4,
    ingredients: [
      {
        ingredient: "Pâte à pizza",
        quantity: 1,
      },
      {
        ingredient: "Tomates pelées",
        quantity: 1,
        unit: "boites",
      },
      {
        ingredient: "Lardons",
        quantity: 1,
        unit: "barquettes",
      },
      {
        ingredient: "Champignons de Paris",
        quantity: 1,
        unit: "boites",
      },
      {
        ingredient: "Gruyère",
        quantity: 200,
        unit: "grammes",
      },
    ],
    time: 40,
    description:
      "Étaler la pâte à pizza. Écraser les tomates pelées et les répartir sur la pâte. Ajouter les lardons, les champignons et le gruyère. Enfourner 20 minutes à 220 °C.",
    appliance: "Four",
    ustensils: ["rouleau à pâtisserie", "râpe à fromage", "couteau"],
  },
  {
    id: 49,
    image: "Recette49.jpg",
    name: "Smoothie tropical",
    servings: 4,
    ingredients: [
      {
        ingredient: "Bananes",
        quantity: 2,
      },
      {
        ingredient: "Kiwis",
        quantity: 3,
      },
      {
        ingredient: "Mangue",
        quantity: 1,
      },
      {
        ingredient: "Ananas",
        quantity: 4,
        unit: "tranches",
      },
      {
        ingredient: "Miel",
        quantity: 2,
        unit: "cuillères à soupe",
      },
    ],
    time: 0,
    description:
      "Couper les fruits en morceaux. Les mixer au blender avec le miel jusqu’à obtenir une texture liquide. Mettre au frais et servir.",
    appliance: "Blender",
    ustensils: ["couteau", "verres"],
  },
  {
    id: 50,
    image: "Recette50.jpg",
    name: "Frangipane",
    servings: 2,
    ingredients: [
      {
        ingredient: "Pâte feuilletée",
        quantity: 400,
        unit: "grammes",
      },
      {
        ingredient: "Œuf",
        quantity: 6,
      },
      {
        ingredient: "Poudre d’amandes",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Beurre",
        quantity: 500,
        unit: "grammes",
      },
      {
        ingredient: "Sucre glace",
        quantity: 500,
        unit: "grammes",
      },
    ],
    time: 60,
    description:
      "Mélanger le sucre glace, la poudre d’amandes, le beurre et les œufs pour préparer la frangipane. Étaler la moitié de la pâte feuilletée dans un moule à tarte. Garnir de frangipane et recouvrir du reste de pâte feuilletée. Cuire au four 30 minutes.",
    appliance: "Four",
    ustensils: ["rouleau à pâtisserie", "fouet"],
  },
];
