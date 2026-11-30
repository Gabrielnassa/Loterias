import { semAcento } from '../dominio/jogo';
import type { ColocacaoPorEscopo } from '../dominio/tipos';
import type { RegraOrdemVitrine } from '../regras/ordem-vitrine';
import { calcularPosicoes, type BolaoNaVitrine } from '../regras/posicao';
import { disponiveisEm, naRegiao, type BolaoMercado, type FiltroRegiao } from './vitrine';

/**
 * Os bolões ABERTOS (à venda) num instante, na ordem da vitrine (1ª fila inteira, depois a 2ª...), com a
 * colocação de cada um na cidade, no estado e no Brasil. É a "vitrine agora" do painel e a lista de bolões
 * à venda de uma lotérica. Filtros (região, lotérica, faixa de cota) não mudam a colocação: ela é sempre a
 * da vitrine inteira de cada escopo.
 */
export interface BolaoAberto {
  bolao: BolaoMercado;
  disponiveis: number;
  colocacao: ColocacaoPorEscopo;
}

export interface FiltroVitrine extends FiltroRegiao {
  /** Código, nome ou cidade da lotérica (sem acento, partes). */
  loterica?: string | null;
  /** Valor base da cota (sem tarifa) entre min e max. */
  cotaMin?: number | null;
  cotaMax?: number | null;
}

const norm = (s: string) => semAcento(s).toLowerCase();

export function vitrineAgora(boloes: readonly BolaoMercado[], t: number, o: { filtro?: FiltroVitrine; regra?: RegraOrdemVitrine } = {}): BolaoAberto[] {
  const abertos: { b: BolaoMercado; d: number }[] = [];
  for (const b of boloes) {
    const d = disponiveisEm(b, t);
    if (d !== null && d > 0) abertos.push({ b, d });
  }
  const naVitrine: (BolaoNaVitrine & { origem: BolaoMercado })[] = abertos.map(({ b }) => ({
    id: b.id,
    lotericaCodigo: b.loterica.codigoCaixa,
    firstSeenAt: new Date(b.entrouEm),
    loterica: { cidade: b.loterica.cidade, uf: b.loterica.uf },
    fila: b.fila,
    saiuEm: null,
    origem: b,
  }));
  const posicoes = calcularPosicoes(naVitrine, new Date(t), undefined, o.regra);
  const f = o.filtro;
  const termos = f?.loterica ? norm(f.loterica).split(/\s+/).filter(Boolean) : [];
  return abertos
    .filter(({ b }) => {
      if (f && !naRegiao(b.loterica, f)) return false;
      if (f?.cotaMin !== undefined && f.cotaMin !== null && b.valorCotaBase < f.cotaMin) return false;
      if (f?.cotaMax !== undefined && f.cotaMax !== null && b.valorCotaBase > f.cotaMax) return false;
      if (termos.length) {
        const alvo = norm(`${b.loterica.codigoCaixa} ${b.loterica.nome} ${b.loterica.cidade}`);
        if (!termos.every((x) => alvo.includes(x))) return false;
      }
      return true;
    })
    .map(({ b, d }) => ({ bolao: b, disponiveis: d, colocacao: posicoes.get(b.id)! }))
    .filter((x) => x.colocacao)
    .sort((a, b) => a.colocacao.brasil.posicao - b.colocacao.brasil.posicao);
}
