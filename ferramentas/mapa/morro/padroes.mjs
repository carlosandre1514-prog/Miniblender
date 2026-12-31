// As superfícies da ilha viram poucas texturas em repetição, uma por padrão (tijolo, chapisco, telha…), cada uma com um lugar numa folha de camadas.
// O que muda só de cor (reboco creme, reboco azul) usa o mesmo padrão: ele é assado de preto e de branco, e a diferença diz onde a tinta entra.
// node padroes.mjs <saida.js>   → receita para ferramentas/exporta.cjs; quem junta as folhas é padroes.py
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url)), L = readFileSync(join(AQUI, '../../../recipes/mapas/morro.js'), 'utf8').split('\n');
const ate = (s) => L.findIndex((l) => l.startsWith(s)), mats = L.slice(0, ate('/* ---------- kit de construção')), i0 = ate('const CONC = lajeado'), finais = L.slice(i0, ate('/* ---------- relevo: platôs'));
/** camada → [expressão com COR no lugar da tinta (ou sem), lado em metros] */
export const PADROES = [
  ['concreto', 'lajeado(0, COR)'], ['chapisco', 'chapisco'], ['paralele', 'PARAL'], ['terra', 'terra'], ['asfalto', 'asfalto'], ['tijolo', 'tijolo'], ['rua', 'rua'], ['areiao', 'AREIAO'],
  ['telha_nova', "zincado(COR, 'X', 0.1)"], ['telha_gasta', "zincado(COR, 'X', 0.4)"], ['telha_velha', "zincado(COR, 'X', 0.7)"], ['madeira', 'VELHA'], ['tabua', 'TABUA'], ['reboco', "reboco(COR, 'X', 0.55)"],
  ['tinta', "pintado(COR, 'X', 0.45)"], ['lataria', "pintado(COR, 'X', 0.08)"], ['zinco', 'ZINCO'], ['ferro', "ferro(COR, 'X')"], ['demao', "demao(COR, 'X')"], ['lona', "lona(COR, 'X')"], ['borracha', 'borracha'], ['vidro', 'vidro'], ['grama', 'GRAMA'], ['brita', 'brita'],
  ['rocha', 'ROCHA_'], ['areia', 'AREIA_'], ['casca', 'CASCA_'],
];
/** o que só existe na natureza: granito do paredão, areia da praia e casca de árvore */
const NATUREZA = [
  `const ROCHA_ = mat({ color: '#77726a', rough: 0.9 }).name('R').glsl('vec2 q=P.xy; float n=fbm(vec3(q*0.9,3.0),6), g=fbm(vec3(q*7.0,1.0),5), f=noise(vec3(q*170.0,2.0)), h=fbm(vec3(q*26.0,6.0),4), e=fbm(vec3(q.x*3.4,q.y*0.5,9.0),5); vec3 w=warp(vec3(q,2.0),0.28,1.5); float r=line(abs(noise(w*1.05)),0.010), r2=line(abs(noise(w*2.6+7.0)),0.006); vec4 c=cells(q*52.0); float l=0.5+0.34*n+0.22*g+0.14*h+0.07*f; s.color=vec3(1.0,0.965,0.91)*clamp(l,0.05,1.0)*0.62; s.color=mix(s.color,s.color*vec3(1.12,0.93,0.72),smoothstep(0.05,0.5,fbm(vec3(q*1.6,14.0),4))*0.6); s.color*=1.0-0.4*smoothstep(0.02,0.5,e); s.color=mix(s.color,vec3(0.6,0.585,0.53),step(0.86,c.w)*(1.0-smoothstep(0.1,0.42,c.x))*0.45); s.color*=1.0-0.72*r; s.color*=1.0-0.45*r2; s.height=n*0.035+g*0.018+h*0.006-r*0.03-r2*0.01+f*0.0008; s.rough=0.9;').tile(4);`,
  `const AREIA_ = mat({ color: '#c9b48a', rough: 0.95 }).name('A').glsl('vec2 q=P.xy; float n=fbm(vec3(q*1.1,3.0),5), g=noise(vec3(q*330.0,2.0)), k=fbm(vec3(q*9.0,5.0),4), o=sin((q.y+0.16*fbm(vec3(q*1.3,8.0),4))*62.8318)*0.5+0.5; float p=smoothstep(-0.1,0.4,fbm(vec3(q*0.8,19.0),3)); vec4 c=cells(q*44.0); s.color=vec3(0.66,0.63,0.58)*(0.9+0.16*n+0.09*k+0.16*g+0.06*o*p); s.color=mix(s.color,vec3(0.86,0.83,0.78),step(0.93,c.w)*(1.0-smoothstep(0.08,0.24,c.x))*0.8); s.height=o*p*0.006+n*0.01+k*0.004+g*0.0004; s.rough=0.95;').tile(3);`,
  `const CASCA_ = mat({ color: '#5a4a38', rough: 0.95 }).name('C').glsl('vec2 q=P.xy; vec3 w=warp(vec3(q*vec2(1.0,0.28),2.0),0.05,6.0); float r=ridge(vec3(w.xy*vec2(26.0,18.0),1.0),4), n=fbm(vec3(q*4.0,3.0),5), f=noise(vec3(q*vec2(190.0,70.0),2.0)); s.color=vec3(0.62,0.585,0.53)*(0.42+0.75*r+0.22*n+0.1*f); s.color=mix(s.color,vec3(0.5,0.56,0.38),smoothstep(0.15,0.5,fbm(vec3(q*2.0,17.0),4))*0.45); s.height=r*0.014+n*0.003; s.rough=0.95;').tile(1);`,
];
const out = process.argv[2], so = process.argv[3]; // so: expressão que escolhe algumas camadas
if (out) {
  const T = [...mats, ...finais, ...NATUREZA];
  let k = 0; const poe = (nome, e) => T.push(`{ const m = (${e}).name('${nome}').res(1); add('${nome}', box(1, 1, 0.1).move(${(k % 8) * 1.4}, 0, ${Math.floor(k++ / 8) * 1.4}), m); }`);
  for (const [n, e] of PADROES.filter(([n]) => !so || new RegExp(so).test(n))) if (e.includes('COR')) { poe(n + '_0', e.replace('COR', "'#000000'")); poe(n + '_1', e.replace('COR', "'#bcbcbc'")); } else poe(n, e);
  writeFileSync(out, T.join('\n')); console.log(k, 'texturas');
}
