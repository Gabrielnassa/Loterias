import { describe, expect, it } from 'vitest';
import { capacidadeDaVarredura, estadoPelaIdade, saudeDoColetor, type ColetaResumo } from '../coleta/saude';

const AGORA = new Date('2026-11-30T15:00:00Z');
const min = (m: number) => new Date(AGORA.getTime() - m * 60_000);
const leitura = (antesMin: number, o: Partial<ColetaResumo> = {}): ColetaResumo => ({
  iniciouEm: new Date(min(antesMin).getTime() - 2000),
  terminouEm: min(antesMin),
  erro: null,
  tipo: 'contagens',
  modo: 'normal',
  modalidade: 'mega-sena',
  ...o,
});

describe('saúde do coletor', () => {
  it('estado pela idade da última leitura: ok até 5 min, atrasado, parado depois de 30 min', () => {
    expect(estadoPelaIdade(null)).toBe('sem-leituras');
    expect(estadoPelaIdade(60)).toBe('ok');
    expect(estadoPelaIdade(5 * 60)).toBe('ok');
    expect(estadoPelaIdade(5 * 60 + 1)).toBe('atrasado');
    expect(estadoPelaIdade(31 * 60)).toBe('parado');
  });

  it('coletor em dia: leituras a cada minuto, sem buracos, duração mediana', () => {
    const c = Array.from({ length: 60 }, (_, i) => leitura(i));
    const s = saudeDoColetor(c, AGORA);
    expect(s.estado).toBe('ok');
    expect(s.idadeS).toBe(0);
    expect(s.leituras).toBe(60);
    expect(s.buracos).toEqual([]);
    expect(s.duracaoMedianaMs).toBe(2000);
    expect(s.porHora).toHaveLength(24);
    expect(s.porHora.at(-1)!.inicio.toISOString()).toBe('2026-11-30T15:00:00.000Z');
    expect(s.porHora.reduce((t, h) => t + h.leituras, 0)).toBe(60);
  });

  it('buraco entre leituras e buraco aberto até agora; erros contam à parte e não renovam a última leitura', () => {
    const c = [leitura(120), leitura(119), leitura(60), leitura(12), leitura(5, { erro: 'HTTP 503', terminouEm: null }), leitura(3, { tipo: 'abertura' })];
    const s = saudeDoColetor(c, AGORA);
    expect(s.ultimaLeitura).toEqual(min(12));
    expect(s.estado).toBe('atrasado');
    expect(s.erros).toBe(1);
    expect(s.taxaErro).toBeCloseTo(1 / 5);
    // do mais recente para o mais antigo: aberto (12 min até agora), 60 -> 12, 119 -> 60
    expect(s.buracos.map((b) => [b.min, b.aberto])).toEqual([
      [12, true],
      [48, false],
      [59, false],
    ]);
    expect(s.ultimosErros[0]).toMatchObject({ tipo: 'contagens', erro: 'HTTP 503' });
    // o job de fim de janela (tipo abertura) não é leitura da vitrine
    expect(s.porTipo).toEqual({ contagens: 4 });
  });

  it('leituras de abertura (5 s) aparecem na hora em que ocorreram', () => {
    const c = Array.from({ length: 12 }, (_, i) => leitura(i * 5 / 60, { modo: 'abertura', tipo: 'varredura' }));
    const s = saudeDoColetor(c, AGORA);
    expect(s.porHora.at(-1)!.abertura).toBe(1);
    expect(s.porHora.at(-2)!.abertura).toBe(11);
  });

  it('sem nenhuma leitura: sem-leituras', () => {
    const s = saudeDoColetor([], AGORA);
    expect(s.estado).toBe('sem-leituras');
    expect(s.ultimaLeitura).toBeNull();
    expect(s.buracos).toEqual([]);
  });

  it('capacidade da varredura normal: duração, páginas por minuto e se acompanha o intervalo', () => {
    const agora = new Date('2026-12-04T15:00:00Z');
    const v = (min: number, durS: number, paginas: number, extra: Partial<ColetaResumo> = {}): ColetaResumo => {
      const ini = new Date(agora.getTime() - min * 60_000);
      return { iniciouEm: ini, terminouEm: new Date(ini.getTime() + durS * 1000), erro: null, tipo: 'varredura', modo: 'normal', modalidade: 'mega-sena', paginas, completa: true, ...extra };
    };
    const coletas = [v(10, 40, 200), v(9, 50, 250), v(8, 45, 220), v(7, 30, 150, { completa: false }), v(6, 99, 300, { modo: 'abertura' }), v(5, 20, 0, { erro: 'x' })];
    const c = capacidadeDaVarredura(coletas, agora, { intervaloMs: 60_000 });
    expect(c.leituras).toBe(3);
    expect(c.duracaoMedianaS).toBe(45);
    expect(c.paginasMediana).toBe(220);
    expect(c.paginasPorMinuto).toBe(Math.round(((670 / 135) * 60) * 10) / 10);
    expect(c.acompanha).toBe(true);
    expect(capacidadeDaVarredura(coletas, agora, { intervaloMs: 30_000 }).acompanha).toBe(false);
    expect(capacidadeDaVarredura([], agora)).toMatchObject({ leituras: 0, acompanha: null, paginasPorMinuto: null });
  });
});
