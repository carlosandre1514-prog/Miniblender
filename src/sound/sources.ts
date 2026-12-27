/** Fontes sonoras: cada função soma um acontecimento físico numa trilha mono. Tempos em segundos, frequências em hertz. */
import { type Buf, type FilterKind, type Rnd, RATE, between, clamp, filter, lerp, samples, sweep } from './dsp.ts';

export const SOUND_SPEED = 343;

/** trilha com espaço de sobra, que cresce quando alguém escreve além do fim */
export class Track {
  y: Buf;
  r: Rnd;
  /** até onde já existe som */ end = 0;
  constructor(seconds: number, r: Rnd) {
    this.y = new Float64Array(samples(seconds) + 64);
    this.r = r;
  }
  need(n: number): Buf {
    if (n > this.y.length) {
      const z = new Float64Array(Math.ceil(n * 1.25));
      z.set(this.y);
      this.y = z;
    }
    this.end = Math.max(this.end, n);
    return this.y;
  }
  /** soma um trecho pronto */
  mix(x: Buf, t: number, gain = 1): void {
    const o = samples(t),
      y = this.need(o + x.length);
    for (let i = 0; i < x.length; i++) y[o + i] += x[i] * gain;
  }
  done(): Buf {
    return this.y.slice(0, Math.max(64, this.end));
  }
}
/** subida e queda: attack em linha reta, depois queda exponencial que chega a −60 dB em decay */
export const shape = (n: number, attack: number, decay: number, hold = 0): Buf => {
  const e = new Float64Array(n),
    a = Math.max(1, samples(attack)),
    h = samples(hold),
    k = Math.log(1000) / Math.max(1, samples(decay));
  for (let i = 0; i < n; i++) e[i] = i < a ? i / a : i < a + h ? 1 : Math.exp(-(i - a - h) * k);
  return e;
};
export const white = (n: number, r: Rnd): Buf => {
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) x[i] = r() + r() + r() - 1.5;
  return x;
};

/* ---------- choque ---------- */
/** explosão ao ar livre (Friedlander): sobe num instante, cai abaixo do ar parado e volta. tau é a duração da parte de pressão */
export function blast(T: Track, t: number, o: { gain: number; tau: number; b?: number; rise?: number }): void {
  const { tau, b = 1 } = o,
    n = samples(tau * 14) + 4,
    s = t * RATE,
    i0 = Math.floor(s),
    y = T.need(i0 + n),
    rise = Math.max(1, (o.rise ?? 0.00003) * RATE),
    SUB = 8;
  for (let i = 0; i < n; i++) {
    // média de oito pontos por amostra: a subida brusca não vira serrilhado
    let v = 0;
    for (let k = 0; k < SUB; k++) {
      const q = i + (k + 0.5) / SUB - (s - i0);
      if (q <= 0) continue;
      const u = q / RATE / tau;
      v += (1 - u) * Math.exp(-b * u) * Math.min(1, q / rise);
    }
    y[i0 + i] += (o.gain * v) / SUB;
  }
}
/** estalo supersônico da bala: a onda em N, de duração T */
export function nwave(T: Track, t: number, o: { gain: number; T: number }): void {
  const s = t * RATE,
    i0 = Math.floor(s),
    n = samples(o.T) + 4,
    y = T.need(i0 + n),
    SUB = 16;
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (let k = 0; k < SUB; k++) {
      const q = (i + (k + 0.5) / SUB - (s - i0)) / RATE / o.T;
      if (q > 0 && q < 1) v += (1 - 2 * q) * Math.min(1, q * 30, (1 - q) * 30);
    }
    y[i0 + i] += (o.gain * v) / SUB;
  }
}
/** duração da onda em N a miss metros da trajetória (Whitham): d e len são diâmetro e comprimento da bala */
export const crackTime = (d: number, len: number, mach: number, miss: number) =>
  ((1.82 * d) / SOUND_SPEED) * ((mach * Math.max(0.2, miss)) / len) ** 0.25 * 1.15;

/* ---------- ruído ---------- */
export interface NoiseOpts {
  gain: number;
  seconds?: number;
  attack?: number;
  /** tempo até −60 dB */ decay: number;
  hold?: number;
  /** filtros em sequência: [tipo, de, até, q] */ band?: [FilterKind, number, number?, number?][];
}
/** ruído com começo, queda e cor que pode mudar no caminho */
export function hiss(T: Track, t: number, o: NoiseOpts): void {
  const a = o.attack ?? 0.0005,
    n = samples(o.seconds ?? a + (o.hold ?? 0) + o.decay * 1.05),
    x = white(n, T.r),
    e = shape(n, a, o.decay, o.hold);
  for (const [k, f0, f1 = f0, q] of o.band ?? []) f1 === f0 ? filter(x, k, f0, q) : sweep(x, k, (u) => f0 * (f1 / f0) ** u, q);
  let p = 1e-9;
  for (let i = 0; i < n; i++) p += x[i] * x[i];
  const g = o.gain / Math.sqrt(p / n);
  for (let i = 0; i < n; i++) x[i] *= e[i] * g;
  T.mix(x, t, 0.35);
}

/* ---------- corpos que ressoam ---------- */
/** modos próprios de um corpo: [frequência, segundos até −60 dB, força] */
export type Mode = [number, number, number];
/** pancada num corpo: contact é o tempo de contato em segundos (curto = duro e brilhante) */
export function strike(T: Track, t: number, modes: Mode[], o: { gain: number; contact?: number; detune?: number; pitch?: number }): void {
  const tc = o.contact ?? 0.0002,
    dt = o.detune ?? 0.01,
    P = o.pitch ?? 1;
  for (const [f0, d, g0] of modes) {
    const f = f0 * P * (1 + (T.r() - 0.5) * 2 * dt);
    if (f > RATE * 0.46 || f < 12) continue;
    const g = (o.gain * g0 * between(T.r, 0.75, 1.25)) / (1 + (f * tc * 2.2) ** 2),
      n = samples(d * 1.02),
      i0 = samples(t),
      y = T.need(i0 + n),
      w = (2 * Math.PI * f) / RATE,
      k = Math.exp(-Math.log(1000) / Math.max(1, samples(d))),
      // giro de um vetor: mais rápido que chamar o seno a cada amostra
      c = Math.cos(w) * k,
      s = Math.sin(w) * k,
      a = Math.max(1, Math.min(samples(tc), n >> 2));
    let re = 0,
      im = g;
    for (let i = 0; i < n; i++) {
      y[i0 + i] += re * (i < a ? i / a : 1);
      const q = re * c + im * s;
      im = im * c - re * s;
      re = q;
    }
  }
}
/** série de modos de chapas, barras e tubos, a partir do mais grave */
export const SERIES: Record<'chapa' | 'barra' | 'tubo' | 'tabua' | 'vidro' | 'sino' | 'bloco', number[]> = {
  chapa: [1, 1.52, 1.94, 2.71, 3.18, 3.87, 4.63, 5.41, 6.3, 7.46, 8.9, 10.4],
  barra: [1, 2.756, 5.404, 8.933, 13.34],
  tubo: [1, 1.012, 1.63, 2.83, 2.86, 4.2, 5.42, 7.7],
  tabua: [1, 1.9, 2.85, 3.7, 5.2, 7.1],
  vidro: [1, 1.41, 2.32, 2.9, 4.25, 5.1, 6.63, 8.4],
  sino: [0.5, 1, 1.19, 1.56, 2, 2.51, 2.66, 3.01, 4.1],
  bloco: [1, 1.37, 1.83, 2.31, 3.02, 3.9],
};
/** monta os modos de um corpo: f é o mais grave, d a duração dele; damp faz os agudos morrerem mais cedo */
export const body = (kind: keyof typeof SERIES, f: number, d: number, o: { damp?: number; tilt?: number; n?: number } = {}): Mode[] =>
  SERIES[kind].slice(0, o.n ?? 99).map((k) => [f * k, d / k ** (o.damp ?? 0.6), 1 / k ** (o.tilt ?? 0.45)]);

/* ---------- muitos impactos pequenos ---------- */
export interface GrainOpts {
  n: number;
  /** duração da chuva de grãos */ seconds: number;
  f: [number, number];
  /** duração de cada grão até −60 dB */ ring?: [number, number];
  gain: number;
  /** quando os grãos caem, de 0 a 1 (padrão: mais no começo) */ when?: (u: number) => number;
  /** desigualdade: 1 = todos parecidos; 4 = poucos fortes e muitos fracos */ spread?: number;
  /** quanto de cada grão é chiado, de 0 a 1 */ rough?: number;
}
/** cascalho, cacos, folhas, estalos: cada grão é um toque curto com altura sorteada */
export function grains(T: Track, t: number, o: GrainOpts): void {
  const [r0, r1] = o.ring ?? [0.004, 0.02];
  for (let i = 0; i < o.n; i++) {
    const at = t + o.seconds * (o.when ? o.when(T.r()) : T.r() ** 1.6),
      f = o.f[0] * (o.f[1] / o.f[0]) ** T.r(),
      d = between(T.r, r0, r1),
      g = o.gain * T.r() ** (o.spread ?? 2),
      n = samples(d),
      i0 = samples(at),
      y = T.need(i0 + n),
      w = (2 * Math.PI * f) / RATE,
      k = Math.log(1000) / Math.max(1, n),
      ph = T.r() * 6.28,
      m = T.r() * (o.rough ?? 0.5),
      up = Math.min(24, 1.5e4 / f);
    for (let j = 0; j < n; j++) {
      const e = Math.exp(-j * k) * Math.min(1, j / up);
      y[i0 + j] += g * e * (Math.sin(ph + w * j) * (1 - m) + (T.r() * 2 - 1) * m);
    }
  }
}

/* ---------- tons ---------- */
export type Wave = 'seno' | 'triangulo' | 'serra' | 'quadrada';
export interface ToneOpts {
  f: number;
  /** frequência no fim */ to?: number;
  seconds: number;
  gain: number;
  attack?: number;
  /** tempo até −60 dB; sem ele o tom fica parado até o fim */ decay?: number;
  release?: number;
  wave?: Wave;
  /** vibrato: [vezes por segundo, fração da altura] */ vib?: [number, number];
  /** modulação de frequência: [razão, profundidade no começo, no fim] */ fm?: [number, number, number?];
  /** tremor do volume: [vezes por segundo, 0 a 1] */ trem?: [number, number];
  /** onde a onda começa, de 0 a 1 (sem ele, sorteado): 0.5 começa puxando o ar para trás */ phase?: number;
}
/** onda sem serrilhado (correção polinomial nas quinas) */
function osc(kind: Wave, p: number, dp: number): number {
  if (kind === 'seno') return Math.sin(2 * Math.PI * p);
  if (kind === 'triangulo') return 4 * Math.abs(p - 0.5) - 1;
  const blep = (t: number) => (t < dp ? (t / dp) * (2 - t / dp) - 1 : t > 1 - dp ? ((t - 1) / dp + 1) ** 2 : 0);
  if (kind === 'serra') return 2 * p - 1 - blep(p);
  return (p < 0.5 ? 1 : -1) + blep(p) - blep((p + 0.5) % 1);
}
export function tone(T: Track, t: number, o: ToneOpts): void {
  const n = samples(o.seconds),
    i0 = samples(t),
    y = T.need(i0 + n),
    a = Math.max(1, samples(o.attack ?? 0.002)),
    rl = Math.max(1, samples(o.release ?? 0.01)),
    k = o.decay ? Math.log(1000) / samples(o.decay) : 0,
    ph = o.phase ?? T.r();
  let p = ph,
    q = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    let f = o.to ? o.f * (o.to / o.f) ** u : o.f;
    if (o.vib) f *= 1 + o.vib[1] * Math.sin((2 * Math.PI * o.vib[0] * i) / RATE);
    let g = o.gain * Math.min(1, i / a, (n - i) / rl) * (k ? Math.exp(-i * k) : 1);
    if (o.trem) g *= 1 - o.trem[1] * (0.5 + 0.5 * Math.sin((2 * Math.PI * o.trem[0] * i) / RATE + ph * 6));
    const dp = f / RATE;
    p += dp;
    p -= Math.floor(p);
    if (o.fm) {
      q += dp * o.fm[0];
      const m = lerp(o.fm[1], o.fm[2] ?? o.fm[1], u) * Math.sin(2 * Math.PI * q),
        z = p + m / (2 * Math.PI);
      y[i0 + i] += g * osc(o.wave ?? 'seno', z - Math.floor(z), dp);
    } else y[i0 + i] += g * osc(o.wave ?? 'seno', p, dp);
  }
}
/** bolha de ar na água: um tom que sobe enquanto morre */
export const bubble = (T: Track, t: number, f: number, gain: number) =>
  tone(T, t, {
    f,
    to: f * between(T.r, 1.15, 1.6),
    seconds: clamp(26 / f, 0.01, 0.12),
    gain,
    attack: 0.001,
    decay: clamp(30 / f, 0.012, 0.14),
  });

/** peça que raspa em outra: ruído que prende e solta */
export function scrape(
  T: Track,
  t: number,
  o: { seconds: number; f: number; to?: number; q?: number; gain: number; rough?: number },
): void {
  const n = samples(o.seconds),
    x = white(n, T.r),
    rate = o.rough ?? 90,
    f1 = o.to ?? o.f;
  sweep(x, 'faixa', (u) => o.f * (f1 / o.f) ** u, o.q ?? 1.4);
  let v = 1,
    want = 1,
    left = 0;
  for (let i = 0; i < n; i++) {
    if (left-- <= 0) {
      left = RATE / (rate * between(T.r, 0.5, 1.8));
      want = between(T.r, 0.15, 1);
    }
    v += (want - v) * 0.02;
    const u = i / n;
    x[i] *= v * Math.min(1, u * 9, (1 - u) * 7);
  }
  T.mix(x, t, o.gain * 2);
}
