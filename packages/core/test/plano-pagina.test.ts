import { describe, expect, it } from 'vitest';
import { planoAberturaPorPagina, type EntradaAbertura } from '../minha/plano-pagina';

const e = (o: Partial<EntradaAbertura>): EntradaAbertura => ({
  modalidade: 'mega-sena', cidade: 'São Paulo', uf: 'SP', atrasoS: 10, paginaUf: 1, paginaBrasil: 1, jogos: 1, dezenas: 7, cotas: 6, valorCotaBase: 7, esgotou: true, ...o,
});

describe('plano da abertura por faixa de página', () => {
  const rapidas = [...Array(4)].map(() => e({ atrasoS: 8 }));
  const outroFormato = [...Array(3)].map(() => e({ atrasoS: 12, cotas: 10, valorCotaBase: 4.2, esgotou: false }));
  const lentas = [...Array(5)].map(() => e({ atrasoS: 300, paginaUf: 12, cotas: 3, valorCotaBase: 14 }));
  const plano = planoAberturaPorPagina([...rapidas, ...outroFormato, ...lentas], { cidade: 'Sao Paulo', uf: 'SP', franquiaLivre: 1000, minimo: 3 });

  it('cada faixa com a base, o atraso mediano e o formato que mais esgotou', () => {
    const f12 = plano.find((p) => p.faixa === '1-2')!;
    expect(f12.base).toBe('cidade');
    expect(f12.atrasoMedianoS).toBe(8);
    expect(f12.itens[0]!.formato).toBe('1J-7D-6C');
    expect(f12.itens[0]!.esgotaram).toBe(4);
    expect(plano.find((p) => p.faixa === '10+')!.atrasoMedianoS).toBe(300);
    expect(plano.find((p) => p.faixa === '3-9')!.itens).toEqual([]);
  });

  it('um bolão por loteria enquanto couber na franquia livre', () => {
    const curto = planoAberturaPorPagina(rapidas, { cidade: 'São Paulo', uf: 'SP', franquiaLivre: 10, minimo: 3 });
    expect(curto[0]!.itens[0]!.cabe).toBe(false);
    expect(curto[0]!.valorNoPlano).toBe(0);
    expect(plano[0]!.valorNoPlano).toBe(42);
  });
});

describe('preparo para a faixa', () => {
  it('pronto até 60 s, antecedência até 3 min, na hora depois; sem dado = null', async () => {
    const { preparoParaFaixa } = await import('../minha/plano-pagina');
    expect(preparoParaFaixa(35)?.nivel).toBe('pronto');
    expect(preparoParaFaixa(60)?.nivel).toBe('pronto');
    expect(preparoParaFaixa(111)?.nivel).toBe('antecedencia');
    expect(preparoParaFaixa(247)?.nivel).toBe('na-hora');
    expect(preparoParaFaixa(null)).toBeNull();
  });
});
