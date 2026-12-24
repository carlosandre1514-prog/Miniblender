/** Da peça detalhada à malha de jogo: junta, tira o que não se vê, simplifica dentro do orçamento e abre um UV só. */
import { MeshoptSimplifier, MeshoptTangents } from 'meshoptimizer';
import { Mesh, triangulateCorners } from '../kernel/mesh.ts';
import { unwrap } from '../kernel/unwrap.ts';
import { cornerNormals } from '../kernel/render.ts';
import { Loops } from './loops.ts';
import { Tree } from './tree.ts';

/** jeito de desenhar no motor: opaco, recortado pela transparência ou vidro */
export type Class = 0 | 1 | 2;
export interface LowPart {
  id: string;
  /** textura de origem */ asset: number;
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  tangent: Float32Array;
  /** coordenadas de construção, em metros: tiras e tubos saem retos na textura */ st?: Float32Array | null;
  index: Uint32Array;
  /** vértice da malha de cada vértice de render: diz o que está soldado */ src: Uint32Array;
  /** polígonos da malha (vértices de src) e a face de cada triângulo: permite tirar anéis inteiros */ poly?: {
    S: Uint32Array;
    C: Uint32Array;
    st: Float32Array | null;
    triFace: Uint32Array;
  };
  /** faixas do índice: jeito de desenhar e material de origem */ groups: { start: number; count: number; cls: Class; slot: number }[];
  /** matrizes 4×4 no espaço do modelo, uma por cópia */ at: Float32Array;
  /** prioridade de detalhe: 2 = o dobro */ weight?: number;
  /** nitidez da textura em relação às outras peças */ density?: number;
  /** vira só relevo na textura de quem está atrás */ flat?: boolean;
  /** malha já feita para jogo: não simplifica */ keep?: boolean;
  /** quem se mexe junto */ bone?: number;
  /** ossos e pesos por vértice de render (4 de cada) */ joints?: Uint16Array;
  weights?: Float32Array;
}
export interface LowOpts {
  tris: number;
  /** remove faces que nunca aparecem */ hidden?: boolean;
  /** ângulo acima do qual a aresta é viva */ smooth?: number;
  /** lado da textura final, em pixels */ res?: number;
  /** folga entre ilhas, em milésimos da textura */ pad?: number;
}
/** malha detalhada inteira no espaço do modelo, para casar com a leve */
export interface High {
  position: Float32Array;
  normal: Float32Array;
  tangent: Float32Array;
  uv: Float32Array;
  slot: Uint16Array;
  index: Uint32Array;
  /** peça de cada triângulo; quem virou relevo fica acima de flat */ tag: Int32Array;
  flat: number;
  joints: Uint16Array | null;
  weights: Float32Array | null;
}
export interface Low {
  position: Float32Array;
  normal: Float32Array;
  tangent: Float32Array;
  uv: Float32Array;
  index: Uint32Array;
  /** faixas por jeito de desenhar */ groups: { cls: Class; start: number; count: number }[];
  /** peça de cada triângulo */ tag: Uint16Array;
  /** peça e osso de cada vértice */ part: Uint16Array;
  /** triângulos que têm lugar próprio na textura (o resto são cópias) */ own: Uint32Array;
  /** maior desvio em relação ao detalhado, em metros */ error: number;
  diag: number;
  density: number;
  coverage: number;
  charts: number;
  /** triângulos antes, escondidos removidos e final */ stats: { from: number; hidden: number; tris: number };
}

const xf = (M: ArrayLike<number>, o: number, P: ArrayLike<number>, i: number, out: Float32Array, j: number) => {
  const x = P[i],
    y = P[i + 1],
    z = P[i + 2];
  out[j] = M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12];
  out[j + 1] = M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13];
  out[j + 2] = M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14];
};
/** matriz das normais (cofatores) e sinal do determinante */
const nrm = (M: ArrayLike<number>, o: number) => {
  const a = M[o],
    b = M[o + 1],
    c = M[o + 2],
    d = M[o + 4],
    e = M[o + 5],
    f = M[o + 6],
    g = M[o + 8],
    h = M[o + 9],
    i = M[o + 10],
    n = [
      e * i - f * h,
      f * g - d * i,
      d * h - e * g,
      c * h - b * i,
      a * i - c * g,
      b * g - a * h,
      b * f - c * e,
      c * d - a * f,
      a * e - b * d,
    ],
    det = a * n[0] + b * n[1] + c * n[2],
    s = Math.sign(det) || 1;
  return { n: n.map((q) => q * s), s };
};
const dir = (n: number[], P: ArrayLike<number>, i: number, out: Float32Array, j: number) => {
  const x = n[0] * P[i] + n[3] * P[i + 1] + n[6] * P[i + 2],
    y = n[1] * P[i] + n[4] * P[i + 1] + n[7] * P[i + 2],
    z = n[2] * P[i] + n[5] * P[i + 1] + n[8] * P[i + 2],
    l = Math.sqrt(x * x + y * y + z * z) || 1;
  out[j] = x / l;
  out[j + 1] = y / l;
  out[j + 2] = z / l;
};
const lin = (M: ArrayLike<number>, o: number) => [M[o], M[o + 1], M[o + 2], M[o + 4], M[o + 5], M[o + 6], M[o + 8], M[o + 9], M[o + 10]];

/** junta as peças (uma de cada cópia) no espaço do modelo */
export function gather(parts: LowPart[]): High {
  let nV = 0,
    nI = 0;
  for (const p of parts) {
    nV += p.position.length / 3;
    nI += p.index.length;
  }
  const skin = parts.some((p) => p.joints),
    H: High = {
      position: new Float32Array(3 * nV),
      normal: new Float32Array(3 * nV),
      tangent: new Float32Array(4 * nV),
      uv: new Float32Array(2 * nV),
      slot: new Uint16Array(nV),
      index: new Uint32Array(nI),
      tag: new Int32Array(nI / 3),
      flat: parts.length,
      joints: skin ? new Uint16Array(4 * nV) : null,
      weights: skin ? new Float32Array(4 * nV) : null,
    };
  let v0 = 0,
    i0 = 0;
  parts.forEach((p, k) => {
    const n = p.position.length / 3,
      { n: N, s } = nrm(p.at, 0),
      L = lin(p.at, 0);
    for (let i = 0; i < n; i++) {
      const v = v0 + i;
      xf(p.at, 0, p.position, 3 * i, H.position, 3 * v);
      dir(N, p.normal, 3 * i, H.normal, 3 * v);
      dir(L, p.tangent, 4 * i, H.tangent, 4 * v);
      H.tangent[4 * v + 3] = p.tangent[4 * i + 3] * s;
      H.uv[2 * v] = p.uv[2 * i];
      H.uv[2 * v + 1] = p.uv[2 * i + 1];
    }
    if (H.joints) {
      if (p.joints) {
        H.joints.set(p.joints, 4 * v0);
        H.weights!.set(p.weights!, 4 * v0);
      } else
        for (let i = 0; i < n; i++) {
          H.joints[4 * (v0 + i)] = Math.max(0, p.bone ?? 0);
          H.weights![4 * (v0 + i)] = 1;
        }
    }
    for (const g of p.groups)
      for (let i = g.start; i < g.start + g.count; i += 3) {
        const a = p.index[i],
          b = p.index[i + 1],
          c = p.index[i + 2];
        H.slot[v0 + a] = H.slot[v0 + b] = H.slot[v0 + c] = g.slot;
        H.index[i0 + i] = v0 + a;
        H.index[i0 + i + 1] = v0 + (s < 0 ? c : b);
        H.index[i0 + i + 2] = v0 + (s < 0 ? b : c);
      }
    H.tag.fill(p.flat ? parts.length + k : k, i0 / 3, (i0 + p.index.length) / 3);
    v0 += n;
    i0 += p.index.length;
  });
  return H;
}

/** topologia soldada de todas as peças; o peso aumenta a escala da peça, e com ela o custo de simplificá-la */
function welded(parts: LowPart[], H: High) {
  const P: number[] = [],
    I = new Uint32Array(H.index.length),
    part: number[] = [],
    cls = new Uint8Array(H.index.length / 3),
    maps: Map<number, number>[] = [];
  let v0 = 0,
    i0 = 0;
  parts.forEach((p, k) => {
    const map = new Map<number, number>(),
      w = p.weight ?? 1;
    maps.push(map);
    for (const g of p.groups)
      for (let i = g.start; i < g.start + g.count; i++) {
        const v = H.index[i0 + i],
          key = p.src[v - v0] * 3 + g.cls;
        let q = map.get(key);
        if (q === undefined) {
          q = part.length;
          map.set(key, q);
          part.push(k);
          P.push(H.position[3 * v] * w, H.position[3 * v + 1] * w, H.position[3 * v + 2] * w);
        }
        I[i0 + i] = q;
        cls[((i0 + i) / 3) | 0] = g.cls;
      }
    v0 += p.position.length / 3;
    i0 += p.index.length;
  });
  return { P: Float32Array.from(P), I, part: Uint16Array.from(part), cls, maps };
}
/** pedaço solto de uma peça, com a redução por anéis quando a malha é feita de quadriláteros em ordem */
interface Unit {
  part: number;
  poly: { P: Float32Array; S: Uint32Array; C: Uint32Array };
  st: Float32Array | null;
  cls: Uint8Array;
  /** vértice soldado de cada vértice, por jeito de desenhar */ to: Int32Array;
  loops: Loops;
}
/** o desvio dos anéis é o pior caso e o do simplificador é uma média: assim os dois ficam do mesmo tamanho de verdade */
const RING = 2;
function units(parts: LowPart[], P: Float32Array, I: Uint32Array, cls: Uint8Array, maps: Map<number, number>[], nW: number, max: number) {
  const of = new Int32Array(nW).fill(-1),
    list: (Unit | null)[] = [];
  let i0 = 0;
  parts.forEach((p, k) => {
    const n = p.index.length,
      q = p.poly;
    // pedaços ligados pela malha de verdade (as trocas de jeito de desenhar não separam)
    let top = 0;
    for (let i = 0; i < n; i++) top = Math.max(top, p.src[p.index[i]]);
    const up = new Int32Array(top + 1).fill(-1),
      find = (x: number) => {
        while (up[x] >= 0) {
          if (up[up[x]] >= 0) up[x] = up[up[x]];
          x = up[x];
        }
        return x;
      };
    for (let i = 0; i < n; i += 3) {
      let a = find(p.src[p.index[i]]);
      for (let j = 1; j < 3; j++) {
        const b = find(p.src[p.index[i + j]]);
        if (a !== b) up[b] = a;
      }
    }
    const id = new Map<number, number>();
    for (let i = 0; i < n; i++) {
      const r = find(p.src[p.index[i]]);
      let u = id.get(r);
      if (u === undefined) {
        u = list.length;
        id.set(r, u);
        list.push(null);
      }
      of[I[i0 + i]] = u;
    }
    if (q && !p.flat && !p.keep) {
      const nF = q.S.length - 1,
        fc = new Uint8Array(nF).fill(255);
      for (let t = 0; t < q.triFace.length; t++) fc[q.triFace[t]] = cls[i0 / 3 + t];
      const F = new Map<number, number[]>();
      for (let f = 0; f < nF; f++) {
        if (fc[f] === 255) continue;
        const u = id.get(find(q.C[q.S[f]]));
        if (u !== undefined) (F.get(u) ?? F.set(u, []).get(u)!).push(f);
      }
      for (const [u, L] of F) {
        let quads = 0,
          nC = 0;
        for (const f of L) {
          const s = q.S[f + 1] - q.S[f];
          nC += s;
          if (s === 4) quads++;
        }
        if (quads < L.length * 0.55 || quads < 5) continue;
        const loc = new Map<number, number>(),
          S = new Uint32Array(L.length + 1),
          C = new Uint32Array(nC),
          st = q.st ? new Float32Array(2 * nC) : null,
          c1 = new Uint8Array(L.length);
        let c = 0;
        L.forEach((f, i) => {
          c1[i] = fc[f];
          for (let e = q.S[f]; e < q.S[f + 1]; e++) {
            const v = q.C[e];
            let l = loc.get(v);
            if (l === undefined) loc.set(v, (l = loc.size));
            C[c] = l;
            if (st) {
              st[2 * c] = q.st![2 * e];
              st[2 * c + 1] = q.st![2 * e + 1];
            }
            c++;
          }
          S[i + 1] = c;
        });
        const V = new Float32Array(3 * loc.size),
          to = new Int32Array(3 * loc.size).fill(-1);
        for (const [v, l] of loc)
          for (let g = 0; g < 3; g++) {
            const w = maps[k].get(v * 3 + g);
            if (w === undefined) continue;
            to[3 * l + g] = w;
            for (let a = 0; a < 3; a++) V[3 * l + a] = P[3 * w + a];
          }
        const poly = { P: V, S, C };
        list[u] = { part: k, poly, st, cls: c1, to, loops: new Loops(poly, { cls: c1, st }).run(max) };
      }
    }
    i0 += n;
  });
  return { of, list };
}
/** triângulos (vértices soldados) de um pedaço reduzido por anéis até o desvio e */
function ringed(u: Unit, e: number): number[] {
  const F = new Loops(u.poly, { cls: u.cls, st: u.st }).run(e).faces(),
    S = new Uint32Array(F.length + 1),
    C: number[] = [];
  F.forEach((f, i) => {
    C.push(...f.loop);
    S[i + 1] = C.length;
  });
  const m = new Mesh(u.poly.P, S, Uint32Array.from(C), new Uint16Array(F.length)),
    { tri, face } = triangulateCorners(m),
    out: number[] = [];
  for (let i = 0; i < tri.length; i++) out.push(u.to[3 * C[tri[i]] + u.cls[F[face[(i / 3) | 0]].from]]);
  return out;
}
/** coordenadas de construção de cada vértice soldado: na emenda de um tubo há mais de uma */
function builds(parts: LowPart[], I: Uint32Array, nW: number): (number[] | null)[] {
  const out: (number[] | null)[] = Array(nW).fill(null);
  let i0 = 0;
  for (const p of parts) {
    const st = p.st;
    if (st) {
      const k = Math.cbrt(Math.abs(det3(p.at))),
        e = 1e-6 + k * 1e-5;
      for (let i = 0; i < p.index.length; i++) {
        const v = p.index[i],
          u = st[2 * v] * k,
          w = st[2 * v + 1] * k,
          L = (out[I[i0 + i]] ??= []);
        let j = 0;
        while (j < L.length && (Math.abs(L[j] - u) > e || Math.abs(L[j + 1] - w) > e)) j += 2;
        if (j === L.length && j < 16) L.push(u, w);
      }
    }
    i0 += p.index.length;
  }
  return out;
}
const det3 = (M: ArrayLike<number>) =>
  M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]);
/** escolhe, em cada canto, a coordenada de construção que melhor respeita as medidas do triângulo */
function lay(P: Float32Array, V: number[], S: (number[] | null)[]): Float32Array {
  const st = new Float32Array(V.length * 2);
  for (let t = 0; t < V.length; t += 3) {
    const [a, b, c] = [V[t], V[t + 1], V[t + 2]],
      A = S[a],
      B = S[b],
      D = S[c];
    if (!A || !B || !D) continue;
    const L = (i: number, j: number) => Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]),
      ab = L(a, b),
      bc = L(b, c),
      ca = L(c, a);
    let best = (ab + bc + ca) * 0.5;
    for (let i = 0; i < A.length; i += 2)
      for (let j = 0; j < B.length; j += 2) {
        const e1 = Math.abs(Math.hypot(A[i] - B[j], A[i + 1] - B[j + 1]) - ab);
        if (e1 >= best) continue;
        for (let k = 0; k < D.length; k += 2) {
          const e =
            e1 + Math.abs(Math.hypot(B[j] - D[k], B[j + 1] - D[k + 1]) - bc) + Math.abs(Math.hypot(D[k] - A[i], D[k + 1] - A[i + 1]) - ca);
          if (e >= best) continue;
          best = e;
          st.set([A[i], A[i + 1], B[j], B[j + 1], D[k], D[k + 1]], 2 * t);
        }
      }
  }
  return st;
}
/** quinas entre faces miúdas ficam macias: o relevo delas vem do mapa de normais, sem gastar ilhas */
function gentle(m: Mesh, smooth: number, texel: number): Uint8Array {
  const t = m.topo,
    FN = m.faceNormals(),
    cos = Math.cos((smooth * Math.PI) / 180),
    par = new Int32Array(m.nF),
    area = new Float64Array(m.nF),
    edge = new Float64Array(m.nF),
    ease = new Uint8Array(t.nE),
    hard: [number, number, number][] = [];
  for (let f = 0; f < m.nF; f++) {
    par[f] = f;
    area[f] = FN[4 * f + 3];
  }
  const find = (x: number) => {
    while (par[x] !== x) x = par[x] = par[par[x]];
    return x;
  };
  const len = (e: number) => {
    const a = 3 * t.ea[e],
      b = 3 * t.eb[e];
    return Math.hypot(m.P[a] - m.P[b], m.P[a + 1] - m.P[b + 1], m.P[a + 2] - m.P[b + 2]);
  };
  for (let e = 0; e < t.nE; e++) {
    if (t.cnt[e] !== 2) continue;
    const a = t.f0[e],
      b = t.f1[e],
      d = FN[4 * a] * FN[4 * b] + FN[4 * a + 1] * FN[4 * b + 1] + FN[4 * a + 2] * FN[4 * b + 2];
    if (d >= cos) {
      const x = find(a),
        y = find(b);
      if (x !== y) {
        par[y] = x;
        area[x] += area[y];
      }
    } else if (d > -0.2 && m.G[a] === m.G[b]) hard.push([d, e, len(e)]);
  }
  // contorno vivo de cada região: área/contorno dá a espessura
  for (const [, e, l] of hard) {
    edge[find(t.f0[e])] += l;
    edge[find(t.f1[e])] += l;
  }
  for (const [d, e] of hard.sort((a, b) => b[0] - a[0])) {
    const small = [t.f0[e], t.f1[e]].some((f) => {
      const r = find(f);
      return area[r] < (6 * texel) ** 2 || (2 * area[r]) / (edge[r] || 1) < 2.5 * texel;
    });
    if (small && d > -0.05) ease[e] = 1;
  }
  return ease;
}

/** direções no hemisfério, mais densas perto da normal */
const HEMI = Array.from({ length: 48 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 48) * 0.985,
    a = i * 2.399963;
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)];
});
/** marca os triângulos que nenhum raio liga ao lado de fora */
function buried(
  P: Float32Array,
  I: Uint32Array,
  tag: ArrayLike<number>,
  solid: Uint8Array,
  bone: ArrayLike<number>,
  diag: number,
): Uint8Array {
  const n = I.length / 3,
    T = new Tree(P, I, tag),
    out = new Uint8Array(n),
    bones = new Set(Array.from(bone as any as number[])),
    // só esconde quem se mexe junto: a tampa não esconde o interior do baú
    ok = new Map<number, Uint8Array>();
  for (const b of bones)
    ok.set(
      b,
      Uint8Array.from(solid, (s, i) => +(s && bone[i] === b)),
    );
  const step = diag * 0.02,
    eps = diag * 2e-4;
  for (let t = 0; t < n; t++) {
    const a = 3 * I[3 * t],
      b = 3 * I[3 * t + 1],
      c = 3 * I[3 * t + 2],
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-20) {
      out[t] = 1;
      continue;
    }
    nx /= l;
    ny /= l;
    nz /= l;
    const lu = Math.sqrt(ux * ux + uy * uy + uz * uz),
      tx = ux / lu,
      ty = uy / lu,
      tz = uz / lu,
      bx = ny * tz - nz * ty,
      by = nz * tx - nx * tz,
      bz = nx * ty - ny * tx,
      f = ok.get(bone[tag[t]])!,
      k = Math.max(2, Math.min(12, Math.ceil(Math.sqrt(l / 2) / step)));
    let see = false;
    for (let i = 0; i < k && !see; i++)
      for (let j = 0; j < k - i && !see; j++) {
        const u = (i + 1 / 3) / k,
          v = (j + 1 / 3) / k,
          x = P[a] + ux * u + vx * v + nx * eps,
          y = P[a + 1] + uy * u + vy * v + ny * eps,
          z = P[a + 2] + uz * u + vz * v + nz * eps;
        for (let r = 0; r < 48; r++) {
          const h = HEMI[(r * 7) % 48],
            dx = tx * h[0] + bx * h[1] + nx * h[2],
            dy = ty * h[0] + by * h[1] + ny * h[2],
            dz = tz * h[0] + bz * h[1] + nz * h[2];
          if (!T.cast(x, y, z, dx, dy, dz, 0, diag * 2, f, 0, true)) {
            see = true;
            break;
          }
        }
      }
    if (!see) out[t] = 1;
  }
  return out;
}

export async function ready() {
  await MeshoptSimplifier.ready;
  await MeshoptTangents.ready;
}
/** triângulos de cada peça já contando as cópias */
const cost = (I: Uint32Array, part: Uint16Array, copies: number[]) => {
  let n = 0;
  for (let i = 0; i < I.length; i += 3) n += copies[part[I[i]]];
  return n;
};

export function lowPoly(parts: LowPart[], o: LowOpts, say: (s: string) => void = () => {}): { low: Low; high: High } {
  const H = gather(parts),
    { P, I, part, cls, maps } = welded(parts, H),
    copies = parts.map((p) => p.at.length / 16),
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < H.position.length; i++) {
    const k = i % 3,
      q = H.position[i];
    if (q < lo[k]) lo[k] = q;
    if (q > hi[k]) hi[k] = q;
  }
  const diag = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1,
    from = I.length / 3;
  // peças prontas entram como estão; as que viram relevo não entram
  const free: number[] = [],
    kept: number[] = [];
  for (let t = 0; t < from; t++) {
    const p = parts[part[I[3 * t]]];
    if (p.flat) continue;
    (p.keep ? kept : free).push(I[3 * t], I[3 * t + 1], I[3 * t + 2]);
  }
  const F = Uint32Array.from(free),
    K = Uint32Array.from(kept),
    // jeito de desenhar de cada vértice soldado (as bordas entre jeitos já vêm separadas)
    vc = new Uint8Array(part.length);
  for (let i = 0; i < I.length; i++) vc[I[i]] = cls[(i / 3) | 0];
  const real = new Float32Array(P.length);
  for (let i = 0; i < part.length; i++) for (let k = 0; k < 3; k++) real[3 * i + k] = P[3 * i + k] / (parts[part[i]].weight ?? 1);
  const solid = Uint8Array.from(parts, (p) => +p.groups.every((g) => g.cls === 0)),
    bone = parts.map((p) => p.bone ?? -1);
  let error = 0;
  const { of: unit, list: ring } = units(parts, P, I, cls, maps, part.length, diag * 0.4);
  /** quais pedaços ficam melhores por anéis no desvio e, e o total de triângulos */
  const weigh = (r: Uint32Array, e: number) => {
    const n = new Float64Array(ring.length),
      via = new Uint8Array(ring.length);
    let total = 0;
    for (let i = 0; i < r.length; i += 3) n[unit[r[i]]]++;
    for (let u = 0; u < n.length; u++) {
      const q = ring[u];
      let c = n[u];
      // pedaço menor que o desvio some dos dois jeitos
      if (q && c > 0) {
        const l = q.loops.at(e * RING);
        if (l <= c * 1.2 + 2) {
          via[u] = 1;
          c = l;
        }
      }
      if (c) total += c * copies[q ? q.part : owner[u]];
    }
    return { via, total };
  };
  const owner = new Uint16Array(ring.length);
  for (let v = 0; v < unit.length; v++) if (unit[v] >= 0) owner[unit[v]] = part[v];
  const reduce = (budget: number): Uint32Array => {
    // o mesmo desvio em metros para todas as peças: quem tem mais curva fica com mais triângulos
    const cut = (src: Uint32Array, e: number, n = 0) =>
      MeshoptSimplifier.simplify(src, P, 3, n, e, ['ErrorAbsolute', 'Prune', 'RegularizeLight']) as [Uint32Array, number];
    const flat = diag * 1e-6;
    let be = flat;
    if (cost(F, part, copies) > budget && weigh(F, flat).total > budget) {
      let rough: Uint32Array = F;
      if (F.length / 3 > budget * 8) rough = cut(F, diag, Math.round(budget * 6) * 3)[0];
      let a = flat,
        b = diag * 0.3;
      be = b;
      for (let i = 0; i < 16; i++) {
        const e = Math.sqrt(a * b),
          { total } = weigh(cut(rough, e)[0], e);
        if (total > budget) a = e;
        else {
          b = be = e;
          if (total > budget * 0.97) break;
        }
      }
    }
    // última passada sai da malha original, com o desvio encontrado
    for (let i = 0; ; i++) {
      const [r] = be > flat ? cut(F, be) : [F],
        { via, total } = weigh(r, be);
      if (total > budget * 1.01 && be > flat && i < 6) {
        be *= 1.04;
        continue;
      }
      error = be > flat ? be : 0;
      if (!via.includes(1)) return r;
      const out: number[] = [];
      for (let t = 0; t < r.length; t += 3) if (!via[unit[r[t]]]) out.push(r[t], r[t + 1], r[t + 2]);
      ring.forEach((u, k) => u && via[k] && out.push(...ringed(u, be * RING)));
      return Uint32Array.from(out);
    }
  };
  say('Simplificando');
  const extra = cost(K, part, copies);
  let want = Math.max(64, o.tris - extra),
    L = reduce(want),
    hiddenN = 0;
  const all = (x: Uint32Array) => {
    const r = new Uint32Array(x.length + K.length);
    r.set(x);
    r.set(K, x.length);
    return r;
  };
  let A = all(L);
  if (o.hidden !== false && parts.length + from > 1) {
    say('Tirando faces escondidas');
    for (let pass = 0; pass < 2; pass++) {
      const tg = new Uint16Array(A.length / 3);
      for (let t = 0; t < tg.length; t++) tg[t] = part[A[3 * t]];
      const gone = buried(real, A, tg, solid, bone, diag),
        keepT: number[] = [];
      let n = 0;
      for (let t = 0; t < tg.length; t++)
        if (gone[t] && copies[tg[t]] === 1) n++;
        else keepT.push(A[3 * t], A[3 * t + 1], A[3 * t + 2]);
      const total = cost(A, part, copies),
        left = cost(Uint32Array.from(keepT), part, copies);
      // sobrou orçamento: gasta nas faces que aparecem
      if (pass === 0 && left < o.tris * 0.94 && total > o.tris * 0.9 && F.length / 3 > want) {
        want = Math.min(want * 2.5, (want * total) / Math.max(1, left));
        L = reduce(want);
        A = all(L);
        continue;
      }
      hiddenN = n;
      A = Uint32Array.from(keepT);
      break;
    }
  }
  // quem sumiu inteiro na simplificação vira relevo na textura de quem está atrás
  {
    const comp = new Int32Array(part.length).fill(-1),
      up = (x: number): number => {
        while (comp[x] >= 0) x = comp[x];
        return x;
      };
    for (let i = 0; i < I.length; i += 3) {
      const a = up(I[i]);
      for (const q of [I[i + 1], I[i + 2]]) {
        const b = up(q);
        if (b !== up(a)) comp[b] = up(a);
      }
    }
    const alive = new Set<number>();
    for (const v of L) alive.add(up(v));
    for (const v of K) alive.add(up(v));
    for (let t = 0; t < from; t++) if (H.tag[t] < H.flat && !alive.has(up(I[3 * t]))) H.tag[t] += parts.length;
  }
  say('Abrindo a textura única');
  return { low: finish(parts, real, A, part, vc, builds(parts, I, part.length), o, diag, error, { from: from, hidden: hiddenN }), high: H };
}

/** normais, UV num quadrado só, tangentes e cópias */
function finish(
  parts: LowPart[],
  P: Float32Array,
  A: Uint32Array,
  part: Uint16Array,
  vc: Uint8Array,
  build: (number[] | null)[],
  o: LowOpts,
  diag: number,
  error: number,
  st: { from: number; hidden: number },
): Low {
  // limpa triângulos sem área
  const I: number[] = [],
    G: number[] = [];
  for (let t = 0; t < A.length; t += 3) {
    const a = A[t],
      b = A[t + 1],
      c = A[t + 2];
    if (a === b || b === c || a === c) continue;
    I.push(a, b, c);
    G.push(part[a] * 3 + vc[a]);
  }
  const map = new Int32Array(P.length / 3).fill(-1),
    Q: number[] = [],
    C = new Uint32Array(I.length);
  for (let i = 0; i < I.length; i++) {
    const v = I[i];
    if (map[v] < 0) {
      map[v] = Q.length / 3;
      Q.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]);
    }
    C[i] = map[v];
  }
  const nT = I.length / 3,
    used = [...new Set(G)].sort((a, b) => a - b),
    gi = new Map(used.map((g, i) => [g, i])),
    m = new Mesh(
      Float32Array.from(Q),
      Uint32Array.from({ length: nT + 1 }, (_, i) => 3 * i),
      C,
      Uint16Array.from(G, (g) => gi.get(g)!),
    );
  m.groups = used.map(String);
  m.smooth = o.smooth ?? 55;
  m.st = lay(P, I, build);
  const ease = gentle(m, m.smooth, Math.sqrt(m.area() / 0.6) / (o.res ?? 2048));
  const weights: Record<string, number> = {};
  for (const g of used) weights[g] = parts[Math.floor(g / 3)].density ?? 1;
  const w = unwrap(m, { pad: o.pad ?? 4, weights, grid: 1024, ease, thin: true, strict: true }),
    uv = w.mesh.uv!,
    { N } = cornerNormals(m, ease),
    pc = new Float32Array(9 * nT);
  for (let c = 0; c < C.length; c++) for (let k = 0; k < 3; k++) pc[3 * c + k] = Q[3 * C[c] + k];
  // convenção dos motores: V para baixo; o sinal volta ao do estúdio, com V para cima
  const T = tangents(pc, N, uv);
  // cantos iguais viram um vértice só
  const key = new Map<string, number>(),
    rep: number[] = [],
    ix = new Uint32Array(C.length),
    h = new Float32Array(1),
    hb = new Int32Array(h.buffer),
    q3 = (x: number) => Math.round(x * 4096);
  void hb;
  for (let c = 0; c < C.length; c++) {
    const k = `${C[c]},${q3(N[3 * c])},${q3(N[3 * c + 1])},${q3(N[3 * c + 2])},${Math.round(uv[2 * c] * 1048576)},${Math.round(uv[2 * c + 1] * 1048576)},${q3(T[4 * c])},${q3(T[4 * c + 1])},${q3(T[4 * c + 2])},${T[4 * c + 3]}`;
    let i = key.get(k);
    if (i === undefined) {
      i = rep.length;
      key.set(k, i);
      rep.push(c);
    }
    ix[c] = i;
  }
  const n0 = rep.length,
    tagT = Uint16Array.from({ length: nT }, (_, t) => Math.floor(G[t] / 3)),
    // vértices e triângulos por peça, para repetir as cópias
    vOf = new Uint16Array(n0);
  for (let c = 0; c < C.length; c++) vOf[ix[c]] = tagT[(c / 3) | 0];
  let nV = n0,
    nX = nT;
  const count = new Map<number, [number, number]>();
  for (const p of vOf) (count.get(p) ?? count.set(p, [0, 0]).get(p)!)[0]++;
  for (const p of tagT) count.get(p)![1]++;
  for (const [p, [a, b]] of count) {
    const k = parts[p].at.length / 16 - 1;
    nV += a * k;
    nX += b * k;
  }
  const out: Low = {
    position: new Float32Array(3 * nV),
    normal: new Float32Array(3 * nV),
    tangent: new Float32Array(4 * nV),
    uv: new Float32Array(2 * nV),
    index: new Uint32Array(3 * nX),
    groups: [],
    tag: new Uint16Array(nX),
    part: new Uint16Array(nV),
    own: new Uint32Array(0),
    error,
    diag,
    density: w.info.density,
    coverage: w.info.coverage,
    charts: w.info.charts,
    stats: { ...st, tris: nX },
  };
  for (let i = 0; i < n0; i++) {
    const c = rep[i];
    for (let k = 0; k < 3; k++) {
      out.position[3 * i + k] = pc[3 * c + k];
      out.normal[3 * i + k] = N[3 * c + k];
    }
    for (let k = 0; k < 4; k++) out.tangent[4 * i + k] = T[4 * c + k];
    out.uv[2 * i] = uv[2 * c];
    out.uv[2 * i + 1] = uv[2 * c + 1];
    out.part[i] = vOf[i];
  }
  // triângulos por jeito de desenhar: próprios primeiro, cópias depois
  const tris: { a: number; b: number; c: number; p: number; k: Class; own: boolean }[] = [];
  for (let t = 0; t < nT; t++)
    tris.push({ a: ix[3 * t], b: ix[3 * t + 1], c: ix[3 * t + 2], p: tagT[t], k: (G[t] % 3) as Class, own: true });
  let v0 = n0;
  for (const p of count.keys()) {
    const at = parts[p].at,
      vs: number[] = [];
    for (let i = 0; i < n0; i++) if (vOf[i] === p) vs.push(i);
    const to = new Map(vs.map((v, i) => [v, i])),
      own = tris.filter((t) => t.own && t.p === p);
    if (at.length <= 16) continue;
    const inv = inverse(at, 0);
    for (let c = 1; c < at.length / 16; c++) {
      const M = mul(at, 16 * c, inv),
        { n: Nm, s } = nrm(M, 0),
        Lm = lin(M, 0);
      vs.forEach((v, i) => {
        const j = v0 + i;
        xf(M, 0, out.position, 3 * v, out.position, 3 * j);
        dir(Nm, out.normal, 3 * v, out.normal, 3 * j);
        dir(Lm, out.tangent, 4 * v, out.tangent, 4 * j);
        out.tangent[4 * j + 3] = out.tangent[4 * v + 3] * s;
        out.uv[2 * j] = out.uv[2 * v];
        out.uv[2 * j + 1] = out.uv[2 * v + 1];
        out.part[j] = p;
      });
      for (const t of own) {
        const a = v0 + to.get(t.a)!,
          b = v0 + to.get(t.b)!,
          d = v0 + to.get(t.c)!;
        tris.push({ a, b: s < 0 ? d : b, c: s < 0 ? b : d, p, k: t.k, own: false });
      }
      v0 += vs.length;
    }
  }
  const own: number[] = [];
  let j = 0;
  for (const k of [0, 1, 2] as Class[]) {
    const s = j;
    for (const t of tris)
      if (t.k === k) {
        out.index[3 * j] = t.a;
        out.index[3 * j + 1] = t.b;
        out.index[3 * j + 2] = t.c;
        out.tag[j] = t.p;
        if (t.own) own.push(j);
        j++;
      }
    if (j > s) out.groups.push({ cls: k, start: 3 * s, count: 3 * (j - s) });
  }
  out.own = Uint32Array.from(own);
  return out;
}
/** tangentes MikkTSpace por canto, com V para cima como no resto do estúdio */
export function tangents(p: Float32Array, n: Float32Array, uv: Float32Array): Float32Array {
  return MeshoptTangents.generateTangents(null, p, 3, n, 3, uv, 2, ['Compatible']);
}
const inverse = (M: ArrayLike<number>, o: number): number[] => {
  const { n } = nrm(M, o),
    a = M[o],
    b = M[o + 1],
    c = M[o + 2],
    s =
      Math.sign(
        a * (M[o + 5] * M[o + 10] - M[o + 6] * M[o + 9]) -
          b * (M[o + 4] * M[o + 10] - M[o + 6] * M[o + 8]) +
          c * (M[o + 4] * M[o + 9] - M[o + 5] * M[o + 8]),
      ) || 1,
    q = n.map((x) => x * s),
    det = a * q[0] + b * q[1] + c * q[2],
    r = [q[0] / det, q[3] / det, q[6] / det, q[1] / det, q[4] / det, q[7] / det, q[2] / det, q[5] / det, q[8] / det],
    x = M[o + 12],
    y = M[o + 13],
    z = M[o + 14];
  return [
    r[0],
    r[1],
    r[2],
    0,
    r[3],
    r[4],
    r[5],
    0,
    r[6],
    r[7],
    r[8],
    0,
    -(r[0] * x + r[3] * y + r[6] * z),
    -(r[1] * x + r[4] * y + r[7] * z),
    -(r[2] * x + r[5] * y + r[8] * z),
    1,
  ];
};
const mul = (A: ArrayLike<number>, o: number, B: number[]): Float32Array => {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let k = 0; k < 4; k++)
      r[4 * c + k] = A[o + k] * B[4 * c] + A[o + 4 + k] * B[4 * c + 1] + A[o + 8 + k] * B[4 * c + 2] + A[o + 12 + k] * B[4 * c + 3];
  return r;
};
