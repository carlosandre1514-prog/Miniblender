/**
 * Malha de jogo de um modelo de muitas peças, com ou sem ossos. Tira os triângulos que nunca aparecem, em nenhuma das poses dadas,
 * e corta o resto com o mesmo desvio máximo em todas as peças. Os pontos que sobram são pontos da malha original: as coordenadas
 * de textura e os pesos continuam valendo.
 */
import { MeshoptSimplifier, MeshoptTangents } from 'meshoptimizer';

export interface Shape {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  /** triângulos por jeito de desenhar: 0 fechado, 1 recorte ou duas faces, 2 vidro, 3 transparência na textura */ index: Uint32Array[];
  joints?: Uint16Array;
  weights?: Float32Array;
}
export interface Use {
  shape: number;
  /** matrizes 4×4 das cópias no mundo, uma lista por pose */ at: Float32Array[];
  /** malha com ossos: matriz de cada osso, da malha para o mundo, uma lista por pose */ bones?: Float32Array[];
}
export interface SlimOpts {
  tris: number;
  /** tira o que nunca aparece */ hide?: boolean;
  /** lado do ponto de vista, em metros por pixel */ pixel?: number;
  /** direções de olhar no repouso; nas outras poses basta um quarto */ views?: number;
  /** quanto pesam a mudança de normal e o deslize da textura, em frações do tamanho da peça */ weights?: [number, number];
  say?: (s: string) => void;
  /** devolve o controle à página entre passos longos */ pause?: () => Promise<void>;
}
export interface Slim {
  /** triângulos de cada forma, na mesma divisão por jeito de desenhar */ index: Uint32Array[][];
  /** o que aparece em cada uso e cópia, na ordem dos triângulos da forma; null = tudo */ show: (Uint8Array | null)[][];
  tris: number;
  /** desvio máximo, em metros */ error: number;
}
export const readySlim = () => Promise.all([MeshoptSimplifier.ready, MeshoptTangents.ready]);

/** pontos de vista espalhados por igual na esfera; cada pose olha de lugares diferentes */
const eye = (i: number, n: number, turn: number): [number, number, number] => {
  const y = 1 - (2 * i + 1) / n,
    r = Math.sqrt(1 - y * y),
    a = i * 2.399963 + turn;
  return [r * Math.cos(a), y, r * Math.sin(a)];
};
/** marca, em cada uso e cópia, os triângulos que algum ponto de vista alcança em alguma pose */
async function seen(S: Shape[], I: Uint32Array[][], U: Use[], o: Required<Pick<SlimOpts, 'pixel' | 'views' | 'pause'>>, slack: number) {
  const list = S.map((s, k) => {
      // só os pontos em uso, numerados de novo
      const map = new Int32Array(s.position.length / 3).fill(-1),
        V: number[] = [],
        n = I[k].reduce((q, x) => q + x.length, 0),
        T = new Uint32Array(n),
        C = new Uint8Array(n / 3);
      let w = 0;
      I[k].forEach((X, c) => {
        C.fill(c, w / 3, (w + X.length) / 3);
        for (const v of X) T[w++] = map[v] < 0 ? (map[v] = V.push(v) - 1) : map[v];
      });
      return { V: Uint32Array.from(V), T, C };
    }),
    out = U.map((u) => Array.from({ length: u.at[0].length / 16 }, () => new Uint8Array(list[u.shape].C.length)));
  let nV = 0,
    nT = 0;
  for (const u of U) {
    const n = u.at[0].length / 16;
    nV += n * list[u.shape].V.length;
    nT += n * list[u.shape].C.length;
  }
  const W = new Float32Array(3 * nV),
    T = new Uint32Array(3 * nT),
    /** 1 = visto dos dois lados, 2 = não esconde ninguém */ K = new Uint8Array(nT),
    on = new Uint8Array(nT),
    det = (m: Float32Array, q: number) =>
      m[q] * (m[q + 5] * m[q + 10] - m[q + 6] * m[q + 9]) -
      m[q + 1] * (m[q + 4] * m[q + 10] - m[q + 6] * m[q + 8]) +
      m[q + 2] * (m[q + 4] * m[q + 9] - m[q + 5] * m[q + 8]);
  let v0 = 0,
    t0 = 0;
  for (const u of U) {
    const L = list[u.shape],
      n = u.at[0].length / 16;
    for (let c = 0; c < n; c++) {
      const flip = det(u.bones ? u.bones[0] : u.at[0], u.bones ? 0 : 16 * c) < 0;
      for (let t = 0; t < L.C.length; t++) {
        T[3 * (t0 + t)] = v0 + L.T[3 * t];
        T[3 * (t0 + t) + 1] = v0 + L.T[3 * t + (flip ? 2 : 1)];
        T[3 * (t0 + t) + 2] = v0 + L.T[3 * t + (flip ? 1 : 2)];
        K[t0 + t] = L.C[t] === 1 ? 1 : L.C[t] ? 3 : 0;
      }
      v0 += L.V.length;
      t0 += L.C.length;
    }
  }
  const X = new Float32Array(nV),
    Y = new Float32Array(nV),
    Z = new Float32Array(nV);
  let zb = new Float32Array(0),
    ib = new Uint32Array(0);
  const poses = U[0].at.length;
  for (let p = 0; p < poses; p++) {
    let w = 0;
    for (const u of U) {
      const s = S[u.shape],
        V = list[u.shape].V,
        P = s.position,
        n = u.at[p].length / 16,
        B = u.bones?.[p],
        e = new Float32Array(16);
      for (let c = 0; c < n; c++)
        for (const v of V) {
          let m = u.at[p],
            q = 16 * c;
          if (B) {
            e.fill(0);
            for (let j = 0; j < 4; j++) {
              const k = s.weights![4 * v + j];
              if (k) for (let i = 0; i < 16; i++) e[i] += k * B[16 * s.joints![4 * v + j] + i];
            }
            m = e;
            q = 0;
          }
          const x = P[3 * v],
            y = P[3 * v + 1],
            z = P[3 * v + 2];
          W[w++] = m[q] * x + m[q + 4] * y + m[q + 8] * z + m[q + 12];
          W[w++] = m[q + 1] * x + m[q + 5] * y + m[q + 9] * z + m[q + 13];
          W[w++] = m[q + 2] * x + m[q + 6] * y + m[q + 10] * z + m[q + 14];
        }
    }
    const views = p ? Math.max(6, Math.ceil(o.views / 4)) : o.views;
    for (let d = 0; d < views; d++) {
      const [dx, dy, dz] = eye(d, views, p * 0.77),
        h = Math.hypot(dx, dz) || 1,
        ax = dz / h,
        az = -dx / h,
        // eixo para cima do ponto de vista: olhar × lado
        bx = dy * az,
        by = dz * ax - dx * az,
        bz = -dy * ax,
        k = 1 / o.pixel;
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (let v = 0; v < nV; v++) {
        const x = W[3 * v],
          y = W[3 * v + 1],
          z = W[3 * v + 2],
          a = (x * ax + z * az) * k,
          b = (x * bx + y * by + z * bz) * k;
        X[v] = a;
        Y[v] = b;
        Z[v] = x * dx + y * dy + z * dz;
        if (a < x0) x0 = a;
        if (a > x1) x1 = a;
        if (b < y0) y0 = b;
        if (b > y1) y1 = b;
      }
      x0 = Math.floor(x0) - 1;
      y0 = Math.floor(y0) - 1;
      const w = Math.ceil(x1) - x0 + 2,
        n = w * (Math.ceil(y1) - y0 + 2);
      if (zb.length < n) {
        zb = new Float32Array(n);
        ib = new Uint32Array(n);
      }
      zb.fill(-1e9, 0, n);
      ib.fill(0, 0, n);
      for (let v = 0; v < nV; v++) {
        X[v] -= x0;
        Y[v] -= y0;
      }
      for (let t = 0; t < nT; t++) {
        if (K[t] & 2) continue;
        const a = T[3 * t],
          b = T[3 * t + 1],
          c = T[3 * t + 2],
          xa = X[a],
          ya = Y[a],
          xb = X[b],
          yb = Y[b],
          xc = X[c],
          yc = Y[c],
          u0 = Math.ceil((xa < xb ? (xa < xc ? xa : xc) : xb < xc ? xb : xc) - 0.5),
          u1 = Math.floor((xa > xb ? (xa > xc ? xa : xc) : xb > xc ? xb : xc) - 0.5);
        if (u0 > u1) continue;
        const v0 = Math.ceil((ya < yb ? (ya < yc ? ya : yc) : yb < yc ? yb : yc) - 0.5),
          v1 = Math.floor((ya > yb ? (ya > yc ? ya : yc) : yb > yc ? yb : yc) - 0.5);
        if (v0 > v1) continue;
        const D = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya);
        if (Math.abs(D) < 1e-9) continue;
        const r = 1 / D,
          // pesos de b e c como planos na tela
          gbx = (yc - ya) * r,
          gby = (xa - xc) * r,
          gcx = (ya - yb) * r,
          gcy = (xb - xa) * r,
          za = Z[a],
          zx = Z[b] - za,
          zy = Z[c] - za;
        for (let y = v0; y <= v1; y++) {
          const py = y + 0.5 - ya;
          for (let x = u0; x <= u1; x++) {
            const px = x + 0.5 - xa,
              kb = gbx * px + gby * py,
              kc = gcx * px + gcy * py;
            if (kb < -1e-6 || kc < -1e-6 || kb + kc > 1.000001) continue;
            const z = za + kb * zx + kc * zy,
              i = y * w + x;
            if (z > zb[i]) {
              zb[i] = z;
              ib[i] = D > 0 || K[t] & 1 ? t + 1 : 0;
            }
          }
        }
      }
      for (let i = 0; i < n; i++) if (ib[i]) on[ib[i] - 1] = 1;
      // triângulo menor que um pixel, ou vidro: basta um ponto dele não estar atrás de ninguém
      for (let t = 0; t < nT; t++) {
        if (on[t]) continue;
        const a = T[3 * t],
          b = T[3 * t + 1],
          c = T[3 * t + 2],
          D = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]);
        if (D <= 1e-7 && !(K[t] & 1)) continue;
        for (let q = 0; q < 4; q++) {
          const ka = q === 1 ? 0.8 : q ? 0.1 : 1 / 3,
            kb = q === 2 ? 0.8 : q ? 0.1 : 1 / 3,
            kc = 1 - ka - kb,
            i = Math.floor(Y[a] * ka + Y[b] * kb + Y[c] * kc) * w + Math.floor(X[a] * ka + X[b] * kb + X[c] * kc);
          if (Z[a] * ka + Z[b] * kb + Z[c] * kc > zb[i] - slack) {
            on[t] = 1;
            break;
          }
        }
      }
      if (d % 4 === 3) await o.pause();
    }
  }
  t0 = 0;
  for (let u = 0; u < U.length; u++)
    for (const f of out[u]) {
      f.set(on.subarray(t0, t0 + f.length));
      t0 += f.length;
    }
  return out;
}
/** nome único para cada posição: pontos separados só pelo corte da textura contam como um */
function welded(P: Float32Array): Uint32Array {
  return MeshoptSimplifier.generatePositionRemap(P, 3);
}

export async function slim(S0: Shape[], U: Use[], opts: SlimOpts): Promise<Slim> {
  await readySlim();
  const o = {
      hide: true,
      pixel: 0.0018,
      views: 32,
      weights: [0.04, 2] as [number, number],
      say: () => {},
      pause: async () => {},
      ...opts,
    },
    A = S0.map((s) => {
      const n = s.uv.length / 2,
        a = new Float32Array(5 * n);
      for (let i = 0; i < n; i++) a.set([s.normal[3 * i], s.normal[3 * i + 1], s.normal[3 * i + 2], s.uv[2 * i], s.uv[2 * i + 1]], 5 * i);
      return a;
    }),
    cut = (k: number, I: Uint32Array, e: number) =>
      I.length
        ? MeshoptSimplifier.simplifyWithAttributes(
            I,
            S0[k].position,
            3,
            A[k],
            5,
            [o.weights[0], o.weights[0], o.weights[0], o.weights[1], o.weights[1]],
            null,
            0,
            e,
            // ilhas pequenas da textura podem sumir inteiras: o peso da textura impede que um triângulo pule de uma ilha para outra
            ['ErrorAbsolute', 'Prune', 'Sparse', 'Permissive', ...(S0[k].joints ? (['RegularizeLight'] as const) : [])],
          )[0]
        : I,
    copies = S0.map(() => 0);
  for (const u of U) copies[u.shape] += u.at[0].length / 16;
  const count = (L: Uint32Array[][], k: ArrayLike<number>) =>
      L.reduce((n, I, i) => n + (I.reduce((m, q) => m + q.length, 0) / 3) * k[i], 0),
    whole = S0.map((s) => s.index),
    before = count(whole, copies);
  let I = whole,
    /** parte dos triângulos da forma que cada cópia mostra, somada */ part: number[] = copies.slice();
  if (before > 3 * o.tris) {
    o.say('Tirando o detalhe que não se enxerga');
    I = [];
    for (let k = 0; k < S0.length; k++) {
      I.push(whole[k].map((q) => cut(k, q, 2.5e-4)));
      if (k % 8 === 7) await o.pause();
    }
  }
  if (o.hide) {
    o.say('Procurando o que nunca aparece');
    const F = await seen(S0, I, U, o, 0.0012);
    I = I.map((L, k) => {
      const n = L.reduce((q, x) => q + x.length, 0) / 3,
        any = new Uint8Array(n);
      let sum = 0;
      U.forEach((u, i) => {
        if (u.shape !== k) return;
        for (const f of F[i]) for (let t = 0; t < n; t++) if (f[t]) ((any[t] = 1), sum++);
      });
      // leva junto os vizinhos, para uma pose entre as testadas não abrir fresta
      const W = welded(S0[k].position),
        hot = new Set<number>();
      let t = 0;
      for (const X of L) for (let i = 0; i < X.length; i += 3, t++) if (any[t]) for (let j = 0; j < 3; j++) hot.add(W[X[i + j]]);
      t = 0;
      let kept = 0;
      const out = L.map((X) => {
        const q: number[] = [];
        for (let i = 0; i < X.length; i += 3, t++)
          if (any[t] || hot.has(W[X[i]]) || hot.has(W[X[i + 1]]) || hot.has(W[X[i + 2]])) {
            q.push(X[i], X[i + 1], X[i + 2]);
            kept++;
          }
        return Uint32Array.from(q);
      });
      part[k] = kept
        ? Math.min(
            copies[k],
            (copies[k] * (sum / Math.max(1, copies[k]) + (kept - Math.min(kept, sum / Math.max(1, copies[k]))) * 0.5)) / kept,
          )
        : 0;
      return out;
    });
  }
  o.say('Reduzindo os triângulos');
  let best = I,
    error = 0,
    goal = o.tris,
    show: (Uint8Array | null)[][] = U.map((u) => Array.from({ length: u.at[0].length / 16 }, () => null)),
    tris = count(I, part);
  for (let round = 0; round < 3; round++) {
    best = I;
    error = 0;
    if (count(I, part) > goal) {
      let lo = 1e-4,
        hi = 4e-3;
      for (let i = 0; i < 9; i++) {
        const e = Math.sqrt(lo * hi),
          L = I.map((q, k) => q.map((x) => cut(k, x, e)));
        if (count(L, part) <= goal) {
          hi = e;
          best = L;
          error = e;
        } else lo = e;
        await o.pause();
      }
      if (!error) best = I.map((q, k) => q.map((x) => cut(k, x, (error = hi))));
    }
    if (!o.hide) {
      tris = count(best, copies);
      break;
    }
    const F = await seen(S0, best, U, o, 0.002);
    show = F;
    tris = F.reduce((n, L) => n + L.reduce((m, f) => m + f.reduce((a, b) => a + b, 0), 0), 0);
    // sobrou orçamento porque mais coisa ficou escondida: usa em detalhe
    if (!error || Math.abs(tris / o.tris - 1) < 0.04) break;
    goal *= o.tris / tris;
  }
  return { index: best, show, tris, error };
}

/** tangentes MikkTSpace da malha leve: devolve de que ponto original vem cada ponto novo e os triângulos renumerados, na mesma ordem */
export function retangent(s: Shape, index: Uint32Array[]): { src: Uint32Array; tangent: Float32Array; index: Uint32Array[] } {
  const n = index.reduce((q, x) => q + x.length, 0),
    P = new Float32Array(3 * n),
    N = new Float32Array(3 * n),
    U = new Float32Array(2 * n);
  let w = 0;
  for (const X of index)
    for (const v of X) {
      P.set(s.position.subarray(3 * v, 3 * v + 3), 3 * w);
      N.set(s.normal.subarray(3 * v, 3 * v + 3), 3 * w);
      U.set(s.uv.subarray(2 * v, 2 * v + 2), 2 * w++);
    }
  const T = n ? MeshoptTangents.generateTangents(null, P, 3, N, 3, U, 2, ['Compatible']) : new Float32Array(0),
    seat = new Map<number, number[]>(),
    src: number[] = [],
    tan: number[] = [];
  w = 0;
  const out = index.map((X) =>
    X.map((v) => {
      const c = 4 * w++,
        L = seat.get(v) ?? [];
      for (const q of L)
        if (T[c + 3] === tan[4 * q + 3] && T[c] * tan[4 * q] + T[c + 1] * tan[4 * q + 1] + T[c + 2] * tan[4 * q + 2] > 0.99995) return q;
      const q = src.push(v) - 1;
      tan.push(T[c], T[c + 1], T[c + 2], T[c + 3]);
      L.push(q);
      seat.set(v, L);
      return q;
    }),
  );
  return { src: Uint32Array.from(src), tangent: Float32Array.from(tan), index: out };
}
