import { type V2, type V3, TAU, DEG, lerp, norm, clamp } from './math.ts';
import { Mesh, join, weld, remapVerts } from './mesh.ts';
import { gridSurface, weldRows, lathe, tube, extrudeShape } from './surface.ts';
import { helix, Curve } from './curve.ts';
import { gear as gearShape } from './shape2d.ts';

const seg3 = (s: number | [number, number, number] | undefined, d = 1): [number, number, number] =>
  s === undefined ? [d, d, d] : typeof s === 'number' ? [s, s, s] : s;
const SIDES: [string, V3, V3, V3][] = [
  ['right', [1, 0, 0], [0, 0, -1], [0, 1, 0]],
  ['left', [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  ['top', [0, 1, 0], [1, 0, 0], [0, 0, -1]],
  ['bottom', [0, -1, 0], [1, 0, 0], [0, 0, 1]],
  ['front', [0, 0, 1], [1, 0, 0], [0, 1, 0]],
  ['back', [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];

/** Caixa centrada na origem. Grupos: right, left, top, bottom, front, back. */
export function box(w = 1, h = w, d = w, o: { seg?: number | [number, number, number]; round?: number; roundSeg?: number } = {}): Mesh {
  const S: V3 = [w, h, d],
    n = seg3(o.seg),
    r = Math.min(o.round ?? 0, w / 2, h / 2, d / 2),
    rs = r > 0 ? (o.roundSeg ?? 4) : 0;
  const parts = SIDES.map(([name, nrm, u, v]) => {
    const ax = nrm.findIndex((x) => x),
      ua = u.findIndex((x) => x),
      va = v.findIndex((x) => x),
      hu = S[ua] / 2,
      hv = S[va] / 2;
    // linhas da grade: cantos com ângulos iguais + miolo uniforme
    const lines = (half: number, k: number) => {
      const L: number[] = [];
      if (rs) for (let i = 0; i < rs; i++) L.push(-half + r - r * Math.tan((1 - i / rs) * (Math.PI / 4)));
      for (let i = 0; i <= k; i++) L.push(lerp(-half + r, half - r, i / k));
      if (rs) for (let i = 1; i <= rs; i++) L.push(half - r + r * Math.tan((i / rs) * (Math.PI / 4)));
      return L;
    };
    const U = lines(hu, n[ua]),
      V = lines(hv, n[va]);
    return gridSurface(
      U.length - 1,
      V.length - 1,
      (i, j) => {
        const p: V3 = [0, 0, 0];
        p[ax] = (nrm[ax] * S[ax]) / 2;
        p[ua] = u[ua] * U[i];
        p[va] = v[va] * V[j];
        if (!r) return p;
        const q: V3 = [0, 1, 2].map((k) => clamp(p[k], -S[k] / 2 + r, S[k] / 2 - r)) as V3,
          e = norm([p[0] - q[0], p[1] - q[1], p[2] - q[2]]);
        return [q[0] + e[0] * r, q[1] + e[1] * r, q[2] + e[2] * r];
      },
      { group: name, st: (i, j) => [U[i], V[j]] },
    );
  });
  const m = weld(join(parts), Math.min(w, h, d) * 1e-5);
  m.smooth = r ? 50 : 35;
  return m;
}
/** Esfera de quads uniforme (cubo inflado): a melhor base para esculpir e subdividir. */
export function sphere(r = 0.5, o: { seg?: number } = {}): Mesh {
  const n = o.seg ?? 16,
    a = (i: number) => Math.tan(((i / n) * 2 - 1) * (Math.PI / 4));
  const m = weld(
    join(
      SIDES.map(([name, N, U, V]) =>
        gridSurface(
          n,
          n,
          (i, j) => {
            const u = a(i),
              v = a(j),
              p = norm([N[0] + U[0] * u + V[0] * v, N[1] + U[1] * u + V[1] * v, N[2] + U[2] * u + V[2] * v]);
            return [p[0] * r, p[1] * r, p[2] * r];
          },
          {},
        ),
      ),
    ),
    r * 1e-5,
  );
  m.smooth = 180;
  return m;
}
/** Esfera de meridianos e paralelos (polos em Y). */
export function uvSphere(r = 0.5, o: { segments?: number; rings?: number } = {}): Mesh {
  const s = o.segments ?? 32,
    q = o.rings ?? 16,
    m = weldRows(
      gridSurface(
        s,
        q,
        (i, j) => {
          const a = (i / s) * TAU,
            b = (j / q) * Math.PI;
          const k = j === 0 || j === q ? 0 : Math.sin(b);
          return [Math.sin(a) * k * r, -Math.cos(b) * r, Math.cos(a) * k * r];
        },
        { wrapU: true, st: (i, j) => [(i / s - 0.5) * TAU * r, (j / q) * Math.PI * r] },
      ),
    );
  m.smooth = 180;
  return m;
}
export function icosphere(r = 0.5, sub = 2): Mesh {
  const t = (1 + Math.sqrt(5)) / 2;
  let V: V3[] = (
    [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ] as V3[]
  ).map(norm);
  let F = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  for (let s = 0; s < sub; s++) {
    const mid = new Map<number, number>(),
      g = (a: number, b: number) => {
        const k = a < b ? a * 1e6 + b : b * 1e6 + a;
        let i = mid.get(k);
        if (i === undefined) {
          i = V.length;
          V.push(norm([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2]));
          mid.set(k, i);
        }
        return i;
      };
    F = F.flatMap(([a, b, c]) => {
      const x = g(a, b),
        y = g(b, c),
        z = g(c, a);
      return [
        [a, x, z],
        [b, y, x],
        [c, z, y],
        [x, y, z],
      ];
    });
  }
  const m = Mesh.from(
    V.map((v) => [v[0] * r, v[1] * r, v[2] * r] as V3),
    F,
  );
  m.smooth = sub ? 180 : 20;
  return m;
}
/** Cilindro/cone em Y, centrado. r2 = raio do topo. Grupos: side, top, bottom. bevel arredonda as bordas. */
export function cylinder(
  r = 0.5,
  h = 1,
  o: { r2?: number; segments?: number; hseg?: number; caps?: boolean; bevel?: number; bevelSeg?: number; hole?: number } = {},
): Mesh {
  const r2 = o.r2 ?? r,
    s = o.segments ?? 32,
    hs = o.hseg ?? 1,
    y = h / 2,
    bv = Math.min(o.bevel ?? 0, h / 2, r || 1e9, r2 || 1e9, (o.hole ?? 0) > 0 ? (Math.min(r, r2) - o.hole!) / 2 : 1e9),
    bs = bv > 0 ? (o.bevelSeg ?? 3) : 0,
    P: V2[] = [];
  const ar = (cx: number, cy: number, a0: number, a1: number) => {
    for (let i = 0; i <= bs; i++) {
      const a = lerp(a0, a1, i / bs) * DEG;
      P.push([cx + Math.cos(a) * bv, cy + Math.sin(a) * bv]);
    }
  };
  if (bs) ar(r - bv, -y + bv, -90, 0);
  else P.push([r, -y]);
  for (let i = 1; i < hs; i++) P.push([lerp(r, r2, i / hs), lerp(-y, y, i / hs)]);
  if (bs) ar(r2 - bv, y - bv, 0, 90);
  else P.push([r2, y]);
  const caps = o.caps !== false;
  if (o.hole) {
    const q = o.hole,
      I: V2[] = [];
    if (bs) {
      for (let i = 0; i <= bs; i++) {
        const a = lerp(90, 180, i / bs) * DEG;
        I.push([q + bv + Math.cos(a) * bv, y - bv + Math.sin(a) * bv]);
      }
      for (let i = 0; i <= bs; i++) {
        const a = lerp(180, 270, i / bs) * DEG;
        I.push([q + bv + Math.cos(a) * bv, -y + bv + Math.sin(a) * bv]);
      }
    } else I.push([q, y], [q, -y]);
    const m = lathe([...P, ...I], { segments: s, closed: true });
    m.smooth = 40;
    return m.group('top', (f) => f.ny > 0.99).group('bottom', (f) => f.ny < -0.99);
  }
  let m = lathe(P, { segments: s });
  if (caps) {
    // tampas n-gon ligadas ao anel de baixo e de cima
    const nV = m.nV,
      // folga proporcional: os pontos ficam em 32 bits, e em milímetros o arredondamento passa de 1e-7
      tol = Math.max(1e-7, Math.abs(y) * 1e-6),
      faces: number[][] = Array.from({ length: m.nF }, (_, f) => m.face(f)),
      ring = (lo: boolean) => {
        const L: [number, number][] = [];
        for (let i = 0; i < nV; i++) {
          const p = m.p(i);
          if (lo ? p[1] <= -y + tol : p[1] >= y - tol) L.push([Math.atan2(p[0], p[2]), i]);
        }
        return L.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
      };
    const lo = ring(true),
      hi = ring(false),
      st = Array.from(m.st!),
      pl = (l: number[]) => l.flatMap((i) => [m.P[3 * i], m.P[3 * i + 2]]),
      G = Array.from(m.G),
      gr = m.groups.slice();
    if (lo.length > 2) {
      faces.push(lo.slice().reverse());
      st.push(...pl(lo.slice().reverse()));
      gr.push('bottom');
      G.push(gr.length - 1);
    }
    if (hi.length > 2) {
      faces.push(hi);
      st.push(...pl(hi));
      gr.push('top');
      G.push(gr.length - 1);
    }
    const q = Mesh.from(m.P, faces);
    q.st = Float32Array.from(st);
    q.G = Uint16Array.from(G);
    q.groups = gr;
    m = q;
  }
  m.smooth = 40;
  return m;
}
export const cone = (r = 0.5, h = 1, o: { segments?: number; hseg?: number } = {}): Mesh => cylinder(r, h, { ...o, r2: 0 });
export function capsule(r = 0.25, h = 1, o: { segments?: number; rings?: number; hseg?: number; r2?: number } = {}): Mesh {
  const q = o.rings ?? 8,
    r2 = o.r2 ?? r,
    y = Math.max(0, h / 2),
    P: V2[] = [],
    lo = -y + r,
    hi = y - r2;
  for (let i = 0; i <= q; i++) {
    const a = (-90 + (90 * i) / q) * DEG;
    P.push([i ? Math.cos(a) * r : 0, lo + Math.sin(a) * r]);
  }
  const hs = o.hseg ?? 1;
  for (let i = 1; i < hs; i++) P.push([lerp(r, r2, i / hs), lerp(lo, hi, i / hs)]);
  for (let i = 0; i <= q; i++) {
    const a = ((90 * i) / q) * DEG;
    P.push([i < q ? Math.cos(a) * r2 : 0, hi + Math.sin(a) * r2]);
  }
  const m = lathe(P, { segments: o.segments ?? 32 });
  m.smooth = 80;
  return m;
}
/** Rosca deitada no plano XZ. */
export function torus(R = 0.5, r = 0.15, o: { segments?: number; sides?: number; arc?: number } = {}): Mesh {
  const s = o.segments ?? 48,
    q = o.sides ?? 24,
    m = lathe(
      Array.from({ length: q }, (_, i) => {
        const a = (i / q) * TAU;
        return [R + Math.cos(a) * r, Math.sin(a) * r] as V2;
      }),
      { segments: s, closed: true, angle: o.arc ?? 360 },
    );
  m.smooth = 80;
  return m;
}
/** Plano no chão (XZ) virado para cima. */
export function plane(w = 1, d = w, o: { seg?: number | [number, number]; height?: (x: number, z: number) => number } = {}): Mesh {
  const [a, b] = typeof o.seg === 'number' ? [o.seg, o.seg] : (o.seg ?? [1, 1]),
    m = gridSurface(
      a,
      b,
      (i, j) => {
        const x = (i / a - 0.5) * w,
          z = (0.5 - j / b) * d;
        return [x, o.height ? o.height(x, z) : 0, z];
      },
      { st: (i, j) => [(i / a - 0.5) * w, (j / b - 0.5) * d] },
    );
  m.smooth = 80;
  return m;
}
/** Disco (n-gon) no chão, ou anéis se rings > 0. */
export function disk(r = 0.5, o: { segments?: number; rings?: number; hole?: number } = {}): Mesh {
  const s = o.segments ?? 32,
    q = Math.max(1, o.rings ?? 0),
    h = o.hole ?? 0;
  if (!o.rings && !h)
    return Mesh.from(
      Array.from({ length: s }, (_, i) => [Math.sin((i / s) * TAU) * r, 0, Math.cos((i / s) * TAU) * r] as V3),
      [Array.from({ length: s }, (_, i) => i)],
    );
  return lathe(
    Array.from({ length: q + 1 }, (_, i) => [lerp(r, h, i / q), 0] as V2),
    { segments: s },
  );
}
export const spring = (
  o: { radius?: number; radiusTop?: number; wire?: number; height?: number; turns?: number; segments?: number; stepsPerTurn?: number } = {},
): Mesh => {
  const t = o.turns ?? 6;
  return tube(helix({ radius: o.radius ?? 0.3, radiusTop: o.radiusTop, height: o.height ?? 1, turns: t, points: Math.ceil(t * 16) }), {
    radius: o.wire ?? 0.04,
    segments: o.segments ?? 12,
    steps: Math.ceil(t * (o.stepsPerTurn ?? 28)),
    caps: 'round',
  });
};
export const gear = (
  o: { teeth?: number; radius?: number; depth?: number; hole?: number; width?: number; thickness?: number; bevel?: number } = {},
): Mesh => extrudeShape(gearShape(o), o.thickness ?? 0.15, { bevel: o.bevel ?? 0.008, bevelSegments: 2, axis: 'y' });
/** Rosca de parafuso em volta de Y: um filete fechado, pronto para somar a um cilindro (parafuso) ou subtrair de um furo (porca). */
export function thread(o: { radius?: number; pitch?: number; height?: number; depth?: number; segments?: number } = {}): Mesh {
  const { radius = 0.1, pitch = 0.03, height = 0.3, depth = pitch * 0.55, segments = 48 } = o,
    turns = Math.max(0.5, height / pitch - 1),
    ns = Math.ceil(turns * segments),
    root = Math.min(depth * 0.6, radius * 0.4),
    prof: V2[] = [
      [-root, -0.44],
      [0, -0.44],
      [depth, -0.07],
      [depth, 0.07],
      [0, 0.44],
      [-root, 0.44],
    ],
    nv = prof.length;
  const m = gridSurface(
    ns,
    nv,
    (i, j) => {
      const a = (i / segments) * TAU,
        y = (i / segments - turns / 2) * pitch,
        // o filete nasce e morre aos poucos, como numa rosca usinada
        fade = clamp((Math.min(i, ns - i) / segments) * 2.2),
        [d, h] = prof[j % nv],
        r = radius + (d > 0 ? d * Math.max(0.02, fade) : d);
      return [Math.sin(a) * r, y + h * pitch, Math.cos(a) * r];
    },
    { wrapV: true },
  );
  // tampa as duas pontas
  const rim = (i: number) => Array.from({ length: nv }, (_, j) => i + (ns + 1) * j),
    faces: number[][] = [];
  for (let f = 0; f < m.nF; f++) faces.push(m.face(f));
  const r = Mesh.from(m.P, [...faces, rim(0), rim(ns).reverse()]);
  r.smooth = 35;
  return r;
}
/** Malha a partir de listas: vértices [[x,y,z],...] e faces [[a,b,c,d],...] (anti-horário visto de fora). */
export const mesh = (verts: V3[], faces: number[][]): Mesh => Mesh.from(verts, faces);
export { Curve, remapVerts };
