/** Relevo: mapa de altura com máscara → malha de contorno liso, assentada em qualquer superfície. */
import { inflateSync } from 'fflate';
import { type V3, cross as cross3, dot, sub } from './math.ts';
import { Mesh } from './mesh.ts';

export interface ReliefMap {
  /** colunas e linhas */ w: number;
  h: number;
  /** posição da primeira amostra e passo, na unidade em que o mapa foi feito */ x: number;
  y: number;
  dx: number;
  dy: number;
  /** cobertura 0–1; o contorno passa em 0,5 */ mask: Float32Array;
  /** altura acima da base */ height: Float32Array;
  /** outros desenhos no mesmo quadro, de 0 a 1: tom da pintura, onde é vermelho… */ extra?: Record<string, Float32Array>;
  /** pintura que acompanha o relevo, como endereço data:, para usar em decal({image}) */ img?: string;
}
interface Stored {
  w: number;
  h: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  top: number;
  d: string;
  /** 2: altura em 16 bits, guardada como diferença para o vizinho da esquerda, byte alto e depois byte baixo */ b?: number;
  /** 1: só a metade esquerda; a última coluna é o eixo de simetria */ s?: number;
  /** nomes dos quadros extras, um byte por ponto, depois da altura */ e?: string[];
  /** pintura, como endereço data: */ img?: string;
}
let store: Record<string, Record<string, Stored>> = {};
export const setReliefs = (d: typeof store) => {
  store = d;
};
/** mapas guardados na biblioteca: reliefMaps('dragao').cabeca */
export function reliefMaps(name: string): Record<string, ReliefMap> {
  const S = store[name];
  if (!S) throw new Error(`Não existe o relevo "${name}". Há: ${Object.keys(store).join(', ') || '(nenhum)'}.`);
  const out: Record<string, ReliefMap> = {};
  for (const k in S) {
    const { w: w0, h, x, y, dx, dy, top, d, b: bytes = 1, s: half, e: names = [], img } = S[k],
      b = atob(d),
      u = new Uint8Array(b.length);
    for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
    const r = inflateSync(u.subarray(2, -4)),
      n = w0 * h,
      w = half ? 2 * w0 - 1 : w0,
      mask = new Float32Array(w * h),
      height = new Float32Array(w * h),
      extra: Record<string, Float32Array> = {};
    names.forEach((t, c) => {
      const L = (extra[t] = new Float32Array(w * h)),
        at = (1 + bytes + c) * n;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w0; i++) {
          L[i + j * w] = r[at + i + j * w0] / 255;
          if (half) L[w - 1 - i + j * w] = L[i + j * w];
        }
    });
    for (let j = 0; j < h; j++) {
      let q = 0;
      for (let i = 0; i < w0; i++) {
        const k = i + j * w0;
        if (bytes === 2) q = (q + (r[n + k] << 8) + r[2 * n + k]) & 0xffff;
        const m = r[k] / 255,
          z = (bytes === 2 ? q / 65535 : r[n + k] / 255) * top;
        for (const e of half ? [i, w - 1 - i] : [i]) {
          mask[e + j * w] = m;
          height[e + j * w] = z;
        }
      }
    }
    out[k] = { w, h, x, y, dx, dy, mask, height, ...(names.length ? { extra } : {}), ...(img ? { img } : {}) };
  }
  return out;
}
/** lê um quadro do mapa em qualquer ponto: 'mask', 'height' ou um dos extras. Fora do mapa vale o da borda. */
export function reliefAt(m: ReliefMap, what = 'height'): (x: number, y: number) => number {
  const L = what === 'mask' ? m.mask : what === 'height' ? m.height : m.extra?.[what];
  if (!L) throw new Error(`O relevo não tem o quadro "${what}". Há: ${['mask', 'height', ...Object.keys(m.extra ?? {})].join(', ')}.`);
  return (x, y) => {
    const a = Math.min(m.w - 1.001, Math.max(0, (x - m.x) / m.dx)),
      b = Math.min(m.h - 1.001, Math.max(0, (y - m.y) / m.dy)),
      i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j,
      k = i + j * m.w;
    return (1 - v) * ((1 - u) * L[k] + u * L[k + 1]) + v * ((1 - u) * L[k + m.w] + u * L[k + m.w + 1]);
  };
}
export interface ReliefOpts {
  /**
   * ponto da frente para (x, y, altura); edge: ponto do contorno, que deve entrar na superfície.
   * rise vai de 0 no contorno a 1 logo adiante: multiplique por ele qualquer volume somado aqui, senão a borda serrilha
   */
  at: (x: number, y: number, h: number, edge: boolean, rise: number) => V3;
  /** ponto das costas, ou null onde a peça de baixo já esconde as costas */
  back?: (x: number, y: number, h: number, edge: boolean, rise: number) => V3 | null;
  /** pé da parede embaixo de cada ponto do contorno, ou null onde não precisa. Deixa lisa a lateral de um relevo alto */
  foot?: (x: number, y: number) => V3 | null;
  /** 1 usa todas as amostras; 2 pula uma sim, uma não */
  step?: number;
}
/** malha do relevo. Sem `back` fica só a frente, aberta por baixo. */
export function relief(m: ReliefMap, o: ReliefOpts): Mesh {
  const st = Math.max(1, Math.round(o.step ?? 1)),
    W = Math.floor((m.w - 1) / st) + 1,
    H = Math.floor((m.h - 1) / st) + 1,
    f = (i: number, j: number) => m.mask[i * st + j * st * m.w] - 0.5,
    // a borda desce arredondada até o contorno, pela distância de verdade: pela máscara ela sairia com os degraus da grade
    far = depths(W, H, f),
    rise = (d: number) => Math.min(1, d / 3) * (2 - Math.min(1, d / 3)),
    z = (i: number, j: number) => m.height[i * st + j * st * m.w] * rise(far[i + j * W]),
    P: V3[] = [],
    B: (V3 | null)[] = [],
    where: [number, number, number, number, number][] = [],
    ids = new Map<number, number>(),
    add = (key: number, i: number, j: number, h: number, edge: boolean, d: number) => {
      let id = ids.get(key);
      if (id === undefined) {
        const x = m.x + i * st * m.dx,
          y = m.y + j * st * m.dy;
        id = where.length;
        ids.set(key, id);
        where.push([x, y, h, edge ? 1 : 0, d]);
      }
      return id;
    },
    node = (i: number, j: number) => add((i + j * W) * 3, i, j, z(i, j), false, far[i + j * W]),
    cross = (i0: number, j0: number, i1: number, j1: number) => {
      const a = f(i0, j0),
        t = Math.min(0.88, Math.max(0.12, a / (a - f(i1, j1)))),
        lo = Math.min(i0, i1) + Math.min(j0, j1) * W;
      return add(lo * 3 + (j0 === j1 ? 1 : 2), i0 + (i1 - i0) * t, j0 + (j1 - j0) * t, 0, true, 0);
    },
    F: number[][] = [];
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < W - 1; i++) {
      const c = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ],
        s = c.map(([a, b]) => f(a, b) > 0),
        n = s.filter(Boolean).length;
      if (!n) continue;
      const polys: number[][] = [];
      if (n === 2 && s[0] === s[2]) {
        for (let k = 0; k < 4; k++)
          if (s[k]) {
            const p = c[k],
              a = c[(k + 3) % 4],
              b = c[(k + 1) % 4];
            polys.push([cross(p[0], p[1], a[0], a[1]), node(p[0], p[1]), cross(p[0], p[1], b[0], b[1])]);
          }
      } else {
        const q: number[] = [];
        for (let k = 0; k < 4; k++) {
          const a = c[k],
            b = c[(k + 1) % 4];
          if (s[k]) q.push(node(a[0], a[1]));
          if (s[k] !== s[(k + 1) % 4]) q.push(s[k] ? cross(a[0], a[1], b[0], b[1]) : cross(b[0], b[1], a[0], a[1]));
        }
        polys.push(q);
      }
      for (const q of polys) {
        if (q.length < 4) {
          F.push(q);
          continue;
        }
        // cada polígono começa no canto cuja diagonal acompanha o relevo; na outra, as cristas saem serrilhadas
        const H = q.map((k) => where[k][2]);
        if (q.length === 4) {
          const [a, b, c, d] = q;
          if (Math.abs(H[0] - H[2]) <= Math.abs(H[1] - H[3])) F.push([a, b, c], [a, c, d]);
          else F.push([b, c, d], [b, d, a]);
        } else {
          // três cantos dentro: leque a partir do canto do meio
          const k = q.findIndex((_, i) => [i, i + 1, i + 4].every((t) => !where[q[t % 5]][3]));
          for (let t = 1; t < 4; t++) F.push([q[k], q[(k + t) % 5], q[(k + t + 1) % 5]]);
        }
      }
    }
  smoothBorder(where, F, Math.abs(m.dx * st), Math.abs(m.dy * st));
  for (const [x, y, h, e, d] of where) {
    P.push(o.at(x, y, h, !!e, rise(d)));
    B.push(o.back ? o.back(x, y, h, !!e, rise(d)) : null);
  }
  smoothBand(P, where, F);
  // a frente olha para o lado em que a altura cresce
  let turn = 0;
  for (let k = 0; k < F.length; k += Math.max(1, F.length >> 6)) {
    const q = F[k],
      [a, b, c] = [P[q[0]], P[q[1]], P[q[2]]],
      n = cross3(sub(b, a), sub(c, a)),
      [x, y] = where[q[0]];
    turn += Math.sign(dot(n, sub(o.at(x, y, 5, false, 1), o.at(x, y, 0, false, 1))));
  }
  if (turn < 0) for (const q of F) q.reverse();
  const front = F.slice(),
    feet = new Map<number, number | null>();
  if (o.foot) {
    const put = (k: number) => {
        let id = feet.get(k);
        if (id === undefined) {
          const p = o.foot!(where[k][0], where[k][1]);
          id = p ? P.push(p) - 1 : null;
          feet.set(k, id);
        }
        return id;
      },
      pair = new Set<string>();
    for (const q of front) for (let i = 0; i < q.length; i++) pair.add(q[i] + ' ' + q[(i + 1) % q.length]);
    for (const q of front)
      for (let i = 0; i < q.length; i++) {
        const a = q[i],
          b = q[(i + 1) % q.length];
        if (!where[a][3] || !where[b][3] || pair.has(b + ' ' + a)) continue;
        const u = put(a),
          v = put(b);
        if (u !== null) F.push([b, a, u]);
        if (v !== null) F.push(u !== null ? [b, u, v] : [b, a, v]);
      }
  }
  if (o.back) {
    const at = B.map(() => -1),
      put = (k: number) => {
        // o contorno, ou o pé dele, é o mesmo ponto na frente e nas costas
        if (at[k] < 0) at[k] = P.push(B[k]!) - 1;
        return at[k];
      },
      edge = new Set<number>();
    for (const [k, id] of ids) if (k % 3) edge.add(id);
    for (const q of front) if (q.every((k) => B[k])) F.push(q.map((k) => (edge.has(k) ? (feet.get(k) ?? k) : put(k))).reverse());
  }
  return Mesh.from(P, F);
}
/** distância de cada nó de dentro até o contorno, em células */
function depths(W: number, H: number, f: (i: number, j: number) => number) {
  const D = new Float32Array(W * H).fill(1e9),
    v = Float32Array.from(D, (_, k) => f(k % W, (k / W) | 0));
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const k = i + j * W;
      if (v[k] <= 0) continue;
      // distância até o corte em cada eixo, combinada como a de uma reta
      const cut = (q: number, ok: boolean) => (ok && v[q] <= 0 ? Math.min(0.88, Math.max(0.12, v[k] / (v[k] - v[q]))) : 1e9),
        a = Math.min(cut(k - 1, i > 0), cut(k + 1, i < W - 1)),
        b = Math.min(cut(k - W, j > 0), cut(k + W, j < H - 1));
      D[k] = Math.min(a, b) < 1e8 ? 1 / Math.hypot(1 / a, 1 / b) : 1e9;
    }
  const pull = (k: number, q: number, ok: boolean, d: number) => {
    if (ok && v[q] > 0 && D[q] + d < D[k]) D[k] = D[q] + d;
  };
  for (let n = 0; n < W * H; n++) {
    const i = n % W,
      j = (n / W) | 0;
    if (v[n] <= 0) continue;
    pull(n, n - 1, i > 0, 1);
    pull(n, n - W, j > 0, 1);
    pull(n, n - W - 1, i > 0 && j > 0, Math.SQRT2);
    pull(n, n - W + 1, i < W - 1 && j > 0, Math.SQRT2);
  }
  for (let n = W * H - 1; n >= 0; n--) {
    const i = n % W,
      j = (n / W) | 0;
    if (v[n] <= 0) continue;
    pull(n, n + 1, i < W - 1, 1);
    pull(n, n + W, j < H - 1, 1);
    pull(n, n + W + 1, i < W - 1 && j < H - 1, Math.SQRT2);
    pull(n, n + W - 1, i > 0 && j < H - 1, Math.SQRT2);
  }
  return D;
}
/** alisa o contorno em degraus que a grade deixa, sem afastar cada ponto mais que uma fração da célula */
function smoothBorder(Q: [number, number, number, number, number][], F: number[][], dx: number, dy: number) {
  const next = new Map<number, number[]>();
  for (const q of F)
    for (let i = 0; i < q.length; i++) {
      const a = q[i],
        b = q[(i + 1) % q.length];
      if (!Q[a][3] || !Q[b][3]) continue;
      for (const [u, v] of [
        [a, b],
        [b, a],
      ])
        next.set(u, [...(next.get(u) ?? []), v]);
    }
  const from = new Map([...next.keys()].map((k) => [k, [Q[k][0], Q[k][1]]]));
  for (let it = 0; it < 10; it++) {
    const to: [number, number, number][] = [];
    for (const [k, L] of next) {
      if (L.length !== 2) continue;
      const [a, b] = L,
        o = from.get(k)!,
        c = (i: 0 | 1, d: number) => {
          const v = Q[k][i] * 0.5 + (Q[a][i] + Q[b][i]) * 0.25;
          return Math.min(o[i] + 0.4 * d, Math.max(o[i] - 0.4 * d, v));
        };
      to.push([k, c(0, dx), c(1, dy)]);
    }
    for (const [k, x, y] of to) {
      Q[k][0] = x;
      Q[k][1] = y;
    }
  }
}
/** largura da faixa alisada, em células */
const BAND = 7;
/** alisa no espaço a faixa logo depois do contorno: num relevo alto ela sobe quase a prumo, e a grade apareceria em dentes */
function smoothBand(P: V3[], Q: [number, number, number, number, number][], F: number[][]) {
  const near = new Map<number, Set<number>>();
  for (const q of F)
    for (let i = 0; i < q.length; i++)
      for (const j of [i + 1, i + q.length - 1]) {
        const a = q[i];
        if (Q[a][3] || Q[a][4] >= BAND) continue;
        if (!near.has(a)) near.set(a, new Set());
        near.get(a)!.add(q[j % q.length]);
      }
  for (let it = 0; it < 8; it++) {
    const to: [number, V3][] = [];
    for (const [k, L] of near) {
      const c: V3 = [0, 0, 0],
        // quanto mais perto do contorno, mais alisa
        w = 0.7 * Math.min(1, 1.5 * (1 - Q[k][4] / BAND));
      for (const n of L) for (const x of [0, 1, 2]) c[x] += P[n][x] / L.size;
      to.push([k, [0, 1, 2].map((x) => P[k][x] * (1 - w) + c[x] * w) as V3]);
    }
    for (const [k, p] of to) P[k] = p;
  }
}
