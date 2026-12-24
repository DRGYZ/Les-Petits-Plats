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

  // One visual timer follows the cook between dishes. Use a deadline so
  // a background tab never has to replay missed one-second updates.
  const timer = dialog.querySelector("#step-timer");
  const choices = timer.querySelector("#timer-choices");
  const active = timer.querySelector("#timer-active");
  const clock = timer.querySelector('[role="timer"]');
  const stop = timer.querySelector("#timer-stop");
  const extend = timer.querySelector("#timer-extend");
  const status = dialog.querySelector("#timer-status");
  let interval;
  const returnToStep = timer.querySelector("#timer-return");
  const resumeTimer = document.getElementById("timer-resume");
  const remaining = resumeTimer.querySelector("strong");
  const alert = document.getElementById("timer-alert");
  let timedStep;
  let openedFromTimer = false;

  function setTimerTitle(message) {
    timerTitle = message ? message + " · Les Petits Plats" : pageTitle;
    if (!printing) document.title = timerTitle;
  }

  // Background intervals can be suspended. Catch up before the first
  // interaction on return, including a visit restored by Back.
  function refreshTimer() {
    if (!document.hidden) timedStep?.tick?.();
  }
  document.addEventListener("visibilitychange", refreshTimer);
  window.addEventListener("pageshow", refreshTimer);

  function resetTimer() {
    clearInterval(interval);
    if (timedStep) setTimerTitle("");
    timedStep = null;
    resumeTimer.hidden = true;
    alert.textContent = "";
    status.textContent = "";
    timer.hidden = true;
  }

  function showTimer() {
    if (timedStep) {
      const hadFocus = document.activeElement === returnToStep;
      returnToStep.hidden = timedStep.id === dish.id && timedStep.index === index;
      if (returnToStep.hidden && hadFocus) {
        dialog.querySelector("#step-position").focus();
      }
      return;
    }
    const options = stepTimers(dish.steps[index]);
    timer.hidden = !options.length;
    active.hidden = true;
    choices.hidden = false;
    const changingChoice = choices.contains(document.activeElement);
    choices.replaceChildren(...options.map(option => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Minuter " + option.minutes + " min";
      button.addEventListener("click", () => {
        timedStep = { id: dish.id, name: dish.name, index, started: Date.now() };
        startTimer(option);
      });
      return button;
    }));
    if (changingChoice) dialog.querySelector("#step-position").focus();
  }

  // A range has a single start time, even while the cook is viewing
  // another dish or the browser has suspended the tab.
  function startTimer({ minutes, maximum }) {
    clearInterval(interval);
    const { name, index: step, started } = timedStep;
    const label = name + " · étape " + (step + 1) + " · " + minutes + " min";
    const deadline = started + minutes * 60000;
    const limit = maximum ? started + maximum * 60000 : deadline;
    let finished = false;
    status.textContent = "";
    extend.hidden = true;
    timedStep.maximum = maximum;
    const finish = new Date(deadline).toLocaleTimeString("fr-FR");
    setTimerTitle("Fin à " + finish);
    timer.querySelector("#timer-label").textContent = label + " · fin à " + finish;
    resumeTimer.querySelector("span").textContent = " · Revoir " + label;
    resumeTimer.hidden = false;
    alert.textContent = "";
    choices.hidden = true;
    active.hidden = false;
    stop.textContent = "Arrêter";
    stop.setAttribute("aria-label", "Arrêter le minuteur");
    timedStep.tick = tick;
    showTimer();
    function tick() {
      const now = Date.now();
      const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
      const time = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
      if (clock.textContent !== time) {
        clock.textContent = time;
        remaining.textContent = seconds ? time : "écoulé";
      }
      if (!seconds && !finished) {
        finished = true;
        setTimerTitle("Temps écoulé");
        status.textContent = "Temps écoulé · " + label;
        if (!dialog.open) alert.textContent = status.textContent;
        stop.textContent = "Terminer";
        stop.setAttribute("aria-label", "Terminer le minuteur");
        if (now < limit) {
          extend.textContent = "Poursuivre jusqu’à " + maximum + " min au total";
          extend.hidden = false;
        }
      }
      if (now >= limit) {
        clearInterval(interval);
        timedStep.tick = null;
        if (document.activeElement === extend) stop.focus();
        extend.hidden = true;
      }
    }
    interval = setInterval(tick, 1000);
    tick();
    stop.focus();
  }

  extend.addEventListener("click", () => {
    refreshTimer();
    if (!extend.hidden) startTimer({ minutes: timedStep.maximum });
  });

  stop.addEventListener("click", () => {
    resetTimer();
    showTimer();
    (choices.firstElementChild ?? done).focus();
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

    const alternatives = dish.inMenu ? selectedRecipes(recipes, state.compareIds).filter(item => item.id !== id) : [];
    others.hidden = !alternatives.length;
    others.querySelector("div").replaceChildren(...alternatives.map(item => {
      const button = document.createElement("button");
      button.type = "button";
      const progress = document.createElement("span");
      progress.textContent = stepCount(state.completedSteps.get(item.id)?.size ?? 0, recipeSteps(item).length);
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
