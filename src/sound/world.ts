/** Mundo: explosões, fogo, tempo, máquinas, energia, criaturas, tela do jogo e os blocos livres. */
import { type Buf, type FilterKind, RATE, type Rnd, between, clamp, filter, lerp, samples, sweep } from './dsp.ts';
import { type Kind, type Reader, num, pick } from './kind.ts';
import { type Mode, Track, type Wave, blast, body, bubble, grains, hiss, nwave, scrape, shape, strike, tone, white } from './sources.ts';

/** curva que vagueia entre lo e hi, com um ponto novo a cada tantos segundos */
function wander(seconds: number, every: number, lo: number, hi: number, r: Rnd): (k: number) => number {
  const n = Math.max(2, Math.ceil(seconds / every) + 2),
    v = Array.from({ length: n + 1 }, () => between(r, lo, hi));
  return (k) => {
    const p = clamp(k, 0, 1) * (n - 1),
      i = Math.floor(p),
      u = (1 - Math.cos(Math.PI * (p - i))) / 2;
    return lerp(v[i], v[i + 1] ?? v[i], u);
  };
}
/** ruído contínuo com volume e cor que andam sozinhos */
function bed(
  T: Track,
  t: number,
  s: number,
  gain: number,
  bands: [FilterKind, number | ((k: number) => number), number?][],
  level?: (k: number) => number,
): void {
  const n = samples(s),
    x = white(n, T.r);
  for (const [k, f, q] of bands) typeof f === 'number' ? filter(x, k, f, q) : sweep(x, k, f, q);
  let p = 1e-12;
  for (let i = 0; i < n; i++) p += x[i] * x[i];
  const g = gain / Math.sqrt(p / n);
  for (let i = 0; i < n; i++) x[i] *= g * (level ? level(i / n) : 1);
  T.mix(x, t, 0.35);
}
/** monta à parte e entrega com outro envelope */
function sub(T: Track, t: number, gain: number, env: (s: number) => number, fn: (U: Track) => void): void {
  const U = new Track(0.5, T.r);
  fn(U);
  const x = U.done();
  for (let i = 0; i < x.length; i++) x[i] *= env(i / RATE);
  T.mix(x, t, gain);
}
const SECS = (def: number, max = 30) => num('segundos', 'Duração', def, 0.05, max, 0.05, 's');

/* ---------- explosão ---------- */
export const BOOM: Kind = {
  id: 'explosao',
  name: 'Explosão',
  note: 'Onda de choque pela massa de explosivo e pela distância, bola de fogo, ar voltando e destroços caindo',
  ctl: [
    pick('tipo', 'Tipo', {
      granada: 'Granada',
      carga: 'Carga de demolição',
      combustivel: 'Combustível',
      foguete: 'Foguete chegando',
      magia: 'Magia ou energia',
    }),
    num('potencia', 'Potência', 0.2, 0.01, 60, 0.01, 'kg de TNT'),
    num('fogo', 'Bola de fogo', 1, 0, 2, 0.01),
    num('destrocos', 'Destroços', 1, 0, 3, 0.01),
    num('grave', 'Peso do grave', 1, 0, 2, 0.01),
    num('gravacao', 'Microfone no limite', 0.7, 0, 1, 0.01),
  ],
  make(T, p, r, { distance }) {
    const kind = p.s('tipo'),
      W = p.n('potencia'),
      R = clamp(distance, 4, 400),
      k = Math.cbrt(W / 0.2),
      slow = kind === 'combustivel' ? 2.6 : 1,
      tau = 0.00135 * Math.sqrt(R) * W ** (1 / 6) * slow,
      near = clamp(18 / R, 0.1, 1.2),
      low = p.n('grave'),
      fire = p.n('fogo') * (kind === 'combustivel' ? 1.8 : 1);
    let t = 0.006;
    if (kind === 'foguete') {
      t = 0.62;
      bed(T, 0, 0.64, 0.9, [['faixa', (u) => 700 + 2600 * u ** 2, 0.8]], (u) => u ** 3);
      bed(T, 0, 0.64, 0.5, [['grave', (u) => 200 + 700 * u]], (u) => u ** 2);
    } else if (kind === 'magia') {
      t = 0.4;
      tone(T, 0, { f: 90, to: 620, seconds: 0.42, gain: 0.2, attack: 0.36, fm: [2.76, 3, 0.4], release: 0.03 });
      bed(T, 0, 0.42, 0.4, [['faixa', (u) => 900 + 4200 * u * u, 1.2]], (u) => u ** 2.6);
    }
    // o chão leva a pancada antes do ar
    if (R > 10) tone(T, Math.max(0, t - 0.02), { f: 38, to: 30, seconds: 0.2, gain: 0.16 * low, attack: 0.01, decay: 0.2 });
    blast(T, t, { gain: 1, tau, b: 1.1, rise: 0.00003 * slow ** 6 });
    let s = -1;
    for (let j = 0, at = t + tau * 0.9; j < 9; j++) {
      blast(T, at, { gain: s * 0.62 * 0.78 ** j * between(r, 0.6, 1.2), tau: tau * between(r, 0.2, 0.6), b: 1.2 });
      at += tau * between(r, 0.4, 1.3);
      s = r() < 0.75 ? -s : s;
    }
    blast(T, t + between(r, 0.011, 0.017), { gain: 0.5, tau: tau * 1.2, b: 1 });
    // gases e fogo
    hiss(T, t, {
      gain: 1.15,
      attack: 0.0006 * slow,
      decay: 0.09 * k ** 0.5 * slow,
      band: [
        ['grave', 9000 / k ** 0.3, 900],
        ['agudo', 60],
      ],
    });
    hiss(T, t + 0.004, {
      gain: 0.85 * fire,
      attack: 0.02 * slow,
      decay: 1.15 * k ** 0.45,
      band: [
        ['grave', 1500 / k ** 0.25, 130],
        ['agudo', 28],
      ],
    });
    hiss(T, t + 0.02, { gain: 0.3 * fire, attack: 0.05, decay: 0.85 * k ** 0.4, band: [['faixa', 1500, 420, 0.5]] });
    const f = 44 / k ** 0.34;
    tone(T, t, { f: f * 2.3, to: f, seconds: 0.75 * k ** 0.35, gain: 0.8 * low, attack: 0.002 * slow, decay: 0.62 * k ** 0.35 });
    tone(T, t + 0.01, { f: f * 3.4, to: f * 1.5, seconds: 0.3, gain: 0.35 * low, attack: 0.004, decay: 0.26 });
    // o ar volta para o lugar
    hiss(T, t + 0.14 * k ** 0.4, { gain: 0.24 * fire * low, attack: 0.16, decay: 0.6 * k ** 0.4, band: [['faixa', 210, 110, 0.6]] });
    if (kind === 'granada')
      for (let i = 0; i < 9; i++) {
        // estilhaços assobiando
        const a = between(r, 1700, 5200);
        tone(T, t + between(r, 0.01, 0.16), {
          f: a,
          to: a * between(r, 0.4, 0.7),
          seconds: between(r, 0.08, 0.26),
          gain: 0.05 * near * r(),
          attack: 0.01,
          decay: 0.24,
          trem: [between(r, 30, 90), 0.8],
        });
        strike(T, t + between(r, 0.005, 0.2), body('chapa', between(r, 900, 2600), 0.12, { n: 6 }), {
          gain: 0.08 * near * r(),
          contact: 0.00005,
        });
      }
    if (kind === 'magia') {
      for (let i = 0; i < 14; i++)
        strike(T, t + between(r, 0, 0.7), body('sino', between(r, 900, 3400), between(r, 0.4, 1.3), { n: 6 }), {
          gain: 0.14 * r(),
          contact: 0.00006,
        });
      tone(T, t, { f: 760, to: 90, seconds: 0.8, gain: 0.28, attack: 0.002, decay: 0.9, fm: [1.41, 5, 0.2] });
    }
    const d = p.n('destrocos') * near;
    if (d > 0.02) {
      const len = 1.5 * k ** 0.4;
      grains(T, t + 0.12, {
        n: Math.round(150 * d),
        seconds: len,
        f: [420, 5400],
        ring: [0.003, 0.022],
        gain: 0.16 * near,
        spread: 3.4,
        when: (u) => u ** 0.8,
      });
      for (let i = 0; i < 12 * d; i++)
        strike(T, t + 0.25 + len * r(), body('bloco', between(r, 140, 700), between(r, 0.03, 0.09)), {
          gain: 0.15 * near * r() ** 2,
          contact: 0.0008,
          detune: 0.1,
        });
      bed(T, t + 0.15, len * 1.3, 0.035 * d, [['faixa', 2300, 0.4]], (u) => Math.min(1, u * 9) * (1 - u) ** 2.2);
    }
    const m = p.n('gravacao');
    return { drive: 0.25 + 0.6 * m, hard: 4, low: 18, squash: 0.15 + 0.4 * m };
  },
};

/* ---------- fogo ---------- */
export const FIRE: Kind = {
  id: 'fogo',
  name: 'Fogo',
  note: 'Fogueira, tocha, maçarico ou incêndio: ronco, chiado e estalos de lenha',
  loop: () => true,
  ctl: [
    pick('tipo', 'Tipo', { fogueira: 'Fogueira', tocha: 'Tocha', incendio: 'Incêndio', macarico: 'Maçarico ou lança-chamas' }),
    num('tamanho', 'Tamanho', 1, 0.2, 4, 0.01),
    num('estalos', 'Estalos', 1, 0, 3, 0.01),
    num('ronco', 'Ronco', 1, 0, 2, 0.01),
    SECS(6),
  ],
  make(T, p, r, { seconds }) {
    const s = seconds ?? p.n('segundos'),
      kind = p.s('tipo'),
      z = p.n('tamanho') * (kind === 'incendio' ? 2 : 1),
      roar = p.n('ronco');
    if (kind === 'macarico') {
      const lv = wander(s, 0.12, 0.8, 1.1, r);
      bed(T, 0, s, 1 * roar, [['faixa', 620 / z ** 0.3, 0.4]], lv);
      bed(T, 0, s, 0.8, [['faixa', wander(s, 0.3, 1900, 2700, r), 0.5]], lv);
      bed(T, 0, s, 0.7 * roar, [['grave', 170]], wander(s, 0.08, 0.5, 1.2, r));
      return { low: 40 };
    }
    // a chama treme de 6 a 14 vezes por segundo
    const lick = wander(s, 0.09 * z ** 0.4, 0.25, 1.15, r),
      slow = wander(s, 0.9, 0.55, 1.1, r);
    bed(
      T,
      0,
      s,
      0.62 * roar * z ** 0.4,
      [
        ['grave', wander(s, 0.4, 110, 260, r)],
        ['agudo', 32],
      ],
      (k) => lick(k) * slow(k),
    );
    bed(T, 0, s, 0.2 * roar, [['faixa', wander(s, 0.5, 340, 760, r), 0.5]], (k) => lick(k) ** 1.6 * slow(k));
    bed(T, 0, s, 0.045 * z ** 0.4, [['faixa', wander(s, 0.7, 3600, 6400, r), 0.4]], slow);
    const pops = p.n('estalos') * (kind === 'tocha' ? 0.25 : 1) * z ** 0.5;
    let t = 0;
    // estalos vêm em rajadas, como lenha de verdade
    while (pops > 0 && t < s - 0.1) {
      t += -Math.log(1 - r() * 0.999) * (0.32 / pops);
      const burst = r() < 0.3 ? Math.ceil(r() * 7) : 1;
      for (let i = 0, u = t; i < burst && u < s - 0.08; i++, u += between(r, 0.006, 0.07)) {
        const g = r() ** 3.2 * 0.9,
          f = between(r, 900, 5200);
        blast(T, u, { gain: g * 0.6, tau: between(r, 0.00006, 0.0004), b: 1.4 });
        strike(
          T,
          u,
          [
            [f, between(r, 0.003, 0.014), 1],
            [f * 1.7, 0.006, 0.6],
            [f * 0.35, 0.02, 0.5],
          ],
          { gain: g * 0.7, contact: 0.00006, detune: 0.1 },
        );
      }
    }
    return { low: 30, wet: 0.5, squash: 0.2 };
  },
};

/* ---------- energia ---------- */
interface AuraIn {
  s: number;
  /** altura no começo e no fim */ a: number;
  b: number;
  /** brilho 0–2 */ hi: number;
  /** movimento 0–2 */ mv: number;
  r: Rnd;
}
const AURA: Record<string, { name: string; play: (T: Track, o: AuraIn) => void; shot: [number, number] }> = {
  cristal: {
    name: 'Cristal',
    shot: [2400, 520],
    play(T, { s, a, b, hi, mv, r }) {
      const base = 164.8;
      // parciais de vidro, cada uma respirando no próprio tempo: o batimento entre elas é o que soa vivo
      [1, 1.004, 2.003, 2.76, 2.768, 4.07, 5.43, 5.45, 8.21].forEach((k, i) =>
        tone(T, 0, {
          f: base * k * a,
          to: base * k * b,
          seconds: s,
          gain: (0.17 * (i > 3 ? hi : 1)) / (1 + i * 0.55),
          attack: 0.02,
          release: 0.02,
          trem: [between(r, 0.18, 0.95) * (0.4 + mv), 0.35 + 0.35 * r()],
          vib: [between(r, 0.1, 0.5), 0.0012 * mv],
        }),
      );
      tone(T, 0, { f: (base / 3) * a, to: (base / 3) * b, seconds: s, gain: 0.2, attack: 0.02, release: 0.02, trem: [0.5, 0.3] });
      bed(T, 0, s, 0.05 * hi, [['faixa', wander(s, 0.6, 3800, 7600, r), 2.2]], wander(s, 0.35, 0.1, 1, r));
      for (let t = between(r, 0.05, 0.3); t < s - 0.05; t += between(r, 0.12, 0.75) / (0.35 + mv))
        strike(
          T,
          t,
          body('sino', base * [8, 12, 16, 18, 24][Math.floor(r() * 5)] * lerp(a, b, t / s), between(r, 0.3, 1.1), { n: 5, damp: 0.4 }),
          { gain: 0.06 * hi * r(), contact: 0.00006, detune: 0.004 },
        );
    },
  },
  plasma: {
    name: 'Plasma',
    shot: [1500, 110],
    play(T, { s, a, b, hi, mv, r }) {
      const f = 72;
      for (const [k, g] of [
        [1, 0.3],
        [1.008, 0.26],
        [2.01, 0.16],
        [3.03, 0.1],
      ])
        tone(T, 0, {
          f: f * k * a,
          to: f * k * b,
          seconds: s,
          gain: g,
          wave: 'serra',
          attack: 0.02,
          release: 0.02,
          fm: [0.5, 0.8 * mv],
          trem: [between(r, 4, 9) * (0.4 + mv), 0.3],
        });
      bed(T, 0, s, 0.34 * hi, [['faixa', wander(s, 0.08 / (0.3 + mv), 500 * a, 2600 * b, r), 2.4]], wander(s, 0.05, 0.3, 1.1, r));
      bed(T, 0, s, 0.1 * hi, [['agudo', 5200]], wander(s, 0.04, 0, 1, r));
      for (let t = 0.02; t < s - 0.06; t += between(r, 0.02, 0.12) / (0.3 + mv)) bubble(T, t, between(r, 180, 900) * a, 0.1 * r());
    },
  },
  eletrico: {
    name: 'Elétrico',
    shot: [5200, 240],
    play(T, { s, a, b, hi, mv, r }) {
      for (const [k, g] of [
        [1, 0.12],
        [2, 0.2],
        [3, 0.1],
        [4, 0.13],
        [6, 0.07],
        [10, 0.05],
      ])
        tone(T, 0, { f: 60 * k * a, to: 60 * k * b, seconds: s, gain: g, wave: k < 3 ? 'serra' : 'seno', attack: 0.01, release: 0.01 });
      // arcos: trens de faíscas de duração sorteada
      for (let t = between(r, 0, 0.08); t < s - 0.04;) {
        const len = between(r, 0.012, 0.16) * (0.5 + mv * 0.5),
          rate = between(r, 90, 420),
          g = 0.25 + 0.75 * r();
        for (let u = t; u < Math.min(t + len, s - 0.03); u += between(r, 0.6, 1.4) / rate) {
          blast(T, u, { gain: 0.42 * g * between(r, 0.4, 1), tau: between(r, 0.00004, 0.00016), b: 1.3 });
          strike(T, u, [[between(r, 2200, 7800), 0.004, 1]], { gain: 0.2 * g * hi, contact: 0.00004 });
        }
        hiss(T, t, {
          gain: 0.24 * g * hi,
          attack: 0.001,
          hold: len * 0.7,
          decay: len,
          band: [['faixa', between(r, 3200, 6800), undefined, 0.5]],
        });
        t += len + (between(r, 0.01, 0.34) * 1.2) / (0.3 + mv);
      }
    },
  },
  sombrio: {
    name: 'Sombrio',
    shot: [420, 48],
    play(T, { s, a, b, hi, mv, r }) {
      for (const [k, g] of [
        [1, 0.42],
        [1.334, 0.26],
        [1.498, 0.16],
        [2.01, 0.12],
      ])
        tone(T, 0, {
          f: 43.65 * k * a,
          to: 43.65 * k * b,
          seconds: s,
          gain: g,
          wave: 'triangulo',
          attack: 0.03,
          release: 0.03,
          trem: [between(r, 0.2, 0.8), 0.5],
          fm: [1.414, 0.7 * mv],
        });
      // sussurros: ruído passando por uma boca que se mexe
      const lv = wander(s, 0.16 / (0.4 + mv), 0, 1, r);
      bed(T, 0, s, 0.34, [['faixa', wander(s, 0.13, 320, 900, r), 5]], (k) => lv(k) ** 2);
      bed(T, 0, s, 0.22 * hi, [['faixa', wander(s, 0.11, 1100, 2700, r), 7]], (k) => lv(k) ** 2.5);
      bed(T, 0, s, 0.3, [['grave', 130]], wander(s, 0.5, 0.3, 1, r));
    },
  },
  laser: {
    name: 'Laser',
    shot: [3600, 320],
    play(T, { s, a, b, hi, mv }) {
      for (const [k, g, w] of [
        [1, 0.22, 'serra'],
        [1.005, 0.2, 'serra'],
        [2.003, 0.12, 'quadrada'],
        [18.02, 0.05, 'seno'],
        [18.11, 0.045, 'seno'],
      ] as [number, number, Wave][])
        tone(T, 0, {
          f: 146.8 * k * a,
          to: 146.8 * k * b,
          seconds: s,
          gain: g * (k > 5 ? hi : 1),
          wave: w,
          attack: 0.006,
          release: 0.01,
          vib: [27, 0.006 * mv],
        });
      bed(T, 0, s, 0.12 * hi, [['faixa', 4200, 1]], undefined);
    },
  },
  gelo: {
    name: 'Gelo',
    shot: [3000, 900],
    play(T, { s, a, b, hi, mv, r }) {
      bed(T, 0, s, 0.3, [['faixa', wander(s, 0.7, 700 * a, 1800 * b, r), 2.6]], wander(s, 0.6, 0.2, 1, r));
      bed(T, 0, s, 0.12 * hi, [['faixa', wander(s, 0.4, 5200, 9000, r), 1.4]], wander(s, 0.3, 0.2, 1, r));
      [1, 1.5, 2.67, 4.01].forEach((k, i) =>
        tone(T, 0, {
          f: 311 * k * a,
          to: 311 * k * b,
          seconds: s,
          gain: 0.08 / (1 + i * 0.6),
          attack: 0.03,
          release: 0.03,
          trem: [between(r, 0.2, 0.7), 0.6],
        }),
      );
      for (let t = 0.02; t < s - 0.12; t += (between(r, 0.02, 0.42) * 1.2) / (0.3 + mv))
        grains(T, t, { n: Math.ceil(r() * 6), seconds: 0.05, f: [1800, 9500], ring: [0.004, 0.03], gain: 0.14 * r() });
    },
  },
  sagrado: {
    name: 'Luz e sagrado',
    shot: [880, 1760],
    play(T, { s, a, b, hi, mv, r }) {
      [1, 1.5, 2, 2.52, 3, 4, 5.04].forEach((k, i) =>
        [0.997, 1.003].forEach((d) =>
          tone(T, 0, {
            f: 146.8 * k * d * a,
            to: 146.8 * k * d * b,
            seconds: s,
            gain: (0.1 * (i > 3 ? hi : 1)) / (1 + i * 0.35),
            attack: 0.03,
            release: 0.03,
            vib: [between(r, 3.6, 5.2), 0.004 * mv],
            trem: [between(r, 0.15, 0.5), 0.3],
          }),
        ),
      );
      bed(T, 0, s, 0.05 * hi, [['faixa', wander(s, 0.5, 4200, 8200, r), 1.2]], wander(s, 0.4, 0.2, 1, r));
    },
  },
  tecnologia: {
    name: 'Tecnologia',
    shot: [1900, 700],
    play(T, { s, a, b, hi, mv, r }) {
      for (const [k, g] of [
        [1, 0.2],
        [2, 0.14],
        [3.01, 0.07],
        [7, 0.05],
      ])
        tone(T, 0, {
          f: 110 * k * a,
          to: 110 * k * b,
          seconds: s,
          gain: g,
          wave: 'triangulo',
          attack: 0.01,
          release: 0.01,
          trem: [between(r, 0.4, 2), 0.2],
        });
      for (let t = 0.03; t < s - 0.05; t += between(r, 0.05, 0.3) / (0.3 + mv))
        tone(T, t, {
          f: 880 * 2 ** (Math.floor(r() * 24) / 12),
          seconds: 0.03,
          gain: 0.05 * hi * r(),
          wave: 'quadrada',
          attack: 0.002,
          release: 0.01,
        });
      bed(T, 0, s, 0.06 * hi, [['faixa', 2400, 0.7]], wander(s, 0.2, 0.4, 1, r));
    },
  },
};
export const ENERGY: Kind = {
  id: 'energia',
  name: 'Energia e magia',
  note: 'Zumbido contínuo de skin, carregar, disparar, pulsar ou apagar, em 8 naturezas',
  loop: (p) => p.s('modo') === 'continuo',
  ctl: [
    pick('tipo', 'Natureza', Object.fromEntries(Object.entries(AURA).map(([k, v]) => [k, v.name]))),
    pick('modo', 'Modo', {
      continuo: 'Contínuo (repete sem emenda)',
      pulso: 'Um pulso',
      carregar: 'Carregar',
      disparar: 'Disparar',
      apagar: 'Apagar',
    }),
    num('altura', 'Altura', 1, 0.25, 4, 0.01),
    num('brilho', 'Brilho', 1, 0, 2, 0.01),
    num('movimento', 'Movimento', 1, 0, 2, 0.01),
    SECS(4, 20),
  ],
  make(T, p, r, { seconds }) {
    const mode = p.s('modo'),
      A = AURA[p.s('tipo')],
      P = p.n('altura'),
      hi = p.n('brilho'),
      mv = p.n('movimento'),
      s = mode === 'continuo' ? (seconds ?? p.n('segundos')) : p.n('segundos');
    if (mode === 'continuo') {
      A.play(T, { s, a: P, b: P, hi, mv, r });
      return { low: 24, squash: 0.15 };
    }
    if (mode === 'pulso') {
      sub(
        T,
        0,
        1,
        (u) => Math.min(1, u / (s * 0.18)) * Math.exp((-3.4 * u) / s),
        (U) => A.play(U, { s, a: P, b: P * 0.94, hi: hi * 1.2, mv: mv + 0.4, r }),
      );
      tone(T, 0, { f: 74 * P, to: 46 * P, seconds: s * 0.6, gain: 0.4, attack: s * 0.08, decay: s * 0.7 });
      return { low: 24 };
    }
    if (mode === 'carregar') {
      sub(
        T,
        0,
        1,
        (u) => (0.12 + 0.88 * (u / s) ** 1.7) * Math.min(1, Math.max(0, (s - u) / 0.02)),
        (U) => A.play(U, { s, a: P * 0.5, b: P * 1.9, hi: hi * 1.2, mv: mv + 0.6, r }),
      );
      bed(T, 0, s, 0.25 * hi, [['faixa', (u) => 500 * P * 9 ** u, 2]], (u) => u ** 2.4);
      return { low: 24 };
    }
    if (mode === 'apagar') {
      sub(
        T,
        0,
        1,
        (u) => Math.max(0, 1 - u / s) ** 1.6,
        (U) => A.play(U, { s, a: P, b: P * 0.3, hi, mv, r }),
      );
      return { low: 24 };
    }
    // disparo: estalo, varredura que cai e a natureza soando atrás
    const [f0, f1] = A.shot;
    blast(T, 0.002, { gain: 0.7, tau: 0.0006, b: 1.1 });
    hiss(T, 0.002, { gain: 0.8, attack: 0.0004, decay: 0.09, band: [['faixa', 4200 * P, 900 * P, 0.5]] });
    tone(T, 0.002, {
      f: f0 * P,
      to: f1 * P,
      seconds: Math.min(s, 0.34),
      gain: 0.5,
      attack: 0.001,
      decay: 0.34,
      wave: 'triangulo',
      fm: [1.5, 3.2 * hi, 0.2],
    });
    tone(T, 0.002, {
      f: f0 * 0.503 * P,
      to: f1 * 0.49 * P,
      seconds: Math.min(s, 0.3),
      gain: 0.3,
      attack: 0.001,
      decay: 0.28,
      wave: 'serra',
    });
    tone(T, 0.002, { f: 118, to: 44, seconds: 0.26, gain: 0.6, attack: 0.002, decay: 0.24 });
    sub(
      T,
      0.01,
      0.75,
      (u) => Math.exp((-5 * u) / s),
      (U) => A.play(U, { s, a: P * 1.25, b: P * 0.7, hi: hi * 1.2, mv: mv + 0.6, r }),
    );
    return { low: 24, drive: 0.35, hard: 3 };
  },
};

/* ---------- criaturas ---------- */
interface Throat {
  name: string;
  /** cordas vocais, em Hz */ f: number;
  /** ressonâncias da garganta: fechada, aberta */ form: [number, number][];
  /** aspereza */ rough: number;
  /** ar */ air: number;
  /** contorno da altura */ line: (k: number) => number;
  /** abertura da boca */ mouth: (k: number) => number;
}
const bow = (k: number) => Math.sin(Math.PI * clamp(k, 0, 1));
const THROATS: Record<string, Throat> = {
  dragao: {
    name: 'Dragão',
    f: 58,
    form: [
      [210, 480],
      [520, 1050],
      [1350, 2150],
      [2500, 3400],
    ],
    rough: 0.9,
    air: 0.65,
    line: (k) => 0.72 + 0.62 * bow(k ** 0.7) - 0.22 * k,
    mouth: (k) => bow(k ** 0.75),
  },
  fera: {
    name: 'Leão ou urso',
    f: 88,
    form: [
      [260, 620],
      [700, 1250],
      [1750, 2500],
      [3000, 3700],
    ],
    rough: 0.7,
    air: 0.45,
    line: (k) => 0.8 + 0.45 * bow(k ** 0.6) - 0.25 * k,
    mouth: (k) => bow(k ** 0.6),
  },
  lobo: {
    name: 'Lobo uivando',
    f: 330,
    form: [
      [380, 620],
      [820, 1150],
      [2300, 2700],
      [3500, 3900],
    ],
    rough: 0.04,
    air: 0.12,
    line: (k) => (k < 0.18 ? lerp(0.6, 1.18, k / 0.18) : lerp(1.18, 0.86, (k - 0.18) / 0.82)),
    mouth: (k) => 0.5 + 0.4 * bow(k),
  },
  zumbi: {
    name: 'Zumbi',
    f: 96,
    form: [
      [330, 620],
      [880, 1100],
      [2100, 2500],
      [3200, 3500],
    ],
    rough: 0.8,
    air: 0.7,
    line: (k) => 0.9 + 0.16 * Math.sin(k * 11) - 0.2 * k,
    mouth: (k) => 0.35 + 0.3 * Math.sin(k * 7),
  },
  monstro: {
    name: 'Monstro pequeno',
    f: 230,
    form: [
      [480, 900],
      [1250, 1950],
      [2900, 3600],
      [4300, 5000],
    ],
    rough: 0.6,
    air: 0.5,
    line: (k) => 1 + 0.45 * bow(k) - 0.3 * k,
    mouth: (k) => bow(k ** 0.8),
  },
  gigante: {
    name: 'Gigante',
    f: 40,
    form: [
      [150, 330],
      [420, 760],
      [1000, 1500],
      [1900, 2500],
    ],
    rough: 0.75,
    air: 0.5,
    line: (k) => 0.85 + 0.3 * bow(k) - 0.2 * k,
    mouth: (k) => bow(k ** 0.8),
  },
};
export const BEAST: Kind = {
  id: 'criatura',
  name: 'Criatura',
  note: 'Rugidos, uivos e gemidos: cordas vocais, garganta e boca que abre e fecha',
  ctl: [
    pick('tipo', 'Criatura', Object.fromEntries(Object.entries(THROATS).map(([k, v]) => [k, v.name]))),
    num('tamanho', 'Tamanho', 1, 0.3, 3, 0.01, undefined, 'Maior é mais grave'),
    num('furia', 'Fúria', 0.8, 0, 1.5, 0.01),
    num('ar', 'Sopro', 1, 0, 2, 0.01),
    SECS(1.9, 8),
  ],
  make(T, p, r) {
    const V = THROATS[p.s('tipo')],
      z = p.n('tamanho'),
      rage = p.n('furia'),
      s = p.n('segundos'),
      n = samples(s),
      src = new Float64Array(n),
      jit = wander(s, 0.03, -1, 1, r),
      drift = wander(s, 0.2, -1, 1, r),
      rough = V.rough * rage;
    // pulsos das cordas vocais: em fúria elas falham, dobram o período e raspam
    let ph = 0,
      amp = 1,
      hold = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n,
        f = ((V.f * V.line(k)) / z) * (1 + 0.05 * rough * jit(k) + 0.03 * drift(k)) * (1 + 0.12 * (rage - 0.8));
      ph += f / RATE;
      if (ph >= 1) {
        ph -= 1;
        hold++;
        amp = 1 - rough * (0.55 * (hold % 2) + 0.35 * r());
      }
      const o = ph < 0.62 ? Math.sin((Math.PI * ph) / 0.62) ** 2 * (1 - ph) : 0,
        d = ph < 0.62 ? 0 : -0.55 * Math.exp(-(ph - 0.62) * 26);
      src[i] = (o + d) * amp + (r() - 0.5) * V.air * p.n('ar') * (0.25 + 0.9 * o);
    }
    filter(src, 'agudo', 24);
    // garganta: ressonâncias em paralelo, que andam com a boca
    const out = new Float64Array(n);
    V.form.forEach(([a, b], i) => {
      const x = src.slice();
      sweep(x, 'faixa', (k) => lerp(a, b, V.mouth(k)) / z ** 0.8, [5, 6, 7, 6][i]);
      const g = [1, 0.95, 0.6, 0.36][i] * 3.4;
      for (let j = 0; j < n; j++) out[j] += x[j] * g;
    });
    const raw = src.slice();
    filter(raw, 'grave', 240 / z ** 0.7);
    for (let j = 0; j < n; j++) {
      const k = j / n,
        e = Math.min(1, k / 0.08) * Math.min(1, (1 - k) / 0.28) * (0.55 + 0.45 * V.mouth(k));
      out[j] = Math.tanh((out[j] + raw[j] * 0.7) * (1 + 2.2 * rage)) * e;
    }
    T.mix(out, 0.002, 0.8);
    hiss(T, s * 0.72, {
      gain: 0.16 * V.air * p.n('ar'),
      attack: s * 0.12,
      decay: s * 0.45,
      band: [['faixa', 1500 / z ** 0.5, 700 / z ** 0.5, 0.7]],
    });
    return { low: 24, drive: 0.25 * rage, hard: 2.5 };
  },
};

/* ---------- motores ---------- */
const steady = (p: Reader) => !p.n('final') || p.n('final') === p.n('rotacao');
export const ENGINE: Kind = {
  id: 'motor',
  name: 'Motor',
  note: 'Carro, moto, diesel, elétrico, drone e helicóptero pela rotação e pelo número de cilindros',
  loop: steady,
  cycle(p, want) {
    // um ciclo do motor são duas voltas; o som fecha num número inteiro delas
    const k = p.s('tipo'),
      hz = k === 'helicoptero' ? (p.n('rotacao') / 60) * 2 : p.n('rotacao') / 120;
    return steady(p) && k !== 'eletrico' && k !== 'drone' ? Math.max(1, Math.round(want * hz)) / hz : 0;
  },
  ctl: [
    pick('tipo', 'Tipo', {
      gasolina: 'Carro a gasolina',
      esportivo: 'Carro esportivo',
      diesel: 'Caminhão a diesel',
      moto: 'Moto',
      eletrico: 'Elétrico',
      drone: 'Drone',
      helicoptero: 'Helicóptero',
    }),
    num('rotacao', 'Rotação', 1600, 100, 12000, 10, 'rpm'),
    num('final', 'Rotação no fim', 0, 0, 12000, 10, 'rpm', 'Zero mantém a rotação e o som repete sem emenda'),
    num('cilindros', 'Cilindros', 4, 1, 12, 1),
    num('carga', 'Pé no acelerador', 0.4, 0, 1, 0.01),
    SECS(3, 20),
  ],
  make(T, p, r, { seconds }) {
    const kind = p.s('tipo'),
      a = p.n('rotacao'),
      b = p.n('final') || a,
      load = p.n('carga'),
      s = seconds ?? p.n('segundos'),
      n = samples(s),
      rpm = (k: number) => a * (b / a) ** k;
    if (kind === 'eletrico' || kind === 'drone') {
      const blades = kind === 'drone' ? 2 : 1;
      for (const [m, g] of kind === 'drone'
        ? [
            [1, 1],
            [1.021, 0.9],
            [0.987, 0.85],
            [1.043, 0.8],
          ]
        : [[1, 1]])
        for (const [h, q] of kind === 'drone'
          ? [
              [1, 0.3],
              [2, 0.22],
              [3, 0.15],
              [4, 0.1],
              [7, 0.05],
            ]
          : [
              [1, 0.12],
              [6, 0.22],
              [12, 0.12],
              [24, 0.05],
              [8.01, 0.1],
            ])
          tone(T, 0, {
            f: (a / 60) * blades * m * h,
            to: (b / 60) * blades * m * h,
            seconds: s,
            gain: q * g * (0.5 + 0.5 * load),
            wave: kind === 'drone' && h < 3 ? 'serra' : 'seno',
            attack: 0.01,
            release: 0.01,
            vib: [between(r, 3, 9), 0.006],
          });
      bed(T, 0, s, kind === 'drone' ? 0.35 : 0.12, [['faixa', kind === 'drone' ? 1700 : 900, 0.5]], wander(s, 0.1, 0.7, 1.1, r));
      return { low: 50 };
    }
    if (kind === 'helicoptero') {
      // pá passando: pancada grave e um tapa de ar, com a turbina por cima
      const beat = (a / 60) * 2;
      for (let t = 0; t < s; t += 1 / beat) {
        hiss(T, t, { gain: 0.9 * between(r, 0.85, 1.1), attack: 0.02, decay: 0.13, band: [['grave', 420, 160]] });
        hiss(T, t + 0.012, { gain: 0.4 * (0.4 + load), attack: 0.008, decay: 0.06, band: [['faixa', 1100, 600, 0.6]] });
        tone(T, t, { f: 92, to: 46, seconds: 0.11, gain: 0.55, attack: 0.012, decay: 0.12 });
      }
      for (const [f, g] of [
        [2350, 0.05],
        [3120, 0.035],
        [4710, 0.02],
      ])
        tone(T, 0, { f, seconds: s, gain: g, attack: 0.02, release: 0.02, vib: [5, 0.002] });
      bed(T, 0, s, 0.24, [['faixa', 760, 0.4]], wander(s, 0.2, 0.7, 1, r));
      return { low: 24 };
    }
    const cyl = Math.round(p.n('cilindros')),
      D = {
        gasolina: { ex: [92, 178, 340], d: 0.055, crack: 0.22, tick: 0.12 },
        esportivo: { ex: [118, 246, 520], d: 0.05, crack: 0.5, tick: 0.08 },
        diesel: { ex: [62, 124, 215], d: 0.08, crack: 0.3, tick: 0.5 },
        moto: { ex: [134, 290, 610], d: 0.036, crack: 0.45, tick: 0.16 },
      }[kind as 'gasolina' | 'esportivo' | 'diesel' | 'moto'],
      // cada cilindro tem a própria força e o próprio atraso: é o que faz o motor embolar
      mine = Array.from({ length: cyl }, () => [between(r, 0.72, 1.12), between(r, -0.05, 0.05)]);
    let ph = 0,
      last = -1;
    for (let i = 0; i < n; i++) {
      ph += (rpm(i / n) / 120 / RATE) * cyl;
      const c = Math.floor(ph);
      if (c === last) continue;
      last = c;
      const [g, off] = mine[c % cyl],
        t = Math.max(0, i / RATE + (off * 120) / rpm(i / n) / cyl),
        v = g * between(r, 0.9, 1.08) * (0.45 + 0.75 * load);
      strike(
        T,
        t,
        D.ex.map((f, j): Mode => [f * (0.9 + 0.25 * load), D.d / (1 + j * 0.5), 1 / (1 + j * (0.9 - 0.5 * load))]),
        { gain: 0.5 * v, contact: 0.0011 - 0.0006 * load, detune: 0.015 },
      );
      hiss(T, t, { gain: D.crack * v * (0.35 + load), attack: 0.0008, decay: 0.02, band: [['faixa', 900 + 1500 * load, 500, 0.6]] });
      if (D.tick)
        strike(
          T,
          t + 0.0015,
          [
            [1850, 0.008, 1],
            [3300, 0.006, 0.8],
            [5100, 0.004, 0.5],
          ],
          { gain: 0.16 * D.tick * between(r, 0.5, 1.1), contact: 0.0001, detune: 0.04 },
        );
    }
    bed(T, 0, s, 0.12 + 0.2 * load, [['faixa', wander(s, 0.3, 320, 620, r), 0.6]], wander(s, 0.12, 0.7, 1.1, r));
    if (kind === 'diesel')
      tone(T, 0, { f: (a / 60) * 31, to: (b / 60) * 31, seconds: s, gain: 0.05 * (0.3 + load), attack: 0.02, release: 0.02 });
    return { low: 28, drive: 0.25 + 0.3 * load, hard: 2 };
  },
};

/* ---------- ambiente ---------- */
export const AMBIENT: Kind = {
  id: 'ambiente',
  name: 'Ambiente',
  note: 'Vento, chuva, trovão, mar, rio, noite, pássaros, gerador, goteira, sirene e coração',
  loop: (p) => p.s('tipo') !== 'trovao',
  ctl: [
    pick('tipo', 'Tipo', {
      vento: 'Vento',
      chuva: 'Chuva',
      trovao: 'Trovão',
      mar: 'Mar',
      rio: 'Rio',
      grilos: 'Noite com grilos',
      passaros: 'Pássaros',
      gerador: 'Gerador e máquina',
      goteira: 'Goteira',
      sirene: 'Sirene de alarme',
      coracao: 'Coração batendo',
    }),
    num('intensidade', 'Intensidade', 1, 0.1, 2, 0.01),
    num('altura', 'Altura', 1, 0.4, 2.5, 0.01),
    SECS(10, 60),
  ],
  make(T, p, r, { seconds }) {
    const kind = p.s('tipo'),
      s = seconds ?? p.n('segundos'),
      F = p.n('intensidade'),
      P = p.n('altura');
    switch (kind) {
      case 'vento': {
        const gust = wander(s, 1.6, 0.25, 1, r);
        bed(T, 0, s, 0.7, [['faixa', (k) => (140 + 330 * gust(k) * F) * P, 0.7]], (k) => gust(k) ** 1.3);
        bed(T, 0, s, 0.3 * F, [['faixa', (k) => (420 + 900 * gust(k) * F) * P, 1.8]], (k) => gust(k) ** 2.2);
        bed(T, 0, s, 0.16 * F, [['faixa', (k) => (700 + 760 * gust(k)) * P, 14]], (k) => gust(k) ** 3);
        return { low: 30 };
      }
      case 'chuva': {
        const lv = wander(s, 0.8, 0.85, 1.05, r);
        bed(
          T,
          0,
          s,
          0.34 * F,
          [
            ['agudo', 700],
            ['grave', 9000, 0.5],
          ],
          lv,
        );
        bed(T, 0, s, 0.12 * F, [['faixa', 420 * P, 0.5]], lv);
        grains(T, 0, {
          n: Math.round(420 * F * s),
          seconds: s - 0.05,
          f: [1900 * P, 9800],
          ring: [0.0012, 0.005],
          gain: 0.2,
          spread: 3.4,
          when: (u) => u,
        });
        for (let i = 0; i < 26 * F * s; i++) bubble(T, r() * (s - 0.1), between(r, 900, 4200) * P, 0.07 * r() ** 2);
        return { low: 60, wet: 0.4 };
      }
      case 'trovao': {
        const near = clamp(F, 0.1, 2);
        let t = 0.01;
        for (let i = 0; i < 14 * near; i++) {
          nwave(T, t, { gain: near * between(r, 0.25, 0.9) * 0.94 ** i, T: between(r, 0.003, 0.012) });
          hiss(T, t, {
            gain: 0.4 * near * 0.93 ** i,
            attack: 0.001,
            decay: between(r, 0.06, 0.24),
            band: [['grave', 5200 * 0.88 ** i, 900 * 0.92 ** i]],
          });
          t += between(r, 0.012, 0.11);
        }
        const L = Math.max(3, s),
          roll = wander(L, 0.22, 0.1, 1, r);
        bed(
          T,
          0.05,
          L,
          1.6,
          [
            ['grave', (k) => 260 * P * (1 - 0.72 * k)],
            ['agudo', 22],
          ],
          (k) => roll(k) * (1 - k) ** 1.6 * Math.min(1, k * 14),
        );
        bed(T, 0.05, L, 0.5, [['faixa', (k) => 420 * P * (1 - 0.6 * k), 0.5]], (k) => roll(k) ** 2 * (1 - k) ** 2.4);
        return { low: 18, drive: 0.3, hard: 3, squash: 0.4 };
      }
      case 'mar': {
        const every = 7.4 / P ** 0.5,
          m = Math.max(1, Math.round(s / every));
        bed(T, 0, s, 0.12, [['faixa', 460, 0.4]], wander(s, 1.2, 0.6, 1, r));
        for (let i = 0; i < m; i++) {
          const t = (i * s) / m,
            g = between(r, 0.75, 1.1) * F,
            L = s / m;
          bed(T, t, L * 0.62, 0.55 * g, [['grave', (k) => 240 + 1500 * k ** 2]], (k) => Math.sin(Math.PI * k ** 1.7) ** 1.4);
          bed(T, t + L * 0.4, L * 0.58, 0.55 * g, [['faixa', (k) => 1300 + 3400 * k, 0.4]], (k) => Math.min(1, k * 11) * (1 - k) ** 1.9);
          bed(T, t + L * 0.45, L * 0.54, 0.16 * g, [['agudo', 4200]], (k) => Math.min(1, k * 5) * (1 - k) ** 1.4);
        }
        return { low: 34 };
      }
      case 'rio': {
        bed(T, 0, s, 0.22, [['faixa', wander(s, 0.5, 620, 1050, r), 0.5]], wander(s, 0.25, 0.75, 1.05, r));
        bed(T, 0, s, 0.1 * F, [['faixa', 3200, 0.4]], wander(s, 0.3, 0.7, 1, r));
        for (let i = 0; i < 190 * F * s; i++) bubble(T, r() * (s - 0.12), 260 * P * 11 ** r(), 0.1 * r() ** 1.7);
        return { low: 60 };
      }
      case 'grilos': {
        const n = Math.max(2, Math.round(5 * F));
        for (let c = 0; c < n; c++) {
          const f = between(r, 3900, 5100) * P,
            g = (0.3 * between(r, 0.2, 1)) / Math.sqrt(n),
            every = s / Math.max(1, Math.round(s * between(r, 1.7, 2.9))),
            o = r() * every;
          for (let t = o; t < s - 0.1; t += every)
            for (let j = 0; j < 3; j++)
              tone(T, t + j * 0.024 + between(r, 0, 0.002), {
                f: f * (1 + j * 0.002),
                seconds: 0.017,
                gain: g * (0.7 + j * 0.15),
                attack: 0.004,
                release: 0.007,
              });
        }
        bed(T, 0, s, 0.03, [['faixa', 900, 0.4]], wander(s, 1, 0.6, 1, r));
        return { low: 120 };
      }
      case 'passaros': {
        for (let t = 0.1; t < s - 0.5; t += between(r, 0.25, 1.6) / F) {
          const f = between(r, 2100, 4800) * P,
            m = 1 + Math.floor(r() * 6),
            up = r() < 0.5,
            g = 0.24 * between(r, 0.2, 1),
            d = between(r, 0.04, 0.13);
          for (let j = 0; j < m; j++)
            tone(T, t + j * d * 1.35, {
              f: f * (up ? 0.86 : 1.18),
              to: f * (up ? 1.22 : 0.84),
              seconds: d,
              gain: g,
              attack: 0.008,
              release: d * 0.5,
              vib: [between(r, 22, 48), between(r, 0, 0.04)],
            });
        }
        bed(T, 0, s, 0.03, [['faixa', 1200, 0.3]], wander(s, 1, 0.6, 1, r));
        return { low: 200 };
      }
      case 'gerador': {
        const f = 60 * P;
        for (const [k, g] of [
          [1, 0.24],
          [2, 0.3],
          [3, 0.12],
          [4, 0.14],
          [5, 0.05],
          [8, 0.05],
        ])
          tone(T, 0, { f: f * k, seconds: s, gain: g, attack: 0.01, release: 0.01, trem: [between(r, 0.3, 3), 0.12] });
        bed(T, 0, s, 0.26 * F, [['faixa', 640 * P, 0.5]], wander(s, 0.2, 0.8, 1, r));
        for (let t = 0; t < s - 0.06; t += 1 / (15 * P))
          strike(
            T,
            t,
            [
              [240, 0.03, 1],
              [910, 0.02, 0.6],
              [2100, 0.01, 0.3],
            ],
            { gain: 0.09 * F * between(r, 0.5, 1.1), contact: 0.0006, detune: 0.03 },
          );
        return { low: 30 };
      }
      case 'goteira': {
        for (let t = 0.05; t < s - 0.3; t += between(r, 0.35, 1.7) / F) {
          const f = between(r, 620, 1700) * P;
          blast(T, t, { gain: 0.2, tau: 0.0002 });
          bubble(T, t + 0.008, f, 0.5 * between(r, 0.4, 1));
          if (r() < 0.4) bubble(T, t + 0.05, f * 1.4, 0.16);
        }
        return { low: 120, wet: 1.3 };
      }
      case 'sirene': {
        const m = Math.max(1, Math.round(s / 1.6));
        for (let i = 0; i < m; i++)
          for (const [a, b, o] of [
            [440, 880, 0],
            [880, 440, 0.5],
          ]) {
            const L = s / m;
            for (const [k, g] of [
              [1, 0.3],
              [2, 0.16],
              [3, 0.09],
            ])
              tone(T, (i + o) * L, {
                f: a * k * P,
                to: b * k * P,
                seconds: L / 2,
                gain: g * F ** 0.3,
                wave: 'triangulo',
                attack: 0.002,
                release: 0.002,
              });
          }
        return { low: 200, drive: 0.4, hard: 2 };
      }
      default: {
        const beat = 60 / (72 * P),
          m = Math.max(1, Math.round(s / beat));
        for (let i = 0; i < m; i++)
          for (const [o, g, f] of [
            [0, 1, 54],
            [0.31, 0.72, 68],
          ]) {
            tone(T, 0.01 + (i * s) / m + o * (s / m), { f: f * 1.3, to: f, seconds: 0.13, gain: 0.8 * g, attack: 0.012, decay: 0.14 });
            hiss(T, 0.01 + (i * s) / m + o * (s / m), { gain: 0.16 * g * F, attack: 0.01, decay: 0.07, band: [['faixa', 170, 110, 0.8]] });
          }
        return { low: 24 };
      }
    }
  },
};

/* ---------- tela do jogo ---------- */
export const SCREEN: Kind = {
  id: 'interface',
  name: 'Tela do jogo',
  note: 'Cliques, acertos, mira na cabeça, item raro, subir de nível, avisos e contagem',
  ctl: [
    pick('tipo', 'Tipo', {
      clique: 'Clique',
      passar: 'Passar por cima',
      confirmar: 'Confirmar',
      negar: 'Negado',
      acerto: 'Acerto no alvo',
      cabeca: 'Tiro na cabeça',
      eliminou: 'Eliminou',
      pegar: 'Pegar item',
      raro: 'Item raro',
      nivel: 'Subir de nível',
      contagem: 'Contagem',
      alerta: 'Alerta',
      mensagem: 'Mensagem',
      abrir: 'Abrir janela',
      fechar: 'Fechar janela',
    }),
    num('altura', 'Altura', 1, 0.4, 2.5, 0.01),
    num('brilho', 'Brilho', 1, 0, 2, 0.01),
  ],
  make(T, p, r) {
    const P = p.n('altura'),
      B = p.n('brilho'),
      bell = (t: number, f: number, d: number, g: number) => {
        strike(
          T,
          t,
          [
            [f * P, d, 1],
            [f * 2.0 * P, d * 0.6, 0.5 * B],
            [f * 3.01 * P, d * 0.4, 0.28 * B],
            [f * 5.4 * P, d * 0.2, 0.14 * B],
          ],
          { gain: g, contact: 0.0001, detune: 0.001 },
        );
      },
      note = (n: number) => 440 * 2 ** (n / 12),
      tick = (t: number, f: number, g: number) =>
        strike(
          T,
          t,
          [
            [f * P, 0.012, 1],
            [f * 1.9 * P, 0.007, 0.6 * B],
            [f * 0.42 * P, 0.02, 0.5],
          ],
          { gain: g, contact: 0.00008, detune: 0.004 },
        );
    switch (p.s('tipo')) {
      case 'clique':
        tick(0.001, 1900, 0.8);
        break;
      case 'passar':
        tick(0.001, 2900, 0.3);
        break;
      case 'confirmar':
        bell(0.001, note(3), 0.22, 0.4);
        bell(0.075, note(10), 0.36, 0.5);
        break;
      case 'negar':
        for (const t of [0, 0.11])
          tone(T, t, { f: 196 * P, to: 176 * P, seconds: 0.085, gain: 0.4, wave: 'quadrada', attack: 0.002, release: 0.02 });
        break;
      case 'acerto':
        tick(0.001, 2350, 0.8);
        hiss(T, 0.001, { gain: 0.35, attack: 0.0002, decay: 0.02, band: [['faixa', 3300 * P, undefined, 1.2]] });
        break;
      case 'cabeca':
        strike(T, 0.001, body('sino', 1850 * P, 0.4, { n: 7, damp: 0.5 }), { gain: 0.5, contact: 0.00004 });
        strike(
          T,
          0.001,
          [
            [310, 0.04, 1],
            [560, 0.03, 0.8],
          ],
          { gain: 0.5, contact: 0.0006 },
        );
        hiss(T, 0.001, { gain: 0.5, attack: 0.0002, decay: 0.03, band: [['faixa', 4200, 2600, 0.7]] });
        break;
      case 'eliminou':
        tone(T, 0, { f: 128 * P, to: 58 * P, seconds: 0.24, gain: 0.7, attack: 0.002, decay: 0.24 });
        tick(0.001, 1500, 0.6);
        bell(0.05, note(-2), 0.5, 0.3);
        bell(0.052, note(5), 0.5, 0.26);
        break;
      case 'pegar':
        scrape(T, 0, { seconds: 0.07, f: 1900 * P, to: 3400 * P, q: 1.2, gain: 0.2, rough: 300 });
        bell(0.05, note(15), 0.16, 0.3);
        break;
      case 'raro':
        [0, 4, 7, 11, 14, 19].forEach((n, i) => bell(0.001 + i * 0.075, note(n), 1.1, 0.32));
        bed(T, 0, 1.6, 0.14 * B, [['faixa', (k) => 2600 + 5200 * k, 1.4]], (k) => bow(k ** 0.6));
        tone(T, 0, { f: 110 * P, seconds: 1.4, gain: 0.16, attack: 0.3, decay: 1.8 });
        break;
      case 'nivel':
        [0, 7, 12, 16, 19, 24].forEach((n, i) => {
          bell(0.001 + i * 0.062, note(n - 5), 0.7, 0.28);
          tone(T, i * 0.062, { f: note(n - 17) * P, seconds: 0.5, gain: 0.08, wave: 'triangulo', attack: 0.004, decay: 0.6 });
        });
        break;
      case 'contagem':
        bell(0.001, note(0), 0.12, 0.6);
        break;
      case 'alerta':
        for (const t of [0, 0.17, 0.34])
          for (const [k, g] of [
            [1, 0.3],
            [1.5, 0.16],
          ])
            tone(T, t, { f: 784 * k * P, seconds: 0.1, gain: g, wave: 'triangulo', attack: 0.003, release: 0.02 });
        break;
      case 'mensagem':
        bell(0.001, note(12), 0.3, 0.4);
        bell(0.09, note(8), 0.42, 0.36);
        break;
      default: {
        const open = p.s('tipo') === 'abrir';
        bed(T, 0, 0.2, 0.5, [['faixa', (k) => (open ? 600 + 2600 * k : 3200 - 2600 * k) * P, 1.2]], (k) => bow(k));
        tick(open ? 0.15 : 0.001, 1500, 0.4);
        for (let i = 0; i < 3; i++)
          tone(T, i * 0.035, {
            f: (open ? 380 + i * 140 : 660 - i * 140) * P,
            seconds: 0.05,
            gain: 0.12,
            wave: 'triangulo',
            attack: 0.004,
            release: 0.02,
          });
        r();
      }
    }
    return { low: 40, wet: 0.35, level: 0.7 };
  },
};

/* ---------- blocos livres ---------- */
export const NOISE: Kind = {
  id: 'ruido',
  name: 'Ruído livre',
  note: 'Sopro, chiado, vento, ronco: ruído com filtro que anda',
  ctl: [
    pick('cor', 'Cor', { branco: 'Branco', rosa: 'Rosa', marrom: 'Marrom' }),
    pick('filtro', 'Filtro', { faixa: 'Só a faixa', grave: 'Só os graves', agudo: 'Só os agudos' }),
    num('de', 'Começa em', 1000, 20, 20000, 1, 'Hz'),
    num('ate', 'Termina em', 1000, 20, 20000, 1, 'Hz'),
    num('nitidez', 'Nitidez do filtro', 0.7, 0.2, 20, 0.01),
    num('ataque', 'Sobe em', 0.005, 0.0002, 5, 0.0002, 's'),
    num('sustenta', 'Fica por', 0, 0, 20, 0.01, 's'),
    num('queda', 'Some em', 0.3, 0.002, 20, 0.001, 's'),
  ],
  make(T, p) {
    const cor = p.s('cor'),
      a = p.n('ataque'),
      h = p.n('sustenta'),
      d = p.n('queda'),
      n = samples(a + h + d * 1.05),
      x = white(n, T.r);
    if (cor !== 'branco') {
      let z = 0,
        y = 0;
      for (let i = 0; i < n; i++) {
        z = 0.995 * z + x[i] * 0.1;
        y = 0.94 * y + x[i] * 0.2;
        x[i] = cor === 'marrom' ? z : z * 0.7 + y * 0.5 + x[i] * 0.18;
      }
    }
    const f0 = p.n('de'),
      f1 = p.n('ate');
    sweep(x, p.s('filtro') as FilterKind, (k) => f0 * (f1 / f0) ** k, p.n('nitidez'));
    const e: Buf = shape(n, a, d, h);
    for (let i = 0; i < n; i++) x[i] *= e[i];
    T.mix(x, 0);
  },
};
export const TONE: Kind = {
  id: 'tom',
  name: 'Tom livre',
  note: 'Uma nota com altura que anda, vibrato, tremor e timbre metálico',
  ctl: [
    pick('onda', 'Onda', { seno: 'Lisa', triangulo: 'Suave', serra: 'Áspera', quadrada: 'Oca' }),
    num('de', 'Começa em', 440, 15, 16000, 1, 'Hz'),
    num('ate', 'Termina em', 440, 15, 16000, 1, 'Hz'),
    SECS(0.5),
    num('ataque', 'Sobe em', 0.004, 0.0002, 5, 0.0002, 's'),
    num('queda', 'Some em', 0, 0, 20, 0.01, 's', 'Zero mantém o volume até o fim'),
    num('vibrato', 'Vibrato', 0, 0, 60, 0.1, 'Hz'),
    num('vibratofundo', 'Força do vibrato', 0.02, 0, 0.5, 0.001),
    num('tremor', 'Tremor', 0, 0, 120, 0.1, 'Hz'),
    num('metal', 'Timbre metálico', 0, 0, 12, 0.01),
    num('razao', 'Razão do metálico', 1.41, 0.1, 12, 0.01),
  ],
  make(T, p) {
    const q = p.n('queda'),
      v = p.n('vibrato'),
      m = p.n('metal'),
      tr = p.n('tremor');
    tone(T, 0, {
      f: p.n('de'),
      to: p.n('ate'),
      seconds: p.n('segundos'),
      gain: 0.7,
      attack: p.n('ataque'),
      decay: q || undefined,
      release: Math.min(0.02, p.n('segundos') / 4),
      wave: p.s('onda') as Wave,
      vib: v ? [v, p.n('vibratofundo')] : undefined,
      fm: m ? [p.n('razao'), m, m * 0.3] : undefined,
      trem: tr ? [tr, 0.8] : undefined,
    });
  },
};
export const BODY: Kind = {
  id: 'corpo',
  name: 'Corpo livre',
  note: 'Pancada numa chapa, barra, tubo, tábua, vidro, sino ou bloco de qualquer tamanho',
  ctl: [
    pick('forma', 'Forma', { chapa: 'Chapa', barra: 'Barra', tubo: 'Tubo', tabua: 'Tábua', vidro: 'Vidro', sino: 'Sino', bloco: 'Bloco' }),
    num('hz', 'Nota mais grave', 440, 20, 9000, 1, 'Hz'),
    num('canto', 'Canta por', 0.4, 0.005, 12, 0.005, 's'),
    num('brilho', 'Brilho', 1, 0, 2, 0.01),
    num('contato', 'Dureza do toque', 0.9, 0, 1, 0.01, undefined, '1 = metal com metal; 0 = dedo ou luva'),
    num('batidas', 'Batidas', 1, 1, 40, 1),
    num('intervalo', 'Entre batidas', 0.12, 0.004, 3, 0.001, 's'),
    num('desafino', 'Irregular', 0.01, 0, 0.3, 0.001),
  ],
  make(T, p, r) {
    const M = body(p.s('forma') as 'chapa', p.n('hz'), p.n('canto'), { tilt: 0.9 - 0.45 * p.n('brilho') }),
      n = Math.round(p.n('batidas')),
      u = p.n('desafino');
    for (let i = 0, t = 0.001; i < n; i++, t += p.n('intervalo') * between(r, 1 - u * 3, 1 + u * 3))
      strike(T, t, M, { gain: 0.6 * between(r, 1 - u * 3, 1), contact: 0.00004 + 0.006 * (1 - p.n('contato')) ** 2, detune: u });
  },
};
export const GRAIN: Kind = {
  id: 'graos',
  name: 'Grãos livres',
  note: 'Muitos toques pequenos: cascalho, cacos, folhas, faíscas, chuva',
  ctl: [
    num('quantos', 'Quantos', 60, 1, 4000, 1),
    SECS(0.5),
    num('de', 'Mais grave', 1200, 40, 18000, 1, 'Hz'),
    num('ate', 'Mais agudo', 7000, 40, 18000, 1, 'Hz'),
    num('canto', 'Cada um dura', 0.01, 0.001, 1, 0.001, 's'),
    num('desigual', 'Desigualdade', 2, 0, 6, 0.1),
    num('concentra', 'Concentra no começo', 1.6, 0.2, 5, 0.1),
  ],
  make(T, p) {
    const c = p.n('concentra'),
      d = p.n('canto');
    grains(T, 0, {
      n: Math.round(p.n('quantos')),
      seconds: p.n('segundos'),
      f: [p.n('de'), Math.max(p.n('de'), p.n('ate'))],
      ring: [d * 0.4, d * 1.6],
      gain: 0.4,
      spread: p.n('desigual'),
      when: (u) => u ** c,
    });
  },
};
export const SAMPLE: Kind = {
  id: 'amostra',
  name: 'Gravação importada',
  note: 'Um áudio seu, com corte, velocidade e entrada e saída suaves',
  ctl: [
    num('inicio', 'Começa em', 0, 0, 600, 0.001, 's'),
    num('fim', 'Termina em', 0, 0, 600, 0.001, 's', 'Zero vai até o fim'),
    pick('sentido', 'Sentido', { normal: 'Normal', inverso: 'De trás para a frente' }),
    num('entra', 'Entra em', 0.002, 0, 10, 0.001, 's'),
    num('sai', 'Sai em', 0.02, 0, 10, 0.001, 's'),
  ],
  make(T, p, _r, { sample }) {
    if (!sample) return;
    const a = Math.min(sample.length - 1, samples(p.n('inicio'))),
      b = p.n('fim') ? Math.min(sample.length, samples(p.n('fim'))) : sample.length,
      n = Math.max(1, b - a),
      x = new Float64Array(n),
      fi = samples(p.n('entra')),
      fo = samples(p.n('sai')),
      back = p.s('sentido') === 'inverso';
    for (let i = 0; i < n; i++) x[i] = sample[back ? b - 1 - i : a + i] * Math.min(1, fi ? i / fi : 1, fo ? (n - 1 - i) / fo : 1);
    T.mix(x, 0);
    return { low: 0 };
  },
};
