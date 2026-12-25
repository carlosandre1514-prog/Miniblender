// posturas.mts : o que varia e o que custa em cada postura com o fuzil
export default (M: any, mv: any, r: any, x: any, c: any) => {
  const rot = (v: number[]) => [Math.sin((v[0] * Math.PI) / 180) * Math.cos((v[1] * Math.PI) / 180), Math.sin((v[1] * Math.PI) / 180), Math.cos((v[0] * Math.PI) / 180) * Math.cos((v[1] * Math.PI) / 180)];
  const ang = (p: any) => Object.fromEntries((['L', 'R'] as const).map((s) => [s, Object.values(p.armAngles(s)).map((q: any) => Math.round(q)).join('/')]));
  const bolso = (p: any) => p.point('clavicle_R', [-0.15, 1.415, 0.115]);
  const q2 = (v: number, r: number) => (v / r) ** 2, ST = +(process.env.CORONHA ?? 0.221); x.hold.stock = ST;
  const aim = { v0: [12, -30, 0, 4, 9, 15, 5, 50, 50, -100, -45, 100, -45, 10, 9, 7, 7, 2, 13, 0], dv: [2, 3, 1.5, 3, 3, 3, 3, 10, 8, 20, 15, 20, 15, 3, 3, 3, 2, 2, 3, 0.004],
    lim: [[4, 20], [-48, -12], [-8, 8], [-4, 16], [0, 20], [0, 24], [-4, 16], [-10, 110], [20, 85], [-179, -20], [-89, 30], [20, 179], [-89, 30], [0, 24], [-5, 22], [-5, 16], [0, 14], [-6, 8], [0, 22], [-0.012, 0.012]],
    monta: (v: number[]) => ({ chest: [v[0], v[1], v[2]], cR: [v[3], v[4]], cL: [v[5], v[6]], wrap: v[7], slant: v[8], pR: rot([v[9], v[10]]), pL: rot([v[11], v[12]]), neck: [v[13], v[14], v[15]], head: [v[16], v[17], v[18]], off: [-0.004, v[19]] }),
    pose: (p: any, H: any) => { p.move('hips', [0, -0.045, 0.02]).turn('hips', [4, -10, 0]); const G = mv.aimBody(p, x, { H }); mv.holdGun(p, x, G, H); return G; },
    partes(p: any, H: any) { const G = this.pose(p, H), b = M.add(G.at, M.xf(G.R, [-ST, 0.035, 0])), s = bolso(p), d = M.sub(b, s); const ne = Math.hypot(...H.neck); return { R: p.effort.R, L: p.effort.L, soleira: q2(d[0], 0.035) + q2(Math.max(0, d[1] - 0.02), 0.03) + q2(Math.max(0, -d[1] - 0.03), 0.03) + q2(d[2], 0.03), d, tronco: q2(H.chest[1] + 26, 16) * 0.5 + q2(H.chest[0] - 11, 8) * 0.3 + q2(H.chest[2], 6) * 0.3, ombros: 0.25 * (q2(H.cR[0], 12) + q2(H.cR[1] - 4, 10) + q2(H.cL[0] - 6, 12) + q2(H.cL[1] - 2, 8)), cabeca: 0.3 * (q2(H.head[2], 14) + q2(H.head[1], 6) + q2(ne, 22)) }; },
    custo(p: any, H: any) { const q = this.partes(p, H); return q.R + q.L + q.soleira + q.tronco + q.ombros + q.cabeca; }, conta(p: any, H: any) { const q = this.partes(p, H); return { ...q, ...{ ang: ang(p) } }; } };
  const carga = (v0: number[], alvo: any) => ({ v0, dv: [2, 2, 1, 3, 3, 3, 3, 10, 8, 20, 15, 20, 15, 0.015, 0.015, 0.015, 5, 4, 5],
    lim: [[-4, 16], [-20, 20], [-4, 4], [-6, 16], [-4, 14], [-6, 20], [-4, 14], [-30, 130], [20, 88], [-179, -20], [-89, 40], [20, 179], [-89, 40], alvo.x, alvo.y, alvo.z, alvo.az, alvo.el, alvo.roll],
    monta: (v: number[]) => ({ chest: [v[0], v[1], v[2]], cR: [v[3], v[4]], cL: [v[5], v[6]], wrap: v[7], slant: v[8], pR: rot([v[9], v[10]]), pL: rot([v[11], v[12]]), at: [v[13], v[14], v[15]], dir: rot([v[16], v[17]]), roll: v[18] }),
    pose: (p: any, H: any) => { p.torso(H.chest); const G = mv.carryGun(p, x, H); mv.holdGun(p, x, G, H); return G; },
    partes(p: any, H: any) { const G = this.pose(p, H), dentro = p.inside(), g = (q: number[]) => M.add(G.at, M.xf(G.R, q)); let col = 0; for (const [a, b] of [[-0.215, 0.09], [-0.215, -0.02], [-0.1, 0.08], [0, 0.0], [0.1, 0.08], [0.2, 0.08], [0.14, -0.12], [0.12, -0.05], [0.3, 0.08], [-0.03, 0.15]]) col += q2(dentro(g([a, b, 0])), 0.012); const b = M.add(G.at, M.xf(G.R, [-ST, 0.035, 0])), s = bolso(p), d = M.sub(b, s); return { R: p.effort.R, L: p.effort.L, col, soleira: alvo.ombro ? alvo.ombro * (q2(d[0], 0.05) + q2(d[1], 0.05) + q2(d[2], 0.05)) : 0, d, ombros: 0.3 * (q2(H.cR[0], 12) + q2(H.cR[1] - 1, 8) + q2(H.cL[0] - 3, 12) + q2(H.cL[1] - 1, 8)), tronco: 0.3 * (q2(H.chest[1], 12) + q2(H.chest[0] - alvo.incl, 6)), extra: alvo.extra?.(G, H, p) ?? 0, perto: q2(Math.max(0, H.at[2] - 0.27), 0.05), cotL: q2(p.armAngles('L').elbow - 75, 45) * 0.6 }; },
    custo(p: any, H: any) { const q = this.partes(p, H); return q.R + q.L + q.col + q.soleira + q.tronco + q.ombros + q.extra + q.perto + q.cotL; }, conta(p: any, H: any) { const q = this.partes(p, H); return { ...q, ang: ang(p) }; } });
  const baixo = (az: number[], el: number[]) => carga([3, 0, 0, 5, 2, 12, 2, 40, 50, -110, -10, 100, -40, -0.1, 0.05, 0.3, (az[0] + az[1]) / 2, (el[0] + el[1]) / 2, -10], { x: [-0.2, 0.04], y: [-0.16, 0.14], z: [0.22, 0.4], az, el, roll: [-50, 50], ombro: 0, incl: 3 });
  return { aim, low1: baixo([50, 60], [-40, -34]), low2: baixo([60, 75], [-46, -38]), low3: baixo([42, 52], [-50, -42]),
    // pronto baixo: soleira perto do ombro, cano para o chão à esquerda
    low: carga([3, 0, 0, 5, 2, 12, 2, 40, 50, -110, -10, 100, -40, -0.05, 0.05, 0.29, 37, -40, -10], { x: [-0.2, 0.04], y: [-0.16, 0.16], z: [0.22, 0.4], az: [15, 88], el: [-50, -14], roll: [-50, 50], ombro: 0.12, incl: 3 }),
    // porte alto: cano para cima e para a esquerda, arma junto do peito
    port: carga([6, 0, 0, 5, 2, 12, 2, 40, 50, -110, -20, 100, -40, -0.08, 0.0, 0.3, 50, 45, 0], { x: [-0.2, 0.04], y: [-0.2, 0.12], z: [0.22, 0.4], az: [25, 88], el: [30, 66], roll: [-60, 60], incl: 6 }),
    // correndo: arma de través na frente do peito, cano à esquerda e um pouco para cima
    run: carga([8, 0, 0, 5, 2, 12, 2, 40, 50, -110, -20, 100, -40, -0.1, 0.0, 0.3, 70, 10, 0], { x: [-0.2, 0.04], y: [-0.2, 0.12], z: [0.22, 0.4], az: [50, 95], el: [-10, 28], roll: [-60, 60], incl: 8 }) };
};
