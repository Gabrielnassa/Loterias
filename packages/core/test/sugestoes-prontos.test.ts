import { describe, expect, it } from 'vitest';
import { avaliarOpcao, opcaoBolao, type AvaliacaoOpcao } from '../sugestoes/otimizador';
import { boloesProntos } from '../sugestoes/prontos';

/** Avaliação de um formato da Mega com as frações vendidas dadas (todas do mesmo formato). */
const av = (jogos: number, dezenas: number, cotas: number, fracoes: number[]): AvaliacaoOpcao => avaliarOpcao(opcaoBolao('mega-sena', jogos, dezenas, cotas)!, fracoes, 'formato')!;

describe('bolões prontos (barato, médio, alto)', () => {
  // Mega: 7 números = R$ 42, 8 = R$ 168, 9 = R$ 504 por jogo
  const barata1 = av(1, 7, 5, [1, 1, 1, 0.9]); // 42 / 5 = 8,40: 3 de 4 esgotaram
  const barata2 = av(1, 7, 5, [1, 1, 1, 1]); // mesmo formato e cota, mas esgotou 4 de 4
  const media = av(2, 7, 5, [1, 0.95, 1, 1]); // 84 / 5 = 16,80
  const cara = av(1, 8, 4, [1, 1, 0.97, 0.98]); // 168 / 4 = 42,00
  const prejuizo = av(1, 9, 3, [0.1, 0, 0.2]); // lucro negativo: nunca entra

  it('uma opção por faixa de cota, a que mais esgotou, só com lucro positivo', () => {
    const p = boloesProntos([barata1, media, cara, prejuizo]);
    expect(p.map((x) => x.faixa)).toEqual(['barato', 'medio', 'alto']);
    expect(p[0]!.opcao.valorCota).toBe(8.4);
    expect(p[0]!.esgotaram).toBe(3);
    expect(p[0]!.parecidos).toBe(4);
    expect(p.some((x) => x.opcao === prejuizo)).toBe(false);
  });

  it('na mesma faixa vence a que mais esgotou; o mesmo formato não se repete', () => {
    const p = boloesProntos([barata1, barata2, media, cara]);
    expect(p[0]!.opcao).toBe(barata2);
    expect(new Set(p.map((x) => x.opcao.formato)).size).toBe(p.length);
  });

  it('respeita o valor livre da franquia e devolve vazio sem opção boa', () => {
    const p = boloesProntos([barata1, media, cara], { valorMaximo: 150 });
    expect(p.every((x) => x.opcao.valorBolao <= 150)).toBe(true);
    expect(p.some((x) => x.opcao === cara)).toBe(false);
    expect(boloesProntos([prejuizo])).toEqual([]);
    expect(boloesProntos([])).toEqual([]);
  });
});
