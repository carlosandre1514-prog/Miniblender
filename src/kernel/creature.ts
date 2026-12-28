/**
 * Corpo de criatura humanoide: parte do corpo humano e muda proporções e rosto em repouso, antes da pose, sem trocar a malha, as
 * juntas nem os pesos. O esqueleto continua o mesmo: roupa, pegada de arma e movimentos prontos servem num oni de 2,40 m e num
 * goblin de 1,20 m. Aqui também ficam o enxerto (cauda que nasce da pele, sem emenda) e as dobras de pele.
 */
import type { Reshape, RestBody } from './human.ts';
import { type V3, add, clamp, cross, dot, lerp, mad, mix, mul, norm, perp, smoothstep, sub, TAU } from './math.ts';
import { Mesh } from './mesh.ts';
import { smoothVerts } from './ops.ts';
import { type CPt, type Curve, toCurve } from './curve.ts';

/** multiplica o tamanho de uma parte: número = tudo; long = comprimento, thick = grossura, wide e deep = largura e profundidade */
export type Size = number | { long?: number; thick?: number; wide?: number; deep?: number };
export const BODY_PARTS = [
  'head',
  'neck',
  'shoulders',
  'chest',
  'belly',
  'hips',
  'upperarm',
  'forearm',
  'hand',
  'fingers',
  'thigh',
  'shin',
  'foot',
  'toes',
] as const;
export type BodyPart = (typeof BODY_PARTS)[number];
/** atalhos: arms = braço, antebraço e mão; legs = coxa e canela; torso = peito, barriga e quadril */
const SHORT: Record<string, BodyPart[]> = {
  arms: ['upperarm', 'forearm'],
  legs: ['thigh', 'shin'],
  torso: ['chest', 'belly', 'hips'],
  hands: ['hand'],
  feet: ['foot'],
};
export type Sizes = Partial<Record<BodyPart | 'arms' | 'legs' | 'torso' | 'hands' | 'feet', Size>>;
const PART_OF: [RegExp, BodyPart][] = [
  [/^(root|spine05|pelvis)/, 'hips'],
  [/^spine0[43]/, 'belly'],
  [/^(spine0[21]|breast)/, 'chest'],
  [/^neck/, 'neck'],
  [/^(clavicle|shoulder)/, 'shoulders'],
  [/^upperarm/, 'upperarm'],
  [/^lowerarm/, 'forearm'],
  [/^(wrist|metacarpal)/, 'hand'],
  [/^finger/, 'fingers'],
  [/^upperleg/, 'thigh'],
  [/^lowerleg/, 'shin'],
  [/^foot/, 'foot'],
  [/^toe/, 'toes'],
];
const TRUNK: BodyPart[] = ['head', 'neck', 'chest', 'belly', 'hips'];

/** Rosto de monstro. As medidas são em distâncias de olho (do meio do rosto até a pupila, uns 3 cm numa pessoa). */
export interface FaceShape {
  /** focinho: 0 humano, 1 macaco, 2 a 3 lobo e lagarto */ snout?: number;
  /** largura e altura da ponta do focinho, 1 = da largura da boca */ snoutWide?: number;
  snoutTall?: number;
  /** quanto a ponta do focinho desce (positivo) ou sobe */ snoutDrop?: number;
  /** boca rasgada até a bochecha, 0 a 1 (a forma mouth-scale-horiz abre um furo no canto quando passa de 1) */ mouth?: number;
  /** arcada das sobrancelhas saltada, 0 a 1 */ brow?: number;
  /** maçãs do rosto, 0 a 1 */ cheek?: number;
  /** mandíbula larga e pesada, 0 a 1 */ jaw?: number;
  /** queixo para a frente dos dentes de cima, 0 a 1 */ underbite?: number;
  /** estica a orelha: 0 humana, 1 de elfo, 3 de goblin */ ears?: number;
  /** para onde a ponta da orelha vai: graus acima da horizontal e para trás */ earUp?: number;
  earBack?: number;
  /** sem orelha (as de bicho são peças à parte) */ earless?: boolean;
  /** tamanho dos olhos, 1 = humano (até 1.45; some com shape eye-scale para ir além) */ eyes?: number;
  /** graus que o canto de fora do olho sobe */ tilt?: number;
  /** leva os olhos para os lados da cabeça, 0 a 1 */ apart?: number;
  /** crânio: 1 enorme, 0 humano, -1 baixo e comprido como o de bicho */ skull?: number;
  /** crista de osso ao longo do alto da cabeça, 0 a 1 */ crest?: number;
  /** testa que foge para trás, 0 a 1 */ slope?: number;
}
const both = (s: Size | undefined, long: number, thick: number): Size | undefined =>
  s === undefined ? undefined : typeof s === 'number' ? s : { long, thick, ...s };
/** tamanhos por parte, com os atalhos desfeitos */
export function partSizes(o: Sizes): Partial<Record<BodyPart, Size>> {
  const r: Partial<Record<BodyPart, Size>> = {};
  for (const k in o) {
    if (!(BODY_PARTS as readonly string[]).includes(k) && !SHORT[k])
      throw new Error(`criatura: não existe a parte "${k}". Use: ${[...BODY_PARTS, ...Object.keys(SHORT)].join(', ')}.`);
    for (const q of SHORT[k] ?? []) r[q] = both((o as any)[k], 1, 1);
  }
  for (const k of BODY_PARTS) if (o[k] !== undefined) r[k] = o[k];
  return r;
}
const gauss = (d: number) => Math.exp(-d * d),
  S = smoothstep;

/** distância de um ponto a uma linha quebrada, e quanto dela já passou (0 a 1) */
export function toPath(x: number, y: number, L: readonly (readonly number[])[]): [number, number] {
  let best = Infinity,
    at = 0;
  const n = L.length - 1;
  if (!n) return [Math.hypot(x - L[0][0], y - L[0][1]), 0];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = L[i],
      ux = L[i + 1][0] - ax,
      uy = L[i + 1][1] - ay,
      t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)),
      d = Math.hypot(x - ax - ux * t, y - ay - uy * t);
    if (d < best) {
      best = d;
      at = (i + t) / n;
    }
  }
  return [best, at];
}
const BROW = [
    [0.12, 0.42],
    [0.55, 0.62],
    [1.1, 0.86],
    [1.7, 0.86],
    [2.2, 0.45],
  ],
  CHEEK = [
    [0.8, -1.05],
    [1.3, -0.95],
    [1.85, -0.7],
    [2.25, -0.35],
  ];

/** altura da linha da boca, em distâncias de olho */
const MOUTH = -2.57,
  /** contorno do rosto visto de cima, na altura da boca */ bow = (x: number) => 1.08 - 0.42 * x * x - 0.05 * x ** 4,
  /** quanto cada ponto da boca vai para o lado quando ela rasga */ rip = (x: number) => 0.62 * S(0.15, 0.95, x) * S(2.35, 1.0, x);

/** leva um ponto da cabeça (olhos em x = ±1, y = 0, z = 0; z para a frente) para a forma pedida */
function faceWarp(f: FaceShape, wide = 0): (p: V3, ear: number) => V3 {
  const snout = f.snout ?? 0,
    grin = clamp(f.mouth ?? 0),
    lips = 0.8 + 0.165 * wide,
    corner = lips + grin * rip(lips),
    sw = 0.95 * (f.snoutWide ?? 1),
    sh = f.snoutTall ?? 0.75,
    drop = f.snoutDrop ?? 0,
    brow = f.brow ?? 0,
    cheek = f.cheek ?? 0,
    jaw = f.jaw ?? 0,
    under = f.underbite ?? 0,
    ears = f.ears ?? 0,
    eu = ((f.earUp ?? 35) * Math.PI) / 180,
    eb = ((f.earBack ?? 35) * Math.PI) / 180,
    tip: V3 = [Math.cos(eu) * Math.cos(eb), Math.sin(eu), -Math.cos(eu) * Math.sin(eb)],
    eyes = clamp(f.eyes ?? 1, 0.6, 1.45),
    tilt = ((f.tilt ?? 0) * Math.PI) / 180,
    apart = f.apart ?? 0,
    skull = f.skull ?? 0,
    crest = f.crest ?? 0,
    slope = f.slope ?? 0;
  return (p, ear) => {
    if (p[1] < -9) return p;
    const g = p[0] < 0 ? -1 : 1;
    let x = Math.abs(p[0]),
      [, y, z] = p;
    const front = S(-1.5, 0.35, z),
      dx = x - 1,
      r = Math.hypot(dx, y, z * 0.8),
      // o olho e as pálpebras andam juntos, inteiros
      still = 1 - S(0.52, 1.05, r);
    if (eyes !== 1 || tilt) {
      const w = 1 - S(0.5, 1.55, r),
        k = 1 + (eyes - 1) * w,
        c = Math.cos(tilt * w),
        s = Math.sin(tilt * w);
      [x, y, z] = [1 + (dx * c - y * s) * k, (dx * s + y * c) * k, z * k];
    }
    if (brow && front) {
      const [d, t] = toPath(x, y, BROW),
        w = brow * gauss(d / 0.4) * front * (0.75 + 0.25 * Math.sin(Math.PI * t));
      z += 0.42 * w;
      x += 0.16 * w * t;
      y -= 0.1 * w * (1 - t);
    }
    if (cheek && front) {
      const [d, t] = toPath(x, y, CHEEK),
        w = cheek * gauss(d / 0.42) * S(-2.4, -0.4, z);
      z += 0.26 * w * (1 - 0.6 * t);
      x += 0.34 * w * (0.4 + 0.6 * t);
    }
    if (slope) {
      const w = slope * S(0.7, 3.4, y) * S(-3.5, 0.6, z);
      z -= 0.95 * w;
      y -= 0.35 * w;
    }
    if (skull) {
      const w = skull * S(0.35, 2.6, y - 0.32 * Math.min(0, z + 0.4));
      x *= 1 + (skull < 0 ? 0.1 : 0.34) * w;
      y += (skull < 0 ? 1.35 : 1.15) * w * S(0.2, 3.4, y);
      z = -1.5 + (z + 1.5) * (1 + (skull < 0 ? -0.05 : 0.36) * w);
    }
    if (crest) {
      const w = crest * gauss(x / 0.42) * S(0.9, 2.9, y - 0.25 * z);
      y += 0.55 * w;
      z -= 0.12 * w;
    }
    if (jaw) {
      const w = jaw * S(-1.1, -3.0, y) * S(-6.4, -4.2, y) * S(-3.4, -1.7, z);
      x *= 1 + 0.42 * w;
      y -= 0.34 * w * S(-1.8, -3.6, y);
      z += 0.16 * w * front;
    }
    if (grin && y < -1 && y > -4.4 && z > -1.8) {
      // o canto da boca corre pela bochecha, acompanhando a curva dela
      const to = x + grin * rip(x) * S(-4.2, -3.1, y) * S(-1.25, -2.0, y) * S(-1.7, -0.5, z);
      z += bow(to) - bow(x);
      x = to;
    }
    if (under) {
      const w = under * S(-2.15, -2.75, y) * S(-5.2, -3.9, y) * S(-2.6, -0.2, z);
      z += 0.62 * w;
      y += 0.16 * w;
    }
    if (snout) {
      // A frente (nariz e lábios) vira a ponta do focinho; dali até a bochecha a pele estica e vira a parede dele. O canto da boca
      // cai nessa parede, perto da base, e a boca fica rasgada como a de bicho.
      const a = lerp(0.42 * corner, 0.74, S(-2.05, -1.6, y)),
        t = clamp((x - a) / (2.25 - a)),
        g = (1 - t) ** 2.6 * (1 - 0.25 * gauss((t - 0.08) / 0.1)),
        base = Math.max(1.45, 1.12 * sw),
        wall = x < a ? (sw * x) / a : lerp(sw, base, 1 - g) + (2.25 - base) * S(0.42, 1, t),
        // por baixo do queixo, só o que está na frente vai junto; por dentro da boca vai tudo
        near = lerp(S(-1.5, 0.3, z), S(-3.4, -1.9, z), S(-3.9, -3.3, y)),
        q = S(0.28, -1.1, y) * S(-5.2, -4.3, y) * near * (1 - still),
        k = q * Math.min(1, snout);
      if (x < 2.25) x = lerp(x, wall * (1 - 0.14 * S(-2.5, -2.9, y) * g), k);
      // a ponta é redonda vista de cima, e o queixo fica um pouco para trás
      z += snout * q * g * (1 - 0.15 * S(-2.6, -3.7, y)) - 0.5 * k * Math.min(1, (x / sw) ** 2) * g;
      y = MOUTH + (y - MOUTH) * (1 - k * lerp(0.35, 1, g) * (y > MOUTH ? 1 - sh : 1 - 0.62 * sh)) - drop * k * g;
    }
    if (apart) {
      const w = apart * (1 - S(0.55, 1.9, r));
      x += 0.5 * w;
      z -= 0.62 * w;
    }
    if (ear) {
      if (ears && !f.earless) {
        // só a parte solta da orelha estica; o pé dela fica na cabeça
        const q = clamp((y + 1.0) / 1.45),
          o = S(2.02, 2.55, x),
          w = 0.85 * S(0.3, 0.62, ear) * ears * q * q * (0.04 + 0.96 * o);
        x += tip[0] * w;
        y += tip[1] * w;
        z += tip[2] * w;
      }
    }
    return [g * x, y, z];
  };
}

/** leva um ponto do rosto de referência (em distâncias de olho, a partir do meio dos olhos) para o rosto com esta forma */
export const faceMap = (f: FaceShape | undefined, mouth = 0): ((p: V3) => V3) => {
  const w = f ? faceWarp(f, mouth) : null;
  return (p) => (w ? w(p, 0) : p);
};
/** muda o corpo humano em repouso: size aumenta ou encolhe cada parte, face mexe no rosto */
export function reshape(o: {
  size?: Sizes;
  face?: FaceShape;
  /** a forma mouth-scale-horiz usada no corpo */ mouth?: number;
}): (b: RestBody) => Reshape {
  const size = partSizes(o.size ?? {});
  return (b) => {
    const n = b.bones.length,
      part = b.bones.map((q) => PART_OF.find(([r]) => r.test(q))?.[1] ?? 'head'),
      to: V3[] = [],
      axis: V3[] = [],
      k: [V3, number][] = [];
    const affine = (i: number, p: V3): V3 => {
      const d = sub(p, b.at[i]),
        [s, long] = k[i],
        a = axis[i];
      // no tronco, largura, altura e profundidade; nos membros, comprimento no eixo do osso e grossura em volta dele
      if (long === 0) return add(to[i], [d[0] * s[0], d[1] * s[1], d[2] * s[2]]);
      return add(to[i], mad(mul(d, s[0]), a, dot(d, a) * (long - s[0])));
    };
    for (let i = 0; i < n; i++) {
      const q = part[i],
        base = q === 'fingers' ? size.hand : q === 'toes' ? size.foot : undefined,
        own = size[q],
        read = (z: Size | undefined): [number, number, number, number] => {
          if (z === undefined) return [1, 1, 1, 1];
          if (typeof z === 'number') return [z, z, z, z];
          const t = z.thick ?? 1;
          return [z.wide ?? t, z.long ?? 1, z.deep ?? t, t];
        },
        A = read(own),
        B = read(base),
        [w, l, d, t] = A.map((x, c) => x * B[c]);
      axis[i] = norm(sub(b.end[i], b.at[i]));
      k[i] = TRUNK.includes(q) ? [[w, l, d], 0] : [[t, t, t], l];
      to[i] = b.parent[i] < 0 ? b.at[i] : affine(b.parent[i], b.at[i]);
    }
    const mark = () => new Float32Array(b.count),
      attrs = { hx: mark(), hy: mark(), hz: mark() },
      bi = (q: string) => b.bones.indexOf(q),
      eL = affine(bi('eye.L'), b.at[bi('eye.L')]),
      eR = affine(bi('eye.R'), b.at[bi('eye.R')]),
      e = Math.abs(eL[0] - eR[0]) / 2,
      c = mix(eL, eR, 0.5),
      warp = o.face && Object.values(o.face).some((v) => v) ? faceWarp(o.face, o.mouth) : null,
      ear = b.mask('ear'),
      head = (p: V3, r: number): V3 => {
        if (!warp) return p;
        const q = warp([(p[0] - c[0]) / e, (p[1] - c[1]) / e, (p[2] - c[2]) / e], r);
        return [c[0] + q[0] * e, c[1] + q[1] * e, c[2] + q[2] * e];
      };
    return {
      point: (p, v) => {
        let x = 0,
          y = 0,
          z = 0,
          w = 0;
        for (let q = 0; q < 4; q++) {
          const s = b.w[4 * v + q];
          if (!s) continue;
          const r = affine(b.j[4 * v + q], p);
          x += s * r[0];
          y += s * r[1];
          z += s * r[2];
          w += s;
        }
        const q: V3 = w ? [x / w, y / w, z / w] : p;
        // lugar no rosto de referência, antes da forma: é onde chifre, presa, ruga e pintura se apoiam
        attrs.hx[v] = (q[0] - c[0]) / e;
        attrs.hy[v] = (q[1] - c[1]) / e;
        attrs.hz[v] = (q[2] - c[2]) / e;
        return head(q, (ear[v] ?? 0) / 255);
      },
      joint: (p, i, end) => {
        const q = end ? affine(i, p) : to[i];
        return part[i] === 'head' && i !== bi('head') ? head(q, 0) : q;
      },
      attrs,
    };
  };
}

/** Dobra de pele, ruga, veia ou crista, desenhada no rosto ou no corpo de referência e levada junto com a forma. */
export interface Fold {
  /** por onde passa, em (x, y) vistos de frente */ at: readonly (readonly number[])[];
  /** meia largura */ r: number;
  /** altura; negativa cava */ h: number;
  /** sulco com as beiras levantadas (padrão), ou só um cordão */ cord?: boolean;
  /** só deste lado (x positivo = esquerda dele); sem isso, espelha */ one?: boolean;
  /** some nas pontas (padrão: sim) */ fade?: boolean;
}
/** altura das dobras num ponto do plano de referência */
export function foldAt(F: readonly Fold[], x: number, y: number): number {
  let h = 0;
  for (const f of F) {
    const X = f.one ? x : Math.abs(x),
      [d, t] = toPath(X, y, f.at),
      q = d / f.r;
    if (q > 4) continue;
    const end = f.fade === false ? 1 : S(-0.02, 0.22, t) * S(1.02, 0.78, t);
    h += f.h * end * (f.cord ? gauss(q) : gauss(q) - 0.42 * gauss((q - 1.75) / 0.8));
  }
  return h;
}

/** faces de um pedaço da malha: a borda, em ordem */
function rimOf(m: Mesh, F: Set<number>): number[] {
  const next = new Map<number, number>(),
    seen = new Set<string>();
  for (const f of F) {
    const L = m.face(f);
    L.forEach((a, i) => seen.add(a + '>' + L[(i + 1) % L.length]));
  }
  for (const f of F) {
    const L = m.face(f);
    L.forEach((a, i) => {
      const b = L[(i + 1) % L.length];
      if (!seen.has(b + '>' + a)) next.set(a, b);
    });
  }
  const first = next.keys().next().value as number,
    r = [first];
  for (let v = next.get(first)!; v !== first; v = next.get(v)!) {
    if (v === undefined || r.length > next.size) throw new Error('enxerto: a área escolhida não é um pedaço único da pele.');
    r.push(v);
  }
  if (r.length !== next.size) throw new Error('enxerto: a área escolhida tem um furo.');
  return r;
}
/**
 * Enxerto: as faces escolhidas viram a raiz de um galho que cresce pela curva, na mesma malha. Subdividindo depois, a cauda sai da
 * pele sem emenda. O atributo `name` vale 0 na raiz e 1 na ponta.
 */
export function graft(
  m: Mesh,
  faces: Iterable<number>,
  path: Curve | CPt[],
  o: { name: string; rings?: number; ease?: number; section?: (t: number, a: number) => number; group?: string },
): Mesh {
  const F = new Set(faces),
    rim = rimOf(m, F),
    n = rim.length,
    c = toCurve(path),
    K = o.rings ?? 16,
    P = Array.from(m.P),
    keep: number[] = [],
    S2 = [0],
    C2: number[] = [],
    G2: number[] = [];
  for (let f = 0; f < m.nF; f++) if (!F.has(f)) keep.push(f);
  for (const f of keep) {
    for (const v of m.face(f)) C2.push(v);
    S2.push(C2.length);
    G2.push(m.G[f]);
  }
  const groups = m.groups.slice();
  let gi = o.group ? groups.indexOf(o.group) : m.G[[...F][0]];
  if (gi < 0) gi = groups.push(o.group!) - 1;
  // anéis: a borda de verdade embaixo, um círculo em volta da curva em cima
  const from = rim.map((v) => m.p(v)),
    mid = mul(
      from.reduce((s, p) => add(s, p), [0, 0, 0] as V3),
      1 / n,
    ),
    T0 = c.tangent(0),
    X0 = norm(sub(sub(from[0], mid), mul(T0, dot(sub(from[0], mid), T0)))),
    Y0 = cross(T0, X0),
    turn = from.reduce((s, p, i) => s + dot(cross(sub(p, mid), sub(from[(i + 1) % n], mid)), T0), 0) > 0 ? 1 : -1,
    src: number[] = [],
    along: number[] = [];
  let X = X0,
    T = T0,
    prev = rim;
  const L = c.length;
  for (let k = 1; k <= K; k++) {
    const t = k / K,
      Tk = c.tangent(t),
      s = dot(X, Tk);
    // leva a moldura junto, sem torcer
    X = norm(sub(X, mul(add(T, Tk), s / (1 + dot(T, Tk) || 1))));
    if (Math.abs(dot(X, Tk)) > 1e-3 || !Number.isFinite(X[0])) X = perp(Tk);
    T = Tk;
    const Y = cross(Tk, X),
      ctr = c.at(t),
      r = c.radius(t),
      e = S(0, o.ease ?? 0.3, t),
      last = k === K,
      ring: number[] = [];
    if (last) {
      ring.push(P.length / 3);
      P.push(...mad(ctr, Tk, Math.min(r * 0.6, L * 0.02)));
      src.push(rim[0]);
      along.push(1);
      for (let i = 0; i < n; i++) {
        C2.push(prev[i], prev[(i + 1) % n], ring[0]);
        S2.push(C2.length);
        G2.push(gi);
      }
      break;
    }
    for (let i = 0; i < n; i++) {
      const a = (turn * i * TAU) / n,
        q = r * (o.section?.(t, a) ?? 1),
        round = add(ctr, add(mul(X, Math.cos(a) * q), mul(Y, Math.sin(a) * q))),
        d = sub(from[i], mid),
        flat = add(ctr, mul(add(mul(X, dot(d, X0)), mul(Y, dot(d, Y0))), lerp(1, r / (c.radius(0) || r), 0.7)));
      ring.push(P.length / 3);
      P.push(...mix(flat, round, e));
      src.push(rim[i]);
      along.push(t);
    }
    for (let i = 0; i < n; i++) {
      C2.push(prev[i], prev[(i + 1) % n], ring[(i + 1) % n], ring[i]);
      S2.push(C2.length);
      G2.push(gi);
    }
    prev = ring;
  }
  const r = new Mesh(Float32Array.from(P), S2, C2, G2);
  r.groups = groups;
  r.smooth = m.smooth;
  for (const k in m.attrs) {
    const { size, data } = m.attrs[k],
      d = new Float32Array(size * (P.length / 3));
    d.set(data);
    src.forEach((v, i) => {
      for (let q = 0; q < size; q++) d[size * (m.nV + i) + q] = data[size * v + q];
    });
    r.attrs[k] = { size, data: d };
  }
  const own = new Float32Array(P.length / 3);
  along.forEach((t, i) => (own[m.nV + i] = t));
  r.attrs[o.name] = { size: 1, data: own };
  return r;
}

/** tira as orelhas: a pele em volta fecha lisa sobre a cabeça */
export function earless(m: Mesh): Mesh {
  const E = m.attrs.ear?.data;
  if (!E) return m;
  const sel: number[] = [];
  for (let v = 0; v < m.nV; v++) if (E[v] > 0.12) sel.push(v);
  return smoothVerts(m, 260, { sel, strength: 0.9, shrink: true });
}
