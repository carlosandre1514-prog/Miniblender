/* ---------- pistola da coxa: Glock 17 completa, com ferrolho, cano, gatilho e carregador que se mexem. mm, x = 0 na frente do ferrolho, y = 0 no eixo do cano ---------- */
const GK = (() => {
  const caixa = (x0, x1, y0, y1, w, o = {}) => box(Math.abs(x1 - x0), Math.abs(y1 - y0), w, o.r ? { round: o.r, roundSeg: 2 } : {}).move((x0 + x1) / 2, (y0 + y1) / 2, o.z ?? 0),
    chapa = (p, t, o = {}) => extrudeShape(o.r ? shape(p).round(o.r) : shape(p), t, { bevel: Math.min(o.b ?? 0.6, t * 0.45), bevelSegments: o.seg ?? 2 }).move(0, 0, o.z ?? 0),
    barra = (s, x0, x1, b = 0) => extrudeShape(s, x1 - x0, { bevel: b, bevelSegments: 2 }).rotate(0, -90, 0).move((x0 + x1) / 2, 0, 0),
    torno = (p, y = 0, seg = 40) => lathe([[0, p[0][0]], ...p.map(([x, r]) => [Math.max(r, 0.001), x]), [0, p[p.length - 1][0]]], { segments: seg }).rotate(0, 0, -90).move(0, y, 0),
    dois = (f) => join([f(1), f(-1)]), pino = (x, y, r, w) => cylinder(r, w, { segments: 24, bevel: Math.min(0.35, r * 0.25) }).rotate(90, 0, 0).move(x, y, 0);
  // origem no centro do cabo, nos eixos da arma, em metros
  const C = [-158, -70], g = (...L) => join(L.flat()).move(-C[0], -C[1], 0).scale(0.001);
  return { caixa, chapa, barra, torno, dois, pino, g, C, na: (x, y, z = 0) => [(x - C[0]) / 1000, (y - C[1]) / 1000, z / 1000] };
})();
const glock = cache('operador-glock', 1, () => {
  const { caixa, chapa, barra, torno, dois, pino, g } = GK, P = {};
  // ferrolho oco, com janela de ejeção, estrias, extrator e face
  let f = barra(shape([[-12.75, -12.4], [12.75, -12.4], [12.75, 5.6], [9.9, 10.3], [-9.9, 10.3], [-12.75, 5.6]]).round(0.7), -186, 0, 0.5);
  f = f.subtract(dois(() => chapa([[-7, 12], [3, 12], [3, 5]], 60, { b: 0 }).subtract(caixa(-20, 10, -30, 30, 0.1, { z: 60 }))).intersect(caixa(-1.2, 4, 9.6, 14, 40)));
  f = f.subtract(chapa([[-99.4, -1.8], [-64, -1.8], [-64, 20], [-99.4, 20]], 22, { b: 0, z: 2.9 }), chapa([[-99.4, -1.8], [-64, -1.8], [-64, 7], [-99.4, 7]], 8, { r: 1.2, b: 0, z: 13.6 }),
    torno([[-70, 8.4], [-14, 8.4], [-13, 7.25], [2, 7.25]], 0, 56), caixa(-99.4, -62, -13, 10.6, 18.6), torno([[-70, 6.6], [-6, 6.6], [-5.6, 4.7], [2, 4.7]], -9.4), caixa(-70, -8, -14, -6.4, 15.6), caixa(-190, -98, -14, -5.8, 17.4), caixa(-190, -60, -14, -9.4, 21.4),
    dois((s) => join(Array.from({ length: 11 }, (_, k) => box(1.35, 15.1, 1.5).move(-178.4 + k * 2.8, -2.2, s * 12.75)))), caixa(-123.4, -99, -0.7, 5, 3, { z: 12.6 }));
  P.ferrolho = g(f.bevel({ width: 0.35, segments: 2, angle: 32 }), chapa([[-122.8, -0.3], [-101, -0.3], [-98.2, 0.5], [-98.2, 3.4], [-101, 4.5], [-122.8, 4.5]], 3, { r: 0.5, b: 0.35, z: 11.75 }));
  P.face = g(caixa(-103, -99.2, -5.4, 9.4, 17).subtract(torno([[-101, 5.1], [-98, 5.1]])), torno([[-101.4, 1.1], [-100.8, 1.1]], 0, 20));
  P.miras = g(chapa([[-184.4, 9.8], [-184.4, 15.6], [-183.6, 16.4], [-180.6, 16.4], [-170.8, 12.4], [-170.8, 9.8]], 20.4, { r: 0.4, b: 1.2 }).subtract(caixa(-190, -165, 12.6, 20, 3.9)), chapa([[-20.8, 9.8], [-20.2, 15.6], [-19.6, 16.2], [-16.6, 16.2], [-13.4, 9.8]], 4.1, { r: 0.3, b: 0.35 }),
    barra(shape([[-9.4, -11.6], [9.4, -11.6], [9.4, 4.4], [6.4, 7], [-6.4, 7], [-9.4, 4.4]]).round(1), -187.2, -184.6, 0.5));
  const u = shape([[-3.1, 3.2], [-3.1, -0.9], [3.1, -0.9], [3.1, 3.2]]).subtract(shape([[-2.2, 4], [-2.2, 0], [2.2, 0], [2.2, 4]]));
  P.pontos = g(cylinder(1.25, 0.5, { segments: 24, bevel: 0.1 }).rotate(0, 0, 90).move(-20.7, 14.1, 0), extrudeShape(u, 0.5, { bevel: 0.1 }).rotate(0, 90, 0).move(-184.6, 13, 0));
  // cano com alma e boca recuada, bloco da câmara e guia da mola
  const alma = [[0, -68], [6.9, -68], [6.9, 0.8], [6, 1.6], [5.4, 1.6], [4.55, 0.6], [4.5, -50], [0, -50]];
  let bloco = chapa([[-98.6, -6.6], [-66, -6.6], [-64.8, -5.2], [-64.8, 10.2], [-98.6, 10.2]], 17.2, { r: 0.4, b: 1.2, seg: 3 }).union(chapa([[-98, -6], [-74, -6], [-78, -15.4], [-88, -15.4], [-94, -9]], 9, { r: 1, b: 0.5 }));
  bloco = bloco.subtract(torno([[-100, 5], [-79.6, 4.95], [-78, 4.5], [-64, 4.5]]));
  P.cano = g(lathe(alma, { segments: 48 }).rotate(0, 0, -90), bloco);
  P.guia = g(torno([[-74, 3.1], [-4.4, 3.1], [-4, 4.4], [-1.4, 4.4], [-1, 4], [-1, 2.2], [-2.6, 2.1]], -9.4, 32));
  // armação de polímero esculpida: caixa, punho com apoio dos dedos, rabo de castor e guarda-mato
  const mm = (pts, w, r, q = 1.2) => sdf.extrude(shape(pts).round(q), w, r);
  let A = mm([[-4.4, -12.2], [-4.4, -22], [-6.8, -25.8], [-52, -27.6], [-60, -31.6], [-70, -34.4], [-126, -34.4], [-150, -32], [-186.6, -20], [-187.4, -12.2]], 28.4, 3.2);
  const costas = smooth2([[-184, -25], [-178, -34], [-176.4, -44], [-178.8, -54], [-184, -66], [-190, -79], [-195.6, -92], [-199.6, -105], [-201, -115.4]], 6), frente = smooth2([[-147.2, -117.2], [-145.6, -108], [-142.4, -98], [-138.2, -90.4], [-133.6, -86.4], [-134.6, -78], [-132, -69], [-127, -64.6], [-126.8, -57], [-123.6, -46], [-119.6, -36], [-118, -29]], 6);
  A = A.add(mm([...costas, ...frente], 30, 8.4, 0.8), 3.4).add(mm([[-150, -9], [-186, -9], [-191.6, -13.4], [-193.4, -17.4], [-191.4, -21.4], [-183, -27.4], [-176, -36], [-150, -40]], 23, 4.6, 4.5), 3);
  A = A.add(mm([[-55, -26], [-58.4, -34], [-60.8, -46], [-61.6, -57], [-64.6, -61.2], [-72, -62.4], [-100, -61], [-113, -58.4], [-126, -58], [-126, -30]], 16.6, 3.4, 6), 2.6).sub(sdf.extrude(shape([[-65.4, -34.6], [-67.6, -46], [-69, -54], [-73.4, -57], [-98, -55.6], [-109, -52.4], [-115.6, -45.6], [-117, -34.6]]).round(4.4), 60, 0), 1.4);
  for (const s of [1, -1]) A = A.sub(sdf.ellipsoid(19, 9.4, 4).rotate(0, 0, 12).move(-143, -38, s * 17.6), 1.6);
  let a = A.and(sdf.box(260, 140, 60, 0).move(-100, -82.3, 0), 0.3).mesh({ res: 0.45 }).decimate(0.16, { error: 0.0006 }).shade(38);
  a = a.subtract(caixa(-30.4, -25.4, -30, -23.6, 40), dois((s) => chapa([[-49, -16.6], [2, -16.6], [2, -20.4], [-49, -20.4]], 6, { r: 0.4, b: 0, z: s * 15.4 })), caixa(-190, -6, -16, -10, 18.4), caixa(-72, -7, -21, -10, 14.4), caixa(-113, -66, -37, -14, 11), box(34.8, 210, 23, { round: 2 }).rotate(0, 0, -21.4).move(-169.4, -92.7, 0));
  P.arm = g(a.refine({ edge: 4 }).warp((v) => [v.x, v.y, v.z * (1 + 0.035 * Math.exp(-(((v.y + 82) / 34) ** 2)) * Math.max(0, 1 - ((v.x + 165) / 60) ** 2))]));
  P.pinos = g(pino(-91.4, -21.4, 2.1, 28.9), pino(-83.4, -17.6, 1.5, 28.9), pino(-163.4, -23.6, 1.5, 27.2));
  P.bloco = g(caixa(-100, -72, -19, -12.2, 16.4, { r: 0.6 }).subtract(caixa(-96, -76, -30, 0, 9.6)), chapa([[-172, -16], [-172, -8.4], [-151, -7.2], [-150, -8.6], [-160, -13], [-162, -16]], 1.4, { b: 0.2, z: -7.2 }));
  // comandos
  P.com = g(dois((s) => chapa([[-71.6, -15], [-66.4, -15], [-66.4, -20], [-71.6, -20]], 2.2, { r: 0.5, b: 0.4, z: s * 14 })), chapa([[-116.6, -14], [-111, -13.2], [-88, -14.4], [-88, -17], [-104, -18.2], [-110, -19.4], [-116.6, -18.8]], 1.7, { r: 0.7, b: 0.4, z: -14.9 }), chapa([[-117, -13.6], [-109.6, -13.2], [-109.6, -15], [-117, -15.4]], 4, { r: 0.4, b: 0.4, z: -15.6 }));
  P.botao = g(chapa([[-129.6, -38.4], [-120.4, -36.4], [-122.4, -47], [-124.4, -50.4], [-131.4, -50.6]], 31.6, { r: 1.6, b: 0.9, seg: 3 }).subtract(caixa(-140, -110, -60, -30, 27.6, { z: 2 })));
  P.gat = g(chapa([...smooth2([[-87.4, -19], [-86.2, -27], [-87.6, -33], [-88.9, -39], [-88.9, -44.6], [-87, -49.6], [-84.6, -53]], 5), [-85, -54.6], [-87.4, -55], ...smooth2([[-91, -52.4], [-94.6, -46.6], [-96.4, -40], [-96.6, -33], [-96, -27], [-95.4, -19]], 5)], 7.4, { r: 0.7, b: 1.3, seg: 3 }).subtract(caixa(-92.6, -80, -48.4, -35, 3)),
    chapa([...smooth2([[-86.4, -35.4], [-87.3, -39.6], [-87.3, -44], [-86, -47.8]], 5), [-88.4, -48.2], [-93, -46], [-93.4, -36]], 2.5, { r: 0.4, b: 0.6, seg: 3 }));
  // carregador de 17 tiros
  const e = 21.4, T = (m) => m.rotate(0, 0, -e).move(-156.6, -60, 0);
  let tubo = caixa(-16.6, 16.6, -60, 46, 21.6, { r: 1.6 }).union(dois((s) => chapa([[-16, 40], [9, 40], [6, 51.4], [-16, 51.4]], 3.2, { r: 1, b: 0.9, z: s * 7.2 })), caixa(-16.4, -13, 40, 51, 15, { r: 0.8 })).subtract(caixa(-15, 15, 30, 60, 11.6));
  P.carr = g(T(tubo.bevel({ width: 0.3, segments: 2, angle: 45 })), T(chapa([[-23.4, 1.4], [27.4, 1.4], [29.6, -1.4], [28, -5.8], [-22, -5.8], [-24.6, -2]], 30.6, { r: 1.2, b: 2, seg: 3 }).rotate(0, 0, e + 0.6).move(2.4, -59.6, 0)));
  const est = lathe([[0, 0], [4.6, 0], [4.96, 0.6], [4.96, 1.2], [4.4, 1.4], [4.4, 2.4], [4.95, 3], [4.84, 18.8], [4.7, 19.15], [0, 19.15]], { segments: 28 }), pro = lathe([[0, 17], [4.51, 17], [4.51, 21.6], [4.1, 24.6], [3, 27.2], [1.6, 28.9], [0, 29.7]], { segments: 28 }), bala = (m, x, y, z, r) => m.rotate(0, 0, -90).rotate(0, 0, r).move(x, y, z);
  P.est = g(T(bala(est, -14.6, 47.6, 0, e - 4)), T(bala(est, -15, 39.6, 4.2, e - 6))); P.bal = g(T(bala(pro, -14.6, 47.6, 0, e - 4)), T(bala(pro, -15, 39.6, 4.2, e - 6)));
  // cápsula vazia que sai pela janela
  P.caps = g(bala(est, -99, 0, 0, 0));
  return P; });
/** põe a pistola na cena com o centro do cabo em o e os eixos x (cano) e y (cima); devolve o nó dela */
function poePistola(o, x, y) {
  const { na } = GK, P = glock, z = V.cross(x, y), R = [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, ...o, 1], q = pousa(R), at = (p) => va(o, va(vm(x, p[0]), va(vm(y, p[1]), vm(z, p[2]))));
  const poli = mat('plastic', { color: '#2c2c30', rough: 0.58, grain: 0.7 }).layer('edgewear', { amount: 0.15, color: '#5b5c60', metal: 0, rough: 0.5 }), nitr = mat({ color: '#45464a', rough: 0.42, metal: 0.65 }).layer('edgewear', { amount: 0.25, color: '#a9adb1', metal: 1, rough: 0.32 }).layer('scratch', { amount: 0.12 }), aco = mat('steel', { color: '#74787b' });
  const p = (n, m, M) => addFixa('Pistola ' + n, m, M, q).name;
  p('armação', P.arm, poli); p('pinos', P.pinos, poli); p('comandos', P.com, nitr); p('bloco', P.bloco, aco); p('guia', P.guia, poli);
  const eixo = (n, c, L) => joint(n, at(na(...c)), L, { rotate: q.rotate }).name;
  const nos = [eixo('Ferrolho da pistola', [-100, 0], [p('ferrolho', P.ferrolho, nitr), p('face', P.face, aco), p('miras', P.miras, poli), p('pontos', P.pontos, mat({ color: '#f1f0ea', rough: 0.5 }))]), eixo('Cano da pistola', [-4, 0], [p('cano', P.cano, aco)]), eixo('Gatilho da pistola', [-91.4, -21.4], [p('gatilho', P.gat, poli)]), eixo('Retém da pistola', [-126, -43], [p('botão', P.botao, poli)]),
    eixo('Carregador da pistola', [-156.6, -60], [p('carregador', P.carr, poli), p('estojos', P.est, mat('brass')), p('balas', P.bal, mat('copper'))]), eixo('Cápsula da pistola', [-89, 0], [p('cápsula', P.caps, mat('brass'))])];
  joint('Pistola', o, [...nos, 'Pistola armação', 'Pistola pinos', 'Pistola comandos', 'Pistola bloco', 'Pistola guia'], { loose: true, rotate: q.rotate });
}
