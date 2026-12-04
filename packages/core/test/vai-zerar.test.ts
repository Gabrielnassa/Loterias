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

describe('limites configuráveis do "Vai zerar?" (RADAR_LIMITES_ZERAR)', () => {
  it('sem texto: padrão (45 min mantido, 6 h finais)', async () => {
    const { lerLimitesZerar, LIMITES_ZERAR } = await import('../mercado/vai-zerar');
    const c = lerLimitesZerar(undefined);
    expect(c.veredito).toEqual(LIMITES_ZERAR);
    expect(c.alerta).toEqual({ manterMin: 45, janelaH: 6, margem: 0.7, prazoCadastroMin: 60 });
    expect(c.erros).toEqual([]);
  });

  it('troca o que vier válido e recusa o resto com o motivo', async () => {
    const { lerLimitesZerar } = await import('../mercado/vai-zerar');
    const c = lerLimitesZerar('{"zera":0.8,"janelaH":4,"manterMin":3,"foo":1,"evitar":"x"}');
    expect(c.veredito.zera).toBe(0.8);
    expect(c.alerta.janelaH).toBe(4);
    expect(c.alerta.manterMin).toBe(45);
    expect(c.erros).toEqual(['manterMin: use um número de 5 a 180', 'foo: chave desconhecida', 'evitar: use um número de 0 a 1']);
    expect(lerLimitesZerar('{"sobra":0.9}').erros).toEqual(['sobra precisa ser menor que zera']);
    expect(lerLimitesZerar('{"sobra":0.9}').veredito.sobra).toBe(0.3);
    expect(lerLimitesZerar('nada').erros).toEqual(['JSON inválido']);
  });

  it('os limites mudam o veredito', async () => {
    const { lerLimitesZerar } = await import('../mercado/vai-zerar');
    const p = previsao([0, 0, 0, 0.5, 0.5], [0, 10, 40]); // zera em 60% dos parecidos
    expect(avaliarZerar({ fracao: 0.6, cotasAVenda: 100, valorAVenda: 1000, previsao: p }).veredito).toBe('em-aberto');
    expect(avaliarZerar({ fracao: 0.6, cotasAVenda: 100, valorAVenda: 1000, previsao: p }, lerLimitesZerar('{"zera":0.6}').veredito).veredito).toBe('deve-zerar');
  });
});

describe('prazo de cadastro do bolão', () => {
  it('padrão 1 h 15 antes do fechamento, configurável e null depois do prazo', async () => {
    const { prazoDeCadastro, lerLimitesZerar, PRAZO_CADASTRO_MIN } = await import('../mercado/vai-zerar');
    const fecha = new Date('2026-12-04T23:45:00Z'); // 20:45 em SP
    const p = prazoDeCadastro(fecha, new Date('2026-12-04T21:00:00Z'));
    expect(PRAZO_CADASTRO_MIN).toBe(75);
    expect(p.ate.toISOString()).toBe('2026-12-04T22:30:00.000Z'); // 19:30 em SP
    expect(p.faltaMin).toBe(90);
    expect(prazoDeCadastro(fecha, new Date('2026-12-04T22:30:00Z')).faltaMin).toBeNull();
    expect(prazoDeCadastro(fecha, new Date('2026-12-04T21:00:00Z'), 30).faltaMin).toBe(135);
    expect(lerLimitesZerar('{"cadastroMin":60}').cadastroMin).toBe(60);
    expect(lerLimitesZerar('{"cadastroMin":999}').cadastroMin).toBe(75);
    expect(lerLimitesZerar('{"cadastroMin":999}').erros[0]).toMatch(/cadastroMin/);
    expect(lerLimitesZerar(null).cadastroMin).toBe(75);
  });
});
