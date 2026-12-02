import { limparDetalhes, type AcaoAuditoria } from '@radar/core';
import type { RepositorioContas } from './tipos';

/**
 * Grava uma ação na trilha de auditoria. Nunca derruba a ação principal: se a gravação falhar, só registra no
 * log do servidor. Detalhes passam por `limparDetalhes` (sem senha, token, hash, documentos).
 */
export async function auditar(
  repo: RepositorioContas | null | undefined,
  r: { contaId: string | null; usuarioId: string | null; acao: AcaoAuditoria; alvo?: string | null; detalhes?: Record<string, unknown> },
  agora: Date = new Date(),
): Promise<void> {
  if (!repo) return;
  try {
    await repo.registrarAuditoria({ em: agora, contaId: r.contaId, usuarioId: r.usuarioId, acao: r.acao, alvo: r.alvo ?? null, detalhes: limparDetalhes(r.detalhes) });
  } catch (e) {
    console.warn('[auditoria] não gravou', r.acao, e instanceof Error ? e.message : e);
  }
}
