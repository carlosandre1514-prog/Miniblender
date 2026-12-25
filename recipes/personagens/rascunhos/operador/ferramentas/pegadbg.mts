import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', S = '/tmp/claude-0/s/887464718894/scratchpad/', M = await import(R + 'src/kernel/math.ts');
const G = await import(R + 'src/runtime/grasp.ts');
const B = JSON.parse(readFileSync(S + 'pm.nos.json', 'utf8')), by = new Map<string, any>(B.objs.map((o: any) => [o.id, o])), wat = (id: string): any => { const o = by.get(id); return o.parent ? M.add(wat(o.parent), o.at) : o.at; };
const T: any = { L: 'Left', R: 'Right' }, NM: any = { hand: 'Hand', forearm: 'LowerArm', upperarm: 'UpperArm' }; for (const [a, b] of [['thumb', 'Thumb'], ['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['pinky', 'Little']]) ['Proximal', 'Intermediate', 'Distal'].forEach((q, i) => (NM[a + (i ? i + 1 : '')] = b + q));
const at = (b: string) => wat(T[b.slice(-1)] + NM[b.slice(0, -2)]), F = JSON.parse(readFileSync(S + 'arma/m4.forma.json', 'utf8')), carne = JSON.parse(readFileSync(S + 'arma/carne.json', 'utf8'));
const H = G.handModel(at, 'R', carne.R), mm = (v: any) => v.map((x: number) => (x * 1000).toFixed(0).padStart(4)).join(' ');
console.log('f', H.f, 'n', H.n, 't', H.t); for (const d of G.DIGITS) console.log(d, 'dobra', H.digits[d].flex.map((x: number) => x.toFixed(0)).join(' '), 'eixo', H.digits[d].bend.map((x: number) => x.toFixed(2)).join(' '), 'giro', H.digits[d].turn.map((x: number) => x.toFixed(2)).join(' '), 'j', H.digits[d].j.map(mm).join(' | '), 'ponta', mm(H.digits[d].tip));
const arma = G.slabs(Object.values(F).flat() as any); for (const p of [[0,0,0],[0,0,.03],[.05,0,0],[-.03,0,0],[.02,-.03,0],[.2,.08,0],[.2,.03,0]]) console.log(mm(p), 'dist', (arma(p as any)*1000).toFixed(1));
