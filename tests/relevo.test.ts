import { describe, expect, it } from 'vitest';
import { type ReliefMap, relief, reliefMaps } from '../src/kernel/relief.ts';
import { solid, loadReliefs } from './ajuda.ts';

/** disco de raio r, abaulado, com furo opcional */
function disco(r: number, furo = 0): ReliefMap {
  const w = 41,
    h = 37,
    mask = new Float32Array(w * h),
    height = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const d = Math.hypot(i - 20, j - 18),
        e = Math.min(r - d, furo ? d - furo : 99);
      mask[i + j * w] = Math.min(1, Math.max(0, 0.5 + e / 2));
      height[i + j * w] = 2;
    }
  return { w, h, x: 20, y: 18, dx: -1, dy: -1, mask, height };
}
describe('relevo', () => {
  for (const s of [1, -1])
    it(`com costas é sólido fechado virado para fora (lado ${s})`, () => {
      const at = (x: number, y: number, h: number): [number, number, number] => [x, y, s * h];
      solid(relief(disco(12), { at, back: (x, y) => [x, y, -s] }), { euler: 2 });
      solid(relief(disco(12, 5), { at, back: (x, y) => [x, y, -s] }), { euler: 0 });
    });
  it('com pé a borda desce lisa até a superfície e a malha fecha', () => {
    solid(relief(disco(12, 5), { at: (x, y, h) => [x, y, 6 + h], foot: (x, y) => [x, y, 0], back: (x, y) => [x, y, 0] }), { euler: 0 });
    const so = relief(disco(12, 5), { at: (x, y, h) => [x, y, 6 + h], foot: (x, y) => [x, y, 0] }),
      frente = relief(disco(12, 5), { at: (x, y, h) => [x, y, 6 + h] });
    // cada aresta da borda ganhou dois triângulos
    const pe = Array.from({ length: so.nV }, (_, i) => so.P[3 * i + 2]).filter((z) => z === 0).length;
    expect(pe).toBeGreaterThan(60);
    expect(so.nF - frente.nF).toBe(2 * pe);
  });
  it('sem costas olha para onde a altura cresce e segue o círculo', () => {
    const m = relief(disco(12), { at: (x, y, h) => [x, y, h] }),
      edge = Array.from({ length: m.nV }, (_, i) => [m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]]).filter((p) => p[2] === 0);
    for (const p of edge) expect(Math.abs(Math.hypot(p[0], p[1]) - 12)).toBeLessThan(0.45);
    expect(edge.length).toBeGreaterThan(40);
  });
  it('lê os mapas guardados do dragão', () => {
    loadReliefs();
    const D = reliefMaps('dragao');
    expect(Object.keys(D)).toContain('cabeca');
    for (const k in D) expect(D[k].mask.length, k).toBe(D[k].w * D[k].h);
    expect(() => reliefMaps('nada')).toThrow(/dragao/);
  });
});
