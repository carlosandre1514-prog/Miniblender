import { Mesh, triangulateCorners } from './mesh.ts';
import { DEG } from './math.ts';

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
      good[f] = ok;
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
          if (chart[h] >= 0 || !good[h] || m.G[h] !== m.G[f]) continue;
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
      if (area < totA * 0.004 || tmp.length < 4 || Math.abs(sa) > box * 1.02 || w < Math.sqrt(totA) * 0.004) {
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
  const hk = new Float64Array(nF + 1),
    hv = new Int32Array(nF + 1),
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
      sz = 0,
      n = 0;
    const push = (k: number, v: number) => {
        let i = n++;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (hk[p] <= k) break;
          hk[i] = hk[p];
          hv[i] = hv[p];
          i = p;
        }
        hk[i] = k;
        hv[i] = v;
      },
      pop = () => {
        const r = hv[0];
        n--;
        if (n > 0) {
          const k = hk[n],
            v = hv[n];
          let i = 0;
          for (;;) {
            let c = 2 * i + 1;
            if (c >= n) break;
            if (c + 1 < n && hk[c + 1] < hk[c]) c++;
            if (hk[c] >= k) break;
            hk[i] = hk[c];
            hv[i] = hv[c];
            i = c;
          }
          hk[i] = k;
          hv[i] = v;
        }
        return r;
      };
    const nx0 = N[3 * s0],
      ny0 = N[3 * s0 + 1],
      nz0 = N[3 * s0 + 2];
    push(0, s0);
    inq[s0] = id;
    const mem: number[] = [];
    while (n > 0) {
      const f = pop();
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
      mem.push(f);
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
        if (dh < hardCos) continue;
        const d = (N[3 * h] * sx + N[3 * h + 1] * sy + N[3 * h + 2] * sz) / l;
        if (d < cos) continue;
        inq[h] = id;
        const r = Math.hypot(cen[3 * h] - cen[3 * s0], cen[3 * h + 1] - cen[3 * s0 + 1], cen[3 * h + 2] - cen[3 * s0 + 2]) / R;
        push(1 - d + r * 0.25, h);
      }
    }
    const l = Math.hypot(sx, sy, sz) || 1;
    nrm.push([sx / l, sy / l, sz / l]);
  }
  // 3) ilhas pequenas vão para a vizinha com maior fronteira, se couberem no cone dela
  const cA = new Float64Array(nc),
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
        if (FN[4 * f] * FN[4 * h] + FN[4 * f + 1] * FN[4 * h + 1] + FN[4 * f + 2] * FN[4 * h + 2] < hardCos - 0.15) continue;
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
  const { tri, face: tf } = triangulateCorners(m),
    triS = new Int32Array(nF + 1).fill(0);
  for (const f of tf) triS[f + 1]++;
  for (let f = 0; f < nF; f++) triS[f + 1] += triS[f];
  for (let c = 0; c < nc; c++) {
    const F = faces[c];
    if (!F.length) continue;
    if (c < first) {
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
        const D = new Float64Array(nv * 2),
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
          flippedA += Math.hypot(y * r - z * q, z * p - x * r, x * q - y * p) / 2;
        }
      let er = 0;
      for (let i = 0; i < L.length; i++) {
        const a = 2 * E[2 * i],
          b = 2 * E[2 * i + 1],
          d = Math.hypot(U[a] - U[b], U[a + 1] - U[b + 1]);
        if (L[i] > 1e-12) er += Math.abs(Math.log(Math.max(d, 1e-9) / L[i]));
      }
      worst += (er / (L.length || 1)) * cA[c];
      wA += cA[c];
      for (const f of F)
        for (let k = S[f]; k < S[f + 1]; k++) {
          const i = loc[C[k]];
          uv[2 * k] = U[2 * i];
          uv[2 * k + 1] = U[2 * i + 1];
        }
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
    if (c >= first)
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
  const r = pack(m, uv, boxes, o.pad ?? 2, tri, triS);
  return {
    mesh: m.share({ uv: r.uv }),
    info: { charts: boxes.length, density: r.scale, coverage: r.cover, flipped: flippedA / totA, stretch: 1 + (worst - 1) / (wA || 1) },
  };
}

/** Empacota pelas silhuetas (horizonte): cada ilha desce até encostar nas anteriores. */
function pack(
  m: Mesh,
  uv: Float32Array,
  B: { w: number; h: number; faces: number[]; x: number; y: number; r: boolean }[],
  pad: number,
  tri: Uint32Array,
  triS: Int32Array,
): { uv: Float32Array; scale: number; cover: number } {
  const W = B.length > 500 ? 512 : 1024,
    { S } = m;
  let A = 0;
  for (const b of B) {
    let a = 0;
    for (const f of b.faces)
      for (let q = triS[f]; q < triS[f + 1]; q++) {
        const i = 2 * tri[3 * q],
          j = 2 * tri[3 * q + 1],
          k = 2 * tri[3 * q + 2];
        a += Math.abs((uv[j] - uv[i]) * (uv[k + 1] - uv[i + 1]) - (uv[k] - uv[i]) * (uv[j + 1] - uv[i + 1])) / 2;
      }
    A += a;
  }
  const ord = B.map((_, i) => i).sort((a, b) => B[b].h - B[a].h || B[b].w - B[a].w),
    per = B.reduce((s, b) => s + b.w + b.h, 0);
  const prof = (b: (typeof B)[0], s: number) => {
    const w = Math.max(1, Math.ceil(b.w * s)),
      lo = new Float32Array(w).fill(1e9),
      hi = new Float32Array(w).fill(-1e9);
    for (const f of b.faces) {
      const a = S[f],
        e = S[f + 1];
      for (let k = a; k < e; k++) {
        const d = k + 1 < e ? k + 1 : a;
        let x0 = uv[2 * k] * s,
          y0 = uv[2 * k + 1] * s,
          x1 = uv[2 * d] * s,
          y1 = uv[2 * d + 1] * s;
        if (x0 > x1) {
          let q = x0;
          x0 = x1;
          x1 = q;
          q = y0;
          y0 = y1;
          y1 = q;
        }
        const i0 = Math.max(0, Math.floor(x0)),
          i1 = Math.min(w - 1, Math.floor(x1));
        for (let i = i0; i <= i1; i++) {
          const xa = Math.max(x0, i),
            xb = Math.min(x1, i + 1),
            g = (y1 - y0) / (x1 - x0 || 1),
            ya = x1 - x0 < 1e-9 ? Math.min(y0, y1) : y0 + (xa - x0) * g,
            yb = x1 - x0 < 1e-9 ? Math.max(y0, y1) : y0 + (xb - x0) * g;
          if (Math.min(ya, yb) < lo[i]) lo[i] = Math.min(ya, yb);
          if (Math.max(ya, yb) > hi[i]) hi[i] = Math.max(ya, yb);
        }
      }
    }
    return { w, lo, hi };
  };
  const tryPack = (s: number) => {
    const hz = new Float32Array(W);
    let top = 0;
    const R: [number, number, number][] = [];
    for (const i of ord) {
      const b = B[i],
        p = prof(b, s),
        w = p.w + pad;
      if (w > W) return null;
      let bx = 0,
        by = Infinity,
        bs = Infinity;
      const stp = w > 200 ? 4 : w > 40 ? 2 : 1;
      for (let x = 0; x + w <= W; x += stp) {
        let y = 0;
        for (let j = 0; j < p.w; j++) {
          if (p.hi[j] < -1e8) continue;
          const q = hz[x + j] - p.lo[j];
          if (q > y) y = q;
          if (y >= bs) break;
        }
        if (y >= bs) continue;
        let waste = 0;
        for (let j = 0; j < p.w; j += 2) if (p.hi[j] > -1e8) waste += y + p.lo[j] - hz[x + j];
        const sc = y + (waste / (p.w / 2 + 1)) * 0.35;
        if (sc < bs) {
          bs = sc;
          by = y;
          bx = x;
        }
      }
      let h = 0;
      for (let j = 0; j < p.w; j++) {
        if (p.hi[j] < -1e8) continue;
        const v = Math.ceil(by + p.hi[j]) + pad;
        h = Math.max(h, v);
        for (let d = -pad + 1; d < pad; d++) {
          const x = bx + j + d;
          if (x >= 0 && x < W) hz[x] = Math.max(hz[x], v);
        }
      }
      top = Math.max(top, h);
      R[i] = [bx, by, 0];
    }
    return { R, top };
  };
  let s = (W * 0.8) / Math.sqrt(A * 1.0 + 1e-30);
  {
    const p2 = (pad * per) / 2;
    const a = A,
      b = p2,
      c = -0.72 * W * W;
    s = Math.min(s, (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a + 1e-30));
  }
  let best: { R: [number, number, number][]; s: number } | null = null,
    lo = 0,
    hi = Infinity;
  const big = B.length > 1500 ? 3 : 6;
  for (let it = 0; it < 14; it++) {
    const r = tryPack(s);
    if (r && r.top <= W) {
      if (!best || s > best.s) best = { R: r.R, s };
      lo = s;
      if (it >= big && best) break;
      s = hi < Infinity ? (lo + hi) / 2 : s * Math.min(1.25, Math.sqrt(W / Math.max(r.top, 1)) * 1.01 + 0.005);
    } else {
      hi = s;
      s = lo > 0 ? (lo + hi) / 2 : s * (r ? Math.max(0.6, Math.sqrt(W / r.top) * 0.985) : 0.72);
      if (best && it >= big) break;
    }
    if (hi - lo < hi * 0.006) break;
  }
  if (!best) {
    let q = s;
    for (let i = 0; i < 20 && !best; i++) {
      q *= 0.8;
      const r = tryPack(q);
      if (r && r.top <= W) best = { R: r.R, s: q };
    }
  }
  if (!best) best = { R: B.map(() => [0, 0, 0]), s: 1 };
  const out = new Float32Array(uv.length),
    h = pad / 2;
  B.forEach((b, i) => {
    const [x, y] = best!.R[i];
    for (const f of b.faces)
      for (let k = S[f]; k < S[f + 1]; k++) {
        out[2 * k] = Math.min(1, Math.max(0, (uv[2 * k] * best!.s + x + h) / W));
        out[2 * k + 1] = Math.min(1, Math.max(0, (uv[2 * k + 1] * best!.s + y + h) / W));
      }
  });
  return { uv: out, scale: best.s / W, cover: (A * best.s * best.s) / (W * W) };
}
