import { avisoParaVisitantes, type ModalidadeSlug } from '@radar/core';
import type { Sql } from '@radar/db';
import type { EnviarPush } from './tipos';

/**
 * Aviso de bolão novo para os visitantes inscritos no site de cada lotérica (roda no worker a cada 5 min).
 * Bolão novo = entrou na vitrine depois do último aviso do site (ou nas últimas 3 h, no 1º), ainda à venda e não
 * escondido no site. A regra de agrupamento, intervalo e silêncio está no core (`avisoParaVisitantes`).
 * Inscrição expirada (404/410) é apagada.
 */
export interface ResultadoVisitantes {
  sites: number;
  enviados: number;
  expirados: number;
}

export async function avisarVisitantes(sql: Sql, enviar: EnviarPush, agora: Date, o: { baseUrl?: string | null } = {}): Promise<ResultadoVisitantes> {
  const r: ResultadoVisitantes = { sites: 0, enviados: 0, expirados: 0 };
  const base = (o.baseUrl ?? process.env.RADAR_SITE_URL ?? '').replace(/\/+$/, '');
  const sites = await sql<{ id: string; slug: string; dominio: string | null; avisados_em: Date | string | null; ocultos: string[]; loterica_id: string; nome: string }[]>`
    select s.id::text, s.slug, s.dominio, s.visitantes_avisados_em as avisados_em, s.boloes_ocultos as ocultos, l.id::text as loterica_id, l.nome
    from sites s join lotericas l on l.id = s.loterica_id
    where s.ativo and s.publicado and s.avisos_visitantes and s.mostrar_boloes
      and exists (select 1 from site_inscricoes i where i.site_id = s.id)`;
  for (const s of sites) {
    const ultimo = s.avisados_em ? new Date(s.avisados_em) : null;
    const desde = ultimo ?? new Date(agora.getTime() - 3 * 3_600_000);
    const novos = await sql<{ modalidade: ModalidadeSlug; concurso: number }[]>`
      select m.slug as modalidade, c.numero as concurso
      from boloes b join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
      where b.loterica_id = ${s.loterica_id}::bigint and b.status = 'a_venda' and not b.estornado and b.cotas_disponiveis > 0
        and b.first_seen_at > ${desde.toISOString()}::timestamptz and b.first_seen_at <= ${agora.toISOString()}::timestamptz
        and (c.fecha_em is null or c.fecha_em > ${agora.toISOString()}::timestamptz)
        and not (b.id::text = any(${s.ocultos ?? []}::text[]))`;
    const aviso = avisoParaVisitantes({ agora, ultimoAviso: ultimo, novos, nomeLoja: s.nome });
    if (!aviso) continue;
    r.sites++;
    const url = s.dominio ? `https://${s.dominio}/?o=push` : `${base}/${s.slug}?o=push`;
    const inscricoes = await sql<{ id: string; endpoint: string; p256dh: string; auth: string }[]>`select id::text, endpoint, p256dh, auth from site_inscricoes where site_id = ${s.id}::bigint`;
    for (const i of inscricoes) {
      const res = await enviar(i, { titulo: aviso.titulo, corpo: aviso.corpo, url, chave: `site-${s.id}-${agora.getTime()}`, categoria: 'sistema' });
      if (res === 'expirado') {
        await sql`delete from site_inscricoes where id = ${i.id}::bigint`;
        r.expirados++;
      } else if (res === 'ok') {
        await sql`update site_inscricoes set enviado_em = ${agora.toISOString()}::timestamptz where id = ${i.id}::bigint`;
        r.enviados++;
      }
    }
    await sql`update sites set visitantes_avisados_em = ${agora.toISOString()}::timestamptz where id = ${s.id}::bigint`;
  }
  return r;
}
