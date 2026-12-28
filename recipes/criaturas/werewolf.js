// Lobisomem: focinho, juba, garras e pernas de lobo
scene({ light: 'estudio' });
const c = creature('Lobisomem', creatureControls('werewolf', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
