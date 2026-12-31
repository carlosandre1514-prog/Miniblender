import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { makeClip, poseAt, sampleTimes } from '../src/doc/anim.ts';
import { initSimplifier } from '../src/kernel/detail.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { seloDe } from '../src/io/assinatura.ts';
import { studioTone } from '../src/io/export.ts';
import { jointsOf, packSquares } from '../src/io/jogo.ts';
import { execute } from '../src/runtime/api.ts';
import { loadFonts, loadReliefs } from './ajuda.ts';

beforeAll(async () => {
  await Promise.all([initManifold(), initSimplifier()]);
  loadFonts();
  loadReliefs();
});
const run = (code: string) => execute({ code, params: {} }, () => {});

describe('clipes', () => {
  const c = makeClip(
    'x',
    {},
    {
      a: [
        [0, { at: [0, 0, 0] }],
        [1, { at: [2, 0, 0], ease: 'linear' }],
      ],
      b: [
        [0.5, { show: false }],
        [0.8, { show: true }],
      ],
    },
  );
  test('interpola, segura as pontas e mostra na hora certa', () => {
    expect(c.seconds).toBe(1);
    expect(poseAt(c, 0.25).get('a')!.at[0]).toBeCloseTo(0.5);
    expect(poseAt(c, 9).get('a')!.at[0]).toBeCloseTo(2);
    expect(poseAt(c, 0.6).get('b')!.show).toBe(false);
    expect(poseAt(c, 0.9).get('b')!.show).toBe(true);
  });
  test('ciclo recomeça', () => expect(poseAt({ ...c, loop: true }, 1.25).get('a')!.at[0]).toBeCloseTo(0.5));
  test('amostras em ordem e dentro do clipe', () => {
    const T = sampleTimes(c, 'a');
    expect(T[0]).toBe(0);
    expect(T.at(-1)).toBe(1);
    expect(T.every((t, i) => !i || t > T[i - 1])).toBe(true);
  });
  test('recusa chave malfeita', () => {
    expect(() => makeClip('x', {}, { a: [[0, { at: [1, 2] }]] })).toThrow(/at da chave 1/);
    expect(() => makeClip('x', {}, { a: [[0, { ease: 'mola' }]] })).toThrow(/ease "mola"/);
  });
});

describe('eixos nas receitas', () => {
  test('joint não tira a peça do lugar e a animação acha o eixo', async () => {
    const r = await run(`const g = group('G'); add('A', box(1), 'steel', { at: [3, 0, 0], parent: g });
      joint('eixo', [1, 0, 0], ['A']); anim('gira', {}, { eixo: [[0, { rot: [0, 0, 0] }], [1, { rot: [0, 90, 0] }]] })`);
    const by = Object.fromEntries(r.objs.map((o) => [o.id, o]));
    expect(by.A.parent).toBe('eixo');
    expect(by.A.at[0] + by.eixo.at[0]).toBeCloseTo(3);
    expect(r.anims![0].name).toBe('gira');
  });
  test('trilha sem peça avisa', async () => {
    await expect(
      run(`add('A', box(1), 'steel'); anim('x', {}, { nada: [[0, { at: [0, 0, 0] }], [1, { at: [0, 0, 0] }]] })`),
    ).rejects.toThrow(/"nada" não existe/);
  });
});

/** toda arma do catálogo tem partes móveis e volta ao repouso no fim de cada animação */
// arma sem cano: a peça principal tem outro nome
const peca: Record<string, string> = { Facas: 'Lâmina', Espadas: 'Lâmina', Arcos: 'Punho do arco', Granadas: 'Corpo' };
const list: { id: string; tipo: string }[] = JSON.parse(readFileSync(new URL('../recipes/armas/index.json', import.meta.url), 'utf8'));
describe('catálogo de armas', () => {
  test.each(list.map((x) => [x.id, x.tipo]))(
    '%s',
    async (id, tipo) => {
      const r = await run(readFileSync(new URL(`../recipes/armas/${id}.js`, import.meta.url), 'utf8')),
        A = r.anims ?? [];
      expect(r.report.flatMap((p) => p.warn)).toEqual([]);
      expect(A.length).toBeGreaterThan(1);
      expect(r.objs.filter((o) => /^eixo_/.test(o.id)).length).toBeGreaterThan(1);
      expect(r.objs.some((o) => /^soquete_/.test(o.id))).toBe(true);
      // toda arma leva a nossa marca com número de série, e o cano onde entra a assinatura escondida
      expect(seloDe(r.objs)?.serie).toMatch(/^FB-26-\d{3}$/);
      expect(r.objs.some((o) => o.id === (peca[tipo] ?? 'Cano') && o.mesh)).toBe(true);
      // tirar e colocar são metades: uma termina fora e a outra começa fora
      for (const c of A.filter((c) => !c.loop && !/^Tirar /.test(c.name)))
        for (const [k, p] of poseAt(c, c.seconds)) {
          if (!p.show || c.tracks[k].length < 2) continue; // uma chave só: posição mantida, como o seletor
          expect(
            [...p.at, ...p.rot].every((v) => Math.abs(v) < 1e-6),
            `${c.name}: ${k} não volta ao repouso`,
          ).toBe(true);
        }
    },
    240000,
  );
});

describe('versão de jogo', () => {
  test('eixos, encaixes vazios e quem está acima deles continuam como nós; o resto se funde', async () => {
    const r =
        await run(`const g = group('G'); add('A', box(1), 'steel', { parent: g }); add('B', box(1), 'steel', { at: [2, 0, 0], parent: g });
        group('ponta', { at: [3, 0, 0], parent: g }); joint('eixo', [1, 0, 0], ['A']); anim('gira', {}, { eixo: [[0, { rot: [0, 0, 0] }], [1, { rot: [0, 90, 0] }]] })`),
      { bones, bone } = jointsOf({ objs: { value: r.objs }, anims: { value: r.anims } } as any);
    expect([...bones].sort()).toEqual(['G', 'eixo', 'ponta']);
    expect(bones[bone('A') - 1]).toBe('eixo');
    expect(bones[bone('B') - 1]).toBe('G');
  });
  test('texturas encaixam na folha sem se sobrepor, e avisa quando não cabem', () => {
    const size = [512, 1024, 256, 256, 1024, 64, 128, 512],
      at = packSquares(size, 2048)!;
    size.forEach((a, i) => {
      expect(at[i][0] + a <= 2048 && at[i][1] + a <= 2048).toBe(true);
      size.forEach((b, j) => {
        if (i < j)
          expect(at[i][0] + a <= at[j][0] || at[j][0] + b <= at[i][0] || at[i][1] + a <= at[j][1] || at[j][1] + b <= at[i][1]).toBe(true);
      });
    });
    expect(packSquares([2048, 1024], 2048)).toBeNull();
  });
  test('tom de exportação: escurece madeira, e o aço oxidado só um pouco, para as lâmpadas do mapa aparecerem nele', () => {
    const map = new Uint8ClampedArray([96, 98, 102, 255, 190, 190, 192, 255, 200, 160, 80, 255, 170, 110, 60, 255]),
      orm = new Uint8ClampedArray([255, 100, 255, 255, 255, 60, 255, 255, 255, 60, 255, 255, 255, 120, 0, 255]);
    studioTone(map, orm);
    expect(map[0]).toBeGreaterThan(80);
    expect(map[0]).toBeLessThan(92);
    // aço polido e latão ficam como estão
    expect(map[4]).toBeGreaterThan(180);
    expect(map[8]).toBeGreaterThan(190);
    expect(map[12]).toBeLessThan(140);
    expect([map[3], map[7]]).toEqual([255, 255]);
  });
});
