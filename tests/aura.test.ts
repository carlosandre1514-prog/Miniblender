import { describe, expect, it } from 'vitest';
import { type AuraField, airNoise, auraField, reach, soak, windBase } from '../src/fx/aura.ts';
import { type Effect, Frame, PLACE0, evaluate, makeEffect } from '../src/fx/engine.ts';
import type { FxScene, Live } from '../src/fx/render.ts';
import { sphere } from '../src/kernel/prims.ts';
import type { V3 } from '../src/kernel/math.ts';
import { FxQueue } from '../src/player/effects.ts';
import '../src/runtime/chain.ts';

const EYE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as any,
  /** lê a grade no ponto da cena: vapor, idade, distância da pele, calor */ le = (f: AuraField, p: V3) => {
    const [x, y, z] = p.map((q, k) => Math.round((q - f.min[k]) / f.h));
    if (x < 0 || y < 0 || z < 0 || x >= f.n[0] || y >= f.n[1] || z >= f.n[2]) return [0, 0, 255, 0];
    return Array.from(f.data.subarray(4 * (x + f.n[0] * (y + f.n[1] * z)), 4 * (x + f.n[0] * (y + f.n[1] * z)) + 4));
  },
  esfera = (r: number, h: number) => soak(sphere(r, { seg: 24 }) as any, EYE, h, []),
  cima = { altura: 0.12, vento: [0, 1, 0] as V3, colada: 0.3 };

describe('de onde sai o vapor', () => {
  it('os pontos cobrem a pele inteira, sem passar do espaço pedido', () => {
    const S = esfera(0.05, 0.004);
    let area = 0;
    for (let i = 0; i < S.length; i += 4) {
      area += S[i + 3];
      expect(Math.abs(Math.hypot(S[i], S[i + 1], S[i + 2]) - 0.05)).toBeLessThan(0.0006);
    }
    expect(area / (4 * Math.PI * 0.05 ** 2)).toBeCloseTo(1, 1);
    // cada ponto representa no máximo um triângulo com o lado pedido
    expect(Math.max(...S.filter((_, i) => i % 4 === 3))).toBeLessThan(0.004 ** 2);
  });
  it('a distância até o ponto mais próximo é a exata', () => {
    const n: V3 = [13, 9, 11],
      m = new Uint8Array(n[0] * n[1] * n[2]),
      L = [
        [2, 3, 1],
        [11, 0, 9],
        [6, 8, 5],
        [7, 8, 5],
      ];
    for (const [x, y, z] of L) m[x + n[0] * (y + n[1] * z)] = 1;
    const D = reach(m, n);
    for (let z = 0; z < n[2]; z++)
      for (let y = 0; y < n[1]; y++)
        for (let x = 0; x < n[0]; x++)
          expect(D[x + n[0] * (y + n[1] * z)]).toBeCloseTo(Math.min(...L.map((q) => Math.hypot(q[0] - x, q[1] - y, q[2] - z))), 4);
  });
  it('sem fonte não há aura', () => expect(auraField([], esfera(0.05, 0.004), cima)).toBeNull());
});

describe('por onde o vapor passa', () => {
  const S = esfera(0.05, 0.003),
    f = auraField(S, S, cima)!;
  it('sobe com o vento, envelhece no caminho e some no fim', () => {
    const alto = [0.06, 0.08, 0.1, 0.13].map((y) => le(f, [0, y, 0]));
    for (let i = 1; i < alto.length; i++) {
      expect(alto[i][0], 'rareia').toBeLessThanOrEqual(alto[i - 1][0] + 6);
      expect(alto[i][1], 'envelhece').toBeGreaterThan(alto[i - 1][1]);
      expect(alto[i][2], 'afasta').toBeGreaterThan(alto[i - 1][2]);
      expect(alto[i][3], 'esfria').toBeLessThan(alto[i - 1][3]);
    }
    expect(alto[0][0]).toBeGreaterThan(80);
    // embaixo da bola só existe a névoa rente à pele
    expect(le(f, [0, -0.095, 0])[0]).toBeLessThan(alto[1][0] * 0.4);
    expect(le(f, [0, 0.05 + 0.12 * 1.08, 0])[0]).toBeLessThan(30);
  });
  it('com vento de lado, vai para o lado', () => {
    const g = auraField(S, S, { ...cima, vento: [1, 0, 0] })!;
    expect(le(g, [0.1, 0, 0])[0]).toBeGreaterThan(3 * le(g, [-0.1, 0, 0])[0] + 20);
  });
  it('não entra na peça nem termina num corte reto', () => {
    // guardado em raiz: no meio da bola sobra menos de um centésimo da névoa de fora
    expect((le(f, [0, 0, 0])[0] / 255) ** 2).toBeLessThan(0.01);
    const [nx, ny, nz] = f.n;
    let beira = 0,
      dentro = 0;
    for (let z = 0, c = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++, c++)
          if (!x || !y || !z || x === nx - 1 || y === ny - 1 || z === nz - 1) beira = Math.max(beira, f.data[4 * c]);
          else dentro = Math.max(dentro, f.data[4 * c]);
    expect(beira).toBe(0);
    expect(dentro).toBeGreaterThan(150);
  });
  it('contorna o que está no caminho', () => {
    // uma tampa logo acima da fonte: o vapor não atravessa, sai pelos lados
    const tampa: number[] = [];
    for (let x = -0.04; x <= 0.04; x += 0.002) for (let z = -0.04; z <= 0.04; z += 0.002) tampa.push(x, 0.075, z, 4e-6);
    const pedra = esfera(0.02, 0.002),
      livre = auraField(pedra, pedra, cima)!,
      preso = auraField(pedra, [...pedra, ...tampa], cima)!;
    expect(le(preso, [0, 0.085, 0])[0]).toBeLessThan(le(livre, [0, 0.085, 0])[0] * 0.75);
  });
  it('o tamanho da grade tem limite, numa pedrinha e numa casa', () => {
    for (const r of [0.004, 0.05, 6]) {
      const P = esfera(r, r / 12),
        g = auraField(P, P, { ...cima, altura: r })!,
        n = g.n[0] * g.n[1] * g.n[2];
      expect(n, `raio ${r}`).toBeLessThan(560e3);
      expect(Math.max(...g.n), `raio ${r}`).toBeLessThanOrEqual(252);
    }
  });
});

describe('ar e vento', () => {
  it('a base do vento é de três lados retos', () => {
    for (const v of [
      [0, 1, 0],
      [-0.35, 1, 0.2],
      [1, 0, 0],
      [0, -2, 0],
    ] as V3[]) {
      const B = windBase(v);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) expect(B[i][0] * B[j][0] + B[i][1] * B[j][1] + B[i][2] * B[j][2]).toBeCloseTo(i === j ? 1 : 0, 9);
      expect(B[0][0] * v[0] + B[0][1] * v[1] + B[0][2] * v[2]).toBeGreaterThan(0);
    }
  });
  it('o ruído se repete sem emenda e é sempre o mesmo', () => {
    const n = 24,
      R = airNoise(n),
      q = (x: number, y: number, z: number, c: number) => R[4 * ((x % n) + n * ((y % n) + n * (z % n))) + c];
    expect(R).toEqual(airNoise(n));
    let dentro = 0,
      emenda = 0;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++)
        for (let c = 0; c < 4; c++) {
          dentro = Math.max(dentro, Math.abs(q(11, a, b, c) - q(12, a, b, c)));
          emenda = Math.max(emenda, Math.abs(q(n - 1, a, b, c) - q(n, a, b, c)), Math.abs(q(a, n - 1, b, c) - q(a, n, b, c)));
        }
    expect(emenda).toBeLessThan(dentro * 1.8);
  });
});

const vapor = (mais: any = {}) =>
    makeEffect('Vapor', {
      continuo: true,
      segundos: 8,
      camadas: [
        { tipo: 'aura', pecas: ['Pedra'], altura: 0.11, escala: 0.025, velocidade: 0.04, opacidade: 0.6 },
        { tipo: 'luz', brilho: 0.02 },
      ],
      ...mais,
    }),
  quadro = (e: Effect, t: number) => {
    const f = new Frame();
    evaluate(e, t, PLACE0 as any, f);
    return f;
  };

describe('aura no tempo', () => {
  it('o ciclo fecha sem emenda', () => {
    const [a, b] = [quadro(vapor(), 0).auras[0], quadro(vapor(), 8 - 1e-9).auras[0]];
    b.anda.forEach((x, i) => expect(Math.abs(x - a.anda[i] - Math.round(x - a.anda[i]))).toBeLessThan(1e-6));
    expect(b.opacidade).toBeCloseTo(a.opacidade, 6);
    // e o ar anda de verdade no meio do ciclo
    expect(Math.abs(quadro(vapor(), 3).auras[0].anda[1])).toBeGreaterThan(0.2);
  });
  it('aumentar o efeito aumenta o vapor junto', () => {
    const [a, b] = [quadro(vapor(), 1).auras[0], quadro(vapor({ tamanho: 3 }), 1).auras[0]];
    for (const k of ['altura', 'escala', 'turbulencia'] as const) expect(b[k]).toBeCloseTo(a[k] * 3, 9);
  });
  it('a que tem hora marcada nasce, some e não volta', () => {
    const e = makeEffect('x', { tipo: 'aura', dura: 1, inicio: 0.2 });
    expect(quadro(e, 0.1).auras.length).toBe(0);
    expect(quadro(e, 0.7).auras.length).toBe(1);
    expect(quadro(e, 1.3).auras.length).toBe(0);
  });
});

describe('fila de efeitos do jogo', () => {
  const nova = (L: Effect[]) => {
    const visto: { L: { e: Effect; t: number }[] } = { L: [] },
      cena = { set: (q: Live[]) => void (visto.L = q as any), matrix: () => EYE } as unknown as FxScene;
    return { q: new FxQueue(cena, L), visto };
  };
  it('a densidade muda só o vapor, metro a metro, e zero apaga', () => {
    const { q, visto } = nova([vapor()]),
      ve = () => {
        q.update(1);
        const L = visto.L.map((l) => l.e);
        return {
          vapor: L.flatMap((e) => e.camadas.filter((c) => c.tipo === 'aura').map((c) => (c as any).opacidade * e.forca)),
          luz: L.flatMap((e) => e.camadas.filter((c) => c.tipo === 'luz').map(() => e.forca)),
        };
      };
    expect(ve()).toEqual({ vapor: [0.6], luz: [1] });
    q.aura = 0.3;
    expect(ve().vapor[0]).toBeCloseTo(1 - 0.4 ** 0.3, 9);
    expect(ve().luz).toEqual([0.3]);
    q.aura = 3;
    // três vezes o vapor deixa passar a luz ao cubo: nunca passa de 1
    expect(ve().vapor[0]).toBeCloseTo(1 - 0.4 ** 3, 9);
    expect(ve().luz).toEqual([1]);
    q.aura = 0;
    expect(ve()).toEqual({ vapor: [], luz: [] });
    q.aura = 1;
    expect(ve()).toEqual({ vapor: [0.6], luz: [1] });
  });
  it('o tiro pode sair mais fraco, sem mexer nos próximos', () => {
    const e = makeEffect('Clarão', { quando: ['tiro'], camadas: [{ tipo: 'luz' }] }),
      { q, visto } = nova([e]);
    q.fire('tiro', 1, undefined, 0.38);
    q.update(1.01);
    expect(visto.L.map((l) => +l.e.forca.toFixed(3))).toEqual([0.38]);
    q.fire('tiro', 1.02);
    q.update(1.03);
    expect(visto.L.map((l) => +l.e.forca.toFixed(3))).toEqual([0.38, 1]);
  });
});
