import { exigeAprovacao, lerValorPremio, MODALIDADES, premioEfetivo, type ModalidadeSlug } from '@radar/core';
import { souAdmin } from './comunicados';
import type { ContextoSessao } from './contas/sessao';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';

/**
 * Prêmio do próximo concurso informado à mão (prompt v2): vale só enquanto a CAIXA não publica o estimado.
 * É um dado do concurso (igual para todos): com administradores configurados só eles informam; sem eles (uso
 * próprio), quem estiver no painel.
 */
export class ErroPremio extends Error {}

export function podeInformarPremio(ctx: ContextoSessao | null): boolean {
  if (exigeAprovacao(process.env.RADAR_ADMINS)) return souAdmin(ctx?.usuario.email);
  return true;
}

export async function informarPremio(fonte: FonteDadosRaioX, ctx: ContextoSessao | null, d: Record<string, string>, agora: Date = new Date()): Promise<{ valor: number | null }> {
  if (!podeInformarPremio(ctx)) throw new ErroPremio('só quem administra o sistema informa o prêmio');
  const sql = fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null;
  if (!sql) throw new ErroPremio('precisa do banco de dados (sistema completo)');
  const modalidade = d.modalidade as ModalidadeSlug;
  if (!(modalidade in MODALIDADES)) throw new ErroPremio('loteria inválida');
  const numero = Number(d.concurso);
  if (!Number.isSafeInteger(numero) || numero <= 0) throw new ErroPremio('concurso inválido');
  let valor: number | null;
  try {
    valor = lerValorPremio(d.valor);
  } catch (e) {
    throw new ErroPremio((e as Error).message);
  }
  const [c] = await sql<{ id: number; premio_estimado: string | null }[]>`
    select c.id, c.premio_estimado from concursos c join modalidades m on m.id = c.modalidade_id where m.slug = ${modalidade} and c.numero = ${numero}`;
  if (!c) throw new ErroPremio('concurso não encontrado');
  if (!premioEfetivo(c.premio_estimado === null ? null : Number(c.premio_estimado), null).editavel) throw new ErroPremio('a CAIXA já publicou o prêmio estimado deste concurso');
  await sql`update concursos set premio_informado = ${valor}, premio_informado_em = ${agora.toISOString()}::timestamptz, premio_informado_por = ${ctx?.usuario.email ?? 'painel'} where id = ${c.id}`;
  return { valor };
}
