// Zumbi: morto que anda, com a carne aberta
scene({ light: 'estudio' });
const c = creature('Zumbi', creatureControls('zombie', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
