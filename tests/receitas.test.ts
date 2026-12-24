import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { pack, unpack, meshId } from '../src/runtime/pack.ts';
import { LAYERS } from '../src/material/library.ts';
import { buildShader } from '../src/material/shader.ts';
import { mat } from '../src/material/spec.ts';
import * as K from '../src/kernel/prims.ts';
import { loadFonts, loadHuman } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadHuman();
  loadFonts();
});
const run = (code: string, params: Record<string, any> = {}) => execute({ code, params }, () => {});

describe('execução de receitas', () => {
  test('peças, grupos, parâmetros e cena', async () => {
    const code = `
      const h = param('altura', 0.4, { min: 0.1, max: 1 })
      const g = group('Mesa')
      add('Tampo', box(0.8, 0.03, 0.5, { round: 0.008 }), 'wood', { at: [0, h, 0], parent: g })
      for (const x of [-1, 1]) for (const z of [-1, 1]) add('Pé', cylinder(0.02, h), mat('steel'), { at: [x * 0.36, h / 2, z * 0.21], parent: g })
      scene({ light: 'dia' })
      camera({ az: 30, el: 20 })`;
    const r = await run(code);
    expect(r.objs.map((o) => o.id)).toEqual(['Mesa', 'Tampo', 'Pé', 'Pé 2', 'Pé 3', 'Pé 4']);
    expect(r.defs[0]).toMatchObject({ name: 'altura', value: 0.4, min: 0.1, max: 1 });
    expect(r.env.id).toBe('dia');
    // pés iguais compartilham a mesma malha
    expect(new Set(r.objs.filter((o) => o.id.startsWith('Pé')).map((o) => o.mesh)).size).toBe(1);
    const alto = await run(code, { altura: 0.9 });
    expect(alto.objs[1].at[1]).toBe(0.9);
  });
  test('mesma receita, mesmo resultado', async () => {
    const code = `const s = scatter(sphere(0.2), 50, { seed: 3 }); add('A', join([sphere(0.2), box(0.02, 0.02, 0.02).instance(s, { spin: 40 })]), 'moss'); log(Math.random())`,
      [a, b] = [await run(code), await run(code)];
    expect(a.objs[0].mesh).toBe(b.objs[0].mesh);
    expect(a.logs).toEqual(b.logs);
  });
  test('erro mostra a linha e sugere o nome certo', async () => {
    await expect(run(`const a = 1\nadd('X', boxx(1, 1, 1))`)).rejects.toMatchObject({ line: 2, message: expect.stringMatching(/box/) });
    await expect(run(`add('X', box(1,1,1), 'madera')`)).rejects.toThrow(/madera/);
    await expect(run(`add('X', box(1,1,1)`)).rejects.toMatchObject({ kind: 'syntax' });
  });
  test('a receita não alcança rede, armazenamento nem o próprio ambiente', async () => {
    for (const n of ['fetch', 'indexedDB', 'process', 'require', 'Function', 'self', 'WebSocket'])
      expect((await run(`log(typeof ${n})`)).logs[0], n).toBe('undefined');
    await expect(run(`await import('node:fs')`)).rejects.toThrow(/import não está disponível/);
  });
  test('empacotar e abrir devolve a mesma malha', () => {
    const m = K.box(1, 2, 3, { round: 0.1 }).group('caixa'),
      p = pack(m),
      q = pack(unpack(p));
    expect(meshId(q)).toBe(meshId(p));
  });
});

describe('biblioteca de materiais', () => {
  test.each(Object.keys(LAYERS))('%s monta sem parâmetro faltando', (id) => {
    const b = buildShader(mat(id).spec, ['root', 'strand', 'lip', 'cheek']);
    expect(b.frag).not.toMatch(/\$\w+/);
    expect(b.frag).toMatch(/void layer0/);
  });
  test('nome de parâmetro errado avisa quais existem', () => {
    expect(() => mat('wood', { cor: '#fff' })).toThrow(/não tem o parâmetro "cor"/);
  });
});

const list: { id: string; name: string }[] = JSON.parse(readFileSync(new URL('../recipes/index.json', import.meta.url), 'utf8'));
describe.skipIf(!list.length)('modelos da vitrine', () => {
  test.each(list.map((x) => x.id))(
    '%s roda sem avisos de peça quebrada',
    async (id) => {
      const r = await run(readFileSync(new URL(`../recipes/${id}.js`, import.meta.url), 'utf8'));
      expect(r.objs.length).toBeGreaterThan(0);
      expect(r.report.flatMap((p) => p.warn)).toEqual([]);
    },
    90000,
  );
});
