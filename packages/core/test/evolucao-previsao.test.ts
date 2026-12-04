import { describe, expect, it } from 'vitest';
import { evolucaoDaPrevisao, previsaoPorMinuto } from '../mercado/evolucao-previsao';

const p = (h: number, v: number) => ({ em: new Date(Date.UTC(2026, 11, 1, h)), valorSobra: { previsto: v, min: v * 0.8, max: v * 1.2 } });

describe('evolução da previsão de sobra', () => {
  it('firme quando os 3 últimos ficam perto da média; ordena pelo horário', () => {
    const e = evolucaoDaPrevisao([p(14, 1000), p(10, 3000), p(12, 1100), p(13, 1050)]);
    expect(e.pontos.map((x) => x.valorSobra.previsto)).toEqual([3000, 1100, 1050, 1000]);
    expect(e.firme).toBe(true);
    expect(e.ultimaMudanca).toBe(-50);
  });
  it('instável quando ainda mexe muito; sem 3 pontos não opina', () => {
    expect(evolucaoDaPrevisao([p(10, 3000), p(11, 1500), p(12, 600)]).firme).toBe(false);
    expect(evolucaoDaPrevisao([p(10, 3000), p(11, 1500)]).firme).toBeNull();
    expect(evolucaoDaPrevisao([]).ultimaMudanca).toBeNull();
  });
  it('sobra quase zero oscilando não conta como instável (piso de R$ 50)', () => {
    expect(evolucaoDaPrevisao([p(10, 0), p(11, 5), p(12, 0)]).firme).toBe(true);
  });

  it('minuto a minuto: firme, direção e variação de cada leitura', () => {
    const m = (min: number, v: number) => ({ em: new Date(Date.UTC(2026, 11, 4, 20, min)), valorSobra: { previsto: v, min: v * 0.5, max: v * 1.5 } });
    const firme = previsaoPorMinuto([1000, 1010, 990, 1005, 1000, 995].map((v, i) => m(i, v)));
    expect(firme.firme).toBe(true);
    expect(firme.direcao).toBe('estavel');
    expect(firme.leituras[1]!.variacao).toBe(10);
    expect(firme.leituras[0]!.variacao).toBeNull();
    expect(firme.amplitude).toBe(20);
    const sobe = previsaoPorMinuto([400, 600, 800, 1000, 1300].map((v, i) => m(i, v)));
    expect(sobe.firme).toBe(false);
    expect(sobe.direcao).toBe('sobe');
    expect(previsaoPorMinuto([2000, 1500, 1000, 700].map((v, i) => m(i, v))).direcao).toBe('cai');
    // fora de ordem e poucas leituras
    const curta = previsaoPorMinuto([m(2, 10), m(1, 30)]);
    expect(curta.firme).toBeNull();
    expect(curta.leituras.map((l) => l.previsto)).toEqual([30, 10]);
    // sobra quase zero oscilando não é "mudando" (piso de R$ 50)
    expect(previsaoPorMinuto([0, 5, 3, 6, 4].map((v, i) => m(i, v))).firme).toBe(true);
  });
});
