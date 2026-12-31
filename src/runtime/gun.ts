/**
 * Bancada de armas para jogo: só a forma externa. Tudo em milímetros, com o cano apontado para +X,
 * a linha do cano em y = 0 e o lado direito da arma em +Z. As peças entram na cena já em metros.
 */
import { type V2, type V3, TAU, clamp, lerp } from '../kernel/math.ts';
import { Mesh, join } from '../kernel/mesh.ts';
import { smooth2 } from '../kernel/curve.ts';
import { Shape, circle, gear, ngon, rect } from '../kernel/shape2d.ts';
import { box as boxOf, cylinder } from '../kernel/prims.ts';
import { decimate } from '../kernel/detail.ts';
import type { Sdf } from '../kernel/sdf.ts';
import { extrudeShape, gridSurface, lathe, tube } from '../kernel/surface.ts';
import { Mat, mat } from '../material/spec.ts';
import type { Ease } from '../doc/anim.ts';
import { type SightKind, type SightOpts, makeSight } from '../doc/sight.ts';
import type { AddOpts, Piece, Run } from './api.ts';
import { type ArcoOpts, type BrancaOpts, type Folha, type GranadaOpts, type LaminaOpts, arcoVivo, armaBranca, espoleta, folha, lancada, noArco } from './branca.ts';
import { type BrandText, brandAspect, brandShape } from './marca.ts';
import { type Calibre, type DesmontaOpts, type PenteOpts, cartucho, desmonta, pente , cartucho12 } from './municao.ts';
import { type FundoOpts, type MiolosOpts, type TopoOpts, fundo, miolo, topo } from './pistola.ts';
import { type BombaOpts, type FerrolhoOpts, type RevolverOpts, bomba, ferrolhoDeMao, porLamina, revolver } from './manejo.ts';
import { type CargaOpts, type LongaOpts, carga, longa, bipeDobrado, porPassos } from './longa.ts';

const mm = 0.001;
export type Pts = V2[] | Shape;
const S = (p: Pts) => (p instanceof Shape ? p : Shape.of(p));

/** leva cada face d para fora (ou para dentro): em cada quina o vértice vai aonde os planos deslocados se encontram */
function engorda(m: Mesh, d: number): Mesh {
  const N = m.faceNormals(),
    Q = new Float64Array(m.nV * 9);
  for (let f = 0; f < m.nF; f++) {
    const x = N[4 * f],
      y = N[4 * f + 1],
      z = N[4 * f + 2],
      w = Math.min(1, N[4 * f + 3] * 1e7);
    if (!w) continue;
    for (let c = m.S[f]; c < m.S[f + 1]; c++) {
      const k = 9 * m.C[c];
      Q[k] += w * x * x;
      Q[k + 1] += w * x * y;
      Q[k + 2] += w * x * z;
      Q[k + 3] += w * y * y;
      Q[k + 4] += w * y * z;
      Q[k + 5] += w * z * z;
      Q[k + 6] += w * x;
      Q[k + 7] += w * y;
      Q[k + 8] += w * z;
    }
  }
  const P = m.P.slice();
  for (let v = 0; v < m.nV; v++) {
    const k = 9 * v,
      e = 0.02 * (Q[k] + Q[k + 3] + Q[k + 5]) + 1e-12,
      a = Q[k] + e,
      b = Q[k + 1],
      c = Q[k + 2],
      g = Q[k + 3] + e,
      h = Q[k + 4],
      i = Q[k + 5] + e,
      det = a * (g * i - h * h) - b * (b * i - h * c) + c * (b * h - g * c),
      [p, q, r] = [Q[k + 6], Q[k + 7], Q[k + 8]],
      s: V3 = [
        (p * (g * i - h * h) - b * (q * i - h * r) + c * (q * h - g * r)) / det,
        (a * (q * i - h * r) - p * (b * i - h * c) + c * (b * r - q * c)) / det,
        (a * (g * r - q * h) - b * (b * r - q * c) + p * (b * h - g * c)) / det,
      ],
      l = Math.hypot(...s),
      t = l > 2 ? 2 / l : 1;
    for (let j = 0; j < 3; j++) P[3 * v + j] += d * t * s[j];
  }
  return m.share({ P });
}

/** interpolação monótona: passa pelos pontos sem criar barriga entre eles; x repetido vira degrau */
function mono(X: number[], Y: number[]): (x: number, seg: number) => number {
  const n = X.length,
    d: number[] = [],
    m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push(X[i + 1] === X[i] ? NaN : (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) {
    const a = d[i - 1],
      b = d[i];
    if (i === 0 || Number.isNaN(a)) m[i] = Number.isNaN(b) ? 0 : b;
    else if (i === n - 1 || Number.isNaN(b)) m[i] = a;
    else m[i] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }
  // nos degraus a tangente de cada lado é a do próprio trecho
  return (x, i) => {
    const h = X[i + 1] - X[i];
    if (!h) return Y[i + 1];
    const t = clamp((x - X[i]) / h, 0, 1),
      a = i > 0 && X[i] === X[i - 1] ? d[i] : m[i],
      b = i + 2 < n && X[i + 1] === X[i + 2] ? d[i] : m[i + 1],
      t2 = t * t,
      t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * a + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h * b;
  };
}
export interface BodyOpts {
  /** pontos em volta */ seg?: number;
  /** anéis entre estações */ steps?: number;
  /** raio do arredondado em cada ponta [início, fim] */ cap?: [number, number];
  /** trechos retos entre estações */ linear?: boolean;
  /** desloca em z */ z?: number;
}
/** estação do corpo: [posição, limite de cima (ou de trás), limite de baixo (ou da frente), largura, expoente, expoente de baixo, afinamento] */
export type Station = [number, number, number, number, number?, number?, number?];
function stack(axis: 'x' | 'y', rows: Station[], o: BodyOpts = {}): Mesh {
  if (rows.length < 2) throw new Error('body()/post(): use pelo menos duas estações.');
  const R = rows.slice().sort((a, b) => a[0] - b[0]),
    U = R.map((r) => r[0]),
    ch = [1, 2, 3, 4, 5, 6].map((k) => R.map((r) => (r[k] as number) ?? (k === 4 ? 2.6 : k === 5 ? ((r[4] as number) ?? 2.6) : 0))),
    F = ch.map((c) => mono(U, c)),
    seg = o.seg ?? 44,
    steps = o.linear ? 1 : (o.steps ?? 5),
    [c0, c1] = o.cap ?? [0, 0],
    A = U[0],
    B = U[U.length - 1],
    P: { u: number; at: number; i: number; ins: number }[] = [],
    segOf = (u: number) => {
      let i = 0;
      while (i < U.length - 2 && u >= U[i + 1]) i++;
      return i;
    },
    NC = 4;
  if (c0)
    for (let k = 0; k < NC; k++) {
      const t = (k / NC) * (Math.PI / 2);
      P.push({ u: A + c0 * (1 - Math.sin(t)), at: A + c0, i: segOf(A + c0), ins: c0 * (1 - Math.cos(t)) });
    }
  if (c0)
    P.reverse().forEach(
      (p, k) => ((p.u = A + c0 * (1 - Math.cos((k / NC) * (Math.PI / 2)))), (p.ins = c0 * (1 - Math.sin((k / NC) * (Math.PI / 2))))),
    );
  for (let i = 0; i < U.length - 1; i++) {
    const n = U[i + 1] === U[i] ? 1 : steps;
    for (let k = i ? 1 : 0; k <= n; k++) {
      const u = lerp(U[i], U[i + 1], k / n);
      if (u < A + c0 - 1e-6 || u > B - c1 + 1e-6) continue;
      P.push({ u, at: u, i, ins: 0 });
    }
  }
  if (c0 && !P.some((p) => !p.ins && Math.abs(p.u - A - c0) < 1e-6)) P.splice(NC, 0, { u: A + c0, at: A + c0, i: segOf(A + c0), ins: 0 });
  if (c1) {
    if (!P.some((p) => !p.ins && Math.abs(p.u - B + c1) < 1e-6)) P.push({ u: B - c1, at: B - c1, i: segOf(B - c1), ins: 0 });
    for (let k = 1; k <= NC; k++) {
      const t = (k / NC) * (Math.PI / 2);
      P.push({ u: B - c1 + c1 * Math.sin(t), at: B - c1, i: segOf(B - c1), ins: c1 * (1 - Math.cos(t)) });
    }
  }
  const pw = (x: number, e: number) => Math.sign(x) * Math.pow(Math.abs(x), e),
    nv = P.length - 1;
  const ring = P.map(({ u, at, i, ins }) => {
    const [t, b, w, n, nb, tp] = F.map((f) => f(at, i)),
      c = (t + b) / 2,
      h = Math.max(0.05, Math.abs(t - b) / 2 - ins),
      hw = Math.max(0.05, w / 2 - ins),
      L: V3[] = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * TAU,
        s = Math.sin(a),
        e = 2 / Math.max(0.6, s >= 0 ? n : nb),
        q = pw(s, e),
        z = pw(Math.cos(a), e) * hw * (1 + tp * q) + (o.z ?? 0);
      L.push(axis === 'x' ? [u, c + h * q, z] : [c + h * q, u, z]);
    }
    return L;
  });
  const per = ring.map((L) => {
    const p = [0];
    for (let k = 0; k < seg; k++) {
      const a = L[k],
        b = L[(k + 1) % seg];
      p.push(p[k] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
    return p;
  });
  const m = gridSurface(seg, nv, (i, j) => ring[j][i % seg], { wrapU: true, st: (i, j) => [per[j][i] ?? per[j][seg], P[j].u] });
  const caps = [0, nv].map((j) => {
    const L = ring[j],
      ix = L.map((_, i) => i);
    const f = Mesh.from(L, [j ? ix : ix.slice().reverse()]);
    f.st = Float32Array.from((j ? ix : ix.slice().reverse()).flatMap((i) => (axis === 'x' ? [L[i][2], L[i][1]] : [L[i][0], L[i][2]])));
    return f;
  });
  let r = join([m, ...caps]).weld(1e-4);
  // volume com sinal: decide para que lado as faces olham
  let v = 0;
  const { P: Q, S: s, C } = r;
  for (let f = 0; f < r.nF; f++)
    for (let c = s[f] + 1; c < s[f + 1] - 1; c++) {
      const a = 3 * C[s[f]],
        b = 3 * C[c],
        d = 3 * C[c + 1];
      v +=
        Q[a] * (Q[b + 1] * Q[d + 2] - Q[b + 2] * Q[d + 1]) -
        Q[a + 1] * (Q[b] * Q[d + 2] - Q[b + 2] * Q[d]) +
        Q[a + 2] * (Q[b] * Q[d + 1] - Q[b + 1] * Q[d]);
    }
  if (v < 0) r = r.flip();
  r.smooth = 42;
  return r;
}

/**
 * Friso fechado sobre uma superfície: percorre os pontos 2D de p, levados ao espaço por `at`. `side` dá a direção da largura
 * (recebe a tangente 2D e o ponto) e `up` para onde o friso cresce. As pontas somem arredondadas.
 */
function relief(p: V2[], at: (q: V2) => V3, side: (t: V2, q: V2) => V3, up: (q: V2) => V3, half: number, h: number, flat = 0): Mesh {
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const len = L[L.length - 1] || 1e-6,
    // mais anéis nas pontas, onde o contorno arredonda
    T: number[] = [],
    cap = Math.min(half, len / 2),
    mid = Math.max(1, Math.round((len - 2 * cap) / Math.max(2, half)));
  for (let i = 0; i <= 5; i++) T.push(cap * (1 - Math.cos((i / 5) * (Math.PI / 2))));
  for (let i = 1; i < mid; i++) T.push(cap + ((len - 2 * cap) * i) / mid);
  for (let i = 5; i >= 0; i--) T.push(len - cap * (1 - Math.cos((i / 5) * (Math.PI / 2))));
  const rows = T.filter((v, i) => !i || v - T[i - 1] > 1e-6).map((d) => {
      let i = 0;
      while (i < p.length - 2 && L[i + 1] < d) i++;
      const k = (d - L[i]) / (L[i + 1] - L[i] || 1),
        q: V2 = [lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k)],
        a = p[Math.max(0, i - (k < 0.5 ? 1 : 0))],
        b = p[Math.min(p.length - 1, i + 1 + (k >= 0.5 ? 1 : 0))],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        e = Math.min(d, len - d) / cap;
      return { q, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as V2, e: e >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e))) };
    }),
    U = 12,
    n = U + 3,
    V: V3[] = [];
  for (const { q, t, e } of rows) {
    const c = at(q),
      d = side(t, q),
      u = up(q),
      w = half * Math.max(0.12, e);
    for (let i = 0; i < n; i++) {
      const a = i > U ? (i === U + 1 ? 1 : -1) : (i / U) * 2 - 1,
        b = Math.max(0, (Math.abs(a) - flat) / (1 - flat)),
        y = i > U ? -0.55 : (0.5 + 0.5 * Math.cos(b * Math.PI)) * h * e - 0.06;
      V.push([c[0] + d[0] * a * w + u[0] * y, c[1] + d[1] * a * w + u[1] * y, c[2] + d[2] * a * w + u[2] * y]);
    }
  }
  const F: number[][] = [],
    m = rows.length;
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < n; i++) F.push([j * n + i, j * n + ((i + 1) % n), (j + 1) * n + ((i + 1) % n), (j + 1) * n + i]);
  F.push(
    Array.from({ length: n }, (_, i) => n - 1 - i),
    Array.from({ length: n }, (_, i) => (m - 1) * n + i),
  );
  return Mesh.from(V, F).fixNormals();
}

/* ---------- acabamentos ---------- */
/** cor e brilho de cada acabamento de metal */
export const FINISHES: Record<string, { color: string; rough: number; metal: number; wear: string; grain: number }> = {
  Oxidado: { color: '#5b5d60', rough: 0.33, metal: 1, wear: '#9ba0a4', grain: 0.2 },
  Fosfatizado: { color: '#5d6163', rough: 0.5, metal: 1, wear: '#b0b4b6', grain: 0.9 },
  Anodizado: { color: '#4b4f55', rough: 0.41, metal: 1, wear: '#bcc0c3', grain: 0.5 },
  Inox: { color: '#b4b7ba', rough: 0.27, metal: 1, wear: '#dcdee0', grain: 0.12 },
  Niquelado: { color: '#cfcfc9', rough: 0.14, metal: 1, wear: '#8d8a80', grain: 0.05 },
  Areia: { color: '#a08a66', rough: 0.45, metal: 0.5, wear: '#6d7073', grain: 0.6 },
  Verde: { color: '#4f5843', rough: 0.46, metal: 0.5, wear: '#7c8084', grain: 0.6 },
  Dourado: { color: '#d8a13c', rough: 0.2, metal: 1, wear: '#f5dc98', grain: 0.08 },
  Bronze: { color: '#7a5a34', rough: 0.34, metal: 1, wear: '#c29a5e', grain: 0.2 },
};
/** materiais de coronha, punho e guarda-mão */
export const STOCKS = ['Nogueira', 'Faia', 'Laminado', 'Baquelite', 'Preto', 'Areia', 'Verde', 'Camuflado', 'Deserto'] as const;
export interface GunOpts {
  /** acabamento original do metal */ finish?: string;
  /** material original das partes de madeira ou polímero */ stock?: string;
  /** desgaste inicial 0..1 */ wear?: number;
  /** cor própria do material da coronha */ stockColor?: string;
}
export type Side = 1 | -1;
/** cabeças de pino e parafuso de fix() */
export type FixKind = 'pino' | 'furo' | 'mola' | 'rebite' | 'trava' | 'sextavado' | 'fenda' | 'allen' | 'torx' | 'phillips';
/** deslocamento a partir do repouso: milímetros e graus */
export interface Rel {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  show?: boolean;
  ease?: Ease;
}
export type Move = [number, Rel];
/** partes móveis de uma arma, para clips() */
export interface Action {
  /** carregador: caminho de saída em etapas (a última é longe da arma) e o encosto antes de travar */
  mag?: { joint: string; out?: Rel[]; seat?: Rel };
  /** ferrolho ou ferrolho corrediço: curso para trás; lock = fica aberto quando a arma esvazia; with = outros eixos no fim do curso, ou uma lista de poses igualmente espaçadas ao longo dele (elo, came) */
  bolt?: {
    joint: string;
    travel: number;
    over?: number;
    lock?: boolean;
    with?: Record<string, Rel | Rel[]>;
    /** só anda quando a mão puxa (alavanca de armar do AR-15) */ hand?: Record<string, Rel>;
    /** posição enquanto o ferrolho está preso aberto (retém do ferrolho) */ held?: Record<string, Rel>;
    label?: string;
  };
  trigger?: { joint: string; pull: Rel };
  /** retém do carregador */ latch?: { joint: string; press: Rel };
  /** seletor: fire = posição de tiro, auto = rajada, stops = posições mostradas na animação do seletor */
  select?: { joint: string; fire?: Rel; auto?: Rel; stops: Rel[] };
  /** cápsula ejetada: velocidade em m/s e deslocamento inicial em mm até a janela */
  shell?: { joint: string; speed?: V3; at?: Rel };
  /** eixos de bolt.with que não andam no tiro (alavanca de armar separada) */ still?: string[];
  /** tiros por minuto */ rate?: number;
  auto?: boolean;
  /** força do coice, 1 = fuzil */ kick?: number;
  /** pose da arma durante a recarga */ tilt?: Rel;
  /** metralhadora de cinta: a tampa abre antes de trocar a caixa e fecha depois */ cover?: { joint: string; open: Rel };
  /** o que anda um passo a cada tiro, como a cinta na bandeja: eixo → deslocamento de um cartucho */ feed?: Record<string, Rel>;
}
export class Gun {
  readonly group: Piece;
  readonly wear: number;
  readonly finish: string;
  readonly stock: string;
  /** acabamento que a arma tem na vida real, usado quando a pessoa deixa "Original" */
  private run: Run;
  private o: GunOpts;
  constructor(run: Run, name: string, o: GunOpts = {}) {
    this.run = run;
    this.o = o;
    const f = o.finish ?? 'Oxidado',
      s = o.stock ?? 'Preto';
    if (!FINISHES[f]) throw new Error(`gun("${name}"): finish "${f}" não existe. Use: ${Object.keys(FINISHES).join(', ')}.`);
    if (!STOCKS.includes(s as any)) throw new Error(`gun("${name}"): stock "${s}" não existe. Use: ${STOCKS.join(', ')}.`);
    const a = run.param('metal', 'Original', { options: ['Original', ...Object.keys(FINISHES)], label: 'Metal' }),
      b = run.param('corpo', 'Original', { options: ['Original', ...STOCKS], label: 'Coronha e punho' });
    this.wear = run.param('desgaste', o.wear ?? 0.35, { min: 0, max: 1, label: 'Desgaste' });
    this.finish = a === 'Original' ? f : a;
    this.stock = b === 'Original' ? s : b;
    this.group = run.group(name);
    run.env = { id: 'vitrine', look: 'filme', floor: false, ...run.env } as any;
    run.cam = { az: 20, el: 9, fov: 22, fit: 0.96, ...run.cam } as any;
  }
  /** põe uma peça na arma; a malha vem em milímetros */
  part(name: string, m: Mesh | Mesh[], look?: Mat | string | Record<string, any>, o: AddOpts = {}): Piece {
    const q = Array.isArray(m) ? join(m) : m;
    return this.run.add(name, q.scale(mm), (look ?? this.metal()) as any, { parent: this.group, ...o });
  }

  /* ---------- partes móveis ---------- */
  /** eixo móvel com o pivô em (x, y, z): agrupa as peças que andam juntas. O nome vira o nó da animação nos motores de jogo */
  joint(name: string, x: number, y: number, z: number, list: (string | Piece)[], parent?: string): Piece {
    return this.run.joint(name, [x * mm, y * mm, z * mm], list, parent ? { parent } : {});
  }
  /** carregador de caixa reto ou curvo, com lábios, cartuchos à vista e eixo_carregador */
  longMag(o: CargaOpts): ReturnType<typeof carga> {
    return carga(this, o);
  }
  /** cartucho calibre 12 deitado, base em x; devolve { base, corpo } */
  shotshell(x: number, y = 0, z = 0, o: { usado?: boolean; comp?: number; seg?: number } = {}): { base: Mesh; corpo: Mesh } {
    return cartucho12(this, x, y, z, o);
  }
  /** lâmina de faca ou espada por estações [x, costas, fio, espessura, desbaste], com fio, canal e curva */
  blade(st: Folha[], o: LaminaOpts = {}): Mesh {
    return folha(st, o);
  }
  /** ponto [x, y] levado para o arco de raio R, o mesmo da lâmina curva */
  onArc(x: number, y: number, R?: number): V2 {
    return noArco(x, y, R);
  }
  /**
   * Põe peças alguns centésimos de milímetro para fora: { nome: mm }. Duas faces de materiais diferentes no mesmo plano piscam na tela do jogo;
   * a que fica por cima precisa estar mesmo por cima. Negativo encolhe.
   */
  folga(o: Record<string, number>): void {
    const L = [...this.run.map.values()];
    for (const [nome, d] of Object.entries(o)) {
      const p = L.find((x) => x.name === nome);
      if (!p || p.isGroup) throw new Error(`folga: não existe a peça "${nome}".`);
      p.mesh = engorda(p.mesh, d * mm);
    }
  }
  /** peças mostradas longe das outras de propósito (bainha ao lado, flecha de reserva) */
  apart(...nomes: string[]): void {
    for (const n of nomes) this.run.apoio.add(n);
  }
  /** eixos, soquetes e golpes de faca ou espada */
  meleeRig(o: BrancaOpts): void {
    if (o.bainha) this.apart(o.lamina[0], o.bainha.n[0]);
    armaBranca(this, o);
  }
  /** arco que puxa de verdade: lâminas dobram, corda abre em V, flecha voa */
  bowRig(o: ArcoOpts): void {
    arcoVivo(this, o);
  }
  /** espoleta de granada com alavanca, pino e argola, já com os clipes */
  fuze(o: GranadaOpts): void {
    espoleta(this, o);
  }
  /** só os clipes de arremesso, para granada de espoleta própria */
  throwRig(o: Parameters<typeof lancada>[1]): void {
    lancada(this, o);
  }
  /** plástico do cartucho */
  hull(color = '#a3170f'): Mat {
    return mat('plastic', { color, rough: 0.34, grain: 0.2 }).name('Plástico do cartucho');
  }
  /** bipé dobrado ao longo do cano, com pernas que descem e abrem em V */
  foldBipod(x: number, y: number, len: number, o: { r?: number; z?: number; abre?: number; look?: Mat; base?: number } = {}): void {
    bipeDobrado(this, x, y, len, o);
  }
  /** eixos, soquetes, clipes e desmontagem de fuzil ou submetralhadora */
  longRig(o: LongaOpts): void {
    longa(this, o);
  }
  /** desmontagem genérica: [eixo, pose fora] na ordem em que as peças saem */
  fieldStrip(passos: [string, Rel][]): void {
    porPassos(this, passos);
  }
  /** revólver: tambor que vira ou de portinhola, cão, gatilho, recarga e giro do tambor */
  revolver(o: RevolverOpts): void {
    revolver(this, o);
  }
  /** ferrolho de mão: abrir, fechar, atirar e ciclar, recarga por carregador, lâmina ou cartuchos soltos */
  boltAction(o: FerrolhoOpts): void {
    ferrolhoDeMao(this, o);
  }
  /** trilhas da recarga por lâmina, para somar numa animação própria */
  stripper(sobe: number, t0: number, fica = false): Record<string, Move[]> {
    return porLamina(sobe, t0, fica);
  }
  /** escopeta de tubo, de bombear ou semiautomática */
  pump(o: BombaOpts): void {
    bomba(this, o);
  }
  /** ponto vazio para o jogo prender coisas: boca do cano (clarão), mãos, mira, janela de ejeção */
  socket(name: string, x: number, y: number, z = 0, rot: V3 = [0, 0, 0], parent: string | Piece = this.group): Piece {
    const p = typeof parent === 'string' ? this.run.get(parent) : parent,
      o = p === this.group ? [0, 0, 0] : p.at;
    return this.run.group(name, { at: [x * mm - o[0], y * mm - o[1], z * mm - o[2]], rotate: rot, parent: p });
  }
  /**
   * Como se olha por esta arma, em milímetros: 'holo', 'ponto', 'luneta' ou 'ferro'. O pacote da arma leva isso, e quem joga vê o efeito certo na lente.
   * y, z = eixo da mira; glass/front = { x, edge: [[lado, altura], …] } dos vidros; reticle = { draw, open (graus), size, color, rim, power }; film = duas cores.
   */
  optic(kind: SightKind, o: SightOpts): void {
    for (const n of o?.hide ?? []) this.run.get(n);
    this.run.optica = makeSight(kind, o, mm);
  }
  /** animação com deslocamentos em milímetros: {eixo: [[segundo, {x, y, z, rx, ry, rz, show, ease}], …]} */
  anim(name: string, o: { seconds?: number; loop?: boolean; cues?: [number, string][] }, tracks: Record<string, Move[]>): void {
    const T: Record<string, any[]> = {};
    for (const k in tracks)
      if (tracks[k].length)
        T[k] = tracks[k].map(([t, p]) => {
          const { x, y, z, rx, ry, rz, show, ease } = p,
            q: any = { show, ease };
          if (x !== undefined || y !== undefined || z !== undefined) q.at = [(x ?? 0) * mm, (y ?? 0) * mm, (z ?? 0) * mm];
          if (rx !== undefined || ry !== undefined || rz !== undefined) q.rot = [rx ?? 0, ry ?? 0, rz ?? 0];
          return [t, q];
        });
    this.run.anim(name, o, T);
  }
  /**
   * Conjunto de animações de uma arma com carregador: tirar e colocar o carregador, recarga, recarga com a arma vazia,
   * puxar o ferrolho, atirar, rajada e trocar o seletor. Cada parte cita o eixo criado com joint().
   */
  clips(o: Action): void {
    const { mag, bolt, trigger, select, latch, shell, cover } = o,
      self = this.group.name,
      // cinta: a troca espera a tampa abrir, e a tampa fecha no fim
      lead = cover ? 0.5 : 0,
      tail = cover ? 0.5 : 0,
      // caminho do carregador: solta, desce, some embaixo
      out = mag?.out ?? [{ y: -30 }, { y: -160 }, { y: -330, x: -20 }],
      far = out[out.length - 1],
      fire = select?.fire ? { [select.joint]: [[0, select.fire]] as Move[] } : {},
      add = (T: Record<string, Move[]>, k: string, L: Move[], t0 = 0) => {
        T[k] = [...(T[k] ?? []), ...L.map(([t, p]) => [t + t0, p] as Move)];
      },
      zero = (p: Rel): Rel => Object.fromEntries(Object.keys(p).map((k) => [k, k === 'show' ? true : k === 'ease' ? 'suave' : 0])) as Rel,
      fim = (p: Rel | Rel[]): Rel => (Array.isArray(p) ? p[p.length - 1] : p),
      // com poses intermediárias o ferrolho anda em passo constante, para o elo acompanhar
      reto = Object.values(bolt?.with ?? {}).some(Array.isArray),
      // caminho do repouso ao fim do curso (ida) ou de volta, entre dois instantes
      curso = (p: Rel | Rel[], a: number, b: number, volta = false, ease?: string): Move[] => {
        const L = Array.isArray(p) ? p : [p],
          n = L.length,
          P = [zero(L[0]), ...L];
        if (volta) P.reverse();
        return P.map(
          (q, i) => [a + ((b - a) * i) / n, reto ? { ...q, ease: 'linear' } : i && ease ? { ...q, ease: ease as any } : q] as Move,
        );
      },
      all = (L: Rel[]) => zero(Object.assign({}, ...L)),
      drop = (T: Record<string, Move[]>, t0: number) => {
        if (latch)
          add(
            T,
            latch.joint,
            [
              [0, zero(latch.press)],
              [0.1, latch.press],
              [0.3, latch.press],
              [0.42, zero(latch.press)],
            ],
            t0,
          );
        const n = out.length;
        add(
          T,
          mag!.joint,
          [
            [0.08, all(out)],
            ...out.map(
              (p, i) => [0.08 + 0.57 * Math.pow((i + 1) / n, 0.72), { ...all(out), ...p, ease: i === n - 1 ? 'entra' : 'suave' }] as Move,
            ),
          ],
          t0,
        );
      },
      push = (T: Record<string, Move[]>, t0: number) => {
        const n = out.length;
        add(
          T,
          mag!.joint,
          [
            [0, { ...all(out), ...far }],
            ...out
              .slice(0, -1)
              .reverse()
              .map((p, i) => [0.42 * Math.pow((i + 1) / (n - 1), 0.8), { ...all(out), ...p }] as Move),
            // encosta, dá um tranco e trava
            [0.52, { ...all(out), ...(mag!.seat ?? { y: -3 }) }],
            [0.58, { ...all(out), ease: 'entra' }],
          ],
          t0,
        );
        if (latch)
          add(
            T,
            latch.joint,
            [
              [0.46, zero(latch.press)],
              [0.53, { ...latch.press, ease: 'linear' }],
              [0.6, { ...zero(latch.press), ease: 'entra' }],
            ],
            t0,
          );
      },
      rack = (T: Record<string, Move[]>, t0: number, from = false) => {
        const b = bolt!,
          B = { x: -b.travel };
        if (reto) add(T, b.joint, from ? [[0, B], ...curso(B, 0.12, 0.2, true)] : [...curso(B, 0, 0.32), ...curso(B, 0.42, 0.5, true)], t0);
        else
          add(
            T,
            b.joint,
            from
              ? [
                  [0, B],
                  [0.12, { x: -b.travel - (b.over ?? 0) }],
                  [0.2, { x: 0, ease: 'entra' }],
                ]
              : [
                  [0, { x: 0 }],
                  [0.32, B],
                  [0.42, B],
                  [0.5, { x: 0, ease: 'entra' }],
                ],
            t0,
          );
        for (const [k, q] of Object.entries({ ...b.with, ...(from ? b.held : b.hand) } as Record<string, Rel | Rel[]>)) {
          if (Array.isArray(q)) {
            add(T, k, from ? [[0, fim(q)], ...curso(q, 0.12, 0.2, true)] : [...curso(q, 0, 0.32), ...curso(q, 0.42, 0.5, true)], t0);
            continue;
          }
          const p = q;
          add(
            T,
            k,
            from
              ? [
                  [0, p],
                  [0.12, p],
                  [0.2, zero(p)],
                ]
              : [
                  [0, zero(p)],
                  [0.32, p],
                  [0.42, p],
                  [0.5, zero(p)],
                ],
            t0,
          );
        }
      },
      lid = (T: Record<string, Move[]>, a: number, b: number) => {
        if (!cover) return;
        const z = zero(cover.open);
        add(T, cover.joint, [
          [a, z],
          [a + 0.32, cover.open],
          [b, cover.open],
          [b + 0.24, { ...z, ease: 'entra' }],
        ]);
      },
      hold = o.tilt ?? { rx: -36, rz: 6 },
      tilt = (T: Record<string, Move[]>, a: number, b: number) =>
        add(T, self, [
          [0, zero(hold)],
          [a, hold],
          [b, hold],
          [b + 0.35, zero(hold)],
        ]);
    if (mag) {
      const abre: [number, string][] = cover ? [[0.12, 'tampa_abre']] : [],
        A: Record<string, Move[]> = {};
      if (cover)
        A[cover.joint] = [
          [0, zero(cover.open)],
          [0.32, cover.open],
        ];
      drop(A, lead);
      this.anim(
        'Tirar o carregador',
        {
          seconds: 0.75 + lead,
          cues: [...abre, [0.12 + lead, 'retem'], [0.2 + lead, 'carregador_solta']],
        },
        A,
      );
      const B: Record<string, Move[]> = {};
      push(B, 0);
      if (cover)
        B[cover.joint] = [
          [0, cover.open],
          [0.75, cover.open],
          [1, { ...zero(cover.open), ease: 'entra' }],
        ];
      this.anim(
        'Colocar o carregador',
        {
          seconds: cover ? 1.1 : 0.7,
          cues: [[0.58, 'carregador_trava'], ...((cover ? [[0.98, 'tampa_fecha']] : []) as [number, string][])],
        },
        B,
      );
      const C: Record<string, Move[]> = { ...fire };
      tilt(C, 0.3, 1.75 + lead + tail);
      lid(C, 0.28, 1.95 + lead);
      drop(C, 0.3 + lead);
      push(C, 1.2 + lead);
      this.anim(
        'Recarga',
        {
          seconds: 2.2 + lead + tail,
          cues: [
            ...((cover ? [[0.4, 'tampa_abre']] : []) as [number, string][]),
            [0.42 + lead, 'retem'],
            [0.5 + lead, 'carregador_solta'],
            [1.78 + lead, 'carregador_trava'],
            ...((cover ? [[2.17 + lead, 'tampa_fecha']] : []) as [number, string][]),
          ],
        },
        C,
      );
      if (bolt) {
        const D: Record<string, Move[]> = { ...fire };
        if (bolt.lock) {
          // o ferrolho espera aberto e fecha no fim
          add(D, bolt.joint, [[0, { x: -bolt.travel }]]);
          for (const [k, p] of Object.entries({ ...bolt.with, ...bolt.held } as Record<string, Rel | Rel[]>)) add(D, k, [[0, fim(p)]]);
        }
        if (cover) {
          // ordem militar da cinta: arma primeiro, depois abre a tampa, troca a caixa, assenta a cinta e fecha
          const q = 0.62 + lead;
          tilt(D, 0.75, 2.7 + lead + tail);
          rack(D, 0.08);
          lid(D, 0.9, 2.57 + lead);
          drop(D, 0.3 + q);
          push(D, 1.2 + q);
          this.anim(
            'Recarga vazia',
            {
              seconds: 3.15 + lead + tail,
              cues: [
                [0.24, 'ferrolho_abre'],
                [0.56, 'ferrolho_fecha'],
                [1.02, 'tampa_abre'],
                [0.42 + q, 'retem'],
                [0.5 + q, 'carregador_solta'],
                [1.78 + q, 'carregador_trava'],
                [2.79 + lead, 'tampa_fecha'],
              ],
            },
            D,
          );
        } else {
          tilt(D, 0.3, bolt.lock ? 2.2 : 2.6);
          drop(D, 0.3);
          push(D, 1.2);
          rack(D, 2.05, bolt.lock);
          const end = bolt.lock ? 2.25 : 2.55;
          this.anim(
            'Recarga vazia',
            {
              seconds: bolt.lock ? 2.7 : 3.1,
              cues: [
                [0.42, 'retem'],
                [0.5, 'carregador_solta'],
                [1.78, 'carregador_trava'],
                ...(bolt.lock ? [] : [[2.2, 'ferrolho_abre'] as [number, string]]),
                [end, 'ferrolho_fecha'],
              ],
            },
            D,
          );
        }
      }
    }
    if (bolt) {
      const T: Record<string, Move[]> = { ...fire };
      rack(T, 0.1);
      this.anim(
        bolt.label ?? 'Puxar o ferrolho',
        {
          seconds: 0.8,
          cues: [
            [0.25, 'ferrolho_abre'],
            [0.6, 'ferrolho_fecha'],
          ],
        },
        T,
      );
    }
    const kick = o.kick ?? 1,
      cyc = 60 / (o.rate ?? 600),
      shot = (T: Record<string, Move[]>, t0: number, d: number, fly: number) => {
        if (bolt) {
          const L = (p: Rel | Rel[]): Move[] => [
            ...curso(p, 0, d * 0.45, false, 'sai'),
            ...curso(p, d * 0.45, d * 0.92, true, 'entra').slice(1),
          ];
          add(T, bolt.joint, L({ x: -bolt.travel }), t0);
          for (const [k, p] of Object.entries(bolt.with ?? {})) if (!o.still?.includes(k)) add(T, k, L(p), t0);
        }
        // a cinta puxa um cartucho e volta ao começo: o seguinte já está no lugar dele
        for (const [k, p] of Object.entries(o.feed ?? {}))
          add(
            T,
            k,
            [
              [0, zero(p)],
              [d * 0.3, zero(p)],
              [d * 0.86, p],
              [d * 0.97, { ...zero(p), ease: 'passo' }],
            ],
            t0,
          );
        if (shell) {
          const [vx, vy, vz] = shell.speed ?? [0.6, 1.6, 2.6],
            n = Math.max(3, Math.round(fly / 0.04)),
            a = shell.at ?? {},
            K: Move[] = [[0, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, show: false }]];
          for (let i = 0; i <= n; i++) {
            const t = (i / n) * fly;
            K.push([
              d * 0.3 + t,
              {
                x: (a.x ?? 0) + vx * t * 1000,
                y: (a.y ?? 0) + (vy * t - 4.9 * t * t) * 1000,
                z: (a.z ?? 0) + vz * t * 1000,
                rx: 0,
                ry: -900 * t,
                rz: 1500 * t,
                show: i < n,
                ease: 'linear',
              },
            ]);
          }
          add(T, shell.joint, K, t0);
        }
        add(
          T,
          self,
          [
            [0, { x: 0, y: 0, rz: 0 }],
            [0.035, { x: -7 * kick, y: 1.5 * kick, rz: 1.1 * kick, ease: 'sai' }],
            [d * 0.98, { x: 0, y: 0, rz: 0 }],
          ],
          t0,
        );
      };
    const S: Record<string, Move[]> = { ...fire };
    if (trigger)
      add(S, trigger.joint, [
        [0, zero(trigger.pull)],
        [0.05, trigger.pull],
        [0.3, trigger.pull],
        [0.4, zero(trigger.pull)],
      ]);
    shot(S, 0.06, Math.max(0.1, Math.min(0.14, cyc)), 0.4);
    this.anim(
      'Atirar',
      {
        seconds: 0.6,
        cues: [
          [0.06, 'tiro'],
          [0.1, 'capsula'],
        ],
      },
      S,
    );
    if (o.auto) {
      const T: Record<string, Move[]> = { ...fire };
      if (select?.auto) T[select.joint] = [[0, select.auto]];
      if (trigger) add(T, trigger.joint, [[0, trigger.pull]]);
      shot(T, 0, cyc, cyc * 0.66);
      this.anim('Rajada', { seconds: cyc, loop: true, cues: [[0, 'tiro']] }, T);
    }
    if (select) {
      const P = select.stops;
      this.anim(
        'Trocar o seletor',
        { seconds: 0.45 * (P.length + 1), cues: P.map((_, i) => [0.45 * i + 0.2, 'seletor']) },
        {
          [select.joint]: [
            [0, zero(P[0])],
            ...P.flatMap(
              (p, i) =>
                [
                  [0.45 * i + 0.2, p],
                  [0.45 * (i + 1), p],
                ] as Move[],
            ),
            [0.45 * P.length + 0.2, zero(P[0])],
          ],
        },
      );
    }
  }

  /* ---------- formas ---------- */
  /**
   * Escultura (sdf) → malha com quinas limpas: amostra com menos da metade de `res` e depois tira os triângulos das partes
   * planas. Use quando houver arredondamento menor que três células: na malha direta essas quinas saem em degraus.
   */
  sculpt(s: Sdf, res = 0.7): Mesh {
    return decimate(s.mesh({ res: res * 0.42 }), 0.13, { error: 0.0005 }).shade(38);
  }
  /** chapa ou bloco de perfil lateral [x, y], com espessura t centrada em z */
  plate(p: Pts, t: number, o: { r?: number; b?: number; seg?: number; z?: number } = {}): Mesh {
    const s = S(p);
    return extrudeShape(o.r ? s.round(o.r) : s, t, { bevel: Math.min(o.b ?? 0.6, t * 0.45), bevelSegments: o.seg ?? 2 }).move(
      0,
      0,
      o.z ?? 0,
    );
  }
  /** barra de seção [z, y] corrida de x0 a x1 */
  bar(p: Pts, x0: number, x1: number, o: { b?: number; y?: number; z?: number } = {}): Mesh {
    return extrudeShape(S(p), Math.abs(x1 - x0), { bevel: o.b ?? 0, bevelSegments: 2 })
      .rotate(0, -90, 0)
      .move((x0 + x1) / 2, o.y ?? 0, o.z ?? 0);
  }
  /** caixa de x0 a x1 e y0 a y1, com largura w */
  box(x0: number, x1: number, y0: number, y1: number, w: number, o: { z?: number; r?: number } = {}): Mesh {
    return boxOf(Math.abs(x1 - x0), Math.abs(y1 - y0), w, o.r ? { round: o.r, roundSeg: 2 } : {}).move(
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      o.z ?? 0,
    );
  }
  /** peça torneada no eixo do cano: [x, raio], com furo opcional */
  turn(p: V2[], o: { y?: number; z?: number; seg?: number; bore?: number } = {}): Mesh {
    const q = p.map(([x, r]) => [Math.max(r, o.bore ? o.bore : 0.001), x] as V2),
      a = p[0][0],
      b = p[p.length - 1][0],
      up = b > a ? q : q.slice().reverse(),
      lo = Math.min(a, b),
      hi = Math.max(a, b),
      m = o.bore
        ? lathe([...up, [o.bore, hi], [o.bore, lo]], { segments: o.seg ?? 56, closed: true })
        : lathe([[0, lo], ...up, [0, hi]], { segments: o.seg ?? 56 });
    return m.rotate(0, 0, -90).move(0, o.y ?? 0, o.z ?? 0);
  }
  /** corpo esculpido ao longo de X: [x, topo, base, largura, expoente, expoente de baixo, afinamento] */
  body(st: Station[], o: BodyOpts = {}): Mesh {
    return stack('x', st, o);
  }
  /** corpo esculpido ao longo de Y (punhos): [y, x de trás, x da frente, largura, expoente…] */
  post(st: Station[], o: BodyOpts = {}): Mesh {
    return stack('y', st, o);
  }
  /** fita chata seguindo pontos [x, y]: guarda-mato, molas de lâmina, alças. t é a espessura, w a largura em z */
  strip(p: V2[], t: number, w: number, o: { closed?: boolean; smooth?: number; b?: number; z?: number } = {}): Mesh {
    const q = o.smooth === 0 ? p : smooth2(p, o.smooth ?? 6, !!o.closed),
      n = q.length,
      A: V2[] = [],
      B: V2[] = [];
    for (let i = 0; i < n; i++) {
      const a = q[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)],
        b = q[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        u: V2 = [(-(b[1] - a[1]) / l) * t * 0.5, ((b[0] - a[0]) / l) * t * 0.5];
      A.push([q[i][0] + u[0], q[i][1] + u[1]]);
      B.push([q[i][0] - u[0], q[i][1] - u[1]]);
    }
    const s = o.closed ? Shape.of(A).subtract(B).union(Shape.of(B).subtract(A)) : Shape.of([...A, ...B.reverse()]);
    return extrudeShape(s, w, { bevel: Math.min(o.b ?? 0.7, t * 0.4, w * 0.4), bevelSegments: 2 }).move(0, 0, o.z ?? 0);
  }
  /** arame ou haste redonda pelos pontos [x, y, z] */
  wire(p: V3[], r: number, o: { closed?: boolean; seg?: number } = {}): Mesh {
    return tube(p, { radius: r, segments: o.seg ?? 12, closed: o.closed, steps: Math.max(12, p.length * 6) });
  }
  /** mola helicoidal entre x0 e x1 */
  spring(x0: number, x1: number, y: number, r: number, wire: number, turns: number, z = 0): Mesh {
    const n = turns * 14;
    return tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * turns * TAU;
        return [lerp(x0, x1, i / n), y + Math.cos(a) * r, z + Math.sin(a) * r] as V3;
      }),
      { radius: wire, segments: 6, steps: n },
    );
  }
  /** pino atravessado em z, aparecendo dos dois lados */
  pin(x: number, y: number, r: number, w: number, o: { b?: number; hole?: number; dome?: boolean } = {}): Mesh {
    let m = cylinder(r, w, { segments: 24, bevel: o.dome ? r * 0.45 : (o.b ?? Math.min(0.35, r * 0.25)) });
    if (o.hole) m = m.subtract(cylinder(o.hole, w * 1.2, { segments: 16 }));
    return m.rotate(90, 0, 0).move(x, y, 0);
  }
  /** parafuso na lateral: 'slot' (fenda), 'hex' (allen), 'phillips' ou 'torx' */
  screw(x: number, y: number, z: number, r = 3, kind: 'slot' | 'hex' | 'phillips' | 'torx' = 'slot', turn = 25): Mesh {
    const s = Math.sign(z) || 1,
      h = r * 0.55,
      d = h * 0.9;
    let k: Shape;
    if (kind === 'slot') k = rect(r * 2.4, r * 0.32);
    else if (kind === 'hex') k = ngon(6, r * 0.52);
    else if (kind === 'phillips') k = rect(r * 1.3, r * 0.3).union(rect(r * 0.3, r * 1.3));
    else k = gear({ teeth: 6, radius: r * 0.58, depth: r * 0.16 });
    const m = cylinder(r, h * 2, { segments: 28, bevel: r * 0.16 })
      .rotate(90, 0, 0)
      .subtract(extrudeShape(k.rotate(turn), d * 2).move(0, 0, h));
    return (s > 0 ? m : m.rotate(0, 180, 0)).move(x, y, z);
  }
  /**
   * Friso estampado em chapa, na face z: segue os pontos [x, y] com w de largura e h de altura.
   * h negativo devolve o cortador do rebaixo, para usar em subtract(). flat 0..1 = parte plana do topo.
   */
  bead(p: V2[], z: number, o: { w?: number; h?: number; smooth?: number; flat?: number } = {}): Mesh {
    const h = o.h ?? 0.8,
      s = Math.sign(z) || 1;
    return relief(
      p.length > 2 && o.smooth !== 0 ? smooth2(p, o.smooth ?? 8) : p,
      ([x, y]) => [x, y, z],
      (t) => [-t[1], t[0], 0],
      () => [0, 0, h < 0 ? -s : s],
      (o.w ?? 4) / 2,
      Math.abs(h),
      o.flat ?? 0,
    );
  }
  /** cabeça de rebite abaulada na face z, com raio r e altura h */
  rivet(x: number, y: number, z: number, r = 3, h = r * 0.55): Mesh {
    const s = Math.sign(z) || 1,
      n = 6,
      p: V2[] = [[0, -0.6]];
    p.push([r * 0.97, -0.6], [r, 0]);
    for (let i = 1; i <= n; i++) {
      const a = (i / n) * (Math.PI / 2);
      p.push([i === n ? 0 : r * Math.cos(a), h * Math.sin(a)]);
    }
    return lathe(p, { segments: 28 })
      .rotate(s * 90, 0, 0)
      .move(x, y, z);
  }
  /** repete em +Z e −Z */
  both(f: (s: Side) => Mesh): Mesh {
    return join([f(1), f(-1)]);
  }
  /** trilho Picatinny: 10,01 mm de passo. side: para onde os dentes apontam */
  rail(x0: number, x1: number, y: number, o: { side?: 'up' | 'down' | 'left' | 'right'; z?: number; base?: number } = {}): Mesh {
    const n = Math.floor((Math.abs(x1 - x0) - 5) / 10.01),
      a = Math.min(x0, x1),
      b = Math.max(x0, x1),
      h0 = -(o.base ?? 1.5),
      sec = Shape.of([
        [-7.8, h0],
        [7.8, h0],
        [7.8, 2.7],
        [10.6, 5.5],
        [10.6, 6.9],
        [9.1, 8.4],
        [-9.1, 8.4],
        [-10.6, 6.9],
        [-10.6, 5.5],
        [-7.8, 2.7],
      ] as V2[]),
      pts: V2[] = [
        [a, h0 - 1],
        [b, h0 - 1],
        [b, 8.4],
      ];
    for (let i = n; i > 0; i--) {
      const x = a + 5 + (i - 1) * 10.01;
      if (x + 5.3 < b - 1.5) pts.push([x + 5.3, 8.4], [x + 5.3, 5.4], [x, 5.4], [x, 8.4]);
    }
    pts.push([a, 8.4]);
    const m = extrudeShape(Shape.of(pts), 30)
        .intersect(this.bar(sec, a - 1, b + 1))
        .bevel({ width: 0.35, segments: 1, angle: 30 }),
      t = { up: 0, right: 90, down: 180, left: 270 }[o.side ?? 'up'];
    return m.rotate(t, 0, 0).move(0, y, o.z ?? 0);
  }
  /** cortadores de estrias (ferrolho, teclas): n ranhuras de x0 a x1, entre y0 e y1, na face z */
  cuts(
    n: number,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z: number,
    o: { w?: number; d?: number; lean?: number; round?: boolean } = {},
  ): Mesh {
    const w = o.w ?? (Math.abs(x1 - x0) / n) * 0.5,
      d = o.d ?? 0.7,
      h = Math.abs(y1 - y0),
      L: Mesh[] = [];
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5),
        c = o.round ? extrudeShape(rect(w, h, w * 0.49), d * 2) : boxOf(w, h * 1.02, d * 2);
      L.push(c.rotate(0, 0, o.lean ?? 0).move(x, (y0 + y1) / 2, z));
    }
    return join(L);
  }
  /** perfil [raio, altura] torneado saindo da face z, para o lado de fora da arma */
  private stud(p: V2[], x: number, y: number, z: number, o: { seg?: number; closed?: boolean } = {}): Mesh {
    const m = lathe(p, { segments: o.seg ?? 32, closed: o.closed }).rotate(90, 0, 0);
    return (z >= 0 ? m : m.rotate(0, 180, 0)).move(x, y, z);
  }
  /**
   * Pinos, rebites e parafusos com a cabeça certa, dos dois lados da arma: [x, y, raio, tipo, giro]. w = largura da peça naquele lugar.
   * 'pino' (ponta chanfrada com furo de centro), 'furo' (pino oco), 'mola' (pino elástico, com a fenda), 'rebite' (cabeça com gola),
   * 'trava' (pino de empurrar, com círculos no meio), 'sextavado', 'fenda', 'allen', 'torx' e 'phillips'.
   */
  fix(list: [number, number, number, FixKind?, number?][], w: number, o: { side?: Side; z?: number } = {}): Mesh {
    const L: Mesh[] = [];
    for (const [x, y, r, kind = 'pino', turn = 20] of list)
      for (const s of (o.side ? [o.side] : [1, -1]) as Side[]) {
        const z = (o.z ?? 0) + (s * w) / 2 || s * 1e-6,
          c = Math.min(0.45, r * 0.2);
        if (kind === 'pino')
          L.push(
            this.stud(
              [
                [0, -1],
                [r, -1],
                [r, 0.23],
                [r - c, 0.23 + c],
                [r * 0.42, 0.23 + c],
                [r * 0.2, c - 0.2],
                [0, c - 0.2],
              ],
              x,
              y,
              z,
            ),
          );
        else if (kind === 'furo' || kind === 'mola') {
          const m = this.stud(
            [
              [r, -1.2],
              [r, 0.27],
              [r - c, 0.27 + c],
              [r * 0.66, 0.27 + c],
              [r * 0.56, 0],
              [r * 0.56, -1.2],
            ],
            x,
            y,
            z,
            { closed: true },
          );
          L.push(
            kind === 'furo'
              ? m
              : m.subtract(
                  boxOf(r * 1.2, r * 0.34, 6)
                    .move(r * 0.8, 0, 0)
                    .rotate(0, 0, turn)
                    .move(x, y, z),
                ),
          );
        } else if (kind === 'rebite') {
          const P: V2[] = [
            [0, -0.8],
            [r * 1.2, -0.8],
            [r * 1.2, 0.14],
            [r * 1.08, 0.33],
          ];
          for (let i = 0; i <= 6; i++) {
            const a = (i / 6) * (Math.PI / 2);
            P.push([i === 6 ? 0 : r * Math.cos(a), 0.33 + r * 0.5 * Math.sin(a)]);
          }
          L.push(this.stud(P, x, y, z));
        } else if (kind === 'trava') {
          const h = Math.min(1.5, r * 0.28),
            g = h * 0.35;
          L.push(
            this.stud(
              [
                [0, -1],
                [r, -1],
                [r, h - c],
                [r - c, h],
                [r * 0.74, h],
                [r * 0.7, h - g],
                [r * 0.58, h - g],
                [r * 0.54, h],
                [r * 0.4, h],
                [r * 0.36, h - g],
                [r * 0.24, h - g],
                [r * 0.2, h],
                [0, h],
              ],
              x,
              y,
              z,
              { seg: 40 },
            ),
          );
        } else if (kind === 'sextavado') {
          const h = r * 0.62,
            top = this.stud(
              [
                [0, -2],
                [r * 1.3, -2],
                [r * 1.3, h * 0.55],
                [r * 0.94, h],
                [0, h],
              ],
              x,
              y,
              z,
            );
          L.push(
            extrudeShape(ngon(6, r * 1.12, turn), h * 2 + 2)
              .move(x, y, z)
              .intersect(top),
            this.stud(
              [
                [0, -0.8],
                [r * 1.42, -0.8],
                [r * 1.42, 0.27],
                [r * 1.3, 0.47],
                [0, 0.47],
              ],
              x,
              y,
              z,
            ),
          );
        } else
          L.push(
            this.screw(x, y, z, r, ({ fenda: 'slot', allen: 'hex', torx: 'torx', phillips: 'phillips' } as const)[kind], turn),
            this.stud(
              [
                [r * 1.16, -0.8],
                [r * 1.16, 0.12],
                [r * 1.06, 0.27],
                [r * 0.96, 0.27],
                [r * 0.96, -0.8],
              ],
              x,
              y,
              z,
              { closed: true },
            ),
          );
      }
    return join(L);
  }
  /** botão de girar deitado em z, com serrilha de verdade: raio r, altura h para fora da face z. slot = fenda para moeda, n = dentes */
  knob(x: number, y: number, z: number, r: number, h: number, o: { n?: number; slot?: boolean; turn?: number } = {}): Mesh {
    const s = Math.sign(z) || 1,
      core = this.stud(
        [
          [0, -0.5],
          [r * 0.8, -0.5],
          [r * 0.88, h * 0.16],
          [r * 0.88, h * 0.92],
          [r * 0.8, h],
          [0, h],
        ],
        x,
        y,
        z,
        { seg: 40 },
      ),
      teeth = extrudeShape(gear({ teeth: o.n ?? Math.max(12, Math.round(r * 4)), radius: r, depth: Math.min(0.7, r * 0.1) }), h * 0.66, {
        bevel: Math.min(0.3, h * 0.08),
        bevelSegments: 1,
      }).move(x, y, z + s * h * 0.54),
      m = join([core, teeth]);
    return o.slot === false
      ? m
      : m.subtract(
          boxOf(r * 1.5, r * 0.24, h * 0.5)
            .rotate(0, 0, o.turn ?? 30)
            .move(x, y, z + s * h),
        );
  }
  /** alavanca de seletor ou trava na face z: disco do eixo com fenda, braço afinado e ponta serrilhada. ang = para onde aponta (0 = frente, 90 = cima) */
  lever(
    x: number,
    y: number,
    z: number,
    o: { len?: number; ang?: number; w?: number; r?: number; t?: number; ribs?: number; slot?: boolean } = {},
  ): Mesh {
    const s = Math.sign(z) || 1,
      L = o.len ?? 22,
      w = o.w ?? 7,
      r = o.r ?? 5.6,
      t = o.t ?? 2.6,
      n = o.ribs ?? 4,
      a = s > 0 ? (o.ang ?? 0) : 180 - (o.ang ?? 0),
      arm = Shape.of([
        [0, w * 0.5],
        [L * 0.55, w * 0.44],
        [L - w * 0.3, w * 0.42],
        [L, w * 0.16],
        [L, -w * 0.16],
        [L - w * 0.3, -w * 0.42],
        [L * 0.55, -w * 0.44],
        [0, -w * 0.5],
      ] as V2[])
        .round(0.6)
        .union(circle(r, 40)),
      tip = extrudeShape(rect(L * 0.34, w * 0.8, w * 0.22), t * 1.5, { bevel: t * 0.22, bevelSegments: 2 })
        .move(L * 0.8, 0, t * 1.15)
        .subtract(
          ...Array.from({ length: n }, (_, i) =>
            boxOf((L * 0.34) / n / 2.2, w, t * 0.7).move(L * (0.68 + (0.25 * (i + 0.2)) / n), 0, t * 1.95),
          ),
        ),
      disc = this.stud(
        [
          [0, -1],
          [r * 0.84, -1],
          [r * 0.84, t + 0.5],
          [r * 0.72, t + 0.9],
          [0, t + 0.9],
        ],
        0,
        0,
        1e-6,
        { seg: 40 },
      );
    let m = join([extrudeShape(arm, t, { bevel: t * 0.24, bevelSegments: 2 }).move(0, 0, t / 2), tip, disc]);
    if (o.slot !== false) m = m.subtract(boxOf(r * 1.3, r * 0.2, 1.2).move(0, 0, t + 0.9));
    m = m.rotate(0, 0, a);
    return (s > 0 ? m : m.rotate(0, 180, 0)).move(x, y, z);
  }
  /** argola de bandoleira de arame em (x, y): w de largura, h de comprimento, pendendo para ang (−90 = para baixo), com o olhal da base */
  loop(x: number, y: number, o: { z?: number; w?: number; h?: number; r?: number; ang?: number; eye?: boolean } = {}): Mesh {
    const w = (o.w ?? 30) / 2,
      h = o.h ?? 12,
      r = o.r ?? 1.6,
      a = ((o.ang ?? -90) * Math.PI) / 180,
      z = o.z ?? 0,
      q = (d: number, k: number): V3 => [x + Math.cos(a) * d, y + Math.sin(a) * d, z + k],
      W = this.wire(
        [
          q(0, -w * 0.72),
          q(h * 0.55, -w),
          q(h * 0.9, -w),
          q(h, -w * 0.8),
          q(h, 0),
          q(h, w * 0.8),
          q(h * 0.9, w),
          q(h * 0.55, w),
          q(0, w * 0.72),
          q(0, 0),
        ],
        r,
        {
          closed: true,
          seg: 12,
        },
      );
    return o.eye === false
      ? W
      : join([
          W,
          this.bar(circle(r * 2.1, 28), x - r, x + r)
            .rotate(0, 90, 0)
            .move(0, 0, 0)
            .rotate(0, -90, 0)
            .move(0, y, z),
          this.pin(x, y, r * 2.2, w * 1.1, { b: 0.5 }).move(0, 0, z),
        ]);
  }
  /** abraçadeira em volta do cano, de x0 a x1 sobre o raio r: anel com orelha fendida e parafuso. ang = lado da orelha (−90 = embaixo) */
  clamp(x0: number, x1: number, r: number, o: { y?: number; t?: number; ang?: number; ear?: number } = {}): Mesh {
    const t = o.t ?? 2.6,
      R = r + t,
      e = o.ear ?? 9,
      w = Math.abs(x1 - x0),
      c = (x0 + x1) / 2,
      ring = this.turn(
        [
          [x0, R - 0.6],
          [x0 + 0.7, R],
          [x1 - 0.7, R],
          [x1, R - 0.6],
        ],
        { bore: r, seg: 64 },
      ),
      // orelha montada para baixo e depois girada em volta do cano
      ear = this.box(x0 + 0.6, x1 - 0.6, -R - e, -r - 0.4, 9, { r: 1.2 }).subtract(this.box(x0 - 1, x1 + 1, -R - e - 1, -r + 0.6, 1.6)),
      bolt = join([
        this.screw(c, -R - e * 0.46, 4.4, Math.min(w * 0.3, 2.8), 'hex'),
        extrudeShape(ngon(6, Math.min(w * 0.34, 3.2)), 2.4, { bevel: 0.3 }).move(c, -R - e * 0.46, -5.4),
      ]);
    return join([ring, ear, bolt])
      .rotate(-(o.ang ?? -90) - 90, 0, 0)
      .move(0, o.y ?? 0, 0);
  }
  /**
   * Mira de metal para trilho, já levantada: 'alça' (visor de furo com roseta), 'massa' (poste com orelhas) ou 'tambor' (tambor giratório de quatro furos).
   * (x, y) = centro da base, na altura do topo dos dentes; h = altura da linha de mira acima disso.
   */
  sight(kind: 'alça' | 'massa' | 'tambor', x: number, y: number, o: { h?: number; look?: Mat; name?: string } = {}): Piece {
    const h = o.h ?? 34,
      M = o.look ?? this.metal('Anodizado', this.wear * 0.6),
      sec = (p: V2[], a: number, b: number, bv = 0.8) => this.bar(Shape.of(p).round(1.2), x + a, x + b, { b: bv }),
      oco = Shape.of([
        [-7.9, -14],
        [7.9, -14],
        [7.9, -5.7],
        [10.8, -2.9],
        [10.8, -1.4],
        [9.3, 0.1],
        [-9.3, 0.1],
        [-10.8, -1.4],
        [-10.8, -2.9],
        [-7.9, -5.7],
      ] as V2[]),
      base = this.plate(
        [
          [x - 15, y - 6],
          [x + 15, y - 6],
          [x + 15, y + 3],
          [x + 11, y + 7],
          [x - 11, y + 7],
          [x - 15, y + 3],
        ],
        26,
        { r: 1.4, b: 1.4, seg: 3 },
      ).subtract(this.bar(oco, x - 20, x + 20, { y })),
      L: Mesh[] = [
        base,
        this.knob(x + 5, y - 2.4, 12.8, 4.6, 5, { turn: 70 }),
        extrudeShape(ngon(6, 4.4), 3, { bevel: 0.4 }).move(x + 5, y - 2.4, -14),
        this.fix([[x - 6, y + 4.4, 2.1, 'mola']], 26),
      ];
    if (kind === 'massa') {
      const U: V2[] = [
        [-7.6, 3],
        [-7.6, h - 13],
        [-11.6, h - 7],
        [-12, h + 4],
        [-8.4, h + 9.6],
        [-5.8, h + 9.6],
        [-9, h + 3.4],
        [-8.8, h - 5.6],
        [-4.6, h - 10.6],
        [4.6, h - 10.6],
        [8.8, h - 5.6],
        [9, h + 3.4],
        [5.8, h + 9.6],
        [8.4, h + 9.6],
        [12, h + 4],
        [11.6, h - 7],
        [7.6, h - 13],
        [7.6, 3],
      ].map(([a, b]) => [a, b + y] as V2);
      L.push(
        sec(U, -5, 5, 1).subtract(...[-1, 1].map((s) => this.box(x - 6, x + 6, y + 9, y + h - 15, 3, { z: s * 7.6, r: 1 }))),
        extrudeShape(gear({ teeth: 8, radius: 3.6, depth: 0.6 }), 2.4, { axis: 'y', bevel: 0.3 }).move(x, y + h - 11.6, 0),
        lathe(
          [
            [0, 0],
            [1.9, 0],
            [1.9, 2],
            [1.05, 3],
            [0.9, 11.6],
            [0, 11.6],
          ],
          { segments: 20 },
        ).move(x, y + h - 11, 0),
      );
    } else if (kind === 'alça') {
      const P: V2[] = [
          [-8.6, 3],
          [-8.6, h - 12],
          [-11, h - 7],
          [-11, h + 3],
          [-7, h + 9],
          [7, h + 9],
          [11, h + 3],
          [11, h - 7],
          [8.6, h - 12],
          [8.6, 3],
        ].map(([a, b]) => [a, b + y] as V2),
        ring = (r: number, b: number, a: number, w: number) =>
          this.turn(
            [
              [x + a, r - 0.5],
              [x + a + 0.5, r],
              [x + a + w - 0.5, r],
              [x + a + w, r - 0.5],
            ],
            { y: y + h, bore: b, seg: 40 },
          );
      L.push(
        sec(P, -4.5, 3.5, 1).subtract(
          this.bar(circle(7, 48), x - 9, x + 9, { y: y + h }),
          this.box(x - 9, x + 9, y + 9, y + h - 15, 8, { r: 2 }),
        ),
        ring(7.4, 5.4, -1.4, 3),
        ring(5.6, 1.5, -0.6, 1.4),
        this.box(x - 1, x + 1, y + h + 5, y + h + 11.4, 5, { r: 0.8 }),
        this.knob(x - 0.6, y + h - 3, 11, 5.4, 5.6, {}),
        this.fix([[x - 0.6, y + h - 3, 2.4, 'mola']], 22, { side: -1 }),
        ...[0, 1, 2].map((i) => this.box(x + 3, x + 4.2, y + 15 + i * 3.2, y + 16 + i * 3.2, 9 - i * 2, {})),
      );
    } else {
      const drum = lathe(
          [
            [0, 0],
            [8.6, 0],
            [9.2, 0.6],
            [9.2, 13],
            [8.4, 14],
            [0, 14],
          ],
          { segments: 56 },
        ).subtract(
          ...[1.2, 1.7, 2.2, 3].map((r, i) =>
            cylinder(r, 30, { segments: 24 })
              .rotate(90, 0, 0)
              .move(0, 7.4, 15)
              .rotate(0, 90 * i + 90, 0),
          ),
        ),
        top = extrudeShape(gear({ teeth: 20, radius: 8.4, depth: 0.7 }), 3, { axis: 'y', bevel: 0.4 }).move(0, 14, 0),
        berco: V2[] = [
          [-12.6, 3],
          [-12.6, h - 12],
          [-10, h - 9],
          [10, h - 9],
          [12.6, h - 12],
          [12.6, 3],
        ].map(([a, b]) => [a, b + y] as V2);
      L.push(
        sec(berco, -13, 13, 1.4),
        join([
          drum,
          top,
          lathe(
            [
              [0, 17],
              [3.4, 17],
              [3.4, 18.6],
              [2.8, 19.2],
              [0, 19.2],
            ],
            { segments: 28 },
          ),
        ]).move(x, y + h - 7.4, 0),
        ...[-1, 1].map((s) =>
          this.plate(
            [
              [x - 9, y + h - 10],
              [x + 9, y + h - 10],
              [x + 6, y + h + 3],
              [x - 6, y + h + 3],
            ],
            2.4,
            { r: 1.6, b: 0.6, z: s * 11 },
          ),
        ),
        this.knob(x - 4, y + h - 13, 12.4, 4.4, 4, {}),
        this.fix([[x + 5, y + h - 13, 2.4, 'phillips']], 25.2),
      );
    }
    return this.part(o.name ?? { alça: 'Alça de mira', massa: 'Massa de mira', tambor: 'Alça de tambor' }[kind], L, M);
  }
  /**
   * Mecanismo de alimentação por cinta, à vista quando a tampa abre. x0 = parede de trás da bandeja e x1 = a da frente; y = altura do fundo da
   * bandeja, w = largura; side = lado por onde a cinta entra; r = raio do cartucho. Devolve a bandeja (fixa) e as peças presas embaixo da tampa.
   */
  feeder(o: { x0: number; x1: number; y: number; w: number; side: Side; r?: number; top?: number; back?: number }): {
    tray: Mesh;
    guts: Mesh;
  } {
    const { x0, x1, y, w, side: s } = o,
      r = o.r ?? 4.8,
      Y = o.top ?? y + r * 2 + 3,
      c = (x0 + x1) / 2,
      l = x1 - x0,
      out = (s * w) / 2,
      bk = o.back ?? x0 - 90,
      tray = join([
        this.box(x0, x1, y - 2.4, y, w, { r: 0.6 }).subtract(this.box(x0 + l * 0.1, x1 - l * 0.12, y - 6, y + 4, r * 2.1, { r: 1 })),
        // paredes que guiam o culote e a ponta, e os frisos onde os elos correm
        this.box(x0 - 0.6, x0 + 1.4, y - 2.4, y + r * 1.5, w, { r: 0.5 }),
        this.box(x1 - 1.4, x1 + 0.6, y - 2.4, y + r * 1.3, w, { r: 0.5 }).subtract(this.box(x1 - 4, x1 + 4, y + 1, y + r * 3, r * 2)),
        ...[0.24, 0.46, 0.68].map((k) => this.box(x0 + l * k, x0 + l * k + 2.4, y - 0.6, y + 0.9, w * 0.34, { z: s * w * 0.3, r: 0.4 })),
        // batente do cartucho, retém da cinta e o lábio enrolado da entrada
        this.box(x0 + l * 0.2, x1 - l * 0.34, y - 0.4, y + r * 1.3, 2.4, { z: -s * (r * 1.12 + 1.2), r: 0.6 }),
        this.box(x0 + l * 0.34, x0 + l * 0.5, y - 0.4, y + 3, 7, { z: s * w * 0.36, r: 0.8 }),
        this.turn(
          [
            [x0, 2.2],
            [x0 + 0.6, 2.6],
            [x1 - 0.6, 2.6],
            [x1, 2.2],
          ],
          { y: y - 2, z: out, seg: 20 },
        ),
        this.turn(
          [
            [x0 + l * 0.3, 1.2],
            [x0 + l * 0.54, 1.2],
          ],
          { y: y + 1.4, z: s * w * 0.44, seg: 14 },
        ),
      ]),
      // corrediça com dois dentes, braço curvo que vem do ferrolho, guias de mola e mola do retém
      dente = (z: number) =>
        this.box(x0 + l * 0.36, x0 + l * 0.56, Y - 4.6, Y - 1.2, 8, { z, r: 0.8 }).union(
          this.box(x0 + l * 0.4, x0 + l * 0.52, Y - 6.4, Y - 3, 2.4, { z: z - s * 2.4, r: 0.5 }),
        ),
      guts = join([
        this.box(x0 + l * 0.3, x0 + l * 0.62, Y - 1.8, Y, w * 0.72, { z: s * w * 0.06, r: 0.8 }),
        dente(s * w * 0.12),
        dente(s * w * 0.32),
        extrudeShape(
          Shape.of(
            smooth2(
              [
                [bk, -3 * s],
                [lerp(bk, x0, 0.4), 4 * s],
                [lerp(bk, x0, 0.85), -5 * s],
                [x0 + l * 0.46, 6 * s],
              ] as V2[],
              8,
            )
              .flatMap((q, i, A) => {
                const p = A[Math.max(0, i - 1)],
                  n = A[Math.min(A.length - 1, i + 1)],
                  d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
                return [[q[0] - ((n[1] - p[1]) / d) * 4.2, q[1] + ((n[0] - p[0]) / d) * 4.2] as V2];
              })
              .concat(
                smooth2(
                  [
                    [bk, -3 * s],
                    [lerp(bk, x0, 0.4), 4 * s],
                    [lerp(bk, x0, 0.85), -5 * s],
                    [x0 + l * 0.46, 6 * s],
                  ] as V2[],
                  8,
                )
                  .map((q, i, A) => {
                    const p = A[Math.max(0, i - 1)],
                      n = A[Math.min(A.length - 1, i + 1)],
                      d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
                    return [q[0] + ((n[1] - p[1]) / d) * 4.2, q[1] - ((n[0] - p[0]) / d) * 4.2] as V2;
                  })
                  .reverse(),
              ),
          ),
          2.6,
          { axis: 'y', bevel: 0.5 },
        ).move(0, Y - 3.4, 0),
        lathe(
          [
            [0, 0],
            [5, 0],
            [5, 1.2],
            [3.4, 1.8],
            [3.4, 3],
            [0, 3],
          ],
          { segments: 32 },
        )
          .rotate(180, 0, 0)
          .move(bk + 5, Y - 2.4, -2 * s),
        ...[0.12, 0.74].map((k) =>
          this.strip(
            [
              [x0 + l * k, Y - 0.6],
              [x0 + l * (k + 0.07), Y - 4.6],
              [x0 + l * (k + 0.14), Y - 0.6],
            ],
            0.8,
            w * 0.36,
            { smooth: 5, b: 0.2 },
          ),
        ),
        this.spring(x0 + l * 0.62, x1 - 4, Y - 2.6, 1.7, 0.4, 7, s * w * 0.3),
      ]);
    return { tray, guts };
  }
  /** cano com alma, raias e boca trabalhada: [x, raio] do fecho para a boca */
  barrel(p: V2[], cal: number, o: { y?: number; seg?: number; crown?: number } = {}): Mesh {
    const y = o.y ?? 0,
      end = p[p.length - 1],
      c = o.crown ?? Math.min(1.2, (end[1] - cal / 2) * 0.35),
      q: V2[] = [...p.slice(0, -1), [end[0] - c * 0.6, end[1]], [end[0], end[1] - c * 0.6], [end[0], cal / 2 + c * 0.7]],
      x0 = Math.max(p[0][0], end[0] - 60),
      // só o fim do furo aparece: o resto é maciço
      prof: V2[] = [[0, p[0][0]], ...q.map(([x, r]) => [r, x] as V2), [cal / 2, end[0] - c * 0.7], [cal / 2, x0], [0, x0]];
    const m = lathe(prof, { segments: o.seg ?? 56 }).rotate(0, 0, -90);
    // seis raias torcidas
    const L: Mesh[] = [];
    for (let k = 0; k < 6; k++)
      L.push(
        tube(
          Array.from({ length: 9 }, (_, i) => {
            const t = i / 8,
              a = (k / 6) * TAU + t * 1.3;
            return [end[0] - c - 1.2 - t * 50, Math.cos(a) * cal * 0.5, Math.sin(a) * cal * 0.5] as V3;
          }),
          { radius: cal * 0.045, segments: 5, steps: 16, flat: 0.6 } as any,
        ),
      );
    return join([m, ...L]).move(0, y, 0);
  }
  /** gatilho curvo pendurado em (x, y): h de altura, w de largura */
  trigger(x: number, y: number, o: { h?: number; w?: number; d?: number; curve?: number; lean?: number; tip?: number } = {}): Mesh {
    const h = o.h ?? 24,
      d = o.d ?? 6,
      k = o.curve ?? 5,
      f: V2[] = [],
      b: V2[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        q = Math.sin(t * Math.PI * 0.92) * k,
        th = lerp(d, o.tip ?? d * 0.42, Math.pow(t, 1.2));
      f.push([-q + t * k * 0.55, -t * h]);
      b.push([-q - th + t * k * 0.55, -t * h * 0.985]);
    }
    return extrudeShape(Shape.of([[1.5, 3], ...f, ...b.reverse(), [-d - 1, 3]] as V2[]), o.w ?? 6.5, {
      bevel: Math.min(1.6, (o.w ?? 6.5) * 0.25),
      bevelSegments: 3,
    })
      .rotate(0, 0, o.lean ?? 0)
      .move(x, y, 0);
  }
  /**
   * Carregador: sai de (x, y) e desce `len` com inclinação `lean` (graus para a frente) e curva de raio `radius`.
   * d é a medida da frente para trás e w a largura. ribs: frisos [posição 0..1 na largura d], bands: frisos deitados [posição 0..1 no comprimento].
   */
  mag(o: {
    x: number;
    y: number;
    len: number;
    d: number;
    w: number;
    lean?: number;
    radius?: number;
    straight?: number;
    r?: number;
    ribs?: number[];
    bands?: number[];
    rib?: number;
    ribw?: number;
    span?: [number, number];
    rows?: [number, number];
    foot?: [number, number];
    taper?: number;
    steps?: number;
    /** seção própria: contorno [z, u] em milímetros, com u para a frente */ sec?: Pts;
    /** frisos livres: pontos [s, u] ao longo do carregador, nas duas laterais */ lines?: {
      p: V2[];
      w?: number;
      h?: number;
      flat?: number;
    }[];
  }): { body: Mesh; foot: Mesh; at: (s: number, u?: number, z?: number) => V3 } {
    const R = o.radius ?? 0,
      a0 = ((o.lean ?? 0) * Math.PI) / 180,
      n = o.steps ?? (R ? 14 : 2),
      // eixo: comprimento s a partir da boca, u para a frente
      z0 = o.straight ?? 0,
      ax = (s: number): [number, number, number] => {
        const k = R ? Math.min(s, z0) : s,
          x = o.x + Math.sin(a0) * k,
          y = o.y - Math.cos(a0) * k;
        if (!R || s <= z0) return [x, y, a0];
        const a = a0 + (s - z0) / R;
        return [x + R * (Math.cos(a0) - Math.cos(a)), y - R * (Math.sin(a) - Math.sin(a0)), a];
      },
      at = (s: number, u = 0, z = 0): V3 => {
        const [x, y, a] = ax(s);
        return [x + Math.cos(a) * u, y + Math.sin(a) * u, z];
      },
      tp = o.taper ?? 0,
      sec = (o.sec ? S(o.sec) : rect(o.w, o.d, o.r ?? 3)).outer,
      // meia largura da seção na posição u
      half0 = (u: number) => {
        if (!o.sec) return o.w / 2;
        let m = 0;
        for (let i = 0; i < sec.length; i++) {
          const a = sec[i],
            b = sec[(i + 1) % sec.length];
          if (a[1] > u === b[1] > u) continue;
          m = Math.max(m, Math.abs(a[0] + ((b[0] - a[0]) * (u - a[1])) / (b[1] - a[1])));
        }
        return m;
      },
      N = 48,
      ring: V2[] = [];
    // contorno com pontos por igual
    {
      const L = [0];
      for (let i = 0; i < sec.length; i++)
        L.push(L[i] + Math.hypot(sec[(i + 1) % sec.length][0] - sec[i][0], sec[(i + 1) % sec.length][1] - sec[i][1]));
      const T = new Set<number>();
      sec.forEach((_, i) => T.add(L[i]));
      for (let i = 0; i < N; i++) T.add((i / N) * L[sec.length]);
      const all = [...T].sort((a, b) => a - b).filter((v, i, A) => !i || v - A[i - 1] > 0.15);
      for (const v of all) {
        let i = 0;
        while (i < sec.length - 1 && L[i + 1] < v) i++;
        const t = (v - L[i]) / (L[i + 1] - L[i] || 1),
          p = sec[i],
          q = sec[(i + 1) % sec.length];
        ring.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
      }
    }
    const k = ring.length,
      body = gridSurface(
        k,
        n,
        (i, j) => {
          const [z, u] = ring[i % k],
            s = (j / n) * o.len;
          return at(s, u * (1 - tp * (j / n)), z);
        },
        { wrapU: true, st: (i, j) => [i * 2, (j / n) * o.len] },
      ),
      cap = (s: number, flip: boolean) => {
        const ix = ring.map((_, i) => i);
        return Mesh.from(
          ring.map(([z, u]) => at(s, u * (1 - (tp * s) / o.len), z)),
          [flip ? ix.slice().reverse() : ix],
        );
      },
      L: Mesh[] = [
        join([body, cap(0, false), cap(o.len, true)])
          .weld(1e-3)
          .fixNormals(),
      ],
      // nervura estampada: larga, baixa e arredondada
      rb = o.rib ?? 0.9,
      half = o.ribw ?? 2.4,
      [q0, q1] = o.span ?? [-0.38, 0.38],
      [v0, v1] = o.rows ?? [0.1, 0.96],
      bead = (p: (t: number) => V3, side: (t: number) => V3, s: number, len: number): Mesh => {
        const U = 10,
          k = Math.max(10, Math.round(len / 5));
        return gridSurface(
          U + 2,
          k,
          (i, j) => {
            const t = j / k,
              // as pontas somem na chapa
              e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - (Math.min(t, 1 - t) * len) / (half * 1.6)), 2))),
              a = i > U ? (i === U + 1 ? 0.6 : 1) : (i / U) * 2 - 1,
              c = p(t),
              d = side(t),
              w = a * half * (0.25 + 0.75 * e),
              up = i > U ? -1 : Math.cos((a * Math.PI) / 2) * (rb + 0.3) * (0.2 + 0.8 * e) - 0.3;
            return [c[0] + d[0] * w, c[1] + d[1] * w, c[2] + s * up];
          },
          { wrapU: true },
        );
      },
      seal = (m: Mesh): Mesh => {
        // tampa as duas pontas do friso
        const U = 12,
          n1 = m.nV - U,
          V: V3[] = [];
        for (let i = 0; i < m.nV; i++) V.push([m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]]);
        const q = Array.from({ length: U }, (_, i) => i);
        return join([m, Mesh.from(V, [q, q.map((i) => n1 + U - 1 - i)])])
          .weld(1e-5)
          .fixNormals();
      };
    const B: Mesh[] = [];
    for (const u of o.ribs ?? [])
      for (const s of [1, -1] as const) {
        const S0 = (t: number) => o.len * lerp(v0, v1, t);
        B.push(
          seal(
            bead(
              (t) => at(S0(t), (u - 0.5) * o.d, (s * o.w) / 2),
              (t) => {
                const a = ax(S0(t))[2];
                return [-Math.cos(a) * s, -Math.sin(a) * s, 0];
              },
              s,
              o.len * (v1 - v0),
            ),
          ),
        );
      }
    for (const v of o.bands ?? [])
      for (const s of [1, -1] as const) {
        const a = ax(o.len * v)[2];
        B.push(
          seal(
            bead(
              (t) => at(o.len * v, lerp(q0, q1, t) * o.d, (s * o.w) / 2),
              () => [Math.sin(a) * s, -Math.cos(a) * s, 0],
              s,
              o.d * (q1 - q0),
            ),
          ),
        );
      }
    for (const l of o.lines ?? [])
      for (const s of [1, -1] as const)
        B.push(
          relief(
            l.p,
            ([v, u]) => at(v, u * (1 - (tp * v) / o.len), s * half0(u)),
            (t, [v]) => {
              const a = ax(v)[2],
                e: V3 = [Math.cos(a), Math.sin(a), 0],
                d: V3 = [Math.sin(a), -Math.cos(a), 0];
              return [e[0] * t[0] - d[0] * t[1], e[1] * t[0] - d[1] * t[1], 0];
            },
            () => [0, 0, s],
            (l.w ?? 5) / 2,
            l.h ?? 0.9,
            l.flat ?? 0,
          ),
        );
    if (B.length) L[0] = L[0].union(...B);
    const [fh, fo] = o.foot ?? [5, 1.5],
      [, , ae] = ax(o.len),
      e = at(o.len),
      foot = (
        o.sec
          ? extrudeShape(Shape.of(sec.map(([z, u]) => [u * (1 - tp), z] as V2)).offset(fo), fh, {
              bevel: Math.min(0.9, fh * 0.3),
              bevelSegments: 2,
            })
              .rotate(90, 0, 0)
              .move(0, -fh / 2 + 0.4, 0)
          : boxOf(o.d * (1 - tp) + 2 * fo, fh, o.w + 2 * fo, { round: Math.min(1.4, fh * 0.35), roundSeg: 2 }).move(0, -fh / 2 + 0.4, 0)
      )
        .rotate(0, 0, (ae * 180) / Math.PI)
        .move(e[0], e[1], 0);
    return { body: join(L), foot, at };
  }
  /** carregador STANAG de 30 tiros encaixado em (x, y) = centro da boca */
  stanag(x: number, y: number, o: { len?: number; look?: Mat; lean?: number } = {}) {
    const L = o.len ?? 183,
      c = this.mag({
        x,
        y,
        len: L,
        d: 62,
        w: 22.6,
        lean: o.lean ?? 2,
        straight: 96,
        radius: L > 140 ? 420 : 0,
        r: 3,
        ribs: [0.28, 0.52, 0.76],
        ribw: 2.2,
        rib: 0.7,
        rows: [0.05, 0.95],
        foot: [5, 1.4],
        steps: 16,
      });
    this.part('Carregador', [c.body, c.foot], o.look ?? this.metal('Fosfatizado'));
  }
  /**
   * Conjunto do AR-15: caixas superior e inferior, alavanca de armar, janela, gatilho, guarda-mato, punho e tubo da coronha.
   * x = 0 na frente da caixa superior; o tubo sai em x = −208.
   */
  ar15(o: { top?: 'trilho' | 'alça'; grip?: 'a2' | 'liso'; mark?: string; look?: Mat; tube?: number; lower?: V2[] } = {}) {
    const M = o.look ?? this.metal('Anodizado'),
      up: Mesh[] = [];
    // caixa superior: anel da rosca, corpo cilíndrico de lados retos e saia que encosta na de baixo
    up.push(
      this.turn(
        [
          [-16, 17.6],
          [-14, 18],
          [-0.6, 18],
          [0, 17.4],
        ],
        { seg: 48 },
      ),
    );
    let corpo = this.bar(
      [
        [-12.6, -13],
        [12.6, -13],
        [12.6, -8],
        [16.6, -3],
        [17.4, 3],
        [16, 9],
        [12, 15],
        [9.5, 21],
        [-9.5, 21],
        [-12, 15],
        [-16, 9],
        [-17.4, 3],
        [-16.6, -3],
        [-12.6, -8],
      ],
      -178,
      -5,
      { b: 1 },
    );
    corpo = corpo.union(
      this.bar(circle(17.6, 40).intersect(rect(60, 60).move(0, 17)), -196, -170, { b: 1.2 }),
      this.box(-196, -160, -13, 0, 25.2, { r: 1.5 }),
    );
    // janela de ejeção
    corpo = corpo.subtract(this.box(-110, -47, -7.5, 9, 14, { z: 17 }));
    up.push(corpo.bevel({ width: 0.5, segments: 2, angle: 40 }));
    // defletor de estojos
    up.push(
      this.plate(
        [
          [-114, -4],
          [-128, -7],
          [-138, 2],
          [-128, 13],
          [-114, 11],
        ],
        12,
        { r: 1.5, b: 3.2, seg: 3, z: 16.5 },
      ),
    );
    // ajudante de fechamento
    const fa = join([
      cylinder(8.6, 24, { segments: 32, bevel: 1 }),
      cylinder(6.6, 8, { segments: 32, bevel: 1.2 }).move(0, 15, 0),
      cylinder(7.4, 4, { segments: 24, bevel: 1 }).move(0, 20, 0),
    ])
      .rotate(0, 0, 62)
      .rotate(0, 24, 0)
      .move(-150, 4, 15);
    up.push(fa);
    this.part('Caixa superior', up, M);
    if ((o.top ?? 'trilho') === 'trilho') this.part('Trilho superior', this.rail(-166, -1, 22.6, { base: 2.5 }), M);
    // tampa da janela fechada, com o eixo e a trava
    this.part(
      'Tampa da janela',
      [
        this.plate(
          [
            [-109.4, -7],
            [-47.6, -7],
            [-47.6, 8.4],
            [-109.4, 8.4],
          ],
          2,
          { r: 1.2, b: 0.5, z: 16.4 },
        ),
        this.plate(
          [
            [-104, -3.6],
            [-53, -3.6],
            [-53, 5],
            [-104, 5],
          ],
          2,
          { r: 1, b: 0.8, z: 17 },
        ),
        this.plate(
          [
            [-84, -2],
            [-73, -2],
            [-73, 7],
            [-84, 7],
          ],
          4,
          { r: 1.4, b: 1.2, z: 17 },
        ),
        this.turn(
          [
            [-114, 1.7],
            [-43, 1.7],
          ],
          { y: -8.8, z: 16.6, seg: 16 },
        ),
      ],
      M,
    );
    // alavanca de armar em T
    this.part(
      'Alavanca de armar',
      [
        this.box(-206, -170, 15.6, 20.6, 12, { r: 1 }),
        this.plate(
          [
            [-204, -21],
            [-196, -21],
            [-192, -10],
            [-192, 10],
            [-196, 21],
            [-204, 21],
            [-207, 12],
            [-207, -12],
          ],
          6,
          { r: 1.6, b: 1.2 },
        )
          .rotate(-90, 0, 0)
          .move(0, 18, 0),
        this.plate(
          [
            [-203, -22],
            [-193, -22],
            [-190, -13],
            [-203, -13],
          ],
          5,
          { r: 1.2, b: 1 },
        )
          .rotate(-90, 0, 0)
          .move(0, 18, 0),
      ],
      M,
    );
    // caixa inferior
    const perfil =
      o.lower ??
      ([
        [-2, -13.4],
        [-4, -24],
        [-13, -26],
        [-21, -31],
        [-23, -72.5],
        [-91, -70],
        [-91, -46],
        [-94, -42],
        [-149, -42],
        [-154, -50],
        [-166, -52],
        [-182, -39],
        [-196, -26],
        [-199, -14],
        [-199, -13.4],
      ] as V2[]);
    let inf = this.plate(perfil, 22.4, { r: 1.4, b: 1.2, seg: 2 });
    inf = inf.union(
      // bocal do carregador, mais largo e com frisos na frente
      this.plate(
        [
          [-19.6, -26],
          [-21.6, -74],
          [-92.4, -71],
          [-92.4, -30],
          [-86, -19],
          [-28, -19],
        ],
        30,
        { r: 2.4, b: 2.4, seg: 3 },
      ),
      this.bar(circle(19.4, 48), -208, -196, { b: 1 }),
      this.plate(
        [
          [-208, -12],
          [-196, -36],
          [-186, -36],
          [-186, -12],
        ],
        25,
        { r: 2, b: 2 },
      ),
    );
    inf = inf.subtract(this.bar(circle(16, 40), -196.4, -150, {}), this.box(-160, -120, -60, -45, 9), this.box(-88.6, -25, -80, -68, 24));
    // rebaixo do bocal, cerca do botão e reforços
    inf = inf.subtract(
      this.both((s) =>
        this.plate(
          [
            [-30, -34],
            [-31.5, -66],
            [-82, -64],
            [-82, -34],
          ],
          1.2,
          { r: 3, b: 0, z: 15 * s },
        ),
      ),
    );
    inf = inf.union(
      this.plate(
        [
          [-108, -26],
          [-92, -26],
          [-92, -42],
          [-108, -40],
        ],
        5,
        { r: 3, b: 1.4, z: 11.5 },
      ).subtract(this.pin(-99.5, -33, 5.8, 60)),
    );
    this.part('Caixa inferior', inf.bevel({ width: 0.5, segments: 2, angle: 42 }), o.mark ? this.mark(M, o.mark, -56, -49, -15, 40) : M);
    const aco = this.metal('Fosfatizado');
    this.part(
      'Pinos',
      [
        this.pin(-9.5, -19.5, 4.2, 26, { hole: 1.6 }),
        this.pin(-171.5, -19.5, 4.2, 26, { hole: 1.6 }),
        this.pin(-137, -34, 2.2, 23.4),
        this.pin(-115, -28.4, 2.2, 23.4),
        this.pin(-150, -44, 1.6, 21),
      ],
      aco,
    );
    this.part('Botão do carregador', [cylinder(5.1, 7, { segments: 28, bevel: 0.6 }).rotate(90, 0, 0).move(-99.5, -33, 12.4)], aco);
    this.part(
      'Retém do ferrolho',
      [
        this.plate(
          [
            [-94, -14.5],
            [-86, -14.5],
            [-86, -23],
            [-88, -36],
            [-93, -36],
            [-95, -23],
          ],
          3.6,
          { r: 1.4, b: 1, z: -14 },
        ),
        this.plate(
          [
            [-96, -15],
            [-84, -15],
            [-84, -24],
            [-96, -24],
          ],
          5,
          { r: 2, b: 1.2, z: -14.6 },
        ),
      ],
      aco,
    );
    // seletor nos dois lados
    this.part(
      'Seletor',
      [
        cylinder(5.4, 25.4, { segments: 28, bevel: 0.5 }).rotate(90, 0, 0).move(-161, -30, 0),
        this.plate(
          [
            [-166, -26],
            [-164, -34.6],
            [-158, -34.6],
            [-143, -31.6],
            [-142, -28.4],
            [-158, -25.4],
          ],
          5,
          { r: 2, b: 1.4, z: -14.6 },
        ),
        this.plate(
          [
            [-163, -26.5],
            [-159, -26.5],
            [-159, -33.5],
            [-163, -33.5],
          ],
          2,
          { r: 1, b: 0.6, z: 13 },
        ),
      ],
      aco,
    );
    this.part('Gatilho', this.trigger(-131, -40, { h: 23, w: 6.4, curve: 5.5, d: 7 }), aco);
    this.part(
      'Guarda-mato',
      [
        this.strip(
          [
            [-91, -46],
            [-96, -62],
            [-104, -66.5],
            [-136, -66.5],
            [-147, -60],
            [-151, -46],
          ],
          3.4,
          13,
          { smooth: 5, b: 1 },
        ),
      ],
      M,
    );
    // punho A2: dorso reto, apoio de dedo e frisos na frente
    let p = this.post(
      [
        [-141, -223, -181, 26, 3],
        [-135, -222, -179, 27.5, 3],
        [-112, -212, -170, 27.5, 2.8],
        [-86, -201, -159, 27, 2.8],
        [-62, -191, -150, 26, 2.8],
        [-42, -186, -146, 24, 3.2],
      ],
      { cap: [2.4, 0], steps: 7 },
    );
    if ((o.grip ?? 'a2') === 'a2') p = p.union(this.pin(-165, -84, 5, 20, { dome: true }));
    this.part(
      'Punho',
      p,
      this.grip(
        this.grip(
          this.furniture(),
          'checker',
          [
            [-187, -56],
            [-158, -56],
            [-187, -128],
            [-214, -128],
          ],
          { pitch: 1.5 },
        ),
        'bars',
        [
          [-164, -90],
          [-152, -90],
          [-176, -136],
          [-188, -136],
        ],
        { pitch: 3, border: false },
      ),
    );
    // tubo da coronha, porca castelo e placa
    const tb = o.tube ?? 168;
    if (tb)
      this.part(
        'Tubo da coronha',
        [
          this.turn(
            [
              [-208 - tb, 13],
              [-206.5 - tb, 14.6],
              [-206, 14.6],
            ],
            { seg: 48 },
          ),
          this.turn(
            [
              [-222, 17],
              [-221, 17.8],
              [-213.4, 17.8],
              [-212.6, 17],
            ],
            { seg: 48 },
          ).subtract(...[0, 90, 180, 270].map((a) => this.box(-224, -218, 14, 22, 5).rotate(a, 0, 0))),
          this.plate(
            [
              [-212.4, 17],
              [-208.4, 17],
              [-208.4, -20],
              [-212.4, -20],
            ],
            33,
            { r: 0.8, b: 0.6 },
          ),
          this.box(-206 - tb + 8, -226, -18.6, -12, 11, { r: 1 }),
        ],
        M,
      );
  }
  /** quebra-chama "gaiola" do M16 a partir de x: 44 mm, com fendas em cima */
  birdcage(x: number, o: { r?: number; len?: number; slots?: number[]; bore?: number; look?: Mat } = {}) {
    const r = o.r ?? 11,
      L = o.len ?? 44;
    const m = this.turn(
      [
        [x, r - 0.8],
        [x + 0.8, r],
        [x + L - 1, r],
        [x + L, r - 1],
      ],
      // 60 lados: com 48 a borda do rasgo caía em cima de uma quina do tubo e sobrava lasca virada
      { bore: o.bore ?? 5.4, seg: 60 },
    ).subtract(
      ...(o.slots ?? [-72, -36, 0, 36, 72]).map((a) =>
        this.plate(
          [
            [x + L * 0.36, 3],
            [x + L * 0.88, 3],
            [x + L * 0.88, 20],
            [x + L * 0.36, 20],
          ],
          4,
          { r: 1.9, b: 0 },
        ).rotate(a, 0, 0),
      ),
    );
    const chaves = this.both((s) => this.box(x + 3, x + 10, -6, 6, 3, { z: s * (r + 0.9) }));
    this.part('Quebra-chama', m.subtract(chaves).bevel({ width: 0.35, segments: 1, angle: 40 }), o.look ?? this.metal('Fosfatizado'));
  }
  /** bloco de massa do M16 (torre em A) com argola e suporte de baioneta; x = traseira do bloco */
  frontTower(x: number, o: { r?: number; look?: Mat; lug?: boolean } = {}) {
    const r = o.r ?? 9.6,
      M = o.look ?? this.metal('Fosfatizado');
    let t = this.plate(
      [
        [x, 8],
        [x + 1, 17],
        [x + 7, 26],
        [x + 13, 60],
        [x + 17, 67],
        [x + 25, 67],
        [x + 27, 60],
        [x + 33, 20],
        [x + 33, 8],
      ],
      10,
      { r: 1.6, b: 1.4 },
    );
    t = t.subtract(
      this.plate(
        [
          [x + 9, 14],
          [x + 14, 40],
          [x + 22, 40],
          [x + 27, 14],
        ],
        30,
        { r: 3, b: 0 },
      ),
      this.box(x + 14.5, x + 24.6, 54, 80, 6),
    );
    const L: Mesh[] = [
      t,
      this.turn(
        [
          [x, r + 2.2],
          [x + 0.8, r + 3],
          [x + 10, r + 3],
          [x + 10.8, r + 2.2],
        ],
        { seg: 40 },
      ),
      this.turn(
        [
          [x + 23, r + 2.2],
          [x + 23.8, r + 3],
          [x + 32.4, r + 3],
          [x + 33.2, r + 2.2],
        ],
        { seg: 40 },
      ),
      this.turn(
        [
          [x - 3, 4],
          [x + 11, 4],
        ],
        { y: 21, seg: 24 },
      ),
      this.turn(
        [
          [0, 1],
          [14, 1],
        ],
        { seg: 12 },
      )
        .rotate(0, 0, 90)
        .move(x + 19.6, 52, 0),
      this.pin(x + 5.4, -r - 1.4, 1.6, 15),
      this.pin(x + 28, -r - 1.4, 1.6, 15),
    ];
    if (o.lug !== false)
      L.push(
        this.plate(
          [
            [x + 11, -r],
            [x + 34, -r],
            [x + 34, -r - 7],
            [x + 29, -r - 7],
            [x + 28, -r - 12],
            [x + 13, -r - 12],
          ],
          8.4,
          { r: 1, b: 0.8 },
        ),
      );
    else
      L.push(
        this.plate(
          [
            [x + 2, -r],
            [x + 14, -r],
            [x + 12, -r - 8],
            [x + 5, -r - 8],
          ],
          8,
          { r: 1, b: 0.8 },
        ),
      );
    L.push(
      this.wire(
        [
          [x + 4, -r - 8, 0],
          [x + 1, -r - 18, 0],
          [x + 9, -r - 22, 0],
          [x + 17, -r - 18, 0],
          [x + 13, -r - 8, 0],
        ],
        1.7,
      ),
    );
    this.part('Torre da massa', L, M);
  }
  /** tambor de revólver: x0 (traseira) a x1, eixo em y, raio r, n câmaras. ang gira o tambor */
  drum(
    x0: number,
    x1: number,
    y: number,
    r: number,
    n: number,
    cal: number,
    o: { pitch?: number; ang?: number; flute?: number; look?: Mat; rims?: boolean; notch?: boolean; fluteLen?: number } = {},
  ) {
    const p = o.pitch ?? r - cal * 0.85,
      a0 = o.ang ?? 90,
      L = x1 - x0,
      at = (k: number, rr: number, off = 0): V2 => {
        const a = ((a0 + (k + off) * (360 / n)) * Math.PI) / 180;
        return [Math.sin(a) * rr * -1, Math.cos(a) * rr];
      };
    let c = this.turn(
      [
        [x0, r - 1],
        [x0 + 1, r],
        [x1 - 2.4, r],
        [x1, r - 3],
      ],
      { y, seg: 96 },
    );
    const cut: Mesh[] = [];
    for (let k = 0; k < n; k++) {
      const [u, v] = at(k, p);
      cut.push(
        this.turn(
          [
            [x0 - 2, cal / 2],
            [x1 + 2, cal / 2],
          ],
          { y: y + v, z: u, seg: 28 },
        ),
      );
      if (o.flute !== 0) {
        const q = at(k, r + (o.flute ?? 4.4) - 1.6, 0.5),
          fr = o.flute ?? 4.4,
          fx = x1 - L * (o.fluteLen ?? 0.66);
        cut.push(
          this.turn(
            [
              [fx - fr * 0.9, 0.2],
              [fx - fr * 0.6, fr * 0.66],
              [fx, fr * 0.94],
              [fx + fr, fr],
              [x1 + 4, fr],
            ],
            { y: y + q[1], z: q[0], seg: 28 },
          ),
        );
      }
      if (o.notch !== false)
        cut.push(
          this.box(x0 + L * 0.13, x0 + L * 0.13 + 4.2, r - 0.9, r + 2, 3.4)
            .rotate(-(a0 + (k + 0.32) * (360 / n)), 0, 0)
            .move(0, y, 0),
        );
    }
    c = c.subtract(...cut);
    const M = o.look ?? this.metal();
    this.part('Tambor', c.bevel({ width: 0.3, segments: 1, angle: 40 }), M);
    if (o.rims !== false) {
      const L2: Mesh[] = [];
      for (let k = 0; k < n; k++) {
        const [u, v] = at(k, p);
        L2.push(
          this.turn(
            [
              [x0 - 1.4, cal * 0.52],
              [x0 - 1, cal * 0.57],
              [x0 + 0.4, cal * 0.57],
              [x0 + 0.5, cal * 0.5],
              [x0 + L * 0.6, cal * 0.48],
            ],
            { y: y + v, z: u, seg: 24 },
          ).subtract(
            this.turn(
              [
                [x0 - 3, cal * 0.24],
                [x0 - 1, cal * 0.24],
              ],
              { y: y + v, z: u, seg: 16 },
            ),
          ),
          this.turn(
            [
              [x0 - 1.3, cal * 0.2],
              [x0 - 0.9, cal * 0.22],
              [x0, cal * 0.22],
            ],
            { y: y + v, z: u, seg: 16 },
          ),
          this.turn(
            [
              [x0 + L * 0.6, cal * 0.47],
              [x1 - 7, cal * 0.45],
              [x1 - 3.5, cal * 0.32],
              [x1 - 2.6, cal * 0.2],
            ],
            { y: y + v, z: u, seg: 20 },
          ),
        );
      }
      this.part('Cartuchos', L2, this.brass());
    }
  }
  /** bipé: x, y do suporte; len das pernas; open: aberto (pernas para baixo) ou fechado ao longo do cano */
  bipod(
    x: number,
    y: number,
    len: number,
    o: {
      open?: boolean;
      spread?: number;
      r?: number;
      look?: Mat;
      back?: boolean;
      foot?: 'pé' | 'espora';
      /** perna de tubo torneado ou de chapa dobrada em U, com furos e trava de altura */ leg?: 'tubo' | 'chapa';
      /** cabeça própria da arma: não põe o bloco do eixo */ bare?: boolean;
      /** capa de polímero nas pernas: cria também a peça "Capas do bipé" */ cover?: Mat;
    } = {},
  ) {
    const r = o.r ?? 4.5,
      // perna fina é toda quina: com o desgaste do resto da arma ela viraria aço nu de ponta a ponta. Fica o banho, com risco e mão
      M = o.look ?? this.metal(undefined, 0).layer('scratch', { amount: 0.16, scale: 3.2, depth: 0.12 }).layer('smudge', { amount: 0.3 }),
      sp = o.spread ?? 24,
      chapa = () => {
        const a = len * 0.62,
          h = r * 1.5,
          w = r * 2.5;
        return join([
          // canal em U com janelas compridas, reforço na ponta e a perna de baixo que corre por dentro
          this.plate(
            [
              [-r * 1.4, 0],
              [0, h],
              [a, h * 0.92],
              [a, -h * 0.92],
              [0, -h],
            ],
            w,
            { r: r * 0.4, b: 0.6 },
          ).subtract(
            this.box(r * 2.4, a + 5, -h - 2, h * 0.62, w - 2.6),
            ...[0, 1, 2].map((i) => this.box(a * (0.2 + i * 0.25), a * (0.36 + i * 0.25), -h * 0.4, h * 0.4, w + 4, { r: h * 0.34 })),
          ),
          this.box(a - 9, a + 4, -h, h, w + 1.6, { r: 1.2 }),
          this.box(a * 0.3, len + 0.2, -h * 0.52, h * 0.52, w - 3.4, { r: 1 }).subtract(
            ...[0, 1, 2, 3].map((i) => this.box(a + 9 + i * 9, a + 13 + i * 9, h * 0.2, h + 1, w)),
          ),
          this.pin(a - 2.5, h * 1.02, r * 0.75, w * 0.7, { b: 0.6 }),
          // sapata curva com a espora no meio
          this.plate(
            [
              [len - 9, -h * 2],
              [len - 3, -h * 1.5],
              [len - 1, 0],
              [len - 3, h * 1.5],
              [len - 9, h * 2],
              [len - 7, h * 2.1],
              [len, h * 1.6],
              [len + 2, 0],
              [len, -h * 1.6],
              [len - 7, -h * 2.1],
            ],
            w * 1.5,
            { r: 0.8, b: 0.6 },
          ),
          this.pin(0, 0, r * 0.8, w * 1.35, { b: 0.6, dome: true }),
        ]);
      },
      leg =
        o.leg === 'chapa'
          ? chapa()
          : join([
              this.turn(
                [
                  [0, r * 1.25],
                  [1, r * 1.35],
                  [16, r * 1.35],
                  [17, r],
                  [len * 0.55, r],
                  [len * 0.56, r * 0.72],
                  [len - 14, r * 0.72],
                ],
                { seg: 24 },
              ),
              o.foot === 'espora'
                ? this.plate(
                    [
                      [len - 16, -r],
                      [len - 16, r],
                      [len, r * 1.6],
                      [len + 4, 0],
                      [len, -r * 1.6],
                    ],
                    4,
                    { r: 1, b: 0.8 },
                  )
                : this.turn(
                    [
                      [len - 15, r * 1.1],
                      [len - 13, r * 1.6],
                      [len - 3, r * 1.6],
                      [len, r * 0.8],
                    ],
                    { seg: 24 },
                  ),
              this.pin(8, 0, r * 0.6, r * 3.4),
            ]),
      pair = (m: Mesh) =>
        [1, -1].map((s) =>
          o.open === false
            ? m.rotate(0, s * 2.2, o.back ? 180 : 0).move(x, y, s * (r * 2))
            : m
                .rotate(0, 0, -90)
                .rotate(s * -sp, 0, 0)
                .rotate(0, 0, 4)
                .move(x, y, s * r * 1.4),
        ),
      L = pair(leg);
    if (o.cover) {
      const a = len * 0.17,
        b = len * 0.7,
        h = r * 2.1;
      this.part(
        'Capas do bipé',
        pair(
          this.plate(
            [
              [a, h],
              [b, h * 0.86],
              [b, -h * 0.86],
              [a, -h],
            ],
            r * 3.7,
            { r: 3, b: 2.6, seg: 5 },
          ).subtract(
            ...[0, 1, 2, 3, 4, 5].flatMap((i) =>
              [1, -1].map((s) =>
                this.box(a + (b - a) * (0.16 + i * 0.13), a + (b - a) * (0.2 + i * 0.13), s * h - 1.1, s * h + 1.1, r * 5, { r: 0.8 }),
              ),
            ),
          ),
        ),
        o.cover,
      );
    }
    this.part('Bipé', o.bare ? L : [...L, this.box(x - 9, x + 9, y - 5, y + 7, r * 5, { r: 2 })], M);
  }
  /** cartucho deitado em x (ponta para a frente). rim: raio do culote; shoulder: raio do gargalo ou 0 em cartucho reto */
  round(
    x: number,
    y: number,
    z: number,
    o: { r?: number; len?: number; bullet?: number; tip?: number; neck?: number; seg?: number } = {},
  ): { shell: Mesh; bullet: Mesh } {
    const seg = o.seg ?? 28,
      r = o.r ?? 5,
      L = o.len ?? 39,
      b = o.bullet ?? 3.9,
      nk = o.neck ?? b * 1.12;
    return {
      shell: this.turn(
        [
          [0, r * 0.94],
          [0.8, r],
          [1.6, r],
          [1.7, r * 0.86],
          [2.8, r * 0.86],
          [3.4, r * 0.99],
          [L * 0.74, r * 0.94],
          [L * 0.84, nk],
          [L - 0.3, nk],
          [L, nk * 0.95],
          // boca aberta
          [L - 0.2, nk * 0.88],
          [L - 9, nk * 0.86],
          [L - 9.2, 0.01],
        ],
        { seg },
      ).move(x, y, z),
      bullet: this.turn(
        [
          [L - 1, b],
          [L + (o.tip ?? 16) * 0.3, b],
          [L + (o.tip ?? 16) * 0.65, b * 0.72],
          [L + (o.tip ?? 16) * 0.92, b * 0.28],
          [L + (o.tip ?? 16), b * 0.1],
        ],
        { seg },
      ).move(x, y, z),
    };
  }
  /** cartucho com as medidas reais do calibre ('9x19', '.45 ACP', '7.62x51'…), deitado em x com o culote em (x, y, z) */
  cartridge(cal: Calibre, x: number, y: number, z = 0, tilt = 0, seg = 28): { shell: Mesh; bullet: Mesh } {
    return cartucho(this, cal, x, y, z, tilt, seg);
  }
  /** carregador de chapa completo (tubo oco, lábios, transportador, cartuchos e base) já no eixo_carregador; devolve out e seat para clips() */
  pistolMag(o: PenteOpts) {
    return pente(this, o);
  }
  /** conjunto de cima de pistola, oco e completo: ferrolho, face, cano, guia, molas e cápsula */
  pistolTop(o: TopoOpts): void {
    topo(this, o);
  }
  /** armação de pistola escavada a partir de uma escultura sdf: canal da mola, poço do carregador e trilhos */
  pistolFrame(s: Sdf, o: FundoOpts): Mesh {
    return fundo(this, s, o);
  }
  /** eixos, soquetes, animações e desmontagem de pistola */
  pistolRig(o: MiolosOpts): void {
    miolo(this, o);
  }
  /** animação Desmontar de pistola: carregador, câmara, trava, conjunto de cima para a frente e as peças separadas */
  takedown(o: DesmontaOpts): void {
    desmonta(this, o);
  }
  /**
   * Cinta de cartuchos com elos de aço. `path` são pontos [z, y] por onde ela passa, do cartucho da câmara até sumir na caixa;
   * cada cartucho fica deitado em x, com o culote em `x`. n = quantos ao todo, skip = quantos pular do começo (para mover a
   * parte da bandeja separada da que pende); `at` diz onde cada um ficou.
   */
  belt(
    x: number,
    path: V2[],
    o: {
      r?: number;
      len?: number;
      bullet?: number;
      tip?: number;
      neck?: number;
      pitch?: number;
      n?: number;
      skip?: number;
      seg?: number;
    } = {},
  ): { shell: Mesh; bullet: Mesh; link: Mesh; at: V2[] } {
    const r = o.r ?? 4.8,
      L = o.len ?? 45,
      pitch = o.pitch ?? r * 2.3,
      P = path.length > 2 ? smooth2(path, 12) : path,
      at: V2[] = [];
    let run = 0,
      next = 0;
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (next <= run + d && at.length < (o.n ?? 200)) {
        const k = d ? (next - run) / d : 0;
        at.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]);
        next += pitch;
      }
      run += d;
    }
    const skip = o.skip ?? 0,
      own = at.slice(skip),
      one = this.round(0, 0, 0, { seg: 18, ...o, r, len: L }),
      ring = join(
        [
          [0.3, 0.44],
          [0.52, 0.6],
        ].map(([a, b]) =>
          this.turn(
            [
              [L * a, r + 0.5],
              [L * a + 0.7, r + 1],
              [L * b - 0.7, r + 1],
              [L * b, r + 0.5],
            ],
            { seg: 18, bore: r * 0.96 },
          ),
        ),
      ),
      web = at.slice(Math.max(1, skip)).map((q, i) => {
        const p = at[i + Math.max(0, skip - 1)],
          d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return this.box(L * 0.3, L * 0.6, -0.7, 0.7, d, { r: 0.3 })
          .rotate((-Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, 0, 0)
          .move(x, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2);
      }),
      all = (m: Mesh) => join(own.map(([z, y]) => m.move(x, y, z)));
    return { shell: all(one.shell), bullet: all(one.bullet), link: join([all(ring), ...web]), at: own };
  }
  /** luneta completa: x do centro, y do eixo. Devolve as peças já na cena */
  scope(
    x: number,
    y: number,
    o: {
      len?: number;
      tube?: number;
      obj?: number;
      eye?: number;
      mag?: string;
      rings?: [number, number];
      base?: number;
      hood?: number;
    } = {},
  ) {
    const L = o.len ?? 330,
      t = (o.tube ?? 30) / 2,
      a = (o.obj ?? 56) / 2,
      e = (o.eye ?? 44) / 2,
      x0 = x - L / 2,
      x1 = x + L / 2,
      hd = o.hood ?? 0,
      M = this.metal('Anodizado');
    const main = this.turn(
      [
        [x0, e - 1.2],
        [x0 + 1.4, e],
        [x0 + L * 0.1, e],
        [x0 + L * 0.11, e - 0.8],
        [x0 + L * 0.115, e - 0.8],
        [x0 + L * 0.12, e + 0.4],
        [x0 + L * 0.2, e + 0.4],
        [x0 + L * 0.205, e - 1],
        [x0 + L * 0.27, t + 1],
        [x0 + L * 0.29, t],
        [x1 - L * 0.36, t],
        [x1 - L * 0.34, t + 0.6],
        [x1 - L * 0.17, a],
        [x1 - 1.4, a],
        [x1, a - 1.2],
      ],
      { seg: 72 },
    ).subtract(
      this.turn(
        [
          [x1 - 9, a - 3.2],
          [x1 + 5, a - 2.2],
        ],
        { seg: 64 },
      ),
      this.turn(
        [
          [x0 - 5, e - 3],
          [x0 + 8, e - 4],
        ],
        { seg: 64 },
      ),
    );
    // aro de aumento com estrias
    const ring = extrudeShape(gear({ teeth: 48, radius: e + 1, depth: 0.7 }), L * 0.07, { bevel: 0.4, bevelSegments: 1 })
      .rotate(0, 90, 0)
      .move(x0 + L * 0.16, 0, 0);
    const saddle = extrudeShape(rect(L * 0.13, t * 2 + 3, 6), t * 2 + 3, { bevel: 3, bevelSegments: 3 }).move(x + L * 0.02, 0, 0);
    this.part(
      'Luneta',
      [main, saddle, ring].map((q) => q.move(0, y, 0)),
      M,
    );
    const knob = (r: number, h: number) =>
      join([
        extrudeShape(gear({ teeth: 40, radius: r, depth: 0.6 }), h * 0.62, { axis: 'y', bevel: 0.4, bevelSegments: 1 }).move(
          0,
          h * 0.32,
          0,
        ),
        cylinder(r * 1.04, h * 0.34, { segments: 48, bevel: 0.5 }).move(0, h * 0.17, 0),
        cylinder(r * 0.8, 1.2, { segments: 32, bevel: 0.4 }).move(0, h * 0.95, 0),
      ]);
    const kx = x + L * 0.02,
      kr = t * 0.72;
    this.part(
      'Torres da luneta',
      [
        knob(kr, t * 1.5).move(kx, y + t + 1, 0),
        knob(kr, t * 1.2)
          .rotate(90, 0, 0)
          .move(kx, y, t + 1),
        knob(kr * 1.05, t * 0.9)
          .rotate(-90, 0, 0)
          .move(kx, y, -t - 1),
      ],
      M,
    );
    if (hd)
      this.part(
        'Para-sol',
        this.turn(
          [
            [x1 - 2, a + 0.4],
            [x1 + hd, a + 0.4],
          ],
          { bore: a - 1.6, seg: 72 },
        ).move(0, y, 0),
        M,
      );
    this.part(
      'Lentes',
      [
        this.turn(
          [
            [x1 - 9.5, a - 3.4],
            [x1 - 7.5, a - 3.4],
            [x1 - 6.2, a * 0.5],
            [x1 - 5.8, 0.01],
          ],
          { seg: 48 },
        ).move(0, y, 0),
        this.turn(
          [
            [x0 + 5.4, 0.01],
            [x0 + 5.8, e * 0.5],
            [x0 + 7, e - 4],
            [x0 + 9, e - 4],
          ],
          { seg: 48 },
        ).move(0, y, 0),
      ],
      this.lens(),
    );
    // anéis de fixação
    if (o.base !== undefined)
      for (const rx of o.rings ?? [x - L * 0.12, x + L * 0.14]) {
        const w = t * 0.72;
        let r = this.bar(circle(t + 3.4, 56).union(rect(t * 1.5, y - o.base).move(0, -(y - o.base) / 2)), rx - w / 2, rx + w / 2, {
          b: 0.7,
          y,
        });
        r = r.subtract(this.bar(circle(t - 0.02, 56), rx - w, rx + w, { y }), this.box(rx - w, rx + w, y - 0.35, y + 0.35, t * 4));
        this.part(
          'Anel da luneta',
          [
            r,
            this.both((s) =>
              join([
                this.box(rx - w / 2 + 0.4, rx + w / 2 - 0.4, y - 4.4, y + 4.4, 5, { z: s * (t + 4.2), r: 1.2 }),
                ...[-1, 1].map((q) => cylinder(2, 3, { segments: 6, bevel: 0.3 }).move(rx + q * w * 0.25, y + 4.6, s * (t + 4.4))),
              ]),
            ),
          ],
          M,
        );
      }
  }
  /** mira holográfica ou de ponto vermelho em tubo, sobre o trilho em y */
  redDot(x: number, y: number, o: { len?: number; tube?: number; rise?: number } = {}) {
    const L = o.len ?? 62,
      t = (o.tube ?? 36) / 2,
      c = y + (o.rise ?? 26),
      M = this.metal('Anodizado');
    const m = this.turn(
      [
        [x - L / 2, t - 0.6],
        [x - L / 2 + 0.8, t],
        [x + L / 2 - 0.8, t],
        [x + L / 2, t - 0.6],
      ],
      { bore: t - 3, seg: 64, y: c },
    );
    const base = this.plate(
      [
        [x - L * 0.36, y - 1],
        [x + L * 0.36, y - 1],
        [x + L * 0.36, y + 6],
        [x + L * 0.24, c - t + 3],
        [x - L * 0.24, c - t + 3],
        [x - L * 0.36, y + 6],
      ],
      24,
      { b: 1 },
    );
    this.part(
      'Ponto vermelho',
      [
        m,
        base,
        cylinder(8.5, 9, { segments: 40, bevel: 0.8 }).move(x + 4, c + t + 3, 0),
        cylinder(7, 8, { segments: 40, bevel: 0.8 })
          .rotate(90, 0, 0)
          .move(x + 4, c, t + 3),
        this.screw(x - 8, y + 2, 13, 5, 'slot'),
      ],
      M,
    );
    this.part(
      'Lentes',
      [
        this.turn(
          [
            [x + L / 2 - 8, 0.01],
            [x + L / 2 - 7, t - 3.1],
            [x + L / 2 - 5, t - 3.1],
            [x + L / 2 - 6, 0.01],
          ],
          { y: c, seg: 40 },
        ),
      ],
      this.lens('#3a1410'),
    );
  }
  /** silenciador cilíndrico a partir de x */
  suppressor(x: number, len: number, r: number, y = 0): Piece {
    const m = this.turn(
      [
        [x, r * 0.72],
        [x + 2, r * 0.8],
        [x + 12, r * 0.8],
        [x + 14, r],
        [x + len - 2, r],
        [x + len, r - 2],
      ],
      { y, seg: 64 },
    ).subtract(
      this.turn(
        [
          [x + len - 18, 5],
          [x + len + 4, 5],
        ],
        { y, seg: 32 },
      ),
      ...[0, 60, 120, 180, 240, 300].map((a) =>
        this.box(x + 16, x + 30, r - 0.5, r + 3, 3)
          .rotate(a, 0, 0)
          .move(0, y, 0),
      ),
    );
    return this.part('Silenciador', m, this.metal('Anodizado'));
  }

  /* ---------- materiais ---------- */
  /** metal com o acabamento escolhido na arma, ou um acabamento fixo */
  metal(kind?: string, wear = this.wear): Mat {
    const k = kind ?? this.finish,
      f = FINISHES[k];
    if (!f) throw new Error(`metal("${k}") não existe. Use: ${Object.keys(FINISHES).join(', ')}.`);
    const w = wear;
    let m = mat({ color: f.color, rough: f.rough, metal: f.metal })
      .glsl(
        // mancha larga de óleo e manuseio, grão do banho e marca de ferramenta: é o que quebra o reflexo e faz parecer metal
        'float a=fbm(P*22.0,4), o=fbm(P*7.0+3.1,3), b=noise(P*2600.0), c=noise(P*900.0), d=fbm(vec3(P.x*30.0,P.y*900.0,P.z*900.0),3); s.color*=1.0+0.09*a+0.06*o+$grain*0.15*b; s.rough=sat(s.rough+0.06*a+0.07*o+$grain*0.06*b+(1.0-$grain)*0.05*d); s.height+=$grain*(0.000006*b+0.000005*c)+(1.0-$grain)*0.0000015*d;',
        { grain: f.grain },
        { label: 'Superfície usinada' },
      )
      .layer('cavitycolor', { color: '#070708', amount: 0.42 });
    if (w > 0.01)
      m = m
        .glsl(
          'float a=fbm(P*130.0,4), g=fbm(P*21.0+5.0,3), n=noise(P*1500.0); float e=smoothstep(0.34,0.95,EDGE); float k=e*sat(0.42+1.25*g+0.45*a)*(0.45+0.8*$w); k=max(k,0.92*smoothstep(0.80,0.92,EDGE*(0.52+0.42*$w)+0.30*a+0.16*g+0.05*n)*e); s.color=mix(s.color,$color*(1.0+0.12*n),k); s.metal=mix(s.metal,1.0,k); s.rough=mix(s.rough,0.31+0.08*a,k*0.8); s.height-=k*0.00004;',
          { w, color: f.wear },
          { label: 'Desgaste nas arestas' },
        )
        .layer('scratch', { amount: w * 0.3, scale: 3.2, depth: 0.12 })
        .layer('smudge', { amount: 0.18 + w * 0.3 });
    return m.name(k);
  }
  /** marcas do torno em peças redondas (canos, tubos): sulcos finíssimos em volta do eixo x */
  lathed(m: Mat, k = 1): Mat {
    return m.glsl(
      'float q=fbm(vec3(P.x*2300.0,1.7,0.3),3), r=noise(vec3(P.x*420.0,4.0,2.0)); float w=smoothstep(0.75,0.35,abs(N.x))*$k; s.rough=sat(s.rough+w*(0.06*q+0.03*r)); s.color*=1.0+w*0.05*q; s.height+=w*0.0000022*q;',
      { k },
      { label: 'Marcas do torno' },
    );
  }
  /** fuligem em volta de x (boca do cano, saída de gases, janela): escurece e deixa fosco. len = alcance em milímetros */
  soot(m: Mat, x: number, len = 30, k = 0.6): Mat {
    return m.glsl(
      'float d=abs(P.x*1000.0-$x)/$len; float q=sat(sat(1.0-d)*1.5*(0.65+0.7*fbm(P*75.0,4))+0.35*CAV*sat(1.4-d))*$k; s.color=mix(s.color,vec3(0.017,0.0155,0.0145),q*0.82); s.rough=mix(s.rough,0.86,q*0.85); s.metal*=1.0-0.55*q;',
      { x, len, k },
      { label: 'Fuligem' },
    );
  }
  /** cores de têmpera do aço que esquentou, de x0 (palha) a x1 (azul) */
  heat(m: Mat, x0: number, x1: number, k = 0.55): Mat {
    return m.glsl(
      'float t=sat((P.x*1000.0-$a)/($b-$a)+0.05*fbm(P*40.0,3)); vec3 c=mix(vec3(0.36,0.23,0.10),vec3(0.17,0.09,0.20),smoothstep(0.22,0.52,t)); c=mix(c,vec3(0.07,0.13,0.27),smoothstep(0.52,0.84,t)); float q=smoothstep(0.0,0.2,t)*smoothstep(1.0,0.8,t)*$k; s.color=mix(s.color,s.color*0.45+c*0.6,q);',
      { a: x0, b: x1, k },
      { label: 'Cores de têmpera' },
    );
  }
  /** aço polido de ferrolho, cano e pinos */
  steel(color = '#8f9396', rough = 0.27): Mat {
    return mat({ color, rough, metal: 1 })
      .glsl(
        'float a=fbm(P*18.0,4), d=fbm(vec3(P.x*40.0,P.y*1300.0,P.z*1300.0),3); s.color*=1.0+0.09*a+0.05*d; s.rough=sat(s.rough+0.07*a+0.06*d); s.height+=0.000002*d;',
        {},
        { label: 'Usinagem' },
      )
      .layer('cavitycolor', { color: '#0b0a09', amount: 0.55 })
      .layer('scratch', { amount: 0.12 + this.wear * 0.35, scale: 2, depth: 0.15 })
      .name('Aço');
  }
  brass(): Mat {
    return mat({ color: '#c9aa6c', rough: 0.29, metal: 1 })
      .glsl(
        'float a=fbm(P*60.0,4), b=fbm(vec3(P.x*1900.0,1.0,2.0),2); s.color*=1.0+0.12*a; s.color=mix(s.color,s.color*vec3(0.80,0.66,0.46),sat(0.25+0.9*a)*0.45); s.rough=sat(s.rough+0.09*a+0.03*b);',
        {},
        { label: 'Latão manuseado' },
      )
      .layer('smudge', { amount: 0.5 })
      .layer('cavitycolor', { color: '#3a240c', amount: 0.5 })
      .name('Latão');
  }
  copper(): Mat {
    return mat({ color: '#b97a56', rough: 0.28, metal: 1 }).layer('smudge', { amount: 0.4 }).name('Cobre');
  }
  rubber(color = '#17181a'): Mat {
    return mat('rubber', { color, rough: 0.78 })
      .layer('dust', { color: '#6f7072', amount: 0.1 + this.wear * 0.15 })
      .name('Borracha');
  }
  lens(color = '#0b1020'): Mat {
    return mat({ color, rough: 0.03 }).phys({ clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1 }).name('Lente');
  }
  paint(color: string, rough = 0.5): Mat {
    return mat({ color, rough })
      .layer('edgewear', { amount: this.wear * 0.6, color: '#8d9093', scale: 3 })
      .name('Tinta');
  }
  /** material da coronha escolhido na arma, ou um fixo. axis: eixo do veio (0 = x, 1 = y, 2 = z) */
  furniture(kind?: string, axis = 0): Mat {
    const k = kind ?? this.stock,
      w = this.wear,
      own = kind ? undefined : this.stock === (this.o.stock ?? 'Preto') ? this.o.stockColor : undefined,
      poly = (color: string, light: string) =>
        mat('plastic', { color, rough: 0.56, grain: 0.7 })
          .layer('bump', { size: 0.0007, depth: 0.00002, oct: 2 })
          .layer('cavitycolor', { color: '#0a0a09', amount: 0.35 })
          .layer('edgewear', { color: light, amount: 0.08 + w * 0.45, metal: 0, rough: 0.42, scale: 3 })
          .layer('scratch', { amount: w * 0.35, scale: 1.6, depth: 0.2 })
          .layer('dust', { color: '#6f7072', amount: 0.05 + w * 0.12 }),
      wood = (color: string, dark: string, ring: number) =>
        mat('wood', { color, dark, rough: 0.44, ring, axis, knots: 0, contrast: 0.62, scale: 1.6 })
          .phys({ clearcoat: 0.35, clearcoatRoughness: 0.38 })
          .layer('cavitycolor', { color: '#160b05', amount: 0.55 })
          .layer('edgewear', { color: '#b98a5a', amount: w * 0.42, metal: 0, rough: 0.6, scale: 2 })
          .layer('scratch', { amount: w * 0.4, scale: 1.2, depth: 0.5 })
          .layer('smudge', { amount: 0.25 + w * 0.3 });
    switch (k) {
      case 'Nogueira':
        return wood(own ?? '#6b4226', '#2d170b', 0.0042).name('Nogueira');
      case 'Faia':
        return wood(own ?? '#a9683a', '#6a3a1a', 0.003).name('Faia');
      case 'Laminado':
        return wood(own ?? '#74451f', '#371b0c', 0.009)
          .glsl(
            'float k=P.z*1000.0/1.45+0.35*noise(vec3(P.x*9.0,P.y*22.0,P.z*60.0)), i=floor(k), f=fract(k), h=hash(i+7.0); float ln=smoothstep(0.10,0.0,min(f,1.0-f)); s.color*=0.80+0.42*h; s.color=mix(s.color,vec3(0.16,0.055,0.02),0.62*ln); s.height-=0.00002*ln;',
            {},
            { label: 'Lâminas coladas' },
          )
          .name('Laminado');
      case 'Baquelite':
        return mat({ color: own ?? '#6e2c12', rough: 0.3 })
          .glsl(
            'float a=fbm(warp(P*26.0,0.8,1.2),5), b=fbm(P*160.0,3); s.color=mix(s.color,vec3(0.10,0.028,0.010),sat(0.35+0.9*a)); s.color*=1.0+0.22*b; s.rough=sat(s.rough+0.08*b);',
            {},
            { label: 'Resina marmorizada' },
          )
          .phys({ clearcoat: 0.5, clearcoatRoughness: 0.2 })
          .layer('scratch', { amount: w * 0.4, scale: 1.6 })
          .layer('smudge', { amount: 0.3 })
          .name('Baquelite');
      case 'Areia':
        return poly(own ?? '#a58e69', '#cdbb98').name('Polímero areia');
      case 'Verde':
        return poly(own ?? '#4d5540', '#7f8868').name('Polímero verde');
      case 'Camuflado':
      case 'Deserto': {
        const c = k === 'Camuflado' ? ['#5b6343', '#33402b', '#2a2118', '#8b8560'] : ['#b59c73', '#8f7550', '#6b5236', '#d3c19b'];
        return poly(c[0], c[3])
          .glsl(
            'vec3 q=P*11.0; float a=fbm(q+3.0,3), b=fbm(q*1.35+11.0,3), c=fbm(q*1.8+23.0,3); vec3 k=$a; k=mix(k,$b,smoothstep(0.02,0.05,a)); k=mix(k,$d,smoothstep(0.20,0.23,c)); k=mix(k,$c,smoothstep(0.17,0.20,b)); s.color=mix(k,s.color,0.18);',
            { a: c[0], b: c[1], c: c[2], d: c[3] },
            { label: 'Camuflagem' },
          )
          .name(k);
      }
      default:
        return poly(own ?? '#1c1d1f', '#53565a').name('Polímero');
    }
  }
  /** polímero de arma moderna: fosco acetinado, com grão fino, que ainda pega um reflexo suave da luz */
  polymer(color = '#2b2d31', rough = 0.48, keep = false): Mat {
    // "Coronha e punho" trocado na tela vale também para o polímero; keep = peça que não acompanha, como a caixa de munição
    if (!keep && this.stock !== (this.o.stock ?? 'Preto')) return this.furniture();
    return mat('plastic', { color, rough, grain: 0.75 })
      .glsl(
        // textura corroída do molde e a linha fina onde as duas metades do molde se encontram; quina de uso um pouco mais clara e lisa
        'vec4 c=cells(P*1150.0); float h=smoothstep(0.75,0.10,c.x), o=fbm(P*9.0,3), z=abs(P.z*1000.0), l=smoothstep(0.30,0.05,z)*smoothstep(0.55,0.25,abs(N.z)); s.height+=0.000016*h+0.00005*l; s.rough=sat(s.rough+0.05*(1.0-h)+0.06*o-0.12*EDGE); s.color*=(1.0+0.07*o+0.05*h-0.06*l)*(1.0+0.6*EDGE);',
        {},
        { label: 'Textura do molde' },
      )
      .layer('cavitycolor', { color: '#08080a', amount: 0.38 })
      .layer('scratch', { amount: 0.05 + this.wear * 0.16, scale: 1.6, depth: 0.2 })
      .layer('smudge', { amount: 0.12 + this.wear * 0.25 })
      .name('Polímero');
  }
  /** plástico fumê de carregador: deixa ver os cartuchos por dentro */
  smoked(color = '#4a3a22', opacity = 0.5): Mat {
    return mat('plastic', { color, rough: 0.24, grain: 0.1 })
      .glsl(
        'float f=1.0-abs(N.z); s.alpha=mix($op,min(1.0,$op+0.4),smoothstep(0.25,0.85,f)); s.color*=0.92+0.16*fbm(P*30.0,3);',
        { op: opacity },
        { label: 'Fumê' },
      )
      .layer('scratch', { amount: 0.05 + this.wear * 0.2, scale: 2, depth: 0.15 })
      .phys({ alpha: 'blend' })
      .name('Plástico fumê');
  }
  /**
   * Zequim, granulado ou estrias dentro de um contorno [x, y] em milímetros, nas duas laterais.
   * kind: 'checker' (losangos), 'stipple' (pontilhado), 'lines' (frisos em pé) ou 'bars' (frisos deitados)
   */
  grip(
    m: Mat,
    kind: 'checker' | 'stipple' | 'lines' | 'bars',
    poly: V2[],
    o: { pitch?: number; depth?: number; border?: boolean; angle?: number; side?: Side } = {},
  ): Mat {
    const V = poly.map(([x, y]) => `vec2(${x.toFixed(2)},${y.toFixed(2)})`).join(','),
      n = poly.length,
      p = (o.pitch ?? (kind === 'stipple' ? 1.1 : kind === 'checker' ? 1.15 : 2.6)).toFixed(3),
      an = ((o.angle ?? (kind === 'checker' ? 33 : 0)) * Math.PI) / 180,
      dp = ((o.depth ?? (kind === 'checker' ? 0.42 : kind === 'stipple' ? 0.25 : 0.7)) * 0.001).toFixed(6),
      pat =
        kind === 'checker'
          ? `float u=(q.x*${Math.sin(an).toFixed(4)}+q.y*${Math.cos(an).toFixed(4)})/${p}, v=(q.x*${Math.sin(an).toFixed(4)}-q.y*${Math.cos(an).toFixed(4)})/${p}; float h=min(1.0-abs(fract(u)-0.5)*2.0,1.0-abs(fract(v)-0.5)*2.0); h=smoothstep(0.0,0.9,h);`
          : kind === 'stipple'
            ? `vec4 c=cells(vec3(q/${p},P.z*300.0)); float h=smoothstep(0.62,0.12,c.x);`
            : `float u=(${kind === 'lines' ? `q.x*${Math.cos(an).toFixed(4)}+q.y*${Math.sin(an).toFixed(4)}` : `q.y*${Math.cos(an).toFixed(4)}+q.x*${Math.sin(an).toFixed(4)}`})/${p}; float h=smoothstep(0.12,0.40,abs(fract(u)-0.5)*2.0);`,
      bd =
        o.border === false
          ? ''
          : ` float br=in1?smoothstep(0.25,0.55,dd)*smoothstep(1.25,0.95,dd):0.0; s.height-=br*${dp}*0.9; s.color*=1.0-0.45*br;`;
    return m.glsl(
      `vec2 q=P.xy*1000.0; const int K=${n}; vec2 V[K]=vec2[K](${V}); bool in1=false; float dd=1e6; for(int i=0,j=K-1;i<K;j=i++){ vec2 a=V[i], b=V[j]; if((a.y>q.y)!=(b.y>q.y)&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x) in1=!in1; vec2 e=b-a, w=q-a; dd=min(dd,length(w-e*clamp(dot(w,e)/max(dot(e,e),1e-6),0.0,1.0))); } float k=(in1?smoothstep(${o.border === false ? '0.0,0.4' : '1.1,1.5'},dd):0.0)*smoothstep(0.25,0.45,abs(N.z))${o.side ? `*step(0.0,N.z*${o.side}.0)` : ''}; ${pat} s.height+=k*${dp}*h; s.color*=1.0+k*(0.42*h-0.34); s.rough=mix(s.rough,sat(s.rough+0.16*(1.0-h)),k);${bd}`,
      {},
      { label: { checker: 'Zequim', stipple: 'Granulado', lines: 'Frisos', bars: 'Frisos' }[kind] },
    );
  }
  /** estrias em volta do eixo X (botões, freios, canos): recartilha cruzada entre x0 e x1 */
  knurl(m: Mat, x0: number, x1: number, r: number, o: { y?: number; z?: number; pitch?: number } = {}): Mat {
    const p = o.pitch ?? 1.1;
    return m.glsl(
      `vec3 q=P*1000.0; float a=atan(q.z-(${(o.z ?? 0).toFixed(2)}),q.y-(${(o.y ?? 0).toFixed(2)}))*${r.toFixed(2)}, u=(a+q.x)/${p.toFixed(2)}, v=(a-q.x)/${p.toFixed(2)}; float h=min(1.0-abs(fract(u)-0.5)*2.0,1.0-abs(fract(v)-0.5)*2.0), k=smoothstep(${x0.toFixed(2)},${(x0 + 0.4).toFixed(2)},q.x)*smoothstep(${x1.toFixed(2)},${(x1 - 0.4).toFixed(2)},q.x)*smoothstep(0.7,0.4,abs(N.x)); s.height+=k*0.00035*h; s.color*=1.0+k*(0.5*h-0.35);`,
      {},
      { label: 'Recartilha' },
    );
  }
  /**
   * Marcas redondas na lateral: [x, y, raio, lado, tipo]. Tipo 0 = rebite embutido (só o contorno aparece),
   * 1 = rebite martelado com quatro puncionadas, 2 = ponto de solda (um amassado raso). Uma camada só, sem gastar geometria nem decalques.
   */
  spots(m: Mat, list: [number, number, number, Side, (0 | 1 | 2)?][]): Mat {
    const n = list.length;
    if (!n) return m;
    const f = (v: number) => v.toFixed(2),
      V = list.map(([x, y, r, s, k]) => `vec4(${f(x)},${f(y)},${f(r)},${f(s * (1 + (k ?? 0)))})`).join(',');
    return m.glsl(
      `vec2 q=P.xy*1000.0; vec4 V[${n}]=vec4[${n}](${V}); for(int i=0;i<${n};i++){ vec4 c=V[i]; if(c.w*N.z<0.3||c.w*P.z<0.0) continue; vec2 e=q-c.xy; float d=length(e); if(d>c.z*1.8) continue; if(abs(c.w)>2.5){ float b=smoothstep(c.z,c.z*0.15,d); s.height-=0.00022*b; s.color*=1.0-0.10*b; s.rough=sat(s.rough+0.08*smoothstep(0.5,0.0,abs(d-c.z*0.9))); continue; } float ring=smoothstep(0.42,0.10,abs(d-c.z)); s.height-=0.00010*ring; s.color*=1.0-0.42*ring; float inn=smoothstep(c.z,c.z-0.5,d); s.rough=sat(s.rough+0.05*inn); if(abs(c.w)>1.5){ vec2 g=abs(vec2(e.x+e.y,e.x-e.y))*0.7071; float dm=min(length(g-vec2(c.z*0.72,0.0)),length(g-vec2(0.0,c.z*0.72))); float h=smoothstep(c.z*0.42,0.0,dm); s.height-=0.00022*h; s.color*=1.0-0.3*h; } }`,
      {},
      { label: 'Rebites embutidos' },
    );
  }
  /** interior de uma caixa oca (milímetros, hw = meia largura): fosfato escuro e sujo de pólvora, sem o desgaste de fora */
  hollow(m: Mat, x0: number, x1: number, y0: number, y1: number, hw: number): Mat {
    return m.glsl(
      'vec3 q=P*1000.0; float k=smoothstep(0.0,0.5,min(min(q.x-$x0,$x1-q.x),min(min(q.y-$y0,$y1-q.y),$hw-abs(q.z)))); s.color=mix(s.color,vec3(0.012,0.012,0.013)*(1.0+0.5*fbm(P*300.0,3)),k); s.rough=mix(s.rough,0.72,k); s.metal=mix(s.metal,0.35,k);',
      { x0, x1, y0, y1, hw },
      { label: 'Interior escuro' },
    );
  }
  /** gravação na lateral: texto com `w` milímetros de largura, centrado em (x, y) na face z */
  mark(
    m: Mat,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    o: { font?: string; fill?: string; rot?: number; depth?: number } = {},
  ): Mat {
    const s = Math.sign(z) || 1,
      a = ((o.rot ?? 0) * Math.PI) / 180;
    return m.decal({
      text,
      font: (o.font ?? 'mono') as any,
      at: [x * mm, y * mm, z * mm],
      normal: [0, 0, s],
      up: [-Math.sin(a) * s, Math.cos(a), 0] as V3,
      size: w * mm,
      depth: (o.depth ?? 3) * mm,
      color: o.fill ?? '#08090a',
      rough: o.fill ? 0.6 : 0.8,
      metal: o.fill ? 0 : 0.3,
      height: -0.00012,
    } as any);
  }
  /**
   * Gravação da nossa marca, com modelo, calibre e número de série, num decalque só. w é a largura em milímetros.
   * look: 'placa' (emblema e três linhas), 'linha' (tudo numa linha), 'nome' (emblema e nome) ou 'emblema'.
   */
  brand(
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    o: BrandText & { fill?: string; rot?: number; depth?: number; normal?: V3; up?: V3 } = {},
  ): Mat {
    const s = Math.sign(z) || 1,
      a = ((o.rot ?? 0) * Math.PI) / 180;
    return m.decal(
      {
        shape: brandShape(o),
        at: [x * mm, y * mm, z * mm],
        normal: o.normal ?? [0, 0, s],
        up: o.up ?? ([-Math.sin(a) * s, Math.cos(a), 0] as V3),
        size: [w * mm, (w * mm) / brandAspect(o)],
        depth: (o.depth ?? 3) * mm,
        color: o.fill ?? '#0a0b0c',
        rough: o.fill ? 0.55 : 0.8,
        metal: o.fill ? 0 : 0.3,
        height: -0.00014,
      } as any,
      `Marca ${[o.model, o.serial].filter(Boolean).join(' ')}`.trim(),
    );
  }
}
