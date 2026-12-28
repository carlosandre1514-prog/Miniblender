// Orc: bruto de queixo enorme e presas grossas
scene({ light: 'estudio' });
const c = creature('Orc', creatureControls('orc', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
