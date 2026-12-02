import { describe, expect, it } from 'vitest';
import { mudancasDePadrao } from '../raio-x/padrao';
import type { AberturaInfo, ParticipacaoInfo } from '../raio-x/semanal';
import { noDiaSP, somarDias } from '../tempo/fuso';

// 8 semanas de aberturas todos os dias às 21:45, terminando no domingo 2026-11-29; hoje = segunda 2026-11-30
const HOJE = noDiaSP('2026-11-30', 10, 0);
const dias = Array.from({ length: 56 }, (_, i) => somarDias('2026-11-29', -i));
const aberturas: AberturaInfo[] = dias.map((d) => ({ id: d, modalidade: 'mega-sena', t0: noDiaSP(d, 21, 45) }));
const part = (d: string, atrasoS = 60): ParticipacaoInfo => ({
  aberturaId: d, lotericaCodigo: 'X', primeiroEm: new Date(noDiaSP(d, 21, 45).getTime() + atrasoS * 1000), atrasoS,
  posCidade: 1, posUf: 1, posBrasil: 1, nBoloes1h: 1, valor1h: 100,
});
const isodow = (d: string) => (new Date(`${d}T12:00:00Z`).getUTCDay() || 7);

describe('mudança de padrão na abertura', () => {
  it('começou a abrir na terça e parou na sexta', () => {
    const recentes = new Set(dias.slice(0, 14));
    const parts = dias
      .filter((d) => {
        const w = isodow(d);
        if (w === 2) return recentes.has(d); // terça só nas 2 últimas semanas
        if (w === 5) return !recentes.has(d); // sexta só antes
        return w === 1; // segunda sempre
      })
      .map((d) => part(d));
    const m = mudancasDePadrao('X', aberturas, parts, { ate: HOJE });
    expect(m.map((x) => [x.tipo, x.isodow])).toEqual([['comecou-dia', 2], ['parou-dia', 5]]);
    expect(m[0]!.texto).toMatch(/começou a abrir na terça \(2 de 2/);
  });

  it('passou a chegar mais cedo (mediana caiu ≥ 60 s e 30%)', () => {
    const parts = dias.map((d, i) => part(d, i < 14 ? 30 : 180));
    const m = mudancasDePadrao('X', aberturas, parts, { ate: HOJE });
    expect(m).toEqual([{ tipo: 'mais-cedo', isodow: null, recente: 30, anterior: 180, texto: 'passou a chegar 3 min mais cedo na abertura' }]);
  });

  it('dia sem abertura (feriado) não vira "parou"; pouca história não gera nada', () => {
    const semQuartas = aberturas.filter((a) => isodow(a.id) !== 3 || !dias.slice(0, 14).includes(a.id));
    const parts = dias.filter((d) => !dias.slice(0, 14).includes(d) || isodow(d) !== 3).map((d) => part(d));
    expect(mudancasDePadrao('X', semQuartas, parts, { ate: HOJE })).toEqual([]);
    expect(mudancasDePadrao('X', aberturas.slice(0, 10), [], { ate: HOJE })).toEqual([]);
    expect(mudancasDePadrao('Y', aberturas, dias.map((d) => part(d)), { ate: HOJE })).toEqual([]);
  });
});

describe('alerta de mudança de padrão', () => {
  it('uma notificação por lotérica e semana, com todas as mudanças; sem mudança, nada', async () => {
    const { alertaMudancaPadrao } = await import('../notificacoes/alertas');
    const l = { codigoCaixa: '2894', nome: 'Loja Vizinha', cidade: 'São Paulo', uf: 'SP' };
    expect(alertaMudancaPadrao(l, [], HOJE)).toBeNull();
    const a = alertaMudancaPadrao(
      l,
      [
        { tipo: 'comecou-dia', isodow: 2, recente: 1, anterior: 0, texto: 'começou a abrir na terça (2 de 2 nas últimas semanas; antes 0 de 6)' },
        { tipo: 'mais-cedo', isodow: null, recente: 30, anterior: 180, texto: 'passou a chegar 3 min mais cedo na abertura' },
      ],
      HOJE,
    )!;
    expect(a.categoria).toBe('monitorada-abertura');
    expect(a.titulo).toBe('Loja Vizinha mudou o padrão de abertura');
    expect(a.corpo).toBe('Começou a abrir na terça (2 de 2 nas últimas semanas; antes 0 de 6); passou a chegar 3 min mais cedo na abertura.');
    expect(a.chave).toBe('padrao:2894:2026-11-30:comecou-dia2+mais-cedo');
    expect(a.url).toBe('/lotericas/2894');
  });
});
