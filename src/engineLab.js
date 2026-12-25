// Shared filters, warmed index and alternating order keep the two paths comparable.
// One batch per frame leaves time for input and lets closing the dialog cancel work.
function setupEngineLab(trigger, state, submitQuery) {
  const dialog = document.getElementById("engine-lab");
  const repeat = document.getElementById("lab-repeat");
  const status = document.getElementById("lab-status");
  const outputs = ["functional", "loops"].map(id => document.getElementById("lab-" + id));
  const engines = [searchFunctional, searchLoops];
  // Read the implementations used by this page, including local changes.
  const source = dialog.querySelectorAll("#lab-source code");
  engines.forEach((engine, i) => { source[i].textContent = engine.toString(); });

  function describePath(query, resultCount) {
    // Count outside the timed batches, using the same index and duration test.
    const matches = searchFunctional(recipes, query);
    const stages = [["Catalogue", recipes.length], ["Texte", matches.length]];
    if (state.maxMinutes) {
      stages.push([state.maxMinutes + " min max.", matches.filter(r => matchesTime(r, state.maxMinutes)).length]);
    }
    if (Object.values(state.selected).some(tags => tags.size)) stages.push(["Filtres", resultCount]);
    const path = document.getElementById("lab-path");
    path.replaceChildren(...stages.map(([label, count]) => {
      const row = document.createElement("li");
      const value = document.createElement("strong");
      value.textContent = count;
      row.append(label, value);
      return row;
    }));
  }

  const measurements = dialog.querySelector("#lab-samples");
  const rows = measurements.querySelector("tbody");
  const formatTime = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

  // Preserve the order of the eight pairs. Sorting for the median must
  // never turn two unrelated samples into a single comparison.
  function showSamples(samples) {
    const longest = Math.max(...samples.flat());
    rows.replaceChildren(...samples[0].map((_, round) => {
      const row = document.createElement("tr");
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.textContent = round + 1;
      row.append(heading);
      samples.forEach((values, engine) => {
        const cell = row.insertCell();
        const value = values[round];
        cell.textContent = value ? formatTime.format(value) : "—";
        cell.style.setProperty("--duration", (longest ? 100 * value / longest : 0) + "%");
        if (engine === round % 2) {
          const order = document.createElement("span");
          order.className = "sr-only";
          order.textContent = " · testé en premier";
          cell.append(order);
        }
      });
      return row;
    }));
    measurements.hidden = false;
  }

  const rounds = 8;
  let frame;

  function measure() {
    cancelAnimationFrame(frame);
    measurements.hidden = true;
    measurements.open = false;
    rows.replaceChildren();
    const example = state.query.trim().length < 3 || !tokenize(state.query).length;
    const query = example ? "coco" : state.query.trim();
    // Bound the repeated work for unusually long pasted searches.
    const repetitions = Math.max(1, Math.min(100, Math.floor(10000 / query.length)));
    document.getElementById("lab-method").textContent =
      `Temps médian par recherche sur ${rounds} séries de ${repetitions} essai${repetitions > 1 ? "s" : ""}, filtres inclus, hors affichage. ` +
      "Les résultats dépendent du navigateur et de la charge de l’appareil.";
    document.getElementById("lab-query").textContent =
      (example ? "Exemple" : "Votre recherche") + " « " + queryLabel(query) + " » avec les filtres actuels.";
    repeat.disabled = false;
    const run = engine => runFilterPipeline(recipes, query, state.selected, state.maxMinutes, engine);
    const [first, second] = engines.map(run);
    describePath(query, first.length);
    for (const output of outputs) output.textContent = "—";
    if (first.length !== second.length || first.some((recipe, i) => recipe.id !== second[i].id)) {
      status.textContent = "Les moteurs donnent des résultats différents. Mesure interrompue.";
      return;
    }
    const samples = [[], []];
    let batch = 0;
    status.textContent = "Mesure en cours…";
    repeat.disabled = true;

    function step() {
      if (!dialog.open) return;
      const round = Math.floor(batch / 2);
      const index = (round + batch) % 2;
      const start = performance.now();
      for (let i = 0; i < repetitions; i++) run(engines[index]);
      samples[index].push((performance.now() - start) * 1000 / repetitions);
      if (++batch < rounds * 2) {
        frame = requestAnimationFrame(step);
        return;
      }
      showSamples(samples);
      samples.forEach((values, i) => {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = rounds / 2;
        const median = (sorted[mid - 1] + sorted[mid]) / 2;
        outputs[i].textContent = median ? formatTime.format(median) + " µs" : "Non mesurable";
      });
      status.textContent = first.length === 0 ? "Aucune recette pour les deux moteurs."
        : first.length === 1 ? "Même recette pour les deux moteurs."
        : `${first.length} recettes identiques, dans le même ordre.`;
      repeat.disabled = false;
    }
    frame = requestAnimationFrame(step);
  }

  trigger.addEventListener("click", () => {
    submitQuery();
    // A pointer click in WebKit does not always focus the opener.
    trigger.focus({ preventScroll: true });
    dialog.showModal();
    measure();
  });
  repeat.addEventListener("click", measure);
  dialog.addEventListener("close", () => {
    if (!dialog.open) cancelAnimationFrame(frame);
  });
}
