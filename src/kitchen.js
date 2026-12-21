// Keep the menu checklist as the single source of truth for progress.
(() => {
  const dialog = document.getElementById("kitchen");
  if (!dialog.showModal) return;

  const previous = dialog.querySelector("#previous-step");
  const next = dialog.querySelector("#next-step");
  const done = dialog.querySelector("#step-done");
  let boxes = [];
  let index = 0;

  function showStep(position) {
    if (position < 0 || position >= boxes.length) return;
    index = position;
    const box = boxes[index];
    const heading = dialog.querySelector("#step-position");
    heading.textContent = `Étape ${index + 1} sur ${boxes.length}`;
    dialog.querySelector("#instruction").textContent = box.labels[0].textContent.trim();
    done.checked = box.checked;
    previous.setAttribute("aria-disabled", String(!index));
    next.setAttribute("aria-disabled", String(index === boxes.length - 1));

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

  previous.addEventListener("click", () => showStep(index - 1));
  next.addEventListener("click", () => showStep(index + 1));
  dialog.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showStep(index + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  done.addEventListener("change", () => {
    boxes[index].checked = done.checked;
    boxes[index].dispatchEvent(new Event("change", { bubbles: true }));
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    boxes = [];
    dialog.querySelector("#dish-amounts").replaceChildren();
  });

  document.getElementById("compare-panel").addEventListener("click", event => {
    const opener = event.target.closest("[data-cook]");
    if (!opener) return;
    const dish = opener.closest(".compare-col");
    boxes = [...dish.querySelectorAll("[data-step]")];
    dialog.querySelector("#dish-name").textContent = dish.querySelector("h3").textContent;
    const servings = dish.querySelector(".compare-servings").textContent;
    dialog.querySelector("summary").textContent = "Ingrédients · " + servings;
    dialog.querySelector("details").open = false;
    const ingredients = dish.querySelectorAll(".compare-ings, .preparation p, .planning-note");
    dialog.querySelector("#dish-amounts").replaceChildren(...Array.from(ingredients, el => el.cloneNode(true)));
    showStep(Math.max(0, boxes.findIndex(box => !box.checked)));
    opener.focus({ preventScroll: true });
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  document.documentElement.classList.add("kitchen-ready");
})();
