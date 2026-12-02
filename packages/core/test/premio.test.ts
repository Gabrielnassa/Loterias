import { describe, expect, it } from 'vitest';
import { lerValorPremio, premioEfetivo } from '../mercado/premio';

describe('prêmio do próximo concurso', () => {
  it('oficial vence e trava a edição; sem oficial vale o informado', () => {
    expect(premioEfetivo(3_000_000, 5_000_000)).toEqual({ valor: 3_000_000, origem: 'caixa', editavel: false });
    expect(premioEfetivo(null, 5_000_000)).toEqual({ valor: 5_000_000, origem: 'informado', editavel: true });
    expect(premioEfetivo(0, 5_000_000)).toEqual({ valor: 5_000_000, origem: 'informado', editavel: true });
    expect(premioEfetivo(null, null)).toEqual({ valor: null, origem: null, editavel: true });
  });

  it('lê valores do jeito que a pessoa escreve', () => {
    expect(lerValorPremio('R$ 3.500.000')).toBe(3_500_000);
    expect(lerValorPremio('3.500.000,00')).toBe(3_500_000);
    expect(lerValorPremio('3,5 milhões')).toBe(3_500_000);
    expect(lerValorPremio('3,5 mi')).toBe(3_500_000);
    expect(lerValorPremio('45 milhões')).toBe(45_000_000);
    expect(lerValorPremio('800 mil')).toBe(800_000);
    expect(lerValorPremio('1,2 bilhão')).toBe(1_200_000_000);
    expect(lerValorPremio('45000000')).toBe(45_000_000);
    expect(lerValorPremio('')).toBeNull();
    expect(() => lerValorPremio('muito')).toThrow(/inválido/);
    expect(() => lerValorPremio('10')).toThrow(/razoável/);
  });
});
