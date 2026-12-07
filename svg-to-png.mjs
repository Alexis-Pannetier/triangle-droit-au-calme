// Convertit tous les .svg du dossier en .png (même nom).
// Usage : node svg-to-png.mjs [échelle]      ex. : node svg-to-png.mjs 2
//         node svg-to-png.mjs --watch [échelle]  (regénère à chaque modification)
import { Resvg } from '@resvg/resvg-js';
import { readdirSync, readFileSync, writeFileSync, watch } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const watchMode = args.includes('--watch');
const scale = Number(args.find((a) => !a.startsWith('--')) ?? 1) || 1;

function convert(file) {
  const svg = readFileSync(join(dir, file));
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'zoom', value: scale },
    background: 'rgba(0,0,0,0)', // conserve la transparence
  });
  const png = resvg.render();
  const out = file.replace(/\.svg$/i, '.png');
  writeFileSync(join(dir, out), png.asPng());
  console.log(`✔ ${file} → ${out} (${png.width}×${png.height})`);
}

const svgs = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.svg'));
svgs.forEach(convert);

if (watchMode) {
  console.log('Surveillance des SVG… (Ctrl+C pour arrêter)');
  const timers = {};
  watch(dir, (_, file) => {
    if (!file || !file.toLowerCase().endsWith('.svg')) return;
    clearTimeout(timers[file]);
    timers[file] = setTimeout(() => {
      try { convert(file); } catch (e) { console.error(`✘ ${file} : ${e.message}`); }
    }, 150);
  });
}
