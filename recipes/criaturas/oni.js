// Oni: demônio japonês: chifres, presas e cabelo comprido
scene({ light: 'estudio' });
const c = creature('Oni', creatureControls('oni', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
