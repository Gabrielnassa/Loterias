import { describe, expect, it } from 'vitest';
import { evolucaoMensal, rankingNoConcurso, type BolaoHistorico } from '../mercado/estatisticas';

const L = (codigo: string, cidade: string, uf: string) => ({ codigoCaixa: codigo, nome: codigo, cidade, uf });
const h = (codigo: string, entrou: string, valor: number, cotas: number, disp: number, encerrado = true, cidade = 'São Paulo', uf = 'SP'): BolaoHistorico => ({
  id: `${codigo}${entrou}${valor}`, loterica: L(codigo, cidade, uf), modalidade: 'mega-sena', concurso: 1, jogos: 1, dezenas: 7, cotasTotal: cotas, valorCotaBase: valor, entrouEm: new Date(entrou), esgotouEm: null, disponiveis: disp, encerrado,
});

describe('ficha: evolução mês a mês e ranking nos especiais', () => {
  it('6 meses até o atual (vazios incluídos), com variação do R$ colocado', () => {
    const ev = evolucaoMensal([h('a', '2026-10-10T15:00:00Z', 10, 10, 2), h('a', '2026-11-05T15:00:00Z', 10, 20, 0), h('a', '2026-09-01T15:00:00Z', 5, 10, 10, false)], new Date('2026-11-30T12:00:00Z'));
    expect(ev.map((m) => m.mes)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
    expect(ev[3]).toMatchObject({ boloes: 1, valorInserido: 50, lucro: 0, variacao: null });
    expect(ev[4]!.variacao).toBeCloseTo(1); // 100 vs 50
    expect(ev[5]).toMatchObject({ valorInserido: 200, pctVendido: 1, variacao: 1 });
    expect(evolucaoMensal([], new Date('2026-01-15T12:00:00Z'), 3).map((m) => m.mes)).toEqual(['2025-11', '2025-12', '2026-01']);
  });
  it('colocação por R$ colocado na cidade, UF e Brasil', () => {
    const bs = [h('a', '2026-12-01', 100, 10, 0), h('b', '2026-12-01', 300, 10, 0), h('c', '2026-12-01', 200, 10, 0, true, 'Campinas'), h('d', '2026-12-01', 500, 10, 0, true, 'Rio de Janeiro', 'RJ'), h('a', '2026-12-02', 150, 10, 0)];
    expect(rankingNoConcurso(bs, 'a')).toEqual({ boloes: 2, valor: 2500, cidade: { posicao: 2, total: 2 }, uf: { posicao: 2, total: 3 }, brasil: { posicao: 3, total: 4 } });
    expect(rankingNoConcurso(bs, 'x')).toBeNull();
  });
});
