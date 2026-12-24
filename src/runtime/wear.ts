/** Roupas: recortadas sobre a malha justa do corpo, folgadas em repouso e soltas pelo simulador de tecido. */
import { type V3, add, clamp, cross, dot, lerp, mad, mul, norm, sub } from '../kernel/math.ts';
import type { Mesh, VertInfo } from '../kernel/mesh.ts';
import { boundaryLoops, clip, displace, extend, fillHoles, keepFaces, region, solidify, subdivide, warp } from '../kernel/ops.ts';
import { cloth } from '../kernel/cloth.ts';
import type { Human } from '../kernel/human.ts';
import { gridSurface } from '../kernel/surface.ts';
import { cylinder } from '../kernel/prims.ts';
import { instance } from '../kernel/bvh.ts';

type Fld = (v: VertInfo) => number;
export interface Cut {
  /** comprimento da manga: 0 regata, 0.45 curta, 1.92 longa */ sleeve?: number;
  /** barra abaixo do quadril, em metros (negativo = acima) */ hem?: number;
  neck?: 'crew' | 'v' | 'scoop' | 'turtle' | 'collar';
  /** profundidade do decote em V ou redondo, em metros */ depth?: number;
  /** 0 colada, 0.5 reta, 1 larga */ fit?: number;
  /** pernas: 0.55 bermuda, 1.95 comprida */ leg?: number;
  /** boca da perna, raio em metros */ cuff?: number;
  /** abertura da saia, em metros por metro */ flare?: number;
  stiff?: number;
  /** punhos e barra franzidos */ rib?: boolean;
  thick?: number;
}
const at = (m: Mesh, k: string, i: number) => m.attrs[k].data[i];
/** a mesma malha com os pontos de antes da pose */
const resting = (m: Mesh): Mesh => {
  const P = new Float32Array(m.nV * 3);
  for (let i = 0; i < m.nV; i++) {
    P[3 * i] = at(m, 'rx', i);
    P[3 * i + 1] = at(m, 'ry', i);
    P[3 * i + 2] = at(m, 'rz', i);
  }
  return m.share({ P });
};
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** quanto afastar cada ponto do corpo para a peça cair reta em vez de colar na cintura */
function tubeFit(
  rest: Mesh,
  h: Human,
  fit: number,
  o: { leg?: number; cuff?: number; sleeve?: number },
): { d: Float32Array; radial: Float32Array } {
  const n = rest.nV,
    R = h.rest,
    out = new Float32Array(n),
    rad = new Float32Array(n),
    s = h.height / 1.72,
    nA = 48,
    nY = 44,
    y0 = R.thigh_L[1] - 0.28 * s,
    y1 = R.neck[1],
    cz = (R.thigh_L[2] + R.chest[2]) / 2,
    T = new Float32Array(nA * nY),
    ang = (x: number, z: number) => ((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * nA,
    row = (y: number) => clamp(((y - y0) / (y1 - y0)) * (nY - 1), 0, nY - 1),
    get = (a: number, r: number) => {
      const i = Math.floor(a),
        j = Math.min(nY - 2, Math.floor(r)),
        u = a - i,
        v = r - j,
        g = (p: number, q: number) => T[(p % nA) + nA * q];
      return lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v);
    };
  // as medidas vêm do corpo inteiro, não só da parte que a peça cobre
  const full = resting(h.tights),
    P = full.P;
  for (let i = 0; i < full.nV; i++) {
    if (at(full, 'arm', i) > 0.03 || at(full, 'torso', i) > 0.72) continue;
    const x = P[3 * i],
      z = P[3 * i + 2] - cz,
      r = Math.hypot(x, z),
      a = ang(x, z),
      j = Math.round(row(P[3 * i + 1]));
    for (let q = -2; q <= 2; q++)
      for (let w = -1; w <= 1; w++) {
        const k = ((Math.round(a) + q + nA) % nA) + nA * clamp(j + w, 0, nY - 1);
        if (r > T[k]) T[k] = r;
      }
  }
  // o tecido desce reto a partir do ponto mais largo acima
  const top = Math.round(row(lerp(R.thigh_L[1], R.neck[1], 0.7)));
  for (let j = top - 1; j >= 0; j--) for (let a = 0; a < nA; a++) T[a + nA * j] = Math.max(T[a + nA * j], T[a + nA * (j + 1)] * 0.997);
  for (let it = 0; it < 3; it++) {
    const Q = T.slice();
    for (let j = 0; j < nY; j++)
      for (let a = 0; a < nA; a++)
        T[a + nA * j] = Q[a + nA * j] * 0.5 + 0.25 * (Q[((a + 1) % nA) + nA * j] + Q[((a + nA - 1) % nA) + nA * j]);
  }
  const limb = (p: V3, A: V3, B: V3, C: V3, t: number): number => {
    const [a, b, u] = t < 1 ? [A, B, t] : [B, C, t - 1],
      q = mad(a, sub(b, a), u);
    return Math.hypot(...sub(p, q));
  };
  for (let i = 0; i < n; i++) {
    const p = rest.p(i),
      x = p[0],
      z = p[2] - cz,
      arm = at(rest, 'arm', i),
      leg = at(rest, 'leg', i),
      sd = x >= 0 ? '_L' : '_R';
    let d = 0;
    const r = Math.hypot(x, z),
      env = at(rest, 'torso', i) > 0.72 ? 0 : get(ang(x, z), row(p[1])) - r;
    if (o.leg === undefined)
      d =
        lerp(0.002, 0.004 * s + Math.max(0, env) * Math.min(1, fit * 1.35) + Math.max(0, fit - 0.45) * 0.045 * s, clamp(fit * 2)) *
        (1 - smooth(0.02, 0.3, arm));
    if (o.leg === undefined) rad[i] = (1 - smooth(0.02, 0.25, arm)) * (1 - smooth(0.7, 0.8, at(rest, 'torso', i)));
    if (o.sleeve !== undefined && arm > 0.02) {
      const r0 = limb(p, R['upperarm' + sd], R['forearm' + sd], R['hand' + sd], arm),
        rt = Math.max(lerp(0.058, o.sleeve > 1 ? 0.036 : 0.044, clamp((arm - 0.3) / 1.6)) * s * (1 + (fit - 0.4) * 0.45), r0 + 0.005 * s);
      d += smooth(0.02, 0.4, arm) * lerp(0.0015, Math.max(0.003, rt - r0), clamp(fit * 1.8));
    }
    if (o.leg !== undefined && leg > 0.02) {
      const r0 = limb(p, R['thigh' + sd], R['shin' + sd], R['foot' + sd], leg),
        k = clamp((leg - 0.25) / 1.7),
        rt = lerp(0.092, o.cuff ?? 0.064, k ** 0.55) * s * (1 + (fit - 0.4) * 0.35);
      d = Math.max(d, smooth(0.1, 0.55, leg) * lerp(0.0015, Math.max(0.003, rt - r0), clamp(fit * 2)));
    }
    out[i] = Math.max(0.0012, d);
  }
  return { d: out, radial: rad };
}
/** aplica a folga: para os lados no tronco, pela normal nos braços e nas pernas */
function push(m: Mesh, h: Human, q: { d: Float32Array; radial: Float32Array }): Mesh {
  const cz = (h.rest.thigh_L[2] + h.rest.chest[2]) / 2;
  return warp(m, (v) => {
    const d = q.d[v.i],
      k = q.radial[v.i],
      l = Math.hypot(v.x, v.z - cz) || 1;
    const n = norm([lerp(v.nx, v.x / l, k), lerp(v.ny, 0, k), lerp(v.nz, (v.z - cz) / l, k)]);
    return [v.x + n[0] * d, v.y + n[1] * d, v.z + n[2] * d];
  });
}
/** leva para a pose um deslocamento feito em repouso, girando com a superfície */
function follow(posed: Mesh, rest: Mesh, moved: Mesh, k = 1): Mesh {
  const A = rest.vertNormals(),
    B = posed.vertNormals(),
    t = posed.topo,
    near = new Int32Array(posed.nV).fill(-1);
  const flat = new Float32Array(posed.nV).fill(-1);
  for (let e = 0; e < t.nE; e++)
    for (const [i, j] of [
      [t.ea[e], t.eb[e]],
      [t.eb[e], t.ea[e]],
    ]) {
      const v = sub(rest.p(j), rest.p(i)),
        l = Math.hypot(...v) || 1,
        q = 1 - Math.abs(v[0] * A[3 * i] + v[1] * A[3 * i + 1] + v[2] * A[3 * i + 2]) / l;
      if (q > flat[i]) ((flat[i] = q), (near[i] = j));
    }
  const frame = (m: Mesh, N: Float32Array, i: number): [V3, V3, V3] => {
    const n: V3 = [N[3 * i], N[3 * i + 1], N[3 * i + 2]],
      e = sub(m.p(near[i]), m.p(i)),
      a = norm(sub(e, mul(n, dot(e, n))));
    return [n, a, cross(n, a)];
  };
  const P = posed.P.slice();
  for (let i = 0; i < posed.nV; i++) {
    if (near[i] < 0) continue;
    const d = sub(moved.p(i), rest.p(i)),
      F = frame(rest, A, i),
      G = frame(posed, B, i);
    for (let j = 0; j < 3; j++) {
      const c = dot(d, F[j]) * k;
      for (let q = 0; q < 3; q++) P[3 * i + q] += G[j][q] * c;
    }
  }
  return posed.share({ P });
}

export interface Garment {
  mesh: Mesh;
  /** partes do corpo que a peça esconde */ hides: Fld;
}
const metres = (h: Human) => {
  const R = h.rest,
    len = (a: V3, b: V3) => Math.hypot(...sub(a, b));
  return {
    s: h.height / 1.72,
    upper: len(R.upperarm_L, R.forearm_L),
    fore: len(R.forearm_L, R.hand_L),
    thigh: len(R.thigh_L, R.shin_L),
    shin: len(R.shin_L, R.foot_L),
    hip: R.thigh_L[1],
  };
};
/** medidas da base do pescoço em repouso: meia largura, frente, nuca e altura do ombro */
function nape(h: Human) {
  const T = h.tights,
    s = h.height / 1.72,
    X = T.attrs.rx.data,
    Y = T.attrs.ry.data,
    Z = T.attrs.rz.data,
    yF = h.rest.clavicle_L[1] + 0.022 * s,
    yB = h.rest.neck[1] + 0.002 * s;
  let w = 0.06 * s,
    zf = h.rest.neck[2] + 0.085 * s,
    zb = h.rest.neck[2] - 0.04 * s,
    df = 1,
    db = 1;
  const top: [number, number, number][] = [];
  for (let i = 0; i < T.nV; i++) {
    if (T.attrs.arm.data[i] > 0.02) continue;
    const x = Math.abs(X[i]),
      y = Y[i];
    if (y > yB && y < yB + 0.03 * s) w = Math.max(w, Math.min(0.09 * s, x));
    if (y > yF) top.push([x, y, Z[i]]);
    if (x < 0.02 * s) {
      if (Z[i] > h.rest.neck[2] && Math.abs(y - yF) < df) ((df = Math.abs(y - yF)), (zf = Z[i]));
      if (Z[i] < h.rest.neck[2] && Math.abs(y - yB) < db) ((db = Math.abs(y - yB)), (zb = Z[i]));
    }
  }
  const crest = (x: number) =>
    top.filter((p) => Math.abs(p[0] - x) < 0.016 * s).reduce((a, p) => (p[1] > a[1] ? p : a), [x, yB, (zf + zb) / 2] as number[]);
  return { w, zf, zb, yF, yB, top: (x: number) => crest(x)[1], zm: crest(w + 0.014 * s)[2] };
}
const fine = new WeakMap<Mesh, Mesh>();
/** malha justa com uma divisão a mais: o corte das bordas sai redondo */
const dense = (m: Mesh): Mesh => {
  let r = fine.get(m);
  if (!r) fine.set(m, (r = subdivide(m, 1)));
  return r;
};
/** arredonda as bordas depois do corte, sem mexer no resto */
function trim(m: Mesh, it = 6): Mesh {
  const P = m.P.slice(),
    A = ['rx', 'ry', 'rz'].map((k) => m.attrs[k].data.slice());
  for (const L of boundaryLoops(m))
    for (let q = 0; q < it; q++) {
      const f = q % 2 ? -0.34 : 0.33,
        n = L.length;
      const go = (get: (v: number) => number, set: (v: number, x: number) => void) => {
        const V = L.map(get);
        for (let i = 0; i < n; i++) set(L[i], V[i] + f * ((V[(i + 1) % n] + V[(i + n - 1) % n]) / 2 - V[i]));
      };
      for (let k = 0; k < 3; k++) {
        go(
          (v) => P[3 * v + k],
          (v, x) => (P[3 * v + k] = x),
        );
        go(
          (v) => A[k][v],
          (v, x) => (A[k][v] = x),
        );
      }
    }
  return m.share({ P, attrs: { ...m.attrs, rx: { size: 1, data: A[0] }, ry: { size: 1, data: A[1] }, rz: { size: 1, data: A[2] } } });
}
const bare = new WeakMap<Mesh, Map<number, Mesh>>();
/** corpo sem a parte do braço além de `t`: a mão encostada no quadril não entra na roupa */
export function noHands(body: Mesh, t: number): Mesh {
  if (!body.attrs.arm) return body;
  let M = bare.get(body);
  if (!M) bare.set(body, (M = new Map()));
  let r = M.get(t);
  if (!r) M.set(t, (r = fillHoles(keepFaces(body, (f) => f.verts.every((v) => body.attrs.arm.data[v] < t)))));
  return r;
}
/** coordenadas do tecido em metros: em volta do corpo e ao comprido, para o fio e o tricô acompanharem a peça */
export function grain(m: Mesh, h: Human): Mesh {
  const R = h.rest,
    s = h.height / 1.72,
    st = new Float32Array(m.C.length * 2),
    A = m.attrs,
    cz = (R.thigh_L[2] + R.chest[2]) / 2,
    { upper } = metres(h),
    X = A.rx.data,
    Y = A.ry.data,
    Z = A.rz.data;
  const at2 = (P: V3, a: V3, b: V3, c: V3, t: number): V3 => sub(P, t < 1 ? mad(a, sub(b, a), t) : mad(b, sub(c, b), t - 1));
  for (let f = 0; f < m.nF; f++) {
    const i0 = m.S[f],
      i1 = m.S[f + 1];
    let arm = 0,
      leg = 0,
      x = 0;
    for (let c = i0; c < i1; c++) {
      arm += A.arm.data[m.C[c]] / (i1 - i0);
      leg += A.leg.data[m.C[c]] / (i1 - i0);
      x += X[m.C[c]];
    }
    const sd = x >= 0 ? '_L' : '_R';
    let first = 0;
    for (let c = i0; c < i1; c++) {
      const v = m.C[c],
        p: V3 = [X[v], Y[v], Z[v]];
      let a: number, r: number, y: number;
      if (arm > 0.12) {
        const t = A.arm.data[v],
          q = at2(p, R['upperarm' + sd], R['forearm' + sd], R['hand' + sd], t),
          ax = norm(sub(R['hand' + sd], R['upperarm' + sd])),
          u = norm(cross(ax, [0, 0, 1])),
          w = cross(ax, u);
        a = Math.atan2(dot(q, u), dot(q, w));
        r = 0.05 * s;
        y = -t * upper;
      } else if (leg > 0.3) {
        const q = at2(p, R['thigh' + sd], R['shin' + sd], R['foot' + sd], A.leg.data[v]);
        a = Math.atan2(q[0], q[2]);
        r = 0.078 * s;
        y = p[1];
      } else {
        a = Math.atan2(p[0], p[2] - cz);
        r = 0.155 * s;
        y = p[1];
      }
      if (c === i0) first = a;
      else if (a - first > Math.PI) a -= 2 * Math.PI;
      else if (first - a > Math.PI) a += 2 * Math.PI;
      st[2 * c] = a * r;
      st[2 * c + 1] = y;
    }
  }
  return m.share({ st });
}
/** camiseta, regata, blusa, suéter e camisa */
export function top(h: Human, body: Mesh, o: Cut = {}): Garment {
  const { s, upper, fore, hip } = metres(h),
    R = h.rest,
    fit = o.fit ?? 0.5,
    sleeve = o.sleeve ?? 0.45,
    hem = hip - (o.hem ?? 0.04) * s,
    nk = R.neck,
    kind = o.neck ?? 'crew',
    N = nape(h),
    dp = (o.depth ?? (kind === 'v' ? 0.1 : kind === 'scoop' ? 0.055 : 0)) * s,
    hw = N.w + (kind === 'collar' ? 0.006 : kind === 'scoop' ? 0.032 : 0.014) * s,
    yS = N.top(hw) - 0.002 * s,
    yF = N.yF + (kind === 'collar' ? 0.004 * s : 0) - dp,
    // a gola é uma curva vista de frente: uma na frente, outra na nuca, juntas no ombro
    neck: Fld = (v) => {
      const x = Math.abs(v.attr('rx')),
        y = v.attr('ry'),
        z = v.attr('rz');
      if (kind === 'turtle') return nk[1] + 0.052 * s - y - 0.02 * s * clamp((z - N.zb) / (N.zf - N.zb), 0, 1.3);
      const u = Math.min(1, x / hw),
        c = 1 - Math.sqrt(1 - u * u),
        front = kind === 'v' ? lerp(yF, yS, u) : lerp(yF, yS, c),
        L = lerp(lerp(N.yB, yS, c), front, smooth(N.zm - 0.022 * s, N.zm + 0.022 * s, z));
      // do pescoço para cima nada é coberto
      return Math.min(Math.max((L - y) * 0.8, x - hw), yS + 0.03 * s - y);
    },
    armAt = (v: VertInfo) => v.attr('arm'),
    arm: Fld = (v) => {
      const a = armAt(v);
      if (sleeve <= 0.12) {
        // sem manga: cava por fora do ombro
        return (0.055 * s - Math.max(0, Math.abs(v.attr('rx')) - R.upperarm_L[0] * 0.93)) * 0.9 - a * 0.12;
      }
      return sleeve <= 1 ? (sleeve - a) * upper : a < 1 ? (1 - a) * upper + (sleeve - 1) * fore : (sleeve - a) * fore;
    },
    low: Fld = (v) => (armAt(v) > 0.3 ? 1 : v.attr('ry') - hem),
    edge: Fld = (v) => Math.min(neck(v), arm(v), low(v));
  // a malha justa tem pernas: corta acima da virilha e segue dali para baixo num tubo reto
  let fork = 0;
  {
    const t = h.tights,
      z0 = (R.thigh_L[2] + R.chest[2]) / 2;
    for (let i = 0; i < t.nV; i++)
      if (Math.abs(at(t, 'rx', i)) < 0.022 * s && Math.abs(at(t, 'rz', i) - z0) < 0.035 * s && at(t, 'ry', i) < hip + 0.06 * s)
        fork = Math.max(fork, at(t, 'ry', i));
  }
  const cutY = Math.max(hem, fork + 0.05 * s),
    drop = cutY - hem;
  let m = trim(clip(dense(h.tights), (v) => Math.min(neck(v), arm(v), armAt(v) > 0.3 ? 1 : v.attr('ry') - cutY)));
  if (drop > 0.004) {
    const c: V3 = [0, 0, 0],
      L = m.selVerts((v) => v.attr('ry') < cutY + 0.008 && armAt(v) < 0.3);
    for (const v of L) for (let k = 0; k < 3; k++) c[k] += m.P[3 * v + k] / L.length;
    const cx = R.thigh_L[2],
      fl = o.flare ?? 0,
      out2 = (x: number, z: number, t: number): [number, number] => {
        const l = Math.hypot(x, z) || 1;
        return [(x / l) * fl * drop * t, (z / l) * fl * drop * t];
      };
    m = extend(m, {
      steps: Math.max(1, Math.ceil(drop / (0.019 * s))),
      edge: (v) => v.attr('ry') < cutY + 0.008 && armAt(v) < 0.3,
      to: (v, t) => {
        const [x, z] = out2(v.x - c[0], v.z - c[2], t);
        return [v.x + x, v.y - drop * t, v.z + z];
      },
      attrs: (v, t) => {
        const [x, z] = out2(v.attr('rx'), v.attr('rz') - cx, t);
        return { ry: v.attr('ry') - drop * t, rx: v.attr('rx') + x, rz: v.attr('rz') + z, leg: 0 };
      },
    });
  }
  const rest0 = resting(m),
    ft = tubeFit(rest0, h, fit, { sleeve }),
    d = ft.d;
  const band = o.rib ? 0.05 * s : 0;
  for (let i = 0; i < d.length; i++) {
    const v = { attr: (k: string) => at(m, k, i) } as VertInfo,
      n = neck(v);
    d[i] *= lerp(0.25, 1, smooth(-0.005, 0.05, n));
    if (kind === 'turtle' && n < 0.075 * s) d[i] = lerp(0.006, d[i], smooth(0.05, 0.075, n));
    if (band) d[i] *= lerp(0.25, 1, smooth(0, band * 1.6, Math.min(sleeve > 1 ? arm(v) : 1, low(v))));
  }
  const held = kind === 'turtle' ? 0.075 * s : 0.016 * s,
    Q = push(rest0, h, ft),
    P = displace(follow(m, rest0, Q, 0.8), 0.002);
  m = cloth(P, {
    collide: noHands(body, sleeve > 1 ? 1.9 : 1.15),
    // gola e punhos de manga comprida ficam onde estão; o resto cai
    pin: (v) => neck(v) < held || (sleeve > 1 && arm(v) < 0.016 * s),
    rest: Q,
    grow: 0.3,
    gap: 0.0022,
    ease: (v) => {
      const n = neck(v);
      // barra costurada: dobrada, não cede nem franze
      if (sleeve <= 1 && !band && arm(v) < 0.026 * s) return 0.975;
      return n < 0.02 ? 0.985 : band && Math.min(sleeve > 1 ? arm(v) : 1, low(v)) < band ? 0.96 : 1.015 + 0.03 * fit;
    },
    stiff: o.stiff ?? 0.3,
    friction: 0.55,
    time: 1.1,
  });
  m = m.attr('borda', 1, (v) => edge(v)).attr('gola', 1, (v) => neck(v));
  const nb = kind === 'turtle' ? 0.075 * s : 0.017 * s;
  if (kind !== 'collar') m = region(m, (v) => nb - v.attr('gola'), 'gola');
  if (band) m = region(m, (v) => band * 0.95 - Math.min(sleeve > 1 ? arm(v) : 1, low(v)), 'punho');
  else if (kind === 'collar' && sleeve > 1) m = region(m, (v) => (v.attr('arm') > 1 ? 0.052 * s - arm(v) : -1), 'punho');
  return {
    mesh: grain(m, h),
    hides: (v) => Math.min(neck(v) - 0.03 * s, arm(v) - 0.035 * s, low(v) - 0.03 * s),
  };
}
/** calça, jeans, bermuda e legging */
export function bottom(h: Human, body: Mesh, o: Cut = {}): Garment {
  const { s, thigh, shin, hip } = metres(h),
    fit = o.fit ?? 0.45,
    len = o.leg ?? 1.93,
    waist = hip - (o.hem ?? -0.1) * s,
    up: Fld = (v) => (v.attr('arm') > 0.05 ? -1 : waist - v.attr('ry')),
    leg: Fld = (v) => {
      const a = v.attr('leg');
      return len <= 1 ? (len - a) * thigh : a < 1 ? (1 - a) * thigh + (len - 1) * shin : (len - a) * shin;
    },
    edge: Fld = (v) => Math.min(up(v), leg(v));
  let m = trim(clip(dense(h.tights), edge));
  const rest0 = resting(m),
    ft = tubeFit(rest0, h, fit, { leg: len, cuff: o.cuff }),
    d = ft.d;
  for (let i = 0; i < d.length; i++) d[i] += 0.0025;
  m = cloth(displace(m, 0.003), {
    collide: body,
    rest: push(rest0, h, ft),
    grow: 0.4,
    pin: (v) => up(v) < 0.03 * s,
    gap: 0.0025,
    // sobra de pano no joelho e no tornozelo: é o que forma as dobras da calça
    ease: (v) => {
      const a = v.attr('leg');
      return (
        1.005 +
        0.05 * fit * smooth(0.4, 1.2, a) +
        fit * (0.17 * smooth(1.5, 1.86, a) + 0.05 * Math.exp(-(((a - 1) / 0.16) ** 2)) + 0.05 * Math.exp(-((a / 0.12) ** 2)))
      );
    },
    stiff: o.stiff ?? 0.42,
    friction: 0.5,
    time: 1,
  });
  m = m.attr('borda', 1, (v) => edge(v)).attr('cos', 1, (v) => up(v));
  m = region(m, (v) => 0.036 * s - v.attr('cos'), 'cos');
  if (o.rib) m = region(m, (v) => 0.045 * s - leg(v), 'punho');
  return { mesh: grain(m, h), hides: (v) => Math.min(up(v) - 0.03 * s, leg(v) - 0.04 * s) };
}
/** saia, do cós para baixo */
export function skirt(h: Human, body: Mesh, o: Cut = {}): Garment {
  const { s, hip } = metres(h),
    waist = hip + (o.hem === undefined ? 0.12 : -o.hem) * s,
    len = (o.leg ?? 0.5) * s,
    fl = o.flare ?? 0.35,
    up: Fld = (v) => waist - v.attr('ry'),
    low: Fld = (v) => v.attr('ry') - (waist - len),
    edge: Fld = (v) => Math.min(up(v), low(v));
  let m = trim(clip(dense(h.skirt), edge));
  const rest0 = resting(m),
    wide = (q: Mesh, k: number) => displace(q, (v) => 0.004 + Math.max(0, up(v) - 0.05 * s) * fl * k);
  m = cloth(wide(m, 0.55), {
    collide: body,
    rest: wide(rest0, 1),
    pin: (v) => up(v) < 0.03 * s,
    gap: 0.003,
    stiff: o.stiff ?? 0.25,
    friction: 0.3,
    time: 1.5,
  });
  m = m.attr('borda', 1, (v) => edge(v)).attr('cos', 1, (v) => up(v));
  m = region(m, (v) => 0.03 * s - v.attr('cos'), 'cos');
  return { mesh: grain(m, h), hides: (v) => (v.attr('arm') > 0.05 ? -1 : Math.min(up(v) - 0.03 * s, low(v) - 0.12 * s)) };
}

/* ---------- acabamentos ---------- */
/** laços abertos da peça, com a coordenada de repouso média de cada um */
export function openings(m: Mesh): { loop: number[]; rest: V3; arm: number; leg: number }[] {
  return boundaryLoops(m).map((loop) => {
    const r: V3 = [0, 0, 0];
    let arm = 0,
      leg = 0;
    for (const v of loop) {
      r[0] += at(m, 'rx', v) / loop.length;
      r[1] += at(m, 'ry', v) / loop.length;
      r[2] += at(m, 'rz', v) / loop.length;
      arm += at(m, 'arm', v) / loop.length;
      leg += at(m, 'leg', v) / loop.length;
    }
    return { loop, rest: r, arm, leg };
  });
}
/** ponto da roupa mais próximo de uma coordenada do corpo em repouso */
export function restSpot(m: Mesh, q: V3): { p: V3; n: V3; t: V3 } {
  const X = m.attrs.rx.data,
    Y = m.attrs.ry.data,
    Z = m.attrs.rz.data,
    N = m.vertNormals();
  let b = 0,
    bd = Infinity;
  for (let i = 0; i < X.length; i++) {
    const d = (X[i] - q[0]) ** 2 + (Y[i] - q[1]) ** 2 + 0.3 * (Z[i] - q[2]) ** 2;
    if (d < bd) {
      bd = d;
      b = i;
    }
  }
  return { p: m.p(b), n: norm([N[3 * b], N[3 * b + 1], N[3 * b + 2]]), t: [0, 1, 0] };
}
/** colarinho dobrado de camisa, montado sobre o laço da gola */
export function collar(m: Mesh, h: Human, o: { stand?: number; fall?: number; point?: number } = {}): Mesh | null {
  const s = h.height / 1.72,
    op = openings(m)
      .filter((q) => q.arm < 0.2 && q.leg < 0.2)
      .sort((a, b) => b.rest[1] - a.rest[1])[0];
  if (!op) return null;
  const P = op.loop.map((v) => ({ p: m.p(v), a: Math.atan2(at(m, 'rx', v), at(m, 'rz', v) - h.rest.neck[2]) })),
    c: V3 = [0, 0, 0];
  for (const q of P) for (let k = 0; k < 3; k++) c[k] += q.p[k] / P.length;
  // da frente, pela esquerda, por trás, até a frente de novo
  P.sort((x, y) => (((x.a % 6.2831853) + 6.2831853) % 6.2831853) - (((y.a % 6.2831853) + 6.2831853) % 6.2831853));
  const nu = 72,
    up = norm(sub(h.joints.head, h.joints.neck)),
    st = (o.stand ?? 0.03) * s,
    fall = (o.fall ?? 0.044) * s,
    tip = (o.point ?? 0.03) * s,
    ring: V3[] = [];
  for (let i = 0; i <= nu; i++) {
    const q = (i / nu) * (P.length - 1),
      a = Math.floor(q),
      b = Math.min(P.length - 1, a + 1);
    ring.push(add(mul(P[a].p, 1 - (q - a)), mul(P[b].p, q - a)));
  }
  for (let it = 0; it < 6; it++) for (let i = 1; i < nu; i++) ring[i] = mul(add(add(ring[i - 1], ring[i + 1]), mul(ring[i], 2)), 0.25);
  const prof: [number, number][] = [
    [0.001, -0.25],
    [0.0, 0.2],
    [-0.002, 0.6],
    [-0.003, 0.92],
    [-0.0015, 1.08],
    [0.002, 1.12],
    [0.0055, 1.02],
    [0.0085, 0.8],
  ];
  const g = gridSurface(
    nu,
    prof.length + 4,
    (i, j) => {
      const p = ring[i],
        d = sub(p, c),
        r = norm(sub(d, mul(up, dot(d, up)))),
        e = Math.min(i, nu - i) / nu,
        front = smooth(0.13, 0.0, e);
      if (j < prof.length) return add(p, add(mul(r, prof[j][0] * s), mul(up, prof[j][1] * st)));
      const t = (j - prof.length + 1) / 5,
        L = (fall + tip * front) * t,
        base = add(p, add(mul(r, 0.0085 * s), mul(up, 0.8 * st)));
      return add(
        base,
        add(
          mul(r, L * (0.42 + 0.25 * front)),
          add(mul(up, -L * 0.95), [Math.sign(d[0] || 1) * 0.012 * s * front * t, 0, 0.006 * s * front * t]),
        ),
      );
    },
    { group: 'colarinho' },
  );
  return subdivide(solidify(g, 0.0022, { offset: 0 }), 1);
}
/** botões na frente, sobre a superfície já simulada */
export function buttons(m: Mesh, h: Human, from: number, to: number, n: number, r = 0.0055): Mesh {
  const b = cylinder(r, 0.0024, { segments: 28, bevel: 0.0008, bevelSeg: 2 }),
    S: any[] = [];
  for (let i = 0; i < n; i++) {
    const q = restSpot(m, [0, lerp(from, to, n > 1 ? i / (n - 1) : 0), 0.14]);
    S.push({ p: mad(q.p, q.n, 0.0014), n: q.n, t: q.t, r: 0, i, face: 0 });
  }
  return instance(b, S);
}
/** dá espessura à peça; o avesso só existe perto das aberturas, onde aparece */
export function finish(m: Mesh, t = 0.0016): Mesh {
  const r = solidify(m, t, { offset: 1 }),
    B = r.attrs.borda?.data;
  if (!B) return r;
  const inner = new Set(r.last.inner);
  return keepFaces(r, (f) => !inner.has(f.i) || f.verts.some((v) => B[v] < 0.06));
}
