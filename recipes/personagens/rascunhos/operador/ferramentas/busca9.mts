// busca9.mts k n ms 'desce,cruza,gira;…' : para cada jeito da mão esquerda na pistola acha a melhor postura de mira
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const M = await import(R + 'src/kernel/math.ts'), { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), { Posing } = await import(R + 'src/runtime/rig.ts'), mv = { ...(await import(R + 'src/runtime/body.ts')), ...(await import(R + 'src/runtime/rifle.ts')), ...(await import(R + 'src/runtime/pistol.ts')) }, { cma } = await import(D + 'op/cma.mts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const [, , k = '0', n = '1', ms = '4000', lista = '30,0,-15', dir = '16,-6.6'] = process.argv, q2 = (v: number, w: number) => (v / w) ** 2;
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, 'REDE.r.bulk = { side: 0.225, front: 0.235, back: 0.22, top: 1.38 }; (0, eval)("globalThis").__R = REDE.r;');
await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R, x = mv.context(r, { sidearm: { hold: JSON.parse(readFileSync(D + 'arma/pistola.json', 'utf8')) } } as any), c = x.c, P = x.pistol, y: any = { ...x, hold: P.hold, grips: P.grips, parts: {} };
const an = (p: any, s: 'L' | 'R') => { const a = p.armAngles(s); return `${s} ${a.turn.toFixed(0)}|${a.bend.toFixed(0)}|${a.side.toFixed(0)}|${a.elbow.toFixed(0)}|${a.roll.toFixed(0)}`; };
const base = new Posing(r); mv.square(base, x);
for (const q of lista.split(';').map((s) => s.split(',').map(Number)).filter((_, i) => i % +n === +k)) {
  const Rr = P.grips.right(...(dir.split(',').map(Number) as [number, number])), L = (P.grips as any).both(...q); y.grips = { right: () => Rr, support: () => L };
  const lim = [[3, 20], [-24, 24], [-5, 5], [-4, 22], [-6, 14], [-4, 22], [-6, 14], [0, 20], [-6, 6], [-3, 6], [-2, 14], [-6, 6], [-4, 14], [-0.004, 0.034], [-0.003, 0.001], [0.36, 0.6], [0, 80], [0, 80], [-0.5, 0.5], [-0.5, 0.5]], v0 = [9, 0, 0, 12, 5, 12, 5, 9, 0, 2, 2, 0, 3, 0.012, -0.002, 0.48, 35, 35, 0, 0];
  const polo = (a: number, z: number, g: number) => [g * Math.sin(a * M.DEG), -Math.cos(a * M.DEG), z];
  const monta = (v: number[]): any => ({ chest: v.slice(0, 3), cR: [v[3], v[4]], cL: [v[5], v[6]], neck: v.slice(7, 10), head: v.slice(10, 13), off: [v[13], v[14]], reach: v[15], finger: 0, pR: polo(v[16], v[18], -1), pL: polo(v[17], v[19], 1) });
  const custo = (h: any, conta?: any) => { const p = base.copy(); p.effort.L = p.effort.R = 0; const G = mv.take(p, y, h); mv.holdGun(p, y, G, h); const a = p.armAngles('R'), b = p.armAngles('L'), o: any = { R: p.effort.R, L: p.effort.L };
    o.cot = q2(Math.max(0, Math.abs(a.elbow - 23) - 5), 7) + q2(Math.max(0, Math.abs(b.elbow - 27) - 6), 7); o.ombros = 0.3 * (q2(h.cR[0] - 6, 9) + q2(h.cR[1] - 1, 8) + q2(h.cL[0] - 6, 9) + q2(h.cL[1] - 1, 8)); o.tronco = 0.4 * (q2(h.chest[0] - 8, 6) + q2(h.chest[1], 12) + q2(h.chest[2], 5)); o.cabeca = 0.4 * (q2(h.head[2] - 2, 7) + q2(h.head[1], 6) + q2(h.head[0] - 3, 6) + q2(Math.hypot(...h.neck), 16)) + 0.3 * q2(h.off[0] - 0.006, 0.014);
    if (conta) Object.assign(conta, o, { txt: `${an(p, 'R')}  ${an(p, 'L')}` }); return o.R + o.L + o.cot + o.ombros + o.tronco + o.cabeca; };
  const z = cma((v: number[]) => custo(monta(v)), v0, lim as any, { its: 1e9, ms: +ms, seed: +(process.env.SEM ?? 1), sigma: 0.2 }), h = monta(z.x), cc: any = {}; custo(h, cc);
  console.log(`esq ${q}: total ${(z.f + L.cost).toFixed(2)} (mão ${L.cost.toFixed(1)}) ${cc.txt} | ${['R', 'L', 'cot', 'ombros', 'tronco', 'cabeca'].map((w) => w + ' ' + cc[w].toFixed(2)).join(' ')}\n   ${JSON.stringify(h, (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v))}`);
}
