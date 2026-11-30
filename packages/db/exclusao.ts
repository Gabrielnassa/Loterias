import { PRAZO_EXCLUSAO_DIAS } from '@radar/core';
import type { Sql } from './cliente';

/**
 * LGPD: apaga as pessoas cujo pedido de exclusão venceu (30 dias). Vão junto as contas em que ela era a ÚNICA
 * pessoa (lojas da conta, equipe, assinatura, gestão, chaves de API, monitoradas, indicações: tudo em cascata) e o
 * site/bolões de balcão das lojas que ficaram sem nenhuma conta. Sessões, aparelhos e notificações caem em cascata
 * com a pessoa. Dados públicos da vitrine (bolões lidos pelo coletor) não são pessoais e ficam.
 */
export async function excluirContasPendentes(sql: Sql, agora: Date, prazoDias = PRAZO_EXCLUSAO_DIAS): Promise<{ pessoas: number; contas: number; sites: number }> {
  // pedidos feitos até `prazoDias` atrás (dataDaExclusao(pedido) <= agora)
  const limite = new Date(agora.getTime() - prazoDias * 86_400_000);
  return sql.begin(async (tx) => {
    const pessoas = await tx<{ id: string }[]>`select id from usuarios where exclusao_pedida_em is not null and exclusao_pedida_em <= ${limite.toISOString()}::timestamptz`;
    if (!pessoas.length) return { pessoas: 0, contas: 0, sites: 0 };
    const ids = pessoas.map((p) => p.id);
    // contas em que a pessoa é a única integrante
    const contas = await tx<{ id: string }[]>`
      select m.conta_id as id from membros m where m.usuario_id = any(${ids}::uuid[])
        and not exists (select 1 from membros o where o.conta_id = m.conta_id and o.usuario_id <> all(${ids}::uuid[]))`;
    const contaIds = contas.map((c) => c.id);
    const lojas = contaIds.length ? (await tx<{ codigo: string }[]>`select distinct loterica_codigo as codigo from conta_lojas where conta_id = any(${contaIds}::uuid[])`).map((l) => l.codigo) : [];
    if (contaIds.length) await tx`delete from contas where id = any(${contaIds}::uuid[])`;
    let sites = 0;
    if (lojas.length) {
      const orfas = (await tx<{ id: string }[]>`
        select l.id::text from lotericas l where l.codigo_caixa = any(${lojas}) and l.codigo_caixa not in (select loterica_codigo from conta_lojas)`).map((r) => r.id);
      if (orfas.length) {
        sites = (await tx`delete from sites where loterica_id = any(${orfas}::bigint[]) returning id`).length;
        await tx`delete from boloes_balcao where loterica_id = any(${orfas}::bigint[])`;
      }
    }
    await tx`delete from usuarios where id = any(${ids}::uuid[])`;
    return { pessoas: ids.length, contas: contaIds.length, sites };
  }) as Promise<{ pessoas: number; contas: number; sites: number }>;
}
