import { describe, expect, it } from 'vitest';
import { aplicarRecompensaIndicacao, assinaturaInicial, codigoIndicacaoValido, gerarCodigoIndicacao, planoEfetivo, type Assinatura } from '../planos/planos';

const AGORA = new Date('2026-11-30T12:00:00Z');
const base: Assinatura = { ...assinaturaInicial('c1', new Date('2026-10-01T12:00:00Z')) };

describe('indicação: 1 mês grátis para quem indicou', () => {
  it('código de 8 caracteres fáceis de ditar', () => {
    const c = gerarCodigoIndicacao();
    expect(codigoIndicacaoValido(c)).toBe(true);
    expect(codigoIndicacaoValido('ABC0O1I2')).toBe(false);
    expect(codigoIndicacaoValido('abcd2345')).toBe(true);
  });
  it('plano pago: pago até + 1 mês', () => {
    const a = { ...base, plano: 'pro' as const, status: 'ativa' as const, pagoAte: new Date('2026-12-10T12:00:00Z') };
    expect(aplicarRecompensaIndicacao(a, AGORA).pagoAte?.toISOString()).toBe('2027-01-10T12:00:00.000Z');
  });
  it('em teste: o teste ganha 1 mês', () => {
    const a = assinaturaInicial('c2', AGORA);
    const r = aplicarRecompensaIndicacao(a, AGORA);
    expect(r.testeAte!.getTime()).toBeGreaterThan(a.testeAte!.getTime() + 27 * 86_400_000);
  });
  it('no Grátis: 1 mês do Pro a partir de agora', () => {
    const r = aplicarRecompensaIndicacao(base, AGORA);
    expect(planoEfetivo(r, AGORA)).toMatchObject({ id: 'pro', motivo: 'pago' });
    expect(r.pagoAte?.toISOString()).toBe('2026-12-30T12:00:00.000Z');
  });
  it('cortesia não muda', () => {
    const a = { ...base, status: 'cortesia' as const };
    expect(aplicarRecompensaIndicacao(a, AGORA)).toBe(a);
  });
});
