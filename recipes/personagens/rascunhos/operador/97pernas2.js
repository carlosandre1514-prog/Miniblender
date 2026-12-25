scene({ light: 'ficha', exposure: 2.2 });
add('Calça', calcaP, calcaMat()); for (const s of [1, -1]) add('Barra da calça' + (s > 0 ? ' esquerda' : ' direita'), barraV(s), barraMat()); botas(); { const M = matsPerna(); for (const s of [1, -1]) joelheira(s, M); }
