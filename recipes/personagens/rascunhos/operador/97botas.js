scene({ light: 'grafite', exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });
for (const s of [1, -1]) add('Barra da calça' + (s > 0 ? ' esquerda' : ' direita'), barraV(s), barraMat()); botas();
