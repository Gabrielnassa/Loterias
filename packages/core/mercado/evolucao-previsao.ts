import type { Faixa } from './previsao';

/**
 * Como a previsão de sobra mudou ao longo do dia (Vai zerar?): a mesma previsão por parecidos refeita em
 * instantes passados do mesmo concurso. "Firme" = os 3 últimos pontos com o valor previsto até 15% longe
 * da média deles (com piso de R$ 50, para não chamar de instável uma sobra quase zero que oscila).
 */
export interface PontoPrevisao {
  em: Date;
  valorSobra: Faixa;
}

export interface EvolucaoPrevisao {
  pontos: PontoPrevisao[];
  firme: boolean | null;
  /** Variação do valor previsto entre o penúltimo e o último ponto (R$). */
  ultimaMudanca: number | null;
}

export function evolucaoDaPrevisao(pontos: readonly PontoPrevisao[], o: { tolerancia?: number; piso?: number } = {}): EvolucaoPrevisao {
  const ordenados = [...pontos].sort((a, b) => a.em.getTime() - b.em.getTime());
  const ultimos = ordenados.slice(-3).map((p) => p.valorSobra.previsto);
  let firme: boolean | null = null;
  if (ultimos.length >= 3) {
    const media = ultimos.reduce((s, v) => s + v, 0) / ultimos.length;
    const base = Math.max(o.piso ?? 50, media);
    firme = ultimos.every((v) => Math.abs(v - media) <= (o.tolerancia ?? 0.15) * base);
  }
  const n = ordenados.length;
  const ultimaMudanca = n >= 2 ? Math.round((ordenados[n - 1]!.valorSobra.previsto - ordenados[n - 2]!.valorSobra.previsto) * 100) / 100 : null;
  return { pontos: ordenados, firme, ultimaMudanca };
}

/**
 * Previsão minuto a minuto (Vai zerar?, comparação de 04/12/2026): a sobra prevista refeita a cada minuto dos
 * últimos 10–15 min. "Firme" = as `janela` últimas leituras a até `tolerancia` da média delas (piso de R$ 50);
 * direção = da 1ª para a última leitura, "estável" se a mudança cabe na mesma tolerância.
 */
export interface LeituraMinuto {
  em: Date;
  previsto: number;
  /** Diferença para a leitura do minuto anterior (R$); null na 1ª. */
  variacao: number | null;
}

export interface PrevisaoPorMinuto {
  leituras: LeituraMinuto[];
  firme: boolean | null;
  direcao: 'sobe' | 'cai' | 'estavel' | null;
  /** Maior menos menor valor previsto no período (R$). */
  amplitude: number | null;
}

const reais = (v: number) => Math.round(v * 100) / 100;

export function previsaoPorMinuto(pontos: readonly PontoPrevisao[], o: { janela?: number; tolerancia?: number; piso?: number } = {}): PrevisaoPorMinuto {
  const tol = o.tolerancia ?? 0.15;
  const piso = o.piso ?? 50;
  const ord = [...pontos].sort((a, b) => a.em.getTime() - b.em.getTime());
  const vals = ord.map((p) => p.valorSobra.previsto);
  const leituras = ord.map((p, i) => ({ em: p.em, previsto: reais(p.valorSobra.previsto), variacao: i === 0 ? null : reais(p.valorSobra.previsto - ord[i - 1]!.valorSobra.previsto) }));
  if (vals.length < 3) return { leituras, firme: null, direcao: null, amplitude: vals.length ? reais(Math.max(...vals) - Math.min(...vals)) : null };
  const media = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
  const ult = vals.slice(-(o.janela ?? 5));
  const mu = media(ult);
  const firme = ult.every((v) => Math.abs(v - mu) <= tol * Math.max(piso, mu));
  const delta = vals[vals.length - 1]! - vals[0]!;
  const direcao = Math.abs(delta) <= tol * Math.max(piso, media(vals)) ? 'estavel' : delta > 0 ? 'sobe' : 'cai';
  return { leituras, firme, direcao, amplitude: reais(Math.max(...vals) - Math.min(...vals)) };
}
