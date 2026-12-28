// Goblin: pequeno, curvado, orelhas e nariz compridos
scene({ light: 'estudio' });
const c = creature('Goblin', creatureControls('goblin', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
