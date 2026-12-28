// Detalhe miúdo da vitrine: quatro quadros pequenos que se repetem sem emenda (pele, couro, pano, metal), feitos na hora.
// De perto dão poro, grão, trama e risco; de longe a redução da figura apaga tudo sozinha.
import * as T from 'three';

const N = 256,
  /** nome → camada; tile = metros do quadro, relevo, contraste da cor, variação do brilho */
  TIPOS = {
    pele: { tile: 0.021, relevo: 0.42, cor: 0.1, brilho: 0.16 },
    couro: { tile: 0.026, relevo: 0.75, cor: 0.3, brilho: 0.22 },
    pano: { tile: 0.03, relevo: 0.8, cor: 0.34, brilho: 0.1 },
    metal: { tile: 0.06, relevo: 0.14, cor: 0.05, brilho: 0.3 },
  };
/** ordem das camadas: a ficha diz qual matéria cada peça usa (função materia) */
export const DETALHES = Object.keys(TIPOS);

const sorteio = (s) => () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s >>> 8) / 16777216;
  },
  S = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
/** células que fecham na borda do quadro: distância à mais perto, à divisa e o sorteio dela */
function celulas(n, semente, solto = 1) {
  const R = sorteio(semente),
    P = Array.from({ length: n * n }, () => [0.5 + (R() - 0.5) * solto, 0.5 + (R() - 0.5) * solto, R()]);
  return (x, y) => {
    x *= n;
    y *= n;
    const i = Math.floor(x),
      j = Math.floor(y);
    let a = 9,
      b = 9,
      id = 0;
    for (let v = -1; v < 2; v++)
      for (let u = -1; u < 2; u++) {
        const p = P[((i + u + n) % n) + n * ((j + v + n) % n)],
          d = Math.hypot(i + u + p[0] - x, j + v + p[1] - y);
        if (d < a) {
          b = a;
          a = d;
          id = p[2];
        } else if (d < b) b = d;
      }
    return [a, b - a, id];
  };
}
/** ruído liso que fecha na borda */
function ruido(n, semente) {
  const R = sorteio(semente),
    V = Float32Array.from({ length: n * n }, () => R() * 2 - 1);
  return (x, y) => {
    x *= n;
    y *= n;
    const i = Math.floor(x),
      j = Math.floor(y),
      f = S(0, 1, x - i),
      g = S(0, 1, y - j),
      q = (a, b) => V[(((a % n) + n) % n) + n * (((b % n) + n) % n)];
    return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g;
  };
}
/** altura (0 a 1) e brilho (0 a 1) de cada quadro */
const FAZ = {
  pele() {
    const a = celulas(26, 3),
      b = celulas(11, 8),
      c = celulas(15, 21),
      m = ruido(9, 4),
      f = ruido(64, 5);
    return (x, y) => {
      const p = a(x + 0.004 * m(x, y), y),
        q = b(x, y),
        o = c(x, y),
        linha = 1 - S(0, 0.22, p[1]),
        sulco = 1 - S(0, 0.09, q[1]),
        poro = (1 - S(0.05, 0.2, o[0])) * (o[2] > 0.35 ? 1 : 0.25);
      return [
        0.78 - 0.3 * linha - 0.24 * sulco - 0.5 * poro + 0.08 * f(x, y) + 0.05 * m(x, y),
        0.5 + 0.3 * linha + 0.3 * poro - 0.25 * m(x, y),
      ];
    };
  },
  couro() {
    const a = celulas(17, 12),
      b = celulas(5, 31),
      m = ruido(7, 6),
      f = ruido(80, 7);
    return (x, y) => {
      const w = 0.016 * m(x, y),
        p = a(x + w, y - w),
        q = b(x, y),
        g = S(0, 0.3, p[1]),
        v = S(0, 0.08, q[1]);
      return [
        0.12 + 0.52 * g * (0.75 + 0.25 * (1 - p[0])) + 0.24 * v + 0.05 * f(x, y) + 0.06 * (p[2] - 0.5),
        0.75 - 0.4 * g + 0.12 * f(x, y),
      ];
    };
  },
  pano() {
    const n = 26,
      R = sorteio(9),
      A = Array.from({ length: n }, () => 0.82 + 0.3 * R()),
      B = Array.from({ length: n }, () => 0.82 + 0.3 * R()),
      f = ruido(110, 3),
      m = ruido(6, 14);
    return (x, y) => {
      const u = x * n + 0.12 * m(x, y),
        v = y * n + 0.12 * m(y, x),
        i = ((Math.floor(u) % n) + n) % n,
        j = ((Math.floor(v) % n) + n) % n,
        a = u - Math.floor(u) - 0.5,
        b = v - Math.floor(v) - 0.5,
        por = (i + j) & 1,
        [t, s, k] = por ? [a, b, A[i]] : [b, a, B[j]],
        h = Math.sqrt(Math.max(0, 1 - (2 * t) ** 2)) * (0.5 + 0.5 * Math.cos(s * Math.PI)) * k;
      return [0.1 + 0.72 * h + 0.09 * f(x, y), 0.6 - 0.2 * h];
    };
  },
  metal() {
    const R = sorteio(44),
      L = Array.from({ length: 150 }, () => {
        const a = R() < 0.7 ? (R() - 0.5) * 0.9 : R() * Math.PI,
          l = 0.05 + 0.4 * R() ** 2;
        return [R(), R(), Math.cos(a), Math.sin(a), l, 0.0016 + 0.0026 * R(), 0.3 + 0.7 * R(), (R() - 0.5) * 0.4];
      }),
      m = ruido(5, 2),
      f = ruido(50, 11),
      o = celulas(9, 77),
      G = new Float32Array(N * N);
    for (const [cx, cy, c, s, l, w, k, cv] of L) {
      const n = Math.ceil(l * N * 1.5);
      for (let q = 0; q <= n; q++) {
        const t = (q / n - 0.5) * l,
          x = (cx + t * c - t * t * cv * s) * N,
          y = (cy + t * s + t * t * cv * c) * N,
          ap = k * S(0, 0.2, 1 - Math.abs(2 * (q / n) - 1));
        for (let v = -2; v < 3; v++)
          for (let u = -2; u < 3; u++) {
            const X = Math.floor(x) + u,
              Y = Math.floor(y) + v,
              e = Math.hypot(X + 0.5 - x, Y + 0.5 - y) / N,
              z = (((X % N) + N) % N) + N * (((Y % N) + N) % N);
            G[z] = Math.max(G[z], ap * (1 - S(w * 0.5, w * 1.7, e)));
          }
      }
    }
    return (x, y, i) => {
      const p = o(x, y),
        furo = (1 - S(0.02, 0.07, p[0])) * (p[2] > 0.5 ? 1 : 0);
      return [0.6 - 0.32 * G[i] - 0.4 * furo + 0.03 * f(x, y), 0.5 + 0.42 * G[i] + 0.3 * furo + 0.26 * m(x, y) + 0.08 * f(x, y)];
    };
  },
};
/** figura em camadas: xy = inclinação, z = altura, w = brilho */
export function figuraDetalhe(aniso = 4) {
  const D = new Uint8Array(N * N * 4 * DETALHES.length),
    H = new Float32Array(N * N),
    B = new Float32Array(N * N);
  DETALHES.forEach((k, c) => {
    const f = FAZ[k]();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) [H[i + N * j], B[i + N * j]] = f((i + 0.5) / N, (j + 0.5) / N, i + N * j);
    const q = (i, j) => H[((i + N) % N) + N * ((j + N) % N)],
      u8 = (v) => Math.max(0, Math.min(255, Math.round(255 * v)));
    let soma = 0;
    for (const v of H) soma += v;
    soma /= H.length;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const o = 4 * (i + N * j + N * N * c);
        D[o] = u8(0.5 + 1.6 * (q(i + 1, j) - q(i - 1, j)));
        D[o + 1] = u8(0.5 + 1.6 * (q(i, j + 1) - q(i, j - 1)));
        D[o + 2] = u8(0.5 + q(i, j) - soma);
        D[o + 3] = u8(B[i + N * j]);
      }
  });
  const t = new T.DataArrayTexture(D, N, N, DETALHES.length);
  t.format = T.RGBAFormat;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}
export const DET_U = {
  uDet: { value: null },
  uDetK: { value: DETALHES.map((k) => new T.Vector4(1 / TIPOS[k].tile, TIPOS[k].relevo, TIPOS[k].cor, TIPOS[k].brilho)) },
};
export const DET_VERT = 'varying vec3 vObj, vNo; flat varying float vTipo;',
  DET_VERT_FAZ = 'vObj = position * uEsc + uLo; vNo = normal; vTipo = aux.w * 255.0;';
export const DET_FRAG = `varying vec3 vObj, vNo; flat varying float vTipo; uniform highp sampler2DArray uDet; uniform vec4 uDetK[ ${DETALHES.length} ]; uniform mat3 normalMatrix;`;
/** entra depois do mapa de relevo: cada ponto usa o eixo para onde a peça olha */
export const DET_FAZ = `{ int tp = int( vTipo + 0.5 ) - 1; if ( tp >= 0 ) {
	vec3 an = abs( vNo ), ux = dFdx( vObj ), uy = dFdy( vObj ), eu = vec3( 1.0, 0.0, 0.0 ), ev = vec3( 0.0, 1.0, 0.0 ); if ( an.y > max( an.x, an.z ) ) ev = vec3( 0.0, 0.0, 1.0 ); else if ( an.x > an.z ) eu = vec3( 0.0, 0.0, 1.0 );
	vec4 dk = uDetK[ tp ]; vec2 dp = vec2( dot( vObj, eu ), dot( vObj, ev ) ) * dk.x; vec4 dt = textureGrad( uDet, vec3( dp, float( tp ) ), vec2( dot( ux, eu ), dot( ux, ev ) ) * dk.x, vec2( dot( uy, eu ), dot( uy, ev ) ) * dk.x );
	vec2 dg = ( dt.xy * 2.0 - 1.0 ) * dk.y; normal = normalize( normal - normalMatrix * ( dg.x * eu + dg.y * ev ) * faceDirection );
	diffuseColor.rgb *= 1.0 + dk.z * 2.0 * ( dt.z - 0.5 ); roughnessFactor = clamp( roughnessFactor + dk.w * ( dt.w - 0.5 ), 0.04, 1.0 ); } }`;
