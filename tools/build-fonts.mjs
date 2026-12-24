// Extrai contornos de fontes livres (OFL/Apache) para src/assets/fonts.json.
// Uso: numa pasta com opentype.js e @fontsource/* instalados: node tools/build-fonts.mjs <pasta>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve(process.argv[2] ?? '.'), require = createRequire(dir + '/x.js'), mod = require('opentype.js'), opentype = mod.default ?? mod;
const F = { sans: ['inter', 'inter-latin-700-normal'], display: ['bebas-neue', 'bebas-neue-latin-400-normal'], serif: ['roboto-slab', 'roboto-slab-latin-700-normal'], script: ['pacifico', 'pacifico-latin-400-normal'], mono: ['jetbrains-mono', 'jetbrains-mono-latin-700-normal'] };
const chars = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...'ÁÀÂÃÄÇÉÈÊËÍÌÎÏÑÓÒÔÕÖÚÙÛÜáàâãäçéèêëíìîïñóòôõöúùûüºª°€£©®·–—“”‘’•…×÷±²³½¼¿¡«»'], out = {};
for (const [name, [pkg, file]] of Object.entries(F)) {
  const b = fs.readFileSync(`${dir}/node_modules/@fontsource/${pkg}/files/${file}.woff`), font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), k = 1000 / font.unitsPerEm, g = {};
  for (const c of chars) { const gl = font.charToGlyph(c); if (!gl || (gl.index === 0 && c !== ' ')) continue; const p = gl.getPath(0, 0, 1000); let d = ''; for (const q of p.commands) { const r = (v) => Math.round(v); d += q.type === 'Z' ? 'Z' : q.type + (q.type === 'C' ? [q.x1, q.y1, q.x2, q.y2, q.x, q.y] : q.type === 'Q' ? [q.x1, q.y1, q.x, q.y] : [q.x, q.y]).map(r).join(' '); } g[c] = [Math.round(gl.advanceWidth * k), d]; }
  out[name] = { asc: Math.round(font.ascender * k), desc: Math.round(font.descender * k), g }; console.log(name, Object.keys(g).length);
}
fs.writeFileSync('src/assets/fonts.json', JSON.stringify(out)); console.log(fs.statSync('src/assets/fonts.json').size);
