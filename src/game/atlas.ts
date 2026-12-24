/** Passa cor, relevo, brilho e metal das peças detalhadas para a textura única da malha de jogo. */
import * as THREE from 'three';
import { type Baker, FS_VERT, type TexSet, raw } from '../material/baker.ts';
import type { MatSpec } from '../material/spec.ts';
import type { High, Low } from './low.ts';
import { type Band, TILE } from './match.ts';

export interface Slot {
  /** qual textura de origem */ asset: number;
  /** nível de redução da textura de origem para ficar do tamanho do ponto do atlas */ lod: number;
  mat: MatSpec;
}
export interface AtlasIn {
  low: Low;
  high: High;
  res: number;
  slots: Slot[];
  /** textura de origem de cada peça */ assetOf: number[];
  /** abre a textura de origem; drop a devolve */ source: (i: number) => Promise<{ tex: TexSet; drop: () => void }>;
  assets: number;
  /** grupo que se mexe junto, por peça: um não escurece o outro */ rigid: number[];
  /** faixa casada pelos processos de cálculo */ band: (x: number, y: number, w: number, h: number) => Promise<Band>;
  /** alguma textura de origem brilha */ glow: boolean;
  dirs?: number;
  say?: (s: string, k: number) => void;
}

const oct = (x: number, y: number, z: number): [number, number] => {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  x /= l;
  y /= l;
  if (z >= 0) return [x, y];
  return [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
};
const grid = (n: number, w: number) => Math.max(1, Math.ceil(n / w));
const float = (d: Float32Array, w: number, h: number) => {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
};

/** normais e tangentes da malha leve, sem normalizar, como os motores interpolam */
const BASE_VERT =
  'precision highp float; in vec3 normal; in vec2 uv; in vec4 tangent; uniform vec4 uBox; out vec3 vN; out vec4 vT; void main(){ vN=normal; vT=tangent; gl_Position=vec4((uv*uBox.z-uBox.xy)/uBox.w*2.0-1.0,0.0,1.0); }';
const BASE_FRAG =
  'precision highp float; in vec3 vN; in vec4 vT; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ o0=vec4(vN,1.0); o1=vec4(vT.xyz,vT.w<0.0?-1.0:1.0); }';
const TILE_VERT =
  'precision highp float; in vec2 position; uniform float uRes; void main(){ gl_Position=vec4(position/uRes*2.0-1.0,0.0,1.0); }';
const MOVE_FRAG = (
  emit: boolean,
) => /* glsl */ `precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform usampler2D tM; uniform sampler2D tI; uniform sampler2D tV; uniform sampler2D tS; uniform sampler2D tN; uniform sampler2D tT; uniform sampler2D tC; uniform sampler2D tO; uniform sampler2D tX; ${emit ? 'uniform sampler2D tE;' : ''}
uniform ivec2 uOff; uniform float uAsset; uniform float uGlow;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; ${emit ? 'layout(location=3) out vec4 o3;' : ''}
vec4 V(int i, int k){ return texelFetch(tV,ivec2((i&1023)*2+k,i>>10),0); }
vec3 oct(vec2 e){ vec3 v=vec3(e,1.0-abs(e.x)-abs(e.y)); if(v.z<0.0) v.xy=(1.0-abs(v.yx))*vec2(v.x>=0.0?1.0:-1.0,v.y>=0.0?1.0:-1.0); return normalize(v); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy)-uOff; uvec4 m=texelFetch(tM,p,0); if((m.y&0x8000u)==0u) discard;
  int t=int(m.x)|(int(m.y&0x7fffu)<<16); vec4 ix=texelFetch(tI,ivec2(t&2047,t>>11),0); int a=int(ix.x), b=int(ix.y), c=int(ix.z);
  vec4 A1=V(a,1); int sl=int(A1.w+0.5); vec4 s0=texelFetch(tS,ivec2(sl&255,(sl>>8)*2),0); if(abs(s0.x-uAsset)>0.5) discard; vec4 s1=texelFetch(tS,ivec2(sl&255,(sl>>8)*2+1),0);
  float v=float(m.z)/65535.0, w=float(m.w)/65535.0, u=1.0-v-w;
  vec4 A0=V(a,0), B0=V(b,0), C0=V(c,0), B1=V(b,1), C1=V(c,1); vec2 uv=A0.xy*u+B0.xy*v+C0.xy*w;
  vec3 N=normalize(oct(A0.zw)*u+oct(B0.zw)*v+oct(C0.zw)*w), T=oct(A1.xy)*u+oct(B1.xy)*v+oct(C1.xy)*w; T=normalize(T-N*dot(N,T)); vec3 Bt=cross(N,T)*A1.z;
  vec4 col=textureLod(tC,uv,s0.y), orm=textureLod(tO,uv,s0.y), nx=textureLod(tX,uv,s0.y); vec3 q=vec3(nx.xy*2.0-1.0,0.0); q.z=sqrt(max(0.0,1.0-dot(q.xy,q.xy))); vec3 W=T*q.x+Bt*q.y+N*q.z;
  /* base da malha leve: na borda da ilha usa a do vizinho de dentro */
  vec4 n0=texelFetch(tN,p,0), t0=texelFetch(tT,p,0); if(n0.w<0.5){ float bd=9.0; ivec2 z=textureSize(tN,0)-1; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 r=clamp(p+ivec2(x,y),ivec2(0),z); vec4 k=texelFetch(tN,r,0); float d=float(x*x+y*y); if(k.w>0.5&&d<bd){ bd=d; n0=k; t0=texelFetch(tT,r,0); } } if(bd>8.5){ n0=vec4(N,1.0); t0=vec4(T,A1.z); } }
  vec3 vN=n0.xyz, vT=t0.xyz, vB=t0.w*cross(vN,vT); vec3 r0=cross(vB,vN), r1=cross(vN,vT), r2=cross(vT,vB); float det=dot(vT,r0); vec3 r=vec3(dot(r0,W),dot(r1,W),dot(r2,W))*sign(det); r=length(r)>1e-9?normalize(r):vec3(0,0,1); r.z=max(r.z,0.04); r=normalize(r);
  float cc=s0.z*orm.a*0.75; o0=vec4(col.rgb,col.a*s1.x); o1=vec4(1.0,mix(orm.g,s0.w,cc),orm.b,orm.r); o2=vec4(r.xy*0.5+0.5,nx.b,nx.a); ${emit ? 'o3=vec4(uGlow>0.5?textureLod(tE,uv,s0.y).rgb*s1.y:vec3(0),1.0);' : ''} }`;
const END_FRAG = (
  emit: boolean,
) => /* glsl */ `precision highp float; precision highp sampler2D; in vec2 vUv; uniform sampler2D tC; uniform sampler2D tO; uniform sampler2D tN; uniform sampler2D tA; ${emit ? 'uniform sampler2D tE;' : ''}
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; ${emit ? 'layout(location=3) out vec4 o3;' : ''}
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), s=textureSize(tO,0); vec4 c=texelFetch(tC,p,0), o=texelFetch(tO,p,0), n=texelFetch(tN,p,0); vec4 a=texture(tA,vUv); ${emit ? 'vec4 e=texelFetch(tE,p,0);' : ''}
  if(o.r<0.5){ bool ok=false; for(int r=1;r<=4&&!ok;r++) for(int y=-r;y<=r&&!ok;y++) for(int x=-r;x<=r&&!ok;x++){ if(max(abs(x),abs(y))!=r) continue; ivec2 q=clamp(p+ivec2(x,y),ivec2(0),s-1); vec4 k=texelFetch(tO,q,0); if(k.r>0.5){ ok=true; o=k; c=texelFetch(tC,q,0); n=texelFetch(tN,q,0); ${emit ? 'e=texelFetch(tE,q,0);' : ''} } }
    if(!ok) for(float l=1.0;l<13.0;l+=1.0){ vec4 k=textureLod(tO,vUv,l); if(k.r>0.08){ o=k/k.r; c=textureLod(tC,vUv,l)/k.r; n=textureLod(tN,vUv,l)/k.r; ${emit ? 'e=textureLod(tE,vUv,l)/k.r;' : ''} break; } } }
  o0=c; o1=vec4(min(a.r,o.a),o.g,o.b,1.0); o2=n; ${emit ? 'o3=vec4(e.rgb,1.0);' : ''} }`;

export async function bakeAtlas(B: Baker, o: AtlasIn): Promise<TexSet> {
  const { low, high, res } = o,
    say = o.say ?? (() => {}),
    R = B.r,
    BL = Math.min(res, 2048),
    nb = res / BL,
    emit = o.glow;
  // dados da malha detalhada
  const nV = high.position.length / 3,
    nT = high.index.length / 3,
    vh = grid(nV, 1024),
    V = new Float32Array(2048 * vh * 4),
    ih = grid(nT, 2048),
    X = new Float32Array(2048 * ih * 4);
  for (let i = 0; i < nV; i++) {
    const [a, b] = oct(high.normal[3 * i], high.normal[3 * i + 1], high.normal[3 * i + 2]),
      [c, d] = oct(high.tangent[4 * i], high.tangent[4 * i + 1], high.tangent[4 * i + 2]);
    V.set([high.uv[2 * i], high.uv[2 * i + 1], a, b, c, d, high.tangent[4 * i + 3] < 0 ? -1 : 1, high.slot[i]], 8 * i);
  }
  for (let t = 0; t < nT; t++) X.set([high.index[3 * t], high.index[3 * t + 1], high.index[3 * t + 2], 0], 4 * t);
  const sh = grid(o.slots.length, 256),
    S = new Float32Array(256 * sh * 2 * 4);
  o.slots.forEach((s, i) => {
    const p = s.mat.phys,
      k = 4 * ((i & 255) + 256 * 2 * (i >> 8));
    S.set([s.asset, s.lod, p.clearcoat ?? 0, p.clearcoatRoughness ?? 0.03], k);
    S.set([1 - 0.78 * (p.transmission ?? 0), p.emissiveIntensity ?? 1, 0, 0], k + 4 * 256);
  });
  const tV = float(V, 2048, vh),
    tI = float(X, 2048, ih),
    tS = float(S, 256, sh * 2),
    trash: { dispose(): void }[] = [tV, tI, tS];
  try {
    // 1. casamento, em faixas divididas entre os processos
    const blocks: { x: number; y: number; map: Uint16Array; tiles: Map<number, number[]> }[] = [];
    let done = 0;
    const STEP = 128,
      total = (nb * nb * BL) / STEP;
    for (let by = 0; by < nb; by++)
      for (let bx = 0; bx < nb; bx++) {
        const b = { x: bx * BL, y: by * BL, map: new Uint16Array(BL * BL * 4), tiles: new Map<number, number[]>() };
        blocks.push(b);
        const jobs: Promise<void>[] = [];
        for (let y = 0; y < BL; y += STEP)
          jobs.push(
            o.band(b.x, b.y + y, BL, STEP).then((r) => {
              b.map.set(r.map, y * BL * 4);
              const tw = BL / TILE;
              for (let i = 0; i < r.tiles.length; i += 2) {
                const a = o.assetOf[r.tiles[i + 1]],
                  g = r.tiles[i] + (y / TILE) * tw;
                let l = b.tiles.get(a);
                if (!l) b.tiles.set(a, (l = []));
                if (!l.includes(g)) l.push(g);
              }
              say('Casando os detalhes', (++done / total) * 0.55);
            }),
          );
        await Promise.all(jobs);
      }
    // 2. base da malha leve, por bloco
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(low.position, 3));
    lg.setAttribute('normal', new THREE.BufferAttribute(low.normal, 3));
    lg.setAttribute('uv', new THREE.BufferAttribute(low.uv, 2));
    lg.setAttribute('tangent', new THREE.BufferAttribute(low.tangent, 4));
    const own = new Uint32Array(low.own.length * 3);
    low.own.forEach((t, i) => own.set(low.index.subarray(3 * t, 3 * t + 3), 3 * i));
    lg.setIndex(new THREE.BufferAttribute(own, 1));
    trash.push(lg);
    // o desenho é na textura: limites no espaço não importam
    lg.boundingSphere = new THREE.Sphere();
    const bm = raw(BASE_VERT, BASE_FRAG, { uBox: { value: new THREE.Vector4() } }),
      bs = new THREE.Scene(),
      bmesh = new THREE.Mesh(lg, bm);
    bmesh.frustumCulled = false;
    bs.add(bmesh);
    trash.push(bm);
    const gpu = blocks.map((b) => {
      const m = new THREE.DataTexture(b.map, BL, BL, THREE.RGBAIntegerFormat, THREE.UnsignedShortType);
      m.internalFormat = 'RGBA16UI' as any;
      m.minFilter = m.magFilter = THREE.NearestFilter;
      m.needsUpdate = true;
      const G = new THREE.WebGLRenderTarget(BL, BL, {
        count: 2,
        type: THREE.HalfFloatType,
        depthBuffer: false,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      });
      bm.uniforms.uBox.value.set(b.x, b.y, res, BL);
      B.with(G, () => {
        B.clear();
        R.render(bs, B.cam);
      });
      trash.push(m, G);
      return { m, G };
    });
    // 3. uma passada por textura de origem, só nos ladrilhos em que ela aparece
    const T = new THREE.WebGLRenderTarget(res, res, {
      count: emit ? 4 : 3,
      depthBuffer: false,
      minFilter: THREE.LinearMipmapNearestFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
    });
    trash.push(T);
    T.textures[0].colorSpace = THREE.SRGBColorSpace;
    if (emit) T.textures[3].type = THREE.HalfFloatType;
    T.textures.forEach((t) => (t.generateMipmaps = false));
    B.with(T, () => B.clear());
    const mv = raw(TILE_VERT, MOVE_FRAG(emit), {
      uRes: { value: res },
      tM: { value: null },
      tI: { value: tI },
      tV: { value: tV },
      tS: { value: tS },
      tN: { value: null },
      tT: { value: null },
      tC: { value: null },
      tO: { value: null },
      tX: { value: null },
      tE: { value: null },
      uOff: { value: new THREE.Vector2() },
      uAsset: { value: 0 },
      uGlow: { value: 0 },
    });
    trash.push(mv);
    for (let a = 0; a < o.assets; a++) {
      if (!blocks.some((b) => b.tiles.has(a))) continue;
      const s = await o.source(a);
      try {
        const u = mv.uniforms;
        u.tC.value = s.tex.map;
        u.tO.value = s.tex.orm;
        u.tX.value = s.tex.normal;
        u.tE.value = s.tex.emissive;
        u.uGlow.value = s.tex.emissive ? 1 : 0;
        u.uAsset.value = a;
        blocks.forEach((b, i) => {
          const L = b.tiles.get(a);
          if (!L) return;
          const q = new Float32Array(L.length * 12),
            tw = BL / TILE;
          L.forEach((g, k) => {
            const x = b.x + (g % tw) * TILE,
              y = b.y + Math.floor(g / tw) * TILE,
              x1 = x + TILE,
              y1 = y + TILE;
            q.set([x, y, x1, y, x1, y1, x, y, x1, y1, x, y1], 12 * k);
          });
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(q, 2));
          g.boundingSphere = new THREE.Sphere();
          const me = new THREE.Mesh(g, mv),
            sc = new THREE.Scene();
          me.frustumCulled = false;
          sc.add(me);
          u.tM.value = gpu[i].m;
          u.tN.value = gpu[i].G.textures[0];
          u.tT.value = gpu[i].G.textures[1];
          u.uOff.value.set(b.x, b.y);
          B.with(T, () => R.render(sc, B.cam));
          g.dispose();
        });
        await B.sync();
      } finally {
        s.drop();
      }
      say('Passando as texturas', 0.55 + (0.25 * (a + 1)) / o.assets);
    }
    gpu.forEach((g) => {
      g.m.dispose();
      g.G.dispose();
    });
    T.textures.forEach((t) => (t.generateMipmaps = true));
    B.mip(T);
    // 4. sombra de contato do modelo inteiro, um grupo móvel de cada vez
    say('Sombras de contato', 0.82);
    const ar = Math.min(1024, res),
      AO = new THREE.WebGLRenderTarget(ar, ar, { depthBuffer: false });
    trash.push(AO);
    {
      const c = new THREE.Color(),
        al = R.getClearAlpha();
      R.getClearColor(c);
      B.with(AO, () => {
        R.setClearColor(0xffffff, 1);
        R.clear(true, false, false);
      });
      R.setClearColor(c, al);
      const cm = raw(
        FS_VERT,
        'precision highp float; precision highp sampler2D; in vec2 vUv; uniform sampler2D t; out vec4 o; void main(){ o=texture(t,vUv); }',
        { t: { value: null } },
        {
          blending: THREE.CustomBlending,
          blendEquation: THREE.MinEquation,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          transparent: true,
        },
      );
      trash.push(cm);
      const opaque = new Uint8Array(low.index.length / 3);
      for (const g of low.groups) if (g.cls === 0) opaque.fill(1, g.start / 3, (g.start + g.count) / 3);
      for (const k of new Set(o.rigid)) {
        const all: number[] = [],
          cast: number[] = [],
          lo = [Infinity, Infinity, Infinity],
          hi = [-Infinity, -Infinity, -Infinity];
        for (let t = 0; t < low.tag.length; t++) {
          if (o.rigid[low.tag[t]] !== k) continue;
          for (let j = 0; j < 3; j++) {
            const v = low.index[3 * t + j];
            all.push(v);
            if (opaque[t]) cast.push(v);
            for (let c = 0; c < 3; c++) {
              const x = low.position[3 * v + c];
              if (x < lo[c]) lo[c] = x;
              if (x > hi[c]) hi[c] = x;
            }
          }
        }
        if (!all.length) continue;
        const mk = (ix: number[]) => {
            const g = new THREE.BufferGeometry();
            for (const n of ['position', 'normal', 'uv', 'tangent']) g.setAttribute(n, lg.getAttribute(n));
            g.setIndex(new THREE.BufferAttribute(Uint32Array.from(ix), 1));
            return g;
          },
          ga = mk(all),
          gc = mk(cast.length ? cast : all),
          r = await B.ambient(ga, { min: lo as any, size: hi.map((x, i) => x - lo[i]) as any }, { res: ar, dirs: o.dirs ?? 96, cast: gc });
        cm.uniforms.t.value = r.texture;
        B.full(cm, AO);
        r.dispose();
        for (const g of [ga, gc]) {
          for (const n of Object.keys(g.attributes)) g.deleteAttribute(n);
          g.dispose();
        }
      }
    }
    // 5. sobras entre ilhas e mapas finais
    say('Acabamento', 0.95);
    const F = new THREE.WebGLRenderTarget(res, res, {
      count: emit ? 4 : 3,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      anisotropy: Math.min(8, R.capabilities.getMaxAnisotropy()),
    });
    F.textures[0].colorSpace = THREE.SRGBColorSpace;
    if (emit) F.textures[3].type = THREE.HalfFloatType;
    const fm = raw(FS_VERT, END_FRAG(emit), {
      tC: { value: T.textures[0] },
      tO: { value: T.textures[1] },
      tN: { value: T.textures[2] },
      tA: { value: AO.texture },
      tE: { value: emit ? T.textures[3] : null },
    });
    trash.push(fm);
    B.full(fm, F);
    await B.sync();
    return {
      res,
      map: F.textures[0],
      orm: F.textures[1],
      normal: F.textures[2],
      emissive: emit ? F.textures[3] : null,
      rt: F,
      dispose: () => F.dispose(),
    };
  } finally {
    trash.forEach((t) => t.dispose());
  }
}
