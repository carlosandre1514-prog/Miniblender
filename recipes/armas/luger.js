// P08, pistola 9×19 mm de ferrolho articulado: ao recuar, o joelho dobra para cima. 222 mm de comprimento, 135 mm de altura, cano de 100 mm, 8 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('P08', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.42 });
const M = g.metal(), palha = g.steel('#a98a4e', 0.34), aco = g.steel('#8a8d90', 0.28), esc = g.steel('#55585c', 0.4), cx = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r);

/* ---------- cano afinado com o anel da massa ---------- */
g.part('Cano', [g.barrel([[-103, 9.6], [-100, 9.6], [-95, 8.9], [-84, 8.4], [-22, 6.9], [-20.4, 7.9], [-4, 7.7], [-3.4, 7], [0, 6.8]], 9.02, { crown: 1.2 }), g.turn([[-108, 8.6], [-103.4, 8.6]], { bore: 5.1, seg: 48 }), g.turn([[-103.6, 10.4], [-102.6, 11.2], [-100.4, 11.2], [-99.4, 10.2]], { bore: 8, seg: 56 })], g.soot(M, 0, 9, 0.5));
g.part('Massa de mira', [g.box(-18.6, -5.6, 6.4, 9, 7.4, { r: 0.6 }), g.plate([[-17, 8.4], [-15.4, 10.6], [-11.4, 14.6], [-9.4, 14.6], [-7.6, 10.4], [-7, 8.4]], 2.6, { r: 0.5, b: 0.45 })], M);

/* ---------- receptor em garfo, que recua com o cano ---------- */
let r = g.plate([[-101.4, 10.4], [-109, 10.8], [-128, 10.8], [-137, 9.6], [-143, 6.6], [-150, 3.4], [-172, 3], [-181, 5.4], [-190, 7.4], [-205, 7.6], [-211, 5], [-213, 0], [-211.4, -6], [-206, -9.6], [-101.4, -9.6]], 21.4, { r: 1.6, b: 2, seg: 4 });
r = r.subtract(g.box(-220, -109.4, -7.6, 30, 14.2), g.turn([[-112, 8.65], [-95, 8.65]], { seg: 48 }), g.box(-200, -112, -30, -7, 11), g.pin(-203, 1.5, 2.6, 40));
g.part('Receptor', r.bevel({ width: 0.3, segments: 2, angle: 40 }), g.mark(g.brand(M, -120, 1.4, 10.8, 12, { look: 'emblema' }), 'CAL. 9 mm', -121, 1.4, -10.7, 13, { font: 'serif' }));
// placa da câmara com a marca por cima
g.part('Anel da câmara', g.turn([[-128, 10.9], [-126.8, 11.4], [-110, 11.4], [-109, 10.9]], { bore: 9.4, seg: 64 }).intersect(g.box(-130, -100, 5, 20, 30)), M);

/* ---------- ferrolho, elos do joelho e botões recartilhados ---------- */
let b = g.box(-141, -109.8, -6.8, 9.4, 13.4, { r: 1 });
b = b.union(g.turn([[-141, 6.7], [-109, 6.7], [-108.3, 5.6]], { seg: 40 })).subtract(g.box(-150, -128.6, -10, 20, 8.6), g.turn([[-110, 5.1], [-106, 5.1]], { seg: 36 }), g.box(-131, -108, 6.9, 12, 5.4), g.pin(-134, 1, 2.1, 30), g.turn([[-130, 1], [-104, 1]], { seg: 12 }), g.box(-141, -114, -9, -5.4, 6));
g.part('Ferrolho', b.bevel({ width: 0.3, segments: 2, angle: 36 }), aco);
g.part('Extrator', g.plate([[-130.6, 7], [-108.6, 6.6], [-106.4, 5.4], [-106, 7.6], [-109, 9.6], [-124, 10.6], [-130.6, 10]], 5, { r: 0.4, b: 0.5 }), g.mark(M, 'CARREGADA', -118, 8.4, -2.5, 9, { font: 'serif', fill: '#e8e4d6' }));
// elo da frente: do pino do ferrolho ao joelho
const elo = (p, w, b = 0.9) => g.plate(shape(p).round(1), w, { b, seg: 3 });
g.part('Elo da frente', [elo([[-131, -2.6], [-130.6, 3.6], [-134, 5.8], [-141, 6.6], [-150, 9], [-157, 9.4], [-164, 6], [-165.4, 2], [-163, -2], [-158, -3], [-140, -3.6]], 8.2), g.pin(-134, 1, 2, 13.2)], aco);
// elo de trás com os botões e a alça de mira
let et = elo([[-157.4, 1], [-158, 7.6], [-162, 9.8], [-172, 9.8], [-184, 8.6], [-196, 8], [-206, 7], [-209, 2], [-207.4, -3], [-203, -4.6], [-196, -4], [-184, -2.4], [-170, -2.4], [-161, -3]], 13.4, 1.1).subtract(g.box(-170, -150, -20, 6.4, 8.8), g.box(-170, -156, 5, 20, 8.8));
g.part('Elo de trás', et, g.mark(aco, 'P08', -186, 4, -6.7, 9, { font: 'serif' }));
g.part('Alça de mira', g.plate([[-204.6, 6], [-203, 10], [-201, 12.4], [-198.6, 12.4], [-195.4, 9.4], [-193, 6.4]], 9, { r: 0.4, b: 0.6 }).subtract(g.plate([[-1.1, 13], [0, 10.6], [1.1, 13]], 40, { b: 0 }).rotate(0, 90, 0).move(-200, 0, 0)), aco);
g.part('Botões do joelho', g.both((s) => g.turn([[6.4, 5], [7.4, 7.4], [10.4, 8.6], [11, 9.6], [15.4, 9.6], [16, 9], [16, 3.6], [15.4, 3.2], [15.4, 0]].map(([x, q]) => [x, q]), { seg: 72 }).rotate(0, s > 0 ? -90 : 90, 0).move(-162, 5.6, 0)), aco.glsl('vec3 q=P*1000.0-vec3(-162.0,5.6,0.0); float l=length(q.xy); float k=smoothstep(8.9,8.4,l)*smoothstep(3.9,4.3,l)*smoothstep(0.7,0.95,abs(N.z)); vec2 w=vec2(q.x+q.y,q.x-q.y)/1.5; float h=min(1.0-abs(fract(w.x)-0.5)*2.0,1.0-abs(fract(w.y)-0.5)*2.0); s.height+=k*0.00032*h; s.color*=1.0+k*(0.5*h-0.3);', {}, { label: 'Serrilhado' }));
g.part('Pino de trás', g.pin(-203, 1.5, 2.5, 21.6), palha);
g.part('Cápsula', g.cartridge('9x19', -108.1, 0).shell, g.brass());

/* ---------- armação ---------- */
let F = cx([[-86, -7], [-86, -18], [-88, -22.6], [-93, -25], [-114, -27], [-150, -30], [-176, -34], ...smooth2([[-194, -36], [-203, -32], [-211, -25], [-216.4, -17.4], [-216.6, -13], [-213, -9.6], [-206, -7]], 4), [-200, -7]], 21, 1.8, 0.8);
F = F.add(cx([[-150, -20], [-152.4, -36], [-156, -50], ...smooth2([[-160, -62], [-168, -84], [-176.6, -108], [-181, -126]], 4), [-224, -126], ...smooth2([[-219.6, -108], [-210.6, -84], [-202.4, -62], [-197, -46], [-196.4, -37], [-200, -28]], 5), [-196, -14]], 21, 4, 0.8), 2.4);
let G = cx([...smooth2([[-110, -24], [-110.8, -33], [-114.4, -43], [-121, -50.6], [-131, -54.4], [-141.6, -53], [-150, -48.6], [-156, -42]], 5), [-154, -35.6], ...smooth2([[-148, -43], [-140, -47.6], [-131, -48.8], [-123.6, -46], [-118.6, -40], [-116.2, -32], [-115.6, -25]], 5)], 9.6, 1.5, 0.6);
F = F.add(G, 1.2);
let a = g.pistolFrame(F, { y: -9.65, poco: { x: -180.6, y: -64, lean: 19.4, d: 31, w: 13.4 }, canal: { x0: -146, x1: -80, w: 12.6, y: -15 }, caixa: { x0: -211, x1: -110, w: 12, y: -24 }, gatilho: { x0: -146, x1: -118, w: 8, y: -40 }, sola: -115.4,
  corta: [g.box(-150, -108, -27, -9, 8, { z: -9 }), g.box(-206.5, -190, -110, -60, 7).move(30, 0, 0)].slice(0, 1) });
a = a.union(g.both((s) => g.box(-212, -96, -14, -9.65, 2.6, { z: s * 8, r: 0.3 })));
g.part('Armação', a, g.mark(g.mark(M, 'FB-26-042', -99, -18, 10.5, 15, { font: 'serif' }), 'FEITA NO BRASIL', -128, -20, 10.5, 24, { font: 'serif' }));
// placa lateral com o ressalto redondo sobre a alavanca do gatilho
g.part('Placa lateral', [g.plate([[-108.6, -10], [-148.4, -10], [-150, -17], [-147, -23.6], [-141, -26.6], [-120, -25.6], [-111, -20]], 3.6, { r: 2.4, b: 0.9, z: -10.3 }), g.plate(shape([[-126.6, -12], [-141.4, -12], [-143, -18], [-140, -23.4], [-130, -23.4], [-126, -18]]).round(3.4), 3.4, { b: 1.4, seg: 4, z: -12.4 })], g.brand(M, -99, -99, 0, 1, { look: 'linha', model: 'P08', cal: '9x19', serial: 'FB-26-042' }));
g.part('Alavanca de desmontagem', [g.pin(-97.4, -15.4, 3.6, 21.4), g.plate([[-106.6, -13.6], [-98, -11.6], [-93.4, -13], [-93, -17], [-97, -19.6], [-105.6, -17.6]], 2.6, { r: 1.7, b: 0.7, z: -11.6 })], g.grip(palha, 'lines', [[-108, -12], [-101.6, -12], [-101.6, -19], [-108, -19]], { pitch: 1, depth: 0.35, border: false, side: -1 }));
g.part('Trava', [g.plate([[-198.6, -13], [-203.4, -13], [-206.4, -16.6], [-205, -22], [-199.8, -30], [-195.6, -34.4], [-192, -33], [-193, -29], [-197.4, -22], [-198.4, -17]], 2.2, { r: 1.2, b: 0.5, z: -11.4 }), g.pin(-194, -31.6, 3.4, 4).move(0, 0, -11.4), g.box(-206, -199.4, -17.4, -13.4, 3.2, { z: -12.4, r: 0.6 })], g.grip(palha, 'lines', [[-208, -12], [-198, -12], [-198, -18.6], [-208, -18.6]], { pitch: 1, depth: 0.35, border: false, side: -1 }));
const tala = shape([[-157, -36], [-190, -37.4], ...smooth2([[-193.4, -40], [-194.6, -48], [-199.6, -62], [-208, -85], [-216, -107]], 5), [-214, -112.6], [-181, -112.6], [-177.4, -110], ...smooth2([[-170.4, -91], [-162.6, -70], [-157.4, -54], [-155, -42]], 4)]).round(1.2), p1 = [-206.4, -102.4];
g.part('Talas', g.both((s) => g.plate(tala, 7.4, { b: 3, seg: 6, z: s * 13 }).subtract(g.pin(...p1, 3.4, 5).move(0, 0, s * 17.8))), g.grip(g.furniture(undefined, 1), 'checker', [[-160, -42], [-189.4, -43], [-195.4, -63], [-211, -106.6], [-183, -106.6], [-164.4, -57]], { pitch: 1.2, depth: 0.45 }));
g.part('Parafusos', g.both((s) => g.screw(...p1, s * 15.4, 2.8, 'slot', 40)), esc);
g.part('Botão do carregador', [g.turn([[-13.4, 3.6], [-12.4, 4.2], [0, 4.2]], { seg: 32 }).rotate(0, -90, 0).move(-153.6, -41, 0), g.pin(-153.6, -41, 3, 22)], g.grip(palha, 'checker', [[-159, -36], [-148, -36], [-148, -46], [-159, -46]], { pitch: 1, depth: 0.35, border: false }));
g.part('Pinos', [g.pin(-134, -19.4, 2, 21.2), g.pin(-206, -14, 2.4, 21.2)], palha);
g.part('Gatilho', g.plate([...smooth2([[-128, -20], [-128.6, -27], [-130.6, -33.4], [-130.8, -38.6], [-128.6, -43.6], [-125.8, -46.4]], 5), [-126.8, -47.8], [-129.4, -47.4], ...smooth2([[-133.6, -44.4], [-137, -38.6], [-138.8, -31.6], [-139.8, -25], [-139.6, -20]], 5)], 7, { r: 0.5, b: 1.4, seg: 3 }), palha);

/* ---------- carregador de 8 tiros com a base torneada de alumínio ---------- */
const T = (m) => m.move(0, 0, 0);
g.part('Botões da base', g.both((s) => g.turn([[7, 5.4], [10.6, 5.8], [11.4, 5], [11.4, 2.4], [10.9, 0]], { seg: 40 }).rotate(0, s > 0 ? -90 : 90, 0).move(-201.4, -120.6, 0)), g.steel('#c3c6c8', 0.34));
g.part('Pino do transportador', g.pin(-166.2, -45, 2.6, 3).move(0, 0, 7.4), esc);
const P = g.pistolMag({ x: -180.6, y: -64, lean: 19.4, d: 30.2, w: 12.6, up: 55.6, down: 50.4, cal: '9x19', n: 8, bico: 3, look: g.metal('Niquelado'), furos: [[36, 0.62], [28, 0.62], [20, 0.62], [12, 0.62], [4, 0.62], [-4, 0.62]], furo: 1.5, reta: true, base: [[-20, -51.4], [19.6, -51.4], [22.4, -53.4], [22, -59], [18, -61.6], [-18, -61.6], [-22, -58.6], [-22, -53.6]], bw: 17, baseLook: g.steel('#b9bcbe', 0.34), junto: ['Botões da base', 'Pino do transportador'] });

/* ---------- joelho: a posição de cada elo sai da conta do triângulo ---------- */
const R = [-203, 1.5], K = [-162, 2.8], B = [-134, 1], L1 = Math.hypot(K[0] - B[0], K[1] - B[1]), L2 = Math.hypot(K[0] - R[0], K[1] - R[1]), gr = (v) => (v * 180) / Math.PI, curso = 40, ang = (d) => {
  const D = B[0] - R[0] - d, c = (q) => Math.acos(Math.max(-1, Math.min(1, q)));
  return [gr(c((L2 * L2 + D * D - L1 * L1) / (2 * L2 * D))), gr(c((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))];
}, z0 = ang(0), passos = Array.from({ length: 8 }, (_, i) => ang((curso * (i + 1)) / 8)), z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
g.joint('eixo_elo_frente', B[0], B[1], 0, ['Elo da frente']);
g.joint('eixo_ferrolho', B[0], B[1], 0, ['Ferrolho', 'Extrator', 'eixo_elo_frente']);
g.joint('eixo_elo_tras', R[0], R[1], 0, ['Elo de trás', 'Alça de mira', 'Botões do joelho']);
g.joint('eixo_capsula', -98, 0, 0, ['Cápsula']);
g.joint('eixo_cano', -100, 0, 0, ['Cano', 'Massa de mira', 'Receptor', 'Anel da câmara', 'Pino de trás', 'eixo_ferrolho', 'eixo_elo_tras']);
g.joint('eixo_gatilho', -134, -19.4, 0, ['Gatilho']); g.joint('eixo_trava', -194, -31.6, 0, ['Trava']); g.joint('eixo_retem', -153.6, -41, 0, ['Botão do carregador']); g.joint('eixo_desmontagem', -97.4, -15.4, 0, ['Alavanca de desmontagem', ]);
g.socket('soquete_boca', 0, 0); g.socket('soquete_ejecao', -112, 12, 0); g.socket('soquete_mira', -200, 12); g.socket('soquete_mao_direita', -186, -74); g.socket('soquete_mao_esquerda', -164, -78);
g.clips({
  mag: { joint: 'eixo_carregador', out: P.out, seat: P.seat },
  bolt: { joint: 'eixo_ferrolho', travel: curso, lock: true, with: { eixo_elo_tras: passos.map((p) => ({ rz: p[0] - z0[0] })), eixo_elo_frente: passos.map((p) => ({ rz: z0[1] - p[1] })), eixo_cano: [{ x: -5 }, ...Array.from({ length: 7 }, () => ({ x: -5 }))] } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } }, latch: { joint: 'eixo_retem', press: { z: 1.6 } }, select: { joint: 'eixo_trava', stops: [{ rz: 24 }, { rz: 0 }] },
  shell: { joint: 'eixo_capsula', at: { x: -14, y: 10 }, speed: [-0.5, 2.7, 0.4] }, rate: 900, kick: 1.5, tilt: { rx: -28, rz: 14 },
});
g.anim('Desmontar', { seconds: 5.4, cues: [[0.2, 'carregador_solta'], [1, 'clique'], [4.9, 'carregador_trava']] }, {
  eixo_carregador: [[0, { x: 0, y: 0 }], [0.6, P.sai(190)], [4.7, P.sai(190)], [5.2, { x: 0, y: 0 }]], eixo_desmontagem: [[0.8, { rz: 0 }], [1.2, { rz: -88 }], [4.3, { rz: -88 }], [4.6, { rz: 0 }]],
  eixo_cano: [[1.3, z], [1.9, { ...z, x: 150 }], [2.3, { ...z, x: 150, y: 46 }], [3.4, { ...z, x: 150, y: 46 }], [3.7, { ...z, x: 150 }], [4.2, z]],
  eixo_capsula: [[1.2, z], [1.21, { ...z, show: false }], [4.6, { ...z, show: false }], [4.62, { ...z, show: true }]],
});
