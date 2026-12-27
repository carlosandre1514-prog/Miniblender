import { type V2, clamp, lerp } from './math.ts';
import { Mesh, triangulateCorners } from './mesh.ts';
import { Rng } from './noise.ts';

export interface ChiselOpts {
  /** altura da aresta para cada unidade de meia largura (1 = flanco a 45°) */ rise?: number;
  /** altura que a aresta não passa, mesmo onde o contorno é largo */ top?: number;
  /** parede reta na borda, antes de o flanco subir */ wall?: number;
  /** quanto a peça entra no chão */ sink?: number;
  /** a parede e o fundo afinam junto com as pontas; 0 mantém a espessura até o fim */ taper?: number;
  /** chanfro estreito na borda, que pega a luz */ lip?: number;
  /** perfil do flanco: pares [caminho da borda à aresta, altura], de 0 a 1. Sem ele o flanco é reto */ cut?: V2[];
  /** contorno curvo entre as pontas, amostrado neste passo. Sem ele, cada lado vira uma faceta */ step?: number;
  /** irregularidade das facetas, 0 a 1 */ rough?: number;
  /** semente da irregularidade */ seed?: number;
  /** ângulo de quina entre as facetas, em graus */ crease?: number;
  /** altura do chão onde a peça assenta */ on?: (x: number, y: number) => number;
  /** costas: 'flat' fecha com um fundo (padrão); 'twin' repete o entalhe do outro lado, como uma lâmina; 'none' deixa aberta, para o que fica encostado e ninguém vê */
  back?: 'flat' | 'twin' | 'none';
}
type P3 = [number, number, number];
const area = (G: ArrayLike<number>[]) => {
  let a = 0;
  for (let i = 0, j = G.length - 1; i < G.length; j = i++) a += G[j][0] * G[i][1] - G[i][0] * G[j][1];
  return a / 2;
};
const turn = (a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    vx = c[0] - b[0],
    vy = c[1] - b[1];
  return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
};
/** Curva que passa pelos pontos, com quina viva só nas pontas agudas para fora. */
function flow(G: P3[], step: number): { G: P3[]; tip: boolean[] } {
  const n = G.length,
    tip = G.map((p, i) => turn(G[(i + n - 1) % n], p, G[(i + 1) % n]) > 1.25),
    out: P3[] = [],
    mark: boolean[] = [],
    at = (i: number) => G[((i % n) + n) % n];
  for (let i = 0; i < n; i++) {
    const p1 = at(i),
      p2 = at(i + 1),
      // nas pontas a curva chega reta: o vizinho de fora é o reflexo do de dentro
      mirror = (a: P3, b: P3): P3 => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]],
      p0 = tip[i] ? mirror(p1, p2) : at(i - 1),
      p3 = tip[(i + 1) % n] ? mirror(p2, p1) : at(i + 2),
      d = (a: P3, b: P3) => Math.max(1e-6, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))),
      d1 = d(p0, p1),
      d2 = d(p1, p2),
      d3 = d(p2, p3),
      k = Math.max(1, Math.round((d2 * d2) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k,
        q = [0, 1, 2].map((c) => {
          // Catmull-Rom centrípeta: não faz laço em trechos curtos
          const m1 = p2[c] - p1[c] + d2 * ((p1[c] - p0[c]) / d1 - (p2[c] - p0[c]) / (d1 + d2)),
            m2 = p2[c] - p1[c] + d2 * ((p3[c] - p2[c]) / d3 - (p3[c] - p1[c]) / (d2 + d3)),
            a = 2 * (p1[c] - p2[c]) + m1 + m2,
            b = -3 * (p1[c] - p2[c]) - 2 * m1 - m2;
          return ((a * t + b) * t + m1) * t + p1[c];
        }) as P3;
      out.push(q);
      mark.push(!j && tip[i]);
    }
  }
  return { G: out, tip: mark };
}
/** Triangulação de Delaunay de um polígono simples (anti-horário), sem sair dele. */
export function delaunay(G: ArrayLike<number>[]): number[][] {
  const n = G.length,
    { tri } = triangulateCorners(
      Mesh.from(
        G.map((p) => [p[0], p[1], 0] as P3),
        [G.map((_, i) => i)],
      ),
    ),
    T: number[][] = [];
  for (let i = 0; i < tri.length; i += 3) T.push([tri[i], tri[i + 1], tri[i + 2]]);
  const E = new Map<number, number[]>(),
    key = (a: number, b: number) => (a < b ? a * n + b : b * n + a),
    put = (t: number) =>
      T[t].forEach((a, i) =>
        (E.get(key(a, T[t][(i + 1) % 3])) ?? E.set(key(a, T[t][(i + 1) % 3]), []).get(key(a, T[t][(i + 1) % 3]))!).push(t),
      ),
    drop = (t: number) =>
      T[t].forEach((a, i) => {
        const L = E.get(key(a, T[t][(i + 1) % 3]))!;
        L.splice(L.indexOf(t), 1);
      }),
    cr = (a: number, b: number, c: number) => (G[b][0] - G[a][0]) * (G[c][1] - G[a][1]) - (G[b][1] - G[a][1]) * (G[c][0] - G[a][0]);
  T.forEach((_, t) => put(t));
  const Q = [...E.keys()];
  for (let guard = 40 * n * 3; Q.length && guard > 0; guard--) {
    const k = Q.pop()!,
      L = E.get(k);
    if (!L || L.length !== 2) continue;
    const a = Math.floor(k / n),
      b = k % n,
      [s, t] = L,
      c = T[s].find((v) => v !== a && v !== b)!,
      d = T[t].find((v) => v !== a && v !== b)!,
      // orientação: c à esquerda de a→b
      [u, v] = cr(a, b, c) > 0 ? [a, b] : [b, a];
    if (cr(d, v, c) <= 1e-12 || cr(c, u, d) <= 1e-12) continue;
    const ax = G[u][0] - G[d][0],
      ay = G[u][1] - G[d][1],
      bx = G[v][0] - G[d][0],
      by = G[v][1] - G[d][1],
      cx = G[c][0] - G[d][0],
      cy = G[c][1] - G[d][1],
      A = ax * ax + ay * ay,
      B = bx * bx + by * by,
      C = cx * cx + cy * cy,
      inside = ax * (by * C - B * cy) - ay * (bx * C - B * cx) + A * (bx * cy - by * cx);
    if (inside <= 1e-9 * (A + B + C) ** 2) continue;
    drop(s);
    drop(t);
    T[s] = [c, u, d];
    T[t] = [d, v, c];
    put(s);
    put(t);
    Q.push(key(u, d), key(d, v), key(v, c), key(c, u));
  }
  return T.filter(([a, b, c]) => a !== b && b !== c && a !== c);
}
/**
 * Placa talhada a cinzel. A partir do contorno (x, y e, se quiser, quanto cada ponto se solta do chão), a superfície sobe das bordas
 * até uma aresta viva que corre pelo meio e se abre em Y nas pontas: osso entalhado, lâmina, garra, brasão, cristal lapidado.
 * Deitada no plano xy, voltada para +z. Guarda nas máscaras `rim` e `ridge` a distância até a borda e até a aresta. Na parede `rim` é negativa.
 */
export function chisel(outline: ArrayLike<number>[], o: ChiselOpts = {}): Mesh {
  if (outline.length < 3) throw new Error('chisel precisa de um contorno com pelo menos 3 pontos.');
  let G = outline.map((p) => [p[0], p[1], p[2] ?? 0] as P3);
  if (area(G) < 0) G.reverse();
  const { rise = 0.6, top = Infinity, wall = 0, sink = 0, taper = 1, lip = 0, step = 0, rough = 0, on = () => 0 } = o,
    twin = o.back === 'twin',
    R = new Rng(o.seed ?? 1);
  let tip = G.map((p, i) => turn(G[(i + G.length - 1) % G.length], p, G[(i + 1) % G.length]) > 1.25);
  if (step) ({ G, tip } = flow(G, step));
  const n = G.length,
    T = delaunay(G),
    nodes: { x: number; y: number; z: number; r: number; to: { x: number; y: number }[] }[] = [],
    mids = new Map<number, number>(),
    side = (a: number, b: number) => (a + 1) % n === b || (b + 1) % n === a,
    key = (a: number, b: number) => (a < b ? a * n + b : b * n + a),
    node = (x: number, y: number, z: number) => nodes.push({ x, y, z, r: 0, to: [] }) - 1,
    mid = (a: number, b: number) => {
      const k = key(a, b);
      let i = mids.get(k);
      if (i === undefined) {
        const t = 0.5 + (rough ? R.range(-0.16, 0.16) * rough : 0);
        mids.set(k, (i = node(lerp(G[a][0], G[b][0], t), lerp(G[a][1], G[b][1], t), (G[a][2] + G[b][2]) / 2)));
      }
      return i;
    },
    /** raios da borda à aresta; cada face fica entre dois deles */ faces: [number, number, number, number][] = [];
  // ramos sem ponta de verdade (fins arredondados, ondulações do contorno) viram um leque só
  const dead = new Set<number>(),
    byEdge = new Map<number, number[]>();
  T.forEach((t, i) =>
    t.forEach((a, j) => {
      const k = key(a, t[(j + 1) % 3]);
      (byEdge.get(k) ?? byEdge.set(k, []).get(k)!).push(i);
    }),
  );
  if (step)
    T.forEach((t0, i0) => {
      const inner = t0.map((a, j) => [a, t0[(j + 1) % 3]]).filter(([a, b]) => !side(a, b));
      if (inner.length !== 1) return;
      const apex = t0.find((v) => v !== inner[0][0] && v !== inner[0][1])!;
      if (tip[apex]) return;
      let [a, b] = inner[0],
        i = i0;
      const V = new Set(t0),
        gone = [i0];
      for (;;) {
        const mx = (G[a][0] + G[b][0]) / 2,
          my = (G[a][1] + G[b][1]) / 2,
          r = (Math.hypot(G[a][0] - G[b][0], G[a][1] - G[b][1]) / 2) * 1.02;
        if ([...V].some((v) => Math.hypot(G[v][0] - mx, G[v][1] - my) > r)) break;
        const next = byEdge.get(key(a, b))!.find((t) => t !== i);
        if (next === undefined) break;
        const t = T[next],
          c = t.find((v) => v !== a && v !== b)!,
          free = [
            [a, c],
            [b, c],
          ].filter(([p, q]) => !side(p, q));
        if (free.length !== 1) break;
        V.add(c);
        gone.push(next);
        [a, b] = free[0];
        i = next;
      }
      gone.forEach((t) => dead.add(t));
      const m = mid(a, b),
        L = [...V].sort((p, q) => p - q),
        // sequência ao longo da borda, de uma ponta à outra da corda
        cut = L.findIndex((v, j) => j && v - L[j - 1] > 1),
        S = cut > 0 ? [...L.slice(cut), ...L.slice(0, cut)] : L;
      for (let j = 0; j + 1 < S.length; j++) faces.push([S[j], S[j + 1], m, m]);
    });
  T.forEach((t, i) => {
    if (dead.has(i)) return;
    const E = [0, 1, 2].map((j) => side(t[j], t[(j + 1) % 3])),
      k = E.filter(Boolean).length;
    if (k === 1) {
      const j = E.indexOf(true),
        a = t[j],
        b = t[(j + 1) % 3],
        c = t[(j + 2) % 3],
        m1 = mid(b, c),
        m2 = mid(c, a);
      faces.push([a, b, m1, m2], [c, c, m2, m1]);
      nodes[m1].to.push(nodes[m2]);
      nodes[m2].to.push(nodes[m1]);
    } else if (k === 2) {
      const j = E.indexOf(false),
        a = t[j],
        b = t[(j + 1) % 3],
        v = t[(j + 2) % 3],
        m = mid(a, b);
      faces.push([b, v, m, m], [v, a, m, m]);
      nodes[m].to.push({ x: G[v][0], y: G[v][1] });
    } else {
      const [a, b, c] = t.map((v) => G[v]),
        // incentro: fica à mesma distância dos três lados
        la = Math.hypot(b[0] - c[0], b[1] - c[1]),
        lb = Math.hypot(a[0] - c[0], a[1] - c[1]),
        lc = Math.hypot(a[0] - b[0], a[1] - b[1]),
        L = la + lb + lc || 1,
        w = k === 3 ? [la / L, lb / L, lc / L] : [1 / 3, 1 / 3, 1 / 3],
        q = node(a[0] * w[0] + b[0] * w[1] + c[0] * w[2], a[1] * w[0] + b[1] * w[1] + c[1] * w[2], (a[2] + b[2] + c[2]) / 3);
      for (let j = 0; j < 3; j++) {
        const u = t[j],
          v = t[(j + 1) % 3];
        if (k === 3) {
          faces.push([u, v, q, q]);
          continue;
        }
        const m = mid(u, v);
        faces.push([u, u, m, q], [v, v, q, m]);
        nodes[m].to.push(nodes[q]);
        nodes[q].to.push(nodes[m]);
      }
    }
  });
  // alisa o ziguezague da aresta e mede a distância real até a borda
  if (step)
    for (let it = 0; it < 6; it++) {
      const N = nodes.map(({ x, y, to }) =>
        to.length === 2 ? [lerp(x, (to[0].x + to[1].x) / 2, 0.6), lerp(y, (to[0].y + to[1].y) / 2, 0.6)] : [x, y],
      );
      nodes.forEach((q, i) => ([q.x, q.y] = N[i]));
    }
  for (const q of nodes) {
    let d = Infinity;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ex = G[i][0] - G[j][0],
        ey = G[i][1] - G[j][1],
        t = clamp(((q.x - G[j][0]) * ex + (q.y - G[j][1]) * ey) / (ex * ex + ey * ey || 1), 0, 1);
      d = Math.min(d, Math.hypot(q.x - G[j][0] - ex * t, q.y - G[j][1] - ey * t));
    }
    q.r = d;
  }
  const P: number[] = [],
    F: number[][] = [],
    rim: number[] = [],
    ridge: number[] = [],
    cut = o.cut ?? [],
    add = (x: number, y: number, z: number, a: number, b: number) => {
      P.push(x, y, z);
      rim.push(a);
      ridge.push(b);
      return P.length / 3 - 1;
    },
    H = nodes.map(({ r }) => {
      const h = rise * r * (1 + (rough ? R.range(-0.18, 0.18) * rough : 0));
      return top === Infinity ? h : top * (1 - Math.exp(-h / top));
    }),
    base = G.map((p) => on(p[0], p[1]) + p[2]),
    // a máscara da aresta na borda é a meia largura do lugar: a do nó mais próximo
    half = G.map((p, i) => {
      let d = Infinity,
        r = 0;
      for (const q of nodes) {
        const e = (q.x - p[0]) ** 2 + (q.y - p[1]) ** 2;
        if (e < d) {
          d = e;
          r = q.r;
        }
      }
      return tip[i] ? 0 : r;
    }),
    // fração da espessura que sobra perto das pontas
    full = (r: number) => (taper ? Math.min(1, r / (taper * (wall + sink) || 1)) : 1),
    // a lâmina afina pelos dois lados, em volta do plano do meio
    up = (r: number) => (twin ? (wall * (1 + full(r))) / 2 : wall * full(r)),
    B = G.map((p, i) => add(p[0], p[1], base[i] + up(half[i]), 0, half[i])),
    S = nodes.map((q, i) => add(q.x, q.y, on(q.x, q.y) + q.z + up(q.r) + H[i], q.r, 0)),
    rungs = new Map<number, number[]>(),
    /** pontos do raio que sobe da borda i até o nó s */ rung = (i: number, s: number) => {
      const k = i * nodes.length + s;
      let L = rungs.get(k);
      if (!L) {
        const q = nodes[s],
          p = G[i],
          v: V2[] = lip ? [[Math.min(0.4, lip / (q.r || 1)), Math.min(1, lip / (H[s] || 1))]] : [];
        for (const [t, h] of cut) if (!v.length || t > v[0][0] * 1.15) v.push([t, Math.max(h, v[0]?.[1] ?? 0)]);
        L = v.map(([t0, h0], j) => {
          const free = rough && !(lip && !j),
            t = free ? clamp(t0 + R.range(-0.14, 0.14) * rough, 0.05, 0.95) : t0,
            h = free ? h0 * (1 + R.range(-0.2, 0.2) * rough) : h0,
            x = lerp(p[0], q.x, t),
            y = lerp(p[1], q.y, t);
          return add(x, y, on(x, y) + lerp(p[2], q.z, t) + lerp(up(half[i]), up(q.r), t) + H[s] * h, t * q.r, (1 - t) * q.r);
        });
        L = [B[i], ...L, S[s]];
        rungs.set(k, L);
      }
      return L;
    };
  for (const [a, b, s, r] of faces) {
    // a→b na borda, s sobre b e r sobre a
    const A = rung(a, r),
      C = rung(b, s),
      m = Math.max(A.length, C.length) - 1,
      at = (L: number[], j: number) => (j >= m ? L[L.length - 1] : L[Math.min(j, L.length - 2)]);
    for (let j = 0; j < m; j++) {
      const f = [at(A, j), at(C, j), at(C, j + 1), at(A, j + 1)].filter((v, i, q) => q.indexOf(v) === i);
      if (f.length > 2) F.push(f);
    }
  }
  // parede e costas
  const fTop = F.length,
    D = G.map((p, i) => {
      const f = full(half[i]),
        w = (twin ? wall : wall + sink) * f;
      return w > 1e-6 ? add(p[0], p[1], twin ? base[i] + wall - up(half[i]) : base[i] - sink * f, twin ? 0 : -w, half[i]) : B[i];
    });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      f = [D[i], D[j], B[j], B[i]].filter((v, k, q) => q.indexOf(v) === k);
    if (f.length > 2) F.push(f);
  }
  if (twin) {
    // o outro lado é o reflexo no plano médio da parede; a borda é a mesma
    const W = new Map(B.map((v, i) => [v, D[i]])),
      flip = (v: number) => {
        let w = W.get(v);
        if (w === undefined) {
          const g = on(P[3 * v], P[3 * v + 1]);
          W.set(v, (w = add(P[3 * v], P[3 * v + 1], 2 * g + wall - P[3 * v + 2], rim[v], ridge[v])));
        }
        return w;
      };
    for (let i = 0; i < fTop; i++) F.push(F[i].map(flip).reverse());
  } else if (o.back !== 'none') for (const [a, b, c] of T) F.push([D[a], D[c], D[b]]);
  const m = Mesh.from(P, F),
    f1 = (a: number[]) => ({ size: 1, data: Float32Array.from(a) });
  return m
    .share({ attrs: { rim: f1(rim), ridge: f1(ridge) } })
    .triangulate()
    .shade(o.crease ?? (step && !rough ? 28 : 7));
}
