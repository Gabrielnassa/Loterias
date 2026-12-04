import { LIMITES_ALERTA_ZERAR, type LimitesAlertaZerar } from '../mercado/vai-zerar';
import { disponiveisEm, type BolaoMercado } from '../mercado/vitrine';
import { acompanharZerar, sinalForteZerar, vaiZerar } from './alertas';

/**
 * "Acertou X de Y": o alerta "pode zerar" refeito nos concursos JÁ FECHADOS da loteria, com a mesma regra do worker
 * (ritmo da última hora nas `janelaH` horas finais, mantido `manterMin` minutos; o do mercado também com a folga e o
 * prazo para cadastrar). Acertou = depois do aviso, vendeu ao menos as cotas que estavam à venda na hora do aviso
 * (é o que o aviso promete: "as N cotas acabam antes do fechamento"). Bolões que entram depois também contam nas
 * vendas, como contariam para quem recebeu o aviso.
 */
export interface PontoZerar {
  /** Instante (ms). */
  t: number;
  /** Cotas à venda em t. */
  restantes: number;
  /** Cotas vendidas acumuladas até t (desde o começo da série). */
  vendidas: number;
}

export interface SerieZerar {
  chave: string;
  fechaEm: number;
  /** Em ordem de tempo; o último ponto é antes do fechamento. */
  pontos: readonly PontoZerar[];
}

export interface AvisoRefeito {
  chave: string;
  fechaEm: number;
  avisouEm: number;
  restantes: number;
  vendidasDepois: number;
  acertou: boolean;
}

export interface AcertoZerar {
  /** Concursos fechados olhados. */
  concursos: number;
  /** Em quantos o aviso teria saído. */
  avisos: number;
  acertos: number;
  itens: AvisoRefeito[];
}

export const PASSO_ACERTO_MIN = 5;

/**
 * Série de um concurso fechado a partir da história dos bolões (todos = mercado; `loja` = só os bolões da loja):
 * um ponto a cada `passoMin` da hora antes da janela do alerta até o fechamento (exclusive). Vendidas = queda de
 * disponíveis desde a entrada; sumir antes de fechar = vendeu o resto (como em todo o Mercado).
 */
export function serieZerar(chave: string, fechaEm: number, boloes: readonly BolaoMercado[], o: { janelaH?: number; passoMin?: number; loja?: string | null } = {}): SerieZerar {
  const passo = (o.passoMin ?? PASSO_ACERTO_MIN) * 60_000;
  const inicio = fechaEm - ((o.janelaH ?? LIMITES_ALERTA_ZERAR.janelaH) + 1) * 3_600_000;
  const bs = o.loja ? boloes.filter((b) => b.loterica.codigoCaixa === o.loja) : boloes;
  const pontos: PontoZerar[] = [];
  if (!bs.length) return { chave, fechaEm, pontos };
  for (let t = inicio; t < fechaEm; t += passo) {
    let restantes = 0;
    let vendidas = 0;
    for (const b of bs) {
      const d = disponiveisEm(b, t);
      if (d === null) continue;
      restantes += d;
      vendidas += b.disponiveisNaEntrada - d;
    }
    pontos.push({ t, restantes, vendidas });
  }
  return { chave, fechaEm, pontos };
}

/** Refaz o alerta em cada série e conta os acertos. `regra` 'loja' = "seus bolões devem zerar"; 'mercado' = sinal forte. */
export function acertoDoAlertaZerar(series: readonly SerieZerar[], o: { regra: 'loja' | 'mercado'; limites?: LimitesAlertaZerar }): AcertoZerar {
  const l = o.limites ?? LIMITES_ALERTA_ZERAR;
  const itens: AvisoRefeito[] = [];
  let concursos = 0;
  for (const s of series) {
    const ps = s.pontos;
    if (!ps.length) continue;
    concursos++;
    const final = ps[ps.length - 1]!;
    let estado: Parameters<typeof acompanharZerar>[0];
    let antes = 0;
    for (const p of ps) {
      // ponto de uma hora antes (o mais recente até t − 1 h)
      while (antes + 1 < ps.length && ps[antes + 1]!.t <= p.t - 3_600_000) antes++;
      if (ps[antes]!.t > p.t - 3_600_000) continue;
      const ultimaHora = p.vendidas - ps[antes]!.vendidas;
      const entrada = { restantes: p.restantes, vendidasUltimaHora: ultimaHora, fechaEm: new Date(s.fechaEm), agora: new Date(p.t) };
      const sinal = o.regra === 'loja' ? vaiZerar(entrada, l.janelaH).zera : sinalForteZerar(entrada, l).forte;
      const r = acompanharZerar(estado, sinal, new Date(p.t), l.manterMin);
      estado = r.estado;
      if (!r.avisar) continue;
      const vendidasDepois = final.vendidas - p.vendidas;
      itens.push({ chave: s.chave, fechaEm: s.fechaEm, avisouEm: p.t, restantes: p.restantes, vendidasDepois, acertou: vendidasDepois >= p.restantes });
      break;
    }
  }
  return { concursos, avisos: itens.length, acertos: itens.filter((i) => i.acertou).length, itens };
}

/**
 * A mesma série montada a partir de somas por faixa de tempo (o banco agrega e manda pouco): `k` = índice do 1º
 * ponto em que a coisa já aconteceu (ponto k = inicio + k x passo; k = n = depois do último ponto). `entradas`: cotas
 * disponíveis AGORA (no fim) dos bolões que entraram até a faixa k; `eventos`: vendas (+) e devoluções (−) por faixa
 * do evento e faixa da entrada do bolão, só dentro da série. À venda em k = disponíveis no fim dos que já tinham
 * entrado + o que eles ainda iam vender depois de k.
 */
export function serieDasFaixas(o: {
  chave: string;
  fechaEm: number;
  inicio: number;
  passoMin: number;
  entradas: readonly { k: number; cotas: number }[];
  eventos: readonly { kEvento: number; kEntrada: number; cotas: number }[];
}): SerieZerar {
  const passo = o.passoMin * 60_000;
  const n = Math.max(0, Math.ceil((o.fechaEm - o.inicio) / passo));
  if (!o.entradas.length) return { chave: o.chave, fechaEm: o.fechaEm, pontos: [] };
  const faixa = (k: number) => Math.min(n, Math.max(0, k));
  const entrou = new Array<number>(n + 1).fill(0);
  const vendeuEm = new Array<number>(n + 1).fill(0);
  const vendeuDeQuemEntrouEm = new Array<number>(n + 1).fill(0);
  for (const e of o.entradas) entrou[faixa(e.k)]! += e.cotas;
  for (const e of o.eventos) {
    vendeuEm[faixa(e.kEvento)]! += e.cotas;
    vendeuDeQuemEntrouEm[faixa(e.kEntrada)]! += e.cotas;
  }
  const pontos: PontoZerar[] = [];
  let dispFim = 0;
  let vendidas = 0;
  let deQuemJaEntrou = 0;
  for (let k = 0; k < n; k++) {
    dispFim += entrou[k]!;
    vendidas += vendeuEm[k]!;
    deQuemJaEntrou += vendeuDeQuemEntrouEm[k]!;
    // vendas depois de k dos que já tinham entrado = (todas depois de k) − (as dos que ainda não tinham entrado)
    // = (total − vendidas) − (total − deQuemJaEntrou)
    pontos.push({ t: o.inicio + k * passo, restantes: dispFim + deQuemJaEntrou - vendidas, vendidas });
  }
  return { chave: o.chave, fechaEm: o.fechaEm, pontos };
}
