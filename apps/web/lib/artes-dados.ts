import { descreverFaixas, diasAteAVirada, diaSP, tituloDoPremio, type LotericaRef, type PremioGaleria, MODALIDADES, proximaVirada, quandoEhAVirada, ehModalidade, jogosEmDestaque, proximosSorteios, simularBolao, sorteiosDoDia, somarDias, valorCotaComTarifa, type ModalidadeSlug } from '@radar/core';
import QRCode from 'qrcode';
import { arteAdesivo, arteAmanha, arteBalcao, arteSemana, arteBoloes, artePremiado, arteResultado, arteSaiuAqui, arteStoryBolao, arteVirada, ESTILOS_BALCAO, FAIXAS_MARCA, fone, type EstiloBalcao, type FaixaMarca, type Marca, type TipoArte } from './artes';
import { bolaoDaViradaDeExemplo, videoDeDemonstracao, videoSaiuAqui, videoVirada, type DadosVideo, type DadosVideoDestaque } from './video';
import type { FonteDadosRaioX } from './dados';
import type { FontePostgresRaioX } from './dados-postgres';
import { referenciasConcursos } from './calendario';
import { DIAS_SEMANA, fmtDataCurta, fmtDataLonga, fmtHora } from './formato';
import { conferenciaMkp, minhaLoterica } from './minha';
import { boloesDoSite, logoDoSite, saiuAquiDaLoja, sitesConhecidos, type ConfigSite } from './site';


/** Resultado real de demonstração (Mega-Sena 3.088, API oficial, 21/11/2026) quando não há banco. */
const RESULTADO_DEMO = { modalidade: 'mega-sena' as const, concurso: 3088, data: 'qui., 19/11/2026', dezenas: [10, 21, 24, 28, 34, 44], destaque: 'Acumulou! 15 quinas e 2.750 quadras' };
const PREMIO_DEMO = { modalidade: 'mega-sena' as const, concurso: 3088, descricao: 'Quadra', valor: 730.43 };


export class ErroArte extends Error {}

export interface OpcoesArte {
  loja?: string | null;
  modalidade?: string | null;
  /** story: id do bolão à venda (sem ele, o 1º). */
  bolao?: string | null;
  /** resultado: o sorteio desse dia (YYYY-MM-DD) ou o último antes dele. */
  data?: string | null;
  /** balcao: estilo e os dados digitados pelo dono. */
  estilo?: string | null;
  concurso?: string | null;
  jogos?: string | null;
  numeros?: string | null;
  cotas?: string | null;
  /** datetime-local (horário de SP). */
  sorteio?: string | null;
  /** Rodapé: completa, nome ou nenhuma (padrão completa). */
  faixa?: string | null;
  /** Frase curta da loja no rodapé. */
  frase?: string | null;
}

const diaSemanaCurto = (d: Date) => fmtDataLonga(d).replace(/\s*de\s*\d{4}$/, '');
const quando = (d: Date) => `${fmtDataLonga(d).slice(0, 11)} às ${fmtHora(d).slice(0, 5).replace(':00', 'h')}`;

/** Rodapé das artes: nome, logo (PNG/JPEG; o Satori não desenha WebP), contatos e endereço do site da loja. */
async function marcaDaLoja(fonte: FonteDadosRaioX, loterica: LotericaRef, site: ConfigSite | undefined, o: Pick<OpcoesArte, 'faixa' | 'frase'> = {}): Promise<Marca> {
  const arquivoLogo = site?.logoEm ? await logoDoSite(fonte, site.slug).catch(() => null) : null;
  const logo = arquivoLogo && arquivoLogo.tipo !== 'image/webp' ? `data:${arquivoLogo.tipo};base64,${Buffer.from(arquivoLogo.bytes).toString('base64')}` : null;
  return { nome: loterica.nome, whatsapp: site?.whatsapp ?? null, instagram: site?.instagram ?? null, endereco: site?.endereco ?? null, cidadeUf: `${loterica.cidade}/${loterica.uf}`, logo, faixa: (FAIXAS_MARCA as readonly string[]).includes(o.faixa ?? '') ? (o.faixa as FaixaMarca) : 'completa', frase: o.frase?.replace(/\s+/g, ' ').trim().slice(0, 60) || null };
}

/**
 * Imagem de UM prêmio da galeria do site (prévia do link compartilhado): a arte "Saiu aqui!" com a marca da loja.
 * Pública: só usa o que o próprio site já mostra.
 */
export async function artePremioDoSite(fonte: FonteDadosRaioX, site: ConfigSite, p: PremioGaleria) {
  const marca = await marcaDaLoja(fonte, site.loterica, site);
  const linha = p.linhas.length === 1 ? p.linhas[0]! : null;
  const descricao = linha ? (linha.ganhadores > 1 ? `${linha.ganhadores} ganhadores · ${linha.descricao}` : linha.descricao) : tituloDoPremio(p).split(': ')[1]!;
  return arteSaiuAqui({ modalidade: p.modalidade, concurso: p.concurso, descricao, valor: p.valor ?? 0 }, marca);
}

/**
 * Loterias com resultado guardado até `ate` (AAAA-MM-DD). Sem banco: null (as artes usam o exemplo marcado). Com banco,
 * a tela de Mídias só oferece a arte de resultado dessas loterias: nunca o exemplo da Mega com o nome de outra loteria.
 */
export async function modalidadesComResultado(fonte: FonteDadosRaioX, ate: string): Promise<Set<ModalidadeSlug> | null> {
  if (fonte.tipo !== 'postgres') return null;
  const sql = (fonte as FontePostgresRaioX).sql;
  const rs = await sql<{ slug: ModalidadeSlug }[]>`
    select distinct m.slug from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
    where r.data_apuracao <= ${ate}::date`;
  return new Set(rs.map((r) => r.slug));
}

/** Monta a arte pedida para a lotérica do dono. `demonstracao` = dados de exemplo (sem banco ou sem prêmio). */
export async function dadosDaArte(fonte: FonteDadosRaioX, tipo: TipoArte, o: OpcoesArte = {}) {
  const loterica = await minhaLoterica(fonte, o.loja);
  const site = (await sitesConhecidos(fonte)).find((s) => s.loterica.codigoCaixa === loterica.codigoCaixa);
  const marca = await marcaDaLoja(fonte, loterica, site, o);
  const sql = fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null;
  if (tipo === 'virada') {
    const v = proximaVirada(fonte.agora());
    const ano = v.ano;
    const diaVirada = diaSP(v.sorteioEm);
    const dias = Math.max(0, diasAteAVirada(v, diaSP(fonte.agora())));
    let premio: number | null = null;
    if (sql) {
      const [r] = await sql<{ p: string | null }[]>`select c.premio_estimado::text as p from concursos c join modalidades m on m.id = c.modalidade_id
        where m.slug = 'mega-sena' and c.especial and c.sorteio_em >= ${diaVirada}::date order by c.sorteio_em limit 1`.catch(() => []);
      premio = r?.p ? Number(r.p) || null : null;
    }
    const daVirada = site ? (await boloesDoSite(fonte, site).catch(() => [])).filter((b) => b.modalidade === 'mega-sena' && b.sorteioEm && diaSP(new Date(b.sorteioEm)) === diaVirada) : [];
    const cotaDesde = daVirada.length ? Math.min(...daVirada.map((b) => b.valorCota)) : null;
    return { demonstracao: false, no: arteVirada({ dias, ano, quando: quandoEhAVirada(v), premioEstimado: premio, cotaDesde }, marca) };
  }
  if (tipo === 'resultado') {
    const mod: ModalidadeSlug = o.modalidade && ehModalidade(o.modalidade) ? o.modalidade : 'mega-sena';
    if (sql) {
      const [r] = await sql<{ numero: number; data_apuracao: string | Date; dezenas: number[]; trevos: number[] | null; time_coracao: string | null; mes_sorte: number | null; acumulado: boolean; ganhadores: number | null; valor: string | null }[]>`
        select c.numero, r.data_apuracao, r.dezenas, r.trevos, r.time_coracao, r.mes_sorte, r.acumulado, ra.ganhadores, ra.valor_premio as valor
        from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
        left join rateios ra on ra.concurso_id = r.concurso_id and ra.faixa = 1
        where m.slug = ${mod} and (${o.data && /^\d{4}-\d{2}-\d{2}$/.test(o.data) ? o.data : null}::date is null or r.data_apuracao <= ${o.data && /^\d{4}-\d{2}-\d{2}$/.test(o.data) ? o.data : null}::date)
        order by r.data_apuracao desc, c.numero desc limit 1`;
      if (r) {
        const data = typeof r.data_apuracao === 'string' ? r.data_apuracao.slice(0, 10) : r.data_apuracao.toISOString().slice(0, 10);
        const destaque = r.acumulado || !r.ganhadores ? 'Acumulou!' : `${r.ganhadores} ganhador${r.ganhadores > 1 ? 'es' : ''} de ${Number(r.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`;
        const extra = r.trevos?.length ? `Trevos ${r.trevos.join(' e ')}` : r.time_coracao ? `Time do Coração: ${r.time_coracao}` : r.mes_sorte ? `Mês da Sorte: ${r.mes_sorte}` : null;
        return { demonstracao: false, no: arteResultado({ modalidade: mod, concurso: r.numero, data: fmtDataLonga(`${data}T15:00:00Z`), dezenas: r.dezenas, destaque, extra }, marca) };
      }
    }
    return { demonstracao: true, no: arteResultado(RESULTADO_DEMO, marca) };
  }
  if (tipo === 'boloes') {
    const itens = site ? (await boloesDoSite(fonte, site)).slice(0, 6).map((b) => ({ modalidade: b.modalidade, concurso: b.concurso, formato: b.formato, valorCota: b.valorCota, restam: b.disponiveis })) : [];
    return { demonstracao: fonte.tipo !== 'postgres', no: arteBoloes({ itens }, marca) };
  }
  if (tipo === 'adesivo') {
    // o domínio próprio do site, senão o endereço do sistema + slug; sem nenhum, um endereço de exemplo
    const base = process.env.RADAR_SITE_URL?.replace(/\/+$/, '');
    const url = site?.dominio ? `https://${site.dominio}` : base && site ? `${base}/${site.slug}` : `https://radar.exemplo.com.br/${site?.slug ?? 'sua-loterica'}`;
    const qrSvg = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1c1c1a', light: '#ffffff' } });
    return { demonstracao: !(site?.dominio || base), no: arteAdesivo({ url, qrSvg }, marca) };
  }
  if (tipo === 'story') {
    const lista = site ? await boloesDoSite(fonte, site) : [];
    const b = lista.find((x) => x.id === o.bolao) ?? lista[0];
    const chamada = site?.whatsapp ? `Reserve pelo WhatsApp ${site.whatsapp.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')}` : 'Compre pelo app Loterias CAIXA';
    if (!b) {
      const exemplo = { modalidade: 'mega-sena' as const, concurso: 3089, sorteio: null, premioEstimado: null, jogos: 6, dezenas: 7, valorCota: 37.8, restam: 12, total: 20, numeros: null, chamada };
      return { demonstracao: true, no: arteStoryBolao(exemplo, marca) };
    }
    return {
      demonstracao: b.jogosDemonstracao,
      no: arteStoryBolao({ modalidade: b.modalidade, concurso: b.concurso, sorteio: b.sorteioEm ? quando(b.sorteioEm) : null, premioEstimado: b.premioEstimado ?? null, jogos: b.jogos, dezenas: b.dezenas, valorCota: b.valorCota, restam: b.disponiveis, total: b.cotasTotal, numeros: b.jogosNumeros, chamada }, marca),
    };
  }
  if (tipo === 'balcao') {
    const mod: ModalidadeSlug = o.modalidade && ehModalidade(o.modalidade) ? o.modalidade : 'mega-sena';
    const n = (v: string | null | undefined, padrao: number) => (v && /^\d+$/.test(v) ? Number(v) : padrao);
    const jogos = n(o.jogos, 1);
    const numeros = n(o.numeros, mod === 'lotofacil' ? 16 : mod === 'quina' ? 7 : 8);
    const cotas = n(o.cotas, 10);
    const sim = simularBolao({ modalidade: mod, numeros, jogos, cotas });
    if (sim.problemas.length) throw new ErroArte(sim.problemas.join('; '));
    const m = o.sorteio ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(o.sorteio) : null;
    const sorteio = m ? quando(new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00-03:00`)) : null;
    const estilo: EstiloBalcao = (ESTILOS_BALCAO as string[]).includes(o.estilo ?? '') ? (o.estilo as EstiloBalcao) : 'faixa';
    return { demonstracao: false, no: arteBalcao({ modalidade: mod, concurso: n(o.concurso, 0), jogos, numeros, cotas, valorCota: valorCotaComTarifa(sim.valorCota), sorteio }, estilo, marca) };
  }
  if (tipo === 'semana') {
    const hoje = diaSP(fonte.agora());
    const dias = proximosSorteios(hoje, 7, await referenciasConcursos(fonte));
    const rotulo = (dia: string) => `${DIAS_SEMANA[new Date(`${dia}T15:00:00Z`).getUTCDay() === 0 ? 6 : new Date(`${dia}T15:00:00Z`).getUTCDay() - 1]} ${fmtDataCurta(dia)}`;
    return {
      demonstracao: false,
      no: arteSemana({ periodo: `${fmtDataCurta(dias[0]!.dia)} a ${fmtDataCurta(dias.at(-1)!.dia)}`, dias: dias.map((d) => ({ rotulo: rotulo(d.dia), sorteios: d.sorteios.filter((s) => s.modalidade !== 'loteca').map((s) => ({ modalidade: s.modalidade, numero: s.numero, destaque: s.destaque })) })) }, marca),
    };
  }
  if (tipo === 'amanha') {
    const amanha = somarDias(diaSP(fonte.agora()), 1);
    const sorteios = sorteiosDoDia(amanha).sorteios;
    const proximos = new Map<ModalidadeSlug, { concurso: number | null; premioEstimado: number | null }>();
    if (sql) {
      // o resultado de cada loteria traz a data e o prêmio estimado do próximo concurso
      const rs = await sql<{ slug: ModalidadeSlug; numero: number; data_proximo: string | null; valor: string | null }[]>`
        select distinct on (m.slug) m.slug, c.numero, r.bruto ->> 'dataProximoConcurso' as data_proximo, r.bruto ->> 'valorEstimadoProximoConcurso' as valor
        from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
        order by m.slug, r.data_apuracao desc, c.numero desc`;
      const [a, mm, d] = amanha.split('-');
      for (const r of rs) if (r.data_proximo === `${d}/${mm}/${a}`) proximos.set(r.slug, { concurso: r.numero + 1, premioEstimado: r.valor ? Number(r.valor) || null : null });
    }
    const itens = sorteios
      .filter((x) => x.modalidade !== 'loteca')
      .map((x) => ({ modalidade: x.modalidade, concurso: proximos.get(x.modalidade)?.concurso ?? null, premioEstimado: proximos.get(x.modalidade)?.premioEstimado ?? null }))
      .sort((x, y) => (y.premioEstimado ?? 0) - (x.premioEstimado ?? 0));
    return { demonstracao: false, no: arteAmanha({ dia: diaSemanaCurto(new Date(`${amanha}T15:00:00Z`)), itens }, marca) };
  }
  const premio = await premioDaLoja(fonte, loterica, tipo === 'premiado' ? 'premiado' : 'saiu-aqui');
  const d = premio ?? PREMIO_DEMO;
  return { demonstracao: !premio, no: tipo === 'premiado' ? artePremiado(d, marca) : arteSaiuAqui(d, marca) };
}

type PremioDaLoja = { modalidade: ModalidadeSlug; concurso: number; descricao: string; valor: number; jogos?: ReturnType<typeof jogosEmDestaque> };

/**
 * Premiado e "Saiu aqui!": o maior prêmio dos bolões da lotérica nos últimos 30 dias; o "Saiu aqui!" também vale a
 * lista oficial de ganhadores da CAIXA (quando ela informa a lotérica). Só com banco; sem prêmio, null.
 */
async function premioDaLoja(fonte: FonteDadosRaioX, loterica: LotericaRef, tipo: 'premiado' | 'saiu-aqui'): Promise<PremioDaLoja | null> {
  const sql = fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null;
  let premio: PremioDaLoja | null = null;
  if (sql) {
    const c = await conferenciaMkp(fonte, { dias: 30, loja: loterica.codigoCaixa }).catch(() => null);
    const l = c?.linhas.find((x) => x.premioTotal > 0);
    if (l) {
      const numeros = (l.jogos as (number[] | { numeros: number[] })[]).map((j) => (Array.isArray(j) ? { numeros: j } : { numeros: j.numeros ?? [] }));
      premio = { modalidade: l.modalidade, concurso: l.concurso, descricao: descreverFaixas(l.modalidade, l.faixas), valor: l.premioTotal, ...(tipo === 'premiado' ? { jogos: jogosEmDestaque(numeros, l.dezenas, 3) } : {}) };
    }
    if (tipo === 'saiu-aqui') {
      const oficial = (await saiuAquiDaLoja(fonte, loterica, 30).catch(() => [])).filter((p) => p.origem === 'lista-oficial' && p.valor).sort((a, b) => b.valor! - a.valor!)[0];
      if (oficial && (!premio || oficial.valor! > premio.valor)) premio = { modalidade: oficial.modalidade, concurso: oficial.concurso, descricao: oficial.ganhadores > 1 ? `${oficial.ganhadores} ganhadores · ${oficial.descricao}` : oficial.descricao, valor: oficial.valor! };
    }
  }
  return premio;
}

/**
 * Dados do vídeo do resultado (o desenho e a gravação são no navegador): o sorteio daquele dia (ou o último antes
 * dele) da loteria, com o 2º sorteio da Dupla Sena, o complemento (trevos, time, mês), o destaque e o prêmio
 * estimado do próximo concurso que a CAIXA manda no próprio resultado. Sem banco: a Mega-Sena 3.088 real; com
 * banco e sem resultado dessa loteria até a data: null (nada de exemplo no lugar do resultado de verdade).
 */
export async function dadosDoVideo(fonte: FonteDadosRaioX, o: Pick<OpcoesArte, 'loja' | 'modalidade' | 'data' | 'frase'> = {}): Promise<DadosVideo | null> {
  const loterica = await minhaLoterica(fonte, o.loja);
  const site = (await sitesConhecidos(fonte)).find((s) => s.loterica.codigoCaixa === loterica.codigoCaixa);
  const contato = [site?.whatsapp ? `WhatsApp ${fone(site.whatsapp)}` : null, site?.instagram ? `@${site.instagram}` : null].filter(Boolean).join('  ·  ') || `${loterica.cidade}/${loterica.uf}`;
  const marca = { nome: loterica.nome, contato, frase: o.frase?.replace(/\s+/g, ' ').trim().slice(0, 60) || null };
  const sql = fonte.tipo === 'postgres' ? (fonte as FontePostgresRaioX).sql : null;
  const mod: ModalidadeSlug = o.modalidade && ehModalidade(o.modalidade) ? o.modalidade : 'mega-sena';
  const ate = o.data && /^\d{4}-\d{2}-\d{2}$/.test(o.data) ? o.data : null;
  if (sql) {
    const [r] = await sql<
      { numero: number; data_apuracao: string | Date; dezenas: number[]; dezenas2: number[] | null; trevos: number[] | null; time_coracao: string | null; mes_sorte: number | null; acumulado: boolean; ganhadores: number | null; valor: string | null; prox_data: string | null; prox_valor: string | null }[]
    >`
      select c.numero, r.data_apuracao, r.dezenas, r.dezenas2, r.trevos, r.time_coracao, r.mes_sorte, r.acumulado, ra.ganhadores, ra.valor_premio as valor,
             r.bruto ->> 'dataProximoConcurso' as prox_data, r.bruto ->> 'valorEstimadoProximoConcurso' as prox_valor
      from resultados r join concursos c on c.id = r.concurso_id join modalidades m on m.id = c.modalidade_id
      left join rateios ra on ra.concurso_id = r.concurso_id and ra.faixa = 1
      where m.slug = ${mod} and (${ate}::date is null or r.data_apuracao <= ${ate}::date)
      order by r.data_apuracao desc, c.numero desc limit 1`;
    if (r) {
      const data = typeof r.data_apuracao === 'string' ? r.data_apuracao.slice(0, 10) : r.data_apuracao.toISOString().slice(0, 10);
      const ganhadores = r.ganhadores ?? 0;
      const destaque = r.acumulado || !ganhadores ? 'Acumulou!' : `${ganhadores} ganhador${ganhadores > 1 ? 'es' : ''} de ${Number(r.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`;
      const extra = r.trevos?.length ? `Trevos ${r.trevos.join(' e ')}` : r.time_coracao ? `Time do Coração: ${r.time_coracao}` : r.mes_sorte ? `Mês da Sorte: ${r.mes_sorte}` : null;
      // a CAIXA manda a data do próximo como dd/mm/aaaa
      const pd = r.prox_data && /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(r.prox_data);
      const premio = r.prox_valor ? Number(r.prox_valor) || null : null;
      return {
        modalidade: mod,
        nome: MODALIDADES[mod].nome,
        cor: MODALIDADES[mod].cor,
        concurso: r.numero,
        data: diaSemanaCurto(new Date(`${data}T15:00:00Z`)),
        dezenas: r.dezenas,
        dezenas2: r.dezenas2?.length ? r.dezenas2 : null,
        extra,
        destaque,
        proximo: premio ? { premio, data: pd ? fmtDataLonga(`${pd[3]}-${pd[2]}-${pd[1]}T15:00:00Z`).replace(/\/\d{4}$/, '') : null } : null,
        marca,
        demonstracao: false,
      };
    }
    return null;
  }
  return videoDeDemonstracao(marca);
}

/**
 * Vídeos de destaque (desenho e gravação no navegador, como o do resultado). "Saiu aqui!": o mesmo prêmio da arte
 * (bolões premiados da loja ou lista oficial, 30 dias); sem prêmio, o exemplo marcado. Virada: o maior bolão da
 * loja (valor do bolão com tarifa) entre os da Mega da Virada à venda no site; sem nenhum, um exemplo marcado.
 */
export async function dadosVideoDestaque(fonte: FonteDadosRaioX, tipo: 'saiu-aqui' | 'virada', o: Pick<OpcoesArte, 'loja' | 'frase'> = {}): Promise<DadosVideoDestaque> {
  const loterica = await minhaLoterica(fonte, o.loja);
  const site = (await sitesConhecidos(fonte)).find((s) => s.loterica.codigoCaixa === loterica.codigoCaixa);
  const contato = [site?.whatsapp ? `WhatsApp ${fone(site.whatsapp)}` : null, site?.instagram ? `@${site.instagram}` : null].filter(Boolean).join('  ·  ') || `${loterica.cidade}/${loterica.uf}`;
  const marca = { nome: loterica.nome, contato, frase: o.frase?.replace(/\s+/g, ' ').trim().slice(0, 60) || null };
  if (tipo === 'saiu-aqui') {
    const premio = await premioDaLoja(fonte, loterica, 'saiu-aqui');
    return videoSaiuAqui(premio ?? PREMIO_DEMO, marca, !premio);
  }
  const v = proximaVirada(fonte.agora());
  const diaVirada = diaSP(v.sorteioEm);
  const dias = Math.max(0, diasAteAVirada(v, diaSP(fonte.agora())));
  const daVirada = site ? (await boloesDoSite(fonte, site).catch(() => [])).filter((b) => b.modalidade === 'mega-sena' && b.sorteioEm && diaSP(new Date(b.sorteioEm)) === diaVirada && b.disponiveis > 0) : [];
  const maior = daVirada.sort((a, b) => b.valorCota * b.cotasTotal - a.valorCota * a.cotasTotal)[0];
  return videoVirada(maior ?? bolaoDaViradaDeExemplo(), { ano: v.ano, dias }, marca, !maior);
}
