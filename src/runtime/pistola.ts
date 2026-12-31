/**
 * Miolo de pistola de ferrolho corrediço, para as receitas: o conjunto de cima oco (ferrolho, face, cano com bloco, guia e molas),
 * a armação escavada (canal da mola, poço do carregador, trilhos) e os eixos com as animações. A forma de fora vem da receita.
 */
import type { V2 } from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';
import type { Sdf } from '../kernel/sdf.ts';
import type { Mat } from '../material/spec.ts';
import type { Gun, Move, Pts, Rel } from './gun.ts';
import { type Calibre, calibre } from './municao.ts';

export interface TopoOpts {
  /** seção [z, y] do ferrolho e onde ele começa (atrás) e termina (na frente) */ sec: Pts;
  x0: number;
  x1?: number;
  b?: number;
  cal: Calibre;
  /** x da face onde o culote encosta */ face: number;
  /** janela: até onde vai para a frente, altura do fundo do lado direito, até que z ela passa no teto e a altura do rasgo do teto */
  janela: { x: number; y: number; z?: number; teto?: number; r?: number };
  /** cano: raio, folga, comprimento até a boca, coroa */ cano: { r: number; x?: number; look?: Mat; crown?: number };
  /** bloco da câmara: largura, topo, fundo e chanfro; redondo usa um torneado */ bloco: {
    w: number;
    top: number;
    base?: number;
    b?: number;
    redondo?: number;
    x?: number;
  };
  /** pé do cano (rampa e came): pontos [x, y] e espessura */ pe?: { p: V2[]; w: number };
  /** mola: altura do eixo, raio, começo; ponta da guia aparente na frente */ mola: {
    /** onde a metade de trás termina */ meio?: number;
    y: number;
    r: number;
    x: number;
    guia?: V2[] | false;
    look?: Mat;
    poli?: boolean;
  };
  /** largura de dentro e altura até onde o ferrolho é aberto por baixo */ dentro: {
    w: number;
    y: number;
    alto?: number;
    /** até onde a barriga é aberta na frente */ x?: number;
  };
  /** cortes e acréscimos de fora */ corta?: Mesh[];
  soma?: Mesh[];
  look: Mat;
  bevel?: number;
  /** ângulo a partir do qual uma quina ganha chanfro */ quina?: number;
}
/** cria Ferrolho, Face do ferrolho, Cano, Guia da mola, molas e Cápsula com os eixos do cano, das molas e da cápsula */
export function topo(g: Gun, o: TopoOpts): void {
  const c = calibre(o.cal),
    x1 = o.x1 ?? 0,
    F = o.face,
    J = o.janela,
    zl = J.z ?? -4,
    by = o.dentro.alto ?? o.bloco.top - 1.4,
    bx = o.bloco.x ?? J.x + 1.4,
    m = o.mola,
    base = o.bloco.base ?? -6;
  let f = g.bar(o.sec, o.x0, x1, { b: o.b ?? 0.5 });
  if (o.soma?.length) f = f.union(...o.soma);
  const alto = 60;
  f = f.subtract(
    // janela de ejeção: abre a lateral direita e o teto
    g.box(F, J.x, J.y, alto, 40, { z: 20 + 2, r: 0 }),
    g.plate(
      [
        [F, J.teto ?? 5],
        [J.x, J.teto ?? 5],
        [J.x, alto],
        [F, alto],
      ],
      80,
      { b: 0, z: 40 + zl },
    ),
    // túnel do cano e da mola
    g.turn(
      [
        [F - 2, o.cano.r + 0.75],
        [x1 - 14, o.cano.r + 0.75],
        [x1 - 13, o.cano.r + 0.35],
        [x1 + 4, o.cano.r + 0.35],
      ],
      { seg: 48 },
    ),
    g.turn(
      [
        [m.x - 4, m.r + 0.7],
        [x1 - 5, m.r + 0.7],
        // mola em volta do cano: a boca do ferrolho continua justa no cano
        ...((m.y
          ? [
              [x1 - 4.6, m.r - 0.2],
              [x1 + 4, m.r - 0.2],
            ]
          : []) as V2[]),
      ],
      { y: m.y, seg: 40 },
    ),
    // lugar do bloco e a barriga aberta por onde passa a armação
    g.box(F - 0.6, bx + 0.6, -40, by, o.bloco.w + 0.7),
    g.box(o.x0 - 4, F + 1, -40, -5.2, Math.min(13, o.dentro.w - 4)),
    g.box(o.x0 - 4, o.dentro.x ?? x1 - 9, -40, o.dentro.y, o.dentro.w),
    ...(o.corta ?? []),
  );
  g.part('Ferrolho', f.bevel({ width: o.bevel ?? 0.35, segments: 2, angle: o.quina ?? 32 }), o.look);
  const aco = g.steel('#878b8e', 0.28),
    esc = g.steel('#55585c', 0.4),
    hw = Math.min(o.dentro.w, o.bloco.w) - 0.4;
  g.part(
    'Face do ferrolho',
    [
      g.box(F - 4, F - 0.2, -c.b - 2.4, by - 0.2, hw),
      g.turn(
        [
          [F - 1, c.b + 1.1],
          [F + 1, c.b + 1.1],
        ],
        { bore: c.r + 0.15, seg: 36 },
      ),
      g.turn(
        [
          [F - 1, 1],
          [F - 0.05, 0.85],
        ],
        { seg: 16 },
      ),
    ],
    aco,
  );
  // cano com o bloco da câmara e o pé
  const X = o.cano.x ?? 1.2,
    k = o.bloco;
  let cano = g.barrel(
    [
      [bx - 6, o.cano.r],
      [X, o.cano.r],
    ],
    c.p * 2,
    { crown: o.cano.crown ?? 1.1 },
  );
  cano = cano.union(
    k.redondo
      ? g
          .turn(
            [
              [F + 0.4, k.redondo],
              [bx, k.redondo],
              [bx + 1.6, o.cano.r],
            ],
            { seg: 56 },
          )
          .union(g.box(F + 0.4, bx, 0, k.top, k.w, { r: k.b ?? 1 }))
      : g.box(F + 0.4, bx, base, k.top, k.w, { r: k.b ?? 0.8 }),
  );
  if (o.pe) cano = cano.union(g.plate(o.pe.p, o.pe.w, { r: 0.8, b: 0.4 }));
  const L = c.l,
    rc = c.s ? c.s[2] : c.b;
  cano = cano.subtract(
    g.turn(
      [
        [F - 1, c.b + 0.14],
        ...((c.s
          ? [
              [F + c.s[0], c.b * 0.955 + 0.1],
              [F + c.s[1], rc + 0.08],
            ]
          : []) as V2[]),
        [F + L + 0.6, rc + 0.05],
        [F + L + 1.2, c.p],
        [bx + 2, c.p],
      ],
      { seg: 40 },
    ),
  );
  g.part('Cano', cano, o.cano.look ?? g.soot(aco, X, 11, 0.5));
  // guia e mola em duas metades: a da frente entra na de trás quando o ferrolho recua
  const mid = m.meio ?? (m.x + x1 - 4) / 2;
  if (m.guia !== false)
    g.part(
      'Guia da mola',
      [
        g.turn(
          m.guia ?? [
            [m.x, m.r - 1.7],
            [x1 - 4.6, m.r - 1.7],
            [x1 - 4, m.r - 0.6],
            [x1 - 1.4, m.r - 0.6],
            [x1 - 0.8, m.r - 1.2],
          ],
          { y: m.y, seg: 28 },
        ),
        g.turn(
          [
            [m.x - 2.6, m.r + 0.4],
            [m.x, m.r + 0.4],
          ],
          { y: m.y, seg: 28 },
        ),
      ],
      m.look ?? esc,
    );
  const v = Math.max(5, Math.round((mid - m.x) / 3.2));
  g.part('Mola recuperadora', g.spring(m.x + 0.4, mid, m.y, m.r - 0.1, 0.5, v), aco);
  g.part('Mola da frente', g.spring(mid, x1 - 5, m.y, m.r - 0.1, 0.5, v), aco);
  g.part('Cápsula', g.cartridge(o.cal, F + 0.2, 0).shell, g.brass());
  g.joint('eixo_cano', x1 - 4, 0, 0, ['Cano']);
  g.joint('eixo_mola', m.x, m.y, 0, [...(m.guia === false ? [] : ['Guia da mola']), 'Mola recuperadora']);
  g.joint('eixo_mola_frente', mid, m.y, 0, ['Mola da frente']);
  g.joint('eixo_capsula', F + c.l / 2, 0, 0, ['Cápsula']);
}

export interface FundoOpts {
  res?: number;
  /** linha de cima da armação */ y: number;
  /** poço: centro na altura y0, inclinação, frente a trás e largura */ poco: { x: number; y: number; lean: number; d: number; w: number };
  /** canal da mola: de x0 a x1, largura e fundo */ canal: { x0: number; x1: number; w: number; y: number };
  /** caixa do gatilho e do cão */ caixa?: { x0: number; x1: number; w: number; y: number };
  /** rasgo do gatilho por baixo */ gatilho?: { x0: number; x1: number; w: number; y: number };
  /** trilhos que entram no ferrolho: de x0 a x1, meia largura e topo */ trilho?: {
    x0: number;
    x1: number;
    z: number;
    y: number;
    w?: number;
  };
  /** corte reto da sola do punho */ sola?: number;
  corta?: Mesh[];
  soma?: Mesh[];
  bevel?: number;
}
/** escultura da armação → malha escavada por dentro, com os trilhos */
export function fundo(g: Gun, s: Sdf, o: FundoOpts): Mesh {
  const p = o.poco,
    t = o.trilho,
    k = o.canal,
    q = o.caixa,
    j = o.gatilho;
  let a = g.sculpt(s, o.res ?? 0.75);
  a = a.subtract(
    g.box(-400, 200, o.y, o.y + 90, 80),
    g.box(k.x0, k.x1, k.y, o.y + 5, k.w, { r: 0.6 }),
    ...(q ? [g.box(q.x0, q.x1, q.y, o.y + 5, q.w, { r: 0.6 })] : []),
    ...(j ? [g.box(j.x0, j.x1, j.y, o.y + 5, j.w, { r: 0.6 })] : []),
    g
      .box(-p.d / 2, p.d / 2, -160, 90, p.w, { r: 1.6 })
      .rotate(0, 0, -p.lean)
      .move(p.x, p.y, 0),
    ...(o.sola !== undefined ? [g.box(-400, 200, o.sola - 60, o.sola, 90)] : []),
    ...(o.corta ?? []),
  );
  const L = [...(t ? [g.both((z) => g.box(t.x0, t.x1, o.y - 3, t.y, t.w ?? 1.9, { z: z * t.z, r: 0.3 }))] : []), ...(o.soma ?? [])];
  if (L.length) a = a.union(...L);
  return o.bevel === 0 ? a : a.bevel({ width: o.bevel ?? 0.25, segments: 2, angle: 42 });
}

type Eixo = { n: string[]; x: number; y: number };
export interface MiolosOpts {
  /** peças que andam com o ferrolho */ ferrolho: string[];
  travel: number;
  mag: { out: Rel[]; seat: Rel; sai: (d: number, x?: number) => Rel };
  /** movimento do cano no fim do curso */ cano?: Rel;
  gatilho: Eixo & { pull: Rel };
  cao?: Eixo & { rz: number };
  retem: Eixo & { press: Rel };
  retemFerrolho?: Eixo & { rz?: number };
  trava?: Eixo & { stops: Rel[]; fire?: Rel };
  /** peça de desmontar: quando é o próprio retém do ferrolho, usa o eixo dele */ desmonta?:
    (Eixo & { fora: Rel }) | { joint: string; fora: Rel };
  frente: number;
  kick?: number;
  rate?: number;
  auto?: boolean;
  boca?: number;
  mira: V2;
  mao: V2;
  mao2?: V2;
  ejecao: number;
  trilho?: V2;
  extra?: Record<string, Move[]>;
  /** pistola de puro recuo, com o cano fixo na armação */ fixo?: boolean;
}
/** eixos, soquetes, clipes e desmontagem de uma pistola montada com topo() */
export function miolo(g: Gun, o: MiolosOpts): void {
  const J = (n: string, e: Eixo) => g.joint(n, e.x, e.y, 0, e.n);
  g.joint('eixo_ferrolho', -100, 0, 0, o.ferrolho);
  J('eixo_gatilho', o.gatilho);
  if (o.cao) J('eixo_cao', o.cao);
  J('eixo_retem', o.retem);
  if (o.retemFerrolho) J('eixo_retem_ferrolho', o.retemFerrolho);
  if (o.trava) J('eixo_trava', o.trava);
  let des: { joint: string; fora: Rel } | undefined;
  if (o.desmonta) {
    if ('joint' in o.desmonta) des = o.desmonta;
    else {
      J('eixo_desmontagem', o.desmonta);
      des = { joint: 'eixo_desmontagem', fora: o.desmonta.fora };
    }
  }
  g.socket('soquete_boca', o.boca ?? 1.4, 0);
  g.socket('soquete_ejecao', o.ejecao, 6, 12);
  g.socket('soquete_mira', ...o.mira);
  if (o.trilho) g.socket('soquete_trilho', ...o.trilho);
  g.socket('soquete_mao_direita', ...o.mao);
  g.socket('soquete_mao_esquerda', ...(o.mao2 ?? ([o.mao[0] + 20, o.mao[1] - 4] as V2)));
  const com = o.cano ?? { x: -4, y: -1.2, rz: 1.6 };
  g.clips({
    mag: { joint: 'eixo_carregador', out: o.mag.out, seat: o.mag.seat },
    bolt: {
      joint: 'eixo_ferrolho',
      travel: o.travel,
      over: 2,
      lock: true,
      with: {
        ...(o.fixo ? {} : { eixo_cano: com }),
        ...(o.cao ? { eixo_cao: { rz: o.cao.rz } } : {}),
        eixo_mola_frente: { x: -o.travel * 0.92 },
      },
      held: o.retemFerrolho ? { eixo_retem_ferrolho: { rz: o.retemFerrolho.rz ?? -5 } } : undefined,
    },
    trigger: { joint: 'eixo_gatilho', pull: o.gatilho.pull },
    latch: { joint: 'eixo_retem', press: o.retem.press },
    select: o.trava ? { joint: 'eixo_trava', fire: o.trava.fire, stops: o.trava.stops } : undefined,
    shell: { joint: 'eixo_capsula', at: { x: -4, y: 4, z: 6 }, speed: [-0.5, 1.8, 2.1] },
    rate: o.rate ?? 900,
    auto: o.auto,
    kick: o.kick ?? 1.6,
    tilt: { rx: -28, rz: 14 },
  });
  g.takedown({
    frente: o.frente,
    travel: o.travel,
    sai: o.mag.sai(190),
    trava: des,
    com,
    cano: o.fixo ? null : 'eixo_cano',
    mola: o.fixo ? 'eixo_mola_frente' : ['eixo_mola', 'eixo_mola_frente'],
    extra: o.extra,
  });
}
