import { describe, expect, it } from 'vitest';
import { especialDoConcurso, numeroProjetado, proximosSorteios, sorteiosNumerados } from '../calendario/especiais';

const mega = { modalidade: 'mega-sena' as const, numero: 3088, dia: '2026-11-19' };

describe('calendário: número projetado e especiais', () => {
  it('conta os dias de sorteio da tabela, para frente e para trás', () => {
    // Mega: terça, quinta e domingo
    expect(numeroProjetado(mega, '2026-11-19')).toBe(3088);
    expect(numeroProjetado(mega, '2026-11-22')).toBe(3089);
    expect(numeroProjetado(mega, '2026-11-24')).toBe(3090);
    expect(numeroProjetado(mega, '2026-11-17')).toBe(3087);
    expect(numeroProjetado(mega, '2026-11-20')).toBeNull(); // sexta não tem Mega
  });
  it('Mega de final 0 ou 5 é destaque; outras loterias não', () => {
    expect(especialDoConcurso('mega-sena', 3090)).toMatch(/final 0/);
    expect(especialDoConcurso('mega-sena', 3095)).toMatch(/final 5/);
    expect(especialDoConcurso('mega-sena', 3091)).toBeNull();
    expect(especialDoConcurso('quina', 7180)).toBeNull();
    const dia = sorteiosNumerados('2026-11-24').find((s) => s.modalidade === 'mega-sena')!;
    expect(dia).toMatchObject({ numero: 3090, destaque: 'final 0 (prêmio reforçado)' });
  });
  it('próximos 7 dias com os sorteios numerados; 31/12 = Mega da Virada', () => {
    const p = proximosSorteios('2026-11-30');
    expect(p).toHaveLength(7);
    expect(p[0]!.dia).toBe('2026-11-30');
    const virada = sorteiosNumerados('2026-12-31').find((s) => s.modalidade === 'mega-sena')!;
    expect(virada.destaque).toBe('Mega da Virada');
    expect(virada.numero).toBeGreaterThan(3090);
  });
});
