import { describe, expect, it } from 'vitest';
import { bolaoBalcaoNoSite, validarBolaoBalcao } from '../site/balcao';

const AGORA = new Date('2026-11-30T12:00:00Z');
const base = { modalidade: 'mega-sena' as const, concurso: 3090, jogos: 4, numeros: 7, cotas: 10, disponiveis: 8, sorteioEm: new Date('2026-12-02T00:00:00Z'), registradoNoTerminal: true };

describe('bolão de balcão no site (só reserva)', () => {
  it('aceita bolão registrado no terminal, dentro das regras do Bolão CAIXA', () => {
    const r = validarBolaoBalcao(base, AGORA);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.simulacao.valorCotaComTarifa).toBeGreaterThan(r.simulacao.valorCota);
  });
  it('recusa bolão informal (fora do terminal), disponíveis fora do total e sorteio em menos de 1 h', () => {
    const r = validarBolaoBalcao({ ...base, registradoNoTerminal: false, disponiveis: 11, sorteioEm: new Date('2026-11-30T12:30:00Z') }, AGORA);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.problemas.join(' | ')).toMatch(/registrado no terminal/);
      expect(r.problemas.join(' | ')).toMatch(/entre 0 e o total/);
      expect(r.problemas.join(' | ')).toMatch(/mais de 1 hora/);
    }
  });
  it('usa os limites oficiais do simulador (ex.: números fora da faixa da Mega)', () => {
    const r = validarBolaoBalcao({ ...base, numeros: 30 }, AGORA);
    expect(r.ok).toBe(false);
  });
  it('sai do site 1 h antes do sorteio, sem cotas ou inativo', () => {
    expect(bolaoBalcaoNoSite({ ativo: true, disponiveis: 3, sorteioEm: new Date('2026-11-30T13:30:00Z') }, AGORA)).toBe(true);
    expect(bolaoBalcaoNoSite({ ativo: true, disponiveis: 3, sorteioEm: new Date('2026-11-30T12:59:00Z') }, AGORA)).toBe(false);
    expect(bolaoBalcaoNoSite({ ativo: true, disponiveis: 0, sorteioEm: new Date('2026-12-01T00:00:00Z') }, AGORA)).toBe(false);
    expect(bolaoBalcaoNoSite({ ativo: false, disponiveis: 3, sorteioEm: new Date('2026-12-01T00:00:00Z') }, AGORA)).toBe(false);
  });
});
