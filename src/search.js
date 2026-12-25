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

// Fold only known catalogue terms. A substring search for "oeuf"
// would also return "boeuf", and "poire" would pick up "poireau".
const wordForms = new Map();
for (const singular of [
  "creme", "poulet", "pizza", "quiche", "salade", "puree", "smoothie", "galette",
  "crepe", "limonade", "lasagne", "mousse", "compote", "brownie", "tartelette",
  "gratin", "cookie", "fondant", "crumble", "sandwich", "shake", "charlotte",
  "sale", "casse", "rape", "tarte", "brisee", "feuilletee", "sablee",
  "vert", "noir", "blanc", "rouge", "fraiche", "dur", "liquide",
  "fromage", "chocolat", "glace", "saucisse", "saumon", "jambon", "pain",
  "oeuf", "poire", "poireau", "pruneau", "oignon", "carotte", "citron", "orange",
  "mangue", "fraise", "courgette", "tomate", "concombre", "poivron", "glacon",
  "eau", "ail", "lait", "coco", "ble", "vin", "jus", "mie", "parme", "pois", "vinaigre",
  "sel", "the", "four", "cuillere", "patate", "douce", "echalote", "champignon", "haricot", "amande", "olive",
]) {
  const forms = [singular];
  if (!singular.endsWith("s")) forms.push(singular + (singular.endsWith("eau") ? "x" : "s"));
  if (singular === "ail") forms.push("aulx");
  if (singular === "sandwich") forms.push("sandwiches");
  if (singular === "blanc") forms.push("blanche", "blanches");
  if (["sale", "casse", "rape", "vert", "noir", "dur"].includes(singular)) forms.push(singular + "e", singular + "es");
  const matches = singular === "tarte" ? [...forms, "tartelette", "tartelettes"] : forms;
  const pattern = new RegExp("\\b(?:" + matches.join("|") + ")\\b");
  for (const form of forms) wordForms.set(form, pattern);
}

// "Fourchette" is a fork, not an oven. Check the instructions as well
// as the named appliance so a recipe that finishes in the oven stays out.
const ovenUse = /\b(?:fours?|enfourn\w*)\b/;
const noOven = "sans four";

function matchesRecipeTerm(recipe, term, tokens) {
  return term === noOven
    ? getRecipeFacets(recipe).appliances.has(noOven)
    : matchesTerm(getBlob(recipe), term, tokens);
}

// Distinguish the dish or fruit from the same words in a utensil or
// compound ingredient. Keep word order independent for multi-term queries.
function matchesTerm(text, term, tokens) {
  // Bare pâtes means pasta. With a pastry type it is the plural of pâte.
  if (term === "pate" || term === "pates") {
    const dough = term === "pate" || tokens.some(word => /^(?:brisee|feuilletee|sablee|pizza)s?$/.test(word));
    return dough ? /\bpate\b/.test(text) : /\bpates\b/.test(text);
  }
  if (term === "pomme" || term === "pommes") {
    return tokens.includes("terre")
      ? /\bpommes? de terre\b/.test(text)
      : /\bpommes?\b(?! de terre\b)/.test(text);
  }
  if (term === "soupe" || term === "soupes") {
    return tokens.includes("cuillere") || tokens.includes("cuilleres")
      ? /\bcuilleres? a soupe\b/.test(text)
      : /\bsoupes?\b/.test(text.replace(/\bcuilleres? a soupe\b/g, ""));
  }
  if (/^crue?s?$/.test(term)) return /\bcrue?s?\b/.test(text);
  const pattern = wordForms.get(term);
  return pattern ? pattern.test(text) : text.includes(term);
}

// "Recettes avec du lait et du coco" asks for both terms, even when
// the instructions never say "avec". Keep bare queries and exact facets.
const queryFillers = new Set([
  "le", "la", "les", "du", "de", "des", "un", "une", "au", "aux", "d", "l",
  "a", "et", "avec", "recette", "recettes",
]);

function tokenize(str) {
  const n = normalize(str);
  if (!n) return [];
  // Matching uses AND, so repeats cannot change the result. Check each
  // distinct word once, even when a long pasted list repeats ingredients.
  // Keep the entire constraint intact through corrections and suggestions.
  const tokens = [...new Set(n.match(/sans four\b|\S+/g))];
  if (tokens.length === 1) return tokens;
  const terms = tokens.filter(word => !queryFillers.has(word));
  return terms.some(word => word.length >= 3) ? terms : tokens;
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
  if (recipe.appliance) {
    add(facets.appliances, recipe.appliance);
    const equipment = [recipe.appliance, recipe.description, ...(recipe.ustensils || [])];
    if (!ovenUse.test(normalize(equipment.join(" ")))) add(facets.appliances, "Sans four", noOven);
  }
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
  return arr.filter((r) => tokens.every((t) => matchesRecipeTerm(r, t, tokens)));
}

function searchLoops(arr, q) {
  const tokens = tokenize(q);
  if (tokens.length < 1) return arr;
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const r = arr[i];
    let ok = true;
    for (let j = 0; j < tokens.length; j++) {
      if (!matchesRecipeTerm(r, tokens[j], tokens)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(r);
  }
  return out;
}

let SEARCH_IMPL = searchFunctional;

// Rank the cards after filtering. Both engines and the benchmark keep the
// original order. Each group also keeps catalogue order for equal matches.
function titleMatchesFirst(list, terms) {
  const tokens = terms.filter(term => term !== noOven);
  if (!tokens.length || list.length < 2) return list;
  const exact = [];
  const titles = [];
  const ingredients = [];
  const other = [];
  const query = tokens.join(" ");
  for (const recipe of list) {
    const title = normalize(recipe.name);
    if (tokens.every(term => matchesTerm(title, term, tokens))) {
      if (tokenize(title).join(" ") === query) exact.push(recipe);
      else titles.push(recipe);
      continue;
    }
    // "Sucre glace" in one ingredient outranks sugar in the batter
    // and ice cream in a serving suggestion. Keep both dishes searchable.
    const together = tokens.length > 1 && Array.from(getRecipeFacets(recipe).ingredients.keys()).some(key => {
      const terms = ingredientText(key);
      return tokens.every(term => matchesTerm(terms, term, tokens));
    });
    (together ? ingredients : other).push(recipe);
  }
  return [...exact, ...titles, ...ingredients, ...other];
}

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

function matchesTime(recipe, maxMinutes) {
  return !maxMinutes || (recipe.time > 0 && recipe.time <= maxMinutes &&
    (!recipe.wait || recipe.wait.minutes < maxMinutes));
}

function runFilterPipeline(recipesArr, query, selectedObj, maxMinutes = 0, engine = SEARCH_IMPL) {
  const trimmed = (query || "").trim();
  const base = trimmed.length >= 3 ? engine(recipesArr, trimmed) : recipesArr;
  return base.filter(r => matchesTime(r, maxMinutes) && matchesTagSelection(r, selectedObj));
}

// Each eligible dish tells us exactly which filters would need to go.
// Group the smallest such sets instead of enumerating all subsets. A dish
// matching the retained filters cannot miss fewer than this minimum, so
// the size of each group is exactly the resulting number of matches.
function closestFacetChanges(catalogue, query, selected, maxMinutes) {
  const criteria = facetTypes.flatMap(type => [...selected[type]].map(key => [type, key]));
  if (!criteria.length) return [];
  const base = query.trim().length >= 3 ? SEARCH_IMPL(catalogue, query) : catalogue;
  const groups = new Map();
  let minimum = Infinity;
  for (const recipe of base) {
    if (!matchesTime(recipe, maxMinutes)) continue;
    const facets = getRecipeFacets(recipe);
    const missing = criteria.filter(([type, key]) => !facets[type].has(key));
    if (!missing.length) return [];
    if (missing.length > minimum) continue;
    if (missing.length < minimum) {
      groups.clear();
      minimum = missing.length;
    }
    const key = JSON.stringify(missing);
    if (!groups.has(key)) groups.set(key, { missing, count: 0 });
    groups.get(key).count++;
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

// Reuse the matches without a time cap. Only suggest limits the visitor
// can actually select, and leave the other criteria intact.
function suggestDuration(matches, current, limits) {
  if (!matches.length || !current) return null;
  for (const minutes of limits) {
    if (minutes <= current) continue;
    const count = matches.filter(recipe => matchesTime(recipe, minutes)).length;
    if (count) return { minutes, count };
  }
  return { minutes: 0, count: matches.length };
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

// Offer a correction only after an empty search. Keep both search engines
// exact, and never silently rewrite what the visitor typed.
function oneEditApart(left, right) {
  if (left.length > right.length) return oneEditApart(right, left);
  if (right.length - left.length > 1 || left === right) return false;
  let i = 0;
  while (left[i] === right[i]) i++;
  if (left.length < right.length) return left.slice(i) === right.slice(i + 1);
  if (left.slice(i + 1) === right.slice(i + 1)) return true;
  return left[i] === right[i + 1] && left[i + 1] === right[i] &&
    left.slice(i + 2) === right.slice(i + 2);
}

function suggestCorrection(catalogue, tokens, selected, maxMinutes) {
  if (!tokens.length || tokens.length > 12 || tokens.some(word => word.length > 32)) return null;
  const unknown = tokens.filter(word => !catalogue.some(recipe => matchesRecipeTerm(recipe, word, tokens)));
  if (unknown.length !== 1 || unknown[0].length < 4) return null;
  const typo = unknown[0];
  const rest = tokens.filter(word => word !== typo);
  const candidates = new Set();
  for (const recipe of runFilterPipeline(catalogue, "", selected, maxMinutes)) {
    if (!rest.every(word => matchesRecipeTerm(recipe, word, tokens))) continue;
    const ingredients = [...getRecipeFacets(recipe).ingredients.keys()];
    for (const label of [recipe.name, ...ingredients]) {
      for (const word of tokenize(label)) {
        if (word.length >= 4 && oneEditApart(typo, word)) candidates.add(word);
      }
    }
  }
  // An ambiguous spelling should not steer the cook to an arbitrary dish.
  if (candidates.size !== 1) return null;
  const [replacement] = candidates;
  const query = tokens.map(word => word === typo ? replacement : word).join(" ");
  const count = runFilterPipeline(catalogue, query, selected, maxMinutes).length;
  return count ? { query, count } : null;
}

// Prefer an exact fit for the current time budget. A correction that
// needs longer must be unambiguous across the entire filtered catalogue.
function suggestQueries(catalogue, tokens, selected, minutes, limits) {
  if (!tokens.length || tokens.length > 12) return [];
  const options = [];
  const correction = suggestCorrection(catalogue, tokens, selected, minutes);
  if (correction) {
    options.push({ ...correction, minutes });
  } else if (minutes) {
    const longer = suggestCorrection(catalogue, tokens, selected, 0);
    if (longer) {
      const matches = runFilterPipeline(catalogue, longer.query, selected);
      const duration = suggestDuration(matches, minutes, limits);
      if (duration) options.push({ query: longer.query, ...duration });
    }
  }

  // Removing a word never changes the time budget.
  for (let i = tokens.length - 1; i >= 0 && options.length < 3; i--) {
    if (tokens[i] === noOven) continue;
    const query = tokens.filter((_, j) => i !== j).join(" ");
    if (query.length < 3) continue;
    const count = runFilterPipeline(catalogue, query, selected, minutes).length;
    if (count) options.push({ query, count, minutes });
  }
  return options;
}
