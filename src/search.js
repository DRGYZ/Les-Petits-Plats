function normalize(str = "") {
  return str
    .toLowerCase()
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Exact catalogue aliases only. "Pommes de terre" must stay distinct from "Pomme".
const ingredientAliases = new Map([
  ["bananes", "banane"], ["kiwis", "kiwi"], ["pommes", "pomme"],
  ["coulis de tomates", "coulis de tomate"], ["huile d olives", "huile d olive"],
]);

function ingredientKey(label) {
  const key = normalize(label);
  return ingredientAliases.get(key) ?? key;
}

// Expand only known ingredient labels. Never stem the full recipe text.
const ingredientTerms = new Map();
for (const [alias, key] of ingredientAliases) {
  ingredientTerms.set(key, (ingredientTerms.get(key) || key) + " " + alias);
}
function ingredientText(key) {
  return ingredientTerms.get(key) || key;
}

function tokenize(str) {
  const n = normalize(str);
  return n ? n.split(" ") : [];
}

// Recipes are immutable. Replacing a recipe with the same id must rebuild its index.
const blobs = new WeakMap();
const recipeFacets = new WeakMap();
const facetTypes = ["ingredients", "appliances", "ustensils"];

function getBlob(recipe) {
  if (!blobs.has(recipe)) blobs.set(recipe, buildBlob(recipe));
  return blobs.get(recipe);
}

// One label per normalized key makes each recipe count once, even with aliases.
function getRecipeFacets(recipe) {
  if (recipeFacets.has(recipe)) return recipeFacets.get(recipe);
  const facets = { ingredients: new Map(), appliances: new Map(), ustensils: new Map() };
  function add(map, label, key = normalize(label)) {
    if (key && !map.has(key)) map.set(key, label);
  }
  for (const item of recipe.ingredients || []) {
    const label = typeof item === "string" ? item : item.ingredient;
    add(facets.ingredients, label, ingredientKey(label));
  }
  if (recipe.appliance) add(facets.appliances, recipe.appliance);
  for (const label of recipe.ustensils || []) add(facets.ustensils, label);
  recipeFacets.set(recipe, facets);
  return facets;
}

// ---- Search implementations ----
function buildBlob(r) {
  const name = r.name || r.title || "";
  const desc = r.description || "";
  const ingreds = Array.from(getRecipeFacets(r).ingredients.keys(), ingredientText).join(" ");
  const appliance = r.appliance || "";
  const ustensils = Array.isArray(r.ustensils) ? r.ustensils.join(" ") : "";
  return normalize(`${name} ${desc} ${ingreds} ${appliance} ${ustensils}`);
}

function searchFunctional(arr, q) {
  const tokens = tokenize(q);
  if (tokens.length < 1) return arr;
  return arr.filter((r) => tokens.every((t) => getBlob(r).includes(t)));
}

function searchLoops(arr, q) {
  const tokens = tokenize(q);
  if (tokens.length < 1) return arr;
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const r = arr[i];
    const blob = getBlob(r);
    let ok = true;
    for (let j = 0; j < tokens.length; j++) {
      if (!blob.includes(tokens[j])) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(r);
  }
  return out;
}

let SEARCH_IMPL = searchFunctional;

// ---- Tag Filtering (shared by applyAll + empty-state recovery) ----
function matchesTagSelection(r, selectedObj) {
  const facets = getRecipeFacets(r);
  for (const type of facetTypes) {
    const wanted = selectedObj[type];
    if (wanted.size === 0) continue;
    for (const token of wanted) {
      if (!facets[type].has(token)) return false;
    }
  }
  return true;
}

function runFilterPipeline(recipesArr, query, selectedObj, maxMinutes = 0, engine = SEARCH_IMPL) {
  const trimmed = (query || "").trim();
  const base = trimmed.length >= 3 ? engine(recipesArr, trimmed) : recipesArr;
  return base.filter((r) =>
    (!maxMinutes || (r.time > 0 && r.time <= maxMinutes)) && matchesTagSelection(r, selectedObj)
  );
}

function collectFacets(list) {
  const groups = { ingredients: new Map(), appliances: new Map(), ustensils: new Map() };
  for (const recipe of list) {
    const facets = getRecipeFacets(recipe);
    for (const type of facetTypes) {
      for (const [key, label] of facets[type]) {
        const entry = groups[type].get(key);
        if (entry) entry.count++;
        else groups[type].set(key, { label, count: 1 });
      }
    }
  }

  const result = {};
  for (const type of facetTypes) {
    result[type] = [...groups[type]]
      .map(([key, { label, count }]) => [key, label, count])
      .sort((a, b) => a[1].localeCompare(b[1], "fr"));
  }
  return result;
}
