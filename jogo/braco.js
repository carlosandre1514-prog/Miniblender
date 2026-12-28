/**
 * Braço de gente: até onde cada junta vai e como o giro se reparte do ombro ao pulso.
 * O pulso só dobra e desvia; quem vira a palma é o antebraço, e quem vira o cotovelo é o ombro.
 * Tudo nos eixos do corpo em repouso: x para a esquerda dele, y para cima, z para a frente. Metros e graus. Nada aqui cria objetos por quadro.
 */
const G = Math.PI / 180;
/**
 * Alcance de cada junta de um adulto, em graus (goniometria clínica, arredondada):
 * vira = antebraço (0 = polegar para cima, + = palma para cima, − = palma para o chão); dobra = pulso para a palma (+) ou para as costas (−);
 * desvia = pulso para o polegar (+) ou para o mindinho (−); cotovelo (0 = esticado); gira = braço em torno dele mesmo, a partir do repouso
 */
export const LIMITES = { vira: [-80, 88], dobra: [-62, 68], desvia: [-32, 20], cotovelo: [0, 148], gira: [-88, 88] };
/** onde a junta trabalha sem esforço: centro e folga */
const FOLGA = { vira: [6, 55], dobra: [-10, 38], desvia: [-6, 18], gira: [0, 62] };
/** esforço de uma junta: baixo na folga, alto fora dela */
const esforco = (x, [c, r]) => {
  const v = Math.abs((x - c) / r);
  return v * v + (v > 1 ? 7 * (v - 1) * (v - 1) : 0);
};
/** aproxima do limite sem bater nele: livre até 80 % do curso, depois cada vez mais preso */
export const amacia = (x, [a, b]) => {
  const L = x < 0 ? -a : b,
    v = Math.abs(x),
    q = 0.8 * L;
  return v <= q ? x : Math.sign(x) * (q + (L - q) * Math.tanh((v - q) / (L - q)));
};
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const uni = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** giro (x, y, z, w) de três eixos em colunas, escrito em o */
function quat(o, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const t = ax + by + cz;
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    o[0] = (bz - cy) * s;
    o[1] = (cx - az) * s;
    o[2] = (ay - bx) * s;
    o[3] = 0.25 / s;
  } else if (ax > by && ax > cz) {
    const s = 2 * Math.sqrt(1 + ax - by - cz);
    o[0] = 0.25 * s;
    o[1] = (bx + ay) / s;
    o[2] = (cx + az) / s;
    o[3] = (bz - cy) / s;
  } else if (by > cz) {
    const s = 2 * Math.sqrt(1 + by - ax - cz);
    o[0] = (bx + ay) / s;
    o[1] = 0.25 * s;
    o[2] = (cy + bz) / s;
    o[3] = (cx - az) / s;
  } else {
    const s = 2 * Math.sqrt(1 + cz - ax - by);
    o[0] = (cx + az) / s;
    o[1] = (cy + bz) / s;
    o[2] = 0.25 * s;
    o[3] = (ay - bx) / s;
  }
  return o;
}
/** o = a · b (giros x, y, z, w) */
export function vezes(o, a, b) {
  const [x, y, z, w] = a,
    [p, q, r, s] = b;
  o[0] = x * s + w * p + y * r - z * q;
  o[1] = y * s + w * q + z * p - x * r;
  o[2] = z * s + w * r + x * q - y * p;
  o[3] = w * s - x * p - y * q - z * r;
  return o;
}
/** o = giro q aplicado ao vetor v */
export function gira(o, q, v) {
  const [x, y, z, w] = q,
    [a, b, c] = v,
    p = 2 * (y * c - z * b),
    r = 2 * (z * a - x * c),
    s = 2 * (x * b - y * a);
  o[0] = a + w * p + y * s - z * r;
  o[1] = b + w * r + z * p - x * s;
  o[2] = c + w * s + x * r - y * p;
  return o;
}
const volta = (q) => [-q[0], -q[1], -q[2], q[3]];
/** giro em torno do eixo u contido em q, em graus */
export function torcao(q, u) {
  const a = (2 * Math.atan2(q[0] * u[0] + q[1] * u[1] + q[2] * u[2], q[3])) / G;
  return a > 180 ? a - 360 : a < -180 ? a + 360 : a;
}
const quadro = (y, x) => {
  const z = cruz(x, y);
  return quat([0, 0, 0, 1], ...x, ...y, ...z);
};
/** o tronco vestido visto de cima, para os cotovelos passarem por fora: meia largura, frente, costas, altura de cima e de baixo (m), a partir do peito */
export const TRONCO = { lado: 0.222, frente: 0.234, costas: 0.223, alto: 0.2, baixo: -0.12 };
const passo = (a, b, x) => {
  const t = lim((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * O modelo veio com o braço uns 18 % mais curto que o de uma pessoa da altura dele, e com ele nenhuma arma longa cabe nas mãos com o
 * cotovelo dobrado. Aqui o braço e o antebraço crescem estas vezes, sem mexer na mão.
 */
export const CRESCE = { braco: 1.22, antebraco: 1.19 };
/** o pano estica no meio do braço; o emblema, a faixa do cotovelo e o punho da luva só andam. De 0 a 1, com as pontas macias */
const estica = (t, a, b) => {
  const u = (t - a) / (b - a),
    r = 0.18,
    k = 1 / (2 * r * (1 - r));
  return u <= 0 ? 0 : u >= 1 ? 1 : u < r ? u * u * k : u > 1 - r ? 1 - (1 - u) * (1 - u) * k : (u - r / 2) / (1 - r);
};
/** escreve em o quanto um ponto do repouso anda quando o braço cresce; parte = 0 braço, 1 antebraço, 2 do pulso em diante */
export function crescimento(em, lado) {
  const A = em('upperarm_' + lado),
    B = em('forearm_' + lado),
    C = em('hand_' + lado),
    e = sub(B, A),
    f = sub(C, B),
    a2 = dot(e, e),
    b2 = dot(f, f),
    ka = CRESCE.braco - 1,
    kb = CRESCE.antebraco - 1;
  return (o, parte, x, y, z) => {
    const t = parte ? 1 : estica(((x - A[0]) * e[0] + (y - A[1]) * e[1] + (z - A[2]) * e[2]) / a2, 0.1, 0.9),
      s = parte > 1 ? 1 : parte ? estica(((x - B[0]) * f[0] + (y - B[1]) * f[1] + (z - B[2]) * f[2]) / b2, 0.08, 0.78) : 0;
    for (let i = 0; i < 3; i++) o[i] = e[i] * ka * t + f[i] * kb * s;
    return o;
  };
}
/** os lugares do repouso com o braço no tamanho certo */
export function crescido(em) {
  const d = { L: crescimento(em, 'L'), R: crescimento(em, 'R') };
  return (b) => {
    const p = em(b),
      m = /^(upperarm|forearm|hand|thumb|index|middle|ring|pinky)_([LR])$/.exec(b);
    if (!m) return p;
    const q = d[m[2]]([0, 0, 0], m[1] === 'upperarm' ? 0 : m[1] === 'forearm' ? 1 : 2, ...p);
    return [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
  };
}

/** um braço, com as medidas e os eixos dele no repouso */
export class Braco {
  /** em(osso) = lugar no repouso; lado = 'L' ou 'R' */
  constructor(em, lado) {
    const p = (b) => em(b + '_' + lado),
      A = p('upperarm'),
      B = p('forearm'),
      C = p('hand'),
      f = uni(sub(p('middle'), C)),
      w = uni(cruz(f, sub(p('pinky'), p('index')))),
      n = lado === 'R' ? w : w.map((v) => -v),
      th = sub(p('index'), p('pinky')),
      c = cruz(f, n),
      t = dot(c, th) > 0 ? c : c.map((v) => -v),
      a = uni(sub(C, B)),
      l = uni(sub(C, A)),
      e = sub(B, A),
      s0 = sub(
        e,
        l.map((v) => v * dot(e, l)),
      ),
      // braço reto no repouso: o cotovelo dobra para a frente
      reto = Math.hypot(...s0) < 1e-4,
      para = reto ? [0, 0, 1] : s0.map((v) => -v),
      lado0 = reto
        ? uni(
            sub(
              [0, 0, 1],
              l.map((v) => v * l[2]),
            ),
          )
        : uni(s0);
    this.lado = lado;
    this.A = A;
    this.la = Math.hypot(...e);
    this.lb = Math.hypot(...sub(C, B));
    /** eixos do braço e do antebraço, e o lado para onde o antebraço dobra */
    this.u = uni(e);
    this.a = a;
    this.k = uni(
      sub(
        para,
        a.map((v) => v * dot(para, a)),
      ),
    );
    /** mão: dedos, palma e polegar */
    [this.f, this.n, this.t] = [f, n, t];
    this.g = Math.sign(dot(f, cruz(n, t)));
    this.dobradica = uni(cruz(l, lado0));
    this.i1 = volta(quadro(this.u, this.dobradica));
    this.i2 = volta(quadro(this.a, this.dobradica));
    // os três eixos da mão podem formar um espelho: o terceiro sai dos dois primeiros
    this.i3 = volta(quat([0, 0, 0, 1], ...f, ...n, ...cruz(f, n)));
    // resultado do último resolve()
    /** cotovelo e pulso */
    this.B = [0, 0, 0];
    this.C = [0, 0, 0];
    /** giros do braço, do antebraço e da mão, nos eixos do corpo */
    this.q1 = [0, 0, 0, 1];
    this.q2 = [0, 0, 0, 1];
    this.q3 = [0, 0, 0, 1];
    this.ang = { vira: 0, dobra: 0, desvia: 0, cotovelo: 0, gira: 0 };
    /** o que a mão pediu, antes de o pulso ceder */
    this.pediu = { vira: 0, dobra: 0, desvia: 0 };
    this.esforco = 0;
    /** quanto faltou de braço, em metros */
    this.falta = 0;
    /** giro do cotovelo em volta da linha ombro–pulso, a partir do polo; e quanto do caminho até o melhor ele anda por chamada (1 = chega) */
    this.phi = 0;
    this.segue = 1;
    this.F = [0, 0, 0];
    this.N = [0, 0, 0];
    this.T = [0, 0, 0];
    this.x = new Float64Array(24);
    this.qa = [0, 0, 0, 1];
    this.qb = [0, 0, 0, 1];
    this.qi = [0, 0, 0, 1];
  }
  /** pose do braço com o cotovelo girado phi graus em volta da linha ombro–pulso; preenche x e devolve o esforço */
  tenta(phi) {
    const X = this.x,
      { A, la, lb } = this,
      c = Math.cos(phi * G),
      s = Math.sin(phi * G),
      [dx, dy, dz, sx, sy, sz, tx, ty, tz, a, h, D] = X,
      ex = sx * c + tx * s,
      ey = sy * c + ty * s,
      ez = sz * c + tz * s,
      bx = A0[0] + dx * a + ex * h,
      by = A0[1] + dy * a + ey * h,
      bz = A0[2] + dz * a + ez * h,
      // antebraço
      px = (A0[0] + dx * D - bx) / lb,
      py = (A0[1] + dy * D - by) / lb,
      pz = (A0[2] + dz * D - bz) / lb,
      ed = ex * px + ey * py + ez * pz;
    let kx = px * ed - ex,
      ky = py * ed - ey,
      kz = pz * ed - ez;
    const kl = Math.hypot(kx, ky, kz) || 1;
    kx /= kl;
    ky /= kl;
    kz /= kl;
    // pulso
    const { F, N, T } = this,
      co = lim(px * F[0] + py * F[1] + pz * F[2], -1, 1),
      vx = F[0] + px,
      vy = F[1] + py,
      vz = F[2] + pz,
      m = 1 / Math.max(1e-6, 1 + co),
      nd = (N[0] * px + N[1] * py + N[2] * pz) * m,
      td = (T[0] * px + T[1] * py + T[2] * pz) * m,
      n0 = N[0] - vx * nd,
      n1 = N[1] - vy * nd,
      n2 = N[2] - vz * nd,
      t0 = T[0] - vx * td,
      t1 = T[1] - vy * td,
      t2 = T[2] - vz * td,
      o = Math.acos(co),
      q = o < 1e-5 ? 1 : o / Math.sin(o),
      vira = Math.atan2(kx * n0 + ky * n1 + kz * n2, kx * t0 + ky * t1 + kz * t2) / G,
      dobra = (q * (F[0] * n0 + F[1] * n1 + F[2] * n2)) / G,
      desvia = (q * (F[0] * t0 + F[1] * t1 + F[2] * t2)) / G;
    // giro do braço em torno dele mesmo
    const ux = (bx - A0[0]) / la,
      uy = (by - A0[1]) / la,
      uz = (bz - A0[2]) / la;
    let hx = dy * ez - dz * ey,
      hy = dz * ex - dx * ez,
      hz = dx * ey - dy * ex;
    const hl = Math.hypot(hx, hy, hz) || 1;
    hx /= hl;
    hy /= hl;
    hz /= hl;
    quat(this.qa, hx, hy, hz, ux, uy, uz, hy * uz - hz * uy, hz * ux - hx * uz, hx * uy - hy * ux);
    vezes(this.q1, this.qa, this.i1);
    vezes(this.qb, this.qi, this.q1);
    const gi = torcao(this.qb, this.u);
    X[12] = ex;
    X[13] = ey;
    X[14] = ez;
    X[15] = vira;
    X[16] = dobra;
    X[17] = desvia;
    X[18] = gi;
    this.B[0] = bx;
    this.B[1] = by;
    this.B[2] = bz;
    const sobe = (by - A0[1]) / la + 1,
      e1 = this.dentro(bx, by, bz) / 0.02,
      e2 = this.dentro(bx + 0.4 * (A0[0] + dx * D - bx), by + 0.4 * (A0[1] + dy * D - by), bz + 0.4 * (A0[2] + dz * D - bz)) / 0.035,
      r = phi / 45;
    return (
      esforco(vira, FOLGA.vira) +
      esforco(dobra, FOLGA.dobra) +
      esforco(desvia, FOLGA.desvia) +
      0.7 * esforco(gi, FOLGA.gira) +
      // o braço pesa: sem motivo para subir, o cotovelo fica baixo
      0.9 * sobe * sobe +
      // cotovelo e braço por fora do colete
      e1 * e1 +
      e2 * e2 +
      0.3 * r * r
    );
  }
  /** quanto um ponto entra no tronco vestido, em metros */
  dentro(x, y, z) {
    const c = this.peito;
    if (!c) return 0;
    V3[0] = x - c[0];
    V3[1] = y - c[1];
    V3[2] = z - c[2];
    gira(W3, this.qi, V3);
    const e = 0.16 * this.la,
      X = TRONCO.lado + e,
      Z = W3[2] > 0 ? TRONCO.frente + e : TRONCO.costas + e,
      r = Math.sqrt(Math.sqrt((W3[0] / X) ** 4 + (W3[2] / Z) ** 4)),
      k = passo(TRONCO.alto + 0.09, TRONCO.alto - 0.02, W3[1]) * passo(TRONCO.baixo - 0.1, TRONCO.baixo, W3[1]);
    return k * Math.max(0, 1 - r) * Math.min(X, Z);
  }
  /** linha do ombro ao pulso e de que lado fica o cotovelo com giro zero; preenche x */
  prepara(A, W, polo, qPeito, peito) {
    const { la, lb, x: X } = this;
    A0[0] = A[0];
    A0[1] = A[1];
    A0[2] = A[2];
    this.peito = peito;
    this.qi[0] = -qPeito[0];
    this.qi[1] = -qPeito[1];
    this.qi[2] = -qPeito[2];
    this.qi[3] = qPeito[3];
    let dx = W[0] - A[0],
      dy = W[1] - A[1],
      dz = W[2] - A[2];
    const longe = Math.hypot(dx, dy, dz) || 1e-6,
      // o antebraço encosta no braço antes de fechar de todo
      perto = Math.sqrt(la * la + lb * lb + 2 * la * lb * Math.cos(LIMITES.cotovelo[1] * G)),
      D = lim(longe, perto, (la + lb) * 0.9995);
    this.falta = longe - D;
    dx /= longe;
    dy /= longe;
    dz /= longe;
    // com o braço apontado quase para o polo, quem diz o lado do cotovelo é a direção do braço: à frente, para baixo; para baixo, para trás
    const pl = Math.hypot(polo[0], polo[1], polo[2]) || 1,
      pd = (polo[0] * dx + polo[1] * dy + polo[2] * dz) / pl,
      pk = Math.sqrt(Math.max(0, 1 - pd * pd)) / pl;
    let sx = (polo[0] - dx * pd * pl) * pk,
      sy = (polo[1] - dy * pd * pl) * pk - 0.3 * dz,
      sz = (polo[2] - dz * pd * pl) * pk + 0.3 * dy;
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx /= sl;
    sy /= sl;
    sz /= sl;
    const a = (la * la + D * D - lb * lb) / (2 * D);
    X[0] = dx;
    X[1] = dy;
    X[2] = dz;
    X[3] = sx;
    X[4] = sy;
    X[5] = sz;
    X[6] = dy * sz - dz * sy;
    X[7] = dz * sx - dx * sz;
    X[8] = dx * sy - dy * sx;
    X[9] = a;
    X[10] = Math.sqrt(Math.max(0, la * la - a * a));
    X[11] = D;
  }
  /**
   * Leva o pulso até W com a mão no giro R sem forçar nenhuma junta. A = ombro; polo = para onde o cotovelo deve apontar, se der;
   * qPeito e peito = giro e lugar do tronco. Se ainda assim o pulso passaria do limite, a mão cede.
   */
  resolve(A, W, R, polo, qPeito, peito) {
    this.prepara(A, W, polo, qPeito, peito);
    const { x: X } = this;
    gira(this.F, R, this.f);
    gira(this.N, R, this.n);
    gira(this.T, R, this.t);
    // o giro do cotovelo que menos força. Andando no tempo (segue < 1), ele vai até lá sem salto e só troca de lado se valer a pena
    const antes = this.phi,
      fica = this.segue < 1 ? 0.5 : 0;
    let m = 0;
    for (let i = 0; i < GIROS; i++) {
      const g = i * 8 - 88,
        r = (g - antes) / 45;
      CUSTO[i] = this.tenta(g) + fica * r * r;
      if (CUSTO[i] < CUSTO[m]) m = i;
    }
    // fundo da parábola que passa pelos três giros em volta do melhor
    m = lim(m, 1, GIROS - 2);
    const c0 = CUSTO[m - 1],
      c2 = CUSTO[m + 1],
      cc = c0 - 2 * CUSTO[m] + c2,
      melhor = m * 8 - 88 + (cc > 1e-9 ? lim((4 * (c0 - c2)) / cc, -8, 8) : c0 < c2 ? -8 : 8);
    this.phi = antes + (melhor - antes) * this.segue;
    this.esforco = this.tenta(this.phi);
    const g = this.ang,
      q = this.pediu;
    q.vira = X[15];
    q.dobra = X[16];
    q.desvia = X[17];
    g.vira = amacia(X[15], LIMITES.vira);
    g.dobra = amacia(X[16], LIMITES.dobra);
    g.desvia = amacia(X[17], LIMITES.desvia);
    return this.termina();
  }
  /** leva o pulso até W com o cotovelo e a mão já escolhidos: phi e os três ângulos de ang. É como se vai de uma pega a outra sem torcer nada */
  conduz(A, W, polo, qPeito, peito, phi, ang) {
    this.prepara(A, W, polo, qPeito, peito);
    this.phi += (phi - this.phi) * this.segue;
    this.tenta(this.phi);
    for (const k of PULSO) this.ang[k] = this.pediu[k] = ang[k];
    return this.termina();
  }
  /** pulso, antebraço e mão, com o braço e os ângulos prontos */
  termina() {
    const { la, lb, x: X, ang: g } = this,
      D = X[11];
    g.gira = X[18];
    g.cotovelo = 180 - Math.acos(lim((la * la + lb * lb - D * D) / (2 * la * lb), -1, 1)) / G;
    for (let i = 0; i < 3; i++) this.C[i] = A0[i] + X[i] * D;
    this.poeAntebraco();
    this.poeMao(g);
    return this;
  }
  /** giro do antebraço, da mesma dobradiça do braço (q1 já está pronto) */
  poeAntebraco() {
    const { B, C, lb, x: X } = this,
      px = (C[0] - B[0]) / lb,
      py = (C[1] - B[1]) / lb,
      pz = (C[2] - B[2]) / lb;
    let hx = X[1] * X[14] - X[2] * X[13],
      hy = X[2] * X[12] - X[0] * X[14],
      hz = X[0] * X[13] - X[1] * X[12];
    const l = Math.hypot(hx, hy, hz) || 1;
    hx /= l;
    hy /= l;
    hz /= l;
    quat(this.qa, hx, hy, hz, px, py, pz, hy * pz - hz * py, hz * px - hx * pz, hx * py - hy * px);
    vezes(this.q2, this.qa, this.i2);
  }
  /** a mão a partir dos ângulos do antebraço e do pulso */
  poeMao(w) {
    const { q2, g } = this,
      d = gira(V3, q2, this.a),
      k = gira(W3, q2, this.k),
      qx = (d[1] * k[2] - d[2] * k[1]) * g,
      qy = (d[2] * k[0] - d[0] * k[2]) * g,
      qz = (d[0] * k[1] - d[1] * k[0]) * g,
      c = Math.cos(w.vira * G),
      s = Math.sin(w.vira * G),
      tx = k[0] * c + qx * s,
      ty = k[1] * c + qy * s,
      tz = k[2] * c + qz * s,
      nx = k[0] * s - qx * c,
      ny = k[1] * s - qy * c,
      nz = k[2] * s - qz * c,
      o = Math.hypot(w.dobra, w.desvia) * G;
    let fx = d[0],
      fy = d[1],
      fz = d[2],
      n0 = nx,
      n1 = ny,
      n2 = nz;
    if (o > 1e-6) {
      const b = (w.dobra * G) / o,
        e = (w.desvia * G) / o,
        co = Math.cos(o),
        si = Math.sin(o);
      fx = d[0] * co + (nx * b + tx * e) * si;
      fy = d[1] * co + (ny * b + ty * e) * si;
      fz = d[2] * co + (nz * b + tz * e) * si;
      const vx = d[0] + fx,
        vy = d[1] + fy,
        vz = d[2] + fz,
        m = 1 / Math.max(1e-6, 1 + co),
        a = (nx * fx + ny * fy + nz * fz) * m;
      n0 = nx - vx * a;
      n1 = ny - vy * a;
      n2 = nz - vz * a;
    }
    quat(this.qa, fx, fy, fz, n0, n1, n2, fy * n2 - fz * n1, fz * n0 - fx * n2, fx * n1 - fy * n0);
    vezes(this.q3, this.qa, this.i3);
  }
}
const A0 = [0, 0, 0],
  V3 = [0, 0, 0],
  W3 = [0, 0, 0],
  PULSO = ['vira', 'dobra', 'desvia'],
  GIROS = 23,
  CUSTO = new Float64Array(GIROS);
