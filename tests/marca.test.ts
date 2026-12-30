import { beforeAll, describe, expect, test } from 'vitest';
import { brandShape, MARCA } from '../src/runtime/marca.ts';
import { textShape } from '../src/kernel/text.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { loadFonts } from './ajuda.ts';

beforeAll(async () => {
  loadFonts();
  await initManifold();
});

/** de que altura até que altura vai cada contorno à direita do emblema */
const faixas = (o: Parameters<typeof brandShape>[0]) =>
  brandShape(o)
    .loops.map((l) => ({ x: Math.min(...l.map((p) => p[0])), de: Math.min(...l.map((p) => p[1])), ate: Math.max(...l.map((p) => p[1])) }))
    .filter((q) => q.x > 2.8);

describe('gravação da marca', () => {
  test('as três linhas não encostam, com acento, til ou vírgula', () => {
    for (const o of [
      { model: 'DRAGÃO', cal: '5,56x45', serial: 'FB-26-032' },
      { model: 'ESMERALDA', cal: '5,56x45', serial: 'FB-26-031' },
      { model: 'SCAR', cal: '7,62x51', serial: 'FB-26-005' },
    ]) {
      const F = faixas(o),
        nome = F.filter((q) => q.de > 1.42),
        meio = F.filter((q) => q.de > 0.53 && q.de <= 1.42),
        serie = F.filter((q) => q.de <= 0.53);
      expect(nome.length).toBeGreaterThanOrEqual(MARCA.length);
      expect(serie.length).toBeGreaterThan(8);
      expect(Math.max(...serie.map((q) => q.ate))).toBeLessThan(Math.min(...meio.map((q) => q.de)));
      expect(Math.max(...meio.map((q) => q.ate))).toBeLessThan(Math.min(...nome.map((q) => q.de)));
    }
  });
  test('na linha única, nome e texto ficam na mesma linha de base', () => {
    const F = faixas({ look: 'linha', model: 'SCAR', serial: 'FB-26-005' }),
      base = textShape('FB', { size: 0.58, center: false, align: 'left' }).bounds() as any;
    expect(base.min[1]).toBeCloseTo(0, 3);
    expect(F.filter((q) => Math.abs(q.de) < 0.02).length).toBeGreaterThan(12);
  });
});
