/**
 * Criatura pronta: monstro humanoide com proporção, rosto, peças e pele próprios. O corpo é o humano deformado em repouso, então o
 * esqueleto é o de sempre: anda, veste roupa e segura arma como uma pessoa, e ganha mandíbula, cauda e asas quando tem.
 */
import {
  type V3,
  add,
  clamp,
  cross,
  dot,
  hsl2rgb,
  len,
  lerp,
  mad,
  mix,
  mmul,
  mul,
  norm,
  rgb2hsl,
  rotationEuler,
  scaling,
  srgb,
  sub,
  toHex,
  translation,
  xf,
  xfd,
} from '../kernel/math.ts';
import { compact, join, Mesh } from '../kernel/mesh.ts';
import { boundaryLoops, clip, displace, fillHoles, keepFaces, warp } from '../kernel/ops.ts';
import { type Human, type HumanOpts, type Placed, type Pose, eyeball, human } from '../kernel/human.ts';
import { type FaceShape, type Fold, type Sizes, earless, faceMap, foldAt, graft, reshape } from '../kernel/creature.ts';
import * as B from '../kernel/beast.ts';
import { bvhOf, scatter } from '../kernel/bvh.ts';
import { Curve } from '../kernel/curve.ts';
import { facet } from '../kernel/csg.ts';
import { box } from '../kernel/prims.ts';
import { groom } from '../kernel/hair.ts';
import { fbm, Rng } from '../kernel/noise.ts';
import type { Body, WeighOpts } from '../kernel/rig.ts';
import { tube } from '../kernel/surface.ts';
import { LAYERS } from '../material/library.ts';
import { Mat, mat } from '../material/spec.ts';
import { dress, HAIR, hairOf, type HairOpts, hideUnder, keep, type Wear } from './person.ts';
import { Rig, type RigOpts } from './rig.ts';
import { SPECIES } from './species.ts';
import * as W from './wear.ts';
import type { Piece, Run } from './api.ts';

/** peles prontas; as outras cores e controles são os da camada de material com esse nome */
export const HIDES: Record<string, string> = { hide: 'monster', scales: 'reptile', human: 'skin', stone: 'rock', fur: 'fur' };
export interface SkinLook {
  /** hide (couro de monstro), scales, human, stone, fur, ou o nome de uma camada da biblioteca */ kind?: string;
  color?: string;
  belly?: string;
  dark?: string;
  /** cor do focinho e do queixo */ muzzle?: string;
  /** cor da ponta do focinho, escura e molhada */ nose?: string;
  /** cor de dentro das orelhas de bicho */ ear?: string;
  /** rachaduras acesas: cor, ou os controles da camada cracks */ cracks?: string | Record<string, any>;
  /** carne podre, 0 a 1 */ rot?: number;
  /** pintura de guerra: claw, mask, jaw, half, stripes */ paint?: string | { pattern?: string; color?: string };
  [k: string]: any;
}
export interface EyeLook {
  color?: string;
  /** luz própria, 0 a 6 */ glow?: number;
  /** round, slit (gato e cobra), goat (deitada) ou none (olho todo de uma cor) */ pupil?: 'round' | 'slit' | 'goat' | 'none';
  /** cor do branco */ white?: string;
  /** tamanho da íris */ iris?: number;
  /** olhos a mais: quantos, ou o lugar de cada um no rosto [x, y], em distâncias de olho */ extra?: number | [number, number][];
}
export interface HornLook extends B.HornOpts {
  /** onde nasce no rosto [x, y, z], em distâncias de olho a partir do meio dos olhos; x = 0 faz um só, no meio */ at?: V3;
  /** gira o chifre, em graus */ tilt?: V3;
  /** quebra o chifre direito nesta altura, 0 a 1 */ broken?: number;
  color?: string;
  tip?: string;
}
export interface TuskLook {
  /** comprimento, 1 = normal */ size?: number;
  thick?: number;
  /** saem de cima e apontam para baixo */ upper?: boolean;
  /** quanto abrem para os lados */ out?: number;
  color?: string;
}
export interface TailLook {
  kind?: 'demon' | 'lizard' | 'wolf' | 'ox' | 'stub';
  /** comprimento e grossura, 1 = normal */ size?: number;
  thick?: number;
  /** ponta para cima, em graus a mais */ lift?: number;
}
export interface SpikeLook {
  /** onde: back, shoulders, arms, head, tail */ where?: string[];
  size?: number;
  color?: string;
  tip?: string;
}
export interface FurLook {
  /** comprimento do pelo por região, em metros: mane, scalp, face, cheeks, chest, back, shoulders, arms, loin, legs, tail */ zones?: Record<
    string,
    number
  >;
  color?: string;
  tip?: string;
  density?: number;
  width?: number;
}
export interface RockLook {
  color?: string;
  /** luz que sai do meio das pedras; false = sem */ glow?: string | false;
  power?: number;
  /** quanto as pedras são lascadas, 0 a 1 */ rough?: number;
  moss?: number;
}
export interface CreatureOpts extends Omit<HumanOpts, 'suit' | 'subdiv' | 'reshape' | 'refine' | 'jaw'> {
  /** ponto de partida: oni, orc, goblin, troll, demon, werewolf, minotaur, lizardman, zombie, alien, golem. O resto muda em cima */
  species?: string;
  /** tamanho de cada parte: {head, neck, shoulders, chest, belly, hips, arms, hand, fingers, legs, foot…}: 1 = humano */ size?: Sizes;
  face?: FaceShape;
  /** 0 ereto, 1 corcunda */ hunch?: number;
  /** quanto os braços abrem, 0 a 1 */ arms?: number;
  /** pernas de gente, de bicho (na ponta do pé) ou com casco */ legs?: 'human' | 'beast' | 'hoof';
  skin?: string | SkinLook;
  eyes?: string | EyeLook;
  horns?: B.HornKind | HornLook | false;
  tusks?: number | boolean | TuskLook;
  /** human ou sharp (serrilhada de monstro) */ teeth?: 'human' | 'sharp';
  /** garras nas mãos e nos pés: tamanho, 1 = normal */ claws?:
    number | boolean | { size?: number; hands?: number; feet?: number; color?: string; tip?: string };
  ears?: B.EarKind | { kind?: B.EarKind; size?: number; droop?: number } | false;
  tail?: TailLook['kind'] | TailLook | false;
  wings?: boolean | number | (B.WingOpts & { color?: string; dark?: string });
  spikes?: boolean | number | SpikeLook;
  fur?: FurLook | false;
  hair?: string | HairOpts | false;
  /** corpo feito de pedras encaixadas */ rocks?: boolean | RockLook;
  /** rugas do rosto, 0 a 2 */ wrinkles?: number;
  /** tanga (loincloth) e as roupas de person() */ clothes?: (string | (Wear & { length?: number }))[];
  at?: V3;
  rotate?: V3;
  subdiv?: number;
}

const S = (a: number, b: number, x: number) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  plain = (x: any): x is Record<string, any> =>
    !!x && typeof x === 'object' && !Array.isArray(x) && !(x instanceof Mat) && !(x instanceof Mesh),
  /** junta duas fichas: o que a segunda diz vale, e os objetos se misturam campo a campo */
  merge = (a: any, b: any): any => {
    if (!plain(a) || !plain(b)) return b === undefined ? a : b;
    const r: any = { ...a };
    for (const k in b) r[k] = merge(a[k], b[k]);
    return r;
  },
  /** true, número, nome ou ficha → ficha; false → nada */
  card = <T>(v: any, key: string): T | null =>
    v === undefined || v === false || v === null || v === 0 ? null : v === true ? ({} as T) : plain(v) ? (v as T) : ({ [key]: v } as T);

export const over = merge;
/** leva a cor c, que combinava com from, para junto da cor nova to: mesma distância de matiz, de força e de claridade */
export const kin = (from: string, to: string, c: string): string => {
  const [a, b, x] = [from, to, c].map((q) => rgb2hsl(srgb(q))),
    gray = a[1] < 0.08,
    far = Math.abs(((x[0] - a[0] + 1.5) % 1) - 0.5);
  // creme, osso e outras cores de matiz bem diferente combinam com qualquer cor nova
  if (!gray && x[1] > 0.08 && far > 0.09) return c;
  const l = x[2] <= a[2] ? b[2] * (x[2] / (a[2] || 1)) : 1 - ((1 - b[2]) * (1 - x[2])) / (1 - a[2] || 1);
  return toHex(hsl2rgb((b[0] + (gray ? 0 : x[0] - a[0]) + 1) % 1, clamp(gray ? b[1] + x[1] - a[1] : (b[1] * x[1]) / a[1]), clamp(l)));
};
/** pele da espécie com as mudanças da pessoa: trocar só a cor leva junto barriga, manchas e focinho; outro tipo de pele larga os ajustes do antigo */
function skinOf(sp: SkinLook | undefined, own: string | SkinLook | undefined): SkinLook {
  const mine: SkinLook = typeof own === 'string' ? { color: own } : (own ?? {}),
    kind = mine.kind ?? sp?.kind ?? 'hide';
  let was: SkinLook = sp ?? {};
  if (kind !== (sp?.kind ?? 'hide')) {
    const { color, belly, dark, nose, muzzle, ear, cracks, rot, paint } = was;
    was = { color, belly, dark, nose, muzzle, ear, cracks, rot, paint };
  }
  const r: SkinLook = merge(was, mine),
    P = LAYERS[HIDES[kind] ?? kind]?.p ?? {},
    from = was.color ?? P.color?.v;
  if (mine.color && typeof from === 'string')
    for (const k of ['belly', 'dark', 'muzzle', 'ear'] as const) {
      const c = was[k] ?? P[k]?.v;
      if (mine[k] === undefined && typeof c === 'string') r[k] = kin(from, mine.color, c);
    }
  return r;
}
const BEAST_LEGS: Sizes = {
  thigh: { long: 0.95 },
  shin: { long: 0.8 },
  foot: { long: 1.75, thick: 0.85 },
  toes: { thick: 1.25, long: 0.85 },
};
/** postura no repouso: é a base de todos os movimentos */
function posture(o: { hunch: number; arms: number; legs: string }): Pose {
  const h = o.hunch,
    a = o.arms,
    dir: Record<string, V3> = {},
    put = (k: string, d: V3) => {
      dir[k + '_L'] = d;
      dir[k + '_R'] = [-d[0], d[1], d[2]];
    };
  const u = lerp(0.24, 0.72, a),
    f = lerp(0.1, 0.4, a),
    fwd = 0.02 + 0.16 * h;
  put('upperarm', [u, -Math.sqrt(1 - u * u), fwd]);
  put('forearm', [f, -0.93, 0.16 + 0.26 * h]);
  put('hand', [f * 0.62, -0.95, 0.2 + 0.24 * h]);
  if (o.legs !== 'human') {
    put('thigh', [0.16, -0.82, 0.5]);
    put('shin', [0.03, -0.8, -0.6]);
    put('foot', [0.05, -0.9, 0.36]);
    put('toes', [0.1, -0.12, 1]);
  } else if (h > 0.3) {
    const k = S(0.3, 1, h);
    put('thigh', [0.14 + 0.08 * k, -1, 0.3 * k]);
    put('shin', [0.05, -1, -0.34 * k]);
  }
  return {
    dir,
    rot: { spine: [9 * h, 0, 0], chest: [15 * h, 0, 0], neck: [16 * h, 0, 0], head: [-33 * h, 0, 0] },
    curl: 0.28,
  };
}

const TAILS: Record<string, { len: number; r: number; tip: number; dir: V3; turn: (t: number) => V3; patch: number }> = {
  demon: {
    len: 1.05,
    r: 0.03,
    tip: 0.24,
    dir: [0, -0.55, -1],
    turn: (t) => [t < 0.35 ? -95 : t < 0.7 ? 150 : 70, 0, 14 * Math.sin(6 * t)],
    patch: 0.03,
  },
  lizard: { len: 1.25, r: 0.092, tip: 0.05, dir: [0, -0.5, -1], turn: (t) => [t < 0.4 ? -45 : 105, 0, 0], patch: 0.075 },
  wolf: { len: 0.62, r: 0.034, tip: 0.3, dir: [0, -0.35, -1], turn: (t) => [t < 0.45 ? -90 : 90, 0, 0], patch: 0.034 },
  ox: { len: 0.92, r: 0.024, tip: 0.45, dir: [0, -0.7, -1], turn: (t) => [t < 0.3 ? -110 : 34, 0, 0], patch: 0.028 },
  stub: { len: 0.12, r: 0.034, tip: 0.2, dir: [0, 0.1, -1], turn: () => [0, 0, 0], patch: 0.034 },
};
/** onde cada tipo de chifre nasce, no rosto de referência */
const HORN_AT: Record<B.HornKind, V3> = {
  oni: [1.05, 2.3, 0.1],
  demon: [1.2, 2.55, -0.25],
  bull: [1.85, 2.35, -1.5],
  ram: [1.5, 2.7, -1.2],
  goat: [0.85, 3.0, -0.8],
  spear: [0, 1.75, 0.7],
  stub: [1.0, 2.2, 0.2],
  antler: [1.0, 3.1, -1.5],
};
const EAR_AT: Record<B.EarKind, V3> = {
  wolf: [1.55, 2.75, -1.9],
  cat: [1.5, 2.85, -1.8],
  bat: [1.9, 1.7, -2.0],
  bull: [2.15, 1.0, -2.2],
  goat: [2.15, 0.8, -2.2],
};
/** rugas de monstro, no rosto de referência: testa franzida, dobra do focinho, olheira e canto da boca */
const FOLDS: Fold[] = [
  {
    at: [
      [0.13, 0.1],
      [0.2, 0.75],
      [0.42, 1.35],
    ],
    r: 0.11,
    h: -0.085,
  },
  {
    at: [
      [0, 1.25],
      [0.6, 1.4],
      [1.35, 1.32],
      [1.9, 1.05],
    ],
    r: 0.1,
    h: -0.06,
    fade: false,
  },
  {
    at: [
      [0, 1.75],
      [0.7, 1.9],
      [1.5, 1.75],
    ],
    r: 0.1,
    h: -0.055,
    fade: false,
  },
  {
    at: [
      [0, -0.28],
      [0.22, -0.18],
      [0.42, 0.02],
    ],
    r: 0.07,
    h: -0.05,
    fade: false,
  },
  {
    at: [
      [0, -0.55],
      [0.26, -0.45],
      [0.5, -0.25],
    ],
    r: 0.07,
    h: -0.045,
    fade: false,
  },
  {
    at: [
      [0.8, -1.2],
      [1.15, -1.75],
      [1.32, -2.5],
      [1.3, -3.1],
    ],
    r: 0.13,
    h: -0.085,
  },
  {
    at: [
      [0.5, -0.62],
      [1.0, -0.85],
      [1.55, -0.6],
    ],
    r: 0.09,
    h: -0.055,
  },
  {
    at: [
      [1.75, 0.1],
      [2.05, 0.3],
      [2.3, 0.6],
    ],
    r: 0.07,
    h: -0.045,
  },
  {
    at: [
      [1.78, -0.15],
      [2.1, -0.1],
      [2.4, 0.02],
    ],
    r: 0.07,
    h: -0.045,
  },
];
/** pintura no rosto e no corpo: máscara 0 a 1 pelo lugar no rosto de referência (x, y) e na roupa de repouso */
const PAINT: Record<string, (x: number, y: number, v: { arm: number; torso: number }) => number> = {
  claw: (x, y) =>
    Math.max(...[0.55, 1.0, 1.45].map((c) => S(0.13, 0.04, Math.abs(x - c - 0.12 * (y + 0.5))) * S(2.0, 1.4, y) * S(-2.4, -1.7, y))),
  mask: (x, y) => S(0.75, 0.5, Math.abs(y + 0.05 - 0.1 * Math.abs(x))),
  jaw: (_, y) => S(-1.9, -2.3, y) * S(-6.5, -5.4, y),
  half: (x) => S(-0.06, 0.06, x),
  stripes: (x, y, v) =>
    Math.max(
      S(0.16, 0.06, Math.abs(((Math.abs(x) * 0.5 + y * 0.9 + 40) % 1.1) - 0.55)) * S(0.6, 1.0, Math.abs(x)),
      v.arm > 0 ? S(0.1, 0.05, Math.abs(((v.arm * 5) % 1) - 0.5) - 0.12) : 0,
    ),
};
const TOPS = /^(tshirt|tank|longsleeve|sweater|turtleneck|polo|shirt|dress)$/;
const ZONES = ['mane', 'scalp', 'face', 'cheeks', 'chest', 'back', 'shoulders', 'arms', 'loin', 'legs', 'tail'];

interface Bump {
  p: V3;
  /** raio da peça que nasce ali */ r: number;
  /** altura da pele em volta */ h: number;
}
export function creature(run: Run, name = 'Criatura', o: CreatureOpts = {}) {
  if (o.species && !SPECIES[o.species])
    throw new Error(`creature(): a espécie "${o.species}" não existe. Use: ${Object.keys(SPECIES).join(', ')}.`);
  const q: CreatureOpts = over(o.species ? SPECIES[o.species] : {}, o),
    male = (q.gender === undefined || q.gender === 'male' ? 1 : q.gender === 'female' ? 0 : q.gender) > 0.6,
    age = Math.max(18, q.age ?? 32),
    legs = q.legs ?? 'human',
    // acima de 1 essa forma abre um furo no canto da boca: dali para a frente quem alarga é face.mouth
    mouth = Math.min(1, q.shape?.['mouth-scale-horiz'] ?? 0),
    tail = card<TailLook>(q.tail, 'kind'),
    ears = card<{ kind?: B.EarKind; size?: number; droop?: number }>(q.ears, 'kind'),
    horns = card<HornLook>(q.horns, 'kind'),
    tusks = card<TuskLook>(q.tusks, 'size'),
    claws = card<{ size?: number; hands?: number; feet?: number; color?: string; tip?: string }>(q.claws, 'size'),
    wings = card<B.WingOpts & { color?: string; dark?: string }>(q.wings, 'size'),
    spikes = card<SpikeLook>(q.spikes, 'size'),
    rocks = card<RockLook>(q.rocks, 'color'),
    fur = q.fur || null,
    look = skinOf(o.species ? (SPECIES[o.species].skin as SkinLook | undefined) : undefined, o.skin),
    eye: EyeLook = typeof q.eyes === 'string' ? { color: q.eyes } : (q.eyes ?? {});
  for (const [w, k, list] of [
    ['cauda', tail?.kind, Object.keys(TAILS)],
    ['parte com pelo', Object.keys(fur?.zones ?? {}).find((z) => !ZONES.includes(z)), ZONES],
  ] as [string, string | undefined, string[]][])
    if (k && !list.includes(k)) throw new Error(`creature(): ${w} "${k}" não existe. Use: ${list.join(', ')}.`);

  /* corpo */
  run.say('Corpo da criatura');
  const face: FaceShape = { ...q.face, ...(ears ? { earless: true } : {}) },
    size = legs === 'human' ? (q.size ?? {}) : over(BEAST_LEGS, q.size ?? {}),
    pose = typeof q.pose === 'string' ? q.pose : over(posture({ hunch: q.hunch ?? 0, arms: q.arms ?? 0.5, legs }), q.pose ?? {}),
    tk = TAILS[tail?.kind ?? 'demon'];
  let way: Curve | null = null;
  const base: HumanOpts = {
      gender: 'male',
      muscle: 0.7,
      height: 1.8,
      weight: q.weight,
      proportions: q.proportions,
      stature: q.stature,
      race: q.race,
      cup: q.cup,
      shape: { ...q.shape, 'mouth-scale-horiz': mouth },
      expression: q.expression,
      look: q.look,
      ...(q.gender !== undefined && { gender: q.gender }),
      ...(q.muscle !== undefined && { muscle: q.muscle }),
      ...(q.height !== undefined && { height: q.height }),
      age,
      pose,
      suit: male ? 'hips' : 'smooth',
      jaw: true,
    },
    tailWay = (at: Placed, s: number): Curve => {
      const L = tk.len * s * (tail!.size ?? 1),
        lift = tail!.lift ?? 0,
        P = B.grow({ len: L, dir: tk.dir, turn: (t) => add(tk.turn(t), [t > 0.5 ? 2 * lift : 0, 0, 0]) }, 40),
        c = xf(at.frames.hips, add(at.rest.hips, [0, 0.055 * s, 0]));
      return new Curve(
        P.map((p, i) => {
          const [x, y, z] = add(c, p),
            r = s * tk.r * (tail!.thick ?? 1) * lerp(1, tk.tip, (i / 40) ** 0.85),
            k = 0.09 * s;
          // cauda comprida se deita no chão em vez de atravessá-lo
          return [x, r + (y - r < k ? k * Math.exp((y - r - k) / k) : y - r), z, r] as [number, number, number, number];
        }),
      );
    },
    refine = (m: Mesh, at: Placed): Mesh => {
      if (face.earless) m = earless(m);
      if (!tail) return m;
      const s = (q.height ?? 1.8) / 1.72,
        X = m.attrs.rx.data,
        Y = m.attrs.ry.data,
        Z = m.attrs.rz.data,
        yc = at.rest.hips[1] + 0.055 * s,
        R = tk.patch * s * Math.sqrt(tail.thick ?? 1),
        mid = (f: number): V3 => {
          const L = m.face(f);
          return mul(
            L.reduce((a, v) => add(a, [X[v], Y[v], Z[v]]), [0, 0, 0] as V3),
            1 / L.length,
          );
        };
      let F: number[] = [];
      // a malha é espelhada em x: a roda de faces em volta do meio das costas é sempre um pedaço só
      for (let k = 1; F.length < 4 && k < 3; k += 0.15) {
        F = [];
        for (let f = 0; f < m.nF; f++) {
          const c = mid(f);
          if (c[2] < at.rest.hips[2] - 0.02 * s && Math.hypot(c[0], c[1] - yc) < R * k) F.push(f);
        }
      }
      const c = tailWay(at, s),
        from = mul(
          F.reduce((a, f) => add(a, m.faceCenter(f)), [0, 0, 0] as V3),
          1 / F.length,
        ),
        d = sub(from, c.at(0));
      way = new Curve(c.pts.map((p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2], p[3]!] as [number, number, number, number]));
      return graft(m, F, way, { name: 'tail', rings: Math.round(10 + 12 * (tail.size ?? 1)), ease: 0.22 });
    },
    bk = JSON.stringify([base, size, face, tail]),
    make = (subdiv: number, change = refine) => human({ ...base, subdiv, reshape: reshape({ size, face, mouth }), refine: change }),
    made = keep('bicho' + bk + (q.subdiv ?? 1), () => {
      const body = make(q.subdiv ?? 1);
      return { body, way };
    }),
    raw = made.body,
    low = keep('bichinho' + bk, () => make(0).skin),
    /** o mesmo corpo sem cauda: a roupa é cortada nele, e a cauda sai por um furo do pano */ bare = tail
      ? keep('bichinho sem cauda' + bk, () => make(0, (m) => (face.earless ? earless(m) : m)).skin)
      : low,
    path = made.way as Curve | null,
    s = raw.height / 1.72,
    g = run.group(name, { at: q.at, rotate: q.rotate }),
    put = (n: string, m: Mesh, l: any): Piece => run.add(n, m, l, { parent: g.name }),
    parts: Record<string, Piece> = {},
    bumps: Bump[] = [],
    /** depois de montar o esqueleto: o que cada peça segue */ follow: ((r: Rig) => void)[] = [];

  /* medidas da cabeça: um ponto do rosto de referência vira um ponto da cabeça pronta */
  const fm = faceMap(face, mouth),
    e1 = fm([1, 0, 0]),
    U = raw.rest.eye_L[0] / e1[0],
    k0 = U / 0.0305,
    c0: V3 = [0, raw.rest.eye_L[1] - e1[1] * U, raw.rest.eye_L[2] - e1[2] * U],
    HM = raw.frames.head,
    place = (p: V3): V3 => xf(HM, add(c0, mul(fm(p), U))),
    /** o mesmo, mas para dentro da parede do focinho: é onde os dentes ficam */ inside = (p: V3): V3 => {
      const [x, y, z] = fm(p),
        k = Math.min(1, face.snout ?? 0) * 0.24;
      return xf(HM, add(c0, mul([Math.sign(x) * Math.max(0.1, Math.abs(x) - k), y, z - 0.6 * k], U)));
    },
    headTurn = (d: V3): V3 => norm(xfd(HM, d)),
    rot = (M: number[]): number[] => [M[0], M[1], M[2], 0, M[4], M[5], M[6], 0, M[8], M[9], M[10], 0, 0, 0, 0, 1],
    tree = bvhOf(raw.skin),
    onHead = (p: V3) => {
      const t = place(p),
        h = tree.closest(t)!;
      return { p: h.p, n: h.n };
    },
    A = (k: string) => raw.skin.attrs[k].data,
    SN = raw.skin.vertNormals(),
    /** ponto da pele mais perto de um lugar do corpo em repouso */
    onBody = (r: V3, side?: V3) => {
      const X = A('rx'),
        Y = A('ry'),
        Z = A('rz');
      let b = Infinity,
        i = 0;
      for (let v = 0; v < X.length; v++) {
        const d = (X[v] - r[0]) ** 2 + (Y[v] - r[1]) ** 2 + (Z[v] - r[2]) ** 2;
        if (d < b && (!side || SN[3 * v] * side[0] + SN[3 * v + 1] * side[1] + SN[3 * v + 2] * side[2] > 0.2)) {
          b = d;
          i = v;
        }
      }
      return { p: raw.skin.p(i), n: [SN[3 * i], SN[3 * i + 1], SN[3 * i + 2]] as V3, i };
    },
    /** peça da cabeça, feita nos eixos dela */
    onto = (m: Mesh, at: V3, side: number, k = k0, tilt: V3 = [0, 0, 0]): Mesh =>
      m.transform(mmul(translation(at), mmul(rot(HM), mmul(scaling([side * k, k, k]), rotationEuler(tilt))))),
    both = [1, -1] as const,
    keratin = (c?: string, t?: string, more: any = {}) =>
      mat('keratin', { ...(c && { color: c, root: c }), ...(t && { tip: t }), ...more });

  /* chifres */
  if (horns) {
    run.say('Chifres');
    const kind = horns.kind ?? 'oni',
      at = horns.at ?? HORN_AT[kind],
      L = keep('chifre' + JSON.stringify(horns), () =>
        both.map((sd) => {
          let m = B.horn({ ...horns, kind, seed: (horns.seed ?? 3) + (sd < 0 ? 5 : 0) });
          if (sd < 0 && horns.broken)
            m = fillHoles(clip(m, (v) => horns.broken! + 0.05 * fbm(v.x * 160, v.y * 160, v.z * 160) - v.attr('t')));
          return m;
        }),
      ),
      out: Mesh[] = [];
    both.forEach((sd, i) => {
      if (!at[0] && sd < 0) return;
      const h = onHead([at[0] * sd, at[1], at[2]]),
        m = L[i],
        way = B.hornPath({ ...horns, kind }),
        // raio na raiz, medido na própria malha
        r = k0 * Math.max(...Array.from({ length: Math.min(200, m.nV) }, (_, v) => (m.attrs.t.data[v] < 0.02 ? len(m.p(v)) : 0))),
        d = headTurn([sd * way[3][0], way[3][1], way[3][2]]);
      out.push(onto(m, mad(h.p, d, -0.55 * r), sd, k0, horns.tilt));
      bumps.push({ p: h.p, r, h: 0.32 * r });
    });
    parts.horns = put('Chifres', join(out), keratin(horns.color, horns.tip));
    follow.push((r) => stick(r, 'head', parts.horns));
  }

  /* orelhas de bicho */
  if (ears) {
    const kind = ears.kind ?? 'wolf',
      E = keep('orelha' + JSON.stringify(ears), () => B.beastEar({ ...ears, kind })),
      at = EAR_AT[kind];
    if (!at) throw new Error(`creature(): orelha "${kind}" não existe. Use: ${B.EARS.join(', ')}.`);
    const out = both.map((sd) => {
      const h = onHead([at[0] * sd, at[1], at[2]]);
      bumps.push({ p: h.p, r: 0.02 * k0 * (ears.size ?? 1), h: 0.004 * k0 });
      return onto(E, mad(h.p, h.n, -0.012 * k0), sd);
    });
    parts.ears = put('Orelhas', join(out), { fora: null, dentro: null } as any);
    follow.push((r) => stick(r, 'head', parts.ears));
  }

  /* presas */
  if (tusks) {
    const up = !tusks.upper,
      z = tusks.size ?? 1,
      th = tusks.thick ?? 1,
      out = both.map((sd) => {
        const at = place([sd * (up ? 0.66 : 0.5), up ? -2.68 : -2.46, up ? 0.5 : 0.55]),
          o2 = tusks.out ?? 0.3,
          m = B.tusk({
            len: (up ? 1.95 : 1.6) * U * z,
            r: 0.2 * U * th * Math.sqrt(z),
            dir: [0.12 + 0.25 * o2, up ? 0.35 : -0.3, 1],
            turn: [up ? -92 : 84, 0, (up ? -30 : 26) * o2],
          });
        return onto(m, at, sd, 1);
      });
    parts.tusks = put('Presas', join(out), keratin(tusks.color ?? '#d9c9a3', '#efe6cf', { root: '#8f7446', polish: 0.75, grain: 0.3 }));
    follow.push((r) => stick(r, up ? 'jaw' : 'head', parts.tusks));
  }

  /* garras */
  if (claws) {
    const z = claws.size ?? 1,
      hand = claws.hands ?? z,
      foot = legs === 'hoof' ? 0 : (claws.feet ?? 0.8 * z),
      out: Mesh[] = [],
      own: string[] = [],
      one = (tip: V3, dir: V3, back: V3, r: number, l: number, bone: string) => {
        const Z = norm(dir),
          Y = norm(sub(back, mul(Z, dot(back, Z)))),
          X = cross(Y, Z),
          m = B.claw({ len: l, r }),
          at = add(tip, add(mul(Z, -0.95 * r), mul(Y, 0.12 * r)));
        out.push(m.transform([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, at[0], at[1], at[2], 1]));
        for (let i = 0; i < m.nV; i++) own.push(bone);
      },
      J = raw.joints,
      T = raw.tips;
    for (const sd of ['L', 'R']) {
      const k = sub(J['pinky_' + sd], J['index_' + sd]),
        g0 = sd === 'L' ? 1 : -1,
        thick = len(sub(T['index_' + sd], J['index3_' + sd]));
      if (hand > 0)
        for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
          const a = J[`${f}3_${sd}`],
            b = T[`${f}_${sd}`],
            d = sub(b, a),
            // o dorso da mão sai do plano dos nós dos dedos; o do polegar aponta para longe do meio da palma
            back = f === 'thumb' ? sub(a, mix(J['middle_' + sd], J['hand_' + sd], 0.45)) : mul(cross(d, k), g0),
            r = thick * (f === 'thumb' ? 0.42 : f === 'pinky' ? 0.31 : 0.36);
          one(b, d, back, r, thick * (0.55 + 1.1 * hand) * (f === 'pinky' ? 0.85 : 1), `${f}3_${sd}`);
        }
      if (foot > 0)
        for (let i = 1; i <= 5; i++) {
          const b = T[`toe${i}_${sd}`],
            a = J['toes_' + sd],
            d = norm([b[0] - a[0], 0, b[2] - a[2]]),
            r = thick * (i === 1 ? 0.5 : 0.34) * (legs === 'beast' ? 1.25 : 1);
          one(add(b, [0, 0.1 * r, 0]), d, [0, 1, 0], r, thick * (0.5 + 1.0 * foot) * (i === 1 ? 1.1 : 0.85), 'toes_' + sd);
        }
    }
    if (out.length) {
      parts.claws = put('Garras', join(out), keratin(claws.color, claws.tip, { polish: 0.7 }));
      follow.push((r) => r.wear(parts.claws, { smooth: 0, edit: (_, w, i) => only(w, own[i]) }));
    }
  }

  /* cascos */
  if (legs === 'hoof') {
    const out: Mesh[] = [],
      own: string[] = [];
    for (const sd of ['L', 'R']) {
      const a = raw.joints['toes_' + sd],
        t = raw.tips['toe3_' + sd],
        d = norm([t[0] - a[0], 0, t[2] - a[2]]),
        l = Math.max(0.05 * s, len(sub(t, a))),
        w = 0.115 * s,
        m = B.hoof({ w, h: Math.max(0.075 * s, a[1] + 0.03 * s) }),
        X: V3 = [d[2], 0, -d[0]],
        at: V3 = [a[0] + d[0] * l * 0.42, 0, a[2] + d[2] * l * 0.42];
      out.push(m.transform([X[0], 0, X[2], 0, 0, 1, 0, 0, d[0], 0, d[2], 0, at[0], at[1], at[2], 1]));
      for (let i = 0; i < m.nV; i++) own.push('toes_' + sd);
    }
    parts.hooves = put('Cascos', join(out), keratin(horns?.color ?? claws?.color, undefined, { polish: 0.35 }));
    follow.push((r) => r.wear(parts.hooves, { smooth: 0, edit: (_, w, i) => only(w, own[i]) }));
  }

  /* espinhos */
  if (spikes) {
    const z = spikes.size ?? 1,
      where = spikes.where ?? ['back'],
      out: Mesh[] = [],
      own: string[] = [],
      R = raw.rest,
      one = (p: V3, n: V3, lean: V3, l: number, r: number, bone: string) => {
        const y = norm(add(n, lean)),
          zz = norm(sub(mul(lean, -1), mul(y, -dot(lean, y)))),
          Zq = len(zz) < 0.5 ? norm(cross([1, 0, 0], y)) : zz,
          X = cross(y, Zq),
          m = B.spike({ len: l, r, bend: 34 }),
          at = mad(p, y, -0.35 * r);
        out.push(m.transform([X[0], X[1], X[2], 0, y[0], y[1], y[2], 0, Zq[0], Zq[1], Zq[2], 0, at[0], at[1], at[2], 1]));
        for (let i = 0; i < m.nV; i++) own.push(bone);
        bumps.push({ p, r, h: 0.4 * r });
      };
    if (where.includes('back')) {
      const a = R.neck[1] + 0.03 * s,
        b = R.hips[1] + (tail ? 0.09 : 0.03) * s,
        n = 9;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          y = lerp(a, b, t),
          h = onBody([0, y, R.spine[2] - 0.12 * s], [0, 0, -1]),
          f = 0.55 + 0.75 * Math.sin(Math.PI * clamp(t * 0.9 + 0.12));
        one(
          h.p,
          h.n,
          [0, 0.35, -0.1],
          0.085 * s * z * f,
          0.019 * s * Math.sqrt(z) * f,
          y > R.neck[1] ? 'neck' : y > R.chest[1] ? 'chest' : y > R.spine[1] ? 'spine' : 'hips',
        );
      }
    }
    if (where.includes('shoulders'))
      for (const sd of both)
        for (const [x, y, zc, f] of [
          [0.035, 0.05, -0.01, 1],
          [0.005, 0.06, -0.045, 0.75],
          [0.055, 0.02, -0.045, 0.7],
        ]) {
          const A0 = R['upperarm_' + (sd > 0 ? 'L' : 'R')],
            h = onBody([A0[0] + sd * x * s, A0[1] + y * s, A0[2] + zc * s]);
          one(h.p, h.n, [sd * 0.2, 0.5, 0], 0.1 * s * z * f, 0.021 * s * Math.sqrt(z) * f, 'upperarm_' + (sd > 0 ? 'L' : 'R'));
        }
    if (where.includes('arms'))
      for (const sd of ['L', 'R'])
        for (let i = 0; i < 3; i++) {
          const p = mix(raw.joints['forearm_' + sd], raw.joints['hand_' + sd], 0.12 + 0.24 * i),
            out2 = norm(add(cross(sub(raw.joints['hand_' + sd], raw.joints['forearm_' + sd]), [0, 0, sd === 'L' ? -1 : 1]), [0, 0, -0.1])),
            h = tree.raycast(mad(p, out2, 0.3 * s), mul(out2, -1), 0.4 * s);
          if (h)
            one(
              h.p,
              h.n,
              mul(norm(sub(raw.joints['forearm_' + sd], raw.joints['hand_' + sd])), 0.7),
              0.06 * s * z * (1 - 0.18 * i),
              0.013 * s * Math.sqrt(z),
              'forearm_' + sd,
            );
        }
    if (where.includes('head'))
      for (let i = 0; i < 6; i++) {
        const h = onHead([0, 2.2 + 1.5 * Math.sin((i / 5) * 2.4), 0.4 - 1.0 * i]);
        one(
          h.p,
          h.n,
          mul(headTurn([0, 0.1, -1]), 0.6),
          0.05 * k0 * z * (0.7 + 0.5 * Math.sin((Math.PI * (i + 0.6)) / 6)),
          0.011 * k0 * Math.sqrt(z),
          'head',
        );
      }
    if (where.includes('tail') && path) {
      const F = path.frames(
        Array.from({ length: 13 }, (_, i) => i / 12),
        [0, 1, 0],
      );
      for (let i = 1; i < 11; i++) {
        const f = F[i];
        one(
          mad(f.p, f.n, f.r * 0.96),
          f.n,
          mul(f.t, 0.55),
          0.06 * s * z * (1 - 0.065 * i),
          0.014 * s * Math.sqrt(z) * (1 - 0.06 * i),
          'tail' + (1 + Math.min(5, Math.floor((i / 12) * 6))),
        );
      }
    }
    if (out.length) {
      parts.spikes = put('Espinhos', join(out), keratin(spikes.color ?? horns?.color, spikes.tip ?? horns?.tip));
      follow.push((r) => r.wear(parts.spikes, { smooth: 0, edit: (_, w, i) => only(w, own[i]) }));
    }
  }

  /* asas */
  const wingBones: { bone: string; parent: string; at: V3 }[] = [];
  if (wings) {
    run.say('Asas');
    const w = keep('asa' + JSON.stringify(wings), () => B.batWing({ open: wings.open, ragged: wings.ragged, size: s * (wings.size ?? 1) })),
      C = raw.rest.clavicle_L,
      CM = rot(raw.frames.chest),
      sides = both.map((sd) => {
        const h = onBody([sd * 0.075 * s, C[1] - 0.075 * s, C[2] - 0.12 * s], [0, 0, -1]);
        bumps.push({ p: h.p, r: 0.03 * s * (wings.size ?? 1), h: 0.012 * s });
        return mmul(translation(mad(h.p, h.n, -0.012 * s)), mmul(CM, scaling([sd, 1, 1])));
      });
    sides.forEach((M, i) => {
      const S2 = i ? '_R' : '_L';
      w.joints
        .slice(0, 3)
        .forEach((p, k) => wingBones.push({ bone: `wing${k + 1}${S2}`, parent: k ? `wing${k}${S2}` : 'chest', at: xf(M, p) }));
    });
    const tag = (m: Mesh) => m.attr('along', 1, (v) => w.along([v.x, v.y, v.z])),
      two = (m: Mesh) => join(sides.map((M) => tag(m).transform(M)));
    const [fr, sk] = keep('asas' + JSON.stringify([wings, sides, s]), () => [two(w.frame), two(w.skin)]),
      edit = (m: Mesh): WeighOpts['edit'] => {
        const half = m.nV / 2,
          d = m.attrs.along.data;
        return (_, w2, i) => {
          for (const k in w2) delete w2[k];
          const S2 = i < half ? '_L' : '_R',
            a = clamp(d[i], 0, 2.5),
            // meio osso de cada lado da junta divide o peso
            c = a - 0.5,
            lo = clamp(Math.floor(c), 0, 2),
            t = S(0.25, 0.75, c - lo);
          w2[`wing${lo + 1}${S2}`] = 1 - (lo < 2 ? t : 0);
          if (lo < 2 && t > 0) w2[`wing${lo + 2}${S2}`] = t;
        };
      };
    parts.wings = put('Asas', fr, null);
    parts.wingSkin = put(
      'Membrana das asas',
      sk,
      mat('wingskin', { ...(wings.color && { color: wings.color }), ...(wings.dark && { dark: wings.dark }) }).res(1.4),
    );
    follow.push((r) => {
      r.wear(parts.wings, { smooth: 0, edit: edit(fr) });
      r.wear(parts.wingSkin, { smooth: 3, edit: edit(sk) });
    });
  }

  /* roupas */
  const list = (q.clothes ?? (rocks ? [] : ['loincloth'])).map((c) => (typeof c === 'string' ? { kind: c } : c) as Wear);
  // pele de gente nunca fica sem a parte de baixo
  if (look.kind === 'human' && !rocks && !list.some((c) => /loincloth|trousers|jeans|shorts|leggings|joggers|skirt|dress/.test(c.kind)))
    list.push({ kind: 'loincloth' } as Wear);
  // corpo de mulher ganha uma faixa no peito quando a pessoa não escolhe a parte de cima
  if (!rocks && (q.gender === 'female' || (typeof q.gender === 'number' && q.gender < 0.4)) && !list.some((c) => TOPS.test(c.kind)))
    list.push({ kind: 'tank', color: list.find((c) => c.kind === 'loincloth')?.color ?? '#4a3324', hem: -0.2 } as any);
  const plainWear = list.filter((c) => c.kind !== 'loincloth'),
    { parts: worn, hides: under, solid } = dress(run, raw, bare, plainWear, put, bk),
    hides = tail ? under.map((f) => (v: any) => (v.attr('tail') > 0.02 ? 0 : f(v))) : under;
  for (const k in worn) {
    parts[k] = worn[k];
    follow.push((r) => r.wear(worn[k]));
  }
  const cloth = list.find((c) => c.kind === 'loincloth');
  if (cloth) {
    run.say('Tanga');
    const c = keep('tanga' + bk + JSON.stringify([cloth.length, cloth.leg, plainWear.length]), () =>
        loincloth(raw, solid, cloth.length ?? 1, path),
      ),
      col = cloth.color ?? '#4a3324',
      hemM = mat('leather', { color: col, size: 0.004, wear: 0.7 }).glsl(
        `float a=fbm(P*7.0,4), b=attr('borda'); s.color*=1.0+0.35*a; s.color=mix(s.color,s.color*0.45,smoothstep(0.03,0.0,b)*0.8+0.35*sat(a)); s.height+=0.0016*fbm(vec3(P.x*34.0,P.y*7.0,P.z*34.0),4); s.rough=sat(s.rough+0.2);`,
        {},
        { label: 'Couro gasto' },
      );
    parts.loincloth = put('Tanga', c.cloth, cloth.mat ?? hemM);
    parts.belt = put('Cinto', c.belt, mat('leather', { color: cloth.color2 ?? '#2a1c14', size: 0.003, wear: 0.8 }));
    follow.push((r) => r.wear([parts.loincloth, parts.belt]));
  }

  /* pele */
  run.say('Pele da criatura');
  const M0 = skinMat(look),
    wr = q.wrinkles ?? 1,
    pn = typeof look.paint === 'string' ? { pattern: look.paint } : look.paint,
    draw = pn ? PAINT[pn.pattern ?? 'claw'] : null;
  if (pn && !draw) throw new Error(`creature(): a pintura "${pn.pattern}" não existe. Use: ${Object.keys(PAINT).join(', ')}.`);
  let sk = keep('pele' + bk + JSON.stringify([q.subdiv ?? 1, bumps, wr, pn?.pattern, legs, spikes, !!fur]), () => {
    const m = raw.skin,
      a = (k: string) => m.attrs[k]?.data,
      [hx, hy, hz, arm, leg, torso, rx, ry, rz] = ['hx', 'hy', 'hz', 'arm', 'leg', 'torso', 'rx', 'ry', 'rz'].map(a),
      rest = m.share({ P: Float32Array.from({ length: 3 * m.nV }, (_, i) => [rx, ry, rz][i % 3][(i / 3) | 0]) }),
      RN = tail ? SN : rest.vertNormals(),
      belly = new Float32Array(m.nV),
      root = new Float32Array(m.nV),
      paint = new Float32Array(m.nV),
      P = m.P.slice();
    for (let v = 0; v < m.nV; v++) {
      const x = Math.sign(rx[v]) * RN[3 * v],
        y = RN[3 * v + 1],
        z = RN[3 * v + 2],
        t = a('tail')?.[v] ?? 0;
      let b = S(-0.15, 0.85, z);
      if (arm[v] > 0.02) b = lerp(b, S(-0.1, 0.9, -0.75 * y - 0.5 * x + 0.15 * z), S(0.02, 0.3, arm[v]));
      if (leg[v] > 0.02) b = lerp(b, S(0.0, 0.95, -0.85 * x - 0.25 * z), S(0.02, 0.3, leg[v]));
      if (hy[v] > -4.6) b = lerp(S(-0.1, 0.8, -y), b, S(-3.9, -4.6, hy[v]));
      if (t > 0) b = lerp(b, S(0, 0.9, -y), S(0, 0.1, t));
      belly[v] = b;
      if (draw)
        paint[v] = hy[v] > -8 ? draw(hx[v], hy[v], { arm: arm[v], torso: torso[v] }) : draw(9, -9, { arm: arm[v], torso: torso[v] });
      let h = 0;
      // rugas só na frente do rosto
      if (wr && hy[v] > -4.5 && hy[v] < 3 && hz[v] > -1.6) h += wr * U * foldAt(FOLDS, hx[v], hy[v]) * S(-1.6, -0.3, hz[v]);
      for (const q2 of bumps) {
        const d = Math.hypot(m.P[3 * v] - q2.p[0], m.P[3 * v + 1] - q2.p[1], m.P[3 * v + 2] - q2.p[2]);
        if (d > 3.4 * q2.r) continue;
        h += q2.h * Math.exp(-(((d - 0.9 * q2.r) / (0.75 * q2.r)) ** 2));
        root[v] = Math.max(root[v], S(2.3 * q2.r, 1.05 * q2.r, d));
      }
      if (h) for (let c = 0; c < 3; c++) P[3 * v + c] += SN[3 * v + c] * h;
    }
    const one = (d: Float32Array) => ({ size: 1, data: d });
    return m.share({ P, attrs: { ...m.attrs, belly: one(belly), root: one(root), ...(draw && { paint: one(paint) }) } });
  });
  sk = hideUnder(sk, hides);
  if (legs === 'hoof') sk = keepFaces(sk, (f) => f.verts.some((v) => sk.attrs.leg.data[v] < 2.18));
  const skinM = pn ? M0.layer('warpaint', { ...(pn.color && { color: pn.color }) }) : M0;
  if (rocks) stones();
  else {
    // em pele de gente o quadril liso vira uma peça de pano, da cor da tanga
    const under = HIDES[look.kind ?? 'hide'] === 'skin' ? mat('fabric', { color: cloth?.color ?? '#3a2a20' }) : skinM.res(1.6);
    parts.skin = put('Pele', sk, { '*': skinM.res(1.6), suit: under });
    const T = sk.attrs.tail?.data;
    follow.push((r) =>
      r.wear(parts.skin, {
        smooth: 3,
        edit: T && ((_, w, i) => (T[i] > 0.001 ? along(w, T[i] * 6, 'tail', 'hips') : undefined)),
      }),
    );
  }
  if (parts.wings) parts.wings.mats = { '*': skinM.spec, garra: keratin(horns?.color ?? claws?.color).spec };
  if (parts.ears)
    parts.ears.mats = {
      fora: skinM.spec,
      dentro: mat('monster', {
        color: look.ear ?? '#6d4a41',
        belly: look.ear ?? '#6d4a41',
        blood: look.ear ?? '#5a3a33',
        dark: '#241512',
        spots: 0.3,
      }).spec,
    };

  /* olhos */
  const eyeR = raw.eyes.bounds().size[1] / 2,
    eyeM = eyeMat(eye);
  if (rocks) {
    // dois cacos acesos na frente da pedra da cabeça
    const t = bvhOf(parts.skin.mesh),
      f = headTurn([0, 0, 1]),
      out = both.flatMap((sd) => {
        const h = t.raycast(mad(place([sd * 0.98, -0.3, 0]), f, 0.4 * s), mul(f, -1), 0.8 * s);
        if (!h) return [];
        const M2 = mmul(translation(mad(h.p, h.n, -0.004 * s)), look2(h.n, headTurn([-sd * 0.32, 1, 0])));
        return [
          facet(
            Array.from({ length: 24 }, (_, i): V3 => {
              const a = (i / 24) * Math.PI * 2;
              return [0.86 * U * Math.cos(a), 0.36 * U * Math.sin(a), (i % 2 ? 0.14 : -0.3) * U];
            }),
            { cuts: 18, rough: 0.4, seed: 7 },
          ).transform(M2),
        ];
      });
    parts.eyes = put('Olhos', join(out), mat('glow', { color: eye.color ?? '#6fe0ff', power: eye.glow ?? 4 }));
  } else parts.eyes = put('Olhos', raw.eyes, eyeM);
  follow.push((r) => stick(r, 'head', parts.eyes));
  if (eye.extra && !rocks) {
    const at: [number, number][] = Array.isArray(eye.extra)
        ? eye.extra
        : ([
            [0, 1.55],
            [0.85, 1.35],
            [-0.85, 1.35],
            [1.65, 0.95],
            [-1.65, 0.95],
            [0, 2.55],
          ].slice(eye.extra === 1 ? 0 : 1, eye.extra === 1 ? 1 : 1 + eye.extra) as [number, number][]),
      balls: Mesh[] = [],
      lids: Mesh[] = [];
    for (const [x, y] of at) {
      const h = onHead([x, y, 1.2]),
        r = eyeR * (at.length > 1 ? 0.62 : 0.95),
        c = mad(h.p, h.n, -0.42 * r),
        m = mmul(translation(c), look2(h.n, headTurn([0, 1, 0])));
      balls.push(eyeball(c, r, h.n));
      for (const up of [1, -1]) lids.push(lid(r * 1.07, up).transform(m));
    }
    parts.eyes2 = put('Olhos a mais', join(balls), eyeM);
    parts.lids = put('Pálpebras', join(lids), skinM);
    follow.push((r) => stick(r, 'head', [parts.eyes2, parts.lids]));
  }

  /* boca */
  if (!rocks) {
    const sharp = q.teeth === 'sharp',
      gone = sharp ? 0 : 0.4 * (look.rot ?? 0),
      t = keep('dentes' + bk + JSON.stringify([sharp, gone]), () => (sharp ? fangs(inside, U, HM) : flatTeeth(inside, U, gone)));
    parts.teeth = put('Dentes', t.mesh, mat('bone', { color: sharp ? '#d8c9a0' : '#d9cba8', age: 0.55 }));
    follow.push((r) => r.wear(parts.teeth, { smooth: 0, edit: (_, w, i) => only(w, t.lower[i] ? 'jaw' : 'head') }));
    // o focinho alarga a língua mais do que a boca: ela volta a caber entre os dentes
    const side = headTurn([1, 0, 0]),
      slim = 0.34 * Math.min(1, face.snout ?? 0),
      tongue = warp(raw.tongue, (v) => mad([v.x, v.y, v.z], side, -slim * dot(sub([v.x, v.y, v.z], place([0, -2.6, 0])), side)));
    parts.tongue = put('Língua', tongue, mat({ color: '#7a2f34', rough: 0.35 }));
    follow.push((r) => stick(r, 'jaw', parts.tongue));
  }

  /* pelo e cabelo */
  if (fur?.zones && !rocks) {
    run.say('Pelo');
    const m = keep('pelo' + bk + JSON.stringify([fur, q.subdiv ?? 1]), () => furOf(raw, sk, low, fur));
    if (m) {
      parts.fur = put(
        'Pelo',
        m,
        mat('hair', { color: fur.color ?? '#3b2a1d', tip: fur.tip ?? fur.color ?? '#6b4d33', vary: 0.55, rough: 0.6 }),
      );
      const T = path;
      follow.push((r) =>
        r.wear(parts.fur, {
          strands: true,
          edit: T
            ? (p, w) => {
                const c = T.closest(p);
                if (c.d < 0.09 * s && c.t > 0.06) along(w, c.t * 6, 'tail', 'hips');
              }
            : undefined,
        }),
      );
    }
  }
  if (q.hair && !rocks) {
    run.say('Cabelo');
    const H: HairOpts = typeof q.hair === 'string' ? { style: q.hair as any } : q.hair,
      [hc, ht] = H.color ? (HAIR[H.color] ?? [H.color, H.color]) : HAIR.black,
      m = keep('juba' + bk + JSON.stringify(H), () => hairOf(raw, raw.skin, solid, H));
    if (m) {
      parts.hair = put('Cabelo', m[0], mat('hair', { color: hc, tip: H.tip ?? ht, vary: 0.5 }));
      follow.push((r) => stick(r, 'head', parts.hair));
      if (m[1]) {
        parts.tie = put('Amarra do cabelo', m[1], mat('fabric', { color: '#1b1b1d' }));
        follow.push((r) => stick(r, 'head', parts.tie));
      }
    }
  }
  /* ponta da cauda */
  if (path && (tail?.kind ?? 'demon') === 'demon') {
    const k = s * Math.sqrt(tail?.size ?? 1),
      t = path.tangent(1),
      m = B.spade({ len: 0.13 * k, wide: 0.085 * k }).transform(
        mmul(translation(mad(path.at(1), t, -0.012 * k)), look2(norm(cross(t, [1, 0, 0])), t)),
      );
    parts.tailTip = put('Ponta da cauda', m, keratin(horns?.color ?? look.dark));
    follow.push((r) => stick(r, 'tail6', parts.tailTip));
  }

  /** pedras encaixadas, uma por osso, com a luz saindo pelo meio */
  function stones() {
    const r = rocks!,
      B0 = raw.rig,
      rough = r.rough ?? 0.5,
      chunks = keep('pedra' + bk + JSON.stringify(r), () => rockBody(B0, rough)),
      stone = mat('rock', { ...(r.color && { color: r.color }) }).glsl(
        `float a=fbm(P*5.0,5), u=smoothstep(0.25,0.8,N.y+0.35*a); s.color*=1.0+0.25*a; s.color=mix(s.color,vec3(0.10,0.14,0.05)*(1.0+0.5*a),u*$moss); s.rough=0.92;`,
        { moss: r.moss ?? 0.25 },
        { label: 'Musgo' },
      );
    parts.skin = put('Pedras', join(chunks.map((c) => c.mesh)), stone.res(1.6));
    const own: string[] = [];
    for (const c of chunks) for (let i = 0; i < c.mesh.nV; i++) own.push(c.bone);
    follow.push((g2) => g2.wear(parts.skin, { smooth: 0, edit: (_, w, i) => only(w, own[i]) }));
    if (r.glow !== false) {
      const HY = low.attrs.hy.data,
        core = keep('miolo' + bk, () => {
          const c = place([0, -0.4, -1.5]);
          // na cabeça a luz fica bem dentro da pedra
          const m = displace(low, -0.016 * s),
            P = m.P.slice();
          for (let v = 0; v < m.nV; v++) if (HY[v] > -4.6) P.set(mix(m.p(v), c, 0.42), 3 * v);
          return m.share({ P });
        });
      parts.core = put(
        'Miolo aceso',
        core,
        mat('rock', { color: '#17120f' }).glsl(
          `float a=fbm(warp(P*9.0,0.5,1.2),5), b=1.0-smoothstep(0.0,0.16,abs(a)), k=sat(0.30+0.9*fbm(P*4.0,3)+0.8*b); s.color*=0.5; s.emit+=$c*$p*(0.16+k*k)+vec3(1.0)*$p*0.22*b*b; s.rough=0.7;`,
          { c: r.glow ?? '#ff7a1e', p: r.power ?? 2.4 },
          { label: 'Energia' },
        ),
      );
      follow.push((g2) => g2.wear(parts.core));
    }
  }

  /* esqueleto: o do corpo, mais cauda e asas */
  let bodyRig: Body | null = null;
  const h: Human = Object.defineProperty({ ...raw } as any, 'rig', {
    enumerable: true,
    get: (): Body => {
      if (bodyRig) return bodyRig;
      const b = raw.rig,
        r: Body = { ...b, bones: [...b.bones], parent: [...b.parent], at: [...b.at] },
        push = (n: string, up: string, at: V3) => {
          r.parent.push(r.bones.indexOf(up));
          r.bones.push(n);
          r.at.push(at);
        };
      if (path) for (let i = 0; i < 6; i++) push(`tail${i + 1}`, i ? `tail${i}` : 'hips', path.at(i / 6));
      for (const w of wingBones) push(w.bone, w.parent, w.at);
      return (bodyRig = r);
    },
  });
  return {
    group: g,
    name: g.name,
    human: h,
    joints: h.joints,
    height: h.height,
    parts,
    solid,
    /** leva um ponto do rosto de referência, em distâncias de olho, para a cabeça pronta: para prender peça feita à mão */ place,
    /** monta o esqueleto e prende tudo: rig('Esqueleto', {motions: ['Parado', 'Andar', 'Rugir']}) */
    rig(rn = 'Esqueleto', ro: RigOpts & { motions?: string | string[] } = {}): Rig {
      const { motions, ...rest } = ro,
        r = new Rig(run, rn, h, rest);
      run.say('Prendendo a criatura no esqueleto');
      // o conjunto é montado na origem; quem leva a criatura para o lugar dela é o esqueleto
      const [at, rot] = [g.at, g.rot];
      g.at = [0, 0, 0];
      g.rot = [0, 0, 0];
      for (const f of follow) f(r);
      r.root.at = at;
      r.root.rot = rot;
      if (motions) r.motion(motions);
      return r;
    },
  };
}
export type Creature = ReturnType<typeof creature>;

/** prende só estas peças no osso: hold() levaria o grupo inteiro da criatura */
const stick = (r: Rig, bone: string, L: Piece | Piece[]) => {
  for (const p of Array.isArray(L) ? L : [L]) {
    p.parent = null;
    r.hold(bone, p);
  }
};
/** todo o peso num osso só */
const only = (w: Record<string, number>, bone: string) => {
  for (const k in w) delete w[k];
  w[bone] = 1;
};
/** peso ao longo de uma corrente de ossos: a = 0 na raiz, 1 no fim do primeiro osso… */
const along = (w: Record<string, number>, a: number, bone: string, root: string) => {
  for (const k in w) delete w[k];
  const c = a - 0.5,
    i = Math.floor(c),
    t = S(0.1, 0.9, c - i),
    name = (n: number) => (n < 0 ? root : bone + (Math.min(5, n) + 1));
  w[name(i)] = 1 - t;
  w[name(i + 1)] = (w[name(i + 1)] ?? 0) + t;
};
/** giro que leva +z para n, com y perto de up */
const look2 = (n: V3, up: V3): number[] => {
  const z = norm(n),
    x = norm(cross(up, z)),
    y = cross(z, x);
  return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1];
};
/** meia pálpebra: gomo de esfera que gira em volta dos cantos do olho */
function lid(r: number, up: number): Mesh {
  const nu = 16,
    nv = 5,
    P: V3[] = [],
    F: number[][] = [],
    row = (R: number) => {
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const a = (Math.PI * i) / nu,
            f = up * lerp(up > 0 ? 0.42 : 0.5, 1.75, j / nv);
          P.push([-R * Math.cos(a), R * Math.sin(a) * Math.sin(f), R * Math.sin(a) * Math.cos(f)]);
        }
    },
    id = (k: number, i: number, j: number) => k * (nu + 1) * (nv + 1) + j * (nu + 1) + i;
  row(r * 1.12);
  row(r * 0.99);
  const face = (a: number, b: number, c: number, d: number) => F.push(up > 0 ? [a, b, c, d] : [d, c, b, a]);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      face(id(0, i, j), id(0, i + 1, j), id(0, i + 1, j + 1), id(0, i, j + 1));
      face(id(1, i, j + 1), id(1, i + 1, j + 1), id(1, i + 1, j), id(1, i, j));
    }
  for (let i = 0; i < nu; i++) {
    face(id(1, i, 0), id(1, i + 1, 0), id(0, i + 1, 0), id(0, i, 0));
    face(id(0, i, nv), id(0, i + 1, nv), id(1, i + 1, nv), id(1, i, nv));
  }
  const m = Mesh.from(P, F);
  m.smooth = 60;
  return m;
}

/** material da pele: a camada da espécie e o que vai por cima */
function skinMat(o: SkinLook): Mat {
  const { kind = 'hide', cracks, rot, paint, nose, muzzle, ear, ...rest } = o,
    p: Record<string, any> = {};
  void paint;
  for (const k in rest) if (rest[k] !== undefined) p[k] = rest[k];
  const id = HIDES[kind] ?? kind;
  if (id === 'skin' || id === 'rock' || id === 'fur') {
    // essas camadas não separam barriga e costas
    if (id === 'fur') p.dark ??= o.dark;
    else delete p.dark;
    delete p.belly;
  }
  let m = mat(id, p);
  if (muzzle)
    m = m.glsl(
      `float n=smoothstep(-0.2,0.9,attr('hz')+0.25*fbm(P*60.0,3))*smoothstep(-0.7,-1.7,attr('hy'))*smoothstep(-6.0,-4.6,attr('hy')); s.color=mix(s.color,$c*(0.55+0.9*sat(luma(s.color)*3.0)),0.85*n);`,
      { c: muzzle },
      { label: 'Focinho claro' },
    );
  if (nose)
    m = m.glsl(
      `float n=smoothstep(0.98,1.16,attr('hz'))*smoothstep(-0.72,-1.0,attr('hy'))*smoothstep(-2.15,-1.9,attr('hy')); vec4 k=cells(P*520.0); s.color=mix(s.color,$c*(0.7+0.6*k.w),n); s.rough=mix(s.rough,0.28,n); s.height=mix(s.height,0.0003*smoothstep(0.0,0.35,k.z),n);`,
      { c: nose },
      { label: 'Nariz molhado' },
    );
  if (rot) m = m.layer('rot', { amount: rot });
  if (cracks) {
    // no rosto as rachaduras são mais finas e juntas, para não cobrir os traços
    const k: Record<string, any> = typeof cracks === 'string' ? { glow: cracks } : cracks,
      F = `smoothstep(-5.2,-4.3,attr('hy'))`;
    m = m
      .layer('cracks', k, { mask: `1.0-${F}` })
      .layer('cracks', { ...k, size: 0.5 * (k.size ?? 0.1), amount: 0.8 * (k.amount ?? 0.6), power: 0.7 * (k.power ?? 4) }, { mask: F });
  }
  return m;
}
function eyeMat(e: EyeLook): Mat {
  const none = e.pupil === 'none',
    goat = e.pupil === 'goat',
    size = e.iris ?? 0.6;
  let m = mat('eye', {
    iris: e.color ?? '#c98a1e',
    size,
    pupil: none ? 0.05 : goat ? 0.06 : 0.34,
    slit: e.pupil === 'slit' ? 1 : 0,
    white: e.white ?? (none ? (e.color ?? '#c98a1e') : '#b9ab95'),
    veins: 0.6,
  });
  const at = `vec3 d=vec3(attr('ex'),attr('ey'),attr('ez')); if(dot(d,d)<1e-4) d=(P-uBmin-uBsize*0.5)/(max(uBsize.x,uBsize.y)*0.5); d=normalize(d); float r=length(d.xy)/$z, f=step(0.0,d.z);`;
  if (goat)
    m = m.glsl(
      `${at} float k=smoothstep(0.05,-0.03,max(abs(d.x)/$z-0.58,abs(d.y)/$z-0.20))*f; s.color=mix(s.color,vec3(0.004),k);`,
      { z: size },
      { label: 'Pupila deitada' },
    );
  if (e.glow)
    m = m.glsl(
      none
        ? `${at} s.color=$c*0.6; s.emit+=mix($c,vec3(1.0),0.30*smoothstep(1.4,0.0,r)*f)*$k; s.coat=0.3;`
        : `${at} float k=smoothstep(1.06,0.62,r)*f*smoothstep(0.02,0.10,luma(s.color)+0.06); s.emit+=mix($c,s.color*2.0,0.45)*$k*k; `,
      { z: size, c: e.color ?? '#c98a1e', k: e.glow },
      { label: 'Olho aceso' },
    );
  return m;
}

/** curva da boca de um lado, do meio para o fundo: x e z em distâncias de olho */
const ARC: [number, number][] = [
  [0.15, 0.56],
  [0.42, 0.49],
  [0.66, 0.3],
  [0.8, 0.06],
  [0.9, -0.2],
  [0.98, -0.48],
  [1.05, -0.78],
];
interface Jaws {
  mesh: Mesh;
  /** 1 = dente da fileira de baixo, que segue a mandíbula */ lower: Uint8Array;
}
/** fileira de dentes afiados, em cima e embaixo; os caninos são maiores */
function fangs(place: (p: V3) => V3, U: number, HM: number[]): Jaws {
  const out: Mesh[] = [],
    low: number[] = [],
    rnd = new Rng(4);
  for (const up of [true, false])
    ARC.forEach(([x, z], i) => {
      for (const sd of [1, -1]) {
        const dog = i === 2,
          l = (dog ? 0.78 : i < 2 ? 0.4 : 0.46 - 0.035 * i) * (0.88 + 0.24 * rnd.next()) * (up ? 1 : 0.9),
          p = place([sd * (x + (up ? 0 : 0.03)), up ? -2.12 : -2.98, z - (up ? 0 : 0.05)]),
          q = place([sd * (x + 0.02), up ? -2.42 : -2.68, z]),
          d = norm(sub(q, p)),
          m = taperTooth(l * U, (dog ? 0.13 : 0.105) * U, d, norm(xfd(HM, [sd * Math.abs(x), 0, z + 0.9])));
        out.push(m.transform(translation(p)));
        for (let k = 0; k < m.nV; k++) low.push(up ? 0 : 1);
      }
    });
  return { mesh: join(out), lower: Uint8Array.from(low) };
}
/** dentes retos, de gente e de boi, sem vão entre eles em qualquer focinho; gone = parte que já caiu */
function flatTeeth(place: (p: V3) => V3, U: number, gone = 0): Jaws {
  const out: Mesh[] = [],
    low: number[] = [],
    rnd = new Rng(4),
    WIDE = [1.15, 0.9, 1, 0.9, 0.95, 1.1, 1.1];
  for (const up of [true, false]) {
    const half = ARC.map(([x, z]) => [x + (up ? 0 : 0.03), z - (up ? 0 : 0.1)]),
      all = [...half.map(([x, z]) => [-x, z]).reverse(), ...half],
      row = (y: number) => new Curve(all.map(([x, z]) => place([x, y, z]))),
      root = row(up ? -2.12 : -2.98),
      tip = row(up ? -2.42 : -2.68),
      mid = mix(root.at(0), root.at(1), 0.5),
      n = Math.round(Math.max(7, Math.min(10, root.length / (0.56 * U)))),
      W1 = Array.from({ length: n }, (_, i) => WIDE[i] ?? 1.1),
      sum = 2 * W1.reduce((a, b) => a + b, 0);
    for (const sd of [1, -1])
      for (let i = 0, run = 0; i < n; run += W1[i++]) {
        const t = 0.5 + (sd * (run + W1[i] / 2)) / sum,
          p = root.at(t),
          span = sub(tip.at(t), p),
          d = norm(span),
          l = len(span) * (i === 2 ? 1.62 : 1.5 - 0.04 * i) * (0.96 + 0.08 * rnd.next()),
          w = (0.94 * root.length * W1[i]) / sum,
          thick = Math.min(w, l) * (i < 3 ? 0.5 : 0.85),
          lost = rnd.next() < gone,
          tilt = (rnd.next() - 0.5) * (6 + 30 * gone);
        if (lost) continue;
        // de pé na gengiva, com a face larga para fora da boca
        let Z = norm(cross(root.tangent(t), d));
        if (dot(Z, sub(p, mid)) < 0) Z = mul(Z, -1);
        const X = norm(cross(d, Z)),
          m = warp(box(w, l, thick, { seg: [2, 3, 2], round: 0.3 * Math.min(w, l, thick), roundSeg: 2 }), (v) => {
            const k = v.y / l + 0.5;
            return [v.x * (0.82 + 0.18 * k), v.y, v.z * (1 - (i < 3 ? 0.45 : 0.1) * k) + 0.06 * l * Math.sin(Math.PI * k)];
          })
            .transform(rotationEuler([0, 0, tilt]))
            .transform(translation([0, 0.5 * l, 0]))
            .transform([X[0], X[1], X[2], 0, d[0], d[1], d[2], 0, Z[0], Z[1], Z[2], 0, p[0], p[1], p[2], 1]);
        out.push(m);
        for (let k = 0; k < m.nV; k++) low.push(up ? 0 : 1);
      }
  }
  return { mesh: join(out), lower: Uint8Array.from(low) };
}
const taperTooth = (l: number, r: number, d: V3, out: V3): Mesh =>
  B.taper(
    Array.from({ length: 5 }, (_, i) => mad(mul(d, (l * i) / 4), out, 0.1 * l * Math.sin((Math.PI * i) / 4))),
    { r, power: 0.62, sides: 8, steps: 7, up: out },
  );

/** encosta a cintura da saia no corpo: com a barriga ou o quadril fora da medida de gente ela ficaria com pontas soltas */
function hug(h: Human, body: Mesh): Human {
  const m = h.skirt,
    s = h.height / 1.72,
    t = bvhOf(body),
    Y = m.attrs.ry.data,
    waist = h.rest.thigh_L[1] + 0.12 * s,
    P = m.P.slice();
  for (let v = 0; v < m.nV; v++) {
    const p = m.p(v),
      q = t.closest(p),
      near = 1 - S(0.06 * s, 0.16 * s, Math.abs(Y[v] - waist));
    if (!q) continue;
    const deep = dot(sub(p, q.p), q.n) < 0.004,
      k = deep ? 1 : near;
    if (k > 0) P.set(mix(p, mad(q.p, q.n, 0.004), k), 3 * v);
  }
  return Object.create(h, { skirt: { value: m.share({ P }), enumerable: true } });
}
/** tanga: cinto e um pano na frente e outro atrás, com a barra rasgada */
function loincloth(h: Human, body: Mesh, length: number, tail: Curve | null): { cloth: Mesh; belt: Mesh } {
  const s = h.height / 1.72,
    L = 0.42 * length,
    A = body.attrs.arm?.data,
    // a mão encostada no quadril não pode puxar o pano: ele cai em volta do tronco e das pernas
    trunk = A ? fillHoles(keepFaces(body, (f) => !f.verts.some((v) => A[v] > 0.25))) : body,
    g = W.skirt(hug(h, trunk), trunk, { leg: L, flare: 0.16, stiff: 0.35 }).mesh,
    zm = h.rest.hips[2],
    half = 0.088 * s,
    // cauda fina passa por um rasgo no pano de trás; cauda grossa não deixa lugar para ele
    fat = !!tail && tail.radius(0) > 0.055 * s,
    m = clip(g, (v) => {
      const x = Math.abs(v.attr('rx')),
        top = v.attr('cos'),
        rear = v.attr('rz') <= zm,
        side = rear ? 1.12 : 1,
        jag = 0.016 * s * fbm(x * 38, side * 7, 1.5) + 0.02 * s * fbm(v.attr('rx') * 15, side * 3, 8);
      let flap = Math.min(
        half * side * (1 - (0.18 * top) / (L * s)) - x + 0.006 * s * fbm(top * 60, side, 2),
        L * s - 0.02 * s - top + jag,
      );
      if (rear && fat) flap = -1;
      else if (rear && tail) {
        const q = tail.closest([v.x, v.y, v.z]);
        flap = Math.min(flap, q.d - 1.3 * tail.radius(q.t));
      }
      return Math.max(0.03 * s - top, flap);
    }),
    // o cinto segue a borda de cima do pano
    loops = boundaryLoops(g).map((l: number[]) => l.map((v) => g.p(v))),
    up = loops.sort((a, b) => avgY(b) - avgY(a))[0],
    n = 40,
    ring = Array.from({ length: n }, (_, i) => up[Math.floor((i * up.length) / n)]),
    c = mul(
      ring.reduce((a, p) => add(a, p), [0, 0, 0] as V3),
      1 / n,
    ),
    out = ring.map((p): V3 => {
      const d = norm([p[0] - c[0], 0, p[2] - c[2]]);
      return add(p, [d[0] * 0.006 * s, -0.014 * s, d[2] * 0.006 * s]);
    }),
    belt = tube(new Curve(out, { closed: true }), { radius: 0.02 * s, flat: 0.42, segments: 12, steps: 120, closed: true });
  return { cloth: W.finish(m, 0.0028 * s), belt: flatBelt(belt, out, c, s) };
}
const avgY = (l: V3[]) => l.reduce((a, p) => a + p[1], 0) / l.length;
/** a fita do cinto fica em pé: altura inteira, pouca espessura para fora */
const flatBelt = (m: Mesh, ring: V3[], c: V3, s: number): Mesh => {
  const curve = new Curve(ring, { closed: true });
  return m.share({
    P: Float32Array.from(
      Array.from({ length: m.nV }, (_, v) => {
        const p = m.p(v),
          q = curve.closest(p).p,
          d = norm([q[0] - c[0], 0, q[2] - c[2]]),
          r = sub(p, q),
          o = dot(r, d);
        return add(
          q,
          add(mul(d, clamp(o, -0.0045 * s, 0.0045 * s) + 0.003 * s), [0, Math.sign(r[1]) * Math.min(0.02 * s, Math.abs(r[1]) * 2.4), 0]),
        );
      }).flat(),
    ),
  });
};

/** pelo comprido por região do corpo */
function furOf(h: Human, skin: Mesh, low: Mesh, o: FurLook): Mesh | null {
  const s = h.height / 1.72,
    R = h.rest,
    J = h.joints,
    a = (k: string) => skin.attrs[k]?.data,
    [arm, leg, rx, ry, rz, hx, hy, hz, scalp, tail] = ['arm', 'leg', 'rx', 'ry', 'rz', 'hx', 'hy', 'hz', 'scalp', 'tail'].map(a),
    nk = R.neck,
    zone: Record<string, (v: number) => number> = {
      mane: (v) => {
        const y = (ry[v] - nk[1]) / s,
          front = rz[v] > nk[2] + 0.03 * s ? 1 : 0;
        if (hy[v] > -4.4) return S(-0.9, -1.5, hz[v]) * S(0.2, 0.7, scalp[v] + (hy[v] < -1.2 ? 1 : 0));
        return S(front ? -0.12 : -0.2, front ? -0.03 : -0.08, y) * S(0.3, 0.05, arm[v]);
      },
      scalp: (v) => S(0.25, 0.75, scalp[v]),
      face: (v) =>
        hy[v] > -4.3
          ? S(1.15, 0.45, hz[v]) *
            S(-3.6, -2.4, hz[v]) *
            S(0.75, 1.15, Math.hypot(Math.abs(hx[v]) - 1, hy[v])) *
            (hy[v] < -1.9 && hy[v] > -3.2 ? S(0.55, 0.0, hz[v]) : 1)
          : 0,
      cheeks: (v) => (hy[v] < -0.4 && hy[v] > -4.2 ? S(-0.5, -1.0, hz[v]) * S(-3.4, -2.4, hz[v]) : 0),
      chest: (v) =>
        arm[v] > 0.1
          ? 0
          : S(0.1 * s, 0.04 * s, Math.abs(rx[v])) *
            S(-0.26, -0.18, (ry[v] - nk[1]) / s) *
            S(0.0, -0.05, (ry[v] - nk[1]) / s) *
            (rz[v] > nk[2] ? 1 : 0),
      back: (v) =>
        arm[v] > 0.1 || hy[v] > -4
          ? 0
          : S(0.1 * s, 0.03 * s, Math.abs(rx[v])) * (rz[v] < R.spine[2] ? 1 : 0) * S(R.hips[1] - 0.02 * s, R.hips[1] + 0.05 * s, ry[v]),
      shoulders: (v) => S(0.0, 0.12, arm[v]) * S(0.75, 0.35, arm[v]),
      arms: (v) => S(0.95, 1.2, arm[v]) * S(2.0, 1.85, arm[v]),
      loin: (v) => (arm[v] > 0.02 ? 0 : S(R.hips[1] + 0.09 * s, R.hips[1] + 0.04 * s, ry[v]) * S(0.75, 0.45, leg[v])),
      legs: (v) => S(0.5, 0.95, leg[v]) * S(2.08, 1.92, leg[v]),
      tail: (v) => (tail ? S(0.03, 0.12, tail[v]) : 0),
    },
    Z = Object.entries(o.zones ?? {}).filter(([, l]) => l > 0),
    long = new Float32Array(skin.nV);
  if (!Z.length) return null;
  let sum = 0;
  for (let v = 0; v < skin.nV; v++) {
    for (const [k, l] of Z) long[v] = Math.max(long[v], l * zone[k](v));
    if (long[v] > 0) sum++;
  }
  if (!sum) return null;
  const m = skin.share({ attrs: { ...skin.attrs, fur: { size: 1, data: long } } }),
    most = Math.max(...Z.map(([, l]) => l)),
    patch = keepFaces(m, (f) => f.verts.some((v) => long[v] > 0.12 * most)),
    n = Math.round(Math.min(11000, patch.area() * 21000) * (o.density ?? 1)),
    spots = scatter(patch, n, { seed: 21, density: (v) => S(0.05, 0.35, v.attr('fur') / most) }),
    at = (f: number, k: string) => {
      const c = patch.face(f),
        d = patch.attrs[k]?.data;
      return d ? c.reduce((x, v) => x + d[v], 0) / c.length : 0;
    },
    back = (d: V3) => norm(xfd(h.frames.head, d));
  return compact(
    groom(spots, {
      segments: Math.round(clamp(most / 0.022, 5, 12)),
      width: (o.width ?? 0.0034) * s,
      tip: 0.12,
      volume: 0.02 * s,
      collide: low,
      frizz: most > 0.15 ? 0.06 : 0.12,
      clump: 0.55,
      clumpSize: 0.02 * s,
      seed: 6,
      lock: (q) => {
        const l = at(q.face, 'fur'),
          ar = at(q.face, 'arm'),
          lg = at(q.face, 'leg'),
          y = at(q.face, 'hy'),
          t = at(q.face, 'tail'),
          sd = q.p[0] > 0 ? '_L' : '_R',
          comb: V3 =
            t > 0.02
              ? [0, -0.6, -1]
              : ar > 0.15
                ? norm(sub(J[(ar < 1 ? 'forearm' : 'hand') + sd], J[(ar < 1 ? 'upperarm' : 'forearm') + sd]))
                : lg > 0.3
                  ? norm(sub(J[(lg < 1 ? 'shin' : 'foot') + sd], J[(lg < 1 ? 'thigh' : 'shin') + sd]))
                  : y > -4
                    ? back([0, -0.35, -1])
                    : [0, -1, q.n[2] < 0 ? -0.5 : 0.25];
        return { len: s * l * (0.6 + 0.6 * q.r), comb, lift: l > 0.15 ? 0.22 : 0.3, fall: l > 0.15 ? 0.3 : 0.1 };
      },
    }),
  );
}

/** corpo de pedra: um bloco lascado para cada osso, tirado do volume que ele carrega */
function rockBody(b: Body, rough: number): { mesh: Mesh; bone: string }[] {
  const { mesh, j, w, bones } = b,
    sets = new Map<string, V3[]>(),
    join2: Record<string, string> = {};
  // dedo inteiro numa pedra só
  for (const n of bones) join2[n] = /^(index|middle|ring|pinky)3_/.test(n) ? n.replace('3_', '2_') : n;
  for (let v = 0; v < mesh.nV; v++) {
    let best = 0,
      bone = 0;
    for (let q = 0; q < 4; q++)
      if (w[4 * v + q] > best) {
        best = w[4 * v + q];
        bone = j[4 * v + q];
      }
    if (best < 0.34) continue;
    const k = join2[bones[bone]];
    if (!sets.has(k)) sets.set(k, []);
    sets.get(k)!.push(mesh.p(v));
  }
  // o queixo faz parte da pedra da cabeça
  sets.get('head')?.push(...(sets.get('jaw') ?? []));
  const out: { mesh: Mesh; bone: string }[] = [];
  let seed = 1;
  for (const [bone, P] of sets) {
    if (P.length < 8 || bone === 'jaw') continue;
    const small = /^(thumb|index|middle|ring|pinky|toes)/.test(bone);
    out.push({
      bone,
      mesh: facet(P, { cuts: small ? 14 : 34, rough: rough * (small ? 0.6 : 1), grow: small ? 0.001 : 0.004, seed: seed++ }),
    });
  }
  return out;
}
