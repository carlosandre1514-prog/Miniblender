// Alien: crânio grande, olhos pretos e dedos compridos
scene({ light: 'estudio' });
const c = creature('Alien', creatureControls('alien', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
