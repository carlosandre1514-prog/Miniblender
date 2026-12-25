/** Esqueleto de personagem na cena: ossos com nome de motor de jogo, roupa que dobra e equipamento preso. */
import type { Human } from '../kernel/human.ts';
import * as M from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';
import { type Body, type WeighOpts, tidy, weigh } from '../kernel/rig.ts';
import type { Clip } from '../doc/anim.ts';
import { addMove, Build, foot, type HandGoal, MOVES, type MoveOpts, planted, socketFrame, toGoal } from './moves.ts';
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
const title = (n: string) => {
  const [k, s] = n.split('_');
  return (s === 'L' ? 'Left' : s === 'R' ? 'Right' : '') + TITLE[k];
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
/** ângulos em graus na ordem ZYX, a do estúdio */
export const eulerOf = (m: M4): V3 => {
  const y = Math.asin(M.clamp(-m[2], -1, 1)),
    flat = Math.abs(m[2]) > 0.999999;
  return [(flat ? Math.atan2(-m[9], m[5]) : Math.atan2(m[6], m[10])) / M.DEG, y / M.DEG, (flat ? 0 : Math.atan2(m[1], m[0])) / M.DEG];
};

export interface RigOpts {
  /** troca o nome de um osso: {hips:'Quadril'} */ names?: Record<string, string>;
}
export class Rig {
  run: Run;
  body: Body;
  root: Piece;
  /** peça que representa cada osso: hips, spine, chest, neck, head, upperarm_L… */ bones: Record<string, Piece> = {};
  /** ossos de apoio: seguem uma junta e giram só parte do que ela gira */ aids: { name: string; bone: string; share: number }[] = [];
  private size?: Build;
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
        q = tidy(weigh(src, this.body, { ...o, M: M.mmul(o.M ?? M.ident(), W) }));
      this.done.set(src, { ...q, side });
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
   * x = cano, y = para cima, z = lado direito (os eixos dos modelos de arma).
   */
  gunSocket(name = 'Encaixe da arma'): Piece {
    const m = socketFrame(this.build, new Posing(this));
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
      C: Record<string, { rot: V3; at?: V3 }>[] = [],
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
        if (q) for (let c = 0; c < 3; c++) k.rot[c] += 360 * Math.round((q[c] - k.rot[c]) / 360);
        last[b] = k.rot;
        (T[this.id(b)] ??= []).push([(o.seconds * i) / n, { rot: k.rot, ...(moves && { at: k.at ?? [0, 0, 0] }), ease: 'linear' }]);
      }
    });
    // peça solta levada pela mão: parada no lugar dela nos quadros em que ninguém a segura
    for (const b of new Set(C.flatMap((r) => Object.keys(r))))
      C.forEach((r, i) => {
        const k = r[b] ?? { rot: [0, 0, 0] as V3, at: [0, 0, 0] as V3 },
          q = last[b];
        if (q) for (let c = 0; c < 3; c++) k.rot[c] += 360 * Math.round((q[c] - k.rot[c]) / 360);
        last[b] = k.rot;
        (T[b] ??= []).push([(o.seconds * i) / n, { rot: k.rot, at: k.at, ease: 'linear' }]);
      });
    for (const b in T) {
      const K = T[b],
        still = K.every(
          ([, k]) => k.rot.every((x: number) => Math.abs(x) < 1e-3) && (k.at ?? [0, 0, 0]).every((x: number) => Math.abs(x) < 1e-6),
        );
      if (still) delete T[b];
    }
    return this.run.anim(name, { seconds: o.seconds, loop: o.loop, cues: o.cues }, { ...T, ...o.extra });
  }
}

/** Uma pose sendo montada, em eixos do personagem: x para a esquerda dele, y para cima, z para a frente. */
export class Posing {
  private rig: Rig;
  private L: Record<string, M4> = {};
  private T: Record<string, V3> = {};
  private held: Record<string, M4> = {};
  constructor(rig: Rig) {
    this.rig = rig;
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
  /** vira a mão no mundo: dedos apontados para fingers e palma virada para palm (acertada para ficar de través) */
  hand(side: 'L' | 'R', fingers: V3, palm: V3): this {
    const T = (f: V3, n: V3) => {
        const a = M.norm(f),
          b = M.norm(M.sub(n, M.mul(a, M.dot(a, n))));
        return M.fromFrame(a, b, M.cross(a, b), [0, 0, 0]);
      },
      [f0, n0] = this.palm0(side);
    return this.face('hand_' + side, M.mmul(T(fingers, palm), M.invert(T(f0, n0))));
  }
  /** dobra os dedos: curl('L', 0.8) ou curl('R', {index: 0, middle: 1, thumb: 0.5}); 0 = repouso, 1 = punho fechado, negativo estica */
  curl(side: 'L' | 'R', k: number | Partial<Record<'thumb' | 'index' | 'middle' | 'ring' | 'pinky', number>>): this {
    const [, n0] = this.palm0(side);
    for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
      const v = typeof k === 'number' ? k : (k[d] ?? 0);
      if (!v) continue;
      const [a, b, c] = ['', '2', '3'].map((i) => this.rest(d + i + '_' + side)),
        u = M.norm(M.sub(b, a)),
        // polegar fecha para a base do anelar; os outros, para a palma
        q = M.norm(M.cross(u, d === 'thumb' ? M.sub(this.rest('ring_' + side), c) : n0)),
        x = M.cross(u, M.norm(M.sub(c, b))),
        // a dobra que o dedo já tem no repouso é a melhor pista do eixo, quando ele não está quase reto
        axis = M.len(x) > 0.12 && M.dot(M.norm(x), q) > 0.7 ? M.norm(x) : q;
      (d === 'thumb' ? [18, 34, 48] : [62, 82, 52]).forEach((g, i) =>
        this.turn(d + (i ? i + 1 : '') + '_' + side, M.rotationAxis(axis, g * v * M.DEG)),
      );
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
  /** leva uma peça solta (presa a um osso) para um lugar do mundo neste quadro: a pistola que sai do coldre com a mão */
  carry(piece: string, world: M4): this {
    this.held[piece] = world;
    return this;
  }
  /** trilhas das peças levadas, em relação ao osso em que estão presas */
  carried(): Record<string, { rot: V3; at?: V3 }> {
    const r: Record<string, { rot: V3; at?: V3 }> = {};
    for (const n in this.held) {
      const q = this.rig.run.get(n),
        b = Object.keys(this.rig.bones).find((k) => this.rig.bones[k].name === q.parent);
      if (!b) throw new Error(`esqueleto: "${n}" precisa estar presa a um osso com hold() para ir para a mão.`);
      const m = M.mmul(M.invert(this.world(b)), this.held[n]),
        e = eulerOf(m);
      r[n] = { rot: M.sub(e, q.rot), at: M.sub([m[12], m[13], m[14]], q.at) };
    }
    return r;
  }
  /** chaves de cada osso mexido: giro local e deslocamento */
  keys(): Record<string, { rot: V3; at?: V3 }> {
    // o apoio é filho da junta: desfaz a parte do giro que não lhe cabe
    for (const { name, bone, share } of this.rig.aids) if (this.L[bone] && !this.L[name]) this.L[name] = part(this.L[bone], share - 1);
    const r: Record<string, { rot: V3; at?: V3 }> = {};
    for (const b of new Set([...Object.keys(this.L), ...Object.keys(this.T)]))
      r[b] = { rot: this.L[b] ? eulerOf(this.L[b]) : [0, 0, 0], ...(this.T[b] && { at: this.T[b] }) };
    return r;
  }
}
