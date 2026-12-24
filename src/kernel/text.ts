import { type V2 } from './math.ts';
import { Shape } from './shape2d.ts';
import { mf } from './wasm.ts';

interface Font {
  asc: number;
  desc: number;
  g: Record<string, [number, string]>;
}
let FONTS: Record<string, Font> | null = null;
export const setFonts = (f: any) => {
  FONTS = f;
};
export interface TextOpts {
  font?: 'sans' | 'display' | 'serif' | 'script' | 'mono';
  size?: number;
  spacing?: number;
  line?: number;
  align?: 'left' | 'center' | 'right';
  segs?: number;
  center?: boolean;
  /** raio de um círculo com centro na origem que as letras acompanham; negativo = por baixo, lido de dentro */ arc?: number;
}
/** Contorno 2D de um texto. size = altura das maiúsculas em metros; aceita \n. Uma lista de textos com arc vira mostrador: um item por divisão do círculo. */
export function textShape(s: string | (string | number)[], o: TextOpts = {}): Shape {
  if (!FONTS) throw new Error('As fontes ainda não carregaram.');
  const f = FONTS[o.font ?? 'sans'];
  if (!f) throw new Error(`Fonte desconhecida: ${o.font}. Use ${Object.keys(FONTS).join(', ')}.`);
  const segs = o.segs ?? 6,
    cap = capHeight(f),
    k = (o.size ?? 0.2) / cap,
    loops: V2[][] = [];
  if (o.arc) {
    const list = Array.isArray(s) ? s.map(String) : null,
      R = Math.abs(o.arc),
      up = o.arc > 0 ? 1 : -1;
    /** põe um contorno já em metros, centrado em x, com a linha de base no círculo e girado */
    const put = (L: V2[][], a: number) => {
      const c = Math.cos(a),
        q = Math.sin(a);
      for (const l of L)
        loops.push(
          l.map((p) => {
            const y = p[1] + up * R;
            return [p[0] * c + y * q, -p[0] * q + y * c] as V2;
          }),
        );
    };
    if (list)
      list.forEach((t, i) => {
        if (!t.trim()) return;
        const q = textShape(t, { ...o, arc: undefined, center: false, align: 'left' }),
          b = q.bounds() as any,
          m = (b.min[0] + b.max[0]) / 2;
        put(
          q.loops.map((l) => l.map((p) => [p[0] - m, p[1]] as V2)),
          (i / list.length) * Math.PI * 2 * up,
        );
      });
    else {
      const G = [...String(s)].map((ch) => f.g[ch] ?? f.g['?']).filter(Boolean),
        gap = (o.spacing ?? 0) * 1000,
        W = G.reduce((a, g) => a + g[0] + gap, -gap);
      let x = -W / 2;
      for (const g of G) {
        const mid = x + g[0] / 2;
        put(
          glyph(g[1], segs).map((l) => l.map((p) => [(p[0] - g[0] / 2) * k, p[1] * k] as V2)),
          (up * mid * k) / R,
        );
        x += g[0] + gap;
      }
    }
    return clean(loops);
  }
  const lines = String(s).split('\n');
  lines.forEach((ln, li) => {
    const L: V2[][] = [];
    let x = 0;
    for (const ch of ln) {
      const g = f.g[ch] ?? f.g['?'];
      if (!g) continue;
      for (const l of glyph(g[1], segs)) L.push(l.map((p) => [p[0] + x, p[1]] as V2));
      x += g[0] + (o.spacing ?? 0) * 1000;
    }
    const w = x - (o.spacing ?? 0) * 1000,
      dx = o.align === 'left' ? 0 : o.align === 'right' ? -w : -w / 2,
      dy = -li * (o.line ?? 1.35) * cap;
    for (const l of L) loops.push(l.map((p) => [(p[0] + dx) * k, (p[1] + dy) * k] as V2));
  });
  const r = clean(loops);
  return o.center === false ? r : r.center();
}
/** une as letras e resolve sobreposições */
function clean(loops: V2[][]): Shape {
  if (!loops.length) throw new Error('text(): nenhum caractere visível.');
  const c = (mf().CrossSection as any).nonZero(loops),
    pol = c.toPolygons() as V2[][];
  c.delete();
  return new Shape(pol.map((l) => l.map((q) => [q[0], q[1]] as V2)));
}
function capHeight(f: Font) {
  let y = 0;
  for (const l of glyph((f.g.H ?? f.g.A)[1], 4)) for (const p of l) y = Math.max(y, p[1]);
  return y || 700;
}
function glyph(d: string, n: number): V2[][] {
  const tk = d.match(/[A-Z]|-?\d+/g) ?? [],
    out: V2[][] = [];
  let i = 0,
    x = 0,
    y = 0,
    cur: V2[] = [];
  const num = () => +tk[i++],
    end = () => {
      if (cur.length > 1 && cur[0][0] === cur[cur.length - 1][0] && cur[0][1] === cur[cur.length - 1][1]) cur.pop();
      if (cur.length > 2) out.push(cur);
      cur = [];
    };
  while (i < tk.length) {
    const c = tk[i++];
    if (c === 'M') {
      end();
      x = num();
      y = num();
      cur.push([x, -y]);
    } else if (c === 'L') {
      x = num();
      y = num();
      cur.push([x, -y]);
    } else if (c === 'Q') {
      const a = num(),
        b = num(),
        p = num(),
        q = num();
      for (let k = 1; k <= n; k++) {
        const t = k / n,
          w = 1 - t;
        cur.push([w * w * x + 2 * w * t * a + t * t * p, -(w * w * y + 2 * w * t * b + t * t * q)]);
      }
      x = p;
      y = q;
    } else if (c === 'C') {
      const a = num(),
        b = num(),
        e = num(),
        f = num(),
        p = num(),
        q = num();
      for (let k = 1; k <= n; k++) {
        const t = k / n,
          w = 1 - t;
        cur.push([
          w ** 3 * x + 3 * w * w * t * a + 3 * w * t * t * e + t ** 3 * p,
          -(w ** 3 * y + 3 * w * w * t * b + 3 * w * t * t * f + t ** 3 * q),
        ]);
      }
      x = p;
      y = q;
    } else if (c === 'Z') end();
  }
  end();
  return out;
}
