import { clamp, lerp } from './math.ts';
import { Mesh } from './mesh.ts';

export interface GemcutOpts {
  /** altura das arestas dadas sem o terceiro número: tanto por milímetro de distância até a borda (1 = faceta a 45°) */ rise?: number;
  /** altura que essas arestas não passam, mesmo onde o contorno é largo */ top?: number;
  /** parede reta na borda. Nas pontas agudas ela afina até sumir */ wall?: number;
  /** quanto a peça entra no chão */ sink?: number;
  /** contorno e arestas curvos, amostrados neste passo; as pontas agudas continuam vivas. Sem ele, só facetas planas */ step?: number;
  /** ângulo de quina entre as facetas, em graus */ crease?: number;
  /** altura do chão onde a peça assenta */ on?: (x: number, y: number) => number;
  /** costas: 'flat' fecha com um fundo (padrão); 'twin' repete as facetas do outro lado, como uma lâmina; 'none' deixa aberta */
  back?: 'flat' | 'twin' | 'none';
  /** buracos: contornos por dentro da peça */ holes?: ArrayLike<number>[][];
}
type P3 = [number, number, number];

const cross = (a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** d está dentro do círculo que passa por a, b, c (anti-horário) */
const inCircle = (a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>, d: ArrayLike<number>) => {
  const ax = a[0] - d[0],
    ay = a[1] - d[1],
    bx = b[0] - d[0],
    by = b[1] - d[1],
    cx = c[0] - d[0],
    cy = c[1] - d[1],
    A = ax * ax + ay * ay,
    B = bx * bx + by * by,
    C = cx * cx + cy * cy;
  return ax * (by * C - B * cy) - ay * (bx * C - B * cx) + A * (bx * cy - by * cx) > 1e-10 * (A + B + C) ** 2;
};
const area = (G: ArrayLike<number>[]) => {
  let a = 0;
  for (let i = 0, j = G.length - 1; i < G.length; j = i++) a += G[j][0] * G[i][1] - G[i][0] * G[j][1];
  return a / 2;
};
const inside = (L: ArrayLike<number>[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++)
    if (L[i][1] > y !== L[j][1] > y && x < ((L[j][0] - L[i][0]) * (y - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]) c = !c;
  return c;
};

/**
 * Triangulação de Delaunay com arestas obrigatórias. P: pontos; must: pares de índices que têm de virar aresta.
 * Devolve todos os triângulos do fecho convexo, no sentido anti-horário.
 */
export function cdt(P: ArrayLike<number>[], must: [number, number][]): number[][] {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const p of P) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  const n = P.length,
    s = Math.max(x1 - x0, y1 - y0, 1e-6) * 60,
    mx = (x0 + x1) / 2,
    my = (y0 + y1) / 2,
    Q: ArrayLike<number>[] = [...P, [mx - 2 * s, my - s], [mx + 2 * s, my - s], [mx, my + 2 * s]],
    /** todos os triângulos, e o triângulo que fica à esquerda de cada lado (a, b) */ T = new Set<number[]>(),
    E = new Map<number, number[]>(),
    key = (a: number, b: number) => a * (n + 3) + b,
    put = (t: number[]) => {
      T.add(t);
      for (let j = 0; j < 3; j++) E.set(key(t[j], t[(j + 1) % 3]), t);
    },
    drop = (t: number[]) => {
      T.delete(t);
      for (let j = 0; j < 3; j++) E.delete(key(t[j], t[(j + 1) % 3]));
    },
    /** quanto p está para dentro do lado (a, b) */ side = (a: number, b: number, p: ArrayLike<number>) =>
      cross(Q[a], Q[b], p) / (Math.hypot(Q[b][0] - Q[a][0], Q[b][1] - Q[a][1]) || 1),
    round = (t: number[], p: ArrayLike<number>) => inCircle(Q[t[0]], Q[t[1]], Q[t[2]], p);
  put([n, n + 1, n + 2]);
  for (let i = 0; i < n; i++) {
    const p = Q[i];
    let home = [0, 0, 0],
      best = -Infinity;
    for (const t of T) {
      const m = Math.min(side(t[0], t[1], p), side(t[1], t[2], p), side(t[2], t[0], p));
      if (m > best) [best, home] = [m, t];
    }
    // o buraco cresce do triângulo que contém o ponto; a conta do círculo erra nos muito finos, e um buraco solto dele embaralharia a malha
    const shut = new Set<number[]>(),
      extra = new Set<number[]>();
    let hole = new Set<number[]>(),
      rim: [number, number][] = [];
    for (let again = true, guard = 0; again && guard < 300; guard++) {
      again = false;
      hole = new Set([home]);
      rim = [];
      const L = [home];
      while (L.length) {
        const t = L.pop()!;
        for (let j = 0; j < 3; j++) {
          const q = E.get(key(t[(j + 1) % 3], t[j]));
          if (q && !hole.has(q) && !shut.has(q) && (extra.has(q) || round(q, p))) {
            hole.add(q);
            L.push(q);
          }
        }
      }
      // e tem de ser visto inteiro do ponto novo
      for (const t of hole)
        for (let j = 0; j < 3 && !again; j++) {
          const a = t[j],
            b = t[(j + 1) % 3],
            q = E.get(key(b, a));
          if (q && hole.has(q)) continue;
          rim.push([a, b]);
          if (side(a, b, p) > 1e-9) continue;
          if (t !== home) shut.add(t);
          else if (q) extra.add(q);
          else continue;
          again = true;
        }
    }
    for (const t of hole) drop(t);
    for (const [a, b] of rim) put([a, b, i]);
  }
  const cut = (a: number, b: number, c: number, d: number) =>
      a !== c &&
      a !== d &&
      b !== c &&
      b !== d &&
      cross(Q[a], Q[b], Q[c]) * cross(Q[a], Q[b], Q[d]) < 0 &&
      cross(Q[c], Q[d], Q[a]) * cross(Q[c], Q[d], Q[b]) < 0,
    fixed = new Set(must.flatMap(([a, b]) => [key(a, b), key(b, a)])),
    third = (t: number[], a: number, b: number) => t.find((v) => v !== a && v !== b)!,
    /** troca a diagonal comum a dois triângulos vizinhos, se o quadrilátero for convexo */
    flip = (a: number, b: number) => {
      const s0 = E.get(key(a, b)),
        s1 = E.get(key(b, a));
      if (!s0 || !s1) return undefined;
      const c = third(s0, a, b),
        d = third(s1, a, b);
      if (cross(Q[d], Q[b], Q[c]) <= 1e-12 || cross(Q[c], Q[a], Q[d]) <= 1e-12) return undefined;
      drop(s0);
      drop(s1);
      put([c, a, d]);
      put([d, b, c]);
      return [c, d] as [number, number];
    };
  for (const [a, b] of must) {
    if (a === b || E.has(key(a, b)) || E.has(key(b, a))) continue;
    const L: [number, number][] = [];
    for (const t of T)
      for (let j = 0; j < 3; j++) {
        const c = t[j],
          d = t[(j + 1) % 3];
        if ((c < d || !E.has(key(d, c))) && cut(a, b, c, d)) L.push([c, d]);
      }
    for (let guard = 400 + L.length * 40; L.length && guard > 0; guard--) {
      const [c, d] = L.shift()!,
        e = flip(c, d);
      if (!e) L.push([c, d]);
      else if (cut(a, b, e[0], e[1])) L.push(e);
    }
  }
  // de volta a Delaunay onde não há aresta obrigatória
  for (let it = 0, moved = true; moved && it < 30; it++) {
    moved = false;
    for (const t of [...T])
      for (let j = 0; j < 3 && T.has(t); j++) {
        const a = t[j],
          b = t[(j + 1) % 3],
          o = fixed.has(key(a, b)) ? undefined : E.get(key(b, a));
        if (o && round(t, Q[third(o, a, b)]) && flip(a, b)) moved = true;
      }
  }
  return [...T].filter((t) => t.every((v) => v < n));
}

const turn = (a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    vx = c[0] - b[0],
    vy = c[1] - b[1];
  return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
};
/** curva que passa pelos pontos; keep diz quais continuam quina viva */
function bend(G: P3[], keep: boolean[], step: number, loop: boolean): { G: P3[]; tip: boolean[] } {
  const n = G.length,
    out: P3[] = [],
    tip: boolean[] = [],
    at = (i: number) => G[loop ? ((i % n) + n) % n : clamp(i, 0, n - 1)],
    kp = (i: number) => (loop ? keep[((i % n) + n) % n] : i <= 0 || i >= n - 1 || keep[i]),
    mirror = (a: P3, b: P3): P3 => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]];
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const p1 = at(i),
      p2 = at(i + 1),
      p0 = kp(i) ? mirror(p1, p2) : at(i - 1),
      p3 = kp(i + 1) ? mirror(p2, p1) : at(i + 2),
      d = (a: P3, b: P3) => Math.max(1e-6, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))),
      d1 = d(p0, p1),
      d2 = d(p1, p2),
      d3 = d(p2, p3),
      // entre duas quinas vivas o lado é reto: não precisa de pontos no meio
      k = kp(i) && kp(i + 1) ? 1 : Math.max(1, Math.round((d2 * d2) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      out.push(
        [0, 1, 2].map((c) => {
          const m1 = p2[c] - p1[c] + d2 * ((p1[c] - p0[c]) / d1 - (p2[c] - p0[c]) / (d1 + d2)),
            m2 = p2[c] - p1[c] + d2 * ((p3[c] - p2[c]) / d3 - (p3[c] - p1[c]) / (d2 + d3)),
            a = 2 * (p1[c] - p2[c]) + m1 + m2,
            b = -3 * (p1[c] - p2[c]) - 2 * m1 - m2;
          return ((a * t + b) * t + m1) * t + p1[c];
        }) as P3,
      );
      tip.push(!j && kp(i));
    }
  }
  if (!loop) {
    out.push(G[n - 1]);
    tip.push(true);
  }
  return { G: out, tip };
}

/**
 * Peça facetada com as arestas onde você quer: joia lapidada, lâmina, garra, placa de armadura.
 * outline: [x, y, quanto a borda se solta do chão]; ridges: linhas [x, y, altura acima do chão] que viram arestas vivas;
 * sem a altura, a aresta sobe `rise` por milímetro de distância até a borda.
 * Uma linha pode começar ou terminar no contorno, num canto ou no meio de um lado. Deitada no plano xy, voltada para +z.
 * Guarda nas máscaras `rim` e `ridge` a distância até a borda e até a aresta, como o chisel; na parede `rim` é negativa.
 */
export function gemcut(outline: ArrayLike<number>[], ridges: ArrayLike<number>[][] = [], o: GemcutOpts = {}): Mesh {
  if (outline.length < 3) throw new Error('gemcut precisa de um contorno com pelo menos 3 pontos.');
  const { rise = 0.6, top: cap = Infinity, wall = 0, sink = 0, step = 0, on = () => 0 } = o,
    twin = o.back === 'twin',
    P: P3[] = [],
    lift: number[] = [],
    kind: number[] = [],
    tipAt: boolean[] = [],
    must: [number, number][] = [],
    rims: [number, number][] = [],
    crests: [number, number][] = [],
    loops: number[][] = [];
  const addLoop = (L: ArrayLike<number>[], ccw: boolean) => {
    let G = L.map((p) => [p[0], p[1], p[2] ?? 0] as P3);
    if (area(G) > 0 !== ccw) G.reverse();
    // quina viva: vira mais de 33 graus (a ponta aguda, onde a parede afina, mais de 72)
    const T = G.map((p, i) => turn(G[(i + G.length - 1) % G.length], p, G[(i + 1) % G.length]));
    let tip = T.map((t) => Math.abs(t) > 0.58);
    const sharp = new Set(G.filter((_, i) => T[i] > 1.25).map((p) => p[0] + ',' + p[1]));
    if (step) ({ G, tip } = bend(G, tip, step, true));
    const base = P.length,
      ids = G.map((p, i) => {
        P.push(p);
        lift.push(p[2]);
        kind.push(0);
        tipAt.push(sharp.has(p[0] + ',' + p[1]));
        return base + i;
      });
    ids.forEach((v, i) => {
      const e: [number, number] = [v, ids[(i + 1) % ids.length]];
      must.push(e);
      rims.push(e);
    });
    loops.push(ids);
  };
  // aresta que nasce no meio de um lado da borda: esse lado ganha o ponto, senão sobraria uma fresta ali
  const edges = [outline, ...(o.holes ?? [])].map((L) => Array.from(L)),
    lines = ridges.map((R) =>
      Array.from(R, (p, k) => {
        if (k && k < R.length - 1) return p;
        // a ponta que passou um pouco da borda volta para ela
        const far = edges.every((L, i) => inside(L, p[0], p[1]) === !i) ? 0.06 : 0.4;
        for (const L of edges)
          for (let i = 0; i < L.length; i++) {
            const a = L[i],
              b = L[(i + 1) % L.length],
              ex = b[0] - a[0],
              ey = b[1] - a[1],
              l = Math.hypot(ex, ey) || 1,
              t = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / l;
            if (Math.min(Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(p[0] - b[0], p[1] - b[1])) < 1e-3) return p;
            if (t <= 0.02 || t >= l - 0.02 || Math.abs((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / l > far) continue;
            const q = [a[0] + (ex * t) / l, a[1] + (ey * t) / l, lerp(a[2] ?? 0, b[2] ?? 0, t / l)];
            L.splice(i + 1, 0, q);
            return [q[0], q[1]];
          }
        return p;
      }),
    );
  edges.forEach((L, i) => addLoop(L, !i));
  const near = (x: number, y: number) => P.findIndex((p) => Math.abs(p[0] - x) < 1e-3 && Math.abs(p[1] - y) < 1e-3),
    dist = (p: ArrayLike<number>, E: [number, number][]) => {
      let d = Infinity;
      for (const [a, b] of E) {
        const ex = P[b][0] - P[a][0],
          ey = P[b][1] - P[a][1],
          t = clamp(((p[0] - P[a][0]) * ex + (p[1] - P[a][1]) * ey) / (ex * ex + ey * ey || 1), 0, 1);
        d = Math.min(d, Math.hypot(p[0] - P[a][0] - ex * t, p[1] - P[a][1] - ey * t));
      }
      return d;
    },
    /** altura da aresta pela distância até a borda, com o teto suave */ auto = (p: ArrayLike<number>) => {
      const h = rise * dist(p, rims);
      return wall + (cap === Infinity ? h : cap * (1 - Math.exp(-h / cap)));
    };
  for (const R of lines) {
    let G = R.map((p) => [p[0], p[1], p[2] ?? auto(p)] as P3);
    // a linha que nasce no contorno começa na altura dele
    G = G.map((p) => {
      const k = near(p[0], p[1]);
      return k >= 0 && !kind[k] ? ([P[k][0], P[k][1], lift[k] + wall] as P3) : p;
    });
    if (step && G.length > 2)
      G = bend(
        G,
        G.map((p, i) => i > 0 && i < G.length - 1 && Math.abs(turn(G[i - 1], p, G[i + 1])) > 0.58),
        step,
        false,
      ).G;
    const ids = G.map((p) => {
      const k = near(p[0], p[1]);
      if (k >= 0) return k;
      P.push(p);
      lift.push(p[2]);
      kind.push(1);
      tipAt.push(false);
      return P.length - 1;
    });
    for (let i = 1; i < ids.length; i++)
      if (ids[i] !== ids[i - 1]) {
        must.push([ids[i - 1], ids[i]]);
        crests.push([ids[i - 1], ids[i]]);
      }
  }
  // aresta que atravessa a borda deixaria um furo na peça: melhor dizer onde
  for (const [a, b] of crests)
    for (let j = 1; j < 12; j++) {
      const x = lerp(P[a][0], P[b][0], j / 12),
        y = lerp(P[a][1], P[b][1], j / 12);
      if (
        !loops.every(
          (L, i) =>
            inside(
              L.map((v) => P[v]),
              x,
              y,
            ) === !i,
        )
      )
        throw new Error(
          `gemcut: a aresta de (${P[a][0].toFixed(1)}, ${P[a][1].toFixed(1)}) a (${P[b][0].toFixed(1)}, ${P[b][1].toFixed(1)}) sai do contorno perto de (${x.toFixed(1)}, ${y.toFixed(1)}).`,
        );
    }
  // duas arestas que se cruzam sem um ponto em comum não podem existir juntas: uma sumiria sem aviso
  crests.forEach(([a, b], i) => {
    for (const [c, d] of crests.slice(i + 1)) {
      if (a === c || a === d || b === c || b === d) continue;
      const s = cross(P[c], P[d], P[a]),
        t = cross(P[c], P[d], P[b]);
      if (s * t >= 0 || cross(P[a], P[b], P[c]) * cross(P[a], P[b], P[d]) >= 0) continue;
      const k = s / (s - t);
      throw new Error(
        `gemcut: duas arestas se cruzam em (${lerp(P[a][0], P[b][0], k).toFixed(1)}, ${lerp(P[a][1], P[b][1], k).toFixed(1)}). Ponha esse ponto nas duas.`,
      );
    }
  });
  const T = cdt(P, must).filter((t) => {
    const x = (P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3,
      y = (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3;
    return loops.every(
      (L, i) =>
        inside(
          L.map((v) => P[v]),
          x,
          y,
        ) === !i,
    );
  });
  // cada lado da borda tem um triângulo e todos os outros têm dois; onde a conta não bate, uma aresta encosta na borda e abriria a malha
  const sides = new Map<string, [number, number, number]>();
  for (const [a, b] of rims) sides.set(Math.min(a, b) + ',' + Math.max(a, b), [a, b, 1]);
  for (const t of T)
    for (let j = 0; j < 3; j++) {
      const a = t[j],
        b = t[(j + 1) % 3],
        k = Math.min(a, b) + ',' + Math.max(a, b),
        e = sides.get(k) ?? [a, b, 2];
      e[2]--;
      sides.set(k, e);
    }
  for (const [a, b, left] of sides.values())
    if (left)
      throw new Error(
        `gemcut: uma aresta encosta na borda perto de (${lerp(P[a][0], P[b][0], 0.5).toFixed(1)}, ${lerp(P[a][1], P[b][1], 0.5).toFixed(1)}) e a malha não fecha ali. Afaste a aresta ou ponha nela o ponto da borda.`,
      );
  const X: number[] = [],
    F: number[][] = [],
    rim: number[] = [],
    ridge: number[] = [],
    add = (x: number, y: number, z: number, a: number, b: number) => {
      X.push(x, y, z);
      rim.push(a);
      ridge.push(b);
      return X.length / 3 - 1;
    },
    /** parede que sobra em cada ponto da borda: some nas pontas agudas */ w = P.map((_, i) => (kind[i] || tipAt[i] ? 0 : 1)),
    top = P.map((p, i) => {
      const g = on(p[0], p[1]);
      return kind[i]
        ? add(p[0], p[1], g + p[2], dist(p, rims), 0)
        : add(p[0], p[1], g + lift[i] + (twin ? lerp(wall / 2, wall, w[i]) : wall * w[i]), 0, crests.length ? dist(p, crests) : 99);
    });
  /**
   * As máscaras são interpoladas dentro de cada triângulo. Um lado que não é aresta, mas liga dois pontos de aresta, sairia riscado:
   * ganha um ponto no meio com a distância certa. Faceta cercada só por arestas ganha um ponto no centro. A forma não muda.
   */
  const facets = (tris: number[][], id: number[]) => {
    const key = (a: number, b: number) => (a < b ? a + ',' + b : b + ',' + a),
      R = new Set(rims.map(([a, b]) => key(id[a], id[b]))),
      K = new Set(crests.map(([a, b]) => key(id[a], id[b]))),
      M = new Map<string, number>(),
      zero = (m: number[], ...v: number[]) => v.every((i) => m[i] < 1e-6),
      put = (v: number[], k: number[]) => {
        const s = k[0] + k[1] + (k[2] ?? 0),
          q = [0, 1, 2].map((j) => v.reduce((a, i, n) => a + X[3 * i + j] * k[n], 0) / s);
        return add(q[0], q[1], q[2], dist(q, rims), crests.length ? dist(q, crests) : 99);
      },
      mid = (a: number, b: number) => {
        const k = key(a, b);
        if (R.has(k) || (!zero(rim, a, b) && (K.has(k) || !zero(ridge, a, b)))) return -1;
        if (!M.has(k)) M.set(k, put([a, b], [1, 1]));
        return M.get(k)!;
      },
      side = (a: number, b: number) => Math.hypot(X[3 * a] - X[3 * b], X[3 * a + 1] - X[3 * b + 1], X[3 * a + 2] - X[3 * b + 2]),
      done = (a: number, b: number, c: number) => {
        if (!zero(rim, a, b, c) && !zero(ridge, a, b, c)) return void F.push([a, b, c]);
        const m = put([a, b, c], [side(b, c), side(c, a), side(a, b)]);
        F.push([a, b, m], [b, c, m], [c, a, m]);
      };
    for (let [a, b, c] of tris) {
      let m = [mid(a, b), mid(b, c), mid(c, a)];
      const n = m.filter((v) => v >= 0).length;
      // gira até o lado partido ficar no começo (com dois partidos, o inteiro fica no fim)
      while (n && n < 3 && (m[0] < 0 || (n === 2 && m[2] >= 0))) [a, b, c, m] = [b, c, a, [m[1], m[2], m[0]]];
      if (!n) done(a, b, c);
      else if (n === 1) (done(a, m[0], c), done(m[0], b, c));
      else if (n === 2) (done(m[0], b, m[1]), done(a, m[0], m[1]), done(a, m[1], c));
      else (done(a, m[0], m[2]), done(m[0], b, m[1]), done(m[2], m[1], c), done(m[0], m[1], m[2]));
    }
  };
  facets(
    T.map((t) => t.map((v) => top[v])),
    top,
  );
  const down = P.map((p, i) => {
    if (kind[i]) return -1;
    const g = on(p[0], p[1]);
    if (twin) return w[i] ? add(p[0], p[1], g + lift[i], 0, ridge[top[i]]) : top[i];
    const h = wall * w[i] + sink + lift[i];
    return h > 1e-6 ? add(p[0], p[1], g - sink, -h, ridge[top[i]]) : top[i];
  });
  for (const L of loops)
    L.forEach((a, i) => {
      const b = L[(i + 1) % L.length],
        f = [down[a], down[b], top[b], top[a]].filter((v, k, q) => q.indexOf(v) === k);
      if (f.length > 2) F.push(f);
    });
  if (twin) {
    // o outro lado é o reflexo no plano do meio da parede
    const under = P.map((p, i) => (kind[i] ? add(p[0], p[1], on(p[0], p[1]) + wall - p[2], rim[top[i]], 0) : down[i]));
    facets(
      T.map(([a, b, c]) => [under[a], under[c], under[b]]),
      under,
    );
  } else if (o.back !== 'none') {
    // o fundo só usa os pontos da borda, para não furar o chão
    const E: number[][] = [],
      rimOnly = cdt(
        P.filter((_, i) => !kind[i]),
        rims.map(([a, b]) => [a, b] as [number, number]),
      );
    for (const t of rimOnly) {
      const x = (P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3,
        y = (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3;
      if (
        loops.every(
          (L, i) =>
            inside(
              L.map((v) => P[v]),
              x,
              y,
            ) === !i,
        )
      )
        E.push(t);
    }
    for (const [a, b, c] of E) F.push([down[a], down[c], down[b]]);
  }
  const f1 = (a: number[]) => ({ size: 1, data: Float32Array.from(a) });
  return Mesh.from(X, F)
    .share({ attrs: { rim: f1(rim), ridge: f1(ridge) } })
    .triangulate()
    .shade(o.crease ?? (step ? 24 : 7));
}
