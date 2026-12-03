import { MODALIDADES, SLUGS_MODALIDADE, type ModalidadeSlug } from '../dominio/modalidades';
import { diaSP, horaSP, lerDia, somarDias } from '../tempo/fuso';
import { REFERENCIAS_CONCURSO, sorteiosNumerados, type ReferenciaConcurso, type SorteioNumerado } from './especiais';
import { calendarioDoMes } from './sorteios';
import { feriadoSemSorteio, viradaDoAno } from './virada';

/**
 * Resumo de um mês do calendário: quantos sorteios, os concursos especiais (com o número projetado), os avisos
 * do mês (feriados sem sorteio, vendas exclusivas e sorteio da Virada) e, por loteria, os dias da semana em que
 * sorteia e o próximo concurso a partir de `hoje`.
 */
export interface EspecialDoMes {
  dia: string;
  modalidade: ModalidadeSlug;
  numero: number | null;
  destaque: string;
}

export interface LoteriaNoCalendario {
  modalidade: ModalidadeSlug;
  /** 1 = segunda ... 7 = domingo. */
  diasSemana: number[];
  proximo: { dia: string; numero: number | null; destaque: string | null } | null;
}

export interface ResumoDoMes {
  ano: number;
  mes: number;
  sorteios: number;
  diasComSorteio: number;
  especiais: EspecialDoMes[];
  avisos: { dia: string; texto: string }[];
  loterias: LoteriaNoCalendario[];
}

export function resumoDoMes(ano: number, mes: number, hoje: string, refs: readonly ReferenciaConcurso[] = REFERENCIAS_CONCURSO): ResumoDoMes {
  const dias = calendarioDoMes(ano, mes);
  const numerados = new Map<string, SorteioNumerado[]>(dias.map((d) => [d.dia, sorteiosNumerados(d.dia, refs)]));
  const especiais: EspecialDoMes[] = [];
  const avisos: { dia: string; texto: string }[] = [];
  for (const d of dias) {
    for (const s of numerados.get(d.dia)!) if (s.destaque) especiais.push({ dia: d.dia, modalidade: s.modalidade, numero: s.numero, destaque: s.destaque });
    const feriado = feriadoSemSorteio(d.dia);
    if (feriado) avisos.push({ dia: d.dia, texto: `Feriado (${feriado}): sem sorteio${d.sorteios.length ? ', só a Mega da Virada' : ''}` });
    for (const a of d.avisos) if (a.startsWith('Mega-Sena:')) avisos.push({ dia: d.dia, texto: a });
  }
  // a Virada (a do ano e a do anterior, que pode sortear em janeiro): fim das apostas e sorteio
  const noMes = (d: string) => lerDia(d).ano === ano && lerDia(d).mes === mes;
  for (const v of [viradaDoAno(ano - 1), viradaDoAno(ano)]) {
    const nome = `Mega da Virada${v.concurso ? ` ${v.concurso}` : ''}`;
    if (noMes(diaSP(v.apostasAte))) avisos.push({ dia: diaSP(v.apostasAte), texto: `${nome}: apostas até ${horaCheia(v.apostasAte)}` });
    if (noMes(diaSP(v.sorteioEm))) avisos.push({ dia: diaSP(v.sorteioEm), texto: `${nome}: sorteio às ${horaCheia(v.sorteioEm)}${v.confirmada ? '' : ' (a confirmar no cronograma da CAIXA)'}` });
  }
  avisos.sort((a, b) => a.dia.localeCompare(b.dia));

  const loterias: LoteriaNoCalendario[] = SLUGS_MODALIDADE.filter((m) => MODALIDADES[m].diasSorteio.length).map((m) => {
    let proximo: LoteriaNoCalendario['proximo'] = null;
    for (let i = 0, d = hoje; i < 60; i++, d = somarDias(d, 1)) {
      const s = sorteiosNumerados(d, refs).find((x) => x.modalidade === m);
      if (s) {
        proximo = { dia: d, numero: s.numero, destaque: s.destaque };
        break;
      }
    }
    return { modalidade: m, diasSemana: [...MODALIDADES[m].diasSorteio].sort((a, b) => a - b), proximo };
  });

  return {
    ano,
    mes,
    sorteios: dias.reduce((t, d) => t + d.sorteios.length, 0),
    diasComSorteio: dias.filter((d) => d.sorteios.length).length,
    especiais,
    avisos,
    loterias,
  };
}

const horaCheia = (d: Date) => `${Number(horaSP(d).slice(0, 2))}h`;
