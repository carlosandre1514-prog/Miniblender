/**
 * Manejo de arma: quem manda é a arma. Ela vai para o ombro, para a prontidão ou para perto do rosto na recarga, e o tronco, os ombros,
 * a cabeça e os dois braços se ajeitam em volta dela dentro do que uma pessoa consegue (corpo.js e braco.js). As pernas continuam vindo
 * dos clipes.
 */
import * as T from './lib/tres.js';
import { crescido, crescimento, torcao, vezes } from './braco.js';
import { contra, Corpo, entre, euler, LUGAR, TAMANHO } from './corpo.js';

const LADO = { L: 'Left', R: 'Right' },
  DEDOS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'],
  JUNTAS = ['Proximal', 'Intermediate', 'Distal'],
  /** nomes curtos da primeira junta de cada dedo */
  BASE = { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Little' },
  no = (b) => {
    const m = /^(thumb|index|middle|ring|pinky)_([LR])$/.exec(b);
    return m ? LADO[m[2]] + BASE[m[1]] + 'Proximal' : b;
  },
  /** de que parte do braço é um osso: 0 braço, 1 antebraço, 2 do pulso em diante; −1 = de fora */
  parte = (n) => {
    const l = /_L$|^Left/.test(n) ? 'L' : 'R';
    if (/^upperarm_|UpperArm/.test(n)) return [0, l];
    if (/^forearm_|LowerArm|^Apoio_do_cotovelo/.test(n)) return [1, l];
    if (/^hand_|Thumb|Index|Middle|Ring|Little|Encaixe_da_mao/.test(n)) return [2, l];
    return [-1, l];
  };

/** lugar e giro de cada osso no repouso, na medida da própria malha */
function repouso(S) {
  const p = {},
    q = {},
    m = new T.Matrix4(),
    e = new T.Vector3();
  let u = 1;
  S.bones.forEach((b, i) => {
    m.copy(S.boneInverses[i]).invert();
    const a = new T.Vector3(),
      g = new T.Quaternion();
    m.decompose(a, g, e);
    u = e.x;
    p[b.name] = a.toArray();
    q[b.name] = g.toArray();
  });
  return { p, q, u };
}
/** estica os braços de uma malha com esqueleto até o tamanho dos de uma pessoa (braco.js). Devolve quanto cada osso andou, em metros */
export function alonga(malhas) {
  const feitos = new Set();
  let andou = null;
  for (const v of malhas) {
    if (!v.isSkinnedMesh) continue;
    const S = v.skeleton,
      R = (S.repouso ??= repouso(S)),
      em = (b) => R.p[no(b)],
      f = { L: crescimento(em, 'L'), R: crescimento(em, 'R') },
      P = S.bones.map((b) => parte(b.name)),
      d = [0, 0, 0];
    if (!feitos.has(v.geometry)) {
      feitos.add(v.geometry);
      const { position: X, skinIndex: J, skinWeight: W } = v.geometry.attributes;
      for (let i = 0; i < X.count; i++) {
        let dx = 0,
          dy = 0,
          dz = 0,
          mexe = false;
        for (let c = 0; c < 4; c++) {
          const [k, l] = P[J.getComponent(i, c)];
          if (k < 0) continue;
          const w = W.getComponent(i, c);
          if (!w) continue;
          f[l](d, k, X.getX(i), X.getY(i), X.getZ(i));
          dx += w * d[0];
          dy += w * d[1];
          dz += w * d[2];
          mexe = true;
        }
        if (mexe) X.setXYZ(i, X.getX(i) + dx, X.getY(i) + dy, X.getZ(i) + dz);
      }
      X.needsUpdate = true;
      v.geometry.computeBoundingSphere();
    }
    if (!feitos.has(S)) {
      feitos.add(S);
      const t = new T.Matrix4(),
        r = {};
      S.bones.forEach((b, i) => {
        const [k, l] = P[i];
        r[b.name] = [0, 0, 0];
        if (k < 0) return;
        f[l](d, k, ...R.p[b.name]);
        S.boneInverses[i].multiply(t.makeTranslation(-d[0], -d[1], -d[2]));
        r[b.name] = d.map((x) => x / R.u);
      });
      andou ??= { r, q: R.q };
    }
  }
  return andou;
}

const Q = () => [0, 0, 0, 1],
  V = () => [0, 0, 0];
/** giro a caminho do repouso: k = 1 inteiro, 0 = nenhum */
function pedaco(o, q, k) {
  const w = q[3] < 0 ? -q[3] : q[3],
    s = q[3] < 0 ? -1 : 1,
    a = Math.acos(Math.min(1, w)),
    n = a < 1e-6 ? k : Math.sin(a * k) / Math.sin(a);
  o[0] = q[0] * s * n;
  o[1] = q[1] * s * n;
  o[2] = q[2] * s * n;
  o[3] = Math.cos(a * k);
  return o;
}
const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const A = Q(),
  B = Q(),
  D = Q();

export class Manejo {
  constructor(op) {
    this.op = op;
    const o = op.o,
      malhas = op.malhas.filter((m) => m.isSkinnedMesh),
      S = malhas[0].skeleton,
      R = (S.repouso ??= repouso(S)),
      quadril = o.hips.getWorldPosition(new T.Vector3()).toArray(),
      em = (b) => R.p[no(b)].map((x, i) => (x - R.p.hips[i]) / R.u + quadril[i]);
    this.corpo = new Corpo(crescido(em));
    const m = alonga(malhas),
      q = new T.Quaternion(),
      e = new T.Vector3();
    // os ossos do braço andam com a malha
    for (const b of S.bones) {
      const p = b.parent?.name;
      if (!m.r[p] || !m.r[b.name]) continue;
      e.fromArray(m.r[b.name]).sub(new T.Vector3().fromArray(m.r[p]));
      if (e.lengthSq() > 1e-12) b.position.add(e.applyQuaternion(q.fromArray(m.q[p]).invert()));
    }
    /** giro de cada osso no repouso */
    this.g = m.q;
    this.dedo = {};
    this.apoio = {};
    for (const l of ['L', 'R']) {
      this.dedo[l] = DEDOS.flatMap((d) => JUNTAS.map((j) => o[LADO[l] + d + j]));
      this.apoio[l] = {
        braco: [
          [o[LADO[l] + 'UpperArmTwist'], -1],
          [o[LADO[l] + 'UpperArmTwist2'], -0.5],
        ],
        antebraco: [
          [o[LADO[l] + 'LowerArmTwist'], 0.5],
          [o[LADO[l] + 'LowerArmTwist2'], 1],
        ],
        cotovelo: o['Apoio_do_cotovelo_' + l],
      };
    }
    this.v = new Float64Array(TAMANHO);
    this.s = { vira: 0, tomba: 0, inclina: 0, sobe: 0, recuo: 0, sobeCano: 0 };
    this.olha = { yaw: 0, pitch: 0 };
    this.m = new T.Matrix4();
    this.mq = new T.Quaternion();
    this.mv = new T.Vector3();
    this.um = new T.Vector3(1, 1, 1);
    this.P = { L: V(), R: V() };
    this.G = { L: Q(), R: Q() };
    this.dedos = { L: Array.from({ length: 15 }, Q), R: Array.from({ length: 15 }, Q) };
    /** giro do osso da mão no repouso, ao contrário */
    this.iMao = { L: contra(Q(), this.g.hand_L), R: contra(Q(), this.g.hand_R) };
  }
  /** lê o quadril que o clipe das pernas deixou, nos eixos do corpo */
  leQuadril() {
    const { op, corpo } = this,
      h = op.o.hips;
    h.updateWorldMatrix(true, false);
    this.m.copy(op.raiz.matrixWorld).invert().multiply(h.matrixWorld);
    this.m.decompose(this.mv, this.mq, new T.Vector3());
    this.mv.toArray(corpo.quadrilP);
    this.mq.toArray(A);
    contra(B, this.g.hips);
    vezes(corpo.quadrilQ, A, B);
  }
  /** escreve num osso o giro G (nos eixos do corpo), sendo F o giro do osso de cima */
  osso(b, G, F, cima) {
    contra(A, this.g[cima]);
    contra(B, F);
    vezes(D, A, B);
    vezes(A, D, G);
    vezes(D, A, this.g[b]);
    this.op.o[b].quaternion.set(D[0], D[1], D[2], D[3]);
  }
  /** giro próprio de um osso de torção: parte do que o osso ref gira em torno do eixo */
  torce(L, cima, eixo, local) {
    const t = torcao(local, eixo),
      // braço quase todo para cima: aí não se separa mais giro de dobra
      e = this.eixo(local, eixo),
      k = 1 - suave(135, 172, (Math.acos(Math.max(-1, Math.min(1, e))) * 180) / Math.PI);
    for (const [b, f] of L) {
      if (!b) continue;
      const a = (t * f * k * Math.PI) / 360,
        s = Math.sin(a);
      A[0] = eixo[0] * s;
      A[1] = eixo[1] * s;
      A[2] = eixo[2] * s;
      A[3] = Math.cos(a);
      this.noLocal(b, A, cima);
    }
  }
  /** cosseno entre o eixo e ele girado */
  eixo(q, u) {
    const d = q[0] * u[0] + q[1] * u[1] + q[2] * u[2];
    return 2 * (d * d + q[3] * q[3]) - 1;
  }
  /** escreve um giro dado nos eixos do corpo num osso filho de cima que no repouso não gira em relação a ele */
  noLocal(b, q, cima) {
    contra(B, this.g[cima]);
    vezes(D, B, q);
    vezes(B, D, this.g[cima]);
    b.quaternion.set(B[0], B[1], B[2], B[3]);
  }
  /** passa a pose do corpo para os ossos */
  escreve() {
    const { corpo } = this,
      { q } = corpo;
    this.osso('spine', q.spine, corpo.quadrilQ, 'hips');
    this.osso('chest', q.chest, q.spine, 'spine');
    this.osso('neck', q.neck, q.chest, 'chest');
    this.osso('head', q.head, q.neck, 'neck');
    for (const l of ['L', 'R']) {
      const b = corpo.braco[l],
        c = q['clavicle_' + l],
        S = this.apoio[l],
        X = this.X ?? (this.X = Q()),
        Y = this.Y ?? (this.Y = Q());
      this.osso('clavicle_' + l, c, q.chest, 'chest');
      this.osso('upperarm_' + l, b.q1, c, 'clavicle_' + l);
      this.osso('forearm_' + l, b.q2, b.q1, 'upperarm_' + l);
      this.osso('hand_' + l, b.q3, b.q2, 'forearm_' + l);
      vezes(Y, contra(X, c), b.q1);
      this.torce(S.braco, 'upperarm_' + l, b.u, Y);
      vezes(Y, contra(X, b.q2), b.q3);
      this.torce(S.antebraco, 'forearm_' + l, b.a, Y);
      if (S.cotovelo) {
        vezes(Y, contra(X, b.q1), b.q2);
        pedaco(X, Y, -0.5);
        this.noLocal(S.cotovelo, X, 'forearm_' + l);
      }
      const L = this.dedo[l],
        F = this.dedos[l];
      for (let i = 0; i < 15; i++) L[i].quaternion.set(F[i][0], F[i][1], F[i][2], F[i][3]);
    }
  }
  /** uma mão numa pegada da arma */
  segura(l, g) {
    this.corpo.naArma(this.P[l], this.G[l], g, this.iMao[l]);
    for (let i = 0; i < 15; i++) for (let k = 0; k < 4; k++) this.dedos[l][i][k] = g.d[i][k];
  }
  /** matriz da arma no mundo */
  matriz(M) {
    const { corpo, op } = this;
    this.m.compose(this.mv.fromArray(corpo.armaP), this.mq.fromArray(corpo.armaQ), this.um);
    return M.copy(op.raiz.matrixWorld).multiply(this.m);
  }
}
export { entre, euler, LUGAR };
