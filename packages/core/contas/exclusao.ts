import type { Papel } from './permissoes';

/**
 * "Excluir minha conta" (LGPD): bloqueio imediato (sessões encerradas, login recusado, push parado) e
 * exclusão definitiva em até 30 dias, feita pelo worker. Quem é responsável por uma conta com outras pessoas
 * precisa passar a responsabilidade antes (Equipe); se for a única pessoa, a conta vai junto (lojas, gestão,
 * site, assinatura). Os dados públicos da vitrine (bolões lidos) não são dados pessoais e ficam.
 */
export const PRAZO_EXCLUSAO_DIAS = 30;
export const CONFIRMACAO_EXCLUSAO = 'EXCLUIR';

export const confirmacaoValida = (texto: string | null | undefined) => (texto ?? '').trim().toUpperCase() === CONFIRMACAO_EXCLUSAO;

export function avaliarExclusao(contas: readonly { nome: string; papel: Papel; pessoas: number }[]): { ok: true; contasApagadas: string[] } | { ok: false; motivo: string } {
  const presas = contas.filter((c) => c.papel === 'responsavel' && c.pessoas > 1);
  if (presas.length) {
    return { ok: false, motivo: `você é responsável por ${presas.map((c) => `"${c.nome}"`).join(', ')}, que tem outras pessoas: passe a responsabilidade em Equipe antes de excluir a sua conta` };
  }
  return { ok: true, contasApagadas: contas.filter((c) => c.papel === 'responsavel').map((c) => c.nome) };
}

export function dataDaExclusao(pedidoEm: Date, prazoDias = PRAZO_EXCLUSAO_DIAS): Date {
  return new Date(pedidoEm.getTime() + prazoDias * 86_400_000);
}

/** O worker apaga quando o prazo venceu. */
export const exclusaoVencida = (pedidoEm: Date | null | undefined, agora: Date, prazoDias = PRAZO_EXCLUSAO_DIAS) => !!pedidoEm && agora.getTime() >= dataDaExclusao(pedidoEm, prazoDias).getTime();
