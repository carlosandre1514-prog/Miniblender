import * as THREE from 'three';
import type { V3 } from '../kernel/math.ts';
import { makeEnv, type EnvData } from './env.ts';
import { HEAD, VIS, shared, type Shared } from './surface.ts';
import { TONE_GLSL, untone, type Look } from './tone.ts';

export interface EnvState {
  id: string;
  turn: number;
  power: number;
  look: Look;
  exposure: number;
  bloom: number;
  vignette: number;
  /** cores próprias de fundo [alto, horizonte, chão] */ bg?: string | [string, string, string] | null;
  floor: boolean;
  grid: boolean;
  /** reflexo do chão 0..1 */ gloss: number;
}
export const ENV0: EnvState = {
  id: 'estudio',
  turn: 0,
  power: 1,
  look: 'filme',
  exposure: 1,
  bloom: 0.05,
  vignette: 0.18,
  bg: null,
  floor: true,
  grid: false,
  gloss: 0,
};
export type Mode = 'final' | 'argila' | 'malha' | 'normais' | 'cor' | 'rugosidade' | 'metal' | 'oclusao' | 'uv' | 'grupos';
/** modos com luz e sombra; os outros mostram um canal puro */
export const lit = (m: Mode) => m === 'final' || m === 'argila' || m === 'malha';

const FS =
  'precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }';
const raw = (frag: string, uniforms: Record<string, THREE.IUniform>, o: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FS,
    fragmentShader: 'precision highp float; precision highp int; precision highp sampler2D; in vec2 vUv; out vec4 o;\n' + frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
    ...o,
  });
const BG = /* glsl */ `uniform vec3 uBg0; uniform vec3 uBg1; uniform vec3 uBg2; vec3 bgColor(vec3 d){ d=normalize(d); return d.y>=0.0?mix(uBg1,uBg0,smoothstep(0.0,0.62,d.y)):mix(uBg1,uBg2,smoothstep(0.0,0.42,-d.y)); }`;

/** Soma de quadros em ponto flutuante. */
export class Accum {
  a: THREE.WebGLRenderTarget;
  b: THREE.WebGLRenderTarget;
  frame: THREE.WebGLRenderTarget;
  n = 0;
  w: number;
  h: number;
  constructor(w: number, h: number, float: boolean) {
    this.w = w;
    this.h = h;
    const o = {
      type: float ? THREE.FloatType : THREE.HalfFloatType,
      depthBuffer: false,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    } as const;
    this.a = new THREE.WebGLRenderTarget(w, h, o);
    this.b = new THREE.WebGLRenderTarget(w, h, o);
    this.frame = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
  }
  dispose() {
    this.a.dispose();
    this.b.dispose();
    this.frame.dispose();
  }
}

export class Stage {
  r: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  root = new THREE.Group();
  U: Shared = shared();
  lights: THREE.DirectionalLight[] = [];
  env!: EnvData;
  es: EnvState = { ...ENV0 };
  K: number;
  center = new THREE.Vector3();
  radius = 1;
  floorY = 0;
  bounds = new THREE.Box3();
  mode: Mode = 'final';
  /** efeitos da cena: só aparecem no modo final */ fx: {
    group: THREE.Group;
    prepare: (c: THREE.Camera, n: number, h: number) => void;
    hide: () => void;
  } | null = null;
  /** objetos de vidro: projetam sombra só em parte dos quadros */ thin: THREE.Object3D[] = [];
  private pm: THREE.PMREMGenerator;
  private quad: THREE.Mesh;
  private qs = new THREE.Scene();
  private qc = new THREE.OrthographicCamera();
  private bgU: Record<string, THREE.IUniform>;
  private back: THREE.Mesh;
  floor: THREE.Mesh;
  private pmTex: THREE.Texture | null = null;
  private float: boolean;
  private blooms = new Map<string, THREE.WebGLRenderTarget[]>();
  private add: THREE.RawShaderMaterial;
  private comp: THREE.RawShaderMaterial;
  private down: THREE.RawShaderMaterial;
  private upm: THREE.RawShaderMaterial;
  private maskMat: THREE.Material;
  private envKey = '';
  private modeMats = new Map<string, THREE.Material>();
  constructor(r: THREE.WebGLRenderer, o: { lights?: number; shadow?: number } = {}) {
    this.r = r;
    this.K = o.lights ?? 4;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.BasicShadowMap;
    r.shadowMap.autoUpdate = false;
    this.float = r.extensions.has('EXT_color_buffer_float');
    r.extensions.has('OES_texture_float_linear');
    this.pm = new THREE.PMREMGenerator(r);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(g);
    this.quad.frustumCulled = false;
    this.qs.add(this.quad);
    this.qs.matrixWorldAutoUpdate = false;
    for (let i = 0; i < this.K; i++) {
      const l = new THREE.DirectionalLight(0xffffff, 1);
      l.castShadow = true;
      l.shadow.mapSize.set(o.shadow ?? 2048, o.shadow ?? 2048);
      l.shadow.autoUpdate = true;
      this.lights.push(l);
      this.scene.add(l, l.target);
    }
    this.bgU = { uBg0: { value: new THREE.Vector3() }, uBg1: { value: new THREE.Vector3() }, uBg2: { value: new THREE.Vector3() } };
    this.back = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: this.bgU,
        vertexShader:
          'varying vec3 vD; void main(){ gl_Position=vec4(position.xy,1.0,1.0); bool per=projectionMatrix[2][3]<-0.5; vec4 q=inverse(projectionMatrix)*vec4(position.xy,1.0,1.0); vD=transpose(mat3(viewMatrix))*(per?q.xyz/q.w:vec3(0.0,0.0,-1.0)); }',
        fragmentShader: `varying vec3 vD; ${BG} void main(){ gl_FragColor=vec4(bgColor(vD),0.0); }`,
      }),
    );
    this.back.frustumCulled = false;
    this.back.renderOrder = -1e6;
    this.scene.add(this.back);
    const fu = THREE.UniformsUtils.merge([
      THREE.UniformsLib.lights,
      {
        uUp: { value: new THREE.Vector3(1, 1, 1) },
        uR: { value: 10 },
        uC: { value: new THREE.Vector3() },
        uGrid: { value: 0 },
        uCell: { value: 0.1 },
        uAlpha: { value: 0 },
      },
    ]);
    Object.assign(fu, this.bgU, this.U);
    this.floor = new THREE.Mesh(
      new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        lights: true,
        uniforms: fu,
        transparent: false,
        vertexShader:
          `#include <common>\n#include <shadowmap_pars_vertex>\nvarying vec3 vW; void main(){ #include <beginnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>\n#include <worldpos_vertex>\n#include <shadowmap_vertex>\n vW=worldPosition.xyz; }`.replace(
            '{ #',
            '{\n#',
          ),
        fragmentShader: `#include <common>\n#include <packing>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\nvarying vec3 vW; uniform vec3 uUp; uniform float uR; uniform vec3 uC; uniform float uGrid; uniform float uCell; uniform float uAlpha; ${BG}\n${HEAD}\n${VIS}
float line(vec2 p, float w){ vec2 f=fwidth(p), g=abs(fract(p-0.5)-0.5)/max(f,vec2(1e-6)); return (1.0-min(min(g.x,g.y)/w,1.0))*smoothstep(0.5,0.12,max(f.x,f.y)); }
void main(){ bool per=!isOrthographic; vec3 d=per?vW-cameraPosition:-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); vec3 E=uProbe*shIrr(vec3(0,1,0)); vec3 L; float v;
#if NUM_DIR_LIGHTS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
 L=transpose(mat3(viewMatrix))*directionalLights[ i ].direction; v=1.0;
 #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
 v=dirVis( directionalShadowMap[ i ], directionalLightShadows[ i ].shadowMapSize, directionalLightShadows[ i ].shadowBias, vDirectionalShadowCoord[ i ], vec3( 0.0, 1.0, 0.0 ), directionalShadowMatrix[ i ], uGap[ i ], UNROLLED_LOOP_INDEX );
 #endif
 E+=directionalLights[ i ].color*max(L.y,0.0)*mix(uBounce*0.8*uAccum,1.0,v);
}
#pragma unroll_loop_end
#endif
 for(int i=0;i<uFxN;i++){ vec3 l=uFxP[i].xyz-vW; float q=dot(l,l); E+=uFxC[i]*max(l.y,0.0)/sqrt(max(q,1e-12))/(q+uFxP[i].w); }
 float r=length(vW.xz-uC.xz)/uR, k=smoothstep(1.0,0.45,r); vec3 q=mix(vec3(1.0),E/max(uUp,vec3(1e-4)),k); vec3 c=bgColor(d)*q;
 if(uGrid>0.0){ float a=max(line(vW.xz/uCell,1.0)*0.35,line(vW.xz/(uCell*10.0),1.2)); float lum=dot(c,vec3(0.3,0.6,0.1)); vec3 gc=lum>0.25?c*0.62:c*1.6+0.05; float ax=1.0-min(abs(vW.z)/max(fwidth(vW.z),1e-6)/1.4,1.0), az=1.0-min(abs(vW.x)/max(fwidth(vW.x),1e-6)/1.4,1.0); c=mix(c,gc,a*uGrid*k); c=mix(c,vec3(0.75,0.16,0.10),ax*uGrid*k*0.8); c=mix(c,vec3(0.10,0.28,0.80),az*uGrid*k*0.8); }
 gl_FragColor=vec4(c,mix(0.0,1.0-dot(q,vec3(0.3333)),uAlpha)); }`,
      }),
    );
    this.floor.receiveShadow = true;
    this.floor.renderOrder = -1e5;
    this.scene.add(this.floor, this.root);
    this.add = raw(
      'uniform sampler2D tA; uniform sampler2D tB; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 f=texelFetch(tB,p,0); if(!(f.r<1e6&&f.g<1e6&&f.b<1e6)) f=vec4(0); f.rgb=min(f.rgb,vec3(48.0)); o=texelFetch(tA,p,0)+f; }',
      { tA: { value: null }, tB: { value: null } },
    );
    this.down = raw(
      'uniform sampler2D tA; uniform vec2 uT; uniform float uK; void main(){ vec3 c=texture(tA,vUv).rgb*4.0+texture(tA,vUv+uT*vec2(1,1)).rgb+texture(tA,vUv+uT*vec2(-1,1)).rgb+texture(tA,vUv+uT*vec2(1,-1)).rgb+texture(tA,vUv+uT*vec2(-1,-1)).rgb; c=c/8.0*uK; float m=max(c.r,max(c.g,c.b)); c/=1.0+m*0.02; o=vec4(c,1); }',
      { tA: { value: null }, uT: { value: new THREE.Vector2() }, uK: { value: 1 } },
    );
    this.upm = raw(
      'uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uT; void main(){ vec3 c=vec3(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=texture(tA,vUv+uT*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(texture(tB,vUv).rgb*0.5+c/16.0*0.5*1.15,1); }',
      { tA: { value: null }, tB: { value: null }, uT: { value: new THREE.Vector2() } },
    );
    this.comp = raw(
      `uniform sampler2D tS; uniform sampler2D tI; uniform float uMix; uniform float uN; uniform sampler2D tB; uniform float uBloom; uniform float uExp; uniform int uTone; uniform sampler2D tM; uniform float uMask; uniform vec3 uSel; uniform vec2 uLine; uniform float uVig; uniform vec2 uPx; uniform float uAlpha; uniform float uRaw; ${TONE_GLSL}
      float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec4 s=texture(tS,vUv)/uN; if(uMix<1.0) s=mix(texture(tI,vUv),s,uMix); vec3 c=s.rgb; if(uRaw<0.5){ if(uBloom>0.0) c=mix(c,texture(tB,vUv).rgb,uBloom); vec2 q=vUv-0.5; c*=uExp*(1.0-uVig*smoothstep(0.18,0.85,dot(q,q)*2.0)); c=tone(c,uTone); } c=toSRGB(c)+(rnd(gl_FragCoord.xy)-0.5)/255.0;
      if(uMask>0.0){ float m=texture(tM,vUv).r, e=0.0; for(int i=0;i<12;i++){ float a=float(i)*0.5235988; e=max(e,abs(texture(tM,vUv+vec2(cos(a),sin(a))*uLine).r-m)); } c=mix(c,uSel,e*uMask); }
      o=uAlpha>0.5?vec4(c,clamp(s.a,0.0,1.0)):vec4(c,1.0); }`,
      {
        tS: { value: null },
        tI: { value: null },
        uMix: { value: 1 },
        uN: { value: 1 },
        tB: { value: null },
        uBloom: { value: 0 },
        uExp: { value: 1 },
        uTone: { value: 1 },
        tM: { value: null },
        uMask: { value: 0 },
        uSel: { value: new THREE.Vector3(0.98, 0.55, 0.32) },
        uLine: { value: new THREE.Vector2() },
        uVig: { value: 0 },
        uPx: { value: new THREE.Vector2() },
        uAlpha: { value: 0 },
        uRaw: { value: 0 },
      },
    );
    this.maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.setEnv({});
  }
  /** cor exata do fundo depois da curva de tom */
  private hdr(hex: string): THREE.Vector3 {
    const c = new THREE.Color(hex),
      v = untone([c.r, c.g, c.b], this.es.look),
      e = this.es.exposure;
    return new THREE.Vector3(v[0] / e, v[1] / e, v[2] / e);
  }
  setEnv(s: Partial<EnvState>) {
    Object.assign(this.es, s);
    const e = this.es,
      k = `${e.id}|${e.turn}|${e.power}`;
    if (k !== this.envKey) {
      const old = this.envs.get(k);
      this.envKey = k;
      if (old) {
        this.env = old.env;
        this.pmTex = old.tex;
      } else this.cookEnv(k);
      this.scene.environment = this.pmTex;
      for (let i = 0; i < 9; i++) this.U.uSH.value[i].fromArray(this.env.shRest, 3 * i);
      (this.floor.material as THREE.ShaderMaterial).uniforms.uUp.value.fromArray(this.env.up);
    }
    const b = e.bg ?? this.env.bg,
      c = typeof b === 'string' ? [b, b, b] : b;
    for (let i = 0; i < 3; i++) this.bgU['uBg' + i].value.copy(this.hdr(c[i]));
    this.floor.visible = e.floor;
    (this.floor.material as THREE.ShaderMaterial).uniforms.uGrid.value = e.grid ? 1 : 0;
  }
  /** os últimos ambientes usados: ir e voltar entre as áreas de trabalho não calcula a luz de novo */
  private envs = new Map<string, { env: EnvData; tex: THREE.Texture }>();
  /** a placa perdeu as texturas */
  forget() {
    this.envs.clear();
    this.envKey = '';
  }
  private cookEnv(k: string) {
    const e = this.es;
    this.env = makeEnv(e.id, { turn: e.turn, power: e.power });
    const half = new Uint16Array(this.env.data.length),
      H = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < half.length; i++) half[i] = H(Math.min(6e4, this.env.data[i]));
    const t = new THREE.DataTexture(half, this.env.w, this.env.h, THREE.RGBAFormat, THREE.HalfFloatType);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = THREE.RepeatWrapping;
    t.flipY = false;
    t.colorSpace = THREE.LinearSRGBColorSpace;
    // o equirretangular do three tem o topo em v=1
    const w4 = this.env.w * 4,
      f = new Uint16Array(half.length);
    for (let j = 0; j < this.env.h; j++) f.set(half.subarray(j * w4, (j + 1) * w4), (this.env.h - 1 - j) * w4);
    t.image.data = f;
    t.needsUpdate = true;
    this.pmTex = this.pm.fromEquirectangular(t).texture;
    t.dispose();
    this.envs.set(k, { env: this.env, tex: this.pmTex });
    if (this.envs.size > 3) {
      const [o, v] = this.envs.entries().next().value!;
      v.tex.dispose();
      this.envs.delete(o);
    }
  }
  /** recalcula limites da cena e ajusta sombras e chão */
  fit() {
    this.root.updateMatrixWorld(true);
    this.bounds.makeEmpty();
    const b = new THREE.Box3();
    this.root.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || o.userData.helper) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
      this.bounds.union(b);
    });
    if (this.bounds.isEmpty()) this.bounds.set(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5));
    const s = this.bounds.getBoundingSphere(new THREE.Sphere());
    this.center.copy(s.center);
    this.radius = Math.max(1e-3, s.radius);
    this.floorY = this.bounds.min.y;
    const R = this.radius * 1.02,
      u = (this.floor.material as THREE.ShaderMaterial).uniforms,
      fr = this.radius * 12;
    this.floor.scale.setScalar(fr);
    this.floor.position.set(this.center.x, this.floorY - this.radius * 0.0004, this.center.z);
    u.uR.value = fr;
    u.uC.value.copy(this.center);
    u.uCell.value = 10 ** Math.floor(Math.log10(this.radius * 0.6));
    this.U.uShRange.value = 4 * R;
    this.U.uGround.value.set(this.floorY, this.es.floor ? Math.min(this.radius * 0.16, (this.bounds.max.y - this.bounds.min.y) * 0.3) : 0);
    for (const l of this.lights) {
      const c = l.shadow.camera;
      c.left = c.bottom = -R;
      c.right = c.top = R;
      c.near = 0.001 * R;
      c.far = 4 * R;
      c.updateProjectionMatrix();
      l.shadow.normalBias = ((2 * R) / l.shadow.mapSize.x) * 1.6;
      l.shadow.bias = -0.00004;
      l.target.position.copy(this.center);
      l.target.updateMatrixWorld();
    }
  }
  private aim(i: number, d: V3, c: V3) {
    const l = this.lights[i];
    l.position.copy(this.center).addScaledVector(new THREE.Vector3(...d), this.radius * 2.04);
    l.color.setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace);
    l.intensity = 1;
    l.updateMatrixWorld();
  }
  /** luzes para o modo em movimento: poucas amostras fixas da luz principal */
  live() {
    const e = this.env,
      K = this.K;
    for (let i = 0; i < K; i++)
      this.aim(i, e.keySample((i + 0.5) / K, (i * 0.618034 + 0.2) % 1), [e.key.color[0] / K, e.key.color[1] / K, e.key.color[2] / K]);
    this.U.uAccum.value = 0;
    this.U.uProbe.value = 1;
    this.U.uSoft.value = 1.6 + e.key.size * 9;
    for (const o of this.thin) o.traverse((x) => (x.castShadow = false));
    this.r.shadowMap.needsUpdate = true;
  }
  /** luzes de um quadro do acúmulo: sorteio por importância em todo o ambiente */
  private spread(n: number) {
    const e = this.env,
      K = this.K;
    for (let i = 0; i < K; i++) {
      const q = n * K + i + 1,
        s = e.sample((0.5 + q * 0.7548776662466927) % 1, (0.5 + q * 0.5698402909980532) % 1);
      this.aim(i, s.dir, [s.color[0] / K, s.color[1] / K, s.color[2] / K]);
      this.U.uGap.value[i] = Math.min(0.5, Math.sqrt(s.solid / (Math.PI * K * Math.max(12, n + 1))));
    }
    this.U.uAccum.value = 1;
    this.U.uTick.value = n % 4096;
    this.U.uProbe.value = 0;
    for (const o of this.thin) {
      const k = (n * 0.618034 + 0.3) % 1 < (o.userData.density ?? 0.35);
      o.traverse((x) => (x.castShadow = k));
    }
    this.r.shadowMap.needsUpdate = true;
  }
  private draw(cam: THREE.Camera, rt: THREE.WebGLRenderTarget | null, n = -1) {
    const r = this.r;
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.autoClear = true;
    if (this.fx) this.mode === 'final' ? this.fx.prepare(cam, n, rt?.height ?? 1080) : this.fx.hide();
    if (rt !== r.getRenderTarget()) r.setRenderTarget(rt);
    if (!lit(this.mode)) {
      this.flatMode(cam);
      return;
    }
    this.U.uClay.value = this.mode === 'final' ? 0 : 1;
    r.render(this.scene, cam);
  }
  /** desenha um quadro interativo (com antisserrilhado) */
  frame(cam: THREE.Camera, rt: THREE.WebGLRenderTarget) {
    this.draw(cam, rt);
  }
  /** acrescenta uma amostra ao acúmulo, com tremor subpixel e desfoque de lente */
  sample(cam: THREE.PerspectiveCamera | THREE.OrthographicCamera, A: Accum, lens?: { aperture: number; focus: number }) {
    const n = A.n;
    if (n === 0) {
      this.r.setRenderTarget(A.a);
      this.r.setClearColor(0, 0);
      this.r.clear();
    }
    this.spread(n);
    const P = cam.projectionMatrix.clone(),
      W = cam.matrixWorld.clone(),
      jx = (((n + 1) * 0.7548776662466927) % 1) - 0.5,
      jy = (((n + 1) * 0.5698402909980532) % 1) - 0.5,
      e = cam.projectionMatrix.elements,
      per = e[11] < -0.5;
    const au = cam.matrixWorldAutoUpdate;
    cam.matrixWorldAutoUpdate = false;
    if (per) {
      e[8] += (jx * 2) / A.w;
      e[9] += (jy * 2) / A.h;
    } else {
      e[12] += (jx * 2) / A.w;
      e[13] += (jy * 2) / A.h;
    }
    if (lens && lens.aperture > 0 && per) {
      const r = lens.aperture * Math.sqrt((n * 0.618034 + 0.5) % 1),
        t = n * 2.399963,
        x = r * Math.cos(t),
        y = r * Math.sin(t);
      cam.matrixWorld.multiply(new THREE.Matrix4().makeTranslation(x, y, 0));
      e[8] -= (x / lens.focus) * P.elements[0];
      e[9] -= (y / lens.focus) * P.elements[5];
    }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    this.draw(cam, A.frame, n);
    cam.projectionMatrix.copy(P);
    cam.projectionMatrixInverse.copy(P).invert();
    cam.matrixWorld.copy(W);
    cam.matrixWorldInverse.copy(W).invert();
    cam.matrixWorldAutoUpdate = au;
    this.add.uniforms.tA.value = A.a.texture;
    this.add.uniforms.tB.value = A.frame.texture;
    this.pass(this.add, A.b);
    [A.a, A.b] = [A.b, A.a];
    A.n++;
  }
  private pass(m: THREE.Material, rt: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.r.setRenderTarget(rt);
    this.r.autoClear = false;
    this.r.render(this.qs, this.qc);
    this.r.autoClear = true;
  }
  accum(w: number, h: number) {
    return new Accum(w, h, this.float);
  }
  private bloom(src: THREE.Texture, k: number, w: number, h: number): THREE.Texture {
    const key = `${w}x${h}`;
    let L = this.blooms.get(key);
    if (!L) {
      L = [];
      let a = w,
        b = h;
      for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) {
        a = Math.max(1, a >> 1);
        b = Math.max(1, b >> 1);
        for (let q = 0; q < 2; q++) L.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false }));
      }
      if (this.blooms.size > 3) {
        const f = this.blooms.keys().next().value!;
        this.blooms.get(f)!.forEach((t) => t.dispose());
        this.blooms.delete(f);
      }
      this.blooms.set(key, L);
    }
    const n = L.length / 2;
    let t = src,
      tw = w,
      th = h;
    for (let i = 0; i < n; i++) {
      this.down.uniforms.tA.value = t;
      this.down.uniforms.uT.value.set(1 / tw, 1 / th);
      this.down.uniforms.uK.value = i ? 1 : k;
      this.pass(this.down, L[2 * i]);
      t = L[2 * i].texture;
      tw = L[2 * i].width;
      th = L[2 * i].height;
    }
    for (let i = n - 2; i >= 0; i--) {
      this.upm.uniforms.tA.value = t;
      this.upm.uniforms.tB.value = L[2 * i].texture;
      this.upm.uniforms.uT.value.set(1 / L[2 * i + 2].width, 1 / L[2 * i + 2].height);
      this.pass(this.upm, L[2 * i + 1]);
      t = L[2 * i + 1].texture;
    }
    return t;
  }
  /** curva de tom, brilho, vinheta e contorno de seleção */
  present(
    src: THREE.Texture,
    n: number,
    w: number,
    h: number,
    rt: THREE.WebGLRenderTarget | null,
    o: { live?: THREE.Texture; mix?: number; mask?: THREE.Texture | null; alpha?: boolean } = {},
  ) {
    const u = this.comp.uniforms,
      e = this.es,
      plain = !lit(this.mode);
    u.uBloom.value = 0;
    if (e.bloom > 0 && !plain && !o.alpha) {
      u.tB.value = this.bloom(src, 1 / n, w, h);
      u.uBloom.value = e.bloom;
    }
    u.tS.value = src;
    u.uN.value = n;
    u.tI.value = o.live ?? null;
    u.uMix.value = o.live ? (o.mix ?? 1) : 1;
    u.uExp.value = e.exposure;
    u.uTone.value = e.look === 'natural' ? 0 : e.look === 'filme' ? 1 : 2;
    u.uVig.value = o.alpha ? 0 : e.vignette;
    u.tM.value = o.mask ?? null;
    u.uMask.value = o.mask ? 1 : 0;
    if (o.mask) {
      const im = o.mask.image as { width: number; height: number },
        k = Math.max(1, im.height / 720) * 1.4;
      u.uLine.value.set(k / im.width, k / im.height);
    }
    u.uPx.value.set(1 / w, 1 / h);
    u.uAlpha.value = o.alpha ? 1 : 0;
    u.uRaw.value = plain ? 1 : 0;
    this.pass(this.comp, rt);
  }
  /** silhueta dos objetos selecionados */
  mask(cam: THREE.Camera, objs: THREE.Object3D[], rt: THREE.WebGLRenderTarget) {
    const vis = new Map<THREE.Object3D, boolean>(),
      keep = new Set<THREE.Object3D>();
    for (const o of objs) {
      o.traverse((x) => keep.add(x));
      o.traverseAncestors((x) => keep.add(x));
    }
    this.scene.traverse((o) => {
      if (!keep.has(o) && o !== this.scene) {
        vis.set(o, o.visible);
      }
    });
    for (const o of vis.keys()) o.visible = false;
    this.scene.overrideMaterial = this.maskMat;
    const s = this.r.shadowMap.needsUpdate;
    this.r.shadowMap.needsUpdate = false;
    this.r.setRenderTarget(rt);
    this.r.setClearColor(0, 1);
    this.r.render(this.scene, cam);
    this.scene.overrideMaterial = null;
    for (const [o, v] of vis) o.visible = v;
    this.r.shadowMap.needsUpdate = s;
  }
  /** modos de inspeção: normais, canais de textura, UV e grupos */
  private flatMode(cam: THREE.Camera) {
    const old = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>(),
      md = this.mode;
    const pal = [0x7fae9b, 0xd98a5f, 0x7d93c4, 0xd9b95f, 0xb57fae, 0x6fb1c9, 0xc96f6f, 0x9bb86a, 0xa08f7a, 0x8f86d1];
    const mk = (m: THREE.MeshPhysicalMaterial, gi: number) => {
      const k = md + '|' + (md === 'grupos' ? gi % 10 : m.uuid);
      let q = this.modeMats.get(k) as THREE.ShaderMaterial;
      if (!q) {
        q = new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          uniforms: { t: { value: null }, c: { value: new THREE.Color(pal[gi % 10]) } },
          vertexShader:
            'varying vec2 u; varying vec3 n;\n#include <common>\n#include <skinning_pars_vertex>\nvoid main(){ u=uv; vec3 objectNormal=normal;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nn=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.0); }',
          fragmentShader: `varying vec2 u; varying vec3 n; uniform sampler2D t; uniform vec3 c; vec3 L(vec3 v){ return mix(v/12.92,pow((v+0.055)/1.055,vec3(2.4)),step(0.04045,v)); } void main(){ vec3 N=normalize(n)*(gl_FrontFacing?1.0:-1.0), r; float sh=0.55+0.45*max(0.0,dot(N,normalize(vec3(0.4,0.8,0.6)))); ${md === 'normais' ? 'r=L(N*0.5+0.5);' : md === 'uv' ? 'vec2 g=floor(u*32.0); float k=mod(g.x+g.y,2.0); r=L(vec3(u,0.35)*mix(0.55,1.0,k))*sh;' : md === 'grupos' ? 'r=c*sh;' : md === 'cor' ? 'r=texture2D(t,u).rgb;' : `r=L(vec3(texture2D(t,u).${md === 'rugosidade' ? 'g' : md === 'metal' ? 'b' : 'r'}));`} gl_FragColor=vec4(r,1.0); }`,
        });
        this.modeMats.set(k, q);
      }
      q.uniforms.t.value = md === 'cor' ? m.map : m.roughnessMap;
      return q;
    };
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || o.userData.helper) return;
      old.set(m, m.material);
      m.material = Array.isArray(m.material) ? m.material.map((x, i) => mk(x as any, i)) : mk(m.material as any, 0);
    });
    const f = this.floor.visible;
    this.floor.visible = false;
    this.r.shadowMap.needsUpdate = false;
    this.r.render(this.scene, cam);
    this.floor.visible = f;
    for (const [m, x] of old) m.material = x;
    if (this.modeMats.size > 400) {
      this.modeMats.forEach((m) => m.dispose());
      this.modeMats.clear();
    }
  }
}
