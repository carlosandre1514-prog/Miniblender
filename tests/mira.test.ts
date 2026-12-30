import { beforeAll, describe, expect, test } from 'vitest';
import { inside, makeSight, RETICLES, type SightOpts } from '../src/doc/sight.ts';
import { dimTable } from '../src/io/jogo.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { loadFonts } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadFonts();
});
/** janela de 20 por 16 mm com o eixo a 70 mm de altura */
const janela = (k = 1): [number, number][] => [
    [-10 * k, 62],
    [10 * k, 62],
    [10 * k, 78],
    [-10 * k, 78],
  ],
  holo = (o: Partial<SightOpts> = {}): SightOpts => ({
    y: 70,
    eye: 100,
    glass: { x: -70, edge: janela() },
    front: { x: -35, edge: janela() },
    ...o,
  });

describe('mira declarada na receita', () => {
  test('sai em metros, com o vidro medido a partir do eixo', () => {
    const s = makeSight(
      'holo',
      holo({ reticle: { draw: 'garras', open: 1.7, size: 5, color: '#ffd000', rim: '#ff8c00', power: 1.2 }, skin: 'escamas' }),
    );
    expect(s).toMatchObject({ tipo: 'holo', y: 0.07, z: 0, olho: 0.1, pele: 'escamas' });
    expect(s.vidro).toEqual({
      x: -0.07,
      borda: [
        [-0.01, -0.008],
        [0.01, -0.008],
        [0.01, 0.008],
        [-0.01, 0.008],
      ],
    });
    expect(s.reticulo).toEqual({ desenho: 'garras', abre: 1.7, fora: 0.005, cor: '#ffd000', beira: '#ff8c00', forca: 1.2 });
  });
  test('cada tipo já vem com o desenho dele', () => {
    const d = (t: 'holo' | 'ponto' | 'luneta') => makeSight(t, holo({ front: undefined })).reticulo!.desenho;
    expect([d('holo'), d('ponto'), d('luneta')]).toEqual(['anel', 'ponto', 'mil']);
    expect(makeSight('luneta', holo({ zoom: 7 })).aumento).toBe(7);
    for (const k of Object.keys(RETICLES)) expect(makeSight('holo', holo({ reticle: { draw: k as any } })).reticulo!.desenho).toBe(k);
  });
  test('mira de ferro tem alça, massa e pontos que brilham, sem vidro', () => {
    const s = makeSight('ferro', { y: 60, eye: 90, rear: -100, post: 300, dots: [[300, 60, 0, 1.2, '#6dff6a']] });
    expect(s).toMatchObject({ tipo: 'ferro', alca: -0.1, massa: 0.3 });
    expect(s.pontos).toEqual([{ em: [0.3, 0.06, 0], raio: 0.0012, cor: '#6dff6a' }]);
    expect(s.vidro).toBeUndefined();
    expect(s.reticulo).toBeUndefined();
  });
  test.each<[string, () => unknown, RegExp]>([
    ['tipo que não existe', () => makeSight('hola' as any, holo()), /não existe.*holo/],
    ['opção que não existe', () => makeSight('holo', holo({ glas: 1 } as any)), /não existe a opção "glas".*glass/],
    ['sem vidro', () => makeSight('ponto', { y: 70 }), /vidro de trás/],
    ['eixo fora do vidro', () => makeSight('holo', holo({ y: 90 })), /passa fora do vidro/],
    ['vidros trocados', () => makeSight('holo', holo({ front: { x: -90, edge: janela() } })), /mais perto da boca/],
    ['contorno com reentrância', () => makeSight('holo', holo({ glass: { x: -70, edge: [...janela(), [0, 74]] } })), /reentrância/],
    ['cor torta', () => makeSight('holo', holo({ reticle: { color: 'verde' } })), /é uma cor/],
    ['desenho que não existe', () => makeSight('holo', holo({ reticle: { draw: 'garra' as any } })), /não existe.*garras/],
    ['massa atrás da alça', () => makeSight('ferro', { y: 60, rear: 100, post: 0 }), /mais perto da boca/],
    ['número que falta', () => makeSight('ferro', { y: 60, rear: 0 }), /"post" é um número/],
  ])('recusa com explicação: %s', (_, f, r) => {
    expect(f).toThrow(r);
  });
  test('o contorno sabe o que está dentro dele', () => {
    expect(inside(janela(), [0, 70])).toBe(true);
    expect(inside(janela(), [11, 70])).toBe(false);
  });
  test('viaja da receita para fora e cobra que as peças trocadas existam', async () => {
    const corpo = (
      some: string,
    ) => `const g = gun('Teste', {}); g.part('Corpo', g.box(-120, 0, 40, 60, 24)); g.part('Vidro', g.box(-71, -70, 62, 78, 20));
      g.optic('holo', { y: 70, eye: 100, glass: { x: -70, edge: [[-10, 62], [10, 62], [10, 78], [-10, 78]] }, hide: ['${some}'] });`;
    const r = await execute({ code: corpo('Vidro'), params: {} }, () => {});
    expect(r.optica).toMatchObject({ tipo: 'holo', some: ['Vidro'] });
    await expect(execute({ code: corpo('Lente'), params: {} }, () => {})).rejects.toThrow(/Lente/);
  }, 60000);
  test('o retículo é luz e pode boiar dentro do vidro; outra peça solta continua sendo avisada', async () => {
    const solta = async (some: string) => {
      const r = await execute(
        {
          code: `const g = gun('Teste', {}); g.part('Corpo', g.box(-80, 40, -40, 20, 30)); g.part('Retículo', g.box(-1, 1, 60, 62, 2)); g.part('Lasca', g.box(20, 22, 60, 62, 2));
          g.optic('holo', { y: 61, eye: 100, glass: { x: -10, edge: [[-9, 50], [9, 50], [9, 72], [-9, 72]] }, hide: ['${some}'] });`,
          params: {},
        },
        () => {},
      );
      return r.report.filter((p) => p.warn.some((w) => w.startsWith('solta no ar'))).map((p) => p.id);
    };
    expect(await solta('Retículo')).toEqual(['Lasca']);
    expect(await solta('Lasca')).toEqual(['Retículo']);
  }, 60000);
});

describe('luz própria na folha de textura', () => {
  const lin = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  test('enfraquecer mantém a proporção da luz de verdade, até nos tons escuros', () => {
    const T = dimTable(0.35);
    for (const v of [60, 90, 128, 180, 255]) expect(lin(T[v]) / lin(v)).toBeCloseTo(0.35, 1);
    expect(T[0]).toBe(0);
    for (let i = 1; i < 256; i++) expect(T[i]).toBeGreaterThanOrEqual(T[i - 1]);
  });
  test('a cor fraca não perde o verde nem o azul', () => {
    // âmbar escuro: era aqui que sobrava só o vermelho
    const T = dimTable(0.2),
      [r, g, b] = [150, 105, 40].map((v) => lin(T[v]));
    expect(g / r).toBeCloseTo(lin(105) / lin(150), 1);
    expect(b).toBeGreaterThan(0);
  });
});
