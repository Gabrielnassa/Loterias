import {
  intervaloDoPeriodo,
  type PeriodoConferencia,
  breakEvenPorConcurso,
  calcularPosicoes,
  disponiveisEm,
  vitrineAgora,
  conferirBolao,
  diaSP,
  financeiroDoBolao,
  formatarCodigoBolao,
  validarCorrecaoSobra,
  concorrenciaPorDiaSemana,
  planejamentoAbertura,
  proximaAbertura,
  calendarioFinanceiro,
  destaquesFinanceiro,
  franquiaDisponivel,
  abriuRapidoNoMes,
  paginaBrasilPorLoteria,
  franquiaUsada,
  inicioDoDiaSP,
  modalidadeConferivel,
  normalizarCodigoLoterica,
  posicaoNaAbertura,
  resumoDoSorteio,
  resumoFinanceiro,
  rotulosFaixasSomados,
  somarDias,
  detalheDoBolao,
  type BolaoMinha,
  type TipoEventoBolao,
  type ColocacaoPorEscopo,
  type ModalidadeSlug,
  type ResultadoOficial,
} from '@radar/core';
import type { Sql } from '@radar/db';
import { lerJogos, lerResultados } from '@radar/db/conferencia';
import { contexto } from '@/lib/contexto';
import type { FonteDadosRaioX, MinhaLotericaRef } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';
import { fonteMercado, historicoDeVenda } from './mercado';

/**
 * Fase 3 — "Minha lotérica": Bolões MKP, Financeiro MKP, Conferência MKP e Posição na abertura.
 * Bolões, financeiro e conferência leem do banco; posição na abertura usa as participações
 * (banco ou simulação). Números são estimativas a partir das leituras da vitrine.
 */
export class MinhaIndisponivel extends Error {}

/** Sem loja liberada: com contas, diz se a loja aguarda (ou teve recusada) a aprovação do administrador. */
async function semLoja(): Promise<MinhaIndisponivel> {
  const aguardando = (await contexto().catch(() => null))?.lojasAguardando ?? [];
  const l = aguardando[0];
  if (l) {
    return new MinhaIndisponivel(
      l.situacao === 'recusada'
        ? `a lotérica ${l.codigo} não foi aprovada${l.motivo ? ` (${l.motivo})` : ''}: confira o código em Equipe`
        : `a lotérica ${l.codigo} aguarda a aprovação de um administrador; os dados dela aparecem aqui assim que for aprovada`,
    );
  }
  return new MinhaIndisponivel('defina RADAR_MINHA_LOTERICA com o código da sua lotérica (ex.: 2894=Coli Loterias)');
}

function data(v: Date | string): Date;
function data(v: Date | string | null): Date | null;
function data(v: Date | string | null): Date | null {
  return v === null ? null : v instanceof Date ? v : new Date(v);
}

function sqlDe(fonte: FonteDadosRaioX): Sql {
  // checagem pelo tipo (não por instanceof): no Next a fonte pode ter sido criada noutro pacote (instrumentation)
  const sql = fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : undefined;
  if (!sql) throw new MinhaIndisponivel('a "Minha lotérica" precisa do banco (defina DATABASE_URL e grave o seed ou rode o coletor)');
  return sql;
}

/** Uma das lotéricas do dono (`loja` em qualquer forma do código); sem `loja`, a 1ª configurada. */
export async function minhaLoterica(fonte: FonteDadosRaioX, loja?: string | null): Promise<MinhaLotericaRef> {
  const minhas = await fonte.minhasLotericas();
  if (!minhas.length) throw await semLoja();
  if (!loja) return minhas[0]!;
  const c = normalizarCodigoLoterica(loja);
  const l = minhas.find((m) => m.codigoCaixa === c);
  if (!l) throw new MinhaIndisponivel(`a lotérica ${loja} não está entre as suas (RADAR_MINHA_LOTERICA)`);
  return l;
}

interface LinhaBolao {
  id: number;
  id_caixa: string;
  slug: ModalidadeSlug;
  numero: number;
  sorteio_em: Date | string | null;
  fecha_em: Date | string | null;
  first_seen_at: Date | string;
  jogos: number;
  dezenas: number;
  cotas_total: number;
  cotas_digitais: number | null;
  cotas_disponiveis: number;
  valor_cota: string;
  tarifa_cota: string | null;
  contem_residuo: boolean;
  valor_ultima_cota: string | null;
  sobra_final: number | null;
  /** O que o coletor leu (sobra_final acima já vem com a correção manual, se houver). */
  sobra_lida: number | null;
  sobra_corrigida: number | null;
  estornado: boolean;
  status: string;
  fila: number;
  concurso_id: number;
  pos_brasil: number;
  pos_uf: number;
  pos_cidade: number;
}

async function carregarBoloes(sql: Sql, codigo: string, desde: Date, ate?: Date, id?: number): Promise<LinhaBolao[]> {
  return sql<LinhaBolao[]>`
    select b.id, b.id_caixa, m.slug, c.numero, c.sorteio_em, c.fecha_em, b.first_seen_at, b.jogos, b.dezenas, b.cotas_total, b.cotas_digitais,
           b.cotas_disponiveis, b.valor_cota, b.tarifa_cota, b.contem_residuo, b.valor_ultima_cota,
           coalesce(b.sobra_corrigida, b.sobra_final) as sobra_final, b.sobra_final as sobra_lida, b.sobra_corrigida, b.estornado,
           b.status, b.fila, b.concurso_id,
           coalesce(b.pos_entrada_brasil, b.pos_entrada_calc_brasil) as pos_brasil,
           coalesce(b.pos_entrada_uf, b.pos_entrada_calc_uf) as pos_uf,
           coalesce(b.pos_entrada_cidade, b.pos_entrada_calc_cidade) as pos_cidade
    from boloes b
    join lotericas l on l.id = b.loterica_id
    join concursos c on c.id = b.concurso_id
    join modalidades m on m.id = c.modalidade_id
    where l.codigo_caixa = ${codigo}
      and (b.first_seen_at >= ${desde.toISOString()}::timestamptz or b.status = 'a_venda')
      ${ate ? sql`and b.first_seen_at < ${ate.toISOString()}::timestamptz` : sql``}
      ${id !== undefined ? sql`and b.id = ${id}` : sql``}
    order by b.first_seen_at desc`;
}

function paraMinha(b: LinhaBolao): BolaoMinha {
  const sorteio = data(b.sorteio_em);
  return {
    id: String(b.id),
    modalidade: b.slug,
    concurso: b.numero,
    inseridoEm: data(b.first_seen_at),
    diaSorteio: sorteio ? diaSP(sorteio) : null,
    cotasTotal: b.cotas_total,
    cotasDigitais: b.cotas_digitais,
    cotasDisponiveis: b.cotas_disponiveis,
    valorCotaBase: Number(b.valor_cota),
    tarifaPorCotaFonte: b.tarifa_cota === null ? null : Number(b.tarifa_cota),
    contemResiduo: b.contem_residuo,
    valorUltimaCotaBase: b.valor_ultima_cota === null ? null : Number(b.valor_ultima_cota),
    sobraFinal: b.sobra_final,
    estornado: b.estornado,
    formato: formatarCodigoBolao({ jogos: b.jogos, dezenas: b.dezenas, cotas: b.cotas_total }),
  };
}

const colocacao = (brasil: number, uf: number, cidade: number): ColocacaoPorEscopo => ({
  brasil: { posicao: brasil, pagina: Math.ceil(brasil / 30) },
  uf: { posicao: uf, pagina: Math.ceil(uf / 30) },
  cidade: { posicao: cidade, pagina: Math.ceil(cidade / 30) },
});

/** Colocação ATUAL dos meus bolões à venda: regra (fila, first_seen_at) sobre os visíveis do concurso. */
async function colocacoesAtuais(sql: Sql, concursos: number[]): Promise<Map<string, ColocacaoPorEscopo>> {
  const r = new Map<string, ColocacaoPorEscopo>();
  if (!concursos.length) return r;
  const visiveis = await sql<{ id: number; codigo_caixa: string; cidade: string; uf: string; fila: number; first_seen_at: Date | string; ordem: number | null }[]>`
    select b.id, l.codigo_caixa, l.cidade, l.uf, b.fila, b.first_seen_at, b.ordem_primeira_leitura as ordem
    from boloes b join lotericas l on l.id = b.loterica_id
    where b.concurso_id = any(${concursos}) and b.status = 'a_venda'`;
  const pos = calcularPosicoes(
    visiveis.map((v) => ({ id: String(v.id), lotericaCodigo: v.codigo_caixa, loterica: { cidade: v.cidade, uf: v.uf }, fila: v.fila, firstSeenAt: data(v.first_seen_at), ordemFonte: v.ordem ?? 0 })),
  );
  for (const [id, p] of pos) r.set(id, p);
  return r;
}

/** Bolões MKP: ativos + os dos últimos `dias` dias, com financeiro, break-even, fila e colocação. */
export async function boloesMkp(fonte: FonteDadosRaioX, o: { dias?: number; loja?: string | null } = {}) {
  const loterica = await minhaLoterica(fonte, o.loja);
  // sem banco (simulação e demonstração): os bolões da loja que estão na vitrine agora
  if (fonte.tipo !== 'postgres') return boloesMkpPelaVitrine(fonte, loterica, o.dias ?? 7);
  const sql = sqlDe(fonte);
  const agora = fonte.agora();
  const dias = o.dias ?? 7;
  const linhas = await carregarBoloes(sql, loterica.codigoCaixa, inicioDoDiaSP(somarDias(diaSP(agora), -(dias - 1))));
  const minhas = linhas.map(paraMinha);
  // colocação atual por concurso (cada concurso tem a sua vitrine)
  const ativosPorConcurso = [...new Set(linhas.filter((l) => l.status === 'a_venda').map((l) => l.concurso_id))];
  const atuais = new Map<string, ColocacaoPorEscopo>();
  for (const c of ativosPorConcurso) for (const [id, p] of await colocacoesAtuais(sql, [c])) atuais.set(id, p);
  const hoje = diaSP(agora);
  const limite = loterica.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const usado = franquiaUsada(
    minhas.map((b) => ({ inseridoEm: b.inseridoEm, cotasTotal: b.cotasTotal, cotasDigitais: b.cotasDigitais ?? null, valorCotaBase: b.valorCotaBase, estornado: b.estornado })),
    hoje,
  );
  return {
    loterica,
    dias,
    pelaVitrine: false,
    franquia: { dia: hoje, limite, usado, disponivel: franquiaDisponivel(limite, usado) },
    breakEven: breakEvenPorConcurso(minhas.filter((b) => !b.estornado)),
    linhas: linhas.map((l, i) => {
      const f = financeiroDoBolao(minhas[i]!);
      return {
        id: l.id,
        idCaixa: l.id_caixa,
        modalidade: l.slug,
        concurso: l.numero,
        entradaEm: data(l.first_seen_at),
        formato: formatarCodigoBolao({ jogos: l.jogos, dezenas: l.dezenas, cotas: l.cotas_total }),
        status: l.status,
        estornado: l.estornado,
        cotasTotal: l.cotas_total,
        cotasDigitais: l.cotas_digitais ?? l.cotas_total,
        disponiveis: l.sobra_final ?? l.cotas_disponiveis,
        vendidasInternet: f.vendidasInternet,
        vendidasBalcao: f.vendidasBalcao,
        valorCota: Number(l.valor_cota),
        recebido: f.recebidoInternet + f.recebidoBalcao,
        custo: f.sobra,
        tarifa: f.tarifa,
        comissao: f.comissao,
        lucro: f.lucro,
        fila: l.fila,
        colocacaoEntrada: colocacao(l.pos_brasil, l.pos_uf, l.pos_cidade),
        colocacaoAtual: atuais.get(String(l.id)) ?? null,
        fechaEm: data(l.fecha_em),
        sorteioEm: data(l.sorteio_em),
      };
    }),
  };
}

/**
 * Bolões MKP sem banco: os bolões da loja nos concursos à venda, lidos da vitrine (simulada), com o mesmo
 * financeiro e a colocação atual. Sem balcão nem estorno (só o banco guarda isso).
 */
async function boloesMkpPelaVitrine(fonte: FonteDadosRaioX, loterica: MinhaLotericaRef, dias: number) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const t = agora.getTime();
  const hoje = diaSP(agora);
  const minhas: BolaoMinha[] = [];
  const linhas = [];
  for (const c of await m.concursosAVenda(agora)) {
    const todos = await m.boloes(c.chave, agora);
    const atuais = new Map(vitrineAgora(todos, t).map((a) => [a.bolao.id, a.colocacao]));
    for (const b of todos) {
      if (b.loterica.codigoCaixa !== loterica.codigoCaixa || b.entrouEm > t) continue;
      // concurso que já fechou (fica na lista por algumas horas): o que restava no fechamento vira sobra
      const fechou = c.fechaEm !== null && c.fechaEm.getTime() <= t;
      const disp = disponiveisEm(b, fechou ? c.fechaEm!.getTime() : t) ?? b.disponiveisNaEntrada;
      const minha: BolaoMinha = { id: b.id, modalidade: b.modalidade, concurso: b.concurso, inseridoEm: new Date(b.entrouEm), diaSorteio: null, cotasTotal: b.cotasTotal, cotasDigitais: b.cotasTotal, cotasDisponiveis: disp, valorCotaBase: b.valorCotaBase, sobraFinal: fechou ? disp : null, estornado: false };
      minhas.push(minha);
      const f = financeiroDoBolao(minha);
      linhas.push({
        id: linhas.length + 1,
        idCaixa: b.id,
        modalidade: b.modalidade,
        concurso: b.concurso,
        entradaEm: new Date(b.entrouEm),
        formato: formatarCodigoBolao({ jogos: b.jogos, dezenas: b.dezenas, cotas: b.cotasTotal }),
        status: disp === 0 ? 'esgotado' : fechou ? 'encerrado' : 'a_venda',
        estornado: false,
        cotasTotal: b.cotasTotal,
        cotasDigitais: b.cotasTotal,
        disponiveis: disp,
        vendidasInternet: f.vendidasInternet,
        vendidasBalcao: f.vendidasBalcao,
        valorCota: b.valorCotaBase,
        recebido: f.recebidoInternet + f.recebidoBalcao,
        custo: f.sobra,
        tarifa: f.tarifa,
        comissao: f.comissao,
        lucro: f.lucro,
        fila: b.fila,
        colocacaoEntrada: null as ColocacaoPorEscopo | null,
        colocacaoAtual: atuais.get(b.id) ?? null,
        fechaEm: c.fechaEm,
        sorteioEm: c.sorteioEm,
      });
    }
  }
  linhas.sort((a, b) => b.entradaEm.getTime() - a.entradaEm.getTime());
  const limite = loterica.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const usado = franquiaUsada(minhas.map((b) => ({ inseridoEm: b.inseridoEm, cotasTotal: b.cotasTotal, cotasDigitais: b.cotasDigitais ?? null, valorCotaBase: b.valorCotaBase, estornado: false })), hoje);
  return {
    loterica,
    dias,
    pelaVitrine: true,
    franquia: { dia: hoje, limite, usado, disponivel: franquiaDisponivel(limite, usado) },
    breakEven: breakEvenPorConcurso(minhas),
    linhas,
  };
}

/** Financeiro MKP de um período (por data de inserção do bolão). */
export async function financeiroMkp(fonte: FonteDadosRaioX, o: { de?: string; ate?: string; loja?: string | null } = {}) {
  const sql = sqlDe(fonte);
  const loterica = await minhaLoterica(fonte, o.loja);
  const agora = fonte.agora();
  const ate = o.ate ?? diaSP(agora);
  const de = o.de ?? somarDias(ate, -29);
  const linhas = await carregarBoloes(sql, loterica.codigoCaixa, inicioDoDiaSP(de), inicioDoDiaSP(somarDias(ate, 1)));
  const noPeriodo = linhas.filter((l) => diaSP(data(l.first_seen_at)) >= de);
  const resumo = resumoFinanceiro(noPeriodo.map(paraMinha));
  return { loterica, de, ate, ...resumo, calendario: calendarioFinanceiro(resumo.porDia, de, ate), destaques: destaquesFinanceiro(resumo.porDia, resumo.boloes) };
}

/** Bolões da Mega da Virada ficam semanas à venda: a Conferência lê os inseridos até 60 dias antes do período. */
const MARGEM_CONFERENCIA_DIAS = 60;

/**
 * Conferência MKP: prêmios dos meus bolões com resultado e rateio oficiais, pela DATA DO SORTEIO. `periodo` (Este mês,
 * Mês passado, Este ano, Tudo, N dias) vale no lugar de `dias` (últimos N dias, contando hoje).
 */
export async function conferenciaMkp(fonte: FonteDadosRaioX, o: { dias?: number; periodo?: PeriodoConferencia; loja?: string | null } = {}) {
  const sql = sqlDe(fonte);
  const loterica = await minhaLoterica(fonte, o.loja);
  const hoje = diaSP(fonte.agora());
  const { de, ate } = o.periodo ? intervaloDoPeriodo(o.periodo, hoje) : { de: somarDias(hoje, -((o.dias ?? 30) - 1)), ate: hoje };
  const desde = de ? inicioDoDiaSP(somarDias(de, -MARGEM_CONFERENCIA_DIAS)) : new Date(0);
  const vazio = { loterica, de, ate, linhas: [], totalPremios: 0, totalLoterica: 0, resultados: 0 };
  const linhas = (await carregarBoloes(sql, loterica.codigoCaixa, desde, inicioDoDiaSP(somarDias(ate, 1)))).filter((l) => !l.estornado && modalidadeConferivel(l.slug));
  const concursos = [...new Set(linhas.map((l) => l.concurso_id))];
  if (!concursos.length) return vazio;
  const [resultadosDoBanco, jogosPorBolao] = await Promise.all([lerResultados(sql, concursos), lerJogos(sql, linhas.map((l) => ({ id: l.id, slug: l.slug })))]);
  const saida = [];
  for (const l of linhas) {
    const r = resultadosDoBanco.get(Number(l.concurso_id));
    const js = jogosPorBolao.get(Number(l.id));
    if (!r || !js?.length) continue;
    if ((de && r.resultado.dataApuracao < de) || r.resultado.dataApuracao > ate) continue;
    const oficial: ResultadoOficial = { modalidade: l.slug, concurso: l.numero, ...r.resultado };
    const sobradas = l.sobra_final ?? l.cotas_disponiveis;
    const c = conferirBolao(js, oficial, l.cotas_total, sobradas);
    if (!c) continue;
    const dupla = l.slug === 'dupla-sena';
    const faixas = c.apostas.flatMap((a) => a.faixas);
    saida.push({
      id: l.id,
      modalidade: l.slug,
      concurso: l.numero,
      dataApuracao: oficial.dataApuracao,
      dezenas: oficial.dezenas,
      sorteio: resumoDoSorteio(oficial),
      origemResultado: r.origem,
      formato: formatarCodigoBolao({ jogos: l.jogos, dezenas: l.dezenas, cotas: l.cotas_total }),
      melhorAcerto: c.apostas.length ? Math.max(...c.apostas.map((a) => Math.max(a.acertos, a.acertos2 ?? 0))) : null,
      faixas,
      faixasTexto: rotulosFaixasSomados(faixas, dupla),
      premioTotal: c.premioTotal,
      premioPorCota: c.premioPorCota,
      cotasTotal: c.cotasTotal,
      cotasSobradas: c.cotasSobradas,
      premioLoterica: c.premioLoterica,
      /** Jogos que não deu para conferir e faixas pendentes (o prêmio acima não as inclui). */
      avisos: [
        ...c.naoConferidos.map((n) => `jogo ${n.ordem + 1}: ${n.motivo}`),
        ...[...new Set(c.apostas.flatMap((a) => a.pendencias ?? []))],
      ],
      jogos: js,
    });
  }
  saida.sort((a, b) => b.premioTotal - a.premioTotal || (a.dataApuracao < b.dataApuracao ? 1 : -1));
  return {
    loterica,
    de,
    ate,
    linhas: saida,
    resultados: new Set(saida.map((x) => `${x.modalidade}:${x.concurso}`)).size,
    totalPremios: Math.round(saida.reduce((s, x) => s + x.premioTotal, 0) * 100) / 100,
    totalLoterica: Math.round(saida.reduce((s, x) => s + x.premioLoterica, 0) * 100) / 100,
  };
}

/** Posição na abertura (7/30/90 dias): funciona com o banco ou com a simulação. */
export async function posicaoMinha(fonte: FonteDadosRaioX, o: { dias?: number; loja?: string | null; modalidade?: ModalidadeSlug | null; mes?: string | null } = {}) {
  const loterica = await minhaLoterica(fonte, o.loja);
  const [aberturas, participacoes, lotericas] = await Promise.all([fonte.aberturas(), fonte.participacoes(), fonte.lotericas()]);
  const dias = o.dias === 7 || o.dias === 90 ? o.dias : 30;
  const mapa = new Map(lotericas.map((l) => [l.codigoCaixa, l]));
  const agora = fonte.agora();
  const franquiaLimite = loterica.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  return {
    loterica,
    ...posicaoNaAbertura(loterica, aberturas, participacoes, mapa, { dias, ate: agora, modalidade: o.modalidade ?? null }),
    modalidade: o.modalidade ?? null,
    modalidades: [...new Set(aberturas.map((a) => a.modalidade))],
    abriuRapido: abriuRapidoNoMes(loterica, aberturas, participacoes, { mes: o.mes ?? null, ate: agora, modalidade: o.modalidade ?? null }),
    paginaBrasil: paginaBrasilPorLoteria(loterica, o.modalidade ? aberturas.filter((a) => a.modalidade === o.modalidade) : aberturas, participacoes, { dias: Math.min(dias, 30), ate: agora }),
    concorrencia: concorrenciaPorDiaSemana(aberturas, participacoes, mapa, loterica.uf, agora),
    planejamento: planejamentoAbertura({ loterica, aberturas, participacoes, lotericas: mapa, ate: agora, franquiaLimite }),
    franquiaLimite,
    proxima: proximaAbertura(agora),
  };
}

/**
 * Corrige a sobra de um bolão encerrado (cotas "em pagamento" no fechamento que depois foram pagas ou voltaram).
 * null = volta a valer a sobra lida pelo coletor. Só nas lojas do dono.
 */
export async function corrigirSobra(fonte: FonteDadosRaioX, bolaoId: number, corrigida: number | null): Promise<void> {
  const sql = sqlDe(fonte);
  const minhas = (await fonte.minhasLotericas()).map((l) => l.codigoCaixa);
  if (!minhas.length) throw await semLoja();
  const [b] = await sql<{ cotas_total: number; cotas_digitais: number | null; sobra_final: number | null }[]>`
    select b.cotas_total, b.cotas_digitais, b.sobra_final from boloes b join lotericas l on l.id = b.loterica_id
    where b.id = ${bolaoId} and l.codigo_caixa = any(${minhas})`;
  if (!b) throw new Error('bolão não encontrado nas suas lojas');
  const problema = validarCorrecaoSobra({ corrigida, cotasDigitais: b.cotas_digitais ?? b.cotas_total, encerrado: b.sobra_final !== null });
  if (problema) throw new Error(problema);
  await sql`update boloes set sobra_corrigida = ${corrigida}, sobra_corrigida_em = ${corrigida === null ? null : new Date().toISOString()}::timestamptz where id = ${bolaoId}`;
}

/** Bolões encerrados do período com sobra (para conferir o fechamento), mais recentes primeiro. */
export async function fechamentosParaConferir(fonte: FonteDadosRaioX, o: { de: string; ate: string; loja?: string | null }) {
  if (fonte.tipo !== 'postgres') return [];
  const sql = sqlDe(fonte);
  const loterica = await minhaLoterica(fonte, o.loja);
  const linhas = await carregarBoloes(sql, loterica.codigoCaixa, inicioDoDiaSP(o.de), inicioDoDiaSP(somarDias(o.ate, 1)));
  return linhas
    .filter((l) => l.sobra_lida !== null && !l.estornado && ((l.sobra_lida ?? 0) > 0 || l.sobra_corrigida !== null))
    .slice(0, 100)
    .map((l) => ({
      id: Number(l.id),
      modalidade: l.slug,
      concurso: l.numero,
      formato: formatarCodigoBolao({ jogos: l.jogos, dezenas: l.dezenas, cotas: l.cotas_total }),
      cotasDigitais: l.cotas_digitais ?? l.cotas_total,
      sobraLida: l.sobra_lida!,
      sobraCorrigida: l.sobra_corrigida,
      valorCota: Number(l.valor_cota),
    }));
}

/** Estorno manual (marcar/desmarcar) de um bolão da MINHA lotérica. */
export async function marcarEstorno(fonte: FonteDadosRaioX, bolaoId: number, estornado: boolean): Promise<boolean> {
  const sql = sqlDe(fonte);
  const minhas = (await fonte.minhasLotericas()).map((l) => l.codigoCaixa);
  if (!minhas.length) throw await semLoja();
  return sql.begin(async (tx) => {
    const r = await tx`
      update boloes b set
        estornado = ${estornado},
        estornado_em = case when ${estornado} then now() else null end,
        status = case when ${estornado} then 'estornado'
                      when b.sobra_final is not null then 'encerrado'
                      when b.cotas_disponiveis = 0 then 'esgotado'
                      else 'a_venda' end
      from lotericas l
      where b.id = ${bolaoId} and l.id = b.loterica_id and l.codigo_caixa = any(${minhas}) and b.estornado <> ${estornado}
      returning b.id`;
    if (!r.length) return false;
    await tx`insert into eventos_bolao (bolao_id, tipo, em, quantidade) values (${bolaoId}, 'estorno', now(), ${estornado ? 1 : -1})`;
    return true;
  }) as Promise<boolean>;
}

/**
 * Detalhe de um bolão da MINHA lotérica (`?bolao=` em Bolões MKP): financeiro, break-even com e sem comissão,
 * eventos com hora, dezenas e a taxa de sobra da faixa de preço da cota (bolões encerrados da loteria, 30 dias).
 * Sem banco, o bolão vem da vitrine simulada (sem eventos, dezenas, balcão nem estorno).
 */
export async function detalheBolaoMkp(fonte: FonteDadosRaioX, o: { id: string; loja?: string | null }) {
  const loterica = await minhaLoterica(fonte, o.loja);
  const agora = fonte.agora();
  const faixas = async (modalidade: ModalidadeSlug) => (await historicoDeVenda(fonte, modalidade, agora).catch(() => null))?.tamanho.linhas ?? null;
  if (fonte.tipo !== 'postgres') {
    const r = await boloesMkpPelaVitrine(fonte, loterica, 30);
    const l = r.linhas.find((x) => String(x.id) === o.id);
    if (!l) return null;
    const b: BolaoMinha = { id: String(l.id), modalidade: l.modalidade, concurso: l.concurso, inseridoEm: l.entradaEm, cotasTotal: l.cotasTotal, cotasDigitais: l.cotasDigitais, cotasDisponiveis: l.disponiveis, valorCotaBase: l.valorCota, sobraFinal: null, estornado: false };
    return { loterica, comBanco: false, modalidade: l.modalidade, concurso: l.concurso, formato: l.formato, idCaixa: l.idCaixa, status: l.status, entradaEm: l.entradaEm, jogos: [] as number[][], detalhe: detalheDoBolao(b, { faixas: await faixas(l.modalidade) }) };
  }
  const id = Number(o.id);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const sql = sqlDe(fonte);
  const [linha] = await carregarBoloes(sql, loterica.codigoCaixa, new Date(0), undefined, id);
  if (!linha) return null;
  const eventos = await sql<{ tipo: TipoEventoBolao; em: Date | string; quantidade: number | null; inferido: boolean }[]>`
    select tipo, em, quantidade, inferido from eventos_bolao where bolao_id = ${id} order by em, id`;
  const jogos = await sql<{ numeros: number[] }[]>`select numeros from bolao_jogos where bolao_id = ${id} order by ordem`;
  return {
    loterica,
    comBanco: true,
    modalidade: linha.slug,
    concurso: linha.numero,
    formato: formatarCodigoBolao({ jogos: linha.jogos, dezenas: linha.dezenas, cotas: linha.cotas_total }),
    idCaixa: linha.id_caixa,
    status: linha.status,
    entradaEm: data(linha.first_seen_at),
    jogos: jogos.map((j) => j.numeros),
    detalhe: detalheDoBolao(paraMinha(linha), { eventos: eventos.map((e) => ({ tipo: e.tipo, em: data(e.em), quantidade: e.quantidade, inferido: e.inferido })), faixas: await faixas(linha.slug) }),
  };
}
