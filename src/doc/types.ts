import type { V3 } from '../kernel/math.ts';
import type { MatSpec } from '../material/spec.ts';
import type { EnvState } from '../render/stage.ts';
import type { CamState } from '../render/camera.ts';
import type { Effect } from '../fx/engine.ts';
import type { Sound } from '../sound/engine.ts';
import type { Clip } from './anim.ts';
import { type Shelf, shelved } from './shelf.ts';

/** Peça da cena. A malha é citada pelo resumo do conteúdo, então cópias e refações idênticas não custam nada. */
export interface Obj {
  id: string;
  /** nulo = grupo que só organiza e move filhos */ mesh: string | null;
  /** material por grupo de faces; '*' vale para o resto */ mats: Record<string, MatSpec>;
  at: V3;
  /** graus, aplicados na ordem X, Y, Z */ rot: V3;
  scale: V3;
  parent: string | null;
  hidden?: boolean;
  locked?: boolean;
  /** matrizes 4×4 das cópias (resumo) */ inst?: string;
  /** pintura à mão (resumo) */ paint?: string;
  /** a malha veio de edição manual, não da receita */ hand?: boolean;
  /** malha que dobra com ossos: peças que são os ossos e, para cada um, a matriz 4×4 da malha para ele no repouso */
  skin?: { joints: string[]; bind: number[] };
  /** peça solta: no jogo continua como malha separada, que dá para esconder ou trocar */ loose?: boolean;
}
export type ParamValue = number | string | boolean;
export interface ParamDef {
  name: string;
  value: ParamValue;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  kind: 'number' | 'color' | 'text' | 'choice' | 'flag';
  section?: string;
}
export interface Doc {
  v: 1;
  name: string;
  code: string;
  /** valores escolhidos pelo usuário */ params: Record<string, ParamValue>;
  defs: ParamDef[];
  /** resultado da última execução da receita */ base: Obj[];
  /** mudanças manuais por cima da receita */ over: Record<string, Partial<Obj> & { gone?: boolean }>;
  /** peças criadas à mão */ extra: Obj[];
  env: Partial<EnvState>;
  cam: Partial<CamState> | null;
  /** animações prontas do modelo */ anims?: Clip[];
  /** efeitos de luz, fogo, fumaça e skin */ fx?: Shelf<Effect>;
  /** sons */ sons?: Shelf<Sound>;
  note?: string;
}
export const emptyDoc = (name = 'Sem título'): Doc => ({
  v: 1,
  name,
  code: '',
  params: {},
  defs: [],
  base: [],
  over: {},
  extra: [],
  env: {},
  cam: null,
});
/** cena efetiva: receita + mudanças manuais + peças extras */
export function resolve(d: Doc): Obj[] {
  const out: Obj[] = [];
  for (const b of d.base) {
    const o = d.over[b.id];
    if (o?.gone) continue;
    out.push(o ? ({ ...b, ...o, id: b.id } as Obj) : b);
  }
  const ids = new Set(out.map((o) => o.id));
  for (const e of d.extra)
    if (!ids.has(e.id)) {
      out.push(e);
      ids.add(e.id);
    }
  for (let i = 0; i < out.length; i++) if (out[i].parent && !ids.has(out[i].parent!)) out[i] = { ...out[i], parent: null };
  return out;
}
/** troca propriedades de uma peça, guardando a mudança no lugar certo */
export function patch(d: Doc, id: string, p: Partial<Obj>): Doc {
  if (d.extra.some((e) => e.id === id)) return { ...d, extra: d.extra.map((e) => (e.id === id ? { ...e, ...p, id: e.id } : e)) };
  if (!d.base.some((b) => b.id === id)) return d;
  const { id: _i, ...q } = p;
  return { ...d, over: { ...d.over, [id]: { ...d.over[id], ...q } } };
}
export function removeObj(d: Doc, ids: string[]): Doc {
  const all = resolve(d),
    kill = new Set(ids);
  let n = -1;
  while (n !== kill.size) {
    n = kill.size;
    for (const o of all) if (o.parent && kill.has(o.parent)) kill.add(o.id);
  }
  const over = { ...d.over };
  for (const b of d.base) if (kill.has(b.id)) over[b.id] = { ...over[b.id], gone: true };
  return { ...d, over, extra: d.extra.filter((e) => !kill.has(e.id)) };
}
export const uniqueId = (d: Doc, want: string): string => {
  const s = new Set([...d.base.map((b) => b.id), ...d.extra.map((e) => e.id)]);
  let n = want,
    i = 2;
  const root = want.replace(/ \d+$/, '');
  while (s.has(n)) n = `${root} ${i++}`;
  return n;
};
/** Tecido neutro do corpo de menores de 18 anos: o grupo "suit" nunca recebe pele. */
export const SUIT: MatSpec = {
  name: 'Roupa justa',
  layers: [{ id: 'fabric', p: { color: '#4a6b8a' } }],
  phys: { sheen: 0.4, sheenRoughness: 0.6 },
};
export function dress(groups: string[], mats: Record<string, MatSpec>): Record<string, MatSpec> {
  if (!groups.includes('suit')) return mats;
  const m = mats.suit;
  return m && !m.layers.some((l) => l.id === 'skin') ? mats : { ...mats, suit: SUIT };
}

/** imagens que um material cita */
export function matRefs(m: MatSpec | undefined, out: Set<string>) {
  for (const l of m?.layers ?? []) {
    for (const v of Object.values(l.tex ?? {})) if (typeof v === 'string') out.add(v);
    if (l.decal?.image && !l.decal.image.startsWith('data:')) out.add(l.decal.image);
  }
}
/** resumos de malhas, imagens e dados que o documento usa */
export function refs(d: Doc, out = new Set<string>()): Set<string> {
  const f = (o: Partial<Obj>) => {
    for (const k of [o.mesh, o.inst, o.paint]) if (k) out.add(k);
    for (const m of Object.values(o.mats ?? {})) matRefs(m, out);
  };
  d.base.forEach(f);
  d.extra.forEach(f);
  Object.values(d.over).forEach(f);
  // gravações trazidas para os sons
  for (const x of [...(d.sons?.base ?? []), ...(d.sons?.own ?? [])]) for (const l of x.camadas) if (l.dados) out.add(l.dados);
  return out;
}
export const effectsOf = (d: Doc): Effect[] => shelved(d.fx);
export const soundsOf = (d: Doc): Sound[] => shelved(d.sons);
