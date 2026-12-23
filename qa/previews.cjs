// Optional build tool. The static site serves the checked-in previews directly.
const { mkdir, readdir } = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

async function build() {
  const originals = path.resolve(__dirname, "../public/assets/images");
  const previews = path.resolve(originals, "../previews");
  await mkdir(previews, { recursive: true });
  for (const name of await readdir(originals)) {
    if (!/^Recette\d+\.jpg$/i.test(name)) continue;
    const source = sharp(path.join(originals, name));
    const { width } = await source.metadata();
    if (width !== 800) throw new Error(name + " must match the 800w source descriptor");
    await source.resize(480).webp({ quality: 82 })
      .toFile(path.join(previews, path.parse(name).name + ".webp"));
  }
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
