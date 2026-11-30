import {
  amostrasEsgotar,
  chanceDeEsgotar,
  reguaFilas,
  resumoFilasMercado,
  tempoNoAr,
  visibilidadeDaPagina,
  type AmostraEsgotar,
  type ChanceEsgotar,
  type ColocacaoPorEscopo,
  type ModalidadeSlug,
  type ReguaFilas,
  type Visibilidade,
} from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import { fonteMercado, type ConcursoMercado } from './mercado';

/**
 * Bolões MKP › o que ajuda a decidir sobre cada bolão À VENDA: visibilidade pela página na UF, tempo no ar,
 * chance de esgotar (bolões parecidos dos concursos fechados nos últimos 30 dias) e a régua de páginas por fila
 * de cada concurso. Funciona com o banco e com a simulação.
 */
export interface LinhaParaExtras {
  id: string | number;
  modalidade: ModalidadeSlug;
  concurso: number;
  entradaEm: Date;
  status: string;
  estornado: boolean;
  cotasTotal: number;
  disponiveis: number;
  valorCota: number;
  fila: number;
  colocacaoAtual: ColocacaoPorEscopo | null;
}

export interface ExtraDoBolao {
  visibilidade: Visibilidade | null;
  tempoNoAr: string;
  chance: ChanceEsgotar | null;
}

const AMOSTRAS = new Map<string, { em: number; v: Promise<AmostraEsgotar[]> }>();

async function amostrasDaModalidade(fonte: FonteDadosRaioX, c: ConcursoMercado, fracao: number): Promise<AmostraEsgotar[]> {
  const m = fonteMercado(fonte);
  const passo = Math.round(fracao * 20) / 20;
  const chave = `${fonte.tipo}|${c.modalidade}|${passo}`;
  const atual = AMOSTRAS.get(chave);
  if (atual && Date.now() - atual.em < 15 * 60_000) return atual.v;
  const v = (async () => {
    const desde = m.agora().getTime() - 30 * 86_400_000;
    const anteriores = (await m.concursosAnteriores(c.modalidade, c.abreEm, 12)).filter((x) => x.fechaEm && x.fechaEm.getTime() >= desde);
    const fechados = [];
    for (const a of anteriores) fechados.push({ abreEm: a.abreEm.getTime(), fechaEm: a.fechaEm!.getTime(), boloes: await m.boloes(a.chave, a.fechaEm!) });
    return amostrasEsgotar(fechados, passo);
  })();
  if (AMOSTRAS.size > 200) AMOSTRAS.clear();
  AMOSTRAS.set(chave, { em: Date.now(), v });
  v.catch(() => AMOSTRAS.delete(chave));
  return v;
}

export async function extrasBoloesMkp(fonte: FonteDadosRaioX, linhas: readonly LinhaParaExtras[]) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const porBolao = new Map<string, ExtraDoBolao>();
  const reguas: { concurso: ConcursoMercado; regua: ReguaFilas; fracao: number }[] = [];
  const aVenda = linhas.filter((l) => l.status === 'a_venda' && !l.estornado);
  if (!aVenda.length) return { porBolao, reguas };
  for (const c of await m.concursosAVenda(agora)) {
    const minhas = aVenda.filter((l) => l.modalidade === c.modalidade && l.concurso === c.concurso);
    if (!minhas.length || !c.fechaEm) continue;
    const fracao = Math.min(1, Math.max(0, (agora.getTime() - c.abreEm.getTime()) / (c.fechaEm.getTime() - c.abreEm.getTime())));
    const amostras = await amostrasDaModalidade(fonte, c, fracao).catch(() => []);
    for (const l of minhas) {
      porBolao.set(String(l.id), {
        visibilidade: visibilidadeDaPagina(l.colocacaoAtual?.uf.pagina),
        tempoNoAr: tempoNoAr(l.entradaEm, agora),
        chance: l.cotasTotal ? chanceDeEsgotar({ pctVendido: (l.cotasTotal - l.disponiveis) / l.cotasTotal, valorCota: l.valorCota }, amostras) : null,
      });
    }
    const resumo = resumoFilasMercado(await m.boloes(c.chave, agora), agora, { fechaEm: c.fechaEm, maiores: 0 });
    reguas.push({ concurso: c, fracao, regua: reguaFilas(resumo.porFila, minhas.map((l) => ({ id: String(l.id), pagina: l.colocacaoAtual?.brasil.pagina ?? null, fila: l.fila }))) });
  }
  return { porBolao, reguas };
}
