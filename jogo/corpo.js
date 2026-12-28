/**
 * O corpo com uma arma nas mãos: tronco, ombros, cabeça, arma e braços a partir de uma postura em números. Serve ao jogo, a cada quadro,
 * e à ferramenta que procura a postura de cada arma (ferramentas/postura.mjs). Eixos do corpo em repouso: x para a esquerda dele, y para
 * cima, z para a frente. Metros e graus.
 */
import { Braco, dot, gira, sub, uni, vezes } from './braco.js';
const G = Math.PI / 180;
/** postura: cada número tem um lugar fixo na lista, para misturar uma com a outra sem criar nada */
export const CAMPOS = {
  /** peito no corpo: inclina para a frente, vira para a esquerda, tomba para a direita */ peito: 3,
  /** onde a soleira encosta, com o corpo em repouso */ soleira: 3,
  /** a altura da chapa da soleira que encosta ali, nos eixos da arma */ chapa: 1,
  /** cano: para a esquerda, para cima, e a arma tombada para a direita */ cano: 3,
  /** 1 = o cano vai para onde os olhos vão */ segue: 1,
  /** ombros: para a frente e para cima */ ombroR: 2,
  ombroL: 2,
  /** cabeça solta, no corpo: baixa, vira para a esquerda, tomba para a direita */ cabeca: 3,
  /** 1 = o olho direito na linha de mira, com o rosto na coronha */ mira: 1,
  /** rosto na coronha: queixo para baixo, cabeça tombada para a direita, e o olho ao lado e acima da linha de mira (m) */ rosto: 4,
  /** para onde os cotovelos apontam, se der */ poloR: 3,
  poloL: 3,
  /** indicador: 0 = ao longo da arma, 1 = no gatilho */ dedo: 1,
  /** balanço do passo: vira, tomba, inclina (graus) e sobe (m) */ passo: 4,
};
export const LUGAR = {};
let n = 0;
for (const k in CAMPOS) {
  LUGAR[k] = n;
  n += CAMPOS[k];
}
export const TAMANHO = n;
/** de {campo: números} para a lista */
export function lista(p, base) {
  const v = base ? Float64Array.from(base) : new Float64Array(TAMANHO);
  for (const k in p) if (k in LUGAR) [p[k]].flat().forEach((x, i) => (v[LUGAR[k] + i] = x));
  return v;
}
export const abre = (v) =>
  Object.fromEntries(Object.entries(CAMPOS).map(([k, m]) => [k, m > 1 ? Array.from(v.slice(LUGAR[k], LUGAR[k] + m)) : v[LUGAR[k]]]));

/** giro de y (esquerda), depois x (para a frente ou para baixo), depois z (para a direita), em graus */
export function euler(o, y, x, z) {
  const a = Math.cos(y * G * 0.5),
    b = Math.sin(y * G * 0.5),
    c = Math.cos(x * G * 0.5),
    d = Math.sin(x * G * 0.5),
    e = Math.cos(z * G * 0.5),
    f = Math.sin(z * G * 0.5);
  o[0] = a * d * e + b * c * f;
  o[1] = b * c * e - a * d * f;
  o[2] = a * c * f - b * d * e;
  o[3] = a * c * e + b * d * f;
  return o;
}
export const contra = (o, q) => {
  o[0] = -q[0];
  o[1] = -q[1];
  o[2] = -q[2];
  o[3] = q[3];
  return o;
};
/** o = a caminho de b */
export function entre(o, a, b, t) {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = c < 0 ? -1 : 1;
  c *= s;
  let p = 1 - t,
    q = t;
  if (c < 0.9995) {
    const h = Math.acos(c),
      i = 1 / Math.sin(h);
    p = Math.sin((1 - t) * h) * i;
    q = Math.sin(t * h) * i;
  }
  let l = 0;
  for (let i = 0; i < 4; i++) {
    o[i] = p * a[i] + s * q * b[i];
    l += o[i] * o[i];
  }
  l = 1 / Math.sqrt(l);
  for (let i = 0; i < 4; i++) o[i] *= l;
  return o;
}
/** arma apontada: cano para a esquerda y, para cima p, tombada r para a direita. Eixos da arma: x = cano, y = cima, z = lado direito */
export function giroArma(o, y, p, r) {
  // cano para a frente e lado direito da arma no lado direito do corpo, depois os três giros
  euler(Q0, y, -p, r);
  return vezes(o, Q0, FRENTE);
}
const Q0 = [0, 0, 0, 1],
  // x → frente, y → cima, z → direita
  FRENTE = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];
const soma = (o, a, q, b, c) => {
  // o = a + q · (b − c)
  DV[0] = b[0] - c[0];
  DV[1] = b[1] - c[1];
  DV[2] = b[2] - c[2];
  gira(o, q, DV);
  o[0] += a[0];
  o[1] += a[1];
  o[2] += a[2];
  return o;
};
const DV = [0, 0, 0],
  Ta = [0, 0, 0],
  Tb = [0, 0, 0],
  Tq = [0, 0, 0, 1],
  Tr = [0, 0, 0, 1],
  PL = [0, 0, 0];

/** olho direito a partir da junta da cabeça, no repouso */
export const OLHO = [-0.034, 0.058, 0.065];
/** até onde o ombro vai para a frente e para cima, em graus */
export const OMBRO = { frente: 28, tras: 14, cima: 24, baixo: 8 };

/** até onde ele aponta para cima e para baixo, em graus; além disso as costas não dobram mais */
export const OLHAR = 55;
/** quanto do olhar para cima ou para baixo é do tronco: metade, e a partir de 30 graus quase tudo, porque os braços já deram o deles */
const doTronco = (p, seg) => {
  const a = Math.abs(p),
    k = 0.32 + 0.2 * seg;
  return Math.sign(p) * (k * Math.min(a, 30) + (k + (0.92 - k) * seg) * Math.max(0, a - 30));
};

export class Corpo {
  /** em(osso) = lugar no repouso: hips, spine, chest, neck, head, clavicle_L, upperarm_L, forearm_L, hand_L e a primeira junta dos dedos */
  constructor(em) {
    this.em = {};
    for (const b of ['hips', 'spine', 'chest', 'neck', 'head', 'clavicle_L', 'clavicle_R', 'upperarm_L', 'upperarm_R']) this.em[b] = em(b);
    this.braco = { L: new Braco(em, 'L'), R: new Braco(em, 'R') };
    const v = () => [0, 0, 0],
      q = () => [0, 0, 0, 1];
    this.quadrilP = [...this.em.hips];
    this.quadrilQ = q();
    this.p = { spine: v(), chest: v(), neck: v(), head: v(), clavicle_L: v(), clavicle_R: v(), ombro_L: v(), ombro_R: v() };
    this.q = { spine: q(), chest: q(), neck: q(), head: q(), clavicle_L: q(), clavicle_R: q() };
    /** a arma no corpo: centro da empunhadura e giro */
    this.armaP = v();
    this.armaQ = q();
    this.pescoco = Math.hypot(...sub(this.em.head, this.em.neck));
    this.pescoco0 = uni(sub(this.em.head, this.em.neck));
    /** quanto o olho ficou fora da linha de mira, em metros */
    this.foraDaMira = 0;
    this.alvoP = v();
    this.alvoQ = q();
  }
  /** tronco e arma. v = postura; olha = {yaw, pitch} em graus, no corpo (pitch + = para cima); g = medidas da arma; s = balanço {vira, tomba, inclina, sobe, recuo} */
  tronco(v, olha, g, s) {
    const { em, p, q } = this,
      L = LUGAR,
      seg = v[L.segue],
      costas = doTronco(olha.pitch, seg);
    euler(q.chest, v[L.peito + 1] + olha.yaw * seg + s.vira, v[L.peito] - costas + s.inclina, v[L.peito + 2] + s.tomba);
    entre(q.spine, this.quadrilQ, q.chest, 0.5);
    soma(p.spine, this.quadrilP, this.quadrilQ, em.spine, em.hips);
    soma(p.chest, p.spine, q.spine, em.chest, em.spine);
    soma(p.neck, p.chest, q.chest, em.neck, em.chest);
    // a arma: a soleira fica no lugar dela no peito, e o cano aponta
    giroArma(
      this.armaQ,
      v[L.cano] + olha.yaw * seg + s.vira * (1 - seg),
      v[L.cano + 1] + olha.pitch * (0.25 + 0.75 * seg) + s.sobeCano,
      v[L.cano + 2] + s.tomba * (1 - seg),
    );
    Ta[0] = v[L.soleira];
    Ta[1] = v[L.soleira + 1] + s.sobe;
    Ta[2] = v[L.soleira + 2];
    if (g.solta) {
      // sem coronha: os braços sobem e descem o que falta para a pistola continuar na frente do olho, e quanto mais longe do reto, mais dobram
      const a = (olha.pitch - costas) * seg * G,
        c = Math.cos(a),
        f = Math.sin(a),
        y = Ta[1] - 1.66,
        z = (Ta[2] - 0.08) * (1 - 0.8 * f * f);
      Ta[1] = 1.66 + y * c + z * f;
      Ta[2] = 0.08 + z * c - y * f;
    }
    soma(this.armaP, p.chest, q.chest, Ta, em.chest);
    Ta[0] = -g.soleira - s.recuo;
    Ta[1] = -v[L.chapa];
    Ta[2] = 0;
    gira(Tb, this.armaQ, Ta);
    for (let i = 0; i < 3; i++) this.armaP[i] += Tb[i];
    return this;
  }
  /** ombro de um lado, com a clavícula a tantos graus para a frente e para cima */
  clavicula(l, frente, cima) {
    const { em, p, q } = this,
      s = l === 'L' ? 1 : -1;
    euler(Tq, -s * frente, 0, s * cima);
    vezes(q['clavicle_' + l], q.chest, Tq);
    soma(p['clavicle_' + l], p.chest, q.chest, em['clavicle_' + l], em.chest);
    soma(p['ombro_' + l], p['clavicle_' + l], q['clavicle_' + l], em['upperarm_' + l], em['clavicle_' + l]);
    return p['ombro_' + l];
  }
  /** o ombro avança o que falta para o pulso chegar com o cotovelo ainda dobrado */
  ombro(l, frente, cima, alvo) {
    let A = this.clavicula(l, frente, cima);
    const b = this.braco[l],
      d = Math.hypot(alvo[0] - A[0], alvo[1] - A[1], alvo[2] - A[2]) / (b.la + b.lb),
      // cresce sem quina a partir de 86 % do alcance
      x = Math.min(1, Math.max(0, (d - 0.86) / 0.16)),
      k = x * x * (3 - 2 * x);
    if (k > 0) {
      const sobe = Math.max(-1, Math.min(1, (alvo[1] - A[1]) / 0.25));
      A = this.clavicula(l, frente + (OMBRO.frente - frente) * k, cima + (sobe > 0 ? OMBRO.cima - cima : OMBRO.baixo) * 0.6 * sobe * k);
    }
    return A;
  }
  /** cabeça e pescoço: soltos, ou com o olho na linha de mira da arma */
  cabeca(v, olha, g) {
    const { em, p, q } = this,
      L = LUGAR,
      m = v[L.mira];
    euler(q.head, v[L.cabeca + 1] + olha.yaw * (1 - 0.0 * m), v[L.cabeca] - olha.pitch * (0.62 + 0.38 * m), v[L.cabeca + 2]);
    entre(q.neck, q.chest, q.head, 0.5);
    this.foraDaMira = 0;
    if (m > 0.001) {
      euler(Tr, olha.yaw, v[L.rosto] - olha.pitch, v[L.rosto + 1]);
      // de onde a junta da cabeça teria de estar para o olho cair na linha de mira, em qualquer ponto ao longo dela
      gira(Ta, Tr, OLHO);
      Tb[0] = 0;
      Tb[1] = g.mira + v[L.rosto + 3];
      Tb[2] = -v[L.rosto + 2];
      gira(Tb, this.armaQ, Tb.slice());
      gira(DV, this.armaQ, [1, 0, 0]);
      const cano = [DV[0], DV[1], DV[2]],
        o = [
          this.armaP[0] + Tb[0] - Ta[0] - p.neck[0],
          this.armaP[1] + Tb[1] - Ta[1] - p.neck[1],
          this.armaP[2] + Tb[2] - Ta[2] - p.neck[2],
        ],
        b = dot(o, cano),
        h2 = dot(o, o) - b * b,
        r2 = this.pescoco * this.pescoco - h2,
        // dos dois pontos da linha à distância certa, o da frente: pescoço inclinado para a coronha
        t = -b + (r2 > 0 ? Math.sqrt(r2) * 1 : 0);
      this.foraDaMira = r2 > 0 ? 0 : Math.sqrt(h2) - this.pescoco;
      const alvo = uni([o[0] + cano[0] * t, o[1] + cano[1] * t, o[2] + cano[2] * t]);
      this.aponta(Tq, q.chest, Tr, alvo);
      entre(q.neck, q.neck.slice(), Tq, m);
      entre(q.head, q.head.slice(), Tr, m);
    }
    soma(p.head, p.neck, q.neck, em.head, em.neck);
    return this;
  }
  /** giro do pescoço que leva a cabeça para o lado certo, virando metade do que ela vira */
  aponta(o, peito, cabeca, alvo) {
    entre(o, peito, cabeca, 0.5);
    const d = gira([0, 0, 0], o, this.pescoco0),
      e = [d[1] * alvo[2] - d[2] * alvo[1], d[2] * alvo[0] - d[0] * alvo[2], d[0] * alvo[1] - d[1] * alvo[0], 1 + dot(d, alvo)],
      l = Math.hypot(...e) || 1;
    for (let i = 0; i < 4; i++) e[i] /= l;
    vezes(o, e, o.slice());
    return o;
  }
  /** alvo do pulso e giro da mão (nos eixos do corpo) para uma pegada na arma: p = pulso e q = giro do osso, nos eixos dela; i0 = o osso no repouso, ao contrário */
  naArma(o, r, pega, i0) {
    gira(o, this.armaQ, pega.p);
    for (let i = 0; i < 3; i++) o[i] += this.armaP[i];
    vezes(Tq, this.armaQ, pega.q);
    vezes(r, Tq, i0);
    return o;
  }
  /** leva a mão ao alvo; b = o braço, ou um rascunho dele */
  leva(l, v, alvo, giro, b = this.braco[l], polo = this.polo(l, v)) {
    return b.resolve(this.ombroPara(l, v, alvo), alvo, giro, polo, this.q.chest, this.p.chest);
  }
  /** leva o pulso ao alvo com o cotovelo e a mão já escolhidos (Braco.conduz) */
  conduz(l, v, alvo, phi, ang, polo = this.polo(l, v)) {
    return this.braco[l].conduz(this.ombroPara(l, v, alvo), alvo, polo, this.q.chest, this.p.chest, phi, ang);
  }
  ombroPara(l, v, alvo) {
    const i = LUGAR['ombro' + l];
    return this.ombro(l, v[i], v[i + 1], alvo);
  }
  polo(l, v) {
    const i = LUGAR['polo' + l];
    for (let k = 0; k < 3; k++) PL[k] = v[i + k];
    return PL;
  }
}
