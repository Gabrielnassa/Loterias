import { describe, expect, it } from 'vitest';
import { resumoPorConcurso, type LinhaParaResumo } from '../minha/resumo-concurso';

const col = (cidade: number, uf: number, brasil: number) => ({
  cidade: { posicao: cidade, pagina: Math.ceil(cidade / 30) },
  uf: { posicao: uf, pagina: Math.ceil(uf / 30) },
  brasil: { posicao: brasil, pagina: Math.ceil(brasil / 30) },
});

const base = (o: Partial<LinhaParaResumo>): LinhaParaResumo => ({
  modalidade: 'mega-sena',
  concurso: 2950,
  status: 'a_venda',
  estornado: false,
  cotasTotal: 10,
  vendidasInternet: 0,
  vendidasBalcao: 0,
  disponiveis: 10,
  valorCota: 20,
  recebido: 0,
  lucro: 0,
  colocacaoAtual: null,
  colocacaoEntrada: null,
  ...o,
});

describe('resumoPorConcurso', () => {
  it('soma internet, balcão, à venda e sobra; estornado fica de fora', () => {
    const [r] = resumoPorConcurso([
      base({ vendidasInternet: 4, vendidasBalcao: 2, disponiveis: 4, recebido: 162, lucro: 10.5, valorCota: 20 }),
      base({ status: 'esgotado', vendidasInternet: 10, disponiveis: 0, recebido: 270, lucro: 70.1, valorCota: 15.5 }),
      base({ estornado: true, vendidasInternet: 3, disponiveis: 7, recebido: 81, lucro: -50, valorCota: 99 }),
    ]);
    expect(r!.boloes).toBe(2);
    expect(r!.estornados).toBe(1);
    expect(r!.aVenda).toBe(1);
    expect(r!.esgotados).toBe(1);
    expect(r!.cotas).toEqual({ total: 20, internet: 14, balcao: 2, aVenda: 4, sobra: 0 });
    expect(r!.pctVendido).toBeCloseTo(0.8);
    expect(r!.faixaCota).toEqual({ min: 15.5, max: 20 });
    expect(r!.recebido).toBe(432);
    expect(r!.lucro).toBe(80.6);
    expect(r!.emAberto).toBe(true);
  });

  it('melhor colocação por escopo: a atual do que está à venda, a de entrada dos outros', () => {
    const [r] = resumoPorConcurso([
      base({ colocacaoEntrada: col(5, 40, 300), colocacaoAtual: col(12, 65, 410) }),
      base({ status: 'esgotado', disponiveis: 0, vendidasInternet: 10, colocacaoEntrada: col(9, 33, 350) }),
      base({ estornado: true, colocacaoEntrada: col(1, 1, 1) }),
    ]);
    expect(r!.melhor.cidade).toEqual({ posicao: 9, pagina: 1 });
    expect(r!.melhor.uf).toEqual({ posicao: 33, pagina: 2 });
    expect(r!.melhor.brasil).toEqual({ posicao: 350, pagina: 12 });
  });

  it('encerrado conta a sobra; ordem: em aberto pelo fechamento, depois encerrados do mais recente', () => {
    const d = (s: string) => new Date(s);
    const rs = resumoPorConcurso([
      base({ modalidade: 'quina', concurso: 6800, status: 'encerrado', disponiveis: 3, vendidasInternet: 7, sorteioEm: d('2026-12-01T23:00:00Z') }),
      base({ modalidade: 'lotofacil', concurso: 3500, fechaEm: d('2026-12-03T22:00:00Z') }),
      base({ modalidade: 'quina', concurso: 6802, status: 'encerrado', disponiveis: 0, vendidasInternet: 10, sorteioEm: d('2026-12-02T23:00:00Z') }),
      base({ modalidade: 'mega-sena', concurso: 2950, fechaEm: d('2026-12-03T20:00:00Z') }),
    ]);
    expect(rs.map((r) => `${r.modalidade}${r.concurso}`)).toEqual(['mega-sena2950', 'lotofacil3500', 'quina6802', 'quina6800']);
    expect(rs[3]!.cotas.sobra).toBe(3);
    expect(rs[3]!.encerrados).toBe(1);
    expect(rs[2]!.esgotados).toBe(1);
    expect(rs[3]!.emAberto).toBe(false);
  });

  it('só estornados: sem cotas e sem faixa', () => {
    const [r] = resumoPorConcurso([base({ estornado: true })]);
    expect(r!.boloes).toBe(0);
    expect(r!.pctVendido).toBeNull();
    expect(r!.faixaCota).toBeNull();
    expect(r!.melhor).toEqual({ cidade: null, uf: null, brasil: null });
  });
});
