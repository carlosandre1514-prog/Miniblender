// verpolegar.mts : onde o polegar direito consegue ir na pistola: mostra os eixos da mão e testa pesos da direção
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), mv = await import(R + 'src/runtime/body.ts'), M = await import(R + 'src/kernel/math.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, '(0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R, x = mv.context(r, {}), f = (v: any[], d = 3) => v.map((q) => +q.toFixed(d)).join(',');
for (const s of ['R', 'L'] as const) { const H = x.c.hand(s), loc = (p: any) => { const q = M.sub(p, H.C); return [M.dot(q, H.f), M.dot(q, H.n), M.dot(q, H.t)]; };
  for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) console.log(s, d, H.digits[d].j.map((p: any) => f(loc(p))).join(' | '), '→', f(loc(H.digits[d].tip)), 'dobra', f([M.dot(H.digits[d].bend, H.f), M.dot(H.digits[d].bend, H.n), M.dot(H.digits[d].bend, H.t)], 2), 'raios', f(H.digits[d].r, 4), 'fora', f(H.digits[d].off, 4));
  console.log(s, 'palma', H.palm.map((p: any) => f(loc(p))).join(' | '), 'forquilha', f(loc(H.web.p)), H.web.r.toFixed(4)); }
