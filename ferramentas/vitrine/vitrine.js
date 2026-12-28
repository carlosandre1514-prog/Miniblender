// Vitrine: um personagem da Forja em 3D numa página, para girar com o dedo. Quem monta a pasta é o monta.mjs.
import * as T from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { makeEnv } from '../../src/render/env.ts';
import { DET_FAZ, DET_FRAG, DET_U, DET_VERT, DET_VERT_FAZ, figuraDetalhe } from './detalhe.js';

const $ = (q) => document.querySelector(q),
  CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches,
  FOV = 24,
  tela = $('#tela'),
  carga = $('#carga');

/* ---------- arquivos, com o progresso em bytes de verdade ---------- */
const ficha = await (await fetch('dados/ficha.json')).json(),
  total = Object.values(ficha.pesos).reduce((a, b) => a + b, 0),
  mb = (n) => (n / 1048576).toFixed(1).replace('.', ',');
let lido = 0;
const mostra = () => {
  $('#barra').style.transform = `scaleX(${Math.min(1, lido / total)})`;
  $('#conta').textContent = lido < total ? `Carregando ${mb(lido)} de ${mb(total)} MB` : 'Montando o personagem';
};
async function pega(nome) {
  for (let vez = 0; ; vez++) {
    let meu = 0;
    try {
      const r = await fetch('dados/' + nome);
      if (!r.ok) throw new Error(nome + ' ' + r.status);
      const L = [],
        rd = r.body.getReader();
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        L.push(value);
        meu += value.length;
        lido += value.length;
        mostra();
      }
      const u = new Uint8Array(meu);
      let o = 0;
      for (const p of L) {
        u.set(p, o);
        o += p.length;
      }
      return u;
    } catch (e) {
      lido -= meu;
      if (vez > 1) throw e;
    }
  }
}

/* ---------- palco ---------- */
const render = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
render.toneMapping = T.NeutralToneMapping;
render.toneMappingExposure = ficha.exposicao ?? 1.3;
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFShadowMap;
render.shadowMap.autoUpdate = false;
const cena = new T.Scene(),
  cam = new T.PerspectiveCamera(FOV, 1, 0.05, 40),
  prato = new T.Group();
cena.add(prato);

/* luz da Forja: caixas de luz no mapa de reflexo, e a principal também como lâmpada, para fazer sombra */
const luz = makeEnv(ficha.luz ?? 'duelo', { w: 512 });
{
  const H = T.DataUtils.toHalfFloat,
    { w, h, data } = luz,
    px = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w * 4; i++) px[(h - 1 - j) * w * 4 + i] = H(Math.min(6e4, data[j * w * 4 + i]));
  const t = new T.DataTexture(px, w, h, T.RGBAFormat, T.HalfFloatType);
  t.mapping = T.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.wrapS = T.RepeatWrapping;
  t.colorSpace = T.LinearSRGBColorSpace;
  t.needsUpdate = true;
  const pm = new T.PMREMGenerator(render);
  cena.environment = pm.fromEquirectangular(t).texture;
  t.dispose();
  pm.dispose();
}
const lampada = new T.DirectionalLight(0xffffff, 1);
lampada.color.setRGB(...luz.key.color, T.LinearSRGBColorSpace);
lampada.castShadow = true;
lampada.shadow.mapSize.set(2048, 2048);
lampada.shadow.radius = 2.2;
lampada.shadow.bias = -0.0002;
cena.add(lampada, lampada.target);

/* ---------- material: malha arredondada, sombra de contato por ponto e vento ---------- */
const U = {
    uLo: { value: new T.Vector3(...ficha.caixa[0]) },
    uEsc: { value: new T.Vector3(...ficha.caixa[1].map((v, i) => v - ficha.caixa[0][i])) },
    uT: { value: 0 },
    uVento: { value: CALMO ? 0 : 0.03 },
    uSH: { value: Array.from({ length: 9 }, (_, i) => new T.Vector3().fromArray(luz.shRest, 3 * i)) },
    uKey: { value: new T.Vector3(...luz.key.dir) },
  },
  C = T.ShaderChunk,
  troca = (s, a, b) => {
    if (!s.includes(a)) throw new Error('o three mudou: ' + a.slice(0, 50));
    return s.replace(a, b);
  },
  VERT = `attribute vec4 aux; uniform vec3 uLo, uEsc; uniform float uT, uVento; varying float vAO;
vec3 solta( vec3 p ) {
	float f = aux.z * 6.2832;
	vec3 d = vec3( sin( uT * 1.15 + f + p.y * 2.6 ) * 0.6 + sin( uT * 2.3 + f * 1.7 + p.y * 5.0 ) * 0.25, 0.0, sin( uT * 0.9 + f * 1.3 + p.y * 2.2 ) * 0.5 + sin( uT * 1.9 + f * 0.6 + p.x * 4.0 ) * 0.22 );
	d.y = - 0.3 * dot( d.xz, d.xz );
	return p + d * aux.y * uVento;
}`,
  veste = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = troca(sh.vertexShader, '#include <common>', '#include <common>\n' + VERT);
    sh.vertexShader = troca(sh.vertexShader, '#include <begin_vertex>', 'vec3 transformed = solta( position * uEsc + uLo ); vAO = aux.x;');
  },
  pele = (m) => {
    m.onBeforeCompile = (sh) => {
      veste(sh);
      let f = sh.fragmentShader;
      if (ficha.detalhe) {
        DET_U.uDet.value ??= figuraDetalhe(Math.min(4, render.capabilities.getMaxAnisotropy()));
        Object.assign(sh.uniforms, DET_U);
        sh.vertexShader = troca(sh.vertexShader, '#include <common>', '#include <common>\n' + DET_VERT);
        sh.vertexShader = troca(sh.vertexShader, 'vec3 transformed = solta(', DET_VERT_FAZ + ' vec3 transformed = solta(');
        f = troca(f, '#include <common>', '#include <common>\n' + DET_FRAG);
        f = troca(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + DET_FAZ);
      }
      f = troca(
        f,
        '#include <common>',
        `#include <common>
varying float vAO; uniform vec3 uSH[ 9 ], uKey; float gSombra = 1.0;
vec3 shIrr( vec3 n ) { return max( vec3( 0.0 ), uSH[0]*0.886227 + 2.0*0.511664*( uSH[1]*n.y + uSH[2]*n.z + uSH[3]*n.x ) + 2.0*0.429043*( uSH[4]*n.x*n.y + uSH[5]*n.y*n.z + uSH[7]*n.x*n.z ) + uSH[6]*( 0.743125*n.z*n.z - 0.247708 ) + uSH[8]*0.429043*( n.x*n.x - n.y*n.y ) ); }`,
      );
      f = troca(
        f,
        '#include <lights_physical_pars_fragment>',
        troca(
          C.lights_physical_pars_fragment,
          'reflectedLight.directSpecular += irradiance * specularBRDF',
          'reflectedLight.directSpecular += 0.0 * irradiance * specularBRDF',
        ),
      );
      f = troca(
        f,
        '#include <lights_physical_fragment>',
        troca(
          C.lights_physical_fragment,
          'material.roughness = min( material.roughness, 1.0 );',
          '{ vec3 dn = fwidth( normal ); material.roughness = sqrt( sqrt( min( 1.0, pow2( pow2( material.roughness ) ) + min( 0.18, 0.25 * dot( dn, dn ) ) ) ) ); }\n	material.roughness = min( material.roughness, 1.0 );',
        ),
      );
      const s = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap';
      f = troca(
        f,
        '#include <lights_fragment_begin>',
        troca(C.lights_fragment_begin, s, 'gSombra = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap').replace(
          /(gSombra = [^\n]*;)/,
          '$1 directLight.color *= gSombra;',
        ),
      );
      f = troca(
        f,
        '#include <lights_fragment_maps>',
        troca(
          troca(
            C.lights_fragment_maps,
            'irradiance += getIBLIrradiance( geometryNormal );',
            'irradiance += shIrr( transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ) );',
          ),
          'radiance += iblRadiance;',
          `vec3 gR = transformNormalByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
	radiance += iblRadiance * mix( 1.0, gSombra, smoothstep( 0.55, 0.9, dot( gR, uKey ) ) );`,
        ),
      );
      f = troca(
        f,
        '#include <aomap_fragment>',
        troca(C.aomap_fragment, '* aoMapIntensity + 1.0;', '* aoMapIntensity + 1.0; ambientOcclusion *= vAO;'),
      );
      sh.fragmentShader = f;
    };
    return m;
  },
  fundura = new T.MeshDepthMaterial();
fundura.onBeforeCompile = veste;

/* ---------- fundo, chão e partículas de cada tema ---------- */
const RUIDO = `float h2( vec2 p ){ p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vn( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f*f*(3.0-2.0*f); return mix( mix( h2(i), h2(i+vec2(1,0)), f.x ), mix( h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x ), f.y ); }
float fb( vec2 p ){ return 0.5*vn(p) + 0.27*vn(p*2.1+7.0) + 0.15*vn(p*4.3+3.0) + 0.08*vn(p*9.0); }`,
  // luz que a água desenha: três ondas dobradas uma na outra
  AGUA = `float caustica( vec2 p, float t ){ float c = 1.0; vec2 i = p; for( int n = 0; n < 4; n++ ){ float k = t * ( 1.0 - 0.28 * float( n + 1 ) ); i = p + vec2( cos( k - i.x ) + sin( k + i.y ), sin( k - i.y ) + cos( k + i.x ) ); c += 1.0 / length( vec2( p.x / ( sin( i.x + k ) * 160.0 ), p.y / ( cos( i.y + k ) * 160.0 ) ) ); } c = 1.17 - pow( c / 4.0, 1.4 ); return pow( abs( c ), 8.0 ); }`,
  TEMAS = {
    // sol vermelho nascendo na fumaça
    sol: {
      fundo: `vec2 p = ( vP - uS.xy ) / uS.z; float d = length( p );
	float borda = smoothstep( 1.006, 0.994, d + ( fb( p * 9.0 ) - 0.5 ) * 0.016 );
	float nevoa = smoothstep( -1.05, 0.25, p.y + ( fb( p * vec2( 1.5, 2.6 ) ) - 0.5 ) * 0.8 );
	vec3 sol = mix( vec3( 0.24, 0.022, 0.030 ), vec3( 0.46, 0.042, 0.050 ), smoothstep( -0.7, 0.9, p.y ) ) * ( 0.94 + 0.12 * fb( p * vec2( 1.6, 26.0 ) ) );
	vec3 c = mix( vec3( 0.024, 0.018, 0.020 ), vec3( 0.082, 0.026, 0.031 ), exp( - 0.55 * d * d ) );
	c = mix( c, sol, borda * nevoa );`,
      chao: 'vec3 c = vec3( 0.092, 0.080, 0.084 );',
      cor: 'vec3( 1.0, 0.27, 0.10 )',
      sobe: 1,
      grao: 1,
    },
    // fundo do mar: feixes de luz que descem da superfície e azul que fecha embaixo
    mar: {
      fundo: `vec2 p = ( vP - uS.xy ) / uS.z; float d = length( p * vec2( 0.8, 0.62 ) ), t = uT * 0.10;
	vec2 q = p - vec2( 0.35, 3.4 ); float a = atan( q.x, - q.y ), raio = 0.0;
	raio += smoothstep( 0.42, 0.80, vn( vec2( a * 13.0 + t, 1.0 ) ) ) * 0.60 + smoothstep( 0.45, 0.85, vn( vec2( a * 31.0 - t * 1.7, 5.0 ) ) ) * 0.40;
	raio *= smoothstep( 5.4, 1.2, length( q ) ) * smoothstep( 0.62, 0.05, abs( a ) );
	vec3 c = mix( vec3( 0.004, 0.012, 0.028 ), vec3( 0.012, 0.062, 0.115 ), exp( - 0.70 * d * d ) );
	c += vec3( 0.010, 0.060, 0.095 ) * smoothstep( -0.6, 2.4, p.y + 0.5 * fb( p * 1.4 + vec2( t, 0.0 ) ) ) + vec3( 0.045, 0.165, 0.230 ) * raio * 0.55;
	c *= 0.90 + 0.22 * fb( p * vec2( 1.2, 2.4 ) - vec2( 0.0, t * 0.7 ) );`,
      chao: 'vec3 c = vec3( 0.030, 0.062, 0.092 ) + vec3( 0.05, 0.15, 0.20 ) * caustica( vP.xz * 4.4 + 3.0, uT * 0.55 + 7.0 );',
      cor: 'vec3( 0.42, 0.78, 1.0 ) * 0.55',
      sobe: 1.5,
      grao: 0.8,
    },
  },
  tema = TEMAS[ficha.tema ?? 'sol'];
const fundo = new T.Mesh(
  new T.PlaneGeometry(40, 24),
  new T.ShaderMaterial({
    depthWrite: false,
    toneMapped: false,
    uniforms: { uS: { value: new T.Vector3(0, 0, 1) }, uT: U.uT },
    vertexShader:
      'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec2 vP; uniform vec3 uS; uniform float uT;
${RUIDO}
void main(){
	${tema.fundo}
	c += ( h2( gl_FragCoord.xy ) - 0.5 ) / 200.0;
	gl_FragColor = vec4( c, 1.0 );
}`,
  }),
);
fundo.position.set(0, 1, -4.2);
fundo.renderOrder = -2;
cena.add(fundo);

const chao = new T.Mesh(
    new T.CircleGeometry(3.4, 72).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: { tC: { value: null }, uL: { value: ficha.chao.metros }, uT: U.uT },
      vertexShader:
        'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vP; uniform sampler2D tC; uniform float uL, uT;
${ficha.tema === 'mar' ? AGUA : ''}
void main(){
	${tema.chao}
	float r = length( vP.xz ), a = smoothstep( 3.3, 0.5, r );
	vec2 q = vP.xz / uL + 0.5; float o = mix( 1.0, texture2D( tC, q ).r, smoothstep( 0.5, 0.42, max( abs( q.x - 0.5 ), abs( q.y - 0.5 ) ) ) );
	gl_FragColor = vec4( c * ( 0.35 + 0.9 * exp( - r * r * 0.9 ) ) * o * o, a );
}`,
    }),
  ),
  sombra = new T.Mesh(new T.CircleGeometry(3.2, 48).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.55 }));
chao.renderOrder = -1;
sombra.position.y = 0.0012;
sombra.receiveShadow = true;
prato.add(chao);
cena.add(sombra);

/* fagulhas no sol, bolhas no mar */
const NF = 46,
  brasa = new T.Points(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.BufferAttribute(
        Float32Array.from({ length: NF * 3 }, (_, i) => ((i * 0.754877666 + 0.13) * (1 + (i % 3) * 0.31)) % 1),
        3,
      ),
    ),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: T.AdditiveBlending,
      uniforms: { uT: U.uT, uPx: { value: 1 } },
      vertexShader: `uniform float uT, uPx; varying float vB; void main(){ vec3 s = position; float t = fract( s.y + uT * ( 0.012 + 0.02 * s.z ) * ${tema.sobe.toFixed(2)} );
	vec3 p = vec3( ( s.x - 0.5 ) * 3.4 + 0.16 * sin( uT * 0.5 + s.z * 40.0 + t * 7.0 ), t * 2.9 - 0.1, ( s.z - 0.72 ) * 3.0 );
	vec4 q = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * q; vB = smoothstep( 0.0, 0.12, t ) * smoothstep( 1.0, 0.6, t ) * ( 0.55 + 0.45 * sin( uT * ( 1.0 + 2.0 * s.x ) + s.y * 30.0 ) );
	gl_PointSize = ${tema.grao.toFixed(2)} * uPx * ( 0.006 + 0.010 * fract( s.x * 7.0 ) ) / - q.z; }`,
      fragmentShader: `varying float vB; void main(){ float d = length( gl_PointCoord - 0.5 ) * 2.0; gl_FragColor = vec4( ${tema.cor} * vB * smoothstep( 1.0, 0.1, d ) * 0.9, 1.0 ); }`,
    }),
  );
brasa.frustumCulled = false;
cena.add(brasa);

/* ---------- câmera: o personagem gira num prato e a luz fica parada, como num estúdio ---------- */
const VISTAS = ficha.vistas,
  eu = { az: 0, el: 0, zoom: 1, alvo: new T.Vector3(), alto: 2, largo: 1 },
  vai = { az: 0, el: 0, zoom: 1, alvo: new T.Vector3(), alto: 2, largo: 1 },
  perto = (a, b) => a + 360 * Math.round((b - a) / 360);
let giro = !CALMO,
  impulso = 0,
  W = 1,
  HH = 1,
  livre = { topo: 0, base: 0 },
  sujo = 3;
function vista(k, ja) {
  const v = VISTAS[k];
  vai.az = perto(v.az, eu.az);
  vai.el = v.el;
  vai.alvo.set(...v.alvo);
  vai.alto = v.alto;
  vai.largo = v.largo;
  vai.zoom = 1;
  impulso = 0;
  if (ja) Object.assign(eu, vai, { alvo: vai.alvo.clone() });
  document.querySelectorAll('#vistas button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === k));
  sujo = 3;
}
const v3 = new T.Vector3(),
  Y = new T.Vector3(0, 1, 0);
let sR = 0;
function enquadra() {
  const f = 2 * Math.tan((FOV * Math.PI) / 360),
    util = (HH - livre.topo - livre.base) / HH,
    d = Math.max(eu.alto / (f * util), (eu.largo * HH) / (f * W)) / eu.zoom,
    e = (eu.el * Math.PI) / 180;
  prato.rotation.y = (-eu.az * Math.PI) / 180;
  v3.copy(eu.alvo).applyAxisAngle(Y, prato.rotation.y);
  cam.position.set(v3.x, Math.max(0.04, v3.y + d * Math.sin(e)), v3.z + d * Math.cos(e));
  cam.lookAt(v3);
  cam.near = Math.max(0.02, d - 2.2);
  cam.far = d + 16;
  cam.setViewOffset(W, HH, 0, (livre.base - livre.topo) / 2, W, HH);
  // a sombra acompanha o que está na tela: de perto fica mais nítida
  const R = Math.min(1.3, Math.max(0.34, d * f * 0.62 * Math.max(1, W / HH)));
  if (Math.abs(R - sR) > 0.04 * R) {
    sR = R;
    const c = lampada.shadow.camera;
    c.left = c.bottom = -R;
    c.right = c.top = R;
    c.near = 0.1;
    c.far = 7;
    c.updateProjectionMatrix();
    lampada.shadow.normalBias = ((2 * R) / 2048) * 2.2;
  }
  if (R > 1.2) v3.set(0, 1.08, 0);
  lampada.target.position.copy(v3);
  lampada.position.copy(v3).addScaledVector(U.uKey.value, 3.4);
}
const solto = () => document.querySelectorAll('#vistas button').forEach((b) => b.setAttribute('aria-pressed', 'false'));

/* dedos, mouse e teclado */
const dedos = new Map();
let pinca = null;
tela.addEventListener('pointerdown', (e) => {
  tela.setPointerCapture(e.pointerId);
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  impulso = 0;
  pinca = null;
  $('#dica').classList.add('some');
});
tela.addEventListener('pointermove', (e) => {
  const a = dedos.get(e.pointerId);
  if (!a) return;
  const dx = e.clientX - a[0],
    dy = e.clientY - a[1];
  a[0] = e.clientX;
  a[1] = e.clientY;
  if (dedos.size === 1) {
    const k = 0.42 / Math.sqrt(Math.max(1, vai.zoom * (2.2 / vai.alto) * 0.6));
    vai.az -= dx * k;
    eu.az -= dx * k * 0.6;
    vai.el = Math.max(-14, Math.min(58, vai.el + dy * k * 0.6));
    impulso = -dx * k;
  } else {
    const [p, q] = [...dedos.values()],
      d = Math.hypot(p[0] - q[0], p[1] - q[1]),
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (pinca) {
      amplia(d / pinca.d);
      const g = vai.alto / vai.zoom / (HH * 0.7);
      v3.set(-(m[0] - pinca.m[0]) * g, (m[1] - pinca.m[1]) * g, 0).applyAxisAngle(Y, (vai.az * Math.PI) / 180);
      vai.alvo.add(v3);
      vai.alvo.set(
        Math.max(-0.7, Math.min(0.7, vai.alvo.x)),
        Math.max(0.05, Math.min(2.1, vai.alvo.y)),
        Math.max(-0.5, Math.min(0.5, vai.alvo.z)),
      );
    }
    pinca = { d, m };
  }
  solto();
  sujo = 3;
});
function amplia(k) {
  const z = vai.alto / vai.zoom / k;
  if (z > 0.16 && z < 3.4) vai.zoom *= k;
  sujo = 3;
}
const larga = (e) => {
  dedos.delete(e.pointerId);
  pinca = null;
};
tela.addEventListener('pointerup', larga);
tela.addEventListener('pointercancel', larga);
tela.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    amplia(Math.exp(-e.deltaY * 0.0012));
    solto();
  },
  { passive: false },
);
tela.addEventListener('keydown', (e) => {
  const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key];
  if (k) {
    vai.az += k[0];
    vai.el = Math.max(-14, Math.min(58, vai.el + k[1]));
  } else if (e.key === '+' || e.key === '=') amplia(1.15);
  else if (e.key === '-') amplia(1 / 1.15);
  else return;
  e.preventDefault();
  solto();
  sujo = 3;
});

/* ---------- monta o personagem ---------- */
const partes = {};
async function monta() {
  const nomes = Object.keys(ficha.pesos),
    ktx = new KTX2Loader().setTranscoderPath('lib/').setWorkerLimit(2).detectSupport(render),
    arq = Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await pega(n)])));
  await MeshoptDecoder.ready;
  const aniso = Math.min(4, render.capabilities.getMaxAnisotropy()),
    textura = (n, cor) =>
      new Promise((ok, no) => {
        const u = arq[n];
        ktx.parse(
          u.buffer,
          (t) => {
            t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace;
            t.anisotropy = aniso;
            ok(t);
          },
          no,
        );
      });
  const bin = arq['malha.bin'];
  await Promise.all(
    ficha.partes.map(async (p) => {
      const [cor, orm, normal, brilho] = await Promise.all([
          textura(p.nome + '_cor.ktx2', true),
          textura(p.nome + '_orm.ktx2'),
          textura(p.nome + '_normal.ktx2'),
          p.luz ? textura(p.nome + '_luz.ktx2', true) : null,
        ]),
        n = p.vertices,
        cru = new Uint8Array(n * 32),
        idx = new Uint8Array((p.indices + p.leve) * 4);
      MeshoptDecoder.decodeVertexBuffer(cru, n, 32, bin.subarray(p.v[0], p.v[0] + p.v[1]));
      MeshoptDecoder.decodeIndexBuffer(idx.subarray(0, p.indices * 4), p.indices, 4, bin.subarray(p.i[0], p.i[0] + p.i[1]));
      MeshoptDecoder.decodeIndexBuffer(idx.subarray(p.indices * 4), p.leve, 4, bin.subarray(p.s[0], p.s[0] + p.s[1]));
      const g = new T.BufferGeometry(),
        fatia = (F, de, w) => {
          const o = new F(n * w),
            s = new F(cru.buffer),
            passo = 32 / F.BYTES_PER_ELEMENT,
            q = de / F.BYTES_PER_ELEMENT;
          for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) o[i * w + c] = s[i * passo + q + c];
          return new T.BufferAttribute(o, w, true);
        };
      g.setAttribute('position', fatia(Uint16Array, 0, 4));
      g.setAttribute('normal', fatia(Int16Array, 8, 4));
      g.setAttribute('tangent', fatia(Int16Array, 16, 4));
      g.setAttribute('uv', fatia(Uint16Array, 24, 2));
      g.setAttribute('aux', fatia(Uint8Array, 28, 4));
      g.setIndex(new T.BufferAttribute(new Uint32Array(idx.buffer), 1));
      g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.05, 0), 1.5);
      g.setDrawRange(0, p.indices);
      const m = pele(
          new T.MeshStandardMaterial({
            map: cor,
            normalMap: normal,
            roughnessMap: orm,
            metalnessMap: orm,
            aoMap: orm,
            roughness: 1,
            metalness: 1,
            ...(brilho && { emissiveMap: brilho, emissive: 0xffffff, emissiveIntensity: p.brilho }),
          }),
        ),
        o = new T.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      o.customDepthMaterial = fundura;
      // na sombra vai a malha leve, guardada no fim da mesma lista
      o.onBeforeShadow = () => g.setDrawRange(p.indices, p.leve);
      o.onAfterShadow = () => g.setDrawRange(0, p.indices);
      partes[p.nome] = o;
      prato.add(o);
    }),
  );
  const c = new T.DataTexture(arq['chao.bin'], ficha.chao.lado, ficha.chao.lado, T.RedFormat, T.UnsignedByteType);
  c.minFilter = c.magFilter = T.LinearFilter;
  c.needsUpdate = true;
  chao.material.uniforms.tC.value = c;
  ktx.dispose();
}

/* ---------- laço: mede o tempo e ajusta a nitidez ao aparelho ---------- */
let dpr = Math.min(2, devicePixelRatio || 1);
function medida() {
  W = innerWidth;
  HH = innerHeight;
  const t = $('header').getBoundingClientRect(),
    b = $('footer').getBoundingClientRect(),
    baixo = W > HH && W > 900;
  livre = baixo ? { topo: 24, base: 24 } : { topo: t.bottom + 4, base: HH - b.top + 8 };
  cam.aspect = W / HH;
  render.setPixelRatio(dpr);
  render.setSize(W, HH, false);
  // o sol cabe na tela na vista de corpo inteiro, atrás da cabeça e dos ombros
  {
    const v = Object.values(VISTAS)[0],
      util = (HH - livre.topo - livre.base) / HH,
      f = 2 * Math.tan((FOV * Math.PI) / 360),
      d = Math.max(v.alto / (f * util), (v.largo * HH) / (f * W)),
      m = ((d - fundo.position.z) * f) / HH;
    fundo.material.uniforms.uS.value.set(
      0,
      (1.56 - v.alvo[1]) * (1 - fundo.position.z / d) + v.alvo[1] - fundo.position.y,
      m * Math.min(0.43 * W, 0.3 * HH),
    );
  }
  brasa.material.uniforms.uPx.value = (HH * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
  sujo = 3;
}
addEventListener('resize', medida);
let antes = 0,
  soma = 0,
  conta = 0,
  quadro = 0;
function passo(t) {
  requestAnimationFrame(passo);
  const dt = Math.min(0.1, (t - antes) / 1000 || 0.016);
  antes = t;
  if (document.hidden) return;
  if (++conta > 8) soma += dt;
  if (conta === 48) {
    const m = soma / 40;
    if (m > 0.034 && dpr > 1) {
      dpr = Math.max(1, dpr * (m > 0.055 ? 0.65 : 0.8));
      medida();
    }
    conta = soma = 0;
  }
  if (dedos.size === 0) {
    if (Math.abs(impulso) > 0.02) {
      vai.az += impulso * 0.9;
      impulso *= Math.exp(-dt * 4.2);
    } else if (giro) vai.az += dt * 14;
  }
  const k = 1 - Math.exp(-dt * 9),
    a0 = eu.az;
  for (const q of ['az', 'el', 'zoom', 'alto', 'largo']) eu[q] += (vai[q] - eu[q]) * k;
  eu.alvo.lerp(vai.alvo, k);
  if (!CALMO) U.uT.value += dt;
  const mexe = Math.abs(eu.az - a0) > 0.002 || sujo > 0;
  if (CALMO && !mexe && Math.abs(vai.zoom - eu.zoom) < 1e-4) return;
  if (sujo > 0) sujo--;
  enquadra();
  if (mexe || ++quadro % 3 === 0) render.shadowMap.needsUpdate = true;
  render.render(cena, cam);
}

/* ---------- botões ---------- */
$('#vistas').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $('#dica').classList.add('some');
  giro = false;
  $('#girar').setAttribute('aria-pressed', 'false');
  vista(b.dataset.v);
});
$('#girar').addEventListener('click', (e) => {
  giro = !giro;
  e.currentTarget.setAttribute('aria-pressed', giro);
});
$('#peca')?.addEventListener('click', (e) => {
  const o = partes[ficha.botao?.parte];
  if (!o) return;
  o.visible = !o.visible;
  e.currentTarget.setAttribute('aria-pressed', o.visible);
  sujo = 3;
});
tela.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  $('#conta').textContent = 'O celular fechou o 3D. Toque para abrir de novo.';
  carga.hidden = false;
  carga.onclick = () => location.reload();
});

$('#girar').setAttribute('aria-pressed', giro);
mostra();
try {
  await monta();
  medida();
  vista(new URLSearchParams(location.search).get('v') ?? Object.keys(VISTAS)[0], true);
  if (!CALMO) eu.az -= 70;
  enquadra();
  await render.compileAsync(cena, cam);
  document.body.classList.add('pronto');
  setTimeout(() => (carga.hidden = true), 700);
  requestAnimationFrame(passo);
  window.vitrine = {
    eu,
    vai,
    partes,
    render,
    cena,
    cam,
    para: () => ((giro = false), (U.uVento.value = 0)),
    get dpr() {
      return dpr;
    },
  };
} catch (e) {
  console.error(e);
  $('#conta').textContent = 'Não deu para carregar o personagem. Confira a internet e toque para tentar de novo.';
  carga.onclick = () => location.reload();
}
