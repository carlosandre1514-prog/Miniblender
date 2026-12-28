/**
 * Manejo de arma: quem manda é a arma. Ela vai para o ombro, para a prontidão ou para perto do rosto na recarga, e o tronco, os ombros,
 * a cabeça e os dois braços se ajeitam em volta dela dentro do que uma pessoa consegue (corpo.js e braco.js). As pernas continuam vindo
 * dos clipes.
 */
import * as T from './lib/tres.js';
import { crescido, crescimento, gira, torcao, vezes } from './braco.js';
import { contra } from './corpo.js';
import { Manejador } from './acoes.js';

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

/** tronco por baixo da camisa: altura (m) e raio (cm) de 15 em 15 graus, da frente até as costas, em volta de z = 2 cm */
const TRONCO = [
  [1.08, 11.4, 11.6, 12.2, 13.5, 14.8, 15.1, 15.2, 14.9, 14, 12.4, 10.4, 10.2, 10.1],
  [1.14, 11.8, 12, 12.5, 13.6, 14.5, 15, 15.3, 15, 14.2, 11.8, 10.8, 10.2, 10.2],
  [1.2, 11.6, 12, 12.6, 13.6, 14.4, 14.7, 15.4, 15.1, 14.7, 12.8, 11.8, 11, 10.9],
  [1.26, 11.2, 11.8, 12.6, 13.9, 15, 15.8, 16.7, 16.6, 16, 14.2, 13.3, 11.2, 10.8],
  [1.32, 10.9, 11.5, 12.4, 14.6, 16.3, 17.2, 18, 17.8, 17.4, 15.8, 14, 11.6, 11],
  [1.37, 10.4, 10.8, 11.8, 13.6, 16, 17.4, 17.8, 17.8, 17.6, 16.4, 13.8, 11, 10.8],
  [1.42, 9.6, 9.8, 10.4, 12, 13.6, 14.6, 15, 15.4, 15.6, 14.4, 12.4, 10.2, 9.8],
  [1.46, 5, 5.2, 5.8, 6.8, 8, 9, 9.4, 9.2, 8.6, 7.6, 6.6, 5.6, 5.2],
];
/** o pedaço de tronco que a manga e o colete tapam com o braço baixo e que faltava na malha: com o braço erguido via-se através dele */
function forro(camisa, R, quadril) {
  const g = camisa.geometry,
    { position: X, skinIndex: J, skinWeight: W, uv, parte: K } = g.attributes,
    B = camisa.skeleton.bones.map((b) => parte(b.name)[0] >= 0),
    casa = (x, i) => (x - quadril[i]) * R.u + R.p.hips[i],
    P = [],
    I = [],
    si = [],
    sw = [],
    tronco = [];
  for (let i = 0; i < X.count; i++) {
    let w = 0;
    for (let c = 0; c < 4; c++) if (B[J.getComponent(i, c)]) w += W.getComponent(i, c);
    if (w < 0.02) tronco.push(i);
  }
  const perto = (x, y, z) =>
    tronco.reduce(
      (m, i) => {
        const d = (X.getX(i) - x) ** 2 + (X.getY(i) - y) ** 2 + (X.getZ(i) - z) ** 2;
        return d < m[0] ? [d, i] : m;
      },
      [Infinity, 0],
    )[1];
  TRONCO.forEach(([y, ...r], k) => {
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        l = r[j > 12 ? 24 - j : j] / 100,
        p = [Math.sin(a) * l, y, 0.02 + Math.cos(a) * l].map(casa),
        i = perto(...p),
        n = 24 * k + j,
        d = 24 * k + ((j + 1) % 24);
      P.push(...p);
      for (let c = 0; c < 4; c++) {
        si.push(J.getComponent(i, c));
        sw.push(W.getComponent(i, c));
      }
      if (k) I.push(n - 24, d - 24, n, d - 24, d, n);
    }
  });
  // a cor é a de um ponto da camisa, do lado, embaixo do braço
  const n = P.length / 3,
    i = perto(...[0.178, 1.25, 0].map(casa)),
    f = new T.BufferGeometry();
  f.setIndex(I);
  f.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  f.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4));
  f.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
  f.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: n }, () => [uv.getX(i), uv.getY(i)]).flat(), 2));
  if (K) f.setAttribute('parte', new T.BufferAttribute(new Uint8Array(n).fill(K.getX(i)), 1));
  f.computeVertexNormals();
  const m = new T.SkinnedMesh(f, camisa.material);
  m.name = 'forro';
  m.frustumCulled = false;
  m.position.copy(camisa.position);
  m.quaternion.copy(camisa.quaternion);
  m.scale.copy(camisa.scale);
  camisa.parent.add(m);
  m.bind(camisa.skeleton, camisa.bindMatrix);
  return m;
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
  D = Q(),
  Z = new T.Vector3(0, 0, 1),
  /** em volta de que eixo cada peça gira, quando não é o de lado a lado */
  EIXOS = { eixo_dobra_alavanca: new T.Vector3(0, 1, 0), eixo_manopla: new T.Vector3(1, 0, 0) };
/** lugar e giro de uma peça no repouso, na arma */
function noRepouso(w, k) {
  const m = new T.Matrix4(),
    u = new T.Vector3(1, 1, 1),
    p = new T.Vector3(),
    q = new T.Quaternion();
  for (let o = w.n[k]; o && o !== w.g; o = o.parent) {
    const r = w.rep[o.name];
    m.premultiply(new T.Matrix4().compose(r?.p ?? o.position, r?.q ?? o.quaternion, r ? u : o.scale));
  }
  m.decompose(p, q, new T.Vector3());
  return { p, iq: q.invert() };
}

/** Manejador de verdade: lê o quadril do clipe das pernas, escreve nos ossos do operador e nas peças da arma */
export class Manejo extends Manejador {
  constructor(op) {
    const o = op.o,
      malhas = op.malhas.filter((m) => m.isSkinnedMesh),
      S = malhas[0].skeleton,
      R = (S.repouso ??= repouso(S)),
      quadril = o.hips.getWorldPosition(new T.Vector3()).toArray(),
      em = (b) => R.p[no(b)].map((x, i) => (x - R.p.hips[i]) / R.u + quadril[i]);
    super(crescido(em), { L: contra(Q(), R.q.hand_L), R: contra(Q(), R.q.hand_R) }, null);
    this.op = op;
    const camisa = malhas.find((v) => /bracos/i.test(v.material.name));
    if (camisa) op.malhas.push(forro(camisa, R, quadril));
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
    this.giro0 = m.q;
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
    this.m = new T.Matrix4();
    this.m2 = new T.Matrix4();
    this.mq = new T.Quaternion();
    this.mv = new T.Vector3();
    this.um = new T.Vector3(1, 1, 1);
    this.lixo = new T.Vector3();
    /** ombro no repouso, dentro da clavícula: na primeira pessoa ele acompanha a câmera */
    this.ombro0 = { L: o.upperarm_L.position.clone(), R: o.upperarm_R.position.clone() };
  }
  /** lê o quadril que o clipe das pernas deixou, nos eixos do corpo */
  leQuadril() {
    const { op, corpo } = this,
      h = op.o.hips;
    h.updateWorldMatrix(true, false);
    this.m.copy(op.raiz.matrixWorld).invert().multiply(h.matrixWorld);
    this.m.decompose(this.mv, this.mq, this.lixo);
    this.mv.toArray(corpo.quadrilP);
    this.mq.toArray(A);
    contra(B, this.giro0.hips);
    vezes(corpo.quadrilQ, A, B);
  }
  /** escreve num osso o giro G (nos eixos do corpo), sendo F o giro do osso de cima */
  osso(b, G, F, cima) {
    contra(A, this.giro0[cima]);
    contra(B, F);
    vezes(D, A, B);
    vezes(A, D, G);
    vezes(D, A, this.giro0[b]);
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
    contra(B, this.giro0[cima]);
    vezes(D, B, q);
    vezes(B, D, this.giro0[cima]);
    b.quaternion.set(B[0], B[1], B[2], B[3]);
  }
  /** passa a pose do corpo para os ossos */
  escreve() {
    const { corpo } = this,
      { q } = corpo;
    this.poeOmbros();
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
  /** na primeira pessoa o ombro sai do lugar para acompanhar a câmera; no corpo inteiro ele volta ao dele */
  poeOmbros() {
    const { corpo, op } = this;
    if (!this.primeira) return this.voltaOmbros();
    for (const l of ['L', 'R']) {
      const b = op.o['upperarm_' + l],
        c = 'clavicle_' + l;
      // do corpo para dentro da clavícula
      contra(A, corpo.q[c]);
      for (let i = 0; i < 3; i++) this.w3[i] = corpo.p['ombro_' + l][i] - corpo.p[c][i];
      gira(this.x3, A, this.w3);
      contra(A, this.giro0[c]);
      gira(this.w3, A, this.x3);
      b.position.fromArray(this.w3);
    }
  }
  voltaOmbros() {
    for (const l of ['L', 'R']) this.op.o['upperarm_' + l].position.copy(this.ombro0[l]);
  }
  w3 = [0, 0, 0];
  x3 = [0, 0, 0];
  /** um quadro, com as pernas já no lugar: postura, mãos, peças da arma e ossos. e = { estado, yaw, pitch, fase, passo }, em graus */
  quadro(dt, e) {
    const { op } = this;
    this.anda(dt, e);
    // a ação que acabou agora pode ter trocado de arma
    const w = op.w;
    for (let i = 0; i < this.avisos.length; i++) if (this.avisos[i][0] === 'clipe') op.clipeArma(this.avisos.splice(i--, 1)[0][1]);
    this.leQuadril();
    if (this.coldre.k > 0 && !this.primeira) this.leColdre(w);
    this.poePecas(w);
    this.lePecas(w);
    const b = op.o['Eixo_do_braço'];
    if (b) this.nvg = ((2 * Math.atan2(b.quaternion.x, b.quaternion.w)) / Math.PI) * 180 + 17.14;
    this.monta();
    this.poePentes(w);
    op.o.Carregador_3?.scale.setScalar(this.bolso ? 1 : 1e-4);
    this.escreve();
    op.o.spine.updateWorldMatrix(false, true);
    this.matriz(op.arma.matrix);
    op.arma.updateMatrixWorld(true);
  }
  /** onde a pistola fica no coldre, no corpo, com o cabo no centro */
  leColdre(w) {
    const { op, coldre } = this,
      s = w.n.soquete_mao_direita.position;
    op.o.hips.updateWorldMatrix(false, true);
    this.m.copy(op.raiz.matrixWorld).invert().multiply(op.P.matrixWorld);
    this.m.multiply(this.m2.makeTranslation(s.x + 0.158, s.y + 0.07, 0));
    this.m.decompose(this.mv, this.mq, this.lixo);
    this.mv.toArray(coldre.p);
    this.mq.toArray(coldre.q);
  }
  /** peças que a ação mexe por cima do clipe da arma */
  poePecas(w) {
    for (const k in this.pecas) {
      const n = w.n[k],
        r = w.rep[k],
        p = this.pecas[k];
      if (!n) continue;
      n.position.set(r.p.x + p.x, r.p.y + p.y, r.p.z);
      n.quaternion.setFromAxisAngle(EIXOS[k] ?? Z, (p.r * Math.PI) / 180).multiply(r.q);
    }
    // sem munição, o ferrolho fica preso atrás assim que chega lá
    const { abre } = this.M;
    if (this.vazia && abre && !this.pecas.eixo_ferrolho && (!(this.op.propria > 0) || this.aperto < 0.6)) {
      const n = w.n.eixo_ferrolho;
      n.position.copy(w.rep.eixo_ferrolho.p);
      n.position.x += abre;
    }
  }
  /** quanto cada peça que uma mão acompanha andou e girou, nos eixos da arma */
  lePecas(w) {
    const M = this.M;
    for (const k of (w.segue ??= [M.telha, M.laco, M.giro, M.ferrolho, M.alavanca].filter((n) => n && w.n[n]))) {
      const r = (this.nos[k] ??= { p: V(), q: Q() }),
        n = w.n[k],
        z = (w.casa ??= {})[k] ?? (w.casa[k] = noRepouso(w, k));
      this.m.compose(n.position, n.quaternion, this.um);
      for (let o = n.parent; o && o !== w.g; o = o.parent) this.m.premultiply(this.m2.compose(o.position, o.quaternion, o.scale));
      this.m.decompose(this.mv, this.mq, this.lixo);
      this.mv.sub(z.p).toArray(r.p);
      this.mq.multiply(z.iq).toArray(r.q);
    }
  }
  /** carregadores e cartucho no lugar deles, nos eixos da arma */
  poePentes(w) {
    const { d } = this,
      poe = (n, r, o, c) => {
        n.position.set(r.p.x + o.p[0] - c[0], r.p.y + o.p[1] - c[1], r.p.z + o.p[2] - c[2]);
        n.quaternion.set(o.q[0], o.q[1], o.q[2], o.q[3]).multiply(r.q);
      };
    if (d.P) {
      const c = d.nos.eixo_carregador;
      for (const [k, o] of [
        ['eixo_carregador', this.velho],
        ['eixo_carregador_novo', this.novo],
      ]) {
        const n = w.n[k];
        n.visible = o.modo !== 'fora';
        if (n.visible) poe(n, w.rep[k], o, c);
      }
    }
    if (d.C && this.bala.modo !== 'fora') {
      // o meio do cartucho é que está na mão
      const n = w.n.eixo_cartucho,
        r = w.rep.eixo_cartucho,
        { p, q } = this.bala;
      gira(A, q, d.meio);
      n.position.set(p[0] - A[0] - w.g.position.x, p[1] - A[1] - w.g.position.y, p[2] - A[2] - w.g.position.z);
      n.quaternion.set(q[0], q[1], q[2], q[3]).multiply(r.q);
      this.balaFora = true;
    } else if (this.balaFora) {
      this.balaFora = false;
      const n = w.n.eixo_cartucho,
        r = w.rep.eixo_cartucho;
      n.position.copy(r.p);
      n.quaternion.copy(r.q);
    }
  }
  /** matriz da arma no mundo */
  matriz(M) {
    const { corpo, op } = this;
    this.m.compose(this.mv.fromArray(corpo.armaP), this.mq.fromArray(corpo.armaQ), this.um);
    return M.copy(op.raiz.matrixWorld).multiply(this.m);
  }
}
