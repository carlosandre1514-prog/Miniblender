import { beforeAll, describe, expect, test } from 'vitest';
import { readySlim, renormal } from '../src/game/leve.ts';
import { gemcut } from '../src/kernel/gemcut.ts';
import { join, type Mesh } from '../src/kernel/mesh.ts';
import { mirror } from '../src/kernel/ops.ts';
import { box } from '../src/kernel/prims.ts';
import { buffers } from '../src/kernel/render.ts';
import { twinCorners, unwrapTwins } from '../src/kernel/twins.ts';
import { unwrap } from '../src/kernel/unwrap.ts';
import { cook, meshId, pack, unpack } from '../src/runtime/pack.ts';
import '../src/runtime/chain.ts';

const lamina = (): Mesh =>
    gemcut(
      [
        [0, 0],
        [40, 6],
        [90, 0],
        [40, 22],
      ],
      [
        [
          [0, 0],
          [40, 12, 5],
          [90, 0],
        ],
      ],
      { wall: 1.5, on: () => 8 },
    ).scale(0.001),
  espelho = (m: Mesh) => m.scale(1, 1, -1),
  copias = (q: Int32Array) => q.reduce((n, c, i) => n + +(c !== i), 0);

describe('lados gêmeos', () => {
  test('duas cascas espelhadas dividem a mesma área da textura', () => {
    const a = lamina(),
      m = join([a, espelho(a)]),
      q = twinCorners(m)!;
    expect(copias(q)).toBe(a.C.length);
    // cada canto copiado aponta para o canto que é o espelho dele
    q.forEach((d, c) => {
      if (d === c) return;
      const p = m.p(m.C[c]),
        r = m.p(m.C[d]);
      expect(Math.hypot(p[0] - r[0], p[1] - r[1], p[2] + r[2])).toBeLessThan(2e-5);
    });
    const { mesh, info } = unwrapTwins(m);
    q.forEach((d, c) => {
      expect(mesh.uv![2 * c]).toBe(mesh.uv![2 * d]);
      expect(mesh.uv![2 * c + 1]).toBe(mesh.uv![2 * d + 1]);
    });
    expect(info.flipped).toBe(0);
  });
  test('metade da área para abrir rende mais pontos por metro na mesma folha', () => {
    const a = box(0.05, 0.04, 0.012).move(0, 0, 0.03),
      m = join([a, espelho(a)]),
      solto = cook(m),
      junto = cook(m.twins());
    expect(junto.density / solto.density).toBeGreaterThan(1.2);
    expect(junto.twin).toBe(true);
    expect(solto.twin).toBeUndefined();
  });
  test('ilha comprida demais é partida, para não mandar no tamanho de todas', () => {
    // barra fina e comprida, com emendas pelo caminho e sem coordenadas de construção
    const m = box(0.24, 0.012, 0.012, { seg: [12, 1, 1] }).share({ st: null }),
      inteiro = unwrap(m).info,
      partido = unwrap(m, { fit: true }).info;
    expect(partido.density / inteiro.density).toBeGreaterThan(1.4);
    expect(partido.flipped).toBe(0);
    expect(partido.stretch).toBeLessThan(1.01);
  });
  test('uma peça só, refeita como espelho, casa por inteiro', () => {
    const m = mirror(box(0.08, 0.03, 0.02).bevel({ width: 0.002, segments: 1 }), 'z').twins();
    expect(copias(twinCorners(m)!)).toBe(m.C.length / 2);
    expect(m.topo.closed).toBe(true);
  });
  test('lado diferente, na forma ou na cor, continua com a textura dele', () => {
    const a = lamina();
    expect(twinCorners(join([a, espelho(a).move(0.001, 0, 0)]))).toBeNull();
    expect(twinCorners(join([a.color(() => '#ff8800'), espelho(a).color(() => '#ff8800')]))).not.toBeNull();
    expect(twinCorners(join([a.color(() => '#ff8800'), espelho(a).color(() => '#0088ff')]))).toBeNull();
    expect(twinCorners(a)).toBeNull();
  });
  test('a marca acompanha a malha e muda a identidade dela', () => {
    const a = lamina(),
      m = join([a, espelho(a)]),
      t = m.twins();
    expect(unpack(pack(t)).twin).toBe(true);
    expect(t.scale(2).twin).toBe(true);
    expect(meshId(pack(t))).not.toBe(meshId(pack(m)));
    expect(meshId(pack(t.twins(false)))).toBe(meshId(pack(m)));
  });
});

describe('quina viva na malha leve', () => {
  beforeAll(async () => {
    await readySlim();
  });
  test('cada faceta da pedra fica lisa até a aresta, mesmo com quina baixa', () => {
    const b = buffers(lamina()),
      s = { position: b.position, normal: b.normal, uv: b.uv, index: [b.index] },
      { shape, index } = renormal(s, s.index),
      { position: P, normal: N } = shape,
      I = index[0];
    let menor = 1,
      quina = 1;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]],
        u = [0, 1, 2].map((k) => P[3 * b + k] - P[3 * a + k]),
        v = [0, 1, 2].map((k) => P[3 * c + k] - P[3 * a + k]),
        f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...f);
      if (l < 1e-9) continue;
      for (const q of [a, b, c]) menor = Math.min(menor, (f[0] * N[3 * q] + f[1] * N[3 * q + 1] + f[2] * N[3 * q + 2]) / l);
      quina = Math.min(quina, f[2] / l > 0.5 ? f[2] / l : 1);
    }
    // a faceta de cima tem quina de menos de 50 graus com a vizinha e mesmo assim não se mistura com ela
    expect(quina).toBeGreaterThan(Math.cos((50 * Math.PI) / 180));
    expect(menor).toBeGreaterThan(0.998);
  });
});
