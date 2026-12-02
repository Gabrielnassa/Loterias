import { concorrenciaPorLocal, lerCoordenadas, noRaio, normalizarCodigoLoterica, type LotericaNoLocal } from '@radar/core';
import type { ContextoSessao } from './contas/sessao';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';

/**
 * Concorrentes por distância: a conta informa onde fica cada lotérica (coordenadas ou link do Google Maps) e o
 * Radar mostra as que estão a até X km da sua loja, com o desempenho na abertura. As localizações ficam só na
 * conta (`conta_localizacoes`); nenhum serviço de mapas é chamado.
 */
export class ErroLocalizacao extends Error {}

const sqlDe = (fonte: FonteDadosRaioX) => (fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null);

export interface LocalizacaoSalva {
  codigo: string;
  nome: string;
  lat: number;
  lng: number;
}

export async function localizacoesDaConta(fonte: FonteDadosRaioX, ctx: ContextoSessao | null): Promise<LocalizacaoSalva[]> {
  const sql = sqlDe(fonte);
  if (!sql || !ctx?.conta) return [];
  const rs = await sql<{ loterica_codigo: string; lat: number; lng: number; nome: string | null }[]>`
    select c.loterica_codigo, c.lat, c.lng, l.nome
    from conta_localizacoes c left join lotericas l on l.codigo_caixa = c.loterica_codigo
    where c.conta_id = ${ctx.conta.id} order by l.nome nulls last, c.loterica_codigo`;
  return rs.map((r) => ({ codigo: r.loterica_codigo, nome: r.nome ?? r.loterica_codigo, lat: Number(r.lat), lng: Number(r.lng) }));
}

export async function salvarLocalizacao(fonte: FonteDadosRaioX, ctx: ContextoSessao | null, d: Record<string, string>): Promise<string> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroLocalizacao('precisa do banco de dados (sistema completo)');
  if (!ctx?.conta) throw new ErroLocalizacao('entre numa conta primeiro');
  const codigo = normalizarCodigoLoterica(String(d.codigo ?? '').trim());
  if (!codigo) throw new ErroLocalizacao('informe o código da lotérica');
  if (d.acao === 'remover') {
    await sql`delete from conta_localizacoes where conta_id = ${ctx.conta.id} and loterica_codigo = ${codigo}`;
    return codigo;
  }
  let c;
  try {
    c = lerCoordenadas(String(d.local ?? ''));
  } catch (e) {
    throw new ErroLocalizacao((e as Error).message);
  }
  await sql`
    insert into conta_localizacoes (conta_id, loterica_codigo, lat, lng) values (${ctx.conta.id}, ${codigo}, ${c.lat}, ${c.lng})
    on conflict (conta_id, loterica_codigo) do update set lat = excluded.lat, lng = excluded.lng, atualizado_em = now()`;
  return codigo;
}

/** As lotéricas a até `raioKm` da loja `origem`, com participações, atraso mediano e % na pág. 1 da UF no período. */
export async function concorrentesNoRaio(fonte: FonteDadosRaioX, ctx: ContextoSessao | null, o: { origem: string; raioKm: number; semanas: number }) {
  const salvas = await localizacoesDaConta(fonte, ctx);
  const origem = salvas.find((s) => s.codigo === o.origem) ?? null;
  if (!origem) return { origem: null, salvas, linhas: [] as (LocalizacaoSalva & { distanciaKm: number; metricas: LotericaNoLocal | null })[] };
  const perto = noRaio(origem, salvas, o.raioKm);
  const agora = fonte.agora();
  const de = new Date(agora.getTime() - o.semanas * 7 * 86_400_000);
  const [lotericas, participacoes] = await Promise.all([fonte.lotericas(), fonte.participacoes()]);
  const daOrigem = lotericas.find((l) => l.codigoCaixa === origem.codigo);
  const porCodigo = new Map<string, LotericaNoLocal>();
  if (daOrigem) {
    for (const local of concorrenciaPorLocal(lotericas, participacoes, { nivel: 'cidade', uf: daOrigem.uf, de, ate: agora })) for (const r of local.ranking) porCodigo.set(r.loterica.codigoCaixa, r);
  }
  return { origem, salvas, linhas: perto.map((p) => ({ ...p, metricas: porCodigo.get(p.codigo) ?? null })) };
}
