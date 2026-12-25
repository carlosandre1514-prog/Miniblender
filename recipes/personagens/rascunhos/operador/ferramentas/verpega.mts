// mostra a pegada do carregador e do retém calculadas em hold.ts, com a folga até cada fatia
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), mv = await import(R + 'src/runtime/body.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, '(0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R;
const fuzil = JSON.parse(readFileSync(D + 'arma/m4.fuzil.json', 'utf8')), x = mv.context(r, fuzil);
const f = (v: any): any => typeof v === 'number' ? +v.toFixed(4) : Array.isArray(v) ? v.map(f) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, f(w)])) : v;
for (const k of ['magazine', 'boltCatch', 'support', 'right']) console.log(k, JSON.stringify(f((x.grips as any)[k]())));
