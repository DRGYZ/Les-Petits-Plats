(() => {
  const dialog = document.getElementById("kitchen");
  if (!dialog.showModal) return;

  const previous = dialog.querySelector("#previous-step");
  const next = dialog.querySelector("#next-step");
  const done = dialog.querySelector("#step-done");
  const progress = dialog.querySelector("#kitchen-progress");
  const track = dialog.querySelector("#step-track");
  const resume = dialog.querySelector("#resume-step");
  const portions = dialog.querySelector("#solo-portions");
  const others = dialog.querySelector("#other-dishes");
  const heading = dialog.querySelector("#dish-name");
  const positions = new Map();
  const servingsByDish = new Map();
  let dish;
  let index = 0;

  // Native printing and the button both use the current dish, even when
  // a different menu or its shopping list is open behind the dialog.
  const sheet = document.getElementById("kitchen-sheet");
  dialog.querySelector("#print-dish").addEventListener("click", () => window.print());
  window.addEventListener("beforeprint", () => {
    if (!dialog.open || !dish) return;
    sheet.innerHTML = kitchenSheet(dish);
    sheet.classList.add("print-recipes");
  });
  function clearSheet() {
    sheet.classList.remove("print-recipes");
    sheet.replaceChildren();
  }
  window.addEventListener("afterprint", clearSheet);

  function showAmounts(id) {
    dish = cookingRecipe(id, servingsByDish.get(id));
    dialog.querySelector("summary").textContent = `Ingrédients · Pour ${dish.portions} pers.`;
    dialog.querySelector("#dish-amounts").innerHTML = dish.amounts;
  }

  portions.addEventListener("change", () => {
    servingsByDish.set(dish.id, Number(portions.value));
    showAmounts(dish.id);
  });

  function showProgress() {
    const { completed, steps } = dish;
    const label = stepCount(completed.size, steps.length);
    if (progress.textContent !== label) progress.textContent = label;
    track.replaceChildren(...steps.map((_, i) => {
      const segment = document.createElement("span");
      if (completed.has(i)) segment.className = "checked";
      return segment;
    }));
    const missed = steps.findIndex((_, i) => i < index && !completed.has(i));
    resume.hidden = missed < 0;
    if (!resume.hidden) resume.textContent = "Reprendre à l’étape " + (missed + 1);
  }

  function showStep(position) {
    if (position < 0 || position >= dish.steps.length) return;
    index = position;
    const heading = dialog.querySelector("#step-position");
    heading.textContent = `Étape ${index + 1} sur ${dish.steps.length}`;
    dialog.querySelector("#instruction").innerHTML = stepMarkup(dish.steps[index]);
    done.checked = dish.completed.has(index);
    showProgress();
    previous.setAttribute("aria-disabled", String(!index));
    next.setAttribute("aria-disabled", String(index === dish.steps.length - 1));

    // On short screens the controls can be a full screen below the text.
    // Keep focus on the control when both it and the new step fit.
    if (!dialog.open) return;
    if (heading.getBoundingClientRect().top < dialog.getBoundingClientRect().top) {
      heading.scrollIntoView({ block: "start" });
    }
    const focus = document.activeElement.getBoundingClientRect();
    const bounds = dialog.getBoundingClientRect();
    if (focus.top < bounds.top || focus.bottom > bounds.bottom) heading.focus({ preventScroll: true });
  }

  resume.addEventListener("click", () => {
    showStep(dish.steps.findIndex((_, i) => !dish.completed.has(i)));
    dialog.querySelector("#step-position").focus();
  });
  previous.addEventListener("click", () => showStep(index - 1));
  next.addEventListener("click", () => showStep(index + 1));
  dialog.addEventListener("keydown", event => {
    if (event.target === portions) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showStep(index + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  done.addEventListener("change", () => {
    dish.completed = markStep(dish.id, index, done.checked);
    showProgress();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    clearSheet();
    dish = null;
    positions.clear();
    dialog.querySelector("#dish-amounts").replaceChildren();
  });

  function showDish(id) {
    showAmounts(id);
    heading.textContent = dish.name;
    dialog.querySelector("details").open = false;
    portions.parentElement.hidden = dish.inMenu;
    if (!dish.inMenu) portions.innerHTML = portionOptions(dish.portions);
    const firstPending = dish.steps.findIndex((_, i) => !dish.completed.has(i));
    showStep(positions.get(id) ?? Math.max(0, firstPending));

    const alternatives = dish.inMenu ? selectedRecipes(recipes, state.compareIds).filter(item => item.id !== id) : [];
    others.hidden = !alternatives.length;
    others.querySelector("div").replaceChildren(...alternatives.map(item => {
      const button = document.createElement("button");
      button.type = "button";
      const progress = document.createElement("span");
      progress.textContent = stepCount(state.completedSteps.get(item.id)?.size ?? 0, recipeSteps(item).length);
      button.append(item.name, progress);
      button.addEventListener("click", () => {
        positions.set(dish.id, index);
        showDish(item.id);
        dialog.scrollTop = 0;
        heading.focus({ preventScroll: true });
      });
      return button;
    }));
  }

  document.addEventListener("click", event => {
    const opener = event.target.closest("[data-cook], [data-cook-card]");
    if (!opener) return;
    positions.clear();
    showDish(Number(opener.dataset.cook || opener.dataset.cookCard));
    opener.focus({ preventScroll: true });
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  document.documentElement.classList.add("kitchen-ready");

  // A screen request belongs to one visible cooking session. Never
  // reacquire it automatically after the browser or cook turns it off.
  if (!navigator.wakeLock?.request) return;
  const awake = dialog.querySelector("#keep-awake");
  const feedback = dialog.querySelector("#screen-status");
  dialog.querySelector("#kitchen-screen").hidden = false;
  let lock;
  let attempt = 0;

  function stopScreen(message = "") {
    attempt++;
    const active = lock;
    lock = undefined;
    awake.checked = false;
    feedback.textContent = message;
    if (active && !active.released) active.release();
  }

  awake.addEventListener("change", async () => {
    if (!awake.checked) return stopScreen();
    const current = ++attempt;
    feedback.textContent = "Activation en cours…";
    try {
      const granted = await navigator.wakeLock.request("screen");
      if (current !== attempt || !dialog.open || document.hidden) {
        await granted.release();
        return;
      }
      const interrupted = () => stopScreen("La mise en veille est réactivée.");
      if (granted.released) return interrupted();
      lock = granted;
      feedback.textContent = "L’écran restera allumé.";
      granted.addEventListener("release", () => {
        if (lock === granted) interrupted();
      }, { once: true });
    } catch {
      if (current === attempt) stopScreen("Impossible de garder l’écran allumé sur cet appareil.");
    }
  });
  dialog.addEventListener("close", () => stopScreen());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && awake.checked) stopScreen("La mise en veille est réactivée.");
  });
  window.addEventListener("pagehide", () => stopScreen());
})();
