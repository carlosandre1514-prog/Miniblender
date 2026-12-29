import type { V3 } from '../kernel/math.ts';

/** Caixa de luz ou sol visto do centro da cena. az/el em graus; w,h = meia-largura tangencial. */
export interface Lamp {
  az: number;
  el: number;
  w: number;
  h: number;
  i: number;
  c: V3;
  soft?: number;
  round?: boolean;
  key?: boolean;
}
export interface EnvDef {
  l: string;
  sky: (y: number, az: number) => V3;
  lamps: Lamp[];
  bg: [string, string, string];
  level?: number;
  outdoor?: boolean;
}
export interface EnvData {
  id: string;
  w: number;
  h: number;
  /** RGBA float, equirretangular, sem o sol pontual */ data: Float32Array;
  /** harmônicos: tudo e só o resto (sem a luz principal) */ sh: Float32Array;
  shRest: Float32Array;
  key: { dir: V3; color: V3; size: number };
  /** irradiância total sobre o chão */ up: V3;
  bg: [string, string, string];
  outdoor: boolean;
  /** direção sorteada por importância e a irradiância que ela representa (já dividida pela pdf) */ sample(
    u: number,
    v: number,
  ): { dir: V3; color: V3; /** ângulo sólido que a amostra representa, em esterradianos */ solid: number };
  /** ponto da luz principal */ keySample(u: number, v: number): V3;
}

const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  sst = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
const grad =
  (stops: [number, V3][]) =>
  (y: number): V3 => {
    for (let i = 1; i < stops.length; i++)
      if (y <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], sst(stops[i - 1][0], stops[i][0], y));
    return stops[stops.length - 1][1];
  };
const g = (v: number, t: V3 = [1, 1, 1]): V3 => [v * t[0], v * t[1], v * t[2]],
  WARM: V3 = [1, 0.93, 0.84],
  COOL: V3 = [0.86, 0.93, 1.05],
  N: V3 = [1, 1, 1];

export const ENVS: Record<string, EnvDef> = {
  estudio: {
    l: 'Estúdio claro',
    bg: ['#e4e3df', '#cfcdc8', '#b9b6b0'],
    sky: grad([
      [-1, g(0.3, WARM)],
      [-0.1, g(0.34)],
      [0.35, g(0.42)],
      [1, g(0.55)],
    ]),
    lamps: [
      { az: -42, el: 46, w: 0.55, h: 0.55, i: 11, c: WARM, key: true },
      { az: 78, el: 22, w: 0.32, h: 0.85, i: 2.6, c: COOL },
      { az: 0, el: 86, w: 0.9, h: 0.5, i: 1.6, c: N },
      { az: 158, el: 34, w: 0.28, h: 0.7, i: 6, c: COOL },
      { az: -140, el: 26, w: 0.22, h: 0.6, i: 3.2, c: N },
    ],
  },
  vitrine: {
    l: 'Mesa de produto',
    bg: ['#d6d5d1', '#c2c0bb', '#a5a29c'],
    // rebatedor claro na frente e embaixo: é o que mostra a lateral de metal escuro
    sky: grad([
      [-1, g(0.42, WARM)],
      [-0.45, g(0.85)],
      [-0.05, g(1.15)],
      [0.12, g(0.62)],
      [0.5, g(0.4)],
      [1, g(0.7)],
    ]),
    level: 0.94,
    lamps: [
      { az: -40, el: 50, w: 0.62, h: 0.5, i: 9.5, c: WARM, key: true },
      { az: 24, el: 30, w: 0.9, h: 0.16, i: 2.2, c: N },
      { az: 82, el: 20, w: 0.2, h: 0.95, i: 5.5, c: COOL },
      { az: 0, el: 86, w: 1.1, h: 0.4, i: 2.4, c: N },
      { az: 160, el: 34, w: 0.3, h: 0.7, i: 6.5, c: COOL },
      { az: -136, el: 26, w: 0.22, h: 0.6, i: 3.4, c: N },
    ],
  },
  grafite: {
    l: 'Estúdio escuro',
    bg: ['#2c2f34', '#1d1f23', '#121316'],
    level: 0.92,
    sky: grad([
      [-1, g(0.025)],
      [0, g(0.045)],
      [1, g(0.07, COOL)],
    ]),
    lamps: [
      { az: -48, el: 50, w: 0.5, h: 0.62, i: 12, c: WARM, key: true },
      { az: 82, el: 18, w: 0.16, h: 1.0, i: 7, c: COOL },
      { az: -98, el: 16, w: 0.12, h: 0.95, i: 5, c: N },
      { az: 165, el: 38, w: 0.5, h: 0.3, i: 9, c: COOL },
      { az: 0, el: 88, w: 0.75, h: 0.25, i: 3.5, c: N },
    ],
  },
  ficha: {
    l: 'Ficha de personagem',
    bg: ['#1a1a20', '#3b3e48', '#5d6270'],
    level: 0.92,
    // luz principal alta, recorte claro dos dois lados e quase nada de preenchimento: a silhueta escura salta do fundo
    sky: grad([
      [-1, g(0.018)],
      [0, g(0.028)],
      [1, g(0.055, COOL)],
    ]),
    lamps: [
      { az: -26, el: 56, w: 0.46, h: 0.42, i: 12.5, c: [1, 0.97, 0.93], key: true },
      { az: 30, el: 38, w: 0.3, h: 0.5, i: 3, c: N },
      { az: 112, el: 22, w: 0.18, h: 1.05, i: 14, c: [0.93, 0.97, 1.04] },
      { az: -112, el: 22, w: 0.18, h: 1.05, i: 14, c: [0.93, 0.97, 1.04] },
      { az: 180, el: 52, w: 0.6, h: 0.24, i: 6, c: COOL },
    ],
  },
  duelo: {
    l: 'Duelo: fundo preto e recortes finos',
    bg: ['#0b0b0d', '#15151a', '#08080a'],
    level: 0.92,
    // luz de arte de personagem: principal pequena e alta, faixas finas dos lados e quase nenhum preenchimento. Metal fica escuro com fio claro na quina
    sky: grad([
      [-1, g(0.008)],
      [0, g(0.014)],
      [1, g(0.034)],
    ]),
    lamps: [
      { az: -30, el: 54, w: 0.22, h: 0.24, i: 40, c: [1, 0.96, 0.94], key: true },
      { az: 34, el: 40, w: 0.13, h: 0.3, i: 13, c: [1, 0.96, 0.95] },
      { az: 64, el: 8, w: 0.035, h: 0.85, i: 13, c: [1, 0.93, 0.9] },
      { az: -64, el: 8, w: 0.035, h: 0.85, i: 13, c: [1, 0.93, 0.9] },
      { az: 118, el: 26, w: 0.09, h: 1.0, i: 30, c: [1, 0.95, 0.97] },
      { az: -118, el: 26, w: 0.09, h: 1.0, i: 30, c: [1, 0.95, 0.97] },
      { az: 180, el: 58, w: 0.55, h: 0.12, i: 14, c: [0.98, 0.95, 1] },
    ],
  },
  dia: {
    l: 'Dia de sol',
    outdoor: true,
    bg: ['#7fa9d6', '#cfe0ec', '#b7b09f'],
    sky: grad([
      [-1, [0.3, 0.27, 0.22]],
      [-0.03, [0.42, 0.4, 0.36]],
      [0.03, [0.95, 1.0, 1.05]],
      [0.25, [0.62, 0.8, 1.08]],
      [1, [0.24, 0.42, 0.86]],
    ]),
    lamps: [{ az: -38, el: 48, w: 0.045, h: 0.045, i: 900, c: [1, 0.94, 0.82], round: true, key: true, soft: 0.2 }],
  },
  dourado: {
    l: 'Fim de tarde',
    outdoor: true,
    bg: ['#6f7fa6', '#f0b98a', '#8d6f58'],
    sky: grad([
      [-1, [0.16, 0.12, 0.1]],
      [-0.03, [0.3, 0.2, 0.14]],
      [0.02, [1.45, 0.78, 0.38]],
      [0.18, [0.85, 0.62, 0.52]],
      [0.5, [0.32, 0.38, 0.58]],
      [1, [0.14, 0.2, 0.4]],
    ]),
    lamps: [{ az: -58, el: 16, w: 0.055, h: 0.055, i: 520, c: [1, 0.62, 0.3], round: true, key: true, soft: 0.3 }],
  },
  nublado: {
    l: 'Céu nublado',
    outdoor: true,
    bg: ['#c3cbd2', '#dde1e3', '#a9a7a0'],
    sky: grad([
      [-1, g(0.24, WARM)],
      [-0.02, g(0.34)],
      [0.05, g(0.85, COOL)],
      [1, g(1.35, COOL)],
    ]),
    lamps: [{ az: -30, el: 60, w: 0.9, h: 0.9, i: 1.1, c: N, round: true, key: true, soft: 0.9 }],
  },
  janela: {
    l: 'Luz de janela',
    bg: ['#8e7f70', '#6d6055', '#4a4038'],
    level: 0.85,
    sky: grad([
      [-1, g(0.1, [1, 0.82, 0.62])],
      [0, g(0.17, [1, 0.86, 0.7])],
      [1, g(0.24, [1, 0.9, 0.78])],
    ]),
    lamps: [
      { az: -78, el: 24, w: 0.42, h: 0.72, i: 13, c: [0.92, 0.97, 1.06], key: true, soft: 0.06 },
      { az: 70, el: 62, w: 0.12, h: 0.12, i: 14, c: [1, 0.68, 0.36], round: true, soft: 0.5 },
      { az: 175, el: 10, w: 0.5, h: 0.3, i: 0.7, c: [1, 0.75, 0.5] },
    ],
  },
  noite: {
    l: 'Noite',
    outdoor: true,
    bg: ['#141d33', '#26324a', '#12151c'],
    level: 0.5,
    sky: grad([
      [-1, [0.012, 0.014, 0.02]],
      [0, [0.05, 0.065, 0.1]],
      [0.1, [0.075, 0.1, 0.17]],
      [1, [0.02, 0.035, 0.085]],
    ]),
    lamps: [
      { az: 40, el: 42, w: 0.1, h: 0.1, i: 42, c: [0.62, 0.78, 1.1], round: true, key: true, soft: 0.3 },
      { az: -80, el: 12, w: 0.3, h: 0.22, i: 2.6, c: [1, 0.55, 0.22] },
    ],
  },
  neon: {
    l: 'Néon',
    bg: ['#1a1630', '#231a3a', '#0d0b18'],
    level: 0.7,
    sky: grad([
      [-1, [0.012, 0.01, 0.022]],
      [0, [0.03, 0.022, 0.06]],
      [1, [0.02, 0.025, 0.06]],
    ]),
    lamps: [
      { az: -64, el: 30, w: 0.18, h: 0.85, i: 13, c: [1.1, 0.16, 0.62], key: true },
      { az: 66, el: 26, w: 0.18, h: 0.85, i: 12, c: [0.1, 0.62, 1.15] },
      { az: 178, el: 40, w: 0.8, h: 0.1, i: 8, c: [0.55, 0.3, 1.2] },
      { az: 0, el: 80, w: 0.4, h: 0.3, i: 1.6, c: N },
    ],
  },
};
export const ENV_IDS = Object.keys(ENVS);
export const dirOf = (az: number, el: number): V3 => {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
};

/** Calcula a iluminação de um ambiente. `turn` gira tudo em graus; `power` multiplica a intensidade. */
export function makeEnv(id: string | EnvDef, o: { turn?: number; key?: number; power?: number; w?: number } = {}): EnvData {
  const d = typeof id === 'string' ? ENVS[id] : id;
  if (!d) throw new Error(`Ambiente "${id}" não existe. Use: ${ENV_IDS.join(', ')}.`);
  const w = o.w ?? 1024,
    h = w / 2,
    data = new Float32Array(w * h * 4),
    turn = o.turn ?? 0,
    sh = new Float32Array(27),
    shKey = new Float32Array(27),
    kv: V3 = [0, 0, 0],
    kc: V3 = [0, 0, 0];
  const L = d.lamps.map((l) => {
    const c = dirOf(l.az + turn, l.el),
      up: V3 = Math.abs(c[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0],
      x: V3 = [up[1] * c[2] - up[2] * c[1], up[2] * c[0] - up[0] * c[2], up[0] * c[1] - up[1] * c[0]],
      n = Math.hypot(...x);
    x[0] /= n;
    x[1] /= n;
    x[2] /= n;
    const y: V3 = [c[1] * x[2] - c[2] * x[1], c[2] * x[0] - c[0] * x[2], c[0] * x[1] - c[1] * x[0]],
      sf = l.soft ?? 0.1,
      ext = Math.hypot(l.w, l.h) * (1 + sf);
    return { ...l, dir: c, x, y, sf, i: l.i * (l.key ? (o.key ?? 1) : 1), cos: Math.cos(Math.atan(ext)) };
  });
  const rowW = new Float64Array(h),
    lum = new Float64Array(w * h),
    Y = new Float64Array(9);
  for (let j = 0; j < h; j++) {
    const th = ((j + 0.5) / h) * Math.PI,
      y = Math.cos(th),
      s = Math.sin(th),
      dw = ((2 * Math.PI) / w) * (Math.PI / h) * s;
    rowW[j] = dw;
    for (let i = 0; i < w; i++) {
      // convenção do three: u = atan(z, x)/2π + 0.5
      const ph = ((i + 0.5) / w - 0.5) * 2 * Math.PI,
        x = Math.cos(ph) * s,
        z = Math.sin(ph) * s,
        c = d.sky(y, Math.atan2(x, z));
      let r = c[0],
        gg = c[1],
        b = c[2],
        kr = 0,
        kg = 0,
        kb = 0;
      for (const l of L) {
        const t = x * l.dir[0] + y * l.dir[1] + z * l.dir[2];
        if (t < l.cos) continue;
        const px = (x * l.x[0] + y * l.x[1] + z * l.x[2]) / t / l.w,
          py = (x * l.y[0] + y * l.y[1] + z * l.y[2]) / t / l.h;
        let m: number;
        if (l.round) m = sst(1 + l.sf, 1 - l.sf, Math.hypot(px, py));
        else
          m =
            sst(1 + l.sf, 1 - l.sf, Math.abs(px)) *
            sst(1 + l.sf, 1 - l.sf, Math.abs(py)) *
            (0.72 + 0.28 * Math.exp(-(px * px + py * py) * 1.6));
        if (m <= 0) continue;
        const k = m * l.i;
        if (l.key) {
          kr += k * l.c[0];
          kg += k * l.c[1];
          kb += k * l.c[2];
        }
        r += k * l.c[0];
        gg += k * l.c[1];
        b += k * l.c[2];
      }
      const q = 4 * (j * w + i);
      data[q] = r;
      data[q + 1] = gg;
      data[q + 2] = b;
      data[q + 3] = 1;
      lum[j * w + i] = (0.2126 * r + 0.7152 * gg + 0.0722 * b) * dw;
      Y[0] = 0.282095;
      Y[1] = 0.488603 * y;
      Y[2] = 0.488603 * z;
      Y[3] = 0.488603 * x;
      Y[4] = 1.092548 * x * y;
      Y[5] = 1.092548 * y * z;
      Y[6] = 0.315392 * (3 * z * z - 1);
      Y[7] = 1.092548 * x * z;
      Y[8] = 0.546274 * (x * x - y * y);
      for (let k = 0; k < 9; k++) {
        const f = Y[k] * dw;
        sh[3 * k] += r * f;
        sh[3 * k + 1] += gg * f;
        sh[3 * k + 2] += b * f;
        if (kr + kg + kb > 0) {
          shKey[3 * k] += kr * f;
          shKey[3 * k + 1] += kg * f;
          shKey[3 * k + 2] += kb * f;
        }
      }
      if (kr + kg + kb > 0) {
        const e = (kr + kg + kb) * dw;
        kv[0] += x * e;
        kv[1] += y * e;
        kv[2] += z * e;
        kc[0] += kr * dw;
        kc[1] += kg * dw;
        kc[2] += kb * dw;
      }
    }
  }
  const kl = Math.hypot(...kv) || 1,
    key = L.find((l) => l.key) ?? L[0],
    eff = kl / (kc[0] + kc[1] + kc[2] || 1),
    rest = sh.map((v, i) => v - shKey[i]),
    up: V3 = [0, 0, 0];
  for (let j = 0; j < h / 2; j++) {
    const y = Math.cos(((j + 0.5) / h) * Math.PI);
    for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) up[k] += data[4 * (j * w + i) + k] * y * rowW[j];
  }
  // nível automático: um cartão branco voltado para a câmera e para cima recebe ~π
  {
    const q: V3 = [0, 0.6, 0.8];
    let e = 0;
    for (let j = 0; j < h; j++) {
      const y = Math.cos(((j + 0.5) / h) * Math.PI),
        s = Math.sqrt(1 - y * y);
      for (let i = 0; i < w; i++) {
        const z = Math.sin(((i + 0.5) / w - 0.5) * 2 * Math.PI) * s,
          c = y * q[1] + z * q[2];
        if (c > 0) e += lum[j * w + i] * c;
      }
    }
    const k = (Math.PI * (d.level ?? 1) * (o.power ?? 1)) / (e || 1);
    for (let i = 0; i < data.length; i += 4) {
      data[i] *= k;
      data[i + 1] *= k;
      data[i + 2] *= k;
    }
    for (let i = 0; i < 27; i++) {
      sh[i] *= k;
      rest[i] *= k;
    }
    for (let i = 0; i < 3; i++) {
      up[i] *= k;
      kc[i] *= k;
    }
    for (let i = 0; i < lum.length; i++) lum[i] *= k;
  }
  // tabela de sorteio por luminância
  const cdf = new Float64Array(w * h + 1),
    row = new Float64Array(h + 1);
  for (let j = 0; j < h; j++) {
    let a = 0;
    for (let i = 0; i < w; i++) {
      a += lum[j * w + i];
      cdf[j * w + i] = a;
    }
    row[j + 1] = row[j] + a;
  }
  const tot = row[h];
  const find = (a: Float64Array, lo: number, hi: number, v: number) => {
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (a[m] < v) lo = m + 1;
      else hi = m;
    }
    return lo;
  };
  return {
    id: typeof id === 'string' ? id : d.l,
    w,
    h,
    data,
    sh,
    shRest: rest,
    key: { dir: [kv[0] / kl, kv[1] / kl, kv[2] / kl], color: [kc[0] * eff, kc[1] * eff, kc[2] * eff], size: (key.w + key.h) / 2 },
    up,
    bg: d.bg,
    outdoor: !!d.outdoor,
    sample(u, v) {
      const j = Math.min(h - 1, Math.max(0, find(row, 1, h, v * tot) - 1)),
        R = cdf[j * w + w - 1],
        i = Math.min(w - 1, find(cdf, j * w, j * w + w - 1, u * R) - j * w),
        th = ((j + 0.5) / h) * Math.PI,
        ph = ((i + 0.5) / w - 0.5) * 2 * Math.PI,
        s = Math.sin(th),
        q = 4 * (j * w + i),
        l = 0.2126 * data[q] + 0.7152 * data[q + 1] + 0.0722 * data[q + 2],
        k = tot / (l || 1);
      return { dir: [Math.cos(ph) * s, Math.cos(th), Math.sin(ph) * s], color: [data[q] * k, data[q + 1] * k, data[q + 2] * k], solid: k };
    },
    keySample(u, v) {
      let a: number, b: number;
      if (key.round) {
        const r = Math.sqrt(u),
          t = v * 2 * Math.PI;
        a = r * Math.cos(t);
        b = r * Math.sin(t);
      } else {
        a = 2 * u - 1;
        b = 2 * v - 1;
      }
      a *= key.w;
      b *= key.h;
      const p: V3 = [0, 1, 2].map((k) => key.dir[k] + key.x[k] * a + key.y[k] * b) as V3,
        n = Math.hypot(...p);
      return [p[0] / n, p[1] / n, p[2] / n];
    },
  };
}
