import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const M = await import(R + 'src/kernel/math.ts'), { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, '(0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R, at = (b: string) => r.build.at(b);
for (const s of ['R', 'L']) { const F = M.norm(M.sub(at('middle_' + s), at('hand_' + s))), T = M.sub(at('index_' + s), at('pinky_' + s)), W = at('hand_' + s); console.log(s, 'obliquidade', (90 - M.angleBetween(F, T) / M.DEG).toFixed(1), 'largura', M.len(T).toFixed(3), ['thumb', 'index', 'middle', 'ring', 'pinky'].map((d) => `${d} ${M.dist(at(d + '_' + s), W).toFixed(3)} (${(M.angleBetween(M.sub(at(d + '2_' + s), at(d + '_' + s)), F) / M.DEG).toFixed(0)}°)`).join(' | ')); }
