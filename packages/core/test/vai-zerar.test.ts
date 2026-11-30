import { describe, expect, it } from 'vitest';
import type { Previsao } from '../mercado/previsao';
import { avaliarZerar } from '../mercado/vai-zerar';

const previsao = (razoes: number[], cotas: [number, number, number], valor = 100): Previsao => ({
  fracao: 0.6,
  cotasSobra: { previsto: cotas[1], min: cotas[0], max: cotas[2] },
  boloesSobra: { previsto: 1, min: 0, max: 2 },
  valorSobra: { previsto: valor, min: 0, max: valor * 2 },
  picoEm: null,
  minimoParaZerar: null,
  sobraPorFaixa: [],
  parecidos: razoes.map((r, i) => ({ chave: `c${i}`, abreEm: new Date(0), distancia: i, razaoCotas: r, cotasSobra: 0, boloesSobra: 0 })),
});

describe('vai zerar?', () => {
  it('ainda cedo no começo da janela, mesmo com previsão', () => {
    const a = avaliarZerar({ fracao: 0.1, cotasAVenda: 100, valorAVenda: 1000, previsao: previsao([0, 0, 0], [0, 0, 0]) });
    expect(a.veredito).toBe('ainda-cedo');
    expect(a.recomendacao).toBe('com-cuidado');
  });
  it('deve zerar quando quase todos os parecidos zerariam: bom para abrir', () => {
    const a = avaliarZerar({ fracao: 0.6, cotasAVenda: 100, valorAVenda: 1000, previsao: previsao([0, 0, 0, 0.001, 0.3], [0, 0, 30]) });
    expect(a.chanceZerar).toBeCloseTo(0.8);
    expect(a).toMatchObject({ veredito: 'deve-zerar', recomendacao: 'bom-para-abrir', maturidade: 'firme' });
  });
  it('deve sobrar quando quase nenhum zera; evitar se sobra mais de 30% do R$', () => {
    const a = avaliarZerar({ fracao: 0.7, cotasAVenda: 100, valorAVenda: 1000, previsao: previsao([0.4, 0.5, 0.6, 0], [20, 40, 60], 450) });
    expect(a.veredito).toBe('deve-sobrar');
    expect(a.pctValorSobra).toBeCloseTo(0.45);
    expect(a.recomendacao).toBe('evitar');
    const b = avaliarZerar({ fracao: 0.7, cotasAVenda: 100, valorAVenda: 1000, previsao: previsao([0.4, 0.5, 0.6, 0], [20, 40, 60], 100) });
    expect(b.recomendacao).toBe('com-cuidado');
  });
  it('em aberto no meio do caminho; sem nada à venda = zerou', () => {
    expect(avaliarZerar({ fracao: 0.4, cotasAVenda: 100, valorAVenda: 1000, previsao: previsao([0, 0, 0.5, 0.5], [0, 10, 40]) }).veredito).toBe('em-aberto');
    expect(avaliarZerar({ fracao: 0.4, cotasAVenda: 0, valorAVenda: 0, previsao: null }).veredito).toBe('deve-zerar');
  });
  it('sem previsão: ainda cedo', () => {
    expect(avaliarZerar({ fracao: 0.8, cotasAVenda: 10, valorAVenda: 100, previsao: null }).veredito).toBe('ainda-cedo');
  });
});
