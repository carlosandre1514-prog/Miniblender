// Fogo do disparo: pétalas na boca do cano, língua para a frente, clarão em volta, fumaça que fica no ar e faísca quando o tiro
// bate no aço. O desenho do fogo é feito uma vez só, numa imagem pequena, e a cor entra na hora de mostrar.
import * as T from './lib/tres.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  L = 128, // lado de cada desenho
  N = 4, // variações de cada um
  VIDA = 0.062; // dois quadros a 30 por segundo
/** borda, meio e miolo da chama; cor da faísca */
const CORES = {
    quente: [[1, 0.27, 0.05], [1, 0.6, 0.2], [1, 0.95, 0.8], '#ffcf8a'],
    cristal: [[0.3, 0.07, 1], [0.62, 0.34, 1], [0.96, 0.9, 1], '#c79bff'],
  },
  /** diâmetro da estrela em metros e quanto a língua sai para a frente */
  TAMANHO = {
    Fuzil: [0.5, 0.42],
    Submetralhadora: [0.36, 0.26],
    Escopeta: [0.8, 0.75],
    Carabina: [0.52, 0.45],
    Precisão: [0.78, 0.6],
    Pistola: [0.32, 0.2],
  };

/** ruído suave de 0 a 1 */
function ruido(semente) {
  const h = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + semente * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      g = y - j,
      u = f * f * (3 - 2 * f),
      v = g * g * (3 - 2 * g);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
}
const lim = (x) => Math.min(1, Math.max(0, x));

/** em cima as estrelas, embaixo as línguas; cada ponto guarda só a força do fogo */
function desenhos() {
  const d = new Uint8Array(L * N * L * 2);
  for (let k = 0; k < N; k++) {
    const r = ruido(k + 1),
      quantas = 5 + (k % 3),
      P = Array.from({ length: quantas }, (_, i) => ({
        a: ((i + (r(i * 3.7, 9) - 0.5) * 0.7) / quantas) * Math.PI * 2,
        l: 0.5 + 0.48 * r(i * 5.1, 4),
        w: 0.09 + 0.07 * r(i * 2.3, 7),
      }));
    for (let y = 0; y < L; y++)
      for (let x = 0; x < L; x++) {
        const u = ((x + 0.5) / L) * 2 - 1,
          v = ((y + 0.5) / L) * 2 - 1,
          raio = Math.hypot(u, v);
        let f = 0;
        for (const p of P) {
          const a = u * Math.cos(p.a) + v * Math.sin(p.a),
            b = -u * Math.sin(p.a) + v * Math.cos(p.a) + (r(a * 5 + p.a, 3) - 0.5) * 0.12 * a;
          if (a <= 0 || a >= p.l) continue;
          const t = a / p.l,
            w = p.w * Math.sqrt(t + 0.12) * (1 - t) ** 0.55 * 1.5;
          f = Math.max(f, lim(1 - Math.abs(b) / w) ** 0.8 * (1 - t) ** 0.5);
        }
        f = Math.max(f, Math.exp(-((raio / 0.2) ** 2)) * 1.15);
        f *= 0.72 + 0.5 * r(u * 7 + 20, v * 7 + 20);
        d[(L + y) * L * N + k * L + x] = 255 * lim(f * lim((1 - raio) * 6));
        // língua: nasce fina, engorda e se desmancha
        const c = (x + 0.5) / L,
          e = ((y + 0.5) / L) * 2 - 1 - (r(c * 3 + 5, k) - 0.5) * 0.5 * c,
          w = 0.62 * c ** 0.42 * (1 - c) ** 0.5 * (0.75 + 0.6 * r(c * 5, 11)),
          g = lim(1 - Math.abs(e) / Math.max(w, 1e-3)) ** 0.75 * (1 - c) ** 0.4 * (0.6 + 0.65 * r(c * 7, e * 4 + 30));
        d[y * L * N + k * L + x] = 255 * lim(g * lim(c * 14));
      }
  }
  const t = new T.DataTexture(d, L * N, L * 2, T.RedFormat);
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const VERTICE = /* glsl */ `varying vec2 vU; uniform float uTam, uGira, uCara;
void main() { vU = uv; vec4 p;
  if (uCara > .5) { p = modelViewMatrix * vec4(0., 0., 0., 1.); float c = cos(uGira), s = sin(uGira); p.xy += mat2(c, s, -s, c) * position.xy * uTam; }
  else p = modelViewMatrix * vec4(position * uTam, 1.);
  gl_Position = projectionMatrix * p; }`,
  FOGO = /* glsl */ `varying vec2 vU; uniform sampler2D tFogo; uniform float uQual, uCara, uForca; uniform vec3 uBorda, uMeio, uMiolo;
void main() { vec2 c = vU * 2. - 1.; float r = dot(c, c), f;
  if (uCara > .5) { vec2 q = c * 1.7; f = max(abs(q.x), abs(q.y)) < 1. ? texture2D(tFogo, vec2((q.x * .5 + .5 + uQual) / ${N}., q.y * .25 + .75)).r : 0.; }
  else f = texture2D(tFogo, vec2((clamp(vU.x, .01, .99) + uQual) / ${N}., vU.y * .5)).r;
  vec3 o = mix(uBorda, uMeio, smoothstep(.02, .5, f)); o = mix(o, uMiolo, smoothstep(.45, .85, f)) * pow(f, .8) * 1.25;
  if (uCara > .5) { float h = max(0., 1. - r); o += uMeio * h * h * h * .34; }
  gl_FragColor = vec4(o * uForca, 1.); }`;

export class Fogo {
  constructor(cena, { fumacas = 6, faiscas = 24 } = {}) {
    const g = (this.g = new T.Group()), // o que fica na boca do cano
      mapa = desenhos(),
      cor = () => ({ value: V() }),
      cores = { uBorda: cor(), uMeio: cor(), uMiolo: cor(), uForca: { value: 1 }, tFogo: { value: mapa } },
      m = (cara) =>
        new T.ShaderMaterial({
          uniforms: { ...cores, uTam: { value: 1 }, uGira: { value: 0 }, uQual: { value: 0 }, uCara: { value: cara } },
          vertexShader: VERTICE,
          fragmentShader: FOGO,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          side: T.DoubleSide,
          toneMapped: false,
        });
    this.cores = cores;
    this.estrela = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), m(1));
    // duas folhas cruzadas no eixo do cano, que é o x
    const p = [],
      uv = [],
      idx = [];
    for (const [cy, cz] of [
      [1, 0],
      [0, 1],
    ]) {
      const n = p.length / 3;
      for (const [x, s] of [
        [0, -1],
        [1, -1],
        [1, 1],
        [0, 1],
      ])
        (p.push(x, s * cy * 0.3, s * cz * 0.3), uv.push(x, s * 0.5 + 0.5));
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    lg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    lg.setIndex(idx);
    this.lingua = new T.Mesh(lg, m(0));
    for (const o of [this.estrela, this.lingua]) ((o.frustumCulled = false), (o.renderOrder = 6), g.add(o));
    g.visible = false;
    cena.add(g);
    // fumaça: bolas macias que sobem e se abrem
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      im = x.createImageData(64, 64),
      r = ruido(12);
    for (let i = 0; i < 4096; i++) {
      const u = ((i % 64) + 0.5) / 32 - 1,
        v = ((i >> 6) + 0.5) / 32 - 1,
        q = lim(1 - Math.hypot(u, v) * (0.85 + 0.5 * r(u * 2.5 + 9, v * 2.5 + 9)));
      im.data.set([214, 210, 204, 255 * q ** 1.3 * (0.6 + 0.5 * r(u * 5 + 40, v * 5 + 40))], i * 4);
    }
    x.putImageData(im, 0, 0);
    const mapaF = new T.CanvasTexture(c);
    this.solto = new T.Group(); // o que fica no ar do mapa
    cena.add(this.solto);
    this.fumo = Array.from({ length: fumacas }, () => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: mapaF, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      this.solto.add(s);
      return { s, t: 9, v: V(), forca: 0, gira: 0 };
    });
    this.iF = 0;
    this.f = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshBasicMaterial({ color: '#fff', blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }),
      faiscas,
    );
    this.f.frustumCulled = false;
    this.f.visible = false;
    this.solto.add(this.f);
    this.pingos = Array.from({ length: faiscas }, () => ({ t: 9, vida: 1, p: V(), v: V() }));
    this.iP = 0;
    this.o = new T.Object3D();
    this.vivas = 0;
  }
  camada(n) {
    this.estrela.layers.set(n);
    this.lingua.layers.set(n);
  }
  /** um tiro: sorteia o desenho e acende */
  dispara(arma, escala = 1) {
    const c = CORES[arma.cristal ? 'cristal' : 'quente'],
      [tam, lingua] = TAMANHO[arma.classe] ?? TAMANHO.Fuzil,
      k = (0.8 + Math.random() * 0.45) * escala;
    ['uBorda', 'uMeio', 'uMiolo'].forEach((u, i) => this.cores[u].value.set(...c[i]));
    const e = this.estrela.material.uniforms,
      l = this.lingua.material.uniforms;
    e.uQual.value = Math.floor(Math.random() * N);
    l.uQual.value = Math.floor(Math.random() * N);
    e.uGira.value = Math.random() * 6.28;
    e.uTam.value = this.tam = tam * k;
    l.uTam.value = this.comp = lingua * k * (0.8 + Math.random() * 0.5);
    this.t = VIDA;
    this.g.visible = true;
  }
  /** a chama acompanha a boca do cano e apaga em dois quadros */
  anda(dt, boca, dir) {
    if (this.g.visible) {
      if (boca) {
        this.g.position.copy(boca);
        this.g.quaternion.setFromUnitVectors(V(1), dir);
      }
      const k = Math.max(0, this.t / VIDA);
      this.cores.uForca.value = 0.35 + 0.65 * k;
      this.estrela.material.uniforms.uTam.value = this.tam * (0.72 + 0.28 * k);
      if (this.t <= 0) this.g.visible = false;
      this.t -= dt;
    }
    for (const q of this.fumo) {
      if (q.t > q.vida) {
        q.s.visible = false;
        continue;
      }
      q.t += dt;
      const k = lim(q.t / q.vida);
      q.v.multiplyScalar(Math.exp(-dt * 3.2));
      q.v.y += dt * 0.28;
      q.s.position.addScaledVector(q.v, dt);
      q.s.scale.setScalar(q.tam * (0.3 + 1.7 * Math.sqrt(k)));
      q.s.material.rotation = q.gira + k * 0.7;
      q.s.material.opacity = q.forca * lim(k * 9) * (1 - k) ** 1.5;
    }
    if (!this.vivas) return;
    this.vivas = 0;
    const o = this.o;
    this.pingos.forEach((q, i) => {
      if (q.t < q.vida) {
        this.vivas++;
        q.t += dt;
        q.v.y -= 9.8 * dt;
        q.v.multiplyScalar(Math.exp(-dt * 2));
        q.p.addScaledVector(q.v, dt);
        const f = Math.max(0, 1 - q.t / q.vida),
          v = q.v.length();
        o.position.copy(q.p);
        o.quaternion.setFromUnitVectors(
          V(0, 0, 1),
          V()
            .copy(q.v)
            .multiplyScalar(1 / Math.max(v, 1e-4)),
        );
        o.scale.set(0.009 * f, 0.009 * f, Math.min(0.2, v * 0.026) * (0.3 + 0.7 * f));
      } else o.scale.setScalar(0);
      o.updateMatrix();
      this.f.setMatrixAt(i, o.matrix);
    });
    this.f.instanceMatrix.needsUpdate = true;
    this.f.visible = this.vivas > 0;
  }
  /** fumaça a partir de p, empurrada para dir */
  fumaca(p, dir, { forca = 0.16, tam = 0.24, vel = 1.3, vida = 0.75, cor = '#fff' } = {}) {
    const q = this.fumo[this.iF++ % this.fumo.length];
    q.s.position.copy(p);
    q.s.material.color.set(cor);
    q.s.visible = true;
    q.s.material.opacity = 0;
    q.v
      .copy(dir)
      .multiplyScalar(vel * (0.7 + Math.random() * 0.6))
      .add(V((Math.random() - 0.5) * 0.3, 0.12, (Math.random() - 0.5) * 0.3));
    Object.assign(q, { t: 0, vida: vida * (0.8 + Math.random() * 0.4), forca, tam, gira: Math.random() * 6 });
  }
  /** faíscas que saltam de p para o lado de fora n */
  faisca(p, n, quantas = 7, cristal = false) {
    this.f.material.color.set(CORES[cristal ? 'cristal' : 'quente'][3]);
    for (let i = 0; i < quantas; i++) {
      const q = this.pingos[this.iP++ % this.pingos.length];
      q.p.copy(p);
      q.v
        .set(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5)
        .multiplyScalar(1.7)
        .add(n)
        .multiplyScalar(2.2 + Math.random() * 3.2);
      q.t = 0;
      q.vida = 0.14 + Math.random() * 0.22;
    }
    this.vivas = 1;
  }
  apaga() {
    this.g.visible = false;
    for (const q of this.fumo) ((q.t = 9), (q.s.visible = false));
    for (const q of this.pingos) q.t = 9;
    this.f.visible = false;
    this.vivas = 0;
  }
}
