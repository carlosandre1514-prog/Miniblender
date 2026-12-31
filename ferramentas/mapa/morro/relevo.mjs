// despeja o relevo da receita em grade para o Blender: node relevo.mjs p1.js saida passo
import { readFileSync, writeFileSync } from 'node:fs';
const R = '/home/user/Miniblender/src/', S = import.meta.dirname + '/';
const { execute } = await import(R + 'runtime/api.ts'); const { initManifold } = await import(R + 'kernel/wasm.ts'); const { setFonts } = await import(R + 'kernel/text.ts');
const { initSimplifier: simp } = await import(R + 'kernel/detail.ts'); await simp(); await initManifold(); setFonts(JSON.parse(readFileSync(R + 'assets/fonts.json', 'utf8')));
const [, , P1, OUT, PASSO = '0.3'] = process.argv, L = (f) => readFileSync(S + f, 'utf8'); let p1 = L(P1);
if (!p1.includes('const MAR')) p1 = p1.replace('const TER = terrain(', L('ilha.js') + 'const TER = terrain(');
const i = p1.indexOf('const TER = terrain('); p1 = p1.slice(0, i);
const t0 = Date.now(), code = L('base.js') + L('objeto.js') + p1 + `
{ const E = [-112, -112, 112, 112], s = ${PASSO}, nx = Math.round((E[2] - E[0]) / s) + 1, nz = Math.round((E[3] - E[1]) / s) + 1, G = new Float32Array(nx * nz * 6);
  let k = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = E[0] + i * s, z = E[1] + j * s; let y = 0, d = 60, fu = 0, t = 0; const c = costa(x, z);
    if (c > -1) { [y, d, fu, t] = campo(x, z); const q = smoothstep(0.9, 6, d), e = fbm(x * 0.09, 3, z * 0.09, 4), r = fbm(x * 0.45, 7, z * 0.45, 4); y = y - fu + q * (e * 2.2 + r * 0.55) + smoothstep(0.25, 1.5, d) * r * 0.22; }
    const [h, , p] = d < 0.9 ? [y, 0, 0] : praia(x, z, y); G[k++] = h; G[k++] = d; G[k++] = t; G[k++] = c; G[k++] = p; G[k++] = fu; }
  Math.RELEVO = { E, s, nx, nz, G, PLAT, VIAS, ESC, CASAS, COSTA, MAR }; }
add('x', box(1,1,1), CONC);`;
const r = await execute({ code, params: {}, check: false }, () => {}); if (r.logs?.length) console.log(r.logs.join('\n'));
const { G, ...J } = Math.RELEVO; writeFileSync(OUT + '.bin', Buffer.from(G.buffer)); writeFileSync(OUT + '.json', JSON.stringify(J)); console.log(J.nx, J.nz, ((Date.now() - t0) / 1000).toFixed(1), 's');
