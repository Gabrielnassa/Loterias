import { MODALIDADES, type ModalidadeSlug } from '../dominio/modalidades';
import type { LotericaRef } from '../dominio/tipos';
import { LIMITES_ALERTA_ZERAR } from '../mercado/vai-zerar';
import type { MudancaPadrao } from '../raio-x/padrao';
import type { MetricaSemanal } from '../raio-x/semanal';
import { diaSP, horaSP, isodowDoDia, noDiaSP, semanaSP, somarDias } from '../tempo/fuso';

/**
 * Alertas (Fase 6): o que vira notificação na central e, conforme a preferência de CADA APARELHO,
 * push. Tudo aqui é puro: o worker consulta o banco, chama estas funções e despacha.
 */
export const CATEGORIAS = ['monitorada-abertura', 'resumo-semanal', 'venda', 'encerramento', 'resultado', 'previsao-zerar', 'premio', 'pagina', 'fiados', 'sistema'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const NOME_CATEGORIA: Record<Categoria, string> = {
  'monitorada-abertura': 'Monitorada entrou na abertura',
  'resumo-semanal': 'Resumo semanal das monitoradas',
  venda: 'Vendas',
  encerramento: 'Encerramento do concurso',
  resultado: 'Resultados',
  'previsao-zerar': 'Previsão de zerar',
  premio: 'Prêmios na lotérica',
  pagina: 'Posição na vitrine',
  fiados: 'Fiados a cobrar',
  sistema: 'Avisos do sistema',
};

/** Tela que a pessoa precisa poder abrir para receber a categoria (null = qualquer pessoa da conta). */
export const TELA_DA_CATEGORIA: Record<Categoria, string | null> = {
  'monitorada-abertura': 'monitoradas',
  'resumo-semanal': 'monitoradas',
  venda: 'minha-boloes',
  encerramento: 'minha-boloes',
  'previsao-zerar': 'minha-boloes',
  premio: 'minha-conferencia',
  pagina: 'minha-boloes',
  fiados: 'gestao-fiados',
  resultado: null,
  sistema: null,
};

/** Vendas: todas, só dos concursos que sorteiam hoje, só o resumo no encerramento, ou nada. */
export type ModoVendas = 'todas' | 'hoje' | 'encerramento' | 'nenhuma';
export const MODOS_VENDAS: readonly [ModoVendas, string][] = [
  ['hoje', 'Vendas de hoje (concursos que sorteiam hoje)'],
  ['todas', 'Todas as vendas'],
  ['encerramento', 'Só no encerramento (resumo do concurso)'],
  ['nenhuma', 'Nenhuma'],
];

export interface PreferenciasAparelho {
  vendas: ModoVendas;
  resultados: boolean;
  /** "Vai zerar" mantido por 45 min (ritmo atual esgota os seus bolões antes do fechamento). */
  previsaoZerar: boolean;
  premios: boolean;
  monitoradas: boolean;
  resumoSemanal: boolean;
  /** Seu bolão mudou de página na vitrine (e a 1ª posição logo depois de entrar). */
  paginas: boolean;
  /** Fiados vencidos a cobrar hoje (Gestão da loja), uma vez por dia às 09:00. */
  fiados: boolean;
  /** Prêmio mínimo (R$) para avisar no aparelho; 0 = todos. */
  premioMinimo: number;
  /** Em quais escopos a mudança de página avisa (ao menos um). */
  paginaEscopos: EscopoPagina[];
  /** Avisar quando o bolão sobe, cai ou os dois. */
  paginaDirecao: DirecaoPagina;
}

export type EscopoPagina = 'cidade' | 'uf' | 'brasil';
export type DirecaoPagina = 'ambos' | 'subir' | 'cair';
export const ESCOPOS_PAGINA: readonly EscopoPagina[] = ['cidade', 'uf', 'brasil'];
export const DIRECOES_PAGINA: readonly [DirecaoPagina, string][] = [
  ['ambos', 'subir ou cair'],
  ['subir', 'só quando subir'],
  ['cair', 'só quando cair'],
];

export const PREFERENCIAS_PADRAO: PreferenciasAparelho = { vendas: 'encerramento', resultados: true, previsaoZerar: true, premios: true, monitoradas: true, resumoSemanal: true, paginas: true, fiados: true, premioMinimo: 0, paginaEscopos: ['cidade', 'uf', 'brasil'], paginaDirecao: 'ambos' };

export function lerPreferencias(x: unknown): PreferenciasAparelho {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const bool = (k: keyof PreferenciasAparelho) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : (PREFERENCIAS_PADRAO[k] as boolean));
  return {
    vendas: MODOS_VENDAS.some(([m]) => m === o.vendas) ? (o.vendas as ModoVendas) : PREFERENCIAS_PADRAO.vendas,
    resultados: bool('resultados'),
    previsaoZerar: bool('previsaoZerar'),
    premios: bool('premios'),
    monitoradas: bool('monitoradas'),
    resumoSemanal: bool('resumoSemanal'),
    paginas: bool('paginas'),
    fiados: bool('fiados'),
    premioMinimo: (() => {
      const n = Number(o.premioMinimo);
      return Number.isFinite(n) && n > 0 ? Math.min(1e9, Math.round(n * 100) / 100) : 0;
    })(),
    paginaEscopos: (() => {
      const lista = Array.isArray(o.paginaEscopos) ? ESCOPOS_PAGINA.filter((e) => (o.paginaEscopos as unknown[]).includes(e)) : [];
      return lista.length ? lista : [...PREFERENCIAS_PADRAO.paginaEscopos];
    })(),
    paginaDirecao: DIRECOES_PAGINA.some(([d]) => d === o.paginaDirecao) ? (o.paginaDirecao as DirecaoPagina) : PREFERENCIAS_PADRAO.paginaDirecao,
  };
}

export interface AlertaAviso {
  /** Chave única por pessoa: o mesmo alerta nunca chega duas vezes. */
  chave: string;
  categoria: Categoria;
  titulo: string;
  corpo: string;
  url: string;
  em: Date;
  /** Lotérica a que o alerta se refere (colaborador restrito a lojas só recebe as dele). */
  lotericaCodigo?: string;
  /** Venda de concurso que sorteia hoje (preferência "vendas de hoje"). */
  hoje?: boolean;
  /** Valor do prêmio (R$), para o mínimo configurado no aparelho. */
  valor?: number;
  /** Mudança de página: em que escopos e para que lado (filtro por aparelho). */
  mudancas?: { escopo: EscopoPagina; subiu: boolean }[];
}

/** Este aparelho recebe push deste alerta? (A central recebe tudo que a pessoa pode ver.) */
export function aparelhoAceita(p: PreferenciasAparelho, a: Pick<AlertaAviso, 'categoria' | 'hoje' | 'valor' | 'mudancas'>): boolean {
  switch (a.categoria) {
    case 'monitorada-abertura':
      return p.monitoradas;
    case 'resumo-semanal':
      return p.resumoSemanal;
    case 'venda':
      return p.vendas === 'todas' || (p.vendas === 'hoje' && !!a.hoje);
    case 'encerramento':
      return p.vendas !== 'nenhuma';
    case 'resultado':
      return p.resultados;
    case 'previsao-zerar':
      return p.previsaoZerar;
    case 'premio':
      return p.premios && (a.valor === undefined || a.valor >= p.premioMinimo);
    case 'pagina':
      // sem `mudancas` = a 1ª posição do bolão (sempre vai, se a categoria estiver ligada)
      return p.paginas && (!a.mudancas || a.mudancas.some((m) => p.paginaEscopos.includes(m.escopo) && (p.paginaDirecao === 'ambos' || (p.paginaDirecao === 'subir') === m.subiu)));
    case 'fiados':
      return p.fiados;
    case 'sistema':
      return true;
  }
}

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const nomeMod = (m: ModalidadeSlug) => MODALIDADES[m]?.nome ?? m;
const pontos = (n: number) => new Intl.NumberFormat('pt-BR').format(n);
const curta = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

// ---------------------------------------------------------------- abertura das monitoradas

export interface BolaoNaAbertura {
  loterica: LotericaRef;
  aberturaId: string;
  modalidade: ModalidadeSlug;
  concurso: number;
  t0: Date;
  entrouEm: Date;
  posUf?: number | null;
  posCidade?: number | null;
}

/**
 * Push "monitorada entrou na abertura": o 1º bolão de cada lotérica monitorada em cada abertura,
 * dentro de [T0, T0 + janela]. Recebe os bolões novos das monitoradas (em qualquer ordem).
 */
export function alertasDeAbertura(boloes: readonly BolaoNaAbertura[], janelaMin = 30, porPagina = 30): AlertaAviso[] {
  const primeiro = new Map<string, BolaoNaAbertura>();
  for (const b of boloes) {
    const atraso = b.entrouEm.getTime() - b.t0.getTime();
    if (atraso < 0 || atraso > janelaMin * 60_000) continue;
    const k = `${b.aberturaId}|${b.loterica.codigoCaixa}`;
    const atual = primeiro.get(k);
    if (!atual || b.entrouEm.getTime() < atual.entrouEm.getTime()) primeiro.set(k, b);
  }
  return [...primeiro.values()]
    .sort((a, b) => a.entrouEm.getTime() - b.entrouEm.getTime())
    .map((b) => {
      const s = Math.round((b.entrouEm.getTime() - b.t0.getTime()) / 1000);
      const atraso = s < 60 ? `+${s} s` : `+${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
      const pos = b.posUf ? `, ${b.posUf}º em ${b.loterica.uf} (pág. ${Math.ceil(b.posUf / porPagina)})` : '';
      return {
        chave: `abertura:${b.aberturaId}:${b.loterica.codigoCaixa}`,
        categoria: 'monitorada-abertura' as const,
        titulo: `${b.loterica.nome} entrou na abertura`,
        corpo: `${nomeMod(b.modalidade)} ${b.concurso}: 1º bolão às ${horaSP(b.entrouEm)} (${atraso})${pos}.`,
        url: `/aberturas/${b.aberturaId}`,
        em: b.entrouEm,
        lotericaCodigo: b.loterica.codigoCaixa,
      };
    });
}

// ---------------------------------------------------------------- vendas, encerramento, zerar

export interface VendaParaAlerta {
  loterica: LotericaRef;
  modalidade: ModalidadeSlug;
  concurso: number;
  bolaoId: string;
  cotas: number;
  /** Valor recebido (com tarifa). */
  valor: number;
  em: Date;
  /** O concurso sorteia hoje (dia SP do alerta). */
  sorteiaHoje: boolean;
  /** Id do evento de venda no banco: a chave usa o maior, e um reinício do worker não repete o alerta. */
  eventoId?: number;
}

/** Junta as vendas de uma rodada: um alerta por loja (e por "hoje x outros dias"). */
export function alertasDeVendas(vendas: readonly VendaParaAlerta[], ate: Date): AlertaAviso[] {
  const grupos = new Map<string, VendaParaAlerta[]>();
  for (const v of vendas) {
    if (v.cotas <= 0) continue;
    const k = `${v.loterica.codigoCaixa}|${v.sorteiaHoje ? 1 : 0}`;
    grupos.set(k, [...(grupos.get(k) ?? []), v]);
  }
  // uma rodada = um instante (o worker junta as vendas desde a rodada anterior)
  const instante = ate.toISOString();
  return [...grupos.entries()].map(([k, vs]) => {
    const l = vs[0]!.loterica;
    const cotas = vs.reduce((s, v) => s + v.cotas, 0);
    const valor = vs.reduce((s, v) => s + v.valor, 0);
    const boloes = new Set(vs.map((v) => v.bolaoId)).size;
    const concursos = [...new Set(vs.map((v) => `${nomeMod(v.modalidade)} ${v.concurso}`))];
    const ids = vs.map((v) => v.eventoId).filter((x): x is number => typeof x === 'number');
    return {
      chave: `vendas:${k.replace('|', ':')}:${ids.length ? `e${Math.max(...ids)}` : instante}`,
      categoria: 'venda' as const,
      titulo: `${l.nome}: ${cotas} ${cotas === 1 ? 'cota vendida' : 'cotas vendidas'}`,
      corpo: `${moeda.format(valor)} em ${boloes} ${boloes === 1 ? 'bolão' : 'bolões'} (${concursos.slice(0, 3).join(', ')}${concursos.length > 3 ? '…' : ''}).`,
      url: '/minha/boloes',
      em: ate,
      lotericaCodigo: l.codigoCaixa,
      hoje: vs[0]!.sorteiaHoje,
    };
  });
}

export function alertaEncerramento(r: { loterica: LotericaRef; modalidade: ModalidadeSlug; concurso: number; boloes: number; cotasTotal: number; cotasVendidas: number; sobra: number; em: Date }): AlertaAviso {
  const pct = r.cotasTotal ? Math.round((r.cotasVendidas / r.cotasTotal) * 100) : 0;
  return {
    chave: `encerramento:${r.modalidade}-${r.concurso}:${r.loterica.codigoCaixa}`,
    categoria: 'encerramento',
    titulo: `${nomeMod(r.modalidade)} ${r.concurso} encerrou: ${pct}% vendido`,
    corpo: `${r.loterica.nome}: ${r.cotasVendidas} de ${r.cotasTotal} cotas em ${r.boloes} ${r.boloes === 1 ? 'bolão' : 'bolões'}; sobra ${moeda.format(r.sobra)}.`,
    url: '/minha/financeiro',
    em: r.em,
    lotericaCodigo: r.loterica.codigoCaixa,
  };
}

/**
 * Pelo ritmo da última hora, as cotas que restam acabam antes do fechamento? Só vale nas `janelaH` horas finais
 * (padrão 6, prompt mestre v2): antes disso o ritmo de uma hora diz pouco sobre o fechamento.
 */
export function vaiZerar(o: { restantes: number; vendidasUltimaHora: number; fechaEm: Date; agora: Date }, janelaH: number = LIMITES_ALERTA_ZERAR.janelaH): { zera: boolean; horas: number | null } {
  const horasAteFechar = (o.fechaEm.getTime() - o.agora.getTime()) / 3_600_000;
  if (o.restantes <= 0 || o.vendidasUltimaHora <= 0 || horasAteFechar <= 0 || horasAteFechar > janelaH) return { zera: false, horas: null };
  const horas = o.restantes / o.vendidasUltimaHora;
  return { zera: horas <= horasAteFechar, horas };
}

export interface EstadoZerar {
  desde: number | null;
  avisado: boolean;
}

/** A previsão precisa se MANTER por 45 min seguidos (configurável) para avisar (uma vez por concurso). */
export function acompanharZerar(e: EstadoZerar | undefined, zera: boolean, agora: Date, manterMin: number = LIMITES_ALERTA_ZERAR.manterMin): { estado: EstadoZerar; avisar: boolean } {
  const atual = e ?? { desde: null, avisado: false };
  if (!zera) return { estado: { desde: null, avisado: atual.avisado }, avisar: false };
  const desde = atual.desde ?? agora.getTime();
  const avisar = !atual.avisado && agora.getTime() - desde >= manterMin * 60_000;
  return { estado: { desde, avisado: atual.avisado || avisar }, avisar };
}

/** Quantas vezes o mesmo aviso acertou nos concursos fechados da loteria (`acertoDoAlertaZerar`). */
export interface AcertoAnterior {
  concursos: number;
  avisos: number;
  acertos: number;
}

/**
 * "Antes, este aviso acertou 5 de 7 vezes (últimos 12 concursos)." Sem concursos fechados, nada; sem nenhum aviso
 * refeito, diz que não teria saído (a pessoa sabe que é raro).
 */
export function textoAcertoZerar(a: AcertoAnterior | null | undefined): string | null {
  if (!a || a.concursos === 0) return null;
  const ult = `${a.concursos === 1 ? 'último concurso' : `últimos ${a.concursos} concursos`}`;
  if (a.avisos === 0) return `Nos ${ult} este aviso não teria saído.`;
  return `Antes, este aviso acertou ${a.acertos} de ${a.avisos} ${a.avisos === 1 ? 'vez' : 'vezes'} (${ult}).`;
}

const comAcerto = (corpo: string, a: AcertoAnterior | null | undefined) => {
  const t = textoAcertoZerar(a);
  return t ? `${corpo} ${t}` : corpo;
};

export function alertaZerar(r: { loterica: LotericaRef; modalidade: ModalidadeSlug; concurso: number; restantes: number; horas: number; agora: Date; manterMin?: number; acerto?: AcertoAnterior | null }): AlertaAviso {
  const fim = new Date(r.agora.getTime() + r.horas * 3_600_000);
  return {
    chave: `zerar:${r.modalidade}-${r.concurso}:${r.loterica.codigoCaixa}`,
    categoria: 'previsao-zerar',
    titulo: `${nomeMod(r.modalidade)} ${r.concurso}: seus bolões devem zerar`,
    corpo: comAcerto(`${r.loterica.nome}: no ritmo da última hora, as ${r.restantes} cotas que restam acabam por volta das ${horaSP(fim).slice(0, 5)} (previsão mantida há ${r.manterMin ?? LIMITES_ALERTA_ZERAR.manterMin} min). Hora de subir mais?`, r.acerto),
    url: '/minha/boloes',
    em: r.agora,
    lotericaCodigo: r.loterica.codigoCaixa,
  };
}

// ---------------------------------------------------------------- resultados e prêmios

/**
 * Resultado novo. Com `dataSorteio` (AAAA-MM-DD) e `paraMidias`, o aviso é o de "arte pronta": leva a Mídias já no
 * dia e na loteria do resultado (arte e vídeo para postar). Quem não abre Mídias recebe o mesmo aviso (mesma chave,
 * uma notificação por pessoa) com o link da Conferência.
 */
export function alertaResultado(r: { modalidade: ModalidadeSlug; concurso: number; dezenas: readonly number[]; acumulou?: boolean | null; em: Date; dataSorteio?: string | null; paraMidias?: boolean }): AlertaAviso {
  const dz = r.dezenas.map((d) => String(d).padStart(2, '0')).join(' ');
  const midias = r.paraMidias && r.modalidade !== 'loteca';
  const dia = r.dataSorteio && /^\d{4}-\d{2}-\d{2}$/.test(r.dataSorteio) ? r.dataSorteio : diaSP(r.em);
  return {
    chave: `resultado:${r.modalidade}-${r.concurso}`,
    categoria: 'resultado',
    titulo: `Resultado ${nomeMod(r.modalidade)} ${r.concurso}`,
    corpo: `${dz}${r.acumulou ? ' · acumulou' : ''}${midias ? ' · arte e vídeo prontos para postar' : ''}`,
    url: midias ? `/minha/midias?dia=${dia}&vmod=${r.modalidade}#resultado` : '/minha/conferencia',
    em: r.em,
  };
}

/**
 * Fiados a cobrar hoje (Gestão da loja): um aviso por loja e dia com os vencidos até hoje que ainda não foram
 * cobrados hoje (`cobrancaDoDia`). Sem nome nem telefone do cliente no texto (o push passa por serviços de
 * terceiros): só quantos, o total e o maior atraso; os nomes ficam na tela de Fiados.
 */
export function alertaFiados(loja: { codigo: string; nome: string }, itens: readonly { saldo: number; diasAtraso: number; cobradoHoje: boolean }[], agora: Date): AlertaAviso | null {
  const pendentes = itens.filter((i) => !i.cobradoHoje && i.saldo > 0);
  if (!pendentes.length) return null;
  const n = pendentes.length;
  const total = pendentes.reduce((s, i) => s + Math.round(i.saldo * 100), 0) / 100;
  const atraso = Math.max(...pendentes.map((i) => i.diasAtraso));
  const quando = atraso > 0 ? `o mais atrasado venceu há ${atraso} ${atraso === 1 ? 'dia' : 'dias'}` : n === 1 ? 'vence hoje' : 'vencem hoje';
  return {
    chave: `fiados:${loja.codigo}:${diaSP(agora)}`,
    categoria: 'fiados',
    titulo: `${loja.nome}: ${n} ${n === 1 ? 'fiado' : 'fiados'} para cobrar hoje`,
    corpo: `${moeda.format(total)} no total · ${quando}.`,
    url: `/gestao/fiados?loja=${encodeURIComponent(loja.codigo)}`,
    em: agora,
    lotericaCodigo: loja.codigo,
  };
}

export function alertaPremio(r: { loterica: LotericaRef; modalidade: ModalidadeSlug; concurso: number; bolaoId: string; faixa: string; premioTotal: number; premioLoterica: number; em: Date }): AlertaAviso {
  return {
    chave: `premio:${r.bolaoId}`,
    categoria: 'premio',
    titulo: `Saiu prêmio na ${r.loterica.nome}!`,
    corpo: `${nomeMod(r.modalidade)} ${r.concurso}: ${r.faixa}, ${moeda.format(r.premioTotal)} no bolão${r.premioLoterica > 0 ? ` (${moeda.format(r.premioLoterica)} das cotas que sobraram)` : ''}.`,
    url: '/minha/conferencia',
    em: r.em,
    lotericaCodigo: r.loterica.codigoCaixa,
    valor: r.premioTotal,
  };
}

/** Prêmio na loja pela lista oficial de ganhadores da CAIXA (só quando ela informa a lotérica). */
export function alertaPremioOficial(r: { loterica: LotericaRef; modalidade: ModalidadeSlug; concurso: number; ganhadores: number; descricao: string; valor: number | null; em: Date }): AlertaAviso {
  return {
    chave: `premio-oficial:${r.modalidade}-${r.concurso}:${r.loterica.codigoCaixa}`,
    categoria: 'premio',
    titulo: `Saiu aqui! ${nomeMod(r.modalidade)} ${r.concurso}`,
    corpo: `${r.loterica.nome}: ${r.ganhadores > 1 ? `${r.ganhadores} apostas ganharam` : 'uma aposta ganhou'} ${r.descricao}${r.valor ? ` (${moeda.format(r.valor)})` : ''}, pela lista oficial de ganhadores da CAIXA. Que tal a arte "Saiu aqui!"?`,
    url: '/minha/midias',
    em: r.em,
    lotericaCodigo: r.loterica.codigoCaixa,
    ...(r.valor ? { valor: r.valor } : {}),
  };
}

// ---------------------------------------------------------------- posição na vitrine

export interface PaginasBolao {
  cidade: number;
  uf: number;
  brasil: number;
}

export interface EstadoPagina {
  /** Páginas do último aviso (ou da 1ª leitura). */
  paginas: PaginasBolao;
  avisadoEm: number;
}

/**
 * Seu bolão mudou de página? Compara com as páginas do último aviso; no máximo 1 aviso a cada 30 min por bolão
 * (o que mudar nesse meio-tempo sai junto no próximo). 1ª leitura = só guarda (a entrada tem aviso próprio).
 */
export function acompanharPagina(e: EstadoPagina | undefined, atual: PaginasBolao, agora: Date, intervaloMin = 30): { estado: EstadoPagina; avisar: { de: PaginasBolao; para: PaginasBolao } | null } {
  if (!e) return { estado: { paginas: atual, avisadoEm: agora.getTime() }, avisar: null };
  const mudou = e.paginas.cidade !== atual.cidade || e.paginas.uf !== atual.uf || e.paginas.brasil !== atual.brasil;
  if (!mudou || agora.getTime() - e.avisadoEm < intervaloMin * 60_000) return { estado: e, avisar: null };
  return { estado: { paginas: atual, avisadoEm: agora.getTime() }, avisar: { de: e.paginas, para: atual } };
}

const seta = (de: number, para: number) => (para < de ? `subiu da pág. ${de} para a ${para}` : `desceu da pág. ${de} para a ${para}`);

export function alertaMudouPagina(r: { loterica: LotericaRef; modalidade: ModalidadeSlug; concurso: number; bolaoId: string; formato: string; de: PaginasBolao; para: PaginasBolao; em: Date }): AlertaAviso {
  const partes: string[] = [];
  if (r.de.cidade !== r.para.cidade) partes.push(`na cidade ${seta(r.de.cidade, r.para.cidade)}`);
  if (r.de.uf !== r.para.uf) partes.push(`no estado ${seta(r.de.uf, r.para.uf)}`);
  if (r.de.brasil !== r.para.brasil) partes.push(`no Brasil ${seta(r.de.brasil, r.para.brasil)}`);
  const subiu = r.para.uf < r.de.uf || (r.para.uf === r.de.uf && r.para.brasil < r.de.brasil);
  const mudancas = ESCOPOS_PAGINA.filter((e) => r.de[e] !== r.para[e]).map((e) => ({ escopo: e, subiu: r.para[e] < r.de[e] }));
  return {
    mudancas,
    chave: `pagina:${r.bolaoId}:${r.em.getTime()}`,
    categoria: 'pagina',
    titulo: `${nomeMod(r.modalidade)} ${r.concurso}: seu bolão ${subiu ? 'subiu' : 'desceu'} na vitrine`,
    corpo: `${r.loterica.nome}, ${r.formato}: ${partes.join('; ')}.`,
    url: '/minha/boloes',
    em: r.em,
    lotericaCodigo: r.loterica.codigoCaixa,
  };
}

/** A 1ª posição do bolão, logo depois de ele aparecer na vitrine (uma vez por bolão). */
export function alertaPrimeiraPosicao(r: { loterica: LotericaRef; modalidade: ModalidadeSlug; concurso: number; bolaoId: string; formato: string; posicao: { cidade: number; uf: number; brasil: number }; em: Date }, porPagina = 30): AlertaAviso {
  const pg = (n: number) => Math.ceil(n / porPagina);
  return {
    chave: `posicao:${r.bolaoId}`,
    categoria: 'pagina',
    titulo: `${nomeMod(r.modalidade)} ${r.concurso}: seu bolão entrou na vitrine`,
    corpo: `${r.loterica.nome}, ${r.formato}: ${pontos(r.posicao.cidade)}º na cidade (pág. ${pg(r.posicao.cidade)}), ${pontos(r.posicao.uf)}º no estado (pág. ${pg(r.posicao.uf)}), ${pontos(r.posicao.brasil)}º no Brasil (pág. ${pg(r.posicao.brasil)}).`,
    url: '/minha/boloes',
    em: r.em,
    lotericaCodigo: r.loterica.codigoCaixa,
  };
}

// ---------------------------------------------------------------- "vai zerar" do mercado (sinal forte)

export const ZERAR_FORTE = { janelaH: LIMITES_ALERTA_ZERAR.janelaH, prazoCadastroMin: LIMITES_ALERTA_ZERAR.prazoCadastroMin, margem: LIMITES_ALERTA_ZERAR.margem } as const;

/**
 * Sinal forte de que o concurso inteiro vai zerar: faltam até 6 h para o fechamento (prompt v2; antes eram 3 h),
 * ainda dá tempo de cadastrar bolão (mais de 1 h), e no ritmo da última hora do MERCADO o que está à venda acaba
 * com folga (em até 70% do tempo que resta). Bom momento para abrir mais bolão. Limites em RADAR_LIMITES_ZERAR.
 */
export function sinalForteZerar(o: { restantes: number; vendidasUltimaHora: number; fechaEm: Date; agora: Date }, l: { janelaH: number; prazoCadastroMin: number; margem: number } = ZERAR_FORTE): { forte: boolean; horas: number | null } {
  const horasAteFechar = (o.fechaEm.getTime() - o.agora.getTime()) / 3_600_000;
  if (horasAteFechar > l.janelaH || horasAteFechar * 60 <= l.prazoCadastroMin) return { forte: false, horas: null };
  if (o.restantes <= 0 || o.vendidasUltimaHora <= 0) return { forte: false, horas: null };
  const horas = o.restantes / o.vendidasUltimaHora;
  return { forte: horas <= horasAteFechar * l.margem, horas };
}

export function alertaZerarForte(r: { modalidade: ModalidadeSlug; concurso: number; restantes: number; horas: number; fechaEm: Date; agora: Date; acerto?: AcertoAnterior | null }): AlertaAviso {
  const fim = new Date(r.agora.getTime() + r.horas * 3_600_000);
  return {
    chave: `zerar-forte:${r.modalidade}-${r.concurso}`,
    categoria: 'previsao-zerar',
    titulo: `${nomeMod(r.modalidade)} ${r.concurso} deve zerar: bom momento para abrir bolão`,
    corpo: comAcerto(`No ritmo da última hora, as ${pontos(r.restantes)} cotas à venda na vitrine acabam por volta das ${horaSP(fim).slice(0, 5)}, antes do fechamento (${horaSP(r.fechaEm).slice(0, 5)}). Ainda dá tempo de cadastrar.`, r.acerto),
    url: '/mercado/vai-zerar',
    em: r.agora,
  };
}

// ---------------------------------------------------------------- resumo semanal (segunda 08:00)

/** Segunda-feira 08:00 (SP) da semana de `agora` e a semana anterior (a que o resumo cobre). */
export function resumoSemanalDevido(agora: Date): { devido: boolean; semana: string; enviarEm: Date } {
  const segunda = semanaSP(agora);
  const enviarEm = noDiaSP(segunda, 8, 0);
  return { devido: agora.getTime() >= enviarEm.getTime(), semana: somarDias(segunda, -7), enviarEm };
}

export function alertaResumoSemanal(semana: string, linhas: readonly { loterica: LotericaRef; m: MetricaSemanal }[], em: Date): AlertaAviso | null {
  if (!linhas.length) return null;
  const fim = somarDias(semana, 6);
  const ordem = [...linhas].sort((a, b) => b.m.participacoes - a.m.participacoes || (a.m.atrasoMedianoS ?? 1e9) - (b.m.atrasoMedianoS ?? 1e9));
  const frase = ({ loterica, m }: { loterica: LotericaRef; m: MetricaSemanal }) =>
    m.participacoes
      ? `${loterica.nome}: abriu ${m.participacoes}/${m.aberturasOcorridas} aberturas em ${m.dias.length} dias, atraso mediano ${m.atrasoMedianoS === null ? '—' : `+${Math.round(m.atrasoMedianoS)} s`}, pág. 1 em ${m.pctPagina1 === null ? '—' : `${Math.round(m.pctPagina1 * 100)}%`}`
      : `${loterica.nome}: não abriu`;
  const abriram = linhas.filter((l) => l.m.participacoes > 0).length;
  return {
    chave: `resumo:${semana}`,
    categoria: 'resumo-semanal',
    titulo: `Resumo da semana ${curta(semana)} a ${curta(fim)}: ${abriram} de ${linhas.length} monitoradas abriram`,
    corpo: ordem.slice(0, 4).map(frase).join(' · ') + (ordem.length > 4 ? ` · e mais ${pontos(ordem.length - 4)}` : ''),
    url: `/monitoradas?semana=${semana}`,
    em,
  };
}

/** Dia da semana do resumo (1 = segunda) e hora: para a tela explicar quando chega. */
export const RESUMO_SEMANAL = { isodow: 1, hora: '08:00' } as const;

/** A venda é de um concurso que sorteia hoje? (dia SP do sorteio = dia SP de agora) */
export function sorteiaHoje(sorteioEm: Date | null | undefined, agora: Date): boolean {
  return !!sorteioEm && diaSP(sorteioEm) === diaSP(agora);
}

export const ehSegunda = (agora: Date) => isodowDoDia(diaSP(agora)) === 1;

// ---------------------------------------------------------------- abas da central

export type AbaCentral = 'todas' | 'vendas' | 'resultados' | 'encerrados' | 'avisos';
export const ABAS_CENTRAL: readonly [AbaCentral, string][] = [
  ['todas', 'Todas'],
  ['vendas', 'Vendas'],
  ['resultados', 'Resultados'],
  ['encerrados', 'Encerrados'],
  ['avisos', 'Avisos'],
];
const CATEGORIAS_DA_ABA: Record<Exclude<AbaCentral, 'todas'>, readonly Categoria[]> = {
  vendas: ['venda', 'previsao-zerar', 'pagina'],
  resultados: ['resultado', 'premio'],
  encerrados: ['encerramento'],
  avisos: ['sistema', 'monitorada-abertura', 'resumo-semanal', 'fiados'],
};
export const lerAbaCentral = (v: string | null | undefined): AbaCentral => (ABAS_CENTRAL.some(([a]) => a === v) ? (v as AbaCentral) : 'todas');

/** Notificações da aba (categoria desconhecida só aparece em "todas"). */
export function naAba<T extends { categoria: string }>(lista: readonly T[], aba: AbaCentral): T[] {
  if (aba === 'todas') return [...lista];
  const cats = CATEGORIAS_DA_ABA[aba] as readonly string[];
  return lista.filter((n) => cats.includes(n.categoria));
}

/**
 * Concorrente monitorado mudou de padrão na abertura (ex.: começou a abrir na terça). Uma notificação por
 * lotérica e semana, com todas as mudanças dela; a chave inclui a semana e as mudanças, então a mesma mudança
 * não chega de novo na mesma semana.
 */
export function alertaMudancaPadrao(loterica: LotericaRef, mudancas: readonly MudancaPadrao[], agora: Date): AlertaAviso | null {
  if (!mudancas.length) return null;
  const tipos = mudancas.map((m) => `${m.tipo}${m.isodow ?? ''}`).join('+');
  return {
    chave: `padrao:${loterica.codigoCaixa}:${semanaSP(agora)}:${tipos}`,
    categoria: 'monitorada-abertura',
    titulo: `${loterica.nome} mudou o padrão de abertura`,
    corpo: `${mudancas.map((m) => m.texto).join('; ')}.`.replace(/^./, (c) => c.toUpperCase()),
    url: `/lotericas/${encodeURIComponent(loterica.codigoCaixa)}`,
    em: agora,
    lotericaCodigo: loterica.codigoCaixa,
  };
}
