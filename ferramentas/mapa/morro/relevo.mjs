// Despeja o relevo da receita em grade, para o Blender (monta.py) e para o jogo.
// node relevo.mjs saida [passo=0.3] [parte de quantas]: grava <saida>.bin e <saida>.json. Com "parte de quantas" (0 4, 1 4…) faz só uma fatia, em
// <saida>.<parte>.bin; "node relevo.mjs saida 0.3 junta 4" emenda as fatias.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url)), R = join(AQUI, '../../../src/'), [, , OUT, PASSO = '0.3', PARTE = '0', DE = '1'] = process.argv;
if (PARTE === 'junta') {
  writeFileSync(OUT + '.bin', Buffer.concat(Array.from({ length: +DE }, (_, k) => readFileSync(`${OUT}.${k}.bin`))));
  process.exit();
}
const { execute } = await import(R + 'runtime/api.ts'), { initManifold } = await import(R + 'kernel/wasm.ts'), { setFonts } = await import(R + 'kernel/text.ts'), { initSimplifier } = await import(R + 'kernel/detail.ts');
await initSimplifier(); await initManifold(); setFonts(JSON.parse(readFileSync(R + 'assets/fonts.json', 'utf8')));
// da receita só interessa o começo: materiais, kit e as contas do relevo, até antes de montar o terreno
let r0 = readFileSync(join(AQUI, '../../../recipes/mapas/morro.js'), 'utf8'); r0 = r0.slice(0, r0.indexOf('const LADO = 224, TER = terrain('));
const t0 = Date.now(), code = r0 + `
{ const E = [-112, -112, 112, 112], s = ${PASSO}, nx = Math.round((E[2] - E[0]) / s) + 1, nz = Math.round((E[3] - E[1]) / s) + 1, j0 = Math.floor(nz * ${PARTE} / ${DE}), j1 = Math.floor(nz * (${PARTE} + 1) / ${DE}), G = new Float32Array(nx * (j1 - j0) * 6);
  let k = 0; for (let j = j0; j < j1; j++) for (let i = 0; i < nx; i++) { const x = E[0] + i * s, z = E[1] + j * s; let y = 0, d = 60, fu = 0, t = 0; const c = costa(x, z);
    if (c > -1) { [y, d, fu, t] = campo(x, z); const q = smoothstep(0.9, 6, d), e = fbm(x * 0.09, 3, z * 0.09, 4), r = fbm(x * 0.45, 7, z * 0.45, 4); y = y - fu + q * (e * 2.2 + r * 0.55) + smoothstep(0.25, 1.5, d) * r * 0.22; }
    const [h, , p] = d < 0.9 ? [y, 0, 0] : praia(x, z, y); G[k++] = h; G[k++] = d; G[k++] = t; G[k++] = c; G[k++] = p; G[k++] = fu; }
  Math.RELEVO = { E, s, nx, nz, G, PLAT, VIAS, ESC, CASAS, COSTA, MAR }; }
add('x', box(1,1,1), CONC);`;
const r = await execute({ code, params: {}, check: false }, () => {}); if (r.logs?.length) console.log(r.logs.join('\n'));
const Q = Math.RELEVO; if (!Q) { console.log(r.error); process.exit(1); }
writeFileSync(OUT + (DE === '1' ? '' : '.' + PARTE) + '.bin', Buffer.from(Q.G.buffer)); const { G, ...J } = Q; if (PARTE === '0') writeFileSync(OUT + '.json', JSON.stringify(J));
console.log(PARTE, Q.nx, 'x', Q.nz, 'pontos,', ((Date.now() - t0) / 1000).toFixed(1), 's'); void existsSync;
