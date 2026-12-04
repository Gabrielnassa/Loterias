import { diasAteAVirada, diaSP, disponiveisEm, franquiaDisponivel, franquiaUsada, normalizarCodigoLoterica, proximaAbertura, proximaVirada, quandoEhAVirada, resumoDaLojaNaVitrine, sorteiosDoDia, sorteiosNumerados, type ModalidadeSlug } from '@radar/core';
import { referenciasConcursos } from './calendario';
import type { FonteDadosRaioX, MinhaLotericaRef } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';
import { fonteMercado, monitoramento } from './mercado';
import { boloesMkp, MinhaIndisponivel } from './minha';
import { metricasDoSiteNoPeriodo, sitesConhecidos, type ConfigSite } from './site';

/**
 * Dados do Início: a sua lotérica agora (bolões nos concursos ainda à venda, por loteria, e a franquia de hoje), o
 * mercado agora, os sorteios do dia (com o número do concurso), a próxima abertura, o checklist do site e o próximo
 * concurso especial. Com o banco vem dos Bolões MKP (internet + balcão); sem banco (simulação), da vitrine:
 * estimativa sem o balcão.
 */
export interface LinhaLojaHoje {
  modalidade: ModalidadeSlug;
  concurso: number;
  boloes: number;
  aVenda: number;
  cotasVendidas: number;
  cotasTotal: number;
  recebido: number;
  lucro: number;
  sorteioEm: Date | null;
}

export interface LojaHoje {
  loterica: MinhaLotericaRef;
  origem: 'banco' | 'vitrine';
  /** Bolões à venda agora (cotas disponíveis). */
  aVenda: number;
  cotasVendidas: number;
  cotasTotal: number;
  recebido: number;
  lucro: number;
  /** Bolões inseridos hoje (São Paulo). */
  inseridosHoje: number;
  /** À venda com 80% ou mais das cotas vendidas: bom momento para divulgar. */
  quaseEsgotados: number;
  franquia: { limite: number; usado: number; disponivel: number };
  porModalidade: LinhaLojaHoje[];
}

/** Parte vendida a partir da qual o bolão à venda conta como "quase esgotado". */
export const QUASE_ESGOTADO = 0.8;

function somar(loterica: MinhaLotericaRef, origem: LojaHoje['origem'], linhas: LinhaLojaHoje[], extra: Pick<LojaHoje, 'inseridosHoje' | 'quaseEsgotados' | 'franquia'>): LojaHoje {
  linhas.sort((a, b) => (a.sorteioEm?.getTime() ?? Infinity) - (b.sorteioEm?.getTime() ?? Infinity) || b.recebido - a.recebido);
  const soma = (f: 'aVenda' | 'cotasVendidas' | 'cotasTotal' | 'recebido' | 'lucro') => linhas.reduce((s, l) => s + l[f], 0);
  return { loterica, origem, aVenda: soma('aVenda'), cotasVendidas: soma('cotasVendidas'), cotasTotal: soma('cotasTotal'), recebido: soma('recebido'), lucro: soma('lucro'), ...extra, porModalidade: linhas };
}

/** Os bolões da loja nos concursos que ainda estão à venda (inclui os esgotados desses concursos). */
async function lojaAgora(fonte: FonteDadosRaioX, loja: MinhaLotericaRef): Promise<LojaHoje | null> {
  try {
    // 60 dias: a Mega da Virada fica semanas à venda
    const d = await boloesMkp(fonte, { dias: 60, loja: loja.codigoCaixa });
    const agora = fonte.agora().getTime();
    const hoje = diaSP(fonte.agora());
    const vivos = d.linhas.filter((l) => !l.estornado);
    const abertos = vivos.filter((l) => l.status === 'a_venda' || (l.fechaEm !== null && l.fechaEm.getTime() > agora));
    const grupos = new Map<string, LinhaLojaHoje>();
    let quase = 0;
    for (const l of abertos) {
      const k = `${l.modalidade}:${l.concurso}`;
      const g = grupos.get(k) ?? { modalidade: l.modalidade as ModalidadeSlug, concurso: l.concurso, boloes: 0, aVenda: 0, cotasVendidas: 0, cotasTotal: 0, recebido: 0, lucro: 0, sorteioEm: l.sorteioEm };
      const vendidas = l.vendidasInternet + l.vendidasBalcao;
      g.boloes++;
      if (l.status === 'a_venda') {
        g.aVenda++;
        if (l.cotasTotal > 0 && vendidas / l.cotasTotal >= QUASE_ESGOTADO) quase++;
      }
      g.cotasVendidas += vendidas;
      g.cotasTotal += l.cotasTotal;
      g.recebido += l.recebido;
      g.lucro += l.lucro;
      grupos.set(k, g);
    }
    const inseridosHoje = vivos.filter((l) => diaSP(l.entradaEm) === hoje).length;
    return somar(d.loterica, d.pelaVitrine ? 'vitrine' : 'banco', [...grupos.values()], { inseridosHoje, quaseEsgotados: quase, franquia: { limite: d.franquia.limite, usado: d.franquia.usado, disponivel: d.franquia.disponivel } });
  } catch (e) {
    if (!(e instanceof MinhaIndisponivel)) throw e;
  }
  // sem a loja liberada nos Bolões MKP: a vitrine dos concursos à venda
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const t = agora.getTime();
  const hoje = diaSP(agora);
  const linhas: LinhaLojaHoje[] = [];
  const doDia: { inseridoEm: Date; cotasTotal: number; valorCotaBase: number }[] = [];
  let quase = 0;
  for (const c of await m.concursosAVenda(agora)) {
    const boloes = (await m.boloes(c.chave, agora)).filter((b) => b.loterica.codigoCaixa === loja.codigoCaixa && b.entrouEm <= t);
    for (const b of boloes) {
      if (diaSP(new Date(b.entrouEm)) === hoje) doDia.push({ inseridoEm: new Date(b.entrouEm), cotasTotal: b.cotasTotal, valorCotaBase: b.valorCotaBase });
      const disp = disponiveisEm(b, t);
      if (disp !== null && disp > 0 && b.cotasTotal > 0 && (b.cotasTotal - disp) / b.cotasTotal >= QUASE_ESGOTADO) quase++;
    }
    for (const l of resumoDaLojaNaVitrine(boloes, loja.codigoCaixa, t).porModalidade)
      linhas.push({ modalidade: l.modalidade, concurso: l.concurso, boloes: l.boloes, aVenda: l.aVenda, cotasVendidas: l.cotasVendidas, cotasTotal: l.cotasTotal, recebido: l.recebidoInternet, lucro: l.lucro, sorteioEm: c.sorteioEm });
  }
  const limite = loja.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const usado = franquiaUsada(doDia.map((b) => ({ ...b, estornado: false })), hoje);
  return somar(loja, 'vitrine', linhas, { inseridosHoje: doDia.length, quaseEsgotados: quase, franquia: { limite, usado, disponivel: franquiaDisponivel(limite, usado) } });
}

/** O que falta no site público da loja (para o checklist do Início). */
export function checklistDoSite(site: ConfigSite | null) {
  const itens: [string, boolean][] = [
    ['WhatsApp para pedidos', !!site?.whatsapp],
    ['Instagram', !!site?.instagram],
    ['Endereço', !!site?.endereco],
    ['Horário de funcionamento', !!site?.horario],
    ['Texto "sobre a lotérica"', !!site?.sobre],
  ];
  return { site, itens, feitos: itens.filter(([, ok]) => ok).length };
}

/** Próximo concurso especial (a Mega da Virada, pelo cronograma: a de 2026 é em 01/01 às 11h). Só nos últimos 60 dias. */
export function proximoEspecial(agora: Date): { nome: string; dia: string; dias: number; href: string; sorteioEm: Date; apostasAte: Date; quando: string } | null {
  const v = proximaVirada(agora);
  const dias = diasAteAVirada(v, diaSP(agora));
  if (dias < 0 || dias > 60) return null;
  return { nome: 'Mega da Virada', dia: diaSP(v.sorteioEm), dias, href: '/mega-da-virada', sorteioEm: v.sorteioEm, apostasAte: v.apostasAte, quando: quandoEhAVirada(v) };
}

export interface ProximoPremio {
  modalidade: ModalidadeSlug;
  concurso: number;
  /** YYYY-MM-DD do próximo sorteio, como a CAIXA informou no resultado. */
  dia: string | null;
  valor: number;
  acumulou: boolean;
}

/**
 * Próximos prêmios estimados: o último resultado de cada loteria traz o valor estimado e a data do próximo
 * concurso e se acumulou (só com banco; sem banco não há o que mostrar e nada é inventado).
 */
export async function proximosPremios(fonte: FonteDadosRaioX): Promise<ProximoPremio[]> {
  if (fonte.tipo !== 'postgres') return [];
  const sql = (fonte as FontePostgresRaioX).sql;
  const rs = await sql<{ slug: ModalidadeSlug; numero: number; data: string | null; valor: string | null; acumulado: boolean }[]>`
    select distinct on (m.slug) m.slug, c.numero, r.bruto ->> 'dataProximoConcurso' as data, r.bruto ->> 'valorEstimadoProximoConcurso' as valor, r.acumulado
    from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
    order by m.slug, r.data_apuracao desc, c.numero desc`.catch(() => []);
  return rs
    .map((r) => {
      const d = r.data && /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(r.data);
      return { modalidade: r.slug, concurso: r.numero + 1, dia: d ? `${d[3]}-${d[2]}-${d[1]}` : null, valor: Number(r.valor) || 0, acumulou: r.acumulado === true };
    })
    .filter((x) => x.valor > 0)
    .sort((a, b) => b.valor - a.valor);
}

export async function painelInicio(fonte: FonteDadosRaioX, codigoLoja?: string | null) {
  const agora = fonte.agora();
  // a loja escolhida no menu (?loja=) quando é uma das lojas da conta; senão, a 1ª
  const escolhida = codigoLoja ? normalizarCodigoLoterica(codigoLoja) : null;
  const loja = (escolhida ? (await fonte.minhasLotericas()).find((l) => l.codigoCaixa === escolhida) : undefined) ?? (await fonte.minhaLoterica());
  const [hoje, mercado, sites] = await Promise.all([
    loja ? lojaAgora(fonte, loja).catch(() => null) : Promise.resolve(null),
    monitoramento(fonte).catch(() => null),
    loja ? sitesConhecidos(fonte).catch(() => []) : Promise.resolve([] as ConfigSite[]),
  ]);
  const site = loja ? (sites.find((s) => s.loterica.codigoCaixa === loja.codigoCaixa) ?? null) : null;
  const [premios, metricas, refs] = await Promise.all([
    proximosPremios(fonte).catch(() => [] as ProximoPremio[]),
    site ? metricasDoSiteNoPeriodo(fonte, site, 7).catch(() => null) : Promise.resolve(null),
    referenciasConcursos(fonte).catch(() => undefined),
  ]);
  return {
    premios,
    metricasSite: metricas ? { visitas: metricas.visitas, pessoas: metricas.pessoas, whatsapp: metricas.whatsapp, caixa: metricas.caixa } : null,
    agora,
    loja,
    hoje,
    mercado: mercado ? mercado.cartoes.filter((c) => !c.encerrado).sort((a, b) => b.retrato.valor - a.retrato.valor) : [],
    sorteios: sorteiosDoDia(diaSP(agora)),
    sorteiosNumerados: sorteiosNumerados(diaSP(agora), refs),
    abertura: proximaAbertura(agora),
    site: loja ? checklistDoSite(site) : null,
    especial: proximoEspecial(agora),
  };
}
