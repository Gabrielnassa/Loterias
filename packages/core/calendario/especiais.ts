import type { ModalidadeSlug } from '../dominio/modalidades';
import { somarDias } from '../tempo/fuso';
import { sorteiosDoDia, type SorteioDoDia } from './sorteios';

/**
 * Número de cada concurso no calendário e os concursos especiais. O número é PROJETADO a partir de um concurso
 * conhecido (do banco, ou os de referência abaixo, dos resultados oficiais conferidos em 21/11/2026), contando os
 * dias de sorteio da tabela: feriados e mudanças da CAIXA podem deslocar. Especiais: Mega-Sena de final 0 ou 5
 * (concursos com prêmio reforçado) e a Mega da Virada (31/12).
 */
export interface ReferenciaConcurso {
  modalidade: ModalidadeSlug;
  numero: number;
  /** YYYY-MM-DD do sorteio. */
  dia: string;
}

export const REFERENCIAS_CONCURSO: readonly ReferenciaConcurso[] = [
  { modalidade: 'mega-sena', numero: 3088, dia: '2026-11-19' },
  { modalidade: 'lotofacil', numero: 3834, dia: '2026-11-19' },
  { modalidade: 'quina', numero: 7172, dia: '2026-11-19' },
  { modalidade: 'dupla-sena', numero: 3034, dia: '2026-11-18' },
  { modalidade: 'lotomania', numero: 3001, dia: '2026-11-18' },
  { modalidade: 'timemania', numero: 2470, dia: '2026-11-19' },
  { modalidade: 'dia-de-sorte', numero: 1352, dia: '2026-11-19' },
  { modalidade: 'mais-milionaria', numero: 408, dia: '2026-11-18' },
];

const sorteia = (modalidade: ModalidadeSlug, dia: string) => sorteiosDoDia(dia).sorteios.some((s) => s.modalidade === modalidade);

/** Número projetado do concurso da modalidade no dia (null se não há sorteio nesse dia ou longe demais). */
export function numeroProjetado(ref: ReferenciaConcurso, dia: string, limiteDias = 800): number | null {
  if (!sorteia(ref.modalidade, dia)) return null;
  if (dia === ref.dia) return ref.numero;
  const passo = dia > ref.dia ? 1 : -1;
  let n = ref.numero;
  let d = ref.dia;
  for (let i = 0; i < limiteDias; i++) {
    d = somarDias(d, passo);
    if (sorteia(ref.modalidade, d)) n += passo;
    if (d === dia) return n > 0 ? n : null;
  }
  return null;
}

/** Especial do concurso: Mega-Sena de final 0 ou 5 (o 31/12 já vem marcado como Mega da Virada). */
export function especialDoConcurso(modalidade: ModalidadeSlug, numero: number | null): string | null {
  if (modalidade !== 'mega-sena' || numero === null) return null;
  return numero % 10 === 0 ? 'final 0 (prêmio reforçado)' : numero % 10 === 5 ? 'final 5 (prêmio reforçado)' : null;
}

export interface SorteioNumerado extends SorteioDoDia {
  numero: number | null;
  /** "Mega da Virada" ou "final 0 (prêmio reforçado)". */
  destaque: string | null;
}

/** Os sorteios de um dia com o número projetado e o destaque. A referência mais próxima de cada modalidade vale. */
export function sorteiosNumerados(dia: string, refs: readonly ReferenciaConcurso[] = REFERENCIAS_CONCURSO): SorteioNumerado[] {
  return sorteiosDoDia(dia).sorteios.map((s) => {
    const daMod = refs.filter((r) => r.modalidade === s.modalidade);
    const ref = daMod.sort((a, b) => Math.abs(Date.parse(a.dia) - Date.parse(dia)) - Math.abs(Date.parse(b.dia) - Date.parse(dia)))[0];
    const numero = ref ? numeroProjetado(ref, dia) : null;
    return { ...s, numero, destaque: s.especial ?? especialDoConcurso(s.modalidade, numero) };
  });
}

/** Os próximos `dias` dias (a partir de hoje) com os sorteios numerados. */
export function proximosSorteios(hoje: string, dias = 7, refs: readonly ReferenciaConcurso[] = REFERENCIAS_CONCURSO): { dia: string; sorteios: SorteioNumerado[] }[] {
  return Array.from({ length: dias }, (_, i) => {
    const dia = somarDias(hoje, i);
    return { dia, sorteios: sorteiosNumerados(dia, refs) };
  });
}
