import type { ModalidadeSlug } from '../dominio/modalidades';
import { somarDias } from '../tempo/fuso';
import { sorteiosDoDia, type SorteioDoDia } from './sorteios';

/**
 * Número de cada concurso no calendário e os concursos especiais. O número é PROJETADO a partir de um concurso
 * conhecido (do banco, ou os de referência abaixo: números públicos dos concursos de 01 e 02/12/2026), contando os
 * dias de sorteio da tabela (sem os feriados de `virada.ts`): concursos extras e mudanças da CAIXA podem deslocar
 * (ex.: a Quina parou de 20 a 28/11/2026). Especiais (prêmio reforçado pelas regras da CAIXA): Mega-Sena de final 0
 * ou 5, Lotofácil de final 0, Quina de final 5 e a Mega da Virada.
 */
export interface ReferenciaConcurso {
  modalidade: ModalidadeSlug;
  numero: number;
  /** YYYY-MM-DD do sorteio. */
  dia: string;
}

export const REFERENCIAS_CONCURSO: readonly ReferenciaConcurso[] = [
  { modalidade: 'mega-sena', numero: 3093, dia: '2026-12-01' },
  { modalidade: 'lotofacil', numero: 3844, dia: '2026-12-02' },
  { modalidade: 'quina', numero: 7176, dia: '2026-12-02' },
  { modalidade: 'dupla-sena', numero: 3039, dia: '2026-12-02' },
  { modalidade: 'lotomania', numero: 3006, dia: '2026-12-02' },
  { modalidade: 'timemania', numero: 2475, dia: '2026-12-01' },
  { modalidade: 'dia-de-sorte', numero: 1362, dia: '2026-12-02' },
  { modalidade: 'mais-milionaria', numero: 412, dia: '2026-12-02' },
  { modalidade: 'super-sete', numero: 929, dia: '2026-12-02' },
];

const sorteia = (modalidade: ModalidadeSlug, dia: string) => sorteiosDoDia(dia).sorteios.some((s) => s.modalidade === modalidade);

/** Número projetado do concurso da modalidade no dia (null se não há sorteio nesse dia ou longe demais). */
export function numeroProjetado(ref: ReferenciaConcurso, dia: string, limiteDias = 800): number | null {
  if (!sorteia(ref.modalidade, dia)) return null;
  if (dia === ref.dia) return ref.numero;
  const passo = dia > ref.dia ? 1 : -1;
  let n = ref.numero;
  let d = ref.dia;
  for (let i = 0; i < limiteDias; i++) {
    d = somarDias(d, passo);
    if (sorteia(ref.modalidade, d)) n += passo;
    if (d === dia) return n > 0 ? n : null;
  }
  return null;
}

/** Especial do concurso pelo final do número (o da Virada já vem marcado pelo calendário). */
export function especialDoConcurso(modalidade: ModalidadeSlug, numero: number | null): string | null {
  if (numero === null) return null;
  const f = numero % 10;
  if (modalidade === 'mega-sena' && (f === 0 || f === 5)) return `final ${f} (prêmio reforçado)`;
  if (modalidade === 'lotofacil' && f === 0) return 'final 0 (prêmio reforçado)';
  if (modalidade === 'quina' && f === 5) return 'final 5 (prêmio reforçado)';
  return null;
}

export interface SorteioNumerado extends SorteioDoDia {
  numero: number | null;
  /** "Mega da Virada" ou "final 0 (prêmio reforçado)". */
  destaque: string | null;
}

/** Os sorteios de um dia com o número projetado e o destaque. A referência mais próxima de cada modalidade vale. */
export function sorteiosNumerados(dia: string, refs: readonly ReferenciaConcurso[] = REFERENCIAS_CONCURSO): SorteioNumerado[] {
  return sorteiosDoDia(dia).sorteios.map((s) => {
    const daMod = refs.filter((r) => r.modalidade === s.modalidade);
    const ref = daMod.sort((a, b) => Math.abs(Date.parse(a.dia) - Date.parse(dia)) - Math.abs(Date.parse(b.dia) - Date.parse(dia)))[0];
    const numero = ref ? numeroProjetado(ref, dia) : null;
    return { ...s, numero, destaque: s.especial ?? especialDoConcurso(s.modalidade, numero) };
  });
}

/** Os próximos `dias` dias (a partir de hoje) com os sorteios numerados. */
export function proximosSorteios(hoje: string, dias = 7, refs: readonly ReferenciaConcurso[] = REFERENCIAS_CONCURSO): { dia: string; sorteios: SorteioNumerado[] }[] {
  return Array.from({ length: dias }, (_, i) => {
    const dia = somarDias(hoje, i);
    return { dia, sorteios: sorteiosNumerados(dia, refs) };
  });
}

export interface EspecialProximo {
  modalidade: ModalidadeSlug;
  numero: number | null;
  destaque: string;
  sorteioEm: Date;
  /**
   * Quando os bolões do concurso abrem: 45 min depois do sorteio anterior da mesma loteria (null quando o sorteio
   * anterior está a mais de 10 dias, como na Mega da Virada, que fica semanas à venda).
   */
  abreEm: Date | null;
}

/**
 * Os próximos concursos especiais (prêmio reforçado ou a Virada) que ainda não foram sorteados em `agora`, com a
 * abertura dos bolões. Procura até `dias` dias à frente; um por loteria e número.
 */
export function proximosEspeciais(agora: Date, hoje: string, quantos = 2, dias = 45, refs: readonly ReferenciaConcurso[] = REFERENCIAS_CONCURSO): EspecialProximo[] {
  const out: EspecialProximo[] = [];
  for (let i = 0; i < dias && out.length < quantos; i++) {
    const dia = somarDias(hoje, i);
    for (const s of sorteiosNumerados(dia, refs)) {
      if (!s.destaque || s.sorteioEm.getTime() <= agora.getTime() || out.length >= quantos) continue;
      let abreEm: Date | null = null;
      for (let k = 1; k <= 10 && !abreEm; k++) {
        const antes = sorteiosDoDia(somarDias(dia, -k)).sorteios.find((x) => x.modalidade === s.modalidade);
        if (antes) abreEm = antes.aberturaEm;
      }
      out.push({ modalidade: s.modalidade, numero: s.numero, destaque: s.destaque, sorteioEm: s.sorteioEm, abreEm });
    }
  }
  return out;
}
