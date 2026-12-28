// Quanto o jogo ocupa: soma textura por textura e malha por malha, compara com o teto do nível e avisa quando passa de 85%.
const MB = 1048576;
/** bytes por ponto de cada formato que o jogo usa */
const BPP = {
  36492: 1,
  37492: 0.5,
  37496: 1,
  37808: 1,
  33776: 0.5,
  33777: 0.5,
  33778: 1,
  33779: 1,
  36494: 1,
  36495: 1,
  35840: 0.5,
  35842: 0.5,
};
const uso = { texturas: new Map(), malhas: new Map(), audio: new Map(), tela: new Map() };

/** bytes de uma textura na placa, com as reduções dela */
export function pesoTextura(t) {
  if (!t) return 0;
  if (t.userData?.bytes) return t.userData.bytes;
  const mm = t.mipmaps?.length ? t.mipmaps : null,
    img = t.image ?? {},
    tipo = t.type === 1016 ? 8 : t.type === 1015 ? 16 : 4;
  let s = 0;
  if (t.isCompressedTexture && mm) for (const m of mm) s += Math.ceil(m.width / 4) * Math.ceil(m.height / 4) * 16 * (BPP[t.format] ?? 1);
  else s = (img.width ?? 0) * (img.height ?? 0) * tipo * (t.generateMipmaps ? 1.34 : 1);
  if (s) (t.userData ??= {}).bytes = s;
  return s;
}
export const pesoAlvo = (rt) =>
  rt
    ? rt.width *
      rt.height *
      ((rt.texture?.type === 1016 ? 8 : 4) * (rt.texture?.generateMipmaps ? 1.34 : 1) + (rt.depthBuffer ? 4 : 0)) *
      (rt.isWebGLCubeRenderTarget ? 6 : 1)
    : 0;
/** bytes de uma geometria: atributos e índices */
export function pesoMalha(g) {
  if (g.userData.bytes) return g.userData.bytes;
  const vistos = new Set();
  let s = 0;
  for (const a of [...Object.values(g.attributes), g.index]) {
    const b = a?.isInterleavedBufferAttribute ? a.data : a;
    if (!b || vistos.has(b)) continue;
    vistos.add(b);
    s += b.array?.byteLength ?? 0;
  }
  if (s) g.userData.bytes = s;
  return s;
}
/** soma as texturas e as malhas de um objeto 3D, cada uma uma vez */
export function pesoModelo(o) {
  const T = new Set(),
    G = new Set();
  o.traverse((m) => {
    if (m.geometry) G.add(m.geometry);
    for (const k of [m.material].flat()) if (k) for (const n in k) if (k[n]?.isTexture) T.add(k[n]);
  });
  let texturas = 0,
    malhas = 0;
  for (const t of T) texturas += pesoTextura(t);
  for (const g of G) malhas += pesoMalha(g);
  return { texturas, malhas };
}
export const conta = (tipo, nome, bytes) => void uso[tipo].set(nome, bytes);
export function contaModelo(nome, o) {
  const p = pesoModelo(o);
  conta('texturas', nome, p.texturas);
  conta('malhas', nome, p.malhas);
}
export const esquece = (nome) => {
  for (const k in uso) uso[k].delete(nome);
};
const soma = (m) => {
  let s = 0;
  for (const v of m.values()) s += v;
  return s;
};
/** o que o navegador gasta por conta própria e não dá para ler de dentro da página (medido no Chrome do Android com uma página vazia em WebGL) */
export const NAVEGADOR = 260 * MB;
/** retrato do momento: { texturas, malhas, audio, tela, codigo, total } em bytes */
export function retrato() {
  const r = {
    texturas: soma(uso.texturas),
    malhas: soma(uso.malhas),
    audio: soma(uso.audio),
    tela: soma(uso.tela),
    codigo: performance.memory?.usedJSHeapSize ?? 90 * MB,
  };
  r.total = r.texturas + r.malhas + r.audio + r.tela + r.codigo + NAVEGADOR;
  return r;
}
/** tabela por item, para a folha de orçamento */
export const tabela = () =>
  Object.fromEntries(Object.entries(uso).map(([k, m]) => [k, Object.fromEntries([...m].map(([n, b]) => [n, +(b / MB).toFixed(2)]))]));
/** quanto do teto está ocupado: a maior das partes, de 0 a 1 ou mais */
export function aperto(teto, r = retrato()) {
  let p = 0,
    qual = '';
  for (const k in teto) if (r[k] / teto[k] > p) ((p = r[k] / teto[k]), (qual = k));
  return { p, qual };
}
export const emMB = (b) => Math.round(b / MB);
