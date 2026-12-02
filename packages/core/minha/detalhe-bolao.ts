import { breakEvenGrupo, resultadoBolao, TAXAS_PADRAO, tarifaPorCota, type BreakEven, type ResultadoFinanceiro } from '../regras/financeiro';
import { centavos } from '../util/estatistica';
import { faixaTamanho, type LinhaTamanho } from '../mercado/tamanho-horario';
import { paraFinanceiro, type BolaoMinha } from './financeiro-mkp';

/**
 * Detalhe de UM bolão da sua lotérica (prompt mestre v2): cotas pela internet, no balcão e à venda; cota com e sem
 * tarifa; tarifa, comissão e recebido; break-even com e sem a comissão; eventos com hora; e a taxa de sobra da
 * faixa de preço da cota (bolões encerrados parecidos). Tudo deriva das leituras: a tela avisa que é estimativa.
 */
export type TipoEventoBolao = 'bolao_novo' | 'venda' | 'devolucao' | 'esgotou' | 'encerrou' | 'estorno';

export interface EventoDoBolao {
  tipo: TipoEventoBolao;
  em: Date;
  quantidade: number | null;
  inferido: boolean;
}

export const NOME_EVENTO: Record<TipoEventoBolao, string> = {
  bolao_novo: 'Entrou na vitrine',
  venda: 'Cotas vendidas',
  devolucao: 'Cotas devolvidas',
  esgotou: 'Esgotou',
  encerrou: 'Encerrou',
  estorno: 'Estorno',
};

export interface DetalheBolao {
  cotas: { total: number; internet: number; balcao: number; aVenda: number; vendidasInternet: number; vendidas: number };
  cota: { base: number; tarifa: number; comTarifa: number };
  financeiro: ResultadoFinanceiro;
  /** Com a comissão de 8,61% (a 1ª cota vendida libera) e sem ela (só a tarifa paga a sobra). */
  breakEven: { comComissao: BreakEven; semComissao: BreakEven };
  eventos: EventoDoBolao[];
  /** Sobra dos bolões encerrados da mesma loteria na mesma faixa de preço da cota (null = sem histórico). */
  faixa: { nome: string; boloes: number; pctVendido: number | null; pctSobraValor: number | null; pctEsgotou: number | null } | null;
  encerrado: boolean;
}

export function detalheDoBolao(b: BolaoMinha, o: { eventos?: readonly EventoDoBolao[]; faixas?: readonly LinhaTamanho[] | null } = {}): DetalheBolao {
  const f = paraFinanceiro(b);
  const internet = Math.min(b.cotasTotal, b.cotasDigitais ?? b.cotasTotal);
  const aVenda = b.sobraFinal ?? b.cotasDisponiveis;
  const tarifa = b.tarifaPorCotaFonte ?? tarifaPorCota(b.valorCotaBase);
  const nomeFaixa = faixaTamanho(b.valorCotaBase);
  const linha = o.faixas?.find((l) => l.faixa === nomeFaixa && l.boloes > 0) ?? null;
  return {
    cotas: {
      total: b.cotasTotal,
      internet,
      balcao: b.cotasTotal - internet,
      aVenda: b.sobraFinal === null ? aVenda : 0,
      vendidasInternet: f.cotasVendidasInternet,
      vendidas: f.cotasVendidasInternet + (f.cotasVendidasBalcao ?? 0),
    },
    cota: { base: b.valorCotaBase, tarifa, comTarifa: centavos(b.valorCotaBase + tarifa) },
    financeiro: resultadoBolao(f),
    breakEven: { comComissao: breakEvenGrupo([f]), semComissao: breakEvenGrupo([f], { ...TAXAS_PADRAO, comissao: 0 }) },
    eventos: [...(o.eventos ?? [])].sort((x, y) => x.em.getTime() - y.em.getTime()),
    faixa: linha ? { nome: linha.faixa, boloes: linha.boloes, pctVendido: linha.pctVendido, pctSobraValor: linha.pctSobraValor, pctEsgotou: linha.pctEsgotou } : null,
    encerrado: b.sobraFinal !== null,
  };
}
