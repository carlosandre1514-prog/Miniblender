// Acessórios do Doca 7, em milímetros. Uma peça por linha de p(): p('nome', 'material', malhas).
// Cada peça nasce no próprio encaixe: mira = topo do trilho; boca = começo da rosca; de baixo e de lado = face do trilho.
// Pentes, canos e coronhas nascem no lugar da arma (cano em y=0, z=0, boca para +X).
const g = gun('Acessórios', { finish: 'Oxidado', stock: 'Preto', wear: 0 });
const M = {}; // medidas que o jogo usa
let vez = 0;
const p = (id, mat, ...L) => g.part(`${id}|${mat}|${vez++}`, L.flat(3).filter(Boolean), { color: '#777777' });
const T = (q, o = {}) => g.turn(q, { seg: 32, ...o });
const cil = (r, h, o = {}) => cylinder(r, h, { segments: 28, bevel: 0.6, ...o });
const deY = (m, x, y, z) => m.move(x, y, z); // cilindro em pé
const deZ = (r, h, x, y, z, o) => cil(r, h, o).rotate(90, 0, 0).move(x, y, z);
const deX = (r, h, x, y, z, o) => cil(r, h, o).rotate(0, 0, 90).move(x, y, z);
const rec = (r, h, dentes = 28, d = 0.7) => extrudeShape(gearShape({ teeth: dentes, radius: r, depth: d }), h, { axis: 'y', bevel: 0.4, bevelSegments: 1 }).move(0, -h / 2, 0); // botão recartilhado em pé
const S = [1, -1];

/* ---------- garras de trilho ---------- */
const garra = (x0, x1, o = {}) => {
  const c = g.plate([[x0, -6.4], [x1, -6.4], [x1, 4], [x1 - 2, o.h ?? 6], [x0 + 2, o.h ?? 6], [x0, 4]], o.w ?? 27, { b: 1 }).subtract(g.box(x0 - 5, x1 + 5, -9, 0, 21.4), g.box(x0 - 5, x1 + 5, -12, -5, 17));
  const m = (x0 + x1) / 2;
  return join([c, ...(o.alavanca ? [g.plate([[m - 15, -5], [m + 9, -5.6], [m + 15, -3], [m + 15, 1], [m + 6, 3.6], [m - 15, 1.6]], 3.4, { r: 1.4, b: 0.8, z: 15.4 }), deZ(5, 5, m + 8, -1, 15.6)] : (o.furos ?? [m]).map((x) => join([deZ(4.6, 3.6, x, -2.4, 14.6), g.screw(x, -2.4, 16.2, 3.2, 'slot', 20)])))]);
};
const baixo = (m) => m.rotate(180, 0, 0); // garra virada para o trilho de baixo
const lado = (m) => m.rotate(90, 0, 0); // garra virada para o trilho da direita (+Z)

/* =============================== MIRAS =============================== */
/* ponto vermelho em tubo, sobre calço */
{
  const y = 34;
  p('m_ponto', 'anodizado', T([[-31, 15.6], [-30, 17], [-22, 17], [-21, 16], [20, 16], [21, 17.4], [30, 17.4], [31, 16.4]], { y, bore: 13.4, seg: 44 }),
    g.plate([[-20, 5], [20, 5], [17, 12], [13, 20], [-13, 20], [-17, 12]], 17, { r: 1.4, b: 1.2 }).subtract(g.turn([[-40, 14], [40, 14]], { y, seg: 32 }), g.plate([[-9, 8], [9, 8], [6, 15], [-6, 15]], 40, { r: 1.6, b: 0 })),
    garra(-22, 22, { furos: [-11, 11] }));
  p('m_ponto', 'polimero', rec(8, 9).move(2, y + 20.5, 0), rec(8, 8).rotate(90, 0, 0).move(2, y, 20), T([[-35, 14.4], [-34, 18], [-30.6, 18], [-30.4, 16]], { y, bore: 13.4, seg: 44 }));
  p('m_ponto', 'aco', [cil(9.6, 2.6).move(2, y + 16.4, 0), deZ(9.6, 2.6, 2, y, 16.2), g.screw(2, y, 24, 5.4, 'slot', 0)]);
  M.m_ponto = { alt: y, vidro: { x: 12, r: 13.5 }, tipo: 1, atras: 0.13 };
}
/* ponto vermelho de estojo largo, do tipo lateral dos fuzis de origem russa */
{
  const y = 33;
  const casca = g.bar(rect(38, 36, 7), -34, 30, { y: y + 1, b: 1.2 }).subtract(g.bar(rect(31, 29, 5), -60, 60, { y: y + 1 }), g.plate([[-60, y - 2], [-20, y + 26], [-60, y + 26]], 60, { b: 0 }));
  p('m_russa', 'aco', casca, g.plate([[-30, 4], [27, 4], [27, 12], [22, 17], [-28, 17], [-30, 12]], 25, { r: 2, b: 1.2 }), garra(-28, 25, { alavanca: true }));
  p('m_russa', 'polimero', g.box(-24, 14, y + 18, y + 23, 16, { r: 2 }), rec(6.4, 9).move(-6, y + 25, 0), deX(6.6, 22, 0, 12, 15, { bevel: 1 }), deX(7.4, 5, -13, 12, 15));
  p('m_russa', 'aco', g.screw(18, 12, 13.4, 3.4, 'slot', 60));
  M.m_russa = { alt: y + 1, vidro: { x: 16, w: 15.6, h: 14.6, k: 5 }, tipo: 2, atras: 0.135 };
}
/* holográfica: janela larga com capa de aço em volta */
{
  const y = 36;
  const base = g.plate([[-48, 4], [46, 4], [46, 14], [40, 19], [-40, 19], [-48, 15]], 40, { r: 2.4, b: 2 });
  const capa = g.bar(rect(50, 40, 8), 8, 42, { y: y - 1, b: 1 }).subtract(g.bar(rect(43, 34, 6), -60, 60, { y: y - 1 }), g.box(-60, 60, -20, 13, 90));
  p('m_holo', 'anodizado', base, garra(-46, 40, { alavanca: true }), capa);
  p('m_holo', 'polimero', g.bar(rect(40, 30, 5), 12, 38, { y, b: 0.8 }).subtract(g.bar(rect(33, 25, 4), -60, 60, { y: y + 1 })), g.box(-46, -4, 17.6, 21, 30, { r: 1.4 }), S.map((s) => g.box(-49.4, -46, 7, 14, 9, { z: 7.6 * s, r: 1.2 })), deX(8.4, 5, 47, 11, 9), deX(8.4, 5, 47, 11, -9));
  p('m_holo', 'aco', S.map((s) => [g.screw(14, 24, 25 * s, 2.6, 'torx', 0), g.screw(36, 24, 25 * s, 2.6, 'torx', 0), g.screw(-30, 11, 20 * s, 2.8, 'torx', 0)]));
  M.m_holo = { alt: y + 1, vidro: { x: 25, w: 16.6, h: 12.6, k: 4 }, tipo: 3, atras: 0.14 };
}
/* lupa 3x com charneira: na posição 1x ela tomba para a direita */
{
  const y = 37;
  p('m_lupa', 'anodizado', T([[-36, 18.6], [-35, 20], [-20, 20], [-18, 17.4], [16, 17.4], [18, 19], [31, 19], [32, 18]], { y, seg: 48 }).subtract(T([[-40, 15.8], [-28, 15.2]], { y, seg: 40 }), T([[25, 15.6], [40, 16.4]], { y, seg: 40 })),
    g.plate([[-14, 9], [14, 9], [12, 22], [-12, 22]], 15, { r: 1.6, b: 1 }), rec(6, 6).move(0, y + 19, 0));
  p('m_lupa', 'lente_azul', T([[26, 0.01], [27, 9], [28, 15.4]], { y, seg: 32 }));
  p('m_lupa', 'polimero', T([[-17, 17.6], [-16, 18.8], [2, 18.8], [3, 17.6]], { y, bore: 16.8, seg: 40 }));
  p('m_lupa_base', 'anodizado', garra(-20, 20, { alavanca: true }), g.plate([[-15, 5], [15, 5], [13, 10], [-13, 10]], 24, { b: 1 }));
  p('m_lupa_base', 'aco', deX(3.2, 34, 0, 9, 13));
  M.m_lupa = { alt: y, lente: [-30, 15.2], ocular: [-35.6, 15.6, 20.4], eixo: [9, 13], zoom: 3 };
}
/* 4x prismática compacta */
{
  const y = 38;
  const corpo = T([[-74, 18.4], [-73, 20], [-62, 20], [-60, 18.6], [-40, 18.6], [-36, 20.4], [-4, 20.4], [4, 17], [34, 17.4], [44, 20.6], [71, 20.6], [72, 19.6]], { y, seg: 48 })
    .union(g.plate([[-38, y - 6], [0, y - 6], [4, y + 6], [-4, y + 21], [-34, y + 21], [-40, y + 10]], 37, { r: 3, b: 3 }), g.plate([[-56, 6], [30, 6], [24, y - 12], [-44, y - 12]], 15, { r: 2, b: 1.4 }))
    .subtract(T([[-80, 16.4], [-64, 15.4]], { y, seg: 40 }), T([[60, 17], [80, 18]], { y, seg: 40 }), g.plate([[-34, 11], [-8, 11], [-8, 19], [-34, 19]], 60, { r: 2, b: 0 }));
  p('m_4x', 'anodizado', corpo, garra(-54, 28, { furos: [-38, 12] }));
  p('m_4x', 'anodizado', rec(7, 6).move(-19, y + 23, 0), rec(7, 6).rotate(90, 0, 0).move(-19, y, 21), T([[-58, 18.8], [-57, 21], [-46, 21], [-45, 18.8]], { y, bore: 17.6, seg: 40 }));
  p('m_4x', 'fibra', g.box(4, 42, y + 16.4, y + 19.2, 4.4, { r: 1.2 }));
  p('m_4x', 'lente_ambar', T([[60.6, 0.01], [62, 9], [64, 16.8]], { y, seg: 32 }));
  M.m_4x = { alt: y, lente: [-68, 15.4], ocular: [-73.4, 15.8, 20.6], zoom: 4, reticulo: 2, capa: '#ffb04a' };
}
/* 2x prismática baixa, para submetralhadora */
{
  const y = 33;
  p('m_2x', 'anodizado', T([[-42, 18.6], [-41, 20], [-30, 20], [-28, 17], [22, 17], [24, 18.6], [41, 18.6], [42, 17.6]], { y, seg: 48 }).union(g.plate([[-20, y - 4], [14, y - 4], [16, y + 8], [10, y + 19], [-16, y + 19], [-22, y + 8]], 34, { r: 3, b: 2.6 }), g.plate([[-26, 5], [24, 5], [20, y - 10], [-22, y - 10]], 16, { r: 2, b: 1.4 }))
    .subtract(T([[-50, 16.8], [-32, 16.2]], { y, seg: 40 }), T([[33, 15], [50, 16]], { y, seg: 40 })), garra(-28, 26, { furos: [-14, 12] }));
  p('m_2x', 'polimero', rec(6.4, 6).move(-3, y + 21, 0), rec(8, 9).rotate(90, 0, 0).move(-3, y, 20));
  p('m_2x', 'lente_azul', T([[34, 0.01], [35, 8], [37, 14.8]], { y, seg: 32 }));
  M.m_2x = { alt: y, lente: [-36, 16], ocular: [-41.4, 16.4, 20.4], zoom: 2, reticulo: 3, capa: '#6aa8ff' };
}
/* luneta soviética de fuzil: 4x, com o suporte que prende na lateral da caixa. y = topo da tampa da caixa */
{
  const y = 46;
  p('m_pso', 'verde_russo', T([[-92, 17.6], [-91, 19], [-66, 19], [-60, 14], [18, 14], [30, 17], [44, 18.4], [70, 18.4]], { y, seg: 48 }).union(g.box(-34, 8, y - 16, y + 15, 30, { r: 4 })).subtract(T([[-98, 15.4], [-82, 14.6]], { y, seg: 40 })),
    T([[70, 19.4], [71, 20], [116, 20], [117, 19.2]], { y, bore: 17.6, seg: 44 }), rec(13, 9, 36).move(-13, y + 20, 0), rec(13, 8, 36).rotate(90, 0, 0).move(-13, y, 19), cil(10, 3).move(-13, y + 26, 0),
    // braço que desce pela esquerda até a caixa
    g.bar(shape([[-6, y - 13], [6, y - 13], [6, y - 22], [-9, y - 26], [-21, y - 34], [-25, -26], [-25, -52], [-18.4, -52], [-18.4, -22], [-15, y - 41], [-7, y - 34], [-6, y - 26]]), -52, 26, { b: 0.8 }).subtract(g.plate([[-38, -16], [10, -16], [10, 0], [-38, 0]], 90, { r: 3, b: 0 })));
  p('m_pso', 'borracha', T([[-104, 20.6], [-102.6, 21.6], [-97, 20.8], [-92, 19.6], [-88, 19.4]], { y, bore: 17, seg: 44 }));
  p('m_pso', 'aco', g.plate([[-46, -40], [16, -40], [16, -34], [-46, -34]], 5, { r: 1.5, b: 0.8, z: -26 }), g.plate([[-20, -46], [-14, -30], [14, -30], [18, -34], [18, -40], [-12, -40]], 4, { r: 1.5, b: 0.8, z: -29 }), deZ(6, 6, -14, -36, -29), T([[8, 6.4], [9, 7.4], [24, 7.4], [25, 6.6]], { y: y - 8, z: 16 }));
  p('m_pso', 'lente_ambar', T([[82, 0.01], [83, 9], [85, 17.7]], { y, seg: 32 }));
  M.m_pso = { alt: y, lente: [-86, 14.6], ocular: [-91.4, 15.2, 19.4], zoom: 4, reticulo: 4, capa: '#ffc36a' };
}
/* lunetas de tubo: ocular, anel de aumento, torres, objetiva e suporte */
const luneta = (id, o) => {
  const { y, x0, x1, obj, ocu = 21.5, tubo = 15, torre = 1, base = true, sol = 0, mat = 'anodizado', anel = true } = o, L = x1 - x0, kx = o.kx ?? x0 + L * 0.5;
  p(id, mat, T([[x0, ocu - 1.6], [x0 + 1, ocu], [x0 + 30, ocu], [x0 + 32, ocu - 1], [x0 + 50, ocu - 1.4], [x0 + 62, tubo + 1], [x0 + 66, tubo], [x1 - 78, tubo], [x1 - 44, obj], [x1 - 1, obj], [x1, obj - 1]], { y, seg: 56 }).union(g.box(kx - 20, kx + 20, y - tubo - 3, y + tubo + 3, tubo * 2 + 6, { r: 5 }))
    .subtract(T([[x0 - 5, ocu - 4.6], [x0 + 11, ocu - 5.4]], { y, seg: 40 }), T([[x1 - 14, obj - 3], [x1 + 5, obj - 2]], { y, seg: 48 })),
    [[0, 1, 0], [90, 1, 0], ...(o.foco ? [[-90, 1, 0]] : [])].map(([a]) => join([cil(12.6 * torre, 4, { segments: 36 }).move(0, tubo + 4, 0), rec(12 * torre, 13 * torre, 40).move(0, tubo + 5 + 7 * torre, 0), cil(8 * torre, 1.4).move(0, tubo + 5.6 + 13.4 * torre, 0)]).rotate(a, 0, 0).move(kx, y, 0)));
  if (anel) p(id, 'polimero', extrudeShape(gearShape({ teeth: 44, radius: ocu + 0.8, depth: 0.8 }), 13, { bevel: 0.4, bevelSegments: 1 }).rotate(0, 90, 0).move(x0 + 41, y, 0), o.alavanca && g.plate([[x0 + 37, y + ocu - 2], [x0 + 45, y + ocu - 2], [x0 + 43.6, y + ocu + 13], [x0 + 38.4, y + ocu + 13]], 6, { r: 1.6, b: 1.4 }));
  if (sol) p(id, mat, T([[x1 - 1, obj + 0.8], [x1 + sol, obj + 0.8], [x1 + sol + 0.8, obj]], { y, bore: obj - 1.4, seg: 52 }));
  p(id, 'lente_azul', T([[x1 - 13, 0.01], [x1 - 11.6, obj * 0.55], [x1 - 9, obj - 3]], { y, seg: 40 }));
  if (base) {
    const an = o.aneis ?? [kx - 32, kx + 34], w = 9;
    p(id, 'anodizado', an.map((x) => g.bar(circle(tubo + 4, 40), x - w, x + w, { b: 0.8, y }).union(g.plate([[x - w, 3], [x + w, 3], [x + w, y - 6], [x - w, y - 6]], 20, { b: 0.8 })).subtract(g.bar(circle(tubo - 0.2, 40), x - 20, x + 20, { y }), g.box(x - 20, x + 20, y - 0.5, y + 0.5, 80))), an.map((x) => S.map((s) => g.box(x - w + 0.5, x + w - 0.5, y - 5, y + 5, 6, { z: s * (tubo + 4.6), r: 1.2 }))),
      garra(an[0] - w - 3, an[1] + w + 3, { alavanca: !!o.alavanca, furos: [an[0], an[1]] }));
    p(id, 'aco', an.flatMap((x) => S.map((s) => cil(2.2, 2, { segments: 6, bevel: 0.3 }).move(x, y + 5.4, s * (tubo + 4.8)))));
  }
  M[id] = { alt: y, lente: [x0 + 6.4, ocu - 5.2], ocular: [x0 + 0.6, ocu - 4.8, ocu + 0.8], zoom: o.zoom, reticulo: o.ret ?? 1, capa: o.capa ?? '#7f9bff' };
};
luneta('m_lpvo', { y: 40, x0: -128, x1: 112, obj: 17, ocu: 22, zoom: [1, 6], ret: 5, alavanca: true, kx: -2, aneis: [-42, 34], capa: '#7fb4ff' });
luneta('m_6x', { y: 40, x0: -140, x1: 128, obj: 23, zoom: 6, ret: 1, kx: -8, aneis: [-46, 28] });
// as do fuzil de precisão usam o suporte que já está na arma: x e y do cano, eixo em y=63
const Lp = { y: 0, base: false };
luneta('m_p6x', { ...Lp, x0: -292, x1: 6, obj: 21, ocu: 21.5, tubo: 16.2, zoom: 6, ret: 1, kx: -118 });
luneta('m_p8x', { ...Lp, x0: -298, x1: 62, obj: 26, ocu: 22, tubo: 16.2, zoom: 8, ret: 1, kx: -118, torre: 1.1, capa: '#5fd08a' });
luneta('m_p12x', { ...Lp, x0: -302, x1: 96, obj: 30, ocu: 23, tubo: 17, zoom: 12, ret: 1, kx: -118, torre: 1.25, foco: true, sol: 62, capa: '#c08aff' });
luneta('m_p416', { ...Lp, x0: -306, x1: 108, obj: 29, ocu: 24, tubo: 17, zoom: [4, 16], ret: 1, kx: -118, torre: 1.4, foco: true, sol: 26, alavanca: true, capa: '#8a6bff' });
/* térmica */
{
  const c = g.plate([[-262, -24], [-40, -24], [-26, -20], [26, -27], [34, -27], [34, 27], [26, 27], [-26, 30], [-60, 32], [-244, 32], [-262, 22]], 58, { r: 5, b: 5, seg: 3 });
  p('m_termica', 'areia', c.subtract(T([[20, 25], [40, 25]], { seg: 40 }), g.plate([[-226, -34], [-150, -34], [-150, -18], [-226, -18]], 90, { r: 3, b: 0 }), T([[-270, 21], [-256, 21]], { seg: 40 })), T([[30, 27], [31, 29], [50, 29], [51, 28]], { bore: 24.6, seg: 44 }), g.box(-206, -80, 30, 36, 26, { r: 2 }));
  p('m_termica', 'borracha', T([[-300, 20], [-299, 22.6], [-290, 22.6], [-286, 20.4], [-276, 21.6], [-268, 20.4], [-258, 22]], { bore: 17, seg: 44 }), [-196, -170, -144, -118].map((x) => cil(6.4, 4, { bevel: 1.2 }).move(x, 36.6, 0)), g.plate([[-200, -14], [-90, -14], [-90, 16], [-200, 16]], 3, { r: 5, b: 1, z: 29.6 }));
  p('m_termica', 'polimero', deX(11, 58, -118, 14, -36, { bevel: 1.4 }), deX(12.4, 8, -88, 14, -36), g.box(-146, -90, 4, 24, 12, { z: -29, r: 2 }));
  p('m_termica', 'lente_termica', T([[24, 0.01], [27, 12], [32, 24.8]], { seg: 40 }));
  M.m_termica = { alt: 0, lente: [-292, 17.4], ocular: [-298.6, 17.8, 23], zoom: 6, reticulo: 6, capa: '#ff7a3a', termica: true };
}
/* alça de transporte com mira de ferro */
{
  const corpo = g.plate([[-72, 0], [70, 0], [74, 8], [66, 26], [54, 34], [-30, 40], [-44, 50], [-72, 50], [-76, 40], [-70, 14]], 20, { r: 3, b: 2.4 }).subtract(g.plate([[-56, 9], [58, 9], [52, 22], [44, 27], [-44, 31], [-56, 26]], 60, { r: 5, b: 0 }), g.box(-100, -40, 34, 70, 10), g.bar(rect(9, 14, 3), -60, 100, { y: 37 }));
  p('m_alca', 'anodizado', corpo, g.box(-70, 68, -6.4, 3, 27, { r: 1 }).subtract(g.box(-90, 90, -9, 0, 21.4), g.box(-90, 90, -12, -5, 17)), deZ(8.6, 7, -58, 40, 13.6));
  p('m_alca', 'aco', g.plate([[-61, 34], [-55, 34], [-55.6, 45], [-60.4, 45]], 9, { r: 1, b: 0.6 }), T([[-61, 7], [-60, 8], [-56, 8], [-55, 7]], { y: 50 - 1, bore: 2.2, seg: 28 }), rec(8, 3.4, 26).rotate(90, 0, 0).move(-58, 40, 18.6), [-50, 50].map((x) => join([rec(7.4, 9, 20).rotate(90, 0, 0).move(x, -2, 18), deZ(3, 34, x, -2, 0)])));
  // torre da massa, à frente
  p('m_massa_alta', 'aco', garra(-9, 9, { furos: [0] }), g.plate([[-8, 4], [8, 4], [5, 32], [-5, 32]], 14, { r: 1.6, b: 1 }).subtract(g.plate([[-3.6, 9], [3.6, 9], [2.2, 24], [-2.2, 24]], 40, { r: 1.4, b: 0 })), S.map((s) => g.plate([[-5, 30], [5, 30], [4, 56], [-1, 58], [-4, 54]], 2.4, { r: 1, b: 0.5, z: 7.4 * s })), T([[0, 2.4], [6, 2.2], [6.6, 1.1], [19, 1]], { seg: 14 }).rotate(0, 0, 90).move(0, 30, 0));
  M.m_alca = { alt: 49, atras: 0.075, massa: 46 };
}
/* alça de mira em anel para escopeta (y=0 no topo da caixa) e massa alta (y=0 em cima do cano) */
{
  p('m_anel', 'aco', g.plate([[-24, -3], [24, -3], [24, 1.6], [20, 3], [-20, 3], [-24, 1.6]], 20, { b: 0.8 }), T([[-3, 6.6], [-2, 7.6], [2, 7.6], [3, 6.6]], { y: 13, bore: 3.4, seg: 36 }), g.plate([[-7, 2], [7, 2], [4, 7], [-4, 7]], 13, { b: 0.8 }), S.map((s) => g.plate([[-9, 1], [7, 1], [4, 21], [-3, 21]], 2.4, { r: 1.4, b: 0.6, z: 9.6 * s })), rec(4, 4, 18).rotate(90, 0, 0).move(1, 7, 12), [-17, 17].map((x) => g.screw(0, 0, 0, 2.8, 'hex').rotate(-90, 0, 0).move(x, 2.8, 0)));
  p('m_massa_esc', 'aco', g.plate([[-26, -1.4], [9, -1.4], [9, 1], [6, 16], [2, 19.6], [-2, 19.6], [-20, 3], [-26, 1]], 6, { r: 0.8, b: 0.7 }), g.bar(circle(13.4, 32).subtract(circle(11.6, 32)), -12, 6, { y: -11.6, b: 0.4 }));
  p('m_massa_esc', 'ponto_laranja', deX(1.5, 7, 0, 18, 0, { bevel: 0.3 }));
  M.m_anel = { alt: 13, atras: 0.12 };
}
/* ponto vermelho aberto e pequeno, para a pistola */
{
  const y = 15.6;
  p('m_mini', 'anodizado', g.plate([[-23, 0], [23, 0], [23, 7], [16, 9.4], [-14, 9.4], [-23, 6]], 25, { r: 1.6, b: 1.2 }), g.bar(rect(27, 23, 6), 6, 14, { y, b: 0.8 }).subtract(g.bar(rect(21.6, 17.6, 4), -20, 40, { y: y + 0.6 }), g.box(-20, 40, -10, 4, 50)));
  p('m_mini', 'polimero', S.map((s) => deZ(2.6, 1.4, -14, 5, 12.8 * s)), g.box(-20, -8, 8.6, 10, 12, { r: 0.6 }));
  p('m_mini', 'aco', S.map((s) => g.screw(0, 0, 0, 2.2, 'torx', 0).rotate(-90, 0, 0).move(-4, 9, 7 * s)));
  M.m_mini = { alt: y + 0.6, vidro: { x: 10, w: 10.8, h: 8.8, k: 3 }, tipo: 1, atras: 0.28 };
}

/* ---------- bases de trilho para armas que não têm ---------- */
// AK: placa na lateral esquerda e braço por cima da tampa. y=0 no cano; trilho com o topo em y=46
p('b_ak', 'aco', g.rail(-190, -60, 46 - 8.4), g.bar(shape([[-7.8, 38], [7.8, 38], [7.8, 35.4], [-9, 35.4], [-18.6, 28], [-20.6, 18], [-20.6, -24], [-17, -24], [-17, 16], [-22, 20], [-23.6, 26], [-13, 38]].map(([z, y]) => [z, y])), -176, -80, { b: 0.5 }).subtract(g.plate([[-160, -14], [-96, -14], [-96, 10], [-160, 10]], 90, { r: 4, b: 0 })), g.plate([[-172, -22], [-84, -22], [-84, -16], [-172, -16]], 5, { r: 1.2, b: 0.8, z: -21.6 }), g.plate([[-132, -26], [-108, -24], [-108, -12], [-114, -10], [-132, -18]], 4, { r: 1.6, b: 0.8, z: -25.4 }), deZ(5, 5, -114, -16, -25));
// FAL: tampa com trilho. topo em 41
p('b_fal', 'anodizado', g.rail(-206, -66, 41 - 8.4), g.bar(shape([[-17.6, 14], [-17.6, 25], [-12, 32.4], [12, 32.4], [17.6, 25], [17.6, 14], [18.6, 14], [19.4, 26], [13, 34], [-13, 34], [-19.4, 26], [-18.6, 14]]), -208, -64, { b: 0.4 }));
p('b_fal', 'aco', [-196, -136, -76].flatMap((x) => S.map((s) => g.screw(x, 20, 19 * s, 3.2, 'hex'))));
// MP5: garras que mordem os ressaltos da caixa. topo em 54
p('b_mp5', 'anodizado', g.rail(-372, -236, 54 - 8.4), [-352, -262].map((x) => g.bar(shape([[-9, 46], [9, 46], [18.6, 37], [20.6, 24], [16.6, 22], [16.4, 34], [9, 41.6], [-9, 41.6], [-16.4, 34], [-16.6, 22], [-20.6, 24], [-18.6, 37]]), x - 12, x + 12, { b: 0.7 })));
p('b_mp5', 'aco', [-352, -262].flatMap((x) => [deZ(5, 5, x, 29, 21), g.screw(x, 29, 23.6, 4, 'slot', 30)]));
// escopeta: trilho parafusado na caixa. topo em 29
p('b_esc', 'anodizado', g.rail(-176, -48, 29 - 8.4), g.bar(shape([[-9, 21], [9, 21], [11, 17], [9, 15], [-9, 15], [-11, 17]]), -178, -46, { b: 0.5 }));
// pistola: placa sobre o ferrolho. topo em 13
p('b_pis', 'aco', g.plate([[-170, 7], [-122, 7], [-122, 12], [-124, 13], [-168, 13], [-170, 12]], 24.6, { b: 0.7 }));
// trilho curto que aperta a parte de baixo e o lado de um guarda-mão. y=0 na face de fora do trilho, para baixo
p('b_baixo', 'anodizado', g.rail(-34, 34, -8.4).rotate(180, 0, 0), g.box(-34, 34, 6, 13, 18, { r: 1.4 }), [-24, 24].map((x) => g.screw(0, 0, 0, 3, 'hex').rotate(90, 0, 0).move(x, 4, 0)));
p('b_lado', 'anodizado', g.rail(-24, 24, -8.4, {}).rotate(90, 0, 0), g.box(-24, 24, -9, 9, 7, { z: -9.4, r: 1.4 }));
// braçadeira que prende um trilho lateral no tubo da escopeta
p('b_tubo', 'anodizado', g.rail(-20, 20, -8.4).rotate(90, 0, 0), g.bar(circle(17.4, 36).subtract(circle(14.8, 36)), -9, 9, { z: -23.4, b: 0.6 }), g.box(-9, 9, -6, 6, 4, { z: -8.4 }));

/* =============================== BOCAS =============================== x=0 na rosca */
const furos = (m, xs, r, w, y0 = -90) => m; // reservado
const janelas = (xs, w, h, cr) => xs.flatMap((x) => S.map((s) => g.plate([[x, -h / 2], [x + w, -h / 2], [x + w + 2, h / 2], [x + 2, h / 2]], 60, { r: 1.2, b: 0, z: s * (30 + cr) })));
p('c_comp', 'aco', T([[0, 10], [1, 11], [10, 11], [11, 10.4], [14, 10.4], [16, 12], [56, 12], [58, 10.6]], { seg: 40 }).subtract(T([[-2, 4.6], [70, 4.6]], { seg: 20 }), T([[18, 8], [53, 8]], { seg: 28 }), [22, 34, 46].map((x) => g.box(x - 3, x + 4, 5, 20, 13, { r: 1 })), [22, 34, 46].flatMap((x) => S.map((s) => g.box(x - 2.6, x + 2.6, -3, 5, 20, { z: 16 * s, r: 1 })))));
M.c_comp = { boca: 58 };
p('c_freio', 'aco', T([[0, 10], [1, 11], [9, 11], [10, 10]], { seg: 36 }).union(g.plate([[8, -10], [58, -10], [62, -7], [62, 7], [58, 10], [8, 10]], 27, { r: 1.4, b: 1.6 })).subtract(T([[-2, 4.8], [70, 4.8]], { seg: 20 }), [15, 30, 45].flatMap((x) => S.map((s) => g.plate([[x, -7.4], [x + 8, -7.4], [x + 11, 7.4], [x + 3, 7.4]], 14, { r: 1, b: 0, z: 11 * s })))));
M.c_freio = { boca: 62 };
const sil = (id, L, r, mat, o = {}) => {
  p(id, mat, T([[0, 11], [1, 12.4], [12, 12.4], [14, r - 1.4], [16, r], [L - 2, r], [L, r - 2]], { seg: 44 }).subtract(T([[L - 14, 6.4], [L + 4, 6.4]], { seg: 24 }), T([[L - 2.4, r - 4], [L + 3, r - 4]], { seg: 32 }).subtract(T([[L - 6, 9], [L + 6, 9]], { seg: 24 })), ...(o.lisos ? [] : Array.from({ length: o.n ?? 8 }, (_, i) => g.box(24, L - 14, r - 1, r + 4, o.w ?? 4.4, { r: 1.4 }).rotate(i * (360 / (o.n ?? 8)), 0, 0)))));
  p(id, 'aco', T([[-1, 10.6], [0, 11.8], [9, 11.8], [10, 11]], { seg: 32, bore: 6 }), T([[16.6, r + 0.4], [17.4, r + 0.9], [20, r + 0.9], [20.8, r + 0.4]], { seg: 44, bore: r - 1 }), o.lisos && [0.36, 0.68].map((k) => T([[L * k, r + 0.3], [L * k + 0.8, r + 0.8], [L * k + 3, r + 0.8], [L * k + 3.8, r + 0.3]], { seg: 44, bore: r - 1 })));
  M[id] = { boca: L };
};
sil('c_sup', 172, 19, 'anodizado');
sil('c_pbs', 198, 23, 'aco', { lisos: true });
sil('c_sup762', 214, 21.5, 'areia', { n: 6, w: 6 });
sil('c_sup9', 158, 17.5, 'anodizado', { n: 10, w: 3 });
sil('c_sup45', 192, 20, 'anodizado', { lisos: true });
sil('c_sup338', 252, 24, 'anodizado', { n: 6, w: 7 });
sil('c_suppis', 150, 16, 'anodizado', { lisos: true });
// da escopeta: corpo retangular que desce ao lado do tubo
p('c_supesc', 'anodizado', g.bar(rect(46, 62, 7).move(0, -10), 12, 226, { b: 2 }).subtract(T([[200, 11], [240, 11]], { seg: 32 }), S.flatMap((s) => [-26, -10, 6].map((y) => g.box(40, 210, y - 2, y + 2, 4, { z: 23.6 * s, r: 1 })))), T([[-2, 15], [0, 17], [14, 17]], { seg: 36 }));
p('c_supesc', 'aco', [60, 120, 180].flatMap((x) => S.map((s) => g.screw(x, -34, 23 * s, 3.2, 'torx'))));
M.c_supesc = { boca: 226 };
p('c_compsmg', 'aco', T([[0, 11.4], [1, 13], [12, 13], [13, 12], [16, 12], [17, 13], [46, 13], [47, 12]], { seg: 40 }).subtract(T([[-2, 5.4], [60, 5.4]], { seg: 20 }), T([[20, 9], [43, 9]], { seg: 28 }), [22, 32].map((x) => g.box(x, x + 6, 6, 20, 14, { r: 1 })), [22, 32].flatMap((x) => S.map((s) => g.box(x, x + 6, 2, 9, 12, { z: 13 * s, r: 1 })))));
M.c_compsmg = { boca: 47 };
p('c_choke', 'aco', T([[-6, 13.6], [-5, 14.6], [6, 14.6], [7, 13.4], [40, 13], [41, 14.2], [50, 14.2], [51, 13.4]], { seg: 44 }).subtract(T([[-10, 9.4], [60, 8.6]], { seg: 28 }), Array.from({ length: 6 }, (_, i) => join([10, 20, 30].map((x) => g.box(x, x + 6, 8, 20, 3.4, { r: 1.2 }))).rotate(i * 60, 0, 0))), rec(14.6, 7, 34).rotate(0, 0, 90).move(45.4, 0, 0).subtract(T([[30, 9], [60, 9]], { seg: 28 })));
M.c_choke = { boca: 51 };
p('c_breacher', 'aco', T([[-6, 13.8], [-5, 15], [8, 15], [9, 14.4], [58, 14.4]], { seg: 44 }).subtract(T([[-10, 9.6], [70, 9.6]], { seg: 28 }), Array.from({ length: 8 }, (_, i) => g.plate([[46, -3], [64, -5.4], [64, 5.4], [46, 3]], 14, { b: 0, r: 1, z: 14 }).rotate(i * 45, 0, 0)), Array.from({ length: 6 }, (_, i) => g.box(18, 36, 8, 20, 5, { r: 2 }).rotate(i * 60 + 30, 0, 0))));
M.c_breacher = { boca: 58 };
// compensador de pistola: continua o desenho do ferrolho
p('c_comppis', 'aco', g.bar(shape([[-12.4, -11.4], [-12.4, 6], [-9, 9.4], [9, 9.4], [12.4, 6], [12.4, -11.4], [9, -14], [-9, -14]]), 2.6, 38, { b: 1 }).subtract(T([[-4, 6], [60, 6]], { seg: 24 }), [9, 21].map((x) => g.box(x, x + 7, 2, 20, 13, { r: 1.2 })), [9, 21].flatMap((x) => S.map((s) => g.box(x, x + 7, -4, 4, 10, { z: 13 * s, r: 1.2 })))), g.screw(30, -8, 12.4, 1.8, 'hex'));
M.c_comppis = { boca: 38 };

/* =============================== DE BAIXO =============================== y=0 na face do trilho */
const pegaV = [[0, 17], [3, 17.4], [8, 15.6], ...[16, 30, 44, 58, 72].flatMap((d) => [[d - 1.6, 15], [d - 0.7, 16.2], [d + 1, 16.2], [d + 1.8, 15]]), [84, 15.2], [90, 16.6], [96, 16], [98.6, 13]];
p('i_vert', 'polimero', T(pegaV, { seg: 36 }).rotate(0, 0, -90).move(0, -5, 0), g.plate([[-24, -5], [24, -5], [20, -14], [14, -18], [-14, -18], [-20, -14]], 30, { r: 2, b: 2 }));
p('i_vert', 'polimero', baixo(garra(-24, 24, { furos: [-14, 14], w: 29 })));
M.i_vert = { mao: 'punho' };
p('i_ang', 'polimero', g.plate([[-46, -4], [50, -4], [54, -9], [50, -14], [20, -20], [-14, -44], [-26, -50], [-36, -47], [-43, -30], [-48, -12]], 27, { r: 4, b: 5, seg: 3 }).subtract(g.plate([[-34, -12], [6, -12], [-14, -30], [-28, -38], [-34, -28]], 60, { r: 3, b: 0 })), baixo(garra(-44, 46, { furos: [-30, 32], w: 28 })));
p('i_ang', 'borracha', [0, 1, 2, 3].map((k) => g.box(-2, 2, -1.4, 1.4, 20, { r: 0.8 }).rotate(0, 0, 36).move(-12 + k * 9, -43 + k * 6.6, 0)));
p('i_stop', 'polimero', g.plate([[-26, -4], [28, -4], [28, -8], [12, -13], [2, -28], [-6, -33], [-13, -31], [-15, -20], [-26, -9]], 25, { r: 3, b: 4, seg: 3 }), baixo(garra(-26, 28, { furos: [-14, 16], w: 27 })));
// bipé: a cabeça fica no trilho e as pernas giram (nascem apontadas para baixo)
p('i_bipe', 'aco', baixo(garra(-20, 20, { furos: [-9, 9] })), g.plate([[-13, -5], [13, -5], [11, -20], [6, -24], [-6, -24], [-11, -20]], 30, { r: 2, b: 1.6 }), deZ(6, 46, 0, -17, 0), rec(6, 7, 18).move(0, -27, 0));
const perna = (s) => join([T([[0, 5.4], [2, 6.6], [84, 6.6], [86, 5.4]], { seg: 16 }), T([[80, 4], [146, 4]], { seg: 14 }), T([[88, 4.4], [89, 7.6], [98, 7.6], [99, 4.4]], { seg: 16 })]).rotate(0, 0, -90).rotate(-19 * s, 0, 0).move(0, 0, 17 * s);
p('i_bipe_pernas', 'aco', S.map(perna), S.map((s) => g.box(-7, 7, -14, 7, 9, { z: 19 * s, r: 2 })));
p('i_bipe_pernas', 'borracha', S.map((s) => T([[142, 6.4], [144, 8], [156, 8.4], [160, 6]], { seg: 16 }).rotate(0, 0, -90).rotate(-19 * s, 0, 0).move(0, 0, 17 * s)));
M.i_bipe_pernas = { eixo: [0, -17] };
/* lança-granadas russo de 40 mm: carrega pela boca */
p('i_gp', 'aco', T([[-60, 20], [-58, 24], [-30, 24], [-28, 22.6], [78, 22.6], [80, 24.4], [92, 24.4], [94, 23]], { y: -30, seg: 44 }).subtract(T([[-20, 20], [100, 20]], { y: -30, seg: 36 }), Array.from({ length: 12 }, (_, i) => g.box(-10, 100, 19, 21.4, 2.4).rotate(i * 30, 0, 0).move(0, -30, 0))),
  g.plate([[-104, -8], [40, -8], [40, -14], [-40, -20], [-58, -24], [-60, -44], [-76, -50], [-104, -30]], 26, { r: 3, b: 2 }), g.box(-90, 34, -10, 2, 20, { r: 1.6 }), g.strip([[-62, -46], [-64, -62], [-76, -68], [-92, -62], [-98, -46]], 2.4, 9, { smooth: 5 }), g.plate([[-80, -44], [-76, -44], [-78, -58], [-83, -61], [-82, -54]], 6, { r: 1, b: 1 }));
p('i_gp', 'polimero', g.plate([[-104, -28], [-84, -32], [-92, -84], [-98, -90], [-116, -88], [-120, -80]], 22, { r: 5, b: 5, seg: 3 }), g.box(-52, -34, -8, -2, 34, { r: 2 }));
p('i_gp', 'aco', g.plate([[-20, -6], [10, -6], [10, 14], [4, 18], [-14, 18], [-20, 14]], 3, { r: 2, b: 0.8, z: -26 }), deZ(4, 4, -5, 8, -27));
p('i_gp_tiro', 'latao', T([[30, 19.4], [70, 19.4], [86, 16], [98, 9], [102, 3]], { y: -30, seg: 32 }));
M.i_gp = { boca: [94, -30] };
/* lança-granadas americano de 40 mm: o cano corre para a frente */
p('i_m203', 'anodizado', T([[-40, 19], [-39, 22], [150, 22], [152, 20.6]], { y: -29, seg: 44 }).subtract(T([[-30, 20], [160, 20]], { y: -29, seg: 36 })), g.plate([[-104, -8], [-40, -6], [-40, -50], [-56, -52], [-104, -38]], 30, { r: 3, b: 2.4 }), baixo(garra(-90, 60, { furos: [-70, -10, 44] })), g.strip([[-58, -48], [-60, -64], [-74, -70], [-92, -62], [-100, -42]], 2.4, 11, { smooth: 5 }), g.plate([[-78, -46], [-73, -46], [-76, -58], [-81, -62], [-81, -54]], 6, { r: 1, b: 1 }));
p('i_m203', 'polimero', T([[6, 22.4], [8, 25.4], ...[24, 40, 56, 72, 88, 104].flatMap((x) => [[x - 3, 25.4], [x - 1.6, 24], [x + 1.6, 24], [x + 3, 25.4]]), [120, 25.4], [122, 22.4]], { y: -29, seg: 44, bore: 21.8 }));
p('i_m203', 'aco', g.plate([[-16, 2], [6, 2], [6, -8], [-16, -8]], 4, { r: 1, b: 0.7, z: -17 }), g.plate([[-14, 0], [4, 0], [4, 34], [0, 38], [-10, 38], [-14, 34]], 2.6, { r: 2, b: 0.6, z: -20 }).subtract(g.plate([[-9, 8], [-1, 8], [-1, 31], [-9, 31]], 60, { r: 1.4, b: 0 })), g.box(-50, -30, -30, -20, 5, { z: -16.4, r: 1.6 }));
p('i_m203_tiro', 'latao', T([[96, 19.4], [124, 19.4], [140, 16], [152, 9], [156, 3]], { y: -29, seg: 32 }));
M.i_m203 = { boca: [152, -29] };
/* lança-granadas de polímero do fuzil belga: o cano abre de lado */
p('i_eglm', 'areia', g.plate([[-112, -4], [66, -4], [66, -14], [40, -18], [-44, -20], [-46, -52], [-60, -56], [-84, -50], [-112, -26]], 31, { r: 4, b: 4, seg: 3 }), g.plate([[-90, -44], [-70, -50], [-80, -94], [-86, -100], [-104, -98], [-106, -90]], 25, { r: 6, b: 6, seg: 3 }), T([[34, 23.4], [36, 25.4], [84, 25.4], [86, 23.4]], { y: -30, seg: 44, bore: 21 }));
p('i_eglm', 'aco', T([[-42, 19], [-41, 22], [130, 22], [131, 20.6]], { y: -30, seg: 44 }).subtract(T([[-30, 20], [160, 20]], { y: -30, seg: 36 })), baixo(garra(-96, 60, { furos: [-70, 40] })), g.strip([[-48, -48], [-46, -62], [-56, -70], [-70, -66], [-74, -52]], 2.6, 12, { smooth: 5 }), g.plate([[-61, -50], [-57, -50], [-59, -60], [-63, -63], [-63, -56]], 6, { r: 1, b: 1 }), S.map((s) => deZ(4.6, 3, -28, -14, 16.6 * s)));
p('i_eglm_tiro', 'latao', T([[80, 19.4], [104, 19.4], [120, 16], [131, 9], [135, 3]], { y: -30, seg: 32 }));
M.i_eglm = { boca: [131, -30] };

/* =============================== DO LADO =============================== z=0 na face do trilho, para +Z */
const lz = 25;
p('l_lanterna', 'anodizado', T([[-62, 10.4], [-61, 11.6], [30, 11.6], [32, 12.6], [42, 14.8], [64, 14.8], [65, 13.8]], { z: lz, seg: 36 }).subtract(T([[56, 11.8], [70, 13]], { z: lz, seg: 32 })), lado(garra(-14, 14, { furos: [0], w: 26, h: 7 })), g.bar(circle(14, 32).subtract(circle(11.4, 32)), -10, 10, { z: lz, b: 0.7 }), g.box(-10, 10, -6, 6, 8, { z: 8 }));
p('l_lanterna', 'borracha', T([[-67, 6], [-66, 7.6], [-61, 7.8]], { z: lz, seg: 24 }), T([[-46, 11.4], [-45, 12.4], [-24, 12.4], [-23, 11.4]], { z: lz, seg: 36, bore: 11 }));
p('l_lanterna', 'lente_clara', T([[57, 0.01], [58.4, 11.6]], { z: lz, seg: 28 }));
M.l_lanterna = { foco: [66, 0, lz] };
p('l_laser', 'areia', g.plate([[-52, -17], [50, -17], [54, -13], [54, 13], [48, 18], [-46, 18], [-52, 12]], 26, { r: 3, b: 3, seg: 3, z: 18 }).subtract(T([[50, 5.6], [60, 5.6]], { y: 7, z: 18, seg: 24 }), T([[50, 7.4], [60, 7.4]], { y: -7, z: 18, seg: 24 }), g.plate([[-30, -8], [14, -8], [14, 10], [-30, 10]], 4, { r: 2, b: 0, z: 31 })), lado(garra(-36, 30, { furos: [-20, 14], w: 25, h: 7 })));
p('l_laser', 'polimero', g.plate([[-28.6, -6.6], [12.6, -6.6], [12.6, 8.6], [-28.6, 8.6]], 2, { r: 2, b: 0.5, z: 29.6 }), rec(7, 5, 22).rotate(90, 0, 0).move(34, 6, 32.6), cil(5, 3, { bevel: 1 }).move(-36, 18.6, 18), cil(5, 3, { bevel: 1 }).move(-18, 18.6, 18), deX(9, 8, -54, 0, 18));
p('l_laser', 'lente_vermelha', T([[51, 0.01], [52, 5.4]], { y: 7, z: 18, seg: 20 }), T([[51, 0.01], [52.4, 7.2]], { y: -7, z: 18, seg: 24 }));
M.l_laser = { raio: [54, 7, 18] };
// pistola: presos no trilho da armação, por baixo do cano. y=0 na face do trilho
p('l_lanpis', 'anodizado', g.plate([[-26, 1], [20, 1], [24, -4], [24, -24], [18, -28], [-20, -28], [-28, -22], [-28, -4]], 26, { r: 4, b: 4, seg: 3 }), T([[18, 13], [20, 15.6], [36, 15.6], [37, 14.6]], { y: -14, seg: 36 }).subtract(T([[31, 12], [44, 13.4]], { y: -14, seg: 32 })), g.box(-22, 18, -1, 6, 26, { r: 1 }).subtract(g.box(-40, 40, 1, 9, 20)));
p('l_lanpis', 'polimero', S.map((s) => g.plate([[-31, -8], [-24, -8], [-24, -20], [-31, -19]], 9, { r: 1.6, b: 1.4, z: 8 * s })), S.map((s) => deZ(5, 3, 2, -12, 13.6 * s)));
p('l_lanpis', 'lente_clara', T([[32, 0.01], [33.4, 11.8]], { y: -14, seg: 28 }));
M.l_lanpis = { foco: [38, -14, 0] };
p('l_laspis', 'polimero', g.plate([[-22, 1], [18, 1], [24, -4], [24, -15], [18, -19], [-16, -19], [-24, -14], [-24, -4]], 25, { r: 3.4, b: 3.4, seg: 3 }).subtract(T([[21, 4.4], [30, 4.4]], { y: -10, seg: 20 })), g.box(-20, 16, -1, 6, 26, { r: 1 }).subtract(g.box(-40, 40, 1, 9, 20)), S.map((s) => g.plate([[-27, -4], [-20, -4], [-20, -13], [-27, -12]], 8, { r: 1.4, b: 1.2, z: 8 * s })));
p('l_laspis', 'aco', S.map((s) => g.screw(-4, -9, 12.4 * s, 2.6, 'hex')));
p('l_laspis', 'lente_vermelha', T([[21.6, 0.01], [22.4, 4.2]], { y: -10, seg: 20 }));
M.l_laspis = { raio: [24, -10, 0] };
// cartucheira lateral da escopeta: placa na caixa e seis cartuchos em pé. Já no lugar da arma, lado esquerdo
{
  const xs = Array.from({ length: 6 }, (_, i) => -178 + i * 24.4);
  p('l_cartuchos', 'polimero', g.plate([[-196, -30], [-38, -30], [-38, 10], [-196, 10]], 4, { r: 4, b: 1, z: -18.4 }), xs.map((x) => join([-20, 0].map((y) => g.bar(circle(12.4, 24).subtract(circle(10.8, 24)), -5, 5, { b: 0 }).rotate(0, 0, 90).move(x, y, -31)))));
  p('l_cartuchos', 'vermelho', xs.map((x) => T([[-46, 9], [-45, 10.2], [8, 10.2]], { seg: 20 }).rotate(0, 0, 90).move(x, 0, -31)));
  p('l_cartuchos', 'latao', xs.map((x) => T([[8, 10.5], [22, 10.5], [22.4, 11.4], [24, 11.4], [24.6, 10.6]], { seg: 20 }).rotate(0, 0, 90).move(x, 0, -31)));
  p('l_cartuchos', 'aco', g.screw(-190, 4, -20.4, 3, 'hex'), g.screw(-44, 4, -20.4, 3, 'hex'));
}

/* =============================== CANOS =============================== no lugar da arma */
// AK curto: bloco de gases com a massa em cima, logo depois do guarda-mão
p('k_ak_curto', 'aco', T([[166, 9], [262, 8.4], [263, 7.6]], { seg: 32 }), g.plate([[206, -9], [254, -9], [254, 9], [246, 14], [246, 30], [222, 36], [206, 36], [206, 14]], 20, { r: 2, b: 1.6 }), g.plate([[228, 28], [246, 28], [243, 40], [231, 40]], 13, { r: 1.4, b: 1 }), S.map((s) => g.plate([[230, 36], [244, 36], [241, 52], [236, 54], [232, 50]], 2.4, { r: 1.4, b: 0.6, z: 7 * s })), T([[0, 2], [11, 1.1]], { seg: 12 }).rotate(0, 0, 90).move(237, 38, 0), T([[254, 12.6], [264, 12.6]], { seg: 32, bore: 8 }));
// AK longo e pesado
p('k_ak_longo', 'aco', T([[262, 11.4], [264, 12.6], [330, 12.6], [334, 11]], { seg: 36, bore: 7 }), T([[356, 12.6], [357, 13], [398, 13], [402, 11.6], [446, 11.6], [448, 10], [452, 10]], { seg: 36 }), g.plate([[404, -14], [418, -14], [418, 0], [404, 0]], 9, { r: 1.4, b: 1 }));
// M4: guarda-mão quadrado curto com o cano de 10,3 polegadas
{
  const x1 = 205, tr = shape([[-20, -15], [-20, 15], [-14, 23], [14, 23], [20, 15], [20, -15], [13, -19], [-13, -19]]).subtract(circle(14.6, 36));
  p('k_m4_curto', 'anodizado', g.bar(tr, 1, x1, { b: 0.6 }).subtract(...[30, 66, 102, 138, 174].flatMap((x) => [S.map((s) => g.plate([[x - 11, 11.6], [x + 11, 11.6], [x + 7, 18], [x - 7, 18]], 14, { r: 2, b: 0, z: 19 * s })), S.map((s) => g.plate([[x - 11, -11.6], [x + 11, -11.6], [x + 7, -17], [x - 7, -17]], 14, { r: 2, b: 0, z: 19 * s }))]).flat()),
    g.rail(0, x1, 31 - 8.4), g.rail(6, x1, 28 - 8.4).rotate(90, 0, 0), g.rail(6, x1, 28 - 8.4).rotate(-90, 0, 0), g.rail(6, x1, 26 - 8.4).rotate(180, 0, 0));
  p('k_m4_curto', 'aco', T([[196, 9.4], [226, 9.4], [227, 8]], { seg: 32 }), T([[1, 14], [16, 14]], { seg: 32, bore: 10 }));
}
p('k_m4_longo', 'aco', T([[313, 10], [315, 11], [330, 11], [334, 9.6], [470, 9.4], [472, 8.4]], { seg: 32 }));
p('k_scar_curto', 'aco', T([[180, 10.4], [243, 10.4], [245, 9.6]], { seg: 32 }));
p('k_scar_longo', 'aco', T([[240, 10.6], [262, 10.6], [266, 9.8], [446, 9.4], [448, 8.4]], { seg: 32 }));
p('k_fal_curto', 'aco', T([[234, 9.6], [334, 9.4], [336, 8.6]], { seg: 32 }));
p('k_fal_pesado', 'aco', T([[304, 12], [308, 14.4], [424, 14.4], [428, 12.6]], { seg: 36 }), ...[330, 356, 382, 408].map((x) => T([[x, 14.6], [x + 1, 15.6], [x + 5, 15.6], [x + 6, 14.6]], { seg: 36, bore: 13 })));
// submetralhadora de 9 mm: cano silenciado integral e cano curto
p('k_mp5_sd', 'aco', T([[-70, 17], [-68, 20], [64, 20], [68, 17]], { seg: 48 }).subtract(T([[56, 7], [80, 7]], { seg: 28 })), T([[-66, 20.4], [-65, 21.2], [-56, 21.2], [-55, 20.4]], { seg: 48, bore: 18 }));
p('k_mp5_sd', 'polimero', g.body([[-213, 15, -31, 46, 3.4], [-190, 15, -35, 50, 3.2], [-120, 14, -33, 48, 3], [-80, 14, -29, 46, 3], [-68, 13, -25, 44, 3]], { steps: 8, seg: 44 }).subtract(...[-186, -166, -146, -126, -106].flatMap((x) => S.map((s) => g.box(x, x + 9, -26, 6, 6, { z: 25 * s, r: 2.4 })))));
p('k_mp5_curto', 'aco', T([[-54, 12], [-52, 13], [-42, 13], [-40, 11.6]], { seg: 36 }).subtract(T([[-50, 4.8], [-30, 4.8]], { seg: 20 })));
// fuzil de precisão
p('k_awm_fluted', 'aco', T([[-4, 15.6], [60, 15], [240, 13.4], [632, 12.2]], { seg: 48 }).subtract(...Array.from({ length: 6 }, (_, i) => g.bar(circle(3.4, 14), 250, 612, { y: 14.6 }).rotate(i * 60, 0, 0))));
p('k_awm_pesado', 'aco', T([[-4, 16], [30, 17], [240, 17], [250, 19.4], [610, 18.4], [622, 14], [632, 13]], { seg: 48 }));
// escopeta: cano inteiro, com a argola do tubo e a massa
const canoE = (id, L, o = {}) => {
  p(id, 'aco', T([[-22, 13.4], [40, 13.4], [80, 11.8], [L - 0.8, 11.4], [L, 10.8]], { seg: 40 }).subtract(T([[L - 30, 9.3], [L + 4, 9.3]], { seg: 28 }), T([[-30, 10], [-6, 10]], { seg: 24 }), g.box(-24, 6, -4, 10, 14, { z: 12 })), g.bar(circle(15.2, 36).subtract(circle(13.3, 36)).move(0, -27.6), 246, 256, { b: 0.6 }), g.box(246, 256, -14, -9, 9, { r: 1 }));
  p(id, 'aco', g.box(L - 18, L - 7, 10.6, 12.6, 4, { r: 0.6 }));
  p(id, 'latao', cil(1.9, 3.8, { bevel: 1.2 }).move(L - 12.6, 13.8, 0));
};
canoE('k_esc_curto', 334);
canoE('k_esc_longo', 640);

/* =============================== CORONHAS =============================== */
// AK dobrável de arame, estampada
p('s_ak_dobra', 'aco', g.plate([[-280, -30], [-258, -30], [-258, 3], [-280, 3]], 30, { r: 2.4, b: 1.4 }), deY(cil(6.6, 40), -274, -13, 0), g.strip([[-268, -4], [-300, -2], [-470, -10], [-482, -18], [-488, -86], [-482, -94], [-462, -92], [-330, -42], [-268, -22]], 7, 11, { closed: true, smooth: 3, b: 1.6 }), g.plate([[-420, -18], [-412, -18], [-412, -68], [-420, -70]], 8, { b: 1 }));
p('s_ak_dobra', 'borracha', g.plate([[-495, -12], [-487, -12], [-484, -96], [-492, -98], [-497, -90]], 24, { r: 2.4, b: 2 }));
// tubo de coronha com porca, usado pelos adaptadores (y do eixo, x da frente)
const tuboM4 = (x, y, L = 180) => [T([[x - L, 13], [x - L + 2, 14.6], [x - 14, 14.6], [x - 12, 17], [x - 2, 17], [x, 16]], { y, seg: 36 }), g.box(x - L + 6, x - 18, y - 19, y - 12, 9, { r: 1.4 })];
const corM4 = (x, y) => g.plate([[x, y + 17], [x + 150, y + 17], [x + 158, y + 10], [x + 158, y - 15], [x + 120, y - 19], [x + 84, y - 24], [x + 60, y - 40], [x + 20, y - 92], [x + 8, y - 100], [x, y - 98]], 34, { r: 5, b: 6, seg: 3 })
  .subtract(g.turn([[x - 5, 0.1], [x + 200, 0.1]], { y }), g.bar(circle(14.8, 32), x + 30, x + 200, { y }), g.plate([[x + 16, y - 30], [x + 56, y - 30], [x + 50, y - 40], [x + 22, y - 74], [x + 16, y - 70]], 80, { r: 4, b: 0 }), g.box(x + 60, x + 190, y - 22, y - 12, 9.6), S.map((s) => g.plate([[x + 30, y - 6], [x + 130, y - 6], [x + 130, y + 6], [x + 30, y + 6]], 4, { r: 3, b: 0, z: 18.6 * s })));
const retratil = (id, x, y, o = {}) => { // x: frente do tubo
  const c = x - (o.L ?? 214);
  p(id, 'anodizado', tuboM4(x, y, (o.L ?? 214) - 26));
  p(id, 'polimero', corM4(c, y), g.plate([[c + 88, y - 19], [c + 124, y - 19], [c + 128, y - 27], [c + 116, y - 31], [c + 90, y - 27]], 14, { r: 2, b: 1.6 }));
  p(id, 'borracha', g.plate([[c - 8, y + 16], [c + 1, y + 18], [c + 1, y - 100], [c - 5, y - 100], [c - 9, y - 90]], 34, { r: 3, b: 3 }));
};
p('s_ak_tat', 'aco', g.plate([[-292, -26], [-257, -30], [-257, 3], [-292, 4]], 29, { r: 3, b: 2 }));
retratil('s_ak_tat', -290, -8);
retratil('s_scar_m4', -206, -2, { L: 222 });
p('s_scar_m4', 'aco', g.plate([[-210, -36], [-186, -36], [-186, 32], [-196, 32], [-210, 20]], 32, { r: 3, b: 2 }));
retratil('s_fal_tat', -300, -8, { L: 224 });
p('s_fal_tat', 'aco', g.plate([[-304, -38], [-264, -42], [-264, 10], [-284, 12], [-304, 8]], 30, { r: 3, b: 2 }));
// FAL de coronha fixa de polímero
p('s_fal_fixa', 'polimero', g.body([[-552, 6, -122, 38, 3], [-540, 7, -120, 39, 3], [-470, 7, -98, 38, 2.8], [-400, 7, -72, 36, 2.8], [-340, 7, -52, 34, 2.8], [-300, 9, -44, 32, 3], [-264, 11, -42, 31, 3.4]], { steps: 8, seg: 48 }).subtract(S.map((s) => g.plate([[-480, -40], [-440, -34], [-440, -46], [-480, -58]], 6, { r: 4, b: 0, z: 19.6 * s }))));
p('s_fal_fixa', 'aco', g.plate([[-558, 8], [-551, 8], [-551, -122], [-556, -123], [-560, -112]], 37, { r: 2, b: 2 }), g.plate([[-276, -42], [-260, -42], [-260, 12], [-276, 12]], 33, { r: 2, b: 1 }), g.wire([[-470, -98, -6], [-470, -112, -9], [-470, -116, 0], [-470, -112, 9], [-470, -98, 6]], 1.8, { seg: 8 }));
// M4: fixa e esqueleto (o tubo da arma fica)
p('s_m4_fixa', 'polimero', g.body([[-474, 17, -106, 36, 3.2], [-462, 18, -104, 37, 3.2], [-420, 18, -84, 37, 3], [-360, 18, -56, 36, 3], [-300, 18, -32, 36, 3], [-240, 18, -22, 36, 3], [-222, 17, -20, 34, 3]], { steps: 8, seg: 48 }).subtract(g.bar(circle(14, 28), -260, -200)));
p('s_m4_fixa', 'borracha', g.plate([[-482, 16], [-473, 18], [-473, -107], [-480, -108], [-484, -98]], 35, { r: 2.6, b: 2.4 }));
p('s_m4_leve', 'anodizado', g.bar(circle(18.6, 32).subtract(circle(15.2, 32)), -392, -300, { b: 0.8 }), g.strip([[-306, -17], [-340, -22], [-398, -54], [-446, -92]], 6, 14, { smooth: 4, b: 1.4 }), g.plate([[-452, 16], [-444, 16], [-444, -98], [-452, -98]], 20, { r: 1.6, b: 1.4 }), g.plate([[-446, 15], [-390, 15], [-390, 8], [-446, 8]], 14, { r: 1.6, b: 1.4 }), g.plate([[-446, -36], [-374, -30], [-374, -36], [-446, -44]], 8, { b: 1 }), deZ(4, 20, -322, -18, 0));
p('s_m4_leve', 'borracha', g.plate([[-458, 14], [-451, 17], [-451, -99], [-457, -98], [-460, -88]], 26, { r: 2.6, b: 2.4 }));
// submetralhadora de 9 mm: fixa e tampa sem coronha
p('s_mp5_fixa', 'polimero', g.body([[-700, 22, -98, 36, 3], [-690, 24, -96, 38, 3], [-640, 26, -80, 38, 3], [-580, 27, -56, 36, 3], [-530, 28, -38, 34, 3.2], [-498, 34, -33, 34, 3.6], [-468, 38, -33, 35, 4]], { steps: 8, seg: 48 }));
p('s_mp5_fixa', 'borracha', g.plate([[-708, 22], [-699, 25], [-699, -98], [-706, -100], [-710, -90]], 35, { r: 2.6, b: 2.4 }));
p('s_mp5_tampa', 'polimero', g.plate([[-482, -32], [-464, -34], [-464, 40], [-478, 40], [-486, 30], [-488, -20]], 36, { r: 4, b: 4, seg: 3 }));
p('s_mp5_tampa', 'aco', g.wire([[-486, 14, -8], [-498, 14, -9], [-504, 14, 0], [-498, 14, 9], [-486, 14, 8]], 2.2, { seg: 10 }), g.pin(-476, -24, 3, 37));
// fuzil de precisão: coronha que dobra, com apoio de rosto regulável
p('s_awm_dobra', 'aco', g.plate([[-262, -78], [-236, -78], [-236, -4], [-262, -4]], 40, { r: 3, b: 2 }), deY(cil(7, 80), -262, -41, 18), g.plate([[-500, -30], [-262, -22], [-262, -44], [-500, -52]], 20, { r: 3, b: 2.4 }), g.plate([[-508, -8], [-494, -8], [-494, -118], [-508, -118]], 24, { r: 2, b: 2 }), g.strip([[-498, -112], [-420, -96], [-330, -58], [-262, -52]], 9, 16, { smooth: 4, b: 2 }), [-446, -376].map((x) => cil(4.4, 34).move(x, -14, 0)), rec(8, 7, 22).rotate(90, 0, 0).move(-411, -34, 13));
p('s_awm_dobra', 'polimero', g.body([[-476, 12, -6, 34, 3], [-470, 16, -8, 40, 3], [-352, 16, -8, 40, 3], [-344, 11, -6, 34, 3]], { steps: 3, seg: 40, linear: true }));
p('s_awm_dobra', 'borracha', g.plate([[-524, 2], [-507, 6], [-507, -122], [-520, -124], [-528, -108]], 38, { r: 4, b: 4, seg: 3 }));
// escopeta: madeira, retrátil e só o punho
p('s_esc_mad', 'madeira', g.body([[-508, -44, -168, 40, 2.8], [-496, -42, -166, 42, 2.7], [-440, -36, -140, 41, 2.5], [-380, -30, -110, 38, 2.4], [-330, -24, -82, 34, 2.3], [-290, -14, -64, 32, 2.3], [-256, 0, -54, 32, 2.5], [-226, 10, -47, 31, 3], [-212, 14, -45, 31, 3.4]], { steps: 8, seg: 52 }));
p('s_esc_mad', 'borracha', g.plate([[-526, -42], [-507, -40], [-507, -169], [-522, -170], [-530, -150]], 39, { r: 4, b: 4, seg: 3 }));
const punhoE = (id) => p(id, 'polimero', g.body([[-262, 8, -40, 30, 3], [-246, 12, -46, 31, 3], [-212, 15, -46, 31, 3.4]], { steps: 5, seg: 40 }), g.post([[-148, -292, -246, 28, 2.8], [-140, -294, -244, 31, 2.8], [-110, -282, -236, 30, 2.7], [-80, -268, -228, 29, 2.7], [-50, -256, -216, 29, 2.8], [-34, -252, -212, 29, 3]], { steps: 6, seg: 36 }));
punhoE('s_esc_tat'); retratil('s_esc_tat', -254, -8, { L: 222 });
punhoE('s_esc_punho');
p('s_esc_punho', 'aco', g.wire([[-258, -2, -6], [-272, 0, -8], [-277, 1, 0], [-272, 0, 8], [-258, -2, 6]], 2, { seg: 8 }));
// pistola: braço que prende no punho e no trilho, com apoio dobrável
p('s_pis_ronin', 'polimero', S.map((s) => g.plate([[-204, -14], [-60, -14], [-54, -20], [-60, -29], [-196, -27], [-206, -22]], 4, { r: 2, b: 1.4, z: 19 * s })), g.plate([[-232, -14], [-200, -14], [-200, -34], [-216, -40], [-232, -36]], 42, { r: 3, b: 3 }), S.map((s) => g.box(-62, -54, -28, -14, 8, { z: 17 * s, r: 1.6 })));
p('s_pis_ronin', 'anodizado', S.map((s) => deX(5, 190, -320, -24, 12 * s)), g.plate([[-420, -10], [-406, -10], [-406, -98], [-414, -104], [-420, -98]], 34, { r: 4, b: 3 }), g.strip([[-408, -92], [-360, -50], [-326, -25]], 7, 26, { smooth: 4, b: 1.4 }));
p('s_pis_ronin', 'borracha', g.plate([[-428, -8], [-419, -6], [-419, -102], [-426, -102]], 34, { r: 3, b: 2.6 }));
// funil do punho da pistola
p('x_funil', 'anodizado', g.plate([[-206, -104], [-143, -114], [-138, -126], [-142, -130], [-210, -122], [-213, -114]], 37, { r: 3, b: 3.4 }).subtract(g.plate([[-200, -96], [-148, -104], [-140, -134], [-206, -128]], 25.4, { b: 0 }), g.plate([[-196, -128], [-150, -134], [-150, -112], [-196, -112]], 60, { r: 2, b: 0 }).intersect(g.box(-300, -100, -140, -121, 60))));

/* ---------- guarda-mãos trocáveis ---------- */
// submetralhadora de 9 mm com lanterna embutida
p('i_mp5_lan', 'polimero', g.body([[-213, 15, -33, 46, 3.4], [-196, 15, -37, 50, 3.2], [-110, 14, -36, 50, 3.2], [-72, 13, -34, 48, 3.4]], { steps: 8, seg: 44 }).subtract(...[-184, -168, -152, -136, -120].flatMap((x) => S.map((s) => g.box(x, x + 6, -28, 2, 5, { z: 26 * s, r: 2 })))), g.plate([[-120, -30], [-66, -30], [-60, -36], [-60, -58], [-112, -52]], 34, { r: 4, b: 4 }));
p('i_mp5_lan', 'anodizado', T([[-66, 14], [-64, 16.4], [-40, 16.4], [-39, 15.4]], { y: -46, seg: 36 }).subtract(T([[-46, 13], [-30, 14]], { y: -46, seg: 32 })));
p('i_mp5_lan', 'lente_clara', T([[-45, 0.01], [-43.6, 12.8]], { y: -46, seg: 28 }));
p('i_mp5_lan', 'borracha', S.map((s) => g.plate([[-150, -14], [-126, -14], [-126, -4], [-150, -4]], 3, { r: 3, b: 1, z: 25.4 * s })));
M.i_mp5_lan = { foco: [-38, -46, 0] };
// telhas da escopeta (andam junto com a bomba)
const furoE = [g.bar(circle(13.6, 32), 60, 280, { y: -27.6 }), g.box(60, 280, -14, 20, 26)];
p('i_esc_mad', 'madeira', g.body([[97, -8, -46, 44, 2.6], [104, -7, -50, 50, 2.5], [170, -7, -53, 53, 2.4], [232, -7, -50, 50, 2.5], [241, -8, -46, 44, 2.6]], { steps: 6, seg: 48 }).subtract(...furoE, ...Array.from({ length: 11 }, (_, i) => S.map((s) => g.box(116 + i * 10, 119 + i * 10, -44, -13, 5, { z: 27.4 * s, r: 1.2 }))).flat()));
p('i_esc_tat', 'polimero', g.body([[97, -8, -46, 46, 3.4], [106, -7, -48, 50, 3.4], [232, -7, -48, 50, 3.4], [241, -8, -46, 46, 3.4]], { steps: 4, seg: 48 }).subtract(...furoE, ...Array.from({ length: 6 }, (_, i) => S.map((s) => g.box(112 + i * 21, 122 + i * 21, -38, -15, 4, { z: 26 * s, r: 2 }))).flat()));
p('i_esc_tat', 'anodizado', g.rail(112, 236, -8.4).rotate(180, 0, 0).move(0, -56, 0), S.map((s) => T([[176, 9.6], [177, 10.8], [250, 10.8], [252, 13], [270, 13], [271, 12]], { y: -34, z: 34 * s, seg: 32 }).subtract(T([[264, 10], [276, 11.4]], { y: -34, z: 34 * s, seg: 28 }))).slice(1), g.box(184, 214, -44, -24, 10, { z: -26 }));
p('i_esc_tat', 'lente_clara', T([[265, 0.01], [266, 10]], { y: -34, z: -34, seg: 24 }));
p('i_esc_tat', 'borracha', T([[170, 6], [171, 7], [177, 7]], { y: -34, z: -34, seg: 20 }));
M.i_esc_tat = { foco: [272, -34, -34], trilho: -56 };

/* =============================== PENTES =============================== no lugar da arma */
const linhas = (us, a, b, w = 4.6, h = 0.9) => us.map((u) => ({ p: Array.from({ length: 9 }, (_, i) => [lerp(a, b, i / 8), u]), w, h }));
const balas = (id, x, y, b, z = 3.4, dy = 7.6) => { const a = g.round(x, y, -z, { ...b, seg: 14 }), c = g.round(x, y - dy, z, { ...b, seg: 14 }); p(id, 'latao', a.shell, c.shell); p(id, 'cobre', a.bullet, c.bullet); };
const b762 = { r: 5.6, len: 38.7, bullet: 3.95 }, b556 = { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }, b308 = { r: 5.95, len: 51.2, bullet: 3.92, tip: 19.4, neck: 4.35 }, b9 = { r: 4.93, len: 19.15, bullet: 4.51, tip: 10.4 }, b45 = { r: 6, len: 22.8, bullet: 5.7, tip: 9 }, b338 = { r: 7.4, len: 69, bullet: 4.3, tip: 24, neck: 4.7 };
// AK
const bocaAk = () => [g.box(-108.6, -103, -52, -30, 9, { r: 1 }), g.box(-107, -53, -26, -11, 23, { r: 1 }).subtract(g.box(-104.5, -40, -40, 0, 19)), S.map((s) => g.plate([[-104, -12.4], [-74, -12.4], [-68, -11], [-68, -9.4], [-104, -9.4]], 4, { b: 0.5, z: 9.4 * s }))];
const secAk = shape([[-12.9, -23.4], [-12.9, 13.6], [-9.9, 16.6], [-9.9, 25], [-7.6, 27.2], [7.6, 27.2], [9.9, 25], [9.9, 16.6], [12.9, 13.6], [12.9, -23.4], [8.2, -27], [-8.2, -27]]);
const penteAk = (id, len, mat, o = {}) => { const c = g.mag({ x: -82.1, y: -20, len, d: 54.4, w: 25.8, lean: 5.26, radius: o.R ?? 218, steps: 26, sec: secAk, foot: o.pe ?? [4.6, 0.9], lines: o.l ?? linhas([-12, -3, 6], 18, len - 24) }); p(id, mat, c.body, c.foot, bocaAk()); balas(id, -103.5, -14.6, b762); return c; };
penteAk('p_ak_45', 262, 'aco', { R: 262 });
{ const c = penteAk('p_ak_tat', 186, 'polimero', { pe: [12, 2.4], l: [30, 48, 66, 84, 102, 120, 138].flatMap((s) => [{ p: [[s, -18], [s + 6, 0], [s, 12]], w: 5, h: 1.3 }]) }); const e = c.at(196, 0); p('p_ak_tat', 'borracha', g.wire([[e[0] - 10, e[1] + 4, 0], [e[0] - 4, e[1] - 26, 0], [e[0] + 8, e[1] - 26, 0], [e[0] + 14, e[1] + 6, 0]], 3, { seg: 8 })); }
const tambor = (id, x0, x1, y, r, mat, z = 0) => p(id, mat, T([[x0, r - 5], [x0 + 3, r - 1], [x0 + 5, r], [x1 - 5, r], [x1 - 3, r - 1], [x1, r - 5]], { y, z, seg: 52 }).subtract(...Array.from({ length: 9 }, (_, i) => g.box(x1 - 1.6, x1 + 4, r * 0.34, r * 0.8, 5, { r: 2 }).rotate(i * 40, 0, 0).move(0, y, z)), ...Array.from({ length: 9 }, (_, i) => g.box(x0 - 4, x0 + 1.6, r * 0.34, r * 0.8, 5, { r: 2 }).rotate(i * 40, 0, 0).move(0, y, z))), deX(r * 0.22, 4, x1 + 1, y, z), deX(r * 0.22, 4, x0 - 1, y, z));
p('p_ak_tambor', 'aco', g.mag({ x: -82.1, y: -20, len: 62, d: 54.4, w: 25.8, lean: 5.26, steps: 2, sec: secAk, foot: [2, 1] }).body, bocaAk(), g.plate([[-108, -62], [-46, -62], [-42, -84], [-106, -84]], 34, { r: 2, b: 1.4 }));
tambor('p_ak_tambor', -104, -42, -132, 58, 'aco'); balas('p_ak_tambor', -103.5, -14.6, b762);
// 5,56: M4 em x=-50.2 e SCAR em x=-32.8 usam o mesmo desenho. d(): deslocamento da arma
const sec556 = shape([[-8.4, -30.7], [8.4, -30.7], [11.2, -28], [11.2, 25], [9.4, 29.2], [6.4, 30.7], [-6.4, 30.7], [-9.4, 29.2], [-11.2, 25], [-11.2, -28]]);
const topo556 = (x) => [g.box(x - 30.4, x + 30, -18, -9.4, 21.6, { r: 1 }).subtract(g.box(x - 28.6, x + 37, -40, 0, 18.6)), S.map((s) => g.plate([[x - 28.4, -10.4], [x - 3, -10.4], [x + 5, -13], [x + 5, -15], [x - 28.4, -15]], 3.4, { b: 0.5, z: 8.9 * s }))];
const X5 = -50.2;
{
  const c = g.mag({ x: X5, y: -14, len: 184, d: 61.4, w: 23.4, lean: 1.6, straight: 62, radius: 330, steps: 26, sec: sec556, foot: [11, 2.6], lines: [96, 110, 124, 138, 152, 166].map((s) => ({ p: [[s, -24], [s, 22]], w: 5, h: 1.2 })) });
  p('p_556_jan', 'polimero', c.body, c.foot, topo556(X5));
  p('p_556_jan', 'fume', S.map((s) => g.plate([[X5 - 3, -84], [X5 + 7, -84], [X5 + 9.6, -122], [X5 - 0.4, -122]], 1.4, { r: 3, b: 0.4, z: 11.5 * s })));
  p('p_556_jan', 'latao', S.map((s) => [0, 1, 2, 3].map((k) => deX(3.1, 8, X5 + 3 + k * 0.8, -89 - k * 9.4, 11.2 * s, { segments: 10, bevel: 0 }))));
  balas('p_556_jan', X5 - 28, -13.4, b556, 3, 7.2);
}
{
  const c = g.mag({ x: X5, y: -14, len: 78, d: 61.4, w: 22.4, lean: 1.6, steps: 2, sec: sec556, foot: [2, 0] }), e = g.mag({ x: X5 + 2.2, y: -84, len: 150, d: 66, w: 39, lean: 3, radius: 420, steps: 18, r: 6, foot: [9, 2], lines: linhas([-20, 0, 20], 12, 136, 5, 1.1) });
  p('p_556_60', 'polimero', c.body, topo556(X5), g.plate([[X5 - 30, -78], [X5 + 33, -78], [X5 + 36, -92], [X5 - 31, -92]], 34, { r: 3, b: 3 }), e.body, e.foot);
  balas('p_556_60', X5 - 28, -13.4, b556, 3, 7.2);
}
{
  p('p_556_tambor', 'polimero', g.mag({ x: X5, y: -14, len: 96, d: 61.4, w: 22.4, lean: 1.6, steps: 2, sec: sec556, foot: [2, 0] }).body, topo556(X5), g.plate([[X5 - 30, -88], [X5 + 34, -88], [X5 + 35, -150], [X5 - 29, -150]], 36, { r: 4, b: 3 }));
  S.map((s) => tambor('p_556_tambor', X5 - 30, X5 + 34, -124, 44, 'polimero', 52 * s));
  p('p_556_tambor', 'fume', S.map((s) => T([[X5 - 31.4, 20], [X5 - 30.4, 36], [X5 - 29.8, 37]], { y: -124, z: 52 * s, seg: 40 })));
  balas('p_556_tambor', X5 - 28, -13.4, b556, 3, 7.2);
}
// FAL
const secF = shape([[-9.6, -39], [9.6, -39], [12.5, -36], [12.5, 33], [10, 37], [6.4, 39], [-6.4, 39], [-10, 37], [-12.5, 33], [-12.5, -36]]);
{
  const c = g.mag({ x: -55, y: -14, len: 196, d: 78, w: 25, lean: 3.4, straight: 100, radius: 700, foot: [2.2, 1.6], steps: 22, sec: secF, lines: linhas([-22, 0, 22], 42, 184) });
  p('p_fal_30', 'aco', c.body, c.foot); balas('p_fal_30', -90.6, -11.6, b308, 3.4, 8.6);
  p('p_fal_tambor', 'aco', g.mag({ x: -55, y: -14, len: 74, d: 78, w: 25, lean: 3.4, steps: 2, sec: secF, foot: [2, 1] }).body, g.plate([[-92, -72], [-10, -72], [-8, -92], [-92, -92]], 36, { r: 2, b: 1.4 }));
  tambor('p_fal_tambor', -92, -10, -140, 58, 'aco'); balas('p_fal_tambor', -90.6, -11.6, b308, 3.4, 8.6);
}
// 9 mm
const pente9 = (id, len, o = {}) => { const c = g.mag({ x: -231.6, y: -13, len, d: 34.4, w: 22.8, lean: 3.4, straight: o.reto ?? 70, radius: o.R ?? 330, r: 3, foot: [2.2, 1.6], steps: o.n ?? 22, lines: len > 70 ? linhas([-9.6, 9.6], 40, len - 12, 5) : [] }); p(id, 'aco', c.body, c.foot); balas(id, -246, -9.2, b9, 3.4, 8.2); };
pente9('p_mp5_45', 250, { R: 360 });
pente9('p_mp5_15', 108, { n: 8 });
pente9('p_mp5_tambor', 92, { n: 4 });
tambor('p_mp5_tambor', -250, -208, -142, 52, 'polimero');
// .45
{
  const f = (id, len, d, w, b, mat, x = -229) => { const c = g.mag({ x, y: -12, len, d, w, lean: 0, r: 3, foot: [7, 2], steps: 2, lines: linhas([-10, 10], 60, len - 16, 4.6) }); p(id, mat, c.body, c.foot); p(id, 'fume', S.map((s) => g.box(x - 4, x + 4, -len + 14, -84, 1.2, { z: (w / 2 + 0.1) * s, r: 0.4 }))); balas(id, x - 24 + (b === b9 ? 6 : 0), -9.4, b, 3.6, 9.4); };
  f('p_ump_35', 306, 48, 28, b45, 'polimero'); f('p_ump_9', 252, 40, 25, b9, 'aco', -228);
  p('p_ump_9', 'polimero', g.box(-256, -202, -80, -64, 32, { r: 2 }).subtract(g.box(-249, -207, -90, -50, 25.4)));
}
// .338, 10 tiros
{
  p('p_awm_10', 'aco', g.plate([[-116, -20], [-12, -20], [-10, -132], [-14, -140], [-112, -146], [-116, -140]], 29, { r: 2, b: 1.6 }).subtract(g.box(-112, -16, -40, 0, 22), S.flatMap((s) => [-86, -64, -42].map((x) => g.plate([[x - 4, -76], [x + 4, -76], [x + 4, -128], [x - 4, -128]], 3, { r: 3, b: 0, z: 14.6 * s })))));
  p('p_awm_10', 'polimero', g.plate([[-119, -138], [-8, -132], [-8, -142], [-119, -149]], 33, { r: 2.4, b: 2 }));
}
// escopeta: tubo longo e tampa curta
p('p_esc_8', 'aco', T([[254, 13.6], [256, 15], [290, 15], [292, 13.2], [404, 13.2], [406, 14.6], [424, 14.6], [428, 10]], { y: -27.6, seg: 36 }));
p('p_esc_8', 'anodizado', g.bar(circle(16.4, 32).move(0, -27.6).union(circle(14.6, 32)).union(rect(13, 24, 1).move(0, -14)).subtract(circle(13, 32).move(0, -27.6), circle(11.8, 32)), 384, 398, { b: 0.7 }), S.map((s) => g.screw(391, -14, 7 * s, 2.6, 'hex')));
p('p_esc_4', 'aco', T([[254, 13.6], [255, 14.8], [262, 14.8], [268, 12], [271, 6]], { y: -27.6, seg: 36 }), g.wire([[262, -40, -4], [262, -52, -9], [262, -58, 0], [262, -52, 9], [262, -40, 4]], 1.8, { seg: 8 }));
// pistola: 33 tiros e tambor
const incl = 20.8, pistola = (id, len, mat, pe) => { const c = g.mag({ x: -152, y: -12, len, d: 33.6, w: 21.8, lean: -incl, r: 3, foot: pe, steps: 2 }); p(id, mat, c.body, c.foot); balas(id, -157, -7.4, b9, 3.2, 8.4); return c; };
pistola('p_gl_33', 204, 'polimero', [6, 2.6]);
{ const c = pistola('p_gl_tambor', 128, 'polimero', [3, 2]), e = c.at(150); tambor('p_gl_tambor', e[0] - 19, e[0] + 19, e[1] - 16, 43, 'polimero'); }

log('@@' + JSON.stringify(M).slice(0, 1990)); log('@@' + JSON.stringify(M).slice(1990, 3980)); log('@@' + JSON.stringify(M).slice(3980, 5970)); log('@@' + JSON.stringify(M).slice(5970));
