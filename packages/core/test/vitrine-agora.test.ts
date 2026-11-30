import { describe, expect, it } from 'vitest';
import type { BolaoMercado } from '../mercado/vitrine';
import { vitrineAgora } from '../mercado/vitrine-agora';

const SP = { codigoCaixa: '2894', nome: 'Loja Centro', cidade: 'São Paulo', uf: 'SP' };
const CAMPINAS = { codigoCaixa: '1111', nome: 'Loja Campinas', cidade: 'Campinas', uf: 'SP' };
const RIO = { codigoCaixa: '2222', nome: 'Loja Rio', cidade: 'Rio de Janeiro', uf: 'RJ' };
let n = 0;
const b = (o: Partial<BolaoMercado>): BolaoMercado => ({
  id: `b${++n}`,
  loterica: SP,
  modalidade: 'mega-sena',
  concurso: 3090,
  jogos: 1,
  dezenas: 7,
  cotasTotal: 10,
  valorCotaBase: 10,
  fila: 1,
  entrouEm: 1000,
  disponiveisNaEntrada: 10,
  mudancas: [],
  saiuEm: null,
  ...o,
});

describe('vitrine agora (bolões abertos na ordem da vitrine)', () => {
  const boloes = [
    b({ loterica: RIO, entrouEm: 500 }), // 1ª fila, chegou primeiro
    b({ entrouEm: 900 }), // 1ª fila da Loja Centro
    b({ entrouEm: 950, fila: 2 }), // 2ª fila da Loja Centro
    b({ loterica: CAMPINAS, entrouEm: 1200, valorCotaBase: 50 }),
    b({ entrouEm: 700, saiuEm: 1500 }), // esgotou antes de t
    b({ entrouEm: 9000 }), // entra depois de t
  ];
  const t = 5000;

  it('só os que estão à venda em t, a 1ª fila inteira antes da 2ª, com posição e página por escopo', () => {
    const v = vitrineAgora(boloes, t);
    expect(v.map((x) => [x.bolao.loterica.codigoCaixa, x.bolao.fila])).toEqual([
      ['2222', 1],
      ['2894', 1],
      ['1111', 1],
      ['2894', 2],
    ]);
    expect(v[3]!.colocacao.brasil).toEqual({ posicao: 4, pagina: 1 });
    expect(v[3]!.colocacao.uf.posicao).toBe(3);
    expect(v[3]!.colocacao.cidade.posicao).toBe(2);
  });

  it('filtros por região, lotérica e cota não mudam a colocação na vitrine', () => {
    const sp = vitrineAgora(boloes, t, { filtro: { uf: 'SP', loterica: 'centro' } });
    expect(sp.map((x) => x.bolao.loterica.codigoCaixa)).toEqual(['2894', '2894']);
    expect(sp[0]!.colocacao.brasil.posicao).toBe(2);
    const caras = vitrineAgora(boloes, t, { filtro: { cotaMin: 20 } });
    expect(caras.map((x) => x.bolao.loterica.codigoCaixa)).toEqual(['1111']);
    expect(vitrineAgora(boloes, t, { filtro: { loterica: 'sao paulo' } })).toHaveLength(2);
  });

  it('31º bolão cai na página 2', () => {
    const muitos = Array.from({ length: 31 }, (_, i) => b({ loterica: { ...SP, codigoCaixa: String(5000 + i) }, entrouEm: 100 + i }));
    const v = vitrineAgora(muitos, t);
    expect(v[30]!.colocacao.brasil).toEqual({ posicao: 31, pagina: 2 });
  });
});
