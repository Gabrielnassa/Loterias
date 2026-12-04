import { describe, expect, it } from 'vitest';
import { ANEXO_MAX_BYTES, comunicadoNovo, ehAdmin, lerAvaliacaoComunicado, nomeDoAnexo, tipoDoAnexo, validarAnexo, validarComunicado } from '../contas/comunicados';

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

  it('anexo: tipo pela assinatura, tamanho e nome limpo', () => {
    const bytes = (cab: string | number[], resto = 20) => new Uint8Array([...(typeof cab === 'string' ? [...cab].map((c) => c.charCodeAt(0)) : cab), ...new Array(resto).fill(0)]);
    expect(tipoDoAnexo(bytes('%PDF-1.7'))).toBe('application/pdf');
    expect(tipoDoAnexo(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(tipoDoAnexo(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(tipoDoAnexo(bytes('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp');
    expect(tipoDoAnexo(bytes('<html><script>'))).toBeNull();
    // extensão mentirosa não engana: vale o conteúdo
    const v = validarAnexo(bytes('%PDF-1.4'), 'C:\\pasta\\circular "nova".exe');
    expect(v).toEqual({ ok: true, valor: { tipo: 'application/pdf', nome: 'circular nova.pdf', tamanho: 28 } });
    expect(validarAnexo(bytes('<svg onload=x>'), 'a.png')).toEqual({ ok: false, erro: 'o anexo precisa ser PDF, PNG, JPEG ou WebP' });
    expect(validarAnexo(new Uint8Array(0), 'a.pdf').ok).toBe(false);
    expect(validarAnexo(new Uint8Array(ANEXO_MAX_BYTES + 1), 'a.pdf')).toEqual({ ok: false, erro: 'anexo grande demais (até 5 MB)' });
    expect(nomeDoAnexo('', 'image/jpeg')).toBe('anexo.jpg');
    expect(nomeDoAnexo('../../x'.repeat(30) + '.png', 'image/png').length).toBeLessThanOrEqual(95);
  });
});
