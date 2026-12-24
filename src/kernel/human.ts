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
  rotationAxis,
  rotationEuler,
  invert,
  xfd,
  DEG,
} from './math.ts';
import { Mesh, compact, join } from './mesh.ts';
import { subdivide, smoothVerts, displace } from './ops.ts';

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
};
export interface Pose {
  /** direção de cada membro no espaço do personagem: {upperarm_L:[.2,-1,0]} */ dir?: Record<string, V3>;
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
      upperarm_R: [-0.42, -0.9, -0.12],
      forearm_R: [0.5, -0.45, 0.62],
      hand_R: [0.8, -0.2, 0.3],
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
export interface Human {
  /** pele (com máscaras lip, cheek, nose, ear, brow, eye, jaw, scalp) */ skin: Mesh;
  eyes: Mesh;
  lashes: Mesh;
  teeth: Mesh;
  tongue: Mesh;
  /** malha de roupa justa que acompanha o corpo: recorte com keep(...) */ tights: Mesh;
  skirt: Mesh;
  hairCap: Mesh;
  /** pele + olhos + cílios + dentes + língua */ body: Mesh;
  /** posições das juntas já na pose */ joints: Record<string, V3>;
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
  const ex = typeof o.expression === 'string' ? { [o.expression]: 1 } : (o.expression ?? {});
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
  // pose
  const pz: Pose =
      typeof o.pose === 'string'
        ? (POSES[o.pose] ??
          (() => {
            throw new Error(`human(): pose "${o.pose}" não existe. Use ${Object.keys(POSES).join(', ')} ou {dir,rot,curl}.`);
          })())
        : (o.pose ?? POSES.a),
    nB = H.bones.length,
    R: (M4 | null)[] = new Array(nB).fill(null),
    D: (V3 | null)[] = new Array(nB).fill(null),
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
  const G: M4[] = new Array(nB),
    rotOnly = (m: M4): M4 => [m[0], m[1], m[2], 0, m[4], m[5], m[6], 0, m[8], m[9], m[10], 0, 0, 0, 0, 1];
  let posed = false;
  for (let b = 0; b < nB; b++) {
    const p = H.parent[b],
      M = p >= 0 ? G[p] : ident();
    let r = R[b];
    if (D[b]) {
      const t = norm(xfd(invert(rotOnly(M)), D[b]!)),
        q = rest[b],
        ax = cross(q, t),
        s = len(ax),
        c = dot(q, t);
      const al = s < 1e-6 ? (c > 0 ? ident() : rotationAxis(basis(q)[0], Math.PI)) : rotationAxis(ax, Math.atan2(s, c));
      r = r ? mmul(al, r) : al;
    }
    if (r) posed = true;
    G[b] = r ? mmul(M, mmul(translation(J0[b]), mmul(r, translation(mul(J0[b], -1))))) : M;
  }
  if (posed) {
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
  let lo = Infinity,
    hi = -Infinity;
  for (let f = 0; f < part.length && part[f] === 0; f++)
    for (let c = 0; c < 4; c++) {
      const h = P[3 * quads[4 * f + c] + 1];
      if (h < lo) lo = h;
      if (h > hi) hi = h;
    }
  const k = o.height && !posed ? o.height / (hi - lo) : o.height ? o.height / Math.max(0.2, hi - lo) : 1,
    pel = J0[bi('spine05')];
  const fx = (v: V3): V3 => [(v[0] - 0) * k, (v[1] - lo) * k, (v[2] - pel[2]) * k];
  for (let i = 0; i < nR; i++) {
    P[3 * i] *= k;
    P[3 * i + 1] = (P[3 * i + 1] - lo) * k;
    P[3 * i + 2] = (P[3 * i + 2] - pel[2]) * k;
  }
  const uv16 = arr('uv') as Uint16Array,
    PV = P.subarray(0, 3 * nR),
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
      if (attrs)
        for (const a2 of H!.masks) {
          const d = arr('k:' + a2) as Uint8Array;
          m.attrs[a2] = { size: 1, data: Float32Array.from(d, (x) => x / 255) };
        }
      return compact(m);
    };
  // menor de 18: o tronco sempre sai coberto por um macacão liso (grupo "suit")
  const suit = (m: Mesh): Mesh => {
    if (y >= 18) return m;
    const cov = new Uint8Array(nR),
      si = arr('si') as Uint8Array,
      sw = arr('sw') as Uint8Array;
    for (let v = 0; v < nR; v++) {
      let w = 0;
      for (let q = 0; q < 4; q++)
        if (/^(spine|pelvis|breast|clavicle|shoulder|upperarm01|upperleg0|root)/.test(H!.bones[si[4 * v + q]])) w += sw[4 * v + q];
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
    return displace(smoothVerts(r, 14, { sel, strength: 0.6 }), 0.004, sel);
  };
  const sd = (m: Mesh, n = o.subdiv ?? 1) => (n > 0 ? subdivide(m, n) : m),
    skin = sd(suit(mk(['skin'], true))),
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
  const joints: Record<string, V3> = {};
  for (const [n, [b]] of Object.entries(BONE))
    for (const s of ['', '.L', '.R']) {
      const i = bi(b + s);
      if (i < 0) continue;
      const p = J0[i],
        m = G[i];
      joints[n + s.replace('.', '_')] = fx([
        m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
        m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
        m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      ]);
    }
  return {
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
    height: (hi - lo) * k,
  };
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
