import { REFERENCIAS_CONCURSO, type ModalidadeSlug, type ReferenciaConcurso } from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';

/**
 * Concursos conhecidos para numerar o calendário: o último REAL de cada loteria no banco (com a data do sorteio; os
 * fictícios do seed e da simulação não numeram) e,
 * para as que o banco não tem, os de referência (números oficiais dos concursos de 01 e 02/12/2026).
 */
export async function referenciasConcursos(fonte: FonteDadosRaioX): Promise<ReferenciaConcurso[]> {
  const refs = new Map<ModalidadeSlug, ReferenciaConcurso>(REFERENCIAS_CONCURSO.map((r) => [r.modalidade, r]));
  if (fonte.tipo === 'postgres') {
    const sql = (fonte as FontePostgresRaioX).sql;
    const rs = await sql<{ slug: ModalidadeSlug; numero: number; dia: string }[]>`
      select distinct on (m.slug) m.slug, c.numero, coalesce(c.data_sorteio, (c.sorteio_em at time zone 'America/Sao_Paulo')::date)::text as dia
      from concursos c join modalidades m on m.id = c.modalidade_id
      where not c.especial and coalesce(c.origem, '') not in ('seed', 'simulacao')
        and coalesce(c.data_sorteio, (c.sorteio_em at time zone 'America/Sao_Paulo')::date) is not null
      order by m.slug, c.numero desc`.catch(() => []);
    for (const r of rs) {
      const atual = refs.get(r.slug);
      if (!atual || r.dia > atual.dia) refs.set(r.slug, { modalidade: r.slug, numero: r.numero, dia: r.dia.slice(0, 10) });
    }
  }
  return [...refs.values()];
}
