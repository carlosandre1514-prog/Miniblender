// Luneta de verdade: o vidro mostra sempre o que está na frente do cano. Com a arma de lado, aparece o que ela aponta; ao mirar, a mesma imagem se alinha com o olho.
import * as T from './lib/tres.js';
const FOLGA = 1.12, ABRE = 0.345; // sobra de imagem em volta da lente; raio da lente dividido pela distância do olho
const LENTE = /* glsl */ `
varying vec2 vP; uniform sampler2D tVista; uniform vec2 uOlho, uFrente, uVai; uniform float uDist, uMira, uMil, uTipo, uBrilho, uLargo; uniform vec3 uCapa;
float traco(float d, float l) { float w = fwidth(d); return 1. - smoothstep(l - w * .5, l + w, abs(d)); }
float faixa(float x, float a, float b) { float w = fwidth(x); return smoothstep(a - w, a, x) * (1. - smoothstep(b, b + w, x)); }
void main() {
  float r = length(vP); if (r > 1.) discard; vec2 raio = (vP - uOlho) / uDist, q = mix(vP, (raio - uFrente) / ${ABRE.toFixed(2)}, uMira);
  // imagem ampliada: cor abrindo de leve na borda, como em vidro grosso
  float b2 = r * r * r * r, a = .5 / ${FOLGA.toFixed(2)}; vec2 u = q * a * (1. + .035 * b2); vec3 z = vec3(texture2D(tVista, .5 + u * (1. - .010 * b2)).r, texture2D(tVista, .5 + u).g, texture2D(tVista, .5 + u * (1. + .010 * b2)).b);
  z *= vec3(.97, .985, .965); float L = uLargo;
  // retículo
  float tinta = 0., aceso = 0.; vec2 m = q / uMil, s = abs(q);
  if (uTipo < .5) { tinta = max(traco(q.y, .0022 * L) * step(.035, s.x), traco(q.x, .0022 * L) * step(.035, s.y) * step(q.y, .30)); tinta = max(tinta, max(traco(q.y, .011) * step(.52, s.x), traco(q.x, .011) * step(q.y, -.62)));
    for (int i = 1; i < 6; i++) { float k = float(i); tinta = max(tinta, traco(q.y + .085 * k + .006 * k * k, .0022 * L) * step(s.x, .070 - .008 * k)); tinta = max(tinta, traco(s.x - .085 * k, .0022 * L) * step(s.y, .022)); }
    aceso = 1. - smoothstep(.011, .011 + fwidth(q.x) * 1.5, length(q)); }
  else { tinta = max(traco(q.y, .0016 * L) * step(.02, s.x), traco(q.x, .0016 * L) * step(.02, s.y)); tinta = max(tinta, max(traco(q.y, .013) * step(.60, s.x), traco(q.x, .013) * step(q.y, -.60)));
    float mx = abs(fract(m.x + .5) - .5) * uMil, my = abs(fract(m.y + .5) - .5) * uMil, cx = mod(floor(abs(m.x) + .5), 5.) < .5 ? .034 : .017, cy = mod(floor(abs(m.y) + .5), 5.) < .5 ? .034 : .017;
    tinta = max(tinta, (1. - smoothstep(.0014 * L, .0014 * L + fwidth(q.x), mx)) * step(s.y, cx) * step(s.x, .58) * step(.5, abs(m.x))); tinta = max(tinta, (1. - smoothstep(.0014 * L, .0014 * L + fwidth(q.y), my)) * step(s.x, cy) * step(s.y, .58) * step(.5, abs(m.y)));
    aceso = 1. - smoothstep(.006, .006 + fwidth(q.x) * 1.5, length(q)); }
  z = mix(z, vec3(.012), tinta * .93); z = mix(z, vec3(1., .10, .05), aceso);
  // sombra que entra pela beirada quando o olho sai do centro
  vec2 des = uOlho * 3.2; des *= min(1., mix(.24, 4., uMira) / max(length(des), 1e-4)); vec2 c = vP - des - uVai; float so = 1. - smoothstep(.88, 1.05, length(c)); so *= 1. - smoothstep(1.02, 1.10, length(q)); z *= so; z *= 1. - .55 * smoothstep(.72, 1., r);
  vec3 o = mix(mix(z, z * (uCapa * .5 + .62), .22), z, uMira);
  // reflexos do tratamento da lente
  vec2 h = vP + uFrente * 2.5 + uVai * .6; float arco = smoothstep(.10, 0., abs(length(h - vec2(.18, -.34)) - 1.16)) * smoothstep(.2, 1., vP.y + .35), pinta = exp(-26. * dot(h - vec2(-.44, .50), h - vec2(-.44, .50)) * vec2(1., 1.6).x);
  o += uCapa * (arco * mix(.13, .07, uMira) + .12 * pow(r, 7.) * mix(1., .45, uMira)) + vec3(.9, .95, 1.) * pinta * mix(.16, .035, uMira);
  float v = dot(vP, vec2(.8, .6)) - mix(-1.9, 1.9, uBrilho); o += (uCapa * .5 + .35) * exp(-9. * v * v) * .55 * step(.001, uBrilho) * step(uBrilho, .999);
  o *= 1. - smoothstep(.955, .995, r); gl_FragColor = vec4(o, 1.);
}`;
const FOCO = /* glsl */ `varying vec2 vU; uniform sampler2D tTela; uniform float uF, uA; uniform vec2 uT;
void main() { vec2 p = (vU - .5) * vec2(uA, 1.) * 2.; float r = length(p), k = uF * smoothstep(.25, 1.0, r + .35), l = k * 3.4; vec3 s = vec3(0.); float w = 0.;
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.399963, d = sqrt((float(i) + .5) / 12.); vec2 o = vec2(cos(a), sin(a)) * d * k * 13.; s += textureLod(tTela, vU + o / uT, l).rgb; w += 1.; }
  gl_FragColor = vec4(s / w * mix(1., .62 - .22 * smoothstep(.6, 1.6, r), uF), 1.); }`;
export class Luneta {
  constructor(render, cena) {
    this.r = render; this.gl = render.getContext(); this.cena = cena; this.cam = new T.PerspectiveCamera(8, 1, 0.05, 700); this.tam = new T.Vector2(); this.vai = new T.Vector2(); this.brilho = 1; this.discos = new Map();
    const u = (v) => ({ value: v }), V2 = () => u(new T.Vector2()); this.u = { tVista: u(null), uOlho: V2(), uFrente: V2(), uVai: u(this.vai), uDist: u(3.3), uMira: u(0), uMil: u(0.013), uTipo: u(0), uBrilho: u(1), uLargo: u(1), uCapa: u(new T.Color()) };
    this.mat = new T.ShaderMaterial({ uniforms: this.u, side: T.DoubleSide, vertexShader: 'varying vec2 vP; attribute vec2 disco; void main() { vP = disco; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: LENTE });
    this.f = { tTela: u(null), uF: u(0), uA: u(1), uT: V2() }; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const q = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.f, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FOCO })); q.frustumCulled = false; this.quadro = new T.Scene(); this.quadro.add(q); this.orto = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  /** a lente entra na arma, do lado do olho */
  poe(info, w) {
    let d = this.discos.get(info.id); if (!info.lente || d) return; const [x, y, r] = info.lente, n = 64, P = [x, y, 0], D = [0, 0], I = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI; P.push(x, y + Math.sin(a) * r, Math.cos(a) * r); D.push(Math.cos(a), Math.sin(a)); if (i) I.push(0, i, i + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('disco', new T.BufferAttribute(new Float32Array(D), 2)); g.setIndex(I); d = new T.Mesh(g, this.mat); d.name = 'vidro_da_luneta'; d.frustumCulled = false; d.renderOrder = 2; w.g.add(d);
    // parede preta por dentro da ocular
    const x0 = info.ocular[0], r0 = info.ocular[1] * 0.972, c = new T.CylinderGeometry(r0, r * 0.985, x - x0, 72, 1, true).rotateZ(Math.PI / 2), t = new T.Mesh(c, new T.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.8, side: T.BackSide })); t.position.set((x + x0) / 2, y, 0); t.frustumCulled = false; d.add(t);
    // borracha da ocular: redonda de verdade, cobre a borda do tubo, que na malha leve tem quinas
    const R = info.ocular[2] ?? r0 * 1.28, perfil = [[r0 * 0.985, 0.003], [r0, -0.003], [r0 + 0.001, -0.0042], [R - 0.0014, -0.0045], [R - 0.0003, -0.0036], [R, -0.002], [R, 0.0075], [R - 0.0012, 0.009], [r0, 0.0095]], b = new T.Mesh(new T.LatheGeometry(perfil.map(([k, z]) => new T.Vector2(k, z)), 72).rotateZ(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#0a0b0c', roughness: 0.7, side: T.DoubleSide }));
    b.position.set(x0, y, 0); b.frustumCulled = false; d.add(b); this.discos.set(info.id, d);
  }
  /** quanto o olho fica atrás do ponto de mira para a lente encher a tela na medida certa */
  static recuo(info, w) { const [x, , r] = info.lente, n = w.n.soquete_mira; return n.position.x - (x - (r / ABRE) * Math.max(1, (0.8 * Giro.h) / Giro.w)); }
  textura(k, w, h, mip) { let t = this[k]; if (t && t.image.width === w && t.image.height === h) return t; t?.dispose(); t = this[k] = new T.FramebufferTexture(w, h); t.magFilter = T.LinearFilter; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = !!mip; t.colorSpace = T.NoColorSpace; return t; }
  /** desenha a vista ampliada num canto da tela e guarda a cópia; a tela é apagada em seguida. A câmera da luneta segue o cano; ao mirar, ela casa com o centro da tela */
  vista(cam, camArma, info, d, mira) {
    const r = this.r, B = r.getDrawingBufferSize(this.tam), p = r.getPixelRatio(), c = this.cam; d.updateWorldMatrix(true, false); let lado = Math.max(64, Math.floor(Math.min(B.x, B.y, 1280, B.y * 0.66 * FOLGA)));
    // de lado o vidro é pequeno na tela: imagem menor, e só quadro sim, quadro não
    if (!(mira > 0)) { const [x, y, raio] = info.lente, e = new T.Vector3(x, y, 0).applyMatrix4(d.matrixWorld).distanceTo(camArma.position), n = Math.ceil((((raio / Math.max(0.05, e)) * B.y) / Math.tan((camArma.fov * Math.PI) / 360)) * 1.15 / 64) * 64; lado = Math.min(lado, Math.max(128, n), 512); this.vez = (this.vez ?? 0) + 1; if (this.vez % 2 && this.u.tVista.value === this.tq && this.dono === info.id) return; }
    const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(); d.matrixWorld.extractBasis(X, Y, Z); const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Z.normalize(), Y.normalize(), X.normalize().negate())); q.premultiply(camArma.quaternion.clone().invert()).premultiply(cam.quaternion).slerp(cam.quaternion, mira);
    c.position.copy(cam.position); c.quaternion.copy(q); c.fov = (2 * Math.atan((ABRE * FOLGA) / info.luneta) * 180) / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld();
    r.setViewport(0, 0, lado / p, lado / p); r.setScissor(0, 0, lado / p, lado / p); r.setScissorTest(true); r.render(this.cena, c); r.setScissorTest(false); const t = this.textura(mira > 0 ? 'tv' : 'tq', lado, lado); r.copyFramebufferToTexture(t); r.setViewport(0, 0, B.x / p, B.y / p); this.u.tVista.value = t; this.dono = info.id;
  }
  /** depois do cenário e antes da arma: acerta a lente para o olho e desfoca o que fica fora da luneta */
  fundo(cam, info, d, mira) {
    const r = this.r, B = r.getDrawingBufferSize(this.tam), U = this.u, [x, y, raio] = info.lente; d.updateWorldMatrix(true, false); const M = d.matrixWorld.clone().invert(), e = cam.position.clone().applyMatrix4(M), f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).transformDirection(M);
    U.uDist.value = Math.max(0.2, (x - e.x) / raio); U.uOlho.value.set(e.z / raio, (e.y - y) / raio); U.uFrente.value.set(f.z / Math.max(0.05, f.x), f.y / Math.max(0.05, f.x)); U.uMira.value = mira; U.uMil.value = (0.001 * info.luneta) / ABRE; U.uTipo.value = info.reticulo ?? 0; U.uCapa.value.set(info.capa ?? '#9a6bff'); U.uLargo.value = Math.max(1, 620 / B.y);
    if (mira > 0.02) { const t = this.textura('tt', B.x, B.y, true), g = this.gl; r.copyFramebufferToTexture(t); r.state.activeTexture(g.TEXTURE0); r.state.bindTexture(g.TEXTURE_2D, r.properties.get(t).__webglTexture); g.generateMipmap(g.TEXTURE_2D); r.state.unbindTexture(); this.f.tTela.value = t; this.f.uF.value = mira; this.f.uA.value = B.x / B.y; this.f.uT.value.set(1266, 1266 / (B.x / B.y)); r.render(this.quadro, this.orto); }
  }
  /** o balanço da vista empurra a sombra; ao encostar o olho, um brilho corre pelo vidro */
  anda(dt, gx, gy, mirando, recuo) { const k = Math.min(1, dt * 9); this.vai.x += (T.MathUtils.clamp(gx * 1.1, -0.34, 0.34) - this.vai.x) * k; this.vai.y += (T.MathUtils.clamp(gy * 1.1 - recuo * 0.09, -0.34, 0.34) - this.vai.y) * k; if (mirando && !this.foi) this.brilho = 0; this.foi = mirando; this.brilho = Math.min(1, this.brilho + dt * 2.4); this.u.uBrilho.value = this.brilho; }
}
