import { beforeAll, describe, expect, test } from 'vitest';
import { poseAt } from '../src/doc/anim.ts';
import { type Human, human } from '../src/kernel/human.ts';
import * as M from '../src/kernel/math.ts';
import { weigh } from '../src/kernel/rig.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { cook, unpack } from '../src/runtime/pack.ts';
import { loadHuman } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadHuman();
});
const run = (code: string) => execute({ code, params: {} }, () => {});
const BONECO = `const h = human({ height: 1.8, subdiv: 0, suit: true });
  add('Corpo', h.skin, 'plastic');
  add('Capacete', sphere(0.13), 'steel', { at: h.joints.head });
  const r = rig('Boneco', h); r.wear('Corpo'); r.hold('head', 'Capacete');`;

describe('pesos', () => {
  let h: Human;
  beforeAll(() => {
    h = human({ height: 1.8, subdiv: 0, suit: true });
  });
  test('ossos com nome de jogo, cada um preso ao de cima', () => {
    const { bones, parent, at } = h.rig;
    expect(bones.length).toBe(51);
    expect(new Set(bones).size).toBe(51);
    parent.forEach((p, i) => expect(p, bones[i]).toBeLessThan(i));
    expect(at.every((p) => p.every(Number.isFinite))).toBe(true);
    const up = (n: string) => bones[parent[bones.indexOf(n)]];
    expect([up('upperarm_L'), up('index_R'), up('index3_R'), up('toes_L'), up('thigh_R')]).toEqual([
      'clavicle_L',
      'hand_R',
      'index2_R',
      'foot_L',
      'hips',
    ]);
  });
  test('somam 1 em todo ponto e respeitam os ossos pedidos', () => {
    const m = weigh(h.skin, h.rig, { only: ['chest', 'neck', 'head'] }),
      W = m.attrs.skinW.data,
      J = m.attrs.skinJ.data;
    for (let v = 0; v < m.nV; v++) {
      expect(Math.abs(W[4 * v] + W[4 * v + 1] + W[4 * v + 2] + W[4 * v + 3] - 1)).toBeLessThan(1e-5);
      for (let q = 0; q < 4; q++) if (W[4 * v + q]) expect(['chest', 'neck', 'head']).toContain(h.rig.bones[J[4 * v + q]]);
    }
  });
  test('osso que não existe é explicado', () => expect(() => weigh(h.skin, h.rig, { only: ['rabo'] })).toThrow(/o osso "rabo" não existe/));
});

describe('rig()', () => {
  test('roupa dobra, equipamento vira filho do osso sem sair do lugar', async () => {
    const r = await run(BONECO),
      by = Object.fromEntries(r.objs.map((o) => [o.id, o]));
    expect(by.Capacete.parent).toBe('Head');
    expect(by.Capacete.at.every((x) => Math.abs(x) < 1e-6)).toBe(true);
    const s = by.Corpo.skin!;
    expect(s.bind.length).toBe(16 * s.joints.length);
    s.joints.forEach((j) => expect(by[j], j).toBeTruthy());
    // no repouso, osso × bind devolve a malha ao lugar
    const world = (id: string): M.V3 => {
      const o = by[id];
      return o.parent ? M.add(world(o.parent), o.at as M.V3) : (o.at as M.V3);
    };
    s.joints.forEach((j, i) => {
      const p = M.xf(M.mmul(M.translation(world(j)), s.bind.slice(16 * i, 16 * i + 16)), [0.1, 1.2, 0.3]);
      expect(M.dist(p, [0.1, 1.2, 0.3])).toBeLessThan(1e-5);
    });
    const c = cook(unpack(r.meshes[by.Corpo.mesh!]));
    expect(c.joints!.length).toBe((4 * c.position.length) / 3);
    expect(Math.max(...c.joints!)).toBeLessThan(s.joints.length);
  }, 60000);
  test('peça espelhada usa a mesma malha com os ossos do outro lado', async () => {
    const r = await run(`const h = human({ height: 1.8, subdiv: 0, suit: true });
      const m = h.skin.clip((v) => v.x - 0.2);
      add('Manga esquerda', m); add('Manga direita', m, undefined, { scale: [-1, 1, 1] });
      rig('Boneco', h).wear(['Manga esquerda', 'Manga direita']);`),
      a = r.objs.find((o) => o.id === 'Manga esquerda')!,
      b = r.objs.find((o) => o.id === 'Manga direita')!;
    expect(b.mesh).toBe(a.mesh);
    expect(b.skin!.joints).toEqual(a.skin!.joints.map((j) => j.replace('Left', 'Right')));
  }, 60000);
  test('pé e mão chegam ao alvo e o clipe em ciclo fecha', async () => {
    const r = await run(`${BONECO}
      const pe = r.body.at[r.body.bones.indexOf('foot_L')], mao = r.body.at[r.body.bones.indexOf('hand_R')];
      let pior = 0;
      r.clip('Teste', { seconds: 1, loop: true, fps: 12 }, (p, t, k) => {
        const s = Math.sin(k * Math.PI * 2), a = [pe[0], pe[1] + 0.12 * Math.abs(s), pe[2] + 0.2 * s], b = [mao[0], mao[1] + 0.2, mao[2] + 0.15 + 0.05 * s];
        p.move('hips', [0, -0.08, 0]).turn('spine', [6, 0, 0]).reach('foot_L', a, { pole: [0, 0, 1], face: [0, 0, 0] }).reach('hand_R', b, { pole: [-0.3, -0.4, -1] });
        const d = (q, w) => Math.hypot(...q.map((x, i) => x - w[i]));
        pior = Math.max(pior, d(p.point('foot_L', pe), a), d(p.point('hand_R', mao), b));
      });
      if (pior > 0.001) throw new Error('longe do alvo: ' + pior);`),
      c = r.anims!.find((q) => q.name === 'Teste')!,
      A = poseAt(c, 0),
      B = poseAt({ ...c, loop: false }, 1);
    expect(Object.keys(c.tracks)).toContain('LeftUpperLeg');
    for (const [k, p] of A) for (let i = 0; i < 3; i++) expect(Math.abs(p.rot[i] - B.get(k)!.rot[i]) % 360, k).toBeLessThan(1e-3);
  }, 60000);
});
