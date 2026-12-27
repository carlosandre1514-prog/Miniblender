/** Objetos que os efeitos jogam na cena: cápsula, bala, pedra, cristal… Medidas em metros, comprido no eixo x. */
import type { V3 } from '../kernel/math.ts';

export interface Lathe {
  P: number[];
  I: number[];
}
export interface Solid {
  name: string;
  color: string;
  metal: number;
  rough: number;
  /** facetas vivas em vez de superfície lisa */ flat?: boolean;
  /** cristal: a cor também sai de dentro */ glow?: boolean;
  /** deixa ver através */ glass?: boolean;
  /** metade do tamanho em cada eixo */ half: V3;
  mesh: () => Lathe;
}
/** gira um perfil [x, raio] em volta do eixo x; colour não muda a forma */
function lathe(profile: [number, number][], seg = 20): Lathe {
  const P: number[] = [],
    I: number[] = [];
  for (const [x, r] of profile)
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      P.push(x, Math.cos(a) * r, Math.sin(a) * r);
    }
  for (let i = 0; i + 1 < profile.length; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j,
        b = i * seg + ((j + 1) % seg),
        c = a + seg,
        d = b + seg;
      I.push(a, b, c, b, d, c);
    }
  return { P, I };
}
const mm = (L: [number, number][]) => L.map(([x, r]) => [x / 1000, r / 1000] as [number, number]);
/** estojo oco: por fora do culote à boca, por dentro de volta */
const casing = (len: number, rim: number, body: number, neck: number, shoulder: number): Lathe =>
  lathe(
    mm([
      [-len / 2, 0.01],
      [-len / 2, rim * 0.42],
      [-len / 2 + 0.25, rim * 0.44],
      [-len / 2 + 0.25, rim * 0.5],
      [-len / 2, rim],
      [-len / 2 + 1.3, rim],
      [-len / 2 + 1.7, rim * 0.86],
      [-len / 2 + 2.9, rim * 0.86],
      [-len / 2 + 3.6, body],
      [-len / 2 + len * shoulder, body * 0.95],
      [-len / 2 + len * (shoulder + 0.09), neck],
      [len / 2, neck],
      [len / 2, neck - 0.4],
      [-len / 2 + len * (shoulder + 0.09), neck - 0.4],
      [-len / 2 + len * shoulder, body * 0.95 - 0.8],
      [-len / 2 + 5, body * 0.8],
      [-len / 2 + 5, 0.01],
    ]),
  );
/** poliedro irregular a partir de pontos numa casca, com faces triangulares */
function chunk(sx: number, sy: number, sz: number, rough: number, seed: number): Lathe {
  const t = (1 + Math.sqrt(5)) / 2,
    V = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ],
    I = [
      0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8,
      3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
    ];
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const P = V.flatMap(([x, y, z]) => {
    const l = Math.hypot(x, y, z),
      k = 1 - rough * r();
    return [(x / l) * k * sx, (y / l) * k * sy, (z / l) * k * sz];
  });
  return { P, I };
}
/** prisma pontudo dos dois lados */
function gem(len: number, r: number, n: number, waist: number): Lathe {
  const P: number[] = [-len / 2, 0, 0],
    I: number[] = [];
  for (const [x, k] of [
    [-len / 2 + len * waist, 0.86],
    [len / 2 - len * (waist + 0.16), 1],
  ])
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2,
        q = r * k * (0.82 + 0.18 * Math.cos(j * 2.4));
      P.push(x, Math.cos(a) * q, Math.sin(a) * q);
    }
  P.push(len / 2, 0, 0);
  const e = 1 + 2 * n;
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    I.push(0, 1 + k, 1 + j, 1 + j, 1 + k, 1 + n + j, 1 + k, 1 + n + k, 1 + n + j, 1 + n + j, 1 + n + k, e);
  }
  return { P, I };
}
const half = (x: number, y: number, z = y): V3 => [x / 1000, y / 1000, z / 1000];

export const SOLIDS: Record<string, Solid> = {
  capsula: {
    name: 'Cápsula de fuzil',
    color: '#d9a441',
    metal: 1,
    rough: 0.26,
    half: half(19.4, 5.7),
    mesh: () => casing(38.7, 5.67, 5.6, 4.3, 0.76),
  },
  capsula_curta: {
    name: 'Cápsula de pistola',
    color: '#dcab4a',
    metal: 1,
    rough: 0.24,
    half: half(9.6, 4.95),
    mesh: () =>
      lathe(
        mm([
          [-9.6, 0.01],
          [-9.6, 2.2],
          [-9.4, 2.3],
          [-9.6, 4.98],
          [-8.4, 4.98],
          [-8.1, 4.4],
          [-7.2, 4.4],
          [-6.7, 4.96],
          [9.6, 4.8],
          [9.6, 4.45],
          [-6, 4.3],
          [-6, 0.01],
        ]),
      ),
  },
  cartucho: {
    name: 'Cartucho de escopeta',
    color: '#c22419',
    metal: 0,
    rough: 0.38,
    half: half(35, 10.2),
    mesh: () =>
      lathe(
        mm([
          [-35, 0.01],
          [-35, 11.1],
          [-33.4, 11.1],
          [-33.2, 10.3],
          [-19, 10.3],
          [-18.8, 10],
          [35, 10],
          [35, 9.3],
          [-16, 9.2],
          [-16, 0.01],
        ]),
        24,
      ),
  },
  bala: {
    name: 'Bala de fuzil',
    color: '#c8743c',
    metal: 1,
    rough: 0.22,
    half: half(13.3, 3.96),
    mesh: () =>
      lathe(
        mm([
          [-13.3, 0.01],
          [-13.3, 3.1],
          [-9.5, 3.92],
          [-0.5, 3.96],
          [3.5, 3.7],
          [7, 3],
          [10, 1.95],
          [12.4, 0.95],
          [13.1, 0.5],
          [13.3, 0.01],
        ]),
      ),
  },
  bala_curta: {
    name: 'Bala de pistola',
    color: '#c97a42',
    metal: 1,
    rough: 0.24,
    half: half(7.6, 4.5),
    mesh: () =>
      lathe(
        mm([
          [-7.6, 0.01],
          [-7.6, 4.3],
          [-7.2, 4.5],
          [0.5, 4.5],
          [3.6, 4],
          [5.8, 2.9],
          [7.2, 1.5],
          [7.6, 0.01],
        ]),
      ),
  },
  estilhaco: {
    name: 'Estilhaço de metal',
    color: '#8c8f94',
    metal: 1,
    rough: 0.42,
    flat: true,
    half: half(9, 3, 5),
    mesh: () => chunk(0.009, 0.002, 0.005, 0.6, 11),
  },
  pedra: {
    name: 'Pedra',
    color: '#8d867b',
    metal: 0,
    rough: 0.92,
    flat: true,
    half: half(10, 8, 9),
    mesh: () => chunk(0.01, 0.008, 0.009, 0.35, 7),
  },
  brasa: {
    name: 'Brasa',
    color: '#ff5a14',
    metal: 0,
    rough: 0.9,
    flat: true,
    glow: true,
    half: half(8, 6, 7),
    mesh: () => chunk(0.008, 0.006, 0.007, 0.4, 5),
  },
  madeira: {
    name: 'Lasca de madeira',
    color: '#b98a55',
    metal: 0,
    rough: 0.8,
    flat: true,
    half: half(20, 1.6, 2.6),
    mesh: () => chunk(0.02, 0.0014, 0.0026, 0.55, 23),
  },
  vidro: {
    name: 'Caco de vidro',
    color: '#cfe8ea',
    metal: 0,
    rough: 0.04,
    flat: true,
    glass: true,
    half: half(11, 1.2, 8),
    mesh: () => chunk(0.011, 0.0011, 0.008, 0.62, 41),
  },
  cristal: {
    name: 'Cristal',
    color: '#8a35ff',
    metal: 0,
    rough: 0.08,
    flat: true,
    glow: true,
    half: half(14, 5),
    mesh: () => gem(0.028, 0.005, 6, 0.2),
  },
  moeda: {
    name: 'Moeda',
    color: '#f0b73c',
    metal: 1,
    rough: 0.2,
    half: half(12, 1, 12),
    mesh: () => {
      const L = lathe(
        mm([
          [-1, 0.01],
          [-0.7, 10],
          [-1, 10.6],
          [-1, 11.7],
          [-0.8, 12],
          [0.8, 12],
          [1, 11.7],
          [1, 10.6],
          [0.7, 10],
          [1, 0.01],
        ]),
        36,
      );
      // deitada: o eixo fino passa a ser y
      for (let i = 0; i < L.P.length; i += 3) [L.P[i], L.P[i + 1]] = [-L.P[i + 1], L.P[i]];
      return L;
    },
  },
};
