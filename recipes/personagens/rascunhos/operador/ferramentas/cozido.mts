// cozido.mts receita.js saida : roda a receita no node, abre UV e grava o que o exportador de jogo usa (saida.json + saida.bin), para testar src/game/leve.ts sem navegador
import { readFileSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs';
const R = '/home/user/Miniblender/';
const { initSimplifier } = await import(R + 'src/kernel/detail.ts'); const { initManifold } = await import(R + 'src/kernel/wasm.ts');
const { unpack, cook } = await import(R + 'src/runtime/pack.ts'); const api = await import(R + 'src/runtime/api.ts'); const { setFonts } = await import(R + 'src/kernel/text.ts');
await Promise.all([initManifold(), initSimplifier()]); setFonts(JSON.parse(readFileSync(R + 'src/assets/fonts.json', 'utf8')));
const { loadHuman } = await import(R + 'tests/ajuda.ts'); loadHuman();
const [, , rec, saida] = process.argv, t0 = Date.now();
const r: any = await api.execute({ code: readFileSync(rec, 'utf8'), params: {}, check: false } as any, () => {}); for (const l of r.logs ?? []) console.log(l.text ?? l);
console.log('receita', ((Date.now() - t0) / 1000).toFixed(1), 's', r.objs.length, 'objetos', (r.anims ?? []).length, 'clipes');
const f = openSync(saida + '.bin', 'w'); let at = 0; const put = (a: any) => { if (!a) return null; const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i += 1 << 28) writeSync(f, b.subarray(i, i + (1 << 28))); const o = [at, a.length]; at += b.length; return o; };
const used = new Set(r.objs.filter((o: any) => o.mesh && !o.hidden).map((o: any) => o.mesh)), M: any = {}; let n = 0;
for (const k of used as any) { const c = cook(unpack(r.meshes[k])); M[k] = { position: put(c.position), normal: put(c.normal), uv: put(c.uv), tangent: put(c.tangent), index: put(c.index), joints: put(c.joints), weights: put(c.weights), groups: c.groups, density: c.density, maxRes: c.maxRes, charts: c.charts, coverage: c.coverage }; if (++n % 40 === 0) console.log(n, '/', (used as any).size, ((Date.now() - t0) / 1000).toFixed(0), 's'); }
writeFileSync(saida + '.json', JSON.stringify({ M, objs: r.objs.map((o: any) => ({ id: o.id, parent: o.parent, at: o.at, rot: o.rot, scale: o.scale, hidden: o.hidden, mesh: o.mesh, skin: o.skin, loose: o.loose, inst: o.inst ? Array.from(o.inst) : null, mats: Object.fromEntries(Object.entries(o.mats ?? {}).map(([k, m]: any) => [k, { phys: m.phys, res: m.res }])) })), anims: r.anims ?? [] })); closeSync(f); console.log(at / 1e6, 'MB', ((Date.now() - t0) / 1000).toFixed(1), 's');
