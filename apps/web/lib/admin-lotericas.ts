import { despachar } from '@radar/avisos/despachar';
import { exigeAprovacao, validarDecisaoLoja } from '@radar/core';
import { repositorioAvisos } from '@/lib/avisos/ativo';
import { souAdmin } from './comunicados';
import { repositorioContas } from '@/lib/contas/ativo';
import type { LojaParaAprovar } from './contas/tipos';

/**
 * Aprovação das lotéricas cadastradas (prompt mestre v2): só quem está em RADAR_ADMINS vê a fila e decide.
 * A decisão vira notificação (categoria "sistema") para as pessoas da conta.
 */
export class ErroAdmin extends Error {}

export function aprovacaoLigada(): boolean {
  return exigeAprovacao(process.env.RADAR_ADMINS);
}

export async function lojasParaAprovar(email: string | null | undefined): Promise<LojaParaAprovar[]> {
  if (!souAdmin(email)) throw new ErroAdmin('só quem administra o sistema aprova lotéricas');
  const repo = repositorioContas();
  if (!repo) throw new ErroAdmin('as contas estão desligadas (RADAR_AUTH)');
  return repo.lojasPendentes();
}

export async function decidirLoja(email: string | null | undefined, d: Record<string, string>, agora: Date = new Date()): Promise<'aprovada' | 'recusada'> {
  if (!souAdmin(email)) throw new ErroAdmin('só quem administra o sistema aprova lotéricas');
  const repo = repositorioContas();
  if (!repo) throw new ErroAdmin('as contas estão desligadas (RADAR_AUTH)');
  let decisao;
  try {
    decisao = validarDecisaoLoja(d.acao ?? '', d.motivo);
  } catch (e) {
    throw new ErroAdmin((e as Error).message);
  }
  const contaId = (d.conta ?? '').trim();
  const codigo = (d.codigo ?? '').trim();
  const ok = await repo.decidirLoja(contaId, codigo, { aprovar: decisao.aprovar, motivo: decisao.aprovar ? null : decisao.motivo, por: email!.trim().toLowerCase(), agora });
  if (!ok) throw new ErroAdmin('lotérica não encontrada nessa conta');
  const avisos = repositorioAvisos();
  if (avisos) {
    await despachar(
      avisos,
      {
        chave: `loja-${decisao.aprovar ? 'aprovada' : 'recusada'}:${contaId}:${codigo}:${agora.getTime()}`,
        categoria: 'sistema',
        titulo: decisao.aprovar ? `Lotérica ${codigo} aprovada` : `Lotérica ${codigo} não aprovada`,
        corpo: decisao.aprovar ? 'Os dados dela já aparecem na Minha lotérica, no site e nos alertas.' : `Motivo: ${decisao.motivo}. Confira o código em Equipe e fale com o suporte.`,
        url: decisao.aprovar ? '/minha' : '/equipe#lojas',
        em: agora,
      },
      { contaId },
      null,
    ).catch(() => {});
  }
  return decisao.aprovar ? 'aprovada' : 'recusada';
}
