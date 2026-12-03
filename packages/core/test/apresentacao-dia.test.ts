import { describe, expect, it } from 'vitest';
import { relogioDaFalta, resumoDoDia } from '../apresentacao/dia';

// 03/12/2026 é quinta-feira; horários em São Paulo (UTC-3)
const sp = (iso: string) => new Date(`${iso}-03:00`);

describe('resumoDoDia', () => {
  it('quinta à tarde: sorteios das 21h e a abertura de 21:45 ainda por vir', () => {
    const r = resumoDoDia(sp('2026-12-03T15:00:00'));
    expect(r.dia).toBe('2026-12-03');
    expect(r.diaSemana).toBe(4);
    expect(r.sorteios.map((s) => s.modalidade)).toContain('mega-sena');
    expect(r.sorteios.every((s) => s.sorteioEm.getTime() === sp('2026-12-03T21:00:00').getTime())).toBe(true);
    expect(r.sorteios[0]!.nome.length).toBeGreaterThan(0);
    expect(r.abertura.t0.getTime()).toBe(sp('2026-12-03T21:45:00').getTime());
    expect(r.abertura.emAndamento).toBe(false);
    expect(r.abertura.faltaS).toBe(6 * 3600 + 45 * 60);
    expect(r.especial).toBeNull();
  });

  it('durante a abertura ela aparece em andamento; depois da janela passa para o dia seguinte', () => {
    expect(resumoDoDia(sp('2026-12-03T21:50:00')).abertura.emAndamento).toBe(true);
    const depois = resumoDoDia(sp('2026-12-03T23:10:00'));
    expect(depois.abertura.emAndamento).toBe(false);
    expect(depois.abertura.t0.getTime()).toBe(sp('2026-12-04T21:45:00').getTime());
  });

  it('domingo: sorteios às 11h e abertura às 11:45', () => {
    const r = resumoDoDia(sp('2026-12-06T08:00:00'));
    expect(r.diaSemana).toBe(7);
    expect(r.abertura.t0.getTime()).toBe(sp('2026-12-06T11:45:00').getTime());
    for (const s of r.sorteios) expect(s.sorteioEm.getTime()).toBe(sp('2026-12-06T11:00:00').getTime());
  });

  it('a Virada de 2026 (01/01/2027) vem como especial e sábado avisa da Loteca', () => {
    expect(resumoDoDia(sp('2027-01-01T09:00:00')).especial).toBe('Mega da Virada');
    expect(resumoDoDia(sp('2026-12-31T10:00:00')).especial).toBeNull();
    expect(resumoDoDia(sp('2026-12-05T10:00:00')).avisos).toContain('Loteca: apostas até 14h');
  });
});

describe('relogioDaFalta', () => {
  it('formata horas, minutos e segundos', () => {
    expect(relogioDaFalta(9296)).toBe('02:34:56');
    expect(relogioDaFalta(59)).toBe('00:00:59');
    expect(relogioDaFalta(-5)).toBe('00:00:00');
    expect(relogioDaFalta(120 * 3600)).toBe('120h');
  });
});
