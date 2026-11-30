import { faixaTamanho } from '../mercado/tamanho-horario';
import { disponiveisEm, type BolaoMercado } from '../mercado/vitrine';

/**
 * Bolões MKP: o que ajuda a decidir sobre cada bolão à venda. Visibilidade pela página (zona quente = págs.
 * 1 e 2), chance de esgotar pelos bolões parecidos de concursos fechados (mesma faixa de cota e % vendido na
 * mesma altura da janela), régua de páginas por fila e tempo no ar. Tudo estimativa a partir das leituras.
 */
export type Visibilidade = 'quente' | 'boa' | 'baixa';
export const ZONA_QUENTE = 2;
export const PAGINA_BOA = 5;

export function visibilidadeDaPagina(pagina: number | null | undefined): Visibilidade | null {
  if (!pagina || pagina < 1) return null;
  return pagina <= ZONA_QUENTE ? 'quente' : pagina <= PAGINA_BOA ? 'boa' : 'baixa';
}

export interface AmostraEsgotar {
  faixa: string;
  /** % vendido na mesma altura da janela. */
  pctVendido: number;
  esgotou: boolean;
}

/** Amostras dos concursos fechados: cada bolão que já estava na vitrine na fração `fracao` da janela. */
export function amostrasEsgotar(concursos: readonly { abreEm: number; fechaEm: number; boloes: readonly BolaoMercado[] }[], fracao: number): AmostraEsgotar[] {
  const out: AmostraEsgotar[] = [];
  for (const c of concursos) {
    const t = c.abreEm + (c.fechaEm - c.abreEm) * Math.min(1, Math.max(0, fracao));
    for (const b of c.boloes) {
      if (b.entrouEm > t || b.cotasTotal <= 0) continue;
      const agora = disponiveisEm(b, t) ?? b.disponiveisNaEntrada;
      if (agora <= 0) continue; // já tinha esgotado: não ajuda a prever quem ainda está à venda
      const fim = disponiveisEm(b, c.fechaEm - 1) ?? agora;
      out.push({ faixa: faixaTamanho(b.valorCotaBase), pctVendido: (b.cotasTotal - agora) / b.cotasTotal, esgotou: fim <= 0 });
    }
  }
  return out;
}

export interface ChanceEsgotar {
  chance: number;
  /** Quantos bolões parecidos entraram na conta. */
  n: number;
  base: 'faixa' | 'todas';
}

/**
 * Chance de esgotar = parte dos `k` bolões mais parecidos (% vendido mais próximo, na mesma faixa de cota se houver
 * ao menos 15) que esgotaram. Menos de 10 parecidos: sem estimativa.
 */
export function chanceDeEsgotar(alvo: { pctVendido: number; valorCota: number }, amostras: readonly AmostraEsgotar[], k = 40): ChanceEsgotar | null {
  const faixa = faixaTamanho(alvo.valorCota);
  const daFaixa = amostras.filter((a) => a.faixa === faixa);
  const [base, lista] = daFaixa.length >= 15 ? (['faixa', daFaixa] as const) : (['todas', amostras] as const);
  if (lista.length < 10) return null;
  const viz = [...lista].sort((a, b) => Math.abs(a.pctVendido - alvo.pctVendido) - Math.abs(b.pctVendido - alvo.pctVendido)).slice(0, k);
  return { chance: viz.filter((a) => a.esgotou).length / viz.length, n: viz.length, base };
}

export interface ReguaFilas {
  totalPaginas: number;
  filas: { fila: number; de: number; ate: number }[];
  /** Os seus bolões na régua (página na vitrine Brasil). */
  meus: { id: string; pagina: number; fila: number }[];
}

/** Régua de páginas do concurso: onde começa e termina cada fila e onde estão os seus bolões. */
export function reguaFilas(filas: readonly { fila: number; paginaDe: number | null; paginaAte: number | null }[], meus: readonly { id: string; pagina: number | null; fila: number }[]): ReguaFilas {
  const comPagina = filas.filter((f) => f.paginaDe !== null && f.paginaAte !== null).map((f) => ({ fila: f.fila, de: f.paginaDe!, ate: f.paginaAte! }));
  const totalPaginas = Math.max(0, ...comPagina.map((f) => f.ate), ...meus.map((m) => m.pagina ?? 0));
  return { totalPaginas, filas: comPagina.sort((a, b) => a.de - b.de), meus: meus.filter((m) => m.pagina).map((m) => ({ id: m.id, pagina: m.pagina!, fila: m.fila })) };
}

/** "15 min", "3 h 20 min", "2 d 4 h". */
export function tempoNoAr(entrada: Date, agora: Date): string {
  const min = Math.max(0, Math.floor((agora.getTime() - entrada.getTime()) / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} d ${h % 24} h` : `${d} d`;
}
