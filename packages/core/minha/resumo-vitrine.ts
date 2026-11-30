import type { ModalidadeSlug } from '../dominio/modalidades';
import { normalizarCodigoLoterica } from '../dominio/loterica';
import { disponiveisEm, type BolaoMercado } from '../mercado/vitrine';
import { resultadoBolao, somarResultados, type ResultadoFinanceiro } from '../regras/financeiro';

/**
 * Resumo da SUA lotérica a partir da vitrine (Início do painel), por modalidade: bolões à venda, cotas
 * vendidas x total, recebido e resultado PARCIAL (tarifa + comissão − o que ainda está à venda, como se
 * fechasse agora). É a mesma conta do Financeiro MKP, mas só com o que a vitrine mostra: sem balcão (as
 * cotas impressas não aparecem) e sem estornos marcados. Com o banco, o Início usa os Bolões MKP.
 */
export interface LinhaResumoLoja extends ResultadoFinanceiro {
  modalidade: ModalidadeSlug;
  concurso: number;
  boloes: number;
  aVenda: number;
  cotasTotal: number;
}

export interface ResumoLojaVitrine {
  porModalidade: LinhaResumoLoja[];
  total: ResultadoFinanceiro & { boloes: number; aVenda: number; cotasTotal: number };
}

const mesmaLoja = (codigo: string) => {
  const alvo = normalizarCodigoLoterica(codigo) ?? codigo;
  return (b: BolaoMercado) => b.loterica.codigoCaixa === codigo || (normalizarCodigoLoterica(b.loterica.codigoCaixa) ?? b.loterica.codigoCaixa) === alvo;
};

export function resumoDaLojaNaVitrine(boloes: readonly BolaoMercado[], codigo: string, t: number): ResumoLojaVitrine {
  const daLoja = boloes.filter(mesmaLoja(codigo));
  const grupos = new Map<string, { modalidade: ModalidadeSlug; concurso: number; rs: ResultadoFinanceiro[]; aVenda: number; cotasTotal: number }>();
  for (const b of daLoja) {
    const disp = disponiveisEm(b, t);
    if (disp === null) continue;
    const chave = `${b.modalidade}:${b.concurso}`;
    const g = grupos.get(chave) ?? { modalidade: b.modalidade, concurso: b.concurso, rs: [], aVenda: 0, cotasTotal: 0 };
    g.rs.push(resultadoBolao({ cotasTotal: b.cotasTotal, valorCotaBase: b.valorCotaBase, cotasVendidasInternet: Math.min(b.cotasTotal, Math.max(0, b.cotasTotal - disp)) }));
    if (disp > 0) g.aVenda++;
    g.cotasTotal += b.cotasTotal;
    grupos.set(chave, g);
  }
  const porModalidade = [...grupos.values()]
    .map((g) => ({ modalidade: g.modalidade, concurso: g.concurso, boloes: g.rs.length, aVenda: g.aVenda, cotasTotal: g.cotasTotal, ...somarResultados(g.rs) }))
    .sort((a, b) => b.recebidoInternet - a.recebidoInternet || a.modalidade.localeCompare(b.modalidade));
  const soma = somarResultados(porModalidade);
  return {
    porModalidade,
    total: { ...soma, boloes: porModalidade.reduce((s, l) => s + l.boloes, 0), aVenda: porModalidade.reduce((s, l) => s + l.aVenda, 0), cotasTotal: porModalidade.reduce((s, l) => s + l.cotasTotal, 0) },
  };
}
