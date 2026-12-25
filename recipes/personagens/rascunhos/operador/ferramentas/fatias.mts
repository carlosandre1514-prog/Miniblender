// fatias.mts : mede a M4A1 (arma/m4.bin) em fatias e grava arma/m4.forma.json
import { readFileSync, writeFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', S = '/tmp/claude-0/s/887464718894/scratchpad/';
const { Mesh } = await import(R + 'src/kernel/mesh.ts'), { slice, sizes } = await import(R + 'src/runtime/grasp.ts');
const b = readFileSync(S + 'arma/m4.bin'), [nV, nT] = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 8)), a = b.byteOffset + 8;
const P = new Float32Array(b.buffer.slice(a, a + 12 * nV)), T = new Uint32Array(b.buffer.slice(a + 12 * nV, a + 12 * nV + 12 * nT)), G = new Uint16Array(b.buffer.slice(a + 12 * nV + 12 * nT, a + 12 * nV + 12 * nT + 2 * nT)), nomes = JSON.parse(readFileSync(S + 'arma/m4.nomes.json', 'utf8'));
const parte = (f: (n: string) => boolean) => { const C: number[] = []; for (let t = 0; t < nT; t++) if (f(nomes[G[t]])) C.push(T[3 * t], T[3 * t + 1], T[3 * t + 2]); return new Mesh(P, Array.from({ length: C.length / 3 + 1 }, (_, i) => 3 * i), C); };
const corpo = parte((n) => n === 'M4A1 MK2'), pente = parte((n) => n === 'eixo_carregador'), gat = parte((n) => n === 'eixo_gatilho');
const { measureGun } = await import(R + 'src/runtime/hold.ts');
// medidas da M4A1 MK2 a partir do centro da empunhadura
const fuzil: any = { support: [0.215, 0.08], girth: 0.0335, rake: 22, stock: 0.25, bore: 0.08, sight: 0.151, eyepiece: -0.025, mag: [0.131, 0.008], trigger: [0.05, 0.02], release: [0.0915, 0.0452, 0.0155], catch: [0.0962, 0.0555, -0.0175] };
const t0 = Date.now(), F: any = measureGun(corpo, fuzil, { mag: pente, trigger: gat });
for (const k in F) console.log(k, F[k].length, sizes(F[k]).map((s: any, i: number) => `${(F[k][i].at[0] * 1000).toFixed(0)},${(F[k][i].at[1] * 1000).toFixed(0)}: ${(s.deep * 1000).toFixed(0)}×${(s.wide * 1000).toFixed(0)}`).join(' | '));
const r4 = (x: any): any => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : Array.isArray(x) ? x.map(r4) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, r4(v)])) : x);
fuzil.shape = r4(F); writeFileSync(S + 'arma/m4.fuzil.json', JSON.stringify(fuzil)); console.log(JSON.stringify(fuzil).length, 'letras', Date.now() - t0, 'ms');
// módulo da receita: a M4A1 em fatias (at = centro, axis = eixo da fatia, h = meia altura, poly = contorno)
const js = (x: any): string => (typeof x === 'number' ? String(x).replace(/^(-?)0\./, '$1.') : Array.isArray(x) ? '[' + x.map(js).join(',') + ']' : '{' + Object.entries(x).map(([k, v]) => k + ':' + js(v)).join(',') + '}');
writeFileSync(S + 'op/src/94fuzil.js', `/* ---------- M4A1 MK2 medida em fatias, a partir do centro da empunhadura: é nela que as mãos encostam ---------- */\nconst M4A1 = ${js(fuzil)};\n`);
