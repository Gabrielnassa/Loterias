import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ganhadoresDaLoterica, lerGanhadoresOficiais, nomeComparavel, premiosSaiuAqui, type PremioSaiuAqui } from '../conferencia/ganhadores';

const bruto = (f: string) => JSON.parse(readFileSync(new URL(`../fonte/fixtures/resultados/${f}.json`, import.meta.url), 'utf8')) as unknown;

describe('lista oficial de ganhadores', () => {
  it('lê o JSON real da CAIXA (canal eletrônico separado; nome da lotérica quase sempre vazio)', () => {
    const l = lerGanhadoresOficiais(bruto('lotofacil-3834'));
    expect(l).toHaveLength(4);
    expect(l[0]).toMatchObject({ municipio: 'CANAL ELETRONICO', canalEletronico: true, ganhadores: 5 });
    expect(l[3]).toMatchObject({ municipio: 'SAO PAULO', uf: 'SP', nomeLoterica: null, canalEletronico: false });
    expect(lerGanhadoresOficiais(bruto('megasena-3088'))).toEqual([]);
    expect(lerGanhadoresOficiais(null)).toEqual([]);
    expect(lerGanhadoresOficiais({ listaMunicipioUFGanhadores: [{ municipio: '', ganhadores: 1 }, 'x', { municipio: 'X', ganhadores: 0 }] })).toEqual([]);
  });
  it('só atribui à lotérica com mesma cidade, UF e nome (nunca só pela cidade)', () => {
    const lista = lerGanhadoresOficiais({
      listaMunicipioUFGanhadores: [
        { ganhadores: 1, municipio: 'SÃO PAULO', nomeFatansiaUL: 'LOTERICA TREVO DE OURO', posicao: 1, uf: 'SP' },
        { ganhadores: 2, municipio: 'SAO PAULO', nomeFatansiaUL: '', posicao: 1, uf: 'SP' },
        { ganhadores: 1, municipio: 'CAMPINAS', nomeFatansiaUL: 'TREVO DE OURO', posicao: 1, uf: 'SP' },
        { ganhadores: 1, municipio: 'SAO PAULO', nomeFatansiaUL: 'TREVO DE OURO LOTERIAS', posicao: 2, uf: 'SP' },
        { ganhadores: 1, municipio: 'SAO PAULO', nomeFatansiaUL: 'SORTE GRANDE', posicao: 1, uf: 'SP' },
      ],
    });
    const meus = ganhadoresDaLoterica(lista, { nome: 'Lotérica Trevo de Ouro', cidade: 'São Paulo', uf: 'sp' });
    expect(meus.map((g) => [g.municipio, g.posicao])).toEqual([
      ['SÃO PAULO', 1],
      ['SAO PAULO', 2],
    ]);
    expect(nomeComparavel('Casa Lotérica da Sorte Ltda.')).toBe('SORTE');
    // nome curto demais depois de limpar: não arrisca
    expect(ganhadoresDaLoterica(lista, { nome: 'Lotérica Ás', cidade: 'São Paulo', uf: 'SP' })).toEqual([]);
  });
  it('destaque por prazo, sem repetir concurso (a lista oficial vence), do mais recente', () => {
    const p = (data: string, concurso: number, origem: PremioSaiuAqui['origem'], valor: number | null = 100): PremioSaiuAqui => ({ modalidade: 'quina', concurso, data, descricao: 'Quina', ganhadores: 1, valor, origem });
    const itens = [p('2026-11-29', 10, 'bolao', 50), p('2026-11-29', 10, 'lista-oficial'), p('2026-11-20', 9, 'bolao'), p('2026-10-01', 8, 'lista-oficial')];
    expect(premiosSaiuAqui(itens, 7, '2026-11-30').map((x) => [x.concurso, x.origem])).toEqual([[10, 'lista-oficial']]);
    expect(premiosSaiuAqui(itens, 15, '2026-11-30').map((x) => x.concurso)).toEqual([10, 9]);
    expect(premiosSaiuAqui(itens, 90, '2026-11-30').map((x) => x.concurso)).toEqual([10, 9, 8]);
    expect(premiosSaiuAqui(itens, 0, '2026-11-30')).toEqual([]);
  });
});

describe('jogos em destaque na arte do premiado', () => {
  it('os de mais acertos primeiro, com os acertados marcados', async () => {
    const { jogosEmDestaque } = await import('../conferencia/destaque');
    const r = jogosEmDestaque([{ numeros: [5, 1, 2, 3, 4, 6] }, { numeros: [10, 21, 24, 28, 1, 2] }, { numeros: [] }, { numeros: [10, 21, 3, 4, 5, 6] }], [10, 21, 24, 28, 34, 44], 2);
    expect(r.map((j) => [j.ordem, j.acertos])).toEqual([
      [1, 4],
      [3, 2],
    ]);
    expect(r[0]!.numeros.slice(0, 3)).toEqual([
      { n: 1, acertou: false },
      { n: 2, acertou: false },
      { n: 10, acertou: true },
    ]);
  });
});
