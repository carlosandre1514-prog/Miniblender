import { type V3, clamp, lerp } from './math.ts';

/** Gerador pseudoaleatório determinístico: a mesma semente dá sempre o mesmo modelo. */
export class Rng {
  private s: number;
  constructor(seed = 1) {
    this.s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
    this.next();
    this.next();
  }
  next() {
    let t = (this.s += 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a = 0, b = 1) {
    return a + (b - a) * this.next();
  }
  int(a: number, b: number) {
    return Math.floor(this.range(a, b + 1));
  }
  gauss(m = 0, s = 1) {
    return m + s * Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(6.283185307 * this.next());
  }
  pick<T>(a: T[]): T {
    return a[Math.min(a.length - 1, Math.floor(this.next() * a.length))];
  }
  chance(p: number) {
    return this.next() < p;
  }
  sphere(): V3 {
    const z = this.range(-1, 1),
      a = this.range(0, 6.283185307),
      r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), z, r * Math.sin(a)];
  }
  shuffle<T>(a: T[]): T[] {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
}

/* ---------- ruído de gradiente 3D (Perlin melhorado) ---------- */
const PERM = new Uint8Array(512);
{
  const r = new Rng(20260612),
    p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r.next() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}
function grad(h: number, x: number, y: number, z: number) {
  const g = h & 15,
    u = g < 8 ? x : y,
    v = g < 4 ? y : g === 12 || g === 14 ? x : z;
  return ((g & 1) === 0 ? u : -u) + ((g & 2) === 0 ? v : -v);
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** Ruído suave em torno de 0, aproximadamente -1..1. */
export function noise3(x: number, y: number, z: number): number {
  const fx = Math.floor(x),
    fy = Math.floor(y),
    fz = Math.floor(z);
  const X = fx & 255,
    Y = fy & 255,
    Z = fz & 255;
  x -= fx;
  y -= fy;
  z -= fz;
  const u = fade(x),
    v = fade(y),
    w = fade(z),
    A = PERM[X] + Y,
    AA = PERM[A] + Z,
    AB = PERM[A + 1] + Z,
    B = PERM[X + 1] + Y,
    BA = PERM[B] + Z,
    BB = PERM[B + 1] + Z;
  const a = lerp(
    lerp(grad(PERM[AA], x, y, z), grad(PERM[BA], x - 1, y, z), u),
    lerp(grad(PERM[AB], x, y - 1, z), grad(PERM[BB], x - 1, y - 1, z), u),
    v,
  );
  const b = lerp(
    lerp(grad(PERM[AA + 1], x, y, z - 1), grad(PERM[BA + 1], x - 1, y, z - 1), u),
    lerp(grad(PERM[AB + 1], x, y - 1, z - 1), grad(PERM[BB + 1], x - 1, y - 1, z - 1), u),
    v,
  );
  return lerp(a, b, w) * 1.0;
}
/** Soma de oitavas; ~ -1..1. */
export function fbm(x: number, y: number, z: number, oct = 4, gain = 0.5, lac = 2.02): number {
  let a = 1,
    s = 0,
    n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x, y, z);
    n += a;
    a *= gain;
    x = x * lac + 17.3;
    y = y * lac + 9.1;
    z = z * lac + 31.7;
  }
  return s / n;
}
/** Cristas (0..1): montanhas, veias, rugas. */
export function ridged(x: number, y: number, z: number, oct = 4, gain = 0.5): number {
  let a = 1,
    s = 0,
    n = 0;
  for (let i = 0; i < oct; i++) {
    const v = 1 - Math.abs(noise3(x, y, z));
    s += a * v * v;
    n += a;
    a *= gain;
    x = x * 2.03 + 11.9;
    y = y * 2.03 + 5.3;
    z = z * 2.03 + 23.1;
  }
  return s / n;
}
function hash3(x: number, y: number, z: number, k: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Voronoi 3D: f1/f2 = distância ao 1º/2º ponto, id = 0..1 da célula, edge = distância à borda. */
export function voronoi(x: number, y: number, z: number, jitter = 1): { f1: number; f2: number; id: number; edge: number; center: V3 } {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z);
  let f1 = 1e9,
    f2 = 1e9,
    id = 0,
    c: V3 = [0, 0, 0];
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (let d = -1; d <= 1; d++) {
        const cx = ix + a,
          cy = iy + b,
          cz = iz + d;
        const px = cx + 0.5 + (hash3(cx, cy, cz, 1) - 0.5) * jitter,
          py = cy + 0.5 + (hash3(cx, cy, cz, 2) - 0.5) * jitter,
          pz = cz + 0.5 + (hash3(cx, cy, cz, 3) - 0.5) * jitter;
        const q = Math.sqrt((px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2);
        if (q < f1) {
          f2 = f1;
          f1 = q;
          id = hash3(cx, cy, cz, 4);
          c = [px, py, pz];
        } else if (q < f2) f2 = q;
      }
  return { f1, f2, id, edge: f2 - f1, center: c };
}
export const hash1 = (i: number, seed = 0) => hash3(i | 0, seed | 0, 7, 5);
export const bias = (x: number, b: number) => {
  x = clamp(x);
  return x / ((1 / b - 2) * (1 - x) + 1);
};
