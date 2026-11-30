import { describe, expect, it } from 'vitest';
import { avaliarExclusao, confirmacaoValida, dataDaExclusao, exclusaoVencida } from '../contas/exclusao';

describe('excluir minha conta (LGPD)', () => {
  it('responsável com outras pessoas precisa passar a responsabilidade antes', () => {
    expect(avaliarExclusao([{ nome: 'Loja', papel: 'responsavel', pessoas: 3 }])).toMatchObject({ ok: false, motivo: expect.stringMatching(/passe a responsabilidade/) });
    expect(avaliarExclusao([{ nome: 'Loja', papel: 'responsavel', pessoas: 1 }, { nome: 'Outra', papel: 'colaborador', pessoas: 4 }])).toEqual({ ok: true, contasApagadas: ['Loja'] });
    expect(avaliarExclusao([])).toEqual({ ok: true, contasApagadas: [] });
  });
  it('confirmação digitada e prazo de 30 dias', () => {
    expect(confirmacaoValida(' excluir ')).toBe(true);
    expect(confirmacaoValida('sim')).toBe(false);
    const pedido = new Date('2026-11-30T12:00:00Z');
    expect(dataDaExclusao(pedido).toISOString()).toBe('2026-12-30T12:00:00.000Z');
    expect(exclusaoVencida(pedido, new Date('2026-12-30T11:59:00Z'))).toBe(false);
    expect(exclusaoVencida(pedido, new Date('2026-12-30T12:00:00Z'))).toBe(true);
    expect(exclusaoVencida(null, new Date())).toBe(false);
  });
});
