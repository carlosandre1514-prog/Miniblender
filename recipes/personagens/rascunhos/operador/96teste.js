/* poses extremas para ver se o pano rasga ou atravessa o equipamento: uma por segundo */
function testes(r) {
  const P = [
    (p) => p,
    (p) => p.both('upperarm', [0, 0, 66]).both('clavicle', [0, 0, 6]),
    (p) => p.both('upperarm', [0, 0, 125]).both('clavicle', [0, 0, 18]),
    (p) => p.both('upperarm', [-55, 0, 0]).both('forearm', [-95, 0, 0]),
    (p) => p.move('hips', [0, -0.42, 0.02]).turn('spine', [18, 0, 0]).reach('foot_L', [0.24, 0.0752, 0.12], { pole: [0.35, 0, 1], face: [0, 0, 0] }).reach('foot_R', [-0.24, 0.0752, -0.22], { pole: [-0.35, 0, 1], face: [18, 0, 0] }),
    (p) => p.turn('spine', [8, 0, 0]).turn('thigh_L', [-62, 0, 0]).turn('shin_L', [88, 0, 0]).turn('foot_L', [12, 0, 0]).turn('thigh_R', [22, 0, 0]).turn('shin_R', [28, 0, 0]).turn('foot_R', [24, 0, 0]).turn('upperarm_L', [38, 0, 0]).turn('forearm_L', [-75, 0, 0]).turn('upperarm_R', [-40, 0, 0]).turn('forearm_R', [-80, 0, 0]),
    (p) => p.turn('spine', [22, 18, 0]).turn('chest', [10, 16, 0]).turn('neck', [-8, -14, 0]).turn('head', [-10, -26, 6]),
    (p) => p.turn('head', [0, 55, 0]).turn('neck', [0, 18, 0]).both('hand', [0, 0, -45]).both('forearm', [0, 60, 0]),
  ];
  r.clip('Teste', { seconds: P.length - 1, fps: 1 }, (p, t) => { P[Math.round(t)](p); });
}
