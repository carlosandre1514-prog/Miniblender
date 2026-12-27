/** Medidas de um som: duração, volume percebido, ataque, queda, faixas de frequência e o desenho do espectro. */
import { RATE, fft, filter, toDb } from './dsp.ts';
import type { Take } from './engine.ts';

/** limites das faixas medidas, em Hz */
export const BANDS = [20, 60, 150, 400, 1000, 2500, 6000, 12000, 20000];
export const BAND_NAMES = ['subgrave', 'grave', 'grave-médio', 'médio', 'médio-agudo', 'agudo', 'brilho', 'ar'];
export interface Measure {
  seconds: number;
  /** pico, em dB abaixo do máximo */ peak: number;
  /** volume percebido (LUFS) no trecho mais forte */ loud: number;
  /** pico menos volume médio: alto = estalado; baixo = cheio */ crest: number;
  /** ms até o pico */ attack: number;
  /** segundos até cair 40 dB depois do pico */ decay: number;
  /** centro do espectro, em Hz */ center: number;
  /** energia de cada faixa em dB, contra o total */ bands: number[];
  /** instantes, em segundos, em que algo começa */ hits: number[];
  /** diferença entre os lados, de 0 (mono) a 1 */ width: number;
}
export const mono = (t: Take): Float64Array => {
  const [l, r] = t.ch,
    x = new Float64Array(l.length);
  for (let i = 0; i < x.length; i++) x[i] = (l[i] + r[i]) / 2;
  return x;
};
/** envelope em janelas de ms milissegundos (valor eficaz) */
export function envelope(x: ArrayLike<number>, ms = 5): Float64Array {
  const w = Math.max(1, Math.round((ms / 1000) * RATE)),
    n = Math.ceil(x.length / w),
    e = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    const a = i * w,
      b = Math.min(x.length, a + w);
    for (let j = a; j < b; j++) s += x[j] * x[j];
    e[i] = Math.sqrt(s / (b - a));
  }
  return e;
}
export function measure(t: Take): Measure {
  const x = mono(t),
    n = x.length;
  let pk = 0,
    at = 0,
    side = 0,
    all = 1e-12;
  for (let i = 0; i < n; i++) {
    const v = Math.max(Math.abs(t.ch[0][i]), Math.abs(t.ch[1][i]));
    if (v > pk) {
      pk = v;
      at = i;
    }
    side += (t.ch[0][i] - t.ch[1][i]) ** 2;
    all += t.ch[0][i] ** 2 + t.ch[1][i] ** 2;
  }
  // volume percebido: a curva K do padrão de transmissão, na janela de 400 ms mais forte
  const k = filter(filter(x.slice(), 'topo', 1500, 0.71, 4), 'agudo', 38, 0.5),
    w = Math.min(n, Math.round(0.4 * RATE));
  let sum = 0,
    best = 0;
  for (let i = 0; i < n; i++) {
    sum += k[i] * k[i] - (i >= w ? k[i - w] * k[i - w] : 0);
    best = Math.max(best, sum);
  }
  const N = 2 ** Math.ceil(Math.log2(Math.max(4096, Math.min(n, 1 << 19)))),
    re = new Float64Array(N),
    im = new Float64Array(N);
  re.set(x.subarray(0, Math.min(n, N)));
  fft(re, im);
  const bands = new Array(BANDS.length - 1).fill(0);
  let tot = 1e-18,
    mid = 0;
  for (let i = 1; i < N / 2; i++) {
    const f = (i * RATE) / N,
      p = re[i] * re[i] + im[i] * im[i],
      b = BANDS.findIndex((_, j) => f >= BANDS[j] && f < BANDS[j + 1]);
    if (b < 0) continue;
    bands[b] += p;
    tot += p;
    mid += Math.log2(f) * p;
  }
  const e = envelope(x, 5),
    top = Math.max(1e-9, ...e),
    i0 = e.indexOf(top);
  let d = e.length;
  for (let i = i0; i < e.length; i++)
    if (e[i] < top * 0.01 && Math.max(...e.slice(i, i + 8)) < top * 0.014) {
      d = i;
      break;
    }
  // começos: o envelope curto sobe bem acima do que vinha antes
  const q = envelope(x, 4),
    hits: number[] = [];
  for (let i = 0; i < q.length; i++) {
    let before = 0;
    for (let j = Math.max(0, i - 6); j < i - 1; j++) before = Math.max(before, q[j]);
    if (q[i] > top * 0.05 && q[i] > before * 2.4 && (!hits.length || i * 0.004 - hits[hits.length - 1] > 0.02))
      hits.push(+(i * 0.004).toFixed(3));
  }
  let en = 0;
  for (let i = 0; i < n; i++) en += x[i] * x[i];
  return {
    seconds: n / RATE,
    peak: toDb(pk),
    loud: -0.691 + 10 * Math.log10(Math.max(1e-10, (2 * best) / w)),
    crest: toDb(pk) - 10 * Math.log10(Math.max(1e-12, en / n)),
    attack: (at / RATE) * 1000,
    decay: ((d - i0) * 5) / 1000,
    center: 2 ** (mid / tot),
    bands: bands.map((b) => 10 * Math.log10(b / tot + 1e-9)),
    hits,
    width: Math.sqrt(side / all / 2),
  };
}
/** medidas em frases curtas */
export function describeSound(t: Take): string {
  const m = measure(t),
    f = (v: number, d = 1) => v.toFixed(d).replace('.', ','),
    main = m.bands
      .map((v, i) => [v, BAND_NAMES[i], i] as [number, string, number])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 2)
      .map((v) => v[1]);
  return [
    `${f(m.seconds, 2)} s${t.loop ? ' em ciclo sem emenda' : ''}, pico ${f(m.peak)} dB, volume percebido ${f(m.loud)} LUFS, ${m.crest > 18 ? 'muito estalado' : m.crest > 12 ? 'com ataque' : 'cheio e constante'} (pico ${f(m.crest)} dB acima da média).`,
    t.loop ? '' : `Ataque em ${f(m.attack)} ms; cai 40 dB em ${f(m.decay, 2)} s.`,
    `Energia por faixa (dB): ${m.bands.map((v, i) => `${BAND_NAMES[i]} ${Math.round(v)}`).join(', ')}. Mais forte em ${main.join(' e ')}; centro em ${Math.round(m.center)} Hz.`,
    m.hits.length > 1
      ? `Acontecimentos em: ${m.hits
          .slice(0, 24)
          .map((h) => f(h, 2))
          .join(', ')} s${m.hits.length > 24 ? '…' : ''}.`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}
/** desenho do espectro: colunas no tempo, linhas do grave ao agudo em escala de ouvido; valores de 0 a 1 */
export function spectrum(x: ArrayLike<number>, cols: number, rows: number, lo = 40, hi = 20000): Float32Array {
  const N = 2048,
    out = new Float32Array(cols * rows),
    win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)),
    re = new Float64Array(N),
    im = new Float64Array(N);
  let top = 1e-12;
  for (let c = 0; c < cols; c++) {
    const at = Math.round(((c + 0.5) / cols) * x.length) - N / 2;
    for (let i = 0; i < N; i++) {
      re[i] = (x[at + i] ?? 0) * win[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let r = 0; r < rows; r++) {
      const a = lo * (hi / lo) ** (r / rows),
        b = lo * (hi / lo) ** ((r + 1) / rows),
        i0 = Math.max(1, Math.floor((a * N) / RATE)),
        i1 = Math.max(i0 + 1, Math.ceil((b * N) / RATE));
      let p = 0;
      for (let i = i0; i < i1 && i < N / 2; i++) p = Math.max(p, re[i] * re[i] + im[i] * im[i]);
      out[r * cols + c] = p;
      if (p > top) top = p;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(0, 1 + (10 * Math.log10(out[i] / top + 1e-12)) / 78);
  return out;
}
/** menor e maior valor de cada coluna, para desenhar a onda */
export function outline(x: ArrayLike<number>, cols: number): Float32Array {
  const o = new Float32Array(cols * 2);
  for (let c = 0; c < cols; c++) {
    const a = Math.floor((c * x.length) / cols),
      b = Math.max(a + 1, Math.floor(((c + 1) * x.length) / cols));
    let lo = Infinity,
      hi = -Infinity;
    for (let i = a; i < b; i++) {
      const v = x[i] ?? 0;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    o[c * 2] = lo;
    o[c * 2 + 1] = hi;
  }
  return o;
}
