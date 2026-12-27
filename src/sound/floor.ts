/** Chão, sola e impacto: o que cada material responde quando algo bate nele. */
import { type Rnd, between, clamp } from './dsp.ts';
import { type Kind, type Reader, num, pick } from './kind.ts';
import { type GrainOpts, type Mode, type Track, blast, body, bubble, grains, hiss, scrape, strike, tone } from './sources.ts';

export interface Surface {
  name: string;
  /** 0 = mole, 1 = duro */ hard: number;
  /** quanto um metal pequeno continua cantando em cima dele */ ring: number;
  /** quanto um objeto quica */ bounce: number;
  /** o corpo do chão: notas graves que a pisada acorda */ modes: Mode[];
  /** aspereza do contato: [altura em Hz, abertura, força, segundos] */ rub: [number, number, number, number];
  /** pedrinhas, cristais, folhas: por pisada */ bits?: Omit<GrainOpts, 'gain'> & { gain: number };
  /** o que só esta superfície faz */ extra?: (T: Track, t: number, g: number, r: Rnd) => void;
  touch: (T: Track, t: number, g: number, r: Rnd) => void;
}
const dust =
  (f: number, d: number, k: number) =>
  (T: Track, t: number, g: number): void =>
    hiss(T, t, { gain: g * k, attack: 0.0003, decay: d, band: [['faixa', f, f * 0.7, 0.6]] });
/** respingo: a lâmina d'água abre, fecha e solta bolhas e gotas */
function splash(T: Track, t: number, g: number, r: Rnd, size = 1): void {
  hiss(T, t, {
    gain: 0.55 * g,
    attack: 0.004,
    decay: 0.16 * size,
    band: [
      ['faixa', 1500, 3400, 0.45],
      ['agudo', 380],
    ],
  });
  hiss(T, t + 0.02, { gain: 0.3 * g, attack: 0.03, decay: 0.3 * size, band: [['faixa', 5200, 6800, 0.5]] });
  for (let i = 0; i < 16 * size; i++)
    bubble(T, t + 0.012 + between(r, 0, 0.26 * size), between(r, 480, 2600) / size ** 0.4, 0.11 * g * r());
  for (let i = 0; i < 9 * size; i++) bubble(T, t + 0.12 + between(r, 0, 0.35 * size), between(r, 1800, 5200), 0.05 * g * r());
}
export const SURFACES: Record<string, Surface> = {
  concreto: {
    name: 'Concreto',
    hard: 1,
    ring: 1,
    bounce: 0.5,
    modes: [
      [92, 0.034, 0.36],
      [188, 0.034, 0.75],
      [305, 0.034, 1],
      [470, 0.032, 1],
      [690, 0.024, 0.75],
      [990, 0.016, 0.4],
    ],
    rub: [1900, 0.5, 0.2, 0.032],
    bits: { n: 9, seconds: 0.07, f: [2200, 7800], ring: [0.002, 0.007], gain: 0.05 },
    touch: dust(3400, 0.012, 0.7),
  },
  asfalto: {
    name: 'Asfalto',
    hard: 0.9,
    ring: 0.7,
    bounce: 0.42,
    modes: [
      [84, 0.034, 0.5],
      [165, 0.033, 0.85],
      [280, 0.03, 1],
      [430, 0.026, 0.8],
      [650, 0.018, 0.5],
    ],
    rub: [1500, 0.45, 0.28, 0.05],
    bits: { n: 20, seconds: 0.11, f: [1500, 6400], ring: [0.002, 0.008], gain: 0.07 },
    touch: dust(2600, 0.014, 0.8),
  },
  azulejo: {
    name: 'Azulejo e piso frio',
    hard: 1,
    ring: 1.15,
    bounce: 0.56,
    modes: [
      [118, 0.03, 0.4],
      [340, 0.032, 0.8],
      [760, 0.034, 0.8],
      [1450, 0.028, 0.55],
      [2600, 0.018, 0.3],
    ],
    rub: [2700, 0.6, 0.14, 0.02],
    touch: dust(4200, 0.008, 0.6),
  },
  madeira: {
    name: 'Madeira',
    hard: 0.75,
    ring: 0.75,
    bounce: 0.4,
    modes: [
      [104, 0.08, 0.6],
      [168, 0.085, 0.9],
      [252, 0.075, 1],
      [395, 0.06, 1],
      [560, 0.046, 0.85],
      [830, 0.03, 0.6],
      [1260, 0.016, 0.3],
    ],
    rub: [1300, 0.5, 0.12, 0.03],
    touch: (T, t, g) =>
      strike(
        T,
        t,
        [
          [420, 0.03, 1],
          [830, 0.024, 0.8],
          [1500, 0.014, 0.5],
        ],
        { gain: g * 0.8, contact: 0.0004 },
      ),
  },
  tablado: {
    name: 'Tablado oco',
    hard: 0.7,
    ring: 0.7,
    bounce: 0.38,
    modes: [
      [68, 0.17, 0.8],
      [112, 0.15, 1],
      [176, 0.12, 0.95],
      [290, 0.08, 0.75],
      [510, 0.046, 0.5],
      [820, 0.026, 0.25],
    ],
    rub: [1100, 0.5, 0.1, 0.03],
    extra(T, t, g, r) {
      // tábua que range de vez em quando
      if (r() < 0.45) {
        const f = between(r, 380, 720);
        tone(T, t + between(r, 0.02, 0.06), {
          f,
          to: f * between(r, 1.15, 1.5),
          seconds: between(r, 0.05, 0.13),
          gain: 0.05 * g,
          attack: 0.015,
          wave: 'serra',
          trem: [between(r, 90, 160), 0.85],
          release: 0.03,
        });
      }
    },
    touch: (T, t, g) =>
      strike(
        T,
        t,
        [
          [240, 0.06, 1],
          [520, 0.04, 0.8],
          [1100, 0.02, 0.5],
        ],
        { gain: g * 0.9, contact: 0.0004 },
      ),
  },
  metal: {
    name: 'Chapa de metal',
    hard: 1,
    ring: 0.9,
    bounce: 0.5,
    modes: [
      [112, 0.2, 0.7],
      [207, 0.24, 0.8],
      [361, 0.26, 0.9],
      [598, 0.24, 0.75],
      [905, 0.2, 0.55],
      [1480, 0.15, 0.38],
      [2350, 0.1, 0.2],
    ],
    rub: [2400, 0.6, 0.13, 0.03],
    extra(T, t, g, r) {
      strike(T, t + between(r, 0.012, 0.03), body('chapa', 640, 0.12, { n: 6 }), { gain: 0.09 * g, contact: 0.0002, detune: 0.05 });
    },
    touch: (T, t, g) => strike(T, t, body('chapa', 760, 0.18, { n: 6 }), { gain: g * 0.7, contact: 0.0001 }),
  },
  grade: {
    name: 'Grade e passarela',
    hard: 1,
    ring: 0.9,
    bounce: 0.45,
    modes: [
      [146, 0.14, 0.6],
      [318, 0.3, 0.7],
      [742, 0.36, 0.8],
      [1210, 0.34, 0.75],
      [1985, 0.28, 0.6],
      [3120, 0.2, 0.4],
      [4600, 0.12, 0.22],
    ],
    rub: [3000, 0.6, 0.12, 0.025],
    extra(T, t, g, r) {
      // a grade solta bate de volta no apoio
      for (let i = 0; i < 4; i++)
        strike(T, t + 0.014 + between(r, 0.004, 0.05) * (i + 1), body('barra', between(r, 640, 1100), 0.16, { n: 4 }), {
          gain: (0.13 * g * r()) / (i + 1),
          contact: 0.00015,
          detune: 0.04,
        });
    },
    touch: (T, t, g) => strike(T, t, body('barra', 1300, 0.25, { n: 4 }), { gain: g * 0.7, contact: 0.0001 }),
  },
  terra: {
    name: 'Terra batida',
    hard: 0.35,
    ring: 0.15,
    bounce: 0.18,
    modes: [
      [72, 0.04, 0.8],
      [128, 0.036, 1],
      [215, 0.03, 0.9],
      [340, 0.022, 0.6],
      [520, 0.014, 0.3],
    ],
    rub: [780, 0.5, 0.26, 0.06],
    bits: { n: 26, seconds: 0.13, f: [700, 4200], ring: [0.002, 0.01], gain: 0.07 },
    touch: dust(900, 0.02, 1.2),
  },
  grama: {
    name: 'Grama',
    hard: 0.15,
    ring: 0.1,
    bounce: 0.1,
    modes: [
      [74, 0.04, 0.8],
      [128, 0.034, 1],
      [205, 0.03, 1],
      [320, 0.022, 0.85],
      [500, 0.014, 0.45],
    ],
    rub: [1500, 0.5, 0.2, 0.14],
    bits: { n: 46, seconds: 0.2, f: [900, 6200], ring: [0.002, 0.009], gain: 0.05, rough: 0.35, when: (u) => u },
    touch: dust(2400, 0.03, 0.5),
  },
  cascalho: {
    name: 'Cascalho',
    hard: 0.7,
    ring: 0.35,
    bounce: 0.22,
    modes: [
      [82, 0.035, 0.7],
      [150, 0.03, 0.8],
      [260, 0.024, 0.6],
      [430, 0.016, 0.35],
    ],
    rub: [2100, 0.4, 0.26, 0.12],
    bits: { n: 120, seconds: 0.24, f: [900, 7200], ring: [0.003, 0.014], gain: 0.24, spread: 2.6, when: (u) => u ** 1.25 },
    touch: (T, t, g) => grains(T, t, { n: 5, seconds: 0.03, f: [1200, 5200], gain: g * 1.1 }),
  },
  areia: {
    name: 'Areia',
    hard: 0.12,
    ring: 0.05,
    bounce: 0.04,
    modes: [
      [64, 0.045, 0.8],
      [112, 0.036, 0.9],
      [185, 0.026, 0.6],
    ],
    rub: [1100, 0.5, 0.34, 0.2],
    bits: { n: 90, seconds: 0.26, f: [1200, 7200], ring: [0.0015, 0.004], gain: 0.045, when: (u) => u },
    touch: dust(1600, 0.03, 1),
  },
  neve: {
    name: 'Neve',
    hard: 0.1,
    ring: 0.03,
    bounce: 0.02,
    modes: [
      [70, 0.045, 0.7],
      [120, 0.04, 0.9],
      [205, 0.03, 0.8],
      [330, 0.02, 0.5],
    ],
    rub: [460, 0.6, 0.3, 0.17],
    // a neve estala em cristais que cedem um depois do outro
    bits: { n: 130, seconds: 0.2, f: [170, 1900], ring: [0.006, 0.022], gain: 0.2, spread: 2.2, rough: 0.12, when: (u) => u ** 0.9 },
    touch: dust(900, 0.03, 0.9),
  },
  folhas: {
    name: 'Folhas secas',
    hard: 0.3,
    ring: 0.12,
    bounce: 0.12,
    modes: [
      [74, 0.04, 0.8],
      [130, 0.034, 0.9],
      [215, 0.026, 0.7],
      [350, 0.018, 0.4],
    ],
    rub: [2300, 0.5, 0.2, 0.13],
    bits: { n: 95, seconds: 0.26, f: [800, 7600], ring: [0.0015, 0.008], gain: 0.17, spread: 2.8, rough: 0.45, when: (u) => u ** 1.1 },
    touch: (T, t, g) => grains(T, t, { n: 7, seconds: 0.05, f: [1800, 8000], gain: g }),
  },
  lama: {
    name: 'Lama',
    hard: 0.1,
    ring: 0.03,
    bounce: 0.02,
    modes: [
      [58, 0.06, 1],
      [98, 0.045, 0.7],
    ],
    rub: [640, 0.4, 0.4, 0.1],
    extra(T, t, g, r) {
      // o pé afunda e depois descola
      hiss(T, t, { gain: 0.4 * g, attack: 0.006, decay: 0.13, band: [['faixa', 420, 1300, 1.2]] });
      const u = t + between(r, 0.17, 0.24);
      hiss(T, u, { gain: 0.3 * g, attack: 0.05, decay: 0.06, band: [['faixa', 620, 2100, 1.8]] });
      for (let i = 0; i < 7; i++) bubble(T, u + between(r, -0.02, 0.08), between(r, 260, 950), 0.14 * g * r());
    },
    touch: dust(500, 0.03, 1),
  },
  agua: {
    name: 'Água rasa',
    hard: 0.2,
    ring: 0.05,
    bounce: 0.02,
    modes: [
      [78, 0.04, 0.6],
      [140, 0.03, 0.4],
    ],
    rub: [1200, 0.4, 0.1, 0.04],
    extra: (T, t, g, r) => splash(T, t, g, r, 1.1),
    touch: (T, t, g, r) => splash(T, t, g * 0.7, r, 0.35),
  },
  carpete: {
    name: 'Carpete',
    hard: 0.12,
    ring: 0.12,
    bounce: 0.12,
    modes: [
      [76, 0.045, 0.7],
      [132, 0.04, 0.9],
      [210, 0.034, 1],
      [335, 0.026, 0.9],
      [520, 0.016, 0.5],
    ],
    rub: [620, 0.6, 0.12, 0.06],
    touch: dust(800, 0.014, 0.6),
  },
  vidro: {
    name: 'Cacos de vidro',
    hard: 0.9,
    ring: 0.8,
    bounce: 0.35,
    modes: [
      [95, 0.034, 0.5],
      [190, 0.032, 0.7],
      [310, 0.028, 0.7],
    ],
    rub: [4200, 0.5, 0.16, 0.06],
    bits: { n: 42, seconds: 0.2, f: [2300, 11500], ring: [0.012, 0.07], gain: 0.13, spread: 2.6 },
    extra(T, t, g, r) {
      for (let i = 0; i < 4; i++)
        strike(T, t + between(r, 0.005, 0.16), body('vidro', between(r, 1900, 4200), between(r, 0.05, 0.16), { n: 5 }), {
          gain: 0.12 * g * r(),
          contact: 0.00004,
          detune: 0.05,
        });
    },
    touch: (T, t, g) => strike(T, t, body('vidro', 3100, 0.08, { n: 5 }), { gain: g * 0.6, contact: 0.00005 }),
  },
};
const surfaceNames = Object.fromEntries(Object.entries(SURFACES).map(([k, s]) => [k, s.name]));

/* ---------- passos ---------- */
interface Sole {
  name: string;
  /** segundos de contato: borracha macia espalha a pancada */ contact: number;
  modes: Mode[];
  weight: number;
  scuff: number;
}
const SOLES: Record<string, Sole> = {
  bota: {
    name: 'Bota',
    contact: 0.0013,
    modes: [
      [215, 0.036, 0.9],
      [395, 0.034, 1.1],
      [640, 0.026, 1],
      [1050, 0.018, 0.65],
      [1900, 0.01, 0.28],
      [3100, 0.006, 0.14],
    ],
    weight: 1.1,
    scuff: 1,
  },
  tenis: {
    name: 'Tênis',
    contact: 0.0024,
    modes: [
      [168, 0.034, 1],
      [310, 0.03, 1],
      [520, 0.02, 0.6],
      [860, 0.012, 0.25],
    ],
    weight: 0.82,
    scuff: 0.8,
  },
  sapato: {
    name: 'Sapato de salto',
    contact: 0.0006,
    modes: [
      [340, 0.026, 0.6],
      [820, 0.024, 0.9],
      [1580, 0.018, 1],
      [2750, 0.011, 0.6],
    ],
    weight: 0.8,
    scuff: 0.6,
  },
  descalco: {
    name: 'Descalço',
    contact: 0.0042,
    modes: [
      [142, 0.034, 1],
      [265, 0.024, 0.6],
    ],
    weight: 0.72,
    scuff: 0.5,
  },
  metal: {
    name: 'Armadura ou robô',
    contact: 0.0003,
    modes: [
      [176, 0.08, 0.9],
      [402, 0.12, 0.8],
      [917, 0.14, 0.8],
      [1630, 0.12, 0.6],
      [2790, 0.08, 0.4],
      [4300, 0.05, 0.2],
    ],
    weight: 1.4,
    scuff: 0.7,
  },
};
interface Gait {
  name: string;
  /** do calcanhar à ponta do pé */ roll: number;
  heel: number;
  toe: number;
  /** de um pé ao outro */ every: number;
  soft: number;
  drag: number;
}
const GAITS: Record<string, Gait> = {
  andar: { name: 'Andar', roll: 0.092, heel: 1, toe: 0.6, every: 0.54, soft: 1, drag: 0.5 },
  correr: { name: 'Correr', roll: 0.034, heel: 1.45, toe: 1.25, every: 0.33, soft: 0.8, drag: 1 },
  furtivo: { name: 'Andar em silêncio', roll: 0.15, heel: 0.2, toe: 0.16, every: 0.85, soft: 2.6, drag: 0.35 },
  pular: { name: 'Impulso do pulo', roll: 0.05, heel: 0.35, toe: 1.2, every: 0.8, soft: 1.2, drag: 1.4 },
  cair: { name: 'Cair em pé', roll: 0.026, heel: 2.3, toe: 1.7, every: 0.9, soft: 0.8, drag: 0.8 },
  derrapar: { name: 'Derrapar', roll: 0.05, heel: 0.35, toe: 0.4, every: 0.7, soft: 1.2, drag: 3.4 },
};
const names = <T extends { name: string }>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name]));

/** uma batida do pé: chão, sola, aspereza e o que estiver solto embaixo */
function footfall(T: Track, t: number, g: number, S: Surface, B: Sole, k: number, soft: number, r: Rnd): void {
  const P = between(r, 0.93, 1.07) / k ** 0.35,
    tc = (B.contact * soft * between(r, 0.85, 1.2)) / (0.62 + 0.38 * S.hard);
  strike(T, t, S.modes, { gain: 0.5 * g * k * B.weight, contact: tc, pitch: P, detune: 0.03 });
  strike(T, t, B.modes, { gain: 0.34 * g * (0.2 + 0.8 * S.hard) * B.weight, contact: tc, pitch: P, detune: 0.03 });
  const [f, q, a, d] = S.rub,
    hf = clamp(0.0022 / tc, 0.35, 2.2) ** 0.5;
  hiss(T, t, {
    gain: 0.8 * a * g * hf,
    attack: 0.0006 + tc * 0.5,
    decay: d,
    band: [
      ['faixa', f * between(r, 0.85, 1.2), f * 0.7, q],
      ['grave', Math.min(f * 4.5, 9500 * hf ** 0.5)],
    ],
  });
  if (S.bits) grains(T, t, { ...S.bits, n: Math.round(S.bits.n * between(r, 0.75, 1.25) * k ** 0.5), gain: S.bits.gain * g });
  S.extra?.(T, t, g, r);
}
/** segundos de um pé ao outro */
const pace = (p: Reader) => (p.n('ritmo') ? 60 / p.n('ritmo') : GAITS[p.s('movimento')].every);
export const STEP: Kind = {
  id: 'passo',
  name: 'Passos',
  note: 'Calcanhar, planta e ponta do pé sobre 17 pisos, com calçado, peso, equipamento e movimento',
  ctl: [
    pick('piso', 'Piso', surfaceNames),
    pick('calcado', 'Calçado', names(SOLES)),
    pick('movimento', 'Movimento', names(GAITS)),
    num('passos', 'Quantos passos', 1, 1, 24, 1),
    num('ritmo', 'Ritmo', 0, 0, 400, 5, 'passos/min', 'Zero deixa o ritmo natural do movimento'),
    num('peso', 'Peso da pessoa', 82, 20, 400, 1, 'kg'),
    num('equipamento', 'Equipamento', 0.3, 0, 1, 0.01, undefined, 'Roupa, alças e metais balançando'),
    num('molhado', 'Molhado', 0, 0, 1, 0.01),
    num('arrasto', 'Arrasto da sola', 1, 0, 2, 0.01),
  ],
  cycle: (p) => (p.n('passos') > 1 ? Math.round(p.n('passos')) * pace(p) : 0),
  make(T, p, r) {
    const S = SURFACES[p.s('piso')],
      B = SOLES[p.s('calcado')],
      gait = p.s('movimento'),
      G = GAITS[gait],
      k = (p.n('peso') / 82) ** 0.5,
      n = Math.round(p.n('passos')),
      every = pace(p),
      gear = p.n('equipamento'),
      wet = p.n('molhado'),
      LEAD = 0.003;
    for (let i = 0; i < n; i++) {
      const t = LEAD + i * every + (i ? between(r, -0.018, 0.018) * every : 0),
        // os dois pés nunca soam iguais
        g = (i % 2 ? 0.92 : 1) * between(r, 0.86, 1.1),
        roll = G.roll * between(r, 0.85, 1.2) * (gait === 'andar' ? clamp(every / G.every, 0.6, 1.3) : 1),
        toe = t + roll;
      footfall(T, t, G.heel * g, S, B, k, G.soft, r);
      footfall(T, toe, G.toe * g * between(r, 0.85, 1.12), S, B, k * 0.86, G.soft * 1.15, r);
      if (gait === 'cair') {
        // o outro pé e o corpo assentando
        footfall(T, t + between(r, 0.014, 0.03), G.heel * g * 0.8, S, B, k, G.soft, r);
        strike(
          T,
          t,
          [
            [46, 0.12, 1],
            [71, 0.1, 0.8],
          ],
          { gain: 0.5 * g * k, contact: 0.004 },
        );
      }
      // sola roçando entre o calcanhar e a ponta, e na saída
      const drag = p.n('arrasto') * B.scuff * G.drag * (0.3 + 0.7 * S.hard);
      if (drag > 0.02) {
        const f = S.rub[0] * 1.25,
          long = gait === 'derrapar' ? between(r, 0.28, 0.42) : roll * 1.2;
        scrape(T, gait === 'pular' ? t : toe - roll * 0.4, {
          seconds: long,
          f,
          to: f * (gait === 'derrapar' ? 0.6 : 1.2),
          q: 0.8,
          gain: 0.017 * drag * g,
          rough: 150,
        });
        scrape(T, toe + every * 0.3, { seconds: 0.07, f: f * 1.2, q: 0.8, gain: 0.006 * drag * g, rough: 180 });
        // borracha gritando em piso liso
        if (gait === 'derrapar' && S.hard >= 0.95 && B !== SOLES.metal && B !== SOLES.descalco) {
          const s = between(r, 1150, 1900);
          tone(T, toe, {
            f: s,
            to: s * between(r, 0.7, 1.3),
            seconds: long * 0.6,
            gain: 0.06 * g,
            attack: 0.02,
            wave: 'serra',
            vib: [between(r, 60, 110), 0.05],
            trem: [between(r, 70, 130), 0.7],
            release: 0.04,
          });
        }
      }
      if (wet > 0.02) splash(T, t + 0.002, 0.5 * wet * g * G.heel ** 0.5, r, 0.4 + 0.5 * wet);
      if (gear > 0.02) {
        const s = gear * (gait === 'furtivo' ? 0.35 : gait === 'andar' ? 0.8 : 1.4);
        hiss(T, t - 0.002, { gain: 0.02 * s, attack: roll * 0.8 + 0.02, decay: 0.16, band: [['faixa', 1400, 2600, 0.45]] });
        hiss(T, toe + 0.05, { gain: 0.013 * s, attack: 0.05, decay: 0.14, band: [['faixa', 2600, 1500, 0.5]] });
        for (let j = 0, m = Math.round(5 * s); j < m; j++) {
          const f = between(r, 1500, 4600);
          strike(
            T,
            t + 0.008 + between(r, 0, roll + 0.1),
            [
              [f, 0.03, 1],
              [f * 1.43, 0.022, 0.7],
              [f * 2.1, 0.014, 0.5],
            ],
            { gain: 0.02 * s * r(), contact: 0.0002 },
          );
        }
        strike(
          T,
          t + 0.012,
          [
            [230, 0.03, 1],
            [410, 0.022, 0.6],
          ],
          { gain: 0.05 * s, contact: 0.002, detune: 0.1 },
        );
      }
    }
    return { low: 52, wet: 0.55 };
  },
};

/* ---------- impactos ---------- */
interface Stuff {
  name: string;
  /** corpo que ressoa, para um objeto de uns 40 cm */ modes: Mode[];
  /** estalo do contato: [Hz, força, segundos] */ snap: [number, number, number];
  /** pedaços que voam */ bits?: Omit<GrainOpts, 'gain' | 'n'> & { n: number; gain: number };
  hard: number;
  extra?: (T: Track, t: number, g: number, r: Rnd, size: number) => void;
}
const STUFF: Record<string, Stuff> = {
  concreto: {
    name: 'Concreto',
    hard: 1,
    modes: [
      [210, 0.03, 0.8],
      [440, 0.028, 1],
      [860, 0.02, 0.7],
      [1700, 0.012, 0.4],
    ],
    snap: [3600, 0.9, 0.03],
    bits: { n: 46, seconds: 0.55, f: [1400, 7600], ring: [0.003, 0.014], gain: 0.16, spread: 3 },
  },
  tijolo: {
    name: 'Tijolo e reboco',
    hard: 0.9,
    modes: [
      [260, 0.03, 0.9],
      [540, 0.028, 1],
      [1050, 0.018, 0.6],
    ],
    snap: [2900, 0.85, 0.034],
    bits: { n: 60, seconds: 0.6, f: [1000, 5800], ring: [0.003, 0.016], gain: 0.18, spread: 2.8 },
  },
  metal: {
    name: 'Chapa de metal',
    hard: 1,
    modes: [
      [236, 0.36, 0.45],
      [417, 0.5, 0.6],
      [742, 0.6, 0.8],
      [1210, 0.62, 0.9],
      [1893, 0.55, 0.9],
      [2790, 0.45, 0.8],
      [4120, 0.32, 0.6],
      [6050, 0.2, 0.4],
      [8400, 0.12, 0.25],
    ],
    snap: [5200, 0.7, 0.014],
  },
  aco: {
    name: 'Aço grosso',
    hard: 1,
    modes: [
      [380, 0.2, 0.4],
      [905, 0.5, 0.7],
      [1840, 0.85, 1],
      [3115, 0.9, 1],
      [4680, 0.6, 0.75],
      [6900, 0.4, 0.45],
      [9800, 0.2, 0.2],
    ],
    snap: [6400, 0.6, 0.01],
  },
  madeira: {
    name: 'Madeira',
    hard: 0.75,
    modes: [
      [148, 0.06, 0.7],
      [272, 0.06, 1],
      [430, 0.05, 1],
      [715, 0.034, 0.7],
      [1240, 0.02, 0.4],
    ],
    snap: [2100, 0.65, 0.024],
    bits: { n: 22, seconds: 0.24, f: [900, 4800], ring: [0.004, 0.018], gain: 0.14, spread: 2.6 },
  },
  vidro: {
    name: 'Vidro',
    hard: 1,
    modes: body('vidro', 940, 0.22, { damp: 0.4 }),
    snap: [6800, 0.8, 0.02],
    bits: { n: 60, seconds: 0.7, f: [2400, 12000], ring: [0.01, 0.06], gain: 0.15, spread: 2.4 },
    extra(T, t, g, r) {
      for (let i = 0; i < 16; i++) {
        const u = t + 0.03 + r() ** 1.3 * 0.85;
        strike(T, u, body('vidro', between(r, 1600, 4800), between(r, 0.05, 0.24), { n: 6, damp: 0.35 }), {
          gain: 0.3 * g * r() ** 1.6,
          contact: 0.00004,
          detune: 0.06,
        });
      }
    },
  },
  cristal: {
    name: 'Cristal',
    hard: 1,
    modes: body('sino', 1480, 0.9, { damp: 0.5, tilt: 0.3 }),
    snap: [7400, 0.6, 0.016],
    bits: { n: 30, seconds: 0.7, f: [3200, 12500], ring: [0.03, 0.14], gain: 0.13, spread: 2.2 },
    extra(T, t, g, r) {
      for (let i = 0; i < 9; i++)
        strike(T, t + 0.02 + r() * 0.6, body('sino', between(r, 2100, 5200), between(r, 0.2, 0.6), { n: 5 }), {
          gain: 0.16 * g * r(),
          contact: 0.00004,
          detune: 0.02,
        });
    },
  },
  plastico: {
    name: 'Plástico',
    hard: 0.6,
    modes: [
      [310, 0.03, 0.8],
      [690, 0.028, 1],
      [1240, 0.018, 0.6],
    ],
    snap: [2400, 0.5, 0.014],
  },
  terra: {
    name: 'Terra',
    hard: 0.25,
    modes: [
      [74, 0.05, 1],
      [138, 0.04, 0.8],
    ],
    snap: [720, 0.8, 0.05],
    bits: { n: 70, seconds: 0.75, f: [600, 4200], ring: [0.002, 0.012], gain: 0.13, spread: 2.6, when: (u) => u ** 1.1 },
  },
  areia: {
    name: 'Areia',
    hard: 0.12,
    modes: [
      [62, 0.06, 1],
      [110, 0.045, 0.6],
    ],
    snap: [1300, 0.8, 0.09],
    bits: { n: 120, seconds: 0.6, f: [1600, 8800], ring: [0.0015, 0.005], gain: 0.1, when: (u) => u },
  },
  agua: {
    name: 'Água',
    hard: 0.2,
    modes: [
      [92, 0.05, 0.6],
      [180, 0.04, 0.4],
    ],
    snap: [1700, 0.7, 0.05],
    extra(T, t, g, r, size) {
      splash(T, t, 1.3 * g, r, 1 + size * 0.8);
      tone(T, t + 0.03, {
        f: 210 / (0.6 + size * 0.5),
        to: 620 / (0.6 + size * 0.5),
        seconds: 0.09,
        gain: 0.34 * g,
        attack: 0.012,
        decay: 0.11,
      });
    },
  },
  carne: {
    name: 'Corpo',
    hard: 0.15,
    modes: [
      [82, 0.05, 1],
      [146, 0.045, 0.95],
      [262, 0.03, 0.55],
    ],
    snap: [1250, 0.5, 0.022],
    extra(T, t, g, r) {
      hiss(T, t + 0.002, { gain: 0.4 * g, attack: 0.002, decay: 0.05, band: [['faixa', 2300, 900, 0.9]] });
      hiss(T, t + 0.012, { gain: 0.22 * g, attack: 0.008, decay: 0.09, band: [['faixa', 700, 1700, 1.6]] });
      for (let i = 0; i < 5; i++) bubble(T, t + 0.014 + between(r, 0, 0.07), between(r, 420, 1500), 0.1 * g * r());
    },
  },
  colete: {
    name: 'Colete e capacete',
    hard: 0.7,
    modes: [
      [118, 0.04, 0.9],
      [330, 0.04, 0.8],
      [1180, 0.06, 0.8],
      [2260, 0.08, 0.7],
      [3650, 0.06, 0.5],
    ],
    snap: [3200, 0.6, 0.018],
    extra: (T, t, g) => hiss(T, t + 0.004, { gain: 0.2 * g, attack: 0.004, decay: 0.08, band: [['faixa', 1500, 900, 0.6]] }),
  },
};
export const HIT: Kind = {
  id: 'impacto',
  name: 'Impacto',
  note: 'Bala, pancada, lâmina, arranhão ou quebra em 14 materiais, com os pedaços que voam',
  ctl: [
    pick('material', 'Material', names(STUFF)),
    pick('tipo', 'Tipo', { bala: 'Bala', batida: 'Pancada', lamina: 'Lâmina', arranhao: 'Arranhão', quebra: 'Quebrar' }),
    num('forca', 'Força', 1, 0.1, 3, 0.01),
    num('tamanho', 'Tamanho do objeto', 40, 2, 400, 1, 'cm', 'Objeto maior soa mais grave e por mais tempo'),
    num('pedacos', 'Pedaços voando', 1, 0, 3, 0.01),
    num('grave', 'Peso do grave', 1, 0, 2, 0.01),
  ],
  make(T, p, r) {
    const M = STUFF[p.s('material')],
      kind = p.s('tipo'),
      F = p.n('forca'),
      size = p.n('tamanho') / 40,
      pitch = size ** -0.42,
      long = size ** 0.3,
      t = 0.003,
      modes = M.modes.map(([f, d, a]): Mode => [f, d * long, a]),
      ring = (at: number, g: number, contact: number, q = 1) => strike(T, at, modes, { gain: g, contact, pitch: pitch * q, detune: 0.02 }),
      [sf, sg, sd] = M.snap;
    if (kind === 'arranhao') {
      const s = 0.25 + 0.35 * F;
      scrape(T, t, { seconds: s, f: sf * 0.7, to: sf * 1.1, q: 1.6, gain: 0.34 * F, rough: 220 });
      for (let i = 0; i < 26; i++) ring(t + (s * i) / 26 + between(r, 0, 0.01), 0.05 * F * r(), 0.0002, between(r, 0.96, 1.05));
      return { low: 80, wet: 0.6 };
    }
    const tc = kind === 'bala' ? 0.00004 : kind === 'lamina' ? 0.00006 : 0.0004 + (1 - M.hard) * 0.004,
      hard = kind === 'bala' ? 1.2 : 1;
    ring(t, 0.42 * F * hard, tc);
    hiss(T, t, {
      gain: sg * F * (kind === 'batida' ? 0.45 : 0.95),
      attack: 0.0002 + tc,
      decay: sd * (kind === 'batida' ? 1.4 : 1),
      band: [['faixa', sf, sf * 0.6, 0.55]],
    });
    strike(
      T,
      t,
      [
        [96, 0.05, 1],
        [172, 0.04, 0.7],
      ],
      { gain: 0.42 * F * p.n('grave') * (kind === 'lamina' ? 0.3 : 1), contact: 0.0015, pitch: size ** -0.25 },
    );
    if (kind === 'bala') {
      // a bala entra a centenas de metros por segundo: um estalo seco antes de tudo
      blast(T, t, { gain: 0.55 * F, tau: 0.00016, b: 1.2 });
      hiss(T, t, {
        gain: 0.6 * F,
        attack: 0.0001,
        decay: 0.012,
        band: [
          ['agudo', 2600],
          ['grave', 13000],
        ],
      });
    } else if (kind === 'lamina') {
      const f = between(r, 2350, 3100);
      strike(
        T,
        t,
        [
          [f, 0.7, 0.7],
          [f * 1.52, 0.55, 0.6],
          [f * 2.31, 0.4, 0.5],
          [f * 3.4, 0.24, 0.35],
        ],
        { gain: 0.16 * F, contact: 0.00004, detune: 0.01 },
      );
      scrape(T, t - 0.002, { seconds: 0.09, f: 5200, to: 3400, q: 1.2, gain: 0.13 * F, rough: 400 });
    } else if (kind === 'quebra') {
      const len = 0.3 + 0.35 * size ** 0.5;
      for (let i = 0; i < 9; i++) {
        const u = t + between(r, 0.004, 0.05) + len * r() ** 1.7;
        ring(u, 0.26 * F * r(), tc, between(r, 1, 1.9));
        hiss(T, u, {
          gain: 0.45 * sg * F * r(),
          attack: 0.0003,
          decay: sd * 1.3,
          band: [['faixa', sf * between(r, 0.6, 1.2), undefined, 0.7]],
        });
      }
    }
    const more = p.n('pedacos') * (kind === 'quebra' ? 2.4 : kind === 'bala' ? 1 : 0.3);
    if (more > 0.02 && M.bits)
      grains(T, t + 0.006, {
        ...M.bits,
        n: Math.round(M.bits.n * more),
        seconds: M.bits.seconds * (kind === 'quebra' ? 1.5 : 1),
        gain: M.bits.gain * F,
      });
    M.extra?.(T, t, F * (kind === 'batida' ? 0.4 : 1) * (kind === 'quebra' ? 1.4 : 1), r, size);
    return { drive: kind === 'bala' ? 0.35 : 0.1, hard: 3, low: 40, wet: 0.7 };
  },
};
export { splash };
