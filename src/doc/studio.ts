import { batch, computed, signal } from '@preact/signals';
import type { V3 } from '../kernel/math.ts';
import type { MatSpec } from '../material/spec.ts';
import type { Report } from '../runtime/api.ts';
import { type RecipeError, Runtime } from '../runtime/client.ts';
import { type Packed, digest } from '../runtime/pack.ts';
import { ENV0, type EnvState } from '../render/stage.ts';
import type { View } from '../render/view.ts';
import { type Doc, type Obj, type ParamValue, emptyDoc, patch, refs, removeObj, resolve, uniqueId } from './types.ts';
import { type Card, type PaintData, dropLocal, fromFile, listLocal, loadLocal, saveLocal, toFile } from './file.ts';

export interface RunInfo { ok: boolean; error?: string; line?: number; logs: string[]; report: Report[]; ms: number }
const sameV = (a: any, b: any) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Estado e ações do estúdio. A interface e o Claude usam exatamente as mesmas funções. */
export class Studio {
  doc = signal<Doc>(emptyDoc()); id = signal(''); sel = signal<string[]>([]); busy = signal<string | null>(null); error = signal<{ message: string; line: number } | null>(null); logs = signal<string[]>([]); report = signal<Report[]>([]); saved = signal<'sim' | 'salvando' | 'nao' | 'off'>('sim'); status = signal({ cooking: 0, baking: null as [number, number] | null, samples: 0, errors: [] as string[] }); toast = signal<{ text: string; kind: 'ok' | 'erro'; n: number } | null>(null); cards = signal<Card[]>([]);
  objs = computed(() => resolve(this.doc.value)); env = computed<EnvState>(() => ({ ...ENV0, ...this.doc.value.env })); canUndo = signal(false); canRedo = signal(false);
  data = new Map<string, Packed | Float32Array | PaintData>(); rt: Runtime; view: View | null = null; private past: { d: Doc; tag: string; t: number }[] = []; private future: Doc[] = []; private saveT: any = 0; private paramT: any = 0; private again = false; private syncing: Promise<void> = Promise.resolve();
  constructor(o: { human: string; pool?: number }) { this.rt = new Runtime(o); }
  get bank() { return { meshes: this.data as Map<string, Packed>, blobs: this.data as Map<string, Float32Array>, paints: this.data as Map<string, PaintData> }; }
  say(text: string, kind: 'ok' | 'erro' = 'ok') { this.toast.value = { text, kind, n: (this.toast.value?.n ?? 0) + 1 }; }
  mesh(id: string): Packed | null { const o = this.objs.value.find((q) => q.id === id); return o?.mesh ? ((this.data.get(o.mesh) as Packed) ?? null) : null; }

  /* ---------- histórico ---------- */
  /** grava um novo estado. tag igual em sequência rápida junta tudo num só passo de desfazer */
  commit(d: Doc, tag = '') { const c = this.doc.value; if (d === c) return; const l = this.past[this.past.length - 1], now = Date.now(); if (!(tag && l && l.tag === tag && now - l.t < 1200)) this.past.push({ d: c, tag, t: now }); else l.t = now; if (this.past.length > 80) this.past.shift(); this.future = []; this.set(d); }
  private set(d: Doc) { batch(() => { this.doc.value = d; const ids = new Set(this.objs.value.map((o) => o.id)); if (this.sel.value.some((i) => !ids.has(i))) this.sel.value = this.sel.value.filter((i) => ids.has(i)); this.canUndo.value = this.past.length > 0; this.canRedo.value = this.future.length > 0; }); this.refresh(); this.autosave(); }
  undo() { const p = this.past.pop(); if (!p) return false; this.future.push(this.doc.value); this.set(p.d); return true; }
  redo() { const n = this.future.pop(); if (!n) return false; this.past.push({ d: this.doc.value, tag: '', t: 0 }); this.set(n); return true; }
  /** leva o documento para a janela 3D */
  refresh(): Promise<void> { const v = this.view; if (!v) return Promise.resolve(); v.setEnv(this.env.value); return (this.syncing = v.sync(this.objs.value, this.bank)); }
  /** espera as texturas finais */
  settle() { return this.syncing.catch(() => { }); }
  private autosave() { if (!this.id.value) return; this.saved.value = 'nao'; clearTimeout(this.saveT); this.saveT = setTimeout(() => void this.save(), 1200); }
  async save(thumb?: string) { clearTimeout(this.saveT); if (!this.id.value) this.id.value = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); this.saved.value = 'salvando'; try { const ok = await saveLocal(this.id.value, this.doc.value, this.data, thumb); this.saved.value = ok ? 'sim' : 'off'; } catch { this.saved.value = 'off'; } this.gc(); }
  /** libera malhas que nem o documento nem o histórico usam */
  private gc() { if (this.data.size < 400) return; const k = refs(this.doc.value); this.past.forEach((p) => refs(p.d, k)); this.future.forEach((d) => refs(d, k)); for (const q of this.data.keys()) if (!k.has(q)) this.data.delete(q); this.rt.prune(k); }

  /* ---------- projetos ---------- */
  reset(d: Doc, id = '') { batch(() => { this.past = []; this.future = []; this.id.value = id; this.sel.value = []; this.error.value = null; this.logs.value = []; this.report.value = []; this.canUndo.value = this.canRedo.value = false; this.doc.value = d; }); }
  async create(name = 'Sem título') { this.reset(emptyDoc(name)); await this.refresh(); }
  async openLocal(id: string) { const r = await loadLocal(id); if (!r) throw new Error('Projeto não encontrado neste navegador.'); for (const [k, v] of r.data) this.data.set(k, v); this.reset(r.doc, id); const p = this.refresh(); this.frame(true); await p; this.frame(true); }
  async openFile(u: Uint8Array) { const { doc, data } = fromFile(u); for (const [k, v] of data) this.data.set(k, v); this.reset(doc); const p = this.refresh(); await p; this.frame(true); void this.save(); }
  file() { return toFile(this.doc.value, this.data); }
  async list() { try { this.cards.value = await listLocal(); } catch { this.cards.value = []; } return this.cards.value; }
  async drop(id: string) { await dropLocal(id); if (this.id.value === id) this.id.value = ''; await this.list(); }

  /* ---------- receita ---------- */
  /** roda a receita inteira e troca a parte da cena que vem dela */
  async run(code = this.doc.value.code, params = this.doc.value.params, o: { check?: boolean; keepCam?: boolean; name?: string; tag?: string; signal?: AbortSignal; fresh?: boolean; timeout?: number } = {}): Promise<RunInfo> {
    this.busy.value = 'Preparando'; this.error.value = null; const old = this.doc.value; try {
      const r = await this.rt.run({ code, params, check: o.check !== false }, { say: (s) => { if (this.busy.value !== null) this.busy.value = s; }, signal: o.signal, timeout: o.timeout }); for (const k in r.meshes) this.data.set(k, r.meshes[k]); for (const k in r.blobs) this.data.set(k, r.blobs[k]); const names = new Set(r.defs.map((d) => d.name)), keep: Record<string, ParamValue> = {}; for (const k in params) if (names.has(k)) keep[k] = params[k];
      const cur = this.doc.value, base = r.objs.map((b) => { const q = old.base.find((z) => z.id === b.id); return q && sameV(q, b) ? q : b; }), d: Doc = { ...cur, code, params: keep, defs: r.defs, base, over: o.fresh ? {} : cur.over, extra: o.fresh ? [] : cur.extra, env: { ...(o.fresh ? {} : cur.env), ...r.env }, cam: r.cam, name: o.name ?? cur.name }; batch(() => { this.logs.value = r.logs; if (o.check !== false) this.report.value = r.report; this.commit(d, o.tag); this.busy.value = null; }); if (!o.keepCam) { this.frame(true); void this.settle().then(() => { if (this.doc.value === d) this.frame(false); }); } return { ok: true, logs: r.logs, report: r.report, ms: r.ms };
    } catch (e: any) { const x = e as RecipeError; if (!this.rt.running) this.busy.value = null; if (x.name === 'AbortError' && /Nova execução/.test(x.message)) return { ok: false, error: x.message, logs: [], report: [], ms: 0 }; this.error.value = { message: x.message, line: x.line ?? 0 }; return { ok: false, error: x.message, line: x.line, logs: [], report: [], ms: 0 }; }
  }
  /** muda um controle da receita e refaz em seguida */
  setParam(name: string, v: ParamValue) { const d = this.doc.value; this.doc.value = { ...d, params: { ...d.params, [name]: v } }; clearTimeout(this.paramT); this.paramT = setTimeout(() => void this.flushParams(name), 140); }
  private async flushParams(name: string) { if (this.rt.running) { this.again = true; return; } do { this.again = false; await this.run(this.doc.value.code, this.doc.value.params, { check: false, keepCam: true, tag: 'param:' + name }); } while (this.again); }
  resetParams() { const d = this.doc.value; this.doc.value = { ...d, params: {} }; return this.run(d.code, {}, { keepCam: true }); }
  /** roda um trecho sobre a cena atual; as mudanças ficam como edição manual */
  async edit(code: string, o: { check?: boolean; signal?: AbortSignal; label?: string } = {}): Promise<RunInfo> {
    this.busy.value = o.label ?? 'Editando'; this.error.value = null; try {
      const cur = this.doc.value, objs = resolve(cur), meshes: Record<string, Packed> = {}, blobs: Record<string, Float32Array> = {}; for (const b of objs) { if (b.mesh && this.data.has(b.mesh)) meshes[b.mesh] = this.data.get(b.mesh) as Packed; if (b.inst && this.data.has(b.inst)) blobs[b.inst] = this.data.get(b.inst) as Float32Array; }
      const r = await this.rt.run({ code, params: cur.params, check: !!o.check, edit: { objs, meshes, blobs } }, { signal: o.signal, say: (s) => { if (this.busy.value !== null) this.busy.value = s; } }); for (const k in r.meshes) this.data.set(k, r.meshes[k]); for (const k in r.blobs) this.data.set(k, r.blobs[k]);
      const byBase = new Map(cur.base.map((b) => [b.id, b])), over: Doc['over'] = {}, extra: Obj[] = [], seen = new Set<string>(); for (const n of r.objs) { seen.add(n.id); const b = byBase.get(n.id); if (!b) { extra.push(n.mesh && !cur.extra.some((e) => e.id === n.id && e.mesh === n.mesh) ? { ...n, hand: true } : n); continue; } const c: any = {}; for (const k of ['mesh', 'mats', 'at', 'rot', 'scale', 'parent', 'inst', 'paint'] as const) if (!sameV(n[k], b[k])) c[k] = n[k]; if (!!n.hidden !== !!b.hidden) c.hidden = !!n.hidden; if (c.mesh) c.hand = true; if (Object.keys(c).length) over[n.id] = c; } for (const b of cur.base) if (!seen.has(b.id)) over[b.id] = { gone: true };
      batch(() => { this.logs.value = r.logs; if (o.check) this.report.value = r.report; this.commit({ ...cur, over, extra, env: { ...cur.env, ...r.env } }); this.busy.value = null; }); return { ok: true, logs: r.logs, report: r.report, ms: r.ms };
    } catch (e: any) { this.busy.value = null; if (e.name !== 'AbortError') this.error.value = { message: e.message, line: e.line ?? 0 }; return { ok: false, error: e.message, line: e.line, logs: [], report: [], ms: 0 }; }
  }
  stop() { this.rt.stop(); this.busy.value = null; }

  /* ---------- peças ---------- */
  patch(id: string, p: Partial<Obj>, tag = '') { this.commit(patch(this.doc.value, id, p), tag && tag + ':' + id); }
  setMat(id: string, group: string, m: MatSpec, tag = 'mat') { const o = this.objs.value.find((q) => q.id === id); if (o) this.patch(id, { mats: { ...o.mats, [group]: m } }, tag); }
  setEnv(e: Partial<EnvState>, tag = 'env') { const d = this.doc.value; this.commit({ ...d, env: { ...d.env, ...e } }, tag); }
  remove(ids = this.sel.value) { if (ids.length) this.commit(removeObj(this.doc.value, ids)); }
  duplicate(ids = this.sel.value) { let d = this.doc.value; const nw: string[] = []; for (const i of ids) { const o = resolve(d).find((q) => q.id === i); if (!o) continue; const id = uniqueId(d, i), s = this.view?.stage.radius ?? 1; d = { ...d, extra: [...d.extra, { ...o, id, at: [o.at[0] + s * 0.12, o.at[1], o.at[2]] as V3 }] }; nw.push(id); } if (nw.length) { this.commit(d); this.sel.value = nw; } }
  rename(id: string, name: string) { const d = this.doc.value; name = name.trim(); if (!name || name === id) return; const n = uniqueId(d, name), o = this.objs.value.find((q) => q.id === id); if (!o) return; const fix = (x: Obj) => (x.parent === id ? { ...x, parent: n } : x); if (d.extra.some((e) => e.id === id)) { const over = { ...d.over }; for (const b of d.base) if ((over[b.id]?.parent ?? b.parent) === id) over[b.id] = { ...over[b.id], parent: n }; this.commit({ ...d, over, extra: d.extra.map((e) => fix(e.id === id ? { ...e, id: n } : e)) }); } else this.commit({ ...removeObj({ ...d, over: { ...d.over, ...Object.fromEntries(d.base.filter((b) => (d.over[b.id]?.parent ?? b.parent) === id).map((b) => [b.id, { ...d.over[b.id], parent: n }])) } }, [id]), extra: [...d.extra.map(fix), { ...o, id: n }] }); this.sel.value = [n]; }
  /** desfaz só as mudanças manuais de uma peça da receita */
  restore(id: string) { const d = this.doc.value; if (!d.over[id]) return; const over = { ...d.over }; delete over[id]; this.commit({ ...d, over }); }
  put(id: string, mesh: Packed, mid: string, extra: Partial<Obj> = {}, tag = '') { this.data.set(mid, mesh); this.patch(id, { mesh: mid, hand: true, ...extra }, tag); }
  addObj(o: Partial<Obj> & { id: string }) { const d = this.doc.value, id = uniqueId(d, o.id), b: Obj = { mesh: null, mats: {}, at: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], parent: null, ...o, id }; this.commit({ ...d, extra: [...d.extra, b] }); this.sel.value = [id]; return id; }
  putPaint(id: string, p: PaintData) { const k = 'p' + digest([p.color, p.surf, p.res]); this.data.set(k, p); this.patch(id, { paint: k }); }

  /* ---------- câmera ---------- */
  /** enquadra segundo a câmera da receita (ou a cena toda) */
  frame(now = false) { const v = this.view; if (!v) return; const { fit, ...c } = (this.doc.value.cam ?? {}) as any; v.focus(undefined, { az: 32, el: 16, fov: 30, blur: 0, focus: undefined, ...c, fit, now }); }
}
