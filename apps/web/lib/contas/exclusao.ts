import { avaliarExclusao, CONFIRMACAO_EXCLUSAO, confirmacaoValida, dataDaExclusao } from '@radar/core';
import { auditar } from './auditoria';
import type { RepositorioContas } from './tipos';

/** Sem dependência do Node: roda no servidor e na demonstração (que executa as rotas da API no navegador). */
export class ErroExclusao extends Error {}

/**
 * LGPD: "Excluir minha conta". Confere a confirmação e se a pessoa pode sair (responsável com outras pessoas
 * passa a responsabilidade antes), marca o pedido (bloqueio na hora) e encerra todas as sessões. O worker apaga em
 * até 30 dias. Devolve a data da exclusão e as contas que vão junto.
 */
export async function pedirExclusaoDaConta(repo: RepositorioContas, usuarioId: string, confirmacao: string, agora: Date): Promise<{ excluiEm: Date; contasApagadas: string[] }> {
  if (!confirmacaoValida(confirmacao)) throw new ErroExclusao(`para confirmar, digite ${CONFIRMACAO_EXCLUSAO}`);
  const u = await repo.usuarioPorId(usuarioId);
  if (!u) throw new ErroExclusao('pessoa não encontrada');
  if (u.exclusaoPedidaEm) return { excluiEm: dataDaExclusao(u.exclusaoPedidaEm), contasApagadas: [] };
  const contas = await repo.contasDoUsuario(usuarioId);
  const avaliacao = avaliarExclusao(await Promise.all(contas.map(async (c) => ({ nome: c.conta.nome, papel: c.membro.papel, pessoas: (await repo.membros(c.conta.id)).length }))));
  if (!avaliacao.ok) throw new ErroExclusao(avaliacao.motivo);
  await repo.atualizarUsuario(usuarioId, { exclusaoPedidaEm: agora });
  for (const c of contas) await auditar(repo, { contaId: c.conta.id, usuarioId, acao: 'exclusao-pedida' }, agora);
  await repo.encerrarSessoesDoUsuario(usuarioId);
  return { excluiEm: dataDaExclusao(agora), contasApagadas: avaliacao.contasApagadas };
}
