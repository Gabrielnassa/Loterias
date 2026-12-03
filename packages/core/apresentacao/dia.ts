import { proximaAbertura } from '../abertura/simulador-posicao';
import { sorteiosDoDia } from '../calendario/sorteios';
import { MODALIDADES, type ModalidadeSlug } from '../dominio/modalidades';
import { diaSP } from '../tempo/fuso';

/**
 * Faixa "hoje" da página de apresentação: os sorteios do dia pelo calendário de referência e a
 * próxima abertura (ou a que está acontecendo) pelo horário padrão. Não depende de dados coletados,
 * então funciona igual no servidor, na demonstração e antes de a coleta ligar.
 */
export interface SorteioResumido {
  modalidade: ModalidadeSlug;
  nome: string;
  cor: string;
  sorteioEm: Date;
}

export interface ResumoDoDia {
  /** Dia no fuso de São Paulo (AAAA-MM-DD). */
  dia: string;
  /** 1 = segunda ... 7 = domingo. */
  diaSemana: number;
  sorteios: SorteioResumido[];
  /** Concurso especial do dia (ex.: Mega da Virada). */
  especial: string | null;
  avisos: string[];
  abertura: { t0: Date; emAndamento: boolean; faltaS: number };
}

export function resumoDoDia(agora: Date): ResumoDoDia {
  const dia = diaSP(agora);
  const cal = sorteiosDoDia(dia);
  const ab = proximaAbertura(agora);
  return {
    dia,
    diaSemana: cal.diaSemana,
    sorteios: cal.sorteios.map((s) => ({ modalidade: s.modalidade, nome: MODALIDADES[s.modalidade].nome, cor: MODALIDADES[s.modalidade].cor, sorteioEm: s.sorteioEm })),
    especial: cal.sorteios.find((s) => s.especial)?.especial ?? null,
    avisos: cal.avisos,
    abertura: { t0: ab.t0, emAndamento: ab.emAndamento, faltaS: ab.faltaS },
  };
}

/** Segundos como relógio: 9296 → "02:34:56"; acima de 99 h mostra só as horas cheias + "h". */
export function relogioDaFalta(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  if (h > 99) return `${h}h`;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(h)}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
