/** Tecido: simulação por posições (XPBD em passos curtos) com colisão contra uma grade de distâncias. */
import { type V3, clamp, lerp } from './math.ts';
import { type Mesh, type VertSel, type VertInfo, join } from './mesh.ts';
import { bvhOf } from './bvh.ts';
import { unwrap } from './unwrap.ts';
import { subdivide } from './ops.ts';

/** Distância com sinal até uma malha, guardada em grade: consulta barata em qualquer ponto. */
export class DistGrid {
  o: V3;
  h: number;
  n: [number, number, number];
  D: Float32Array;
  constructor(m: Mesh, box: { min: V3; max: V3 }, cells = 260000) {
    const s = [0, 1, 2].map((k) => Math.max(1e-6, box.max[k] - box.min[k])),
      h = Math.cbrt((s[0] * s[1] * s[2]) / cells) || 1e-3,
      n = s.map((x) => Math.ceil(x / h) + 1) as [number, number, number],
      D = new Float32Array(n[0] * n[1] * n[2]),
      B = 4,
      bvh = bvhOf(m),
      R = B * h * 0.5 * Math.sqrt(3);
    this.o = box.min;
    this.h = h;
    this.n = n;
    this.D = D;
    for (let k = 0; k < n[2]; k += B)
      for (let j = 0; j < n[1]; j += B)
        for (let i = 0; i < n[0]; i += B) {
          const c: V3 = [box.min[0] + (i + 1.5) * h, box.min[1] + (j + 1.5) * h, box.min[2] + (k + 1.5) * h],
            d = bvh.signed(c),
            far = Math.abs(d) > R + 2.5 * h;
          for (let kk = k; kk < Math.min(n[2], k + B); kk++)
            for (let jj = j; jj < Math.min(n[1], j + B); jj++)
              for (let ii = i; ii < Math.min(n[0], i + B); ii++)
                D[ii + n[0] * (jj + n[1] * kk)] = far
                  ? d
                  : bvh.signed([box.min[0] + ii * h, box.min[1] + jj * h, box.min[2] + kk * h], Math.abs(d) + 2 * R);
        }
  }
  /** distância interpolada; fora da grade devolve um valor grande */
  at(x: number, y: number, z: number): number {
    const { o, h, n, D } = this,
      a = (x - o[0]) / h,
      b = (y - o[1]) / h,
      c = (z - o[2]) / h,
      i = Math.floor(a),
      j = Math.floor(b),
      k = Math.floor(c);
    if (i < 0 || j < 0 || k < 0 || i >= n[0] - 1 || j >= n[1] - 1 || k >= n[2] - 1) return 1e3;
    const u = a - i,
      v = b - j,
      w = c - k,
      q = i + n[0] * (j + n[1] * k),
      sy = n[0],
      sz = n[0] * n[1];
    return (
      (1 - w) * ((1 - v) * ((1 - u) * D[q] + u * D[q + 1]) + v * ((1 - u) * D[q + sy] + u * D[q + sy + 1])) +
      w * ((1 - v) * ((1 - u) * D[q + sz] + u * D[q + sz + 1]) + v * ((1 - u) * D[q + sy + sz] + u * D[q + sy + sz + 1]))
    );
  }
  /** distância e normal numa consulta só; barata, para os laços da simulação */
  probe(x: number, y: number, z: number, out: Float32Array | number[], far: number): number {
    const { o, h, n, D } = this,
      a = (x - o[0]) / h,
      b = (y - o[1]) / h,
      c = (z - o[2]) / h,
      i = Math.floor(a),
      j = Math.floor(b),
      k = Math.floor(c);
    if (i < 0 || j < 0 || k < 0 || i >= n[0] - 1 || j >= n[1] - 1 || k >= n[2] - 1) return 1e3;
    const u = a - i,
      v = b - j,
      w = c - k,
      sy = n[0],
      sz = n[0] * n[1],
      q = i + sy * j + sz * k,
      d000 = D[q],
      d100 = D[q + 1],
      d010 = D[q + sy],
      d110 = D[q + sy + 1],
      d001 = D[q + sz],
      d101 = D[q + sz + 1],
      d011 = D[q + sy + sz],
      d111 = D[q + sy + sz + 1],
      x00 = d000 + (d100 - d000) * u,
      x10 = d010 + (d110 - d010) * u,
      x01 = d001 + (d101 - d001) * u,
      x11 = d011 + (d111 - d011) * u,
      y0 = x00 + (x10 - x00) * v,
      y1 = x01 + (x11 - x01) * v,
      d = y0 + (y1 - y0) * w;
    if (d >= far) return d;
    const gx = (1 - w) * ((1 - v) * (d100 - d000) + v * (d110 - d010)) + w * ((1 - v) * (d101 - d001) + v * (d111 - d011)),
      gy = (1 - w) * (x10 - x00) + w * (x11 - x01),
      gz = y1 - y0,
      l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    out[0] = gx / l;
    out[1] = gy / l;
    out[2] = gz / l;
    return d;
  }
  /** normal para fora do corpo no ponto */
  normal(x: number, y: number, z: number, out: Float32Array | number[]) {
    const e = this.h * 0.5,
      c = this.at(x, y, z),
      d = (a: number, b: number) => (a > 900 ? c - b : b > 900 ? a - c : a - b);
    const nx = d(this.at(x + e, y, z), this.at(x - e, y, z)),
      ny = d(this.at(x, y + e, z), this.at(x, y - e, z)),
      nz = d(this.at(x, y, z + e), this.at(x, y, z - e)),
      l = Math.hypot(nx, ny, nz) || 1;
    out[0] = nx / l;
    out[1] = ny / l;
    out[2] = nz / l;
  }
}
const grids = new WeakMap<Mesh, DistGrid>();
/** grade do corpo inteiro com folga em volta, reaproveitada entre chamadas */
export function gridOf(m: Mesh, cells = 260000): DistGrid {
  let g = grids.get(m);
  if (!g) {
    const b = m.bounds(),
      p = Math.max(...b.size) * 0.05 + 0.002;
    g = new DistGrid(m, { min: b.min.map((x) => x - p) as V3, max: b.max.map((x) => x + p) as V3 }, cells);
    grids.set(m, g);
  }
  return g;
}

export interface ClothOpts {
  /** onde o pano se apoia: uma malha fechada ou várias */ collide?: Mesh | Mesh[];
  /** vértices presos no lugar: (v) => v.y > 0.99 */ pin?: VertSel;
  /** forma sem deformação, com a mesma topologia (padrão: a própria malha) */ rest?: Mesh;
  /** segundos simulados */ time?: number;
  /** m/s² */ gravity?: number;
  /** tamanho do pano em relação à malha: 1.08 sobra e franze, 0.95 estica. Número ou função(v) */ ease?:
    number | ((v: VertInfo) => number);
  /** 0 seda, 0.3 algodão, 0.7 lona, 1 couro grosso */ stiff?: number;
  /** infla para fora (almofadas, sacos, balões), em m/s² */ pressure?: number;
  /** o pano não atravessa a si mesmo */ self?: boolean;
  /** 0 escorrega, 1 gruda */ friction?: number;
  /** distância entre o pano e o corpo */ gap?: number;
  /** altura do chão; false desliga */ floor?: number | false;
  /** começa no tamanho atual e cresce até o de rest nesta fração do tempo: veste sem embolar */ grow?: number;
  /** passadas finais de alisamento */ relax?: number;
  /** divisões no fim, para as dobras saírem lisas */ subdiv?: number;
}
/** empurra para fora do corpo o que ficou dentro dele; `exact` mede contra os triângulos, não contra a grade */
export function outside(m: Mesh, body: Mesh, gap = 0.002, sel?: VertSel, exact = false): Mesh {
  const g = gridOf(body),
    bvh = exact ? bvhOf(body) : null,
    P = m.P.slice(),
    o = [0, 0, 0],
    L = sel ? m.selVerts(sel) : null,
    n = L ? L.length : m.nV;
  for (let q = 0; q < n; q++) {
    const v = 3 * (L ? L[q] : q);
    if (bvh) {
      // perto da pele a grade erra alguns milímetros
      if (g.at(P[v], P[v + 1], P[v + 2]) > gap + g.h * 1.2) continue;
      for (let it = 0; it < 2; it++) {
        const p: V3 = [P[v], P[v + 1], P[v + 2]],
          d = bvh.signed(p, 0.2);
        if (d >= gap) break;
        g.normal(p[0], p[1], p[2], o);
        for (let k = 0; k < 3; k++) P[v + k] += o[k] * (gap - d);
      }
      continue;
    }
    for (let it = 0; it < 2; it++) {
      const d = g.at(P[v], P[v + 1], P[v + 2]);
      if (d >= gap) break;
      g.normal(P[v], P[v + 1], P[v + 2], o);
      for (let k = 0; k < 3; k++) P[v + k] += o[k] * (gap - d);
    }
  }
  return m.share({ P, last: m.last });
}
/** Solta a malha como um pano: cai, dobra, apoia e para. */
export function cloth(m: Mesh, o: ClothOpts = {}): Mesh {
  if (!m.nF) return m;
  if (!m.uv && m.nF < 60000) m = unwrap(m).mesh;
  const rest = o.rest ?? m;
  if (rest.nV !== m.nV) throw new Error('cloth(): "rest" precisa ter os mesmos vértices da malha.');
  const n = m.nV,
    t = m.topo,
    P = Float64Array.from(m.P),
    Q = Float64Array.from(m.P),
    R = rest.P,
    W = new Float32Array(n).fill(1);
  if (o.pin) for (const v of m.selVerts(o.pin)) W[v] = 0;
  const E = new Float32Array(n).fill(typeof o.ease === 'number' ? o.ease : 1);
  if (typeof o.ease === 'function') {
    const f = o.ease;
    m.selVerts((v) => {
      E[v.i] = f(v) || 1;
      return false;
    });
  }
  // laços de comprimento: arestas, diagonais dos quads e dobras
  const A: number[] = [],
    B: number[] = [],
    L: number[] = [],
    K: number[] = [],
    seen = new Set<number>();
  const link = (a: number, b: number, kind: number) => {
    const k = a < b ? a * n + b : b * n + a;
    if (a === b || seen.has(k)) return;
    seen.add(k);
    const l = Math.hypot(R[3 * a] - R[3 * b], R[3 * a + 1] - R[3 * b + 1], R[3 * a + 2] - R[3 * b + 2]);
    A.push(a);
    B.push(b);
    L.push((l * (E[a] + E[b])) / 2);
    K.push(kind);
  };
  let sum = 0;
  for (let e = 0; e < t.nE; e++) {
    link(t.ea[e], t.eb[e], 0);
    sum += L[L.length - 1] ?? 0;
  }
  const edge = sum / Math.max(1, t.nE);
  for (let f = 0; f < m.nF; f++) {
    const s = m.S[f],
      c = m.S[f + 1] - s;
    if (c === 4) {
      link(m.C[s], m.C[s + 2], 1);
      link(m.C[s + 1], m.C[s + 3], 1);
    } else if (c > 4) for (let i = 0; i < c; i++) link(m.C[s + i], m.C[s + ((i + 2) % c)], 1);
  }
  const { ce } = t,
    corner = new Map<number, number>();
  for (let c = 0; c < ce.length; c++) {
    const c2 = corner.get(ce[c]);
    if (c2 === undefined) {
      corner.set(ce[c], c);
      continue;
    }
    // c: a→b na face 1; c2: b→a na face 2
    link(m.C[t.next(t.next(c))], m.C[t.prev(c2)], 2);
    link(m.C[t.prev(c)], m.C[t.next(t.next(c2))], 2);
  }
  const nL = A.length,
    a = Int32Array.from(A),
    b = Int32Array.from(B),
    l0 = Float64Array.from(L),
    hz = 60,
    sub = 10,
    dt = 1 / hz / sub,
    stiff = clamp(o.stiff ?? 0.3, 0, 1),
    comp = [0, 10 ** lerp(-4.5, -7, stiff) / (dt * dt), 10 ** lerp(-2.4, -6, stiff) / (dt * dt)],
    alpha = Float64Array.from(K, (k) => comp[k]),
    goal = l0.slice(),
    from = o.grow
      ? Float64Array.from(A, (_, c) =>
          Math.hypot(P[3 * A[c]] - P[3 * B[c]], P[3 * A[c] + 1] - P[3 * B[c] + 1], P[3 * A[c] + 2] - P[3 * B[c] + 2]),
        )
      : null;
  const bodies = o.collide ? (Array.isArray(o.collide) ? o.collide : [o.collide]) : [],
    solid = bodies.length > 1 ? join(bodies) : bodies[0],
    body = solid ? gridOf(solid) : null,
    gap = o.gap ?? Math.max(0.0012, edge * 0.18),
    floor = o.floor === false ? -Infinity : (o.floor ?? 0),
    mu = clamp(o.friction ?? 0.45, 0, 1),
    g = o.gravity ?? 9.8,
    press = o.pressure ?? 0,
    frames = Math.max(1, Math.round((o.time ?? 1.4) * hz)),
    self = o.self !== false && n < 60000,
    sg = edge * 0.72,
    vmax = Math.max(edge * 0.35, 0.0015),
    out = new Float32Array(3),
    pn = new Float64Array(3 * n);
  // vizinhança para o pano não atravessar a si mesmo
  let pa = new Int32Array(0),
    pb = new Int32Array(0),
    nP = 0;
  const cell = sg * 1.7,
    hN = 1 << Math.max(8, Math.ceil(Math.log2(n * 1.5))),
    head = new Int32Array(hN),
    nxt = new Int32Array(n),
    near = () => {
      head.fill(-1);
      nP = 0;
      const key = (x: number, y: number, z: number) =>
          (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (hN - 1),
        r2 = cell * cell;
      for (let i = 0; i < n; i++) {
        const x = Math.floor(P[3 * i] / cell),
          y = Math.floor(P[3 * i + 1] / cell),
          z = Math.floor(P[3 * i + 2] / cell);
        const vis: number[] = [];
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dz = -1; dz <= 1; dz++) {
              const h = key(x + dx, y + dy, z + dz);
              if (vis.includes(h)) continue;
              vis.push(h);
              for (let j = head[h]; j >= 0; j = nxt[j]) {
                const X = P[3 * i] - P[3 * j],
                  Y = P[3 * i + 1] - P[3 * j + 1],
                  Z = P[3 * i + 2] - P[3 * j + 2];
                if (X * X + Y * Y + Z * Z > r2 || (!W[i] && !W[j])) continue;
                const rx = R[3 * i] - R[3 * j],
                  ry = R[3 * i + 1] - R[3 * j + 1],
                  rz = R[3 * i + 2] - R[3 * j + 2];
                if (rx * rx + ry * ry + rz * rz < sg * sg * 2.6) continue;
                if (nP >= pa.length) {
                  const q = Math.max(1024, pa.length * 2),
                    x1 = new Int32Array(q),
                    x2 = new Int32Array(q);
                  x1.set(pa);
                  x2.set(pb);
                  pa = x1;
                  pb = x2;
                }
                pa[nP] = i;
                pb[nP++] = j;
              }
            }
        const h = key(x, y, z);
        nxt[i] = head[h];
        head[h] = i;
      }
    };
  const V = new Float64Array(3 * n);
  for (let fr = 0; fr < frames; fr++) {
    if (self && fr % 2 === 0) near();
    if (from) {
      const k = clamp((fr + 1) / (frames * o.grow!));
      for (let c = 0; c < nL; c++) l0[c] = lerp(from[c], goal[c], k);
    }
    // no começo as interpenetrações se desfazem devagar; no fim o pano assenta
    const push = fr < 12 ? 0.0006 + 0.0008 * fr : Infinity,
      damp = Math.exp(-dt * (fr < 12 ? 40 : fr > frames * 0.75 ? 9 : 1.6)),
      pull = fr < 12 ? fr / 12 : 1;
    if (press) {
      pn.fill(0);
      for (let f = 0; f < m.nF; f++) {
        const s = m.S[f],
          o3 = 3 * m.C[s];
        for (let c = s + 1; c < m.S[f + 1] - 1; c++) {
          const i = 3 * m.C[c],
            j = 3 * m.C[c + 1],
            ax = P[i] - P[o3],
            ay = P[i + 1] - P[o3 + 1],
            az = P[i + 2] - P[o3 + 2],
            bx = P[j] - P[o3],
            by = P[j + 1] - P[o3 + 1],
            bz = P[j + 2] - P[o3 + 2],
            X = ay * bz - az * by,
            Y = az * bx - ax * bz,
            Z = ax * by - ay * bx;
          for (const q of [o3, i, j]) {
            pn[q] += X;
            pn[q + 1] += Y;
            pn[q + 2] += Z;
          }
        }
      }
      for (let i = 0; i < n; i++) {
        const l = Math.hypot(pn[3 * i], pn[3 * i + 1], pn[3 * i + 2]) || 1;
        for (let k = 0; k < 3; k++) pn[3 * i + k] /= l;
      }
    }
    for (let q = 0; q < sub; q++) {
      for (let i = 0; i < n; i++) {
        const v = 3 * i;
        Q[v] = P[v];
        Q[v + 1] = P[v + 1];
        Q[v + 2] = P[v + 2];
        if (!W[i]) continue;
        let x = V[v] * damp + pn[v] * press * pull * dt,
          y = V[v + 1] * damp + (pn[v + 1] * press - g) * pull * dt,
          z = V[v + 2] * damp + pn[v + 2] * press * pull * dt;
        const l = Math.sqrt(x * x + y * y + z * z) * dt;
        if (l > vmax) {
          const k = vmax / l;
          x *= k;
          y *= k;
          z *= k;
        }
        P[v] += x * dt;
        P[v + 1] += y * dt;
        P[v + 2] += z * dt;
      }
      for (let c = 0; c < nL; c++) {
        const i = a[c],
          j = b[c],
          wi = W[i],
          wj = W[j],
          w = wi + wj;
        if (!w) continue;
        const x = P[3 * i] - P[3 * j],
          y = P[3 * i + 1] - P[3 * j + 1],
          z = P[3 * i + 2] - P[3 * j + 2],
          l = Math.sqrt(x * x + y * y + z * z);
        if (l < 1e-9) continue;
        const k = (l - l0[c]) / (l * (w + alpha[c]));
        P[3 * i] -= x * k * wi;
        P[3 * i + 1] -= y * k * wi;
        P[3 * i + 2] -= z * k * wi;
        P[3 * j] += x * k * wj;
        P[3 * j + 1] += y * k * wj;
        P[3 * j + 2] += z * k * wj;
      }
      for (let c = 0; c < nP; c++) {
        const i = 3 * pa[c],
          j = 3 * pb[c],
          x = P[i] - P[j],
          y = P[i + 1] - P[j + 1],
          z = P[i + 2] - P[j + 2],
          l2 = x * x + y * y + z * z;
        if (l2 >= sg * sg || l2 < 1e-14) continue;
        const wi = W[pa[c]],
          wj = W[pb[c]],
          l = Math.sqrt(l2),
          k = (Math.min(sg - l, push) * 0.8) / (l * (wi + wj));
        P[i] += x * k * wi;
        P[i + 1] += y * k * wi;
        P[i + 2] += z * k * wi;
        P[j] -= x * k * wj;
        P[j + 1] -= y * k * wj;
        P[j + 2] -= z * k * wj;
      }
      for (let i = 0; i < n; i++) {
        if (!W[i]) continue;
        const v = 3 * i;
        for (let pass = 0; pass < 2; pass++) {
          let d = 1e3;
          if (pass) {
            d = P[v + 1] - floor;
            out[0] = out[2] = 0;
            out[1] = 1;
          } else if (body) {
            d = body.probe(P[v], P[v + 1], P[v + 2], out, gap);
          }
          if (d >= gap) continue;
          const c = Math.min(gap - d, push);
          for (let k = 0; k < 3; k++) {
            P[v + k] += out[k] * c;
            Q[v + k] += out[k] * c;
          }
          // atrito: segura o deslizamento ao longo da superfície
          let x = P[v] - Q[v],
            y = P[v + 1] - Q[v + 1],
            z = P[v + 2] - Q[v + 2];
          const s = x * out[0] + y * out[1] + z * out[2];
          x -= out[0] * s;
          y -= out[1] * s;
          z -= out[2] * s;
          if (s < 0) for (let k = 0; k < 3; k++) P[v + k] -= out[k] * s;
          P[v] -= x * mu;
          P[v + 1] -= y * mu;
          P[v + 2] -= z * mu;
        }
      }
      for (let v = 0; v < 3 * n; v++) V[v] = (P[v] - Q[v]) / dt;
    }
  }
  let bad = 0;
  for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i])) bad++;
  if (bad) throw new Error('cloth(): a simulação ficou instável. Diminua a pressão ou comece com o pano fora do corpo.');
  // alisa o ruído miúdo e tira de dentro do corpo o que sobrou
  const S = new Float64Array(3 * n),
    ct = new Uint16Array(n);
  for (let e = 0; e < t.nE; e++) {
    ct[t.ea[e]]++;
    ct[t.eb[e]]++;
  }
  const bd = new Uint8Array(n);
  for (let e = 0; e < t.nE; e++) if (t.cnt[e] === 1) bd[t.ea[e]] = bd[t.eb[e]] = 1;
  for (let it = 0; it < (o.relax ?? 2) * 2; it++) {
    S.fill(0);
    for (let e = 0; e < t.nE; e++)
      for (let k = 0; k < 3; k++) {
        S[3 * t.ea[e] + k] += P[3 * t.eb[e] + k];
        S[3 * t.eb[e] + k] += P[3 * t.ea[e] + k];
      }
    const f = it % 2 ? -0.42 : 0.4;
    for (let i = 0; i < n; i++)
      if (W[i] && !bd[i] && ct[i]) for (let k = 0; k < 3; k++) P[3 * i + k] += (S[3 * i + k] / ct[i] - P[3 * i + k]) * f;
  }
  let r = m.share({ P: Float32Array.from(P), last: m.last });
  const free = o.pin ? (v: VertInfo) => W[v.i] > 0 : undefined;
  if (solid) r = outside(r, solid, gap, free);
  const lv = o.subdiv ?? 1;
  if (lv > 0) {
    r = subdivide(r, lv);
    if (solid) r = outside(r, solid, gap * 0.8, o.pin ? (v: VertInfo) => v.i >= n || W[v.i] > 0 : undefined, true);
  }
  return r;
}
