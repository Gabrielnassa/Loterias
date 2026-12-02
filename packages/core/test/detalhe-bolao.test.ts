import { describe, expect, it } from 'vitest';
import { detalheDoBolao } from '../minha/detalhe-bolao';
import type { BolaoMinha } from '../minha/financeiro-mkp';

const base: BolaoMinha = {
  id: '1',
  modalidade: 'mega-sena',
  concurso: 3090,
  inseridoEm: new Date('2026-12-01T22:00:00Z'),
  cotasTotal: 10,
  cotasDigitais: 8,
  cotasDisponiveis: 3,
  valorCotaBase: 20,
  sobraFinal: null,
  estornado: false,
};

describe('detalhe do bolão', () => {
  it('separa internet, balcão e à venda; cota com e sem tarifa (truncada)', () => {
    const d = detalheDoBolao({ ...base, valorCotaBase: 20.16 });
    expect(d.cotas).toEqual({ total: 10, internet: 8, balcao: 2, aVenda: 3, vendidasInternet: 5, vendidas: 7 });
    expect(d.cota).toEqual({ base: 20.16, tarifa: 7.05, comTarifa: 27.21 });
    expect(d.encerrado).toBe(false);
  });

  it('break-even sem comissão pede mais cotas que com comissão', () => {
    const vazio = { ...base, cotasDigitais: 10, cotasDisponiveis: 10 };
    const d = detalheDoBolao(vazio);
    expect(d.breakEven.comComissao.cotasFaltando).toBe(7); // 67,7% de 10
    expect(d.breakEven.semComissao.cotasFaltando).toBe(8); // 1/(1+0,35) = 74,1%
    expect(d.breakEven.semComissao.pctNecessario!).toBeGreaterThan(d.breakEven.comComissao.pctNecessario!);
  });

  it('encerrado: nada à venda; eventos em ordem; taxa de sobra da faixa da cota', () => {
    const d = detalheDoBolao(
      { ...base, sobraFinal: 2 },
      {
        eventos: [
          { tipo: 'venda', em: new Date('2026-12-01T23:00:00Z'), quantidade: 3, inferido: false },
          { tipo: 'bolao_novo', em: new Date('2026-12-01T22:00:00Z'), quantidade: null, inferido: false },
        ],
        faixas: [
          { faixa: 'até R$ 10', boloes: 9, cotas: 90, cotasVendidas: 80, pctVendido: 0.89, pctEsgotou: 0.5, valorSobra: 50, pctSobraValor: 0.11 },
          { faixa: 'R$ 10-25', boloes: 20, cotas: 200, cotasVendidas: 150, pctVendido: 0.75, pctEsgotou: 0.4, valorSobra: 900, pctSobraValor: 0.25 },
        ],
      },
    );
    expect(d.cotas.aVenda).toBe(0);
    expect(d.encerrado).toBe(true);
    expect(d.eventos.map((e) => e.tipo)).toEqual(['bolao_novo', 'venda']);
    expect(d.faixa).toEqual({ nome: 'R$ 10-25', boloes: 20, pctVendido: 0.75, pctSobraValor: 0.25, pctEsgotou: 0.4 });
    expect(detalheDoBolao(base, { faixas: [] }).faixa).toBeNull();
  });

  it('estornado zera o financeiro', () => {
    const d = detalheDoBolao({ ...base, estornado: true });
    expect(d.financeiro.lucro).toBe(0);
    expect(d.financeiro.tarifa).toBe(0);
  });
});
