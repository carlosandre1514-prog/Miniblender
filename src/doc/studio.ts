import { batch, computed, signal } from '@preact/signals';
import type { V3 } from '../kernel/math.ts';
import { type Clip, poseAt } from './anim.ts';
import type { MatSpec } from '../material/spec.ts';
import type { Report } from '../runtime/api.ts';
import { type RecipeError, Runtime } from '../runtime/client.ts';
import { type Packed, digest } from '../runtime/pack.ts';
import { ENV0, type EnvState } from '../render/stage.ts';
import type { View } from '../render/view.ts';
import { paintTextures } from '../render/paint.ts';
import { type Doc, type Obj, type ParamValue, emptyDoc, patch, refs, removeObj, resolve, uniqueId } from './types.ts';
import {
  type Card,
  type ImageItem,
  type Item,
  type PaintData,
  dropLocal,
  fromFile,
  listLocal,
  loadLocal,
  saveLocal,
  toFile,
} from './file.ts';

export interface RunInfo {
  ok: boolean;
  error?: string;
  line?: number;
  logs: string[];
  report: Report[];
  ms: number;
}
export interface RunOpts {
  /** confere peças soltas (padrão: sim) */ check?: boolean;
  keepCam?: boolean;
  name?: string;
  tag?: string;
  signal?: AbortSignal;
  timeout?: number;
  /** descarta edições manuais anteriores */ fresh?: boolean;
  /** não conta como edição: abrir um exemplo não cria um projeto novo */ quiet?: boolean;
}
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const fail = (error: string, line?: number): RunInfo => ({ ok: false, error, line, logs: [], report: [], ms: 0 });
const LAST = 'argila.ultimo';
const merge = (a: Clip[] | undefined, b: Clip[]) => (b.length ? [...(a ?? []).filter((q) => !b.some((z) => z.name === q.name)), ...b] : a);
/** animação aberta na janela */
export interface Playing {
  name: string;
  t: number;
  on: boolean;
  speed: number;
}

/** Estado e ações do estúdio. A interface e o Claude usam exatamente as mesmas funções. */
export class Studio {
  doc = signal<Doc>(emptyDoc());
  id = signal('');
  sel = signal<string[]>([]);
  busy = signal<string | null>(null);
  error = signal<{ message: string; line: number } | null>(null);
  logs = signal<string[]>([]);
  report = signal<Report[]>([]);
  saved = signal<'sim' | 'salvando' | 'nao' | 'off'>('sim');
  status = signal({ cooking: 0, baking: null as [number, number] | null, samples: 0, errors: [] as string[] });
  toast = signal<{ text: string; kind: 'ok' | 'erro'; n: number } | null>(null);
  cards = signal<Card[]>([]);
  /** imagens que a pessoa deu como referência, para comparar com o render */
  refs = signal<{ name: string; blob: Blob }[]>([]);
  /** quando o projeto inicial terminou de abrir */
  ready: Promise<unknown> = Promise.resolve();
  /** último código executado, com ou sem sucesso */
  tried = '';
  objs = computed(() => resolve(this.doc.value));
  env = computed<EnvState>(() => ({ ...ENV0, ...this.doc.value.env }));
  /** animações cujas peças ainda existem na cena */
  anims = computed<Clip[]>(() => {
    const ids = new Set(this.objs.value.map((o) => o.id));
    return (this.doc.value.anims ?? []).filter((c) => Object.keys(c.tracks).some((k) => ids.has(k)));
  });
  playing = signal<Playing | null>(null);
  canUndo = signal(false);
  canRedo = signal(false);
  /** malhas, cópias, pinturas e imagens, por resumo do conteúdo */
  data = new Map<string, Item>();
  rt: Runtime;
  view: View | null = null;
  /** guarda no navegador e mantém miniaturas */
  keep: boolean;
  private past: { d: Doc; tag: string; t: number }[] = [];
  private future: Doc[] = [];
  private saveT = 0;
  private paramT = 0;
  private thumbT = 0;
  private again = false;
  private syncing: Promise<void> = Promise.resolve();

  constructor(o: { human: string; pool?: number; rt?: Runtime; keep?: boolean }) {
    this.rt = o.rt ?? new Runtime(o);
    this.keep = o.keep ?? true;
  }
  /** liga a janela 3D e os dados do projeto que ela precisa abrir */
  connect(v: View) {
    this.view = v;
    v.assets.baker.image = (id) => this.image(id);
    v.assets.paint = async (k) => {
      const p = this.data.get(k) as PaintData | undefined;
      return p && paintTextures(p);
    };
    v.onStatus = (s) => (this.status.value = s);
  }
  get bank() {
    return { meshes: this.data as Map<string, Packed>, blobs: this.data as Map<string, Float32Array> };
  }
  say(text: string, kind: 'ok' | 'erro' = 'ok') {
    this.toast.value = { text, kind, n: (this.toast.value?.n ?? 0) + 1 };
  }
  mesh(id: string): Packed | null {
    const o = this.objs.value.find((q) => q.id === id);
    return o?.mesh ? ((this.data.get(o.mesh) as Packed) ?? null) : null;
  }
  /** imagem guardada no projeto (pelo resumo) ou endereço data: */
  async image(id: string): Promise<ImageBitmap> {
    const d = this.data.get(id) as ImageItem | undefined;
    if (d?.kind === 'image')
      return createImageBitmap(new Blob([d.data as BlobPart], { type: d.type }), {
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none',
      });
    if (!id.startsWith('data:')) throw new Error(`A imagem "${id.slice(0, 40)}" não está no projeto.`);
    const i = new Image();
    i.src = id;
    await i.decode();
    return createImageBitmap(i);
  }
  /** guarda uma imagem no projeto e devolve o resumo que os materiais usam */
  async addImage(b: Blob): Promise<string> {
    const data = new Uint8Array(await b.arrayBuffer()),
      id = 't' + digest([data]);
    this.data.set(id, { kind: 'image', type: b.type || 'image/png', data });
    return id;
  }

  /* ---------- histórico ---------- */
  /** grava um novo estado. tag igual em sequência rápida junta tudo num só passo de desfazer */
  commit(d: Doc, tag = '', quiet = false) {
    const c = this.doc.value;
    if (d === c) return;
    const l = this.past[this.past.length - 1],
      now = Date.now();
    if (tag && l && l.tag === tag && now - l.t < 1200) l.t = now;
    else this.past.push({ d: c, tag, t: now });
    if (this.past.length > 80) this.past.shift();
    this.future = [];
    if (!quiet && this.keep && !this.id.value) this.id.value = newId();
    this.set(d);
  }
  private set(d: Doc) {
    batch(() => {
      this.doc.value = d;
      const ids = new Set(this.objs.value.map((o) => o.id));
      if (this.sel.value.some((i) => !ids.has(i))) this.sel.value = this.sel.value.filter((i) => ids.has(i));
      if (this.playing.value && !this.anims.value.some((c) => c.name === this.playing.value!.name)) this.rest();
      this.canUndo.value = this.past.length > 0;
      this.canRedo.value = this.future.length > 0;
    });
    void this.refresh();
    this.autosave();
  }
  undo() {
    const p = this.past.pop();
    if (!p) return false;
    this.future.push(this.doc.value);
    this.set(p.d);
    return true;
  }
  redo() {
    const n = this.future.pop();
    if (!n) return false;
    this.past.push({ d: this.doc.value, tag: '', t: 0 });
    this.set(n);
    return true;
  }
  /** leva o documento para a janela 3D */
  refresh(): Promise<void> {
    const v = this.view;
    if (!v) return Promise.resolve();
    v.setEnv(this.env.value);
    return (this.syncing = v.sync(this.objs.value, this.bank));
  }
  /** espera as texturas finais */
  settle() {
    return this.syncing.then(() => this.view?.finish()).catch(() => {});
  }

  /* ---------- gravação ---------- */
  private autosave() {
    if (!this.keep || !this.id.value) return;
    this.saved.value = 'nao';
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => void this.save(), 1200) as any;
  }
  async save(thumb?: string) {
    if (!this.keep) return;
    clearTimeout(this.saveT);
    if (!this.id.value) this.id.value = newId();
    const id = this.id.value;
    this.saved.value = 'salvando';
    try {
      this.saved.value = (await saveLocal(id, this.doc.value, this.data, thumb)) ? 'sim' : 'off';
    } catch {
      this.saved.value = 'off';
    }
    try {
      localStorage.setItem(LAST, id);
    } catch {
      /* sem armazenamento */
    }
    this.gc();
    if (!thumb) {
      clearTimeout(this.thumbT);
      this.thumbT = setTimeout(() => void this.snap(id), 5000) as any;
    }
  }
  /** miniatura do projeto, tirada quando tudo está parado */
  private async snap(id: string) {
    const v = this.view;
    if (!v || this.id.value !== id || !this.objs.value.length || document.hidden) return;
    if (this.busy.value !== null || this.status.value.baking || this.status.value.cooking) {
      this.thumbT = setTimeout(() => void this.snap(id), 5000) as any;
      return;
    }
    try {
      const w = 288,
        h = 216,
        [im] = await v.shots([this.angle()], { w, h, samples: 10 });
      if (this.id.value !== id) return;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d')!.putImageData(im, 0, 0);
      await saveLocal(id, this.doc.value, this.data, c.toDataURL('image/webp', 0.85));
    } catch {
      /* a miniatura é só um extra */
    }
  }
  /** ângulo da câmera que a receita escolheu */
  angle(): { az: number; el: number; fov?: number } {
    const c = this.doc.value.cam;
    return { az: c?.az ?? 32, el: c?.el ?? 16, fov: c?.fov };
  }
  static last(): string {
    try {
      return localStorage.getItem(LAST) ?? '';
    } catch {
      return '';
    }
  }
  /** libera malhas que nem o documento nem o histórico usam */
  private gc() {
    if (this.data.size < 400) return;
    const k = refs(this.doc.value);
    this.past.forEach((p) => refs(p.d, k));
    this.future.forEach((d) => refs(d, k));
    for (const q of this.data.keys()) if (!k.has(q)) this.data.delete(q);
    this.rt.prune(k);
  }

  /* ---------- projetos ---------- */
  reset(d: Doc, id = '') {
    batch(() => {
      this.past = [];
      this.future = [];
      this.id.value = id;
      this.sel.value = [];
      this.error.value = null;
      this.logs.value = [];
      this.report.value = [];
      this.canUndo.value = this.canRedo.value = false;
      this.doc.value = d;
      this.saved.value = 'sim';
    });
  }
  async create(name = 'Sem título') {
    this.reset(emptyDoc(name));
    await this.refresh();
  }
  async openLocal(id: string) {
    const r = await loadLocal(id);
    if (!r) throw new Error('Projeto não encontrado neste navegador.');
    for (const [k, v] of r.data) this.data.set(k, v);
    this.reset(r.doc, id);
    try {
      localStorage.setItem(LAST, id);
    } catch {
      /* sem armazenamento */
    }
    const p = this.refresh();
    this.frame(true);
    await p;
  }
  async openFile(u: Uint8Array) {
    const { doc, data } = fromFile(u);
    for (const [k, v] of data) this.data.set(k, v);
    this.reset(doc, this.keep ? newId() : '');
    const p = this.refresh();
    this.frame(true);
    void this.save();
    await p;
  }
  file() {
    return toFile(this.doc.value, this.data);
  }
  async list() {
    try {
      this.cards.value = await listLocal();
    } catch {
      this.cards.value = [];
    }
    return this.cards.value;
  }
  async drop(id: string) {
    await dropLocal(id);
    if (this.id.value === id) this.id.value = '';
    await this.list();
  }

  /* ---------- receita ---------- */
  private take(r: { meshes: Record<string, Packed>; blobs: Record<string, Float32Array> }) {
    for (const k in r.meshes) this.data.set(k, r.meshes[k]);
    for (const k in r.blobs) this.data.set(k, r.blobs[k]);
  }
  private hear = (s: string) => {
    if (this.busy.value !== null) this.busy.value = s;
  };
  /** roda a receita inteira e troca a parte da cena que vem dela */
  async run(code = this.doc.value.code, params = this.doc.value.params, o: RunOpts = {}): Promise<RunInfo> {
    const check = o.check !== false,
      old = this.doc.value;
    this.tried = code;
    this.busy.value = 'Preparando';
    this.error.value = null;
    try {
      const r = await this.rt.run({ code, params, check }, { say: this.hear, signal: o.signal, timeout: o.timeout });
      this.take(r);
      const names = new Set(r.defs.map((d) => d.name)),
        kept: Record<string, ParamValue> = {};
      for (const k in params) if (names.has(k)) kept[k] = params[k];
      const cur = this.doc.value,
        base = r.objs.map((b) => {
          const q = old.base.find((z) => z.id === b.id);
          return q && same(q, b) ? q : b;
        });
      const d: Doc = {
        ...cur,
        code,
        params: kept,
        defs: r.defs,
        base,
        over: o.fresh ? {} : cur.over,
        extra: o.fresh ? [] : cur.extra,
        env: { ...(o.fresh ? {} : cur.env), ...r.env },
        cam: r.cam,
        anims: r.anims.length ? r.anims : undefined,
        name: o.name ?? cur.name,
      };
      batch(() => {
        this.logs.value = r.logs;
        if (check) this.report.value = r.report;
        this.commit(d, o.tag, o.quiet);
        this.busy.value = null;
      });
      if (!o.keepCam) this.frame(true);
      return { ok: true, logs: r.logs, report: r.report, ms: r.ms };
    } catch (e) {
      const x = e as RecipeError;
      if (!this.rt.running) this.busy.value = null;
      if (x.name !== 'AbortError') this.error.value = { message: x.message, line: x.line ?? 0 };
      return fail(x.message, x.line);
    }
  }
  /** muda um controle da receita e refaz em seguida */
  setParam(name: string, v: ParamValue) {
    const d = this.doc.value;
    this.doc.value = { ...d, params: { ...d.params, [name]: v } };
    clearTimeout(this.paramT);
    this.paramT = setTimeout(() => void this.flushParams(name), 140) as any;
  }
  private async flushParams(name: string) {
    if (this.rt.running) {
      this.again = true;
      return;
    }
    do {
      this.again = false;
      await this.run(this.doc.value.code, this.doc.value.params, { check: false, keepCam: true, tag: 'param:' + name });
    } while (this.again);
  }
  resetParams() {
    const d = this.doc.value;
    this.doc.value = { ...d, params: {} };
    return this.run(d.code, {}, { keepCam: true });
  }
  /** roda um trecho sobre a cena atual; as mudanças ficam como edição manual */
  async edit(code: string, o: { check?: boolean; signal?: AbortSignal; label?: string } = {}): Promise<RunInfo> {
    this.tried = code;
    this.busy.value = o.label ?? 'Editando';
    this.error.value = null;
    try {
      const cur = this.doc.value,
        objs = resolve(cur),
        meshes: Record<string, Packed> = {},
        blobs: Record<string, Float32Array> = {};
      for (const b of objs) {
        if (b.mesh && this.data.has(b.mesh)) meshes[b.mesh] = this.data.get(b.mesh) as Packed;
        if (b.inst && this.data.has(b.inst)) blobs[b.inst] = this.data.get(b.inst) as Float32Array;
      }
      const r = await this.rt.run(
        { code, params: cur.params, check: !!o.check, edit: { objs, meshes, blobs } },
        { signal: o.signal, say: this.hear },
      );
      this.take(r);
      // a pintura à mão vive na abertura da malha: se a malha foi refeita, ela não cabe mais
      const lost: string[] = [];
      for (const n of r.objs) {
        if (!n.paint || !n.mesh || objs.find((q) => q.id === n.id)?.mesh === n.mesh) continue;
        if ((this.data.get(n.mesh) as Packed)?.uvKeep) continue;
        delete n.paint;
        lost.push(n.id);
      }
      if (lost.length) this.say(`A malha de ${lost.join(', ')} mudou e a pintura à mão saiu. Desfaça para ter de volta.`);
      const byBase = new Map(cur.base.map((b) => [b.id, b])),
        over: Doc['over'] = {},
        extra: Obj[] = [],
        seen = new Set<string>();
      for (const n of r.objs) {
        seen.add(n.id);
        const b = byBase.get(n.id);
        if (!b) {
          extra.push(n.mesh && !cur.extra.some((e) => e.id === n.id && e.mesh === n.mesh) ? { ...n, hand: true } : n);
          continue;
        }
        const c: Partial<Obj> = {};
        for (const k of ['mesh', 'mats', 'at', 'rot', 'scale', 'parent', 'inst', 'paint'] as const)
          if (!same(n[k], b[k])) (c as any)[k] = n[k];
        if (!!n.hidden !== !!b.hidden) c.hidden = !!n.hidden;
        if (c.mesh) c.hand = true;
        if (Object.keys(c).length) over[n.id] = c;
      }
      for (const b of cur.base) if (!seen.has(b.id)) over[b.id] = { gone: true };
      batch(() => {
        this.logs.value = r.logs;
        if (o.check) this.report.value = r.report;
        this.commit({
          ...cur,
          over,
          extra,
          env: { ...cur.env, ...r.env },
          cam: r.cam ? { ...cur.cam, ...r.cam } : cur.cam,
          anims: merge(cur.anims, r.anims),
        });
        this.busy.value = null;
      });
      if (r.cam || !objs.some((q) => q.mesh)) this.frame(true);
      return { ok: true, logs: r.logs, report: r.report, ms: r.ms };
    } catch (e) {
      const x = e as RecipeError;
      this.busy.value = null;
      if (x.name !== 'AbortError') this.error.value = { message: x.message, line: x.line ?? 0 };
      return fail(x.message, x.line);
    }
  }
  /* ---------- animação ---------- */
  private raf = 0;
  /** toca uma animação do começo (ou de onde parou, se for a mesma) */
  play(name: string, o: { from?: number; speed?: number } = {}) {
    const c = this.anims.value.find((q) => q.name === name);
    if (!c) return;
    const p = this.playing.value,
      keep = p?.name === name && p.t < c.seconds - 1e-3 ? p.t : 0;
    this.playing.value = { name, t: o.from ?? keep, on: true, speed: o.speed ?? p?.speed ?? 1 };
    if (typeof requestAnimationFrame === 'undefined') return;
    cancelAnimationFrame(this.raf);
    let last = performance.now();
    const step = (now: number) => {
      const q = this.playing.value,
        k = this.anims.value.find((z) => z.name === q?.name);
      if (!q || !q.on || !k) return;
      let t = q.t + (Math.min(100, now - last) / 1000) * q.speed;
      last = now;
      const end = !k.loop && t >= k.seconds;
      if (k.loop) t %= k.seconds;
      this.seek(end ? k.seconds : t, !end);
      if (!end) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  /** vai para um instante da animação aberta */
  seek(t: number, on = false) {
    const p = this.playing.value,
      c = this.anims.value.find((q) => q.name === p?.name);
    if (!p || !c) return;
    this.playing.value = { ...p, t: Math.min(Math.max(0, t), c.seconds), on };
    this.view?.setPose(poseAt(c, this.playing.value.t));
  }
  /** fecha a animação e devolve as peças ao repouso */
  rest() {
    cancelAnimationFrame(this.raf);
    this.playing.value = null;
    this.view?.setPose(null);
  }
  stop() {
    this.rt.stop();
    this.busy.value = null;
  }

  /* ---------- peças ---------- */
  patch(id: string, p: Partial<Obj>, tag = '') {
    this.commit(patch(this.doc.value, id, p), tag && tag + ':' + id);
  }
  setMat(id: string, group: string, m: MatSpec, tag = 'mat') {
    const o = this.objs.value.find((q) => q.id === id);
    if (o) this.patch(id, { mats: { ...o.mats, [group]: m } }, tag);
  }
  setEnv(e: Partial<EnvState>, tag = 'env') {
    const d = this.doc.value;
    this.commit({ ...d, env: { ...d.env, ...e } }, tag);
  }
  remove(ids = this.sel.value) {
    if (ids.length) this.commit(removeObj(this.doc.value, ids));
  }
  duplicate(ids = this.sel.value) {
    let d = this.doc.value;
    const made: string[] = [],
      step = (this.view?.stage.radius ?? 1) * 0.12;
    for (const i of ids) {
      const o = resolve(d).find((q) => q.id === i);
      if (!o) continue;
      const id = uniqueId(d, i);
      d = { ...d, extra: [...d.extra, { ...o, id, at: [o.at[0] + step, o.at[1], o.at[2]] as V3 }] };
      made.push(id);
    }
    if (made.length) {
      this.commit(d);
      this.sel.value = made;
    }
  }
  rename(id: string, name: string) {
    const d = this.doc.value;
    name = name.trim();
    if (!name || name === id) return;
    const n = uniqueId(d, name),
      o = this.objs.value.find((q) => q.id === id);
    if (!o) return;
    const over = { ...d.over },
      bone = (s: Obj['skin']) => s && { ...s, joints: s.joints.map((j) => (j === id ? n : j)) },
      fix = (x: Obj) => {
        const y = x.parent === id ? { ...x, parent: n } : x;
        return y.skin?.joints.includes(id) ? { ...y, skin: bone(y.skin) } : y;
      };
    for (const b of d.base) {
      if ((over[b.id]?.parent ?? b.parent) === id) over[b.id] = { ...over[b.id], parent: n };
      const s = over[b.id]?.skin ?? b.skin;
      if (s?.joints.includes(id)) over[b.id] = { ...over[b.id], skin: bone(s) };
    }
    if (d.extra.some((e) => e.id === id)) this.commit({ ...d, over, extra: d.extra.map((e) => fix(e.id === id ? { ...e, id: n } : e)) });
    else {
      over[id] = { ...over[id], gone: true };
      this.commit({ ...d, over, extra: [...d.extra.map(fix), { ...o, id: n }] });
    }
    this.sel.value = [n];
  }
  /** desfaz só as mudanças manuais de uma peça da receita */
  restore(id: string) {
    const d = this.doc.value;
    if (!d.over[id]) return;
    const over = { ...d.over };
    delete over[id];
    this.commit({ ...d, over });
  }
  put(id: string, mesh: Packed, mid: string, extra: Partial<Obj> = {}, tag = '') {
    this.data.set(mid, mesh);
    this.patch(id, { mesh: mid, hand: true, ...extra }, tag);
  }
  addObj(o: Partial<Obj> & { id: string }) {
    const d = this.doc.value,
      id = uniqueId(d, o.id),
      b: Obj = { mesh: null, mats: {}, at: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], parent: null, ...o, id };
    const first = !this.objs.value.some((q) => q.mesh);
    this.commit({ ...d, extra: [...d.extra, b] });
    this.sel.value = [id];
    if (first) this.frame(true);
    return id;
  }
  putPaint(id: string, p: PaintData | null) {
    if (!p) return this.patch(id, { paint: undefined });
    const k = 'p' + digest([p.color, p.surf, p.res]);
    this.data.set(k, p);
    this.patch(id, { paint: k });
  }

  /* ---------- câmera ---------- */
  /** enquadra segundo a câmera da receita (ou a cena toda) */
  frame(now = false) {
    const v = this.view;
    if (!v) return;
    const { fit, ...c } = (this.doc.value.cam ?? {}) as any;
    v.focus(undefined, { az: 32, el: 16, fov: 30, blur: 0, focus: undefined, ...c, fit, now });
  }
}
const newId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
