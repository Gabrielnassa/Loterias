import type { EstadoNaJanela } from './previsao';

/**
 * Comparação com o concurso anterior da mesma loteria NA MESMA ALTURA da janela de vendas (Monitoramento):
 * "+12% de R$ inserido que o 3.091 a esta altura". Variação relativa (null quando o anterior tinha zero) e
 * diferença do % vendido em pontos.
 */
export interface ComparacaoAnterior {
  concursoAnterior: number;
  variacaoValor: number | null;
  variacaoBoloes: number | null;
  difPctVendido: number;
}

const rel = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 1000) / 1000 : null);

export function compararComAnterior(atual: EstadoNaJanela, anterior: EstadoNaJanela, concursoAnterior: number): ComparacaoAnterior {
  return {
    concursoAnterior,
    variacaoValor: rel(atual.valorInserido, anterior.valorInserido),
    variacaoBoloes: rel(atual.inseridos, anterior.inseridos),
    difPctVendido: Math.round((atual.pctVendido - anterior.pctVendido) * 1000) / 1000,
  };
}
