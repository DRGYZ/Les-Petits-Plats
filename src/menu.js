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
    sachets: "sachet(s)",
    tranches: "tranche(s)",
    tiges: "tige(s)",
    verres: "verre(s)",
    boites: "boîte(s)",
  };
  return map[u] || unit;
}

function fmtQty(q) {
  return q === undefined || q === null ? "" : String(q);
}

const frenchQuantity = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

function formatIngredientAmount(item, servings = 0, portions = 0) {
  if (!item || typeof item === "string") return "";

  const original = fmtQty(item.quantity);
  const number = Number(original);
  const qty = portions > 0 && servings > 0 && original && Number.isFinite(number)
    ? frenchQuantity.format(number * portions / servings)
    : original;
  const unit = humanizeUnit(item.unit || item.unite);
  if (!qty && !unit) return "";
  if (!qty) return unit;
  if (!unit) return qty;

  return ["g", "kg", "ml", "cl", "L"].includes(unit)
    ? `${qty}${unit}`
    : `${qty} ${unit}`;
}

// A shared comparison includes only catalogue IDs and portion count.
// Shopping progress and free-text searches stay on the current page.
function readComparison(params, catalogue) {
  const valid = new Set(catalogue.map(recipe => recipe.id));
  const ids = new Set();
  for (const token of (params.get("recettes") || "").split(",")) {
    if (/^[1-9]\d*$/.test(token) && valid.has(Number(token))) ids.add(Number(token));
    if (ids.size === 3) break;
  }
  const parts = params.get("parts");
  return { ids, portions: ids.size && /^(?:[1-9]|1[0-2])$/.test(parts) ? Number(parts) : 0 };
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
      if (!groups.has(key)) groups.set(key, { name, unit: base, quantity: numeric ? 0 : raw });
      if (numeric) groups.get(key).quantity += Number(raw) * multiplier * factor;
    }
  }
  return Array.from(groups.values(), ({ name, unit, quantity }) => {
    const largeUnit = unit === "g" ? "kg" : unit === "ml" ? "L" : null;
    const display = largeUnit && quantity >= 1000 && Number.isInteger(quantity / 10)
      ? { quantity: quantity / 1000, unit: largeUnit }
      : { quantity, unit };
    const amount = formatIngredientAmount(display, 1, 1);
    return { name, amount, key: JSON.stringify([ingredientKey(name), unit, amount]) };
  }).sort((a, b) => a.name.localeCompare(b.name, "fr"));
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
    ...remaining.map(item => "☐ " + item.name + " — " + (item.amount || "à prévoir")),
  ].join("\n");
}
