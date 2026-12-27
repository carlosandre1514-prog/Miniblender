/** Contas de áudio: sorteio, filtros, transformada rápida, convolução, limitador e WAV. Nada aqui depende do navegador. */
export const RATE = 48000;
export type Buf = Float64Array;
export type Rnd = () => number;

/** sorteio que se repete: a mesma semente dá sempre o mesmo som */
export function rng(seed: number): Rnd {
  let a = (Math.imul((seed | 0) + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const between = (r: Rnd, a: number, b: number) => a + (b - a) * r();
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const dB = (v: number) => 10 ** (v / 20);
export const toDb = (v: number) => 20 * Math.log10(Math.max(1e-9, v));
export const samples = (s: number) => Math.max(0, Math.round(s * RATE));

/* ---------- filtros ---------- */
export type FilterKind = 'grave' | 'agudo' | 'faixa' | 'corte' | 'sino' | 'base' | 'topo';
type Coef = [number, number, number, number, number];
/** filtro de segunda ordem: grave deixa passar os graves, agudo os agudos, faixa só o miolo; sino, base e topo reforçam em dB */
export function coef(kind: FilterKind, f: number, q = Math.SQRT1_2, gain = 0): Coef {
  const w = (2 * Math.PI * clamp(f, 5, RATE * 0.49)) / RATE,
    c = Math.cos(w),
    s = Math.sin(w),
    a = s / (2 * q),
    A = 10 ** (gain / 40),
    n = (b0: number, b1: number, b2: number, a0: number, a1: number, a2: number): Coef => [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  switch (kind) {
    case 'grave':
      return n((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a);
    case 'agudo':
      return n((1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + a, -2 * c, 1 - a);
    case 'faixa':
      return n(a, 0, -a, 1 + a, -2 * c, 1 - a);
    case 'corte':
      return n(1, -2 * c, 1, 1 + a, -2 * c, 1 - a);
    case 'sino':
      return n(1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A);
    case 'base': {
      const k = 2 * Math.sqrt(A) * a;
      return n(
        A * (A + 1 - (A - 1) * c + k),
        2 * A * (A - 1 - (A + 1) * c),
        A * (A + 1 - (A - 1) * c - k),
        A + 1 + (A - 1) * c + k,
        -2 * (A - 1 + (A + 1) * c),
        A + 1 + (A - 1) * c - k,
      );
    }
    case 'topo': {
      const k = 2 * Math.sqrt(A) * a;
      return n(
        A * (A + 1 + (A - 1) * c + k),
        -2 * A * (A - 1 + (A + 1) * c),
        A * (A + 1 + (A - 1) * c - k),
        A + 1 - (A - 1) * c + k,
        2 * (A - 1 - (A + 1) * c),
        A + 1 - (A - 1) * c - k,
      );
    }
  }
}
/** aplica o filtro no próprio vetor */
export function filter(x: Buf, kind: FilterKind, f: number, q?: number, gain?: number): Buf {
  const [b0, b1, b2, a1, a2] = coef(kind, f, q, gain);
  let z1 = 0,
    z2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i],
      y = b0 * v + z1;
    z1 = b1 * v - a1 * y + z2;
    z2 = b2 * v - a2 * y;
    x[i] = y;
  }
  return x;
}
/** filtro cuja frequência anda no tempo: f recebe a posição de 0 a 1 */
export function sweep(x: Buf, kind: FilterKind, f: (k: number) => number, q = Math.SQRT1_2): Buf {
  let z1 = 0,
    z2 = 0;
  const N = x.length;
  for (let i = 0; i < N; i += 32) {
    const [b0, b1, b2, a1, a2] = coef(kind, f(i / N), q);
    for (let j = i, e = Math.min(N, i + 32); j < e; j++) {
      const v = x[j],
        y = b0 * v + z1;
      z1 = b1 * v - a1 * y + z2;
      z2 = b2 * v - a2 * y;
      x[j] = y;
    }
  }
  return x;
}

/* ---------- transformada rápida ---------- */
const twiddles = new Map<number, { c: Float64Array; s: Float64Array; r: Uint32Array }>();
function plan(n: number) {
  let t = twiddles.get(n);
  if (t) return t;
  const c = new Float64Array(n / 2),
    s = new Float64Array(n / 2),
    r = new Uint32Array(n),
    bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) {
    c[i] = Math.cos((2 * Math.PI * i) / n);
    s[i] = Math.sin((2 * Math.PI * i) / n);
  }
  for (let i = 1; i < n; i++) r[i] = (r[i >> 1] >> 1) | ((i & 1) << (bits - 1));
  if (twiddles.size > 8) twiddles.clear();
  twiddles.set(n, (t = { c, s, r }));
  return t;
}
/** transformada no lugar; n precisa ser potência de 2 */
export function fft(re: Buf, im: Buf, back = false): void {
  const n = re.length,
    { c, s, r } = plan(n);
  for (let i = 0; i < n; i++) {
    const j = r[i];
    if (j > i) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let h = 1; h < n; h <<= 1) {
    const st = n / (2 * h);
    for (let i = 0; i < n; i += 2 * h)
      for (let j = i, k = 0; j < i + h; j++, k += st) {
        const wr = c[k],
          wi = back ? s[k] : -s[k],
          l = j + h,
          xr = re[l] * wr - im[l] * wi,
          xi = re[l] * wi + im[l] * wr;
        re[l] = re[j] - xr;
        im[l] = im[j] - xi;
        re[j] += xr;
        im[j] += xi;
      }
  }
  if (back)
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
}
export const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));
/** passa um som mono por uma resposta estéreo (o eco de um lugar) */
export function convolve(x: Buf, hl: Buf, hr: Buf): [Buf, Buf] {
  const len = x.length + hl.length - 1,
    n = pow2(len),
    ar = new Float64Array(n),
    ai = new Float64Array(n),
    br = new Float64Array(n),
    bi = new Float64Array(n);
  ar.set(x);
  br.set(hl);
  bi.set(hr);
  fft(ar, ai);
  fft(br, bi);
  for (let i = 0; i < n; i++) {
    const r = ar[i] * br[i] - ai[i] * bi[i];
    ai[i] = ar[i] * bi[i] + ai[i] * br[i];
    ar[i] = r;
  }
  fft(ar, ai, true);
  return [ar.slice(0, len), ai.slice(0, len)];
}

/* ---------- dinâmica ---------- */
export function peak(...C: Buf[]): number {
  let p = 0;
  for (const x of C) for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i]));
  return p;
}
/** satura como um microfone no limite: hard de 1 (macio) a 8 (corta reto) */
export function saturate(x: Buf, drive: number, hard = 3): Buf {
  for (let i = 0; i < x.length; i++) {
    const v = x[i] * drive;
    x[i] = v / (1 + Math.abs(v) ** hard) ** (1 / hard);
  }
  return x;
}
/** compressor: segura os picos e traz a cauda para a frente */
export function compress(C: Buf[], o: { floor: number; ratio: number; attack: number; release: number; makeup?: number }): void {
  const ka = Math.exp(-1 / (o.attack * RATE)),
    kr = Math.exp(-1 / (o.release * RATE)),
    m = o.makeup ?? 1,
    n = C[0].length;
  let e = 0;
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (const x of C) v = Math.max(v, Math.abs(x[i]));
    e = v > e ? ka * e + (1 - ka) * v : kr * e + (1 - kr) * v;
    const g = (e > o.floor ? (e / o.floor) ** (1 / o.ratio - 1) : 1) * m;
    for (const x of C) x[i] *= g;
  }
}
/** garante que nada passa do teto, baixando o volume um pouco antes do pico */
export function limit(C: Buf[], ceil = 0.89, look = 0.0015): void {
  const n = C[0].length,
    w = Math.max(2, samples(look)),
    need = new Float64Array(n + w).fill(1);
  let any = false;
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (const x of C) v = Math.max(v, Math.abs(x[i]));
    if (v > ceil) {
      need[i] = ceil / v;
      any = true;
    }
  }
  if (!any) return;
  // menor ganho da janela à frente e, por cima, média: a curva desce antes do pico e nunca passa dele
  const q = new Int32Array(n + w),
    low = new Float64Array(n + w);
  let h = 0,
    t = 0;
  for (let i = 0; i < n + w; i++) {
    while (t > h && need[q[t - 1]] >= need[i]) t--;
    q[t++] = i;
    if (q[h] <= i - w) h++;
    low[i] = need[q[h]];
  }
  let sum = w;
  const last = new Float64Array(w).fill(1);
  let rel = 1;
  const kr = Math.exp(-1 / (0.05 * RATE));
  for (let i = 0; i < n + w; i++) {
    rel = low[i] < rel ? low[i] : Math.min(low[i], rel * kr + (1 - kr));
    sum += rel - last[i % w];
    last[i % w] = rel;
    const g = sum / w,
      j = i - w + 1;
    if (j >= 0 && j < n) for (const x of C) x[j] *= g;
  }
  for (const x of C) for (let i = 0; i < n; i++) x[i] = clamp(x[i], -ceil, ceil);
}
/** arremate nas pontas, para não estalar no começo nem no fim */
export function edges(C: Buf[], fadeIn = 0.0002, fadeOut = 0.03): void {
  const n = C[0].length,
    a = Math.min(n, samples(fadeIn)),
    b = Math.min(n, samples(fadeOut));
  for (const x of C) {
    for (let i = 0; i < a; i++) x[i] *= i / a;
    for (let i = 0; i < b; i++) x[n - 1 - i] *= (i / b) ** 1.5;
  }
}
/** corta o silêncio do fim */
export function trim(C: Buf[], floor = 1e-4, keep = 0.04): Buf[] {
  let e = C[0].length - 1;
  while (e > 0 && C.every((x) => Math.abs(x[e]) < floor)) e--;
  const n = Math.min(C[0].length, e + samples(keep));
  return C.map((x) => x.slice(0, n));
}
/** emenda o fim no começo: o som vira um ciclo sem costura */
export function loopable(x: Buf, seam: number): Buf {
  const s = Math.min(samples(seam), x.length >> 1),
    n = x.length - s,
    y = x.slice(0, n);
  for (let i = 0; i < s; i++) {
    const k = i / s;
    y[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k);
  }
  return y;
}
/** toca mais rápido ou mais devagar, com curva suave entre as amostras */
export function repitch(x: ArrayLike<number>, speed: number): Buf {
  const n = Math.max(1, Math.floor(x.length / speed)),
    y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * speed,
      j = Math.floor(p),
      f = p - j,
      a = x[Math.max(0, j - 1)] ?? 0,
      b = x[j] ?? 0,
      c = x[j + 1] ?? 0,
      d = x[j + 2] ?? 0;
    y[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  return y;
}

/* ---------- arquivo WAV ---------- */
export function wav(C: ArrayLike<number>[], bits: 16 | 24 = 24, rate = RATE): Uint8Array {
  const ch = C.length,
    n = C[0].length,
    by = bits / 8,
    size = n * ch * by,
    u = new Uint8Array(44 + size + (size & 1)),
    v = new DataView(u.buffer),
    text = (o: number, s: string) => {
      for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i);
    };
  text(0, 'RIFF');
  v.setUint32(4, u.length - 8, true);
  text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, ch, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * ch * by, true);
  v.setUint16(32, ch * by, true);
  v.setUint16(34, bits, true);
  text(36, 'data');
  v.setUint32(40, size, true);
  // no de 16 bits, um sussurro de ruído disfarça os degraus
  const r = rng(7),
    top = bits === 16 ? 32767 : 8388607;
  let o = 44;
  for (let i = 0; i < n; i++)
    for (let c = 0; c < ch; c++) {
      const q = Math.round(clamp(C[c][i], -1, 1) * top + (bits === 16 ? r() - r() : 0)),
        w = clamp(q, -top - 1, top);
      if (bits === 16) v.setInt16(o, w, true);
      else {
        u[o] = w & 255;
        u[o + 1] = (w >> 8) & 255;
        u[o + 2] = (w >> 16) & 255;
      }
      o += by;
    }
  return u;
}
/** lê um WAV comum (16, 24 ou 32 bits); devolve null se for outra coisa */
export function readWav(u: Uint8Array): { rate: number; ch: Float32Array[] } | null {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength),
    id = (o: number) => String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]);
  if (u.length < 44 || id(0) !== 'RIFF' || id(8) !== 'WAVE') return null;
  let o = 12,
    fmt = 0,
    nc = 1,
    rate = RATE,
    bits = 16;
  while (o + 8 <= u.length) {
    const k = id(o),
      s = v.getUint32(o + 4, true);
    if (k === 'fmt ') {
      fmt = v.getUint16(o + 8, true);
      nc = v.getUint16(o + 10, true);
      rate = v.getUint32(o + 12, true);
      bits = v.getUint16(o + 22, true);
      if (fmt === 0xfffe) fmt = v.getUint16(o + 32, true);
    } else if (k === 'data') {
      const by = bits / 8,
        n = Math.floor(Math.min(s, u.length - o - 8) / (by * nc)),
        ch = Array.from({ length: nc }, () => new Float32Array(n));
      if (!(fmt === 1 && [16, 24, 32].includes(bits)) && !(fmt === 3 && bits === 32)) return null;
      for (let i = 0, p = o + 8; i < n; i++)
        for (let c = 0; c < nc; c++, p += by)
          ch[c][i] =
            fmt === 3
              ? v.getFloat32(p, true)
              : bits === 16
                ? v.getInt16(p, true) / 32768
                : bits === 24
                  ? (u[p] | (u[p + 1] << 8) | (v.getInt8(p + 2) << 16)) / 8388608
                  : v.getInt32(p, true) / 2147483648;
      return { rate, ch };
    }
    o += 8 + s + (s & 1);
  }
  return null;
}
