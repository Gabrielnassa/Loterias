/**
 * Vínculo da lotérica com a conta (prompt mestre v2): a pessoa informa o código CAIXA e um ADMINISTRADOR
 * (e-mail em RADAR_ADMINS) aprova à mão. Sem nenhum administrador configurado (uso próprio, um dono só), não há
 * quem aprove: a loja vale assim que é cadastrada.
 *
 * Enquanto pendente ou recusada, a loja fica fora do contexto da sessão: sem Minha lotérica, site, gestão,
 * API pública e alertas dela. A conta continua vendo a loja em Equipe, com a situação.
 */
export type SituacaoLoja = 'aprovada' | 'pendente' | 'recusada';

export function listaDeAdmins(admins: string | null | undefined): string[] {
  return (admins ?? '').split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
}

/** Há quem aprove? Só então a aprovação é exigida. */
export function exigeAprovacao(admins: string | null | undefined): boolean {
  return listaDeAdmins(admins).length > 0;
}

export function situacaoDaLoja(l: { verificadaEm: Date | null; recusadaEm?: Date | null }): SituacaoLoja {
  if (l.verificadaEm) return 'aprovada';
  if (l.recusadaEm) return 'recusada';
  return 'pendente';
}

export function lojaLiberada(l: { verificadaEm: Date | null; recusadaEm?: Date | null }, exige: boolean): boolean {
  return !exige || situacaoDaLoja(l) === 'aprovada';
}

export type DecisaoLoja = { aprovar: true } | { aprovar: false; motivo: string };

/** Decisão do administrador: recusar exige um motivo curto (vai para a conta), sem HTML. */
export function validarDecisaoLoja(acao: string, motivo: string | null | undefined): DecisaoLoja {
  if (acao === 'aprovar') return { aprovar: true };
  if (acao !== 'recusar') throw new RangeError('ação inválida: use aprovar ou recusar');
  const m = (motivo ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  if (m.length < 5) throw new RangeError('diga o motivo da recusa (ao menos 5 letras)');
  return { aprovar: false, motivo: m.slice(0, 200) };
}

export const TEXTO_SITUACAO: Record<SituacaoLoja, string> = {
  aprovada: 'aprovada',
  pendente: 'aguardando aprovação',
  recusada: 'recusada',
};
