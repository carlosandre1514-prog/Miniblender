import { Mesh, triangulateCorners } from './mesh.ts';
import { DEG } from './math.ts';
import { packCharts } from './pack2d.ts';

export interface UVInfo {
  charts: number;
  /** unidades de UV por metro */ density: number;
  coverage: number;
  flipped: number;
  stretch: number;
}
export interface UnwrapOpts {
  cone?: number;
  pad?: number;
  useSt?: boolean;
  keep?: boolean;
  weights?: Record<string, number>;
  /** lado da grade de encaixe; pad é sempre em 1/1024 da textura */ grid?: number;
  /** arestas que uma ilha pode atravessar mesmo sendo vivas */ ease?: Uint8Array;
  /** aceita tiras estreitas e peças pequenas com coordenadas de construção */ thin?: boolean;
  /** parte a ilha comprida demais para o quadrado que a área da peça pede: sozinha, ela mandaria no tamanho de todas */ fit?: boolean;
  /** não tolera nenhuma dobra nem sobreposição: corta a ilha até ficar limpa */ strict?: boolean;
}

/** Abre a malha em ilhas quase sem distorção e empacota num quadrado 0..1. Devolve UV por canto. */
export function unwrap(m: Mesh, o: UnwrapOpts = {}): { mesh: Mesh; info: UVInfo } {
  const { P, S, C, nF, nV } = m,
    t = m.topo,
    FN = m.faceNormals(),
    nC = C.length,
    uv = new Float32Array(nC * 2);
  if (!nF) return { mesh: m.share({ uv }), info: { charts: 0, density: 1, coverage: 0, flipped: 0, stretch: 1 } };
  const chart = new Int32Array(nF).fill(-1),
    cos = Math.cos((o.cone ?? 62) * DEG),
    hardCos = Math.cos(Math.max(m.smooth, 48) * DEG);
  let nc = 0;
  const kind: number[] = [];
  let totA = 0;
  for (let f = 0; f < nF; f++) totA += FN[4 * f + 3];
  const { tri, face: tf } = triangulateCorners(m),
    triS = new Int32Array(nF + 1).fill(0);
  for (const f of tf) triS[f + 1]++;
  for (let f = 0; f < nF; f++) triS[f + 1] += triS[f];
  // 1) regiões com coordenadas de construção métricas (tubos, tornos, extrusões)
  if (m.st && o.useSt !== false) {
    const st = m.st,
      good = new Uint8Array(nF);
    for (let f = 0; f < nF; f++) {
      let ok = 1,
        sum = 0;
      const s = S[f],
        e = S[f + 1];
      for (let c = s; c < e; c++) {
        const d = c + 1 < e ? c + 1 : s,
          a = 3 * C[c],
          b = 3 * C[d],
          l = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]),
          q = Math.hypot(st[2 * c] - st[2 * d], st[2 * c + 1] - st[2 * d + 1]);
        sum += st[2 * c] * st[2 * d + 1] - st[2 * d] * st[2 * c + 1];
        if (l > 1e-9 && (q < l * 0.42 || q > l * 2.4)) ok = 0;
      }
      const r = Math.abs(sum) / 2 / (FN[4 * f + 3] || 1e-30);
      if (r < 0.4 || r > 2.5) ok = 0;
      // nenhum pedaço da face pode virar do avesso
      for (let q = triS[f]; ok && q < triS[f + 1]; q++) {
        const a = 2 * tri[3 * q],
          b = 2 * tri[3 * q + 1],
          d = 2 * tri[3 * q + 2];
        if (((st[b] - st[a]) * (st[d + 1] - st[a + 1]) - (st[d] - st[a]) * (st[b + 1] - st[a + 1])) * sum < 0) ok = 0;
      }
      good[f] = ok && (sum < 0 ? 2 : 1);
    }
    const size = 1e-4 * Math.sqrt(totA),
      tmp: number[] = [];
    for (let f0 = 0; f0 < nF; f0++) {
      if (chart[f0] >= 0 || !good[f0]) continue;
      const id = nc,
        st0 = [f0];
      chart[f0] = id;
      tmp.length = 0;
      let area = 0,
        x0 = Infinity,
        x1 = -Infinity,
        y0 = Infinity,
        y1 = -Infinity,
        sa = 0;
      while (st0.length) {
        const f = st0.pop()!;
        tmp.push(f);
        area += FN[4 * f + 3];
        for (let c = S[f], s = S[f], e = S[f + 1]; c < e; c++) {
          const u = st[2 * c],
            v = st[2 * c + 1],
            d = c + 1 < e ? c + 1 : s;
          if (u < x0) x0 = u;
          if (u > x1) x1 = u;
          if (v < y0) y0 = v;
          if (v > y1) y1 = v;
          sa += (u * st[2 * d + 1] - st[2 * d] * v) / 2;
          const g = t.ce[c];
          if (t.cnt[g] !== 2) continue;
          const h = t.f0[g] === f ? t.f1[g] : t.f0[g];
          if (chart[h] >= 0 || good[h] !== good[f] || m.G[h] !== m.G[f]) continue;
          let k = S[h];
          while (t.ce[k] !== g) k++;
          const k1 = t.next(k),
            [ka, kb] = C[k] === C[c] ? [k, k1] : [k1, k];
          if (
            Math.abs(st[2 * ka] - u) + Math.abs(st[2 * ka + 1] - v) < size &&
            Math.abs(st[2 * kb] - st[2 * d]) + Math.abs(st[2 * kb + 1] - st[2 * d + 1]) < size
          ) {
            chart[h] = id;
            st0.push(h);
          }
        }
      }
      const box = (x1 - x0) * (y1 - y0),
        w = Math.min(x1 - x0, y1 - y0);
      if (
        o.thin
          ? tmp.length < 2 || Math.abs(sa) > box * 1.02 || area < box * 0.3
          : area < totA * 0.004 || tmp.length < 4 || Math.abs(sa) > box * 1.02 || w < Math.sqrt(totA) * 0.004
      ) {
        for (const f of tmp) {
          chart[f] = -1;
          good[f] = 0;
        }
        continue;
      }
      // tiras longas são cortadas em pedaços para aproveitar melhor o quadrado
      const lg = Math.max(x1 - x0, y1 - y0),
        k = Math.max(1, Math.min(16, Math.round(lg / (0.95 * Math.sqrt(totA))))),
        ax = x1 - x0 > y1 - y0 ? 0 : 1,
        a0 = ax ? y0 : x0;
      for (const f of tmp) {
        let q = 0;
        for (let c = S[f]; c < S[f + 1]; c++) q += st[2 * c + ax];
        chart[f] = nc + Math.min(k - 1, Math.max(0, Math.floor(((q / (S[f + 1] - S[f]) - a0) / lg) * k)));
      }
      for (let i = 0; i < k; i++) kind.push(sa < 0 ? 2 : 1);
      nc += k;
    }
  }
  // 2) crescimento por cone de normais, com normais suavizadas para não estilhaçar relevo fino
  const N = new Float32Array(nF * 3);
  for (let f = 0; f < nF; f++) for (let k = 0; k < 3; k++) N[3 * f + k] = FN[4 * f + k];
  if (nF > 3000)
    for (let it = 0; it < 4; it++) {
      const Q = new Float32Array(nF * 3);
      for (let f = 0; f < nF; f++) for (let k = 0; k < 3; k++) Q[3 * f + k] = N[3 * f + k] * (FN[4 * f + 3] + 1e-12);
      for (let e = 0; e < t.nE; e++) {
        if (t.cnt[e] !== 2) continue;
        const a = t.f0[e],
          b = t.f1[e],
          d = FN[4 * a] * FN[4 * b] + FN[4 * a + 1] * FN[4 * b + 1] + FN[4 * a + 2] * FN[4 * b + 2];
        if (d < 0.7) continue;
        for (let k = 0; k < 3; k++) {
          Q[3 * a + k] += N[3 * b + k] * FN[4 * b + 3];
          Q[3 * b + k] += N[3 * a + k] * FN[4 * a + 3];
        }
      }
      for (let f = 0; f < nF; f++) {
        const l = Math.hypot(Q[3 * f], Q[3 * f + 1], Q[3 * f + 2]) || 1;
        for (let k = 0; k < 3; k++) N[3 * f + k] = Q[3 * f + k] / l;
      }
    }
  const cen = new Float32Array(nF * 3);
  for (let f = 0; f < nF; f++) {
    const c = m.faceCenter(f);
    cen[3 * f] = c[0];
    cen[3 * f + 1] = c[1];
    cen[3 * f + 2] = c[2];
  }
  const flat = new Float32Array(nF).fill(1);
  for (let e = 0; e < t.nE; e++)
    if (t.cnt[e] === 2) {
      const a = t.f0[e],
        b = t.f1[e],
        d = N[3 * a] * N[3 * b] + N[3 * a + 1] * N[3 * b + 1] + N[3 * a + 2] * N[3 * b + 2];
      if (d < flat[a]) flat[a] = d;
      if (d < flat[b]) flat[b] = d;
    }
  const score = new Float32Array(nF);
  for (let f = 0; f < nF; f++) score[f] = FN[4 * f + 3] * Math.max(0.01, flat[f]) ** 8;
  const seeds = Uint32Array.from({ length: nF }, (_, i) => i).sort((a, b) => score[b] - score[a]);
  const hp = new Heap(nF + 1),
    inq = new Int32Array(nF).fill(-1),
    R = Math.sqrt(totA) * 0.6,
    nrm: number[][] = kind.map(() => [0, 0, 0]),
    first = nc;
  for (let si = 0; si < nF; si++) {
    const s0 = seeds[si];
    if (chart[s0] >= 0) continue;
    const id = nc++;
    kind.push(0);
    let sx = 0,
      sy = 0,
      sz = 0;
    const nx0 = N[3 * s0],
      ny0 = N[3 * s0 + 1],
      nz0 = N[3 * s0 + 2];
    hp.n = 0;
    hp.push(0, s0);
    inq[s0] = id;
    while (hp.n > 0) {
      const f = hp.pop();
      if (chart[f] >= 0) continue;
      let l = Math.hypot(sx, sy, sz);
      if (l > 0) {
        const d = (N[3 * f] * sx + N[3 * f + 1] * sy + N[3 * f + 2] * sz) / l,
          d0 = N[3 * f] * nx0 + N[3 * f + 1] * ny0 + N[3 * f + 2] * nz0;
        if (d < cos || d0 < cos - 0.25) {
          inq[f] = -1;
          continue;
        }
      }
      chart[f] = id;
      const a = FN[4 * f + 3] + 1e-14;
      sx += N[3 * f] * a;
      sy += N[3 * f + 1] * a;
      sz += N[3 * f + 2] * a;
      l = Math.hypot(sx, sy, sz) || 1;
      for (let c = S[f]; c < S[f + 1]; c++) {
        const e = t.ce[c];
        if (t.cnt[e] !== 2) continue;
        const h = t.f0[e] === f ? t.f1[e] : t.f0[e];
        if (chart[h] >= 0 || inq[h] === id || m.G[h] !== m.G[f]) continue;
        const dh = FN[4 * f] * FN[4 * h] + FN[4 * f + 1] * FN[4 * h + 1] + FN[4 * f + 2] * FN[4 * h + 2];
        if (dh < hardCos && !o.ease?.[e]) continue;
        const d = (N[3 * h] * sx + N[3 * h + 1] * sy + N[3 * h + 2] * sz) / l;
        if (d < cos) continue;
        inq[h] = id;
        const r = Math.hypot(cen[3 * h] - cen[3 * s0], cen[3 * h + 1] - cen[3 * s0 + 1], cen[3 * h + 2] - cen[3 * s0 + 2]) / R;
        hp.push(1 - d + r * 0.25, h);
      }
    }
    const l = Math.hypot(sx, sy, sz) || 1;
    nrm.push([sx / l, sy / l, sz / l]);
  }
  // 3) ilhas pequenas vão para a vizinha com maior fronteira, se couberem no cone dela
  const cA: number[] = new Array(nc).fill(0),
    cN = new Int32Array(nc);
  for (let f = 0; f < nF; f++) {
    cA[chart[f]] += FN[4 * f + 3];
    cN[chart[f]]++;
  }
  const faces: number[][] = Array.from({ length: nc }, () => []);
  for (let f = 0; f < nF; f++) faces[chart[f]].push(f);
  const ord = Array.from({ length: nc - first }, (_, i) => first + i)
    .filter((c) => cA[c] < totA * 0.01 || cN[c] < 12)
    .sort((a, b) => cA[a] - cA[b]);
  for (const c of ord) {
    const bl = new Map<number, number>();
    for (const f of faces[c])
      for (let k = S[f]; k < S[f + 1]; k++) {
        const e = t.ce[k];
        if (t.cnt[e] !== 2) continue;
        const h = t.f0[e] === f ? t.f1[e] : t.f0[e],
          d = chart[h];
        if (d === c || d < first || m.G[h] !== m.G[f]) continue;
        if (FN[4 * f] * FN[4 * h] + FN[4 * f + 1] * FN[4 * h + 1] + FN[4 * f + 2] * FN[4 * h + 2] < hardCos - 0.15 && !o.ease?.[e])
          continue;
        const a = 3 * t.ea[e],
          b = 3 * t.eb[e];
        bl.set(d, (bl.get(d) ?? 0) + Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]));
      }
    for (const [d] of [...bl].sort((a, b) => b[1] - a[1])) {
      const q = nrm[d];
      if (faces[c].every((f) => FN[4 * f] * q[0] + FN[4 * f + 1] * q[1] + FN[4 * f + 2] * q[2] > 0.26)) {
        for (const f of faces[c]) {
          chart[f] = d;
          faces[d].push(f);
        }
        cA[d] += cA[c];
        faces[c] = [];
        break;
      }
    }
  }
  // 4) parametrização: projeção + relaxamento de comprimento (PBD), com correção de triângulos virados
  const loc = new Int32Array(nV).fill(-1),
    stamp = new Int32Array(nV).fill(-1);
  let worst = 1,
    wA = 0,
    flippedA = 0;
  const boxes: { c: number; w: number; h: number; faces: number[]; x: number; y: number; r: boolean }[] = [];
  const grid = new Int32Array(384 * 384),
    tol = o.strict ? 0 : 0.004;
  /** par de faces da ilha que mais cai no mesmo lugar do plano */
  const clash = (F: number[]): [number, number] | null => {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (const f of F)
      for (let k = S[f]; k < S[f + 1]; k++) {
        const x = uv[2 * k],
          y = uv[2 * k + 1];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    if (!(x1 > x0 && y1 > y0)) return null;
    const N = Math.max(96, Math.min(384, Math.ceil(Math.sqrt(F.length) * 12))),
      qx = (N - 1) / (x1 - x0),
      qy = (N - 1) / (y1 - y0),
      hits = new Map<number, number>();
    let hit = 0,
      all = 0;
    grid.fill(-1, 0, N * N);
    for (let i = 0; i < F.length; i++) {
      const f = F[i];
      for (let j = triS[f]; j < triS[f + 1]; j++) {
        const a = 2 * tri[3 * j],
          b = 2 * tri[3 * j + 1],
          d = 2 * tri[3 * j + 2],
          ax = (uv[a] - x0) * qx,
          ay = (uv[a + 1] - y0) * qy,
          bx = (uv[b] - x0) * qx - ax,
          by = (uv[b + 1] - y0) * qy - ay,
          dx = (uv[d] - x0) * qx - ax,
          dy = (uv[d + 1] - y0) * qy - ay,
          det = bx * dy - dx * by;
        if (Math.abs(det) < 1e-9) continue;
        const u0 = Math.ceil(ax + Math.min(0, bx, dx)),
          u1 = Math.floor(ax + Math.max(0, bx, dx)),
          v0 = Math.ceil(ay + Math.min(0, by, dy)),
          v1 = Math.floor(ay + Math.max(0, by, dy));
        for (let y = v0; y <= v1; y++)
          for (let x = u0; x <= u1; x++) {
            const wb = ((x - ax) * dy - dx * (y - ay)) / det,
              wd = (bx * (y - ay) - (x - ax) * by) / det;
            if (wb < 0.01 || wd < 0.01 || wb + wd > 0.99) continue;
            all++;
            const p = y * N + x,
              h = grid[p];
            if (h < 0) grid[p] = i;
            else if (h !== i) {
              hit++;
              const k = h * F.length + i;
              hits.set(k, (hits.get(k) ?? 0) + 1);
            }
          }
      }
    }
    if (hit <= all * tol) return null;
    let bk = -1,
      bn = 0;
    for (const [k, n] of hits)
      if (n > bn) {
        bn = n;
        bk = k;
      }
    return [F[Math.floor(bk / F.length)], F[bk % F.length]];
  };
  /** reparte a ilha em duas: cada face vai com a semente mais perto, andando pela superfície */
  const split = (c: number, a: number, b: number) => {
    const F = faces[c],
      side = new Map<number, number>(),
      hp = new Heap(F.length * 4 + 8);
    hp.push(0, 2 * a);
    hp.push(0, 2 * b + 1);
    while (hp.n) {
      const k = hp.k[0],
        q = hp.pop(),
        f = q >> 1;
      if (side.has(f)) continue;
      side.set(f, q & 1);
      for (let i = S[f]; i < S[f + 1]; i++) {
        const e = t.ce[i];
        if (t.cnt[e] !== 2) continue;
        const h = t.f0[e] === f ? t.f1[e] : t.f0[e];
        if (chart[h] !== c || side.has(h)) continue;
        const bend = 1 - (FN[4 * f] * FN[4 * h] + FN[4 * f + 1] * FN[4 * h + 1] + FN[4 * f + 2] * FN[4 * h + 2]);
        hp.push(
          k + Math.hypot(cen[3 * h] - cen[3 * f], cen[3 * h + 1] - cen[3 * f + 1], cen[3 * h + 2] - cen[3 * f + 2]) * (1 + 2 * bend),
          2 * h + (q & 1),
        );
      }
    }
    const A = F.filter((f) => side.get(f) === 0),
      B = F.filter((f) => side.get(f) === 1),
      Z = F.filter((f) => !side.has(f));
    for (const G of [A, B, Z]) {
      if (!G.length) continue;
      let area = 0;
      for (const f of G) {
        chart[f] = nc;
        area += FN[4 * f + 3];
      }
      faces.push(G);
      kind.push(kind[c]);
      nrm.push([0, 0, 0]);
      cA.push(area);
      nc++;
    }
    faces[c] = [];
  };
  /** face mais longe de f, andando pela ilha */
  const far = (c: number, f0: number): number => {
    const seen = new Set<number>(),
      hp = new Heap(faces[c].length * 3 + 8);
    hp.push(0, f0);
    let last = f0;
    while (hp.n) {
      const k = hp.k[0],
        f = hp.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      last = f;
      for (let i = S[f]; i < S[f + 1]; i++) {
        const e = t.ce[i];
        if (t.cnt[e] !== 2) continue;
        const h = t.f0[e] === f ? t.f1[e] : t.f0[e];
        if (chart[h] === c && !seen.has(h))
          hp.push(k + Math.hypot(cen[3 * h] - cen[3 * f], cen[3 * h + 1] - cen[3 * f + 1], cen[3 * h + 2] - cen[3 * f + 2]), h);
      }
    }
    return last;
  };
  for (let c = 0; c < nc; c++) {
    const F = faces[c];
    if (!F.length) continue;
    if (kind[c]) {
      const s = kind[c] === 2 ? -1 : 1;
      let r = 0,
        q = 0;
      for (const f of F)
        for (let k = S[f], a = S[f], e = S[f + 1]; k < e; k++) {
          const d = k + 1 < e ? k + 1 : a;
          uv[2 * k] = m.st![2 * k] * s;
          uv[2 * k + 1] = m.st![2 * k + 1];
          r += Math.hypot(m.st![2 * k] - m.st![2 * d], m.st![2 * k + 1] - m.st![2 * d + 1]);
          q += Math.hypot(P[3 * C[k]] - P[3 * C[d]], P[3 * C[k] + 1] - P[3 * C[d] + 1], P[3 * C[k] + 2] - P[3 * C[d] + 2]);
        }
      const k = q / (r || 1);
      for (const f of F)
        for (let i = S[f]; i < S[f + 1]; i++) {
          uv[2 * i] *= k;
          uv[2 * i + 1] *= k;
        }
      const z = F.length > 1 && clash(F);
      if (z) {
        split(c, z[0], z[1]);
        continue;
      }
    } else {
      const n = nrm[c];
      let sx = 0,
        sy = 0,
        sz = 0;
      for (const f of F) {
        const a = FN[4 * f + 3];
        sx += FN[4 * f] * a;
        sy += FN[4 * f + 1] * a;
        sz += FN[4 * f + 2] * a;
      }
      const l = Math.hypot(sx, sy, sz) || 1;
      if (l > 1e-12) {
        n[0] = sx / l;
        n[1] = sy / l;
        n[2] = sz / l;
      }
      const ux = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [0, n[2], -n[1]],
        ul = Math.hypot(ux[0], ux[1], ux[2]) || 1,
        tx = ux.map((v) => v / ul),
        ty = [n[1] * tx[2] - n[2] * tx[1], n[2] * tx[0] - n[0] * tx[2], n[0] * tx[1] - n[1] * tx[0]];
      const V: number[] = [];
      for (const f of F)
        for (let k = S[f]; k < S[f + 1]; k++) {
          const v = C[k];
          if (stamp[v] !== c) {
            stamp[v] = c;
            loc[v] = V.length;
            V.push(v);
          }
        }
      const nv = V.length,
        U = new Float64Array(nv * 2);
      for (let i = 0; i < nv; i++) {
        const v = 3 * V[i];
        U[2 * i] = P[v] * tx[0] + P[v + 1] * tx[1] + P[v + 2] * tx[2];
        U[2 * i + 1] = P[v] * ty[0] + P[v + 1] * ty[1] + P[v + 2] * ty[2];
      }
      const E: number[] = [],
        L: number[] = [],
        T: number[] = [];
      const addE = (a: number, b: number) => {
        E.push(loc[a], loc[b]);
        L.push(Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]));
      };
      for (const f of F) {
        const s = S[f],
          e = S[f + 1];
        for (let k = s; k < e; k++) {
          const g = t.ce[k],
            h = t.f0[g] === f ? t.f1[g] : t.f0[g];
          if (t.cnt[g] === 2 && chart[h] === c && h < f) continue;
          addE(C[k], C[k + 1 < e ? k + 1 : s]);
        }
        if (e - s === 4) {
          addE(C[s], C[s + 2]);
          addE(C[s + 1], C[s + 3]);
        } else if (e - s > 4)
          for (let q = triS[f]; q < triS[f + 1]; q++) for (let k = 0; k < 3; k++) addE(C[tri[3 * q + k]], C[tri[3 * q + ((k + 1) % 3)]]);
        for (let q = triS[f]; q < triS[f + 1]; q++) T.push(loc[C[tri[3 * q]]], loc[C[tri[3 * q + 1]]], loc[C[tri[3 * q + 2]]]);
      }
      const val = new Uint16Array(nv);
      for (const v of E) val[v]++;
      const area = (i: number) => {
        const a = 2 * T[i],
          b = 2 * T[i + 1],
          d = 2 * T[i + 2];
        return (U[b] - U[a]) * (U[d + 1] - U[a + 1]) - (U[d] - U[a]) * (U[b + 1] - U[a + 1]);
      };
      let curved = false;
      for (const f of F)
        if (FN[4 * f] * n[0] + FN[4 * f + 1] * n[1] + FN[4 * f + 2] * n[2] < 0.995) {
          curved = true;
          break;
        }
      if (curved) {
        // regiões quase planas andam como peças rígidas: triângulos finos sozinhos não seguram a forma
        const plates: { v: Int32Array; r: Float64Array }[] = [],
          seenF = new Set<number>(),
          inP = new Uint16Array(nv);
        for (const f0 of F.slice().sort((x, y) => FN[4 * y + 3] - FN[4 * x + 3])) {
          if (FN[4 * f0 + 3] < cA[c] * 0.002) break;
          if (seenF.has(f0)) continue;
          const g = [FN[4 * f0], FN[4 * f0 + 1], FN[4 * f0 + 2]],
            q = [f0],
            W = new Set<number>();
          seenF.add(f0);
          while (q.length) {
            const f = q.pop()!;
            for (let k = S[f]; k < S[f + 1]; k++) {
              W.add(loc[C[k]]);
              const e = t.ce[k];
              if (t.cnt[e] !== 2) continue;
              const h = t.f0[e] === f ? t.f1[e] : t.f0[e];
              if (
                chart[h] !== c ||
                seenF.has(h) ||
                FN[4 * h] * g[0] + FN[4 * h + 1] * g[1] + FN[4 * h + 2] * g[2] < (FN[4 * h + 3] < cA[c] * 2e-5 ? 0.99 : 0.9985)
              )
                continue;
              seenF.add(h);
              q.push(h);
            }
          }
          if (W.size < 5) continue;
          const dt = tx[0] * g[0] + tx[1] * g[1] + tx[2] * g[2],
            px = [tx[0] - g[0] * dt, tx[1] - g[1] * dt, tx[2] - g[2] * dt],
            pl = Math.hypot(px[0], px[1], px[2]);
          if (pl < 0.05) continue;
          const [a0, a1, a2] = px.map((v) => v / pl),
            b0 = g[1] * a2 - g[2] * a1,
            b1 = g[2] * a0 - g[0] * a2,
            b2 = g[0] * a1 - g[1] * a0,
            v = Int32Array.from(W),
            r = new Float64Array(v.length * 2);
          let mx = 0,
            my = 0;
          v.forEach((i, j) => {
            const w = 3 * V[i];
            mx += r[2 * j] = P[w] * a0 + P[w + 1] * a1 + P[w + 2] * a2;
            my += r[2 * j + 1] = P[w] * b0 + P[w + 1] * b1 + P[w + 2] * b2;
            inP[i]++;
          });
          for (let j = 0; j < v.length; j++) {
            r[2 * j] -= mx / v.length;
            r[2 * j + 1] -= my / v.length;
          }
          plates.push({ v, r });
        }
        const D = new Float64Array(nv * 2),
          rigid = () => {
            if (!plates.length) return;
            D.fill(0);
            for (const { v, r } of plates) {
              let mx = 0,
                my = 0,
                co = 0,
                si = 0;
              for (const i of v) {
                mx += U[2 * i];
                my += U[2 * i + 1];
              }
              mx /= v.length;
              my /= v.length;
              for (let j = 0; j < v.length; j++) {
                const x = U[2 * v[j]] - mx,
                  y = U[2 * v[j] + 1] - my;
                co += r[2 * j] * x + r[2 * j + 1] * y;
                si += r[2 * j] * y - r[2 * j + 1] * x;
              }
              const h = Math.hypot(co, si) || 1;
              co /= h;
              si /= h;
              for (let j = 0; j < v.length; j++) {
                const i = 2 * v[j];
                D[i] += mx + r[2 * j] * co - r[2 * j + 1] * si - U[i];
                D[i + 1] += my + r[2 * j] * si + r[2 * j + 1] * co - U[i + 1];
              }
            }
            for (let i = 0; i < nv; i++)
              if (inP[i]) {
                U[2 * i] += D[2 * i] / inP[i];
                U[2 * i + 1] += D[2 * i + 1] / inP[i];
              }
          },
          U0 = U.slice(),
          its = nv > 40000 ? 24 : 60,
          relax = (n2: number) => {
            for (let it = 0; it < n2; it++) {
              D.fill(0);
              for (let i = 0; i < L.length; i++) {
                const a = 2 * E[2 * i],
                  b = 2 * E[2 * i + 1],
                  x = U[b] - U[a],
                  y = U[b + 1] - U[a + 1],
                  d = Math.sqrt(x * x + y * y);
                if (d < 1e-12) continue;
                const k = ((d - L[i]) / d) * 0.5;
                D[a] += x * k;
                D[a + 1] += y * k;
                D[b] -= x * k;
                D[b + 1] -= y * k;
              }
              for (let i = 0; i < nv; i++) {
                const w = 1.6 / val[i];
                U[2 * i] += D[2 * i] * w;
                U[2 * i + 1] += D[2 * i + 1] * w;
              }
              rigid();
            }
          };
        const untangle = () => {
          const nb = new Float64Array(nv * 2),
            cn = new Uint16Array(nv),
            bd = new Uint8Array(nv);
          for (const f of F)
            for (let k = S[f]; k < S[f + 1]; k++) {
              const g = t.ce[k],
                h = t.f0[g] === f ? t.f1[g] : t.f0[g];
              if (t.cnt[g] !== 2 || chart[h] !== c) bd[loc[C[k]]] = bd[loc[C[t.next(k)]]] = 1;
            }
          let bad = 0;
          for (let it = 0; it < 40; it++) {
            bad = 0;
            const mk = new Uint8Array(nv);
            for (let i = 0; i < T.length; i += 3)
              if (area(i) <= 0) {
                bad++;
                mk[T[i]] = mk[T[i + 1]] = mk[T[i + 2]] = 1;
              }
            if (!bad) break;
            nb.fill(0);
            cn.fill(0);
            for (let i = 0; i < L.length; i++) {
              const a = E[2 * i],
                b = E[2 * i + 1];
              nb[2 * a] += U[2 * b];
              nb[2 * a + 1] += U[2 * b + 1];
              nb[2 * b] += U[2 * a];
              nb[2 * b + 1] += U[2 * a + 1];
              cn[a]++;
              cn[b]++;
            }
            for (let i = 0; i < nv; i++)
              if (mk[i] && !bd[i]) {
                U[2 * i] += (nb[2 * i] / cn[i] - U[2 * i]) * 0.8;
                U[2 * i + 1] += (nb[2 * i + 1] / cn[i] - U[2 * i + 1]) * 0.8;
              }
          }
          return bad;
        };
        untangle();
        relax(its);
        if (untangle() > T.length / 3 / 20) {
          U.set(U0);
          untangle();
        }
      }
      // face solta e empenada: os dois triângulos se abrem em volta da diagonal
      if (F.length === 1 && T.length === 6 && (area(0) <= 0 || area(3) <= 0)) {
        const s = T.slice(0, 3).filter((v) => T.indexOf(v, 3) >= 3),
          a = T.slice(0, 3).find((v) => !s.includes(v)),
          b = T.slice(3).find((v) => !s.includes(v));
        if (s.length === 2 && a !== undefined && b !== undefined) {
          const D = (i: number, j: number) =>
              Math.hypot(P[3 * V[i]] - P[3 * V[j]], P[3 * V[i] + 1] - P[3 * V[j] + 1], P[3 * V[i] + 2] - P[3 * V[j] + 2]),
            L0 = D(s[0], s[1]) || 1e-9;
          const lay = (v: number, up: number) => {
            const p = D(s[0], v),
              q = D(s[1], v),
              x = (p * p - q * q + L0 * L0) / (2 * L0);
            U[2 * v] = x;
            U[2 * v + 1] = up * Math.sqrt(Math.max(1e-12 * L0 * L0, p * p - x * x));
          };
          U[2 * s[0]] = U[2 * s[0] + 1] = U[2 * s[1] + 1] = 0;
          U[2 * s[1]] = L0;
          lay(a, 1);
          lay(b, -1);
          if (area(0) < 0) for (let i = 0; i < nv; i++) U[2 * i + 1] *= -1;
        }
      }
      let back = 0,
        fold = -1;
      for (let i = 0; i < T.length; i += 3)
        if (area(i) <= 0) {
          const a = 3 * V[T[i]],
            b = 3 * V[T[i + 1]],
            d = 3 * V[T[i + 2]],
            x = P[b] - P[a],
            y = P[b + 1] - P[a + 1],
            z = P[b + 2] - P[a + 2],
            p = P[d] - P[a],
            q = P[d + 1] - P[a + 1],
            r = P[d + 2] - P[a + 2];
          const w = Math.hypot(y * r - z * q, z * p - x * r, x * q - y * p) / 2;
          back += w;
          if (w > 0 && fold < 0) fold = i / 3;
        }
      let er = 0;
      for (let i = 0; i < L.length; i++) {
        const a = 2 * E[2 * i],
          b = 2 * E[2 * i + 1],
          d = Math.hypot(U[a] - U[b], U[a + 1] - U[b + 1]);
        if (L[i] > 1e-12) er += Math.abs(Math.log(Math.max(d, 1e-9) / L[i]));
      }
      for (const f of F)
        for (let k = S[f]; k < S[f + 1]; k++) {
          const i = loc[C[k]];
          uv[2 * k] = U[2 * i];
          uv[2 * k + 1] = U[2 * i + 1];
        }
      if (F.length > 1) {
        let z: [number, number] | null = null;
        if (back > cA[c] * tol) {
          // dobra: corta entre a face virada e a vizinha mais encostada nela
          let f = 0;
          for (let q = 0, j = 0; j < F.length; j++) {
            q += triS[F[j] + 1] - triS[F[j]];
            if (q > fold) {
              f = F[j];
              break;
            }
          }
          let bl = -1,
            bh = -1;
          for (let k = S[f]; k < S[f + 1]; k++) {
            const e = t.ce[k];
            if (t.cnt[e] !== 2) continue;
            const h = t.f0[e] === f ? t.f1[e] : t.f0[e],
              a = 3 * t.ea[e],
              b = 3 * t.eb[e],
              l = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
            if (h !== f && chart[h] === c && l > bl) {
              bl = l;
              bh = h;
            }
          }
          if (bh >= 0) z = [f, bh];
        }
        z ??= clash(F);
        if (z) {
          split(c, z[0], z[1]);
          continue;
        }
      }
      flippedA += back;
      worst += (er / (L.length || 1)) * cA[c];
      wA += cA[c];
    }
    // peso de resolução por grupo e rotação para a menor caixa
    const w = o.weights?.[m.groups[m.G[F[0]]]] ?? 1,
      H: number[] = [];
    if (w !== 1)
      for (const f of F)
        for (let k = S[f]; k < S[f + 1]; k++) {
          uv[2 * k] *= w;
          uv[2 * k + 1] *= w;
        }
    const stepK = Math.max(1, Math.floor(F.length / 1500));
    for (let i = 0; i < F.length; i += stepK) for (let k = S[F[i]]; k < S[F[i] + 1]; k++) H.push(uv[2 * k], uv[2 * k + 1]);
    let ba = 0,
      bb = Infinity;
    if (!kind[c])
      for (let a = 0; a < 90; a += 6) {
        const cs = Math.cos(a * DEG),
          sn = Math.sin(a * DEG);
        let x0 = Infinity,
          x1 = -Infinity,
          y0 = Infinity,
          y1 = -Infinity;
        for (let i = 0; i < H.length; i += 2) {
          const x = H[i] * cs - H[i + 1] * sn,
            y = H[i] * sn + H[i + 1] * cs;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
        const A = (x1 - x0) * (y1 - y0);
        if (A < bb * 0.985) {
          bb = A;
          ba = a;
        }
      }
    const cs = Math.cos(ba * DEG),
      sn = Math.sin(ba * DEG);
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (const f of F)
      for (let k = S[f]; k < S[f + 1]; k++) {
        const x = uv[2 * k] * cs - uv[2 * k + 1] * sn,
          y = uv[2 * k] * sn + uv[2 * k + 1] * cs;
        uv[2 * k] = x;
        uv[2 * k + 1] = y;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    let W = x1 - x0,
      Hh = y1 - y0;
    // argolas e tiras tortas deixam um vazio enorme em volta: em pedaços elas se encaixam
    if (o.strict && F.length > 3 && cA[c] > totA * 4e-4 && cA[c] * w * w < W * Hh * 0.3) {
      const a = far(c, F[0]),
        b = far(c, a);
      if (a !== b) {
        split(c, a, b);
        continue;
      }
    }
    if (o.fit && F.length > 1 && Math.max(W, Hh) > 1.35 * w * Math.sqrt(totA)) {
      // só vale se as faces deixarem: uma faixa feita de faces compridas continuaria do mesmo tamanho
      const ax = W > Hh ? 0 : 1;
      let a = F[0],
        b = F[0],
        lo = Infinity,
        hi = -Infinity,
        long = 0;
      for (const f of F) {
        let p = Infinity,
          q = -Infinity;
        for (let k = S[f]; k < S[f + 1]; k++) {
          const x = uv[2 * k + ax];
          if (x < p) p = x;
          if (x > q) q = x;
        }
        long = Math.max(long, q - p);
        if (p + q < lo) ((lo = p + q), (a = f));
        if (p + q > hi) ((hi = p + q), (b = f));
      }
      if (a !== b && long < 0.7 * Math.max(W, Hh)) {
        split(c, a, b);
        continue;
      }
    }
    const rot = W > Hh;
    for (const f of F)
      for (let k = S[f]; k < S[f + 1]; k++) {
        const x = uv[2 * k] - x0,
          y = uv[2 * k + 1] - y0;
        if (rot) {
          uv[2 * k] = Hh - y;
          uv[2 * k + 1] = x;
        } else {
          uv[2 * k] = x;
          uv[2 * k + 1] = y;
        }
      }
    if (rot) {
      const q = W;
      W = Hh;
      Hh = q;
    }
    boxes.push({ c, w: W, h: Hh, faces: F, x: 0, y: 0, r: false });
  }
  // grade mais fina só quando há muitas ilhas: poucas ilhas cabem bem numa grade grossa, que é bem mais rápida
  const nb = boxes.length,
    r = pack(m, uv, boxes, o.pad ?? 2, tri, triS, o.grid ?? (nb <= 48 ? 256 : nb <= 400 ? 512 : 1024));
  return {
    mesh: m.share({ uv: r.uv }),
    info: { charts: boxes.length, density: r.scale, coverage: r.cover, flipped: flippedA / totA, stretch: 1 + (worst - 1) / (wA || 1) },
  };
}

/** fila de prioridade: menor chave primeiro */
class Heap {
  n = 0;
  k: Float64Array;
  v: Int32Array;
  constructor(cap: number) {
    this.k = new Float64Array(cap);
    this.v = new Int32Array(cap);
  }
  push(k: number, v: number) {
    if (this.n === this.k.length) {
      const a = new Float64Array(2 * this.n),
        b = new Int32Array(2 * this.n);
      a.set(this.k);
      b.set(this.v);
      this.k = a;
      this.v = b;
    }
    let i = this.n++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.k[p] <= k) break;
      this.k[i] = this.k[p];
      this.v[i] = this.v[p];
      i = p;
    }
    this.k[i] = k;
    this.v[i] = v;
  }
  pop(): number {
    const r = this.v[0],
      n = --this.n;
    if (n > 0) {
      const k = this.k[n],
        v = this.v[n];
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && this.k[c + 1] < this.k[c]) c++;
        if (this.k[c] >= k) break;
        this.k[i] = this.k[c];
        this.v[i] = this.v[c];
        i = c;
      }
      this.k[i] = k;
      this.v[i] = v;
    }
    return r;
  }
}

/** Encaixa as ilhas no quadrado 0..1 pelas formas de verdade. */
function pack(
  m: Mesh,
  uv: Float32Array,
  B: { w: number; h: number; faces: number[]; x: number; y: number; r: boolean }[],
  pad: number,
  tri: Uint32Array,
  triS: Int32Array,
  grid: number,
): { uv: Float32Array; scale: number; cover: number } {
  const { S } = m;
  let A = 0;
  const C = B.map((b) => {
    let n = 0;
    for (const f of b.faces) n += triS[f + 1] - triS[f];
    const T = new Float32Array(6 * n);
    let k = 0;
    for (const f of b.faces)
      for (let q = triS[f]; q < triS[f + 1]; q++) {
        for (let j = 0; j < 3; j++) {
          const c = 2 * tri[3 * q + j];
          T[k + 2 * j] = uv[c];
          T[k + 2 * j + 1] = uv[c + 1];
        }
        A += Math.abs((T[k + 2] - T[k]) * (T[k + 5] - T[k + 1]) - (T[k + 4] - T[k]) * (T[k + 3] - T[k + 1])) / 2;
        k += 6;
      }
    return { tri: T, w: b.w, h: b.h };
  });
  const r = packCharts(C, Math.max(1, Math.round((pad * grid) / 1024)), grid),
    out = new Float32Array(uv.length),
    W = r.size;
  B.forEach((b, i) => {
    const x = r.at[3 * i],
      y = r.at[3 * i + 1],
      t = r.at[3 * i + 2];
    for (const f of b.faces)
      for (let k = S[f]; k < S[f + 1]; k++) {
        const u = uv[2 * k],
          v = uv[2 * k + 1];
        out[2 * k] = Math.min(1, Math.max(0, ((t ? b.h - v : u) * r.scale + x) / W));
        out[2 * k + 1] = Math.min(1, Math.max(0, ((t ? u : v) * r.scale + y) / W));
      }
  });
  return { uv: out, scale: r.scale / W, cover: (A * r.scale * r.scale) / (W * W) };
}
