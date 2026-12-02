import { describe, expect, it } from 'vitest';
import { ehAcaoAuditoria, limparDetalhes, textoAuditoria } from '../contas/auditoria';

describe('auditoria', () => {
  it('nunca guarda senha, token, hash ou documentos; limita tamanho e campos', () => {
    const d = limparDetalhes({ papel: 'colaborador', senha: 'x', tokenHash: 'y', chaveApi: 'z', cnpj: '1', motivo: 'a'.repeat(300), n: 3, ok: true, obj: { a: 1 } });
    expect(d).toEqual({ papel: 'colaborador', motivo: 'a'.repeat(200), n: 3, ok: true });
    expect(Object.keys(limparDetalhes(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`k${i}`, i]))))).toHaveLength(10);
  });

  it('texto legível com o alvo e os detalhes', () => {
    expect(textoAuditoria({ acao: 'convite-enviado', alvo: 'bruno@exemplo.com', detalhes: { papel: 'colaborador' } }, 'Ana')).toBe('Ana convidou bruno@exemplo.com (papel: colaborador)');
    expect(textoAuditoria({ acao: 'senha-trocada', alvo: null, detalhes: {} }, 'Ana')).toBe('Ana trocou a senha');
    expect(textoAuditoria({ acao: 'estorno-marcado', alvo: '#12', detalhes: { estornado: true } }, 'Ana')).toBe('Ana marcou estorno no bolão #12 (estornado: sim)');
    expect(ehAcaoAuditoria('login-senha')).toBe(true);
    expect(ehAcaoAuditoria('apagar-tudo')).toBe(false);
  });
});
