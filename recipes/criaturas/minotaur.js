// Minotauro: cabeça de touro, chifres largos e cascos
scene({ light: 'estudio' });
const c = creature('Minotauro', creatureControls('minotaur', { pick: false }));
c.rig('Esqueleto', { motions: [...BEAST_MOVES, ...(c.parts.wings ? ['Bater asas'] : [])] });
