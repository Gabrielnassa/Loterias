import {
  acompanharPagina,
  acompanharZerar,
  alertaMudouPagina,
  alertaPremioOficial,
  alertaPrimeiraPosicao,
  alertaZerarForte,
  calcularPosicoes,
  formatarCodigoBolao,
  ganhadoresDaLoterica,
  lerGanhadoresOficiais,
  sinalForteZerar,
  type EstadoPagina,
  alertaEncerramento,
  alertaFiados,
  cobrancaDoDia,
  type Fiado,
  alertaPremio,
  alertaResultado,
  alertaResumoSemanal,
  alertasDeAbertura,
  lerLimitesZerar,
  alertaMudancaPadrao,
  mudancasDePadrao,
  partesSP,
  alertasDeVendas,
  alertaZerar,
  conferirBolao,
  diaSP,
  metricasSemanais,
  modalidadeConferivel,
  resumoSemanalDevido,
  somarDias,
  noDiaSP,
  tarifaPorCota,
  telasEfetivas,
  vaiZerar,
  type AberturaInfo,
  type AlertaAviso,
  type AcertoAnterior,
  type EstadoZerar,
  type LotericaRef,
  type ModalidadeSlug,
  type ParticipacaoInfo,
} from '@radar/core';
import type { Sql } from '@radar/db';
import { acertoZerarDoBanco } from '@radar/db/acerto-zerar';
import { lerJogos, lerResultados } from '@radar/db/conferencia';
import { despachar } from './despachar';
import type { EnviarPush, RepositorioAvisos } from './tipos';

/**
 * Gera os alertas a partir do banco do coletor (roda no worker a cada ~20 s):
 * - monitorada entrou na abertura (a cada rodada);
 * - vendas, encerramento, previsão de zerar, resultado, prêmio e o resumo semanal (a cada 1 min).
 * Idempotente: cada pessoa recebe cada `chave` uma vez só (notificacoes.unique(usuario_id, chave)).
 */
export interface LogAvisos {
  info(o: object, m: string): void;
  warn(o: object, m: string): void;
}

type Contagem = Record<string, number>;
const id = (slug: string, numero: number) => `${slug}-${numero}`;
const ref = (r: { codigo_caixa: string; nome: string; cidade: string; uf: string }): LotericaRef => ({ codigoCaixa: r.codigo_caixa, nome: r.nome, cidade: r.cidade, uf: r.uf });

export class GeradorDeAlertas {
  private ultimaVenda: Date | null = null;
  private ultimaRodadaLenta = Number.NEGATIVE_INFINITY;
  private readonly zerar = new Map<string, EstadoZerar>();
  private readonly zerarForte = new Map<string, EstadoZerar>();
  private readonly paginas = new Map<string, EstadoPagina>();
  private ultimaRodadaPaginas = Number.NEGATIVE_INFINITY;
  private resumoFeito: string | null = null;
  private padraoFeito: string | null = null;
  private fiadosFeito: string | null = null;
  /** Limites dos alertas "pode zerar" (RADAR_LIMITES_ZERAR; padrão: 45 min mantido, 6 h finais). */
  private readonly limites = lerLimitesZerar(process.env.RADAR_LIMITES_ZERAR).alerta;
  /** "Acertou X de Y" por regra, loteria e loja, refeito no máximo 1 vez por hora. */
  private readonly acertos = new Map<string, { hora: number; v: AcertoAnterior | null }>();

  constructor(
    private readonly sql: Sql,
    private readonly repo: RepositorioAvisos,
    private readonly enviar: EnviarPush | null,
    private readonly log?: LogAvisos,
  ) {}

  async rodar(agora = new Date()): Promise<Contagem> {
    const c: Contagem = {};
    const passo = async (nome: string, f: () => Promise<number>) => {
      try {
        c[nome] = await f();
      } catch (e) {
        this.log?.warn({ passo: nome, erro: e instanceof Error ? e.message : String(e) }, 'falha ao gerar alertas');
      }
    };
    await passo('abertura', () => this.aberturas(agora));
    if (agora.getTime() - this.ultimaRodadaLenta >= 60_000) {
      this.ultimaRodadaLenta = agora.getTime();
      await passo('vendas', () => this.vendas(agora));
      await passo('encerramento', () => this.encerramentos(agora));
      await passo('zerar', () => this.previsaoZerar(agora));
      await passo('resultado', () => this.resultadosEPremios(agora));
      await passo('resumo', () => this.resumoSemanal(agora));
      await passo('zerar-forte', () => this.zerarMercado(agora));
      await passo('padrao', () => this.padroes(agora));
      await passo('fiados', () => this.fiados(agora));
    }
    if (agora.getTime() - this.ultimaRodadaPaginas >= 5 * 60_000) {
      this.ultimaRodadaPaginas = agora.getTime();
      await passo('paginas', () => this.posicoes(agora));
    }
    const total = Object.values(c).reduce((s, n) => s + n, 0);
    if (total) this.log?.info({ alertas: c }, 'alertas despachados');
    return c;
  }

  private async paraContas(alerta: AlertaAviso, contas: readonly string[]): Promise<number> {
    let n = 0;
    for (const contaId of contas) n += (await despachar(this.repo, alerta, { contaId }, this.enviar)).notificacoes;
    return n;
  }

  /** O 1º bolão de cada monitorada em cada abertura (até T0 + 30 min). */
  async aberturas(agora: Date): Promise<number> {
    const monitoradas = await this.repo.contasQueMonitoram();
    if (!monitoradas.size) return 0;
    const desde = new Date(agora.getTime() - 40 * 60_000);
    const linhas = await this.sql<{ codigo_caixa: string; nome: string; cidade: string; uf: string; slug: ModalidadeSlug; numero: number; abre_em: Date; first_seen_at: Date; pos_uf: number | null; pos_cidade: number | null }[]>`
      select l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, c.abre_em, b.first_seen_at,
             coalesce(b.pos_entrada_uf, b.pos_entrada_calc_uf) as pos_uf, coalesce(b.pos_entrada_cidade, b.pos_entrada_calc_cidade) as pos_cidade
      from boloes b
      join lotericas l on l.id = b.loterica_id
      join concursos c on c.id = b.concurso_id
      join modalidades m on m.id = c.modalidade_id
      where b.first_seen_at >= ${desde.toISOString()}::timestamptz and c.abre_em is not null
        and b.first_seen_at between c.abre_em and c.abre_em + interval '30 minutes'
        and l.codigo_caixa = any(${[...monitoradas.keys()]})`;
    const alertas = alertasDeAbertura(
      linhas.map((r) => ({
        loterica: ref(r),
        aberturaId: id(r.slug, r.numero),
        modalidade: r.slug,
        concurso: r.numero,
        t0: new Date(r.abre_em),
        entrouEm: new Date(r.first_seen_at),
        posUf: r.pos_uf,
        posCidade: r.pos_cidade,
      })),
    );
    let n = 0;
    for (const a of alertas) n += await this.paraContas(a, monitoradas.get(a.lotericaCodigo!) ?? []);
    return n;
  }

  /** Vendas das lojas das contas desde a rodada anterior, agrupadas por loja. */
  async vendas(agora: Date): Promise<number> {
    const desde = this.ultimaVenda ?? new Date(agora.getTime() - 2 * 60_000);
    this.ultimaVenda = agora;
    const linhas = await this.sql<{ evento_id: string; em: Date; quantidade: number | null; bolao_id: string; valor_cota: string; valor_cota_exibido: string | null; codigo_caixa: string; nome: string; cidade: string; uf: string; slug: ModalidadeSlug; numero: number; data_sorteio: string | Date | null }[]>`
      select e.id::text as evento_id, e.em, e.quantidade, b.id::text as bolao_id, b.valor_cota, b.valor_cota_exibido, l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, c.data_sorteio
      from eventos_bolao e
      join boloes b on b.id = e.bolao_id
      join lotericas l on l.id = b.loterica_id
      join concursos c on c.id = b.concurso_id
      join modalidades m on m.id = c.modalidade_id
      where e.tipo = 'venda' and e.em > ${desde.toISOString()}::timestamptz and e.em <= ${agora.toISOString()}::timestamptz
        and l.codigo_caixa in (select loterica_codigo from conta_lojas)`;
    const hoje = diaSP(agora);
    const alertas = alertasDeVendas(
      linhas.map((r) => {
        const base = Number(r.valor_cota);
        const cota = r.valor_cota_exibido ? Number(r.valor_cota_exibido) : base + tarifaPorCota(base);
        const sorteio = r.data_sorteio ? (typeof r.data_sorteio === 'string' ? r.data_sorteio.slice(0, 10) : r.data_sorteio.toISOString().slice(0, 10)) : null;
        const q = r.quantidade ?? 1;
        return { loterica: ref(r), modalidade: r.slug, concurso: r.numero, bolaoId: r.bolao_id, cotas: q, valor: q * cota, em: new Date(r.em), sorteiaHoje: sorteio === hoje, eventoId: Number(r.evento_id) };
      }),
      agora,
    );
    let n = 0;
    for (const a of alertas) n += await this.paraContas(a, await this.repo.contasComLoja(a.lotericaCodigo!));
    return n;
  }

  /** Resumo de cada concurso encerrado nas últimas 2 h, por loja. */
  async encerramentos(agora: Date): Promise<number> {
    const linhas = await this.sql<{ codigo_caixa: string; nome: string; cidade: string; uf: string; slug: ModalidadeSlug; numero: number; encerrado_em: Date; boloes: number; total: number; vendidas: number; sobra: string }[]>`
      select l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, c.encerrado_em,
             count(*)::int as boloes, sum(b.cotas_total)::int as total,
             sum(b.cotas_total - coalesce(b.sobra_final, b.cotas_disponiveis))::int as vendidas,
             sum(coalesce(b.sobra_final, b.cotas_disponiveis) * b.valor_cota) as sobra
      from boloes b
      join lotericas l on l.id = b.loterica_id
      join concursos c on c.id = b.concurso_id
      join modalidades m on m.id = c.modalidade_id
      where c.encerrado_em > ${new Date(agora.getTime() - 2 * 3_600_000).toISOString()}::timestamptz and c.encerrado_em <= ${agora.toISOString()}::timestamptz
        and b.status <> 'estornado' and l.codigo_caixa in (select loterica_codigo from conta_lojas)
      group by l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, c.encerrado_em`;
    let n = 0;
    for (const r of linhas) {
      const a = alertaEncerramento({ loterica: ref(r), modalidade: r.slug, concurso: r.numero, boloes: r.boloes, cotasTotal: r.total, cotasVendidas: r.vendidas, sobra: Math.round(Number(r.sobra) * 100) / 100, em: new Date(r.encerrado_em) });
      n += await this.paraContas(a, await this.repo.contasComLoja(r.codigo_caixa));
    }
    return n;
  }

  /**
   * Quantas vezes o mesmo alerta acertou nos últimos concursos fechados da loteria (o texto do alerta diz). Falhou a
   * consulta: o alerta sai sem a frase.
   */
  private async acertoAnterior(regra: 'loja' | 'mercado', modalidade: ModalidadeSlug, agora: Date, loja?: string): Promise<AcertoAnterior | null> {
    const chave = `${regra}|${modalidade}|${loja ?? ''}`;
    const hora = Math.floor(agora.getTime() / 3_600_000);
    const guardado = this.acertos.get(chave);
    if (guardado?.hora === hora) return guardado.v;
    const v = await acertoZerarDoBanco(this.sql, { modalidade, antesDe: agora, regra, limites: this.limites, loja: loja ?? null })
      .then(({ concursos, avisos, acertos }) => ({ concursos, avisos, acertos }))
      .catch((e: unknown) => {
        this.log?.warn({ regra, modalidade, erro: e instanceof Error ? e.message : String(e) }, 'acerto do alerta "pode zerar" falhou');
        return null;
      });
    if (this.acertos.size > 500) this.acertos.clear();
    this.acertos.set(chave, { hora, v });
    return v;
  }

  /** "Vai zerar" pelo ritmo da última hora, mantido por 45 min. */
  async previsaoZerar(agora: Date): Promise<number> {
    const linhas = await this.sql<{ codigo_caixa: string; nome: string; cidade: string; uf: string; slug: ModalidadeSlug; numero: number; fecha_em: Date; restantes: number; ultima_hora: number }[]>`
      select l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, c.fecha_em,
             sum(b.cotas_disponiveis)::int as restantes,
             coalesce((select sum(coalesce(e.quantidade, 1)) from eventos_bolao e join boloes b2 on b2.id = e.bolao_id
                       where b2.concurso_id = c.id and b2.loterica_id = l.id and e.tipo = 'venda'
                         and e.em > ${new Date(agora.getTime() - 3_600_000).toISOString()}::timestamptz), 0)::int as ultima_hora
      from boloes b
      join lotericas l on l.id = b.loterica_id
      join concursos c on c.id = b.concurso_id
      join modalidades m on m.id = c.modalidade_id
      where c.fecha_em > ${agora.toISOString()}::timestamptz and b.status = 'a_venda'
        and l.codigo_caixa in (select loterica_codigo from conta_lojas)
      group by l.id, l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.id, c.numero, c.fecha_em`;
    let n = 0;
    const vistos = new Set<string>();
    for (const r of linhas) {
      const k = `${r.codigo_caixa}|${id(r.slug, r.numero)}`;
      vistos.add(k);
      const z = vaiZerar({ restantes: r.restantes, vendidasUltimaHora: r.ultima_hora, fechaEm: new Date(r.fecha_em), agora }, this.limites.janelaH);
      const s = acompanharZerar(this.zerar.get(k), z.zera, agora, this.limites.manterMin);
      this.zerar.set(k, s.estado);
      if (s.avisar && z.horas !== null) {
        const acerto = await this.acertoAnterior('loja', r.slug, agora, r.codigo_caixa);
        n += await this.paraContas(alertaZerar({ loterica: ref(r), modalidade: r.slug, concurso: r.numero, restantes: r.restantes, horas: z.horas, agora, manterMin: this.limites.manterMin, acerto }), await this.repo.contasComLoja(r.codigo_caixa));
      }
    }
    for (const k of this.zerar.keys()) if (!vistos.has(k)) this.zerar.delete(k);
    return n;
  }

  /**
   * Posição na vitrine dos bolões à venda das lojas das contas (a cada 5 min): a 1ª posição logo depois de
   * entrar e "mudou de página" (no máximo 1 a cada 30 min por bolão; estado em memória).
   */
  async posicoes(agora: Date): Promise<number> {
    let n = 0;
    // 1ª posição: bolões que entraram nos últimos 15 min (a chave garante uma vez por bolão)
    const novos = await this.sql<{ id: string; codigo_caixa: string; nome: string; cidade: string; uf: string; slug: ModalidadeSlug; numero: number; jogos: number; dezenas: number; cotas_total: number; first_seen_at: Date; pb: number; pu: number; pc: number }[]>`
      select b.id::text, l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, b.jogos, b.dezenas, b.cotas_total, b.first_seen_at,
             coalesce(b.pos_entrada_brasil, b.pos_entrada_calc_brasil) as pb, coalesce(b.pos_entrada_uf, b.pos_entrada_calc_uf) as pu,
             coalesce(b.pos_entrada_cidade, b.pos_entrada_calc_cidade) as pc
      from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
      where b.first_seen_at > ${new Date(agora.getTime() - 15 * 60_000).toISOString()}::timestamptz and b.first_seen_at <= ${agora.toISOString()}::timestamptz
        and b.status = 'a_venda' and l.codigo_caixa in (select loterica_codigo from conta_lojas)`;
    for (const b of novos) {
      const a = alertaPrimeiraPosicao({ loterica: ref(b), modalidade: b.slug, concurso: b.numero, bolaoId: b.id, formato: formatarCodigoBolao({ jogos: b.jogos, dezenas: b.dezenas, cotas: b.cotas_total }), posicao: { cidade: b.pc, uf: b.pu, brasil: b.pb }, em: new Date(b.first_seen_at) });
      n += await this.paraContas(a, await this.repo.contasComLoja(b.codigo_caixa));
    }
    // páginas atuais nos concursos em que as lojas das contas têm bolão à venda
    const concursos = (await this.sql<{ id: number }[]>`
      select distinct b.concurso_id as id from boloes b join lotericas l on l.id = b.loterica_id
      where b.status = 'a_venda' and l.codigo_caixa in (select loterica_codigo from conta_lojas)`).map((r) => Number(r.id));
    const vistos = new Set<string>();
    for (const concursoId of concursos) {
      const visiveis = await this.sql<{ id: string; codigo_caixa: string; nome: string; cidade: string; uf: string; fila: number; first_seen_at: Date; ordem: number | null; slug: ModalidadeSlug; numero: number; jogos: number; dezenas: number; cotas_total: number; da_conta: boolean }[]>`
        select b.id::text, l.codigo_caixa, l.nome, l.cidade, l.uf, b.fila, b.first_seen_at, b.ordem_primeira_leitura as ordem, m.slug, c.numero, b.jogos, b.dezenas, b.cotas_total,
               (l.codigo_caixa in (select loterica_codigo from conta_lojas)) as da_conta
        from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
        where b.concurso_id = ${concursoId} and b.status = 'a_venda'`;
      const pos = calcularPosicoes(visiveis.map((v) => ({ id: v.id, lotericaCodigo: v.codigo_caixa, loterica: { cidade: v.cidade, uf: v.uf }, fila: v.fila, firstSeenAt: new Date(v.first_seen_at), ordemFonte: v.ordem ?? 0 })));
      for (const v of visiveis) {
        if (!v.da_conta) continue;
        const p = pos.get(v.id);
        if (!p) continue;
        vistos.add(v.id);
        const atual = { cidade: p.cidade.pagina, uf: p.uf.pagina, brasil: p.brasil.pagina };
        const r = acompanharPagina(this.paginas.get(v.id), atual, agora);
        this.paginas.set(v.id, r.estado);
        if (!r.avisar) continue;
        const a = alertaMudouPagina({ loterica: ref(v), modalidade: v.slug, concurso: v.numero, bolaoId: v.id, formato: formatarCodigoBolao({ jogos: v.jogos, dezenas: v.dezenas, cotas: v.cotas_total }), de: r.avisar.de, para: r.avisar.para, em: agora });
        n += await this.paraContas(a, await this.repo.contasComLoja(v.codigo_caixa));
      }
    }
    for (const k of this.paginas.keys()) if (!vistos.has(k)) this.paginas.delete(k);
    return n;
  }

  /** "Vai zerar" do mercado (sinal forte, 3 h finais com prazo de cadastro), mantido por 20 min; uma vez por concurso. */
  async zerarMercado(agora: Date): Promise<number> {
    const linhas = await this.sql<{ slug: ModalidadeSlug; numero: number; fecha_em: Date; restantes: number; ultima_hora: number }[]>`
      select m.slug, c.numero, c.fecha_em,
             coalesce(sum(b.cotas_disponiveis) filter (where b.status = 'a_venda'), 0)::int as restantes,
             coalesce((select sum(coalesce(e.quantidade, 1)) from eventos_bolao e join boloes b2 on b2.id = e.bolao_id
                       where b2.concurso_id = c.id and e.tipo = 'venda' and e.em > ${new Date(agora.getTime() - 3_600_000).toISOString()}::timestamptz), 0)::int as ultima_hora
      from concursos c join modalidades m on m.id = c.modalidade_id join boloes b on b.concurso_id = c.id
      where c.fecha_em > ${new Date(agora.getTime() + 60 * 60_000).toISOString()}::timestamptz
        and c.fecha_em <= ${new Date(agora.getTime() + this.limites.janelaH * 3_600_000).toISOString()}::timestamptz
      group by c.id, m.slug, c.numero, c.fecha_em`;
    let n = 0;
    const vistos = new Set<string>();
    for (const r of linhas) {
      const k = id(r.slug, r.numero);
      vistos.add(k);
      const z = sinalForteZerar({ restantes: r.restantes, vendidasUltimaHora: r.ultima_hora, fechaEm: new Date(r.fecha_em), agora }, this.limites);
      const s = acompanharZerar(this.zerarForte.get(k), z.forte, agora, this.limites.manterMin);
      this.zerarForte.set(k, s.estado);
      if (s.avisar && z.horas !== null) {
        // por conta: só quem abre os Bolões MKP recebe (TELA_DA_CATEGORIA)
        const contas = [...new Set((await this.repo.usuariosComConta()).map((u) => u.contaId).filter((c): c is string => !!c))];
        const acerto = await this.acertoAnterior('mercado', r.slug, agora);
        n += await this.paraContas(alertaZerarForte({ modalidade: r.slug, concurso: r.numero, restantes: r.restantes, horas: z.horas, fechaEm: new Date(r.fecha_em), agora, acerto }), contas);
      }
    }
    for (const k of this.zerarForte.keys()) if (!vistos.has(k)) this.zerarForte.delete(k);
    return n;
  }

  /**
   * Uma vez por dia, a partir das 09:00 (SP): por conta e loja liberada, os fiados vencidos até hoje que ainda não
   * foram cobrados hoje (Gestão da loja › Fiados). Chega só a quem abre Fiados naquela loja.
   */
  async fiados(agora: Date): Promise<number> {
    const hoje = diaSP(agora);
    if (this.fiadosFeito === hoje || partesSP(agora).hora < 9) return 0;
    this.fiadosFeito = hoje;
    const rs = await this.sql<{ id: string; conta_id: string; loja: string; nome: string | null; dados: Fiado }[]>`
      select g.id::text, g.conta_id::text, g.loja_codigo as loja, cl.nome, g.dados
      from gestao_registros g left join conta_lojas cl on cl.conta_id = g.conta_id and cl.loterica_codigo = g.loja_codigo
      where g.tipo = 'fiado' and (g.dados ->> 'vencimento') <= ${hoje}`;
    type Linha = (typeof rs)[number];
    const grupos = new Map<string, Linha[]>();
    for (const r of rs) {
      const k = `${r.conta_id}|${r.loja}`;
      grupos.set(k, [...(grupos.get(k) ?? []), r]);
    }
    const liberadas = new Map<string, Set<string>>();
    let n = 0;
    for (const lista of grupos.values()) {
      const { conta_id: contaId, loja, nome } = lista[0]!;
      if (!liberadas.has(loja)) liberadas.set(loja, new Set(await this.repo.contasComLoja(loja)));
      if (!liberadas.get(loja)!.has(contaId)) continue;
      const itens = cobrancaDoDia(lista.map((r) => ({ id: r.id, loja: r.loja, dados: r.dados })), hoje);
      const a = alertaFiados({ codigo: loja, nome: nome ?? loja }, itens, agora);
      if (a) n += (await despachar(this.repo, a, { contaId }, this.enviar)).notificacoes;
    }
    return n;
  }

  /** Pessoas que abrem Mídias numa conta com lotérica liberada (aprovada, quando há administradores). */
  private async usuariosComMidias(usuarios: readonly { usuarioId: string; contaId: string }[]): Promise<{ usuarioId: string; contaId: string }[]> {
    const codigos = await this.sql<{ c: string }[]>`select distinct loterica_codigo as c from conta_lojas`;
    const contas = new Set<string>();
    for (const { c } of codigos) for (const id of await this.repo.contasComLoja(c)) contas.add(id);
    const saida: { usuarioId: string; contaId: string }[] = [];
    for (const conta of contas) {
      const podem = new Set((await this.repo.membrosDaConta(conta)).filter((m) => telasEfetivas(m).includes('minha-midias')).map((m) => m.usuarioId));
      for (const u of usuarios) if (u.contaId === conta && podem.has(u.usuarioId)) saida.push(u);
    }
    return saida;
  }

  /** Resultado oficial novo (para todos que quiserem) e prêmios nos bolões das lojas das contas. */
  async resultadosEPremios(agora: Date): Promise<number> {
    const novos = await this.sql<{ concurso_id: string; slug: ModalidadeSlug; numero: number; dezenas: number[]; acumulado: boolean; obtido_em: Date; dia: string }[]>`
      select r.concurso_id::text, m.slug, c.numero, r.dezenas, r.acumulado, r.obtido_em, to_char(r.data_apuracao, 'YYYY-MM-DD') as dia
      from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
      where r.origem = 'caixa' and r.obtido_em > ${new Date(agora.getTime() - 3 * 3_600_000).toISOString()}::timestamptz`;
    if (!novos.length) return 0;
    let n = 0;
    const usuarios = await this.repo.usuariosComConta();
    // "arte pronta": quem abre Mídias numa conta com lotérica liberada recebe o link da arte e do vídeo do resultado;
    // depois, o mesmo aviso (mesma chave) com o link da Conferência para os outros
    const comMidias = await this.usuariosComMidias(usuarios);
    for (const r of novos) {
      const base = { modalidade: r.slug, concurso: r.numero, dezenas: r.dezenas, acumulou: r.acumulado, em: new Date(r.obtido_em), dataSorteio: r.dia };
      if (comMidias.length) n += (await despachar(this.repo, alertaResultado({ ...base, paraMidias: true }), { usuarios: comMidias }, this.enviar)).notificacoes;
      n += (await despachar(this.repo, alertaResultado(base), { usuarios }, this.enviar)).notificacoes;
    }
    // "Saiu aqui!" pela lista oficial de ganhadores (quando a CAIXA traz o nome da lotérica)
    const listas = await this.sql<{ concurso_id: string; lista: unknown; rateios: { faixa: number; descricao: string; valor: string | number }[] }[]>`
      select r.concurso_id::text, r.bruto -> 'listaMunicipioUFGanhadores' as lista,
             coalesce((select json_agg(json_build_object('faixa', ra.faixa, 'descricao', ra.descricao, 'valor', ra.valor_premio)) from rateios ra where ra.concurso_id = r.concurso_id), '[]'::json) as rateios
      from resultados r where r.concurso_id = any(${novos.map((r) => Number(r.concurso_id))}) and jsonb_typeof(r.bruto -> 'listaMunicipioUFGanhadores') = 'array'`;
    if (listas.length) {
      const lojas = await this.sql<{ codigo_caixa: string; nome: string; cidade: string; uf: string }[]>`
        select distinct l.codigo_caixa, l.nome, l.cidade, l.uf from lotericas l where l.codigo_caixa in (select loterica_codigo from conta_lojas)`;
      for (const x of listas) {
        const r = novos.find((y) => y.concurso_id === x.concurso_id)!;
        const ganhadores = lerGanhadoresOficiais({ listaMunicipioUFGanhadores: x.lista });
        for (const l of lojas) {
          for (const g of ganhadoresDaLoterica(ganhadores, l)) {
            const faixa = x.rateios.find((f) => Number(f.faixa) === g.posicao);
            const a = alertaPremioOficial({ loterica: ref(l), modalidade: r.slug, concurso: r.numero, ganhadores: g.ganhadores, descricao: faixa?.descricao ?? 'o prêmio principal', valor: faixa ? Number(faixa.valor) * g.ganhadores : null, em: new Date(r.obtido_em) });
            n += await this.paraContas(a, await this.repo.contasComLoja(l.codigo_caixa));
          }
        }
      }
    }
    const ids = novos.filter((r) => modalidadeConferivel(r.slug)).map((r) => Number(r.concurso_id));
    if (!ids.length) return n;
    const boloes = await this.sql<{ id: string; cotas_total: number; sobradas: number; codigo_caixa: string; nome: string; cidade: string; uf: string; slug: ModalidadeSlug; numero: number; concurso_id: string }[]>`
      select b.id::text, b.cotas_total, coalesce(b.sobra_final, b.cotas_disponiveis) as sobradas, l.codigo_caixa, l.nome, l.cidade, l.uf, m.slug, c.numero, b.concurso_id::text
      from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
      where b.concurso_id = any(${ids}) and b.status <> 'estornado' and l.codigo_caixa in (select loterica_codigo from conta_lojas)`;
    if (!boloes.length) return n;
    const [resultados, jogos] = await Promise.all([lerResultados(this.sql, ids), lerJogos(this.sql, boloes.map((b) => ({ id: Number(b.id), slug: b.slug })))]);
    for (const b of boloes) {
      const r = resultados.get(Number(b.concurso_id));
      const js = jogos.get(Number(b.id));
      if (!r || !js?.length) continue;
      const c = conferirBolao(js, { modalidade: b.slug, concurso: b.numero, ...r.resultado }, b.cotas_total, b.sobradas);
      if (!c || c.premioTotal <= 0) continue;
      const faixas = c.apostas.flatMap((a) => a.faixas).sort((x, y) => x.faixa - y.faixa);
      const faixa = faixas[0] ? `${faixas[0].descricao}${faixas.length > 1 ? ` e mais ${faixas.length - 1} ${faixas.length === 2 ? 'faixa' : 'faixas'}` : ''}` : 'premiado';
      const a = alertaPremio({ loterica: ref(b), modalidade: b.slug, concurso: b.numero, bolaoId: b.id, faixa, premioTotal: c.premioTotal, premioLoterica: c.premioLoterica, em: agora });
      n += await this.paraContas(a, await this.repo.contasComLoja(b.codigo_caixa));
    }
    return n;
  }

  /**
   * Uma vez por dia, a partir das 09:00 (SP): monitoradas que mudaram o padrão de abertura nas 2 últimas semanas
   * em relação às 6 anteriores (começou/parou de abrir num dia da semana, chega mais cedo/tarde).
   */
  async padroes(agora: Date): Promise<number> {
    const hoje = diaSP(agora);
    if (this.padraoFeito === hoje || partesSP(agora).hora < 9) return 0;
    this.padraoFeito = hoje;
    const monitoradas = await this.repo.contasQueMonitoram();
    if (!monitoradas.size) return 0;
    const codigos = [...monitoradas.keys()];
    const ini = noDiaSP(somarDias(hoje, -57), 0, 0);
    const [abs, parts, lots] = await Promise.all([
      this.sql<{ slug: ModalidadeSlug; numero: number; t0: Date }[]>`
        select m.slug, c.numero, a.t0 from aberturas a join concursos c on c.id = a.concurso_id join modalidades m on m.id = c.modalidade_id
        where a.processada_em is not null and a.t0 >= ${ini.toISOString()}::timestamptz`,
      this.sql<{ slug: ModalidadeSlug; numero: number; codigo_caixa: string; primeiro_em: Date; atraso_s: string }[]>`
        select m.slug, c.numero, l.codigo_caixa, p.primeiro_em, p.atraso_s
        from abertura_participacoes p join aberturas a on a.id = p.abertura_id join concursos c on c.id = a.concurso_id
        join modalidades m on m.id = c.modalidade_id join lotericas l on l.id = p.loterica_id
        where a.processada_em is not null and a.t0 >= ${ini.toISOString()}::timestamptz and l.codigo_caixa = any(${codigos})`,
      this.sql<{ codigo_caixa: string; nome: string; cidade: string; uf: string }[]>`select codigo_caixa, nome, cidade, uf from lotericas where codigo_caixa = any(${codigos})`,
    ]);
    const aberturas: AberturaInfo[] = abs.map((a) => ({ id: id(a.slug, a.numero), modalidade: a.slug, t0: new Date(a.t0) }));
    const participacoes: ParticipacaoInfo[] = parts.map((p) => ({
      aberturaId: id(p.slug, p.numero),
      lotericaCodigo: p.codigo_caixa,
      primeiroEm: new Date(p.primeiro_em),
      atrasoS: Number(p.atraso_s),
      posCidade: 0,
      posUf: 0,
      posBrasil: 0,
      nBoloes1h: 0,
      valor1h: 0,
    }));
    let n = 0;
    for (const l of lots) {
      const a = alertaMudancaPadrao(ref(l), mudancasDePadrao(l.codigo_caixa, aberturas, participacoes, { ate: agora }), agora);
      if (a) n += await this.paraContas(a, monitoradas.get(l.codigo_caixa) ?? []);
    }
    return n;
  }

  /** Segunda 08:00: como foram as monitoradas de cada conta na semana anterior. */
  async resumoSemanal(agora: Date): Promise<number> {
    const r = resumoSemanalDevido(agora);
    if (!r.devido || this.resumoFeito === r.semana) return 0;
    // só nas primeiras 12 h depois da hora marcada (worker parado no fim de semana não manda atrasado na sexta)
    if (agora.getTime() - r.enviarEm.getTime() > 12 * 3_600_000) {
      this.resumoFeito = r.semana;
      return 0;
    }
    const monitoradas = await this.repo.contasQueMonitoram();
    if (!monitoradas.size) {
      this.resumoFeito = r.semana;
      return 0;
    }
    const ini = noDiaSP(r.semana, 0, 0);
    const fim = noDiaSP(somarDias(r.semana, 7), 0, 0);
    const codigos = [...monitoradas.keys()];
    const [abs, parts, lots] = await Promise.all([
      this.sql<{ slug: ModalidadeSlug; numero: number; t0: Date }[]>`
        select m.slug, c.numero, a.t0 from aberturas a join concursos c on c.id = a.concurso_id join modalidades m on m.id = c.modalidade_id
        where a.processada_em is not null and a.t0 >= ${ini.toISOString()}::timestamptz and a.t0 < ${fim.toISOString()}::timestamptz`,
      this.sql<{ slug: ModalidadeSlug; numero: number; codigo_caixa: string; primeiro_em: Date; atraso_s: string; pos_cidade: number; pos_uf: number; pos_brasil: number; n_boloes_1h: number; valor_1h: string; pct_vendido: string | null; sobra: string | null; empate: boolean }[]>`
        select m.slug, c.numero, l.codigo_caixa, p.primeiro_em, p.atraso_s, p.pos_cidade, p.pos_uf, p.pos_brasil, p.n_boloes_1h, p.valor_1h, p.pct_vendido, p.sobra, p.empate
        from abertura_participacoes p join aberturas a on a.id = p.abertura_id join concursos c on c.id = a.concurso_id
        join modalidades m on m.id = c.modalidade_id join lotericas l on l.id = p.loterica_id
        where a.processada_em is not null and a.t0 >= ${ini.toISOString()}::timestamptz and a.t0 < ${fim.toISOString()}::timestamptz and l.codigo_caixa = any(${codigos})`,
      this.sql<{ codigo_caixa: string; nome: string; cidade: string; uf: string }[]>`select codigo_caixa, nome, cidade, uf from lotericas where codigo_caixa = any(${codigos})`,
    ]);
    const aberturas: AberturaInfo[] = abs.map((a) => ({ id: id(a.slug, a.numero), modalidade: a.slug, t0: new Date(a.t0) }));
    const participacoes: ParticipacaoInfo[] = parts.map((p) => ({
      aberturaId: id(p.slug, p.numero),
      lotericaCodigo: p.codigo_caixa,
      primeiroEm: new Date(p.primeiro_em),
      atrasoS: Number(p.atraso_s),
      posCidade: p.pos_cidade,
      posUf: p.pos_uf,
      posBrasil: p.pos_brasil,
      nBoloes1h: p.n_boloes_1h,
      valor1h: Number(p.valor_1h),
      pctVendido: p.pct_vendido === null ? null : Number(p.pct_vendido),
      sobra: p.sobra === null ? null : Number(p.sobra),
      empate: p.empate,
    }));
    const porCodigo = new Map(lots.map((l) => [l.codigo_caixa, ref(l)]));
    const ate = new Date(fim.getTime() - 1);
    const porConta = new Map<string, string[]>();
    for (const [codigo, contas] of monitoradas) for (const c of contas) porConta.set(c, [...(porConta.get(c) ?? []), codigo]);
    let n = 0;
    for (const [contaId, cods] of porConta) {
      const linhas = cods
        .map((codigo) => ({ loterica: porCodigo.get(codigo) ?? { codigoCaixa: codigo, nome: `Lotérica ${codigo}`, cidade: '', uf: '' }, m: metricasSemanais(codigo, aberturas, participacoes, { ate, semanas: 1, escopo: 'uf' })[0]! }))
        .filter((l) => l.m);
      const a = alertaResumoSemanal(r.semana, linhas, agora);
      if (a) n += (await despachar(this.repo, a, { contaId }, this.enviar)).notificacoes;
    }
    this.resumoFeito = r.semana;
    return n;
  }
}

/** Para testes e para a demonstração: o dia SP de hoje às 00:00. */
export const inicioDeHoje = (agora: Date) => noDiaSP(diaSP(agora), 0, 0);
