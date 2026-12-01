import { describe, expect, it } from 'vitest';
import { caixaCentral, extratoDaLoja, lancamentoDeTarifacao, type Fechamento, type Lancamento } from '../gestao/gestao';

const lanc = (dia: string, tipo: Lancamento['tipo'], valor: number, categoria = 'outras-receitas', descricao = ''): { dia: string; dados: Lancamento } => ({ dia, dados: { tipo, categoria, descricao, valor, forma: 'dinheiro' } });

describe('extrato da lotérica', () => {
  it('saldo corrido lançamento a lançamento, com o saldo antes do período', () => {
    const e = extratoDaLoja(
      [lanc('2026-10-30', 'receita', 100), lanc('2026-11-02', 'despesa', 30, 'aluguel', 'Aluguel'), lanc('2026-11-01', 'receita', 50, 'boloes'), lanc('2026-11-02', 'saldo-inicial', 10, 'saldo'), lanc('2026-12-01', 'receita', 999)],
      '2026-11-01',
      '2026-11-30',
    );
    expect(e.saldoInicial).toBe(100);
    expect(e.linhas.map((l) => [l.dia, l.entrada, l.saida, l.saldo])).toEqual([
      ['2026-11-01', 50, 0, 150],
      ['2026-11-02', 10, 0, 160],
      ['2026-11-02', 0, 30, 130],
    ]);
    expect(e.linhas[2]!.descricao).toBe('Aluguel');
    expect(e.linhas[0]!.descricao).toBe('Tarifas de bolão');
    expect([e.entradas, e.saidas, e.saldoFinal]).toEqual([60, 30, 130]);
  });
});

describe('caixa central do dia', () => {
  const f = (caixaId: string, contado: number, eletronico: number): Fechamento => ({ caixaId, trocoInicial: 100, entradas: 1000, saidas: 200, sangrias: 500, suprimentos: 0, eletronico, contado });
  it('gavetas + cofre em espécie, eletrônico à parte e caixas pendentes', () => {
    const c = caixaCentral({ caixas: [{ id: 'a', nome: 'TFL 1' }, { id: 'b', nome: 'TFL 2' }, { id: 'c', nome: 'Federal' }], fechamentos: [f('a', 400, 50), f('b', 399, 20)], saldoCofre: 2500 });
    expect(c).toEqual({ gavetas: 799, eletronico: 70, cofre: 2500, emEspecie: 3299, pendentes: ['Federal'], quebraDoDia: -1 });
  });
});

describe('tarifação dos bolões no DRE', () => {
  it('lança tarifa − sobra + comissão no último dia do mês, sem duplicar', () => {
    const l = lancamentoDeTarifacao('2026-11', { tarifa: 700, comissao: 86.1, sobra: 300 }, [])!;
    expect(l.dia).toBe('2026-11-30');
    expect(l.dados).toMatchObject({ tipo: 'receita', categoria: 'boloes', valor: 486.1, forma: 'banco' });
    expect(lancamentoDeTarifacao('2026-11', { tarifa: 1, comissao: 0, sobra: 0 }, [{ dia: '2026-11-10', dados: l.dados }])).toBeNull();
    const prejuizo = lancamentoDeTarifacao('2026-11', { tarifa: 100, comissao: 0, sobra: 300 }, [])!;
    expect(prejuizo.dados).toMatchObject({ tipo: 'despesa', valor: 200 });
  });
});
