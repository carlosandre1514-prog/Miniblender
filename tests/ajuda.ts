import { readFileSync } from 'node:fs';
import { setReliefs } from '../src/kernel/relief.ts';
import { gunzipSync } from 'node:zlib';
import { expect } from 'vitest';
import type { Mesh } from '../src/kernel/mesh.ts';
import { setHumanData } from '../src/kernel/human.ts';
import { setFonts } from '../src/kernel/text.ts';

/** resumo topológico: serve para afirmar que uma malha é um sólido correto */
export function inspect(m: Mesh) {
  const t = m.topo;
  let open = 0,
    nonManifold = 0,
    flipped = 0,
    degenerate = 0;
  for (let e = 0; e < t.nE; e++) {
    if (t.cnt[e] === 1) open++;
    if (t.cnt[e] > 2) nonManifold++;
  }
  const seen = new Set<string>();
  for (let f = 0; f < m.nF; f++) {
    const L = m.face(f);
    if (new Set(L).size < 3) degenerate++;
    for (let i = 0; i < L.length; i++) {
      const k = L[i] + '>' + L[(i + 1) % L.length];
      if (seen.has(k)) flipped++;
      seen.add(k);
    }
  }
  return { open, nonManifold, flipped, degenerate, euler: m.nV - t.nE + m.nF, bad: m.P.some((x) => !Number.isFinite(x)) };
}
export interface Want {
  /** volume esperado */ vol?: number;
  /** tolerância relativa do volume */ tol?: number;
  euler?: number;
  /** arestas abertas (padrão 0) */ open?: number;
}
/** exige uma malha fechada, bem orientada e sem faces ruins; confere volume e característica de Euler */
export function solid(m: Mesh, w: Want = {}) {
  const q = inspect(m);
  expect(q.bad, 'coordenadas inválidas').toBe(false);
  expect(q.nonManifold, 'arestas com mais de duas faces').toBe(0);
  expect(q.flipped, 'faces com orientação trocada').toBe(0);
  expect(q.degenerate, 'faces degeneradas').toBe(0);
  expect(q.open, 'arestas abertas').toBe(w.open ?? 0);
  if (w.euler !== undefined) expect(q.euler, 'característica de Euler').toBe(w.euler);
  if (w.vol !== undefined)
    expect(Math.abs(m.volume() - w.vol) / w.vol, `volume ${m.volume()} em vez de ${w.vol}`).toBeLessThan(w.tol ?? 0.012);
  if (!w.open) expect(m.volume(), 'volume positivo').toBeGreaterThan(0);
  return m;
}
/** carrega as letras usadas por text() e textShape() */
export const loadFonts = () => setFonts(JSON.parse(readFileSync(new URL('../src/assets/fonts.json', import.meta.url), 'utf8')));
/** relevos guardados, usados por reliefMaps() */
export const loadReliefs = () => setReliefs(JSON.parse(readFileSync(new URL('../src/assets/relevos.json', import.meta.url), 'utf8')));
/** carrega a base do corpo humano como o aplicativo faz */
export function loadHuman() {
  const raw = Buffer.from(readFileSync(new URL('../public/human.txt', import.meta.url), 'utf8'), 'base64');
  let b: Uint8Array;
  try {
    b = gunzipSync(raw);
  } catch {
    b = raw;
  }
  setHumanData(new Uint8Array(b));
}
