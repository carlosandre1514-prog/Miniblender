/**
 * Armas longas e submetralhadoras: carregador curvo com cartuchos à vista e a montagem dos eixos,
 * soquetes, clipes e desmontagem numa chamada só. Medidas em milímetros, como no resto do kit.
 */
import { porLamina } from './manejo.ts';
import type { V2, V3 } from '../kernel/math.ts';
import { type Mesh, join } from '../kernel/mesh.ts';
import type { Mat } from '../material/spec.ts';
import type { Gun, Move, Rel } from './gun.ts';
import { CALIBRES, type Calibre } from './municao.ts';

type Eixo = { n: string[]; x: number; y: number; z?: number };

export interface CargaOpts {
  /** centro da boca do carregador */ x: number;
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
  sec?: V2[];
  lines?: { p: V2[]; w?: number; h?: number; flat?: number }[];
  cal: Calibre;
  /** cartuchos à vista na boca */ n?: number;
  /** uma coluna só */ simples?: boolean;
  /** distância do culote ao fundo da caixa */ folga?: number;
  look?: Mat;
  baseLook?: Mat;
  /** malhas a mais no corpo: engates, ressaltos */ soma?: Mesh[];
  /** malhas a mais na base */ somaBase?: Mesh[];
  /** peças já criadas que andam com o carregador */ junto?: string[];
  /** sai girando para a frente, como no AK: graus */ gira?: number;
}

/** carregador de caixa, reto ou curvo, com lábios, cartuchos e eixo_carregador */
export function carga(g: Gun, o: CargaOpts) {
  const c = CALIBRES[o.cal],
    m = g.mag(o),
    h = o.w / 2,
    zz = o.simples ? 0 : Math.max(0, h - 1.2 - c.b),
    passo = o.simples ? c.b * 2.04 : Math.sqrt(Math.max(c.b * c.b, 4 * c.b * c.b - 4 * zz * zz)) * 1.03,
    ang = (s: number) => {
      const p = m.at(s, 0),
        q = m.at(s, 1);
      return (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    },
    S: Mesh[] = [],
    B: Mesh[] = [],
    u0 = -o.d / 2 + (o.folga ?? 2);
  for (let i = 0; i < (o.n ?? 2); i++) {
    const s = -c.b * 0.45 + i * passo,
      p = m.at(s, u0, i % 2 ? -zz : zz),
      { shell, bullet } = g.cartridge(o.cal, p[0], p[1], p[2], ang(s), 22);
    S.push(shell);
    B.push(bullet);
  }
  // lábios de chapa que seguram o primeiro cartucho
  const a = ang(0),
    top = c.b * 0.9,
    labio = (s: number) =>
      join([
        g.plate(
          [
            [-o.d / 2 + 1, -5],
            [-o.d / 2 + 1, top],
            [-o.d / 2 + c.l * 0.62, top],
            [-o.d / 2 + c.l * 0.8, -1],
            [-o.d / 2 + c.l * 0.8, -5],
          ],
          1.1,
          { r: 0.6, b: 0.3, z: s * (h - 0.9) },
        ),
        g.box(-o.d / 2 + 1.4, -o.d / 2 + c.l * 0.6, top - 1, top + 0.2, 2.2, { z: s * (h - 1.7), r: 0.4 }),
      ])
        .rotate(0, 0, a)
        .move(o.x, o.y, 0);
  g.part('Carregador', [m.body, g.both(labio), ...(o.soma ?? [])], o.look ?? g.metal());
  g.part('Base do carregador', [m.foot, ...(o.somaBase ?? [])], o.baseLook ?? o.look ?? g.metal());
  g.part('Estojos no carregador', S, g.brass());
  g.part('Balas no carregador', B, g.copper());
  g.joint('eixo_carregador', o.x, o.y, 0, [
    'Carregador',
    'Base do carregador',
    'Estojos no carregador',
    'Balas no carregador',
    ...(o.junto ?? []),
  ]);
  const t = ((o.lean ?? 0) * Math.PI) / 180,
    k = o.gira ?? 0,
    sai = (v: number, e: Rel = {}): Rel => ({ x: Math.sin(t) * v, y: -Math.cos(t) * v, ...e });
  return {
    at: m.at,
    sai,
    out: (k
      ? [sai(6, { rz: k * 0.6 }), sai(40, { rz: k }), sai(150, { rz: k }), sai(430, { rz: k * 1.6 })]
      : [sai(o.len * 0.14), sai(o.len * 0.6), sai(o.len * 1.3, { rz: 5 }), sai(430, { rz: 14 })]) as Rel[],
    seat: sai(5),
  };
}

export interface LongaOpts {
  /** ferrolho: peças, curso e o que o acompanha */ ferrolho: {
    n: string[];
    x?: number;
    curso: number;
    over?: number;
    lock?: boolean;
    com?: Record<string, Rel | Rel[]>;
    preso?: Record<string, Rel>;
    label?: string;
  };
  /** alavanca de armar separada, que só anda com a mão */ alavanca?: Eixo & { curso?: number; pose?: Rel };
  gatilho: Eixo & { rz?: number };
  mag?: { out: Rel[]; seat?: Rel };
  retem?: Eixo & { press: Rel };
  seletor?: Eixo & { stops: Rel[]; fire?: Rel; auto?: Rel };
  /** cápsula na câmara: calibre e x do culote */ capsula?: { cal: Calibre | '12'; x: number; at?: Rel; sai?: V3 };
  /** outros eixos: nome, posição, peças */ eixos?: [string, number, number, number, string[]][];
  /** coronha que dobra ou corre */ coronha?: Eixo & { fecha: Rel; nome?: string };
  /** carga por cima com lâmina; fica = a lâmina entra junto com os cartuchos (Garand). Em repouso tudo mora dentro da arma */ clipe?: Eixo & { balas: string[]; sobe: number; fica?: boolean };
  boca: V2;
  mira: V2;
  ejecao: V3;
  trilho?: V2;
  mao: V2;
  mao2: V2;
  rate?: number;
  auto?: boolean;
  kick?: number;
  tilt?: Rel;
  /** desmontagem: passos [eixo, pose fora] na ordem em que as peças saem */ desmonta?: [string, Rel][];
}

const zero = (p: Rel): Rel => Object.fromEntries(Object.keys(p).map((k) => [k, 0])) as Rel;

/** desmontagem de campo genérica: cada eixo sai na ordem dada e volta na ordem inversa */
export function porPassos(g: Gun, passos: [string, Rel][]) {
  const T: Record<string, Move[]> = {},
    n = passos.length,
    d = 0.42,
    fim = 0.3 + n * d + 1.4,
    cues: [number, string][] = [];
  passos.forEach(([e, p], i) => {
    const a = 0.2 + i * d,
      b = fim + (n - 1 - i) * d,
      L = (T[e] ??= []),
      antes = L.length ? passos.slice(0, i).findLast(([x]) => x === e)![1] : undefined,
      z = antes ? { ...zero(p), ...antes } : zero(p);
    L.push([a, z], [a + 0.5, p], [b, p], [b + 0.5, z]);
    cues.push([a, i ? 'clique' : 'carregador_solta'], [b + 0.45, i ? 'clique' : 'carregador_trava']);
  });
  for (const k in T) T[k].sort((a, b) => a[0] - b[0]);
  g.anim('Desmontar', { seconds: fim + n * d + 0.5, cues: cues.sort((a, b) => a[0] - b[0]) as any }, T);
}

/** eixos, soquetes, clipes e desmontagem de uma arma longa */
export function longa(g: Gun, o: LongaOpts): void {
  const J = (n: string, e: Eixo) => g.joint(n, e.x, e.y, e.z ?? 0, e.n);
  for (const [n, x, y, z, l] of o.eixos ?? []) g.joint(n, x, y, z, l);
  g.joint('eixo_ferrolho', o.ferrolho.x ?? 0, 0, 0, o.ferrolho.n);
  if (o.alavanca) J('eixo_alavanca', o.alavanca);
  J('eixo_gatilho', o.gatilho);
  if (o.retem) J('eixo_retem', o.retem);
  if (o.seletor) J('eixo_seletor', o.seletor);
  if (o.coronha) J('eixo_coronha', o.coronha);
  if (o.clipe) {
    g.joint('eixo_carregador', o.clipe.x, o.clipe.y, 0, o.clipe.balas);
    g.joint('eixo_lamina', o.clipe.x, o.clipe.y, 0, o.clipe.n);
  }
  if (o.capsula) {
    const { cal, x } = o.capsula;
    if (cal === '12') {
      const u = g.shotshell(x, 0, 0, { usado: true });
      g.part('Cápsula', u.corpo, g.hull());
      g.part('Base da cápsula', u.base, g.brass());
      g.joint('eixo_capsula', x + 32, 0, 0, ['Cápsula', 'Base da cápsula']);
    } else {
      g.part('Cápsula', g.cartridge(cal, x, 0).shell, g.brass());
      g.joint('eixo_capsula', x + CALIBRES[cal].l / 2, 0, 0, ['Cápsula']);
    }
  }
  g.socket('soquete_boca', ...o.boca);
  g.socket('soquete_ejecao', ...o.ejecao);
  g.socket('soquete_mira', ...o.mira);
  if (o.trilho) g.socket('soquete_trilho', ...o.trilho);
  g.socket('soquete_mao_direita', ...o.mao);
  g.socket('soquete_mao_esquerda', ...o.mao2);
  const f = o.ferrolho;
  g.clips({
    mag: o.mag ? { joint: 'eixo_carregador', out: o.mag.out, seat: o.mag.seat } : undefined,
    bolt: {
      joint: 'eixo_ferrolho',
      travel: f.curso,
      over: f.over ?? 2,
      lock: f.lock,
      with: f.com,
      held: f.preso,
      hand: o.alavanca ? { eixo_alavanca: o.alavanca.pose ?? { x: -(o.alavanca.curso ?? f.curso) } } : undefined,
      label: f.label ?? 'Puxar o ferrolho',
    },
    trigger: { joint: 'eixo_gatilho', pull: { rz: o.gatilho.rz ?? -14 } },
    latch: o.retem ? { joint: 'eixo_retem', press: o.retem.press } : undefined,
    select: o.seletor ? { joint: 'eixo_seletor', fire: o.seletor.fire, auto: o.seletor.auto, stops: o.seletor.stops } : undefined,
    shell: o.capsula
      ? { joint: 'eixo_capsula', at: o.capsula.at ?? { x: -f.curso * 0.4, y: 3, z: 14 }, speed: o.capsula.sai ?? [-0.4, 1.5, 2.8] }
      : undefined,
    rate: o.rate ?? 700,
    auto: o.auto,
    kick: o.kick ?? 0.8,
    tilt: o.tilt ?? { rx: 28, rz: 9 },
  });
  if (o.clipe) {
    const c = o.clipe,
      z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
      T = porLamina(c.sobe, 0.6, c.fica);
    // a lâmina vazia salta da arma quando o ferrolho para atrás
    if (c.fica)
      T.eixo_lamina = [
        [0, { ...z, show: true }],
        [0.2, { ...z, show: true }],
        [0.24, { ...z, y: c.sobe + 10, show: true, ease: 'sai' }],
        [0.5, { ...z, x: -80, y: c.sobe + 260, z: 130, rx: 200, rz: 120, show: true }],
        [0.51, { ...z, y: c.sobe + 170, x: -30, show: false, ease: 'passo' }],
        ...T.eixo_lamina.slice(1),
      ];
    g.anim(
      'Recarga',
      {
        seconds: 2.8,
        cues: [
          [0.18, 'ferrolho_abre'],
          [0.98, 'lamina_encaixa'],
          [1.4, 'cartuchos_entram'],
          [2.1, 'ferrolho_fecha'],
        ],
      },
      {
        ...T,
        eixo_ferrolho: [
          [0.04, { x: 0 }],
          [0.18, { x: -f.curso }],
          [1.98, { x: -f.curso }],
          [2.08, { x: 0, ease: 'entra' }],
        ],
        [g.group.name]: [
          [0, { rx: 0, rz: 0 }],
          [0.4, { rx: 14, rz: 5 }],
          [2.1, { rx: 14, rz: 5 }],
          [2.65, { rx: 0, rz: 0 }],
        ],
      },
    );
  }
  if (o.coronha) {
    const p = o.coronha.fecha,
      z = zero(p);
    g.anim(
      o.coronha.nome ?? 'Dobrar a coronha',
      {
        seconds: 2.3,
        cues: [
          [0.08, 'clique'],
          [0.72, 'clique'],
          [2.1, 'clique'],
        ],
      },
      {
        eixo_coronha: [
          [0.05, z],
          [0.72, p],
          [1.45, p],
          [2.1, z],
        ],
      },
    );
  }
  if (o.desmonta) porPassos(g, o.desmonta);
}

/** bipé dobrado para a frente ao longo do cano, com pernas telescópicas que descem e abrem em V; cria as peças, os eixos e a animação */
export function bipeDobrado(
  g: Gun,
  x: number,
  y: number,
  len: number,
  o: { r?: number; z?: number; abre?: number; look?: Mat; base?: number; estica?: number } = {},
) {
  const r = o.r ?? 5,
    z = o.z ?? r * 1.9,
    M = o.look ?? g.metal(undefined, g.wear * 0.4),
    a = len * 0.58,
    h = o.base ?? 10,
    perna = (s: number) =>
      join([
        g
          .turn(
            [
              [-r * 1.1, r * 0.7],
              [0, r * 1.25],
              [a - 8, r * 1.25],
              [a - 7, r * 1.5],
              [a + 3, r * 1.5],
              [a + 4, r * 1.1],
            ],
            { seg: 36 },
          )
          .subtract(...[0.25, 0.4, 0.55, 0.7].map((k) => g.box(a * k, a * k + r * 2.2, r * 0.9, r * 3, r * 0.9, { r: 0.8 }))),
        ...[0, 1, 2].map((i) =>
          g.turn(
            [
              [a + 8 + i * 9, r * 0.9],
              [a + 9 + i * 9, r * 1.02],
              [a + 12 + i * 9, r * 1.02],
              [a + 13 + i * 9, r * 0.9],
            ],
            { seg: 32 },
          ),
        ),
        g.turn(
          [
            [a, r * 0.86],
            [len - 8, r * 0.86],
          ],
          { seg: 32 },
        ),
      ]).move(x, y, z * s),
    pe = (s: number) =>
      g
        .turn(
          [
            [len - 14, r * 1.1],
            [len - 12, r * 1.7],
            [len - 3, r * 1.9],
            [len, r * 1.3],
          ],
          { seg: 36 },
        )
        .move(x, y, z * s);
  g.part(
    'Base do bipé',
    [
      g.box(x - r * 2.2, x + r * 1.4, y - r * 1.2, y + h, z * 2 - r * 1.2, { r: 1.6 }),
      g.pin(x - r * 0.3, y, r * 0.6, z * 2 + r * 3, { b: 0.6 }),
    ],
    M,
  );
  g.part('Perna direita do bipé', perna(1), M);
  g.part('Perna esquerda do bipé', perna(-1), M);
  g.part('Pé direito do bipé', pe(1), g.rubber());
  g.part('Pé esquerdo do bipé', pe(-1), g.rubber());
  g.joint('eixo_perna_direita', x, y, z, ['Perna direita do bipé', 'Pé direito do bipé']);
  g.joint('eixo_perna_esquerda', x, y, -z, ['Perna esquerda do bipé', 'Pé esquerdo do bipé']);
  g.joint('eixo_bipe', x, y, 0, ['eixo_perna_direita', 'eixo_perna_esquerda']);
  const v = o.abre ?? 24,
    leg = (s: number): Move[] => [
      [0.42, { ry: 0 }],
      [0.75, { ry: -v * s }],
      [1.75, { ry: -v * s }],
      [2.05, { ry: 0 }],
    ];
  g.anim(
    'Abrir o bipé',
    {
      seconds: 2.7,
      cues: [
        [0.5, 'bipe_trava'],
        [2.5, 'bipe_trava'],
      ],
    },
    {
      eixo_bipe: [
        [0, { rz: 0 }],
        [0.5, { rz: -92 }],
        [1.95, { rz: -92 }],
        [2.5, { rz: 0 }],
      ],
      eixo_perna_direita: leg(1),
      eixo_perna_esquerda: leg(-1),
    },
  );
}
