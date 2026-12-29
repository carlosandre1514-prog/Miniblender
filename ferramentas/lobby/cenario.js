// O dique seco da tela inicial: navio na doca, âncoras, andaime, paredões, holofotes e a oficina do arsenal.
import { Malha, V3, mis, lim, sua, sorte, casco, normalCasco, colunas, colunaDe, ponta, NAVIO, ALTO, AGUA, CALCO } from './forma.js';
const { sin, cos, PI, hypot, max, min } = Math;
const { mais, menos, norma, vet } = V3;

/** onde cada coisa fica, em metros; o personagem está na origem, olhando para +z */
export const LUGAR = {
  oficina: { x: -8.2, z: -3.9, giro: 0.62 },
  bancada: [-6.32, 1.32, -1.3],
  solda: [3.1, 6.2, -43.6],
};
const COR = {
  tinta: [0.93, 0.9, 0.84, 0.1],
  preto: [0.045, 0.045, 0.05, 0.35],
  corrente: [0.07, 0.065, 0.062, 0.6],
  amarelo: [0.8, 0.47, 0.03, 0.22],
  verde: [0.03, 0.19, 0.17, 0.25],
  tubo: [0.42, 0.42, 0.4, 0.5],
  madeira: [0.36, 0.25, 0.15, 0],
  borracha: [0.022, 0.022, 0.024, 0],
  cinza: [0.3, 0.31, 0.31, 0.3],
  creme: [0.62, 0.57, 0.46, 0.18],
  branco: [0.8, 0.8, 0.78, 0.15],
  latao: [0.42, 0.3, 0.1, 0.1],
  azul: [0.03, 0.11, 0.24, 0.3],
};
export const LAMPADAS = [];
const holofote = (p, para, cor, alcance, fora = 0.62, dentro = 0.85) =>
  LAMPADAS.push({ tipo: 3, p, d: norma(menos(para, p)), cor, alcance, fora, dentro });
const lampada = (p, cor, alcance) => LAMPADAS.push({ tipo: 0, p, d: [0, -1, 0], cor, alcance });
/** mapa de luz: lado em pontos e o recorte [x, y, largura, altura] de cada peça grande; o resto guarda a luz por vértice */
export const LUZ = { lado: 2048, chao: [8, 8, 1024, 1144], casco_d: [1048, 8, 992, 880], casco_e: [1048, 904, 992, 880] };
/** sol do dia e do fim da tarde, e os pontos onde a luz é medida para o que se mexe */
export const SOL = { dia: V3.norma([0.6, 0.72, -0.34]), tarde: V3.norma([0.74, 0.335, -0.58]) };
export const SONDAS = [[0, 1.15, 0], LUGAR.bancada];
/** pontos de luz que ganham halo na tela: posição, tamanho, cor (0 quente, 1 fria), só à noite */
export const HALOS = [];

/* ---------- dígitos das marcas de calado, em blocos de 3 por 5 ---------- */
const GRADE = {
  0: '111101101101111',
  1: '010010010010010',
  2: '111001111100111',
  3: '111001111001111',
  4: '101101111001001',
  5: '111100111001111',
  6: '111100111101111',
  7: '111001001001001',
  8: '111101111101111',
  9: '111101111001111',
  M: '111111101101101',
};
function digitos(m, texto, lado, h0, d0, alto) {
  const q = alto / 5,
    larg = q * 0.9;
  [...texto].forEach((ch, k) => {
    const g = GRADE[ch];
    // lido por quem está de fora: em bombordo a escrita corre para a popa, em boreste para a proa
    const ini = lado > 0 ? d0 + k * larg * 3.9 : d0 + (texto.length - 1 - k) * larg * 3.9;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++) {
        if (g[j * 3 + i] !== '1') continue;
        const c = lado > 0 ? i : 2 - i,
          a = ini + c * larg,
          h = h0 + alto - j * q,
          P = (hh, dd) => mais(casco(lado, hh, dd), normalCasco(lado, hh, dd), 0.012);
        const A = P(h - q, a),
          B = P(h - q, a + larg),
          C = P(h, a + larg),
          D = P(h, a);
        lado > 0 ? m.face(A, B, C, D) : m.face(B, A, D, C);
      }
  });
}

/* ---------- navio ---------- */
function navio(add) {
  for (const lado of [1, -1]) {
    const m = new Malha(),
      nu = 76,
      hs = [];
    for (let k = 0; k <= 92; k++) hs.push(ALTO * (k / 92));
    m.l = []; // mapa de luz: cada bordo numa coluna
    hs.forEach((h) => {
      for (let i = 0; i <= nu; i++) {
        const d = colunas(i / nu),
          p = casco(lado, h, d),
          n =
            d < 0.02
              ? norma([sin(NAVIO.giro) + (lado * cos(NAVIO.giro)) / 9, normalCasco(lado, h, 0.05)[1], cos(NAVIO.giro)])
              : normalCasco(lado, h, d);
        m.ponto(p, n, i / nu, h / ALTO);
      }
    });
    for (let j = 0; j < hs.length - 1; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i,
          b = a + 1,
          c = a + nu + 2,
          e = a + nu + 1;
        lado > 0 ? m.i.push(a, b, c, a, c, e) : m.i.push(a, c, b, a, e, c);
      }
    add(lado > 0 ? 'casco_d' : 'casco_e', 'casco', m);
  }
  const t = new Malha();
  t.cor = COR.tinta;
  for (const lado of [1, -1]) {
    // calado em metros: o número inteiro grande e as dezenas de centímetros entre um e outro
    for (let c = 1; c <= 13; c++) {
      digitos(t, `${c}M`, lado, c, c < 9 ? 7.4 : 0.9, 0.42);
      for (const s of [2, 4, 6, 8]) digitos(t, `${s}`, lado, c + s / 10, c < 9 ? 7.4 : 0.9, 0.12);
    }
    // sinal de proa com bulbo
    const h = AGUA + 2.4,
      d = 7.2,
      P = (a, b) => mais(casco(lado, h + b, d + a), normalCasco(lado, h + b, d + a), 0.012),
      anel = (r1, r0) => {
        for (let k = 0; k < 28; k++) {
          const a = (k / 28) * 2 * PI,
            b = ((k + 1) / 28) * 2 * PI,
            Q = [P(cos(a) * r0, sin(a) * r0), P(cos(a) * r1, sin(a) * r1), P(cos(b) * r1, sin(b) * r1), P(cos(b) * r0, sin(b) * r0)];
          lado > 0 ? t.face(...Q) : t.face(Q[1], Q[0], Q[3], Q[2]);
        }
      };
    anel(0.95, 0.8);
    for (const g of [PI / 4, (3 * PI) / 4]) {
      const u = [cos(g) * 0.8, sin(g) * 0.8],
        w = [-sin(g) * 0.075, cos(g) * 0.075],
        n = 6;
      for (let k = 0; k < n; k++) {
        const a = mis(-1, 1, k / n),
          b = mis(-1, 1, (k + 1) / n),
          Q = [
            P(u[0] * a - w[0], u[1] * a - w[1]),
            P(u[0] * b - w[0], u[1] * b - w[1]),
            P(u[0] * b + w[0], u[1] * b + w[1]),
            P(u[0] * a + w[0], u[1] * a + w[1]),
          ];
        lado > 0 ? t.face(...Q) : t.face(Q[1], Q[0], Q[3], Q[2]);
      }
    }
  }
  add('marcas', 'aco', t);
  // borda e convés da proa
  const b = new Malha();
  b.cor = COR.cinza;
  for (const lado of [1, -1]) {
    const L = [];
    for (let k = 0; k <= 40; k++) L.push(casco(lado, ALTO, colunas(k / 40)));
    b.cano(L, 0.13, 6);
  }
  add('borda', 'aco', b);
  // calços da quilha e escoras do bojo
  const c = new Malha(),
    mad = new Malha();
  mad.cor = COR.madeira;
  c.cor = [0.5, 0.49, 0.46, 0];
  const eixo = (f) => [NAVIO.x + sin(NAVIO.giro) * f, NAVIO.z + cos(NAVIO.giro) * f];
  for (let k = 0; k < 26; k++) {
    const [x, z] = eixo(-7.4 - k * 2.05);
    c.em([x, 0, z], NAVIO.giro, () => c.caixa([0, 0.62, 0], [1.7, 1.24, 1.15], { sem: 'b' }));
    mad.em([x, 0, z], NAVIO.giro, () => {
      mad.caixa([0, 1.37, 0], [1.6, 0.26, 1.05], { sem: 'b' });
      mad.caixa([0, 1.62, 0], [1.5, 0.24, 0.98], { sem: 'b' });
    });
  }
  for (const lado of [1, -1])
    for (let k = 0; k < 9; k++) {
      const d = 17 + k * 4.1,
        p = casco(lado, 1.6, d);
      c.em([p[0], 0, p[2]], NAVIO.giro, () => c.caixa([0, 0.8, 0], [1.5, 1.6, 1.2], { sem: 'b' }));
      mad.em([p[0], 0, p[2]], NAVIO.giro, () => mad.caixa([0, 1.6 + (p[1] - 1.6) / 2, 0], [1.3, max(0.3, p[1] - 1.55), 1], {}));
    }
  add('calcos', 'concreto', c);
  add('madeira', 'aco', mad);
}

/* ---------- âncoras com corrente ---------- */
function elo(m, c, eixo, frente, r = 0.17, g = 0.042) {
  // elo com travessa: argola esticada
  const u = norma(eixo),
    w = norma(menos(frente, mais([0, 0, 0], u, V3.ponto(frente, u)))),
    L = [];
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * 2 * PI,
      s = sin(a),
      y = s * r * 0.62 + Math.sign(s) * r * 0.62;
    L.push(mais(mais(c, u, y), w, cos(a) * r * 0.72));
  }
  m.cano(L, g, 6, { fecha: true });
  m.barra(mais(c, w, -r * 0.7), mais(c, w, r * 0.7), g * 0.62, 5);
}
function ancora(lado) {
  const m = new Malha(),
    h = 17.4,
    d = 7.2,
    esc = casco(lado, h, d),
    n = normalCasco(lado, h, d),
    topo = mais(esc, n, 0.42),
    pe = [topo[0] + lado * 0.05, lado > 0 ? 8.9 : 9.7, topo[2] + 0.1];
  m.cor = COR.corrente;
  // corrente do escovém até a manilha
  const N = Math.round((topo[1] - pe[1]) / 0.34);
  for (let k = 0; k <= N; k++)
    elo(
      m,
      [0, 1, 2].map((q) => mis(topo[q], pe[q], k / N) - pe[q]),
      menos(topo, pe),
      k % 2 ? [1, 0, 0] : [0, 0, 1],
    );
  m.cor = COR.preto;
  // manilha, haste, cruz e patas
  const Y = -0.3;
  m.cano(
    [
      [-0.2, Y - 0.32, 0],
      [-0.21, Y - 0.02, 0],
      [-0.12, Y + 0.14, 0],
      [0.12, Y + 0.14, 0],
      [0.21, Y - 0.02, 0],
      [0.2, Y - 0.32, 0],
    ],
    0.062,
    8,
    { tampa: true },
  );
  m.barra([-0.3, Y - 0.3, 0], [0.3, Y - 0.3, 0], 0.07, 8);
  const haste = (y0, w0, y1, w1, p0, p1) => {
    const A = [-w0, y0, p0],
      B = [w0, y0, p0],
      C = [w1, y1, p1],
      D = [-w1, y1, p1],
      z = (q) => [q[0], q[1], -q[2]];
    m.face(A, B, C, D);
    m.face(z(B), z(A), z(D), z(C));
    m.face(B, z(B), z(C), C);
    m.face(z(A), A, D, z(D));
  };
  haste(Y - 2.75, 0.24, Y - 0.12, 0.13, 0.17, 0.1);
  m.caixa([0, Y - 2.86, 0], [1.75, 0.5, 0.62], { passo: 1 });
  m.caixa([0, Y - 3.06, 0], [1.2, 0.34, 0.86], { passo: 1 });
  for (const s of [-1, 1]) {
    // pata: prancha que afina até a unha, virada um pouco para fora
    const B = [
        [s * 0.5, Y - 3.02, 0.34],
        [s * 1.02, Y - 2.95, 0.34],
      ],
      U = [s * 1.0, Y - 1.35, 0.6],
      e = 0.14;
    for (const [q, g] of [
      [e, 1],
      [-e, -1],
    ]) {
      const a = [B[0][0], B[0][1], B[0][2] * 0 + q],
        b = [B[1][0], B[1][1], q],
        t1 = [U[0] - s * 0.1, U[1], U[2] * 0.55 + q * 0.3],
        t0 = [U[0] - s * 0.27, U[1] - 0.06, U[2] * 0.55 + q * 0.3];
      s > 0 === g > 0 ? m.face(a, b, t1, t0, 0.6) : m.face(b, a, t0, t1, 0.6);
      if (g > 0) {
        const f = (v) => [v[0], v[1], v[2] - (v === a || v === b ? 2 * e : e * 0.6)];
        s > 0 ? m.face(b, f(b), f(t1), t1, 0.6) : m.face(f(b), b, t1, f(t1), 0.6);
        s > 0 ? m.face(f(a), a, t0, f(t0), 0.6) : m.face(a, f(a), f(t0), t0, 0.6);
        s > 0 ? m.face(t0, t1, f(t1), f(t0)) : m.face(t1, t0, f(t0), f(t1));
      }
    }
  }
  return { m, pivo: pe, topo, esc, n };
}

/* ---------- paredões da doca ---------- */
const MEIA = 19;
function paredoes(add) {
  const m = new Malha(),
    g = new Malha(),
    perfil = [
      [0, 0],
      [0, 3.4],
      [0.95, 3.4],
      [0.95, 6.8],
      [1.9, 6.8],
      [1.9, 10.2],
      [2.85, 10.2],
      [2.85, 13.2],
      [26, 13.2],
    ],
    z0 = 16,
    z1 = -128;
  m.cor = [0.5, 0.49, 0.46, 0];
  for (const s of [1, -1])
    for (let k = 0; k < perfil.length - 1; k++) {
      const [a, y0] = perfil[k],
        [b, y1] = perfil[k + 1],
        A = [s * (MEIA + a), y0, z0],
        B = [s * (MEIA + a), y0, z1],
        C = [s * (MEIA + b), y1, z1],
        D = [s * (MEIA + b), y1, z0],
        passo = k === perfil.length - 2 ? 6 : 2.2;
      s > 0 ? m.face(B, A, D, C, passo) : m.face(A, B, C, D, passo);
    }
  // cabeceira da doca, atrás da câmera: só entra nos reflexos
  m.face([-MEIA, 0, z0], [MEIA, 0, z0], [MEIA, 13.2, z0], [-MEIA, 13.2, z0], 5);
  add('paredoes', 'concreto', m);
  for (const s of [1, -1]) {
    const x = s * (MEIA + 3.3);
    g.cor = COR.amarelo;
    for (let z = 14; z > -100; z -= 2.6) g.barra([x, 13.2, z], [x, 14.3, z], 0.034, 5);
    for (const y of [13.75, 14.3]) g.barra([x, y, z0], [x, y, -100], 0.03, 5);
    // canos ao longo do paredão
    g.cor = COR.cinza;
    g.barra([s * (MEIA + 0.72), 3.6, z0], [s * (MEIA + 0.72), 3.6, -110], 0.16, 7);
    g.cor = COR.verde;
    g.barra([s * (MEIA + 0.38), 3.55, z0], [s * (MEIA + 0.38), 3.55, -110], 0.1, 7);
    // escadas de marinheiro
    g.cor = COR.amarelo;
    for (const z of [-9, -37, -64])
      for (let n = 0; n < 4; n++) {
        const xx = s * (MEIA - 0.12 + n * 0.95),
          y = n * 3.4;
        for (const q of [-0.24, 0.24]) g.barra([xx, y, z + q], [xx, y + 4.2, z + q], 0.028, 5);
        for (let k = 1; k < 12; k++) g.barra([xx, y + k * 0.3, z - 0.24], [xx, y + k * 0.3, z + 0.24], 0.016, 4);
      }
    // luminárias na parede
    for (let z = 3; z > -100; z -= 9) {
      const p = [s * (MEIA - 0.16), 2.75, z];
      g.cor = COR.cinza;
      g.caixa([p[0], p[1] + 0.12, p[2]], [0.3, 0.1, 0.62]);
      HALOS.push({ p: [p[0] - s * 0.1, p[1], p[2]], r: 1.5, frio: 0 });
      if (z > -75) lampada([p[0] - s * 0.2, p[1] - 0.05, p[2]], [16, 9.2, 4.2], 10);
    }
    // postes no cais
    for (let z = 4, k = 0; z > -110; z -= 23, k++) {
      const q = [s * (MEIA + 5.2), 13.2, z];
      g.cor = COR.cinza;
      g.barra(q, [q[0], 22.4, z], 0.12, 6);
      g.barra([q[0], 22.3, z], [q[0] - s * 1.8, 22.7, z], 0.07, 6);
      g.caixa([q[0] - s * 1.8, 22.62, z], [0.8, 0.16, 0.42]);
      HALOS.push({ p: [q[0] - s * 1.8, 22.45, z], r: 3.4, frio: 1 });
      if (z > -95) LAMPADAS.push({ tipo: 0, p: [q[0] - s * 1.8, 22.3, z], d: [0, -1, 0], cor: [75, 86, 92], alcance: 34 });
    }
  }
  add('grades', 'aco', g);
}

/* ---------- guindastes e galpões, ao fundo ---------- */
function trelica(m, a, b, w0, w1, vaos, r = 0.09) {
  const t = norma(menos(b, a)),
    u = norma(vet(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    v = vet(t, u),
    L = [];
  for (let k = 0; k <= vaos; k++) {
    const c = [0, 1, 2].map((q) => mis(a[q], b[q], k / vaos)),
      w = mis(w0, w1, k / vaos) / 2;
    L.push(
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([i, j]) => mais(mais(c, u, i * w), v, j * w)),
    );
  }
  for (let q = 0; q < 4; q++) m.barra(L[0][q], L[vaos][q], r, 5);
  for (let k = 0; k < vaos; k++)
    for (let q = 0; q < 4; q++) {
      const s = (q + 1) % 4;
      m.barra(L[k][q], L[k][s], r * 0.6, 4);
      k % 2 ? m.barra(L[k][q], L[k + 1][s], r * 0.55, 4) : m.barra(L[k][s], L[k + 1][q], r * 0.55, 4);
    }
}
function fundo(add) {
  const m = new Malha(),
    P = new Malha();
  for (const [x, z, giro, el] of [
    [-27.5, -34, -0.75, 0.62],
    [29, -66, 2.35, 0.75],
    [-30, -92, -1.2, 0.5],
  ]) {
    m.cor = COR.amarelo;
    const y = 13.2;
    for (const i of [-1, 1]) for (const j of [-1, 1]) m.barra([x + i * 3, y, z + j * 3], [x + i * 1.7, y + 9, z + j * 1.7], 0.32, 6);
    m.caixa([x, y + 9.2, z], [4.6, 0.6, 4.6]);
    trelica(m, [x, y + 9.5, z], [x, y + 17, z], 2.6, 2.4, 5, 0.12);
    m.cor = COR.creme;
    m.em([x, y + 17, z], giro, () => {
      m.caixa([0, 1.6, 1.4], [3, 3, 5]);
      m.cor = COR.amarelo;
      trelica(m, [0, 1.5, -1.2], [0, 1.5 + 30 * sin(el), -1.2 - 30 * cos(el)], 1.9, 0.8, 13, 0.1);
      trelica(m, [0, 3, 1], [0, 10.5, 0.4], 1.6, 0.5, 4, 0.1);
      m.cor = COR.preto;
      m.barra([0, 10.4, 0.4], [0, 1.5 + 29 * sin(el), -1.2 - 29 * cos(el)], 0.05, 4);
      m.barra([0, 1.5 + 29.5 * sin(el), -1.2 - 29.5 * cos(el)], [0, -4, -1.2 - 29.5 * cos(el)], 0.045, 4);
      m.caixa([0, -4.6, -1.2 - 29.5 * cos(el)], [0.7, 1.2, 0.5]);
    });
  }
  add('guindastes', 'aco', m);
  P.cor = [0.44, 0.45, 0.45, 0];
  for (const [x, z, w, d, h] of [
    [-42, -30, 16, 70, 11],
    [43, -48, 18, 90, 14],
    [-46, -110, 20, 60, 17],
  ]) {
    P.caixa([x, 13.2 + h / 2, z], [w, h, d], { passo: 7, sem: 'b' });
    for (let k = 0; k < Math.round(d / 9); k++) {
      const a = z + d / 2 - k * 9;
      P.face(
        [x - w / 2, 13.2 + h, a],
        [x + w / 2, 13.2 + h, a],
        [x + w / 2, 13.2 + h + 3.2, a - 1.4],
        [x - w / 2, 13.2 + h + 3.2, a - 1.4],
        6,
      );
      P.face(
        [x + w / 2, 13.2 + h, a - 9],
        [x - w / 2, 13.2 + h, a - 9],
        [x - w / 2, 13.2 + h + 3.2, a - 1.4],
        [x + w / 2, 13.2 + h + 3.2, a - 1.4],
        6,
      );
    }
  }
  add('galpoes', 'concreto', P);
}

/* ---------- andaime encostado no casco, do lado direito de quem olha ---------- */
function andaime(add) {
  const m = new Malha(),
    w = new Malha(),
    r = sorte(7),
    vao = 2.35,
    fund = 1.25,
    niveis = 5,
    alt = 2,
    nv = 11;
  m.cor = COR.tubo;
  w.cor = COR.madeira;
  const larg = (d) =>
      max(...[0, 2, 4, 6, 8, 10].map((h) => hypot(casco(1, h, d)[0] - casco(-1, h, d)[0], casco(1, h, d)[2] - casco(-1, h, d)[2]) / 2)) +
      0.65,
    X = [sin(NAVIO.giro + PI / 2), 0, cos(NAVIO.giro + PI / 2)],
    A = [-sin(NAVIO.giro), 0, -cos(NAVIO.giro)],
    base = (f) => [NAVIO.x + A[0] * f, 0, NAVIO.z + A[2] * f];
  const no = [];
  for (let k = 0; k <= nv; k++) {
    const f = 6.6 + k * vao,
      b = larg(f + 0.4);
    no.push([mais(base(f), X, b), mais(base(f), X, b + fund)]);
  }
  no.forEach((q, k) => {
    for (const p of q) {
      m.barra(p, [p[0], niveis * alt + 1.1, p[2]], 0.026, 6);
      m.caixa([p[0], 0.02, p[2]], [0.18, 0.04, 0.18]);
    }
    for (let n = 1; n <= niveis; n++) {
      const y = n * alt;
      m.barra([q[0][0], y, q[0][2]], [q[1][0], y, q[1][2]], 0.024, 5);
      if (k === nv) continue;
      const u = no[k + 1];
      for (const j of [0, 1]) m.barra([q[j][0], y, q[j][2]], [u[j][0], y, u[j][2]], 0.024, 5);
      for (const e of [0.55, 1.05]) m.barra([q[1][0], y + e, q[1][2]], [u[1][0], y + e, u[1][2]], 0.022, 5);
      if ((k + n) % 2) m.barra([q[1][0], y - alt, q[1][2]], [u[1][0], y, u[1][2]], 0.022, 5);
      // pranchas, cada uma um pouco fora do lugar
      for (let j = 0; j < 4; j++) {
        if (r() < 0.1) continue;
        const t = (j + 0.5) / 4,
          P0 = [0, 1, 2].map((c) => mis(q[0][c], q[1][c], t)),
          P1 = [0, 1, 2].map((c) => mis(u[0][c], u[1][c], t)),
          c = [(P0[0] + P1[0]) / 2, y + 0.05 + r() * 0.01, (P0[2] + P1[2]) / 2],
          g = Math.atan2(P1[0] - P0[0], P1[2] - P0[2]) + (r() - 0.5) * 0.03,
          s = 0.75 + 0.5 * r();
        w.cor = [COR.madeira[0] * s, COR.madeira[1] * s, COR.madeira[2] * s, 0];
        w.em(c, g, () => w.caixa([0, 0, 0], [0.27, 0.045, vao + 0.3]));
      }
    }
  });
  add('andaime', 'aco', m);
  add('pranchas', 'aco', w);
  for (const [k, n] of [
    [1, 2],
    [4, 4],
    [7, 1],
  ]) {
    const q = no[k][1],
      p = [q[0], n * alt - 0.18, q[2]];
    lampada(p, [13, 7.6, 3.6], 9);
    HALOS.push({ p, r: 1.1, frio: 0 });
  }
}

/* ---------- holofote de tripé ---------- */
function tripe(m, l, [x, z], alvo, alto, cor, forca) {
  m.cor = COR.amarelo;
  const c = [x, 0, z];
  for (let k = 0; k < 3; k++) {
    const a = 0.5 + (k * 2 * PI) / 3,
      f = [x + cos(a) * 0.72, 0.03, z + sin(a) * 0.72];
    m.barra([x, 1.05, z], f, 0.022, 6);
    m.barra([x, 0.42, z], [x + cos(a) * 0.44, 0.42, z + sin(a) * 0.44], 0.013, 5);
    m.cor = COR.borracha;
    m.caixa(f, [0.09, 0.06, 0.09]);
    m.cor = COR.amarelo;
  }
  m.barra([x, 0.35, z], [x, alto, z], 0.03, 8);
  m.cor = COR.tubo;
  m.barra([x, alto - 0.9, z], [x, alto + 0.12, z], 0.022, 8);
  const g = Math.atan2(alvo[0] - x, alvo[2] - z),
    inc = -Math.atan2(alvo[1] - alto, hypot(alvo[0] - x, alvo[2] - z));
  m.em([x, alto + 0.14, z], g, () => m.barra([-0.52, 0, 0], [0.52, 0, 0], 0.024, 6));
  for (const s of [-1, 1]) {
    const q = [x + cos(g) * s * 0.32, alto + 0.34, z - sin(g) * s * 0.32];
    m.em(
      q,
      g,
      () => {
        m.cor = COR.amarelo;
        m.caixa([0, 0, -0.05], [0.5, 0.36, 0.12]);
        m.cor = COR.preto;
        for (let k = -4; k <= 4; k++) m.caixa([k * 0.052, 0, -0.15], [0.01, 0.3, 0.09]);
        for (const [a, b] of [
          [0.17, 0],
          [-0.17, 0],
        ])
          m.caixa([0, a, 0.03 + b], [0.5, 0.02, 0.08]);
        for (const a of [-0.24, 0.24]) m.caixa([a, 0, 0.03], [0.02, 0.36, 0.08]);
        // grade de proteção
        for (let k = -3; k <= 3; k++) m.barra([k * 0.064, -0.17, 0.075], [k * 0.064, 0.17, 0.075], 0.004, 4);
      },
      inc,
    );
    l.em(q, g, () => l.face([-0.22, -0.15, 0.02], [0.22, -0.15, 0.02], [0.22, 0.15, 0.02], [-0.22, 0.15, 0.02]), inc);
    const d = norma(menos(alvo, q));
    holofote(
      mais(q, d, 0.12),
      alvo,
      cor.map((v) => v * forca),
      62,
    );
    HALOS.push({ p: mais(q, d, 0.09), r: 1.25, frio: 1, d });
  }
  return c;
}

/* ---------- oficina de armas: contêiner aberto na ponta ---------- */
function oficina(add, luzes) {
  const m = new Malha(),
    { x, z, giro } = LUGAR.oficina,
    L = 6.06,
    W = 2.44,
    H = 2.59,
    onda = 0.036,
    chapa = (A, U, T, n, comp, alto) => {
      // chapa ondulada: trapézios ao longo de U
      const passo = 0.278,
        N = Math.round(comp / passo);
      for (let k = 0; k < N; k++) {
        const s = comp / N,
          a = k * s,
          P = (u, f, t) => mais(mais(mais(A, U, a + u * s), n, f * onda), T, t),
          Q = [
            [0, 1],
            [0.25, 1],
            [0.5, -1],
            [0.75, -1],
            [1, 1],
          ];
        for (let q = 0; q < 4; q++) {
          m.face(P(Q[q][0], Q[q][1], 0), P(Q[q + 1][0], Q[q + 1][1], 0), P(Q[q + 1][0], Q[q + 1][1], alto), P(Q[q][0], Q[q][1], alto), 0.9);
          m.face(
            P(Q[q + 1][0], Q[q + 1][1] - 0.3, 0),
            P(Q[q][0], Q[q][1] - 0.3, 0),
            P(Q[q][0], Q[q][1] - 0.3, alto),
            P(Q[q + 1][0], Q[q + 1][1] - 0.3, alto),
            0.9,
          );
        }
      }
    };
  m.em([x, 0.12, z], giro, () => {
    m.cor = COR.verde;
    const a = W / 2,
      b = L / 2;
    chapa([a, 0.14, b - 0.08], [0, 0, -1], [0, 1, 0], [1, 0, 0], L - 0.16, H - 0.28);
    chapa([-a, 0.14, -b + 0.08], [0, 0, 1], [0, 1, 0], [-1, 0, 0], L - 0.16, H - 0.28);
    chapa([a - 0.1, 0.14, -b], [-1, 0, 0], [0, 1, 0], [0, 0, -1], W - 0.2, H - 0.28);
    chapa([-a + 0.06, H - 0.03, b - 0.1], [0, 0, -1], [1, 0, 0], [0, 1, 0], L - 0.2, W - 0.12);
    // colunas, travessas e cantoneiras
    for (const i of [-1, 1]) {
      for (const k of [-1, 1]) {
        m.caixa([i * (a - 0.06), H / 2, k * (b - 0.06)], [0.16, H, 0.16], { passo: 0.9 });
        m.cor = COR.cinza;
        for (const y of [0.06, H - 0.06]) m.caixa([i * (a - 0.05), y, k * (b - 0.05)], [0.18, 0.13, 0.18]);
        m.cor = COR.verde;
      }
      m.caixa([i * (a - 0.03), 0.08, 0], [0.12, 0.16, L], { passo: 0.9 });
      m.caixa([i * (a - 0.03), H - 0.04, 0], [0.1, 0.1, L], { passo: 0.9 });
    }
    for (const y of [0.08, H - 0.06]) m.caixa([0, y, b - 0.04], [W, 0.15, 0.1], { passo: 0.9 });
    // piso de compensado
    m.cor = [0.3, 0.2, 0.12, 0];
    m.face([-a, 0.17, b], [a, 0.17, b], [a, 0.17, -b], [-a, 0.17, -b], 0.6);
    // portas abertas
    for (const s of [-1, 1])
      m.em([s * a, 0, b], s * 1.95, () => {
        m.cor = COR.verde;
        const c = -s * (W / 4);
        m.caixa([c, H / 2, 0.02], [W / 2 - 0.02, H - 0.16, 0.045], { passo: 0.7 });
        for (let k = 0; k < 4; k++) m.caixa([c, 0.45 + k * 0.56, 0.055], [W / 2 - 0.16, 0.2, 0.035], { passo: 0.7 });
        m.cor = COR.tubo;
        for (const q of [-0.28, 0.12]) {
          m.barra([c + q, 0.08, 0.1], [c + q, H - 0.08, 0.1], 0.019, 6);
          m.caixa([c + q, 1.05, 0.13], [0.3, 0.05, 0.03]);
        }
      });
    // parede do fundo: painel de ferramentas e armas
    m.cor = [0.2, 0.21, 0.2, 0];
    m.face([-a + 0.14, 0.3, -b + 0.12], [a - 0.14, 0.3, -b + 0.12], [a - 0.14, H - 0.25, -b + 0.12], [-a + 0.14, H - 0.25, -b + 0.12], 0.5);
    // prateleiras dos lados
    for (const s of [-1, 1]) {
      m.cor = COR.cinza;
      for (const y of [0.55, 1.15, 1.75]) m.caixa([s * (a - 0.3), y, -0.7], [0.46, 0.035, 3.6], { passo: 0.6 });
      for (const k of [-2.45, -1.2, 0.05, 1.05]) m.caixa([s * (a - 0.1), 1.0, k], [0.04, 1.75, 0.04], { passo: 0.6 });
    }
    // caixas de munição e maletas
    const r = sorte(11);
    for (const s of [-1, 1])
      for (const y of [0.17, 0.57, 1.17, 1.77])
        for (let k = -2.3; k < 1;) {
          const w = 0.22 + r() * 0.34,
            h = 0.14 + r() * 0.2,
            v = r();
          if (r() < 0.8) {
            m.cor =
              v < 0.45 ? [0.1, 0.13, 0.07, 0.15] : v < 0.7 ? [0.05, 0.05, 0.055, 0.1] : v < 0.85 ? COR.madeira : [0.32, 0.22, 0.05, 0.2];
            m.caixa([s * (a - 0.3), y + h / 2 + 0.01, k + w / 2], [0.34, h, w - 0.03]);
          }
          k += w;
        }
    // luz de teto
    m.cor = COR.branco;
    m.caixa([0, H - 0.17, 0.4], [0.16, 0.05, 2.7]);
    luzes.em([x, 0.12, z], giro, () =>
      luzes.face([-0.06, H - 0.2, -0.9], [0.06, H - 0.2, -0.9], [0.06, H - 0.2, 1.7], [-0.06, H - 0.2, 1.7]),
    );
  });
  add('oficina', 'aco', m);
  const G = (p) => [x + p[0] * cos(giro) + p[2] * sin(giro), 0.12 + p[1], z + p[2] * cos(giro) - p[0] * sin(giro)];
  for (const k of [-0.5, 0.4, 1.3]) lampada(G([0, H - 0.26, k]), [9, 9.6, 9.2], 9);
  LUGAR.fundoOficina = G([0, 1.35, -L / 2 + 0.16]);
  HALOS.push({ p: G([0, H - 0.24, 0.4]), r: 1.3, frio: 1 });
}

/* ---------- miudezas no chão ---------- */
function tambor(m, x, z, cor, tomba = false) {
  m.cor = cor;
  const R = 0.292,
    H = 0.88,
    L = [
      [0, 0.02],
      [R - 0.02, 0.02],
      [R, 0],
      [R + 0.008, 0.02],
      [R, 0.05],
      [R, 0.27],
      [R + 0.014, 0.29],
      [R, 0.31],
      [R, 0.57],
      [R + 0.014, 0.59],
      [R, 0.61],
      [R, H - 0.05],
      [R + 0.008, H - 0.02],
      [R, H],
      [R - 0.02, H - 0.012],
      [0, H - 0.012],
    ];
  if (tomba) m.em([x, R, z], tomba, () => m.torno([0, -H / 2, 0], L, 22), PI / 2);
  else m.torno([x, 0, z], L, 22);
}
function miudezas(add) {
  const m = new Malha(),
    r = sorte(23);
  tambor(m, 5.3, -5.4, [0.06, 0.16, 0.3, 0.45]);
  tambor(m, 5.95, -5.05, COR.verde);
  tambor(m, 5.75, -5.85, [0.35, 0.05, 0.03, 0.5]);
  tambor(m, 6.7, -4.0, [0.4, 0.4, 0.38, 0.5], 0.9);
  tambor(m, -4.1, -10.6, [0.35, 0.05, 0.03, 0.5]);
  // cilindros de gás presos num carrinho
  m.em([6.1, 0, -8.2], -0.5, () => {
    for (const [x, c] of [
      [-0.17, [0.02, 0.1, 0.03, 0.2]],
      [0.17, [0.3, 0.04, 0.03, 0.25]],
    ]) {
      m.cor = c;
      m.torno(
        [x, 0.12, 0],
        [
          [0, 0],
          [0.115, 0.01],
          [0.115, 1.25],
          [0.1, 1.36],
          [0.045, 1.43],
          [0.04, 1.5],
          [0.05, 1.5],
          [0.05, 1.6],
          [0, 1.62],
        ],
        16,
      );
    }
    m.cor = COR.amarelo;
    for (const x of [-0.32, 0.32]) m.barra([x, 0.1, -0.16], [x, 1.2, -0.2], 0.017, 6);
    m.barra([-0.32, 1.2, -0.2], [0.32, 1.2, -0.2], 0.017, 6);
    m.caixa([0, 0.1, 0], [0.66, 0.03, 0.34]);
    m.cor = COR.borracha;
    for (const s of [-1, 1]) m.barra([s * 0.34, 0.15, -0.16], [s * 0.41, 0.15, -0.16], 0.15, 14);
  });
  // carretel de cabo
  m.em([-4.6, 0, -8.3], 0.5, () => {
    m.cor = COR.madeira;
    for (const s of [-1, 1])
      m.cano(
        [
          [s * 0.42, 0.72, 0],
          [s * 0.47, 0.72, 0],
        ],
        0.72,
        26,
        { tampa: true },
      );
    m.cor = COR.borracha;
    for (let k = 0; k < 9; k++)
      m.cano(
        Array.from({ length: 22 }, (_, i) => [-0.38 + k * 0.095, 0.72 + cos((i / 22) * 2 * PI) * 0.47, sin((i / 22) * 2 * PI) * 0.47]),
        0.046,
        6,
        { fecha: true },
      );
  });
  // caixotes
  const caixote = (x, y, z, s, g) =>
    m.em([x, y, z], g, () => {
      m.cor = [COR.madeira[0] * 1.15, COR.madeira[1] * 1.1, COR.madeira[2], 0];
      m.caixa([0, s / 2, 0], [s * 0.96, s * 0.96, s * 0.96], { passo: 0.5 });
      m.cor = COR.madeira;
      for (const i of [-1, 1])
        for (const k of [-1, 1]) {
          m.caixa([(i * s) / 2.04, s / 2, (k * s) / 2.04], [0.09, s, 0.09]);
          m.caixa([0, s / 2 + (i * s) / 2.2, (k * s) / 2.02], [s, 0.09, 0.05]);
          m.caixa([(k * s) / 2.02, s / 2 + (i * s) / 2.2, 0], [0.05, 0.09, s]);
        }
    });
  caixote(7.6, 0, -7.4, 1.1, 0.2);
  caixote(8.9, 0, -7.1, 1.0, -0.25);
  caixote(8.1, 1.12, -7.3, 0.8, 0.5);
  caixote(-5.6, 0, -11.4, 1.1, 0.4);
  // cabos dos holofotes pelo chão
  m.cor = COR.borracha;
  const cabo = (P, e = 0.016) => {
    const L = [];
    for (let k = 0; k < P.length - 1; k++)
      for (let i = 0; i < 9; i++) {
        const t = i / 9,
          a = P[max(0, k - 1)],
          b = P[k],
          c = P[k + 1],
          d = P[min(P.length - 1, k + 2)],
          f = (q) =>
            0.5 *
            (2 * b[q] +
              (c[q] - a[q]) * t +
              (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
              (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
        L.push([f(0), e, f(1)]);
      }
    m.cano(L, e, 6);
  };
  cabo([
    [-2.15, -10],
    [-2.7, -8.6],
    [-1.6, -7.2],
    [-2.6, -5.4],
    [-4.4, -5.2],
    [-6.2, -3.2],
  ]);
  cabo([
    [3.4, -12],
    [2.4, -9.8],
    [3.2, -7.7],
    [4.4, -7.4],
    [5.0, -6],
  ]);
  cabo(
    [
      [3.6, -12.8],
      [4.6, -16],
      [3.2, -20],
      [4.8, -27],
      [4.4, -38],
    ],
    0.022,
  );
  // parafusos e restos de solda
  for (let k = 0; k < 46; k++) {
    m.cor = r() < 0.6 ? COR.corrente : [0.25, 0.12, 0.05, 1];
    const x = (r() - 0.5) * 12,
      z = 2 - r() * 12,
      s = 0.012 + r() * 0.03;
    if (hypot(x, z) < 0.9) continue;
    m.em([x, s / 2, z], r() * 6, () => m.caixa([0, 0, 0], [s * (1 + 2 * r()), s, s]));
  }
  add('miudezas', 'aco', m);
}

/** gancho do guindaste, que balança acima da cena */
function gancho() {
  const m = new Malha();
  m.cor = COR.corrente;
  for (const x of [-0.13, 0.13]) m.barra([x, 0, 0], [x, 26, 0], 0.014, 5);
  m.cor = COR.amarelo;
  m.caixa([0, -0.32, 0], [0.46, 0.66, 0.24], { passo: 0.4 });
  m.cor = COR.preto;
  for (const y of [-0.12, -0.32, -0.52]) m.caixa([0, y, 0], [0.465, 0.07, 0.245]);
  m.cor = COR.corrente;
  m.barra([0, -0.64, 0], [0, -0.82, 0], 0.045, 8);
  const L = [];
  for (let k = 0; k <= 16; k++) {
    const a = mis(PI / 2, -PI * 0.98, k / 16);
    L.push([cos(a) * 0.17, -1.0 + sin(a) * 0.17, 0]);
  }
  m.cano(L, (t) => mis(0.05, 0.018, t ** 2), 8, { tampa: true });
  return { m, pivo: [-1.75, 5.35, -8.8] };
}

/** o chão da doca: perto, em mapa de luz; longe, por ponto */
export const CHAO = { x: 17, z0: 9, z1: -36 };
function chao(add) {
  const p = new Malha(),
    l = new Malha(),
    m = MEIA;
  p.face([-CHAO.x, 0, CHAO.z0], [CHAO.x, 0, CHAO.z0], [CHAO.x, 0, CHAO.z1], [-CHAO.x, 0, CHAO.z1], 3);
  l.face([-m, 0, CHAO.z1], [m, 0, CHAO.z1], [m, 0, -128], [-m, 0, -128], 2.6);
  l.face([-m, 0, 16], [m, 0, 16], [m, 0, CHAO.z0], [-m, 0, CHAO.z0], 2.6);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -m : CHAO.x,
      b = s < 0 ? -CHAO.x : m;
    l.face([a, 0, CHAO.z0], [b, 0, CHAO.z0], [b, 0, CHAO.z1], [a, 0, CHAO.z1], 2);
  }
  add('chao', 'chao', p);
  add('chao_longe', 'chao_longe', l);
}

/** lugar de um vértice no mapa de luz, de 0 a 1 */
export function noMapa(nome, m, i) {
  const [x, y, w, h] = LUZ[nome],
    u = nome === 'chao' ? (m.p[3 * i] + CHAO.x) / (2 * CHAO.x) : m.t[2 * i],
    v = nome === 'chao' ? (CHAO.z0 - m.p[3 * i + 2]) / (CHAO.z0 - CHAO.z1) : m.t[2 * i + 1];
  return [(x + u * w) / LUZ.lado, (y + v * h) / LUZ.lado];
}

/** monta tudo: lista de { nome, mat, m (Malha), pivo } */
export function cenario() {
  LAMPADAS.length = HALOS.length = 0;
  const P = [],
    add = (nome, mat, m, pivo) => P.push({ nome, mat, m, pivo }),
    luzes = new Malha(),
    t = new Malha();
  chao(add);
  navio(add);
  for (const lado of [1, -1]) {
    const a = ancora(lado);
    add(lado > 0 ? 'ancora_d' : 'ancora_e', 'aco', a.m, a.pivo);
    // escovém: o colar de aço por onde a corrente sai
    const e = new Malha(),
      u = norma(vet(a.n, [0, 1, 0])),
      w = vet(u, a.n);
    e.cor = COR.cinza;
    e.cano(
      Array.from({ length: 20 }, (_, k) =>
        mais(mais(mais(a.esc, a.n, 0.1), u, cos((k / 20) * 2 * PI) * 0.62), w, sin((k / 20) * 2 * PI) * 0.74),
      ),
      0.16,
      8,
      { fecha: true },
    );
    e.cor = [0.01, 0.01, 0.01, 0];
    e.disco(mais(a.esc, a.n, 0.05), a.n, 0.62, 0, 20);
    add('escovem' + lado, 'aco', e);
  }
  paredoes(add);
  fundo(add);
  andaime(add);
  tripe(t, luzes, [-2.15, -10.4], [-0.6, 8.5, -37], 2.75, [1, 0.93, 0.82], 620);
  tripe(t, luzes, [3.5, -12.6], [2.2, 11, -39], 2.35, [1, 0.93, 0.82], 620);
  tripe(t, luzes, [-6.4, -25], [-2.5, 12, -41], 2.6, [1, 0.93, 0.82], 330);
  add('tripes', 'aco', t);
  oficina(add, luzes);
  miudezas(add);
  const g = gancho();
  add('gancho', 'aco', g.m, g.pivo);
  add('luzes', 'brilho', luzes);
  // luz da frente, fora do quadro: a que desenha o personagem à noite
  holofote([4.6, 4.4, 6.4], [0, 1.0, 0], [150, 141, 126], 22, 0.8, 0.93);
  return { partes: P, lampadas: LAMPADAS, halos: HALOS };
}
export { mis, lim, sua, colunaDe, ponta, CALCO, ALTO, AGUA };
