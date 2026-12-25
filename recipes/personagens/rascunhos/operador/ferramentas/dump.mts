// dump.mts receita.js saida : roda a receita no node e grava a posição (no mundo) dos vértices de cada peça
import { readFileSync, writeFileSync } from 'node:fs';
const R = '/home/user/Miniblender/';
const { initSimplifier } = await import(R + 'src/kernel/detail.ts'); const { initManifold } = await import(R + 'src/kernel/wasm.ts');
const api = await import(R + 'src/runtime/api.ts'); const { setFonts } = await import(R + 'src/kernel/text.ts');
await Promise.all([initManifold(), initSimplifier()]); setFonts(JSON.parse(readFileSync(R + 'src/assets/fonts.json', 'utf8')));
const { loadHuman } = await import(R + 'tests/ajuda.ts'); loadHuman();
const t0 = Date.now(), code = readFileSync(process.argv[2], 'utf8') + `\n;for (const n of NOMES_) { const m = get(n).world(); log('@@' + JSON.stringify([n, m.nV])); saida_(n, m.P, m.nV); }`;
const L: [string, Float32Array][] = []; (globalThis as any).saida_ = (n: string, P: ArrayLike<number>, nV: number) => { const f = new Float32Array(nV * 3); for (let i = 0; i < nV * 3; i++) f[i] = P[i]; L.push([n, f]); };
const pre = `const NOMES_ = []; { const a0 = add; add = (n, ...r) => { const p = a0(n, ...r); NOMES_.push(p.name); return p; }; }\n`;
const r: any = await api.execute({ code: pre + code, params: {}, check: false } as any, () => {});
let o = 0; const ix = L.map(([n, f]) => { const q = [n, o, f.length / 3]; o += f.length; return q; }), all = new Float32Array(o); o = 0; for (const [, f] of L) { all.set(f, o); o += f.length; }
writeFileSync(process.argv[3] + '.f32', new Uint8Array(all.buffer)); writeFileSync(process.argv[3] + '.json', JSON.stringify(ix)); console.log(L.length, 'peças', (all.length / 3e6).toFixed(2), 'M vértices', ((Date.now() - t0) / 1000).toFixed(1), 's');
console.log(((r.logs ?? r.log ?? []) as string[]).filter((x) => !String(x).startsWith('@@')).slice(0, 12).join('\n'));
