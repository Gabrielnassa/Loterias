import { describe, expect, it } from 'vitest';
import type { BolaoMercado } from '../mercado/vitrine';
import { resultadoBolao } from '../regras/financeiro';
import { resumoDaLojaNaVitrine } from '../minha/resumo-vitrine';

const L = { codigoCaixa: '2894', nome: 'Loja Teste', cidade: 'São Paulo', uf: 'SP' };
const OUTRA = { codigoCaixa: '1234', nome: 'Outra', cidade: 'São Paulo', uf: 'SP' };
const b = (o: Partial<BolaoMercado>): BolaoMercado => ({
  id: Math.random().toString(36),
  loterica: L,
  modalidade: 'mega-sena',
  concurso: 3090,
  jogos: 1,
  dezenas: 8,
  cotasTotal: 10,
  valorCotaBase: 16.8,
  fila: 1,
  entrouEm: 1000,
  disponiveisNaEntrada: 10,
  mudancas: [],
  saiuEm: null,
  ...o,
});

describe('resumo da sua lotérica na vitrine (Início)', () => {
  it('soma por modalidade só os bolões da loja que já tinham entrado, com o resultado parcial do Financeiro', () => {
    const boloes = [
      b({ mudancas: [[2000, 6]] }), // 4 vendidas
      b({ saiuEm: 3000 }), // esgotou
      b({ entrouEm: 9000 }), // ainda não entrou em t
      b({ loterica: OUTRA, mudancas: [[2000, 0]] }),
      b({ modalidade: 'quina', concurso: 6900, cotasTotal: 5, disponiveisNaEntrada: 5, valorCotaBase: 4.5, loterica: { ...L, codigoCaixa: '21.002894-7' } }),
    ];
    const r = resumoDaLojaNaVitrine(boloes, '2894', 5000);
    expect(r.porModalidade.map((l) => [l.modalidade, l.boloes, l.aVenda, l.cotasVendidas, l.cotasTotal])).toEqual([
      ['mega-sena', 2, 1, 14, 20],
      ['quina', 1, 1, 0, 5],
    ]);
    const esperado = resultadoBolao({ cotasTotal: 10, valorCotaBase: 16.8, cotasVendidasInternet: 4 });
    const esgotado = resultadoBolao({ cotasTotal: 10, valorCotaBase: 16.8, cotasVendidasInternet: 10 });
    expect(r.porModalidade[0]!.tarifa).toBeCloseTo(esperado.tarifa + esgotado.tarifa, 2);
    expect(r.porModalidade[0]!.lucro).toBeCloseTo(esperado.lucro + esgotado.lucro, 2);
    expect(r.total.boloes).toBe(3);
    expect(r.total.aVenda).toBe(2);
  });

  it('loja sem bolões: tudo zero', () => {
    const r = resumoDaLojaNaVitrine([b({ loterica: OUTRA })], '2894', 5000);
    expect(r.porModalidade).toEqual([]);
    expect(r.total.boloes).toBe(0);
    expect(r.total.lucro).toBe(0);
  });
});
