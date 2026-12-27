import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Clip } from '../src/doc/anim.ts';
import { hears, names, plain } from '../src/doc/ctl.ts';
import { fromFile, toFile } from '../src/doc/file.ts';
import { KITS, castKit } from '../src/doc/kits.ts';
import { freeName, origin, putOn, recast, restored, shelved, takeOff } from '../src/doc/shelf.ts';
import { Show } from '../src/doc/show.ts';
import { Studio } from '../src/doc/studio.ts';
import { effectsOf, emptyDoc, soundsOf } from '../src/doc/types.ts';
import { airborne, crossed, happenings, rings, sparks, steady } from '../src/fx/cues.ts';
import { duration, makeEffect } from '../src/fx/engine.ts';
import { effectOf } from '../src/fx/presets.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { makeSound } from '../src/sound/engine.ts';
import { soundOf } from '../src/sound/presets.ts';

const item = (nome: string, v = 0) => ({ nome, v });

describe('prateleira de efeitos e sons', () => {
  it('a receita manda na base; o que foi feito à mão fica por cima', () => {
    let s = recast(undefined, [item('a', 1), item('b', 1)]);
    s = putOn(s, item('b', 2));
    s = putOn(s, item('c', 3));
    expect(shelved(s)).toEqual([item('a', 1), item('b', 2), item('c', 3)]);
    expect(['a', 'b', 'c'].map((n) => origin(s, n))).toEqual(['receita', 'mudado', 'mao']);
    // rodar a receita de novo não apaga o trabalho manual
    s = recast(s, [item('a', 9), item('b', 9)]);
    expect(shelved(s)).toEqual([item('a', 9), item('b', 2), item('c', 3)]);
    expect(shelved(restored(s, 'b'))).toEqual([item('a', 9), item('b', 9), item('c', 3)]);
  });
  it('apagar e renomear um item da receita não deixa o antigo voltar', () => {
    let s = recast(undefined, [item('a'), item('b')]);
    s = takeOff(s, 'a');
    s = putOn(s, item('novo'), 'b');
    s = recast(s, [item('a'), item('b')]);
    expect(shelved(s).map((x) => x.nome)).toEqual(['novo']);
    // um modelo novo começa do zero
    expect(shelved(recast(s, [item('a')], true)).map((x) => x.nome)).toEqual(['a']);
  });
  it('vazia não ocupa lugar no arquivo, e o nome livre conta para cima', () => {
    expect(recast(undefined, [])).toBeUndefined();
    expect(takeOff(putOn(undefined, item('a')), 'a')).toBeUndefined();
    expect(freeName([item('Tiro'), item('Tiro 2')], 'Tiro')).toBe('Tiro 3');
    expect(freeName([item('Tiro')], 'Outro')).toBe('Outro');
  });
});

const clip: Clip = {
  name: 'Atirar',
  seconds: 0.6,
  tracks: { a: [{ t: 0 }] } as any,
  cues: [
    [0.06, 'tiro'],
    [0.1, 'capsula'],
  ],
};
describe('acontecimentos', () => {
  const fogo = effectOf('Fogo', { modelo: 'tiro_ak47', quando: 'tiro' }),
    luz = effectOf('Luz', { modelo: 'granada_luz', quando: 'fogo' }),
    skin = effectOf('Skin', 'skin_cristal'),
    tiro = makeSound('Disparo', { fonte: 'disparo', quando: 'TIRO' } as any),
    eco = makeSound('Eco', { fonte: 'tom', quando: ['Fogo'] } as any);
  it('compara nomes sem ligar para acento, caixa e pontuação', () => {
    expect(names('tiro, cápsula ,tiro', 'x')).toEqual(['tiro', 'cápsula']);
    expect(hears(['Carregador sai'], 'carregador_sai')).toBe(true);
    expect(plain('Pé esquerdo no chão')).toBe(plain('pe_esquerdo-no CHAO'));
    expect(hears(undefined, 'tiro')).toBe(false);
  });
  it('um efeito acende outro pelo nome, e o som segue os dois', () => {
    expect(sparks('tiro', [fogo, luz, skin]).map((e) => e.nome)).toEqual(['Fogo', 'Luz']);
    expect(rings('tiro', [fogo, luz], [tiro, eco]).map((s) => s.nome)).toEqual(['Disparo', 'Eco']);
    expect(rings('capsula', [fogo, luz], [tiro, eco])).toEqual([]);
  });
  it('dois que se chamam um ao outro não travam', () => {
    const a = { ...fogo, nome: 'A', quando: ['B'] },
      b = { ...fogo, nome: 'B', quando: ['A'] };
    expect(sparks('A', [a, b]).map((e) => e.nome)).toEqual(['B', 'A']);
  });
  it('no ar em cada instante: nada antes do sinal, tudo depois, inclusive no fim da animação', () => {
    expect(airborne(clip, 0.05, [fogo])).toEqual([]);
    const L = airborne(clip, 0.2, [fogo]);
    expect(L).toHaveLength(1);
    expect(L[0].t).toBeCloseTo(0.14);
    expect(airborne(clip, 0.06 + duration(fogo) + 0.01, [fogo])).toEqual([]);
  });
  it('na rajada os tiros anteriores continuam no ar, cada um com o seu acaso', () => {
    const r: Clip = { ...clip, name: 'Rajada', loop: true, seconds: 0.1, cues: [[0, 'tiro']] },
      L = airborne(r, 0.05, [fogo], 5);
    expect(L.map((l) => +l.t.toFixed(3))).toEqual([0.05, 0.15, 0.25, 0.35, 0.45, 0.55]);
    expect(new Set(L.map((l) => l.e.semente)).size).toBe(6);
  });
  it('contínuos aparecem no melhor instante quando nada corre', () => {
    const L = steady([fogo, skin]);
    expect(L.map((l) => l.e.nome)).toEqual(['Skin']);
    expect(steady([skin], 100)[0].t).toBeLessThan(duration(skin));
    expect(steady([{ ...skin, oculto: true }])).toEqual([]);
  });
  it('sinais cruzados: uma vez cada, na ordem, e na volta do laço', () => {
    expect(crossed(clip, 0, 0.06)).toEqual(['tiro']);
    expect(crossed(clip, 0.06, 0.6)).toEqual(['capsula']);
    expect(crossed({ ...clip, cues: [[0, 'tiro']] }, 0.55, 0.01, true)).toEqual(['tiro']);
    expect(happenings([clip], [fogo, luz], [tiro, eco])).toEqual(['tiro', 'capsula', 'fogo']);
  });
});

describe('conjuntos de arma', () => {
  const full: Clip = {
    ...clip,
    name: 'Recarregar',
    cues: [
      'retem',
      'carregador_solta',
      'carregador_trava',
      'ferrolho_abre',
      'ferrolho_fecha',
      'cartucho_entra',
      'bomba_tras',
      'bomba_frente',
      'cao',
      'seletor',
    ].map((n, i) => [i / 20, n]),
  };
  it.each(KITS.map((k) => k.id))('%s: tudo existe, e todo som e efeito espera por um sinal da arma', (id) => {
    const r = castKit(id, { clips: [clip, full], has: () => true });
    expect(r.efeitos.length).toBeGreaterThan(0);
    expect(r.sons.length).toBeGreaterThan(5);
    for (const x of [...r.efeitos, ...r.sons]) expect(x.quando?.length, `${id}: ${x.nome}`).toBeGreaterThan(0);
    for (const e of r.efeitos) expect(e.continuo, `${id}: ${e.nome} não para`).toBeFalsy();
    expect(new Set(r.sons.map((s) => s.nome)).size).toBe(r.sons.length);
  });
  it('sem animação ainda dá o tiro; arma que já anima a cápsula não ganha outra', () => {
    const r = castKit('ak47', { clips: [], has: () => false });
    expect(r.sons.map((s) => s.nome)).toContain('Disparo');
    expect(r.efeitos.every((e) => !e.peca)).toBe(true);
    const own: Clip = { ...clip, tracks: { eixo_capsula: [{ t: 0, show: false }] } as any };
    expect(castKit('ak47', { clips: [own], has: () => true }).efeitos.map((e) => e.nome)).not.toContain('Cápsula');
    expect(castKit('ak47', { clips: [clip], has: () => true }).efeitos.map((e) => e.nome)).toContain('Cápsula');
  });
});

describe('na receita e no arquivo', () => {
  beforeAll(() => initManifold());
  const run = (code: string) => execute({ code, params: {} }, () => {});
  const arma = `
    const c = add('Cano', cylinder(0.01, 0.4).rotate(0, 0, 90), 'steel');
    group('soquete_boca', { at: [0.2, 0, 0] });
    anim('Atirar', { seconds: 0.5, cues: [[0.05, 'tiro']] }, { Cano: [[0, {}], [0.1, { at: [-0.01, 0, 0] }], [0.5, {}]] });`;
  it('efeito(), som() e kitArma() viram parte do modelo', async () => {
    const r = await run(`${arma}
      efeito('Fogo', { modelo: 'tiro_ak47', quando: 'tiro' });
      efeito('Brilho', { tipo: 'skin', padrao: 'veias', cor: '#8a35ff', continuo: true, peca: 'Cano' });
      som('Disparo', { modelo: 'ak47', quando: 'tiro' });
      som('Zumbido', { camadas: [{ fonte: 'tom', de: 80 }, { fonte: 'ruido', volume: 0.1 }] });`);
    expect(r.fx.map((e) => e.nome)).toEqual(['Fogo', 'Brilho']);
    expect(r.fx[0].peca).toBe('soquete_boca');
    expect(r.sounds.map((s) => s.nome)).toEqual(['Disparo', 'Zumbido']);
    expect(r.sounds[0].quando).toEqual(['tiro']);
    const k = await run(`${arma}\nkitArma('cristal');`);
    expect(k.fx.map((e) => e.nome)).toContain('Cristais acendem');
    expect(k.sounds.map((e) => e.nome)).toContain('Disparo');
  });
  it('avisa com clareza o que está errado', async () => {
    await expect(run(`${arma}\nefeito('Fogo', { modelo: 'tiro_ak74' })`)).rejects.toThrow(/tiro_ak47/);
    await expect(run(`${arma}\nefeito('Fogo', { modelo: 'tiro_ak47', peca: 'Boca' })`)).rejects.toThrow(/Boca.*não existe/);
    await expect(run(`${arma}\nsom('X', { fonte: 'disparu' })`)).rejects.toThrow(/disparo/);
    await expect(run(`${arma}\nkitArma('ak')`)).rejects.toThrow(/ak47/);
  });
  it('projeto salvo volta igual, com a gravação trazida', () => {
    const raw = {
        kind: 'audio' as const,
        type: 'audio/wav',
        name: 'tiro.wav',
        data: Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) & 255),
      },
      d = {
        ...emptyDoc('x'),
        fx: putOn(undefined, effectOf('Fogo', { modelo: 'tiro_ak47', quando: 'tiro' })),
        sons: putOn(undefined, makeSound('Meu tiro', { fonte: 'amostra', dados: 'a1', quando: 'tiro' } as any)),
      },
      r = fromFile(toFile(d, new Map<string, any>([['a1', raw]])));
    expect(effectsOf(r.doc)).toEqual(effectsOf(d));
    expect(soundsOf(r.doc)).toEqual(soundsOf(d));
    expect(r.data.get('a1')).toEqual(raw);
  });
});

/* ---------- palco ---------- */
/** relógio de mentira: cada passo anda 16 ms */
function clock() {
  let q: ((t: number) => void)[] = [],
    t = 0;
  vi.stubGlobal('requestAnimationFrame', (f: any) => q.push(f));
  vi.stubGlobal('performance', { now: () => t });
  return {
    pending: () => q.length,
    run: (s: number) => {
      for (const end = t + s * 1000; t < end;) {
        t += 16;
        const L = q;
        q = [];
        L.forEach((f) => f(t));
      }
    },
  };
}
const stage = () => {
  const s = new Studio({ human: '', rt: {} as any, keep: false }),
    seen: { fx: any[]; run: boolean }[] = [],
    sung: string[] = [];
  s.view = {
    setFx: (fx: any[], run: boolean) => seen.push({ fx, run }),
    setPose() {},
    setEnv() {},
    sync: async () => {},
    focus() {},
  } as any;
  s.booth.take = (async (x: any, v = 0) => ({ rate: 48000, ch: [x.nome, v], loop: false })) as any;
  s.booth.ready = ((x: any, v = 0) => ({ rate: 48000, ch: [x.nome, v], loop: false })) as any;
  s.booth.unlock = () => null;
  s.booth.sing = ((t: any) => (sung.push(`${t.ch[0]} ${t.ch[1]}`), null)) as any;
  const doc = emptyDoc('x');
  s.doc.value = {
    ...doc,
    base: [{ id: 'a', at: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], mats: {} } as any],
    anims: [clip, { ...clip, name: 'Rajada', loop: true, seconds: 0.1, cues: [[0, 'tiro']] }],
  };
  return { s, seen, sung, last: () => seen[seen.length - 1] };
};
describe('palco', () => {
  it('toca a animação: o efeito acende no sinal, o som toca uma vez e tudo termina sozinho', async () => {
    const c = clock(),
      { s, sung, last } = stage();
    s.putFx(effectOf('Fogo', { modelo: 'tiro_ak47', quando: 'tiro' }));
    s.putSound({ ...soundOf('Disparo', 'ak47'), quando: ['tiro'] });
    await s.play('Atirar');
    c.run(0.04);
    expect(last().fx).toHaveLength(0);
    expect(c.pending(), 'um laço só').toBe(1);
    c.run(0.1);
    expect(last().fx.map((l: any) => l.e.nome)).toEqual(['Fogo']);
    expect(sung).toEqual(['Disparo 0']);
    c.run(0.6);
    // a animação acabou, a fumaça ainda não
    expect(s.playing.value).toMatchObject({ on: false, t: 0.6 });
    expect(last().fx).toHaveLength(1);
    c.run(3);
    expect(last()).toEqual({ fx: [], run: false });
    expect(c.pending(), 'parado não gasta nada').toBe(0);
    expect(sung).toHaveLength(1);
  });
  it('na rajada cada tiro sai com outra variação', async () => {
    const c = clock(),
      { s, sung } = stage();
    s.putSound({ ...soundOf('Disparo', 'ak47'), quando: ['tiro'], variacoes: 3 });
    await s.play('Rajada');
    c.run(0.55);
    expect(sung.slice(0, 5)).toEqual(['Disparo 0', 'Disparo 1', 'Disparo 2', 'Disparo 0', 'Disparo 1']);
    s.show.loud.value = false;
    const n = sung.length;
    c.run(0.5);
    expect(sung).toHaveLength(n);
    s.rest();
    c.run(0.1);
    expect(c.pending()).toBe(0);
  });
  it('na área de Efeitos o escolhido se repete; pausado, dá para correr o tempo', () => {
    const c = clock(),
      { s, last } = stage();
    s.putFx(effectOf('Fogo', 'tiro_ak47'));
    s.putFx(effectOf('Skin', 'skin_cristal'));
    s.area.value = 'efeitos';
    s.fxOpen.value = 'Fogo';
    c.run(0.1);
    expect(
      last()
        .fx.map((l: any) => l.e.nome)
        .sort(),
    ).toEqual(['Fogo', 'Skin']);
    expect(c.pending(), 'um laço só').toBe(1);
    s.show.solo.value = true;
    c.run(0.05);
    expect(last().fx.map((l: any) => l.e.nome)).toEqual(['Fogo']);
    s.show.clock.value = { ...s.show.clock.value, on: false, t: 0.05 };
    c.run(0.05);
    expect(c.pending()).toBe(0);
    expect(last().fx[0].t).toBe(0.05);
    s.show.clock.value = { ...s.show.clock.value, t: 0.2 };
    expect(last()).toMatchObject({ run: false });
    s.area.value = 'modelo';
    expect(last().fx.map((l: any) => l.e.nome)).toEqual(['Skin']);
  });
  it('testar: usa a animação mais curta que tem o sinal; sem ela, acende o efeito sozinho', async () => {
    const c = clock(),
      { s, sung, last } = stage();
    s.putFx(effectOf('Fogo', { modelo: 'tiro_ak47', quando: 'tiro' }));
    s.putFx(effectOf('Bum', { modelo: 'explosao', quando: 'granada' }));
    s.putSound({ ...soundOf('Estouro', 'granada'), quando: ['granada'] });
    await s.show.test('tiro');
    expect(s.playing.value?.name).toBe('Atirar');
    s.rest();
    await s.show.test('granada');
    c.run(0.1);
    expect(s.playing.value).toBeNull();
    expect(last().fx.map((l: any) => l.e.nome)).toEqual(['Bum']);
    expect(sung).toEqual(['Estouro 0']);
    c.run(8);
    expect(last().fx).toEqual([]);
    expect(c.pending()).toBe(0);
  });
  it('mudar um efeito não confere as peças de novo, e desfazer volta', () => {
    clock();
    const { s } = stage(),
      sync = vi.fn(async () => {});
    s.view!.sync = sync as any;
    s.putFx(makeEffect('Luz', { tipo: 'luz' }));
    s.fxOpen.value = 'Luz';
    s.putFx({ ...s.effects.value[0], tamanho: 2 }, 'Luz', 'tamanho');
    s.putFx({ ...s.effects.value[0], tamanho: 3 }, 'Luz', 'tamanho');
    s.putFx({ ...s.effects.value[0], nome: 'Farol' }, 'Luz');
    expect(s.fxOpen.value).toBe('Farol');
    expect(sync).not.toHaveBeenCalled();
    s.undo();
    expect(s.effects.value[0]).toMatchObject({ nome: 'Luz', tamanho: 3 });
    expect(s.fxOpen.value).toBeNull();
    s.undo();
    expect(s.effects.value[0].tamanho).toBe(1);
  });
  it('instantes para enquadrar cobrem o efeito inteiro', () => {
    const e = effectOf('x', 'explosao'),
      L = Show.span(e);
    expect(L.length).toBeGreaterThan(5);
    expect(L.every((l) => l.t >= 0 && l.t <= duration(e))).toBe(true);
  });
});
