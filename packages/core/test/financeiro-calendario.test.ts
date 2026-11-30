import { describe, expect, it } from 'vitest';
import { calendarioFinanceiro, destaquesFinanceiro, validarCorrecaoSobra } from '../minha/financeiro-calendario';

describe('Financeiro: calendário, destaques e correção da sobra', () => {
  it('semanas de segunda a domingo cobrindo o período', () => {
    // 2026-11-26 é quinta; 2026-12-02 é quarta
    const sem = calendarioFinanceiro([{ dia: '2026-11-27', lucro: 120, cotasVendidas: 10 }, { dia: '2026-12-01', lucro: -30, cotasVendidas: 2 }], '2026-11-26', '2026-12-02');
    expect(sem).toHaveLength(2);
    expect(sem[0]![0]).toEqual({ dia: '2026-11-23', lucro: null, fora: true });
    expect(sem[0]![4]).toEqual({ dia: '2026-11-27', lucro: 120, fora: false });
    expect(sem[0]![5]).toEqual({ dia: '2026-11-28', lucro: null, fora: false });
    expect(sem[1]![1]).toEqual({ dia: '2026-12-01', lucro: -30, fora: false });
    expect(sem[1]![6]).toMatchObject({ dia: '2026-12-06', fora: true });
    expect(calendarioFinanceiro([], '2026-12-02', '2026-11-01')).toEqual([]);
  });
  it('melhor e pior dia e o formato mais usado', () => {
    const d = destaquesFinanceiro(
      [
        { dia: '2026-11-27', lucro: 120, cotasVendidas: 10 },
        { dia: '2026-11-28', lucro: -30, cotasVendidas: 2 },
        { dia: '2026-11-29', lucro: 0, cotasVendidas: 0 },
      ],
      [
        { formato: '6J-17D-40C', lucro: 50, estornado: false },
        { formato: '6J-17D-40C', lucro: 20, estornado: false },
        { formato: '1J-8D-10C', lucro: 90, estornado: false },
        { formato: '1J-8D-10C', lucro: 90, estornado: true },
      ],
    );
    expect(d).toMatchObject({ melhorDia: { dia: '2026-11-27' }, piorDia: { dia: '2026-11-28' }, diasComLucro: 1, diasComPrejuizo: 1, formatoMaisUsado: { formato: '6J-17D-40C', boloes: 2, lucro: 70 } });
    expect(destaquesFinanceiro([{ dia: '2026-11-27', lucro: 5, cotasVendidas: 1 }], []).piorDia).toBeNull();
  });
  it('sobra corrigida: só depois do fechamento e entre 0 e as cotas da internet', () => {
    expect(validarCorrecaoSobra({ corrigida: 3, cotasDigitais: 10, encerrado: true })).toBeNull();
    expect(validarCorrecaoSobra({ corrigida: null, cotasDigitais: 10, encerrado: true })).toBeNull();
    expect(validarCorrecaoSobra({ corrigida: 11, cotasDigitais: 10, encerrado: true })).toMatch(/10 cotas/);
    expect(validarCorrecaoSobra({ corrigida: -1, cotasDigitais: 10, encerrado: true })).toMatch(/inteiro/);
    expect(validarCorrecaoSobra({ corrigida: 1, cotasDigitais: 10, encerrado: false })).toMatch(/fechamento/);
  });
});
