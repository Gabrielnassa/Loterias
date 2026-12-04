import { describe, expect, it } from 'vitest';
import { filtrarConferencia, intervaloDoPeriodo, lerMostrar, lerOrdem, lerPeriodo, type LinhaConferivel } from '../minha/filtro-conferencia';

const l = (modalidade: LinhaConferivel['modalidade'], concurso: number, data: string, premio: number, loja: number, acertos: number | null, faixas: string[] = []): LinhaConferivel => ({
  modalidade, concurso, dataApuracao: data, formato: '6J-7D-20C', melhorAcerto: acertos, faixasTexto: faixas, premioTotal: premio, premioLoterica: loja,
});
const linhas = [l('mega-sena', 3088, '2026-11-19', 730, 73, 4, ['Quadra']), l('lotofacil', 3784, '2026-11-28', 0, 0, 10), l('quina', 6900, '2026-11-25', 90, 0, 3, ['Terno']), l('mega-sena', 3087, '2026-11-15', 0, 0, 2)];

describe('Conferência: filtros, busca e ordem', () => {
  it('premiados, seu prêmio e por loteria', () => {
    expect(filtrarConferencia(linhas, { mostrar: 'premiados' }).map((x) => x.concurso)).toEqual([6900, 3088]);
    expect(filtrarConferencia(linhas, { mostrar: 'seu-premio' }).map((x) => x.concurso)).toEqual([3088]);
    expect(filtrarConferencia(linhas, { modalidade: 'mega-sena' }).map((x) => x.concurso)).toEqual([3088, 3087]);
  });
  it('busca sem acento por loteria, concurso e faixa (todas as palavras)', () => {
    expect(filtrarConferencia(linhas, { busca: 'loto' }).map((x) => x.concurso)).toEqual([3784]);
    expect(filtrarConferencia(linhas, { busca: 'Mega 3088' }).map((x) => x.concurso)).toEqual([3088]);
    expect(filtrarConferencia(linhas, { busca: 'quadra' }).map((x) => x.concurso)).toEqual([3088]);
    expect(filtrarConferencia(linhas, { busca: 'lotofácil quadra' })).toEqual([]);
  });
  it('ordens: data, prêmio, seu prêmio, acertos', () => {
    expect(filtrarConferencia(linhas).map((x) => x.concurso)).toEqual([3784, 6900, 3088, 3087]);
    expect(filtrarConferencia(linhas, { ordem: 'premio' }).map((x) => x.concurso)).toEqual([3088, 6900, 3784, 3087]);
    expect(filtrarConferencia(linhas, { ordem: 'acertos' })[0]!.concurso).toBe(3784);
    expect(filtrarConferencia(linhas, { ordem: 'seu-premio' })[0]!.concurso).toBe(3088);
  });
  it('lê os parâmetros com padrão seguro', () => {
    expect([lerMostrar('x'), lerOrdem(null), lerPeriodo('365'), lerPeriodo('1000'), lerPeriodo('mes-passado'), lerPeriodo(undefined)]).toEqual(['todos', 'data', '365', '30', 'mes-passado', '30']);
  });
  it('períodos: últimos dias contam hoje; mês passado inteiro (virada de ano e fevereiro); este ano; tudo', () => {
    expect(intervaloDoPeriodo('7', '2026-12-04')).toEqual({ de: '2026-11-28', ate: '2026-12-04' });
    expect(intervaloDoPeriodo('este-mes', '2026-12-04')).toEqual({ de: '2026-12-01', ate: '2026-12-04' });
    expect(intervaloDoPeriodo('mes-passado', '2026-12-04')).toEqual({ de: '2026-11-01', ate: '2026-11-30' });
    expect(intervaloDoPeriodo('mes-passado', '2027-01-15')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
    expect(intervaloDoPeriodo('mes-passado', '2028-03-01')).toEqual({ de: '2028-02-01', ate: '2028-02-29' });
    expect(intervaloDoPeriodo('este-ano', '2026-12-04')).toEqual({ de: '2026-01-01', ate: '2026-12-04' });
    expect(intervaloDoPeriodo('tudo', '2026-12-04')).toEqual({ de: null, ate: '2026-12-04' });
  });
});
