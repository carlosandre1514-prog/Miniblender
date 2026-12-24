// Guitarra elétrica encostada num amplificador valvulado. Medidas em milímetros; k leva para metros.
const k = 0.001;
const corA = param('centro', '#e08a1e', { label: 'Centro do verniz' });
const corB = param('borda', '#5a1409', { label: 'Borda do verniz' });
const corAmp = param('amplificador', '#2c4f4d', { label: 'Amplificador' });
const flama = param('flama', 0.8, { min: 0, max: 1, label: 'Desenho da madeira' });

const cromo = mat('chrome', { rough: 0.07 });
const niquel = mat('steel', { color: '#c9c6bf', rough: 0.24, brush: 0 });
const creme = mat({ color: '#e9ddbd', rough: 0.3 }).layer('smudge', { amount: 0.15 });
const preto = mat({ color: '#0d0d0e', rough: 0.28 });
const mogno = mat('wood', { color: '#5e2313', dark: '#2c0d07', scale: 1.4, axis: 'y', knots: 0, contrast: 0.5 }).phys({ clearcoat: 1, clearcoatRoughness: 0.05 });
const jacaranda = mat('wood', { color: '#2b1a12', dark: '#120a07', scale: 0.7, axis: 'y', knots: 0, rough: 0.5 });
const madreperola = mat({ color: '#e6e4da', rough: 0.18 }).glsl('float n=fbm(P*90.0+vec3(0.0,P.x*60.0,0.0)); s.color*=mix(vec3(.82,.9,.92),vec3(1.05,1.0,.95),smoothstep(-.3,.4,n)); s.rough=.16+.1*n;').phys({ iridescence: 0.7, clearcoat: 0.6 });

const G = group('Guitarra');
const pg = (nome, m, material, o = {}) => add(nome, m.scale(k), material, { parent: G, ...o });

// ---- corpo: contorno com recorte de um lado, fundo de mogno, friso e tampo abaulado
const contorno = shape(smooth2([[0, 0], [-60, 4], [-116, 23], [-153, 62], [-167, 112], [-160, 160], [-138, 203], [-118, 239], [-111, 270], [-116, 304], [-125, 338], [-125, 376], [-107, 410], [-74, 430], [-40, 437],
  [-28, 437], [-28, 437], [28, 437], [28, 437], [29, 404], [38, 382], [56, 372], [76, 376], [93, 391], [107, 413], [107, 413], [121, 397], [127, 366], [125, 336], [116, 302], [111, 270], [118, 239], [138, 203], [160, 160], [167, 112], [153, 62], [116, 23], [60, 4]], 8, true));
const borda = contorno.outer;
const dist = (x, y) => { // distância até o contorno
  let d = 1e9;
  for (let i = 0; i < borda.length; i++) {
    const a = borda[i], b = borda[(i + 1) % borda.length], ex = b[0] - a[0], ey = b[1] - a[1];
    const t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1);
    d = Math.min(d, Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t));
  }
  return d;
};
const alto = (x, y) => { const d = dist(x, y); return 47 + 12 * smoothstep(8, 82, d) - 1.3 * Math.exp(-(((d - 11) / 7) ** 2)); };
pg('Fundo', extrudeShape(contorno, 42, { bevel: 5, bevelSegments: 5, bevelTop: 0 }).move(0, 0, 21), mogno);
pg('Friso', extrudeShape(contorno.offset(0.25).subtract(contorno.offset(-2)), 5.8, { bevel: 0.7, bevelSegments: 3 }).move(0, 0, 44.6), creme);
const tampo = fillShape(contorno.offset(-1.6)).refine({ edge: 9 }).warp((v) => [v.x, v.y, alto(v.x, v.y)]).mask('miolo', (v) => smoothstep(4, 96, dist(v.x, v.y)));
pg('Tampo', tampo, mat({ color: '#fff', rough: 0.35 }).glsl(`
  float x = abs(P.x) * 1000.0, y = P.y * 1000.0;
  float veio = fbm(vec3(x * 0.012, y * 0.0022, 3.0)) * 5.0;
  float onda = sin(y * 0.4 + x * 0.06 + veio * 1.8 + 2.2 * noise(vec3(x * 0.026, y * 0.02, 1.0)));
  float faixa = mix(0.5, 0.5 + 0.5 * onda, 0.65 + 0.35 * noise(vec3(x * 0.03, y * 0.015, 7.0)));
  faixa = mix(faixa, faixa * faixa, 0.5);
  float fibra = fbm(vec3(P.x * 900.0, P.y * 40.0, 0.0)) * 0.12;
  float m = attr(miolo) + 0.05 * noise(P * 14.0);
  vec3 c = mix($b * 0.35, $b, smoothstep(0.0, 0.2, m));
  c = mix(c, mix($b, $a, 0.55), smoothstep(0.12, 0.5, m));
  c = mix(c, $a, smoothstep(0.4, 0.92, m));
  s.color = c * mix(1.0, 0.42 + 0.95 * faixa, $f) * (1.0 + fibra);
  s.rough = 0.36 - 0.1 * faixa;`, { a: corA, b: corB, f: flama }).phys({ clearcoat: 1, clearcoatRoughness: 0.03 }).res(1.5));

// ---- braço: perfil em D, escala com raio, trastes e marcações
const PONTE = 187, ESCALA = 628, PESTANA = PONTE + ESCALA, FIM = 356;
const traste = (n) => PESTANA - ESCALA * (1 - 2 ** (-n / 12));
const larg = (y) => mapRange(y, PESTANA, FIM, 43, 56.5);
const zb = 60.6, raio = 305; // base e raio da escala
const topoE = (x) => zb + 6.6 - (raio - Math.sqrt(raio * raio - x * x));
pg('Braço', gridSurface(28, 40, (i, j) => {
  const t = j / 40, y = lerp(PESTANA + 8, 372, t), a = Math.PI * (i / 28), w = larg(Math.min(y, PESTANA)) / 2;
  const salto = smoothstep(466, 434, y), fundo = lerp(14.5 + 3 * smoothstep(PESTANA, 520, y), 38, salto), q = lerp(0.82, 0.38, salto);
  return [-Math.cos(a) * w, y, zb - fundo * Math.sin(a) ** q];
}, { flip: true }).solidify(1.2, { offset: -1 }), mogno);
pg('Friso do braço', extrudeShape(shape([[-larg(PESTANA) / 2 - 0.1, PESTANA], [larg(PESTANA) / 2 + 0.1, PESTANA], [larg(FIM) / 2 + 0.1, FIM], [-larg(FIM) / 2 - 0.1, FIM]]), 4.4, { bevel: 0.4 }).move(0, 0, zb + 2.2), creme);
pg('Escala', gridSurface(16, 60, (i, j) => { const y = lerp(FIM + 1.4, PESTANA, j / 60), x = (i / 16 - 0.5) * (larg(y) - 2.6); return [x, y, topoE(x)]; }).solidify(3.4, { offset: -1 }), jacaranda);
pg('Trastes', join(Array.from({ length: 22 }, (_, n) => {
  const y = traste(n + 1), w = larg(y) - 1.2;
  return tube(Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * w; return [x, y, topoE(x) + 0.1]; }), { radius: 1.15, segments: 10, caps: 'round' });
})), cromo);
const marcas = [1, 3, 5, 7, 9, 12, 15, 17, 19, 21].map((n) => {
  const y = (traste(n) + traste(n - 1)) / 2, h = (traste(n - 1) - traste(n)) * 0.27, w = larg(y) * 0.33;
  return extrudeShape(shape([[-w, -h], [w, -h], [w * 0.86, h], [-w * 0.86, h]]).round(0.5), 1).refine({ edge: 4 }).move(0, y, 0).warp((v) => [v.x, v.y, topoE(v.x) + v.z - 0.42]);
});
pg('Marcações', join(marcas), madreperola);
pg('Pestana', box(43, 4.6, 8.4, { round: 0.9 }).move(0, PESTANA + 2.4, zb + 4.4), mat('bone', {}));

// ---- mão: chapa preta com friso, letreiro e seis tarraxas
const M = group('Mão', { parent: G, at: [0, (PESTANA + 4) * k, (zb + 2) * k], rotate: [-14, 0, 0] });
const pm = (nome, m, material, o = {}) => add(nome, m.scale(k), material, { parent: M, ...o });
const mao = shape(smooth2([[-21.5, 0], [-21.5, 0], [-22.5, 14], [-32, 34], [-34.5, 60], [-37, 110], [-41, 158], [-41, 158], [-26, 172], [-13, 176], [0, 184], [13, 176], [26, 172], [41, 158], [41, 158], [37, 110], [34.5, 60], [32, 34], [22.5, 14], [21.5, 0], [21.5, 0]], 7, true));
pm('Mão madeira', extrudeShape(mao, 13, { bevel: 1.6, bevelSegments: 3, bevelTop: 0 }).move(0, 0, -5.8), mogno);
pm('Mão friso', extrudeShape(mao.offset(0.15), 2, { bevel: 0.5, bevelSegments: 2 }).move(0, 0, 1.2), creme);
pm('Mão chapa', extrudeShape(mao.offset(-1.5), 1.2, { bevel: 0.3 }).move(0, 0, 1.9), mat({ color: '#0a0a0b', rough: 0.42 }).decal({ text: 'Argila', font: 'script', at: [0, 0.146, 0.0025], size: 0.05, depth: 0.004, color: '#d9b45a', metal: 1, rough: 0.25 }).res(2));
const POSTES = [38, 78, 118];
const pino = lathe([[0, 0], [5.4, 0], [5.4, 1.2], [4.6, 1.9], [3.1, 1.9], [3.1, 9], [2.5, 11], [3, 13.4], [2.4, 14.4], [0, 14.6]], { segments: 36 }).rotate(90, 0, 0);
const botao = loft([{ p: [0, 0, 0], w: 5, d: 5, n: 2 }, { p: [2, 0, 0], w: 8, d: 6, n: 2 }, { p: [7, 0, 0], w: 17, d: 7, n: 2.6 }, { p: [14, 0, 0], w: 19, d: 6, n: 2.6 }, { p: [18, 0, 0], w: 12, d: 4, n: 2.4 }], { segments: 32, steps: 6, axis: 'x' });
const tarr = [], hast = [], bot = [];
for (const s of [-1, 1]) POSTES.forEach((y, i) => {
  const x = s * (17.5 + i * 2.2), bx = s * (35.5 + i * 3.2);
  tarr.push(pino.move(x, y, 2.4)); hast.push(cylinder(2.1, 16, { segments: 20 }).rotate(0, 0, 90).move(bx + s * 4, y - 3, -6), box(11, 21, 8, { round: 2 }).move(x + s * 5, y - 2, -16));
  bot.push((s > 0 ? botao : botao.rotate(0, 180, 0)).rotateAxis([1, 0, 0], 20 * (i - 1) + 8).move(bx + s * 9, y - 3, -6));
});
pm('Pinos das tarraxas', join(tarr), cromo);
pm('Hastes das tarraxas', join(hast), niquel);
pm('Botões das tarraxas', join(bot), mat({ color: '#dfe6c9', rough: 0.22 }).phys({ subsurface: 0.4, clearcoat: 0.6 }));

// ---- captadores, ponte e estandarte
const zC = 59; // altura do tampo no centro
const captador = (nome, y, h) => {
  const aro = extrudeShape(rect(89, 45, 3).subtract(rect(71, 39.6, 3)), h, { bevel: 0.8, bevelSegments: 2 }).move(0, y, zC + h / 2 - 1.5);
  pg(`Aro do ${nome}`, aro, creme);
  pg(`Capa do ${nome}`, box(69, 37.6, 10, { round: 2, roundSeg: 4 }).move(0, y, zC + h - 1.4), cromo);
  const pf = cylinder(2.4, 1.6, { segments: 24, bevel: 0.4 }).rotate(90, 0, 0).subtract(box(6, 0.7, 1).move(0, 0, 0.7));
  pg(`Polos do ${nome}`, join(Array.from({ length: 6 }, (_, i) => pf.rotate(0, 0, i * 40).move((i - 2.5) * 9.8, y + (y > 280 ? 9 : -9), zC + h + 3.8))), niquel);
  pg(`Parafusos do ${nome}`, join([[-41, -18.5], [41, -18.5], [-41, 18.5], [41, 18.5]].map(([x, yy], i) => pf.rotate(0, 0, i * 55).scale(0.8).move(x, y + yy, zC + h - 1.4))), niquel);
};
captador('captador do braço', 331, 5.5);
captador('captador da ponte', 229, 9);
const cordaX = (i, l) => (i - 2.5) * (l / 5), Zp = 75.5;
pg('Ponte', extrudeShape(rect(89, 11.5, 5.7), 8, { bevel: 1, bevelSegments: 3 }).rotate(0, 0, 1.6).move(0, PONTE, Zp - 7.5), cromo);
pg('Selas', join(Array.from({ length: 6 }, (_, i) => extrudeShape(shape([[-4, 0], [4, 0], [0.7, 4.2], [-0.7, 4.2]]), 8, { axis: 'x', bevel: 0.3 }).rotate(0, 90, 0).rotate(90, 0, 0).rotate(0, 0, 90).move(cordaX(i, 52), PONTE + (i - 2.5) * 0.5, Zp - 4.6))), niquel);
const rosca = lathe([[0, 0], [8.5, 0], [8.5, 2.6], [8, 3], [3.2, 3], [3.2, 14], [2.6, 14.6], [0, 14.6]], { segments: 40 }).rotate(90, 0, 0);
pg('Pilares da ponte', join(rosca.move(-37, PONTE - 1, zC - 1), rosca.move(37, PONTE + 1, zC - 1)), cromo);
const estand = loft([-1, -0.86, -0.7, 0, 0.7, 0.86, 1].map((t) => ({ p: [t * 51, 0, 0], w: Math.abs(t) === 1 ? 10 : 13.5, d: Math.abs(t) === 1 ? 7 : 10.5, n: 2.6 })), { axis: 'x', segments: 36, steps: 5 });
pg('Estandarte', estand.move(0, PONTE - 41, zC + 11.5), cromo);
const prisio = lathe([[0, 0], [6.6, 0], [6.6, 9], [7.4, 9.6], [7.4, 13], [6, 14.6], [0, 15]], { segments: 40 }).rotate(90, 0, 0).subtract(box(20, 1.6, 2.4).move(0, 0, 15));
pg('Prisioneiros', join(prisio.move(-41, PONTE - 41, zC + 3), prisio.rotate(0, 0, 30).move(41, PONTE - 41, zC + 3)), cromo);

// ---- cordas: do estandarte à ponte, à pestana e aos pinos
const CAL = [1.17, 0.92, 0.7, 0.46, 0.34, 0.27];
const girado = (q) => { const p = V.rotate([q[0], q[1], q[2]], [1, 0, 0], -14); return [p[0], p[1] + PESTANA + 4, p[2] + zb + 2]; };
CAL.forEach((c, i) => {
  const xe = cordaX(i, 52), xp = cordaX(i, 35.5), lado = i < 3 ? -1 : 1, ord = i < 3 ? i : 5 - i, y = POSTES[ord], px = lado * (17.5 + ord * 2.2);
  const alvo = girado([px - lado * 3.1, y, 9.4]);
  const volta = []; for (let a = 0; a <= 20; a++) { const t = (a / 8) * TAU, q = girado([px - lado * Math.cos(t) * (3 + c / 2), y + Math.sin(t) * (3 + c / 2) * lado * -1, 9.4 - a * 0.16]); volta.push([...q, c / 2]); }
  const pts = [[xe, PONTE - 34, zC + 11.5, c / 2], [xe, PONTE - 6, Zp - 1.5, c / 2], [xe, PONTE, Zp + c / 2, c / 2], [lerp(xe, xp, 0.5), (PONTE + PESTANA) / 2, lerp(Zp, topoE(xp) + 1.9, 0.5) + c / 2, c / 2], [xp, PESTANA + 1, topoE(xp) + 1.9 + c / 2, c / 2], [lerp(xp, alvo[0], 0.12), PESTANA + 7, topoE(xp) + 0.8 + c / 2, c / 2]];
  pg('Corda ' + (6 - i), join(tube(curve(pts, { kind: 'linear' }), { segments: 10, caps: 'flat' }), tube(curve([pts[pts.length - 1], ...volta], { kind: 'linear' }), { segments: 8, caps: 'flat' })),
    mat('steel', { color: i < 3 ? '#cdb58f' : '#dcdcdc', rough: 0.25, brush: 0 }));
});

// ---- chave, botões de volume e tom, conector e botões da correia
// tudo o que assenta no tampo acompanha a inclinação dele
const assento = (x, y, sobe = 0) => {
  const n = V.norm([alto(x - 4, y) - alto(x + 4, y), alto(x, y - 4) - alto(x, y + 4), 8]);
  return { parent: G, at: [x * k, y * k, (alto(x, y) + sobe) * k], rotate: [-Math.asin(n[1]) / DEG, Math.asin(n[0]) / DEG, 0] };
};
const chave = assento(-80, 374, 0.2), pc = (nome, m, material) => add(nome, m.rotate(90, 0, 0).scale(k), material, chave);
pc('Aro da chave', lathe([[7.5, 0], [15.5, 0], [15.5, 0.9], [14.8, 1.4], [7.5, 1.4]], { segments: 64, closed: true }), creme);
pc('Porca da chave', lathe([[0, 0], [7, 0], [7, 3], [6, 3.6], [4.4, 3.6], [4, 2.6], [0, 2.6]], { segments: 48 }), cromo);
pc('Alavanca da chave', lathe([[0, 0], [1.6, 0], [1.6, 7], [2.6, 8], [3.6, 13], [3.3, 17], [0, 19]], { segments: 32, smooth: 4 }).rotateAxis([1, 0, 0], -16), creme);
const BOT = [[80, 156], [124, 148], [97, 102], [137, 100]];
const volume = lathe([[0, 0], [12.4, 0], [12.4, 2.4], [11.4, 3.2], [10.6, 12.6], [9.8, 13.6], [0, 13.6]], { segments: 72 }).rotate(90, 0, 0).scale(k);
const graus = textShape([10, 1, 2, 3, 4, 5, 6, 7, 8, 9], { arc: 7.2, size: 2.3 }).scale(k);
const ambar = mat({ color: '#b8741c', rough: 0.15 }).glsl('s.color=mix($a,$b,smoothstep(.0,.0126,P.z)); s.height+=(P.z>.0036&&P.z<.0124)?line(fract(atan(P.y,P.x)*9.549)-.5,.2)*.0002:0.0;', { a: '#7a3d0c', b: '#e0a040' })
  .decal({ shape: graus, at: [0, 0, 0.0136], depth: 0.002, color: '#fff3d6' }).phys({ clearcoat: 1 }).res(2);
BOT.forEach(([x, y], i) => add('Botão ' + (i + 1), volume.rotate(0, 0, [20, -65, 130, 40][i]), ambar, assento(x, y, 0.6)));
pg('Chapa do conector', extrudeShape(rect(34, 34, 3), 1.6, { bevel: 0.4, axis: 'x' }).rotate(0, 0, -22).move(160.5, 82, 22), creme);
pg('Conector', lathe([[0, 0], [6.4, 0], [6.4, 3], [5.6, 3.6], [0, 3.6]], { segments: 6 }).join(lathe([[0, 3], [4.6, 3], [4.6, 32], [6, 33], [6, 52], [4, 58], [0, 58]], { segments: 40 })).rotate(0, 0, -90).rotate(0, 0, -22).move(160, 82, 22), niquel);
const correia = lathe([[0, 0], [5.6, 0], [5.6, 1.2], [3.4, 2.4], [3.4, 8], [6.4, 10], [6.4, 12], [5, 13.4], [0, 13.6]], { segments: 40 });
pg('Botão da correia', correia.rotate(180, 0, 0).move(0, 0.8, 22), cromo);

// ---- amplificador: caixa forrada, tela, painel, alça e cantoneiras
const AW = 560, AH = 470, AD = 250;
const A = group('Amplificador', { at: [0.03, 0.0085, -0.149] });
const pa = (nome, m, material, o = {}) => add(nome, m.scale(k), material, { parent: A, ...o });
const forro = mat('leather', { color: corAmp, dark: '#142827', size: 0.0011, rough: 0.62, wear: 0.1 });
const frente = AD / 2;
const vao = rect(AW - 56, AH - 150, 16).move(0, AH / 2 - 42);
const vaoP = rect(AW - 56, 62, 8).move(0, AH - 52);
pa('Caixa', box(AW, AH, AD, { round: 14, roundSeg: 5 }).move(0, AH / 2, 0).subtract(extrudeShape(vao, 60).move(0, 0, frente), extrudeShape(vaoP, 80).move(0, 0, frente)).bevel({ width: 3, segments: 3, angle: 60 }), forro);
pa('Tela', extrudeShape(vao.offset(1), 6).refine({ edge: 24 }).warp((v) => [v.x, v.y, v.z + frente - 25]), mat({ color: '#b8a57c', rough: 0.85 }).glsl(`
  vec2 q = P.xy * 1000.0; float a = fract((q.x + q.y) / 7.0), b = fract((q.x - q.y) / 7.0);
  float f = fine(0.0015), t = 0.5 + 0.5 * sin(q.x * 3.6) * sin(q.y * 3.6);
  vec3 c = mix(vec3(.50,.42,.27), vec3(.22,.12,.07), smoothstep(.62,.68,a)); c = mix(c, vec3(.75,.68,.5), smoothstep(.86,.9,b));
  s.color = c * mix(1.0, .72 + .45 * t, f); s.height = t * f * .0004;`).res(1.5));
pa('Vivo da tela', sweep(curve(vao.outer.map((p) => [p[0], p[1], frente - 4]), { closed: true, kind: 'linear' }), circle(2.6, 12), { closed: true }), creme);
pa('Painel', extrudeShape(vaoP.offset(1), 4).move(0, 0, frente - 26), mat('metal', { color: '#c8c4ba', rough: 0.35 }).layer('steel', { color: '#cfcbc0', rough: 0.35 }).decal({ text: 'VOLUME      GRAVE      MÉDIO      AGUDO      REVERB', font: 'sans', at: [-0.018, (AH - 74) * k, (frente - 24) * k], size: 0.36, depth: 0.004, color: '#1a1a1a' }).res(2));
const pera = lathe([[0, 0], [13, 0], [13, 1.4], [11, 3], [10.4, 9], [9.6, 10.4], [0, 10.8]], { segments: 48 }).union(box(4.4, 9, 27, { round: 1.4 }).move(0, 9.6, 4)).rotate(90, 0, 0);
pa('Botões do painel', join([-160, -82, -8, 66, 140].map((x, i) => pera.rotate(0, 0, [-40, 25, -10, 50, -75][i]).move(x - 18 + i * 0.6, AH - 48, frente - 24))), preto);
pa('Lâmpada', lathe([[0, 0], [8, 0], [8, 3], [7, 3.6], [6.4, 3.6], [5.6, 8], [0, 10.4]], { segments: 40 }).rotate(90, 0, 0).move(214, AH - 48, frente - 24), mat('glow', { color: '#ff3b1e', power: 5 }));
pa('Aro da lâmpada', torus(8.2, 1.6, { segments: 48, sides: 16 }).rotate(90, 0, 0).move(214, AH - 48, frente - 21), cromo);
pa('Emblema', text('Argila', { font: 'script', size: 26, depth: 3.4, bevel: 0.6, bevelSegments: 2 }).move(-176, 112, frente - 18), cromo);
pa('Alça', sweep(curve([[-92, AH + 2, 0], [-84, AH + 9, 0], [-52, AH + 24, 0], [0, AH + 29, 0], [52, AH + 24, 0], [84, AH + 9, 0], [92, AH + 2, 0]]), rect(6, 26, 2.6), { steps: 60, up: [0, 1, 0] }), mat('leather', { color: '#2a1b13', size: 0.001 }));
pa('Presilhas da alça', join([-1, 1].map((s) => box(34, 7, 32, { round: 2.6 }).move(s * 98, AH + 2.6, 0))), cromo);
pa('Pés', join([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cylinder(17, 10, { segments: 40, bevel: 2 }).move(x * (AW / 2 - 40), -3.6, z * (AD / 2 - 36)))), mat('rubber', {}));
const canto = box(44, 44, 44, { round: 14, roundSeg: 6 }).move(-21, -21, -21).intersect(sphere(47, { seg: 14 }).move(-28, -28, -28)).subtract(box(80, 80, 80, { round: 12, roundSeg: 6 }).move(-41.4, -41.4, -41.4));
const cantos = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [1]) { let c = canto; if (x < 0) c = c.mirror('x', { keep: false }); if (y < 0) c = c.mirror('y', { keep: false }); cantos.push(c.move(x * (AW / 2 + 0.6), y > 0 ? AH + 0.6 : -0.6, z * (AD / 2 + 0.6))); }
pa('Cantoneiras', join(cantos), niquel);

// a guitarra apoia o corpo no chão e o ombro na frente do amplificador
const inclina = [-14, 0, -3], pe = [-0.02, 0.0075, 0.085];
G.place(...pe); G.rotate(...inclina);

// ---- cabo: sai do conector, dá uma volta no chão e some atrás da caixa
const noMundo = (p) => V.add(V.mul(V.rotate(V.rotate(p, [1, 0, 0], inclina[0]), [0, 0, 1], inclina[2]), k), pe);
const cabo = [noMundo([212, 61, 22]), noMundo([246, 47, 22]), [0.262, 0.0034, 0.14], [0.31, 0.0034, 0.215], [0.4, 0.0034, 0.235], [0.455, 0.0034, 0.16], [0.4, 0.0034, 0.085], [0.325, 0.005, 0.12], [0.318, 0.0098, 0.2], [0.375, 0.0036, 0.262], [0.47, 0.0034, 0.225], [0.49, 0.0034, 0.08], [0.43, 0.0034, -0.1], [0.36, 0.0034, -0.24], [0.2, 0.0034, -0.33]];
add('Cabo', tube(cabo, { radius: 0.0033, segments: 14, steps: 220 }), mat('rubber', { color: '#17171a' }));

scene({ light: 'janela', turn: -20 });
camera({ az: -18, el: 9, fov: 26 });
