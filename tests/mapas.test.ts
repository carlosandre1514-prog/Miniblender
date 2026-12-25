// Percorre o mapa como um jogador percorreria: tudo que importa tem caminho, ninguém escapa pelos muros e nenhum time larga na frente.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { loadFonts } from './ajuda.ts';

test('Doca 7: caminhos, muros e distâncias', async () => {
  await initManifold();
  loadFonts();
  const r: any = await execute({ code: readFileSync(process.env.MAPA ?? 'recipes/mapas/doca7.js', 'utf8'), params: {} }, () => {});
  // colunas de colisão
  const q = 0.2,
    X0 = -39,
    Z0 = -32,
    W = 390,
    H = 320,
    col: number[][] = Array.from({ length: W * H }, () => []);
  for (const o of r.objs)
    if (o.id.startsWith('COLISAO_')) {
      const m = r.meshes[o.mesh];
      for (let f = 0; f + 1 < m.S.length; f++)
        for (let k = m.S[f] + 1; k + 1 < m.S[f + 1]; k++) {
          const [a, b, c] = [m.C[m.S[f]], m.C[k], m.C[k + 1]].map((v) => [m.P[3 * v], m.P[3 * v + 1], m.P[3 * v + 2]]);
          const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
          if (Math.abs(d) < 1e-7) continue;
          const nyU = -d,
            u = [b[1] - a[1], b[2] - a[2]],
            n = Math.hypot(
              d,
              (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]),
              (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]),
            ),
            ny = nyU / n;
          const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - 0.0131 - X0) / q - 0.5)),
            i1 = Math.min(W - 1, Math.floor((Math.max(a[0], b[0], c[0]) - 0.0131 - X0) / q - 0.5)),
            j0 = Math.max(0, Math.ceil((Math.min(a[2], b[2], c[2]) - 0.0173 - Z0) / q - 0.5)),
            j1 = Math.min(H - 1, Math.floor((Math.max(a[2], b[2], c[2]) - 0.0173 - Z0) / q - 0.5));
          for (let j = j0; j <= j1; j++)
            for (let i = i0; i <= i1; i++) {
              const x = X0 + (i + 0.5) * q + 0.0131,
                z = Z0 + (j + 0.5) * q + 0.0173,
                w1 = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d,
                w2 = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
              if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
              col[j * W + i].push(a[1] + w1 * (b[1] - a[1]) + w2 * (c[1] - a[1]), ny);
            }
        }
    }
  // trechos cheios por coluna
  const cheio: [number, number][][] = col.map((h) => {
    const e: [number, number][] = [];
    for (let i = 0; i < h.length; i += 2) e.push([h[i], h[i + 1] > 0 ? 1 : -1]);
    e.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const s: [number, number][] = [];
    let n = 0,
      y0 = 0;
    for (const [y, d] of e) {
      if (d < 0) {
        if (n === 0) y0 = y;
        n++;
      } else {
        n--;
        if (n === 0) s.push([y0, y]);
        if (n < 0) n = 0;
      }
    }
    const o: [number, number][] = [];
    for (const t of s) {
      const p = o.at(-1);
      if (p && t[0] <= p[1] + 0.02) p[1] = Math.max(p[1], t[1]);
      else o.push([...t]);
    }
    return o;
  });
  const viz: [number, number][] = [];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= 3) viz.push([i, j]);
  const livre = (i: number, j: number, y: number, alt = 1.75) =>
    viz.every(([a, b]) => {
      const c = cheio[(j + b) * W + i + a];
      return c && !c.some(([p, t]) => t > y + 0.42 && p < y + alt);
    });
  // níveis onde cabe uma pessoa em pé
  const niv: number[][] = Array.from({ length: W * H }, () => []);
  for (let j = 2; j < H - 2; j++)
    for (let i = 2; i < W - 2; i++) for (const [, t] of cheio[j * W + i]) if (livre(i, j, t)) niv[j * W + i].push(t);
  const chave = (c: number, k: number) => c * 8 + k;
  const anda = (x: number, z: number, y: number, pulo: number) => {
    // Dijkstra simples em balde
    const D2 = new Float32Array(W * H * 8).fill(1e9),
      i = Math.floor((x - X0) / q),
      j = Math.floor((z - Z0) / q),
      c = j * W + i,
      k = niv[c].findIndex((t) => Math.abs(t - y) < 0.4);
    if (k < 0) return D2;
    const B: number[][] = [[chave(c, k)]];
    D2[chave(c, k)] = 0;
    for (let b = 0; b < B.length; b++)
      for (const u of B[b] ?? []) {
        if (D2[u] < b * 0.1 - 0.1) continue;
        const cu = u >> 3,
          yu = niv[cu][u & 7];
        for (const R of pulo > 0.5 ? [1, 4] : [1])
          for (let dj = -R; dj <= R; dj += R === 1 ? 1 : 2)
            for (let di = -R; di <= R; di += R === 1 ? 1 : 2)
              if (di || dj) {
                const cv = cu + dj * W + di,
                  N = niv[cv];
                if (!N) continue;
                for (let kv = 0; kv < N.length && kv < 8; kv++) {
                  const dy = N[kv] - yu,
                    alto = Math.max(yu, N[kv]);
                  if (dy > (R === 1 ? 0.42 : pulo) || dy < -4.5 || (R > 1 && Math.abs(dy) < 0.42)) continue;
                  // nada no caminho acima do ponto mais alto
                  if (Math.abs(dy) > 0.42) {
                    let ok = true;
                    for (let t = 0; t <= R && ok; t++) {
                      const c2 = cu + Math.round((dj * t) / R) * W + Math.round((di * t) / R);
                      if (cheio[c2].some(([p, q2]) => q2 > alto + 0.1 && p < alto + 1.6)) ok = false;
                    }
                    if (!ok) continue;
                  }
                  const nd = D2[u] + q * Math.hypot(di, dj),
                    v = chave(cv, kv);
                  if (nd < D2[v] - 1e-4) {
                    D2[v] = nd;
                    const bb = Math.floor(nd / 0.1);
                    (B[bb] ??= []).push(v);
                  }
                }
              }
      }
    return D2;
  };
  const pt: Record<string, any> = {};
  for (const o of r.objs) if (/^(NASCE|BOMBA|LUGAR)/.test(o.id)) pt[o.id] = o.at;
  const val = (D2: Float32Array, p: number[]) => {
    const c = Math.floor((p[2] - Z0) / q) * W + Math.floor((p[0] - X0) / q);
    let m = 1e9;
    for (let dj = -4; dj <= 4; dj++)
      for (let di = -4; di <= 4; di++) {
        const e = c + dj * W + di;
        niv[e]?.forEach((t, k) => {
          if (Math.abs(t - p[1]) < 0.5) m = Math.min(m, D2[chave(e, k)]);
        });
      }
    return m;
  };
  const AT = anda(pt.NASCE_ATAQUE_3[0], pt.NASCE_ATAQUE_3[2], 0, 0.4),
    DE = anda(pt.NASCE_DEFESA_3[0], pt.NASCE_DEFESA_3[2], 0, 0.4),
    PU = anda(pt.NASCE_ATAQUE_3[0], pt.NASCE_ATAQUE_3[2], 0, 1.25);
  const nomes = Object.keys(pt);
  expect(nomes.filter((k) => /^NASCE_ATAQUE/.test(k)).length).toBe(8);
  expect(nomes.filter((k) => /^NASCE_DEFESA/.test(k)).length).toBe(8);
  // tudo se alcança andando, partindo de qualquer um dos dois lados
  expect(nomes.filter((k) => val(AT, pt[k]) > 200 || val(DE, pt[k]) > 200)).toEqual([]);
  // o ataque leva mais tempo que a defesa, e parecido, até as duas bombas
  const [aa, ab, da, db] = [val(AT, pt.BOMBA_A), val(AT, pt.BOMBA_B), val(DE, pt.BOMBA_A), val(DE, pt.BOMBA_B)];
  expect(Math.abs(aa - ab)).toBeLessThan(10);
  expect(Math.abs(da - db)).toBeLessThan(10);
  expect(Math.min(aa, ab) - Math.max(da, db)).toBeGreaterThan(15);
  // nem pulando se chega à beirada do terreno, fora dos muros, nem em cima dos telhados
  let borda = 0,
    telhado = 0;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++)
      niv[j * W + i].forEach((t, k) => {
        if (k > 7 || PU[chave(j * W + i, k)] > 1e8) return;
        if (i < 3 || j < 3 || i > W - 4 || j > H - 4) borda++;
        if (t > 4.9) telhado++;
      });
  expect(borda).toBe(0);
  expect(telhado * q * q).toBeLessThan(1);
}, 120000);
