import { describe, expect, it } from 'vitest';
import { cacarCampos, limparBruto, ROTAS_BRUTO_GUARDAR } from '../fonte/cacar-campos';

describe('caça de campos no JSON bruto', () => {
  it('lista as chaves com exemplos e marca as procuradas', () => {
    const lista = {
      boloes: [
        { codigo: 'A1', qtdCotasDisponiveis: 3, situacaoBolao: 'ATIVO', dataHoraInclusao: '2026-12-04T21:45:03' },
        { codigo: 'A2', qtdCotasDisponiveis: 0, situacaoBolao: 'RETIRADO', qtdCotasImpressas: 2 },
      ],
    };
    const r = cacarCampos([lista]);
    const por = (c: string) => r.find((x) => x.caminho === c)!;
    expect(por('boloes[].situacaoBolao').marcas).toContain('situação do bolão');
    expect(por('boloes[].situacaoBolao').exemplos).toEqual(['ATIVO', 'RETIRADO']);
    expect(por('boloes[].dataHoraInclusao').marcas).toContain('hora de inclusão');
    expect(por('boloes[].qtdCotasImpressas').marcas).toContain('balcão / impressas');
    expect(por('boloes[].qtdCotasDisponiveis').vezes).toBe(2);
    expect(por('boloes[].codigo').marcas).toEqual([]);
    // marcadas primeiro
    expect(r[0]!.marcas.length).toBeGreaterThan(0);
  });
  it('tira o valor de chave pessoal e nunca guarda a rota de dados do usuário', () => {
    expect(limparBruto({ nome: 'Loja', cpfUsuario: '123', contato: { email: 'x@y', telefone: '1' }, boloes: [{ cpf: '9' }] })).toEqual({
      nome: 'Loja',
      cpfUsuario: '[removido]',
      contato: { email: '[removido]', telefone: '[removido]' },
      boloes: [{ cpf: '[removido]' }],
    });
    expect(ROTAS_BRUTO_GUARDAR).not.toContain('usuarios/recuperar-dados');
  });
});
