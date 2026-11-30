import { diaSP, dividirFranquia, otimizarFormato, somarDias, type ModalidadeSlug } from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import { fonteMercado } from './mercado';
import { minhaLoterica } from './minha';

type OpcoesSugestoes = { loja?: string | null; dia?: string | null; limite?: number | null; dias?: number; modalidade?: ModalidadeSlug | null; valorMaximo?: number | null };
type Loterica = Awaited<ReturnType<typeof minhaLoterica>>;

// o cálculo varre semanas de bolões do Brasil inteiro (segundos): o mesmo pedido da mesma loja em 10 min reaproveita
const CACHE = new Map<string, { em: number; v: ReturnType<typeof calcular> }>();
const VALIDADE_MS = 10 * 60_000;

/**
 * Sugestões para a lotérica do dono: divisão da franquia de um dia (amanhã por padrão) entre as
 * loterias e o otimizador de formato/cota/cotas, com base nas últimas `dias` semanas da UF.
 */
export async function sugestoesParaLoja(fonte: FonteDadosRaioX, o: OpcoesSugestoes = {}) {
  // a loja é resolvida antes (com contas, cada pessoa tem a sua): a chave do cache é a loja de verdade
  const loterica = await minhaLoterica(fonte, o.loja);
  const chave = JSON.stringify([fonte.tipo, loterica.codigoCaixa, loterica.uf, loterica.franquiaLimite ?? null, o.dia ?? null, o.limite ?? null, o.dias ?? null, o.modalidade ?? null, o.valorMaximo ?? null, diaSP(fonteMercado(fonte).agora())]);
  const atual = CACHE.get(chave);
  if (atual && Date.now() - atual.em < VALIDADE_MS) return atual.v;
  const v = calcular(fonte, loterica, o);
  if (CACHE.size > 100) CACHE.clear();
  CACHE.set(chave, { em: Date.now(), v });
  v.catch(() => CACHE.delete(chave));
  return v;
}

async function calcular(fonte: FonteDadosRaioX, loterica: Loterica, o: OpcoesSugestoes) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const hoje = diaSP(agora);
  const dia = o.dia && /^\d{4}-\d{2}-\d{2}$/.test(o.dia) ? o.dia : somarDias(hoje, 1);
  const dias = o.dias ?? 21;
  const desde = somarDias(hoje, -dias);
  const limite = o.limite ?? loterica.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const historico = await m.historico(new Date(agora.getTime() - (dias + 1) * 86_400_000), agora);
  const uf = loterica.uf || 'SP';
  const franquia = dividirFranquia(historico, { dia, uf, limite, desde });
  const modalidades = o.modalidade ? [o.modalidade] : franquia.linhas.map((l) => l.modalidade);
  const otimizador = modalidades.map((modalidade) => ({
    modalidade,
    opcoes: otimizarFormato(historico, { modalidade, uf, desde, limite: 8, ...(o.valorMaximo ? { valorMaximo: o.valorMaximo } : {}) }),
  }));
  return { loterica, dia, desde, dias, uf, franquia, otimizador };
}
