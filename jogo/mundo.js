// O mapa: malha compacta, texturas comprimidas, luz assada, sombra do sol e céu.
import * as T from './lib/tres.js';
import { GL_DESENHO, GL_ROUPA } from './visual.js';
import { chave, costura } from './cristal.js';
/** quantas lâmpadas acesas entram na conta de cada ponto, à noite */
const LAMPADAS = 4;
const GL_COMUM = /* glsl */ `
#define LAMPADAS ${LAMPADAS}
vec3 abreLuz(vec3 c) { vec3 q = c * c; return q / (1.004 - q); }
float clareia(vec3 l) { return 1. + 1.1 * exp(-5. * dot(l, vec3(.3, .55, .15))); } // o olho enxerga mais na sombra do que a câmera
uniform sampler2D tSomb; uniform mat4 mSomb; uniform float uSomb; uniform vec3 uAmb; uniform float uLuzes; uniform vec4 uLamp[LAMPADAS]; uniform vec3 uLampC[LAMPADAS]; uniform vec3 uFocoP; uniform vec3 uFocoD; uniform vec3 uFocoC;
varying vec3 vMundo; varying vec3 vNm;
float sombraViva() { // sombra do que se mexe
  if (uSomb < .5) return 1.; vec4 c = mSomb * vec4(vMundo, 1.); vec3 p = c.xyz * .5 + .5; if (p.x < .002 || p.y < .002 || p.x > .998 || p.y > .998 || p.z > 1.) return 1.;
  float s = 0., b = p.z - .0016; const float e = 1. / 1024.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += step(b, texture2D(tSomb, p.xy + vec2(x, y) * e * 1.1).r); return s / 9.; }`;
const mapasLuz = (E, g, perto = '') => /* glsl */ `
#define GANHO ${g}
#if defined(RE_IndirectDiffuse)
  vec3 nW = inverseTransformDirection(normal, viewMatrix), nG = normalize(vNm) * (gl_FrontFacing ? 1. : -1.); ${E}
  float relevo = clamp(1. + .85 * dot(nW - nG, normalize(vec3(-.3, .75, .42))), .3, 1.8); luzAqui *= clareia(luzAqui) * uAmb; irradiance += luzAqui * relevo * PI * 1.15;
#endif
#if defined(RE_Direct)
  ${perto}
  if (uLuzes > 0.) { // lâmpadas perto da câmera e o foco de mão: só com pouca luz do dia
    IncidentLight lz; lz.visible = true;
    for (int i = 0; i < LAMPADAS; i++) { vec3 L = uLamp[i].xyz - vMundo; float d2 = dot(L, L), j = max(0., 1. - d2 * uLamp[i].w); if (j <= 0.) continue; lz.color = uLampC[i] * j * j / (d2 + .35); lz.direction = normalize((viewMatrix * vec4(L, 0.)).xyz); RE_Direct(lz, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
    if (uFocoC.r > 0.) { vec3 L = uFocoP - vMundo; float d2 = dot(L, L), c = dot(normalize(-L), uFocoD); if (c > .9) { lz.color = uFocoC * (smoothstep(.9, .985, c) * .45 + smoothstep(.985, .996, c)) / (d2 * .12 + 1.); lz.direction = normalize((viewMatrix * vec4(L, 0.)).xyz); RE_Direct(lz, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }
  }
#endif
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
  radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * min(GANHO, dot(luzAqui, vec3(.3, .55, .15)) * GANHO * 1.6);
#endif`;
/** duas luzes que acompanham a câmera, uma de cima e outra rasante na lateral: só acendem na arma e nos braços da primeira pessoa, para o metal pegar brilho também na sombra */
const GL_PERTO = /* glsl */ `if (uPerto.w > 0.) { IncidentLight lp; lp.visible = true; lp.color = uPerto.rgb; lp.direction = vec3(-.42, .80, .43); RE_Direct(lp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); lp.color *= uPerto.w; lp.direction = vec3(-.82, .20, -.536); RE_Direct(lp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }`;
/** farda e pintura de arma: quatro tons no lugar das cores da textura, pela luminosidade dela; o que já é colorido (bandeira, lente) fica como está */
const GL_TOM = /* glsl */ `
uniform vec3 uTons[4]; uniform vec4 uTom; uniform float uClaro; varying vec3 vObj; // uTom: força, metal, aspereza, desenho
vec3 tonal(float l) { return l < .33 ? mix(uTons[0], uTons[1], l / .33) : l < .66 ? mix(uTons[1], uTons[2], (l - .33) / .33) : mix(uTons[2], uTons[3], min(1., (l - .66) / .34)); }
float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 pintado(vec3 c, float claro) {
  float l = dot(c, vec3(.3, .59, .11)), s = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + .02), k = uTom.x * smoothstep(.62, .30, s * smoothstep(.02, .10, l)); float t = pow(clamp(l * claro, 0., 1.), .55);
  if (uTom.w > 2.5) { vec2 p = vObj.xy * 26.; float w = sin(p.x * .9 + sin(p.y * 1.7) * 1.3) * .5 + .5, o = sin((p.y + sin(p.x * .8) * 1.4) * 2.6); t = t * .35 + mix(.25, .72, smoothstep(-.1, .1, o)) + .22 * smoothstep(.75, .95, o) * w; }
  else if (uTom.w > 1.5) { vec2 p = floor(vObj.xy * 48.), g = floor(vObj.xy * 16. + 3.); t = t * .30 + .62 * floor(4. * (acaso(p) * .35 + acaso(g) * .65)) / 3.; }
  else if (uTom.w > .5) { vec2 p = vObj.xy * vec2(34., 15.); float o = sin(p.x + p.y * 1.5 + sin(p.y * 2.3 + p.x * .35) * 1.2); t = t * .30 + mix(.05, .60, smoothstep(-.25, .05, o)); }
  return mix(c, tonal(t), k); }`;
/** coloca a luz assada (mundo) ou a das sondas (coisas que se mexem) num material do three.js */
export function comLuz(m, uni, vivo) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, m.userData.tom, m.userData.roupa); const c = T.ShaderChunk, tom = !!m.userData.tom, roupa = !!m.userData.roupa;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; varying vec3 vNm;${tom ? 'varying vec3 vObj; uniform mat4 uGrude;' : ''}${roupa ? 'attribute float parte; varying float vParte; varying vec3 vRep;' : ''}${vivo ? '' : 'attribute vec4 luz; attribute vec2 uvl; varying vec4 vLuz; varying vec2 vUvl;'}`).replace('#include <project_vertex>', `#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz; vNm = mat3(modelMatrix) * objectNormal;${tom ? 'vObj = (uGrude * modelMatrix * vec4(position, 1.)).xyz;' : ''}${roupa ? 'vParte = parte; vRep = position;' : ''}${vivo ? '' : 'vLuz = luz; vUvl = uvl;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GL_COMUM}${vivo ? 'uniform vec3 uSonda[6]; uniform vec4 uPerto;' : 'uniform sampler2D tLuz; varying vec4 vLuz; varying vec2 vUvl;'}${tom || roupa ? GL_DESENHO : ''}${tom ? GL_TOM : ''}${roupa ? GL_ROUPA : ''}`)
      .replace('#include <map_fragment>', tom ? '#include <map_fragment>\n if (uTom.x > 0.) diffuseColor.rgb = pintado(diffuseColor.rgb, uClaro);' : roupa ? '#include <map_fragment>\n#include <color_fragment>\n diffuseColor.rgb = roupa(diffuseColor.rgb);' : '#include <map_fragment>').replace('#include <color_fragment>\n#include <alphamap_fragment>', roupa ? '#include <alphamap_fragment>' : '#include <color_fragment>\n#include <alphamap_fragment>')
      .replace('#include <metalnessmap_fragment>', tom ? '#include <metalnessmap_fragment>\n if (uTom.x > 0. && uTom.y >= 0.) { metalnessFactor = mix(metalnessFactor, uTom.y, .85 * uTom.x); roughnessFactor = mix(roughnessFactor, uTom.z, .65 * uTom.x); }' : roupa ? '#include <metalnessmap_fragment>\n if (gCamo.w > 0.) { metalnessFactor = mix(metalnessFactor, 1., gCamo.w); roughnessFactor = mix(roughnessFactor, .30, .8 * gCamo.w); } else if (vParte > 6.5 && vParte < 7.5) { metalnessFactor *= .1; roughnessFactor = max(roughnessFactor, .74); } /* bota de couro e lona, sem brilho de lata */' : '#include <metalnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', roupa ? c.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy *= 1. - smoothstep(.34, .62, dot(mapN.xy, mapN.xy)); mapN.z = max(mapN.z, .3);') : '#include <normal_fragment_maps>') // o relevo da farda tem manchas erradas onde o pano ficava escondido com o braço baixo
      .replace('#include <lights_fragment_begin>', c.lights_fragment_begin.replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '#if UNROLLED_LOOP_INDEX == 0\n directLight.color *= sombraViva();\n#endif\n directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap'))
      .replace('#include <lights_fragment_maps>', mapasLuz(vivo ? 'vec3 q2 = nW * nW; vec3 luzAqui = q2.x * (nW.x > 0. ? uSonda[0] : uSonda[1]) + q2.y * (nW.y > 0. ? uSonda[2] : uSonda[3]) + q2.z * (nW.z > 0. ? uSonda[4] : uSonda[5]);' : 'vec3 luzAqui = abreLuz(mix(vLuz.rgb, texture2D(tLuz, vUvl).rgb, step(.5, vLuz.a)));', vivo ? '1.9' : '1.2', vivo ? GL_PERTO : '')); if (m.userData.cristal) costura(s, m.userData.cristal);
  };
  m.customProgramCacheKey = () => (vivo ? 'vivo' : 'mundo') + (m.userData.tom ? '+tom' : '') + (m.userData.roupa ? '+roupa' : '') + chave(m.userData.cristal); return m;
}
/** prepara um material para receber tons; claro ajusta o quanto a textura de origem é escura */
export function comTom(m, claro = 1) { m.userData.tom ??= { uTons: { value: Array.from({ length: 4 }, () => new T.Color()) }, uTom: { value: new T.Vector4(0, -1, 0.5, 0) }, uClaro: { value: claro } }; return m; }
/** tons: quatro cores ou nada; p: [metal, aspereza, desenho] nas armas */
export function pinta(m, tons, p) { const t = m.userData.tom; if (!t) return; t.uTom.value.set(tons ? 1 : 0, p ? p[0] : -1, p ? p[1] : 0.5, p ? p[2] : 0); if (tons) tons.forEach((c, i) => t.uTons.value[i].set(c)); }
/** o que muda com a hora: sol [r, g, b], luz do lugar, neblina [cor, perto, longe], força das lâmpadas e o quanto a vista abre */
export const HORAS = {
  dia: { sol: [3.3, 2.75, 2.05], amb: [1, 1, 1], nevoa: ['#a9b6c2', 60, 420], luzes: 0, abre: 1, ceu: [0, 0] },
  tarde: { sol: [5.2, 2.05, 0.62], amb: [0.6, 0.44, 0.5], nevoa: ['#c98a6a', 25, 260], luzes: 0.45, abre: 1.08, ceu: [1, 0] },
  noite: { sol: [0.16, 0.23, 0.42], amb: [0.05, 0.07, 0.13], nevoa: ['#0e1522', 12, 190], luzes: 1, abre: 1.5, ceu: [0, 1] },
};
const CEU = /* glsl */ `varying vec3 vD; uniform vec3 uSol; uniform vec2 uHora; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * r(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.), k = pow(1. - y, 3.2), s = max(0., dot(d, uSol)); vec3 c = mix(vec3(.2, .38, .78), vec3(.74, .79, .84), k);
  c += vec3(3.3, 2.75, 2.05) * (.05 * pow(s, 24.) + .025 * pow(s, 5.)); vec2 p = d.xz / (y + .16); float n = fb(p * 1.1 + 3.), m = smoothstep(.5, .82, n) * smoothstep(.02, .22, y); vec3 nu = mix(vec3(.62, .67, .75), vec3(1.35, 1.28, 1.18), smoothstep(.95, .55, fb(p * 1.1 + 3. + uSol.xz * .35))); c = mix(c, nu, m * .85);
  c += vec3(40., 34., 26.) * smoothstep(.99965, .9998, s);
  if (uHora.x > 0.) { // fim de tarde: fogo perto do sol, rosa e roxo do outro lado, nuvem acesa por baixo
    float w = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSol.xz)); vec3 t = mix(vec3(.13, .15, .36), mix(vec3(.5, .24, .4), vec3(1.25, .5, .16), w), pow(1. - y, 2.6)); t = mix(t, mix(vec3(.95, .5, .42), vec3(2.3, 1.05, .3), w), pow(1. - y, 9.));
    t += vec3(4.2, 1.7, .5) * (.08 * pow(s, 18.) + .05 * pow(s, 4.)); t = mix(t, mix(vec3(.36, .2, .36), mix(vec3(1.25, .55, .42), vec3(2.4, 1., .35), w), smoothstep(.45, .85, 1. - n + .25)), m * .9); t += vec3(60., 30., 9.) * smoothstep(.9996, .9998, s); c = mix(c, t, uHora.x); }
  if (uHora.y > 0.) { // noite: lua no lugar do sol, estrelas e o clarão da cidade no horizonte
    vec3 t = mix(vec3(.007, .012, .03), vec3(.03, .045, .085), pow(1. - y, 3.)) + vec3(.16, .085, .035) * pow(1. - y, 14.); vec2 q = d.xz / (y + .35) * 46., g = floor(q); float e = h(g); vec2 o = fract(q) - .5 - (vec2(h(g + 7.), h(g + 13.)) - .5) * .7; t += vec3(.8, .9, 1.1) * step(.9, e) * smoothstep(.075, .0, length(o)) * (e - .88) * 9. * smoothstep(.03, .3, y);
    t += vec3(.35, .45, .7) * (.10 * pow(s, 60.) + .05 * pow(s, 8.)); t = mix(t, vec3(.035, .045, .075) + vec3(.22, .27, .4) * pow(s, 6.) + vec3(.05, .03, .015) * pow(1. - y, 5.), m * .8); t += vec3(5., 5.4, 6.) * smoothstep(.99935, .9995, s) * (.75 + .35 * r(d.xz * 160.)); c = mix(c, t, uHora.y); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class Mundo {
  constructor(render, cena, baixa) { this.r = render; this.cena = cena; this.baixa = baixa; this.uni = { uGrude: { value: new T.Matrix4() }, tLuz: { value: null }, tSomb: { value: null }, mSomb: { value: new T.Matrix4() }, uSomb: { value: 0 }, uAmb: { value: new T.Vector3(1, 1, 1) }, uPerto: { value: new T.Vector4(0, 0, 0, 0) }, uLuzes: { value: 0 }, uLamp: { value: Array.from({ length: LAMPADAS }, () => new T.Vector4(0, -99, 0, 1)) }, uLampC: { value: Array.from({ length: LAMPADAS }, () => new T.Vector3()) }, uFocoP: { value: new T.Vector3() }, uFocoD: { value: new T.Vector3(0, 0, 1) }, uFocoC: { value: new T.Vector3() }, uSonda: { value: Array.from({ length: 6 }, () => new T.Vector3(0.3, 0.3, 0.3)) } }; }
  async carrega(passo) {
    const [json, bin, luz] = await Promise.all([passo('dados/mapa.json', 'json'), passo('dados/mapa.bin', 'bin'), passo('dados/luz.webp', 'img')]), J = (this.J = json), D = T.MeshoptDecoder; await D.ready;
    const u8 = new Uint8Array(bin), tira = ([o, n]) => u8.subarray(o, o + n), tl = (this.uni.tLuz.value = new T.Texture(luz)); Object.assign(tl, { flipY: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, colorSpace: T.NoColorSpace, needsUpdate: true });
    const col = u8.slice(J.colisao.em[0], J.colisao.em[0] + J.colisao.em[1]); this.colisao = new Float32Array(col.buffer); this.sondas = tira(J.sondas.em);
    const mats = J.materiais.map((m, i) => this.material(m, i)), G = (this.grupo = new T.Group()); this.mats = mats;
    for (const b of J.blocos) {
      const g = new T.BufferGeometry(), v = (k, s, f) => { const o = new Uint8Array(b.n * s); D.decodeVertexBuffer(o, b.n, s, tira(b.b[k]), f); return o.buffer; }, ix = new Uint8Array(b.i * 4); D.decodeIndexBuffer(ix, b.i, 4, tira(b.b[5]));
      g.setAttribute('position', new T.BufferAttribute(new Uint16Array(v(0, 8)), 4, true)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(v(1, 4)), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(v(2, 8, 'EXPONENTIAL')), 2)); g.setAttribute('uvl', new T.BufferAttribute(new Uint16Array(v(3, 4)), 2, true)); g.setAttribute('luz', new T.BufferAttribute(new Uint8Array(v(4, 4)), 4, true));
      let I = new Uint32Array(ix.buffer); if (b.n < 65535) I = Uint16Array.from(I); g.setIndex(new T.BufferAttribute(I, 1)); const larga = function () { this.array = null; }; for (const k in g.attributes) g.attributes[k].onUpload(larga); g.index.onUpload(larga);
      const t = [0, 1, 2].map((k) => (b.hi[k] - b.lo[k]) / b.t), c = new T.Vector3(t[0] / 2, t[1] / 2, t[2] / 2); g.boundingSphere = new T.Sphere(c, Math.hypot(...t) / 2 + 0.001); g.boundingBox = new T.Box3(new T.Vector3(), new T.Vector3(...t));
      const m = J.materiais[b.m], o = new T.Mesh(g, mats[b.m]); o.position.set(...b.lo); o.scale.setScalar(b.t); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; const vidro = m.modo === 'BLEND' || m.brilho; o.receiveShadow = true; o.castShadow = b.c < 16 && !vidro; if (m.modo === 'BLEND') o.renderOrder = m.nome.startsWith('Telha') ? 3 : m.nome.startsWith('Pintura') ? 1 : 2; G.add(o);
    }
    this.cena.add(G); this.sol(); this.ceu(); this.lampadas(); return this;
  }
  material(m, i) {
    const M = comLuz(new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }), this.uni, false); M.name = m.nome; if (m.dupla || m.modo === 'OPAQUE' || m.nome === 'Telha translúcida') M.side = T.DoubleSide; // opaco também: o avesso tampa os pontinhos das emendas M.shadowSide = T.DoubleSide;
    if (m.modo === 'MASK') M.alphaTest = 0.4; if (m.modo === 'BLEND') Object.assign(M, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (m.brilho) { const c = m.nome.split('#')[1]; M.color.set('#' + c); M.emissive.set('#' + c); M.emissiveIntensity = 9; M.roughness = 0.5; } if (m.nome === 'Telha translúcida') { M.emissive.set('#b8c0a4'); M.emissiveIntensity = 1.6; } return M;
  }
  /** texturas KTX2, as maiores superfícies primeiro; o mapa já aparece antes de todas chegarem */
  async texturas(ktx, passo, lista) {
    const an = Math.min(this.baixa ? 4 : 8, this.r.capabilities.getMaxAnisotropy()), fila = [...lista], pac = new Map(), pega = (k) => (pac.has(k) || pac.set(k, passo(`dados/texturas${k}.bin`, 'bin')), pac.get(k));
    const uma = async () => {
      while (fila.length) {
        const [i, s, k, o, n] = fila.shift(), tx = await ktx((await pega(k)).slice(o, o + n)), M = this.mats[i]; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = an; tx.colorSpace = s === 'cor' ? T.SRGBColorSpace : T.NoColorSpace;
        if (this.baixa && s !== 'cor' && tx.mipmaps.length > 3) { tx.mipmaps.shift(); tx.image = { width: tx.mipmaps[0].width, height: tx.mipmaps[0].height }; } // no celular o relevo usa metade do tamanho
        tx.onUpdate = () => { for (const m of tx.mipmaps) m.data = null; tx.onUpdate = null; }; // já está na placa: solta a cópia da memória
        tx.needsUpdate = true; if (s === 'cor') M.map = tx; else if (s === 'normal') { M.normalMap = tx; M.normalScale.set(1, -1); } else { M.roughnessMap = M.metalnessMap = M.aoMap = tx; M.metalness = 1; } M.needsUpdate = true;
      }
    };
    await Promise.all([uma(), uma(), uma(), uma()]);
  }
  sol() {
    const S = this.J.sol, L = (this.luzSol = new T.DirectionalLight(0xffffff, 1)); L.color.setRGB(3.3, 2.75, 2.05); L.intensity = Math.PI; L.position.set(S[0] * 90, S[1] * 90, S[2] * 90); L.castShadow = true; const c = L.shadow.camera, lado = this.baixa ? 2048 : 4096; L.shadow.mapSize.set(Math.min(lado, this.r.capabilities.maxTextureSize), Math.min(lado, this.r.capabilities.maxTextureSize)); this.cena.add(L, L.target); L.updateMatrixWorld(); L.target.updateMatrixWorld();
    // a sombra cobre só a arena
    const m = new T.Matrix4().lookAt(L.position, new T.Vector3(), new T.Vector3(0, 1, 0)).setPosition(L.position).invert(), b = new T.Box3(), p = new T.Vector3(); for (const x of [-38.4, 38.4]) for (const y of [0, 11]) for (const z of [-31.4, 31.4]) b.expandByPoint(p.set(x, y, z).applyMatrix4(m)); Object.assign(c, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: Math.max(1, -b.max.z - 2), far: -b.min.z + 2 }); c.updateProjectionMatrix(); L.shadow.bias = -0.0003; L.shadow.normalBias = 0.035; L.shadow.radius = 1.4; L.shadow.autoUpdate = false; L.shadow.needsUpdate = true;
  }
  ceu() {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uSol: { value: new T.Vector3(...this.J.sol) }, uHora: { value: new T.Vector2() } }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: CEU }), o = (this.domo = new T.Mesh(new T.SphereGeometry(100, 32, 20), m)); o.frustumCulled = false; o.renderOrder = -5; this.cena.add(o);
  }
  /** lâmpadas do mapa: um brilho em volta de cada uma, que só aparece com pouca luz do dia */
  lampadas() {
    const N = this.J.nos, L = (this.luzesMapa = []); for (const k in N) { const t = /^LUZ_([a-z]+)_/.exec(k)?.[1]; if (t) L.push({ p: new T.Vector3(...N[k].at), ...{ arandela: { c: [15, 8.6, 3.6], a: 9 }, pendente: { c: [22, 14, 7], a: 11 }, fluorescente: { c: [9, 12, 12.5], a: 8 } }[t] }); }
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of [[0, 1], [0.12, 0.55], [0.35, 0.16], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const G = new T.BufferGeometry().setFromPoints(L.map((l) => l.p)); G.setAttribute('color', new T.Float32BufferAttribute(L.flatMap((l) => l.c.map((v) => v / 14)), 3)); this.halos = new T.Points(G, new T.PointsMaterial({ size: 2.6, map: new T.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); this.halos.frustumCulled = false; this.halos.renderOrder = 5; this.halos.visible = false; this.cena.add(this.halos);
  }
  /** a hora do dia vai de onde está até a pedida; de = 1 muda na hora */
  hora(nome, k = 1) {
    const A = HORAS[nome] ?? HORAS.dia, C = (this.clima ??= structuredClone(HORAS.dia)), m = (a, b) => a + (b - a) * k, V = (a, b) => a.map((v, i) => m(v, b[i])); this.corNevoa ??= new T.Color(HORAS.dia.nevoa[0]);
    C.sol = V(C.sol, A.sol); C.amb = V(C.amb, A.amb); C.ceu = V(C.ceu, A.ceu); C.luzes = m(C.luzes, A.luzes); C.abre = m(C.abre, A.abre); this.corNevoa.lerp(new T.Color(A.nevoa[0]), k); C.nevoa = [0, m(C.nevoa[1], A.nevoa[1]), m(C.nevoa[2], A.nevoa[2])];
    this.luzSol.color.setRGB(...C.sol); this.uni.uAmb.value.set(...C.amb); this.uni.uLuzes.value = C.luzes < 0.004 ? 0 : C.luzes; this.domo.material.uniforms.uHora.value.set(...C.ceu); const f = this.cena.fog; f.color.copy(this.corNevoa); f.near = C.nevoa[1]; f.far = C.nevoa[2]; this.halos.visible = C.luzes > 0.004; this.halos.material.opacity = Math.min(1, C.luzes);
  }
  /** as lâmpadas que mais iluminam em volta de um ponto; extras: luzes que a cena quer sempre acesas */
  acende(p, extras = []) {
    if (!this.uni.uLuzes.value) return; const L = [...extras, ...this.luzesMapa.map((l) => ({ l, d: l.p.distanceTo(p) })).sort((a, b) => a.d - b.d).slice(0, LAMPADAS + 1)], ult = L.length > LAMPADAS ? L[LAMPADAS].d : 1e9;
    for (let i = 0; i < LAMPADAS; i++) { const q = L[i], l = q?.l ?? q, k = q?.l ? Math.min(1, Math.max(0, (ult - q.d) / 1.5)) : 1; if (!l) { this.uni.uLampC.value[i].set(0, 0, 0); continue; } this.uni.uLamp.value[i].set(l.p.x, l.p.y, l.p.z, 1 / (l.a * l.a)); this.uni.uLampC.value[i].set(...l.c).multiplyScalar(k * this.uni.uLuzes.value * Math.PI * 0.32); }
  }
  /** reflexo: a própria arena vista do meio */
  reflexo() { const p = new T.PMREMGenerator(this.r), e = this.cena.environment; this.cena.environment = null; const t = p.fromScene(this.cena, 0, 0.1, 400, { size: 256, position: new T.Vector3(4.5, 2.4, 1) }); e?.dispose(); this.cena.environment = t.texture; p.dispose(); }
  /** luz ambiente num ponto, dos seis lados, misturando as sondas vizinhas que não estão dentro de parede */
  sonda(p, sai) {
    const S = this.J.sondas, B = this.sondas, k = p.y < 2.35 ? 0 : 1, fx = p.x - S.x0, fz = p.z - S.z0, x0 = Math.floor(fx), z0 = Math.floor(fz); let w = 0; for (const v of sai) v.set(0, 0, 0);
    for (let d = 0; d < 4; d++) { const x = x0 + (d & 1), z = z0 + (d >> 1); if (x < 0 || z < 0 || x >= S.nx || z >= S.nz) continue; const o = 24 * ((k * S.nz + z) * S.nx + x); if (!B[o + 3] && !B[o + 11]) continue; const q = (d & 1 ? fx - x0 : 1 - fx + x0) * (d >> 1 ? fz - z0 : 1 - fz + z0) + 1e-3; w += q; for (let f = 0; f < 6; f++) { const a = (i) => { const c = (B[o + 4 * f + i] / 255) ** 2; return (c / (1.004 - c)) * q; }; sai[f].x += a(0); sai[f].y += a(1); sai[f].z += a(2); } }
    if (w) for (const v of sai) v.multiplyScalar(1 / w); return w > 0;
  }
}
