import type { ModalidadeSlug } from '../dominio/modalidades';
import { REGRAS_CONFERENCIA } from '../conferencia/premios';

/**
 * Ferramentas do site público para o visitante: palpite de números (aleatório, sem promessa nenhuma) e
 * "Confira seu jogo" contra o último resultado de uma loteria de números (aposta simples, 1º sorteio).
 */
const FAIXAS: Partial<Record<ModalidadeSlug, Record<number, string>>> = {
  'mega-sena': { 6: 'Sena', 5: 'Quina', 4: 'Quadra' },
  quina: { 5: 'Quina', 4: 'Quadra', 3: 'Terno', 2: 'Duque' },
  lotofacil: { 15: '15 acertos', 14: '14 acertos', 13: '13 acertos', 12: '12 acertos', 11: '11 acertos' },
  'dupla-sena': { 6: 'Sena', 5: 'Quina', 4: 'Quadra', 3: 'Terno' },
  lotomania: { 20: '20 acertos', 19: '19 acertos', 18: '18 acertos', 17: '17 acertos', 16: '16 acertos', 15: '15 acertos', 0: '0 acertos' },
  timemania: { 7: '7 acertos', 6: '6 acertos', 5: '5 acertos', 4: '4 acertos', 3: '3 acertos' },
  'dia-de-sorte': { 7: '7 acertos', 6: '6 acertos', 5: '5 acertos', 4: '4 acertos' },
  'mais-milionaria': { 6: '6 acertos', 5: '5 acertos', 4: '4 acertos', 3: '3 acertos', 2: '2 acertos' },
};

/** Loterias de números que o site sabe conferir e sortear palpite. */
export function conferivelNoSite(m: ModalidadeSlug): boolean {
  return REGRAS_CONFERENCIA[m]?.tipo === 'numeros';
}

/** Palpite com a quantidade mínima de números da aposta simples (ex.: 6 na Mega). */
export function palpite(modalidade: ModalidadeSlug, aleatorio: () => number = Math.random): number[] {
  const r = REGRAS_CONFERENCIA[modalidade];
  if (r?.tipo !== 'numeros') throw new Error('palpite só para loterias de números');
  const escolhidos = new Set<number>();
  while (escolhidos.size < r.k) escolhidos.add(r.de + Math.floor(aleatorio() * (r.ate - r.de + 1)));
  return [...escolhidos].sort((a, b) => a - b);
}

export interface ConferenciaVisitante {
  acertos: number[];
  quantidade: number;
  /** Faixa da aposta simples (ex.: "Quadra"); null = não premiou. Com mais números que a aposta simples, é só a contagem. */
  faixa: string | null;
}

/** Lê números digitados ("04 12, 33-45") e confere com o resultado. Erro = mensagem para o visitante. */
export function conferirJogoVisitante(modalidade: ModalidadeSlug, sorteadas: readonly number[], texto: string): ConferenciaVisitante | { erro: string } {
  const r = REGRAS_CONFERENCIA[modalidade];
  if (r?.tipo !== 'numeros') return { erro: 'esta loteria não é conferida aqui' };
  const nums = (texto.match(/\d+/g) ?? []).map(Number);
  if (nums.length < r.k || nums.length > r.max) return { erro: `digite de ${r.k} a ${r.max} números` };
  if (new Set(nums).size !== nums.length) return { erro: 'há números repetidos' };
  if (nums.some((n) => n < r.de || n > r.ate)) return { erro: `os números vão de ${r.de} a ${r.ate}` };
  const s = new Set(sorteadas);
  const acertos = nums.filter((n) => s.has(n)).sort((a, b) => a - b);
  const faixa = nums.length === r.k ? (FAIXAS[modalidade]?.[acertos.length] ?? null) : null;
  return { acertos, quantidade: acertos.length, faixa };
}
