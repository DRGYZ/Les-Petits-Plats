import assert from "node:assert/strict";
import { test } from "node:test";
import { runInContext } from "node:vm";
import { context, searchStatus } from "./load-app.mjs";

const {
  recipes, state, normalize, searchFunctional, searchLoops,
  runFilterPipeline, updateSearchStatus, setEngine,
} = runInContext(`({
    recipes, state, normalize, searchFunctional, searchLoops,
    runFilterPipeline, updateSearchStatus,
    setEngine(engine) { SEARCH_IMPL = engine; },
  })`, context);

function selectFacets({ ingredients = [], appliances = [], ustensils = [] } = {}) {
  return {
    ingredients: new Set(ingredients.map(normalize)),
    appliances: new Set(appliances.map(normalize)),
    ustensils: new Set(ustensils.map(normalize)),
  };
}

function resultIds(engine, query, selected) {
  setEngine(engine);
  return Array.from(runFilterPipeline(recipes, query, selected), (recipe) => recipe.id);
}

const creamIds = [1, 2, 5, 6, 7, 20, 21, 22, 23, 27, 28, 34, 35, 44, 45, 47];
const cocoFacets = {
  ingredients: ["Lait de coco"],
  appliances: ["Blender"],
  ustensils: ["cuillère à soupe"],
};
const cases = [
  ["appliance exclusion", "recettes avec du chocolat sans four", {}, [15, 41, 42, 44]],
  ["appliance exclusion facet", "chocolat", { appliances: ["Sans four"] }, [15, 41, 42, 44]],
  ["equipment conflict", "sans four", { appliances: ["Four"] }, []],
  ["empty search", "", {}, Array.from(recipes, (recipe) => recipe.id)],
  ["salted butter without saler", "beurre salé", {}, [15, 27]],
  ["split peas without casserole", "cassé", {}, [30]],
  ["grated without râper", "râpée", {}, [5, 16, 20, 32, 36, 37, 48]],
  ["salads including a lettuce leaf", "salades", {}, [4, 9, 11, 13, 24, 33]],
  ["purées", "purées", {}, [30, 34, 35]],
  ["tarts including tartlets", "tartes", {}, [5, 6, 7, 43, 50]],
  ["tartlets only", "tartelette", {}, [7]],
  ["puff pastry in plural", "recettes avec des pâtes feuilletées", {}, [5, 50]],
  ["shortcrust in reverse order", "brisées pâtes", {}, [6, 23, 43]],
  ["sweet pastry with facet", "pâtes sablées", { ingredients: ["Pâte sablée"] }, [7]],
  ["pizza dough", "pâtes à pizza", {}, [48]],
  ["limes", "citrons verts", {}, [2, 40]],
  ["green salads", "salades vertes", {}, [11]],
  ["sandwiches", "sandwiches", {}, [33]],
  ["pasta", "pâtes", {}, [16, 20, 21, 24]],
  ["dough or batter", "pâte", {}, [5, 6, 7, 14, 15, 23, 25, 39, 43, 46, 48, 50]],
  ["cream plural", "crèmes", {}, creamIds],
  ["accented query", "crème", {}, creamIds],
  ["unaccented query", "creme", {}, creamIds],
  ["natural recipe request", "recette de brownie", {}, [8]],
  ["recipe request with facets", "recettes avec du lait de coco et du citron", cocoFacets, [1]],
  ["French articles", "des poires", {}, [42]],
  ["elided articles", "de l’ail", {}, [26, 29, 30]],
  ["articles with facets", "du lait de coco", cocoFacets, [1]],
  ["almond meal", "poudre amandes", {}, [50]],
  ["water without knife or pieces", "eau", {}, [3, 10, 12, 27, 28, 30, 31, 34, 40]],
  ["garlic without détailler", "ail", {}, [26, 29, 30]],
  ["green peas", "petits pois", { ingredients: ["Petits pois"] }, [31]],
  ["balsamic vinegar", "balsamique", {}, [9]],
  ["combined terms", "poulet coco", {}, [3]],
  ["combined terms in reverse order", "coco poulet", {}, [3]],
  ["ingredient facet", "coco", { ingredients: cocoFacets.ingredients }, [1, 2, 3]],
  ["appliance facet", "coco", { appliances: cocoFacets.appliances }, [1]],
  ["utensil facet", "coco", { ustensils: cocoFacets.ustensils }, [1]],
  ["all three facets", "coco", cocoFacets, [1]],
  ["empty search with facets", "", cocoFacets, [1]],
  ["no result with facets", "poulet coco", cocoFacets, []],
  ["no matching term", "zzzintrouvable", {}, []],
];

for (const [label, query, facets, expected] of cases) {
  test(`both engines preserve the ordered results for ${label}`, () => {
    const selected = selectFacets(facets);
    assert.deepEqual(resultIds(searchFunctional, query, selected), expected);
    assert.deepEqual(resultIds(searchLoops, query, selected), expected);
  });
}

test("the coco shortcut count reflects the facets it will keep", () => {
  state.query = "poulet coco";
  for (const [facets, expected] of [[{}, [1, 2, 3]], [cocoFacets, [1]]]) {
    state.selected = selectFacets(facets);
    for (const engine of [searchFunctional, searchLoops]) {
      assert.deepEqual(resultIds(engine, "coco", state.selected), expected);
      updateSearchStatus();
      assert.match(searchStatus.innerHTML, new RegExp(`Voir aussi « coco » \\(${expected.length} recettes?\\)`));
    }
  }
});

test("the coco shortcut is hidden when the active facet leaves no matches", () => {
  state.query = "poulet coco";
  state.selected = selectFacets({ appliances: ["Four"] });
  for (const engine of [searchFunctional, searchLoops]) {
    assert.deepEqual(resultIds(engine, "coco", state.selected), []);
    updateSearchStatus();
    assert.doesNotMatch(searchStatus.innerHTML, /Voir aussi/);
  }
});

test("time caps include the boundary, exclude unknown durations and preserve both engines", () => {
  const fixtures = [
    { id: 1001, time: 0, name: "Riz" },
    { id: 1002, time: 15, name: "Riz" },
    { id: 1003, time: 16, name: "Riz" },
    { id: 1004, time: 10, name: "Pâtes" },
  ];
  for (const engine of [searchFunctional, searchLoops]) {
    setEngine(engine);
    const ids = limit => Array.from(runFilterPipeline(fixtures, "riz", selectFacets(), limit), row => row.id);
    assert.deepEqual(ids(15), [1002]);
    assert.deepEqual(ids(0), [1001, 1002, 1003]);
    assert.equal(runFilterPipeline(recipes, "", selectFacets(), 15).length, 9);
  }
});

test("empty searches offer the first usable duration with an exact result count", () => {
  const suggest = runInContext("suggestDuration", context);
  const limits = [15, 30, 45, 60];
  const queries = new Set(recipes.flatMap(recipe => [recipe.name, ...recipe.name.split(" ")]));
  for (const engine of [searchFunctional, searchLoops]) {
    for (const query of queries) {
      const results = limit => runFilterPipeline(recipes, query, selectFacets(), limit, engine);
      const all = results(0);
      for (const limit of limits) {
        if (!all.length || results(limit).length) continue;
        const expected = limits.find(value => value > limit && results(value).length) ?? 0;
        const actual = suggest(all, limit, limits);
        assert.equal(actual.minutes, expected, query);
        assert.equal(actual.count, results(expected).length, query);
      }
    }
  }
  assert.equal(suggest([], 15, limits), null);
});

test("recovery can remove a leading typo while preserving the time limit", () => {
  const recover = runInContext("buildRecoveryOptions", context);
  state.selected = selectFacets();
  state.maxMinutes = 15;
  state.query = "xyzzy citron";
  for (const engine of [searchFunctional, searchLoops]) {
    setEngine(engine);
    const count = runFilterPipeline(recipes, "citron", state.selected, 15).length;
    assert.ok(count > 0);
    const labels = Array.from(recover(), item => item.label);
    assert.ok(labels.includes(`Essayer « citron » (${count})`));
    assert.equal(labels.at(-1), "Tout afficher (50)");
    assert.ok(labels.every(label => !label.includes("coco")));
    updateSearchStatus();
    assert.ok(searchStatus.innerHTML.includes("Voir aussi « citron »"));
  }
  state.maxMinutes = 0;
});

test("ingredient filters group known variants and normalize the French ligature", () => {
  const facets = runInContext("collectFacets(recipes).ingredients", context);
  assert.equal(facets.filter(([key]) => key.startsWith("banane")).length, 1);
  for (const engine of [searchFunctional, searchLoops]) {
    const eggs = resultIds(engine, "oeuf", selectFacets());
    assert.ok(eggs.length > 0);
    assert.deepEqual(resultIds(engine, "œuf", selectFacets()), eggs);
    const bananas = resultIds(engine, "", selectFacets({ ingredients: ["Banane"] }));
    assert.equal(bananas.length, facets.find(([key]) => key === "banane")[2]);
  }
});

test("every displayed facet count matches the recipes it actually returns", () => {
  const collectFacets = runInContext("collectFacets", context);
  for (const list of [recipes, searchFunctional(recipes, "coco")]) {
    for (const [type, entries] of Object.entries(collectFacets(list))) {
      for (const [key, label, count] of entries) {
        const filters = selectFacets({ [type]: [key] });
        assert.equal(runFilterPipeline(list, "", filters).length, count, label);
      }
    }
  }
});

test("replacing a recipe with the same id refreshes its text and facets", () => {
  const original = { id: 1, ingredients: ["Pomme", "Pommes"] };
  const replacement = { id: 1, ingredients: ["Poire"] };
  const collectFacets = runInContext("collectFacets", context);
  const apples = selectFacets({ ingredients: ["pomme"] });
  for (const engine of [searchFunctional, searchLoops]) {
    assert.equal(engine([original], "pomme").length, 1);
    assert.equal(engine([replacement], "pomme").length, 0);
  }
  assert.equal(collectFacets([original]).ingredients[0][2], 1);
  assert.equal(runFilterPipeline([original], "", apples).length, 1);
  assert.equal(runFilterPipeline([replacement], "", apples).length, 0);
});

test("known ingredient variants agree in search, card highlights and both engines", () => {
  const match = runInContext("isIngredientMatched", context);
  const old = { query: state.query, selected: state.selected };
  state.selected = selectFacets();
  try {
    for (const [alias, canonical] of runInContext("ingredientAliases", context)) {
      state.query = alias;
      assert(match(canonical), alias);
      for (const engine of [searchFunctional, searchLoops]) {
        const ids = resultIds(engine, alias, state.selected);
        const exact = resultIds(engine, "", selectFacets({ ingredients: [canonical] }));
        assert(exact.length > 0);
        assert(exact.every(id => ids.includes(id)), alias);
        assert.equal(engine([{ ingredients: [canonical] }], alias).length, 1);
      }
    }
    assert.equal(searchLoops([{ ingredients: ["Pomme de terre"] }], "pommes").length, 0);
  } finally {
    Object.assign(state, old);
  }
});

test("empty searches can fix one misspelled ingredient without widening filters", () => {
  const suggest = runInContext("suggestCorrection", context);
  for (const engine of [searchFunctional, searchLoops]) {
    setEngine(engine);
    for (const word of ["pouelt", "poulett", "pouet", "pouletz", "poulat"]) {
      const result = suggest(recipes, [word, "coco"], selectFacets({ ingredients: ["Lait de coco"] }), 0);
      assert.equal(result?.query, "poulet coco");
      assert.equal(result.count, 1);
      assert.equal(suggest(recipes, [word, "coco"], selectFacets(), 15), null);
    }
    assert.equal(suggest(recipes, ["pouelt", "coco"], selectFacets({ appliances: ["Blender"] }), 0), null);
    assert.equal(suggest(recipes, ["poulet", "coco"], selectFacets(), 0), null);
    assert.equal(suggest(recipes, ["pouelt", "ccoo"], selectFacets(), 0), null);
    assert.equal(suggest(recipes, ["x".repeat(10000)], selectFacets(), 0), null);
    assert.equal(suggest([{ name: "Riz blanc et flanc" }], ["clanc"], selectFacets(), 0), null);
  }
});

test("shortlists account for mandatory waiting even when the source time is shorter", () => {
  for (const engine of [searchFunctional, searchLoops]) {
    const ids = limit => Array.from(runFilterPipeline(recipes, "", selectFacets(), limit, engine), r => r.id);
    for (const id of [2, 42, 47]) {
      assert.ok(ids(0).includes(id));
      assert.ok(!ids(60).includes(id));
    }
    assert.ok(ids(60).includes(8));
  }
});

test("known plurals match without confusing eggs and beef or pears and leeks", () => {
  for (const engine of [searchFunctional, searchLoops]) {
    const ids = q => resultIds(engine, q, selectFacets());
    assert.deepEqual(ids("bœuf"), [37]);
    assert.ok(!ids("œuf").includes(37));
    for (const [one, many] of [["œuf", "oeufs"], ["poire", "poires"], ["poireau", "poireaux"],
      ["orange", "oranges"], ["oignon", "oignons"], ["patate douce", "patates douces"],
      ["fromage blanc", "fromages blancs"], ["chocolat noir", "chocolats noirs"],
      ["glace à la vanille", "glaces à la vanille"], ["poivron rouge", "poivrons rouges"],
      ["crème fraîche", "crèmes fraîches"], ["œuf dur", "œufs durs"]]) {
      assert.ok(ids(one).length > 0);
      assert.deepEqual(ids(one), ids(many));
    }
    assert.ok(!ids("poire").some(id => ids("poireaux").includes(id)));
    assert.ok(ids("poiv").length > 0);
  }
});

test("pasting repeated ingredients does not multiply the compound-word checks", () => {
  const tokenize = runInContext("tokenize", context);
  const query = "pommes de terre ".repeat(3000);
  assert.deepEqual([...tokenize(query)], ["pommes", "terre"]);
  for (const engine of [searchFunctional, searchLoops]) {
    assert.deepEqual(engine(recipes, query), engine(recipes, "pommes de terre"));
  }
});

test("common dish names stay distinct from compound ingredients and utensils", () => {
  for (const engine of [searchFunctional, searchLoops]) {
    const ids = query => resultIds(engine, query, selectFacets());
    assert.deepEqual(ids("pommes"), [6, 11, 12, 39]);
    assert.deepEqual(ids("pomme"), ids("pommes"));
    assert.deepEqual(ids("pomme de terre"), [10, 13, 26, 28, 31, 35]);
    assert.deepEqual(ids("terre pommes"), ids("pomme de terre"));
    assert.deepEqual(ids("soupes"), [26, 27, 28]);
    assert.deepEqual(ids("soupe"), ids("soupes"));
    assert.deepEqual(ids("cuillère à soupe"), [1, 2, 32, 38]);
    assert.deepEqual(ids("soupe de pommes de terre"), [26, 28]);
    assert.deepEqual(ids("sel"), [27, 31]);
    assert.deepEqual(ids("cru"), [2]);
    assert.deepEqual(ids("thé"), []);
    assert.deepEqual(ids("crum"), [39]);
    assert.equal(engine([{ name: "Soupe", ustensils: ["Cuillère à soupe"] }], "soupe").length, 1);
  }
});

test("ingredient words inside unrelated preparation and tool names are not hits", () => {
  const unrelated = { description: "Détailler la laitue jusqu’à obtenir des morceaux de poisson",
    ustensils: ["Couteau", "Cocotte", "Blender"], ingredients: ["Poisson", "Miel", "Parmesan", "Vinaigrette"] };
  for (const engine of [searchFunctional, searchLoops]) {
    for (const term of ["ail", "lait", "jus", "eau", "coco", "blé", "pois", "mie", "parme", "vin", "vinaigre"]) {
      assert.equal(engine([unrelated, { name: term }], term).length, 1, term);
    }
    assert.equal(engine([unrelated], "cocot").length, 1);
    assert.equal(engine([unrelated], "laitue").length, 1);
  }
});

test("recipe phrases preserve all 50 title searches and keep meaningful modifiers", () => {
  const tokenize = runInContext("tokenize", context);
  assert.deepEqual([...tokenize("recettes avec du lait et du chocolat")], ["lait", "chocolat"]);
  assert.deepEqual([...tokenize("recette sans lait")], ["sans", "lait"]);
  assert.deepEqual([...tokenize("avec")], ["avec"]);
  for (const recipe of recipes) {
    const expected = searchFunctional(recipes, recipe.name);
    for (const engine of [searchFunctional, searchLoops]) {
      assert.deepEqual(engine(recipes, "recette de " + recipe.name), expected, recipe.name);
    }
  }
});

test("every title, ingredient, appliance and utensil finds its own recipe in both engines", () => {
  for (const recipe of recipes) {
    const labels = [recipe.name, recipe.appliance, ...recipe.ustensils,
      ...recipe.ingredients.map(item => item.ingredient)];
    for (const label of labels) {
      const expected = searchFunctional(recipes, label);
      assert(expected.includes(recipe), recipe.name + " · " + label);
      assert.deepEqual(searchLoops(recipes, label), expected, label);
    }
  }
});

test("every empty pantry combination has exact suggestions removing the fewest ingredients", () => {
  const { closestFacetChanges, QUICK_INGREDIENTS } = runInContext("({closestFacetChanges, QUICK_INGREDIENTS})", context);
  const combinations = Array.from({ length: 2 ** QUICK_INGREDIENTS.length }, (_, mask) => {
    const ingredients = QUICK_INGREDIENTS.filter((_, i) => mask & (1 << i));
    const selected = selectFacets({ ingredients });
    return { mask, selected, count: runFilterPipeline(recipes, "", selected).length };
  });
  for (const { mask, selected, count } of combinations) {
    const found = closestFacetChanges(recipes, "", selected, 0);
    if (count) {
      assert.equal(found.length, 0);
      continue;
    }
    const viable = combinations.filter(item => item.count && (item.mask & mask) === item.mask);
    const most = Math.max(...viable.map(item => item.selected.ingredients.size));
    const expected = viable.filter(item => item.selected.ingredients.size === most);
    assert.equal(found.length, expected.length);
    for (const change of found) {
      const remaining = new Set(selected.ingredients);
      for (const [type, key] of change.missing) {
        assert.equal(type, "ingredients");
        assert(remaining.delete(key));
      }
      assert.equal(remaining.size, most);
      const matches = runFilterPipeline(recipes, "", { ...selected, ingredients: remaining });
      assert.equal(matches.length, change.count);
      assert(change.count > 0);
    }
  }
});

test("closest filters preserve the typed query and the duration in both engines", () => {
  const closest = runInContext("closestFacetChanges", context);
  const selected = selectFacets({ ingredients: ["Chocolat"], appliances: ["Four"] });
  for (const engine of [searchFunctional, searchLoops]) {
    setEngine(engine);
    const changes = closest(recipes, "coco", selected, 15);
    assert.equal(changes.length, 1);
    assert.equal(changes[0].count, 1);
    assert.equal(changes[0].missing.length, 2);
    assert.equal(closest(recipes, "poulet coco", selected, 15).length, 0);
  }
  setEngine(searchFunctional);
});

test("typo recovery exposes the smallest usable duration and exact counts without changing filters", () => {
  const { suggestQueries, tokenize } = runInContext("({ suggestQueries, tokenize })", context);
  const limits = [0, 15, 30, 45, 60];
  for (const engine of [searchFunctional, searchLoops]) {
    setEngine(engine);
    for (const [input, query, minutes] of [
      ["puréee", "puree", 30], ["citorn", "citron", 15],
      ["pouelt coco", "poulet coco", 0], ["charlottte", "charlotte", 0],
    ]) {
      const selected = selectFacets();
      const options = suggestQueries(recipes, tokenize(input), selected, 15, limits);
      assert.equal(options[0].query, query);
      assert.equal(options[0].minutes, minutes);
      for (const option of options) {
        const matches = runFilterPipeline(recipes, option.query, selected, option.minutes);
        assert.equal(option.count, matches.length);
        assert.ok(option.count > 0);
      }
    }
    const selected = selectFacets({ ingredients: ["Chocolat"] });
    assert.equal(suggestQueries(recipes, ["pureee"], selected, 15, limits).length, 0);
    assert.deepEqual([...selected.ingredients], ["chocolat"]);
  }
});

test("exact titles lead related dishes without changing either engine's order", () => {
  const { titleMatchesFirst, tokenize } = runInContext("({ titleMatchesFirst, tokenize })", context);
  for (const search of [searchFunctional, searchLoops]) {
    const ranked = query => titleMatchesFirst(search(recipes, query), tokenize(query));
    for (const recipe of recipes) {
      assert.equal(ranked(recipe.name)[0], recipe, recipe.name);
      assert.equal(ranked("recette de " + recipe.name)[0], recipe, recipe.name);
    }
    const original = search(recipes, "tomate");
    const result = titleMatchesFirst(original, tokenize("tomate"));
    assert.deepEqual(Array.from(result.slice(0, 3), r => r.name), [
      "Salade tomate, mozzarella et pommes", "Gratin de pâtes à la tomate", "Soupe de tomates",
    ]);
    assert.deepEqual(Array.from(result.slice(3)), Array.from(original).filter(r => !r.name.includes("tomate")));
    assert.equal(original[0].id, 2);
    assert.deepEqual(Array.from(ranked("limonade"), r => r.id), [40, 1]);
    assert.deepEqual(Array.from(ranked("riz"), r => r.id), [4, 3]);
    assert.deepEqual(Array.from(search(recipes, "riz"), r => r.id), [3, 4]);
  }
});

test("a compound ingredient outranks terms spread across the instructions", () => {
  const { titleMatchesFirst, tokenize } = runInContext("({ titleMatchesFirst, tokenize })", context);
  for (const search of [searchFunctional, searchLoops]) {
    const ids = query => Array.from(titleMatchesFirst(search(recipes, query), tokenize(query)), r => r.id);
    assert.deepEqual(ids("sucre glace"), [19, 50, 8, 22]);
    assert.deepEqual(ids("recettes avec du fromage blanc"), [33, 32]);
    assert.deepEqual(ids("jus de citron").slice(0, 4), [1, 17, 33, 47]);
    assert.deepEqual(ids("glace sucre"), ids("sucre glace"));
  }
});

test("sans four checks instructions, keeps forks and stays intact during typo recovery", () => {
  const dishes = [
    { appliance: "Poêle", ustensils: ["Fourchette"] },
    { appliance: "Poêle", description: "Enfourner le plat." },
    { appliance: "Poêle", description: "Finir au four." },
    { appliance: "Four" },
  ];
  for (const engine of [searchFunctional, searchLoops]) {
    assert.deepEqual(Array.from(engine(dishes, "SANS FOUR")), [dishes[0]]);
    assert.equal(engine(dishes, "sans fourchette").length, 0);
    setEngine(engine);
    const suggest = runInContext("suggestQueries", context);
    const options = suggest(recipes, ["chocloat", "sans four"], selectFacets(), 0, []);
    assert.equal(options[0].query, "chocolat sans four");
    assert.equal(options[0].count, 4);
    assert(options.every(option => option.query.includes("sans four")));
  }
});
