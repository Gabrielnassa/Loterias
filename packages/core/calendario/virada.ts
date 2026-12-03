import { diaSP, horaSP, lerDia, noDiaSP, somarDias } from '../tempo/fuso';

/**
 * Mega da Virada de cada ano e os dias sem sorteio, pelo cronograma da CAIXA. A de 2026 mudou: o concurso
 * 3.100 sorteia em 01/01/2027 às 11h (Espaço da Sorte), com apostas até 22h de 31/12 e vendas exclusivas
 * (sem Mega-Sena regular) desde 16/12. Anos sem confirmação usam a regra antiga: 31/12 às 20h.
 * Os feriados abaixo apareceram sem sorteio nos resultados oficiais (20/11/2026) e no cronograma de
 * dezembro de 2026 (25/12); são referência: o cronograma mensal da CAIXA manda.
 */
export interface ViradaDoAno {
  /** Ano da Virada (o do 31/12). */
  ano: number;
  concurso: number | null;
  sorteioEm: Date;
  /** Fim das apostas. */
  apostasAte: Date;
  /** Primeiro dia (AAAA-MM-DD) em que a Mega-Sena só vende a Virada; null = sem vendas exclusivas conhecidas. */
  vendasExclusivasDe: string | null;
  /** true = data e hora confirmadas pela CAIXA; false = regra antiga (31/12 às 20h). */
  confirmada: boolean;
}

interface ViradaConhecida {
  concurso: number;
  /** AAAA-MM-DD e hora do sorteio. */
  dia: string;
  hora: number;
  apostasAteDia: string;
  apostasAteHora: number;
  vendasExclusivasDe: string;
}

const VIRADAS: Readonly<Record<number, ViradaConhecida>> = {
  2026: { concurso: 3100, dia: '2027-01-01', hora: 11, apostasAteDia: '2026-12-31', apostasAteHora: 22, vendasExclusivasDe: '2026-12-16' },
};

/** Dias sem sorteio regular (MM-DD → nome do feriado). A Virada vale mesmo num deles. */
export const FERIADOS_SEM_SORTEIO: Readonly<Record<string, string>> = {
  '01-01': 'Confraternização Universal',
  '11-20': 'Consciência Negra',
  '12-25': 'Natal',
};

export function feriadoSemSorteio(dia: string): string | null {
  return FERIADOS_SEM_SORTEIO[dia.slice(5)] ?? null;
}

export function viradaDoAno(ano: number): ViradaDoAno {
  const c = VIRADAS[ano];
  if (c) {
    return {
      ano,
      concurso: c.concurso,
      sorteioEm: noDiaSP(c.dia, c.hora, 0),
      apostasAte: noDiaSP(c.apostasAteDia, c.apostasAteHora, 0),
      vendasExclusivasDe: c.vendasExclusivasDe,
      confirmada: true,
    };
  }
  const dia = `${ano}-12-31`;
  return { ano, concurso: null, sorteioEm: noDiaSP(dia, 20, 0), apostasAte: noDiaSP(dia, 19, 0), vendasExclusivasDe: null, confirmada: false };
}

/** A Virada ainda não sorteada (a do ano de `agora`; depois do sorteio, a do ano seguinte). */
export function proximaVirada(agora: Date): ViradaDoAno {
  const ano = lerDia(diaSP(agora)).ano;
  // em 01/01 de manhã a Virada do ano anterior ainda pode estar por sortear
  for (const a of [ano - 1, ano, ano + 1]) {
    const v = viradaDoAno(a);
    if (v.sorteioEm.getTime() + 2 * 3_600_000 > agora.getTime()) return v;
  }
  return viradaDoAno(ano + 1);
}

/** A Virada sorteada nesse dia (AAAA-MM-DD), se houver. */
export function viradaNoDia(dia: string): ViradaDoAno | null {
  const ano = lerDia(dia).ano;
  for (const a of [ano - 1, ano]) {
    const v = viradaDoAno(a);
    if (diaSP(v.sorteioEm) === dia) return v;
  }
  return null;
}

/** Nesse dia a Mega-Sena só vende a Virada (sem sorteio regular)? */
export function megaSoVendeVirada(dia: string): ViradaDoAno | null {
  const ano = lerDia(dia).ano;
  for (const a of [ano - 1, ano]) {
    const v = viradaDoAno(a);
    if (v.vendasExclusivasDe && dia >= v.vendasExclusivasDe && dia < diaSP(v.sorteioEm)) return v;
  }
  return null;
}

/** Dias inteiros de `hoje` até o dia do sorteio da Virada (0 = hoje). */
export function diasAteAVirada(v: ViradaDoAno, hoje: string): number {
  return Math.round((Date.parse(`${diaSP(v.sorteioEm)}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86_400_000);
}

/** "01/01 às 11h" ou "31/12 às 20h". */
export function quandoEhAVirada(v: ViradaDoAno): string {
  const d = diaSP(v.sorteioEm);
  const h = Number(horaSP(v.sorteioEm).slice(0, 2));
  return `${d.slice(8, 10)}/${d.slice(5, 7)} às ${h}h`;
}

/** Dia anterior ao sorteio da Virada (o "31/12" do ano), útil para filtros por dia. */
export const vesperaDaVirada = (v: ViradaDoAno) => somarDias(diaSP(v.sorteioEm), -1);
