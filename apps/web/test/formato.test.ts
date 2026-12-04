import { describe, expect, it } from 'vitest';
import { fmtMoeda, fmtMoedaCurta } from '../lib/formato';

describe('fmtMoedaCurta (indicadores estreitos)', () => {
  it('abrevia milhões, bilhões e milhares com no máximo 3 algarismos', () => {
    expect(fmtMoedaCurta(850_000_000)).toBe('R$ 850 mi');
    expect(fmtMoedaCurta(3_921_103.38)).toBe('R$ 3,92 mi');
    expect(fmtMoedaCurta(12_345_678)).toBe('R$ 12,3 mi');
    expect(fmtMoedaCurta(1_200_000_000)).toBe('R$ 1,2 bi');
    expect(fmtMoedaCurta(48_700)).toBe('R$ 48,7 mil');
    expect(fmtMoedaCurta(250_000)).toBe('R$ 250 mil');
  });
  it('abaixo de R$ 10 mil mostra o valor inteiro; negativo com o sinal de menos', () => {
    expect(fmtMoedaCurta(9_999.5)).toBe(fmtMoeda(9_999.5));
    expect(fmtMoedaCurta(-2_500_000)).toBe('−R$ 2,5 mi');
    expect(fmtMoeda(-10).startsWith('−')).toBe(true);
  });
});
