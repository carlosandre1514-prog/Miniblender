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
      weights: [0.04, 8] as [number, number],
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
            // ilhas pequenas da textura podem sumir inteiras: o peso da textura quase sempre impede que um triângulo pule de uma ilha
            // para outra, e sew() conserta o resto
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

/**
 * Costura da textura. Triângulo muito fino custa quase nada ao simplificador, e ele aceita que um canto pule para outro pedaço da
 * textura; esticado assim, o triângulo mancharia o mapa normal dos vizinhos. Cada canto fora do lugar troca para o ponto de mesma
 * posição que fecha melhor com os outros; se nenhum servir, ganha um ponto novo com a textura do canto mais perto.
 */
export function sew(s: Shape, light: Uint32Array[]): { shape: Shape; index: Uint32Array[]; fixed: number } {
  const { position: P, uv: T } = s,
    n = T.length / 2,
    W = welded(P),
    far = (a: number, b: number) => Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]),
    run = (a: number, b: number) => Math.hypot(T[2 * a] - T[2 * b], T[2 * a + 1] - T[2 * b + 1]),
    /** quanto a malha original estica a textura em volta de cada lugar */ pull = new Float32Array(n);
  for (const X of s.index)
    for (let i = 0; i < X.length; i += 3) {
      const [a, b, c] = [X[i], X[i + 1], X[i + 2]],
        k = Math.max(...[far(a, b), far(b, c), far(c, a)].map((d, e) => (d > 1e-5 ? run(X[i + e], X[i + ((e + 1) % 3)]) / d : 0)));
      for (const v of [a, b, c]) pull[W[v]] = Math.max(pull[W[v]], k);
    }
  /** quanto a aresta passa do que a malha original esticaria, em frações da textura */
  const over = (a: number, b: number, k: number) => run(a, b) - 2.5 * k * far(a, b),
    slack = 0.002,
    bad: [number, number][] = [],
    spot = new Map<number, number[]>();
  light.forEach((X, c) => {
    for (let i = 0; i < X.length; i += 3) {
      const [a, b, d] = [X[i], X[i + 1], X[i + 2]],
        k = Math.max(pull[W[a]], pull[W[b]], pull[W[d]]);
      if (Math.max(over(a, b, k), over(b, d, k), over(d, a, k)) <= slack) continue;
      bad.push([c, i]);
      for (const v of [a, b, d]) spot.set(W[v], []);
    }
  });
  if (!bad.length) return { shape: s, index: light, fixed: 0 };
  // tudo o que a malha original tem nesses lugares, um ponto por canto da textura
  for (const X of s.index)
    for (const v of X) {
      const L = spot.get(W[v]);
      if (L && L.length < 8 && !L.some((q) => run(q, v) < 1e-5)) L.push(v);
    }
  const from: number[] = [],
    look: number[] = [],
    made = new Map<string, number>(),
    index = light.map((X) => X.slice()),
    twin = (v: number, uv: number) => {
      const k = v + ' ' + uv;
      let q = made.get(k);
      if (q === undefined) {
        made.set(k, (q = n + from.length));
        from.push(v);
        look.push(uv);
      }
      return q;
    };
  for (const [c, i] of bad) {
    const X = index[c],
      V = [X[i], X[i + 1], X[i + 2]],
      k = Math.max(...V.map((v) => pull[W[v]])),
      worst = (q: number[]) => Math.max(over(q[0], q[1], k), over(q[1], q[2], k), over(q[2], q[0], k)),
      L = V.map((v) => [v, ...spot.get(W[v])!]);
    let best = V,
      least = worst(V);
    for (const a of L[0])
      for (const b of L[1])
        for (const d of L[2]) {
          const e = worst([a, b, d]);
          if (e < least) ((least = e), (best = [a, b, d]));
        }
    let R = best;
    if (least > slack) {
      // dois cantos que se entendem ficam; o outro copia a textura do mais perto
      const pairs = [0, 1, 2].map((e) => over(best[e], best[(e + 1) % 3], k)),
        e = pairs.indexOf(Math.min(...pairs)),
        [a, b, d] = [e, (e + 1) % 3, (e + 2) % 3];
      R = best.slice();
      if (pairs[e] > slack) R[b] = twin(best[b], best[a]);
      R[d] = twin(best[d], pairs[e] > slack || far(best[d], best[a]) < far(best[d], best[b]) ? best[a] : best[b]);
    }
    X.set(R, i);
  }
  const grow = <A extends Float32Array | Uint16Array>(a: A, w: number, L: number[]): A => {
    const b = new (a.constructor as any)(a.length + w * L.length) as A;
    b.set(a);
    L.forEach((v, i) => b.set(a.subarray(w * v, w * v + w), a.length + w * i));
    return b;
  };
  return {
    shape: {
      ...s,
      position: grow(P, 3, from),
      normal: grow(s.normal, 3, from),
      uv: grow(T, 2, look),
      joints: s.joints && grow(s.joints, 4, from),
      weights: s.weights && grow(s.weights, 4, from),
    },
    index,
    fixed: bad.length,
  };
}

/**
 * Direções novas para uma peça rígida já reduzida: cada canto soma os triângulos em volta pelo tamanho, sem passar de uma quina
 * (crease, em graus). As faces grandes voltam a ser lisas, e o mapa normal só precisa corrigir o que a malha perdeu.
 * Onde a peça detalhada tem quina viva (faceta de pedra, borda de lâmina) e o triângulo segue uma das faces dela, a quina fica: a
 * luz vira ali na aresta mesmo, sem o degrau de pontos que a textura deixaria. E o triângulo que veio inteiro da peça detalhada
 * guarda as direções que já tinha: não há nada para o mapa normal corrigir.
 */
/** duas direções a mais de 3° no mesmo ponto fazem uma quina */
const HARD = Math.cos(Math.PI / 60),
  /** e o triângulo é daquela face quando a direção dele fica a menos de 4° */ SAME = Math.cos(Math.PI / 45);
export function renormal(s: Shape, light: Uint32Array[], crease = 50): { shape: Shape; index: Uint32Array[] } {
  const P = s.position,
    W = welded(P),
    n = light.reduce((q, x) => q + x.length, 0) / 3,
    F = new Float64Array(3 * n),
    /** tamanho do triângulo vezes o ângulo em cada canto; fino demais não conta */ K = new Float64Array(3 * n),
    seat = new Map<number, number[]>();
  let t = 0;
  for (const X of light)
    for (let i = 0; i < X.length; i += 3, t++) {
      const v = [X[i], X[i + 1], X[i + 2]],
        e = [0, 1, 2].map((k) => [0, 1, 2].map((c) => P[3 * v[(k + 1) % 3] + c] - P[3 * v[k] + c])),
        [a, b] = e,
        c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        L = e.map((q) => Math.hypot(q[0], q[1], q[2])),
        A = Math.hypot(c[0], c[1], c[2]);
      if (!(A > 2e-5 * Math.max(...L))) continue;
      for (let k = 0; k < 3; k++) {
        const p = (k + 2) % 3,
          cos = -(e[k][0] * e[p][0] + e[k][1] * e[p][1] + e[k][2] * e[p][2]) / (L[k] * L[p]);
        F[3 * t + k] = c[k] / A;
        K[3 * t + k] = A * Math.acos(Math.max(-1, Math.min(1, cos)));
        const w = W[v[k]],
          q = seat.get(w);
        if (q) q.push(3 * t + k);
        else seat.set(w, [3 * t + k]);
      }
    }
  // triângulos da peça detalhada, para reconhecer os que chegaram inteiros até aqui: do menor ponto, os outros dois
  const rest = new Map<number, number[]>(),
    turn = (a: number, b: number, c: number) => (a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b]),
    whole = (a: number, b: number, c: number) => {
      const [m, p, q] = turn(a, b, c),
        L = rest.get(m) ?? [];
      for (let i = 0; i < L.length; i += 2) if (L[i] === p && L[i + 1] === q) return true;
      return false;
    };
  for (const X of s.index)
    for (let i = 0; i < X.length; i += 3) {
      const [m, p, q] = turn(X[i], X[i + 1], X[i + 2]),
        L = rest.get(m);
      if (L) L.push(p, q);
      else rest.set(m, [p, q]);
    }
  // direções que a peça detalhada tem em cada lugar; mais de uma quer dizer quina
  const edge = new Map<number, number[]>();
  for (const X of s.index)
    for (const v of X) {
      const w = W[v];
      if (!seat.has(w)) continue;
      const L = edge.get(w);
      if (!L) edge.set(w, [v]);
      else if (
        L.length < 12 &&
        !L.includes(v) &&
        L.every(
          (q) =>
            s.normal[3 * q] * s.normal[3 * v] + s.normal[3 * q + 1] * s.normal[3 * v + 1] + s.normal[3 * q + 2] * s.normal[3 * v + 2] <
            HARD,
        )
      )
        L.push(v);
    }
  const lim = Math.cos((crease * Math.PI) / 180),
    from: number[] = [],
    N: number[] = [],
    made = new Map<string, number>();
  t = 0;
  const index = light.map((X) => {
    const out = new Uint32Array(X.length);
    for (let i = 0; i < X.length; i += 3, t++) {
      const same = whole(X[i], X[i + 1], X[i + 2]);
      for (let k = 0; k < 3; k++) {
        const v = X[i + k],
          own = K[3 * t] > 0 && !same,
          // triângulo inteiro, ou fino demais, segue a direção que o ponto tinha na malha detalhada
          r = own ? F.subarray(3 * t, 3 * t + 3) : s.normal.subarray(3 * v, 3 * v + 3),
          E = edge.get(W[v]) ?? [];
        let x = 0,
          y = 0,
          z = 0,
          near = SAME;
        if (own && E.length > 1)
          for (const q of E) {
            const N = s.normal.subarray(3 * q, 3 * q + 3),
              d = N[0] * r[0] + N[1] * r[1] + N[2] * r[2];
            if (d > near) ((near = d), ([x, y, z] = N));
          }
        for (const q of same || near > SAME ? [] : (seat.get(W[v]) ?? [])) {
          const u = 3 * Math.floor(q / 3);
          if (F[u] * r[0] + F[u + 1] * r[1] + F[u + 2] * r[2] < lim) continue;
          x += F[u] * K[q];
          y += F[u + 1] * K[q];
          z += F[u + 2] * K[q];
        }
        const l = Math.hypot(x, y, z),
          d = l > 0 ? [x / l, y / l, z / l] : [r[0], r[1], r[2]],
          key = `${v} ${d.map((q) => Math.round(q * 2000)).join(' ')}`;
        let j = made.get(key);
        if (j === undefined) {
          made.set(key, (j = from.length));
          from.push(v);
          N.push(...d);
        }
        out[i + k] = j;
      }
    }
    return out;
  });
  const take = <A extends Float32Array | Uint16Array>(a: A, w: number): A => {
    const b = new (a.constructor as any)(w * from.length) as A;
    from.forEach((v, i) => b.set(a.subarray(w * v, w * v + w), w * i));
    return b;
  };
  return {
    shape: {
      position: take(P, 3),
      normal: Float32Array.from(N),
      uv: take(s.uv, 2),
      index,
      joints: s.joints && take(s.joints, 4),
      weights: s.weights && take(s.weights, 4),
    },
    index,
  };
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
