capacete(); fones(); oculos(); balaclava(); rosto(); jugular(); gola(); add('Blusa', mangaV.clip((v) => v.y - 1.36), blusaMat());
joint('Eixo da ponte', NV.B, NVP.ponte); joint('Eixo do braço', NV.A, [...NVP.braco, 'Eixo da ponte']);
anim('Ativar', { seconds: 1 }, { 'Eixo do braço': [[0, { rot: [0, 0, 0] }], [1, { rot: [NV.giroA, 0, 0] }]], 'Eixo da ponte': [[0, { rot: [0, 0, 0] }], [1, { rot: [NV.giroB, 0, 0] }]] });
camera({ az: 25, el: 4, fov: 20 }); scene({ light: 'vitrine', bg: '#41454f' });
