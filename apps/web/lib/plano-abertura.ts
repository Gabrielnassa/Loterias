import { diaSP, isodowDoDia, planoAberturaPorPagina, proximaAbertura, type EntradaAbertura, type ModalidadeSlug } from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import { fonteMercado } from './mercado';
import { boloesMkp, minhaLoterica } from './minha';

const DIAS = 45;
// juntar 45 dias de bolões do Brasil com as participações leva alguns segundos: 10 min de cache por fonte e dia
const CACHE = new Map<string, { em: number; v: Promise<EntradaAbertura[]> }>();

/** O 1º bolão de cada lotérica em cada abertura dos últimos 45 dias (só concursos encerrados). */
async function entradasDaAbertura(fonte: FonteDadosRaioX): Promise<EntradaAbertura[]> {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const chave = `${fonte.tipo}|${diaSP(agora)}`;
  const atual = CACHE.get(chave);
  if (atual && Date.now() - atual.em < 10 * 60_000) return atual.v;
  const v = (async () => {
    const desde = new Date(agora.getTime() - DIAS * 86_400_000);
    const [aberturas, participacoes, lotericas, historico] = await Promise.all([fonte.aberturas(), fonte.participacoes(), fonte.lotericas(), m.historico(desde, agora)]);
    const lojas = new Map(lotericas.map((l) => [l.codigoCaixa, l]));
    const doConcurso = new Map<string, (typeof historico)[number]>();
    for (const b of historico) {
      const k = `${b.modalidade}|${b.concurso}|${b.loterica.codigoCaixa}`;
      const atualB = doConcurso.get(k);
      if (!atualB || b.entrouEm < atualB.entrouEm) doConcurso.set(k, b);
    }
    const porId = new Map(aberturas.filter((a) => a.t0 >= desde).map((a) => [a.id, a]));
    const entradas: EntradaAbertura[] = [];
    for (const p of participacoes) {
      const a = porId.get(p.aberturaId);
      const loja = lojas.get(p.lotericaCodigo);
      if (!a || !loja) continue;
      const b = doConcurso.get(`${a.modalidade}|${a.concurso}|${p.lotericaCodigo}`);
      if (!b || !b.encerrado) continue;
      entradas.push({
        modalidade: a.modalidade,
        cidade: loja.cidade,
        uf: loja.uf,
        atrasoS: p.atrasoS,
        paginaUf: Math.ceil(p.posUf / 30),
        paginaBrasil: Math.ceil(p.posBrasil / 30),
        jogos: b.jogos,
        dezenas: b.dezenas,
        cotas: b.cotasTotal,
        valorCotaBase: b.valorCotaBase,
        esgotou: b.disponiveis === 0 || b.esgotouEm !== null,
      });
    }
    return entradas;
  })();
  if (CACHE.size > 20) CACHE.clear();
  CACHE.set(chave, { em: Date.now(), v });
  v.catch(() => CACHE.delete(chave));
  return v;
}

/**
 * Plano da próxima abertura por faixa de página para a loja: as loterias que abriram no mesmo dia da semana,
 * a franquia livre (a informada ou o que ainda cabe hoje) e o escopo da página (UF ou Brasil).
 */
export async function planoDaAberturaPorPagina(fonte: FonteDadosRaioX, o: { loja?: string | null; franquia?: number | null; escopo?: 'uf' | 'brasil' } = {}) {
  const loterica = await minhaLoterica(fonte, o.loja);
  const [entradas, mkp, aberturas, aVenda] = await Promise.all([
    entradasDaAbertura(fonte),
    boloesMkp(fonte, { dias: 1, loja: loterica.codigoCaixa }).catch(() => null),
    fonte.aberturas(),
    fonteMercado(fonte).concursosAVenda(fonte.agora()).catch(() => []),
  ]);
  const proxima = proximaAbertura(fonte.agora());
  const dow = isodowDoDia(diaSP(proxima.t0));
  const modalidades = [...new Set(aberturas.filter((a) => isodowDoDia(diaSP(a.t0)) === dow).map((a) => a.modalidade))] as ModalidadeSlug[];
  const livre = mkp?.franquia.disponivel ?? loterica.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const franquiaLivre = o.franquia && o.franquia > 0 ? o.franquia : livre;
  const escopo = o.escopo === 'brasil' ? 'brasil' : 'uf';
  return {
    loterica,
    proxima,
    escopo,
    franquiaLivre,
    entradas: entradas.length,
    // prêmio do concurso mais novo de cada loteria do plano (editável até a CAIXA publicar o estimado)
    premios: aVenda
      .filter((c) => modalidades.includes(c.modalidade))
      .map((c) => ({ modalidade: c.modalidade, concurso: c.concurso, valor: c.premioEstimado, origem: c.premioOrigem ?? null, atualizado: c.premioAtualizado ?? false })),
    faixas: planoAberturaPorPagina(entradas, { cidade: loterica.cidade, uf: loterica.uf, escopo, franquiaLivre, modalidades }),
  };
}
