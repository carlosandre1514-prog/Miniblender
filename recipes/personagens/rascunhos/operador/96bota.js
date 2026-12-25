botas(); add('Calça', calcaV, calcaMat()); add('Barra da calça esquerda', barraV(1), barraMat()); add('Barra da calça direita', barraV(-1), barraMat());
camera({ az: -90, el: 3, fov: 14 }); scene({ light: 'grafite', exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });
