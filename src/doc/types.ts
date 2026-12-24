import type { V3 } from '../kernel/math.ts';
import type { MatSpec } from '../material/spec.ts';
import type { EnvState } from '../render/stage.ts';
import type { CamState } from '../render/camera.ts';

/** Peça da cena. A malha é citada pelo resumo do conteúdo, então cópias e refações idênticas não custam nada. */
export interface Obj {
  id: string; /** nulo = grupo que só organiza e move filhos */ mesh: string | null;
  /** material por grupo de faces; '*' vale para o resto */ mats: Record<string, MatSpec>;
  at: V3; /** graus, aplicados na ordem X, Y, Z */ rot: V3; scale: V3; parent: string | null;
  hidden?: boolean; locked?: boolean; /** matrizes 4×4 das cópias (resumo) */ inst?: string; /** pintura à mão (resumo) */ paint?: string;
  /** a malha veio de edição manual, não da receita */ hand?: boolean;
}
export type ParamValue = number | string | boolean;
export interface ParamDef { name: string; value: ParamValue; label: string; min?: number; max?: number; step?: number; options?: string[]; kind: 'number' | 'color' | 'text' | 'choice' | 'flag'; section?: string }
export interface Doc {
  v: 1; name: string; code: string; /** valores escolhidos pelo usuário */ params: Record<string, ParamValue>; defs: ParamDef[];
  /** resultado da última execução da receita */ base: Obj[];
  /** mudanças manuais por cima da receita */ over: Record<string, Partial<Obj> & { gone?: boolean }>;
  /** peças criadas à mão */ extra: Obj[];
  env: Partial<EnvState>; cam: Partial<CamState> | null; note?: string;
}
export const emptyDoc = (name = 'Sem título'): Doc => ({ v: 1, name, code: '', params: {}, defs: [], base: [], over: {}, extra: [], env: {}, cam: null });
/** cena efetiva: receita + mudanças manuais + peças extras */
export function resolve(d: Doc): Obj[] {
  const out: Obj[] = []; for (const b of d.base) { const o = d.over[b.id]; if (o?.gone) continue; out.push(o ? ({ ...b, ...o, id: b.id } as Obj) : b); }
  const ids = new Set(out.map((o) => o.id)); for (const e of d.extra) if (!ids.has(e.id)) { out.push(e); ids.add(e.id); } for (let i = 0; i < out.length; i++) if (out[i].parent && !ids.has(out[i].parent!)) out[i] = { ...out[i], parent: null }; return out;
}
/** troca propriedades de uma peça, guardando a mudança no lugar certo */
export function patch(d: Doc, id: string, p: Partial<Obj>): Doc { if (d.extra.some((e) => e.id === id)) return { ...d, extra: d.extra.map((e) => (e.id === id ? { ...e, ...p, id: e.id } : e)) }; if (!d.base.some((b) => b.id === id)) return d; const { id: _i, ...q } = p; return { ...d, over: { ...d.over, [id]: { ...d.over[id], ...q } } }; }
export function removeObj(d: Doc, ids: string[]): Doc { const all = resolve(d), kill = new Set(ids); let n = -1; while (n !== kill.size) { n = kill.size; for (const o of all) if (o.parent && kill.has(o.parent)) kill.add(o.id); } const over = { ...d.over }; for (const b of d.base) if (kill.has(b.id)) over[b.id] = { ...over[b.id], gone: true }; return { ...d, over, extra: d.extra.filter((e) => !kill.has(e.id)) }; }
export const uniqueId = (d: Doc, want: string): string => { const s = new Set([...d.base.map((b) => b.id), ...d.extra.map((e) => e.id)]); let n = want, i = 2; const root = want.replace(/ \d+$/, ''); while (s.has(n)) n = `${root} ${i++}`; return n; };
/** resumos de malhas e dados que o documento usa */
export function refs(d: Doc, out = new Set<string>()): Set<string> { const f = (o: any) => { if (o.mesh) out.add(o.mesh); if (o.inst) out.add(o.inst); if (o.paint) out.add(o.paint); }; d.base.forEach(f); d.extra.forEach(f); Object.values(d.over).forEach(f); return out; }
