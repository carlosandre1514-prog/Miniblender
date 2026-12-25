// O mapa: malha compacta, texturas comprimidas, luz assada, sombra do sol e céu.
import * as T from './lib/tres.js';
const GL_COMUM = /* glsl */ `
vec3 abreLuz(vec3 c) { vec3 q = c * c; return q / (1.004 - q); }
float clareia(vec3 l) { return 1. + 1.1 * exp(-5. * dot(l, vec3(.3, .55, .15))); } // o olho enxerga mais na sombra do que a câmera
uniform sampler2D tSomb; uniform mat4 mSomb; uniform float uSomb; uniform float uNuvem;
varying vec3 vMundo; varying vec3 vNm;
float sombraViva() { // sombra do que se mexe
  if (uSomb < .5) return 1.; vec4 c = mSomb * vec4(vMundo, 1.); vec3 p = c.xyz * .5 + .5; if (p.x < .002 || p.y < .002 || p.x > .998 || p.y > .998 || p.z > 1.) return 1.;
  float s = 0., b = p.z - .0016; const float e = 1. / 1024.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += step(b, texture2D(tSomb, p.xy + vec2(x, y) * e * 1.1).r); return s / 9.; }`;
const mapasLuz = (E, g) => /* glsl */ `
#define GANHO ${g}
#if defined(RE_IndirectDiffuse)
  vec3 nW = inverseTransformDirection(normal, viewMatrix), nG = normalize(vNm) * (gl_FrontFacing ? 1. : -1.); ${E}
  float relevo = clamp(1. + .85 * dot(nW - nG, normalize(vec3(-.3, .75, .42))), .3, 1.8); luzAqui *= clareia(luzAqui); irradiance += luzAqui * relevo * PI * 1.15;
#endif
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
  radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * min(GANHO, dot(luzAqui, vec3(.3, .55, .15)) * GANHO * 1.6);
#endif`;
/** coloca a luz assada (mundo) ou a das sondas (coisas que se mexem) num material do three.js */
export function comLuz(m, uni, vivo) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni); const c = T.ShaderChunk;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; varying vec3 vNm;${vivo ? '' : 'attribute vec4 luz; attribute vec2 uvl; varying vec4 vLuz; varying vec2 vUvl;'}`).replace('#include <project_vertex>', `#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz; vNm = mat3(modelMatrix) * objectNormal;${vivo ? '' : 'vLuz = luz; vUvl = uvl;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GL_COMUM}${vivo ? 'uniform vec3 uSonda[6];' : 'uniform sampler2D tLuz; varying vec4 vLuz; varying vec2 vUvl;'}`)
      .replace('#include <lights_fragment_begin>', c.lights_fragment_begin.replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'directLight.color *= sombraViva();\n directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap'))
      .replace('#include <lights_fragment_maps>', mapasLuz(vivo ? 'vec3 q2 = nW * nW; vec3 luzAqui = q2.x * (nW.x > 0. ? uSonda[0] : uSonda[1]) + q2.y * (nW.y > 0. ? uSonda[2] : uSonda[3]) + q2.z * (nW.z > 0. ? uSonda[4] : uSonda[5]);' : 'vec3 luzAqui = abreLuz(mix(vLuz.rgb, texture2D(tLuz, vUvl).rgb, step(.5, vLuz.a)));', vivo ? '1.9' : '1.2'));
  };
  m.customProgramCacheKey = () => (vivo ? 'vivo' : 'mundo'); return m;
}
const CEU = /* glsl */ `varying vec3 vD; uniform vec3 uSol; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * r(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.), k = pow(1. - y, 3.2), s = max(0., dot(d, uSol)); vec3 c = mix(vec3(.2, .38, .78), vec3(.74, .79, .84), k);
  c += vec3(3.3, 2.75, 2.05) * (.05 * pow(s, 24.) + .025 * pow(s, 5.)); vec2 p = d.xz / (y + .16); float n = fb(p * 1.1 + 3.), m = smoothstep(.5, .82, n) * smoothstep(.02, .22, y); vec3 nu = mix(vec3(.62, .67, .75), vec3(1.35, 1.28, 1.18), smoothstep(.95, .55, fb(p * 1.1 + 3. + uSol.xz * .35))); c = mix(c, nu, m * .85);
  c += vec3(40., 34., 26.) * smoothstep(.99965, .9998, s); gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class Mundo {
  constructor(render, cena, baixa) { this.r = render; this.cena = cena; this.baixa = baixa; this.uni = { tLuz: { value: null }, tSomb: { value: null }, mSomb: { value: new T.Matrix4() }, uSomb: { value: 0 }, uSonda: { value: Array.from({ length: 6 }, () => new T.Vector3(0.3, 0.3, 0.3)) } }; }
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
    this.cena.add(G); this.sol(); this.ceu(); return this;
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
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uSol: { value: new T.Vector3(...this.J.sol) } }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: CEU }), o = (this.domo = new T.Mesh(new T.SphereGeometry(100, 32, 20), m)); o.frustumCulled = false; o.renderOrder = -5; this.cena.add(o);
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
