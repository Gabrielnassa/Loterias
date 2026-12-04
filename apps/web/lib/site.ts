import {
  chanceDoBolao,
  conferivelNoSite,
  criarAleatorio,
  diaSP,
  disponiveisEm,
  formatarCodigoBolao,
  linkCaixaLoterica,
  metricasDoSite,
  normalizarCodigoLoterica,
  normalizarCnpj,
  normalizarDominio,
  normalizarPixelMeta,
  normalizarTagGoogle,
  normalizarWhatsapp,
  slugDoNome,
  slugValido,
  somarDias,
  valorCotaComTarifa,
  type BolaoDoSite,
  type ChanceBolao,
  type EventoSite,
  type LotericaRef,
  type ModalidadeSlug,
  type TipoEventoSite,
  ehFormaVenda,
  ehFundoSite,
  ehModoPremiados,
  type FundoSite,
  type ModoPremiados,
  normalizarAviso,
  normalizarFaixaHorario,
  normalizarOrigem,
  type FormaVenda,
  type HorariosLoja,
  ehPrazoSaiuAqui,
  ganhadoresDaLoterica,
  lerGanhadoresOficiais,
  premiosSaiuAqui,
  descreverFaixas,
  galeriaDePremios,
  type PremioGaleria,
  type PremioSaiuAqui,
  exigeAprovacao,
} from '@radar/core';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';
import { NOME_MODALIDADE } from './formato';
import { fonteMercado } from './mercado';
import { conferenciaMkp } from './minha';

/**
 * Site público da lotérica (/{slug}). Configuração, em ordem de prioridade: tabela `sites` (banco),
 * variável RADAR_SITES (JSON) e, para as lotéricas do dono, um padrão com o slug do nome.
 * Métricas: tabela `site_eventos` (ou memória, na simulação); sem dado pessoal.
 */
export type TemaSite = 'classico' | 'noite' | 'sorte';
export const TEMAS: TemaSite[] = ['classico', 'noite', 'sorte'];

export interface ConfigSite {
  slug: string;
  loterica: LotericaRef;
  whatsapp: string | null;
  instagram: string | null;
  endereco: string | null;
  horario: string | null;
  sobre: string | null;
  tema: TemaSite;
  linkCaixa: string;
  /** Pixel da Meta e tag do Google: só carregam depois do consentimento do visitante. */
  pixelMeta?: string | null;
  tagGoogle?: string | null;
  /** Domínio próprio (ex.: bolao.minhaloterica.com.br). */
  dominio?: string | null;
  /** Rodapé legal (permissionária CAIXA). */
  razaoSocial?: string | null;
  cnpj?: string | null;
  /** Mostra os bolões premiados da loja no site. */
  mostrarPremios?: boolean;
  /** Botões de venda: WhatsApp, CAIXA ou os dois. */
  formaVenda: FormaVenda;
  /** Aviso em destaque no topo (uma linha). */
  aviso: string | null;
  /** Horário estruturado (o campo `horario` livre continua valendo quando este está vazio). */
  horarios: HorariosLoja;
  /** Site no ar (false = página "em pausa", fora da busca). */
  publicado: boolean;
  /** Mostra os bolões do Marketplace no site (false = esconde todos). */
  mostrarBoloes: boolean;
  /** Bolões escondidos um a um (ids). */
  boloesOcultos: string[];
  /** Quando a logo foi enviada (null = sem logo). Serve também para renovar o cache da imagem. */
  logoEm: Date | null;
  /** Destaque "Saiu aqui!": prêmios dos últimos N dias (0 = desligado). */
  saiuAquiDias: number;
  /** Visitantes podem pedir aviso de bolão novo (Web Push anônimo). */
  avisosVisitantes: boolean;
  /** Quais premiados destacar. */
  premiadosModo: ModoPremiados;
  /** Fundo do topo (liso ou animado). */
  fundo: FundoSite;
  /** Quando a foto da fachada foi enviada (null = sem foto). */
  fachadaEm: Date | null;
  origem: 'banco' | 'configuracao' | 'padrao';
  siteId: number | null;
}

export interface BolaoPublico extends BolaoDoSite {
  formato: string;
  nomeModalidade: string;
  /** Valor que o cliente paga por cota (com tarifa). */
  valorCota: number;
  jogosNumeros: number[][] | null;
  /** Números de demonstração (simulação), não são os jogos reais. */
  jogosDemonstracao: boolean;
  chance: ChanceBolao;
  /** Data do sorteio e prêmio estimado do concurso, quando conhecidos. */
  sorteioEm?: Date | null;
  premioEstimado?: number | null;
}

interface SiteEnv {
  codigo: string;
  slug?: string;
  pixelMeta?: string;
  tagGoogle?: string;
  dominio?: string;
  razaoSocial?: string;
  cnpj?: string;
  mostrarPremios?: boolean;
  whatsapp?: string;
  instagram?: string;
  endereco?: string;
  horario?: string;
  sobre?: string;
  tema?: string;
  linkCaixa?: string;
  formaVenda?: string;
  aviso?: string;
  horarioSegSex?: string;
  horarioSabado?: string;
  horarioDomingo?: string;
}

function lerSitesEnv(): SiteEnv[] {
  try {
    const v = JSON.parse(process.env.RADAR_SITES ?? '[]') as unknown;
    return Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object' && 'codigo' in x) as SiteEnv[]) : [];
  } catch {
    return [];
  }
}

const tema = (t: string | null | undefined): TemaSite => (t === 'noite' || t === 'sorte' ? t : 'classico');

/** Opções do site quando nada foi configurado. */
export const OPCOES_PADRAO = { formaVenda: 'ambos' as FormaVenda, aviso: null, horarios: { segSex: null, sabado: null, domingo: null }, publicado: true, mostrarBoloes: true, boloesOcultos: [] as string[], logoEm: null, saiuAquiDias: 30, avisosVisitantes: true, premiadosModo: 'auto' as ModoPremiados, fundo: 'liso' as FundoSite, fachadaEm: null };

const faixaOuNada = (v: string | null | undefined) => {
  try {
    return normalizarFaixaHorario(v);
  } catch {
    return null;
  }
};
const sql = (fonte: FonteDadosRaioX) => (fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null);

/** Todos os sites conhecidos (banco + RADAR_SITES + padrão das lotéricas do dono). */
export async function sitesConhecidos(fonte: FonteDadosRaioX): Promise<ConfigSite[]> {
  const out = new Map<string, ConfigSite>();
  const porCodigo = new Map<string, ConfigSite>();
  const s = sql(fonte);
  if (s) {
    const rs = await s<{ id: string; slug: string; whatsapp: string | null; instagram: string | null; endereco: string | null; horario: string | null; sobre: string | null; tema: string; link_caixa: string | null; pixel_meta: string | null; tag_google: string | null; dominio: string | null; razao_social: string | null; cnpj: string | null; mostrar_premios: boolean; forma_venda: string; aviso: string | null; horario_seg_sex: string | null; horario_sabado: string | null; horario_domingo: string | null; publicado: boolean; mostrar_boloes: boolean; boloes_ocultos: string[]; logo_em: Date | string | null; saiu_aqui_dias: number; avisos_visitantes: boolean; premiados_modo: string; fundo: string; fachada_em: Date | string | null; codigo_caixa: string; nome: string; cidade: string; uf: string; bairro: string | null }[]>`
      select s.id::text, s.slug, s.whatsapp, s.instagram, s.endereco, s.horario, s.sobre, s.tema, s.link_caixa, s.pixel_meta, s.tag_google, s.dominio, s.razao_social, s.cnpj, s.mostrar_premios,
        s.forma_venda, s.aviso, s.horario_seg_sex, s.horario_sabado, s.horario_domingo, s.publicado, s.mostrar_boloes, s.boloes_ocultos, case when s.logo is null then null else s.logo_em end as logo_em, s.saiu_aqui_dias, s.avisos_visitantes, s.premiados_modo, s.fundo, case when s.fachada is null then null else s.fachada_em end as fachada_em,
        l.codigo_caixa, l.nome, l.cidade, l.uf, l.bairro
      from sites s join lotericas l on l.id = s.loterica_id where s.ativo
        ${exigeAprovacao(process.env.RADAR_ADMINS) ? s`and exists (select 1 from conta_lojas cl where cl.loterica_codigo = l.codigo_caixa and cl.verificada_em is not null)` : s``}`;
    for (const r of rs) {
      const loterica: LotericaRef = { codigoCaixa: r.codigo_caixa, nome: r.nome, cidade: r.cidade, uf: r.uf, ...(r.bairro ? { bairro: r.bairro } : {}) };
      const c: ConfigSite = {
        slug: r.slug, loterica, whatsapp: r.whatsapp, instagram: r.instagram, endereco: r.endereco, horario: r.horario, sobre: r.sobre, tema: tema(r.tema), linkCaixa: linkCaixaLoterica(r.codigo_caixa, r.link_caixa), pixelMeta: r.pixel_meta, tagGoogle: r.tag_google, dominio: r.dominio, razaoSocial: r.razao_social, cnpj: r.cnpj, mostrarPremios: r.mostrar_premios,
        formaVenda: ehFormaVenda(r.forma_venda) ? r.forma_venda : 'ambos', aviso: r.aviso, horarios: { segSex: r.horario_seg_sex, sabado: r.horario_sabado, domingo: r.horario_domingo }, publicado: r.publicado, mostrarBoloes: r.mostrar_boloes, boloesOcultos: r.boloes_ocultos ?? [], logoEm: r.logo_em ? new Date(r.logo_em) : null, saiuAquiDias: Number(r.saiu_aqui_dias), avisosVisitantes: r.avisos_visitantes, premiadosModo: ehModoPremiados(r.premiados_modo) ? r.premiados_modo : 'auto', fundo: ehFundoSite(r.fundo) ? r.fundo : 'liso', fachadaEm: r.fachada_em ? new Date(r.fachada_em) : null,
        origem: 'banco', siteId: Number(r.id),
      };
      out.set(c.slug, c);
      porCodigo.set(r.codigo_caixa, c);
    }
  }
  const minhas = await fonte.minhasLotericas().catch(() => []);
  const ref = async (codigo: string) => minhas.find((m) => m.codigoCaixa === codigo) ?? (await fonte.loterica(codigo));
  for (const e of lerSitesEnv()) {
    const codigo = normalizarCodigoLoterica(e.codigo) ?? e.codigo;
    if (porCodigo.has(codigo)) continue;
    const l = await ref(codigo);
    if (!l) continue;
    const slug = e.slug && slugValido(e.slug) ? e.slug : slugDoNome(l.nome);
    const c: ConfigSite = { slug, loterica: l, whatsapp: normalizarWhatsapp(e.whatsapp), instagram: e.instagram?.replace(/^@/, '') ?? null, endereco: e.endereco ?? null, horario: e.horario ?? null, sobre: e.sobre ?? null, tema: tema(e.tema), linkCaixa: linkCaixaLoterica(codigo, e.linkCaixa), pixelMeta: e.pixelMeta ?? null, tagGoogle: e.tagGoogle ?? null, dominio: e.dominio ?? null, razaoSocial: e.razaoSocial ?? null, cnpj: e.cnpj ?? null, mostrarPremios: e.mostrarPremios ?? true, ...OPCOES_PADRAO, formaVenda: ehFormaVenda(e.formaVenda) ? e.formaVenda : 'ambos', aviso: (() => { try { return normalizarAviso(e.aviso); } catch { return null; } })(), horarios: { segSex: faixaOuNada(e.horarioSegSex), sabado: faixaOuNada(e.horarioSabado), domingo: faixaOuNada(e.horarioDomingo) }, origem: 'configuracao', siteId: null };
    out.set(slug, c);
    porCodigo.set(codigo, c);
  }
  for (const l of minhas) {
    if (porCodigo.has(l.codigoCaixa)) continue;
    const slug = slugDoNome(l.nome);
    if (!slugValido(slug) || out.has(slug)) continue;
    out.set(slug, { slug, loterica: l, whatsapp: null, instagram: null, endereco: null, horario: null, sobre: null, tema: 'classico', linkCaixa: linkCaixaLoterica(l.codigoCaixa), ...OPCOES_PADRAO, origem: 'padrao', siteId: null });
  }
  return [...out.values()];
}

export async function siteDoSlug(fonte: FonteDadosRaioX, slug: string): Promise<ConfigSite | null> {
  if (!slugValido(slug)) return null;
  return (await sitesConhecidos(fonte)).find((s) => s.slug === slug) ?? null;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const UNIVERSO: Partial<Record<ModalidadeSlug, number>> = { 'mega-sena': 60, lotofacil: 25, quina: 80, 'dupla-sena': 50, 'dia-de-sorte': 31, 'mais-milionaria': 50 };

/** Jogos de DEMONSTRAÇÃO (simulação): determinísticos pelo id do bolão. */
function jogosDeDemonstracao(id: string, modalidade: ModalidadeSlug, jogos: number, dezenas: number): number[][] | null {
  const n = UNIVERSO[modalidade];
  if (!n || dezenas > n) return null;
  const r = criarAleatorio(hash(id));
  return Array.from({ length: jogos }, () => {
    const s = new Set<number>();
    while (s.size < dezenas) s.add(r.inteiro(1, n));
    return [...s].sort((a, b) => a - b);
  });
}

function publico(b: BolaoDoSite, jogos: number[][] | null, demo: boolean): BolaoPublico {
  return {
    ...b,
    formato: formatarCodigoBolao({ jogos: b.jogos, dezenas: b.dezenas, cotas: b.cotasTotal }),
    nomeModalidade: NOME_MODALIDADE[b.modalidade] ?? b.modalidade,
    valorCota: valorCotaComTarifa(b.valorCotaBase),
    jogosNumeros: jogos,
    jogosDemonstracao: demo && jogos !== null,
    chance: chanceDoBolao(b.modalidade, b.jogos, b.dezenas),
  };
}

/** Bolões à venda agora da lotérica do site. */
export async function boloesDoSite(fonte: FonteDadosRaioX, site: ConfigSite): Promise<BolaoPublico[]> {
  const s = sql(fonte);
  const agora = fonte.agora();
  if (s) {
    const rs = await s<{ id: string; slug: string; numero: number; jogos: number; dezenas: number; cotas_total: number; cotas_disponiveis: number; valor_cota: string; fecha_em: Date | string | null; sorteio_em: Date | string | null; premio_estimado: string | null }[]>`
      select b.id::text, m.slug, c.numero, b.jogos, b.dezenas, b.cotas_total, b.cotas_disponiveis, b.valor_cota, c.fecha_em, c.sorteio_em, c.premio_estimado
      from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id join modalidades m on m.id = c.modalidade_id
      where l.codigo_caixa = ${site.loterica.codigoCaixa} and b.status = 'a_venda' and not b.estornado and b.cotas_disponiveis > 0
        and (c.fecha_em is null or c.fecha_em > ${agora.toISOString()}::timestamptz)
      order by c.fecha_em nulls last, b.first_seen_at`;
    const jogos = rs.length ? await s<{ bolao_id: string; numeros: number[] }[]>`select bolao_id::text, numeros from bolao_jogos where bolao_id = any(${rs.map((r) => r.id)}::bigint[]) order by bolao_id, ordem` : [];
    const porBolao = new Map<string, number[][]>();
    for (const j of jogos) porBolao.set(j.bolao_id, [...(porBolao.get(j.bolao_id) ?? []), j.numeros]);
    return rs.map((r) => ({
      ...publico(
        { id: r.id, modalidade: r.slug as ModalidadeSlug, concurso: r.numero, jogos: r.jogos, dezenas: r.dezenas, cotasTotal: r.cotas_total, disponiveis: r.cotas_disponiveis, valorCotaBase: Number(r.valor_cota), fechaEm: r.fecha_em === null ? null : new Date(r.fecha_em) },
        porBolao.get(r.id) ?? null,
        false,
      ),
      sorteioEm: r.sorteio_em === null ? null : new Date(r.sorteio_em),
      premioEstimado: r.premio_estimado === null ? null : Number(r.premio_estimado),
    }));
  }
  const m = fonteMercado(fonte);
  const out: BolaoPublico[] = [];
  for (const c of await m.concursosAVenda(agora)) {
    if (c.fechaEm && c.fechaEm.getTime() <= agora.getTime()) continue;
    for (const b of await m.boloes(c.chave, agora)) {
      if (b.loterica.codigoCaixa !== site.loterica.codigoCaixa) continue;
      const d = disponiveisEm(b, agora.getTime()) ?? 0;
      if (d <= 0) continue;
      const base: BolaoDoSite = { id: b.id, modalidade: b.modalidade, concurso: b.concurso, jogos: b.jogos, dezenas: b.dezenas, cotasTotal: b.cotasTotal, disponiveis: d, valorCotaBase: b.valorCotaBase, fechaEm: c.fechaEm };
      out.push({ ...publico(base, jogosDeDemonstracao(b.id, b.modalidade, b.jogos, b.dezenas), true), sorteioEm: c.sorteioEm, premioEstimado: c.premioEstimado });
    }
  }
  return out;
}

const EVENTOS_MEMORIA = new Map<string, EventoSite[]>();

export async function registrarEvento(fonte: FonteDadosRaioX, site: ConfigSite, e: { tipo: TipoEventoSite; visitante: string; bolaoId?: string | null; origem?: string | null }): Promise<void> {
  const visitante = e.visitante.slice(0, 64);
  const origem = normalizarOrigem(e.origem);
  const s = sql(fonte);
  if (s && site.siteId !== null) {
    await s`insert into site_eventos (site_id, tipo, visitante, bolao_id, origem) values (${site.siteId}, ${e.tipo}, ${visitante}, ${e.bolaoId ?? null}, ${origem})`;
    return;
  }
  const lista = EVENTOS_MEMORIA.get(site.slug) ?? [];
  lista.push({ em: fonte.agora(), tipo: e.tipo, visitante, origem });
  if (lista.length > 50_000) lista.splice(0, lista.length - 50_000);
  EVENTOS_MEMORIA.set(site.slug, lista);
}

export async function metricasDoSiteNoPeriodo(fonte: FonteDadosRaioX, site: ConfigSite, dias = 30) {
  const agora = fonte.agora();
  const de = somarDias(diaSP(agora), -(dias - 1));
  const s = sql(fonte);
  let eventos: EventoSite[];
  if (s && site.siteId !== null) {
    const rs = await s<{ em: Date | string; tipo: TipoEventoSite; visitante: string; origem: string | null }[]>`
      select em, tipo, visitante, origem from site_eventos where site_id = ${site.siteId} and em >= ${new Date(`${de}T03:00:00Z`).toISOString()}::timestamptz`;
    eventos = rs.map((r) => ({ em: new Date(r.em), tipo: r.tipo, visitante: r.visitante, origem: r.origem }));
  } else {
    eventos = (EVENTOS_MEMORIA.get(site.slug) ?? []).filter((e) => diaSP(e.em) >= de);
  }
  return { de, ...metricasDoSite(eventos) };
}

export interface DadosSite {
  whatsapp?: string | null;
  instagram?: string | null;
  endereco?: string | null;
  horario?: string | null;
  sobre?: string | null;
  tema?: string | null;
  slug?: string | null;
  pixelMeta?: string | null;
  tagGoogle?: string | null;
  dominio?: string | null;
  razaoSocial?: string | null;
  cnpj?: string | null;
  /** Formulário: 'on' ou ausente; JSON: boolean. */
  mostrarPremios?: string | boolean | null;
  formaVenda?: string | null;
  aviso?: string | null;
  horarioSegSex?: string | null;
  horarioSabado?: string | null;
  horarioDomingo?: string | null;
  /** Formulário: 'on' ou ausente; JSON: boolean. Ausente no JSON = mantém. */
  publicado?: string | boolean | null;
  /** 0, 7, 15, 30, 60 ou 90. */
  saiuAquiDias?: string | number | null;
  /** Formulário: 'on'/'off'; JSON: boolean. Ausente = mantém. */
  avisosVisitantes?: string | boolean | null;
  premiadosModo?: string | null;
  fundo?: string | null;
}

const marcado = (v: string | boolean | null | undefined, atual: boolean) => (v === undefined || v === null ? atual : v === true || v === 'on' || v === 'true');

/** Grava (cria ou atualiza) o site de uma lotérica do dono no banco. */
export async function salvarSite(fonte: FonteDadosRaioX, codigo: string, d: DadosSite): Promise<ConfigSite> {
  const s = sql(fonte);
  if (!s) throw new Error('editar o site precisa do banco (DATABASE_URL)');
  const atual = (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === codigo);
  const slug = d.slug && slugValido(d.slug) ? d.slug : (atual?.slug ?? slugDoNome(codigo));
  const [l] = await s<{ id: string }[]>`select id::text from lotericas where codigo_caixa = ${codigo}`;
  if (!l) throw new Error(`lotérica ${codigo} ainda não está no banco`);
  const pixel = normalizarPixelMeta(d.pixelMeta);
  const google = normalizarTagGoogle(d.tagGoogle);
  const dominio = normalizarDominio(d.dominio, process.env.RADAR_SITE_URL);
  if (dominio) {
    const [outro] = await s<{ n: number }[]>`select count(*)::int as n from sites where dominio = ${dominio} and loterica_id <> ${l.id}::bigint`;
    if (outro?.n) throw new Error('esse domínio já está em uso por outro site');
  }
  const forma = d.formaVenda === undefined || d.formaVenda === null ? (atual?.formaVenda ?? 'ambos') : ehFormaVenda(d.formaVenda) ? d.formaVenda : 'ambos';
  const aviso = d.aviso === undefined ? (atual?.aviso ?? null) : normalizarAviso(d.aviso);
  const h = {
    segSex: d.horarioSegSex === undefined ? (atual?.horarios.segSex ?? null) : normalizarFaixaHorario(d.horarioSegSex),
    sabado: d.horarioSabado === undefined ? (atual?.horarios.sabado ?? null) : normalizarFaixaHorario(d.horarioSabado),
    domingo: d.horarioDomingo === undefined ? (atual?.horarios.domingo ?? null) : normalizarFaixaHorario(d.horarioDomingo),
  };
  const modoPremiados = d.premiadosModo === undefined || d.premiadosModo === null ? (atual?.premiadosModo ?? 'auto') : ehModoPremiados(d.premiadosModo) ? d.premiadosModo : 'auto';
  const fundo = d.fundo === undefined || d.fundo === null ? (atual?.fundo ?? 'liso') : ehFundoSite(d.fundo) ? d.fundo : 'liso';
  const saiuAqui = d.saiuAquiDias === undefined || d.saiuAquiDias === null || d.saiuAquiDias === '' ? (atual?.saiuAquiDias ?? 30) : ehPrazoSaiuAqui(d.saiuAquiDias) ? Number(d.saiuAquiDias) : 30;
  await s`
    insert into sites (loterica_id, slug, whatsapp, instagram, endereco, horario, sobre, tema, pixel_meta, tag_google, dominio, razao_social, cnpj, mostrar_premios,
      forma_venda, aviso, horario_seg_sex, horario_sabado, horario_domingo, publicado, saiu_aqui_dias, avisos_visitantes, premiados_modo, fundo)
    values (${l.id}::bigint, ${slug}, ${normalizarWhatsapp(d.whatsapp)}, ${d.instagram?.replace(/^@/, '') || null}, ${d.endereco || null}, ${d.horario || null}, ${d.sobre || null}, ${tema(d.tema)}, ${pixel}, ${google}, ${dominio}, ${d.razaoSocial?.trim() || null}, ${normalizarCnpj(d.cnpj)}, ${marcado(d.mostrarPremios, atual?.mostrarPremios ?? true)},
      ${forma}, ${aviso}, ${h.segSex}, ${h.sabado}, ${h.domingo}, ${marcado(d.publicado, atual?.publicado ?? true)}, ${saiuAqui}, ${marcado(d.avisosVisitantes, atual?.avisosVisitantes ?? true)}, ${modoPremiados}, ${fundo})
    on conflict (loterica_id) do update set slug = excluded.slug, whatsapp = excluded.whatsapp, instagram = excluded.instagram, endereco = excluded.endereco,
      horario = excluded.horario, sobre = excluded.sobre, tema = excluded.tema, pixel_meta = excluded.pixel_meta, tag_google = excluded.tag_google,
      dominio = excluded.dominio, razao_social = excluded.razao_social, cnpj = excluded.cnpj, mostrar_premios = excluded.mostrar_premios,
      forma_venda = excluded.forma_venda, aviso = excluded.aviso, horario_seg_sex = excluded.horario_seg_sex, horario_sabado = excluded.horario_sabado,
      horario_domingo = excluded.horario_domingo, publicado = excluded.publicado, saiu_aqui_dias = excluded.saiu_aqui_dias,
      avisos_visitantes = excluded.avisos_visitantes, premiados_modo = excluded.premiados_modo, fundo = excluded.fundo, atualizado_em = now()`;
  return (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === codigo)!;
}

/** Esconde/mostra bolões no site: todos (mostrarBoloes) e um a um (ocultos). Cria o site se preciso. */
export async function salvarBoloesDoSite(fonte: FonteDadosRaioX, codigo: string, o: { mostrarBoloes: boolean; ocultos: readonly string[] }): Promise<void> {
  const s = sql(fonte);
  if (!s) throw new Error('editar o site precisa do banco (DATABASE_URL)');
  const atual = (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === codigo);
  if (!atual || atual.siteId === null) await salvarSite(fonte, codigo, {});
  const ocultos = [...new Set(o.ocultos.map((x) => String(x).slice(0, 40)))].slice(0, 500);
  await s`update sites set mostrar_boloes = ${o.mostrarBoloes}, boloes_ocultos = ${ocultos}::text[], atualizado_em = now()
    where loterica_id = (select id from lotericas where codigo_caixa = ${codigo})`;
}

export const LOGO_MAX_BYTES = 300 * 1024;
export const TIPOS_LOGO = ['image/png', 'image/jpeg', 'image/webp'] as const;

/** Confere o tipo pela assinatura do arquivo (não pelo nome nem pelo que o navegador disse). */
export function tipoDaImagem(b: Uint8Array): (typeof TIPOS_LOGO)[number] | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/** Grava (ou apaga, com null) a logo do site. */
export async function salvarLogo(fonte: FonteDadosRaioX, codigo: string, arquivo: Uint8Array | null): Promise<void> {
  const s = sql(fonte);
  if (!s) throw new Error('enviar a logo precisa do banco (DATABASE_URL)');
  let tipo: string | null = null;
  if (arquivo) {
    if (arquivo.length > LOGO_MAX_BYTES) throw new Error('a logo pode ter até 300 KB');
    tipo = tipoDaImagem(arquivo);
    if (!tipo) throw new Error('a logo precisa ser PNG, JPEG ou WebP');
  }
  const atual = (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === codigo);
  if (!atual || atual.siteId === null) await salvarSite(fonte, codigo, {});
  await s`update sites set logo = ${arquivo ? Buffer.from(arquivo) : null}, logo_tipo = ${tipo}, logo_em = ${arquivo ? new Date().toISOString() : null}::timestamptz, atualizado_em = now()
    where loterica_id = (select id from lotericas where codigo_caixa = ${codigo})`;
}

/** A logo do site (bytes e tipo) ou null. */
export async function logoDoSite(fonte: FonteDadosRaioX, slug: string): Promise<{ bytes: Uint8Array; tipo: string; em: Date } | null> {
  const s = sql(fonte);
  if (!s) return null;
  const [r] = await s<{ logo: Buffer | null; logo_tipo: string | null; logo_em: Date | string | null }[]>`select logo, logo_tipo, logo_em from sites where slug = ${slug} and ativo`;
  if (!r?.logo || !r.logo_tipo) return null;
  return { bytes: new Uint8Array(r.logo), tipo: r.logo_tipo, em: new Date(r.logo_em ?? 0) };
}

export const FACHADA_MAX_BYTES = 600 * 1024;

/** Grava (ou apaga, com null) a foto da fachada da loja (topo do site). */
export async function salvarFachada(fonte: FonteDadosRaioX, codigo: string, arquivo: Uint8Array | null): Promise<void> {
  const s = sql(fonte);
  if (!s) throw new Error('enviar a foto precisa do banco (DATABASE_URL)');
  let tipo: string | null = null;
  if (arquivo) {
    if (arquivo.length > FACHADA_MAX_BYTES) throw new Error('a foto pode ter até 600 KB');
    tipo = tipoDaImagem(arquivo);
    if (!tipo) throw new Error('a foto precisa ser PNG, JPEG ou WebP');
  }
  const atual = (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === codigo);
  if (!atual || atual.siteId === null) await salvarSite(fonte, codigo, {});
  await s`update sites set fachada = ${arquivo ? Buffer.from(arquivo) : null}, fachada_tipo = ${tipo}, fachada_em = ${arquivo ? new Date().toISOString() : null}::timestamptz, atualizado_em = now()
    where loterica_id = (select id from lotericas where codigo_caixa = ${codigo})`;
}

/** A foto da fachada (bytes e tipo) ou null. */
export async function fachadaDoSite(fonte: FonteDadosRaioX, slug: string): Promise<{ bytes: Uint8Array; tipo: string; em: Date } | null> {
  const s = sql(fonte);
  if (!s) return null;
  const [r] = await s<{ fachada: Buffer | null; fachada_tipo: string | null; fachada_em: Date | string | null }[]>`select fachada, fachada_tipo, fachada_em from sites where slug = ${slug} and ativo`;
  if (!r?.fachada || !r.fachada_tipo) return null;
  return { bytes: new Uint8Array(r.fachada), tipo: r.fachada_tipo, em: new Date(r.fachada_em ?? 0) };
}

export const urlFachada = (site: Pick<ConfigSite, 'slug' | 'fachadaEm'>) => (site.fachadaEm ? `/api/site/${site.slug}/fachada?v=${site.fachadaEm.getTime()}` : null);

/** Endereço da logo para o site e as artes (com a data para renovar o cache), ou null. */
export const urlLogo = (site: Pick<ConfigSite, 'slug' | 'logoEm'>) => (site.logoEm ? `/api/site/${site.slug}/logo?v=${site.logoEm.getTime()}` : null);

// ---------------------------------------------------------------------------------------------
// Ferramentas do site para o visitante: último resultado de cada loteria ("Confira seu jogo") e os
// bolões premiados da loja.

export interface ResultadoParaConferir {
  modalidade: ModalidadeSlug;
  concurso: number;
  /** YYYY-MM-DD */
  data: string;
  dezenas: number[];
}

/** Resultado oficial real usado quando não há banco (Mega-Sena 3.088, 19/11/2026). */
export const RESULTADO_REFERENCIA: ResultadoParaConferir = { modalidade: 'mega-sena', concurso: 3088, data: '2026-11-19', dezenas: [10, 21, 24, 28, 34, 44] };

/** O último resultado de cada loteria de números (banco); sem banco, o de referência. */
export async function ultimosResultados(fonte: FonteDadosRaioX): Promise<ResultadoParaConferir[]> {
  const s = sql(fonte);
  if (!s) return [RESULTADO_REFERENCIA];
  const rs = await s<{ slug: ModalidadeSlug; numero: number; data_apuracao: string | Date; dezenas: number[] }[]>`
    select distinct on (m.slug) m.slug, c.numero, r.data_apuracao, r.dezenas
    from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
    order by m.slug, r.data_apuracao desc, c.numero desc`;
  const out = rs
    .filter((r) => conferivelNoSite(r.slug) && r.dezenas?.length)
    .map((r) => ({ modalidade: r.slug, concurso: r.numero, data: typeof r.data_apuracao === 'string' ? r.data_apuracao.slice(0, 10) : r.data_apuracao.toISOString().slice(0, 10), dezenas: r.dezenas.map(Number) }));
  return out.length ? out : [RESULTADO_REFERENCIA];
}

export interface PremiadoDoSite {
  modalidade: ModalidadeSlug;
  concurso: number;
  data: string;
  faixas: string[];
  /** As faixas em palavras curtas ("Quadra", "2 quadras e Quina"). */
  descricao: string;
  premio: number;
}

/** Bolões premiados da loja (Conferência, sorteios dos últimos `dias`); sem banco, nenhum (nada inventado no site). */
export async function premiadosDaLoja(fonte: FonteDadosRaioX, codigo: string, limite = 6, dias = 90): Promise<PremiadoDoSite[]> {
  if (!sql(fonte)) return [];
  const c = await conferenciaMkp(fonte, { dias, loja: codigo }).catch(() => null);
  return (c?.linhas ?? [])
    .filter((l) => l.premioTotal > 0)
    .slice(0, limite)
    .map((l) => ({ modalidade: l.modalidade, concurso: l.concurso, data: String(l.dataApuracao).slice(0, 10), faixas: l.faixasTexto, descricao: descreverFaixas(l.modalidade, l.faixas), premio: l.premioTotal }));
}

/**
 * "Saiu aqui!": prêmios da loja nos últimos `dias` dias. Junta a lista oficial de ganhadores da CAIXA (só quando ela
 * traz o nome da lotérica e a cidade bate) e os bolões premiados da Conferência. Sem banco: nada (nada inventado).
 */
export async function saiuAquiDaLoja(fonte: FonteDadosRaioX, l: LotericaRef, dias: number): Promise<PremioSaiuAqui[]> {
  if (!sql(fonte) || !dias) return [];
  return premiosSaiuAqui(await premiosDaLojaBrutos(fonte, l, dias), dias, diaSP(fonte.agora()));
}

/**
 * Prêmios da loja nos sorteios dos últimos `dias`, sem juntar: lista oficial de ganhadores da CAIXA (quando traz a
 * lotérica) e bolões premiados (Conferência). `oficial`/`boloes` = false deixa a origem de fora (opções do site).
 */
async function premiosDaLojaBrutos(fonte: FonteDadosRaioX, l: LotericaRef, dias: number, o: { oficial?: boolean; boloes?: boolean } = {}): Promise<PremioSaiuAqui[]> {
  const s = sql(fonte);
  if (!s || !dias) return [];
  const hoje = diaSP(fonte.agora());
  const de = somarDias(hoje, -(dias - 1));
  const itens: PremioSaiuAqui[] = [];
  if (o.boloes !== false) {
    for (const p of await premiadosDaLoja(fonte, l.codigoCaixa, 500, dias).catch(() => [])) {
      itens.push({ modalidade: p.modalidade, concurso: p.concurso, data: p.data, descricao: p.descricao, ganhadores: 1, valor: p.premio, origem: 'bolao' });
    }
  }
  if (o.oficial === false) return itens;
  const rs = await s<{ slug: ModalidadeSlug; numero: number; data: string; lista: unknown; rateios: { faixa: number; descricao: string; valor: string | number }[] }[]>`
    select m.slug, c.numero, r.data_apuracao::text as data, r.bruto -> 'listaMunicipioUFGanhadores' as lista,
      coalesce((select json_agg(json_build_object('faixa', ra.faixa, 'descricao', ra.descricao, 'valor', ra.valor_premio)) from rateios ra where ra.concurso_id = r.concurso_id), '[]'::json) as rateios
    from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
    where r.data_apuracao >= ${de}::date and jsonb_typeof(r.bruto -> 'listaMunicipioUFGanhadores') = 'array'
      and jsonb_array_length(r.bruto -> 'listaMunicipioUFGanhadores') > 0`;
  for (const r of rs) {
    for (const g of ganhadoresDaLoterica(lerGanhadoresOficiais({ listaMunicipioUFGanhadores: r.lista }), l)) {
      const faixa = r.rateios.find((x) => Number(x.faixa) === g.posicao);
      itens.push({ modalidade: r.slug, concurso: r.numero, data: r.data.slice(0, 10), descricao: faixa?.descricao ?? 'Prêmio principal', ganhadores: g.ganhadores, valor: faixa ? Number(faixa.valor) * g.ganhadores : null, origem: 'lista-oficial' });
    }
  }
  return itens;
}

/** Até quando a galeria de prêmios olha para trás. */
export const DIAS_GALERIA = 365;

/**
 * Galeria de prêmios do site (`/{slug}/premios`): um item por concurso premiado no último ano, com página própria
 * para compartilhar. Respeita o site: com o "Saiu aqui!" desligado fica de fora a lista oficial; com ele e "Mostrar
 * prêmios" desligados, tudo.
 */
export async function galeriaDoSite(fonte: FonteDadosRaioX, site: ConfigSite, dias = DIAS_GALERIA): Promise<PremioGaleria[]> {
  // o "Saiu aqui!" também mostra bolões premiados: o link de cada um precisa abrir
  const oficial = site.saiuAquiDias > 0;
  const boloes = site.mostrarPremios !== false || oficial;
  if (!boloes && !oficial) return [];
  return galeriaDePremios(await premiosDaLojaBrutos(fonte, site.loterica, dias, { boloes, oficial }), { dias, hoje: diaSP(fonte.agora()) });
}

/** Endereço público de uma página do site: domínio próprio, RADAR_SITE_URL/slug ou só o caminho (o navegador completa). */
export function urlPublicaDoSite(site: Pick<ConfigSite, 'slug' | 'dominio'>, caminho = ''): string {
  if (site.dominio) return `https://${site.dominio}${caminho || '/'}`;
  const base = process.env.RADAR_SITE_URL?.replace(/\/$/, '') ?? '';
  return `${base}/${site.slug}${caminho}`;
}

// ---------------------------------------------------------------------------------------------
// Aviso de bolão novo para visitantes (Web Push anônimo: só a inscrição do navegador)

export interface InscricaoVisitante {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Valida a inscrição que o navegador mandou (endereço https do serviço de push e chaves base64url). */
export function validarInscricao(v: unknown): InscricaoVisitante | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = typeof o.endpoint === 'string' ? o.endpoint : '';
  const p256dh = typeof o.keys?.p256dh === 'string' ? o.keys.p256dh : '';
  const auth = typeof o.keys?.auth === 'string' ? o.keys.auth : '';
  if (!/^https:\/\/[^\s]{10,990}$/.test(endpoint)) return null;
  if (!/^[A-Za-z0-9_-]{40,200}=*$/.test(p256dh) || !/^[A-Za-z0-9_-]{10,100}=*$/.test(auth)) return null;
  return { endpoint, p256dh, auth };
}

export async function inscreverVisitante(fonte: FonteDadosRaioX, site: ConfigSite, i: InscricaoVisitante): Promise<void> {
  const s = sql(fonte);
  if (!s || site.siteId === null) throw new Error('aviso de bolão novo precisa do banco');
  await s`insert into site_inscricoes (site_id, endpoint, p256dh, auth) values (${site.siteId}, ${i.endpoint}, ${i.p256dh}, ${i.auth})
    on conflict (endpoint) do update set site_id = excluded.site_id, p256dh = excluded.p256dh, auth = excluded.auth`;
}

export async function cancelarInscricao(fonte: FonteDadosRaioX, endpoint: string): Promise<void> {
  const s = sql(fonte);
  if (s) await s`delete from site_inscricoes where endpoint = ${endpoint}`;
}

export async function inscritosDoSite(fonte: FonteDadosRaioX, site: ConfigSite): Promise<number> {
  const s = sql(fonte);
  if (!s || site.siteId === null) return 0;
  const [r] = await s<{ n: number }[]>`select count(*)::int as n from site_inscricoes where site_id = ${site.siteId}`;
  return r?.n ?? 0;
}
