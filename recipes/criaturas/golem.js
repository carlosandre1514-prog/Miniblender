// Golem de pedra: blocos de pedra com energia nas juntas
scene({ light: 'estudio' });
const c = creature('Golem de pedra', creatureControls('golem', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
