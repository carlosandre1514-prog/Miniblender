import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import swatches from '../src/assets/swatches.json';
import * as B from '../src/kernel/beast.ts';
import { facet } from '../src/kernel/csg.ts';
import { human } from '../src/kernel/human.ts';
import type { Mesh } from '../src/kernel/mesh.ts';
import { weigh } from '../src/kernel/rig.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { LAYER_IDS } from '../src/material/library.ts';
import { buildShader } from '../src/material/shader.ts';
import { execute, Run } from '../src/runtime/api.ts';
import { BEAST_MOVES, controls, SPECIES_NAMES } from '../src/runtime/controls.ts';
import { type Creature, creature, kin } from '../src/runtime/creature.ts';
import { SPECIES } from '../src/runtime/species.ts';
import { loadHuman, solid } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadHuman();
});
const make = (o: any, params: any = {}): Creature => creature(new Run(params, () => {}), 'Monstro', { subdiv: 0, ...o }),
  panel = (species: string, params: any = {}, o: any = {}) => {
    const run = new Run(params, () => {}),
      q = controls(run, species, o);
    return { q, defs: (run as any).defs as any[] };
  },
  parts = (c: Creature): [string, { mesh: Mesh; mats: Record<string, any> }][] => Object.entries(c.parts) as any,
  /** soma dos pesos de um ponto por osso */
  weightsOf = (m: Mesh, v: number, names: string[]) => {
    const r: Record<string, number> = {};
    for (let q = 0; q < 4; q++) {
      const w = m.attrs.skinW.data[4 * v + q];
      if (w) r[names[m.attrs.skinJ.data[4 * v + q]]] = w;
    }
    return r;
  };

describe('peças de bicho', () => {
  test.each(['oni', 'demon', 'bull', 'ram', 'goat', 'spear', 'stub'] as const)('chifre %s é um sólido fechado', (kind) => {
    solid(B.horn({ kind }));
  });
  test('garra, presa, espinho e pedra lascada são sólidos fechados', () => {
    for (const m of [
      B.claw({ len: 0.05, r: 0.01 }),
      B.tusk({ len: 0.05, r: 0.01 }),
      B.spike({ len: 0.05, r: 0.01 }),
      facet(
        [
          [-1, 0, -1],
          [1, 0, -1],
          [1, 0, 1],
          [-1, 0, 1],
          [0, 1, 0],
        ],
        { cuts: 20 },
      ),
    ])
      solid(m);
  });
  test('nome errado diz quais existem', () => {
    expect(() => B.horn({ kind: 'unicornio' as any })).toThrow(/Use: oni, demon/);
    expect(() => make({ species: 'saci' })).toThrow(/Use: oni, orc/);
    expect(() => make({ size: { cotovelo: 2 } })).toThrow(/não existe a parte "cotovelo"/);
    expect(() => make({ tail: 'peixe' })).toThrow(/cauda "peixe" não existe/);
  });
});

describe('espécies', () => {
  test.each(Object.keys(SPECIES))(
    '%s nasce inteiro, no chão, com esqueleto, e a pintura compila',
    (species) => {
      const c = make({ species }),
        r = c.rig('Esqueleto', { motions: ['Andar pesado'] });
      expect(parts(c).length).toBeGreaterThan(2);
      for (const [k, p] of parts(c)) {
        const m = p.mesh,
          b = m.bounds();
        expect(m.nF, k).toBeGreaterThan(0);
        expect(
          m.P.every((x) => Number.isFinite(x)),
          `${k}: coordenada inválida`,
        ).toBe(true);
        expect(Math.max(...b.size), k).toBeLessThan(4 * c.height);
        for (const g in p.mats) expect(() => buildShader(p.mats[g], Object.keys(m.attrs)), `${k}/${g}`).not.toThrow();
        const W = m.attrs.skinW?.data;
        if (W)
          for (let v = 0; v < m.nV; v++)
            if (Math.abs(W[4 * v] + W[4 * v + 1] + W[4 * v + 2] + W[4 * v + 3] - 1) > 1e-3) throw new Error(`${k}: peso não soma 1`);
      }
      const s = c.parts.skin.mesh.bounds();
      expect(Math.abs(s.min[1])).toBeLessThan(0.05 * c.height);
      expect(c.height).toBeCloseTo(SPECIES[species].height!, 1);
      expect(r.run.anims?.length ?? 1).toBeGreaterThan(0);
    },
    60000,
  );
  test('criatura é sempre adulta, e o quadril fica liso', () => {
    const a = make({ species: 'orc', age: 7 }),
      b = make({ species: 'orc', age: 18 });
    expect(a.parts.skin.mesh.nV).toBe(b.parts.skin.mesh.nV);
    let far = 0;
    a.parts.skin.mesh.P.forEach((x: number, i: number) => (far = Math.max(far, Math.abs(x - b.parts.skin.mesh.P[i]))));
    expect(far).toBeLessThan(1e-5);
    expect(a.parts.skin.mesh.groups).toContain('suit');
  });
  test('corpo de mulher e pele de gente não ficam sem roupa', () => {
    const f = make({ species: 'orc', gender: 'female', clothes: [] }),
      h = make({ skin: { kind: 'human' }, clothes: [] });
    expect(f.parts.tank).toBeDefined();
    expect(h.parts.loincloth).toBeDefined();
    expect(h.parts.skin.mats.suit.layers.some((l: any) => l.id === 'skin')).toBe(false);
  });
  test('trocar a cor leva junto as cores parecidas e deixa o creme quieto', () => {
    const a = make({ species: 'oni', skin: '#3d6ea8' }).parts.skin.mats['*'].layers[0].p as Record<string, string>;
    expect(a.color).toBe('#3d6ea8');
    expect(parseInt(a.belly.slice(5), 16)).toBeGreaterThan(parseInt(a.belly.slice(1, 3), 16)); // barriga azulada
    expect(kin('#4c6a35', '#8a3a2a', '#c4b57c')).toBe('#c4b57c');
    expect(kin('#808080', '#808080', '#404040')).toBe('#404040');
  });
});

describe('esqueleto de criatura', () => {
  test('na pele fina nenhum ponto salta de osso em relação ao vizinho (axila e pescoço)', () => {
    const h = human({ gender: 'male', height: 2, muscle: 1, weight: 0.6, pose: 'a', jaw: true, subdiv: 1 } as any),
      b = h.rig,
      m = weigh(h.skin, b, { smooth: 0 }),
      { ea, eb, nE } = m.topo;
    let worst = 0;
    for (let e = 0; e < nE; e++) {
      const p = weightsOf(m, ea[e], b.bones),
        q = weightsOf(m, eb[e], b.bones);
      let d = 0;
      for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) d += Math.abs((p[k] ?? 0) - (q[k] ?? 0)) / 2;
      worst = Math.max(worst, d);
    }
    expect(worst).toBeLessThan(0.5);
  });
  test('pele recortada depois continua com o peso exato', () => {
    const h = human({ gender: 'male', pose: 'a', subdiv: 1 } as any),
      b = h.rig,
      all = weigh(h.skin, b, { smooth: 0 }),
      cut = weigh(
        h.skin.keep((f: any) => f.y > 1.2),
        b,
        { smooth: 0 },
      ),
      I = cut.attrs.skinI.data;
    expect(cut.nV).toBeLessThan(0.7 * all.nV);
    for (let v = 0; v < cut.nV; v += 97) expect(weightsOf(cut, v, b.bones)).toEqual(weightsOf(all, I[v] - 1, b.bones));
  });
  test('cauda e asas têm ossos próprios e os movimentos valem para todos', () => {
    const run = new Run({}, () => {}),
      c = creature(run, 'Demônio', { species: 'demon', subdiv: 0, fur: false }),
      r = c.rig('Esqueleto', { motions: [...BEAST_MOVES, 'Bater asas'] });
    expect(r.body.bones).toEqual(expect.arrayContaining(['jaw', 'tail1', 'tail6', 'wing1_L', 'wing3_R']));
    const A = (run as any).anims as { name: string; tracks: Record<string, any[]> }[];
    expect(A.map((a) => a.name)).toEqual([...BEAST_MOVES, 'Bater asas']);
    for (const a of A)
      for (const k in a.tracks)
        for (const p of a.tracks[k])
          expect(
            [...(p.at ?? []), ...(p.rot ?? [])].every((x: number) => Number.isFinite(x)),
            `${a.name}: ${k}`,
          ).toBe(true);
  });
});

describe('controles na tela', () => {
  test('sem mexer em nada, o painel devolve a própria espécie', () => {
    for (const sp of Object.keys(SPECIES)) {
      const { q } = panel(sp),
        own = SPECIES[sp];
      expect(q.height, sp).toBeCloseTo(own.height!, 2);
      expect(q.hunch ?? 0, sp).toBeCloseTo(own.hunch ?? 0, 2);
      if (!own.rocks) expect((q.skin as any).color, sp).toBe((own.skin as any).color);
      expect(!!q.wings, sp).toBe(!!own.wings);
      expect(!!q.tail, sp).toBe(!!own.tail);
    }
  });
  test('trocar de espécie guarda o que a pessoa já mexeu', () => {
    const { q } = panel('oni', { especie: SPECIES_NAMES.goblin, altura: 2.5, chifres: 'De touro' });
    expect(q.height).toBe(2.5);
    expect((q.horns as any).kind).toBe('bull');
    expect((q.skin as any).color).toBe((SPECIES.goblin.skin as any).color);
  });
  test('a barriga acompanha a cor até a pessoa escolher uma', () => {
    const a = panel('oni', { cor: '#2f6db0' }).q.skin as any,
      b = panel('oni', { cor: '#2f6db0', barriga_cor: '#ffffff' }).q.skin as any;
    expect(a.belly).not.toBe((SPECIES.oni.skin as any).belly);
    expect(b.belly).toBe('#ffffff');
  });
  test('controles no extremo ainda montam um corpo inteiro', () => {
    for (const side of ['min', 'max'] as const) {
      const { defs } = panel('orc'),
        v = Object.fromEntries(defs.filter((d) => d.kind === 'number' && d.name !== 'pelo').map((d) => [d.name, d[side]]));
      const c = make(panel('orc', v).q);
      expect(
        c.parts.skin.mesh.P.every((x: number) => Number.isFinite(x)),
        side,
      ).toBe(true);
      expect(Math.abs(c.parts.skin.mesh.bounds().min[1]), side).toBeLessThan(0.05 * c.height);
    }
  });
});

const list: { id: string; name: string }[] = JSON.parse(readFileSync(new URL('../recipes/criaturas/index.json', import.meta.url), 'utf8'));
describe('biblioteca', () => {
  test.each(list.map((x) => x.id))(
    'a receita %s roda sem aviso e tem capa',
    async (id) => {
      expect(existsSync(new URL(`../recipes/criaturas/${id}.webp`, import.meta.url))).toBe(true);
      const r = await execute(
        { code: readFileSync(new URL(`../recipes/criaturas/${id}.js`, import.meta.url), 'utf8'), params: {} },
        () => {},
      );
      expect(r.report.flatMap((p) => p.warn.map((w) => `${p.id}: ${w}`))).toEqual([]);
      expect(r.anims!.length).toBeGreaterThanOrEqual(BEAST_MOVES.length);
      expect(r.defs.length).toBeGreaterThan(20);
    },
    90000,
  );
  test('todo material da biblioteca tem amostra na paleta', () => {
    // folhagem e terreno só servem nas peças deles e não aparecem como bolinha
    const own = ['leaves', 'needles', 'frond', 'blades', 'flowers', 'land', 'water'];
    expect(LAYER_IDS.filter((id) => !own.includes(id) && !(swatches.ids as string[]).includes(id))).toEqual([]);
  });
});
