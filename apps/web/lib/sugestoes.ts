import { boloesProntos, diaSP, dividirFranquia, otimizarFormato, partesSP, somarDias, type ModalidadeSlug } from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import { fonteMercado } from './mercado';
import { boloesMkp, minhaLoterica } from './minha';

type OpcoesSugestoes = { loja?: string | null; dia?: string | null; limite?: number | null; dias?: number; modalidade?: ModalidadeSlug | null; valorMaximo?: number | null };
type Loterica = Awaited<ReturnType<typeof minhaLoterica>>;

// o cálculo varre semanas de bolões do Brasil inteiro (segundos): o mesmo pedido da mesma loja em 10 min reaproveita
type FranquiaHoje = { dia: string; limite: number; usado: number; livre: number; aberta: boolean };
type Sugestoes = Awaited<ReturnType<typeof calcular>> & { hoje: FranquiaHoje; ehHoje: boolean };
const CACHE = new Map<string, { em: number; v: Promise<Sugestoes> }>();
const VALIDADE_MS = 10 * 60_000;

/**
 * Sugestões para a lotérica do dono: divisão da franquia de um dia entre as loterias, o otimizador de
 * formato/cota/cotas e 3 bolões prontos por loteria (barato, médio, alto), com base nas últimas `dias`
 * semanas da UF. Sem `dia`: HOJE enquanto a janela da franquia está aberta (até 23:00 de SP) e ainda há
 * franquia livre (o limite vira o que está livre agora); senão amanhã.
 */
export async function sugestoesParaLoja(fonte: FonteDadosRaioX, o: OpcoesSugestoes = {}): Promise<Sugestoes> {
  // a loja é resolvida antes (com contas, cada pessoa tem a sua): a chave do cache é a loja de verdade
  const loterica = await minhaLoterica(fonte, o.loja);
  const agora = fonteMercado(fonte).agora();
  const hojeSP = diaSP(agora);
  const f = (await boloesMkp(fonte, { dias: 1, loja: loterica.codigoCaixa }).catch(() => null))?.franquia;
  const limiteLoja = loterica.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const hoje: FranquiaHoje = { dia: hojeSP, limite: f?.limite ?? limiteLoja, usado: f?.usado ?? 0, livre: f?.disponivel ?? limiteLoja, aberta: partesSP(agora).hora < 23 };
  const dia = o.dia && /^\d{4}-\d{2}-\d{2}$/.test(o.dia) ? o.dia : hoje.aberta && hoje.livre > 0 ? hojeSP : somarDias(hojeSP, 1);
  const ehHoje = dia === hojeSP;
  const limite = o.limite ?? (ehHoje ? hoje.livre : limiteLoja);
  const chave = JSON.stringify([fonte.tipo, loterica.codigoCaixa, loterica.uf, dia, limite, o.dias ?? null, o.modalidade ?? null, o.valorMaximo ?? null, hojeSP]);
  const atual = CACHE.get(chave);
  if (atual && Date.now() - atual.em < VALIDADE_MS) return atual.v;
  const v: Promise<Sugestoes> = calcular(fonte, loterica, { ...o, dia, limite }).then((r) => ({ ...r, hoje, ehHoje }));
  if (CACHE.size > 100) CACHE.clear();
  CACHE.set(chave, { em: Date.now(), v });
  v.catch(() => CACHE.delete(chave));
  return v;
}

async function calcular(fonte: FonteDadosRaioX, loterica: Loterica, o: OpcoesSugestoes & { dia: string; limite: number }) {
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const hoje = diaSP(agora);
  const dias = o.dias ?? 21;
  const desde = somarDias(hoje, -dias);
  const historico = await m.historico(new Date(agora.getTime() - (dias + 1) * 86_400_000), agora);
  const uf = loterica.uf || 'SP';
  const franquia = dividirFranquia(historico, { dia: o.dia, uf, limite: o.limite, desde });
  const modalidades = o.modalidade ? [o.modalidade] : franquia.linhas.map((l) => l.modalidade);
  const teto = Math.min(o.limite, o.valorMaximo ?? Number.POSITIVE_INFINITY);
  const otimizador = modalidades.map((modalidade) => {
    const todas = otimizarFormato(historico, { modalidade, uf, desde, limite: 80, ...(o.valorMaximo ? { valorMaximo: o.valorMaximo } : {}) });
    return { modalidade, opcoes: todas.slice(0, 8), prontos: boloesProntos(todas, { valorMaximo: teto }) };
  });
  return { loterica, dia: o.dia, desde, dias, uf, franquia, otimizador };
}
