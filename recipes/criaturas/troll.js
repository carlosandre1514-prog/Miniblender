// Troll: gigante barrigudo de braços compridos
scene({ light: 'estudio' });
const c = creature('Troll', creatureControls('troll', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
