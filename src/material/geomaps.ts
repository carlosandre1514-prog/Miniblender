import { Mesh, triangulateCorners } from '../kernel/mesh.ts';
import { cornerNormals } from '../kernel/render.ts';

export interface GeoMap {
  /** RGBA: R aresta convexa, G cavidade, B curvatura ampla (128 = plano), A cobertura */ data: Uint8Array;
  res: number;
  radius: number;
}

/** Pedaços de aresta (x,y,z, normal, ângulo×comprimento) indexados numa grade; soma o "ângulo virado" numa bola. */
class EdgeField {
  d: number[];
  h: number[];
  min: number[];
  r: number;
  start: Int32Array;
  data: Float32Array;
  near: Uint8Array;
  constructor(pieces: Float32Array, n: number, r: number, min: number[], size: number[]) {
    this.r = r;
    this.min = min;
    this.d = [0, 1, 2].map((k) => Math.max(1, Math.min(110, Math.floor(size[k] / r))));
    this.h = [0, 1, 2].map((k) => Math.max(size[k] / this.d[k], r) * 1.000001);
    const [dx, dy, dz] = this.d,
      nC = dx * dy * dz,
      start = new Int32Array(nC + 1),
      id = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      id[i] = this.cell(pieces[7 * i], pieces[7 * i + 1], pieces[7 * i + 2]);
      start[id[i] + 1]++;
    }
    for (let i = 0; i < nC; i++) start[i + 1] += start[i];
    const o = start.slice(),
      data = new Float32Array(n * 7);
    for (let i = 0; i < n; i++) {
      const q = 7 * o[id[i]]++;
      for (let k = 0; k < 7; k++) data[q + k] = pieces[7 * i + k];
    }
    // células com algum pedaço na vizinhança 3×3×3: as outras respondem zero na hora
    let a = new Uint8Array(nC);
    for (let i = 0; i < nC; i++) a[i] = start[i + 1] > start[i] ? 1 : 0;
    for (const [s, len] of [
      [1, dx],
      [dx, dy],
      [dx * dy, dz],
    ]) {
      const b = a.slice();
      for (let i = 0; i < nC; i++)
        if (a[i]) {
          const p = Math.floor(i / s) % len;
          if (p > 0) b[i - s] = 1;
          if (p < len - 1) b[i + s] = 1;
        }
      a = b;
    }
    this.start = start;
    this.data = data;
    this.near = a;
  }
  cell(x: number, y: number, z: number): number {
    const { d, h, min } = this;
    let i = ((x - min[0]) / h[0]) | 0,
      j = ((y - min[1]) / h[1]) | 0,
      k = ((z - min[2]) / h[2]) | 0;
    i = i < 0 ? 0 : i >= d[0] ? d[0] - 1 : i;
    j = j < 0 ? 0 : j >= d[1] ? d[1] - 1 : j;
    k = k < 0 ? 0 : k >= d[2] ? d[2] - 1 : k;
    return i + d[0] * (j + d[1] * k);
  }
  /** ângulo virado dentro do raio, em unidades de 90° (positivo = convexo) */
  at(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
    const c = this.cell(x, y, z);
    if (!this.near[c]) return 0;
    const { d, start, data, r } = this,
      dx = d[0],
      dy = d[1],
      i = c % dx,
      j = Math.floor(c / dx) % dy,
      k = Math.floor(c / (dx * dy)),
      r2 = r * r;
    let s = 0;
    for (let kk = Math.max(0, k - 1); kk <= Math.min(d[2] - 1, k + 1); kk++)
      for (let jj = Math.max(0, j - 1); jj <= Math.min(dy - 1, j + 1); jj++) {
        const row = dx * (jj + dy * kk),
          e = 7 * start[row + Math.min(dx - 1, i + 1) + 1];
        for (let q = 7 * start[row + Math.max(0, i - 1)]; q < e; q += 7) {
          const X = data[q] - x,
            Y = data[q + 1] - y,
            Z = data[q + 2] - z,
            l = X * X + Y * Y + Z * Z;
          if (l >= r2) continue;
          if (data[q + 3] * nx + data[q + 4] * ny + data[q + 5] * nz < -0.3) continue;
          s += data[q + 6] * (1 - l / r2);
        }
      }
    return s / (r * 1.0471976);
  }
}

/** Quebra as arestas em pedaços de no máximo `step`, com peso = ângulo diedro × comprimento / 2. */
function pieces(m: Mesh, step: number): { a: Float32Array; n: number; l: number[]; rho: number[] } {
  const t = m.topo,
    FN = m.faceNormals(),
    { P } = m;
  let cap = Math.max(1024, t.nE),
    a = new Float32Array(cap * 7),
    n = 0;
  const l: number[] = [],
    rho: number[] = [],
    K = new Float32Array(m.nF * 3);
  for (let f = 0; f < m.nF; f++) {
    const s = m.S[f],
      z = m.S[f + 1];
    for (let c = s; c < z; c++) for (let k = 0; k < 3; k++) K[3 * f + k] += P[3 * m.C[c] + k] / (z - s);
  }
  for (let e = 0; e < t.nE; e++) {
    const f = t.f0[e],
      g = t.f1[e],
      u = 3 * t.ea[e],
      v = 3 * t.eb[e];
    let ang: number,
      wide = 0,
      nx = FN[4 * f],
      ny = FN[4 * f + 1],
      nz = FN[4 * f + 2];
    if (t.cnt[e] === 1) ang = Math.PI / 2;
    else {
      const d = nx * FN[4 * g] + ny * FN[4 * g + 1] + nz * FN[4 * g + 2];
      if (d > 0.99998) continue;
      ang = Math.acos(d < -1 ? -1 : d);
      // convexa se o centro da outra face fica abaixo deste plano
      wide = Math.hypot(K[3 * g] - K[3 * f], K[3 * g + 1] - K[3 * f + 1], K[3 * g + 2] - K[3 * f + 2]);
      if ((K[3 * g] - P[u]) * nx + (K[3 * g + 1] - P[u + 1]) * ny + (K[3 * g + 2] - P[u + 2]) * nz > 0) ang = -ang;
      nx += FN[4 * g];
      ny += FN[4 * g + 1];
      nz += FN[4 * g + 2];
      const ln = Math.hypot(nx, ny, nz) || 1;
      nx /= ln;
      ny /= ln;
      nz /= ln;
    }
    const ex = P[v] - P[u],
      ey = P[v + 1] - P[u + 1],
      ez = P[v + 2] - P[u + 2],
      len = Math.hypot(ex, ey, ez),
      k = Math.max(1, Math.min(4000, Math.ceil(len / step))),
      w = (ang * len) / k / 2,
      ra = wide / Math.max(1e-6, Math.abs(ang));
    while (n + k > cap) {
      cap *= 2;
      const b = new Float32Array(cap * 7);
      b.set(a);
      a = b;
    }
    for (let i = 0; i < k; i++) {
      const s = (i + 0.5) / k,
        q = 7 * n++;
      a[q] = P[u] + ex * s;
      a[q + 1] = P[u + 1] + ey * s;
      a[q + 2] = P[u + 2] + ez * s;
      a[q + 3] = nx;
      a[q + 4] = ny;
      a[q + 5] = nz;
      a[q + 6] = w;
      l.push(len / k);
      rho.push(ra);
    }
  }
  return { a, n, l, rho };
}
/** Junta pedaços vizinhos para a escala grande não custar caro. */
function cluster(a: Float32Array, n: number, cell: number, min: number[]): { a: Float32Array; n: number } {
  const map = new Map<number, number>(),
    out: number[] = [],
    W: number[] = [];
  for (let i = 0; i < n; i++) {
    const q = 7 * i,
      oct = (a[q + 3] > 0 ? 1 : 0) | (a[q + 4] > 0 ? 2 : 0) | (a[q + 5] > 0 ? 4 : 0),
      key =
        (Math.floor((a[q] - min[0]) / cell) +
          2048 * (Math.floor((a[q + 1] - min[1]) / cell) + 2048 * Math.floor((a[q + 2] - min[2]) / cell))) *
          8 +
        oct;
    let id = map.get(key);
    if (id === undefined) {
      id = W.length;
      map.set(key, id);
      W.push(0);
      out.push(0, 0, 0, 0, 0, 0, 0);
    }
    const w = Math.abs(a[q + 6]),
      o = 7 * id;
    W[id] += w;
    for (let k = 0; k < 6; k++) out[o + k] += a[q + k] * w;
    out[o + 6] += a[q + 6];
  }
  const r = Float32Array.from(out);
  for (let i = 0; i < W.length; i++) {
    const o = 7 * i;
    for (let k = 0; k < 3; k++) r[o + k] /= W[i];
    const l = Math.hypot(r[o + 3], r[o + 4], r[o + 5]) || 1;
    for (let k = 3; k < 6; k++) r[o + k] /= l;
  }
  return { a: r, n: W.length };
}

/**
 * Mapa geométrico no espaço UV usado pelas máscaras de desgaste, sujeira e pátina.
 * Em vez de sortear pontos, integra os ângulos das arestas num raio: o resultado é exato e sem ruído.
 */
export function geoMaps(m: Mesh, o: { res?: number; radius?: number; density?: number; max?: number } = {}): GeoMap {
  const b = m.bounds(),
    diag = Math.hypot(...b.size) || 1,
    r1 = o.radius ?? diag * 0.009;
  if (!m.uv || !m.nF) return { data: new Uint8Array(4), res: 1, radius: r1 };
  const { P, C, uv } = m,
    { tri, face } = triangulateCorners(m),
    nT = face.length,
    { N } = cornerNormals(m),
    VN = m.vertNormals();
  const raw = pieces(m, r1 * 0.34),
    hard = new Float32Array(raw.n * 7);
  let nh = 0;
  // a escala fina só enxerga quinas de verdade, não as facetas de uma curva
  for (let i = 0; i < raw.n; i++)
    if (Math.abs(raw.a[7 * i + 6]) > 0.17 * raw.l[i] && raw.rho[i] < r1 * 0.7) hard.set(raw.a.subarray(7 * i, 7 * i + 7), 7 * nh++);
  const min = b.min.map((x) => x - r1 * 0.01),
    size = b.size.map((x) => x + r1 * 0.02),
    big = cluster(raw.a, raw.n, r1 * 1.3, min);
  // curvas largas (cabos, bordas roliças) não contam como quina: só dobras de raio próximo ao da medida
  const fine = raw.a.slice(0, 7 * raw.n);
  for (let i = 0; i < raw.n; i++) {
    const k = Math.max(0, Math.min(1, (2.0 - raw.rho[i] / r1) / 1.2));
    fine[7 * i + 6] *= 0.06 + 0.94 * k * k * (3 - 2 * k);
  }
  const F1 = new EdgeField(fine, raw.n, r1, min, size),
    F0 = new EdgeField(hard, nh, r1 * 0.36, min, size),
    F2 = new EdgeField(big.a, big.n, r1 * 4, min, size);
  const near = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    const a = F1.at(x, y, z, nx, ny, nz),
      c = F0.at(x, y, z, nx, ny, nz) * 0.85;
    return Math.abs(c) > Math.abs(a) ? c : a;
  };
  // faces pequenas interpolam os vértices; faces grandes são avaliadas texel a texel
  const smallF = new Uint8Array(m.nF),
    lim = r1 * r1 * 1.2;
  let nBig = 0;
  for (let f = 0; f < m.nF; f++) {
    let ok = 1;
    const s = m.S[f],
      e = m.S[f + 1];
    for (let c = s; c < e && ok; c++) {
      const p = 3 * C[c],
        q = 3 * C[c + 1 < e ? c + 1 : s];
      if ((P[p] - P[q]) ** 2 + (P[p + 1] - P[q + 1]) ** 2 + (P[p + 2] - P[q + 2]) ** 2 > lim) ok = 0;
    }
    smallF[f] = ok;
    if (!ok) nBig++;
  }
  let dens = o.density ?? 0;
  if (!dens) {
    let au = 0,
      ap = 0;
    const FN = m.faceNormals();
    for (let t = 0; t < nT; t++) {
      const a = 2 * tri[3 * t],
        q = 2 * tri[3 * t + 1],
        c = 2 * tri[3 * t + 2];
      au += Math.abs((uv[q] - uv[a]) * (uv[c + 1] - uv[a + 1]) - (uv[c] - uv[a]) * (uv[q + 1] - uv[a + 1])) / 2;
    }
    for (let f = 0; f < m.nF; f++) ap += FN[4 * f + 3];
    dens = Math.sqrt(au / (ap || 1));
  }
  let res = o.res ?? 0;
  if (!res) {
    const want = (nBig ? 2.4 : 1.3) / (r1 * dens || 1);
    res = 128;
    while (res < want && res < (o.max ?? 1024)) res *= 2;
  }
  const V1 = new Float32Array(m.nV),
    V2 = new Float32Array(m.nV);
  for (let v = 0; v < m.nV; v++) {
    const i = 3 * v;
    V1[v] = near(P[i], P[i + 1], P[i + 2], VN[i], VN[i + 1], VN[i + 2]);
    V2[v] = F2.at(P[i], P[i + 1], P[i + 2], VN[i], VN[i + 1], VN[i + 2]);
  }
  const out = new Uint8Array(res * res * 4),
    cov = new Uint8Array(res * res);
  const put = (i: number, k1: number, k2: number) => {
    const e = k1 * 255 * 1.05 - 10,
      g = -k1 * 255 * 1.05 - 10,
      w = 128 + k2 * 80;
    out[i] = e < 0 ? 0 : e > 255 ? 255 : e;
    out[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    out[i + 2] = w < 0 ? 0 : w > 255 ? 255 : w;
    out[i + 3] = 255;
  };
  for (let t = 0; t < nT; t++) {
    const a = tri[3 * t],
      q = tri[3 * t + 1],
      c = tri[3 * t + 2],
      va = C[a],
      vq = C[q],
      vc = C[c],
      ux = uv[2 * a] * res - 0.5,
      uy = uv[2 * a + 1] * res - 0.5,
      vx = uv[2 * q] * res - 0.5,
      vy = uv[2 * q + 1] * res - 0.5,
      wx = uv[2 * c] * res - 0.5,
      wy = uv[2 * c + 1] * res - 0.5,
      det = (vx - ux) * (wy - uy) - (wx - ux) * (vy - uy);
    if (Math.abs(det) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ux, vx, wx))),
      x1 = Math.min(res - 1, Math.ceil(Math.max(ux, vx, wx))),
      y0 = Math.max(0, Math.floor(Math.min(uy, vy, wy))),
      y1 = Math.min(res - 1, Math.ceil(Math.max(uy, vy, wy))),
      e = Math.min(0.6, 0.75 / Math.sqrt(Math.abs(det))),
      sm = smallF[face[t]],
      id = 1 / det;
    const e1 = V1[va],
      q1 = V1[vq] - e1,
      c1 = V1[vc] - e1,
      e2 = V2[va],
      q2 = V2[vq] - e2,
      c2 = V2[vc] - e2,
      pa = 3 * va,
      pq = 3 * vq,
      pc = 3 * vc;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = y * res + x;
        if (cov[i]) continue;
        let v = ((x - ux) * (wy - uy) - (wx - ux) * (y - uy)) * id,
          w = ((vx - ux) * (y - uy) - (x - ux) * (vy - uy)) * id;
        if (v < -e || w < -e || v + w > 1 + e) continue;
        if (v >= 0 && w >= 0 && v + w <= 1) cov[i] = 1;
        v = v < 0 ? 0 : v > 1 ? 1 : v;
        w = w < 0 ? 0 : w > 1 - v ? 1 - v : w;
        if (sm) {
          put(4 * i, e1 + q1 * v + c1 * w, e2 + q2 * v + c2 * w);
          continue;
        }
        const u = 1 - v - w,
          X = P[pa] * u + P[pq] * v + P[pc] * w,
          Y = P[pa + 1] * u + P[pq + 1] * v + P[pc + 1] * w,
          Z = P[pa + 2] * u + P[pq + 2] * v + P[pc + 2] * w;
        let nx = N[3 * a] * u + N[3 * q] * v + N[3 * c] * w,
          ny = N[3 * a + 1] * u + N[3 * q + 1] * v + N[3 * c + 1] * w,
          nz = N[3 * a + 2] * u + N[3 * q + 2] * v + N[3 * c + 2] * w;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        put(4 * i, near(X, Y, Z, nx, ny, nz), F2.at(X, Y, Z, nx, ny, nz));
      }
  }
  // dilata alguns texels para o filtro não pegar vazio
  let front: number[] = [];
  for (let i = 0; i < res * res; i++) if (!out[4 * i + 3]) front.push(i);
  for (let it = 0; it < 5 && front.length; it++) {
    const add: number[] = [],
      rest: number[] = [];
    for (const i of front) {
      const x = i % res;
      let j = -1;
      if (x > 0 && out[4 * i - 1]) j = i - 1;
      else if (x < res - 1 && out[4 * i + 7]) j = i + 1;
      else if (i >= res && out[4 * (i - res) + 3]) j = i - res;
      else if (i < res * (res - 1) && out[4 * (i + res) + 3]) j = i + res;
      if (j >= 0) add.push(i, j);
      else rest.push(i);
    }
    for (let k = 0; k < add.length; k += 2) {
      const i = 4 * add[k],
        j = 4 * add[k + 1];
      out[i] = out[j];
      out[i + 1] = out[j + 1];
      out[i + 2] = out[j + 2];
    }
    for (let k = 0; k < add.length; k += 2) out[4 * add[k] + 3] = 254;
    front = rest;
  }
  return { data: out, res, radius: r1 };
}
