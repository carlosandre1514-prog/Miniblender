// AK "Dragão de Cristal": cristal roxo aceso, placas de osso e espinhos sobre uma AK de pedra negra, feita a partir da ficha enviada pelo usuário.
// 880 mm de comprimento, 70 mm de largura. Milímetros, x = 0 na frente da caixa.
const g = gun('AK Dragão de Cristal', { finish: 'Oxidado', stock: 'Preto', wear: 0 });
/* ---------- controles e materiais ---------- */
const brilho = param('brilho', 1, { min: 0, max: 3, label: 'Brilho dos cristais' });
const corC = param('cor', '#8a1cff', { label: 'Cor do cristal' });
const RGB = [1, 3, 5].map((i) => Math.pow(parseInt(corC.slice(i, i + 2), 16) / 255, 2.2)), v3 = (k, p = 0) => `vec3(${RGB.map((c) => (c * k + p).toFixed(4)).join(',')})`;
// cristal: miolo aceso, cada faceta num tom, e as quinas desenhadas em luz. lr e le são as distâncias (mm) até a aresta e até a borda da lâmina
const cristal = mat({ color: corC, rough: 0.1, metal: 0 }).glsl(`
  float lr=abs(attr('lr')), le=attr('le'), fim=attr('fim'), id=attr('id'), fc=hash(floor(N*9.0+0.5)+id*31.0), n=fbm(P*48.0+id*9.0,4), v=ridge(warp(P*vec3(70.0,95.0,70.0)+id*5.0,0.5,1.7),4);
  float dentro=smoothstep(0.0,7.5,le)*(1.0-0.55*smoothstep(0.55,1.0,fim)), miolo=sat(dentro*(0.45+0.75*fc)+0.3*n), veio=smoothstep(0.8,0.97,v)*dentro;
  float aresta=1.0-smoothstep(0.12,0.5,lr), borda=1.0-smoothstep(0.1,0.42,le), quina=smoothstep(0.55,0.85,EDGE);
  vec3 fundo=${v3(0.1)}, viva=mix(${v3(1)},vec3(0.72,0.035,0.95),0.5), clara=vec3(0.86,0.56,1.0);
  s.color=mix(${v3(0.35)},viva*0.8,miolo)+clara*(0.45*aresta+0.3*borda+0.22*quina+0.18*veio);
  s.emit=(mix(fundo,viva,miolo*miolo)*(0.75+0.7*fc)+clara*(0.85*aresta+0.5*borda+0.35*quina)+vec3(0.8,0.2,1.0)*0.55*veio)*$b;
  s.rough=0.07+0.13*fc; s.metal=0.0; s.height+=0.00004*n;`, { b: 0.62 * brilho }, { label: 'Cristal aceso' }).phys({ clearcoat: 1, clearcoatRoughness: 0.06 }).name('Cristal');
const gema = mat({ color: '#d040ff', rough: 0.15, metal: 0 }).glsl(`s.emit=mix(${v3(1.5)},vec3(1.3,0.12,1.35),0.65)*$b;`, { b: 1.6 * brilho }, { label: 'Gema' }).phys({ clearcoat: 1 }).name('Gema');
const osso = mat({ color: '#d9c3a2', rough: 0.45, metal: 0 }).glsl(`
  float lr=abs(attr('lr')), le=attr('le'), id=attr('id'), a=fbm(P*80.0,5), f=ridge(P*vec3(45.0,230.0,120.0)+id*7.0,4), k=smoothstep(0.76,0.97,f)*smoothstep(0.5,3.0,lr);
  float aresta=1.0-smoothstep(0.15,0.8,lr), fundo=smoothstep(1.2,6.0,lr)*(1.0-smoothstep(0.0,1.6,le)*0.35);
  s.color*=0.92+0.16*a; s.color=mix(s.color,s.color*vec3(0.72,0.58,0.45),0.55*fundo); s.color=mix(s.color,vec3(0.2,0.11,0.06),0.5*k); s.color=mix(s.color,vec3(0.95,0.86,0.71),0.75*aresta);
  s.height-=0.0001*k; s.rough=sat(0.4+0.18*a-0.08*aresta+0.2*k);`, {}, { label: 'Osso' })
  .layer('cavitycolor', { color: '#33200f', amount: 0.85 }).layer('edgewear', { color: '#fff2da', amount: 0.42, metal: 0, rough: 0.32 }).phys({ clearcoat: 0.25, clearcoatRoughness: 0.35 }).name('Osso');
// pedra das escamas: basalto com lascas; a quina de cada laje é mais clara
const pedraE = mat({ color: '#1e1b24', rough: 0.5, metal: 0.25 }).glsl(`
  float id=attr('id'), a=fbm(P*70.0+id*13.0,5), l=ridge(P*vec3(120.0,260.0,160.0)+id*9.0,4), r=smoothstep(0.88,0.98,ridge(warp(P*60.0+id*3.0,0.5,1.5),3));
  s.color*=(0.6+0.85*id)*(0.85+0.45*a); s.color=mix(s.color,s.color*vec3(0.85,0.75,1.25),0.6); s.rough=sat(0.38+0.22*a+0.12*id); s.height+=0.00016*l+0.00008*a; s.height-=0.0003*r; s.color*=1.0-0.6*r;`, {}, { label: 'Basalto' })
  .layer('cavitycolor', { color: '#030206', amount: 0.6 }).layer('edgewear', { color: '#8a8398', amount: 0.5, metal: 0.3, rough: 0.35 }).name('Escamas de pedra');
// por baixo das escamas: pedra escura com brasa roxa, que aparece pelas frestas
const brasa = mat({ color: '#0c0912', rough: 0.55, metal: 0.2 }).glsl(`float a=fbm(P*24.0+4.0,4), m=smoothstep(-0.1,0.45,a), n=ridge(P*150.0,3); s.color=mix(s.color,${v3(0.55)},0.7*m); s.emit+=mix(${v3(0.9)},vec3(0.75,0.04,0.95),0.45)*m*(0.4+0.8*n)*$b; s.height+=0.00012*n;`, { b: 1.1 * brilho }, { label: 'Brasa' }).name('Brasa');
const placas = brasa, preto = mat({ color: '#141218', rough: 0.34, metal: 0.85 }).glsl(`float a=fbm(P*110.0,4); s.rough=sat(s.rough+0.12*a);
  float r=ridge(P*vec3(38.0,95.0,95.0)+1.7,3), m=smoothstep(0.52,0.72,0.5+0.5*fbm(P*22.0+2.2,3)), f=smoothstep(0.9,0.96,r)*m; s.emit+=mix(${v3(1.2)},vec3(1.0,0.05,1.1),0.4)*f*$b; s.color=mix(s.color,${v3(0.6)},f); s.height-=0.00025*f;`, { b: 0.9 * brilho }, { label: 'Metal com fendas' })
  .layer('cavitycolor', { color: '#020104', amount: 0.5 }).layer('edgewear', { color: '#827b8f', amount: 0.4, metal: 1, rough: 0.28 }).name('Metal negro');
const PEDRA = ['Tampa', 'Guarda-mão', 'Telha', 'Punho'], PRETO = ['Caixa', 'Botão da mola', 'Vareta', 'Trava do tubo de gases', 'Alça de mira', 'Cursor da alça', 'Massa de mira', 'Transportador do ferrolho', 'Anel do guarda-mão', 'Cano', 'Freio de boca', 'Bloco da massa', 'Bloco de gases', 'Tubo de gases', 'Bloco da alça', 'Seletor', 'Eixo do seletor', 'Guarda-mato', 'Retém do carregador', 'Munhão', 'Rebites', 'Pino do guarda-mão'];
const gatilho = mat({ color: '#2a1140', rough: 0.25, metal: 0.4 }).glsl(`s.emit=mix(${v3(0.8)},vec3(0.7,0.03,0.9),0.4)*(0.25+0.75*smoothstep(0.2,0.9,CAV+0.4*fbm(P*90.0,3)))*$b;`, { b: 0.8 * brilho }, { label: 'Gatilho aceso' }).name('Gatilho');
const BASE = {}, posta = g.part.bind(g);
g.part = (n, m, k, o) => { BASE[n] = Array.isArray(m) ? join(m) : m; return posta(n, BASE[n], n === 'Caixa' ? g.hollow(preto, -258, -19, -28, 14, 14.9) : PEDRA.includes(n) ? placas : n === 'Gatilho' ? gatilho : PRETO.includes(n) ? preto : k, o); };
const aco = g.steel(), escuro = g.steel('#6d6f70', 0.36), S = (m, res = 0.7) => g.sculpt(m, res), aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa em chapa estampada de 1,5 mm ---------- */
const perfil = [[-268, -38.5], [8, -27], [8, 12], [-268, 12]];
let caixa = g.plate(perfil, 32, { b: 3, seg: 5 }).intersect(g.box(-260, 0, -45, 4, 40))
  .subtract(g.box(-270, -64, 2, 9, 40), g.box(-256, -21, -14, 9, 29), g.box(-107, -44, -45, -10, 26.6, { r: 1 }), g.box(-187, -138, -45, -30, 17, { r: 3 }),
    // a caixa é de chapa: por dentro do poço do carregador só sobra a beirada
    g.box(-112, -40, -26.5, -10, 29, { r: 1 }));
// rebaixo da guia do carregador, nas duas laterais
const pilula = (w, h) => rect(w, h, h / 2 - 0.05).move(-80.8, -21.5);
caixa = caixa.subtract(g.both((s) => extrudeShape(pilula(23, 9), 2.6, { bevel: 1.2, bevelSegments: 4 }).move(0, 0, 16.1 * s)))
  // o mesmo repuxo aparece por dentro e guia o carregador
  .union(g.both((s) => extrudeShape(pilula(22, 8), 1.6, { bevel: 0.7, bevelSegments: 3 }).move(0, 0, 14.1 * s)));
let mCaixa = g.spots(g.metal(), [
  [-142, -12.5, 2.9, 1], [-135.7, -23.2, 2.8, 1], [-176.5, -29.7, 3, 1], [-90.2, -9.6, 3, 1], [-76.5, -8.6, 3, 1], [-159, -11.5, 2.6, -1], [-147.4, -11.5, 2.6, -1], [-134, -11.5, 2.6, -1],
  [-118.3, -11.5, 2.6, -1], [-88.2, -12.4, 2.6, -1], [-78.5, -11.5, 2.6, -1], [-175.4, -34, 3, -1, 1], [-136.7, -26.1, 3, -1, 1], [-121.9, -29, 3, -1, 1]]);
g.part('Caixa', caixa.bevel({ width: 0.35, segments: 2, angle: 50 }), g.hollow(mCaixa, -258, -19, -28, 14, 14.9));
// munhão dianteiro, à vista entre a chapa e o bloco da alça
g.part('Munhão', [
  g.plate([[-20, -20], [-0.5, -20], [-0.5, 15.2], [-18.5, 20], [-20, 20]], 28.6, { b: 0.8 }).subtract(g.turn([[-21, 8.6], [-15, 8.6], [-14, 5.6], [-6, 5.6]])),
  g.box(-64, -18, -6, 8, 6, { r: 0.6, z: -12.6 }),
], g.metal());
const reb = [[-12, -3.6], [-29, -3.6], [-60.4, -21.7], [-244.8, -4.9], [-219.3, -17.7]];
g.part('Rebites', [g.both((s) => join(reb.map(([x, y]) => g.rivet(x, y, 16 * s, 3.4, 2)))), g.rivet(-118.3, -17, 16, 3.5, 2), g.rivet(-119.3, -18.8, -16, 3.3, 1.9)], g.metal(undefined, g.wear * 0.35));

/* ---------- tampa da caixa, em dois andares ---------- */
const meia = [[15.8, 1.6], [15.8, 16.8], [15.3, 18.4], [13.9, 20.2], [13.3, 21.6], [12.9, 24.2], [12, 26.8], [10.4, 29.3], [8, 31.4], [5, 32.8], [2, 33.5]];
const sec = shape([...meia, ...meia.slice().reverse().map(([z, y]) => [-z, y])]);
// casca de uma vez só: seção densa, traseira inclinada em dois degraus e três pares de sulcos atravessados no teto
const denso = shape(sec.outer).resample(110).outer.map(([z, y]) => [z, Math.max(1.6, y)]), nS = denso.length;
const tras = (y) => (y < 8.5 ? -255 : y < 20.2 ? lerp(-255, -243.8, (y - 8.5) / 11.7) : y < 21.6 ? lerp(-243.8, -240.8, (y - 20.2) / 1.4) : lerp(-240.8, -229, (y - 21.6) / 11.9));
const sulcos = [-194, -180, -125, -110, -54.6, -39.9], RX = [];
for (let x = -229; x < -20.7; ) { RX.push(x); x += sulcos.some((s) => Math.abs(x + 0.6 - s) < 4.8) ? 0.8 : 3.2; } RX.push(-20.6);
const fundo = (x, y) => 0.95 * smoothstep(26.6, 30, y) * sulcos.reduce((k, s) => Math.max(k, Math.abs(x - s) < 3.8 ? 0.5 + 0.5 * Math.cos(((x - s) / 3.8) * PI) : 0), 0);
const nor = denso.map((_, i) => { const a = denso[(i + nS - 1) % nS], b = denso[(i + 1) % nS], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
const aba = [[2.2, 0], [1.45, 0.15], [0.75, 0.55], [0.25, 1.25], [0, 2.2]], nV = aba.length + RX.length - 2;
const pTampa = (i, j) => {
  const [z, y] = denso[i % nS], [nz, ny] = nor[i % nS], t = tras(y);
  if (j < aba.length) { const [e, d] = aba[j], k = y < 1.8 ? 0 : 1; return [t + d, y - ny * e * k, z - nz * e]; }
  const f = (RX[j - aba.length + 1] + 229) / 208.4, x = lerp(t + 2.2, -20.6, Math.max(0.001, f)), e = fundo(x, y);
  return [x, y - ny * e, z - nz * e];
};
let tampa = join([gridSurface(nS, nV, pTampa, { wrapU: true }), ...[0, nV].map((j) => { const P = denso.map((_, i) => pTampa(i, j)), L = P.map((_, i) => i); return mesh(P, [j ? L : L.reverse()]); })]).weld(1e-4).triangulate().fixNormals();
const dentro = shape(sec.offset(-2.2).outer);
tampa = tampa.subtract(g.bar(dentro.union(rect(27, 8)), -226, -10));
// janela de ejeção e recorte do seletor, só do lado direito
tampa = tampa.subtract(
  g.plate([[-103, -3], [-10, -3], [-10, 25.2], [-90, 25.2], [-94.5, 23.9], [-98.6, 20], [-102, 15], [-103, 11.5]], 20, { b: 0, z: 14 }),
  g.plate([[-181.5, -3], [-90, -3], [-90, 11.5], [-171, 11.5], [-181.5, 1.6]], 12, { b: 0, z: 18 }));
tampa = tampa.union(g.bead([[-239, 7], [-182.5, 7]], 15.75, { w: 4.5, h: 1 }), g.bead([[-241, 6.4], [-78.5, 6.4]], -15.75, { w: 4.2, h: 1 }));
g.part('Tampa', tampa, g.metal(undefined, g.wear * 0.3));
g.part('Botão da mola', [g.box(-254, -243, 12.7, 19.6, 9, { r: 1.6 }), g.box(-254.6, -250, 14.4, 17.9, 6, { r: 0.8 })], aco);

/* ---------- transportador do ferrolho ---------- */
g.part('Transportador do ferrolho', [
  g.turn([[-128, 9.6], [-127, 10.6], [-22, 10.6], [-21, 9.6]], { y: 21, seg: 56 }), g.turn([[-23, 5.2], [104, 5.2], [106, 8.3], [118, 8.3]], { y: 23.5, seg: 36 }),
  g.plate([[-128, -4], [-65, -4], [-65, 14], [-128, 14]], 26, { b: 0.8 }),
  g.plate([[-66, -1], [-21, -1], [-21, 13], [-66, 13]], 23, { b: 0.8 }),
  loft([{ p: [-26, 12, 7], w: 12, d: 18, n: 4 }, { p: [-26, 12, 15], w: 10.5, d: 15, n: 3 }, { p: [-26, 12.4, 21], w: 9.4, d: 10.5 }, { p: [-26, 13.4, 28], w: 9, d: 9.6 }, { p: [-26.4, 15.2, 34], w: 9.4, d: 11 }, { p: [-26.8, 17, 37.4], w: 9, d: 12 }, { p: [-26.9, 17.7, 39.2], w: 8, d: 10.8 }, { p: [-27, 18, 40.2], w: 5.6, d: 7.8 }, { p: [-27, 18.1, 40.5], w: 2, d: 3 }], { segments: 28, steps: 5 }),
], escuro);

g.part('Ferrolho', [g.turn([[-96, 5.4], [-52, 5.6], [-51, 8], [-24, 8], [-23, 7.2]], { seg: 40, bore: 1.4 }), g.box(-46, -36, -2, 9.4, 15, { r: 1 }), g.box(-46, -30, -9, 2, 7, { r: 0.8 })], escuro);

/* ---------- seletor de tiro, em "segurança" ---------- */
const sel = g.plate([[-197.5, -21.7], [-201.6, -21], [-205.6, -18], [-207.6, -13.4], [-207.2, -8.4], [-204.6, -4], [-201, -0.6], [-198, 0.4], [-180.5, 0.4], [-170, 10.4], [-113, 10.4], [-110.6, 9.4], [-97.5, 9.4], [-95, 7], [-95, 1.4], [-112, -2.2]], 1.6, { r: 3, b: 0.5, z: 17.4 });
g.part('Seletor', [
  sel, g.bead([[-193, -17.4], [-131, -3.6]], 18.1, { w: 3.4, h: 1, flat: 0.2 }), g.rivet(-126, -0.6, 18.1, 2.6, 1.1),
  // lábio da borda de baixo, dobrado para fora para o polegar
  extrudeShape(shape([[0, -16.7], [0, -17.6], [9, -19], [22, -22.4], [32, -23.6], [35, -22.6], [35.6, -16.7]]).round(1.2), 1.5, { axis: 'y', bevel: 0.5, bevelSegments: 2 }).move(0, -0.4, 0).rotate(0, 0, 12).move(-129.4, -5.8, 0),
  // cabeça do eixo: anel e botão
  g.turn([[0, 6.6], [1, 6.6], [1.5, 6.1], [1.6, 4.6], [1.1, 4.3], [1.3, 4], [2.4, 3.6], [3.1, 2.4], [3.4, 0.3]], { seg: 48 }).rotate(0, -90, 0).move(-197.6, -11.8, 17.9),
], g.metal());
g.part('Eixo do seletor', g.pin(-199.4, -13.6, 4.2, 33.4, { b: 0.5 }), g.metal());

/* ---------- cano, freio de boca e vareta ---------- */
g.part('Cano', g.barrel([[-2, 12], [40, 12], [44, 8], [157, 7.8], [240, 7.7], [260, 7], [370, 6.9]], 7.62), g.metal());
const corte = extrudeShape(shape([[374.5, 20], [374.5, -2.6], [392, -8.4], [392, 20]]), 40).rotate(50, 0, 0);
g.part('Freio de boca', g.turn([[358.8, 7.6], [359.2, 8], [361.2, 8], [361.6, 7.4], [362.4, 7.4], [362.9, 8.4], [388.4, 8.4], [389, 7.9]], { bore: 5.7, seg: 72 })
  .subtract(corte, ...[0, 90, 180, 270].map((a) => g.box(358, 361.4, 6.6, 10, 2.6).rotate(a + 20, 0, 0))).bevel({ width: 0.35, segments: 2, angle: 40 }), g.metal(undefined, g.wear * 0.3));
g.part('Vareta', [g.turn([[150, 2], [348, 2], [349, 2.7], [354.5, 2.7], [355.2, 2]], { seg: 24 }).subtract(g.box(352.6, 356, -0.5, 0.5, 8)).rotate(0, 0, 0.7).move(0, -18.6, 0)], aco);

/* ---------- blocos forjados: alça, gases e massa ---------- */
const bAlca = g.plate([[-20.5, -11], [43, -11], [43, 43.5], [40.5, 46], [33.5, 46], [30, 43], [11, 43.3], [6, 41.4], [0, 39.8], [-15, 37.4], [-20.5, 35.4]], 21, { r: 0.8, b: 1.5, seg: 3 })
  .subtract(g.box(-22, 33, 36.4, 50, 14.4), g.box(-21, -17, 34, 40, 30));
g.part('Bloco da alça', bAlca, g.metal());
g.part('Trava do tubo de gases', [
  g.turn([[0, 6], [2.2, 6], [3, 5.2]], { seg: 36 }).rotate(0, -90, 0).move(36, 38.5, 10.4),
  g.plate([[36, 44], [31, 42], [14, 30.5], [12.4, 27], [15, 23.6], [19, 24.4], [40, 34.6], [41, 40]], 2, { r: 1.6, b: 0.5, z: 11.7 }),
  g.box(12.4, 16, 22.8, 30.4, 5, { r: 1, z: 13.6 }), g.turn([[0, 4.3], [1.6, 4.3], [2, 3.8]], { seg: 32, bore: 2.4 }).rotate(0, 90, 0).move(33.7, 37.5, -10.2), g.rivet(33.7, 37.5, -11, 2.3, 0.6),
], g.metal());
// régua da alça com as graduações de 100 a 1000 m, cursor e entalhe
let regua = g.plate([[-26.5, 41.6], [10, 41.6], [20, 41], [27, 41], [27, 46.4], [12, 45.4], [8, 43.9], [-26.5, 43.9]], 12.6, { r: 0.6, b: 0.4 });
regua = regua.subtract(...Array.from({ length: 10 }, (_, i) => g.both((s) => g.box(-16.5 + i * 2.6, -15.4 + i * 2.6, 40, 46, 1.6, { z: 6.4 * s }))));
let mRegua = g.metal();
g.part('Alça de mira', [regua, g.box(-29.4, -25.8, 37, 48.3, 13.4, { r: 0.8 }).subtract(g.box(-31, -24, 46.2, 50, 1.9)), g.pin(23, 41.8, 1.8, 21.6, { b: 0.3 })], mRegua);
g.part('Cursor da alça', [g.box(-23.6, -17.4, 40.4, 45.4, 15.4, { r: 1 }), g.both((s) => g.turn([[0, 3.8], [3, 3.8], [3.5, 3.2]], { seg: 32 }).rotate(0, -90 * s, 0).move(-20.5, 43, 7.4 * s))], g.knurl(g.metal(), -30, -10, 4, { y: 43, pitch: 0.9 }));
let tubo = g.turn([[42, 9.2], [46, 9.2], [46.2, 9.9], [51, 9.9], [51.2, 9.2], [149.6, 9.2], [150, 10.2], [155.6, 10.2], [156, 9.6], [208, 9.6], [209.5, 9.6], [209.7, 10], [211.9, 10], [212, 9.4], [216, 9.4]], { y: 23.5, seg: 72 });
tubo = tubo.subtract(...[15, 75, 135, 195, 255, 315].map((a) => { const r = a * DEG, k = 9.6 + 3.2; return capsuleCut(161, 205, 23.5 + Math.sin(r) * k, Math.cos(r) * k); }));
function capsuleCut(a, b, y, z) { return g.turn([[a, 0.4], [a + 0.7, 2.4], [a + 2.4, 3.8], [a + 4.4, 4.25], [b - 4.4, 4.25], [b - 2.4, 3.8], [b - 0.7, 2.4], [b, 0.4]], { y, z, seg: 28 }); }
g.part('Tubo de gases', tubo, g.metal());

const silG = shape([[212, 40], [212, 13.2], [223.5, 13.4], [228.5, 12], [232.4, 9.6], [235, 6.6], [235, -14], [262, -14], [262, 8.8], ...smooth2([[262, 8.8], [256.4, 9.6], [251.5, 11.4], [247.2, 14.2], [243.4, 17.8], [240.2, 22.2], [236, 28], [233.5, 33.4]], 5).slice(1), [233.5, 40]]);
let gas = aoX(9.6, 205, 246, 23.5).add(aoX(9.1, 235, 262, 0), 1).add(sdf.box(40, 30, 11.6, 3).move(236, 11, 0), 6).and(sdf.extrude(silG, 40), 0.7);
gas = gas.add(sdf.box(27, 7, 10.4, 1).move(248.5, -7.6, 0), 0.8).sub(sdf.box(8, 5, 20, 0.6).move(246, -11.4, 0), 0.4).add(sdf.box(10, 12.5, 8.4, 1.4).move(257, -14, 0), 0.7).sub(aoX(2.4, 230, 270, -17.2), 0.2)
  .sub([27.3, 22.2].flatMap((y) => [sdf.cylinder(1.05, 40).rotate(90, 0, 0).move(215.4, y, 0)]), 0.15);
g.part('Bloco de gases', S(gas, 0.5), g.metal());

// bloco da massa: anel, torre com janela e orelhas abertas em cima
const Y = (y) => y / 0.9636, torre = shape([[332.6, 6.8], [336.5, 32], [338.6, 42.6], [339.2, 44.2], [340.8, 45.7], [342.2, 48.1], [344.4, 48.9], [349.8, 48.8], [351.8, 47.5], [352.8, 43.5], [352.4, 39.8], [354.2, 20.2], [354.6, 6], [354.6, -4], [332.6, -4]].map(([x, y]) => [x, Y(y)])).round(1.6);
let massa = aoX(9.3, 335, 357, 0, 0.6).add(sdf.extrude(torre, 15.4, 1.1), 2.2).add(sdf.extrude(shape([[336, 0], [337, -6.4], [343, -15], [346, -16.6], [352.5, -16.6], [356, -14], [357, -9], [357, 0]]), 10, 1), 1.4);
massa = massa.sub(sdf.extrude(rect(12, 8, 2.4).move(344.2, 18), 40), 0.4).sub(sdf.box(40, 20, 8.6, 0.5).move(345, 51.6, 0), 0.3).sub(aoX(2.9, 330, 353, -18.2), 0.2)
  // degrau das orelhas: em cima elas abrem para fora
  .sub([1, -1].map((s) => sdf.box(40, 30, 6, 0.4).move(345, 27, s * 10.3)), 0.8);
g.part('Bloco da massa', S(massa, 0.45), g.spots(g.metal(), [[345.5, 33.6, 5, 1], [345.5, 33.6, 5, -1]]));
g.part('Massa de mira', [g.turn([[0, 3.1], [2.4, 3.1], [2.8, 1.35], [10.6, 1.05]], { seg: 28 }).rotate(0, 0, 90).move(345.5, 39.6, 0), g.pin(337.6, 8.4, 1.5, 17.2, { dome: true }), g.pin(349.3, 8.4, 1.5, 17.2, { dome: true }), g.turn([[352, 1.7], [357.3, 1.7], [357.8, 1.2]], { y: 10.4, seg: 20 })], aco);

/* ---------- madeira laminada ---------- */
const mais = (a, b, v) => smoothstep(a, b, v);
let gm = g.body([[0, 15, -31.5, 36, 3.4], [5, 15, -35, 37.5, 3.2], [13, 15, -36.2, 38.5, 3], [25, 14.8, -33.6, 39, 3], [38, 14.6, -28.6, 39, 3], [50, 14.4, -26.8, 39, 3], [98, 14, -25, 39, 3], [149.4, 13.5, -23.4, 38, 3.2]], { steps: 14, seg: 96 });
// almofadas para a palma nas laterais
gm = gm.warp((v) => { const k = mais(39, 47, v.x) * mais(127, 119, v.x) * mais(-20, -15, v.y) * mais(2.5, -2.5, v.y); return [v.x, v.y, v.z + Math.sign(v.z) * 4.2 * k * Math.min(1, Math.abs(v.z) / 12)]; });
const vent = (x0, x1, y, h) => g.plate([[x0, y], [x0 + 7, y - h], [x1 - 7, y - h], [x1, y], [x1, y + 9], [x0, y + 9]], 60, { r: 2.5, b: 0 });
gm = gm.subtract(vent(59, 88, 14.2, 3.6), vent(107, 139, 13.8, 3.6), g.bar(circle(12.6, 40), -5, 155), g.box(126, 132, -30, -18, 3, { r: 1 }));
g.part('Guarda-mão', gm.bevel({ width: 0.7, segments: 2, angle: 48 }), g.furniture());
g.part('Pino do guarda-mão', g.pin(140, -10, 1.8, 38.6, { b: 0.2 }), g.metal());
let telha = g.body([[51, 39.4, 8, 32.4, 2.5], [60, 39.2, 8, 33, 2.5], [130, 38.2, 8, 33, 2.5], [150, 37.6, 8, 32.4, 2.5]], { steps: 10, seg: 96, cap: [0.8, 1.6] })
  .subtract(g.box(40, 160, 0, 16.4, 60), g.bar(circle(11, 48), 40, 160, { y: 23.5 }), g.plate([[59, 14], [59, 16.6], [66, 19.2], [81, 19.2], [88, 16.6], [88, 14]], 60, { r: 1.2, b: 0 }), g.plate([[107, 14], [107, 16.6], [114, 19.2], [132, 19.2], [139, 16.6], [139, 14]], 60, { r: 1.2, b: 0 }));
g.part('Telha', telha.bevel({ width: 0.6, segments: 2, angle: 48 }), g.furniture());
// abraçadeira dianteira do guarda-mão
g.part('Anel do guarda-mão', [
  g.body([[149.6, 15.4, -23.2, 38.6, 3.4], [157.4, 15.2, -22, 37.4, 3.4]], { linear: true, seg: 72 }).bevel({ width: 1, segments: 3, angle: 50 }),
  g.turn([[157, 9.8], [167.4, 9.8], [168, 9.2]]), g.plate([[157, 0], [168, 0], [168, 11.4], [166.6, 12.6], [157, 12.6]], 12, { b: 1 }), g.pin(162.5, 9.5, 2.4, 15, { b: 0.4 }),
  g.plate([[158.6, 7], [166.4, 7], [166.8, 12], [164, 14.2], [159.6, 13.2]], 2, { r: 1.4, b: 0.5, z: 7 }),
], g.metal());

/* ---------- punho ---------- */
g.part('Punho', g.post([[-144, -240, -224, 25, 2.8], [-139.6, -250.4, -219.6, 28, 2.8], [-133, -257, -218.6, 29.4, 2.8], [-124.6, -259.2, -218.2, 30, 2.7], [-118.7, -257.8, -216.3, 30, 2.7], [-105, -253.4, -211.7, 29.6, 2.6], [-85.6, -246.4, -206, 29, 2.6], [-68, -240.5, -200.4, 28.4, 2.6], [-61.5, -239, -194.6, 28.2, 2.6], [-56.5, -239.4, -190.6, 28.4, 2.8], [-46.5, -244.2, -190.2, 30, 3.2], [-34, -247, -190, 31, 3.6]], { cap: [2.4, 0], steps: 8, seg: 80 }));

/* ---------- guarda-mato, retém e gatilho ---------- */
g.part('Guarda-mato', [
  g.strip([[-191, -36.4], [-190.4, -52], [-189.4, -61], [-185, -69.4], [-177, -72.6], [-160, -71.4], [-146, -70], [-138, -67], [-134.6, -60], [-133.4, -48], [-132.4, -34]], 2, 14.6, { smooth: 8 }),
  g.plate([[-192, -37.6], [-112, -34.2], [-112, -32.4], [-192, -35.8]], 15, { b: 0.5 }).subtract(g.box(-180, -142, -45, -20, 8.6)),
  g.plate([[-134.6, -34], [-117, -34], [-117, -62], [-120, -64.6], [-131, -64.6], [-134.6, -60]], 15, { r: 1.4, b: 0.7 }).subtract(g.box(-133, -110, -70, -38, 11.6)),
  g.pin(-124.8, -54, 2.2, 16.6, { dome: true }), ...[[-126, -35], [-186, -37.4]].map(([x, y]) => g.rivet(0, 0, 0, 2.8, 1.4).rotate(90, 0, 0).move(x, y, 0)),
], g.metal());
g.part('Retém do carregador', [g.plate([[-131, -38], [-114.4, -33], [-109.4, -33], [-109.4, -44], [-113, -47], [-119, -57], [-122.6, -66], [-124.6, -77.6], [-127.4, -78.4], [-128.4, -76], [-127.6, -62]], 11, { r: 1.4, b: 1.2, seg: 3 })], g.metal());
g.part('Gatilho', g.plate([[-162, -30], [-168.4, -36], [-171, -44], [-171.4, -51], [-169, -56], [-164, -59.8], [-160.6, -61.2], [-159.6, -62.2], [-161, -63], [-166.4, -61.6], [-172.6, -56], [-175.6, -47.6], [-177.6, -38], [-178, -30]], 7, { r: 1, b: 1.6, seg: 4 }), aco);

/* ---------- carregador de aço de 30 tiros ---------- */
const secao = shape([[-12.9, -23.4], [-12.9, 13.6], [-9.9, 16.6], [-9.9, 25], [-7.6, 27.2], [7.6, 27.2], [9.9, 25], [9.9, 16.6], [12.9, 13.6], [12.9, -23.4], [11.6, -24.8], [8.2, -25], [7.6, -27.2], [-7.6, -27.2], [-8.2, -25], [-11.6, -24.8]]);
const longo = (u0, u1, s0, s1) => ({ p: Array.from({ length: 25 }, (_, i) => [lerp(s0, s1, i / 24), lerp(u0, u1, i / 24)]), w: 5.4, h: 1 });
const c = g.mag({ x: -82.1, y: -20, len: 192.4, d: 54.4, w: 25.8, lean: 5.26, radius: 218, steps: 40, sec: secao, foot: [4.6, 0.9] });
const m1 = g.round(-103.5, -14.6, -3.4, { r: 5.6, len: 38.7, bullet: 3.95 }), m2 = g.round(-103, -22.4, 4, { r: 5.6, len: 38.7, bullet: 3.95 });
g.part('Estojos no carregador', [m1.shell, m2.shell], g.metal('Verde', 0.1));
g.part('Balas no carregador', [m1.bullet, m2.bullet], g.copper());
g.part('Cápsula', g.round(-14, 0, 0, { r: 5.6, len: 38.7, bullet: 3.95 }).shell, g.metal('Verde', 0.1));

/* ---------- a pele ---------- */
// a ficha desenha a caixa mais alta que a AK de verdade: M leva um ponto do desenho para a arma
const M = (x, y) => { const a = y > 62 ? 33 + (y - 62) * 0.36 : -38 + (y + 18) * 0.888, b = y * 0.86 - 2; return lerp(a, b, smoothstep(60, 215, x)); };
const semente = rng(7), junta = (...n) => bvhOf(join(n.map((k) => BASE[k])).triangulate());
const corpo = junta('Caixa', 'Tampa', 'Guarda-mão', 'Telha', 'Bloco da alça', 'Munhão', 'Punho', 'Anel do guarda-mão', 'Cano', 'Tubo de gases', 'Bloco de gases');
// altura da lateral em cada ponto, alargada e alisada, para as lâminas se apoiarem sem afundar
const PS = 3, GX = -270, GY = -150, NX = 200, NY = 70, chao = {};
for (const s of [1, -1]) {
  let A = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const h = corpo.raycast([GX + i * PS, GY + j * PS, 70 * s], [0, 0, -s], 70); A[i + j * NX] = h ? Math.max(0, h.p[2] * s) : 0; }
  const passa = (r, op) => { const B = new Float32Array(A.length); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let t = 0, w = 0, m = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NY) continue; const k = A[p + q * NX]; m = Math.max(m, k); t += k; w++; } B[i + j * NX] = op ? m : t / w; } A = B; };
  passa(2, true); passa(2, false);
  chao[s] = (x, y) => { const u = clamp((x - GX) / PS, 0, NX - 1.01), v = clamp((y - GY) / PS, 0, NY - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = i + j * NX; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + NX] * (1 - a) + A[k + NX + 1] * a) * b; };
}
/**
 * lâmina com aresta no meio: estações [x, y, meia largura, altura da aresta, quanto se solta da arma]. z(x, y) é o chão.
 * osso: flancos cavados e curva lisa (suave). cristal: facetas (faceta). Guarda a distância até a aresta (lr) e até a borda (le), que o material usa para acender as quinas.
 */
const lamina = (L, { z = () => 0, tras = 2.5, suave = 0, gume = 0.8, faceta = false, crista = 0, real = false } = {}) => {
  let Q = L.map(([x, y, w, h, d]) => [x, real ? y : M(x, y), Math.max(w, 0.3), h ?? w * 0.62, d ?? 0]);
  if (suave) Q = Array.from({ length: (Q.length - 1) * suave + 1 }, (_, k) => { const i = Math.min(Math.floor(k / suave), Q.length - 2), t = k / suave - i, p = (d) => Q[clamp(i + d, 0, Q.length - 1)]; return [0, 1, 2, 3, 4].map((c) => { const a = p(-1)[c], b = p(0)[c], e = p(1)[c], f = p(2)[c], v = b + 0.5 * t * (e - a + t * (2 * a - 5 * b + 4 * e - f + t * (3 * (b - e) + f - a))); return c === 2 ? Math.max(0.3, v) : c === 3 ? Math.max(0.25, v) : v; }); });
  const P = [], F = [], R = [], B = [], A = [], n = Q.length, id = semente.next();
  Q.forEach(([x, y, w, h, d], i) => {
    const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, c = z(x, y) + d, e = Math.min(gume, w * 0.5), j = () => (faceta ? semente.range(-1, 1) : 0);
    const t = clamp(crista + j() * 0.16, -0.7, 0.7) * w, borda = (k) => { const X = x + nx * w * k, Y = y + ny * w * k; return [X, Y, clamp(z(X, Y) + d, c - 7, c + 3)]; }, meio = (k) => { const u = lerp(t, w * k, 0.52 + j() * 0.16), q = borda(k); return [x + nx * u, y + ny * u, lerp(c, q[2], 0.5) + e + h * (faceta ? 0.66 + j() * 0.2 : 0.37), u]; };
    const E1 = borda(1), E2 = borda(-1), M1 = meio(1), M2 = meio(-1);
    P.push([E1[0], E1[1], E1[2] + e], M1.slice(0, 3), [x + nx * t, y + ny * t, c + e + h], M2.slice(0, 3), [E2[0], E2[1], E2[2] + e], [E2[0], E2[1], E2[2] - e], [x + nx * t, y + ny * t, c - e - Math.min(tras, h)], [E1[0], E1[1], E1[2] - e]);
    R.push(w - t, M1[3] - t, 0, M2[3] - t, -w - t, -w - t, 99, w - t); B.push(0, w - M1[3], w, w + M2[3], 0, 0, 0, 0); for (let k = 0; k < 8; k++) A.push(i / (n - 1));
    if (i) for (let k = 0; k < 8; k++) { const o = 8 * (i - 1), q = (k + 1) % 8, a0 = o + k, a1 = o + q, b0 = a0 + 8, b1 = a1 + 8; (k + i) % 2 ? F.push([a0, a1, b1], [a0, b1, b0]) : F.push([a0, a1, b0], [a1, b1, b0]); }
  });
  F.push([7, 6, 5, 4, 3, 2, 1, 0], [0, 1, 2, 3, 4, 5, 6, 7].map((k) => 8 * (n - 1) + k));
  return mesh(P, F).attr('lr', 1, (v) => R[v.i]).attr('le', 1, (v) => B[v.i]).attr('fim', 1, (v) => A[v.i]).attr('id', 1, () => id).triangulate().fixNormals().shade(faceta ? 9 : 30);
};
const vira = (m, s) => (s > 0 ? m : m.scale(1, 1, -1).fixNormals()), par = (f) => [1, -1].flatMap((s) => f(s).map((m) => vira(m, s)));
const placa = (L, t, b) => g.plate(L.map(([x, y]) => [x, M(x, y)]), t, { b, seg: 1 });
/** as escamas de pedra: cada uma é uma laje de seis lados, chanfrada e com a ponta de trás levantada. Lista de [ponto, normal, rumo, comprimento, largura, altura] */
const escamas = (L) => {
  const P = [], F = [], I = [], forma = [[-0.56, -0.3], [-0.6, 0.26], [-0.1, 0.56], [0.36, 0.42], [0.62, -0.06], [0.2, -0.56]];
  for (const [p, n0, t0, c, l, h] of L) {
    const n = V.norm(n0), b = V.norm(V.cross(n, t0)), t = V.cross(b, n), o = P.length, id = semente.next(), esp = semente.next() < 0.5 ? -1 : 1, G = forma.map(([u, v]) => [u + semente.range(-0.07, 0.07), v * esp + semente.range(-0.07, 0.07)]);
    if (esp < 0) G.reverse();
    const pt = (u, v, k) => [0, 1, 2].map((q) => p[q] + t[q] * u * c + b[q] * v * l + n[q] * k);
    for (const [u, v] of G) P.push(pt(u, v, -2.2)); for (const [u, v] of G) P.push(pt(u, v, 0.25 + h * 0.25 * (u + 0.6)));
    const cu = semente.range(-0.12, 0.12), cv = semente.range(-0.1, 0.1); for (const [u, v] of G) P.push(pt(cu + (u - cu) * 0.72, cv + (v - cv) * 0.68, h * (0.75 + 0.55 * u))); P.push(pt(cu, cv, h * 0.98));
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; F.push([o + i, o + j, o + 6 + j, o + 6 + i], [o + 6 + i, o + 6 + j, o + 12 + j, o + 12 + i], [o + 12 + i, o + 12 + j, o + 18]); }
    F.push([5, 4, 3, 2, 1, 0].map((i) => o + i)); for (let i = 0; i < 19; i++) I.push(id);
  }
  return mesh(P, F).attr('id', 1, (v) => I[v.i]).triangulate().fixNormals().shade(14);
};
const dentroDe = (G, x, y) => { let c = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) { const [a, b] = G[i], [d, e] = G[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
/** fileiras em volta de um corpo comprido: raios do lado de fora até o eixo */
const emVolta = (alvo, x0, x1, passo, eixo, giros, fica, L = 17, W = 12.5, H = 2.4) => { const S = []; giros.forEach((a, r) => { for (let x = x0 + (r % 2) * passo * 0.5, k = 0; x > x1; x -= passo, k++) { const f = (a + semente.range(-3, 3)) * DEG, X = x + semente.range(-1.5, 1.5), d = [0, Math.cos(f), Math.sin(f)], h = alvo.raycast([X, eixo + 70 * d[1], 70 * d[2]], [0, -d[1], -d[2]], 70); if (!h || !fica(h.p[0], h.p[1], h.p[2])) continue; S.push([h.p, V.add(V.mul(h.n, V.dot(h.n, d) > 0 ? 0.6 : -0.6), V.mul(d, 0.4)), [-1, semente.range(-0.12, 0.12), 0], L * semente.range(0.9, 1.12), W * semente.range(0.9, 1.12), H * semente.range(0.8, 1.3)]); } }); return S; };
/** fileiras numa lateral reta, dentro de um contorno; rumo(x, y) diz para onde elas apontam */
const naLateral = (G, z, rumo, L, W, H, s) => { const S = [], xs = G.map((p) => p[0]), ys = G.map((p) => p[1]); for (let y = Math.min(...ys), r = 0; y < Math.max(...ys); y += W * 0.8, r++) for (let x = Math.min(...xs) + (r % 2) * L * 0.36; x < Math.max(...xs); x += L * 0.72) { const X = x + semente.range(-1.5, 1.5), Y = y + semente.range(-1.2, 1.2); if (!dentroDe(G, X, Y)) continue; const d = rumo(X, Y); S.push([[X, Y, z(X, Y) * s], [0, 0, s], [d[0], d[1], 0], L * semente.range(0.9, 1.15), W * semente.range(0.9, 1.15), H * semente.range(0.8, 1.3)]); } return S; };

/* ---------- coronha triangular ---------- */
const contorno = [[-256, 33], [-290, 27], [-330, 18], [-370, 8], [-420, 2], [-458, 6], [-489, 18], [-481, -30], [-474, -90], [-467, -146], [-450, -134], [-437, -116], [-424, -119], [-420, -100], [-402, -76], [-380, -61], [-345, -49], [-325, -37], [-300, -30], [-272, -32], [-256, -20]];
g.part('Coronha', [placa(contorno, 25, 4), g.plate([[-262, -36], [-250, -36], [-250, 2], [-262, 2]], 25, { b: 1 })], brasa);
const faixaS = [[-492, 23], [-481, 9], [-471, -40], [-462, -92], [-459, -138], [-468, -151], [-476, -90], [-483, -30]];
g.part('Soleira', [placa(faixaS, 29, 3), ...[[18, -28], [-30, -62], [-64, -96], [-98, -136]].map(([a, b]) => { const e = (y) => -489 + (18 - y) * 0.135; return placa([[e(a) - 3.4, a], [e(a) + 4, a], [e(b) + 4, b], [e(b) - 3.4, b]], 20, 2); })], preto);

/* ---------- placas de osso ---------- */
const zS = () => 12;
const ossoCoronha = [
  [[-306, -12, 0.3, 1.5, 3], [-324, -9, 5, 4, 1], [-346, -9, 8.5, 7], [-376, -15, 9.5, 8.5], [-408, -25, 11.5, 10], [-432, -45, 12, 10.5], [-447, -72, 11.5, 10], [-447, -100, 8, 7.5], [-453, -128, 6, 5.5], [-468, -152, 0.3, 1]],
  [[-346, -9, 8, 7], [-345, 1, 4, 5, 1], [-339, 13, 0.3, 1, 5]], [[-408, -25, 10, 10], [-406, -13, 4.5, 6, 1], [-398, -4, 0.3, 1, 4]], [[-376, -15, 8, 8.5], [-384, -28, 3.5, 5], [-383, -41, 0.3, 1, 2]], [[-447, -72, 10, 10], [-457, -73, 5, 6], [-467, -70, 0.3, 1, 3]],
  [[-420, -42, 6, 3], [-434, -62, 7, 5], [-438, -88, 7.5, 6.5], [-434, -107, 5.5, 5], [-420, -124, 0.3, 1, 2]],
  [[-493, 24, 0.3, 1.5, 2], [-476, 6, 6, 6], [-455, -15, 10, 9.5], [-446, -36, 8, 7.5], [-453, -66, 0.3, 1, 1]], [[-455, -15, 9, 9.5], [-434, -14, 5, 6], [-409, -17, 0.3, 1, 3]],
];
g.part('Osso da coronha', par(() => ossoCoronha.map((L) => lamina(L, { z: zS, suave: 5, tras: 1 }))), osso);
// visto de cima, um elmo de osso fecha a ponta de trás
const topo = (m) => m.rotate(-90, 0, 0), deCima = (L, alto, cai, o = {}) => topo(lamina(L, { real: true, tras: 4, z: (x, u) => alto(x) - u * u * cai, ...o }));
const topoCor = (x) => { let y = -99; for (let i = 1; i < 7; i++) { const [a, b] = contorno[i - 1], [c, d] = contorno[i]; if (x <= a && x >= c) y = lerp(b, d, (x - a) / (c - a)); } return M(x, y > -99 ? y : x > -300 ? 33 : 18); };
g.part('Elmo da coronha', [deCima([[-423, 0, 3, 3], [-440, 0, 11, 6], [-458, 0, 14.5, 7.5], [-476, 0, 9, 6, 1], [-497, 0, 0.3, 1, 4]], topoCor, 0.045, { suave: 5 }), ...[1, -1].map((s) => deCima([[-440, 6 * s, 6, 5], [-452, 14 * s, 5, 4.5, -2], [-470, 20 * s, 0.3, 1, -3]], topoCor, 0.045, { suave: 4 }))], osso);
const estrela = [
  [[-287, 20, 0.3, 1.5, 6], [-263, 25, 6, 5, 1], [-240, 17, 10, 8], [-214, 7, 13, 10], [-194, 11, 8, 7], [-168, 14, 0.3, 1, 3]], [[-240, 17, 10, 8], [-262, 33, 6, 5, 2], [-282, 52, 0.3, 1, 9]],
  [[-214, 7, 12, 10], [-212, -13, 9, 8], [-219, -28, 5, 5, 1], [-234, -40, 0.3, 1, 7]], [[-212, -8, 9, 9], [-196, -11, 5.5, 5.5], [-175, -16, 0.3, 1, 3]], [[-205, 9, 9, 8.5], [-203, 21, 4.5, 5, 1], [-198, 32, 0.3, 1, 5]],
];
const frenteE = [
  [[-65, 21, 0.3, 1, 4], [-42, 25, 7, 6], [-15, 28, 8.5, 8], [2, 33, 5.5, 6, 1], [18, 51, 0.3, 1, 8]], [[-36, 26, 6, 6.5], [-28, 38, 3.5, 4, 1], [-19, 52, 0.3, 1, 5]],
  [[-69, -12, 0.3, 1, 4], [-48, 6, 7, 6.5], [-24, 13, 9.5, 9], [2, 19, 8.5, 8], [26, 23, 6, 6, 1], [52, 40, 0.3, 1, 9]], [[-24, 13, 9, 9], [-37, -7, 7, 7], [-25, -30, 0.3, 1, 3]], [[2, 19, 8, 8], [12, 9, 5, 5.5], [18, -6, 0.3, 1, 3]],
];
// à direita a alavanca do ferrolho corre pela janela: o osso passa por baixo dela
const frenteD = [
  [[-74, -15, 0.3, 1, 3], [-50, -5, 5, 5], [-25, 0, 7.5, 7.5], [2, 10, 9, 9], [26, 20, 6.5, 6.5, 1], [52, 40, 0.3, 1, 9]], [[-25, 0, 7, 7.5], [-37, -13, 6, 6], [-25, -31, 0.3, 1, 3]], [[2, 10, 8, 9], [12, 2, 4.5, 5.5], [18, -11, 0.3, 1, 3]], [[2, 10, 8, 9], [5, 30, 5, 6, 1], [18, 51, 0.3, 1, 8]],
];
// a alavanca do seletor gira por baixo da estrela de trás
const zE = (s) => (x, y) => Math.max(chao[s](x, y), s > 0 && x > -242 && x < -90 ? 20.6 : 0);
g.part('Placas de osso', par((s) => [...estrela, ...(s > 0 ? frenteD : frenteE)].map((L) => lamina(L, { z: zE(s), suave: 5, tras: 2 }))), osso);
const zB = (s) => (x, y) => Math.max(11, chao[s](x, y));
g.part('Osso do guarda-mão', [...par((s) => [
  [[68, -30, 0.3, 1, 5], [92, -21, 6, 5, 1], [124, -13, 4, 3]], [[102, -37, 0.3, 1, 6], [132, -29, 7, 6, 2], [165, -16, 5, 4]], [[132, -39, 0.3, 1, 5], [170, -31, 7, 6, 1], [208, -26, 5, 4]], [[43, 24, 0.3, 1], [72, 30, 3.5, 3], [106, 26, 0.3, 1]],
].map((L) => lamina(L, { z: zB(s), suave: 4 }))),
  // dois crescentes abraçam o cano, como se vê de frente
  ...[1, -1].map((s) => { const a = Array.from({ length: 13 }, (_, i) => lerp(-72, 66, i / 12) * DEG), q = (r) => a.map((t, i) => { const k = r(Math.sin((i / 12) * PI)); return [Math.cos(t) * k * s, Math.sin(t) * k]; }); return extrudeShape(shape([...q((e) => 15 + 8.5 * e), ...q((e) => 14.4 - 1.2 * e).reverse()]), 7, { bevel: 2.2, bevelSegments: 1 }).rotate(0, 90, 0).move(203, 0, 0); }),
], osso);
g.part('Osso do punho', [g.plate([[-270, -117], [-254, -107], [-236, -117], [-214, -124], [-203, -129], [-207, -141], [-222, -148], [-240, -147], [-258, -136]], 33, { b: 5, seg: 1 }), ...par(() => [lamina([[-272, -117, 0.3, 1, 2], [-250, -120, 7, 4.5], [-228, -129, 8, 5], [-203, -134, 0.3, 1, 2]], { real: true, z: () => 15.6, suave: 4 })])], osso);

/* ---------- cristais ---------- */
const zH = (s, k = 0) => (x, y) => Math.max(9, chao[s](x, y)) + k, C = { faceta: true, tras: 4 };
const asa = [
  [[128, 38, 5, 5], [110, 43, 10, 8], [90, 48, 11, 9], [70, 55, 7, 6, 2], [49, 66, 0.3, 1, 5]], [[134, 30, 5, 4], [110, 31, 8, 7], [86, 35, 7, 6], [58, 35, 0.3, 1, 3]],
  [[86, 5, 8, 6], [70, 7, 15, 11], [53, 0, 14, 11], [38, -9, 8, 7, 1], [19, -23, 0.3, 1, 3]], [[140, 6, 6, 5], [118, 10, 14, 10], [101, 3, 15, 11], [87, -11, 9, 7, 1], [71, -30, 0.3, 1, 5]], [[146, -5, 7, 5], [124, -5, 10, 8], [106, -9, 7, 6], [90, -20, 0.3, 1, 3]],
  [[20, -21, 6, 5], [38, -21, 9, 7], [54, -23, 8, 6], [70, -20, 0.3, 1]],
];
// a cabeça: arestas em Y saindo do mesmo nó
const cabeca = [
  [[126, 49, 0.3, 2, 3], [143, 37, 9, 9], [160, 26, 16, 13], [180, 10, 22, 17], [200, -8, 16, 13], [214, -25, 9, 8, 1], [231, -48, 0.3, 1.5, 2]], [[180, 10, 19, 17], [165, 1, 12, 12], [147, -17, 0.3, 1, 5]], [[180, 10, 17, 17], [176, -6, 10, 11], [172, -20, 0.3, 1, 3]],
];
const proa = [
  [[188, 5, 11, 6], [212, 9, 13, 8], [236, 15, 9, 7], [257, 23, 6, 5, 1], [279, 37, 0.3, 1, 5]], [[194, -7, 9, 5], [222, -5, 10, 7], [247, -11, 6, 5, 1], [270, -23, 0.3, 1, 5]], [[230, 5, 8, 5], [260, 5, 7.5, 5], [290, 7, 5, 4], [318, 10, 0.3, 1, 1]], [[238, -4, 6, 4], [270, -4, 5, 4], [306, -5, 0.3, 1, 1]],
];
g.part('Cristais do guarda-mão', par((s) => [...asa.map((L) => lamina(L, { z: zH(s, 0.8), ...C })), ...cabeca.map((L) => lamina(L, { z: zH(s, 1.5), ...C, tras: 6 })), ...proa.map((L) => lamina(L, { z: (x, y) => Math.max(5.5, Math.min(12, chao[s](x, y))), ...C }))]), cristal);
/** espinho visto de cima: uma pipa com aresta, apoiada na altura y0, com a ponta de trás subindo */
const pipa = (x, c, w, y0, sobe, o = {}) => deCima([[x + c * 0.5, 0, w * 0.45, 3], [x + c * 0.24, 0, w, w * 0.62, sobe * 0.04], [x - c * 0.08, 0, w * 0.72, w * 0.52, sobe * 0.32], [x - c * 0.3, 0, w * 0.36, w * 0.32, sobe * 0.64], [x - c * 0.54, 0, 0.3, 0.5, sobe]], () => y0, 0.03, { faceta: true, tras: 5, ...o });
const leque = (m, a, y = 14) => m.move(0, -y, 0).rotate(a, 0, 0).move(0, y, 0);
const janela = (x, s) => s > 0 && x > -122 && x < 8;
g.part('Espinhos', [
  ...[-226, -196, -166, -136, -106, -76, -46].map((x, i) => pipa(x, 44, 8.5, 30.5, 13 + (i % 2))),
  ...[1, -1].flatMap((s) => [-238, -211, -184, -157, -130, -103, -76, -49].map((x, i) => leque(pipa(x, 36, 6.5, 28.6, 16 + 5 * (i % 2)), 27 * s))),
  ...[1, -1].flatMap((s) => [-228, -201, -174, -147, -120, -93, -66, -39].filter((x) => !janela(x, s)).map((x, i) => leque(pipa(x, 32, 6, 27.6, 12 + 4 * (i % 2)), 56 * s))),
  ...[1, -1].flatMap((s) => [-14, 14, 40].map((x, i) => leque(pipa(x, 42, 7, 33.5, 19 - 2 * i), 27 * s, 10))), ...[74, 104, 134].map((x) => pipa(x, 38, 8, 36.5, 10)),
  ...[1, -1].flatMap((s) => [66, 92, 118, 146].map((x, i) => leque(pipa(x, 40, 7.5, 36, 19 + 4 * (i % 2)), 30 * s, 16))), ...[1, -1].flatMap((s) => [58, 88, 118].map((x) => leque(pipa(x, 34, 6, 33, 13), 58 * s, 16))),
  // na frente, dois pares viram a ponta para a boca do cano
  ...[1, -1].flatMap((s) => [[172, 34, 17, 34], [222, 30, 15, 31]].map(([x, c, h, y]) => leque(pipa(0, c, 6.5, y, h).scale(-1, 1, 1).fixNormals().move(x, 0, 0), 24 * s, 16))),
], cristal);
const crista = [
  [[-352, 11, 8, 6], [-372, 14, 13, 8], [-394, 25, 11, 7], [-411, 35, 6, 4], [-430, 46, 0.3, 0.4]], [[-386, -1, 10, 7], [-412, 7, 17, 9.5], [-438, 21, 15, 8.5], [-460, 34, 8, 5], [-481, 47, 0.3, 0.4]], [[-328, 19, 7, 6], [-346, 21, 10, 7], [-365, 31, 7, 5], [-386, 40, 0.3, 0.4]], [[-308, 23, 6, 5], [-324, 27, 8, 6], [-340, 35, 4.5, 4], [-357, 45, 0.3, 0.4]],
];
const deLado = (L, o = {}) => lamina(L.map(([x, y, ...r]) => [x, M(x, Math.min(y, 62)), ...r]), { real: true, ...C, tras: 99, gume: 0.5, ...o });
g.part('Cristais da coronha', [
  ...crista.map((L) => deLado(L)),
  ...par(() => [...crista.slice(0, 3).map((L, i) => deLado(L.map(([x, y, w, h]) => [x + 15, y - 9, w * 0.72, h * 0.8]), { z: (x) => 8.5 + (i === 1 ? 1.5 : 0) })), deLado([[-398, -9, 6, 5], [-422, -6, 9.5, 7], [-450, 3, 7, 5], [-479, 17, 0.3, 0.4]], { z: () => 9 })]),
  ...par(() => [[[-248, -13, 5, 5], [-266, -10, 11, 8], [-286, -4, 9, 7], [-318, 5, 0.3, 1, 1]], [[-312, -2, 3, 3], [-330, 1, 6, 5], [-356, 5, 0.3, 1]], [[-256, 22, 4, 4], [-280, 17, 8, 6], [-318, 14, 0.3, 1]], [[-420, -20, 3, 3], [-436, -24, 5.5, 4.5], [-446, -34, 0.3, 1]]].map((L) => lamina(L, { z: zS, ...C }))),
  ...[[[-260, -26, 4, 7], [-284, -30, 7, 9], [-314, -33, 7, 9], [-352, -54, 0.3, 0.5]], [[-332, -42, 5, 8], [-360, -54, 8, 9], [-384, -63, 6, 7], [-409, -87, 0.3, 0.5]], [[-384, -64, 5, 7], [-404, -80, 7.5, 8], [-417, -98, 5, 6], [-426, -123, 0.3, 0.5]]].map((L) => deLado(L)),
  ...[[2, -24], [-34, -62], [-72, -100]].map(([a, b]) => { const e = (y) => -491.5 + (18 - y) * 0.135; return deLado([[e(a), a, 0.3, 4], [e((a + b) / 2) - 0.6, (a + b) / 2, 3.4, 8], [e(b), b, 0.3, 4]]); }),
], cristal);
g.part('Cristais do punho', par((s) => [[[-196, -48, 0.3], [-198, -58, 6, 4.5], [-206, -72, 0.3]], [[-205, -73, 0.3], [-209, -84, 6.5, 5], [-215, -103, 0.3]], [[-240, -70, 0.3], [-241, -84, 5, 4], [-249, -104, 0.3]], [[-222, -46, 0.3], [-226, -56, 5, 4], [-232, -70, 0.3]]].map((L) => lamina(L, { real: true, z: (x, y) => clamp(chao[s](x, y) - 1, 9, 13.5), ...C }))), cristal);
g.part('Gemas', [
  ...par(() => [g.turn([[0, 3], [1.6, 2.4], [2.4, 0.3]], { seg: 6 }).rotate(0, -90, 0).move(345.5, 33.6, 6.6), g.turn([[0, 3.4], [1.8, 2.6], [2.8, 0.3]], { seg: 6 }).rotate(0, -90, 0).move(-120, -30, 17.6)]),
  ...[0, 90, 180, 270].map((a) => g.box(371, 380, 7, 9.1, 2.6, { r: 0.8 }).rotate(a + 45, 0, 0)),
], gema);
g.part('Base das gemas', par(() => [g.turn([[0, 7], [1.6, 7], [2.4, 6]], { seg: 6 }).rotate(0, -90, 0).move(-120, -30, 15.6)]), preto);

/* ---------- carregador ---------- */
const frenteM = [[-38, -39], [-31, -56], [-21, -80], [-6, -104], [12, -124], [30, -137]], trasM = [[-106, -39], [-104, -62], [-99, -84], [-94, -103], [-82, -128], [-66, -152], [-46, -173], [-24, -194]];
const contornoM = [[-104.5, -13], ...trasM, [4, -218], [14, -187], [25, -177], [30, -160], [43, -139], ...frenteM.slice().reverse(), [-52, -13]];
const boca = c.body.cut({ normal: [0, 1, 0], offset: -26, keep: 'above', cap: true });
g.part('Carregador', [boca, g.plate(contornoM.map(([x, y]) => [x, Math.min(y, -24)]), 25.4, { b: 2.6, seg: 1 }), g.box(-108.6, -103, -52, -30, 9, { r: 1 }),
  g.box(-107, -53, -26, -11, 23, { r: 1 }).subtract(g.box(-104.5, -40, -40, 0, 19)), g.both((s) => g.plate([[-104, -12.4], [-74, -12.4], [-68, -11], [-68, -9.4], [-104, -9.4]], 4, { b: 0.5, z: 9.4 * s }))], brasa);
const gomos = (L, fundo, fora, t, i0 = 1) => L.slice(i0, -1).map(([x, y], i) => { const a = [x, y], b = L[i + i0 + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1] * fora, d[0] * fora], q = (p, u, v) => [p[0] + d[0] * u + n[0] * v, p[1] + d[1] * u + n[1] * v]; return g.plate([q(a, 0.6, 1.6), q(b, -0.8, 1.6 + (i % 2) * 0.7), q(b, 1.6, -fundo), q(a, 3.2, -fundo)], t - (i % 2) * 1.2, { b: 2.4, seg: 1 }); });
g.part('Couraça do carregador', [...gomos(frenteM, 13, 1, 29.4), ...gomos(trasM, 9, -1, 28.4, 3),
  g.plate([[-24, -192], [5, -220], [15, -188], [26, -178], [31, -160], [44, -139], [28, -136], [21, -152], [12, -168], [-2, -190], [-16, -184]], 29.6, { b: 3, seg: 1 })], pedraE);
const zM = (k = 0) => () => 12.6 + k;
g.part('Cristais do carregador', par(() => [
  [[-99, -30, 4, 4], [-90, -48, 11, 8], [-80, -68, 13, 9.5], [-81, -84, 7, 6], [-88, -99, 0.3, 1, 1]], [[-68, -26, 3, 3], [-58, -52, 7.5, 6], [-48, -72, 5.5, 5], [-35, -92, 0.3, 1, 1]], [[-83, -102, 3, 3], [-67, -110, 10, 7.5], [-61, -122, 6, 5], [-57, -134, 0.3, 1, 1]],
  [[-37, -116, 0.3, 1, 1], [-22, -122, 8, 6.5], [-2, -134, 11.5, 9], [10, -148, 6, 5], [17, -161, 0.3, 1, 1]], [[-39, -151, 0.3, 1, 1], [-26, -161, 9, 7], [-8, -176, 12.5, 9.5], [1, -190, 6, 5], [6, -205, 0.3, 1, 1]],
].map((L, i) => lamina(L, { z: zM(i > 2 ? 1 : 0), ...C }))), cristal);
g.part('Osso do carregador', par(() => [lamina([[-55, -97, 0.3, 1, 2], [-46, -108, 4.5, 4], [-39, -120, 4.5, 4], [-29, -133, 0.3, 1, 1]], { z: zM(0.6), suave: 4 })]), osso);
const miolo = [[-103, -40], [-98, -84], [-88, -112], [-60, -150], [-20, -188], [0, -176], [14, -140], [-16, -108], [-36, -74], [-48, -40]];
g.part('Escamas do carregador', escamas([1, -1].flatMap((s) => naLateral(miolo, () => 12.4, (x, y) => V.norm([0.35 + (-y - 40) * 0.006, -1, 0]), 15, 11, 2.2, s))), pedraE);

/* ---------- escamas de pedra ---------- */
const fE = [[-256, 24], [-290, 20], [-330, 12], [-370, 2], [-420, -4], [-458, 0], [-476, 4], [-472, -40], [-466, -90], [-462, -132], [-448, -126], [-428, -112], [-424, -98], [-404, -72], [-380, -56], [-345, -44], [-320, -32], [-258, -26]].map(([x, y]) => [x, M(x, y)]);
const tampaB = junta('Tampa', 'Caixa'), maoB = junta('Guarda-mão', 'Telha', 'Bloco da alça', 'Anel do guarda-mão'), punhoB = junta('Punho');
g.part('Escamas', escamas([
  ...emVolta(tampaB, -26, -250, 12.4, 14, [-93, -72, -50, -29, 29, 50, 72, 93], (x, y, z) => y > 3 && !(z > 0 && x > -112 && x < -4 && y < 30) && !(z > 8 && x > -214 && x < -88 && y < 16)),
  ...emVolta(maoB, 150, -8, 12.6, 6, [-142, -120, -98, -77, -56, -35, 35, 56, 77, 98, 120, 142], () => true, 17.5, 13.5, 2.6),
  ...[1, -1].flatMap((s) => naLateral(fE, () => 12.2, (x, y) => V.norm([-1, x < -420 ? -1.1 : -0.28, 0]), 18, 13, 2.5, s)),
  ...(() => { const S = []; for (let y = -46, r = 0; y > -112; y -= 9.6, r++) for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const x = lerp(-198, -240, (k + (r % 2) * 0.5) / 3.6) - (-46 - y) * 0.17, h = punhoB.raycast([x, y, 60 * s], [0, 0, -s], 60); if (h) S.push([h.p, h.n, [-0.3, -1, 0], 14 * semente.range(0.9, 1.1), 11.5 * semente.range(0.9, 1.1), 1.9 * semente.range(0.8, 1.2)]); } return S; })(),
]), pedraE);

/* ---------- partes móveis: cada eixo leva as peças que andam juntas ---------- */
g.joint('eixo_carregador', -47, -38, 0, ['Carregador', 'Cristais do carregador', 'Osso do carregador', 'Couraça do carregador', 'Escamas do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -26, 12, 0, ['Transportador do ferrolho', 'Ferrolho']);
g.joint('eixo_gatilho', -172.5, -29, 0, ['Gatilho']);
g.joint('eixo_seletor', -197.6, -11.8, 17, ['Seletor', 'Eixo do seletor']);
g.joint('eixo_retem', -124.8, -54, 0, ['Retém do carregador']);
g.joint('eixo_cursor', -20.5, 43, 0, ['Cursor da alça']);
g.joint('eixo_alca', 23, 41.8, 0, ['Alça de mira', 'eixo_cursor']);
g.joint('eixo_capsula', 5, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 389, 0);
g.socket('soquete_ejecao', -60, 14, 14);
g.socket('soquete_mira', -28, 47);
g.socket('soquete_mao_direita', -212, -85);
g.socket('soquete_mao_esquerda', 85, -22);
g.clips({
  // o carregador gira para a frente no gancho dianteiro, solta atrás e desce
  mag: { joint: 'eixo_carregador', out: [{ rz: 24 }, { rz: 32, x: 6, y: -45 }, { rz: 38, x: 24, y: -200 }, { rz: 42, x: 40, y: -420 }], seat: { rz: 5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 96 },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } },
  latch: { joint: 'eixo_retem', press: { rz: 12 } },
  select: { joint: 'eixo_seletor', fire: { rz: -14 }, auto: { rz: -7 }, stops: [{ rz: -7 }, { rz: -14 }] },
  shell: { joint: 'eixo_capsula', at: { x: -52, y: 16, z: 15 }, speed: [1.2, 1.5, 3] },
  rate: 600, auto: true, kick: 1,
});
// alça de mira: o cursor corre pela régua e a régua levanta
g.anim('Regular a alça', {}, {
  eixo_cursor: [[0, { x: 0 }], [0.6, { x: 24 }], [1.6, { x: 24 }], [2.2, { x: 0 }]],
  eixo_alca: [[0, { rz: 0 }], [0.6, { rz: -9 }], [1.6, { rz: -9 }], [2.2, { rz: 0 }]],
});
