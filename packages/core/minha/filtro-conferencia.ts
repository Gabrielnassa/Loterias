import { semAcento } from '../dominio/jogo';
import type { ModalidadeSlug } from '../dominio/modalidades';
import { MODALIDADES } from '../dominio/modalidades';

/** Conferência MKP: filtros, busca e ordenação da lista de bolões conferidos. */
export type MostrarConferencia = 'todos' | 'premiados' | 'seu-premio';
export type OrdemConferencia = 'data' | 'premio' | 'seu-premio' | 'acertos';
export const PERIODOS_CONFERENCIA = [7, 30, 90, 180, 365] as const;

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
export const lerPeriodo = (v: string | null | undefined): number => {
  const n = Number(v);
  return (PERIODOS_CONFERENCIA as readonly number[]).includes(n) ? n : 30;
};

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
