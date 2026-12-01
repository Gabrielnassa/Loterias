import { describe, expect, it } from 'vitest';
import { evolucaoDaPrevisao } from '../mercado/evolucao-previsao';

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
});
