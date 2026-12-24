import { DEG } from './math.ts';
import { Mesh, triangulateCorners } from './mesh.ts';

export interface RenderBuffers {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  tangent: Float32Array;
  /** metros por unidade de UV nas direções u e v */ metric: Float32Array;
  /** coordenadas de construção em metros */ st: Float32Array | null;
  color: Float32Array | null;
  index: Uint32Array;
  groups: { name: string; start: number; count: number }[];
  /** arestas poligonais (sem diagonais) */ edges: Uint32Array;
  /** vértice da malha de cada vértice de render */ src: Uint32Array;
  /** face de cada triângulo */ triFace: Uint32Array;
}

/** Normais por canto: média ponderada por área×ângulo dentro do leque macio (como o "Weighted Normal"). A área é a da região plana inteira,
 *  para uma face lisa recortada em vários polígonos não ganhar sombra nos cantos. ease: arestas macias à força. */
export function cornerNormals(m: Mesh, ease?: Uint8Array): { N: Float32Array; fan: Uint32Array } {
  const { P, S, C, nF } = m,
    t = m.topo,
    FN = m.faceNormals(),
    nC = C.length,
    cos = Math.cos(m.smooth * DEG),
    soft = new Uint8Array(t.nE),
    par = new Uint32Array(nC),
    flat = new Uint32Array(nF),
    area = new Float64Array(nF);
  for (let c = 0; c < nC; c++) par[c] = c;
  for (let f = 0; f < nF; f++) flat[f] = f;
  const root = (p: Uint32Array, x: number) => {
      while (p[x] !== x) {
        p[x] = p[p[x]];
        x = p[x];
      }
      return x;
    },
    find = (x: number) => root(par, x);
  for (let e = 0; e < t.nE; e++)
    if (t.cnt[e] === 2) {
      const a = 4 * t.f0[e],
        b = 4 * t.f1[e],
        d = FN[a] * FN[b] + FN[a + 1] * FN[b + 1] + FN[a + 2] * FN[b + 2];
      if (ease?.[e] || d >= cos) soft[e] = 1;
      if (d > 0.99999) flat[root(flat, t.f0[e])] = root(flat, t.f1[e]);
    }
  for (let f = 0; f < nF; f++) area[root(flat, f)] += FN[4 * f + 3];
  if (m.crease)
    for (const [k, v] of m.crease)
      if (v >= 100) {
        const e = t.edge(Math.floor(k / 134217728), k % 134217728);
        if (e >= 0) soft[e] = 0;
      }
  // une cantos do mesmo vértice em lados opostos de arestas macias
  const firstC = new Int32Array(t.nE).fill(-1);
  for (let c = 0; c < nC; c++) {
    const e = t.ce[c];
    if (!soft[e]) continue;
    const o = firstC[e];
    if (o < 0) {
      firstC[e] = c;
      continue;
    }
    const a0 = c,
      a1 = t.next(c),
      b0 = o,
      b1 = t.next(o);
    const [x0, x1] = C[a0] === C[b0] ? [b0, b1] : [b1, b0];
    par[find(a0)] = find(x0);
    par[find(a1)] = find(x1);
  }
  const A = new Float32Array(nC * 3),
    N = new Float32Array(nC * 3),
    fan = new Uint32Array(nC);
  for (let f = 0; f < nF; f++) {
    const s = S[f],
      e = S[f + 1],
      ar = area[root(flat, f)];
    for (let c = s; c < e; c++) {
      const v = 3 * C[c],
        a = 3 * C[c > s ? c - 1 : e - 1],
        b = 3 * C[c + 1 < e ? c + 1 : s],
        ax = P[a] - P[v],
        ay = P[a + 1] - P[v + 1],
        az = P[a + 2] - P[v + 2],
        bx = P[b] - P[v],
        by = P[b + 1] - P[v + 1],
        bz = P[b + 2] - P[v + 2],
        l = Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
      if (l < 1e-20) continue;
      const d = (ax * bx + ay * by + az * bz) / l,
        w = Math.acos(d < -1 ? -1 : d > 1 ? 1 : d) * ar,
        r = 3 * find(c);
      A[r] += FN[4 * f] * w;
      A[r + 1] += FN[4 * f + 1] * w;
      A[r + 2] += FN[4 * f + 2] * w;
    }
  }
  for (let c = 0; c < nC; c++) {
    const r = find(c),
      q = 3 * r,
      l = Math.sqrt(A[q] ** 2 + A[q + 1] ** 2 + A[q + 2] ** 2);
    fan[c] = r;
    if (l > 1e-30) {
      N[3 * c] = A[q] / l;
      N[3 * c + 1] = A[q + 1] / l;
      N[3 * c + 2] = A[q + 2] / l;
    } else {
      const f = 4 * t.cf[c];
      N[3 * c] = FN[f];
      N[3 * c + 1] = FN[f + 1];
      N[3 * c + 2] = FN[f + 2] || 1;
    }
  }
  return { N, fan };
}
/** Buffers prontos para GPU/GLTF: vértices únicos por (vértice, leque de normal, UV), tangentes e faixas por grupo. */
export function buffers(m: Mesh): RenderBuffers {
  const { P, C, nF } = m,
    { N, fan } = cornerNormals(m),
    nC = C.length,
    uv = m.uv,
    st = m.st,
    map = new Uint32Array(nC),
    rep: number[] = [];
  let cap = 16;
  while (cap < nC * 2) cap <<= 1;
  const H = new Int32Array(cap).fill(-1),
    next: number[] = [];
  for (let c = 0; c < nC; c++) {
    const f = fan[c],
      u = uv ? Math.round(uv[2 * c] * 65536) : 0,
      v = uv ? Math.round(uv[2 * c + 1] * 65536) : 0;
    let h = (Math.imul(f, 73856093) ^ Math.imul(u, 19349663) ^ Math.imul(v, 83492791)) & (cap - 1),
      id = H[h];
    while (id >= 0) {
      const r = rep[id];
      if (
        fan[r] === f &&
        C[r] === C[c] &&
        (!uv || (Math.round(uv[2 * r] * 65536) === u && Math.round(uv[2 * r + 1] * 65536) === v)) &&
        (!st || Math.abs(st[2 * r] - st[2 * c]) + Math.abs(st[2 * r + 1] - st[2 * c + 1]) < 1e-5)
      )
        break;
      id = next[id];
    }
    if (id < 0) {
      id = rep.length;
      rep.push(c);
      next.push(H[h]);
      H[h] = id;
    }
    map[c] = id;
  }
  const n = rep.length,
    position = new Float32Array(n * 3),
    normal = new Float32Array(n * 3),
    UV = new Float32Array(n * 2),
    src = new Uint32Array(n),
    ca = m.attrs.color,
    // luz própria, como a da copa de uma árvore
    own = m.attrs.normal?.size === 3 ? m.attrs.normal.data : null,
    color = ca ? new Float32Array(n * 3) : null,
    ST = st ? new Float32Array(n * 2) : null;
  for (let i = 0; i < n; i++) {
    const c = rep[i],
      v = C[c];
    src[i] = v;
    for (let k = 0; k < 3; k++) {
      position[3 * i + k] = P[3 * v + k];
      normal[3 * i + k] = own ? own[3 * v + k] : N[3 * c + k];
      if (color) color[3 * i + k] = ca.data[v * ca.size + k];
    }
    if (uv) {
      UV[2 * i] = uv[2 * c];
      UV[2 * i + 1] = uv[2 * c + 1];
    }
    if (ST) {
      ST[2 * i] = st![2 * c];
      ST[2 * i + 1] = st![2 * c + 1];
    }
  }
  const { tri, face } = triangulateCorners(m),
    nT = face.length,
    order = new Uint32Array(nT),
    cnt = new Uint32Array(m.groups.length + 1);
  for (let t = 0; t < nT; t++) cnt[m.G[face[t]] + 1]++;
  for (let g = 0; g < m.groups.length; g++) cnt[g + 1] += cnt[g];
  const start = cnt.slice(),
    index = new Uint32Array(nT * 3),
    triFace = new Uint32Array(nT);
  for (let t = 0; t < nT; t++) {
    const g = m.G[face[t]],
      o = cnt[g]++;
    order[o] = t;
    triFace[o] = face[t];
    index[3 * o] = map[tri[3 * t]];
    index[3 * o + 1] = map[tri[3 * t + 1]];
    index[3 * o + 2] = map[tri[3 * t + 2]];
  }
  const T = new Float32Array(n * 3),
    B = new Float32Array(n * 3),
    W = new Float32Array(n),
    tangent = new Float32Array(n * 4),
    metric = new Float32Array(n * 2);
  if (uv)
    for (let t = 0; t < nT; t++) {
      const a = index[3 * t],
        b = index[3 * t + 1],
        c = index[3 * t + 2],
        x1 = position[3 * b] - position[3 * a],
        y1 = position[3 * b + 1] - position[3 * a + 1],
        z1 = position[3 * b + 2] - position[3 * a + 2],
        x2 = position[3 * c] - position[3 * a],
        y2 = position[3 * c + 1] - position[3 * a + 1],
        z2 = position[3 * c + 2] - position[3 * a + 2],
        u1 = UV[2 * b] - UV[2 * a],
        v1 = UV[2 * b + 1] - UV[2 * a + 1],
        u2 = UV[2 * c] - UV[2 * a],
        v2 = UV[2 * c + 1] - UV[2 * a + 1],
        d = u1 * v2 - u2 * v1;
      if (Math.abs(d) < 1e-20) continue;
      const s = Math.sign(d);
      for (const i of [a, b, c]) {
        W[i] += Math.abs(d);
        T[3 * i] += s * (x1 * v2 - x2 * v1);
        T[3 * i + 1] += s * (y1 * v2 - y2 * v1);
        T[3 * i + 2] += s * (z1 * v2 - z2 * v1);
        B[3 * i] += s * (x2 * u1 - x1 * u2);
        B[3 * i + 1] += s * (y2 * u1 - y1 * u2);
        B[3 * i + 2] += s * (z2 * u1 - z1 * u2);
      }
    }
  for (let i = 0; i < n; i++) {
    const nx = normal[3 * i],
      ny = normal[3 * i + 1],
      nz = normal[3 * i + 2];
    let x = T[3 * i],
      y = T[3 * i + 1],
      z = T[3 * i + 2];
    const d = x * nx + y * ny + z * nz;
    x -= nx * d;
    y -= ny * d;
    z -= nz * d;
    let l = Math.sqrt(x * x + y * y + z * z);
    if (l < 1e-20) {
      if (Math.abs(ny) < 0.9) {
        x = nz;
        y = 0;
        z = -nx;
      } else {
        x = 0;
        y = -nz;
        z = ny;
      }
      l = Math.sqrt(x * x + y * y + z * z) || 1;
    }
    x /= l;
    y /= l;
    z /= l;
    const cx = ny * z - nz * y,
      cy = nz * x - nx * z,
      cz = nx * y - ny * x;
    metric[2 * i] = Math.hypot(T[3 * i], T[3 * i + 1], T[3 * i + 2]) / (W[i] || 1);
    metric[2 * i + 1] = Math.hypot(B[3 * i], B[3 * i + 1], B[3 * i + 2]) / (W[i] || 1);
    tangent[4 * i] = x;
    tangent[4 * i + 1] = y;
    tangent[4 * i + 2] = z;
    tangent[4 * i + 3] = cx * B[3 * i] + cy * B[3 * i + 1] + cz * B[3 * i + 2] < 0 ? -1 : 1;
  }
  const tp = m.topo,
    edges = new Uint32Array(tp.nE * 2),
    seen = new Uint8Array(tp.nE);
  let k = 0;
  for (let c = 0; c < nC; c++) {
    const e = tp.ce[c];
    if (seen[e]) continue;
    seen[e] = 1;
    edges[k++] = map[c];
    edges[k++] = map[tp.next(c)];
  }
  return {
    position,
    normal,
    uv: UV,
    tangent,
    metric,
    st: ST,
    color,
    index,
    groups: m.groups.map((name, g) => ({ name, start: start[g] * 3, count: (start[g + 1] - start[g]) * 3 })).filter((g) => g.count > 0),
    edges,
    src,
    triFace,
  };
}
