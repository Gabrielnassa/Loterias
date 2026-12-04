import { MODALIDADES, SLUGS_MODALIDADE, type ModalidadeSlug } from '../dominio/modalidades';
import { isodowDoDia, lerDia, noDiaSP, somarDias } from '../tempo/fuso';
import { feriadoSemSorteio, megaSoVendeVirada, viradaNoDia } from './virada';

/**
 * Calendário de sorteios (referência): dias da semana de cada modalidade conforme as páginas
 * oficiais (21/11/2026), sorteios a partir das 21h e, no domingo, das 11h; a abertura dos bolões do
 * concurso seguinte é 45 min depois (21:45 / 11:45). Feriados sem sorteio e a Mega da Virada (data,
 * vendas exclusivas) vêm de `virada.ts`; o cronograma mensal da CAIXA manda. Loteca: concurso semanal,
 * apostas até sábado 14h.
 */
export interface SorteioDoDia {
  modalidade: ModalidadeSlug;
  sorteioEm: Date;
  /** Abertura dos bolões do concurso seguinte. */
  aberturaEm: Date;
  especial?: string;
}

export interface DiaDoCalendario {
  dia: string;
  diaSemana: number;
  sorteios: SorteioDoDia[];
  /** Avisos do dia (ex.: fim das apostas da Loteca). */
  avisos: string[];
  /**
   * Loteria Federal (só calendário: não tem Bolão CAIXA no Marketplace): quarta à noite e domingo às 11h (os
   * sorteios de sábado passaram para domingo em jul/2026). Texto do horário ou null sem sorteio.
   */
  federal: string | null;
}

/** Horário da Loteria Federal no dia da semana (1 = segunda … 7 = domingo); null = sem sorteio. */
export function horarioFederal(isodow: number): string | null {
  return isodow === 3 ? 'à noite' : isodow === 7 ? '11h' : null;
}

export function sorteiosDoDia(dia: string): DiaDoCalendario {
  const dow = isodowDoDia(dia);
  const domingo = dow === 7;
  const hora = domingo ? 11 : 21;
  const feriado = feriadoSemSorteio(dia);
  const soVirada = megaSoVendeVirada(dia);
  const sorteios: SorteioDoDia[] = [];
  const avisos: string[] = [];
  if (feriado) avisos.push(`Feriado (${feriado}): sem sorteio`);
  else {
    for (const slug of SLUGS_MODALIDADE) {
      const m = MODALIDADES[slug];
      if (!m.diasSorteio.includes(dow)) continue;
      // nas vendas exclusivas da Virada não há Mega-Sena regular
      if (slug === 'mega-sena' && soVirada) continue;
      sorteios.push({ modalidade: slug, sorteioEm: noDiaSP(dia, hora, 0), aberturaEm: noDiaSP(dia, hora, 45) });
    }
  }
  if (soVirada && dia === soVirada.vendasExclusivasDe) avisos.push('Mega-Sena: começam as vendas exclusivas da Mega da Virada');
  const virada = viradaNoDia(dia);
  if (virada) {
    const sem = sorteios.filter((s) => s.modalidade !== 'mega-sena');
    sorteios.length = 0;
    sorteios.push(...sem, { modalidade: 'mega-sena', sorteioEm: virada.sorteioEm, aberturaEm: new Date(virada.sorteioEm.getTime() + 45 * 60_000), especial: 'Mega da Virada' });
  }
  if (dow === 6 && !feriado) avisos.push('Loteca: apostas até 14h');
  return { dia, diaSemana: dow, federal: feriado ? null : horarioFederal(dow), sorteios: sorteios.sort((a, b) => a.sorteioEm.getTime() - b.sorteioEm.getTime() || a.modalidade.localeCompare(b.modalidade)), avisos };
}

/** Os dias do mês (YYYY, 1..12) com os sorteios. */
export function calendarioDoMes(ano: number, mes: number): DiaDoCalendario[] {
  const primeiro = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const out: DiaDoCalendario[] = [];
  for (let dia = primeiro; lerDia(dia).mes === mes; dia = somarDias(dia, 1)) out.push(sorteiosDoDia(dia));
  return out;
}
