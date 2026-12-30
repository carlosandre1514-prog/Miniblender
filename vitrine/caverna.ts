/** A caverna onde a arma flutua: chão de pedra polida que reflete, cristais que respondem ao tiro, névoa acesa por trás e poeira. */
import * as THREE from 'three';
import { FX_LIGHTS, type FxLights } from '../src/fx/lights.ts';

/** altura do chão, com a arma no zero */
export const CHAO = -0.3;
const ONDAS = 5;

/** a névoa é a mesma conta para o fundo, o chão e os cristais ao longe: nada tem emenda */
const COMUM = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uN3; uniform float uT; uniform float uAceso; uniform vec4 uOndas[ ${ONDAS} ]; ${FX_LIGHTS}
float sat( float x ) { return clamp( x, 0.0, 1.0 ); }
/* olhando para d: rocha escura em volta de uma fresta alta, por onde desce luz fria com poeira */
vec3 nevoa( vec3 d ) {
	float n = texture( uN3, d * vec3( 0.42, 0.62, 0.42 ) + vec3( uT * 0.0016, 0.0, uT * 0.0011 ) ).r, m = texture( uN3, d * vec3( 1.1, 1.7, 1.1 ) + vec3( -uT * 0.0031, uT * 0.0012, 0.4 ) ).a;
	float a0 = atan( d.x, -d.z ), az = a0 + ( n - 0.5 ) * 0.22 + ( m - 0.5 ) * 0.06, larg = 0.15 + 0.34 * sat( 0.30 - d.y ), q = az / larg, alto = exp( -pow( ( d.y - 0.10 ) * 2.4, 2.0 ) );
	/* riscos de luz descendo dentro do feixe */
	float risco = texture( uN3, vec3( a0 * 1.25 + d.y * 0.10, d.y * 0.10 - uT * 0.0012, uT * 0.0020 ) ).r, feixe = exp( -q * q ) * smoothstep( -0.40, 0.10, d.y ), volta = exp( -az * az * 2.4 ) * alto;
	vec3 c = tinta( 0.0044, 0.0036, 0.0068 ) * ( 0.7 + 0.6 * smoothstep( -0.4, 0.7, d.y ) );
	c += tinta( 0.022, 0.0165, 0.034 ) * volta * ( 0.3 + 1.2 * m ) + tinta( 0.172, 0.160, 0.196 ) * feixe * ( 0.15 + 1.1 * risco * risco * 1.6 ) * ( 0.5 + 0.9 * m );
	return c * uAceso;
}
/* luz que corre pela caverna a partir de cada tiro */
float onda( vec3 p ) {
	float s = 0.0;
	for ( int i = 0; i < ${ONDAS}; i ++ ) { vec4 o = uOndas[ i ]; if ( o.w <= 0.0 ) continue; float r = distance( p.xz, o.xz ) - o.y * 6.5; s += o.w * exp( -o.y * 1.7 ) * ( exp( -r * r * 2.6 ) + 0.3 * smoothstep( 0.0, -3.0, r ) * exp( -o.y * 2.0 ) ); }
	return s;
}`;

type V3 = [number, number, number];
/** as cores do desenho são as do cristal roxo; `tom` leva cada uma para a pedra da arma */
const pinta = (s: string, tom: (c: V3) => V3) =>
  s.replace(
    /\btinta\(([^()]*)\)/g,
    (_, l: string) =>
      `vec3( ${tom(l.split(',').map(Number) as V3)
        .map((x) => x.toFixed(5))
        .join(', ')} )`,
  );

/** um cristal: prisma torto com ponta fora do centro. Altura 1, raio perto de 1 */
function prisma(seed: number, lados = 6): THREE.BufferGeometry {
  let s = seed * 7919 + 13;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647,
    P: number[] = [],
    N: number[] = [],
    F: number[] = [],
    ring = (y: number, k: number, wob: number) =>
      Array.from({ length: lados }, (_, i) => {
        const a = ((i + (base[i] - 0.5) * 0.5) / lados) * 2 * Math.PI,
          q = k * (0.78 + 0.4 * size[i]);
        return new THREE.Vector3(Math.cos(a) * q, y + wob * (cut[i] - 0.5), Math.sin(a) * q);
      }),
    base = Array.from({ length: lados }, r),
    size = Array.from({ length: lados }, r),
    cut = Array.from({ length: lados }, r),
    a = ring(-0.12, 1.06, 0),
    b = ring(0.72, 0.86, 0.2),
    tip = new THREE.Vector3((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7),
    tri = (p: THREE.Vector3, q: THREE.Vector3, w: THREE.Vector3, f: number) => {
      const n = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(w, p)).normalize();
      for (const v of [p, q, w]) {
        P.push(v.x, v.y, v.z);
        N.push(n.x, n.y, n.z);
        F.push(f);
      }
    };
  for (let i = 0; i < lados; i++) {
    const j = (i + 1) % lados,
      f = r(),
      g = r();
    tri(a[i], b[i], b[j], f);
    tri(a[i], b[j], a[j], f);
    tri(b[i], tip, b[j], g);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(F, 1));
  return g;
}

/** reflexo de verdade no chão: a cena vista por uma câmera do outro lado dele */
class Espelho {
  rt = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  cam = new THREE.PerspectiveCamera();
  m = new THREE.Matrix4();
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, y: number) {
    const c = this.cam,
      e = cam.matrixWorld.elements,
      p = new THREE.Vector3(e[12], 2 * y - e[13], e[14]);
    c.position.copy(p);
    c.up.set(e[4], -e[5], e[6]);
    c.lookAt(p.x - e[8], p.y + e[9], p.z - e[10]);
    c.updateMatrixWorld();
    c.projectionMatrix.copy(cam.projectionMatrix);
    this.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // corta exatamente no chão, para o que está embaixo dele não aparecer
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y).applyMatrix4(c.matrixWorldInverse),
      k = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant),
      P = c.projectionMatrix.elements,
      q = new THREE.Vector4((Math.sign(k.x) + P[8]) / P[0], (Math.sign(k.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    k.multiplyScalar(2 / k.dot(q));
    P[2] = k.x;
    P[6] = k.y;
    P[10] = k.z + 1;
    P[14] = k.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    r.setRenderTarget(this.rt);
    r.render(scene, c);
  }
}

export class Caverna {
  group = new THREE.Group();
  espelho = new Espelho();
  chao: THREE.Mesh;
  poeira: THREE.Points;
  private U: Record<string, THREE.IUniform>;
  private ondas = Array.from({ length: ONDAS }, () => new THREE.Vector4(0, 99, 0, 0));
  private vez = 0;
  constructor(fx: FxLights, n3: THREE.Texture, tom: (c: V3) => V3 = (c) => c) {
    const U = (this.U = {
      uN3: { value: n3 },
      uT: { value: 0 },
      uAceso: { value: 1 },
      uOndas: { value: this.ondas },
      uFxN: fx.uFxN,
      uFxP: fx.uFxP,
      uFxC: fx.uFxC,
      tE: { value: this.espelho.rt.texture },
      uE: { value: this.espelho.m },
      uTx: { value: new THREE.Vector2(1, 1) },
      uPt: { value: 2 },
      uVivo: { value: 0.35 },
    });
    /* fundo */
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const fundo = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: U,
        depthWrite: false,
        depthFunc: THREE.LessEqualDepth,
        vertexShader:
          'varying vec3 vD; void main(){ gl_Position=vec4(position.xy,1.0,1.0); vD=transpose(mat3(viewMatrix))*vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.0); }',
        fragmentShader: pinta(`varying vec3 vD; ${COMUM} void main(){ gl_FragColor=vec4(nevoa(normalize(vD)),1.0); }`, tom),
      }),
    );
    fundo.frustumCulled = false;
    fundo.renderOrder = 900;
    /* cristais */
    const cristal = new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: /* glsl */ `attribute float aFace; attribute float aSeed; varying vec3 vW; varying vec3 vN; varying vec4 vL;
void main() { vec4 p = instanceMatrix * vec4( position, 1.0 ); vW = ( modelMatrix * p ).xyz; mat3 M = mat3( instanceMatrix ); vec3 s = vec3( dot( M[ 0 ], M[ 0 ] ), dot( M[ 1 ], M[ 1 ] ), dot( M[ 2 ], M[ 2 ] ) ); vN = M * ( normal / s ); vL = vec4( position.y, aFace, aSeed, sqrt( s.x ) ); gl_Position = projectionMatrix * viewMatrix * vec4( vW, 1.0 ); }`,
        fragmentShader: pinta(
          /* glsl */ `uniform float uVivo; varying vec3 vW; varying vec3 vN; varying vec4 vL; ${COMUM}
void main() {
	vec3 N = normalize( vN ), v = vW - cameraPosition; float dist = length( v ); vec3 d = v / dist; float nv = sat( -dot( N, d ) ), fre = 0.045 + 0.955 * pow( 1.0 - nv, 5.0 );
	/* por dentro: véus claros presos no vidro, que mudam conforme se olha */
	vec3 q = refract( d, N, 0.66 ); float e = vL.w; vec4 a = texture( uN3, ( vW + q * e * 0.7 ) * 0.9 + vL.z ), b = texture( uN3, ( vW + q * e * 1.7 ) * 2.3 + vL.z * 3.1 );
	float veu = smoothstep( 0.42, 0.80, a.r ) * 0.7 + pow( 1.0 - abs( b.a * 2.0 - 1.0 ), 7.0 ) * 0.55, meio = pow( nv, 1.4 ), h = sat( vL.x );
	vec3 c = mix( tinta( 0.0060, 0.0036, 0.0130 ), tinta( 0.085, 0.028, 0.200 ), veu * ( 0.35 + 0.65 * meio ) ) * ( 0.55 + 0.9 * vL.y ) * uAceso;
	/* a luz de trás atravessa as pontas e as quinas finas */
	float tras = pow( sat( dot( d, vec3( 0.0, 0.05, -0.99875 ) ) ), 5.0 ); c += nevoa( d ) * tras * ( 0.12 + 0.75 * pow( 1.0 - nv, 2.0 ) + 0.40 * h * h ) * tinta( 0.80, 0.58, 1.1 );
	/* o que a face espelha: a abertura e uma faixa de luz alta */
	vec3 R = reflect( d, N ); c += fre * ( nevoa( R ) * 1.6 + uAceso * tinta( 0.55, 0.52, 0.62 ) * smoothstep( 0.55, 0.95, R.y ) ) + uAceso * tinta( 0.040, 0.037, 0.047 ) * pow( sat( R.y * 0.6 + R.x * 0.45 + 0.35 ), 6.0 );
	/* energia: um resto que respira, e a onda de cada tiro */
	float bate = 0.55 + 0.45 * sin( uT * 0.9 + vL.z * 6.283 ), w = onda( vW ), forte = step( 0.62, vL.z );
	c += tinta( 0.30, 0.075, 0.86 ) * ( uVivo * uAceso * bate * forte * ( 0.06 + 0.85 * veu * meio ) * ( 1.0 - 0.55 * h ) + w * ( 0.12 + 1.5 * veu * meio + 0.25 * fre ) ) + tinta( 0.75, 0.42, 1.0 ) * w * pow( veu * meio, 3.0 );
	/* clarão do disparo: bate na face, brilha e atravessa */
	for ( int i = 0; i < uFxN; i ++ ) { vec3 l = uFxP[ i ].xyz - vW; float s = dot( l, l ); l /= sqrt( s ); vec3 E = uFxC[ i ] / ( s + uFxP[ i ].w ); c += E * ( tinta( 0.035, 0.020, 0.060 ) * max( dot( N, l ), 0.0 ) + tinta( 0.045, 0.022, 0.085 ) * veu + 0.35 * pow( sat( dot( R, l ) ), 40.0 ) ); }
	float f = 1.0 - exp( -max( dist - 2.0, 0.0 ) * 0.15 - 0.30 * exp( -( vW.y - ( ${CHAO.toFixed(3)} ) ) * 5.0 ) * smoothstep( 1.5, 4.0, dist ) );
	gl_FragColor = vec4( mix( c, nevoa( d ), f ), 1.0 );
}`,
          tom,
        ),
      }),
      kinds = [1, 2, 3, 4].map((s) => prisma(s, s === 3 ? 5 : 6)),
      lots: { m: THREE.Matrix4; s: number }[][] = kinds.map(() => []);
    let seed = 424242;
    const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
      up = new THREE.Vector3(0, 1, 0),
      /** um ninho: um cristal grande no meio e os menores abrindo para os lados */
      ninho = (x: number, z: number, alt: number, teto = 0) => {
        const n = 5 + Math.floor(r() * 6),
          lean = new THREE.Vector3(x * 0.1 + (r() - 0.5) * 0.35, 1, (r() - 0.35) * 0.3).normalize();
        for (let i = 0; i < n; i++) {
          const h = alt * (i ? 0.25 + 0.55 * r() : 0.9 + 0.2 * r()),
            w = h * (0.085 + 0.07 * r()) * (i ? 1.15 : 1) + 0.006,
            a = (i / n) * 6.283 + r(),
            o = i ? alt * (0.05 + 0.16 * r()) : 0,
            t = i ? 0.25 + 0.55 * r() : 0.05,
            d = new THREE.Vector3(lean.x + Math.cos(a) * t, lean.y, lean.z + Math.sin(a) * t).normalize();
          if (teto) d.y = -d.y;
          const q = new THREE.Quaternion().setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.283)),
            m = new THREE.Matrix4().compose(
              new THREE.Vector3(x + Math.cos(a) * o, teto || CHAO - 0.01, z + Math.sin(a) * o),
              q,
              new THREE.Vector3(w, h, w),
            );
          lots[Math.floor(r() * kinds.length)].push({ m, s: r() });
        }
      };
    // vale aberto no meio: quanto mais para o lado, mais alto. Funciona no celular em pé e na tela larga
    for (let i = 0; i < 74; i++) {
      const z = -1.1 - 5.4 * Math.sqrt(r()),
        lado = r() < 0.5 ? -1 : 1,
        x = lado * (0.42 + 0.1 * -z + (0.2 - z * 0.62) * r() ** 0.9),
        k = Math.min(1, Math.max(0, (Math.abs(x) - 0.45) / 2.6));
      ninho(x, z, (0.12 + 0.95 * k * (0.55 + 0.6 * r())) * (1 + 0.06 * -z));
    }
    for (let i = 0; i < 16; i++) ninho((r() - 0.5) * 3.4, -3.4 - 3 * r(), 0.1 + 0.16 * r());
    // laterais perto de quem olha, para a tela larga
    for (const [x, z, h] of [
      [-1.5, -0.35, 0.42],
      [1.62, -0.5, 0.5],
      [-2.05, 0.15, 0.6],
      [2.2, 0.05, 0.55],
      [-1.05, -0.95, 0.24],
      [1.02, -1.15, 0.2],
    ])
      ninho(x, z, h);
    // ao fundo, dos dois lados do feixe: os maiores, contra a luz
    for (const [x, z, h] of [
      [-0.78, -3.3, 1.05],
      [0.86, -3.6, 1.25],
      [-1.25, -4.1, 1.8],
      [1.5, -4.3, 2],
      [-0.42, -4.9, 0.85],
      [0.5, -5.3, 0.95],
      [-2.1, -4.7, 2.3],
      [2.4, -5, 2.5],
    ])
      ninho(x, z, h);
    // teto: pontas que descem
    for (let i = 0; i < 44; i++) {
      const z = -1.2 - 4.8 * r(),
        x = (r() - 0.5) * (2 - z * 1.1),
        k = Math.min(1, Math.abs(x) / 2.2);
      ninho(x, z, (0.35 + 0.75 * r()) * (0.45 + 0.75 * k), 1.42 - z * 0.16 + 0.25 * r());
    }
    lots.forEach((l, i) => {
      const g = kinds[i],
        m = new THREE.InstancedMesh(g, cristal, l.length);
      g.setAttribute(
        'aSeed',
        new THREE.InstancedBufferAttribute(
          Float32Array.from(l, (q) => q.s),
          1,
        ),
      );
      l.forEach((q, k) => m.setMatrixAt(k, q.m));
      m.frustumCulled = false;
      this.group.add(m);
    });
    /* chão */
    this.chao = new THREE.Mesh(
      new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader:
          'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }',
        fragmentShader: pinta(
          /* glsl */ `uniform sampler2D tE; uniform mat4 uE; uniform vec2 uTx; uniform float uVivo; varying vec3 vW; ${COMUM}
vec2 sorte2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ) * 0.86 + 0.07; }
void main() {
	vec3 v = vW - cameraPosition; float dist = length( v ); vec3 d = v / dist;
	vec4 a = texture( uN3, vec3( vW.xz * 0.31, 0.21 ) ), b = texture( uN3, vec3( vW.xz * 1.7, 0.63 ) );
	/* placas: a mais perto, a segunda, e a distância até a rachadura entre elas */
	vec2 g = vW.xz * 1.55 + ( b.ra - 0.5 ) * 0.16, id = floor( g ), fr = g - id, r1 = vec2( 0.0 ), qual = vec2( 0.0 ); float m1 = 9.0, e = 9.0;
	for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 o = vec2( x, y ), q = o + sorte2( id + o ) - fr; float k = dot( q, q ); if ( k < m1 ) { m1 = k; r1 = q; qual = id + o; } }
	for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 o = vec2( x, y ), q = o + sorte2( id + o ) - fr, w = q - r1; if ( dot( w, w ) > 0.0001 ) e = min( e, dot( 0.5 * ( r1 + q ), normalize( w ) ) ); }
	vec2 jeito = sorte2( qual + 17.3 ); float longe = smoothstep( 7.0, 2.0, dist ), racha = ( 1.0 - smoothstep( 0.004, 0.016 + 0.004 * dist, e ) ) * longe, junto = exp( -e * 16.0 ) * longe, liso = smoothstep( 0.30, 0.62, a.r * 0.55 + jeito.x * 0.45 );
	/* cada placa espelha um pouco para o seu lado; a superfície quase não ondula */
	vec4 p = uE * vec4( vW, 1.0 ); vec2 u = p.xy / p.w + ( ( jeito - 0.5 ) * vec2( 0.030, 0.022 ) + ( vec2( a.a, b.r ) - 0.5 ) * 0.010 ) / ( 0.6 + 0.35 * dist );
	float lod = mix( 2.9, 1.35, liso ), s = 0.0; vec3 r = vec3( 0.0 );
	for ( int i = -2; i <= 2; i ++ ) { float k = exp( -float( i * i ) * 0.25 ); vec3 t = textureLod( tE, u + vec2( 0.0, float( i ) * uTx.y * mix( 6.0, 2.2, liso ) ), lod ).rgb; r += min( t, vec3( 24.0 ) ) * k; s += k; }
	r /= s;
	float f = mix( 0.20, 0.95, pow( 1.0 - sat( -d.y ), 2.4 ) ) * mix( 0.45, 1.0, liso ) * ( 1.0 - 0.8 * racha );
	vec3 cor = tinta( 0.0150, 0.0132, 0.0190 ) * ( 0.5 + 0.7 * b.g + 0.5 * jeito.y ) * ( 1.0 - 0.8 * racha ), E = tinta( 0.55, 0.50, 0.66 ) * uAceso * ( 0.3 + 1.0 * exp( -dot( vW.xz, vW.xz ) * 0.5 ) );
	for ( int i = 0; i < uFxN; i ++ ) { vec3 l = uFxP[ i ].xyz - vW; float q = dot( l, l ); E += uFxC[ i ] * max( l.y, 0.0 ) / sqrt( q ) / ( q + uFxP[ i ].w ) * 1.6; }
	vec3 c = cor * E + r * f;
	c += tinta( 0.32, 0.075, 0.90 ) * ( racha + 0.09 * junto ) * ( onda( vW ) * 1.1 + uVivo * ( 0.03 + 0.75 * exp( -dot( vW.xz, vW.xz ) * 1.3 ) ) * smoothstep( 0.42, 0.62, a.r ) );
	gl_FragColor = vec4( mix( c, nevoa( normalize( vec3( d.x, max( d.y, -0.02 ), d.z ) ) ), 1.0 - exp( -max( dist - 2.6, 0.0 ) * 0.13 ) ), 1.0 );
}`,
          tom,
        ),
      }),
    );
    this.chao.position.y = CHAO;
    this.chao.renderOrder = 800;
    /* poeira no ar */
    const n = 260,
      P = new Float32Array(4 * n),
      gp = new THREE.BufferGeometry();
    for (let i = 0; i < 4 * n; i++) P[i] = r();
    gp.setAttribute('position', new THREE.BufferAttribute(P, 4));
    this.poeira = new THREE.Points(
      gp,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: pinta(
          `uniform float uPt; varying float vA; varying vec3 vC; ${COMUM}
void main() { vec4 a = vec4( position, 1.0 ); vec3 o = fract( a.xyz * vec3( 1.0, 1.7, 1.3 ) + vec3( 0.006, 0.0045, 0.005 ) * uT * ( 0.5 + fract( a.x * 91.7 ) ) ), p = ( o - 0.5 ) * vec3( 3.2, 2.0, 3.0 ) + vec3( 0.0, 0.45, -0.6 ); p += 0.05 * sin( uT * 0.4 + a.xyz * 40.0 );
	vec3 b = sin( o * 3.14159 ); vec4 m = viewMatrix * vec4( p, 1.0 ); float z = -m.z; vC = nevoa( normalize( p - cameraPosition ) ) * 0.9 + 0.05 * uAceso + tinta( 0.30, 0.09, 0.8 ) * onda( p ) * 0.5; for ( int i = 0; i < uFxN; i ++ ) { vec3 l = uFxP[ i ].xyz - p; vC += uFxC[ i ] / ( dot( l, l ) + uFxP[ i ].w + 0.02 ) * 0.03; }
	float s = uPt * ( 0.0016 + 0.0026 * fract( a.y * 37.3 ) ) / max( z, 0.2 ); vA = b.x * b.y * b.z * smoothstep( 0.25, 0.7, z ) * min( 1.0, s * s ) * 0.75; gl_PointSize = clamp( s, 1.0, 9.0 ); gl_Position = projectionMatrix * m; }`,
          tom,
        ),
        fragmentShader:
          'varying float vA; varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.0-1.0; float r=dot(q,q); if(r>1.0) discard; gl_FragColor=vec4(vC*vA*(1.0-r),1.0); }',
      }),
    );
    this.poeira.frustumCulled = false;
    this.poeira.renderOrder = 1000;
    this.group.add(fundo, this.chao, this.poeira);
  }
  /** acende uma onda de luz a partir de um ponto */
  bate(x: number, z: number, forca = 1) {
    this.ondas[this.vez++ % ONDAS].set(x, 0, z, forca);
  }
  /** dt no tempo da cena */
  anda(dt: number, aceso: number, vivo: number) {
    this.U.uT.value += dt;
    this.U.uAceso.value = aceso;
    this.U.uVivo.value = vivo;
    for (const o of this.ondas) {
      o.y += dt;
      if (o.y > 3) o.w = 0;
    }
  }
  /** desenha o reflexo; `some` são os objetos que ficam fora dele */
  reflete(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, w: number, h: number, some: THREE.Object3D[]) {
    const e = this.espelho;
    e.rt.setSize(w, h);
    this.U.uTx.value.set(1 / w, 1 / h);
    const vis = [this.chao, this.poeira, ...some].map((o) => [o, o.visible] as const);
    for (const [o] of vis) o.visible = false;
    e.draw(r, scene, cam, CHAO);
    for (const [o, v] of vis) o.visible = v;
  }
  /** altura do desenho em pontos, para o tamanho da poeira */
  ponto(h: number, fov: number) {
    this.U.uPt.value = h / (2 * Math.tan((fov * Math.PI) / 360));
  }
}
