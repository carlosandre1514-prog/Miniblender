// Criador de monstros: escolha a espécie e mude corpo, rosto, peças e pele nos controles da receita
scene({ light: 'estudio' });
const c = creature('Monstro', creatureControls('oni'));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
