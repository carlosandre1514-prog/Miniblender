import { describe, expect, test } from 'vitest';
import '../src/runtime/chain.ts';
import * as K from '../src/kernel/prims.ts';
import { dist } from '../src/kernel/math.ts';
import type { Mesh } from '../src/kernel/mesh.ts';
import { inspect } from './ajuda.ts';

const area = (m: Mesh) => {
  const N = m.faceNormals();
  let s = 0;
  for (let f = 0; f < m.nF; f++) s += N[4 * f + 3];
  return s;
};
describe('refinar e esculpir', () => {
  const ball = () => K.sphere(0.5, { seg: 24 });
  test('refina sem mudar volume, área, grupos nem fechar a malha errado', () => {
    for (const [m, e] of [
      [K.box(1, 0.2, 0.4), 0.05],
      [K.cylinder(0.1, 1, { segments: 24 }), 0.03],
      [K.box(1, 0.2, 0.4).bevel({ width: 0.02, segments: 2 }), 0.04],
    ] as const) {
      const r = m.refine({ edge: e }),
        a = inspect(m),
        b = inspect(r);
      expect(b.open).toBe(0);
      expect(b.euler).toBe(a.euler);
      expect(r.volume()).toBeCloseTo(m.volume(), 5);
      expect(r.groups).toEqual(m.groups);
      let max = 0;
      for (let i = 0; i < r.topo.nE; i++) max = Math.max(max, dist(r.p(r.topo.ea[i]), r.p(r.topo.eb[i])));
      expect(max).toBeLessThanOrEqual(e * 1.4201);
    }
  });
  test('refina só a seleção, sem abrir frestas', () => {
    const r = K.box(1, 0.2, 0.4).refine({ edge: 0.05, sel: (f) => f.ny > 0.5 });
    expect(inspect(r).open).toBe(0);
    expect(r.nF).toBeGreaterThan(150);
    expect(r.nF).toBeLessThan(400);
  });
  test('disco vira anéis, não leque de lâminas', () => {
    const r = K.disk(0.3, { segments: 48 }).refine({ edge: 0.02 });
    expect(r.nF).toBeLessThan(1600);
    expect(area(r)).toBeCloseTo(area(K.disk(0.3, { segments: 48 })), 5);
  });
  test('argila soma, cavar tira, alisar encolhe a saliência', () => {
    const m = ball(),
      v = m.volume(),
      s = { brush: 'clay' as const, at: [0, 0, 0.5] as [number, number, number], radius: 0.2, strength: 1, times: 5 };
    const up = m.sculpt(s),
      down = m.sculpt({ ...s, invert: true });
    expect(up.volume()).toBeGreaterThan(v * 1.001);
    expect(down.volume()).toBeLessThan(v * 0.999);
    expect(up.bounds().max[2]).toBeGreaterThan(0.53);
    expect(up.sculpt({ ...s, brush: 'smooth', times: 12 }).bounds().max[2]).toBeLessThan(up.bounds().max[2] - 0.004);
    // longe do pincel nada muda
    expect(up.bounds().min).toEqual(m.bounds().min);
    expect(inspect(up).open).toBe(0);
  });
  test('puxar leva o ponto e espelha', () => {
    const m = ball(),
      r = m.sculpt({ brush: 'grab', at: [0.35, 0, 0.35], move: [0.1, 0, 0.1], radius: 0.25, mirror: true }),
      b = r.bounds();
    expect(b.max[0]).toBeCloseTo(-b.min[0], 3);
    let far = 0;
    for (let i = 0; i < r.nV; i++) far = Math.max(far, dist(r.p(i), [0, 0, 0]));
    // 0,5 do raio + o deslocamento de 0,141 na diagonal
    expect(far).toBeCloseTo(0.64, 1);
    const flat = m.sculpt({ brush: 'flatten', at: [0, 0.5, 0], radius: 0.3, strength: 1, times: 10 });
    expect(flat.bounds().max[1]).toBeLessThan(0.49);
  });
  test('explica o que faltou', () => {
    expect(() => ball().sculpt({ brush: 'cavar' as any, at: [0, 0, 0], radius: 0.1 })).toThrow(/não existe\. Use: clay/);
    expect(() => ball().sculpt({ brush: 'grab', at: [0, 0, 0.5], radius: 0.1 })).toThrow(/move/);
    expect(() => ball().sculpt({ brush: 'clay', radius: 0.1 })).toThrow(/path/);
    expect(() => ball().refine({} as any)).toThrow(/edge/);
  });
});
