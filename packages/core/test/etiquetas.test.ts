import { describe, expect, it } from 'vitest';
import { folhaCabe, limitarAjuste, MODELOS_FOLHA, modeloFolha, posicoesEtiquetas } from '../midias/etiquetas';

describe('folhas de etiquetas', () => {
  it('os modelos cabem no papel', () => {
    for (const m of MODELOS_FOLHA) expect(folhaCabe(m), m.id).toBe(true);
    expect(modeloFolha('nao-existe').id).toBe('a4-33');
  });
  it('posições em mm, a partir de uma etiqueta e com o ajuste da impressora', () => {
    const m = modeloFolha('carta-30');
    const todas = posicoesEtiquetas(m);
    expect(todas).toHaveLength(30);
    expect(todas[0]).toEqual({ numero: 1, x: 4.8, y: 12.7, largura: 66.7, altura: 25.4 });
    expect(todas[4]).toMatchObject({ numero: 5, x: 74.65, y: 38.1 });
    const parte = posicoesEtiquetas(m, { inicio: 29, quantidade: 5, dx: 1.5, dy: -0.5 });
    expect(parte.map((p) => p.numero)).toEqual([29, 30]);
    expect(parte[0]).toMatchObject({ x: 76.15, y: 240.8 });
  });
  it('ajuste limitado a ±10 mm e aceita vírgula', () => {
    expect(limitarAjuste('1,25')).toBe(1.3);
    expect(limitarAjuste('-40')).toBe(-10);
    expect(limitarAjuste('abc')).toBe(0);
  });
});
