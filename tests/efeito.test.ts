import { describe, expect, it } from 'vitest';
import {
  type Effect,
  FX_KINDS,
  FX_MASTER,
  Frame,
  PLACE0,
  STRIDE,
  type Surface,
  duration,
  evaluate,
  frameOf,
  fxLabel,
  makeEffect,
  peakTime,
  tinted,
} from '../src/fx/engine.ts';
import { FX_PRESETS, effectOf, fxPreset } from '../src/fx/presets.ts';
import { scatter } from '../src/fx/render.ts';
import { SOLIDS } from '../src/fx/solids.ts';

/** superfície de mentira: um chão de 1 m com a normal para cima */
const patch: Surface = { n: 500, at: (i, o) => o.set([((i * 37) % 100) / 100 - 0.5, 0.3, ((i * 71) % 100) / 100 - 0.5, 0, 1, 0]) };
const place = { ...PLACE0, floor: 0 as number | null, surface: () => patch };
const shot = (e: Effect, t: number, p: typeof place = place) => {
  const f = new Frame();
  evaluate(e, t, p, f);
  return f;
};
const nums = (f: Frame) => [
  ...f.a.subarray(0, f.n * STRIDE),
  ...f.lights.flatMap((l) => [...l.p, ...l.c, l.r]),
  ...f.solids.flatMap((s) => [...s.m, s.brilho]),
  ...f.glows.flatMap((g) => [g.forca, g.anda, g.fase, g.escala, ...g.cor, ...g.dir]),
];
const clean = (f: Frame, who: string) => {
  const bad = nums(f).findIndex((x) => !Number.isFinite(x));
  if (bad >= 0) throw new Error(`${who}: número inválido na posição ${bad}`);
  return f;
};

describe('efeitos prontos', () => {
  it('todos existem uma vez só, com nome, grupo e nota', () => {
    expect(FX_PRESETS.length).toBeGreaterThan(60);
    expect(new Set(FX_PRESETS.map((p) => p.id)).size).toBe(FX_PRESETS.length);
    expect(new Set(FX_PRESETS.map((p) => p.nome)).size).toBe(FX_PRESETS.length);
    for (const p of FX_PRESETS)
      expect(
        [p.grupo, p.nota].every((x) => x.length > 2),
        p.id,
      ).toBe(true);
  });
  it.each(FX_PRESETS.map((p) => p.id))('%s: sempre o mesmo desenho, sem número inválido, visível no melhor instante', (id) => {
    const e = effectOf('x', id),
      D = duration(e);
    expect(D).toBeGreaterThan(0.03);
    for (let i = 0; i <= 16; i++) {
      const t = (D * i) / 16,
        f = clean(shot(e, t), `${id} em ${t}`);
      expect(f.n).toBeLessThan(2500);
      expect(nums(shot(e, t))).toEqual(nums(f));
    }
    const b = shot(e, peakTime(e));
    expect(b.n + b.solids.length + b.glows.length, 'vazio no melhor instante').toBeGreaterThan(0);
    expect(fxLabel(e).length).toBeGreaterThan(3);
  });
  it('o que acontece uma vez acaba; o contínuo se repete sem emenda', () => {
    for (const p of FX_PRESETS) {
      const e = effectOf('x', p.id),
        D = duration(e);
      if (!e.continuo) {
        const f = shot(e, D + 1e-3);
        expect(f.n + f.lights.length + f.solids.length + f.glows.length, p.id).toBe(0);
        continue;
      }
      expect(nums(shot(e, 0.37 * D)).length, p.id).toBe(nums(shot(e, 1.37 * D)).length);
      const a = nums(shot(e, 0.37 * D)),
        b = nums(shot(e, 2.37 * D));
      expect(
        a.every((x, i) => Math.abs(x - b[i]) < 2e-3 * (1 + Math.abs(x))),
        p.id,
      ).toBe(true);
      // de um lado e do outro da emenda, luz e brilho de skin quase iguais
      const x = shot(e, D - 1e-4),
        y = shot(e, 1e-4);
      x.lights.forEach((l, i) => expect(Math.abs(l.c[0] - y.lights[i].c[0]), p.id).toBeLessThan(0.03 * (1 + l.c[0])));
      x.glows.forEach((g, i) => {
        expect(Math.abs(g.forca - y.glows[i].forca), p.id).toBeLessThan(0.05 * (1 + g.forca));
        // o desenho anda um número inteiro de repetições
        expect(Math.abs(((g.anda - y.glows[i].anda + 0.5) % 1) - 0.5) % 1, p.id).toBeLessThan(0.02);
      });
    }
  });
  it('trocar de modelo mantém o lugar e aceita mudanças por cima', () => {
    const a = effectOf('Tiro', { modelo: 'tiro_ak47', peca: 'soquete_boca', em: [1, 2, 3], tinta: '#3aa0ff' }),
      b = effectOf('Tiro', { modelo: 'tiro_cristal', forca: 2 }, a);
    expect([b.peca, b.em, b.forca, b.quando]).toEqual(['soquete_boca', [1, 2, 3], 2, ['tiro']]);
    expect(a.tinta).toBe('#3aa0ff');
    // a arma que tem o soquete recebe o efeito nele sem pedir
    expect(effectOf('x', 'tiro_ak47', undefined, (s) => s === 'soquete_boca').peca).toBe('soquete_boca');
    expect(effectOf('x', 'tiro_ak47', undefined, () => false).peca).toBeUndefined();
    expect(fxPreset('Tiro de fuzil 7,62')?.id).toBe('tiro_ak47');
  });
});

describe('controles', () => {
  it('cada opção e cada extremo dá um quadro válido', () => {
    for (const K of Object.values(FX_KINDS))
      for (const c of K.ctl) {
        const vals = c.options ? c.options.map((q) => q[0]) : typeof c.def === 'number' ? [c.min!, c.max!] : ['#00ff88'];
        for (const v of vals) {
          const base: any = { tipo: K.id, quantos: 5, [c.k]: v };
          if (['luz', 'skin', 'aura'].includes(K.id)) delete base.quantos;
          if (c.k === 'quantos') base.quantos = Math.min(40, Number(v));
          for (const continuo of [false, true]) {
            const e = makeEffect('x', { ...base, continuo });
            for (const t of [0, 0.03, 0.11, 0.5]) clean(shot(e, t), `${K.id}.${c.k}=${v}`);
          }
        }
      }
  }, 60000);
  it('os controles do efeito inteiro também', () => {
    for (const c of FX_MASTER.filter((q) => typeof q.def === 'number'))
      for (const v of [c.min!, c.max!])
        clean(shot(makeEffect('x', { camadas: [{ tipo: 'particulas' }, { tipo: 'luz' }], [c.k]: v }), 0.05), `${c.k}=${v}`);
  });
  it('erro de nome sugere o certo', () => {
    expect(() => effectOf('x', 'tiro_ak46')).toThrow(/tiro_ak47/);
    expect(() => makeEffect('x', { camadas: [{ tipo: 'particula' }] })).toThrow(/particulas/);
    expect(() => makeEffect('x', { camadas: [{ tipo: 'particulas', velocidad: 3 }] })).toThrow(/velocidade/);
    expect(() => makeEffect('x', { camadas: [{ tipo: 'particulas', forma: 'fogos' }] })).toThrow(/fogo/);
    expect(() => makeEffect('x', { camadas: [{ tipo: 'luz', cor: 'laranja' }] })).toThrow(/#/);
    expect(() => makeEffect('x', { camadas: [{ tipo: 'luz' }], em: 'topo' })).toThrow(/\+y/);
    expect(() => makeEffect('x', { forcaa: 2, camadas: [{ tipo: 'luz' }] })).toThrow(/forca/);
    expect(() => makeEffect('x', {})).toThrow(/modelo/);
  });
  it('fumaça e cacos só têm luz própria quando alguém pede', () => {
    expect(makeEffect('x', { tipo: 'particulas', forma: 'fumaca' }).camadas[0].brilho).toBe(0);
    expect(makeEffect('x', { tipo: 'particulas', forma: 'fumaca', brilho: 2 }).camadas[0].brilho).toBe(2);
  });
});

describe('movimento', () => {
  const fly = (o: any) => makeEffect('x', { camadas: [{ tipo: 'particulas', quantos: 30, varia: 0, surge: 0, some: 0, vida: 2, ...o }] });
  it('sai para a frente, dentro do cone', () => {
    const f = shot(fly({ velocidade: 10, abertura: 12 }), 0.1, { ...place, floor: null });
    expect(f.n).toBe(30);
    for (let i = 0; i < f.n; i++) {
      const [x, y, z] = f.a.subarray(i * STRIDE, i * STRIDE + 3);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 4);
      expect((Math.atan2(Math.hypot(y, z), x) * 180) / Math.PI).toBeLessThan(12.01);
    }
  });
  it('freio do ar e peso seguem a conta exata', () => {
    const f = shot(fly({ quantos: 1, velocidade: 8, abertura: 0, arrasto: 3, gravidade: 1 }), 0.4, { ...place, floor: null }),
      k = 3,
      t = 0.4;
    expect(f.a[0]).toBeCloseTo((8 * (1 - Math.exp(-k * t))) / k, 5);
    expect(f.a[1]).toBeCloseTo(-(9.81 / k) * (t - (1 - Math.exp(-k * t)) / k), 5);
  });
  it('a cápsula quica, nunca atravessa o chão e termina deitada', () => {
    const e = effectOf('x', { modelo: 'capsula' }),
      C = { ...place, m: frameOf([0, 1, 0], [1, 0, 0]) };
    let hits = 0,
      was = 1,
      down = false;
    const D = duration(e);
    for (let t = 0; t < D * 0.86; t += 0.004) {
      const s = shot(e, t, C).solids[0];
      if (!s) continue;
      expect(s.m[13]).toBeGreaterThan(-1e-6);
      // cada vez que ela estava caindo e passa a subir é um quique
      if (down && s.m[13] > was + 1e-6) hits++;
      down = s.m[13] < was;
      was = s.m[13];
    }
    expect(hits).toBeGreaterThan(1);
    const end = shot(e, D * 0.84, C).solids[0].m,
      l = Math.hypot(end[0], end[1], end[2]);
    expect(Math.abs(end[1] / l)).toBeLessThan(0.05);
  });
  it('o rastro nunca começa antes da boca do cano', () => {
    const e = fly({ forma: 'faisca', velocidade: 40, abertura: 5, rastro: 0.05, tamanho: 0.002 });
    for (const t of [0.002, 0.01, 0.04]) {
      const f = shot(e, t, { ...place, floor: null });
      for (let i = 0; i < f.n; i++) {
        const k = i * STRIDE;
        expect(f.a[k] - f.a[k + 4]).toBeGreaterThan(-0.003);
      }
    }
  });
  it('tamanho 3 é o mesmo desenho três vezes maior', () => {
    const a = shot(effectOf('x', { modelo: 'explosao' }), 0.3),
      b = shot(effectOf('x', { modelo: 'explosao', tamanho: 3 }), 0.3);
    expect(b.n).toBe(a.n);
    let worst = 0;
    for (let i = 0; i < a.n; i++)
      for (let k = 0; k < 4; k++) worst = Math.max(worst, Math.abs(b.a[i * STRIDE + k] - 3 * a.a[i * STRIDE + k]));
    expect(worst).toBeLessThan(0.06);
  });
  it('nasce na superfície e sai pela normal', () => {
    const f = shot(fly({ origem: 'superficie', rumo: 'fora', abertura: 0, velocidade: 1 }), 0.2);
    for (let i = 0; i < f.n; i++) expect(f.a[i * STRIDE + 1]).toBeCloseTo(0.5, 5);
  });
  it('repetições formam uma rajada', () => {
    const e = effectOf('x', { modelo: 'tiro_m4', vezes: 5, intervalo: 0.08 }),
      one = duration(effectOf('x', 'tiro_m4'));
    expect(duration(e)).toBeCloseTo(one + 0.32, 5);
    expect(shot(e, 0.33).lights.length).toBe(1);
    expect(nums(shot(e, 0.005))).not.toEqual(nums(shot(e, 0.085)));
  });
});

describe('cor e apoio', () => {
  it('tingir troca o tom e deixa branco e cinza em paz', () => {
    const roxo = tinted([1, 0.3, 0.02], '#7a2cff');
    expect(roxo[2]).toBeGreaterThan(roxo[1] * 2);
    expect(Math.max(...roxo)).toBeCloseTo(1, 5);
    expect(tinted([0.6, 0.6, 0.6], '#7a2cff')).toEqual([0.6, 0.6, 0.6]);
    expect(tinted([1, 0.3, 0.02], '')).toEqual([1, 0.3, 0.02]);
  });
  it('a base do efeito é ortogonal em qualquer direção', () => {
    for (const d of [
      [1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0.3, 0.5, -0.8],
      [0, 0, 1],
    ] as const) {
      const m = frameOf([1, 2, 3], [...d]),
        c = [0, 4, 8].map((i) => [m[i], m[i + 1], m[i + 2]]),
        D = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(D(c[i], c[j])).toBeCloseTo(i === j ? 1 : 0, 6);
      expect([m[12], m[13], m[14]]).toEqual([1, 2, 3]);
    }
  });
  it('sorteio na malha respeita a área', () => {
    // duas chapas deitadas, uma com três vezes a área da outra
    const P = new Float32Array([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 5, 0, 0, 8, 0, 0, 8, 0, 1, 5, 0, 1]),
      c = scatter({ P, S: new Uint32Array([0, 4, 8]), C: new Uint32Array([0, 3, 2, 1, 4, 7, 6, 5]) } as any, 4000);
    expect(c.area).toBeCloseTo(4, 5);
    let big = 0;
    for (let i = 0; i < 4000; i++) {
      if (c.d[6 * i] > 3) big++;
      expect(Math.abs(c.d[6 * i + 4])).toBeCloseTo(1, 5);
    }
    expect(big / 4000).toBeCloseTo(0.75, 2);
  });
  it('os objetos são malhas fechadas em tamanho real', () => {
    for (const [k, s] of Object.entries(SOLIDS)) {
      const { P, I } = s.mesh(),
        E = new Map<string, number>();
      expect(P.every(Number.isFinite), k).toBe(true);
      expect(Math.max(...I), k).toBeLessThan(P.length / 3);
      for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) E.set(`${I[i + j]}>${I[i + ((j + 1) % 3)]}`, 1);
      const hx = Math.max(...P.filter((_, i) => i % 3 === 0));
      expect(hx, k).toBeGreaterThan(s.half[0] * 0.4);
      expect(hx, k).toBeLessThan(s.half[0] * 2.2);
    }
  });
});
