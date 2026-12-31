// Escopeta de dois canos paralelos com cães à mostra, calibre 12, que quebra para carregar. 960 mm de comprimento, canos de 508 mm, 2 tiros. Milímetros, x = 0 na frente da báscula, y = 0 no eixo dos canos.
const g = gun('Cano Duplo 12', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.42 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#a4a7aa', 0.28), esc = g.steel('#55585c', 0.42), prata = g.metal('Niquelado'), DZ = 13.4, HX = -4, HY = -27;

/* ---------- canos com fita, trava e massa ---------- */
const um = (z) => g.turn([[-48, 14.6], [-10, 14.6], [40, 13.2], [160, 12], [456, 11.4], [460, 10.8]], { z, seg: 80 }).subtract(g.turn([[-52, 10.6], [22, 10.4], [30, 9.25], [470, 9.25]], { z, seg: 64 }), g.turn([[-52, 11.4], [-46.4, 11.4]], { z, seg: 56 }));
g.part('Cano', [um(DZ), um(-DZ)], M);
g.part('Fita dos canos', [g.plate([[-47, 2], [-47, 14.4], [30, 13], [456, 10.4], [456, 2]], 9, { b: 0.6 }), g.plate([[-20, -4], [456, -4], [456, -8], [40, -10], [-20, -12]], 8, { b: 0.6 })], M);
g.part('Trava dos canos', [g.plate([[-46, -10], [-46, -34], [-40, -38], [-18, -38], [-12, -30], [-6, -36], [4, -34], [8, -26], [8, -10]], 12, { r: 1.4, b: 1 }), g.turn([[20, 0.6], [22, 5], [30, 6], [44, 6], [48, 4]], { y: -17, seg: 32 })], aco);
g.part('Massa de mira', g.turn([[-2.2, 0.4], [-1.5, 1.7], [0, 2.3], [1.5, 1.7], [2.2, 0.4]], { seg: 32 }).move(446, 12.2, 0), g.brass());
g.part('Extrator', [g.plate([[-49, -4], [-49, 6], [-44, 6], [-44, -4]], 26, { r: 1, b: 0.4 }).subtract(g.both((s) => g.turn([[-60, 10.8], [-40, 10.8]], { z: s * DZ, seg: 48 }))), g.turn([[-46, 2.4], [-16, 2.4]], { y: -8, seg: 20 })], aco);
let fr = g.body([[10, -6, -40, 44, 2.6, 2.4], [18, -5, -43, 50, 2.6, 2.4], [70, -5, -42, 51, 2.6, 2.4], [170, -4.6, -35, 47, 2.6, 2.4], [198, -5, -30, 42, 2.6, 2.4]], { cap: [2, 5], steps: 9, seg: 104 }).subtract(g.both((s) => g.turn([[-10, 14], [40, 13.4], [160, 12.2], [240, 12]], { z: s * DZ, seg: 56 })), g.box(-10, 240, -12, 10, 27));
g.part('Telha', fr.bevel({ width: 0.6, segments: 2, angle: 54 }), g.grip(W, 'checker', [[34, -12], [170, -11], [160, -30], [34, -36]], { pitch: 1.7, depth: 0.5 }));
g.part('Ferragem da telha', [g.plate([[-2, -14], [12, -14], [12, -40], [2, -40], [-2, -34]], 30, { r: 3, b: 2 })], prata);

/* ---------- báscula com placas laterais ---------- */
let bs = g.plate(shape([[4, -18], [4, -40], [-4, -46], [-60, -48], [-112, -46], [-126, -40], [-126, 0], [-112, 8], [-84, 14], [-50, 15], [-50, -18]]).round(3), 44, { b: 3.4, seg: 5 }).subtract(g.box(-49.4, 10, -40, 20, 12.6), g.box(-49.6, 10, -18, 30, 80), g.both((s) => g.box(-116, -56, 4, 30, 12, { z: s * 21 })));
g.part('Báscula', bs.bevel({ width: 0.4, segments: 2, angle: 46 }), g.brand(prata, -84, -20, -22.1, 60, { look: 'emblema', model: 'CANO DUPLO', cal: '12', serial: 'FB-26-074' }));
g.part('Conchas da báscula', g.both((s) => g.turn([[-6, 15.4], [0, 17], [8, 15.6], [14, 11], [17, 4]], { seg: 56 }).scale([1, 1, 0.92]).move(-56, 0, s * DZ).intersect(g.box(-80, -50.2, -20, 30, 80))), prata);
g.part('Placas laterais', g.both((s) => g.plate(shape([[-12, -24], [-24, -40], [-104, -40], [-124, -26], [-122, -10], [-60, -12]]).round(5), 2, { b: 0.7, z: s * 22.4 })), prata);
// ramos gravados em relevo, dos dois lados
const ramo = (s) => join([[[-26, -30], [-40, -22], [-54, -26], [-66, -34], [-80, -32], [-92, -22], [-108, -24]], [[-40, -22], [-46, -30], [-40, -34], [-35, -30]], [[-66, -34], [-60, -26], [-66, -18], [-74, -20], [-73, -26]], [[-92, -22], [-90, -31], [-97, -35], [-103, -31]]].map((p) => g.bead(smooth2(p, 5), s * 23.3, { w: 1.7, h: 0.7 })));
g.part('Gravação', g.both(ramo), aco);
g.part('Pinos da báscula', [g.pin(HX, HY, 5, 45, { b: 0.8 }), ...[-60, -100].map((x) => g.screw(x, -15, 23.4, 2.6, 'slot', 30)), ...[-60, -100].map((x) => g.screw(x, -15, -23.4, 2.6, 'slot', 60))], esc);
g.part('Chave de abrir', [g.plate([[-92, 12.4], [-88, 15.6], [-92, 16.4], [-116, 17], [-138, 16.4], [-141, 13], [-136, 11.8], [-110, 12.4]], 10, { r: 1.4, b: 1.4, seg: 4 }), g.turn([[0, 7], [1, 8], [3, 8], [4, 7]], { seg: 48 }).rotate(0, 0, 90).move(-92, 12.8, 0)], g.knurl(prata, -140, -124, 9, { y: 14 }));
const caoP = (z) => [g.plate(smooth2([[-66, -10], [-60, -2], [-56, 8], [-54, 16], [-58, 20], [-66, 21], [-76, 27], [-86, 30], [-90, 27], [-84, 22], [-76, 14], [-74, 4], [-80, -6], [-76, -13]], 5, true), 7, { b: 1.8, seg: 4, z }), g.pin(-71, -5, 6, 8.6, { b: 1 }).move(0, 0, z)];
g.part('Cão direito', caoP(DZ + 5), g.knurl(aco, -91, -80, 5, { y: 27, pitch: 1.2 })); g.part('Cão esquerdo', caoP(-DZ - 5), g.knurl(aco, -91, -80, 5, { y: 27, pitch: 1.2 }));

/* ---------- guarda-mato com dois gatilhos ---------- */
g.part('Guarda-mato', [g.strip([[-66, -46], [-70, -62], [-80, -74], [-96, -78], [-134, -76], [-148, -68], [-156, -52], [-186, -50], [-214, -58]], 2.6, 13, { smooth: 9, b: 0.9 }), g.plate([[-60, -44], [-160, -44], [-160, -48], [-60, -49]], 15, { b: 0.6 }).subtract(g.box(-130, -84, -60, -30, 8))], M);
const gat = (x) => g.plate([...smooth2([[x, -44], [x - 1, -52], [x - 4, -59], [x - 4, -63], [x, -68], [x + 3, -70]], 5), [x + 2, -71.4], [x - 1.4, -71], ...smooth2([[x - 7.6, -68], [x - 11, -62], [x - 13, -53], [x - 14, -44]], 5)], 5, { r: 0.6, b: 1.4, seg: 3 });
g.part('Gatilho da frente', gat(-88).move(0, 0, 1.6), aco); g.part('Gatilho de trás', gat(-112).move(0, 0, -1.6), aco);

/* ---------- coronha com punho de pistola ---------- */
let cor = g.body([[-496, -38, -160, 36, 2.5, 2.4], [-488, -37, -162, 42, 2.5, 2.4], [-430, -32, -142, 43, 2.5, 2.4], [-360, -26, -114, 42, 2.5, 2.4], [-300, -20, -88, 40, 2.5, 2.4], [-268, -17, -82, 38, 2.5, 2.4], [-246, -14, -84, 37, 2.5, 2.4], [-226, -10, -74, 37, 2.5, 2.4], [-200, -4, -56, 37, 2.6, 2.5], [-160, 5, -48, 39, 2.9, 2.7], [-125, 11, -45, 42, 3.4, 3.2]], { cap: [1, 0.6], steps: 8, seg: 112 });
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 58 }), g.grip(W, 'checker', [[-176, -8], [-172, -38], [-228, -62], [-252, -70], [-256, -36], [-220, -16]], { pitch: 1.7, depth: 0.5 }));
g.part('Soleira', g.plate([[-493, -37], [-499, -40], [-501, -96], [-499, -154], [-495, -164], [-490, -162]], 42, { r: 2, b: 2.8, seg: 4 }), g.furniture('Baquelite'));
g.part('Parafusos da soleira', [-58, -142].map((y) => g.screw(0, 0, 0, 4, 'slot', 90).rotate(0, -90, 0).move(-500.6, y, 0)), esc);

/* ---------- cartuchos ---------- */
const a = g.shotshell(-48, 0, DZ), b = g.shotshell(-48, 0, -DZ);
g.part('Base do cartucho direito', a.base, g.brass()); g.part('Corpo do cartucho direito', a.corpo, g.hull()); g.part('Base do cartucho esquerdo', b.base, g.brass()); g.part('Corpo do cartucho esquerdo', b.corpo, g.hull());
g.joint('eixo_cartucho_direito', -48, 0, DZ, ['Base do cartucho direito', 'Corpo do cartucho direito']); g.joint('eixo_cartucho_esquerdo', -48, 0, -DZ, ['Base do cartucho esquerdo', 'Corpo do cartucho esquerdo']);
g.joint('eixo_extrator', -48, 0, 0, ['Extrator']);
g.joint('eixo_canos', HX, HY, 0, ['Cano', 'Fita dos canos', 'Trava dos canos', 'Massa de mira', 'Telha', 'Ferragem da telha', 'eixo_extrator', 'eixo_cartucho_direito', 'eixo_cartucho_esquerdo']);
g.joint('eixo_chave', -92, 14, 0, ['Chave de abrir']); g.joint('eixo_cao', -71, -5, DZ, ['Cão direito']); g.joint('eixo_cao_esquerdo', -71, -5, -DZ, ['Cão esquerdo']); g.joint('eixo_gatilho', -92, -42, 0, ['Gatilho da frente']); g.joint('eixo_gatilho_tras', -116, -42, 0, ['Gatilho de trás']);
g.socket('soquete_boca', 460, 0); g.socket('soquete_ejecao', -60, 10, 0); g.socket('soquete_mira', -60, 18.6); g.socket('soquete_mao_direita', -222, -46); g.socket('soquete_mao_esquerda', 100, -42);

const ARMA = g.group.name, AB = -44, CAO = 38, Z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
const junta = (...L) => { const T = {}; for (const o of L) for (const k in o) T[k] = [...(T[k] ?? []), ...o[k]]; for (const k in T) T[k].sort((p, q) => p[0] - q[0]); return T; };
const tiro = (t, gati, cao) => ({ [gati]: [[t, { rz: 0 }], [t + 0.05, { rz: -13 }], [t + 0.22, { rz: -13 }], [t + 0.3, { rz: 0 }]], [cao]: [[t + 0.03, { rz: CAO }], [t + 0.07, { rz: 0, ease: 'linear' }]], [ARMA]: [[t + 0.05, { x: 0, rz: 0 }], [t + 0.1, { x: -26, rz: 6 }], [t + 0.2, { x: -14, rz: 3 }], [t + 0.44, { x: 0, rz: 0 }]] });
const arma = (t) => ({ eixo_cao: [[t, { rz: 0 }], [t + 0.2, { rz: CAO }]], eixo_cao_esquerdo: [[t + 0.04, { rz: 0 }], [t + 0.24, { rz: CAO }]] });
const solta = (t) => ({ eixo_cao: [[t, { rz: CAO }], [t + 0.2, { rz: 0 }]], eixo_cao_esquerdo: [[t, { rz: CAO }], [t + 0.2, { rz: 0 }]] });
const abre = (t) => ({ eixo_chave: [[t, { ry: 0 }], [t + 0.14, { ry: -28 }], [t + 0.5, { ry: -28 }], [t + 0.6, { ry: 0 }]], eixo_canos: [[t + 0.1, { rz: 0 }], [t + 0.42, { rz: AB, ease: 'sai' }]], eixo_extrator: [[t + 0.25, { x: 0 }], [t + 0.42, { x: -7 }]] });
const fecha = (t) => ({ eixo_canos: [[t, { rz: AB }], [t + 0.26, { rz: 0, ease: 'entra' }]], eixo_extrator: [[t, { x: -7 }], [t + 0.2, { x: 0 }]] });
const cicla = (t, s) => [[t + 0.25, Z], [t + 0.42, { ...Z, x: -7 }], [t + 0.5, { ...Z, x: -30 }], [t + 0.75, { ...Z, x: -150, y: 70, z: s * 26, rz: 120 }], [t + 1.05, { ...Z, x: -260, y: -180, z: s * 60, rz: 320 }], [t + 1.06, { ...Z, x: -170, y: 40, z: s * 50, show: false, ease: 'passo' }], [t + 1.1, { ...Z, x: -170, y: 40, z: s * 50, show: true, ease: 'passo' }], [t + 1.42, { ...Z, x: -66, show: true }], [t + 1.62, { ...Z, x: -7, show: true }], [t + 1.8, { ...Z, x: -7 }], [t + 1.98, Z]];
g.anim('Atirar', { seconds: 0.95, cues: [[0.2, 'cao'], [0.33, 'tiro']] }, junta(arma(0), tiro(0.28, 'eixo_gatilho', 'eixo_cao'), { eixo_cao_esquerdo: [[0.62, { rz: CAO }], [0.85, { rz: 0 }]] }));
g.anim('Atirar os dois canos', { seconds: 1.5, cues: [[0.2, 'cao'], [0.33, 'tiro'], [0.83, 'tiro']] }, junta(arma(0), tiro(0.28, 'eixo_gatilho', 'eixo_cao'), tiro(0.78, 'eixo_gatilho_tras', 'eixo_cao_esquerdo')));
g.anim('Abrir a arma', { seconds: 1.9, cues: [[0.12, 'ferrolho_abre'], [1.55, 'ferrolho_fecha']] }, junta(abre(0), fecha(1.3), { eixo_cartucho_direito: [[0.25, Z], [0.42, { ...Z, x: -7 }], [1.3, { ...Z, x: -7 }], [1.5, Z]], eixo_cartucho_esquerdo: [[0.25, Z], [0.42, { ...Z, x: -7 }], [1.3, { ...Z, x: -7 }], [1.5, Z]] }));
g.anim('Recarga', { seconds: 2.7, cues: [[0.12, 'ferrolho_abre'], [0.5, 'capsula'], [1.62, 'cartucho_entra'], [2.05, 'ferrolho_fecha']] }, junta(abre(0), fecha(1.8), { eixo_cartucho_direito: cicla(0, 1), eixo_cartucho_esquerdo: cicla(0, -1), [ARMA]: [[0, { x: 0, rx: 0, rz: 0 }], [0.35, { x: 0, rx: 6, rz: 12 }], [1.9, { x: 0, rx: 6, rz: 12 }], [2.5, { x: 0, rx: 0, rz: 0 }]] }));
g.anim('Armar os cães', { seconds: 1.3, cues: [[0.2, 'cao'], [0.24, 'cao']] }, junta(arma(0), solta(0.9)));
