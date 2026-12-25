import { LEAF_LIB } from './foliage.ts';
import { LIB } from './glsl.ts';
import { LAYERS } from './library.ts';
import type { MatSpec, LayerSpec } from './spec.ts';

export interface Built {
  frag: string;
  uniforms: { name: string; kind: 'float' | 'vec3' | 'color'; value: any; layer: number; param: string }[];
  attrs: string[];
  decals: number[];
  tex: { name: string; id: string }[];
  emit: boolean;
  /** tem mapa de relevo pronto (inclinação em vez de altura) */ slope: boolean;
  labels: string[];
  key: string;
}
export const BAKE_VERT = /* glsl */ `
precision highp float; precision highp int;
in vec3 position; in vec3 normal; in vec2 uv; in vec2 st; in vec3 color; in vec4 a0; in vec4 a1;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec2 vSt; out vec3 vC; out vec4 vA0; out vec4 vA1; uniform float uHasColor;
void main(){ vP=position; vN=normal; vUv=uv; vSt=st; vC=uHasColor>0.5?color:vec3(1.0); vA0=a0; vA1=a1; gl_Position=vec4(uv*2.0-1.0,0.0,1.0); }`;
export const labelOf = (l: LayerSpec) => l.label ?? (l.id ? LAYERS[l.id]?.l : l.decal ? 'Decalque' : 'Camada própria') ?? l.id ?? '?';

/** Monta o fragment shader do material inteiro (todas as camadas) para assar no espaço UV. */
export function buildShader(m: MatSpec, attrNames: string[], attrs: string[] = [], slope = false): Built {
  const uniforms: Built['uniforms'] = [],
    tex: Built['tex'] = [],
    decals: number[] = [],
    labels: string[] = [];
  let fns = '',
    main = '',
    emit = false;
  const slot = (nm: string) => {
      if (!attrNames.includes(nm)) return '0.0';
      let i = attrs.indexOf(nm);
      if (i < 0) {
        if (attrs.length >= 8) return '0.0';
        i = attrs.length;
        attrs.push(nm);
      }
      return `gA${i >> 2}.${'xyzw'[i & 3]}`;
    },
    fixAttr = (s: string) => s.replace(/attr\(\s*['"]?(\w+)['"]?\s*\)/g, (_, n) => slot(n));
  m.layers.forEach((l, i) => {
    labels[i] = labelOf(l);
    if (l.on === false) return;
    const def = l.id ? LAYERS[l.id] : undefined;
    let src = l.glsl ?? def?.g ?? '';
    const coords = l.coords ?? def?.coords ?? 'box',
      P: Record<string, any> = {};
    if (def) for (const k in def.p) P[k] = def.p[k].v;
    Object.assign(P, l.p);
    if (l.decal) {
      decals.push(i);
      const d = l.decal;
      src = `vec4 q=uDM${i}*vec4(${d.flat ? `attr(${d.flat[0]}),attr(${d.flat[1]}),0.0` : 'P'},1.0); ${d.wrap === 'cyl' ? `float ca=atan(q.x,q.z), cr=${f(d.radius ?? 0.1)}; vec3 d=vec3(ca*cr/${f(d.size[0])},q.y/${f(d.size[1])},(length(q.xz)-cr)/${f(d.depth)}); float fc=dot(normalize(vec3(q.x,0.0,q.z)),mat3(uDM${i})*N);` : `vec3 d=q.xyz/vec3(${f(d.size[0])},${f(d.size[1])},${f(d.depth)}); float fc=${d.flat ? '1.0' : `(mat3(uDM${i})*N).z`};`}
      if(abs(d.x)<0.5&&abs(d.y)<0.5&&abs(d.z)<0.5&&fc>${f(d.facing ?? 0.15)}){ vec4 t=texture(uD${i},d.xy+0.5); float k=t.a; vec3 tc=toLinear(t.rgb/max(t.a,0.004)); ${d.color ? 'tc=$color;' : ''} s.color=mix(s.color,tc,k); ${d.rough !== undefined ? 's.rough=mix(s.rough,$rough,k);' : ''} ${d.metal !== undefined ? 's.metal=mix(s.metal,$metal,k);' : ''} ${d.height ? 's.height+=$height*k;' : ''} }`;
      if (d.color) P.color = d.color;
      if (d.rough !== undefined) P.rough = d.rough;
      if (d.metal !== undefined) P.metal = d.metal;
      if (d.height) P.height = d.height;
    }
    if (l.tex) {
      const T = l.tex,
        t = (k: 'color' | 'orm' | 'emit' | 'normal') => {
          const nm = `uT${i}_${k}`;
          tex.push({ name: nm, id: T[k]! });
          return `texture(${nm},ST)`;
        };
      src = `s.color=${T.color ? `$color*toLinear(${t('color')}.rgb)` : '$color'}; ${T.color ? `s.alpha=texture(uT${i}_color,ST).a;` : ''} ${T.orm ? `vec3 q=${t('orm')}.rgb; s.rough=$rough*q.g; s.metal=$metal*q.b;` : 's.rough=$rough; s.metal=$metal;'} ${T.emit ? `s.emit=$emit*toLinear(${t('emit')}.rgb);` : ''}`;
      // mapa de relevo pronto: vira inclinação do plano tangente e soma com o relevo das outras camadas
      if (T.normal) {
        slope = true;
        src += ` { vec3 q=${t('normal')}.xyz*2.0-1.0; q.xy*=$bump; gSl=-(q.x*gTs${T.up === -1 ? '-' : '+'}q.y*gTt)/max(q.z,0.2); }`;
      }
    }
    const use = (s: string) =>
      s.replace(/\$(\w+)/g, (_, k) => {
        const nm = `u${i}_${k}`;
        if (k === 'axisC') {
          if (!uniforms.some((u) => u.name === nm)) uniforms.push({ name: nm, kind: 'vec3', value: P.axisC ?? null, layer: i, param: k });
          return nm;
        }
        if (!(k in P)) throw new Error(`Camada ${i + 1} (${labels[i]}): use de $${k} sem valor. Passe {${k}: …} nos parâmetros.`);
        if (!uniforms.some((u) => u.name === nm)) {
          const v = P[k];
          uniforms.push({
            name: nm,
            kind: typeof v === 'string' ? 'color' : Array.isArray(v) ? 'vec3' : 'float',
            value: v,
            layer: i,
            param: k,
          });
        }
        return nm;
      });
    if (/\.emit\b/.test(src)) emit = true;
    if (/\bgSl\b/.test(src)) slope = true;
    const body = fixAttr(use(src)),
      mask = l.mask ? fixAttr(use(l.mask)) : '1.0',
      op = f(l.opacity ?? 1);
    fns += `\nvoid layer${i}(inout Surf s){ vec2 S=${COORD[coords]};\n#line 1 ${i + 1}\n${body}\n}\nfloat mask${i}(Surf s){ vec2 S=${COORD[coords]};\n#line 1 ${100 + i}\nreturn float(${mask}); }\n#line 1 0\n`;
    main += l.mask || (l.opacity ?? 1) < 1 ? `{ Surf a=s; layer${i}(a); s=mixSurf(s,a,sat(mask${i}(s))*${op}); }\n` : `layer${i}(s);\n`;
  });
  const decl =
    uniforms.map((u) => `uniform ${u.kind === 'float' ? 'float' : 'vec3'} ${u.name};`).join('\n') +
    decals.map((i) => `\nuniform sampler2D uD${i}; uniform mat4 uDM${i};`).join('') +
    tex.map((t) => `\nuniform sampler2D ${t.name};`).join('');
  const frag = `precision highp float; precision highp int; precision highp sampler2D;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec2 vSt; in vec3 vC; in vec4 vA0; in vec4 vA1;
uniform sampler2D tGeo; uniform sampler2D tAO; uniform sampler2D tP0; uniform sampler2D tP1; uniform float uPaint; uniform vec3 uBmin; uniform vec3 uBsize; uniform float uSeed; uniform float uDensity; uniform int uSS;
${decl}
vec3 P,N,BB,SZ,VC; vec2 ST,UVM; float AO,EDGE,CAV,CURV,SEED; vec4 gA0,gA1; vec3 gTs,gTt,gSl;
${LIB}${/\b(sprig|leafW)\(/.test(fns) ? LEAF_LIB : ''}
vec2 boxUV(vec3 p, vec3 n){ vec3 a=abs(n); if(a.y>=a.x&&a.y>=a.z) return vec2(p.x,-p.z*sign(n.y)); if(a.x>=a.z) return vec2(-p.z*sign(n.x),p.y); return vec2(p.x*sign(n.z),p.y); }
vec2 cylUV(vec3 p){ float r=length(vec2(uBsize.x,uBsize.z))*0.35355; return vec2(atan(p.x,p.z)*r,p.y); }
${fns}
Surf evalAll(){ Surf s=Surf(vec3(0.6),0.6,0.0,0.0,vec3(0),1.0,1.0);
${main}
if(uPaint>0.5){ vec4 a=texture(tP0,vUv), b=texture(tP1,vUv); if(a.a>0.002){ s.color=mix(s.color,toLinear(a.rgb/a.a),a.a); s.metal=mix(s.metal,0.0,a.a); } if(b.a>0.002){ vec3 q=b.rgb/b.a; s.rough=mix(s.rough,q.r,b.a); s.metal=mix(s.metal,q.g,b.a); } }
return s; }
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out float o2;${emit ? ' layout(location=3) out vec4 o3;' : ''}${slope ? ` layout(location=${emit ? 4 : 3}) out vec2 oS;` : ''}
void main(){
  vec4 g=texture(tGeo,vUv); EDGE=g.r; CAV=g.g; CURV=(g.b*255.0-128.0)/127.0; AO=texture(tAO,vUv).r; VC=vC; ST=vSt; UVM=vUv/uDensity; SZ=uBsize; SEED=uSeed; gA0=vA0; gA1=vA1;
  vec3 dx=dFdx(vP), dy=dFdy(vP), nx=dFdx(vN), ny=dFdy(vN); vec2 sx=dFdx(vSt), sy=dFdy(vSt), ux=dFdx(vUv)/uDensity, uy=dFdy(vUv)/uDensity; Surf r=Surf(vec3(0),0.0,0.0,0.0,vec3(0),0.0,0.0);
  gSl=vec3(0); ${slope ? 'vec3 sl=vec3(0); { float d=sx.x*sy.y-sx.y*sy.x; if(abs(d)>1e-18){ gTs=(dx*sy.y-dy*sx.y)/d; gTt=(dy*sx.x-dx*sy.x)/d; gTs/=max(length(gTs),1e-20); gTt/=max(length(gTt),1e-20); } else { gTs=vec3(0); gTt=vec3(0); } }' : ''}
  if(length(sx)>8.0*length(dx)+1e-5) sx=vec2(0); if(length(sy)>8.0*length(dy)+1e-5) sy=vec2(0);
  TX=max(length(dx),length(dy)); for(int i=0;i<uSS;i++){ vec2 j=uSS==1?vec2(0):vec2(i&1,i>>1)*0.5-0.25+vec2(i>>1,-(i&1))*0.12; P=vP+dx*j.x+dy*j.y; N=normalize(vN+nx*j.x+ny*j.y); ST=vSt+sx*j.x+sy*j.y; UVM=vUv/uDensity+ux*j.x+uy*j.y; BB=(P-uBmin)/max(uBsize,vec3(1e-6)); Surf s=evalAll(); r.color+=max(s.color,0.0); r.rough+=s.rough; r.metal+=s.metal; r.height+=s.height; r.emit+=s.emit; r.alpha+=s.alpha; r.coat+=s.coat;${slope ? ' sl+=gSl;' : ''} }
  float k=1.0/float(uSS); vec3 dth=(hash3(vec3(gl_FragCoord.xy,1.0))-0.5)/255.0; o0=vec4(clamp(r.color*k,0.0,1.0),sat(r.alpha*k)); o1=vec4(1.0,clamp(r.rough*k,0.02,1.0)+dth.x,sat(r.metal*k),sat(r.coat*k)); o2=r.height*k;${emit ? ' o3=vec4(max(r.emit*k,0.0),1.0);' : ''}${slope ? ' sl*=k; oS=vec2(dot(sl,normalize(dx)),dot(sl,normalize(dy)));' : ''}
}`;
  return { frag, uniforms, attrs, decals, tex, emit, slope, labels, key: frag };
}
const COORD: Record<string, string> = {
  box: 'boxUV(P,N)',
  st: 'ST',
  uv: 'UVM',
  cyl: 'cylUV(P)',
  cylx: 'cylUV(P.yxz)',
  cylz: 'cylUV(P.xzy)',
  sph: 'vec2(atan(P.x,P.z),asin(clamp(P.y/max(length(P),1e-6),-1.0,1.0)))*0.5*max(uBsize.x,uBsize.y)',
};
const f = (x: number) => {
  const s = String(+x.toPrecision(8));
  return /[.e]/.test(s) ? s : s + '.0';
};
/** Traduz o log do compilador para "camada N, linha L". */
export function explain(log: string, labels: string[]): string {
  const out: string[] = [];
  for (const ln of log.split('\n')) {
    const q = ln.match(/ERROR:\s*(\d+):(\d+):\s*(.*)/);
    if (!q) continue;
    const i = +q[1];
    out.push(
      i >= 100
        ? `máscara da camada ${i - 99} (${labels[i - 100]}): ${q[3]}`
        : i > 0
          ? `camada ${i} (${labels[i - 1]}), linha ${q[2]}: ${q[3]}`
          : `interno, linha ${q[2]}: ${q[3]}`,
    );
  }
  return out.slice(0, 6).join('\n') || log.trim().slice(0, 400);
}
