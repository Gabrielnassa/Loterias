import { describe, expect, it } from 'vitest';
import { avisoParaVisitantes, horarioDeSilencio } from '../site/avisos-visitantes';

const sp = (iso: string) => new Date(`${iso}-03:00`);

describe('aviso de bolão novo para visitantes do site', () => {
  const novos = [
    { modalidade: 'mega-sena' as const, concurso: 3089 },
    { modalidade: 'mega-sena' as const, concurso: 3089 },
    { modalidade: 'lotofacil' as const, concurso: 3790 },
  ];
  it('agrupa os bolões novos numa mensagem só', () => {
    expect(avisoParaVisitantes({ agora: sp('2026-11-30T10:00:00'), ultimoAviso: null, novos, nomeLoja: 'Lotérica Exemplo' })).toEqual({
      titulo: 'Lotérica Exemplo: 3 bolões novos',
      corpo: 'Mega-Sena 3089 (2), Lotofácil 3790. Garanta a sua cota.',
    });
  });
  it('no máximo 1 a cada 3 h; nada novo = nada', () => {
    expect(avisoParaVisitantes({ agora: sp('2026-11-30T10:00:00'), ultimoAviso: sp('2026-11-30T07:30:00'), novos, nomeLoja: 'X' })).toBeNull();
    expect(avisoParaVisitantes({ agora: sp('2026-11-30T10:30:00'), ultimoAviso: sp('2026-11-30T07:30:00'), novos, nomeLoja: 'X' })).not.toBeNull();
    expect(avisoParaVisitantes({ agora: sp('2026-11-30T10:30:00'), ultimoAviso: null, novos: [], nomeLoja: 'X' })).toBeNull();
  });
  it('nunca entre 22h e 8h (horário de São Paulo)', () => {
    expect(horarioDeSilencio(sp('2026-11-30T21:59:00'))).toBe(false);
    expect(horarioDeSilencio(sp('2026-11-30T22:00:00'))).toBe(true);
    expect(horarioDeSilencio(sp('2026-12-01T07:59:00'))).toBe(true);
    expect(horarioDeSilencio(sp('2026-12-01T08:00:00'))).toBe(false);
    expect(avisoParaVisitantes({ agora: sp('2026-11-30T23:00:00'), ultimoAviso: null, novos, nomeLoja: 'X' })).toBeNull();
  });
  it('muitas loterias: as 3 com mais bolões e "e mais"', () => {
    const v = [3089, 3090, 3091, 3092].map((c) => ({ modalidade: 'quina' as const, concurso: c }));
    expect(avisoParaVisitantes({ agora: sp('2026-11-30T12:00:00'), ultimoAviso: null, novos: v, nomeLoja: 'X' })!.corpo).toBe('Quina 3089, Quina 3090, Quina 3091, e mais 1. Garanta a sua cota.');
  });
});
