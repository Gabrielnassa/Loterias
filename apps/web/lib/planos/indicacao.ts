import { aplicarRecompensaIndicacao, codigoIndicacaoValido, gerarCodigoIndicacao } from '@radar/core';
import type { RepositorioContasPostgres } from '@/lib/contas/postgres';
import type { RepositorioContas } from '@/lib/contas/tipos';
import { assinaturaDaConta } from './cobranca';

/**
 * Indicação: cada conta tem um código; quem se cadastra pelo link fica ligado a quem indicou, e quando a
 * conta indicada paga a 1ª mensalidade, quem indicou ganha 1 mês grátis (regra no core). Só com banco.
 */
const sqlDe = (repo: RepositorioContas | null) => (repo && repo.tipo === 'postgres' ? (repo as RepositorioContasPostgres).sql : null);

export async function codigoDaConta(repo: RepositorioContas | null, contaId: string): Promise<string | null> {
  const sql = sqlDe(repo);
  if (!sql) return null;
  const [r] = await sql<{ codigo_indicacao: string | null }[]>`select codigo_indicacao from contas where id = ${contaId}::uuid`;
  if (r?.codigo_indicacao) return r.codigo_indicacao;
  for (let i = 0; i < 5; i++) {
    const codigo = gerarCodigoIndicacao();
    const ok = await sql`update contas set codigo_indicacao = ${codigo} where id = ${contaId}::uuid and codigo_indicacao is null`.then(
      (x) => x.count,
      () => 0,
    );
    if (ok) return codigo;
    const [d] = await sql<{ codigo_indicacao: string | null }[]>`select codigo_indicacao from contas where id = ${contaId}::uuid`;
    if (d?.codigo_indicacao) return d.codigo_indicacao;
  }
  return null;
}

/** Liga a conta nova a quem indicou (código inválido, inexistente ou da própria conta: ignora). */
export async function registrarIndicacao(repo: RepositorioContas | null, codigo: string | null | undefined, contaIndicada: string): Promise<boolean> {
  const sql = sqlDe(repo);
  if (!sql || !codigoIndicacaoValido(codigo)) return false;
  const r = await sql`
    insert into indicacoes (conta_indicadora, conta_indicada)
    select c.id, ${contaIndicada}::uuid from contas c where c.codigo_indicacao = ${codigo!.trim().toUpperCase()} and c.id <> ${contaIndicada}::uuid
    on conflict (conta_indicada) do nothing`;
  return r.count > 0;
}

/** Chamada quando a conta paga: na 1ª vez, dá o mês grátis para quem indicou (uma vez só). */
export async function recompensarIndicacao(repo: RepositorioContas, contaIndicada: string, agora: Date): Promise<boolean> {
  const sql = sqlDe(repo);
  if (!sql) return false;
  const [i] = await sql<{ conta_indicadora: string }[]>`
    update indicacoes set recompensada_em = ${agora.toISOString()}::timestamptz
    where conta_indicada = ${contaIndicada}::uuid and recompensada_em is null
    returning conta_indicadora`;
  if (!i) return false;
  const a = await assinaturaDaConta(repo, i.conta_indicadora);
  await repo.salvarAssinatura(aplicarRecompensaIndicacao(a, agora));
  return true;
}

export async function resumoIndicacoes(repo: RepositorioContas | null, contaId: string): Promise<{ codigo: string; indicadas: number; recompensadas: number } | null> {
  const sql = sqlDe(repo);
  const codigo = await codigoDaConta(repo, contaId);
  if (!sql || !codigo) return null;
  const [r] = await sql<{ indicadas: number; recompensadas: number }[]>`
    select count(*)::int as indicadas, count(recompensada_em)::int as recompensadas from indicacoes where conta_indicadora = ${contaId}::uuid`;
  return { codigo, indicadas: r?.indicadas ?? 0, recompensadas: r?.recompensadas ?? 0 };
}
