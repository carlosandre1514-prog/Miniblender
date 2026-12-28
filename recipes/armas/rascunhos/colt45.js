// Rascunho, revólver de ação simples: .45 Colt, cano de 5½ polegadas. 279 mm de comprimento. A boca do cano fica em x = -10.
const g = gun('Rascunho, revólver de ação simples', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.5 });
const M = g.metal(), aco = g.steel('#9a9da0', 0.24);
// caixa de têmpera colorida, em tons de azul, palha e cinza
const temp = mat({ color: '#7d7468', rough: 0.3, metal: 1 }).glsl('float a=fbm(warp(P*34.0,0.9,1.1),5), b=fbm(warp(P*58.0+7.0,0.7,1.4),4); vec3 k=mix(vec3(0.30,0.24,0.17),vec3(0.07,0.10,0.19),smoothstep(-0.10,0.22,a)); k=mix(k,vec3(0.34,0.33,0.33),smoothstep(0.08,0.34,b)); k=mix(k,vec3(0.16,0.07,0.08),smoothstep(0.24,0.4,a-b)); s.color=k; s.rough=sat(0.3+0.08*b);', {}, { label: 'Têmpera colorida' }).layer('cavitycolor', { color: '#0b0a09', amount: 0.5 }).layer('edgewear', { color: '#b7b6b2', amount: 0.25, metal: 1, rough: 0.3, scale: 3 }).layer('scratch', { amount: 0.25, scale: 2, depth: 0.2 });
g.part('Cano', g.barrel([[-142, 9.2], [-138, 9], [-12, 8], [-10, 7.6]], 11.4), M);
g.part('Massa de mira', g.plate([[-28, 7.4], [-27, 13], [-22, 17], [-18, 16.6], [-15, 12], [-13, 7.4]], 2.4, { r: 2, b: 0.5 }), M);
// alojamento da vareta extratora
g.part('Extrator', [g.turn([[-140, 4.6], [-139, 5.2], [-44, 5.2], [-42, 4.2]], { y: -9.4, z: 8.6, seg: 32 }).subtract(g.box(-134, -56, -11, -8, 6, { z: 15 })), g.turn([[-138, 2], [-34, 2]], { y: -9.4, z: 8.6, seg: 16 }), g.turn([[0, 2], [1, 5.4], [3, 5.4], [4, 2]], { seg: 28 }).rotate(0, 90, 0).move(-38, -10, 10), g.screw(-62, -9.4, 14, 1.8, 'slot', 90)], M);
// armação com ponte superior fina
let a = shape([[-141, 12], [-152, 15.6], [-206, 15.6], [-216, 13], [-219, 2], [-218, -22], [-222, -30], [-216, -35], [-150, -34], [-141, -26]]).round(2);
a = a.subtract(shape([[-149, 10], [-197, 10], [-197, -29], [-149, -29]]).round(1));
g.part('Armação', g.plate(a, 15, { b: 1.6, seg: 3 }).subtract(g.turn([[-224, 4.6], [-196, 4.6]], { seg: 24 }).subtract(g.box(-300, -199, -20, 20, 40)), g.both((s) => g.plate([[-199, 12], [-214, 11], [-216, -4], [-199, -4]], 1, { r: 3, b: 0, z: s * 7.6 }))).bevel({ width: 0.4, segments: 2, angle: 40 }), g.mark(temp, 'FERRABRÁS', -174, -31.6, -7.5, 26, { font: 'serif', fill: '#0c0b0a' }));
// escudo de recuo redondo e a portinhola de carga
g.part('Escudo de recuo', [g.turn([[-205, 14], [-203, 17.4], [-198.4, 18.6], [-197, 18.4]], { y: -9.4, seg: 64 }).intersect(g.box(-210, -190, -27, 11, 60)), g.plate(shape([[-197, 2], [-207, -1], [-209, -10], [-206, -20], [-197, -23]]).round(3), 7, { b: 2, z: 13.4 })], temp);
g.drum(-196, -150, -9.4, 20.6, 6, 11.6, { ang: 30, pitch: 12.6, flute: 4.6 });
g.part('Eixo do tambor', g.turn([[-150, 3.4], [-140, 3.4], [-126, 3.4], [-124, 4.8], [-118, 4.8], [-117, 3.8]], { y: -9.4, seg: 28 }), g.knurl(aco, -124, -117, 4.8, { y: -9.4 }));
// guarda-mato e punho de arado
g.part('Guarda-mato', [g.plate([[-146, -33], [-220, -33], [-224, -36], [-222, -39], [-196, -38], [-150, -36.6]], 12, { r: 1.4, b: 1 }), g.strip([[-160, -36], [-163, -48], [-172, -57], [-186, -60], [-200, -56], [-207, -47], [-208, -37]], 3, 8, { smooth: 7, b: 1.2 })], M);
const arado = [[-213, -31], [-221, -46], [-233, -66], [-246, -84], [-254, -100], [-263, -107], [-285, -107], [-289, -99], [-274, -77], [-256, -53], [-241, -34], [-231, -18], [-222, -12], [-216, -20]];
g.part('Alça do punho', g.plate(shape(arado).smooth(3), 12, { b: 1.4, seg: 3 }), M);
g.part('Talas', g.both((s) => g.plate(shape(arado).smooth(3).offset(-1.6), 12, { b: 7, seg: 6, z: s * 8.4 })), g.furniture(undefined, 1));
// cão de esporão alto
g.part('Cão', g.plate([[-208, -12], [-208, 6], [-214, 16], [-222, 24], [-233, 28], [-238, 25], [-230, 19], [-225, 10], [-222, -4], [-220, -14]], 7, { r: 1.8, b: 1.2 }), g.grip(temp, 'lines', [[-242, 31], [-224, 31], [-226, 20], [-242, 20]], { pitch: 1.2, border: false }));
g.part('Gatilho', g.trigger(-183, -36, { h: 20, w: 6, curve: 5, d: 4, lean: 4 }), aco);
g.part('Parafusos', [g.screw(-167, -31, 7.8, 2.2, 'slot', 20), g.screw(-188, -31.4, 7.8, 2.2, 'slot', 70), g.screw(-208, -21, 7.8, 2.6, 'slot', 110), g.screw(-144, -9.4, -7.8, 2.4, 'slot', 0), g.both((s) => g.screw(-257, -80, s * 14, 2.6, 'slot', 40))], M);
