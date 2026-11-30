import { describe, expect, it } from 'vitest';
import { conferirJogoVisitante, conferivelNoSite, palpite } from '../site/jogo-visitante';
import { formatarCnpj, linkComoChegar, normalizarCnpj } from '../site/site';

describe('site público: palpite, confira seu jogo, CNPJ e mapa', () => {
  it('palpite: quantidade da aposta simples, sem repetir, dentro do volante', () => {
    let s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const p = palpite('mega-sena', rnd);
    expect(p).toHaveLength(6);
    expect(new Set(p).size).toBe(6);
    expect(p.every((n) => n >= 1 && n <= 60)).toBe(true);
    expect(palpite('lotofacil', rnd)).toHaveLength(15);
    expect(palpite('lotomania', rnd).every((n) => n >= 0 && n <= 99)).toBe(true);
    expect(() => palpite('loteca')).toThrow();
    expect(conferivelNoSite('super-sete')).toBe(false);
  });
  it('confira: acertos e faixa da aposta simples; recusa digitação errada', () => {
    const r = conferirJogoVisitante('mega-sena', [10, 21, 24, 28, 34, 44], '10, 21 24-28 50 60');
    expect(r).toEqual({ acertos: [10, 21, 24, 28], quantidade: 4, faixa: 'Quadra' });
    expect(conferirJogoVisitante('mega-sena', [10, 21, 24, 28, 34, 44], '1 2 3')).toEqual({ erro: 'digite de 6 a 20 números' });
    expect(conferirJogoVisitante('mega-sena', [10], '1 1 2 3 4 5')).toEqual({ erro: 'há números repetidos' });
    expect(conferirJogoVisitante('mega-sena', [10], '1 2 3 4 5 61')).toEqual({ erro: 'os números vão de 1 a 60' });
    const sete = conferirJogoVisitante('mega-sena', [1, 2, 3, 4, 5, 6], '1 2 3 4 5 6 7');
    expect(sete).toMatchObject({ quantidade: 6, faixa: null });
  });
  it('CNPJ com dígitos verificadores', () => {
    expect(normalizarCnpj('11.222.333/0001-81')).toBe('11222333000181');
    expect(formatarCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(normalizarCnpj('')).toBeNull();
    expect(() => normalizarCnpj('11.222.333/0001-82')).toThrow(/CNPJ/);
    expect(() => normalizarCnpj('11111111111111')).toThrow(/CNPJ/);
  });
  it('como chegar: busca pública no mapa', () => {
    expect(linkComoChegar('Rua A, 10', 'São Paulo', 'SP')).toBe('https://www.google.com/maps/search/?api=1&query=Rua%20A%2C%2010%2C%20S%C3%A3o%20Paulo%20-%20SP');
  });
});
