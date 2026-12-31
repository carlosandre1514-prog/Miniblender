// Tira da receita da ilha o que não aparece na tela: colisão das construções (por tipo de material) e os pontos do jogo.
// node extras.mjs <pasta>  → colisao.bin (triângulos soltos, 36 bytes cada) e extra.json. Terreno, pedras e troncos vêm depois, da natureza espalhada (mundo.py).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url)), R = join(AQUI, '../../../src/'), OUT = process.argv[2];
const { execute } = await import(R + 'runtime/api.ts'), { initManifold } = await import(R + 'kernel/wasm.ts'), { setFonts } = await import(R + 'kernel/text.ts'), { initSimplifier } = await import(R + 'kernel/detail.ts');
await initSimplifier(); await initManifold(); setFonts(JSON.parse(readFileSync(R + 'assets/fonts.json', 'utf8')));
const L = readFileSync(join(AQUI, '../../../recipes/mapas/morro.js'), 'utf8').split('\n'), linha = (s) => { const i = L.findIndex((l) => l.startsWith(s)); if (i < 0) throw new Error('Não achei ' + s); return i; };
// fora: pedras, mata, chão e a parte que junta as malhas
const code = [...L.slice(0, linha('/* ---------- pedras, mata e capim')), ...L.slice(linha('/* pontos do jogo'), linha('/* colisão: um corpo por tipo'))].join('\n') + `
{ const T = new Map(); for (const [t, m] of COL) { let q = T.get(t); if (!q) T.set(t, (q = [])); const { P, S, C, nF } = m; for (let f = 0; f < nF; f++) for (let c = S[f] + 1; c + 1 < S[f + 1]; c++) for (const v of [C[S[f]], C[c], C[c + 1]]) q.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); }
  Math.EXTRA = { T, JOGO, LAMPADAS, PLAT, VIAS: Object.fromEntries(Object.entries(VIAS).map(([k, v]) => [k, { w: v.w, trilha: !!v.trilha, p: v.p }])), ESC, CASAS, COSTA, MAR, POSTE, MATS: [...new Map([...SACO.values()].map(({ m }) => [m.spec.name, m.spec])).values()] }; }
add('x', box(1, 1, 1), CONC);`;
const t0 = Date.now(), r = await execute({ code, params: {}, check: false }, () => {}); void r;
const { T, ...E } = Math.EXTRA; mkdirSync(OUT, { recursive: true }); const partes = [], colisao = []; let at = 0;
for (const [tipo, q] of T) { const b = Buffer.from(new Float32Array(q).buffer); partes.push(b); colisao.push({ tipo, tris: q.length / 9, at }); at += b.length; }
writeFileSync(join(OUT, 'colisao.bin'), Buffer.concat(partes)); writeFileSync(join(OUT, 'extra.json'), JSON.stringify({ colisao, ...E }));
console.log(((Date.now() - t0) / 1000).toFixed(1), 's', colisao.map((c) => c.tipo + ' ' + c.tris).join(', '), '·', E.LAMPADAS.length, 'lâmpadas');
