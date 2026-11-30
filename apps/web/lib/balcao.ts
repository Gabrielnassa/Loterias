import { bolaoBalcaoNoSite, formatarCodigoBolao, tarifaPorCota, validarBolaoBalcao, type ModalidadeSlug } from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';
import { NOME_MODALIDADE } from './formato';

/**
 * Bolões de balcão da loja (Bolão CAIXA registrado no terminal, fora do Marketplace) que o site mostra para
 * RESERVA pelo WhatsApp. Só com banco. Regras em core/site/balcao.ts.
 */
export interface BolaoBalcao {
  id: number;
  modalidade: ModalidadeSlug;
  nomeModalidade: string;
  concurso: number;
  jogos: number;
  numeros: number;
  formato: string;
  cotasTotal: number;
  disponiveis: number;
  /** Sem tarifa e com tarifa (o que o cliente paga). */
  valorCotaBase: number;
  valorCota: number;
  sorteioEm: Date;
  ativo: boolean;
  noSite: boolean;
}

const sqlDe = (fonte: FonteDadosRaioX) => (fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null);

export async function boloesBalcao(fonte: FonteDadosRaioX, codigo: string, o: { soNoSite?: boolean } = {}): Promise<BolaoBalcao[]> {
  const sql = sqlDe(fonte);
  if (!sql) return [];
  const agora = fonte.agora();
  const rs = await sql<{ id: number; slug: ModalidadeSlug; concurso: number; jogos: number; numeros: number; cotas_total: number; cotas_disponiveis: number; valor_cota: string; sorteio_em: Date | string; ativo: boolean }[]>`
    select b.id, m.slug, b.concurso, b.jogos, b.numeros, b.cotas_total, b.cotas_disponiveis, b.valor_cota, b.sorteio_em, b.ativo
    from boloes_balcao b join lotericas l on l.id = b.loterica_id join modalidades m on m.id = b.modalidade_id
    where l.codigo_caixa = ${codigo} and b.sorteio_em > ${new Date(agora.getTime() - 2 * 86_400_000).toISOString()}::timestamptz
    order by b.sorteio_em, b.id`;
  return rs
    .map((r) => {
      const base = Number(r.valor_cota);
      const sorteioEm = new Date(r.sorteio_em);
      return {
        id: Number(r.id),
        modalidade: r.slug,
        nomeModalidade: NOME_MODALIDADE[r.slug] ?? r.slug,
        concurso: r.concurso,
        jogos: r.jogos,
        numeros: r.numeros,
        formato: formatarCodigoBolao({ jogos: r.jogos, dezenas: r.numeros, cotas: r.cotas_total }),
        cotasTotal: r.cotas_total,
        disponiveis: r.cotas_disponiveis,
        valorCotaBase: base,
        valorCota: Math.round((base + tarifaPorCota(base)) * 100) / 100,
        sorteioEm,
        ativo: r.ativo,
        noSite: bolaoBalcaoNoSite({ ativo: r.ativo, disponiveis: r.cotas_disponiveis, sorteioEm }, agora),
      };
    })
    .filter((b) => !o.soNoSite || b.noSite);
}

export class ErroBalcao extends Error {}

/** Cria (validado pelas regras do Bolão CAIXA e pela declaração de registro no terminal). */
export async function criarBolaoBalcao(fonte: FonteDadosRaioX, codigo: string, d: Record<string, string>): Promise<void> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroBalcao('bolões de balcão precisam do banco (DATABASE_URL)');
  const e = {
    modalidade: d.modalidade as ModalidadeSlug,
    concurso: Number(d.concurso),
    jogos: Number(d.jogos),
    numeros: Number(d.numeros),
    cotas: Number(d.cotas),
    disponiveis: Number(d.disponiveis ?? d.cotas),
    sorteioEm: new Date(d.sorteioEm?.length === 16 ? `${d.sorteioEm}:00-03:00` : (d.sorteioEm ?? '')),
    registradoNoTerminal: d.registradoNoTerminal === 'on' || d.registradoNoTerminal === 'true',
  };
  const v = validarBolaoBalcao(e, fonte.agora());
  if (!v.ok) throw new ErroBalcao(v.problemas.join('; '));
  const [l] = await sql<{ id: string }[]>`select id::text from lotericas where codigo_caixa = ${codigo}`;
  if (!l) throw new ErroBalcao(`lotérica ${codigo} ainda não está no banco`);
  await sql`
    insert into boloes_balcao (loterica_id, modalidade_id, concurso, jogos, numeros, cotas_total, cotas_disponiveis, valor_cota, sorteio_em, registrado_no_terminal)
    select ${l.id}::bigint, m.id, ${e.concurso}, ${e.jogos}, ${e.numeros}, ${e.cotas}, ${e.disponiveis}, ${v.simulacao.valorCota}, ${e.sorteioEm.toISOString()}::timestamptz, true
    from modalidades m where m.slug = ${e.modalidade}`;
}

export async function atualizarBolaoBalcao(fonte: FonteDadosRaioX, codigo: string, id: number, d: { disponiveis?: number; ativo?: boolean }): Promise<void> {
  const sql = sqlDe(fonte);
  if (!sql) throw new ErroBalcao('bolões de balcão precisam do banco (DATABASE_URL)');
  const r = await sql`
    update boloes_balcao b set
      cotas_disponiveis = coalesce(${d.disponiveis ?? null}::int, b.cotas_disponiveis),
      ativo = coalesce(${d.ativo ?? null}::boolean, b.ativo),
      atualizado_em = now()
    from lotericas l
    where b.id = ${id} and l.id = b.loterica_id and l.codigo_caixa = ${codigo}
      and coalesce(${d.disponiveis ?? null}::int, b.cotas_disponiveis) between 0 and b.cotas_total`;
  if (!r.count) throw new ErroBalcao('bolão não encontrado ou cotas fora do total');
}
