import { beforeAll, describe, expect, test } from 'vitest';
import { nameImages } from '../src/io/export.ts';
import { packSquares, planSides } from '../src/io/jogo.ts';
import { type Shape, type Use, readySlim, retangent, slim } from '../src/game/leve.ts';

beforeAll(async () => {
  await readySlim();
});
/** esfera ou caixa de esfera achatada: malha fechada, com textura por latitude e longitude */
function ball(r: number, n = 48, squash = 1, cls = 0): Shape {
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= 2 * n; i++) {
      const a = (Math.PI * j) / n,
        b = (Math.PI * i) / n,
        d = [Math.sin(a) * Math.cos(b), Math.cos(a), -Math.sin(a) * Math.sin(b)];
      position.push(r * d[0], r * squash * d[1], r * d[2]);
      normal.push(...d);
      uv.push(i / (2 * n), j / n);
      if (j < n && i < 2 * n) {
        const q = j * (2 * n + 1) + i,
          w = q + 2 * n + 1;
        if (j) index.push(q, w, q + 1);
        if (j < n - 1) index.push(q + 1, w, w + 1);
      }
    }
  const I = [0, 1, 2, 3].map((c) => Uint32Array.from(c === cls ? index : []));
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), uv: Float32Array.from(uv), index: I };
}
const at = (...p: [number, number, number][]) =>
  Float32Array.from(p.flatMap(([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]));
const sum = (I: Uint32Array[]) => I.reduce((n, q) => n + q.length / 3, 0);

describe('malha leve', () => {
  test('tira o que está fechado dentro de outra peça e guarda o que aparece em alguma pose', async () => {
    const S = [ball(0.2), ball(0.05), ball(0.05)],
      longe: [number, number, number] = [0.6, 0, 0],
      U: Use[] = [
        { shape: 0, at: [at([0, 0, 0]), at([0, 0, 0])] },
        { shape: 1, at: [at([0, 0, 0]), at([0, 0, 0])] },
        // escondida no repouso, de fora na outra pose
        { shape: 2, at: [at([0, 0, 0]), at(longe)] },
      ],
      r = await slim(S, U, { tris: 3000 });
    expect(sum(r.index[1])).toBe(0);
    expect(sum(r.index[2])).toBeGreaterThan(50);
    expect(sum(r.index[0])).toBeGreaterThan(500);
    expect(r.tris).toBeLessThanOrEqual(3000 * 1.05);
    expect(r.error).toBeLessThan(0.002);
  });
  test('o que está atrás de vidro ou de lente transparente continua lá', async () => {
    for (const cls of [2, 3]) {
      const S = [ball(0.2, 48, 1, cls), ball(0.1)],
        r = await slim(
          S,
          [
            { shape: 0, at: [at([0, 0, 0])] },
            { shape: 1, at: [at([0, 0, 0])] },
          ],
          { tris: 4000 },
        );
      expect(sum(r.index[1]), `jeito ${cls}`).toBeGreaterThan(200);
    }
  });
  test('cada cópia esconde só o que nela não se vê', async () => {
    const S = [ball(0.2, 32), ball(0.05, 32)],
      r = await slim(
        S,
        [
          { shape: 0, at: [at([0, 0, 0])] },
          { shape: 1, at: [at([0, 0, 0], [0.5, 0, 0])] },
        ],
        { tris: 4000 },
      ),
      [dentro, fora] = r.show[1].map((f) => f!.reduce((a, b) => a + b, 0));
    expect(dentro).toBe(0);
    expect(fora).toBeGreaterThan(100);
  });
  test('malha com ossos: segue o osso que a carrega', async () => {
    const s = ball(0.05, 24),
      n = s.position.length / 3;
    s.joints = new Uint16Array(4 * n);
    s.weights = Float32Array.from({ length: 4 * n }, (_, i) => +(i % 4 === 0));
    const casa = at([0, 0, 0]),
      r = await slim(
        [ball(0.2, 32), s],
        [
          { shape: 0, at: [casa, casa] },
          { shape: 1, at: [casa, casa], bones: [at([0, 0, 0]), at([0, 0.7, 0])] },
        ],
        { tris: 3000 },
      );
    expect(sum(r.index[1])).toBeGreaterThan(100);
    // só usa pontos que já existiam
    for (const I of r.index[1]) for (const v of I) expect(v).toBeLessThan(n);
  });
  test('tangentes acompanham os triângulos na mesma ordem', async () => {
    const s = ball(0.1, 12),
      r = retangent(s, s.index);
    expect(r.index[0].length).toBe(s.index[0].length);
    r.index[0].forEach((v, i) => expect(r.src[v]).toBe(s.index[0][i]));
    for (let v = 0; v < r.src.length; v++) {
      const T = r.tangent.subarray(4 * v, 4 * v + 4);
      expect(Math.abs(Math.hypot(T[0], T[1], T[2]) - 1)).toBeLessThan(1e-3);
      expect(Math.abs(T[3])).toBe(1);
    }
  });
});

describe('folha de textura', () => {
  test('todas as peças cabem, com nitidez parecida', () => {
    const ideal = Array.from({ length: 60 }, (_, i) => 0.05 + ((i * 7) % 13) / 9),
      N = 4096,
      L = planSides(
        ideal,
        ideal.map(() => N),
        N,
      ),
      p = packSquares(L, N)!;
    expect(p).toBeTruthy();
    expect(L.every((q) => Math.log2(q) % 1 === 0)).toBe(true);
    expect(L.reduce((a, b) => a + b * b, 0)).toBeGreaterThan(0.6 * N * N);
    const d = L.map((q, i) => q / ideal[i]);
    expect(Math.max(...d) / Math.min(...d)).toBeLessThan(4.01);
    for (let i = 0; i < L.length; i++)
      for (let j = 0; j < i; j++)
        expect(p[i][0] + L[i] <= p[j][0] || p[j][0] + L[j] <= p[i][0] || p[i][1] + L[i] <= p[j][1] || p[j][1] + L[j] <= p[i][1]).toBe(true);
  });
  test('as imagens do GLB ganham o nome da textura e o resto do arquivo não muda', () => {
    const J = new TextEncoder().encode(JSON.stringify({ images: [{ mimeType: 'image/png' }], textures: [{ source: 0, name: 'Aço_cor' }] })),
      m = Math.ceil(J.length / 4) * 4,
      b = new Uint8Array(20 + m + 12).fill(32, 20, 20 + m),
      d = new DataView(b.buffer);
    d.setUint32(0, 0x46546c67, true);
    d.setUint32(4, 2, true);
    d.setUint32(8, b.length, true);
    d.setUint32(12, m, true);
    d.setUint32(16, 0x4e4f534a, true);
    b.set(J, 20);
    b.set([4, 0, 0, 0, 66, 73, 78, 0, 9, 8, 7, 6], 20 + m);
    const o = nameImages(b.buffer),
      n = new DataView(o.buffer).getUint32(12, true);
    expect(JSON.parse(new TextDecoder().decode(o.subarray(20, 20 + n))).images[0].name).toBe('Aço_cor');
    expect(new DataView(o.buffer).getUint32(8, true)).toBe(o.length);
    expect([...o.subarray(20 + n)]).toEqual([4, 0, 0, 0, 66, 73, 78, 0, 9, 8, 7, 6]);
  });
});
