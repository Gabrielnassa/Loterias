import {
  franquiaUsada,
  janelaFranquia,
  backtestPrevisao,
  diaSP,
  proximaVirada,
  fichaLoterica,
  listasEliteTop,
  preverPorParecidos,
  resumirConcurso,
  noDiaSP,
  panoramaNacional,
  resumoFilasMercado,
  retratoMercado,
  serieMercado,
  somarDias,
  topLotericas,
  type BolaoHistorico,
  type BolaoParaElite,
  type BolaoMercado,
  type CriterioTop,
  type FiltroRegiao,
  type LotericaRef,
  type ModalidadeSlug,
  type ResumoConcurso,
  vitrineAgora,
  BOLOES_POR_PAGINA,
  type BolaoAberto,
  type FiltroVitrine,
  concorrenciaPorLocal,
  avaliarZerar,
  premioEfetivo,
  type OrigemPremio,
  lerLimitesZerar,
  acertoDoAlertaZerar,
  serieZerar,
  type AcertoZerar,
  horarioDeVenda,
  tamanhoQueVende,
  type ConcursoFechado,
  boloesPorUf,
  dezenasMaisMarcadas,
  disponiveisEm,
  formatosMaisUsados,
  evolucaoMensal,
  rankingNoConcurso,
  evolucaoDaPrevisao,
  previsaoPorMinuto,
  sobrasDiaADia,
  calendarioFinanceiro,
  compararComAnterior,
  type PontoPrevisao,
  type Previsao,
} from '@radar/core';
import { concursosAVendaSimulados, historicoDeBoloesSimulado, megaDaViradaSimulada, vitrineSimulada } from '@radar/core/simulacao';
import type { Sql } from '@radar/db';
import { acertoZerarDoBanco } from '@radar/db/acerto-zerar';
import type { FonteDadosRaioX } from './dados';
import type { FonteSimuladaRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';

/**
 * Mercado (Fase 4): Monitoramento MKP, Filas, Estatísticas e Mega da Virada. A FonteMercado entrega
 * os bolões de cada concurso com a história de cotas (simulação ou snapshots_bolao do banco) e as
 * regras do core calculam tudo. Números de terceiros são ESTIMATIVAS (a interface avisa).
 */
export interface ConcursoMercado {
  /** `${modalidade}-${numero}` (o mesmo id das aberturas). */
  chave: string;
  modalidade: ModalidadeSlug;
  concurso: number;
  abreEm: Date;
  fechaEm: Date | null;
  sorteioEm: Date | null;
  especial: boolean;
  premioEstimado: number | null;
  /** caixa = estimado oficial; informado = digitado no sistema enquanto o oficial não sai. */
  premioOrigem?: OrigemPremio | null;
  /** O oficial chegou depois de um valor informado à mão (a tela marca "atualizado pela CAIXA"). */
  premioAtualizado?: boolean;
}

export interface FonteMercado {
  readonly tipo: 'simulada' | 'postgres';
  agora(): Date;
  /** Concursos à venda em `em` (um por modalidade; o especial fica de fora). */
  concursosAVenda(em: Date): Promise<ConcursoMercado[]>;
  concurso(chave: string): Promise<ConcursoMercado | null>;
  /** Bolões do concurso com a história de cotas até `ate`. */
  boloes(chave: string, ate: Date): Promise<BolaoMercado[]>;
  /** Bolões que entraram em [de, ate] (todas as lotéricas, ou só a de `codigo`), para estatísticas. */
  historico(de: Date, ate: Date, codigo?: string): Promise<BolaoHistorico[]>;
  /** O concurso especial (Mega da Virada) mais recente, se houver. */
  megaDaVirada(em: Date): Promise<ConcursoMercado | null>;
  /** Concursos normais da modalidade que fecharam antes de `antesDe` (mais recentes primeiro). */
  concursosAnteriores(modalidade: ModalidadeSlug, antesDe: Date, limite: number): Promise<ConcursoMercado[]>;
}

const CACHE_MS = 30_000;
function cacheado<T>(mapa: Map<string, { em: number; v: Promise<T> }>, chave: string, f: () => Promise<T>, ms = CACHE_MS): Promise<T> {
  const c = mapa.get(chave);
  if (c && Date.now() - c.em < ms) return c.v;
  const v = f();
  mapa.set(chave, { em: Date.now(), v });
  v.catch(() => mapa.delete(chave));
  return v;
}

class MercadoSimulado implements FonteMercado {
  readonly tipo = 'simulada' as const;
  private cache = new Map<string, { em: number; v: Promise<unknown> }>();
  constructor(private readonly f: FonteSimuladaRaioX) {}
  agora() {
    return this.f.agora();
  }
  private virada(em: Date) {
    const h = this.f.historico();
    return cacheado(this.cache as Map<string, { em: number; v: Promise<ReturnType<typeof megaDaViradaSimulada>> }>, `virada|${proximaVirada(em).ano}`, async () => megaDaViradaSimulada(h, em), 3_600_000);
  }
  async concursosAVenda(em: Date): Promise<ConcursoMercado[]> {
    return concursosAVendaSimulados(this.f.historico(), em).map((c) => ({ chave: c.id, modalidade: c.modalidade, concurso: c.concurso, abreEm: c.abreEm, fechaEm: c.fechaEm, sorteioEm: null, especial: false, premioEstimado: null }));
  }
  async concurso(chave: string): Promise<ConcursoMercado | null> {
    const h = this.f.historico();
    if (chave.startsWith('virada-')) {
      const v = await this.virada(this.agora());
      return v.id === chave ? paraConcurso(v) : null;
    }
    const p = h.planos.find((x) => x.id === chave);
    return p ? { chave: p.id, modalidade: p.modalidade, concurso: p.concurso, abreEm: p.t0, fechaEm: h.fechaEm(p.id), sorteioEm: null, especial: false, premioEstimado: null } : null;
  }
  async boloes(chave: string, ate: Date): Promise<BolaoMercado[]> {
    if (chave.startsWith('virada-')) return vitrineSimulada((await this.virada(ate)).sim, ate);
    const sim = this.f.historico().verdade(chave);
    return sim ? vitrineSimulada(sim, ate) : [];
  }
  async historico(de: Date, ate: Date, codigo?: string): Promise<BolaoHistorico[]> {
    const todos = await cacheado(this.cache as Map<string, { em: number; v: Promise<BolaoHistorico[]> }>, `hist|${Math.floor(ate.getTime() / 300_000)}`, async () => historicoDeBoloesSimulado(this.f.historico(), ate), 300_000);
    return todos.filter((b) => b.entrouEm.getTime() >= de.getTime() && b.entrouEm.getTime() <= ate.getTime() && (!codigo || b.loterica.codigoCaixa === codigo));
  }
  async megaDaVirada(em: Date): Promise<ConcursoMercado | null> {
    return paraConcurso(await this.virada(em));
  }
  async concursosAnteriores(modalidade: ModalidadeSlug, antesDe: Date, limite: number): Promise<ConcursoMercado[]> {
    const h = this.f.historico();
    return h.planos
      .filter((p) => p.modalidade === modalidade && h.fechaEm(p.id)!.getTime() <= antesDe.getTime())
      .sort((a, b) => b.t0.getTime() - a.t0.getTime())
      .slice(0, limite)
      .map((p) => ({ chave: p.id, modalidade: p.modalidade, concurso: p.concurso, abreEm: p.t0, fechaEm: h.fechaEm(p.id), sorteioEm: null, especial: false, premioEstimado: null }));
  }
}

function paraConcurso(v: ReturnType<typeof megaDaViradaSimulada>): ConcursoMercado {
  return { chave: v.id, modalidade: v.modalidade, concurso: v.concurso, abreEm: v.abreEm, fechaEm: v.fechaEm, sorteioEm: v.sorteioEm ?? null, especial: true, premioEstimado: v.premioEstimado ?? null };
}

const d = (v: Date | string | null): Date | null => (v === null ? null : v instanceof Date ? v : new Date(v));

class MercadoPostgres implements FonteMercado {
  readonly tipo = 'postgres' as const;
  private cache = new Map<string, { em: number; v: Promise<unknown> }>();
  constructor(
    private readonly sql: Sql,
    private readonly relogio: () => Date,
  ) {}
  agora() {
    return this.relogio();
  }
  private linhaConcurso(r: { slug: string; numero: number; abre_em: Date | string | null; fecha_em: Date | string | null; sorteio_em: Date | string | null; especial: boolean; premio_estimado: string | null; premio_informado?: string | null }): ConcursoMercado {
    return {
      chave: `${r.slug}-${r.numero}`,
      modalidade: r.slug as ModalidadeSlug,
      concurso: r.numero,
      abreEm: d(r.abre_em) ?? new Date(0),
      fechaEm: d(r.fecha_em),
      sorteioEm: d(r.sorteio_em),
      especial: r.especial,
      // o oficial vence; sem ele, o informado à mão (prompt v2: editável até sair o rateio oficial)
      ...(() => {
        const p = premioEfetivo(r.premio_estimado === null ? null : Number(r.premio_estimado), r.premio_informado == null ? null : Number(r.premio_informado));
        return { premioEstimado: p.valor, premioOrigem: p.origem, premioAtualizado: p.atualizado };
      })(),
    };
  }
  async concursosAVenda(em: Date): Promise<ConcursoMercado[]> {
    const linhas = await this.sql<Parameters<MercadoPostgres['linhaConcurso']>[0][]>`
      select distinct on (m.slug) m.slug, c.numero, c.abre_em, c.fecha_em, c.sorteio_em, c.especial, c.premio_estimado, c.premio_informado
      from concursos c join modalidades m on m.id = c.modalidade_id
      where not c.especial and c.abre_em <= ${em.toISOString()}::timestamptz
        and coalesce(c.fecha_em, c.encerrado_em, ${em.toISOString()}::timestamptz + interval '1 day') > ${em.toISOString()}::timestamptz - interval '3 hours'
        and exists (select 1 from boloes b where b.concurso_id = c.id)
      order by m.slug, c.abre_em desc`;
    return linhas.map((r) => this.linhaConcurso(r));
  }
  async concurso(chave: string): Promise<ConcursoMercado | null> {
    const m = /^(.+)-(\d+)$/.exec(chave);
    if (!m) return null;
    const [r] = await this.sql<Parameters<MercadoPostgres['linhaConcurso']>[0][]>`
      select m.slug, c.numero, c.abre_em, c.fecha_em, c.sorteio_em, c.especial, c.premio_estimado, c.premio_informado
      from concursos c join modalidades m on m.id = c.modalidade_id where m.slug = ${m[1]!} and c.numero = ${Number(m[2])}`;
    return r ? this.linhaConcurso(r) : null;
  }
  async boloes(chave: string, ate: Date): Promise<BolaoMercado[]> {
    return cacheado(this.cache as Map<string, { em: number; v: Promise<BolaoMercado[]> }>, `b|${chave}|${Math.floor(ate.getTime() / 30_000)}`, async () => {
      const m = /^(.+)-(\d+)$/.exec(chave);
      if (!m) return [];
      const ateIso = ate.toISOString();
      const bs = await this.sql<{
        id: string; codigo_caixa: string; nome: string; cidade: string; uf: string; bairro: string | null; slug: string; numero: number;
        jogos: number; dezenas: number; cotas_total: number; valor_cota: string; fila: number; first_seen_at: Date | string; cotas_disponiveis: number; esgotou_em: Date | string | null;
      }[]>`
        select b.id::text, l.codigo_caixa, l.nome, l.cidade, l.uf, l.bairro, m.slug, c.numero, b.jogos, b.dezenas, b.cotas_total, b.valor_cota, b.fila,
               b.first_seen_at, b.cotas_disponiveis, b.esgotou_em
        from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
        where m.slug = ${m[1]!} and c.numero = ${Number(m[2])} and b.first_seen_at <= ${ateIso}::timestamptz`;
      if (!bs.length) return [];
      const snaps = await this.sql<{ bolao_id: string; coletado_em: Date | string; cotas_disponiveis: number; presente: boolean }[]>`
        select s.bolao_id::text, s.coletado_em, s.cotas_disponiveis, s.presente from snapshots_bolao s
        where s.bolao_id = any(${bs.map((b) => b.id)}::bigint[]) and s.coletado_em <= ${ateIso}::timestamptz
        order by s.bolao_id, s.coletado_em`;
      type Snap = (typeof snaps)[number];
      const porBolao = new Map<string, Snap[]>();
      for (const s of snaps) {
        const l = porBolao.get(s.bolao_id);
        if (l) l.push(s);
        else porBolao.set(s.bolao_id, [s]);
      }
      return bs.map((b): BolaoMercado => {
        const ss = porBolao.get(b.id) ?? [];
        const entrou = d(b.first_seen_at)!.getTime();
        const primeira = ss.find((s) => s.presente);
        let atual = primeira?.cotas_disponiveis ?? b.cotas_disponiveis;
        const mudancas: [number, number][] = [];
        let saiuEm: number | null = null;
        for (const s of ss) {
          const t = d(s.coletado_em)!.getTime();
          if (t <= entrou) continue;
          if (!s.presente) {
            saiuEm ??= t;
            continue;
          }
          if (s.cotas_disponiveis !== atual) mudancas.push([t, (atual = s.cotas_disponiveis)]);
        }
        const esg = d(b.esgotou_em);
        if (esg && esg.getTime() <= ate.getTime()) saiuEm = Math.min(saiuEm ?? Infinity, esg.getTime());
        return {
          id: b.id,
          loterica: { codigoCaixa: b.codigo_caixa, nome: b.nome, cidade: b.cidade, uf: b.uf, ...(b.bairro ? { bairro: b.bairro } : {}) },
          modalidade: b.slug as ModalidadeSlug,
          concurso: b.numero,
          jogos: b.jogos,
          dezenas: b.dezenas,
          cotasTotal: b.cotas_total,
          valorCotaBase: Number(b.valor_cota),
          fila: b.fila,
          entrouEm: entrou,
          disponiveisNaEntrada: primeira?.cotas_disponiveis ?? b.cotas_disponiveis,
          mudancas,
          saiuEm,
        };
      });
    });
  }
  async historico(de: Date, ate: Date, codigo?: string): Promise<BolaoHistorico[]> {
    return cacheado(this.cache as Map<string, { em: number; v: Promise<BolaoHistorico[]> }>, `h|${diaSP(de)}|${Math.floor(ate.getTime() / 300_000)}|${codigo ?? ''}`, async () => {
      const rs = await this.sql<{
        id: string; codigo_caixa: string; nome: string; cidade: string; uf: string; bairro: string | null; slug: string; numero: number; jogos: number; dezenas: number;
        cotas_total: number; valor_cota: string; first_seen_at: Date | string; esgotou_em: Date | string | null; disponiveis: number; encerrado: boolean;
      }[]>`
        select b.id::text, l.codigo_caixa, l.nome, l.cidade, l.uf, l.bairro, m.slug, c.numero, b.jogos, b.dezenas, b.cotas_total, b.valor_cota, b.first_seen_at, b.esgotou_em,
               coalesce(b.sobra_final, b.cotas_disponiveis) as disponiveis, (b.status = 'encerrado' or c.encerrado_em is not null) as encerrado
        from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
        where b.first_seen_at >= ${de.toISOString()}::timestamptz and b.first_seen_at <= ${ate.toISOString()}::timestamptz and not b.estornado
          and (${codigo ?? null}::text is null or l.codigo_caixa = ${codigo ?? null})`;
      return rs.map((b) => ({
        id: b.id,
        loterica: { codigoCaixa: b.codigo_caixa, nome: b.nome, cidade: b.cidade, uf: b.uf, ...(b.bairro ? { bairro: b.bairro } : {}) },
        modalidade: b.slug as ModalidadeSlug,
        concurso: b.numero,
        jogos: b.jogos,
        dezenas: b.dezenas,
        cotasTotal: b.cotas_total,
        valorCotaBase: Number(b.valor_cota),
        entrouEm: d(b.first_seen_at)!,
        esgotouEm: d(b.esgotou_em),
        disponiveis: b.disponiveis,
        encerrado: b.encerrado,
      }));
    }, 300_000);
  }
  async megaDaVirada(em: Date): Promise<ConcursoMercado | null> {
    const [r] = await this.sql<Parameters<MercadoPostgres['linhaConcurso']>[0][]>`
      select m.slug, c.numero, c.abre_em, c.fecha_em, c.sorteio_em, c.especial, c.premio_estimado, c.premio_informado
      from concursos c join modalidades m on m.id = c.modalidade_id
      where c.especial and m.slug = 'mega-sena' and coalesce(c.sorteio_em, c.fecha_em, ${em.toISOString()}::timestamptz) > ${em.toISOString()}::timestamptz - interval '7 days'
      order by c.numero desc limit 1`;
    return r ? this.linhaConcurso(r) : null;
  }
  async concursosAnteriores(modalidade: ModalidadeSlug, antesDe: Date, limite: number): Promise<ConcursoMercado[]> {
    const rs = await this.sql<Parameters<MercadoPostgres['linhaConcurso']>[0][]>`
      select m.slug, c.numero, c.abre_em, c.fecha_em, c.sorteio_em, c.especial, c.premio_estimado, c.premio_informado
      from concursos c join modalidades m on m.id = c.modalidade_id
      where m.slug = ${modalidade} and not c.especial and c.abre_em is not null and c.fecha_em <= ${antesDe.toISOString()}::timestamptz
      order by c.abre_em desc limit ${limite}`;
    return rs.map((r) => this.linhaConcurso(r));
  }
}

const GLOBAL = globalThis as unknown as { __radarMercado?: WeakMap<object, FonteMercado> };

/** Fonte do Mercado para a fonte da web (mesma simulação ou mesmo banco). */
export function fonteMercado(fonte: FonteDadosRaioX): FonteMercado {
  GLOBAL.__radarMercado ??= new WeakMap();
  let m = GLOBAL.__radarMercado.get(fonte);
  if (!m) {
    m = fonte.tipo === 'postgres' ? new MercadoPostgres((fonte as FontePostgresRaioX).sql, () => fonte.agora()) : new MercadoSimulado(fonte as FonteSimuladaRaioX);
    GLOBAL.__radarMercado.set(fonte, m);
  }
  return m;
}

// ---------------------------------------------------------------------------------------------
// Casos de uso

/** "2026-11-21T20:00" (horário de São Paulo, do campo datetime-local) -> Date. */
export function lerInstante(v: string | null | undefined): Date | null {
  const m = v ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v) : null;
  return m ? noDiaSP(`${m[1]}-${m[2]}-${m[3]}`, Number(m[4]), Number(m[5])) : null;
}

export function lerFiltro(sp: { uf?: string | null; cidade?: string | null }): FiltroRegiao {
  return { ...(sp.uf ? { uf: sp.uf } : {}), ...(sp.cidade ? { cidade: sp.cidade } : {}) };
}

export type Aba = 'minuto' | 'hora' | 'paginas' | 'valor';
export const lerAba = (v: string | null | undefined): Aba => (v === 'hora' || v === 'paginas' || v === 'valor' ? v : 'minuto');

/** Monitoramento MKP: um cartão por concurso à venda em `em` (agora ou o "Retrato"). */
// o concurso anterior resumido na mesma altura da janela: 10 min de cache (a altura muda devagar)
const ANTERIOR = new Map<string, { em: number; v: { numero: number; estado: ResumoConcurso['estado'] } | null }>();

/** O concurso à venda x o anterior da mesma loteria na mesma fração da janela (na região do filtro). */
async function comparacaoComAnterior(fonte: FonteDadosRaioX, c: ConcursoMercado, boloes: readonly BolaoMercado[], em: Date, filtro?: FiltroRegiao) {
  if (!c.fechaEm) return null;
  const m = fonteMercado(fonte);
  const fracao = Math.round(((em.getTime() - c.abreEm.getTime()) / (c.fechaEm.getTime() - c.abreEm.getTime())) * 100) / 100;
  if (fracao <= 0 || fracao >= 1) return null;
  const naRegiao = (bs: readonly BolaoMercado[]) => (filtro?.uf ? bs.filter((b) => b.loterica.uf === filtro.uf) : bs);
  const chave = `${fonte.tipo}|${c.chave}|${fracao}|${filtro?.uf ?? ''}`;
  let ant = ANTERIOR.get(chave);
  if (!ant || Date.now() - ant.em > 10 * 60_000) {
    const a = (await m.concursosAnteriores(c.modalidade, c.abreEm, 1))[0];
    let v: { numero: number; estado: ResumoConcurso['estado'] } | null = null;
    if (a?.fechaEm) {
      const bs = await m.boloes(a.chave, a.fechaEm);
      v = { numero: a.concurso, estado: resumirConcurso({ chave: a.chave, abreEm: a.abreEm.getTime(), fechaEm: a.fechaEm.getTime(), boloes: naRegiao(bs) }, fracao).estado };
    }
    ant = { em: Date.now(), v };
    if (ANTERIOR.size > 200) ANTERIOR.clear();
    ANTERIOR.set(chave, ant);
  }
  if (!ant.v) return null;
  const atual = resumirConcurso({ chave: c.chave, abreEm: c.abreEm.getTime(), fechaEm: c.fechaEm.getTime(), boloes: naRegiao(boloes) }, fracao, { agora: em.getTime() }).estado;
  return compararComAnterior(atual, ant.v.estado, ant.v.numero);
}

export async function monitoramento(fonte: FonteDadosRaioX, o: { em?: Date | null; filtro?: FiltroRegiao } = {}) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const em = o.em && o.em.getTime() < agora.getTime() ? o.em : agora;
  const concursos = await m.concursosAVenda(em);
  const cartoes = await Promise.all(
    concursos.map(async (c) => {
      const boloes = await m.boloes(c.chave, em);
      // concurso que já fechou: mostra o último retrato antes do fechamento
      const encerrado = c.fechaEm !== null && c.fechaEm.getTime() <= em.getTime();
      const instante = encerrado ? c.fechaEm!.getTime() - 1 : em.getTime();
      const comparacao = encerrado ? null : await comparacaoComAnterior(fonte, c, boloes, em, o.filtro).catch(() => null);
      return {
        concurso: c,
        encerrado,
        retrato: retratoMercado(boloes, instante, { ...(o.filtro ? { filtro: o.filtro } : {}), fechaEm: c.fechaEm }),
        ufs: [...new Set(boloes.map((b) => b.loterica.uf))].sort(),
        comparacao,
      };
    }),
  );
  return { em, retrato: em.getTime() !== agora.getTime(), cartoes, ufs: [...new Set(cartoes.flatMap((c) => c.ufs))].sort() };
}

/** Abas do Monitoramento para um concurso: minuto a minuto (última hora), hora a hora, páginas, R$. */
export async function abasDoConcurso(fonte: FonteDadosRaioX, chave: string, o: { em: Date; aba: Aba; filtro?: FiltroRegiao }) {
  const m = fonteMercado(fonte);
  const c = await m.concurso(chave);
  if (!c) return null;
  const boloes = await m.boloes(chave, o.em);
  const filtro = o.filtro ? { filtro: o.filtro } : {};
  const fim = Math.min(o.em.getTime(), (c.fechaEm ?? o.em).getTime() + 60_000);
  const minuto = Math.floor(fim / 60_000) * 60_000 + 60_000;
  const porMinuto = serieMercado(boloes, { de: Math.max(c.abreEm.getTime() - 60_000, minuto - 60 * 60_000), ate: minuto, passoMs: 60_000, fechaEm: c.fechaEm, ...filtro });
  const hora0 = Math.floor(c.abreEm.getTime() / 3_600_000) * 3_600_000;
  const porHora = serieMercado(boloes, { de: hora0, ate: Math.floor(fim / 3_600_000) * 3_600_000 + 3_600_000, passoMs: 3_600_000, fechaEm: c.fechaEm, ...filtro });
  const filas = resumoFilasMercado(boloes, o.em, { fechaEm: c.fechaEm, maiores: 10, ...filtro });
  return { concurso: c, porMinuto, porHora, filas };
}

/** Filas MKP por concurso e região. */
export async function filasDoConcurso(fonte: FonteDadosRaioX, chave: string, o: { em?: Date | null; filtro?: FiltroRegiao } = {}) {
  const m = fonteMercado(fonte);
  const c = await m.concurso(chave);
  if (!c) return null;
  const em = o.em ?? m.agora();
  const boloes = await m.boloes(chave, em);
  const cidades: Record<string, string[]> = {};
  for (const b of boloes) (cidades[b.loterica.uf] ??= []).includes(b.loterica.cidade) || cidades[b.loterica.uf]!.push(b.loterica.cidade);
  for (const k of Object.keys(cidades)) cidades[k]!.sort((a, b) => a.localeCompare(b));
  return { concurso: c, resumo: resumoFilasMercado(boloes, em, { fechaEm: c.fechaEm, ...(o.filtro ? { filtro: o.filtro } : {}) }), ufs: Object.keys(cidades).sort(), cidades };
}

/** Estatísticas › Loterias: panorama nacional no último retrato. */
export async function panoramaLoterias(fonte: FonteDadosRaioX, o: { filtro?: FiltroRegiao } = {}) {
  const m = fonteMercado(fonte);
  const em = m.agora();
  const concursos = await m.concursosAVenda(em);
  const itens = await Promise.all(
    concursos.map(async (c) => {
      const boloes = await m.boloes(c.chave, em);
      const filtro = o.filtro ? { filtro: o.filtro } : {};
      const retrato = retratoMercado(boloes, em, { fechaEm: c.fechaEm, ...filtro });
      const daRegiao = boloes.filter((b) => !o.filtro?.uf || b.loterica.uf === o.filtro.uf);
      const lot = [...new Set(daRegiao.map((b) => b.loterica.codigoCaixa))];
      const fecha = c.fechaEm ? c.fechaEm.getTime() : Number.POSITIVE_INFINITY;
      const agoraLot = em.getTime() < fecha ? [...new Set(daRegiao.filter((b) => (disponiveisEm(b, em.getTime()) ?? 0) > 0).map((b) => b.loterica.codigoCaixa))] : [];
      return { modalidade: c.modalidade, concurso: c.concurso, retrato, lotericasCodigos: lot, lotericasAgora: agoraLot, premioEstimado: c.premioEstimado ?? null, premioOrigem: c.premioOrigem ?? null, premioAtualizado: c.premioAtualizado ?? false, fechaEm: c.fechaEm };
    }),
  );
  return { em, linhas: panoramaNacional(itens) };
}

function periodo(agora: Date, dias: number) {
  const ate = diaSP(agora);
  const de = somarDias(ate, -(dias - 1));
  return { de, ate, inicio: noDiaSP(de, 0, 0) };
}

/** Estatísticas › Lotéricas: Top 10 do período. */
export async function topDoPeriodo(fonte: FonteDadosRaioX, o: { dias?: number; criterio?: CriterioTop; filtro?: FiltroRegiao } = {}) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const p = periodo(agora, o.dias ?? 30);
  const todos = await m.historico(p.inicio, agora);
  const filtro = o.filtro?.uf || o.filtro?.cidade ? { filtro: { ...(o.filtro.uf ? { uf: o.filtro.uf } : {}), ...(o.filtro.cidade ? { cidade: o.filtro.cidade } : {}) } } : {};
  return { de: p.de, ate: p.ate, criterio: o.criterio ?? 'valor', linhas: topLotericas(todos, { de: p.de, ate: p.ate, criterio: o.criterio ?? 'valor', ...filtro }) };
}

/** Ficha completa da lotérica (Estatísticas › Lotéricas). */
export async function fichaDaLoterica(fonte: FonteDadosRaioX, codigo: string, o: { dias?: number } = {}) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const p = periodo(agora, o.dias ?? 30);
  const todos = await m.historico(p.inicio, agora);
  const ficha = fichaLoterica(codigo, todos, { agora, de: p.de, ate: p.ate });
  if (!ficha) return null;
  // evolução dos últimos 6 meses (só os bolões desta lotérica) e colocação nos concursos especiais
  const seisMeses = noDiaSP(somarDias(diaSP(agora), -190), 0, 0);
  const evolucao = evolucaoMensal(await m.historico(seisMeses, agora, codigo), agora, 6);
  const especiais: { concurso: ConcursoMercado; ranking: NonNullable<ReturnType<typeof rankingNoConcurso>> }[] = [];
  const lista: ConcursoMercado[] = [];
  const virada = await m.megaDaVirada(agora).catch(() => null);
  if (virada) lista.push(virada);
  if (fonte.tipo === 'postgres') {
    const sql = (fonte as FontePostgresRaioX).sql;
    const rs = await sql<{ slug: ModalidadeSlug; numero: number; abre_em: Date | string; fecha_em: Date | string | null; sorteio_em: Date | string | null }[]>`
      select m.slug, c.numero, c.abre_em, c.fecha_em, c.sorteio_em from concursos c join modalidades m on m.id = c.modalidade_id
      where c.especial and c.abre_em > ${new Date(agora.getTime() - 800 * 86_400_000).toISOString()}::timestamptz order by c.abre_em desc limit 6`.catch(() => []);
    for (const r of rs) {
      const chave = `${r.slug}-${r.numero}`;
      if (!lista.some((x) => x.chave === chave)) lista.push({ chave, modalidade: r.slug, concurso: r.numero, abreEm: new Date(r.abre_em), fechaEm: r.fecha_em ? new Date(r.fecha_em) : null, sorteioEm: r.sorteio_em ? new Date(r.sorteio_em) : null, especial: true, premioEstimado: null });
    }
  }
  for (const c of lista) {
    const ate = c.fechaEm && c.fechaEm.getTime() < agora.getTime() ? new Date(c.fechaEm.getTime() - 1) : agora;
    const boloes = await m.boloes(c.chave, ate).catch(() => []);
    const ranking = rankingNoConcurso(boloes.filter((b) => b.entrouEm <= ate.getTime()), codigo);
    if (ranking) especiais.push({ concurso: c, ranking });
  }
  // sobras dia a dia no período (bolões encerrados da loja), no calendário seg..dom
  const sobras = sobrasDiaADia(todos.filter((b) => b.loterica.codigoCaixa === ficha.loterica.codigoCaixa), p.de, p.ate);
  const calendarioSobras = calendarioFinanceiro(sobras.map((d) => ({ dia: d.dia, lucro: d.sobra, cotasVendidas: 0 })), p.de, p.ate);
  return { ...ficha, evolucao, especiais, sobras, calendarioSobras };
}

/** Mega da Virada: retrato, filas e evolução do concurso especial. */
export async function painelMegaDaVirada(fonte: FonteDadosRaioX, o: { filtro?: FiltroRegiao } = {}) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const c = await m.megaDaVirada(agora);
  if (!c) return null;
  const boloes = await m.boloes(c.chave, agora);
  const filtro = o.filtro ? { filtro: o.filtro } : {};
  const dia0 = noDiaSP(diaSP(c.abreEm), 0, 0).getTime();
  const porDia = serieMercado(boloes, { de: dia0, ate: noDiaSP(somarDias(diaSP(agora), 1), 0, 0).getTime(), passoMs: 86_400_000, fechaEm: c.fechaEm, ...filtro });
  const t = Math.min(agora.getTime(), c.fechaEm ? c.fechaEm.getTime() - 1 : Infinity);
  const paraFormato = boloes.filter((b) => b.entrouEm <= t).map((b) => ({ loterica: b.loterica, jogos: b.jogos, dezenas: b.dezenas, cotasTotal: b.cotasTotal, valorCotaBase: b.valorCotaBase, disponiveis: disponiveisEm(b, t) ?? b.disponiveisNaEntrada }));
  // dezenas mais marcadas: só com o banco (jogos lidos pelo coletor); na simulação os jogos não são reais
  let dezenas: ReturnType<typeof dezenasMaisMarcadas> | null = null;
  if (fonte.tipo === 'postgres') {
    const sql = (fonte as FontePostgresRaioX).sql;
    const uf = o.filtro?.uf?.toUpperCase() ?? null;
    const rs = await sql<{ numeros: number[] }[]>`
      select bj.numeros from bolao_jogos bj join boloes b on b.id = bj.bolao_id join lotericas l on l.id = b.loterica_id
      join concursos k on k.id = b.concurso_id join modalidades m on m.id = k.modalidade_id
      where m.slug = 'mega-sena' and k.numero = ${c.concurso} and (${uf}::text is null or l.uf = ${uf})
      limit 20000`.catch(() => []);
    dezenas = dezenasMaisMarcadas(rs.map((r) => r.numeros.map(Number)), 15);
  }
  return {
    concurso: c,
    agora,
    retrato: retratoMercado(boloes, agora, { fechaEm: c.fechaEm, ...filtro }),
    filas: resumoFilasMercado(boloes, agora, { fechaEm: c.fechaEm, maiores: 15, ...filtro }),
    porDia,
    ufs: [...new Set(boloes.map((b) => b.loterica.uf))].sort(),
    formatos: formatosMaisUsados(paraFormato, { uf: o.filtro?.uf ?? null, top: 12 }),
    porUf: boloesPorUf(paraFormato),
    dezenas,
  };
}

/** Formatos mais colocados de uma loteria no Marketplace nos últimos `dias` dias (todas as lotéricas). */
export async function formatosDaModalidade(fonte: FonteDadosRaioX, modalidade: ModalidadeSlug, o: { dias?: number; uf?: string | null } = {}) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const dias = o.dias ?? 90;
  const hist = (await m.historico(new Date(agora.getTime() - dias * 86_400_000), agora)).filter((b) => b.modalidade === modalidade);
  return { dias, boloes: hist.length, formatos: formatosMaisUsados(hist, { uf: o.uf ?? null, top: 12 }) };
}

const RESUMOS = new Map<string, ResumoConcurso>();

/** Os concursos fechados anteriores da modalidade resumidos na mesma fração da janela (cache por fração). */
async function resumosParecidos(fonte: FonteDadosRaioX, c: ConcursoMercado, fracao: number): Promise<ResumoConcurso[]> {
  const m = fonteMercado(fonte);
  const anteriores = await m.concursosAnteriores(c.modalidade, c.abreEm, 40);
  const resumos: ResumoConcurso[] = [];
  for (const a of anteriores) {
    if (!a.fechaEm) continue;
    const k = `${fonte.tipo}|${a.chave}|${fracao}`;
    let r = RESUMOS.get(k);
    if (!r) {
      const boloes = await m.boloes(a.chave, a.fechaEm);
      if (!boloes.length) continue;
      r = resumirConcurso({ chave: a.chave, abreEm: a.abreEm.getTime(), fechaEm: a.fechaEm.getTime(), boloes }, fracao);
      if (RESUMOS.size > 5000) RESUMOS.clear();
      RESUMOS.set(k, r);
    }
    resumos.push(r);
  }
  return resumos;
}

// minuto a minuto: 1 min de cache por concurso (a tela se atualiza sozinha)
const POR_MINUTO = new Map<string, Promise<ReturnType<typeof previsaoPorMinuto> | null>>();

/**
 * A sobra prevista refeita em cada minuto dos últimos `minutos` (padrão 15). Os bolões do concurso vêm UMA vez
 * (com a história de cotas) e o estado de cada minuto sai deles; os parecidos usam a fração arredondada (cache).
 */
export function previsaoMinutoAMinuto(fonte: FonteDadosRaioX, c: ConcursoMercado, agora: Date, minutos = 15) {
  const fim = Math.floor(agora.getTime() / 60_000) * 60_000;
  const chave = `${fonte.tipo}|${c.chave}|${fim}`;
  const atual = POR_MINUTO.get(chave);
  if (atual) return atual;
  const v = (async () => {
    if (!c.fechaEm) return null;
    const m = fonteMercado(fonte);
    const abre = c.abreEm.getTime();
    const dur = c.fechaEm.getTime() - abre;
    const boloes = await m.boloes(c.chave, agora);
    const pontos: PontoPrevisao[] = [];
    for (let i = minutos - 1; i >= 0; i--) {
      const em = fim - i * 60_000;
      if (em <= abre || em >= c.fechaEm.getTime()) continue;
      const exata = (em - abre) / dur;
      const resumos = await resumosParecidos(fonte, c, Math.round(exata * 100) / 100);
      const naHora = resumirConcurso({ chave: c.chave, abreEm: abre, fechaEm: c.fechaEm.getTime(), boloes }, exata, { agora: em });
      const p = preverPorParecidos(naHora, resumos, { agora: em });
      if (p) pontos.push({ em: new Date(em), valorSobra: p.valorSobra });
    }
    return pontos.length ? previsaoPorMinuto(pontos) : null;
  })();
  if (POR_MINUTO.size > 300) POR_MINUTO.clear();
  POR_MINUTO.set(chave, v);
  return v;
}

/**
 * Previsão de fechamento do concurso em andamento por concursos parecidos (mesma modalidade, mesma
 * fração da janela), com faixa de 80%, pico, mínimo para zerar e o backtest dos últimos 16.
 */
export async function previsaoDoConcurso(fonte: FonteDadosRaioX, chave: string, o: { em?: Date | null } = {}) {
  const m = fonteMercado(fonte);
  const c = await m.concurso(chave);
  if (!c || !c.fechaEm) return null;
  const em = o.em ?? m.agora();
  if (em.getTime() >= c.fechaEm.getTime() || em.getTime() <= c.abreEm.getTime()) return { concurso: c, previsao: null, backtest: null, motivo: 'fora da janela de vendas' };
  const fracao = Math.round(((em.getTime() - c.abreEm.getTime()) / (c.fechaEm.getTime() - c.abreEm.getTime())) * 100) / 100;
  const resumos = await resumosParecidos(fonte, c, fracao);
  const boloes = await m.boloes(chave, em);
  const atual = resumirConcurso({ chave, abreEm: c.abreEm.getTime(), fechaEm: c.fechaEm.getTime(), boloes }, fracao, { agora: em.getTime() });
  const previsao = preverPorParecidos(atual, resumos, { agora: em.getTime() });
  const backtest = backtestPrevisao(resumos, { ultimos: 16 });
  const ritmo = retratoMercado(boloes, em, { fechaEm: c.fechaEm, maiores: 0 }).ritmoPorMinuto * 60;
  return { concurso: c, fracao, estado: atual.estado, previsao, backtest, ritmoPorHora: Math.round(ritmo), historico: resumos.length, motivo: previsao ? null : 'histórico insuficiente (menos de 3 concursos fechados)' };
}

/** Raio-X › Elite e Top: últimas 7 noites de abertura (sem a Loteca), refeitas toda manhã. */
/** Dia escolhido no Elite/Top: hoje ou um dos últimos 45 dias (AAAA-MM-DD); fora disso = hoje. */
export function lerDiaElite(v: string | null | undefined, agora: Date): string | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const hoje = diaSP(agora);
  return v < hoje && v >= somarDias(hoje, -45) ? v : null;
}

export async function listasElite(fonte: FonteDadosRaioX, o: { filtro?: FiltroRegiao; dia?: string | null } = {}) {
  const m = fonteMercado(fonte);
  // dia passado: as listas daquela manhã e a franquia que restava no fim daquele dia (23:00)
  const dia = lerDiaElite(o.dia, m.agora());
  const agora = dia ? noDiaSP(dia, 23, 0) : m.agora();
  const [aberturas, lotericas] = await Promise.all([fonte.aberturas(), fonte.lotericas()]);
  // 7 noites + folga (domingo de manhã, feriados) e os 30 dias para estimar o limite da franquia
  const de = noDiaSP(somarDias(diaSP(agora), -30), 0, 0);
  const todos = await m.historico(de, agora);
  const uf = o.filtro?.uf?.toUpperCase();
  const cidade = o.filtro?.cidade?.toLowerCase();
  const daRegiao = (l: LotericaRef) => (!uf || l.uf.toUpperCase() === uf) && (!cidade || l.cidade.toLowerCase() === cidade);
  const boloes: BolaoParaElite[] = todos
    .filter((b) => daRegiao(b.loterica))
    .map((b) => ({ lotericaCodigo: b.loterica.codigoCaixa, aberturaId: `${b.modalidade}-${b.concurso}`, modalidade: b.modalidade, entrouEm: b.entrouEm, valor: b.valorCotaBase * b.cotasTotal }));
  return listasEliteTop({ aberturas, boloes, lotericas: new Map(lotericas.filter(daRegiao).map((l) => [l.codigoCaixa, l])), agora });
}

export type { LotericaRef };

/**
 * Bolões ABERTOS de um concurso, na ordem da vitrine, com filtros e 30 por página (como a vitrine da CAIXA).
 * Sem `chave`, o concurso à venda com mais bolões.
 */
export async function vitrineAbertos(fonte: FonteDadosRaioX, o: { chave?: string | null; filtro?: FiltroVitrine; pagina?: number } = {}) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const concursos = await m.concursosAVenda(agora);
  const porConcurso = await Promise.all(concursos.map(async (c) => ({ c, boloes: await m.boloes(c.chave, agora) })));
  const sel = porConcurso.find((x) => x.c.chave === o.chave) ?? [...porConcurso].sort((a, b) => b.boloes.length - a.boloes.length)[0] ?? null;
  if (!sel) return { agora, concursos, sel: null, total: 0, pagina: 1, paginas: 0, linhas: [] as BolaoAberto[], ufs: [] as string[] };
  const lista = vitrineAgora(sel.boloes, agora.getTime(), { ...(o.filtro ? { filtro: o.filtro } : {}) });
  const paginas = Math.max(1, Math.ceil(lista.length / BOLOES_POR_PAGINA));
  const pagina = Math.min(paginas, Math.max(1, Math.floor(o.pagina ?? 1)));
  return {
    agora,
    concursos,
    sel: sel.c,
    total: lista.length,
    pagina,
    paginas,
    linhas: lista.slice((pagina - 1) * BOLOES_POR_PAGINA, pagina * BOLOES_POR_PAGINA),
    ufs: [...new Set(sel.boloes.map((b) => b.loterica.uf))].sort(),
  };
}

/** Bolões abertos de UMA lotérica em todos os concursos à venda, com a colocação de cada um. */
export async function abertosDaLoterica(fonte: FonteDadosRaioX, codigo: string): Promise<BolaoAberto[]> {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const out: BolaoAberto[] = [];
  for (const c of await m.concursosAVenda(agora)) {
    const todos = await m.boloes(c.chave, agora);
    if (!todos.some((b) => b.loterica.codigoCaixa === codigo)) continue;
    out.push(...vitrineAgora(todos, agora.getTime()).filter((x) => x.bolao.loterica.codigoCaixa === codigo));
  }
  return out;
}

/**
 * Franquia usada HOJE por uma lotérica qualquer (estimativa): soma do valor sem tarifa dos bolões que ela pôs na
 * vitrine entre 05:00 e 23:00 de SP. Para terceiros só aparece a internet (o balcão não vai à vitrine) e um
 * estorno não se distingue de esgotado, então pode passar um pouco do real.
 */
export async function franquiaHojeDaLoterica(fonte: FonteDadosRaioX, codigo: string): Promise<{ usado: number; boloes: number; dia: string }> {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const dia = diaSP(agora);
  const { inicio, fim } = janelaFranquia(dia);
  const ate = agora.getTime() < fim.getTime() ? agora : fim;
  if (ate.getTime() <= inicio.getTime()) return { usado: 0, boloes: 0, dia };
  const bs = await m.historico(inicio, ate, codigo);
  const meus = bs.filter((b) => b.loterica.codigoCaixa === codigo);
  return { usado: franquiaUsada(meus.map((b) => ({ inseridoEm: b.entrouEm, cotasTotal: b.cotasTotal, valorCotaBase: b.valorCotaBase })), dia), boloes: meus.length, dia };
}

/**
 * Concorrência por bairro (numa cidade) ou por cidade (numa UF) nas últimas `semanas`: participações na
 * abertura, rapidez, página 1 e os bolões abertos agora de cada local.
 */
export async function concorrencia(fonte: FonteDadosRaioX, o: { nivel: 'bairro' | 'cidade'; uf: string; cidade?: string | null; semanas?: number }) {
  const agora = fonte.agora();
  const de = new Date(agora.getTime() - (o.semanas ?? 4) * 7 * 86_400_000);
  const [lotericas, participacoes] = await Promise.all([fonte.lotericas(), fonte.participacoes()]);
  // bolões abertos agora, por lotérica (todos os concursos à venda)
  const m = fonteMercado(fonte);
  const abertos = new Map<string, { n: number; valor: number }>();
  for (const c of await m.concursosAVenda(agora)) {
    for (const x of vitrineAgora(await m.boloes(c.chave, agora), agora.getTime(), { filtro: { uf: o.uf } })) {
      const a = abertos.get(x.bolao.loterica.codigoCaixa) ?? { n: 0, valor: 0 };
      a.n++;
      a.valor += x.disponiveis * x.bolao.valorCotaBase;
      abertos.set(x.bolao.loterica.codigoCaixa, a);
    }
  }
  return { de, ate: agora, locais: concorrenciaPorLocal(lotericas, participacoes, { nivel: o.nivel, uf: o.uf, cidade: o.cidade ?? null, de, ate: agora, abertos }) };
}

/** "Vai zerar?": para cada concurso à venda, a previsão de fechamento e o veredito com a recomendação. */
const HISTORICO_VENDA = new Map<string, { em: number; v: Promise<{ tamanho: ReturnType<typeof tamanhoQueVende>; horario: ReturnType<typeof horarioDeVenda>; recentes: ConcursoFechado[] }> }>();

/** Concursos fechados usados para refazer o alerta "pode zerar" (acertou X de Y). */
const CONCURSOS_ACERTO = 16;

/**
 * Vai zerar? › concursos FECHADOS da modalidade: "tamanho que vende" nos últimos 30 dias (por faixa de cota) e
 * "horário de venda" nas 24 h antes do fechamento (últimos 8). Concurso fechado não muda: cache de 10 min.
 */
export function historicoDeVenda(fonte: FonteDadosRaioX, modalidade: ModalidadeSlug, agora: Date) {
  const m = fonteMercado(fonte);
  return cacheado(HISTORICO_VENDA, `${fonte.tipo}|${modalidade}|${Math.floor(agora.getTime() / 600_000)}`, async () => {
    const de = agora.getTime() - 30 * 86_400_000;
    const anteriores = (await m.concursosAnteriores(modalidade, agora, 40)).filter((c) => c.fechaEm && c.fechaEm.getTime() <= agora.getTime());
    const fechados: ConcursoFechado[] = [];
    for (const c of anteriores) {
      if (fechados.length >= 8 && c.fechaEm!.getTime() < de) break;
      fechados.push({ chave: c.chave, fechaEm: c.fechaEm!.getTime(), boloes: await m.boloes(c.chave, c.fechaEm!) });
    }
    const recentes = [...fechados].sort((a, b) => b.fechaEm - a.fechaEm);
    return {
      tamanho: tamanhoQueVende(fechados.filter((c) => c.fechaEm >= de)),
      horario: horarioDeVenda(recentes.slice(0, 8)),
      recentes: recentes.slice(0, CONCURSOS_ACERTO),
    };
  }, 600_000);
}

const ACERTOS = new Map<string, { em: number; v: Promise<{ mercado: AcertoZerar; loja: AcertoZerar | null }> }>();

/**
 * "Acertou X de Y" dos dois alertas "pode zerar" (mercado e seus bolões), refeitos nos últimos concursos fechados
 * da loteria. Com o banco, a mesma conta do worker (`acertoZerarDoBanco`), para a tela e o alerta baterem; na
 * simulação, pela história dos bolões. Cache de 10 min.
 */
export function acertoDosAlertas(fonte: FonteDadosRaioX, modalidade: ModalidadeSlug, agora: Date, loja: string | null) {
  const limites = lerLimitesZerar(process.env.RADAR_LIMITES_ZERAR).alerta;
  return cacheado(ACERTOS, `${fonte.tipo}|${modalidade}|${loja ?? ''}|${Math.floor(agora.getTime() / 600_000)}`, async () => {
    if (fonte.tipo === 'postgres') {
      const sql = (fonte as FontePostgresRaioX).sql;
      const base = { modalidade, antesDe: agora, limites, concursos: CONCURSOS_ACERTO };
      const [mercado, daLoja] = await Promise.all([
        acertoZerarDoBanco(sql, { ...base, regra: 'mercado' }),
        loja ? acertoZerarDoBanco(sql, { ...base, regra: 'loja', loja }) : null,
      ]);
      return { mercado, loja: daLoja };
    }
    const { recentes } = await historicoDeVenda(fonte, modalidade, agora);
    const series = (codigo?: string) => recentes.map((c) => serieZerar(c.chave, c.fechaEm, c.boloes, { janelaH: limites.janelaH, loja: codigo ?? null }));
    return {
      mercado: acertoDoAlertaZerar(series(), { regra: 'mercado', limites }),
      loja: loja ? acertoDoAlertaZerar(series(loja), { regra: 'loja', limites }) : null,
    };
  }, 600_000);
}

// a série da previsão refaz a previsão em instantes passados: 10 min de cache por concurso e hora
const EVOLUCAO = new Map<string, { em: number; v: PontoPrevisao[] }>();

/** A previsão de sobra refeita em até 6 instantes desde 10% da janela até agora (mais o ponto atual). */
async function evolucaoDoConcurso(fonte: FonteDadosRaioX, c: { chave: string; abreEm: Date; fechaEm: Date | null }, agora: Date, atual: Previsao | null) {
  if (!c.fechaEm) return null;
  const janela = c.fechaEm.getTime() - c.abreEm.getTime();
  const inicio = c.abreEm.getTime() + 0.1 * janela;
  const chave = `${fonte.tipo}|${c.chave}|${Math.floor(agora.getTime() / 3_600_000)}`;
  let passados = EVOLUCAO.get(chave);
  if (!passados || Date.now() - passados.em > 10 * 60_000) {
    const pontos: PontoPrevisao[] = [];
    const passo = (agora.getTime() - inicio) / 6;
    for (let i = 0; passo > 15 * 60_000 && i < 6; i++) {
      const em = new Date(inicio + i * passo);
      const p = await previsaoDoConcurso(fonte, c.chave, { em }).catch(() => null);
      if (p && 'previsao' in p && p.previsao) pontos.push({ em, valorSobra: p.previsao.valorSobra });
    }
    passados = { em: Date.now(), v: pontos };
    if (EVOLUCAO.size > 200) EVOLUCAO.clear();
    EVOLUCAO.set(chave, passados);
  }
  return evolucaoDaPrevisao([...passados.v, ...(atual ? [{ em: agora, valorSobra: atual.valorSobra }] : [])]);
}

export async function vaiZerar(fonte: FonteDadosRaioX) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  // a 1ª loja da conta (ou de RADAR_MINHA_LOTERICA): o acerto do alerta dos SEUS bolões
  const loja = (await fonte.minhasLotericas().catch(() => []))[0] ?? null;
  // limiares configuráveis (RADAR_LIMITES_ZERAR); os que não valerem voltam ao padrão e aparecem em `config.erros`
  const config = lerLimitesZerar(process.env.RADAR_LIMITES_ZERAR);
  const concursos = await m.concursosAVenda(agora);
  const itens = await Promise.all(
    concursos.map(async (c) => {
      const p = await previsaoDoConcurso(fonte, c.chave, { em: agora }).catch(() => null);
      if (!p || !('estado' in p) || !p.estado) return null;
      const avaliacao = avaliarZerar({ fracao: p.fracao, cotasAVenda: p.estado.cotasAVenda, valorAVenda: p.estado.valorAVenda, previsao: p.previsao }, config.veredito);
      const historico = await historicoDeVenda(fonte, c.modalidade, agora).catch(() => null);
      const evolucao = await evolucaoDoConcurso(fonte, c, agora, p.previsao).catch(() => null);
      const porMinuto = p.previsao ? await previsaoMinutoAMinuto(fonte, c, agora).catch(() => null) : null;
      const acerto = await acertoDosAlertas(fonte, c.modalidade, agora, loja?.codigoCaixa ?? null).catch(() => null);
      return { concurso: c, fracao: p.fracao, estado: p.estado, previsao: p.previsao, backtest: p.backtest, ritmoPorHora: p.ritmoPorHora, avaliacao, historico, evolucao, porMinuto, acerto };
    }),
  );
  return { agora, config, loja, itens: itens.filter((x): x is NonNullable<typeof x> => x !== null) };
}
