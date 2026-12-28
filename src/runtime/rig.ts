/** Esqueleto de personagem na cena: ossos com nome de motor de jogo, roupa que dobra e equipamento preso. */
import type { Human } from '../kernel/human.ts';
import * as M from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';
import { type Body, type WeighOpts, tidy, weigh } from '../kernel/rig.ts';
import type { Clip } from '../doc/anim.ts';
import { armRest, type ArmAngles, type ArmRest, rollOf, solveArm, type Side, wristAxes, wristOf } from './arm.ts';
import { bendAxis, DIGITS, type Digit, type Flesh, measureHand } from './grasp.ts';
import type { Curls, GunHold } from './hold.ts';
import { Build, foot, type HandGoal, type MoveOpts, planted, socketFrame, toGoal } from './body.ts';
import { addMove, MOVES } from './moves.ts';
import type { Piece, Run } from './api.ts';

type V3 = M.V3;
type M4 = M.M4;
/** nomes que Unity, Unreal, Godot e Blender reconhecem sozinhos num humanoide */
const TITLE: Record<string, string> = {
  hips: 'Hips',
  spine: 'Spine',
  chest: 'Chest',
  neck: 'Neck',
  head: 'Head',
  clavicle: 'Shoulder',
  upperarm: 'UpperArm',
  forearm: 'LowerArm',
  hand: 'Hand',
  thigh: 'UpperLeg',
  shin: 'LowerLeg',
  foot: 'Foot',
  toes: 'Toes',
};
for (const [a, b] of [
  ['thumb', 'Thumb'],
  ['index', 'Index'],
  ['middle', 'Middle'],
  ['ring', 'Ring'],
  ['pinky', 'Little'],
])
  ['Proximal', 'Intermediate', 'Distal'].forEach((q, i) => (TITLE[a + (i ? i + 1 : '')] = b + q));
// ossos de torção, como os da Unreal: espalham pelo braço o giro do ombro e da palma
Object.assign(TITLE, {
  upperarmTwist: 'UpperArmTwist',
  upperarmTwist2: 'UpperArmTwist2',
  forearmTwist: 'LowerArmTwist',
  forearmTwist2: 'LowerArmTwist2',
});
const title = (n: string) => {
  const [k, s] = n.split('_');
  // osso fora do humanoide (mandíbula, cauda, asa) leva o próprio nome
  return (s === 'L' ? 'Left' : s === 'R' ? 'Right' : '') + (TITLE[k] ?? k[0].toUpperCase() + k.slice(1));
};
const other = (n: string) => n.replace(/_([LR])$/, (_, s) => (s === 'L' ? '_R' : '_L')),
  rot3 = (m: M4): M4 => [m[0], m[1], m[2], 0, m[4], m[5], m[6], 0, m[8], m[9], m[10], 0, 0, 0, 0, 1];
/** só uma parte de um giro, em torno do mesmo eixo */
export const part = (m: M4, k: number): M4 => {
  const a = Math.acos(M.clamp((m[0] + m[5] + m[10] - 1) / 2, -1, 1)),
    x: V3 = [m[6] - m[9], m[8] - m[2], m[1] - m[4]];
  // sem giro, ou meia-volta exata, não há eixo a tirar da matriz
  return a < 1e-6 || M.len(x) < 1e-6 ? M.ident() : M.rotationAxis(M.norm(x), a * k);
};
/** o mesmo giro escrito de outro jeito (ZYX tem dois), o que estiver mais perto do quadro anterior: sem isso a junta dá uma volta no meio */
const follow = (e: V3, q: V3): V3 => {
  const near = (v: V3): V3 => v.map((x, c) => x + 360 * Math.round((q[c] - x) / 360)) as V3,
    far = (v: V3) => v.reduce((t, x, c) => t + (x - q[c]) ** 2, 0),
    a = near(e),
    b = near([e[0] + 180, 180 - e[1], e[2] + 180]);
  return far(b) < far(a) - 1e-6 ? b : a;
};
export const eulerOf = M.eulerOf;

const turnOf = (m: M4) => Math.acos(M.clamp((m[0] + m[5] + m[10] - 1) / 2, -1, 1)) / M.DEG;
/**
 * O giro entre dois quadros segue o caminho mais curto. Onde os ângulos de Euler, misturados um a um, fariam outra curva, entram
 * chaves no meio: é o que evita que uma mão ou uma peça dê uma volta entre um quadro e o seguinte.
 */
export function shortest(K: [number, any][]): [number, any][] {
  const out: [number, any][] = [K[0]];
  const add = (b: [number, any], deep: number) => {
    const a = out[out.length - 1],
      rot = follow(b[1].rot, a[1].rot),
      A = M.rotationEuler(a[1].rot),
      half = M.mmul(A, part(M.mmul(M.invert(A), M.rotationEuler(rot)), 0.5)),
      off = turnOf(M.mmul(M.invert(half), M.rotationEuler(M.mix(a[1].rot, rot, 0.5))));
    if (deep < 5 && off > 0.4) {
      add([(a[0] + b[0]) / 2, { rot: eulerOf(half), ...(b[1].at && { at: M.mix(a[1].at, b[1].at, 0.5) }), ease: 'linear' }], deep + 1);
      add(b, deep + 1);
    } else out.push([b[0], { ...b[1], rot }]);
  };
  for (const b of K.slice(1)) add(b, 0);
  return out;
}

export interface RigOpts {
  /** troca o nome de um osso: {hips:'Quadril'} */ names?: Record<string, string>;
  /** ossos de torção nos braços (padrão: com eles) */ twist?: boolean;
}
export class Rig {
  run: Run;
  body: Body;
  root: Piece;
  /** peça que representa cada osso: hips, spine, chest, neck, head, upperarm_L… */ bones: Record<string, Piece> = {};
  /** ossos de apoio: seguem uma junta e giram só parte do que ela gira */ aids: { name: string; bone: string; share: number }[] = [];
  /** ossos de torção: giram em torno do eixo do braço uma parte do que o osso "of" gira nesse eixo */
  rolls: { name: string; of: string; axis: V3; share: number }[] = [];
  /** eixos e medidas dos braços no repouso */ arms: Record<Side, ArmRest>;
  /** meia largura, frente, costas e altura do tronco com tudo o que ele veste: os braços passam por fora */
  bulk: { side: number; front: number; back: number; top: number };
  private size?: Build;
  private meat?: Flesh;
  /** o que veste as mãos: malhas no lugar em que estão no personagem */ private gloves: Record<Side, Mesh[]> = { L: [], R: [] };
  private done = new Map<Mesh, { mesh: Mesh; bones: number[]; side: number }>();
  constructor(run: Run, name: string, h: Human, o: RigOpts = {}) {
    this.run = run;
    // cópia: os ossos de apoio entram aqui sem mexer no corpo, que pode estar em cache
    this.body = { ...h.rig, bones: [...h.rig.bones], parent: [...h.rig.parent], at: [...h.rig.at] };
    this.root = run.group(name);
    const { bones, parent, at } = h.rig;
    bones.forEach((n, i) => {
      const up = parent[i];
      this.bones[n] = run.group(o.names?.[n] ?? title(n), {
        parent: up < 0 ? this.root : this.bones[bones[up]],
        at: up < 0 ? at[i] : M.sub(at[i], at[up]),
      });
    });
    const rest = (b: string) => at[bones.indexOf(b)];
    this.arms = { L: armRest(rest, 'L'), R: armRest(rest, 'R') };
    const top = rest('upperarm_L')[1] - 0.1 * this.arms.L.la;
    this.bulk = { side: 0, front: 0, back: 0, top };
    {
      const { mesh, j, w } = h.rig,
        own = ['spine', 'chest'].map((n) => bones.indexOf(n)),
        low = rest('spine')[1];
      for (let v = 0; v < mesh.nV; v++) {
        const y = mesh.P[3 * v + 1];
        if (y < low || y > top) continue;
        let s = 0;
        for (let q = 0; q < 4; q++) if (own.includes(j[4 * v + q])) s += w[4 * v + q];
        if (s < 0.6) continue;
        this.bulk.side = Math.max(this.bulk.side, Math.abs(mesh.P[3 * v]));
        this.bulk.front = Math.max(this.bulk.front, mesh.P[3 * v + 2]);
        this.bulk.back = Math.max(this.bulk.back, -mesh.P[3 * v + 2]);
      }
    }
    if (o.twist !== false)
      for (const s of ['L', 'R'] as const) {
        const { A, B, u, a, la, lb } = this.arms[s];
        // no ombro a manga não gira com o braço; no pulso ela gira tudo o que a palma gira
        this.roll(`upperarmTwist_${s}`, `upperarm_${s}`, M.add(A, M.mul(u, 0.04 * la)), `upperarm_${s}`, u, -1);
        this.roll(`upperarmTwist2_${s}`, `upperarm_${s}`, M.add(A, M.mul(u, 0.5 * la)), `upperarm_${s}`, u, -0.5);
        this.roll(`forearmTwist_${s}`, `forearm_${s}`, M.add(B, M.mul(a, 0.5 * lb)), `hand_${s}`, a, 0.5);
        this.roll(`forearmTwist2_${s}`, `forearm_${s}`, M.add(B, M.mul(a, 0.92 * lb)), `hand_${s}`, a, 1);
      }
  }
  private roll(name: string, parent: string, at: V3, of: string, axis: V3, share: number) {
    const i = this.body.bones.indexOf(parent);
    this.body.bones.push(name);
    this.body.parent.push(i);
    this.body.at.push(at);
    this.bones[name] = this.run.group(title(name), { parent: this.bones[parent], at: M.sub(at, this.body.at[i]) });
    this.rolls.push({ name, of, axis, share });
  }
  /** reparte o peso do braço e do antebraço com os ossos de torção, conforme a distância até a junta */
  private spread(p: V3, w: Record<string, number>) {
    for (const s of ['L', 'R'] as const) {
      const { A, B, u, a, la, lb } = this.arms[s];
      for (const [b, o, x, l, first] of [
        ['upperarm', A, u, la, true],
        ['forearm', B, a, lb, false],
      ] as [string, V3, V3, number, boolean][]) {
        const v = w[`${b}_${s}`];
        if (!v) continue;
        const t = 2 * M.clamp(M.dot(M.sub(p, o), x) / l),
          // três chapéus: junta de cima, meio e junta de baixo
          H = [Math.max(0, 1 - t), 1 - Math.abs(t - 1), Math.max(0, t - 1)],
          [bone, one, two] = first ? [H[2], H[0], H[1]] : [H[0], H[1], H[2]];
        w[`${b}_${s}`] = v * bone;
        w[`${b}Twist_${s}`] = v * one;
        w[`${b}Twist2_${s}`] = v * two;
      }
    }
  }
  bone(n: string): Piece {
    const b = this.bones[n];
    if (!b) throw new Error(`esqueleto: o osso "${n}" não existe. Use: ${Object.keys(this.bones).join(', ')}.`);
    return b;
  }
  /** nome da peça de um osso, para usar em anim() */
  id(n: string): string {
    return this.bone(n).name;
  }
  /**
   * Osso de apoio na junta de outro osso, que gira só uma parte do que ela gira (0,5 = metade): joelheira e cotoveleira ficam
   * na frente da dobra em vez de seguir a canela ou o antebraço. Entra em hold() e nos pesos de wear({edit}) como os outros.
   * Dê nomes terminados em _L e _R para as peças espelhadas. Nas animações de fora, sem trilha própria, ele segue o osso inteiro.
   */
  assist(name: string, bone: string, share = 0.5): this {
    const i = this.body.bones.indexOf(bone);
    this.bone(bone);
    if (this.bones[name]) throw new Error(`esqueleto: já existe um osso "${name}".`);
    this.body.bones.push(name);
    this.body.parent.push(i);
    this.body.at.push(this.body.at[i]);
    this.bones[name] = this.run.group(name, { parent: this.bone(bone) });
    this.aids.push({ name, bone, share });
    return this;
  }
  private list(L: string | Piece | (string | Piece)[]): Piece[] {
    return (Array.isArray(L) ? L : [L]).map((q) => (typeof q === 'string' ? this.run.get(q) : q));
  }
  /** pano, couro e pele: cada ponto passa a seguir os ossos do corpo que estão mais perto */
  wear(L: string | Piece | (string | Piece)[], o: WeighOpts = {}): this {
    for (const p of this.list(L)) {
      const W = p.matrix(),
        side = Math.sign(M.det3(W)),
        was = this.done.get(p.mesh);
      // a peça espelhada usa a mesma malha, com os ossos do outro lado
      if (was && was.side !== side) {
        p.mesh = was.mesh;
        p.rig = { joints: was.bones.map((i) => this.id(other(this.body.bones[i]))) };
        continue;
      }
      const src = p.mesh,
        edit = (p: V3, w: Record<string, number>, i: number) => {
          o.edit?.(p, w, i);
          if (this.rolls.length) this.spread(p, w);
        },
        q = tidy(weigh(src, this.body, { ...o, edit, M: M.mmul(o.M ?? M.ident(), W) }));
      this.done.set(src, { ...q, side });
      for (const s of ['L', 'R'] as const)
        if (q.bones.some((i) => /^(thumb|index|middle|ring|pinky)/.test(this.body.bones[i]) && this.body.bones[i].endsWith(s)))
          this.gloves[s].push(q.mesh.transform(W));
      p.mesh = q.mesh;
      p.rig = { joints: q.bones.map((i) => this.id(this.body.bones[i])) };
    }
    return this;
  }
  /** equipamento duro: vira filho do osso, sem sair do lugar */
  hold(bone: string | Piece, L: string | Piece | (string | Piece)[]): this {
    const b = typeof bone === 'string' ? (this.bones[bone] ?? this.run.get(bone)) : bone,
      B = b.matrix();
    for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10])
      if (Math.abs(B[k] - (k % 5 ? 0 : 1)) > 1e-6) throw new Error(`esqueleto: "${b.name}" está girado; prenda as peças antes de girar.`);
    for (let p of this.list(L)) {
      // quem já está num grupo leva o grupo inteiro
      while (p.parent) p = this.run.get(p.parent);
      if (p === this.root || p === b) continue;
      p.at = M.sub(p.at, [B[12], B[13], B[14]]);
      p.parent = b.name;
    }
    return this;
  }
  /** ponto vazio onde o jogo encaixa uma arma ou um objeto */
  socket(name: string, bone: string, at: V3, rotate: V3 = [0, 0, 0]): Piece {
    const B = this.bone(bone).matrix();
    return this.run.group(name, { parent: this.bone(bone), at: M.sub(at, [B[12], B[13], B[14]]), rotate });
  }
  /** medidas do esqueleto que os movimentos prontos usam */
  get build(): Build {
    return (this.size ??= new Build(this));
  }
  /** carne das mãos com a luva por cima, medida na malha que elas vestem; a pegada conta com isso para encostar sem atravessar */
  get flesh(): Flesh {
    if (!this.meat) {
      const s = this.gloves.R.length ? 'R' : 'L',
        at = (b: string) => this.body.at[this.body.bones.indexOf(b)];
      this.meat = measureHand(at, s, [this.body.mesh, ...this.gloves[s]]);
    }
    return this.meat;
  }
  set flesh(f: Flesh) {
    this.meat = f;
    this.size = undefined;
  }
  /**
   * Movimento pronto da biblioteca, com as medidas deste esqueleto: motion('Andar'), motion(['Parado', 'Correr', 'Mirar']),
   * motion('Recarregar', {seconds: 2, support: [0.25, 0.04]}). Nomes: Parado, Andar, Correr, Pular, Agachado, Acenar, Sinal de parar,
   * Sinal de avançar, Arma baixa, Andar com arma, Correr com arma, Mirar, Andar mirando, Agachado mirando, Atirar, Recarregar,
   * Sacar pistola, Mirar pistola, Atirar pistola, Guardar pistola.
   */
  motion(name: string | string[], o: MoveOpts = {}): this {
    for (const n of Array.isArray(name) ? name : [name]) addMove(this, n, o);
    return this;
  }
  /**
   * Encaixe na mão direita para arma longa, na posição em que os movimentos prontos a seguram: origem no centro da empunhadura,
   * x = cano, y = para cima, z = lado direito (os eixos dos modelos de arma). o = as medidas da arma, as mesmas dos movimentos: a mão
   * fecha até encostar na empunhadura, e o encaixe fica onde ela ficou.
   */
  gunSocket(name = 'Encaixe da arma', o: GunHold = {}): Piece {
    const m = socketFrame(this.build, new Posing(this), o);
    return this.socket(name, 'hand_R', [m[12], m[13], m[14]], eulerOf(m));
  }
  /**
   * Animação do corpo escrita como pose em função do tempo: clip('Andar', {seconds, loop}, (p, t, k) => { p.turn('spine', [5,0,0]); … }).
   * k vai de 0 a 1 ao longo do clipe. extra leva trilhas de outras peças, como em anim().
   */
  clip(
    name: string,
    o: { seconds: number; loop?: boolean; fps?: number; cues?: [number, string][]; extra?: Record<string, any[]> },
    f: (p: Posing, t: number, k: number) => void,
  ): Clip {
    const n = Math.max(1, Math.round(o.seconds * (o.fps ?? 30))),
      T: Record<string, any[]> = {},
      last: Record<string, V3> = {},
      C: ReturnType<Posing['carried']>[] = [],
      R = Array.from({ length: n + 1 }, (_, i) => {
        const p = new Posing(this),
          end = o.loop && i === n;
        f(p, end ? 0 : (o.seconds * i) / n, end ? 0 : i / n);
        C.push(p.carried());
        return p.keys();
      });
    // osso que só alguns quadros mexem fica no repouso nos outros, em vez de guardar o último giro
    const used = new Set(R.flatMap((r) => Object.keys(r)));
    R.forEach((r, i) => {
      for (const b of used) {
        const k = r[b] ?? { rot: [0, 0, 0] as V3 },
          q = last[b],
          moves = R.some((x) => x[b]?.at);
        // o giro continua do quadro anterior, sem dar a volta
        if (q) k.rot = follow(k.rot, q);
        last[b] = k.rot;
        (T[this.id(b)] ??= []).push([(o.seconds * i) / n, { rot: k.rot, ...(moves && { at: k.at ?? [0, 0, 0] }), ease: 'linear' }]);
      }
    });
    // peça solta levada pela mão: parada no lugar dela nos quadros em que ninguém a segura
    for (const b of new Set(C.flatMap((r) => Object.keys(r)))) {
      const blink = C.some((r) => r[b]?.show === false);
      let seen: boolean | null = null;
      C.forEach((r, i) => {
        const k = r[b] ?? { rot: ZERO, at: ZERO },
          q = last[b],
          show = k.show ?? true,
          rot = q ? follow(k.rot, q) : k.rot;
        last[b] = rot;
        (T[b] ??= []).push([(o.seconds * i) / n, { rot, at: k.at ?? ZERO, ...(blink && show !== seen && { show }), ease: 'linear' }]);
        seen = show;
      });
    }
    for (const b in T) {
      const K = T[b],
        still = K.every(
          ([, k]) =>
            k.show !== false && k.rot.every((x: number) => Math.abs(x) < 1e-3) && (k.at ?? ZERO).every((x: number) => Math.abs(x) < 1e-6),
        );
      if (still) delete T[b];
      else T[b] = shortest(K as [number, any][]);
    }
    return this.run.anim(name, { seconds: o.seconds, loop: o.loop, cues: o.cues }, { ...T, ...o.extra });
  }
}

const ZERO: V3 = [0, 0, 0];
/** quanto uma peça anda (metros) e gira (graus) a partir do repouso dela, e se aparece */
export interface PieceMove {
  at?: V3;
  rot?: V3;
  show?: boolean;
}

/** Uma pose sendo montada, em eixos do personagem: x para a esquerda dele, y para cima, z para a frente. */
export class Posing {
  private rig: Rig;
  private L: Record<string, M4> = {};
  private T: Record<string, V3> = {};
  private held: Record<string, M4> = {};
  private bits: Record<string, PieceMove> = {};
  /** esforço das juntas de cada braço no último alvo: abaixo de 1 é uma pose folgada */ effort: Record<Side, number> = { L: 0, R: 0 };
  constructor(rig: Rig) {
    this.rig = rig;
  }
  /** o personagem tem este osso? (jaw, tail1, wing1_L… só em criaturas) */
  has(bone: string): boolean {
    return !!this.rig.bones[bone];
  }
  /** este osso já foi mexido nesta pose? */
  moved(bone: string): boolean {
    return !!(this.L[bone] || this.T[bone]);
  }
  /** gira um osso em relação ao de cima, em graus (ou por uma matriz de giro); chamadas seguidas se somam */
  turn(bone: string, r: V3 | M4): this {
    this.rig.bone(bone);
    this.L[bone] = M.mmul(this.L[bone] ?? M.ident(), r.length === 3 ? M.rotationEuler(r as V3) : rot3(r as M4));
    return this;
  }
  /** o mesmo nos dois lados, espelhado: both('upperarm', [x, y, z]) */
  both(bone: string, r: V3): this {
    return this.turn(bone + '_L', r).turn(bone + '_R', [r[0], -r[1], -r[2]]);
  }
  /** leva o tronco a um giro do mundo, repartido entre a coluna e o peito: as pernas andam e a mira não balança */
  torso(r: V3 | M4, share = 0.5): this {
    const W = r.length === 3 ? M.rotationEuler(r as V3) : rot3(r as M4),
      d = M.mmul(M.invert(rot3(this.world('hips'))), W);
    delete this.L.spine;
    return this.turn('spine', part(d, share)).face('chest', W);
  }
  /** desloca o osso, em metros (quadril) */
  move(bone: string, d: V3): this {
    this.T[bone] = M.add(this.T[bone] ?? [0, 0, 0], d);
    return this;
  }
  private up(b: string): string | null {
    const { bones, parent } = this.rig.body,
      i = parent[bones.indexOf(b)];
    return i < 0 ? null : bones[i];
  }
  private rest(b: string): V3 {
    return this.rig.body.at[this.rig.body.bones.indexOf(b)];
  }
  /** matriz do osso no espaço do personagem, já com os de cima */
  world(b: string): M4 {
    const u = this.up(b),
      d = M.add(u ? M.sub(this.rest(b), this.rest(u)) : this.rest(b), this.T[b] ?? [0, 0, 0]),
      m = M.mmul(M.translation(d), this.L[b] ?? M.ident());
    return u ? M.mmul(this.world(u), m) : m;
  }
  /** onde está um ponto preso ao osso, dado na pose de repouso */
  point(b: string, p: V3): V3 {
    return M.xf(this.world(b), M.sub(p, this.rest(b)));
  }
  /** giro do osso em relação ao mundo, em graus (0 = como no repouso) */
  face(b: string, r: V3 | M4): this {
    const u = this.up(b),
      W = r.length === 3 ? M.rotationEuler(r as V3) : rot3(r as M4);
    this.L[b] = u ? M.mmul(M.invert(rot3(this.world(u))), W) : W;
    return this;
  }
  /**
   * Leva a ponta do membro até um alvo dobrando o joelho ou o cotovelo: reach('foot_L', [x,y,z], {pole:[0,0,1]}).
   * pole é o lado para onde a junta do meio aponta; face é o giro da ponta em relação ao mundo.
   */
  reach(tip: string, target: V3, o: { pole?: V3; face?: V3 | M4 } = {}): this {
    const mid = this.up(tip)!,
      top = this.up(mid)!,
      A0 = this.rest(top),
      B0 = this.rest(mid),
      C0 = this.rest(tip),
      A = this.point(top, A0),
      la = M.dist(A0, B0),
      lb = M.dist(B0, C0),
      d0 = M.sub(target, A),
      far = M.len(d0) || 1e-6,
      d = M.clamp(far, Math.abs(la - lb) + 1e-4, (la + lb) * 0.9995),
      dir = M.mul(d0, 1 / far);
    // dobra no repouso: é ela que diz para que lado o membro já aponta
    const r0 = M.sub(C0, A0),
      l0 = M.norm(r0),
      k0 = M.sub(B0, A0),
      s0 = M.sub(k0, M.mul(l0, M.dot(k0, l0))),
      pole = o.pole ?? (M.len(s0) > 1e-4 ? M.norm(s0) : [0, 0, 1]),
      s = M.norm(M.sub(pole, M.mul(dir, M.dot(pole, dir)))),
      a = (la * la + d * d - lb * lb) / (2 * d),
      h = Math.sqrt(Math.max(0, la * la - a * a)),
      B1 = M.add(A, M.add(M.mul(dir, a), M.mul(s, h))),
      C1 = M.add(A, M.mul(dir, d)),
      side0 = M.len(s0) > 1e-4 ? M.norm(s0) : M.norm(M.sub([0, 0, 1], M.mul(l0, l0[2]))),
      // a dobradiça é perpendicular ao membro e ao lado da dobra: os dois ossos giram em torno dela
      hinge0 = M.norm(M.cross(l0, side0)),
      hinge1 = M.norm(M.cross(dir, s)),
      frame = (u: V3, x: V3): M4 => {
        const y = M.norm(u);
        return M.fromFrame(x, y, M.cross(x, y), [0, 0, 0]);
      },
      aim = (u0: V3, u1: V3): M4 => M.mmul(frame(u1, hinge1), M.invert(frame(u0, hinge0)));
    this.face(top, aim(M.sub(B0, A0), M.sub(B1, A)));
    this.face(mid, aim(M.sub(C0, B0), M.sub(C1, B1)));
    if (o.face) this.face(tip, o.face);
    return this;
  }
  /** eixos da mão no repouso: para onde os dedos apontam e para onde a palma olha */
  private palm0(s: 'L' | 'R'): [V3, V3] {
    const q = (b: string) => this.rest(b + '_' + s),
      f = M.norm(M.sub(q('middle'), q('hand'))),
      n = M.norm(M.cross(f, M.sub(q('pinky'), q('index'))));
    return [f, s === 'R' ? n : M.mul(n, -1)];
  }
  /** giro da mão no mundo com os dedos apontados para fingers e a palma virada para palm (acertada para ficar de través) */
  handTurn(side: Side, fingers: V3, palm: V3): M4 {
    const T = (f: V3, n: V3) => {
        const a = M.norm(f),
          b = M.norm(M.sub(n, M.mul(a, M.dot(a, n))));
        return M.fromFrame(a, b, M.cross(a, b), [0, 0, 0]);
      },
      [f0, n0] = this.palm0(side);
    return M.mmul(T(fingers, palm), M.invert(T(f0, n0)));
  }
  /** vira a mão no mundo, sem mexer no braço: dedos apontados para fingers e palma virada para palm */
  hand(side: Side, fingers: V3, palm: V3): this {
    return this.face('hand_' + side, this.handTurn(side, fingers, palm));
  }
  /**
   * Leva a mão a um alvo como uma pessoa faria: o ombro vai junto quando falta alcance, o cotovelo procura o lado que não força
   * nenhuma junta, a palma vira pelo antebraço e o pulso não passa do limite humano. G.pole é para onde o cotovelo deve apontar, se
   * der. w = parte do caminho, saindo da pose atual ou do alvo from; no caminho cada junta vai de um ângulo ao outro.
   */
  arm(side: Side, G: HandGoal, o: { w?: number; from?: HandGoal; arc?: V3 } = {}): this {
    const w = o.w ?? 1,
      r = this.rig.arms[side],
      tip = 'hand_' + side,
      cl = 'clavicle_' + side,
      keep = this.L[cl],
      back = () => (keep ? (this.L[cl] = keep) : delete this.L[cl]),
      goal = (g: HandGoal) => {
        const R0 = this.handTurn(side, g.fingers, g.palm),
          chest = rot3(this.world('chest')),
          inside = this.inside(),
          turned = (a: number): [V3, M4] => {
            if (!a) return [g.at, R0];
            const T = M.rotationAxis(M.norm(g.free!.axis), a * M.DEG);
            return [M.add(g.free!.pivot, M.xf(T, M.sub(g.at, g.free!.pivot))), M.mmul(T, R0)];
          },
          solve = (a: number) => {
            const [at, R] = turned(a);
            return { at, ...solveArm(r, this.shoulder(side, at), at, R, g.pole, chest, inside) };
          };
        if (!g.free) return solve(0);
        // a mão escolhe o ângulo mais folgado em volta do que segura; a média pesada muda sem saltos entre quadros
        const E = [-1, -0.67, -0.33, 0, 0.33, 0.67, 1].map((u): [number, number] => {
            back();
            return [u * g.free!.range, solve(u * g.free!.range).strain + 0.4 * u * u];
          }),
          best = Math.min(...E.map((e) => e[1])),
          W = E.map((e) => Math.exp((best - e[1]) * 4)),
          sum = W.reduce((a, b) => a + b);
        back();
        return solve(E.reduce((a, e, i) => a + e[0] * W[i], 0) / sum);
      };
    if (w >= 1) {
      const q = goal(G);
      this.effort[side] = q.strain;
      return this.reach(tip, q.at, { pole: q.pole, face: q.hand });
    }
    // de onde sai: o outro alvo, ou o braço como está
    let from: V3, pole0: V3, a0: { turn: number; bend: number; side: number };
    if (o.from) {
      const q = goal(o.from);
      [from, pole0, a0] = [q.at, q.pole, q.angles];
    } else {
      const [A, B, C] = [this.point('upperarm_' + side, r.A), this.point('forearm_' + side, r.B), this.point(tip, r.C)],
        l = M.norm(M.sub(C, A)),
        e = M.sub(B, A);
      [from, pole0, a0] = [C, M.norm(M.sub(e, M.mul(l, M.dot(e, l)))), this.armAngles(side)];
    }
    back();
    const q = goal(G),
      at = M.add(M.mix(from, q.at, w), M.mul(o.arc ?? [0, 0, 0], Math.sin(Math.PI * M.clamp(w)))),
      mix = (k: 'turn' | 'bend' | 'side') => M.lerp(a0[k], q.angles[k], w);
    this.effort[side] = q.strain;
    back();
    this.shoulder(side, at);
    this.reach(tip, at, { pole: M.norm(M.mix(pole0, q.pole, w)) });
    const F = rot3(this.world('forearm_' + side)),
      [f, n, t] = wristAxes(M.xf(F, r.a), M.xf(F, r.k), r.g, { turn: mix('turn'), bend: mix('bend'), side: mix('side') }),
      zero: V3 = [0, 0, 0];
    return this.face(tip, M.mmul(M.fromFrame(f, n, t, zero), M.invert(M.fromFrame(r.f, r.n, r.t, zero))));
  }
  /** quanto um ponto do braço (com a grossura da manga) entra no tronco vestido */
  private inside(): (q: V3) => number {
    const { side, front, back, top } = this.rig.bulk,
      I = M.invert(this.world('chest')),
      c = this.rest('chest'),
      e = 0.16 * this.rig.arms.L.la,
      X = side + e,
      low = this.rest('spine')[1];
    return (q) => {
      const v = M.add(M.xf(I, q), c),
        Z = v[2] > 0 ? front + e : back + e,
        r = ((v[0] / X) ** 4 + (v[2] / Z) ** 4) ** 0.25,
        y = M.smoothstep(top + 0.09, top - 0.02, v[1]) * M.smoothstep(low - 0.1, low, v[1]);
      return y * Math.max(0, 1 - r) * Math.min(X, Z);
    };
  }
  /** falta braço para chegar em W: o ombro avança até uns 5 cm na direção dele; devolve onde a junta ficou */
  private shoulder(side: Side, W: V3): V3 {
    const r = this.rig.arms[side],
      cl = 'clavicle_' + side,
      long = r.la + r.lb,
      A = this.point('upperarm_' + side, r.A),
      max = 0.05 * (long / 0.448),
      // cresce sem quina a partir de 90 % do alcance
      far = (M.dist(W, A) - 0.95 * long) / (0.05 * long),
      lack = 0.05 * long * (far > 1 ? far : far > -1 ? ((far + 1) * (far + 1)) / 4 : 0);
    if (lack <= 0) return A;
    const c = this.point(cl, this.rest(cl)),
      x = M.sub(A, c),
      ax = M.cross(x, M.sub(W, A)),
      l = M.len(ax);
    if (l < 1e-6) return A;
    this.face(cl, M.mmul(M.rotationAxis(M.mul(ax, 1 / l), (max * Math.tanh(lack / max)) / M.len(x)), rot3(this.world(cl))));
    return this.point('upperarm_' + side, r.A);
  }
  /** ângulos do braço nesta pose, para conferir se cabem numa pessoa (limites em ARM_LIMITS) */
  armAngles(side: Side): ArmAngles {
    const r = this.rig.arms[side],
      R = this.world('forearm_' + side),
      H = this.world('hand_' + side),
      A = this.point('upperarm_' + side, r.A),
      B = this.point('forearm_' + side, r.B),
      C = this.point('hand_' + side, r.C),
      ax = (m: M4, v: V3) => M.xf(rot3(m), v);
    return {
      ...wristOf(ax(R, r.a), ax(R, r.k), ax(H, r.f), ax(H, r.n), ax(H, r.t)),
      elbow: 180 - M.angleBetween(M.sub(A, B), M.sub(C, B)) / M.DEG,
      roll: rollOf(M.mmul(M.invert(rot3(this.world('chest'))), rot3(this.world('upperarm_' + side))), r.u),
    };
  }
  /** dobra os dedos: curl('L', 0.8) ou curl('R', {index: 0, middle: 1, thumb: 0.5}); 0 = repouso, 1 = punho fechado, negativo estica */
  curl(side: Side, k: number | Partial<Record<Digit, number>>): this {
    for (const d of DIGITS) {
      const v = typeof k === 'number' ? k : (k[d] ?? 0),
        x = v ? bendAxis((b) => this.rest(b), side, d) : null;
      if (x)
        (d === 'thumb' ? [18, 34, 48] : [62, 82, 52]).forEach((g, i) =>
          this.turn(d + (i ? i + 1 : '') + '_' + side, M.rotationAxis(x, g * v * M.DEG)),
        );
    }
    return this;
  }
  /** dedos nos ângulos de uma pegada calculada; w = quanto dela, a partir do repouso */
  fingers(side: Side, C: Curls, w = 1): this {
    const H = this.rig.build.hand(side);
    for (const d of DIGITS) {
      const { bend, turn } = H.digits[d],
        [a, b, c, s] = C[d];
      this.turn(`${d}_${side}`, M.mmul(M.rotationAxis(turn, s * w * M.DEG), M.rotationAxis(bend, a * w * M.DEG)));
      this.turn(`${d}2_${side}`, M.rotationAxis(bend, b * w * M.DEG)).turn(`${d}3_${side}`, M.rotationAxis(bend, c * w * M.DEG));
    }
    return this;
  }
  /** pés no lugar em que estão no repouso, enquanto o quadril e o tronco se mexem (chame depois de mexer o quadril) */
  plant(): this {
    planted(this, this.rig.build);
    return this;
  }
  /** pé apoiado: x e z = lugar da sola; pitch > 0 levanta o calcanhar girando na ponta, < 0 a ponta girando no calcanhar; up = altura; toe = graus para fora */
  foot(side: 'L' | 'R', o: Parameters<typeof foot>[3]): this {
    foot(this, this.rig.build, side, o);
    return this;
  }
  /** leva a mão da pose atual (w = 0) ao alvo (w = 1): {at: pulso, fingers: direção dos dedos, palm: lado da palma, pole: para onde o cotovelo aponta} */
  goal(side: 'L' | 'R', w: number, g: HandGoal, arc?: V3): this {
    toGoal(this, this.rig.build, side, w, g, arc);
    return this;
  }
  /** aplica um movimento da biblioteca no instante t, para compor com outros */
  play(name: string, t = 0, o: MoveOpts = {}): this {
    const m = MOVES[name];
    if (!m) throw new Error(`esqueleto: não existe o movimento "${name}". Use: ${Object.keys(MOVES).join(', ')}.`);
    m.pose(this, t, this.rig, o);
    return this;
  }
  /** leva uma peça solta (presa a um osso ou a um encaixe) para um lugar do mundo neste quadro: a pistola que sai do coldre com a mão */
  carry(piece: string, world: M4): this {
    this.held[piece] = world;
    return this;
  }
  /** mexe numa peça em relação ao repouso dela: o ferrolho que recua, o gatilho que gira, o carregador que some na bolsa (show: false) */
  piece(name: string, o: PieceMove): this {
    this.bits[name] = { ...this.bits[name], ...o };
    return this;
  }
  /** onde está uma peça ou um osso neste quadro, com tudo o que os leva */
  place(name: string): M4 {
    if (this.held[name]) return this.held[name];
    const b = Object.keys(this.rig.bones).find((k) => this.rig.bones[k].name === name);
    if (b) return this.world(b);
    const q = this.rig.run.get(name),
      k = this.bits[name] ?? {},
      m = M.mmul(M.translation(M.add(q.at, k.at ?? ZERO)), M.mmul(M.rotationEuler(q.rot), M.rotationEuler(k.rot ?? ZERO)));
    return q.parent ? M.mmul(this.place(q.parent), m) : m;
  }
  /** outra pose que começa igual a esta: para saber onde a arma ficaria numa postura, sem mudar esta aqui */
  copy(): Posing {
    const p = new Posing(this.rig);
    [p.L, p.T, p.held, p.bits] = [{ ...this.L }, { ...this.T }, { ...this.held }, { ...this.bits }];
    return p;
  }
  /** uma pose em branco do mesmo esqueleto */
  blank(): Posing {
    return new Posing(this.rig);
  }
  /** estes ossos a caminho da pose A (w = 0) para a pose B (w = 1) */
  mix(A: Posing, B: Posing, w: number, bones: string[]): this {
    const I = M.ident();
    for (const b of bones) {
      const a = A.L[b] ?? I;
      this.L[b] = M.mmul(a, part(M.mmul(M.invert(a), B.L[b] ?? I), w));
      if (A.T[b] || B.T[b]) this.T[b] = M.mix(A.T[b] ?? ZERO, B.T[b] ?? ZERO, w);
    }
    return this;
  }
  /** trilhas das peças levadas ou mexidas, somadas ao repouso delas */
  carried(): Record<string, { rot: V3; at?: V3; show?: boolean }> {
    const r: Record<string, { rot: V3; at?: V3; show?: boolean }> = {};
    for (const n in this.bits) r[n] = { rot: ZERO, at: ZERO, ...this.bits[n] };
    for (const n in this.held) {
      const q = this.rig.run.get(n);
      if (!q.parent) throw new Error(`esqueleto: "${n}" precisa estar presa a um osso com hold() para ir para a mão.`);
      const m = M.mmul(M.invert(this.place(q.parent)), this.held[n]);
      r[n] = {
        ...r[n],
        rot: eulerOf(M.mmul(M.invert(M.rotationEuler(q.rot)), rot3(m))),
        at: M.sub([m[12], m[13], m[14]], q.at),
      };
    }
    return r;
  }
  /** chaves de cada osso mexido: giro local e deslocamento */
  keys(): Record<string, { rot: V3; at?: V3 }> {
    // o apoio é filho da junta: desfaz a parte do giro que não lhe cabe
    for (const { name, bone, share } of this.rig.aids) if (this.L[bone] && !this.L[name]) this.L[name] = part(this.L[bone], share - 1);
    for (const { name, of, axis, share } of this.rig.rolls) {
      if (!this.L[of] || this.L[name]) continue;
      const m = this.L[of],
        // braço quase todo para cima: aí não se separa mais giro de dobra
        tilt = M.angleBetween(M.xf(rot3(m), axis), axis) / M.DEG,
        a = rollOf(m, axis) * share * (1 - M.smoothstep(135, 172, tilt));
      if (Math.abs(a) > 0.01) this.L[name] = M.rotationAxis(axis, a * M.DEG);
    }
    const r: Record<string, { rot: V3; at?: V3 }> = {};
    for (const b of new Set([...Object.keys(this.L), ...Object.keys(this.T)]))
      r[b] = { rot: this.L[b] ? eulerOf(this.L[b]) : [0, 0, 0], ...(this.T[b] && { at: this.T[b] }) };
    return r;
  }
}
