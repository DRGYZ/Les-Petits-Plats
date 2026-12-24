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
  const pageTitle = document.title;
  let timerTitle = pageTitle;
  let printing = false;
  const sheet = document.getElementById("kitchen-sheet");
  dialog.querySelector("#print-dish").addEventListener("click", () => window.print());
  window.addEventListener("beforeprint", () => {
    printing = true;
    document.title = pageTitle;
    if (!dialog.open || !dish) return;
    sheet.innerHTML = kitchenSheet(dish);
    sheet.classList.add("print-recipes");
  });
  function clearSheet() {
    printing = false;
    sheet.classList.remove("print-recipes");
    document.title = timerTitle;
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
    dialog.querySelector("#instruction").innerHTML = stepMarkup(dish.steps[index]);
  });

  function showProgress() {
    const { completed, steps } = dish;
    const label = stepCount(completed.size, steps.length);
    if (progress.textContent !== label) progress.textContent = label;
    for (const [i, button] of Array.from(track.children).entries()) {
      button.classList.toggle("checked", completed.has(i));
      button.setAttribute("aria-label", "Étape " + (i + 1) + (completed.has(i) ? " · terminée" : ""));
      button.setAttribute("aria-current", i === index ? "step" : "false");
      button.tabIndex = i === index ? 0 : -1;
    }
    const missed = steps.findIndex((_, i) => i < index && !completed.has(i));
    resume.hidden = missed < 0;
    if (!resume.hidden) resume.textContent = "Reprendre à l’étape " + (missed + 1);
  }

  // One interval drives the whole kitchen. Keep controls stable between
  // ticks so a finished dish never steals focus from another one.
  const timers = new Map();
  const timer = dialog.querySelector("#step-timer");
  const choices = timer.querySelector("#timer-choices");
  const active = timer.querySelector("#timer-active");
  const clock = timer.querySelector('[role="timer"]');
  const stop = timer.querySelector("#timer-stop");
  const undoStop = timer.querySelector("#timer-undo");
  let stopped;
  const extend = timer.querySelector("#timer-extend");
  const status = dialog.querySelector("#timer-status");
  let interval;
  const returnToStep = timer.querySelector("#timer-return");
  const resumeTimer = document.getElementById("timer-resume");
  const remaining = resumeTimer.querySelector("strong");
  const alert = document.getElementById("timer-alert");
  let timedStep;
  let openedFromTimer = false;

  const otherTimers = timer.querySelector("#timer-others");
  const announcements = timer.querySelector("#timer-updates");
  const timerLabel = timer.querySelector("#timer-label");

  function updateText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }

  function timersByDeadline() {
    return [...timers.values()].sort((a, b) => a.deadline - b.deadline);
  }

  function tick() {
    const now = Date.now();
    const ordered = timersByDeadline();
    const first = ordered[0];
    const finished = [];
    let running = false;
    for (const entry of timers.values()) {
      const reading = timerReading(entry, now);
      const { time, canExtend } = reading;
      const text = reading.finished ? "écoulé" : time;
      if (reading.finished) finished.push(entry);
      if (now < entry.limit) running = true;
      if (entry !== timedStep) {
        updateText(entry.shortcut.querySelector("strong"), text);
        continue;
      }
      updateText(clock, time);
      updateText(status, reading.finished ? "Temps écoulé · " + entry.label : "");
      const action = reading.finished ? "Terminer" : "Arrêter";
      updateText(stop, action);
      const name = action + " le minuteur" + (timers.size > 1 ? " · " + entry.name : "");
      if (stop.getAttribute("aria-label") !== name) stop.setAttribute("aria-label", name);
      if (canExtend) updateText(extend, "Poursuivre jusqu’à " + entry.maximum + " min au total");
      if (!canExtend && document.activeElement === extend) stop.focus();
      extend.hidden = !canExtend;
    }
    const message = entries => entries.map(entry => "Temps écoulé · " + entry.label).join(". ");
    updateText(announcements, message(finished.filter(entry => entry !== timedStep)));
    updateText(alert, dialog.open ? "" : message(finished));
    if (first) {
      // The button always opens the first unacknowledged alarm. Keep
      // the next cooking deadline visible while that alarm is waiting.
      const following = finished.length ? ordered[finished.length] : null;
      const count = timers.size > 1 ? finished.length + "/" + timers.size + " " : "";
      const elapsed = count + (finished.length > 1 ? "écoulés" : "écoulé");
      const label = timers.size === 1 ? "Minuteur" : "Minuteurs (" + timers.size + ")";
      updateText(resumeTimer.querySelector("b"), following ? elapsed + " · puis" : label);
      updateText(remaining, following ? timerReading(following, now).time
        : finished.length ? elapsed : timerReading(first, now).time);
      updateText(resumeTimer.querySelector("span"), (following ? " · " + following.name + " · Revoir le minuteur de " : " · Revoir ") + first.label);
    }
    const title = finished.length ? "Temps écoulé" : first && "Fin à " + first.finish;
    timerTitle = title ? title + " · Les Petits Plats" : pageTitle;
    if (!printing && document.title !== timerTitle) document.title = timerTitle;
    if (!running) {
      clearInterval(interval);
      interval = undefined;
    }
  }

  function refreshTimer() {
    if (!document.hidden && timers.size) tick();
  }
  document.addEventListener("visibilitychange", refreshTimer);
  window.addEventListener("pageshow", refreshTimer);

  function showTimer(preferredId) {
    const current = timers.get(dish.id);
    timedStep = current ?? timers.get(preferredId) ?? timersByDeadline()[0];
    const options = current ? [] : stepTimers(dish.steps[index]);
    if (!timedStep) status.textContent = "";
    const changingChoice = choices.contains(document.activeElement);
    const returning = document.activeElement === returnToStep;
    timer.hidden = !timedStep && !options.length && !stopped;
    undoStop.hidden = !stopped;
    active.hidden = !timedStep;
    resumeTimer.hidden = !timedStep;
    choices.hidden = !options.length;
    choices.replaceChildren(...options.map(option => {
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = timers.size >= 3;
      button.textContent = "Minuter " + option.minutes + " min";
      button.addEventListener("click", () => {
        // The cook may remove this dish from the menu while it cooks.
        // Keep the batch size when returning to the standalone recipe.
        servingsByDish.set(dish.id, dish.portions);
        startTimer({ id: dish.id, name: dish.name, index, started: Date.now() }, option);
      });
      return button;
    }));
    if (timedStep) {
      returnToStep.hidden = timedStep === current && timedStep.index === index;
      timerLabel.textContent = timedStep.label + " · fin à " + timedStep.finish;
    }
    const shortcuts = [...timers.values()].filter(item => item !== timedStep).map(item => item.shortcut);
    // Left and Right also work while a shortcut is focused. Do not
    // detach that button just because the instruction changed.
    if (shortcuts.length !== otherTimers.childElementCount ||
        shortcuts.some((button, i) => button !== otherTimers.children[i])) {
      otherTimers.replaceChildren(...shortcuts);
    }
    if (changingChoice || (returning && returnToStep.hidden)) dialog.querySelector("#step-position").focus();
    tick();
  }

  function startTimer(entry, { minutes, maximum }) {
    const { id, name, index: step, started } = entry;
    const deadline = started + minutes * 60000;
    const label = name + " · étape " + (step + 1) + " · " + minutes + " min";
    const shortcut = document.createElement("button");
    shortcut.type = "button";
    shortcut.append(name, document.createElement("strong"));
    shortcut.addEventListener("click", () => switchDish(id, step));
    timers.set(id, {
      id, name, index: step, started, deadline, label, maximum, shortcut,
      limit: maximum ? started + maximum * 60000 : deadline,
      finish: new Date(deadline).toLocaleTimeString("fr-FR"),
    });
    activateTimer(id);
  }

  function activateTimer(id) {
    stopped = undefined;
    interval ??= setInterval(tick, 1000);
    showTimer(id);
    (timedStep.id === id ? stop : timers.get(id).shortcut).focus();
  }

  extend.addEventListener("click", () => {
    refreshTimer();
    if (!extend.hidden) startTimer(timedStep, { minutes: timedStep.maximum });
  });

  stop.addEventListener("click", () => {
    stopped = Date.now() < timedStep.limit ? timedStep : undefined;
    if (stopped) undoStop.textContent = "Annuler l’arrêt · " + stopped.name + " · fin à " + stopped.finish;
    timers.delete(timedStep.id);
    showTimer();
    (stopped ? undoStop : choices.firstElementChild ?? done).focus();
  });

  // Restore the original deadline, including any elapsed time and range.
  undoStop.addEventListener("click", () => {
    if (!stopped) return;
    timers.set(stopped.id, stopped);
    activateTimer(stopped.id);
  });

  function showStep(position) {
    if (position < 0 || position >= dish.steps.length) return;
    index = position;
    const heading = dialog.querySelector("#step-position");
    heading.textContent = `Étape ${index + 1} sur ${dish.steps.length}`;
    dialog.querySelector("#instruction").innerHTML = stepMarkup(dish.steps[index]);
    showTimer();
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
    const onTrack = track.contains(event.target);
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showStep(index + (event.key === "ArrowRight" ? 1 : -1));
    } else if (onTrack && (event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      showStep(event.key === "Home" ? 0 : dish.steps.length - 1);
    } else return;
    if (onTrack) track.children[index].focus();
  });
  done.addEventListener("change", () => {
    dish.completed = markStep(dish.id, index, done.checked);
    showProgress();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    clearSheet();
    // The timer shortcut can disappear when its own dialog stops the timer.
    if (openedFromTimer && !timedStep &&
        (document.activeElement === document.body || dialog.contains(document.activeElement))) {
      document.getElementById("duration").focus();
    }
    dish = null;
    stopped = undefined;
    positions.clear();
    dialog.querySelector("#dish-amounts").replaceChildren();
  });

  function switchDish(id, position) {
    positions.set(dish.id, index);
    if (position !== undefined) positions.set(id, position);
    showDish(id);
    dialog.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  returnToStep.addEventListener("click", () => switchDish(timedStep.id, timedStep.index));

  function showDish(id) {
    showAmounts(id);
    heading.textContent = dish.name;
    dialog.querySelector("details").open = false;
    portions.parentElement.hidden = dish.inMenu;
    if (!dish.inMenu) portions.innerHTML = portionOptions(dish.portions);
    // Retain every step button while checking items or moving with arrows.
    track.replaceChildren(...dish.steps.map((_, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = i + 1;
      button.addEventListener("click", () => showStep(i));
      return button;
    }));
    const firstPending = dish.steps.findIndex((_, i) => !dish.completed.has(i));
    showStep(positions.get(id) ?? Math.max(0, firstPending));

    // A timer can interrupt a standalone dish, or lead outside the menu.
    // Keep a way back to every recipe visited in this kitchen session.
    const alternatives = new Set(dish.inMenu ? state.compareIds : []);
    alternatives.delete(id);
    const menuCount = alternatives.size;
    for (const visited of positions.keys()) {
      if (visited !== id) alternatives.add(visited);
    }
    others.hidden = !alternatives.size;
    others.querySelector("h3").textContent = alternatives.size === menuCount
      ? "Continuer le menu" : "Passer à une autre recette";
    others.querySelector("div").replaceChildren(...selectedRecipes(recipes, alternatives).map(item => {
      const button = document.createElement("button");
      button.type = "button";
      const progress = document.createElement("span");
      const steps = completedStepsFor(item.id);
      const position = positions.get(item.id);
      progress.textContent = (position === undefined ? "" : "Étape " + (position + 1) + " · ")
        + stepCount(steps.size, recipeSteps(item).length);
      button.append(item.name, progress);
      button.addEventListener("click", () => switchDish(item.id));
      return button;
    }));
  }

  document.addEventListener("click", event => {
    const opener = event.target.closest("[data-cook], [data-cook-card], #timer-resume");
    if (!opener) return;
    refreshTimer();
    positions.clear();
    openedFromTimer = opener === resumeTimer;
    if (openedFromTimer) timedStep = timersByDeadline()[0];
    if (openedFromTimer && !timedStep) return;
    if (openedFromTimer) positions.set(timedStep.id, timedStep.index);
    showDish(openedFromTimer ? timedStep.id : Number(opener.dataset.cook || opener.dataset.cookCard));
    opener.focus({ preventScroll: true });
    dialog.showModal();
    dialog.scrollTop = 0;
    if (openedFromTimer) dialog.querySelector("#step-position").focus();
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
