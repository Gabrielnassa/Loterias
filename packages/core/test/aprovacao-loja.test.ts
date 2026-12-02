import { describe, expect, it } from 'vitest';
import { exigeAprovacao, listaDeAdmins, lojaLiberada, situacaoDaLoja, validarDecisaoLoja } from '../contas/aprovacao';

describe('aprovação da lotérica', () => {
  it('só exige aprovação quando há administrador', () => {
    expect(exigeAprovacao(undefined)).toBe(false);
    expect(exigeAprovacao(' ,  ')).toBe(false);
    expect(exigeAprovacao('Admin@Exemplo.com; outro@exemplo.com')).toBe(true);
    expect(listaDeAdmins('Admin@Exemplo.com; outro@exemplo.com')).toEqual(['admin@exemplo.com', 'outro@exemplo.com']);
  });

  it('situação: aprovada > recusada > pendente', () => {
    const d = new Date('2026-12-02T12:00:00Z');
    expect(situacaoDaLoja({ verificadaEm: null })).toBe('pendente');
    expect(situacaoDaLoja({ verificadaEm: null, recusadaEm: d })).toBe('recusada');
    expect(situacaoDaLoja({ verificadaEm: d, recusadaEm: d })).toBe('aprovada');
  });

  it('liberada: sem exigência sempre; com exigência só aprovada', () => {
    const d = new Date('2026-12-02T12:00:00Z');
    expect(lojaLiberada({ verificadaEm: null }, false)).toBe(true);
    expect(lojaLiberada({ verificadaEm: null }, true)).toBe(false);
    expect(lojaLiberada({ verificadaEm: null, recusadaEm: d }, true)).toBe(false);
    expect(lojaLiberada({ verificadaEm: d }, true)).toBe(true);
  });

  it('decisão: recusar pede motivo, sem HTML e com tamanho limitado', () => {
    expect(validarDecisaoLoja('aprovar', null)).toEqual({ aprovar: true });
    expect(() => validarDecisaoLoja('recusar', 'não')).toThrow(/motivo/);
    expect(validarDecisaoLoja('recusar', '  <b>Código</b>   não confere  ')).toEqual({ aprovar: false, motivo: 'bCódigo/b não confere' });
    expect((validarDecisaoLoja('recusar', 'x'.repeat(500)) as { motivo: string }).motivo).toHaveLength(200);
    expect(() => validarDecisaoLoja('apagar', null)).toThrow(/ação/);
  });
});
