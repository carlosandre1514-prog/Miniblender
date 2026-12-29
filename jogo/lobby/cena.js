// O dique seco da tela inicial em 3D: monta a cena, muda a hora, desenha o reflexo no chão molhado e cuida da câmera e do toque.
import * as T from '../lib/tres.js';
import { uniformesDoCais, material, passaCeu, passaLuz, materialDomo, materialFacho, materialRaio, materialGaroa } from './materiais.js';
import { Foco } from './foco.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  { min, max, sin, cos, exp, PI, hypot, abs } = Math,
  lim = T.MathUtils.clamp,
  mis = T.MathUtils.lerp;

/**
 * cada hora: céu, sol alto, sol baixo, lâmpadas, horizonte (perto e longe do sol), alto do céu, névoa e abertura do fundo;
 * heroi: as três luzes de quem está na frente [principal, contraluz da direita, contraluz da esquerda], quanto entra da luz do lugar (amb) e a abertura (abreH);
 * brilho: o clarão em volta das luzes; bruma: a neblina baixa do dique; raio: os raios de sol; chuva: a garoa;
 * sombra: de onde vem a sombra dele no chão; tom: contraste, cor, beirada escura e brilho do fundo; escuro: cor das sombras do fundo
 */
export const HORAS_CAIS = {
  dia: {
    ceu: [0.86, 0.95, 1.04],
    solD: [4.3, 3.62, 2.75],
    solT: [0, 0, 0],
    lam: [0.1, 0.1, 0.09],
    horA: [0.92, 0.88, 0.8],
    horB: [0.6, 0.69, 0.76],
    zen: [0.17, 0.33, 0.58],
    nev: 0.0047,
    abre: 0.56,
    heroi: [
      [2.55, 2.35, 2.1],
      [5.4, 4.6, 3.5],
      [1.6, 2.3, 3.4],
    ],
    amb: 0.44,
    abreH: 0.82,
    brilho: 0.42,
    bruma: 0.24,
    raio: 0.5,
    chuva: 0,
    sombra: [0.6, 0.72, -0.34],
    tom: [0.62, 1.24, 0.5, 1],
    escuro: [0.82, 0.96, 1.12],
    solda: 0.5,
  },
  tarde: {
    ceu: [0.5, 0.42, 0.46],
    solD: [0, 0, 0],
    solT: [7.2, 2.9, 0.92],
    lam: [0.62, 0.6, 0.56],
    horA: [2.1, 0.86, 0.3],
    horB: [0.44, 0.33, 0.38],
    zen: [0.1, 0.13, 0.27],
    nev: 0.006,
    abre: 0.6,
    heroi: [
      [2.1, 1.7, 1.5],
      [11.5, 5.2, 1.7],
      [1.8, 1.7, 3],
    ],
    amb: 0.46,
    abreH: 0.86,
    brilho: 0.7,
    bruma: 0.46,
    raio: 1,
    chuva: 0,
    sombra: [0.74, 0.335, -0.58],
    tom: [0.62, 1.18, 0.5, 1],
    escuro: [0.92, 0.9, 1.14],
    solda: 1,
  },
  noite: {
    ceu: [0.028, 0.04, 0.07],
    solD: [0.1, 0.15, 0.24],
    solT: [0, 0, 0],
    lam: [1, 1, 1],
    horA: [0.085, 0.07, 0.066],
    horB: [0.05, 0.055, 0.07],
    zen: [0.006, 0.01, 0.024],
    nev: 0.0135,
    abre: 0.9,
    heroi: [
      [1.75, 1.9, 2.15],
      [5, 6.4, 9],
      [6.8, 3.2, 1.1],
    ],
    amb: 0.62,
    abreH: 0.94,
    brilho: 0.95,
    bruma: 0.5,
    raio: 0,
    chuva: 1,
    sombra: [4.6, 3.4, 6.4],
    tom: [0.45, 1.16, 0.5, 1.12],
    escuro: [0.78, 0.96, 1.22],
    solda: 1,
  },
};
/** onde cada fonte de luz mora na sonda */
const FONTES = [
  [0, 'ceu'],
  [3, 'solD'],
  [6, 'solT'],
  [9, 'lam'],
];
const VEC = ['ceu', 'solD', 'solT', 'lam', 'horA', 'horB', 'zen'],
  U_DE = { ceu: 'uCeu', solD: 'uSolD', solT: 'uSolT', lam: 'uLam', horA: 'uHorA', horB: 'uHorB', zen: 'uZen' };

/** para onde ele está virado quando a tela abre: de três quartos, com a arma atravessada */
const POSE = 0.78;
/** luz de estúdio, igual em qualquer hora do dia, para as armas e para as imagens dos cartões: três luzes, a claridade que vem de cada lado e a abertura */
export const ESTUDIO = {
  luzes: [
    [3.4, 3.2, 3],
    [4.2, 4.1, 4.3],
    [1.9, 2.3, 3],
  ],
  volta: [0.34, 0.34, 0.55, 0.16, 0.36, 0.3],
  abre: 0.92,
};
/**
 * de onde a câmera olha em cada página: altura mirada, metros de altura que cabem no espaço livre, volta em torno dele e altura da câmera;
 * turvo: quanto o fundo desfoca. Na inicial ele fica nítido: o dique e o navio fazem parte da imagem
 */
export const VISTAS = {
  inicio: { alvo: 1.1, cabe: 2.26, az: 0.12, sobe: -0.62, turvo: 0 },
  personagem: { alvo: 1.03, cabe: 2.06, az: -0.14, sobe: -0.4, turvo: 0.35 },
  loja: { alvo: 1.2, cabe: 1.6, az: -0.2, sobe: -0.3, turvo: 0.5 },
  mercado: { alvo: 1.2, cabe: 1.6, az: -0.2, sobe: -0.3, turvo: 0.5 },
  perfil: { alvo: 1.56, cabe: 0.78, az: 0.3, sobe: -0.05, turvo: 0.8 },
  ajustes: { alvo: 1.04, cabe: 2.2, az: 0.5, sobe: -0.3, turvo: 0.6 },
  resultado: { alvo: 1.22, cabe: 1.72, az: 0.2, sobe: -0.5, turvo: 0.25 },
  arsenal: { arma: true, larg: 0.96, az: 0.62, sobe: 0.08, turvo: 1 },
  lojaArma: { arma: true, larg: 0.86, az: 0.52, sobe: 0.08, turvo: 1 },
};

export class Cais {
  /** le(url, tipo) baixa um arquivo; ktx(bytes) abre uma textura comprimida; leve: aparelho simples */
  constructor({ render, le, ktx, leve = false, pasta = 'dados/lobby/' }) {
    Object.assign(this, { r: render, le, ktx, leve, pasta });
    this.cena = new T.Scene();
    this.cam = new T.PerspectiveCamera(44, 1, 0.1, 320);
    this.U = uniformesDoCais();
    this.t = 0;
    this.v = { ...VISTAS.inicio, x: 0, y: 0, z: 0, d: 4.6 };
    this.giro = POSE;
    this.vGiro = 0;
    this.zoom = 1;
    this.zoomA = 1;
    this.pagina = 'inicio';
    this.borrao = 0.009; // tamanho do desfoque do fundo, em parte da altura da tela
    this.faiscas = [];
    this.livre = () => ({ x: 0, y: 0, w: Giro.w, h: Giro.h });
    this.sonda = Array.from({ length: 6 }, () => V());
    this.luzA = new T.DirectionalLight(0xffffff, PI);
    this.luzB = new T.DirectionalLight(0xffffff, PI);
    this.luzC = new T.DirectionalLight(0xffffff, PI);
    this.cena.add(this.luzA, this.luzB, this.luzC);
    this.camS = new T.OrthographicCamera(-1.15, 1.15, 1.15, -1.15, 0.2, 4.4);
    this.matS = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
    this.dedo = null;
    this.frente = [];
  }

  async carrega() {
    const D = T.MeshoptDecoder,
      p = this.pasta,
      [J, bin, luz, ...tx] = await Promise.all([
        this.le(p + 'cena.json', 'json'),
        this.le(p + 'cena.bin', 'bin'),
        this.le(p + 'luz.webp', 'img'),
        ...['aco_d', 'aco_n', 'piso_d', 'piso_n', 'chao_m', 'casco_d'].map((n) => this.le(p + n + '.ktx2', 'bin').then(this.ktx)),
        D.ready,
      ]);
    this.J = J;
    const U = this.U,
      an = min(this.leve ? 4 : 8, this.r.capabilities.getMaxAnisotropy());
    ['tAco', 'tAcoN', 'tPiso', 'tPisoN', 'tChao', 'tCasco'].forEach((n, k) => {
      const t = tx[k];
      if (n === 'tChao' || n === 'tCasco') t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
      else t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = n === 'tAcoN' ? 1 : an;
      t.colorSpace = T.NoColorSpace;
      if (this.leve && (n === 'tCasco' || n === 'tChao') && t.mipmaps.length > 3) {
        t.mipmaps.shift();
        t.image = { width: t.mipmaps[0].width, height: t.mipmaps[0].height };
      }
      t.onUpdate = () => {
        for (const m of t.mipmaps) m.data = null; // já está na placa: solta a cópia
        t.onUpdate = null;
      };
      t.needsUpdate = true;
      U[n].value = t;
    });
    U.uDirD.value.fromArray(J.sol.dia);
    U.uDirT.value.fromArray(J.sol.tarde);
    U.uSoldaP.value.fromArray(J.lugar.solda);
    const cam = (this.camadas = new T.Texture(luz));
    Object.assign(cam, {
      flipY: false,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
      colorSpace: T.NoColorSpace,
      needsUpdate: true,
    });

    const u8 = new Uint8Array(bin),
      tira = ([o, n]) => u8.subarray(o, o + n),
      larga = function () {
        this.array = null;
      },
      mats = {};
    this.pecas = {};
    this.G = new T.Group();
    for (const b of J.pecas) {
      const g = new T.BufferGeometry(),
        le = (k, s, f) => {
          const o = new Uint8Array(b.n * s);
          D.decodeVertexBuffer(o, b.n, s, tira(b[k]), f);
          return o.buffer;
        },
        poe = (n, a, c, norma) => g.setAttribute(n, new T.BufferAttribute(a, c, norma).onUpload(larga));
      poe('position', new Uint16Array(le('p', 8)), 4, true);
      poe('normal', new Int16Array(le('nn', 8, 'OCTAHEDRAL')), 4, true);
      poe('uv', new Float32Array(le('uv', 8, 'EXPONENTIAL')), 2, false);
      if (b.c) poe('cor', new Uint8Array(le('c', 4)), 4, true);
      if (b.ul) poe('ul', new Uint16Array(le('ul', 4)), 2, true);
      if (b.l) {
        const ib = new T.InterleavedBuffer(new Uint8Array(le('l', 16)), 16).onUpload(larga);
        for (let k = 0; k < 4; k++) g.setAttribute('l' + k, new T.InterleavedBufferAttribute(ib, 4, 4 * k, true));
      }
      const s = b.n < 65535 ? 2 : 4,
        ix = new Uint8Array(b.i * s);
      D.decodeIndexBuffer(ix, b.i, s, tira(b.ix));
      g.setIndex(new T.BufferAttribute(s === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer), 1).onUpload(larga));
      g.boundingSphere = new T.Sphere(V(0.5, 0.5, 0.5), 1); // medida à mão: os números já não estarão aqui quando ele pedir
      const o = new T.Mesh(g, (mats[b.mat] ??= material(b.mat, U)));
      o.frustumCulled = false;
      o.scale.setScalar(b.t);
      o.position.set(...b.lo);
      o.name = b.nome;
      if (b.pivo) {
        const q = new T.Group();
        q.position.set(...b.pivo);
        q.add(o);
        this.G.add(q);
        this.pecas[b.nome] = q;
      } else {
        this.G.add(o);
        this.pecas[b.nome] = o;
      }
    }
    this.mats = mats;
    this.cena.add(this.G);
    const domo = (this.domo = new T.Mesh(new T.SphereGeometry(150, 24, 16), materialDomo(U)));
    domo.frustumCulled = false;
    domo.renderOrder = -5;
    this.G.add(domo);
    this.halos();
    this.fachos();
    this.brasas();
    // quadros de uma conta só: o céu inteiro e a luz já misturada
    const meia = { type: T.HalfFloatType, depthBuffer: false };
    this.rtCeu = new T.WebGLRenderTarget(512, 256, {
      ...meia,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      wrapS: T.RepeatWrapping,
    });
    this.rtLuz = new T.WebGLRenderTarget(1024, 1024, { depthBuffer: false });
    const n = (this.rtEsp = new T.WebGLRenderTarget(256, 256, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      colorSpace: T.SRGBColorSpace,
    }));
    n.isXRRenderTarget = true; // o reflexo usa os mesmos programas da tela
    U.tCeu.value = this.rtCeu.texture;
    U.tLuz.value = this.rtLuz.texture;
    U.tEsp.value = n.texture;
    this.quadroCeu = passaCeu(U);
    this.quadroLuz = passaLuz(U, cam);
    this.tela = new T.Mesh(new T.PlaneGeometry(1, 1), this.quadroCeu);
    this.tela.frustumCulled = false;
    this.camEsp = new T.PerspectiveCamera();
    this.foco = new Foco(this.r, this.leve);
    this.cena.add(this.foco.quadro);
    this.rtSomb = new T.WebGLRenderTarget(1024, 1024, {
      depthTexture: new T.DepthTexture(1024, 1024, T.UnsignedIntType),
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
    this.motes();
    this.raios();
    this.garoa();
    this.pronto = true;
    return this;
  }

  halos() {
    const H = this.J.halos,
      g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        H.flatMap((h) => h.p),
        3,
      ),
    );
    g.setAttribute(
      'a',
      new T.Float32BufferAttribute(
        H.flatMap((h) => [h.r, h.frio]),
        2,
      ),
    );
    g.setAttribute(
      'd',
      new T.Float32BufferAttribute(
        H.flatMap((h) => h.d ?? [0, 0, 0]),
        3,
      ),
    );
    const m = new T.ShaderMaterial({
      uniforms: this.U,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec2 a; attribute vec3 d; uniform vec3 uLam; varying vec3 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.), p = viewMatrix * w; vec3 v = normalize(cameraPosition - w.xyz); float f = dot(d, d) > .1 ? .18 + .82 * pow(max(0., dot(v, d)), 3.) : 1.; w.xyz += v * .3; p = viewMatrix * w; vC = mix(vec3(1., .56, .22), vec3(1., .95, .86), a.y) * uLam * f; gl_Position = projectionMatrix * p; gl_PointSize = min(420., a.x * ALTO * projectionMatrix[1][1] / max(.5, -p.z)); }`,
      fragmentShader: `varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; float k = pow(1. - r, 3.) * .55 + exp(-r * r * 90.) * 1.6; float e = exp(-abs(q.y) * 34.) * pow(1. - abs(q.x), 4.) * .25; gl_FragColor = vec4(vC * (k + e), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
      defines: { ALTO: '1000.' },
    });
    this.pontos = new T.Points(g, m);
    this.pontos.frustumCulled = false;
    this.pontos.renderOrder = 6;
    this.G.add(this.pontos);
  }

  fachos() {
    const L = this.J.lampadas.filter((l) => l.p[2] < 0),
      P = [],
      N = [],
      W = [],
      I = [],
      lados = 20,
      partes = 5,
      longe = 27;
    for (const l of L) {
      const d = V(...l.d),
        u = V(0, 1, 0).cross(d).normalize(),
        w = V().crossVectors(d, u),
        o = P.length / 3;
      for (let j = 0; j <= partes; j++)
        for (let i = 0; i <= lados; i++) {
          const a = (i / lados) * 2 * PI,
            t = (j / partes) ** 1.5,
            r = 0.16 + t * longe * 0.2,
            n = V().addScaledVector(u, cos(a)).addScaledVector(w, sin(a));
          P.push(
            ...V(...l.p)
              .addScaledVector(d, t * longe)
              .addScaledVector(n, r)
              .toArray(),
          );
          N.push(...n.toArray());
          W.push(i / lados, t);
        }
      for (let j = 0; j < partes; j++)
        for (let i = 0; i < lados; i++) {
          const a = o + j * (lados + 1) + i;
          I.push(a, a + 1, a + lados + 2, a, a + lados + 2, a + lados + 1);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(W, 2));
    g.setIndex(I);
    this.facho = new T.Mesh(g, materialFacho(this.U));
    this.facho.frustumCulled = false;
    this.facho.renderOrder = 5;
    this.G.add(this.facho);
  }

  /** faíscas da solda: um punhado fixo que se reaproveita */
  brasas() {
    const n = (this.nB = this.leve ? 40 : 80),
      g = new T.BufferGeometry();
    this.bP = new Float32Array(n * 3);
    this.bV = new Float32Array(n * 3);
    this.bT = new Float32Array(n).fill(9);
    g.setAttribute('position', new T.BufferAttribute(this.bP, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('t', new T.BufferAttribute(this.bT, 1).setUsage(T.DynamicDrawUsage));
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float t; varying float v; void main() { v = t; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = t > 1. ? vec4(0., 0., -9., 1.) : projectionMatrix * p; gl_PointSize = max(1.6, ALTO * projectionMatrix[1][1] * .035 / -p.z); }`,
      fragmentShader: `varying float v; void main() { gl_FragColor = vec4(mix(vec3(3., 2.6, 2.), vec3(1.6, .45, .08), v) * max(0., 1. - v * v), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
      defines: { ALTO: '1000.' },
    });
    this.brasa = new T.Points(g, m);
    this.brasa.frustumCulled = false;
    this.brasa.renderOrder = 6;
    this.iB = 0;
    this.G.add(this.brasa);
    const c = new T.SpriteMaterial({
      map: brilhoRedondo(),
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      color: '#cfe4ff',
    });
    this.arco = new T.Sprite(c);
    this.arco.position.fromArray(this.J.lugar.solda);
    this.arco.scale.setScalar(5);
    this.arco.renderOrder = 7;
    this.G.add(this.arco);
  }

  /** muda a hora: k = 1 na hora, menos que isso caminha até ela */
  hora(nome, k = 1) {
    const A = HORAS_CAIS[nome] ?? HORAS_CAIS.dia;
    if (!this.H) this.H = structuredClone(A);
    const H = this.H,
      m = (a, b) => a + (b - a) * k,
      L = (a, b) => a.map((v, i) => m(v, b[i]));
    for (const n of VEC) {
      H[n] = L(H[n], A[n]);
      this.U[U_DE[n]].value.fromArray(H[n]);
    }
    for (const n of ['nev', 'abre', 'solda', 'amb', 'abreH', 'brilho', 'bruma', 'raio', 'chuva']) H[n] = m(H[n], A[n]);
    H.heroi = H.heroi.map((l, i) => L(l, A.heroi[i]));
    for (const n of ['sombra', 'tom', 'escuro']) H[n] = L(H[n], A[n]);
    this.U.uNev.value = H.nev;
    this.U.uBruma.value = H.bruma;
    this.U.uRaioK.value = H.raio;
    this.U.uChuva.value = H.chuva;
    this.foco.U.uBrilho.value = H.brilho;
    if (this.raio) this.raio.visible = H.raio > 0.02;
    if (this.pingo) this.pingo.visible = this.chove;
    this.U.uSombraD.value.fromArray(H.sombra).normalize();
    this.foco.U.uTom.value.fromArray(H.tom);
    this.foco.U.uSombra.value.fromArray(H.escuro);
    this.U.uSombraK.value = 1;
    this.nomeHora = nome;
    this.passadas();
    if (k === 1) this.reflexo();
  }
  passadas() {
    const r = this.r,
      velho = r.getRenderTarget();
    for (const [rt, m] of [
      [this.rtCeu, this.quadroCeu],
      [this.rtLuz, this.quadroLuz],
    ]) {
      this.tela.material = m;
      r.setRenderTarget(rt);
      r.render(this.tela, this.cam);
    }
    r.setRenderTarget(velho);
  }
  /** reflexo que o personagem e a arma recebem: a própria doca vista de onde eles estão */
  reflexo() {
    const p = new T.PMREMGenerator(this.r),
      f = this.cena.children.filter((o) => o !== this.G && o.visible && !o.isLight),
      esp = this.U.uTemEsp.value;
    f.forEach((o) => (o.visible = false));
    this.U.uTemEsp.value = 0;
    const t = p.fromScene(this.cena, 0, 0.1, 320, { size: this.leve ? 64 : 128, position: V(0, 1.25, 0) });
    this.rtAmb?.dispose();
    this.rtAmb = t;
    this.cena.environment = t.texture;
    p.dispose();
    f.forEach((o) => (o.visible = true));
    this.U.uTemEsp.value = esp;
  }
  acende(L) {
    [this.luzA, this.luzB, this.luzC].forEach((l, i) => l.color.setRGB(...L[i]));
  }
  neutra(uni) {
    this.acende(ESTUDIO.luzes);
    uni.uSonda.value.forEach((v, n) => v.setScalar(ESTUDIO.volta[n]));
    uni.uAmb.value.setScalar(1);
  }
  /** a luz sobre o que está na frente: a do lugar e da hora no personagem, a de estúdio na arma */
  ilumina(uni, arma) {
    if (!this.H) return;
    const S = this.J.sondas[0],
      H = this.H;
    for (let f = 0; f < 6; f++) {
      const s = S[f],
        v = uni.uSonda.value[f];
      v.set(0, 0, 0);
      for (const [o, n] of FONTES) {
        v.x += s[o] * H[n][0];
        v.y += s[o + 1] * H[n][1];
        v.z += s[o + 2] * H[n][2];
      }
    }
    uni.uAmb.value.setScalar(H.amb);
    this.acende(H.heroi);
    if (arma) this.neutra(uni);
    uni.uLuzes.value = 0;
    uni.tSomb.value = this.rtSomb.depthTexture;
    uni.uSomb.value = 1;
    this.uni = uni;
    uni.uFocoC.value.set(0, 0, 0);
  }

  /** a oficina é escura de dia e acesa à noite: no arsenal a vista se acostuma até a mesma claridade */
  vitrine(on, dt) {
    const k = (this.kV = (this.kV ?? 0) + ((on ? 1 : 0) - (this.kV ?? 0)) * min(1, dt * 6)),
      S = this.J.sondas[1],
      H = this.H;
    let l = 0;
    for (const f of S) for (const [o, n] of FONTES) l += (f[o] * H[n][0] * 0.3 + f[o + 1] * H[n][1] * 0.55 + f[o + 2] * H[n][2] * 0.15) / 6;
    this.abre = mis(H.abre, lim(0.2 / (l + 0.02), 0.5, 2.2), k);
    this.abreH = mis(H.abreH, 1.05, k);
  }
  /** as três luzes de estúdio acompanham a câmera: a principal da esquerda, as outras duas por trás, desenhando a borda */
  estudio(centro) {
    const c = this.cam.position,
      az = Math.atan2(c.x - centro.x, c.z - centro.z),
      poe = (l, a, e) => l.position.set(sin(az + a) * cos(e), sin(e), cos(az + a) * cos(e));
    poe(this.luzA, -0.62, 0.58);
    poe(this.luzB, 2.45, 0.5);
    poe(this.luzC, -2.2, 0.3);
    // sombra do corpo sobre ele mesmo, vista da luz principal
    const S = this.camS;
    S.position.copy(this.luzA.position).multiplyScalar(2.3).add(centro);
    S.lookAt(centro);
    S.updateMatrixWorld();
    this.uni?.mSomb.value.multiplyMatrices(S.projectionMatrix, S.matrixWorldInverse);
  }
  /** pontinhos de poeira acesos pela luz, flutuando em volta dele */
  motes() {
    const n = this.leve ? 40 : 80,
      p = new Float32Array(n * 3),
      a = new Float32Array(n * 3),
      g = new T.BufferGeometry();
    for (let i = 0; i < n; i++) {
      p.set([(Math.random() - 0.5) * 6, Math.random() * 2.6, (Math.random() - 0.5) * 5], 3 * i);
      a.set([Math.random(), Math.random(), 0.4 + Math.random()], 3 * i);
    }
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('a', new T.BufferAttribute(a, 3));
    const m = new T.ShaderMaterial({
      uniforms: { uTempo: this.U.uTempo, uCor: { value: new T.Color(1, 0.8, 0.5) }, uAlto: { value: 500 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'attribute vec3 a; uniform float uTempo, uAlto; varying float v; void main() { vec3 p = position; float t = uTempo * .10 * a.z + a.x * 9.; p.y = mod(p.y + t * .32, 2.6); p.x += sin(t * 1.7 + a.y * 6.) * .22; p.z += cos(t * 1.3 + a.x * 6.) * .22; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; v = (.35 + .65 * a.y) * (.6 + .4 * sin(uTempo * (1. + a.x) + a.y * 20.)) * smoothstep(0., .3, p.y) * smoothstep(2.6, 2.2, p.y) * smoothstep(.5, 1.2, -q.z); gl_PointSize = clamp(uAlto * projectionMatrix[1][1] * .0065 * a.z / -q.z, 1.2, 9.); }',
      fragmentShader:
        'uniform vec3 uCor; varying float v; void main() { vec2 q = gl_PointCoord * 2. - 1.; gl_FragColor = vec4(uCor * v * pow(max(0., 1. - dot(q, q)), 2.), 1.); }',
    });
    this.poeira = new T.Points(g, m);
    this.poeira.frustumCulled = false;
    this.poeira.renderOrder = 9;
    this.cena.add(this.poeira);
  }

  /** raios de sol que entram por cima da parede do dique: faixas compridas deitadas na direção da luz, viradas para a câmera */
  raios() {
    const P = [],
      Q = [],
      I = [],
      n = this.leve ? 5 : 7;
    for (let i = 0; i < n; i++) {
      const o = P.length / 3,
        a = [17 - (i % 3) * 3.5, 13 + (i % 2) * 5, -7 - i * 4.6];
      for (const [u, v] of [
        [-1, 0],
        [1, 0],
        [-1, 1],
        [1, 1],
      ]) {
        P.push(...a);
        Q.push(u, v, i * 1.7 + 0.3, 1.1 + ((i * 7) % 4) * 0.55);
      }
      I.push(o, o + 1, o + 3, o, o + 3, o + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('q', new T.Float32BufferAttribute(Q, 4));
    g.setIndex(I);
    this.raio = new T.Mesh(g, materialRaio(this.U));
    this.raio.frustumCulled = false;
    this.raio.renderOrder = 5;
    this.G.add(this.raio);
  }
  /** garoa da noite: riscos que caem em volta dele, movidos na placa de vídeo */
  garoa() {
    const n = this.leve ? 220 : 420,
      P = new Float32Array(n * 6),
      W = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const p = [(Math.random() - 0.5) * 13, Math.random() * 6, 3.4 - Math.random() * 15];
      P.set([...p, ...p], 6 * i);
      W.set([0, 1], 2 * i);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('ponta', new T.BufferAttribute(W, 1));
    this.pingo = new T.LineSegments(g, materialGaroa(this.U));
    this.pingo.frustumCulled = false;
    this.pingo.renderOrder = 9;
    this.cena.add(this.pingo);
  }

  /** corpo em cápsulas, para a sombra no chão */
  sombra(op) {
    const C = this.U.uCorpo.value,
      o = op?.o,
      p = (n, v) => v.setFromMatrixPosition(o[n].matrixWorld),
      poe = (k, a, b, r) => {
        p(a, TA);
        p(b, TB);
        C[2 * k].set(TA.x, TA.y, TA.z, r);
        C[2 * k + 1].set(TB.x, TB.y, TB.z, 1);
      };
    if (!o?.hips || !op.raiz.visible) {
      for (const v of C) v.set(0, -50, 0, 0.01);
      return;
    }
    poe(0, 'thigh_L', 'foot_L', 0.085);
    poe(1, 'thigh_R', 'foot_R', 0.085);
    poe(2, 'hips', 'chest', 0.17);
    poe(3, 'chest', 'head', 0.13);
    poe(4, 'upperarm_L', 'hand_L', 0.065);
    poe(5, 'upperarm_R', 'hand_R', 0.065);
    C[7].y += 0.1;
  }

  mede(w, h, pr) {
    this.w = w;
    this.h = h;
    const e = this.leve ? 0.3 : 0.5,
      a = max(64, Math.round(w * pr * e)),
      b = max(64, Math.round(h * pr * e));
    if (this.rtEsp && (this.rtEsp.width !== a || this.rtEsp.height !== b)) this.rtEsp.setSize(a, b);
    for (const o of [this.pontos, this.brasa])
      if (o)
        o.material.defines.ALTO !== (h * pr * 0.5).toFixed(1) &&
          ((o.material.defines.ALTO = (h * pr * 0.5).toFixed(1)), (o.material.needsUpdate = true));
    this.cam.aspect = w / h;
    this.foco?.mede(Math.round(w * pr), Math.round(h * pr));
    if (this.poeira) this.poeira.material.uniforms.uAlto.value = h * pr * 0.5;
  }

  /* ---------- toque ---------- */
  liga(area, avisa) {
    this.avisa = avisa;
    const dedos = new Map();
    let abre = 0;
    const em = (e) => [Giro.x(e), Giro.y(e)];
    area.addEventListener('pointerdown', (e) => {
      dedos.set(e.pointerId, em(e));
      area.setPointerCapture?.(e.pointerId);
      this.vGiro = 0;
      if (dedos.size === 1) this.inicioToque = { t: performance.now(), x: Giro.x(e), y: Giro.y(e), andou: 0 };
      if (dedos.size === 2) {
        const [a, b] = [...dedos.values()];
        abre = hypot(a[0] - b[0], a[1] - b[1]);
        if (this.inicioToque) this.inicioToque.andou = 99;
      }
    });
    area.addEventListener('pointermove', (e) => {
      this.dedo = em(e);
      const a = dedos.get(e.pointerId);
      if (!a) return;
      const dx = Giro.x(e) - a[0],
        dy = Giro.y(e) - a[1];
      dedos.set(e.pointerId, em(e));
      if (dedos.size === 2) {
        const [p, q] = [...dedos.values()],
          d = hypot(p[0] - q[0], p[1] - q[1]);
        this.zoom = lim((this.zoom * d) / max(20, abre), 0.75, 3.2);
        abre = d;
        return;
      }
      if (this.inicioToque) this.inicioToque.andou += abs(dx) + abs(dy);
      const g = dx * 0.0105;
      this.giro += g;
      this.vGiro = mis(this.vGiro, g / 0.016, 0.45);
    });
    const solta = (e) => {
      const era = dedos.delete(e.pointerId),
        i = this.inicioToque;
      if (era && dedos.size === 0 && i) {
        if (e.type === 'pointerup' && i.andou < 9 && performance.now() - i.t < 420) this.toca(i.x, i.y);
        this.inicioToque = null;
        if (e.pointerType !== 'mouse') this.dedo = null;
      }
    };
    area.addEventListener('pointerup', solta);
    area.addEventListener('pointercancel', solta);
    area.addEventListener('wheel', (e) => (this.zoom = lim(this.zoom * exp(-e.deltaY * 0.0012), 0.75, 3.2)), { passive: true });
  }
  raioDe(x, y) {
    const n = V((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(this.cam),
      o = this.cam.position;
    return { o, d: n.sub(o).normalize() };
  }
  /** o que foi tocado: o personagem, o navio, o chão ou o ar */
  toca(x, y) {
    const { o, d } = this.raioDe(x, y),
      // distância do raio ao eixo do corpo
      k = -(o.x * d.x + o.z * d.z) / (d.x * d.x + d.z * d.z),
      px = o.x + d.x * k,
      py = o.y + d.y * k,
      pz = o.z + d.z * k;
    if (VISTAS[this.pagina]?.arma) return this.avisa('arma');
    if (hypot(px, pz) < 0.36 && py > 0 && py < 1.95) return this.avisa('corpo', { alto: py });
    if (d.y < -0.004) {
      const t = -o.y / d.y,
        p = V().copy(o).addScaledVector(d, t);
      if (t < 60) {
        this.U.uToque.value.set(p.x, 0, p.z, 0);
        return this.avisa('chao', { p });
      }
    }
    const t = (this.J.navio.z - 6 - o.z) / d.z,
      nx = o.x + d.x * t - this.J.navio.x,
      ny = o.y + d.y * t;
    if (t > 0 && ny > 1.6 && ny < 26 && abs(nx) < 1.5 + ny * 0.62) return this.avisa('navio', { p: V().copy(o).addScaledVector(d, t) });
    this.avisa('ar', { p: V().copy(o).addScaledVector(d, 40) });
  }

  /** a garoa cai lá fora: na bancada da oficina, não */
  get chove() {
    return this.H.chuva > 0.02 && !this.mostraArma;
  }
  get mostraArma() {
    return !!VISTAS[this.pagina]?.arma;
  }
  vai(pagina) {
    const era = this.mostraArma;
    this.pagina = pagina;
    this.zoom = 1;
    // da doca para a bancada a câmera corta, não atravessa o cenário
    if (era !== this.mostraArma) {
      this.salta = true;
      this.kV = this.mostraArma ? 1 : 0;
      this.giro = this.mostraArma ? 0 : POSE;
      this.vGiro = 0;
      if (this.pingo) this.pingo.visible = this.chove;
    }
  }

  /** anda um quadro; gira o personagem com inércia e leva a câmera até a vista da página */
  quadro(dt, { calmo = false } = {}) {
    this.t += dt;
    const U = this.U,
      t = this.t;
    U.uTempo.value = calmo ? 0 : t;
    if (!this.inicioToque) {
      this.giro += this.vGiro * dt;
      this.vGiro *= exp(-dt * 3.2);
    }
    const q = U.uToque.value;
    if (q.w >= 0 && (q.w += dt) > 3) q.w = -1;
    // âncoras e gancho balançam devagar
    if (!calmo) {
      const P = this.pecas,
        b = this.batida ?? 0;
      if (P.ancora_d) P.ancora_d.rotation.set(0.006 * sin(t * 0.7), 0.05 * sin(t * 0.31), (0.008 + b * 0.02) * sin(t * 0.83 + 1));
      if (P.ancora_e) P.ancora_e.rotation.set(0.006 * sin(t * 0.66 + 2), 0.06 * sin(t * 0.27 + 1), (0.008 + b * 0.02) * sin(t * 0.79));
      if (P.gancho) P.gancho.rotation.set(0.012 * sin(t * 0.9), 0.35 * sin(t * 0.21), 0.016 * sin(t * 0.74 + 0.6));
      this.batida = b * exp(-dt * 0.5);
    }
    this.solda(dt, calmo);
    // câmera
    this.devagar = max(0, (this.devagar ?? 0) - dt);
    const alvo = VISTAS[this.pagina] ?? VISTAS.inicio,
      v = this.v,
      k = 1 - exp(-dt * (calmo ? 30 : this.devagar > 0 ? 2.1 : 4.2)),
      L = this.livre(),
      deitado = this.w > this.h,
      fov = deitado ? 27 : 40,
      F = this.h / (2 * Math.tan((fov * PI) / 360));
    this.zoomA += (this.zoom - this.zoomA) * min(1, dt * 9);
    const z = max(0, this.zoomA - 1);
    let c, d;
    if (alvo.arma) {
      const b = this.J.lugar.bancada,
        larg = this.compArma ?? 0.95;
      c = [b[0], b[1], b[2]];
      d = (larg * F) / min(L.w * alvo.larg, L.h * 2.05) / this.zoomA;
    } else {
      c = [0, mis(alvo.alvo, 1.6, min(1, z * 0.9)), 0];
      d = (alvo.cabe * F) / (L.h * this.zoomA);
    }
    d = lim(d, 0.55, 14);
    if (this.salta) {
      Object.assign(v, {
        x: c[0],
        y: c[1],
        z: c[2],
        d,
        az: alvo.az,
        sobe: alvo.sobe,
        turvo: alvo.turvo,
        cx: L.x + L.w / 2,
        cy: L.y + L.h / 2,
        fov,
      });
      this.salta = false;
      // a primeira vista chega de longe: o navio inteiro e depois ele
      if (this.chega && !calmo) (Object.assign(v, { d: d * 2.5, az: alvo.az - 0.62, sobe: alvo.sobe - 0.1 }), (this.devagar = 2.6));
      this.chega = false;
    }
    v.x += (c[0] - v.x) * k;
    v.y += (c[1] - v.y) * k;
    v.z += (c[2] - v.z) * k;
    v.d *= (d / v.d) ** k;
    v.az += (alvo.az - v.az) * k;
    v.sobe += (alvo.sobe - v.sobe) * k;
    v.turvo += (alvo.turvo - v.turvo) * k;
    v.cx += (L.x + L.w / 2 - v.cx) * k;
    v.cy += (L.y + L.h / 2 - v.cy) * k;
    v.fov = fov;
    const s = calmo ? 0 : 1,
      az = v.az + s * (alvo.arma ? 0.022 : 0.05) * sin(t * 0.2),
      cam = this.cam;
    cam.fov = fov;
    cam.position.set(v.x + sin(az) * v.d, max(0.12, v.y + v.sobe + s * 0.02 * sin(t * 0.27)), v.z + cos(az) * v.d);
    cam.up.set(0, 1, 0);
    cam.lookAt(v.x, v.y + v.sobe * 0.35, v.z);
    cam.setViewOffset(this.w, this.h, this.w / 2 - v.cx, this.h / 2 - v.cy, this.w, this.h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.domo.position.copy(cam.position);
    this.estudio(TA.set(v.x, alvo.arma ? v.y : 1, v.z));
  }

  solda(dt, calmo) {
    this.tS = (this.tS ?? 1) - dt;
    if (this.tS < 0) {
      this.soldando = !this.soldando;
      this.tS = this.soldando ? 1.2 + Math.random() * 2.6 : 1.6 + Math.random() * 4;
    }
    const s = this.J.lugar.solda,
      on = this.soldando && !calmo,
      f = on ? (0.55 + 0.45 * Math.random()) * this.H.solda : 0;
    this.U.uSolda.value = f;
    this.arco.visible = on;
    this.arco.material.opacity = f;
    this.arco.scale.setScalar(3.4 + 2.2 * f);
    const P = this.bP,
      W = this.bV,
      T0 = this.bT;
    if (on)
      for (let k = 0; k < 2; k++) {
        const i = this.iB++ % this.nB,
          a = Math.random() * 6.28,
          r = Math.random() * 1.3;
        P.set(s, 3 * i);
        W[3 * i] = cos(a) * r;
        W[3 * i + 1] = 0.6 + Math.random() * 1.6;
        W[3 * i + 2] = sin(a) * r + 0.7;
        T0[i] = 0;
      }
    for (let i = 0; i < this.nB; i++) {
      if (T0[i] > 1) continue;
      T0[i] += dt / 1.15;
      W[3 * i + 1] -= 9.8 * dt;
      for (let c = 0; c < 3; c++) P[3 * i + c] += W[3 * i + c] * dt;
      if (P[3 * i + 1] < 0.02) {
        P[3 * i + 1] = 0.02;
        W[3 * i + 1] *= -0.35;
      }
    }
    this.brasa.geometry.attributes.position.needsUpdate = this.brasa.geometry.attributes.t.needsUpdate = true;
  }

  /** desenha: a sombra dele nele mesmo, o reflexo visto de baixo do chão, o fundo desfocado e, por cima, quem está na frente */
  desenha() {
    const r = this.r,
      c = this.cam,
      e = this.camEsp,
      cena = this.cena,
      chao = this.pecas.chao,
      U = this.U,
      G = this.G,
      f = this.frente;
    f.length = 0;
    for (const o of cena.children) if (o !== G && o.visible && !o.isLight) f.push(o);
    this.sombraPropria();
    r.toneMappingExposure = this.abre ?? this.H.abre;
    e.position.set(c.position.x, -c.position.y, c.position.z);
    e.up.set(0, -1, 0);
    TA.set(0, 0, -1).applyQuaternion(c.quaternion).add(c.position);
    e.lookAt(TA.x, -TA.y, TA.z);
    e.projectionMatrix.copy(c.projectionMatrix);
    // a imagem sai espelhada na horizontal: o deslocamento da vista também
    e.projectionMatrix.elements[8] *= -1;
    e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
    e.updateMatrixWorld();
    U.uEsp.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(e.projectionMatrix)
      .multiply(e.matrixWorldInverse);
    chao.visible = this.poeira.visible = this.pingo.visible = false;
    const raio = this.raio.visible;
    this.raio.visible = false;
    r.setRenderTarget(this.rtEsp);
    r.clear();
    r.render(cena, e);
    chao.visible = true;
    this.raio.visible = raio;
    U.uTemEsp.value = 1;
    for (const o of f) o.visible = false;
    r.setRenderTarget(this.foco.fundo);
    r.clear();
    r.render(cena, c);
    this.foco.desfoca(c, TA.set(this.v.x, this.v.y, this.v.z).distanceTo(c.position), this.borrao, this.v.turvo);
    for (const o of f) o.visible = true;
    // um clarão suave atrás da arma, para o contorno dela aparecer
    this.foco.U.uHalo.value.set(this.v.cx / this.w, 1 - this.v.cy / this.h, this.w / this.h, 0.2 * (this.kV ?? 0));
    r.setRenderTarget(this.foco.liso ?? null);
    this.naFrente(c, this.foco.quadro);
    this.foco.mostra();
  }
  /** só quem está na frente, sobre o quadro de fundo dado */
  naFrente(c, fundo) {
    const r = this.r,
      velho = r.autoClear;
    this.G.visible = false;
    fundo.visible = r.autoClear = true;
    r.toneMappingExposure = this.abreH ?? this.H.abreH;
    r.render(this.cena, c);
    r.autoClear = velho;
    fundo.visible = false;
    this.G.visible = true;
  }
  sombraPropria() {
    const r = this.r,
      cena = this.cena;
    const pinga = this.pingo.visible;
    this.G.visible = this.poeira.visible = this.pingo.visible = false;
    cena.overrideMaterial = this.matS;
    r.setRenderTarget(this.rtSomb);
    r.clear();
    r.render(cena, this.camS);
    r.setRenderTarget(null);
    cena.overrideMaterial = null;
    this.G.visible = this.poeira.visible = true;
    this.pingo.visible = pinga;
  }

  /** devolve a memória da placa de vídeo quando a partida começa */
  solta() {
    this.G?.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) m?.dispose();
    });
    for (const k of ['tAco', 'tAcoN', 'tPiso', 'tPisoN', 'tChao', 'tCasco']) {
      this.U[k].value?.dispose();
      this.U[k].value = null;
    }
    this.camadas?.dispose();
    this.foco?.solta();
    this.foco = null;
    for (const n of ['poeira', 'pingo'])
      if (this[n]) {
        this.cena.remove(this[n]);
        this[n].geometry.dispose();
        this[n].material.dispose();
        this[n] = null;
      }
    this.raio = null;
    for (const k of ['rtCeu', 'rtLuz', 'rtEsp', 'rtAmb', 'rtSomb']) {
      this[k]?.dispose();
      this[k] = null;
    }
    this.quadroCeu?.dispose();
    this.quadroLuz?.dispose();
    this.cena.environment = null;
    if (this.G) this.cena.remove(this.G);
    this.G = null;
    this.pecas = {};
    this.pronto = false;
  }
}
const TA = V(),
  TB = V();
let redondo;
function brilhoRedondo() {
  if (redondo) return redondo;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [
    [0, 1],
    [0.08, 0.8],
    [0.22, 0.22],
    [0.5, 0.05],
    [1, 0],
  ])
    g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (redondo = new T.CanvasTexture(c));
}
