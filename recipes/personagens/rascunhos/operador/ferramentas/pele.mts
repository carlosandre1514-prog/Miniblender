// pele.mts receita.js saida : roda a receita e grava a malha toda com os pesos (saida.pele), os nós da cena (saida.nos.json) e os clipes; pinta.c dobra e desenha
import { readFileSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs';
const R = '/home/user/Miniblender/';
const { initSimplifier } = await import(R + 'src/kernel/detail.ts'); const { initManifold } = await import(R + 'src/kernel/wasm.ts');
const { triangulateCorners } = await import(R + 'src/kernel/mesh.ts'); const { unpack } = await import(R + 'src/runtime/pack.ts');
const M = await import(R + 'src/kernel/math.ts');
const api = await import(R + 'src/runtime/api.ts'); const { setFonts } = await import(R + 'src/kernel/text.ts');
await Promise.all([initManifold(), initSimplifier()]); setFonts(JSON.parse(readFileSync(R + 'src/assets/fonts.json', 'utf8')));
const { loadHuman } = await import(R + 'tests/ajuda.ts'); loadHuman();
const [, , rec, saida] = process.argv, t0 = Date.now();
const r: any = await api.execute({ code: readFileSync(rec, 'utf8'), params: {}, check: false } as any, () => {}); for (const l of r.logs ?? []) console.log(l.text ?? l);
console.log('receita', ((Date.now() - t0) / 1000).toFixed(1), 's', r.objs.length, 'objetos', (r.anims ?? []).length, 'clipes');
const by = new Map<string, any>(r.objs.map((o: any) => [o.id, o])), ord = r.objs.map((o: any) => o.id), num = new Map(ord.map((n: string, i: number) => [n, i]));
const local = (o: any) => M.mmul(M.translation(o.at), M.mmul(M.rotationEuler(o.rot), M.scaling(o.scale))), mundo = (o: any): number[] => (o.parent ? M.mmul(mundo(by.get(o.parent)), local(o)) : local(o));
let nV = 0, nT = 0; const pes: any[] = [];
if (process.argv[4] !== 'nos') for (const o of r.objs) { if (!o.mesh || o.hidden) continue; const m = unpack(r.meshes[o.mesh]), { tri } = triangulateCorners(m); pes.push({ o, m, tri }); nV += m.nV; nT += tri.length / 3; }
if (pes.length) {
  const P = new Float32Array(3 * nV), J = new Uint16Array(4 * nV), W = new Float32Array(4 * nV), T = new Uint32Array(3 * nT), Q = new Uint16Array(nT); let v0 = 0, f0 = 0;
  for (const { o, m, tri } of pes) { const X = mundo(o), k = num.get(o.id)!, sj = m.attrs.skinJ?.data, sw = m.attrs.skinW?.data, js = o.skin?.joints.map((j: string) => num.get(j)), inv = M.det3(X) < 0;
    for (let i = 0; i < m.nV; i++) { const x = m.P[3 * i], y = m.P[3 * i + 1], z = m.P[3 * i + 2]; for (let c = 0; c < 3; c++) P[3 * (v0 + i) + c] = X[c] * x + X[4 + c] * y + X[8 + c] * z + X[12 + c]; if (js) for (let q = 0; q < 4; q++) { J[4 * (v0 + i) + q] = js[sj[4 * i + q]] ?? 0; W[4 * (v0 + i) + q] = sw[4 * i + q]; } else { J[4 * (v0 + i)] = k; W[4 * (v0 + i)] = 1; } }
    for (let t = 0; t < tri.length; t += 3) { T[3 * f0] = v0 + m.C[tri[t]]; T[3 * f0 + 1] = v0 + m.C[tri[t + (inv ? 2 : 1)]]; T[3 * f0 + 2] = v0 + m.C[tri[t + (inv ? 1 : 2)]]; Q[f0++] = k; } v0 += m.nV; }
  const f = openSync(saida + '.pele', 'w'); for (const a of [new Uint32Array([nV, nT]), P, J, W, T, Q]) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i += 1 << 28) writeSync(f, b.subarray(i, i + (1 << 28))); } closeSync(f); }
writeFileSync(saida + '.nos.json', JSON.stringify({ objs: r.objs.map((o: any) => ({ id: o.id, parent: o.parent, at: o.at, rot: o.rot, scale: o.scale, hidden: o.hidden, joints: o.skin?.joints })), anims: r.anims ?? [] }));
console.log(nV, 'pontos', nT, 'triângulos', ((Date.now() - t0) / 1000).toFixed(1), 's');
