import { describe, expect, it } from 'vitest';
import { abriuRapidoNoMes, mesVizinho } from '../minha/posicao';
import type { AberturaInfo, ParticipacaoInfo } from '../raio-x/semanal';
import { horarioSP } from '../tempo/fuso';

const loja = { codigoCaixa: '2894', nome: 'Loja', cidade: 'São Paulo', uf: 'SP' };
const ab = (id: string, dia: number, modalidade: AberturaInfo['modalidade'] = 'mega-sena', mes = 12): AberturaInfo => ({ id, modalidade, t0: horarioSP(2026, mes, dia, 21, 45) });
const part = (aberturaId: string, t0: Date, atrasoS: number, extra: Partial<ParticipacaoInfo> = {}): ParticipacaoInfo => ({
  aberturaId,
  lotericaCodigo: '2894',
  primeiroEm: new Date(t0.getTime() + atrasoS * 1000),
  atrasoS,
  posCidade: 5,
  posUf: 40,
  posBrasil: 300,
  nBoloes1h: 2,
  valor1h: 300,
  ...extra,
});

describe('Abriu rápido? (calendário do mês)', () => {
  const a1 = ab('a1', 1);
  const a1q = ab('a1q', 1, 'quina');
  const a2 = ab('a2', 2);
  const a3 = ab('a3', 3);
  const a4 = ab('a4', 4);
  const aberturas = [a1, a1q, a2, a3, a4, ab('nov', 28, 'mega-sena', 11)];
  const participacoes = [
    part('a1', a1.t0, 95, { sobra: 0 }), // médio na Mega
    part('a1q', a1q.t0, 20, { sobra: 42.5 }), // rápido na Quina: o dia vale o mais rápido; sobra soma
    part('a2', a2.t0, 300), // lento, ainda sem sobra (null)
    part('a3', a3.t0, 59.9, { sobra: 0 }), // rápido (até 1 min)
    { ...part('a4', a4.t0, 10), lotericaCodigo: '9999' }, // outra loja: a 4 não abriu
  ];
  const ate = horarioSP(2026, 12, 4, 23, 0);

  it('um dia por dia do mês, com a hora e a velocidade do 1º bolão mais rápido do dia', () => {
    const m = abriuRapidoNoMes(loja, aberturas, participacoes, { ate });
    expect(m.mes).toBe('2026-12');
    expect(m.dias).toHaveLength(31);
    expect(m.dias[0]).toMatchObject({ dia: '2026-12-01', participou: true, velocidade: 'rapido', aberturaId: 'a1q', hora: '21:45:20', paginaUf: 2, sobra: 42.5 });
    expect(m.dias[1]).toMatchObject({ velocidade: 'lento', sobra: null });
    expect(m.dias[2]).toMatchObject({ velocidade: 'rapido', sobra: 0 });
    expect(m.dias[3]).toMatchObject({ houveAbertura: true, participou: false, futuro: false });
    expect(m.dias[4]).toMatchObject({ houveAbertura: false, futuro: true });
    expect(m.resumo).toEqual({ diasComAbertura: 4, diasQueAbriu: 3, rapidos: 2, medios: 0, lentos: 1, comSobra: 1, naoAbriu: 1 });
    expect(m.anterior).toBe('2026-11');
    expect(m.proximo).toBeNull();
  });

  it('filtro por loteria e mês anterior; mês inválido ou futuro volta ao de hoje', () => {
    const mega = abriuRapidoNoMes(loja, aberturas, participacoes, { ate, modalidade: 'mega-sena' });
    expect(mega.dias[0]).toMatchObject({ velocidade: 'medio', sobra: 0 });
    const nov = abriuRapidoNoMes(loja, aberturas, participacoes, { ate, mes: '2026-11' });
    expect(nov.dias).toHaveLength(30);
    expect(nov.dias.find((d) => d.dia === '2026-11-28')).toMatchObject({ houveAbertura: true, participou: false });
    expect(nov.proximo).toBe('2026-12');
    expect(abriuRapidoNoMes(loja, aberturas, participacoes, { ate, mes: '2027-01' }).mes).toBe('2026-12');
    expect(abriuRapidoNoMes(loja, aberturas, participacoes, { ate, mes: '2026-13' }).mes).toBe('2026-12');
  });

  it('aberturas depois do instante de referência não contam', () => {
    const m = abriuRapidoNoMes(loja, aberturas, participacoes, { ate: horarioSP(2026, 12, 2, 12, 0) });
    expect(m.dias[1]).toMatchObject({ houveAbertura: false, participou: false });
    expect(m.dias[2]!.futuro).toBe(true);
  });

  it('mês vizinho atravessa o ano', () => {
    expect(mesVizinho('2026-01', -1)).toBe('2025-12');
    expect(mesVizinho('2026-12', 1)).toBe('2027-01');
    expect(mesVizinho('2026-07', 0)).toBe('2026-07');
  });
});
