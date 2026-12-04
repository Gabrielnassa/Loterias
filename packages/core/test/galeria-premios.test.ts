import { describe, expect, it } from 'vitest';
import type { PremioSaiuAqui } from '../conferencia/ganhadores';
import { descreverFaixas, galeriaDePremios, idDoPremio, lerIdDoPremio, textoCompartilharPremio, tituloDoPremio } from '../site/galeria-premios';

const p = (modalidade: PremioSaiuAqui['modalidade'], concurso: number, data: string, descricao: string, valor: number | null, origem: PremioSaiuAqui['origem'], ganhadores = 1): PremioSaiuAqui => ({
  modalidade, concurso, data, descricao, ganhadores, valor, origem,
});

describe('galeria de prêmios do site', () => {
  it('um item por concurso: lista oficial vence os bolões; bolões do mesmo concurso somam', () => {
    const g = galeriaDePremios(
      [
        p('mega-sena', 3088, '2026-11-19', 'Quadra', 730.43, 'bolao'),
        p('mega-sena', 3088, '2026-11-19', '2 quadras', 1460.86, 'bolao'),
        p('quina', 6900, '2026-11-25', 'Quadra', 120, 'bolao'),
        p('quina', 6900, '2026-11-25', 'Quina', 9800.5, 'lista-oficial', 2),
        p('lotofacil', 3700, '2026-01-02', '15 acertos', 1_500_000, 'lista-oficial'), // fora dos 90 dias
        p('dia-de-sorte', 1100, '2026-12-05', 'Mês da Sorte', 2.5, 'bolao'), // depois de hoje
      ],
      { dias: 90, hoje: '2026-12-04' },
    );
    expect(g.map((x) => x.id)).toEqual(['quina-6900', 'mega-sena-3088']);
    expect(g[0]).toMatchObject({ origem: 'lista-oficial', valor: 9800.5, linhas: [{ descricao: 'Quina', ganhadores: 2, valor: 9800.5 }] });
    expect(g[1]!.valor).toBe(2191.29);
    // linhas do maior para o menor
    expect(g[1]!.linhas.map((l) => l.descricao)).toEqual(['2 quadras', 'Quadra']);
    // valor desconhecido
    expect(galeriaDePremios([p('quina', 1, '2026-12-01', 'Quina', null, 'lista-oficial')], { dias: 30, hoje: '2026-12-04' })[0]!.valor).toBeNull();
  });

  it('id do prêmio para o link: só modalidade conhecida e número', () => {
    expect(idDoPremio('mais-milionaria', 408)).toBe('mais-milionaria-408');
    expect(lerIdDoPremio('mais-milionaria-408')).toEqual({ modalidade: 'mais-milionaria', concurso: 408 });
    expect(lerIdDoPremio('mega-sena-3088')).toEqual({ modalidade: 'mega-sena', concurso: 3088 });
    for (const ruim of ['mega-sena', 'xpto-12', 'mega-sena-30a8', '../mega-sena-1', '', null]) expect(lerIdDoPremio(ruim)).toBeNull();
  });

  it('faixas em palavras curtas, título e texto para compartilhar', () => {
    expect(descreverFaixas('mega-sena', [{ acertos: 4, quantidade: 2, descricao: '4 acertos' }, { acertos: 5, quantidade: 1, descricao: '5 acertos' }])).toBe('Quina e 2 quadras');
    expect(descreverFaixas('lotofacil', [{ acertos: 14, quantidade: 1, descricao: '14 acertos' }])).toBe('14 acertos');
    // a mesma faixa em jogos diferentes soma
    const onze = { acertos: 11, quantidade: 15, descricao: '11 acertos' };
    expect(descreverFaixas('lotofacil', [onze, onze, { acertos: 12, quantidade: 1, descricao: '12 acertos' }, onze, onze])).toBe('12 acertos e 60 prêmios de 11 acertos');
    const f = (acertos: number, quantidade: number) => ({ acertos, quantidade, descricao: `${acertos} acertos` });
    expect(descreverFaixas('lotofacil', [f(11, 90), f(14, 3), f(12, 101), f(13, 42)])).toBe('3 prêmios de 14 acertos, 42 prêmios de 13 acertos, 101 prêmios de 12 acertos e mais 90 prêmios menores');
    expect(descreverFaixas('quina', [f(3, 21), f(2, 161), f(4, 1)])).toBe('Quadra, 21 ternos e 161 duques');
    const [g] = galeriaDePremios([p('mega-sena', 3088, '2026-11-19', 'Quadra', 730.43, 'bolao')], { dias: 30, hoje: '2026-12-04' });
    expect(tituloDoPremio(g!)).toBe('Mega-Sena 3.088: Quadra');
    expect(textoCompartilharPremio(g!, 'Lotérica Trevo de Ouro', 'https://exemplo.com/trevo/premios/mega-sena-3088')).toBe(
      'Saiu aqui na Lotérica Trevo de Ouro! Mega-Sena 3.088: Quadra, R$ 730,43. https://exemplo.com/trevo/premios/mega-sena-3088',
    );
    expect(tituloDoPremio({ modalidade: 'quina', concurso: 1, linhas: [{ descricao: 'a', ganhadores: 1, valor: 1 }, { descricao: 'b', ganhadores: 1, valor: 1 }] })).toBe('Quina 1: 2 prêmios');
  });
});
