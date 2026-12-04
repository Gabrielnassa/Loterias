import { semAcento } from '../dominio/jogo';
import type { ModalidadeSlug } from '../dominio/modalidades';
import { MODALIDADES } from '../dominio/modalidades';

/** Conferência MKP: filtros, busca e ordenação da lista de bolões conferidos. */
export type MostrarConferencia = 'todos' | 'premiados' | 'seu-premio';
export type OrdemConferencia = 'data' | 'premio' | 'seu-premio' | 'acertos';
/**
 * Períodos pela DATA DO SORTEIO: últimos N dias (contando hoje), mês corrente, mês passado inteiro, ano corrente e
 * tudo o que houver.
 */
export const PERIODOS_CONFERENCIA = ['7', '30', '90', '180', '365', 'este-mes', 'mes-passado', 'este-ano', 'tudo'] as const;
export type PeriodoConferencia = (typeof PERIODOS_CONFERENCIA)[number];
export const NOME_PERIODO_CONFERENCIA: Record<PeriodoConferencia, string> = {
  '7': '7 dias',
  '30': '30 dias',
  '90': '90 dias',
  '180': '6 meses',
  '365': '1 ano',
  'este-mes': 'Este mês',
  'mes-passado': 'Mês passado',
  'este-ano': 'Este ano',
  tudo: 'Tudo',
};

export interface LinhaConferivel {
  modalidade: ModalidadeSlug;
  concurso: number;
  dataApuracao: string;
  formato: string;
  melhorAcerto: number | null;
  faixasTexto: string[];
  premioTotal: number;
  premioLoterica: number;
}

export const lerMostrar = (v: string | null | undefined): MostrarConferencia => (v === 'premiados' || v === 'seu-premio' ? v : 'todos');
export const lerOrdem = (v: string | null | undefined): OrdemConferencia => (v === 'premio' || v === 'seu-premio' || v === 'acertos' ? v : 'data');
export const lerPeriodo = (v: string | null | undefined): PeriodoConferencia => ((PERIODOS_CONFERENCIA as readonly string[]).includes(v ?? '') ? (v as PeriodoConferencia) : '30');

const somarDiasIso = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Datas (AAAA-MM-DD, inclusive) de um período, a partir de `hoje` (dia de SP). `de` nulo = sem limite no começo
 * ("tudo"). Mês passado vai do dia 1 ao último dia do mês anterior.
 */
export function intervaloDoPeriodo(p: PeriodoConferencia, hoje: string): { de: string | null; ate: string } {
  const [ano, mes] = hoje.split('-').map(Number) as [number, number];
  switch (p) {
    case 'tudo':
      return { de: null, ate: hoje };
    case 'este-ano':
      return { de: `${ano}-01-01`, ate: hoje };
    case 'este-mes':
      return { de: `${hoje.slice(0, 7)}-01`, ate: hoje };
    case 'mes-passado': {
      const inicio = mes === 1 ? `${ano - 1}-12-01` : `${ano}-${String(mes - 1).padStart(2, '0')}-01`;
      return { de: inicio, ate: somarDiasIso(`${hoje.slice(0, 7)}-01`, -1) };
    }
    default:
      return { de: somarDiasIso(hoje, -(Number(p) - 1)), ate: hoje };
  }
}

/**
 * Busca por loteria, número do concurso, formato ou faixa ("mega 3088", "quadra", "6J"); todas as palavras
 * precisam aparecer.
 */
export function filtrarConferencia<T extends LinhaConferivel>(linhas: readonly T[], o: { mostrar?: MostrarConferencia; busca?: string | null; ordem?: OrdemConferencia; modalidade?: ModalidadeSlug | null } = {}): T[] {
  const termos = semAcento(o.busca ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const r = linhas.filter((l) => {
    if (o.mostrar === 'premiados' && !(l.premioTotal > 0)) return false;
    if (o.mostrar === 'seu-premio' && !(l.premioLoterica > 0)) return false;
    if (o.modalidade && l.modalidade !== o.modalidade) return false;
    if (!termos.length) return true;
    const texto = semAcento(`${MODALIDADES[l.modalidade]?.nome ?? l.modalidade} ${l.modalidade} ${l.concurso} ${l.formato} ${l.faixasTexto.join(' ')}`).toLowerCase();
    return termos.every((t) => texto.includes(t));
  });
  const ordem = o.ordem ?? 'data';
  const cmp: Record<OrdemConferencia, (a: T, b: T) => number> = {
    data: (a, b) => b.dataApuracao.localeCompare(a.dataApuracao) || b.premioTotal - a.premioTotal,
    premio: (a, b) => b.premioTotal - a.premioTotal || b.dataApuracao.localeCompare(a.dataApuracao),
    'seu-premio': (a, b) => b.premioLoterica - a.premioLoterica || b.premioTotal - a.premioTotal,
    acertos: (a, b) => (b.melhorAcerto ?? -1) - (a.melhorAcerto ?? -1) || b.premioTotal - a.premioTotal,
  };
  return [...r].sort(cmp[ordem]);
}
