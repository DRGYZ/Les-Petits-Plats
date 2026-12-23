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
  const servingsByDish = new Map();
  let dish;
  let index = 0;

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
    dialog.querySelector("#instruction").textContent = dish.steps[index];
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
    dish = null;
    dialog.querySelector("#dish-amounts").replaceChildren();
  });

  document.addEventListener("click", event => {
    const opener = event.target.closest("[data-cook], [data-cook-card]");
    if (!opener) return;
    showAmounts(Number(opener.dataset.cook || opener.dataset.cookCard));
    dialog.querySelector("#dish-name").textContent = dish.name;
    dialog.querySelector("details").open = false;
    portions.parentElement.hidden = dish.inMenu;
    if (!dish.inMenu) portions.innerHTML = portionOptions(dish.portions);
    showStep(Math.max(0, dish.steps.findIndex((_, i) => !dish.completed.has(i))));
    opener.focus({ preventScroll: true });
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  document.documentElement.classList.add("kitchen-ready");
})();
