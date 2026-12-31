/**
 * Manejos que não são o de ferrolho automático: revólver de tambor que vira ou de portinhola, ferrolho de mão e telha de bombear.
 * A receita dá as peças e os pivôs; aqui ficam os eixos, o tempo de cada gesto e as animações.
 */
import type { V3 } from '../kernel/math.ts';
import type { Gun, Move, Rel } from './gun.ts';

type Trilhas = Record<string, Move[]>;
type Cues = [number, string][];
/** junta trilhas do mesmo eixo, em ordem de tempo */
export const costura = (...L: Trilhas[]): Trilhas => {
  const r: Trilhas = {};
  for (const T of L) for (const [k, v] of Object.entries(T)) r[k] = [...(r[k] ?? []), ...v];
  for (const k in r) r[k].sort((a, b) => a[0] - b[0]);
  return r;
};
const zero = (p: Rel): Rel => Object.fromEntries(Object.keys(p).map((k) => [k, k === 'show' ? true : 0])) as Rel;
const vaivem = (p: Rel, a: number, b: number, c: number, d: number, ease?: Rel['ease']): Move[] => [
  [a, zero(p)],
  [b, ease ? { ...p, ease } : p],
  [c, p],
  [d, { ...zero(p), ease: 'entra' }],
];
/** coice da arma inteira a partir de t0; k = 1 é fuzil */
export const coice = (g: Gun, t0: number, k: number, d = 0.32): Trilhas => ({
  [g.group.name]: [
    [t0, { x: 0, y: 0, rz: 0 }],
    [t0 + 0.035, { x: -7 * k, y: 1.5 * k, rz: 1.6 * k, ease: 'sai' }],
    [t0 + d, { x: 0, y: 0, rz: 0 }],
  ],
});
/** cápsula ou cartucho que voa e some; fica escondido antes e volta ao lugar no fim */
export const voa = (eixo: string, t0: number, o: { de?: Rel; v?: V3; tempo?: number; antes?: boolean; giro?: number } = {}): Trilhas => {
  const T = o.tempo ?? 0.45,
    [vx, vy, vz] = o.v ?? [-0.4, 1.6, 2.2],
    a = o.de ?? {},
    n = Math.max(3, Math.round(T / 0.045)),
    L: Move[] = [];
  if (!o.antes) L.push([0, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, show: false }]);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * T;
    L.push([
      t0 + t,
      {
        x: (a.x ?? 0) + vx * t * 1000,
        y: (a.y ?? 0) + (vy * t - 4.9 * t * t) * 1000,
        z: (a.z ?? 0) + vz * t * 1000,
        rx: 0,
        ry: -700 * t * (o.giro ?? 1),
        rz: 1200 * t * (o.giro ?? 1),
        show: i < n,
        ease: 'linear',
      },
    ]);
  }
  return { [eixo]: L };
};

/** recarga por lâmina: eixo_lamina traz eixo_carregador de cima, os cartuchos descem e a lâmina vai embora. fica = a lâmina entra junto (Garand) */
export const porLamina = (sobe: number, a: number, fica = false): Trilhas => {
  const z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
    alto: Rel = { ...z, y: sobe + 170, x: -30, show: false },
    vem = (T: Move[]): Move[] => [
      [0, alto],
      [a, alto],
      [a + 0.01, { ...alto, show: true, ease: 'passo' }],
      [a + 0.36, { ...z, y: sobe, show: true }],
      [a + 0.5, { ...z, y: sobe, show: true }],
      ...T,
    ],
    desce: Move[] = [[a + 0.84, { ...z, show: true, ease: 'entra' }]];
  return {
    eixo_carregador: vem(desce),
    eixo_lamina: vem(
      fica
        ? desce
        : [
            [a + 0.9, { ...z, y: sobe, show: true }],
            [a + 1.1, { ...z, x: -60, y: sobe + 120, z: 90, rz: 80, show: true }],
            [a + 1.11, { ...z, show: false, ease: 'passo' }],
            [a + 1.13, { ...z, show: true, ease: 'passo' }],
          ],
    ),
  };
};

export interface RevolverOpts {
  n: number;
  /** eixo de giro do tambor: x do meio, altura e as peças que giram (fora os cartuchos) */
  tambor: { x: number; y: number; n: string[]; sentido?: 1 | -1 };
  cartuchos: string[];
  /** vareta e estrela do extrator, que andam para trás e empurram os cartuchos */ extrator: {
    x: number;
    y: number;
    z?: number;
    n: string[];
    curso: number;
  };
  /** tambor que vira para a esquerda: pivô do braço, peças que só viram e o ângulo */
  braco?: { x: number; y: number; z: number; n: string[]; ang?: number };
  /** botão que solta o tambor */ botao?: { x: number; y: number; n: string[]; press: Rel };
  /** portinhola de carga lateral (ação simples e Nagant) */ portinhola?: { x: number; y: number; z: number; n: string[]; abre: Rel };
  cao: { x: number; y: number; n: string[]; rz: number };
  gatilho: { x: number; y: number; n: string[]; rz: number };
  /** só atira com o cão armado à mão */ simples?: boolean;
  /** tambor que avança para vedar o cano ao armar o cão (Nagant) */ avanca?: number;
  boca: [number, number];
  mira: [number, number];
  mao: [number, number];
  mao2?: [number, number];
  kick?: number;
}
/** eixos, soquetes e animações de revólver */
export function revolver(g: Gun, o: RevolverOpts): void {
  const passo = (360 / o.n) * (o.tambor.sentido ?? -1),
    t = o.tambor,
    e = o.extrator,
    b = o.braco;
  g.joint('eixo_cartuchos', t.x, t.y, 0, o.cartuchos);
  g.joint('eixo_extrator', e.x, e.y, e.z ?? 0, e.n);
  if (b) {
    g.joint('eixo_tambor', t.x, t.y, 0, [...t.n, 'eixo_cartuchos', 'eixo_extrator']);
    g.joint('eixo_braco', b.x, b.y, b.z, [...b.n, 'eixo_tambor']);
  } else g.joint('eixo_tambor', t.x, t.y, 0, [...t.n, 'eixo_cartuchos']);
  g.joint('eixo_cao', o.cao.x, o.cao.y, 0, o.cao.n);
  g.joint('eixo_gatilho', o.gatilho.x, o.gatilho.y, 0, o.gatilho.n);
  if (o.botao) g.joint('eixo_botao', o.botao.x, o.botao.y, 0, o.botao.n);
  if (o.portinhola) g.joint('eixo_portinhola', o.portinhola.x, o.portinhola.y, o.portinhola.z, o.portinhola.n);
  g.socket('soquete_boca', ...o.boca);
  g.socket('soquete_mira', ...o.mira);
  g.socket('soquete_mao_direita', ...o.mao);
  g.socket('soquete_mao_esquerda', ...(o.mao2 ?? ([o.mao[0] + 18, o.mao[1] - 6] as [number, number])));
  const av = o.avanca ? { x: o.avanca } : {},
    // o tambor anda uma câmara e a volta invisível no fim repõe o começo
    gira = (a: number, z: number, fim: number): Move[] => [
      [a, { rx: 0, ...(o.avanca ? { x: 0 } : {}) }],
      [z, { rx: passo, ...av }],
      [fim - 0.02, { rx: passo, ...av }],
      [fim, { rx: 0, ...(o.avanca ? { x: 0 } : {}), ease: 'passo' }],
    ],
    cao = { rz: o.cao.rz },
    gat = { rz: o.gatilho.rz },
    k = o.kick ?? 2;
  if (o.simples) {
    // arma o cão com o polegar e atira
    g.anim(
      'Atirar',
      {
        seconds: 0.95,
        cues: [
          [0.28, 'cao_arma'],
          [0.5, 'tiro'],
        ],
      },
      costura(
        {
          eixo_cao: [
            [0, zero(cao)],
            [0.28, cao],
            [0.48, cao],
            [0.5, { ...zero(cao), ease: 'entra' }],
          ],
          eixo_tambor: gira(0.02, 0.27, 0.95),
          eixo_gatilho: vaivem(gat, 0.4, 0.48, 0.66, 0.8),
        },
        coice(g, 0.5, k, 0.4),
      ),
    );
  } else {
    g.anim(
      'Atirar',
      { seconds: 0.7, cues: [[0.2, 'tiro']] },
      costura(
        {
          eixo_gatilho: vaivem(gat, 0, 0.18, 0.36, 0.56),
          eixo_cao: [
            [0, zero(cao)],
            [0.17, cao],
            [0.2, { ...zero(cao), ease: 'entra' }],
          ],
          eixo_tambor: gira(0.02, 0.17, 0.7),
        },
        coice(g, 0.2, k, 0.4),
      ),
    );
  }
  g.anim(
    'Armar o cão',
    {
      seconds: 1.4,
      cues: [
        [0.28, 'cao_arma'],
        [1.15, 'cao_solta'],
      ],
    },
    {
      eixo_cao: [
        [0, zero(cao)],
        [0.28, cao],
        [0.9, cao],
        [1.15, zero(cao)],
      ],
      eixo_tambor: gira(0.02, 0.27, 1.4),
      eixo_gatilho: [
        [0, zero(gat)],
        [0.28, { rz: gat.rz * 0.5 }],
        [0.9, { rz: gat.rz * 0.5 }],
        [1.15, zero(gat)],
      ],
    },
  );
  const self = g.group.name;
  if (b) {
    const ab = { rx: b.ang ?? -95 },
      z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
      abre = (a: number): Trilhas => ({
        ...(o.botao ? { eixo_botao: vaivem(o.botao.press, a, a + 0.08, a + 0.2, a + 0.3) } : {}),
        eixo_braco: [
          [a + 0.08, zero(ab)],
          [a + 0.34, ab],
        ],
      }),
      fecha = (a: number): Trilhas => ({
        eixo_braco: [
          [a, ab],
          [a + 0.2, { ...zero(ab), ease: 'entra' }],
        ],
      }),
      // empurra a vareta: os estojos saem para trás e caem
      ejeta = (a: number): Trilhas => ({
        eixo_extrator: vaivem({ x: -e.curso }, a, a + 0.14, a + 0.24, a + 0.42),
        eixo_cartuchos: [
          [a, z],
          [a + 0.14, { ...z, x: -e.curso }],
          [a + 0.3, { ...z, x: -e.curso - 34, y: -12 }],
          [a + 0.62, { ...z, x: -e.curso - 70, y: -330, rz: 40, ease: 'entra' }],
          [a + 0.63, { ...z, x: -240, y: -30, z: 0, show: false, ease: 'passo' }],
        ],
      }),
      // carregador rápido traz os cartuchos juntos
      poe = (a: number): Trilhas => ({
        eixo_cartuchos: [
          [a, { ...z, x: -240, y: -30, show: false }],
          [a + 0.01, { ...z, x: -240, y: -30, show: true, ease: 'passo' }],
          [a + 0.36, { ...z, x: -52 }],
          [a + 0.6, { ...z, show: true, ease: 'entra' }],
        ],
      }),
      vira = (a: number, c: number, d: number, h: Rel): Trilhas => ({
        [self]: [
          [a, zero(h)],
          [a + 0.3, h],
          [c, h],
          [d, zero(h)],
        ],
      });
    g.anim(
      'Abrir o tambor',
      {
        seconds: 1.8,
        cues: [
          [0.1, 'tambor_abre'],
          [1.5, 'tambor_fecha'],
        ],
      },
      costura(abre(0.05), fecha(1.3)),
    );
    g.anim(
      'Recarga',
      {
        seconds: 3,
        cues: [
          [0.2, 'tambor_abre'],
          [0.72, 'estojos_caem'],
          [2.1, 'cartuchos_entram'],
          [2.55, 'tambor_fecha'],
        ],
      },
      costura(abre(0.12), ejeta(0.68), poe(1.5), fecha(2.35), {
        [self]: [
          [0, { rx: 0, rz: 0 }],
          [0.35, { rx: 12, rz: 10 }],
          [0.6, { rx: 10, rz: 62 }],
          [1.15, { rx: 10, rz: 62 }],
          [1.5, { rx: 14, rz: -24 }],
          [2.3, { rx: 14, rz: -24 }],
          [2.7, { rx: 0, rz: 0 }],
        ],
      }),
    );
    g.anim(
      'Girar o tambor',
      {
        seconds: 2.2,
        cues: [
          [0.1, 'tambor_abre'],
          [0.5, 'tambor_gira'],
          [2, 'tambor_fecha'],
        ],
      },
      costura(
        abre(0.05),
        vira(0.05, 1.8, 2.15, { rx: 16 }),
        {
          eixo_tambor: [
            [0.45, { rx: 0 }],
            [1.7, { rx: 1080, ease: 'sai' }],
            [1.72, { rx: 0, ease: 'passo' }],
          ],
        },
        fecha(1.8),
      ),
    );
  } else {
    // portinhola: tira e põe um cartucho por câmara
    const T: Trilhas = {},
      cues: Cues = [[0.3, 'portinhola_abre']],
      P = o.portinhola!,
      m = 4,
      d = 0.42,
      z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
    T.eixo_portinhola = [
      [0.18, zero(P.abre)],
      [0.34, P.abre],
      [0.5 + m * d * 2, P.abre],
      [0.66 + m * d * 2, zero(P.abre)],
    ];
    T.eixo_extrator = [];
    T.eixo_tambor = [];
    for (let i = 0; i < m; i++) {
      const a = 0.45 + i * d;
      T.eixo_extrator.push([a, { x: 0 }], [a + 0.12, { x: -e.curso }], [a + 0.24, { x: 0 }]);
      T.eixo_tambor.push([a + 0.24, { rx: i * passo }], [a + d, { rx: (i + 1) * passo }]);
      cues.push([a + 0.12, 'estojo_sai']);
    }
    for (let i = 0; i < m; i++) {
      const a = 0.45 + (m + i) * d;
      T.eixo_tambor.push([a + 0.22, { rx: (m + i) * passo }], [a + d, { rx: (m + i + 1) * passo }]);
      cues.push([a + 0.2, 'cartucho_entra']);
    }
    const f = 0.45 + 2 * m * d;
    T.eixo_tambor.push([f + 0.28, { rx: 2 * m * passo }], [f + 0.3, { rx: 0, ease: 'passo' }]);
    T.eixo_cartuchos = [
      [0.44, { ...z }],
      [0.45 + m * d, { ...z, show: true }],
      [0.46 + m * d, { ...z, show: true }],
    ];
    T[self] = [
      [0, { rx: 0, rz: 0 }],
      [0.3, { rx: -34, rz: 26 }],
      [f, { rx: -34, rz: 26 }],
      [f + 0.4, { rx: 0, rz: 0 }],
    ];
    cues.push([f + 0.15, 'portinhola_fecha']);
    g.anim('Recarga', { seconds: f + 0.5, cues }, T);
    g.anim(
      'Abrir a portinhola',
      {
        seconds: 1.6,
        cues: [
          [0.2, 'portinhola_abre'],
          [1.4, 'portinhola_fecha'],
        ],
      },
      {
        eixo_portinhola: [
          [0, zero(P.abre)],
          [0.24, P.abre],
          [1.2, P.abre],
          [1.45, zero(P.abre)],
        ],
      },
    );
  }
}

export interface FerrolhoOpts {
  /** eixo do ferrolho (altura do corpo) e as peças que giram com a alavanca */ ferrolho: {
    y: number;
    n: string[];
    levanta: number;
    curso: number;
  };
  /** peças que só andam para trás, sem girar (capa do ferrolho, extrator longo) */ corre?: string[];
  capsula?: string;
  gatilho: { x: number; y: number; n: string[]; rz: number };
  /** carregador destacável */ mag?: { out: Rel[]; seat?: Rel };
  retem?: { x: number; y: number; n: string[]; press: Rel };
  /** lâmina de cartuchos: em repouso ela e os cartuchos moram dentro da arma; sobe = altura em que a lâmina encaixa na guia */ lamina?: {
    x: number;
    y: number;
    n: string[];
    balas: string[];
    sobe: number;
  };
  trava?: { x: number; y: number; z?: number; n: string[]; para: Rel };
  boca: [number, number];
  mira: [number, number];
  ejecao: [number, number, number];
  mao: [number, number];
  mao2: [number, number];
  kick?: number;
  /** quantos cartuchos sai colocando um a um quando não há lâmina nem carregador */ soltos?: number;
}
/** ferrolho de mão: levantar, puxar, empurrar, baixar; recarga por carregador, lâmina ou um a um */
export function ferrolhoDeMao(g: Gun, o: FerrolhoOpts): void {
  const f = o.ferrolho,
    self = g.group.name,
    G = { rx: -f.levanta },
    z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
  g.joint('eixo_alavanca', o.ejecao[0] - 40, f.y, 0, f.n);
  g.joint('eixo_ferrolho', o.ejecao[0], f.y, 0, ['eixo_alavanca', ...(o.corre ?? [])]);
  g.joint('eixo_gatilho', o.gatilho.x, o.gatilho.y, 0, o.gatilho.n);
  if (o.capsula) g.joint('eixo_capsula', o.ejecao[0], f.y, 0, [o.capsula]);
  if (o.retem) g.joint('eixo_retem', o.retem.x, o.retem.y, 0, o.retem.n);
  if (o.lamina) g.joint('eixo_lamina', o.lamina.x, o.lamina.y, 0, o.lamina.n);
  if (o.trava) g.joint('eixo_trava', o.trava.x, o.trava.y, o.trava.z ?? 0, o.trava.n);
  g.socket('soquete_boca', ...o.boca);
  g.socket('soquete_mira', ...o.mira);
  g.socket('soquete_ejecao', ...o.ejecao);
  g.socket('soquete_mao_direita', ...o.mao);
  g.socket('soquete_mao_esquerda', ...o.mao2);
  const abre = (a: number): Trilhas => ({
      eixo_alavanca: [
        [a, zero(G)],
        [a + 0.14, G],
      ],
      eixo_ferrolho: [
        [a + 0.13, { x: 0 }],
        [a + 0.34, { x: -f.curso }],
      ],
    }),
    fecha = (a: number): Trilhas => ({
      eixo_ferrolho: [
        [a, { x: -f.curso }],
        [a + 0.2, { x: 0 }],
      ],
      eixo_alavanca: [
        [a + 0.19, G],
        [a + 0.34, zero(G)],
      ],
    }),
    sai = (a: number): Trilhas =>
      o.capsula ? voa('eixo_capsula', a, { de: { x: -f.curso * 0.5, y: 6, z: 12 }, v: [-0.5, 1.7, 1.9] }) : {},
    tiro = (a: number): Trilhas =>
      costura({ eixo_gatilho: vaivem({ rz: o.gatilho.rz }, a, a + 0.05, a + 0.26, a + 0.36) }, coice(g, a + 0.05, o.kick ?? 1.6, 0.42)),
    vira = (a: number, b: number, h: Rel): Trilhas => ({
      [self]: [
        [a, zero(h)],
        [a + 0.3, h],
        [b, h],
        [b + 0.35, zero(h)],
      ],
    });
  g.anim('Atirar', { seconds: 0.7, cues: [[0.05, 'tiro']] }, tiro(0));
  g.anim(
    'Ciclar o ferrolho',
    {
      seconds: 1.2,
      cues: [
        [0.1, 'ferrolho_abre'],
        [0.4, 'capsula'],
        [0.86, 'ferrolho_fecha'],
      ],
    },
    costura(abre(0.04), sai(0.3), fecha(0.58)),
  );
  g.anim(
    'Atirar e ciclar',
    {
      seconds: 1.9,
      cues: [
        [0.05, 'tiro'],
        [0.66, 'ferrolho_abre'],
        [0.96, 'capsula'],
        [1.4, 'ferrolho_fecha'],
      ],
    },
    costura(tiro(0), abre(0.6), sai(0.86), fecha(1.12)),
  );
  if (o.mag) {
    const out = o.mag.out,
      all = zero(Object.assign({}, ...out)),
      n = out.length,
      tira = (a: number): Trilhas => ({
        eixo_carregador: [
          [a, all],
          ...out.map((p, i) => [a + 0.55 * ((i + 1) / n) ** 0.72, { ...all, ...p, ease: i === n - 1 ? 'entra' : 'suave' }] as Move),
        ],
        ...(o.retem ? { eixo_retem: vaivem(o.retem.press, a - 0.08, a, a + 0.2, a + 0.32) } : {}),
      }),
      poe = (a: number): Trilhas => ({
        eixo_carregador: [
          ...out
            .slice(0, -1)
            .reverse()
            .map((p, i) => [a + 0.42 * ((i + 1) / (n - 1)) ** 0.8, { ...all, ...p }] as Move),
          [a + 0.52, { ...all, ...(o.mag!.seat ?? { y: -3 }) }],
          [a + 0.58, { ...all, ease: 'entra' }],
        ],
      });
    g.anim('Tirar o carregador', { seconds: 0.8, cues: [[0.12, 'carregador_solta']] }, tira(0.1));
    g.anim(
      'Colocar o carregador',
      { seconds: 0.7, cues: [[0.56, 'carregador_trava']] },
      costura({ eixo_carregador: [[0, { ...all, ...out[n - 1] }]] }, poe(0)),
    );
    g.anim(
      'Recarga',
      {
        seconds: 2.4,
        cues: [
          [0.42, 'carregador_solta'],
          [1.86, 'carregador_trava'],
        ],
      },
      costura(vira(0, 1.95, { rx: -22, rz: 6 }), tira(0.4), poe(1.3)),
    );
    g.anim(
      'Recarga vazia',
      {
        seconds: 3.4,
        cues: [
          [0.1, 'ferrolho_abre'],
          [0.75, 'carregador_solta'],
          [2.2, 'carregador_trava'],
          [2.8, 'ferrolho_fecha'],
        ],
      },
      costura(abre(0.04), sai(0.3), vira(0.4, 2.3, { rx: -22, rz: 6 }), tira(0.72), poe(1.65), fecha(2.55)),
    );
  } else if (o.lamina) {
    const L = o.lamina;
    g.joint('eixo_carregador', L.x, L.y, 0, L.balas);
    g.anim(
      'Recarga',
      {
        seconds: 2.7,
        cues: [
          [0.1, 'ferrolho_abre'],
          [0.9, 'lamina_encaixa'],
          [1.4, 'cartuchos_entram'],
          [2.1, 'ferrolho_fecha'],
        ],
      },
      costura(abre(0.04), sai(0.3), vira(0.3, 1.9, { rx: 16, rz: 4 }), porLamina(L.sobe, 0.55), fecha(1.86)),
    );
  } else {
    const N = o.soltos ?? 5,
      P: Move[] = [[0, { ...z, show: false }]],
      q: Cues = [[0.1, 'ferrolho_abre']];
    for (let i = 0; i < N; i++) {
      const a = 0.6 + i * 0.42;
      P.push(
        [a, { ...z, x: -10, y: 90, z: 40, show: false }],
        [a + 0.01, { ...z, x: -10, y: 90, z: 40, show: true, ease: 'passo' }],
        [a + 0.26, { ...z, x: -4, y: 14, z: 6, show: true }],
        [a + 0.36, { ...z, y: -12, show: true }],
        [a + 0.37, { ...z, y: -12, show: false, ease: 'passo' }],
      );
      q.push([a + 0.34, 'cartucho_entra']);
    }
    const fim = 0.6 + N * 0.42;
    P.push([fim + 0.6, { ...z, show: false }], [fim + 0.62, { ...z, show: true, ease: 'passo' }]);
    q.push([fim + 0.25, 'ferrolho_fecha']);
    g.anim(
      'Recarga',
      { seconds: fim + 0.65, cues: q },
      costura(abre(0.04), vira(0.3, fim, { rx: 18, rz: 5 }), { eixo_capsula: P }, fecha(fim)),
    );
  }
  if (o.trava)
    g.anim(
      'Trocar a trava',
      {
        seconds: 1.3,
        cues: [
          [0.2, 'seletor'],
          [0.9, 'seletor'],
        ],
      },
      {
        eixo_trava: [
          [0, zero(o.trava.para)],
          [0.2, o.trava.para],
          [0.75, o.trava.para],
          [0.95, zero(o.trava.para)],
        ],
      },
    );
}

export interface BombaOpts {
  /** telha e barras de ação */ telha: { x: number; y: number; n: string[]; curso: number };
  /** peças do ferrolho que andam junto */ ferrolho: { y: number; n: string[]; x: number; curso?: number };
  /** cápsula deflagrada que voa e cartucho novo que entra por baixo */ capsula: string;
  cartucho: { n: string[]; x: number; y: number; de: Rel; entra: Rel };
  elevador?: { x: number; y: number; n: string[]; rz: number };
  gatilho: { x: number; y: number; n: string[]; rz: number };
  trava?: { x: number; y: number; z?: number; n: string[]; para: Rel };
  boca: [number, number];
  mira: [number, number];
  ejecao: [number, number, number];
  mao: [number, number];
  mao2: [number, number];
  kick?: number;
  /** semiautomática: o ferrolho anda sozinho no tiro */ auto?: boolean;
  recarrega?: number;
}
/** escopeta de tubo: bombear (ou ferrolho automático), pôr cartucho por baixo, recarga cheia */
export function bomba(g: Gun, o: BombaOpts): void {
  const t = o.telha,
    f = o.ferrolho,
    self = g.group.name,
    z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
    cf = f.curso ?? t.curso;
  g.joint('eixo_telha', t.x, t.y, 0, t.n);
  g.joint('eixo_ferrolho', f.x, f.y, 0, f.n);
  g.joint('eixo_capsula', o.ejecao[0], f.y, 0, [o.capsula]);
  g.joint('eixo_cartucho', o.cartucho.x, o.cartucho.y, 0, o.cartucho.n);
  g.joint('eixo_gatilho', o.gatilho.x, o.gatilho.y, 0, o.gatilho.n);
  if (o.elevador) g.joint('eixo_elevador', o.elevador.x, o.elevador.y, 0, o.elevador.n);
  if (o.trava) g.joint('eixo_trava', o.trava.x, o.trava.y, o.trava.z ?? 0, o.trava.n);
  g.socket('soquete_boca', ...o.boca);
  g.socket('soquete_mira', ...o.mira);
  g.socket('soquete_ejecao', ...o.ejecao);
  g.socket('soquete_mao_direita', ...o.mao);
  g.socket('soquete_mao_esquerda', ...o.mao2);
  const vai = (a: number): Trilhas => ({
      eixo_ferrolho: [
        [a + 0.02, { x: 0 }],
        [a + 0.2, { x: -cf }],
        [a + 0.27, { x: -cf }],
        [a + 0.46, { x: 0, ease: 'entra' }],
      ],
      ...(o.auto
        ? {}
        : {
            eixo_telha: [
              [a, { x: 0 }],
              [a + 0.2, { x: -t.curso }],
              [a + 0.27, { x: -t.curso }],
              [a + 0.46, { x: 0, ease: 'entra' }],
            ],
          }),
      ...(o.elevador ? { eixo_elevador: vaivem({ rz: o.elevador.rz }, a + 0.18, a + 0.28, a + 0.36, a + 0.48) } : {}),
    }),
    sai = (a: number): Trilhas => voa('eixo_capsula', a, { de: { x: -cf * 0.4, y: 2, z: 10 }, v: [-0.3, 1.3, 2.4], tempo: 0.5 }),
    tiro = (a: number): Trilhas =>
      costura({ eixo_gatilho: vaivem({ rz: o.gatilho.rz }, a, a + 0.05, a + 0.24, a + 0.34) }, coice(g, a + 0.05, o.kick ?? 2, 0.42)),
    rapido = (a: number): Trilhas => ({
      eixo_ferrolho: [
        [a, { x: 0 }],
        [a + 0.07, { x: -cf, ease: 'sai' }],
        [a + 0.09, { x: -cf }],
        [a + 0.18, { x: 0, ease: 'entra' }],
      ],
      ...(o.elevador ? { eixo_elevador: vaivem({ rz: o.elevador.rz }, a + 0.05, a + 0.08, a + 0.12, a + 0.2) } : {}),
    }),
    // cartucho sobe de baixo, encosta na boca do tubo e é empurrado para a frente
    mete = (a: number): Move[] => [
      [a, { ...z, ...o.cartucho.de, show: false }],
      [a + 0.01, { ...z, ...o.cartucho.de, show: true, ease: 'passo' }],
      [a + 0.22, { ...z, show: true }],
      [a + 0.36, { ...z, ...o.cartucho.entra, show: true, ease: 'entra' }],
      [a + 0.37, { ...z, ...o.cartucho.de, show: false, ease: 'passo' }],
    ],
    oculto: Move[] = [[0, { ...z, show: false }]],
    h: Rel = { rx: -40, rz: 8 };
  if (o.auto) {
    g.anim(
      'Atirar',
      {
        seconds: 0.75,
        cues: [
          [0.05, 'tiro'],
          [0.12, 'capsula'],
        ],
      },
      costura(tiro(0), rapido(0.06), sai(0.11), { eixo_cartucho: oculto }),
    );
    g.anim(
      'Puxar o ferrolho',
      {
        seconds: 0.8,
        cues: [
          [0.2, 'ferrolho_abre'],
          [0.5, 'ferrolho_fecha'],
        ],
      },
      costura(vai(0.08), sai(0.26), { eixo_cartucho: oculto }),
    );
  } else {
    g.anim('Atirar', { seconds: 0.7, cues: [[0.05, 'tiro']] }, costura(tiro(0), { eixo_cartucho: oculto }));
    g.anim(
      'Bombear',
      {
        seconds: 0.75,
        cues: [
          [0.1, 'ferrolho_abre'],
          [0.22, 'capsula'],
          [0.46, 'ferrolho_fecha'],
        ],
      },
      costura(vai(0.04), sai(0.2), { eixo_cartucho: oculto }),
    );
    g.anim(
      'Atirar e bombear',
      {
        seconds: 1.35,
        cues: [
          [0.05, 'tiro'],
          [0.5, 'ferrolho_abre'],
          [0.64, 'capsula'],
          [0.9, 'ferrolho_fecha'],
        ],
      },
      costura(tiro(0), vai(0.44), sai(0.6), { eixo_cartucho: oculto }),
    );
  }
  const nada = { eixo_capsula: [[0, { ...z, show: false }]] as Move[] };
  g.anim(
    'Colocar um cartucho',
    { seconds: 0.95, cues: [[0.5, 'cartucho_entra']] },
    costura({ [self]: vaivem(h, 0, 0.18, 0.6, 0.9), eixo_cartucho: [...oculto, ...mete(0.16)] }, nada),
  );
  const N = o.recarrega ?? 5,
    L: Move[] = [...oculto],
    cues: Cues = [];
  for (let i = 0; i < N; i++) {
    L.push(...mete(0.32 + i * 0.44));
    cues.push([0.66 + i * 0.44, 'cartucho_entra']);
  }
  const fim = 0.32 + N * 0.44;
  g.anim(
    'Recarga',
    { seconds: fim + 0.85, cues: [...cues, [fim + 0.3, 'ferrolho_abre'], [fim + 0.6, 'ferrolho_fecha']] },
    costura({ [self]: vaivem(h, 0, 0.3, fim, fim + 0.3), eixo_cartucho: L }, vai(fim + 0.2), nada),
  );
  if (o.trava)
    g.anim(
      'Trocar a trava',
      {
        seconds: 1.1,
        cues: [
          [0.15, 'seletor'],
          [0.75, 'seletor'],
        ],
      },
      {
        eixo_trava: [
          [0, zero(o.trava.para)],
          [0.15, o.trava.para],
          [0.6, o.trava.para],
          [0.8, zero(o.trava.para)],
        ],
      },
    );
}
