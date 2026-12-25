const NV = { A: [0, 1.755, 0.1723], B: [0, 1.828, 0.1455], zE: 0.1905, yT: 1.7848, giroA: 120, giroB: -25, sai: 0.024 }; NV.u = vn(vs(NV.B, NV.A));
const REDE = ossos(); joint('Pistola', baixa([-0.27, 0.83, 0]), [], { loose: true }); REDE.r.hold('thigh_R', 'Pistola');
joint('Eixo da ponte', NV.B, []); joint('Trilho do braço', NV.B, ['Eixo da ponte']); joint('Eixo do braço', NV.A, ['Trilho do braço']); REDE.r.hold('head', 'Eixo do braço');
movimentos(REDE);
