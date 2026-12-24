import {
  type V2,
  type V3,
  type M4,
  add,
  sub,
  mul,
  dot,
  cross,
  len,
  dist,
  norm,
  mix,
  lerp,
  clamp,
  fromFrame,
  xf,
  DEG,
  TAU,
  rotateAround,
} from './math.ts';
import { Mesh, Builder, GrowF, remapVerts, triangulate } from './mesh.ts';
import { Curve, toCurve, smooth2, type CPt } from './curve.ts';
import { Shape, resampleLoop, area2 } from './shape2d.ts';
import { manifoldReady, mf } from './wasm.ts';

/** Grade (nu x nv) de pontos -> quads. Normal = dU x dV. st em metros. */
export function gridSurface(
  nu: number,
  nv: number,
  fn: (i: number, j: number) => V3,
  o: { wrapU?: boolean; wrapV?: boolean; group?: string; flip?: boolean; st?: (i: number, j: number) => V2; weldPoles?: boolean } = {},
): Mesh {
  const pu = o.wrapU ? nu : nu + 1,
    pv = o.wrapV ? nv : nv + 1,
    P = new Float32Array(pu * pv * 3);
  let k = 0;
  for (let j = 0; j < pv; j++)
    for (let i = 0; i < pu; i++) {
      const p = fn(i, j);
      P[k++] = p[0];
      P[k++] = p[1];
      P[k++] = p[2];
    }
  const nF = nu * nv,
    S = new Uint32Array(nF + 1),
    C = new Uint32Array(nF * 4),
    st = new Float32Array(nF * 8),
    id = (i: number, j: number) => (i % pu) + pu * (j % pv);
  let sf = o.st;
  if (!sf) {
    // comprimentos acumulados
    const U = new Float32Array((nu + 1) * (nv + 1)),
      V = new Float32Array((nu + 1) * (nv + 1)),
      at = (i: number, j: number) => id(i, j) * 3,
      d = (a: number, b: number) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = i + (nu + 1) * j;
        if (i) U[q] = U[q - 1] + d(at(i, j), at(i - 1, j));
        if (j) V[q] = V[q - nu - 1] + d(at(i, j), at(i, j - 1));
      }
    // U em cada linha é centrado para o padrão não entortar onde o raio muda
    for (let j = 0; j <= nv; j++) {
      const m = U[nu + (nu + 1) * j] / 2;
      for (let i = 0; i <= nu; i++) U[i + (nu + 1) * j] -= m;
    }
    sf = (i, j) => [U[i + (nu + 1) * j], V[i + (nu + 1) * j]];
  }
  let f = 0;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++, f++) {
      const q: [number, number][] = o.flip
        ? [
            [i, j],
            [i, j + 1],
            [i + 1, j + 1],
            [i + 1, j],
          ]
        : [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ];
      for (let c = 0; c < 4; c++) {
        C[4 * f + c] = id(q[c][0], q[c][1]);
        const s = sf(q[c][0], q[c][1]);
        st[8 * f + 2 * c] = s[0];
        st[8 * f + 2 * c + 1] = s[1];
      }
      S[f + 1] = 4 * f + 4;
    }
  let m = new Mesh(P, S, C);
  m.st = st;
  if (o.group) m = m.group(o.group);
  return m;
}
/** funde vértices de linhas inteiras que colapsaram num ponto (polos) */
export function weldRows(m: Mesh, eps = 1e-7): Mesh {
  const map = new Int32Array(m.nV),
    key = new Map<string, number>();
  let ch = false;
  for (let i = 0; i < m.nV; i++) {
    const k = Math.round(m.P[3 * i] / eps) + '_' + Math.round(m.P[3 * i + 1] / eps) + '_' + Math.round(m.P[3 * i + 2] / eps),
      h = key.get(k);
    if (h === undefined) {
      key.set(k, i);
      map[i] = i;
    } else {
      map[i] = h;
      ch = true;
    }
  }
  return ch ? remapVerts(m, map) : m;
}

/** Tampa para um laço de vértices já existentes na malha: 'flat' (n-gon), 'fan', 'grid' (anéis) ou 'round' (cúpula). */
export function capLoop(b: Builder, loop: number[], dir: V3, kind: 'flat' | 'round' | 'fan', group: number, rings = 4, height?: number) {
  const n = loop.length,
    P = loop.map((v) => b.pos(v));
  let c: V3 = [0, 0, 0];
  for (const p of P) c = add(c, p);
  c = mul(c, 1 / n);
  const st = (p: V3): V2 => [p[0] + p[2], p[1]];
  const face = (l: number[]) =>
    b.face(
      l,
      group,
      null,
      l.flatMap((v) => st(b.pos(v))),
    );
  if (kind === 'flat') {
    face(loop);
    return;
  }
  let r = 0;
  for (const p of P) r += dist(p, c);
  r /= n;
  const h = kind === 'fan' ? 0 : (height ?? r);
  let prev = loop;
  if (kind === 'round')
    for (let k = 1; k < rings; k++) {
      const a = (k / rings) * (Math.PI / 2),
        s = Math.cos(a),
        z = Math.sin(a) * h,
        cur = loop.map((v, i) => b.copy(v, add(add(c, mul(sub(P[i], c), s)), mul(dir, z))));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        face([prev[i], prev[j], cur[j], cur[i]]);
      }
      prev = cur;
    }
  const t = b.mix(
    loop,
    loop.map(() => 1 / n),
    add(c, mul(dir, h)),
  );
  for (let i = 0; i < n; i++) face([prev[i], prev[(i + 1) % n], t]);
}

export interface SweepOpts {
  segments?: number;
  steps?: number;
  scale?: number | ((t: number) => number | V2);
  twist?: number | ((t: number) => number);
  radius?: number | ((t: number) => number);
  caps?: 'flat' | 'round' | 'none';
  up?: V3;
  closed?: boolean;
  smooth?: number;
  capRings?: number;
}
/** Varre um perfil 2D ao longo de uma curva. Perfil: Shape, lista [[x,y],...] ou função t => lista. X do perfil = normal, Y = binormal. */
export function sweep(path: Curve | CPt[], profile: Shape | V2[] | ((t: number) => V2[]), o: SweepOpts = {}): Mesh {
  const c = toCurve(path, { closed: o.closed }),
    steps = o.steps ?? Math.max(2, Math.min(400, c.kind === 'linear' ? c.segs : Math.ceil(c.segs * 6)));
  const ts = c.kind === 'linear' && !o.steps ? linearTs(c) : c.adaptive(steps),
    F = c.frames(ts, o.up),
    pf = typeof profile === 'function' ? profile : null;
  const base = pf ? pf(0) : Shape.of(profile as any).outer;
  let nS = base.length;
  if (nS < 3) throw new Error('sweep(): o perfil precisa de 3 pontos ou mais.');
  const sc = (t: number): V2 => {
    let s: V2 = [1, 1];
    if (typeof o.scale === 'function') {
      const r = o.scale(t);
      s = typeof r === 'number' ? [r, r] : r;
    } else if (o.scale !== undefined) s = [o.scale, o.scale];
    return s;
  };
  const rings = ts.map((t, i) => {
    const f = F[i],
      tw = typeof o.twist === 'function' ? o.twist(t) * DEG : (o.twist ?? 0) * t * DEG,
      ct = Math.cos(tw),
      stw = Math.sin(tw),
      s = sc(t),
      rr = c.hasRadius ? f.r : 1,
      L = pf ? pf(t) : base;
    let mit = 1,
      md: V3 = [0, 0, 0];
    if (c.kind === 'linear' && i > 0 && i < ts.length - 1) {
      const a = norm(sub(c.at(ts[i]), c.at(ts[i - 1]))),
        b2 = norm(sub(c.at(ts[i + 1]), c.at(ts[i]))),
        h = Math.sqrt(Math.max(0.1, (1 + dot(a, b2)) / 2));
      mit = 1 / h;
      md = norm(sub(b2, a));
    }
    return L.map((q) => {
      const x = (q[0] * ct - q[1] * stw) * s[0] * rr,
        y = (q[0] * stw + q[1] * ct) * s[1] * rr;
      let v = add(mul(f.n, x), mul(f.b, y));
      if (mit > 1.0001) v = add(v, mul(md, dot(v, md) * (mit - 1)));
      return add(f.p, v);
    });
  });
  const closed = c.closed,
    nv = closed ? rings.length - 1 : rings.length - 1;
  let m = gridSurface(nS, nv, (i, j) => rings[j][i % nS], { wrapU: true, wrapV: closed, group: 'side' });
  if (!closed && o.caps !== 'none') {
    const b = new Builder(m);
    for (let f = 0; f < m.nF; f++) b.keep(f);
    const g0 = b.gid('start'),
      g1 = b.gid('end'),
      kind = o.caps ?? 'flat',
      lo = Array.from({ length: nS }, (_, i) => nS - 1 - i),
      hi = Array.from({ length: nS }, (_, i) => nv * nS + i),
      rg = o.capRings ?? 5;
    capLoop(b, lo, mul(F[0].t, -1), kind, g0, rg);
    capLoop(b, hi, F[F.length - 1].t, kind, g1, rg);
    m = b.build();
  }
  m = weldRows(m);
  m.smooth = o.smooth ?? 40;
  return m;
}
function linearTs(c: Curve): number[] {
  const n = c.segs,
    o: number[] = [],
    P = c.pts;
  let L = 0;
  const d: number[] = [0];
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length];
    L += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    d.push(L);
  }
  for (const x of d) o.push(x / (L || 1));
  return o;
}

/** Tubo ao longo de uma curva; raio constante, por ponto ([x,y,z,r]) ou por função. */
export function tube(
  path: Curve | CPt[],
  o: {
    radius?: number | ((t: number) => number);
    segments?: number;
    steps?: number;
    caps?: 'flat' | 'round' | 'none';
    closed?: boolean;
    flat?: number;
    twist?: number;
    smooth?: number;
  } = {},
): Mesh {
  const c = toCurve(path, { closed: o.closed }),
    n = o.segments ?? 16,
    r = o.radius ?? (c.hasRadius ? 1 : 0.05),
    fl = o.flat ?? 1;
  const L = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU), Math.sin((i / n) * TAU) * fl] as V2);
  return sweep(c, L, {
    steps: o.steps,
    scale: typeof r === 'function' ? r : r,
    caps: o.caps ?? 'round',
    twist: o.twist,
    smooth: o.smooth ?? 60,
  });
}

export interface LatheOpts {
  segments?: number;
  angle?: number;
  start?: number;
  smooth?: boolean | number;
  closed?: boolean;
  thickness?: number;
  autosmooth?: number;
  steps?: number;
  /** perfil aberto visto por dentro: interior de cano, de lente, de copo */ inside?: boolean;
}
/** Torno: gira o perfil [[raio, y], ...] em torno de Y. `smooth: true` arredonda o perfil (ponto repetido = quina). `thickness` cria parede. */
export function lathe(profile: V2[] | Shape, o: LatheOpts = {}): Mesh {
  let L = profile instanceof Shape ? profile.outer : profile.map((p) => [Math.max(0, p[0]), p[1]] as V2),
    closed = o.closed ?? profile instanceof Shape;
  if (L.length < 2) throw new Error('lathe(): perfil com pelo menos 2 pontos.');
  if (o.smooth) L = smooth2(L, o.steps ?? (typeof o.smooth === 'number' ? o.smooth : 6), closed).map((p) => [Math.max(0, p[0]), p[1]]);
  if (o.thickness) {
    L = thicken(L, o.thickness);
    closed = true;
  }
  const seg = o.segments ?? 64,
    ang = o.angle ?? 360,
    full = Math.abs(ang) >= 359.999,
    st = (o.start ?? 0) * DEG,
    n = L.length;
  // orientação: para fora = normal com raio positivo; perfil subindo (y cresce) com dU=ângulo
  let sgn = 0;
  if (closed) sgn = area2(L) > 0 ? 1 : -1;
  else {
    let a = 0;
    for (let i = 0; i < n - 1; i++) a += (L[i + 1][1] - L[i][1]) * (L[i][0] + L[i + 1][0]);
    sgn = a >= 0 ? 1 : -1;
    if (Math.abs(a) < 1e-9) sgn = L[n - 1][0] >= L[0][0] ? -1 : 1;
    if (o.inside) sgn = -sgn;
  }
  // ângulo cresce de +Z para +X (anti-horário visto de cima): dU x dV aponta para fora quando y cresce
  let m = gridSurface(
    seg,
    closed ? n : n - 1,
    (i, j) => {
      const a = st + (i / seg) * ang * DEG,
        p = L[j % n];
      return [Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]];
    },
    { wrapU: full, wrapV: closed, flip: sgn < 0, group: 'side' },
  );
  m = weldRows(m);
  m.smooth = o.autosmooth ?? 40;
  if (!full && closed) {
    const b = new Builder(m);
    for (let f = 0; f < m.nF; f++) b.keep(f);
    const pt = (a: number, p: V2): V3 => [Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]];
    for (const [a, rev] of [
      [st, sgn < 0],
      [st + ang * DEG, sgn > 0],
    ] as [number, boolean][]) {
      const v = L.map((p) => {
        const q = pt(a, p);
        return b.vert(q[0], q[1], q[2]);
      });
      if (rev) v.reverse();
      b.face(v, b.gid('cut'));
    }
    m = weldRows(b.build());
    m.smooth = o.autosmooth ?? 40;
  }
  return m;
}
/** parede interna paralela ao perfil aberto */
function thicken(L: V2[], t: number): V2[] {
  const n = L.length,
    N: V2[] = [];
  const nr = (a: V2, b: V2): V2 => {
    const d = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(d[0], d[1]) || 1;
    return [-d[1] / l, d[0] / l];
  };
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? nr(L[i - 1], L[i]) : nr(L[0], L[1]),
      b = i < n - 1 ? nr(L[i], L[i + 1]) : a;
    let x = a[0] + b[0],
      y = a[1] + b[1];
    const l = Math.hypot(x, y) || 1;
    x /= l;
    y /= l;
    const c = Math.max(0.4, x * a[0] + y * a[1]);
    N.push([x / c, y / c]);
  }
  const inner = L.map(
    (p, i) => (p[0] < 1e-9 ? [0, p[1] + Math.sign(N[i][1] || 1) * t] : [Math.max(0, p[0] + N[i][0] * t), p[1] + N[i][1] * t]) as V2,
  );
  return [...L, ...inner.reverse()];
}

export interface Section {
  p?: V3;
  at?: V3;
  w?: number;
  d?: number;
  h?: number;
  r?: number;
  n?: number;
  rot?: V3 | number;
  shape?: V2[] | Shape;
  dir?: V3;
  off?: V2;
}
/** Loft: superfície suave por seções. Cada seção: {p:[x,y,z], w: largura, d: profundidade, n: expoente (2 elipse, 4 caixa arredondada), shape?, rot?} ou uma lista de pontos 3D.
 *  As seções ficam perpendiculares à espinha (ou a `dir`). Entre elas a forma é interpolada com Catmull-Rom. */
export function loft(
  sections: (Section | V3[])[],
  o: {
    segments?: number;
    steps?: number;
    caps?: 'flat' | 'round' | 'none';
    closed?: boolean;
    up?: V3;
    axis?: 'path' | 'x' | 'y' | 'z';
    smooth?: number;
    linear?: boolean;
    capHeight?: number;
    capRings?: number;
  } = {},
): Mesh {
  if (sections.length < 2) throw new Error('loft(): são necessárias pelo menos 2 seções.');
  const seg = o.segments ?? 32,
    steps = o.linear ? 1 : (o.steps ?? 6),
    raw = Array.isArray(sections[0]);
  let loops: V3[][], centers: V3[], dirs: V3[];
  if (raw) {
    const n = Math.max(...(sections as V3[][]).map((s) => s.length));
    loops = (sections as V3[][]).map((s) => (s.length === n ? s : resample3(s, n)));
    centers = loops.map((l) =>
      mul(
        l.reduce((a, b) => add(a, b), [0, 0, 0] as V3),
        1 / l.length,
      ),
    );
    dirs = loops.map((l) => loopNormal(l));
  } else {
    const sc = sections as Section[];
    centers = sc.map((s) => (s.p ?? s.at)!);
    if (centers.some((c) => !c)) throw new Error('loft(): toda seção precisa de p:[x,y,z].');
    const ax: V3 | null = o.axis === 'x' ? [1, 0, 0] : o.axis === 'y' ? [0, 1, 0] : o.axis === 'z' ? [0, 0, 1] : null,
      crv = new Curve(centers, { closed: o.closed });
    const n = centers.length;
    dirs = sc.map((s, i) => {
      if (s.dir) return norm(s.dir);
      if (ax) return ax;
      const a = centers[Math.max(0, i - 1)],
        b = centers[Math.min(n - 1, i + 1)];
      let d = norm(sub(b, a));
      if (i > 0 && i < n - 1) {
        const d1 = norm(sub(centers[i], a)),
          d2 = norm(sub(b, centers[i]));
        d = norm(add(d1, d2));
      }
      return len(d) < 0.5 ? crv.tangent(i / (n - 1)) : d;
    });
    let up = o.up;
    if (!up) up = Math.abs(dirs[0][1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
    let v = norm(sub(up, mul(dirs[0], dot(up, dirs[0]))));
    loops = sc.map((s, i) => {
      const t = dirs[i];
      let y = sub(o.up || ax ? up! : v, mul(t, dot(o.up || ax ? up! : v, t)));
      if (len(y) < 1e-4) y = sub(v, mul(t, dot(v, t)));
      y = norm(y);
      v = y;
      const x = cross(y, t);
      const L: V2[] = s.shape
        ? resampleLoop(Shape.of(s.shape as any).outer, seg)
        : superLoop((s.w ?? (s.r ?? 0.1) * 2) / 2, (s.d ?? s.h ?? (s.r !== undefined ? s.r * 2 : s.w) ?? 0.2) / 2, s.n ?? 2, seg);
      const m: M4 = fromFrame(x, y, t, centers[i]);
      return L.map((q) => {
        let p: V3 = [q[0] + (s.off?.[0] ?? 0), q[1] + (s.off?.[1] ?? 0), 0];
        if (typeof s.rot === 'number') p = rotateAround(p, [0, 0, 1], s.rot * DEG);
        else if (s.rot) {
          p = rotateAround(p, [1, 0, 0], s.rot[0] * DEG);
          p = rotateAround(p, [0, 1, 0], s.rot[1] * DEG);
          p = rotateAround(p, [0, 0, 1], s.rot[2] * DEG);
        }
        return xf(m, p);
      });
    });
  }
  const nS = loops[0].length,
    n = loops.length,
    closed = !!o.closed,
    segs = closed ? n : n - 1,
    rows: V3[][] = [],
    g = (i: number) => (closed ? loops[((i % n) + n) % n] : loops[clamp(i, 0, n - 1)]);
  const param = (i: number) => (closed ? centers[((i % n) + n) % n] : centers[clamp(i, 0, n - 1)]);
  for (let s = 0; s < segs; s++) {
    const A = g(s - 1),
      B = g(s),
      C = g(s + 1),
      D = g(s + 2),
      d1 = Math.max(1e-6, dist(param(s), param(s + 1))),
      d0 = s > 0 || closed ? Math.max(1e-6, dist(param(s - 1), param(s))) : d1,
      d2 = s < segs - 1 || closed ? Math.max(1e-6, dist(param(s + 1), param(s + 2))) : d1;
    for (let k = 0; k < steps; k++) {
      const u = k / steps,
        h00 = 2 * u ** 3 - 3 * u * u + 1,
        h10 = u ** 3 - 2 * u * u + u,
        h01 = -2 * u ** 3 + 3 * u * u,
        h11 = u ** 3 - u * u;
      rows.push(
        B.map((b, i) => {
          const r: V3 = [0, 0, 0];
          for (let q = 0; q < 3; q++) {
            const m1 = ((((b[q] - A[i][q]) / d0) * d1 + ((C[i][q] - b[q]) / d1) * d0) / (d0 + d1)) * d1,
              m2 = ((((C[i][q] - b[q]) / d1) * d2 + ((D[i][q] - C[i][q]) / d2) * d1) / (d1 + d2)) * d1;
            r[q] = h00 * b[q] + h10 * m1 + h01 * C[i][q] + h11 * m2;
          }
          return r;
        }),
      );
    }
  }
  if (!closed) rows.push(loops[n - 1]);
  let m = gridSurface(nS, closed ? rows.length : rows.length - 1, (i, j) => rows[j % rows.length][i % nS], {
    wrapU: true,
    wrapV: closed,
    group: 'side',
  });
  if (!closed && (o.caps ?? 'flat') !== 'none') {
    const b = new Builder(m);
    for (let f = 0; f < m.nF; f++) b.keep(f);
    const R = rows.length - 1,
      kind = (o.caps ?? 'flat') as 'flat' | 'round',
      rg = o.capRings ?? 5;
    const d0 = norm(sub(centers[0], centers[1])),
      d1 = norm(sub(centers[n - 1], centers[n - 2]));
    capLoop(
      b,
      Array.from({ length: nS }, (_, i) => nS - 1 - i),
      kind === 'round' ? mul(dirs[0], dot(dirs[0], d0) >= 0 ? 1 : -1) : d0,
      kind,
      b.gid('start'),
      rg,
      o.capHeight,
    );
    capLoop(
      b,
      Array.from({ length: nS }, (_, i) => R * nS + i),
      kind === 'round' ? mul(dirs[n - 1], dot(dirs[n - 1], d1) >= 0 ? 1 : -1) : d1,
      kind,
      b.gid('end'),
      rg,
      o.capHeight,
    );
    m = b.build();
  }
  m = weldRows(m);
  if (m.nF && closedVolumeSign(m) < 0) {
    const C = m.C.slice(),
      S = m.S,
      st = m.st!.slice();
    for (let f = 0; f < m.nF; f++)
      for (let i = S[f], j = S[f + 1] - 1; i < j; i++, j--) {
        [C[i], C[j]] = [C[j], C[i]];
        [st[2 * i], st[2 * j]] = [st[2 * j], st[2 * i]];
        [st[2 * i + 1], st[2 * j + 1]] = [st[2 * j + 1], st[2 * i + 1]];
      }
    m = m.share({ C, st });
  }
  m.smooth = o.smooth ?? 50;
  return m;
}
function closedVolumeSign(m: Mesh) {
  const c = m.bounds().center,
    P = m.P;
  let v = 0;
  for (let f = 0; f < m.nF; f++) {
    const q = (i: number): V3 => [P[3 * i] - c[0], P[3 * i + 1] - c[1], P[3 * i + 2] - c[2]],
      a = q(m.C[m.S[f]]);
    for (let k = m.S[f] + 1; k < m.S[f + 1] - 1; k++) v += dot(a, cross(q(m.C[k]), q(m.C[k + 1])));
  }
  return v;
}
export const superLoop = (rx: number, ry: number, e: number, n: number): V2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU,
      c = Math.cos(a),
      s = Math.sin(a),
      q = 2 / e;
    return [Math.sign(c) * Math.abs(c) ** q * rx, Math.sign(s) * Math.abs(s) ** q * ry] as V2;
  });
function resample3(l: V3[], n: number): V3[] {
  const c = new Curve(l as any, { closed: true, kind: 'linear' });
  return c.points(n);
}
function loopNormal(l: V3[]): V3 {
  let n: V3 = [0, 0, 0];
  for (let i = 1; i < l.length - 1; i++) n = add(n, cross(sub(l[i], l[0]), sub(l[i + 1], l[0])));
  return norm(n);
}

export interface ExtrudeShapeOpts {
  bevel?: number;
  bevelSegments?: number;
  bevelBottom?: boolean;
  bevelTop?: boolean;
  steps?: number;
  twist?: number;
  taper?: number | ((t: number) => number);
  axis?: 'y' | 'z' | 'x';
  smooth?: number;
}
/** Extruda uma forma 2D (com furos). Padrão: forma no plano XY, profundidade em Z centrada. axis:'y' deita a forma no chão (X,Z) e sobe em Y. */
export function extrudeShape(shape: Shape | V2[], depth = 0.1, o: ExtrudeShapeOpts = {}): Mesh {
  const s = Shape.of(shape as any),
    bv = Math.min(o.bevel ?? 0, depth / 2),
    bs = bv > 0 ? (o.bevelSegments ?? 3) : 0,
    st = Math.max(1, o.steps ?? (o.twist ? Math.ceil(Math.abs(o.twist) / 8) : 1)),
    b = new Builder();
  b.st = new GrowF();
  const top = b.gid('top'),
    bot = b.gid('bottom'),
    side = b.gid('side'),
    bev = b.gid('bevel');
  const off = (l: V2[], d: number): V2[] => {
    if (!d) return l;
    const n = l.length;
    return l.map((p, i) => {
      const a = l[(i + n - 1) % n],
        c = l[(i + 1) % n];
      let e1: V2 = [p[0] - a[0], p[1] - a[1]],
        e2: V2 = [c[0] - p[0], c[1] - p[1]];
      const l1 = Math.hypot(...e1) || 1,
        l2 = Math.hypot(...e2) || 1;
      const n1: V2 = [-e1[1] / l1, e1[0] / l1],
        n2: V2 = [-e2[1] / l2, e2[0] / l2],
        q = 1 + n1[0] * n2[0] + n1[1] * n2[1],
        k = d / Math.max(0.35, q);
      return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
    });
  };
  // recuo ponto a ponto só serve se nenhuma aresta vira do avesso e a área bate com a do recuo exato
  const area = (L: V2[][]) =>
    L.reduce((t, l) => t + l.reduce((q, p, i) => q + p[0] * l[(i + 1) % l.length][1] - p[1] * l[(i + 1) % l.length][0], 0) / 2, 0);
  let clean = true;
  if (bs) {
    const L = s.loops.map((l) => off(l, bv));
    clean = s.loops.every((l, k) =>
      l.every((p, i) => {
        const j = (i + 1) % l.length,
          q = L[k];
        return (l[j][0] - p[0]) * (q[j][0] - q[i][0]) + (l[j][1] - p[1]) * (q[j][1] - q[i][1]) > 0;
      }),
    );
    if (clean && manifoldReady()) {
      const a = area(L),
        x = area(s.offset(-bv, 'miter').loops);
      clean = Math.abs(a - x) < Math.max(x, 1e-12) * 0.02;
    }
    if (!manifoldReady()) clean = true;
  }
  // camadas: [z, recuo, grupo da faixa até a próxima]
  const layers: [number, number, number][] = [],
    z0 = -depth / 2,
    z1 = depth / 2,
    bb = o.bevelBottom !== false,
    bt = o.bevelTop !== false;
  if (bs && bb && clean)
    for (let i = 0; i < bs; i++) {
      const a = (i / bs) * (Math.PI / 2);
      layers.push([z0 + bv * (1 - Math.cos(a)), bv * (1 - Math.sin(a)), bev]);
    }
  const a0 = bs && bb ? z0 + bv : z0,
    a1 = bs && bt ? z1 - bv : z1;
  for (let i = 0; i <= st; i++) layers.push([lerp(a0, a1, i / st), 0, i < st ? side : bs && bt ? bev : side]);
  if (bs && bt && clean)
    for (let i = 1; i <= bs; i++) {
      const a = (i / bs) * (Math.PI / 2);
      layers.push([z1 - bv + bv * Math.sin(a), bv * (1 - Math.cos(a)), bev]);
    }
  const xform = (p: V2, z: number): V3 => {
    const t = (z - z0) / (depth || 1),
      k = typeof o.taper === 'function' ? o.taper(t) : 1 + ((o.taper ?? 1) - 1) * t,
      a = (o.twist ?? 0) * t * DEG,
      c = Math.cos(a),
      sn = Math.sin(a),
      x = (p[0] * c - p[1] * sn) * k,
      y = (p[0] * sn + p[1] * c) * k;
    return o.axis === 'y' ? [x, z - z0, -y] : o.axis === 'x' ? [z, y, -x] : [x, y, z];
  };
  const rings: number[][][] = [];
  for (const l of s.loops) {
    const R = layers.map(([z, d]) =>
        off(l, d).map((p) => {
          const q = xform(p, z);
          return b.vert(q[0], q[1], q[2]);
        }),
      ),
      n = l.length,
      per = [0];
    for (let i = 0; i < n; i++) per.push(per[i] + Math.hypot(l[(i + 1) % n][0] - l[i][0], l[(i + 1) % n][1] - l[i][1]));
    for (let k = 0; k < layers.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        b.face([R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]], layers[k][2], null, [
          per[i],
          layers[k][0],
          per[i + 1],
          layers[k][0],
          per[i + 1],
          layers[k + 1][0],
          per[i],
          layers[k + 1][0],
        ]);
      }
    rings.push(R);
  }
  // chanfro por faixas: recuos exatos do contorno, triangulados entre um e outro. Aguenta pontas finas e recortes que se fecham.
  if (!clean) {
    const id = new Map<string, number>();
    rings.forEach((R, k) =>
      s.loops[k].forEach((p, i) => (id.set(`0|${p[0]}|${p[1]}`, R[0][i]), id.set(`1|${p[0]}|${p[1]}`, R[layers.length - 1][i]))),
    );
    for (const [t, use] of [
      [0, bb],
      [1, bt],
    ] as [number, boolean][]) {
      const V = (p: V2, z: number, first: boolean) => {
          const k = `${first ? t : `${t}~${z}`}|${p[0]}|${p[1]}`;
          let v = id.get(k);
          if (v === undefined) {
            const q = xform(p, z);
            id.set(k, (v = b.vert(q[0], q[1], q[2])));
          }
          return v;
        },
        emit = (L: V2[][], z: number[], first: boolean[], g: number) => {
          const P = L.flat(),
            at = L.flatMap((l, k) => l.map(() => k));
          if (!P.length) return;
          for (const q of mf().triangulate(L as any) as any[]) {
            const v = t ? [q[0], q[1], q[2]] : [q[2], q[1], q[0]],
              w = v.map((i) => V(P[i], z[at[i]], first[at[i]]));
            if (w[0] !== w[1] && w[1] !== w[2] && w[2] !== w[0])
              b.face(
                w,
                g,
                null,
                v.flatMap((i) => P[i]),
              );
          }
        };
      let A: V2[][] = s.loops,
        za = t ? a1 : a0;
      const n0 = za;
      if (use)
        for (let i = 1; i <= bs; i++) {
          const a = (i / bs) * (Math.PI / 2),
            B = s.offset(-bv * (1 - Math.cos(a)), 'miter').loops.filter((l) => l.length > 2),
            zb = t ? z1 - bv + bv * Math.sin(a) : z0 + bv - bv * Math.sin(a);
          emit(
            [...A, ...B.map((l) => l.slice().reverse())],
            [...A.map(() => za), ...B.map(() => zb)],
            [...A.map(() => za === n0), ...B.map(() => false)],
            bev,
          );
          A = B;
          za = zb;
        }
      emit(
        A,
        A.map(() => za),
        A.map(() => za === n0),
        t ? top : bot,
      );
    }
    const m = b.build();
    m.smooth = o.smooth ?? 35;
    return m;
  }
  // triangula pelo contorno original: o chanfro pode cruzar pontinhos vizinhos e confundir a triangulação
  const tris = s.loops.length > 1 ? (mf().triangulate(s.loops as any) as any[]) : [];
  for (const [k, g, rev] of [
    [0, bot, true],
    [layers.length - 1, top, false],
  ] as [number, number, boolean][]) {
    const flat = s.loops.map((l) => off(l, layers[k][1])),
      ids = rings.flatMap((R) => R[k]),
      pts = flat.flat();
    if (s.loops.length === 1) {
      const v = rev ? ids.slice().reverse() : ids,
        q = rev ? pts.slice().reverse() : pts;
      b.face(v, g, null, q.flat());
    } else
      for (const t of tris) {
        const v = rev ? [t[2], t[1], t[0]] : [t[0], t[1], t[2]];
        b.face(
          v.map((i) => ids[i]),
          g,
          null,
          v.flatMap((i) => pts[i]),
        );
      }
  }
  const m = b.build();
  m.smooth = o.smooth ?? 35;
  return m;
}
/** Preenche uma forma 2D como lâmina plana (uma face só, ou triângulos se tiver furos), no plano XY. */
export function fillShape(shape: Shape | V2[]): Mesh {
  const s = Shape.of(shape as any);
  if (s.loops.length === 1) {
    const m = Mesh.from(
      s.loops[0].map((p) => [p[0], p[1], 0] as V3),
      [s.loops[0].map((_, i) => i)],
    );
    m.st = Float32Array.from(s.loops[0].flat());
    return m;
  }
  const p = s.loops.flat(),
    m = Mesh.from(
      p.map((q) => [q[0], q[1], 0] as V3),
      (mf().triangulate(s.loops as any) as any[]).map((t) => [t[0], t[1], t[2]]),
    );
  m.st = Float32Array.from(Array.from(m.C).flatMap((i) => p[i]));
  return m;
}
export { triangulate, mix };
