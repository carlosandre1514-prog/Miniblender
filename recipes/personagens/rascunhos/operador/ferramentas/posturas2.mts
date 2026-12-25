// posturas2.mts : o que varia e o que custa em cada postura com o fuzil
export default (M: any, mv: any, r: any, x: any, c: any) => {
  const rot = (az: number, el: number) => [Math.sin(az * M.DEG) * Math.cos(el * M.DEG), Math.sin(el * M.DEG), Math.cos(az * M.DEG) * Math.cos(el * M.DEG)], ST = x.hold.stock;
  const q2 = (v: number, r: number) => (v / r) ** 2, pR = [-0.6, -1, -0.15], pL = [0.5, -1, 0];
  const bolso = (p: any) => p.point('clavicle_R', [-0.145, 1.415, 0.115]);
  const ombros = (H: any) => 0.3 * (q2(H.cR[0] - 3, 12) + q2(H.cR[1] - 2, 9) + q2(H.cL[0] - 6, 12) + q2(H.cL[1] - 2, 8));
  const mao = (H: any) => 0.25 * q2(H.wrap - 45, 45) + 0.25 * q2(H.slant - 55, 30);
  // braço de apoio meio dobrado: esticado de todo não é natural
  const solto = (p: any, a = 32, w = 14) => q2(Math.max(0, a - p.armAngles('L').elbow), w) + q2(Math.max(0, 40 - p.armAngles('R').elbow), w);
  const aim = { v0: [12, -20, 0, 4, 5, 12, 3, 45, 50, 12, 6, 8, 7, 2, 12, 0],
    lim: [[4, 20], [-40, -6], [-8, 8], [-6, 16], [-4, 14], [0, 24], [-4, 12], [-20, 110], [20, 85], [0, 24], [-5, 22], [-5, 16], [0, 16], [-6, 8], [0, 22], [-0.012, 0.012]],
    monta: (v: number[]) => ({ chest: [v[0], v[1], v[2]], cR: [v[3], v[4]], cL: [v[5], v[6]], wrap: v[7], slant: v[8], pR, pL, neck: [v[9], v[10], v[11]], head: [v[12], v[13], v[14]], off: [-0.004, v[15]] }),
    custo(p: any, H: any) { p.move('hips', [0, -0.045, 0.02]).turn('hips', [4, -10, 0]); const G = mv.aimBody(p, x, { H }); mv.holdGun(p, x, G, H); const b = M.add(G.at, M.xf(G.R, [-ST, 0.02, 0])), s = bolso(p), d = M.sub(b, s);
      return { R: p.effort.R, L: p.effort.L, solto: solto(p), soleira: q2(d[0], 0.035) + q2(Math.max(0, d[1] - 0.03), 0.03) + q2(Math.max(0, -d[1] - 0.03), 0.03) + q2(d[2], 0.03), tronco: 0.5 * q2(H.chest[1] + 16, 14) + 0.3 * q2(H.chest[0] - 11, 8) + 0.3 * q2(H.chest[2], 6), ombros: ombros(H), mao: mao(H), cabeca: 0.3 * (q2(H.head[2], 14) + q2(H.head[1], 6) + q2(Math.hypot(...H.neck), 22)) }; } };
  // arma carregada: at = empunhadura em relação ao peito; dir = para onde o cano aponta (az 0 = frente, + = esquerda)
  const carga = (o: any) => ({ v0: [5, -8, 0, 4, 2, 10, 2, 45, 50, ...o.at0, ...o.d0, 0],
    lim: [[-2, 16], [-24, 16], [-5, 5], [-6, 16], [-4, 12], [-4, 22], [-4, 12], [-30, 130], [20, 88], o.x, o.y, o.z, o.az, o.el, o.roll ?? [-35, 35]],
    monta: (v: number[]) => ({ chest: [v[0], v[1], v[2]], cR: [v[3], v[4]], cL: [v[5], v[6]], wrap: v[7], slant: v[8], pR, pL, at: [v[9], v[10], v[11]], dir: rot(v[12], v[13]), roll: v[14] }),
    custo(p: any, H: any) { p.torso(H.chest); const G = mv.carryGun(p, x, H); mv.holdGun(p, x, G, H); const dentro = p.inside(), g = (q: number[]) => M.add(G.at, M.xf(G.R, q)); let col = 0;
      for (const [a, b] of [[-ST, 0.05], [-ST, -0.04], [-0.12, 0.07], [0, 0], [0.1, 0.08], [0.2, 0.08], [0.15, -0.12], [0.12, -0.05], [0.35, 0.08], [-0.03, 0.15], [0.5, 0.08]]) col += q2(dentro(g([a, b, 0])), 0.012);
      const b = g([-ST, 0.02, 0]), s = bolso(p), d = M.sub(b, s); return { R: p.effort.R, L: p.effort.L, solto: solto(p), perto: q2(Math.max(0, H.at[2] - 0.3), 0.05), col, soleira: o.ombro * (q2(d[0], 0.04) + q2(d[1], 0.05) + q2(d[2], 0.05)), ombros: ombros(H), mao: mao(H), tronco: 0.3 * (q2(H.chest[1] - (o.yaw ?? 0), 12) + q2(H.chest[0] - o.incl, 6) + q2(H.chest[2], 5)), tomba: 0.2 * q2(H.roll, 20) }; } });
  return { aim,
    // pronto baixo: soleira no ombro, cano 40° para o chão
    low: carga({ at0: [-0.09, 0.07, 0.3], d0: [12, -40], x: [-0.16, 0.0], y: [-0.06, 0.2], z: [0.22, 0.42], az: [0, 30], el: [-48, -34], ombro: 0.7, incl: 4, yaw: -8 }),
    // patrulha: arma atravessada, cano para o chão à esquerda
    pat: carga({ at0: [-0.1, 0.03, 0.29], d0: [42, -42], x: [-0.2, 0.0], y: [-0.14, 0.14], z: [0.22, 0.42], az: [32, 60], el: [-52, -34], ombro: 0.1, incl: 3 }),
    // porte alto: cano para cima e à esquerda
    port: carga({ at0: [-0.08, -0.03, 0.3], d0: [40, 45], x: [-0.2, 0.04], y: [-0.2, 0.1], z: [0.22, 0.42], az: [15, 80], el: [34, 62], ombro: 0, incl: 6 }),
    // correndo: arma na frente do peito, cano à esquerda
    run: carga({ at0: [-0.12, 0.0, 0.29], d0: [50, -15], x: [-0.2, 0.04], y: [-0.2, 0.1], z: [0.22, 0.42], az: [35, 85], el: [-32, 10], ombro: 0, incl: 9 }) };
};
