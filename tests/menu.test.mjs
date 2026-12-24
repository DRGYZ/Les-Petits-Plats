import assert from "node:assert/strict";
import { test } from "node:test";
import { runInContext } from "node:vm";
import { context } from "./load-app.mjs";

const recipes = runInContext("recipes", context);

test("every grocery has one aisle, without changing quantities or losing reminders", () => {
  const { shoppingList, shoppingGroups } = context;
  const items = shoppingList(recipes, 4);
  const groups = new Map(shoppingGroups(items, true));
  assert(!groups.has("Autres"));
  const keys = rows => Array.from(rows, item => item.key).sort();
  assert.deepEqual(keys([...groups.values()].flat()), keys(items));
  assert.deepEqual(keys(groups.get("À vérifier")), keys(items.filter(item => item.dish)));
  assert(groups.get("Fruits et légumes").some(item => item.name === "Jus de citron"));
  assert(groups.get("Épicerie salée").some(item => item.name === "Lait de coco"));
  assert(groups.get("Produits frais et œufs").some(item => item.name === "Lait"));
  assert.equal(shoppingGroups([{ name: "Nouveauté" }], true)[0][0], "Autres");
});

test("copied groceries skip finished aisles and keep each remaining line intact", () => {
  const { shoppingList, shoppingNote } = context;
  const menu = [recipes[2], recipes[0]];
  const taken = new Set(shoppingList(menu, 4).filter(item => item.name === "Poulet").map(item => item.key));
  const grouped = shoppingNote(menu, 4, taken, true);
  assert(!grouped.includes("Viandes et poissons"));
  assert(grouped.includes("Fruits et légumes"));
  const lines = note => note.split("\n").filter(line => line.startsWith("☐")).sort();
  assert.deepEqual(lines(grouped), lines(shoppingNote(menu, 4, taken)));
});

test("the crumble shows its estimated yield and scales consistently in the kitchen and shopping list", () => {
  runInContext("Object.assign(state, emptyMenu())", context);
  const crumble = recipes.find(recipe => recipe.id === 39);
  const cook = runInContext("cookingRecipe", context);
  const shopping = runInContext("shoppingList", context);
  assert.equal(cook(39).portions, 4);
  assert.match(cook(39).amounts, /estimée à 4 personnes.*40 personnes/);
  assert.match(cook(39, 2).amounts, /50\u00a0g/);
  assert.equal(shopping([crumble], 2).find(item => item.name === "Farine").amount, "50\u00a0g");
});

test("a kitchen sheet keeps every step, equipment and the current portions without menu controls", () => {
  runInContext("Object.assign(state, emptyMenu())", context);
  const cook = runInContext("cookingRecipe", context);
  const sheet = runInContext("kitchenSheet", context);
  for (const recipe of recipes) {
    const dish = cook(recipe.id, 2);
    const html = sheet(dish);
    assert.ok(html.includes(dish.amounts));
    assert.match(html, /Pour 2 pers/);
    assert.match(html, /Ustensiles/);
    assert.equal(html.match(/<li>/g).length, dish.steps.length);
    assert.doesNotMatch(html, /<(button|input|img)\b/);
  }
});

test("comparison scales from original quantities and preserves missing units", () => {
  const format = runInContext("formatIngredientAmount", context);
  const item = Object.freeze({ quantity: "0.5", unit: "g" });
  assert.equal(format(item, 4, 2), "0,25\u00a0g");
  assert.equal(format(item, 4, 8), "1\u00a0g");
  assert.equal(format(item, 4, 0), "0,5\u00a0g");
  assert.equal(format({ quantity: 1 }, 3, 1), "1/3");
  assert.equal(format({ unit: "g" }, 4, 2), "g");
  assert.equal(format("Sel", 4, 2), "");
});

test("scaled recipe units retain shopping-list precision for every serving choice", () => {
  const format = runInContext("formatIngredientAmount", context);
  const list = runInContext("shoppingList", context);
  const units = { g: 1, kg: 1000, ml: 1, cl: 10, L: 1000 };
  const measure = amount => {
    const [digits, unit] = amount.split("\u00a0");
    return Number(digits.replaceAll("\u202f", "").replace(",", ".")) * units[unit];
  };
  assert.equal(format({ quantity: 1, unit: "litre" }, 6, 1), "166,67\u00a0ml");
  assert.equal(format({ quantity: 1, unit: "litre" }, 6, 3), "0,5\u00a0L");
  for (const recipe of recipes) {
    for (const item of recipe.ingredients) {
      if (!Number.isFinite(measure(format(item)))) continue;
      for (let portions = 1; portions <= 12; portions++) {
        const shown = format(item, recipe.servings, portions);
        const [row] = list([{ ...recipe, ingredients: [item] }], portions);
        assert.ok(Math.abs(measure(shown) - measure(row.amount)) < 1e-8,
          recipe.name + " / " + portions + " / " + shown + " vs " + row.amount);
      }
    }
  }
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
  assert.equal(rows[1].amount, "0,67\u00a0g");
  assert.equal(rows[2].amount, "1/3 c. à s.");
  assert.equal(list([recipe, recipe], 0)[1].amount, "4\u00a0g");
});

test("shared menus accept three distinct catalogue IDs and bounded portions", () => {
  const parse = runInContext("readComparison", context);
  const menu = query => parse(new URLSearchParams(query), recipes);
  const result = menu("recettes=1,1,999,2,3,4&parts=12");
  assert.deepEqual([...result.ids], [1, 2, 3]);
  assert.equal(result.portions, 12);
  assert.match(result.notice, /Menu partiel/);
  assert.match(menu("recettes=999").notice, /Aucune recette/);
  assert.match(menu("recettes=3&parts=4&parts=2").notice, /invalide/);
  assert.equal(menu("recettes=3,4&parts=2").notice, "");
  assert.equal(menu("").notice, "");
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
  assert.equal(milk[0].amount, "2,1\u00a0L");
  const totals = list([{ ingredients: [
    { ingredient: "Pommes", quantity: 1, unit: "kg" },
    { ingredient: "Pomme", quantity: 50, unit: "g" },
    { ingredient: "Pommes de terre", quantity: 1, unit: "kg" },
    { ingredient: "Pomme", quantity: 1 },
  ] }], 0);
  assert.equal(totals.length, 3);
  assert.ok(totals.some(row => row.amount === "1,05\u00a0kg"));
});

test("shared menus keep the selection order after skipping duplicates and unknown recipes", () => {
  const { readComparison, selectedRecipes } = runInContext("({ readComparison, selectedRecipes })", context);
  const { ids } = readComparison(new URLSearchParams("recettes=19,3,3,999,1"), recipes);
  assert.deepEqual(Array.from(selectedRecipes(recipes, ids), recipe => recipe.id), [19, 3, 1]);
});

test("shopping note excludes checked items and preserves adjusted totals", () => {
  const selection = [{ name: "Crêpes", servings: 2, ingredients: [
    { ingredient: "Lait", quantity: 20, unit: "cl" }, "Sel", "Citron",
  ] }];
  const items = runInContext("shoppingList", context)(selection, 4);
  const note = runInContext("shoppingNote", context);
  const checked = new Set([items.find(item => item.name === "Citron").key]);
  assert.equal(note(selection, 4, checked),
    "Liste de courses · 4 pers.\nCrêpes\n\n☐ Lait — 400\u00a0ml\n☐ Sel — à prévoir");
});

test("countable ingredients use exact fractions and the French unit agrees", () => {
  const format = runInContext("formatIngredientAmount", context);
  assert.equal(format({ quantity: "0.5", unit: "tasses" }), "1/2 tasse");
  assert.equal(format({ quantity: 3, unit: "boites" }, 2, 1), "1 1/2 boîte");
  assert.equal(format({ quantity: 4, unit: "gousses" }, 2, 1), "2 gousses");
  assert.equal(format({ quantity: 0.33 }), "0,33");
  assert.equal(format({ quantity: 1, unit: "grammes" }, 3, 1), "0,33\u00a0g");
  assert.equal(format({ quantity: "un peu" }), "un peu");
  const list = runInContext("shoppingList", context);
  const items = list([{ servings: 3, ingredients: [
    { ingredient: "Ail", quantity: 1, unit: "gousses" },
    { ingredient: "Ail", quantity: 1, unit: "gousses" },
  ] }], 1);
  assert.equal(items[0].amount, "2/3 gousse");
});

test("scaled totals keep the original units of each recipe and follow menu order", () => {
  const list = runInContext("shoppingList", context);
  const items = list([19, 15, 18].map(id => recipes.find(r => r.id === id)), 8);
  const milk = items.find(row => row.name === "Lait");
  assert.equal(milk.amount, "3,28\u00a0L");
  assert.deepEqual(Array.from(milk.sources, item => item.amount), ["2\u00a0L", "480\u00a0ml", "80\u00a0cl"]);
  assert.equal(milk.sources[0].recipe, "Shake Banane Kiwi");
});

test("pantry reminders follow dishes and checks without changing the portion totals", () => {
  const list = runInContext("shoppingList", context);
  const note = runInContext("shoppingNote", context);
  const menu = [20, 46, 8].map(id => recipes.find(r => r.id === id));
  const rows = list(menu, 8);
  const extras = rows.filter(row => row.dish);
  assert.deepEqual(Array.from(extras, row => row.name),
    ["Jaune d’œuf", "Rhum et beurre pour le plat", "Glace (facultative)"]);
  assert.deepEqual(rows.filter(row => !row.dish), list(menu.map(r => ({ ...r, pantry: null })), 8));
  assert.notEqual(extras[0].key, list(menu, 2).find(row => row.dish).key);
  const text = note(menu, 8, new Set([extras[1].key]));
  assert.match(text, /À vérifier pour Pâtes carbonara · Jaune d’œuf/);
  assert.doesNotMatch(text, /Rhum/);
});

test("lemonade measures juice by whole lemons separately from spoonfuls", () => {
  const list = runInContext("shoppingList", context);
  const rows = list(recipes.filter(r => [1, 17].includes(r.id)), 3)
    .filter(row => row.name === "Jus de citron");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].amount, "6 citrons");
  assert.equal(rows[1].amount, "1/2 c. à s.");
});

test("history restores only matching menu panels and never private progress", () => {
  const { emptyMenu, menuVisit, restoreMenu } = context;
  const state = { ...emptyMenu(), expandedIds: new Set([1, 49]), query: "private" };
  state.compareIds = new Set([3, 1]);
  state.shoppingOpen = true;
  state.checkedItems.add("private");
  state.completedSteps.set(1, new Set([2]));
  const saved = menuVisit(state);
  assert.deepEqual(JSON.parse(JSON.stringify(saved)), {
    ids: "3,1", expanded: [1], open: false, shopping: true,
  });
  const fresh = { expandedIds: new Set() };
  assert.equal(restoreMenu(fresh, { ids: new Set([3, 1]), portions: 4 }, saved), true);
  assert.equal(fresh.compareOpen, false);
  assert.equal(fresh.shoppingOpen, true);
  assert.equal(fresh.completedSteps.size + fresh.checkedItems.size, 0);
  assert.deepEqual([...fresh.expandedIds], [1]);
  assert.equal(restoreMenu(fresh, { ids: new Set([1, 3]), portions: 2 }, saved), false);
  assert.equal(fresh.compareOpen, true);
  assert.equal(fresh.shoppingOpen, false);
});

test("removing the final dish resets the whole menu without losing catalogue filters", () => {
  const { emptyMenu, removeRecipe, menuItems } = context;
  const state = { ...emptyMenu(), query: "coco", compareIds: new Set([1, 3]), showSources: true };
  state.completedSteps.set(1, new Set([2]));
  state.checkedItems = new Set(menuItems(state, [recipes[0], recipes[2]]).map(row => row.key));
  removeRecipe(state, 1);
  const rows = menuItems(state, [recipes[2]]);
  assert.equal(state.completedSteps.size, 0);
  assert.ok(state.checkedItems.size > 0);
  assert.ok(state.checkedItems.size < rows.length);
  state.completedSteps.set(3, new Set([1]));
  const snapshot = removeRecipe(state, 3);
  assert.deepEqual([...snapshot.compareIds], [3]);
  assert.deepEqual([...snapshot.completedSteps.get(3)], [1]);
  assert.ok(snapshot.checkedItems.size > 0);
  assert.equal("query" in snapshot, false);
  assert.equal(state.completedSteps.size, 0);
  assert.equal(state.checkedItems.size, 0);
  assert.equal(state.showSources, false);
  assert.equal(state.query, "coco");
});

test("kitchen cues preserve ranges, minimums and temperatures without interpreting markup", () => {
  const step = runInContext("stepMarkup", context);
  assert.equal(step("Cuire 20 à 25 minutes à 180 °C."),
    'Cuire <strong class="step-cue">20 à 25 minutes</strong> à <strong class="step-cue">180 °C</strong>.');
  assert.match(step("Laisser au moins 2 heures."), />au moins 2 heures</);
  assert.match(step("Enfourner à environ 220 °C."), />environ 220 °C</);
  assert.equal(step("Ajouter 2 œufs & <b>mélanger"), "Ajouter 2 œufs &amp; &lt;b&gt;mélanger");
  const steps = runInContext("recipeSteps", context);
  const escape = runInContext("escapeHTML", context);
  for (const recipe of recipes) {
    for (const instruction of steps(recipe)) {
      assert.equal(step(instruction).replace(/<[^>]*>/g, ""), escape(instruction));
    }
  }
});

test("a step offers only stated durations, with both ends of a range", () => {
  const timers = runInContext("stepTimers", context);
  const minutes = text => timers(text).map(option => option.minutes);
  assert.deepEqual([...minutes("Cuire 20 à 25 minutes à 180 °C.")], [20, 25]);
  assert.deepEqual([...minutes("Au moins 2 heures. Encore 1 minute.")], [120, 1]);
  assert.deepEqual([...minutes("Environ 1 heure ou 60 minutes.")], [60]);
  assert.deepEqual([...minutes("Chauffer quelques minutes à 200 °C.")], []);
});

test("a second deadline belongs only to the lower end of the same range", () => {
  const timers = runInContext("stepTimers", context);
  const options = text => Array.from(timers(text), t => [t.minutes, t.maximum]);
  assert.deepEqual(options("Cuire 20 à 25 minutes à 180 °C."), [[20, 25], [25, null]]);
  assert.deepEqual(options("1 à 2 heures"), [[60, 120], [120, null]]);
  assert.deepEqual(options("Cuire 5 minutes puis attendre 10 minutes."), [[5, null], [10, null]]);
  assert.deepEqual(recipes.filter(r => timers(r.description).some(t => t.maximum)).map(r => r.id).join(), "8,36,45");
});

test("explicit preparation amounts scale without changing the instructions' timing or order", () => {
  const split = runInContext("recipeSteps", context);
  const timers = runInContext("stepTimers", context);
  const steps = (id, parts) => split(recipes.find(r => r.id === id), parts).join(" ");
  assert.match(steps(2, 1), /selon le goût, ajouter 1\/2 à 1 cuillère à soupe/);
  assert.match(steps(2, 6), /3 à 6 cuillères à soupe/);
  assert.match(steps(27, 8), /2 L d’eau/);
  assert.match(steps(27, 6), /150 cl d’eau/);
  assert.match(steps(31, 1), /1\/4 de grand verre/);
  assert.match(steps(31, 12), /3 grands verres/);
  assert.match(steps(46, 8), /1 1\/3 petit verre/);
  assert.match(steps(46, 12), /2 petits verres/);
  const changed = new Set();
  for (const recipe of recipes) {
    const original = split(recipe);
    assert.deepEqual(split(recipe, recipe.servings), original);
    for (let parts = 1; parts <= 12; parts++) {
      const adjusted = split(recipe, parts);
      assert.equal(adjusted.length, original.length);
      adjusted.forEach((step, index) => {
        if (step === original[index]) return;
        changed.add(recipe.id);
        assert.deepEqual(timers(step), timers(original[index]));
      });
    }
  }
  assert.deepEqual([...changed], [2, 27, 31, 46]);
});

test("replacing a full menu slot keeps order and transfers both dishes' separate progress", () => {
  const menu = runInContext("emptyMenu()", context);
  const add = runInContext("addToMenu", context);
  const solo = new Map([[4, new Set([0])]]);
  menu.portions = 6;
  for (const id of [1, 3, 2]) add(menu, solo, id);
  menu.completedSteps.set(3, new Set([1, 2]));
  for (const [incoming, outgoing] of [[4, undefined], [4, 99], [1, 3]]) {
    add(menu, solo, incoming, outgoing);
    assert.deepEqual([...menu.compareIds], [1, 3, 2]);
  }
  add(menu, solo, 4, 3);
  assert.deepEqual([...menu.compareIds], [1, 4, 2]);
  assert.equal(menu.portions, 6);
  assert.deepEqual([...menu.completedSteps.get(4)], [0]);
  assert.deepEqual([...solo.get(3)], [1, 2]);
  assert(!menu.completedSteps.has(3));
  assert(!solo.has(4));
  add(menu, solo, 3, 4);
  assert.deepEqual([...menu.completedSteps.get(3)], [1, 2]);
});

test("independent timers round up, expire and close their own extension windows", () => {
  const { timerReading } = context;
  const short = { deadline: 1200000, limit: 1500000 };
  const long = { deadline: 7200000, limit: 7200000 };
  assert.equal(timerReading(long, 0).time, "120:00");
  assert.equal(timerReading(short, 1199999).time, "0:01");
  assert.equal(timerReading(short, 1200000).finished, true);
  assert.equal(timerReading(short, 1200000).canExtend, true);
  assert.equal(timerReading(long, 1200000).time, "100:00");
  assert.equal(timerReading(short, 1500000).canExtend, false);
  assert.equal(timerReading(long, 7200000).canExtend, false);
});

test("all serving sizes keep exact pieces and small spoon fractions", () => {
  const { formatIngredientAmount: format } = context;
  for (const recipe of recipes) {
    for (const item of recipe.ingredients) {
      if (!Number(item.quantity) || item.unit || item.unite) continue;
      for (let portions = 1; portions <= 12; portions++) {
        const amount = format(item, recipe.servings, portions);
        const value = amount.split(" ").reduce((sum, part) => {
          const [n, d = 1] = part.split("/").map(Number);
          return sum + n / d;
        }, 0);
        assert(Math.abs(value - item.quantity * portions / recipe.servings) < 1e-9, recipe.name + " " + amount);
      }
    }
  }
  assert.equal(format({ quantity: 1, unit: "cuillères à soupe" }, 5, 1), "1/5 c. à s.");
  assert.equal(format({ quantity: 0.5 }, 6, 1), "1/12");
});

test("whole eggs to have on hand use the combined requirement, never per-dish rounding", () => {
  const { shoppingList, shoppingNote } = context;
  const menu = recipes.filter(recipe => [6, 8, 15].includes(recipe.id));
  const egg = portions => shoppingList(menu, portions).find(item => item.name === "Œuf");
  assert.deepEqual(Array.from(egg(3).sources, item => item.amount), ["1", "3/5", "9/10"]);
  assert.equal(egg(3).amount, "2 1/2");
  assert.equal(egg(3).whole, 3);
  assert.match(shoppingNote(menu, 3, new Set()), /Œuf — 2 1\/2 · prévoir 3/);
  assert.equal(egg(6).whole, null);
  assert.equal(egg(6).amount, "5");
  assert.doesNotMatch(shoppingNote(menu, 3, new Set([egg(3).key])), /Œuf/);
});
