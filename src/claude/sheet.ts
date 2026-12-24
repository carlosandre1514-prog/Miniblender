/** Prancha de vistas: várias fotos lado a lado, com legenda, num só quadro. */
export function sheet(imgs: ImageData[], labels: string[], o: { cols?: number; gap?: number; title?: string } = {}): HTMLCanvasElement {
  const n = imgs.length,
    w = imgs[0].width,
    h = imgs[0].height,
    cols = o.cols ?? (n <= 3 ? n : n === 4 ? 2 : 3),
    rows = Math.ceil(n / cols),
    g = o.gap ?? 4,
    bar = Math.max(18, Math.round(h * 0.045)),
    c = document.createElement('canvas');
  c.width = cols * w + (cols - 1) * g;
  c.height = rows * (h + bar) + (rows - 1) * g;
  const x = c.getContext('2d')!;
  x.fillStyle = '#1d2326';
  x.fillRect(0, 0, c.width, c.height);
  x.font = `600 ${Math.round(bar * 0.62)}px system-ui, sans-serif`;
  x.textBaseline = 'middle';
  imgs.forEach((im, i) => {
    const px = (i % cols) * (w + g),
      py = Math.floor(i / cols) * (h + bar + g);
    x.putImageData(im, px, py + bar);
    x.fillStyle = '#e8efec';
    x.fillText(labels[i] ?? '', px + 8, py + bar / 2 + 1, w - 16);
  });
  return c;
}
export const toBlob = (c: HTMLCanvasElement, type = 'image/webp', q = 0.92): Promise<Blob> =>
  new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Não foi possível gerar a imagem.'))), type, q));
