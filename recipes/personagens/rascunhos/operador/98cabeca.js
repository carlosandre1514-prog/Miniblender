
capacete(); fones(); oculos(); balaclava(); rosto(); jugular(); gola(); add('Blusa', mangaV.clip((v) => v.y - 1.36), blusaMat());
joint('Eixo da ponte', NV.B, NVP.ponte); joint('Trilho do braço', NV.B, [...NVP.carro, 'Eixo da ponte']); joint('Eixo do braço', NV.A, [...NVP.braco, 'Trilho do braço']);
anim('Ativar visão noturna', { seconds: 1 }, { 'Eixo do braço': [[0, { rot: [0, 0, 0] }], [1, { rot: [NV.giroA, 0, 0] }]], 'Trilho do braço': [[0, { at: [0, 0, 0] }], [1, { at: vm(NV.u, NV.sai) }]], 'Eixo da ponte': [[0, { rot: [0, 0, 0] }], [1, { rot: [NV.giroB, 0, 0] }]] });
scene({ light: 'grafite', exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });
