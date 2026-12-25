const NV = { A: [0, 1.755, 0.1723], B: [0, 1.828, 0.1455], zE: 0.1905, yT: 1.7848, giroA: 120, giroB: -25, sai: 0.024 }; NV.u = vn(vs(NV.B, NV.A));
const REDE = ossos(); joint('Pistola', baixa([-0.27, 0.83, 0]), [], { loose: true }); REDE.r.hold('thigh_R', 'Pistola');
joint('Eixo da ponte', NV.B, []); joint('Trilho do braço', NV.B, ['Eixo da ponte']); joint('Eixo do braço', NV.A, ['Trilho do braço']); REDE.r.hold('head', 'Eixo do braço');
joint('Carregador 3', [0.0781, 1.3, 0.1893], []); REDE.r.hold('chest', 'Carregador 3');
REDE.r.flesh = {"palm":[0.0297,0.0264,0.0269,0.0265,0.0238,0.024,0.0247,0.0237,0.0204,0.0278,0.0253,0.0195],"digits":{"thumb":[[0.0109,0.0221],[0.0163,0.009],[0.0113,0.0051]],"index":[[0.0176,0.009],[0.0163,0.0079],[0.0127,0.0078]],"middle":[[0.0207,0.0086],[0.0166,0.0069],[0.0126,0.0072]],"ring":[[0.0193,0.0084],[0.0149,0.007],[0.0106,0.0073]],"pinky":[[0.0137,0.0097],[0.0118,0.0079],[0.01,0.0068]]},"tips":{"thumb":[0.0287,0.0117,0.0005],"index":[0.0125,0.0277,0.0038],"middle":[0.0094,0.0278,0.0048],"ring":[0.0076,0.0302,0.0046],"pinky":[0.0053,0.0228,0.003]}};
movimentos(REDE);
