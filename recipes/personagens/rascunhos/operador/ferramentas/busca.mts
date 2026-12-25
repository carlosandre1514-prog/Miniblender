// busca.mts postura [ms] [semente] [coronha] : procura a postura mais folgada para os dois braços e mostra os números
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const M = await import(R + 'src/kernel/math.ts'), { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), { Posing } = await import(R + 'src/runtime/rig.ts'), mv = await import(R + 'src/runtime/moves.ts'), { cma } = await import(D + 'op/cma.mts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const [, , nome, ms = '45000', sem = '1', cor = '0.25'] = process.argv;
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, 'REDE.r.bulk = { side: 0.225, front: 0.235, back: 0.22, top: 1.38 }; (0, eval)("globalThis").__R = REDE.r;');
const res: any = await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R; if (!r) throw new Error('sem esqueleto ' + JSON.stringify(res.logs));
const fuzil = { support: [0.2, 0.08], girth: 0.036, rake: 22, stock: +cor, bore: 0.08, sight: 0.151, eyepiece: -0.025, mag: [0.13, 0.025] } as any, x = mv.context(r, fuzil), c = x.c;
const P = (await import(D + 'op/posturas2.mts')).default(M, mv, r, x, c), T = P[nome]; if (!T) throw new Error('postura?');
const t0 = Date.now(), ev = (v: number[]) => Object.values(T.custo(new Posing(r), T.monta(v)) as Record<string, number>).reduce((a, b) => a + b, 0);
const q = cma(ev, T.v0, T.lim, { its: 1e9, ms: +ms, seed: +sem, sigma: 0.22 }); const H = T.monta(q.x), p = new Posing(r), k = T.custo(p, H), n = (d: number) => (_: any, q: any) => (typeof q === 'number' ? +q.toFixed(d) : q);
const an = (s: 'L' | 'R') => { const a = p.armAngles(s), A = p.point('upperarm_' + s, c.at('upperarm_' + s)), B = p.point('forearm_' + s, c.at('forearm_' + s)); return `${s}: giro ${a.turn.toFixed(0)} pulso ${a.bend.toFixed(0)}/${a.side.toFixed(0)} cotovelo ${a.elbow.toFixed(0)} ombro ${a.roll.toFixed(0)} | braço ${((Math.acos(Math.max(-1, Math.min(1, (A[1] - B[1]) / r.arms[s].la))) * 180) / Math.PI).toFixed(0)}° da vertical`; };
console.log(`== ${nome} semente ${sem} coronha ${cor}: ${q.f.toFixed(2)} em ${q.ev} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${an('R')}\n${an('L')}\n${JSON.stringify(k, n(2))}\n${JSON.stringify(H, n(3))}`);
