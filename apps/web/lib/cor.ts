/**
 * Contraste de cores (WCAG), sem dependências: serve às artes (Satori) e às telas (ex.: letra sobre a cor da
 * loteria no calendário). Cores em #rrggbb ou rgb(r, g, b).
 */
export function rgb(cor: string): [number, number, number] {
  const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(cor);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const n = parseInt(cor.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Luminância relativa (WCAG) de uma cor #rrggbb ou rgb(r, g, b). */
export function luminancia(cor: string): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb(cor);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** Contraste WCAG entre duas cores (1 a 21). */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** Texto sobre a cor da loteria: branco quando dá contraste de texto grande (≥ 3), senão a tinta. */
export const textoSobreCor = (cor: string, tinta = '#1c1c1a') => (contraste('#ffffff', cor) >= 3 ? '#ffffff' : tinta);
