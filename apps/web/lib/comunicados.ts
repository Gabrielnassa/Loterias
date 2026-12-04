import { comunicadoNovo, ehAdmin, validarAnexo, validarComunicado, type AssuntoComunicado, type TipoAnexo } from '@radar/core';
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
  /** "Foi útil?": quantas pessoas marcaram útil / não útil e o que a pessoa que está vendo marcou (null = nada). */
  uteis: number;
  naoUteis: number;
  minha: boolean | null;
  /** Anexo (PDF ou imagem): os bytes ficam no banco e saem por /api/comunicados/{id}/anexo. */
  anexo: { tipo: TipoAnexo; nome: string; tamanho: number } | null;
}

export class ErroComunicado extends Error {}

const sqlDe = (fonte: FonteDadosRaioX) => (fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null);
export const souAdmin = (email: string | null | undefined) => ehAdmin(email, process.env.RADAR_ADMINS);

export async function listarComunicados(fonte: FonteDadosRaioX, o: { admin?: boolean; busca?: string | null; assunto?: string | null; usuarioId?: string | null } = {}): Promise<Comunicado[]> {
  const sql = sqlDe(fonte);
  if (!sql) return [];
  const agora = fonte.agora();
  const termo = (o.busca ?? '').trim();
  const rs = await sql<{ id: number; titulo: string; resumo: string; corpo: string | null; assunto: AssuntoComunicado; link: string | null; situacao: Comunicado['situacao']; criado_em: Date | string; publicado_em: Date | string | null; uteis: number; nao_uteis: number; minha: boolean | null; anexo_tipo: TipoAnexo | null; anexo_nome: string | null; anexo_tamanho: number | null }[]>`
    select c.id, titulo, resumo, corpo, assunto, link, situacao, criado_em, publicado_em, anexo_tipo, anexo_nome, anexo_tamanho,
      (select count(*)::int from comunicado_avaliacoes a where a.comunicado_id = c.id and a.util) as uteis,
      (select count(*)::int from comunicado_avaliacoes a where a.comunicado_id = c.id and not a.util) as nao_uteis,
      (select a.util from comunicado_avaliacoes a where a.comunicado_id = c.id and a.usuario_id = ${o.usuarioId ?? null}::uuid) as minha
    from comunicados c
    where (${o.admin ? true : false} or situacao = 'publicado')
      and (${o.assunto ?? null}::text is null or assunto = ${o.assunto ?? null})
      and (${termo} = '' or titulo ilike ${'%' + termo + '%'} or resumo ilike ${'%' + termo + '%'})
    order by (situacao = 'pendente') desc, coalesce(publicado_em, criado_em) desc
    limit 200`;
  return rs.map((r) => {
    const publicadoEm = r.publicado_em ? new Date(r.publicado_em) : null;
    return { id: Number(r.id), titulo: r.titulo, resumo: r.resumo, corpo: r.corpo, assunto: r.assunto, link: r.link, situacao: r.situacao, criadoEm: new Date(r.criado_em), publicadoEm, novo: comunicadoNovo(publicadoEm, agora), uteis: Number(r.uteis), naoUteis: Number(r.nao_uteis), minha: r.minha, anexo: r.anexo_tipo && r.anexo_nome ? { tipo: r.anexo_tipo, nome: r.anexo_nome, tamanho: Number(r.anexo_tamanho ?? 0) } : null };
  });
}

/** Admin publica direto; os outros enviam para avaliação (pendente). */
export async function enviarComunicado(
  fonte: FonteDadosRaioX,
  d: Record<string, string>,
  quem: { id: string; admin: boolean },
  arquivo?: { bytes: Uint8Array; nome: string } | null,
): Promise<'publicado' | 'pendente'> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroComunicado('o mural precisa do banco (DATABASE_URL)');
  const v = validarComunicado({ titulo: d.titulo ?? '', resumo: d.resumo ?? '', corpo: d.corpo ?? null, assunto: d.assunto ?? '', link: d.link ?? null });
  if (!v.ok) throw new ErroComunicado(v.erro);
  let anexo: { tipo: TipoAnexo; nome: string; tamanho: number } | null = null;
  if (arquivo && arquivo.bytes.length) {
    const a = validarAnexo(arquivo.bytes, arquivo.nome);
    if (!a.ok) throw new ErroComunicado(a.erro);
    anexo = a.valor;
  }
  const situacao = quem.admin ? 'publicado' : 'pendente';
  await sql`
    insert into comunicados (titulo, resumo, corpo, assunto, link, situacao, enviado_por, publicado_em, anexo, anexo_tipo, anexo_nome, anexo_tamanho)
    values (${v.valor.titulo}, ${v.valor.resumo}, ${v.valor.corpo}, ${v.valor.assunto}, ${v.valor.link}, ${situacao}, ${quem.id}::uuid, ${quem.admin ? fonte.agora().toISOString() : null}::timestamptz,
      ${anexo ? Buffer.from(arquivo!.bytes) : null}, ${anexo?.tipo ?? null}, ${anexo?.nome ?? null}, ${anexo?.tamanho ?? null})`;
  return situacao;
}

/** Bytes do anexo: publicado para quem está logado; pendente/recusado só para quem administra. */
export async function anexoDoComunicado(fonte: FonteDadosRaioX, id: number, admin: boolean): Promise<{ bytes: Uint8Array; tipo: TipoAnexo; nome: string } | null> {
  const sql = sqlDe(fonte);
  if (!sql || !Number.isSafeInteger(id)) return null;
  const [r] = await sql<{ anexo: Buffer | null; anexo_tipo: TipoAnexo | null; anexo_nome: string | null; situacao: string }[]>`
    select anexo, anexo_tipo, anexo_nome, situacao from comunicados where id = ${id}`;
  if (!r || !r.anexo || !r.anexo_tipo || !r.anexo_nome) return null;
  if (r.situacao !== 'publicado' && !admin) return null;
  return { bytes: new Uint8Array(r.anexo), tipo: r.anexo_tipo, nome: r.anexo_nome };
}

/** Só admin: publicar, recusar ou apagar. */
export async function moderarComunicado(fonte: FonteDadosRaioX, id: number, acao: 'publicar' | 'recusar' | 'apagar'): Promise<void> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroComunicado('o mural precisa do banco (DATABASE_URL)');
  if (acao === 'apagar') await sql`delete from comunicados where id = ${id}`;
  else await sql`update comunicados set situacao = ${acao === 'publicar' ? 'publicado' : 'recusado'}, publicado_em = ${acao === 'publicar' ? fonte.agora().toISOString() : null}::timestamptz where id = ${id}`;
}

/** "Foi útil?" de quem está logado: true/false grava (ou troca), null desfaz. Só em comunicado publicado. */
export async function avaliarComunicado(fonte: FonteDadosRaioX, id: number, usuarioId: string, util: boolean | null): Promise<void> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroComunicado('o mural precisa do banco (DATABASE_URL)');
  const [c] = await sql<{ situacao: string }[]>`select situacao from comunicados where id = ${id}`;
  if (!c || c.situacao !== 'publicado') throw new ErroComunicado('comunicado não encontrado');
  if (util === null) await sql`delete from comunicado_avaliacoes where comunicado_id = ${id} and usuario_id = ${usuarioId}::uuid`;
  else
    await sql`
      insert into comunicado_avaliacoes (comunicado_id, usuario_id, util) values (${id}, ${usuarioId}::uuid, ${util})
      on conflict (comunicado_id, usuario_id) do update set util = excluded.util, em = now()`;
}
