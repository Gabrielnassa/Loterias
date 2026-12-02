import type { ModalidadeSlug } from '../dominio/modalidades';
import { diaSP, isodowDoDia, somarDias } from '../tempo/fuso';
import { mediana } from '../util/estatistica';
import type { AberturaInfo, ParticipacaoInfo } from './semanal';

/**
 * Mudança de padrão de uma lotérica na abertura (prompt mestre v2: "começou a abrir na terça"). Compara as
 * `recentes` semanas mais novas (padrão 2) com as `anteriores` de antes (padrão 6), contando só os dias da semana
 * em que HOUVE abertura (feriado sem concurso não vira "parou"):
 * - começou a abrir num dia: abriu em todas as recentes (≥ 2) e em no máximo 25% das anteriores (≥ 3 semanas);
 * - parou de abrir num dia: não abriu em nenhuma recente (≥ 2) e abriu em ao menos 75% das anteriores (≥ 3);
 * - passou a chegar mais cedo/tarde: atraso mediano mudou ao menos 60 s e 30%, com ≥ 3 entradas em cada lado.
 */
export type TipoMudancaPadrao = 'comecou-dia' | 'parou-dia' | 'mais-cedo' | 'mais-tarde';

export interface MudancaPadrao {
  tipo: TipoMudancaPadrao;
  /** Dia da semana (1 = segunda … 7 = domingo) nas mudanças de dia. */
  isodow: number | null;
  texto: string;
  /** Recentes x anteriores: fração de semanas que abriu (dias) ou atraso mediano em segundos (horário). */
  recente: number;
  anterior: number;
}

export const NOME_DIA_SEMANA = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'] as const;

const minutos = (s: number) => {
  const m = Math.round(Math.abs(s) / 60);
  return m === 1 ? '1 min' : `${m} min`;
};

export function mudancasDePadrao(
  codigo: string,
  aberturas: readonly AberturaInfo[],
  participacoes: readonly ParticipacaoInfo[],
  o: { ate: Date; recentes?: number; anteriores?: number; modalidade?: ModalidadeSlug | 'todas' },
): MudancaPadrao[] {
  const nRec = o.recentes ?? 2;
  const nAnt = o.anteriores ?? 6;
  const fim = diaSP(o.ate); // exclusivo: o dia de hoje ainda está acontecendo
  const iniRec = somarDias(fim, -7 * nRec);
  const iniAnt = somarDias(iniRec, -7 * nAnt);
  const filtrar = (a: AberturaInfo) => !o.modalidade || o.modalidade === 'todas' || a.modalidade === o.modalidade;
  const diaDaAbertura = new Map<string, string>();
  for (const a of aberturas) {
    if (!filtrar(a)) continue;
    const d = diaSP(a.t0);
    if (d >= iniAnt && d < fim) diaDaAbertura.set(a.id, d);
  }
  const diasComAbertura = new Set(diaDaAbertura.values());
  const diasQueAbriu = new Set<string>();
  const atrasos = { rec: [] as number[], ant: [] as number[] };
  for (const p of participacoes) {
    if (p.lotericaCodigo !== codigo) continue;
    const d = diaDaAbertura.get(p.aberturaId);
    if (!d) continue;
    diasQueAbriu.add(d);
    (d >= iniRec ? atrasos.rec : atrasos.ant).push(p.atrasoS);
  }
  const out: MudancaPadrao[] = [];
  for (let isodow = 1; isodow <= 7; isodow++) {
    const conta = (de: string, ate: string) => {
      const dias = [...diasComAbertura].filter((d) => d >= de && d < ate && isodowDoDia(d) === isodow);
      return { semanas: dias.length, abriu: dias.filter((d) => diasQueAbriu.has(d)).length };
    };
    const rec = conta(iniRec, fim);
    const ant = conta(iniAnt, iniRec);
    if (rec.semanas < 2 || ant.semanas < 3) continue;
    const fr = rec.abriu / rec.semanas;
    const fa = ant.abriu / ant.semanas;
    if (fr === 1 && fa <= 0.25) {
      out.push({ tipo: 'comecou-dia', isodow, recente: fr, anterior: fa, texto: `começou a abrir na ${NOME_DIA_SEMANA[isodow]} (${rec.abriu} de ${rec.semanas} nas últimas semanas; antes ${ant.abriu} de ${ant.semanas})` });
    } else if (fr === 0 && fa >= 0.75) {
      out.push({ tipo: 'parou-dia', isodow, recente: fr, anterior: fa, texto: `parou de abrir na ${NOME_DIA_SEMANA[isodow]} (0 de ${rec.semanas} nas últimas semanas; antes ${ant.abriu} de ${ant.semanas})` });
    }
  }
  if (atrasos.rec.length >= 3 && atrasos.ant.length >= 3) {
    const r = mediana(atrasos.rec)!;
    const a = mediana(atrasos.ant)!;
    const dif = r - a;
    if (Math.abs(dif) >= 60 && Math.abs(dif) >= 0.3 * Math.max(a, 1)) {
      out.push(
        dif < 0
          ? { tipo: 'mais-cedo', isodow: null, recente: r, anterior: a, texto: `passou a chegar ${minutos(dif)} mais cedo na abertura` }
          : { tipo: 'mais-tarde', isodow: null, recente: r, anterior: a, texto: `passou a chegar ${minutos(dif)} mais tarde na abertura` },
      );
    }
  }
  return out;
}
