import { describe, expect, it } from 'vitest';
import type { AberturaInfo, ParticipacaoInfo } from '../raio-x/semanal';
import { concorrenciaPorDiaSemana, planejamentoAbertura } from '../minha/planejamento-abertura';

const SP = { codigoCaixa: 'eu', nome: 'Minha', cidade: 'São Paulo', uf: 'SP' };
const lotericas = new Map([
  ['eu', SP],
  ...Array.from({ length: 30 }, (_, i) => [`o${i}`, { codigoCaixa: `o${i}`, nome: `O${i}`, cidade: 'São Paulo', uf: i < 25 ? 'SP' : 'RJ' }] as const),
]);
// aberturas às 21:45 de SP (00:45 UTC do dia seguinte) nas últimas 4 semanas: 2026-11-02 (seg) a 2026-11-29 (dom)
const aberturas: AberturaInfo[] = [];
for (let d = 2; d <= 29; d++) aberturas.push({ id: `a${d}`, modalidade: 'mega-sena', t0: new Date(`2026-11-${String(d).padStart(2, '0')}T21:45:00-03:00`) });
const part = (aberturaId: string, codigo: string, posUf: number, valor1h = 0, pctVendido: number | null = null): ParticipacaoInfo => ({
  aberturaId, lotericaCodigo: codigo, primeiroEm: new Date(0), atrasoS: posUf * 3, posCidade: posUf, posUf, posBrasil: posUf * 5, nBoloes1h: 1, valor1h, pctVendido,
});

describe('planejamento da abertura', () => {
  it('concorrência por dia da semana na UF, comparada com a média', () => {
    const ps: ParticipacaoInfo[] = [];
    for (const a of aberturas) {
      const dow = new Date(a.t0).getUTCDay(); // 21:45 SP = 00:45 UTC do dia seguinte
      const n = dow === 6 ? 20 : dow === 1 ? 4 : 10; // sexta (SP) cheia, domingo (SP) vazio
      for (let i = 0; i < n; i++) ps.push(part(a.id, `o${i}`, i + 1));
      ps.push(part(a.id, 'o27', 1)); // RJ não conta
    }
    const c = concorrenciaPorDiaSemana(aberturas, ps, lotericas, 'SP', new Date('2026-11-30T12:00:00Z'), 4);
    expect(c.find((d) => d.isodow === 5)).toMatchObject({ aberturas: 4, mediaLotericas: 20, nivel: 'muito-alta' });
    expect(c.find((d) => d.isodow === 7)).toMatchObject({ mediaLotericas: 4, nivel: 'baixa' });
    expect(c.find((d) => d.isodow === 2)!.nivel).toBe('media');
  });
  it('página típica e quanto levar para a abertura: seguro e arriscado, limitados à franquia', () => {
    const ps = [
      part('a20', 'eu', 40, 1000, 0.9),
      part('a21', 'eu', 50, 2000, 0.85),
      part('a22', 'eu', 70, 3000, 0.95),
      part('a23', 'eu', 100, 6000, 0.65),
      part('a24', 'eu', 20, 9000, 0.3),
      part('a25', 'eu', 30, 12000, 0.7),
    ];
    const p = planejamentoAbertura({ loterica: SP, aberturas, participacoes: ps, lotericas, ate: new Date('2026-11-30T12:00:00Z'), franquiaLimite: 8000 });
    expect(p.paginaTipica).toBe(2); // páginas 2,2,3,4,1,1 -> mediana 2
    expect(p.base).toBe('suas');
    expect(p.seguro).toEqual({ valor: 2000, pctFranquia: 0.25 });
    expect(p.arriscado!.valor).toBe(8000); // P90 passaria da franquia
  });
  it('poucas aberturas suas com resultado: usa a UF; sem nada: sem plano', () => {
    const daUf = Array.from({ length: 6 }, (_, i) => part(`a${20 + i}`, `o${i}`, 10, 1500, 0.9));
    const p = planejamentoAbertura({ loterica: SP, aberturas, participacoes: [part('a20', 'eu', 10, 500, 0.9), ...daUf], lotericas, ate: new Date('2026-11-30T12:00:00Z'), franquiaLimite: 8000 });
    expect(p).toMatchObject({ base: 'uf', seguro: { valor: 1500 }, aberturas: 1 });
    expect(planejamentoAbertura({ loterica: SP, aberturas, participacoes: [], lotericas, ate: new Date('2026-11-30T12:00:00Z'), franquiaLimite: 8000 })).toMatchObject({ seguro: null, arriscado: null, base: null, paginaTipica: null });
  });
});
