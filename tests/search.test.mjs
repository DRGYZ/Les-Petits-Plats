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
  ["empty search", "", {}, Array.from(recipes, (recipe) => recipe.id)],
  ["accented query", "crème", {}, creamIds],
  ["unaccented query", "creme", {}, creamIds],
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
  for (const [facets, expected] of [[{}, [1, 2, 3, 26, 30, 35]], [cocoFacets, [1]]]) {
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

test("comparison scales from original quantities and preserves missing units", () => {
  const format = runInContext("formatIngredientAmount", context);
  const item = Object.freeze({ quantity: "0.5", unit: "g" });
  assert.equal(format(item, 4, 2), "0,25g");
  assert.equal(format(item, 4, 8), "1g");
  assert.equal(format(item, 4, 0), "0.5g");
  assert.equal(format({ quantity: 1 }, 3, 1), "0,33");
  assert.equal(format({ unit: "g" }, 4, 2), "g");
  assert.equal(format("Sel", 4, 2), "");
});

test("shopping list adds before rounding and keeps incompatible units separate", () => {
  const list = runInContext("shoppingList", context);
  const recipe = { servings: 3, ingredients: [
    { ingredient: "Sucre", quantity: 1, unit: "grammes" },
    { ingredient: "sucre", quantity: "1", unit: "g" },
    { ingredient: "Sucre", quantity: 1, unit: "cuillère à soupe" },
    "Sel",
  ] };
  const rows = list([recipe], 1);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].name, "Sel");
  assert.equal(rows[0].amount, "");
  assert.equal(rows[1].amount, "0,67g");
  assert.equal(rows[2].amount, "0,33 c. à s.");
  assert.equal(list([recipe, recipe], 0)[1].amount, "4g");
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
    assert.equal(runFilterPipeline(recipes, "", selectFacets(), 15).length, 10);
  }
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

test("shared menus accept three distinct catalogue IDs and bounded portions", () => {
  const parse = runInContext("readComparison", context);
  const menu = query => parse(new URLSearchParams(query), recipes);
  const result = menu("recettes=1,1,999,2,3,4&parts=12");
  assert.deepEqual([...result.ids], [1, 2, 3]);
  assert.equal(result.portions, 12);
  for (const parts of ["0", "13", "1.5", "1e1", ""]) {
    assert.equal(menu("recettes=3&parts=" + parts).portions, 0);
  }
  assert.equal(menu("recettes=999&parts=6").portions, 0);
});

test("real shopping quantities combine milk volumes across three original units", () => {
  const list = runInContext("shoppingList", context);
  const items = list(recipes.filter(r => [15, 18, 19].includes(r.id)), 0);
  const milk = items.filter(row => row.name === "Lait");
  assert.equal(milk.length, 1);
  assert.equal(milk[0].amount, "2,1L");
  const totals = list([{ ingredients: [
    { ingredient: "Pommes", quantity: 1, unit: "kg" },
    { ingredient: "Pomme", quantity: 50, unit: "g" },
    { ingredient: "Pommes de terre", quantity: 1, unit: "kg" },
    { ingredient: "Pomme", quantity: 1 },
  ] }], 0);
  assert.equal(totals.length, 3);
  assert.ok(totals.some(row => row.amount === "1,05kg"));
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
