import { partesSP } from '../tempo/fuso';
import type { ModalidadeSlug } from '../dominio/modalidades';
import { MODALIDADES } from '../dominio/modalidades';

/**
 * Aviso de bolão novo para quem pediu no site da lotérica (Web Push anônimo: só a inscrição do navegador,
 * nenhum dado pessoal). Agrupado: no máximo 1 aviso a cada 3 h por site e nunca entre 22h e 8h (São Paulo);
 * os bolões que entram nesse intervalo vão juntos no próximo aviso.
 */
export const AVISO_VISITANTES = { intervaloMs: 3 * 3_600_000, silencioDe: 22, silencioAte: 8 } as const;

export interface BolaoNovoSite {
  modalidade: ModalidadeSlug;
  concurso: number;
}

export interface AvisoVisitantes {
  titulo: string;
  corpo: string;
}

export function horarioDeSilencio(agora: Date, l = AVISO_VISITANTES): boolean {
  const h = partesSP(agora).hora;
  return h >= l.silencioDe || h < l.silencioAte;
}

/** O aviso a mandar agora, ou null (nada novo, cedo demais desde o último ou horário de silêncio). */
export function avisoParaVisitantes(i: { agora: Date; ultimoAviso: Date | null; novos: readonly BolaoNovoSite[]; nomeLoja: string }, l = AVISO_VISITANTES): AvisoVisitantes | null {
  if (!i.novos.length) return null;
  if (i.ultimoAviso && i.agora.getTime() - i.ultimoAviso.getTime() < l.intervaloMs) return null;
  if (horarioDeSilencio(i.agora, l)) return null;
  const grupos = new Map<string, { nome: string; concurso: number; n: number }>();
  for (const b of i.novos) {
    const k = `${b.modalidade}-${b.concurso}`;
    const g = grupos.get(k) ?? { nome: MODALIDADES[b.modalidade]?.nome ?? b.modalidade, concurso: b.concurso, n: 0 };
    g.n++;
    grupos.set(k, g);
  }
  const lista = [...grupos.values()].sort((a, b) => b.n - a.n);
  const partes = lista.slice(0, 3).map((g) => `${g.nome} ${g.concurso}${g.n > 1 ? ` (${g.n})` : ''}`);
  if (lista.length > 3) partes.push(`e mais ${lista.length - 3}`);
  const n = i.novos.length;
  return { titulo: `${i.nomeLoja}: ${n === 1 ? 'bolão novo' : `${n} bolões novos`}`, corpo: `${partes.join(', ')}. Garanta a sua cota.` };
}
