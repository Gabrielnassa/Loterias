import { acertoDoAlertaZerar, PASSO_ACERTO_MIN, serieDasFaixas, type AcertoZerar, type LimitesAlertaZerar, type ModalidadeSlug } from '@radar/core';
import type { Sql } from './cliente';

/**
 * "Acertou X de Y" do alerta "pode zerar" a partir do banco: os últimos `concursos` FECHADOS da loteria antes de
 * `antesDe`, com a série das `janelaH` + 1 horas finais montada por faixas de 5 min (o banco soma; só chegam
 * algumas centenas de linhas por concurso, mesmo com o mercado inteiro). Usado pelo worker (texto do alerta) e pela
 * tela Vai zerar? com o banco, para os dois mostrarem o mesmo número.
 */
export async function acertoZerarDoBanco(
  sql: Sql,
  o: { modalidade: ModalidadeSlug; antesDe: Date; regra: 'loja' | 'mercado'; limites: LimitesAlertaZerar; loja?: string | null; concursos?: number },
): Promise<AcertoZerar> {
  const horas = o.limites.janelaH + 1;
  const passoS = PASSO_ACERTO_MIN * 60;
  const cs = await sql<{ id: string; numero: number; fecha_em: Date | string }[]>`
    select c.id::text, c.numero, c.fecha_em from concursos c join modalidades m on m.id = c.modalidade_id
    where m.slug = ${o.modalidade} and c.fecha_em is not null and c.fecha_em <= ${o.antesDe.toISOString()}::timestamptz
      and exists (select 1 from boloes b where b.concurso_id = c.id)
    order by c.fecha_em desc limit ${o.concursos ?? 16}`;
  if (!cs.length) return acertoDoAlertaZerar([], { regra: o.regra, limites: o.limites });
  const ids = cs.map((c) => c.id);
  const daLoja = o.loja ? sql`and l.codigo_caixa = ${o.loja}` : sql``;
  // faixa = 1º ponto (início + k x 5 min) em que o instante já tinha passado
  const faixa = (col: ReturnType<typeof sql>) => sql`greatest(0, ceil(extract(epoch from (${col} - (c.fecha_em - ${horas} * interval '1 hour'))) / ${passoS}))::int`;
  const [entradas, eventos] = await Promise.all([
    sql<{ concurso: string; k: number; cotas: number }[]>`
      select b.concurso_id::text as concurso, ${faixa(sql`b.first_seen_at`)} as k, sum(b.cotas_disponiveis)::int as cotas
      from boloes b join concursos c on c.id = b.concurso_id join lotericas l on l.id = b.loterica_id
      where b.concurso_id = any(${ids}::bigint[]) ${daLoja}
      group by 1, 2`,
    sql<{ concurso: string; k_evento: number; k_entrada: number; cotas: number }[]>`
      select b.concurso_id::text as concurso, ${faixa(sql`e.em`)} as k_evento, ${faixa(sql`b.first_seen_at`)} as k_entrada,
             sum(case when e.tipo = 'venda' then coalesce(e.quantidade, 1) else -coalesce(e.quantidade, 1) end)::int as cotas
      from eventos_bolao e join boloes b on b.id = e.bolao_id join concursos c on c.id = b.concurso_id join lotericas l on l.id = b.loterica_id
      where b.concurso_id = any(${ids}::bigint[]) and e.tipo in ('venda', 'devolucao')
        and e.em >= c.fecha_em - ${horas} * interval '1 hour' ${daLoja}
      group by 1, 2, 3`,
  ]);
  const series = cs.map((c) => {
    const fechaEm = new Date(c.fecha_em).getTime();
    return serieDasFaixas({
      chave: `${o.modalidade}-${c.numero}`,
      fechaEm,
      inicio: fechaEm - horas * 3_600_000,
      passoMin: PASSO_ACERTO_MIN,
      entradas: entradas.filter((x) => x.concurso === c.id).map((x) => ({ k: x.k, cotas: x.cotas })),
      eventos: eventos.filter((x) => x.concurso === c.id).map((x) => ({ kEvento: x.k_evento, kEntrada: x.k_entrada, cotas: x.cotas })),
    });
  });
  return acertoDoAlertaZerar(series, { regra: o.regra, limites: o.limites });
}
