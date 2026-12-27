/** Lugares: como cada ambiente devolve o som, e o que a distância faz com ele. */
import { type Buf, RATE, clamp, dB, filter, rng, samples } from './dsp.ts';
import { white } from './sources.ts';

interface Place {
  name: string;
  /** força do eco em relação ao som direto a um metro e meio, em dB */ level: number;
  /** segundos até o eco cair 60 dB, por faixa: 125, 250, 500, 1 mil, 2 mil, 4 mil Hz e acima */ t60: [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  /** força de cada faixa, em dB: ao ar livre os graves passam por cima de tudo e não voltam */ tone: number[];
  /** tempo que o eco leva para encher */ build?: number;
  /** primeiras paredes: [ms, dB, corte em Hz, lado de −1 a 1] */ taps?: [number, number, number, number][];
  /** eco que volta inteiro: [segundos, dB, espalhamento em s, corte em Hz] */ echoes?: [number, number, number, number][];
  /** pingue-pongue entre duas paredes: [ms, dB, queda em dB por volta, voltas] */ flutter?: [number, number, number, number];
  /** notas graves da sala: [Hz, segundos, dB] */ modes?: [number, number, number][];
}
export const PLACES: Record<string, Place> = {
  seco: { name: 'Seco (sem eco)', level: -99, t60: [0.1, 0.1, 0.1, 0.1, 0.1, 0.1], tone: [0, 0, 0, 0, 0, 0] },
  campo: {
    name: 'Campo aberto',
    level: -30,
    t60: [1.2, 1.3, 1.45, 1.35, 1.2, 1.05],
    tone: [-36, -25, 0, -3, -8, -4],
    build: 0.014,
    echoes: [
      [0.21, -42, 0.06, 3600],
      [0.46, -46, 0.13, 2600],
      [0.83, -52, 0.2, 1700],
    ],
  },
  floresta: {
    name: 'Floresta',
    level: -27,
    t60: [1.3, 1.6, 1.75, 1.6, 1.25, 0.9],
    tone: [-30, -16, 0, 0, -5, -8],
    build: 0.06,
    echoes: [[0.32, -38, 0.18, 3000]],
  },
  rua: {
    name: 'Rua com prédios',
    level: -20,
    t60: [1.8, 2, 1.9, 1.7, 1.35, 0.9],
    tone: [-12, -5, 0, -1, -5, -9],
    build: 0.015,
    taps: [
      [24, -21, 8500, -0.7],
      [37, -22, 7600, 0.8],
      [61, -25, 6600, 0.3],
      [88, -27, 5400, -0.5],
      [131, -30, 4600, 0.6],
      [190, -33, 3900, -0.2],
    ],
    echoes: [[0.41, -34, 0.07, 2600]],
  },
  patio: {
    name: 'Pátio de contêineres',
    level: -19,
    t60: [1.4, 1.6, 1.65, 1.6, 1.4, 1],
    tone: [-12, -4, 0, 0, -3, -6],
    build: 0.01,
    taps: [
      [14, -19, 10500, 0.8],
      [23, -20, 9600, -0.8],
      [41, -23, 8200, 0.5],
      [66, -25, 7000, -0.3],
      [104, -28, 5800, 0.7],
    ],
    flutter: [18.5, -22, 3, 14],
    modes: [
      [58, 0.3, -30],
      [87, 0.24, -32],
    ],
  },
  galpao: {
    name: 'Galpão',
    level: -11,
    t60: [2.9, 2.9, 2.6, 2.2, 1.6, 0.9],
    tone: [-5, -1, 0, -1, -4, -8],
    build: 0.02,
    taps: [
      [19, -15, 9000, -0.6],
      [33, -17, 8200, 0.7],
      [52, -19, 7000, 0.1],
      [79, -21, 5800, -0.8],
    ],
  },
  sala: {
    name: 'Sala pequena',
    level: -7,
    t60: [0.8, 0.66, 0.56, 0.52, 0.5, 0.45],
    tone: [-6, -3, 0, 0, -1, -1],
    build: 0.001,
    taps: [
      [5.2, -9, 12000, 0.6],
      [7.9, -11, 11000, -0.7],
      [11.6, -13, 9500, 0.2],
      [16.4, -14, 8000, -0.4],
    ],
    modes: [
      [47, 1, -16],
      [71, 0.5, -19],
      [94, 0.38, -22],
    ],
  },
  corredor: {
    name: 'Corredor de concreto',
    level: -6,
    t60: [1.5, 1.9, 1.9, 1.7, 1.35, 0.8],
    tone: [-6, -1, 0, 0, -2, -5],
    build: 0.003,
    taps: [
      [4.1, -8, 12000, 0.9],
      [6.3, -9, 11000, -0.9],
    ],
    flutter: [8.2, -13, 1.1, 34],
  },
  caverna: {
    name: 'Caverna',
    level: -8,
    t60: [4.6, 4.4, 3.9, 3, 1.9, 0.9],
    tone: [-2, 0, 0, -2, -6, -11],
    build: 0.05,
    taps: [
      [28, -15, 6500, -0.5],
      [57, -17, 5400, 0.6],
      [97, -19, 4300, 0.1],
    ],
  },
  montanha: {
    name: 'Vale entre montanhas',
    level: -34,
    t60: [2.6, 2.8, 2.6, 2.1, 1.4, 0.9],
    tone: [-24, -10, 0, -3, -9, -13],
    build: 0.09,
    echoes: [
      [0.62, -36, 0.14, 2300],
      [1.18, -40, 0.24, 1600],
      [1.95, -45, 0.36, 1100],
    ],
  },
};

const cache = new Map<string, [Buf, Buf]>();
/** resposta do lugar a um estalo, em estéreo, sem o som direto */
export function response(id: string): [Buf, Buf] | null {
  const P = PLACES[id];
  if (!P || P.level < -90) return null;
  const old = cache.get(id);
  if (old) return old;
  const far = Math.max(0, ...(P.echoes ?? []).map((e) => e[0] + e[2] * 2)),
    n = samples(Math.max(Math.max(...P.t60) * 0.95, far)),
    out = [0, 1].map((side) => {
      const r = rng(id.length * 131 + id.charCodeAt(0) * 7 + side * 977),
        y = new Float64Array(n),
        F = [125, 250, 500, 1000, 2000, 4000];
      // cauda: ruído separado em faixas, cada uma com a própria queda
      F.forEach((f, i) => {
        const x = white(n, r);
        if (i > 0) filter(x, 'agudo', f / Math.SQRT2);
        if (i < 5) filter(x, 'grave', f * Math.SQRT2);
        else filter(x, 'grave', 13000, 0.5);
        let e = 1e-12;
        for (const v of x) e += v * v;
        const k = Math.log(1000) / (P.t60[i] * RATE),
          g = dB(P.tone[i]) / Math.sqrt(e / n),
          b = 1 / Math.max(1, samples(P.build ?? 0.002));
        for (let j = 0; j < n; j++) y[j] += x[j] * g * Math.exp(-j * k) * (1 - Math.exp(-j * b));
      });
      const energy = (x: Buf) => {
        let e = 1e-12;
        for (const v of x) e += v * v;
        return Math.sqrt(e);
      };
      const k = dB(P.level) / energy(y);
      for (let j = 0; j < n; j++) y[j] *= k;
      // ecos distantes: cada um é um borrão, porque árvores e encostas devolvem em pedaços
      for (const [at, lv, smear, cut] of P.echoes ?? []) {
        const m = samples(smear * 2.4),
          x = white(m, r);
        filter(x, 'grave', cut);
        filter(x, 'agudo', 220);
        for (let j = 0; j < m; j++) x[j] *= Math.min(1, j / (m * 0.12)) * Math.exp((-j * 5) / m);
        const o = samples(at * (1 + (r() - 0.5) * 0.06)),
          g = dB(lv) / energy(x);
        for (let j = 0; j < m && o + j < n; j++) y[o + j] += x[j] * g;
      }
      const tap = (ms: number, g: number, cut: number) => {
        // parede: um estalo já amaciado, com um resto áspero atrás
        const m = samples(0.004),
          x = new Float64Array(m);
        x[2] = 1;
        for (let j = 4; j < m; j++) x[j] = (r() - 0.5) * 0.24 * Math.exp(-j / (m * 0.25));
        filter(x, 'grave', cut, 0.6);
        const o = samples(ms / 1000);
        for (let j = 0; j < m && o + j < n; j++) y[o + j] += x[j] * g;
      };
      for (const [ms, lv, cut, pan] of P.taps ?? [])
        tap(ms * (1 + (r() - 0.5) * 0.02), dB(lv) * Math.sqrt(0.5 * (1 + (side ? pan : -pan))) * 1.2, cut);
      if (P.flutter) {
        const [ms, lv, drop, times] = P.flutter;
        for (let i = 1; i <= times; i++)
          tap(ms * i * (1 + (r() - 0.5) * 0.004), dB(lv - drop * i) * ((i + side) % 2 ? 1 : 0.45), 9500 / (1 + i * 0.12));
      }
      for (const [f, d, g] of P.modes ?? []) {
        const kk = Math.log(1000) / (d * RATE),
          w = (2 * Math.PI * f) / RATE;
        // energia de um tom que morre: g²·d/4k; daqui sai a força de cada nota
        const a = dB(g) * Math.sqrt(4 * kk);
        for (let j = 0; j < n; j++) y[j] += a * Math.sin(w * j + side * 0.9) * Math.exp(-j * kk);
      }
      return y;
    }) as [Buf, Buf];
  if (cache.size > 12) cache.clear();
  cache.set(id, out);
  return out;
}

/** frequência em que o ar já comeu 3 dB depois de d metros (20 °C, umidade média) */
export const airCut = (d: number) => {
  const a = 3 / Math.max(1, d),
    q = 0.0045 ** 2 + 4 * 0.00135 * a;
  return clamp(((Math.sqrt(q) - 0.0045) / (2 * 0.00135)) * 1000, 260, 22000);
};
/** perde os agudos no caminho */
export function air(x: Buf, d: number): Buf {
  if (d < 6) return x;
  const f = airCut(d);
  return filter(filter(x, 'grave', f, 0.5), 'grave', Math.min(20000, f * 2.4), 0.6);
}
