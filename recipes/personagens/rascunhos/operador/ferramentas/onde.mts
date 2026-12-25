// onde.mts clipes "Clipe@seg" nó… : posição no mundo (e eixos) de nós numa pose
import { readFileSync } from 'node:fs';
const R = '/home/user/Miniblender/', M = await import(R + 'src/kernel/math.ts'), { poseAt } = await import(R + 'src/doc/anim.ts');
const B = JSON.parse(readFileSync(process.argv[2], 'utf8')), by = new Map<string, any>(B.objs.map((o: any) => [o.id, o])), [n, t] = process.argv[3].split('@'), p = poseAt(B.anims.find((a: any) => a.name === n), +t), memo = new Map<string, any>();
const W = (id: string): any => { const j = memo.get(id); if (j) return j; const o = by.get(id), q = p.get(id), m = M.mmul(M.translation(M.add(o.at, q?.at ?? [0, 0, 0])), M.mmul(M.rotationEuler(o.rot), M.rotationEuler(q?.rot ?? [0, 0, 0]))), w = o.parent ? M.mmul(W(o.parent), m) : m; memo.set(id, w); return w; };
for (const id of process.argv.slice(4)) { const m = W(id), f = (v: any) => v.map((x: number) => x.toFixed(3)).join(' '); console.log(id.padEnd(18), f(m.slice(12, 15)), '  x', f(m.slice(0, 3)), ' y', f(m.slice(4, 7)), ' z', f(m.slice(8, 11))); }
