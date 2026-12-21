// ---- Utilities ----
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

function tokenize(str) {
  const n = normalize(str);
  return n ? n.split(" ") : [];
}

function debounce(fn, ms = 200) {
  let id;
  return (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), ms);
  };
}

function escapeHTML(str = "") {
  return String(str).replace(
    /[&<>"'\/]/g,
    (s) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
        "/": "&#47;",
      }[s])
  );
}

const pad2 = (n) => String(n).padStart(2, "0");

// ---- DOM ----
const durationEl = document.getElementById("duration");
const cardsEl = document.getElementById("cards");
const emptyEl = document.getElementById("empty");
const countEl = document.getElementById("results-count");
const inputEl = document.getElementById("main-search");
const implEl = document.getElementById("impl");
const perfEl = document.getElementById("search-perf");
const statusEl = document.getElementById("search-status");
const quickPantryEl = document.getElementById("quick-pantry");
const activeTagsRowEl = document.getElementById("active-tags-row");
const resetAllBtn = document.getElementById("reset-all-btn");
const compareToggleBtn = document.getElementById("compare-toggle-btn");
const comparePanelEl = document.getElementById("compare-panel");
const compareDockEl = document.getElementById("compare-dock");
const compareDockLabelEl = document.getElementById("compare-dock-label");
const compareDockOpenBtn = document.getElementById("compare-dock-open");
const compareDockClearBtn = document.getElementById("compare-dock-clear");
const logoEl = document.querySelector(".logo");
const heroBtn = document.querySelector(".hero-btn");
const heroClear = document.querySelector(".hero-clear");

const QUICK_INGREDIENTS = [
  "Poulet",
  "Lait de coco",
  "Tomate",
  "Oeuf",
  "Crème fraîche",
  "Jus de citron",
  "Oignon",
  "Chocolat",
];

// ---- State ----
const state = {
  selected: {
    ingredients: new Set(),
    appliances: new Set(),
    ustensils: new Set(),
  },
  query: "",
  maxMinutes: 0,
  compareIds: new Set(),
  compareOpen: false,
  portions: 0,
  shoppingOpen: false,
  checkedItems: new Set(),
  expandedIds: new Set(),
};

// Cache normalized blobs and normalized facet sets once per recipe id
const BLOBS = new Map();
const FACET_SETS = new Map();
const FACET_LABELS = {
  ingredients: new Map(),
  appliances: new Map(),
  ustensils: new Map(),
};

function getBlob(r) {
  if (BLOBS.has(r.id)) return BLOBS.get(r.id);
  const blob = buildBlob(r);
  BLOBS.set(r.id, blob);
  return blob;
}

function getRecipeFacetSets(r) {
  if (FACET_SETS.has(r.id)) return FACET_SETS.get(r.id);
  const sets = {
    ingredients: new Set(
      (r.ingredients || []).map((x) =>
        ingredientKey(typeof x === "string" ? x : x.ingredient || "")
      )
    ),
    appliances: r.appliance ? new Set([normalize(r.appliance)]) : new Set(),
    ustensils: new Set((r.ustensils || []).map((u) => normalize(u))),
  };
  FACET_SETS.set(r.id, sets);
  return sets;
}

function getFacetLabel(type, norm) {
  return FACET_LABELS[type].get(norm) || norm;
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

function isIngredientMatched(ingredientName) {
  const normIng = ingredientKey(ingredientName);
  if (!normIng) return false;
  if (state.selected.ingredients.has(normIng)) return true;

  const trimmed = state.query.trim();
  if (trimmed.length < 3) return false;
  const tokens = tokenize(trimmed);
  return tokens.some((t) => normIng.includes(t));
}

// ---- Rendering: Cards ----
function createCard(r, index) {
  const title = escapeHTML(r.name || r.title || "Recette");
  const desc = escapeHTML(r.description || "");
  const imgPath = r.image ? `public/assets/images/${escapeHTML(r.image)}` : "";
  const rawIngredients = r.ingredients || [];

  const matched = [];
  const unmatched = [];
  for (const item of rawIngredients) {
    const name = typeof item === "string" ? item : (item && item.ingredient) || "";
    if (isIngredientMatched(name)) matched.push(item);
    else unmatched.push(item);
  }
  const orderedIngredients = [...matched, ...unmatched];

  const ingredientsHTML = orderedIngredients
    .map((item) => {
      const name = typeof item === "string" ? item : (item && item.ingredient) || "";
      const amount = formatIngredientAmount(item);
      const hit = isIngredientMatched(name);
      return `
        <div class="ingredient-item${hit ? " is-hit" : ""}">
          <div class="ingredient-name">${hit ? "✓ " : ""}${escapeHTML(name)}</div>
          <div class="ingredient-qty">${amount ? escapeHTML(amount) : "—"}</div>
        </div>`;
    })
    .join("");

  const isCompared = state.compareIds.has(r.id);
  const limitReached = !isCompared && state.compareIds.size >= 3;
  const isExpanded = state.expandedIds.has(r.id);
  const loadingAttr = index < 3 ? "eager" : "lazy";
  const timeText = r.time ? `${r.time} min` : "Durée inconnue";
  const servingsText = `${r.servings || 1} pers.`;
  const ustensilsText = Array.isArray(r.ustensils) && r.ustensils.length
    ? r.ustensils.join(", ")
    : "—";

  const el = document.createElement("article");
  el.className = `card${isCompared ? " is-compared" : ""}`;
  el.innerHTML = `
    <div class="card-media">
      <img
        src="${imgPath}"
        alt="${title}"
        width="800"
        height="533"
        loading="${loadingAttr}"
        decoding="async"
        onerror="this.style.display='none'"
      />
      <div class="card-media-badges">
        ${timeText ? `<span class="time-badge">${escapeHTML(timeText)}</span>` : ""}
        ${
          r.appliance
            ? `<span class="appliance-badge">${escapeHTML(r.appliance)}</span>`
            : ""
        }
      </div>
      <button
        type="button"
        class="card-compare-btn${isCompared ? " is-active" : ""}"
        data-compare-id="${r.id}"
        ${limitReached ? "disabled" : ""}
        aria-label="Comparer · ${title}"
        aria-pressed="${isCompared ? "true" : "false"}"
      >
        ${isCompared ? "✓ Comparé" : "+ Comparer"}
      </button>
    </div>

    <div class="card-body">
      <div class="card-head">
        <h2 class="card-title">${title}</h2>
        <span class="card-servings">${escapeHTML(servingsText)}</span>
      </div>

      ${
        matched.length > 0
          ? `<div class="match-badge">✓ ${matched.length} ingrédient${
              matched.length > 1 ? "s" : ""
            } repéré${matched.length > 1 ? "s" : ""}</div>`
          : ""
      }

      <p class="card-description${isExpanded ? " is-expanded" : ""}">${desc}</p>

      <div class="card-section">
        <div class="card-meta-row">
          <p class="card-label">Ingrédients (${rawIngredients.length})</p>
          <span class="card-ustensils">Ustensiles : ${escapeHTML(ustensilsText)}</span>
        </div>
        <div class="ingredients-grid">${ingredientsHTML}</div>
      </div>

      <div class="card-footer">
        <button
          type="button"
          class="card-expand-btn"
          data-expand-id="${r.id}"
          aria-label="${isExpanded ? "Réduire" : "Lire toute la recette"} · ${title}"
          aria-expanded="${isExpanded ? "true" : "false"}"
        >
          ${isExpanded ? "Réduire" : "Lire toute la recette"}
        </button>
        <span class="card-id">#${pad2(r.id)}</span>
      </div>
    </div>`;
  return el;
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

function syncComparisonLink() {
  const url = new URL(location.href);
  if (state.compareIds.size) url.searchParams.set("recettes", [...state.compareIds].join(","));
  else url.searchParams.delete("recettes");
  if (state.compareIds.size && state.portions) url.searchParams.set("parts", state.portions);
  else url.searchParams.delete("parts");
  if (url.href !== location.href) history.replaceState(history.state, "", url);
}

// These interactions do not change search results. Keep image elements and focus intact.
function refreshComparison() {
  if (!state.compareIds.size) {
    state.portions = 0;
    state.shoppingOpen = false;
  }
  syncComparisonLink();
  for (const button of cardsEl.querySelectorAll("[data-compare-id]")) {
    const selected = state.compareIds.has(Number(button.dataset.compareId));
    button.disabled = !selected && state.compareIds.size >= 3;
    button.classList.toggle("is-active", selected);
    button.closest(".card").classList.toggle("is-compared", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = selected ? "✓ Comparé" : "+ Comparer";
  }
  renderComparison();
}

function toggleSteps(id) {
  const expanded = !state.expandedIds.has(id);
  if (expanded) state.expandedIds.add(id);
  else state.expandedIds.delete(id);
  const button = cardsEl.querySelector(`[data-expand-id="${id}"]`);
  if (button) {
    const card = button.closest(".card");
    card.querySelector(".card-description").classList.toggle("is-expanded", expanded);
    button.textContent = expanded ? "Réduire" : "Lire toute la recette";
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-label", button.textContent + " · " + card.querySelector(".card-title").textContent);
  }
  if (state.compareIds.has(id) && state.compareOpen) renderComparison();
}

function render(list) {
  cardsEl.innerHTML = "";
  const frag = document.createDocumentFragment();
  list.forEach((r, idx) => frag.appendChild(createCard(r, idx)));
  cardsEl.appendChild(frag);
  if (countEl) {
    countEl.textContent = `${pad2(list.length)} recette${
      list.length > 1 ? "s" : ""
    }`;
  }
}

// ---- Search implementations ----
function buildBlob(r) {
  const name = r.name || r.title || "";
  const desc = r.description || "";
  const ingreds = (r.ingredients || [])
    .map((x) => (typeof x === "string" ? x : x.ingredient || ""))
    .join(" ");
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
  const sets = getRecipeFacetSets(r);
  for (const type of ["ingredients", "appliances", "ustensils"]) {
    const wanted = selectedObj[type];
    if (wanted.size === 0) continue;
    for (const token of wanted) {
      if (!sets[type].has(token)) return false;
    }
  }
  return true;
}

function runFilterPipeline(recipesArr, query, selectedObj, maxMinutes = 0) {
  const trimmed = (query || "").trim();
  const base = trimmed.length >= 3 ? SEARCH_IMPL(recipesArr, trimmed) : recipesArr;
  return base.filter((r) =>
    (!maxMinutes || (r.time > 0 && r.time <= maxMinutes)) && matchesTagSelection(r, selectedObj)
  );
}

// ---- Facets + tags ----
function collectFacets(list) {
  const ing = new Map();
  const app = new Map();
  const ust = new Map();
  const counts = {
    ingredients: new Map(),
    appliances: new Map(),
    ustensils: new Map(),
  };

  for (const r of list) {
    const seenIng = new Set();
    (r.ingredients || []).forEach((x) => {
      const label = typeof x === "string" ? x : x.ingredient || "";
      const norm = ingredientKey(label);
      if (norm) {
        if (!ing.has(norm)) ing.set(norm, label);
        if (!seenIng.has(norm)) {
          seenIng.add(norm);
          counts.ingredients.set(norm, (counts.ingredients.get(norm) || 0) + 1);
        }
      }
    });

    if (r.appliance) {
      const norm = normalize(r.appliance);
      if (norm) {
        if (!app.has(norm)) app.set(norm, r.appliance);
        counts.appliances.set(norm, (counts.appliances.get(norm) || 0) + 1);
      }
    }

    const seenUst = new Set();
    (r.ustensils || []).forEach((u) => {
      const norm = normalize(u);
      if (norm) {
        if (!ust.has(norm)) ust.set(norm, u);
        if (!seenUst.has(norm)) {
          seenUst.add(norm);
          counts.ustensils.set(norm, (counts.ustensils.get(norm) || 0) + 1);
        }
      }
    });
  }

  const sortMap = (m, countMap) =>
    [...m.entries()]
      .sort((a, b) => a[1].localeCompare(b[1], "fr"))
      .map(([norm, label]) => [norm, label, countMap.get(norm) || 0]);

  return {
    ingredients: sortMap(ing, counts.ingredients),
    appliances: sortMap(app, counts.appliances),
    ustensils: sortMap(ust, counts.ustensils),
  };
}

function renderQuickPantry() {
  if (!quickPantryEl) return;
  QUICK_INGREDIENTS.forEach((label, index) => {
    const norm = ingredientKey(label);
    const active = state.selected.ingredients.has(norm);
    let button = quickPantryEl.children[index];
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "pantry-pill";
      button.dataset.pantryNorm = norm;
      quickPantryEl.append(button);
    }
    if (button.getAttribute("aria-pressed") === String(active)) return;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    button.textContent = (active ? "✓ " : "+ ") + label;
  });
}

// Keep the full input for matching, but don't repeat a long paste across the UI.
function queryLabel(query) {
  const characters = Array.from(query);
  return characters.length <= 48 ? query : characters.slice(0, 47).join("") + "…";
}

function renderActiveTags() {
  const host = document.getElementById("active-tags");
  if (!host) return;
  host.innerHTML = "";

  const trimmed = state.query.trim();
  let totalChips = 0;

  if (trimmed.length >= 3) {
    const qChip = document.createElement("span");
    qChip.className = "tag-chip tag-chip--query";
    qChip.innerHTML = `<span class="tag-kind">Recherche</span> « ${escapeHTML(
      queryLabel(trimmed)
    )} » <button type="button" aria-label="Effacer la recherche">×</button>`;
    qChip.querySelector("button").addEventListener("click", () => {
      setSearchQuery("");
      inputEl.focus();
    });
    host.appendChild(qChip);
    totalChips++;
  }

  const kindNames = {
    ingredients: "Ingrédient",
    appliances: "Appareil",
    ustensils: "Ustensile",
  };

  for (const type of ["ingredients", "appliances", "ustensils"]) {
    for (const norm of state.selected[type]) {
      const label = getFacetLabel(type, norm);
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.innerHTML = `<span class="tag-kind">${kindNames[type]}</span> ${escapeHTML(
        label
      )} <button type="button" aria-label="Retirer ${escapeHTML(label)}">×</button>`;
      chip.querySelector("button").addEventListener("click", () => {
        state.selected[type].delete(norm);
        applyAll(recipes);
        (host.querySelector("button") || inputEl).focus();
      });
      host.appendChild(chip);
      totalChips++;
    }
  }

  if (activeTagsRowEl) {
    activeTagsRowEl.hidden = totalChips === 0 && !state.maxMinutes;
  }
}

function renderFacetList(type, entries) {
  const rootId =
    type === "ingredients"
      ? "dd-ingredients"
      : type === "appliances"
      ? "dd-appliances"
      : "dd-ustensils";
  const countBadgeId =
    type === "ingredients"
      ? "count-ingredients"
      : type === "appliances"
      ? "count-appliances"
      : "count-ustensils";

  const root = document.getElementById(rootId);
  if (!root) return;

  const input = root.querySelector(".dd-search");
  const list = root.querySelector(".dd-list");
  const badgeEl = document.getElementById(countBadgeId);
  const sel = state.selected[type];
  const q = type === "ingredients" ? ingredientKey(input?.value) : normalize(input?.value);

  const available = entries.filter(([norm]) => !sel.has(norm));
  if (badgeEl) badgeEl.textContent = String(available.length);

  const shown = available.filter(([norm]) => !q || norm.includes(q));

  list.innerHTML = shown.length
    ? shown
        .map(
          ([norm, label, count], index) =>
            `<li><button type="button" data-v="${escapeHTML(norm)}" tabindex="${index ? -1 : 0}" title="${escapeHTML(
              label
            )}"><span>${escapeHTML(label)}</span><span class="dd-item-count">${count}</span></button></li>`
        )
        .join("")
    : `<li class="dd-empty">Aucune option restante</li>`;

  list.onclick = (event) => {
    const option = event.target.closest("button[data-v]");
    if (!option) return;
    sel.add(option.dataset.v);
    input.value = "";
    root.open = false;
    applyAll(recipes);
    root.querySelector("summary").focus();
  };
  input.oninput = () => renderFacetList(type, entries);
}

// ---- Search status + Empty recovery + Compare ----
function updateSearchStatus() {
  if (!statusEl) return;
  const trimmed = state.query.trim();

  if (trimmed.length > 0 && trimmed.length < 3) {
    const missing = 3 - trimmed.length;
    statusEl.className = "search-status search-status--warn";
    statusEl.innerHTML = `<span>Tapez encore ${missing} caractère${
      missing > 1 ? "s" : ""
    } (seuil 3 car.).</span>`;
    return;
  }

  statusEl.className = "search-status";
  const tokens = tokenize(trimmed);
  const last = tokens.at(-1);
  const count = tokens.length > 1 && last.length >= 3
    ? runFilterPipeline(recipes, last, state.selected, state.maxMinutes).length
    : 0;
  if (count > 0) {
    statusEl.innerHTML = `<span>Recherche active dès 3 caractères, sans accents.</span><button type="button" class="broaden-btn" id="broaden-btn">Voir aussi « ${escapeHTML(last)} » (${count} recette${count > 1 ? "s" : ""})</button>`;
    document.getElementById("broaden-btn")?.addEventListener("click", () => {
      setSearchQuery(last);
      inputEl.focus();
    });
    return;
  }

  statusEl.textContent = "Recherche active dès 3 caractères, sans accents.";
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

function shoppingMarkup(selection) {
  const items = shoppingList(selection, state.portions);
  const keys = new Set(items.map(item => item.key));
  for (const key of state.checkedItems) {
    if (!keys.has(key)) state.checkedItems.delete(key);
  }
  const remaining = items.length - state.checkedItems.size;
  return `<details class="shopping" ${state.shoppingOpen ? "open" : ""}>
    <summary>Liste de courses <span role="status">${remaining} / ${items.length} à prendre</span></summary>
    <p class="shopping-menu">${selection.map(recipe => escapeHTML(recipe.name)).join(" · ")}
      — ${state.portions ? state.portions + " pers." : "quantités d’origine"}</p>
    <div class="shopping-items">
      ${items.map(({ name, key, amount }) => `
        <label>
          <input type="checkbox" data-shop="${escapeHTML(key)}" ${state.checkedItems.has(key) ? "checked" : ""}>
          <span>${escapeHTML(name)}</span>
          <b>${escapeHTML(amount || "à prévoir")}</b>
        </label>`).join("")}
    </div>
    <button type="button" class="card-expand-btn" data-shop-print>Imprimer la liste</button>
    <button type="button" class="card-expand-btn" data-shop-reset>Tout décocher</button>
  </details>`;
}

function renderComparison() {
  const compareRecipes = recipes.filter((r) => state.compareIds.has(r.id));
  const count = compareRecipes.length;

  if (compareToggleBtn) {
    compareToggleBtn.hidden = count === 0;
    compareToggleBtn.textContent = state.compareOpen
      ? `Masquer comparatif (${count}/3)`
      : `Comparer (${count}/3)`;
  }

  if (compareDockEl && compareDockLabelEl) {
    compareDockEl.hidden = count === 0 || state.compareOpen;
    compareDockLabelEl.textContent = `${count} recette${
      count > 1 ? "s" : ""
    } prête${count > 1 ? "s" : ""} à comparer`;
    if (count === 3) compareDockLabelEl.textContent = "3/3 · Retirez une recette pour en ajouter une autre";
  }

  if (!comparePanelEl) return;
  if (count === 0) state.checkedItems.clear();
  if (!state.compareOpen || count === 0) {
    comparePanelEl.hidden = true;
    comparePanelEl.innerHTML = "";
    return;
  }

  comparePanelEl.hidden = false;
  comparePanelEl.innerHTML = `
    <div class="compare-panel-header">
      <div>
        <span class="compare-pill">Comparatif (${count}/3)</span>
        <h2 class="compare-heading">Temps, matériel et ingrédients côte à côte</h2>
      </div>
      <button type="button" class="compare-close-btn" data-compare-action="close">
        Fermer ×
      </button>
    </div>
    <div class="portion-bar">
      <label>Quantités pour
        <select id="portions">
          <option value="0">Chaque recette originale</option>
          ${Array.from({ length: 12 }, (_, i) =>
            `<option value="${i + 1}" ${state.portions === i + 1 ? "selected" : ""}>${i + 1} pers.</option>`
          ).join("")}
        </select>
      </label>
      <span>Partagez le menu et les portions en copiant l’adresse.</span>
      <span role="status">${state.portions
        ? `Ingrédients ajustés pour ${state.portions} pers. (arrondis). Étapes et temps d’origine.`
        : "Choisissez le même nombre de parts pour toutes les recettes."}</span>
    </div>
    ${shoppingMarkup(compareRecipes)}
    <div class="compare-grid">
      ${compareRecipes
        .map((r) => {
          const ings = r.ingredients || [];
          const isExp = state.expandedIds.has(r.id);
          return `
            <div class="compare-col">
              <div>
                <div class="compare-col-head">
                  <img
                    class="compare-thumb"
                    src="public/assets/images/${escapeHTML(r.image)}"
                    alt="${escapeHTML(r.name)}"
                    width="128"
                    height="112"
                  />
                  <div>
                    <h3 class="compare-col-title">${escapeHTML(r.name)}</h3>
                    <div class="compare-specs">
                      <span class="compare-time">${r.time ? `${r.time} min` : "Durée inconnue"}</span>
                      <span class="compare-servings">Base : ${r.servings || 1} pers.</span>
                    </div>
                  </div>
                </div>
                <div class="compare-equip">
                  <div>
                    <span class="compare-equip-label">Appareil</span>
                    <span class="compare-equip-val">${escapeHTML(
                      r.appliance || "—"
                    )}</span>
                  </div>
                  <div>
                    <span class="compare-equip-label">Ustensiles</span>
                    <span class="compare-equip-val">${escapeHTML(
                      (r.ustensils || []).join(", ") || "—"
                    )}</span>
                  </div>
                </div>
                <ul class="compare-ings">
                  ${ings
                    .map((item) => {
                      const n = typeof item === "string" ? item : item.ingredient || "";
                      const a = formatIngredientAmount(item, r.servings, state.portions);
                      const hit = isIngredientMatched(n);
                      return `<li class="${hit ? "is-hit" : ""}"><span>${
                        hit ? "✓ " : ""
                      }${escapeHTML(n)}</span><span class="mono-num">${escapeHTML(
                        a || "—"
                      )}</span></li>`;
                    })
                    .join("")}
                </ul>
                ${
                  isExp
                    ? `<p class="card-description is-expanded">${escapeHTML(
                        r.description || ""
                      )}</p>`
                    : ""
                }
              </div>
              <div class="compare-col-foot">
                <button
                  type="button"
                  class="card-expand-btn"
                  data-compare-expand="${r.id}"
                >
                  ${isExp ? "Masquer étapes" : "Lire la recette"}
                </button>
                <button
                  type="button"
                  class="compare-remove-btn"
                  data-compare-remove="${r.id}"
                >
                  Retirer
                </button>
              </div>
            </div>`;
        })
        .join("")}
    </div>`;
}

function buildRecoveryOptions() {
  const options = [];
  const trimmed = state.query.trim();
  const tokens = tokenize(trimmed);

  if (state.maxMinutes) {
    const matches = runFilterPipeline(recipes, trimmed, state.selected);
    if (matches.length) options.push({
      label: `Sans limite de durée (${matches.length})`,
      run: () => {
        state.maxMinutes = 0;
        applyAll(recipes);
        durationEl.focus();
      },
    });
  }

  // Try dropping one word at a time, keeping the other criteria intact.
  // Limit work for long pasted queries and always leave space for a reset.
  if (tokens.length > 1 && tokens.length <= 12) {
    const tried = new Set();
    for (let i = tokens.length - 1; i >= 0 && options.length < 3; i--) {
      const shorter = tokens.filter((_, j) => i !== j).join(" ");
      if (shorter.length < 3 || tried.has(shorter)) continue;
      tried.add(shorter);
      const hits = runFilterPipeline(recipes, shorter, state.selected, state.maxMinutes);
      if (hits.length) options.push({
        label: `Essayer « ${shorter} » (${hits.length})`,
        run: () => setSearchQuery(shorter),
      });
    }
  }

  for (const type of ["appliances", "ustensils", "ingredients"]) {
    for (const norm of state.selected[type]) {
      const nextSelected = {
        ingredients: new Set(state.selected.ingredients),
        appliances: new Set(state.selected.appliances),
        ustensils: new Set(state.selected.ustensils),
      };
      nextSelected[type].delete(norm);
      const hits = runFilterPipeline(recipes, trimmed, nextSelected, state.maxMinutes);
      if (hits.length > 0) {
        options.push({
          label: `Retirer « ${getFacetLabel(type, norm)} » (${hits.length})`,
          run: () => {
            state.selected[type].delete(norm);
            applyAll(recipes);
          },
        });
      }
    }
  }

  if (trimmed.length >= 3) {
    const matches = runFilterPipeline(recipes, "", state.selected, state.maxMinutes);
    if (matches.length && matches.length < recipes.length) options.push({
      label: `Garder uniquement les filtres (${matches.length})`,
      run: () => setSearchQuery(""),
    });
  }

  return [...options.slice(0, 3), {
    label: `Tout afficher (${recipes.length})`,
    run: () => resetAllFilters(),
  }];
}

function renderEmptyState() {
  if (!emptyEl) return;
  const trimmed = state.query.trim();
  const titleText = trimmed.length >= 3
    ? `Aucune recette pour « ${queryLabel(trimmed)} »`
    : "Aucune recette ne correspond à ces filtres";
  const options = buildRecoveryOptions();

  emptyEl.innerHTML = `
    <div class="empty-badge" aria-hidden="true">0</div>
    <h2 class="empty-title">${escapeHTML(titleText)}</h2>
    <p class="empty-desc">
      Retirez un ingrédient ou élargissez la recherche pour retrouver des idées.
    </p>
    <div class="empty-actions">
      ${options
        .map(
          (opt, idx) => `
          <button
            type="button"
            class="recovery-btn${idx === 0 ? " recovery-btn--primary" : ""}"
            data-recovery-idx="${idx}"
          >
            ${escapeHTML(opt.label)}
          </button>`
        )
        .join("")}
    </div>`;

  emptyEl.querySelectorAll("[data-recovery-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-recovery-idx"));
      if (!options[idx]) return;
      options[idx].run();
      if (document.activeElement === document.body) inputEl.focus();
    });
  });
}

// ---- Apply all ----
function setSearchQuery(nextQuery) {
  state.query = nextQuery;
  if (inputEl) {
    inputEl.value = nextQuery;
    if (heroClear) heroClear.classList.toggle("show", !!nextQuery.trim());
  }
  applyAll(recipes);
}

function resetAllFilters(opts = {}) {
  state.maxMinutes = 0;
  state.selected.ingredients.clear();
  state.selected.appliances.clear();
  state.selected.ustensils.clear();
  setSearchQuery(opts.keepQuery || "");
}

function applyAll(recipesArr) {
  durationEl.value = String(state.maxMinutes);
  const t0 = performance.now();
  const filtered = runFilterPipeline(recipesArr, state.query, state.selected, state.maxMinutes);
  const elapsed = performance.now() - t0;

  if (perfEl) perfEl.textContent = `Filtrage · ${elapsed.toFixed(2)} ms`;
  updateSearchStatus();
  renderQuickPantry();
  renderComparison();
  render(filtered);

  const facets = collectFacets(filtered);
  renderFacetList("ingredients", facets.ingredients);
  renderFacetList("appliances", facets.appliances);
  renderFacetList("ustensils", facets.ustensils);

  const empty = filtered.length === 0;
  emptyEl.hidden = !empty;
  if (empty) {
    renderEmptyState();
  } else {
    emptyEl.innerHTML = "";
  }

  renderActiveTags();
}

// ---- Init ----
function init() {
  if (typeof recipes === "undefined" || !Array.isArray(recipes)) {
    if (emptyEl) {
      emptyEl.hidden = false;
      emptyEl.textContent = "Les données n’ont pas été chargées.";
    }
    return;
  }

  const bar = document.querySelector(".controls-bar");
  if (bar && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const height = bar.offsetHeight + 8;
      document.documentElement.style.setProperty("--controls-height", height + "px");
    }).observe(bar);
  }

  // Prebuild search blobs and permanent facet label index
  recipes.forEach((r) => {
    BLOBS.set(r.id, buildBlob(r));
    getRecipeFacetSets(r);
  });

  const allFacets = collectFacets(recipes);
  allFacets.ingredients.forEach(([n, l]) => FACET_LABELS.ingredients.set(n, l));
  allFacets.appliances.forEach(([n, l]) => FACET_LABELS.appliances.set(n, l));
  allFacets.ustensils.forEach(([n, l]) => FACET_LABELS.ustensils.set(n, l));

  const shared = readComparison(new URLSearchParams(location.search), recipes);
  state.compareIds = shared.ids;
  state.portions = shared.portions;
  state.compareOpen = shared.ids.size > 0;
  applyAll(recipes);
  if (state.compareOpen) {
    document.getElementById("portions")?.focus({ preventScroll: true });
    comparePanelEl.scrollIntoView({ block: "start" });
  }

  durationEl.addEventListener("change", () => {
    state.maxMinutes = Number(durationEl.value);
    applyAll(recipes);
  });

  // Algorithm switch
  if (implEl) {
    implEl.addEventListener("change", () => {
      SEARCH_IMPL = implEl.value === "loops" ? searchLoops : searchFunctional;
      applyAll(recipes);
    });
  }

  // Only one filter dropdown open at a time; close on outside click or Escape
  const dropdowns = [...document.querySelectorAll(".dropdown")];
  dropdowns.forEach((dropdown) => {
    dropdown.addEventListener("toggle", () => {
      if (dropdown.open) {
        dropdowns.forEach((other) => {
          if (other !== dropdown) other.removeAttribute("open");
        });
      }
    });

    const ddInput = dropdown.querySelector(".dd-search");
    const ddClear = dropdown.querySelector(".dd-clear");
    dropdown.addEventListener("keydown", (event) => {
      if (!dropdown.open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        dropdown.open = false;
        dropdown.querySelector("summary").focus();
        return;
      }
      const options = [...dropdown.querySelectorAll("button[data-v]")];
      if (!options.length) return;
      const current = options.indexOf(event.target);
      if (current < 0 && (event.target !== ddInput || !["ArrowDown", "ArrowUp"].includes(event.key))) return;
      const next = {
        ArrowDown: (current + 1) % options.length,
        ArrowUp: current <= 0 ? options.length - 1 : current - 1,
        Home: 0,
        End: options.length - 1,
      }[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      for (const [index, option] of options.entries()) option.tabIndex = index === next ? 0 : -1;
      options[next].focus();
    });
    if (ddInput && ddClear) {
      ddClear.addEventListener("click", () => {
        ddInput.value = "";
        ddInput.dispatchEvent(new Event("input", { bubbles: true }));
        ddInput.focus();
      });
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dropdown")) {
      dropdowns.forEach((d) => d.removeAttribute("open"));
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      dropdowns.forEach((d) => d.removeAttribute("open"));
    }
  });

  function submitQuery() {
    const next = inputEl.value;
    if (state.query === next) return;
    const wasActive = state.query.trim().length >= 3;
    state.query = next;
    if (!wasActive && next.trim().length < 3) {
      updateSearchStatus();
      return;
    }
    applyAll(recipes);
  }

  // Main search wiring
  if (inputEl) {
    inputEl.addEventListener("input", debounce(submitQuery, 200));

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submitQuery();
      }
    });

    const toggleClear = () => {
      if (!heroClear) return;
      heroClear.classList.toggle("show", !!inputEl.value.trim());
    };
    inputEl.addEventListener("input", toggleClear);
    toggleClear();
  }

  if (heroClear && inputEl) {
    heroClear.addEventListener("click", () => {
      setSearchQuery("");
      inputEl.focus();
    });
  }

  if (heroBtn) {
    heroBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (inputEl) {
        submitQuery();
        inputEl.focus();
      }
    });
  }

  if (logoEl) {
    logoEl.addEventListener("click", (e) => {
      e.preventDefault();
      resetAllFilters();
    });
  }

  if (resetAllBtn) {
    resetAllBtn.addEventListener("click", () => {
      resetAllFilters();
      inputEl.focus();
    });
  }

  // Quick pantry chips (event delegation)
  if (quickPantryEl) {
    quickPantryEl.addEventListener("focusin", ({ target }) => {
      target.scrollIntoView({ block: "nearest", inline: "center" });
    });
    quickPantryEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pantry-norm]");
      if (!btn) return;
      const norm = btn.getAttribute("data-pantry-norm");
      if (state.selected.ingredients.has(norm)) {
        state.selected.ingredients.delete(norm);
      } else {
        state.selected.ingredients.add(norm);
      }
      applyAll(recipes);
    });
  }

  // Card compare & expand (event delegation)
  if (cardsEl) {
    cardsEl.addEventListener("click", (e) => {
      const compareBtn = e.target.closest("[data-compare-id]");
      if (compareBtn) {
        const id = Number(compareBtn.getAttribute("data-compare-id"));
        if (state.compareIds.has(id)) {
          state.compareIds.delete(id);
          if (state.compareIds.size === 0) state.compareOpen = false;
        } else {
          if (state.compareIds.size >= 3) return;
          state.compareIds.add(id);
        }
        refreshComparison();
        return;
      }

      const expandBtn = e.target.closest("[data-expand-id]");
      if (expandBtn) {
        const id = Number(expandBtn.getAttribute("data-expand-id"));
        toggleSteps(id);
      }
    });
  }

  // Comparison toggle & panel actions
  if (compareToggleBtn) {
    compareToggleBtn.addEventListener("click", () => {
      state.compareOpen = !state.compareOpen;
      renderComparison();
    });
  }

  if (compareDockOpenBtn) {
    compareDockOpenBtn.addEventListener("click", () => {
      state.compareOpen = true;
      renderComparison();
      document.getElementById("portions")?.focus({ preventScroll: true });
      comparePanelEl?.scrollIntoView({ behavior: "instant", block: "start" });
    });
  }

  if (compareDockClearBtn) {
    compareDockClearBtn.addEventListener("click", () => {
      state.compareIds.clear();
      state.checkedItems.clear();
      state.compareOpen = false;
      refreshComparison();
      cardsEl.querySelector("[data-compare-id]")?.focus();
    });
  }

  if (comparePanelEl) {
    comparePanelEl.addEventListener("toggle", (event) => {
      if (event.target.matches(".shopping")) state.shoppingOpen = event.target.open;
    }, true);
    comparePanelEl.addEventListener("change", (event) => {
      const { shop } = event.target.dataset;
      if (shop) {
        if (event.target.checked) state.checkedItems.add(shop);
        else state.checkedItems.delete(shop);
        const list = event.target.closest(".shopping");
        const total = list.querySelectorAll("[data-shop]").length;
        const remaining = list.querySelectorAll("[data-shop]:not(:checked)").length;
        list.querySelector("[role=status]").textContent = `${remaining} / ${total} à prendre`;
        return;
      }
      if (event.target.id !== "portions") return;
      state.portions = Number(event.target.value);
      syncComparisonLink();
      renderComparison();
      document.getElementById("portions").focus({ preventScroll: true });
    });
    comparePanelEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-shop-print]")) {
        window.print();
        return;
      }
      if (e.target.closest("[data-shop-reset]")) {
        state.checkedItems.clear();
        renderComparison();
        comparePanelEl.querySelector("[data-shop-reset]").focus();
        return;
      }
      const closeBtn = e.target.closest('[data-compare-action="close"]');
      if (closeBtn) {
        state.compareOpen = false;
        renderComparison();
        compareDockOpenBtn?.focus();
        return;
      }
      const remBtn = e.target.closest("[data-compare-remove]");
      if (remBtn) {
        const id = Number(remBtn.getAttribute("data-compare-remove"));
        state.compareIds.delete(id);
        if (state.compareIds.size === 0) state.compareOpen = false;
        refreshComparison();
        const next = comparePanelEl.querySelector("[data-compare-remove]")
          || cardsEl.querySelector(`[data-compare-id="${id}"]`) || inputEl;
        next?.focus();
        return;
      }
      const expBtn = e.target.closest("[data-compare-expand]");
      if (expBtn) {
        const id = Number(expBtn.getAttribute("data-compare-expand"));
        toggleSteps(id);
        comparePanelEl.querySelector(`[data-compare-expand="${id}"]`)?.focus();
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", init);
