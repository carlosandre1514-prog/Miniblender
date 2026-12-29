// Imagem viva dos cartões: cada skin aparece no próprio personagem e cada pintura na própria arma, desenhada em 3D na hora e guardada pequena.
import * as T from '../lib/tres.js';
import { chave, raridade } from './itens.js';
import { ESTUDIO } from './cena.js';

/** fundo do cartão pela raridade: brilho atrás e listras finas */
const COR = { comum: [0.3, 0.35, 0.41], raro: [0.09, 0.33, 0.78], epico: [0.42, 0.16, 0.8], lendario: [0.86, 0.4, 0.05] },
  GUARDA = 36;

export class Fotos {
  /** op(), mundo() e arma(): o que está valendo na hora da foto; devolve() veste de novo o que estava à mostra */
  constructor({ render, cais, op, mundo, arma, medeArma, devolve }) {
    Object.assign(this, { r: render, cais, op, mundo, arma, medeArma, devolve });
    this.fila = [];
    this.prontas = new Map();
    this.cam = new T.PerspectiveCamera(20, 1, 0.1, 30);
    this.fundo = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        uniforms: { uCor: { value: new T.Vector3() }, uLado: { value: 1 }, uMeio: { value: new T.Vector2() } },
        vertexShader: 'varying vec2 vT; void main() { vT = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }',
        fragmentShader:
          'uniform vec3 uCor; uniform float uLado; uniform vec2 uMeio; varying vec2 vT; void main() { vec2 q = (vT - uMeio) * vec2(uLado, 1.); float g = exp(-dot(q, q) * 3.4), l = step(.5, fract((vT.x * uLado + vT.y) * 11.)); vec3 c = mix(vec3(.030, .037, .047), uCor, .10 + .80 * g) * (1. - .07 * l * (1. - g)); c *= mix(.42, 1., smoothstep(-.05, .5, vT.y)); gl_FragColor = vec4(pow(c, vec3(.72)), 1.); }',
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.fundo.frustumCulled = this.fundo.visible = false;
    this.fundo.renderOrder = -999;
    this.m = new T.Matrix4();
    this.centro = new T.Vector3();
  }
  /** devolve o canvas do cartão: já pronto, ou vazio até chegar a vez dele. w e h em pontos da página */
  pede(i, w, h) {
    const k = `${chave(i)}|${i.tipo === 'pintura' ? this.arma().id : ''}|${w}x${h}`,
      velha = this.prontas.get(k),
      p = Math.min(2, devicePixelRatio || 1),
      c = document.createElement('canvas');
    if (velha && !velha.isConnected) return velha;
    c.width = Math.round(w * p);
    c.height = Math.round(h * p);
    if (velha) c.getContext('2d').drawImage(velha, 0, 0);
    else this.fila.push({ c, i, k, arma: this.arma() });
    return c;
  }
  esvazia() {
    this.fila.length = 0;
  }
  /** uma foto por quadro, antes de a tela ser desenhada */
  anda() {
    let f;
    while ((f = this.fila.shift())) if (f.c.isConnected && (f.i.tipo !== 'pintura' || f.arma === this.arma())) break;
    if (!f) return;
    this.tira(f);
    f.c.classList.add('pronta');
    this.prontas.delete(f.k);
    this.prontas.set(f.k, f.c);
    if (this.prontas.size > GUARDA) this.prontas.delete(this.prontas.keys().next().value);
  }
  tira({ c, i }) {
    const { r, cais, cam } = this,
      op = this.op(),
      uni = this.mundo().uni,
      skin = i.tipo === 'farda',
      pr = r.getPixelRatio(),
      tela = r.domElement,
      k = Math.min(1.7, tela.width / c.width, tela.height / c.height),
      w = Math.round(c.width * k),
      h = Math.round(c.height * k),
      antes = [op.raiz.visible, op.arma.visible, cais.abreH, cais.cam, uni.uAmb.value.x],
      lado = c.width / c.height,
      faixa = lado > 2.4, // cartão comprido: o assunto fica à direita e o texto à esquerda
      uso = lado < 3 ? 0.5 : 0.6, // parte do comprimento que a arma ocupa nele
      canto = uso / 2 - 0.47;
    cais.neutra(uni);
    cais.abreH = ESTUDIO.abre;
    op.raiz.visible = skin;
    op.arma.visible = true;
    if (skin) {
      const az = op.raiz.rotation.y + 0.5;
      op.farda(i.partes);
      this.centro.set(0, 1.36, 0);
      cam.fov = 17;
      const d = Math.max(1.06, 0.86 / lado) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      cam.position.set(Math.sin(az) * d, 1.42, Math.cos(az) * d);
      cam.setViewOffset(lado, 1, faixa ? -0.2 * lado : 0, faixa ? 0.06 : 0, lado, 1);
    } else {
      const v = this.medeArma();
      this.m.copy(op.arma.matrix);
      op.arma.matrix.makeTranslation(-v.meio.x, -v.meio.y, -v.meio.z);
      op.arma.updateMatrixWorld(true);
      op.pintaArma(this.arma().id, i.tons, i.p);
      this.centro.set(0, 0, 0);
      cam.fov = 14;
      const d = Math.max((v.comp * (faixa ? 1 / uso : 1.1)) / lado, v.alto * 1.42) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      cam.position.set(-0.2 * d, 0.12 * d, d);
      // o nome fica embaixo: a arma sobe
      cam.setViewOffset(lado, 1, (faixa ? canto : -0.04) * lado, faixa ? 0.03 : 0.14, lado, 1);
    }
    uni.uGrude.value.copy(op.arma.matrix).invert();
    cam.lookAt(this.centro);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cais.cam = cam;
    cais.estudio(this.centro);
    cais.sombraPropria();
    const pinga = cais.pingo.visible;
    cais.poeira.visible = cais.pingo.visible = false;
    r.setRenderTarget(null);
    r.setViewport(0, 0, w / pr, h / pr);
    r.setScissor(0, 0, w / pr, h / pr);
    r.setScissorTest(true);
    const u = this.fundo.material.uniforms;
    u.uCor.value.fromArray(COR[raridade(i)]);
    u.uLado.value = lado;
    u.uMeio.value.set(faixa ? 0.68 : 0.5, 0.56);
    if (this.fundo.parent !== cais.cena) cais.cena.add(this.fundo);
    cais.naFrente(cam, this.fundo);
    r.setScissorTest(false);
    r.setViewport(0, 0, tela.width / pr, tela.height / pr);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(tela, 0, tela.height - h, w, h, 0, 0, c.width, c.height);
    // tudo de volta como estava
    [op.raiz.visible, op.arma.visible, cais.abreH, cais.cam] = antes;
    cais.poeira.visible = true;
    cais.pingo.visible = pinga;
    cais.ilumina(uni, cais.mostraArma);
    uni.uAmb.value.setScalar(antes[4]);
    if (!skin) {
      op.arma.matrix.copy(this.m);
      op.arma.updateMatrixWorld(true);
    }
    uni.uGrude.value.copy(op.arma.matrix).invert();
    this.devolve();
  }
}
