/**
 * Munição e carregadores de chapa: medidas reais de cada calibre (milímetros, raio do culote, da base, da boca e da bala),
 * o carregador com lábios de alimentação e a desmontagem de campo, para as receitas de arma não repetirem isso.
 */
import { type V2, clamp } from '../kernel/math.ts';
import { type Mesh, join } from '../kernel/mesh.ts';
import type { Mat } from '../material/spec.ts';
import type { Gun, Move, Rel } from './gun.ts';

export interface Cal {
  /** raio da aba e da base */ r: number;
  b: number;
  /** comprimento do estojo */ l: number;
  /** ombro: começo, fim e raio da boca (estojo garrafinha) */ s?: [number, number, number];
  /** raio da bala, comprimento total e forma */ p: number;
  o: number;
  f?: 'redonda' | 'oca' | 'ponta' | 'chata' | 'embutida';
  /** aba saliente de revólver ou de fuzil antigo, com espessura */ aba?: number;
  /** cinta reforçada do .338 */ cinta?: boolean;
}
export const CALIBRES = {
  '9x19': { r: 4.96, b: 4.95, l: 19.15, p: 4.51, o: 29.7 },
  '9x17': { r: 4.75, b: 4.75, l: 17.3, p: 4.51, o: 25 },
  '7.65x17': { r: 4.55, b: 4.28, l: 17.2, p: 3.96, o: 25, aba: 1.1 },
  '9x18': { r: 5, b: 5, l: 18.1, p: 4.63, o: 25 },
  '.45 ACP': { r: 6.09, b: 6.04, l: 22.8, p: 5.74, o: 32.4 },
  '.50 AE': { r: 6.53, b: 6.9, l: 33, p: 6.35, o: 40.9, f: 'oca' },
  '5.7x28': { r: 3.96, b: 3.98, l: 28.9, s: [22.3, 24, 3.17], p: 2.85, o: 40.5, f: 'ponta' },
  '7.63x25': { r: 4.98, b: 4.93, l: 25.1, s: [18.6, 20.6, 4.2], p: 3.92, o: 34.8 },
  '.357': { r: 5.59, b: 4.81, l: 32.8, p: 4.54, o: 40, f: 'oca', aba: 1.5 },
  '.44': { r: 6.53, b: 5.8, l: 32.6, p: 5.49, o: 41, f: 'chata', aba: 1.5 },
  '.45 LC': { r: 6.5, b: 6.1, l: 32.6, p: 5.77, o: 40.6, f: 'chata', aba: 1.5 },
  '7.62x38': { r: 4.92, b: 4.25, l: 38.9, s: [30, 38, 3.75], p: 3.75, o: 38.9, f: 'embutida', aba: 1.3 },
  '5.45x39': { r: 5, b: 5.02, l: 39.8, s: [30.9, 32.9, 3.15], p: 2.8, o: 57, f: 'ponta' },
  '5.56x45': { r: 4.8, b: 4.78, l: 44.7, s: [36.5, 39.6, 3.2], p: 2.85, o: 57.4, f: 'ponta' },
  '7.62x39': { r: 5.68, b: 5.67, l: 38.7, s: [30.5, 33.9, 4.3], p: 3.96, o: 56, f: 'ponta' },
  '7.92x33': { r: 5.95, b: 5.95, l: 33, s: [24, 28, 4.5], p: 4.1, o: 48, f: 'ponta' },
  '7.62x51': { r: 6, b: 5.98, l: 51.2, s: [39.6, 43.9, 4.35], p: 3.92, o: 71.1, f: 'ponta' },
  '7.92x57': { r: 5.98, b: 5.96, l: 57, s: [46.4, 49, 4.55], p: 4.18, o: 82, f: 'ponta' },
  '7.62x54R': { r: 7.2, b: 6.2, l: 53.7, s: [40, 44.5, 4.3], p: 3.96, o: 77.2, f: 'ponta', aba: 1.6 },
  '.30-06': { r: 6, b: 5.98, l: 63.3, s: [49.5, 53.6, 4.35], p: 3.92, o: 84.8, f: 'ponta' },
  '.408': { r: 8.13, b: 8.1, l: 77.2, s: [59, 64, 5.6], p: 5.18, o: 115.5, f: 'ponta' },
  '12,7x99': { r: 10.2, b: 10.2, l: 99.3, s: [76.4, 82, 7.1], p: 6.49, o: 138.4, f: 'ponta' },
} satisfies Record<string, Cal>;
export type Calibre = keyof typeof CALIBRES;
export const calibre = (k: Calibre): Cal => {
  const c = CALIBRES[k] as Cal | undefined;
  if (!c) throw new Error(`calibre "${k}" não existe. Use: ${Object.keys(CALIBRES).join(', ')}.`);
  return c;
};
/** cartucho deitado em x, com o culote em x = 0 no centro da base; giro em graus levanta a ponta */
export function cartucho(g: Gun, k: Calibre, x: number, y: number, z = 0, giro = 0, seg = 28): { shell: Mesh; bullet: Mesh } {
  const c = calibre(k),
    a = c.aba ?? 0,
    e = Math.min(1.3, c.b * 0.22),
    nk = c.s?.[2] ?? c.b * 0.975,
    pe: V2[] = a
      ? [
          [0, c.r - 0.25],
          [0.25, c.r],
          [a - 0.2, c.r],
          [a, c.b],
        ]
      : [
          [0, c.r - 0.35],
          [0.4, c.r],
          [e, c.r],
          [e + 0.15, c.b - 0.75],
          [e * 2, c.b - 0.75],
          [e * 2.6, c.b],
        ],
    meio: V2[] = c.s
      ? [
          [c.s[0], c.b * 0.955],
          [c.s[1], nk],
        ]
      : [],
    // culote: a espoleta é um disco com um sulco em volta, por isso a base começa no centro com um rebaixo
    esp = Math.min(c.b * 0.52, 2.67),
    shell = g.turn(
      [
        [0.12, 0.01],
        [0.12, esp - 0.12],
        [0.32, esp - 0.06],
        [0.32, esp + 0.06],
        [0, esp + 0.14],
        ...pe,
        ...meio,
        [c.l - 0.35, nk],
        [c.l, nk - 0.2],
        ...(c.f === 'embutida'
          ? ([
              [c.l - 0.3, nk - 0.6],
              [c.l - 5, nk - 0.6],
              [c.l - 5.1, 0.01],
            ] as V2[])
          : ([
              [c.l - 0.1, c.p - 0.02],
              [c.l - 2, c.p - 0.05],
              [c.l - 2.1, 0.01],
            ] as V2[])),
      ],
      { seg },
    ),
    L = c.o - c.l,
    q = (t: number, r: number): V2 => [c.l + L * t, c.p * r],
    bico: V2[] = {
      redonda: [q(0.25, 1), q(0.45, 0.96), q(0.66, 0.84), q(0.83, 0.62), q(0.94, 0.36), q(1, 0.01)],
      oca: [q(0.3, 1), q(0.55, 0.93), q(0.8, 0.78), q(0.98, 0.6), q(1, 0.5), q(0.94, 0.42), q(0.55, 0.2), q(0.54, 0.01)],
      chata: [q(0.35, 1), q(0.6, 0.94), q(0.85, 0.82), q(0.98, 0.7), q(1, 0.62), q(1, 0.01)],
      ponta: [q(0.12, 1), q(0.34, 0.95), q(0.56, 0.8), q(0.76, 0.55), q(0.92, 0.26), q(0.99, 0.12), q(1, 0.01)],
      embutida: [
        [c.l - 1.6, c.p - 0.62],
        [c.l - 1.2, c.p * 0.55],
        [c.l - 1.1, 0.01],
      ] as V2[],
    }[c.f ?? 'redonda'],
    bullet = g.turn([[c.l - (c.f === 'embutida' ? 4.8 : 1.6), c.p - (c.f === 'embutida' ? 0.62 : 0.06)], ...bico], { seg }),
    T = (m: Mesh) => m.rotate(0, 0, giro).move(x, y, z);
  return { shell: T(shell), bullet: T(bullet) };
}

export interface PenteOpts {
  /** centro do tubo na linha da base do punho */ x: number;
  y: number;
  /** inclinação do punho em graus: positivo joga a base para trás */ lean?: number;
  /** frente a trás e largura do tubo */ d: number;
  w: number;
  /** do ponto (x, y) até o alto dos lábios e até o fundo do tubo */ up: number;
  down?: number;
  cal: Calibre;
  /** quantos cartuchos aparecem */ n?: number;
  /** cartuchos em zigue-zague; wt = largura do funil no alto */ duplo?: boolean;
  wt?: number;
  /** furos de contagem: [altura, posição de trás para a frente] a partir de (x, y) */ furos?: V2[];
  furo?: number;
  /** base: pontos [x, y] do perfil no referencial do tubo, largura e folga */ base?: V2[];
  bw?: number;
  look?: Mat;
  baseLook?: Mat;
  /** nervuras estampadas em pé nas laterais: posição de trás para a frente */ frisos?: number[];
  /** giro extra do cartucho em relação ao cano */ bico?: number;
  /** a base fica reta em relação ao cano, e não ao tubo */ reta?: boolean;
  seg?: number;
  /** peças já criadas que andam com o carregador */ junto?: string[];
}
/**
 * Carregador de pistola ou submetralhadora: tubo de chapa oco, lábios dobrados, transportador, cartuchos no calibre certo e base.
 * Cria as peças e o eixo_carregador. Devolve o caminho de saída para clips() e takedown().
 */
export function pente(g: Gun, o: PenteOpts) {
  const c = calibre(o.cal),
    a = o.lean ?? 0,
    sn = Math.sin((a * Math.PI) / 180),
    cn = Math.cos((a * Math.PI) / 180),
    T = (m: Mesh) => m.rotate(0, 0, -a).move(o.x, o.y, 0),
    h = o.w / 2,
    ht = (o.duplo ? (o.wt ?? c.b * 2 + 2.4) : o.w) / 2,
    ch = 0.85,
    lo = -(o.down ?? 0),
    U = o.up,
    // seção [z, y]: funil quando os cartuchos são duplos e, no alto, os lábios dobrados para dentro
    sec = (k: number, t: number): V2[] => [
      [-(h - k), lo - 4 * t],
      [h - k, lo - 4 * t],
      [h - k, o.duplo ? U - c.b * 4.2 : U - c.b * 0.9],
      [ht - k, U - c.b * 0.9],
      [ht - k - c.b * 0.42, U - k * 0.9],
      [-(ht - k - c.b * 0.42), U - k * 0.9],
      [-(ht - k), U - c.b * 0.9],
      [-(h - k), o.duplo ? U - c.b * 4.2 : U - c.b * 0.9],
    ],
    d = o.d / 2;
  const f0 = o.reta ? d * Math.abs(Math.tan((a * Math.PI) / 180)) + 4 : 0;
  let tubo = g
    .bar(
      sec(0, 0).map(([z, y]) => [z, y === lo ? lo - f0 : y] as V2),
      -d,
      d,
      { b: 0 },
    )
    .intersect(g.box(-d, d, lo - f0 - 1, U + 1, o.w, { r: Math.min(2.6, h * 0.35) }));
  // por dentro, a fenda entre os lábios e a frente aberta por onde o cartucho sai
  const corte = [
    g.bar(
      sec(ch, 1).map(([z, y]) => [z, y === lo - 4 ? lo - f0 - 4 : y] as V2),
      -d + ch,
      d - ch,
      { b: 0 },
    ),
    g.box(-d + ch * 2.4, d + 2, U - c.b * 1.2, U + 4, (ht - ch - c.b * 0.42) * 2),
    g.plate(
      [
        [-d + c.o * 0.36, U + 3],
        [-d + c.o * 0.47, U - c.b * 0.95],
        [d - 1.4, U - c.b * 1.25],
        [d + 3, U - c.b * 1.25],
        [d + 3, U + 3],
      ],
      o.w + 4,
      { b: 0 },
    ),
    g.box(-d - 2, -d + 4, U - 2.2, U + 3, c.b * 1.1),
  ];
  // base reta em relação ao cano: o fundo do tubo é cortado na mesma linha
  if (o.reta)
    corte.push(
      g
        .box(-o.d * 2, o.d * 2, -60, 0, o.w * 2)
        .rotate(0, 0, a)
        .move(0, lo - 0.6, 0),
    );
  for (const [v, u] of o.furos ?? []) corte.push(g.pin(-d + u * o.d, v, o.furo ?? 2, o.w + 4));
  tubo = tubo.subtract(...corte);
  const fr: Mesh[] = [];
  for (const u of o.frisos ?? [])
    fr.push(g.both((s) => g.box(-d + u * o.d - 1.3, -d + u * o.d + 1.3, lo + 9, U - c.b * 4.8, 1.2, { z: s * (h - 0.25), r: 0.5 })));
  g.part('Carregador', T(join([tubo, ...fr])), o.look ?? g.metal());
  const base: V2[] = o.base ?? [
      [-d - 1.4, lo + 0.2],
      [d + 1.8, lo + 0.2],
      [d + 1.8, lo - 1.8],
      [-d - 1.4, lo - 1.8],
    ],
    fundo = g.plate(base, o.bw ?? o.w + 1.4, { r: 0.5, b: 0.45 });
  g.part('Base do carregador', T(o.reta ? fundo.move(0, -lo, 0).rotate(0, 0, a).move(0, lo, 0) : fundo), o.baseLook ?? o.look ?? g.metal());
  // cartuchos: ficam paralelos ao cano, só com o bico um pouco para cima; o tubo é que é inclinado
  const giro = a - (o.bico ?? 0) * -1,
    n = o.n ?? 3,
    rr = c.b,
    passo = o.duplo ? rr * 1.72 : (rr * 2.02) / Math.cos((clamp(giro, -40, 40) * Math.PI) / 180),
    zz = o.duplo ? Math.max(0, h - ch - rr - 0.1) : 0,
    S: Mesh[] = [],
    B: Mesh[] = [],
    cg = Math.cos((giro * Math.PI) / 180),
    sg = Math.sin((giro * Math.PI) / 180);
  let y0 = U - rr * 1.02;
  for (let i = 0; i < n; i++) {
    const z = i === 0 ? 0 : zz * (i % 2 ? 1 : -1),
      xc = 0,
      { shell, bullet } = cartucho(g, o.cal, xc - (c.o / 2) * cg, y0 - (c.o / 2) * sg, z, giro, o.seg ?? 22);
    S.push(T(shell));
    B.push(T(bullet));
    y0 -= i === 0 && o.duplo ? rr * 1.5 : passo;
  }
  g.part('Estojos no carregador', S, g.brass());
  g.part('Balas no carregador', B, g.copper());
  const nomes = ['Carregador', 'Base do carregador', 'Estojos no carregador', 'Balas no carregador', ...(o.junto ?? [])];
  // transportador e mola, à vista pelos furos e pela boca
  if (y0 - rr > lo + 6) {
    g.part(
      'Transportador',
      T(
        g.plate(
          [
            [-d + 1.2, y0 + rr * 0.2],
            [d - 1.4, y0 + rr * 0.2 + (o.d - 2.6) * Math.tan((giro * Math.PI) / 180) * 0.55],
            [d - 1.4, y0 - rr * 1.5],
            [-d + 1.2, y0 - rr * 1.5],
          ],
          (h - ch) * 2 - 0.3,
          { r: 0.6, b: 0.4 },
        ),
      ),
      g.steel('#6f7376', 0.4),
    );
    nomes.push('Transportador');
  }
  g.joint('eixo_carregador', o.x, o.y, 0, nomes);
  const sai = (m: number, x = 0): Rel => ({ x: -m * sn + x, y: -m * cn });
  return { sai, T, out: [sai(20), sai(80), { ...sai(165), rz: -7 }, { ...sai(330), rz: -28 }] as Rel[], seat: sai(5) };
}

export interface DesmontaOpts {
  /** até onde o conjunto de cima anda para a frente antes de levantar */ frente: number;
  travel: number;
  /** carregador fora */ sai?: Rel;
  /** eixos do conjunto: ferrolho, cano e mola */ ferrolho?: string;
  cano?: string | null;
  mola?: string | string[] | null;
  /** movimento da alavanca ou pino de desmontagem: sai antes e volta no fim */ trava?: { joint: string; fora: Rel };
  /** cano com o conjunto recuado */ com?: Rel;
  extra?: Record<string, Move[]>;
}
/** desmontagem de campo de pistola: carregador, câmara vazia, trava, conjunto para a frente, cano e mola separados e tudo de volta */
export function desmonta(g: Gun, o: DesmontaOpts): void {
  const F = o.frente,
    f = o.ferrolho ?? 'eixo_ferrolho',
    c = o.cano === undefined ? 'eixo_cano' : o.cano,
    m = o.mola === undefined ? 'eixo_mola' : o.mola,
    z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
    T: Record<string, Move[]> = {
      [f]: [
        [0.75, { x: 0, y: 0 }],
        [0.95, { x: -o.travel, y: 0 }],
        [1, { x: -o.travel, y: 0 }],
        [1.1, { x: 0, y: 0 }],
        [2.1, { x: 0, y: 0 }],
        [2.8, { x: F, y: 0 }],
        [3.1, { x: F, y: 44 }],
        [3.7, { x: F, y: 44 }],
        [3.95, { x: F, y: 0 }],
        [4.5, { x: 0, y: 0 }],
      ],
      eixo_capsula: [
        [0.8, z],
        [0.88, { ...z, x: -26, y: 1 }],
        [0.95, { ...z, x: -32, y: 24, z: 26, rx: 60 }],
        [1.5, { ...z, x: -80, y: -380, z: 260, rx: 420 }],
        [4.8, { ...z, x: -80, y: -380, z: 260, rx: 420 }],
        [4.81, z],
      ],
    };
  if (o.sai)
    T.eixo_carregador = [
      [0, { x: 0, y: 0 }],
      [0.6, o.sai],
      [4.7, o.sai],
      [5.2, { x: 0, y: 0 }],
    ];
  if (o.trava) {
    const q = Object.fromEntries(Object.keys(o.trava.fora).map((k) => [k, 0])) as Rel;
    T[o.trava.joint] = [
      [1.5, q],
      [1.95, o.trava.fora],
      [4.55, o.trava.fora],
      [4.85, q],
    ];
  }
  const b = { ...z, ...(o.com ?? {}) };
  if (c)
    T[c] = [
      [0.75, z],
      [0.8, b],
      [1.06, b],
      [1.1, z],
      [2.1, z],
      [2.8, { ...z, x: F }],
      [3.95, { ...z, x: F }],
      [4.5, z],
    ];
  for (const k of m ? [m].flat() : [])
    T[k] = [
      [2.1, { x: 0, y: 0 }],
      [2.8, { x: F, y: 0 }],
      [3.1, { x: F, y: -34 }],
      [3.7, { x: F, y: -34 }],
      [3.95, { x: F, y: 0 }],
      [4.5, { x: 0, y: 0 }],
    ];
  g.anim(
    'Desmontar',
    {
      cues: [
        [0.2, 'carregador_solta'],
        [0.85, 'ferrolho_abre'],
        [1.1, 'ferrolho_fecha'],
        [4.5, 'ferrolho_fecha'],
        [5.15, 'carregador_encaixa'],
      ],
    },
    { ...T, ...(o.extra ?? {}) },
  );
}

/** cartucho calibre 12 com a base em x: lata de latão e corpo de plástico com a boca em estrela; usado = aberto e vazio. comp = comprimento em mm */
export function cartucho12(g: Gun, x: number, y = 0, z = 0, o: { usado?: boolean; comp?: number; seg?: number } = {}) {
  const S = o.seg ?? 40,
    L = o.comp ?? 58.4,
    lata = g
      .turn(
        [
          [0, 9.6],
          [0.4, 11],
          [1.6, 11.1],
          [1.8, 10.35],
          [2.6, 10.3],
          [15.6, 10.3],
          [16, 10.05],
        ],
        { seg: S },
      )
      .subtract(
        g.turn(
          [
            [-1, 3.1],
            [0.4, 3.1],
          ],
          { seg: 24 },
        ),
      )
      .union(
        g.turn(
          [
            [0.2, 2.7],
            [4, 2.7],
          ],
          { seg: 24 },
        ),
      );
  const corpo = o.usado
    ? g.turn(
        [
          [14, 10.02],
          [L + 8, 10.1],
          [L + 11, 10.4],
        ],
        { seg: S, bore: 9.1 },
      )
    : g
        .turn(
          [
            [14, 10.02],
            [L - 2.8, 10.02],
            [L - 0.8, 9.4],
            [L, 8],
            [L - 1, 5.6],
            [L - 2.6, 0.4],
          ],
          { seg: S },
        )
        .subtract(...[0, 60, 120].map((a) => g.box(L - 3, L + 2, -0.25, 0.25, 18).rotate(a, 0, 0)));
  return { base: lata.move(x, y, z), corpo: corpo.move(x, y, z) };
}
