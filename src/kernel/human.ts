import { bvhOf } from './bvh.ts';
import {
  type V3,
  type M4,
  sub,
  mul,
  dot,
  cross,
  len,
  norm,
  clamp,
  basis,
  ident,
  mmul,
  translation,
  scaling,
  rotationAxis,
  rotationEuler,
  invert,
  xf,
  xfd,
  DEG,
} from './math.ts';
import { Mesh, compact, join } from './mesh.ts';
import { subdivide, smoothVerts, displace } from './ops.ts';
import type { Body } from './rig.ts';

interface Head {
  nR: number;
  nT: number;
  parts: string[];
  bones: string[];
  parent: number[];
  joints: [number[], number[]][];
  q: number;
  macro: string[];
  detail: Record<string, number>;
  masks: string[];
  arrays: Record<string, [number, string, number]>;
}
let H: Head | null = null,
  RAW: Uint8Array,
  cache = new Map<string, any>();
/** Recebe public/human.txt já decodificado e descompactado. */
export function setHumanData(b: Uint8Array) {
  const dv = new DataView(b.buffer, b.byteOffset),
    n = dv.getUint32(0, true);
  H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
  RAW = b.subarray(4 + n);
  cache.clear();
}
export const humanReady = () => !!H;
function arr(name: string): any {
  let a = cache.get(name);
  if (a) return a;
  const m = H!.arrays[name];
  if (!m) throw new Error('human: dado ausente ' + name);
  const [o, t, n] = m;
  if (t === 'f4') a = new Float32Array(RAW.slice(o, o + n * 4).buffer);
  else if (t === 'u1') a = RAW.subarray(o, o + n);
  else {
    const u = new Uint16Array(n);
    for (let i = 0; i < n; i++) u[i] = RAW[o + i] | (RAW[o + n + i] << 8);
    a = t === 'i2' ? new Int16Array(u.buffer) : u;
  }
  cache.set(name, a);
  return a;
}

const PAIRS = [
  ['incr', 'decr'],
  ['up', 'down'],
  ['forward', 'backward'],
  ['out', 'in'],
  ['convex', 'concave'],
  ['uncompress', 'compress'],
];
/** nomes de ajustes finos aceitos em shape (sem o sufixo -incr/-decr) */
export function humanShapes(): string[] {
  if (!H) return [];
  const s = new Set<string>();
  for (const k in H.detail) {
    if (k.startsWith('x:')) continue;
    let b = k;
    for (const p of PAIRS) for (const q of p) if (k.endsWith('-' + q)) b = k.slice(0, -q.length - 1);
    s.add(b);
  }
  return [...s];
}
export function humanExpressions(): string[] {
  return H
    ? [
        ...Object.keys(EXPR),
        ...Object.keys(H.detail)
          .filter((k) => k.startsWith('x:'))
          .map((k) => k.slice(2)),
      ]
    : Object.keys(EXPR);
}
const EXPR: Record<string, [string, number][]> = {
  smile: [
    ['mouth-corner-puller', 1],
    ['eye-left-slit', 0.25],
    ['eye-right-slit', 0.25],
  ],
  grin: [
    ['mouth-corner-puller', 0.9],
    ['mouth-part-later', 0.8],
    ['mouth-upward-retraction', 0.35],
  ],
  frown: [
    ['mouth-depression', 1],
    ['eyebrows-left-inner-up', 0.4],
    ['eyebrows-right-inner-up', 0.4],
  ],
  open: [['mouth-open', 1]],
  pout: [['mouth-pursing', 1]],
  blink: [
    ['eye-left-closure', 1],
    ['eye-right-closure', 1],
  ],
  wide: [
    ['eye-left-opened-up', 1],
    ['eye-right-opened-up', 1],
  ],
  squint: [
    ['eye-left-slit', 1],
    ['eye-right-slit', 1],
  ],
  browsUp: [
    ['eyebrows-left-up', 1],
    ['eyebrows-right-up', 1],
  ],
  browsDown: [
    ['eyebrows-left-down', 1],
    ['eyebrows-right-down', 1],
  ],
  angry: [
    ['eyebrows-left-down', 1],
    ['eyebrows-right-down', 1],
    ['nose-compression', 0.5],
    ['mouth-compression', 0.6],
    ['eye-left-slit', 0.35],
    ['eye-right-slit', 0.35],
  ],
  sad: [
    ['eyebrows-left-inner-up', 1],
    ['eyebrows-right-inner-up', 1],
    ['mouth-depression', 0.7],
  ],
  surprise: [
    ['eyebrows-left-up', 1],
    ['eyebrows-right-up', 1],
    ['eye-left-opened-up', 0.8],
    ['eye-right-opened-up', 0.8],
    ['mouth-open', 0.6],
  ],
  disgust: [
    ['nose-left-elevation', 1],
    ['nose-right-elevation', 1],
    ['mouth-upward-retraction', 0.7],
  ],
  wink: [
    ['eye-left-closure', 1],
    ['mouth-corner-puller', 0.5],
  ],
};
/** ossos amigáveis → [osso, osso seguinte que define a direção] */
const BONE: Record<string, [string, string]> = {
  hips: ['spine05', 'spine03'],
  spine: ['spine04', 'spine02'],
  chest: ['spine02', 'neck01'],
  neck: ['neck01', 'head'],
  head: ['head', '^head'],
  jaw: ['jaw', '^jaw'],
  clavicle: ['clavicle', 'upperarm01'],
  upperarm: ['upperarm01', 'lowerarm01'],
  forearm: ['lowerarm01', 'wrist'],
  hand: ['wrist', 'finger3-1'],
  thigh: ['upperleg01', 'lowerleg01'],
  shin: ['lowerleg01', 'foot'],
  foot: ['foot', '^foot'],
  eye: ['eye', '^eye'],
  thumb: ['finger1-1', 'finger1-2'],
  index: ['finger2-1', 'finger2-2'],
  middle: ['finger3-1', 'finger3-2'],
  ring: ['finger4-1', 'finger4-2'],
  pinky: ['finger5-1', 'finger5-2'],
  // segunda e terceira falanges de cada dedo, e a dobra dos dedos do pé
  thumb2: ['finger1-2', 'finger1-3'],
  thumb3: ['finger1-3', '^finger1-3'],
  index2: ['finger2-2', 'finger2-3'],
  index3: ['finger2-3', '^finger2-3'],
  middle2: ['finger3-2', 'finger3-3'],
  middle3: ['finger3-3', '^finger3-3'],
  ring2: ['finger4-2', 'finger4-3'],
  ring3: ['finger4-3', '^finger4-3'],
  pinky2: ['finger5-2', 'finger5-3'],
  pinky3: ['finger5-3', '^finger5-3'],
  toes: ['toe3-1', 'toe3-2'],
};
export interface Pose {
  /** direção de cada membro no espaço do personagem: {upperarm_L:[.2,-1,0]} */ dir?: Record<string, V3>;
  /** giro do osso em torno do próprio eixo, em graus (positivo vira o dorso da mão para a frente, igual nos dois lados): {hand_L:20} */ twist?: Record<
    string,
    number
  >;
  /** rotação em graus [x,y,z]: {head:[10,20,0]} */ rot?: Record<string, V3>;
  /** dedos fechados 0..1 (ou por mão {L,R}) */ curl?: number | { L?: number; R?: number };
  spread?: number;
}
export interface HumanOpts {
  gender?: number | 'female' | 'male';
  age?: number;
  muscle?: number;
  weight?: number;
  height?: number;
  stature?: number;
  proportions?: number;
  race?: 'caucasian' | 'asian' | 'african' | { caucasian?: number; asian?: number; african?: number };
  cup?: number;
  shape?: Record<string, number>;
  expression?: string | Record<string, number>;
  pose?: string | Pose;
  subdiv?: number;
  look?: [number, number];
  /** macacão liso cobrindo o tronco (grupo "suit"): ligado por padrão, e obrigatório abaixo de 18 anos. Em criatura, a pele lisa sem
   * degrau na borda: 'hips' = só o quadril, 'smooth' = o tronco inteiro */
  suit?: boolean | 'hips' | 'smooth';
  /** muda o corpo em repouso antes da pose, sem trocar a malha nem os pesos: é a base das criaturas (creature.ts) */
  reshape?: (b: RestBody) => Reshape;
  /** mexe na malha da pele já na pose, antes de subdividir: enxerto de cauda, orelha tirada */ refine?: (m: Mesh, at: Placed) => Mesh;
  /** o esqueleto ganha o osso da mandíbula (jaw) */ jaw?: boolean;
}
/** corpo cru em repouso, antes da pose, para quem quer mudar a forma dele */
export interface RestBody {
  bones: string[];
  parent: number[];
  /** começo e fim de cada osso */ at: V3[];
  end: V3[];
  /** quatro ossos por ponto e a parte de cada um, de 0 a 255 */ j: Uint8Array;
  w: Uint8Array;
  /** quantos pontos: a pele vem primeiro, depois olhos, dentes, língua e a malha justa */ count: number;
  /** máscara de uma região da pele, de 0 a 255: ear, nose, lip… */ mask: (name: string) => Uint8Array;
}
export interface Reshape {
  /** para onde vai um ponto da malha */ point: (p: V3, v: number) => V3;
  /** para onde vai o começo (end = falso) ou o fim de um osso */ joint: (p: V3, bone: number, end: boolean) => V3;
  /** máscaras por ponto, preenchidas por point(), que seguem na pele */ attrs?: Record<string, Float32Array>;
}
/** medidas do corpo já na pose, em metros, para quem mexe na pele antes de subdividir */
export interface Placed {
  joints: Record<string, V3>;
  rest: Record<string, V3>;
  tips: Record<string, V3>;
  frames: Record<string, M4>;
  face: Face;
}
const down = (s: number): Record<string, V3> => ({
  ['upperarm_' + (s > 0 ? 'L' : 'R')]: [0.16 * s, -1, 0],
  ['forearm_' + (s > 0 ? 'L' : 'R')]: [0.1 * s, -1, 0.16],
  ['hand_' + (s > 0 ? 'L' : 'R')]: [0.02 * s, -1, 0.12],
});
export const POSES: Record<string, Pose> = {
  a: { curl: 0.12 },
  t: {
    dir: {
      upperarm_L: [1, 0, 0],
      forearm_L: [1, 0, 0],
      hand_L: [1, 0, 0],
      upperarm_R: [-1, 0, 0],
      forearm_R: [-1, 0, 0],
      hand_R: [-1, 0, 0],
    },
  },
  stand: { dir: { ...down(1), ...down(-1) }, curl: 0.35 },
  contrapposto: {
    dir: {
      ...down(1),
      upperarm_R: [-0.3, -0.95, -0.14],
      forearm_R: [-0.1, -0.94, 0.3],
      hand_R: [0.02, -0.97, 0.2],
      thigh_L: [0.03, -1, -0.02],
      shin_L: [0.02, -1, -0.04],
      thigh_R: [-0.2, -1, 0.16],
      shin_R: [-0.03, -1, -0.12],
    },
    rot: { hips: [0, 6, -4], spine: [0, -4, 4], chest: [0, -5, 4], head: [2, 12, -4] },
    curl: 0.4,
  },
  sit: {
    dir: {
      thigh_L: [0.14, -0.08, 1],
      shin_L: [0, -1, 0.02],
      thigh_R: [-0.14, -0.08, 1],
      shin_R: [0, -1, 0.02],
      upperarm_L: [0.2, -1, 0.15],
      forearm_L: [-0.1, -0.35, 1],
      hand_L: [-0.1, -0.2, 1],
      upperarm_R: [-0.2, -1, 0.15],
      forearm_R: [0.1, -0.35, 1],
      hand_R: [0.1, -0.2, 1],
    },
    curl: 0.2,
  },
  walk: {
    dir: {
      thigh_L: [0.02, -0.92, 0.42],
      shin_L: [0, -1, 0.05],
      foot_L: [0.1, -0.1, 1],
      thigh_R: [-0.02, -0.95, -0.28],
      shin_R: [0, -0.75, -0.65],
      foot_R: [-0.1, -0.75, 0.65],
      upperarm_L: [0.14, -0.92, -0.38],
      forearm_L: [0.02, -0.98, 0.12],
      hand_L: [0, -1, 0.15],
      upperarm_R: [-0.14, -0.92, 0.36],
      forearm_R: [0.02, -0.72, 0.7],
      hand_R: [0.04, -0.6, 0.8],
    },
    rot: { spine: [3, 5, 0], chest: [0, 6, 0], head: [0, -8, 0] },
    curl: 0.35,
  },
  hero: {
    dir: {
      upperarm_L: [0.62, -0.78, -0.12],
      forearm_L: [-0.72, -0.55, 0.3],
      hand_L: [-0.8, -0.3, 0.4],
      upperarm_R: [-0.62, -0.78, -0.12],
      forearm_R: [0.72, -0.55, 0.3],
      hand_R: [0.8, -0.3, 0.4],
      thigh_L: [0.2, -1, 0.02],
      thigh_R: [-0.2, -1, 0.02],
      shin_L: [0.12, -1, -0.03],
      shin_R: [-0.12, -1, -0.03],
    },
    rot: { chest: [-6, 0, 0], head: [2, 0, 0] },
    curl: 0.55,
  },
  wave: {
    dir: { ...down(-1), upperarm_L: [0.85, 0.35, 0.1], forearm_L: [0.12, 1, 0.1], hand_L: [0.05, 1, 0.05] },
    rot: { head: [0, 0, -5] },
    curl: { L: 0.05, R: 0.35 },
  },
};
/** medidas da cabeça em repouso, em metros: meia distância entre os olhos, altura dos olhos, eixo das orelhas e topo acima dos olhos */
export interface Face {
  eye: number;
  y: number;
  z: number;
  top: number;
}
export interface Human {
  /** pele (com máscaras lip, cheek, nose, ear, eye, jaw, scalp, brow, beard) */ skin: Mesh;
  eyes: Mesh;
  lashes: Mesh;
  teeth: Mesh;
  tongue: Mesh;
  /** malha de roupa justa que acompanha o corpo: recorte com keep(...) */ tights: Mesh;
  skirt: Mesh;
  hairCap: Mesh;
  /** pele + olhos + cílios + dentes + língua */ body: Mesh;
  /** posições das juntas já na pose */ joints: Record<string, V3>;
  /** juntas em repouso, no mesmo espaço de rx, ry, rz */ rest: Record<string, V3>;
  /** pontas dos dedos das mãos e dos pés, na pose: thumb_L, index_L…, toe1_L (o maior) a toe5_L */ tips: Record<string, V3>;
  /** leva pontos do repouso para a pose, por osso */ frames: Record<string, M4>;
  /** ossos de jogo e os pesos do corpo: base de rig() */ rig: Body;
  face: Face;
  height: number;
}

/** Corpo humano paramétrico completo, já na pose pedida, com os pés em y=0 e olhando para +Z. */
export function human(o: HumanOpts = {}): Human {
  if (!H) throw new Error('O corpo humano ainda não carregou.');
  const { nR, nT } = H,
    P = (arr('pos') as Float32Array).slice(),
    g = o.gender === 'female' ? 0 : o.gender === 'male' ? 1 : (o.gender ?? 0.5),
    y = clamp(o.age ?? 27, 1, 90),
    a = y < 25 ? ((y - 1) / 24) * 0.5 : 0.5 + ((y - 25) / 65) * 0.5,
    tri = (v: number) => {
      v = clamp(v);
      return [Math.max(0, 1 - 2 * v), 1 - Math.abs(2 * v - 1), Math.max(0, 2 * v - 1)];
    };
  const age = {
    baby: Math.max(0, 1 - a / 0.1875),
    child: a < 0.1875 ? a / 0.1875 : Math.max(0, 1 - (a - 0.1875) / 0.3125),
    young: 0,
    old: Math.max(0, (a - 0.5) * 2),
  };
  age.young = Math.max(0, 1 - age.baby - age.child - age.old);
  const mu = tri(o.muscle ?? 0.5),
    wt = tri(o.weight ?? 0.5),
    rc = typeof o.race === 'string' ? { [o.race]: 1 } : (o.race ?? { caucasian: 1, asian: 1, african: 1 }),
    rs = Object.values(rc).reduce((s, v) => s + (v ?? 0), 0) || 1;
  const macro = (n: string, w: number) => {
    if (Math.abs(w) < 1e-4 || !H!.arrays['m:' + n]) return;
    const d = arr('m:' + n) as Int16Array,
      k = w * H!.q;
    for (let i = 0; i < nT; i++) {
      P[3 * i] += d[i] * k;
      P[3 * i + 1] += d[nT + i] * k;
      P[3 * i + 2] += d[2 * nT + i] * k;
    }
  };
  for (const [gn, gw] of [
    ['female', 1 - g],
    ['male', g],
  ] as [string, number][])
    for (const an in age) {
      const w = gw * (age as any)[an];
      if (w < 1e-4) continue;
      ['minmuscle', 'averagemuscle', 'maxmuscle'].forEach((m, i) =>
        ['minweight', 'averageweight', 'maxweight'].forEach((q, j) => macro(`universal-${gn}-${an}-${m}-${q}`, w * mu[i] * wt[j])),
      );
      for (const r in rc) macro(`${r}-${gn}-${an}`, (w * ((rc as any)[r] ?? 0)) / rs);
      const s = o.stature ?? 0;
      macro(`height/${gn}-${an}-averagemuscle-averageweight-${s < 0 ? 'min' : 'max'}height`, w * Math.abs(s));
      const p = o.proportions ?? 0.4;
      macro(`proportions/${gn}-${an}-averagemuscle-averageweight-${p < 0 ? 'uncommon' : 'ideal'}proportions`, w * Math.abs(p));
    }
  const detail = (n: string, w: number) => {
    const q = H!.detail[n];
    if (q === undefined) return false;
    const I = arr('i:' + n) as Uint16Array,
      D = arr('d:' + n) as Int16Array,
      m = I.length,
      k = w * q;
    for (let i = 0; i < m; i++) {
      const v = 3 * I[i];
      P[v] += D[i] * k;
      P[v + 1] += D[m + i] * k;
      P[v + 2] += D[2 * m + i] * k;
    }
    return true;
  };
  if (g < 0.75 && age.young + age.old > 0) {
    const c = (o.cup ?? 0.5) * 2 - 1;
    if (c) detail(c > 0 ? 'breast-maxcup' : 'breast-mincup', Math.abs(c) * (1 - g) * (age.young + age.old));
  }
  for (const [k, v] of Object.entries(o.shape ?? {})) {
    if (!v || detail(k, v)) continue;
    let ok = false;
    for (const [p, n] of PAIRS)
      if (H.detail[`${k}-${p}`] !== undefined || H.detail[`${k}-${n}`] !== undefined) {
        ok = true;
        detail(`${k}-${v > 0 ? p : n}`, Math.abs(v));
        break;
      }
    if (!ok)
      throw new Error(
        `human(): forma "${k}" não existe. Parecidas: ${humanShapes()
          .filter((s) => s.split('-').some((q) => k.includes(q)))
          .slice(0, 14)
          .join(', ')}`,
      );
  }
  const BASE = P.slice(0, 3 * nR),
    ex = typeof o.expression === 'string' ? { [o.expression]: 1 } : (o.expression ?? {});
  for (const [k, v] of Object.entries(ex)) {
    if (!v) continue;
    if (EXPR[k]) for (const [n, w] of EXPR[k]) detail('x:' + n, w * v);
    else if (!detail('x:' + k, v)) throw new Error(`human(): expressão "${k}" não existe. Use: ${humanExpressions().join(', ')}`);
  }
  const avg = (I: number[]): V3 => {
      let x = 0,
        yy = 0,
        z = 0;
      for (const i of I) {
        x += P[3 * i];
        yy += P[3 * i + 1];
        z += P[3 * i + 2];
      }
      return [x / I.length, yy / I.length, z / I.length];
    },
    J0 = H.joints.map((j) => avg(j[0])),
    J1 = H.joints.map((j) => avg(j[1])),
    bi = (n: string) => H!.bones.indexOf(n);
  let marks: Record<string, Float32Array> = {};
  if (o.reshape) {
    const f = o.reshape({
      bones: H.bones,
      parent: H.parent,
      at: J0.slice(),
      end: J1.slice(),
      j: arr('si'),
      w: arr('sw'),
      count: nR,
      mask: (n) => arr('k:' + n),
    });
    for (const A of [BASE, P])
      for (let v = 0; v < nR; v++) {
        const q = f.point([A[3 * v], A[3 * v + 1], A[3 * v + 2]], v);
        A[3 * v] = q[0];
        A[3 * v + 1] = q[1];
        A[3 * v + 2] = q[2];
      }
    marks = f.attrs ?? {};
    J0.forEach((p, b) => {
      J0[b] = f.joint(p, b, false);
      J1[b] = f.joint(J1[b], b, true);
    });
  }
  // pose
  const pz: Pose =
      typeof o.pose === 'string'
        ? (POSES[o.pose] ??
          (() => {
            throw new Error(`human(): pose "${o.pose}" não existe. Use ${Object.keys(POSES).join(', ')} ou {dir,rot,twist,curl}.`);
          })())
        : (o.pose ?? POSES.a),
    nB = H.bones.length,
    R: (M4 | null)[] = new Array(nB).fill(null),
    D: (V3 | null)[] = new Array(nB).fill(null),
    W: (M4 | null)[] = new Array(nB).fill(null),
    rest: V3[] = new Array(nB);
  const find = (n: string): [number, V3] => {
    const [b, s] = n.split('_'),
      e = BONE[b];
    const sfx = s === 'L' || s === 'R' ? '.' + s : '';
    if (!e) {
      const i = bi(n.replace(/_([LR])$/, '.$1'));
      if (i < 0) throw new Error(`human(): osso "${n}" não existe. Use ${Object.keys(BONE).join(', ')} com _L/_R.`);
      return [i, norm(sub(J1[i], J0[i]))];
    }
    const i = bi(e[0] + sfx);
    if (i < 0) throw new Error(`human(): o osso "${n}" precisa de _L ou _R (ou não tem lado).`);
    const t = e[1][0] === '^' ? J1[bi(e[1].slice(1) + sfx)] : J0[bi(e[1] + sfx)];
    return [i, norm(sub(t, J0[i]))];
  };
  for (const [n, d] of Object.entries(pz.dir ?? {})) {
    const [i, r] = find(n);
    D[i] = norm(d);
    rest[i] = r;
  }
  for (const [n, r] of Object.entries(pz.rot ?? {})) R[find(n)[0]] = rotationEuler(r);
  for (const [n, t] of Object.entries(pz.twist ?? {})) {
    const [i, r] = find(n);
    W[i] = rotationAxis(r, (n.endsWith('_R') ? -t : t) * DEG);
  }
  if (o.look) for (const s of ['.L', '.R']) R[bi('eye' + s)] = rotationEuler([-o.look[1], o.look[0], 0]);
  for (const s of ['L', 'R']) {
    const c = typeof pz.curl === 'number' ? pz.curl : (pz.curl?.[s as 'L' | 'R'] ?? 0);
    if (!c && !pz.spread) continue;
    const w = J0[bi('wrist.' + s)],
      i1 = J0[bi('finger2-1.' + s)],
      i5 = J0[bi('finger5-1.' + s)],
      palm = norm(cross(sub(i1, w), sub(i5, w))),
      sg = s === 'L' ? 1 : -1;
    for (let f = 1; f <= 5; f++)
      for (let k = 1; k <= 3; k++) {
        const b = bi(`finger${f}-${k}.${s}`),
          fd = norm(sub(J1[b], J0[b])),
          ax = f === 1 ? norm(cross(fd, sub(i5, i1))) : norm(cross(palm, fd));
        let M = rotationAxis(
          ax,
          (f === 1 ? -26 * sg * (k === 1 ? 0.5 : 1) : (k === 1 ? 62 : k === 2 ? 88 : 56) * sg * (0.9 + f * 0.04)) * c * DEG,
        );
        if (pz.spread && k === 1 && f > 1) M = mmul(rotationAxis(palm, (f - 3) * -9 * pz.spread * DEG * sg), M);
        R[b] = M;
      }
  }
  const REST = P.slice(0, 3 * nR),
    G: M4[] = new Array(nB),
    rotOnly = (m: M4): M4 => [m[0], m[1], m[2], 0, m[4], m[5], m[6], 0, m[8], m[9], m[10], 0, 0, 0, 0, 1];
  for (let b = 0; b < nB; b++) {
    const p = H.parent[b],
      M = p >= 0 ? G[p] : ident();
    let r = R[b];
    // os cinco dedos do pé dobram juntos, com o giro pedido para o do meio
    const toe = /^toe[1245]-1\.([LR])$/.exec(H.bones[b]);
    if (toe) {
      const m = bi('toe3-1.' + toe[1]);
      if (D[m] && !D[b]) {
        [D[b], rest[b]] = [D[m], rest[m]];
        if (R[m] && !r) r = R[m];
      } else if (R[m] && !r) r = R[m];
      if (W[m] && !W[b]) W[b] = W[m];
    }
    if (D[b]) {
      const t = norm(xfd(invert(rotOnly(M)), D[b]!)),
        q = rest[b],
        ax = cross(q, t),
        s = len(ax),
        c = dot(q, t);
      const al = s < 1e-6 ? (c > 0 ? ident() : rotationAxis(basis(q)[0], Math.PI)) : rotationAxis(ax, Math.atan2(s, c));
      r = r ? mmul(al, r) : al;
    }
    if (W[b]) r = r ? mmul(r, W[b]!) : W[b]; // gira em torno do eixo antes de apontar
    G[b] = r ? mmul(M, mmul(translation(J0[b]), mmul(r, translation(mul(J0[b], -1))))) : M;
  }
  if (G.some((g) => g !== G[0] || g.some((x, i) => x !== (i % 5 ? 0 : 1)))) {
    const si = arr('si') as Uint8Array,
      sw = arr('sw') as Uint8Array,
      Q = P.slice();
    for (let v = 0; v < nR; v++) {
      let x = 0,
        yy = 0,
        z = 0,
        w = 0;
      const px = Q[3 * v],
        py = Q[3 * v + 1],
        pz2 = Q[3 * v + 2];
      for (let k = 0; k < 4; k++) {
        const s = sw[4 * v + k];
        if (!s) continue;
        const m = G[si[4 * v + k]];
        x += s * (m[0] * px + m[4] * py + m[8] * pz2 + m[12]);
        yy += s * (m[1] * px + m[5] * py + m[9] * pz2 + m[13]);
        z += s * (m[2] * px + m[6] * py + m[10] * pz2 + m[14]);
        w += s;
      }
      if (w) {
        P[3 * v] = x / w;
        P[3 * v + 1] = yy / w;
        P[3 * v + 2] = z / w;
      }
    }
  }
  const quads = arr('quads') as Uint16Array,
    part = arr('part') as Uint8Array;
  const span = (A: Float32Array): [number, number] => {
      let a = Infinity,
        b = -Infinity;
      for (let f = 0; f < part.length && part[f] === 0; f++)
        for (let c = 0; c < 4; c++) {
          const h = A[3 * quads[4 * f + c] + 1];
          if (h < a) a = h;
          if (h > b) b = h;
        }
      return [a, b];
    },
    [lo, hi] = span(P),
    [lo0, hi0] = span(REST),
    // a altura pedida é a da pessoa em pé, qualquer que seja a pose
    k = o.height ? o.height / Math.max(0.2, hi0 - lo0) : 1,
    pel = J0[bi('spine05')];
  const fx = (v: V3): V3 => [(v[0] - 0) * k, (v[1] - lo) * k, (v[2] - pel[2]) * k];
  for (let i = 0; i < nR; i++) {
    P[3 * i] *= k;
    P[3 * i + 1] = (P[3 * i + 1] - lo) * k;
    P[3 * i + 2] = (P[3 * i + 2] - pel[2]) * k;
  }
  const uv16 = arr('uv') as Uint16Array,
    PV = P.subarray(0, 3 * nR),
    along = { ...landmarks(BASE, J0, k, lo0), ...marks },
    eye0 = J0[bi('eye.L')],
    face: Face = {
      eye: Math.abs(eye0[0]) * k,
      y: (eye0[1] - lo0) * k,
      z: (J0[bi('head')][2] - pel[2]) * k,
      top: (hi0 - eye0[1]) * k,
    },
    mk = (names: string[], attrs: boolean, group?: (p: string) => string): Mesh => {
      const ids = names.map((n) => H!.parts.indexOf(n)),
        C: number[] = [],
        S = [0],
        U: number[] = [],
        GR: number[] = [],
        gs: string[] = [];
      for (let f = 0; f < part.length; f++) {
        const pi = ids.indexOf(part[f]);
        if (pi < 0) continue;
        const q = [0, 1, 2, 3].map((c) => quads[4 * f + c]),
          n = q[2] === q[3] ? 3 : 4;
        for (let c = 0; c < n; c++) {
          C.push(q[c]);
          U.push(uv16[2 * (4 * f + c)] / 65535, uv16[2 * (4 * f + c) + 1] / 65535);
        }
        S.push(C.length);
        const gn = group ? group(names[pi]) : names[pi];
        let gi = gs.indexOf(gn);
        if (gi < 0) {
          gi = gs.length;
          gs.push(gn);
        }
        GR.push(gi);
      }
      const m = new Mesh(PV.slice(), S, C, GR);
      m.groups = gs;
      m.uv = Float32Array.from(U);
      m.smooth = 80;
      for (const q in along) m.attrs[q] = { size: 1, data: along[q].slice() };
      if (group || attrs) m.attrs.id = { size: 1, data: Float32Array.from({ length: nR }, (_, i) => i) };
      if (attrs)
        for (const a2 of H!.masks) {
          if (a2 === 'scalp' || a2 === 'brow') continue;
          const d = arr('k:' + a2) as Uint8Array;
          m.attrs[a2] = { size: 1, data: Float32Array.from(d, (x) => x / 255) };
        }
      return compact(m);
    };
  // o tronco sai coberto por um macacão liso (grupo "suit"); abaixo de 18 anos não há como desligar
  const suit = (m: Mesh): Mesh => {
    if (y >= 18 && o.suit === false) return m;
    const cover =
        y >= 18 && o.suit === 'hips'
          ? /^(root|pelvis|spine05|upperleg01)/
          : /^(spine|pelvis|breast|clavicle|shoulder|upperarm01|upperleg0|root)/,
      cov = new Uint8Array(nR),
      si = arr('si') as Uint8Array,
      sw = arr('sw') as Uint8Array;
    for (let v = 0; v < nR; v++) {
      let w = 0;
      for (let q = 0; q < 4; q++) if (cover.test(H!.bones[si[4 * v + q]])) w += sw[4 * v + q];
      cov[v] = w > 140 ? 1 : 0;
    }
    const G2 = m.G.slice();
    let g2 = m.groups.length;
    {
      let f2 = 0;
      for (let f = 0; f < part.length; f++) {
        if (part[f] !== 0) continue;
        if ([0, 1, 2, 3].every((c) => cov[quads[4 * f + c]])) G2[f2] = g2;
        f2++;
      }
    }
    const r = m.share({ G: G2, groups: [...m.groups, 'suit'] }),
      sel = r
        .selVerts((v: any) => v.i >= 0)
        .filter((v) => {
          const { s, c } = r.topo.vc();
          for (let i = s[v]; i < s[v + 1]; i++) if (G2[r.topo.cf[c[i]]] !== g2) return false;
          return true;
        });
    // o macacão segue a malha justa, sem nenhum detalhe de anatomia
    const near = bvhOf(mk(['tights'], false)),
      P = r.P.slice();
    for (const v of sel) {
      const q = near.closest(r.p(v), 0.05);
      if (q) for (let k = 0; k < 3; k++) P[3 * v + k] = q.p[k];
    }
    const even = smoothVerts(r.share({ P }), 6, { sel, strength: 0.5 });
    if (typeof o.suit !== 'string' || y < 18) return displace(even, 0.0015, sel);
    // pele de criatura: a borda se mistura com a pele em volta, sem degrau
    const deep = new Uint8Array(r.nV),
      { ea, eb, nE } = r.topo;
    for (const v of sel) deep[v] = 1;
    for (let k = 1; k < 5; k++) {
      const up: number[] = [];
      for (const v of sel) if (deep[v] === k) up.push(v);
      const low = new Uint8Array(r.nV);
      for (let e = 0; e < nE; e++) {
        if (deep[ea[e]] < k) low[eb[e]] = 1;
        if (deep[eb[e]] < k) low[ea[e]] = 1;
      }
      for (const v of up) if (!low[v]) deep[v] = k + 1;
    }
    const Q = r.P.slice();
    for (const v of sel) for (let k = 0; k < 3; k++) Q[3 * v + k] += (even.P[3 * v + k] - Q[3 * v + k]) * Math.min(1, deep[v] / 4);
    return r.share({ P: Q });
  };
  let rig0: Body | null = null;
  const joints: Record<string, V3> = {},
    tips: Record<string, V3> = {},
    rest0: Record<string, V3> = {},
    frames: Record<string, M4> = {},
    // repouso em metros → repouso cru → pose crua → pose em metros
    into = mmul(translation([0, lo0, pel[2]]), scaling([1 / k, 1 / k, 1 / k])),
    outo = mmul(scaling([k, k, k]), translation([0, -lo, -pel[2]]));
  for (const [n, [b]] of Object.entries(BONE))
    for (const s of ['', '.L', '.R']) {
      const i = bi(b + s);
      if (i < 0) continue;
      const p = J0[i],
        m = G[i];
      rest0[n + s.replace('.', '_')] = [p[0] * k, (p[1] - lo0) * k, (p[2] - pel[2]) * k];
      frames[n + s.replace('.', '_')] = mmul(outo, mmul(m, into));
      joints[n + s.replace('.', '_')] = fx([
        m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
        m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
        m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      ]);
    }
  for (const s of ['L', 'R']) {
    const put = (n: string, raw: string) => {
      const b = bi(raw + '.' + s);
      if (b >= 0) tips[n + '_' + s] = fx(xf(G[b], J1[b]));
    };
    ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach((n, i) => put(n, `finger${i + 1}-3`));
    for (let i = 1; i <= 5; i++) put('toe' + i, `toe${i}-${i === 1 ? 2 : 3}`);
  }
  const sd = (m: Mesh, n = o.subdiv ?? 1) => (n > 0 ? subdivide(m, n) : m),
    bare = suit(mk(['skin'], true)),
    cage = o.refine ? o.refine(bare, { joints, rest: rest0, tips, frames, face }) : bare,
    skin = hairMasks(numbered(sd(cage)), face),
    eyes = join(
      (['L', 'R'] as const).map((q) => {
        const e = mk(['eye' + q], false),
          b = e.bounds(),
          m = G[bi('eye.' + q)];
        return eyeball(b.center, (b.size[0] + b.size[1]) / 4, norm([m[8], m[9], m[10]]));
      }),
    ),
    lashes = mk(['lash'], false),
    teeth = sd(mk(['teeth'], false)),
    tongue = sd(mk(['tongue'], false));
  return {
    get rig() {
      if (rig0) return rig0;
      rig0 = bodyRig(
        mk(['skin', 'tights'], false, () => ''),
        joints,
        o.jaw,
      );
      rig0.skin = fineWeights(cage, o.subdiv ?? 1, rig0);
      return rig0;
    },
    skin,
    eyes,
    lashes,
    teeth,
    tongue,
    tights: mk(['tights'], false),
    skirt: mk(['skirt'], false),
    hairCap: mk(['hair'], false),
    body: join([skin, eyes, lashes, teeth, tongue]),
    joints,
    tips,
    rest: rest0,
    frames,
    face,
    height: (hi0 - lo0) * k,
  };
}
/** ossos crus reunidos no esqueleto de jogo, do quadril para as pontas */
const LIMB = ['clavicle', 'upperarm', 'forearm', 'hand'],
  FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((f) => [f, f + '2', f + '3']),
  GAME = [
    'hips',
    'spine',
    'chest',
    'neck',
    'head',
    ...['_L', '_R'].flatMap((s) => [...LIMB, ...FINGERS, 'thigh', 'shin', 'foot', 'toes'].map((n) => n + s)),
  ],
  UP: Record<string, string> = {
    spine: 'hips',
    chest: 'spine',
    neck: 'chest',
    head: 'neck',
    clavicle: 'chest',
    upperarm: 'clavicle',
    forearm: 'upperarm',
    hand: 'forearm',
    thigh: 'hips',
    shin: 'thigh',
    foot: 'shin',
    toes: 'foot',
    jaw: 'head',
  };
/** numera os pontos da pele pronta (de 1 em diante), para o esqueleto achar o peso exato de cada um mesmo depois de recortada */
function numbered(m: Mesh): Mesh {
  const { id: _, ...attrs } = m.attrs;
  return m.share({ attrs: { ...attrs, skinI: { size: 1, data: Float32Array.from({ length: m.nV }, (_, i) => i + 1) } }, last: m.last });
}
/** pesos da pele subdividida, levados pela própria subdivisão: na axila e no pescoço o ponto mais próximo erra de lado */
function fineWeights(cage: Mesh, levels: number, b: Body): NonNullable<Body['skin']> {
  const nB = b.bones.length,
    where = new Map<number, number>(),
    raw = b.mesh.attrs.id.data,
    id = cage.attrs.id.data,
    W = new Float32Array(nB * cage.nV);
  for (let v = 0; v < raw.length; v++) where.set(raw[v], v);
  for (let v = 0; v < cage.nV; v++) {
    const i = where.get(id[v])!;
    for (let q = 0; q < 4; q++) W[v * nB + b.j[4 * i + q]] += b.w[4 * i + q];
  }
  const m = new Mesh(cage.P, cage.S, cage.C);
  m.crease = cage.crease;
  m.attrs = { w: { size: nB, data: W } };
  const f = levels > 0 ? subdivide(m, levels) : m;
  return { P: f.P, w: f.attrs.w.data };
}
function bodyRig(m: Mesh, joints: Record<string, V3>, jaw = false): Body {
  const bones = jaw ? [...GAME, 'jaw'] : GAME,
    si = arr('si') as Uint8Array,
    sw = arr('sw') as Uint8Array,
    raw = H!.bones,
    name = (i: number): string => {
      for (let b = i; b >= 0; b = H!.parent[b]) {
        const [n, s] = raw[b].split('.'),
          t = s ? '_' + s : '';
        if (/^toe/.test(n)) return 'toes' + t;
        if (n === 'head') return 'head';
        if (n === 'root') return 'hips';
        for (const k in BONE) if (BONE[k][0] === n && bones.includes(k + t)) return k + t;
      }
      return 'hips';
    },
    to = raw.map((_, i) => bones.indexOf(name(i))),
    id = m.attrs.id.data,
    j = new Uint8Array(4 * m.nV),
    w = new Float32Array(4 * m.nV);
  for (let v = 0; v < m.nV; v++) {
    const sum = new Map<number, number>();
    let t = 0;
    for (let q = 0; q < 4; q++) {
      const k = 4 * id[v] + q;
      if (!sw[k]) continue;
      sum.set(to[si[k]], (sum.get(to[si[k]]) ?? 0) + sw[k]);
      t += sw[k];
    }
    let q = 0;
    for (const [b, x] of sum) {
      j[4 * v + q] = b;
      w[4 * v + q++] = x / t;
    }
  }
  return {
    bones,
    parent: bones.map((n) => {
      const [k, s] = n.split('_'),
        d = /\d$/.exec(k);
      if (n === 'hips') return -1;
      const u = d ? (d[0] === '2' ? k.slice(0, -1) : k.slice(0, -1) + '2') : (UP[k] ?? 'hand');
      return bones.indexOf(bones.includes(u) ? u : `${u}_${s}`);
    }),
    at: bones.map((n) => joints[n]),
    mesh: m,
    j,
    w,
  };
}
const line = (T: [number, number][], x: number) => {
  if (x <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++)
    if (x <= T[i][0]) {
      const t = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
      return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * t * t * (3 - 2 * t);
    }
  return T[T.length - 1][1];
};
/** ângulos (graus) de um ponto da cabeça em repouso: az 0 na frente, 180 atrás; el 0 na altura dos olhos */
export const headAngles = (f: Face, x: number, y: number, z: number): [number, number] => [
  Math.atan2(Math.abs(x), z - f.z) / DEG,
  Math.atan2(y - f.y, Math.hypot(x, z - f.z)) / DEG,
];
/** linha do couro cabeludo: elevação em que o cabelo começa, por azimute */
const HAIRLINE: [number, number][] = [
  [0, 43],
  [18, 43],
  [34, 38],
  [48, 28],
  [60, 16],
  [70, 0],
  [77, -7],
  [84, 0],
  [92, 15],
  [104, 14],
  [118, -4],
  [138, -30],
  [180, -40],
];
const CHEEK: [number, number][] = [
  [0, -20],
  [13, -21],
  [20, -28],
  [34, -31],
  [52, -27],
  [66, -15],
  [76, 2],
  [90, 4],
];
const JAW: [number, number][] = [
  [0, -62],
  [28, -61],
  [55, -57],
  [78, -48],
  [90, -40],
];
/** quanto o ponto está dentro do couro cabeludo, em graus */
export const scalpAt = (f: Face, x: number, y: number, z: number) => {
  const [a, e] = headAngles(f, x, y, z);
  return e - line(HAIRLINE, a);
};
/** barba 0..1: bochecha, queixo, bigode e costeleta, sem os lábios */
export const beardAt = (f: Face, x: number, y: number, z: number) => {
  const [a, e] = headAngles(f, x, y, z);
  if (a > 90 || y > f.y + f.top * 0.1) return 0;
  const m = Math.hypot(a / 15.5, (e + 31) / 4.4);
  return clamp((line(CHEEK, a) - e) / 5) * clamp((e - line(JAW, a)) / 6) * clamp((90 - a) / 6) * clamp((m - 1) * 3);
};
const BROW: [number, number, number][] = [
  [0.42, 0.62, 0.15],
  [0.7, 0.74, 0.16],
  [1.1, 0.88, 0.13],
  [1.45, 0.88, 0.09],
  [1.88, 0.62, 0.03],
];
/** sobrancelha 0..1 e a direção do pelo no plano do rosto */
export const browAt = (f: Face, x: number, y: number, z: number): [number, number, number] => {
  if (z < f.z + f.top * 0.45) return [0, 0, 0];
  const u = Math.abs(x) / f.eye,
    v = (y - f.y) / f.eye;
  let best = 9,
    w = 0,
    dx = 1,
    dy = 0,
    off = 0;
  for (let i = 0; i + 1 < BROW.length; i++) {
    const [ax, ay, aw] = BROW[i],
      [bx, by, bw] = BROW[i + 1],
      t = clamp(((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)),
      d = Math.hypot(u - ax - (bx - ax) * t, v - ay - (by - ay) * t);
    if (d < best) {
      best = d;
      w = aw + (bw - aw) * t;
      dx = bx - ax;
      dy = by - ay;
      off = v - ay - (by - ay) * t;
    }
  }
  const l = Math.hypot(dx, dy),
    in0 = clamp((0.95 - u) / 0.6);
  return [clamp((w - best) / (w * 0.6)), (Math.sign(x) * dx) / l, dy / l + in0 * 0.9 - (off / (w || 1)) * 0.5];
};
/** máscaras do couro cabeludo, da sobrancelha e da barba, pela posição de repouso */
export function hairMasks(m: Mesh, f: Face): Mesh {
  const n = m.nV,
    X = m.attrs.rx.data,
    Y = m.attrs.ry.data,
    Z = m.attrs.rz.data,
    A = ['scalp', 'brow', 'beard'].map(() => new Float32Array(n));
  for (let i = 0; i < n; i++) {
    if (Y[i] < f.y - f.top * 1.6) continue;
    A[0][i] = clamp(scalpAt(f, X[i], Y[i], Z[i]) / 11 + 0.38);
    A[1][i] = browAt(f, X[i], Y[i], Z[i])[0];
    A[2][i] = beardAt(f, X[i], Y[i], Z[i]);
  }
  return m.share({
    attrs: { ...m.attrs, scalp: { size: 1, data: A[0] }, brow: { size: 1, data: A[1] }, beard: { size: 1, data: A[2] } },
    last: m.last,
  });
}
/**
 * Coordenadas do corpo em repouso, para recortar roupas e pintar por região:
 * arm 0 ombro, 1 cotovelo, 2 punho; leg 0 quadril, 1 joelho, 2 tornozelo; torso 0 quadril, 1 base do pescoço;
 * rx, ry, rz a posição em metros antes da pose.
 */
function landmarks(R: Float32Array, J: V3[], k: number, lo: number): Record<string, Float32Array> {
  const n = R.length / 3,
    bi = (x: string) => H!.bones.indexOf(x),
    si = arr('si') as Uint8Array,
    sw = arr('sw') as Uint8Array,
    A: Record<string, Float32Array> = {},
    kind = H!.bones.map((b) =>
      /^(upperarm|lowerarm|wrist|metacarpal|finger)/.test(b) ? 1 : /^(upperleg|lowerleg|foot|toe)/.test(b) ? 2 : 0,
    ),
    hip = J[bi('upperleg01.L')][1],
    neck = J[bi('neck01')][1],
    pz = J[bi('spine05')][2];
  for (const q of ['arm', 'leg', 'torso', 'rx', 'ry', 'rz']) A[q] = new Float32Array(n);
  const chain = ['L', 'R'].map((s) => [
      ['upperarm01', 'lowerarm01', 'wrist'].map((b) => J[bi(b + '.' + s)]),
      ['upperleg01', 'lowerleg01', 'foot'].map((b) => J[bi(b + '.' + s)]),
    ]),
    along = (p: V3, [a, b, c]: V3[]) => {
      const u = sub(b, a),
        v = sub(c, b),
        t = dot(sub(p, a), u) / dot(u, u);
      return t < 1 ? Math.max(0, t) : 1 + Math.max(0, dot(sub(p, b), v) / dot(v, v));
    };
  for (let i = 0; i < n; i++) {
    const p: V3 = [R[3 * i], R[3 * i + 1], R[3 * i + 2]],
      side = p[0] >= 0 ? 0 : 1;
    let wa = 0,
      wl = 0,
      w = 0;
    for (let q = 0; q < 4; q++) {
      const s = sw[4 * i + q],
        g = kind[si[4 * i + q]];
      w += s;
      if (g === 1) wa += s;
      else if (g === 2) wl += s;
    }
    w ||= 1;
    if (wa) A.arm[i] = (along(p, chain[side][0]) * wa) / w;
    if (wl) A.leg[i] = (along(p, chain[side][1]) * wl) / w;
    A.torso[i] = (p[1] - hip) / (neck - hip);
    A.rx[i] = p[0] * k;
    A.ry[i] = (p[1] - lo) * k;
    A.rz[i] = (p[2] - pz) * k;
  }
  return A;
}
/** Globo ocular com córnea saliente; os atributos ex, ey, ez dão a direção no referencial do olho (z = olhar). */
export function eyeball(at: V3 = [0, 0, 0], radius = 0.012, dir: V3 = [0, 0, 1], segments = 32): Mesh {
  const A = [5, 10, 15, 19, 22.5, 25.5, 28, 30, 32, 35, 40, 48, 58, 70, 84, 100, 116, 134, 156],
    [x, y, z] = basis(norm(dir)),
    P: number[] = [],
    L: number[] = [],
    S = [0],
    C: number[] = [],
    n = segments;
  const put = (a: number, t: number) => {
    const s = Math.sin(a * DEG),
      l: V3 = [s * Math.cos(t), s * Math.sin(t), Math.cos(a * DEG)],
      r = radius * (1 + (a < 32 ? 0.05 * (1 - (a / 32) ** 2) : 0));
    L.push(...l);
    for (let k = 0; k < 3; k++) P.push(at[k] + r * (l[0] * x[k] + l[1] * y[k] + l[2] * z[k]));
  };
  put(0, 0);
  for (const a of A) for (let i = 0; i < n; i++) put(a, (i / n) * Math.PI * 2);
  put(180, 0);
  const id = (r: number, i: number) => 1 + r * n + (i % n),
    last = 1 + A.length * n;
  for (let i = 0; i < n; i++) {
    C.push(0, id(0, i), id(0, i + 1));
    S.push(C.length);
  }
  for (let r = 0; r + 1 < A.length; r++)
    for (let i = 0; i < n; i++) {
      C.push(id(r, i), id(r + 1, i), id(r + 1, i + 1), id(r, i + 1));
      S.push(C.length);
    }
  for (let i = 0; i < n; i++) {
    C.push(last, id(A.length - 1, i + 1), id(A.length - 1, i));
    S.push(C.length);
  }
  const m = new Mesh(P, S, C);
  m.groups = ['eye'];
  m.smooth = 180;
  const N = L.length / 3;
  for (let k = 0; k < 3; k++) m.attrs['e' + 'xyz'[k]] = { size: 1, data: Float32Array.from({ length: N }, (_, i) => L[3 * i + k]) };
  return m;
}
