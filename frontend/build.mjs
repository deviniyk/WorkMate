// Joins the parts in parts/js and parts/css into the files the pages load.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

for (const [type, out] of [['js', 'public/assets/js/app.js'], ['css', 'public/assets/css/colorverse.css']]) {
  const files = readdirSync(`parts/${type}`).filter((f) => f.endsWith(`.${type}`)).sort();
  mkdirSync(`public/assets/${type}`, { recursive: true });
  writeFileSync(out, Buffer.concat(files.map((f) => readFileSync(`parts/${type}/${f}`))));
  console.log(`${out} <- ${files.length} parts`);
}
