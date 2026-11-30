import { describe, expect, it } from 'vitest';
import { concorrenciaPorLocal, SEM_BAIRRO } from '../raio-x/concorrencia';
import type { ParticipacaoInfo } from '../raio-x/semanal';

const L = (codigo: string, cidade: string, bairro?: string) => ({ codigoCaixa: codigo, nome: `Loja ${codigo}`, cidade, uf: 'SP', ...(bairro ? { bairro } : {}) });
const lotericas = [L('1', 'São Paulo', 'Santana'), L('2', 'São Paulo', 'Santana'), L('3', 'São Paulo', 'Mooca'), L('4', 'São Paulo'), L('5', 'Campinas', 'Centro'), { ...L('6', 'Rio de Janeiro', 'Centro'), uf: 'RJ' }];
const p = (codigo: string, atrasoS: number, posUf: number, dia = 10): ParticipacaoInfo => ({
  aberturaId: `${codigo}-${dia}-${atrasoS}`,
  lotericaCodigo: codigo,
  primeiroEm: new Date(`2026-11-${String(dia).padStart(2, '0')}T00:46:00Z`),
  atrasoS,
  posCidade: posUf,
  posUf,
  posBrasil: posUf,
  nBoloes1h: 1,
  valor1h: 100,
});
const participacoes = [p('1', 10, 5), p('1', 20, 40), p('2', 60, 70), p('3', 5, 2), p('5', 30, 10), p('6', 1, 1), p('1', 5, 1, 1)];
const periodo = { de: new Date('2026-11-05T00:00:00Z'), ate: new Date('2026-11-30T00:00:00Z') };

describe('concorrência por bairro e por cidade', () => {
  it('bairros de uma cidade: lotéricas, quantas abriram, atraso mediano, % na pág. 1 e o líder', () => {
    const r = concorrenciaPorLocal(lotericas, participacoes, { nivel: 'bairro', uf: 'SP', cidade: 'sao paulo', ...periodo, abertos: new Map([['1', { n: 2, valor: 300 }]]) });
    expect(r.map((x) => [x.local, x.lotericas, x.ativas, x.participacoes])).toEqual([
      ['Santana', 2, 2, 3],
      ['Mooca', 1, 1, 1],
      [SEM_BAIRRO, 1, 0, 0],
    ]);
    const santana = r[0]!;
    expect(santana.atrasoMedianoS).toBe(20);
    expect(santana.pctPagina1).toBeCloseTo(1 / 3);
    expect(santana.lider?.loterica.codigoCaixa).toBe('1');
    expect(santana.boloesAbertos).toBe(2);
    expect(r[2]!.lider).toBeNull();
  });

  it('cidades de uma UF; participação fora do período não conta', () => {
    const r = concorrenciaPorLocal(lotericas, participacoes, { nivel: 'cidade', uf: 'SP', ...periodo });
    expect(r.map((x) => [x.local, x.participacoes])).toEqual([
      ['São Paulo', 4],
      ['Campinas', 1],
    ]);
  });
});
