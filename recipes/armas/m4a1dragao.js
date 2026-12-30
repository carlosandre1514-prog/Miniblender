// M4A1 "Dragão": cabeça de dragão prateada, garras, ouro e cristais que vão do roxo ao azul sobre uma M4A1 negra com mira holográfica, feita a partir da ficha enviada pelo usuário.
// 845 mm de comprimento. Milímetros, x = 0 na frente da caixa superior, y = 0 no eixo do cano.
const g = gun('M4A1 Dragão', { finish: 'Anodizado', stock: 'Preto', wear: 0 });
const brilho = param('brilho', 1, { min: 0, max: 3, label: 'Brilho dos cristais' });

/* ---------- da ficha para a arma ---------- */
// a ficha mostra o lado esquerdo: u, v são pontos da imagem; 1 ponto = 0,56 mm. O terceiro número, quando há, é a altura da aresta em mm
const X = (u) => (835 - u) * 0.56, Y = (v) => (176.5 - v) * 0.56, uDe = (x) => 835 - x / 0.56, vDe = (y) => 176.5 - y / 0.56;
const D = (L) => L.map(([u, v, h]) => (h === undefined ? [X(u), Y(v)] : [X(u), Y(v), h]));

/* ---------- materiais ---------- */
// metal escuro acetinado com o fio claro nas quinas, como nas linhas da ficha. O cortador guarda em rim e ridge a distância (mm) até a borda e a aresta
const FIO = `float id=attr('id'), tem=step(0.0001,id), le=attr('rim'), lr=abs(attr('ridge')), w=lr+max(le,0.0), t=sat(le/max(w,0.3)), fc=hash(floor(N*9.0+0.5)+id*31.0), lad=0.5+0.5*dot(N,normalize(vec3(-0.30,0.82,(N.z<0.0?-1.0:1.0)*0.45)));`;
const negro = (cor, rough, metal, borda, k) => mat({ color: cor, rough, metal }).glsl(
  `${FIO} float a=fbm(P*38.0,3), e=max(tem*max(line(lr*0.001,0.00030),0.9*line(le*0.001,0.00030)),(1.0-tem)*smoothstep(0.40,0.86,EDGE));
  s.color*=(1.0+0.07*a)*mix(1.0,0.70+0.62*fc,0.7*tem); s.rough=sat(s.rough+0.03*a+0.10*tem*(fc-0.5)); s.color=mix(s.color,$borda,e*$k); s.metal=mix(s.metal,1.0,e*$k); s.rough=mix(s.rough,0.26,e*$k);`, { borda, k }, { label: 'Quina viva' })
  .layer('cavitycolor', { color: '#020303', amount: 0.4 });
const preto = negro('#37373d', 0.31, 0.78, '#b9b9c6', 0.8).name('Negro acetinado');
const trilho = negro('#303036', 0.38, 0.7, '#b4b4c2', 0.7).name('Negro do trilho');
// chapas da carroceria: um tom acima do corpo, para as facetas aparecerem
const grafite = negro('#5a5a64', 0.34, 0.74, '#a9a9b8', 0.75).name('Grafite');
const fosco = negro('#1a1a1e', 0.5, 0.45, '#74747e', 0.5).res(0.5).name('Negro fosco');
// zona de cor com corte seco: polígono da ficha, em u, v. Serve para a peça que troca de prata para ouro numa linha. w: meia largura da passagem (mm); k: força
const zonasGLSL = (Z, w = 0.13, k = 1) => Z.map(([L, cor]) => { const G = D(L), n = G.length, c = srgb(cor).map((q) => (q ** 2.2).toFixed(4));
  return `{const vec2 Q[${n}]=vec2[](${G.map(([x, y]) => `vec2(${x.toFixed(3)},${y.toFixed(3)})`).join(',')}); vec2 z=P.xy*1000.0; float d=1e9, f=-1.0; for(int i=0,j=${n - 1};i<${n};j=i,i++){ vec2 e=Q[j]-Q[i], q=z-Q[i], b=q-e*clamp(dot(q,e)/dot(e,e),0.0,1.0); d=min(d,dot(b,b)); bvec3 h=bvec3(z.y>=Q[i].y,z.y<Q[j].y,e.x*q.y>e.y*q.x); if(all(h)||all(not(h))) f=-f; } vc=mix(vc,vec3(${c}),smoothstep(-${w.toFixed(3)},${w.toFixed(3)},f*sqrt(d))${k < 1 ? `*${k}` : ''});}`; }).join('\n  ');
// lâmina lapidada: cada faceta num tom, mais clara para cima, com o fio claro da lapidação. A cor vem da malha; com a marca duo, a faceta virada para cima é prata e a de baixo fica com a cor da malha.
// prata: acetinada, sombra lilás. Ouro: âmbar na sombra, laranja de lado e pêssego virado para a luz. Cor viva: escurece pouco. Por baixo, um rebatido fraco guardado na luz própria: a face virada para o chão mostra a cor dela, como na ficha, em vez de sumir no preto. No ouro o rebatido é âmbar e pega também a face de lado
const lapidado = (Z = []) => mat({ color: '#ffffff', rough: 0.27, metal: 0.85 }).glsl(
  `${FIO} float a=fbm(P*32.0,3), e=tem*max(line(lr*0.001,0.00019),0.9*line(le*0.001,0.00017))*step(-0.05,le), cima=smoothstep(-0.03,0.03,N.y-0.02);
  vec3 vc=VC; ${zonasGLSL(Z)}
  vec3 c=mix(vc,vec3(0.86,0.85,0.95),step(0.5,attr('duo'))*cima); float mx=max(c.r,max(c.g,c.b)), viva=smoothstep(0.30,0.62,(mx-min(c.r,min(c.g,c.b)))/max(mx,0.001)), au=smoothstep(0.10,0.34,c.r-c.b), k=smoothstep(0.24,0.88,lad); c*=mix(mix(vec3(0.95,0.95,1.05),vec3(1.0),viva),vec3(1.0,0.76,0.72),au);
  vec3 tom=mix(mix(vec3(0.40,0.37,0.55),vec3(0.62,0.58,0.76),viva),vec3(0.34,0.24,0.17),au); tom=mix(tom,vec3(1.0),k);
  s.color=c*tom*(0.94+0.09*fc)*(1.0+0.025*a)+au*mx*smoothstep(0.76,0.97,lad)*vec3(0.0,0.10,0.07); s.color*=mix(1.0,0.86,(1.0-t)*tem*smoothstep(1.0,5.0,w)); float cl=max(s.color.r,max(s.color.g,s.color.b)); s.color*=mix(vec3(pow(cl,0.25)),vec3(1.0,0.832,0.60)*0.84*pow(cl,2.52),au);
  s.metal=mix(0.85,0.95,au); s.rough=sat(mix(0.26,0.21,au)+0.02*a+0.07*(fc-0.5)); s.color=mix(s.color,mix(vec3(1.0),vec3(1.0,0.86,0.60),au),0.8*e); s.rough=mix(s.rough,0.2,e);
  s.emit=c*mix(mix(vec3(0.13,0.12,0.17),vec3(0.24),viva)*smoothstep(0.25,-0.55,N.y),vec3(1.006,0.738,0.201)*(0.7+0.6*fc)*smoothstep(0.7,-0.6,N.y),au)*mix(0.35,1.0,AO)*(0.28+mix(0.5,0.14,au)*e);`, {}, { label: 'Metal lapidado' })
  .layer('cavitycolor', { color: '#0c0a10', amount: 0.25 }).res(1.45);
const prata = lapidado().name('Prata'), ouro = lapidado().name('Ouro');
const aco = g.steel('#8b8f96', 0.26);
/** cor por pontos: cada ponto [u, v, cor] da ficha manda perto dele, e entre eles a cor passa de um para o outro */
const TONS = [];
const pinta = (m, A) => { const L = A.map(([u, v, c]) => [X(u), Y(v), srgb(c).map((q) => q ** 2.2)]), n = TONS.push(L) - 1; m = m.attr('tom', 1, () => n); if (L.length === 1) return m.color(() => A[0][2]);
  return m.color((p) => { let s = 0, c = [0, 0, 0]; for (const [x, y, q] of L) { const w = 1 / ((p.x - x) ** 2 + (p.y - y) ** 2 + 0.3) ** 2.6; s += w; c = c.map((o, i) => o + w * q[i]); } return toHex(c.map((o) => (o / s) ** (1 / 2.2))); }); };
// cristal: pedra lapidada que vai do roxo ao azul numa peça só. Em FACES, a pedra pode ter facetas de cor com corte seco. O tom é achado em cada ponto da textura, pela lista de pontos da peça, e não só nos vértices: a faceta grande guarda a passagem inteira. A cor enche a pedra, como na ficha, e os cacos de luz passam por cima
const cristal = {}, FACES = {}, pedra = (m, faces = []) => { const ids = [...new Set(m.attrs.tom.data)], T = ids.flatMap((i) => TONS[i]); let n = 0;
  const faixa = ids.map((i) => { const L = TONS[i], a = n, perto = L.map(([x, y], j) => Math.min(...L.map(([s, t], o) => (o === j ? 1e9 : Math.hypot(x - s, y - t))))), d = L.length > 1 ? perto.reduce((s, q) => s + q, 0) / L.length : 5; n += L.length; return `if(k==${i}){a=${a};b=${n};g=${(0.5 / (0.6 * d) ** 2).toFixed(5)};}`; }).join('');
  return mat({ color: '#ffffff' }).glsl(`const vec2 PT[${n}]=vec2[](${T.map(([x, y]) => `vec2(${x.toFixed(2)},${y.toFixed(2)})`).join(',')}); const vec3 CT[${n}]=vec3[](${T.map(([, , c]) => `vec3(${c.map((q) => q.toFixed(3)).join(',')})`).join(',')});
  int k=int(attr('tom')+0.5), a=0, b=${n}; float g=0.05, soma=0.0; ${faixa} vec3 c=vec3(0.0); for(int i=a;i<b;i++){ vec2 d=P.xy*1000.0-PT[i]; float q=dot(d,d), w=exp(-q*g)+1e-5/(q+1.0); c+=w*CT[i]; soma+=w; } vec3 vc=c/soma; ${zonasGLSL(faces, 0.12, 0.82)}
  float hi=max(vc.r,max(vc.g,vc.b)), lo=min(vc.r,min(vc.g,vc.b)); VC=hi*pow(max(vc/max(hi,1e-4),vec3(1e-4)),mix(vec3(1.6),vec3(0.84),(vc-lo)/max(hi-lo,1e-4)));`, {}, { label: 'Tons da ficha' })
    .layer('jewel', { mesh: 1, size: 0.011, glow: brilho * 1.5, edge: 0.6, fill: 1.2 }).phys({ gem: 0.27, ior: 1.58, clearcoat: 0.18, clearcoatRoughness: 0.12, specularIntensity: 0.15 }).res(1.6).name('Cristal'); };
const BRANCO = '#eeecf6', DOURO = '#ffb21c', branca = (m) => m.color(() => BRANCO), dourada = (m) => m.color(() => DOURO);
/** prata em cima e a cor dada por baixo de cada aresta */
const duo = (m, A) => (typeof A === 'string' ? m.color(() => A) : pinta(m, A)).attr('duo', 1, () => 1);
// os dois lados iguais dividem a mesma área da textura, que assim fica mais nítida; ficam de fora as peças com um lado diferente do outro, a que tem a marca escrita, o trilho (visto de cima ao mirar) e os vidros
const SOLO = /^(Caixa superior|Painel do gatilho|Trilho|Transportador|Ferrolho|Painéis claros|Lâminas da caixa|Traseira da mira|Fios da traseira|Rasgo da traseira|Ouro da traseira|Retém|Ouro do retém|Alça direita|Ouro da alça|Botão|Barra do retém|Trava|Estojos|Vidro|Retículo)/;
const BASE = {}, posta = g.part.bind(g);
g.part = (n, m, k, o) => { BASE[n] = Array.isArray(m) ? join(m) : m; return posta(n, SOLO.test(n) ? BASE[n] : BASE[n].mirror('z').twins(), k === cristal ? pedra(BASE[n], FACES[n]) : (k ?? preto), o); };

/* ---------- caixa superior: oca, com a janela de ejeção dentro da faixa escura da direita ---------- */
const EF = 17.5; // eixo do ferrolho
const meiaS = [[14, -8], [17.2, -4.5], [17.2, 9], [15.6, 12], [14, 13.6], [14, 24.8], [16.6, 27], [16.6, 29], [12.4, 32], [8.4, 33]];
let sup = g.bar(shape([...meiaS, ...meiaS.slice().reverse().map(([z, y]) => [-z, y])]), -186, 0, { b: 0.9 });
sup = sup.subtract(g.bar(circle(11, 40), -184.5, -6, { y: EF }), g.box(-190, -20, 27, 32.6, 7), g.box(-66, -16, -12, 14, 23.4), g.box(-107, -55, 14, 25, 14, { z: 18, r: 1.4 }), g.box(-109, -53, 13.8, 25.6, 1.6, { z: 14.4, r: 1.8 }));
// a quina de cima fica na sombra do trilho, como na ficha
const pretoS = negro('#37373d', 0.31, 0.78, '#b9b9c6', 0.8).glsl('s.color*=mix(1.0,0.6,smoothstep(0.45,0.8,N.y));', {}, { label: 'Topo na sombra' }).name('Negro acetinado');
g.part('Caixa superior', sup.bevel({ width: 0.5, segments: 1, angle: 40 }), g.hollow(pretoS, -186, -4, -8, 30, 13.2));
// em pedaços que se encostam no fundo de um vão do trilho: numa tira só, o comprimento dele mandaria no tamanho da textura da arma inteira
const fatias = (m, L) => join([null, ...L].map((a, i, q) => { let p = m; if (i) p = p.cut({ normal: [1, 0, 0], offset: a, keep: 'above', cap: true }); if (i < q.length - 1) p = p.cut({ normal: [1, 0, 0], offset: q[i + 1], keep: 'below', cap: true }); return p; }));
g.part('Trilho superior', fatias(g.rail(-150, 30, 32.1, { base: 3 }), [-52.26]), trilho);
g.part('Transportador do ferrolho', [g.turn([[-124, 9.8], [-123, 10.6], [-52, 10.6], [-51, 9.8]], { y: EF, seg: 48, bore: 5.4 }).subtract(...Array.from({ length: 6 }, (_, i) => g.box(-112 + i * 3.2, -110.6 + i * 3.2, EF - 4, EF + 5, 3, { z: 10.8 })), g.box(-84, -66, EF - 2, EF + 4, 3, { z: 11, r: 1.4 })), ...[-78, -72].map((x) => g.turn([[0, 1.3], [0.9, 1.3], [1.2, 0.9]], { seg: 16 }).rotate(0, -90, 0).move(x, EF + 1, 9))], aco);
g.part('Ferrolho', [g.turn([[-60, 5.2], [-43, 5.6], [-42.4, 7.4], [-36, 7.4]], { y: EF, seg: 40 }), ...[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5].map((a) => g.box(-36, -30, 4, 8, 3.8, { r: 0.4 }).rotate(a, 0, 0).move(0, EF, 0))], aco);

/* ---------- caixa inferior com o poço do carregador aberto ---------- */
// eixo do carregador: desce reto e curva para a frente, como na ficha
const carr = { x: -41.1, y: 3.6, len: 145, straight: 6, lean: 0, radius: 200, steps: 30 };
const contornoI = D([[840, 172], [847, 186], [847, 200], [856, 211], [857, 233], [853, 241], [955, 273], [953, 236], [964, 223], [1060, 222], [1138, 226], [1143, 218], [1152, 212], [1190, 211], [1199, 206], [1200, 186], [1190, 172]]);
let inf = g.plate(contornoI, 30, { b: 1.8, seg: 1 }).subtract(g.mag({ ...carr, y: 30, straight: 32.4, len: 130, d: 46, w: 23.8, r: 2.4 }).body, g.box(-150, -72, -29, 8, 14));
g.part('Caixa inferior', inf.bevel({ width: 0.45, segments: 1, angle: 40 }), g.hollow(preto, -160, 1, -70, 8, 11.8));

/* ---------- guarda-mato, gatilho e punho ---------- */
g.part('Guarda-mato', g.plate(shape(D([[955, 222], [955, 262], [968, 270], [983, 281], [1040, 281.5], [1052, 275], [1063, 268], [1066, 255], [1064, 222]])).subtract(shape(D([[984, 224], [973, 232], [968, 242], [969, 256], [975, 267], [985, 275], [1036, 275], [1048, 266], [1055, 257], [1057, 243], [1053, 231], [1046, 224]]))), 11.5, { b: 1.1, seg: 1 }), preto);
g.part('Gatilho', g.plate(smooth2(D([[1012, 218], [1014, 226], [1020, 233], [1023.6, 241], [1024, 249], [1021, 257], [1014.6, 264.6], [1019, 264.6], [1026.6, 257], [1031.6, 247], [1031.6, 238], [1029, 229], [1030, 218]]), 3), 6.4, { b: 1.4, seg: 2 }).color(() => DOURO), ouro);

/* ---------- cano e guarda-mão ---------- */
// começa pouco antes da boca do guarda-mão: o resto ficaria escondido lá dentro, gastando textura
g.part('Cano', g.barrel([[226, 9], [270, 9], [271, 9.8], [274, 9.8], [275, 9], [329, 9]], 5.56), preto);
// corpo de oito lados. Na frente ele afina e deixa a cabeça do dragão solta por cima, como na ficha
const secG = [[8, 30], [13.5, 28.6], [19.6, 22], [21, 14], [21, -8], [15.5, -17], [8, -20]];
const anel = (x, kz, cima, baixo, sobe = 0) => { const L = secG.map(([z, y]) => [z * kz, sobe + (y > 0 ? y * cima : y * baixo)]); return [...L, ...L.slice().reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [x, y, z]); };
const estica = (R, q = 20) => { const n = R[0].length; return mesh(R.flat(), [...R.slice(1).flatMap((_, i) => Array.from({ length: n }, (_, k) => { const q = (k + 1) % n; return [i * n + k, i * n + q, (i + 1) * n + q, (i + 1) * n + k]; })), Array.from({ length: n }, (_, k) => n - 1 - k), Array.from({ length: n }, (_, k) => (R.length - 1) * n + k)]).triangulate().fixNormals().shade(q); };
// a janela de cada lado mostra o tubo por dentro
const janelaG = D([[598, 171], [607, 162], [624, 157.5], [655, 156.5], [673, 160], [688, 168], [697, 180], [700, 191], [688, 201], [660, 206], [622, 197], [602, 184]]);
const cascaG = estica([anel(0.4, 0.95, 0.95, 0.95), anel(2.4, 1, 1, 1), anel(132, 1, 1, 1), anel(152, 0.96, 0.8, 1), anel(172, 0.88, 0.58, 0.95), anel(188, 0.8, 0.49, 0.9), anel(232, 0.76, 0.47, 0.85), anel(238, 0.66, 0.41, 0.74)]);
g.part('Guarda-mão', [cascaG.subtract(g.plate(janelaG, 60, { b: 0 }), g.turn([[X(704), 15.6], [X(593), 15.6]], { seg: 48 })).bevel({ width: 0.5, segments: 1, angle: 40 })], preto);
// para assentar as lâminas, conta o guarda-mão com o fundo da janela raso
BASE['Guarda-mão'] = cascaG.subtract(...[1, -1].map((v) => g.plate(janelaG, 12, { b: 0 }).move(0, 0, 21 * v)));
// tubo por dentro da janela, em metal azulado, com uma cinta no meio
const indigo = negro('#2d2950', 0.32, 0.8, '#8479c4', 0.75).name('Metal índigo');
g.part('Tubo do guarda-mão', [g.turn([[X(708), 12.4], [X(589), 12.4]], { seg: 40 }), ...[[X(651), X(647.4)], [X(700), X(692)], [X(603), X(596)]].map(([a, b]) => g.turn([[a - 0.4, 13.2], [a, 14.2], [b, 14.2], [b + 0.4, 13.2]], { seg: 40 }))], indigo);
const oito = (r, c) => [[r - c, r], [r, r - c], [r, c - r], [r - c, -r], [c - r, -r], [-r, c - r], [-r, r - c], [c - r, r]]; // z, y: oito lados com a quina cortada em c
const prisma = (x0, x1, r, c, o = {}) => g.bar(shape(oito(r, c)), x0, x1, { b: 0.5, ...o });

/* ---------- boca: oito lados, frente dourada com o entalhe, vãos com a luz por dentro e a cinta atrás ---------- */
const RB = 12.7, CB = 7.44, naBoca = (y) => RB - Math.max(0, Math.abs(y) - (RB - CB)); // meia largura do quebra-chamas em cada altura
const recorta = (L, z0, z1) => [1, -1].map((s) => g.plate(D(L), z1 - z0, { b: 0 }).move(0, 0, ((z0 + z1) / 2) * s));
const cascaB = prisma(X(228), X(88.6), RB, CB, { b: 0.8 }).subtract(g.turn([[330, 9.7], [430, 9.7]], { seg: 48 }), g.turn([[340, 8.6], [430, 8.6]], { seg: 48 }), g.turn([[415.2, 8.4], [418.5, 10.2]], { seg: 48 }),
  ...recorta([[110, 182], [118, 173], [150, 172], [196, 174], [211, 176], [213, 187], [209, 191], [120, 189]], 8.6, 20), ...recorta([[169, 161.4], [212, 160.4], [208, 167.6], [175, 167.6]], 5, 20),
  ...recorta([[93.6, 162], [106.6, 169.6], [104, 175], [98.4, 182.4], [91.8, 182.6]], 8.4, 20), g.box(X(206), X(172), 6, 14, 4.6, { r: 1 }), g.box(X(206), X(172), -14, -6, 4.6, { r: 1 }))
  .intersect(g.plate(D([[88, 183.6], [91, 158], [95, 153], [100, 148], [260, 148], [260, 206], [100, 206], [97, 200]]), 60, { b: 0 }));
const douradoB = g.plate(D([[84, 148], [164, 148], [168, 158.5], [155, 169], [150, 172.5], [118, 173], [109, 182], [119, 189], [152, 190], [158, 191], [168, 199.5], [168, 206], [84, 206]]), 60, { b: 0 });
g.part('Frente do quebra-chamas', cascaB.intersect(douradoB).bevel({ width: 0.35, segments: 1, angle: 40 }).color(() => DOURO), ouro);
g.part('Quebra-chamas', [cascaB.subtract(douradoB).bevel({ width: 0.35, segments: 1, angle: 40 }), prisma(X(248), X(231), 12.9, 7.4, { b: 0.9 }).subtract(...recorta([[232.4, 160.6], [239, 160.6], [238, 172], [232.4, 172]], 9.4, 20)), prisma(X(232), X(227), 11, 6)], preto);
g.part('Punho da boca', [1, -1].map((s) => { const m = gemcut(D([[213.6, 175], [217.4, 167.4], [215.4, 161.4], [227.2, 161.4], [227.2, 185], [217.4, 185], [213.8, 181]]), [D([[217.4, 167.4], [220.6, 172.4], [220.6, 180], [217.4, 185]])], { rise: 0.2, wall: 0.5, sink: 1, on: () => 12.5 }); return s > 0 ? m : m.scale(1, 1, -1); }), grafite);
// quinas da boca: em cima a faixa de prata; embaixo, atrás da frente dourada, a faixa de bronze que passa pelo violeta
g.part('Quina da boca', [...[1, -1].map((s) => pinta(g.bar(shape([[7.3, 9.8], [8, 10.3], [5.7, 12.9], [4.9, 12.5]].map(([z, y]) => [z * s, y])), X(228), X(112), { b: 0.18 }), [[116, 155, '#f4dcb0'], [128, 155, '#c8d8ee'], [150, 155, '#c0d2ee'], [170, 155, '#ece2fa'], [224, 155, '#f4f0fc']])),
  ...[1, -1].map((s) => pinta(g.bar(shape([[9.4, -7.8], [10, -8.7], [5.8, -13], [4.9, -12.5]].map(([z, y]) => [z * s, y])), X(228), X(170), { b: 0.18 }), [[172, 197, '#6a4a7c'], [186, 197, '#5c4468'], [204, 197, '#6e5058'], [214, 197, '#9a6a3e'], [226, 197, '#a8743c']]))], prata);
g.part('Alma do cano', g.turn([[326, 9.5], [X(97), 9.5]], { bore: 4.2, seg: 48 }), fosco);

/* ---------- filete de ouro por baixo do cano e coleira de espinhos ---------- */
const arcoC = (r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [r * Math.sin(a), -r * Math.cos(a)]; });
g.part('Filete do cano', g.bar(shape([...arcoC(9.45, -0.72, 0.72), ...arcoC(8.6, 0.68, -0.68)]), X(378), X(251), { b: 0.2 }).color(() => '#d8902c'), ouro);
g.part('Anel do cano', [g.turn([[X(389.4), 9.4], [X(388.4), 10.1], [X(384), 10.1], [X(383), 9.4]], { seg: 48 }), ...[1, -1].map((s) => g.turn([[0, 1.6], [0.9, 1.6], [1.3, 1.1]], { seg: 20 }).rotate(0, -90 * s, 0).move(X(350), 2.4, 8.2 * s))], preto);
const aneco = prisma(X(411), X(392), 13.4, 7.6, { b: 0.7 }).subtract(g.bar(circle(8.9, 40), 220, 260));
g.part('Coleira', [aneco.subtract(...recorta([[397, 146], [412.6, 146], [409, 167], [403, 169], [397, 166]], 3, 20), ...recorta([[393.6, 185], [406, 187], [406, 204], [396, 204]], 3, 20)),
  ...[1, -1].map((s) => { const m = gemcut(D([[393.4, 176.4], [408.4, 176], [411.6, 179], [407.4, 186], [399, 185.4], [393.6, 183]]), [D([[393.4, 176.4], [401, 180.4], [411.6, 179]]), D([[401, 180.4], [399, 185.4]])], { rise: 0.5, wall: 1.3, sink: 3, on: () => 13.2 }); return s > 0 ? m : m.scale(1, 1, -1); })].map((m) => m.color(() => DOURO)), ouro);
g.part('Fundo da coleira', prisma(X(410.4), X(392.6), 11.9, 6.9), grafite);

/* ---------- punho, tubo e corpo da coronha ---------- */
g.part('Punho', g.plate(D([[1064, 214], [1062, 240], [1061, 273], [1070, 277], [1080, 283], [1086, 293], [1087.6, 306], [1094, 313], [1104, 332], [1113, 350], [1120, 364], [1126, 372], [1140, 378], [1176, 364], [1184, 352], [1177, 330], [1165, 308], [1152, 290], [1144, 274], [1136, 262], [1130, 253], [1128, 243], [1131, 234], [1138, 225], [1138, 214]]), 26, { b: 4.4, seg: 1 }), preto);
g.part('Tubo da coronha', [g.turn([[-178, 11.4], [-262, 11.4]], { y: 6, seg: 40 }), g.turn([[-184, 13], [-185, 13.8], [-190.6, 13.8], [-191.6, 13]], { y: 6, seg: 8 })], preto);
g.part('Coronha', [
  g.plate(D([[1244, 150], [1262, 147], [1290, 134], [1396, 132], [1440, 135], [1500, 135], [1530, 140], [1552, 150], [1540, 166], [1520, 182], [1506, 192], [1512, 200], [1528, 211], [1541, 227], [1530, 262], [1502, 260], [1475, 248], [1450, 237], [1420, 223], [1380, 217], [1340, 219], [1300, 221], [1270, 221], [1244, 208]]), 24, { b: 4.4, seg: 1 }),
  g.plate(D([[1490, 205], [1512, 200], [1530, 212], [1545, 232], [1556, 262], [1557.6, 290], [1553, 318], [1546, 340], [1537, 344], [1535, 326], [1530, 301], [1515, 278], [1500, 259], [1486, 250]]), 20, { b: 2, seg: 1 }),
  g.plate(D([[1196, 176], [1262, 176], [1276, 200], [1270, 226], [1264, 214.4], [1214, 214.4], [1202, 203]]), 20, { b: 2, seg: 1 }),
], preto);

/* ---------- lâminas ---------- */
const semente = rng(23), vira = (m, s) => (s > 0 ? m : m.scale(1, 1, -1)), par = (L) => [1, -1].flatMap((s) => L.map((m) => vira(m, s)));
// altura da lateral em cada ponto: a raiz das lâminas assenta em cima do corpo, em vez de sumir dentro dele
const PS = 2, GX = -442, GY = -130, NX = 440, NY = 96, chao = (() => {
  const corpo = bvhOf(join(Object.entries(BASE).filter(([k]) => /^(Caixa|Punho|Guarda-m[aã]o|Tubo da coronha|Coronha|Cano|Frente do|Quebra)/.test(k)).map(([, m]) => m)).triangulate()), A = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const h = corpo.raycast([GX + i * PS, GY + j * PS, -70], [0, 0, 1], 70); A[i + j * NX] = h ? Math.max(0, -h.p[2]) : 0; }
  return (x, y) => { const u = clamp((x - GX) / PS, 0, NX - 1.01), v = clamp((y - GY) / PS, 0, NY - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = i + j * NX; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + NX] * (1 - a) + A[k + NX + 1] * a) * b; };
})();
const corta = (G, R, o) => { const id = semente.next(); return gemcut(G, R, o).attr('id', 1, () => id); };
/** distância do meio da arma por trechos: [u, z] em ordem de u */
const porU = (L) => (x) => { const u = uDe(x); for (let i = 1; i < L.length; i++) if (u <= L[i][0] || i === L.length - 1) return lerp(L[i - 1][1], L[i][1], clamp((u - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), 0, 1)); };
/** superfície entre duas linhas, a de cima e a de baixo, com pontos [u, v, z] em ordem de u */
const manta = (T, B) => { const em = (L, u) => { for (let i = 1; i < L.length; i++) if (u <= L[i][0] || i === L.length - 1) { const a = L[i - 1], b = L[i], t = clamp((u - a[0]) / (b[0] - a[0] || 1), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } }; return (x, y) => { const u = uDe(x), v = vDe(y), [va, za] = em(T, u), [vb, zb] = em(B, u); return lerp(za, zb, clamp((v - va) / (vb - va || 1), 0, 1)); }; };
/** lâmina solta, facetada dos dois lados. A ponta é o primeiro ponto; z diz a que distância do meio da arma ela fica: [base, ponta] ou uma função */
const lam = (G, R, z, o = {}) => {
  const C = D(G), [tx, ty] = C[0], n = C.length - 1, bx = C.slice(1).reduce((a, p) => a + p[0], 0) / n, by = C.slice(1).reduce((a, p) => a + p[1], 0) / n, l2 = (tx - bx) ** 2 + (ty - by) ** 2, w = o.wall ?? 0.7, f = o.folga ?? 0.5;
  const alt = typeof z === 'function' ? z : (x, y) => Math.max(lerp(z[0], z[1], ((x - bx) * (tx - bx) + (y - by) * (ty - by)) / l2), chao(x, y) + f); if (o.pe !== 0) pes(G, alt);
  return corta(C, R.map(D), { rise: 0.62, wall: w, back: 'twin', ...o, on: (x, y) => alt(x, y) - w / 2 });
};
// pé escondido debaixo de cada lâmina solta: um pino negro que sai do corpo e morre dentro dela, onde ela é mais larga
const PES = [], pes = (G, z, h = 3) => { const C = D(G), dentro = (x, y) => { let c = false; for (let i = 0, j = C.length - 1; i < C.length; j = i++) if (C[i][1] > y !== C[j][1] > y && x < ((C[j][0] - C[i][0]) * (y - C[i][1])) / (C[j][1] - C[i][1]) + C[i][0]) c = !c; return c; }, borda = (x, y) => Math.min(...C.map((a, i) => { const b = C[(i + 1) % C.length], ex = b[0] - a[0], ey = b[1] - a[1], t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1); return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t); }));
  let m = null; const xs = C.map((p) => p[0]), ys = C.map((p) => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.8) for (let y = Math.min(...ys); y < Math.max(...ys); y += 0.8) { const c = chao(x, y); if (c < 8 || !dentro(x, y)) continue; const d = borda(x, y), s = d - 0.35 * Math.max(0, z(x, y) - c); if (d > 0.9 && (!m || s > m[0])) m = [s, x, y, d, c]; }
  // onde a lâmina é inclinada, o pino para no lado mais baixo dela e nunca fura a face de fora
  if (m) { const r = Math.min(2.6, m[3] * 0.8), fim = Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => z(m[1] + r * Math.cos((k * TAU) / 8), m[2] + r * Math.sin((k * TAU) / 8)))) + 0.3; PES.push(cylinder(r, fim - (m[4] - h), { segments: 10 }).rotate(90, 0, 0).move(m[1], m[2], (fim + m[4] - h) / 2)); } };
/** lâmina no meio da arma, igual dos dois lados */
const meio = (G, R, o = {}) => corta(D(G), R.map(D), { rise: 0.5, wall: 1.6, back: 'twin', ...o, on: () => -(o.wall ?? 1.6) / 2 });
/** placa assentada na lateral: z fixo, ou a altura do corpo naquele ponto e uma folga */
const placa = (G, R, z, o = {}) => corta(D(G), R.map(D), { rise: 0.62, wall: 1.2, sink: 3, ...o, on: typeof z === 'function' ? z : () => z });
const sobre = (m, k = 0) => (x, y) => Math.max(m, chao(x, y)) + k;
/**
 * Escamas em V por uma beirada, de um lado ao outro da arma, como as placas da barriga do dragão. C: caminho na ficha [u, v]; lado: 1 ou -1, para onde a beirada olha;
 * w: meia largura; n: quantas; cada uma sobe até perto da ponta e cai de repente, por cima da seguinte. q: dobra de cada lado, para a placa que abraça uma quina; cai: quanto o corpo desce a cada mm depois da dobra
 */
const espinha = (C, lado, w, n, cores, { h = 1, v = 0.42, vao = 0.6, q = 0, cai = 0, wall = 0.35, sink = 1.6 } = {}) => {
  const P = D(C), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = L[L.length - 1], passo = T / (n + v);
  // ponto da beirada na distância s, e para onde ela olha ali; o rumo muda aos poucos, para a placa não quebrar na emenda
  const rumo = (s) => { const i = Math.max(1, L.findIndex((l, k) => k > 0 && s <= l)), a = P[i - 1], b = P[i], t = clamp((s - L[i - 1]) / (L[i] - L[i - 1]), 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  const em = (s) => { const c = clamp(s, 0, T), [ax, ay] = rumo(clamp(c - 3, 0, T)), [bx, by] = rumo(clamp(c + 3, 0, T)), l = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / l, ty = (by - ay) / l, [x, y] = rumo(c); return [x + tx * (s - c), y + ty * (s - c), lado * ty, -lado * tx]; };
  return Array.from({ length: n }, (_, i) => {
    const a = i * passo + vao / 2, b = (i + 1 + v) * passo - vao / 2, V = v * passo, m = b - V * 0.75, alto = (z) => a + V * (1 - z / w), baixo = (z) => b - V * (z / w);
    const G = q ? [[-w, alto(w)], [-q, alto(q)], [0, alto(0)], [q, alto(q)], [w, alto(w)], [w, baixo(w)], [q, baixo(q)], [0, b], [-q, baixo(q)], [-w, baixo(w)]] : [[-w, alto(w)], [0, alto(0)], [w, alto(w)], [w, baixo(w)], [0, b], [-w, baixo(w)]];
    const R = q ? [[[-q, alto(q)], [-q, m - V * (q / w), h * 0.92], [-q, baixo(q)]], [[q, alto(q)], [q, m - V * (q / w), h * 0.92], [q, baixo(q)]], [[0, alto(0)], [0, m, h], [0, b]], [[-q, m - V * (q / w), h * 0.92], [0, m, h], [q, m - V * (q / w), h * 0.92]]] : [[[0, alto(0)], [0, m, h], [0, b]], [[-w, baixo(w)], [0, m, h], [w, baixo(w)]]];
    const c = cores[i % cores.length];
    return corta(G, R, { rise: 0.5, wall, sink, on: () => 0 }).warp(({ x: z, y: s, z: k }) => { const [x, y, nx, ny] = em(s), d = k - cai * Math.max(0, Math.abs(z) - q); return [x + nx * d, y + ny * d, -lado * z]; }).color(() => c);
  });
};
// cores dos cristais da ficha
const [MAGENTA, ROSA, VIOLETA, INDIGO, AZUL, CEU, CIANO] = ['#e020f4', '#f27af6', '#8a34f2', '#2c12b0', '#2a54ff', '#18a8ff', '#12e2ff'], LILAS = '#dcc8f2', COBRE = '#c98242', NOITE = '#2b2438';

/* ---------- por dentro da janela: a haste lilás com o furo, a chapa cinza, o canto claro, o vão azulado e a cunha violeta, sobre o tubo ---------- */
g.part('Haste da janela', par([pinta(placa([[593, 170], [600, 167], [607, 166.4], [628, 166.8], [634, 168.6], [641, 171.2], [647.4, 172.2], [647.4, 173.6], [636, 173.5], [606, 173.7], [598, 172.4]], [[[593, 170], [607, 168.6], [627, 169], [636, 171.4], [647.4, 173]]], 12.3, { rise: 0.45, wall: 0.9, sink: 2 }), [[594, 170, '#8d7fb4'], [606, 168, '#b7abcb'], [622, 167, '#ece9f4'], [634, 170, '#e4def0'], [646, 173, '#c9bfe0']])]), prata);
g.part('Furo da haste', par([cylinder(0.95, 1.2, { segments: 18, bevel: 0.15 }).rotate(90, 0, 0).move(X(628.6), Y(170), 13.2)]), fosco);
g.part('Chapas da janela', par([
  placa([[651.4, 167.4], [653.4, 165.2], [660, 164.4], [668, 164.6], [671.6, 166], [671.6, 173.7], [651.4, 173.7]], [], 12.2, { wall: 0.8, sink: 2 }).color(() => '#77767f'),
  placa([[672.8, 166.8], [676, 168], [681.6, 173], [681.2, 173.7], [672.8, 173.7]], [], 12, { wall: 0.7, sink: 2 }).color(() => '#a9a8b6'),
  placa([[629, 164.8], [632, 161.6], [636, 160.8], [646.8, 161.2], [646.8, 169.8], [641, 168.4], [635, 165.6]], [], 10.6, { wall: 0.7, sink: 2 }).color(() => '#2f4668'),
]), prata);
g.part('Cunha da janela', par([pinta(placa([[651.6, 187.6], [660, 188.4], [668, 190], [672, 194.6], [661, 192.8]], [[[651.6, 187.6], [662, 190.4], [672, 194.6]]], 10.4, { rise: 0.5, wall: 0.7, sink: 2 }), [[653, 188, '#4a2378'], [668, 192, '#7a3cc0']])]), prata);

/* ---------- barriga: placas em V por baixo do guarda-mão, da garra da frente até o poço ---------- */
g.part('Escamas da barriga', espinha([[446, 206.9], [500, 209.1], [528, 210.6], [564, 212.2], [820, 212.2]], -1, 13.2, 12, ['#8b889b', '#6a6580'], { h: 1.2, q: 7, cai: 0.4, v: 0.5, vao: 0.8, wall: 0.4, sink: 2 }), prata);

/* ---------- cabeça do dragão ---------- */
// focinho e chifre longo numa peça só: abraça o tubo na frente, fecha no alto da cabeça e abre para fora na ponta
const cristaT = [[456, 173.5, 17], [462, 166, 17], [472, 158, 16.6], [484, 149.5, 11.8], [500, 147, 7.6], [517, 143.5, 6.2], [545, 133.5, 6.2], [580, 120, 8.6], [620, 107, 14], [660, 93, 20], [684, 83, 24]], cristaB = [[456, 173.5, 17], [470, 170.5, 19.4], [488, 166, 21], [504, 159, 22], [520, 149, 21.4], [548, 143.5, 20.4], [575, 136, 19.6], [605, 126, 19.6], [635, 113, 20.4], [660, 97, 22], [684, 83, 24]], crista = manta(cristaT, cristaB);
const cabeca = [
  branca(lam([[684, 83], [670, 91], [655, 99], [645, 106], [635, 113], [620, 120], [605, 126], [590, 131], [575, 136], [560, 139.5], [548, 143.5], [533, 146.5], [520, 149], [510, 153.5], [504, 159], [500, 163], [488, 166], [470, 170.5], [456, 173.5], [462, 166], [472, 158], [484, 149.5], [500, 147], [517, 143.5], [530, 139], [545, 133.5], [560, 128], [580, 120], [600, 113], [620, 107], [640, 101], [660, 93]],
    [[[456, 173.5], [470, 164.4, 2.2], [484, 156, 3.2], [500, 151.6, 3.4], [520, 145.8, 3.4], [540, 139, 3.4], [560, 132.4, 3.2], [580, 125, 3], [600, 118, 3], [620, 111.4, 2.8], [640, 104.6, 2.4], [660, 95.6, 1.6], [684, 83]]], crista, { step: 2 })),
  // chifre curto, por cima da testa
  branca(lam([[588, 102], [580, 109], [572, 115], [563, 120], [552, 127], [541, 134], [530, 139], [517, 143], [521, 137], [533, 128], [549, 118.5], [560, 114], [570, 110]], [[[588, 102], [572, 111.4], [552, 122.4], [536, 132], [517, 143]]], [9, 19], { step: 2 })),
  // maçã do rosto: sai da boca e sobe por trás do olho
  pinta(lam([[463, 175], [475, 171], [487, 173], [490, 172], [495, 167], [503, 165], [512, 167], [524, 167.5], [533, 165], [541, 158], [545, 152], [551, 148], [562, 145], [562, 147], [554, 153], [546, 160], [538, 166], [525, 169.6], [510, 170], [506, 173.6], [499, 183], [490, 181], [478, 178]], [[[463, 175], [480, 175], [494, 174.4], [507, 168.4], [525, 168.4], [537, 164], [546, 155.6], [562, 146]]], porU([[463, 17.4], [480, 19], [500, 21], [530, 21.4], [562, 20.4]]), { step: 1.6 }), [[466, 175, COBRE], [480, 176, '#c9a28c'], [495, 175, '#d3c6cc'], [520, 168, '#e2d8e6'], [560, 146, LILAS]]),
  // presa
  pinta(lam([[481, 183], [489, 186.5], [494, 194], [490, 198], [489, 207], [484, 212], [487, 200], [483, 192]], [[[481, 183], [488, 192.4], [490, 198]], [[488, 192.4], [488, 202], [484, 212]]], () => 18, { rise: 0.8 }), [[482, 184, '#d8a878'], [489, 194, '#efe2dc'], [486, 210, LILAS]]),
];
// orelhas: um V de lâminas, com a face de dentro escura
const orelha = [
  duo(lam([[465, 87.5], [480, 95], [500, 103], [511, 107.5], [530, 112.5], [549, 118], [540, 121.5], [534, 127], [510, 118], [492, 111], [482, 108.6], [474, 100]], [[[465, 87.5], [481, 98.4], [500, 107], [512, 112.6], [534, 127]], [[512, 112.6], [530, 115.4], [549, 118]]], manta([[465, 87.5, 21], [500, 103, 15], [549, 118, 9]], [[465, 88, 21], [492, 111, 16], [534, 127, 10]]), { rise: 0.9, step: 2 }), NOITE),
  pinta(lam([[467.4, 92.6], [474, 100], [482, 109], [485, 122], [492, 134], [503, 142], [497, 142.6], [489, 151], [484, 151], [480, 136], [474, 118], [470, 104]], [[[467.4, 92.6], [476, 107], [480, 121], [486, 136], [489, 151]], [[486, 136], [503, 142]]], (x, y) => lerp(20, 10, clamp((vDe(y) - 90) / 58, 0, 1)), { rise: 0.8, wall: 0.6, step: 2 }), [[468, 94, COBRE], [474, 112, COBRE], [477, 122, VIOLETA], [484, 130, '#c070f4'], [488, 142, '#ecc4f4'], [488, 150, '#d49af6'], [500, 142, VIOLETA], [486, 124, '#5a2ac0']]),
];
const cristalC = [
  // faixa que acende por baixo do chifre longo
  pinta(lam([[681, 85.6], [672, 93], [662, 100], [655, 106], [646, 115], [638, 118], [630, 122], [622, 128], [607, 131], [600, 133], [590, 138], [580, 142], [570, 146], [560, 147.4], [548, 146], [546, 141], [560, 137], [575, 133.4], [590, 128.4], [605, 123.4], [620, 117.4], [635, 110.4], [645, 103.4], [655, 97.4], [670, 90.6]], [[[681, 85.6], [664, 97], [645, 110], [622, 122], [600, 129.4], [575, 139], [548, 146]]], (x, y) => crista(x, y) - 1.9, { rise: 0.7, step: 2 }), [[547.7, 142, '#242975'], [673, 90.3, '#ec58f8'], [615.3, 128.3, '#9141e7'], [582.3, 139.3, '#3e2699'], [646.3, 112.7, '#a700f3'], [596.7, 127.3, '#472398'], [628.3, 115.3, '#7741c7'], [565.3, 146, '#5146c4'], [656.7, 98, '#cc40fa'], [571, 135.3, '#412f8b'], [557.7, 138.7, '#0f0d50'], [587.3, 130.7, '#521da0'], [606.3, 124.3, '#442095'], [619.3, 119.3, '#6647ad'], [648, 102.7, '#a736e7'], [637, 110.7, '#7025b2'], [665.3, 95.3, '#e457f8']]),
  // lasca violeta na testa, entre a orelha e o focinho
  pinta(lam([[500, 148], [512, 139.6], [522, 136], [518, 143.4], [508, 146.6]], [[[500, 148], [512, 142.6], [522, 136]]], [9.4, 9.4], { rise: 0.6, folga: 0 }), [[505, 145.7, '#774cbd'], [519, 138.3, '#695293']]),
  // barba azul atrás da presa
  pinta(lam([[508, 182.5], [502, 186], [495, 194], [490, 199], [489, 207], [496, 202], [505, 194], [509, 188]], [[[508, 182.5], [501, 192], [489, 207]]], () => 18.4, { rise: 0.7 }), [[490.3, 204, '#00153f'], [507.3, 184.3, '#5bacff'], [500.7, 195.7, '#003ea6']]),
  // mandíbula: vem do lado da arma, passa por baixo do olho e se fecha no queixo, embaixo do tubo
  pinta(lam([[436, 249.5], [455, 237], [470, 224.5], [482, 213], [490, 208], [498, 202.5], [508, 196], [518, 186], [526, 177], [530, 171], [540, 168], [550, 164.5], [560, 162], [575, 161], [590, 160], [605, 158], [613, 157.5], [600, 161.5], [590, 165], [580, 170], [572, 176], [565, 178], [556, 174.5], [547, 177.5], [538, 183], [529, 191], [520, 199], [508, 206], [500, 213], [488, 221.5], [470, 233]], [[[436, 249.5], [462, 233.4], [484, 215.6], [504, 201.4], [520, 190.4], [533, 176.6], [548, 169.6], [565, 166.4], [590, 162], [613, 157.5]], [[565, 166.4], [565, 178]]], porU([[436, 1.6], [470, 8.4], [500, 15.4], [530, 21], [560, 22.4], [613, 22.6]]), { rise: 0.7, step: 2 }), [[453.3, 239.7, '#08e4fc'], [602.7, 159, '#db43f2'], [520.3, 185.3, '#a931f5'], [558.7, 163.7, '#e769e2'], [490.7, 217.3, '#0a57d1'], [581.3, 167, '#c142f4'], [537, 170, '#b34bee'], [508, 203.7, '#5951e6'], [470.7, 226, '#00b6fb'], [567.7, 176, '#181cdf'], [534.3, 183.7, '#4333f2'], [550, 174.7, '#5230e5'], [495.7, 205.7, '#3e9dd2'], [519.3, 197.7, '#3658ee'], [570.3, 162, '#ff5af5'], [478.7, 217.7, '#1dc8ff'], [591.3, 161, '#f362fd'], [463.7, 234.7, '#00e1fd'], [528.7, 175.7, '#9542ec'], [559, 173, '#1934c2'], [541.3, 178, '#662eed']]),
  // barba de baixo, com as duas pontas para trás
  pinta(lam([[436, 249.5], [470, 233], [488, 221.5], [500, 213.5], [510, 210.5], [521, 207], [526, 202.5], [530, 205.5], [540, 208], [550, 209], [556, 206.5], [555, 211], [566, 217], [577, 224.5], [563, 221.5], [550, 218], [540, 217], [530, 218], [516, 220], [505, 223], [490, 229], [470, 237.5]], [[[436, 249.5], [470, 235.4], [490, 225.6], [510, 215.6], [530, 211.6], [552, 213.6], [577, 224.5]], [[530, 211.6], [526, 202.5]], [[552, 213.6], [556, 206.5]]], porU([[436, 1.2], [470, 6.6], [500, 12], [530, 16], [577, 19]]), { rise: 0.75, step: 2 }), [[456.7, 241, '#09e9fc'], [571.3, 222, '#07bbfa'], [510.7, 211.3, '#0063f6'], [542.3, 209.3, '#005cf6'], [485, 228.7, '#00b2f8'], [527, 217, '#006ffe'], [556, 217.7, '#2159fb'], [500, 223.3, '#0090fb'], [470.7, 234.3, '#0fe2fb'], [526, 204.3, '#3953e3'], [517.3, 218.3, '#3063fe'], [490.7, 221, '#0695ff'], [501.7, 214, '#00c0f0'], [553.7, 208.7, '#227efa'], [533.3, 210.3, '#1065f6']]),
];
// lasca rosa e filetes no tubo da frente
// testa: vista de cima, fecha o vão entre as duas metades e fica abaixo do perfil delas
const perfilT = porU([[500, 151], [515, 148.6], [530, 144], [541, 139.4], [552, 134.6], [572, 129], [592, 122.6], [612, 121.6], [640, 123.6]]), metadeT = [[515, 5.4], [530, 8.8], [552, 11], [572, 11.4], [592, 10], [614, 6]].map(([u, z]) => [X(u), z]), eixoT = (z) => [[X(500), 0], ...[[530, 5.2, 2.4, 3.6], [541, 6, 3.4, 5], [552, 6.4, 2.2, 3.2], [572, 6, 1.6, 2.5], [592, 4.7, 1.7, 2.5]].map(([u, k, c, l]) => [X(u), z * k, z ? l : c]), [X(640), 0]];
const testa = corta([[X(500), 0], ...metadeT, [X(640), 0], ...metadeT.slice().reverse().map(([x, z]) => [x, -z])], [eixoT(0), eixoT(1), eixoT(-1)], { rise: 0.5, wall: 1.1, sink: 7, on: (x) => Y(perfilT(x)) }).rotate(-90, 0, 0);
g.part('Testa do dragão', branca(testa), prata);
g.part('Rosto do dragão', par(cabeca), prata); g.part('Orelhas do dragão', par(orelha), prata); g.part('Cristais da cabeça', par(cristalC), cristal);
// olho: gema azul acesa no fundo da órbita
g.part('Órbita', par([placa([[501, 163], [507.4, 156], [520, 151], [534, 148], [548, 145], [552, 147], [546, 153], [539, 160], [530, 166.6], [514, 168]], [], () => 17.6, { rise: 0.1, wall: 0.8, sink: 4 })]), fosco);
const olhar = mat({ color: '#0a30c0', rough: 0.12 }).glsl('float d=sat(attr(\'ridge\')*0.9); s.color=vec3(0.10,0.30,1.0); s.emit=mix(vec3(0.75,0.95,1.0),vec3(0.02,0.16,1.0),smoothstep(0.1,1.0,d))*(1.6+0.5*(1.0-d))*$b;', { b: brilho }, { label: 'Olho aceso' }).name('Olho');
g.part('Olhos do dragão', par([placa([[509.6, 163.4], [515, 157.6], [525, 154], [535, 152.8], [529, 160.4], [521, 165]], [[[509.6, 163.4], [518, 161], [526, 157.6], [535, 152.8]]], () => 18.4, { rise: 0.75, wall: 0.5, sink: 1.4 })]), olhar);

/* ---------- juba: lâminas em camadas por cima do guarda-mão ---------- */
const jubaC = [
  // faixa anil que corre por trás de tudo
  pinta(lam([[694, 167], [683, 163], [672, 158], [660, 155.4], [645, 154.6], [630, 155.4], [612, 158.4], [590, 160], [566, 159], [585, 152], [600, 150], [665, 150], [674, 153], [684, 158]], [[[694, 167], [674, 155.6], [640, 152.4], [600, 155], [566, 159]]], () => 21.9, { rise: 0.6, step: 2.5 }), [[571.3, 158, '#160165'], [688.7, 163.7, '#2d1098'], [630.7, 149.7, '#613caf'], [661.3, 150.3, '#4246bf'], [601.7, 158.3, '#07014a'], [586.7, 152.7, '#390185'], [646, 153.7, '#422dbb'], [615, 150, '#422893'], [675.7, 155.7, '#1d3ccf'], [623, 155, '#1c009e'], [595.7, 151.3, '#55259d'], [606, 150.3, '#492f8c']]),
  pinta(lam([[556, 158], [565, 152], [575, 146.5], [590, 141.5], [603, 137], [612, 133], [625, 131.6], [636, 133.6], [646, 136], [625, 140], [615, 143], [607, 146.4], [597, 150], [585, 152.6], [575, 154.6], [565, 157]], [[[556, 158], [580, 149.6], [603, 142.2], [625, 135.6], [646, 136]]], porU([[556, 22.8], [600, 22.4], [646, 20.8]]), { rise: 0.75, step: 2 }), [[559.7, 156.7, '#7822ea'], [639.7, 135.3, '#4f1ab0'], [598, 140, '#9032d4'], [618.3, 132.7, '#621fc8'], [580.3, 152, '#9b33d8'], [610.7, 143, '#b31dff'], [591.7, 149.7, '#d23ef8'], [628.3, 138, '#6116cd'], [569.3, 151, '#6b0cc4']]),
  pinta(lam([[733, 124.5], [727, 128.5], [720, 130.5], [700, 131.4], [688, 131], [672, 134], [658, 138], [643, 143], [640, 141], [645, 137], [650, 135.6], [640, 135], [632, 133.5], [626, 130], [640, 128], [660, 126.8], [680, 124.8], [696, 124.2], [715, 124.2]], [[[626, 130], [645, 131.4], [665, 130.4], [690, 127.8], [715, 127.4], [733, 124.5]], [[665, 130.4], [653, 136.6], [643, 143]]], manta([[626, 130, 20.8], [660, 126.8, 19.6], [733, 124.5, 19]], [[626, 131, 20.8], [643, 143, 22.8], [700, 131, 20.6], [733, 125, 18.8]]), { rise: 0.75, step: 2 }), [[629.3, 130.3, '#cf40f8'], [729.3, 125.3, '#a044fd'], [679.3, 127.7, '#cf87ee'], [654.7, 137.3, '#f783ff'], [704.7, 130.3, '#7804e2'], [664.7, 127, '#bf75e8'], [643.3, 128.7, '#bf1fe8'], [692.3, 125, '#c676eb'], [716.3, 125, '#9624e5'], [642.7, 141, '#e645fd'], [653, 128, '#c950ea'], [671.7, 133, '#c378e9']]),
  // atrás do chifre, no alto
  pinta(lam([[690, 115.6], [682, 121], [672, 125], [660, 129], [648, 129], [640, 124], [646, 118], [660, 118], [676, 116.6]], [[[640, 124], [658, 122.6], [674, 120.4], [690, 115.6]]], [12.4, 16]), [[642.3, 123.7, '#0c018a'], [685, 117, '#7125ce'], [664.7, 125.7, '#612cc8'], [654, 119, '#7a2ee3'], [673.3, 118, '#8a48ed'], [650.7, 127.7, '#0d0165']]),
  pinta(lam([[733, 100.5], [728, 104], [720, 111], [712, 116], [700, 121], [690, 125], [676, 126], [679, 121.6], [690, 116.6], [700, 112.4], [710, 107.6], [720, 103.6]], [[[733, 100.5], [716, 108.6], [700, 116], [676, 126]]], porU([[676, 14], [700, 15.6], [733, 22]]), { rise: 0.75, step: 2 }), [[678, 124.7, '#632fb5'], [727.3, 102.7, '#9f6ab7'], [704.3, 117.3, '#b981eb'], [714, 107, '#da7efe'], [690.3, 118, '#0f2d76']]),
  pinta(lam([[762, 119], [752, 124.5], [740, 128.4], [733, 131.4], [727, 132.6], [730, 126], [735, 120], [748, 118]], [[[762, 119], [745, 123], [727, 132.6]]], porU([[727, 20.4], [762, 17.4]]), { rise: 0.7 }), [[729.3, 130.3, '#1e1a7d'], [757.3, 119.7, '#463283'], [741.7, 120.3, '#4d2cae']]),
  // forro violeta que aparece embaixo das penas
  pinta(lam([[646, 215.5], [638, 214.5], [622, 211], [610, 208], [598, 202], [612, 203.6], [625, 206.6], [640, 212]], [[[598, 202], [622, 208], [646, 215.5]]], porU([[598, 20.6], [646, 21.4]]), { rise: 0.7 }), [[605, 203.7, '#6326c8'], [640, 213.3, '#6048bf'], [622.7, 208, '#8624dc'], [614, 205, '#7d2ee8'], [631.3, 210.7, '#6d34ba']]),
  pinta(lam([[601, 209], [595, 208], [588, 203], [582, 196], [576, 188], [590, 194], [599, 204]], [[[576, 188], [590, 199.6], [601, 209]]], () => 21.4, { rise: 0.7 }), [[580.3, 191.3, '#000b9b'], [598.7, 207, '#394ed8'], [591, 197.3, '#3e52d5']]),
  // penas: rosa em cima, azul por dentro, magenta nas pontas
  pinta(lam([[713, 225], [700, 219], [690, 215], [680, 212], [665, 209], [655, 206.5], [645, 205], [650, 210], [657, 216], [662, 222], [655, 219], [648, 215], [640, 210], [632, 204], [625, 201], [615, 198], [605, 196], [592, 195.5], [580, 190], [561, 185.5], [570, 183], [580, 182.4], [579, 176], [585, 179.6], [599, 182.4], [597, 177.5], [605, 181], [615, 187], [625, 192], [632, 195.5], [645, 196], [660, 197.5], [674.6, 198.4], [676, 195], [680, 199], [692, 207], [700, 213]],
    [[[561, 185.5], [585, 186.6], [608, 189.6], [630, 197.6], [652, 201.6], [676, 204.8], [694, 212.6], [713, 225]], [[630, 197.6], [639, 205], [648, 212], [662, 222]], [[585, 186.6], [579, 176]], [[608, 189.6], [597, 177.5]], [[676, 204.8], [676, 195]]], porU([[561, 22], [600, 22.8], [650, 23.4], [713, 27]]), { rise: 0.8 }), [[566.3, 185.3, '#ad66f6'], [705.3, 219.7, '#e21cf7'], [636.7, 199, '#b239f4'], [603.3, 181.7, '#ce80d1'], [674.3, 199.3, '#d437f8'], [655.3, 217.7, '#cf36f7'], [616.7, 196.7, '#2400e0'], [585.7, 191, '#4516e3'], [655.7, 198.3, '#d34ff4'], [688, 212.7, '#de12fc'], [599.7, 195, '#1d02e6'], [580.3, 178.3, '#7d5d9a'], [643.7, 210.7, '#8d02f9'], [665, 207.7, '#9a00f4'], [677, 210, '#9b01f2'], [591.7, 182, '#9a7cb9'], [627, 194.7, '#c74df9'], [612, 187.3, '#a3429f'], [576.3, 187.7, '#a154dd'], [697.7, 213.7, '#e906fb'], [684.3, 203.7, '#e34efb'], [646, 201.3, '#bd44f4']]),
];
const jubaP = [
  // branca com um fundo rosa, entre as magentas
  pinta(lam([[597, 150], [607, 146], [616, 142], [626, 137.6], [640, 135.6], [648, 136.4], [642, 141], [644, 143.4], [653, 145], [661, 147], [666, 150.4], [650, 151], [620, 151]], [[[597, 150], [618, 146], [634, 141], [648, 136.4]], [[618, 146], [640, 147.4], [666, 150.4]]], porU([[597, 23.2], [666, 24]]), { rise: 0.8, step: 2 }), [[606, 147, '#f0a4f4'], [626, 140, '#f2b0f6'], [640, 137, '#f8d2f8'], [650, 148, '#ecebfd'], [625, 149, '#efd4f8']]),
  // prata com a barriga violeta, no alto do guarda-mão
  duo(lam([[780, 96], [772, 102], [765, 108], [759, 113], [766, 114.6], [777, 116.4], [768, 119], [760, 121], [740, 122.6], [715, 124], [690, 125.4], [676, 126], [690, 120], [700, 116], [712, 112.6], [722, 111], [735, 109.4], [750, 106.4], [765, 101.6]], [[[780, 96], [763, 106], [746, 113.4], [724, 117.4], [700, 121], [676, 126]], [[746, 113.4], [760, 117], [777, 116.4]]], porU([[676, 15], [720, 16], [760, 18.6], [780, 23]]), { rise: 0.8, step: 2 }), [[690, 123, '#d8c0f4'], [740, 119, '#c4aef2'], [765, 118, '#8a5cf0'], [772, 104, LILAS]]),
  pinta(lam([[798, 106], [790, 112], [780, 116], [770, 119.6], [758, 121], [752, 117], [758, 112.6], [766, 109.4], [776, 108], [790, 107.4]], [[[752, 117], [772, 112.6], [798, 106]]], porU([[752, 14.4], [798, 15.4]]), { rise: 0.7 }), [[760, 114, '#6a4cd8'], [776, 110, '#d8c8fa'], [795, 107, '#e6dcfc'], [774, 117, '#9a7cf0']]),
  // penas claras de baixo
  pinta(lam([[621, 229.5], [610, 225], [598, 219], [586, 212], [574, 205], [560, 196], [572, 199], [585, 203.6], [597, 208], [601, 208], [592, 195], [600, 203], [608, 213], [616, 222]], [[[560, 196], [578, 203.8], [594, 210.8], [606, 217.6], [621, 229.5]], [[606, 217.6], [600.4, 205.4], [592, 195]]], porU([[560, 20.6], [592, 22.6], [621, 25]]), { rise: 0.8 }), [[564, 198, '#8a80b0'], [580, 204, '#a898b8'], [594, 211, '#c8a4ae'], [608, 221, '#e6b8b4'], [598, 203, '#c8bcf4'], [610, 216, '#dcc6f4'], [620, 228, '#ecc0ec']]),
  pinta(lam([[541, 194.4], [549, 189.6], [557, 190.6], [567, 195.4], [558, 197]], [[[541, 194.4], [552, 193], [567, 195.4]]], () => 21.4, { rise: 0.8 }), [[545, 193, '#a498ec'], [562, 195, '#7a70b0']]),
  // garra de cima: branca, com a face de baixo na sombra
  branca(lam([[801, 177], [785, 175], [765, 174], [749, 175], [740, 171], [730, 165], [720, 158], [713, 153], [690, 150], [663, 146.8], [672, 143.4], [682, 139], [690, 135.4], [694, 132], [705, 132], [718, 133.6], [735, 137.4], [750, 141], [767, 142], [762, 146], [755, 148], [747, 149], [755, 153.6], [766, 159], [780, 167], [790, 172]], [[[713, 153], [735, 157.6], [760, 164.4], [784, 172], [801, 177]], [[663, 146.8], [694, 142], [724, 144.4], [747, 149]], [[724, 144.4], [767, 142]]], manta([[663, 146.8, 23.6], [694, 132, 21], [735, 137.4, 22.6], [767, 142, 25.6], [801, 177, 30]], [[663, 147, 23.6], [713, 153, 27], [749, 175, 27.6], [801, 177.2, 30]]), { rise: 0.55, top: 3.4, wall: 0.9 })),
  // garra grande: prata por cima, violeta que vira ouro no fio de baixo
  duo(lam([[808, 243.5], [804, 228], [799, 214], [796, 206], [802, 205], [790, 196], [778, 188], [768, 181], [750, 175.5], [738, 171], [722, 160], [713, 152], [690, 149], [664, 147], [676, 152], [688, 160], [697, 170], [704, 182], [703, 186.5], [720, 190], [738, 196.5], [755, 206], [770, 216], [785, 227]],
    [[[664, 147], [684, 153.4, 2.4], [699, 166.6, 3.2], [711, 182.6, 3.4]], [[703, 186.5], [711, 182.6, 3.4], [728, 186.8, 3.4], [745, 193.6, 3.6], [760, 201, 3.6], [776, 208.4, 3.4], [791, 224, 2.4], [808, 243.5]], [[711, 182.6, 3.4], [724, 177, 2.6], [738, 171]], [[776, 208.4], [787, 203.6], [802, 205]], [[787, 203.6], [796, 206]]], manta([[664, 147, 22.8], [713, 152, 24], [750, 175.5, 25], [790, 196, 27], [808, 243.5, 30]], [[664, 147.2, 22.8], [703, 186.5, 24], [755, 206, 25.6], [808, 243.7, 30]]), { rise: 0.6, top: 4, wall: 0.9 }), [[668, 149, '#c4b4f4'], [690, 164, '#a888f0'], [702, 184, '#b07cf4'], [716, 188, '#8c2cf0'], [736, 195, '#7a30e8'], [750, 202, '#b8687c'], [762, 210, '#f0a030'], [785, 226, DOURO], [806, 241, DOURO], [798, 212, '#d89020']]),
];
// lasca azul encravada na ponta da garra grande
const lascaG = pinta(lam([[806.6, 240.6], [790, 222.6], [777, 208], [785, 197], [795, 206.6], [801, 222]], [[[806.6, 240.6], [794, 220], [787, 207.6], [785, 197]], [[787, 207.6], [777, 208]]], porU([[777, 28], [808, 31.6]]), { rise: 0.5, wall: 0.6, pe: 0 }), [[782, 202, '#9ab4f4'], [790, 214, '#5a86ec'], [805, 238, '#8fb4ff']]);
g.part('Cristais da juba', par([...jubaC, lascaG]), cristal); g.part('Lâminas da juba', par(jubaP), prata);
// lasca clara e filetes no tubo da frente
g.part('Lasca do tubo', par([pinta(placa([[424, 160.4], [440, 159.6], [462, 161.4], [457, 167], [440, 169.4]], [[[424, 160.4], [443, 164], [462, 161.4]], [[443, 164], [440, 169.4]]], sobre(15.6), { rise: 0.6, wall: 0.8, sink: 3 }), [[430, 161, '#fbeefa'], [455, 163, '#f4d2ea'], [442, 168, '#d86ab0']])]), prata);
// os dois acompanham a curva do guarda-mão, meio milímetro para fora
const filete = (T, B) => dourada(placa([...T.map(([u, v]) => [u, v]), ...B.map(([u, v]) => [u, v]).reverse()], [], manta(T.map(([u, v, z]) => [u, v, z + 0.5]), B.map(([u, v, z]) => [u, v, z + 0.5])), { wall: 0.6, sink: 2 }));
g.part('Filetes do tubo', par([filete([[419, 187, 15.62], [428, 187, 16.04], [448, 187, 16.25], [478, 187, 16.57]], [[419, 189.4, 15.2], [428, 189.4, 15.72], [448, 189.4, 15.98], [472, 189.4, 16.28]]),
  filete([[425, 203.4, 10.3], [448, 203.4, 11.28], [474, 203.4, 12.12]], [[425, 205.4, 7.8], [448, 205.4, 8.78], [469, 205.4, 9.46]])]), ouro);
PES.push(cylinder(1.4, 9.4, { segments: 10 }).move(X(775), 30, 14.7)); // a lasca lilás se apoia no guarda-mão
g.part('Pés das lâminas', par(PES.splice(0)), fosco);

/* ---------- luzes da boca e espinhos da coleira ---------- */
const luzB = (x, y) => naBoca(y) + 0.1;
g.part('Cristais da boca', par([
  pinta(placa([[155, 170], [167, 162], [171, 162], [176, 167.6], [206, 168], [213, 175], [199, 176], [195, 173], [168, 172]], [[[155, 170], [172, 168.4], [196, 170.6], [213, 175]], [[172, 168.4], [169, 162]]], luzB, { rise: 0.5, wall: 0.6, sink: 2.4 }), [[158.7, 169, '#897ae1'], [210, 174, '#3dacff'], [184.7, 168.3, '#8d90f0'], [171.7, 165, '#827ee6'], [198, 168.3, '#7b2be1']]),
  pinta(placa([[117, 186.4], [198, 186.4], [205, 191.6], [150, 190.2], [128, 188.8]], [[[117, 186.4], [150, 188.2], [205, 191.6]]], luzB, { rise: 0.5, wall: 0.5, sink: 2.4 }), [[127, 187.3, '#498fb9'], [201, 190.3, '#47e5ff'], [164, 188.7, '#0fabe6'], [182.7, 187.3, '#01abee'], [145.7, 187.3, '#23a0e9'], [173.3, 189.3, '#0bb2f3'], [136.3, 188, '#23baed'], [192, 187.7, '#01c3f3'], [154.7, 189, '#31a6e9']]),
  pinta(placa([[151, 191.4], [158, 192], [169, 200], [168.4, 203], [160, 198]], [[[151, 191.4], [161, 195.4], [168.4, 203]]], luzB, { rise: 0.5, wall: 0.4, sink: 2 }), [[153, 192, '#c890ff'], [168, 201, VIOLETA]]),
]), cristal);
g.part('Espinhos da coleira', [
  duo(meio([[376, 113], [384, 130], [392, 150], [393, 157], [398, 158], [404, 158], [412, 157], [417, 155], [421, 150.5], [410, 143], [395, 130], [385, 121]], [[[376, 113], [388, 130], [398, 144], [406, 151], [412, 157]]], { wall: 2.4, rise: 0.62 }), [[380, 122, '#c98a20'], [392, 142, DOURO], [402, 155, DOURO]]),
  dourada(meio([[371, 242], [380, 226], [388, 209], [394, 200], [400, 196], [407, 196], [408, 204], [412, 212], [421, 206], [405, 217], [390, 229]], [[[371, 242], [388, 220], [398, 204], [400, 196]], [[388, 220], [410, 213.4], [421, 206]]], { wall: 2.4, rise: 0.62 })),
], ouro);

/* ---------- caixa: chapas, raio de ouro e emblema ---------- */
const cinza = negro('#a2a2aa', 0.36, 0.72, '#ffffff', 1).name('Cinza claro');
const chapa = (G, R, z, o = {}) => placa(G, R, z, { rise: 0.3, top: 1.4, wall: 0.9, sink: 4, ...o });
g.part('Chapas da caixa', par([
  // tampa do alto, que nasce no guarda-mão
  chapa([[799, 120], [920, 121], [928, 130], [830, 130], [818, 128], [808, 124]], [[[799, 120], [824, 125], [928, 130]]], sobre(13.4, 0.2), { sink: 2.4 }),
  // chapa negra atrás do raio, com a quina clara
  chapa([[826, 157], [845, 150], [851, 150.6], [855.4, 155], [855.4, 176], [851, 182], [836, 184.6], [812, 170], [808, 165]], [[[826, 157], [842, 166], [851, 182]]], 17.6, { rise: 0.16, sink: 4.4 }),
  // painel do poço do carregador
  chapa([[849, 191], [862, 191], [868, 196], [878, 205], [890, 214], [898, 219], [905, 213], [913, 207], [911, 225], [923, 246], [900, 240], [883, 236], [866, 231], [858.6, 230], [859.6, 215], [856, 206], [848, 199]], [[[849, 191], [866, 206], [884, 222], [900, 240]], [[884, 222], [898, 219]]], 15.1, { rise: 0.18, sink: 2.4 }),
  chapa([[802, 188.8], [843, 188.8], [843, 191.4], [802, 191.4]], [], sobre(15, 0), { wall: 0.6, sink: 2 }),
  chapa([[1080, 171], [1124, 170], [1120, 174], [1107, 177], [1076, 178]], [[[1080, 171], [1098, 174], [1120, 174]]], sobre(16, 0.2), { rise: 0.4, sink: 2.4 }),
]), grafite);
g.part('Painéis claros da caixa', [
  ...par([chapa([[836, 138], [892, 137], [876, 148], [858, 150], [846, 144]], [[[836, 138], [860, 142.6], [876, 148]], [[860, 142.6], [892, 137]]], 14, { rise: 0.35, sink: 2 })]),
  vira(chapa([[894, 138], [965, 137], [942, 149], [879, 148]], [[[894, 138], [912, 143.4], [942, 149]]], 14, { rise: 0.35, sink: 2 }), -1),
  vira(chapa([[894, 138], [924, 137.6], [924, 149], [879, 148]], [[[894, 138], [906, 143.4], [924, 149]]], 14, { rise: 0.35, sink: 2 }), 1),
], cinza);
const raioZ = porU([[783, 21.2], [835, 21.2], [848, 19]]);
g.part('Raio de ouro', par([
  dourada(placa([[783, 134], [805, 133.4], [820, 132.8], [828, 130.8], [848, 129.4], [836, 132.4], [829, 134.4], [826, 139], [832, 144], [847, 151], [842, 155], [836, 157], [822, 158], [820, 154], [816, 150], [805, 144.6]], [[[783, 134], [806, 141.6], [822, 148.6], [847, 151]], [[806, 141.6], [822, 135.6], [829, 132.4], [848, 129.4]]], raioZ, { rise: 0.55, wall: 0.8, sink: 5 })),
  dourada(placa([[780, 157], [800, 158.8], [822, 158.4], [838, 156.4], [826, 161], [809.6, 163], [808.6, 165], [812, 170], [822, 176], [836, 184], [820, 183.2], [802, 183], [809, 181], [809.5, 176], [805, 171], [795, 165]], [[[780, 157], [800, 161.6], [838, 156.4]], [[800, 161.6], [805, 167], [814, 175], [820, 180], [836, 184]], [[820, 180], [802, 183]]], raioZ, { rise: 0.6, wall: 0.8, sink: 5 })),
]), ouro);
g.part('Emblema', par([
  // escudo vazado em losango e a espada no meio
  dourada(placa([[895, 155], [900, 159], [917, 157], [909, 162.5], [914, 168], [925, 174.5], [917, 180], [912, 190], [900, 197], [898, 203], [895, 206], [892, 203], [891, 197], [882, 190], [876, 181], [870, 174.5], [878, 167], [882, 162], [890, 159]], [[[895, 155], [895, 158.4], [900.6, 162.4], [907, 167], [917, 174.4], [925, 174.5]], [[895, 158.4], [884, 166.4], [875, 174.4], [870, 174.5]], [[900.6, 162.4], [917, 157]], [[875, 174.4], [879.4, 183], [887.6, 193], [894, 200]], [[917, 174.4], [914.4, 179], [913, 184.6], [907.6, 189.8], [900, 195.5], [897, 199.4]]], 17.4, { rise: 0.75, wall: 0.7, sink: 3, holes: [D([[883, 172.6], [895, 161.6], [909, 172.6], [899, 172.6], [895, 166], [891, 172.6]]), D([[877.4, 176.6], [889, 181.6], [891.4, 188], [891.4, 195], [884, 188]]), D([[912, 177.6], [903, 181], [900.6, 187.4], [900, 194], [911, 184]])] })),
  dourada(placa([[895, 165], [899.4, 171.6], [910, 174.4], [901.4, 180], [898.6, 188], [899, 198], [895, 206], [891, 198], [891.4, 188], [888.6, 180], [880, 174.4], [890.6, 171.6]], [[[895, 165], [895, 174.4], [895, 206]], [[880, 174.4], [895, 174.4], [910, 174.4]]], 17.8, { rise: 0.9, wall: 0.8, sink: 2 })),
]), ouro);
// dardo: ouro que vira rosa e acende em azul na ponta
g.part('Dardo da caixa', par([dourada(placa([[920, 164.6], [930, 166], [958, 166], [958, 169], [941, 171.4], [929, 173.4]], [[[920, 164.6], [932, 168.6], [958, 167.6]]], 17.3, { rise: 0.6, wall: 0.8, sink: 2.4 }))]), ouro);
g.part('Ouro do guarda-mão', par([pinta(placa([[811, 202.6], [822, 206], [836, 202.6], [834, 212.6], [814, 212.6]], [[[811, 202.6], [823, 209], [836, 202.6]]], sobre(9, 0.2), { rise: 0.4, wall: 0.8, sink: 4 }), [[823, 206, '#a8661a'], [823, 211, '#e09a28']])]), ouro);

/* ---------- caixa: parte de trás ---------- */
const MALVA = '#8d6a72';
g.part('Lâminas da caixa', [
  // esquerda: painel claro com a barriga malva. Direita: a mesma peça vira a moldura da janela de ejeção
  vira(duo(placa([[1038, 132.8], [1020, 139], [1008, 143], [1000, 148], [997, 151], [990, 155], [980, 158], [968, 157.4], [946, 151.4], [938, 153.4], [946, 147.5], [960, 142], [974, 136.5], [977, 133], [1000, 133.2]], [[[938, 153.4], [948, 149.6], [972, 149.8], [997, 151]], [[972, 149.8], [1000, 140.4], [1038, 132.8]]], 15.4, { rise: 0.5, wall: 1.1, sink: 2.4 }), MALVA), -1),
  vira(duo(placa([[1048, 131.4], [1035, 141], [1030.6, 149], [1030, 154], [1012, 158], [985, 160.4], [958, 158.4], [934, 154.6], [928.6, 151], [927.6, 143], [928.6, 133], [932, 129], [975, 128.2], [1012, 128.6]], [], 15.4, { rise: 0.7, wall: 1.1, sink: 2.4, holes: [D([[1026.6, 132.4], [1026.6, 149.4], [1023.6, 152], [936, 152], [932.8, 149.4], [932.8, 132.4], [935, 131], [1024, 131]])] }), MALVA), 1),
  ...par([
    pinta(placa([[1022, 140], [1035, 134.4], [1055, 133.5], [1062, 135], [1050, 142], [1037, 148.4]], [[[1022, 140], [1040, 141.6], [1062, 135]]], 14.2, { rise: 0.4, wall: 0.8, sink: 2 }), [[1040, 138, '#8c8290'], [1040, 145, '#6c6270']]),
    pinta(placa([[1000, 149.4], [1014, 147.4], [1032, 149.6], [1018, 155.6]], [[[1000, 149.4], [1016, 151], [1032, 149.6]]], sobre(15.6, 0.1), { rise: 0.5, wall: 0.8, sink: 2.4 }), [[1005, 150, '#f0dcf0'], [1016, 149, '#f4e4f8'], [1018, 154, '#e4a8e0']]),
    // asa branca: fio no alto, barriga violeta por baixo
    duo(placa([[1186, 141], [1170, 144.6], [1150, 147.6], [1140, 149.2], [1128, 151.4], [1116, 155], [1106, 159.2], [1096, 164.6], [1092, 163], [1078, 159.8], [1062, 156.8], [1050, 154.8], [1036.4, 151.6], [1050, 144], [1062, 136], [1070, 130.4], [1078, 129], [1100, 130.4], [1122, 133.4], [1140, 138], [1160, 140]], [[[1036.4, 151.6], [1050, 150.8, 1.9], [1062, 152, 2.4], [1078, 154.8, 2.9], [1095, 158.2, 3.4], [1110, 153.4, 2.9], [1130, 148, 2.2], [1150, 145, 1.7], [1186, 141]], [[1068, 142.6, 2.1], [1094, 137.8, 2.3], [1130, 141.8, 1.7]], [[1095, 158.2, 3.4], [1096, 164.6]]], sobre(17.2, 0.2), { wall: 1, sink: 3.4 }), [[1050, 154, '#7a5aa8'], [1080, 158, '#6a4cb0'], [1094, 163, '#d08a6a'], [1112, 158, '#5a56b8'], [1140, 150, '#6a68b0'], [1180, 142, '#9a98c0']]),
  ]),
], prata);
g.part('Cristais da caixa', par([
  // risco azul que sai da ponta do dardo e sobe
  pinta(placa([[958, 166], [966, 163.8], [984, 163.8], [1000, 162.4], [1015, 157], [1028, 151], [1038, 149.6], [1039, 153], [1030, 156.8], [1015, 162.8], [1000, 167.6], [986, 169.2], [972, 167.6], [958, 169]], [[[958, 167.6], [984, 166], [1002, 164.4], [1018, 158.8], [1038.4, 151.4]]], sobre(17, 0.1), { rise: 0.6, wall: 0.8, sink: 2.4 }), [[958.7, 166.7, '#ae38b1'], [1037.3, 151.3, '#2e89cb'], [999.3, 166, '#11a7e6'], [1017.7, 157, '#1adef6'], [979, 164.7, '#075389'], [1028, 156, '#68e4ff'], [989, 167.3, '#05a5fb'], [1009.3, 163, '#01b3f0'], [968.7, 164.7, '#6b9bff']]),
  // garra roxa com o alto azul
  pinta(placa([[971, 178.4], [985, 174.6], [1000, 170], [1012, 165], [1022, 161.5], [1035, 161], [1045, 163], [1058, 165], [1068, 168.6], [1057, 173], [1050, 177], [1046, 181], [1043, 184.4], [1038, 180], [1033, 176.6], [1022, 174.8], [1005, 174.8], [990, 176]], [[[971, 178.4], [1000, 172.4], [1022, 167.6], [1044, 168.4], [1068, 168.6]], [[1044, 168.4], [1043, 184.4]]], sobre(17, 0.3), { rise: 0.6, wall: 0.9, sink: 2.6 }), [[988, 174.7, '#c958fb'], [1064, 168.3, '#d642f9'], [1025.3, 162.3, '#01a4dc'], [1042.3, 182, '#cc03f6'], [1008.3, 173.7, '#be48ff'], [1046, 164, '#7e7eee'], [1031, 174.7, '#ca06fc'], [1051.7, 174.3, '#d105fa'], [1019.7, 172.3, '#be0eff'], [998, 171.7, '#ac64f4'], [1035.7, 165.3, '#6b9cfe'], [1041.7, 172.7, '#bd05f3'], [1013, 165.7, '#2783cf'], [1055, 165.7, '#b53bf1']]),
  pinta(placa([[1038, 153.6], [1046, 157], [1060, 161], [1075, 163], [1072, 166], [1064, 165.6], [1050, 162.6], [1036, 159.4]], [[[1038, 153.6], [1052, 160.4], [1075, 163]]], sobre(17, 0), { rise: 0.45, wall: 0.7, sink: 2.4 }), [[1037.3, 158.3, '#0e039e'], [1071.7, 164, '#0046d5'], [1054.3, 162, '#00076c']]),
  // fundo azul por baixo da garra roxa
  pinta(placa([[1024, 176], [1032, 178.4], [1038, 182], [1043, 187], [1034, 184], [1026, 180]], [[[1024, 176], [1034, 181], [1043, 187]]], sobre(15.4, 0.1), { rise: 0.5, wall: 0.7, sink: 2.4 }), [[1025.3, 177.3, '#2c11a8'], [1039.7, 184.7, '#34029a']]),
]), cristal);

/* ---------- espinhos e cauda, atrás da mira: abrem para fora e ficam abaixo da linha de visada ---------- */
g.part('Lâminas da cauda', par([
  // barbatanas do trilho
  duo(placa([[793, 115.4], [800, 109], [810, 103], [824, 98], [820, 104], [815, 115.4]], [[[793, 115.4], [808, 111], [824, 98]]], () => 11, { rise: 0.6, wall: 0.8, sink: 3 }), '#a88a90'),
  duo(placa([[1021, 111], [1026, 102], [1045, 99.6], [1052, 95.4], [1049, 101], [1045, 111]], [[[1021, 111], [1030, 105], [1042, 104], [1052, 95.4]]], () => 11, { rise: 0.6, wall: 0.8, sink: 3 }), '#a88a90'),
  // espinho branco com o fio azul
  duo(lam([[1116, 76.5], [1110, 88], [1100, 102], [1090, 116], [1085, 114.6], [1077, 118], [1074, 126.4], [1067, 126], [1064, 120], [1058, 115.6], [1046, 114], [1060, 106], [1070, 104.4], [1080, 101], [1095, 92]], [[[1116, 76.5], [1100, 95.6], [1084, 108], [1072, 112], [1046, 114]], [[1072, 112], [1070.6, 126.2]]], manta([[1046, 114, 15], [1080, 101, 17.6], [1116, 76.5, 26]], [[1046, 114.4, 15.4], [1074, 126.4, 16.6], [1116, 77, 26]]), { rise: 0.7, step: 2 }), [[1056, 116, '#5a6ad8'], [1068, 122, '#7a88f0'], [1078, 116, '#3f6fd8'], [1096, 106, '#2f86e0'], [1112, 84, '#5ab8ff']]),
  // cauda
  duo(lam([[1221, 118], [1212, 128], [1205, 137], [1203, 142], [1186, 142], [1165, 138.6], [1150, 134.4], [1138, 129.4], [1160, 128.4], [1175, 128.6], [1196, 122.6]], [[[1221, 118], [1202, 129.6], [1184, 133.6], [1160, 131.6], [1138, 129.4]], [[1202, 129.6], [1194, 142]]], porU([[1138, 15.4], [1186, 17], [1221, 23]]), { rise: 0.7, step: 2 }), [[1160, 134, '#8a80a0'], [1186, 138, '#7c7088'], [1204, 134, '#8a5a50'], [1214, 124, '#b070b8']]),
  // prata que abraça o cristal rosa
  duo(lam([[1160, 169], [1168, 163], [1174, 157], [1165, 153.6], [1147, 150], [1165, 147.6], [1190, 146], [1215, 145.6], [1222, 147.4], [1218, 143], [1230, 142.6], [1228, 148.4], [1215, 153], [1200, 157], [1188, 162]], [[[1160, 169], [1182, 155.6], [1200, 151], [1216, 149.6], [1224.6, 148.4], [1227, 145.6], [1230, 142.6]], [[1182, 155.6], [1166, 151.4], [1147, 150]]], porU([[1147, 18.2], [1190, 18.4], [1230, 17]]), { rise: 0.6 }), [[1160, 150, '#a8a8e0'], [1200, 154, '#c8c0e8'], [1174, 162, '#e6e0f0'], [1222, 149, '#9a90e8']]),
  pinta(lam([[1257, 143.4], [1246, 149], [1230, 151], [1221, 147.6], [1231, 143]], [[[1257, 143.4], [1240, 146.4], [1221, 147.6]]], porU([[1221, 17], [1230, 16.6], [1257, 14.6]]), { rise: 0.6 }), [[1234, 145, '#d8b0ec'], [1250, 145, '#f0d8f4']]),
  // ferrão claro com a face dourada por trás
  duo(lam([[1296, 126], [1290, 133], [1283, 139.6], [1275, 148.6], [1268, 158], [1258, 170], [1250, 178], [1257, 166], [1264, 155.4], [1262, 148], [1257, 144.6], [1270, 137], [1283, 129.4]], [[[1296, 126], [1282, 134.6], [1270, 144.6], [1264, 155.4]], [[1270, 144.6], [1257, 144.6]], [[1270, 144.6], [1268, 158]]], porU([[1250, 13.4], [1264, 14.4], [1296, 19]]), { rise: 0.7 }), [[1286, 134, '#a87838'], [1276, 144, '#8a6438'], [1264, 160, '#c4bcc0']]),
  // malva de baixo
  pinta(lam([[1195, 194], [1203, 186], [1215, 181], [1230, 176], [1251, 168], [1250, 175.4], [1244, 181.4], [1228, 187.4], [1206, 194.4]], [[[1195, 194], [1212, 187.4], [1232, 181.4], [1251, 168]]], porU([[1195, 13.4], [1251, 13.8]]), { rise: 0.55 }), [[1200, 190, '#6a5a68'], [1225, 182, '#7a5a88'], [1246, 173, '#9a5ac0']]),
]), prata);
g.part('Cristais da cauda', par([
  pinta(lam([[1165, 75], [1152, 94], [1140, 108], [1130, 118], [1124, 124.6], [1121, 130.6], [1095, 130.4], [1075, 128], [1085, 122], [1100, 114], [1118, 106], [1137, 95], [1150, 87]], [[[1165, 75], [1144, 95.6], [1124, 110], [1106, 121], [1095, 130.4]], [[1106, 121], [1075, 128]]], manta([[1075, 128, 16], [1118, 106, 19], [1165, 75, 28]], [[1075, 128.4, 16], [1121, 130.6, 17.4], [1165, 75.4, 28]]), { rise: 0.75, step: 2 }), [[1078.7, 127.3, '#0075e8'], [1159.3, 81, '#60f4f7'], [1127.3, 118.3, '#00b9f6'], [1101.3, 114.7, '#1cddf8'], [1138.3, 95.7, '#61f8fb'], [1112.7, 129.3, '#0058e4'], [1094.7, 129.3, '#5fadea'], [1115.7, 108.3, '#44effa'], [1151.3, 92, '#4fe1f9'], [1128.3, 104.3, '#5af2fd'], [1139, 106.7, '#00acfa'], [1111.7, 118.7, '#39c2ff'], [1091.3, 119.7, '#3eb7f1'], [1103.7, 125, '#3f7cd4'], [1121.7, 125.7, '#00c7fc']]),
  pinta(lam([[1168, 137.6], [1156, 136.6], [1140, 133], [1126, 131], [1128, 128.4], [1140, 130], [1152, 134]], [[[1168, 137.6], [1144, 133], [1127, 129.8]]], porU([[1126, 17], [1168, 16.6]]), { rise: 0.5 }), [[1127.3, 130.3, '#0061cf'], [1156, 135.7, '#074786'], [1142, 131.3, '#054983']]),
  // coração rosa do fim da caixa
  pinta(lam([[1265, 153.4], [1252, 158], [1242, 164], [1234, 171], [1224, 181], [1218, 179.4], [1228, 171.4], [1231, 168.6], [1210, 169.4], [1177, 169.4], [1190, 166.6], [1195, 160.4], [1210, 155], [1230, 152.8], [1250, 151.6]], [[[1265, 153.4], [1242, 157], [1222, 161.6], [1202, 165], [1177, 169.4]], [[1242, 157], [1236, 166], [1228, 174.6], [1224, 181]]], porU([[1177, 16.2], [1220, 17], [1265, 15.4]]), { rise: 0.6 }), [[1186.7, 168.3, '#7801bf'], [1259.3, 154, '#c782dd'], [1226, 176.7, '#ae05ec'], [1210.3, 156, '#ff84ff'], [1234.7, 153.7, '#fb7cff'], [1201.7, 168.3, '#b302e6'], [1223, 162.7, '#e959fa'], [1236, 167.3, '#c628ed'], [1247, 159.3, '#f07cf7'], [1213, 168, '#b805f3'], [1196, 161.3, '#e41bfc']]),
]), cristal);

/* ---------- alavanca dourada: aro do seletor, braço e a lâmina clara que sai dele ---------- */
g.part('Aro do seletor', par([
  dourada(placa([[1054, 215], [1057, 207], [1068, 199], [1082, 187], [1091, 192], [1094, 198], [1101, 208], [1090, 219], [1076, 229.4], [1067, 228.4]], [[[1054, 215], [1062, 210], [1072, 199.4], [1083, 193], [1094, 204], [1090.6, 213.6], [1077, 225], [1066.4, 221.4], [1062, 210]], [[1083, 193], [1082, 187]], [[1077, 225], [1076, 229.4]], [[1094, 204], [1101, 208]]], sobre(15.4, 0.4), { rise: 0.7, top: 2.6, wall: 1.4, sink: 3, holes: [D([[1066, 211.4], [1070, 205.4], [1079, 200], [1087, 203.4], [1089, 210.6], [1084, 218.4], [1077, 221.8], [1070, 218.4]])] })),
  dourada(placa([[1083, 187.4], [1097, 193.4], [1119, 201.4], [1119, 212.4], [1104, 209.4], [1105, 204.4], [1093, 198]], [[[1083, 187.4], [1096, 196.6], [1112, 204], [1119, 212.4]], [[1112, 204], [1119, 201.4]]], sobre(15.4, 0.6), { rise: 0.6, wall: 1.2, sink: 3 })),
]), ouro);
g.part('Lâmina do seletor', par([
  duo(lam([[1228, 169], [1212, 174.4], [1200, 178.6], [1176, 187.6], [1150, 195.4], [1132, 203], [1119, 212.6], [1118.6, 202.6], [1107, 196], [1096, 191.6], [1110, 190.6], [1125, 184.4], [1140, 177.4], [1153, 169.8], [1165, 169.2], [1200, 169.2]], [[[1228, 169], [1202, 173.4], [1176, 181], [1150, 189.4], [1132, 196.6], [1118.6, 202.6]], [[1176, 181], [1157, 173.8], [1140, 181], [1120, 190.6], [1096, 191.6]]], sobre(17, 0.7), { rise: 0.55, top: 3, wall: 1 }), [[1122, 208, '#8a6a68'], [1150, 194, '#a07058'], [1180, 185, '#9a6a40'], [1210, 174, '#b090a0']]),
]), prata);

/* ---------- coronha ---------- */
const zC = 12;
g.part('Lâminas da coronha', par([
  // garra dourada de cima
  dourada(lam([[1278, 177], [1290, 168], [1310, 159], [1325, 153], [1336, 149], [1365, 147], [1385, 143], [1405, 136], [1438, 127], [1410, 141], [1400, 148.4], [1392, 158], [1387, 163.6], [1378, 167], [1340, 171], [1320, 178.4], [1300, 178]], [[[1278, 177], [1308, 169.4], [1342, 162], [1384, 157], [1400, 143.6], [1438, 127]], [[1384, 157], [1387, 163.6]]], porU([[1278, 15], [1340, 14], [1390, 14.6], [1438, 19]]), { rise: 0.62, wall: 0.9 })),
  // lâmina prata com a frente de ouro
  duo(lam([[1420, 173], [1418, 177.6], [1395, 184], [1370, 191], [1345, 199], [1325, 206.6], [1310, 214], [1296, 223.4], [1280, 228.4], [1261, 233], [1282, 221.4], [1299, 209.6], [1306, 197], [1318, 183], [1340, 177], [1370, 173.6], [1400, 171.6]], [[[1261, 233], [1284, 223.4], [1303, 211.4], [1324, 201.4], [1346, 193], [1372, 185.6], [1396, 179.4], [1420, 173]]], porU([[1261, 15.4], [1310, 14.6], [1420, 13.6]]), { rise: 0.62, wall: 0.9 }), [[1266, 231, DOURO], [1290, 221, '#e09018'], [1310, 211, '#a8661a'], [1330, 203, '#7a4060'], [1352, 195, '#8a2cd8'], [1380, 187, '#8a3cf0'], [1410, 179, '#a87ce0']]),
  // lâmina de baixo
  duo(lam([[1470, 266], [1455, 260.4], [1435, 248], [1415, 237], [1395, 230], [1370, 223.6], [1337, 217.4], [1360, 214.6], [1400, 216.4], [1420, 218.4], [1436, 222.4], [1445, 230.6], [1455, 243]], [[[1470, 266], [1450, 248], [1434, 236], [1412, 227.6], [1390, 222.4], [1364, 218.8], [1337, 217.4]]], porU([[1337, 12.8], [1430, 13.4], [1470, 14.6]]), { rise: 0.62, wall: 0.9, step: 2 }), [[1350, 219, '#e8a020'], [1400, 229, DOURO], [1440, 247, '#d89018'], [1466, 264, '#e8a020']]),
  // chapa do alto
  duo(lam([[1561, 124], [1546, 133.4], [1530, 147], [1524, 143], [1500, 144.4], [1470, 146.4], [1430, 148.4], [1445, 140], [1455, 132.8], [1510, 130.8], [1530, 128.8]], [[[1561, 124], [1540, 134.4], [1522, 139], [1490, 140.4], [1460, 141.6], [1430, 148.4]]], porU([[1430, 13.4], [1520, 13.6], [1561, 17]]), { rise: 0.6 }), [[1450, 145, '#8f9ac8'], [1500, 143, '#a8a0b8'], [1530, 143, '#a0684a'], [1550, 130, '#9a80c0']]),
]), prata);
g.part('Ouro da coronha', par([
  dourada(lam([[1261, 233], [1280, 214], [1300, 195.4], [1312, 184], [1318.6, 182.6], [1306.6, 197], [1299.6, 210], [1282, 222]], [[[1261, 233], [1284, 213.4], [1304, 194.4], [1318.6, 182.6]]], porU([[1261, 15.6], [1310, 14.9]]), { rise: 0.6, wall: 0.9 })),
]), ouro);
g.part('Chapas da coronha', par([
  chapa([[1268, 149.6], [1332, 149.4], [1312, 157], [1296, 163.6], [1266, 163.6], [1274, 157]], [[[1268, 149.6], [1290, 157.6], [1332, 149.4]]], zC - 0.2, { rise: 0.35 }),
  chapa([[1398, 151], [1433, 150.4], [1421, 160], [1393, 160]], [[[1398, 151], [1410, 156], [1433, 150.4]]], zC - 0.2, { rise: 0.35 }),
]), cinza);
g.part('Placas da coronha', par([
  chapa([[1455, 170.6], [1480, 163.4], [1500, 159.4], [1530, 153.6], [1556, 149.4], [1545, 154.6], [1528, 162], [1514, 170], [1504, 176], [1450, 176]], [[[1455, 170.6], [1490, 167], [1520, 160], [1556, 149.4]], [[1490, 167], [1504, 176]]], zC - 0.2, { rise: 0.35 }),
  chapa([[1396, 132.6], [1296, 134.2], [1296, 131.2], [1396, 129.8]], [], () => 8.4, { wall: 1.2, sink: 3 }),
  chapa([[1435, 213.6], [1446, 218], [1462, 230], [1490, 246.6], [1510, 258], [1522, 278], [1532, 300], [1531, 304], [1512, 284], [1490, 264], [1466, 249.6], [1450, 234]], [[[1435, 213.6], [1462, 237], [1494, 257], [1532, 300]]], zC - 0.2, { rise: 0.3 }),
]), grafite);
g.part('Filetes da coronha', par([
  pinta(placa([[1472, 254], [1482, 259.6], [1498, 270], [1512, 283], [1526, 299.4], [1532, 303.6], [1524, 302.4], [1510, 288.4], [1496, 275], [1480, 262.6]], [[[1472, 254], [1497, 272.4], [1511, 285.6], [1525, 301], [1532, 303.6]]], sobre(6, 0.1), { rise: 0.5, wall: 0.7, sink: 3 }), [[1500, 275, '#b8701c']]),
  // fio de ouro que contorna a parte de baixo
  pinta(placa([[1202.6, 201.6], [1208.6, 206.6], [1214.6, 213], [1237, 212.4], [1236, 215.4], [1213, 216], [1206, 209.4]], [[[1202.6, 201.6], [1213.6, 214.4], [1237, 212.4]]], sobre(8.4, 0.1), { rise: 0.5, wall: 0.8, sink: 3 }), [[1204, 203, '#a8661a'], [1225, 214, '#f0a424']]),
  pinta(placa([[1243, 212], [1266, 212], [1271, 219], [1270, 228], [1267.6, 228], [1267.6, 220], [1263.6, 214.8], [1243, 214.8]], [[[1243, 213.4], [1265, 213.4], [1269.4, 219.6], [1268.8, 228]]], sobre(6.4, 0.1), { rise: 0.5, wall: 0.8, sink: 3 }), [[1255, 214, '#8a5418']]),
  // debaixo da lâmina prata
  pinta(placa([[1300, 218], [1322, 217], [1344, 217.6], [1338, 222], [1318, 224], [1302, 223.6]], [[[1300, 218], [1320, 220.6], [1344, 217.6]]], sobre(8, 0.1), { rise: 0.45, wall: 0.8, sink: 3 }), [[1320, 221, '#9a6020']]),
]), ouro);
g.part('Bloco da coronha', par([chapa([[1215, 212], [1224, 200], [1245, 197.6], [1246.6, 206], [1230, 211.4]], [[[1215, 212], [1230, 206], [1246.6, 206]]], sobre(9.8, 0.1), { rise: 0.4, sink: 2.4 })]), cinza);
g.part('Cristais da coronha', par([
  // ciano debaixo da chapa do alto
  pinta(placa([[1406, 171], [1420, 162], [1434, 152.6], [1480, 151.8], [1517, 149.6], [1490, 157], [1465, 162], [1450, 165.6], [1443, 171.4], [1420, 170.6]], [[[1406, 171], [1430, 162.6], [1452, 157.6], [1485, 154.4], [1517, 149.6]], [[1430, 162.6], [1443, 171.4]]], zC, { rise: 0.6, wall: 0.8, sink: 3 }), [[1410, 170, '#4beffc'], [1504.7, 151.3, '#6de2fa'], [1456, 153.7, '#82eefc'], [1435.7, 169.7, '#10e1f9'], [1480.7, 157.3, '#7ef4ff'], [1439.3, 153.3, '#adf4ff'], [1423, 161.7, '#6ce8fa'], [1448.3, 164.7, '#06e2f5'], [1467.7, 160, '#72dcf2'], [1492, 152, '#79eafa'], [1432.7, 160.3, '#85effe']]),
  pinta(placa([[1440, 186.6], [1460, 187.6], [1490, 191.6], [1498, 196.4], [1484, 196], [1466, 193]], [[[1440, 186.6], [1468, 190.6], [1498, 196.4]]], zC, { rise: 0.55, wall: 0.7, sink: 3 }), [[1451.7, 188, '#371c72'], [1493.3, 195.3, '#b28cee'], [1472.3, 192.7, '#874fd2'], [1483, 191.7, '#b58cd5'], [1462.3, 189, '#6d16bb']]),
  // fita: sai do meio da coronha, dobra e desce até a ponta, do roxo ao azul
  pinta(placa([[1535, 375], [1536.6, 357], [1536.6, 330], [1532, 303], [1524, 279], [1515, 262.6], [1506, 249], [1522, 262], [1534, 274], [1529, 263], [1520.6, 250.6], [1507, 236], [1490, 223.6], [1467, 212.4], [1439, 203], [1413, 197.6], [1391, 193.4], [1420, 194.6], [1460, 198.4], [1488, 204], [1489, 202.4], [1500, 208.6], [1512, 215.6], [1525, 230.4], [1535, 245.4], [1542, 261.4], [1547, 276.4], [1551.6, 283], [1550.6, 300], [1549.4, 320], [1544.6, 342]],
    [[[1391, 193.4], [1430, 198], [1470, 205.4], [1497, 214.6], [1516, 229], [1530, 247], [1540, 268], [1543, 290], [1542.6, 320], [1540, 348], [1535, 375]], [[1543, 290], [1530, 276], [1506, 249]], [[1540, 268], [1546, 280], [1551.6, 283]]], zC, { rise: 0.7, top: 3.2, wall: 1, sink: 3.4, step: 2 }), [[1404.7, 194.7, '#9326d6'], [1537.3, 362, '#97d4fb'], [1526, 234.3, '#b60fff'], [1548.7, 296.7, '#7533fd'], [1469.3, 202, '#b125f4'], [1521.3, 271, '#7b62f7'], [1502, 211, '#cc18ff'], [1538, 328.3, '#79b6f3'], [1437, 199.3, '#a714ef'], [1537.7, 254.7, '#c216ff'], [1544.7, 275.3, '#a406fe'], [1505.7, 231.3, '#6100a6'], [1529.3, 290, '#177ded'], [1482, 217.7, '#9b02dd'], [1535, 310, '#6498f6'], [1542, 345.3, '#67c8fc'], [1453, 205.7, '#a11ee0'], [1513, 257, '#9439ca'], [1421, 196.3, '#a129e2'], [1548, 317.3, '#00aaff'], [1489, 204.3, '#be19fa'], [1516, 221.3, '#aa0ef8'], [1524.3, 248.3, '#9a01dc'], [1494.7, 223, '#8801ca'], [1534, 267, '#8826e8'], [1514, 240.7, '#7208b5']]),
  // anil fundo entre a fita e a garra
  pinta(placa([[1501, 200.6], [1514, 202.6], [1529, 213.6], [1540, 229], [1548.6, 246], [1554, 265], [1555, 282], [1552.6, 304], [1552, 283], [1547.4, 270], [1542.6, 256], [1535.4, 241.6], [1525.4, 227], [1512.4, 212.4]], [[[1501, 200.6], [1520, 212.6], [1532.6, 228], [1541.6, 243.6], [1548.4, 259], [1553, 276], [1552.6, 304]]], 10, { rise: 0.5, wall: 0.8, sink: 3 }), [[1510, 206, '#2a1284'], [1535, 230, '#1b0b66'], [1550, 260, '#140d5c'], [1553, 295, '#16248c']]),
]), cristal);
// garra da soleira: peça cheia, de um lado ao outro
const cheia = (G, R, w, o = {}) => meio(G, R, { wall: w, rise: 0.5, ...o });
g.part('Garra da soleira', [
  dourada(cheia([[1535, 375], [1541, 361], [1548.6, 342], [1554.6, 322], [1558, 304], [1558.6, 288], [1557, 272], [1553.6, 257], [1548, 242.6], [1540.6, 227], [1530, 209.6], [1514, 199.6], [1497, 190], [1520, 178], [1545, 163.4], [1560, 150.6], [1578, 139.4], [1598, 127], [1592.6, 145], [1586, 163], [1581, 172.4], [1580.6, 166.4], [1570, 179.6], [1562, 191], [1556.6, 201.4], [1563, 222], [1570, 246], [1573.6, 258], [1580, 269], [1575.6, 289], [1566, 315], [1553, 346]],
    [[[1497, 190], [1514, 191.6], [1540.6, 195], [1562, 171.6], [1580, 151.6], [1598, 127]], [[1540.6, 195], [1551, 221], [1558, 244], [1562, 264], [1562.6, 285], [1558.6, 312], [1549.6, 343], [1535, 375]], [[1540.6, 195], [1556.6, 201.4]], [[1562, 264], [1570, 262], [1580, 269]]], 24.6, { rise: 0.55, top: 4 })),
], lapidado([
  // tira clara do alto, por cima da face de ouro
  [[[1490, 190.4], [1512, 190.4], [1577, 155.4], [1604, 119], [1560, 140], [1500, 180]], '#e8e6f0'],
  // fio lilás da ponta, do lado de trás
  [[[1604, 119], [1590, 144], [1580, 165.6], [1578, 176], [1600, 176]], '#a888dc'],
  // pastilha azulada e a ponta de baixo, do cinza lilás ao rosa
  [[[1571, 252], [1573.6, 262], [1580.6, 270.6], [1584, 262]], '#cfe2fb'],
  [[[1582, 269.6], [1570.6, 277.6], [1562.6, 292], [1559.4, 308], [1540, 316], [1530, 380], [1600, 380], [1600, 269.6]], '#a99cc6'],
  [[[1562, 322], [1530, 334], [1525, 385], [1580, 385]], '#b6a4ea'],
]).name('Ouro da garra'));
g.part('Barbatana da soleira', [branca(cheia([[1591, 191], [1583, 210], [1576, 226], [1573.4, 241], [1571, 226], [1563, 200], [1569, 192], [1577, 182], [1580, 173], [1582, 181], [1586, 187]], [[[1591, 191], [1578, 196.6], [1563, 200]], [[1578, 196.6], [1573.4, 241]], [[1578, 196.6], [1580, 173]]], 9, { rise: 0.6 }))], lapidado([
  [[[1558, 201.6], [1578, 196.6], [1596, 189.4], [1590, 250], [1560, 250]], '#d8923a'],
  [[[1592, 189.6], [1584.4, 200], [1575.6, 218], [1571.6, 236], [1571, 250], [1600, 250], [1600, 189]], '#9a7cf8'],
]).name('Prata da barbatana'));
// alma negra que prende a barbatana na garra, no vão escuro que a ficha mostra entre as duas
g.part('Alma da barbatana', g.plate(D([[1556, 184], [1572, 181], [1578, 188], [1577, 206], [1572, 222], [1562, 214], [1556, 202]]), 6.4, { b: 0.8 }), preto);
g.part('Pés de trás', par(PES.splice(0)), fosco);
// a face que encosta no ombro: placas claras no alto e na ponta de baixo, em volta da barbatana
g.part('Escamas da soleira', [
  ...espinha([[1597.4, 129], [1592.6, 145], [1586, 163], [1582, 170.6]], 1, 8.6, 2, [BRANCO, LILAS], { h: 1, sink: 2.4 }),
  ...espinha([[1579.4, 271.8], [1575.6, 289], [1566, 315], [1553, 346], [1540, 367]], 1, 8.8, 5, [LILAS, BRANCO], { h: 1.1, sink: 2.4 }),
], prata);

/* ---------- punho: painéis pontilhados, dorso prateado, pé e lascas de ouro ---------- */
const empunha = mat({ color: '#141417', rough: 0.62, metal: 0.25 }).glsl('vec3 q=P*1000.0; vec2 h=vec2(q.x*0.82+q.y*0.57,q.y*0.82-q.x*0.57)/1.15; h.x+=0.5*step(0.5,fract(h.y*0.5)); float d=length((fract(h)-0.5)*vec2(1.0,1.25)), p=smoothstep(0.44,0.18,d); s.height+=0.00026*p; s.color*=mix(0.45,2.3,p); s.rough=mix(0.72,0.42,p);', {}, { label: 'Pontilhado' }).layer('cavitycolor', { color: '#020202', amount: 0.4 }).res(1.6).name('Punho pontilhado');
const zP = 12.7;
g.part('Painéis do punho', par([
  placa([[1069, 237], [1097, 246], [1111, 252], [1119, 264], [1126, 280], [1108, 274.4], [1090, 268], [1069, 264]], [], zP, { rise: 0.35, top: 0.5, wall: 0.3, sink: 2 }),
  placa([[1092, 281], [1103, 288.6], [1113, 302], [1125, 321], [1136, 344], [1134.4, 361], [1127, 362], [1118.6, 344], [1108.6, 326], [1098.6, 308], [1093, 296]], [], zP, { rise: 0.35, top: 0.5, wall: 0.3, sink: 2 }),
]), empunha);
g.part('Chapas do punho', par([
  chapa([[1129, 291], [1141, 296.4], [1151, 303], [1155, 312.4], [1163, 316.6], [1171, 331], [1174, 344], [1166, 335], [1156.6, 327.4], [1153.4, 314.4], [1142, 304]], [[[1129, 291], [1148, 304.6], [1160, 322], [1174, 344]]], zP, { rise: 0.4, wall: 0.4 }),
  chapa([[1156.4, 336.4], [1163, 337], [1172, 353.4], [1158, 346.4]], [[[1156.4, 336.4], [1163.4, 344], [1172, 353.4]]], zP, { rise: 0.5, wall: 0.5 }),
  chapa([[1139.6, 366], [1138.4, 352], [1147, 334.6], [1150.4, 347.6], [1146, 368]], [[[1147, 334.6], [1144.6, 350], [1146, 368]]], zP, { rise: 0.5, wall: 0.5 }),
]), grafite);
g.part('Chapas claras do punho', par([
  // meia-lua do alto e a chapinha atrás da lasca, cinza lilás
  pinta(chapa([[1131, 213], [1123, 225], [1120, 238], [1121.6, 250], [1128, 262], [1126, 268], [1117, 257], [1113.6, 243], [1115.6, 227], [1122, 213]], [[[1127, 213], [1119, 227], [1116.8, 241], [1119.4, 254], [1126, 268]]], zP, { rise: 0.4, wall: 0.5 }), [[1124, 216, '#8d8b99'], [1118, 240, '#737483'], [1125, 263, '#7e7c8e']]),
  pinta(chapa([[1131.6, 266.6], [1140, 273], [1139.6, 284.4], [1132, 277.8]], [[[1131.6, 266.6], [1136.6, 275.6, 0.9], [1139.6, 284.4]]], zP, { wall: 0.6 }), [[1136, 275, '#767a8a']]),
]), prata);
// osso prateado: a face clara no meio, a beira lilás do lado da palma e a face de trás, onde entram os três cristais azuis. São duas metades encostadas no meio da arma
const metade = (G, R, w, o = {}) => placa(G, R.map((L) => L.map(([u, v, h]) => (h === undefined ? [u, v] : [u, v, h + w]))), 0, { wall: w, sink: 0, ...o });
g.part('Dorso do punho', par([
  pinta(metade([[1141, 283.6], [1143.6, 272.6], [1146.4, 269.8, 0.4], [1152, 274, 1], [1164.6, 289.4, 1], [1172, 302.6, 1], [1180, 316, 1], [1194, 339, 1.1], [1195.4, 341.6, 1.2], [1192, 344, 1.2], [1181.4, 347, 1.2], [1179, 353, 1], [1177, 359, 0.8], [1175.2, 359.6], [1174, 358.4], [1175.8, 350], [1173.6, 341], [1168.4, 328], [1162.6, 318], [1156.4, 312], [1152, 312.6], [1150.4, 308], [1151, 304], [1148, 294], [1144.6, 287]],
    [[[1141, 283.6], [1150, 291.6, 1.5], [1157.6, 305, 1.5], [1166.4, 318, 1.5], [1174, 332, 1.5], [1179, 345, 1.4], [1177, 359]], [[1146.4, 269.8], [1151.6, 281.4, 1.5], [1159, 290.8, 1.5], [1172.8, 314.6, 1.5], [1180.4, 329, 1.5], [1188, 338.8, 1.4], [1195.4, 341.6]]], 13.2),
    [[1143, 280, '#f6f6fc'], [1149, 296, '#a9a5b4'], [1152, 310, '#d6d4e0'], [1165, 320, '#8f8a9a'], [1174, 342, '#b4b0c2'], [1176, 357, '#f0e8e0'], [1152, 283, '#e6eaf8'], [1160, 300, '#e2e4f2'], [1171, 318, '#e6e6f4'], [1180, 336, '#cfd6ee'], [1188, 341, '#aebde4'], [1164, 290, '#d8e6fa'], [1180, 316, '#c4d6f8'], [1194, 340, '#b8c8f0']]),
]), prata);
// costas do punho: a mão fecha em cima destas placas
g.part('Escamas do punho', espinha([[1150, 272.6], [1164.6, 289.4], [1172, 302.6], [1180, 316], [1193, 337.4]], 1, 9.4, 5, ['#5a5a64'], { h: 0.8, wall: 0.3 }), grafite);
g.part('Cristais do punho', par([
  pinta(placa([[1145.6, 273.2], [1149.6, 272.9], [1155.6, 278.4], [1163.2, 288.4], [1160.4, 289.6], [1155.6, 287.6], [1150, 281]], [[[1145.6, 273.2], [1153, 280.6], [1163.2, 288.4]]], 14.3, { wall: 0.5, rise: 0.3, sink: 1.2 }), [[1149, 276, '#6ea6e6'], [1160, 287, '#8fbcf4']]),
  pinta(placa([[1160.8, 292.6], [1163.6, 291], [1167, 294.6], [1178, 312.8], [1174.6, 315], [1169.6, 308.6], [1162.6, 297]], [[[1160.8, 292.6], [1168, 301.6], [1178, 312.8]]], 14.3, { wall: 0.5, rise: 0.3, sink: 1.2 }), [[1163, 294, '#0a49b8'], [1175, 312, '#3d8ff0']]),
  pinta(placa([[1175.4, 316.6], [1178.8, 315], [1186.2, 326], [1193, 337.6], [1189, 336.8], [1182, 329.6], [1177.2, 321.6]], [[[1175.4, 316.6], [1183.6, 326.4], [1193, 337.6]]], 14.3, { wall: 0.5, rise: 0.3, sink: 1.2 }), [[1178, 318, '#24407f'], [1190, 336, '#4a68c4']]),
]), cristal);
// pé: placa de ouro, faixa malva por baixo, tira creme no canto da frente e a espora prateada atrás
g.part('Pé do punho', par([
  dourada(metade([[1109, 393], [1118.6, 374.4, 0.6], [1118, 367.4, 0.6], [1119.4, 366, 0.6], [1126.4, 366, 0.6], [1132.4, 363.6, 0.6], [1134.4, 364.4, 0.6], [1141, 374.2, 0.7], [1176, 360.4, 0.7], [1181, 345.6, 0.6], [1195.6, 340.8, 0.4], [1211.4, 356.8, 0.2], [1210.6, 359.2, 0.2], [1199, 367.6, 0.7], [1168, 380.4, 0.7], [1118, 398.8, 0.6], [1112, 397.4, 0.3]], [[[1109, 393], [1121, 391.6, 1.3], [1168, 375.8, 1.3], [1196, 363.6, 1.2], [1211.4, 356.8]]], 13.3)),
  pinta(placa([[1128.2, 371.4], [1129.8, 366.4], [1133.2, 364.8], [1133.8, 374.8], [1126.8, 388.6], [1118.6, 391.2]], [[[1129.8, 366.4], [1130.8, 373.4], [1122.6, 389.9]]], 14, { wall: 0.75, rise: 0.25, sink: 1.4 }), [[1130, 372, '#fdffbe'], [1122, 389, '#fff4a4']]),
  pinta(placa([[1120, 367.8], [1126.4, 367.6], [1126.6, 372.8], [1119.9, 373.6]], [], 14.15, { wall: 0.35, sink: 1.4 }), [[1123, 370, '#5a2c06']]),
  pinta(placa([[1181.8, 348], [1194.4, 357.4], [1178.4, 359.4]], [], 14.2, { wall: 0.6, sink: 1.6 }), [[1184, 355, '#c8843c']]),
]), lapidado([
  [[[1109, 393], [1121, 391.6], [1168, 375.8], [1196, 363.6], [1214, 355.4], [1220, 372], [1118, 408]], '#8d6a66'],
  [[[1107, 392], [1118.4, 392], [1117, 402], [1107, 402]], '#f0a21c'],
]).name('Ouro do pé'));
g.part('Escamas do pé', espinha([[1120, 398.1], [1168, 380.4], [1197, 368.5]], -1, 9, 3, [DOURO], { h: 0.8, wall: 0.3 }), ouro);
g.part('Espora do pé', par([
  pinta(placa([[1181.8, 345.4], [1195.4, 341.2], [1210.8, 356.6], [1206, 358.2], [1196.4, 357.6]], [[[1181.8, 345.4], [1197, 350.8], [1210.8, 356.6]]], 13.8, { wall: 0.8, rise: 0.22, sink: 1.4 }), [[1186, 346, '#fbf6f2'], [1194, 344, '#e6d2ba'], [1202, 351, '#b9bccd'], [1200, 356, '#f6f4fa'], [1209, 356, '#fbfafc']]),
]), prata);
g.part('Fios do punho', [
  ...par([pinta(placa([[1059, 274], [1070, 276], [1080.4, 282.4], [1086.8, 293], [1088, 305.4], [1094.4, 312], [1104.6, 332], [1113.8, 350], [1119.6, 366], [1127, 366], [1119.6, 348], [1110, 329.4], [1100.4, 311.6], [1092.6, 298.6], [1085.6, 287.6], [1078.2, 279.1], [1068, 274.4]], [[[1059, 274], [1069, 275.3], [1079.4, 280.8], [1085.8, 289.4], [1089.6, 299], [1096.6, 311.4], [1106.8, 331], [1116.4, 349.4], [1123, 366]], [[1096.6, 311.4], [1088, 305.4]]], sobre(8.6, 0.25), { wall: 0.45, rise: 0.25, sink: 3, step: 4 }),
    [[1064, 275, '#a8692a'], [1080.4, 282.4, '#8a5522'], [1087.4, 300, '#b4742e'], [1094.4, 312, '#a86a28'], [1104.6, 332, '#94591f'], [1113.8, 350, '#a4661f'], [1119.6, 366, '#c0801f'], [1079, 280.6, '#1c1109'], [1087, 289.6, '#1c1109'], [1093, 299, '#24160b'], [1101, 312, '#1c1109'], [1110.6, 330, '#241509'], [1120, 348, '#2a190a'], [1127, 364, '#40270c']])]),
  // risco que desce pela curva da mão: cobre no alto e azul embaixo
  pinta(meio([[1140, 213], [1139.8, 226], [1133, 235], [1130, 243.4], [1132, 252], [1138, 260.6], [1146.6, 270.6], [1143, 273], [1133, 263.6], [1126.6, 254.6], [1124.6, 243], [1127.8, 231], [1134.8, 221.4], [1134.8, 213]], [[[1137.8, 213], [1137.6, 223.6], [1130.6, 233], [1127.6, 243.2], [1129.4, 253], [1135.4, 262], [1146.6, 270.6]]], { wall: 15, rise: 0.4 }), [[1138, 216, '#a87a50'], [1131, 231, '#b89078'], [1127, 243, '#5a88e0'], [1134, 262, '#4a90f0'], [1143, 272, '#8ac0ff']]),
], ouro);
g.part('Lascas do punho', par([
  dourada(placa([[1111, 284], [1125, 293], [1140, 304.6], [1151, 315.4], [1152.6, 328], [1156, 333], [1153.6, 342.4], [1164, 349.6], [1150, 345], [1147, 327.6], [1137, 314.4], [1134.4, 321], [1126, 306.4], [1118, 297]], [[[1111, 284], [1128, 299], [1143, 312.6], [1149.4, 325], [1150.6, 340], [1153, 344.6], [1164, 349.6]], [[1128, 299], [1134.4, 321]]], zP, { rise: 0.6, wall: 0.7, sink: 2.4 })),
  pinta(placa([[1127, 257], [1133, 266], [1131.4, 278], [1135.6, 292], [1128, 285.4], [1123.4, 272]], [[[1127, 257], [1128, 272], [1135.6, 292]]], zP, { rise: 0.6, wall: 0.7, sink: 2.4 }), [[1127, 264, '#fff09a'], [1131, 286, '#e6a83a']]),
]), ouro);

/* ---------- moldura do poço, triângulo de cristal e braço do retém ---------- */
const vazaPoco = g.mag({ ...carr, y: 30, straight: 32.4, len: 130, d: 46, w: 23.8, r: 2.4 }).body;
g.part('Moldura do poço', [
  duo(cheia([[842, 242.4], [848.6, 234], [856, 234.4], [866, 237], [883, 242.6], [900, 247.6], [930, 257], [953, 266.6], [960, 280], [950, 278], [920, 269], [890, 258], [870, 251.6], [850, 246.6]], [[[842, 242.4], [853, 241.6], [884, 251.6], [920, 263.4], [960, 280]], [[853, 241.6], [856, 234.4]]], 31.6, { rise: 0.5, top: 1.8 }).subtract(vazaPoco), [[850, 246, '#c0802c'], [870, 251, '#d08a3a'], [886, 256, '#c89078'], [896, 260, '#3a48c8'], [930, 271, '#3438c0'], [955, 279, '#6a5ad8']]),
], prata);
// o triângulo é a pedra que mais aparece: cada faceta tem o tom da ficha
FACES['Cristais do poço'] = [
  [[[966, 201], [948, 207.6], [930, 216], [912, 224.6], [928.6, 229], [944.6, 218.4], [961, 208]], '#b45cfc'],
  [[[912, 224.6], [928.6, 229], [933, 248], [935, 262], [928, 262], [922, 240]], '#a050fb'],
  [[[974, 201], [961, 208], [944.6, 218.4], [928.6, 229], [932, 231.6], [946.4, 221.6], [957, 213.5], [968, 206.8]], '#1f8cfa'],
  [[[946.4, 221.6], [932, 231.6], [942, 241], [941.3, 234]], '#dcf9ff'],
  [[[932, 231.6], [928.6, 229], [933, 248], [946, 261.4], [951, 255], [947, 247], [942, 241]], '#30ccf8'],
  [[[933, 249.4], [958, 279], [950, 275], [934, 262]], '#1250dc'],
  [[[946.4, 221.6], [941.3, 234], [946, 243.6], [947.4, 232], [951.6, 222], [957.6, 213.5]], '#6068f2'],
  [[[947.4, 232], [951.6, 222], [956, 222], [956, 252], [949, 246]], '#2634da'],
];
g.part('Cristais do poço', par([
  pinta(placa([[979.6, 197.4], [966, 202.4], [948, 209], [930, 217.6], [914, 225], [919, 230.6], [925, 240], [931, 252], [931.4, 258.6], [936, 261], [946, 267.6], [954, 275], [958.8, 279.6], [956, 264], [953.2, 250], [953.8, 238], [952.6, 225], [951.4, 221.6], [957, 213.5], [962.4, 210], [970, 206.2]],
    [[[979.6, 197.4], [961, 208, 1.5], [944.6, 218.4, 2.1], [928.6, 229, 1.9], [933, 248, 2], [958.8, 279.6]], [[957, 213.5], [946.4, 221.6, 2.7], [941.3, 234, 3.1], [947, 247, 2.7], [958.8, 279.6]]], 15, { wall: 1.2, sink: 3 }), [[966, 204, '#7f79fa'], [930, 220, '#c45cf9'], [920, 228, '#a84cfb'], [930, 250, '#a45cfb'], [945, 217, '#2f93fa'], [936, 232, '#bef4fc'], [940, 246, '#38ccf8'], [953, 268, '#addafb'], [938, 260, '#275de0'], [949, 225, '#6274ef'], [950, 240, '#3844d9']]),
  // lasca azul funda ao lado do triângulo
  pinta(placa([[911, 232], [919, 240], [925, 250.6], [917, 248], [908, 243]], [[[911, 232], [916, 243], [925, 250.6]]], 15, { rise: 0.5, wall: 0.6, sink: 2 }), [[917, 243, '#1236b8']]),
]), cristal);
g.part('Janela do poço', par([
  chapa([[867, 218], [882, 219], [900, 226], [905, 238.6], [899, 241], [870, 232.6]], [[[867, 218], [884, 228.6], [899, 241]]], 15.8, { rise: 0.35, wall: 0.7, sink: 2 }),
]), trilho);
g.part('Friso do poço', par([
  pinta(placa([[846, 199], [851, 198.4], [858.4, 206.4], [861.4, 215], [860.4, 233], [856, 232], [856.6, 215.4], [853.4, 208.4]], [[[846, 199], [856, 207.6], [859, 215.4], [858.2, 232.4]]], sobre(12.4, 0.1), { rise: 0.45, wall: 0.7, sink: 3 }), [[852, 202, '#c8a890'], [858, 214, '#a87850'], [858, 230, '#8a5c38']]),
  pinta(placa([[869.4, 221], [874.4, 225.4], [873.4, 232.6], [869.4, 230.4]], [[[869.4, 221], [872, 227], [873.4, 232.6]]], 16.6, { rise: 0.5, wall: 0.5, sink: 1.4 }), [[871, 226, '#b89a60']]),
]), ouro);

/* ---------- carregador ---------- */
const meiaC = 10.5, cg = g.mag({ ...carr, len: 128, d: 43, w: 2 * meiaC, r: 2.6 });
// boca de verdade: parede fina, cartuchos deitados no vão e as duas abas que seguram o de cima
const bocaC = cg.body.subtract(g.box(-61.4, -20.8, -7.4, 12, 18.6, { r: 1.4 })).union(...[1, -1].map((s) => g.bar([[10.5, 0], [10.5, 3], [9.7, 4.9], [7.9, 6.2], [5.3, 6.7], [5.1, 5.9], [7.4, 5.3], [8.8, 4.2], [9.3, 2.6], [9.3, 0]].map(([z, y]) => [z * s, y]), -62, -36, { b: 0.3 })));
g.part('Carregador', [bocaC, meio([[857, 244], [848, 275], [841, 297], [831, 318], [819, 337], [808, 352], [796, 372], [806, 380], [886, 406], [890, 395], [902, 372], [915, 347], [927, 318], [935, 292], [938.6, 270]], [], { wall: 20.6, step: 6 })], preto);
const zM = 10.35, face = (G, R, o = {}) => placa(G, R, zM, { rise: 0.4, wall: 0.7, sink: 1.4, step: 6, ...o });
g.part('Faixas do carregador', [
  ...par([
    chapa([[854.6, 262], [862.6, 262], [859, 280], [851, 299], [840.6, 319], [827, 338.6], [820, 338], [833, 318], [843, 297], [850, 276]], [[[858, 262], [854.4, 278], [847, 298], [837, 318.6], [823, 338.4]]], zM, { rise: 0.18, wall: 0.4, sink: 1, step: 6 }),
    chapa([[880, 262], [893, 266], [889, 284], [881, 306], [871, 330], [861, 348], [851, 357], [861, 340], [869.6, 318], [872.6, 296]], [[[886, 264], [879, 298], [866, 336], [851, 357]]], zM, { rise: 0.18, wall: 0.4, sink: 1, step: 6 }),
    chapa([[845.6, 334], [851, 330], [846, 346], [836, 362], [826, 377], [820.6, 376], [829, 359]], [[[851, 330], [838, 354], [820.6, 376]]], zM, { rise: 0.2, wall: 0.4, sink: 1, step: 6 }),
    chapa([[892.6, 341], [894.6, 345], [886, 361], [876, 374], [866, 379.6], [858, 380], [866, 366], [874, 352.6]], [[[892.6, 341], [878, 362], [858, 380]]], zM, { rise: 0.24, wall: 0.4, sink: 1, step: 6 }),
  ]),
  // costas: canto reto que desce até a base
  meio([[934, 286], [938.6, 287], [931, 318], [919, 348], [906, 374], [893, 398], [888, 402], [890.6, 393], [902, 371], [914, 346], [926, 316]], [[[936.4, 286.4], [928.4, 317], [916.4, 347], [903.8, 372.6], [888, 402]]], { wall: 21.2, rise: 0.35, step: 6 }),
], grafite);
g.part('Frente do carregador', [
  // a frente é uma tira de bronze polido entre dois fios claros
  pinta(meio([[850.6, 252], [857.6, 253], [851.8, 276], [844.6, 293], [837, 309], [827, 327], [814, 346], [806.6, 348], [820, 326], [833, 301.6], [843, 280]], [[[854, 252.6], [847.6, 278], [839, 297.6], [829.4, 317], [806.6, 348]]], { wall: 21.6, rise: 0.4, step: 6 }), [[853, 258, '#e8d0b8'], [848, 276, '#b87a34'], [844, 284, '#e8c49c'], [838, 298, '#d8b0a0'], [828, 318, '#b8803c'], [812, 344, '#e8c48c']]),
  ...espinha([[850.2, 254.4], [843, 280], [833, 301.6], [820, 326], [807.4, 346.6]], -1, 8.6, 4, [BRANCO, DOURO], { h: 1.1 }),
], ouro);
g.part('Prata do carregador', [
  // pé claro que abraça a frente
  pinta(meio([[776.6, 381.4], [791, 361], [808, 342], [810.4, 350.6], [834, 340.4], [820, 360.6], [807, 378]], [[[776.6, 381.4], [802, 357.4], [834, 340.4]], [[802, 357.4], [808, 342]]], { wall: 22.6, rise: 0.5 }), [[786, 374, '#f6f4f6'], [800, 356, '#ffffff'], [812, 352, '#b8a498'], [812, 364, '#d8d0d0'], [806, 374, '#f0ecee']]),
  ...par([
    // fio claro que acompanha a faixa violeta
    pinta(face([[865.6, 254], [869, 255], [866.4, 272], [861.6, 287.4], [854, 303.6], [844, 320.6], [830.6, 342.6], [827.6, 341.4], [842, 318.4], [852, 301], [859, 285.6], [863.4, 270.6]], [[[867.2, 254.4], [864.8, 271.4], [860.2, 286.4], [853, 302.4], [843, 319.4], [827.6, 341.4]]], { rise: 0.5 }), [[860, 280, '#f0e6e0'], [835, 332, '#f4e8dc']]),
    // relâmpago prateado que esfria até o azul
    pinta(face([[899.6, 262], [915, 268], [911.6, 277], [896.4, 290.4], [909.4, 283], [903.4, 301], [893.4, 328.6], [880, 338.6], [868, 348.6], [861.4, 360.6], [850.4, 375.6], [844, 384.6], [822, 380.4], [838, 367.6], [852, 361.4], [865.4, 347], [874.4, 332], [884.4, 310], [892, 290.4], [897.4, 272]], [[[899.6, 262], [900.6, 275], [894.2, 290.4], [892, 310], [879.6, 333], [866, 351], [855, 366], [844, 384.6]], [[892, 310], [909.4, 283]], [[855, 366], [822, 380.4]]], { rise: 0.55, step: 0 }), [[904, 266, '#5a6078'], [906, 274, '#c8b8b4'], [896, 286, '#f2f0f4'], [903, 292, '#9ab4d8'], [898, 312, '#b0a8bc'], [886, 312, '#e4dce8'], [894, 326, '#8ab4d8'], [876, 334, '#d0c4e0'], [868, 347, '#c8a4f0'], [858, 360, '#a0c4ff'], [850, 370, '#6e9cff'], [840, 380, '#7ea2ff'], [828, 378, '#d090fa']]),
  ]),
], prata);
g.part('Base do carregador', [
  meio([[778.6, 383], [806, 378.4], [850, 391], [890.6, 403.6], [891, 412], [884, 415], [830, 398.6]], [[[778.6, 383], [812, 387], [852, 399], [891, 412]]], { wall: 22.4, rise: 0.4, top: 1.4 }),
], grafite);
g.part('Friso da base', [pinta(meio([[778, 382.6], [830, 398.4], [884, 414.8], [888.6, 413.4], [887, 417.4], [883, 418], [829, 401.6], [784, 387]], [[[778, 382.6], [829.6, 400], [887, 417.4]]], { wall: 21.6, rise: 0.4 }), [[800, 392, '#8a5a34'], [850, 407, '#b06a34'], [882, 416, '#c07a40']]), ...espinha([[785.4, 387.5], [829, 401.6], [881.6, 417.5]], -1, 8.6, 3, [DOURO, BRANCO], { h: 0.9 })], ouro);
g.part('Cristais do carregador', [
  ...par([
    pinta(face([[869.4, 255.6], [878, 258], [873.6, 270.6], [867, 272.6]], [[[869.4, 255.6], [871, 266], [873.6, 270.6]]], { rise: 0.6, step: 0 }), [[872, 262, '#a050d0'], [871, 270, '#6a3090']]),
    pinta(face([[866.8, 273], [870.2, 290], [863, 305.4], [856, 316.6], [838, 334.6], [831.4, 342.4], [844.8, 321], [854.8, 304], [862.4, 287.8]], [[[866.8, 273], [864.4, 292], [854, 312], [842, 327.6], [831.4, 342.4]]], { rise: 0.6, step: 0 }), [[841, 329, '#bc3de4'], [866.3, 278, '#aa25e0'], [860, 306.7, '#d049fc'], [867, 293.3, '#a33ace'], [849, 316.7, '#c53bec'], [859, 297.7, '#b653d0']]),
    pinta(face([[868.4, 311.6], [864.4, 325.4], [857.4, 345.4], [850.4, 361.4], [842, 367], [834.4, 370], [845, 350], [855, 331.6]], [[[868.4, 311.6], [858.6, 336], [848.6, 356], [834.4, 370]]], { rise: 0.65, step: 0 }), [[837.3, 367, '#c840ee'], [865, 318.7, '#e517ff'], [855.7, 345.3, '#d21afa'], [850, 359, '#ae00f5'], [856.7, 330.7, '#bb1ce3'], [846.3, 349.7, '#b028d4']]),
    // risco ciano de trás, com a curva embaixo
    pinta(face([[928.6, 281], [925.4, 296], [920.4, 301], [912.4, 316.6], [905.4, 333.6], [895.4, 355.6], [886.4, 370.6], [880.6, 385], [878.4, 392], [872, 387.6], [858, 384], [866, 381.6], [873.6, 378.6], [884.4, 362.6], [892, 349.6], [898, 332.6], [905, 317.6], [911.4, 302.6], [917.4, 297.6], [923.4, 292.6]], [[[928.6, 281], [921.4, 297.4], [914, 306.6], [905.4, 326], [894.6, 351], [882.6, 370.6], [876.6, 383], [878.4, 392]], [[876.6, 383], [858, 384]]], { rise: 0.6, step: 0 }), [[862.7, 383.7, '#007dce'], [925, 291.7, '#1987c0'], [899.7, 341.7, '#0089df'], [886.7, 367.3, '#5381d9'], [907.7, 314.3, '#0a83d2'], [879.7, 383, '#00c7fb'], [891.3, 353.7, '#7776fc'], [906, 328.7, '#00d0fc'], [914.7, 301.7, '#001152'], [878.7, 373, '#0094d2']]),
    // fio ciano na beira do relâmpago
    pinta(face([[909.6, 283.4], [912.4, 284.4], [905.8, 303], [895.6, 330.2], [882, 340.6], [880.4, 338.8], [893.6, 328.8], [903.6, 301.4]], [[[909.6, 283.4], [904.7, 302.2], [894.6, 329.5], [882, 340.6]]], { rise: 0.5, wall: 0.8, step: 0 }), [[908, 288, '#58ccf4'], [901, 312, '#2ad4ff'], [890, 334, '#5ab4ea']]),
  ]),
  // canto azul da base
  ...par([pinta(placa([[855, 395.4], [883, 403.6], [890, 405], [890.6, 411.6], [884, 412.6], [869, 407.6]], [[[855, 395.4], [874, 404.4], [890.6, 411.6]]], 11.2, { rise: 0.45, wall: 0.7, sink: 1.4 }), [[860.3, 398.3, '#2e7efd'], [889, 410.3, '#817099'], [873.3, 407.3, '#0671de'], [882, 404.3, '#06299a']])]),
], cristal);

/* ---------- mira holográfica: capô em trapézio, fios claros, tira de ouro e caixas laterais ---------- */
const YM = 71.6; // altura do centro da janela: a linha de visada passa por cima de todos os espinhos
const ladoM = (y) => (y > 58 ? lerp(20.4, 13.4, (y - 58) / 26.6) : y > 50 ? 20.4 : 18.8);
const jan = (x, wb, wt, a, b, c = 3) => { const w = (y) => lerp(wb, wt, (y - a) / (b - a)); return [[c - wb, a], [wb - c, a], [w(a + c), a + c], [w(b - c), b - c], [wt - c, b], [c - wt, b], [-w(b - c), b - c], [-w(a + c), a + c]].map(([z, y]) => [x, y, z]); };
const tunel = estica([jan(-110, 15, 11.2, 60.8, 82), jan(-60, 15, 11.2, 60.8, 82), jan(-8, 15.8, 12.2, 61.6, 83)], 10);
const secM = [[10.8, 87.2], [13.4, 84.6], [20.4, 58], [20.4, 51], [18.8, 47], [18.8, 38]], blocoM = g.bar(shape([...secM, ...secM.slice().reverse().map(([z, y]) => [-z, y])]), -110, -8);
const perfilM = D([[897, 23.4], [936.6, 23.4], [940, 21.4], [956, 21.4], [961, 26.4], [966.4, 43], [971.8, 62], [972, 69], [977, 76], [977, 99], [878, 99], [878, 77], [885, 69.4], [888.4, 48], [893, 28.4]]);
const vaoM = D([[902, 32.4], [935, 32.4], [938, 35], [950, 64.6], [948.4, 67.6], [897.6, 67.6], [895.6, 65], [896.4, 54], [900.4, 34.4]]);
let capota = g.plate(perfilM, 46).intersect(blocoM).subtract(tunel, g.plate(vaoM, 60, { b: 0 }));
g.part('Capota da mira', [capota.bevel({ width: 0.6, segments: 1, angle: 30 }), ...par([
  // painéis da coluna de trás e do corpo
  chapa([[951.6, 71], [958, 66.6], [966, 73.6], [969.6, 82], [964, 82.4], [957, 81.4], [950, 85], [943.6, 80.6]], [], (x, y) => ladoM(y) - 0.3, { rise: 0.4, wall: 0.8, sink: 1 }),
  chapa([[880.6, 78], [892, 76], [925, 76.6], [932.6, 85], [942.6, 92.6], [941, 94.4], [880.6, 94.4]], [], (x, y) => ladoM(y) - 0.3, { rise: 0.4, wall: 0.8, sink: 1 }),
  chapa([[893.6, 47], [896, 47], [894.4, 65], [893.4, 67], [887.4, 67], [890, 57]], [], (x, y) => ladoM(y) - 0.3, { rise: 0.4, wall: 0.5, sink: 1 }),
])], grafite);
const naCoxa = (k) => (x, y) => ladoM(y) + k;
g.part('Fios da mira', [
  // aro claro em volta da janela de trás
  g.bar(shape(jan(0, 16.6, 12.6, 59.4, 83.6, 3.6).map(([, y, z]) => [z, y])), -110, -50).intersect(g.plate(perfilM.map(([x, y]) => [x - 1.3, y]), 46)).subtract(g.plate(perfilM.map(([x, y]) => [x + 0.8, y]), 60, { b: 0 }), tunel, g.box(-110, -10, 88 - 60, 58.4, 60)).bevel({ width: 0.35, segments: 1, angle: 40 }),
  ...par([
    // quina do alto, em duas peças com o degrau
    chapa([[893.4, 29], [897, 23.6], [936.4, 23.6], [936.4, 30], [901.4, 30], [897, 33.4], [893, 44.6], [890, 44.6]], [], naCoxa(-0.2), { rise: 0.5, wall: 0.9, sink: 2 }),
    chapa([[937.6, 29.6], [940, 21.8], [956, 21.8], [960.4, 26.4], [957, 26.4], [951.4, 30], [952.6, 38.6], [948.6, 35], [943.6, 33.6]], [], naCoxa(-0.1), { rise: 0.5, wall: 0.9, sink: 2 }),
    chapa([[960.8, 27.6], [966, 43], [971.4, 62], [969.4, 65.6], [966.8, 62.6], [962.6, 46], [957.8, 29.6]], [], naCoxa(-0.3), { rise: 0.45, wall: 0.7, sink: 2 }),
    chapa([[889.6, 46], [892.6, 46], [887.4, 67], [885, 70.4], [881.4, 72.4], [885.4, 64]], [], naCoxa(-0.2), { rise: 0.5, wall: 0.8, sink: 2 }),
    // beirada debaixo da janela lateral e o risco que desce até o botão
    chapa([[885.6, 71], [889, 68.4], [948.4, 68.4], [950, 71], [946.6, 73], [889, 73], [882.4, 76.4], [879, 76.4]], [], naCoxa(-0.2), { rise: 0.45, wall: 0.8, sink: 2 }),
    chapa([[925.6, 75.6], [929.4, 75.4], [936.6, 85.4], [946.4, 92.4], [944.6, 97.4], [940.6, 93.4], [932.6, 86]], [], naCoxa(0), { rise: 0.45, wall: 0.8, sink: 2 }),
  ]),
], cinza);
g.part('Ouro da mira', [
  ...par([
    dourada(placa([[936.6, 30.8], [943.6, 34.8], [950, 36.8], [955.6, 50], [960.6, 59.4], [967.4, 67.4], [973.6, 73], [977, 82], [977, 94], [973, 92.6], [971, 79.6], [965.6, 71.8], [956.6, 64.8], [953, 58], [947, 45.6], [940.6, 37]], [[[936.6, 30.8], [946, 38.4], [952.6, 51], [957.6, 61], [967, 69.8], [973.6, 78], [975, 92.8]]], naCoxa(0.1), { rise: 0.5, wall: 0.9, sink: 2 })),
    // asa no painel e as lascas pequenas
    dourada(placa([[891, 80.4], [896, 78.4], [927, 78.4], [921, 82], [913, 87], [910, 88.6], [902, 85.4], [896, 81.6]], [[[891, 80.4], [910, 81], [927, 78.4]]], naCoxa(0.4), { rise: 0.6, wall: 0.7, sink: 1.4 })),
    dourada(placa([[892.8, 65.4], [895, 61.4], [900.6, 67.6]], [[[892.8, 65.4], [896, 65.2]], [[895, 61.4], [896, 65.2]], [[900.6, 67.6], [896, 65.2]]], (x, y) => ladoM(y) - 1.6, { rise: 0.6, wall: 0.6, sink: 1.4 })),
    pinta(placa([[893.6, 32], [896.6, 28.6], [896.8, 35], [892.6, 45]], [[[893.6, 32], [895, 36], [892.6, 45]]], naCoxa(0.5), { rise: 0.5, wall: 0.4, sink: 1.4 }), [[895, 36, '#c0601c']]),
    pinta(placa([[967, 89.6], [973, 90.6], [973, 93], [968.6, 93.4]], [], naCoxa(0.2), { rise: 0.5, wall: 0.7, sink: 1.4 }), [[970, 91, DOURO]]),
    // presilha dourada do trilho
    dourada(placa([[884, 101], [888, 98.4], [903, 98.4], [903, 106], [901.6, 111], [887.6, 111]], [], 16.4, { rise: 0.5, top: 1, wall: 1.6, sink: 4, holes: [D([[890, 100.6], [900.4, 100.6], [900, 105.6], [891.4, 104.4]])] })),
  ]),
], ouro);
g.part('Caixas da mira', par([
  // caixa da frente e a de trás, salientes, com a quina clara
  chapa([[868, 90], [869, 76.4], [873, 72.4], [882, 74], [882, 98], [870.4, 100.4]], [], 19, { rise: 0.6, top: 2, wall: 2.6, sink: 8 }),
  chapa([[971, 70], [979, 70.4], [983.4, 78], [985.4, 88], [984.4, 95.4], [977.4, 97.6], [974.6, 90], [974, 76]], [], 20.6, { rise: 0.6, top: 2.2, wall: 3, sink: 8 }),
]), grafite);
g.part('Azul da mira', par([
  pinta(placa([[973.6, 71.6], [978.4, 72], [982, 79], [983.6, 88], [982.6, 93.6], [978.6, 95], [980.6, 88], [979, 79.6]], [[[973.6, 71.6], [980.4, 79.4], [982, 88], [978.6, 95]]], 25.2, { rise: 0.5, wall: 0.5, sink: 2 }), [[977, 74, '#9ad4f0'], [982, 84, '#5aa0d8'], [981, 93, '#7a9ae0']]),
  pinta(placa([[870, 79], [873.4, 75.4], [874, 82], [872.4, 90], [871.4, 97], [869.6, 92]], [[[873.4, 75.4], [871.8, 84], [871.4, 97]]], 23, { rise: 0.5, wall: 0.4, sink: 2 }), [[872, 78, '#f4ead8'], [871, 92, '#c08a5a']]),
]), prata);
g.part('Base da mira', [
  g.plate(D([[870, 97], [979, 97], [980.6, 103], [975, 111], [880, 111], [871, 106]]), 32, { b: 1.2, seg: 1 }),
  // garras que mordem o trilho
  g.both((s) => g.bar(shape([[10.9, 42], [15.6, 42], [15.6, 35.4], [13.4, 32.8], [9, 35.6], [11.4, 37.8]].map(([z, y]) => [z * s, y])), -76, -26, { b: 0.5 })),
  ...par([
    chapa([[904.6, 111], [908.4, 100], [926, 99.4], [928.6, 103.6], [927.6, 111]], [], 16, { rise: 0.5, top: 1, wall: 2, sink: 2 }),
    chapa([[931, 101], [944, 101], [945, 110], [933, 110]], [], 16, { rise: 0.4, top: 0.8, wall: 1, sink: 2 }),
  ]),
], preto);
const NB = D([[957.4, 94.4]])[0], roda = (P, n = 8) => g.turn(P, { seg: n }), noLado = (m, s, z) => m.rotate(0, -90, 0).move(NB[0], NB[1], z);
g.part('Botões da mira', par([noLado(roda([[0, 7.4], [2.4, 7.4], [3.4, 6.4], [3.4, 5.2], [1.8, 4.6], [1.8, 0]]), 1, 19)]), cinza);
g.part('Miolo dos botões', par([noLado(roda([[1, 4.8], [2.2, 4.8], [2.8, 4], [2.8, 1.6], [2.2, 1.2]]), 1, 19)]), fosco);
/* face de trás, virada para quem atira: barra clara, rasgo, caixa da esquerda com o triângulo e botão dourado na direita */
const tras = (G, R, x, o = {}) => corta(G, R, { rise: 0.4, wall: 0.8, sink: 3, ...o, on: () => 0 }).rotate(0, -90, 0).move(x, 0, 0);
g.part('Traseira da mira', [
  g.box(-83, -76, 38.6, 58, 37, { r: 1.6 }),
  tras([[-19, 50.6], [-10.8, 50.4], [-8.2, 46.2], [-9.4, 43.8], [-16.4, 41.2], [-20, 42.4], [-20.2, 48.6]], [], -83, { rise: 0.5, top: 1.4, wall: 1.4 }),
  tras([[10, 48.8], [17.8, 49], [20.2, 45.4], [19.6, 41.6], [11.2, 41.6], [8.2, 45]], [], -83, { rise: 0.5, top: 1, wall: 1 }),
], grafite);
g.part('Fios da traseira', [
  tras([[-15.4, 55.2], [15.4, 55.2], [16.2, 56.6], [15, 57.8], [-15, 57.8], [-16.2, 56.6]], [], -83, { rise: 0.5, wall: 0.9 }),
  tras([[-7.4, 43.4], [8, 43.4], [7.4, 44.4], [-7, 44.4]], [], -83, { rise: 0.4, wall: 0.6 }),
], cinza);
g.part('Rasgo da traseira', [tras([[-7.6, 45.6], [8.4, 45.6], [8.4, 49.6], [-7.6, 49.6]], [], -83, { rise: 0, wall: 0.25 })], fosco);
g.part('Ouro da traseira', [
  tras([[-19.4, 49.6], [-14.2, 48.6], [-16, 46.8], [-19.2, 43.2]], [[[-19.4, 49.6], [-17.2, 47.4], [-19.2, 43.2]], [[-17.2, 47.4], [-14.2, 48.6]]], -84.8, { rise: 0.5, wall: 0.7, sink: 2 }).color(() => DOURO),
  roda([[0, 3.6], [1.6, 3.6], [2.2, 3], [2.2, 2.6], [1.7, 2.4], [1.7, 0]], 6).rotate(0, 180, 0).move(-83.8, 45.4, 14.6).color(() => DOURO),
], ouro);
const vidro = mat({ color: '#241a08', rough: 0.03, alpha: 0.2 }).phys({ alpha: 'blend', clearcoat: 1, clearcoatRoughness: 0.02 }).name('Vidro da mira');
const laminaV = (x, wb, wt, a, b) => estica([jan(x, wb, wt, a, b), jan(x + 1.4, wb, wt, a, b)], 10);
g.part('Vidro da mira', [laminaV(-68, 15.04, 11.24, 60.76, 82.04), laminaV(-34, 15.4, 11.7, 61.2, 82.5)], vidro);
const luz = mat({ color: '#3a2000', rough: 0.4 }).glsl('s.emit=vec3(1.0,0.50,0.03)*$b;', { b: 3 }, { label: 'Luz do retículo' }).name('Retículo');
// retículo da ficha: aro, quatro traços que cruzam o aro e o quadradinho no centro. É luz: só tem frente, virada para o olho de quem mira
const tira = (P, Q, fecha) => mesh([...P, ...Q].map(([z, y]) => [-52, YM + y, z]), P.slice(fecha ? 0 : 1).map((_, i) => { const b = (i + 1) % P.length, n = P.length; return [i, b, n + b, n + i]; })).triangulate();
const roda2 = (r, n = 64) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);
g.part('Retículo', [tira(roda2(5.6), roda2(4.8), true), tira([[-1, -1], [1, -1], [1, 1], [-1, 1]], [[-0.01, -0.01], [0.01, -0.01], [0.01, 0.01], [-0.01, 0.01]], true), ...[0, 90, 180, 270].map((a) => { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), q = (r, h) => [r * c - h * s, r * s + h * c]; return tira([q(2, -0.42), q(7.6, -0.42)], [q(2, 0.42), q(7.6, 0.42)], false); })], luz);

/* ---------- painel do gatilho com a marca gravada dos dois lados, filete malva e pino cromado ---------- */
const marcado = [1, -1].reduce((m, l) => g.brand(m, X(997), Y(208), 16 * l, 24, { model: 'DRAGÃO', cal: '5,56x45', serial: 'FB-26-032', fill: '#c9c3d6', depth: 4 }), grafite).res(3);
g.part('Painel do gatilho', par([chapa([[968, 221], [974, 205], [996, 194.8], [1030, 195.6], [1048, 193.8], [1063, 186], [1077, 184.4], [1073, 191], [1060, 201], [1051.6, 212], [1053, 221]], [[[968, 221], [992, 201], [1036, 200.6], [1060, 192], [1077, 184.4]]], sobre(14.8, 0), { top: 0.7, wall: 1 })]), marcado);
g.part('Filete do painel', par([
  pinta(placa([[1029, 193], [1045, 192], [1060, 183], [1068, 180.4], [1079, 179.8], [1079, 181.8], [1069, 182.8], [1061, 185.4], [1046, 194.6], [1030, 195.4]], [[[1029, 193], [1045.6, 193.2], [1060.6, 184], [1068.6, 181.6], [1079, 181]]], sobre(14.9, 0.1), { rise: 0.5, wall: 0.9, sink: 3 }), [[1036, 194, '#c6b4dc'], [1056, 188, '#b9a2c4'], [1074, 181, '#8d8088']]),
  // fio claro na quina de cima do poço, que sobe até o retém
  pinta(placa([[904.6, 212.4], [923, 197.6], [925.4, 199.6], [906.4, 214.4]], [[[904.6, 212.4], [925.4, 199.6]]], 14.9, { rise: 0.5, wall: 0.7, sink: 3 }), [[915, 205, '#e2dfe6']]),
]), prata);
// brilhos pequenos da ficha: a pastilha clara e a cinza na aba da caixa, o toque de cobre, a lente azulada e o risco de cima do punho
g.part('Filetes da caixa', par([
  pinta(placa([[1004, 122.6], [1024.6, 121.8], [1024.6, 125.6], [1005.4, 126.6]], [[[1004, 122.6], [1012, 124.2], [1024.6, 123.8]]], sobre(12, 0), { rise: 0.35, wall: 0.7, sink: 3 }), [[1012, 122.4, '#e8ecff'], [1012, 126, '#6a9cec']]),
  pinta(placa([[1025.4, 121.8], [1040, 122.8], [1049, 126.8], [1025.4, 125.8]], [[[1025.4, 123.8], [1040, 124.4], [1049, 126.8]]], sobre(12, 0), { rise: 0.35, wall: 0.7, sink: 3 }), [[1030, 124, '#aaa8a4']]),
  pinta(placa([[1046, 118], [1050, 117.8], [1054.4, 120.4], [1053.6, 122], [1047, 121.6]], [[[1046, 118], [1049.6, 120], [1053.6, 122]]], sobre(12, 0), { rise: 0.4, wall: 0.7, sink: 3 }), [[1050, 120, '#f2cfae']]),
  pinta(placa([[1116, 162.6], [1121, 159.8], [1150, 159.4], [1153.6, 161.6], [1150, 164.4], [1121, 164.8]], [[[1116, 162.6], [1134, 161.6], [1153.6, 161.6]]], sobre(14, 0), { rise: 0.4, wall: 0.8, sink: 3 }), [[1120, 162, '#5a7ab4'], [1140, 162, '#93a0b4']]),
  pinta(placa([[1086, 232.4], [1110, 232], [1111.4, 233.2], [1110, 234.4], [1087, 234.6]], [[[1086, 232.4], [1098, 233.2], [1111.4, 233.2]]], sobre(12, 0), { rise: 0.4, wall: 0.6, sink: 3 }), [[1098, 233, '#8e8c94']]),
]), prata);
g.part('Friso da caixa', par([dourada(placa([[846, 128.6], [850, 127.8], [889, 127.8], [892, 128.8], [888, 129.8], [850, 129.8]], [[[846, 128.6], [868, 128.8], [892, 128.8]]], sobre(12, 0), { rise: 0.4, wall: 0.7, sink: 3 }))]), ouro);
const pinoG = [X(1027.6), Y(204)], naLat = (m, x, y, z) => m.rotate(0, -90, 0).move(x, y, z);
g.part('Aro do pino', par([naLat(g.turn([[-2, 4], [0.7, 4], [1.2, 3.4], [1.2, 2.9], [0.8, 2.6]], { seg: 36, bore: 2.4 }), pinoG[0], pinoG[1], 15.6)]).map((m) => m.color(() => '#8f8d9c')), prata);
g.part('Pino do gatilho', par([naLat(g.turn([[-2, 2.5], [0.1, 2.5], [0.7, 1.7], [0.9, 0.6]], { seg: 24 }), pinoG[0], pinoG[1], 15.6)]), aco);

/* ---------- seletor: disco de prata que gira dentro do aro de ouro ---------- */
const PS0 = [X(1077.6), Y(211)];
g.part('Fundo do seletor', par([naLat(g.turn([[-3, 6.4], [0.4, 6.4]], { seg: 32 }), PS0[0], PS0[1], 15.2)]), fosco);
g.part('Seletor', [...par([pinta(placa([[1070.4, 212], [1071.6, 207], [1076.6, 203], [1081.4, 202.6], [1084.2, 206], [1084.6, 212], [1081.6, 217.4], [1077, 219.2], [1072.8, 217.2]], [[[1076.6, 203], [1077.2, 211], [1077, 219.2]]], 15.8, { rise: 0.3, top: 1, wall: 1.5, sink: 2 }), [[1074, 209, '#d9d5dc'], [1081, 214, '#a9a3aa']])]), cylinder(3.2, 31, { segments: 20 }).rotate(90, 0, 0).move(PS0[0], PS0[1], 0).color(() => '#a9a3aa')], prata);

/* ---------- retém do ferrolho: alça clara com o toque dourado; a da esquerda se mexe ---------- */
const alca = () => [duo(placa([[923.6, 201], [925, 198.6], [935.4, 195.6], [944, 190.4], [953, 188.4], [991.6, 188.2], [995.4, 190.4], [995, 192.4], [975, 194.8], [951, 197.4], [936, 200.4]], [[[923.6, 201], [938, 196.4], [950, 191.6], [993.4, 190.4], [995, 192.4]]], 15.3, { rise: 0.6, wall: 1.3, sink: 3.4, top: 2.4 }), [[926, 200, '#d59a4a'], [938, 198, '#a08c80'], [960, 195, '#8f8782'], [990, 192, '#a7a1a4']])];
const toque = () => dourada(join([placa([[944, 190.8], [945.8, 187.8], [950, 186.4], [953.6, 187.8], [954, 190.2]], [[[944, 190.8], [949.6, 188.6], [954, 190.2]]], 16.2, { rise: 0.6, wall: 1.1, sink: 2.4 }), placa([[941.6, 187.8], [943.4, 184.6], [944.8, 186.4], [943.6, 188.8]], [], 15, { rise: 0.6, wall: 0.8, sink: 2 })]));
g.part('Retém do ferrolho', alca().map((m) => vira(m, -1)), prata);
g.part('Ouro do retém', vira(toque(), -1), ouro);
g.part('Alça direita', alca(), prata);
g.part('Ouro da alça direita', toque(), ouro);

/* ---------- botão do carregador na direita e a barra que sai na esquerda ---------- */
const bot = [X(1043.4), Y(204)];
g.part('Botão do carregador', [naLat(g.turn([[-8, 3.9], [0.2, 3.9], [1.9, 3.9], [2.4, 3.3]], { seg: 36 }), bot[0], bot[1], 15.4)], g.grip(preto, 'bars', [[bot[0] - 5, bot[1] - 5], [bot[0] + 5, bot[1] - 5], [bot[0] + 5, bot[1] + 5], [bot[0] - 5, bot[1] + 5]], { pitch: 1.4, border: false, side: 1 }));
g.part('Barra do retém', vira(placa([[998, 190.6], [1022, 190.6], [1023, 191.8], [1022, 193], [998, 193], [997, 191.8]], [], 14.6, { rise: 0.3, wall: 0.9, sink: 3 }), -1), grafite);

/* ---------- alavanca de armar em T ---------- */
g.part('Alavanca de armar', [
  g.box(-190, -112, 29.4, 32.4, 6.4, { r: 0.4 }), g.box(-195, -186.6, 29.6, 36, 9, { r: 0.8 }),
  extrudeShape(shape([[-198.6, -19], [-194, -20], [-187, -17.6], [-186.8, -7], [-187.2, 0], [-186.8, 7], [-187, 17.6], [-194, 20], [-198.6, 19], [-196, 8], [-195, 0], [-196, -8]]), 5.2, { axis: 'y', bevel: 1.1, bevelSegments: 1 }).move(0, 36.2, 0),
], preto);
g.part('Trava da alavanca', extrudeShape(shape([[-200.4, -21.4], [-194.6, -22.6], [-188, -20.4], [-187.8, -12], [-193, -13.2], [-198.4, -15.4]]), 3.8, { axis: 'y', bevel: 0.8, bevelSegments: 1 }).move(0, 36.2, 0), preto);

/* ---------- munição: aparece na boca do carregador e na ejeção ---------- */
// o carregador é estreito: o cartucho tem a medida do vão, para a ponta nunca passar da frente dele
const cart = { r: 3.9, len: 29.4, bullet: 2.35, tip: 10.8, neck: 2.7 };
const r1 = g.round(-61.2, 2.2, -2.6, cart), r2 = g.round(-61.2, -2.8, 3.4, cart);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass()); g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-14.7, 0, 0, cart).shell, g.brass());

/* ---------- partes móveis ---------- */
const DO_PENTE = ['Carregador', 'Faixas do carregador', 'Frente do carregador', 'Prata do carregador', 'Base do carregador', 'Friso da base', 'Cristais do carregador', 'Estojos no carregador', 'Balas no carregador'];
g.joint('eixo_carregador', -41.1, -20, 0, DO_PENTE);
g.joint('eixo_ferrolho', -80, EF, 0, ['Transportador do ferrolho', 'Ferrolho']);
g.joint('eixo_trava_alavanca', -190, 36.2, -12, ['Trava da alavanca']);
g.joint('eixo_alavanca', -192, 34, 0, ['Alavanca de armar', 'eixo_trava_alavanca']);
g.joint('eixo_gatilho', pinoG[0], pinoG[1], 0, ['Gatilho']);
g.joint('eixo_seletor', PS0[0], PS0[1], 0, ['Seletor']);
g.joint('eixo_retem', bot[0], bot[1], 14, ['Botão do carregador', 'Barra do retém']);
g.joint('eixo_retem_ferrolho', X(962), Y(193), -15, ['Retém do ferrolho', 'Ouro do retém']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', X(88.6), 0);
g.socket('soquete_ejecao', -81, 19.5, 16);
g.socket('soquete_mira', -112, YM);
// a lente viva entra no lugar do vidro e da luz pintados quando a arma está numa página ou no jogo
const vaoDe = (...j) => jan(...j).map(([, y, z]) => [z, y]);
g.optic('holo', {
  y: YM, eye: 105, glass: { x: -68, edge: vaoDe(0, 15.04, 11.24, 60.76, 82.04) }, front: { x: -32.6, edge: vaoDe(0, 15.4, 11.7, 61.2, 82.5) },
  reticle: { draw: 'garras', open: 1.7, size: 5.2, color: '#ffd000', rim: '#ff8c00', power: 1.2 }, film: ['#ff8a2a', '#4a6bff'], skin: 'escamas', hide: ['Vidro da mira', 'Retículo'],
});
g.socket('soquete_mao_direita', -161, -69);
g.socket('soquete_mao_esquerda', 108, -22);
g.clips({
  // o carregador é curvo: sai e entra girando em volta do centro da própria curva, sem raspar na borda do poço
  mag: { joint: 'eixo_carregador', out: [{ x: 4.8, y: -29.4, rz: 8.5 }, { x: 18.1, y: -67.3, rz: 20 }, { x: 4, y: -240, rz: 6 }, { x: -18, y: -430, rz: -9 }], seat: { x: 0.7, y: -6, rz: 1.7 } },
  bolt: { joint: 'eixo_ferrolho', travel: 60, over: 4, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_alavanca: { x: -60 }, eixo_trava_alavanca: { ry: -12 } }, held: { eixo_retem_ferrolho: { rx: -9 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  latch: { joint: 'eixo_retem', press: { z: -2 } },
  select: { joint: 'eixo_seletor', fire: { rz: 45 }, auto: { rz: 90 }, stops: [{ rz: 45 }, { rz: 90 }] },
  shell: { joint: 'eixo_capsula', at: { x: -81, y: 19.5, z: 14 }, speed: [-0.5, 1.5, 3] },
  rate: 800, auto: true, kick: 0.8, tilt: { rx: 34, rz: 8 },
});

/* ---------- tiro e sons: o cristal acende do roxo ao azul e os olhos do dragão junto ---------- */
const PEDRAS = Object.keys(BASE).filter((n) => /^(Cristais|Olhos|Lasca do tubo)/.test(n));
kitArma('m4a1');
efeito('Clarão do tiro', { modelo: 'tiro_dragao', tinta: '#8a3cff' });
efeito('Bala', { modelo: 'bala_cristal', tinta: '#7a5cff' });
// o disparo da carabina com um rosnado curto na cauda e o cristal estalando mais grave
som('Disparo', { modelo: 'tiro_dragao', quando: ['tiro'] });
som('Rugido', { modelo: 'dragao', volume: 0.24, eco: 0.4, tamanho: 0.95, furia: 1, segundos: 2, variacoes: 1, quando: ['acorda'] });
som('Respiração do dragão', { modelo: 'sombrio', volume: 0.06 });
// a cada tiro a luz corre por dentro das pedras
efeito('Cristais acendem', { quando: ['tiro'], segundos: 0.3, camadas: [
  { tipo: 'skin', nome: 'Luz por dentro', padrao: 'dentro', onde: 'tudo', pecas: PEDRAS, cor: '#7a28ff', cor2: '#8ae8ff', brilho: 1.3, escala: 0.014, largura: 0.55, velocidade: 0.25, fundura: 0.012, curva: 'clarao', varia: 1, dura: 0.22 },
] });
// o carregador encaixa: as pedras dele acendem e uma onda corre até a cabeça do dragão
efeito('Carregador acende a arma', { quando: ['carregador_trava'], segundos: 0.8, camadas: [
  { tipo: 'skin', nome: 'Onda nas pedras', padrao: 'varredura', onde: 'tudo', pecas: PEDRAS, cor: '#8a34ff', cor2: '#9af0ff', brilho: 1.4, escala: 1.1, largura: 0.12, velocidade: 1.7, curva: 'constante', varia: 0, dura: 0.6 },
  { tipo: 'luz', nome: 'Clarão', cor: '#7a48ff', brilho: 0.12, raio: 0.05, curva: 'clarao', dura: 0.3, em: [0, -0.03, 0] },
], peca: 'Cristais do carregador' });
som('Pente energiza', { modelo: 'cristal_pulso', volume: 0.35, quando: ['carregador_trava'] });
som('Gatilho sem munição', { modelo: 'seco', quando: ['seco'] });
som('Pente no chão', { fonte: 'impacto', material: 'metal', tipo: 'batida', tamanho: 18, forca: 0.5, grave: 0.7, variacoes: 3, quando: ['carregador_cai'] });
