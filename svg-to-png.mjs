// Convertit tous les .svg du dossier en .png et .ico (même nom).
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

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

// Rend le SVG centré dans un carré de `size` px (viewBox élargi au carré).
function renderSquare(svgText, size) {
  const [x, y, w, h] = svgText.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number);
  const s = Math.max(w, h);
  const vb = `${x - (s - w) / 2} ${y - (s - h) / 2} ${s} ${s}`;
  const square = svgText
    .replace(/viewBox="[^"]+"/, `viewBox="${vb}"`)
    .replace(/(<svg[^>]*?)\swidth="[^"]*"/, `$1 width="${size}"`)
    .replace(/(<svg[^>]*?)\sheight="[^"]*"/, `$1 height="${size}"`);
  const img = new Resvg(square, { fitTo: { mode: 'width', value: size } }).render();
  // 256 px : PNG compressé. Plus petit : bitmap classique, lu partout.
  return size >= 256 ? img.asPng() : toIcoBitmap(img.pixels, size);
}

// Bitmap 32 bits (BGRA, lignes de bas en haut) + masque AND, format ICO historique.
function toIcoBitmap(rgba, size) {
  const head = Buffer.alloc(40);
  head.writeUInt32LE(40, 0);
  head.writeInt32LE(size, 4);
  head.writeInt32LE(size * 2, 8); // hauteur doublée : image + masque
  head.writeUInt16LE(1, 12);
  head.writeUInt16LE(32, 14);
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = (y * size + x) * 4;
      const d = ((size - 1 - y) * size + x) * 4;
      const a = rgba[s + 3];
      const un = (v) => (a ? Math.min(255, Math.round((v * 255) / a)) : 0); // dé-prémultiplie
      px[d] = un(rgba[s + 2]);
      px[d + 1] = un(rgba[s + 1]);
      px[d + 2] = un(rgba[s]);
      px[d + 3] = a;
    }
  }
  const mask = Buffer.alloc(Math.ceil(size / 32) * 4 * size); // tout à 0 : l'alpha suffit
  return Buffer.concat([head, px, mask]);
}

// Fichier .ico multi-tailles.
function buildIco(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // type : icône
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, e); // 0 = 256 px
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4); // plans
    header.writeUInt16LE(32, e + 6); // bits par pixel
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.data)]);
}

function convert(file) {
  const svg = readFileSync(join(dir, file));
  const pngs = ICO_SIZES.map((size) => ({ size, data: renderSquare(svg.toString(), size) }));
  const ico = file.replace(/\.svg$/i, '.ico');
  writeFileSync(join(dir, ico), buildIco(pngs));
  console.log(`✔ ${file} → ${ico} (${ICO_SIZES.join(', ')} px)`);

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
