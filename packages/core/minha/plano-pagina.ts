import type { ModalidadeSlug } from '../dominio/modalidades';
import { formatarCodigoBolao } from '../dominio/codigo-bolao';
import { centavos, mediana } from '../util/estatistica';

/**
 * Plano da abertura por faixa de página: para cair na pág. 1–2, 3–9 ou 10+, a que horas costuma entrar o
 * 1º bolão de quem cai ali e que formato levar em cada loteria. Regra própria:
 * - base = o 1º bolão de cada lotérica em cada abertura (é ele que forma a 1ª fila), nos últimos dias que
 *   o chamador escolher, só de concursos encerrados (para saber se esgotou);
 * - a faixa usa a página na entrada (UF ou Brasil); a cidade da loja vale quando tem ao menos `minimo`
 *   entradas na faixa, senão a UF, senão o Brasil inteiro;
 * - por loteria, o formato (jogos x números x cotas) que MAIS ESGOTOU na faixa, com ao menos 3 bolões
 *   (empate: o mais usado, depois o mais barato); sem 3 de nenhum, o mais usado;
 * - um bolão por loteria (o 2º da mesma loja já vai para a 2ª fila), na ordem de quem mais esgotou,
 *   enquanto couber na franquia livre informada.
 */
export type FaixaPaginaPlano = '1-2' | '3-9' | '10+';
export const FAIXAS_PAGINA: readonly { id: FaixaPaginaPlano; de: number; ate: number }[] = [
  { id: '1-2', de: 1, ate: 2 },
  { id: '3-9', de: 3, ate: 9 },
  { id: '10+', de: 10, ate: Number.POSITIVE_INFINITY },
];

export interface EntradaAbertura {
  modalidade: ModalidadeSlug;
  cidade: string;
  uf: string;
  atrasoS: number;
  paginaUf: number;
  paginaBrasil: number;
  jogos: number;
  dezenas: number;
  cotas: number;
  valorCotaBase: number;
  esgotou: boolean;
}

export interface ItemPlanoPagina {
  modalidade: ModalidadeSlug;
  formato: string;
  jogos: number;
  dezenas: number;
  cotas: number;
  valorCota: number;
  valorBolao: number;
  esgotaram: number;
  total: number;
  taxaEsgotou: number;
  cabe: boolean;
}

export interface PlanoFaixaPagina {
  faixa: FaixaPaginaPlano;
  base: 'cidade' | 'uf' | 'brasil';
  entradas: number;
  /** Segundos depois de T0 em que entrou (mediana) o 1º bolão de quem caiu nesta faixa. */
  atrasoMedianoS: number | null;
  itens: ItemPlanoPagina[];
  /** Soma dos bolões que cabem na franquia livre. */
  valorNoPlano: number;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

export function planoAberturaPorPagina(
  entradas: readonly EntradaAbertura[],
  o: { cidade: string; uf: string; escopo?: 'uf' | 'brasil'; franquiaLivre: number; modalidades?: readonly ModalidadeSlug[]; minimo?: number },
): PlanoFaixaPagina[] {
  const minimo = o.minimo ?? 20;
  const pagina = (e: EntradaAbertura) => (o.escopo === 'brasil' ? e.paginaBrasil : e.paginaUf);
  const naUf = o.escopo === 'brasil' ? entradas : entradas.filter((e) => e.uf === o.uf);
  const naCidade = naUf.filter((e) => e.uf === o.uf && norm(e.cidade) === norm(o.cidade));
  const modalidades = o.modalidades ?? [...new Set(entradas.map((e) => e.modalidade))];
  return FAIXAS_PAGINA.map((f) => {
    const naFaixa = (l: readonly EntradaAbertura[]) => l.filter((e) => pagina(e) >= f.de && pagina(e) <= f.ate);
    const cidade = naFaixa(naCidade);
    const uf = naFaixa(naUf);
    const [base, pool] = cidade.length >= minimo ? (['cidade', cidade] as const) : uf.length >= minimo ? (['uf', uf] as const) : (['brasil', naFaixa(entradas)] as const);
    const itens: ItemPlanoPagina[] = [];
    for (const m of modalidades) {
      const grupos = new Map<string, EntradaAbertura[]>();
      for (const e of pool) {
        if (e.modalidade !== m) continue;
        const k = `${e.jogos}|${e.dezenas}|${e.cotas}`;
        (grupos.get(k) ?? grupos.set(k, []).get(k)!).push(e);
      }
      const resumo = [...grupos.values()].map((g) => {
        const esgotaram = g.filter((e) => e.esgotou).length;
        const valorCota = centavos(mediana(g.map((e) => e.valorCotaBase))!);
        return { g, esgotaram, taxa: esgotaram / g.length, valorCota, valorBolao: centavos(valorCota * g[0]!.cotas) };
      });
      if (!resumo.length) continue;
      const comBase = resumo.filter((r) => r.g.length >= 3);
      const escolhido = (comBase.length ? comBase.sort((a, b) => b.taxa - a.taxa || b.g.length - a.g.length || a.valorBolao - b.valorBolao) : resumo.sort((a, b) => b.g.length - a.g.length || a.valorBolao - b.valorBolao))[0]!;
      const e = escolhido.g[0]!;
      itens.push({
        modalidade: m,
        formato: formatarCodigoBolao({ jogos: e.jogos, dezenas: e.dezenas, cotas: e.cotas }),
        jogos: e.jogos,
        dezenas: e.dezenas,
        cotas: e.cotas,
        valorCota: escolhido.valorCota,
        valorBolao: escolhido.valorBolao,
        esgotaram: escolhido.esgotaram,
        total: escolhido.g.length,
        taxaEsgotou: escolhido.taxa,
        cabe: false,
      });
    }
    // um bolão por loteria, quem mais esgota primeiro, enquanto couber na franquia livre
    itens.sort((a, b) => b.taxaEsgotou - a.taxaEsgotou || b.total - a.total);
    let usado = 0;
    for (const it of itens) {
      if (usado + it.valorBolao <= o.franquiaLivre + 1e-9) {
        it.cabe = true;
        usado += it.valorBolao;
      }
    }
    const atraso = mediana(pool.map((e) => e.atrasoS));
    return { faixa: f.id, base, entradas: pool.length, atrasoMedianoS: atraso === null || atraso === undefined ? null : Math.round(atraso), itens, valorNoPlano: centavos(usado) };
  });
}

export type PreparoAbertura = 'pronto' | 'antecedencia' | 'na-hora';

/**
 * Quanto preparar o bolão para cair numa faixa: quem entra até 60 s depois do horário só tem tempo de confirmar
 * (deixe montado antes); até 3 min dá para revisar na hora; depois disso, dá para montar na hora.
 */
export function preparoParaFaixa(atrasoMedianoS: number | null): { nivel: PreparoAbertura; texto: string } | null {
  if (atrasoMedianoS === null) return null;
  if (atrasoMedianoS <= 60) return { nivel: 'pronto', texto: 'Deixe o bolão montado antes do horário: na hora só dá tempo de confirmar.' };
  if (atrasoMedianoS <= 180) return { nivel: 'antecedencia', texto: 'Monte com antecedência; dá para revisar e confirmar na hora.' };
  return { nivel: 'na-hora', texto: 'Dá para montar o bolão na hora, sem pressa.' };
}
