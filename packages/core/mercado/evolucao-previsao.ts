import type { Faixa } from './previsao';

/**
 * Como a previsão de sobra mudou ao longo do dia (Vai zerar?): a mesma previsão por parecidos refeita em
 * instantes passados do mesmo concurso. "Firme" = os 3 últimos pontos com o valor previsto até 15% longe
 * da média deles (com piso de R$ 50, para não chamar de instável uma sobra quase zero que oscila).
 */
export interface PontoPrevisao {
  em: Date;
  valorSobra: Faixa;
}

export interface EvolucaoPrevisao {
  pontos: PontoPrevisao[];
  firme: boolean | null;
  /** Variação do valor previsto entre o penúltimo e o último ponto (R$). */
  ultimaMudanca: number | null;
}

export function evolucaoDaPrevisao(pontos: readonly PontoPrevisao[], o: { tolerancia?: number; piso?: number } = {}): EvolucaoPrevisao {
  const ordenados = [...pontos].sort((a, b) => a.em.getTime() - b.em.getTime());
  const ultimos = ordenados.slice(-3).map((p) => p.valorSobra.previsto);
  let firme: boolean | null = null;
  if (ultimos.length >= 3) {
    const media = ultimos.reduce((s, v) => s + v, 0) / ultimos.length;
    const base = Math.max(o.piso ?? 50, media);
    firme = ultimos.every((v) => Math.abs(v - media) <= (o.tolerancia ?? 0.15) * base);
  }
  const n = ordenados.length;
  const ultimaMudanca = n >= 2 ? Math.round((ordenados[n - 1]!.valorSobra.previsto - ordenados[n - 2]!.valorSobra.previsto) * 100) / 100 : null;
  return { pontos: ordenados, firme, ultimaMudanca };
}
