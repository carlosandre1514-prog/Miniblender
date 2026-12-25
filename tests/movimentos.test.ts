import { beforeAll, describe, expect, test } from 'vitest';
import { poseAt } from '../src/doc/anim.ts';
import * as M from '../src/kernel/math.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { MOVES } from '../src/runtime/moves.ts';
import { loadHuman } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadHuman();
});
type Res = Awaited<ReturnType<typeof execute>>;
/** esqueleto sem malha, com pistola no coldre e encaixe de arma, e todos os movimentos da biblioteca */
const make = (height: number) =>
  execute(
    {
      code: `const h = human({ height: ${height}, subdiv: 0, suit: true }); const r = rig('Boneco', h), c = h.joints.thigh_R;
  add('Pistola', box(0.02, 0.18, 0.03), 'steel', { at: [c[0] - 0.12, c[1], c[2]] }); r.hold('thigh_R', 'Pistola'); r.gunSocket();
  r.motion(Object.keys(${JSON.stringify(Object.fromEntries(Object.keys(MOVES).map((k) => [k, 1])))}), { pistol: 'Pistola', holster: { at: [c[0] - 0.12, c[1] + 0.1, c[2] - 0.05], barrel: [0, -1, 0], up: [0, 0, 1] } });`,
      params: {},
    },
    () => {},
  );
/** matriz no mundo de cada nó no instante t de um clipe */
function at(r: Res, clip: string, t: number) {
  const pose = poseAt(
      r.anims.find((a) => a.name === clip)!,
      t,
    ),
    by = new Map(r.objs.map((o) => [o.id, o])),
    memo = new Map<string, M.M4>();
  const w = (id: string): M.M4 => {
    const ja = memo.get(id);
    if (ja) return ja;
    const o = by.get(id)!,
      p = pose.get(id),
      m = M.mmul(M.translation(M.add(o.at, p?.at ?? [0, 0, 0])), M.rotationEuler(M.add(o.rot, p?.rot ?? [0, 0, 0]))),
      q = o.parent ? M.mmul(w(o.parent), m) : m;
    memo.set(id, q);
    return q;
  };
  return { m: w, p: (id: string) => w(id).slice(12, 15) as M.V3 };
}
const deg = (a: M.V3, b: M.V3) => M.angleBetween(a, b) / M.DEG;

for (const altura of [1.8, 1.52])
  describe(`movimentos prontos em ${altura} m`, () => {
    let r: Res;
    beforeAll(async () => {
      r = await make(altura);
    });
    test('todos existem, sem número inválido, com marcas dentro do tempo', () => {
      expect(r.anims.map((a) => a.name)).toEqual(Object.keys(MOVES));
      for (const a of r.anims) {
        expect(a.seconds).toBe(MOVES[a.name].seconds);
        for (const [t] of a.cues ?? []) expect(t).toBeLessThanOrEqual(a.seconds);
        for (const t of [0, a.seconds * 0.37, a.seconds])
          for (const o of r.objs) expect(at(r, a.name, t).m(o.id).every(Number.isFinite), a.name).toBe(true);
      }
    });
    test('ciclos fecham sem salto e joelhos e cotovelos não dobram ao contrário', () => {
      for (const a of r.anims) {
        const A = at(r, a.name, 0),
          B = at(r, a.name, a.seconds - 1e-6);
        if (a.loop)
          for (const o of ['Head', 'LeftFoot', 'RightHand', 'RightToes'])
            expect(M.dist(A.p(o), B.p(o)), a.name + ' ' + o).toBeLessThan(0.004);
        for (let i = 0; i <= 12; i++) {
          const q = at(r, a.name, (a.seconds * i) / 12);
          for (const s of ['Left', 'Right']) {
            const [quadril, joelho, pe] = ['UpperLeg', 'LowerLeg', 'Foot'].map((x) => q.p(s + x)),
              frente = q.m(s + 'UpperLeg').slice(8, 11) as M.V3,
              meio = M.sub(joelho, M.mix(quadril, pe, 0.5));
            // o joelho fica à frente da linha quadril–tornozelo, visto da coxa
            expect(M.dot(meio, frente), `${a.name} ${s} joelho em ${i}`).toBeGreaterThan(-0.004 * altura);
            const dobra = 180 - deg(M.sub(quadril, joelho), M.sub(pe, joelho));
            expect(dobra, a.name).toBeLessThan(150);
          }
        }
      }
    });
    test('pé de apoio não escorrega nem atravessa o chão', () => {
      const chao = at(r, 'Parado', 0).p('LeftFoot')[1];
      for (const [nome, apoio] of [
        ['Andar', 0.61],
        ['Correr', 0.34],
        ['Andar mirando', 0.64],
      ] as const) {
        const T = MOVES[nome].seconds,
          z = [0.2, 0.3, 0.4].map((k) => at(r, nome, k * apoio * T).p('LeftFoot'));
        // no apoio o chão corre para trás em velocidade constante
        const v1 = z[0][2] - z[1][2],
          v2 = z[1][2] - z[2][2];
        expect(v1, nome).toBeGreaterThan(0.02);
        expect(Math.abs(v1 - v2), nome).toBeLessThan(0.006);
        for (const p of z) expect(Math.abs(p[1] - chao), nome).toBeLessThan(0.004);
        for (let i = 0; i < 20; i++)
          for (const s of ['LeftFoot', 'RightFoot']) expect(at(r, nome, (T * i) / 20).p(s)[1], nome).toBeGreaterThan(chao - 0.012);
      }
      const p = at(r, 'Pular', 0.58);
      expect(Math.min(p.p('LeftToes')[1], p.p('RightToes')[1])).toBeGreaterThan(0.2 * altura * 0.5);
    });
    test('arma longa: cano para a frente, reta, na altura do olho, com as duas mãos nela', () => {
      for (const nome of ['Mirar', 'Andar mirando', 'Agachado mirando']) {
        const q = at(r, nome, 0.4),
          s = q.m('Encaixe da arma'),
          cano = s.slice(0, 3) as M.V3,
          cima = s.slice(4, 7) as M.V3;
        expect(deg(cano, [0, 0, 1]), nome).toBeLessThan(1.5);
        expect(deg(cima, [0, 1, 0]), nome).toBeLessThan(1.5);
        const apoio = M.xf(M.invert(s), q.p('LeftHand'));
        expect(apoio[0], nome).toBeGreaterThan(0.06);
        expect(Math.hypot(apoio[1], apoio[2]), nome).toBeLessThan(0.12);
        expect(M.dist(q.p('RightHand'), q.p('Encaixe da arma')), nome).toBeLessThan(0.12);
        expect(Math.abs(q.p('Head')[1] - q.p('Encaixe da arma')[1]), nome).toBeLessThan(0.16);
      }
    });
    test('pistola sai do coldre com a mão e volta para o mesmo lugar', () => {
      const casa = r.objs.find((o) => o.id === 'Pistola')!.at,
        // onde ela está em relação à coxa, que leva o coldre
        noColdre = (clip: string, t: number) => {
          const q = at(r, clip, t);
          return M.dist(M.xf(M.invert(q.m('RightUpperLeg')), q.p('Pistola')), casa);
        },
        // empunhadura no espaço da peça
        punho = (q: ReturnType<typeof at>) => M.xf(q.m('Pistola'), [0, 0.1, -0.05]),
        fim = at(r, 'Sacar pistola', 1.05);
      expect(noColdre('Sacar pistola', 0.2)).toBeLessThan(1e-4);
      expect(noColdre('Sacar pistola', 0.6)).toBeGreaterThan(0.1);
      expect(noColdre('Guardar pistola', 1.3)).toBeLessThan(1e-4);
      expect(M.dist(fim.p('Pistola'), at(r, 'Mirar pistola', 0).p('Pistola'))).toBeLessThan(0.004);
      for (const t of [0.4, 0.6, 0.8, 1.05]) {
        const q = at(r, 'Sacar pistola', t);
        expect(M.dist(punho(q), q.p('RightHand')), `mão em ${t}`).toBeLessThan(0.12);
      }
      const cano = M.sub(M.xf(fim.m('Pistola'), [0, -1, 0]), fim.p('Pistola'));
      expect(deg(cano, [0, 0, 1])).toBeLessThan(3);
    });
  });
test('movimento que não existe é explicado com a lista', async () => {
  await expect(
    execute({ code: `const h = human({ height: 1.8, subdiv: 0, suit: true }); rig('B', h).motion('Voar')`, params: {} }, () => {}),
  ).rejects.toThrow(/não existe o movimento "Voar".*Andar/s);
});
