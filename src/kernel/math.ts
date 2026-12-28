/** Matemática básica: vetores como tuplas [x,y,z], matrizes 4x4 coluna-maior. Y para cima, metros, graus na API pública. */
export type V2 = [number, number];
export type V3 = [number, number, number];
export type M4 = number[];

export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const EPS = 1e-9;

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a || 1e-12));
  return t * t * (3 - 2 * t);
};
export const mapRange = (x: number, a: number, b: number, c: number, d: number) => c + ((x - a) / (b - a || 1e-12)) * (d - c);

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const mulv = (a: V3, b: V3): V3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
export const mad = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-20 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
};
export const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];
export const angleBetween = (a: V3, b: V3) => Math.acos(clamp(dot(norm(a), norm(b)), -1, 1));

/** Vetor qualquer perpendicular (unitário). */
export function perp(a: V3): V3 {
  const n = norm(a);
  const h: V3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  return norm(cross(h, n));
}
/** Base ortonormal [t, b, n] com n = direção dada. */
export function basis(n: V3, up?: V3): [V3, V3, V3] {
  const z = norm(n);
  let t: V3;
  if (up && len(cross(up, z)) > 1e-6) t = norm(cross(up, z));
  else t = perp(z);
  return [t, cross(z, t), z];
}
export function rotateAround(v: V3, axis: V3, ang: number): V3 {
  const k = norm(axis),
    c = Math.cos(ang),
    s = Math.sin(ang),
    d = dot(k, v) * (1 - c),
    x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}

/* ---------- matrizes ---------- */
export const ident = (): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function mmul(a: M4, b: M4): M4 {
  const o = new Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export const translation = (v: V3): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, v[0], v[1], v[2], 1];
export const scaling = (v: V3): M4 => [v[0], 0, 0, 0, 0, v[1], 0, 0, 0, 0, v[2], 0, 0, 0, 0, 1];
export function rotationAxis(axis: V3, ang: number): M4 {
  const [x, y, z] = norm(axis),
    c = Math.cos(ang),
    s = Math.sin(ang),
    t = 1 - c;
  return [
    t * x * x + c,
    t * x * y + s * z,
    t * x * z - s * y,
    0,
    t * x * y - s * z,
    t * y * y + c,
    t * y * z + s * x,
    0,
    t * x * z + s * y,
    t * y * z - s * x,
    t * z * z + c,
    0,
    0,
    0,
    0,
    1,
  ];
}
/** Euler em graus, ordem X depois Y depois Z (igual a três rotações aplicadas nessa sequência no espaço do mundo). */
export function rotationEuler(r: V3): M4 {
  let m = rotationAxis([1, 0, 0], r[0] * DEG);
  m = mmul(rotationAxis([0, 1, 0], r[1] * DEG), m);
  return mmul(rotationAxis([0, 0, 1], r[2] * DEG), m);
}
/** Os ângulos de Euler (graus, na ordem de rotationEuler) da parte de giro de uma matriz. */
export const eulerOf = (m: M4): V3 => {
  const y = Math.asin(clamp(-m[2], -1, 1)),
    flat = Math.abs(m[2]) > 0.999999;
  return [(flat ? Math.atan2(-m[9], m[5]) : Math.atan2(m[6], m[10])) / DEG, y / DEG, (flat ? 0 : Math.atan2(m[1], m[0])) / DEG];
};
/** Matriz cujas colunas são os eixos x,y,z e a origem. */
export const fromFrame = (x: V3, y: V3, z: V3, o: V3): M4 => [
  x[0],
  x[1],
  x[2],
  0,
  y[0],
  y[1],
  y[2],
  0,
  z[0],
  z[1],
  z[2],
  0,
  o[0],
  o[1],
  o[2],
  1,
];
export const xf = (m: M4, p: V3): V3 => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
];
export const xfd = (m: M4, p: V3): V3 => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2],
];
export function det3(m: M4) {
  return m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
}
export function invert(m: M4): M4 {
  const a = m,
    o = new Array(16);
  const b00 = a[0] * a[5] - a[1] * a[4],
    b01 = a[0] * a[6] - a[2] * a[4],
    b02 = a[0] * a[7] - a[3] * a[4],
    b03 = a[1] * a[6] - a[2] * a[5];
  const b04 = a[1] * a[7] - a[3] * a[5],
    b05 = a[2] * a[7] - a[3] * a[6],
    b06 = a[8] * a[13] - a[9] * a[12],
    b07 = a[8] * a[14] - a[10] * a[12];
  const b08 = a[8] * a[15] - a[11] * a[12],
    b09 = a[9] * a[14] - a[10] * a[13],
    b10 = a[9] * a[15] - a[11] * a[13],
    b11 = a[10] * a[15] - a[11] * a[14];
  let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!d) return ident();
  d = 1 / d;
  o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d;
  o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d;
  o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d;
  o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
  o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d;
  o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d;
  o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d;
  o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
  o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d;
  o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d;
  o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d;
  o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
  o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d;
  o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d;
  o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d;
  o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
  return o;
}
/** Matriz que leva +Y para a direção dada (útil para plantar peças em superfícies). */
export function alignY(dir: V3, origin: V3 = [0, 0, 0], hint?: V3): M4 {
  const y = norm(dir);
  let z: V3 = hint ? sub(hint, mul(y, dot(hint, y))) : [0, 0, 0];
  if (len(z) < 1e-6) z = perp(y);
  z = norm(z);
  return fromFrame(cross(y, z), y, z, origin);
}

/* ---------- cor ---------- */
export type ColorIn = string | V3 | number;
const NAMED: Record<string, string> = {
  white: '#ffffff',
  black: '#000000',
  red: '#ff0000',
  green: '#00ff00',
  blue: '#0000ff',
  gray: '#808080',
  grey: '#808080',
};
/** Qualquer cor -> [r,g,b] sRGB 0..1 */
export function srgb(c: ColorIn): V3 {
  if (typeof c === 'number') return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  if (Array.isArray(c)) return [c[0], c[1], c[2]];
  let s = (NAMED[c] ?? c).trim();
  const hsl = /^hsl\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/.exec(s);
  if (hsl) return hsl2rgb(+hsl[1] / 360, +hsl[2] / 100, +hsl[3] / 100);
  const rgb = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(s);
  if (rgb) return [+rgb[1] / 255, +rgb[2] / 255, +rgb[3] / 255];
  s = s.replace('#', '');
  if (s.length === 3) s = s.replace(/./g, '$&$&');
  if (!/^[0-9a-f]{6}/i.test(s)) throw new Error(`Cor inválida: "${c}". Use "#rrggbb", "hsl(h s% l%)" ou [r,g,b] de 0 a 1.`);
  return [parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255];
}
export const toHex = (c: V3) =>
  '#' +
  c
    .map((x) =>
      Math.round(clamp(x) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const s2l = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
export const l2s = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
export function rgb2hsl([r, g, b]: V3): V3 {
  const a = Math.max(r, g, b),
    i = Math.min(r, g, b),
    d = a - i,
    l = (a + i) / 2;
  if (d < 1e-6) return [0, 0, l];
  const h = a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, d / (1 - Math.abs(2 * l - 1)), l];
}
export function hsl2rgb(h: number, s: number, l: number): V3 {
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
