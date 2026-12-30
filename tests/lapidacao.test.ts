import { describe, expect, test } from 'vitest';
import { cdt, gemcut } from '../src/kernel/gemcut.ts';
import { buildShader } from '../src/material/shader.ts';
import { gemOf, mat } from '../src/material/spec.ts';
import { gemTone } from '../src/render/gema.ts';
import '../src/runtime/chain.ts';
import { inspect, solid } from './ajuda.ts';

const roda = (n: number, r: number, a0 = 0) =>
    Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + (i / n) * Math.PI * 2), r * Math.sin(a0 + (i / n) * Math.PI * 2)]),
  area = (n: number, r: number) => (n / 2) * r * r * Math.sin((2 * Math.PI) / n);

describe('triangulação com arestas obrigatórias', () => {
  test('cobre o contorno, no sentido certo, e respeita as arestas pedidas', () => {
    const P = [...roda(9, 10), [1, 2], [-3, 1], [2, -4], [-2, -3], [4, 3]],
      must: [number, number][] = [
        [0, 4],
        [10, 11],
        [11, 12],
        [9, 13],
      ],
      T = cdt(P, must),
      lado = new Set(T.flatMap(([a, b, c]) => [a + ',' + b, b + ',' + a, b + ',' + c, c + ',' + b, c + ',' + a, a + ',' + c]));
    let soma = 0;
    for (const [a, b, c] of T) {
      const s = ((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0])) / 2;
      expect(s).toBeGreaterThan(0);
      soma += s;
    }
    expect(soma).toBeCloseTo(area(9, 10), 6);
    for (const [a, b] of must) expect(lado.has(a + ',' + b), `${a}-${b}`).toBe(true);
  });
  test('uma curva muito fina, com pontos quase em linha, não embaralha os triângulos', () => {
    // lâmina comprida em arco: as duas bordas e a aresta se encontram na ponta
    const arco = (k: number, passo: number) =>
      Array.from({ length: Math.round(120 / passo) + 1 }, (_, i) => [
        i * passo,
        k * Math.sin((i * passo * Math.PI) / 120) + (i * passo) / 3,
      ]);
    for (const passo of [4, 1.3, 0.5]) {
      const cima = arco(16, passo),
        baixo = arco(5, passo),
        fio = arco(12, passo);
      cima[cima.length - 1] = baixo[baixo.length - 1] = fio[fio.length - 1];
      const m = gemcut([...baixo, ...cima.slice(1, -1).reverse()], [fio], { rise: 0.6, wall: 0.7, back: 'twin' }),
        q = inspect(m);
      expect([q.open, q.nonManifold, q.flipped], `passo ${passo}`).toEqual([0, 0, 0]);
    }
  });
});

describe('pedra lapidada', () => {
  test('placa com parede e assento tem o volume exato', () => {
    solid(gemcut(roda(8, 10), [], { wall: 2 }), { vol: area(8, 10) * 2, tol: 1e-6, euler: 2 });
    solid(gemcut(roda(8, 10), [], { wall: 2, sink: 1 }), { vol: area(8, 10) * 3, tol: 1e-6, euler: 2 });
  });
  test('as arestas dadas viram o cume, na altura pedida', () => {
    const base = [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ],
      cume = base.map((p) => [p, [5, 5, 4]]);
    const m = gemcut(base, cume);
    solid(m, { vol: 400 / 3, tol: 1e-6, euler: 2 });
    expect(m.bounds().max[2]).toBeCloseTo(4, 6);
    // sem altura, ela sobe conforme a distância até a borda, e o teto segura as peças largas
    const livre = base.map((p) => [p, [5, 5]]);
    expect(gemcut(base, livre, { rise: 0.6 }).bounds().max[2]).toBeCloseTo(3, 6);
    expect(gemcut(base, livre, { rise: 0.6, top: 1 }).bounds().max[2]).toBeCloseTo(1 - Math.exp(-3), 6);
  });
  test('lâmina de dois lados é o reflexo dela mesma', () => {
    const m = gemcut(
        [
          [-10, 0],
          [0, -3],
          [10, 0],
          [0, 3],
        ],
        [
          [
            [-10, 0],
            [0, 0, 2],
            [10, 0],
          ],
        ],
        { wall: 0.6, back: 'twin' },
      ),
      b = m.bounds();
    solid(m, { vol: 80, tol: 1e-6, euler: 2 });
    expect([b.min[2], b.max[2]].map((z) => +z.toFixed(6))).toEqual([-1.4, 2]);
  });
  test('buraco atravessa a peça, e sem costas ela fica aberta só na borda', () => {
    solid(gemcut(roda(8, 10), [], { wall: 2, holes: [roda(8, 4)] }), { vol: (area(8, 10) - area(8, 4)) * 2, tol: 1e-6, euler: 0 });
    const q = inspect(gemcut(roda(8, 10), [], { wall: 2, back: 'none' }));
    expect([q.open, q.flipped, q.nonManifold, q.degenerate]).toEqual([8, 0, 0, 0]);
  });
  test('contorno curvo com passo vira círculo; quinas vivas continuam vivas', () => {
    solid(gemcut(roda(12, 10), [], { wall: 2, step: 0.6 }), { vol: Math.PI * 200, tol: 0.004, euler: 2 });
    const folha = gemcut(
      [
        [-12, 0],
        [-4, -4],
        [4, -4],
        [12, 0],
        [4, 4],
        [-4, 4],
      ],
      [
        [
          [-12, 0],
          [-4, 0, 3],
          [4, 0, 3],
          [12, 0],
        ],
      ],
      { wall: 0.8, sink: 0.5, step: 0.7 },
    );
    solid(folha, { euler: 2 });
    expect(folha.bounds().max[0]).toBeCloseTo(12, 6);
  });
  test('as máscaras contam a distância até a borda e até a aresta', () => {
    const m = gemcut(
        roda(8, 10),
        [
          [
            [-5, 0, 4],
            [5, 0, 4],
          ],
        ],
        { wall: 1, sink: 0.5 },
      ),
      { rim, ridge } = m.attrs;
    let cume = 0;
    for (let i = 0; i < m.nV; i++) {
      const z = m.P[3 * i + 2],
        [x, y] = [m.P[3 * i], m.P[3 * i + 1]];
      if (z > 3.999) {
        cume++;
        expect(ridge.data[i]).toBeLessThan(1e-6);
        expect(rim.data[i]).toBeGreaterThan(4);
      } else if (z > 0.99) {
        const d = Math.hypot(Math.max(0, Math.abs(x) - 5), y);
        expect(ridge.data[i]).toBeCloseTo(d, 4);
      } else expect(rim.data[i]).toBeLessThan(0);
    }
    expect(cume).toBeGreaterThanOrEqual(2);
  });
  test('assenta num chão torto', () => {
    const chao = (x: number, y: number) => 0.1 * x + 0.05 * y,
      m = gemcut(roda(8, 10), [], { wall: 2, sink: 0.5, on: chao });
    solid(m, { vol: area(8, 10) * 2.5, tol: 1e-6, euler: 2 });
    for (let i = 0; i < m.nV; i++) {
      const h = m.P[3 * i + 2] - chao(m.P[3 * i], m.P[3 * i + 1]);
      expect(Math.min(Math.abs(h - 2), Math.abs(h + 0.5))).toBeLessThan(1e-5);
    }
  });
  test('erro diz o que está errado', () => {
    expect(() =>
      gemcut([
        [0, 0],
        [1, 1],
      ]),
    ).toThrow(/3 pontos/);
    expect(() =>
      gemcut(roda(8, 10), [
        [
          [0, 0, 2],
          [14, 0, 2],
        ],
      ]),
    ).toThrow(/sai do contorno/);
    const cruz = [
      [
        [-5, 0, 2],
        [5, 0, 2],
      ],
      [
        [1, -5, 2],
        [1, 5, 2],
      ],
    ];
    expect(() => gemcut(roda(8, 10), cruz)).toThrow(/se cruzam em \(1\.0, 0\.0\)/);
    // com o ponto em comum, as duas convivem
    const junta = [
      [
        [-5, 0, 2],
        [1, 0, 3],
        [5, 0, 2],
      ],
      [
        [1, -5, 2],
        [1, 0, 3],
        [1, 5, 2],
      ],
    ];
    solid(gemcut(roda(8, 10), junta, { wall: 1 }), { euler: 2 });
  });
  test('a ponta da aresta que passou um pouco da borda volta para ela; a que passou muito é recusada', () => {
    const caixa = [
        [-10, -10],
        [10, -10],
        [10, 6],
        [-10, 6],
      ],
      corta = (de: number, ate: number) =>
        gemcut(
          caixa,
          [
            [
              [de, -5],
              [0, -5, 3],
              [ate, -5],
            ],
          ],
          { wall: 1 },
        );
    const certa = solid(corta(-10, 10), { euler: 2 });
    solid(corta(-10.3, 10.25), { euler: 2, vol: certa.volume(), tol: 1e-6 });
    // antes a malha saía aberta em silêncio
    expect(() => corta(-10.6, 10)).toThrow(/encosta na borda perto de \(-10\.0/);
  });
});

describe('material da pedra', () => {
  test('usa o desenho da lapidação e avisa o motor de que brilha por dentro', () => {
    const j = mat('jewel', { color: '#0fc92a' }),
      b = buildShader(j.spec, ['rim', 'ridge']);
    expect(JSON.stringify(b)).toMatch(/gmTraca/);
    expect((j.spec as any).phys?.gem ?? JSON.stringify(b).match(/"gem":0?\.35/)).toBeTruthy();
    // a mesma pedra sem as máscaras também compila
    expect(() => buildShader(j.spec, [])).not.toThrow();
  });
  test('ao vivo, a pedra segue a receita: cor, tamanho da faceta e luz', () => {
    // sem nada em phys, valem os números da camada, e o tom vem da textura
    expect(gemOf(mat('jewel', { color: '#d0102a', size: 0.004, glow: 1.4 }).spec)).toEqual({ color: null, size: 0.004, glow: 1.4 });
    expect(gemOf(mat('jewel').spec)).toEqual({ color: null, size: 0.006, glow: 1 });
    // o que está em phys passa na frente
    expect(gemOf(mat('jewel').phys({ gemColor: '#0fc92a', gemSize: 0.01, gemGlow: 0.5 }).spec)).toEqual({
      color: '#0fc92a',
      size: 0.01,
      glow: 0.5,
    });
    expect(gemOf(mat('paint', { color: '#fff' }).spec)).toBeNull();
    // cor negativa é o aviso para o sombreador ler a textura
    expect(gemTone(null).x).toBeLessThan(0);
    expect(gemTone('#0fc92a').y).toBeGreaterThan(0.5);
  });
  test('com a cor da malha, uma pedra só vai de uma cor a outra', () => {
    const j = mat('jewel', { mesh: 1 }),
      m = gemcut(roda(6, 20), [], { wall: 1 }).color((v: any) => (v.x < 0 ? '#a01cff' : '#18b4ff'));
    expect(m.attrs.color.data.length).toBe(m.nV * 3);
    expect(JSON.stringify(buildShader(j.spec, ['rim', 'ridge']))).toMatch(/mix\([^)]*VC/);
  });
  test('cor cheia: o motor ao vivo fica sabendo quanto o tom enche a pedra', () => {
    expect(gemOf(mat('jewel', { fill: 1.2 }).spec)).toEqual({ color: null, size: 0.006, glow: 1, fill: 1.2 });
    expect(gemOf(mat('jewel', { fill: 1.2 }).phys({ gemFill: 0.7 }).spec)?.fill).toBe(0.7);
    // com o tom na textura, o vermelho negativo avisa e o verde leva a força; com cor fixa, a cor cheia não entra
    expect(gemTone(null, 1.2).toArray()).toEqual([-1, 1.2, 0]);
    expect(gemTone('#0fc92a', 1.2).toArray()).toEqual(gemTone('#0fc92a').toArray());
  });
  test('uma camada antes da pedra pode achar o tom ponto a ponto', () => {
    const b = buildShader(mat({ color: '#ffffff' }).glsl('VC=vec3(1.0,0.0,0.5);').layer('jewel', { mesh: 1, fill: 1 }).spec, []);
    const antes = b.frag.indexOf('VC=vec3(1.0,0.0,0.5)');
    expect(antes).toBeGreaterThan(0);
    expect(b.frag.indexOf('vec3 tom=mix(')).toBeGreaterThan(antes);
  });
});
