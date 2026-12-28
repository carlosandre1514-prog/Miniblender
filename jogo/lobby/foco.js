// Lente da tela inicial: o fundo é desenhado menor e desfocado pela distância, como numa câmera de retrato; quem está na frente entra nítido por cima.
// Custa menos do que desenhar tudo nítido: o cenário, que é a parte cara, ocupa menos pontos.
import * as T from '../lib/tres.js';

const TELA = 'varying vec2 vT; void main() { vT = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }',
  FUNDO = /* glsl */ `
uniform highp sampler2D tD; uniform vec4 uLente; // perto, longe, foco, força
float borra(vec2 p) { float d = texture2D(tD, p).r, z = uLente.x * uLente.y / (uLente.y - d * (uLente.y - uLente.x)); return clamp(uLente.w * max(0., abs(z - uLente.z) - .35) / z, 0., 1.); }`,
  passe = (uniforms, fragmentShader) =>
    new T.ShaderMaterial({ uniforms, vertexShader: TELA, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });

export class Foco {
  constructor(render, leve) {
    this.r = render;
    this.leve = leve;
    const meia = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.fundo = new T.WebGLRenderTarget(4, 4, { colorSpace: T.SRGBColorSpace, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    this.fundo.isXRRenderTarget = true; // mesmos programas e mesmas cores da tela
    this.meio = new T.WebGLRenderTarget(4, 4, { ...meia, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.borrado = new T.WebGLRenderTarget(4, 4, meia);
    const n = (v) => ({ value: v }),
      U = (this.U = {
        tF: n(this.fundo.texture),
        tD: n(this.fundo.depthTexture),
        tM: n(this.meio.texture),
        tB: n(this.borrado.texture),
        uLente: n(new T.Vector4(0.1, 320, 3, 1)),
        uPonto: n(new T.Vector2()),
        uRaio: n(new T.Vector2()),
        uTom: n(new T.Vector4(0.4, 1.1, 0.5, 1)), // contraste, cor, beirada escura, brilho
        uSombra: n(new T.Vector3(1, 1, 1)),
        uHalo: n(new T.Vector4(0.5, 0.5, 1, 0)), // lugar na tela, aspecto, força
      });
    // reduz e devolve às luzes o brilho que a tela cortou: é o que faz as bolas de luz do desfoque
    this.pReduz = passe(
      U,
      `uniform sampler2D tF; uniform vec2 uPonto; varying vec2 vT;
vec3 l(vec2 o) { vec3 c = texture2D(tF, vT + o * uPonto).rgb; c *= c; float m = max(c.r, max(c.g, c.b)); return c * (1. + 3. * m * m * m * m); }
void main() { gl_FragColor = vec4((l(vec2(-1.)) + l(vec2(1., -1.)) + l(vec2(-1., 1.)) + l(vec2(1.))) * .25, 1.); }`,
    );
    this.pBorra = passe(
      U,
      `uniform sampler2D tM; uniform vec2 uRaio; varying vec2 vT; ${FUNDO}
void main() { float k = borra(vT); vec3 s = vec3(0.); float w = 0.; vec2 e = uRaio * k; float n = clamp(k * ${leve ? '1.4' : '1.1'}, 0., 1.5);
  for (int i = 0; i < ${leve ? 20 : 30}; i++) { float f = float(i) + .5, r = sqrt(f / ${leve ? '20.' : '30.'}), a = f * 2.39996; vec2 p = vT + vec2(cos(a), sin(a)) * r * e; float q = mix(.35, 1., step(k * .5, borra(p) + .02)); s += textureLod(tM, p, n).rgb * q; w += q; }
  gl_FragColor = vec4(s / w, 1.); }`,
    );
    this.pJunta = passe(
      U,
      `uniform sampler2D tF, tB; uniform vec4 uTom, uHalo; uniform vec3 uSombra; varying vec2 vT; ${FUNDO}
void main() { vec3 a = texture2D(tF, vT).rgb, b = texture2D(tB, vT).rgb; b = min(vec3(1.), sqrt(b / (1. + .22 * b))); vec3 c = mix(a, b, smoothstep(.03, .16, borra(vT)));
  c = mix(c, c * c * (3. - 2. * c), uTom.x); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, uTom.y); c *= mix(uSombra, vec3(1.), smoothstep(.0, .55, g)); vec2 v = (vT - vec2(.5, .54)) * vec2(1.25, 1.05); c *= uTom.w * (1. - uTom.z * smoothstep(.10, .62, dot(v, v)));
  vec2 o = (vT - uHalo.xy) * vec2(uHalo.z, 1.); c += vec3(.86, .97, 1.12) * uHalo.w * exp(-dot(o, o) * 7.);
  float q = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(max(vec3(0.), c + (q - .5) / 255.), 1.); }`,
    );
    this.tela = new T.Mesh(new T.PlaneGeometry(1, 1), this.pReduz);
    this.tela.frustumCulled = false;
    this.cam = new T.Camera();
    // o fundo pronto entra na mesma cena de quem está na frente, como primeira coisa desenhada
    this.quadro = new T.Mesh(this.tela.geometry, this.pJunta);
    this.quadro.frustumCulled = this.quadro.visible = false;
    this.quadro.renderOrder = -999;
    // onde a tela não alisa as bordas, quem está na frente é desenhado aqui, com quatro amostras por ponto
    if (!render.getContextAttributes().antialias) {
      this.liso = new T.WebGLRenderTarget(4, 4, { colorSpace: T.SRGBColorSpace, internalFormat: 'RGBA8', samples: 4 });
      this.liso.isXRRenderTarget = true;
      this.U.tL = n(this.liso.texture);
      this.pCopia = passe(U, 'uniform sampler2D tL; varying vec2 vT; void main() { gl_FragColor = vec4(texture2D(tL, vT).rgb, 1.); }');
    }
  }
  /** w e h: pontos do canvas */
  mede(w, h) {
    const e = this.leve ? 0.62 : 0.8,
      a = Math.max(64, Math.round(w * e)),
      b = Math.max(64, Math.round(h * e));
    this.liso?.setSize(w, h);
    if (this.fundo.width === a && this.fundo.height === b) return;
    this.fundo.setSize(a, b);
    const c = Math.max(32, Math.round(w / 4)),
      d = Math.max(32, Math.round(h / 4));
    this.meio.setSize(c, d);
    this.borrado.setSize(c, d);
    this.U.uPonto.value.set(1 / a, 1 / b);
    this.aspecto = w / h;
  }
  passa(m, rt) {
    this.tela.material = m;
    this.r.setRenderTarget(rt);
    this.r.render(this.tela, this.cam);
  }
  /** desfoca o que está em `fundo` e deixa pronto em `quadro`. foco em metros; raio: tamanho do borrão, em parte da altura da tela */
  desfoca(cam, foco, raio) {
    const U = this.U,
      velho = this.r.autoClear;
    U.uLente.value.set(cam.near, cam.far, foco, 1.12);
    U.uRaio.value.set(raio / this.aspecto, raio);
    this.r.autoClear = false;
    this.passa(this.pReduz, this.meio);
    this.passa(this.pBorra, this.borrado);
    this.r.setRenderTarget(null);
    this.r.autoClear = velho;
  }
  /** leva para a tela o quadro de bordas lisas */
  mostra() {
    if (this.liso) this.passa(this.pCopia, null);
  }
  solta() {
    for (const k of ['fundo', 'meio', 'borrado', 'liso', 'pReduz', 'pBorra', 'pJunta', 'pCopia']) this[k]?.dispose();
    this.quadro.removeFromParent();
    this.fundo.width = 0;
  }
}
