import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { runInContext } from "node:vm";
import { context } from "./tests/load-app.mjs";

const { recipes, searchFunctional, searchLoops, getBlob } = runInContext(
  "({ recipes, searchFunctional, searchLoops, getBlob })", context,
);
const queries = ["crème", "coco", "poulet coco", "coco poulet", "œuf", "introuvable"];
const engines = [searchFunctional, searchLoops];
const rounds = 20;
const repetitions = 200;

recipes.forEach(getBlob);
for (const query of queries) {
  const ids = engine => Array.from(engine(recipes, query), item => item.id);
  assert.deepEqual(ids(searchFunctional), ids(searchLoops), query);
}

function measure(engine) {
  let matches = 0;
  const start = performance.now();
  for (let i = 0; i < repetitions; i++) {
    for (const query of queries) matches += engine(recipes, query).length;
  }
  const elapsed = performance.now() - start;
  return { matches, microseconds: elapsed * 1000 / (repetitions * queries.length) };
}

const samples = new Map(engines.map(engine => [engine, []]));
for (const engine of engines) measure(engine);
for (let round = 0; round < rounds; round++) {
  const order = round % 2 ? [...engines].reverse() : engines;
  const batch = order.map(measure);
  assert.equal(batch[0].matches, batch[1].matches);
  order.forEach((engine, i) => samples.get(engine).push(batch[i].microseconds));
}

console.log(`${process.version} · ${recipes.length} recettes · ${queries.length} requêtes · ${rounds} séries`);
for (const [engine, values] of samples) {
  values.sort((a, b) => a - b);
  const mid = values.length / 2;
  const median = (values[mid - 1] + values[mid]) / 2;
  console.log(`${engine.name} · médiane par requête ${median.toFixed(2)} µs`);
}
