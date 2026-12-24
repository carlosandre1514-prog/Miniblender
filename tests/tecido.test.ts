import { beforeAll, describe, expect, test } from 'vitest';
import '../src/runtime/chain.ts';
import * as K from '../src/kernel/prims.ts';
import * as O from '../src/kernel/ops.ts';
import { bvhOf } from '../src/kernel/bvh.ts';
import { cloth } from '../src/kernel/cloth.ts';
import { groom } from '../src/kernel/hair.ts';
import { scatter } from '../src/kernel/bvh.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { cook, pack, unpack } from '../src/runtime/pack.ts';
import { inspect } from './ajuda.ts';

beforeAll(() => initManifold());

describe('recortes por campo', () => {
  const g = K.plane(1, 1, { seg: 12 });
  test('clip deixa a borda exatamente na curva pedida', () => {
    const m = O.clip(g, (v: any) => 0.3 - Math.hypot(v.x, v.z)),
      b = m.bounds();
    expect(b.max[0]).toBeGreaterThan(0.295);
    expect(b.max[0]).toBeLessThan(0.3005);
    expect(inspect(m).nonManifold).toBe(0);
  });
  test('region marca o grupo sem mudar a forma', () => {
    const m = O.region(g, (v: any) => 0.2 - Math.hypot(v.x, v.z), 'miolo');
    expect(m.groups).toContain('miolo');
    expect(m.bounds().size).toEqual(g.bounds().size);
  });
  test('extend prolonga a borda aberta em fileiras de quadrados', () => {
    const n = g.nF,
      m = O.extend(g, { to: (v: any, t: number) => [v.x, v.y - 0.2 * t, v.z], steps: 3 });
    expect(m.nF).toBe(n + 4 * 12 * 3);
    expect(m.bounds().min[1]).toBeCloseTo(-0.2, 4);
  });
});

describe('simulação de tecido', () => {
  test('a toalha cai sobre a bola sem entrar nela', () => {
    const ball = K.sphere(0.2, { seg: 24 }),
      sheet = K.plane(0.9, 0.9, { seg: 36 }).move(0, 0.24, 0),
      m = cloth(sheet, { collide: ball, time: 1.2, gap: 0.003 });
    expect(m.P.every((x) => Number.isFinite(x))).toBe(true);
    const B = bvhOf(ball);
    let worst = 1;
    for (let i = 0; i < m.nV; i++) worst = Math.min(worst, B.signed(m.p(i)));
    expect(worst).toBeGreaterThan(-0.0005);
    // caiu de verdade: as pontas ficam bem abaixo do topo
    expect(m.bounds().min[1]).toBeLessThan(0.05);
    expect(m.bounds().max[1]).toBeLessThan(0.23);
  });
});

describe('fios', () => {
  test('penteado respeita o corpo e leva o próprio atlas de textura', () => {
    const head = K.sphere(0.1, { seg: 20 }),
      spots = scatter(head, 300, { seed: 1 }),
      m = groom(spots, { collide: head, segments: 8, lock: () => ({ len: 0.08, comb: [1, 0, 0], lift: 0.1, fall: 0.6 }) }),
      B = bvhOf(head);
    let worst = 1;
    for (let i = 0; i < m.nV; i++) if (m.attrs.root.data[i] > 0.2) worst = Math.min(worst, B.signed(m.p(i)));
    expect(worst).toBeGreaterThan(-0.002);
    expect(m.uvKeep).toBeGreaterThan(0);
    expect(m.uv!.every((x) => x >= 0 && x <= 1)).toBe(true);
    // o atlas sobrevive à viagem até a placa de vídeo
    const c = cook(unpack(pack(m)));
    expect(c.maxRes).toBe(m.uvKeep);
    expect(c.uv.length / 2).toBe(c.position.length / 3);
  });
});
