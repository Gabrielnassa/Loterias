import { formatarCodigoBolao } from '../dominio/codigo-bolao';
import type { LotericaRef } from '../dominio/tipos';
import { centavos } from '../util/estatistica';

/**
 * Estatísticas de formato no Marketplace: os formatos (jogos x números x cotas) mais colocados, com % vendido
 * e cota média; o mesmo por UF; e as dezenas mais marcadas numa AMOSTRA de jogos (os bolões cujos jogos o
 * coletor leu). Estimativas a partir das leituras da vitrine.
 */
export interface BolaoParaFormato {
  loterica: Pick<LotericaRef, 'codigoCaixa' | 'uf'>;
  jogos: number;
  dezenas: number;
  cotasTotal: number;
  valorCotaBase: number;
  /** Cotas à venda agora (ou no fechamento). */
  disponiveis: number;
}

export interface LinhaFormato {
  formato: string;
  boloes: number;
  lotericas: number;
  /** Cotas vendidas / cotas colocadas. */
  pctVendido: number | null;
  cotaMediaBase: number;
  /** Parte dos bolões do conjunto. */
  participacao: number;
}

export function formatosMaisUsados(boloes: readonly BolaoParaFormato[], o: { uf?: string | null; top?: number } = {}): LinhaFormato[] {
  const uf = o.uf?.toUpperCase() ?? null;
  const lista = uf ? boloes.filter((b) => b.loterica.uf.toUpperCase() === uf) : boloes;
  const grupos = new Map<string, { boloes: number; lotericas: Set<string>; cotas: number; vendidas: number; somaCota: number }>();
  for (const b of lista) {
    const f = formatarCodigoBolao({ jogos: b.jogos, dezenas: b.dezenas, cotas: b.cotasTotal });
    const g = grupos.get(f) ?? { boloes: 0, lotericas: new Set<string>(), cotas: 0, vendidas: 0, somaCota: 0 };
    g.boloes++;
    g.lotericas.add(b.loterica.codigoCaixa);
    g.cotas += b.cotasTotal;
    g.vendidas += Math.max(0, b.cotasTotal - Math.max(0, b.disponiveis));
    g.somaCota += b.valorCotaBase;
    grupos.set(f, g);
  }
  return [...grupos.entries()]
    .map(([formato, g]) => ({ formato, boloes: g.boloes, lotericas: g.lotericas.size, pctVendido: g.cotas ? g.vendidas / g.cotas : null, cotaMediaBase: centavos(g.somaCota / g.boloes), participacao: lista.length ? g.boloes / lista.length : 0 }))
    .sort((a, b) => b.boloes - a.boloes || (b.pctVendido ?? 0) - (a.pctVendido ?? 0) || a.formato.localeCompare(b.formato))
    .slice(0, o.top ?? 10);
}

export interface LinhaUf {
  uf: string;
  boloes: number;
  lotericas: number;
  valor: number;
  pctVendido: number | null;
  /** Formato mais colocado na UF. */
  formatoTop: string | null;
}

export function boloesPorUf(boloes: readonly BolaoParaFormato[]): LinhaUf[] {
  const ufs = [...new Set(boloes.map((b) => b.loterica.uf.toUpperCase()))];
  return ufs
    .map((uf) => {
      const da = boloes.filter((b) => b.loterica.uf.toUpperCase() === uf);
      const cotas = da.reduce((s, b) => s + b.cotasTotal, 0);
      const vendidas = da.reduce((s, b) => s + Math.max(0, b.cotasTotal - Math.max(0, b.disponiveis)), 0);
      return {
        uf,
        boloes: da.length,
        lotericas: new Set(da.map((b) => b.loterica.codigoCaixa)).size,
        valor: centavos(da.reduce((s, b) => s + b.cotasTotal * b.valorCotaBase, 0)),
        pctVendido: cotas ? vendidas / cotas : null,
        formatoTop: formatosMaisUsados(da, { top: 1 })[0]?.formato ?? null,
      };
    })
    .sort((a, b) => b.boloes - a.boloes || a.uf.localeCompare(b.uf));
}

export interface DezenasMarcadas {
  jogos: number;
  dezenas: { dezena: number; vezes: number; pct: number }[];
}

/** Dezenas mais marcadas numa amostra de jogos (pct = em quantos jogos a dezena aparece). */
export function dezenasMaisMarcadas(jogos: readonly (readonly number[])[], top = 10): DezenasMarcadas {
  const conta = new Map<number, number>();
  for (const j of jogos) for (const d of new Set(j)) conta.set(d, (conta.get(d) ?? 0) + 1);
  const dezenas = [...conta.entries()]
    .map(([dezena, vezes]) => ({ dezena, vezes, pct: jogos.length ? vezes / jogos.length : 0 }))
    .sort((a, b) => b.vezes - a.vezes || a.dezena - b.dezena)
    .slice(0, top);
  return { jogos: jogos.length, dezenas };
}
