function emptyMenu() {
  return {
    compareIds: new Set(),
    compareOpen: false,
    portions: 0,
    shoppingOpen: false,
    showSources: false,
    onlyMissing: false,
    checkedItems: new Set(),
    completedSteps: new Map(),
    clearedItems: null,
  };
}

// Only public catalogue IDs and panel visibility may enter browser history.
// The portion count already travels with the menu URL.
function menuVisit(state) {
  const ids = [...state.compareIds];
  return ids.length ? {
    ids: ids.join(","),
    open: state.compareOpen,
    shopping: state.shoppingOpen,
    expanded: ids.filter(id => state.expandedIds.has(id)),
  } : null;
}

function restoreMenu(state, shared, view) {
  Object.assign(state, emptyMenu(), { compareIds: shared.ids, portions: shared.portions });
  const returning = Boolean(view && view.ids === [...shared.ids].join(","));
  state.compareOpen = shared.ids.size > 0 && (!returning || view.open === true);
  if (returning) {
    state.shoppingOpen = view.shopping === true;
    for (const id of shared.ids) {
      if (Array.isArray(view.expanded) && view.expanded.includes(id)) state.expandedIds.add(id);
    }
  }
  return returning;
}

function removeRecipe(state, id) {
  state.compareIds.delete(id);
  state.completedSteps.delete(id);
  if (!state.compareIds.size) Object.assign(state, emptyMenu());
}

// A closed panel can still lose a recipe. Invalidate checked quantities
// even when the next render won't display the shopping list.
function menuItems(state, selection) {
  const items = shoppingList(selection, state.portions);
  const keys = new Set(items.map(item => item.key));
  for (const key of state.checkedItems) {
    if (!keys.has(key)) state.checkedItems.delete(key);
  }
  return items;
}

// ---- Formatting helpers ----
function humanizeUnit(unit) {
  if (!unit) return "";
  const u = normalize(unit);
  const map = {
    grammes: "g",
    gramme: "g",
    g: "g",
    kg: "kg",
    ml: "ml",
    cl: "cl",
    litres: "L",
    litre: "L",
    "cuilleres a soupe": "c. à s.",
    "cuillere a soupe": "c. à s.",
    "cuilleres a cafe": "c. à c.",
    "cuillere a cafe": "c. à c.",
    boites: "boîtes",
  };
  return Object.hasOwn(map, u) ? map[u] : unit;
}

function fmtQty(q) {
  return q === undefined || q === null ? "" : String(q);
}

const frenchQuantity = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

const metricLabels = new Set(["g", "kg", "ml", "cl", "L"]);
const countLabels = new Set(["citrons", "sachets", "tranches", "tiges", "verres", "boîtes", "tasses",
  "gousses", "pincées", "feuilles", "barquettes"]);

// A third of a spoon is easier to measure than 0.33. Only substitute an
// exact fraction, leaving approximate quantities and metric units decimal.
function countAmount(value) {
  const whole = Math.floor(value);
  for (const denominator of [2, 3, 4, 6, 8]) {
    const numerator = (value - whole) * denominator;
    const rounded = Math.round(numerator);
    if (rounded > 0 && rounded < denominator && Math.abs(rounded - numerator) < 1e-9) {
      return (whole ? whole + " " : "") + rounded + "/" + denominator;
    }
  }
  return frenchQuantity.format(value);
}

function formatIngredientAmount(item, servings = 0, portions = 0) {
  if (!item || typeof item === "string") return "";
  const original = fmtQty(item.quantity).trim();
  const unit = humanizeUnit(item.unit || item.unite);
  if (!original) return unit;
  const number = Number(original);
  if (!Number.isFinite(number)) return [original, unit].filter(Boolean).join(" ");
  const value = portions > 0 && servings > 0 ? number * portions / servings : number;
  if (metricLabels.has(unit)) {
    // Keep familiar recipe units unless rounding would lose precision
    // compared with the shopping list, which sums grams and millilitres.
    const smaller = metricUnits.get(unit);
    if (smaller && Math.abs(value * 100 - Math.round(value * 100)) > 1e-9) {
      const [base, multiplier] = smaller;
      return frenchQuantity.format(value * multiplier) + "\u00a0" + base;
    }
    return frenchQuantity.format(value) + "\u00a0" + unit;
  }
  const label = countLabels.has(unit) && value < 2 ? unit.slice(0, -1) : unit;
  return [countAmount(value), label].filter(Boolean).join(" ");
}

// A shared comparison includes only catalogue IDs and portion count.
// Shopping progress and free-text searches stay on the current page.
function readComparison(params, catalogue) {
  const valid = new Set(catalogue.map(recipe => recipe.id));
  const ids = new Set();
  const notices = [];
  const tokens = params.getAll("recettes").flatMap(value => value.split(","));
  for (const token of tokens) {
    if (/^[1-9]\d*$/.test(token) && valid.has(Number(token))) ids.add(Number(token));
    if (ids.size === 3) break;
  }
  if (tokens.length !== ids.size) {
    notices.push(ids.size
      ? `Menu partiel. ${ids.size} recette${ids.size > 1 ? "s" : ""} sur ${tokens.length} conservée${ids.size > 1 ? "s" : ""} (3 recettes distinctes maximum).`
      : "Aucune recette du lien n’est disponible. Choisissez un plat dans le catalogue.");
  } else if (!ids.size && params.has("parts")) {
    notices.push("Ce lien indique des portions sans préciser de recette.");
  }
  const parts = params.getAll("parts");
  const portions = ids.size && parts.length === 1 && /^(?:[1-9]|1[0-2])$/.test(parts[0]) ? Number(parts[0]) : 0;
  if (ids.size && parts.length && !portions) {
    notices.push("Nombre de parts invalide. Les quantités d’origine sont affichées.");
  }
  return { ids, portions, notice: notices.join(" ") };
}

// Sum in grams or millilitres before rounding. Keep volume, mass, counts
// and unknown amounts separate even if the ingredient names match.
const metricUnits = new Map([
  ["kg", ["g", 1000]], ["cl", ["ml", 10]], ["L", ["ml", 1000]],
]);
function shoppingList(selection, portions) {
  const groups = new Map();
  for (const recipe of selection) {
    const factor = portions && recipe.servings ? portions / recipe.servings : 1;
    for (const item of recipe.ingredients) {
      const name = typeof item === "string" ? item : item.ingredient;
      const unit = humanizeUnit(item.unit || item.unite);
      const raw = fmtQty(item.quantity).trim();
      const numeric = raw !== "" && Number.isFinite(Number(raw));
      const [base, multiplier] = numeric && metricUnits.has(unit) ? metricUnits.get(unit) : [unit, 1];
      const key = JSON.stringify([ingredientKey(name), base, numeric ? null : raw]);
      if (!groups.has(key)) groups.set(key, { name, unit: base, quantity: numeric ? 0 : raw, sources: [] });
      const group = groups.get(key);
      if (numeric) group.quantity += Number(raw) * multiplier * factor;
      group.sources.push({
        recipe: recipe.name,
        amount: formatIngredientAmount(item, recipe.servings, portions),
      });
    }
  }
  const totals = Array.from(groups.values(), ({ name, unit, quantity, sources }) => {
    const largeUnit = unit === "g" ? "kg" : unit === "ml" ? "L" : null;
    const display = largeUnit && quantity >= 1000 && Number.isInteger(quantity / 10)
      ? { quantity: quantity / 1000, unit: largeUnit }
      : { quantity, unit };
    const amount = formatIngredientAmount(display, 1, 1);
    return { name, amount, sources, key: JSON.stringify([ingredientKey(name), unit, amount]) };
  }).sort((a, b) => a.name.localeCompare(b.name, "fr"));

  // Steps sometimes mention items missing from the measured ingredients.
  // Keep each reminder separate so it can never inflate a computed total.
  for (const recipe of selection) {
    if (!recipe.pantry) continue;
    totals.push({
      key: JSON.stringify(["pantry", recipe.id, portions]),
      name: recipe.pantry,
      dish: recipe.name,
    });
  }
  return totals;
}

// The link and the printed sheets follow the order chosen by the cook.
function selectedRecipes(catalogue, ids) {
  return Array.from(ids, id => catalogue.find(recipe => recipe.id === id)).filter(Boolean);
}

// Plain text travels well between notes apps. Include only items still needed.
function shoppingNote(selection, portions, checked) {
  const remaining = shoppingList(selection, portions).filter(item => !checked.has(item.key));
  return [
    "Liste de courses · " + (portions ? portions + " pers." : "quantités d’origine"),
    selection.map(recipe => recipe.name).join(" · "),
    "",
    ...remaining.map(item => item.dish
      ? "☐ À vérifier pour " + item.dish + " · " + item.name
      : "☐ " + item.name + " — " + (item.amount || "à prévoir")),
  ].join("\n");
}

function recipeSteps(r) {
  return r.description.split(/(?<=[.!?])\s+(?=\p{Lu})/u);
}

// Keep each published duration or temperature intact, including ranges
// and qualifiers. Only the matching text receives emphasis.
const stepCue = /\b(?:(?:au moins|environ) )?(\d+)(?: à (\d+))? (minutes?|heures?|°C)\b/gi;

// Only an explicit range links two deadlines. Independent instructions
// such as "1 heure puis 5 minutes" remain separate timer choices.
function stepTimers(step) {
  const choices = new Map();
  for (const [, start, end, unit] of step.matchAll(stepCue)) {
    if (unit.startsWith("°")) continue;
    const factor = /^h/i.test(unit) ? 60 : 1;
    const first = Number(start) * factor;
    const last = Number(end) * factor;
    if (first > 0) choices.set(first, last > first ? last : null);
    if (last > 0) choices.set(last, null);
  }
  return Array.from(choices, ([minutes, maximum]) => ({ minutes, maximum }));
}
