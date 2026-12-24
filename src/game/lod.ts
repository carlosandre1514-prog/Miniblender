/** Níveis de detalhe: a malha principal cada vez mais leve, na mesma textura. */
import { MeshoptSimplifier } from 'meshoptimizer';
import type { Class, Low } from './low.ts';

export interface Lod {
  /** triângulos sobre os mesmos vértices do nível principal */ index: Uint32Array;
  groups: { cls: Class; start: number; count: number }[];
  /** desvio em metros em relação ao nível principal */ error: number;
  /** altura na tela (0..1) abaixo da qual este nível entra */ screen: number;
}
interface Unit {
  /** vértices do nível principal */ map: Uint32Array;
  P: Float32Array;
  A: Float32Array;
  I: Uint32Array;
  /** tamanho da peça */ size: number;
  dust: boolean;
}
/** níveis além do principal: ratios são frações dos triângulos dele */
export function lods(low: Low, ratios: number[]): Lod[] {
  const n = low.position.length / 3,
    P = low.position,
    // largura física de um passo na textura, para o erro de UV valer o mesmo que o da forma
    k = 1 / Math.max(1e-9, low.density),
    cls = new Uint8Array(n),
    T0 = low.index.length / 3,
    out: Lod[] = [];
  for (const g of low.groups) for (let i = g.start; i < g.start + g.count; i++) cls[low.index[i]] = g.cls;
  const U = units(low),
    cut = (E: number) => {
      const L: Uint32Array[] = [];
      let t = 0;
      for (const u of U) {
        let e = E,
          r: Uint32Array = u.I;
        for (let q = 0; q < 6; q++) {
          // normais e textura contam como distância: 1 rad de luz errada ≈ 0,35 erro; deslizar a textura, um terço do desvio
          const w = e * 0.35;
          r = MeshoptSimplifier.simplifyWithAttributes(
            u.I,
            u.P,
            3,
            u.A,
            5,
            [w, w, w, 0.33 * k, 0.33 * k],
            null,
            0,
            e,
            u.dust ? ['ErrorAbsolute', 'Permissive', 'Prune'] : ['ErrorAbsolute', 'Permissive'],
          )[0];
          // peça que ainda aparece não pode sumir nem murchar
          if (u.dust || u.size < E * 5 || whole(u, r)) break;
          e *= 0.6;
        }
        L.push(r);
        t += r.length / 3;
      }
      return { L, t };
    };
  let lastS = 1,
    lastT = T0;
  for (const r of ratios) {
    const want = Math.max(8, T0 * r);
    let a = low.diag * 1e-5,
      b = low.diag * 0.08,
      best = cut(b),
      E = b;
    if (best.t > want * 1.1) {
      // nem o erro máximo chega lá: fica com o que deu
    } else
      for (let i = 0; i < 11; i++) {
        const m = Math.sqrt(a * b),
          c = cut(m);
        if (c.t <= want) {
          b = m;
          best = c;
          E = m;
          if (c.t > want * 0.96) break;
        } else a = m;
      }
    if (best.t > lastT * 0.88 || !best.t) break;
    lastT = best.t;
    // a troca acontece quando o desvio cabe em um pixel e meio numa tela de 1080 linhas
    lastS = Math.min(lastS * 0.75, Math.max(0.01, (1.5 * low.diag) / (E * 1080)));
    out.push(join(U, best.L, cls, E, lastS));
  }
  return out;
}
/** o resultado ainda ocupa o lugar da peça? */
function whole(u: Unit, ix: Uint32Array): boolean {
  if (!ix.length) return false;
  const box = (I: Uint32Array) => {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity];
      for (const v of I)
        for (let k = 0; k < 3; k++) {
          const x = u.P[3 * v + k];
          if (x < lo[k]) lo[k] = x;
          if (x > hi[k]) hi[k] = x;
        }
      return hi.map((x, k) => x - lo[k]);
    },
    a = box(u.I),
    b = box(ix),
    big = Math.max(...a);
  return a.every((x, k) => x < big * 0.04 || b[k] > x * 0.6);
}
/** pedaço solto a que cada vértice pertence */
export function loose(low: { position: Float32Array; index: Uint32Array; part: ArrayLike<number> }): Int32Array {
  const n = low.position.length / 3,
    P = low.position,
    up = new Int32Array(n).fill(-1),
    find = (x: number) => {
      let r = x;
      while (up[r] >= 0) r = up[r];
      while (up[x] >= 0) {
        const q = up[x];
        up[x] = r;
        x = q;
      }
      return r;
    },
    seen = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const q = `${low.part[i]},${P[3 * i]},${P[3 * i + 1]},${P[3 * i + 2]}`,
      j = seen.get(q);
    if (j === undefined) seen.set(q, i);
    else {
      const a = find(i),
        b = find(j);
      if (a !== b) up[a] = b;
    }
  }
  for (let i = 0; i < low.index.length; i += 3) {
    const a = find(low.index[i]);
    for (const v of [low.index[i + 1], low.index[i + 2]]) {
      const b = find(v);
      if (b !== find(a)) up[b] = find(a);
    }
  }
  return Int32Array.from({ length: n }, (_, i) => find(i));
}
/** os pedaços grandes ficam um a um; os miúdos, juntos, podem sumir */
function units(low: Low): Unit[] {
  const P = low.position,
    of = loose(low),
    T = new Map<number, number[]>();
  for (let i = 0; i < low.index.length; i += 3) {
    const r = of[low.index[i]];
    let l = T.get(r);
    if (!l) T.set(r, (l = []));
    l.push(low.index[i], low.index[i + 1], low.index[i + 2]);
  }
  const big: { t: number[]; s: number }[] = [],
    dust: number[] = [];
  for (const t of T.values()) {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (const v of t)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], P[3 * v + k]);
        hi[k] = Math.max(hi[k], P[3 * v + k]);
      }
    const s = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    if (s < low.diag * 0.03 || T.size > 400) for (const v of t) dust.push(v);
    else big.push({ t, s });
  }
  const mk = (t: number[], size: number, d: boolean): Unit => {
    const ids = new Map<number, number>(),
      I = new Uint32Array(t.length);
    t.forEach((v, i) => {
      let q = ids.get(v);
      if (q === undefined) ids.set(v, (q = ids.size));
      I[i] = q;
    });
    const map = Uint32Array.from(ids.keys()),
      Q = new Float32Array(3 * map.length),
      A = new Float32Array(5 * map.length);
    map.forEach((v, i) => {
      for (let k = 0; k < 3; k++) {
        Q[3 * i + k] = P[3 * v + k];
        A[5 * i + k] = low.normal[3 * v + k];
      }
      A[5 * i + 3] = low.uv[2 * v];
      A[5 * i + 4] = low.uv[2 * v + 1];
    });
    return { map, P: Q, A, I, size, dust: d };
  };
  const U = big.map((b) => mk(b.t, b.s, false));
  if (dust.length) U.push(mk(dust, 0, true));
  return U;
}
function join(U: Unit[], L: Uint32Array[], cls: Uint8Array, error: number, screen: number): Lod {
  const all: number[] = [];
  L.forEach((ix, i) => {
    for (const v of ix) all.push(U[i].map[v]);
  });
  const index = new Uint32Array(all.length),
    groups: Lod['groups'] = [];
  let j = 0;
  for (const c of [0, 1, 2] as Class[]) {
    const s = j;
    for (let i = 0; i < all.length; i += 3)
      if (cls[all[i]] === c) {
        index[j++] = all[i];
        index[j++] = all[i + 1];
        index[j++] = all[i + 2];
      }
    if (j > s) groups.push({ cls: c, start: s, count: j - s });
  }
  return { index, groups, error, screen };
}
