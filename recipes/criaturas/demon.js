// Demônio: asas, cascos, cauda e rachaduras de brasa
scene({ light: 'estudio' });
const c = creature('Demônio', creatureControls('demon', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
