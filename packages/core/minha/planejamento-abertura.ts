import type { LotericaRef } from '../dominio/tipos';
import type { AberturaInfo, ParticipacaoInfo } from '../raio-x/semanal';
import { pagina } from '../regras/posicao';
import { diaSP, isodowDoDia, somarDias } from '../tempo/fuso';
import { centavos, mediana, percentil } from '../util/estatistica';

/**
 * Planejamento da abertura (Minha lotérica): concorrência por dia da semana na UF, página típica dos seus
 * bolões e quanto da franquia levar para a abertura, em dois modos. Regra própria, explicada na tela:
 * - concorrência = média de lotéricas da UF que entram por abertura naquele dia (8 semanas), comparada com a
 *   média dos dias: < 75% baixa, < 100% média, < 125% alta, senão muito alta;
 * - modo seguro = mediana do valor colocado na 1ª hora nas aberturas que venderam ao menos 80%;
 *   modo arriscado = percentil 90 do valor da 1ª hora nas aberturas que ainda venderam ao menos 60%;
 *   os dois limitados à franquia. Com menos de 5 aberturas suas com resultado, usa as lotéricas da UF.
 */
export type NivelConcorrencia = 'baixa' | 'media' | 'alta' | 'muito-alta';

export interface ConcorrenciaDia {
  isodow: number;
  aberturas: number;
  /** Lotéricas da UF que entraram, em média, por abertura. */
  mediaLotericas: number | null;
  nivel: NivelConcorrencia | null;
}

export function concorrenciaPorDiaSemana(
  aberturas: readonly AberturaInfo[],
  participacoes: readonly ParticipacaoInfo[],
  lotericas: ReadonlyMap<string, LotericaRef>,
  uf: string,
  ate: Date,
  semanas = 8,
): ConcorrenciaDia[] {
  const fim = diaSP(ate);
  const ini = somarDias(fim, -(semanas * 7 - 1));
  const validas = new Map(aberturas.filter((a) => a.t0.getTime() <= ate.getTime() && diaSP(a.t0) >= ini && diaSP(a.t0) <= fim).map((a) => [a.id, a]));
  const porAbertura = new Map<string, number>();
  for (const p of participacoes) {
    if (!validas.has(p.aberturaId) || lotericas.get(p.lotericaCodigo)?.uf !== uf) continue;
    porAbertura.set(p.aberturaId, (porAbertura.get(p.aberturaId) ?? 0) + 1);
  }
  const dias = [1, 2, 3, 4, 5, 6, 7].map((isodow) => {
    const doDia = [...validas.values()].filter((a) => isodowDoDia(diaSP(a.t0)) === isodow);
    const soma = doDia.reduce((s, a) => s + (porAbertura.get(a.id) ?? 0), 0);
    return { isodow, aberturas: doDia.length, mediaLotericas: doDia.length ? Math.round((soma / doDia.length) * 10) / 10 : null };
  });
  const comDado = dias.filter((d) => d.mediaLotericas !== null);
  const geral = comDado.length ? comDado.reduce((s, d) => s + d.mediaLotericas!, 0) / comDado.length : 0;
  return dias.map((d) => {
    if (d.mediaLotericas === null || geral <= 0) return { ...d, nivel: null };
    const r = d.mediaLotericas / geral;
    return { ...d, nivel: r < 0.75 ? 'baixa' : r < 1 ? 'media' : r < 1.25 ? 'alta' : 'muito-alta' };
  });
}

export interface PlanoFranquia {
  valor: number;
  pctFranquia: number;
}

export interface PlanejamentoAbertura {
  /** Mediana da página na UF do seu 1º bolão (30 dias). */
  paginaTipica: number | null;
  atrasoMedianoS: number | null;
  aberturas: number;
  seguro: PlanoFranquia | null;
  arriscado: PlanoFranquia | null;
  /** De onde vieram os valores: as suas aberturas ou as da UF (quando você tem poucas). */
  base: 'suas' | 'uf' | null;
  amostras: number;
}

export function planejamentoAbertura(i: {
  loterica: LotericaRef;
  aberturas: readonly AberturaInfo[];
  participacoes: readonly ParticipacaoInfo[];
  lotericas: ReadonlyMap<string, LotericaRef>;
  ate: Date;
  franquiaLimite: number;
  dias?: number;
}): PlanejamentoAbertura {
  const fim = diaSP(i.ate);
  const ini = somarDias(fim, -((i.dias ?? 30) - 1));
  const validas = new Set(i.aberturas.filter((a) => a.t0.getTime() <= i.ate.getTime() && diaSP(a.t0) >= ini && diaSP(a.t0) <= fim).map((a) => a.id));
  const minhas = i.participacoes.filter((p) => validas.has(p.aberturaId) && p.lotericaCodigo === i.loterica.codigoCaixa);
  const comResultado = (ps: readonly ParticipacaoInfo[]) => ps.filter((p) => p.pctVendido !== null && p.pctVendido !== undefined && p.valor1h > 0);
  let base: PlanejamentoAbertura['base'] = null;
  let amostras = comResultado(minhas);
  if (amostras.length >= 5) base = 'suas';
  else {
    const daUf = comResultado(i.participacoes.filter((p) => validas.has(p.aberturaId) && i.lotericas.get(p.lotericaCodigo)?.uf === i.loterica.uf));
    if (daUf.length >= 5) {
      base = 'uf';
      amostras = daUf;
    } else amostras = [];
  }
  const plano = (v: number | null): PlanoFranquia | null => {
    if (v === null || i.franquiaLimite <= 0) return null;
    const valor = centavos(Math.min(v, i.franquiaLimite));
    return { valor, pctFranquia: valor / i.franquiaLimite };
  };
  const venderam80 = amostras.filter((p) => p.pctVendido! >= 0.8).map((p) => p.valor1h);
  const venderam60 = amostras.filter((p) => p.pctVendido! >= 0.6).map((p) => p.valor1h);
  const seguro = plano(mediana(venderam80));
  let arriscado = plano(percentil(venderam60, 0.9));
  if (seguro && arriscado && arriscado.valor < seguro.valor) arriscado = seguro;
  return {
    paginaTipica: mediana(minhas.map((p) => pagina(p.posUf))),
    atrasoMedianoS: mediana(minhas.map((p) => p.atrasoS)),
    aberturas: minhas.length,
    seguro,
    arriscado,
    base: seguro || arriscado ? base : null,
    amostras: amostras.length,
  };
}
