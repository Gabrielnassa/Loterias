import { isodowDoDia, somarDias } from '../tempo/fuso';

/**
 * Financeiro MKP › visão do período: calendário com o resultado de cada dia (semana = segunda a domingo),
 * melhor e pior dia, formato mais usado e a correção manual da sobra no fechamento (cotas que estavam "em
 * pagamento" quando o concurso fechou e depois voltaram ou foram pagas: o coletor não vê isso).
 */
export interface DiaResultado {
  dia: string;
  lucro: number;
  cotasVendidas: number;
}

export interface CelulaCalendario {
  dia: string;
  /** null = sem bolão nesse dia. */
  lucro: number | null;
  /** Fora do período escolhido (só completa a semana). */
  fora: boolean;
}

/** Semanas (seg..dom) que cobrem o período, com o resultado de cada dia. */
export function calendarioFinanceiro(porDia: readonly DiaResultado[], de: string, ate: string): CelulaCalendario[][] {
  if (de > ate) return [];
  const mapa = new Map(porDia.map((d) => [d.dia, d.lucro]));
  const inicio = somarDias(de, -(isodowDoDia(de) - 1));
  const fim = somarDias(ate, 7 - isodowDoDia(ate));
  const semanas: CelulaCalendario[][] = [];
  for (let d = inicio; d <= fim; d = somarDias(d, 7)) {
    semanas.push(Array.from({ length: 7 }, (_, i) => {
      const dia = somarDias(d, i);
      const fora = dia < de || dia > ate;
      return { dia, lucro: fora ? null : (mapa.get(dia) ?? null), fora };
    }));
  }
  return semanas;
}

export interface DestaquesFinanceiro {
  melhorDia: DiaResultado | null;
  piorDia: DiaResultado | null;
  diasComLucro: number;
  diasComPrejuizo: number;
  formatoMaisUsado: { formato: string; boloes: number; lucro: number } | null;
}

export function destaquesFinanceiro(porDia: readonly DiaResultado[], boloes: readonly { formato?: string | null; lucro: number; estornado: boolean }[]): DestaquesFinanceiro {
  const dias = porDia.filter((d) => d.cotasVendidas > 0 || d.lucro !== 0);
  const melhor = dias.length ? dias.reduce((m, d) => (d.lucro > m.lucro ? d : m)) : null;
  const pior = dias.length ? dias.reduce((m, d) => (d.lucro < m.lucro ? d : m)) : null;
  const formatos = new Map<string, { boloes: number; lucro: number }>();
  for (const b of boloes) {
    if (b.estornado || !b.formato) continue;
    const f = formatos.get(b.formato) ?? { boloes: 0, lucro: 0 };
    f.boloes++;
    f.lucro += b.lucro;
    formatos.set(b.formato, f);
  }
  const top = [...formatos.entries()].sort((a, b) => b[1].boloes - a[1].boloes || b[1].lucro - a[1].lucro)[0];
  return {
    melhorDia: melhor,
    // com um dia só, ele é o melhor; não repete como pior
    piorDia: dias.length > 1 ? pior : null,
    diasComLucro: dias.filter((d) => d.lucro > 0).length,
    diasComPrejuizo: dias.filter((d) => d.lucro < 0).length,
    formatoMaisUsado: top ? { formato: top[0], boloes: top[1].boloes, lucro: Math.round(top[1].lucro * 100) / 100 } : null,
  };
}

/**
 * Correção manual da sobra de um bolão encerrado: entre 0 e as cotas da internet (o balcão não sobra).
 * null = volta a valer a sobra lida pelo coletor.
 */
export function validarCorrecaoSobra(e: { corrigida: number | null; cotasDigitais: number; encerrado: boolean }): string | null {
  if (!e.encerrado) return 'só dá para corrigir a sobra depois do fechamento do concurso';
  if (e.corrigida === null) return null;
  if (!Number.isInteger(e.corrigida) || e.corrigida < 0) return 'a sobra precisa ser um número inteiro de cotas';
  if (e.corrigida > e.cotasDigitais) return `a sobra não pode passar das ${e.cotasDigitais} cotas da internet`;
  return null;
}
