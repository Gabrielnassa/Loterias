import { describe, expect, it } from 'vitest';
import { ESCALA_LETRA, lerTamanhoLetra, proximoTamanhoLetra } from '../preferencias/letra';

describe('tamanho da letra', () => {
  it('normal → grande → maior → normal; valor estranho = normal', () => {
    expect(proximoTamanhoLetra('normal')).toBe('grande');
    expect(proximoTamanhoLetra('grande')).toBe('maior');
    expect(proximoTamanhoLetra('maior')).toBe('normal');
    expect(lerTamanhoLetra('gigante')).toBe('normal');
    expect(ESCALA_LETRA.maior).toBe(1.25);
  });
});

describe('loja atual do menu', () => {
  it('URL > guardada > primeira; código fora da conta é ignorado', async () => {
    const { lojaAtual } = await import('../preferencias/letra');
    expect(lojaAtual(['2894', '1234'], '1234', '2894')).toBe('1234');
    expect(lojaAtual(['2894', '1234'], null, '001234')).toBe('1234');
    expect(lojaAtual(['2894', '1234'], '9999', null)).toBe('2894');
    expect(lojaAtual([], null, null)).toBeNull();
  });
});
