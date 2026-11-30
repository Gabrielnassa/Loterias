import { describe, expect, it } from 'vitest';
import { lerCorpo } from '../lib/contas/http';
import { ehErroDeEntrada, respostaEntradaInvalida } from '../lib/erros';

describe('entrada das rotas da API', () => {
  it('lê JSON e formulário; corpo inválido ou sem tipo vira "sem campos" (nunca 500)', async () => {
    const json = await lerCorpo(new Request('http://x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ acao: 'enviar', lista: ['a', 'b'], n: 3 }) }));
    expect(json.tudo()).toEqual({ acao: 'enviar', lista: 'a', n: '3' });
    expect(json.varios('lista')).toEqual(['a', 'b']);
    const form = await lerCorpo(new Request('http://x', { method: 'POST', body: new URLSearchParams({ acao: 'criar' }) }));
    expect(form.um('acao')).toBe('criar');
    const quebrado = await lerCorpo(new Request('http://x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nao é json' }));
    expect(quebrado.tudo()).toEqual({});
    const semTipo = await lerCorpo(new Request('http://x', { method: 'POST', body: 'qualquer coisa', headers: { 'content-type': 'text/plain' } }));
    expect(semTipo.um('acao')).toBe('');
  });
  it('erro do banco por dado mal formado vira 400', async () => {
    expect(ehErroDeEntrada({ code: '22P02' })).toBe(true);
    expect(ehErroDeEntrada({ code: '40001' })).toBe(false);
    expect(ehErroDeEntrada(new Error('x'))).toBe(false);
    const r = respostaEntradaInvalida();
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ erro: 'dados inválidos' });
  });
});
