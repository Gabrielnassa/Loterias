import { describe, expect, it } from 'vitest';
import { boloesPorUf, dezenasMaisMarcadas, formatosMaisUsados, type BolaoParaFormato } from '../mercado/formatos';

const b = (codigo: string, uf: string, jogos: number, dezenas: number, cotas: number, valor: number, disp: number): BolaoParaFormato => ({ loterica: { codigoCaixa: codigo, uf }, jogos, dezenas, cotasTotal: cotas, valorCotaBase: valor, disponiveis: disp });
const lista = [b('1', 'SP', 6, 7, 20, 30, 0), b('2', 'SP', 6, 7, 20, 34, 10), b('3', 'RJ', 6, 7, 20, 32, 20), b('1', 'SP', 1, 8, 10, 18, 2), b('4', 'RJ', 3, 9, 25, 40, 5)];

describe('formatos, UF e dezenas', () => {
  it('formatos mais colocados com % vendido, lotéricas e participação', () => {
    const f = formatosMaisUsados(lista);
    expect(f[0]).toMatchObject({ formato: '6J-7D-20C', boloes: 3, lotericas: 3, cotaMediaBase: 32, participacao: 0.6 });
    expect(f[0]!.pctVendido).toBeCloseTo(30 / 60);
    expect(formatosMaisUsados(lista, { uf: 'rj' }).map((x) => x.formato)).toEqual(['3J-9D-25C', '6J-7D-20C']);
    expect(formatosMaisUsados(lista, { top: 1 })).toHaveLength(1);
  });
  it('por UF: bolões, lotéricas, R$ colocado e o formato mais usado', () => {
    const u = boloesPorUf(lista);
    expect(u.map((x) => x.uf)).toEqual(['SP', 'RJ']);
    expect(u[0]).toMatchObject({ boloes: 3, lotericas: 2, valor: 20 * 30 + 20 * 34 + 10 * 18, formatoTop: '6J-7D-20C' });
  });
  it('dezenas mais marcadas na amostra (cada jogo conta a dezena uma vez)', () => {
    const d = dezenasMaisMarcadas([[1, 2, 3], [1, 2, 4], [1, 5, 5]], 2);
    expect(d).toEqual({ jogos: 3, dezenas: [{ dezena: 1, vezes: 3, pct: 1 }, { dezena: 2, vezes: 2, pct: 2 / 3 }] });
  });
});
