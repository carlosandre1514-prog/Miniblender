/**
 * Armas: disparo, recarga, cápsula e bala passando.
 * O disparo parte da munição de verdade. A pólvora que sobra na boca do cano diz o tamanho da explosão, e o tamanho diz a duração do choque:
 * por isso um .338 soa grave e longo e uma 9 mm soa curta e seca sem nenhum ajuste à mão.
 */
import { RATE, type Rnd, between, clamp, samples } from './dsp.ts';
import { type Kind, type Reader, num, pick } from './kind.ts';
import { SURFACES, type Surface } from './floor.ts';
import {
  type Mode,
  SOUND_SPEED,
  type Track,
  blast,
  body,
  bubble,
  crackTime,
  grains,
  hiss,
  nwave,
  scrape,
  strike,
  tone,
} from './sources.ts';

/* ---------- disparo ---------- */
export type Action = 'nenhuma' | 'ak' | 'ar' | 'submetralhadora' | 'pistola' | 'metralhadora';
/** raio de explosão: energia que sobra na boca do cano contra a pressão do ar */
export function charge(p: { powder: number; bullet: number; speed: number; barrel: number }) {
  const chem = p.powder * 3900,
    kinetic = 0.5 * (p.bullet / 1000) * p.speed ** 2,
    rest = Math.max(chem * 0.1, chem * 0.72 - kinetic) * clamp(1 + (400 - p.barrel) / 1500, 0.72, 1.5),
    L = Math.cbrt(rest / 101325);
  return { joules: kinetic, rest, L, tau: (L / SOUND_SPEED) * 1.25 };
}
const RECEIVER: Record<
  Exclude<Action, 'nenhuma'>,
  { back: Mode[]; front: Mode[]; at: [number, number]; g: [number, number]; spring: number }
> = {
  // chapa estampada e transportador pesado: batida cheia, com muito agudo solto
  ak: {
    back: [
      [205, 0.05, 0.8],
      [418, 0.055, 0.9],
      [905, 0.05, 0.8],
      [1330, 0.045, 0.9],
      [2140, 0.04, 0.9],
      [3260, 0.035, 0.8],
      [4720, 0.026, 0.6],
      [6900, 0.018, 0.4],
    ],
    front: [
      [248, 0.045, 0.7],
      [560, 0.05, 0.9],
      [1180, 0.05, 1],
      [1770, 0.05, 1],
      [2680, 0.045, 1],
      [3950, 0.034, 0.8],
      [5600, 0.026, 0.6],
      [8100, 0.016, 0.4],
    ],
    at: [0.31, 0.84],
    g: [1.1, 0.6],
    spring: 0.12,
  },
  // alumínio e mola na coronha: mais fino, com a mola cantando
  ar: {
    back: [
      [290, 0.045, 0.7],
      [640, 0.04, 0.7],
      [1520, 0.035, 0.6],
      [2850, 0.03, 0.5],
      [4400, 0.02, 0.4],
    ],
    front: [
      [520, 0.03, 0.6],
      [1650, 0.035, 0.9],
      [2780, 0.034, 1],
      [4150, 0.028, 0.9],
      [6300, 0.02, 0.6],
      [8800, 0.014, 0.4],
    ],
    at: [0.36, 0.78],
    g: [0.9, 0.6],
    spring: 0.5,
  },
  submetralhadora: {
    back: [
      [340, 0.04, 0.7],
      [980, 0.035, 0.7],
      [2050, 0.03, 0.6],
      [3600, 0.022, 0.5],
    ],
    front: [
      [460, 0.035, 0.7],
      [1420, 0.036, 1],
      [2560, 0.034, 1],
      [4300, 0.026, 0.8],
      [6700, 0.018, 0.5],
    ],
    at: [0.34, 0.82],
    g: [0.6, 0.6],
    spring: 0.18,
  },
  pistola: {
    back: [
      [720, 0.025, 0.6],
      [1950, 0.028, 0.9],
      [3400, 0.024, 0.9],
      [5200, 0.018, 0.6],
    ],
    front: [
      [880, 0.024, 0.6],
      [2300, 0.028, 1],
      [3900, 0.026, 1],
      [6100, 0.02, 0.7],
      [9000, 0.012, 0.4],
    ],
    at: [0.26, 0.62],
    g: [0.4, 0.45],
    spring: 0.1,
  },
  metralhadora: {
    back: [
      [165, 0.06, 1],
      [370, 0.055, 1],
      [820, 0.05, 0.9],
      [1640, 0.045, 0.8],
      [2900, 0.035, 0.6],
    ],
    front: [
      [215, 0.055, 1],
      [610, 0.055, 1],
      [1290, 0.05, 1],
      [2350, 0.045, 0.9],
      [3900, 0.034, 0.7],
      [6000, 0.022, 0.4],
    ],
    at: [0.3, 0.8],
    g: [1.1, 0.8],
    spring: 0.1,
  },
};
/** ferrolho indo e voltando depois do tiro */
function cycle(T: Track, t: number, a: Exclude<Action, 'nenhuma'>, gain: number, turn: number, r: Rnd): void {
  const A = RECEIVER[a],
    clack = (at: number, M: Mode[], g: number, tc: number, f: number) => {
      // peças com folga: o golpe é um punhado de batidas em poucos milésimos, com mais ruído do que nota
      for (const [o, k] of [
        [0, 1],
        [between(r, 0.0012, 0.0026), 0.55],
        [between(r, 0.004, 0.0075), 0.4],
      ])
        strike(
          T,
          at + o,
          M.map(([q, d, h]): Mode => [q, d * between(r, 0.55, 0.9), h]),
          { gain: g * k * between(r, 0.8, 1.1), contact: tc, detune: 0.03 },
        );
      hiss(T, at, { gain: g * 0.95, attack: 0.0004, decay: 0.022, band: [['faixa', f, f * 0.6, 0.45]] });
      strike(
        T,
        at,
        [
          [92, 0.035, 1],
          [148, 0.03, 0.8],
        ],
        { gain: g * 0.7, contact: 0.0012, detune: 0.05 },
      );
    };
  clack(t + A.at[0] * turn * between(r, 0.97, 1.03), A.back, gain * A.g[0] * between(r, 0.85, 1.1), 0.00022, 2300);
  clack(t + A.at[1] * turn * between(r, 0.98, 1.02), A.front, gain * A.g[1] * between(r, 0.9, 1.1), 0.00014, 3300);
  if (A.spring) {
    const f = between(r, 1080, 1160);
    tone(T, t + A.at[0] * turn, {
      f,
      to: f * 0.86,
      seconds: 0.2,
      gain: gain * 0.05 * A.spring,
      decay: 0.22,
      vib: [31, 0.02],
      fm: [2.76, 0.8, 0.2],
    });
  }
  if (a === 'metralhadora')
    grains(T, t, { n: 12, seconds: turn * 0.9, f: [1800, 6800], ring: [0.004, 0.014], gain: gain * 0.35, when: (u) => u });
}

/** o ar atrás do choque: puxa por um instante, empurra devagar e assenta */
function swing(T: Track, t: number, gain: number, pull: number, back: number): void {
  const n = samples(pull + back * 2.2),
    x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const q = i / RATE,
      u = (q - pull) / back;
    x[i] =
      q < pull
        ? -(Math.sin((Math.PI * q) / pull) ** 0.7)
        : u < 1
          ? 0.66 * Math.sin(Math.PI * u ** 0.8)
          : -0.12 * Math.sin((Math.PI * (u - 1)) / 1.2);
  }
  T.mix(x, t, gain);
}

export const SHOT: Kind = {
  id: 'disparo',
  name: 'Disparo',
  note: 'Tiro calculado a partir da munição, do cano, da ação da arma, do lugar e da distância',
  ctl: [
    num('calibre', 'Calibre', 7.9, 4.5, 20, 0.1, 'mm'),
    num('bala', 'Peso da bala', 7.9, 1, 60, 0.1, 'g'),
    num('comprimento', 'Comprimento da bala', 26.8, 6, 70, 0.1, 'mm'),
    num('velocidade', 'Velocidade', 715, 180, 1200, 5, 'm/s', 'Acima de 343 m/s a bala estala no ar'),
    num('polvora', 'Pólvora', 1.63, 0.05, 16, 0.01, 'g', 'Mais pólvora: explosão maior e mais grave'),
    num('cano', 'Cano', 415, 40, 900, 5, 'mm', 'Cano curto solta mais pressão'),
    pick('acao', 'Ação', {
      ak: 'Fuzil AK',
      ar: 'Fuzil AR',
      submetralhadora: 'Submetralhadora',
      pistola: 'Pistola',
      metralhadora: 'Metralhadora',
      nenhuma: 'Sem ciclo (ferrolho, bomba, alavanca)',
    }),
    num('cadencia', 'Cadência', 600, 200, 1500, 10, 'tiros/min'),
    num('tiros', 'Tiros seguidos', 1, 1, 30, 1),
    num('supressor', 'Supressor', 0, 0, 1, 0.01),
    pick('posicao', 'Quem ouve', { atirador: 'Perto do atirador ou de lado', alvo: 'Na direção do tiro' }),
    num('corpo', 'Peso do grave', 1, 0, 2, 0.01),
    num('estalo', 'Estalo', 1, 0, 2, 0.01),
    num('gas', 'Sopro dos gases', 1, 0, 2, 0.01),
    num('mecanica', 'Som da mecânica', 1, 0, 3, 0.01),
    num('gravacao', 'Microfone no limite', 0.6, 0, 1, 0.01, undefined, 'Tiro real satura o gravador; é o que dá a pegada'),
  ],
  make(T, p, r, { distance }) {
    const speed = p.n('velocidade'),
      { L, tau } = charge({ powder: p.n('polvora'), bullet: p.n('bala'), speed, barrel: p.n('cano') }),
      quiet = p.n('supressor'),
      k = L / 0.28,
      n = Math.round(p.n('tiros')),
      turn = 60 / p.n('cadencia'),
      act = p.s('acao') as Action,
      ahead = p.s('posicao') === 'alvo',
      snap = p.n('estalo'),
      gas = p.n('gas'),
      // carga pequena sopra bem menos do que estala
      blow = gas * clamp(k, 0.4, 1.7) ** 2.2,
      heavy = p.n('corpo'),
      near = clamp(1 / (1 + distance / 6), 0, 1),
      mach = speed / SOUND_SPEED,
      LEAD = 0.004,
      // na direção do tiro o estalo da bala chega antes da explosão
      gap = ahead && mach > 1 ? Math.max(0, distance / SOUND_SPEED - distance / (speed * 0.88)) : 0,
      hush = 10 ** ((-26 * quiet) / 20),
      far = ahead && distance > 4 && mach > 1 ? clamp(9 / distance, 0.05, 1) : 1;
    for (let i = 0; i < n; i++) {
      const t = LEAD + i * turn * (i ? between(r, 0.985, 1.015) : 1),
        b = t + gap,
        g = between(r, 0.94, 1.06) * far,
        // choque
        w = tau * between(r, 0.94, 1.06) * (1 + 1.1 * quiet),
        rise = 0.00002 + 0.0006 * quiet;
      blast(T, b - tau * 0.55, { gain: 0.1 * g * hush, tau: w * 0.4, rise: 0.0001 });
      blast(T, b, { gain: g * hush, tau: w, b: 0.9, rise });
      // o choque bate no chão, no corpo da arma e no rosto: uma fileira de pancadas nos primeiros milésimos, cada vez mais macias
      let s = -1;
      for (let j = 0, at = b + w * 0.62; j < 7; j++) {
        blast(T, at, {
          gain: s * g * hush * 0.8 * 0.72 ** j * between(r, 0.7, 1.2) * (0.6 + 0.4 * snap),
          tau: w * between(r, 0.26, 0.6),
          b: 1.2,
          rise: rise + 0.00003 * j,
        });
        at += w * between(r, 0.45, 1.05);
        s = r() < 0.78 ? -s : s;
      }
      const floor = b + between(r, 0.0082, 0.0098) + 0.0035 * Math.min(1, distance / 30);
      blast(T, floor, { gain: 0.34 * g * hush, tau: w * 1.15, b: 1, rise: 0.00012 });
      blast(T, floor + w * 0.8, { gain: -0.2 * g * hush, tau: w * 0.5, b: 1.2, rise: 0.0001 });
      // gases: jato violento e curto, depois a nuvem queimando
      const top = clamp(8200 / k ** 0.45, 3800, 13000) * (1 - 0.72 * quiet);
      hiss(T, b, {
        gain: 1.45 * g * blow * hush * (0.55 + 0.45 * snap),
        attack: 0.0002 + 0.002 * quiet,
        decay: 0.048 * k ** 0.5 * (1 + 0.6 * quiet),
        band: [
          ['grave', top, top * 0.24],
          ['agudo', 190],
        ],
      });
      hiss(T, b + 0.0008, {
        gain: 0.45 * g * blow * hush * snap,
        attack: 0.0002,
        decay: 0.012,
        band: [['faixa', 3600 / k ** 0.3, 2300 / k ** 0.3, 0.5]],
      });
      hiss(T, b + 0.002, {
        gain: 0.2 * g * blow * (hush * 0.8 + 0.1 * quiet),
        attack: 0.004,
        decay: 0.16 * k ** 0.5,
        band: [
          ['grave', 3800 / k ** 0.35, 620],
          ['agudo', 90],
        ],
      });
      if (quiet > 0.05) hiss(T, b, { gain: 0.16 * quiet * g * gas, attack: 0.003, decay: 0.09, band: [['faixa', 1700, 700, 0.5]] });
      // corpo: depois do choque o ar é puxado para trás e volta, cada vez mais devagar
      const f = 24 / k ** 0.6,
        push = g * heavy * clamp(k, 0.4, 1.5) * (0.1 * quiet + hush);
      swing(T, b + w * 0.8, 0.62 * push, 0.0072 * k ** 0.5, 0.034 * k ** 0.5);
      tone(T, b + 0.002, { f: f * 6.2, to: f * 2.4, seconds: 0.12, gain: 0.3 * push, attack: 0.002, decay: 0.1, phase: 0.5 });
      // estalo da bala
      if (mach > 1.02) {
        const miss = ahead ? 1.6 : 1 + distance * 0.5,
          c = crackTime(p.n('calibre') / 1000, p.n('comprimento') / 1000, mach, miss),
          q = ahead ? between(r, 0.9, 1.05) : 0.2 * near * snap;
        nwave(T, ahead ? t : b + 0.0004, { gain: q, T: c });
        if (ahead) {
          nwave(T, t + between(r, 0.0021, 0.0036), { gain: -q * 0.5, T: c * 1.1 });
          nwave(T, t + between(r, 0.006, 0.009), { gain: q * 0.3, T: c * 1.3 });
          hiss(T, t, { gain: 0.34 * snap, attack: 0.0002, decay: 0.05, band: [['faixa', 5200, 1600, 0.5]] });
        }
      }
      if (act !== 'nenhuma' && near > 0.05) cycle(T, b, act, 0.36 * p.n('mecanica') * near * (1 - 0.55 * quiet), turn, r);
    }
    const d = p.n('gravacao');
    return {
      drive: (0.2 + d * 0.8) * clamp(k, 0.35, 1.2) ** 1.8 * (1 - 0.75 * quiet),
      hard: 4.5,
      low: 22,
      squash: 0.3 + 0.5 * d,
      level: 1 - 0.5 * quiet,
    };
  },
};

/* ---------- recarga e manuseio ---------- */
interface Feel {
  /** altura dos metais */ pitch: number;
  /** quanto o metal canta */ ring: number;
  weight: number;
}
const FEEL: Record<string, Feel> = {
  ak: { pitch: 0.86, ring: 1.3, weight: 1.15 },
  ar: { pitch: 1.05, ring: 0.85, weight: 1 },
  submetralhadora: { pitch: 1.18, ring: 1, weight: 0.85 },
  pistola: { pitch: 1.42, ring: 0.8, weight: 0.7 },
  escopeta: { pitch: 0.8, ring: 1, weight: 1.2 },
  ferrolho: { pitch: 0.92, ring: 1.15, weight: 1.1 },
  revolver: { pitch: 1.3, ring: 1.2, weight: 0.75 },
};
const METAL = body('chapa', 780, 0.034, { damp: 0.3, tilt: 0.2, n: 10 }),
  LATCH: Mode[] = [
    [2300, 0.01, 0.7],
    [3450, 0.011, 1],
    [5100, 0.009, 0.8],
    [7600, 0.006, 0.5],
  ];
/** peças de metal com folga batendo: um punhado de micropancadas, com mais ruído do que nota */
function clank(
  T: Track,
  t: number,
  g: number,
  F: Feel,
  r: Rnd,
  o: { pitch?: number; hard?: number; body?: number; n?: number; spread?: number } = {},
): void {
  const P = (o.pitch ?? 1) * F.pitch,
    hard = o.hard ?? 0.7,
    n = o.n ?? 3;
  for (let i = 0; i < n; i++) {
    const at = t + (i ? between(r, 0.0015, o.spread ?? 0.009) * i : 0),
      k = i ? between(r, 0.2, 0.6) / i ** 0.4 : 1,
      q = P * between(r, 0.88, 1.14);
    strike(
      T,
      at,
      METAL.map(([f, d, a]): Mode => [f, d * between(r, 0.5, 1.1), a * between(r, 0.4, 1.3)]),
      { gain: 0.24 * g * k * F.ring, contact: 0.00007 + 0.0005 * (1 - hard), pitch: q, detune: 0.05 },
    );
    hiss(T, at, {
      gain: 0.62 * g * k,
      attack: 0.0002 + 0.0006 * (1 - hard),
      decay: between(r, 0.008, 0.02),
      band: [['faixa', 2700 * q * (0.6 + 0.6 * hard), 1700 * q, 0.5]],
    });
  }
  if (o.body)
    strike(
      T,
      t,
      [
        [290, 0.03, 0.8],
        [430, 0.03, 1],
        [610, 0.024, 0.8],
      ],
      { gain: 0.34 * o.body * g * F.weight, contact: 0.0005, pitch: 0.55 + 0.45 * P, detune: 0.05 },
    );
}
const click = (T: Track, t: number, g: number, F: Feel, pitch = 1): void => {
  strike(T, t, LATCH, { gain: 0.34 * g, contact: 0.00006, pitch: pitch * F.pitch, detune: 0.04 });
  hiss(T, t, { gain: 0.3 * g, attack: 0.0001, decay: 0.006, band: [['faixa', 4000 * pitch * F.pitch, undefined, 0.6]] });
};
type Move =
  | 'trava'
  | 'sai'
  | 'entra'
  | 'encaixa'
  | 'puxa'
  | 'fecha'
  | 'seco'
  | 'seletor'
  | 'cartucho'
  | 'bomba-tras'
  | 'bomba-frente'
  | 'tambor'
  | 'martelo'
  | 'mao';
const MOVES: Record<Move, (T: Track, t: number, g: number, F: Feel, r: Rnd) => void> = {
  trava(T, t, g, F, r) {
    click(T, t, 0.8 * g, F);
    click(T, t + between(r, 0.012, 0.02), 0.5 * g, F, 0.8);
  },
  sai(T, t, g, F, r) {
    clank(T, t + 0.008, 0.42 * g, F, r, { pitch: 0.9, hard: 0.5 });
    scrape(T, t + 0.01, { seconds: 0.1, f: 1500 * F.pitch, to: 2600 * F.pitch, q: 0.8, gain: 0.08 * g, rough: 260 });
    clank(T, t + between(r, 0.09, 0.115), 0.5 * g, F, r, { pitch: 1.05, hard: 0.55, n: 4, spread: 0.014 });
  },
  entra(T, t, g, F, r) {
    clank(T, t, 0.45 * g, F, r, { pitch: 1.05, hard: 0.55 });
    scrape(T, t + 0.012, { seconds: 0.11, f: 2400 * F.pitch, to: 1500 * F.pitch, q: 0.7, gain: 0.085 * g, rough: 240 });
    for (let i = 0; i < 3; i++) clank(T, t + 0.025 + between(r, 0, 0.08), 0.18 * g, F, r, { pitch: between(r, 1, 1.4), hard: 0.6, n: 2 });
  },
  encaixa(T, t, g, F, r) {
    clank(T, t, 1.05 * g, F, r, { hard: 0.75, body: 1, n: 4, spread: 0.007 });
    click(T, t + between(r, 0.014, 0.022), 0.9 * g, F, 0.9);
  },
  puxa(T, t, g, F, r) {
    clank(T, t, 0.4 * g, F, r, { pitch: 1.1, hard: 0.5, n: 2 });
    scrape(T, t + 0.004, { seconds: 0.11, f: 1900 * F.pitch, to: 3200 * F.pitch, q: 0.9, gain: 0.12 * g, rough: 330 });
    clank(T, t + 0.115, 0.85 * g, F, r, { pitch: 0.92, hard: 0.7, body: 0.7 });
  },
  fecha(T, t, g, F, r) {
    scrape(T, t - 0.042, { seconds: 0.045, f: 3000 * F.pitch, to: 2000 * F.pitch, q: 0.9, gain: 0.14 * g, rough: 380 });
    clank(T, t, 1.35 * g, F, r, { pitch: 1.04, hard: 0.9, body: 1.2, n: 5, spread: 0.006 });
    clank(T, t + between(r, 0.018, 0.03), 0.3 * g, F, r, { pitch: 1.2, hard: 0.7, n: 2 });
  },
  seco(T, t, g, F, r) {
    click(T, t, 1.1 * g, F, 0.86);
    clank(T, t + 0.0012, 0.4 * g, F, r, { pitch: 1.15, hard: 0.8, n: 2, body: 0.35 });
  },
  seletor(T, t, g, F, r) {
    scrape(T, t, { seconds: 0.03, f: 3300 * F.pitch, q: 1.2, gain: 0.07 * g, rough: 420 });
    clank(T, t + 0.03, 0.6 * g, F, r, { pitch: 1.12, hard: 0.8, n: 2 });
    click(T, t + 0.031, 0.8 * g, F, 0.75);
  },
  cartucho(T, t, g, F, r) {
    clank(T, t, 0.22 * g, F, r, { pitch: 1.2, hard: 0.3, n: 2 });
    scrape(T, t + 0.004, { seconds: 0.08, f: 1600, to: 2600, q: 0.9, gain: 0.12 * g, rough: 250 });
    clank(T, t + 0.085, 0.7 * g, F, r, { pitch: 1.05, hard: 0.6, body: 0.6 });
    click(T, t + 0.085 + between(r, 0.018, 0.03), 0.6 * g, F, 0.85);
  },
  'bomba-tras'(T, t, g, F, r) {
    scrape(T, t, { seconds: 0.09, f: 1400, to: 2500, q: 0.7, gain: 0.2 * g, rough: 340 });
    clank(T, t + 0.09, 1.1 * g, F, r, { pitch: 0.92, hard: 0.75, body: 1.1, n: 4, spread: 0.008 });
  },
  'bomba-frente'(T, t, g, F, r) {
    scrape(T, t, { seconds: 0.08, f: 2400, to: 1500, q: 0.7, gain: 0.18 * g, rough: 340 });
    clank(T, t + 0.08, 1.3 * g, F, r, { pitch: 1.05, hard: 0.85, body: 1.2, n: 5, spread: 0.006 });
  },
  tambor(T, t, g, F, r) {
    for (let i = 0; i < 9; i++)
      click(T, t + 0.3 * (i / 9) ** 1.25 + between(r, 0, 0.004), 0.6 * g * (1 - i / 14), F, between(r, 1.02, 1.2));
    clank(T, t + 0.33, 0.7 * g, F, r, { hard: 0.8, body: 0.5 });
  },
  martelo(T, t, g, F) {
    click(T, t, 0.7 * g, F, 0.95);
    click(T, t + 0.045, 1 * g, F, 0.82);
  },
  mao(T, t, g, F, r) {
    hiss(T, t, {
      gain: 0.07 * g,
      attack: 0.03,
      decay: 0.12,
      band: [
        ['faixa', 1700, 1000, 0.5],
        ['agudo', 500],
      ],
    });
    // peças soltas chacoalhando na mão
    for (let i = 0; i < 5; i++) clank(T, t + between(r, 0, 0.16), 0.07 * g * r(), F, r, { pitch: between(r, 0.9, 1.6), hard: 0.6, n: 1 });
  },
};
type Step = [number, Move, number?];
/** sequências completas; o tempo vai de 0 a 1 e se ajusta à duração pedida */
const HANDLING: Record<string, Record<string, Step[]>> = {
  carregador: {
    completa: [
      [0, 'mao', 0.8],
      [0.06, 'trava'],
      [0.09, 'sai'],
      [0.2, 'mao'],
      [0.44, 'entra', 0.9],
      [0.52, 'encaixa'],
      [0.66, 'mao', 0.7],
      [0.78, 'puxa'],
      [0.93, 'fecha'],
    ],
    tatica: [
      [0, 'mao', 0.8],
      [0.1, 'trava'],
      [0.15, 'sai'],
      [0.35, 'mao'],
      [0.72, 'entra', 0.9],
      [0.86, 'encaixa'],
      [0.95, 'mao', 0.4],
    ],
    tirar: [
      [0, 'trava'],
      [0.12, 'sai'],
    ],
    por: [
      [0, 'entra'],
      [0.5, 'encaixa'],
    ],
    engatilhar: [
      [0, 'puxa'],
      [0.62, 'fecha'],
    ],
  },
  escopeta: {
    completa: [
      [0, 'mao'],
      [0.05, 'cartucho'],
      [0.23, 'cartucho'],
      [0.41, 'cartucho'],
      [0.59, 'cartucho'],
      [0.8, 'bomba-tras'],
      [0.9, 'bomba-frente'],
    ],
    tatica: [
      [0, 'mao'],
      [0.05, 'cartucho'],
      [0.3, 'cartucho'],
      [0.55, 'cartucho'],
      [0.8, 'cartucho'],
    ],
    tirar: [[0, 'bomba-tras']],
    por: [[0, 'cartucho']],
    engatilhar: [
      [0, 'bomba-tras'],
      [0.5, 'bomba-frente'],
    ],
  },
  revolver: {
    completa: [
      [0, 'trava'],
      [0.06, 'tambor', 0.6],
      [0.24, 'sai', 0.5],
      [0.42, 'cartucho', 0.7],
      [0.55, 'cartucho', 0.7],
      [0.68, 'cartucho', 0.7],
      [0.86, 'encaixa', 0.8],
      [0.96, 'martelo'],
    ],
    tatica: [
      [0, 'trava'],
      [0.15, 'tambor'],
      [0.6, 'cartucho', 0.7],
      [0.9, 'encaixa', 0.8],
    ],
    tirar: [
      [0, 'trava'],
      [0.2, 'tambor'],
    ],
    por: [[0, 'cartucho', 0.8]],
    engatilhar: [[0, 'martelo']],
  },
};
/** um movimento só, no instante marcado pela animação */
const ONE: Record<string, [number, Move, number][]> = {
  seco: [[0.002, 'seco', 1]],
  seletor: [[0.002, 'seletor', 1]],
  trava: [[0.002, 'trava', 1]],
  sai: [[0.002, 'sai', 1]],
  encaixa: [[0.002, 'encaixa', 1]],
  abre: [[0.002, 'puxa', 1]],
  // o raspar vem antes da batida
  fecha: [[0.044, 'fecha', 1]],
  cartucho: [[0.002, 'cartucho', 1]],
  bomba_tras: [[0.002, 'bomba-tras', 1]],
  bomba_frente: [[0.002, 'bomba-frente', 1]],
  martelo: [[0.002, 'martelo', 1]],
};
export const HANDLE: Kind = {
  id: 'recarga',
  name: 'Recarga e manuseio',
  note: 'Carregador, ferrolho, bomba, tambor, gatilho seco e seletor, no tempo que a animação precisa',
  ctl: [
    pick('arma', 'Arma', {
      ak: 'Fuzil AK',
      ar: 'Fuzil AR',
      submetralhadora: 'Submetralhadora',
      pistola: 'Pistola',
      escopeta: 'Escopeta',
      ferrolho: 'Fuzil de ferrolho',
      revolver: 'Revólver',
    }),
    pick('acao', 'O que acontece', {
      completa: 'Recarga completa, com a arma vazia',
      tatica: 'Recarga com bala na câmara',
      tirar: 'Tirar o carregador',
      por: 'Pôr o carregador ou um cartucho',
      engatilhar: 'Puxar e soltar o ferrolho',
      seco: 'Gatilho sem munição',
      seletor: 'Mudar o seletor de tiro',
      trava: 'Uma trava ou um clique',
      sai: 'O carregador sai',
      encaixa: 'O carregador encaixa',
      abre: 'O ferrolho vai para trás',
      fecha: 'O ferrolho bate à frente',
      cartucho: 'Um cartucho entra',
      bomba_tras: 'A bomba ou a alavanca abre',
      bomba_frente: 'A bomba ou a alavanca fecha',
      martelo: 'O cão é armado',
    }),
    num('segundos', 'Duração', 2.2, 0.05, 6, 0.05, 's', 'Combine com a duração da animação'),
    num('forca', 'Força das mãos', 1, 0.3, 2, 0.01),
    num('metal', 'Metal', 1, 0, 2, 0.01),
    num('roupa', 'Roupa e mãos', 1, 0, 2, 0.01),
  ],
  make(T, p, r) {
    const a = p.s('arma'),
      F = { ...FEEL[a], ring: FEEL[a].ring * p.n('metal') },
      g = p.n('forca'),
      act = p.s('acao');
    if (ONE[act]) for (const [t, m, k] of ONE[act]) MOVES[m](T, t, g * k, F, r);
    else {
      const H = HANDLING[a === 'escopeta' || a === 'revolver' ? a : 'carregador'][act],
        len = act === 'completa' || act === 'tatica' ? p.n('segundos') : Math.min(p.n('segundos'), act === 'engatilhar' ? 0.42 : 0.3);
      for (const [u, m, k = 1] of H) {
        const w = m === 'mao' ? p.n('roupa') : 1;
        if (w) MOVES[m](T, 0.002 + u * len * (u ? between(r, 0.985, 1.015) : 1), g * k * w * between(r, 0.88, 1.1), F, r);
      }
    }
    return { low: 180, wet: 0.5 };
  },
};

/* ---------- cápsula caindo ---------- */
export const CASING: Kind = {
  id: 'capsula',
  name: 'Cápsula caindo',
  note: 'O estojo vazio quica e rola no chão; o tamanho dele e o piso mudam a nota',
  ctl: [
    num('comprimento', 'Comprimento', 39, 10, 100, 1, 'mm'),
    pick('material', 'Material', { latao: 'Latão', aco: 'Aço', plastico: 'Plástico (escopeta)' }),
    pick('piso', 'Piso', Object.fromEntries(Object.entries(SURFACES).map(([k, s]) => [k, s.name])), 'concreto'),
    num('altura', 'Altura da queda', 1.4, 0.2, 3, 0.05, 'm'),
    num('quiques', 'Quiques', 5, 1, 10, 1),
    num('rola', 'Rola no fim', 0.6, 0, 1, 0.01),
    num('quantas', 'Quantas', 1, 1, 12, 1),
  ],
  make(T, p, r) {
    const S = SURFACES[p.s('piso')],
      mt = p.s('material'),
      f = (mt === 'plastico' ? 1900 : mt === 'aco' ? 6300 : 7400) * (39 / p.n('comprimento')) ** 0.55,
      long = (mt === 'plastico' ? 0.03 : mt === 'aco' ? 0.26 : 0.75) * S.ring,
      M: Mode[] = [
        [f, long, 0.8],
        [f * 1.0035, long * 0.9, 0.6],
        [f * 1.635, long * 0.6, 0.7],
        [f * 2.13, long * 0.35, 0.4],
        [f * 0.56, 0.05 * S.ring + 0.006, 0.5],
        [f * 0.33, 0.022, 0.5],
        [f * 0.18, 0.012, 0.4],
      ],
      e = clamp(S.bounce * (mt === 'plastico' ? 0.75 : 1), 0.05, 0.62);
    for (let q = 0; q < p.n('quantas'); q++) {
      let t = 0.002 + (q ? between(r, 0.02, 0.09) + q * 0.085 : 0),
        v = 1;
      const hit = (at: number, g: number) => {
        const hot = between(r, 0.6, 1.2);
        // o toque é um estalo de um milésimo; o canto do latão fica bem abaixo dele
        strike(
          T,
          at,
          M.map(([a, d, k]) => [a, d, k * between(r, 0.35, 1.3)]),
          { gain: 0.05 * g * hot * S.hard, contact: 0.00003 + 0.0006 * (1 - S.hard), detune: 0.002 },
        );
        strike(
          T,
          at,
          [
            [f * 0.52, 0.007, 1],
            [f * 0.71, 0.006, 0.9],
            [f * 1.02, 0.004, 0.7],
          ],
          { gain: 0.3 * g * hot * S.hard, contact: 0.00004 + 0.0004 * (1 - S.hard), detune: 0.12 },
        );
        hiss(T, at, { gain: 0.4 * g * hot * S.hard, attack: 0.0001, decay: 0.006, band: [['faixa', f * 0.75, f * 0.55, 0.6]] });
        S.touch(T, at, g * 0.1, r);
      };
      for (let i = 0; i < p.n('quiques') && v > 0.02; i++) {
        hit(t, v);
        t += 2 * e ** (i + 1) * Math.sqrt((2 * p.n('altura')) / 9.8) * between(r, 0.8, 1.2) + 0.012;
        v *= e * between(r, 0.75, 1.15);
      }
      const roll = p.n('rola') * S.hard;
      if (roll > 0.02) {
        const len = 0.75 * roll,
          m = Math.round(26 * roll);
        for (let i = 0; i < m; i++) hit(t + len * (i / m) + between(r, 0, 0.012), 0.085 * roll * (1 - i / m) * between(r, 0.4, 1.2));
      }
    }
    return { low: 120, wet: 0.45, level: 0.8 };
  },
};

/* ---------- bala passando ---------- */
export const FLYBY: Kind = {
  id: 'zunido',
  name: 'Bala passando e ricochete',
  note: 'O estalo e o vento de uma bala perto do ouvido, o assobio do ricochete ou um objeto cortando o ar',
  ctl: [
    pick('tipo', 'Tipo', { bala: 'Bala passando', ricochete: 'Ricochete', golpe: 'Golpe no ar (faca, espada, bastão)' }),
    num('velocidade', 'Velocidade', 700, 5, 1200, 5, 'm/s', 'Acima de 343 m/s estala; abaixo só zune'),
    num('perto', 'Distância do ouvido', 1, 0.1, 20, 0.1, 'm'),
    num('calibre', 'Calibre ou espessura', 7.9, 2, 60, 0.1, 'mm'),
    num('altura', 'Altura do som', 1, 0.4, 2.5, 0.01),
    num('segundos', 'Duração', 0.5, 0.08, 2, 0.01, 's'),
  ],
  make(T, p, r) {
    const kind = p.s('tipo'),
      v = p.n('velocidade'),
      miss = p.n('perto'),
      P = p.n('altura'),
      d = p.n('calibre');
    if (kind === 'ricochete') {
      const f = between(r, 2300, 3400) * P,
        s = p.n('segundos');
      hiss(T, 0.001, { gain: 0.5, attack: 0.0002, decay: 0.03, band: [['faixa', 4200, 2600, 0.6]] });
      strike(T, 0.001, body('chapa', 900, 0.06, { n: 7 }), { gain: 0.3, contact: 0.00005 });
      // a bala deformada gira: o assobio treme e desce enquanto se afasta
      const spin = between(r, 34, 62);
      tone(T, 0.006, {
        f,
        to: f * between(r, 0.3, 0.42),
        seconds: s,
        gain: 0.3,
        attack: 0.012,
        decay: s * 1.5,
        vib: [spin, 0.03],
        trem: [spin, 0.75],
        fm: [1.5, 0.9, 0.3],
      });
      tone(T, 0.006, { f: f * 1.51, to: f * 0.5, seconds: s * 0.8, gain: 0.1, attack: 0.02, decay: s, trem: [spin * 1.01, 0.6] });
      hiss(T, 0.006, { gain: 0.2, attack: 0.01, decay: s * 1.1, band: [['faixa', f * 1.1, f * 0.4, 5]] });
      return { low: 140 };
    }
    if (kind === 'golpe') {
      const s = p.n('segundos'),
        f = (120 * v ** 0.75 * P) / (d / 8) ** 0.35;
      hiss(T, 0, {
        gain: 0.9,
        attack: s * 0.45,
        decay: s * 0.8,
        band: [
          ['faixa', f * 0.5, f * 1.6, 0.9],
          ['grave', f * 3],
        ],
      });
      hiss(T, s * 0.2, { gain: 0.35, attack: s * 0.25, decay: s * 0.45, band: [['faixa', f * 1.7, f * 0.8, 2.2]] });
      return { low: 60 };
    }
    const mach = v / SOUND_SPEED,
      near = clamp(1.4 / (0.4 + miss), 0.12, 1.6),
      pass = (0.05 + (miss / v) * 6) / P;
    if (mach > 1.02) {
      const c = crackTime(d / 1000, (d * 3.2) / 1000, mach, miss) / P;
      nwave(T, 0.002, { gain: near, T: c });
      nwave(T, 0.002 + between(r, 0.002, 0.004), { gain: -near * 0.42, T: c * 1.15 });
      nwave(T, 0.002 + between(r, 0.006, 0.01), { gain: near * 0.24, T: c * 1.3 });
      hiss(T, 0.002, { gain: 0.36 * near, attack: 0.0002, decay: 0.05, band: [['faixa', 6200 * P, 2100 * P, 0.5]] });
      hiss(T, 0.004, { gain: 0.16 * near, attack: 0.012, decay: 0.24, band: [['faixa', 2600 * P, 700 * P, 0.8]] });
      return { drive: 0.45, hard: 4, low: 60 };
    }
    // mais lenta que o som: o vento chega, passa e a nota cai
    const f = 2600 * P * (d / 8) ** -0.3,
      doppler = clamp((1 + mach * 0.55) / (1 - mach * 0.55), 1, 2.6);
    hiss(T, 0, { gain: near, attack: pass, decay: pass * 1.6, band: [['faixa', f * doppler, f / doppler, 1.6]] });
    hiss(T, pass * 0.7, { gain: near * 0.6, attack: pass * 0.35, decay: pass, band: [['faixa', f * 1.9, f * 0.8, 0.8]] });
    return { low: 90 };
  },
};
/** gota, para quem precisar de um pingo solto */
export const drip = (T: Track, t: number, r: Rnd, g = 0.3) => bubble(T, t, between(r, 700, 1900), g);
export type { Reader, Surface };
