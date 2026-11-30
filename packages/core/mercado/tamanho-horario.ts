import { partesSP } from '../tempo/fuso';
import { centavos } from '../util/estatistica';
import { disponiveisEm, type BolaoMercado } from './vitrine';

/**
 * Vai zerar? › "Tamanho que vende" e "Horário de venda", sobre concursos JÁ FECHADOS da modalidade
 * (estimativa a partir das leituras da vitrine: venda = queda de disponíveis; sumir = vender o resto;
 * o que estava à venda no fechamento é sobra).
 */
export interface ConcursoFechado {
  chave: string;
  fechaEm: number;
  boloes: readonly BolaoMercado[];
}

/** Faixas de valor da cota (R$, sem tarifa) para o "tamanho que vende": (a, b], a 1ª inclui o zero. */
export const FAIXAS_TAMANHO: readonly [string, number, number][] = [
  ['até R$ 10', 0, 10],
  ['R$ 10-25', 10, 25],
  ['R$ 25-50', 25, 50],
  ['R$ 50-100', 50, 100],
  ['acima de R$ 100', 100, Infinity],
];

export function faixaTamanho(valorCota: number, faixas = FAIXAS_TAMANHO): string {
  return (faixas.find(([, a, b]) => valorCota <= b + 1e-9 && (a === 0 || valorCota > a + 1e-9)) ?? faixas.at(-1)!)[0];
}

export interface LinhaTamanho {
  faixa: string;
  boloes: number;
  cotas: number;
  cotasVendidas: number;
  /** Cotas vendidas / cotas colocadas. */
  pctVendido: number | null;
  /** Bolões que esgotaram antes do fechamento / bolões. */
  pctEsgotou: number | null;
  /** Sobra em R$ (valor base) e em % do R$ colocado na faixa. */
  valorSobra: number;
  pctSobraValor: number | null;
}

export interface TamanhoQueVende {
  concursos: number;
  linhas: LinhaTamanho[];
  /** Faixa com o maior % vendido entre as que têm ao menos `minimoBoloes` bolões. */
  melhor: string | null;
}

/** Sobra de cada bolão no fechamento (disponíveis no último instante antes de fechar). */
const sobraNoFechamento = (b: BolaoMercado, fechaEm: number) => disponiveisEm(b, fechaEm - 1) ?? 0;

export function tamanhoQueVende(concursos: readonly ConcursoFechado[], o: { faixas?: readonly [string, number, number][]; minimoBoloes?: number } = {}): TamanhoQueVende {
  const faixas = o.faixas ?? FAIXAS_TAMANHO;
  const minimo = o.minimoBoloes ?? 5;
  const acc = new Map(faixas.map(([f]) => [f, { boloes: 0, cotas: 0, vendidas: 0, esgotou: 0, valor: 0, valorSobra: 0 }]));
  for (const c of concursos) {
    for (const b of c.boloes) {
      if (b.entrouEm >= c.fechaEm) continue;
      const a = acc.get(faixaTamanho(b.valorCotaBase, faixas))!;
      const sobra = Math.min(b.cotasTotal, Math.max(0, sobraNoFechamento(b, c.fechaEm)));
      a.boloes += 1;
      a.cotas += b.cotasTotal;
      a.vendidas += b.cotasTotal - sobra;
      if (sobra === 0) a.esgotou += 1;
      a.valor += b.cotasTotal * b.valorCotaBase;
      a.valorSobra += sobra * b.valorCotaBase;
    }
  }
  const linhas: LinhaTamanho[] = faixas.map(([f]) => {
    const a = acc.get(f)!;
    return {
      faixa: f,
      boloes: a.boloes,
      cotas: a.cotas,
      cotasVendidas: a.vendidas,
      pctVendido: a.cotas ? a.vendidas / a.cotas : null,
      pctEsgotou: a.boloes ? a.esgotou / a.boloes : null,
      valorSobra: centavos(a.valorSobra),
      pctSobraValor: a.valor ? a.valorSobra / a.valor : null,
    };
  });
  const candidatas = linhas.filter((l) => l.boloes >= minimo && l.pctVendido !== null);
  const melhor = candidatas.length ? candidatas.reduce((m, l) => (l.pctVendido! > m.pctVendido! ? l : m)).faixa : null;
  return { concursos: concursos.length, linhas, melhor };
}

export interface HoraDeVenda {
  /** 1 = a última hora antes do fechamento; 24 = de 24 h a 23 h antes. */
  horasAntes: number;
  /** Hora do relógio (SP) em que essa hora começa, no concurso mais recente. */
  horaInicio: number;
  /** Média de cotas vendidas nessa hora por concurso. */
  cotasMedia: number;
  /** Parte das vendas das últimas `horas` horas que caiu nessa hora. */
  pct: number;
  forte: boolean;
}

export interface HorarioDeVenda {
  concursos: number;
  horas: HoraDeVenda[];
  /** As horas mais fortes (as 3 de maior venda média), da mais forte para a menos. */
  maisFortes: HoraDeVenda[];
  cotasTotalMedia: number;
}

/** Cada venda de um bolão: [instante ms, cotas]. Sumir antes do fechamento = vendeu o resto. */
function vendasDoBolao(b: BolaoMercado, fechaEm: number): [number, number][] {
  const out: [number, number][] = [];
  let d = b.disponiveisNaEntrada;
  for (const [t, v] of b.mudancas) {
    if (t >= fechaEm) break;
    if (b.saiuEm !== null && t >= b.saiuEm) break;
    if (v < d) out.push([t, d - v]);
    d = v;
  }
  if (b.saiuEm !== null && b.saiuEm < fechaEm && d > 0) out.push([b.saiuEm, d]);
  return out;
}

export function horarioDeVenda(concursos: readonly ConcursoFechado[], o: { horas?: number; fortes?: number } = {}): HorarioDeVenda {
  const horas = o.horas ?? 24;
  const soma = new Array<number>(horas).fill(0);
  for (const c of concursos) {
    const de = c.fechaEm - horas * 3_600_000;
    for (const b of c.boloes) {
      for (const [t, q] of vendasDoBolao(b, c.fechaEm)) {
        if (t < de || t >= c.fechaEm) continue;
        const i = Math.min(horas - 1, Math.floor((c.fechaEm - 1 - t) / 3_600_000));
        soma[i]! += q;
      }
    }
  }
  const n = Math.max(1, concursos.length);
  const total = soma.reduce((s, x) => s + x, 0);
  const recente = concursos.reduce<ConcursoFechado | null>((m, c) => (!m || c.fechaEm > m.fechaEm ? c : m), null);
  const lista: HoraDeVenda[] = soma.map((q, i) => ({
    horasAntes: i + 1,
    horaInicio: recente ? partesSP(new Date(recente.fechaEm - (i + 1) * 3_600_000)).hora : 0,
    cotasMedia: Math.round((q / n) * 10) / 10,
    pct: total ? q / total : 0,
    forte: false,
  }));
  const k = o.fortes ?? 3;
  const fortes = total ? [...lista].sort((a, b) => b.cotasMedia - a.cotasMedia || a.horasAntes - b.horasAntes).slice(0, k).filter((h) => h.cotasMedia > 0) : [];
  for (const f of fortes) f.forte = true;
  return { concursos: concursos.length, horas: lista, maisFortes: fortes, cotasTotalMedia: Math.round((total / n) * 10) / 10 };
}
