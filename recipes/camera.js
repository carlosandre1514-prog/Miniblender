// Câmera telemétrica de 35 mm. Tudo em milímetros; k leva para metros no fim.
const k = 0.001;
const corCouro = param('couro', '#1c1b1a', { label: 'Couro' });
const corMetal = param('metal', '#cfd0d0', { label: 'Metal' });
const foco = param('foco', 0.3, { min: 0, max: 1, label: 'Foco' });
const avanco = param('avanco', 8, { min: 0, max: 80, step: 1, label: 'Alavanca de avanço' });

const cromo = mat('metal', { color: corMetal, rough: 0.36, wear: 0.2 });
const polido = mat('metal', { color: corMetal, rough: 0.16, wear: 0.15 });
const preto = mat('paint', { color: '#121212', rough: 0.42, orange: 0.1, vary: 0.1 });
const couro = mat('leather', { color: corCouro, dark: '#060606', size: 0.0012, rough: 0.52, wear: 0.12 });
const vidro = mat({ color: '#07070c', rough: 0.02 }).phys({ clearcoat: 1, clearcoatRoughness: 0.01, iridescence: 0.9 });
const gravado = { color: '#141414', height: -0.00006, rough: 0.6 };
const peca = (nome, m, material, o) => add(nome, m.scale(k), material, o);

// ---- corpo: base, meio forrado e tampo com degrau
const planta = (f) => rect(138 + 2 * f, 33 + 2 * f, 16.4 + f);
const placa = (y0, y1, f, b) => extrudeShape(planta(f), y1 - y0, { axis: 'y', bevel: b, bevelSegments: 3 }).move(0, y0, 0);
const z0 = 17.2; // face da frente do tampo
const JANELAS = [
  { n: 'Visor', x: 41, y: 67.2, w: 15, h: 10 },
  { n: 'Iluminador', x: 17, y: 67.2, w: 14, h: 8 },
  { n: 'Telêmetro', x: -6, y: 67.2, w: 6.4, h: 5 },
];
peca('Base', placa(0, 5.4, 0.7, 0.9), cromo);
peca('Forro', placa(5.2, 57.2, 0, 0), couro);
let tampo = extrudeShape(shape([[-73, 57], [73, 57], [73, 68.5], [54.5, 68.5], [53, 77.5], [-27.5, 77.5], [-29, 68.5], [-73, 68.5]]).round(1), 60)
  .intersect(extrudeShape(planta(0.7), 26, { axis: 'y' }).move(0, 55, 0));
for (const j of JANELAS) tampo = tampo.subtract(box(j.w, j.h, 5).move(j.x, j.y, z0));
tampo = tampo.bevel({ width: 0.75, segments: 3, angle: 40 });
peca('Tampo', tampo, cromo.decal({ text: 'Argila', font: 'script', at: [-0.008 , 0.0775, 0.002], normal: [0, 1, 0], up: [0, 0, -1], size: 0.021, depth: 0.002, ...gravado }).res(2));
for (const j of JANELAS) {
  peca(j.n + ' moldura', extrudeShape(rect(j.w + 2.6, j.h + 2.6, 1.6).subtract(rect(j.w, j.h, 0.7)), 1.3, { bevel: 0.35, bevelSegments: 2 }).move(j.x, j.y, z0 + 0.4), polido);
  peca(j.n, extrudeShape(rect(j.w, j.h, 0.7), 0.6, { bevel: 0.15 }).move(j.x, j.y, z0 - 0.9), j.n === 'Iluminador'
    ? mat('frosted', {}).glsl('s.color=mix(vec3(.62,.66,.66),vec3(.9),line(P.x*$n,.5)); s.height+=line(P.x*$n,.5)*.0002; s.rough=.35;', { n: 900 }) : vidro);
}

// ---- objetiva: eixo em Z, tudo feito no torno
const [cx, cy] = [-3, 32.5];
const avanca = foco * 4, giro = -foco * 150;
const torno = (p, o) => lathe(p, { segments: 128, ...o }).rotate(90, 0, 0).move(cx, cy, 0);
const anel = (forma, z, h, b = 0.35) => extrudeShape(forma, h, { bevel: b, bevelSegments: 2 }).move(cx, cy, z + h / 2);
const numeros = (s, r, z, larg, ang = 90) => ({ text: s, font: 'sans', at: [(cx + r * Math.cos(ang * DEG)) * k, (cy + r * Math.sin(ang * DEG)) * k, z * k], normal: [Math.cos(ang * DEG), Math.sin(ang * DEG), 0], up: [0, 0, 1], size: larg * k, depth: 0.003, wrap: 'cyl', radius: r * k, ...gravado });
const serrilha = (r, n, f = 0.5) => star(n, r, (r - f) / r);
peca('Baioneta', torno([[0, 14], [28, 14], [28, 19.2], [27.4, 19.8], [0, 19.8]]), polido);
peca('Parafusos', cylinder(1.2, 0.8, { segments: 20, bevel: 0.2 }).rotate(90, 0, 0).subtract(box(3, 0.4, 0.6).move(0, 0, 0.35)).move(0, 26, 19.9).radial(4, { axis: 'z', angle: 360 }).rotate(0, 0, 45).move(cx, cy, 0), polido);
peca('Escala fixa', torno([[0, 19], [24.6, 19], [24.6, 26.2], [24.2, 26.6], [0, 26.6]]), cromo.decal(numeros('16  8  4  •  4  8  16', 24.6, 22.8, 34)).res(2));
const concha = circle(26.6, 160).subtract(...[0, 1, 2, 3, 4, 5].map((i) => circle(9, 48).move(33.2, 0).rotate(i * 60 + 30))).round(0.8);
peca('Anel de foco', anel(concha, 26.7, 7.6, 0.6).rotate(0, 0, 0), cromo);
peca('Escala de foco', torno([[0, 34 + avanca], [23.4, 34 + avanca], [23.4, 40.6 + avanca], [23, 41 + avanca], [0, 41 + avanca]]), cromo.decal(numeros('1   1.2   1.5   2   3   5   10', 23.4, 37.6 + avanca, 62, 90 + giro / 5)).res(2));
peca('Diafragma', anel(serrilha(22.4, 96), 41.2 + avanca, 3.6), cromo);
const f0 = 47 + avanca; // plano do anel com o nome
peca('Aberturas', torno([[17, 44.6 + avanca], [21.6, 44.6 + avanca], [21.6, 49.2 + avanca], [21.1, 49.8 + avanca], [19.9, 49.8 + avanca], [19.5, 49.5 + avanca], [19.5, 45 + avanca]]), cromo.decal(numeros('2  2.8  4  5.6  8  11  16', 21.6, 46.9 + avanca, 40)).res(2));
// interior: rosca do filtro, anel com o nome e as lentes
const rosca = []; for (let i = 0; i <= 12; i++) rosca.push([19.5 - (i % 2) * 0.35, f0 + 2.6 - i * 0.2]);
const letreiro = textShape('ARGILA   1:2/50   Nº 2718281   35 mm', { arc: 14.8, size: 1.75 }).scale(k);
peca('Anel do nome', torno([...rosca, [18.6, f0], [18.2, f0 - 0.2], [13.4, f0 - 1.2], [13, f0 - 1.6], [12.7, f0 - 5], [12.1, f0 - 5.2], [12.7, f0 - 7], [12.7, f0 - 16]], { inside: true }), preto.decal({ shape: letreiro, at: [cx * k, cy * k, (f0 - 0.7) * k], normal: [0, 0, 1], up: [0, 1, 0], depth: 0.004, color: '#e9e6dc', rough: 0.6 }).res(2));
peca('Lente da frente', torno([[12.9, f0 - 3.6], [11.6, f0 - 2.2], [9.4, f0 - 1], [6.4, f0], [3.2, f0 + 0.6], [0, f0 + 0.8]]), mat('glass', { color: '#efeaff' }).phys({ iridescence: 0.8 }));
// dez lâminas, cada uma por cima da vizinha de um lado e por baixo do outro
const lamina = extrudeShape(circle(12.7, 96).intersect(rect(40, 20).move(0, 10 + 5.6)), 0.12);
peca('Íris', join(Array.from({ length: 10 }, (_, i) => lamina.rotateAxis([0, 1, 0], 2.2).rotate(0, 0, i * 36))).move(cx, cy, f0 - 8), mat({ color: '#2a2a2e', rough: 0.4, metal: 0.7 }));
peca('Lente de trás', torno([[12.6, f0 - 15], [8, f0 - 13], [4, f0 - 12.2], [0, f0 - 12]]), mat('#000').glsl('float r=length(P.xy-$c.xy)/$c.z; s.color=mix(vec3(.30,.10,.02),vec3(.05,.01,.16),smoothstep(.0,.5,r)); s.rough=.03;', { c: [cx * k, cy * k, 0.0126] }).phys({ clearcoat: 1, clearcoatRoughness: 0.01 }));

// ---- comandos do tampo
const yT = 68.5;
const serrado = (r, h, n, x, y) => extrudeShape(serrilha(r, n, 0.55), h, { axis: 'y', bevel: 0.45, bevelSegments: 2 }).move(x, y, 0);
const tempos = textShape(['B', 1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000], { arc: 5.3, size: 1.6 }).scale(k);
peca('Velocidades', serrado(8.6, 6, 64, -39, yT - 0.2), cromo);
peca('Mostrador', lathe([[0, 0], [7.7, 0], [7.7, 0.5], [7.3, 0.9], [0, 0.9]], { segments: 72 }).move(-39, yT + 5.6, 0), cromo.decal({ shape: tempos, at: [-0.039, (yT + 6.5) * k, 0], normal: [0, 1, 0], up: [0, 0, -1], depth: 0.002, ...gravado }).res(2));
peca('Parafuso do mostrador', lathe([[0, 0], [1.7, 0], [1.7, 0.4], [1.3, 0.7], [0, 0.8]], { segments: 32 }).subtract(box(4, 0.5, 0.45).move(0, 0.75, 0)).move(-39, yT + 6.4, 0), polido);
const xD = -56.5;
const braco = shape(smooth2([[-3, 8.4], [-9, 6], [-13, 0], [-13.6, -9], [-10, -16], [-3, -20.5], [6, -22], [11, -21], [11.4, -18.8], [6, -17.6], [0, -16], [-5, -12], [-8, -6], [-5, 2]], 6, true));
peca('Alavanca', extrudeShape(circle(9, 72).union(braco), 2, { axis: 'y', bevel: 0.5, bevelSegments: 3 }).rotate(0, -avanco, 0).move(xD, yT + 1.2, 0), polido);
peca('Eixo da alavanca', lathe([[0, 0], [8.2, 0], [8.2, 1.4], [6.6, 1.4], [6.6, 3.6], [6.2, 4.4], [4.6, 4.6], [4.4, 3.8], [0, 3.8]], { segments: 72 }).move(xD, yT - 0.1, 0), cromo);
peca('Disparador', lathe([[0, 5.4], [1.1, 5.4], [1.4, 5.9], [2.6, 6], [3.3, 5.5], [3.4, 3], [0, 3]].reverse(), { segments: 48 }).move(xD, yT, 0), polido);
peca('Rebobinar', serrado(8.8, 7.4, 56, 63 - 1, yT + 1.4).join(lathe([[0, 0], [7, 0], [7, 2], [0, 2]], { segments: 48 }).move(62, yT - 0.2, 0)), cromo);
peca('Topo do rebobinar', lathe([[0, 0], [7.8, 0], [7.8, 0.4], [7.4, 0.8], [0, 0.8]], { segments: 64 }).move(62, yT + 8.6, 0), cromo.decal({ text: 'R', at: [0.062, (yT + 9.4) * k, 0], normal: [0, 1, 0], up: [0, 0, -1], size: 0.0032, depth: 0.002, ...gravado }));
peca('Sapata', extrudeShape(shape([[-10.6, 0], [10.6, 0], [10.6, 3.6], [6.8, 3.6], [6.8, 2.5], [9.3, 2.5], [9.3, 1.1], [-9.3, 1.1], [-9.3, 2.5], [-6.8, 2.5], [-6.8, 3.6], [-10.6, 3.6]]), 18, { bevel: 0.2 }).move(24, 77.4, -1), polido);

// ---- frente: temporizador, seletor de quadros, trava da lente e argolas da alça
const haste = (x, y, comp, ang, nome) => {
  const f = circle(4.4, 48).union(shape([[-2.6, 0], [2.6, 0], [3.3, -comp], [-3.3, -comp]]), circle(3.3, 40).move(0, -comp)).round(0.6);
  peca(nome, extrudeShape(f, 1.8, { bevel: 0.5, bevelSegments: 3 }).rotate(0, 0, ang).move(x, y, 20.4)
    .join(lathe([[0, 16], [4.6, 16], [4.6, 19.4], [0, 19.4]], { segments: 48 }).rotate(90, 0, 0).move(x, y, 0))
    .join(lathe([[2.8, 21.2], [2.8, 21.8], [2.2, 22.2], [0, 22.3]], { segments: 40 }).rotate(90, 0, 0).move(x, y, 0)), polido);
};
haste(-43, 42, 19, -6, 'Temporizador');
haste(33, 50.5, 11, 24, 'Seletor de quadros');
peca('Trava da lente', lathe([[0, 15], [5, 15], [5, 18.6], [4.4, 19.2], [3.9, 18.6], [3.6, 18.8], [2.4, 20.2], [0, 20.6]], { segments: 48 }).rotate(90, 0, 0).move(31.5, 18, 0), polido);
for (const s of [-1, 1]) {
  peca(s < 0 ? 'Argola esquerda' : 'Argola direita', cylinder(2.2, 4.4, { segments: 32, bevel: 0.5 }).rotate(0, 0, 90).move(70.4 * s, 60, 0).join(torus(4.6, 0.75, { segments: 48, sides: 14 }).rotate(90, 0, 0).rotate(0, 90, 0).move(73.2 * s, 57.4, 0)), polido);
}

// ---- costas: ocular, porta do filme e disco de sensibilidade
peca('Ocular', lathe([[4.2, 16.6], [6.4, 16.6], [6.4, 18.8], [5.9, 19.4], [4.4, 19.4], [4.2, 18]], { segments: 64, closed: true }).rotate(-90, 0, 0).move(41, 67.2, 0), preto);
peca('Vidro da ocular', cylinder(4.4, 0.6, { segments: 48 }).rotate(90, 0, 0).move(41, 67.2, -17.6), vidro);
peca('Porta do filme', extrudeShape(rect(66, 43, 1.5), 1.4, { bevel: 0.5, bevelSegments: 2 }).move(0, 31, -16.9), couro);
const filme = textShape([25, 50, 100, 200, 400, 800], { arc: 8.6, size: 2.2 }).scale(k);
peca('Disco do filme', lathe([[0, 16.8], [15, 16.8], [15, 18.6], [14.5, 19.1], [12.4, 19.1], [12, 18.7], [0, 18.7]].map(([r, z]) => [r, z]), { segments: 96 }).rotate(-90, 0, 0).move(0, 33, 0), cromo.decal({ shape: filme, at: [0, 0.033, -0.0187], normal: [0, 0, -1], up: [0, 1, 0], depth: 0.002, ...gravado }).res(2));

// ---- alça de couro: sai das argolas e descansa atrás do corpo
const alca = curve([[-73.5, 53, 0], [-78, 44, -4], [-88, 26, -14], [-102, 9, -30], [-112, 1.2, -52], [-98, 1, -82], [-50, 1, -98], [10, 1, -88], [62, 1, -96], [104, 1, -80], [112, 1.4, -52], [100, 10, -28], [87, 27, -13], [78, 44, -4], [73.5, 53, 0]]);
peca('Alça', sweep(alca, rect(1.7, 9.5, 0.5), { up: [0, 1, 0], steps: 160, caps: 'flat' }), mat('leather', { color: '#8a5230', dark: '#4a2814', size: 0.0009, wear: 0.15 }));

// ---- filme: bobina com a ponta para fora
const rolo = group('Filme', { at: [0.099, 0, 0.034], rotate: [0, -42, 0] });
const noRolo = (nome, m, material) => peca(nome, m, material, { parent: rolo });
noRolo('Rótulo', lathe([[0, 2], [12.3, 2], [12.3, 44], [0, 44]], { segments: 96 }), mat({ color: '#e8dcc3', rough: 0.32 })
  .glsl('float y=P.y*1000.; s.color=mix(s.color,$a,smoothstep(12.9,13.1,y)-smoothstep(33.,33.2,y)); s.color=mix(s.color,vec3(.02),smoothstep(35.9,36.1,y)-smoothstep(37.4,37.6,y));', { a: '#d9662f' })
  .decal({ text: 'ARGILA', font: 'display', at: [0, 0.0265, 0.0123], up: [0, 1, 0], size: 0.019, depth: 0.003, wrap: 'cyl', radius: 0.0123, color: '#fbf4e4' })
  .decal({ text: 'ISO 400 · 36 poses', font: 'sans', at: [0, 0.0185, 0.0123], up: [0, 1, 0], size: 0.0165, depth: 0.003, wrap: 'cyl', radius: 0.0123, color: '#fbf4e4' })
  .decal({ text: '35 mm', font: 'display', at: [0, 0.0075, 0.0123], up: [0, 1, 0], size: 0.011, depth: 0.003, wrap: 'cyl', radius: 0.0123, color: '#1b1b1b' }).res(3));
const tampa = [[0, 0], [11.4, 0], [11.8, 0.6], [12.9, 0.6], [12.9, 2.6], [12.4, 3], [0, 3]];
noRolo('Tampas', lathe(tampa, { segments: 96 }).join(lathe(tampa, { segments: 96 }).mirror('y', { keep: false }).move(0, 46, 0)), mat('metal', { color: '#33353a', rough: 0.35 }));
noRolo('Carretel', lathe([[0, 44], [5, 44], [5, 50.6], [4.6, 51], [0, 51]], { segments: 48 }).subtract(box(20, 6, 1.8).move(0, 50.2, 0)), mat('plastic', { color: '#17181a' }));
noRolo('Boca do filme', box(9, 38, 3.4, { round: 1 }).move(11, 23, -10.8), mat('fabric', { color: '#1a1a1c', color2: '#0f0f10' }));
// tira curva; os furos são recorte na textura, em coordenadas da própria tira
const curva = (s) => { const a = Math.max(0, s - 12) / 40; return [12 + Math.min(s, 12) + 40 * Math.sin(a), -10.8 + 40 * (1 - Math.cos(a))]; };
noRolo('Película', gridSurface(40, 6, (i, j) => { const [x, z] = curva((i / 40) * 58); return [x, 5.5 + (j / 6) * 35, z]; }, { st: (i, j) => [(i / 40) * 0.058, (j / 6 - 0.5) * 0.035] }),
  mat('plastic', { color: '#3a2a30', rough: 0.12 }).glsl('vec2 q=abs(vec2(mod(ST.x,$p)-$p*.5, abs(ST.y)-.0126))-vec2(.0009,.0005); s.alpha=smoothstep(-.00004,.00004,length(max(q,0.))-.0005);', { p: 0.00475 }).phys({ alpha: 'cutout', double: true }));

scene({ light: 'janela', turn: -20 });
camera({ az: -27, el: 15, fov: 24, fit: 0.9 });
