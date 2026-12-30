import * as THREE from 'three';
import { buildShader, BAKE_VERT, explain, type Built } from './shader.ts';
import type { MatSpec, DecalSpec } from './spec.ts';
import type { GeoMap } from './geomaps.ts';

/** Geometria pronta para assar e desenhar (vem do worker). */
export interface BakeGeo {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  tangent: Float32Array;
  /** metros por unidade de UV nas direções u e v */ metric: Float32Array;
  st: Float32Array | null;
  color: Float32Array | null;
  index: Uint32Array;
  groups: { name: string; start: number; count: number }[];
  attrs: Record<string, Float32Array>;
  geo: GeoMap;
  density: number;
  /** lado de textura que basta para esta peça */ maxRes?: number;
  /** o UV conta repetições de um quadro (materiais com .tile) */ tiled?: boolean;
  /** lados que são espelho um do outro dividem os mesmos pontos da textura */ twin?: boolean;
  /** quatro ossos por vértice */ joints?: Uint16Array;
  /** e o peso de cada um */ weights?: Float32Array;
  min: [number, number, number];
  size: [number, number, number];
}
/** Conjunto final de texturas de um objeto. normal.a = translucidez, orm.a = verniz. */
export interface TexSet {
  res: number;
  map: THREE.Texture;
  orm: THREE.Texture;
  normal: THREE.Texture;
  emissive: THREE.Texture | null;
  rt: THREE.WebGLRenderTarget;
  dispose(): void;
}
export interface Paint {
  color: THREE.Texture | null;
  surf: THREE.Texture | null;
}
export interface BakeOpts {
  res: number;
  ss?: number;
  signal?: AbortSignal;
  paint?: Paint;
  /** tempo por ladrilho, em ms */ slice?: number;
  aoDirs?: number;
  aoRes?: number;
  /** quadro em repetição: assa uma margem a mais e a funde com o lado oposto */ wrap?: boolean;
}
/** quanto do quadro a margem ocupa */
export const WRAP = 1 / 8;

export const FS_VERT =
  'precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }';
const UV_VERT =
  'precision highp float; in vec3 position; in vec3 normal; in vec2 uv; in vec4 tangent; out vec3 vP; out vec3 vN; out vec4 vT; out vec2 vUv; void main(){ vP=position; vN=normal; vT=tangent; vUv=uv; gl_Position=vec4(uv*2.0-1.0,0.0,1.0); }';
const NRM_VERT =
  'precision highp float; in vec3 position; in vec2 uv; in vec2 metric; out vec2 vM; void main(){ vM=metric; gl_Position=vec4(uv*2.0-1.0,0.0,1.0); }';
const NORMAL_FRAG = (
  slope: boolean,
) => /* glsl */ `precision highp float; precision highp sampler2D; in vec2 vM; ${slope ? 'uniform sampler2D tS;' : ''} uniform sampler2D tH; uniform sampler2D tO; uniform float uTexel; out vec4 o;
bool has(ivec2 q){ ivec2 s=textureSize(tO,0); return all(greaterThanEqual(q,ivec2(0)))&&all(lessThan(q,s))&&texelFetch(tO,q,0).r>0.5; }
float H(ivec2 q, float h0){ return has(q)?texelFetch(tH,q,0).r:h0; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), X=ivec2(1,0), Y=ivec2(0,1); float h=texelFetch(tH,p,0).r;
  /* inclinação do relevo no plano tangente; o tamanho do texel vem da malha, estável mesmo em triângulos muito finos */
  vec2 k=vec2(has(p+X)&&has(p-X)?0.5:1.0,has(p+Y)&&has(p-Y)?0.5:1.0), g=vec2(H(p+X,h)-H(p-X,h),H(p+Y,h)-H(p-Y,h))*k*float(textureSize(tH,0).x)/max(vM,vec2(1e-9)); ${slope ? 'g+=texelFetch(tS,p,0).rg;' : ''} float gl=length(g); if(gl>2.5) g*=2.5/gl;
  vec3 t=normalize(vec3(-g,1.0));
  /* oclusão fina do próprio relevo */
  float oc=0.0; for(int i=0;i<12;i++){ float a=float(i)*2.0943951+float(i/3)*0.7, R=float(1<<(i/3))*1.6; ivec2 q=ivec2(round(vec2(cos(a),sin(a))*R)); float e=(H(p+q,h)-h)/(length(vec2(q))*uTexel); oc+=clamp(e,0.0,1.4); }
  o=vec4(t*0.5+0.5, clamp(1.0-oc/12.0*0.95,0.0,1.0)); }`;
/** o mesmo cálculo com os vizinhos dando a volta no quadro */
const TILE_VERT =
  'precision highp float; in vec3 position; uniform vec2 uM; out vec2 vM; void main(){ vM=uM; gl_Position=vec4(position.xy,0.0,1.0); }';
const TILE_NORMAL = (slope: boolean) =>
  NORMAL_FRAG(slope)
    .replace(/bool has\(ivec2 q\)\{.*\n/, 'bool has(ivec2 q){ return true; }\n')
    .replace('return has(q)?texelFetch(tH,q,0).r:h0;', 'ivec2 s=textureSize(tH,0); return texelFetch(tH,(q+s)%s,0).r;');
/** quadro sem emenda: a margem que sobrou além do fim entra aos poucos por cima do começo */
const WRAP_FRAG = (emit: boolean, slope: boolean) => {
  const n = 3 + +emit + +slope,
    k = (i: number) => (i === 2 ? 'float' : i === n - 1 && slope ? 'vec2' : 'vec4'),
    z = (i: number) => ({ float: '.r', vec2: '.rg', vec4: '' })[k(i)];
  return `precision highp float; precision highp sampler2D; uniform sampler2D t[${n}]; uniform int uN; uniform int uB;
${Array.from({ length: n }, (_, i) => `layout(location=${i}) out ${k(i)} o${i};`).join(' ')}
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), X=ivec2(p.x<uB?uN:0,0), Y=ivec2(0,p.y<uB?uN:0); vec2 w=smoothstep(0.0,1.0,(vec2(p)+0.5)/float(uB));
${Array.from({ length: n }, (_, i) => `o${i}=mix(mix(texelFetch(t[${i}],p+X+Y,0),texelFetch(t[${i}],p+Y,0),w.x),mix(texelFetch(t[${i}],p+X,0),texelFetch(t[${i}],p,0),w.x),w.y)${z(i)};`).join('\n')} }`;
};
const FINISH_FRAG = (
  emit: boolean,
) => /* glsl */ `precision highp float; precision highp sampler2D; in vec2 vUv; uniform sampler2D tC; uniform sampler2D tO; uniform sampler2D tN; uniform sampler2D tA; ${emit ? 'uniform sampler2D tE;' : ''}
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; ${emit ? 'layout(location=3) out vec4 o3;' : ''}
float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), s=textureSize(tO,0); vec4 c=texelFetch(tC,p,0), o=texelFetch(tO,p,0), n=texelFetch(tN,p,0); vec4 a=texture(tA,vUv); ${emit ? 'vec4 e=texelFetch(tE,p,0);' : ''}
  if(o.r<0.5){ /* fora das ilhas: média dos vizinhos, quem está mais perto manda. Pegar o primeiro que aparecesse deixava a borda em zíper */
    float w=0.0; vec4 C=vec4(0),O=vec4(0),M=vec4(0); ${emit ? 'vec4 E=vec4(0);' : ''}
    for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ ivec2 q=p+ivec2(x,y); if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,s))) continue; vec4 k=texelFetch(tO,q,0); if(k.r<0.5) continue; float g=exp(-1.6*float(x*x+y*y)); w+=g; O+=k*g; C+=texelFetch(tC,q,0)*g; M+=texelFetch(tN,q,0)*g; ${emit ? 'E+=texelFetch(tE,q,0)*g;' : ''} }
    bool ok=w>0.0; if(ok){ o=O/w; c=C/w; n=M/w; ${emit ? 'e=E/w;' : ''} }
    if(!ok) for(float l=1.0;l<13.0;l+=1.0){ vec4 k=textureLod(tO,vUv,l); if(k.r>0.12){ o=k/k.r; c=textureLod(tC,vUv,l)/k.r; n=vec4(textureLod(tN,vUv,l).rgb/k.r,1.0); ${emit ? 'e=textureLod(tE,vUv,l)/k.r;' : ''} break; } } }
  float d=(rnd(gl_FragCoord.xy)-0.5)/255.0; o0=c; o1=vec4(a.r,o.g,o.b,o.a); o2=vec4(n.rg+d,n.a,a.g); ${emit ? 'o3=vec4(e.rgb,1.0);' : ''} }`;
const AO_FRAG = /* glsl */ `precision highp float; precision highp sampler2D; in vec3 vP; in vec3 vN; uniform sampler2D tD; uniform mat4 uM[16]; uniform vec3 uD[16]; uniform float uR; uniform float uBias; uniform float uFar; uniform float uSig; out vec4 o;
float h(vec3 p){ p=fract(p*0.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
void main(){ vec3 N=normalize(vN); vec4 s=vec4(0); float T=float(textureSize(tD,0).x)*0.25; for(int i=0;i<16;i++){ float c=dot(N,uD[i]); vec3 q=(uM[i]*vec4(vP+N*uBias*(c>0.0?1.0:-0.3),1.0)).xyz*0.5+0.5; vec2 j=vec2(h(vec3(gl_FragCoord.xy,float(i))),h(vec3(gl_FragCoord.yx,float(i)+7.0)))-0.5; vec2 t=clamp(q.xy*T+j,vec2(0.5),vec2(T-0.5)); float d=texelFetch(tD,ivec2(t)+ivec2(i&3,i>>2)*int(T),0).r, k=(q.z-d)*2.0*uR;
  if(c>0.0){ float oc=k>uBias*0.6?1.0-smoothstep(0.15,1.0,k/uFar):0.0; s.xy+=vec2(c*(1.0-oc),c); } else s.zw+=vec2(-c*exp(-max(k,0.0)/uSig),-c); } o=s; }`;
const AO_OUT = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 vUv; uniform sampler2D tS; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), z=textureSize(tS,0); vec4 s=vec4(0); float w=0.0; for(int r=0;r<5&&w<=0.0;r+=(r==0?1:1)){ int R=r==0?1:r+1; for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++){ ivec2 q=clamp(p+ivec2(x,y),ivec2(0),z-1); vec4 k=texelFetch(tS,q,0); if(k.y<=0.0) continue; float g=exp(-float(x*x+y*y)*(r==0?0.55:0.3)); s+=k*g; w+=g; } } if(w<=0.0){ o=vec4(1,0,0,1); return; } o=vec4(clamp(s.x/s.y,0.0,1.0),s.w>0.0?clamp(s.z/s.w,0.0,1.0):0.0,0.0,1.0); }`;

/** normal do relevo detalhado no espaço da peça, para passar à malha leve */
const HIGH_FRAG = /* glsl */ `precision highp float; precision highp sampler2D; in vec3 vP; in vec3 vN; in vec4 vT; in vec2 vUv; uniform sampler2D tN; out vec4 o;
void main(){ vec2 e=texture(tN,vUv).rg*2.0-1.0; vec3 N=normalize(vN),T=normalize(vT.xyz),B=normalize(cross(vN,vT.xyz)*vT.w); o=vec4(normalize(T*e.x+B*e.y+N*sqrt(max(0.0,1.0-dot(e,e)))),1.0); }`;
/** em que lugar da peça fica cada ponto da textura */
const PLACE_FRAG = /* glsl */ `precision highp float; in vec3 vP; uniform vec4 uBox; out vec4 o; void main(){ o=vec4((vP-uBox.xyz)/uBox.w,1.0); }`;
/** ponto mais próximo com valor: vizinhos e, se preciso, os níveis menores da textura */
const PICK = /* glsl */ `vec4 pick(sampler2D t, vec2 uv){ ivec2 p=ivec2(gl_FragCoord.xy), s=textureSize(t,0); vec4 k=texelFetch(t,p,0); if(k.a>0.5) return k/k.a;
  for(int r=1;r<=3;r++) for(int y=-r;y<=r;y++) for(int x=-r;x<=r;x++){ if(max(abs(x),abs(y))!=r) continue; k=texelFetch(t,clamp(p+ivec2(x,y),ivec2(0),s-1),0); if(k.a>0.5) return k/k.a; }
  for(float l=1.0;l<13.0;l+=1.0){ k=textureLod(t,uv,l); if(k.a>0.1) return k/k.a; } return vec4(0.0,0.0,1.0,1.0); }`;
/** o mesmo relevo visto da malha leve, na base MikkTSpace que os motores usam (sem normalizar as interpolações). Só escreve o
 *  triângulo que está mesmo naquele lugar da peça: um que pulou para outro pedaço da textura não mancha os vizinhos */
const LOW_FRAG = /* glsl */ `precision highp float; precision highp sampler2D; in vec3 vP; in vec3 vN; in vec4 vT; in vec2 vUv; uniform sampler2D tO; uniform sampler2D tP; uniform vec4 uBox; uniform float uTol; uniform float uTwin; out vec4 o; ${PICK}
void main(){ vec4 w=texelFetch(tP,ivec2(gl_FragCoord.xy),0); bool on=w.a>0.5; vec3 n=pick(tO,vUv).xyz; if(uTwin>0.5&&!on) w=pick(tP,vUv); vec3 q=w.xyz*uBox.w+uBox.xyz; float e=distance(q,vP);
  /* lado gêmeo: o ponto guarda a direção do outro lado, então vira em z; bem no meio, onde o lugar não decide, decide a direção */
  if(uTwin>0.5){ const vec3 f=vec3(1.0,1.0,-1.0); float g=distance(q*f,vP); if(max(e,g)<=uTol?dot(n*f,vN)>dot(n,vN)+0.02*length(vN):g<e){ n*=f; e=g; } }
  if(on&&e>uTol) discard;
  vec3 N=vN, T=vT.xyz, B=cross(vN,vT.xyz)*vT.w, a=cross(B,N), b=cross(N,T), c=cross(T,B); float d=dot(T,a);
  vec3 t=abs(d)<1e-9?vec3(0.0,0.0,1.0):vec3(dot(n,a),dot(n,b),dot(n,c))/d; t=normalize(t); if(t.z<0.12) t=vec3(normalize(t.xy+vec2(1e-6))*0.9928,0.12); o=vec4(t.xy,0.0,1.0); }`;
const FLAT_FRAG = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 vUv; uniform sampler2D tO; uniform sampler2D tN; out vec4 o; ${PICK}
float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec4 k=texelFetch(tN,ivec2(gl_FragCoord.xy),0); o=vec4(pick(tO,vUv).xy*0.5+0.5+(rnd(gl_FragCoord.xy)-0.5)/255.0,k.b,k.a); }`;

export class BakeError extends Error {}
export const raw = (
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
  o: Partial<THREE.ShaderMaterialParameters> = {},
) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    ...o,
  });
const tri = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
};

/** Assa materiais em texturas no espaço UV usando a GPU do próprio visualizador. */
export class Baker {
  r: THREE.WebGLRenderer;
  cam = new THREE.OrthographicCamera();
  private quad = new THREE.Mesh(tri());
  private qs = new THREE.Scene();
  private temps = new Map<string, THREE.WebGLRenderTarget>();
  private decals = new Map<string, Promise<THREE.Texture>>();
  private log = '';
  speed = 40;
  /** erros de camadas viram mensagem na tela; os da cena vão para o console */ private baking = 0;
  private mats = new Map<string, THREE.RawShaderMaterial>();
  private white: THREE.DataTexture;
  private flat: THREE.DataTexture;
  constructor(r: THREE.WebGLRenderer) {
    this.r = r;
    this.quad.frustumCulled = false;
    this.qs.add(this.quad);
    this.qs.matrixWorldAutoUpdate = false;
    const px = (a: number[]) => {
      const t = new THREE.DataTexture(new Uint8Array(a), 1, 1);
      t.needsUpdate = true;
      return t;
    };
    this.white = px([255, 0, 0, 255]);
    this.flat = px([0, 0, 128, 255]);
    r.debug.onShaderError = (gl, _p, vs, fs) => {
      this.log = (gl.getShaderInfoLog(fs) || '') + (gl.getShaderInfoLog(vs) || '');
      if (!this.baking) console.error('Sombreador da cena: ' + this.log);
    };
  }
  with<T>(rt: THREE.WebGLRenderTarget, f: () => T): T {
    const r = this.r,
      old = r.getRenderTarget(),
      ac = r.autoClear,
      tm = r.toneMapping,
      sm = r.shadowMap.autoUpdate,
      xr = r.xr.enabled;
    r.autoClear = false;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.autoUpdate = false;
    r.xr.enabled = false;
    r.setRenderTarget(rt);
    try {
      return f();
    } finally {
      r.setRenderTarget(old);
      r.autoClear = ac;
      r.toneMapping = tm;
      r.shadowMap.autoUpdate = sm;
      r.xr.enabled = xr;
    }
  }
  clear() {
    const c = new THREE.Color(),
      a = this.r.getClearAlpha();
    this.r.getClearColor(c);
    this.r.setClearColor(0, 0);
    this.r.clear(true, true, false);
    this.r.setClearColor(c, a);
  }
  full(m: THREE.Material, rt: THREE.WebGLRenderTarget) {
    this.quad.material = m;
    this.with(rt, () => this.r.render(this.qs, this.cam));
  }
  private once(key: string, f: () => THREE.RawShaderMaterial) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = f()));
    return m;
  }
  /** espera a GPU terminar sem travar a página */
  async sync(): Promise<void> {
    const gl = this.r.getContext() as WebGL2RenderingContext,
      s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!s) return;
    for (let i = 0; i < 4000; i++) {
      const w = gl.clientWaitSync(s, 0, 0);
      if (w === gl.ALREADY_SIGNALED || w === gl.CONDITION_SATISFIED || gl.isContextLost()) break;
      await new Promise((k) => setTimeout(k, i < 4 ? 0 : 4));
    }
    gl.deleteSync(s);
  }
  private temp(res: number, emit: boolean, slope = false) {
    const k = `${res}${emit}${slope}`;
    let t = this.temps.get(k);
    if (t) return t;
    const n = 3 + +emit + +slope;
    t = new THREE.WebGLRenderTarget(res, res, {
      count: n,
      depthBuffer: false,
      minFilter: THREE.LinearMipmapNearestFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
    });
    t.textures[0].colorSpace = THREE.SRGBColorSpace;
    const h = t.textures[2];
    h.type = THREE.FloatType;
    h.format = THREE.RedFormat;
    h.minFilter = h.magFilter = THREE.NearestFilter;
    h.generateMipmaps = false;
    if (emit) t.textures[3].type = THREE.HalfFloatType;
    if (slope) {
      const q = t.textures[n - 1];
      q.type = THREE.HalfFloatType;
      q.format = THREE.RGFormat;
      q.minFilter = q.magFilter = THREE.NearestFilter;
      q.generateMipmaps = false;
    }
    this.temps.set(k, t);
    return t;
  }
  /** libera a memória de trabalho quando a fila esvazia */
  /** um material por shader já compilado: o rascunho, o acabamento e a próxima edição reaproveitam o programa */
  private kept = new Map<string, THREE.RawShaderMaterial>();
  private keep(m: THREE.RawShaderMaterial) {
    const k = m.fragmentShader,
      old = this.kept.get(k);
    m.uniforms = {};
    this.kept.delete(k);
    this.kept.set(k, m);
    old?.dispose();
    if (this.kept.size > 160) {
      const [a, b] = this.kept.entries().next().value!;
      this.kept.delete(a);
      b.dispose();
    }
  }
  trim() {
    for (const t of this.temps.values()) t.dispose();
    this.temps.clear();
  }
  geometry(g: BakeGeo): THREE.BufferGeometry {
    const b = new THREE.BufferGeometry(),
      A = (n: string, a: Float32Array | null, s: number) => a && b.setAttribute(n, new THREE.BufferAttribute(a, s));
    A('position', g.position, 3);
    A('normal', g.normal, 3);
    A('uv', g.uv, 2);
    A('tangent', g.tangent, 4);
    A('color', g.color, 3);
    A('st', g.st, 2);
    if (g.joints && g.weights) {
      b.setAttribute('skinIndex', new THREE.BufferAttribute(g.joints, 4));
      b.setAttribute('skinWeight', new THREE.BufferAttribute(g.weights, 4));
    }
    b.setIndex(new THREE.BufferAttribute(g.index, 1));
    g.groups.forEach((q, i) => b.addGroup(q.start, q.count, i));
    return b;
  }

  /** cópia sem grupos que usa os mesmos dados na GPU: a original continua na tela enquanto se assa */
  private lend(geo: THREE.BufferGeometry, names: string[]) {
    const b = new THREE.BufferGeometry();
    for (const n of names) if (geo.getAttribute(n)) b.setAttribute(n, geo.getAttribute(n));
    b.setIndex(geo.index);
    return b;
  }
  /** descarta a cópia sem apagar os dados da original */
  private giveBack(b: THREE.BufferGeometry, geo: THREE.BufferGeometry) {
    b.setIndex(null);
    for (const n of Object.keys(b.attributes)) if (b.getAttribute(n) === geo.getAttribute(n)) b.deleteAttribute(n);
    b.dispose();
  }
  /** Oclusão ambiente e translucidez por centenas de direções, com atlas de profundidade. cast: quem faz sombra, se não for a própria peça. */
  async ambient(
    geo: THREE.BufferGeometry,
    g: Pick<BakeGeo, 'min' | 'size'>,
    o: { res?: number; dirs?: number; cast?: THREE.BufferGeometry } = {},
  ): Promise<THREE.WebGLRenderTarget> {
    const res = o.res ?? 512,
      batches = Math.max(1, Math.round((o.dirs ?? 96) / 16)),
      S = 2048,
      R = Math.hypot(...g.size) / 2 || 1,
      c = new THREE.Vector3(g.min[0] + g.size[0] / 2, g.min[1] + g.size[1] / 2, g.min[2] + g.size[2] / 2),
      tile = S / 4;
    const depth = new THREE.WebGLRenderTarget(S, S, {
        depthTexture: new THREE.DepthTexture(S, S, THREE.UnsignedIntType),
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      }),
      acc = new THREE.WebGLRenderTarget(res, res, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      }),
      out = new THREE.WebGLRenderTarget(res, res, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const Ms = Array.from({ length: 16 }, () => new THREE.Matrix4()),
      Ds = Array.from({ length: 16 }, () => new THREE.Vector3()),
      dm = raw(
        'precision highp float; in vec3 position; uniform mat4 uM; void main(){ gl_Position=uM*vec4(position,1.0); }',
        'precision highp float; out vec4 o; void main(){ o=vec4(1); }',
        { uM: { value: Ms[0] } },
        { depthTest: true, depthWrite: true, colorWrite: false },
      ),
      am = raw(
        UV_VERT,
        AO_FRAG,
        {
          tD: { value: depth.depthTexture },
          uM: { value: Ms },
          uD: { value: Ds },
          uR: { value: R * 1.02 },
          uBias: { value: (R * 2.04 * 2.2) / tile },
          uFar: { value: R * 0.9 },
          uSig: { value: Math.min(0.008, Math.max(R * 0.004, 0.0002), R * 0.06) },
        },
        {
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          blendEquation: THREE.AddEquation,
          transparent: true,
        },
      );
    const from = o.cast ?? geo,
      pos = this.lend(from, ['position']),
      flat = this.lend(geo, ['position', 'normal', 'uv', 'tangent']),
      mesh = new THREE.Mesh(pos, dm),
      uvm = new THREE.Mesh(flat, am),
      s1 = new THREE.Scene(),
      s2 = new THREE.Scene();
    mesh.frustumCulled = uvm.frustumCulled = false;
    s1.add(mesh);
    s2.add(uvm);
    const total = batches * 16,
      V = new THREE.Matrix4(),
      O = new THREE.Matrix4().makeOrthographic(-R * 1.02, R * 1.02, R * 1.02, -R * 1.02, 0, R * 2.04),
      eye = new THREE.Vector3(),
      up = new THREE.Vector3();
    this.with(acc, () => this.clear());
    for (let b = 0; b < batches; b++) {
      depth.viewport.set(0, 0, S, S);
      this.with(depth, () => this.clear());
      for (let i = 0; i < 16; i++) {
        const k = b + i * batches,
          y = 1 - (2 * k + 1) / total,
          a = k * 2.399963 + 0.7,
          r = Math.sqrt(1 - y * y),
          d = Ds[i].set(r * Math.cos(a), y, r * Math.sin(a));
        eye.copy(c).addScaledVector(d, R * 1.02);
        up.set(0, Math.abs(d.y) > 0.9 ? 0 : 1, Math.abs(d.y) > 0.9 ? 1 : 0);
        V.lookAt(eye, c, up).setPosition(eye).invert();
        Ms[i].multiplyMatrices(O, V);
        dm.uniforms.uM.value = Ms[i];
        depth.viewport.set((i & 3) * tile, (i >> 2) * tile, tile, tile);
        this.with(depth, () => this.r.render(s1, this.cam));
      }
      this.with(acc, () => this.r.render(s2, this.cam));
      if (b % 2) await this.sync();
    }
    this.giveBack(pos, from);
    this.giveBack(flat, geo);
    const fin = raw(FS_VERT, AO_OUT, { tS: { value: acc.texture } });
    this.full(fin, out);
    depth.depthTexture?.dispose();
    depth.dispose();
    acc.dispose();
    dm.dispose();
    am.dispose();
    fin.dispose();
    return out;
  }

  /** abre uma imagem do projeto (pelo resumo) ou um endereço data: */
  image: (id: string) => Promise<ImageBitmap> = async (id) => {
    const i = new Image();
    i.src = id;
    await i.decode();
    return createImageBitmap(i);
  };
  private photos = new Map<string, Promise<THREE.Texture>>();
  private photo(id: string) {
    let t = this.photos.get(id);
    if (!t) {
      t = this.image(id).then((b) => {
        const x = new THREE.Texture(b as any);
        x.flipY = false;
        x.colorSpace = THREE.NoColorSpace;
        x.wrapS = x.wrapT = THREE.RepeatWrapping;
        x.minFilter = THREE.LinearMipmapLinearFilter;
        x.generateMipmaps = true;
        x.anisotropy = 8;
        x.needsUpdate = true;
        return x;
      });
      this.photos.set(id, t);
      if (this.photos.size > 40) {
        const k = this.photos.keys().next().value!;
        this.photos.get(k)?.then((x) => x.dispose());
        this.photos.delete(k);
      }
    }
    return t;
  }
  /** desenha contornos ou imagem num canvas e devolve textura com alfa pré-multiplicado */
  private decal(d: DecalSpec, q: number): Promise<THREE.Texture> {
    const key = q + '|' + (d.image ?? JSON.stringify(d.loops)) + d.size + (d.soft ?? 0) + (d.back ?? '');
    let t = this.decals.get(key);
    if (t) return t;
    t = (async () => {
      let w = 1,
        h = 1;
      const asp = d.size[1] / d.size[0];
      let bmp: ImageBitmap | null = null;
      if (d.image) {
        bmp = await this.image(d.image);
        w = Math.min(q, bmp!.width);
        h = Math.max(1, Math.round((w * bmp!.height) / bmp!.width));
      } else if (asp > 1) {
        h = q;
        w = Math.max(4, Math.round(q / asp));
      } else {
        w = q;
        h = Math.max(4, Math.round(q * asp));
      }
      const cv = new OffscreenCanvas(w, h),
        x = cv.getContext('2d')!;
      if (bmp) x.drawImage(bmp, 0, 0, w, h);
      else {
        x.fillStyle = '#fff';
        if (d.soft) x.filter = `blur(${(d.soft * w) / d.size[0]}px)`;
        x.beginPath();
        for (const l of d.loops ?? []) {
          l.forEach((p, i) => {
            const X = (p[0] + 0.5) * w,
              Y = (0.5 - p[1]) * h;
            if (i) x.lineTo(X, Y);
            else x.moveTo(X, Y);
          });
          x.closePath();
        }
        x.fill('evenodd');
      }
      const tx = new THREE.CanvasTexture(cv as any);
      tx.premultiplyAlpha = true;
      tx.colorSpace = THREE.NoColorSpace;
      tx.anisotropy = 8;
      tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
      tx.needsUpdate = true;
      return tx;
    })();
    this.decals.set(key, t);
    if (this.decals.size > 64) {
      const k = this.decals.keys().next().value!;
      this.decals.get(k)?.then((x) => x.dispose());
      this.decals.delete(k);
    }
    return t;
  }

  /** Assa todos os grupos de um objeto num só conjunto de texturas. */
  async bake(geo: THREE.BufferGeometry, g: BakeGeo, mats: MatSpec[], ao: THREE.Texture | null, o: BakeOpts): Promise<TexSet> {
    const out = o.res,
      res = o.wrap ? Math.round(out * (1 + WRAP)) : out,
      slots: string[] = [],
      names = Object.keys(g.attrs),
      built: Built[] = mats.map((m) => buildShader(m, names, slots)),
      emit = built.some((b) => b.emit),
      abort = () => {
        if (o.signal?.aborted) throw new DOMException('cancelado', 'AbortError');
      };
    const slope = built.some((b) => b.slope);
    // todos os materiais da peça escrevem nas mesmas saídas
    built.forEach((b, i) => {
      if (b.emit === emit && b.slope === slope) return;
      const m = b.emit === emit ? mats[i] : { ...mats[i], layers: [...mats[i].layers, { glsl: 's.emit=s.emit;', p: {} }] };
      built[i] = buildShader(m, names, slots, slope);
    });
    const bg = this.lend(geo, ['position', 'normal', 'uv', 'color']);
    bg.groups = geo.groups;
    const nV = g.position.length / 3;
    bg.setAttribute('st', new THREE.BufferAttribute(g.st ?? new Float32Array(nV * 2), 2));
    for (let k = 0; k < 2; k++)
      if (slots.length > 4 * k) {
        const a = new Float32Array(nV * 4);
        for (let j = 0; j < 4; j++) {
          const s = g.attrs[slots[4 * k + j]];
          if (s) for (let i = 0; i < nV; i++) a[4 * i + j] = s[i];
        }
        bg.setAttribute('a' + k, new THREE.BufferAttribute(a, 4));
      }
    const gt = g.geo.res > 1 ? new THREE.DataTexture(g.geo.data, g.geo.res, g.geo.res) : this.flat;
    if (gt !== this.flat) {
      gt.minFilter = gt.magFilter = THREE.LinearFilter;
      gt.needsUpdate = true;
    }
    const V = (a: number[]) => new THREE.Vector3(...(a as [number, number, number])),
      ms: THREE.RawShaderMaterial[] = [];
    try {
      for (let i = 0; i < built.length; i++) {
        const b = built[i],
          u: Record<string, THREE.IUniform> = {
            tGeo: { value: gt },
            tAO: { value: ao ?? this.white },
            tP0: { value: o.paint?.color ?? null },
            tP1: { value: o.paint?.surf ?? null },
            uPaint: { value: o.paint?.color ? 1 : 0 },
            uBmin: { value: V(g.min) },
            uBsize: { value: V(g.size) },
            uSeed: { value: mats[i].seed ?? 0 },
            uDensity: { value: g.density || 1 },
            uSS: { value: o.ss ?? 4 },
            uHasColor: { value: g.color ? 1 : 0 },
          };
        for (const q of b.uniforms) {
          const c = q.kind === 'color' ? new THREE.Color(q.value) : null;
          u[q.name] = { value: c ? new THREE.Vector3(c.r, c.g, c.b) : q.kind === 'vec3' ? V(q.value ?? [0, 0, 0]) : +q.value };
        }
        if (b.decals.length > 11) throw new BakeError('Máximo de 11 decalques por material: junte as formas num só (Shape aceita união).');
        for (const k of b.decals) {
          const d = mats[i].layers[k].decal!;
          u['uD' + k] = { value: await this.decal(d, Math.min(2048, Math.max(256, res >= 2048 ? 2048 : 1024))) };
          const z = V(d.n),
            y = V(d.up),
            x = new THREE.Vector3().crossVectors(y, z).normalize();
          u['uDM' + k] = { value: new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(d.at)).invert() };
        }
        for (const t of b.tex) u[t.name] = { value: await this.photo(t.id) };
        ms.push(raw(BAKE_VERT, b.frag, u));
      }
      const mesh = new THREE.Mesh(bg, ms),
        sc = new THREE.Scene();
      mesh.frustumCulled = false;
      sc.add(mesh);
      sc.matrixWorldAutoUpdate = false;
      const T = this.temp(res, emit, slope);
      this.log = '';
      this.with(T, () => {
        this.clear();
      });
      this.baking++;
      await this.r.compileAsync(sc, this.cam);
      abort();
      // ladrilhos adaptativos: nunca seguram a GPU por muito tempo
      T.scissorTest = true;
      const slice = o.slice ?? 60;
      let y = 0,
        x = 0,
        first = true,
        h = 0;
      const mips = T.textures.map((t) => t.generateMipmaps);
      T.textures.forEach((t) => (t.generateMipmaps = false));
      while (y < res) {
        const want = Math.max(64, Math.min(res, Math.ceil(Math.sqrt(Math.max(4096, this.speed * slice * (first ? 0.5 : 1))) / 64) * 64));
        if (x === 0) h = Math.min(want, res - y);
        const w = Math.min(Math.max(want, 64), res - x);
        T.scissor.set(x, y, w, h);
        const t0 = performance.now();
        this.with(T, () => this.r.render(sc, this.cam));
        if (this.log) throw new BakeError(this.explain(built));
        await this.sync();
        const dt = Math.max(0.5, performance.now() - t0);
        if (!first) this.speed += ((w * h) / dt - this.speed) * 0.5;
        else this.speed = Math.min(this.speed, (w * h) / dt);
        first = false;
        abort();
        x += w;
        if (x >= res) {
          x = 0;
          y += h;
        }
      }
      T.scissorTest = false;
      T.textures.forEach((t, i) => (t.generateMipmaps = mips[i]));
      const T1 = o.wrap ? this.wrap(T, out, emit, slope) : T,
        np = o.wrap ? this.normals(null, T1, g, out, slope) : this.normals(geo, T, g, res, slope);
      this.mip(T1);
      abort();
      const F = new THREE.WebGLRenderTarget(out, out, {
        count: emit ? 4 : 3,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
        anisotropy: Math.min(8, this.r.capabilities.getMaxAnisotropy()),
      });
      F.textures[0].colorSpace = THREE.SRGBColorSpace;
      if (emit) F.textures[3].type = THREE.HalfFloatType;
      const fm = this.once('fin' + emit, () =>
        raw(FS_VERT, FINISH_FRAG(emit), {
          tC: { value: null },
          tO: { value: null },
          tN: { value: null },
          tA: { value: null },
          tE: { value: null },
        }),
      );
      if (o.wrap) for (const t of F.textures) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      fm.uniforms.tC.value = T1.textures[0];
      fm.uniforms.tO.value = T1.textures[1];
      fm.uniforms.tN.value = np.texture;
      fm.uniforms.tA.value = ao ?? this.white;
      if (emit) fm.uniforms.tE.value = T1.textures[3];
      this.full(fm, F);
      if (o.signal?.aborted) {
        F.dispose();
        abort();
      }
      return {
        res: out,
        map: F.textures[0],
        orm: F.textures[1],
        normal: F.textures[2],
        emissive: emit ? F.textures[3] : null,
        rt: F,
        dispose: () => F.dispose(),
      };
    } finally {
      this.baking = 0;
      ms.forEach((m) => this.keep(m));
      if (gt !== this.flat) gt.dispose();
      this.giveBack(bg, geo);
    }
  }
  /**
   * Mapa normal de uma malha leve que divide o UV com a detalhada: cada texel guarda a direção da superfície detalhada, vista da
   * leve. Os outros canais (oclusão fina e translucidez) passam como estão. slack: quanto a leve se afasta da detalhada, em metros.
   * twin: os lados gêmeos da peça dividem os mesmos pontos.
   */
  retarget(
    hi: THREE.BufferGeometry,
    low: { position: Float32Array; normal: Float32Array; tangent: Float32Array; uv: Float32Array; index: Uint32Array },
    t: TexSet,
    slack = 0,
    twin = false,
  ): THREE.WebGLRenderTarget {
    const res = t.res,
      half = (mips = true) =>
        new THREE.WebGLRenderTarget(res, res, {
          type: THREE.HalfFloatType,
          depthBuffer: false,
          generateMipmaps: mips,
          minFilter: mips ? THREE.LinearMipmapNearestFilter : THREE.NearestFilter,
          magFilter: mips ? THREE.LinearFilter : THREE.NearestFilter,
        }),
      A = half(),
      B = half(),
      L = half(false),
      ball = new THREE.Box3()
        .setFromBufferAttribute(hi.getAttribute('position') as THREE.BufferAttribute)
        .getBoundingSphere(new THREE.Sphere()),
      box = new THREE.Vector4(...ball.center.toArray(), ball.radius || 1),
      out = new THREE.WebGLRenderTarget(res, res, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter }),
      g = new THREE.BufferGeometry(),
      h = this.lend(hi, ['position', 'normal', 'uv', 'tangent']),
      s = new THREE.Scene(),
      m = new THREE.Mesh();
    g.setAttribute('position', new THREE.BufferAttribute(low.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(low.normal, 3));
    g.setAttribute('tangent', new THREE.BufferAttribute(low.tangent, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(low.uv, 2));
    g.setIndex(new THREE.BufferAttribute(low.index, 1));
    m.frustumCulled = false;
    s.add(m);
    const draw = (q: THREE.BufferGeometry, k: THREE.Material, rt: THREE.WebGLRenderTarget) => {
        m.geometry = q;
        m.material = k;
        this.with(rt, () => {
          this.clear();
          this.r.render(s, this.cam);
        });
      },
      a = this.once('alta', () => raw(UV_VERT, HIGH_FRAG, { tN: { value: null } })),
      w = this.once('lugar', () => raw(UV_VERT, PLACE_FRAG, { uBox: { value: null } })),
      b = this.once('leve', () =>
        raw(UV_VERT, LOW_FRAG, {
          tO: { value: null },
          tP: { value: null },
          uBox: { value: null },
          uTol: { value: 0 },
          uTwin: { value: 0 },
        }),
      ),
      c = this.once('chata', () => raw(FS_VERT, FLAT_FRAG, { tO: { value: null }, tN: { value: null } }));
    a.uniforms.tN.value = c.uniforms.tN.value = t.normal;
    draw(h, a, A);
    w.uniforms.uBox.value = b.uniforms.uBox.value = box;
    draw(h, w, L);
    b.uniforms.tO.value = A.texture;
    b.uniforms.tP.value = L.texture;
    b.uniforms.uTol.value = 2 * slack + 0.003 * box.w + 1e-4;
    b.uniforms.uTwin.value = +twin;
    draw(g, b, B);
    c.uniforms.tO.value = B.texture;
    this.full(c, out);
    a.uniforms.tN.value = b.uniforms.tO.value = b.uniforms.tP.value = c.uniforms.tO.value = c.uniforms.tN.value = null;
    this.giveBack(h, hi);
    g.dispose();
    A.dispose();
    B.dispose();
    L.dispose();
    return out;
  }
  private explain(b: Built[]) {
    const l = this.log;
    this.log = '';
    for (const q of b) {
      const e = explain(l, q.labels);
      if (e) return 'O shader do material não compilou:\n' + e;
    }
    return l;
  }
  /** fecha o quadro: a parte assada além do fim se funde com o começo */
  private wrap(T: THREE.WebGLRenderTarget, res: number, emit: boolean, slope: boolean) {
    const o = this.temp(res, emit, slope),
      m = this.once(`volta${emit}${slope}`, () =>
        raw(FS_VERT, WRAP_FRAG(emit, slope), { t: { value: [] }, uN: { value: 0 }, uB: { value: 0 } }),
      );
    m.uniforms.t.value = T.textures;
    m.uniforms.uN.value = res;
    m.uniforms.uB.value = T.width - res;
    this.full(m, o);
    return o;
  }
  /** relevo em mapa normal; sem geometria, trata a textura inteira como um quadro que se repete */
  private normals(geo: THREE.BufferGeometry | null, T: THREE.WebGLRenderTarget, g: BakeGeo, res: number, slope: boolean) {
    const k = 'n' + res;
    let t = this.temps.get(k);
    if (!t) {
      t = new THREE.WebGLRenderTarget(res, res, {
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapNearestFilter,
        magFilter: THREE.LinearFilter,
      });
      this.temps.set(k, t);
    }
    const m = this.once('nrm' + slope + !geo, () =>
      raw(geo ? NRM_VERT : TILE_VERT, geo ? NORMAL_FRAG(slope) : TILE_NORMAL(slope), {
        tH: { value: null },
        tO: { value: null },
        tS: { value: null },
        uTexel: { value: 1 },
      }),
    );
    m.uniforms.tH.value = T.textures[2];
    m.uniforms.tO.value = T.textures[1];
    if (slope) m.uniforms.tS.value = T.textures[T.textures.length - 1];
    m.uniforms.uTexel.value = 1 / (res * (g.density || 1));
    if (!geo) {
      const k = 1 / (1 + WRAP);
      m.uniforms.uM = { value: new THREE.Vector2(g.size[0] * k, g.size[1] * k) };
      m.uniforms.uTexel.value = (g.size[0] * k) / res;
      this.full(m, t);
      return t;
    }
    const b = this.lend(geo, ['position', 'uv']);
    b.setAttribute('metric', new THREE.BufferAttribute(g.metric, 2));
    const me = new THREE.Mesh(b, m),
      s = new THREE.Scene();
    me.frustumCulled = false;
    s.add(me);
    this.with(t, () => {
      this.clear();
      this.r.render(s, this.cam);
    });
    this.giveBack(b, geo);
    return t;
  }
  /** gera mips das texturas temporárias (usados para preencher as sobras entre ilhas) */
  mip(T: THREE.WebGLRenderTarget) {
    const gl = this.r.getContext() as WebGL2RenderingContext,
      p = this.r.properties as any;
    T.textures.forEach((t) => {
      if (!t.generateMipmaps) return;
      const w = p.get(t).__webglTexture;
      if (!w) return;
      this.r.state.bindTexture(gl.TEXTURE_2D, w);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.r.state.unbindTexture();
    });
  }
}
