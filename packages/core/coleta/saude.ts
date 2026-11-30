/**
 * Saúde do coletor (página Status e o aviso "sem leitura nova há X min" no topo do painel), a partir das
 * linhas da tabela `coletas`. Leitura = coleta terminada sem erro de qualquer tipo menos o job de fim de
 * janela ('abertura'), que não lê a vitrine.
 *
 * Estado pela idade da última leitura: ok (até 5 min; no modo normal as contagens são a cada 60 s),
 * atrasado (mais de 5 min), parado (mais de 30 min), sem-leituras (nenhuma no período).
 * Buraco = intervalo de mais de 5 min entre duas leituras seguidas (ou da última até agora): é o que os
 * gráficos marcam como "sem dados".
 */
export interface ColetaResumo {
  iniciouEm: Date;
  terminouEm: Date | null;
  erro: string | null;
  tipo: string;
  modo: 'normal' | 'abertura';
  modalidade: string | null;
  paginas?: number | null;
}

export type EstadoColetor = 'ok' | 'atrasado' | 'parado' | 'sem-leituras';

export const LIMITES_SAUDE = { atrasadoMin: 5, paradoMin: 30, buracoMin: 5 } as const;

export interface HoraDoColetor {
  inicio: Date;
  leituras: number;
  erros: number;
  /** Leituras no modo abertura (5 s / 15 s). */
  abertura: number;
}

export interface SaudeColetor {
  agora: Date;
  ultimaLeitura: Date | null;
  /** Segundos desde a última leitura. */
  idadeS: number | null;
  estado: EstadoColetor;
  janelaH: number;
  leituras: number;
  erros: number;
  /** Erros / (leituras + erros). */
  taxaErro: number | null;
  duracaoMedianaMs: number | null;
  duracaoP90Ms: number | null;
  /** Uma linha por hora, da mais antiga para a atual. */
  porHora: HoraDoColetor[];
  buracos: { de: Date; ate: Date; min: number; aberto: boolean }[];
  ultimosErros: { em: Date; tipo: string; modalidade: string | null; erro: string }[];
  porTipo: Record<string, number>;
}

const HORA = 3_600_000;

export function estadoPelaIdade(idadeS: number | null, l: { atrasadoMin: number; paradoMin: number } = LIMITES_SAUDE): EstadoColetor {
  if (idadeS === null) return 'sem-leituras';
  if (idadeS > l.paradoMin * 60) return 'parado';
  if (idadeS > l.atrasadoMin * 60) return 'atrasado';
  return 'ok';
}

function quantil(ordenados: readonly number[], q: number): number | null {
  if (!ordenados.length) return null;
  const pos = (ordenados.length - 1) * q;
  const i = Math.floor(pos);
  const f = pos - i;
  return ordenados[i]! + (i + 1 < ordenados.length ? (ordenados[i + 1]! - ordenados[i]!) * f : 0);
}

const eLeitura = (c: ColetaResumo) => c.tipo !== 'abertura';
/** Instante da coleta: quando terminou (ou quando começou, se falhou antes de terminar). */
const momento = (c: ColetaResumo) => (c.terminouEm ?? c.iniciouEm).getTime();

export function saudeDoColetor(
  coletas: readonly ColetaResumo[],
  agora: Date,
  o: { janelaH?: number; limites?: { atrasadoMin: number; paradoMin: number; buracoMin: number } } = {},
): SaudeColetor {
  const janelaH = o.janelaH ?? 24;
  const lim = o.limites ?? LIMITES_SAUDE;
  const fim = agora.getTime();
  const inicioJanela = fim - janelaH * HORA;
  const naJanela = coletas.filter((c) => eLeitura(c) && momento(c) >= inicioJanela && momento(c) <= fim);
  const boas = naJanela.filter((c) => c.terminouEm !== null && c.erro === null).sort((a, b) => a.terminouEm!.getTime() - b.terminouEm!.getTime());
  const comErro = naJanela.filter((c) => c.erro !== null);

  // última leitura: a mais recente de todas as coletas passadas (mesmo antes da janela)
  let ultima: Date | null = null;
  for (const c of coletas) {
    if (!eLeitura(c) || c.erro !== null || c.terminouEm === null || c.terminouEm.getTime() > fim) continue;
    if (!ultima || c.terminouEm.getTime() > ultima.getTime()) ultima = c.terminouEm;
  }
  const idadeS = ultima ? Math.max(0, Math.round((fim - ultima.getTime()) / 1000)) : null;

  const duracoes = boas.map((c) => c.terminouEm!.getTime() - c.iniciouEm.getTime()).sort((a, b) => a - b);

  // horas alinhadas ao relógio (São Paulo tem fuso de hora cheia: o alinhamento em UTC serve)
  const horaAtual = Math.floor(fim / HORA) * HORA;
  const porHora: HoraDoColetor[] = [];
  for (let h = horaAtual - (janelaH - 1) * HORA; h <= horaAtual; h += HORA) porHora.push({ inicio: new Date(h), leituras: 0, erros: 0, abertura: 0 });
  const indice = (t: number) => Math.floor((t - porHora[0]!.inicio.getTime()) / HORA);
  for (const c of naJanela) {
    const i = indice(momento(c));
    const b = porHora[i];
    if (!b) continue;
    if (c.erro !== null) b.erros++;
    else if (c.terminouEm !== null) {
      b.leituras++;
      if (c.modo === 'abertura') b.abertura++;
    }
  }

  const buracos: SaudeColetor['buracos'] = [];
  const limiteMs = lim.buracoMin * 60_000;
  for (let i = 1; i < boas.length; i++) {
    const de = boas[i - 1]!.terminouEm!.getTime();
    const ate = boas[i]!.terminouEm!.getTime();
    if (ate - de > limiteMs) buracos.push({ de: new Date(de), ate: new Date(ate), min: Math.round((ate - de) / 60_000), aberto: false });
  }
  if (ultima && fim - ultima.getTime() > limiteMs) {
    const de = Math.max(ultima.getTime(), inicioJanela);
    buracos.push({ de: new Date(de), ate: agora, min: Math.round((fim - ultima.getTime()) / 60_000), aberto: true });
  }

  const porTipo: Record<string, number> = {};
  for (const c of boas) porTipo[c.tipo] = (porTipo[c.tipo] ?? 0) + 1;

  return {
    agora,
    ultimaLeitura: ultima,
    idadeS,
    estado: estadoPelaIdade(idadeS, lim),
    janelaH,
    leituras: boas.length,
    erros: comErro.length,
    taxaErro: boas.length + comErro.length ? comErro.length / (boas.length + comErro.length) : null,
    duracaoMedianaMs: quantil(duracoes, 0.5),
    duracaoP90Ms: quantil(duracoes, 0.9),
    porHora,
    buracos: buracos.reverse(),
    ultimosErros: comErro
      .sort((a, b) => b.iniciouEm.getTime() - a.iniciouEm.getTime())
      .slice(0, 10)
      .map((c) => ({ em: c.iniciouEm, tipo: c.tipo, modalidade: c.modalidade, erro: c.erro! })),
    porTipo,
  };
}
