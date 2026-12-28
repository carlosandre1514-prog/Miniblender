/** Pessoa pronta: corpo, olhos, cabelo, roupas e calçado, cada parte como peça editável da cena. */
import { type M4, type V2, type V3, add, clamp, lerp, mad, mul, norm, rotationAxis, srgb, sub, toHex, xf, xfd } from '../kernel/math.ts';
import { Mesh, join } from '../kernel/mesh.ts';
import { displace, keepFaces } from '../kernel/ops.ts';
import { type Human, type HumanOpts, browAt, headAngles, human, scalpAt } from '../kernel/human.ts';
import { type Spot, scatter } from '../kernel/bvh.ts';
import { groom, type GroomOpts, type Lock } from '../kernel/hair.ts';
import { Rng } from '../kernel/noise.ts';
import { sdf } from '../kernel/sdf.ts';
import { cylinder } from '../kernel/prims.ts';
import { joinStrands } from '../kernel/detail.ts';
import { extrudeShape, tube } from '../kernel/surface.ts';
import { type Mat, mat } from '../material/spec.ts';
import * as W from './wear.ts';
import type { Piece, Run } from './api.ts';

export interface HairOpts {
  style?: 'buzz' | 'short' | 'side' | 'bob' | 'long' | 'wavy' | 'curly' | 'afro' | 'ponytail' | 'bun' | 'bald';
  color?: string;
  /** cor das pontas */ tip?: string;
  /** multiplica o comprimento */ length?: number;
  /** multiplica a quantidade de fios */ density?: number;
  /** risca: -1 esquerda, 0 meio, 1 direita */ part?: number;
  volume?: number;
  wave?: number;
  /** franja */ fringe?: boolean;
}
export interface Wear extends W.Cut {
  kind: string;
  color?: string;
  color2?: string;
  /** material no lugar do padrão */ mat?: Mat;
  length?: number;
}
export interface PersonOpts extends Omit<HumanOpts, 'suit' | 'subdiv'> {
  /** tom de pele em hex ou {color, freckles, flush, oil, pores} */ skin?: string | Record<string, any>;
  eyes?: string;
  lips?: string;
  hair?: string | HairOpts;
  brows?: string | false;
  /** true, 'stubble', 'short', 'full' ou {length, color} */ beard?: boolean | string | { length?: number; color?: string };
  clothes?: (string | Wear)[];
  at?: V3;
  rotate?: V3;
  subdiv?: number;
}
export const HAIR: Record<string, [string, string]> = {
  black: ['#14100e', '#2a211c'],
  darkbrown: ['#2b1a11', '#4a2f1d'],
  brown: ['#4a2f1c', '#7a5232'],
  lightbrown: ['#6e4a2c', '#a87c4e'],
  blond: ['#a37b45', '#dcb878'],
  platinum: ['#cdb98f', '#efe4c6'],
  auburn: ['#5a2415', '#8c3f22'],
  red: ['#8a3417', '#c25e2a'],
  gray: ['#6d6a66', '#a5a19b'],
  white: ['#c9c6c0', '#ece9e3'],
};
const EYES: Record<string, string> = {
  brown: '#5a3718',
  darkbrown: '#35200f',
  hazel: '#7a5a25',
  green: '#4f6d3c',
  blue: '#4d7396',
  gray: '#76838a',
  amber: '#9a6420',
};
const tint = (c: string | undefined, d: string) => (c ? (HAIR[c] ?? [c, c]) : HAIR[d]);
const need = (kind: string, list: string[], what: string) => {
  if (!list.includes(kind)) throw new Error(`person(): ${what} "${kind}" não existe. Use: ${list.join(', ')}.`);
};
const S = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const shadeOf = (c: string, k: number) => toHex(srgb(c).map((x) => x * k) as V3);
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const memo = new Map<string, any>();
/** guarda os últimos resultados caros: mexer num controle não refaz o que não mudou */
export const keep = <T>(k: string, f: () => T): T => {
  if (memo.has(k)) return memo.get(k);
  const r = f();
  memo.set(k, r);
  if (memo.size > 24) memo.delete(memo.keys().next().value!);
  return r;
};
/** coordenada de repouso de um ponto espalhado na pele */
export const restOf = (m: Mesh, s: Spot): V3 => {
  const c = m.face(s.face),
    X = m.attrs.rx.data,
    Y = m.attrs.ry.data,
    Z = m.attrs.rz.data,
    r: V3 = [0, 0, 0];
  for (const v of c) {
    r[0] += X[v] / c.length;
    r[1] += Y[v] / c.length;
    r[2] += Z[v] / c.length;
  }
  return r;
};

/* ---------- cabelo ---------- */
export function hairOf(h: Human, skin: Mesh, solid: Mesh, o: HairOpts): Mesh[] | null {
  const style = o.style ?? 'short';
  if (style === 'bald') return null;
  const f = h.face,
    s = f.top / 0.109,
    M = h.frames.head,
    turn = (d: V3) => norm(xfd(M, d)),
    unturn = (p: V3) => invP(M, p),
    up: V3 = turn([0, 1, 0]),
    part = (o.part ?? (style === 'side' ? -0.6 : style === 'bob' || style === 'long' || style === 'wavy' ? -0.25 : 0)) * 0.045 * s,
    k = o.length ?? 1,
    den = o.density ?? 1,
    n = Math.round(
      {
        buzz: 14000,
        short: 12000,
        side: 11000,
        bob: 8500,
        long: 8500,
        wavy: 6500,
        curly: 6000,
        afro: 6500,
        ponytail: 9000,
        bun: 9000,
      }[style] * den,
    ),
    head = keepFaces(skin, (q) => q.verts.some((v) => skin.attrs.scalp.data[v] > 0)),
    parted = ['side', 'bob', 'long', 'wavy'].includes(style),
    // mais fios junto da risca, onde nada cai por cima
    spots = scatter(head, n, {
      seed: 11,
      density: (v) =>
        S(0.25, 0.75, v.attr('scalp')) *
        (parted && v.attr('rz') > f.z - 0.05 * s && v.attr('ry') > f.y + 0.05 * s
          ? 0.27 + 0.73 * S(0.011 * s, 0.002 * s, Math.abs(v.attr('rx') - part))
          : 0.27),
    }),
    R = new Rng(3);
  // nenhum fio passa por cima do rosto, salvo a franja
  const keep = (pts: V3[]) =>
    !pts.some((p) => {
      const q = unturn(p),
        x = Math.abs(q[0]) / s,
        y = (q[1] - f.y) / s,
        z = (q[2] - f.z) / s;
      if (z > -0.065 && x < 0.042 && y <= -0.1 && y > -0.21) return true;
      return z > 0.022 && x < 0.074 && y > -0.13 && y < (o.fringe || style === 'curly' ? 0.012 : 0.034);
    });
  // cortina: o fio repartido contorna a testa e desce ao lado do rosto
  const guard = (p: V3, root: V3): V3 => {
    const q = unturn(p),
      y = (q[1] - f.y) / s,
      z = (q[2] - f.z) / s;
    if (z < 0.012 || y < -0.13 || y > 0.085) return p;
    const lim = 0.0785 * S(0.082, 0.032, y) * S(0.012, 0.036, z) * s,
      sg = unturn(root)[0] >= part ? 1 : -1;
    if (q[0] * sg >= lim) return p;
    return xf(M, [sg * Math.min(lim, Math.max(q[0] * sg, 0) + 0.011 * s), q[1], q[2]]);
  };
  const one = (q: Partial<GroomOpts> & { lock: GroomOpts['lock'] }): Mesh =>
      groom(spots, { collide: solid, seed: 5, keep, ...q } as GroomOpts),
    base = (q: Partial<GroomOpts> & { lock: GroomOpts['lock'] }) => [one(q)],
    // fio que cairia no rosto: penteia mais para trás e para o lado
    redo: GroomOpts['redo'] = (L, t, q) => ({
      ...L,
      comb: norm(add(L.comb, turn([Math.sign(unturn(q.p)[0] - part) * 0.12 * t, 0.12 * t, -0.42 * t]))),
      lift: Math.min(0.5, L.lift + 0.05 * t),
    });
  // a risca vai da testa ao redemoinho; dali para trás o cabelo cai em leque
  const zc = f.z - 0.045 * s,
    zf = parted ? f.z + 0.075 * s : zc;
  const info = (q: Spot) => {
    const r = restOf(head, q),
      [a, e] = headAngles(f, r[0], r[1], r[2]),
      line = part + (parted ? 0.0016 : 0.004) * s * Math.sin(r[2] * 260),
      dx = r[0] - line,
      dz = r[2] > zf ? r[2] - zf : r[2] < zc ? r[2] - zc : 0,
      l = Math.hypot(dx, dz) || 1;
    // no redemoinho os fios se cruzam em vez de abrir um buraco
    const w = parted ? 0 : S(0.024 * s, 0.004 * s, l),
      t = q.r * 6.2832;
    return {
      r,
      a,
      e,
      side: dx >= 0 ? 1 : -1,
      x: lerp(dx / l, Math.cos(t), w),
      z: lerp(dz / l, Math.sin(t), w),
      d: l,
      in: scalpAt(f, r[0], r[1], r[2]),
    };
  };
  const vol = o.volume ?? 1;
  if (style === 'buzz')
    return base({
      segments: 3,
      width: 0.0005,
      volume: 0.004,
      tip: 0.5,
      lock: (q) => {
        const i = info(q);
        return { len: 0.0065 * k * s * (0.7 + 0.3 * S(5, 30, i.e)), comb: turn([0, -0.5, i.a > 90 ? -0.5 : 0.6]), lift: 0.65, fall: 0.02 };
      },
    });
  if (style === 'short' || style === 'side') {
    const long = style === 'side' ? 0.085 : 0.05;
    return base({
      segments: 9,
      width: 0.0009,
      volume: 0.013 * vol * s,
      clump: 0.55,
      clumpSize: 0.013,
      frizz: 0.07,
      wave: (o.wave ?? 0.1) * 0.006,
      waveLen: 0.04,
      lock: (q) => {
        const i = info(q),
          topK = S(18, 58, i.e),
          sg = style === 'side' ? i.side : 1,
          L = lerp(0.012 + 0.012 * S(0, 25, i.in), long, topK) * (0.8 + 0.3 * R.next());
        const comb: V3 =
          style === 'side'
            ? [sg * 0.95, -0.35, 0.1 - 0.6 * S(50, 150, i.a)]
            : i.r[2] > zc
              ? lerp3([i.r[0] < 0 ? -0.25 : 0.25, -0.9, -0.25], [0.35 + i.r[0] * 4, 0, 0.8], topK)
              : [i.x * 0.8, -0.7, i.z];
        return {
          len: L * k * s,
          comb: turn(comb),
          lift: style === 'side' ? 0.08 + 0.14 * topK * vol : 0.1 + 0.3 * topK * vol,
          fall: style === 'side' ? 0.62 : 0.12,
        };
      },
    });
  }
  if (style === 'afro' || style === 'curly') {
    const afro = style === 'afro';
    return base({
      segments: afro ? 26 : 34,
      width: 0.0013,
      volume: 0.02 * s,
      curl: (afro ? 0.0036 : 0.0062) * s,
      curlLen: afro ? 0.012 : 0.02,
      frizz: afro ? 0.12 : 0.1,
      clump: afro ? 0.2 : 0.72,
      clumpSize: afro ? 0.012 : 0.019,
      tip: 0.5,
      lock: (q) => {
        const i = info(q);
        return afro
          ? { len: 0.075 * k * s * (0.55 + 0.45 * S(0, 28, i.in)), comb: turn([0, 0.2, 0]), lift: 1, fall: 0.015 }
          : {
              len: 0.15 * k * s * (0.65 + 0.35 * S(0, 40, i.in)),
              comb: turn([i.x, -0.3, i.z + (i.a < 60 ? 0.25 : 0)]),
              lift: 0.55,
              fall: 0.2,
            };
      },
    });
  }
  if (style === 'ponytail' || style === 'bun') {
    const bun = style === 'bun',
      G0: V3 = [0, f.y + (bun ? 0.052 : 0.028) * s, f.z - (bun ? 0.09 : 0.1) * s],
      G = xf(M, G0),
      back = turn([0, 0, -1]);
    const scalp = one({
      segments: 18,
      width: 0.001,
      volume: 0.0035 * s,
      clump: 0.35,
      clumpSize: 0.01,
      flow: (p) => {
        const d = sub(G, p),
          l = Math.hypot(...d);
        return l < 0.004 ? null : mul(d, 0.9 / l);
      },
      lock: (q) => {
        const d = Math.hypot(...sub(G, q.p));
        return { len: d * lerp(1.12, 1.5, S(0.06, 0.2, d)), comb: norm(sub(G, q.p)), lift: 0.05, fall: 0 };
      },
    });
    const L: Mesh[] = [scalp];
    if (bun) {
      const c = mad(G, back, 0.022 * s),
        r = 0.031 * s,
        sp: Spot[] = [],
        rg = new Rng(9);
      for (let i = 0; i < 2600; i++) {
        const v = rg.sphere();
        sp.push({ p: mad(c, v, r * 0.3), n: v, t: up, face: 0, i, r: rg.next() });
      }
      // fios enrolados numa bola achatada
      L.push(
        groom(sp, {
          segments: 16,
          width: 0.0011,
          tip: 0.7,
          seed: 4,
          out: (p) => norm(sub(p, c)),
          path: (q, i, t) => {
            const a = ((i * 0.3819) % 1) * 6.2832 + t * 5.2,
              tl = (q.r - 0.5) * 2.4,
              rr = r * (0.72 + 0.15 * Math.sin(q.r * 40 + t * 2) + 0.18 * ((i * 0.618) % 1)),
              loc: V3 = [
                Math.cos(a) * rr * Math.cos(tl * 0.55),
                Math.sin(a) * rr * Math.cos(tl * 0.55),
                Math.sin(tl * 0.55) * rr * 0.8 + 0.004 * Math.sin(3 * a),
              ];
            return xf(M, [G0[0] + loc[0], G0[1] + loc[1], G0[2] - 0.02 * s + loc[2]]);
          },
        }),
      );
    } else {
      const sp: Spot[] = [],
        rg = new Rng(9);
      for (let i = 0; i < 4200 * den; i++) {
        const a = rg.range(0, 6.2832),
          r = Math.sqrt(rg.next()) * 0.012 * s,
          p = add(G, add(mul(turn([1, 0, 0]), Math.cos(a) * r), mul(up, Math.sin(a) * r)));
        sp.push({ p, n: back, t: up, face: 0, i, r: rg.next() });
      }
      L.push(
        groom(sp, {
          collide: solid,
          segments: 22,
          width: 0.0011,
          volume: 0.01 * s,
          clump: 0.5,
          clumpSize: 0.006,
          wave: (o.wave ?? 0.25) * 0.014,
          waveLen: 0.12,
          lock: (q) => ({ len: 0.3 * k * s * (0.72 + 0.28 * q.r), comb: up, lift: 0.9, fall: 0.42 }),
        }),
      );
      return [joinStrands(L), tieAt(G, back, 0.0135 * s)];
    }
    return [joinStrands(L)];
  }
  // chanel, longo e ondulado: repartido, caindo pelos lados
  const bob = style === 'bob',
    to = bob ? f.y - 0.095 * s * (2 - 1 / k) : f.y - 0.33 * s * k,
    wavy = o.wave ?? (style === 'wavy' ? 1 : 0.18);
  return base({
    segments: bob ? 13 : wavy > 0.5 ? 40 : 18,
    width: 0.0016,
    volume: 0.017 * vol * s,
    clump: 0.6,
    clumpSize: 0.015,
    frizz: 0.02,
    wave: wavy * 0.0095,
    waveLen: 0.095,
    redo,
    guard: o.fringe ? undefined : guard,
    flow: (p, t) => {
      const q = unturn(p),
        y = (q[1] - f.y) / s,
        F: V3 = [0, 0, 0];
      // abre a cortina na frente do rosto
      const z = (q[2] - f.z) / s,
        neck = S(-0.075, -0.1, y),
        front = lerp(S(0.02, 0.06, z), S(-0.075, -0.045, z), neck) * S(0.075, 0.03, y) * S(-0.27, -0.2, y),
        x = (q[0] - part * 0.3) / s,
        gap = S(0.074, 0.03, Math.abs(x)) * front;
      if (gap > 0) F[0] = (x < 0 ? -1 : 1) * gap * 0.6;
      F[2] -= 0.4 * S(0.03, 0.06, z) * S(0.05, 0.0, y) * S(-0.13, -0.08, y);
      // no ombro o cabelo escolhe um lado: cai pela frente ou pelas costas, sem se espalhar pelo braço
      const low = bob ? 0 : S(-0.09, -0.17, y);
      if (low > 0) {
        F[0] -= Math.sign(x) * S(0.085, 0.13, Math.abs(x)) * low * 0.7;
        F[2] += (z > -0.05 ? 0.16 : -0.16) * low;
      }
      if (bob && t > 0.7) {
        // pontas viradas para dentro
        const c = norm([-q[0], 0, f.z - q[2]]);
        for (let j = 0; j < 3; j++) F[j] += c[j] * 0.84 * (t - 0.7);
      }
      return F[0] || F[2] ? xfd(M, F) : null;
    },
    lock: (q) => {
      const i = info(q);
      if (o.fringe && i.a < 50 && i.in < 26 && Math.abs(i.r[0]) < 0.055 * s)
        return { len: (i.r[1] - f.y + 0.016 * s) * (0.95 + 0.1 * q.r), comb: turn([i.r[0] * 3, 0, 1]), lift: 0.2, fall: 0.8 };
      const reach = i.r[1] - to + 0.035 * s,
        a: V3 = [i.x, -0.3, i.z - 0.5 * S(70, 20, i.a) * S(0.03 * s, 0, i.d - 0.03 * s)];
      return { len: Math.max(0.05 * s, reach) * (0.93 + 0.07 * q.r), comb: turn(a), lift: 0.14 * vol, fall: 0.9 };
    },
  });
}
/** elástico de prender o cabelo */
const tieAt = (c: V3, n: V3, r: number) => {
  const a = norm([n[2], 0, -n[0]]),
    b: V3 = [0, 1, 0],
    pts: V3[] = Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * 6.2832;
      return add(mad(c, n, 0.004), add(mul(a, Math.cos(t) * r), mul(b, Math.sin(t) * r)));
    });
  return tube(pts, { radius: 0.0028, closed: true, segments: 8 }).group('elastico');
};
/** cílios: fios curvos seguindo as fileiras da malha de referência */
function lashesOf(h: Human, len = 1): Mesh {
  const out: Spot[] = [],
    rows: V3[][] = [];
  for (const m of h.lashes.separate()) {
    const t = m.topo,
      deg = new Uint8Array(m.nV),
      near: number[][] = Array.from({ length: m.nV }, () => []),
      bd: number[][] = Array.from({ length: m.nV }, () => []);
    for (let e = 0; e < t.nE; e++) {
      near[t.ea[e]].push(t.eb[e]);
      near[t.eb[e]].push(t.ea[e]);
      if (t.cnt[e] === 1) {
        bd[t.ea[e]].push(t.eb[e]);
        bd[t.eb[e]].push(t.ea[e]);
      }
    }
    for (let c = 0; c < m.C.length; c++) deg[m.C[c]]++;
    const corners = [...deg.keys()].filter((v) => deg[v] === 1);
    if (corners.length !== 4) continue;
    // lados compridos da fita
    const walk = (a: number, b: number) => {
      const L = [a, b];
      while (deg[L[L.length - 1]] !== 1) {
        const c = L[L.length - 1];
        L.push(bd[c].find((x) => x !== L[L.length - 2])!);
      }
      return L;
    };
    const sides = bd[corners[0]].map((b) => walk(corners[0], b)).sort((a, b) => b.length - a.length),
      A = sides[0],
      B0 = corners.find((c) => c !== A[0] && c !== A[A.length - 1] && sides[1].includes(c))!,
      B = bd[B0].map((b) => walk(B0, b)).sort((a, b) => b.length - a.length)[0],
      eye = h.eyes
        .separate()
        .map((e) => e.bounds())
        .sort((x, y) => Math.abs(x.center[0] - m.bounds().center[0]) - Math.abs(y.center[0] - m.bounds().center[0]))[0],
      far = (L: number[]) => L.reduce((s, v) => s + Math.hypot(...sub(m.p(v), eye.center)), 0) / L.length,
      root = far(A) < far(B) ? A : B,
      seen = new Set(root),
      cols = root.map((v) => [v]);
    for (;;) {
      const add2: number[] = [];
      let ok = false;
      cols.forEach((c) => {
        const x = near[c[c.length - 1]].find((q) => !seen.has(q));
        if (x === undefined) return;
        c.push(x);
        add2.push(x);
        ok = true;
      });
      add2.forEach((x) => seen.add(x));
      if (!ok) break;
    }
    const nC = Math.min(...cols.map((c) => c.length)),
      upper = m.bounds().center[1] > eye.center[1] - eye.size[1] * 0.1,
      N = upper ? 120 : 60,
      R = new Rng(7);
    for (let i = 0; i < N; i++) {
      const u = clamp((i + R.range(-0.4, 0.4)) / (N - 1)) * (cols.length - 1),
        a = Math.min(cols.length - 2, Math.floor(u)),
        w = u - a,
        L = (0.8 + 0.3 * R.next()) * len * (upper ? 1 : 0.8),
        row: V3[] = [];
      for (let j = 0; j < 7; j++) {
        const q = (j / 6) * (nC - 1) * Math.min(1, L),
          b = Math.min(nC - 2, Math.floor(q)),
          e = q - b,
          g = (c: number) => add(mul(m.p(cols[c][b]), 1 - e), mul(m.p(cols[c][b + 1]), e));
        row.push(add(mul(g(a), 1 - w), mul(g(a + 1), w)));
      }
      rows.push(row);
      out.push({ p: row[0], n: [0, 1, 0], t: [1, 0, 0], face: 0, i, r: R.next() });
    }
  }
  return groom(out, {
    segments: 6,
    width: 0.00032,
    tip: 0.15,
    out: () => [0, 1, 0],
    path: (_, i, t) => {
      const r = rows[i],
        q = t * 6,
        a = Math.min(5, Math.floor(q));
      return add(mul(r[a], 1 - (q - a)), mul(r[a + 1], q - a));
    },
  });
}

/* ---------- roupas ---------- */
const cloths = {
  jersey: (c: string, c2?: string) =>
    mat('fabric', { color: c, color2: c2 ?? shadeOf(c, 0.93), size: 0.0008, depth: 0.35, fuzz: 0.5, coords: 'st' }),
  cotton: (c: string, c2?: string) =>
    mat('fabric', { color: c, color2: c2 ?? shadeOf(c, 0.96), size: 0.0006, depth: 0.5, fuzz: 0.2, coords: 'st' }),
  twill: (c: string, c2?: string) =>
    mat('fabric', { color: c, color2: c2 ?? shadeOf(c, 0.86), size: 0.0009, depth: 0.6, fuzz: 0.25, coords: 'st' }),
  knit: (c: string) => mat('knit', { color: c, size: 0.0056, depth: 0.7, coords: 'st' }),
  rib: (c: string) =>
    mat('fabric', { color: c, color2: c, size: 0.0008, depth: 0.3, coords: 'st' }).glsl(
      'float k=fine(0.003), w=k*sin(S.x*2100.0); s.height+=0.00035*w; s.color*=0.88+0.12*w;',
      {},
      { label: 'Canelado', coords: 'st' },
    ),
};
/** barra dobrada com pesponto, medida a partir da borda da peça */
const hem = (m: Mat, at = 0.02, thread = '#ffffff', k = 0.25) =>
  m.glsl(
    `float d=attr('borda'); float in_=smoothstep($w+0.0004+TX*0.5,$w-0.0004-TX*0.5,d); float ln=line(d-$w+0.0022,0.0006); float da=mix(0.55,smoothstep(-0.2,0.2,sin(ST.x*1500.0)),fine(0.0021)); s.height+=0.0005*in_-0.0006*ln; s.color=mix(s.color*(1.0-0.22*ln),$t,ln*da*$k);`,
    { w: at, t: thread, k },
    { label: 'Barra costurada' },
  );
/** costuras, bolsos e braguilha da calça, desenhados no corpo em repouso */
const jeanSeams = (m: Mat, h: Human, thread: string) => {
  const s = h.height / 1.72,
    a = h.rest.thigh_L,
    b = h.rest.foot_L;
  return m.glsl(
    `vec3 q=vec3(abs(attr('rx')),attr('ry'),attr('rz')); float t=sat((q.y-$ay)/($hy-$ay)); float cz=mix($az,$hz,t), side=abs(q.z-cz), fr=step(cz,q.z); float top=attr('cos');
    float sm=line(side,0.0009)*step(0.036*$k,top), s2=line(side-0.005,0.0006)*step(0.036*$k,top);
    vec2 pk=vec2((q.x-0.158*$k)/(0.085*$k),(top-0.036*$k)/(0.085*$k)); float pe=(length(pk)-1.0)*0.085*$k; float pl=fr*step(0.036*$k,top)*step(top,0.125*$k)*line(pe,0.0006), p2=fr*step(0.036*$k,top)*step(top,0.125*$k)*line(pe-0.006,0.0006), pin=fr*step(pe,0.0)*step(0.036*$k,top)*step(0.05*$k,q.x);
    float fy=fr*step(0.036*$k,top)*step(top,0.17*$k), f1=fy*line(q.x,0.0008)*step(top,0.17*$k), jx=0.034*$k*sqrt(sat(1.0-pow(sat((top-0.09*$k)/(0.06*$k)),2.0))), f2=fy*step(0.0,attr('rx'))*line(q.x-jx,0.0006)*step(top,0.15*$k);
    vec2 bp=vec2(q.x-0.083*$k,top-0.165*$k); float by=abs(bp.x)*0.28, bh=max(abs(bp.x)-0.062*$k,max(-bp.y-0.062*$k,bp.y+by-0.075*$k)); float bk=(1.0-fr), b1=bk*line(bh+0.003,0.0006), b2=bk*line(bh+0.009,0.0006), bi=bk*smoothstep(0.0,-0.0006,bh), yk=bk*step(0.036*$k,top)*line(top-(0.085*$k-0.25*(q.x-0.05*$k)),0.0006), mid=bk*step(0.036*$k,top)*step(top,0.24*$k)*line(q.x,0.0008);
    float bandl=line(top-0.033*$k,0.0006)+line(top-0.004,0.0006); float ln=sat(s2+pl+p2+f2+b1+b2+yk+bandl), da=mix(0.6,smoothstep(-0.3,0.3,sin((q.x+q.y+q.z)*1300.0)),fine(0.0024));
    float hi=$hy-q.y, fd=exp(-pow((hi-0.17*$k)/(0.13*$k),2.0))*fr*exp(-pow((q.x-0.085*$k)/(0.05*$k),2.0))+0.7*(1.0-fr)*exp(-pow((hi+0.02*$k)/(0.07*$k),2.0)); s.color=mix(s.color,s.color*1.55+vec3(0.012,0.016,0.022),sat(fd)*(0.55+0.3*fbm(P*9.0))); s.height+=0.0007*bi+0.0004*pin-0.0011*sat(sm+f1+mid)-0.0005*ln; s.color=mix(s.color*(1.0-0.35*sat(sm+f1+mid)-0.18*ln),$thread,ln*da*0.8);`,
    { hy: a[1], hz: a[2], ay: b[1], az: b[2], k: s, thread },
    { label: 'Costuras e bolsos' },
  );
};
const TOPS: Record<string, Partial<W.Cut>> = {
  tshirt: { sleeve: 0.5, hem: 0.02, neck: 'crew', fit: 0.5 },
  tank: { sleeve: 0, hem: 0.05, neck: 'scoop', fit: 0.3 },
  longsleeve: { sleeve: 1.95, hem: 0.03, neck: 'crew', fit: 0.4 },
  sweater: { sleeve: 1.96, hem: 0.03, neck: 'crew', fit: 0.75, rib: true, stiff: 0.5, thick: 0.003 },
  turtleneck: { sleeve: 1.96, hem: 0.03, neck: 'turtle', fit: 0.55, rib: true, stiff: 0.45, thick: 0.0026 },
  polo: { sleeve: 0.52, hem: 0.025, neck: 'collar', fit: 0.5 },
  shirt: { sleeve: 1.95, hem: 0.08, neck: 'collar', fit: 0.5 },
  dress: { sleeve: 0.35, hem: 0.36, neck: 'scoop', fit: 0.3, flare: 0.3, stiff: 0.22 },
};
const LEGS: Record<string, Partial<W.Cut>> = {
  trousers: { leg: 1.94, fit: 0.45, cuff: 0.064 },
  jeans: { leg: 1.96, fit: 0.32, cuff: 0.058, stiff: 0.6 },
  shorts: { leg: 0.72, fit: 0.6, cuff: 0.1 },
  leggings: { leg: 1.86, fit: 0, stiff: 0.2 },
  joggers: { leg: 1.9, fit: 0.6, cuff: 0.06, rib: true },
};
const SKIRTS: Record<string, Partial<W.Cut>> = { skirt: { leg: 0.5, flare: 0.32 }, longskirt: { leg: 0.92, flare: 0.28 } };
const FEET = ['sneakers', 'boots', 'shoes'];
const NAMES: Record<string, string> = {
  tshirt: 'Camiseta',
  tank: 'Regata',
  longsleeve: 'Blusa',
  sweater: 'Suéter',
  turtleneck: 'Gola alta',
  polo: 'Polo',
  shirt: 'Camisa',
  dress: 'Vestido',
  trousers: 'Calça',
  jeans: 'Jeans',
  shorts: 'Bermuda',
  leggings: 'Legging',
  joggers: 'Calça de moletom',
  skirt: 'Saia',
  longskirt: 'Saia longa',
  sneakers: 'Tênis',
  boots: 'Botas',
  shoes: 'Sapatos',
};
const COLORS: Record<string, string> = {
  tshirt: '#e8e4da',
  tank: '#d7d3c8',
  longsleeve: '#35506b',
  sweater: '#8c3b2e',
  turtleneck: '#22262b',
  polo: '#2f5d50',
  shirt: '#dfe6ee',
  dress: '#7d2f3c',
  trousers: '#4a4a45',
  jeans: '#2e4a73',
  shorts: '#8a7a5c',
  leggings: '#1d1f24',
  joggers: '#5d6167',
  skirt: '#7a3344',
  longskirt: '#39495c',
  sneakers: '#e9e7e1',
  boots: '#4a2c1a',
  shoes: '#241610',
};

type Put = (n: string, m: Mesh, look: any) => Piece;
/**
 * Veste um corpo com as roupas prontas. low = a pele em baixa resolução, em que o pano se apoia; bk = chave do corpo, para não costurar
 * de novo a mesma peça. Devolve as peças, o que some por baixo delas e o corpo já vestido.
 */
export function dress(
  run: Run,
  h: Human,
  low: Mesh,
  list: Wear[],
  put: Put,
  bk: string,
): { parts: Record<string, Piece>; hides: ((v: any) => number)[]; solid: Mesh; worn: string } {
  const all = [...Object.keys(TOPS), ...Object.keys(LEGS), ...Object.keys(SKIRTS), ...FEET];
  for (const c of list) need(c.kind, all, 'roupa');
  const s = h.height / 1.72;
  /* calçado primeiro, para a barra da calça cair sobre ele; depois as roupas, de baixo para cima: cada uma apoia no corpo e no que já foi vestido */
  const order = (k: string) => (LEGS[k] ? 1 : SKIRTS[k] ? 2 : TOPS[k] ? 3 : 0),
    parts: Record<string, Piece> = {},
    hides: ((v: any) => number)[] = [];
  let solid = low,
    worn = bk;
  for (const c of [...list].sort((a, b) => order(a.kind) - order(b.kind))) {
    const k = c.kind,
      col = c.color ?? COLORS[k],
      cut: W.Cut = { ...(TOPS[k] ?? LEGS[k] ?? SKIRTS[k] ?? {}) };
    for (const q of ['sleeve', 'hem', 'neck', 'depth', 'fit', 'leg', 'cuff', 'flare', 'stiff', 'rib', 'thick'] as const)
      if (c[q] !== undefined) (cut as any)[q] = c[q];
    if (c.length !== undefined) {
      if (SKIRTS[k] || LEGS[k]) cut.leg = (cut.leg ?? 1) * c.length;
      else cut.hem = (cut.hem ?? 0.05) + (c.length - 1) * 0.3;
    }
    if (FEET.includes(k)) {
      run.say(NAMES[k]);
      const shoe = keep('s' + bk + k + JSON.stringify(cut), () => shoeOf(h, k as any));
      parts[k] = put(NAMES[k], shoe.mesh, shoe.look(col, c.color2, c.mat));
      hides.push(shoe.hides);
      const base = solid;
      worn += '|' + k + JSON.stringify(cut);
      // sem a pele de dentro do calçado, o tecido sabe para que lado sair
      solid = keep('c' + worn, () =>
        join([
          keepFaces(base, (f) => f.verts.some((v) => !(shoe.hides(attrsAt(base, v)) > -0.05 * s && base.attrs.leg.data[v] > 1.5))),
          ...shoe.proxy,
        ]),
      );
      continue;
    }
    run.say(`Costurando: ${NAMES[k].toLowerCase()}`);
    worn += '|' + k + JSON.stringify(cut);
    const from = solid,
      gm = keep('g' + worn, () => (TOPS[k] ? W.top(h, from, cut) : LEGS[k] ? W.bottom(h, from, cut) : W.skirt(h, from, cut)));
    hides.push(gm.hides);
    // a calça some onde a blusa cobre com folga: nada atravessa e sobra menos malha escondida
    if (TOPS[k])
      for (const b in parts) {
        if (!LEGS[b] && !SKIRTS[b]) continue;
        const q = parts[b],
          m0 = q.mesh;
        q.mesh = keepFaces(m0, (f) => f.verts.some((v) => !((m0.attrs.ry.data[v] ?? 0) > 0 && gm.hides(attrsAt(m0, v)) > 0.004)));
        const bt = parts[b + 'Botao'];
        if (bt && gm.hides(attrsAt(m0, highest(m0))) > 0.03 * s) {
          bt.remove();
          delete parts[b + 'Botao'];
        }
      }
    let mesh = gm.mesh;
    // o corpo daqui em diante inclui esta peça
    solid = keep('c' + worn, () => join([from, displace(mesh, 0.0012)]));
    let look: any;
    if (c.mat) look = c.mat;
    else if (k === 'jeans') {
      const d = mat('denim', { color: col, wash: 0.5, size: 0.0012, coords: 'st' });
      look = { '*': hem(jeanSeams(d, h, c.color2 ?? '#b9853f'), 0.024, c.color2 ?? '#b9853f', 0.8) };
    } else if (k === 'sweater' || k === 'turtleneck') look = { '*': cloths.knit(col), gola: cloths.rib(col), punho: cloths.rib(col) };
    else if (k === 'tshirt' || k === 'tank' || k === 'longsleeve' || k === 'leggings')
      look = { '*': hem(cloths.jersey(col), 0.02, col, 0.1), ...(TOPS[k] ? { gola: cloths.rib(c.color2 ?? col) } : {}) };
    else if (k === 'joggers') look = { '*': cloths.jersey(col), cos: cloths.rib(col), punho: cloths.rib(col) };
    else if (k === 'shirt' || k === 'polo') look = { '*': hem(cloths.cotton(col), 0.012, col, 0.1) };
    else look = { '*': hem(cloths.twill(col), 0.03, col, 0.1) };
    if (cut.neck === 'collar') {
      const cl = keep('k' + worn, () => W.collar(mesh, h)),
        R = h.rest,
        y1 = R.clavicle_L[1] - 0.012 * s,
        y0 = k === 'polo' ? y1 - 0.1 * s : R.thigh_L[1] + 0.02 * s,
        placket = keep('p' + worn, () =>
          mesh
            .region(
              (v) => Math.min(0.0165 * s - Math.abs(v.attr('rx') - 0.002), v.attr('rz') - R.neck[2], v.attr('ry') - y0 + 0.04 * s),
              'carcela',
            )
            .displace(
              (v) =>
                0.0013 *
                S(0.0185 * s, 0.0165 * s, Math.abs(v.attr('rx') - 0.002)) *
                (v.attr('rz') > R.neck[2] && v.attr('ry') > y0 - 0.04 * s ? 1 : 0),
            ),
        );
      mesh = placket;
      if (cl) mesh = join([W.finish(mesh, cut.thick ?? 0.0012), cl]);
      const nb = k === 'polo' ? 2 : 7;
      parts[k] = put(NAMES[k], mesh, look);
      put('Botões', W.buttons(placket, h, y1 - 0.03 * s, y0 + 0.03 * s, nb, 0.0055 * s), mat('plastic', { color: c.color2 ?? '#efeadd' }));
      continue;
    }
    parts[k] = put(NAMES[k], W.finish(mesh, cut.thick ?? 0.0015), look);
    if (k === 'jeans' || k === 'trousers') {
      const b = W.restSpot(mesh, [0, h.rest.thigh_L[1] + 0.1 * s - 0.018 * s, 0.12]);
      parts[k + 'Botao'] = put(
        'Botão da calça',
        cylinder(0.0085 * s, 0.003, { segments: 32, bevel: 0.001, bevelSeg: 2 }).align(b.n, mad(b.p, b.n, 0.0022)),
        mat(k === 'jeans' ? 'copper' : 'plastic', k === 'jeans' ? {} : { color: '#2b2b28' }),
      );
    }
  }
  return { parts, hides, solid, worn };
}
/** esconde a pele que nenhuma fresta mostra */
export function hideUnder(sk: Mesh, hides: ((v: any) => number)[]): Mesh {
  if (!hides.length) return sk;
  const hid = new Uint8Array(sk.nV);
  sk.selVerts((v) => {
    for (const f of hides)
      if (f(v) > 0) {
        hid[v.i] = 1;
        break;
      }
    return false;
  });
  return keepFaces(sk, (f) => f.verts.some((v) => !hid[v]));
}
export function person(run: Run, name = 'Pessoa', o: PersonOpts = {}) {
  const { skin, eyes, lips, hair, brows, beard, clothes, at, rotate, subdiv, ...body } = o,
    list = (clothes ?? ['tshirt', 'jeans', 'sneakers']).map((c) => (typeof c === 'string' ? { kind: c } : c) as Wear);
  // com saia ou vestido, e sempre que faltar uma peça, o corpo usa um macacão liso por baixo
  const legs = list.some((c) => LEGS[c.kind]),
    chest = list.some((c) => TOPS[c.kind]),
    male = (o.gender === 'male' ? 1 : o.gender === 'female' ? 0 : (o.gender ?? 0.5)) > 0.6,
    suit = !legs || (!chest && !male),
    bk = JSON.stringify([body, suit]);
  run.say('Corpo');
  const h = keep('h' + bk + (subdiv ?? 1), () => human({ ...body, suit, subdiv: subdiv ?? 1 })),
    // as roupas se apoiam no corpo já alisado pelo macacão
    low = keep('l' + bk, () => human({ ...body, suit: true, subdiv: 0 }).skin),
    s = h.height / 1.72,
    g = run.group(name, { at, rotate }),
    put = (n: string, m: Mesh, look: any): Piece => run.add(n, m, look, { parent: g.name });
  const { parts, hides, solid, worn } = dress(run, h, low, list, put, bk);
  /* pele */
  run.say('Pele e rosto');
  const sk = hideUnder(h.skin, hides);
  const race = typeof o.race === 'string' ? o.race : '',
    tone =
      typeof skin === 'string'
        ? { color: skin }
        : { color: { asian: '#d6ab86', african: '#7a4d33', caucasian: '#d2a488' }[race] ?? '#c0906f', ...(skin ?? {}) },
    H: HairOpts = typeof hair === 'string' ? { style: hair as any } : { ...(hair ?? {}) };
  H.style ??= male ? 'short' : 'long';
  need(H.style, ['buzz', 'short', 'side', 'bob', 'long', 'wavy', 'curly', 'afro', 'ponytail', 'bun', 'bald'], 'penteado');
  const age = o.age ?? 27,
    [hc, ht] = tint(H.color, age > 68 ? 'gray' : race === 'african' || race === 'asian' ? 'black' : 'brown'),
    bd = beard === true ? 'short' : beard,
    bo = typeof bd === 'object' ? bd : bd ? { length: { stubble: 0.0022, short: 0.011, full: 0.034 }[bd as string] ?? 0.011 } : null,
    bc = tint(
      (typeof bd === 'object' && bd.color) || H.color,
      age > 68 ? 'gray' : race === 'african' || race === 'asian' ? 'black' : 'brown',
    )[0];
  let sm = mat('skin', tone as any).glsl(
    `float k=smoothstep(0.10,0.80,attr('scalp')+0.22*noise(vec3(P.x*1100.0,P.y*180.0,P.z*180.0))+0.12*noise(P*160.0))*$cap, b=smoothstep(0.1,0.8,attr('beard'))*$bs, w=smoothstep(0.2,0.9,attr('brow'))*0.35; s.color=mix(s.color,$hc*0.8,k*0.82); s.color=mix(s.color,mix(s.color,$bc,0.75),b*0.6); s.color=mix(s.color,$hc,w); s.rough=mix(s.rough,0.75,k);`,
    { hc, bc, cap: H.style === 'bald' ? 0.12 : 1, bs: bo ? 1 : male ? 0.12 : 0 },
    { label: 'Raiz dos pelos' },
  );
  if (lips)
    sm = sm.glsl(
      `float l=smoothstep(0.16,0.46,attr('lip')); s.color=mix(s.color,$c*(0.9+0.2*noise(P*900.0)),l*0.8); s.rough=mix(s.rough,0.34,l);`,
      { c: lips },
      { label: 'Batom' },
    );
  parts.skin = put('Pele', sk, { '*': sm.res(1.6) });
  parts.eyes = put(
    'Olhos',
    h.eyes,
    mat('eye', { iris: EYES[eyes ?? ''] ?? eyes ?? EYES[race === 'african' || race === 'asian' ? 'darkbrown' : 'brown'] }),
  );
  parts.teeth = put('Dentes', h.teeth, mat('porcelain', { color: '#e6dccb' }));
  parts.tongue = put('Língua', h.tongue, mat({ color: '#a5544c', rough: 0.4 }));
  const dark = mat('hair', { color: hc, tip: hc, vary: 0.4, rough: 0.5 });
  parts.lashes = put(
    'Cílios',
    keep('ci' + bk, () => lashesOf(h, male ? 0.8 : 1)),
    mat('hair', { color: '#15100d', tip: '#15100d' }),
  );
  const f = h.face,
    M = h.frames.head,
    face = keepFaces(h.skin, (q) => q.verts.some((v) => h.skin.attrs.brow.data[v] > 0 || h.skin.attrs.beard.data[v] > 0)),
    turn = (d: V3) => norm(xfd(M, d));
  if (brows !== false) {
    const spots = scatter(face, 2600, { seed: 4, density: (v) => browAt(f, v.attr('rx'), v.attr('ry'), v.attr('rz'))[0] ** 1.3 });
    parts.brows = put(
      'Sobrancelhas',
      groom(spots, {
        segments: 5,
        width: 0.00042,
        tip: 0.2,
        volume: 0.0012,
        collide: low,
        lock: (q) => {
          const r = restOf(face, q),
            [, dx, dy] = browAt(f, r[0], r[1], r[2]);
          return { len: 0.0075 * s * (0.7 + 0.5 * q.r), comb: turn([dx, dy, 0]), lift: 0.16, fall: 0 };
        },
      }),
      brows ? mat('hair', { color: brows, tip: brows }) : dark,
    );
  }
  if (bo) {
    const L = (bo.length ?? 0.011) * s,
      full = L > 0.02,
      spots = scatter(face, L < 0.004 ? 9000 : 6500, { seed: 8, density: (v) => S(0.15, 0.75, v.attr('beard')) });
    parts.beard = put(
      'Barba',
      groom(spots, {
        segments: full ? 10 : 4,
        width: L < 0.004 ? 0.0003 : 0.0006,
        tip: 0.3,
        volume: full ? 0.008 : 0.003,
        collide: low,
        frizz: full ? 0.16 : 0.05,
        clump: full ? 0.45 : 0.15,
        clumpSize: 0.009,
        wave: full ? 0.0015 : 0,
        waveLen: 0.02,
        lock: (q) => {
          const r = restOf(face, q),
            [a, e] = headAngles(f, r[0], r[1], r[2]);
          return {
            len: L * (0.6 + 0.6 * q.r) * (0.5 + 0.5 * S(80, 20, a)) * (e > -30 ? 0.7 : 1),
            comb: turn([r[0] * 4, -1, 0.15]),
            lift: 0.3,
            fall: 0.12,
          };
        },
      }),
      mat('hair', { color: bc, tip: bc, vary: 0.6 }),
    );
  }
  if (H.style !== 'bald') {
    run.say('Penteando o cabelo');
    const m = keep('hr' + worn + JSON.stringify(H), () => hairOf(h, h.skin, solid, H))!;
    if (m) parts.hair = put('Cabelo', m[0], mat('hair', { color: hc, tip: H.tip ?? ht, vary: 0.55 }));
    if (m?.[1]) parts.tie = put('Elástico', m[1], mat('fabric', { color: '#1b1b1d' }));
  }
  return { group: g, name: g.name, human: h, joints: h.joints, height: h.height, parts, solid };
}

/* ---------- calçados ---------- */
function shoeOf(h: Human, kind: 'sneakers' | 'boots' | 'shoes') {
  const s = h.height / 1.72,
    out: Record<string, Mesh[]> = {},
    /** versão simples, só para as roupas apoiarem */ proxy: Mesh[] = [],
    push = (k: string, m: Mesh, M: M4) => (out[k] ??= []).push(m.transform(M).group(k));
  const shaft = (kind === 'boots' ? 0.17 : 0.055) * s;
  for (const sd of ['_L', '_R']) {
    const sg = sd === '_L' ? 1 : -1,
      an = h.rest['foot' + sd],
      T = h.tights,
      hit: V3[] = [];
    // medidas do pé em repouso
    for (let i = 0; i < T.nV; i++) {
      const x = T.attrs.rx.data[i],
        y = T.attrs.ry.data[i],
        z = T.attrs.rz.data[i];
      if (x * sg > 0 && y < an[1] * 1.02) hit.push([x, y, z]);
    }
    let back = hit[0],
      toe = hit[0];
    for (const p of hit) {
      if (p[2] < back[2]) back = p;
      if (p[2] > toe[2]) toe = p;
    }
    const L = Math.hypot(toe[0] - back[0], toe[2] - back[2]) + 0.012 * s,
      dir = norm([toe[0] - back[0], 0, toe[2] - back[2]]),
      yaw = Math.atan2(dir[0], dir[2]),
      // sapato modelado com calcanhar em z=0, ponta em +z, sola em y=0; parte de fora do pé em +x·sg
      B = rotationAxis([0, 1, 0], yaw),
      heel: V3 = [back[0] - dir[0] * 0.007 * s, 0, back[2] - dir[2] * 0.007 * s];
    B[12] = heel[0];
    B[14] = heel[2];
    const F = h.frames['foot' + sd],
      M = mulM(F, B),
      u = L / 0.27,
      ankle = invP(B, an);
    const line: V3[] = [
      [0, 0.034 * u, 0.034 * u],
      [0.002 * sg * u, 0.036 * u, 0.09 * u],
      [0.005 * sg * u, 0.034 * u, 0.15 * u],
      [0.004 * sg * u, 0.031 * u, 0.2 * u],
      [-0.002 * sg * u, 0.027 * u, 0.236 * u],
    ];
    const rad = kind === 'shoes' ? [0.034, 0.036, 0.041, 0.038, 0.028] : [0.037, 0.039, 0.045, 0.043, 0.034],
      wide = (P: V3[], r: number[], e = 0) =>
        sdf.union(
          P.slice(0, -1).map((p, i) => sdf.capsule(p, P[i + 1], (r[i] + e) * u, (r[i + 1] + e) * u)),
          { round: 0.006 * u },
        );
    const top: V3 = [ankle[0], shaft + 0.035 * s, ankle[2] - 0.004 * u],
      leg = (e: number) =>
        sdf.capsule(
          [ankle[0], 0.05 * u, ankle[2] + 0.006 * u],
          [top[0], top[1] + 0.05, top[2]],
          (0.036 + e) * u,
          (kind === 'boots' ? 0.05 + e : 0.038 + e) * u,
        ),
      instep = (e: number) =>
        sdf.capsule([ankle[0], 0.074 * u, ankle[2] + 0.012 * u], [0.002 * sg, 0.045 * u, 0.17 * u], (0.032 + e) * u, (0.03 + e) * u),
      volume = (e: number) =>
        wide(line, rad, e)
          .add(instep(e), { round: 0.02 * u })
          .add(leg(e), { round: 0.026 * u }),
      cutTop = sdf.plane([0, 1, 0.16], (top[1] - 0.006) * 0.987 + ankle[2] * 0.158),
      // o cabedal termina dentro da sola, nunca por baixo dela
      base0 = (kind === 'sneakers' ? 0.0066 : 0.0165) * u;
    let upper = volume(0.0)
      .and(sdf.plane([0, -1, 0], -base0), { round: 0.004 * u })
      .and(cutTop, { round: 0.003 })
      .sub(volume(-0.0042).and(sdf.plane([0, -1, 0], -base0 - 0.006 * u)), { round: 0.0012 });
    push('cabedal', upper.mesh({ res: 0.0031 * u }), M);
    // apoio das roupas: o calçado sem degrau na boca, afinando até a canela
    const pe = kind === 'shoes' ? 0.002 : 0.005,
      lr = ((kind === 'boots' ? 0.05 : 0.038) + pe) * u,
      mouth: V3 = [ankle[0], top[1] + (kind === 'shoes' ? 0 : 0.012) * u, ankle[2]];
    proxy.push(
      wide(line, rad, pe)
        .add(instep(pe), { round: 0.02 * u })
        .add(sdf.capsule([ankle[0], 0.05 * u, ankle[2] + 0.006 * u], mouth, (0.036 + pe) * u, lr), { round: 0.026 * u })
        .add(sdf.capsule(mouth, [mouth[0], mouth[1] + 0.085 * s, mouth[2]], lr, 0.012 * s))
        .and(sdf.plane([0, -1, 0], 0))
        .mesh({ res: 0.0075 * u })
        .transform(M),
    );
    if (kind !== 'shoes') {
      // língua: fecha o vão por baixo do cadarço e sobra um pouco acima da boca
      const lip = (kind === 'boots' ? 0.012 : 0.02) * u,
        tongue = volume(-0.0008)
          .sub(volume(-0.0062))
          .and(sdf.box(0.054 * u, 0.3, 0.17 * u, 0.012 * u).at(ankle[0] * 0.5, 0.12, ankle[2] + 0.105 * u), { round: 0.004 * u })
          .and(sdf.plane([0, 1, 0.16], (top[1] + lip) * 0.987 + ankle[2] * 0.158), { round: 0.004 });
      push('lingua', tongue.mesh({ res: 0.0031 * u }), M);
    }
    // sola: contorno do pé, um pouco maior, extrudado com a quina roliça
    const print = (e: number, z1 = 1): V2[] => {
      const n = 26,
        side = (sg2: number) =>
          Array.from({ length: n + 1 }, (_, i): V2 => {
            const t = (i / n) * z1 * (line.length - 1),
              k = Math.min(line.length - 2, Math.floor(t)),
              q = t - k,
              w = q * q * (3 - 2 * q);
            return [lerp(line[k][0], line[k + 1][0], q) + sg2 * (lerp(rad[k], rad[k + 1], w) + e) * u, lerp(line[k][2], line[k + 1][2], q)];
          }),
        cap = (p: V3, r: number, from: number): V2[] =>
          Array.from({ length: 15 }, (_, i): V2 => {
            const a = from + (Math.PI * (i + 1)) / 16;
            return [p[0] + Math.cos(a) * (r + e) * u, p[2] + Math.sin(a) * (r + e) * u];
          });
      return [...side(1), ...(z1 < 1 ? [] : cap(line[4], rad[4], 0)), ...side(-1).reverse(), ...cap(line[0], rad[0], Math.PI)];
    };
    const slab = (P: V2[], y: number, th: number, r = 0.0025) =>
      extrudeShape(
        P.map(([x, z]): V2 => [x, -z]),
        th,
        { axis: 'y', bevel: r * u, bevelSegments: 3, smooth: 50 },
      ).move(0, y, 0);
    if (kind === 'sneakers') {
      push('sola', slab(print(0.0035), 0.0045 * u, 0.0195 * u, 0.004), M);
      push('solado', slab(print(0.0022), 0, 0.006 * u, 0.0012), M);
    } else {
      const hh = (kind === 'boots' ? 0.012 : 0.013) * u;
      push('sola', slab(print(kind === 'boots' ? 0.0035 : 0.0015), hh, (kind === 'boots' ? 0.012 : 0.006) * u, 0.002), M);
      push('salto', slab(print(kind === 'boots' ? 0.002 : 0.0005, 0.26), 0, hh + 0.001 * u, 0.0008), M);
    }
    // cadarço sobre o peito do pé
    if (kind !== 'shoes' || true) {
      const rows = kind === 'boots' ? 7 : 5,
        surf = volume(0.0012),
        lay = (x: number, t: number): V3 => {
          // procura a superfície ao longo da subida do peito do pé
          const z = lerp(0.175 * u, ankle[2] + 0.052 * u, Math.min(1, t)),
            yy = t > 1 ? (t - 1) * 0.075 * s : 0;
          let p: V3 = t > 1 ? [ankle[0] + x, 0.115 * u + yy, ankle[2] + 0.1 * u] : [x, 0.2, z];
          const d: V3 = t > 1 ? [0, 0, -1] : [0, -1, 0];
          for (let i = 0; i < 40; i++) {
            const q = surf.dist(p);
            if (q < 0.0004) break;
            p = mad(p, d, Math.max(q * 0.8, 0.0004));
          }
          return p;
        };
      const tl = kind === 'boots' ? 1.9 : 1,
        lace: Mesh[] = [];
      for (let i = 0; i < rows; i++) {
        const t0 = (i / (rows - 1)) * tl,
          t1 = Math.min(tl, ((i + 1) / (rows - 1)) * tl),
          w = 0.017 * u;
        for (const q of i < rows - 1 ? [1, -1] : [1]) {
          const pts: V3[] = Array.from({ length: 7 }, (_, j) => {
            const a = j / 6,
              p = lay(lerp(-w * q, w * q, a), i < rows - 1 ? lerp(t0, t1, a) : t0);
            return [p[0], p[1] + 0.0008 + (q > 0 ? 0.0014 : 0) * Math.sin(a * Math.PI), p[2]];
          });
          lace.push(tube(pts, { radius: 0.0021 * u, segments: 8 }));
        }
      }
      push('cadarco', join(lace), M);
    }
  }
  const mesh = join(Object.values(out).flat()),
    hides = (v: any) => (v.attr('leg') > 1.6 ? shaft + 0.01 * s - v.attr('ry') : -9);
  const look = (c: string, c2?: string, over?: Mat) => ({
    cabedal:
      over ?? (kind === 'sneakers' ? mat('fabric', { color: c, color2: c, size: 0.0012, depth: 0.6 }) : mat('leather', { color: c })),
    ...(kind === 'shoes'
      ? {}
      : { lingua: over ?? (kind === 'sneakers' ? cloths.jersey(shadeOf(c, 0.94)) : mat('leather', { color: shadeOf(c, 0.92) })) }),
    sola: mat('rubber', { color: c2 ?? (kind === 'sneakers' ? '#f1efe9' : '#1c1613') }),
    ...(kind === 'sneakers' ? { solado: mat('rubber', { color: '#b58a5a' }) } : { salto: mat('rubber', { color: c2 ?? '#1c1613' }) }),
    cadarco: cloths.twill(c2 ?? (kind === 'sneakers' ? '#f4f2ec' : '#2a1a10')),
  });
  return { mesh, look, hides, proxy };
}
/** leitura dos atributos de um vértice, no formato que as medidas de roupa esperam */
const attrsAt = (m: Mesh, i: number) => ({ i, attr: (k: string) => m.attrs[k]?.data[i] ?? 0 }) as any;
const highest = (m: Mesh) => {
  let b = 0;
  for (let i = 1; i < m.nV; i++) if (m.attrs.ry.data[i] > m.attrs.ry.data[b]) b = i;
  return b;
};
const mulM = (a: M4, b: M4): M4 => {
  const r = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) r[4 * c + l] += a[4 * k + l] * b[4 * c + k];
  return r as unknown as M4;
};
const invP = (B: M4, p: V3): V3 => {
  const q: V3 = [p[0] - B[12], p[1] - B[13], p[2] - B[14]];
  return [B[0] * q[0] + B[1] * q[1] + B[2] * q[2], B[4] * q[0] + B[5] * q[1] + B[6] * q[2], B[8] * q[0] + B[9] * q[1] + B[10] * q[2]];
};
