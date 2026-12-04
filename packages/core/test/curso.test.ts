import { describe, expect, it } from 'vitest';
import { CURSO, progressoDoCurso } from '../ajuda/curso';

describe('curso com módulos e progresso', () => {
  it('ids únicos, aulas curtas e atalhos internos', () => {
    const ids = CURSO.flatMap((m) => m.aulas.map((a) => `${m.id}/${a.id}`));
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of CURSO) for (const a of m.aulas) {
      expect(a.passos.length).toBeGreaterThanOrEqual(3);
      expect(a.passos.length).toBeLessThanOrEqual(4);
      if (a.atalho) expect(a.atalho[0].startsWith('/')).toBe(true);
    }
  });
  it('progresso pelas aulas vistas e a próxima na ordem', () => {
    const zero = progressoDoCurso([]);
    expect(zero.vistas).toBe(0);
    expect(zero.proxima).toEqual({ modulo: 'comeco', aula: 'instalar' });
    const p = progressoDoCurso(['comeco/instalar', 'comeco/avisos', 'nao-existe/x']);
    expect(p.vistas).toBe(2);
    expect(p.porModulo[0]).toEqual({ id: 'comeco', total: 6, vistas: 2 });
    expect(p.proxima).toEqual({ modulo: 'comeco', aula: 'instalar-iphone' });
    expect(CURSO.reduce((n, m) => n + m.aulas.length, 0)).toBe(28);
    const tudo = progressoDoCurso(CURSO.flatMap((m) => m.aulas.map((a) => `${m.id}/${a.id}`)));
    expect(tudo.pct).toBe(1);
    expect(tudo.proxima).toBeNull();
  });
});
