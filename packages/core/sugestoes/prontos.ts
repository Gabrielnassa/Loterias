import { percentil } from '../util/estatistica';
import type { AvaliacaoOpcao } from './otimizador';

/**
 * Bolões prontos por loteria: três opções para cadastrar já (barato, médio e alto, pelo valor da cota),
 * cada uma a que MAIS ESGOTOU entre os bolões parecidos encerrados (empate: menor risco, depois maior
 * lucro por R$), só com lucro esperado positivo e cabendo no valor livre. O "X de Y esgotaram" vem das
 * mesmas amostras da avaliação (mesmo formato na UF, senão parecidos, senão o Brasil).
 */
export type FaixaPronto = 'barato' | 'medio' | 'alto';

export interface BolaoPronto {
  faixa: FaixaPronto;
  opcao: AvaliacaoOpcao;
  /** Quantos dos parecidos esgotaram. */
  esgotaram: number;
  /** Quantos parecidos encerrados entraram na conta. */
  parecidos: number;
}

const ORDEM_RISCO = { baixo: 0, medio: 1, alto: 2 } as const;

function melhor(opcoes: readonly AvaliacaoOpcao[]): AvaliacaoOpcao | undefined {
  return [...opcoes].sort((a, b) => b.chanceDeEsgotar - a.chanceDeEsgotar || ORDEM_RISCO[a.risco] - ORDEM_RISCO[b.risco] || b.lucroPorReal - a.lucroPorReal)[0];
}

export function boloesProntos(avaliacoes: readonly AvaliacaoOpcao[], o: { valorMaximo?: number } = {}): BolaoPronto[] {
  const boas = avaliacoes.filter((a) => a.lucroEsperado > 0 && (o.valorMaximo === undefined || a.valorBolao <= o.valorMaximo));
  if (!boas.length) return [];
  const cotas = boas.map((a) => a.valorCota);
  const corte1 = percentil(cotas, 1 / 3)!;
  const corte2 = percentil(cotas, 2 / 3)!;
  const grupos: [FaixaPronto, AvaliacaoOpcao[]][] = [
    ['barato', boas.filter((a) => a.valorCota <= corte1)],
    ['medio', boas.filter((a) => a.valorCota > corte1 && a.valorCota <= corte2)],
    ['alto', boas.filter((a) => a.valorCota > corte2)],
  ];
  const vistos = new Set<string>();
  const prontos: BolaoPronto[] = [];
  for (const [faixa, grupo] of grupos) {
    const m = melhor(grupo.filter((a) => !vistos.has(a.formato)));
    if (!m) continue;
    vistos.add(m.formato);
    prontos.push({ faixa, opcao: m, esgotaram: Math.round(m.chanceDeEsgotar * m.amostras), parecidos: m.amostras });
  }
  return prontos;
}
