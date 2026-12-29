// A energia da AK Dragão de Cristal: luz por dentro dos cristais, clarão no tiro, pente que se desfaz em lascas e lascas que voam.
import * as T from './lib/tres.js';
import { ruidoPronto } from './visual.js';

/** quantas folhas de luz o olhar atravessa dentro do cristal; o jogo escolhe pelo nível do aparelho */
export const fundo = { camadas: 3 };
/** força de cada coisa: luz pintada na textura, energia de dentro, clarão */
const GL = /* glsl */ `
uniform vec4 uEn; uniform vec2 uForma; varying vec3 vCris; varying vec3 vOlhoC; varying vec3 vNc;
vec4 ruC(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return texture(tRu, (i + f + .5) / 32.); }
/* energia por dentro: o olhar dobra na superfície e atravessa folhas de luz no fundo do cristal */
vec3 energia(float luz) {
  vec3 n = normalize(vNc), e = normalize(vOlhoC); if (dot(n, e) < 0.) n = -n; vec3 d = refract(-e, n, .64) * .016, g = .35 * vec3(sin(uEn.x * .43), cos(uEn.x * .37), sin(uEn.x * .29));
  float nu = 0., fi = 0., gr = 0., jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), k = 1. / float(FOLHAS);
  for (int i = 0; i < FOLHAS; i++) { vec3 q = vCris + d * ((float(i) + jit) * k); vec4 a = ruC(q * 46. + g), b = ruC(q * 118. - g.yzx * 1.7 + (a.xyz - .5) * .9); float nv = smoothstep(.30, .78, a.x), l = 1. - abs(b.x * 2. - 1.), l2 = 1. - abs(b.y * 2. - 1.); nu += nv * k; fi += (pow(l, 9.) + .6 * pow(l2, 13.)) * (.25 + 1.1 * nv) * k; gr += smoothstep(.86, .97, b.z) * smoothstep(.55, .8, b.w) * (.5 + .5 * sin(uEn.x * 2.3 + a.w * 40.)) * k; }
  float go = .5 + .5 * cos((vCris.x * 15.7 + a0() - uEn.x * .42) * 6.2831853), fre = pow(1. - abs(dot(n, e)), 2.6); go *= go; float m = mix(.3, 1.5, luz) * (uEn.y + uEn.z * 1.7), I = (nu * (.5 + .7 * go) + fi * (1.1 + 2.2 * go) + gr * 2.4) * m, hot = clamp(fi * (.9 + 1.6 * go) + gr * 2., 0., 1.);
  return mix(vec3(.17, .018, .92), vec3(.62, .22, 1.05), hot) * I + vec3(.17, .018, .92) * fre * .22 * m; }`.replace(
  'a0()',
  '(ruC(vCris * 24.).w - .5) * .8',
);
/** cada lasca do pente tem a sua hora de aparecer; devolve quanto falta para a de agora */
const GL_LASCA = /* glsl */ `
vec3 sorteC(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float lascaC(vec3 p) { vec3 c = p * 120., id = floor(c), f = c - id; float melhor = 9., h = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), r = g + sorteC(id + g) - f; float q = dot(r, r); if (q < melhor) { melhor = q; h = sorteC(id + g + 7.7).x; } } return h; }`;

/** o que todas as peças dividem: tempo, energia, clarão */
const vivo = { uEn: { value: new T.Vector4(0, 1, 0, 0) } };
/** prepara um material da arma. vidro: é cristal; pente: pode se desfazer em lascas (devolve o botão) */
export function poeEnergia(m, vidro, pente) {
  const forma = { value: new T.Vector2(1, 0) };
  m.userData.cristal = { vidro, pente: !!pente, u: { uEn: vivo.uEn, uForma: forma, tRu: { value: ruidoPronto() } } };
  return forma.value;
}
/** encaixa a energia no programa do material (chamado por comLuz, em mundo.js) */
export function costura(s, c) {
  Object.assign(s.uniforms, c.u);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vCris; varying vec3 vOlhoC; varying vec3 vNc;')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
{ mat3 mm = mat3(modelMatrix); float e2 = dot(mm[0], mm[0]); vCris = position * sqrt(e2); vOlhoC = (cameraPosition - (modelMatrix * vec4(position, 1.)).xyz) * mm; vNc = normal; }`,
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      'void main() {',
      `#define FOLHAS ${fundo.camadas}\n${/sampler3D tRu;/.test(s.fragmentShader) ? '' : 'uniform sampler3D tRu;'}${GL}${c.pente ? GL_LASCA : ''}\nvoid main() {`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
{ float luzP = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)); ${
        c.vidro
          ? 'totalEmissiveRadiance = totalEmissiveRadiance * vec3(.30, .30, .62) * (.55 + .45 * uEn.y + .8 * uEn.z) + energia(clamp(luzP * .55, 0., 1.));'
          : 'float fl = .5 + .5 * cos((vCris.x * 8.3 + (ruC(vCris * 30.).x - .5) * 1.6 - uEn.x * .33) * 6.2831853); totalEmissiveRadiance *= vec3(.42, .36, .85) * (.55 + .85 * fl * uEn.y + 1.6 * uEn.z);'
      } }${c.pente ? '\ntotalEmissiveRadiance += vec3(.62, .16, 1.9) * beira;' : ''}`,
    );
  if (c.pente)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
float beira = uForma.y; if (uForma.x < 1.) { float falta = uForma.x * 1.12 - lascaC(vCris); if (falta < 0.) discard; beira += smoothstep(.16, 0., falta); }`,
    );
}
/** o pente que sai e o que entra ganham materiais próprios: um se desfaz em lascas, o outro se forma no ar */
export function doisPentes(w, veste) {
  const P = ['eixo_carregador', 'eixo_carregador_novo'].map((nome) => {
    const no = w.n[nome],
      botoes = [];
    no.traverse((o) => {
      if (!o.isMesh) return;
      const velho = o.material,
        { userData } = velho;
      velho.userData = {}; // o three copia userData por texto, e ali há texturas
      const m = (o.material = velho.clone());
      velho.userData = userData;
      m.userData = { tom: userData.tom };
      botoes.push(poeEnergia(m, userData.cristal.vidro, true));
      veste(o);
    });
    return { no, botoes, casa: w.rep.eixo_carregador.p, forma: 1, visto: false, quebrou: false };
  });
  const [velho, novo] = P,
    poe = (q, x, y = 0) => {
      q.forma = x;
      for (const b of q.botoes) b.set(x, y);
    };
  return {
    /** aoQuebrar(ponto): o pente velho acabou de estourar */
    anda(dt, aoQuebrar) {
      const longe = velho.no.position.distanceTo(velho.casa);
      if (longe < 0.02) {
        if (velho.forma !== 1 || velho.quebrou) poe(velho, 1);
        velho.quebrou = false;
      } else if (longe > 0.55 && !velho.quebrou) {
        velho.quebrou = true;
        velho.no.getWorldPosition(Va);
        aoQuebrar?.(Va);
      }
      if (velho.quebrou && velho.forma > 0) poe(velho, Math.max(0, velho.forma - dt / 0.16), 0.6);
      if (novo.no.visible) {
        if (!novo.visto) poe(novo, 0);
        if (novo.forma < 1) poe(novo, Math.min(1, novo.forma + dt / 0.5));
      } else if (novo.forma !== 1) poe(novo, 1);
      novo.visto = novo.no.visible;
    },
  };
}
export const chave = (c) => (c ? (c.vidro ? '+cristal' : '+fresta') + (c.pente ? 'P' : '') + fundo.camadas : '');

let clarao = 0;
/** o tempo da energia: respira devagar e estoura no tiro */
export function anda(dt) {
  const e = vivo.uEn.value;
  e.x = (e.x + dt) % 6000;
  e.y = 0.86 + 0.3 * (0.5 - 0.5 * Math.cos(e.x * 2.07));
  clarao *= Math.exp(-dt * 13);
  e.z = clarao < 0.004 ? 0 : clarao;
}
export const acende = (k = 1) => (clarao = Math.max(clarao, k));

/** lascas que voam: uma malha só, sessenta vagas que se repetem, nada criado durante a partida */
export class Lascas {
  constructor(cena, n = 60) {
    const g = new T.OctahedronGeometry(1, 0);
    g.scale(0.34, 1, 0.26);
    this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#a468ff', toneMapped: false }), n);
    this.m.frustumCulled = false;
    this.m.visible = false;
    this.m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.l = Array.from({ length: n }, () => ({
      p: new T.Vector3(),
      v: new T.Vector3(),
      q: new T.Quaternion(),
      w: new T.Vector3(),
      t: 9,
      vida: 1,
      s: 0,
      chao: -1e9,
    }));
    this.i = 0;
    this.vivas = 0;
    cena.add(this.m);
  }
  /** p: de onde; d: para onde (ou nada, para todo lado); chao: altura em que elas quicam */
  solta(p, d, n, { vel = 5, abre = 0.6, tam = 0.011, vida = 0.5, chao = -1e9, raio = 0 } = {}) {
    for (let k = 0; k < n; k++) {
      const x = this.l[this.i++ % this.l.length],
        r = () => Math.random() * 2 - 1;
      x.p.set(p.x + r() * raio, p.y + r() * raio, p.z + r() * raio);
      x.v.set(r(), r(), r()).multiplyScalar(d ? abre : 1);
      if (d) x.v.add(d);
      x.v.multiplyScalar(vel * (0.35 + 0.65 * Math.random()));
      x.q.set(r(), r(), r(), r()).normalize();
      x.w.set(r(), r(), r()).multiplyScalar(9);
      x.s = tam * (0.45 + 0.75 * Math.random());
      x.vida = vida * (0.5 + 0.5 * Math.random());
      x.t = 0;
      x.chao = chao;
    }
    this.m.visible = true;
  }
  anda(dt) {
    if (!this.m.visible) return;
    let n = 0;
    for (const x of this.l) {
      if (x.t >= x.vida) continue;
      x.t += dt;
      const f = Math.exp(-dt * 2.2);
      x.v.multiplyScalar(f);
      x.v.y -= 7.5 * dt;
      x.p.addScaledVector(x.v, dt);
      if (x.p.y < x.chao) {
        x.p.y = x.chao;
        x.v.y = Math.abs(x.v.y) * 0.35;
        x.v.x *= 0.6;
        x.v.z *= 0.6;
      }
      Qa.set(x.w.x * dt * 0.5, x.w.y * dt * 0.5, x.w.z * dt * 0.5, 1).normalize();
      x.q.premultiply(Qa);
      const u = Math.min(1, x.t / x.vida);
      this.m.setMatrixAt(n++, Ma.compose(x.p, x.q, Va.setScalar(x.s * (1 - u * u))));
    }
    this.m.count = n;
    this.m.visible = n > 0;
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const Ma = new T.Matrix4(),
  Va = new T.Vector3(),
  Qa = new T.Quaternion();
