import { describe, expect, it } from 'vitest';
import { buscarAjuda, TOPICOS_AJUDA } from '../ajuda/topicos';

describe('ajuda', () => {
  it('todos os tópicos têm passos e links para telas do painel', () => {
    expect(new Set(TOPICOS_AJUDA.map((t) => t.id)).size).toBe(TOPICOS_AJUDA.length);
    for (const t of TOPICOS_AJUDA) {
      expect(t.passos.length).toBeGreaterThan(1);
      for (const [href] of t.links) expect(href.startsWith('/')).toBe(true);
    }
  });
  it('busca sem acento, todas as palavras', () => {
    expect(buscarAjuda('notificação iphone').map((t) => t.id)).toEqual(['instalar', 'notificacoes']);
    expect(buscarAjuda('etiqueta').map((t) => t.id)).toEqual(['midias']);
    expect(buscarAjuda('')).toHaveLength(TOPICOS_AJUDA.length);
    expect(buscarAjuda('xyzw')).toEqual([]);
  });
});
