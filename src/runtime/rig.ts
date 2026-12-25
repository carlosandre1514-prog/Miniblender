/** Esqueleto de personagem na cena: ossos com nome de motor de jogo, roupa que dobra e equipamento preso. */
import type { Human } from '../kernel/human.ts';
import * as M from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';
import { type Body, type WeighOpts, tidy, weigh } from '../kernel/rig.ts';
import type { Clip } from '../doc/anim.ts';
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
  private done = new Map<Mesh, { mesh: Mesh; bones: number[]; side: number }>();
  constructor(run: Run, name: string, h: Human, o: RigOpts = {}) {
    this.run = run;
    this.body = h.rig;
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
      last: Record<string, V3> = {};
    for (let i = 0; i <= n; i++) {
      const t = (o.seconds * i) / n,
        p = new Posing(this);
      f(p, o.loop && i === n ? 0 : t, o.loop && i === n ? 0 : i / n);
      const r = p.keys();
      for (const b in r) {
        const k = r[b],
          q = last[b];
        // o giro continua do quadro anterior, sem dar a volta
        if (q) for (let c = 0; c < 3; c++) k.rot[c] += 360 * Math.round((q[c] - k.rot[c]) / 360);
        last[b] = k.rot;
        (T[this.id(b)] ??= []).push([t, { rot: k.rot, ...(k.at && { at: k.at }), ease: 'linear' }]);
      }
    }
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
  constructor(rig: Rig) {
    this.rig = rig;
  }
  /** gira um osso em relação ao de cima, em graus; chamadas seguidas se somam */
  turn(bone: string, r: V3): this {
    this.rig.bone(bone);
    this.L[bone] = M.mmul(this.L[bone] ?? M.ident(), M.rotationEuler(r));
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
  reach(tip: string, target: V3, o: { pole?: V3; face?: V3 } = {}): this {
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
  /** chaves de cada osso mexido: giro local e deslocamento */
  keys(): Record<string, { rot: V3; at?: V3 }> {
    const r: Record<string, { rot: V3; at?: V3 }> = {};
    for (const b of new Set([...Object.keys(this.L), ...Object.keys(this.T)]))
      r[b] = { rot: this.L[b] ? eulerOf(this.L[b]) : [0, 0, 0], ...(this.T[b] && { at: this.T[b] }) };
    return r;
  }
}
