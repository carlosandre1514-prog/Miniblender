/**
 * Campo de distância de um objeto pronto, tirado dos triângulos dele: em cada ponto do espaço, quantos metros faltam até a superfície
 * (negativo por dentro). É com ele que a mão mede o que segura. Rasgos e furos em que nem a ponta de um dedo entra contam como cheios.
 */
import type { V3 } from '../kernel/math.ts';
import type { Dist } from './grasp.ts';

export interface FieldOpts {
  /** cantos da região medida, em metros */ min: V3;
  max: V3;
  /** lado de cada célula */ cell?: number;
  /** raio da bola que rola por fora: vão mais estreito que ela é cheio */ ball?: number;
}
/** distância ao quadrado de um ponto a um triângulo [ax … cz] */
export function triDist2(T: ArrayLike<number>, o: number, px: number, py: number, pz: number): number {
  const ax = T[o],
    ay = T[o + 1],
    az = T[o + 2],
    abx = T[o + 3] - ax,
    aby = T[o + 4] - ay,
    abz = T[o + 5] - az,
    acx = T[o + 6] - ax,
    acy = T[o + 7] - ay,
    acz = T[o + 8] - az,
    apx = px - ax,
    apy = py - ay,
    apz = pz - az,
    d1 = abx * apx + aby * apy + abz * apz,
    d2 = acx * apx + acy * apy + acz * apz,
    far = (u: number, v: number) => {
      const x = apx - abx * u - acx * v,
        y = apy - aby * u - acy * v,
        z = apz - abz * u - acz * v;
      return x * x + y * y + z * z;
    };
  if (d1 <= 0 && d2 <= 0) return far(0, 0);
  const aa = abx * abx + aby * aby + abz * abz,
    ac = abx * acx + aby * acy + abz * acz,
    cc = acx * acx + acy * acy + acz * acz,
    d3 = d1 - aa,
    d4 = d2 - ac;
  if (d3 >= 0 && d4 <= d3) return far(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return far(d1 / (d1 - d3 || 1e-30), 0);
  const d5 = d1 - ac,
    d6 = d2 - cc;
  if (d6 >= 0 && d5 <= d6) return far(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return far(0, d2 / (d2 - d6 || 1e-30));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1e-30);
    return far(1 - w, w);
  }
  const k = 1 / (va + vb + vc || 1e-30);
  return far(vb * k, vc * k);
}
/** distância (em células) de cada célula até a mais perta com on = 1: três varreduras exatas, uma por eixo */
function edt(on: Uint8Array, nx: number, ny: number, nz: number): Float32Array {
  const F = new Float32Array(on.length),
    N = Math.max(nx, ny, nz),
    f = new Float64Array(N),
    v = new Int32Array(N),
    z = new Float64Array(N + 1),
    BIG = 1e12;
  for (let i = 0; i < F.length; i++) F[i] = on[i] ? 0 : BIG;
  const line = (o: number, st: number, n: number) => {
    let k = -1;
    for (let q = 0; q < n; q++) {
      const a = (f[q] = F[o + q * st]);
      if (a >= BIG) continue;
      let s = -Infinity;
      while (k >= 0) {
        const p = v[k];
        s = (a + q * q - f[p] - p * p) / (2 * (q - p));
        if (s > z[k]) break;
        k--;
      }
      v[++k] = q;
      z[k] = k ? s : -Infinity;
    }
    if (k < 0) return;
    const top = k;
    k = 0;
    for (let q = 0; q < n; q++) {
      while (k < top && z[k + 1] < q) k++;
      const p = v[k];
      F[o + q * st] = (q - p) ** 2 + f[p];
    }
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) line(nx * (j + ny * k), 1, nx);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) line(i + nx * ny * k, nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) line(i + nx * j, nx * ny, nz);
  for (let i = 0; i < F.length; i++) F[i] = Math.sqrt(F[i]);
  return F;
}
/** mede triângulos soltos ([ax … cz] cada um): devolve a distância com sinal até a superfície de fora */
export function field(T: ArrayLike<number>, { min, max, cell = 0.002, ball = 0.0035 }: FieldOpts): Dist {
  const h = cell,
    [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / h) + 1),
    nxy = nx * ny,
    D = new Float32Array(nx * ny * nz).fill(1e9),
    band = ball + 2 * h;
  // perto da superfície, a distância exata até cada triângulo
  for (let o = 0; o < T.length; o += 9) {
    const r = [0, 1, 2].map((i) => {
      const a = Math.min(T[o + i], T[o + 3 + i], T[o + 6 + i]) - band - min[i],
        b = Math.max(T[o + i], T[o + 3 + i], T[o + 6 + i]) + band - min[i];
      return [Math.max(0, Math.ceil(a / h)), Math.min([nx, ny, nz][i] - 1, Math.floor(b / h))];
    });
    for (let k = r[2][0]; k <= r[2][1]; k++)
      for (let j = r[1][0]; j <= r[1][1]; j++)
        for (let i = r[0][0]; i <= r[0][1]; i++) {
          const q = i + nx * j + nxy * k,
            d = triDist2(T, o, min[0] + i * h, min[1] + j * h, min[2] + k * h);
          if (d < D[q]) D[q] = d;
        }
  }
  for (let q = 0; q < D.length; q++) D[q] = D[q] < band * band ? Math.sqrt(D[q]) : 1e3;
  // por onde passa uma bola vinda de fora
  const R = new Uint8Array(D.length),
    Q = new Int32Array(D.length);
  let n = 0;
  const push = (q: number) => {
    if (!R[q] && D[q] >= ball) {
      R[q] = 1;
      Q[n++] = q;
    }
  };
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) (push(i + nxy * k), push(i + nx * (ny - 1) + nxy * k));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) (push(i + nx * j), push(i + nx * j + nxy * (nz - 1)));
  for (let a = 0; a < n; a++) {
    const q = Q[a],
      i = q % nx,
      j = Math.floor(q / nx) % ny,
      k = Math.floor(q / nxy);
    if (i) push(q - 1);
    if (i < nx - 1) push(q + 1);
    if (j) push(q - nx);
    if (j < ny - 1) push(q + nx);
    if (k) push(q - nxy);
    if (k < nz - 1) push(q + nxy);
  }
  const inn = edt(R, nx, ny, nz),
    out = edt(
      R.map((x) => 1 - x),
      nx,
      ny,
      nz,
    ),
    G = new Float32Array(D.length),
    w = Math.ceil(ball / h) + 1,
    near: [number, number][] = [];
  for (let k = -w; k <= w; k++)
    for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) near.push([i + nx * j + nxy * k, h * Math.hypot(i, j, k)]);
  for (let q = 0; q < G.length; q++) {
    if (R[q]) G[q] = D[q] < 1 ? D[q] : ball + h * (out[q] - 0.5);
    else {
      let s = ball - h * inn[q];
      // a bola livre que mais avança até aqui diz a distância com precisão
      if (inn[q] <= w)
        for (const [o, r] of near) {
          const p = q + o;
          if (p >= 0 && p < R.length && R[p] && D[p] < 1 && D[p] - r > s) s = D[p] - r;
        }
      G[q] = s;
    }
  }
  return ([x, y, z]) => {
    const u = (x - min[0]) / h,
      v = (y - min[1]) / h,
      t = (z - min[2]) / h,
      a = u < 0 ? 0 : u > nx - 1.001 ? nx - 1.001 : u,
      b = v < 0 ? 0 : v > ny - 1.001 ? ny - 1.001 : v,
      c = t < 0 ? 0 : t > nz - 1.001 ? nz - 1.001 : t,
      i = a | 0,
      j = b | 0,
      k = c | 0,
      fx = a - i,
      fy = b - j,
      fz = c - k,
      q = i + nx * j + nxy * k,
      e = (p: number) => (G[p] * (1 - fx) + G[p + 1] * fx) * (1 - fy) + (G[p + nx] * (1 - fx) + G[p + nx + 1] * fx) * fy,
      g = e(q) * (1 - fz) + e(q + nxy) * fz;
    return a === u && b === v && c === t ? g : g + h * Math.hypot(u - a, v - b, t - c);
  };
}
