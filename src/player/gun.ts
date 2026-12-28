/** A arma montada a partir do pacote: eixos que se mexem, material que sente a luz dos efeitos e os grupos que eles acendem. */
import * as THREE from 'three';
import { FX_LIGHTS, type FxLights } from '../fx/lights.ts';
import type { FxHost, FxNode } from '../fx/render.ts';
import type { PackClip, PackFile, PackTrack } from './pack.ts';

export interface GunMaps {
  cor: THREE.Texture;
  orm: THREE.Texture;
  /** só nas armas que têm luz própria */ luz?: THREE.Texture;
  normal: THREE.Texture;
}
/** o que muda no material enquanto o jogo roda */
export interface GunDials {
  /** 0 = desfeito em lascas, 1 = inteiro */ uForma: THREE.IUniform<number>;
  /** até onde a arma já acendeu, em metros ao longo do cano */ uAcorda: THREE.IUniform<number>;
  /** quanto da luz própria sobra */ uVida: THREE.IUniform<number>;
  /** onde a peça começa nesse eixo */ uAx: THREE.IUniform<number>;
}
export const dials = (ax = 0): GunDials => ({ uForma: { value: 1 }, uAcorda: { value: 9 }, uVida: { value: 1 }, uAx: { value: ax } });

const sub = (s: string, a: string, b: string) => {
  if (!s.includes(a)) throw new Error('O three mudou este trecho do sombreador: ' + a);
  return s.replace(a, b);
};
/** faz um material sentir as luzes dos efeitos (e, com `d`, acender aos poucos e se desfazer em lascas) */
export function receive<M extends THREE.MeshStandardMaterial>(m: M, U: FxLights, d?: GunDials): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFxN: U.uFxN, uFxP: U.uFxP, uFxC: U.uFxC }, d);
    s.fragmentShader = sub(
      sub(s.fragmentShader, '#include <common>', `#include <common>\n${FX_LIGHTS}`),
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
	for ( int i = 0; i < uFxN; i ++ ) { vec3 fl = ( viewMatrix * vec4( uFxP[ i ].xyz, 1.0 ) ).xyz - geometryPosition; float fd = dot( fl, fl ); directLight.direction = fl / sqrt( max( fd, 1e-12 ) ); directLight.color = uFxC[ i ] / ( fd + uFxP[ i ].w ); directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }`,
    );
    if (!d) return;
    s.vertexShader = sub(
      sub(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vPeca;'),
      '#include <begin_vertex>',
      '#include <begin_vertex>\n	vPeca = position;',
    );
    s.fragmentShader = sub(
      s.fragmentShader,
      '#include <common>',
      `#include <common>
uniform float uForma; uniform float uAcorda; uniform float uVida; uniform float uAx; varying vec3 vPeca;
vec3 sorte( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
/* cada lasca tem a sua hora de aparecer; devolve quanto falta para a de agora */
float lasca( vec3 p ) { vec3 c = p * 120.0, id = floor( c ), f = c - id; float best = 9.0, h = 0.0; for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int z = -1; z <= 1; z ++ ) { vec3 g = vec3( x, y, z ), r = g + sorte( id + g ) - f; float q = dot( r, r ); if ( q < best ) { best = q; h = sorte( id + g + 7.7 ).x; } } return h; }`,
    );
    s.fragmentShader = sub(
      s.fragmentShader,
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
	float beira = 0.0; if ( uForma < 1.0 ) { float falta = uForma * 1.12 - lasca( vPeca ); if ( falta < 0.0 ) discard; beira = smoothstep( 0.16, 0.0, falta ); }`,
    );
    s.fragmentShader = sub(
      s.fragmentShader,
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
	float aceso = uAcorda - vPeca.x - uAx; totalEmissiveRadiance *= uVida * smoothstep( 0.0, 0.05, aceso ) * ( 1.0 + 1.8 * exp( - aceso * aceso * 260.0 ) ); totalEmissiveRadiance += vec3( 1.5, 0.5, 3.6 ) * beira;`,
    );
  };
  m.customProgramCacheKey = () => (d ? 'arma-viva' : 'sente-luz');
  return m;
}

const A = new THREE.Vector3(),
  Q = [0, 0, 0, 1];
/** valor de uma trilha num instante, escrito na peça */
function apply(k: PackTrack, t: number, g: THREE.Object3D) {
  const T = k.t,
    n = T.length;
  let lo = 0,
    hi = n - 1;
  if (t <= T[0]) hi = 0;
  else if (t >= T[hi]) lo = hi;
  else
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      T[m] <= t ? (lo = m) : (hi = m);
    }
  const f = lo === hi || k.salto ? 0 : (t - T[lo]) / (T[hi] - T[lo]);
  if (t <= T[0]) lo = 0;
  if (k.de === 'giro') {
    THREE.Quaternion.slerpFlat(Q, 0, k.v, 4 * lo, k.v, 4 * hi, f);
    g.quaternion.fromArray(Q);
    return;
  }
  A.fromArray(k.v, 3 * lo);
  if (f) A.lerp(new THREE.Vector3().fromArray(k.v, 3 * hi), f);
  (k.de === 'em' ? g.position : g.scale).copy(A);
}

export class Gun {
  root: THREE.Group;
  joints = new Map<string, THREE.Group>();
  meshes = new Map<string, THREE.Mesh>();
  /** o que o motor de efeitos enxerga */ nodes = new Map<string, FxNode>();
  body = dials();
  mag: GunDials;
  /** arma com luz própria: cristal e pedra. Arma comum: os materiais do pacote, na ordem */ mats: THREE.MeshStandardMaterial[];
  clips: Map<string, PackClip>;
  readonly magName: string;
  private file: PackFile;
  private shapes = new Map<string, { P: Float32Array; S: Uint32Array; C: Uint32Array }>();
  constructor(file: PackFile, geo: Map<string, THREE.BufferGeometry>, maps: GunMaps, U: FxLights, magName = 'eixo_carregador') {
    this.file = file;
    this.magName = magName;
    this.clips = new Map(file.clipes.map((c) => [c.nome, c]));
    this.mag = dials(file.nos.find((q) => q.id === magName)?.em[0] ?? 0);
    const base = {
        map: maps.cor,
        roughnessMap: maps.orm,
        metalnessMap: maps.orm,
        aoMap: maps.orm,
        normalMap: maps.normal,
        ...(maps.luz ? { emissiveMap: maps.luz, emissive: 0xffffff, emissiveIntensity: file.brilho } : {}),
        metalness: 1,
        roughness: 1,
      },
      stone = (d: GunDials) => receive(new THREE.MeshStandardMaterial(base), U, d),
      crystal = (d: GunDials) =>
        receive(new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 0.45, clearcoatRoughness: 0.04, specularIntensity: 0.55 }), U, d);
    this.mats = maps.luz
      ? [crystal(this.body), stone(this.body)]
      : (file.materiais ?? [{}]).map((k) =>
          receive(
            new THREE.MeshStandardMaterial({
              ...base,
              ...(k.vidro ? { transparent: true, opacity: k.opacidade ?? 1 } : {}),
              ...(k.recorte ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}),
            }),
            U,
          ),
        );
    const magMats = maps.luz ? [crystal(this.mag), stone(this.mag)] : this.mats,
      tex = { map: maps.cor, orm: maps.orm, normal: maps.normal, emissive: maps.luz ?? null };
    for (const q of file.nos) {
      const g = new THREE.Group();
      g.name = q.id;
      g.position.fromArray(q.em);
      g.quaternion.fromArray(q.giro);
      g.scale.fromArray(q.tam);
      this.joints.set(q.id, g);
      this.nodes.set(q.id, {
        o: { id: q.id, mesh: null, mats: {}, at: q.at ?? q.em, rot: q.rot ?? [0, 0, 0], scale: q.scale ?? [1, 1, 1], parent: q.pai },
        g,
        m: null,
        a: null,
        inst: null,
      });
      const G = geo.get(q.id);
      if (!G) continue;
      // um pedaço da malha para cada material; com luz própria, cristal primeiro e pedra depois
      const mats = q.id === magName ? magMats : this.mats,
        glass = (x: { tem: string[] }) => x.tem.some((t) => /cristal|cristais|espinhos|escamas acesas/i.test(t));
      for (const x of q.pecas ?? []) {
        const last = G.groups.at(-1),
          mi = maps.luz ? (glass(x) ? 0 : 1) : (x.mat ?? 0);
        if (last && last.materialIndex === mi) last.count += x.n;
        else G.addGroup(x.i, x.n, mi);
        const part = new THREE.BufferGeometry();
        for (const k in G.attributes) part.setAttribute(k, G.attributes[k]);
        part.setIndex(G.index);
        part.setDrawRange(x.i, x.n);
        part.boundingSphere = G.boundingSphere;
        const m = new THREE.Mesh(part, mats[mi]);
        this.nodes.set(x.id, {
          o: { id: x.id, mesh: x.id, mats: {}, at: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], parent: q.id },
          g,
          m,
          a: { tex },
          inst: null,
        });
      }
      const m = new THREE.Mesh(G, mats);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      this.meshes.set(q.id, m);
      g.add(m);
    }
    this.root = this.joints.get(file.nos.find((q) => !q.pai)!.id)!;
    for (const q of file.nos) if (q.pai) this.joints.get(q.pai)!.add(this.joints.get(q.id)!);
  }
  /** o que os efeitos pedem de cada malha: só os triângulos daquele grupo */
  host(solid: FxHost['solid']): FxHost {
    return {
      nodes: this.nodes,
      solid,
      mesh: (key) => {
        let s = this.shapes.get(key);
        if (s) return s;
        const m = this.nodes.get(key)?.m;
        if (!m) return undefined;
        const g = m.geometry,
          X = g.index!.array,
          p = g.getAttribute('position').array,
          { start, count } = g.drawRange,
          at = new Map<number, number>(),
          P: number[] = [],
          C = new Uint32Array(count),
          S = Uint32Array.from({ length: count / 3 + 1 }, (_, i) => 3 * i);
        for (let i = 0; i < count; i++) {
          const v = X[start + i];
          let k = at.get(v);
          if (k === undefined) {
            at.set(v, (k = P.length / 3));
            P.push(p[3 * v], p[3 * v + 1], p[3 * v + 2]);
          }
          C[i] = k;
        }
        this.shapes.set(key, (s = { P: Float32Array.from(P), S, C }));
        return s;
      },
    };
  }
  joint(id: string): THREE.Group {
    const g = this.joints.get(id);
    if (!g) throw new Error('A arma não tem o eixo ' + id);
    return g;
  }
  /** quanto os brilhos do carregador aparecem: some junto quando ele se desfaz */
  magGlow(k: number) {
    for (const n of this.nodes.values()) if (n.o.parent === this.magName && n.m) n.m.userData.brilho = k;
  }
  /** volta uma peça, ou todas, ao repouso */
  relax(id?: string) {
    for (const q of this.file.nos) {
      if (id && q.id !== id) continue;
      const g = this.joints.get(q.id)!;
      g.position.fromArray(q.em);
      g.quaternion.fromArray(q.giro);
      g.scale.fromArray(q.tam);
    }
  }
  /** põe as peças na pose de uma animação; `use` escolhe quais */
  pose(name: string, t: number, use?: (id: string) => boolean) {
    const c = this.clips.get(name);
    if (c) for (const k of c.trilhas) if (!use || use(k.no)) apply(k, t, this.joints.get(k.no)!);
  }
  /** solta a malha e os materiais; as texturas são de quem as abriu */
  dispose() {
    for (const m of this.meshes.values()) {
      m.geometry.dispose();
      for (const q of m.material as THREE.Material[]) q.dispose();
    }
  }
}
