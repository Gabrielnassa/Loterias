import { semAcento } from '../dominio/jogo';
import type { LotericaRef } from '../dominio/tipos';
import { mediana } from '../util/estatistica';
import type { ParticipacaoInfo } from './semanal';

/**
 * Concorrência por local (o "mapa" sem coordenadas): agrupa as lotéricas por bairro (dentro de uma cidade)
 * ou por cidade (dentro de uma UF) e mede, no período, quantas disputam a abertura, quão rápido entram e
 * quem domina a página 1. A colocação é a da UF (a mesma do Raio-X).
 */
export interface LotericaNoLocal {
  loterica: LotericaRef;
  participacoes: number;
  atrasoMedianoS: number | null;
  pctPagina1: number | null;
}

export interface LocalConcorrencia {
  local: string;
  lotericas: number;
  /** Abriram ao menos uma vez no período. */
  ativas: number;
  participacoes: number;
  atrasoMedianoS: number | null;
  /** % das participações do local que caíram na página 1 da UF. */
  pctPagina1: number | null;
  /** Bolões abertos agora (vitrine), se informado. */
  boloesAbertos: number;
  valorAberto: number;
  /** A que mais abriu (empate: menor atraso). */
  lider: LotericaNoLocal | null;
  ranking: LotericaNoLocal[];
}

export interface OpcoesConcorrencia {
  nivel: 'bairro' | 'cidade';
  uf: string;
  /** Obrigatória no nível bairro. */
  cidade?: string | null;
  de: Date;
  ate: Date;
  /** Bolões abertos agora por lotérica (código -> { n, valor }). */
  abertos?: ReadonlyMap<string, { n: number; valor: number }>;
}

const norm = (s: string) => semAcento(s).toLowerCase().trim();
export const SEM_BAIRRO = 'Bairro não informado';

export function concorrenciaPorLocal(lotericas: readonly LotericaRef[], participacoes: readonly ParticipacaoInfo[], o: OpcoesConcorrencia): LocalConcorrencia[] {
  const naArea = lotericas.filter((l) => norm(l.uf) === norm(o.uf) && (o.nivel === 'cidade' || (o.cidade && norm(l.cidade) === norm(o.cidade))));
  const codigos = new Set(naArea.map((l) => l.codigoCaixa));
  const porLoterica = new Map<string, ParticipacaoInfo[]>();
  for (const p of participacoes) {
    if (!codigos.has(p.lotericaCodigo)) continue;
    const t = p.primeiroEm.getTime();
    if (t < o.de.getTime() || t > o.ate.getTime()) continue;
    const xs = porLoterica.get(p.lotericaCodigo) ?? [];
    xs.push(p);
    porLoterica.set(p.lotericaCodigo, xs);
  }
  const grupos = new Map<string, LotericaRef[]>();
  for (const l of naArea) {
    const local = o.nivel === 'bairro' ? l.bairro?.trim() || SEM_BAIRRO : l.cidade;
    const k = norm(local);
    const g = grupos.get(k) ?? [];
    g.push(l);
    grupos.set(k, g);
  }
  const out: LocalConcorrencia[] = [];
  for (const g of grupos.values()) {
    const ranking: LotericaNoLocal[] = g
      .map((l) => {
        const ps = porLoterica.get(l.codigoCaixa) ?? [];
        return {
          loterica: l,
          participacoes: ps.length,
          atrasoMedianoS: mediana(ps.map((p) => p.atrasoS)),
          pctPagina1: ps.length ? ps.filter((p) => Math.ceil(p.posUf / 30) === 1).length / ps.length : null,
        };
      })
      .sort((a, b) => b.participacoes - a.participacoes || (a.atrasoMedianoS ?? Infinity) - (b.atrasoMedianoS ?? Infinity) || a.loterica.nome.localeCompare(b.loterica.nome));
    const todas = g.flatMap((l) => porLoterica.get(l.codigoCaixa) ?? []);
    let boloesAbertos = 0;
    let valorAberto = 0;
    for (const l of g) {
      const a = o.abertos?.get(l.codigoCaixa);
      if (a) {
        boloesAbertos += a.n;
        valorAberto += a.valor;
      }
    }
    out.push({
      local: o.nivel === 'bairro' ? g[0]!.bairro?.trim() || SEM_BAIRRO : g[0]!.cidade,
      lotericas: g.length,
      ativas: ranking.filter((r) => r.participacoes > 0).length,
      participacoes: todas.length,
      atrasoMedianoS: mediana(todas.map((p) => p.atrasoS)),
      pctPagina1: todas.length ? todas.filter((p) => Math.ceil(p.posUf / 30) === 1).length / todas.length : null,
      boloesAbertos,
      valorAberto: Math.round(valorAberto * 100) / 100,
      lider: ranking[0] && ranking[0].participacoes > 0 ? ranking[0] : null,
      ranking,
    });
  }
  return out.sort((a, b) => b.participacoes - a.participacoes || b.lotericas - a.lotericas || a.local.localeCompare(b.local));
}
