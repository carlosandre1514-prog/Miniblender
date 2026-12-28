// Rascunho, pistola de ferrolho articulado: 9×19 mm. 222 mm de comprimento, 135 mm de altura, cano de 100 mm. x = 0 na boca.
const g = gun('Rascunho, pistola de ferrolho articulado', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.4 });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28);
g.part('Cano', [g.barrel([[-104, 9.4], [-99, 9.4], [-92, 8.4], [-20, 6.8], [-19, 7.8], [-3, 7.6], [0, 7.4]], 9.01), g.turn([[-104, 11], [-102.6, 11.6], [-99, 11.6], [-98, 10.6]], { seg: 48 })], M);
g.part('Massa de mira', [g.plate([[-18, 6.6], [-16, 9.6], [-10, 14], [-7.6, 14], [-5, 9.4], [-4, 6.6]], 3, { r: 0.8, b: 0.6 }), g.box(-18, -4, 6, 9, 7, { r: 0.8 })], M);
// receptor com o garfo de trás
let r = g.plate([[-102, 9.6], [-126, 9.6], [-150, 9.8], [-160, 7], [-178, 5], [-196, 6.6], [-207, 6], [-211, 0], [-208, -9], [-102, -9.6]], 21, { r: 2, b: 2.6, seg: 3 });
r = r.subtract(g.box(-215, -128, -2, 20, 13), g.turn([[-140, 7], [-108, 7]], { seg: 32 }));
g.part('Receptor', r.bevel({ width: 0.35, segments: 2, angle: 40 }), g.mark(M, 'FB', -122, 1.6, 10.5, 9, { font: 'serif' }));
// ferrolho de joelho: corpo, elo da frente, botões serrilhados e elo de trás
g.part('Ferrolho', [g.turn([[-150, 6.4], [-128, 6.4], [-127, 5.6]], { seg: 36 }), g.plate([[-150, -4], [-150, 8.6], [-146, 12], [-132, 12], [-128, 9], [-128, -4]], 13, { r: 1.6, b: 1.6 })], aco);
g.part('Extrator', g.box(-146, -126, 11, 13.4, 5, { r: 0.8 }), M);
g.part('Elo da frente', g.plate([[-150, 1], [-148, 9], [-154, 13], [-168, 12.4], [-174, 6], [-172, -2], [-156, -3]], 12.4, { r: 2.4, b: 1.6 }), aco);
g.part('Botões do joelho', g.both((s) => join([cylinder(9.4, 5.6, { segments: 48, bevel: 0.7 }).rotate(90, 0, 0).move(-161, 6.4, s * 13.4), cylinder(6, 4, { segments: 36 }).rotate(90, 0, 0).move(-161, 6.4, s * 10)])), M.glsl('vec3 q=P*1000.0-vec3(-161.0,6.4,0.0); float l=length(q.xy); float a=atan(q.y,q.x)*l/1.15; float k=smoothstep(8.9,8.4,l)*smoothstep(3.4,3.8,l)*step(0.9,abs(N.z)); vec2 w=vec2(q.x+q.y,q.x-q.y)/1.5; float h=min(1.0-abs(fract(w.x)-0.5)*2.0,1.0-abs(fract(w.y)-0.5)*2.0); s.height+=k*0.0003*h; s.color*=1.0+k*(0.5*h-0.3);', {}, { label: 'Serrilhado' }));
g.part('Elo de trás', [g.plate([[-166, 3], [-166, 10], [-172, 11.6], [-190, 9.4], [-203, 7.6], [-210, 3], [-209, -4], [-200, -6], [-184, -2]], 11.6, { r: 2, b: 1.8 }), g.plate([[-203, 6.6], [-199, 13.6], [-194, 13.6], [-190, 8]], 8, { r: 0.8, b: 0.8 }).subtract(g.box(-210, -180, 11.4, 20, 1.8))], aco);
// armação com o guarda-mato redondo e o punho muito inclinado
let a = g.plate(shape([[-88, -10], [-89, -21], [-94, -24.6], [-114, -27], [-153, -30], [-154, -46], [-174, -112], [-176, -115], [-215, -115], [-217, -110], [-201, -62], [-196, -44], [-198, -34], [-208, -26], [-217, -18], [-216, -11], [-208, -8]]).round(2), 19, { b: 2, seg: 3 });
a = a.union(g.strip([[-112, -25], [-114, -36], [-120, -46], [-131, -51], [-143, -48], [-152, -41], [-157, -34]], 4, 10, { smooth: 7, b: 1.4 }));
a = a.subtract(g.box(-147, -121, -32, -18, 7));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
// placa lateral com o ressalto e a alavanca do gatilho
g.part('Placa lateral', [g.plate([[-108, -9.6], [-148, -9.6], [-150, -18], [-143, -26], [-120, -26], [-110, -19]], 4, { r: 3, b: 1.4, z: -11.4 }), g.plate([[-128, -14], [-144, -14], [-142, -23], [-130, -23]], 4, { r: 2.4, b: 1.2, z: -12.6 })], M);
g.part('Alavanca de desmontagem', [g.pin(-100, -15.4, 4, 23), g.plate([[-108, -12.6], [-96, -11.6], [-94, -15], [-97, -19], [-106, -17.4]], 3, { r: 1.6, b: 0.8, z: -11.4 })], M);
g.part('Trava', [g.plate([[-201, -12], [-206, -14], [-206, -20], [-200, -30], [-194, -33], [-191, -30], [-198, -20], [-198, -13]], 2.4, { r: 1.4, b: 0.6, z: -11.2 }), cylinder(4, 4, { segments: 28, bevel: 0.6 }).rotate(90, 0, 0).move(-193, -31, -12)], g.grip(M, 'lines', [[-208, -10], [-196, -10], [-196, -18], [-208, -18]], { pitch: 1.1, border: false }));
const tala = [[-158, -36], [-190, -37], [-193, -46], [-196, -58], [-212, -108], [-209, -111], [-179, -111], [-176, -107], [-157, -48]];
g.part('Talas', g.both((s) => g.plate(tala, 7, { r: 3, b: 3.2, seg: 4, z: s * 11.4 })), g.grip(g.furniture(undefined, 1), 'checker', [[-161, -43], [-187, -43], [-207, -106], [-181, -106]], { pitch: 1.25 }));
g.part('Parafusos', g.both((s) => g.screw(-196, -103, s * 14.4, 2.8, 'slot', 40)), aco);
g.part('Botão do carregador', g.pin(-154, -38.6, 4.2, 24), g.knurl(M, -162, -146, 2));
g.part('Gatilho', g.trigger(-131, -26, { h: 21, w: 7, curve: 6, d: 6 }), M);
g.part('Pinos', [g.pin(-205, -14, 2.6, 21.6), g.pin(-181, -20, 1.8, 21.4)], aco);
g.part('Base do carregador', [g.plate([[-217, -114.6], [-176, -114.6], [-174, -119], [-177, -124], [-216, -124], [-219, -119]], 19, { r: 1.6, b: 2 }), g.both((s) => cylinder(5.6, 3, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(-196, -119.4, s * 9.6))], g.steel('#b9bcbe', 0.3));
