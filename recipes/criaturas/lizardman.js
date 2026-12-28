// Homem-lagarto: escamas, crista de espinhos e cauda grossa
scene({ light: 'estudio' });
const c = creature('Homem-lagarto', creatureControls('lizardman', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
