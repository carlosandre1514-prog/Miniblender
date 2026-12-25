// busca7.mts k n 'desce,…' 'cruza,…' 'gira,…' : mão esquerda por cima da direita na pistola; mostra custo, folgas e onde cada mão ficou
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), mv = await import(R + 'src/runtime/body.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const [, , k = '0', n = '1', A = '20,38,56', B = '0,15,30', C = '-20,0,20'] = process.argv, L = (s: string) => s.split(',').map(Number);
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, '(0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R;
const x = mv.context(r, JSON.parse(readFileSync(D + 'arma/pistola.json', 'utf8')) as any), f = (v: any[], d = 3) => v.map((q) => +q.toFixed(d)).join(','), mm = (o: any) => Object.values(o).map((v: any) => (v * 1e3).toFixed(1)).join(' ');
const t0 = Date.now(), G = x.grips.right(); if (k === '0') console.log(`direita custo ${G.cost.toFixed(1)} pulso ${f(G.at)} dedos ${f(G.fingers, 2)} palma ${f(G.palm, 2)} folga ${mm(G.gap)} entra ${mm(G.sunk)} polegar ${f(G.curl.thumb, 0)} ${Date.now() - t0} ms`);
const out: any[] = [], todos: number[][] = []; for (const a of L(A)) for (const b of L(B)) for (const c of L(C)) todos.push([a, b, c]);
for (const [a, b, c] of todos.filter((_, i) => i % +n === +k)) { const g = (x.grips as any).both(a, b, c); out.push([g.cost, `desce ${a} cruza ${b} gira ${c}: custo ${g.cost.toFixed(1)} pulso ${f(g.at)} dedos ${f(g.fingers, 2)} palma ${f(g.palm, 2)} folga ${mm(g.gap)} entra ${mm(g.sunk)} polegar ${f(g.curl.thumb, 0)} ind ${f(g.curl.index, 0)} med ${f(g.curl.middle, 0)} min ${f(g.curl.pinky, 0)}`]); }
out.sort((a, b) => a[0] - b[0]); for (const o of out.slice(0, 4)) console.log(o[1]); console.log((Date.now() - t0) / 1000, 's', out.length);
