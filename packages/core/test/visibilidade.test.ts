import { describe, expect, it } from 'vitest';
import type { BolaoMercado } from '../mercado/vitrine';
import { amostrasEsgotar, chanceDeEsgotar, reguaFilas, tempoNoAr, visibilidadeDaPagina, type AmostraEsgotar } from '../minha/visibilidade';

const b = (valor: number, total: number, mudancas: [number, number][], entrouEm = 0, saiuEm: number | null = null): BolaoMercado => ({
  id: String(Math.random()),
  loterica: { codigoCaixa: '1', nome: 'L', cidade: 'C', uf: 'SP' },
  modalidade: 'mega-sena',
  concurso: 1,
  jogos: 1,
  dezenas: 7,
  cotasTotal: total,
  valorCotaBase: valor,
  fila: 1,
  entrouEm,
  disponiveisNaEntrada: total,
  mudancas,
  saiuEm,
});

describe('Bolões MKP: visibilidade, chance de esgotar, régua e tempo no ar', () => {
  it('zona quente nas págs. 1 e 2; baixa depois da 5', () => {
    expect([1, 2, 3, 5, 6, null].map(visibilidadeDaPagina)).toEqual(['quente', 'quente', 'boa', 'boa', 'baixa', null]);
  });
  it('amostras na mesma altura da janela: % vendido e se esgotou no fim', () => {
    const c = { abreEm: 0, fechaEm: 100, boloes: [b(8, 10, [[40, 5], [90, 0]]), b(8, 10, [[40, 8]]), b(8, 10, [[10, 0]]), b(8, 10, [], 60)] };
    const a = amostrasEsgotar([c], 0.5);
    // o que já tinha esgotado e o que ainda não tinha entrado ficam de fora
    expect(a).toEqual([
      { faixa: 'até R$ 10', pctVendido: 0.5, esgotou: true },
      { faixa: 'até R$ 10', pctVendido: 0.2, esgotou: false },
    ]);
  });
  it('chance = parte dos parecidos que esgotou; poucos parecidos = sem estimativa', () => {
    const amostras: AmostraEsgotar[] = [
      ...Array.from({ length: 10 }, () => ({ faixa: 'até R$ 10', pctVendido: 0.8, esgotou: true })),
      ...Array.from({ length: 10 }, () => ({ faixa: 'até R$ 10', pctVendido: 0.1, esgotou: false })),
    ];
    expect(chanceDeEsgotar({ pctVendido: 0.75, valorCota: 9 }, amostras, 10)).toEqual({ chance: 1, n: 10, base: 'faixa' });
    expect(chanceDeEsgotar({ pctVendido: 0.05, valorCota: 9 }, amostras, 10)!.chance).toBe(0);
    expect(chanceDeEsgotar({ pctVendido: 0.5, valorCota: 200 }, amostras, 20)).toMatchObject({ chance: 0.5, base: 'todas' });
    expect(chanceDeEsgotar({ pctVendido: 0.5, valorCota: 9 }, amostras.slice(0, 5))).toBeNull();
  });
  it('régua com as filas em ordem e os seus bolões', () => {
    const r = reguaFilas(
      [
        { fila: 2, paginaDe: 71, paginaAte: 90 },
        { fila: 1, paginaDe: 1, paginaAte: 70 },
        { fila: 3, paginaDe: null, paginaAte: null },
      ],
      [
        { id: 'a', pagina: 12, fila: 1 },
        { id: 'b', pagina: null, fila: 2 },
      ],
    );
    expect(r).toEqual({ totalPaginas: 90, filas: [{ fila: 1, de: 1, ate: 70 }, { fila: 2, de: 71, ate: 90 }], meus: [{ id: 'a', pagina: 12, fila: 1 }] });
  });
  it('tempo no ar legível', () => {
    const t0 = new Date('2026-11-30T12:00:00Z');
    const mais = (m: number) => new Date(t0.getTime() + m * 60_000);
    expect([15, 60, 200, 1440, 1500].map((m) => tempoNoAr(t0, mais(m)))).toEqual(['15 min', '1 h', '3 h 20 min', '1 d', '1 d 1 h']);
  });
});
