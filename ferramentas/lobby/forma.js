// Peças de malha do cenário da tela inicial. Contas puras: o mesmo código roda no jogo e no assador de luz.
const { sin, cos, sqrt, hypot, abs, max, min, exp, PI } = Math;
export const mis = (a, b, k) => a + (b - a) * k;
export const lim = (x, a = 0, b = 1) => max(a, min(b, x));
export const sua = (a, b, x) => ((x = lim((x - a) / (b - a))), x * x * (3 - 2 * x));
/** sorteio que dá sempre o mesmo resultado */
export function sorte(s = 1) {
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
}
const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mais = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (a) => {
  const l = hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const V3 = { menos, mais, vet, norma, ponto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };

/** junta triângulos com posição, normal, textura (em metros) e cor (r, g, b, ferrugem) */
export class Malha {
  constructor() {
    this.p = [];
    this.n = [];
    this.t = [];
    this.c = [];
    this.i = [];
    this.cor = [1, 1, 1, 0];
    this.M = null;
  }
  get total() {
    return this.p.length / 3;
  }
  /** tudo o que entrar enquanto f roda passa por esta posição e este giro (em volta de y) */
  em([x, y, z], giro, f, inclina = 0) {
    const velho = this.M,
      c = cos(giro),
      s = sin(giro),
      ci = cos(inclina),
      si = sin(inclina),
      gira = ([a, b, d]) => {
        const b2 = b * ci - d * si,
          d2 = b * si + d * ci;
        return [a * c + d2 * s, b2, d2 * c - a * s];
      },
      M = { p: (q) => mais(gira(q), [x, y, z]), n: gira };
    this.M = velho ? { p: (q) => velho.p(M.p(q)), n: (q) => velho.n(M.n(q)) } : M;
    f();
    this.M = velho;
  }
  ponto(p, n, u, v) {
    if (this.M) {
      p = this.M.p(p);
      n = this.M.n(n);
    }
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.t.push(u, v);
    this.c.push(...this.cor);
    return this.total - 1;
  }
  /** face de quatro cantos, dividida em pedaços de até `passo` metros */
  face(a, b, c, d, passo = 9, rep = 1) {
    const n = norma(vet(menos(b, a), menos(d, a))),
      U = hypot(...menos(b, a)),
      W = hypot(...menos(d, a)),
      nu = max(1, Math.ceil(U / passo)),
      nv = max(1, Math.ceil(W / passo)),
      o = this.total,
      du = (this.semente = ((this.semente ?? 0.13) * 7.31 + 0.377) % 1);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          q = [0, 1, 2].map((k) => mis(mis(a[k], b[k], u), mis(d[k], c[k], u), v));
        this.ponto(q, n, (u * U) / rep + du, (v * W) / rep + du * 0.61);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = o + j * (nu + 1) + i;
        this.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1);
      }
  }
  /** caixa pelo centro; sem = lados que não aparecem */
  caixa([x, y, z], [w, h, d], { passo = 9, sem = '' } = {}) {
    const a = w / 2,
      b = h / 2,
      c = d / 2,
      P = (i, j, k) => [x + i * a, y + j * b, z + k * c];
    if (!sem.includes('f')) this.face(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), passo);
    if (!sem.includes('t')) this.face(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), passo);
    if (!sem.includes('d')) this.face(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), passo);
    if (!sem.includes('e')) this.face(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), passo);
    if (!sem.includes('c')) this.face(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), passo);
    if (!sem.includes('b')) this.face(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), passo);
  }
  /** cano que segue uma lista de pontos; r pode mudar no caminho */
  cano(L, r, lados = 8, { fecha = false, tampa = false, junta = 0 } = {}) {
    const n = L.length,
      R = typeof r === 'function' ? r : () => r,
      o = this.total;
    let lado = null,
      v = 0;
    for (let k = 0; k < n; k++) {
      const a = L[fecha ? (k + n - 1) % n : max(0, k - 1)],
        b = L[fecha ? (k + 1) % n : min(n - 1, k + 1)],
        t = norma(menos(b, a));
      if (!lado) lado = norma(vet(t, abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      lado = norma(menos(lado, mais([0, 0, 0], t, V3.ponto(lado, t))));
      const c = vet(t, lado);
      if (k) v += hypot(...menos(L[k], L[k - 1]));
      for (let j = 0; j <= lados; j++) {
        const g = (j / lados) * 2 * PI,
          d = mais(mais([0, 0, 0], lado, cos(g)), c, sin(g));
        this.ponto(mais(L[k], d, R(k / (n - 1))), d, (j / lados) * 2 * PI * R(k / (n - 1)) + junta, v);
      }
    }
    const m = fecha ? n : n - 1,
      s = lados + 1;
    for (let k = 0; k < m; k++)
      for (let j = 0; j < lados; j++) {
        const a = o + k * s + j,
          b = o + ((k + 1) % n) * s + j;
        this.i.push(a, a + 1, b + 1, a, b + 1, b);
      }
    if (tampa)
      for (const [k, q] of [
        [0, -1],
        [n - 1, 1],
      ]) {
        const a = L[max(0, k - 1)],
          b = L[min(n - 1, k + 1)],
          t = mais([0, 0, 0], norma(menos(b, a)), q),
          z = this.total;
        for (let j = 0; j < lados; j++) {
          const w = 3 * (o + k * s + j),
            pt = this.p.slice(w, w + 3),
            M = this.M;
          this.M = null; // o ponto já está no lugar
          this.ponto(pt, M ? M.n(t) : t, 0.1 * cos(j), 0.1 * sin(j));
          this.M = M;
        }
        for (let j = 1; j < lados - 1; j++) this.i.push(z, z + (q > 0 ? j : j + 1), z + (q > 0 ? j + 1 : j));
      }
  }
  barra(a, b, r, lados = 6) {
    this.cano([a, b], r, lados);
  }
  /** disco ou anel deitado no plano de n */
  disco(c, n, r1, r0 = 0, lados = 24) {
    n = norma(n);
    const u = norma(vet(abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)),
      w = vet(n, u),
      o = this.total;
    for (let j = 0; j <= lados; j++) {
      const g = (j / lados) * 2 * PI,
        d = mais(mais([0, 0, 0], u, cos(g)), w, sin(g));
      this.ponto(mais(c, d, r1), n, cos(g) * r1, sin(g) * r1);
      this.ponto(mais(c, d, r0), n, cos(g) * r0, sin(g) * r0);
    }
    for (let j = 0; j < lados; j++) {
      const a = o + 2 * j;
      this.i.push(a, a + 2, a + 3, a, a + 3, a + 1);
    }
  }
  /** perfil [raio, altura] girado em volta do eixo y */
  torno(c, L, lados = 20) {
    const o = this.total,
      s = lados + 1;
    let v = 0;
    L.forEach(([r, y], k) => {
      const a = L[max(0, k - 1)],
        b = L[min(L.length - 1, k + 1)],
        n = norma([b[1] - a[1], a[0] - b[0], 0]);
      if (k) v += hypot(r - L[k - 1][0], y - L[k - 1][1]);
      for (let j = 0; j <= lados; j++) {
        const g = (j / lados) * 2 * PI;
        this.ponto([c[0] + r * cos(g), c[1] + y, c[2] - r * sin(g)], [n[0] * cos(g), n[1], -n[0] * sin(g)], (j / lados) * 2 * PI * 0.3, v);
      }
    });
    for (let k = 0; k < L.length - 1; k++)
      for (let j = 0; j < lados; j++) {
        const a = o + k * s + j;
        this.i.push(a, a + 1, a + s + 1, a, a + s + 1, a + s);
      }
  }
}

/* ---------- casco: meia-boca do navio em função da altura e da distância da ponta ---------- */
const suave = (P) => (x) => {
  let i = 0;
  while (i < P.length - 2 && x > P[i + 1][0]) i++;
  const [x0, y0] = P[i],
    [x1, y1] = P[i + 1],
    m = (k) =>
      k < 1 || k > P.length - 2
        ? (P[min(P.length - 1, k + 1)][1] - P[max(0, k - 1)][1]) / (P[min(P.length - 1, k + 1)][0] - P[max(0, k - 1)][0])
        : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]),
    w = x1 - x0,
    t = lim((x - x0) / w, -0.2, 1.2),
    t2 = t * t,
    t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * w * m(i) + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * w * m(i + 1);
};
export const ALTO = 23.4; // da quilha à borda
export const AGUA = 11; // linha-d'água
export const CALCO = 1.75; // altura dos calços onde a quilha apoia
const roda = suave([
  [0, -4.5],
  [5, -2.7],
  [8.6, -1.7],
  [11, -0.5],
  [14, 1.3],
  [18, 4.1],
  [ALTO, 8.3],
]);
const BB = { h: 4.75, r: 4.15, x: 7.7, c: -1.5, w: 2.62 };
const bulbo = (h) => {
  const t = 1 - ((h - BB.h) / BB.r) ** 2;
  return t > 0 ? BB.c + BB.x * t ** 0.5 : -99;
};
/** ponta do navio nesta altura (metros à frente da perpendicular de vante) */
export function ponta(h) {
  const a = bulbo(h),
    b = roda(h),
    k = 0.9,
    t = lim(0.5 + (0.5 * (a - b)) / k);
  return a < -50 ? b : mis(b, a, t) + k * t * (1 - t);
}
function meia(h, d) {
  const f = ponta(h) - d,
    ds = max(0, roda(h) - f),
    q = sua(6, ALTO, h),
    L = mis(47, 16.5, q),
    p = mis(1.3, 0.9, q),
    fundo = mis(lim(h / 8) ** 0.6, 1, sua(14, 50, ds)),
    w = (15 * (1 - exp(-((ds / L) ** p))) + min(0.55, sqrt(0.7 * ds))) * fundo,
    t = 1 - ((h - BB.h) / BB.r) ** 2,
    X = f - BB.c,
    b = t > 0 ? BB.w * (X > 0 ? sqrt(max(0, t - (X / BB.x) ** 2)) : sqrt(t) * mis(1, 0.72, sua(0, 13, -X))) : 0,
    m = min(0.3, sqrt(0.4 * d));
  return (b ** 2.6 + w ** 2.6 + m ** 2.6) ** (1 / 2.6);
}
/** navio na doca: ponta do bulbo, para onde a proa aponta */
export const NAVIO = { x: 0.55, z: -35.5, giro: -0.2 };
const FX = sin(NAVIO.giro),
  FZ = cos(NAVIO.giro);
/** ponto do casco no mundo: lado (1 = boreste, -1 = bombordo), altura, distância da ponta, folga para fora */
export function casco(lado, h, d) {
  const f = ponta(h) - d - (BB.c + BB.x),
    x = lado * meia(h, d);
  return [NAVIO.x + FX * f + FZ * x, h + CALCO, NAVIO.z + FZ * f - FX * x];
}
export function normalCasco(lado, h, d) {
  const e = 0.03,
    dd = max(e, d),
    a = menos(casco(lado, h, dd + e), casco(lado, h, dd - e)),
    b = menos(casco(lado, min(ALTO, h + e), dd), casco(lado, max(0, h - e), dd));
  return norma(vet(lado > 0 ? a : b, lado > 0 ? b : a));
}
export const COMPRIDO = 58; // até onde o casco aparece antes da névoa fechar
/** quanto do desenho largo do casco cada coluna ocupa: mais fino perto da ponta */
export const colunas = (u) => COMPRIDO * u ** 1.9;
export const colunaDe = (d) => (d / COMPRIDO) ** (1 / 1.9);
