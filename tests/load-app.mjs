import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

// Load the same classic scripts as index.html without starting the browser UI.
export const searchStatus = {
  innerHTML: "",
  set textContent(value) {
    this.innerHTML = value;
  },
};
export const context = createContext({
  document: {
    getElementById: (id) => (id === "search-status" ? searchStatus : null),
    querySelector: () => null,
    addEventListener: () => {},
  },
});

for (const file of ["src/data/recipes.js", "src/search.js", "src/menu.js", "src/app.js"]) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  runInContext(source, context, { filename: file });
}
