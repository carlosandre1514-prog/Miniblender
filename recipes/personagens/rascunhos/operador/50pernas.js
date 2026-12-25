/* ---------- cinturão, coldre, bolsos de perna, faca, granada e joelheiras ---------- */
const doLado = (s) => (i) => h.tights.P[3 * i] * s > 0;
const legA = h.tights.attrs.leg.data, FP = 0.0125; // FP: folga do pano por cima da perna
const coxa = { 1: null, [-1]: null }, joelho = { 1: null, [-1]: null };
for (const s of [1, -1]) { const L = s > 0 ? '_L' : '_R', lado2 = doLado(s);
  coxa[s] = cache('op-coxa' + s, [ops, 9], () => membro(h.tights, J['thigh' + L], J['shin' + L], (i) => lado2(i) && legA[i] > 0.1 && legA[i] < 0.98, 0.03, 0.35, { alisa: 8, off: FP, ym: 0.24 }));
  const a = vmx(J['thigh' + L], J['shin' + L], 0.62), b = vmx(J['shin' + L], J['foot' + L], 0.38), m = vmx(J['shin' + L], vmx(a, b, 0.5), 0.5), e = vn(vs(a, b));
  joelho[s] = cache('op-joelho' + s, [ops, 10], () => membro(h.tights, va(m, e), m, (i) => lado2(i) && legA[i] > 0.6 && legA[i] < 1.45, -0.13, 0.15, { alisa: 46, off: FP, ym: 0.03 })); }
// cintas da coxa: altura, largura e inclinação em cada perna; meia placa de cada lado
const TIRAS = { 1: [{ y: 0.262, larg: 0.034, uF: -0.02, reg: -0.052, nome: 'da coxa esquerda de cima' }, { y: 0.165, larg: 0.034, uF: -0.005, reg: -0.052, q: 0.018, fase: 1.57, nome: 'da coxa esquerda de baixo' }], [-1]: [{ y: 0.262, larg: 0.034, uF: 0.095, reg: 0.055, nome: 'da coxa direita de cima' }, { y: 0.182, larg: 0.034, uF: 0.1, reg: 0.055, nome: 'da coxa direita de baixo' }] };
const yTira = (T, V) => (u) => T.y + (T.q ?? 0) * Math.cos(u / V * TAU - (T.fase ?? 0)), uPlaca = { 1: 0.25, [-1]: -0.27 }, YJ = [0.029, -0.026]; // tiras da joelheira
const calcaP = cache('op-calca-presa', [ops, 12], () => { let m = calcaV; for (const s of [1, -1]) { const C = coxa[s], V = C.volta, K = joelho[s], f = (a, b) => (v) => v.x * s > 0 && v.attr('leg') > a && v.attr('leg') < b;
  m = cede(m, C, f(0.05, 1.05), (u, y) => Math.max(...TIRAS[s].map((T) => naFaixa(y, yTira(T, V)(u), T.larg)), S01(0.074, 0.062, Math.abs(noU(u, uPlaca[s] * V, V))) * S01(0.09, 0.105, y) * S01(0.362, 0.345, y), s < 0 ? S01(0.092, 0.08, Math.abs(noU(u, -0.002, V))) * S01(0.075, 0.063, Math.abs(y - 0.232)) : 0), FP - 0.0012);
  m = cede(m, K, f(0.6, 1.5), (u, y) => Math.max(...YJ.map((q) => naFaixa(y, q, 0.026)), S01(1.14, 0.97, Math.hypot(noU(u, 0, K.volta) / 0.086, y / 0.108))), FP - 0.0014); } return m; });
function cinturao(M) {
  const y = 1.052, z = 0.0085, P = []; const anel = (w, esp, off) => tronco.veste(extrudeShape(rect(VT - 0.0005, w, 0), esp, { bevel: 0 }).mask('fu', (v) => v.x).mask('fv', (v) => v.y).refine({ edge: 0.012 }).move(0, y, esp / 2), off);
  P.push(anel(0.052, 0.006, z).group('*'), anel(0.044, 0.0018, z + 0.006).group('fita'));
  for (const u of [-0.115, 0.108, -0.23, 0.225, VT / 2 - 0.1, VT / 2 + 0.1, VT / 2]) P.push(tronco.veste(plana(rect(0.02, 0.06, 0.001).move(u, y), 0.0032, { vert: true, edge: 0.008 }), z + 0.0078).group('fita'));
  add('Cinturão', join(P), { ...M, '*': cordura({ color: '#26272b' }) });
  add('Fivela do cinturão', fivela(0.046, { L: 0.086 }).refine({ edge: 0.012 }).warp((v) => tronco.p(v.x * 1.02, y + v.y, z + 0.0075 + v.z * 1.35)), plastico({ rough: 0.4 }));
  const bot = cache('op-cb', 5, () => bolsoTampa(0.066, 0.074, 0.034, { cai: 0.04, fecho: 'botao', lw: 0.022, rabo: 0.006, seed: 15, bojo: 0.14 })), cel = cache('op-cc', 5, () => bolsoTampa(0.05, 0.088, 0.03, { cai: 0.036, lw: 0.018, rabo: 0.01, seed: 17 }));
  add('Bolso do cinto direito', bot, M, pousa(tronco.base(-0.166, y - 0.002, z + 0.0085))); add('Bolso do cinto esquerdo', bot, M, pousa(tronco.base(0.163, y - 0.002, z + 0.0085)));
  add('Bolso do cinto trás direito', cel, M, pousa(tronco.base(VT / 2 + 0.165, y - 0.006, z + 0.0085))); add('Bolso do cinto trás esquerdo', cel, M, pousa(tronco.base(VT / 2 - 0.165, y - 0.006, z + 0.0085)));
  // bolso largo das costas, dois botões
  const w = 0.156, hh = 0.082, d = 0.046; add('Bolso traseiro', cache('op-ct', 5, () => { const T = [bolso(w, hh, d, { seed: 19, bojo: 0.12 }).group('*'), tampa(w, hh, d, 0.046), debrum(w - 0.004, hh - 0.004, d * 0.97, 0.0014).group('vivo')]; for (const s of [1, -1]) T.push(vertical(-0.012, 0.034, 0.022, s * 0.043, d + 0.0085), botao(0.007).move(s * 0.043, 0.002, d + 0.0105).group('metal')); return join(T); }), M, pousa(tronco.base(VT / 2, y - 0.004, z + 0.0085)));
}
// tira da perna: dá a volta na coxa, com fivela e regulador
function voltaCoxa(s, M) { const C = coxa[s], V = C.volta; for (const T of TIRAS[s]) { const y2 = yTira(T, V), pe = (u, off) => { const B = C.base(u, y2(u), off), dy = (y2(u + 0.004) - y2(u - 0.004)) / 0.008; return pousa(deslocado(B, 0, 0, 0, Math.atan(dy) / DEG)); };
  add('Tira ' + T.nome, extrudeShape(rect(V - 0.0004, T.larg, 0), 0.0026, { bevel: 0 }).mask('fu', (v) => v.x).mask('fv', (v) => v.y).refine({ edge: 0.009 }).move(0, 0, 0.0013).warp((v) => C.p(v.x, v.y + y2(v.x), v.z + FP)), M.fita);
  add('Fivela ' + T.nome, fivela(T.larg - 0.004), M.plast, pe(T.uF, FP + 0.0026)); add('Regulador ' + T.nome, passador(T.larg - 0.001), M.plast, pe(T.uF + T.reg, FP + 0.0022)); } }
const pistola = cache('operador-pistola', 3, () => {
  const mm = (pts, w, r, q = 1.2) => sdf.extrude(shape(pts).round(q), w, r);
  let A = mm([[-4.4, -12.2], [-4.4, -22], [-6.8, -25.8], [-52, -27.6], [-60, -31.6], [-70, -34.4], [-126, -34.4], [-150, -32], [-186.6, -20], [-187.4, -12.2]], 28.4, 3.2);
  const costas = smooth2([[-184, -25], [-178, -34], [-176.4, -44], [-178.8, -54], [-184, -66], [-190, -79], [-195.6, -92], [-199.6, -105], [-201, -115.4]], 6), frente = smooth2([[-147.2, -117.2], [-145.6, -108], [-142.4, -98], [-138.2, -90.4], [-133.6, -86.4], [-134.6, -78], [-132, -69], [-127, -64.6], [-126.8, -57], [-123.6, -46], [-119.6, -36], [-118, -29]], 6);
  A = A.add(mm([...costas, ...frente], 30, 8.4, 0.8), 3.4).add(mm([[-150, -9], [-186, -9], [-191.6, -13.4], [-193.4, -17.4], [-191.4, -21.4], [-183, -27.4], [-176, -36], [-150, -40]], 23, 4.6, 4.5), 3).add(mm([[-55, -26], [-58.4, -34], [-60.8, -46], [-61.6, -57], [-64.6, -61.2], [-72, -62.4], [-100, -61], [-113, -58.4], [-126, -58], [-126, -30]], 16.6, 3.4, 6), 2.6).sub(sdf.extrude(shape([[-65.4, -34.6], [-67.6, -46], [-69, -54], [-73.4, -57], [-98, -55.6], [-109, -52.4], [-115.6, -45.6], [-117, -34.6]]).round(4.4), 60, 0), 1.4);
  let sl = extrudeShape(shape([[-12.4, 12.75], [-12.4, -12.75], [5.6, -12.75], [10.3, -9.9], [10.3, 9.9], [5.6, 12.75]].map(([y, z]) => [z, y])).round(0.7), 186, { bevel: 0.6 }).rotate(0, 90, 0).move(-93, 0, 0);
  sl = sl.subtract(...[1, -1].flatMap((s) => Array.from({ length: 11 }, (_, k) => box(1.35, 15, 1.6).move(-178 + k * 2.8, -2.2, s * 12.9))), box(35, 22, 16, { round: 1 }).move(-81.7, 8, 8));
  const miras = join([box(12, 4.6, 20, { round: 0.6 }).move(-178, 12.6, 0).subtract(box(20, 4, 3.8).move(-178, 14, 0)), box(6, 5, 4, { round: 0.6 }).move(-17, 12.4, 0)]);
  const carr = join([box(56, 7, 25, { round: 2.4 }).rotate(0, 0, 8).move(-174, -119, 0)]);
  const bot = join([cylinder(3.4, 31, { segments: 24, bevel: 0.6 }).rotate(90, 0, 0).move(-133, -43, 0), box(22, 3, 30, { round: 1 }).move(-128, -20.5, 0)]);
  const g = (m) => m.scale(0.001).rotate(0, 0, -90); // cano para baixo, topo do ferrolho para a frente
  return { arm: g(join([A.mesh({ res: 1.15 }), carr])), sl: g(join([sl.bevel ? sl : sl, miras])), bot: g(bot) }; });
const coldreV = cache('operador-coldre', 4, () => { const mm = (pts, w, r, q = 2) => sdf.extrude(shape(pts).round(q), w, r);
  // casca de polímero moldada na arma (coordenadas da arma, em mm)
  const fora = mm([[6, 13], [6, -28], [-50, -33], [-56, -66], [-64, -70], [-108, -69], [-119, -62], [-121, -40], [-136, -36], [-136, 13]], 39, 6, 5).add(mm([[8, 8], [8, -20], [-120, -24], [-120, 8]], 43.5, 8, 3), 5);
  let c = fora.sub(mm([[-112, 40], [-112, -30], [-122, -44], [-125, -80], [-200, -80], [-200, 40]], 80, 0, 6), 1.6).sub(sdf.box(200, 24.5, 27.5, 2).at(-98, -1, 0), 0.8).sub(mm([[-40, -10], [-52, -36], [-58, -64], [-140, -64], [-140, -10]], 20, 2, 3), 1);
  for (const s of [1]) c = c.sub(mm([[-22, 5], [-22, -14], [-84, -18], [-84, 5]], 2.6, 0, 4).at(0, 0, s * 22.6), 1.4).sub(mm([[-66, -36], [-70, -58], [-102, -57], [-108, -38]], 2.4, 0, 4).at(0, 0, s * 19.8), 1.2);
  const casca2 = c.mesh({ res: 1.2 });
  const P = [casca2.group('*')]; for (const [x, y] of [[-10, -4], [-98, 3], [-60, -48], [-104, -48]]) P.push(join([lathe([[0, 2.2], [2.6, 2.2], [3.6, 1.2], [3.8, 0]], { segments: 26 }).rotate(90, 0, 0), box(4, 0.9, 0.6).move(0, 0, 2.2)]).move(x, y, y > -30 ? 21.6 : 19.4).group('metal'));
  // trava de polegar no alto e placa de perna atrás
  P.push(box(30, 13, 6, { round: 2 }).move(-124, 15, 13).group('*'), box(12, 9, 9, { round: 2 }).move(-139, 14, 15).group('metal'));
  const g = (m) => m.scale(0.001).rotate(0, 0, -90); return g(join(P)); });
function pernaDireita(M) { const s = -1, C = coxa[s], V = C.volta, uF = V * uPlaca[s], pl = plastico({ rough: 0.55, color: '#202123' }), M2 = { ...M, '*': cordura(), pl };
  // painel da coxa
  const pf = poligono([[-0.066, 0.115], [0.066, 0.115], [0.07, 0.16], [0.066, 0.335], [0.03, 0.352], [-0.03, 0.352], [-0.066, 0.335], [-0.07, 0.16]], 3);
  add('Placa do coldre', join([C.veste(extrudeShape(pf, 0.006, { bevel: 0.0022 }).refine({ edge: 0.012 }).move(uF, 0, 0.003), FP + 0.0016).group('*'), C.veste(vivo(pf, 0.0035, 0.0034).move(uF, 0, 0), FP + 0.0016).group('vivo')]), M);
  const B = C.base(uF, 0.155, FP + 0.0315), g = { at: null };
  const po = pousa(deslocado(B, 0.012, 0, 0, -7));
  add('Coldre', coldreV, { '*': pl, metal: metalEsc() }, po);
  add('Pistola armação', pistola.arm, mat('plastic', { color: '#232427', rough: 0.58, grain: 0.7 }).layer('edgewear', { amount: 0.15, color: '#5b5c60', metal: 0, rough: 0.5 }), po); add('Pistola ferrolho', pistola.sl, mat({ color: '#3a3d41', rough: 0.44, metal: 0.65 }).layer('edgewear', { amount: 0.25, color: '#a9adb1', metal: 1, rough: 0.32 }).layer('scratch', { amount: 0.12 }), po); add('Pistola comandos', pistola.bot, metalEsc(), po);
  // suspensório até o cinto
  const topo = C.p(uF, 0.345, FP + 0.008), cin = tronco.p(-VT * 0.25, 1.05, 0.018), n = vn([-1, 0, 0.05]), T = trilho([topo, vmx(topo, cin, 0.5), cin], [n, n, n], { alisa: 2 });
  add('Tira do coldre ao cinto', join([T.veste(plana(rect(T.L + 0.05, 0.05, 0.001).move(T.L / 2 - 0.012, 0), 0.003, { edge: 0.01 }), 0.004).group('fita')]), M); add('Fivela do coldre', fivela(0.036, { L: 0.05 }), M.plast, pousa(T.base(T.L * 0.42, 0, 0.007)));
  // porta-carregador duplo de pistola na frente
  const pc = cache('op-pp', 5, () => bolsoTampa(0.044, 0.122, 0.03, { cai: 0.05, lw: 0.018, rabo: 0.016, seed: 23, cintas: [-0.034] }));
  [[-0.052, 'fora'], [-0.002, 'meio'], [0.048, 'dentro']].forEach(([u, n2]) => add('Porta-carregador de perna ' + n2, pc, M, pousa(C.base(u, 0.232, FP + 0.0066))));
  add('Base dos porta-carregadores de perna', C.veste(plana(rect(0.165, 0.135, 0.008).move(-0.002, 0.232), 0.005, { edge: 0.011, b: 0.0015 }), FP + 0.0014), cordura());
  voltaCoxa(s, M);
}
function pernaEsquerda(M) { const s = 1, C = coxa[s], V = C.volta, uF = V * uPlaca[s];
  const pf = poligono([[-0.062, 0.1], [0.062, 0.1], [0.066, 0.15], [0.062, 0.33], [0.03, 0.348], [-0.03, 0.348], [-0.062, 0.33], [-0.066, 0.15]], 3);
  add('Placa da perna esquerda', join([C.veste(extrudeShape(pf, 0.006, { bevel: 0.0022 }).refine({ edge: 0.012 }).move(uF, 0, 0.003), FP + 0.0016).group('*'), C.veste(vivo(pf, 0.0035, 0.0034).move(uF, 0, 0), FP + 0.0016).group('vivo')]), M);
  add('Bolso da perna', cache('op-pg', 5, () => bolsoTampa(0.098, 0.178, 0.05, { cai: 0.075, cintas: [-0.03, -0.066], lw: 0.026, rabo: 0.02, seed: 25, bojo: 0.13 })), M, pousa(C.base(uF, 0.222, FP + 0.0074)));
  const topo = C.p(uF, 0.34, FP + 0.008), cin = tronco.p(VT * 0.25, 1.05, 0.018), n = vn([1, 0, 0.05]), T = trilho([topo, vmx(topo, cin, 0.5), cin], [n, n, n], { alisa: 2 });
  add('Tira da perna ao cinto', T.veste(plana(rect(T.L + 0.05, 0.05, 0.001).move(T.L / 2 - 0.012, 0), 0.003, { edge: 0.01 }), 0.004), M.fita); add('Fivela da perna ao cinto', fivela(0.036, { L: 0.05 }), M.plast, pousa(T.base(T.L * 0.42, 0, 0.007)));
  voltaCoxa(s, M);
  // faca na bainha
  const F2 = C.base(uF - 0.088, 0.26, FP + 0.0034);
  const lam = shape(smooth2([[-0.016, 0.02], [0.016, 0.02], [0.017, -0.06], [0.016, -0.1], [0.009, -0.123], [0, -0.13], [-0.009, -0.123], [-0.016, -0.1], [-0.017, -0.06]], 5, true));
  const bain = [extrudeShape(lam, 0.013, { bevel: 0.0032, bevelSegments: 3 }).move(0, 0, 0.0075).group('*'), extrudeShape(new Shape([lam.offset(0.0045).outer]).subtract(lam.offset(-0.001)), 0.004, { bevel: 0.0014 }).move(0, 0, 0.0075).group('*'), box(0.04, 0.026, 0.0165, { round: 0.003 }).move(0, 0.012, 0.0075).group('*')];
  for (const y of [-0.028, -0.062]) bain.push(extrudeShape(rect(0.042, 0.018, 0.002), 0.0185, { bevel: 0.0012 }).move(0, y, 0.0075).group('fita'));
  bain.push(join([torus(0.0075, 0.0016, { segments: 30, sides: 10 }).rotate(90, 0, 0), botao(0.0062)]).move(0, 0.012, 0.0162).group('metal'), join([torus(0.0075, 0.0016, { segments: 30, sides: 10 }).rotate(90, 0, 0), botao(0.0062)]).move(0, 0.047, 0.0175).group('metal'), plana(rect(0.02, 0.05, 0.002).move(0, 0.03), 0.0022, { vert: true }).move(0, 0, 0.0155).group('fita'));
  add('Bainha da faca', join(bain), { '*': plastico({ rough: 0.55, color: '#232426' }), fita: fita(), metal: metalEsc() }, pousa(F2));
  let cabo = lathe([[0, 0.125], [0.0095, 0.1245], [0.0125, 0.121], [0.0128, 0.116], [0.0108, 0.112], ...Array.from({ length: 9 }, (_, k) => [[0.0118, 0.109 - k * 0.0078], [0.0103, 0.1052 - k * 0.0078]]).flat(), [0.0116, 0.036], [0.0128, 0.033], [0.0128, 0.029], [0, 0.029]], { segments: 32, smooth: 30 }).scale(1.12, 1, 0.78);
  add('Faca', join([cabo.group('cabo'), box(0.05, 0.0045, 0.013, { round: 0.0015 }).move(0, 0.0275, 0).group('metal')]), { cabo: mat('rubber', { color: '#1a1a1c' }), metal: metalEsc() }, pousa(deslocado(F2, 0, 0, 0.0075)));
  // granada pendurada no cinto
  const gB = tronco.base(VT * 0.25 + 0.075, 0.985, 0.036), R2 = 0.0265;
  const corpo = lathe([[0, -0.066], [0.02, -0.066], [0.0225, -0.0645], [0.0235, -0.06], [0.0235, -0.056], [R2, -0.053], [R2, -0.046], [R2 - 0.0012, -0.045], [R2 - 0.0012, -0.043], [R2, -0.042], [R2, 0.03], [R2 - 0.0012, 0.031], [R2 - 0.0012, 0.033], [R2, 0.034], [R2, 0.04], [0.024, 0.044], [0.012, 0.047], [0.0115, 0.055], [0.0125, 0.056], [0.0125, 0.066], [0.009, 0.07], [0, 0.07]], { segments: 64, smooth: 28 });
  const colher = trilho([[0.004, 0.0735, 0], [0.016, 0.0735, 0], [0.0255, 0.069, 0], [0.0292, 0.056, 0], [0.0298, 0.03, 0], [0.0298, -0.012, 0]], [[0, 1, 0], [0.1, 1, 0], [0.7, 0.7, 0], [1, 0.1, 0], [1, 0, 0], [1, 0, 0]], { alisa: 6 });
  add('Granada', join([corpo.group('*'), colher.veste(plana(rect(colher.L, 0.013, 0.002).move(colher.L / 2, 0), 0.0016, { edge: 0.006 })).rotate(0, -60, 0).group('metal'), torus(0.0115, 0.0011, { segments: 40, sides: 10 }).rotate(90, 0, 0).move(-0.0085, 0.057, 0.0145).group('metal'), cylinder(0.0014, 0.032, { segments: 12 }).rotate(0, 0, 90).move(0, 0.0615, 0.0125).group('metal')]), { '*': mat({ color: '#3b3d40', rough: 0.46, metal: 0.35 }).layer('edgewear', { amount: 0.3, color: '#8b8d90', metal: 1, rough: 0.4 }).layer('scratch', { amount: 0.25 }).decal({ text: 'FUMAÇA', font: 'sans', at: [0, 0.006, R2], normal: [0, 0, 1], size: 0.03, color: '#8b8d90', wrap: 'cyl', radius: R2 }), metal: metalClaro() }, pousa(gB));
  add('Suporte da granada', join([extrudeShape(circle(R2 + 0.0035, 48).subtract(circle(R2 + 0.0006, 48)), 0.02, { axis: 'y', bevel: 0.0006 }).move(0, 0.012, 0).group('fita'), extrudeShape(circle(R2 + 0.0035, 48).subtract(circle(R2 + 0.0006, 48)), 0.02, { axis: 'y', bevel: 0.0006 }).move(0, -0.034, 0).group('fita'), plana(rect(0.036, 0.15, 0.003).move(0, 0.012), 0.004, { edge: 0.012 }).move(0, 0, -R2 - 0.007).group('*')]), M, pousa(gB));
}
function joelheira(s, M) { const C = joelho[s], n = s > 0 ? ' esquerda' : ' direita', V = C.volta, sim = (P) => shape(smooth2([...P, ...P.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 6, true));
  // base de espuma com asas onde as tiras prendem, e uma segunda camada no alto
  const base = sim([[0, 0.1], [0.034, 0.0985], [0.058, 0.09], [0.071, 0.07], [0.0705, 0.054], [0.0765, 0.046], [0.085, 0.036], [0.0835, 0.0205], [0.071, 0.011], [0.0635, 0.0015], [0.07, -0.008], [0.083, -0.0165], [0.0865, -0.031], [0.079, -0.042], [0.072, -0.056], [0.067, -0.075], [0.051, -0.0905], [0.03, -0.0965], [0, -0.0975]]), alto = sim([[0, 0.0925], [0.03, 0.091], [0.051, 0.083], [0.062, 0.066], [0.0615, 0.05], [0.0535, 0.045], [0.04, 0.0445], [0, 0.0445]]);
  const cap = sim([[0, 0.0762], [0.034, 0.0755], [0.0478, 0.0685], [0.0545, 0.054], [0.0525, 0.036], [0.0445, 0.018], [0.0405, 0.002], [0.0432, -0.0135], [0.0515, -0.03], [0.0562, -0.0445], [0.0535, -0.06], [0.0415, -0.0725], [0.026, -0.0762], [0, -0.0768]]), arco = (x, y) => 0.0105 * (1 - Math.min(1, (x / 0.09) ** 2)) * (1 - Math.min(1, (y / 0.115) ** 2));
  const bota = (m, off) => m.warp((v) => C.p(v.x, v.y, v.z + off + arco(v.x, v.y)));
  add('Base da joelheira' + n, join([bota(extrudeShape(base, 0.0105, { bevel: 0.0038, bevelSegments: 3 }).refine({ edge: 0.0078 }).displace((v) => 0.0011 * noise(v.x * 42, v.y * 42, 3 + s)).move(0, 0, 0.00525), FP).group('*'), bota(extrudeShape(alto, 0.0075, { bevel: 0.0032, bevelSegments: 3 }).refine({ edge: 0.0078 }).displace((v) => 0.0009 * noise(v.x * 50, v.y * 50, 9 + s)).move(0, 0, 0.00375), FP + 0.0088).group('*'), bota(vivo(base, 0.0062, 0.0027), FP).group('vivo'), bota(vivo(base.offset(-0.0075), 0.0106, 0.00045), FP).group('vivo'), bota(vivo(alto.offset(-0.0045), 0.0077, 0.0004), FP + 0.0088).group('vivo')]), M);
  const pl = mat('plastic', { color: '#303136', rough: 0.44 }).layer('edgewear', { amount: 0.4, color: '#85878c', metal: 0, rough: 0.45 }).layer('scratch', { amount: 0.45, scale: 2 }).layer('dust', { amount: 0.16, color: '#6f7072' });
  // calota: domo liso, canaleta e friso na borda
  const zc = FP + 0.0086, dom = calota(cap, [[0, 0.0262], [0.2, 0.0258], [0.4, 0.0244], [0.58, 0.0219], [0.74, 0.0182], [0.86, 0.0139], [0.905, 0.0117], [0.922, 0.0113], [0.938, 0.0121], [0.962, 0.0124], [0.983, 0.0109], [1.0, 0.0078], [1.0, -0.001]], { nt: 132, nr: 44 }); add('Joelheira' + n, bota(dom, zc), pl);
  // rasgos com parafuso no alto e marcas embaixo
  const alt = (x, y) => { let q = 0; const o = cap.outer, a0 = Math.atan2(y, x); for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], d = [Math.cos(a0), Math.sin(a0)], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-12) continue; const t = (a[0] * e[1] - a[1] * e[0]) / den, w = (a[0] * d[1] - a[1] * d[0]) / den; if (t > 0 && w >= -1e-6 && w <= 1 + 1e-6) q = Math.max(q, t); } const r = Math.hypot(x, y) / q, P2 = [[0, 0.0262], [0.2, 0.0258], [0.4, 0.0244], [0.58, 0.0219], [0.74, 0.0182], [0.86, 0.0139], [0.905, 0.0117], [1, 0.0078]]; let k = 0; while (k < P2.length - 2 && P2[k + 1][0] < r) k++; return lerp(P2[k][1], P2[k + 1][1], clamp((r - P2[k][0]) / (P2[k + 1][0] - P2[k][0]), 0, 1)); };
  const pe = (x, y, g) => { const e = 0.003, p = (a, b) => C.p(a, b, zc + arco(a, b) + alt(a, b)), c = p(x, y), X = vn(vs(p(x + e, y), p(x - e, y))), Y2 = vs(p(x, y + e), p(x, y - e)), z = vn(vx(X, Y2)), up = vx(z, X); return deslocado([...X, 0, ...up, 0, ...z, 0, ...c, 1], 0, 0, 0, g); }, FE = [], FM = [];
  for (const k of [1, -1]) { const B = pe(k * 0.0365, 0.0525, k * -34); FE.push(extrudeShape(rect(0.0078, 0.0172, 0.0038), 0.0016, { bevel: 0.0003 }).move(0, 0, -0.0005).transform(B)); FM.push(join([lathe([[0, 0.0021], [0.0022, 0.0021], [0.0031, 0.0012], [0.0033, 0], [0, 0]], { segments: 26 }).rotate(90, 0, 0).subtract(box(0.0046, 0.0009, 0.0012).move(0, 0, 0.0021))]).move(0, 0.0028, 0.0002).transform(B)); const B2 = pe(k * 0.039, -0.0545, k * 38); FE.push(extrudeShape(rect(0.0036, 0.0118, 0.0017), 0.0014, { bevel: 0.0003 }).move(0, 0, -0.0004).transform(B2)); }
  add('Rasgos da joelheira' + n, join(FE), mat({ color: '#0d0d0e', rough: 0.85 })); add('Parafusos da joelheira' + n, join(FM), metalEsc());
  // tiras elásticas com regulador, da asa até atrás
  YJ.forEach((y, k) => { const nn = n + (k ? ' de baixo' : ' de cima'); add('Tira da joelheira' + nn, C.veste(estufa(plana(rect(V - 0.128, 0.026, 0.001).move(V / 2, y), 0.0024, { edge: 0.008 }), 0.05, 0.0008), FP - 0.0002), M.fita); add('Fivela da joelheira' + nn, join([passador(0.0265, 0.0125).transform(C.base(0.098, y, FP + 0.0014)), passador(0.0265, 0.0125).transform(C.base(-0.098, y, FP + 0.0014))]), M.plast); });
}
function pernas() { const M = matsBolso(); cinturao(M); pernaDireita(M); pernaEsquerda(M); for (const s of [1, -1]) joelheira(s, M); }
