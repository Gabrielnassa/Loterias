import { comunicadoNovo, ehAdmin, validarComunicado, type AssuntoComunicado } from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';

/** Mural de comunicados (só com banco). Admin = e-mail em RADAR_ADMINS. */
export interface Comunicado {
  id: number;
  titulo: string;
  resumo: string;
  corpo: string | null;
  assunto: AssuntoComunicado;
  link: string | null;
  situacao: 'pendente' | 'publicado' | 'recusado';
  criadoEm: Date;
  publicadoEm: Date | null;
  novo: boolean;
}

export class ErroComunicado extends Error {}

const sqlDe = (fonte: FonteDadosRaioX) => (fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null);
export const souAdmin = (email: string | null | undefined) => ehAdmin(email, process.env.RADAR_ADMINS);

export async function listarComunicados(fonte: FonteDadosRaioX, o: { admin?: boolean; busca?: string | null; assunto?: string | null } = {}): Promise<Comunicado[]> {
  const sql = sqlDe(fonte);
  if (!sql) return [];
  const agora = fonte.agora();
  const termo = (o.busca ?? '').trim();
  const rs = await sql<{ id: number; titulo: string; resumo: string; corpo: string | null; assunto: AssuntoComunicado; link: string | null; situacao: Comunicado['situacao']; criado_em: Date | string; publicado_em: Date | string | null }[]>`
    select id, titulo, resumo, corpo, assunto, link, situacao, criado_em, publicado_em from comunicados
    where (${o.admin ? true : false} or situacao = 'publicado')
      and (${o.assunto ?? null}::text is null or assunto = ${o.assunto ?? null})
      and (${termo} = '' or titulo ilike ${'%' + termo + '%'} or resumo ilike ${'%' + termo + '%'})
    order by (situacao = 'pendente') desc, coalesce(publicado_em, criado_em) desc
    limit 200`;
  return rs.map((r) => {
    const publicadoEm = r.publicado_em ? new Date(r.publicado_em) : null;
    return { id: Number(r.id), titulo: r.titulo, resumo: r.resumo, corpo: r.corpo, assunto: r.assunto, link: r.link, situacao: r.situacao, criadoEm: new Date(r.criado_em), publicadoEm, novo: comunicadoNovo(publicadoEm, agora) };
  });
}

/** Admin publica direto; os outros enviam para avaliação (pendente). */
export async function enviarComunicado(fonte: FonteDadosRaioX, d: Record<string, string>, quem: { id: string; admin: boolean }): Promise<'publicado' | 'pendente'> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroComunicado('o mural precisa do banco (DATABASE_URL)');
  const v = validarComunicado({ titulo: d.titulo ?? '', resumo: d.resumo ?? '', corpo: d.corpo ?? null, assunto: d.assunto ?? '', link: d.link ?? null });
  if (!v.ok) throw new ErroComunicado(v.erro);
  const situacao = quem.admin ? 'publicado' : 'pendente';
  await sql`
    insert into comunicados (titulo, resumo, corpo, assunto, link, situacao, enviado_por, publicado_em)
    values (${v.valor.titulo}, ${v.valor.resumo}, ${v.valor.corpo}, ${v.valor.assunto}, ${v.valor.link}, ${situacao}, ${quem.id}::uuid, ${quem.admin ? fonte.agora().toISOString() : null}::timestamptz)`;
  return situacao;
}

/** Só admin: publicar, recusar ou apagar. */
export async function moderarComunicado(fonte: FonteDadosRaioX, id: number, acao: 'publicar' | 'recusar' | 'apagar'): Promise<void> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroComunicado('o mural precisa do banco (DATABASE_URL)');
  if (acao === 'apagar') await sql`delete from comunicados where id = ${id}`;
  else await sql`update comunicados set situacao = ${acao === 'publicar' ? 'publicado' : 'recusado'}, publicado_em = ${acao === 'publicar' ? fonte.agora().toISOString() : null}::timestamptz where id = ${id}`;
}
