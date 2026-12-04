import { diasAteAVirada, diaSP, franquiaDisponivel, franquiaUsada, proximaAbertura, proximaVirada, quandoEhAVirada, resumoDaLojaNaVitrine, sorteiosDoDia, type ModalidadeSlug } from '@radar/core';
import type { FonteDadosRaioX, MinhaLotericaRef } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';
import { fonteMercado, monitoramento } from './mercado';
import { boloesMkp, MinhaIndisponivel } from './minha';
import { metricasDoSiteNoPeriodo, sitesConhecidos, type ConfigSite } from './site';

/**
 * Dados do Início: a sua lotérica hoje (KPIs, bolões por loteria, franquia), o mercado agora, os sorteios do
 * dia, a próxima abertura, o checklist do site e o próximo concurso especial.
 * "Hoje" = bolões inseridos hoje (São Paulo). Com o banco, vem dos Bolões MKP (internet + balcão); sem banco
 * (simulação), da vitrine: estimativa sem o balcão.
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
}

export interface LojaHoje {
  loterica: MinhaLotericaRef;
  origem: 'banco' | 'vitrine';
  aVenda: number;
  cotasVendidas: number;
  cotasTotal: number;
  recebido: number;
  lucro: number;
  franquia: { limite: number; usado: number; disponivel: number };
  porModalidade: LinhaLojaHoje[];
}

async function lojaHoje(fonte: FonteDadosRaioX, loja: MinhaLotericaRef): Promise<LojaHoje | null> {
  try {
    const d = await boloesMkp(fonte, { dias: 1, loja: loja.codigoCaixa });
    const vivos = d.linhas.filter((l) => !l.estornado);
    const grupos = new Map<string, LinhaLojaHoje>();
    for (const l of vivos) {
      const k = `${l.modalidade}:${l.concurso}`;
      const g = grupos.get(k) ?? { modalidade: l.modalidade as ModalidadeSlug, concurso: l.concurso, boloes: 0, aVenda: 0, cotasVendidas: 0, cotasTotal: 0, recebido: 0, lucro: 0 };
      g.boloes++;
      if (l.status === 'a_venda') g.aVenda++;
      g.cotasVendidas += l.vendidasInternet + l.vendidasBalcao;
      g.cotasTotal += l.cotasTotal;
      g.recebido += l.recebido;
      g.lucro += l.lucro;
      grupos.set(k, g);
    }
    const porModalidade = [...grupos.values()].sort((a, b) => b.recebido - a.recebido);
    const soma = (f: keyof LinhaLojaHoje) => porModalidade.reduce((s, l) => s + (l[f] as number), 0);
    return {
      loterica: d.loterica,
      origem: 'banco',
      aVenda: soma('aVenda'),
      cotasVendidas: soma('cotasVendidas'),
      cotasTotal: soma('cotasTotal'),
      recebido: soma('recebido'),
      lucro: soma('lucro'),
      franquia: { limite: d.franquia.limite, usado: d.franquia.usado, disponivel: d.franquia.disponivel },
      porModalidade,
    };
  } catch (e) {
    if (!(e instanceof MinhaIndisponivel)) throw e;
  }
  // sem banco: a vitrine (simulada) dos concursos à venda
  const m = fonteMercado(fonte);
  const agora = m.agora();
  const hoje = diaSP(agora);
  const concursos = await m.concursosAVenda(agora);
  const linhas: LinhaLojaHoje[] = [];
  const doDia: { inseridoEm: Date; cotasTotal: number; valorCotaBase: number }[] = [];
  for (const c of concursos) {
    const boloes = (await m.boloes(c.chave, agora)).filter((b) => b.loterica.codigoCaixa === loja.codigoCaixa && diaSP(new Date(b.entrouEm)) === hoje);
    for (const b of boloes) doDia.push({ inseridoEm: new Date(b.entrouEm), cotasTotal: b.cotasTotal, valorCotaBase: b.valorCotaBase });
    for (const l of resumoDaLojaNaVitrine(boloes, loja.codigoCaixa, agora.getTime()).porModalidade)
      linhas.push({ modalidade: l.modalidade, concurso: l.concurso, boloes: l.boloes, aVenda: l.aVenda, cotasVendidas: l.cotasVendidas, cotasTotal: l.cotasTotal, recebido: l.recebidoInternet, lucro: l.lucro });
  }
  const limite = loja.franquiaLimite ?? Number(process.env.RADAR_FRANQUIA_LIMITE ?? 8000);
  const usado = franquiaUsada(doDia.map((b) => ({ ...b, estornado: false })), hoje);
  linhas.sort((a, b) => b.recebido - a.recebido);
  const soma = (f: keyof LinhaLojaHoje) => linhas.reduce((s, l) => s + (l[f] as number), 0);
  return {
    loterica: loja,
    origem: 'vitrine',
    aVenda: soma('aVenda'),
    cotasVendidas: soma('cotasVendidas'),
    cotasTotal: soma('cotasTotal'),
    recebido: soma('recebido'),
    lucro: soma('lucro'),
    franquia: { limite, usado, disponivel: franquiaDisponivel(limite, usado) },
    porModalidade: linhas,
  };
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

export async function painelInicio(fonte: FonteDadosRaioX) {
  const agora = fonte.agora();
  const loja = await fonte.minhaLoterica();
  const [hoje, mercado, sites] = await Promise.all([
    loja ? lojaHoje(fonte, loja).catch(() => null) : Promise.resolve(null),
    monitoramento(fonte).catch(() => null),
    loja ? sitesConhecidos(fonte).catch(() => []) : Promise.resolve([] as ConfigSite[]),
  ]);
  const site = loja ? (sites.find((s) => s.loterica.codigoCaixa === loja.codigoCaixa) ?? null) : null;
  const [premios, metricas] = await Promise.all([proximosPremios(fonte).catch(() => [] as ProximoPremio[]), site ? metricasDoSiteNoPeriodo(fonte, site, 7).catch(() => null) : Promise.resolve(null)]);
  return {
    premios,
    metricasSite: metricas ? { visitas: metricas.visitas, pessoas: metricas.pessoas, whatsapp: metricas.whatsapp, caixa: metricas.caixa } : null,
    agora,
    loja,
    hoje,
    mercado: mercado ? mercado.cartoes.filter((c) => !c.encerrado).sort((a, b) => b.retrato.valor - a.retrato.valor) : [],
    sorteios: sorteiosDoDia(diaSP(agora)),
    abertura: proximaAbertura(agora),
    site: loja ? checklistDoSite(site) : null,
    especial: proximoEspecial(agora),
  };
}
