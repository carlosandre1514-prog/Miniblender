/** Ambiente em que as receitas rodam: junta o kernel, os materiais e as funções de cena. */
import * as M from '../kernel/math.ts';
import * as N from '../kernel/noise.ts';
import { Mesh, join, components, type FaceSel } from '../kernel/mesh.ts';
import './chain.ts';
import * as Pr from '../kernel/prims.ts';
import * as Re from '../kernel/relief.ts';
import * as Su from '../kernel/surface.ts';
import * as Cu from '../kernel/curve.ts';
import * as Sh from '../kernel/shape2d.ts';
import * as Op from '../kernel/ops.ts';
import * as Cs from '../kernel/csg.ts';
import * as De from '../kernel/detail.ts';
import { chisel } from '../kernel/chisel.ts';
import { gemcut } from '../kernel/gemcut.ts';
import { bevel } from '../kernel/bevel.ts';
import { type InstOpts, type Spot, BVH, bvhOf, instance, placements, scatter, shrinkwrap } from '../kernel/bvh.ts';
import { Sdf, sdf } from '../kernel/sdf.ts';
import { type TextOpts, textShape } from '../kernel/text.ts';
import * as Hu from '../kernel/human.ts';
import { type PersonOpts, person } from './person.ts';
import { type CreatureOpts, creature } from './creature.ts';
import { BEAST_MOVES, controls } from './controls.ts';
import { SPECIES } from './species.ts';
import * as Be from '../kernel/beast.ts';
import { type LandAll, type PlantAll, type TreeAll, addLand, addPlant, addTree, card, rock, terrain, tree } from './nature.ts';
import type { Terrain } from '../kernel/terrain.ts';
import * as Arch from '../kernel/arch.ts';
import { Gun, type GunOpts } from './gun.ts';
import { Rig, type RigOpts } from './rig.ts';
import { cloth } from '../kernel/cloth.ts';
import { tileUV } from '../kernel/tile.ts';
import { groom } from '../kernel/hair.ts';
import { type DecalOpts, Mat, type MatSpec, mat } from '../material/spec.ts';
import type { EnvState } from '../render/stage.ts';
import type { CamState } from '../render/camera.ts';
import { copies } from '../doc/copies.ts';
import { type Obj, type ParamDef, type ParamValue, SUIT, dress } from '../doc/types.ts';
import { type Clip, makeClip } from '../doc/anim.ts';
import { castKit, kitOf } from '../doc/kits.ts';
import type { Sight } from '../doc/sight.ts';
import type { Effect } from '../fx/engine.ts';
import { effectOf } from '../fx/presets.ts';
import type { Sound } from '../sound/engine.ts';
import { soundOf } from '../sound/presets.ts';
import { type Packed, digest, meshId, pack, unpack } from './pack.ts';

type V3 = M.V3;
type Look = string | Mat | Record<string, string | Mat>;
export interface AddOpts {
  at?: V3;
  rotate?: V3;
  scale?: number | V3;
  parent?: string | Piece;
  hidden?: boolean;
  /** resolução da malha quando a forma é sdf */ detail?: number;
  /** multiplica a resolução da textura */ res?: number;
  /** pontos onde copiar a peça (GPU, barato) */ instances?: (Spot | V3)[];
  inst?: InstOpts;
  /** peça solta: na versão de jogo fica separada do corpo (arma no coldre, faca) */ loose?: boolean;
}
export interface RunIn {
  code: string;
  params: Record<string, ParamValue>;
  edit?: { objs: Obj[]; meshes: Record<string, Packed>; blobs: Record<string, Float32Array> };
  check?: boolean;
}
export interface Report {
  id: string;
  tris: number;
  size: V3;
  min: V3;
  max: V3;
  parts: number;
  closed: boolean;
  groups: string[];
  copies: number;
  /** tamanho de cada cópia, quando há várias */
  unit?: V3;
  /** comprimento de quinas vivas dividido pela diagonal da peça */
  hard: number;
  warn: string[];
}
export interface RunOut {
  objs: Obj[];
  meshes: Record<string, Packed>;
  blobs: Record<string, Float32Array>;
  defs: ParamDef[];
  env: Partial<EnvState>;
  cam: Partial<CamState> | null;
  anims: Clip[];
  fx: Effect[];
  sounds: Sound[];
  /** como se olha pela arma */ optica?: Sight;
  logs: string[];
  report: Report[];
  ms: number;
}
const isV3 = (v: any): v is V3 => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x)),
  vec = (v: any, w: string, d: V3): V3 => {
    if (v === undefined) return d;
    if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v];
    if (!isV3(v)) throw new Error(`${w} deve ser [x,y,z] com números; veio ${JSON.stringify(v)}.`);
    return [v[0], v[1], v[2]];
  };
export const matrixOf = (o: { at: V3; rot: V3; scale: V3 }): M.M4 =>
  M.mmul(M.translation(o.at), M.mmul(M.rotationEuler(o.rot), M.scaling(o.scale)));

/** contornos de texto, forma ou SVG normalizados para decalques */
Mat.shapeOf = (o: DecalOpts) => {
  const s =
    o.text !== undefined
      ? textShape(String(o.text), { font: (o.font as any) ?? 'sans', size: 1 })
      : o.svg
        ? Sh.svgPath(o.svg)
        : Sh.Shape.of(o.shape);
  const b = s.bounds() as any,
    w = b.max[0] - b.min[0],
    h = b.max[1] - b.min[1];
  if (!(w > 0 && h > 0)) throw new Error('decal(): a forma está vazia.');
  const cx = (b.min[0] + b.max[0]) / 2,
    cy = (b.min[1] + b.max[1]) / 2;
  return { loops: s.loops.map((l) => l.map((p) => [(p[0] - cx) / w, (p[1] - cy) / h] as M.V2)), w, h, c: [cx, cy] };
};

/** Uma peça na cena. */
export class Piece {
  name: string;
  run: Run;
  at: V3 = [0, 0, 0];
  rot: V3 = [0, 0, 0];
  scale: V3 = [1, 1, 1];
  parent: string | null = null;
  hidden = false;
  paintId?: string;
  private m: Mesh | null = null;
  private packed: string | null = null;
  mats: Record<string, MatSpec> = {};
  inst: Float32Array | null = null;
  instId?: string;
  hand?: boolean;
  /** ossos que dobram esta malha, na ordem de skinJ; bind é guardado na primeira vez */ rig: { joints: string[]; bind?: number[] } | null =
    null;
  loose = false;
  constructor(run: Run, name: string) {
    this.run = run;
    this.name = name;
  }
  get mesh(): Mesh {
    if (!this.m && this.packed) {
      const p = this.run.packs[this.packed];
      if (p) this.m = unpack(p);
    }
    return this.m ?? Mesh.empty();
  }
  set mesh(m: Mesh | Sdf) {
    this.m = toMesh(m, this.name);
    this.packed = null;
  }
  get isGroup() {
    return !this.m && !this.packed;
  }
  load(o: Obj) {
    this.at = o.at;
    this.rot = o.rot;
    this.scale = o.scale;
    this.parent = o.parent;
    this.hidden = !!o.hidden;
    this.mats = o.mats;
    this.packed = o.mesh;
    this.instId = o.inst;
    this.inst = o.inst ? (this.run.blobs[o.inst] ?? null) : null;
    this.paintId = o.paint;
    this.hand = o.hand;
    this.rig = o.skin ?? null;
    this.loose = !!o.loose;
    return this;
  }
  /** material único ou por grupo: {vidro: mat('glass'), '*': mat('steel')} */
  set mat(l: Look) {
    this.mats = looks(l, this.name);
  }
  get mat(): Record<string, MatSpec> {
    return this.mats;
  }
  move(x: number | V3, y = 0, z = 0) {
    const d = Array.isArray(x) ? x : [x, y, z];
    this.at = [this.at[0] + d[0], this.at[1] + d[1], this.at[2] + d[2]];
    return this;
  }
  place(x: number | V3, y = 0, z = 0) {
    this.at = vec(Array.isArray(x) ? x : [x, y, z], 'place', this.at);
    return this;
  }
  rotate(x: number | V3, y = 0, z = 0) {
    this.rot = vec(Array.isArray(x) ? x : [x, y, z], 'rotate', this.rot);
    return this;
  }
  size(x: number | V3, y?: number, z?: number) {
    this.scale = Array.isArray(x) ? x : [x, y ?? x, z ?? x];
    return this;
  }
  attach(p: string | Piece | null) {
    this.parent = p === null ? null : typeof p === 'string' ? p : p.name;
    return this;
  }
  hide(v = true) {
    this.hidden = v;
    return this;
  }
  matrix(): M.M4 {
    let m = matrixOf(this),
      p = this.parent,
      g = 0;
    while (p && g++ < 40) {
      const q = this.run.map.get(p);
      if (!q) break;
      m = M.mmul(matrixOf(q), m);
      p = q.parent;
    }
    return m;
  }
  /** malha já nas coordenadas da cena */
  world(): Mesh {
    return this.mesh.transform(this.matrix());
  }
  bounds() {
    return this.world().bounds();
  }
  /** cópia ligada: reaproveita malha e textura */
  copy(name: string, o: AddOpts = {}): Piece {
    const q = this.run.fresh(name);
    q.m = this.m;
    q.packed = this.packed;
    q.mats = this.mats;
    q.at = vec(o.at, 'at', this.at);
    q.rot = vec(o.rotate, 'rotate', this.rot);
    q.scale = vec(o.scale, 'scale', this.scale);
    q.parent = o.parent ? (typeof o.parent === 'string' ? o.parent : o.parent.name) : this.parent;
    q.inst = this.inst;
    q.instId = this.instId;
    q.rig = this.rig && { joints: this.rig.joints };
    return q;
  }
  remove() {
    this.run.map.delete(this.name);
  }
  emit(): Obj {
    let id: string | null = this.packed;
    if (!id && this.m) {
      const p = pack(this.m);
      id = meshId(p);
      this.run.packs[id] = p;
      this.packed = id;
    }
    const o: Obj = {
      id: this.name,
      mesh: id,
      mats: id ? dress(this.run.packs[id]?.groups ?? [], this.mats) : this.mats,
      at: this.at,
      rot: this.rot,
      scale: this.scale,
      parent: this.parent,
    };
    if (this.hidden) o.hidden = true;
    if (this.loose) o.loose = true;
    if (this.paintId) o.paint = this.paintId;
    if (this.hand) o.hand = true;
    if (this.rig && id && this.run.packs[id]?.attrs.skinJ) {
      const W = this.matrix(),
        bind =
          this.rig.bind ??
          this.rig.joints.flatMap((j) =>
            M.mmul(M.invert(this.run.get(j).matrix()), W).map((x) => (Math.abs(x) < 1e-9 ? 0 : +x.toPrecision(8))),
          );
      o.skin = { joints: this.rig.joints, bind };
    }
    if (this.inst) {
      const k = this.instId ?? 'i' + digest([this.inst]);
      this.run.blobs[k] = this.inst;
      o.inst = k;
    }
    return o;
  }
}
const matrices = (spots: (Spot | V3)[], o?: InstOpts): Float32Array => {
  const q = placements(spots, o),
    A = new Float32Array(16 * q.length);
  q.forEach((e, i) => A.set(e.M, 16 * i));
  return A;
};
const toMesh = (x: any, w: string, detail?: number): Mesh => {
  if (Array.isArray(x)) x = join(x.map((q) => toMesh(q, w, detail)));
  if (x instanceof Sdf) x = x.mesh(detail ? { detail } : {});
  if (x instanceof Sh.Shape) x = Su.fillShape(x);
  if (x?.body instanceof Mesh && x.skin)
    throw new Error(`add("${w}"): human() devolve várias malhas. Use person("${w}", {…}) para a pessoa pronta, ou uma delas, como .body.`);
  if (!(x instanceof Mesh))
    throw new Error(
      `add("${w}"): esperava uma malha ou um sólido sdf; veio ${x === undefined ? 'undefined' : x === null ? 'null' : typeof x === 'object' ? (x.constructor?.name ?? 'objeto') : typeof x}.`,
    );
  if (!x.nF) throw new Error(`"${w}": a malha está vazia (sem faces).`);
  for (let i = 0; i < x.P.length; i++)
    if (!Number.isFinite(x.P[i])) throw new Error(`"${w}": a malha tem coordenadas inválidas (NaN). Confira divisões por zero.`);
  return x;
};
const one = (m: any, w: string): MatSpec => {
  if (m instanceof Mat) return m.spec;
  if (typeof m === 'string') return mat(m).spec;
  if (m && Array.isArray(m.layers)) return m;
  throw new Error(`Material de "${w}" inválido: use mat('…'), o nome de um material ou {grupo: material}.`);
};
const looks = (l: any, w: string): Record<string, MatSpec> => {
  if (l === undefined || l === null) return {};
  if (l instanceof Mat || typeof l === 'string' || Array.isArray(l?.layers)) return { '*': one(l, w) };
  const o: Record<string, MatSpec> = {};
  for (const k in l) if (l[k]) o[k] = one(l[k], `${w}/${k}`);
  return o;
};
export const DEFAULT_MAT = () => mat({ color: '#cbc6bb', rough: 0.55 }).spec;

/** Estado de uma execução. */
export class Run {
  /** peças expostas à parte de propósito, como a bainha ao lado da faca: não contam como soltas */
  apoio = new Set<string>();
  map = new Map<string, Piece>();
  packs: Record<string, Packed> = {};
  blobs: Record<string, Float32Array> = {};
  defs: ParamDef[] = [];
  env: Partial<EnvState> = {};
  cam: Partial<CamState> | null = null;
  anims: Clip[] = [];
  /** como se olha pela arma; quem diz é a bancada de armas */ optica?: Sight;
  /** efeitos, sons e conjuntos pedidos; montados no fim, quando todas as peças já existem */ asked: [string, 'fx' | 'som' | 'kit', any][] =
    [];
  logs: string[] = [];
  notes = new Map<string, string[]>();
  vals: Record<string, ParamValue>;
  say: (s: string) => void;
  private n = 0;
  constructor(vals: Record<string, ParamValue>, say: (s: string) => void) {
    this.vals = vals;
    this.say = say;
  }
  fresh(name: string): Piece {
    if (typeof name !== 'string' || !name.trim()) throw new Error('add(): o primeiro argumento é o nome da peça.');
    let k = name.trim(),
      i = 2;
    while (this.map.has(k)) k = `${name.trim()} ${i++}`;
    const p = new Piece(this, k);
    this.map.set(k, p);
    return p;
  }
  add(name: string, shape: any, look?: Look, o: AddOpts = {}): Piece {
    this.say(`${++this.n}. ${name}`);
    const known = ['at', 'rotate', 'scale', 'parent', 'hidden', 'detail', 'res', 'instances', 'inst', 'loose'];
    for (const k in o) if (!known.includes(k)) throw new Error(`add("${name}"): opção "${k}" não existe. Use: ${known.join(', ')}.`);
    const m = toMesh(shape, name, o.detail),
      p = this.fresh(name);
    p.mesh = m;
    let L = looks(look, name);
    if (o.res) for (const k in L) L[k] = { ...L[k], res: (L[k].res ?? 1) * o.res };
    if (!Object.keys(L).length)
      L = { '*': m.attrs.color ? mat({ color: '#ffffff', rough: 0.55 }).layer('vertexcolor').spec : DEFAULT_MAT() };
    const has = m.groups.filter((_, i) => m.G.includes(i));
    const w: string[] = [];
    for (const k in L)
      if (k !== '*' && !has.includes(k))
        w.push(`o material "${k}" não tem faces (grupos da malha: ${has.map((g) => g || '(sem nome)').join(', ')})`);
    if (has.includes('suit') && !L.suit) L.suit = SUIT;
    if (!L['*']) {
      const miss = has.filter((g) => !L[g]);
      if (miss.length) {
        w.push(`sem material para: ${miss.map((g) => g || '(sem nome)').join(', ')}`);
        L['*'] = DEFAULT_MAT();
      }
    }
    const mine = has.map((g) => L[g] ?? L['*']),
      nt = mine.filter((q) => q?.tile).length;
    if (nt && nt < mine.length)
      throw new Error(`add("${name}"): material com .tile() e material sem ele não cabem na mesma peça. Separe em duas peças.`);
    if (nt) p.mesh = tileUV(m, (g) => (L[g] ?? L['*'])?.tile);
    p.mats = L;
    p.at = vec(o.at, `add("${name}"): at`, [0, 0, 0]);
    p.rot = vec(o.rotate, `add("${name}"): rotate`, [0, 0, 0]);
    p.scale = vec(o.scale, `add("${name}"): scale`, [1, 1, 1]);
    if (o.parent) p.parent = typeof o.parent === 'string' ? o.parent : o.parent.name;
    if (p.parent && !this.map.has(p.parent)) throw new Error(`add("${name}"): o pai "${p.parent}" não existe.`);
    p.hidden = !!o.hidden;
    p.loose = !!o.loose;
    if (o.instances) {
      if (!o.instances.length) w.push('nenhuma cópia: a lista de pontos está vazia');
      p.inst = matrices(o.instances, o.inst);
    }
    if (w.length) this.notes.set(p.name, w);
    return p;
  }
  /** junta peças; com instances, o conjunto inteiro se repete em cada ponto (árvore numa floresta, poste numa rua) */
  group(name: string, o: AddOpts = {}): Piece {
    const p = this.fresh(name);
    if (o.instances) {
      if (!o.instances.length) this.notes.set(p.name, ['nenhuma cópia: a lista de pontos está vazia']);
      p.inst = matrices(o.instances, o.inst);
    }
    p.at = vec(o.at, 'group: at', [0, 0, 0]);
    p.rot = vec(o.rotate, 'group: rotate', [0, 0, 0]);
    p.scale = vec(o.scale, 'group: scale', [1, 1, 1]);
    if (o.parent) p.parent = typeof o.parent === 'string' ? o.parent : o.parent.name;
    p.hidden = !!o.hidden;
    p.loose = !!o.loose;
    return p;
  }
  /** cópias da peça contando os grupos repetidos em que ela está */
  copies(p: Piece): Float32Array | null {
    const get = (k: string) => {
      const q = this.map.get(k);
      return q && { at: q.at, rot: q.rot, scale: q.scale, parent: q.parent, inst: q.inst ? k : undefined };
    };
    return copies(get, (k) => this.map.get(k)?.inst ?? undefined, get(p.name)!);
  }
  /**
   * Eixo móvel: um grupo com a origem em `at` que passa a ser pai das peças dadas, sem tirar nada do lugar.
   * Animar o eixo gira as peças em volta dele; nos motores de jogo ele vira um nó com o pivô certo.
   * rotate inclina os eixos dele (um cano que aponta para o chão, por exemplo), também sem mexer nas peças.
   */
  joint(name: string, at: V3, list: (string | Piece)[], o: { parent?: string | Piece; loose?: boolean; rotate?: V3 } = {}): Piece {
    const L = list.map((q) => (typeof q === 'string' ? this.get(q) : q)),
      p = this.fresh(name),
      par = o.parent === undefined ? (L[0]?.parent ?? null) : typeof o.parent === 'string' ? o.parent : o.parent.name;
    p.at = vec(at, `joint("${name}"): at`, [0, 0, 0]);
    p.rot = vec(o.rotate, `joint("${name}"): rotate`, [0, 0, 0]);
    p.parent = par;
    p.loose = !!o.loose;
    const back = o.rotate && M.invert(M.mmul(M.translation(p.at), M.rotationEuler(p.rot)));
    for (const q of L) {
      if (q.parent !== par) throw new Error(`joint("${name}"): "${q.name}" está em outro grupo. Junte só peças do mesmo pai.`);
      if (back) {
        const m = M.mmul(back, M.mmul(M.translation(q.at), M.rotationEuler(q.rot)));
        [q.at, q.rot] = [[m[12], m[13], m[14]], M.eulerOf(m)];
      } else q.at = [q.at[0] - p.at[0], q.at[1] - p.at[1], q.at[2] - p.at[2]];
      q.parent = p.name;
    }
    return p;
  }
  /** animação pronta: trilhas {peça: [[segundo, {at, rot, show, ease}], …]}, com valores somados ao repouso */
  anim(name: string, o: { seconds?: number; loop?: boolean; cues?: [number, string][] }, tracks: Record<string, any[]>): Clip {
    const c = makeClip(String(name), o ?? {}, tracks ?? {});
    this.anims = this.anims.filter((q) => q.name !== c.name);
    this.anims.push(c);
    return c;
  }
  /** efeito do modelo: um modelo pronto, um pronto com mudanças, ou camadas próprias */
  effect(name: string, o: any): void {
    this.ask('fx', name, o, 'efeito');
    effectOf(name, o);
  }
  /** som do modelo */
  sound(name: string, o: any): void {
    this.ask('som', name, o, 'som');
    soundOf(name, o);
  }
  /** conjunto de tiro e sons de uma arma */
  kit(id: string): void {
    kitOf(id);
    this.asked.push([id, 'kit', null]);
  }
  private ask(kind: 'fx' | 'som', name: any, o: any, w: string) {
    if (typeof name !== 'string' || !name.trim()) throw new Error(`${w}(): o primeiro argumento é o nome.`);
    if (o === undefined) throw new Error(`${w}("${name}"): diga o modelo pronto ou descreva num objeto.`);
    this.asked = this.asked.filter((q) => q[0] !== name || q[1] !== kind);
    this.asked.push([name, kind, o]);
  }
  /** efeitos e sons prontos, já com o lugar de cada um */
  cast(): { fx: Effect[]; sounds: Sound[] } {
    const fx = new Map<string, Effect>(),
      sounds = new Map<string, Sound>(),
      has = (n: string) => this.map.has(n);
    for (const [n, kind, o] of this.asked) {
      if (kind === 'kit') {
        const k = castKit(n, { clips: this.anims, has });
        k.efeitos.forEach((e) => fx.set(e.nome, e));
        k.sons.forEach((x) => sounds.set(x.nome, x));
      } else if (kind === 'fx') fx.set(n, effectOf(n, o, undefined, has));
      else sounds.set(n, soundOf(n, o));
    }
    for (const e of fx.values())
      for (const k of [e.peca, ...e.camadas.flatMap((l) => l.pecas ?? [])])
        if (k && !has(k))
          throw new Error(`efeito("${e.nome}"): a peça "${k}" não existe. Peças: ${[...this.map.keys()].slice(0, 60).join(', ')}.`);
    return { fx: [...fx.values()], sounds: [...sounds.values()] };
  }
  get(name: string): Piece {
    const p = this.map.get(name);
    if (!p) throw new Error(`A peça "${name}" não existe. Peças: ${[...this.map.keys()].join(', ') || '(nenhuma)'}.`);
    return p;
  }
  param(
    name: string,
    def: ParamValue,
    o: { min?: number; max?: number; step?: number; label?: string; options?: string[]; section?: string } = {},
  ): any {
    if (!/^[A-Za-zÀ-ú_][\wÀ-ú]*$/.test(name)) throw new Error(`param("${name}"): use um nome sem espaços.`);
    const kind = o.options
      ? 'choice'
      : typeof def === 'boolean'
        ? 'flag'
        : typeof def === 'number'
          ? 'number'
          : /^#[0-9a-f]{3,8}$/i.test(String(def))
            ? 'color'
            : 'text';
    const v = this.vals[name];
    let r: ParamValue = v !== undefined && typeof v === typeof def ? v : def;
    if (kind === 'choice' && !o.options!.includes(String(r))) r = def;
    if (kind === 'number') {
      const n = def as number;
      o.min ??= n > 0 ? n * 0.4 : n < 0 ? n * 2 : -1;
      o.max ??= n > 0 ? n * 2 : n < 0 ? n * 0.4 : 1;
      r = M.clamp(r as number, Math.min(o.min, n), Math.max(o.max, n));
      o.step ??= Number.isInteger(n) && o.max! - o.min! >= 3 && Number.isInteger(o.min!) ? 1 : +((o.max! - o.min!) / 200).toPrecision(1);
    }
    if (!this.defs.some((d) => d.name === name))
      this.defs.push({
        name,
        value: def,
        kind,
        label: o.label ?? name,
        min: o.min,
        max: o.max,
        step: o.step,
        options: o.options,
        section: o.section,
      });
    return r;
  }
}

const caches = new Map<string, any>();
/** Nomes visíveis para a receita. */
export function scope(run: Run): Record<string, any> {
  const { add: vadd, sub: vsub, mul: vmul, mulv, mad, dot, cross, len, dist, norm, mix: vmix, neg, rotateAround, perp, basis } = M;
  const text = (s: string | (string | number)[], o: TextOpts & { depth?: number; bevel?: number; bevelSegments?: number } = {}) => {
    const { depth = 0.02, bevel, bevelSegments, ...q } = o;
    return Su.extrudeShape(textShape(s, q), depth, { bevel, bevelSegments });
  };
  const S: Record<string, any> = {
    ...Pr,
    sweep: Su.sweep,
    tube: Su.tube,
    lathe: Su.lathe,
    loft: Su.loft,
    extrudeShape: Su.extrudeShape,
    fillShape: Su.fillShape,
    gridSurface: Su.gridSurface,
    /** relevo: relief(mapa, {at:(x,y,h,borda)=>ponto, back}) transforma mapa de altura com máscara em malha */
    relief: Re.relief,
    reliefMaps: Re.reliefMaps,
    /** lê um quadro do mapa de relevo em qualquer ponto: reliefAt(mapa, 'height')(x, y) */
    reliefAt: Re.reliefAt,
    /** placa talhada: chisel(contorno, {rise, top, wall, step}) sobe das bordas até uma aresta viva no meio */
    chisel,
    /** joia, lâmina ou placa com as arestas onde você quer: gemcut(contorno, [linhas de aresta], {wall, sink, on, back, step, holes}) */
    gemcut,
    superLoop: Su.superLoop,
    curve: Cu.toCurve,
    Curve: Cu.Curve,
    helix: Cu.helix,
    arc: Cu.arc,
    smooth2: Cu.smooth2,
    Shape: Sh.Shape,
    shape: Sh.Shape.of,
    rect: Sh.rect,
    circle: Sh.circle,
    ellipse: Sh.ellipse,
    ngon: Sh.ngon,
    star: Sh.star,
    gearShape: Sh.gear,
    svgPath: Sh.svgPath,
    textShape,
    text,
    join: (...L: (Mesh | Mesh[])[]) => join(L.flat() as Mesh[]),
    union: Cs.union,
    subtract: Cs.subtract,
    intersect: Cs.intersect,
    hull: Cs.hull,
    minkowski: Cs.minkowski,
    bevel,
    bridge: Op.bridge,
    mirror: Op.mirror,
    scatter,
    instance,
    shrinkwrap,
    strands: De.strands,
    blade: De.blade,
    remesh: De.remesh,
    decimate: De.decimate,
    sdf,
    Sdf,
    Mesh,
    BVH,
    bvhOf,
    falloff: Op.falloff,
    human: (o: Hu.HumanOpts) => {
      run.say('Corpo humano');
      return Hu.human(o);
    },
    person: (name: any, o?: PersonOpts) => (typeof name === 'string' || !name ? person(run, name, o) : person(run, 'Pessoa', name)),
    /** monstro humanoide pronto, com esqueleto: creature('Oni', {species: 'oni', …}) */
    creature: (name: any, o?: CreatureOpts) =>
      typeof name === 'string' || !name ? creature(run, name, o) : creature(run, 'Criatura', name),
    /** controles na tela para montar um monstro: creature('Monstro', creatureControls('oni')); {pick: false} trava a espécie */
    creatureControls: (species?: string, o?: any) => controls(run, species, o),
    SPECIES,
    BEAST_MOVES,
    /** peças soltas de criatura: beast.horn, tusk, claw, hoof, spike, ear, wing, fan, spade, membrane, taper, grow */
    beast: {
      horn: Be.horn,
      tusk: Be.tusk,
      claw: Be.claw,
      hoof: Be.hoof,
      spike: Be.spike,
      ear: Be.beastEar,
      wing: Be.batWing,
      fan: Be.fan,
      spade: Be.spade,
      membrane: Be.membrane,
      taper: Be.taper,
      grow: Be.grow,
    },
    facet: Cs.facet,
    /** árvore pronta na cena: tree('Carvalho',{kind:'oak'}); só com opções devolve as malhas */
    tree: (name: any, o?: TreeAll) => (typeof name === 'string' ? addTree(run, name, o) : tree(name)),
    plant: (name: string, o?: PlantAll) => addPlant(run, name, o),
    rock,
    card,
    /** bancada de armas (forma externa), em milímetros, cano para +X */
    gun: (name: string, o?: GunOpts) => new Gun(run, name, o),
    /** esqueleto de jogo a partir do corpo de human(): ossos na cena, roupa que dobra (wear) e equipamento preso (hold) */
    rig: (name: string, h: Hu.Human, o?: RigOpts) => new Rig(run, name, h, o),
    /** paredes, janelas, portas, telhados, escadas, cercas e pontes */
    arch: Arch,
    /** relevo de mapa: terrain({size,kind}).river(...).path(...).flatten(...) */
    terrain,
    /** põe o terreno na cena, com solo e água */
    land: (name: string, t: Terrain, o?: LandAll) => addLand(run, name, t, o),
    cloth,
    groom,
    eyeball: Hu.eyeball,
    POSES: Hu.POSES,
    humanShapes: Hu.humanShapes,
    humanExpressions: Hu.humanExpressions,
    mat,
    Mat,
    noise: N.noise3,
    fbm: N.fbm,
    ridged: N.ridged,
    voronoi: N.voronoi,
    rng: (s = 1) => new N.Rng(s),
    hash: N.hash1,
    V: {
      add: vadd,
      sub: vsub,
      mul: vmul,
      mulv,
      mad,
      dot,
      cross,
      len,
      dist,
      norm,
      mix: vmix,
      neg,
      rotate: (v: V3, ax: V3, deg: number) => rotateAround(v, ax, deg * M.DEG),
      perp,
      basis,
    },
    lerp: M.lerp,
    clamp: M.clamp,
    smoothstep: M.smoothstep,
    mapRange: M.mapRange,
    PI: Math.PI,
    TAU: M.TAU,
    DEG: M.DEG,
    srgb: M.srgb,
    toHex: M.toHex,
    hsl: (h: number, s: number, l: number) => M.toHex(M.hsl2rgb(h, s, l)),
    mixColor: (a: string, b: string, t: number) =>
      M.toHex(vmix(M.srgb(a).map(M.s2l) as V3, M.srgb(b).map(M.s2l) as V3, M.clamp(t, 0, 1)).map(M.l2s) as V3),
    add: run.add.bind(run),
    group: run.group.bind(run),
    joint: run.joint.bind(run),
    anim: run.anim.bind(run),
    efeito: run.effect.bind(run),
    effect: run.effect.bind(run),
    som: run.sound.bind(run),
    sound: run.sound.bind(run),
    kitArma: run.kit.bind(run),
    get: run.get.bind(run),
    has: (n: string) => run.map.has(n),
    all: () => [...run.map.values()],
    remove: (n: string) => run.get(n).remove(),
    param: run.param.bind(run),
    scene: (o: any = {}) => {
      const k = ['light', 'turn', 'power', 'look', 'exposure', 'bloom', 'vignette', 'bg', 'floor', 'grid', 'gloss'];
      for (const q in o) if (!k.includes(q)) throw new Error(`scene(): opção "${q}" não existe. Use: ${k.join(', ')}.`);
      const { light, ...r } = o;
      Object.assign(run.env, r, light ? { id: light } : {});
    },
    camera: (o: any = {}) => {
      const k = ['az', 'el', 'dist', 'target', 'fov', 'blur', 'focus', 'fit'];
      for (const q in o) if (!k.includes(q)) throw new Error(`camera(): opção "${q}" não existe. Use: ${k.join(', ')}.`);
      run.cam = { ...run.cam, ...o };
    },
    log: (...a: any[]) => {
      if (run.logs.length < 200)
        run.logs.push(
          a
            .map((x) =>
              typeof x === 'string'
                ? x
                : x instanceof Mesh
                  ? `Malha(${x.nV} vértices, ${x.nF} faces, ${x
                      .bounds()
                      .size.map((q) => +q.toFixed(4))
                      .join('×')} m)`
                  : (JSON.stringify(x, (_, v) => (typeof v === 'number' ? +v.toPrecision(6) : v)) ?? String(x)),
            )
            .join(' ')
            .slice(0, 2000),
        );
    },
    progress: (s: string) => run.say(String(s)),
    cache: (key: any, deps: any, fn?: () => any) => {
      const f = fn ?? deps,
        k = JSON.stringify([key, fn ? deps : 0]) + String(f);
      if (caches.has(k)) return caches.get(k);
      const r = f();
      caches.set(k, r);
      if (caches.size > 60) caches.delete(caches.keys().next().value!);
      return r;
    },
  };
  S.console = { log: S.log, warn: S.log, error: S.log, info: S.log };
  return S;
}

/* ---------- mensagens de erro úteis ---------- */
const near = (a: string, L: string[]): string[] => {
  const d = (s: string, t: string) => {
    s = s.toLowerCase();
    t = t.toLowerCase();
    let p = Array.from({ length: t.length + 1 }, (_, i) => i);
    for (let i = 1; i <= s.length; i++) {
      const q = [i];
      for (let j = 1; j <= t.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
      p = q;
    }
    return p[t.length];
  };
  return L.map((n) => [n, n.toLowerCase().includes(a.toLowerCase()) && a.length > 3 ? 1 : d(a, n)] as const)
    .filter((x) => x[1] <= Math.max(2, a.length * 0.35))
    .sort((x, y) => x[1] - y[1])
    .slice(0, 3)
    .map((x) => x[0]);
};
const methods = (o: any) => {
  const s = new Set<string>();
  for (let p = o; p && p !== Object.prototype; p = Object.getPrototypeOf(p))
    for (const k of Object.getOwnPropertyNames(p))
      if (k !== 'constructor' && typeof Object.getOwnPropertyDescriptor(p, k)?.value === 'function') s.add(k);
  return [...s];
};
export function friendly(e: any, names: string[]): string {
  let s = String(e?.message ?? e);
  let m = /^(\S+) is not defined/.exec(s);
  if (m) {
    const n = near(m[1], names);
    return `"${m[1]}" não existe.${n.length ? ` Você quis dizer ${n.join(' ou ')}?` : ''}`;
  }
  m = /(?:(\S+)\.)?([\w$]+) is not a function/.exec(s);
  if (m) {
    const L = [
        ...new Set([
          ...methods(Mesh.prototype),
          ...methods(Sdf.prototype),
          ...methods(Mat.prototype),
          ...methods(Sh.Shape.prototype),
          ...methods(Cu.Curve.prototype),
          ...names,
        ]),
      ],
      n = near(m[2], L).filter((q) => q !== m![2]);
    const where = [
      ['malha', Mesh],
      ['sólido sdf', Sdf],
      ['material', Mat],
      ['forma 2D', Sh.Shape],
      ['curva', Cu.Curve],
    ]
      .filter(([, C]) => m![2] in (C as any).prototype)
      .map(([q]) => q);
    return `${m[1] ? m[1] + '.' : ''}${m[2]}() não existe aqui.${where.length ? ` Esse método é de: ${where.join(', ')}.` : n.length ? ` Parecidos: ${n.join(', ')}.` : ''}`;
  }
  m = /Cannot read propert(?:y|ies) of (undefined|null) \(reading '([^']+)'\)/.exec(s);
  if (m) return `Tentou usar ".${m[2]}" de algo que não existe (${m[1]}).`;
  return s;
}

/* ---------- verificação automática ---------- */
const tris = (m: Mesh) => m.nT;
/** limites de todas as cópias, pelos cantos da caixa da peça */
function spread(p: Piece, I: Float32Array) {
  const b = p.mesh.bounds(),
    W = p.matrix(),
    min: V3 = [Infinity, Infinity, Infinity],
    max: V3 = [-Infinity, -Infinity, -Infinity];
  for (let c = 0; c < I.length; c += 16) {
    const m = M.mmul(W, Array.from(I.subarray(c, c + 16)) as M.M4);
    for (let q = 0; q < 8; q++) {
      const v = M.xf(m, [q & 1 ? b.max[0] : b.min[0], q & 2 ? b.max[1] : b.min[1], q & 4 ? b.max[2] : b.min[2]]);
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], v[k]);
        max[k] = Math.max(max[k], v[k]);
      }
    }
  }
  return { min, max, size: M.sub(max, min), center: M.mix(min, max, 0.5) };
}
/** arestas convexas acima de 55°, somadas e comparadas com a diagonal da peça */
function sharpness(m: Mesh): number {
  const t = m.topo,
    N = m.faceNormals(),
    P = m.P,
    lim = Math.cos(55 * M.DEG);
  if (t.nE > 300000) return 0;
  let s = 0;
  for (let e = 0; e < t.nE; e++) {
    if (t.cnt[e] !== 2) continue;
    const a = 4 * t.f0[e],
      b = 4 * t.f1[e];
    if (N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] > lim) continue;
    const u = 3 * t.ea[e],
      v = 3 * t.eb[e],
      c = m.faceCenter(t.f1[e]);
    if ((c[0] - P[u]) * N[a] + (c[1] - P[u + 1]) * N[a + 1] + (c[2] - P[u + 2]) * N[a + 2] > 0) continue;
    s += Math.hypot(P[u] - P[v], P[u + 1] - P[v + 1], P[u + 2] - P[v + 2]);
  }
  return s / (Math.hypot(...m.bounds().size) || 1);
}
export function inspect(run: Run, deep: boolean): Report[] {
  const L = [...run.map.values()].filter((p) => !p.isGroup && !p.hidden),
    R: Report[] = [],
    W = L.map((p) => p.world()),
    U = W.map((m) => m.bounds()),
    I = L.map((p) => run.copies(p)),
    B = L.map((p, i) => (I[i] ? spread(p, I[i]!) : U[i]));
  const t0 = Date.now();
  L.forEach((p, i) => {
    const m = W[i],
      b = B[i],
      c = components(m).count,
      closed = m.topo.closed;
    let nb = 0;
    if (!closed) {
      const t = m.topo;
      for (let e = 0; e < t.nE; e++) if (t.cnt[e] === 1) nb++;
    }
    R.push({
      id: p.name,
      tris: tris(m),
      size: b.size,
      min: b.min,
      max: b.max,
      parts: c,
      closed,
      groups: m.groups.filter((_, k) => m.G.includes(k)),
      copies: I[i] ? I[i]!.length / 16 : 1,
      ...(I[i] && I[i]!.length > 16 ? { unit: U[i].size } : {}),
      hard: deep ? sharpness(m) : 0,
      warn: (run.notes.get(p.name) ?? []).slice(),
    });
  });
  const all = Math.hypot(...[0, 1, 2].map((k) => Math.max(...B.map((b) => b.max[k])) - Math.min(...B.map((b) => b.min[k]))));
  // detalhe muito pequeno perto do conjunto não precisa de chanfro
  for (const r of R) if (Math.hypot(...(r.unit ?? r.size)) < all * 0.04) r.hard = 0;
  if (!deep || L.length > 220) return R;
  let lo = Infinity,
    hi = 0;
  B.forEach((b) => {
    lo = Math.min(lo, b.min[1]);
    hi = Math.max(hi, ...b.size);
  });
  const eps = Math.max(2e-4, hi * 0.004),
    touch = L.map(() => new Set<number>()),
    trees: (BVH | null)[] = L.map(() => null),
    tree = (i: number) => (trees[i] ??= new BVH(W[i]));
  const bbd = (a: any, b: any) => {
    let s = 0;
    for (let k = 0; k < 3; k++) s += Math.max(0, a.min[k] - b.max[k], b.min[k] - a.max[k]) ** 2;
    return Math.sqrt(s);
  };
  const dst = (i: number, j: number) => {
    const m = W[i],
      st = Math.max(1, Math.floor(m.nV / 500));
    let d = Infinity;
    for (let v = 0; v < m.nV && d > 0; v += st) {
      const h = tree(j).closest(m.p(v), Math.min(d, 1e9));
      if (h) {
        d = Math.min(d, h.d);
        if (W[j].topo.closed && d > eps && tree(j).signed(m.p(v)) < 0) d = 0;
      }
    }
    return d;
  };
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      if (Date.now() - t0 > 2500) return R;
      if (I[i] || I[j] || bbd(B[i], B[j]) > eps) continue;
      const [a, b] = W[i].nV < W[j].nV ? [i, j] : [j, i];
      if (dst(a, b) <= eps || dst(b, a) <= eps) {
        touch[i].add(j);
        touch[j].add(i);
      }
    }
  const seen = new Set<number>(),
    q: number[] = [];
  B.forEach((b, i) => {
    if (b.min[1] <= lo + eps * 2 || Math.abs(b.min[1]) <= eps * 2 || I[i] || run.apoio.has(L[i].name)) {
      seen.add(i);
      q.push(i);
    }
  });
  while (q.length)
    for (const j of touch[q.pop()!])
      if (!seen.has(j)) {
        seen.add(j);
        q.push(j);
      }
  // língua, olho e fivela presos a um osso acompanham o corpo mesmo com uma folga pequena
  const bones = new Set(L.flatMap((p) => p.rig?.joints ?? [])),
    // retículo de mira é luz: boia dentro do vidro
    luz = new Set(run.optica?.some);
  L.forEach((p, i) => {
    if (seen.has(i) || luz.has(p.name)) return;
    let d = Infinity,
      k = -1;
    for (let j = 0; j < L.length; j++)
      if (j !== i && !touch[i].has(j) && bbd(B[i], B[j]) < d && Date.now() - t0 < 3000) {
        const x = dst(i, j);
        if (x < d) {
          d = x;
          k = j;
        }
      }
    if (p.parent && bones.has(p.parent) && d < 0.02 * hi) return;
    R[i].warn.push(`solta no ar${k >= 0 ? `: a peça mais próxima é "${L[k].name}", a ${(d * 100).toFixed(1)} cm` : ''}`);
  });
  return R;
}

const AF = Object.getPrototypeOf(async function () {}).constructor as FunctionConstructor;
export class ScriptError extends Error {
  line: number;
  kind: 'syntax' | 'run';
  constructor(m: string, line: number, kind: 'syntax' | 'run') {
    super(m);
    this.line = line;
    this.kind = kind;
  }
}
/** nomes escondidos da receita: sem rede, sem armazenamento, sem mensagens */
const HIDE = [
  'self',
  'globalThis',
  'window',
  'postMessage',
  'onmessage',
  'close',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'WebTransport',
  'indexedDB',
  'caches',
  'importScripts',
  'navigator',
  'location',
  'Worker',
  'SharedWorker',
  'BroadcastChannel',
  'MessageChannel',
  'process',
  'require',
  'Function',
  'setInterval',
];
export async function execute(inp: RunIn, say: (s: string) => void): Promise<RunOut> {
  const t0 = Date.now(),
    run = new Run(inp.params ?? {}, say);
  if (inp.edit) {
    Object.assign(run.packs, inp.edit.meshes);
    Object.assign(run.blobs, inp.edit.blobs);
    for (const o of inp.edit.objs) run.map.set(o.id, new Piece(run, o.id).load(o));
  }
  const S = scope(run),
    names = Object.keys(S);
  if (/\bimport\s*\(|\bimport\s*\.?\s*meta\b/.test(inp.code))
    throw new ScriptError('import não está disponível nas receitas: tudo já vem pronto por nome.', 0, 'run');
  let f: Function;
  try {
    f = new AF(...names, ...HIDE, `"use strict";\n${inp.code}\n//# sourceURL=receita.js`);
  } catch (e: any) {
    throw new ScriptError('Erro de sintaxe: ' + e.message, 0, 'syntax');
  }
  const rnd = Math.random,
    R = new N.Rng(12345);
  Math.random = () => R.next();
  try {
    await f(...names.map((n) => S[n]));
  } catch (e: any) {
    const m = /receita\.js:(\d+)/.exec(String(e?.stack ?? ''));
    throw new ScriptError(friendly(e, names), m ? +m[1] - 3 : 0, 'run');
  } finally {
    Math.random = rnd;
  }
  for (const p of run.map.values()) {
    if (p.parent && !run.map.has(p.parent)) throw new ScriptError(`"${p.name}": o pai "${p.parent}" não existe.`, 0, 'run');
    let q: string | null = p.parent,
      g = 0;
    while (q) {
      if (q === p.name || g++ > 60) throw new ScriptError(`"${p.name}" é pai de si mesma.`, 0, 'run');
      q = run.map.get(q)!.parent;
    }
  }
  for (const c of run.anims)
    for (const k in c.tracks) if (!run.map.has(k)) throw new ScriptError(`anim("${c.name}"): a peça "${k}" não existe.`, 0, 'run');
  let show: ReturnType<Run['cast']>;
  try {
    show = run.cast();
  } catch (e: any) {
    throw new ScriptError(e.message, 0, 'run');
  }
  say('Conferindo peças');
  const report = inspect(run, inp.check !== false),
    objs = [...run.map.values()].map((p) => p.emit()),
    meshes: Record<string, Packed> = {},
    blobs: Record<string, Float32Array> = {};
  for (const o of objs) {
    if (o.mesh && !inp.edit?.meshes[o.mesh]) meshes[o.mesh] = run.packs[o.mesh];
    if (o.inst && !inp.edit?.blobs[o.inst]) blobs[o.inst] = run.blobs[o.inst];
  }
  return {
    objs,
    meshes,
    blobs,
    defs: run.defs,
    env: run.env,
    cam: run.cam,
    anims: run.anims,
    ...show,
    ...(run.optica ? { optica: run.optica } : {}),
    logs: run.logs,
    report,
    ms: Date.now() - t0,
  };
}
export type { FaceSel };
