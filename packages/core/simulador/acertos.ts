import { combinacoes, type ModalidadeSlug } from '../dominio/modalidades';
import { REGRAS_CONFERENCIA } from '../conferencia/premios';
import { FAIXAS_NUMEROS } from '../conferencia/probabilidade';

/**
 * Simulador de bolões › o que um jogo com mais números que a aposta simples ganha conforme o número de acertos
 * (ele vale por todas as apostas simples que cabem nele: C(h, j) x C(n − h, s − j) apostas com j acertos), e
 * sugestão de dezenas aleatórias (não aumenta a chance: é só para quem não quer escolher).
 * +Milionária fica de fora (o prêmio depende dos trevos).
 */
export interface LinhaAcertos {
  /** Quantos dos sorteados o jogo acertou. */
  acertos: number;
  /** Prêmios por faixa (acertos da faixa → quantidade de apostas simples premiadas). */
  premios: { faixa: number; quantidade: number }[];
}

export function premiosPorAcertos(modalidade: ModalidadeSlug, numeros: number): LinhaAcertos[] | null {
  const r = REGRAS_CONFERENCIA[modalidade];
  const faixas = FAIXAS_NUMEROS[modalidade];
  if (r?.tipo !== 'numeros' || r.trevos || !faixas?.length) return null;
  const s = r.k;
  if (numeros < s || numeros > r.max) return null;
  const linhas: LinhaAcertos[] = [];
  for (let h = Math.min(numeros, r.sorteadas); h >= 0; h--) {
    const premios = faixas
      .map((j) => ({ faixa: j, quantidade: j > h ? 0 : combinacoes(h, j) * combinacoes(numeros - h, s - j) }))
      .filter((p) => p.quantidade > 0);
    if (premios.length) linhas.push({ acertos: h, premios });
  }
  return linhas;
}

/** `jogos` jogos diferentes de `numeros` números cada, sorteados no volante da modalidade. */
export function sugerirJogos(modalidade: ModalidadeSlug, jogos: number, numeros: number, aleatorio: () => number = Math.random): number[][] {
  const r = REGRAS_CONFERENCIA[modalidade];
  if (r?.tipo !== 'numeros') return [];
  const universo = r.ate - r.de + 1;
  const n = Math.max(1, Math.min(numeros, universo));
  const total = Math.min(Math.max(0, Math.floor(jogos)), 50, combinacoes(universo, n));
  const vistos = new Set<string>();
  const out: number[][] = [];
  for (let tentativa = 0; out.length < total && tentativa < total * 50; tentativa++) {
    const s = new Set<number>();
    while (s.size < n) s.add(r.de + Math.floor(aleatorio() * universo));
    const jogo = [...s].sort((a, b) => a - b);
    const k = jogo.join('-');
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push(jogo);
  }
  return out;
}
