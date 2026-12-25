// busca6.mts k n : mão esquerda com o polegar no retém do ferrolho, na postura de recarga; confere a arma, a mão direita e o esforço do braço
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', D = '/tmp/claude-0/s/887464718894/scratchpad/';
const M = await import(R + 'src/kernel/math.ts'), { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), { Posing } = await import(R + 'src/runtime/rig.ts'), mv = { ...(await import(R + 'src/runtime/body.ts')), ...(await import(R + 'src/runtime/rifle.ts')) }, { grasp, slabs, handSamples } = await import(R + 'src/runtime/grasp.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman();
const [, , k = '0', n = '1'] = process.argv;
const code = readFileSync(D + 'tmv.js', 'utf8').replace(/movimentos\(REDE\);\s*$/, 'REDE.r.bulk = { side: 0.225, front: 0.235, back: 0.22, top: 1.38 }; (0, eval)("globalThis").__R = REDE.r;');
const res: any = await api.execute({ code, params: {}, check: false } as any, () => {}); const r = (globalThis as any).__R; if (!r) throw new Error('sem esqueleto ' + JSON.stringify(res.logs));
const fuzil = JSON.parse(readFileSync(D + 'arma/m4.fuzil.json', 'utf8')), x = mv.context(r, fuzil), H = c0().hand('L'), F = fuzil.shape, whole = x.grips.dist(), right = x.grips.right(), RS = handSamples(c0().hand('R'), right);
function c0() { return x.c; }
const dir: any[] = [...Object.values(RS.digits).flat().map((q: any) => [q.p, q.r]), ...RS.palm.map((p: any) => [M.sub(p, M.mul(right.palm, 0.012)), 0.014]), [RS.wrist, 0.032]];
const T = H.digits.thumb, tip = M.sub(T.tip, H.C), loc = [M.dot(tip, H.f), M.dot(tip, H.n), M.dot(tip, H.t)], C = fuzil.catch, rr = T.r[2];
if (k === '0') console.log('ponta do polegar na mão (dedos, palma, polegar):', loc.map((v: number) => +v.toFixed(3)), 'raio', rr);
const L: number[][] = []; for (const al of [35, 50, 65, 80]) for (const be of [60, 80, 100]) for (const ga of [-32, -20, -8]) L.push([al, be, ga]);
const POLES = [[0.6,-1,0],[1,-1,0],[1,-0.4,0],[0.3,-1,-0.4],[1,-0.6,0.5],[0.3,-1,0.4],[0.1,-1,0]];
const out: any[] = [], an = (p: any, s: 'L' | 'R') => { const a = p.armAngles(s); return `${s} ${a.turn.toFixed(0)}|${a.bend.toFixed(0)}|${a.side.toFixed(0)}|${a.elbow.toFixed(0)}|${a.roll.toFixed(0)}`; };
const p0 = new Posing(r); mv.stance(p0, x); const G = mv.take(p0, x, mv.RELOAD); mv.holdGun(p0, x, G, mv.RELOAD, 0);
const hold = slabs([...F.mag, ...F.rest]);
for (const [al, be, ga] of L.filter((_, i) => i % +n === +k)) {
  const [ca, sa, cg, sg] = [Math.cos(al * M.DEG), Math.sin(al * M.DEG), Math.cos(ga * M.DEG), Math.sin(ga * M.DEG)], f = [ca * cg, sa * cg, sg], n0 = M.norm(M.sub([0, 0, 1], M.mul(f, f[2]))), palm = M.xf(M.rotationAxis(f, (be - 90) * M.DEG), n0), t = M.neg(M.cross(f, palm));
  // o polegar um pouco dobrado chega ao retém
  const at = M.sub(M.sub(C, [0, 0, rr]), M.add(M.mul(f, loc[0] * 0.96), M.add(M.mul(palm, loc[1]), M.mul(t, loc[2]))));
  const g = grasp(H, { at, fingers: f, palm }, whole, { hold, slide: [0.03, 0.03, 0.03], turn: [15, 15, 15], wish: { thumb: { mode: 'touch', point: [C[0], C[1], C[2] - rr * 0.8], dir: [0, 0.6, 0.6] } } });
  const LS = handSamples(H, g), esq: any[] = [...Object.values(LS.digits).flat().map((q: any) => [q.p, q.r]), ...LS.palm.map((p: any) => [M.sub(p, M.mul(g.palm, 0.012)), 0.014]), [LS.wrist, 0.032]]; let bate = 0; for (const [a, ra] of esq) for (const [b, rb] of dir) bate = Math.max(bate, ra + rb - M.dist(a, b));
  let best: any = null; for (const pole of POLES) { const p = p0.copy(); p.effort.L = 0; mv.toGoal(p, x.c, 'L', 1, mv.gripGoal(G, g, pole)); const e = p.effort.L; if (!best || e < best.e) best = { e, p, pole }; }
  const { e, p, pole } = best, tot = g.cost + e + (Math.max(0, bate) / 0.004) ** 2;
  out.push([tot, `alfa ${al} beta ${be} gama ${ga}: total ${tot.toFixed(1)} mão ${g.cost.toFixed(1)} braço ${e.toFixed(1)} bate ${(bate * 1e3).toFixed(0)} mm at ${g.at.map((v: number) => v.toFixed(3))} f ${g.fingers.map((v: number) => v.toFixed(2))} n ${g.palm.map((v: number) => v.toFixed(2))} ${an(p, 'L')} pole ${pole} polegar ${g.curl.thumb.map((v: number) => v.toFixed(0))} folga ${Object.values(g.gap).map((v: any) => (v * 1e3).toFixed(1))}`]);
}
out.sort((a, b) => a[0] - b[0]); for (const o of out.slice(0, 5)) console.log(o[1]);
