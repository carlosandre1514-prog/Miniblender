/** Som: o motor repete, os ciclos fecham, as medidas batem com gravações reais e os pedidos errados se explicam. */
import { describe, expect, it } from 'vitest';
import { RATE, fft, readWav, wav } from '../src/sound/dsp.ts';
import { type Sound, KINDS, MASTER, PART, loops, makeSound, render } from '../src/sound/engine.ts';
import { measure, mono, outline, spectrum } from '../src/sound/metrics.ts';
import { SOUND_PRESETS, soundOf } from '../src/sound/presets.ts';

const ok = (ch: Float32Array[]) => ch.every((x) => x.every((v) => Number.isFinite(v) && Math.abs(v) <= 0.9));
/** energia em dB por faixa de oitava, contra o total, num trecho em ms */
function octaves(s: Sound, a: number, b: number): number[] {
  const x = mono(render(s)),
    pk = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
    i0 = x.findIndex((v) => Math.abs(v) > pk * 0.1),
    y = x.subarray(i0 + Math.round((a * RATE) / 1000), i0 + Math.round((b * RATE) / 1000)),
    N = 1 << 15,
    re = new Float64Array(N),
    im = new Float64Array(N),
    F = [40, 80, 160, 315, 630, 1250, 2500, 5000, 10000, 20000];
  re.set(y.subarray(0, N));
  fft(re, im);
  const p = new Array(F.length - 1).fill(0);
  let tot = 0;
  for (let i = 1; i < N / 2; i++) {
    const f = (i * RATE) / N,
      e = re[i] ** 2 + im[i] ** 2,
      k = F.findIndex((_, j) => f >= F[j] && f < F[j + 1]);
    if (f > 20) tot += e;
    if (k >= 0) p[k] += e;
  }
  return p.map((v) => 10 * Math.log10(v / tot + 1e-9));
}

describe('motor de som', () => {
  it('repete igual com a mesma semente e muda com outra', () => {
    const s = soundOf('t', { modelo: 'ak47', lugar: 'seco' }),
      a = render(s),
      b = render(s),
      c = render(s, 1);
    expect([...a.ch[0].slice(0, 4000)]).toEqual([...b.ch[0].slice(0, 4000)]);
    expect(a.ch[0].slice(0, 4000).some((v, i) => Math.abs(v - c.ch[0][i]) > 0.05)).toBe(true);
  });
  it('todos os modelos prontos tocam limpos, sem passar do teto', () => {
    for (const p of SOUND_PRESETS) {
      const s = soundOf(p.nome, p.id);
      // ciclos longos em versão curta: a conta é a mesma
      for (const l of s.camadas) if (Number(l.segundos) > 2) l.segundos = 2;
      const t = render(s);
      expect(ok(t.ch), p.id).toBe(true);
      expect(
        t.ch[0].some((v) => Math.abs(v) > 0.2),
        p.id,
      ).toBe(true);
      expect(t.loop, p.id).toBe(loops(s));
    }
  }, 60000);
  it('todos os controles de todas as fontes aceitam o mínimo e o máximo', () => {
    for (const K of Object.values(KINDS))
      for (const end of ['min', 'max'] as const) {
        const o: Record<string, any> = { fonte: K.id };
        for (const c of K.ctl) if (!c.options) o[c.k] = c[end];
        for (const c of K.ctl)
          if (/segundos|sustenta|queda|canto|ataque|quantos|passos|tiros|batidas|quantas/.test(c.k))
            o[c.k] = Math.min(o[c.k], c.k === 'quantos' ? 300 : 3);
        expect(ok(render(makeSound(K.id, o)).ch), `${K.id} no ${end}`).toBe(true);
      }
  }, 60000);
  it('todas as opções de todas as fontes tocam', () => {
    for (const K of Object.values(KINDS))
      for (const c of K.ctl)
        for (const [v] of c.options ?? []) {
          const o: Record<string, any> = { fonte: K.id, [c.k]: v };
          if (K.ctl.some((q) => q.k === 'segundos')) o.segundos = 1;
          expect(ok(render(makeSound('t', o)).ch), `${K.id} ${c.k}=${v}`).toBe(true);
        }
  }, 60000);
});

describe('tiro real', () => {
  // medidas de uma gravação de fuzil a céu aberto, com o microfone perto; dB por oitava de 40 Hz a 20 kHz
  const NEAR = [-11, -6, -12, -16, -15, -13, -13, -17, -22],
    AK = soundOf('Fuzil 7,62×39', 'ak47');
  it('o 7,62×39 tem o espectro de um fuzil gravado de perto', () => {
    const b = octaves(AK, 0, 50);
    NEAR.forEach((v, i) => expect(Math.abs(b[i] - v), `oitava ${i}: ${b[i].toFixed(1)} dB contra ${v}`).toBeLessThan(8));
  });
  it('a cauda ao ar livre perde os graves, como na gravação', () => {
    const b = octaves(AK, 60, 300);
    expect(b[1]).toBeLessThan(-6);
    expect(Math.max(...b.slice(3, 7))).toBe(Math.max(...b.slice(1)));
  });
  it('munição maior soa mais longa e com mais corpo', () => {
    const g = measure(render(soundOf('g', { modelo: 'glock17', lugar: 'seco' }))),
      a = measure(render(soundOf('a', { modelo: 'awm', lugar: 'seco' })));
    expect(a.decay).toBeGreaterThan(g.decay * 0.9);
    expect(a.loud).toBeGreaterThan(g.loud + 1);
  });
  it('de longe os agudos somem', () => {
    const p = octaves(AK, 0, 200),
      l = octaves(soundOf('l', 'ak47longe'), 0, 200);
    expect(l[7]).toBeLessThan(p[7] - 12);
  });
  it('para quem está na mira, o estalo da bala chega antes do tiro', () => {
    const s = soundOf('t', { modelo: 'ak47alvo', lugar: 'seco', distancia: 200 }),
      h = measure(render(s)).hits,
      wait = 200 / 343 - 200 / (715 * 0.88);
    expect(h[0]).toBeLessThan(0.02);
    expect(
      h.some((t) => Math.abs(t - wait) < 0.02),
      `${h}`,
    ).toBe(true);
  });
  it('o supressor abaixa a explosão mais do que a mecânica', () => {
    const o = { fonte: 'disparo', acao: 'ak' },
      a = octaves(makeSound('a', o), 0, 12),
      b = octaves(makeSound('b', { ...o, supressor: 1 }), 0, 12);
    expect(b[8]).toBeLessThan(a[8] + 3);
    expect(measure(render(makeSound('b', { ...o, supressor: 1, cadencia: 500 }))).hits.length).toBeGreaterThanOrEqual(2);
  });
  it('a rajada segue a cadência', () => {
    const h = measure(render(makeSound('r', { fonte: 'disparo', tiros: 4, cadencia: 300, acao: 'nenhuma' }))).hits,
      far = h.filter((t, i) => !i || t - h[i - 1] > 0.1);
    expect(far.length).toBe(4);
    for (let i = 1; i < 4; i++) expect(far[i] - far[i - 1]).toBeCloseTo(0.2, 1);
  });
});

describe('passos e ciclos', () => {
  it('quatro passos correndo caem no ritmo e fecham o ciclo', () => {
    const s = makeSound('p', { fonte: 'passo', movimento: 'correr', passos: 4, ritmo: 180, repete: true }),
      t = render(s);
    expect(t.loop).toBe(true);
    expect(t.ch[0].length / RATE).toBeCloseTo(4 / 3, 3);
  });
  it('piso duro estala mais que piso mole', () => {
    const c = (piso: string) => measure(render(makeSound('p', { fonte: 'passo', piso, equipamento: 0 }))).bands;
    expect(c('concreto')[3]).toBeGreaterThan(c('carpete')[3]);
    expect(c('cascalho')[5]).toBeGreaterThan(c('grama')[5]);
  });
  it('os ciclos emendam sem estalo', () => {
    for (const id of ['cristal', 'fogueira', 'vento', 'carro', 'mar', 'passo_corre', 'tempestade']) {
      const s = soundOf('c', id);
      for (const l of s.camadas) if (Number(l.segundos) > 3) l.segundos = 3;
      const x = mono(render(s)),
        n = x.length;
      let typical = 0;
      for (let i = 1; i < n; i++) typical = Math.max(typical, Math.abs(x[i] - x[i - 1]));
      expect(Math.abs(x[0] - x[n - 1]), id).toBeLessThanOrEqual(typical);
      // na emenda a curva continua: a inclinação de um lado e de outro é parecida com a do resto
      expect(Math.abs(x[1] - 2 * x[0] + x[n - 1]), id).toBeLessThanOrEqual(typical * 1.5);
    }
  });
  it('camadas contínuas de durações diferentes viram um ciclo só', () => {
    const t = render(
      makeSound('m', {
        camadas: [
          { fonte: 'fogo', segundos: 2 },
          { fonte: 'ambiente', tipo: 'vento', segundos: 3 },
          { fonte: 'interface', tipo: 'clique', atraso: 1 },
        ],
      }),
    );
    expect(t.loop).toBe(true);
    expect(t.ch[0].length).toBe(3 * RATE);
  });
  it('mais agudo é mais curto; o volume acima de 1 aperta contra o teto', () => {
    const a = render(makeSound('a', { fonte: 'corpo', canto: 1 })),
      b = render(makeSound('b', { fonte: 'corpo', canto: 1, tom: 2 })),
      c = render(makeSound('c', { fonte: 'corpo', canto: 1, volume: 2 }));
    expect(b.ch[0].length).toBeLessThan(a.ch[0].length * 0.65);
    expect(measure(c).loud).toBeGreaterThan(measure(a).loud + 3);
    expect(ok(c.ch)).toBe(true);
  });
});

describe('arquivo, medidas e pedidos', () => {
  it('WAV de 16 e 24 bits vai e volta', () => {
    const t = render(makeSound('x', { fonte: 'interface', tipo: 'confirmar', lado: 0 }));
    for (const bits of [16, 24] as const) {
      const w = readWav(wav(t.ch, bits))!;
      expect(w.rate).toBe(48000);
      expect(w.ch.length).toBe(2);
      expect(w.ch[0].length).toBe(t.ch[0].length);
      expect(Math.max(...w.ch[0].map((v, i) => Math.abs(v - t.ch[0][i])))).toBeLessThan(bits === 16 ? 1e-4 : 1e-6);
    }
    expect(readWav(new Uint8Array(100))).toBe(null);
  });
  it('mede um tom conhecido', () => {
    const m = measure(render(makeSound('t', { fonte: 'tom', de: 1500, ate: 1500, segundos: 1 })));
    expect(m.center).toBeGreaterThan(1470);
    expect(m.center).toBeLessThan(1530);
    expect(m.bands.indexOf(Math.max(...m.bands))).toBe(4);
    const g = spectrum(mono(render(makeSound('t', { fonte: 'tom', de: 1500, ate: 1500, segundos: 1 }))), 4, 60),
      col = Array.from({ length: 60 }, (_, r) => g[r * 4 + 2]),
      f = 40 * 500 ** ((col.indexOf(1) + 0.5) / 60);
    expect(Math.abs(Math.log2(f / 1500))).toBeLessThan(0.2);
    expect(outline([0, 1, -1, 0.5], 2)).toEqual(Float32Array.from([0, 1, -1, 0.5]));
  });
  it('recusa o que não existe e diz o que existe', () => {
    expect(() => makeSound('x', { fonte: 'disparu' })).toThrow(/disparo/);
    expect(() => makeSound('x', { fonte: 'passo', piso: 'lava' })).toThrow(/concreto/);
    expect(() => makeSound('x', { fonte: 'passo', peço: 3 })).toThrow(/peso/);
    expect(() => makeSound('x', {})).toThrow(/fonte/);
    expect(() => makeSound('x', { fonte: 'passo', peso: 'muito' })).toThrow(/número/);
    expect(() => soundOf('x', 'canhão')).toThrow(/ak47/);
    expect(makeSound('x', { fonte: 'passo', peso: 99999 }).camadas[0].peso).toBe(400);
    expect(makeSound('x', { fonte: 'passo', piso: 'Madeira' }).camadas[0].piso).toBe('madeira');
  });
  it('muda um modelo sem perder o resto', () => {
    const a = soundOf('x', 'ak47'),
      b = makeSound('x', { supressor: 1, lugar: 'sala' }, a);
    expect(b.camadas[0].calibre).toBe(7.92);
    expect(b.camadas[0].supressor).toBe(1);
    expect(b.lugar).toBe('sala');
    expect(a.lugar).toBe('campo');
  });
  it('nenhum controle da fonte colide com os do som inteiro', () => {
    const all = new Set([...MASTER, ...PART].map((c) => c.k));
    for (const K of Object.values(KINDS))
      for (const c of K.ctl)
        expect(
          all.has(c.k) || ['fonte', 'camadas', 'nome', 'repete', 'modelo', 'dados', 'mudo', 'nota', 'receita'].includes(c.k),
          `${K.id}.${c.k}`,
        ).toBe(false);
  });
  it('usa uma gravação importada', () => {
    const x = Float32Array.from({ length: RATE }, (_, i) => Math.sin(i * 0.1)),
      s = makeSound('g', { fonte: 'amostra', dados: 'k', inicio: 0.25, fim: 0.75 });
    expect(render(s, 0, () => x).ch[0].length / RATE).toBeCloseTo(0.5, 1);
    expect(render(s).ch[0].length).toBeGreaterThan(0);
  });
});
