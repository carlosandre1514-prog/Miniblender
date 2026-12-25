// carne.mts : mede a luva com measureHand (src/runtime/grasp.ts) → arma/carne.json
import { readFileSync, writeFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', S = '/tmp/claude-0/s/887464718894/scratchpad/', M = await import(R + 'src/kernel/math.ts');
const { Mesh } = await import(R + 'src/kernel/mesh.ts'), { measureHand } = await import(R + 'src/runtime/grasp.ts');
const B = JSON.parse(readFileSync(S + 'pm.nos.json', 'utf8')), by = new Map<string, any>(B.objs.map((o: any) => [o.id, o])), wat = (id: string): any => { const o = by.get(id); return o.parent ? M.add(wat(o.parent), o.at) : o.at; };
const T: any = { L: 'Left', R: 'Right' }, NM: any = { hand: 'Hand', forearm: 'LowerArm', upperarm: 'UpperArm' }; for (const [a, b] of [['thumb', 'Thumb'], ['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['pinky', 'Little']]) ['Proximal', 'Intermediate', 'Distal'].forEach((q, i) => (NM[a + (i ? i + 1 : '')] = b + q));
const at = (b: string) => wat(T[b.slice(-1)] + NM[b.slice(0, -2)]), O: any = {}, r1 = (x: number) => Math.round(x * 1e4) / 1e4;
for (const s of ['R', 'L']) { const b = readFileSync(S + `arma/luva_${s}.bin`), [nV, nT] = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 8)), a = b.byteOffset + 8, m = new Mesh(new Float32Array(b.buffer.slice(a, a + 12 * nV)), Array.from({ length: nT + 1 }, (_, i) => 3 * i), new Uint32Array(b.buffer.slice(a + 12 * nV, a + 12 * nV + 12 * nT)));
  const t0 = Date.now(), f = measureHand(at, s as any, [m]); O[s] = { palm: f.palm.map(r1), digits: Object.fromEntries(Object.entries(f.digits).map(([k, v]: any) => [k, v.map((q: any) => q.map(r1))])), tips: Object.fromEntries(Object.entries(f.tips).map(([k, v]: any) => [k, v.map(r1)])) }; console.log(s, JSON.stringify(O[s]), Date.now() - t0, 'ms'); }
writeFileSync(S + 'arma/carne.json', JSON.stringify(O));
