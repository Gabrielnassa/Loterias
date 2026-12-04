import { describe, expect, it } from 'vitest';
import { metricasDoSite } from '../site/site';
import {
  boloesVisiveis,
  canaisDeVenda,
  estadoDaLoja,
  linkComOrigem,
  normalizarAviso,
  normalizarFaixaHorario,
  normalizarOrigem,
  openingHoursSchema,
  textoHorarios,
  type HorariosLoja,
} from '../site/opcoes';

const H: HorariosLoja = { segSex: '08:00-18:00', sabado: '08:00-13:00', domingo: 'fechado' };
// 2026-11-30 é segunda-feira; SP = UTC-3
const sp = (iso: string) => new Date(`${iso}-03:00`);

describe('horário de funcionamento', () => {
  it('normaliza os jeitos comuns de escrever', () => {
    expect(normalizarFaixaHorario('8-18')).toBe('08:00-18:00');
    expect(normalizarFaixaHorario('8h às 18h')).toBe('08:00-18:00');
    expect(normalizarFaixaHorario('8h30 a 17h')).toBe('08:30-17:00');
    expect(normalizarFaixaHorario('08:00 - 13:30')).toBe('08:00-13:30');
    expect(normalizarFaixaHorario('Fechado')).toBe('fechado');
    expect(normalizarFaixaHorario('  ')).toBeNull();
    expect(() => normalizarFaixaHorario('18-8')).toThrow();
    expect(() => normalizarFaixaHorario('o dia todo')).toThrow();
    expect(() => normalizarFaixaHorario('25-26')).toThrow();
  });
  it('texto e schema.org', () => {
    expect(textoHorarios(H)).toBe('Seg a sex 08h às 18h · Sáb 08h às 13h · Dom e feriados fechado');
    expect(textoHorarios({ segSex: '08:30-17:15', sabado: null, domingo: null })).toBe('Seg a sex 08h30 às 17h15');
    expect(textoHorarios({ segSex: null, sabado: null, domingo: null })).toBeNull();
    expect(openingHoursSchema(H)).toEqual(['Mo-Fr 08:00-18:00', 'Sa 08:00-13:00']);
  });
  it('aberto agora no horário de São Paulo', () => {
    expect(estadoDaLoja(H, sp('2026-11-30T10:00:00'))).toEqual({ aberto: true, texto: 'aberto agora · fecha às 18h' });
    expect(estadoDaLoja(H, sp('2026-11-30T07:10:00'))).toEqual({ aberto: false, texto: 'fechado agora · abre hoje às 08h' });
    expect(estadoDaLoja(H, sp('2026-11-30T18:00:00'))?.texto).toBe('fechado agora · abre amanhã às 08h');
    // sábado à tarde: domingo fechado, abre segunda
    expect(estadoDaLoja(H, sp('2026-12-05T14:00:00'))?.texto).toBe('fechado agora · abre seg às 08h');
    expect(estadoDaLoja({ segSex: null, sabado: null, domingo: null }, sp('2026-11-30T10:00:00'))).toBeNull();
  });
});

describe('forma de venda, aviso e bolões escondidos', () => {
  it('sem WhatsApp vale a CAIXA mesmo com "só WhatsApp"', () => {
    expect(canaisDeVenda('ambos', true)).toEqual({ whatsapp: true, caixa: true });
    expect(canaisDeVenda('whatsapp', true)).toEqual({ whatsapp: true, caixa: false });
    expect(canaisDeVenda('whatsapp', false)).toEqual({ whatsapp: false, caixa: true });
    expect(canaisDeVenda('caixa', true)).toEqual({ whatsapp: false, caixa: true });
  });
  it('aviso em uma linha, sem HTML, até 240 caracteres', () => {
    expect(normalizarAviso('  Fechado no feriado\n  de <b>Natal</b> ')).toBe('Fechado no feriado de bNatal/b');
    expect(normalizarAviso('')).toBeNull();
    expect(() => normalizarAviso('x'.repeat(241))).toThrow();
  });
  it('esconde um a um ou todos', () => {
    const b = [{ id: '1' }, { id: '2' }, { id: '3' }];
    expect(boloesVisiveis(b, { mostrarBoloes: true, ocultos: ['2'] }).map((x) => x.id)).toEqual(['1', '3']);
    expect(boloesVisiveis(b, { mostrarBoloes: false, ocultos: [] })).toEqual([]);
  });
});

describe('origem das visitas', () => {
  it('só origens conhecidas; o resto é direto', () => {
    expect(normalizarOrigem('WA')).toBe('wa');
    expect(normalizarOrigem('spam')).toBeNull();
    expect(linkComOrigem('https://x.com/coli', 'ig')).toBe('https://x.com/coli?o=ig');
    expect(linkComOrigem('https://x.com/coli?tema=noite', 'qr')).toBe('https://x.com/coli?tema=noite&o=qr');
  });
  it('métricas por origem', () => {
    const em = new Date('2026-11-30T15:00:00Z');
    const m = metricasDoSite([
      { em, tipo: 'visita', visitante: 'a', origem: 'wa' },
      { em, tipo: 'visita', visitante: 'a', origem: 'wa' },
      { em, tipo: 'visita', visitante: 'b', origem: 'ig' },
      { em, tipo: 'visita', visitante: 'c' },
      { em, tipo: 'whatsapp', visitante: 'a', origem: 'wa' },
    ]);
    expect(m.porOrigem).toEqual([
      { origem: 'wa', visitas: 2, pessoas: 1 },
      { origem: 'ig', visitas: 1, pessoas: 1 },
      { origem: null, visitas: 1, pessoas: 1 },
    ]);
  });
});

describe('premiados em destaque no site', () => {
  const p = (premio: number, data: string) => ({ premio, data });
  const lista = [p(100, '2026-11-01'), p(5000, '2026-10-01'), p(50, '2026-11-20'), p(800, '2026-11-10'), p(20, '2026-11-25'), p(3000, '2026-09-01'), p(10, '2026-11-26'), p(1, '2026-11-27')];
  it('maiores, recentes e automático (3 maiores + recentes, até 6)', async () => {
    const { escolherPremiados, ehModoPremiados, ehFundoSite } = await import('../site/opcoes');
    expect(escolherPremiados(lista, 'maiores').map((x) => x.premio)).toEqual([5000, 3000, 800]);
    expect(escolherPremiados(lista, 'recentes').map((x) => x.data)).toEqual(['2026-11-27', '2026-11-26', '2026-11-25', '2026-11-20', '2026-11-10', '2026-11-01', '2026-10-01']);
    expect(escolherPremiados(lista, 'auto').map((x) => x.premio)).toEqual([5000, 3000, 800, 1, 10, 20]);
    expect(escolherPremiados([], 'auto')).toEqual([]);
    expect(ehModoPremiados('maiores')).toBe(true);
    expect(ehModoPremiados('x')).toBe(false);
    expect(ehFundoSite('ondas')).toBe(true);
    expect(ehFundoSite('trevos')).toBe(true);
    expect(ehFundoSite('confete')).toBe(true);
    expect(ehFundoSite('video')).toBe(false);
  });
});
