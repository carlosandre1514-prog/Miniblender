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
    const { w, h, x, y, dx, dy, top, d } = S[k],
      b = atob(d),
      u = new Uint8Array(b.length);
    for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
    const r = inflateSync(u.subarray(2, -4)),
      n = w * h,
      mask = new Float32Array(n),
      height = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      mask[i] = r[i] / 255;
      height[i] = (r[n + i] / 255) * top;
    }
    out[k] = { w, h, x, y, dx, dy, mask, height };
  }
  return out;
}
export interface ReliefOpts {
  /** ponto da frente para (x, y, altura); edge: ponto do contorno, que deve entrar na superfície */
  at: (x: number, y: number, h: number, edge: boolean) => V3;
  /** ponto das costas, ou null onde a peça de baixo já esconde as costas */
  back?: (x: number, y: number, h: number, edge: boolean) => V3 | null;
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
    // a borda desce arredondada até o contorno, sem os degraus da grade
    z = (i: number, j: number) => {
      const e = Math.min(1, Math.max(0, f(i, j) * 2.1));
      return m.height[i * st + j * st * m.w] * Math.sqrt(e * (2 - e));
    },
    P: V3[] = [],
    B: (V3 | null)[] = [],
    where: [number, number, number, number][] = [],
    ids = new Map<number, number>(),
    add = (key: number, i: number, j: number, h: number, edge: boolean) => {
      let id = ids.get(key);
      if (id === undefined) {
        const x = m.x + i * st * m.dx,
          y = m.y + j * st * m.dy;
        id = where.length;
        ids.set(key, id);
        where.push([x, y, h, edge ? 1 : 0]);
      }
      return id;
    },
    node = (i: number, j: number) => add((i + j * W) * 3, i, j, z(i, j), false),
    cross = (i0: number, j0: number, i1: number, j1: number) => {
      const a = f(i0, j0),
        t = Math.min(0.88, Math.max(0.12, a / (a - f(i1, j1)))),
        lo = Math.min(i0, i1) + Math.min(j0, j1) * W;
      return add(lo * 3 + (j0 === j1 ? 1 : 2), i0 + (i1 - i0) * t, j0 + (j1 - j0) * t, 0, true);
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
  for (const [x, y, h, e] of where) {
    P.push(o.at(x, y, h, !!e));
    B.push(o.back ? o.back(x, y, h, !!e) : null);
  }
  // a frente olha para o lado em que a altura cresce
  let turn = 0;
  for (let k = 0; k < F.length; k += Math.max(1, F.length >> 6)) {
    const q = F[k],
      [a, b, c] = [P[q[0]], P[q[1]], P[q[2]]],
      n = cross3(sub(b, a), sub(c, a)),
      [x, y] = where[q[0]];
    turn += Math.sign(dot(n, sub(o.at(x, y, 5, false), o.at(x, y, 0, false))));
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
/** alisa o contorno em degraus que a grade deixa, sem afastar cada ponto mais que uma fração da célula */
function smoothBorder(Q: [number, number, number, number][], F: number[][], dx: number, dy: number) {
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
