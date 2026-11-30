import { describe, expect, it } from 'vitest';
import { premiosPorAcertos, sugerirJogos } from '../simulador/acertos';

describe('simulador: prêmios por acertos e sugestão de dezenas', () => {
  it('Mega com 8 números: acertando 6 = 1 sena, 12 quinas e 15 quadras (tabela oficial)', () => {
    const t = premiosPorAcertos('mega-sena', 8)!;
    expect(t[0]).toEqual({ acertos: 6, premios: [{ faixa: 6, quantidade: 1 }, { faixa: 5, quantidade: 12 }, { faixa: 4, quantidade: 15 }] });
    expect(t.find((l) => l.acertos === 5)!.premios).toEqual([{ faixa: 5, quantidade: 3 }, { faixa: 4, quantidade: 15 }]);
    expect(t.find((l) => l.acertos === 4)!.premios).toEqual([{ faixa: 4, quantidade: 6 }]);
    expect(t.at(-1)!.acertos).toBe(4);
  });
  it('Lotofácil com 16 números acertando 15: 1 de 15 e 15 de 14', () => {
    expect(premiosPorAcertos('lotofacil', 16)![0]).toEqual({ acertos: 15, premios: [{ faixa: 15, quantidade: 1 }, { faixa: 14, quantidade: 15 }] });
  });
  it('fora do volante ou +Milionária: null', () => {
    expect(premiosPorAcertos('mega-sena', 5)).toBeNull();
    expect(premiosPorAcertos('mais-milionaria', 6)).toBeNull();
    expect(premiosPorAcertos('loteca', 14)).toBeNull();
  });
  it('sugere jogos diferentes, no volante, em ordem', () => {
    let s = 1;
    const aleatorio = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const j = sugerirJogos('lotofacil', 5, 16, aleatorio);
    expect(j).toHaveLength(5);
    for (const jogo of j) {
      expect(jogo).toHaveLength(16);
      expect(jogo.every((n) => n >= 1 && n <= 25)).toBe(true);
      expect([...jogo].sort((a, b) => a - b)).toEqual(jogo);
    }
    expect(new Set(j.map((x) => x.join())).size).toBe(5);
    expect(sugerirJogos('loteca', 1, 14)).toEqual([]);
  });
});
