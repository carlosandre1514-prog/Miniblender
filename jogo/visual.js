// A roupa do personagem: que parte é cada pedaço dele, e a cor e a camuflagem de cada parte.
import * as T from './lib/tres.js';

/** a ordem é a do arquivo dados/pecas.bin (ferramentas/lobby/pecas.mjs) */
const PECAS = [
  'rosto',
  'capacete',
  'visao',
  'oculos',
  'fone',
  'gola',
  'colete',
  'mochila',
  'cinto',
  'joelheira',
  'camisa',
  'luva',
  'calca',
  'bota',
  'emblema',
  'coldre',
];
/** partes que se pintam em separado */
export const PARTES = ['capacete', 'rosto', 'colete', 'mochila', 'camisa', 'luva', 'calca', 'bota', 'fixo'];
const PARTE = {
  rosto: 1,
  capacete: 0,
  visao: 0,
  oculos: 0,
  fone: 0,
  gola: 1,
  colete: 2,
  mochila: 3,
  cinto: 2,
  joelheira: 7,
  camisa: 4,
  luva: 5,
  calca: 6,
  bota: 7,
  emblema: 4,
  coldre: 2,
};
/** desenhos de camuflagem, em volume: seguem o corpo sem emenda e servem também na arma. p em metros do corpo; tRu: ruído pronto, quatro por leitura */
export const GL_DESENHO = /* glsl */ `
uniform sampler3D tRu;
vec4 ru(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture(tRu, (i + f + .5) / 32.); }
vec4 cel(vec3 i) { return texture(tRu, (i + .5) / 32.); }
float corta(float a, float v) { return smoothstep(a - .012, a + .012, v); }
float mancha(vec3 p) { vec3 q = p * vec3(10., 13., 10.); q += (ru(p * 34.).xyz - .5) * .5; vec4 r = ru(q), s = ru(q * 1.25 + 7.7); float t = mix(.66, .33, corta(.55, r.x)); t = mix(t, 1., corta(.66, s.y)); return mix(t, 0., corta(.64, s.z)); }
/** tom de 0 (o mais escuro) a 1 (o mais claro): 1 floresta, 2 digital, 3 tigre, 4 nuvem, 5 estilhaço, 6 veios, 7 liso */
float desenho(float d, vec3 p) {
  if (d < 1.5) return mancha(p);
  if (d < 2.5) { vec3 g = floor(p * 74.); return mancha(g / 64. + 3.1 + (cel(g).xyz - .5) * .022); }
  if (d < 3.5) { float n = ru(p * vec3(7., 5., 7.)).x, s = sin(p.y * 88. + n * 11. + ru(p * 27.).y * 2.4), k = ru(p * vec3(13., 30., 13.) + 5.).z; return mix(mix(.70, 1., corta(.60, k)), mix(0., .30, corta(.70, k)), corta(.12, s + (k - .5) * 1.5)); }
  if (d < 4.5) { float a = ru(p * vec3(8., 6., 8.)).x * .62 + ru(p * vec3(19., 14., 19.) + 3.).y * .38, t = mix(.34, .86, smoothstep(.30, .70, a)); t = mix(t, .04, corta(.70, ru(p * vec3(16., 34., 16.) + 11.).z)); return mix(t, 1., corta(.74, ru(p * vec3(20., 44., 20.) + 23.).w)); }
  if (d < 5.5) { vec3 a = vec3(dot(p, vec3(9.3, 4.2, 3.1)), dot(p, vec3(-5.1, 8.7, 2.3)), dot(p, vec3(2.2, -4.4, 9.8))) * 1.25, b = a.yzx * 1.18 + a.zxy * .55; float u = cel(floor(a + .5 * floor(a.yzx))).x, v = cel(floor(b) + 9.).y; return v > .72 ? 0. : v > .60 ? .33 : u < .34 ? .33 : u < .72 ? .66 : 1.; }
  if (d < 6.5) { vec3 q = p * 9. + (ru(p * 23.).xyz - .5) * 1.1; float a = abs(ru(q).x - .5), b = abs(ru(q * 1.9 + 13.).y - .5); return max(max(1. - smoothstep(.0, .030, a), .75 * (1. - smoothstep(.0, .030, b))), .16 + .30 * ru(p * 6.).z); }
  return .5; }`;
let ruido;
/** ruído de 32 cubos de lado que se repete: 128 KB, feito na hora */
export function ruidoPronto() {
  if (ruido) return ruido;
  const n = 32,
    d = new Uint8Array(n * n * n * 4);
  let s = 7;
  for (let i = 0; i < d.length; i++) d[i] = (s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 23;
  ruido = new T.Data3DTexture(d, n, n, n);
  ruido.minFilter = ruido.magFilter = T.LinearFilter;
  ruido.wrapS = ruido.wrapT = ruido.wrapR = T.RepeatWrapping;
  ruido.needsUpdate = true;
  return ruido;
}
/** cor de cada parte: quatro tons por parte; uCamo: [força, desenho, tamanho, metal] */
export const GL_ROUPA = /* glsl */ `
uniform vec3 uTonsR[${4 * PARTES.length}]; uniform vec4 uCamo[${PARTES.length}]; varying float vParte; varying vec3 vRep; vec4 gCamo = vec4(0.);
vec3 roupa(vec3 c) {
  int r = int(vParte + .5); gCamo = uCamo[r]; if (gCamo.x <= 0.) return c; vec3 a = uTonsR[4 * r], b = uTonsR[4 * r + 1], d = uTonsR[4 * r + 2], e = uTonsR[4 * r + 3];
  float l = dot(c, vec3(.3, .59, .11)), s = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + .02), k = gCamo.x * smoothstep(.62, .30, s * smoothstep(.02, .10, l)), t = pow(clamp(l * 1.5, 0., 1.), .55), u = gCamo.y < .5 ? t : desenho(gCamo.y, vRep * gCamo.z);
  vec3 q = u < .33 ? mix(a, b, u / .33) : u < .66 ? mix(b, d, (u - .33) / .33) : mix(d, e, min(1., (u - .66) / .34)); if (gCamo.y >= .5) q *= mix(.34, 1.34, smoothstep(.08, .92, t)); gCamo.w *= k; return mix(c, q, k); }`;

export function uniformesDaRoupa() {
  return {
    tRu: { value: ruidoPronto() },
    uTonsR: { value: Array.from({ length: 4 * PARTES.length }, () => new T.Color()) },
    uCamo: { value: Array.from({ length: PARTES.length }, () => new T.Vector4(0, 0, 1, 0)) },
  };
}
/** lê dados/pecas.bin; devolve uma função (material, número de vértices) → peça de cada vértice */
export function abrePecas(buf) {
  const n = new DataView(buf).getUint32(0, true),
    J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
    b = new Uint8Array(buf, 4 + n);
  return (nome, quantos) => {
    const e = [J.leve, J.alto].map((v) => v[nome]).find((v) => v?.[0] === quantos);
    if (!e) return null;
    const r = new Uint8Array(quantos);
    for (let k = e[1], i = 0; k < e[1] + e[2];) {
      const p = b[k++];
      let t = 0,
        s = 0,
        x;
      do {
        x = b[k++];
        t |= (x & 127) << s;
        s += 7;
      } while (x & 128);
      r.fill(p, i, (i += t));
    }
    return r;
  };
}
/** guarda em cada vértice a parte que ele pinta. peca: lista de abrePecas; sem ela, o que não se pinta (pistola, lente) */
export function poeParte(m, peca) {
  const p = new Uint8Array(m.geometry.attributes.position.count).fill(8);
  if (peca) for (let i = 0; i < p.length; i++) p[i] = PARTE[PECAS[peca[i]]];
  m.geometry.setAttribute('parte', new T.BufferAttribute(p, 1));
}
/** nos braços da primeira pessoa, a luva é o que está preso à mão */
export function parteDosBracos(m) {
  const g = m.geometry,
    J = g.attributes.skinIndex,
    W = g.attributes.skinWeight,
    M = m.skeleton.bones.map((b) => /hand|Thumb|Index|Middle|Ring|Little/i.test(b.name)),
    n = J.count,
    p = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let c = 0; c < 4; c++) if (M[J.getComponent(i, c)]) k += W.getComponent(i, c);
    p[i] = k > 0.5 ? 5 : 4;
  }
  g.setAttribute('parte', new T.BufferAttribute(p, 1));
}
/** pinta a roupa: partes = { camisa: { tons, desenho, tamanho, metal }, ... }; a que faltar fica com a cor de fábrica */
export function pintaRoupa(U, partes = {}) {
  PARTES.forEach((p, i) => {
    const q = partes[p];
    U.uCamo.value[i].set(q ? 1 : 0, q?.desenho ?? 0, q?.tamanho ?? 1, q?.metal ?? 0);
    if (q) q.tons.forEach((c, k) => U.uTonsR.value[4 * i + k].set(c));
  });
}
