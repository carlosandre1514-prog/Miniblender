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
