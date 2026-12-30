/** Do quadro em luz de verdade para a tela: antisserrilhado, brilho que vaza, curva de cinema, granulado e o tranco do tiro. */
import * as THREE from 'three';
import { TONE_GLSL } from '../render/tone.ts';

const FS =
  'precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }';
export const raw = (frag: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FS,
    fragmentShader: 'precision highp float; precision highp int; precision highp sampler2D; in vec2 vUv; out vec4 o;\n' + frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
const half = { type: THREE.HalfFloatType, depthBuffer: false } as const,
  v2 = () => new THREE.Vector2();
export class Look {
  rt: THREE.WebGLRenderTarget;
  exposure = 1;
  bloom = 0.07;
  vignette = 0.22;
  /** onda que entorta a imagem: centro na tela (0..1), raio e força */ shock = new THREE.Vector4(0.5, 0.5, 0, 0);
  /** clarão que lava a tela por um instante */ flash = new THREE.Vector3();
  /** olho focado longe: raio do borrão do que está perto, em fração da altura. O canal da transparência do quadro diz o que está perto */ foco = 0;
  w = 1;
  h = 1;
  private r: THREE.WebGLRenderer;
  private quad: THREE.Mesh;
  private s = new THREE.Scene();
  private c = new THREE.OrthographicCamera();
  private chain: THREE.WebGLRenderTarget[] = [];
  private down = raw(
    'uniform sampler2D tA; uniform vec2 uT; void main(){ vec3 c=texture(tA,vUv).rgb*4.0+texture(tA,vUv+uT*vec2(1,1)).rgb+texture(tA,vUv+uT*vec2(-1,1)).rgb+texture(tA,vUv+uT*vec2(1,-1)).rgb+texture(tA,vUv+uT*vec2(-1,-1)).rgb; c/=8.0; if(!(c.r<1e6&&c.g<1e6&&c.b<1e6)) c=vec3(0); float m=max(c.r,max(c.g,c.b)); c/=1.0+m*0.02; o=vec4(c,1); }',
    { tA: { value: null }, uT: { value: v2() } },
  );
  private up = raw(
    'uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uT; void main(){ vec3 c=vec3(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=texture(tA,vUv+uT*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(texture(tB,vUv).rgb*0.5+c/16.0*0.575,1); }',
    { tA: { value: null }, tB: { value: null }, uT: { value: v2() } },
  );
  /** o que está fora de foco, já separado do resto e em meia folha */
  private near: THREE.WebGLRenderTarget[] = [];
  private pick = raw(
    'uniform sampler2D tA; uniform vec2 uT; void main(){ vec4 s=vec4(0); for(int i=0;i<4;i++){ vec4 c=texture(tA,vUv+uT*vec2(float(i&1)-0.5,float(i>>1)-0.5)); float m=clamp(1.0-c.a,0.0,1.0); s+=vec4(min(c.rgb,vec3(40.0))*m,m); } o=s*0.25; }',
    { tA: { value: null }, uT: { value: v2() } },
  );
  /** disco de 22 toques em espiral: a mancha redonda de uma lente aberta */
  private disc = raw(
    'uniform sampler2D tA; uniform vec2 uT; void main(){ vec4 s=texture(tA,vUv); for(int i=1;i<22;i++){ float r=sqrt(float(i)/21.0), a=float(i)*2.39996; s+=texture(tA,vUv+uT*r*vec2(cos(a),sin(a))); } o=s/22.0; }',
    { tA: { value: null }, uT: { value: v2() } },
  );
  private comp = raw(
    `uniform sampler2D tS; uniform sampler2D tB; uniform sampler2D tN; uniform float uFoco; uniform float uBloom; uniform float uExp; uniform float uVig; uniform vec4 uShock; uniform vec3 uFlash; uniform float uAsp; uniform float uTick; ${TONE_GLSL}
    float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){ vec2 u=vUv; vec3 c;
      if(uShock.w>0.0){ vec2 d=(u-uShock.xy)*vec2(uAsp,1.0); float l=length(d), k=(l-uShock.z)/0.09, a=exp(-k*k)*uShock.w; vec2 n=d/max(l,1e-4)/vec2(uAsp,1.0); u-=n*a; c=vec3(texture(tS,u+n*a*0.16).r,texture(tS,u).g,texture(tS,u-n*a*0.16).b); }
      else c=texture(tS,u).rgb;
      if(uFoco>0.0){ vec4 n=texture(tN,u); c=mix(c,n.rgb/max(n.a,1e-3),smoothstep(0.02,0.55,n.a)); }
      c=mix(c,texture(tB,u).rgb,uBloom)+uFlash; vec2 q=vUv-0.5; c*=uExp*(1.0-uVig*smoothstep(0.18,0.85,dot(q,q)*2.0)); c=toSRGB(tone(c,1));
      o=vec4(c+(rnd(gl_FragCoord.xy+uTick)-0.5)*(1.0/255.0+0.012*(1.0-dot(c,vec3(0.3333)))),1.0); }`,
    {
      tS: { value: null },
      tB: { value: null },
      tN: { value: null },
      uFoco: { value: 0 },
      uBloom: { value: 0 },
      uExp: { value: 1 },
      uVig: { value: 0 },
      uShock: { value: this.shock },
      uFlash: { value: this.flash },
      uAsp: { value: 1 },
      uTick: { value: 0 },
    },
  );
  constructor(r: THREE.WebGLRenderer, samples = 4) {
    this.r = r;
    r.toneMapping = THREE.NoToneMapping;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(g);
    this.quad.frustumCulled = false;
    this.s.add(this.quad);
  }
  /** tamanho do desenho, em pontos da placa */
  size(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.rt.setSize(w, h);
    for (const t of [...this.chain, ...this.near]) t.dispose();
    this.chain = [];
    this.near = [];
    for (let i = 0, a = w, b = h; i < 6 && Math.min(a, b) > 16; i++) {
      a = Math.max(1, a >> 1);
      b = Math.max(1, b >> 1);
      this.chain.push(new THREE.WebGLRenderTarget(a, b, half), new THREE.WebGLRenderTarget(a, b, half));
    }
  }
  pass(m: THREE.Material, rt: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.r.setRenderTarget(rt);
    const a = this.r.autoClear;
    this.r.autoClear = false;
    this.r.render(this.s, this.c);
    this.r.autoClear = a;
  }
  show(tick: number) {
    const L = this.chain,
      n = L.length / 2,
      d = this.down.uniforms,
      u = this.up.uniforms,
      c = this.comp.uniforms;
    let t: THREE.WebGLRenderTarget = this.rt;
    for (let i = 0; i < n; i++) {
      d.tA.value = t.texture;
      d.uT.value.set(1 / t.width, 1 / t.height);
      this.pass(this.down, L[2 * i]);
      t = L[2 * i];
    }
    for (let i = n - 2; i >= 0; i--) {
      u.tA.value = t.texture;
      u.tB.value = L[2 * i].texture;
      u.uT.value.set(1 / t.width, 1 / t.height);
      this.pass(this.up, L[2 * i + 1]);
      t = L[2 * i + 1];
    }
    c.uFoco.value = this.foco;
    if (this.foco > 0) {
      const a = Math.max(1, this.w >> 1),
        b = Math.max(1, this.h >> 1),
        N = this.near.length ? this.near : (this.near = [0, 1].map(() => new THREE.WebGLRenderTarget(a, b, half))),
        p = this.pick.uniforms,
        q = this.disc.uniforms;
      p.tA.value = this.rt.texture;
      p.uT.value.set(1 / this.w, 1 / this.h);
      this.pass(this.pick, N[0]);
      q.tA.value = N[0].texture;
      q.uT.value.set((this.foco * this.h) / this.w, this.foco);
      this.pass(this.disc, N[1]);
      c.tN.value = N[1].texture;
    }
    c.tS.value = this.rt.texture;
    c.tB.value = t.texture;
    c.uBloom.value = this.bloom;
    c.uExp.value = this.exposure;
    c.uVig.value = this.vignette;
    c.uAsp.value = this.w / this.h;
    c.uTick.value = (tick * 17.31) % 512;
    this.pass(this.comp, null);
  }
}
