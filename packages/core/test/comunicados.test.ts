import { describe, expect, it } from 'vitest';
import { comunicadoNovo, ehAdmin, lerAvaliacaoComunicado, validarComunicado } from '../contas/comunicados';

describe('mural de comunicados', () => {
  it('admin pela lista de e-mails, sem diferenciar maiúsculas', () => {
    expect(ehAdmin('Dono@Exemplo.com', 'outro@x.com, dono@exemplo.com')).toBe(true);
    expect(ehAdmin('dono@exemplo.com', '')).toBe(false);
    expect(ehAdmin(null, 'dono@exemplo.com')).toBe(false);
  });
  it('valida título, resumo, assunto e link https', () => {
    expect(validarComunicado({ titulo: 'Nova tabela de tarifas', resumo: 'A CAIXA publicou a nova tabela.', assunto: 'aviso', link: 'https://exemplo.com/a.pdf' }).ok).toBe(true);
    expect(validarComunicado({ titulo: 'Oi', resumo: 'curto', assunto: 'aviso' })).toEqual({ ok: false, erro: 'título entre 4 e 160 caracteres' });
    expect(validarComunicado({ titulo: 'Título ok', resumo: 'Resumo suficiente aqui.', assunto: 'fofoca' })).toEqual({ ok: false, erro: 'assunto inválido' });
    expect(validarComunicado({ titulo: 'Título ok', resumo: 'Resumo suficiente aqui.', assunto: 'manual', link: 'http://inseguro.com' })).toEqual({ ok: false, erro: 'o link precisa começar com https://' });
  });
  it('selo novo nos primeiros 7 dias', () => {
    const agora = new Date('2026-11-30T12:00:00Z');
    expect(comunicadoNovo(new Date('2026-11-25T12:00:00Z'), agora)).toBe(true);
    expect(comunicadoNovo(new Date('2026-11-20T12:00:00Z'), agora)).toBe(false);
    expect(comunicadoNovo(null, agora)).toBe(false);
  });
  it('"foi útil?": útil, não útil, desfazer; o resto é inválido', () => {
    expect(lerAvaliacaoComunicado('util')).toBe(true);
    expect(lerAvaliacaoComunicado('nao-util')).toBe(false);
    expect(lerAvaliacaoComunicado('limpar')).toBeNull();
    expect(lerAvaliacaoComunicado('sim')).toBeUndefined();
    expect(lerAvaliacaoComunicado(undefined)).toBeUndefined();
  });
});
