/**
 * Mídias: os jogos de um bolão premiado que vão para a arte, com os números acertados marcados.
 * Ficam os de mais acertos (empate: a ordem do bolão), no máximo `n`.
 */
export interface JogoEmDestaque {
  ordem: number;
  numeros: { n: number; acertou: boolean }[];
  acertos: number;
}

export function jogosEmDestaque(jogos: readonly { numeros: readonly number[] }[], sorteadas: readonly number[], n = 3): JogoEmDestaque[] {
  const s = new Set(sorteadas);
  return jogos
    .map((j, ordem) => {
      const numeros = [...j.numeros].sort((a, b) => a - b).map((x) => ({ n: x, acertou: s.has(x) }));
      return { ordem, numeros, acertos: numeros.filter((x) => x.acertou).length };
    })
    .filter((j) => j.numeros.length > 0)
    .sort((a, b) => b.acertos - a.acertos || a.ordem - b.ordem)
    .slice(0, n);
}
