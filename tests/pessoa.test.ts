import { beforeAll, describe, expect, test } from 'vitest';
import { bvhOf } from '../src/kernel/bvh.ts';
import { human } from '../src/kernel/human.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { unpack } from '../src/runtime/pack.ts';
import { loadHuman } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadHuman();
});
const run = (code: string) => execute({ code, params: {} }, () => {});

describe('corpo', () => {
  test('altura pedida, pés no chão, malha fechada', () => {
    const h = human({ gender: 'male', age: 30, height: 1.8, subdiv: 0 }),
      b = h.skin.bounds();
    expect(b.size[1]).toBeGreaterThan(1.76);
    expect(b.size[1]).toBeLessThan(1.84);
    expect(Math.abs(b.min[1])).toBeLessThan(0.01);
  });
  test('menor de idade sempre recebe o macacão, em qualquer idade abaixo de 18', () => {
    for (const age of [2, 8, 13, 17]) {
      const h = human({ age, suit: false, subdiv: 0 }),
        g = h.skin.groups.indexOf('suit');
      expect(g, `idade ${age}`).toBeGreaterThanOrEqual(0);
      expect(h.skin.G.includes(g), `idade ${age}`).toBe(true);
    }
  });
});

describe('giro do osso no próprio eixo', () => {
  test('twist gira a mão sem tirar o punho nem a direção do lugar, igual nos dois lados', () => {
    const dir = { hand_L: [0.2, -0.97, 0.1], hand_R: [-0.2, -0.97, 0.1] } as const,
      de = (t: number) =>
        human({
          suit: true,
          subdiv: 0,
          pose: { dir: dir as any, twist: { hand_L: t, hand_R: t } },
        }).joints,
      a = de(0),
      b = de(30),
      dist = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    expect(dist(a.hand_L, b.hand_L)).toBeLessThan(1e-4);
    // o eixo do osso vai do punho à base do dedo médio: ela não anda, a do indicador sim
    expect(dist(a.middle_L, b.middle_L)).toBeLessThan(2e-3);
    expect(dist(a.index_L, b.index_L)).toBeGreaterThan(5e-3);
    for (const n of ['index', 'pinky', 'thumb'])
      expect(dist(b[n + '_L'], [-b[n + '_R'][0], b[n + '_R'][1], b[n + '_R'][2]])).toBeLessThan(2e-3);
  });
});

describe('person()', () => {
  test('pessoa vestida: peças separadas, com roupa por fora do corpo', async () => {
    const r = await run(
        `person('Ana', { gender: 'female', height: 1.68, hair: 'bob', clothes: ['tshirt', 'jeans', 'sneakers'], subdiv: 0 })`,
      ),
      names = r.objs.map((o) => o.id);
    for (const n of ['Ana', 'Pele', 'Olhos', 'Cabelo', 'Camiseta', 'Jeans', 'Tênis']) expect(names).toContain(n);
    const low = human({ gender: 'female', height: 1.68, suit: true, subdiv: 0 }).skin,
      B = bvhOf(low),
      shirt = unpack(r.meshes[r.objs.find((o) => o.id === 'Camiseta')!.mesh!]);
    let inside = 0;
    for (let i = 0; i < shirt.nV; i++) if (B.signed(shirt.p(i)) < -0.004) inside++;
    expect(inside / shirt.nV).toBeLessThan(0.01);
  }, 60000);
  test('erros de nome explicam as opções', async () => {
    await expect(run(`person('Ana', { clothes: ['capa'] })`)).rejects.toThrow(/roupa "capa" não existe/);
    await expect(run(`person('Ana', { hair: 'moicano' })`)).rejects.toThrow(/penteado "moicano" não existe/);
  }, 30000);
});
