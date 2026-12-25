// debugpega.mts abre desce [desce,cruza,gira da esquerda] : pegada da pistola em esquema (op/esquema.py) com o custo de cada dedo
import { readFileSync, writeFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), mv = await import(R + 'src/runtime/body.ts'), { handSamples } = await import(R + 'src/runtime/grasp.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const [, , a = '', b = '', esq = ''] = process.argv, code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, '(0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R, h = JSON.parse(readFileSync(D + 'arma/pistola.json', 'utf8')), x = mv.context(r, h as any), f = (v: any[], d = 3) => v.map((q) => +q.toFixed(d)).join(',');
const g = a ? x.grips.right(+a, +b) : x.grips.right(), maos: any[] = [{ lado: 'R', ...handSamples(x.c.hand('R'), g) }];
console.log('direita custo', g.cost.toFixed(1), 'pulso', f(g.at), 'dedos', f(g.fingers, 2), 'polegar', f(g.curl.thumb, 0), 'folga', Object.values(g.gap).map((v: any) => (v * 1e3).toFixed(1)).join(' '));
if (esq) { const l = (x.grips as any).both(...(esq === 'x' ? [] : esq.split(',').map(Number))); maos.push({ lado: 'L', ...handSamples(x.c.hand('L'), l) }); console.log('esquerda custo', l.cost.toFixed(1), 'pulso', f(l.at), 'dedos', f(l.fingers, 2), 'palma', f(l.palm, 2), 'polegar', f(l.curl.thumb, 0), 'folga', Object.values(l.gap).map((v: any) => (v * 1e3).toFixed(1)).join(' ')); }
writeFileSync(D + 'esq.json', JSON.stringify({ slabs: [...h.shape.grip, ...h.shape.rest], maos }));
