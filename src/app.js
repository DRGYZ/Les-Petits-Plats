// ---- Utilities ----
function debounce(fn, ms = 200) {
  let id;
  return (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), ms);
  };
}

function escapeHTML(str = "") {
  return String(str).replace(
    /[&<>"'/]/g,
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
const reviewSuggestions = document.getElementById("review-suggestions");
const countEl = document.getElementById("results-count");
const inputEl = document.getElementById("main-search");
const implEl = document.getElementById("impl");
const perfEl = document.getElementById("elapsed");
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
const heroClear = document.querySelector(".hero-clear");

const QUICK_INGREDIENTS = [
  "Poulet",
  "Lait de coco",
  "Tomate",
  "Œuf",
  "Crème fraîche",
  "Jus de citron",
  "Oignon",
  "Chocolat",
];

// The three conflicting times describe less than the required wait alone.
// Avoid guessing a total when some preparation may overlap the wait.
function durationLabel(recipe) {
  if (recipe.wait) return `> ${recipe.wait.minutes / 60} h`;
  return recipe.time ? `${recipe.time} min` : "Durée inconnue";
}

function planningNote(recipe) {
  return [recipe.wait?.note, recipe.servingNote].filter(Boolean)
    .map(note => `<p class="planning-note">${escapeHTML(note)}</p>`).join("");
}

// ---- State ----
// A single, in-memory undo belongs to this tab until the next selection.
let clearedMenu = null;

const state = {
  selected: {
    ingredients: new Set(),
    appliances: new Set(),
    ustensils: new Set(),
  },
  query: "",
  maxMinutes: 0,
  expandedIds: new Set(),
};

const FACET_LABELS = {};

function getFacetLabel(type, norm) {
  return FACET_LABELS[type]?.get(norm) || norm;
}

function isIngredientMatched(ingredientName, tokens = tokenize(state.query)) {
  const normIng = ingredientKey(ingredientName);
  if (!normIng) return false;
  if (state.selected.ingredients.has(normIng)) return true;

  const trimmed = state.query.trim();
  if (trimmed.length < 3) return false;
  const terms = ingredientText(normIng);
  return tokens.some((t) => t !== noOven && matchesTerm(terms, t, tokens));
}

// ---- Rendering: Cards ----
function updateIngredients(card, recipe, tokens) {
  const rawIngredients = recipe.ingredients || [];

  const matched = [];
  const unmatched = [];
  for (const item of rawIngredients) {
    const name = typeof item === "string" ? item : (item && item.ingredient) || "";
    const hit = isIngredientMatched(name, tokens);
    const group = hit ? matched : unmatched;
    group.push({ name, item, hit });
  }
  const orderedIngredients = [...matched, ...unmatched];

  const signature = matched.map(({ name }) => name).join("|");
  if (card.dataset.matches === signature) return;
  card.dataset.matches = signature;
  const badge = card.querySelector(".match-badge");
  badge.hidden = !matched.length;
  badge.textContent = `✓ ${matched.length} ingrédient${matched.length > 1 ? "s" : ""} repéré${matched.length > 1 ? "s" : ""}`;
  card.querySelector(".ingredients-grid").innerHTML = orderedIngredients
    .map(({ name, item, hit }) => {
      const amount = formatIngredientAmount(item);
      return `
        <div class="ingredient-item${hit ? " is-hit" : ""}">
          <div class="ingredient-name">${hit ? "✓ " : ""}${escapeHTML(name)}</div>
          <div class="ingredient-qty">${amount ? escapeHTML(amount) : "—"}</div>
        </div>`;
    })
    .join("");
}

// Full-size recipe photos are the largest assets. Fetch them shortly before
// they enter view, with native lazy loading as a fallback on older browsers.
function previewPath(original) {
  return original.replace("/images/", "/previews/").replace(/\.jpg$/i, ".webp");
}

function photoSources(original) {
  const preview = `${previewPath(original)} 480w`;
  // Leave the JPEG in src for recovery if the WebP fails.
  return navigator.connection?.saveData ? preview : `${preview}, ${original} 800w`;
}

function tryAlternatePhoto(photo) {
  if (!photo.srcset) return false;
  // A dense display can request the JPEG first. Try the other file just once.
  if (!photo.currentSrc.endsWith(".webp")) photo.src = previewPath(photo.src);
  photo.removeAttribute("srcset");
  return true;
}

function loadPhoto(photo) {
  photo.sizes = "(max-width: 720px) calc(100vw - 24px), (max-width: 1100px) calc(47vw - 11px), min(31.33vw, 439px)";
  photo.srcset = photoSources(photo.dataset.src);
  photo.src = photo.dataset.src;
  delete photo.dataset.src;
}

const nearbyPhotos = typeof IntersectionObserver === "undefined" ? null :
  new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected || !target.dataset.src) continue;
      nearbyPhotos.unobserve(target);
      loadPhoto(target);
    }
  }, { rootMargin: "300px 0px" });

function createCard(r) {
  const title = escapeHTML(r.name || r.title || "Recette");
  const desc = escapeHTML(r.description || "");
  const imgPath = r.image ? `public/assets/images/${escapeHTML(r.image)}` : "";

  const isExpanded = state.expandedIds.has(r.id);
  const timeText = durationLabel(r);
  const servingsText = `${r.servings || 1} pers.`;
  const ustensilsText = Array.isArray(r.ustensils) && r.ustensils.length
    ? r.ustensils.join(", ")
    : "—";

  const el = document.createElement("article");
  el.className = "card";
  el.innerHTML = `
    <div class="card-media">
      <img
        data-src="${imgPath}"
        alt="${title}"
        width="800"
        height="533"
        decoding="async"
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
        class="card-compare-btn"
        data-compare-id="${r.id}"
      ></button>
    </div>

    <div class="card-body">
      <div>
        <div class="card-head">
          <h2 class="card-title">${title}</h2>
          <span class="card-servings">${escapeHTML(servingsText)}</span>
        </div>

        ${planningNote(r)}
        <div class="match-badge" hidden></div>
      </div>

      <div class="card-reading">
        <button
          type="button"
          class="card-expand-btn"
          data-expand-id="${r.id}"
          aria-controls="description-${r.id}"
          aria-label="${isExpanded ? "Réduire" : "Lire toute la recette"} · ${title}"
          aria-expanded="${isExpanded ? "true" : "false"}"
        >
          ${isExpanded ? "Réduire" : "Lire toute la recette"}
        </button>
        <button type="button" class="card-expand-btn" data-cook-card="${r.id}"
          aria-label="Mode cuisine · ${title}" aria-haspopup="dialog">Mode cuisine</button>
      </div>
      <div>
        <p id="description-${r.id}" class="card-description${isExpanded ? " is-expanded" : ""}">${desc}</p>

        <div class="card-section">
          <div class="card-meta-row">
            <p class="card-label">Ingrédients (${r.ingredients.length})</p>
            <span class="card-ustensils">Ustensiles : ${escapeHTML(ustensilsText)}</span>
          </div>
          <div class="ingredients-grid"></div>
        </div>
      </div>
    </div>`;
  const photo = el.querySelector(".card-media img");
  photo.addEventListener("error", event => {
    if (tryAlternatePhoto(photo)) return;
    const fallback = document.createElement("span");
    fallback.className = "missing-photo";
    fallback.textContent = "Photo indisponible";
    event.target.replaceWith(fallback);
  });
  return el;
}

function prepareCard(card, index, expanded) {
  updateCompareButton(card.querySelector("[data-compare-id]"));
  const button = card.querySelector("[data-expand-id]");
  if (button.getAttribute("aria-expanded") !== String(expanded)) updateCardExpansion(button, expanded);

  const photo = card.querySelector("img[data-src]");
  if (!photo) return;
  if ((index === 0 && !state.compareOpen) || !nearbyPhotos) {
    if (index > 0) photo.loading = "lazy";
    loadPhoto(photo);
  } else {
    nearbyPhotos.observe(photo);
  }
}

function menuUrl(url) {
  if (state.compareIds.size) url.searchParams.set("recettes", [...state.compareIds].join(","));
  else url.searchParams.delete("recettes");
  if (state.compareIds.size && state.portions) url.searchParams.set("parts", state.portions);
  else url.searchParams.delete("parts");
  return url;
}

// Some embedded pages restrict history changes, and rapid changes can hit a
// browser limit. Filtering and the explicit sharing field work independently.
function updateHistory(next, address = location.href) {
  try {
    history.replaceState(next, "", address);
  } catch (error) {
    if (error.name !== "SecurityError") throw error;
  }
}

// Preserve open panels on Back without serializing searches or checklists.
function rememberMenuView(address = location.href) {
  const changed = address !== location.href;
  if (!changed && !state.compareIds.size && !history.state?.menuView) return;
  const menuView = menuVisit(state);
  if (changed || JSON.stringify(menuView) !== JSON.stringify(history.state?.menuView)) {
    updateHistory({ ...history.state, menuView }, address);
  }
}

// Holding an arrow on the portions selector can exhaust WebKit's history
// budget. Preserve instant edits for short bursts, then write the latest
// menu once the selector settles. Never capture an outdated menu or hash.
let linkTimer;
let nextPortionWrite = 0;
function syncComparisonLink(portionChange = false) {
  clearTimeout(linkTimer);
  linkTimer = undefined;
  document.getElementById("menu-notice").hidden = true;
  if (inputEl.getAttribute("aria-describedby") === "menu-notice") inputEl.removeAttribute("aria-describedby");
  const url = menuUrl(new URL(location.href));
  if (url.href === location.href || url.protocol === "file:") return;
  if (portionChange) {
    const now = performance.now();
    if (nextPortionWrite > now + 2400) {
      linkTimer = setTimeout(syncComparisonLink, 180);
      return;
    }
    nextPortionWrite = Math.max(now, nextPortionWrite) + 400;
  }
  rememberMenuView(url.href);
}

// These interactions do not change search results. Keep image elements and focus intact.
function refreshComparison(restoring = false) {
  if (state.compareIds.size) clearedMenu = null;
  if (!restoring) state.clearedItems = null;
  syncComparisonLink();
  for (const button of cardsEl.querySelectorAll("[data-compare-id]")) {
    updateCompareButton(button);
  }
  renderComparison();
}

function updateCardExpansion(button, expanded) {
  const card = button.closest(".card");
  card.querySelector(".card-description").classList.toggle("is-expanded", expanded);
  button.textContent = expanded ? "Réduire" : "Lire toute la recette";
  button.setAttribute("aria-expanded", String(expanded));
  button.setAttribute("aria-label", button.textContent + " · " + card.querySelector(".card-title").textContent);
}

function toggleSteps(id) {
  const expanded = !state.expandedIds.has(id);
  if (expanded) state.expandedIds.add(id);
  else state.expandedIds.delete(id);
  if (state.compareIds.has(id)) rememberMenuView();
  const button = cardsEl.querySelector(`[data-expand-id="${id}"]`);
  if (button) updateCardExpansion(button, expanded);
  const toggle = comparePanelEl?.querySelector(`[data-compare-expand="${id}"]`);
  if (toggle) {
    const column = toggle.closest(".compare-col");
    column.querySelector(".preparation").hidden = !expanded;
    toggle.textContent = expanded ? "Masquer étapes" : "Lire la recette";
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", toggle.textContent + " · " + column.querySelector(".compare-col-title").textContent);
  }
}

// Reuse existing cards when a title match rises to the top. Moving a
// focused node with insertBefore can blur its control in older browsers.
// The catalogue is a fixed set of 50 recipes. Keep at most one card per
// recipe. A failed image gets a fresh request when the recipe returns.
const catalogueCards = new Map();

function render(list) {
  const tokens = tokenize(state.query);
  const remaining = new Set(list);
  for (const [recipe, card] of catalogueCards) {
    if (!card.isConnected || remaining.has(recipe)) continue;
    const pending = card.querySelector("img[data-src]");
    if (pending) nearbyPhotos?.unobserve(pending);
    card.remove();
  }

  const ordered = state.query.trim().length >= 3 ? titleMatchesFirst(list, tokens) : list;
  const focused = document.activeElement;
  let next = cardsEl.firstElementChild;
  ordered.forEach((recipe, index) => {
    let card = catalogueCards.get(recipe);
    if (!card || (!card.isConnected && card.querySelector(".missing-photo"))) {
      card = createCard(recipe);
      catalogueCards.set(recipe, card);
    }
    if (!card.isConnected) prepareCard(card, index, state.expandedIds.has(recipe.id));
    updateIngredients(card, recipe, tokens);
    if (card !== next) cardsEl.insertBefore(card, next);
    next = card.nextElementSibling;
  });
  if (focused && focused !== document.activeElement && cardsEl.contains(focused)) {
    focused.focus({ preventScroll: true });
  }
  if (countEl) {
    countEl.textContent = `${pad2(list.length)} recette${
      list.length > 1 ? "s" : ""
    }`;
  }
}

// ---- Facets + tags ----
function renderQuickPantry(ingredients) {
  if (!quickPantryEl) return;
  const counts = new Map(ingredients.map(([key, , count]) => [key, count]));
  QUICK_INGREDIENTS.forEach((label, index) => {
    const norm = ingredientKey(label);
    const active = state.selected.ingredients.has(norm);
    let button = quickPantryEl.children[index];
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "pantry-pill";
      button.tabIndex = index === 0 ? 0 : -1;
      button.dataset.pantryNorm = norm;
      quickPantryEl.append(button);
    }
    const count = counts.get(norm) ?? 0;
    const caption = (active ? "✓ " : "+ ") + label + " · " + count;
    if (button.textContent === caption) return;
    button.setAttribute("aria-label", label + ", " + count + (count > 1 ? " recettes" : " recette"));
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    button.textContent = caption;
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
  const root = document.getElementById("dd-" + type);
  const input = root.querySelector(".dd-search");
  const list = root.querySelector(".dd-list");
  const sel = state.selected[type];
  const available = entries.filter(([norm]) => !sel.has(norm));
  document.getElementById("count-" + type).textContent = String(available.length);

  // The counts are always visible. Only build option buttons for an open list.
  let renderedQuery;
  function showOptions() {
    if (!root.open) {
      // A reopened list must not briefly offer choices from an older search.
      renderedQuery = undefined;
      list.replaceChildren();
      return;
    }
    const q = type === "ingredients" ? ingredientKey(input.value) : normalize(input.value);
    // A delayed toggle can follow input in the same frame. Keep the
    // focused button when this list already shows the current query.
    if (renderedQuery === q) return;
    renderedQuery = q;
    const terms = tokenize(q);
    const shown = available.filter(([norm]) => {
      if (type !== "ingredients") return norm.includes(q);
      const text = ingredientText(norm);
      return terms.every(term => matchesTerm(text, term, terms));
    });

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
  }
  root.ontoggle = showOptions;
  input.oninput = showOptions;
  showOptions();

  list.onclick = (event) => {
    const option = event.target.closest("button[data-v]");
    if (!option) return;
    sel.add(option.dataset.v);
    input.value = "";
    root.open = false;
    applyAll(recipes);
    root.querySelector("summary").focus();
  };
}

// Clear a dropdown's local search separately from the main recipe query.
function clearFacetSearches() {
  for (const input of document.querySelectorAll(".dd-search")) input.value = "";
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
  // Keep the equipment constraint when offering a broader search.
  const last = tokens.includes(noOven) ? noOven : tokens.at(-1);
  const count = tokens.length > 1 && last.length >= 3
    ? runFilterPipeline(recipes, last, state.selected, state.maxMinutes).length
    : 0;
  if (count > 0) {
    statusEl.innerHTML = `<span>Recherche active dès 3 caractères, sans accents.</span><button type="button" class="broaden-btn" id="broaden-btn">Voir aussi « ${escapeHTML(last)} » (${count} recette${count > 1 ? "s" : ""})</button>`;
    document.getElementById("broaden-btn")?.addEventListener("click", () => {
      trySuggestion(() => setSearchQuery(last));
    });
    return;
  }

  statusEl.textContent = "Recherche active dès 3 caractères, sans accents.";
}

// A clipboard prompt may finish after the list, servings or menu changed.
const copyAttempts = new WeakMap();
function resetCopy(panel) {
  copyAttempts.delete(panel);
  panel.querySelector(".copy-result [role=status]").textContent = "";
  const manual = panel.querySelector("textarea");
  if (manual) {
    manual.hidden = true;
    manual.value = "";
  }
}

async function copyMenuText(button, text, confirmation) {
  const panel = button.closest("details");
  resetCopy(panel);
  const attempt = Symbol();
  copyAttempts.set(panel, attempt);
  button.focus({ preventScroll: true });
  const current = () => panel.open && panel.isConnected && copyAttempts.get(panel) === attempt;
  const message = panel.querySelector(".copy-result [role=status]");
  try {
    await navigator.clipboard.writeText(text);
    if (current()) message.textContent = confirmation;
  } catch {
    if (!current()) return;
    offerManualCopy(button, text, "Copiez le texte dans le champ.");
  }
}

function offerManualCopy(button, text, instruction) {
  const panel = button.closest("details");
  const field = panel.querySelector("textarea, #menu-link");
  field.value = text;
  field.hidden = false;
  panel.querySelector(".copy-result [role=status]").textContent = instruction;
  if (document.activeElement === button) {
    field.focus();
    field.select();
    field.scrollTop = 0;
    field.scrollLeft = 0;
  }
}

function exportShoppingNote(button) {
  const selection = selectedRecipes(recipes, state.compareIds);
  const note = shoppingNote(selection, state.portions, state.checkedItems, state.byAisle);
  if (button.matches("[data-shop-copy]")) {
    return copyMenuText(button, note, "Courses restantes copiées.");
  }

  resetCopy(button.closest("details"));
  button.focus({ preventScroll: true });
  let url;
  try {
    const link = document.createElement("a");
    if (!("download" in link)) throw new Error("Download unavailable");
    url = URL.createObjectURL(new Blob([note], { type: "text/plain;charset=utf-8" }));
    link.href = url;
    link.download = "courses.txt";
    link.click();
  } catch {
    offerManualCopy(button, note, "Téléchargement indisponible. Copiez le texte dans le champ.");
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function resetLabel() {
  return state.clearedItems ? "Annuler la remise à zéro" : "Tout décocher";
}

function shoppingRows(selection, items) {
  return shoppingGroups(items, state.byAisle).map(([label, rows]) => `
    <div class="shopping-group">
      ${label ? `<h3>${escapeHTML(label)}</h3>` : ""}
      <div class="shopping-items">
        ${rows.map(({ name, key, amount, whole, sources, dish }) => `
          <div class="shopping-row${dish ? " shopping-extra" : ""}">
            <label>
              <input type="checkbox" autocomplete="off" data-shop="${escapeHTML(key)}" ${state.checkedItems.has(key) ? "checked" : ""}>
              <span>${escapeHTML(dish ? (label ? dish : "À vérifier pour " + dish) : name)}</span>
              <b>${escapeHTML(dish ? name : shoppingAmount(amount, whole))}</b>
            </label>
            ${sources && selection.length > 1 ? `<ul class="shopping-sources" aria-label="${escapeHTML(name)} par recette">
              ${sources.map(source => `<li>
                  <span>${escapeHTML(source.recipe)}</span>
                  ${sources.length > 1 ? `<strong>${escapeHTML(source.amount || "à prévoir")}</strong>` : ""}
                </li>`).join("")}
            </ul>` : ""}
          </div>`).join("")}
      </div>
    </div>`).join("");
}

function shoppingMarkup(selection, items) {
  const remaining = items.length - state.checkedItems.size;
  return `<details class="shopping" ${state.shoppingOpen ? "open" : ""}>
    <summary>Liste de courses <span role="status">${remaining} / ${items.length} à prendre</span></summary>
    <p class="shopping-menu">${selection.map(recipe => escapeHTML(recipe.name)).join(" · ")}
      — ${state.portions ? state.portions + " pers." : "quantités d’origine"}</p>
    <label class="shopping-filter">
      <input type="checkbox" autocomplete="off" data-shop-filter ${state.onlyMissing ? "checked" : ""}>
      Masquer les ingrédients cochés
    </label>
    ${selection.length > 1 ? `<label class="shopping-filter">
      <input type="checkbox" autocomplete="off" data-shop-sources ${state.showSources ? "checked" : ""}>
      Voir les quantités par recette
    </label>` : ""}
    <label class="shopping-filter">
      <input type="checkbox" autocomplete="off" data-shop-aisles ${state.byAisle ? "checked" : ""}>
      Regrouper par rayon
    </label>
    <div class="shopping-groups">${shoppingRows(selection, items)}</div>
    <p class="shopping-complete">Tout est coché pour ce menu.</p>
    <button type="button" class="card-expand-btn" data-shop-print>Imprimer la liste</button>
    <button type="button" class="card-expand-btn" data-shop-copy ${remaining ? "" : "disabled"}>Copier le reste</button>
    <button type="button" class="card-expand-btn" data-shop-save ${remaining ? "" : "disabled"}>
      Télécharger le reste (.txt)
    </button>
    <button type="button" class="card-expand-btn" data-shop-reset>${resetLabel()}</button>
    <div class="copy-result">
      <p role="status"></p>
      <textarea aria-label="Courses à copier" readonly rows="6" hidden></textarea>
    </div>
  </details>`;
}

// Filtering the catalogue only changes highlights in the open menu.
// Keep the sharing field, shopping state and focused controls mounted.
function highlightMenu() {
  if (!state.compareOpen) return;
  const tokens = tokenize(state.query);
  for (const row of comparePanelEl.querySelectorAll(".compare-ings li")) {
    const name = row.dataset.ingredient;
    const matched = isIngredientMatched(name, tokens);
    if (row.classList.contains("is-hit") === matched) continue;
    row.classList.toggle("is-hit", matched);
    row.firstElementChild.textContent = (matched ? "✓ " : "") + name;
  }
}

function updateShoppingStatus(list) {
  const total = list.querySelectorAll("[data-shop]").length;
  const remaining = total - state.checkedItems.size;
  list.querySelector("[data-shop-save]").disabled = remaining === 0;
  list.querySelector("[data-shop-copy]").disabled = remaining === 0;
  resetCopy(list);
  list.querySelector("[data-shop-reset]").textContent = resetLabel();
  list.querySelector("[role=status]").textContent = `${remaining} / ${total} à prendre`;
}

function stepCount(done, total) {
  return done === total ? "Toutes les étapes sont cochées" : done + " / " + total + " étapes cochées";
}

function stepMarkup(step) {
  return escapeHTML(step).replace(stepCue, "<strong class=\"step-cue\">$&</strong>");
}

function ingredientList(r, portions) {
  return `<ul class="compare-ings">
    ${r.ingredients
      .map((item) => {
        const n = typeof item === "string" ? item : item.ingredient || "";
        const a = formatIngredientAmount(item, r.servings, portions);
        return `<li data-ingredient="${escapeHTML(n)}"><span>${escapeHTML(n)}</span><span class="mono-num">${escapeHTML(
          a || "—"
        )}</span></li>`;
      })
      .join("")}
  </ul>`;
}

function preparationNotes(r, portions) {
  return `${r.pantry ? `<p><strong>À vérifier</strong> · ${escapeHTML(r.pantry)}</p>` : ""}
  ${portions && portions !== r.servings
    ? `<p>Quantités pour ${portions} pers. · Recette d’origine pour ${r.servings} pers.</p>`
    : ""}`;
}

// Keep recipes outside the menu independent of its portions and undo history.
const soloSteps = new Map();

function markStep(id, index, checked) {
  const inMenu = state.compareIds.has(id);
  const progress = inMenu ? state.completedSteps : soloSteps;
  const completed = progress.get(id) ?? new Set();
  if (checked) completed.add(index);
  else completed.delete(index);
  progress.set(id, completed);
  const panel = inMenu && document.getElementById(`preparation-${id}`);
  if (!panel) return completed;
  const inputs = panel.querySelectorAll("[data-step]");
  inputs[index].checked = checked;
  panel.querySelector(".step-count").textContent = stepCount(completed.size, inputs.length);
  return completed;
}

function portionOptions(selected) {
  return Array.from({ length: Math.max(12, selected) }, (_, i) =>
    `<option value="${i + 1}" ${selected === i + 1 ? "selected" : ""}>${i + 1} pers.</option>`
  ).join("");
}

function equipmentMarkup(r) {
  return `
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
    </div>`;
}

function kitchenSheet(dish) {
  const recipe = recipes.find(item => item.id === dish.id);
  return `<div class="compare-col">
    <h1 class="compare-col-title">${escapeHTML(dish.name)}</h1>
    <div class="compare-specs">
      <span class="compare-time">${durationLabel(recipe)}</span>
      <span class="compare-servings">Pour ${dish.portions} pers.</span>
    </div>
    ${equipmentMarkup(recipe)}
    <div class="preparation">
      ${dish.amounts}
      <h4>Préparation</h4>
      <ol>${dish.steps.map(step => `<li>${stepMarkup(step)}</li>`).join("")}</ol>
    </div>
  </div>`;
}

function completedStepsFor(id) {
  return (state.compareIds.has(id) ? state.completedSteps : soloSteps).get(id) ?? new Set();
}

function cookingRecipe(id, soloPortions) {
  const recipe = recipes.find(item => item.id === id);
  const inMenu = state.compareIds.has(id);
  const portions = (inMenu ? state.portions : soloPortions) || recipe.servings;
  return {
    id,
    inMenu,
    name: recipe.name,
    portions,
    steps: recipeSteps(recipe, portions),
    completed: completedStepsFor(id),
    amounts: planningNote(recipe) + ingredientList(recipe, portions) + preparationNotes(recipe, portions),
  };
}

// A portion change should not replace the active native select or cause
// the browser to reload the photos, recipe steps and sharing controls.
function renderAmounts(selection, items) {
  comparePanelEl.querySelector(".portion-bar > [role=status]").textContent = state.portions
        ? `Ingrédients ajustés pour ${state.portions} pers. (arrondis). Temps de cuisson inchangés.`
        : "Choisissez le même nombre de parts pour toutes les recettes.";
  comparePanelEl.querySelector(".shopping").outerHTML = shoppingMarkup(selection, items);
  selection.forEach(recipe => {
    const column = document.getElementById("dish-" + recipe.id).closest(".compare-col");
    column.querySelector(".compare-servings").textContent = `Pour ${state.portions || recipe.servings} pers.`;
    column.querySelector(".compare-ings").outerHTML = ingredientList(recipe, state.portions);
    column.querySelector(".portion-notes").innerHTML = preparationNotes(recipe, state.portions);
    const steps = recipeSteps(recipe, state.portions);
    for (const box of column.querySelectorAll("[data-step]")) {
      const text = box.nextElementSibling;
      const step = steps[box.dataset.step];
      if (text.textContent !== step) text.innerHTML = stepMarkup(step);
    }
  });
  highlightMenu();
  const link = document.getElementById("menu-link");
  resetCopy(link.closest("details"));
  const clean = new URL(location.href);
  clean.search = clean.hash = "";
  const shared = menuUrl(clean);
  // A file URL can contain the name of the local account and private folders.
  link.value = shared.protocol === "file:" ? "index.html" + shared.search : shared.href;
}

function renderComparison() {
  rememberMenuView();
  const compareRecipes = selectedRecipes(recipes, state.compareIds);
  const count = compareRecipes.length;

  if (compareToggleBtn) {
    compareToggleBtn.hidden = count === 0;
    compareToggleBtn.setAttribute("aria-expanded", String(state.compareOpen && count > 0));
    compareToggleBtn.textContent = state.compareOpen
      ? `Masquer comparatif (${count}/3)`
      : `Comparer (${count}/3)`;
  }

  if (compareDockEl && compareDockLabelEl) {
    compareDockEl.hidden = (count === 0 && !clearedMenu) || state.compareOpen;
    compareDockOpenBtn.textContent = clearedMenu ? "Restaurer le menu" : "Ouvrir le comparatif";
    compareDockClearBtn.setAttribute("aria-label", clearedMenu ? "Fermer sans restaurer" : "Vider la comparaison");
    compareDockLabelEl.textContent = clearedMenu ? "Menu effacé" : `Menu (${count}/3)`;
    if (count === 3) {
      const hint = document.createElement("span");
      hint.textContent = "Remplacez un plat depuis sa fiche";
      compareDockLabelEl.append(hint);
    }
  }

  if (!comparePanelEl) return;
  const items = menuItems(state, compareRecipes);
  if (!state.compareOpen || count === 0) {
    comparePanelEl.hidden = true;
    comparePanelEl.innerHTML = "";
    return;
  }

  const sharing = comparePanelEl.querySelector(".menu-share")?.open;
  comparePanelEl.hidden = false;
  comparePanelEl.innerHTML = `
    <div class="compare-panel-header">
      <h2 class="compare-pill">Comparatif (${count}/3)</h2>
      <button type="button" class="compare-close-btn" data-compare-action="close">
        Fermer ×
      </button>
      <nav class="compare-heading" id="menu-title" aria-label="Aller à une recette du menu">${compareRecipes.map(recipe =>
        `<button type="button" data-menu-jump="dish-${recipe.id}" id="jump-${recipe.id}">${escapeHTML(recipe.name)}</button>`
      ).join(" ")}</nav>
    </div>
    <div class="portion-bar">
      <label>Portions par plat
        <select id="portions" autocomplete="off" aria-describedby="menu-title">
          <option value="0">D’origine</option>
          ${portionOptions(state.portions)}
        </select>
      </label>
      <details class="menu-share" ${sharing ? "open" : ""}>
        <summary>Partager le menu</summary>
        <label>Lien à copier · recettes et portions uniquement
          <input id="menu-link" type="text" readonly />
        </label>
        <button type="button" class="card-expand-btn" data-menu-copy>Copier le lien</button>
        <span class="copy-result"><span role="status"></span></span>
      </details>
      <span role="status"></span>
      <button type="button" class="card-expand-btn" data-menu-print>Imprimer les fiches recettes</button>
    </div>
    <details class="shopping"></details>
    <div class="compare-grid">
      ${compareRecipes
        .map((r) => {
          const isExp = state.expandedIds.has(r.id);
          const steps = recipeSteps(r);
          const completed = state.completedSteps.get(r.id) ?? new Set();
          return `
            <div class="compare-col">
              <div class="compare-info">
                <div class="compare-intro">
                  <div class="compare-col-head">
                    <img
                      class="compare-thumb"
                      sizes="64px"
                      srcset="${photoSources(`public/assets/images/${escapeHTML(r.image)}`)}"
                      src="public/assets/images/${escapeHTML(r.image)}"
                      alt=""
                      width="128"
                      height="112"
                    />
                    <div>
                      <h3 tabindex="-1" id="dish-${r.id}" class="compare-col-title">${escapeHTML(r.name)}</h3>
                      <div class="compare-specs">
                        <span class="compare-time">${durationLabel(r)}</span>
                        <span class="compare-servings"></span>
                      </div>
                    </div>
                  </div>
                  ${planningNote(r)}
                </div>
                ${equipmentMarkup(r)}
                <ul class="compare-ings"></ul>
              </div>
              <div class="compare-col-foot">
                <button
                  type="button"
                  class="card-expand-btn"
                  data-compare-expand="${r.id}"
                  aria-controls="preparation-${r.id}"
                  aria-expanded="${isExp}"
                  aria-label="${isExp ? "Masquer étapes" : "Lire la recette"} · ${escapeHTML(r.name)}"
                >
                  ${isExp ? "Masquer étapes" : "Lire la recette"}
                </button>
                ${r === compareRecipes[0] ? "" : `<button type="button" class="menu-first"
                  data-menu-first="${r.id}" aria-label="En premier · ${escapeHTML(r.name)}">En premier ↑</button>`}
                <button
                  type="button"
                  class="compare-remove-btn"
                  data-compare-remove="${r.id}"
                  aria-label="Retirer ${escapeHTML(r.name)} du comparatif"
                >
                  Retirer
                </button>
              </div>
              <div class="preparation" id="preparation-${r.id}" ${isExp ? "" : "hidden"}>
                <h4>Préparation</h4>
                <button type="button" class="card-expand-btn" data-cook="${r.id}" aria-haspopup="dialog">Mode cuisine</button>
                <div class="portion-notes"></div>
                <span class="step-count" role="status">${stepCount(completed.size, steps.length)}</span>
                <ol class="card-description is-expanded">
                  ${steps.map((step, index) => `<li>
                    <label>
                      <input type="checkbox" autocomplete="off" data-recipe="${r.id}" data-step="${index}" ${completed.has(index) ? "checked" : ""}>
                      <span>${stepMarkup(step)}</span>
                    </label>
                  </li>`).join("")}
                </ol>
                <button type="button" class="menu-return" data-menu-jump="jump-${r.id}">Retour au menu ↑</button>
              </div>
            </div>`;
        })
        .join("")}
    </div>`;
  renderAmounts(compareRecipes, items);
  const link = document.getElementById("menu-link");
  function selectLink() {
    requestAnimationFrame(() => {
      if (document.activeElement === link) link.select();
    });
  }
  link.addEventListener("focus", selectLink);
  link.addEventListener("click", selectLink);
}

function buildRecoveryOptions() {
  const options = [];
  const trimmed = state.query.trim();
  const tokens = tokenize(trimmed);
  const limits = Array.from(durationEl?.options ?? [], option => Number(option.value));

  if (state.maxMinutes) {
    const matches = runFilterPipeline(recipes, trimmed, state.selected);
    const suggestion = suggestDuration(matches, state.maxMinutes, limits);
    if (suggestion) options.push({
      label: suggestion.minutes
        ? `Passer à ${suggestion.minutes} min max. (${suggestion.count})`
        : `Sans limite de durée (${suggestion.count})`,
      run: () => {
        state.maxMinutes = suggestion.minutes;
        applyAll(recipes);
        durationEl.focus();
      },
    });
  }

  for (const { query, minutes, count } of suggestQueries(recipes, tokens, state.selected, state.maxMinutes, limits)) {
    const change = minutes === state.maxMinutes ? ""
      : minutes ? ` · ${minutes} min max.` : " · sans limite de durée";
    options.push({
      label: `Essayer « ${query} »${change} (${count})`,
      run: () => {
        state.maxMinutes = minutes;
        setSearchQuery(query);
      },
    });
  }

  if (options.length < 3) {
    const changes = closestFacetChanges(recipes, trimmed, state.selected, state.maxMinutes);
    const list = new Intl.ListFormat("fr");
    for (const { missing, count } of changes.slice(0, 3 - options.length)) {
      const labels = missing.map(([type, key]) => getFacetLabel(type, key));
      options.push({
        label: `Retirer ${list.format(labels)} · ${count} recette${count > 1 ? "s" : ""}`,
        run: () => {
          for (const [type, key] of missing) state.selected[type].delete(key);
          applyAll(recipes);
        },
      });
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

// Keep one search in memory only. Restoring it must not undo changes
// made to the menu, shopping list or cooking progress while browsing.
function dismissSuggestions() {
  reviewSuggestions.hidden = true;
  reviewSuggestions.onclick = null;
}

function trySuggestion(run, index) {
  const { query, maxMinutes } = state;
  const selected = Object.fromEntries(facetTypes.map(type => [type, new Set(state.selected[type])]));
  run();
  if (document.activeElement !== durationEl) inputEl.focus();
  reviewSuggestions.textContent = index === undefined ? "Rétablir ma recherche" : "Revenir aux suggestions";
  reviewSuggestions.hidden = false;
  reviewSuggestions.onclick = () => {
    state.maxMinutes = maxMinutes;
    state.selected = selected;
    setSearchQuery(query);
    const previous = index === undefined
      ? document.getElementById("broaden-btn")
      : emptyEl.querySelectorAll("[data-recovery-idx]")[index];
    const target = previous || inputEl;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  };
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
      trySuggestion(options[idx].run, idx);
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
  clearFacetSearches();
  state.maxMinutes = 0;
  state.selected.ingredients.clear();
  state.selected.appliances.clear();
  state.selected.ustensils.clear();
  setSearchQuery(opts.keepQuery || "");
}

// Keep catalogue choices on this history entry, separate from a shared menu.
// Free text and shopping checks never go into the URL or history state.
function restoreFilters() {
  const saved = history.state?.catalogue;
  if (!saved) return;
  SEARCH_IMPL = saved.loops === true ? searchLoops : searchFunctional;
  if ([...durationEl.options].some(option => option.value === String(saved.minutes))) {
    state.maxMinutes = Number(saved.minutes);
  }
  for (const type of facetTypes) {
    const keys = saved[type];
    if (Array.isArray(keys)) {
      state.selected[type] = new Set(keys.filter(key => FACET_LABELS[type].has(key)));
    }
  }
}

function syncControls() {
  durationEl.value = String(state.maxMinutes);
  implEl.value = SEARCH_IMPL === searchLoops ? "loops" : "functional";
}

function rememberFilters() {
  if (!history.state?.catalogue && !state.maxMinutes && SEARCH_IMPL === searchFunctional &&
      facetTypes.every(type => !state.selected[type].size)) return;
  const catalogue = { loops: SEARCH_IMPL === searchLoops, minutes: state.maxMinutes };
  for (const type of facetTypes) catalogue[type] = [...state.selected[type]];
  // A text search also re-renders the cards. Leave history alone while typing.
  if (JSON.stringify(history.state?.catalogue) !== JSON.stringify(catalogue)) {
    updateHistory({ ...history.state, catalogue });
  }
}

function applyAll(recipesArr) {
  dismissSuggestions();
  syncControls();
  rememberFilters();
  const t0 = performance.now();
  const filtered = runFilterPipeline(recipesArr, state.query, state.selected, state.maxMinutes);
  const elapsed = performance.now() - t0;

  if (perfEl) perfEl.textContent = elapsed < 0.01 ? "< 0,01 ms" : elapsed.toFixed(2).replace(".", ",") + " ms";
  updateSearchStatus();
  highlightMenu();
  render(filtered);

  const facets = collectFacets(filtered);
  renderQuickPantry(facets.ingredients);
  for (const type of facetTypes) renderFacetList(type, facets[type]);

  const empty = filtered.length === 0;
  emptyEl.hidden = !empty;
  if (empty) {
    renderEmptyState();
  } else {
    emptyEl.innerHTML = "";
  }

  renderActiveTags();
}

// Optional scripts can fail independently. Retrying one must not reload
// the catalogue or discard checked steps and groceries.
function loadOptional(src, label, enable) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "recovery-btn";
  button.addEventListener("click", load);

  function load() {
    if (button.hasAttribute("aria-disabled")) return;
    button.setAttribute("aria-disabled", "true");
    button.textContent = label + " · Chargement…";
    const script = document.createElement("script");
    script.src = src;
    script.onerror = () => {
      script.remove();
      button.removeAttribute("aria-disabled");
      button.textContent = label + " indisponible · Réessayer";
      if (!button.isConnected) document.getElementById("feature-recovery").append(button);
    };
    script.onload = () => {
      const target = enable(document.activeElement === button);
      if (document.activeElement === button) (target || inputEl).focus();
      button.remove();
    };
    document.head.append(script);
  }
  load();
}

// ---- Init ----
function init() {
  // Print styles shorten the page. Return to the same part of the screen
  // after printing or cancelling, including when using the browser shortcut.
  window.addEventListener("beforeprint", () => {
    const top = window.scrollY;
    window.addEventListener("afterprint", () => {
      window.scrollTo({ top, behavior: "instant" });
    }, { once: true });
  });

  const bar = document.querySelector(".controls-bar");
  function measureControls() {
    // Wrapping filters and the timer can otherwise cover most of a recipe.
    const height = bar.offsetHeight;
    const oversized = height > window.innerHeight / 3;
    bar.classList.toggle("is-tall", oversized);
    document.documentElement.style.setProperty("--controls-height", oversized ? "0px" : (height + 8) + "px");
  }
  if (bar && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(measureControls).observe(bar);
    window.addEventListener("resize", measureControls);
  }

  // Prebuild search blobs and permanent facet label index
  recipes.forEach(getBlob);
  const allFacets = collectFacets(recipes);
  for (const type of facetTypes) {
    FACET_LABELS[type] = new Map(allFacets[type]);
  }

  restoreFilters();
  window.addEventListener("pagehide", () => {
    if (linkTimer !== undefined) syncComparisonLink();
  });
  window.addEventListener("pageshow", () => setTimeout(syncControls, 0));
  const shared = readComparison(new URLSearchParams(location.search), recipes);
  const notice = document.getElementById("menu-notice");
  notice.textContent = shared.notice;
  notice.hidden = !shared.notice;
  if (shared.notice && !shared.ids.size) {
    // With no surviving choices there is no menu to focus. Explain the
    // broken link before the search field, including on short screens.
    inputEl.form.before(notice);
    inputEl.setAttribute("aria-describedby", notice.id);
  }
  const returning = restoreMenu(state, shared,
    performance.getEntriesByType?.("navigation")[0]?.type === "back_forward" ? history.state?.menuView : null);
  renderComparison();
  applyAll(recipes);
  if (state.compareOpen && !returning) {
    // ResizeObserver first runs after the initial scroll to a shared menu.
    if (bar) measureControls();
    const portions = document.getElementById("portions");
    if (shared.notice) portions.setAttribute("aria-describedby", notice.id + " menu-title");
    portions.focus({ preventScroll: true });
    (shared.notice ? notice : comparePanelEl).scrollIntoView({ block: "start" });
  }

  bindSearch();
  bindQuickPantry();
  bindCardActions();
  bindMenu();
}

function bindSearch() {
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

  durationEl.addEventListener("change", () => {
    state.maxMinutes = Number(durationEl.value);
    applyAll(recipes);
  });

  if (typeof document.getElementById("kitchen").showModal === "function") {
    loadOptional("src/kitchen.js", "Mode cuisine", focused => focused &&
      Array.from(document.querySelectorAll("[data-cook], [data-cook-card]"))
        .find(control => control.getClientRects().length));
    loadOptional("src/engineLab.js", "Labo", () => {
      const button = document.getElementById("search-perf");
      setupEngineLab(button, state, submitQuery);
      button.hidden = false;
      return button;
    });
  }

  // Algorithm switch
  if (implEl) {
    implEl.addEventListener("change", () => {
      SEARCH_IMPL = implEl.value === "loops" ? searchLoops : searchFunctional;
      applyAll(recipes);
    });
  }

  bindFacets(submitQuery);

  // Main search wiring
  if (inputEl) {
    inputEl.addEventListener("input", dismissSuggestions);
    inputEl.addEventListener("input", debounce(submitQuery, 200));

    inputEl.form.addEventListener("submit", event => {
      event.preventDefault();
      submitQuery();
      inputEl.focus();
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
}

function bindFacets(submitQuery) {
  // Only one filter dropdown open at a time; close on outside click or Escape
  const dropdowns = [...document.querySelectorAll(".dropdown")];
  dropdowns.forEach((dropdown) => {
    // Resolve pending typing before the list opens, otherwise the delayed
    // search can replace an option just as a keyboard user moves to it.
    dropdown.querySelector("summary").addEventListener("click", submitQuery);
    dropdown.addEventListener("toggle", () => {
      if (dropdown.open) {
        dropdowns.forEach((other) => {
          if (other !== dropdown) other.removeAttribute("open");
        });
      }
    });

    const ddInput = dropdown.querySelector(".dd-search");
    const ddClear = dropdown.querySelector(".dd-clear");
    dropdown.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !dropdown.contains(event.relatedTarget)) dropdown.open = false;
    });
    dropdown.addEventListener("keydown", (event) => {
      if (!dropdown.open || event.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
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
    if (!e.isComposing && e.key === "Escape") {
      dropdowns.forEach((d) => d.removeAttribute("open"));
    }
  });
}

function bindQuickPantry() {
  if (quickPantryEl) {
    const pantryToggle = document.querySelector(".pantry-toggle");
    pantryToggle.addEventListener("click", () => {
      const expand = pantryToggle.getAttribute("aria-expanded") !== "true";
      pantryToggle.setAttribute("aria-expanded", String(expand));
      pantryToggle.querySelector("span").textContent = expand ? "−" : "+";
    });
    quickPantryEl.addEventListener("focusin", ({ target }) => {
      for (const pill of quickPantryEl.children) pill.tabIndex = pill === target ? 0 : -1;
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    quickPantryEl.addEventListener("keydown", (event) => {
      if (event.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      const { target, key } = event;
      let next;
      if (key === "ArrowUp" || key === "ArrowDown") {
        // Follow the rendered columns after resizing. A collapsed toolbar
        // has only one row, so leave vertical scrolling to the browser.
        if (getComputedStyle(quickPantryEl).display !== "grid") return;
        const pills = Array.from(quickPantryEl.children);
        const columns = pills.findIndex(pill => pill.offsetTop !== pills[0].offsetTop);
        if (columns < 1) return;
        const step = key === "ArrowUp" ? -columns : columns;
        next = pills[(pills.indexOf(target) + step + pills.length) % pills.length];
      }
      if (key === "Home") next = quickPantryEl.firstElementChild;
      if (key === "End") next = quickPantryEl.lastElementChild;
      if (key === "ArrowRight") next = target.nextElementSibling || quickPantryEl.firstElementChild;
      if (key === "ArrowLeft") next = target.previousElementSibling || quickPantryEl.lastElementChild;
      if (!next) return;
      event.preventDefault();
      next.focus();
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
}

function updateCompareButton(button) {
  const selected = state.compareIds.has(Number(button.dataset.compareId));
  const swap = !selected && state.compareIds.size === 3;
  const card = button.closest(".card");
  const title = card.querySelector(".card-title").textContent;
  card.classList.toggle("is-compared", selected);
  button.classList.toggle("is-active", selected);
  button.textContent = swap ? "Remplacer…" : selected ? "✓ Comparer" : "+ Comparer";
  button.setAttribute("aria-label", (swap ? "Remplacer un plat par " : "Comparer · ") + title);
  if (swap) {
    button.setAttribute("aria-haspopup", "dialog");
    button.removeAttribute("aria-pressed");
  } else {
    button.removeAttribute("aria-haspopup");
    button.setAttribute("aria-pressed", String(selected));
  }
}

function refreshFromCard(button) {
  // The toolbar can wrap and the comparison panel grows above the grid.
  const top = button.getBoundingClientRect().top;
  refreshComparison();
  const shift = button.getBoundingClientRect().top - top;
  if (shift) window.scrollBy({ top: shift, behavior: "instant" });
}

function chooseReplacement(button, id) {
  const dialog = document.getElementById("swap-dish");
  const title = button.closest(".card").querySelector(".card-title").textContent;
  dialog.querySelector("#swap-title strong").textContent = title;
  const choices = selectedRecipes(recipes, state.compareIds).map((recipe, index) => {
    const option = document.createElement("button");
    option.type = "button";
    const count = state.completedSteps.get(recipe.id)?.size ?? 0;
    option.innerHTML = `<b>${index + 1}</b><span>${escapeHTML(recipe.name)}
      <small>${stepCount(count, recipeSteps(recipe).length)}</small></span>`;
    option.addEventListener("click", () => {
      dialog.close();
      addToMenu(state, soloSteps, id, recipe.id);
      refreshFromCard(button);
    });
    return option;
  });
  document.getElementById("swap-options").replaceChildren(...choices);
  button.focus({ preventScroll: true });
  dialog.showModal();
  dialog.scrollTop = 0;
}

function bindCardActions() {
  if (cardsEl) {
    cardsEl.addEventListener("click", (e) => {
      const compareBtn = e.target.closest("[data-compare-id]");
      if (compareBtn) {
        const id = Number(compareBtn.getAttribute("data-compare-id"));
        if (state.compareIds.has(id)) {
          clearedMenu = removeRecipe(state, id);
        } else {
          if (state.compareIds.size === 3) return chooseReplacement(compareBtn, id);
          addToMenu(state, soloSteps, id);
        }
        refreshFromCard(compareBtn);
        return;
      }

      const expandBtn = e.target.closest("[data-expand-id]");
      if (expandBtn) {
        const id = Number(expandBtn.getAttribute("data-expand-id"));
        toggleSteps(id);
      }
    });
  }
}

// When a checked row vanishes, put its undo action immediately before
// the next focused checkbox. Shift+Tab reaches it without leaving the aisle.
// Rebuilding the list discards the action along with the old quantity.
function offerPurchaseUndo(input, next) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card-expand-btn shop-undo";
  button.textContent = "Annuler · " + input.nextElementSibling.textContent;
  button.addEventListener("click", () => {
    input.checked = false;
    updatePurchase(input);
    input.focus();
  });
  if (!next) {
    input.closest(".shopping").querySelector("[data-shop-filter]").closest("label").after(button);
    return;
  }
  const group = next.closest(".shopping-group");
  // At an aisle boundary the previous ingredient doesn't belong under
  // the new heading. Keep it between the two groups.
  const entering = !group.contains(input) && group.querySelector("[data-shop]:not(:checked)") === next;
  (entering ? group : next.closest(".shopping-row")).before(button);
}

function updatePurchase(input) {
  const list = input.closest(".shopping");
  list.querySelector(".shop-undo")?.remove();
  if (input.matches("[data-shop-aisles]")) {
    state.byAisle = input.checked;
    const selection = selectedRecipes(recipes, state.compareIds);
    list.querySelector(".shopping-groups").innerHTML = shoppingRows(selection, menuItems(state, selection));
    resetCopy(list);
    return;
  }
  if (input.matches("[data-shop-sources]")) {
    state.showSources = input.checked;
    return;
  }
  if (input.matches("[data-shop-filter]")) {
    state.onlyMissing = input.checked;
    return;
  }
  const { shop } = input.dataset;
  if (shop) {
    if (input.checked) state.checkedItems.add(shop);
    else state.checkedItems.delete(shop);
    state.clearedItems = null;
    if (state.onlyMissing && input.checked) {
      // Follow the next unchecked row when the active one disappears.
      const boxes = Array.from(list.querySelectorAll("[data-shop]"));
      const index = boxes.indexOf(input);
      const next = boxes.slice(index + 1).find(box => !box.checked)
        || boxes.slice(0, index).reverse().find(box => !box.checked);
      offerPurchaseUndo(input, next);
      (next || list.querySelector("[data-shop-filter]")).focus();
    }
    updateShoppingStatus(list);
    return;
  }
}

function togglePurchases(reset) {
  if (state.clearedItems) {
    state.checkedItems = state.clearedItems;
    state.clearedItems = null;
  } else {
    if (!state.checkedItems.size) return;
    state.clearedItems = state.checkedItems;
    state.checkedItems = new Set();
  }
  // Keep the menu, images and focused controls mounted. With hidden
  // purchases the list can grow by several screens beneath the pointer.
  const list = reset.closest(".shopping");
  list.querySelector(".shop-undo")?.remove();
  for (const box of list.querySelectorAll("[data-shop]")) {
    box.checked = state.checkedItems.has(box.dataset.shop);
  }
  updateShoppingStatus(list);
  reset.scrollIntoView({ block: "nearest", behavior: "instant" });
}

function bindMenu() {
  // Both entry points reveal the panel above the grid. Return to the last
  // selected card still visible under the current filters, or to the toolbar.
  function selectedCard(ids = state.compareIds) {
    for (const id of [...ids].reverse()) {
      const button = cardsEl.querySelector(`[data-compare-id="${id}"]`);
      if (button) return button;
    }
  }

  function openComparison() {
    if (clearedMenu) {
      Object.assign(state, clearedMenu, { compareOpen: true });
      refreshComparison(true);
    } else {
      state.compareOpen = true;
      renderComparison();
    }
    document.getElementById("portions").focus({ preventScroll: true });
    comparePanelEl.scrollIntoView({ block: "start" });
  }

  function closeComparison() {
    state.compareOpen = false;
    renderComparison();
    const target = selectedCard() || compareToggleBtn;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  }

  compareToggleBtn.addEventListener("click", () => {
    if (state.compareOpen) closeComparison();
    else openComparison();
  });
  compareDockOpenBtn.addEventListener("click", openComparison);

  compareDockClearBtn.addEventListener("click", () => {
    if (clearedMenu) {
      const target = selectedCard(clearedMenu.compareIds) || inputEl;
      clearedMenu = null;
      compareDockEl.hidden = true;
      target.focus();
      return;
    }
    clearedMenu = clearMenu(state);
    refreshComparison();
    compareDockOpenBtn.focus();
  });

  if (comparePanelEl) {
    comparePanelEl.addEventListener("error", event => {
      if (event.target.matches(".compare-thumb") && !tryAlternatePhoto(event.target)) event.target.remove();
    }, true);
    comparePanelEl.addEventListener("keydown", event => {
      if (event.key === "Escape" && event.target.tagName !== "SELECT") {
        event.preventDefault();
        closeComparison();
      }
    });
    comparePanelEl.addEventListener("toggle", (event) => {
      if (!event.target.open && event.target.matches(".shopping, .menu-share")) resetCopy(event.target);
      if (event.target.matches(".shopping")) {
        state.shoppingOpen = event.target.open;
        rememberMenuView();
      }
    }, true);
    comparePanelEl.addEventListener("change", (event) => {
      if (event.target.matches("[data-step]")) {
        const input = event.target;
        const id = Number(input.dataset.recipe);
        const index = Number(input.dataset.step);
        markStep(id, index, input.checked);
        return;
      }
      if (event.target.closest(".shopping")) {
        updatePurchase(event.target);
        return;
      }
      if (event.target.id !== "portions") return;
      state.clearedItems = null;
      state.portions = Number(event.target.value);
      syncComparisonLink(true);
      const selection = selectedRecipes(recipes, state.compareIds);
      renderAmounts(selection, menuItems(state, selection));
    });
    comparePanelEl.addEventListener("click", (e) => {
      // A quick close and reopen can produce a single open toggle event.
      const summary = e.target.closest(".shopping > summary, .menu-share > summary");
      if (summary) {
        resetCopy(summary.parentElement);
        return;
      }
      if (e.target.closest("[data-menu-print]")) {
        comparePanelEl.classList.add("print-recipes");
        window.addEventListener("afterprint", () => {
          comparePanelEl.classList.remove("print-recipes");
        }, { once: true });
        window.print();
        return;
      }
      if (e.target.closest("[data-shop-print]")) {
        comparePanelEl.classList.remove("print-recipes");
        window.print();
        return;
      }
      const menuCopy = e.target.closest("[data-menu-copy]");
      if (menuCopy) {
        copyMenuText(menuCopy, document.getElementById("menu-link").value, "Lien copié.");
        return;
      }
      const exportButton = e.target.closest("[data-shop-copy], [data-shop-save]");
      if (exportButton) {
        exportShoppingNote(exportButton);
        return;
      }
      const reset = e.target.closest("[data-shop-reset]");
      if (reset) {
        togglePurchases(reset);
        return;
      }
      const first = e.target.closest("[data-menu-first]");
      if (first) {
        const id = Number(first.dataset.menuFirst);
        state.compareIds = new Set([id, ...state.compareIds]);
        refreshComparison(true);
        const heading = document.getElementById("dish-" + id);
        heading.focus({ preventScroll: true });
        heading.closest(".compare-col").scrollIntoView({ block: "start" });
        return;
      }
      const jump = e.target.closest("[data-menu-jump]");
      if (jump) {
        const target = document.getElementById(jump.dataset.menuJump);
        target.focus({ preventScroll: true });
        (target.closest(".compare-col") || comparePanelEl).scrollIntoView({ block: "start" });
        return;
      }
      const closeBtn = e.target.closest('[data-compare-action="close"]');
      if (closeBtn) {
        closeComparison();
        return;
      }
      const remBtn = e.target.closest("[data-compare-remove]");
      if (remBtn) {
        const id = Number(remBtn.getAttribute("data-compare-remove"));
        const index = [...state.compareIds].indexOf(id);
        clearedMenu = removeRecipe(state, id);
        refreshComparison();
        const remaining = comparePanelEl.querySelectorAll("[data-compare-remove]");
        const next = remaining[index] || remaining[index - 1]
          || cardsEl.querySelector(`[data-compare-id="${id}"]`) || inputEl;
        next?.focus();
        return;
      }
      const expBtn = e.target.closest("[data-compare-expand]");
      if (expBtn) {
        const id = Number(expBtn.getAttribute("data-compare-expand"));
        toggleSteps(id);
        expBtn.focus();
      }
    });
  }
}
