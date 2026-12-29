/**
 * Aura: vapor em volume que nasce na pele de umas peças, contorna a arma e sobe desfeito em fiapos.
 * Uma grade guarda, para cada ponto em volta da arma, quanto vapor passa ali, há quanto tempo ele saiu da peça, a distância até
 * a superfície e a até a fonte. Ela é feita uma vez só. No desenho, fatias viradas para quem olha leem essa grade, e o ruído que o vento
 * carrega abre os fiapos. O corte contra as peças é o da profundidade da cena: a fumaça passa na frente e atrás de tudo.
 */
import * as THREE from 'three';
import { type M4, type V3, cross, norm, perp, xf } from '../kernel/math.ts';
import type { Packed } from '../runtime/pack.ts';
import { AURA_STRETCH } from './engine.ts';

export interface AuraField {
  /** quatro bytes por ponto da grade: vapor, idade, distância da pele, calor */ data: Uint8Array;
  n: V3;
  min: V3;
  /** tamanho de um ponto da grade, em metros */ h: number;
}
export interface AuraShape {
  /** até onde o vapor vai, em metros */ altura: number;
  /** para onde o ar leva, sem unidade */ vento: V3;
  /** quanto de névoa fica rente à pele, 0–1 */ colada: number;
}

/** pontos espalhados na pele de uma malha, um a cada h metros no máximo: x, y, z e a área que cada um representa */
export function soak(p: Pick<Packed, 'P' | 'S' | 'C'>, m: M4, h: number, out: number[]): number[] {
  const { P, S, C } = p,
    at = (i: number) => xf(m, [P[3 * i], P[3 * i + 1], P[3 * i + 2]]);
  for (let f = 0; f + 1 < S.length; f++) {
    const a = at(C[S[f]]);
    for (let i = S[f] + 1; i + 1 < S[f + 1]; i++) {
      const b = at(C[i]),
        c = at(C[i + 1]),
        u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        A = Math.hypot(...cross(u, v)) / 2,
        long = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2])),
        n = Math.min(400, Math.max(1, Math.ceil(long / h)));
      if (!(A > 0)) continue;
      // o triângulo vira n² triângulos iguais, um ponto no meio de cada
      for (let x = 0; x < n; x++)
        for (let y = 0; x + y < n; y++)
          for (let k = 0; k < (x + y < n - 1 ? 2 : 1); k++) {
            const s = (x + (k ? 2 : 1) / 3) / n,
              t = (y + (k ? 2 : 1) / 3) / n;
            out.push(a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t, A / (n * n));
          }
    }
  }
  return out;
}

/** distância, em pontos da grade, até o ponto marcado mais próximo (Felzenszwalb e Huttenlocher, exata) */
export function reach(mark: Uint8Array, [nx, ny, nz]: V3): Float32Array {
  const D = new Float32Array(nx * ny * nz),
    top = Math.max(nx, ny, nz),
    f = new Float64Array(top),
    v = new Int32Array(top),
    z = new Float64Array(top + 1);
  for (let i = 0; i < D.length; i++) D[i] = mark[i] ? 0 : 1e12;
  const run = (at: number, step: number, n: number) => {
    let k = -1;
    for (let q = 0; q < n; q++) {
      f[q] = D[at + q * step];
      if (f[q] >= 1e12) continue;
      let s = -Infinity;
      while (k >= 0) {
        s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
        if (s > z[k]) break;
        k--;
        s = -Infinity;
      }
      v[++k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    if (k < 0) return;
    for (let q = 0, j = 0; q < n; q++) {
      while (z[j + 1] < q) j++;
      D[at + q * step] = (q - v[j]) ** 2 + f[v[j]];
    }
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) run((k * ny + j) * nx, 1, nx);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) run(k * ny * nx + i, nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) run(j * nx + i, nx * ny, nz);
  for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]);
  return D;
}

/**
 * Por onde o vapor passa. src: pontos da pele de onde ele sai; body: pontos da arma inteira, que ele contorna.
 * O ar sai reto da pele e logo é levado pelo vento; um sopro é solto na grade e seguido passo a passo até sumir.
 */
export function auraField(src: ArrayLike<number>, body: ArrayLike<number>, o: AuraShape, room = 420e3): AuraField | null {
  if (src.length < 4) return null;
  const w = norm(o.vento),
    lo: V3 = [Infinity, Infinity, Infinity],
    hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < src.length; i += 4)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], src[i + k]);
      hi[k] = Math.max(hi[k], src[i + k]);
    }
  for (let k = 0; k < 3; k++) {
    lo[k] -= o.altura * (0.42 + 0.68 * Math.max(0, -w[k]));
    hi[k] += o.altura * (0.42 + 0.68 * Math.max(0, w[k]));
  }
  const size = lo.map((a, k) => hi[k] - a) as V3,
    h = Math.max(Math.cbrt((size[0] * size[1] * size[2]) / room), Math.max(...size) / 250, o.altura / 40),
    n = size.map((s) => Math.max(4, Math.ceil(s / h) + 1)) as V3,
    [nx, ny, nz] = n,
    N = nx * ny * nz,
    sy = nx,
    sz = nx * ny,
    solid = new Uint8Array(N),
    from = new Uint8Array(N),
    give = new Float32Array(N);
  const cell = (P: ArrayLike<number>, i: number) => {
    const x = Math.round((P[i] - lo[0]) / h),
      y = Math.round((P[i + 1] - lo[1]) / h),
      z = Math.round((P[i + 2] - lo[2]) / h);
    return x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? -1 : x + y * sy + z * sz;
  };
  for (let i = 0; i < body.length; i += 4) {
    const c = cell(body, i);
    if (c >= 0) solid[c] = 1;
  }
  for (let i = 0; i < src.length; i += 4) {
    const c = cell(src, i);
    if (c < 0) continue;
    solid[c] = from[c] = 1;
    // uma célula coberta pela peça de lado a lado solta 1
    give[c] = Math.min(1, give[c] + src[i + 3] / (h * h));
  }
  // o miolo da arma: tudo aonde não se chega vindo de fora
  const open = new Uint8Array(N),
    stack: number[] = [];
  const go = (c: number) => {
    if (!open[c] && !solid[c]) {
      open[c] = 1;
      stack.push(c);
    }
  };
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) if (!x || !y || !z || x === nx - 1 || y === ny - 1 || z === nz - 1) go(x + y * sy + z * sz);
  while (stack.length) {
    const c = stack.pop()!,
      x = c % nx,
      y = Math.floor(c / nx) % ny,
      z = Math.floor(c / sz);
    if (x) go(c - 1);
    if (x < nx - 1) go(c + 1);
    if (y) go(c - sy);
    if (y < ny - 1) go(c + sy);
    if (z) go(c - sz);
    if (z < nz - 1) go(c + sz);
  }
  const far = reach(solid, n),
    heat = reach(from, n),
    alt = o.altura / h,
    // de onde vem o ar que está em cada ponto: índice do canto e quanto pesa cada vizinho
    at = new Int32Array(N),
    fx = new Float32Array(N),
    fy = new Float32Array(N),
    fz = new Float32Array(N);
  for (let z = 0, c = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++, c++) {
        const g: V3 = [
            far[x < nx - 1 ? c + 1 : c] - far[x ? c - 1 : c],
            far[y < ny - 1 ? c + sy : c] - far[y ? c - sy : c],
            far[z < nz - 1 ? c + sz : c] - far[z ? c - sz : c],
          ],
          l = Math.hypot(...g) || 1,
          // rente à pele o ar sai reto; a um quarto da altura já é o vento que manda
          near = 1.3 * Math.exp(-far[c] / (0.22 * alt)),
          v = norm([w[0] + (g[0] / l) * near, w[1] + (g[1] / l) * near, w[2] + (g[2] / l) * near]),
          X = Math.min(nx - 1.001, Math.max(0, x - v[0])),
          Y = Math.min(ny - 1.001, Math.max(0, y - v[1])),
          Z = Math.min(nz - 1.001, Math.max(0, z - v[2]));
        at[c] = Math.floor(X) + Math.floor(Y) * sy + Math.floor(Z) * sz;
        fx[c] = X % 1;
        fy[c] = Y % 1;
        fz[c] = Z % 1;
      }
  let A = Float32Array.from(give),
    B = new Float32Array(N);
  const sum = new Float32Array(N),
    old = new Float32Array(N),
    steps = Math.max(2, Math.ceil(alt));
  for (let s = 0; s <= steps; s++) {
    const u = s / steps,
      k = (1 - u) ** 0.8;
    for (let c = 0; c < N; c++) {
      if (A[c] < 1e-4) continue;
      sum[c] += A[c] * k;
      old[c] += A[c] * k * u;
    }
    if (s === steps) break;
    for (let c = 0; c < N; c++) {
      if (!open[c]) {
        // a pele deixa passar um resto; o miolo, nada
        B[c] = 0;
        if (!solid[c]) continue;
      }
      const i = at[c],
        a = fx[c],
        b = fy[c],
        d = fz[c],
        p = A[i] + (A[i + 1] - A[i]) * a,
        q = A[i + sy] + (A[i + sy + 1] - A[i + sy]) * a,
        r = A[i + sz] + (A[i + sz + 1] - A[i + sz]) * a,
        t = A[i + sz + sy] + (A[i + sz + sy + 1] - A[i + sz + sy]) * a,
        g = p + (q - p) * b,
        e = r + (t - r) * b;
      B[c] = (g + (e - g) * d) * (open[c] ? 1 : 0.25);
    }
    [A, B] = [B, A];
  }
  const data = new Uint8Array(N * 4),
    cling = Math.max(1, 0.12 * alt);
  for (let c = 0; c < N; c++) {
    const near = o.colada * Math.exp(-far[c] / cling) * Math.exp(-heat[c] / (0.35 * alt)),
      e = 1 - Math.exp(-(sum[c] * 0.55 + near * 1.2));
    // a raiz guarda melhor o vapor ralo
    data[4 * c] = Math.round(255 * Math.sqrt(e));
    data[4 * c + 1] = Math.round(255 * (sum[c] > 1e-5 ? (old[c] / sum[c]) * (sum[c] / (sum[c] + near)) : 0));
    data[4 * c + 2] = Math.round(255 * Math.min(1, far[c] / alt));
    data[4 * c + 3] = Math.round(255 * Math.exp(-heat[c] / (0.16 * alt)));
  }
  // a beira da grade é sempre vazia: nada de corte reto no ar
  for (let z = 0, c = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++, c++) {
        const b = Math.min(x, y, z, nx - 1 - x, ny - 1 - y, nz - 1 - z);
        if (b < 3) data[4 * c] = Math.round(data[4 * c] * (b / 3));
      }
  return { data, n, min: lo, h };
}

/** base do vento: ao longo dele, para o lado e de través */
export function windBase(v: V3): [V3, V3, V3] {
  const a = norm(v),
    b = perp(a);
  return [a, b, cross(a, b)];
}

export const AURA_VERT = /* glsl */ `
attribute float grosso; varying vec3 vP; varying float vDs;
void main(){ vP=position; vDs=grosso; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const AURA_FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uF; uniform sampler3D uAr; uniform vec3 uMin; uniform vec3 uInv; uniform vec3 uEye; uniform vec3 uVista; uniform float uOrto; uniform float uJit; uniform float uGrade;
uniform vec3 uCor; uniform vec3 uCor2; uniform vec3 uLuz; uniform float uK; uniform float uOp; uniform float uFreq; uniform float uTurb; uniform float uFios; uniform float uDet; uniform float uTapa; uniform float uPerto; uniform vec4 uAnda; uniform mat3 uVento; uniform vec3 uSem;
varying vec3 vP; varying float vDs;
float sat(float x){ return clamp(x,0.0,1.0); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
// dezesseis alturas diferentes em cada quadradinho de quatro por quatro: a folha soma as dezesseis e a trama some
float dois(vec2 a){ a=mod(a,2.0); return fract(a.x*0.5+a.y*a.y*0.75); }
float grade(vec2 p){ p=floor(p); return dois(floor(p*0.5))*0.25+dois(p)+0.03125; }
vec4 ar(vec3 p){ return texture(uAr,p)*2.0-1.0; }
void main(){
  vec3 rd=uOrto>0.5?uVista:normalize(vP-uEye); float ds=vDs/max(dot(rd,uVista),0.25);
  float j=uGrade>0.5?grade(gl_FragCoord.xy):uJit<0.0?fract(ign(gl_FragCoord.xy)-uJit):fract(ign(gl_FragCoord.xy)+uJit);
  vec3 p=vP+rd*(j-0.5)*ds, c=(p-uMin)*uInv; vec4 f=texture(uF,c); if(f.r<0.012) discard;
  // no referencial do vento: x corre com ele, mais comprido
  vec3 q=vec3(dot(p,uVento[0])*${AURA_STRETCH},dot(p,uVento[1]),dot(p,uVento[2]))*uFreq+uSem;
  // o ar grande entorta tudo, e quanto mais velho o vapor, mais ele se perde
  vec4 a=ar(q*0.4-vec3(uAnda.x,0.0,uAnda.w));
  vec3 g=(uVento[0]*a.x*0.5+uVento[1]*a.y+uVento[2]*a.z)*uTurb*(0.15+1.6*f.g);
  vec4 e=texture(uF,c+g*uInv); float idade=e.g, E=e.r*e.r;
  // línguas: num canto o vapor sobe alto, no outro morre logo
  E*=smoothstep(idade-0.22,idade+0.22,0.52+0.75*a.w); if(E<0.0006) discard;
  vec3 r=q+a.xyz*0.15*(0.3+idade);
  vec4 b=ar(r-vec3(uAnda.y,0.0,0.0)), d=ar(r*2.1+b.yzw*0.10-vec3(uAnda.z,0.37,0.11));
  float nev=sat(0.42+0.62*b.x+0.34*d.y-0.35*idade);
  // véus: folhas de fumaça que se dobram; vistas de lado viram fios
  float l=mix(0.30,0.07,uDet), v1=b.y+d.x*0.42, v2=b.z+d.z*0.5; float veu=exp(-v1*v1/(l*l))+0.65*exp(-v2*v2/(l*l*0.6))*(0.4+0.6*nev);
  // colado no olho ele taparia a tela: some antes de chegar
  float perto=smoothstep(0.0,0.05,f.b+0.012)*(uOrto>0.5?1.0:smoothstep(uPerto*0.6,uPerto*2.2,distance(p,uEye))), dens=E*mix(nev*1.3,nev*0.22+veu*0.9*(0.35+0.65*nev),uFios)*perto;
  float al=1.0-exp(-dens*uOp*ds), quente=sat(e.a*0.5+veu*E*0.75*(1.0-idade)+(E-0.6)*0.4);
  vec3 cor=mix(uCor,uCor2,quente*quente)*uK*(0.45+1.7*quente)+uCor*uLuz;
  gl_FragColor=vec4(cor*al,al*uTapa); if(max(max(gl_FragColor.r,gl_FragColor.g),max(gl_FragColor.b,gl_FragColor.a))<2e-4) discard;
}`;

/** ar liso que se repete sem emenda: quatro ruídos independentes, quatro dobras por volta. É o que entorta e dobra o vapor */
export function airNoise(n = 48, cells = 4): Uint8Array {
  const G = [0, 1, 2, 3].map((c) => {
      let s = 977 + 131 * c;
      const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
      return Float32Array.from({ length: cells ** 3 * 3 }, () => 0).map((_, i, L) => {
        if (i % 3 === 0) {
          const z = 2 * r() - 1,
            a = r() * Math.PI * 2,
            q = Math.sqrt(1 - z * z);
          L[i] = q * Math.cos(a);
          L[i + 1] = q * Math.sin(a);
          L[i + 2] = z;
        }
        return L[i];
      });
    }),
    o = new Uint8Array(n * n * n * 4),
    at = (i: number) => {
      const x = (i / n) * cells,
        k = Math.floor(x),
        f = x - k;
      return [k, (k + 1) % cells, f, f * f * f * (f * (f * 6 - 15) + 10)];
    },
    T = Array.from({ length: n }, (_, i) => at(i));
  for (let z = 0, w = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        for (let c = 0; c < 4; c++, w++) {
          const X = T[x],
            Y = T[y],
            Z = T[z],
            L = G[c];
          let v = 0;
          for (let k = 0; k < 8; k++) {
            const a = k & 1,
              b = (k >> 1) & 1,
              d = k >> 2,
              i = 3 * (X[a] + cells * (Y[b] + cells * Z[d]));
            v +=
              (L[i] * (X[2] - a) + L[i + 1] * (Y[2] - b) + L[i + 2] * (Z[2] - d)) *
              (a ? X[3] : 1 - X[3]) *
              (b ? Y[3] : 1 - Y[3]) *
              (d ? Z[3] : 1 - Z[3]);
          }
          o[w] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, v * 1.5)));
        }
  return o;
}
function volume(data: Uint8Array, n: V3, wrap: THREE.Wrapping): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(data as Uint8Array<ArrayBuffer>, ...n);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = wrap;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
export const fieldTexture = (f: AuraField) => volume(f.data, f.n, THREE.ClampToEdgeWrapping);
export const airTexture = (n = 48) => volume(airNoise(n), [n, n, n], THREE.RepeatWrapping);

/** fatias de uma caixa, viradas para quem olha, da mais longe para a mais perto */
export class Slices {
  geo = new THREE.BufferGeometry();
  private pos = new Float32Array(0);
  private ds = new Float32Array(0);
  constructor() {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
  }
  /** eye e dir no espaço da caixa; near = o mais perto que a câmera enxerga; orto = câmera sem perspectiva */
  cut(lo: V3, hi: V3, eye: V3, dir: V3, near: number, orto: boolean, n: number) {
    const V: V3[] = [];
    for (let i = 0; i < 8; i++) V.push([i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]);
    const D = V.map((v) => (v[0] - eye[0]) * dir[0] + (v[1] - eye[1]) * dir[1] + (v[2] - eye[2]) * dir[2]),
      far = Math.max(...D),
      a = orto ? Math.min(...D) : Math.max(Math.min(...D), near * 1.02);
    this.geo.setDrawRange(0, 0);
    if (!(far > a)) return 0;
    if (this.pos.length < n * 36) {
      this.pos = new Float32Array(n * 36);
      this.ds = new Float32Array(n * 12);
      this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
      this.geo.setAttribute('grosso', new THREE.BufferAttribute(this.ds, 1).setUsage(THREE.DynamicDrawUsage));
    }
    // perto da câmera as fatias se apertam: cada uma cobre a mesma parte da distância
    const base = orto ? 0 : Math.max(a, (far - a) * 0.12),
      T = (u: number) => (orto ? a + (far - a) * u : a - base + base * ((far - a + base) / base) ** u),
      U = perp(dir),
      W = cross(dir, U);
    let k = 0;
    for (let i = n - 1; i >= 0; i--) {
      const t = T((i + 0.5) / n),
        thick = T((i + 1) / n) - T(i / n),
        hit: [V3, number][] = [];
      let mx = 0,
        my = 0,
        mz = 0;
      for (let e = 0; e < 8; e++)
        for (const b of [1, 2, 4]) {
          if (e & b) continue;
          const p = D[e] - t,
            q = D[e | b] - t;
          if (p > 0 === q > 0) continue;
          const s = p / (p - q),
            A = V[e],
            B = V[e | b],
            x: V3 = [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s];
          mx += x[0];
          my += x[1];
          mz += x[2];
          hit.push([x, 0]);
        }
      if (hit.length < 3) continue;
      mx /= hit.length;
      my /= hit.length;
      mz /= hit.length;
      for (const q of hit) {
        const x = q[0][0] - mx,
          y = q[0][1] - my,
          z = q[0][2] - mz;
        q[1] = Math.atan2(x * W[0] + y * W[1] + z * W[2], x * U[0] + y * U[1] + z * U[2]);
      }
      hit.sort((x, y) => x[1] - y[1]);
      for (let j = 1; j + 1 < hit.length; j++)
        for (const q of [hit[0], hit[j], hit[j + 1]]) {
          this.pos.set(q[0], k * 3);
          this.ds[k++] = thick;
        }
    }
    for (const w of ['position', 'grosso']) this.geo.getAttribute(w).needsUpdate = true;
    this.geo.setDrawRange(0, k);
    return k;
  }
}
export function auraMaterial(air: THREE.IUniform, jit: THREE.IUniform): THREE.ShaderMaterial {
  const v = (value: any) => ({ value });
  return new THREE.ShaderMaterial({
    vertexShader: AURA_VERT,
    fragmentShader: AURA_FRAG,
    uniforms: {
      uF: v(null),
      uAr: air,
      uJit: jit,
      uGrade: v(0),
      uMin: v(new THREE.Vector3()),
      uInv: v(new THREE.Vector3(1, 1, 1)),
      uEye: v(new THREE.Vector3()),
      uVista: v(new THREE.Vector3(0, 0, -1)),
      uOrto: v(0),
      uCor: v(new THREE.Vector3()),
      uCor2: v(new THREE.Vector3()),
      uLuz: v(new THREE.Vector3()),
      uK: v(1),
      uOp: v(0.5),
      uFreq: v(1),
      uTurb: v(0),
      uFios: v(0.5),
      uDet: v(0.5),
      uTapa: v(0.4),
      uPerto: v(0.1),
      uAnda: v(new THREE.Vector4()),
      uVento: v(new THREE.Matrix3()),
      uSem: v(new THREE.Vector3()),
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
}
