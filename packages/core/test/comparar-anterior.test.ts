import { describe, expect, it } from 'vitest';
import { compararComAnterior } from '../mercado/comparar-anterior';

const e = (valorInserido: number, inseridos: number, pctVendido: number) => ({ inseridos, valorInserido, boloesAVenda: 0, cotasAVenda: 0, valorAVenda: 0, pctVendido });

describe('comparação com o concurso anterior na mesma altura da janela', () => {
  it('variação relativa do R$ e dos bolões e diferença do % vendido', () => {
    const c = compararComAnterior(e(11_200, 120, 0.42), e(10_000, 100, 0.4), 3091);
    expect(c).toEqual({ concursoAnterior: 3091, variacaoValor: 0.12, variacaoBoloes: 0.2, difPctVendido: 0.02 });
  });
  it('anterior sem nada: variação indefinida', () => {
    expect(compararComAnterior(e(500, 5, 0.1), e(0, 0, 0), 1).variacaoValor).toBeNull();
  });
});
