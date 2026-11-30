import { describe, expect, it } from 'vitest';
import { normalizarDominio, normalizarPixelMeta, normalizarTagGoogle } from '../site/site';

describe('pixel e domínio próprio do site público', () => {
  it('pixel da Meta: só números; vazio = sem pixel', () => {
    expect(normalizarPixelMeta(' 1234567890123456 ')).toBe('1234567890123456');
    expect(normalizarPixelMeta('')).toBeNull();
    expect(() => normalizarPixelMeta('abc123')).toThrow(/Pixel/);
  });
  it('tag do Google: G-, AW- ou GT-', () => {
    expect(normalizarTagGoogle('g-abc123xyz')).toBe('G-ABC123XYZ');
    expect(normalizarTagGoogle('AW-123456789')).toBe('AW-123456789');
    expect(normalizarTagGoogle(null)).toBeNull();
    expect(() => normalizarTagGoogle('UA-1234-1')).toThrow(/Google/);
  });
  it('domínio: limpa https:// e a barra; recusa IP, caminho e o domínio do sistema', () => {
    expect(normalizarDominio('https://Bolao.MinhaLoterica.com.br/')).toBe('bolao.minhaloterica.com.br');
    expect(normalizarDominio('')).toBeNull();
    expect(() => normalizarDominio('192.168.0.1')).toThrow(/inválido/);
    expect(() => normalizarDominio('loja.com.br/bolao')).toThrow(/inválido/);
    expect(() => normalizarDominio('localhost')).toThrow(/inválido/);
    expect(() => normalizarDominio('loja.radar.nassatech.com.br', 'https://radar.nassatech.com.br')).toThrow(/próprio sistema/);
  });
});
