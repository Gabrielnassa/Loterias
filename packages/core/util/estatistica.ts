/**
 * Mediana com interpolação linear, compatível com percentile_cont(0.5) do PostgreSQL.
 * Retorna null para lista vazia.
 */
export function mediana(valores: readonly number[]): number | null {
  return percentil(valores, 0.5);
}

/** percentile_cont(p) do PostgreSQL (interpolação linear entre os vizinhos). */
export function percentil(valores: readonly number[], p: number): number | null {
  if (valores.length === 0) return null;
  const v = [...valores].sort((a, b) => a - b);
  const pos = (v.length - 1) * p;
  const baixo = Math.floor(pos);
  const alto = Math.ceil(pos);
  const a = v[baixo]!;
  const b = v[alto]!;
  return a + (b - a) * (pos - baixo);
}

export function media(valores: readonly number[]): number | null {
  if (valores.length === 0) return null;
  return valores.reduce((s, x) => s + x, 0) / valores.length;
}

export function soma(valores: readonly number[]): number {
  return valores.reduce((s, x) => s + x, 0);
}

/** Arredonda para centavos evitando o erro clássico de ponto flutuante (1.005 -> 1.01). */
/**
 * Dinheiro sem ponto flutuante (prompt mestre v2): as regras financeiras somam e multiplicam em CENTAVOS INTEIROS
 * e só convertem para reais na saída. `emCentavos` arredonda o que vier com mais casas (ex.: 20.159999...).
 */
export function emCentavos(valor: number): number {
  const c = Math.round(valor * 100 + (valor >= 0 ? 1e-7 : -1e-7));
  return c === 0 ? 0 : c;
}

export function deCentavos(c: number): number {
  return c === 0 ? 0 : c / 100;
}

/** Taxa (0,35) aplicada a centavos sem erro de ponto flutuante: taxa em milionésimos, produto inteiro. */
export function taxaSobreCentavos(c: number, taxa: number, modo: 'truncar' | 'arredondar'): number {
  const micro = Math.round(taxa * 1_000_000);
  const produto = c * micro; // inteiro exato enquanto c * micro < 2^53 (c até ~R$ 90 milhões)
  const r = modo === 'truncar' ? Math.floor(produto / 1_000_000) : Math.round(produto / 1_000_000);
  return r === 0 ? 0 : r;
}

export function centavos(valor: number): number {
  const r = Math.round((valor + Number.EPSILON) * 100) / 100;
  return r === 0 ? 0 : r; // sem -0 (apareceria "-R$ 0,00")
}
