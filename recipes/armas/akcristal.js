// AK "Dragão de Cristal": cristal roxo aceso, placas de osso e espinhos sobre uma AK de pedra negra, feita a partir da ficha enviada pelo usuário.
// 880 mm de comprimento, 70 mm de largura. Milímetros, x = 0 na frente da caixa.
const g = gun('Dragão de Cristal', { finish: 'Oxidado', stock: 'Preto', wear: 0 });
/* ---------- controles e materiais ---------- */
const brilho = param('brilho', 1, { min: 0, max: 3, label: 'Brilho dos cristais' });
const corC = param('cor', '#8a1cff', { label: 'Cor do cristal' });
const RGB = [1, 3, 5].map((i) => Math.pow(parseInt(corC.slice(i, i + 2), 16) / 255, 2.2)), v3 = (k, p = 0) => `vec3(${RGB.map((c) => (c * k + p).toFixed(4)).join(',')})`;
// cristal: miolo aceso, cada faceta num tom, e as quinas desenhadas em luz. O cinzel guarda em rim e ridge a distância (mm) até a borda e até a aresta
const cristal = mat({ color: corC, rough: 0.12, metal: 0 }).glsl(`
  float id=attr('id'), tem=step(0.0001,id), lr=mix(2.5,abs(attr('ridge')),tem), le=mix(3.0,attr('rim'),tem), w=lr+max(le,0.0), t=sat(le/max(w,0.4)), fc=mix(hash(floor(N*4.0+0.5)+id*31.0),hash(floor(N*11.0+0.5)+id*31.0),0.25), corpo=smoothstep(0.6,7.0,w);
  float lad=0.5+0.5*dot(N,normalize(vec3(-0.28,0.86,sign(N.z)*0.42))), nu=0.5+0.5*fbm(warp(P*34.0+id*9.0,0.7,1.4),4), n=fbm(P*90.0+id*5.0,3), v=ridge(warp(P*vec3(46.0,70.0,46.0)+id*5.0,0.8,1.7),3), veio=smoothstep(0.84,0.99,v)*(0.35+0.65*corpo)*smoothstep(0.1,0.5,t);
  float q=sat(0.56*smoothstep(0.02,0.95,t)*(0.45+0.55*corpo)+0.46*(fc-0.42)+0.5*(lad-0.52)+0.5*(nu-0.42)*(0.4+0.6*t)), aresta=line(lr*0.001,0.00017), borda=line(le*0.001,0.00012);
  vec3 breu=${v3(0.075)}*vec3(0.75,0.6,1.0), viva=mix(${v3(0.95)},vec3(0.42,0.01,0.95),0.35), quente=vec3(0.92,0.16,1.0), clara=vec3(0.95,0.7,1.0);
  vec3 luz=mix(breu,viva,smoothstep(0.05,0.55,q)); luz=mix(luz,quente,smoothstep(0.5,0.95,q)); luz=mix(luz,clara,0.75*smoothstep(0.86,1.12,q+0.25*veio));
  s.color=mix(${v3(0.12)},viva*0.6,smoothstep(0.1,0.8,q)); s.color=mix(s.color,clara,0.7*max(aresta,0.5*borda));
  s.emit=(luz*(0.55+0.75*q)*(0.9+0.2*n)+quente*0.55*veio+clara*(0.55*aresta*(0.35+0.65*t)*(0.6+0.7*nu)+0.2*borda))*$b;
  s.rough=0.08+0.14*fc; s.metal=0.0; s.height+=0.00003*n;`, { b: 0.95 * brilho }, { label: 'Cristal aceso' }).phys({ clearcoat: 0.45, clearcoatRoughness: 0.04, specularIntensity: 0.55 }).res(1.8).name('Cristal');
const gema = mat({ color: '#d040ff', rough: 0.15, metal: 0 }).glsl(`s.emit=mix(${v3(1.5)},vec3(1.3,0.12,1.35),0.65)*$b;`, { b: 1.6 * brilho }, { label: 'Gema' }).phys({ clearcoat: 1 }).name('Gema');
const osso = mat({ color: '#ffecd9', rough: 0.42, metal: 0 }).glsl(`
  float lr=abs(attr('ridge')), le=attr('rim'), id=attr('id'), tem=step(0.0001,id), w=lr+max(le,0.0), t=sat(le/max(w,0.4)), a=fbm(P*80.0,5), g=fbm(P*vec3(30.0,60.0,40.0)+id*7.0,3), f=ridge(P*vec3(45.0,230.0,120.0)+id*7.0,4), k=smoothstep(0.84,0.99,f)*smoothstep(0.8,3.0,lr), fc=hash(floor(N*7.0+0.5)+id*17.0), lad=smoothstep(0.1,0.85,0.5+0.5*dot(N,normalize(vec3(-0.2,0.8,sign(N.z)*0.55))));
  float aresta=tem*line(lr*0.001,0.00032), fio=tem*line(le*0.001,0.0002), fundo=tem*smoothstep(0.8,5.0,w)*pow(sat(1.0-t),0.8);
  s.color*=0.95+0.1*a+0.1*g; s.color*=mix(1.0,0.86+0.24*fc,tem); s.color=mix(s.color*vec3(0.60,0.45,0.39),s.color,mix(1.0,lad,0.75*tem)); s.color=mix(s.color,s.color*vec3(0.62,0.42,0.33),0.62*fundo); s.color=mix(s.color,vec3(0.17,0.08,0.05),0.4*k); s.color=mix(s.color,vec3(1.0,0.95,0.88),0.9*max(aresta,0.55*fio)); s.color*=mix(1.0,0.3,tem*smoothstep(0.0,-2.0,le));
  s.height-=0.0001*k; s.rough=sat(0.38+0.18*a-0.1*aresta+0.2*k);`, {}, { label: 'Osso' })
  .layer('cavitycolor', { color: '#2c170d', amount: 0.75 }).phys({ clearcoat: 0.35, clearcoatRoughness: 0.3 }).res(1.7).name('Osso');
// pedra: basalto com lascas; a quina de cada laje é mais clara
const pedraE = mat({ color: '#4b4358', rough: 0.42, metal: 0.3 }).glsl(`
  float id=attr('id'), tem=step(0.0001,id), le=attr('rim'), lr=abs(attr('ridge')), fc=hash(floor(N*9.0+0.5)+id*13.0), a=fbm(P*70.0+id*13.0,5), l=ridge(P*vec3(120.0,260.0,160.0)+id*9.0,4), r=smoothstep(0.9,0.985,ridge(warp(P*60.0+id*3.0,0.5,1.5),3));
  float q=max(tem*max(0.75*line(lr*0.001,0.00018),line(le*0.001,0.00024)),(1.0-tem)*smoothstep(0.45,0.8,EDGE));
  s.color*=(0.34+0.42*id*tem+0.55*fc+0.2*(1.0-tem))*(0.85+0.4*a); s.rough=sat(0.34+0.2*a+0.14*fc); s.height+=0.00010*l+0.00007*a; s.height-=0.00025*r; s.color*=1.0-0.6*r; s.color=mix(s.color,vec3(0.36,0.31,0.5),0.62*q); s.metal=mix(s.metal,0.0,q); s.color*=mix(1.0,0.2,tem*smoothstep(0.0,-1.6,le));`, {}, { label: 'Basalto' })
  .layer('cavitycolor', { color: '#050308', amount: 0.45 }).res(0.6).name('Escamas de pedra');
// por baixo das escamas: pedra escura com brasa roxa, que aparece pelas frestas
const brasa = mat({ color: '#100c18', rough: 0.55, metal: 0.2 }).glsl(`float a=fbm(P*24.0+4.0,4), m=smoothstep(-0.1,0.45,a), n=ridge(P*150.0,3); s.color=mix(s.color,${v3(0.55)},0.7*m); s.emit+=mix(${v3(0.9)},vec3(0.75,0.04,0.95),0.45)*m*(0.4+0.8*n)*$b; s.height+=0.00012*n;`, { b: 0.8 * brilho }, { label: 'Brasa' }).res(0.7).name('Brasa');
const dourado = mat({ color: '#d99a3a', rough: 0.24, metal: 1 }).glsl(`float a=fbm(P*180.0,4); s.color*=0.92+0.16*a; s.rough=sat(s.rough+0.10*a);`, {}, { label: 'Latão' }).layer('cavitycolor', { color: '#3a1d08', amount: 0.5 }).name('Latão');
const placas = brasa, preto = mat({ color: '#4d465c', rough: 0.4, metal: 0.55 }).glsl(`float a=fbm(P*110.0,4), b=fbm(P*26.0+9.0,4); s.color*=1.0+0.35*b; s.rough=sat(s.rough+0.12*a);
  float r=ridge(P*vec3(38.0,95.0,95.0)+1.7,3), m=smoothstep(0.5,0.68,0.5+0.5*fbm(P*22.0+2.2,3)), f=smoothstep(0.90,0.965,r)*m; s.emit+=mix(${v3(1.2)},vec3(1.0,0.05,1.1),0.4)*f*$b; s.color=mix(s.color,${v3(0.6)},f); s.height-=0.00025*f;`, { b: 0.9 * brilho }, { label: 'Metal com fendas' })
  .layer('cavitycolor', { color: '#050308', amount: 0.5 }).layer('edgewear', { color: '#a39ab8', amount: 0.55, metal: 1, rough: 0.28 }).name('Metal negro');
const PEDRA = ['Tampa', 'Guarda-mão', 'Telha', 'Punho'], PRETO = ['Caixa', 'Botão da mola', 'Vareta', 'Trava do tubo de gases', 'Alça de mira', 'Cursor da alça', 'Massa de mira', 'Transportador do ferrolho', 'Anel do guarda-mão', 'Cano', 'Freio de boca', 'Bloco da massa', 'Bloco de gases', 'Tubo de gases', 'Bloco da alça', 'Seletor', 'Eixo do seletor', 'Guarda-mato', 'Retém do carregador', 'Munhão', 'Rebites', 'Pino do guarda-mão'];
const gatilho = mat({ color: '#2a1140', rough: 0.25, metal: 0.4 }).glsl(`s.emit=mix(${v3(0.8)},vec3(0.7,0.03,0.9),0.4)*(0.25+0.75*smoothstep(0.2,0.9,CAV+0.4*fbm(P*90.0,3)))*$b;`, { b: 0.8 * brilho }, { label: 'Gatilho aceso' }).name('Gatilho');
// a nossa marca, clara no metal negro, dos dois lados do bloco da massa de mira
const gravado = [1, -1].reduce((m, s) => g.brand(m, 345, -4.2, 8 * s, 19, { model: 'DRAGÃO DE CRISTAL', cal: '7,62', serial: 'FB-26-030', look: 'placa', fill: '#cdbcf0', depth: 5 }), preto).res(2.5);
const BASE = {}, posta = g.part.bind(g);
g.part = (n, m, k, o) => { BASE[n] = Array.isArray(m) ? join(m) : m; return posta(n, BASE[n], n === 'Caixa' ? g.hollow(preto, -258, -19, -28, 14, 14.9) : PEDRA.includes(n) ? placas : n === 'Bloco da massa' ? gravado : n === 'Gatilho' ? gatilho : PRETO.includes(n) ? preto : k, o); };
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
g.part('Estojos no carregador', [m1.shell, m2.shell], dourado);
g.part('Balas no carregador', [m1.bullet, m2.bullet], g.copper());
g.part('Cápsula', g.round(-14, 0, 0, { r: 5.6, len: 38.7, bullet: 3.95 }).shell, dourado);

/* ---------- a pele ---------- */
// a ficha desenha a caixa mais alta que a AK de verdade: M leva um ponto do desenho para a arma
const M = (x, y) => { const a = y > 62 ? 33 + (y - 62) * 0.36 : -38 + (y + 18) * 0.888, b = y * 0.86 - 2; return lerp(a, b, smoothstep(60, 215, x)); };
const semente = rng(7), junta = (...n) => bvhOf(join(n.map((k) => BASE[k])).triangulate());
const corpo = junta('Caixa', 'Tampa', 'Guarda-mão', 'Telha', 'Bloco da alça', 'Munhão', 'Punho', 'Anel do guarda-mão', 'Cano', 'Tubo de gases', 'Bloco de gases');
// altura da lateral em cada ponto, alargada e alisada: é o chão onde os cristais e os ossos assentam
const PS = 3, GX = -270, GY = -150, NX = 200, NY = 70, chao = {};
for (const s of [1, -1]) {
  let A = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const h = corpo.raycast([GX + i * PS, GY + j * PS, 70 * s], [0, 0, -s], 70); A[i + j * NX] = h ? Math.max(0, h.p[2] * s) : 0; }
  const passa = (r, op) => { const B = new Float32Array(A.length); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let t = 0, w = 0, m = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NY) continue; const k = A[p + q * NX]; m = Math.max(m, k); t += k; w++; } B[i + j * NX] = op ? m : t / w; } A = B; };
  passa(2, true); passa(2, false);
  chao[s] = (x, y) => { const u = clamp((x - GX) / PS, 0, NX - 1.01), v = clamp((y - GY) / PS, 0, NY - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = i + j * NX; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + NX] * (1 - a) + A[k + NX + 1] * a) * b; };
}
const vira = (m, s) => (s > 0 ? m : m.scale(1, 1, -1)), par = (f) => [1, -1].flatMap((s) => f(s).map((m) => vira(m, s)));
/** peça talhada a cinzel, com um número só dela para a cor variar de uma para a outra */
const talha = (G, o) => { const id = semente.next(); return chisel(G, o).attr('id', 1, () => id); };
const OSSO = { step: 3.6, rise: 0.72, top: 12, wall: 1.8, sink: 4, lip: 0.5, cut: [[0.5, 0.38]], crease: 16 };
const GEMA = { step: 8, rise: 0.8, top: 18, wall: 0.8, sink: 6, rough: 0.35, cut: [[0.46, 0.66]] };
const LASCA = { step: 0, rise: 0.62, top: 6, wall: 1.2, sink: 4, rough: 0.6, cut: [[0.4, 0.62]], crease: 8 };
// contornos copiados da ficha: [x, y, quanto o ponto se solta da arma]
const ficha = (G) => G.map(([x, y, h = 0]) => [x, M(x, y), h]);
const nos = (L, o, z) => par((s) => L.map((G) => talha(ficha(G), { ...o, on: z(s) })));
const placa = (L, t, b) => g.plate(L.map(([x, y]) => [x, M(x, y)]), t, { b, seg: 1 });
const zS = (k = 0) => () => () => 12 + k, zM = (k = 0) => () => () => 12.6 + k, zL = (m = 9, k = 0) => (s) => (x, y) => Math.max(m, chao[s](x, y)) + k;
// a alavanca do seletor gira por baixo do osso de trás
const zE = (k = 0) => (s) => (x, y) => Math.max(chao[s](x, y), s > 0 && x > -242 && x < -90 ? 20.6 : 9) + k;

/* ---------- coronha triangular ---------- */
const contorno = [[-256, 33], [-290, 27], [-330, 18], [-370, 8], [-420, 2], [-458, 6], [-489, 18], [-481, -30], [-474, -90], [-467, -146], [-450, -134], [-437, -116], [-424, -119], [-420, -100], [-402, -76], [-380, -61], [-345, -49], [-325, -37], [-300, -30], [-272, -32], [-256, -20]];
g.part('Coronha', [placa(contorno, 25, 4), g.plate([[-262, -36], [-250, -36], [-250, 2], [-262, 2]], 25, { b: 1 })], brasa);
const beira = (y) => -489 + (18 - y) * 0.135;
g.part('Soleira', [placa([[-492, 23], [-481, 9], [-471, -40], [-462, -92], [-459, -138], [-468, -151], [-476, -90], [-483, -30]], 24, 3),
  ...[[18, -28], [-30, -62], [-64, -96], [-98, -136]].map(([a, b]) => placa([[beira(a) - 3.4, a], [beira(a) + 4, a], [beira(b) + 4, b], [beira(b) - 3.4, b]], 17, 2))], preto);

/* ---------- osso ---------- */
// contornos do detalhe grande da ficha, em pontos do desenho; as três pontas dizem onde cada um cai na arma
const detalhe = (G) => G.map(([u, v, h = 0]) => [-312 - 0.18226 * (u - 60) - 0.0028 * (v - 435), -13 - 0.0208 * (u - 60) - 0.1684 * (v - 435), h]);
g.part('Osso da coronha', nos([detalhe([
  [60, 435, 3], [120, 408], [172, 386], [205, 356], [208, 326], [194, 298, 3.5], [236, 325], [288, 352], [345, 369], [402, 380], [455, 386], [486, 382], [488, 363], [469, 347, 3], [508, 364], [548, 402], [594, 441], [644, 472], [700, 496], [738, 540], [776, 600], [812, 660], [852, 713, 3],
  [824, 736], [806, 776], [803, 832], [815, 902], [836, 982], [866, 1062], [908, 1150, 2], [868, 1130], [824, 1084], [780, 1014], [750, 940], [730, 872], [724, 838], [737, 788], [735, 728], [720, 670], [694, 622], [654, 582], [600, 557], [540, 541], [478, 523], [432, 510], [404, 515, 2.5], [386, 490], [340, 462], [290, 446], [230, 438], [150, 438]])],
{ ...OSSO, step: 4, rise: 0.74, sink: 5 }, zS(2.4)), osso);
g.part('Garra da coronha', [...nos([detalhe([[548, 548, -1], [604, 556], [656, 578], [698, 616], [726, 668], [740, 728], [738, 792], [718, 846], [690, 882], [654, 906], [598, 910, 4], [634, 870], [659, 820], [668, 764], [664, 700], [647, 645], [620, 604], [585, 572]])], { ...OSSO, rise: 0.8, sink: 5 }, zS(1)),
  ...nos([detalhe([[1026, 118, 4], [986, 190], [926, 262], [876, 326], [836, 386], [819, 452], [813, 532], [826, 642, 2], [788, 618], [754, 574], [727, 520], [714, 470], [698, 432], [660, 407], [594, 387, 4], [650, 382], [716, 364], [760, 330], [785, 296], [800, 264], [846, 220], [902, 180], [962, 154]])], { ...OSSO, step: 4, rise: 0.78, sink: 6 }, zS(3))], osso);
const estrela = [[-280, 51, 16], [-266, 40, 7], [-257, 31, 2], [-243, 25], [-225, 22.5], [-209, 22.5], [-200.5, 30, 4], [-192, 21], [-172, 13, 1], [-188, 10], [-194, 4], [-188, -6], [-175, -14, 2], [-194, -14], [-205, -19], [-217, -29, 2], [-231, -37, 8], [-223, -24], [-221, -9], [-227.5, 4], [-243, 12.5], [-261, 17], [-286, 18.5, 8], [-272, 24, 4], [-268, 32, 6]];
const altaE = [[14, 48, 9], [4, 35, 2], [1, 27], [18, 23], [35, 27, 2], [50, 38, 10], [38, 19], [24, 10], [16, -4, 3], [10, 9], [-1, 15.5], [-14, 18], [-30, 17], [-45, 15], [-63, 23, 4], [-52, 29], [-34, 34], [-21, 50, 7], [-22, 38], [-6, 39.5, 1]];
const baixaE = [[4, 17, -2], [-10, 12.5], [-24, 4], [-28, -7], [-26, -28, 5], [-35, -18], [-40, -6], [-51, -3], [-68, -11, 4], [-53, 6], [-43, 15], [-28, 22], [-10, 24]];
// à direita a alavanca do ferrolho corre pela janela: o osso passa por baixo dela
const zoom = (G) => G.map(([u, v, h = 0]) => [(u / 6 - 245.5) / 0.775, (73 - v / 6) / 0.775, h]);
const estrelaD = zoom([[1145, 492, 4], [1190, 446], [1226, 402], [1240, 376], [1292, 374], [1350, 362], [1412, 350], [1450, 326], [1502, 331], [1562, 326], [1622, 306], [1680, 274, 9], [1642, 330], [1592, 366], [1552, 398], [1532, 452, 4], [1504, 428], [1462, 406], [1402, 396], [1346, 420], [1316, 460], [1311, 512], [1327, 572, 5], [1286, 526], [1262, 492], [1222, 480]]);
const asaD = [[-68, 20.4, 3], [-52, 20.8], [-34, 21], [-16, 21.6], [-7, 26], [-3, 34], [10, 45, 8], [6, 32], [1, 22], [-10, 15.6], [-26, 12.6], [-44, 12.2], [-60, 14]];
g.part('Placas de osso', [...nos([estrela], OSSO, zE()), ...[talha(ficha(baixaE), { ...OSSO, on: zE()(-1) }), talha(ficha(altaE), { ...OSSO, on: zE(2.2)(-1) })].map((m) => vira(m, -1)), talha(ficha(estrelaD), { ...OSSO, on: zE()(1) }), talha(ficha(asaD), { ...OSSO, sink: 5, on: zE(2)(1) })], osso);
// o osso de trás é uma caveira de dragão vista de lado: órbita escura e o olho aceso
const caveira = bvhOf(BASE['Placas de osso'].triangulate()), noOsso = (x, y, s) => { const h = caveira.raycast([x, y, 70 * s], [0, 0, -s], 60); return h ? h.p[2] * s : 20; };
const olho = (k, o) => par((s) => { const [x, y] = [-207, M(-207, 3.5)]; return [talha([[-7.4, 1.6], [-3, 4.4], [2.6, 3.6], [7.6, -2.2], [2.2, -3.6], [-3.6, -2.6]].map(([a, b]) => [x + a * k, y + b * k]), { step: 0, wall: 0.9, sink: 5, ...o, on: () => noOsso(x, y, s) + (o.h ?? 0) })]; });
g.part('Órbita do olho', olho(1, { rise: 0.1, h: -0.5 }), preto);
g.part('Olho', olho(0.66, { rise: 0.9, h: 0.2 }), gema);
// visto de cima, um elmo de osso fecha a ponta de trás e dois chifres saem do pescoço
const topoCor = (x) => { for (let i = 1; i < 7; i++) { const [a, b] = contorno[i - 1], [c, d] = contorno[i]; if (x <= a && x >= c) return M(x, lerp(b, d, (x - a) / (c - a))); } return M(x, 18); };
const deCima = (G, o) => talha(G, o).rotate(-90, 0, 0), simetrico = (L) => [...L, ...L.slice().reverse().filter((p) => p[1]).map(([x, z, h]) => [x, -z, h])];
const telhado = [[0, 21, 5], [7, 13], [13, 6], [19, 0, 1], [23, -10], [35, -27, -5], [25.5, -25], [19.6, -28], [18, -40], [20.4, -56, 1], [17.4, -72], [15.6, -92], [14.6, -118, -1], [12.4, -92], [12.8, -72], [11.2, -56], [12, -40], [10.6, -26], [6.4, -15], [0, -8]];
g.part('Elmo da coronha', [
  deCima(simetrico([[-366, 0, -2], [-380, 6], [-397, 13], [-412, 19], [-433, 27, 2], [-427, 18], [-447, 13], [-470, 0, 5]]), { ...OSSO, step: 0, rise: 0.62, top: 9, wall: 1, sink: 5, on: (x, u) => topoCor(clamp(x, -486, -300)) - 0.013 * u * u + 1.5 }),
  // assentado no plano inclinado da soleira: x do desenho vira z, y corre pela borda, a altura aponta para trás
  talha(simetrico(telhado.map(([z, y, h]) => [y, z, h])).map(([y, z, h]) => [z, y, h]), { ...OSSO, step: 0, rise: 0.66, top: 5, wall: 1.2, sink: 4.4 }).rotate(0, -90, 0).rotate(0, 0, 7.7).move(beira(0) + 4.4, 0, 0),
], osso);
/** espinho em pé: contorno visto de lado, entalhado dos dois lados, plantado na distância r do eixo e tombado a graus */
const chifre = (G, k, x, r, a, y, o) => talha(G.map(([u, v]) => [u * k, v * k]), { step: 6, rise: 0.56, wall: 0.4, rough: 0.35, cut: [[0.46, 0.7]], back: 'twin', ...o }).move(x, r, 0).rotate(a, 0, 0).move(0, y, 0);
/** raio da arma no ângulo a (0 = para cima, 90 = lado direito), em volta do eixo y */
const raio = (alvo, x, a, y) => { const u = [0, Math.cos(a * DEG), Math.sin(a * DEG)], h = alvo.raycast([x, y + 70 * u[1], 70 * u[2]], [0, -u[1], -u[2]], 70); return h ? 70 - h.d : 0; };
const coronhaB = junta('Coronha');
const FLAMA = [[8, -5], [-7, 5], [-21, 11.5], [-37, 17], [-57, 21.5], [-46, 12], [-40, 4], [-39, -5], [-16, -8]], GANCHO = [[22, -5], [13, 4], [5, 12], [-2, 21], [-11, 33], [-18, 23], [-21, 12], [-19, 2], [-17, -6]];
g.part('Chifres de osso', [
  ...[1, -1].flatMap((s) => [[-272, 0.82, 40], [-306, 0.66, 46]].map(([x, k, a]) => { const y = topoCor(x) - 14; return chifre(FLAMA, k, x, Math.min(raio(coronhaB, x - 4, a * s, y), raio(coronhaB, x - 30 * k, a * s, y)), a * s, y, { ...OSSO, rough: 0, back: 'twin', wall: 0 }); })),
], osso);
// o plano inclinado das abas de baixo do guarda-mão: de lado são garras, de cima são chifres abertos
const garra = (G, x0, y0, z0, a) => [1, -1].map((s) => vira(talha(G, OSSO).rotate(a, 0, 0).move(x0, y0, z0), s));
g.part('Osso do guarda-mão', [
  ...garra([[-52, -13, 5], [-28, -6, 1], [-8, 0], [18, 3], [42, 5], [60, 0], [44, -8], [24, -10], [14, -21, 7], [6, -9], [-20, -9, 1]], 152, -22, 13.5, 28), ...garra([[-46, -10, 4], [-24, -4], [0, 2], [24, 4], [40, -2], [22, -8], [4, -8], [-8, -17, 5], [-14, -7]], 104, -25, 13.5, 34),
  // dois crescentes abraçam o cano, como se vê de frente
  ...[1, -1].map((s) => { const a = Array.from({ length: 13 }, (_, i) => lerp(-78, 74, i / 12) * DEG), q = (r) => a.map((t, i) => { const k = r(Math.sin((i / 12) * PI)); return [Math.cos(t) * k * s, Math.sin(t) * k]; }), G = [...q((e) => 16 + 9.5 * e), ...q((e) => 15.4 - 1.6 * e).reverse()]; return talha(G, { ...OSSO, step: 0, rise: 0.8, crease: 22, wall: 0.8, back: 'twin' }).rotate(0, 90, 0).rotate(0, 14 * s, 0).move(213, 0, 0); }),
], osso);
const caboO = [[-273, -116, 3], [-261, -108.6, 0.5], [-258, -113], [-250, -115.6], [-241.4, -113.6, 1], [-239.6, -121], [-234.6, -126.4], [-233.4, -121.6, 1], [-229, -126], [-220, -129.6], [-208, -130], [-200.6, -141, 2], [-203, -143.6], [-211, -147], [-222, -144], [-240, -136], [-262, -130], [-270, -122.6]];
g.part('Osso do punho', [g.plate([[-262, -114], [-250, -118], [-238, -125], [-226, -131.4], [-209, -132], [-204, -141], [-211, -145], [-222, -142], [-240, -134], [-262, -127]], 30, { b: 3, seg: 1 }), ...par(() => [talha(caboO, { ...OSSO, step: 0, rise: 0.9, top: 7, lip: 0.4, on: () => 13.6 })])], osso);

/* ---------- cristais ---------- */
const cabeca = [[125, 42, 7], [141, 37], [153, 39], [159, 46, 3], [168, 31], [186, 19], [200, 5], [211, -9], [221, -27], [230, -47, 3], [211, -33], [197, -24], [186, -12], [176, -9], [167, -18, 5], [160, -7], [152, -8], [142, -19, 6], [139, 0], [138, 11.5], [133, 27, 2]];
const juba = [
  [[47, 61, 11], [66, 56.5, 3], [87, 54], [108, 49], [126, 40, -2], [132, 28, -2], [110, 31], [92, 36], [77, 43], [61, 53, 4]],
  [[48, 20, 6], [66, 19], [84, 17], [97, 8], [92, -4], [78, -11], [66, -14], [57, -16, 3], [55, -5], [46, -8], [33, -13, 6], [46, 2], [53, 10]],
  [[84, 20, 2], [97, 22], [112, 22.5], [130, 16], [140, 8], [138, -2], [120, -8], [102, -15], [86, -23, 2], [70, -29, 7], [83, -11], [90, 2], [84, 11]],
];
const baixos = [[[18, -16, 5], [34, -9], [50, -13], [64, -19], [50, -29], [32, -36, 2], [22, -27]], [[92, -14], [118, -9], [146, -10], [150, -20], [128, -26], [104, -34, 3], [106, -22]], [[104, 62, 5], [122, 58], [146, 53], [166, 44], [150, 42], [128, 46], [114, 52]]];
const proa = [
  [[196, 2, 2], [210, 10], [223, 14], [240, 20], [255, 22], [268, 26], [281, 38, 6], [280, 26], [269, 15], [252, 6], [240, 0], [220, -3]],
  [[205, -4, 2], [230, -1], [248, -6], [262, -12], [270, -23, 5], [253, -18], [236, -13], [218, -11]], [[246, 5, 1], [266, 10], [288, 9], [312, 7, 1], [294, 1], [270, -2]], [[262, -5, 1], [282, -3], [300, -6, 1], [282, -9]],
];
const zC = (s) => (x, y) => Math.max(chao[s](x, y), lerp(18, 9, smoothstep(172, 226, x))) + 1.5;
g.part('Cristais do guarda-mão', [...nos(baixos, { ...GEMA, rise: 0.6 }, zL(9)), ...nos(juba, GEMA, zL(10, 1.5)),
  ...par(() => proa.map((G, i) => { const [x, z, a] = [[206, 10.5, 15], [214, 9.5, 19], [252, 7.4, 7], [268, 7, 9]][i]; return talha(ficha(G).map(([u, v, h]) => [u - x, v, h]), { ...GEMA, step: 7, rise: 0.75, wall: 0.4, back: 'twin' }).rotate(0, -a, 0).move(x, 0, z); }))], cristal);
g.part('Cabeça de cristal', nos([cabeca], { ...GEMA, step: 9, rise: 0.7, top: 19, sink: 8, back: 'flat' }, zC), cristal);
// quilha: a pedra que enche o vão de baixo, entre as duas laterais
const quilha = [[14, -20, 17, -33, 12], [60, -20, 19, -37, 12], [120, -18, 18, -36, 11], [168, -14, 15, -30, 9], [205, -12, 11, -24, 6]];
g.part('Quilha', mesh(quilha.flatMap(([x, y0, w0, y1, w1]) => [[x, y0, w0], [x, y1 + 5, (w0 + w1) / 2], [x, y1, w1 * 0.55], [x, y1, -w1 * 0.55], [x, y1 + 5, -(w0 + w1) / 2], [x, y0, -w0]]),
  [...quilha.slice(1).flatMap((_, i) => [0, 1, 2, 3, 4, 5].map((k) => { const q = (k + 1) % 6, o = 6 * i; return [o + k, o + q, o + 6 + q, o + 6 + k]; })), [5, 4, 3, 2, 1, 0], [24, 25, 26, 27, 28, 29]]).triangulate().fixNormals().shade(12), brasa);

const tampaB = junta('Tampa', 'Caixa'), maoB = junta('Guarda-mão', 'Telha', 'Bloco da alça', 'Anel do guarda-mão'), punhoB = junta('Punho'), gasB = junta('Tubo de gases', 'Bloco de gases', 'Cano', 'Telha');
const fila = (alvo, y, a, G, L, o) => L.map(([x, k, extra = 0]) => chifre(G, k, x, Math.min(raio(alvo, x - 6, a, y), raio(alvo, x - 28 * k, a, y)) + extra, a, y, o));
const doisLados = (f) => [1, -1].flatMap(f);
g.part('Espinhos', [
  ...doisLados((s) => fila(tampaB, 13, 26 * s, FLAMA, [[-31, 1.02], [-67, 1.08], [-103, 1], [-139, 1.04], [-174, 0.94], [-207, 0.82]])), ...doisLados((s) => fila(tampaB, 13, 26 * s, GANCHO, [[-226, 0.72]])),
  ...doisLados((s) => fila(tampaB, 13, 54 * s, FLAMA, [[-14, 0.7], [-46, 0.72], [-78, 0.7], [-110, 0.74], [-142, 0.7], [-174, 0.74], [-206, 0.66]].filter(([x]) => s < 0 || x < -122))),
  ...doisLados((s) => fila(maoB, 10, 25 * s, FLAMA, [[44, 0.92, -1], [80, 1.2, -1], [116, 1.14], [150, 0.94]])), ...doisLados((s) => fila(maoB, 10, 50 * s, FLAMA, [[62, 0.84], [96, 0.92], [130, 0.8]])),
  // na frente, dois pares viram a ponta para a boca do cano
  ...doisLados((s) => [chifre(GANCHO.map(([a, b]) => [-a, b]), 0.74, 172, raio(gasB, 172, 24 * s, 10) - 1, 24 * s, 10), chifre(GANCHO, 0.66, 232, raio(gasB, 232, 22 * s, 10) - 1, 22 * s, 10)]),
], cristal);
// fileira do meio, vista de cima: losangos encaixados um no outro, abaixo da linha de mira
const losango = [[15, 0], [7, 9.5], [-6, 9], [-31, 0, 4.5], [-6, -9], [7, -9.5]];
const acima = (alvo) => (x, z) => { const h = alvo.raycast([x, 90, z], [0, -1, 0], 90); return h ? h.p[1] : 20; };
g.part('Escamas de cristal', [
  ...[[tampaB, -30], [tampaB, -60], [tampaB, -90], [tampaB, -120], [tampaB, -150], [tampaB, -180], [tampaB, -210]].map(([b, x]) => { const y = acima(b)(x, 0); return deCima(losango, { ...GEMA, step: 0, rough: 0.2, rise: 0.36, wall: 1.2, on: (u, z) => y - 0.05 * z * z }).move(x, 0, 0); }),
  ...[66, 96, 126].map((x) => { const y = acima(maoB)(x, 0); return deCima(losango.map(([a, b, c]) => [a, b * 0.8, c && 2]), { ...GEMA, step: 0, rough: 0.2, rise: 0.28, wall: 0.8, on: (u, z) => y - 0.05 * z * z }).move(x, 0, 0); }),
  ...[-268, -296].map((x) => deCima(losango, { ...GEMA, step: 0, rough: 0.2, rise: 0.4, wall: 1.2, on: (u, z) => topoCor(x) - 0.05 * z * z }).move(x, 0, 0)),
], cristal);
const crista = [
  [[-477, 43, 5], [-460, 39], [-442, 32], [-424, 23], [-407, 11], [-388, 2, -1], [-409, -4], [-425, -1], [-438, 8], [-450, 19], [-463, 32, 2]], [[-428, 44, 6], [-411, 37], [-391, 27], [-370, 25], [-352, 16, -1], [-374, 6], [-396, 6], [-409, 18], [-418, 32, 2]],
  [[-385, 38, 6], [-366, 35.5], [-348, 30.5], [-330, 25, -1], [-344, 16], [-361, 17], [-373, 27, 2]], [[-357, 43, 6], [-340, 38], [-320, 33, -1], [-329, 22], [-344, 29, 2]], [[-470, 18, 2], [-450, 15], [-428, 7], [-408, -6, 2], [-424, -9], [-440, -2], [-455, 10]],
];
const topoM = (G) => G.map(([x, y, h = 0]) => [x, M(x, Math.min(y, 62)), h]);
g.part('Cristais da coronha', [
  ...crista.slice(0, 4).map((G) => talha(topoM(G).map(([x, y]) => [x - 2, y + 2.5]), { ...GEMA, rise: 0.75, wall: 0, back: 'twin' })), ...nos(crista, { ...GEMA, rise: 0.62, sink: 8, back: 'flat' }, zS()),
  ...nos([[[-303, -1, 2], [-290, 5], [-274, 3], [-256, -9], [-250, -18, 2], [-272, -22], [-289, -13]], [[-340, 0, 1], [-326, 5], [-308, 1, 1], [-322, -5]], [[-318, 14, 2], [-296, 19], [-268, 22], [-252, 18, -1], [-272, 10], [-296, 10]]], GEMA, zS()),
  ...[[[-252, -17], [-262, -33], [-292, -39], [-318, -38], [-352, -57], [-330, -36], [-300, -27], [-272, -26]], [[-330, -40], [-352, -52], [-380, -65], [-409, -91], [-398, -68], [-374, -50], [-348, -40]], [[-384, -64], [-404, -84], [-416, -104], [-425, -127], [-427, -112], [-414, -84], [-398, -66]]].map((G) => talha(topoM(G), { ...GEMA, step: 7, rise: 1.3, top: 17, wall: 0, back: 'twin' })),
  ...par(() => [[-6, -44], [-46, -84], [-88, -128]].map(([a, b]) => talha([[beira(a) - 1.4, a], [beira(a - 9) + 3.6, a - 9], [beira(b + 14) + 4, b + 14], [beira(b) + 1, b], [beira(b + 10) - 1.6, b + 10]].map(([x, y]) => [x, M(x, y)]), { ...GEMA, step: 0, rise: 0.6, wall: 0.4, sink: 2, on: () => 11.6 }))),
  ...[[2, -24], [-34, -62], [-72, -100]].map(([a, b]) => talha([[a, 0], [(a + b) / 2, 3.4], [b, 0], [(a + b) / 2, -3.4]].map(([y, z]) => [M(beira(y), y), z]), { step: 0, rise: 0.9, wall: 0.6, sink: 1 }).rotate(0, 0, 90).rotate(0, -90, 0).move(beira((a + b) / 2) - 3.2, 0, 0)),
], cristal);
g.part('Cristais do punho', [g.plate([[-263, -128], [-240, -134.4], [-222, -142.4], [-210, -145.4], [-213, -149.6], [-230, -146.4], [-250, -137.6], [-263, -132.6]], 22, { b: 3, seg: 1 }), ...par((s) => [[[-192, -38], [-187, -47], [-196, -60], [-201, -52]], [[-201, -54], [-196, -64], [-205, -79], [-210, -68]], [[-211, -72], [-204, -84], [-215, -101], [-221, -88]], [[-236, -66], [-231, -78], [-241, -96], [-245, -82]], [[-222, -44], [-217, -53], [-227, -66], [-231, -55]]].map((G) => talha(G, { ...GEMA, step: 0, rise: 0.7, rough: 0.2, on: (x, y) => clamp(chao[s](x, y) - 0.5, 9, 14.5) })))], cristal);
g.part('Gemas', [
  ...par(() => [g.turn([[0, 3], [1.6, 2.4], [2.4, 0.3]], { seg: 6 }).rotate(0, -90, 0).move(345.5, 33.6, 6.6), g.turn([[0, 3.4], [1.8, 2.6], [2.8, 0.3]], { seg: 6 }).rotate(0, -90, 0).move(-120, -30, 17.6)]),
  ...[0, 90, 180, 270].map((a) => g.box(371, 380, 7, 9.1, 2.6, { r: 0.8 }).rotate(a + 45, 0, 0)),
], gema);
g.part('Base das gemas', par(() => [g.turn([[0, 7], [1.6, 7], [2.4, 6]], { seg: 6 }).rotate(0, -90, 0).move(-120, -30, 15.6)]), preto);

/* ---------- carregador ---------- */
// segue a curva e a largura do carregador de verdade: s desce pelo eixo (mm), u vai de trás (-27) para a frente (30)
const eixoM = (s, u) => { const a = 0.0918 + s / 218, c = Math.cos(a), n = Math.sin(a); return [-82.1 + 218 * (0.99579 - c) + u * c, -20 - 218 * (n - 0.0917) + u * n]; };
const pente = (L, n = 0) => { const R = []; L.forEach(([s, u, h = 0], i) => { R.push([...eixoM(s, u), h]); if (n) { const [q, v] = L[(i + 1) % L.length], k = Math.max(1, Math.round(Math.abs(q - s) / n)); for (let t = 1; t < k; t++) R.push([...eixoM(lerp(s, q, t / k), lerp(u, v, t / k)), 0]); } }); return R; };
const facesM = (L, o, z) => par(() => L.map((G) => talha(pente(G), { ...o, on: () => z })));
const boca = c.body.cut({ normal: [0, 1, 0], offset: -28, keep: 'above', cap: true });
g.part('Boca do carregador', [boca, g.box(-108.6, -103, -52, -30, 9, { r: 1 }),
  g.box(-107, -53, -26, -11, 23, { r: 1 }).subtract(g.box(-104.5, -40, -40, 0, 19)), g.both((s) => g.plate([[-104, -12.4], [-74, -12.4], [-68, -11], [-68, -9.4], [-104, -9.4]], 4, { b: 0.5, z: 9.4 * s }))], preto);
g.part('Carregador', g.plate(pente([[9, -25], [190, -25], [190, 16.4], [9, 16.4]], 9), 20.4, { b: 1.2, seg: 1 }), brasa);
// coluna da frente: vértebras encaixadas uma na outra. Atrás, uma bainha e uma quilha; embaixo, a sapata de duas pontas
/** couraça corrida: um perfil [z, u] que desce pela curva em gomos, cada um abrindo por cima do seguinte */
const gomos = (perfil, cortes, abre) => {
  const P = [], F = [], n = perfil.length, r = (s, k) => { for (const [z, u] of perfil) { const [x, y] = eixoM(s, u + Math.sign(u) * k * (Math.abs(z) < 6 ? 1 : 0.55)); P.push([x, y, z + Math.sign(z) * k * 0.45]); } };
  cortes.slice(1).forEach((b, i) => { const a = cortes[i], m = (a + b) / 2; r(a, -0.5); r(a + 1.2, 0.1); r(m, abre * 0.55); r(b - 1.4, abre); r(b - 0.1, abre - 0.9); });
  const q = P.length / n; for (let i = 0; i + 1 < q; i++) for (let k = 0; k < n; k++) { const e = (k + 1) % n; F.push([i * n + k, i * n + e, (i + 1) * n + e, (i + 1) * n + k]); }
  const t = Array.from({ length: n }, (_, k) => k); F.push(t.slice().reverse(), t.map((k) => (q - 1) * n + k)); return mesh(P, F).triangulate().fixNormals().shade(14);
};
const passos = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
g.part('Couraça do carregador', [gomos([[-8.4, 14], [-8.4, 24], [-4.6, 29], [4.6, 29], [8.4, 24], [8.4, 14]], passos(15, 187, 9), 1.5),
  gomos([[-10.6, -23], [-10.6, -26], [-6, -28.4], [6, -28.4], [10.6, -26], [10.6, -23]], [15, 50, 87], 1.6), gomos([[-9.4, -22], [-9.4, -24.6], [-5, -26.6], [5, -26.6], [9.4, -24.6], [9.4, -22]], [87, 122, 157, 192], 1.1),
  talha([...pente([[185, -28.6], [184, 16]]), [23.5, -152.5, 0], [40, -148.5, 0], [33.5, -167], [30.5, -178], [23, -184.5], [18.5, -197], [9.5, -218.5, 0], [-4.5, -205.5]], { step: 0, rise: 0.42, top: 4.4, wall: 13, sink: 0, taper: 0.55, lip: 0.9, back: 'twin', crease: 8 }).move(0, 0, -6.5)], pedraE);
// lajes de pedra entre os cristais, contornos da ficha
g.part('Escamas do carregador', facesM([
  [[16, -23], [16, -8.4], [24, -9.4], [32, -13.6], [25.5, -22.6]], [[16, -7.2], [16, 2.4], [23, 2], [36, 0.4], [46, 2.4], [54, 5.8], [64, 3.8], [73, 3.6], [73, 0.4], [66, 2], [56, 1], [46, -3.4], [36.6, -12], [25, -8.4]],
  [[16, 3.6], [16, 13], [49, 13.4], [41, 13], [32, 7.6], [23, 4.8]], [[76, -4.6], [74.4, 3.6], [84, 5.6], [97, 9.6], [104, 11], [107.4, 7], [99, 0], [108.6, -1.8], [103.6, -6.6], [95, -7.8], [89.4, -9.6], [84.6, -13.4]],
  [[104, 12.8], [109, 7.4], [101.6, 1.8], [109, 2], [122, 4], [134, 6], [146, 11.4], [156, 14.8], [130, 14.4]], [[87.6, -23.2], [82.4, -14], [88.6, -11.2], [93, -14.6], [101, -18], [112, -17], [124, -16.6], [126.4, -20.6], [110, -22.8], [98, -23]],
  [[127, -15.6], [120, -7], [113.6, -2.6], [128, -4], [142, -3.6], [147, -0.6], [155, -3.4], [166, -3], [177, 3], [171.6, -6.4], [167, -11], [153, -16], [140, -19.6]], [[128.6, -21.6], [140, -21], [152.6, -18.6], [163, -21.4], [172, -23.6], [160, -23.4], [142, -23.2]],
  [[174, -5], [180.4, 3.6], [191.4, 7.8], [196, 3], [194, -5], [188, -2.4], [180.6, -3.4]], [[60.6, 14], [74, 14.4], [100, 15], [98, 14.2], [88, 14.4], [72, 13.8]],
], { step: 0, rise: 0.34, top: 2.2, wall: 1.3, sink: 1.6, rough: 0.5, lip: 0.35, crease: 10 }, 10.6), pedraE);
g.part('Cristais do carregador', facesM([
  [[26, -24], [36.4, -12.8], [46, -4.6], [57, 0], [66, 1], [72.6, -3], [81, -14.6], [89, -23.4, 1], [72, -23], [55, -24], [40, -24.4]], [[23.6, 3.4, 1], [33, 6.4], [42, 12], [49, 12.4], [54, 7.6], [46.6, 3.6], [36, 1.6]], [[55, 9.4], [72, 13], [90, 13.6], [102, 12.4, 1.6], [90, 7.6], [78, 4.8], [65, 5]],
  [[91, -13.4], [95, -9], [104, -7.6], [111.4, -2.6], [118.6, -7.4], [128, -15.6, 1], [113, -16], [102, -17]], [[135.4, 4, 0.6], [147.6, 10.4], [158, 14.4], [169, 15], [179, 12.6], [195, 9, 2], [178, 3.6], [167, -2], [155, -2.4], [146.6, 0.6]], [[152, -17, 0.6], [167.6, -10], [180, -4.2], [188.4, -3.4], [196, -7.4], [207, -18, 2], [189, -21.6], [175, -23.4], [164.6, -20.6]],
], { ...GEMA, rise: 0.66, top: 5.4, wall: 0.8, sink: 3 }, 10.8), cristal);
g.part('Osso do carregador', facesM([[[97, 1, 1.4], [109, 0.4], [122, 2.6], [135, 4.8], [140.6, 2.2], [142, -2.6, 0.8], [128, -3], [115, -1.4]]], { ...OSSO, rise: 0.8, wall: 1.6, sink: 3 }, 11), osso);

/* ---------- lascas e escamas de pedra ---------- */
// lascas compridas nas laterais da tampa. À direita ficam só as que não tapam a janela de ejeção
const livre = (s, L) => L.filter((G) => s < 0 || G.every(([x]) => x < -121 || x > 8));
const lascaP = [[[-198, 43, 2], [-172, 39], [-141, 34], [-122, 26, 1], [-150, 25], [-180, 30]], [[-138, 43, 2], [-118, 42], [-108, 34, 1], [-123, 27], [-137, 32]], [[-258, 36], [-244, 46, 1], [-222, 47], [-203, 41], [-199, 31], [-214, 23], [-238, 25]], [[-108, 32, 1], [-85, 35], [-60, 31, 1], [-64, 22], [-95, 22]], [[-62, 58, 1], [-22, 61], [16, 58], [18, 51, 1], [-14, 46], [-50, 49]]];
const lascaC = [[[-222, 55, 4], [-196, 52], [-160, 57], [-122, 58.5], [-103, 53, 1], [-128, 46], [-165, 45], [-196, 47]], [[-108, 56, 3], [-76, 58], [-36, 57], [-30, 49, 1], [-62, 43], [-91, 46]], [[-153, 48, 2], [-140, 44], [-130, 32, 1], [-144, 37]]];
const lado = (L, o, k) => par((s) => livre(s, L).map((G) => talha(ficha(G), { ...o, on: zE(k)(s) })));
g.part('Lascas de pedra', lado(lascaP, LASCA, 0.6), pedraE);
g.part('Lascas de cristal', lado(lascaC, { ...GEMA, rise: 0.55, top: 7 }, 0.2), cristal);
/** cada escama é uma laje de seis lados, chanfrada e com a ponta de trás levantada. Lista de [ponto, normal, rumo, comprimento, largura, altura] */
const escamas = (L) => {
  const P = [], F = [], I = [], B = [], R = [], forma = [[-0.56, -0.3], [-0.6, 0.26], [-0.1, 0.56], [0.36, 0.42], [0.62, -0.06], [0.2, -0.56]];
  for (const [p, n0, t0, c, l, h] of L) {
    const n = V.norm(n0), b = V.norm(V.cross(n, t0)), t = V.cross(b, n), o = P.length, id = 0.02 + 0.98 * semente.next(), esp = semente.next() < 0.5 ? -1 : 1, G = forma.map(([u, v]) => [u + semente.range(-0.07, 0.07), v * esp + semente.range(-0.07, 0.07)]);
    if (esp > 0) G.reverse();
    const pt = (u, v, k) => [0, 1, 2].map((q) => p[q] + t[q] * u * c + b[q] * v * l + n[q] * k), q = 0.16 * l;
    for (const [u, v] of G) P.push(pt(u, v, -2.2)); for (const [u, v] of G) P.push(pt(u, v, 0.25 + h * 0.25 * (u + 0.6)));
    const cu = semente.range(-0.12, 0.12), cv = semente.range(-0.1, 0.1); for (const [u, v] of G) P.push(pt(cu + (u - cu) * 0.72, cv + (v - cv) * 0.68, h * (0.75 + 0.55 * u))); P.push(pt(cu, cv, h * 1.04));
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; F.push([o + i, o + j, o + 6 + j, o + 6 + i], [o + 6 + i, o + 6 + j, o + 12 + j, o + 12 + i], [o + 12 + i, o + 12 + j, o + 18]); }
    for (let i = 0; i < 19; i++) { I.push(id); B.push(i < 6 ? -2.4 : i < 12 ? 0 : i < 18 ? q : l * 0.5); R.push(i < 6 ? q + 2.4 : i < 12 ? q : i < 18 ? 0 : l * 0.34); }
  }
  return mesh(P, F).attr('id', 1, (v) => I[v.i]).attr('rim', 1, (v) => B[v.i]).attr('ridge', 1, (v) => R[v.i]).triangulate().shade(14);
};
const dentroDe = (G, x, y) => { let c = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) { const [a, b] = G[i], [d, e] = G[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
/** fileiras em volta de um corpo comprido: raios do lado de fora até o eixo */
const emVolta = (alvo, x0, x1, passo, eixo, giros, fica, L = 18, W = 12.5, H = 2.4) => { const S = []; giros.forEach((a, r) => { for (let x = x0 + (r % 2) * passo * 0.5, k = 0; x > x1; x -= passo, k++) { const f = (a + semente.range(-3, 3)) * DEG, X = x + semente.range(-1.5, 1.5), d = [0, Math.cos(f), Math.sin(f)], h = alvo.raycast([X, eixo + 70 * d[1], 70 * d[2]], [0, -d[1], -d[2]], 70); if (!h || !fica(h.p[0], h.p[1], h.p[2])) continue; S.push([h.p, V.add(V.mul(h.n, V.dot(h.n, d) > 0 ? 0.6 : -0.6), V.mul(d, 0.4)), [-1, semente.range(-0.12, 0.12), 0], L * semente.range(0.86, 1.2), W * semente.range(0.88, 1.18), H * semente.range(0.75, 1.4)]); } }); return S; };
/** fileiras numa lateral reta, dentro de um contorno; rumo(x, y) diz para onde elas apontam */
const naLateral = (G, z, rumo, L, W, H, s) => { const S = [], xs = G.map((p) => p[0]), ys = G.map((p) => p[1]); for (let y = Math.min(...ys), r = 0; y < Math.max(...ys); y += W * 0.8, r++) for (let x = Math.min(...xs) + (r % 2) * L * 0.36; x < Math.max(...xs); x += L * 0.72) { const X = x + semente.range(-1.5, 1.5), Y = y + semente.range(-1.2, 1.2); if (!dentroDe(G, X, Y)) continue; const d = rumo(X, Y); S.push([[X, Y, z(X, Y) * s], [0, 0, s], [d[0], d[1], 0], L * semente.range(0.86, 1.2), W * semente.range(0.88, 1.18), H * semente.range(0.75, 1.4)]); } return S; };
const fE = [[-256, 24], [-290, 20], [-330, 12], [-370, 2], [-420, -4], [-458, 0], [-476, 4], [-472, -40], [-466, -90], [-462, -132], [-448, -126], [-428, -112], [-424, -98], [-404, -72], [-380, -56], [-345, -44], [-320, -32], [-258, -26]].map(([x, y]) => [x, M(x, y)]);
const quilhaB = bvhOf(BASE['Quilha'].triangulate()), tudo = [
  [emVolta(tampaB, -26, -250, 12.4, 14, [-93, -72, -50, -29, 29, 50, 72, 93], (x, y, z) => y > 3 && !(z > 0 && x > -112 && x < -4 && y < 30) && !(z > 8 && x > -214 && x < -88 && y < 16)), 0.1],
  [emVolta(maoB, 150, -8, 12.6, 6, [-142, -120, -98, -77, -56, -35, 35, 56, 77, 98, 120, 142], (x, y) => y > -24 || x < 12, 18, 13.5, 2.6), 0.42],
  [emVolta(quilhaB, 200, 16, 13, -14, [-172, -150, -128, -108, 108, 128, 150, 172], (x, y) => y < -14, 18, 13, 2.4), 0.25],
  [[1, -1].flatMap((s) => naLateral(fE, () => 12.2, (x, y) => V.norm([-1, x < -420 ? -1.1 : -0.28, 0]), 19, 13.5, 2.5, s)), 0.1],
  [(() => { const S = []; for (let y = -46, r = 0; y > -112; y -= 9.6, r++) for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const x = lerp(-198, -240, (k + (r % 2) * 0.5) / 3.6) - (-46 - y) * 0.17, h = punhoB.raycast([x, y, 60 * s], [0, 0, -s], 60); if (h) S.push([h.p, h.n, [-0.3, -1, 0], 14 * semente.range(0.9, 1.1), 11.5 * semente.range(0.9, 1.1), 1.9 * semente.range(0.8, 1.2)]); } return S; })(), 0],
];
const pedras = [], vivas = [];
for (const [L, k] of tudo) for (const e of L) (semente.next() < k ? vivas : pedras).push(e);
g.part('Escamas', escamas(pedras), pedraE);
g.part('Escamas acesas', escamas(vivas), cristal);

/* ---------- chapas da caixa, colar e fendas acesas ---------- */
/** faixa facetada que abraça a arma */
const aro = (alvo, y, x0, x1, angs, t) => { const P = [], F = [], m = 6; angs.forEach((a) => { const r = Math.max(raio(alvo, x0 + 1, a, y), raio(alvo, x1 - 1, a, y)), c = Math.cos(a * DEG), s = Math.sin(a * DEG); for (const [x, k] of [[x0, -1.5], [x0, t - 1.3], [x0 + 1.6, t], [x1 - 1.6, t], [x1, t - 1.3], [x1, -1.5]]) P.push([x, y + (r + k) * c, (r + k) * s]); }); angs.slice(1).forEach((_, i) => { for (let k = 0; k < m; k++) { const q = (k + 1) % m, o = i * m; F.push([o + k, o + q, o + m + q, o + m + k]); } }); const e = (angs.length - 1) * m; F.push([5, 4, 3, 2, 1, 0], [0, 1, 2, 3, 4, 5].map((k) => e + k)); return mesh(P, F).triangulate().fixNormals().shade(16); };
const chapa = (G, t, s) => g.plate(G, t, { b: 0.7, seg: 1, z: (14.6 + t / 2) * s });
g.part('Chapas da caixa', [
  aro(tampaB, 13, -250, -232, [-98, -78, -58, -38, -19, 0, 19, 38, 58, 78, 98], 2.6),
  g.both((s) => chapa([[-178, -36.6], [-170, -27], [-132, -27], [-126, -31], [-112, -31], [-112, -36.6]], 1.6, s)),
  chapa([[-172, -23], [-164, -8], [-124, -8], [-116, 0], [-74, 0], [-66, -8], [-72, -23]], 1.5, -1), chapa([[-160, -4], [-154, 1.5], [-122, 1.5], [-126, -4]], 1.8, -1), chapa([[-62, -26], [-58, -12], [-8, -12], [-4, -20], [-14, -26]], 1.6, -1),
], preto);
const fenda = (x, y, c, l, a, on) => talha([[-c / 2, 0], [-c * 0.12, l / 2], [c / 2, 0], [c * 0.12, -l / 2]].map(([u, v]) => [x + u * Math.cos(a * DEG) - v * Math.sin(a * DEG), y + u * Math.sin(a * DEG) + v * Math.cos(a * DEG)]), { step: 0, rise: 0.5, wall: 0.7, sink: 2, back: 'none', on });
g.part('Fendas acesas', par((s) => [
  ...[[-230, M(-230, 37), 17, 5, 4, zE(1)(s)], [-168, 21.5, 22, 3.4, -4, zE(0.8)(s)], [-313, M(-313, -3), 13, 4.5, 8, () => 14], [-274, M(-274, -16), 14, 4, -18, () => 14.5], [-120, -29, 15, 2.6, 0, () => 15.4],
    [288, 3, 26, 3.2, 3, () => 7.4], [306, -2.6, 16, 2.4, -4, () => 7.4], [226, 24, 18, 4, 12, () => 9.6], [24, 40, 20, 3.6, 8, () => 10]].filter(([x]) => s < 0 || x !== -120),
  ...(s < 0 ? [[-140, -2.4, 24, 2.4, 0, () => 16.6], [-92, -13, 30, 3, 6, () => 15.4], [-34, -19, 26, 3, -4, () => 15.6]] : []),
].map((q) => fenda(...q))), gema);
g.part('Linha de luz', par((s) => [fenda(-60, -25.4, 86, 1.9, 2, () => 15.5), ...(s < 0 ? [fenda(-214, -33.6, 40, 1.7, 0, () => 15.5)] : [])]), gema);

/* ---------- partes móveis: cada eixo leva as peças que andam juntas ---------- */
g.joint('eixo_carregador', -47, -38, 0, ['Carregador', 'Boca do carregador', 'Cristais do carregador', 'Osso do carregador', 'Couraça do carregador', 'Escamas do carregador', 'Estojos no carregador', 'Balas no carregador']);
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

/* ---------- efeitos e sons ---------- */
const DO_PENTE = ['Cristais do carregador'], CRISTAIS = ['Cristais do guarda-mão', 'Cabeça de cristal', 'Espinhos', 'Escamas de cristal', 'Cristais da coronha', 'Cristais do punho', 'Lascas de cristal', 'Escamas acesas', ...DO_PENTE];
const BRASAS = ['Carregador', 'Coronha', 'Quilha', 'Tampa', 'Guarda-mão', 'Telha', 'Punho', 'Gemas', 'Fendas acesas', 'Gatilho', 'Olho', 'Linha de luz'];
// a energia presa dentro de cada cristal: corre devagar, respira e muda conforme se olha. O pente leva a dele quando sai
efeito('Energia dos cristais', { continuo: true, segundos: 6, camadas: [
  { tipo: 'skin', nome: 'Luz de dentro', padrao: 'dentro', onde: 'tudo', pecas: CRISTAIS, cor: '#8226ff', cor2: '#ec9cff', brilho: 1.15, escala: 0.014, largura: 0.35, velocidade: 0.014, fundura: 0.015, fundo: 0, borda: 0.12, varia: 0.3, ritmo: 0.33 },
  { tipo: 'skin', nome: 'Brasa nas frestas', padrao: 'fluxo', onde: 'luz', pecas: BRASAS, cor: '#8a1cff', cor2: '#ff9cff', brilho: 1.2, escala: 0.12, largura: 0.6, velocidade: 0.08, fundo: 0.1, varia: 0.4, ritmo: 0.33 },
  { tipo: 'particulas', nome: 'Pontos de luz', forma: 'ponto', quantos: 30, origem: 'superficie', pecas: CRISTAIS, rumo: 'fora', abertura: 40, tamanho: 0.0035, vida: 1.8, varia: 0.7, velocidade: 0.03, gravidade: -0.008, turbulencia: 0.02, brilho: 5, cor: '#8a35ff', cor2: '#f0c8ff', surge: 0.25, some: 0.6 },
] });
// o pente novo encaixa: ele acende, solta faíscas e uma onda de luz corre do pente para a arma inteira
efeito('Pente energiza a arma', { quando: ['carregador_trava'], segundos: 0.9, camadas: [
  { tipo: 'skin', nome: 'Pente aceso', padrao: 'dentro', onde: 'tudo', pecas: DO_PENTE, cor: '#9a3cff', cor2: '#f4b8ff', brilho: 3.2, escala: 0.018, largura: 0.5, velocidade: 0.2, fundura: 0.015, curva: 'clarao', varia: 1, dura: 0.55 },
  { tipo: 'skin', nome: 'Onda na arma', padrao: 'varredura', onde: 'luz', pecas: [...CRISTAIS, ...BRASAS], cor: '#8a30ff', cor2: '#f0a8ff', brilho: 1.5, escala: 1.1, largura: 0.12, velocidade: 1.7, curva: 'constante', varia: 0, dura: 0.6, inicio: 0.06 },
  { tipo: 'luz', nome: 'Clarão', cor: '#9a45ff', brilho: 0.5, raio: 0.05, curva: 'clarao', dura: 0.35, em: [0, 0, 0] },
  { tipo: 'particulas', nome: 'Faíscas', forma: 'faisca', quantos: 26, origem: 'superficie', pecas: DO_PENTE, rumo: 'fora', abertura: 35, tamanho: 0.0016, comprido: 7, vida: 0.4, varia: 0.7, velocidade: 0.9, arrasto: 4, gravidade: 0.25, brilho: 26, cor: '#a040ff', cor2: '#ffe8ff', some: 0.5 },
], peca: 'Cristais do carregador' });
// o pente vazio bate no chão e se desfaz em lascas: a energia dele acabou
efeito('Pente estoura', { quando: ['carregador_cai'], camadas: [
  { tipo: 'luz', nome: 'Clarão', cor: '#9a45ff', brilho: 0.55, raio: 0.06, curva: 'clarao', dura: 0.32 },
  { tipo: 'particulas', nome: 'Lascas', forma: 'cristal', quantos: 54, origem: 'esfera', raio: 0.05, rumo: 'livre', abertura: 180, tamanho: 0.0085, comprido: 2.3, vida: 1.5, varia: 0.75, velocidade: 2, arrasto: 0.6, gravidade: 1, giro: 900, chao: 'quica', quique: 0.35, brilho: 4, cor: '#8a35ff', cor2: '#f0dcff', surge: 0, some: 0.35 },
  { tipo: 'particulas', nome: 'Faíscas', forma: 'faisca', quantos: 30, origem: 'esfera', raio: 0.04, rumo: 'livre', abertura: 180, tamanho: 0.0016, rastro: 0.012, vida: 0.38, varia: 0.7, velocidade: 2.8, arrasto: 4, gravidade: 0.4, brilho: 24, cor: '#a040ff', cor2: '#ffe8ff', surge: 0, some: 0.6 },
  { tipo: 'particulas', nome: 'Onda no chão', forma: 'anel', quantos: 1, vira: 'chao', tamanho: 0.07, cresce: 7, vida: 0.36, varia: 0, velocidade: 0, brilho: 3, cor: '#8a35ff', cor2: '#e8c8ff', detalhe: 0.5, surge: 0, some: 0.9 },
  { tipo: 'particulas', nome: 'Pó', forma: 'fumaca', quantos: 7, origem: 'esfera', raio: 0.05, rumo: 'livre', abertura: 180, tamanho: 0.09, cresce: 2.6, vida: 1.1, varia: 0.5, velocidade: 0.4, arrasto: 3, gravidade: -0.01, opacidade: 0.14, cor: '#a99bc4', brilho: 0, detalhe: 0.8, surge: 0.1, some: 0.85 },
], peca: 'Cristais do carregador' });
// tiro, bala, cápsula e todos os sons de manuseio
kitArma('cristal');
// a cada tiro a energia sobe dentro dos cristais, sem estourar em branco
efeito('Cristais acendem', { quando: ['tiro'], segundos: 0.3, camadas: [
  { tipo: 'skin', nome: 'Energia sobe', padrao: 'dentro', onde: 'tudo', pecas: CRISTAIS, cor: '#9030ff', cor2: '#f2acff', brilho: 2.1, escala: 0.02, largura: 0.55, velocidade: 0.3, fundura: 0.015, curva: 'clarao', varia: 1, dura: 0.24 },
  { tipo: 'skin', nome: 'Frestas acendem', padrao: 'pulso', onde: 'luz', pecas: BRASAS, cor: '#8a24ff', cor2: '#e08cff', brilho: 1.4, curva: 'clarao', varia: 1, dura: 0.18 },
] });
som('Zumbido dos cristais', { modelo: 'cristal', volume: 0.1 });
som('Pente energiza', { modelo: 'cristal_pulso', volume: 0.5, quando: ['carregador_trava'] });
som('Pente quebra', { modelo: 'cristal_quebra', volume: 0.6, quando: ['carregador_cai'] });
som('Gatilho sem munição', { modelo: 'seco', quando: ['seco'] });
