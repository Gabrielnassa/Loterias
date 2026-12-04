import { horarioSP, MODALIDADES } from '@radar/core';
import { criarDb, criarSql, migrar, recriarBancoDeTeste, type Sql } from '@radar/db';
import { semearHistoricoSimulado } from '@radar/db/seed';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { GET as getArte } from '../app/api/artes/[tipo]/route';
import { POST as postEvento } from '../app/api/site/[slug]/evento/route';
import { GET as getDominio } from '../app/api/site/dominio/route';
import { slugDoDominio } from '../lib/site-dominio';
import { atualizarBolaoBalcao, boloesBalcao, criarBolaoBalcao } from '../lib/balcao';
import { anexoDoComunicado, avaliarComunicado, enviarComunicado, listarComunicados, moderarComunicado } from '../lib/comunicados';
import sitemap from '../app/sitemap';
import { contraste, corComoTexto, renderizarPng, textoSobre, TIPOS_ARTE } from '../lib/artes';
import { dadosDaArte } from '../lib/artes-dados';
import { FonteSimuladaRaioX } from '../lib/dados';
import { FontePostgresRaioX } from '../lib/dados-postgres';
import { definirFonteDeDados } from '../lib/fonte-dados';
import { avisarVisitantes } from '@radar/avisos/visitantes';
import { boloesDoSite, inscreverVisitante, inscritosDoSite, logoDoSite, saiuAquiDaLoja, validarInscricao, metricasDoSiteNoPeriodo, registrarEvento, salvarBoloesDoSite, salvarLogo, salvarSite, siteDoSlug, sitesConhecidos, tipoDaImagem, urlLogo } from '../lib/site';

/** Fase 5: site público e artes, na simulação e (com DATABASE_URL_TESTE) no banco com o seed. */
const AGORA = horarioSP(2026, 11, 20, 23, 30);
const fonte = new FonteSimuladaRaioX(() => AGORA, 60 * 60_000, { semanas: 2, nLotericas: 120 });
const req = (caminho: string, init?: RequestInit) => new Request(`http://teste.local${caminho}`, init);
const ctx = <T>(p: T) => ({ params: Promise.resolve(p) });

/** Largura e altura do PNG (cabeçalho IHDR). */
function tamanhoPng(b: Buffer | Uint8Array) {
  const buf = Buffer.from(b);
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

beforeAll(() => definirFonteDeDados(fonte));
afterAll(() => definirFonteDeDados(undefined));
afterEach(() => {
  delete process.env.RADAR_SITES;
});

describe('site público (simulação)', () => {
  it('a lotérica do dono ganha um endereço pelo nome; RADAR_SITES completa e sobrescreve', async () => {
    const [padrao] = await sitesConhecidos(fonte);
    expect(padrao).toMatchObject({ slug: 'loterica-trevo-de-ouro', origem: 'padrao', tema: 'classico' });
    expect(padrao!.linkCaixa).toBe(`https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/${padrao!.loterica.codigoCaixa}`);
    process.env.RADAR_SITES = JSON.stringify([{ codigo: padrao!.loterica.codigoCaixa, slug: 'trevo', whatsapp: '(11) 99999-0000', instagram: '@trevo', tema: 'sorte' }]);
    const s = (await siteDoSlug(fonte, 'trevo'))!;
    expect(s).toMatchObject({ whatsapp: '5511999990000', instagram: 'trevo', tema: 'sorte', origem: 'configuracao' });
    expect(await siteDoSlug(fonte, 'mercado')).toBeNull(); // rota do painel
  });
  it('bolões à venda da lotérica com cota com tarifa, jogos de demonstração e chance do prêmio', async () => {
    const site = (await siteDoSlug(fonte, 'loterica-trevo-de-ouro'))!;
    const bs = await boloesDoSite(fonte, site);
    expect(bs.length).toBeGreaterThan(0);
    for (const b of bs) {
      expect(b.disponiveis).toBeGreaterThan(0);
      expect(b.valorCota).toBeGreaterThan(b.valorCotaBase);
      expect(b.jogosNumeros).toHaveLength(b.jogos);
      expect(b.jogosNumeros![0]).toHaveLength(b.dezenas);
      expect(b.jogosDemonstracao).toBe(true);
      expect(b.chance.principalUmEm).toBeGreaterThan(0);
    }
  });
  it('métricas: visita, WhatsApp, CAIXA e carrinho pela API (sem dado pessoal)', async () => {
    const post = (corpo: unknown) => postEvento(req('/api/site/loterica-trevo-de-ouro/evento', { method: 'POST', body: JSON.stringify(corpo), headers: { 'content-type': 'application/json' } }), ctx({ slug: 'loterica-trevo-de-ouro' }));
    expect((await post({ tipo: 'visita', visitante: 'a1' })).status).toBe(204);
    await post({ tipo: 'visita', visitante: 'a1' });
    await post({ tipo: 'visita', visitante: 'b2' });
    await post({ tipo: 'whatsapp', visitante: 'b2' });
    await post({ tipo: 'carrinho', visitante: 'b2', bolaoId: 'x' });
    expect((await post({ tipo: 'hack', visitante: 'a1' })).status).toBe(400);
    expect((await post({ tipo: 'visita', visitante: 'com espaço' })).status).toBe(400);
    const m = await metricasDoSiteNoPeriodo(fonte, (await siteDoSlug(fonte, 'loterica-trevo-de-ouro'))!, 30);
    expect(m).toMatchObject({ visitas: 3, pessoas: 2, whatsapp: 1, carrinho: 1, caixa: 0 });
  });
  it('sitemap só com os sites das lotéricas', async () => {
    const sm = await sitemap();
    expect(sm.map((x) => x.url)).toContain('http://localhost:3000/loterica-trevo-de-ouro');
  });
});

describe('artes com Satori', () => {
  it('a cor de cada loteria fica legível nas artes (bolas e textos com contraste de texto grande ≥ 3)', () => {
    for (const m of Object.values(MODALIDADES)) {
      expect(contraste(textoSobre(m.cor), m.cor), m.slug).toBeGreaterThanOrEqual(3);
      expect(contraste(corComoTexto(m.cor), '#f7f6f2'), m.slug).toBeGreaterThanOrEqual(3);
    }
    expect(textoSobre('#00ff48')).toBe('#1c1c1a'); // Timemania é clara: número em tinta
    expect(textoSobre('#209869')).toBe('#ffffff'); // Mega-Sena: número branco
  });
  it('as artes saem em PNG com a marca da lotérica (story 1080 x 1920, as outras 1080 x 1080)', async () => {
    for (const tipo of TIPOS_ARTE) {
      const { no, demonstracao } = await dadosDaArte(fonte, tipo);
      expect(JSON.stringify(no)).toContain('Lotérica Trevo de Ouro');
      expect(tamanhoPng(await renderizarPng(no))).toEqual(tipo === 'story' ? [1080, 1920] : [1080, 1080]);
      // sem banco: dados de demonstração (bolões e story vêm da vitrine simulada; balcão e "corre amanhã" do que foi digitado/calendário)
      if (!['boloes', 'story', 'balcao', 'amanha', 'semana', 'virada'].includes(tipo)) expect(demonstracao).toBe(true);
    }
  });
  it('rodapé configurável: só o nome com a frase, ou sem faixa (fica o 18+)', async () => {
    const nome = JSON.stringify((await dadosDaArte(fonte, 'resultado', { faixa: 'nome', frase: '  A sorte   mora aqui ' })).no);
    expect(nome).toContain('A sorte mora aqui');
    expect(nome).toContain('Lotérica Trevo de Ouro');
    const sem = (await dadosDaArte(fonte, 'resultado', { faixa: 'nenhuma' })).no;
    expect(JSON.stringify(sem)).not.toContain('Lotérica Trevo de Ouro');
    expect(JSON.stringify(sem)).toContain('18+');
    expect(tamanhoPng(await renderizarPng(sem))).toEqual([1080, 1080]);
  });
  it('balcão: cota pelo simulador (com tarifa) e recusa bolão fora das regras', async () => {
    const r = await getArte(req('/api/artes/balcao?modalidade=lotofacil&concurso=3790&jogos=1&numeros=16&cotas=10&estilo=cartaz&tamanho=540'), ctx({ tipo: 'balcao' }));
    expect(r.status).toBe(200);
    expect(tamanhoPng(new Uint8Array(await r.arrayBuffer()))).toEqual([540, 540]);
    const ruim = await getArte(req('/api/artes/balcao?modalidade=mega-sena&jogos=1&numeros=3&cotas=10'), ctx({ tipo: 'balcao' }));
    expect(ruim.status).toBe(400);
    const { no } = await dadosDaArte(fonte, 'balcao', { modalidade: 'lotofacil', jogos: '1', numeros: '16', cotas: '10' });
    // Lotofácil 16 números = 16 apostas de R$ 3,50 = R$ 56; 10 cotas de R$ 5,60 + tarifa truncada (R$ 1,96) = R$ 7,56
    expect(JSON.stringify(no)).toContain('7,56');
    const story = await getArte(req('/api/artes/story?tamanho=540'), ctx({ tipo: 'story' }));
    expect(tamanhoPng(new Uint8Array(await story.arrayBuffer()))).toEqual([540, 960]);
  });
  it('API devolve PNG no tamanho pedido e recusa tipo desconhecido', async () => {
    const r = await getArte(req('/api/artes/resultado?tamanho=540'), ctx({ tipo: 'resultado' }));
    expect(r.headers.get('content-type')).toBe('image/png');
    expect(r.headers.get('x-dados')).toBe('demonstracao');
    expect(tamanhoPng(new Uint8Array(await r.arrayBuffer()))).toEqual([540, 540]);
    expect((await getArte(req('/api/artes/outra'), ctx({ tipo: 'outra' }))).status).toBe(404);
  });
});

const URL = process.env.DATABASE_URL_TESTE;
const suite = URL ? describe : describe.skip;

suite('site e artes no Postgres (seed)', () => {
  let sql: Sql;
  let pg: FontePostgresRaioX;
  let urlBanco = '';
  const ATE = horarioSP(2026, 11, 21, 12, 0);
  beforeAll(async () => {
    urlBanco = await recriarBancoDeTeste(URL!, 'radar_teste_site');
    sql = criarSql(urlBanco, { max: 4 });
    await migrar(sql, () => {});
    await semearHistoricoSimulado(criarDb(sql), { ate: ATE, semanas: 2, nLotericas: 80 });
    pg = new FontePostgresRaioX(sql, () => ATE, { minhaLoterica: '980011' });
  }, 120_000);
  afterAll(async () => {
    await sql?.end();
  });

  it('pixel, tag do Google e domínio próprio: grava validado, o domínio leva ao slug e o Caddy só certifica os cadastrados', async () => {
    const urlAntes = process.env.RADAR_SITE_URL;
    const bancoAntes = process.env.DATABASE_URL;
    process.env.RADAR_SITE_URL = 'https://radar.exemplo.com.br';
    process.env.DATABASE_URL = urlBanco;
    const base = { slug: 'trevo-de-ouro', whatsapp: '11 98888-7777' };
    const site = await salvarSite(pg, '980011', { ...base, pixelMeta: '1234567890123456', tagGoogle: 'g-abc123xyz', dominio: 'https://Bolao.TrevoDeOuro.com.br/' });
    expect(site).toMatchObject({ pixelMeta: '1234567890123456', tagGoogle: 'G-ABC123XYZ', dominio: 'bolao.trevodeouro.com.br' });
    expect(await slugDoDominio('bolao.trevodeouro.com.br')).toBe('trevo-de-ouro');
    expect(await slugDoDominio('radar.exemplo.com.br')).toBeNull();
    expect((await getDominio(new Request('http://web:3000/api/site/dominio?domain=bolao.trevodeouro.com.br'))).status).toBe(200);
    expect((await getDominio(new Request('http://web:3000/api/site/dominio?domain=qualquer.com.br'))).status).toBe(404);
    await expect(salvarSite(pg, '980011', { ...base, pixelMeta: 'abc' })).rejects.toThrow(/Pixel/);
    await expect(salvarSite(pg, '980011', { ...base, dominio: 'loja.radar.exemplo.com.br' })).rejects.toThrow(/próprio sistema/);
    await salvarSite(pg, '980011', base);
    process.env.RADAR_SITE_URL = urlAntes;
    if (bancoAntes === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = bancoAntes;
  });

  it('bolão de balcão: só com a declaração de registro no terminal; aparece para reserva e some sem cotas', async () => {
    const d = { modalidade: 'mega-sena', concurso: '3090', jogos: '4', numeros: '7', cotas: '10', disponiveis: '8', sorteioEm: '2026-11-25T20:00:00Z' };
    await expect(criarBolaoBalcao(pg, '980011', d)).rejects.toThrow(/registrado no terminal/);
    await criarBolaoBalcao(pg, '980011', { ...d, registradoNoTerminal: 'on' });
    let lista = await boloesBalcao(pg, '980011', { soNoSite: true });
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ modalidade: 'mega-sena', concurso: 3090, disponiveis: 8, cotasTotal: 10, noSite: true });
    expect(lista[0]!.valorCota).toBeGreaterThan(lista[0]!.valorCotaBase);
    await atualizarBolaoBalcao(pg, '980011', lista[0]!.id, { disponiveis: 0 });
    expect(await boloesBalcao(pg, '980011', { soNoSite: true })).toHaveLength(0);
    await expect(atualizarBolaoBalcao(pg, '980011', lista[0]!.id, { disponiveis: 11 })).rejects.toThrow();
    lista = await boloesBalcao(pg, '980011');
    expect(lista[0]!.disponiveis).toBe(0);
  });

  it('mural de comunicados: lotérico envia (pendente), admin publica; validação no core', async () => {
    const [u] = await sql<{ id: string }[]>`insert into usuarios (email, nome) values ('loterico@exemplo.com', 'Lotérico') returning id`;
    const d = { titulo: 'Nova circular de bolões', resumo: 'Resumo da circular para todos.', assunto: 'aviso' };
    expect(await enviarComunicado(pg, d, { id: u!.id, admin: false })).toBe('pendente');
    expect(await listarComunicados(pg)).toHaveLength(0);
    const pendentes = await listarComunicados(pg, { admin: true });
    expect(pendentes.map((c) => c.situacao)).toEqual(['pendente']);
    await moderarComunicado(pg, pendentes[0]!.id, 'publicar');
    const publicados = await listarComunicados(pg, { busca: 'circular' });
    expect(publicados).toHaveLength(1);
    expect(publicados[0]!.novo).toBe(true);
    // "foi útil?": uma avaliação por pessoa, troca e desfaz; só em publicado
    const id = publicados[0]!.id;
    await avaliarComunicado(pg, id, u!.id, true);
    expect(await listarComunicados(pg, { usuarioId: u!.id })).toMatchObject([{ uteis: 1, naoUteis: 0, minha: true }]);
    await avaliarComunicado(pg, id, u!.id, false);
    expect(await listarComunicados(pg, { usuarioId: u!.id })).toMatchObject([{ uteis: 0, naoUteis: 1, minha: false }]);
    expect(await listarComunicados(pg)).toMatchObject([{ naoUteis: 1, minha: null }]);
    await avaliarComunicado(pg, id, u!.id, null);
    expect(await listarComunicados(pg, { usuarioId: u!.id })).toMatchObject([{ uteis: 0, naoUteis: 0, minha: null }]);
    await moderarComunicado(pg, id, 'recusar');
    await expect(avaliarComunicado(pg, id, u!.id, true)).rejects.toThrow(/não encontrado/);
    await moderarComunicado(pg, id, 'publicar');
    await expect(enviarComunicado(pg, { ...d, link: 'http://inseguro' }, { id: u!.id, admin: true })).rejects.toThrow(/https/);
    await moderarComunicado(pg, pendentes[0]!.id, 'apagar');
    expect(await listarComunicados(pg, { admin: true })).toHaveLength(0);

    // anexo: tipo pela assinatura; pendente só o admin baixa; arquivo que não é PDF/imagem é recusado
    const pdf = new Uint8Array([...'%PDF-1.4\n'].map((c) => c.charCodeAt(0)).concat(new Array(40).fill(32)));
    expect(await enviarComunicado(pg, d, { id: u!.id, admin: false }, { bytes: pdf, nome: 'circular.exe' })).toBe('pendente');
    const [comAnexo] = await listarComunicados(pg, { admin: true });
    expect(comAnexo!.anexo).toEqual({ tipo: 'application/pdf', nome: 'circular.pdf', tamanho: pdf.length });
    expect(await anexoDoComunicado(pg, comAnexo!.id, false)).toBeNull();
    const baixado = await anexoDoComunicado(pg, comAnexo!.id, true);
    expect(baixado?.tipo).toBe('application/pdf');
    expect([...baixado!.bytes]).toEqual([...pdf]);
    await moderarComunicado(pg, comAnexo!.id, 'publicar');
    expect((await anexoDoComunicado(pg, comAnexo!.id, false))?.nome).toBe('circular.pdf');
    await expect(enviarComunicado(pg, d, { id: u!.id, admin: true }, { bytes: new TextEncoder().encode('<script>alert(1)</script>'), nome: 'a.pdf' })).rejects.toThrow(/PDF, PNG/);
    await moderarComunicado(pg, comAnexo!.id, 'apagar');
  });

  it('opções do site: forma de venda, aviso, horário, pausa, bolões escondidos, logo e origem das visitas', async () => {
    const base = { slug: 'trevo-de-ouro', whatsapp: '11 98888-7777' };
    let site = await salvarSite(pg, '980011', { ...base, formaVenda: 'whatsapp', aviso: '  Fechado   na quarta ', horarioSegSex: '8h às 18h', horarioSabado: '8-13', horarioDomingo: 'fechado' });
    expect(site).toMatchObject({ formaVenda: 'whatsapp', aviso: 'Fechado na quarta', horarios: { segSex: '08:00-18:00', sabado: '08:00-13:00', domingo: 'fechado' }, publicado: true, mostrarBoloes: true });
    // campos ausentes no JSON mantêm o que estava; formulário manda "off" para desligar
    site = await salvarSite(pg, '980011', { ...base, publicado: 'off' });
    expect(site).toMatchObject({ formaVenda: 'whatsapp', aviso: 'Fechado na quarta', publicado: false });
    await expect(salvarSite(pg, '980011', { ...base, horarioSabado: '18-8' })).rejects.toThrow(/horário/);
    await expect(salvarSite(pg, '980011', { ...base, aviso: 'x'.repeat(300) })).rejects.toThrow(/240/);
    site = await salvarSite(pg, '980011', { ...base, publicado: 'on', aviso: '' });
    expect(site).toMatchObject({ publicado: true, aviso: null });

    await salvarBoloesDoSite(pg, '980011', { mostrarBoloes: true, ocultos: ['10', '11', '10'] });
    expect((await siteDoSlug(pg, 'trevo-de-ouro'))!.boloesOcultos).toEqual(['10', '11']);
    await salvarBoloesDoSite(pg, '980011', { mostrarBoloes: false, ocultos: [] });
    expect((await siteDoSlug(pg, 'trevo-de-ouro'))).toMatchObject({ mostrarBoloes: false, boloesOcultos: [] });

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(tipoDaImagem(png)).toBe('image/png');
    await expect(salvarLogo(pg, '980011', new Uint8Array([1, 2, 3, 4]))).rejects.toThrow(/PNG/);
    await expect(salvarLogo(pg, '980011', new Uint8Array(301 * 1024))).rejects.toThrow(/300 KB/);
    await salvarLogo(pg, '980011', png);
    site = (await siteDoSlug(pg, 'trevo-de-ouro'))!;
    expect(urlLogo(site)).toMatch(/^\/api\/site\/trevo-de-ouro\/logo\?v=\d+$/);
    expect(await logoDoSite(pg, 'trevo-de-ouro')).toMatchObject({ tipo: 'image/png', bytes: png });
    await salvarLogo(pg, '980011', null);
    expect(await logoDoSite(pg, 'trevo-de-ouro')).toBeNull();
    expect((await siteDoSlug(pg, 'trevo-de-ouro'))!.logoEm).toBeNull();

    await registrarEvento(pg, site, { tipo: 'visita', visitante: 'o1', origem: 'WA' });
    await registrarEvento(pg, site, { tipo: 'visita', visitante: 'o2', origem: 'inventada' });
    const m = await metricasDoSiteNoPeriodo(pg, site, 30);
    expect(m.porOrigem).toEqual(expect.arrayContaining([{ origem: 'wa', visitas: 1, pessoas: 1 }]));
    expect(m.porOrigem.find((o) => o.origem === null)?.visitas).toBeGreaterThanOrEqual(1);
    await salvarBoloesDoSite(pg, '980011', { mostrarBoloes: true, ocultos: [] });
    await salvarSite(pg, '980011', { ...base, formaVenda: 'ambos', horarioSegSex: '', horarioSabado: '', horarioDomingo: '' });
    await sql`delete from site_eventos`;
  });

  it('"Saiu aqui!": lista oficial da CAIXA só com o nome da lotérica e a cidade; prazo configurável', async () => {
    const l = (await pg.loterica('980011'))!;
    const [r] = await sql<{ concurso_id: string; data: string }[]>`
      select r.concurso_id::text, r.data_apuracao::text as data from resultados r join rateios ra on ra.concurso_id = r.concurso_id and ra.faixa = 1
      order by r.data_apuracao desc limit 1`;
    const lista = [
      { ganhadores: 2, municipio: l.cidade.toUpperCase(), nomeFatansiaUL: `LOTERICA ${l.nome.replace(/^Lot[ée]rica /i, '').toUpperCase()}`, posicao: 1, serie: '', uf: l.uf },
      { ganhadores: 3, municipio: l.cidade.toUpperCase(), nomeFatansiaUL: '', posicao: 1, serie: '', uf: l.uf },
    ];
    await sql`update resultados set bruto = coalesce(bruto, '{}'::jsonb) || ${JSON.stringify({ listaMunicipioUFGanhadores: lista })}::jsonb where concurso_id = ${r!.concurso_id}::bigint`;
    const site = await salvarSite(pg, '980011', { slug: 'trevo-de-ouro', saiuAquiDias: '90' });
    expect(site.saiuAquiDias).toBe(90);
    const itens = await saiuAquiDaLoja(pg, l, 90);
    const oficial = itens.find((p) => p.origem === 'lista-oficial');
    expect(oficial).toMatchObject({ ganhadores: 2, data: r!.data });
    const [faixa1] = await sql<{ valor: string }[]>`select valor_premio as valor from rateios where concurso_id = ${r!.concurso_id}::bigint and faixa = 1`;
    expect(oficial!.valor).toBeCloseTo(Number(faixa1!.valor) * 2, 2);
    expect(await saiuAquiDaLoja(pg, l, 0)).toEqual([]);
    expect(await saiuAquiDaLoja(pg, { ...l, nome: 'Outra Lotérica Qualquer' }, 90).then((x) => x.filter((p) => p.origem === 'lista-oficial'))).toEqual([]);
    await expect(salvarSite(pg, '980011', { slug: 'trevo-de-ouro', saiuAquiDias: '45' })).resolves.toMatchObject({ saiuAquiDias: 30 });
  });

  it('aviso de bolão novo para visitantes: inscrição anônima, agrupado, 1 a cada 3 h, expirada sai', async () => {
    const site = await salvarSite(pg, '980011', { slug: 'trevo-de-ouro', avisosVisitantes: 'on' });
    const chaves = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
    expect(validarInscricao({ endpoint: 'http://inseguro.exemplo/x', keys: chaves })).toBeNull();
    expect(validarInscricao({ endpoint: 'https://push.exemplo.com/abc123', keys: { p256dh: '<script>', auth: 'x' } })).toBeNull();
    for (const e of ['https://push.exemplo.com/um-aparelho', 'https://push.exemplo.com/expirado']) await inscreverVisitante(pg, site, validarInscricao({ endpoint: e, keys: chaves })!);
    expect(await inscritosDoSite(pg, site)).toBe(2);
    // um bolão da loja ainda à venda "entra" 1 h antes de agora (meio-dia em SP)
    const [b] = await sql<{ id: string }[]>`
      select b.id::text from boloes b join lotericas l on l.id = b.loterica_id join concursos c on c.id = b.concurso_id
      where l.codigo_caixa = '980011' and b.status = 'a_venda' and b.cotas_disponiveis > 0 and not b.estornado and c.fecha_em > ${ATE.toISOString()}::timestamptz limit 1`;
    const [antes] = await sql<{ f: Date }[]>`select first_seen_at as f from boloes where id = ${b!.id}::bigint`;
    await sql`update boloes set first_seen_at = ${new Date(ATE.getTime() - 3_600_000).toISOString()}::timestamptz where id = ${b!.id}::bigint`;
    const mandados: { endpoint: string; titulo: string; url: string }[] = [];
    const enviar = async (a: { endpoint: string }, c: { titulo: string; url: string }) => {
      mandados.push({ endpoint: a.endpoint, titulo: c.titulo, url: c.url });
      return a.endpoint.endsWith('expirado') ? ('expirado' as const) : ('ok' as const);
    };
    const r = await avisarVisitantes(sql, enviar, ATE, { baseUrl: 'https://radar.exemplo.com.br' });
    expect(r).toEqual({ sites: 1, enviados: 1, expirados: 1 });
    expect(mandados[0]).toMatchObject({ titulo: expect.stringMatching(/bolão novo|bolões novos/), url: 'https://radar.exemplo.com.br/trevo-de-ouro?o=push' });
    expect(await inscritosDoSite(pg, site)).toBe(1);
    // 1 h depois: ainda dentro das 3 h, nada
    expect(await avisarVisitantes(sql, enviar, new Date(ATE.getTime() + 3_600_000))).toEqual({ sites: 0, enviados: 0, expirados: 0 });
    await sql`update boloes set first_seen_at = ${new Date(antes!.f).toISOString()}::timestamptz where id = ${b!.id}::bigint`;
    await sql`delete from site_inscricoes`;
    await sql`update sites set visitantes_avisados_em = null`;
  });

  it('grava o site, conta eventos em site_eventos e lê os bolões com os jogos do banco', async () => {
    const site = await salvarSite(pg, '980011', { slug: 'trevo-de-ouro', whatsapp: '11 98888-7777', tema: 'noite', sobre: 'Desde 1998.' });
    expect(site).toMatchObject({ slug: 'trevo-de-ouro', whatsapp: '5511988887777', tema: 'noite', origem: 'banco' });
    await registrarEvento(pg, site, { tipo: 'visita', visitante: 'v1' });
    await registrarEvento(pg, site, { tipo: 'caixa', visitante: 'v1', bolaoId: '1' });
    const m = await metricasDoSiteNoPeriodo(pg, site, 30);
    expect(m).toMatchObject({ visitas: 1, pessoas: 1, caixa: 1 });
    const { n } = (await sql<{ n: number }[]>`select count(*)::int as n from site_eventos`)[0]!;
    expect(n).toBe(2);
    const bs = await boloesDoSite(pg, site);
    // o seed encerra os concursos passados: só aparecem os ainda à venda
    for (const b of bs) expect(b.jogosDemonstracao).toBe(false);
    const arte = await dadosDaArte(pg, 'resultado', { modalidade: 'lotofacil' });
    expect(arte.demonstracao).toBe(false); // resultado (simulado) gravado no banco pelo seed
    expect(JSON.stringify(arte.no)).toContain('Lotofácil');
  });
});
