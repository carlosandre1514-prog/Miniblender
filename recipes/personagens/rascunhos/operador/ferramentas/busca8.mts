// busca8.mts k n 'abre,…' 'desce,…' : mão direita na pistola para cada ângulo; custo, folgas, polegar e forquilha
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), mv = await import(R + 'src/runtime/body.ts'), { handSamples } = await import(R + 'src/runtime/grasp.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const [, , k = '0', n = '1', A = '4,8,12,16,20', B = '-4,3.4,10'] = process.argv, L = (s: string) => s.split(',').map(Number);
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, '(0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R;
const x = mv.context(r, JSON.parse(readFileSync(D + 'arma/pistola.json', 'utf8')) as any), f = (v: any[], d = 3) => v.map((q) => +q.toFixed(d)).join(','), mm = (o: any) => Object.values(o).map((v: any) => (v * 1e3).toFixed(1)).join(' '), dist = x.grips.dist(), H = x.c.hand('R');
const todos: number[][] = []; for (const a of L(A)) for (const b of L(B)) todos.push([a, b]);
const out: any[] = []; for (const [a, b] of todos.filter((_, i) => i % +n === +k)) { const g = x.grips.right(a, b), S = handSamples(H, g); out.push([g.cost, `abre ${a} desce ${b}: custo ${g.cost.toFixed(1)} pulso ${f(g.at)} dedos ${f(g.fingers, 2)} palma ${f(g.palm, 2)} folga ${mm(g.gap)} polegar ${f(g.curl.thumb, 0)} ponta ${f(S.digits.thumb[8].p)} base ${f(S.digits.thumb[0].p)} forquilha ${((dist(S.web.p) - S.web.r) * 1e3).toFixed(1)} palma ${S.palm.map((p) => (dist(p) * 1e3).toFixed(0)).join(' ')} med ${f(S.digits.middle[8].p)} reto ${f(S.digits.index[8].p)} ind ${f(g.on, 0)}`]); }
out.sort((a, b) => a[0] - b[0]); for (const o of out) console.log(o[1]);
