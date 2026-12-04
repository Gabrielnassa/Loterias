import type { ModalidadeSlug } from '../dominio/modalidades';
import { velocidadeNaAbertura, type Velocidade } from '../conferencia/premios';
import type { LotericaRef } from '../dominio/tipos';
import type { AberturaInfo, ParticipacaoInfo } from '../raio-x/semanal';
import { pagina } from '../regras/posicao';
import { diaSP, horaSP, isodowDoDia, somarDias } from '../tempo/fuso';
import { media, mediana } from '../util/estatistica';

/**
 * "Posição na abertura" da SUA lotérica (Fase 3): 7/30/90 dias, por dia da semana (você x outras
 * lotéricas da UF: % na pág. 1 da UF e página média) e calendário "Abriu rápido?".
 * Só vale o 1º bolão da 1ª hora; entrou mais de 30 min depois não conta (já garantido nas participações).
 */
export interface DiaSemanaPosicao {
  isodow: number;
  aberturas: number;
  minhas: number;
  pctPagina1Uf: number | null;
  paginaMediaUf: number | null;
  paginaMediaUfOutras: number | null;
  atrasoMedianoS: number | null;
}

export interface DiaCalendario {
  dia: string;
  isodow: number;
  houveAbertura: boolean;
  participou: boolean;
  aberturaId?: string;
  hora?: string;
  atrasoS?: number;
  velocidade?: Velocidade;
  posUf?: number;
  paginaUf?: number;
}

export interface PosicaoNaAbertura {
  dias: number;
  de: string;
  ate: string;
  resumo: { aberturas: number; minhas: number; pctPagina1Uf: number | null; paginaMediaUf: number | null; paginaMediaUfOutras: number | null; rapidas: number; medias: number; lentas: number };
  porDiaSemana: DiaSemanaPosicao[];
  calendario: DiaCalendario[];
}

export function posicaoNaAbertura(
  loterica: LotericaRef,
  aberturas: readonly AberturaInfo[],
  participacoes: readonly ParticipacaoInfo[],
  lotericas: ReadonlyMap<string, LotericaRef>,
  o: { dias: number; ate: Date; modalidade?: ModalidadeSlug | null },
): PosicaoNaAbertura {
  const ateDia = diaSP(o.ate);
  const deDia = somarDias(ateDia, -(o.dias - 1));
  const noPeriodo = new Map<string, AberturaInfo>();
  for (const a of aberturas) {
    const d = diaSP(a.t0);
    if (o.modalidade && a.modalidade !== o.modalidade) continue;
    if (d >= deDia && d <= ateDia && a.t0.getTime() <= o.ate.getTime()) noPeriodo.set(a.id, a);
  }
  const minhas: { p: ParticipacaoInfo; a: AberturaInfo }[] = [];
  const outras: { p: ParticipacaoInfo; a: AberturaInfo }[] = [];
  for (const p of participacoes) {
    const a = noPeriodo.get(p.aberturaId);
    if (!a) continue;
    if (p.lotericaCodigo === loterica.codigoCaixa) minhas.push({ p, a });
    else if (lotericas.get(p.lotericaCodigo)?.uf === loterica.uf) outras.push({ p, a });
  }
  const pg = (x: { p: ParticipacaoInfo }) => pagina(x.p.posUf);
  const porDiaSemana: DiaSemanaPosicao[] = [1, 2, 3, 4, 5, 6, 7].map((isodow) => {
    const doDia = (xs: { a: AberturaInfo }[]) => xs.filter((x) => isodowDoDia(diaSP(x.a.t0)) === isodow);
    const m = doDia(minhas) as typeof minhas;
    const ou = doDia(outras) as typeof outras;
    return {
      isodow,
      aberturas: [...noPeriodo.values()].filter((a) => isodowDoDia(diaSP(a.t0)) === isodow).length,
      minhas: m.length,
      pctPagina1Uf: m.length ? m.filter((x) => pg(x) === 1).length / m.length : null,
      paginaMediaUf: media(m.map(pg)),
      paginaMediaUfOutras: media(ou.map(pg)),
      atrasoMedianoS: mediana(m.map((x) => x.p.atrasoS)),
    };
  });
  const calendario: DiaCalendario[] = [];
  for (let d = deDia; d <= ateDia; d = somarDias(d, 1)) {
    const houve = [...noPeriodo.values()].some((a) => diaSP(a.t0) === d);
    const doDia = minhas.filter((x) => diaSP(x.a.t0) === d).sort((x, y) => x.p.atrasoS - y.p.atrasoS);
    const melhor = doDia[0];
    calendario.push({
      dia: d,
      isodow: isodowDoDia(d),
      houveAbertura: houve,
      participou: Boolean(melhor),
      ...(melhor
        ? {
            aberturaId: melhor.a.id,
            hora: horaSP(melhor.p.primeiroEm),
            atrasoS: melhor.p.atrasoS,
            velocidade: velocidadeNaAbertura(melhor.p.atrasoS),
            posUf: melhor.p.posUf,
            paginaUf: pagina(melhor.p.posUf),
          }
        : {}),
    });
  }
  const vel = calendario.filter((c) => c.velocidade);
  return {
    dias: o.dias,
    de: deDia,
    ate: ateDia,
    resumo: {
      aberturas: noPeriodo.size,
      minhas: minhas.length,
      pctPagina1Uf: minhas.length ? minhas.filter((x) => pg(x) === 1).length / minhas.length : null,
      paginaMediaUf: media(minhas.map(pg)),
      paginaMediaUfOutras: media(outras.map(pg)),
      rapidas: vel.filter((c) => c.velocidade === 'rapido').length,
      medias: vel.filter((c) => c.velocidade === 'medio').length,
      lentas: vel.filter((c) => c.velocidade === 'lento').length,
    },
    porDiaSemana,
    calendario,
  };
}

export interface LinhaPaginaBrasil {
  modalidade: ModalidadeSlug;
  dias: { dia: string; houveAbertura: boolean; paginaBrasil: number | null; atrasoS: number | null }[];
}

/**
 * Calendário "página Brasil na abertura" por loteria: em cada dia do período, a página (vitrine Brasil) em que
 * entrou o 1º bolão da loja naquela loteria; null = houve abertura e a loja não entrou na 1ª meia hora.
 */
export function paginaBrasilPorLoteria(
  loterica: LotericaRef,
  aberturas: readonly AberturaInfo[],
  participacoes: readonly ParticipacaoInfo[],
  o: { dias: number; ate: Date },
): LinhaPaginaBrasil[] {
  const ateDia = diaSP(o.ate);
  const deDia = somarDias(ateDia, -(o.dias - 1));
  const doPeriodo = aberturas.filter((a) => {
    const d = diaSP(a.t0);
    return d >= deDia && d <= ateDia && a.t0.getTime() <= o.ate.getTime();
  });
  const minhas = new Map(participacoes.filter((p) => p.lotericaCodigo === loterica.codigoCaixa).map((p) => [p.aberturaId, p]));
  const modalidades = [...new Set(doPeriodo.map((a) => a.modalidade))];
  return modalidades.map((m) => {
    const dias: LinhaPaginaBrasil['dias'] = [];
    for (let d = deDia; d <= ateDia; d = somarDias(d, 1)) {
      const doDia = doPeriodo.filter((a) => a.modalidade === m && diaSP(a.t0) === d);
      const ps = doDia.map((a) => minhas.get(a.id)).filter((p): p is ParticipacaoInfo => Boolean(p)).sort((x, y) => x.posBrasil - y.posBrasil);
      dias.push({ dia: d, houveAbertura: doDia.length > 0, paginaBrasil: ps[0] ? pagina(ps[0].posBrasil) : null, atrasoS: ps[0]?.atrasoS ?? null });
    }
    return { modalidade: m, dias };
  });
}

export interface DiaAbriuRapido extends DiaCalendario {
  /** Ainda não chegou (depois de hoje). */
  futuro: boolean;
  /** Sobra (R$, valor base) dos bolões da loja nas aberturas do dia; null = nenhum encerrado ainda. */
  sobra: number | null;
}

export interface MesAbriuRapido {
  /** "AAAA-MM". */
  mes: string;
  anterior: string;
  /** null = o mês de hoje (não há mês seguinte com dados). */
  proximo: string | null;
  dias: DiaAbriuRapido[];
  resumo: { diasComAbertura: number; diasQueAbriu: number; rapidos: number; medios: number; lentos: number; comSobra: number; naoAbriu: number };
}

const MES_VALIDO = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Mês vizinho de "AAAA-MM" (n = −1 anterior, +1 seguinte). */
export function mesVizinho(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

/**
 * "Abriu rápido?" de um mês: em cada dia, a hora do 1º bolão da loja nas aberturas do dia (a mais rápida entre as
 * loterias), a velocidade (`velocidadeNaAbertura`: rápido até 1 min, médio até 2 min, lento depois), a página na UF e
 * a sobra em R$ dos bolões que a loja pôs nessas aberturas (dia com sobra = sobra > 0, só depois de encerrados).
 * Mês inválido ou no futuro = o mês de hoje. Aberturas depois de `ate` não contam.
 */
export function abriuRapidoNoMes(
  loterica: LotericaRef,
  aberturas: readonly AberturaInfo[],
  participacoes: readonly ParticipacaoInfo[],
  o: { mes?: string | null; ate: Date; modalidade?: ModalidadeSlug | null },
): MesAbriuRapido {
  const hoje = diaSP(o.ate);
  const mesHoje = hoje.slice(0, 7);
  const mes = o.mes && MES_VALIDO.test(o.mes) && o.mes <= mesHoje ? o.mes : mesHoje;
  const doMes = new Map<string, AberturaInfo[]>();
  for (const a of aberturas) {
    if (o.modalidade && a.modalidade !== o.modalidade) continue;
    if (a.t0.getTime() > o.ate.getTime()) continue;
    const d = diaSP(a.t0);
    if (!d.startsWith(mes)) continue;
    doMes.set(d, [...(doMes.get(d) ?? []), a]);
  }
  const minhas = new Map<string, ParticipacaoInfo>();
  for (const p of participacoes) if (p.lotericaCodigo === loterica.codigoCaixa) minhas.set(p.aberturaId, p);
  const dias: DiaAbriuRapido[] = [];
  for (let d = `${mes}-01`; d.startsWith(mes); d = somarDias(d, 1)) {
    const doDia = doMes.get(d) ?? [];
    const ps = doDia
      .map((a) => ({ a, p: minhas.get(a.id) }))
      .filter((x): x is { a: AberturaInfo; p: ParticipacaoInfo } => Boolean(x.p))
      .sort((x, y) => x.p.atrasoS - y.p.atrasoS);
    const melhor = ps[0];
    const sobras = ps.map((x) => x.p.sobra).filter((s): s is number => s !== null && s !== undefined);
    dias.push({
      dia: d,
      isodow: isodowDoDia(d),
      futuro: d > hoje,
      houveAbertura: doDia.length > 0,
      participou: Boolean(melhor),
      sobra: sobras.length ? sobras.reduce((s, x) => s + x, 0) : null,
      ...(melhor
        ? {
            aberturaId: melhor.a.id,
            hora: horaSP(melhor.p.primeiroEm),
            atrasoS: melhor.p.atrasoS,
            velocidade: velocidadeNaAbertura(melhor.p.atrasoS),
            posUf: melhor.p.posUf,
            paginaUf: pagina(melhor.p.posUf),
          }
        : {}),
    });
  }
  const conta = (f: (d: DiaAbriuRapido) => boolean) => dias.filter(f).length;
  return {
    mes,
    anterior: mesVizinho(mes, -1),
    proximo: mes < mesHoje ? mesVizinho(mes, 1) : null,
    dias,
    resumo: {
      diasComAbertura: conta((d) => d.houveAbertura),
      diasQueAbriu: conta((d) => d.participou),
      rapidos: conta((d) => d.velocidade === 'rapido'),
      medios: conta((d) => d.velocidade === 'medio'),
      lentos: conta((d) => d.velocidade === 'lento'),
      comSobra: conta((d) => (d.sobra ?? 0) > 0),
      naoAbriu: conta((d) => d.houveAbertura && !d.participou),
    },
  };
}
