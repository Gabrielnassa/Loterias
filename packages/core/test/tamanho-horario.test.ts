import { describe, expect, it } from 'vitest';
import { faixaTamanho, horarioDeVenda, tamanhoQueVende, type ConcursoFechado } from '../mercado/tamanho-horario';
import type { BolaoMercado } from '../mercado/vitrine';

const H = 3_600_000;
// fecha às 20:00 de São Paulo (23:00 UTC)
const FECHA = Date.parse('2026-11-28T23:00:00Z');
let n = 0;
const bolao = (valorCotaBase: number, cotas: number, mudancas: [number, number][], saiuEm: number | null = null, entrouEm = FECHA - 30 * H): BolaoMercado => ({
  id: `b${++n}`,
  loterica: { codigoCaixa: '1', nome: 'L', cidade: 'São Paulo', uf: 'SP' },
  modalidade: 'mega-sena',
  concurso: 1,
  jogos: 1,
  dezenas: 7,
  cotasTotal: cotas,
  valorCotaBase,
  fila: 1,
  entrouEm,
  disponiveisNaEntrada: cotas,
  mudancas,
  saiuEm,
});

describe('tamanho que vende', () => {
  it('faixas (a, b] com o zero na 1ª', () => {
    expect(faixaTamanho(10)).toBe('até R$ 10');
    expect(faixaTamanho(10.01)).toBe('R$ 10-25');
    expect(faixaTamanho(250)).toBe('acima de R$ 100');
  });
  it('% vendido, % que esgotou e sobra em R$ por faixa; melhor = maior % vendido com bolões suficientes', () => {
    const c: ConcursoFechado = {
      chave: 'mega-sena-1',
      fechaEm: FECHA,
      boloes: [
        bolao(8, 10, [[FECHA - 5 * H, 0]]), // esgotou
        bolao(8, 10, [[FECHA - 5 * H, 4]]), // sobrou 4
        bolao(40, 10, [[FECHA - 2 * H, 9]]), // sobrou 9
        bolao(40, 10, [], FECHA - H), // sumiu antes do fechamento = vendeu tudo
        bolao(40, 10, [], null, FECHA + H), // entrou depois de fechar: fora
      ],
    };
    const t = tamanhoQueVende([c], { minimoBoloes: 2 });
    const ate10 = t.linhas.find((l) => l.faixa === 'até R$ 10')!;
    expect(ate10).toMatchObject({ boloes: 2, cotas: 20, cotasVendidas: 16, pctEsgotou: 0.5, valorSobra: 32 });
    expect(ate10.pctVendido).toBeCloseTo(0.8);
    const f25 = t.linhas.find((l) => l.faixa === 'R$ 25-50')!;
    expect(f25).toMatchObject({ boloes: 2, cotasVendidas: 11, valorSobra: 360 });
    expect(f25.pctSobraValor).toBeCloseTo(0.45);
    expect(t.linhas.find((l) => l.faixa === 'R$ 10-25')!.pctVendido).toBeNull();
    expect(t.melhor).toBe('até R$ 10');
    expect(tamanhoQueVende([c], { minimoBoloes: 3 }).melhor).toBeNull();
  });
});

describe('horário de venda', () => {
  it('soma as vendas por hora antes do fechamento, média por concurso, com a hora do relógio de SP', () => {
    const c1: ConcursoFechado = {
      chave: 'a',
      fechaEm: FECHA,
      boloes: [bolao(10, 10, [[FECHA - 0.5 * H, 6], [FECHA - 0.2 * H, 2]]), bolao(10, 10, [[FECHA - 3.5 * H, 7]], FECHA - 3 * H + 1)],
    };
    const c0: ConcursoFechado = { chave: 'b', fechaEm: FECHA - 24 * H, boloes: [bolao(10, 4, [[FECHA - 24.5 * H, 0]], null, FECHA - 50 * H)] };
    const r = horarioDeVenda([c0, c1]);
    expect(r.concursos).toBe(2);
    expect(r.horas).toHaveLength(24);
    // última hora: c1 vendeu 8 (10→6→2), c0 vendeu 4 → média 6
    expect(r.horas[0]).toMatchObject({ horasAntes: 1, horaInicio: 19, cotasMedia: 6, forte: true });
    // 3,5 h antes: 3 cotas; o resto (7) sumiu 3 h antes → hora 3 (entre 3 h e 2 h antes)
    expect(r.horas[3]!.cotasMedia).toBe(1.5);
    expect(r.horas[2]!.cotasMedia).toBe(3.5);
    expect(r.cotasTotalMedia).toBe(11);
    expect(r.maisFortes.map((h) => h.horasAntes)).toEqual([1, 3, 4]);
    expect(r.horas.reduce((s, h) => s + h.pct, 0)).toBeCloseTo(1);
  });
  it('sem concursos: tudo zero, sem horas fortes', () => {
    const r = horarioDeVenda([]);
    expect(r.maisFortes).toEqual([]);
    expect(r.horas.every((h) => h.cotasMedia === 0)).toBe(true);
  });
});
