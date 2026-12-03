import type { Colocacao, ColocacaoPorEscopo, Escopo } from '../dominio/tipos';
import type { ModalidadeSlug } from '../dominio/modalidades';

/**
 * Resumo dos bolões da loja por concurso (Bolões MKP › "Por concurso"): cotas pela internet, no balcão,
 * à venda e que sobraram; faixa do valor da cota; recebido e lucro; a MELHOR colocação da loja em cada
 * escopo (o bolão mais bem colocado, pela colocação atual se ainda está à venda, senão a da entrada) e
 * o fechamento/sorteio do concurso. Estornados ficam fora das contas (só contados à parte).
 */
export interface LinhaParaResumo {
  modalidade: ModalidadeSlug;
  concurso: number;
  status: string;
  estornado: boolean;
  cotasTotal: number;
  vendidasInternet: number;
  vendidasBalcao: number;
  /** Cotas ainda à venda (à venda) ou que sobraram (encerrado). */
  disponiveis: number;
  valorCota: number;
  recebido: number;
  lucro: number;
  colocacaoAtual: ColocacaoPorEscopo | null;
  colocacaoEntrada: ColocacaoPorEscopo | null;
  fechaEm?: Date | null;
  sorteioEm?: Date | null;
}

export interface ResumoConcursoLoja {
  chave: string;
  modalidade: ModalidadeSlug;
  concurso: number;
  /** Bolões que contam (sem os estornados). */
  boloes: number;
  estornados: number;
  aVenda: number;
  esgotados: number;
  encerrados: number;
  cotas: { total: number; internet: number; balcao: number; aVenda: number; sobra: number };
  /** (internet + balcão) / total, de 0 a 1; null sem cotas. */
  pctVendido: number | null;
  faixaCota: { min: number; max: number } | null;
  recebido: number;
  lucro: number;
  /** Ainda tem bolão à venda: o lucro é "em aberto". */
  emAberto: boolean;
  melhor: Record<Escopo, Colocacao | null>;
  fechaEm: Date | null;
  sorteioEm: Date | null;
}

const ESC: readonly Escopo[] = ['cidade', 'uf', 'brasil'];
const arred = (v: number) => Math.round(v * 100) / 100;

export function resumoPorConcurso(linhas: readonly LinhaParaResumo[]): ResumoConcursoLoja[] {
  const grupos = new Map<string, LinhaParaResumo[]>();
  for (const l of linhas) {
    const k = `${l.modalidade}#${l.concurso}`;
    const g = grupos.get(k);
    if (g) g.push(l);
    else grupos.set(k, [l]);
  }
  const out: ResumoConcursoLoja[] = [];
  for (const [chave, ls] of grupos) {
    const ok = ls.filter((l) => !l.estornado);
    const cotas = { total: 0, internet: 0, balcao: 0, aVenda: 0, sobra: 0 };
    const melhor: Record<Escopo, Colocacao | null> = { cidade: null, uf: null, brasil: null };
    let aVenda = 0;
    let esgotados = 0;
    let encerrados = 0;
    for (const l of ok) {
      cotas.total += l.cotasTotal;
      cotas.internet += l.vendidasInternet;
      cotas.balcao += l.vendidasBalcao;
      if (l.status === 'a_venda') {
        aVenda++;
        cotas.aVenda += l.disponiveis;
      } else if (l.status === 'esgotado' || l.disponiveis === 0) esgotados++;
      else {
        encerrados++;
        cotas.sobra += l.disponiveis;
      }
      const c = (l.status === 'a_venda' ? l.colocacaoAtual : null) ?? l.colocacaoEntrada ?? l.colocacaoAtual;
      if (c) for (const e of ESC) if (c[e] && (!melhor[e] || c[e].posicao < melhor[e]!.posicao)) melhor[e] = c[e];
    }
    const valores = ok.map((l) => l.valorCota);
    const datas = (f: (l: LinhaParaResumo) => Date | null | undefined) => ls.map(f).find((d): d is Date => d instanceof Date) ?? null;
    out.push({
      chave,
      modalidade: ls[0]!.modalidade,
      concurso: ls[0]!.concurso,
      boloes: ok.length,
      estornados: ls.length - ok.length,
      aVenda,
      esgotados,
      encerrados,
      cotas,
      pctVendido: cotas.total ? (cotas.internet + cotas.balcao) / cotas.total : null,
      faixaCota: valores.length ? { min: Math.min(...valores), max: Math.max(...valores) } : null,
      recebido: arred(ok.reduce((s, l) => s + l.recebido, 0)),
      lucro: arred(ok.reduce((s, l) => s + l.lucro, 0)),
      emAberto: aVenda > 0,
      melhor,
      fechaEm: datas((l) => l.fechaEm),
      sorteioEm: datas((l) => l.sorteioEm),
    });
  }
  // em aberto primeiro (o que fecha antes no topo); depois os encerrados, do mais recente
  return out.sort((a, b) => {
    if (a.emAberto !== b.emAberto) return a.emAberto ? -1 : 1;
    if (a.emAberto) {
      const fa = a.fechaEm?.getTime() ?? Infinity;
      const fb = b.fechaEm?.getTime() ?? Infinity;
      if (fa !== fb) return fa - fb;
    } else {
      const sa = a.sorteioEm?.getTime() ?? 0;
      const sb = b.sorteioEm?.getTime() ?? 0;
      if (sa !== sb) return sb - sa;
    }
    return a.modalidade === b.modalidade ? b.concurso - a.concurso : a.modalidade.localeCompare(b.modalidade);
  });
}
